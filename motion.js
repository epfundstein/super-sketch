// Super Sketch · fixed five-second, silent, local-only animation.
const SketchMovie=(()=>{
  const {sin,cos,PI,abs,pow,min,max,round,hypot}=Math, tau=2*PI
  const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
  const rigs={
    line0:['Swim away',600,606,.068,'Sea Turtle'],
    water:['Reef dive',900,600,.017,'Reef Explorer'],
    hike:['Lakeside journal',900,600,.017,'Lakeside Sketch'],
    line19:['Sketchbook',600,593,.068,'Mountain Journal'],
    meadow:['Flutter by',900,600,.044,'Fox in Bloom'],
    line18:['Meadow breeze',600,593,.068,'Meadow Walk']
  }
  function match(a,w,h){
    const k=a.template||Object.keys(rigs).find(k=>rigs[k][4]===a.title)
    if(!Object.hasOwn(rigs,k)||!a.template&&!a.layers.some(l=>l.guide))return ''
    return (rigs[k][1]===900?w===2160&&h===1440:w===1728&&h===1728)?k:''
  }
  // Rebuild the newly exposed background from the artist's colors at the edge.
  // Coarse-to-fine harmonic interpolation leaves unselected pixels intact.
  function cleanPlate(source,path,xf,pad){
    const w=source.width,h=source.height,small=make(Math.ceil(w/3),Math.ceil(h/3)),mask=make(w,h)
    const z=ctx(mask);z.setTransform(...xf);z.lineJoin=z.lineCap='round'
    z.fill(path);z.lineWidth=pad;z.stroke(path);z.resetTransform()
    let sc=ctx(small);sc.drawImage(mask,0,0,small.width,small.height)
    const holes=sc.getImageData(0,0,small.width,small.height).data
    sc.drawImage(source,0,0,small.width,small.height)
    const colors=sc.getImageData(0,0,small.width,small.height)
    let a=colors.data,idx=3
    for(;idx<a.length;idx+=4)a[idx]=holes[idx]>0?0:255
    function repair(data,w,h){
      let nx=Math.ceil(w/2),ny=Math.ceil(h/2),s=new Uint8ClampedArray(nx*ny*4)
      if(w>2||h>2){
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          let i=(y*w+x)*4,j=((y>>1)*nx+(x>>1))*4
          if(!data[i+3])continue
          let k=s[j+3]++
          for(let q=0;q<3;q++)s[j+q]=(s[j+q]*k+data[i+q])/(k+1)
        }
        repair(s,nx,ny)
      }else s.fill(255)
      const gaps=[]
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        let i=4*(y*w+x)
        if(data[i+3])continue
        let j=4*((y>>1)*nx+(x>>1))
        for(let q=0;q<3;q++)data[i+q]=s[j+q]
        gaps.push(i)
      }
      for(let n=0;n<15;n++)for(let t=0;t<gaps.length;t++){
        const i=gaps[t],row=4*w
        for(let j=i;j<i+3;j++)data[j]=((i%row?data[j-4]:data[j])+((i+4)%row?data[j+4]:data[j])+(i>=row?data[j-row]:data[j])+(i<data.length-row?data[j+row]:data[j]))*.25
      }
    }
    repair(a,small.width,small.height)
    for(let i=3;i<a.length;i+=4)a[i]=255
    sc.putImageData(colors,0,0)
    z.globalCompositeOperation='source-in';z.drawImage(small,0,0,w,h)
    z.globalCompositeOperation='destination-over';z.drawImage(source,0,0)
    small.width=1
    return mask
  }
  function stage(source,rig){
    const w=source.width,h=source.height,def=rigs[rig]||['',w,h,0]
    const [,uw,uh,pad]=def,k=min(w/uw,h/uh)*(1-pad*2),ox=(w-uw*k)/2,oy=(h-uh*k)/2
    const xf=[k,0,0,k,ox,oy],x0=-ox/k,y0=-oy/k,W=w/k,H=h/k,parts=[]
    function path(d){return typeof d==='string'?new Path2D(d):d}
    function piece(d,box=[x0,y0,W,H]){
      const [x,y,b,c]=box,slice=make(Math.ceil(b*k),Math.ceil(c*k)),m=ctx(slice)
      m.setTransform(k,0,0,k,-x*k,-y*k);m.clip(path(d));m.drawImage(source,x0,y0,W,H)
      parts.push(slice)
      return (g)=>g.drawImage(slice,x,y,slice.width/k,slice.height/k)
    }
    function plate(d,p=4){
      const bg=cleanPlate(source,path(d),xf,p)
      parts.push(bg)
      return g=>g.drawImage(bg,x0,y0,W,H)
    }
    const original=g=>g.drawImage(source,x0,y0,W,H)
    return {w,h,xf,x0,y0,W,H,piece,plate,original,dispose(){parts.forEach(c=>{c.width=c.height=1})}}
  }
  // Orthographic projection of a hinged part rotated around its local length
  // and side axes. Both joints are anchored to the animal's body.
  function joint(g,draw,x,y,azimuth,stroke,depth,roll=0){
    const c=cos(azimuth),s=sin(azimuth)
    g.save();g.translate(x,y);g.rotate(azimuth+stroke)
    g.transform(cos(depth),0,sin(depth)*sin(roll),cos(roll),0,0)
    g.rotate(-azimuth);g.translate(-x,-y);draw(g);g.restore()
  }
  function circle(g,x,y,r,color){
    g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=color;g.fill()
  }
  function specks(g,w,h,t,kind,power){
    const rand=seeded(52912),bub=kind==='bubbles',snow=kind==='snow',petal=kind==='petals'
    let s=min(w,h)/600
    g.save()
    for(let i=0;i<(bub?54:petal?35:snow?115:53);i++){
      let depth=.3+.7*rand(),f=(rand()+t*(.32+.78*depth)*power)%1
      let x=rand()*w+sin(f*7+i)*s*depth*(petal?58:19)+power*t*s*(petal?77:9)
      let y=(bub||kind==='lights'?1-f:f)*(h+50*s)-s*25
      let r=depth*depth*s*(bub?9:petal?11:3)+s
      let a=min(1,min(f,1-f)*9)*(.34+.48*depth)
      if(bub){
        g.globalAlpha=a
        const fill=g.createRadialGradient(x-r*.2,y-r*.25,r*.15,x,y,r)
        fill.addColorStop(0,'#f4ffff09');fill.addColorStop(.77,'#a1e8ef4a');fill.addColorStop(1,'#3d92abaa')
        circle(g,x,y,r,fill);circle(g,x-r*.34,y-r*.43,r*.22,'#fff')
      }else if(petal){
        g.save();g.translate(x,y);g.rotate(i+f*7);g.scale(r,r*(.2+.8*abs(cos(f*11+i))));g.globalAlpha=a
        g.beginPath();g.moveTo(-1,0);g.bezierCurveTo(-.15,-1.4,1,-.63,1,0);g.bezierCurveTo(.44,.96,-.34,.91,-1,0);g.fillStyle=['#fa8eac','#f7b2c3','#df83ac','#fac7b7'][i%4];g.fill()
        g.beginPath();g.moveTo(-1,0);g.quadraticCurveTo(-.18,-.3,.5,0);g.strokeStyle='#fff8';g.lineWidth=.1;g.stroke();g.restore()
      }else if(snow){
        g.globalAlpha=a;circle(g,x,y,r+.55*s,'#719ccc55');circle(g,x,y,r,'#ffffff')
      }else{
        g.globalAlpha=a*(.39+.21*cos(i+t*21))
        const halo=g.createRadialGradient(x,y,0,x,y,r*3.6)
        halo.addColorStop(0,'#fff7c6');halo.addColorStop(.22,'#ffcf56ac');halo.addColorStop(1,'#ffb43800')
        circle(g,x,y,r*3.6,halo);circle(g,x,y,r*.75,'#fffef3')
      }
    }
    g.restore()
  }
  function waterLight(g,w,h,t,power){
    const color=g.createLinearGradient(0,0,0,h)
    color.addColorStop(0,'#83e4ed63');color.addColorStop(.35,'#61dce658');color.addColorStop(1,'#1f79ae95')
    g.save();g.fillStyle=color;g.globalAlpha=.65+.24*power;g.fillRect(0,0,w,h)
    for(let j=0;j<8;j++){
      let dx=sin(j*13+t*7)*w*.04,x=(j*.16+.04)*w+dx
      let v=g.createLinearGradient(x,0,x-.25*w,h)
      v.addColorStop(0,'#ffffffe0');v.addColorStop(1,'#e4ffff00')
      g.globalAlpha=.12+.1*sin(j+t*6)
      g.fillStyle=v;g.beginPath();g.moveTo(x,0);g.lineTo(x+w*.025,0);g.lineTo(x-w*.05,h);g.lineTo(x-w*.46,h);g.fill()
    }
    g.restore()
  }
  function swim(scene,reef){
    let {piece,plate,xf,w,h}=scene
    // Each template has its own silhouette, shoulder sockets and steering fin.
    const d=reef?{
      body:'M64 302 C216 152 368 0 568 112 C611 51 708 19 759 56 Q789 100 766 139 C747 174 667 210 637 222 L637 279 Q616 285 584 305 Q525 360 380 378 L294 351 L199 350 Q141 323 113 310 Q71 312 64 302Z',
      arm:'M325 263 Q380 217 439 244 Q487 264 414 345 C295 436 121 619 32 594 C5 580 85 477 126 439 Q216 308 325 263Z',
      far:'M575 268 Q641 189 745 238 C810 265 873 367 852 388 C826 406 708 295 628 281 L593 295Z',
      tail:'M114 306 L161 328 Q80 394 17 421 Q-13 424 20 362 Q54 324 114 306Z M157 331 L215 344 L193 366 Q128 378 157 331Z',
      a:[390,285,2.4],b:[619,257,.46],c:[124,319,2.5],o:[404,235],travel:[621,-245]
    }:{
      body:'M56 340 Q63 325 91 296 Q157 134 309 104 Q383 88 431 119 C456 60 503 48 542 46 Q588 40 589 102 L582 108 Q563 158 502 173 L471 202 L460 254 L414 280 L361 286 L269 336 Q223 343 166 340 L110 336 Q56 356 56 340Z',
      arm:'M315 272 Q346 214 386 210 C436 222 427 305 372 368 C326 428 176 540 168 496 Q168 454 238 383 Q250 346 315 272Z',
      far:'M437 255 L469 201 C616 215 577 413 534 418 Q522 418 516 359 Q491 333 491 322 Q467 296 468 264 Q465 245 437 255Z',
      tail:'M93 339 L167 325 Q126 432 34 472 Q12 475 25 429 Q32 395 93 339Z M162 336 L217 336 Q182 405 147 397 Q140 375 162 336Z',
      a:[368,258,2.22],b:[471,230,1.19],c:[113,342,2.47],o:[308,235],travel:[408,-202]
    }
    const body=piece(d.body),arm=piece(d.arm),far=piece(d.far),tail=piece(d.tail)
    const whole=plate(reef?'M61 304 C216 122 370 -5 568 105 Q637 17 759 44 Q822 154 635 215 C824 179 940 504 749 363 Q648 286 604 297 Q537 362 390 384 C349 456 88 626 28 598 Q-22 580 188 361 Q164 381 156 343 Q-32 511 3 358 Q33 324 78 310Z':d.body+' '+d.arm+' '+d.far+' '+d.tail+' M149 488 L220 397 L288 445 L185 523 L161 516Z M69 307 L144 186 L244 171 L129 306Z',reef?11:13)
    return (g,t,p)=>{
      g.save();g.transform(...xf);whole(g);g.restore()
      let f=ease((t-.007)*1.005),phase=t*tau*(2.28+.6*p)
      const push=sin(phase-.66)*.73+.27*sin(phase*2+.3)
      waterLight(g,w,h,t,p)
      g.save();g.transform(...xf)
      const dist=f*(.635+.49*p),size=1/(1+dist*1.7)
      const [x,y]=d.o
      g.translate(x+d.travel[0]*dist,y+d.travel[1]*dist+10*sin(phase)*p)
      g.rotate((-sin(phase+.34)*.047+sin(f*PI)*.105)*p)
      g.scale(size,size*(1-.05*sin(phase)*p));g.translate(-x,-y)
      let beat=(push+.34)*p
      joint(g,tail,...d.c,.095*sin(phase-.82)*p,.33*sin(phase-.4)*p)
      joint(g,far,...d.b,-.25*beat,.87*beat,.52*cos(phase)*p)
      body(g)
      joint(g,arm,...d.a,.26*beat,.82*beat,.49*cos(phase+.38)*p)
      g.restore()
      specks(g,w,h,t,'bubbles',p)
    }
  }
  // The pencil stays on the advancing ink path, then lifts away.
  function writing(scene,lake){
    const {piece,plate,w,h,xf,original}=scene
    const shape=lake?'M176 338 Q230 338 253 330 L275 305 L283 304 L262 289 L265 286 L293 303 Q321 302 318 324 L332 338 L327 340 L316 334 Q312 348 293 351 L245 365 Q225 349 176 355Z':
    'M217 318 L235 303 L238 300 L229 299 L230 293 L243 292 Q267 280 274 292 L287 293 L286 300 L275 301 Q272 324 250 328 L225 355 L220 337Z'
    const part=piece(shape,lake?[160,270,200,111]:[206,270,110,103])
    const sheet=plate(shape,2.3),base=lake?[329,338]:[284,297]
    const steps=[]
    for(let j=0;j<165;j++){
      let q=j/164, x=0,y=0
      if(lake){
        x=q*43;y=-q*14-abs(sin(q*PI*4.5))*4-1.7*sin(q*79)
      }else{
        x=q*21+1.35*sin(q*36);y=2.35*sin(q*32)+q*2+1.3*sin(q*16)
      }
      steps.push([base[0]+x,base[1]+y])
    }
    return (g,t,p)=>{
      const progress=ease(t),zoom=1+(.23+.36*p)*progress
      g.save()
      let tx=xf[4]+xf[0]*base[0],ty=xf[5]+xf[0]*base[1]
      g.translate(tx,ty);g.scale(zoom,zoom);g.translate(-tx,-ty)
      g.transform(...xf)
      // Restore the page and extend the wrist behind the moving hand.
      sheet(g)
      if(!lake){
        g.save();g.beginPath();g.moveTo(251,285);g.lineTo(229,320);g.strokeStyle='#2e2931ab';g.lineWidth=2.1;g.stroke();g.restore()
      }
      const q=clamp((t-.05)/.73),j=round((steps.length-1)*q),lift=ease((t-.78)/.19)
      const x=steps[j][0]-lift*(lake?42:24),y=steps[j][1]+lift*(lake?-2:10),a=sin(q*42)*.037*p+sin(q*15)*.038*p
      g.beginPath();g.moveTo(...base)
      for(let i=1;i<=j;i++)g.lineTo(...steps[i])
      g.lineCap=g.lineJoin='round';g.lineWidth=lake?.98:1.38;g.strokeStyle=lake?'#4c4140a4':'#362e45c7';g.stroke()
      const jointX=lake?205:222,jointY=lake?346:329
      const phi=Math.atan2(y-jointY,x-jointX)-Math.atan2(base[1]-jointY,base[0]-jointX)
      // Forearm rotates at the elbow and extends towards the pen. Only its
      // proximal section telescopes, so the fingers and pencil stay rigid.
      g.save()
      const cut=lake?254:237,hinge=lake?183:218
      g.translate(x,y);g.rotate(a*.35+phi*.24);g.translate(-base[0],-base[1])
      g.save();g.beginPath();g.rect(cut-1,254,175,150);g.clip();part(g);g.restore()
      g.translate(cut,jointY)
      const anchorX=hinge-x,anchorY=jointY-y,s=a*.35+phi*.24
      const vx=anchorX*cos(s)+anchorY*sin(s)+base[0]-cut,vy=-anchorX*sin(s)+anchorY*cos(s)+base[1]-jointY
      g.transform(vx/(hinge-cut),vy/(hinge-cut),0,1,0,0)
      g.translate(-cut,-jointY);g.beginPath();g.rect(102,250,cut-101.5,150);g.clip();part(g);g.restore()
      g.restore()
      if(lake){
        g.save();g.translate(tx,ty);g.scale(zoom,zoom);g.translate(-tx,-ty);g.transform(...xf)
        let r=seeded(624)
        for(let i=0;i<52;i++){
          let a=r()*tau,b=r()*18,x=519+r()*360+8*sin(a+t*6),y=300+r()*86
          g.fillStyle='rgba(255,255,255,'+(.42+.38*sin(a+t*13))+')';g.fillRect(x,y,b,.75)
        }
        g.restore()
      }
      specks(g,w,h,t,'lights',.57*p)
    }
  }
  // Wings meet at a common thorax. Their angle, projected span and banking
  // vary independently from the butterfly's flight path.
  function butterfly(g,x,y,scale,turn,phase,paint){
    g.save();g.translate(x,y);g.rotate(turn);g.scale(scale,scale)
    for(const side of [-1,1]){
      g.save()
      let angle=.77+.7*cos(phase)+side*.085*sin(phase)
      g.transform(side*(.14+.86*abs(cos(angle))),.14*sin(angle),0,1,0,0)
      if(paint)paint(g,side)
      else{
        let grad=g.createLinearGradient(2,0,57,0)
        grad.addColorStop(0,'#643444');grad.addColorStop(.2,'#d65727');grad.addColorStop(.68,'#ffae35');grad.addColorStop(1,'#f47928')
        g.beginPath();g.moveTo(0,1);g.bezierCurveTo(5,-19,45,-52,55,-41);g.bezierCurveTo(65,-29,52,-7,33,1)
        g.bezierCurveTo(50,10,33,40,18,33);g.quadraticCurveTo(4,27,0,1)
        g.fillStyle=grad;g.fill();g.lineWidth=5;g.strokeStyle='#422832';g.stroke()
        g.lineWidth=1.5
        for(const [x,y]of [[52,-39],[55,-25],[46,-11],[35,1],[33,17],[21,31]]){g.beginPath();g.moveTo(1,0);g.quadraticCurveTo(15,y*.4,x,y);g.stroke()}
        for(const [x,y]of [[50,-39],[54,-34],[55,-29],[51,-19],[48,-13],[35,12],[31,21],[25,28]])circle(g,x,y,1.9,'#fff5dc')
      }
      g.restore()
      g.strokeStyle='#533540';g.lineWidth=1.1;g.beginPath();g.moveTo(0,-9);g.quadraticCurveTo(2*side,-18,9*side,-22);g.stroke()
    }
    g.fillStyle='#44323b';g.beginPath();g.ellipse(0,0,2.6,15,0,0,tau);g.fill();circle(g,0,-13,3.6,'#44323b');g.restore()
  }
  function butterflies(scene,fox,walk){
    const {original,piece,plate,xf,w,h}=scene
    let background=original,wings=null,wag
    if(fox){
      const l='M215 69 Q158 64 169 37 Q178 8 194 14 Q218 21 217 68 L201 95 Q188 108 169 93 Q151 81 165 67 Q180 57 215 69Z',
        r='M212 68 Q246 51 269 68 Q258 100 238 96 Q227 116 196 113 Q189 102 212 68Z'
      background=plate('M159 59 L166 12 L193 11 L216 31 L244 29 L253 58 L273 62 L263 90 L212 116 L195 108 L157 95Z',8)
      const left=piece(l,[154,7,72,123]),right=piece(r,[188,45,90,80])
      wings=(g,side)=>{g.scale(side,1);g.rotate(-.57);g.translate(-214,-73);(side<0?left:right)(g)}
    }else if(walk){
      let tail='M435 380 Q489 385 522 338 Q537 403 471 415 Q441 415 435 380Z'
      wag=piece(tail,[420,320,126,112])
      background=plate(tail,3)
    }
    return (g,t,p)=>{
      g.save();g.transform(...xf)
      background(g)
      const f=ease(t),ramp=ease(t*4),beat=t*tau*(8+6*p)
      if(fox){
        let x=214+f*454*p,y=73+sin(f*PI)*22+sin(t*21)*15*ramp*p
        butterfly(g,x,y,1-.25*sin(f*PI),.57+.41*ramp+cos(t*13)*.32*ramp,beat+PI,wings)
      }
      if(walk)joint(g,wag,450,397,-.31,.38*sin(t*22)*p,.41*sin(t*17)*p)
      g.restore()
      if(!fox){
        const z=min(w,h)/650
        const x=w*(.13+.75*f),y=h*(.69-.45*f+.09*sin(t*10)*p)
        butterfly(g,x,y,z*(.55+.24*sin(t*PI)),.9+.42*cos(t*10),beat,null)
      }
      specks(g,w,h,t,walk?'petals':'lights',p*.7)
    }
  }
  function guidePath(points){
    let p=new Path2D();p.moveTo(...points[0]);for(let a of points.slice(1))p.lineTo(...a);p.closePath();return p
  }
  function travel(scene,selection){
    const {outline,route,shrink}=selection
    const d=guidePath(outline),part=scene.piece(d),bg=scene.plate(d,3)
    const path=[route[0]],length=[0]
    for(let i=1;i<route.length;i++){
      let a=path[path.length-1],b=route[i],dist=hypot(b[0]-a[0],b[1]-a[1])
      if(dist<1)continue
      path.push(b);length.push(length[length.length-1]+dist)
    }
    let dist=length[length.length-1]
    return (g,t,p)=>{
      bg(g)
      if(!dist){part(g);return}
      const f=ease(t),at=f*dist
      let i=1;while(i<length.length-1&&length[i]<at)i++
      let u=(at-length[i-1])/(length[i]-length[i-1])
      let x=path[i-1][0]*(1-u)+path[i][0]*u,y=path[i-1][1]*(1-u)+path[i][1]*u
      const s=shrink?1-f*.7:1
      g.save();g.translate(x,y);g.scale(s,s);g.rotate(sin(t*PI*4)*.06*p*sin(t*PI))
      g.translate(-route[0][0],-route[0][1]);part(g);g.restore()
    }
  }
  function sceneFor(source,mode,selection){
    let key=Object.hasOwn(rigs,mode)?mode:''
    const scene=stage(source,key),{w,h}=scene
    let frame
    if(mode==='line0'||mode==='water')frame=swim(scene,mode==='water')
    else if(mode==='hike'||mode==='line19')frame=writing(scene,mode==='hike')
    else if(mode==='meadow'||mode==='line18'||mode==='butterfly')frame=butterflies(scene,mode==='meadow',mode==='line18')
    else if(mode==='move'&&selection?.route?.length>1)frame=travel(scene,selection)
    else frame=(g,t,p)=>{
      const scale=1+(mode==='zoom'?.38:.048)*ease(t)*p
      const [cx,cy]=selection?.target||[.5*w,.5*h]
      g.save();g.translate(cx,cy);g.scale(scale,scale);g.translate(-cx,-cy);scene.original(g);g.restore()
      if(mode==='bubbles')waterLight(g,w,h,t,p)
      if(!['move','zoom'].includes(mode))specks(g,w,h,t,mode,p)
    }
    return {render(output,t,p){
      const g=ctx(output);g.save();g.scale(output.width/w,output.height/h);g.imageSmoothingQuality='high'
      frame(g,t,p);g.restore()
    },dispose:scene.dispose}
  }
  // Container output. One silent AVC track, one chunk, exact sample durations.
  const bytes=(...a)=>Uint8Array.from(a),txt=s=>new TextEncoder().encode(s)
  const u32=n=>bytes(n>>>24,n>>>16,n>>>8,n),u16=n=>bytes(n>>>8,n)
  function join(...array){
    const out=new Uint8Array(array.reduce((a,b)=>a+b.length,0))
    let offset=0;for(const a of array){out.set(a,offset);offset+=a.length}
    return out
  }
  function atom(type,...data){
    const size=8+data.reduce((n,a)=>n+a.length,0)
    return join(u32(size),txt(type),...data)
  }
  function mp4(w,h,fps,samples,desc){
    const n=samples.length,keys=[],sizes=[],zero=u32(0),zeros=n=>new Uint8Array(n)
    const ftyp=atom('ftyp',txt('isom'),u32(512),txt('isomiso2avc1mp41'))
    const identity=join(u32(65536),zero,zero,zero,u32(65536),zero,zero,zero,u32(0x40000000))
    const mvhd=atom('mvhd',zeros(12),u32(fps),u32(n),u32(65536),u16(256),zeros(10),identity,zeros(24),u32(2))
    const tkhd=atom('tkhd',u32(7),zeros(8),u32(1),zero,u32(n),zeros(16),identity,u32(w*65536),u32(h*65536))
    const mdhd=atom('mdhd',zeros(12),u32(fps),u32(n),u16(0x55c4),u16(0))
    const hdlr=atom('hdlr',zeros(8),txt('vide'),zeros(12),txt('Super Sketch'),bytes(0))
    const dinf=atom('dinf',atom('dref',zero,u32(1),atom('url ',u32(1))))
    const avc=atom('avc1',zeros(6),u16(1),zeros(16),u16(w),u16(h),u32(72<<16),u32(72<<16),zero,u16(1),zeros(32),u16(24),u16(65535),atom('avcC',desc))
    samples.forEach(({data,key},i)=>{if(key)keys.push(u32(i+1));sizes.push(u32(data.length))})
    const stbl=atom('stbl',atom('stsd',zero,u32(1),avc),atom('stts',zero,u32(1),u32(n),u32(1)),
      atom('stss',zero,u32(keys.length),...keys),atom('stsc',zero,u32(1),u32(1),u32(n),u32(1)),
      atom('stsz',zero,zero,u32(n),...sizes),atom('stco',zero,u32(1),u32(ftyp.length+8)))
    const minf=atom('minf',atom('vmhd',u32(1),zeros(8)),dinf,stbl)
    const moov=atom('moov',mvhd,atom('trak',tkhd,atom('mdia',mdhd,hdlr,minf)))
    return new Blob([ftyp,u32(8+samples.reduce((n,s)=>n+s.data.length,0)),txt('mdat'),...samples.map(s=>s.data),moov],{type:'video/mp4'})
  }
  const breathe=()=>new Promise(r=>setTimeout(r,0))
  async function film(canvas,render,cancelled){
    const {width,height}=canvas,fps=24,n=5*fps
    const options={codec:'avc1.42001f',width,height,bitrate:5100000,framerate:fps,latencyMode:'realtime',avc:{format:'avc'}}
    let desc,error,samples=[]
    if(!(await VideoEncoder.isConfigSupported(options)).supported)throw Error('MP4 unavailable')
    const encoder=new VideoEncoder({error:e=>error=e,output:(chunk,m)=>{
      const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data)
      if(m?.decoderConfig?.description)desc=new Uint8Array(m.decoderConfig.description)
      samples.push({data,key:chunk.type==='key',timestamp:chunk.timestamp})
    }})
    try{
      encoder.configure(options)
      for(let i=0;i<n;i++){
        if(error)throw error
        if(cancelled())return
        render(canvas,i/(n-1))
        let frame=new VideoFrame(canvas,{timestamp:round(1e6*i/fps),duration:round(1e6*(i+1)/fps)-round(1e6*i/fps)})
        try{encoder.encode(frame,{keyFrame:i%48===0})}finally{frame.close()}
        let count=0
        while(encoder.encodeQueueSize>5&&!error&&!cancelled()&&count++<500)await breathe()
        if(count>=500)throw Error('Encoder busy')
        if(i%3===2)await breathe()
      }
      let timer
      try{await Promise.race([encoder.flush(),new Promise((_,fail)=>timer=setTimeout(()=>fail(Error('Timed out')),9000))])}finally{clearTimeout(timer)}
      if(error||!desc?.length||samples.length!==n||!samples[0].key||samples.some((s,i)=>i&&s.timestamp<=samples[i-1].timestamp))throw Error('Incomplete clip')
      return mp4(width,height,fps,samples,desc)
    }finally{if(encoder.state!=='closed')encoder.close()}
  }
  // Shared median-cut palette avoids flicker. The animated GIF fallback is
  // also available in browsers without a hardware or software AVC encoder.
  function palette(g,w,h,render){
    const bins=new Uint32Array(32768)
    for(let i=0;i<6;i++){
      render(g.canvas,i/5,true)
      const a=g.getImageData(0,0,w,h).data
      for(let j=0;j<a.length;j+=12)bins[((a[j]&248)<<7)|((a[j+1]&248)<<2)|(a[j+2]>>3)]++
    }
    function box(values){
      let lo=[31,31,31],hi=[0,0,0],sum=0,channels=[0,0,0]
      for(let v of values){
        sum+=bins[v]
        for(let j=0;j<3;j++){
          let c=v>>(10-5*j)&31
          lo[j]=min(lo[j],c);hi[j]=max(hi[j],c);channels[j]+=bins[v]*c
        }
      }
      const span=hi.map((c,j)=>(c-lo[j])*[1,1.15,.9][j]),range=max(...span)
      return {values,score:range*Math.sqrt(sum),sum,shift:10-5*span.indexOf(range),color:channels.map(n=>round(n*255/(sum*31)))}
    }
    let nodes=[box(Array.from(bins.keys()).filter(k=>bins[k]))]
    while(nodes.length<256){
      let k=0
      for(let i=1;i<nodes.length;i++)if(nodes[i].score>nodes[k].score)k=i
      let {values,score,sum,shift}=nodes[k]
      if(!score)break
      values.sort((a,b)=>((a>>shift)&31)-((b>>shift)&31))
      let left=0,i=0
      while(left<sum/2&&i<values.length-1)left+=bins[values[i++]]
      nodes.splice(k,1,box(values.slice(0,i)),box(values.slice(i)))
    }
    const pal=new Uint8Array(768),lookup=new Uint8Array(32768)
    nodes.forEach(({color},k)=>pal.set(color,k*3))
    for(let i=0;i<32768;i++){
      let r=(i>>10)*255/31,g=((i>>5)&31)*255/31,b=(i&31)*255/31,dist=1e9
      for(let j=0;j<nodes.length*3;j+=3){
        let d=2*(r-pal[j])**2+3*(g-pal[j+1])**2+(b-pal[j+2])**2
        if(d<dist){dist=d;lookup[i]=j/3}
      }
    }
    return {pal,lookup}
  }
  function compressGIF(data,lookup,book){
    book.fill(0)
    const out=new Uint8Array(data.length/2+64)
    let size=9,next=258,buf=0,bits=0,pos=1,header=0,seq=-1
    function put(code){
      buf|=code<<bits;bits+=size
      while(bits>=8){
        out[pos++]=buf;bits-=8;buf>>>=8
        if(pos-header===256){out[header]=255;header=pos++}
      }
    }
    put(256)
    for(let i=0;i<data.length;i+=4){
      let index=lookup[((data[i]&248)<<7)|((data[i+1]&248)<<2)|(data[i+2]>>3)]
      if(seq<0){seq=index;continue}
      let key=(seq<<8)|index
      if(book[key]){seq=book[key];continue}
      put(seq)
      if(next===(1<<size)&&size<12)size++
      if(next<4096)book[key]=next++
      else{put(256);book.fill(0);next=258;size=9}
      seq=index
    }
    put(seq);if(next===(1<<size)&&size<12)size++
    put(257)
    if(bits>0)out[pos++]=buf
    out[header]=pos-header-1
    if(out[header])out[pos++]=0
    return out.slice(0,pos)
  }
  async function gif(canvas,render,cancelled){
    const n=60,w=canvas.width,h=canvas.height,g=canvas.getContext('2d',{willReadFrequently:true})
    const {pal,lookup}=palette(g,w,h,render),book=new Uint16Array(1<<20)
    const dimensions=bytes(w,w>>8,h,h>>8),parts=[txt('GIF89a'),dimensions,bytes(247,0,0),pal,bytes(33,255,11),txt('NETSCAPE2.0'),bytes(3,1,0,0,0)]
    for(let i=0;i<n;i++){
      if(cancelled())return
      render(canvas,i/(n-1))
      let delay=round((i+1)*500/n)-round(i*500/n)
      parts.push(bytes(33,249,4,4,delay,0,0,0,44,0,0,0,0),dimensions,bytes(0,8),compressGIF(g.getImageData(0,0,w,h).data,lookup,book))
      if(i%2===1)await breathe()
    }
    return new Blob([...parts,bytes(59)],{type:'image/gif'})
  }
  // Studio controls. Work on a snapshot so that effects, gestures and export
  // cannot add marks to the paint layers or to the undo history.
  function open(){
    if(!art||switching)return
    finishStroke()
    if(hinting)endHint()
    const k=min(1080/max(W,H),Math.sqrt(780000/(W*H)))
    const w=max(2,2*round(W*k/2)),h=max(2,2*round(H*k/2))
    const source=make(w,h);ctx(source).imageSmoothingQuality='high';ctx(source).drawImage(surface,0,0,w,h)
    const rig=match(art,W,H)
    const modes=[
      ...(rig?[[rig,rigs[rig][0],'Sparkles']]:[]),
      ['move','Move a part','Move'],['butterfly','Butterfly','Feather'],
      ['petals','Petals','Flower'],['lights','Fireflies','Sparkles'],
      ['bubbles','Underwater','Bubbles'],['snow','Snowfall','Snow'],
      ['zoom','Close-up','ZoomIn']
    ]
    const supportsMP4=!!(window.VideoEncoder&&window.VideoFrame)
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    let mode=rig||'butterfly',scene,selection={},phase='',userStroke=null,power=.94,loop=0,t=0,started=0,format=supportsMP4?'mp4':'gif',working=false,stopped=false,resultURL='',done=false
    dialog('Animate artwork','<div class="cinema"><div class="stack filmstage"><div class="filmFrame"><canvas aria-label="Animation preview" id="mov"></canvas><div id="movResult" hidden></div></div><div class="row moviebar"><button id="movPlay" class="soft"></button><input type="range" id="scrub" min="0" value="0" max="5000" aria-label="Preview time in milliseconds"><span id="timecode">0.0 / 5s</span></div><div id="filmHelp" aria-live="polite"></div></div><div class="stack movTools"><div class="line"><h3>Choose a motion</h3><span class="movieBadge">5 seconds</span></div><div class="movChoices">'+modes.map(([v,name,icon])=>'<button class="soft" data-movie="'+v+'">'+ic(icon)+'<span>'+name+'</span></button>').join('')+'</div><div id="motionEdit" class="stack" hidden>'+toggle('recede','Get smaller in the distance',false)+'<div class="row">'+btn('redraw','Start over','RefreshCcw','soft grow')+btn('reroute','New path','Pencil','soft grow')+'</div></div>'+range('power','Motion strength',94,120,35)+'<div class="row movieSave"><select aria-label="Animation format" id="movFormat">'+(supportsMP4?'<option value="mp4">MP4</option>':'')+'<option value="gif">GIF</option></select>'+btn('renderClip','Create clip','PlayFilm','primary grow')+'</div><p class="movNote">Made on this device. Your painting stays editable.</p></div><div class="stack movExport" hidden><h3 id="movStatus" role="status">Creating your clip…</h3><progress id="movProgress" max="100" value="0"></progress><div class="stack" id="movReady"></div>'+btn('editClip','Cancel','X')+'</div></div>','wide movieDialog')
    const c=$('mov'),play=$('movPlay'),slider=$('scrub'),msg=$('filmHelp'),renderButton=$('renderClip'),options=content.querySelector('.movTools'),savePane=content.querySelector('.movExport'),player=$('movResult'),moviebar=content.querySelector('.moviebar')
    c.width=w;c.height=h
    const descriptions={line0:'Watch the flippers as your turtle swims past the coral.',water:'Your turtle swims up through shafts of sunlight.',hike:'Follow the pencil as the artist sketches by the lake.',line19:'The pencil leaves a new line in the mountain journal.',meadow:'Watch the painted butterfly lift off above the fox.',line18:'A breeze scatters petals as the dog wags its tail.',zoom:'Tap the picture to choose where the camera moves in.',butterfly:'A butterfly flies across your artwork.',petals:'Rose petals ride a gentle breeze.',lights:'Little lights drift up through the scene.',bubbles:'Bubbles rise through blue water and shifting light.',snow:'Snowflakes fall at different depths.'}
    function alive(){return !stopped&&sheet.open&&c.isConnected}
    function cleanResult(){
      player.querySelector('video')?.pause();player.replaceChildren()
      if(resultURL)URL.revokeObjectURL(resultURL);resultURL='';player.hidden=true
    }
    function dispose(){
      if(stopped)return
      stopped=true;cancelAnimationFrame(loop);scene?.dispose();cleanResult()
      c.width=c.height=source.width=source.height=1
      sheet.removeEventListener('close',dispose);observer.disconnect()
    }
    const observer=new MutationObserver(()=>{if(!c.isConnected)dispose()})
    observer.observe(content,{childList:true})
    sheet.addEventListener('close',dispose)
    function playing(value){
      play.innerHTML=ic(value?'PauseFilm':'PlayFilm')
      play.setAttribute('aria-label',value?'Pause preview':'Play preview')
    }
    function pause(){cancelAnimationFrame(loop);loop=0;playing(false)}
    function draw(f){
      if(!alive())return
      t=clamp(f)
      scene.render(c,t,power)
      slider.value=round(t*5000);bar(slider);$('timecode').textContent=(t*5).toFixed(1)+' / 5s'
    }
    function run(){
      if(working||done||phase)return
      if(t>=.999)t=0
      cancelAnimationFrame(loop);playing(true);started=performance.now()-t*5000
      function tick(now){
        if(!alive()||working||done)return
        draw(((max(0,now-started))%5000)/5000)
        loop=requestAnimationFrame(tick)
      }
      loop=requestAnimationFrame(tick)
    }
    function updateEditor(){
      const block=!!phase
      play.disabled=slider.disabled=renderButton.disabled=block
      $('motionEdit').hidden=mode!=='move'
      $('reroute').disabled=!selection.outline?.length
      c.classList.toggle('interactive',block||mode==='zoom')
      msg.textContent=phase==='circle'?'1 of 2 · Loop around a part, or drag diagonally to select an oval.':phase==='path'?'2 of 2 · Drag from the purple dot to draw its path.':mode==='move'?'Follow your path in the preview. Use New path to try again.':descriptions[mode]
    }
    function redrawEditor(){
      let g=ctx(c);g.drawImage(source,0,0)
      g.save();let a=min(w,h)/500
      function outline(points,close){
        if(!points?.length)return
        g.beginPath();g.moveTo(...points[0]);for(let p of points.slice(1))g.lineTo(...p)
        if(close){g.closePath();g.fillStyle='#a26dff31';g.fill()}
        g.strokeStyle='white';g.lineWidth=4.6*a;g.stroke()
        g.strokeStyle='#7b45de';g.lineWidth=2.4*a;g.setLineDash([6*a,4*a]);g.stroke()
      }
      if(phase==='circle')outline(userStroke?.points,false)
      else{
        outline(selection.outline,true)
        outline(userStroke?.points,false)
        circle(g,...selection.center,11*a,'#fff');circle(g,...selection.center,8*a,'#7954df')
      }
      g.restore()
    }
    function swap(autoplay=true){
      pause();scene?.dispose()
      scene=sceneFor(source,mode,selection)
      updateEditor();draw(0)
      if(phase)redrawEditor();else if(autoplay&&!reduced)run()
    }
    function change(key){
      if(working)return
      mode=key;selection={shrink:$('recede').checked};userStroke=null
      phase=mode==='move'?'circle':''
      content.querySelectorAll('[data-movie]').forEach(b=>{
        const yes=b.dataset.movie===mode
        b.classList.toggle('active',yes);b.setAttribute('aria-pressed',yes)
      })
      swap()
    }
    content.querySelectorAll('[data-movie]').forEach(b=>b.onclick=()=>change(b.dataset.movie))
    on('redraw',()=>change('move'))
    on('reroute',()=>{selection.route=null;phase='path';swap()})
    $('recede').onchange=e=>{selection.shrink=e.target.checked;if(!phase)swap()}
    function pointAt(e){
      let r=c.getBoundingClientRect()
      return [w*clamp((e.clientX-r.left)/r.width),h*clamp((e.clientY-r.top)/r.height)]
    }
    c.onpointerdown=e=>{
      if(working||done||userStroke||e.button>0)return
      const p=pointAt(e)
      if(mode==='zoom'){selection.target=p;swap();return}
      if(!phase)return
      e.preventDefault();c.setPointerCapture(e.pointerId)
      userStroke={id:e.pointerId,points:phase==='circle'?[p]:[selection.center,p]}
      redrawEditor()
    }
    function follow(e){
      if(!userStroke||userStroke.id!==e.pointerId)return
      let p=pointAt(e),points=userStroke.points,prev=points[points.length-1]
      if(hypot(p[0]-prev[0],p[1]-prev[1])>=min(w,h)*.003)points.push(p)
      redrawEditor()
    }
    c.onpointermove=follow
    c.onpointercancel=()=>{userStroke=null;if(phase)redrawEditor()}
    c.onpointerup=e=>{
      if(!userStroke||userStroke.id!==e.pointerId)return
      follow(e)
      let points=userStroke.points;userStroke=null
      if(phase==='circle'){
        let area=0,x=w,y=h,u=0,v=0
        points.forEach(([i,j],n)=>{
          let [a,b]=points[(n+1)%points.length]
          x=min(x,i);y=min(y,j);u=max(u,i);v=max(v,j);area+=i*b-j*a
        })
        if((u-x)*(v-y)<w*h*.00055){redrawEditor();msg.textContent='Make a slightly larger loop around the subject.';return}
        if(abs(area)<.16*(u-x)*(v-y)){
          points=Array.from({length:72},(_,i)=>[(u+x)/2+cos(tau*i/72)*(u-x)/2,(v+y)/2+sin(tau*i/72)*(v-y)/2])
        }
        selection.center=[(u+x)/2,(v+y)/2];selection.outline=points
        phase='path';updateEditor();redrawEditor()
      }else{
        let first=points[0]
        if(!points.some(([x,y])=>hypot(x-first[0],y-first[1])>min(w,h)*.025)){redrawEditor();return}
        selection.route=points;phase='';swap()
      }
    }
    play.onclick=()=>loop?pause():run()
    slider.oninput=()=>{pause();draw(+slider.value/5000)}
    slide('power',value=>{power=value/100;if(!phase)draw(t)})
    $('movFormat').onchange=e=>format=e.target.value
    function edit(){
      if(working){working=false;$('editClip').disabled=true;return}
      done=false;cleanResult();savePane.hidden=true;options.hidden=false;moviebar.hidden=false;c.hidden=false
      $('movReady').replaceChildren();updateEditor();draw(0);if(!reduced)run()
    }
    on('editClip',edit)
    renderButton.onclick=async()=>{
      if(working||phase||!alive())return
      pause();working=true
      const progress=$('movProgress'),status=$('movStatus'),back=$('editClip'),links=$('movReady')
      options.hidden=true;moviebar.hidden=true;savePane.hidden=false;progress.hidden=false;progress.value=0
      back.textContent='Cancel';back.disabled=false
      msg.textContent='Keep the studio open while the clip is made.'
      let fallback=false,blob
      function render(canvas,f,testing=false){
        scene.render(canvas,f,power)
        if(testing)return
        progress.value=round(100*f)
        ctx(c).drawImage(canvas,0,0,w,h)
      }
      function cancelled(){return !working||!alive()}
      async function produce(type){
        let ratio=type==='gif'?min(1,640/max(w,h)):1
        let output=make(round(w*ratio),round(h*ratio))
        status.textContent=type==='mp4'?'Creating your movie…':fallback?'Trying GIF on this browser…':'Creating your GIF…'
        try{return await (type==='gif'?gif:film)(output,render,cancelled)}
        finally{output.width=output.height=1}
      }
      try{
        let how=format
        if(how==='mp4'){
          try{blob=await produce(how)}
          catch{if(!cancelled()){how='gif';fallback=true;blob=await produce(how)}}
        }else blob=await produce('gif')
        if(cancelled()||!blob){if(alive()){working=false;edit()}return}
        let name=(art.title.replace(/[^a-zA-Z0-9_ .-]/g,'').trim()||'My sketch')+' - Super Sketch.'+how
        resultURL=URL.createObjectURL(blob)
        const result=document.createElement(how==='mp4'?'video':'img')
        if(how==='mp4'){
          result.controls=true;result.playsInline=true;result.muted=true;result.loop=true;result.autoplay=!reduced
          result.onloadedmetadata=()=>{if(result.isConnected&&Number.isFinite(result.duration))msg.textContent='MP4 · '+result.videoWidth+' × '+result.videoHeight+' · '+result.duration.toFixed(1)+' seconds'}
          result.onerror=()=>{if(result.isConnected)msg.textContent='Can’t preview this MP4 here. Go back and choose GIF.'}
        }else result.alt='Animated painting'
        player.appendChild(result);player.hidden=false;c.hidden=true;result.src=resultURL
        progress.hidden=true;status.textContent='Your clip is ready'
        msg.textContent=how.toUpperCase()+' · 5 seconds · '+(blob.size/1e6).toFixed(1)+' MB'
        links.innerHTML='<p>'+(fallback?'This browser couldn’t create an MP4, so your animation is a GIF. ':how==='gif'?'Your GIF repeats every five seconds. ':'The preview repeats. The saved movie plays once. ')+'Your original is unchanged.</p>'+btn('saveMovie','Save '+how.toUpperCase(),'Download','primary')
        on('saveMovie',()=>download(blob,name))
        try{
          const file=new File([blob],name,{type:blob.type})
          if(navigator.canShare?.({files:[file]})){
            const share=document.createElement('button');share.className='soft';share.innerHTML=ic('Share')+'Share or save to Photos'
            links.appendChild(share);share.onclick=async()=>{
              try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')msg.textContent='Use Save to keep this clip in Files.'}
            }
          }
        }catch{}
        done=true;working=false;back.textContent='Back to animation'
      }catch(e){
        if(!alive())return
        working=false;progress.hidden=true;status.textContent='Couldn’t finish the clip'
        msg.textContent='Try again with a smaller canvas or choose GIF.'
        back.disabled=false;back.textContent='Back to animation'
      }
    }
    change(mode)
  }
  return {open,has:key=>Object.hasOwn(rigs,key)}
})()
icons.PlayFilm='<path d="M7 4.5v15L20 12Z"/>'
icons.PauseFilm='<path d="M8 5v14m8-14v14" stroke-width="3.6"/>'
icons.Flower='<path d="M9 7C8-1 16-1 15 7C23 2 26 12 18 13C26 19 15 24 12 17C9 24-2 19 6 13C-2 12 1 2 9 7Z"/><circle cx="12" cy="12" r="2.5"/>'
icons.Snow='<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-.7-.7-4m11.4 13.4-.7-4 4-.7m-18 0 4 .7-.7 4m11.4-13.4-.7 4 4 .7"/>'
icons.Bubbles='<circle cx="9" cy="14" r="6.6"/><circle cx="18" cy="5" r="3.5"/><path d="M6 13a3 3 0 0 1 3-2"/>'
icons.Feather='<path d="M12 12C5-1-3 5 5 13c-6 5 3 12 7 1 4 11 13 4 7-1 8-8 0-14-7-1Zm0-1-2-7m2 7 2-7"/>'
icons.ZoomIn='<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5M7 10.5h7M10.5 7v7"/>'
icons.Move=icons.Move||'<path d="M12 2v20M2 12h20M9 5l3-3 3 3m-6 14 3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>'
function openMovie(){SketchMovie.open()}
on('animate',openMovie)
