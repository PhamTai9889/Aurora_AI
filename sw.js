// Cache only the game shell under the current project, including Pages subpaths.
const scope=self.registration.scope
const prefix='Aurora-Selene-'+encodeURIComponent(scope)+'/'
const storeName=prefix+'14.0.0'
const local=file=>new URL(file,scope).href
const files=["visit.html","assets/fonts.css","portal.html","assets/space.js","assets/space.css","assets/space/earth-globe.webp","assets/space/earth_clouds.webp","assets/space/earth_daymap.webp","assets/space/earth_nightmap.webp","assets/space/jupiter-globe.webp","assets/space/jupiter.webp","assets/space/mars-globe.webp","assets/space/mars.webp","assets/space/mercury-globe.webp","assets/space/mercury.webp","assets/space/neptune-globe.webp","assets/space/neptune.webp","assets/space/saturn-globe.webp","assets/space/saturn.webp","assets/space/saturn_ring_alpha.webp","assets/space/stars_milky_way.webp","assets/space/uranus-globe.webp","assets/space/uranus.webp","assets/space/venus-globe.webp","assets/space/venus_atmosphere.webp",'index.html','manifest.webmanifest','icon-192.png','icon-512.png',"aurora.html","assets/site.css","assets/site.js","assets/miu.js","assets/orbit.css","assets/miu.webp","assets/jet.webp","assets/heli.webp","assets/build.webp","assets/launch.webp","assets/moon.webp","assets/hq.webp","assets/room.webp"].map(local)
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(storeName).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==storeName)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET')return
 const url=new URL(request.url)
 url.search='';url.hash=''
 const target=url.href===local('visit')?local('visit.html'):url.href===scope?local('index.html'):url.href===local('portal')?local('portal.html'):url.href===local('aurora')?local('aurora.html'):url.href
 if(!files.includes(target))return
 event.respondWith((async()=>{
  const cache=await caches.open(storeName)
  try{
   const fresh=await fetch(request)
   if(fresh.ok&&!fresh.redirected){
    try{await cache.put(target,fresh.clone())}catch{}
   }
   if(fresh.status<500)return fresh
   return await cache.match(target)||fresh
  }catch{
   return await cache.match(target)||Response.error()
  }
 })())
})
