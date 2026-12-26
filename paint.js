const $=id=>document.getElementById(id),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const ctx=c=>c.getContext('2d')
function rgb(s){let i=parseInt(s.slice(1),16);return [i>>16,i>>8&255,i&255]}
function hex(r,g,b){return '#'+[r,g,b].map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,'0')).join('')}
const brushes={
 water:['Watercolor',38,74,'Layer translucent washes. Wet edges pool and pigment settles into the paper.'],
 pencil:['Pencil',6,85,'Tilt your Pencil for broader grainy shading. Use a light touch for delicate lines.'],
 ink:['Ink pen',9,100,'Draw a smooth, fine line with a pressure-sensitive nib.'],
 marker:['Marker',42,86,'Lay down an even ribbon with a chisel tip. Lift and draw again to darken.'],
 pastel:['Pastel',33,87,'Drag broken, chalky pigment across the paper.'],
 blend:['Blend',64,68,'Pull wet color from one area into another on the active layer. Start on the color you want to spread.'],
 erase:['Eraser',45,100,'Remove paint on the active layer. Lower opacity to lift a little pigment.'],
 fill:['Fill',24,100,'Tap inside a closed shape. Tolerance controls which nearby shades are filled.'],
 air:['Airbrush',105,49,'Build soft gradients with several light passes.'],
 shadow:['Shade',88,42,'Deepen colors under the brush. Each pass adds a soft shadow.'],
 light:['Highlight',76,55,'Lift color toward a warm light with a feathered edge.'],
 oil:['Gouache',44,98,'Opaque pigment with a streaky bristle edge.'],
 line:['Line',6,100,'Drag from one end of a straight line to the other.'],
 oval:['Ellipse',6,100,'Drag across the diagonal of an ellipse.'],
 rect:['Rectangle',6,100,'Drag between opposite corners to outline a rectangle.']
}
let tools=Object.fromEntries(Object.entries(brushes).map(([k,v])=>[k,{size:v[1],opacity:v[2]}]))
let tool='water',color='#8857df',picking=false,hand=false
let prefs={pressure:true,pen:false,mirror:false,smooth:24,grain:68,wet:65}
let art,W=0,H=0,buffer,back,stamp,mixPad,historyStack=[],redoStack=[],stroke
const surface=$('surface'),screen=ctx(surface),active=()=>art.layers[art.index]
const full=()=>[0,0,W,H],bounds=(x,y,x2,y2,margin=0)=>{
  let a=clamp(Math.floor(Math.min(x,x2)-margin),0,W),b=clamp(Math.floor(Math.min(y,y2)-margin),0,H)
  return [a,b,Math.max(0,Math.min(W,Math.ceil(Math.max(x,x2)+margin))-a),Math.max(0,Math.min(H,Math.ceil(Math.max(y,y2)+margin))-b)]
}
function union(a,b){if(!a)return b;if(!b)return a;return bounds(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0]+a[2],b[0]+b[2]),Math.max(a[1]+a[3],b[1]+b[3]))}
function render(rect=full()){
  if(!art||!rect[2]||!rect[3])return
  screen.save();screen.fillStyle=art.paper;screen.fillRect(...rect)
  for(const l of art.layers)if(l.visible&&l.opacity>0){
    if(l.effect){adjustPixels(screen,rect,l.effect,l.opacity/100);continue}
    screen.globalAlpha=l.opacity/100;screen.globalCompositeOperation=l.mode
    screen.drawImage(l.canvas,...rect,...rect)
  }
  screen.restore()
}
function layer(name,canvas=make(W,H),options={}){return {name,canvas,opacity:100,visible:true,mode:'source-over',locked:false,...options}}
function record(change,bytes=0){
  historyStack.push({change,bytes});redoStack=[]
  let sum=historyStack.reduce((a,b)=>a+b.bytes,0)
  while(historyStack.length>56||sum>48e6&&historyStack.length>1)sum-=historyStack.shift().bytes
  syncHistory();dirty()
}
function savePixels(l,rect,from=back){
  if(!rect||!rect[2]||!rect[3])return
  let pixels=ctx(from).getImageData(...rect)
  record(()=>{const c=ctx(l.canvas),prev=c.getImageData(...rect);c.putImageData(pixels,rect[0],rect[1]);pixels=prev;art.index=art.layers.findIndex(item=>item.canvas===l.canvas);active().cached=null;l.cached=null},pixels.data.byteLength)
  l.cached=null
}
function snapshot(){
  const capture=()=>art.layers.map(({cached,...l})=>l)
  let old=capture(),sel=art.index,paper=art.paper
  return ()=>{let a=capture();[art.index,sel]=[sel,art.index];[art.paper,paper]=[paper,art.paper]
    art.layers=old.map(l=>{const existing=art.layers.find(q=>q.canvas===l.canvas);if(!existing)return l
      return Object.assign(existing,l,{cached:null})});old=a}
}
function applyLayers(fn,bytes=0){let swap=snapshot();fn();record(swap,bytes);render();syncTitle()}
function syncHistory(){$('undo').disabled=!historyStack.length;$('redo').disabled=!redoStack.length}
function step(redo){
  if(stroke||!art)return
  let src=redo?redoStack:historyStack,dst=redo?historyStack:redoStack
  let v=src.pop();if(!v)return
  v.change();dst.push(v);render();syncHistory();syncTitle();dirty()
}
// Deterministic paper grain combines fine and coarse noise at a fixed position on the sheet.
function seeded(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}}
function grainTile(){
  const c=make(256,256),g=ctx(c),data=g.createImageData(256,256),a=data.data,random=seeded(4892)
  let grid=Array.from({length:4096},random)
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const j=y*256+x,i=j*4,r=grid[(y>>2)*64+(x>>2)]*.42+random()*.58
    a[i+3]=clamp((r-.14)*1.4)**1.9*249
  }
  g.putImageData(data,0,0);return c
}
const grain=grainTile()
function tip(type,col,size){
  const n=Math.round(clamp(size*1.65,36,200))
  let c=make(n,n),g=ctx(c),dat=g.createImageData(n,n),p=dat.data,[R,G,B]=rgb(col),rand=seeded(890)
  const bristles=Array.from({length:n},rand),wet=prefs.wet/100
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let i=(y*n+x)*4,u=x*2/n-1,v=y*2/n-1,r=Math.sqrt(u*u+v*v),angle=Math.atan2(v,u),a=0
    const noise=rand()
    if(type==='water'){
      const f=r+.039*Math.sin(angle*6)+.021*Math.sin(angle*11)+.02*Math.cos(angle*17)+.013*noise
      const bloom=Math.sin(u*8+Math.cos(v*9))*Math.sin(v*9+1.3*u)
      a=clamp((.92-f)*9)*(.18-.09*wet+.058*bloom+.065*noise+wet*.35*Math.exp(-((f-.79)**2)/.002))
    }else if(type==='pastel')a=clamp((.99-r)*6)*noise**2*.86
    else if(type==='pencil')a=clamp((1-r)*1.4)*(.1+.66*noise)
    else if(type==='oil')a=clamp((1-r)*5)*(.22+bristles[x]*.78)
    else a=clamp(1-r*r)**3*.15
    p[i]=R;p[i+1]=G;p[i+2]=B;p[i+3]=clamp(a)*255
  }
  g.putImageData(dat,0,0);return c
}
function dab(g,b,x,y,s,nib,rng,tilt=0){
  if(b==='ink'||b==='erase'){g.beginPath();g.arc(x,y,s*.5,0,Math.PI*2);g.fill();return}
  g.save();g.translate(x,y)
  if(b==='marker'){g.rotate(-.48);g.fillRect(-s*.5,-s*.19,s,.38*s)}
  else{
    if(b==='water'||b==='pastel')g.rotate(rng()*.82)
    if(b==='pencil'&&tilt>0){g.rotate(-.4);g.scale(1+tilt*1.8,1)}
    g.drawImage(nib,-s/2,-s/2,s,s)
  }
  g.restore()
}
function texture(g,b,rect){
  const amount={water:.4,pencil:.97,pastel:1.15,oil:.19}[b]
  if(!amount||!prefs.grain)return
  g.save();g.globalCompositeOperation='destination-out';g.globalAlpha=clamp(amount*prefs.grain/100)
  g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(...rect);g.restore()
}
function showStroke(c,b,col,size,opacity){
  let g=ctx(c),w=c.width,h=c.height
  g.clearRect(0,0,w,h)
  if(b==='erase'||b==='blend'||b==='fill'||['rect','line','oval'].includes(b))b=b==='blend'?'air':'ink'
  let base=clamp(13+size*.93,9,80),nib=tip(b,col,base),rnd=seeded(39)
  g.fillStyle=col
  let i=0
  while(i<1){
    let x=w*(.065+.87*i),y=h*(.51+.213*Math.sin(2.43*Math.PI*i+1.25))
    let s=base*(.24+.84*Math.sin(Math.PI*i)**.72)
    dab(g,b,x,y,s,nib,rnd)
    i+=Math.max(.65,s*(b==='water'?.088:b==='ink'?.06:.059))/w
  }
  texture(g,b,[0,0,w,h]);c.style.opacity=opacity/100
}
function startStroke(pt,brush){
  let l=active(),t=tools[brush],s=t.size
  if(l.effect){toast('Choose a paint layer in Layers to draw');return}
  if(!l.visible||l.locked||!l.opacity){toast('Choose a visible, unlocked paint layer in Layers');return}
  if(brush==='fill'){flood(pt);return}
  stroke={last:pt,from:pt,rect:null,part:null,brush,s,opacity:t.opacity/100,l,random:seeded(Date.now()),shape:['line','oval','rect'].includes(brush)}
  const bg=ctx(back);bg.clearRect(0,0,W,H);bg.drawImage(l.canvas,0,0)
  if(brush==='blend'){mixPad=blendBrush();mixPad.dabAt(pt.x,pt.y,s*pt.p,0);return}
  const g=ctx(buffer);g.clearRect(0,0,W,H)
  let col=brush==='shadow'?'#423055':brush==='light'?'#fff5d4':color
  g.fillStyle=g.strokeStyle=col
  stamp=tip(brush,col,s)
  drawSegment(pt,true);flush()
}
// Work in linear light with color premultiplied by coverage. Transparent pixels
// carry no pigment. A blend replaces a fraction of the sample instead of
// stamping a translucent copy over it, so repeated passes cannot build opacity.
const blendLinear=Float32Array.from({length:256},(_,n)=>{
  const v=n/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
})
const blendDisplay=Uint8ClampedArray.from({length:16385},(_,n)=>{
  const v=n/16384;return 255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)
})
function blendBrush(){
  // Read only touched tiles. Keep them in floating point across input events
  // and round once when displaying, without feeding display errors back in.
  const tiles=new Map(),pending=new Set(),size=96,cols=Math.ceil(W/size)
  let red=0,green=0,blue=0,alpha=0
  function tile(x,y){
    let id=y*cols+x,cell=tiles.get(id)
    if(cell)return cell
    const left=x*size,top=y*size,width=Math.min(size,W-left),height=Math.min(size,H-top)
    const img=ctx(back).getImageData(left,top,width,height),a=img.data,f=new Float32Array(a.length)
    for(let i=0;i<f.length;i+=4){
      const opacity=a[i+3]/255
      f[i]=blendLinear[a[i]]*opacity;f[i+1]=blendLinear[a[i+1]]*opacity
      f[i+2]=blendLinear[a[i+2]]*opacity;f[i+3]=opacity
    }
    cell={left,top,width,height,img,f,changed:null};tiles.set(id,cell)
    return cell
  }
  function dabAt(x,y,diameter,travel){
    const radius=Math.max(1.25,diameter/2),inv=1/(radius*radius)
    const l=Math.max(0,Math.floor(x-radius)),r=Math.min(W,Math.ceil(x+radius))
    const t=Math.max(0,Math.floor(y-radius)),b=Math.min(H,Math.ceil(y+radius))
    if(r<=l||b<=t){alpha=red=blue=green=0;return}
    let R=0,G=0,B=0,A=0,sum=0
    const patches=[]
    for(let j=Math.floor(t/size);j*size<b;j++)for(let i=Math.floor(l/size);i*size<r;i++){
      const c=tile(i,j),{left,top,width,height,f}=c
      const x0=Math.max(left,l),x1=Math.min(left+width,r),y0=Math.max(top,t),y1=Math.min(top+height,b)
      patches.push({c,x0,x1,y0,y1})
      for(let v=y0;v<y1;v++){
        let row=1-(v+.5-y)**2*inv,k=((v-top)*width+x0-left)*4
        for(let u=x0;u<x1;u++,k+=4){
          let w=row-(u+.5-x)**2*inv
          if(w<=0)continue
          w*=w
          sum+=w;R+=f[k]*w;G+=f[k+1]*w;B+=f[k+2]*w;A+=f[k+3]*w
        }
      }
    }
    if(!sum)return
    const d=travel/radius,pickup=alpha<1/510?1:1-Math.exp(-2.45*d)
    red+=(R/sum-red)*pickup;green+=(G/sum-green)*pickup
    blue+=(B/sum-blue)*pickup;alpha+=(A/sum-alpha)*pickup
    if(!travel||!A&&alpha<1/510)return
    // Distance-based strength gives consistent softness even when the Pencil
    // sends many coalesced samples. A stationary tap picks up color only.
    const amount=1-Math.exp(-3.5*stroke.opacity*d)
    let touched=false
    for(const {c,x0,x1,y0,y1} of patches){
      const {left,top,width,f}=c
      let changed=false
      for(let v=y0;v<y1;v++){
        let row=1-(v+.5-y)**2*inv,k=((v-top)*width+x0-left)*4
        for(let u=x0;u<x1;u++,k+=4){
          let w=row-(u+.5-x)**2*inv
          if(w<=0)continue
          const dr=red-f[k],dg=green-f[k+1],db=blue-f[k+2],da=alpha-f[k+3]
          if(Math.abs(dr)+Math.abs(dg)+Math.abs(db)+Math.abs(da)<1e-7)continue
          w*=w*amount
          f[k]+=dr*w;f[k+1]+=dg*w;f[k+2]+=db*w;f[k+3]+=da*w
          changed=true
        }
      }
      if(changed){
        touched=true;pending.add(c)
        c.changed=union(c.changed,[x0,y0,x1-x0,y1-y0])
      }
    }
    if(touched){
      const rect=[l,t,r-l,b-t]
      stroke.rect=union(stroke.rect,rect);stroke.part=union(stroke.part,rect)
    }
  }
  function paint(dest){
    for(const c of pending){
      const [x,y,w,h]=c.changed,{width,top,left,img,f}=c,a=img.data
      for(let v=y-top;v<y-top+h;v++){
        let k=(v*width+x-left)*4
        for(let m=k+4*w;k<m;k+=4){
          const opacity=f[k+3],s=opacity>0?16384/opacity:0
          a[k]=blendDisplay[Math.min(16384,Math.round(f[k]*s))]
          a[k+1]=blendDisplay[Math.min(16384,Math.round(f[k+1]*s))]
          a[k+2]=blendDisplay[Math.min(16384,Math.round(f[k+2]*s))]
          a[k+3]=Math.round(opacity*255)
        }
      }
      dest.putImageData(img,left,top,x-left,y-top,w,h)
      c.changed=null
    }
    pending.clear()
  }
  return {dabAt,paint}
}
function drawSegment(to,initial=false){
  let t=stroke,{brush:b,s,last:p}=t,g=ctx(buffer)
  const pad=b==='pencil'?2*s+3:s+4
  let r=bounds(p.x,p.y,to.x,to.y,pad)
  if(t.shape){
    const a=t.from;r=union(t.rect,bounds(a.x,a.y,to.x,to.y,pad))
    g.clearRect(...r);g.lineWidth=s;g.lineCap='round';g.lineJoin='round'
    g.beginPath()
    if(b==='rect')g.rect(a.x,a.y,to.x-a.x,to.y-a.y)
    else if(b==='oval')g.ellipse((a.x+to.x)/2,(a.y+to.y)/2,Math.abs(to.x-a.x)/2,Math.abs(to.y-a.y)/2,0,0,7)
    else{g.moveTo(a.x,a.y);g.lineTo(to.x,to.y)}
    g.stroke()
  }else{
    let n=Math.hypot(to.x-p.x,to.y-p.y)
    const spacing=Math.max(.45,s*(b==='water'?.086:b==='blend'?.096:b==='pastel'?.13:b==='marker'?.038:.075)*Math.min(to.p,p.p))
    if(!initial && n<spacing*.45)return
    const count=Math.max(1,Math.ceil(n/spacing))
    for(let i=1;i<=count;i++){
      let u=i/count,x=p.x+(to.x-p.x)*u,y=p.y+(to.y-p.y)*u,k=p.p+(to.p-p.p)*u
      let diameter=Math.max(1,s*k)
      if(b==='blend'){mixPad.dabAt(x,y,diameter,n/count);continue}
      if(b==='ink'||b==='erase'){
        if(i===1){g.beginPath();g.moveTo(p.x,p.y);g.lineTo(to.x,to.y);g.lineCap='round';g.lineWidth=Math.max(1,(p.p+to.p)*s/2);g.stroke()}
        if(i<count)continue
      }
      dab(g,b,x,y,diameter,stamp,t.random,to.tilt)
      if(prefs.mirror)dab(g,b,W-x,y,diameter,stamp,t.random,to.tilt)
    }
    if(b==='blend'){t.last=to;return}
    if(prefs.mirror)r=union(r,[W-r[0]-r[2],r[1],r[2],r[3]])
  }
  t.last=to;t.rect=union(t.rect,r);t.part=union(t.part,r)
}
function flush(){
  let t=stroke;if(!t||!t.part)return
  let d=ctx(t.l.canvas),r=t.part;t.part=null
  if(!r[2]||!r[3])return
  if(t.brush==='blend')mixPad.paint(d)
  else{
    d.clearRect(...r);d.drawImage(back,...r,...r);d.save()
    d.globalCompositeOperation=({erase:'destination-out',shadow:'multiply',light:'screen'})[t.brush]||'source-over'
    d.globalAlpha=t.opacity;d.drawImage(buffer,...r,...r);d.restore()
  }
  render(r)
}
function finishStroke(cancel=false){
  if(!stroke)return
  let {l,rect:r,brush:b}=stroke
  if(r&&r[2]&&r[3]){
    if(cancel){const d=ctx(l.canvas);d.clearRect(...r);d.drawImage(back,...r,...r);render(r)}
    else{
      if(['water','pencil','pastel','oil'].includes(b)){texture(ctx(buffer),b,r);stroke.part=r}
      flush();savePixels(l,r);recentColor()
    }
  }
  stroke=null;mixPad=null
}
function flood(pt){
  let x=Math.floor(pt.x),y=Math.floor(pt.y)
  if(x<0||y<0||x>=W||y>=H)return
  const data=screen.getImageData(0,0,W,H).data,start=y*W+x
  let i=start*4,rr=data[i],gg=data[i+1],bb=data[i+2]
  let c=ctx(active().canvas),raw=c.getImageData(0,0,W,H),pix=raw.data
  const [cr,cg,cb]=rgb(color),alpha=tools.fill.opacity/100,limit=tools.fill.size
  const seen=new Uint8Array(W*H),queue=new Int32Array(W*H)
  let count=0,pos=0,left=x,right=x,top=y,bt=y
  function push(i){if(!seen[i]){seen[i]=1;queue[count++]=i}}
  push(start)
  while(pos<count){
    let j=queue[pos++],q=j*4
    if(Math.max(Math.abs(data[q]-rr),Math.abs(data[q+1]-gg),Math.abs(data[q+2]-bb))>limit)continue
    let fx=j%W,fy=Math.floor(j/W)
    left=Math.min(left,fx);right=Math.max(right,fx);top=Math.min(top,fy);bt=Math.max(bt,fy)
    let a=pix[q+3]/255*(1-alpha),out=a+alpha
    pix[q]=(cr*alpha+pix[q]*a)/out;pix[q+1]=(cg*alpha+pix[q+1]*a)/out
    pix[q+2]=(cb*alpha+pix[q+2]*a)/out;pix[q+3]=out*255
    if(fx)push(j-1);if(fx<W-1)push(j+1);if(fy)push(j-W);if(fy<H-1)push(j+W)
  }
  const rect=[left,top,right-left+1,bt-top+1]
  savePixels(active(),rect,active().canvas);c.putImageData(raw,0,0,...rect);render(rect);recentColor()
}
