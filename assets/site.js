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

const activities=[
 ['/viec Kiểm tra trạm | Thu Hà','Bot trả về mã việc. Nhắn /nhan kèm mã để bắt đầu.'],
 ['/maybay','Đơn được xử lý trên máy chủ. Nhắn /trangthai để kiểm tra tiến độ.'],
 ['/duyet 12','Thay 12 bằng mã việc đang chờ duyệt. Dùng /tralai nếu cần sửa.']
]
const departments=[
 ['room','Tám tầng hoạt động','Thăm phòng họp, xem nhân viên làm việc và giao nhiệm vụ theo chuyên môn. Trò chuyện với từng người bằng bảng nhân sự.','Tham quan trụ sở','hq'],
 ['heli','Đội bay Aurora','Theo dõi động tác lắp ráp, cất cánh từ bãi H và giao hàng tại bệnh viện. Bạn có thể tự lái hoặc giao chuyến bay cho hệ thống.','Mở bãi H','heli'],
 ['moon','Sáu thành viên trên Selene','Đi bộ đến trạm, ghé phòng thí nghiệm và phân công từng đội xây trạm liên lạc, vườn sinh thái hoặc nhà mẫu đá.','Đặt vé khứ hồi','moon']
]
function tabs(key,select){
 const controls=document.querySelectorAll('[data-'+key+']')
 controls.forEach((btn,i)=>{btn.setAttribute('aria-pressed',i===0);btn.onclick=()=>{
  controls.forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-pressed',k===i)})
  select(i)
 }})
}
tabs('info',i=>{
 byId('command').textContent=activities[i][0]
 byId('how').textContent=activities[i][1]
})
tabs('zone',i=>{
 const [pic,title,body,btn,id]=departments[i]
 byId('scene').src='assets/'+pic+'.webp';byId('scene').alt=title;byId('area').textContent=title;byId('body').textContent=body
 byId('visit').textContent=btn;byId('visit').href='aurora.html#'+id
})
byId('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(byId('command').textContent);byId('copy').textContent='Đã chép'}catch{byId('copy').textContent='Chọn lệnh'}
 setTimeout(()=>byId('copy').textContent='Sao chép',2100)
}
if(location.hostname==='127.0.0.1'){
 document.querySelector('.chat').href='./aurora.html#zalo'
 document.querySelector('.chat').lastChild.textContent='Zalo cục bộ'
}

byId('openMenu').onclick=()=>byId('workPop').showModal()
const tools=[...document.querySelectorAll('.tools>div')]
const hubTabs=[...document.querySelectorAll('[data-hub]')]
function homeSection(i){
 hubTabs.forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
 tools.forEach((el,j)=>el.hidden=i!==j)
}
hubTabs.forEach((el,i)=>el.onclick=()=>homeSection(i))
homeSection(0)
