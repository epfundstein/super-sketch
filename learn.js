// The hint tool reads a small square from the visible composite. It sends nothing.
const lessonData=[
 ['Light & shadow','air',78,28,'#63548e','Study a ball','Choose a light source above the left side. A pale circle is your starting shape.','Sweep shadow across the far side. Make it darkest just inside the edge and let a little bounced light peek around the rim.','Paint a small highlight toward the light. The cast shadow should touch the ball and stretch away from the light.'],
 ['Blending colors','blend',56,44,'#815bb2','Soften a seam','Put two colors side by side on one paint layer. Let their edges touch.','Start the Blend brush on the first color. Pull a little of it across the seam.','Start on the other side and pull back. Stop before the two outer colors disappear.'],
 ['Watercolor','water',52,38,'#4baba5','Build a wash','Make one long, pale stroke. Leave small bits of white paper for sparkling light.','Lift your brush and overlap the first wash with a second color. The middle becomes richer.','Use a smaller brush and place a few dark accents where the layers overlap. Leave most of the wash alone.'],
 ['Petals & leaves','water',35,35,'#dd648d','Give a flower depth','Sketch five overlapping petals around a tiny center. Let their shapes vary.','Add color close to the center, leaving the tips pale. Follow the curve of each petal.','Add a few fine veins with Pencil. Stop short of the outside edge so the petals still look soft.'],
 ['Drawing fur','pencil',5,64,'#905538','Follow the fur','Lay in a simple warm base. Squint at your reference to see the big light and dark shapes.','Draw short clumps of fur that follow the curve. Change their length and keep a few gaps.','Use a pale pencil to pull highlights over the darker clumps. Thin out the strokes at the edges.'],
 ['Color partners','pastel',34,63,'#299aa6','Make color stand out','Pick a color you like. Try a warm orange, for example.','Place a cool blue or teal next to it. Opposite colors make each other look brighter.','Give one color most of the space. Keep the other for a few small details you want people to notice.'],
 ['Near & far','water',68,34,'#506baa','Paint a landscape','Start far away. Paint the most distant hills pale blue with soft, simple edges.','Bring the next hill closer by making it darker and a little greener. Leave the far hill showing.','Use the deepest colors and sharpest marks in the foreground. Compare it with the quiet hills in the distance.'],
 ['Sketching shapes','pencil',7,48,'#796589','Start with simple forms','Use a circle for the head and a bigger oval for the body. Draw lightly so you can change them.','Add triangular ears and an oval muzzle. Imagine a curved line down the middle of the face.','Place the eyes on either side of the center line. Darken the nose, ears and curves you like. Fade your first layer.']
]
function lessonPic(c,i,step){
  c.width=540;c.height=218
  let g=ctx(c),rand=seeded(5543),stage=step+1
  g.fillStyle=['#f4f0fa','#eef2fb','#f4faff','#fff2f6','#fff6ec','#fdf5eb','#eaf6ff','#fbf5ec'][i];g.fillRect(0,0,540,218)
  function oval(x,y,w,h,a,fill,edge=null,lw=2){
    g.beginPath();g.ellipse(x,y,w,h,a,0,7)
    if(fill){g.fillStyle=fill;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=lw;g.stroke()}
  }
  function sweep(points,fill=null,edge=null,width=2){
    g.beginPath();g.moveTo(...points[0])
    for(let p of points.slice(1)){if(p.length===2)g.lineTo(...p);else g.bezierCurveTo(...p)}
    if(fill){g.fillStyle=fill;g.fill()}if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke()}
  }
  if(i===0){
    if(stage>2){let e=g.createRadialGradient(270,181,8,270,181,167);e.addColorStop(0,'#443473ab');e.addColorStop(1,'#76639700');oval(340,180,137,22,0,e)}
    let gr=g.createRadialGradient(220,59,3,220,59,130)
    ;['#edeaff','#bb9aed','#745ac2','#493575','#887ac3'].forEach((v,j)=>gr.addColorStop([0,.35,.65,.84,1][j],v))
    oval(250,105,83,83,0,stage>1?gr:'#b49ada')
    if(stage>2)oval(215,61,17,9,-.74,'#fffef7bb')
    for(let a=0;a<3;a++)sweep([[85+a*14,20],[129+a*14,58]],null,'#ecb650',4)
  }
  if(i===1){
    g.lineCap='round'
    const grad=g.createLinearGradient(130,0,410,0)
    let w=[0,.001,.12,.43][stage]
    grad.addColorStop(.5-w,'#ec7796');grad.addColorStop(.5,'#ad73c5');grad.addColorStop(.5+w,'#526be1')
    for(let j=0;j<85;j++)sweep([[90+rand()*23,50+j*1.4],[420+rand()*23,45+j*1.4]],null,grad,17)
  }
  if(i===2){
    let stampA=tip('water','#32b6b0',92),stampB=tip('water','#7377d6',90)
    g.globalAlpha=.54
    for(let j=0;j<2&&j<stage;j++)for(let x=92;x<452;x+=9)dab(g,'water',x,80+Math.sin(x/82)*15+j*52,118,j?stampB:stampA,rand)
    if(stage===3)for(let j=0;j<26;j++)oval(125+rand()*290,98+rand()*30,2+rand()*7,2+rand()*4,rand(),'#206e9c80')
  }
  if(i===3){
    g.save();g.translate(270,106)
    for(let j=0;j<5;j++){
      g.rotate(Math.PI*.4);let grd=g.createLinearGradient(0,0,0,-94)
      grd.addColorStop(0,'#bc3875');grd.addColorStop(1,'#ffdfef')
      oval(0,-46,38,50+j,0,stage>1?grd:'#fffafa','#dc789799',2)
      if(stage>2)for(let k=-2;k<=2;k++)sweep([[0,0],[0,-24,k*12,-40,k*11,-65+rand()*13]],null,'#c63f6f7c',1.6)
    }g.restore();oval(270,106,18,18,0,'#ffc34c')
  }
  if(i===4){
    oval(263,115,152,80,-.04,'#e99a53')
    for(let a=1;a<stage;a++)for(let j=0;j<285;j++){
      let x=117+rand()*265,y=116+(rand()-.5)*135*Math.sin((x-95)/330*Math.PI)
      let dx=12+rand()*53,dy=(x-285)*.13+rand()*17
      sweep([[x,y],[x+8,y-9,x+dx*.7,y+dy*.7,x+dx,y+dy]],null,a===1?'#773c2887':'#fff4d58a',rand()*3+.6)
    }
  }
  if(i===5){
    oval(219,109,85,85,0,'#fa9337')
    if(stage===2)oval(372,109,72,72,0,'#299aa6')
    if(stage===3)for(let j=0;j<6;j++)oval(316+rand()*86,59+rand()*112,8+j,8+j,0,'#278ea6')
  }
  if(i===6){
    oval(390,46,28,28,0,'#ffd585')
    sweep([[0,109],[90,65],[184,97],[307,39],[443,116],[540,68],[540,218],[0,218]],'#adc9df')
    if(stage>1)sweep([[0,135],[156,44,278,213,540,106],[540,218],[0,218]],'#5ca5a6')
    if(stage>2){
      sweep([[0,145],[192,224,343,110,540,158],[540,218],[0,218]],'#285f69')
      for(let j=0;j<28;j++){let x=rand()*540,y=160-Math.cos(x/78)*15;let a=14+rand()*59;sweep([[x-16,y+18],[x,y-a],[x+17,y+18]],'#285f69')}
    }
  }
  if(i===7){
    let ink='#684e6c'
    oval(325,141,97,61,.12,stage===3?'#ecb581':'#0000',ink,3)
    if(stage>1)for(let x of [167,241])sweep([[x,71],[x-4,14],[x+40,50]],stage===3?'#e59858':null,ink,3)
    oval(223,102,71,63,0,stage===3?'#efb77c':'#fbf5ec',ink,3)
    if(stage>1){oval(213,130,35,23,0,'#fff3df',ink,2);sweep([[212,42],[213,144]],null,ink+'66',1)}
    if(stage===3){for(let x of [184,245])oval(x,96,6,8,0,ink);oval(213,120,10,7,0,ink)}
  }
}
function lessons(){
  dialog('Art lessons','<p>Choose a three-step lesson. Follow along on your artwork or start a fresh page.</p><div class="grid lessons">'+lessonData.map(([name],i)=>'<button class="tile" data-lesson="'+i+'"><canvas></canvas><span>'+name+'</span></button>').join('')+'</div>','wide')
  content.querySelectorAll('[data-lesson]').forEach((b,i)=>{lessonPic(b.firstChild,i,2);b.onclick=()=>lesson(i,0)})
}
function lesson(i,j=0){
  const [name,b,size,alpha,col,title,...steps]=lessonData[i]
  dialog(name,'<div class="line">'+btn('allLessons','All lessons','BookOpen')+'<span class="muted">Step '+(j+1)+' of 3</span></div><canvas id="demo"></canvas><h3>'+title+'</h3><p>'+steps[j]+'</p><div class="row">'+btn('previous','Back')+btn('nextStep',j===2?'Start over':'Next step','','primary grow')+'</div><hr><p>Try '+brushes[b][0]+' at '+alpha+'% opacity.</p><div class="row">'+btn('useTool','Use brush here','Brush','soft grow')+btn('newPractice','New practice page','Plus','soft grow')+'</div>','medium')
  lessonPic($('demo'),i,j);$('previous').disabled=!j
  on('previous',()=>lesson(i,j-1));on('nextStep',()=>lesson(i,(j+1)%3))
  on('allLessons',lessons)
  on('useTool',()=>tryBrush(b,size,alpha,col))
  on('newPractice',async()=>{await fresh(name+' practice',2160,1440);tryBrush(b,size,alpha,col)})
}
function tryBrush(b,size,opacity,col){
  endHint();tools[b]={size,opacity};choose(col);setTool(b)
}
function startHint(){
  hideInspector()
  if(hinting){endHint();return}
  hinting=true;hand=picking=false;refresh()
  $('hint').classList.add('active');$('hint').setAttribute('aria-pressed','true')
  toast('Touch a spot on your drawing for a hint')
}
function endHint(){
  hinting=false;hit=null
  $('suggestion').hidden=$('spot').hidden=true
  $('hint').classList.remove('active');$('hint').setAttribute('aria-pressed','false')
  $('toast').classList.remove('show')
}
function markSpot(e){
  ring.hidden=$('suggestion').hidden=true;$('toast').classList.remove('show')
  let s=$('spot');s.hidden=false
  s.style.left=e.clientX+'px';s.style.top=(e.clientY-space.getBoundingClientRect().top)+'px'
}
function examine(pt){
  const rad=clamp(Math.round(Math.min(W,H)*.06),24,116),x=clamp(Math.round(pt.x),0,W-1),y=clamp(Math.round(pt.y),0,H-1)
  const r=bounds(x,y,x,y,rad),px=screen.getImageData(...r).data
  let total=0,empty=0,edges=0,bright=0,lo=255,hi=0,local=0,near=0,avg=[0,0,0],pigment=[0,0,0],count=0
  for(let yy=0;yy<r[3];yy+=2)for(let xx=0;xx<r[2];xx+=2){
    const j=(yy*r[2]+xx)*4,a=px[j],b=px[j+1],c=px[j+2],l=.28*a+.58*b+.14*c
    const sat=Math.max(a,b,c)-Math.min(a,b,c)
    total++;if(l>240&&sat<17)empty++
    if(xx>0&&Math.abs(a-px[j-8])+Math.abs(b-px[j-7])+Math.abs(c-px[j-6])>100)edges++
    if(l<lo)lo=l;if(l>hi)hi=l
    if(sat>28){pigment[0]+=a;pigment[1]+=b;pigment[2]+=c;count++}
    if(Math.abs(xx+r[0]-x)+Math.abs(yy+r[1]-y)<rad*.28){near++;local+=l;avg[0]+=a;avg[1]+=b;avg[2]+=c}
    bright+=l
  }
  let tone=local/Math.max(1,near),base=count>total*.05?pigment.map(v=>v/count):avg.map(v=>v/Math.max(1,near))
  let paint=hex(...base),darker=hex(...base.map((n,i)=>n*.57+[8,5,24][i])),light=hex(...base.map((n,i)=>n*.33+[170,164,150][i]))
  let paletteHint=count>total*.05?paint:color
  let k=0
  if(tone>233&&empty/total>.94)k=1
  else if(tone>219&&empty/total>.35)k=2
  else if(tone<79)k=3
  else if(edges/total>.080)k=4
  else if(hi-lo<48)k=5
  else if(tone>bright/total+24)k=6
  else if(count>total*.38)k=7
  const advice=[
   ['Give the form depth','Pick the side facing away from the light. Add one soft pass of shadow there, then lift your brush to see if it needs another.','air',58,24,darker,0],
   ['Start with a light wash','There’s plenty of open paper here. Use a wide, pale stroke and leave a few white gaps where the light might hit.','water',76,29,paletteHint,2],
   ['Keep the light areas open','This spot is light with edges nearby. Pull a faint wash inward from one edge. Leave the center brighter to give the shape a curve.','water',36,32,paletteHint,2],
   ['Let the darks stay dark','This is a deep shadow. Try one short, pale accent along the edge facing the light. A few bright marks will stand out.','pencil',6,69,light,0],
   ['Follow the small details','There are lots of edges around this point. Zoom in and use three short pencil strokes that follow the nearest curve. Leave gaps between them.','pencil',5,59,darker,4],
   ['Break up the even tone','The surrounding area is fairly even. Sweep a slightly darker color across just one side and blend toward the middle.','air',84,24,darker,1],
   ['Protect that highlight','This spot is brighter than its surroundings. Leave the center alone and add one thin stroke of warm light along its rim.','pencil',8,52,light,0],
   ['Try a contrasting accent','There’s rich color here already. Put one small touch of a contrasting color nearby. Keep it small so the main color still leads.','pastel',14,54,hex(...base.map(n=>clamp(290-n,38,238))),5]
  ]
  return advice[k]
}
function hintAt(e){
  const pt=point(e)
  if(pt.x<0||pt.x>=W||pt.y<0||pt.y>=H){endHint();return}
  markSpot(e)
  const [title,text,b,size,opacity,col,i]=examine(pt),box=$('suggestion')
  box.innerHTML='<div class="line"><h3>'+title+'</h3><button aria-label="Close hint" id="stopHint">'+ic('X')+'</button></div><p>'+text+'</p><div class="row hintSample"><span style="background:'+col+'"></span>'+brushes[b][0]+' · '+size+' px · '+opacity+'%</div><div class="row">'+btn('lessonHint','Lesson','BookOpen')+btn('tryHint','Try it','Brush','primary grow')+'</div>'
  box.hidden=false
  const pos=e.clientY-space.getBoundingClientRect().top,w=box.offsetWidth,h=box.offsetHeight
  function fitSpot(p,limit){return clamp(p,10,limit-10)}
  let xx=e.clientX+30,yy=pos-h/2
  if(xx+w>space.clientWidth-10)xx=e.clientX-w-30
  if(xx<10)yy=pos>space.clientHeight/2?pos-h-25:pos+25
  box.style.left=fitSpot(xx,space.clientWidth-w)+'px';box.style.top=fitSpot(yy,space.clientHeight-h)+'px'
  on('stopHint',endHint);on('lessonHint',()=>{endHint();lesson(i)})
  on('tryHint',()=>tryBrush(b,size,opacity,col))
}
on('hint',startHint);on('learn',lessons)
window.addEventListener('resize',endHint)
document.addEventListener('pointerdown',e=>{if(hinting&&!e.target.closest('#hint,#workspace,#suggestion'))endHint()},true)
