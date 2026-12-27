// Cache only the game shell under the current project, including Pages subpaths.
const scope=self.registration.scope
const prefix='Aurora-Selene-'+encodeURIComponent(scope)+'/'
const storeName=prefix+'7.0.0'
const local=file=>new URL(file,scope).href
const files=['index.html','manifest.webmanifest','icon-192.png','icon-512.png',"aurora.html","assets/site.css","assets/site.js","assets/miu.js","assets/orbit.css","assets/miu.webp","assets/jet.webp","assets/heli.webp","assets/build.webp","assets/launch.webp","assets/moon.webp","assets/hq.webp","assets/room.webp"].map(local)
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
 const target=url.href===scope?files[0]:url.href===local('aurora')?local('aurora.html'):url.href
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
