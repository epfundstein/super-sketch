'use strict'
document.querySelectorAll('[data-i]').forEach(el=>el.outerHTML=ic(el.dataset.i))
const on=(id,fn)=>$(id).onclick=fn,esc=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const btn=(id,name,i='',style='soft')=>'<button class="'+style+'" id="'+id+'">'+(i?ic(i):'')+esc(name)+'</button>'
const range=(key,label,v,max=100,min=0,unit='%')=>'<label class="slider"><span>'+label+'</span><output>'+v+unit+'</output><input aria-label="'+label+'" type="range" id="'+key+'" min="'+min+'" max="'+max+'" value="'+v+'" data-unit="'+unit+'"></label>'
const toggle=(key,label,value)=>'<label class="toggle">'+label+'<input type="checkbox" id="'+key+'" '+(value?'checked':'')+'></label>'
const sheet=$('modal'),content=$('content')
function bar(input){input.style.setProperty('--p',100*(input.value-input.min)/(input.max-input.min)+'%')}
function slide(k,fn){let el=$(k);bar(el);el.oninput=()=>{bar(el);el.previousElementSibling.textContent=el.value+el.dataset.unit;fn(+el.value)}}
function dialog(name,html,size=''){
  hideInspector();$('modalname').textContent=name;sheet.className=size;content.innerHTML=html
  if(!sheet.open)sheet.showModal();content.scrollTop=0;content.querySelectorAll('input[type=range]').forEach(bar)
}
function closeModal(){sheet.close()}
on('close',closeModal)
sheet.addEventListener('click',e=>{if(e.target===sheet){let r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}})
let timer
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('show'),2100)}
function ask(title,question,confirm,fn){
  dialog(title,'<p>'+esc(question)+'</p><div class="row">'+btn('cancel','Cancel')+btn('yes',confirm,'','danger grow')+'</div>')
  on('cancel',closeModal);on('yes',()=>{closeModal();fn()})
}
function nameBox(title,v,fn){
  dialog(title,'<input id="change" type="text" maxlength="60" aria-label="Name" value="'+esc(v)+'">'+btn('ok','Done','Check','primary'))
  let c=$('change');c.select();c.focus()
  on('ok',()=>{const n=c.value.trim();if(!n)return;c.blur();closeModal();fn(n)})
  c.onkeydown=e=>{if(e.key==='Enter')$('ok').click()}
}
const get=(key,d)=>{try{return JSON.parse(localStorage.getItem('ss-'+key))??d}catch{return d}}
const set=(key,value)=>{try{localStorage.setItem('ss-'+key,JSON.stringify(value))}catch{}}
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8)
const imageFrom=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error('Could not read this picture. Try a JPEG or PNG.'));im.src=src})
function fitImage(c,img,pad=0){
  const s=Math.min(c.width/img.width,c.height/img.height)*(1-pad*2),w=img.width*s,h=img.height*s
  let g=ctx(c);g.imageSmoothingQuality='high';g.drawImage(img,(c.width-w)/2,(c.height-h)/2,w,h)
}
function thumb(c,max=292){
  let n=max/Math.max(c.width,c.height),p=make(Math.round(c.width*n),Math.round(c.height*n))
  ctx(p).fillStyle='white';ctx(p).fillRect(0,0,p.width,p.height);fitImage(p,c)
  let src=p.toDataURL('image/jpeg',.84);p.width=p.height=1;return src
}
let db,changed=false,saveTimer,writing=Promise.resolve(),switching=false
const temp=new Map()
async function openDB(){
  try{db=await new Promise((ok,fail)=>{let req=indexedDB.open('SuperSketchStudio',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('art',{keyPath:'id'})
    req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error)
  })}catch{db=null}
}
function transact(mode,fn){return new Promise((ok,fail)=>{
  const tx=db.transaction('art',mode),req=fn(tx.objectStore('art'))
  tx.oncomplete=()=>ok(req.result);tx.onabort=tx.onerror=()=>fail(tx.error)
})}
async function readArt(key){return temp.get(key)||(db&&await transact('readonly',s=>s.get(key)))}
async function allArt(){
  let m=new Map(temp)
  if(db)await new Promise((ok,fail)=>{
    let req=db.transaction('art').objectStore('art').openCursor()
    req.onsuccess=()=>{let c=req.result;if(!c)return ok()
      const {id,title,thumb,time}=c.value;if(!m.has(id))m.set(id,{id,title,thumb,time});c.continue()}
    req.onerror=()=>fail(req.error)
  })
  return [...m.values()].sort((a,b)=>b.time-a.time)
}
function status(what){const el=$('saved');el.title=what;el.setAttribute('aria-label',what)
  el.innerHTML=ic(what==='Saved on this device'?'CloudCheck':what==='Saving'?'Cloud':'CloudOff')}
function dirty(){
  changed=true;status('Saving');clearTimeout(saveTimer);saveTimer=setTimeout(save,650)
}
function serialize(){
  return {format:'SuperSketch-1',...art,w:W,h:H,thumb:thumb(surface),time:Date.now(),layers:art.layers.map(l=>{
    if(!l.cached)l.cached=l.canvas.toDataURL('image/png')
    if(l.cached.length<32)throw Error('Canvas unavailable')
    const {canvas,cached,...props}=l;return {...props,src:cached}
  })}
}
async function save(){
  if(!art||!changed)return writing
  if(stroke){clearTimeout(saveTimer);saveTimer=setTimeout(save,400);return writing}
  clearTimeout(saveTimer)
  let data
  try{data=serialize()}catch{status('Export to save your work');toast('Use Export to save your work');return false}
  changed=false
  writing=writing.then(async()=>{
    try{
      if(!db)throw Error()
      await transact('readwrite',s=>s.put(data));set('last',data.id);temp.delete(data.id)
      if(art.id===data.id&&!changed)status('Saved on this device')
    }catch{
      temp.set(data.id,data);status('Session only');toast('Device storage unavailable. Export an editable copy before leaving.')
    }
    return true
  })
  return writing
}
window.addEventListener('pagehide',()=>{finishStroke();save()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){finishStroke();save()}})
function syncTitle(){
  $('title').textContent=art.title
  $('guide').hidden=!art.layers.some(l=>l.guide)&&!art.reference
  document.title=art.title+' · Super Sketch'
}
function adopt(obj,w,h,autosave=true){
  for(let c of [buffer,back,...(art?.layers||[]).map(l=>l.canvas)])if(c)c.width=c.height=1
  W=surface.width=w;H=surface.height=h;buffer=make(W,H);back=make(W,H);art=obj
  historyStack=[];redoStack=[];syncHistory();syncTitle();changed=false
  $('floating').hidden=true;$('reference').removeAttribute('src')
  hand=picking=false;refresh();fit();render();closeModal()
  if(autosave)dirty();else{set('last',art.id);status(temp.has(art.id)?'Session only':'Saved on this device')}
}
async function transition(fn){
  if(switching)return
  switching=true
  try{finishStroke();if(await save()===false)return;await fn()}catch(e){failure(e.message||'Please try again.')}finally{switching=false}
}
function failure(message){dialog('Couldn’t open that', '<p>'+esc(message)+'</p>'+btn('dismiss','OK'));on('dismiss',closeModal)}
function fresh(title,w,h,source=null,pad=0,kind='outline',opacity=48,ref=null,paper='#ffffff',template=''){
  return transition(async()=>{
    let paint=layer('Paint',make(w,h)),layers=[paint]
    if(source){
      let c=make(w,h),g=ctx(c);g.fillStyle='#fff';g.fillRect(0,0,w,h);fitImage(c,source,pad)
      let over=kind!=='photo'
      const guide=layer(kind==='meadow'?'Fox in Bloom':kind==='photo'?'Photo':'Drawing guide',c,{opacity,mode:over?'multiply':'source-over',locked:true,guide:true})
      if(over)layers.push(guide);else layers.unshift(guide)
    }
    adopt({id:id(),title,template,layers,index:layers.indexOf(paint),paper,reference:ref},w,h)
  })
}
const modes={'source-over':'Normal',multiply:'Multiply',screen:'Screen',overlay:'Overlay','soft-light':'Soft light','color-burn':'Color burn',darken:'Darken',lighten:'Lighten'}
async function restore(data,copy=false){
  let {w,h,layers,title,index,reference,paper}=data||{}
  if(data?.format!=='SuperSketch-1'||!Number.isInteger(w)||!Number.isInteger(h)||Math.min(w,h)<48||Math.max(w,h)>2560||w*h>4.5e6||!Array.isArray(layers)||!layers.length||layers.length>8)throw Error('Choose an editable Super Sketch project.')
  let result=[]
  for(const l of layers){
    if(!/^data:image\/png;base64,/.test(l.src))throw Error('The layer data is incomplete.')
    let c=make(w,h);ctx(c).drawImage(await imageFrom(l.src),0,0,w,h)
    result.push(layer(String(l.name).slice(0,60),c,{opacity:clamp(+l.opacity||0,0,100),mode:Object.hasOwn(modes,l.mode)?l.mode:'source-over',locked:!!l.locked,visible:!!l.visible,guide:!!l.guide,effect:safeFilter(l.effect),cached:l.src}))
  }
  adopt({id:copy?id():data.id,title:String(title).slice(0,60),template:typeof data.template==='string'?data.template.slice(0,25):'',index:result[index]?+index:0,layers:result,reference:/^data:image\/(jpeg|png|webp);base64,/.test(reference)?reference:null,paper:/^#[0-9a-f]{6}$/i.test(paper)?paper:'#ffffff'},w,h,copy)
}
async function starter(){
  const img=await imageFrom('meadow.webp')
  await fresh('Fox in Bloom',2160,1440,img,.044,'meadow',100,null,'#ffffff','meadow')
}
on('rename',()=>nameBox('Name your artwork',art.title,n=>{art.title=n;syncTitle();dirty()}))
on('undo',()=>step(false));on('redo',()=>step(true))
const space=$('workspace'),paper=$('paper'),ring=$('ring')
let view={z:1,x:0,y:0,scale:1},frame=0
const narrow=()=>getComputedStyle($('quick')).display!=='none'
const focused=()=>document.body.classList.contains('focus')
function layout(){
  if(!art)return
  let w=space.clientWidth,h=space.clientHeight,r=$('rail').getBoundingClientRect(),b=$('inspector').getBoundingClientRect()
  let tablet=matchMedia('(min-width:700px) and (max-width:1150px) and (min-height:850px) and (orientation:portrait)').matches
  let small=matchMedia('(max-width:610px)').matches
  const gutter=clamp(w*.025,14,46)
  let left=small?10:r.right+gutter,right=tablet||narrow()?14:w-b.left+gutter
  let top=$('undo').closest('.group').getBoundingClientRect().bottom-space.getBoundingClientRect().top+clamp(h*.025,11,26)
  let bottom=small?124:tablet?top+212:top
  if(focused()){left=right=top=bottom=12}
  let aw=Math.max(100,w-left-right),ah=Math.max(90,h-top-bottom)
  let sc=Math.min(aw/W,ah/H)*view.z;view.scale=sc
  const cx=aw/2+left,cy=ah/2+top
  view.x=clamp(view.x,-(aw+W*sc)*.5+70,(aw+W*sc)*.5-70)
  view.y=clamp(view.y,-(ah+H*sc)*.5+70,(ah+H*sc)*.5-70)
  paper.style.width=W*sc+'px';paper.style.height=H*sc+'px'
  paper.style.transform='translate3d('+Math.round(cx-W*sc/2+view.x)+'px,'+Math.round(cy-H*sc/2+view.y)+'px,0)'
  $('percent').textContent=Math.round(100*view.z)+'%'
}
function fit(){view.z=1;view.x=view.y=0;layout()}
function zoom(f,x,y){
  if(!art)return
  let z=clamp(view.z*f,.25,12),r=paper.getBoundingClientRect()
  if(x!=null){view.x+=(x-r.left-r.width/2)*(1-z/view.z);view.y+=(y-r.top-r.height/2)*(1-z/view.z)}
  view.z=z;layout()
}
on('fit',fit);on('percent',fit);on('plus',()=>zoom(1.25));on('minus',()=>zoom(.8))
on('pan',()=>{hand=!hand;picking=false;refresh()})
function focusMode(){document.body.classList.toggle('focus');hideInspector();fit()}
on('focus',focusMode);on('exit',focusMode)
window.addEventListener('resize',()=>{fit();if(!$('floating').hidden)positionRef()})
space.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-100,100)*.003),e.clientX,e.clientY)},{passive:false})
space.oncontextmenu=e=>e.preventDefault()
const pointers=new Map()
let hinting=false,hit=null,drawingId=null,penDown=false,drag=null,gesture=null,pendingTap=null,spacebar=false
function point(e){
  let r=paper.getBoundingClientRect(),pen=e.pointerType==='pen'&&prefs.pressure
  return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H,p:pen?clamp(.12+1.14*(e.pressure||.3)**.72,.13,1.28):1,tilt:pen?clamp(Math.hypot(e.tiltX||0,e.tiltY||0)/70):0}
}
function pinch(){
  let [a,b]=[...pointers.values()]
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(10,Math.hypot(b.x-a.x,b.y-a.y))}
}
function cursor(e){
  if(e.pointerType==='touch'||tool==='blend'&&(stroke||e.buttons)||hand||picking||!art||e.target!==surface&&!(stroke||e.target===space))return ring.hidden=true
  let pt=point(e)
  if(pt.x<0||pt.y<0||pt.x>=W||pt.y>=H)return ring.hidden=true
  ring.hidden=false
  let side=Math.max(4,tools[tool].size*view.scale)
  ring.style.cssText='left:'+e.clientX+'px;top:'+(e.clientY-space.getBoundingClientRect().top)+'px;width:'+side+'px;height:'+side+'px'+(tool==='blend'?';border:1px dashed #9272d7aa;box-shadow:none':'')
}
function chooseAt(pt){
  let data=screen.getImageData(Math.floor(pt.x),Math.floor(pt.y),1,1).data
  picking=false;choose(hex(...data));if(tool!=='blend')toast('Color picked')
}
space.onpointerdown=e=>{
  if(!art||switching||penDown&&e.pointerType!=='pen'||e.button===2)return
  e.preventDefault();hideInspector();space.setPointerCapture(e.pointerId)
  if(e.pointerType==='pen'){finishStroke(true);pointers.clear();drag=null;gesture=null;pendingTap=null;penDown=true}
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(pointers.size>=2){if(hinting)endHint();finishStroke(true);pendingTap=null;drag=null;drawingId=null;gesture=pinch();return}
  if(hinting&&e.target===surface){hit=e.pointerId;markSpot(e);return}
  if(hand||spacebar||e.button===1||prefs.pen&&e.pointerType==='touch'){
    drag={x:e.clientX-view.x,y:e.clientY-view.y};return
  }
  const pt=point(e)
  if(pt.x<0||pt.y<0||pt.x>=W||pt.y>=H||e.target!==surface)return
  drawingId=e.pointerId
  if(tool==='blend')ring.hidden=true
  if(picking||tool==='fill')pendingTap=pt
  else startStroke(pt,e.button===5?'erase':tool)
}
space.onpointermove=e=>{
  if(hinting&&hit===e.pointerId){markSpot(e);return}
  cursor(e)
  if(!pointers.has(e.pointerId))return
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(gesture&&pointers.size>=2){
    let now=pinch();view.x+=now.x-gesture.x;view.y+=now.y-gesture.y;zoom(now.d/gesture.d,gesture.x,gesture.y);gesture=now;return
  }
  if(drag){view.x=e.clientX-drag.x;view.y=e.clientY-drag.y;layout();return}
  if(stroke&&drawingId===e.pointerId){
    const events=e.getCoalescedEvents?.()||[]
    for(let sample of events.length?events:[e]){
      let p=point(sample),a=stroke.last,t=stroke.shape?0:prefs.smooth*.007
      p.x=a.x*t+p.x*(1-t);p.y=a.y*t+p.y*(1-t)
      drawSegment(p)
    }
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;flush()})
  }
}
function release(e){
  if(e.pointerType==='pen')penDown=false
  pointers.delete(e.pointerId)
  if(hinting&&hit===e.pointerId){hit=null;if(e.type==='pointerup')hintAt(e);else endHint();return}
  if(pointers.size<2)gesture=null
  if(e.pointerId===drawingId){
    let ok=e.type==='pointerup'
    if(pendingTap&&ok){if(picking)chooseAt(pendingTap);else startStroke(pendingTap,'fill')}
    if(stroke&&ok){let p=point(e);p.p=stroke.last.p;if(Math.hypot(p.x-stroke.last.x,p.y-stroke.last.y)>.15)drawSegment(p)}
    finishStroke(!ok);drawingId=pendingTap=null
  }
  drag=null;ring.hidden=true
}
space.onpointerup=space.onpointercancel=release;space.onpointerleave=()=>ring.hidden=true
window.addEventListener('blur',()=>{finishStroke();spacebar=penDown=false;pointers.clear();drag=gesture=drawingId=pendingTap=null})

const palettes={
 'Studio':['#ff565e','#ff8a43','#ffbc38','#ffe363','#a7d94f','#4cc385','#29b8ac','#54cde5','#5aa9fa','#4a6eea','#8857df','#c08bf4','#f06cbb','#ff99ae','#edb590','#a26a4f','#2c2739','#86879c','#ced3df','#ffffff'],
 'Wildflowers':['#8c214b','#cc3f75','#fe769e','#ffb9c4','#523582','#904ed3','#be8bec','#edcfed','#f78453','#ffa837','#ffcd4a','#fff592','#a5ce4d','#78a356','#397053','#125144','#473038','#aa7758','#b0deed','#fff7ef'],
 'Portrait':['#ffead6','#ffd6be','#f4b196','#e5a075','#cd916e','#b7775c','#945335','#713d27','#5d382d','#4d302d','#352727','#241b20','#a03a3f','#d36774','#e7968f','#f4b8b1','#563e62','#9a83b5','#677487','#fff0ce'],
 'Ocean':['#11354f','#075984','#2785af','#8cd9ef','#123f50','#037884','#1db8bd','#91e6d9','#283578','#4765c5','#8eabff','#d3e2ff','#5f5688','#796ec7','#ceaff2','#f6dae8','#ff715c','#ffac74','#fcd399','#fff9ec']
}
let pal=get('palette','Studio'),recent=get('recent',[]),favorites=get('fav',[])
Object.assign(prefs,get('pens',{}));prefs.mirror=false
color=get('color',color)
const mainKeys=['water','pencil','ink','marker','pastel','blend','erase','fill']
$('rail').innerHTML=mainKeys.map((k,i)=>(i===5?'<hr>':'')+'<button id="tool-'+k+'" aria-label="'+brushes[k][0]+'" title="'+brushes[k][0]+'">'+illustration(k)+'</button>').join('')+'<hr><button id="more" aria-label="More tools" title="More tools">'+ic('Ellipsis')+'</button>'
mainKeys.forEach(k=>on('tool-'+k,()=>{if(k===tool&&!picking&&!hand){toolMenu();return}setTool(k)}))
function hideInspector(){$('inspector').classList.remove('pop')}
on('quick',()=>$('inspector').classList.toggle('pop'))
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#inspector,#quick,dialog'))hideInspector()})
function recentColor(){if(tool==='erase'||tool==='blend')return;recent=[color,...recent.filter(c=>c!==color)].slice(0,8);set('recent',recent)}
function choose(v){
  color=v.toLowerCase();set('color',color)
  if(['erase','light','shadow'].includes(tool))tool='water'
  hand=picking=false;refresh()
  if(tool==='blend')toast('Still blending · Color ready for your next brush')
}
function setTool(k){hand=picking=false;tool=k;refresh();toast(brushes[k][0]);closeModal()}
function swatches(list,chosen=color){
  return list.map(c=>'<button class="swatch" aria-label="Color '+c+'" data-color="'+c+'" aria-pressed="'+(chosen===c)+'" style="--pick:'+(c==='#ffffff'?'#a8a0c4':c)+'"><span style="background:'+c+(c==='#ffffff'?';outline:1px solid #dad5e6':'')+'">'+(chosen===c?ic('Check'):'')+'</span></button>').join('')
}
function refresh(){
  document.documentElement.style.setProperty('--color',color)
  mainKeys.forEach(k=>{$('tool-'+k).classList.toggle('active',k===tool&&!hand&&!picking);$('tool-'+k).setAttribute('aria-pressed',k===tool&&!hand&&!picking)})
  $('more').classList.toggle('active',!mainKeys.includes(tool))
  $('more').innerHTML=mainKeys.includes(tool)?ic('Ellipsis'):illustration(tool)
  $('pan').classList.toggle('active',hand);$('sample').classList.toggle('active',picking)
  space.classList.toggle('moving',hand)
  surface.style.cursor=hand?'grab':picking||tool==='fill'?'crosshair':'crosshair'
  $('axis').style.display=prefs.mirror?'block':'none'
  $('brushname').textContent=brushes[tool][0]
  let list=palettes[pal].slice()
  if(!list.includes(color))list[list.length-2]=color
  $('swatches').innerHTML=swatches(list)
  $('sizekey').textContent=tool==='fill'?'Tolerance':'Size';$('size').max=tool==='fill'?100:160
  $('size').value=tools[tool].size;$('alpha').value=tools[tool].opacity;preview()
}
function preview(){
  $('sizeval').textContent=tools[tool].size+(tool==='fill'?'':' px')
  $('alphaval').textContent=tools[tool].opacity+'%';bar($('size'));bar($('alpha'))
  showStroke($('preview'),tool,({shadow:'#423055',light:'#ffc268',blend:'#9186c1',erase:'#9e9aaa'})[tool]||color,tools[tool].size,tools[tool].opacity)
}
$('swatches').onclick=e=>{let el=e.target.closest('[data-color]');if(el)choose(el.dataset.color)}
$('size').oninput=e=>{tools[tool].size=+e.target.value;preview()}
$('alpha').oninput=e=>{tools[tool].opacity=+e.target.value;preview()}
on('sample',()=>{hand=false;picking=!picking;hideInspector();refresh();if(picking)toast('Tap a color on your artwork')})
function toolMenu(){
  dialog('Brushes & tools','<div class="tools">'+Object.keys(brushes).map(k=>'<button data-tool="'+k+'" class="'+(tool===k?'active':'')+'">'+illustration(k)+brushes[k][0]+'</button>').join('')+'</div><p><b>'+brushes[tool][0]+'</b> · '+brushes[tool][3]+'</p>'+range('grain','Paper grain',prefs.grain)+range('wet','Watercolor wetness',prefs.wet)+range('smooth','Stroke smoothing',prefs.smooth)+btn('defaultBrush','Reset this brush','RotateCcw'))
  content.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool))
  for(let k of ['grain','wet','smooth'])slide(k,v=>{prefs[k]=v;set('pens',prefs);preview()})
  on('defaultBrush',()=>{tools[tool]={size:brushes[tool][1],opacity:brushes[tool][2]};Object.assign(prefs,{grain:68,wet:65,smooth:24});set('pens',prefs);refresh();closeModal()})
}
for(let k of ['more','brush','preview'])on(k,toolMenu)
on('palette',()=>{
  dialog('Color palettes',Object.keys(palettes).map(p=>'<button data-palette="'+p+'" class="line '+(p===pal?'active':'soft')+'">'+p+'<div class="row" style="gap:3px">'+palettes[p].filter((_,i)=>i%3===0).map(c=>'<span style="width:16px;height:23px;border-radius:4px;background:'+c+'"></span>').join('')+'</div></button>').join('')+btn('mixed','Mix a color','Palette'))
  content.querySelectorAll('[data-palette]').forEach(b=>b.onclick=()=>{pal=b.dataset.palette;set('palette',pal);refresh();closeModal()})
  on('mixed',picker)
})
function picker(){
  let h=0,s=1,v=1,current=color
  dialog('Mix a color','<div id="picker"><i></i></div><input id="hue" type="range" min="0" max="360" aria-label="Hue"><div class="row"><div id="colorwell"></div><input class="grow" type="text" id="hex" aria-label="Hex color" maxlength="7"><button id="favorite" class="soft" aria-label="Favorite color">'+ic('Heart')+'</button></div><div id="savedColors" class="stack"></div>'+btn('use','Use color','Check','primary'))
  const p=$('picker'),hue=$('hue')
  function read(c){
    let [r,g,b]=rgb(c).map(x=>x/255);v=Math.max(r,g,b);let d=v-Math.min(r,g,b);s=v?d/v:0
    h=d?((v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360:h
    update()
  }
  function update(){
    const component=n=>{let k=(n+h/60)%6;return 255*(v-v*s*clamp(Math.min(k,4-k)))}
    current=hex(component(5),component(3),component(1))
    hue.value=h;hue.style.setProperty('--bar','hsl('+h+' 100% 50%)')
    p.style.background='linear-gradient(transparent, black),linear-gradient(90deg,white,hsl('+h+' 100% 50%))'
    p.firstChild.style.cssText='left:'+s*100+'%;top:'+(100-v*100)+'%;background:'+current
    $('colorwell').style.background=current;$('hex').value=current
    $('favorite').classList.toggle('active',favorites.includes(current))
  }
  function lists(){
    $('savedColors').innerHTML=[['Favorites',favorites],['Recently used',recent]].map(([title,arr])=>arr.length?'<h3>'+title+'</h3><div class="swatchset" style="grid-template-columns:repeat(8,1fr)">'+swatches(arr,'')+'</div>':'').join('')
  }
  function pick(e){let r=p.getBoundingClientRect();s=clamp((e.clientX-r.left)/r.width);v=1-clamp((e.clientY-r.top)/r.height);update()}
  p.onpointerdown=e=>{p.setPointerCapture(e.pointerId);pick(e)};p.onpointermove=e=>{if(p.hasPointerCapture(e.pointerId))pick(e)}
  hue.oninput=()=>{h=+hue.value;update()}
  $('hex').oninput=e=>{let z=e.target.value;if(/^#?[a-f0-9]{6}$/i.test(z))read('#'+z.slice(-6))}
  on('savedColors',e=>{let b=e.target.closest('[data-color]');if(b)read(b.dataset.color)})
  on('favorite',()=>{favorites=favorites.includes(current)?favorites.filter(x=>x!==current):[current,...favorites].slice(0,24);set('fav',favorites);lists();update()})
  on('use',()=>{choose(current);recentColor();closeModal()});read(color);lists()
}
on('mix',picker)
function settings(){
  dialog('Studio settings',toggle('pressure','Pencil pressure & tilt',prefs.pressure)+toggle('pen','Draw only with Pencil',prefs.pen)+'<p>When Pencil-only mode is on, one finger moves the canvas. Pinch with two fingers to zoom.</p>'+toggle('mirror','Mirror brush strokes',prefs.mirror)+'<p>Mirroring works with freehand brushes and the eraser. Blending, shapes and fills stay local.</p><hr><h3>Paper color</h3><div id="papers" class="swatchset" style="grid-template-columns:repeat(6,1fr)">'+swatches(['#ffffff','#fff8e9','#fbf1ff','#e7f1ed','#d4c1a8','#252335'],art.paper)+'</div>'+btn('getHelp','Studio tips','CircleHelp'))
  for(let k of ['pressure','pen','mirror'])$(k).onchange=e=>{prefs[k]=e.target.checked;set('pens',prefs);refresh()}
  on('papers',e=>{let b=e.target.closest('[data-color]');if(b){applyLayers(()=>art.paper=b.dataset.color);settings()}})
  on('getHelp',help)
}
function help(){
  dialog('Studio tips','<div class="line"><img src="icon.png" alt="" width="66" height="66" style="border-radius:16px"><div class="grow"><h3>Super Sketch</h3><p>Tap any brush twice to explore its settings.</p></div></div><hr><h3>Move around</h3><p>Pinch to zoom. Drag with two fingers to move. Tap the percentage to fit the whole canvas. Use the corner icon to hide the controls.</p><h3>Build up a painting</h3><p>Start with pale washes, lifting your brush between passes. Choose Blend to pull one color into another on the same layer. Try Shade and Highlight under More tools. For delicate shadows, paint on a new Multiply layer.</p><h3>Trace or paint</h3><p>Choose Outlines for ready-made studies or Import photo for your own. Use Guide to fade or hide the original and Layers to protect the marks you want to keep.</p><h3>Try something new</h3><p>Tap Hint and touch any part of your picture for a suggestion. Open Learn to practice shading, fur, flowers and more in short steps.</p><h3>Keep your work</h3><p>My art lives in this browser on this device. Clearing website data removes it. Export a project for an editable backup or a PNG for a finished picture.</p>'+btn('goSettings','Studio settings','Settings'))
  on('goSettings',settings)
}
on('settings',settings);on('help',help)
const studies=[['wildcat','Snow Leopard','Animals'],['hike','Lakeside Sketch','People Landscapes'],['bloom','Hummingbird & Hibiscus','Animals Plants'],['water','Reef Explorer','Animals']]
const lineNames=['Sea Turtle','Retriever Puppy','Monarch','Peonies','Woodland Mushrooms','Houseplants','Berry Pancakes','Ice Cream','Citrus','Island Flowers','Ballet','Headphones','Cape Lighthouse','Alpine Lake','Garden Cottage','Wild Horse','Sunflowers','Cherry Blossoms','Meadow Walk','Mountain Journal','Flower Crown','Sea Otter','Sunny Garden','Little Fawn']
const categories=['Animals','Animals','Animals Plants','Plants','Plants','Plants','Food','Food','Food','People Plants','People','People','Landscapes','Landscapes','Landscapes','Animals','Plants','Landscapes Plants','People Animals Landscapes','People Landscapes','People Plants','Animals','People Plants','Animals']
const refs=['Beach Puppy','Summer Portrait','Lighthouse','Hibiscus','Strawberry Cloud','Hummingbird']
function tile(index,file,title,photo=false){
  return '<button class="tile '+(photo?'photo':'')+'" data-item="'+index+'"><img loading="lazy" src="'+file+'.webp" alt=""><span>'+esc(title)+'</span></button>'
}
function library(filter='All'){
  let items=[...studies,...lineNames.map((s,i)=>['line'+i,s,categories[i]]),['meadow','Fox in Bloom','Animals Plants']]
  dialog('Outlines & studies','<div class="row">'+['All','Animated','Pencil studies','Animals','People','Plants','Food','Landscapes','Photos'].map(x=>'<button class="chip '+(x===filter?'active':'')+'" data-filter="'+x+'">'+(x==='Animated'?ic('PlayFilm'):'')+x+'</button>').join('')+'</div>'+(filter==='Animated'?'<p>Pick a picture to paint, then tap Animate to see its special movement.</p>':'')+'<div id="choices" class="grid">'+(filter==='Photos'?refs.map((name,i)=>tile(i,'ref'+i,name,true)).join(''):items.map(([f,n,c],i)=>filter==='All'||filter==='Animated'&&SketchMovie.has(f)||filter==='Pencil studies'&&i<4||c.includes(filter)?tile(i,f,n):'').join(''))+'</div>','wide')
  content.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>library(b.dataset.filter))
  on('choices',async e=>{
    let item=e.target.closest('[data-item]');if(!item)return
    const i=+item.dataset.item
    if(filter==='Photos'){photoPreset(i);return}
    let [f,n]=items[i];if(f==='meadow'){starter();return}
    try{
      let img=await imageFrom(''+f+'.webp'),study=i<4
      await fresh(n,study?2160:1728,study?1440:1728,img,study?.017:.068,'outline',study?97:43,null,'#ffffff',f)
    }catch(err){failure(err.message)}
  })
}
on('outlines',()=>library())
on('start',()=>{
  dialog('New canvas','<input type="text" id="newtitle" aria-label="Artwork name" maxlength="60" placeholder="Untitled sketch"><div class="tools">'+[['Landscape','RectangleHorizontal'],['Portrait','RectangleVertical'],['Square','Square']].map(([n,i],j)=>'<button data-format="'+j+'" '+(!j?'class="active"':'')+'>'+ic(i)+n+'</button>').join('')+'</div><p id="dims"></p>'+btn('newblank','Create canvas','Plus','primary')+'<hr>'+btn('toLibrary','Browse outlines & studies','BookOpen')+btn('toPhoto','Import photo','ImagePlus')+btn('toFile','Open saved project','FolderOpen'))
  let dims=[[2160,1440],[1440,2160],[1920,1920]],j=0
  const desc=()=>$('dims').textContent=dims[j].join(' × ')+' pixels'
  desc()
  const formats=content.querySelectorAll('[data-format]');formats.forEach(b=>b.onclick=()=>{formats.forEach(b=>b.classList.remove('active'));b.classList.add('active');j=+b.dataset.format;desc()})
  on('newblank',()=>fresh($('newtitle').value.trim()||'Untitled sketch',...dims[j]));on('toLibrary',()=>library());on('toPhoto',importPhoto);on('toFile',()=>$('project').click())
})
function importPhoto(){
  dialog('Import photo',btn('browse','Choose from Photos or Files','ImagePlus','primary')+'<p>You can also paste a copied picture here, or save an image from Safari to Photos first.</p><div class="row"><input type="url" class="grow" id="url" aria-label="Direct image link" placeholder="Paste an image link">'+btn('fetch','Load','Link')+'</div><p id="loadnote">Some sites block direct links. Pictures are processed on this device.</p><hr><h3>Try a photo study</h3><div id="photos" class="grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">'+refs.map((n,i)=>tile(i,'ref'+i,n,true)).join('')+'</div>','medium')
  on('browse',()=>$('file').click())
  on('photos',e=>{let b=e.target.closest('[data-item]');if(b)photoPreset(+b.dataset.item)})
  async function loadUrl(){
    const note=$('loadnote')
    try{
      let url=new URL($('url').value.trim());if(url.protocol!=='https:')throw Error()
      note.textContent='Loading your photo…'
      const resp=await fetch(url.href,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(13000)})
      if(!resp.ok)throw Error()
      let file=await resp.blob();if(!file.type.startsWith('image/'))throw Error()
      if(note.isConnected&&sheet.open)loadLocal(file)
    }catch{note.textContent='That link didn’t open. Try a direct HTTPS image link or save the picture to Photos and choose it above.'}
  }
  on('fetch',loadUrl);$('url').onkeydown=e=>{if(e.key==='Enter')loadUrl()}
}
on('photo',importPhoto)
async function loadLocal(file){
  const url=URL.createObjectURL(file)
  try{let im=await imageFrom(url);convert(im,(file.name||'Photo study').replace(/\.[^/.]+$/,'').slice(0,50))}
  catch(e){failure(e.message)}finally{URL.revokeObjectURL(url)}
}
$('file').onchange=e=>{if(e.target.files.length)loadLocal(e.target.files[0]);e.target.value=''}
window.addEventListener('paste',e=>{let f=e.clipboardData?.files[0];if(f?.type.startsWith('image/')){e.preventDefault();loadLocal(f)}})
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',e=>{e.preventDefault();let f=e.dataTransfer?.files[0];if(f?.type.startsWith('image/'))loadLocal(f)})
async function photoPreset(i){try{convert(await imageFrom('ref'+i+'.webp'),refs[i])}catch(e){failure(e.message)}}
function convert(im,name){
  if(Math.max(im.width,im.height)/Math.min(im.width,im.height)>20)throw Error('Please crop this photo to a less extreme aspect ratio.')
  let mode='outline',detail=51,ink=44,modes={outline:'Outline',sketch:'Graphite',trace:'Trace',photo:'Original'}
  dialog('Photo to artwork','<canvas id="photopreview"></canvas><div class="row">'+Object.entries(modes).map(([k,n])=>'<button data-mode="'+k+'" class="chip grow">'+n+'</button>').join('')+'</div>'+range('detail','Detail',detail)+range('strength','Line strength',ink)+toggle('keep','Show original as a reference',true)+'<div class="row">'+btn('changePhoto','Replace','ImagePlus')+btn('createPhoto','Start painting','Brush','primary grow')+'</div>','medium')
  let previewCanvas=$('photopreview'),timer
  const scales=limit=>{let s=Math.min(limit/Math.max(im.width,im.height),Math.sqrt(3.6e6/(im.width*im.height)));return [Math.round(im.width*s),Math.round(im.height*s)]}
  function drawPhoto(c,limit){
    let [w,h]=scales(limit);c.width=w;c.height=h
    let g=ctx(c);g.fillStyle='#fff';g.fillRect(0,0,w,h);fitImage(c,im)
    let reference=limit>900?c.toDataURL('image/jpeg',.93):null
    if(mode==='trace'||mode==='photo')g.globalAlpha=1
    if(mode!=='photo'){
      const data=photoFilter(g.getImageData(0,0,w,h),mode,detail,mode==='trace'?(limit>900?100:ink):75)
      g.putImageData(data,0,0)
      if(limit<=900&&mode!=='trace'){g.fillStyle='rgba(255,255,255,'+(1-ink/100)+')';g.fillRect(0,0,w,h)}
    }
    return reference
  }
  function show(){
    content.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode))
    $('detail').parentElement.hidden=mode==='photo'||mode==='trace';$('strength').parentElement.hidden=mode==='photo'
    $('strength').parentElement.firstChild.textContent=mode==='trace'?'Visibility':'Line strength'
    drawPhoto(previewCanvas,850)
  }
  const schedule=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(previewCanvas.isConnected)show()},55)}
  content.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;show()})
  slide('detail',v=>{detail=v;schedule()});slide('strength',v=>{ink=v;schedule()});show()
  on('changePhoto',importPhoto)
  on('createPhoto',async()=>{
    clearTimeout(timer)
    const c=make(1,1),keep=$('keep').checked,ref=drawPhoto(c,2048)
    await fresh(name,c.width,c.height,c,0,mode,mode==='photo'?100:ink,ref)
    c.width=c.height=1
    if(keep&&art.reference)showReference()
  })
}
function positionRef(x=space.clientWidth*.14,y=76){
  const f=$('floating');f.style.left=clamp(x,0,space.clientWidth-f.offsetWidth)+'px';f.style.top=clamp(y,0,space.clientHeight-f.offsetHeight)+'px'
}
function showReference(){
  let ref=$('reference');ref.onload=()=>positionRef();ref.src=art.reference;$('floating').hidden=false;positionRef()
}
on('refclose',()=>$('floating').hidden=true);on('refsize',()=>{$('floating').classList.toggle('large');positionRef($('floating').offsetLeft,$('floating').offsetTop)})
$('floating').onpointerdown=e=>{
  if(e.target.closest('button'))return
  const f=$('floating'),dx=e.clientX-f.offsetLeft,dy=e.clientY-f.offsetTop;f.setPointerCapture(e.pointerId)
  f.onpointermove=ev=>{if(f.hasPointerCapture(ev.pointerId))positionRef(ev.clientX-dx,ev.clientY-dy)}
}
function guides(){
  const l=art.layers.find(l=>l.guide)
  dialog('Drawing guide',(l?range('fader','Guide opacity',l.opacity)+toggle('visible','Show guide',l.visible)+'<p>Fade the original to see your own brushwork. Hide it before exporting to leave it out of the finished picture.</p>':'')+(art.reference?btn('showRef',$('floating').hidden?'Show photo reference':'Hide photo reference','Image'):'')+btn('doneGuide','Done','Check','primary'))
  if(l){
    const before=snapshot();let changed=false
    slide('fader',v=>{if(!changed)record(before);changed=true;l.opacity=v;l.visible=$('visible').checked=true;render();dirty()})
    $('visible').onchange=e=>{if(!changed)record(before);changed=true;l.visible=e.target.checked;render();dirty()}
  }
  if(art.reference)on('showRef',()=>{if($('floating').hidden)showReference();else $('floating').hidden=true;closeModal()})
  on('doneGuide',closeModal)
}
on('guide',guides)
function layerPanel(){
  let l=active(),idx=art.index,n=art.layers.length
  let iconBtn=(key,i,label,disabled=false)=>'<button class="soft" aria-label="'+label+'" id="'+key+'" title="'+label+'" '+(disabled?'disabled':'')+'>'+ic(i)+'</button>'
  dialog('Layers','<div class="line">'+btn('addLayer','Add layer','Plus','primary')+'<span class="muted">'+n+' of 8</span></div><div class="stack" id="layerList">'+art.layers.map((layer,j)=>
    '<div class="layer '+(j===idx?'selected':'')+'"><button aria-label="Toggle visibility" data-eye="'+j+'">'+ic(layer.visible?'Eye':'EyeOff')+'</button><button class="grow" data-idx="'+j+'"><img alt="" src="'+thumb(layer.canvas,90)+'"><span>'+esc(layer.name)+'<br><small class="muted">'+modes[layer.mode]+' · '+layer.opacity+'%</small></span></button><button aria-label="'+(layer.locked?'Unlock':'Lock')+' layer" data-lock="'+j+'">'+ic(layer.locked?'LockKeyhole':'LockOpen')+'</button></div>').reverse().join('')+'</div><div class="row">'+iconBtn('raise','ChevronUp','Move up',idx===n-1)+iconBtn('lower','ChevronDown','Move down',idx===0)+iconBtn('nameLayer','Pencil','Rename layer')+iconBtn('clone','Copy','Duplicate layer',n>=8)+iconBtn('clearLayer','Eraser','Clear layer',l.locked)+iconBtn('removeLayer','Trash2','Delete layer',l.locked||n===1)+'</div><label class="stack"><h3>Blending mode</h3><select id="mode">'+Object.entries(modes).map(([m,title])=>'<option value="'+m+'" '+(l.mode===m?'selected':'')+'>'+title+'</option>').join('')+'</select></label>'+range('layerOpacity','Layer opacity',l.opacity)+btn('finishLayers','Done','Check','primary'))
  function change(fn,bytes=0){applyLayers(fn,bytes);layerPanel()}
  $('addLayer').disabled=n>=8
  on('addLayer',()=>change(()=>{let i=l.guide&&l.mode==='multiply'?idx:idx+1;art.layers.splice(i,0,layer('Layer '+(n+1)));art.index=i},W*H*4))
  on('layerList',e=>{
    let b=e.target.closest('button');if(!b)return
    let {eye,lock,idx}=b.dataset
    if(eye!=null)change(()=>art.layers[eye].visible=!art.layers[eye].visible)
    if(lock!=null)change(()=>art.layers[lock].locked=!art.layers[lock].locked)
    if(idx!=null){art.index=+idx;dirty();layerPanel()}
  })
  function shift(by){change(()=>{art.layers.splice(idx,1);art.layers.splice(idx+by,0,l);art.index+=by})}
  on('raise',()=>shift(1));on('lower',()=>shift(-1))
  on('nameLayer',()=>nameBox('Name layer',l.name,v=>change(()=>l.name=v)))
  on('clone',()=>change(()=>{let c=make(W,H);ctx(c).drawImage(l.canvas,0,0);art.layers.splice(idx+1,0,{...l,name:l.name+' copy',guide:false,locked:false,canvas:c});art.index++},W*H*4))
  on('clearLayer',()=>ask('Clear layer?','This removes the marks on “'+l.name+'”. You can undo it.','Clear',()=>{savePixels(l,full(),l.canvas);ctx(l.canvas).clearRect(...full());render()}))
  on('removeLayer',()=>ask('Delete layer?','Remove “'+l.name+'” from this artwork?','Delete',()=>change(()=>{art.layers.splice(idx,1);art.index=Math.min(idx,n-2)},W*H*4)))
  $('mode').onchange=e=>change(()=>l.mode=e.target.value)
  if(l.effect){
    $('mode').parentElement.hidden=true
    $('clearLayer').disabled=true
  }
  let before=snapshot(),ok=false
  slide('layerOpacity',v=>{if(!ok)record(before);ok=true;l.opacity=v;render();dirty()
    $('layerList').querySelector('.selected small').textContent=modes[l.mode]+' · '+v+'%'})
  on('finishLayers',closeModal)
}
on('layers',layerPanel)
async function gallery(){
  await save();let list=await allArt()
  dialog('My art','<div class="row">'+btn('another','New canvas','Plus','primary')+btn('openFile','Open project','FolderOpen')+btn('duplicate','Copy current','Copy')+'</div><p>Saved in this browser on this device. Export a project to take your layers with you.</p><div class="grid">'+list.map(({id:key,title,thumb},i)=>'<div class="gallerywrap"><button data-open="'+i+'" class="tile '+(key===art.id?'active':'')+'"><img src="'+thumb+'" alt=""><span>'+esc(title)+'</span></button>'+(key!==art.id?'<button aria-label="Delete artwork" class="del" data-delete="'+i+'">'+ic('Trash2')+'</button>':'')+'</div>').join('')+'</div>','wide')
  on('another',()=>$('start').click());on('openFile',()=>$('project').click())
  on('duplicate',()=>transition(()=>restore({...serialize(),title:art.title+' copy'},true)))
  content.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>{let key=list[el.dataset.open].id;if(key===art.id)return closeModal();transition(async()=>restore(await readArt(key)))})
  content.querySelectorAll('[data-delete]').forEach(el=>el.onclick=()=>{
    let item=list[el.dataset.delete];ask('Delete artwork?','Permanently delete “'+item.title+'” from this device?','Delete',async()=>{
      temp.delete(item.id);if(db)await transact('readwrite',s=>s.delete(item.id));gallery()
    })
  })
}
on('gallery',gallery)
$('project').onchange=e=>{
  const f=e.target.files[0];e.target.value=''
  if(f)transition(async()=>restore(JSON.parse(await f.text()),true))
}
function download(blob,name){
  const a=document.createElement('a'),url=URL.createObjectURL(blob)
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function exportArt(){
  let name=art.title.replace(/[^a-zA-Z0-9_ .-]/g,'').trim()||'My sketch'
  const share=!!navigator.canShare
  dialog('Export artwork','<img class="previewpic" src="'+thumb(surface,730)+'" alt="Export preview"><p>'+esc(art.title)+' · '+W+' × '+H+' px</p>'+btn('png','Save PNG','Download','primary')+(share?btn('share','Share or save to Photos','Share'):'')+btn('film','Animate · 5 seconds','PlayFilm')+btn('source','Save editable project','FileDown')+'<p>PNG includes every visible layer. The project keeps your layers and any original reference photo. Open it again from My art.</p>')
  let ready=new Promise(res=>surface.toBlob(res,'image/png'))
  on('film',()=>openMovie())
  on('png',async()=>{let blob=await ready;if(blob){download(blob,name+'.png');closeModal()}else failure('Please try exporting again.')})
  on('source',()=>{download(new Blob([JSON.stringify(serialize())],{type:'application/json'}),name+'.supersketch');closeModal()})
  if(share)on('share',async()=>{
    try{let file=new File([await ready],name+'.png',{type:'image/png'})
      if(navigator.canShare({files:[file]})){await navigator.share({files:[file]});closeModal()}
      else $('png').click()
    }catch(e){if(e.name!=='AbortError')$('png').click()}
  })
}
on('export',exportArt)
window.addEventListener('keydown',e=>{
  if(sheet.open||!art||stroke)return
  if(hinting)endHint()
  let k=e.key.toLowerCase()
  if((e.ctrlKey||e.metaKey)&&k==='z'){e.preventDefault();step(e.shiftKey);return}
  if((e.metaKey||e.ctrlKey)&&k==='s'){e.preventDefault();exportArt();return}
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(k===' '){e.preventDefault();spacebar=true}
  if(k==='escape'){if(focused())focusMode();hideInspector();picking=hand=false;refresh()}
  if(k==='f')focusMode()
  if(k==='0')fit()
  if(k==='+'||k==='=')zoom(1.25)
  if(k==='-')zoom(.8)
  if(k==='?')startHint()
  let name={w:'water',p:'pencil',e:'erase',b:'blend',i:'ink',m:'marker',a:'air'}[k]
  if(name)setTool(name)
  if(k==='['||k===']'){tools[tool].size=clamp(tools[tool].size+(k==='['?-3:3),1,+$('size').max);refresh()}
})
window.addEventListener('keyup',e=>{if(e.key===' ')spacebar=false})
async function init(){
  refresh();await openDB()
  let key=get('last',null)
  if(key){try{let data=await readArt(key);if(data){await restore(data);return}}catch{}}
  await starter()
}
window.addEventListener('DOMContentLoaded',()=>init().catch(e=>failure(e.message)))

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
