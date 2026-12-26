const version='super-sketch-af8a1d4ce149'
const assets=["app.js","bloom.webp","effects.js","hike.webp","icon.png","icons.js","imagine.js","index.html","learn.js","licenses.txt","line0.webp","line1.webp","line10.webp","line11.webp","line12.webp","line13.webp","line14.webp","line15.webp","line16.webp","line17.webp","line18.webp","line19.webp","line2.webp","line20.webp","line21.webp","line22.webp","line23.webp","line3.webp","line4.webp","line5.webp","line6.webp","line7.webp","line8.webp","line9.webp","manifest.webmanifest","meadow.webp","motion.js","paint.js","photo.js","ref0.webp","ref1.webp","ref2.webp","ref3.webp","ref4.webp","ref5.webp","stickers.webp","studio.css","tools.js","touch.png","water.webp","wildcat.webp"]
const base=new URL('./',self.location.href)
const allowed=new Set(assets.map(f=>new URL(f,base).href))
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version)
  for(let index=0;index<assets.length;index+=6){
    await cache.addAll(assets.slice(index,index+6).map(f=>new Request(new URL(f,base),{cache:'reload'})))
  }
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('super-sketch-')&&k!==version)await caches.delete(k)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const url=new URL(event.request.url)
  if(url.origin!==base.origin)return
  url.search=''
  const key=url.href===base.href?new URL('index.html',base).href:url.href
  if(allowed.has(key))event.respondWith(caches.open(version).then(async c=>(await c.match(key))||fetch(event.request)))
})