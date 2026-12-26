const looks={
  vivid:['Vivid',[1.32,-.25,-.07,-5,-.11,1.19,-.08,-4,-.11,-.2,1.36,-6]],
  amber:['Golden hour',[1.07,.07,0,10,.02,.99,0,3,0,.07,.84,2]],
  mist:['Sea glass',[.88,.03,0,6,0,.94,.1,7,.03,.02,1.02,9]],
  blush:['Rose tint',[1,.08,.02,10,.06,.77,.1,9,.08,.01,.96,6]],
  vintage:['Vintage',[.73,.31,.09,13,.19,.72,.11,6,.19,.23,.4,20]],
  graphite:['Monochrome',[.299,.587,.114,0,.299,.587,.114,0,.299,.587,.114,0]],
  matte:['Soft matte',[.78,.06,.02,31,.04,.77,.03,28,.05,.06,.74,31]],
  twilight:['Twilight',[.82,.04,.05,12,.01,.82,.02,8,.04,.01,1.02,18]]
}
function safeFilter(key){return Object.hasOwn(looks,key)?key:null}
function adjustPixels(g,region,key,t){
  const a=looks[key][1],pixels=g.getImageData(...region),d=pixels.data
  for(let i=0;i<d.length;i+=4){
    let r=d[i],green=d[i+1],b=d[i+2]
    d[i]=r+(r*a[0]+green*a[1]+b*a[2]+a[3]-r)*t
    d[i+1]=green+(r*a[4]+green*a[5]+b*a[6]+a[7]-green)*t
    d[i+2]=b+(r*a[8]+green*a[9]+b*a[10]+a[11]-b)*t
  }
  g.putImageData(pixels,region[0],region[1])
}
const finishes={gloss:'Gloss',sparkle:'Sparkles',prism:'Iridescent',grain:'Paper grain',bokeh:'Sun flecks',frame:'Vignette'}
const decals=['Monarch','Hibiscus','Hummingbird','Sunflower','Little fox','Monstera','Blue butterfly','Puppy','Moon','Heart','Sea turtle','Lavender']
const cells=[[7,47,353,284],[360,9,355,345],[727,5,363,345],[1090,3,354,342],[21,354,300,368],[358,361,355,359],[717,375,372,319],[1092,350,331,367],[10,729,346,349],[356,738,354,340],[709,742,377,337],[1095,728,345,350]]
let stickerBook
function decorate(c,key,opts) {
  let {x,y,size,angle,seed}=opts,w=c.width,h=c.height,m=Math.min(w,h),g=ctx(c),rand=seeded(seed)
  g.save()
  if(typeof key==='number'){
    const cell=cells[key],s=size*m/100/Math.max(cell[2],cell[3]),sw=cell[2]*s,sh=cell[3]*s
    g.translate(w*x,h*y);g.rotate(angle*Math.PI/180)
    g.shadowColor='rgba(30,18,55,.28)';g.shadowBlur=sw*.019;g.shadowOffsetY=sw*.014
    g.imageSmoothingQuality='high';g.drawImage(stickerBook,...cell,-sw*.5,-sh*.5,sw,sh)
  }else if(key==='gloss'||key==='prism'){
    const a=(angle+30)*Math.PI/180,rad=Math.hypot(w,h)*.44,dx=Math.cos(a)*rad,dy=Math.sin(a)*rad
    let grad=g.createLinearGradient(w*x-dx,h*y-dy,w*x+dx,h*y+dy)
    const stops=key==='gloss'?[[0,'#fff0'],[.17,'#ffffff27'],[.29,'#ffffffa0'],[.294,'#ffffff17'],[.36,'#ffffff65'],[.377,'#ffffff17'],[.41,'#fff0'],[.56,'#ffffff05'],[.657,'#ffffff91'],[.67,'#ffffff1f'],[.94,'#fff0']]:[[0,'#ae63fe66'],[.21,'#ff6ea48c'],[.4,'#ffe78394'],[.56,'#76ffe187'],[.74,'#7ab1ff91'],[.91,'#dfa1ff7e'],[1,'#ff71a999']]
    stops.forEach(([p,v])=>grad.addColorStop(p,v));g.fillStyle=grad;g.fillRect(0,0,w,h)
    if(key==='gloss'){
      g.translate(w*x,h*y)
      g.rotate(angle*Math.PI/180)
      const band=g.createLinearGradient(0,-h*.45,0,.09*h)
      band.addColorStop(0,'#ffffff06');band.addColorStop(1,'#ffffff50')
      g.fillStyle=band;g.beginPath();g.moveTo(-w,-h);g.lineTo(w,-h);g.lineTo(w,-.28*h)
      g.bezierCurveTo(.4*w,-.49*h,-.12*w,.34*h,-w,-.23*h);g.fill()
    }
  }else if(key==='grain'){
    const tile=make(320,320),tg=ctx(tile),p=tg.createImageData(320,320)
    for(let i=0;i<p.data.length;i+=4){
      let v=rand()>.46?255:31
      p.data[i]=p.data[i+1]=p.data[i+2]=v;p.data[i+3]=rand()**2*96
    }
    tg.putImageData(p,0,0);g.fillStyle=g.createPattern(tile,'repeat');g.fillRect(0,0,w,h)
  }else if(key==='frame'){
    let grad=g.createRadialGradient(w*x,h*y,.24*m,w*x,h*y,Math.hypot(w,h)*.54)
    grad.addColorStop(0,'#29134000');grad.addColorStop(.52,'#29134016');grad.addColorStop(1,'#291340cb')
    g.fillStyle=grad;g.fillRect(0,0,w,h)
  }else{
    const star=key==='sparkle'
    for(let j=0;j<(star?64:35);j++){
      let px=j===0?w*x:w*rand(),py=j===0?h*y:h*rand(),r=m*size*.01*(j===0?.17:star?.02+rand()**3*.11:.055+rand()**2*.37)
      let grad=g.createRadialGradient(px,py,0,px,py,r*1.6)
      grad.addColorStop(0,star?'#fffae4ff':'#fff6c89c')
      grad.addColorStop(.55,star?'#ffd96842':'#ffe4924f');grad.addColorStop(.62,star?'#ffd96834':'#fff9de54');grad.addColorStop(1,'#ffe7ad00')
      g.fillStyle=grad;g.fillRect(px-r*2,py-r*2,4*r,4*r)
      if(star){
        g.save();g.translate(px,py);g.rotate((rand()-.5)*.7);g.scale(r,r)
        g.beginPath();g.moveTo(0,-1.25)
        for(let a=0;a<4;a++){g.quadraticCurveTo(.08,-.08,1.25,0);g.rotate(Math.PI/2)}
        g.fillStyle=j%4===0?'#ffdc72':'#ffffff';g.fill();g.restore()
      }
    }
  }
  g.restore()
}
function effects(){
  if(art.layers.length>=8){dialog('Effects & stickers','<p>All eight layers are in use. Free a layer or export a PNG and open that image to start a fresh set of layers.</p>'+btn('seeLayer','Layers','Layers'));on('seeLayer',layerPanel);return}
  let tab='Finish',key='gloss',strength=72,opts={x:.5,y:.5,size:26,angle:0,seed:Math.floor(Math.random()*99999)},pending=0
  dialog('Effects & stickers','<div class="fxbody"><div class="stage"><canvas id="fx"></canvas><span id="fxnote"></span></div><div class="stack fxcontrols"><div class="row">'+['Finish','Filters','Stickers'].map(s=>'<button class="chip grow" data-tab="'+s+'">'+s+'</button>').join('')+'</div><div id="fxpick"></div><div id="fxcontrols" class="stack"></div><div class="row">'+btn('shuffle','Shuffle','RefreshCcw')+btn('addfx','Add layer','Plus','primary grow')+'</div></div></div>','wide')
  const c=$('fx'),note=$('fxnote'),m=900/Math.max(W,H)
  c.width=W*m;c.height=H*m
  function draw(){
    const g=ctx(c);g.globalAlpha=1;g.drawImage(surface,0,0,c.width,c.height)
    if(tab==='Filters')adjustPixels(g,[0,0,c.width,c.height],key,strength/100)
    else if(tab!=='Stickers'||stickerBook){g.globalAlpha=strength/100;decorate(c,key,opts);g.globalAlpha=1}
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(()=>{pending=0;draw()})}
  function move(e){if(tab==='Filters'||key==='grain')return
    let r=c.getBoundingClientRect();opts.x=clamp((e.clientX-r.left)/r.width);opts.y=clamp((e.clientY-r.top)/r.height);schedule()}
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);move(e)}
  c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))move(e)}
  function panel(){
    const sticker=tab==='Stickers',random=['sparkle','bokeh'].includes(key),rotatable=sticker||['gloss','prism'].includes(key)
    note.textContent=tab==='Filters'?'Changes follow the artwork underneath.':key==='grain'?'Adjust the strength to soften the texture.':sticker?'Drag on the picture to place your sticker.':'Touch the picture to move the effect.'
    $('shuffle').hidden=!random
    $('fxcontrols').innerHTML=(sticker||random?range('stickerSize','Size',opts.size,95,4):'')+(rotatable?range('turn','Angle',opts.angle,180,-180,'°'):'')+range('strength','Strength',strength,100,1)
    if(rotatable)slide('turn',v=>{opts.angle=v;schedule()})
    if(sticker||random)slide('stickerSize',v=>{opts.size=v;schedule()})
    slide('strength',v=>{strength=v;schedule()})
    content.querySelectorAll('[data-option]').forEach(b=>b.classList.toggle('selected',b.dataset.option===String(key)))
    schedule()
  }
  async function select(t){
    tab=t;key=tab==='Stickers'?0:tab==='Finish'?'gloss':'vivid';strength=tab==='Stickers'?100:72
    content.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t))
    let group=$('fxpick')
    group.className=tab==='Stickers'?'decals':'looklist'
    $('addfx').disabled=false
    if(tab==='Stickers'){
      if(!stickerBook){
        $('addfx').disabled=true;group.textContent='Loading stickers…'
        try{stickerBook=await imageFrom('stickers.webp')}catch{group.textContent='Connect to load the sticker sheet.';return}
        if(!c.isConnected||tab!=='Stickers')return
        $('addfx').disabled=false
      }
      group.innerHTML=decals.map((d,i)=>'<button aria-label="'+d+'" title="'+d+'" data-option="'+i+'"><canvas width="136" height="136"></canvas></button>').join('')
      group.querySelectorAll('canvas').forEach((small,i)=>decorate(small,i,{x:.5,y:.5,angle:0,size:89}))
    }else{
      group.innerHTML=Object.entries(tab==='Filters'?looks:finishes).map(([k,v])=>'<button data-option="'+k+'">'+(tab==='Filters'?v[0]:v)+'</button>').join('')
    }
    panel()
  }
  content.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>select(b.dataset.tab))
  on('fxpick',e=>{const b=e.target.closest('[data-option]');if(!b)return;key=tab==='Stickers'?+b.dataset.option:b.dataset.option;panel()})
  on('shuffle',()=>{opts.seed++;draw()})
  on('addfx',()=>{
    const filter=tab==='Filters',name=filter?looks[key][0]:tab==='Stickers'?decals[key]:finishes[key]
    const l=layer(name,make(W,H),{effect:filter?key:null,opacity:strength})
    if(filter)ctx(l.canvas).drawImage(c,0,0,W,H)
    else decorate(l.canvas,key,opts)
    applyLayers(()=>art.layers.push(l),W*H*4);closeModal();toast(name+' added to Layers')
  })
  select(tab)
}
on('effects',effects)
