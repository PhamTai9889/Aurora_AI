// Aurora 14 simulation. Credits (CR) and materials never enter the office cash ledger.
const hour=3600000, day=24*hour, minute=60000
export const craft14=['plane','rocket','heli']
export const names14={plane:'Máy bay',rocket:'Tên lửa mô phỏng',heli:'Trực thăng'}
export const sites14=['Sân đỗ A1','Bệ AU 07','Bãi H']
export const materials14=[
 ['Bộ kết cấu',80,'An Phú'],['Bộ điện tử',130,'Sao Việt'],['Bộ dụng cụ',35,'Minh Khoa']]
export const plans14=[[3,2,1],[2,3,1],[2,1,2]]
export const bases14=['Phòng địa chất','Nhà kính','Khu sinh hoạt','Đài quan sát']
const crew14=[
 [72,'Minh Tâm','Điều phối kho',28],[78,'Ngọc Mai','Phân tích dữ liệu',32],
 [79,'Thành Công','Chế tạo',38],[83,'Đức Long','Nghiệm thu',30]]
const routes=['Xe hàng · Kho → Xưởng','Máy bay · A1 → Trạm khảo sát','Trực thăng · H → Bệnh viện','Tàu tiếp tế · Trái Đất → Selene']
const vnDate=t=>new Date(t+7*hour).toISOString().slice(0,10)
const valid=(x,low,high)=>Number.isInteger(x)&&x>=low&&x<=high
function need(ok,error='input'){if(!ok)throw Error(error)}
function push(arr,item,limit){arr.unshift(item);if(arr.length>limit)arr.length=limit}
function log(u,t,text,scene='hub',span=0){
 push(u.history,{at:t,text,scene,span,id:++u.rev},480)
}
function book(u,at,group,amount,text){
 need(Number.isSafeInteger(amount))
 u.cash+=amount
 if(amount>0)u.income+=amount
 else u.expense-=amount
 push(u.entries,{at,group,amount,text},240)
 const key=vnDate(at).slice(0,7)
 let month=u.months.find(m=>m.key===key)
 if(!month){month={key,income:0,cost:0,pay:0};push(u.months,month,24)}
 if(amount>0)month.income+=amount
 else month.cost-=amount
 if(group==='Lương')month.pay-=amount
}
export function init14(s,t){
 if(s.u14)return
 const u=s.u14={rev:0,opened:t,cash:25000,income:0,expense:0,limit:3000,
  prepaid:[0,0,0],stock:[18,17,12],used:[0,0,0],floor:[6,6,4],target:[3,2,2],completed:[0,0,0],
  entries:[],months:[],history:[],offers:[],orders:[],serial:0,freight:[],tickets:[],
  policy:'rotate',weather:'auto',level:0,autoBase:true,modules:[],samples:0,science:0,
  nextMoon:t+hour,transport:0,observations:0,paused:false,
  crew:crew14.map(([id,name,skill,rate],i)=>({id,name,skill,rate,bot:'R-0'+[2,3,1,4][i],
   xp:0,cycles:0,wages:0,battery:100,maintenance:0,ready:0,days:0,attendance:[]}))}
 log(u,t,'Mở trung tâm điều hành · 25.000 CR mô phỏng','hq')
}
function counts(s){
 return craft14.map((k,i)=>Math.max(0,(s.counts[k]||0)+(s.cityMade?.[k]||0)+
  (s.moves||[]).filter(m=>m.sku===i&&!m.voided).reduce((a,b)=>a+(b.delta||0),0)
  -(s.handoffs||[]).filter(h=>h.sku===i&&h.status==='open').reduce((a,h)=>a+h.qty,0)))
}
export function choose14(s,ordinary){
 const u=s.u14
 if(!u)return ordinary
 if(u.queue?.length)return u.queue[0]
 if(u.policy!=='demand'||s.studio.choice!=='rotate')return ordinary
 const actual=counts(s),deficit=u.target.map((n,i)=>n-actual[i])
 const top=Math.max(...deficit)
 return top>0?craft14[deficit.indexOf(top)]:ordinary
}
function quote(u,i){
 const plan=plans14[i],parts=plan.reduce((n,q,k)=>n+q*materials14[k][1],0)
 const paid=plan.reduce((n,q,k)=>n+Math.min(u.prepaid[k],q)*materials14[k][1],0)
 const pay=u.crew.reduce((n,c)=>n+c.rate,0)
 return {plan,parts:parts-paid,pay,amount:parts-paid+pay+65,missing:plan.map((n,k)=>Math.max(0,n-u.stock[k]))}
}
function proposal(s,category,sku,qty,amount,at,notice,reason){
 const u=s.u14
 const prior=u.offers.find(p=>p.category===category&&p.sku===sku&&p.state==='pending')
 if(prior)return prior
 const id=++u.serial
 const label=category==='buy'?'Nhập '+qty+' '+materials14[sku][0]:'Bổ sung hạn mức mô phỏng'
 const p={id,category,sku,qty,amount,label,at,reason,state:'pending'}
 push(u.offers,p,60)
 log(u,at,'Đề xuất P'+id+' · '+label,'hq')
 if(notice&&(s.cityAlerts??s.alerts))notice(s,'Aurora 14 · P'+id+' · '+label+' · '+amount+' CR mô phỏng.\n'+reason+'\n/chapnhan P'+id+' hoặc /tuchoi P'+id,at,true)
 return p
}
function restock(s,t,notice){
 const u=s.u14
 for(const [i,q] of u.stock.entries()){
  if(q>u.floor[i]||u.freight.some(f=>!f.done&&f.sku===i))continue
  const n=u.floor[i]*3-q
  proposal(s,'buy',i,n,n*materials14[i][1],t,notice,'Còn '+q+' bộ · Mức dự trữ '+u.floor[i])
 }
}
export function authorize14(s,kind,t,notice){
 const u=s.u14
 if(!u)return true
 const i=craft14.indexOf(kind),q=quote(u,i)
 const until=Math.max(...u.crew.map(m=>m.ready))
 let block=''
 if(until>t)block='Robot đang sạc hoặc bảo trì'
 else if(q.missing.some(Boolean)){
  restock(s,t,notice)
  block='Chờ nhập vật tư'
 }else if(q.amount>u.limit||u.cash<q.amount){
  proposal(s,'fund',0,1,Math.max(1000,q.amount-u.cash),t,notice,'Cần '+q.amount+' CR cho '+names14[kind])
  block='Chờ duyệt ngân sách'
 }
 if(block){
  if(block!==u.block)log(u,t,block+' · '+names14[kind],'hq')
  u.block=block;s.studio.next=until>t?until:t+15*minute
  return false
 }
 u.block=''
 return true
}
export function start14(s,p,t,notice){
 const u=s.u14
 if(!u)return
 const i=craft14.indexOf(p.auto.kind),q=quote(u,i)
 if(u.queue?.[0]===p.auto.kind)u.queue.shift()
 q.plan.forEach((n,k)=>{u.stock[k]-=n;u.prepaid[k]=Math.max(0,u.prepaid[k]-n);u.used[k]+=n})
 const ref='DA'+p.id+' · '+names14[p.auto.kind]
 p.auto.sim={...q,at:t}
 book(u,t,'Vật tư',-q.parts,ref)
 book(u,t,'Nghiên cứu',-65,ref)
 book(u,t,'Lương',-q.pay,ref)
 log(u,t,ref+' · Xuất '+q.plan.join(' / ')+' bộ · '+q.amount+' CR','staff-72',20000)
 for(const c of u.crew){
  c.wages+=c.rate
  const date=vnDate(t)
  if(c.attendance[0]?.date!==date){push(c.attendance,{date,count:0,pay:0},31);c.days++}
  c.attendance[0].count++;c.attendance[0].pay+=c.rate
 }
 restock(s,t,notice)
}
function freight(u,t,route,sku=-1,qty=1,ref=''){
 need(u.freight.filter(f=>!f.done).length<12,'busy')
 const start=Math.max(t,...u.freight.filter(f=>f.route===route).map(f=>f.end))
 const f={id:++u.serial,route,label:routes[route],sku,qty,ref,start,end:start+[60,80,55,120][route]*1000}
 push(u.freight,f,60)
 log(u,start,'Vận tải VT'+f.id+' · '+f.label,route===2?'heli':route===3?'moon':route===1?'flight':'factory',f.end-start)
 return f
}
export function finish14(s,p,t){
 const u=s.u14
 if(!u||!p.auto.sim||p.auto.sim.done)return ''
 p.auto.sim.done=true
 const i=craft14.indexOf(p.auto.kind)
 const reward=p.auto.sim.plan.reduce((n,v,k)=>n+v*materials14[k][1],0)+p.auto.sim.pay+65+180+i*30
 book(u,t,'Hợp đồng',reward,'DA'+p.id+' · Bàn giao '+names14[p.auto.kind])
 u.completed[i]++
 for(const c of u.crew){
  c.cycles++;c.xp+=10;c.battery=Math.max(0,c.battery-(c.id===79?23:15))
  if(c.cycles%6===0){c.maintenance++;c.ready=t+4*minute;c.service='Bảo trì'}
  else if(c.battery<30){c.ready=t+2*minute;c.service='Sạc pin'}
 }
 const score=u.completed.reduce((a,b)=>a+b,0)
 const level=Math.min(4,Math.floor((score+1)/3))
 if(level>u.level){u.level=level;log(u,t,'Mở rộng khu nghiên cứu · Cấp '+level,'campus')}
 log(u,t,'DA'+p.id+' · Đã nhận tại '+sites14[i],['line-0','pad','heli'][i])
 if(u.freight.filter(f=>!f.done).length<10)freight(u,t,[1,3,2][i],-1,1,'DA'+p.id)
 return ' · Chi '+p.auto.sim.amount+' CR, thu '+reward+' CR mô phỏng.'
}
export function step14(s,t){
 const u=s.u14
 if(!u)return false
 const old=u.rev
 for(const c of u.crew)if(c.ready&&c.ready<=t){
  log(u,c.ready,c.bot+' · '+c.service+' xong','staff-'+c.id)
  c.ready=0;c.battery=100;c.service=''
 }
 for(const f of u.freight.slice().reverse())if(!f.done&&f.end<=t){
  f.done=f.end;u.transport++
  if(f.sku>=0){u.stock[f.sku]+=f.qty;u.prepaid[f.sku]+=f.qty}
  if(f.route===3)u.samples+=3
  log(u,f.end,'VT'+f.id+' · Đã bàn giao '+f.qty+' kiện · '+f.label,f.route===3?'moon':'hub')
 }
 if(u.block&&s.studio&&!s.studio.project&&old!==u.rev)s.studio.next=Math.min(s.studio.next,t)
 if(u.nextMoon<=t){
  const turns=Math.min(24,1+Math.floor((t-u.nextMoon)/hour))
  u.nextMoon=t+hour
  if(s.duty?.on&&!u.paused){
   u.samples+=turns*(1+(u.modules.includes(0)?1:0))
   u.science+=turns*(u.modules.includes(3)?2:1)
   log(u,t,'Selene · '+turns+' ca khảo sát · '+u.samples+' mẫu còn lại','moon')
   if(u.autoBase&&u.samples>=4&&u.modules.length<bases14.length)buildBase(u,bases14.findIndex((_,i)=>!u.modules.includes(i)),t)
  }
 }
 for(const ticket of u.tickets)if(!ticket.done&&ticket.end<=t){
  ticket.done=ticket.end;book(u,ticket.end,'Du lịch',ticket.seats*45,'Vé V'+ticket.id)
  log(u,ticket.end,'Kết thúc chuyến V'+ticket.id+' · '+ticket.name,'moon')
 }
 for(const j of s.jobs){
  if(!j.end||!craft14.includes(j.kind)||j.start<u.opened||j.start>t||j.logged14)continue
  j.logged14=true
  log(u,j.start,'Lệnh #'+j.id+' · '+names14[j.kind],['line-0','line-1','heli'][craft14.indexOf(j.kind)],j.end-j.start)
 }
 return old!==u.rev
}
function buildBase(u,i,t){
 need(valid(i,0,3)&&u.samples>=4&&!u.modules.includes(i),'needs')
 u.modules.push(i);u.samples-=4;u.science+=5
 log(u,t,'Selene · Hoàn thành '+bases14[i],'moon')
}
export function wake14(u){
 if(!u)return 0
 return Math.min(u.nextMoon,...u.crew.map(m=>m.ready).filter(Boolean),...u.freight.concat(u.tickets).filter(f=>!f.done).map(f=>f.end))
}


export function command14(s,d,t,notice){
 const u=s.u14
 need(u&&s.studio,'denied')
 const i=d.index
 let result=''
 if(d.task==='decision'){
  const p=u.offers.find(p=>p.id===d.id&&p.state==='pending')
  need(p&&typeof d.yes==='boolean','stale')
  if(d.yes){
   if(p.category==='buy'){
    if(u.cash<p.amount){proposal(s,'fund',0,1,p.amount+1000,t,notice,'Thiếu vốn nhập kho');return 'Chờ bổ sung vốn'}
    freight(u,t,0,p.sku,p.qty,'P'+p.id)
    book(u,t,'Tạm ứng kho',-p.amount,'P'+p.id+' · '+p.label)
    // Received units are prepaid. They are not charged again at assembly.
   }else{
    u.cash+=p.amount;u.limit=Math.max(u.limit,1200)
    u.capital=(u.capital||0)+p.amount
   }
  }
  p.state=d.yes?'approved':'rejected';p.closed=t
  if(d.yes&&u.block&&p.category==='fund')s.studio.next=t
  result='P'+p.id+' · '+(d.yes?'Đã duyệt':'Đã từ chối')+' · '+p.label
 }else if(d.task==='purchase'){
  need(valid(i,0,2)&&valid(d.qty,1,60))
  need(!u.offers.some(x=>x.state==='pending'&&x.sku===i&&x.category==='buy'),'busy')
  result='Đã lập phiếu P'+proposal(s,'buy',i,d.qty,d.qty*materials14[i][1],t,notice,'Đề nghị từ kho').id
 }else if(d.task==='policy'){
  need(['rotate','demand'].includes(d.policy)&&valid(d.limit,0,100000)&&
    Array.isArray(d.target)&&d.target.length===3&&d.target.every(v=>valid(v,0,1000)))
  u.policy=d.policy;u.limit=d.limit;u.target=d.target.slice()
  if(d.policy==='demand')s.studio.choice='rotate'
  if(u.block&&!s.studio.project)s.studio.next=t
  result='Đã lưu quy tắc điều phối'
 }else if(d.task==='batch'){
  need(craft14.includes(d.kind)&&valid(d.qty,1,10))
  u.queue??=[]
  need(u.queue.length+d.qty<=20,'full')
  u.queue.push(...Array(d.qty).fill(d.kind))
  if(!s.studio.project)s.studio.next=t
  result='Đã xếp '+d.qty+' mẫu · '+names14[d.kind]+(s.studio.on&&s.duty?.on?'':' · Chờ bật lịch và ca trực')
 }else if(d.task==='cancelQueue'){
  u.queue=[];result='Đã bỏ các mẫu chưa chạy'
 }else if(d.task==='service'){
  const c=u.crew.find(c=>c.id===i)
  need(c&&!c.ready&&!s.studio.project,'busy')
  c.ready=t+2*minute;c.service='Bảo trì';c.maintenance++
  result=c.bot+' · Bảo trì 2 phút'
 }else if(d.task==='dispatch'){
  need(valid(i,0,3)&&valid(d.qty,1,30))
  if(i===1||i===2)need(counts(s)[i===1?0:2]>0,'needs')
  result='Đã điều xe hoặc tàu · VT'+freight(u,t,i,-1,d.qty).id
 }else if(d.task==='base'){
  buildBase(u,i,t);result='Đã xây '+bases14[i]
 }else if(d.task==='lunar'){
  need(typeof d.auto==='boolean'&&typeof d.paused==='boolean')
  u.autoBase=d.auto;u.paused=d.paused;result='Đã cập nhật ca Selene'
 }else if(d.task==='weather'){
  need(['auto','clear','rain','mist','stars','dawn','sunset'].includes(d.mode))
  u.weather=d.mode;result='Đã đổi thời tiết thành phố'
 }else if(d.task==='tour'){
  need(valid(i,0,2)&&valid(d.seats,1,8))
  need(u.tickets.filter(v=>!v.done).reduce((a,b)=>a+b.seats,0)+d.seats<=16,'full')
  const ticket={id:++u.serial,name:['Vành đai Trái Đất','Trạm Selene','Sao Hỏa'][i],index:i,seats:d.seats,start:t,end:t+3*minute}
  push(u.tickets,ticket,36)
  result='Đã đặt '+d.seats+' chỗ · V'+ticket.id+' · '+ticket.name
 }else throw Error('input')
 log(u,t,result,d.task==='base'?'moon':'hq')
 return result
}
export function summary14(s,t){
 const u=s.u14
 if(!u)return ''
 const m=u.months.find(m=>m.key===vnDate(t).slice(0,7))
 return ['Aurora 14 · Mô phỏng · '+vnDate(t),
  'Xưởng · '+(s.studio.project?'Đang làm DA'+s.studio.project:u.block||'Sẵn sàng')+' · '+(u.queue?.length||0)+' mẫu chờ',
  'Đã bàn giao từ V14 · '+u.completed.map((v,i)=>names14[craft14[i]]+' '+v).join(', '),
  'Tháng này · Thu '+(m?.income||0)+' · Chi '+(m?.cost||0)+' · Lương '+(m?.pay||0)+' CR',
  'Quỹ '+u.cash+' CR · Selene '+u.modules.length+'/4 khu · '+u.science+' điểm',
  u.offers.filter(v=>v.state==='pending').map(p=>'P'+p.id+' · '+p.label+' · '+p.amount+' CR').join('\n')||'Đã xử lý hết đề xuất.'].join('\n')
}
const norm=txt=>txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[!?.,]/g,'').trim()
export function ask14(s,raw,t,base=''){
 const u=s.u14
 if(!u)return ''
 const a=norm(raw)
 if(/^\/(?!ceo\b|selene\b|camera\b|dexuat\b|vatlieu\b|taichinh\b|nhansu\b)/.test(a))return ''
 if(/^(?:\/camera|.*(?:camera|xem xuong|xem truc tiep))/.test(a)){
  const h=/04|ten lua/.test(a)?'line-1':/06|may bay/.test(a)?'line-0':/moon|mat trang/.test(a)?'moon':/truc thang/.test(a)?'heli':'hq'
  return 'Camera mô phỏng · '+base+'/aurora.html#'+h+'\nXem lịch sử · '+base+'/office?tab=replay'
 }
 if(/vat lieu|vatlieu|nguyen lieu|kho|con thieu|xuong.*thieu/.test(a))return materials14.map(([name],i)=>name+' · '+u.stock[i]+' bộ · '+(u.stock[i]<=u.floor[i]?'Cần nhập thêm':'Đủ')).join('\n')
 if(/selene|mat trang/.test(a))return 'Trạm Selene · '+u.samples+' mẫu · '+u.science+' điểm khoa học\n'+(u.modules.map(i=>bases14[i]).join(', ')||'Đang khảo sát')+'\n'+base+'/office?tab=selene'
 if(/nhansu|nhan vien|robot|ai dang ranh|ai ranh/.test(a))return u.crew.map(c=>{
  const j=s.jobs.find(j=>j.robotLab&&!j.closed&&j.phase===1&&j.operator===c.id)
  return c.name+' · '+c.bot+' · '+(c.ready>t?c.service:j?.title||'Rảnh trong đội chế tạo')+' · '+c.battery+'% pin'
 }).join('\n')
 if(/bao cao|tinh hinh|hom nay|tien do|cong ty|doanh thu|chi phi|tai chinh|^\/(?:taichinh|ceo|dexuat)$|de xuat/.test(a))return summary14(s,t)
 return ''
}
export function zalo14(s,text,t,base,notice){
 if(!s.u14)return ''
 const a=norm(text)
 const decision=a.match(/^\/(chapnhan|tuchoi) p(\d{1,9})$/)
 if(decision)return command14(s,{task:'decision',yes:decision[1]==='chapnhan',id:+decision[2]},t,notice)
 const batch=a.match(/^(?:\/lo|(?:giao cho doi robot |hay |cho robot )?(?:san xuat|che tao)) ([1-9]|10) (may bay|ten lua|truc thang)(?: mo phong)?$/)
 if(batch)return command14(s,{task:'batch',qty:+batch[1],kind:{'may bay':'plane','ten lua':'rocket','truc thang':'heli'}[batch[2]]},t,notice)
 return ask14(s,text,t,base)
}
export function view14(s,t){
 if(!s.u14)return
 const u=s.u14
 const proposed=choose14(s,s.studio.choice==='rotate'?craft14[s.studio.serial%3]:s.studio.choice)
 return {...u,proposed,available:counts(s),quotes:craft14.map((_,i)=>quote(u,i)),routes,history:u.history.filter(e=>e.at>=t-day&&e.at<=t).sort((a,b)=>b.at-a.at)}
}
export function city14(u){
 if(!u)return
 return {level:u.level,weather:u.weather,modules:u.modules,science:u.science,samples:u.samples,freight:u.freight.filter(f=>!f.done).slice(0,12)}
}
