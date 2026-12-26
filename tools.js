const ic=(name)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||'')+'</svg>'
let uid=0
function illustration(type){
  const x=++uid
  let defs=''
  const grad=(name,...values)=>{
    defs+='<linearGradient id="'+name+x+'">'+values.map((v,i)=>'<stop offset="'+i/(values.length-1)+'" stop-color="#'+v+'"/>').join('')+'</linearGradient>'
    return 'url(#'+name+x+')'
  }
  let silver=grad('metal','75788e','f8fafd','afb5c3','676c80','c6cfde')
  let gold=grad('gold','b36836','ffe9a0','ffc65c','bc7038')
  let violet=grad('violet','6541c3','b99cfd','8e5be2','50229d')
  let nib=grad('nib','2e243d','825495','593376','342142')
  let gel=grad('gel','229184','99f7e5','49c8ac','118d87')
  let ink=grad('ink','241f3e','575874','323250','191733')
  let wood=grad('wood','c78c55','ffe1a6','e7ae72','c18144')
  let pink=grad('pink','c73e64','ff9dad','ff798b','ed506b')
  const path=(d,fill)=>'<path d="'+d+'" fill="'+fill+'"/>'
  const rect=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
  const bodies={
    water:path('M21 30 Q20 24 23 3 Q25 -2 28 3 Q31 25 30 30Z',violet)+path('M20 25H31L32 39H19Z',silver)+rect(19,36,13,1,'#6c6880')+rect(20,27,11,1.6,'#f0edf3')+path('M19 39 Q13 48 24 59 Q22 55 28 52 Q36 48 32 39Z',nib)+path('M18 47Q19 55 24 59 Q23 54 29 51L32 47Q28 49 25 46Q21 50 18 47',violet)+path('M20 39Q17 46 22 49Q20 43 23 39Z','#ffffff60'),
    pencil:rect(18,2,15,39,'#f4a23a',2)+rect(18,3,4,36,'#ffcb57')+rect(28,3,5,36,'#e27a28')+rect(18,1,15,8,pink,2)+rect(18,8,15,6,silver)+rect(18,10,15,1,'#808298')+path('M18 39 L21 36L25 39L29 36L33 39L25.5 59Z',wood)+path('M22.5 51L25 59L26 59L28.5 51Z',ink),
    ink:rect(18,1,15,35,ink,4)+rect(18,5,15,2,gold)+rect(17,32,17,5,gold,1)+path('M19 37H32L33 46L26 59L18 46Z',gold)+path('M25 46H26V58H25Z','#6a4551')+'<circle cx="25.5" cy="45" r="2" fill="#473249"/>'+rect(20,8,2,17,gold,1),
    marker:rect(16,2,19,35,gel,3)+rect(16,10,19,2,'#1e9989')+rect(16,31,19,4,'#2a837b')+path('M16 35H35L31 48H20Z',silver)+path('M20 48H31V55L20 59Z',gel)+rect(19,6,3,20,'#fff5',1),
    pastel:rect(16,4,19,39,pink,3)+path('M16 39H35L31 54Q26 60 20 55Z',pink)+rect(16,12,19,28,'#fee2df')+rect(16,14,19,3,'#b63156')+rect(16,35,19,3,'#b63156')+rect(30,12,5,28,'#952d471f')+path('M25 20L30 26L25 32L20 26Z',pink),
    blend:path('M19 38 Q16 24 20 8L25 2L31 8 Q35 26 32 38Z',grad('pearl','829bda','e2efff','94c4ff','718bd5'))+rect(18,32,15,8,silver,1)+path('M18 40Q12 60 24 59Q38 57 33 40Z',grad('sm','897abb','ede4f5','c0a8e2','7463b2'))+path('M18 48Q17 57 23 57 Q21 53 22 48Z','#fff8'),
    erase:rect(13,10,25,42,pink,4)+rect(13,20,25,18,grad('band','6b67bf','a39bed','8781dd','5951a3'))+rect(13,22,25,2,'#fbf8ff')+rect(13,34,25,2,'#fbf8ff')+rect(16,12,3,7,'#fff5',1),
    fill:path('M11 23V14 Q10 2 23 6Q38 8 35 25 H32Q34 9 23 9Q13 7 14 16V23Z',ink)+rect(11,18,31,29,silver,4)+rect(11,22,31,19,grad('bucket','447fcc','85dbfa','4d9bed','396fc7'))+rect(8,16,36,5,silver,2)+path('M9 18Q5 21 11 28Q17 23 14 21H28Q33 33 36 21H42V18Z','#5b75da')+path('M5 29Q-4 42 5 42Q13 42 5 29Z','#588aef')
  }
  if(!bodies[type])return ic(({air:'SprayCan',oil:'PaintbrushVertical',light:'Sun',shadow:'Moon',line:'Slash',rect:'Square',oval:'Circle'})[type]||'Brush')
  return '<svg aria-hidden="true" class="tool" viewBox="-2 -1 56 62"><defs>'+defs+'</defs><g transform="rotate('+(type==='fill'?-35:40)+' 25 30)">'+bodies[type]+'</g></svg>'
}
