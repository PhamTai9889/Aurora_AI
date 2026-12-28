import {init14} from './ultimate.mjs'
import {demoKey,readTrial,storeTrial,ready,tick,wakeDuty,apply,fresh,openStudio} from './jobs.js?v=14'

// Notifications contain no office data. Reload using the session currently in the browser.
export function watchOffice(onChange,scope){
 let ws,timer,retry=1300,hidden=false,enabled=false,again=0
 const wake=()=>{
  clearTimeout(again)
  again=setTimeout(()=>{if(!document.hidden&&!hidden)onChange()},110)
 }
 function connect(){
  clearTimeout(timer)
  if(!enabled||ws||hidden||!navigator.onLine)return
  const url=new URL('/api/events',location.origin)
  url.protocol=url.protocol==='https:'?'wss:':'ws:'
  try{ws=new WebSocket(url)}catch{return}
  const current=ws
  ws.onopen=()=>{retry=1300;wake()}
  ws.onmessage=e=>{if(e.data==='refresh')wake()}
  ws.onclose=e=>{
   if(ws!==current)return
   ws=null
   if(e.code===4001)wake()
   if(enabled&&!hidden){timer=setTimeout(connect,retry);retry=Math.min(45000,retry*2)}
  }
 }
 function close(){clearTimeout(timer);const old=ws;ws=null;old?.close()}
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('AuroraWork.7'):null
 if(channel)channel.onmessage=wake
 window.addEventListener('storage',e=>{if(!enabled&&e.key===demoKey)wake()})
 window.addEventListener('online',()=>{connect();wake()})
 window.addEventListener('pagehide',()=>{hidden=true;close()})
 window.addEventListener('pageshow',()=>{if(hidden){hidden=false;connect();wake()}})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){connect();wake()}})
 return {
  use(auth){if(enabled===auth)return;enabled=auth;if(auth)connect();else close()},
  get connected(){return ws?.readyState===1},
  changed(){channel?.postMessage(scope)}
 }
}

// Use the newest browser snapshot before writing. A sleeping tab cannot overwrite a newer trial.
export function trialState(){
 let demo=readTrial()
 if(!demo){
  demo=fresh()
  const now=Date.now()
  apply(demo,'task',{title:'Kiểm tra đèn bãi đáp',team:'Minh Anh'},now-224000)
  apply(demo,'take',{id:1},now-202000)
  apply(demo,'submit',{id:1,result:'Đã kiểm tra 16 đèn và nguồn dự phòng.'},now-188000)
  apply(demo,'task',{title:'Kiểm kê kho thiết bị A1',team:'Đội sân bay'},now-113000)
  apply(demo,'take',{id:2},now-102000)
  apply(demo,'task',{title:'Lập lịch khảo sát Selene',team:'Gia Huy'},now-32000)
  demoExtras(demo)
 }
 ready(demo)
 if(!demo.duty)wakeDuty(demo,Date.now())
 init14(demo,Date.now())
 openStudio(demo,Date.now())
 tick(demo,Date.now())
 storeTrial(demo)
 return demo
}

function demoExtras(d){
 if(d.example)return
 d.example=true
 const t=Date.now()
 const seed=(op,data)=>apply(d,op,data,t-2000,'Mẫu')
 if(d.jobs.length===3){
  seed('project',{title:'Nhật ký hành trình Selene',template:4,team:'Gia Huy',due:t+4*86400000})
  const first=d.jobs.find(j=>j.step===1)
  seed('take',{id:first.id});seed('submit',{id:first.id,result:'Đã lập danh sách điểm khảo sát và lịch bàn giao mẫu.'});seed('approve',{id:first.id})
  seed('take',{id:first.id+1})
  seed('project',{title:'Phim giới thiệu đội bay',template:0,team:'Lan Chi',due:t+2*86400000})
  for(const [template,title,team,days] of [[3,'Kiểm tra sân đỗ A1','Đội sân bay',3],[6,'Đối soát kho vật tư','Kho vận',1]]){
   seed('project',{template,title,team,due:t+days*86400000})
   const steps=d.jobs.filter(j=>j.project===d.projects[0].id).sort((a,b)=>a.step-b.step)
   for(const j of steps.slice(0,2)){
    seed('take',{id:j.id})
    if(j===steps[1]&&days===1)continue
    seed('submit',{id:j.id,result:'Đã đối chiếu dữ liệu mẫu và chuyển cho bộ phận phụ trách.'})
    if(j===steps[0])seed('approve',{id:j.id})
   }
  }
  seed('post',{title:'Một vòng trên bầu trời Aurora',channel:'YouTube',due:t+3600000,project:d.projects[0].id})
  seed('message',{channel:'news',note:'Lịch trải nghiệm đội bay đã sẵn sàng. Xem lịch đăng để kiểm tra giờ phát hành.'})
  seed('message',{note:'Tổng hợp nội dung bàn giao tại đây để dễ tìm lại trên điện thoại.'})
  d.jobs.find(j=>j.id===2).due=t-3600000
  seed('in',{sku:3,qty:24,note:'Mẫu · Lô phụ tùng đầu kỳ'})
  seed('in',{sku:4,qty:12,note:'Mẫu · Thiết bị kho A1'})
  seed('handoff',{sku:3,qty:4,recipient:'Đội kỹ thuật A1',amount:800000})
  const id=d.handoffs[0].id
  seed('deliver',{id});seed('collect',{id,amount:450000,note:'Mẫu · Thu đợt đầu'})
  seed('expense',{amount:450000,note:'Mẫu · Chi phí vận chuyển'})
  seed('handoff',{sku:4,qty:2,recipient:'Tổ tiếp vận',amount:900000})
  seed('plan',{sku:3,minimum:3,workshop:6,price:750000})
  seed('plan',{sku:4,minimum:2,workshop:5,price:2200000})
  seed('purchase',{sku:3,price:750000,qty:3,note:'Lô phụ tùng mẫu'})
  for(const [template,title,team,goal,requirements,budget,amount,stepCount] of [
   [8,'Nhà kính Selene','Sinh thái không gian','Theo dõi tỷ lệ nảy mầm trong buồng trồng cây khép kín.','Hạt giống, cảm biến độ ẩm và nhật ký ánh sáng trong 30 ngày.',48000000,12500000,2],
   [9,'Bản đồ mây ven biển','Phòng viễn thám','Phân biệt mây dày và mây mỏng trên chuỗi ảnh vệ tinh.','Ảnh mẫu, chú giải vùng mây và một chuyên viên kiểm định dữ liệu.',32000000,6400000,1],
   [7,'Tái sử dụng nước tại trạm','Nhóm môi trường','So sánh lượng nước thu hồi giữa hai mô hình tuần hoàn.','Mô hình thí nghiệm, số liệu đầu vào và thời gian chạy thử.',65000000,4000000,0]
  ]){
   seed('labCreate',{template,title,team,goal,requirements,budget,due:t+14*86400000})
   const id=d.projects[0].id
   seed('labNeed',{id,sku:3,qty:8})
   seed('labNeed',{id,sku:4,qty:4})
   seed('labCost',{id,amount,note:'Chi phí thử nghiệm mẫu'})
   for(const j of d.jobs.filter(j=>j.project===id).sort((a,b)=>a.id-b.id).slice(0,stepCount)){
    seed('take',{id:j.id});seed('submit',{id:j.id,result:'Biên bản đánh giá mẫu.'});seed('approve',{id:j.id})
   }
  }
 }
}
