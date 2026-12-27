// Domain state for a single private virtual office. All timestamps are UTC milliseconds.
export const VN=7*3600000
export const kinds={
 plane:['Máy bay','Xưởng 06',53,'Sân đỗ A1'],
 rocket:['Tên lửa','Xưởng 04',53,'Bệ AU 07'],
 heli:['Trực thăng','Tổ tiếp vận',11,'Bãi H'],
 supply:['Tiếp vận bệnh viện','Tổ tiếp vận',42,'Sân bay Aurora']
}
export const stages=['Chờ nhận','Đang làm','Chờ duyệt','Hoàn tất']
const txt=(x,n=96)=>typeof x==='string'?x.replace(/[\x00-\x1f]/g,' ').trim().slice(0,n):''
export function fresh(){return {ver:2,serial:0,projects:[],posts:[],messages:[],seq:0,jobs:[],feed:[],out:[],seen:[],keys:[],daily:false,alerts:false,hour:18,counts:{plane:0,rocket:0,heli:0,supply:0},light:null,lightAt:0,world:crypto.randomUUID(),sent:0,failed:0}}
export const dateAt=t=>new Date(t+VN).toISOString().slice(0,10)
export function record(s,note,now=Date.now()){
 s.feed.unshift({note,at:now});s.feed.length=Math.min(s.feed.length,40)
}
export function notify(s,text,now,force=false){
 if(!s.peer||!s.bot||(!s.alerts&&!force)||s.out.length>=32)return
 s.out.push({id:crypto.randomUUID(),text:text.slice(0,1800),at:now,n:0,peer:s.peer})
}
export function report(s,t){
 const count=v=>s.jobs.filter(j=>j.phase===v).length
 const lines=s.jobs.filter(j=>j.phase<3).slice(0,6).map(j=>'#'+j.id+' '+j.title+' · '+stages[j.phase])
 const c=Object.fromEntries(Object.entries(s.counts).map(([k,n])=>[k,n+(s.cityMade?.[k]||0)]))
 return ['AURORA · '+dateAt(t).split('-').reverse().join('/'),'Chờ nhận '+count(0)+' · Đang làm '+count(1)+' · Chờ duyệt '+count(2),
 'Xong hôm nay '+s.jobs.filter(j=>j.closed&&dateAt(j.closed)===dateAt(t)).length,
 'Đã bàn giao '+c.plane+' máy bay, '+c.rocket+' tên lửa, '+c.heli+' trực thăng · '+c.supply+' lượt tiếp vận.',...lines].join('\n')
}
const memberName=m=>m.id+' · '+m.name
function assignee(s,id){
 if(!id)return null
 const m=s.members?.find(a=>a.id===id&&a.enabled)
 if(!m)throw Error('account')
 return m
}
function make(s,kind,data,now,source){
 if(s.jobs.filter(j=>j.kind!=='city'&&j.phase!==3).length>=48)throw Error('full')
 const auto=Object.hasOwn(kinds,kind),type=auto?kinds[kind]:null
 const title=auto?type[0]+' · '+type[3]:txt(data.title)
 if(!title)throw Error('title')
 const due=Number(data.due)||0
 if(!auto&&due&&(!Number.isSafeInteger(due)||due<=now||due-now>366*86400000))throw Error('due')
 const start=auto?Math.max(now,...s.jobs.filter(j=>j.phase<3&&j.team===type[1]).map(j=>j.end||0)):0
 const job={id:++s.seq,kind:auto?kind:'task',title,team:auto?type[1]:txt(data.team,42)||'Điều phối',note:auto?'':txt(data.note,450),created:now,phase:auto&&start===now?1:0,source,start,end:auto?start+type[2]*1000:0,due:auto?0:due,closed:0}
 if(!auto){
  if(data.project){
   const project=s.projects?.find(p=>p.id===Number(data.project)&&!p.closed)
   if(!project)throw Error('missing')
   job.project=project.id;job.step=data.step||0
  }
  const m=assignee(s,data.member)
  if(m){job.member=m.id;job.team=memberName(m)}
  job.urgent=data.urgent===true
 }
 s.jobs.unshift(job)
 trimJobs(s)
 record(s,'#'+job.id+' · '+job.title+' · '+job.team,now)
 return 'Đã nhận #'+job.id+' · '+job.title+' · '+job.team+(auto?' · khoảng '+Math.ceil((job.end-now)/1000)+' giây.':'')
}
export function apply(s,op,d,now,source='Web',actor=null){
 ready(s)
 if(['sku','in','out','handoff','deliver','dismiss','income','expense','collect','voidEntry'].includes(op)){
  const text=business(s,op,d,now);record(s,text,now);return text
 }
 if(['project','accept','post','posted','cancelPost','message'].includes(op)){
  const text=projectAction(s,op,d,now,source)
  if(op!=='message')record(s,text,now)
  return text
 }
 if(op==='stopCity'){
  const job=s.jobs.find(j=>j.kind==='city'&&j.id===d.id)
  if(!job||job.closed)throw Error('phase')
  return cityEvent(s,{key:job.city.key,step:job.city.step+1,state:'stopped',detail:'Đã dừng theo dõi trên web'},now)
 }
 if(Object.hasOwn(kinds,op)||op==='task')return make(s,op,d,now,source)
 if(op==='day'||op==='night'){s.light=op==='day'?0:2;s.lightAt=now;const m=op==='day'?'Đã chọn ban ngày.':'Đã chọn ban đêm.';record(s,m,now);return m}
 if(op==='prefs'){
  if(!Number.isInteger(d.hour)||d.hour<0||d.hour>23)throw Error('time')
  s.alerts=d.alerts===true;s.daily=d.daily===true;s.hour=d.hour
  if(!s.alerts&&!s.daily)s.out=[]
  s.nextDaily=nextHour(now,s.hour)
  return 'Đã lưu thiết lập báo tin.'
 }
 if(op==='report')return report(s,now)
 const job=s.jobs.find(j=>j.id===Number(d.id))
 if(!job||job.kind!=='task'||job.closed)throw Error('job')
 if(op==='edit'&&job.phase<2){
  const title=txt(d.title)
  if(!title)throw Error('title')
  const due=Number(d.due||0)===job.due?job.due:deadline(d.due,now)
  const next=d.member===undefined?job.member:d.member
  const target=assignee(s,next)
  if((job.member||'')!==(next||'')){
   job.phase=0;job.start=0
   for(const key of ['result','file','feedback','submitted','url','thread','versions','returns'])delete job[key]
   job.member=next||null
   record(s,'Giao lại #'+job.id+' · '+(target?.id||'Điều phối'),now)
  }
  Object.assign(job,{title,team:target?memberName(target):txt(d.team,42)||job.team,note:txt(d.note,450),due,late:!!due&&due<now,urgent:d.urgent===true})
  const msg='Đã sửa #'+job.id+' · '+title;record(s,msg,now);return msg
 }
 if(['approve','return'].includes(op)&&d.reviewAt!==undefined&&d.reviewAt!==job.submitted)throw Error('stale')
 if(job.member&&['take','submit'].includes(op)&&actor!==job.member)throw Error('denied')
 if(actor&&(!job.member||actor!==job.member||!['take','submit'].includes(op)))throw Error('denied')
 const allowed=[['take'],['submit'],['approve','return']]
 if(!allowed[job.phase]?.includes(op))throw Error('phase')
 if(op==='submit'){
  const url=safeURL(d.url)
  if(job.submitted)job.versions=[...(job.versions||[]).slice(-2),{at:job.submitted,result:job.result,url:job.url,file:job.file,feedback:job.feedback}]
  delete job.feedback;delete job.file
  job.url=url;job.submitted=now
  job.result=txt(d.result,440)||'Đã hoàn thành và gửi duyệt.'
 }
 if(op==='take')job.start=now
 if(op==='return'){
  job.feedback=txt(d.feedback,240)||'Vui lòng kiểm tra và nộp lại.'
  job.returns=(job.returns||0)+1
 }
 job.phase=op==='return'?1:job.phase+1
 if(job.phase===3)job.closed=now
 const text='#'+job.id+' · '+job.title+' · '+stages[job.phase]
 record(s,text,now)
 return text
}
export const nextHour=(now,hour)=>{
 const time=Math.floor((now+VN)/86400000)*86400000+hour*3600000-VN
 return time>now?time:time+86400000
}
export function tick(s,t){
 let dirty=false
 for(const j of [...s.jobs].reverse()){
  if(j.closed)continue
  if(j.end&&j.end<=t){
   j.closed=j.end;j.phase=3;s.counts[j.kind]++
   const msg='Đã bàn giao #'+j.id+' · '+j.title
   record(s,msg,j.end);notify(s,msg,t);dirty=true
  }else if(j.end&&j.start<=t&&j.phase===0){j.phase=1;dirty=true}
  else if(j.due&&j.due<=t&&!j.late){
   j.late=true;const msg='Đến hạn #'+j.id+' · '+j.title+' · '+j.team
   record(s,msg,t);notify(s,msg,t);dirty=true
  }
 }
 for(const p of s.posts||[])if(!p.done&&!p.reminded&&p.due<=t){
  p.reminded=true;dirty=true
  const msg='Đến giờ đăng · '+p.channel+' · '+p.title
  record(s,msg,t);notify(s,msg,t)
 }
 if(s.daily&&s.nextDaily<=t){notify(s,report(s,t),t,true);s.nextDaily=nextHour(t,s.hour);dirty=true}
 return dirty
}
export function nextWake(s){
 const wake=[]
 if(s.daily&&s.nextDaily)wake.push(s.nextDaily)
 for(const j of s.jobs)if(!j.closed){
  if(j.end)wake.push(j.phase===0?j.start:j.end)
  if(j.due&&!j.late)wake.push(j.due)
 }
 for(const p of s.posts||[])if(!p.done&&!p.reminded)wake.push(p.due)
 for(const m of s.out)wake.push(m.at)
 return wake.length?Math.min(...wake):0
}
export function view(s,now){
 ready(s)
 return {now,revision:s.revision||0,cityMade:s.cityMade, catalog:s.catalog,moves:s.moves,handoffs:s.handoffs,ledger:s.ledger,projects:s.projects,posts:s.posts,messages:s.messages,world:s.world,jobs:s.jobs,feed:s.feed,counts:s.counts,light:s.light,lightAt:s.lightAt,alerts:s.alerts,daily:s.daily,hour:s.hour,bot:s.bot?.name||'',paired:!!s.peer,queued:s.out.length,sent:s.sent,failed:s.failed,lastError:s.lastError||'',connected:!!s.bot?.connected,code:s.pair?.expires>now?s.pair.code:null,expires:s.pair?.expires||0}
}
export const help='Aurora · /trangthai /baocao /web\n/maybay /tenlua /tructhang /tiepvan\n/viec Tên việc | Người phụ trách\n/nhan 12 · /xong 12 Kết quả · /duyet 12 · /tralai 12\n/duan · /lich · /tin Nội dung · /kho · /quy\n/ngay /dem · /bat · /tat · /nhac 18 · /huy'
export function receive(s,event,t,base,oneTimeCode){
 const m=event?.message
 if(!s.bot||event?.event_name!=='message.text.received'||m?.chat?.chat_type!=='PRIVATE'||m.from?.is_bot!==false||!m.chat.id||!m.from.id||!m.message_id||typeof m.text!=='string'||m.text.length>580)return false
 const date=Number(m.date)*(Number(m.date)<1e12?1000:1)
 if(!Number.isFinite(date)||Math.abs(t-date)>180000||s.seen.includes(m.message_id))return false
 const text=m.text.trim(),[head,...rest]=text.split(/\s+/),tail=rest.join(' '),cmd=head.replace(/^\//,'').toLowerCase()
 if(!s.peer){
  if(!s.pair||t>s.pair.expires||!['ghep','dangky'].includes(cmd)||date<s.pair.created-3000)return false
  if(tail!==s.pair.code){if(++s.pair.wrong>=5)s.pair=null;return true}
  s.peer=m.chat.id;s.uid=m.from.id;s.pair=null;s.since=t
  record(s,'Đã ghép Zalo riêng tư',t)
  notify(s,'Ghép nối thành công. '+help,t,true);return true
 }
 if(s.uid!==m.from.id||s.peer!==m.chat.id||date<s.since-3000)return false
 s.seen=[...s.seen.slice(-149),m.message_id]
 const action=({trangthai:'report',baocao:'report',maybay:'plane',tenlua:'rocket',tructhang:'heli',tiepvan:'supply',ngay:'day',dem:'night',viec:'task',nhan:'take',xong:'submit',duyet:'approve',tralai:'return'})[cmd]
 let result
 try{
  if(['bat','tat','nhac','huy'].includes(cmd)){
   const on=cmd==='bat',off=cmd==='huy',daily=cmd==='nhac'
   apply(s,'prefs',{alerts:off||cmd==='tat'?false:on||s.alerts,daily:off?false:daily||s.daily,hour:daily?Number(tail||18):s.hour},t)
   result='Báo hoàn thành '+(s.alerts?'bật':'tắt')+' · Báo cáo hằng ngày '+(s.daily?s.hour+'h Việt Nam':'tắt')+'.'
  }else if(cmd==='kho'){
   ready(s);result='Tồn khả dụng\n'+s.catalog.slice(0,18).map((name,i)=>name+' · '+stock(s,i).available).join('\n')
  }else if(cmd==='quy'){
   ready(s);result='Số dư nội bộ · '+balance(s).toLocaleString('vi-VN')+' ₫'
  }else if(cmd==='duan'){
   result=s.projects?.filter(p=>!p.closed).slice(0,10).map(p=>{
    const jobs=s.jobs.filter(j=>j.project===p.id)
    return p.title+' · '+jobs.filter(j=>j.closed).length+'/'+jobs.length
   }).join('\n')||'Chưa có dự án đang mở.'
  }else if(cmd==='lich'){
   result=s.posts?.filter(p=>!p.done).sort((a,b)=>a.due-b.due).slice(0,8).map(p=>new Date(p.due+VN).toISOString().slice(0,16).replace('T',' ')+' · '+p.channel+' · '+p.title).join('\n')||'Chưa có lịch đăng.'
  }else if(cmd==='tin'){
   result=apply(s,'message',{note:tail},t,'Zalo')
  }else if(cmd==='web'){
   s.link={code:oneTimeCode,expires:t+300000,wrong:0}
   result='Đăng nhập tại '+base+'/office với mã '+oneTimeCode+'. Mã dùng một lần trong 5 phút, không chia sẻ.'
  }else if(typeof action==='string'){
   const [title,team]=tail.split('|')
   const member=action==='task'&&team?.trim().startsWith('@')?team.trim().slice(1).toUpperCase():null
   result=apply(s,action,{id:rest[0],title,team,member,feedback:rest.slice(1).join(' '),result:rest.slice(1).join(' ')},t,'Zalo')
  }else if(['trogiup','help','start'].includes(cmd))result=help
  else return true
 }catch{result='Lệnh chưa hợp lệ hoặc không đúng bước. Kiểm tra /trangthai hoặc xem /trogiup.'}
 notify(s,result,t,true);return true
}


// Project templates share the same tasks, approvals and clocks as the bot.
export const templates=[
 ['Video giới thiệu','jet',['Lên ý tưởng và kịch bản','Chuẩn bị hình ảnh','Dựng video','Kiểm tra bản cuối']],
 ['Chiến dịch truyền thông','room',['Nghiên cứu đối tượng','Viết nội dung','Thiết kế hình ảnh','Lập lịch đăng','Đánh giá hiệu quả']],
 ['Ra mắt sản phẩm','build',['Khảo sát nhu cầu','Thiết kế sản phẩm','Chạy thử','Nghiệm thu nội bộ']],
 ['Vận hành sân bay','heli',['Kiểm tra sân đỗ','Điều phối nhân sự','Xác nhận bàn giao']],
 ['Khảo sát Selene','moon',['Xác định mục tiêu','Phân công khảo sát','Tổng hợp mẫu','Viết báo cáo']],
 ['Sự kiện công ty','hq',['Lập kế hoạch','Chuẩn bị địa điểm','Điều hành sự kiện','Tổng kết']],
 ['Báo cáo định kỳ','launch',['Tổng hợp số liệu','Đối soát','Nộp báo cáo']]
]
export function ready(s){
 initStock(s)
 s.projects??=[];s.posts??=[];s.messages??=[];s.serial??=0
 return s
}
export function safeURL(val){
 if(!val)return ''
 try{
  if(typeof val!=='string'||val.length>560)throw Error()
  const u=new URL(val)
  if(u.protocol!=='https:'||u.username||u.password||u.href.length>650)throw Error()
  return u.href
 }catch{throw Error('url')}
}
function deadline(d,t){
 const due=Number(d||0)
 if(due&&Number.isSafeInteger(due)&&due>t&&due-t<=366*86400000)return due
 if(!d)return 0
 throw Error('due')
}
function projectAction(s,op,d,t,source){
 ready(s)
 const title=txt(d.title),team=txt(d.team,42)||'Điều phối',note=txt(d.note,450)
 const project=s.projects.find(p=>p.id===Number(d.project))
 if(d.project&&Number(d.project)&&!project)throw Error('missing')
 if(op==='project'){
  const i=Number(d.template),type=Number.isInteger(i)&&templates[i]
  if(!type||!title)throw Error('title')
  const due=deadline(d.due,t)
  if(s.jobs.filter(j=>!j.closed).length+type[2].length>48)throw Error('full')
  if(s.projects.length>=80){
   const ix=s.projects.findLastIndex(p=>p.closed)
   if(ix<0)throw Error('full')
   s.projects.splice(ix,1)
  }
  const m=assignee(s,d.member)
  const p={id:++s.serial,title,team:m?memberName(m):team,member:m?.id||null,note,due,template:i,created:t,closed:0}
  s.projects.unshift(p)
  type[2].forEach((name,k)=>{
   make(s,'task',{title:name,team,member:p.member,project:p.id,step:k+1,due:due?t+Math.ceil((due-t)*(k+1)/type[2].length):0},t,source)
  })
  return 'Đã tạo dự án '+title+' · '+type[2].length+' công việc'
 }
 if(op==='accept'){
  if(!project||project.closed||s.jobs.some(j=>j.project===project.id&&!j.closed))throw Error('phase')
  project.closed=t
  return 'Đã nghiệm thu '+project.title
 }
 if(op==='post'){
  const due=deadline(d.due,t)
  if(!title||!due)throw Error('due')
  const channel=txt(d.channel,40)||'Website',url=safeURL(d.url)
  if(s.posts.length>=120){
   const ix=s.posts.findLastIndex(p=>p.done)
   if(ix<0)throw Error('full')
   s.posts.splice(ix,1)
  }
  s.posts.unshift({id:++s.serial,title,channel,due,url,project:project?.id||0,created:t,done:0})
  return 'Đã lên lịch '+channel+' · '+title
 }
 if(op==='posted'||op==='cancelPost'){
  const item=s.posts.find(v=>v.id===Number(d.id))
  if(!item||item.done)throw Error('phase')
  if(op==='posted')item.done=t
  else s.posts=s.posts.filter(v=>v!==item)
  return (op==='posted'?'Đã đánh dấu đăng · ':'Đã hủy lịch · ')+item.title
 }
 if(op==='message'){
  if(!note)throw Error('title')
  const channel=d.channel==='news'?'news':'chat'
  s.messages.unshift({id:++s.serial,created:t,channel,project:project?.id||0,note,source})
  s.messages.length=Math.min(160,s.messages.length)
  return (channel==='news'?'Bảng tin · ':'Trao đổi · ')+note.slice(0,120)
 }
}

// Business ledger for the simulation. Totals are derived from immutable entries.
export const initialCatalog=['Máy bay','Tên lửa mô phỏng','Trực thăng','Phụ tùng','Thiết bị']
export function initStock(s){
 s.catalog??=[...initialCatalog];s.moves??=[];s.handoffs??=[];s.ledger??=[]
 return s
}
export function stock(s,id){
 const kind=['plane','rocket','heli'][id]
 const produced=kind?s.counts[kind]+(s.cityMade?.[kind]||0):0
 const onHand=produced+s.moves.filter(m=>m.sku===id).reduce((n,v)=>n+v.delta,0)
 const reserved=s.handoffs.filter(h=>h.sku===id&&h.status==='open').reduce((n,h)=>n+h.qty,0)
 return {produced,onHand,reserved,available:onHand-reserved}
}
export const paid=(s,h)=>s.ledger.filter(e=>e.handoff===h.id&&!e.voided).reduce((v,e)=>v+e.value,0)
export const balance=s=>s.ledger.reduce((n,e)=>n+(e.voided?0:e.value),0)
function business(s,op,d,t){
 const sku=Number(d.sku),qty=Number(d.qty),amount=Number(d.amount||0),note=txt(d.note,220)
 const name=s.catalog[sku],recipient=txt(d.recipient,72)
 if(op==='sku'){
  const title=txt(d.title,54)
  if(!title||s.catalog.some(x=>x.toLowerCase()===title.toLowerCase()))throw Error('duplicate')
  if(s.catalog.length>=80)throw Error('capacity')
  s.catalog.push(title);return 'Đã thêm mặt hàng · '+title
 }
 if(['in','out','handoff'].includes(op)){
  if(!Number.isInteger(sku)||!name||!Number.isSafeInteger(qty)||qty<1||qty>100000)throw Error('quantity')
  if(op!=='in'&&stock(s,sku).available<qty)throw Error('stock')
 }
 if(!Number.isSafeInteger(amount)||amount<0||amount>1000000000000)throw Error('amount')
 if(op==='in'||op==='out'){
  if(!note)throw Error('title')
  if(s.moves.length>=1200)throw Error('capacity')
  s.moves.unshift({id:++s.serial,at:t,sku,delta:op==='in'?qty:-qty,note})
  return (op==='in'?'Nhập ':'Xuất ')+qty+' × '+name
 }
 if(op==='handoff'){
  if(!recipient)throw Error('recipient')
  if(s.handoffs.length>=500)throw Error('capacity')
  const h={id:++s.serial,created:t,recipient,note,sku,qty,amount,status:'open'}
  s.handoffs.unshift(h)
  return 'Đã giữ hàng cho phiếu BG'+h.id+' · '+qty+' × '+name
 }
 const h=s.handoffs.find(v=>v.id===Number(d.id))
 if(op==='deliver'||op==='dismiss'){
  if(!h||h.status!=='open')throw Error('phase')
  if(op==='deliver'){
   if(s.moves.length>=1200)throw Error('capacity')
   s.moves.unshift({id:++s.serial,at:t,sku:h.sku,delta:-h.qty,note:'Bàn giao BG'+h.id})
  }
  h.status=op==='deliver'?'done':'cancelled';h.closed=t
  return (op==='deliver'?'Đã bàn giao BG':'Đã hủy BG')+h.id+' · '+h.qty+' × '+s.catalog[h.sku]
 }
 if(op==='voidEntry'){
  const e=s.ledger.find(v=>v.id===Number(d.id))
  if(!e||e.voided)throw Error('phase')
  if(!note)throw Error('title')
  e.voided=t;e.reason=note
  return 'Đã hủy bút toán #'+e.id
 }
 if(!amount)throw Error('amount')
 if(op==='collect'){
  if(!h||h.status!=='done'||amount>h.amount-paid(s,h))throw Error('debt')
 }else if(!note)throw Error('title')
 if(s.ledger.length>=1200)throw Error('capacity')
 const v={id:++s.serial,at:t,value:op==='expense'?-amount:amount,note:note||'Thu theo phiếu BG'+h.id,handoff:op==='collect'?h.id:0}
 s.ledger.unshift(v)
 return (v.value>0?'Đã ghi thu ':'Đã ghi chi ')+amount.toLocaleString('vi-VN')+' ₫ · #'+v.id
}

// A simulation has its own lifecycle. It never accepts, submits or approves a person's work.
export function cityEvent(s,d,t){
 ready(s)
 const states={queued:0,active:1,done:3,stopped:3}
 if(typeof d.key!=='string'||!/^[a-f0-9-]{36}$/.test(d.key)||!Number.isSafeInteger(d.step)||d.step<1||!Object.hasOwn(states,d.state))throw Error('invalid')
 let j=s.jobs.find(j=>j.city?.key===d.key)
 const detail=txt(d.detail,240),title=txt(d.title,96)
 if(!j){
  if(!title||s.retiredCity?.includes(d.key))return ''
  const active=s.jobs.filter(j=>j.kind==='city'&&!j.closed)
  if(active.length>=48)throw Error('full')
  const type=['plane','rocket','heli','supply','moon','mission'].includes(d.type)?d.type:'mission'
  const staff=Number.isInteger(d.staff)&&d.staff>=0&&d.staff<96?d.staff:null
  j={id:++s.seq,kind:'city',source:'Aurora 3D',title,team:txt(d.team,42)||'Đội mô phỏng',created:t,start:0,end:0,due:0,closed:0,city:{key:d.key,step:0,type,staff}}
  s.jobs.unshift(j)
  trimJobs(s)
 }
 if(j.closed||d.step<=j.city.step||(j.city.state==='active'&&d.state==='queued'))return ''
 Object.assign(j.city,{state:d.state,step:d.step,updated:t,percent:Math.min(99,Math.max(0,Math.floor(+d.percent||0)))})
 j.phase=states[d.state]
 if(j.phase===1&&!j.start)j.start=t
 j.note=detail
 if(j.phase===3){
  j.closed=t;j.result=detail
  if(d.state==='done'){
   j.city.percent=100
   const k=j.city.type
   if(['plane','rocket','heli','supply'].includes(k)){
    s.cityMade??={}
    s.cityMade[k]=(s.cityMade[k]||0)+1
   }
  }
 }
 const msg='3D · #'+j.id+' · '+j.title+' · '+(detail||stages[j.phase])
 if(j.closed||d.step===1)record(s,msg,t)
 return msg
}
function trimJobs(s){
 if(s.jobs.length<=180)return
 const i=s.jobs.findLastIndex(j=>j.closed&&!s.projects?.some(p=>p.id===j.project&&!p.closed))
 if(i<0)return
 const [old]=s.jobs.splice(i,1)
 if(old.city)s.retiredCity=[...(s.retiredCity||[]).slice(-511),old.city.key]
}

export const demoKey='aurora.office.trial.3'
export function readTrial(){
 try{const d=JSON.parse(localStorage.getItem(demoKey));if(d?.world&&Array.isArray(d.jobs))return ready(d)}catch{}
 return null
}
export function storeTrial(d){
 try{const value=JSON.stringify(d);if(localStorage.getItem(demoKey)!==value)localStorage.setItem(demoKey,value)}catch{}
}
