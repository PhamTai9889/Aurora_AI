'use strict'
const byId=id=>document.getElementById(id)
const slides=[
 ['jet','MANCHESTER  /  TRÁI ĐẤT','Aurora','3D','Điều hành thành phố, làm chủ bầu trời và xây trạm nghiên cứu trên Mặt Trăng.','Vào thành phố',''],
 ['heli','AU-H01  /  SÂN BAY','Tiếp','vận','Lắp ráp trực thăng, bay tới mái bệnh viện và bàn giao kiện hàng cho nhân viên.','Lái trực thăng','#heli'],
 ['moon','SELENE  /  MẶT TRĂNG','Trạm','Selene','Xuống tàu, gặp đội thám hiểm và cùng sáu nhân viên xây dựng căn cứ trên Mặt Trăng.','Mở hành trình','#moon']
]
let slide=0
function show(i){
 slide=(i+slides.length)%slides.length
 const [pic,tag,a,b,desc,act,hash]=slides[slide]
 byId('sky').src='assets/'+pic+'.webp';byId('sky').alt=a+' '+b
 byId('name').innerHTML=a+' <em>'+b+'</em>'
 byId('tag').textContent=tag;byId('desc').textContent=desc
 byId('enter').href='aurora.html'+hash;byId('enter').querySelector('span').textContent=act
 document.querySelectorAll('.slides button').forEach((btn,k)=>{btn.classList.toggle('sel',k===slide);btn.setAttribute('aria-pressed',k===slide)})
}
byId('next').onclick=()=>show(slide+1);byId('prev').onclick=()=>show(slide-1)
document.querySelectorAll('.slides button').forEach((btn,k)=>btn.onclick=()=>show(k))
document.querySelectorAll('[data-help]').forEach(b=>b.onclick=()=>byId('help').showModal())
byId('help').addEventListener('click',e=>{if(e.target===byId('help')&&e.clientX<byId('help').getBoundingClientRect().left)byId('help').close()})
const hero=document.querySelector('.hero')
let start
hero.addEventListener('touchstart',e=>start=e.touches[0],{passive:true})
hero.addEventListener('touchend',e=>{const q=e.changedTouches[0];if(start&&Math.abs(q.clientY-start.clientY)<44&&Math.abs(q.clientX-start.clientX)>70)show(slide+Math.sign(start.clientX-q.clientX))},{passive:true})
function draw(){
 let save
 try{save=JSON.parse(localStorage.getItem('Aurora.districts.4'+(location.protocol==='file:'?'':':'+new URL('./',location.href).pathname)))}catch{}
 const a=save?.atlas||{},jet=save?.production?.[0]||{},rocket=save?.production?.[1]||{}
 const bases=Array.isArray(a.bases)?a.bases.filter(v=>v>=1).length:0
 const n=[jet.delivered,jet.flights,a.flights,rocket.launched,((a.sites|save?.state?.ticket?.visited)&15)===15,[0,1,2,3,4,5].every(i=>a.duties&(3<<i*2)),bases===3,a.trips,a.supply].filter(Boolean).length
 for(const [k,v] of Object.entries({flight:jet.flights,supply:a.supply,orbit:rocket.launched}))byId(k).textContent=Number.isSafeInteger(v)?v:0
 byId('bases').textContent=bases+' / 3';byId('badges').textContent=n+' / 9';byId('fill').style.width=(100*n/9)+'%'
 if(save)byId('enter').querySelector('span').textContent=slide===0?'Tiếp tục chơi':slides[slide][5]
}
addEventListener('pageshow',draw);addEventListener('storage',draw)
if('serviceWorker'in navigator&&location.protocol!=='file:'&&location.hostname!=='127.0.0.1'){
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>byId('cache').textContent='Sẵn sàng ngoại tuyến').catch(()=>{})
}
