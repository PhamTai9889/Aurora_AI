import {choose14,authorize14,start14,finish14,step14,wake14,view14,command14,zalo14,summary14} from './ultimate.mjs'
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
 const message={id:crypto.randomUUID(),text:text.slice(0,1800),at:now,n:0,peer:s.peer}
 s.out.push(message)
 return message
}
export function studioNotice(s,m,status,t){
 if(!m?.study)return
 const p=s.projects.find(p=>p.id===m.study&&p.auto)
 if(!p)return
 p.auto.zalo={status,at:t}
}
export function clearNotices(s,t){
 for(const m of s.out)studioNotice(s,m,'cancelled',t)
 s.out=[]
}
export function report(s,t){
 const count=v=>s.jobs.filter(j=>j.phase===v).length
 const lines=s.jobs.filter(j=>j.phase<3).slice(0,6).map(j=>'#'+j.id+' '+j.title+' · '+stages[j.phase])
 const c=Object.fromEntries(Object.entries(s.counts).map(([k,n])=>[k,n+(s.cityMade?.[k]||0)]))
 return ['AURORA · '+dateAt(t).split('-').reverse().join('/'),'Chờ nhận '+count(0)+' · Đang làm '+count(1)+' · Chờ duyệt '+count(2),
 'Xong hôm nay '+s.jobs.filter(j=>j.closed&&dateAt(j.closed)===dateAt(t)).length,
 'Đã bàn giao '+c.plane+' máy bay, '+c.rocket+' tên lửa, '+c.heli+' trực thăng · '+c.supply+' lượt tiếp vận.',...lines,...(s.duty?.on?[roundSummary(s,t)]:[])].join('\n')
}
const memberName=m=>m.id+' · '+m.name
function assignee(s,id){
 if(!id)return null
 const m=s.members?.find(a=>a.id===id&&a.enabled)
 if(!m)throw Error('account')
 return m
}
function make(s,kind,data,now,source){
 if(s.jobs.filter(j=>!j.robotLab&&j.kind!=='city'&&j.phase!==3).length>=48)throw Error('full')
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
   if(!project||project.auto)throw Error('missing')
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
 if(op==='ultimate'){
  const result=command14(s,d,now,notify)
  record(s,result,now)
  stepStudio(s,now)
  return result
 }
 if(op==='prototype'||op==='studio')return controlStudio(s,{...d,op},now)
 if(['labCreate','labEdit','labNeed','labCost','plan','purchase','issue'].includes(op)){
  const text=workshop(s,op,d,now,source);record(s,text,now);return text
 }
 if(['sku','in','out','handoff','deliver','dismiss','income','expense','collect','voidEntry'].includes(op)){
  const text=business(s,op,d,now);record(s,text,now);return text
 }
 if(['project','accept','post','posted','cancelPost','message'].includes(op)){
  const text=projectAction(s,op,d,now,source)
  if(op!=='message')record(s,text,now)
  return text
 }
 if(['autoJob','duty','shiftNote'].includes(op))return dutyAction(s,op,d,now,source)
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
  if(typeof d.cityAlerts==='boolean')s.cityAlerts=d.cityAlerts
  if(typeof d.shiftAlerts==='boolean')s.shiftAlerts=d.shiftAlerts
  if(!s.alerts&&!s.daily&&!s.cityAlerts&&!s.shiftAlerts)clearNotices(s,now)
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
  if(j.city){if(runStep(s,j,t))dirty=true;continue}
  if(j.end&&j.end<=t){
   j.closed=j.end;j.phase=3;s.counts[j.kind]++
   if(j.robotLab)j.note='Đã chuyển thành phẩm đến điểm nhận'
   j.result='Đã bàn giao tại '+kinds[j.kind][3]+'.'
   const msg='Đã bàn giao #'+j.id+' · '+j.title
   if(j.robotLab){
    const p=s.projects.find(x=>x.id===j.project)
    if(p?.auto)p.auto.delivery='Đã ghi nhận 1 '+kinds[j.kind][0].toLocaleLowerCase('vi')+' tại '+kinds[j.kind][3]+' · Lệnh #'+j.id+'.'
   }
   record(s,msg,j.end);if(!j.robotLab&&(s.cityAlerts??s.alerts))notify(s,msg+' · '+j.team+'\n'+j.result,t,true);dirty=true
  }else if(j.end&&j.start<=t&&j.phase===0){j.phase=1;if(j.robotLab)j.note='Đội 3D đang lắp ráp tại '+j.team;dirty=true}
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
 if(s.duty&&wakeDuty(s,t))dirty=true
 if(step14(s,t))dirty=true
 if(s.studio&&stepStudio(s,t))dirty=true
 if(s.daily&&s.nextDaily<=t){notify(s,report(s,t)+(s.u14?'\n'+summary14(s,t):''),t,true);s.nextDaily=nextHour(t,s.hour);dirty=true}
 return dirty
}
export function nextWake(s){
 const wake=[]
 const ultimate=wake14(s.u14);if(ultimate)wake.push(ultimate)
 const lab=studioWake(s);if(lab)wake.push(lab)
 if(s.duty?.on){
  if(s.duty.next)wake.push(s.duty.next)
  for(const r of Object.values(s.duty.rounds||{}))wake.push(r.next)
 }
 if(s.daily&&s.nextDaily)wake.push(s.nextDaily)
 for(const j of s.jobs)if(!j.closed){
  if(j.city){const at=scheduleStep(j);if(at)wake.push(at);continue}
  if(j.end)wake.push(j.phase===0?j.start:j.end)
  if(j.due&&!j.late)wake.push(j.due)
 }
 for(const p of s.posts||[])if(!p.done&&!p.reminded)wake.push(p.due)
 for(const m of s.out)wake.push(m.at)
 return wake.length?Math.min(...wake):0
}
export function view(s,now){
 ready(s)
 return {now,u14:view14(s,now),studio:s.studio,supplyPlan:s.supplyPlan,revision:s.revision||0,duty:s.duty,cityAlerts:(s.cityAlerts??s.alerts),shiftAlerts:!!s.shiftAlerts,cityMade:s.cityMade, catalog:s.catalog,moves:s.moves,handoffs:s.handoffs,ledger:s.ledger,projects:s.projects,posts:s.posts,messages:s.messages,world:s.world,jobs:[...s.jobs,...roundJobs(s,now)],feed:s.feed,counts:s.counts,light:s.light,lightAt:s.lightAt,alerts:s.alerts,daily:s.daily,hour:s.hour,bot:s.bot?.name||'',paired:!!s.peer,queued:s.out.length,sent:s.sent,failed:s.failed,lastError:s.lastError||'',connected:!!s.bot?.connected,code:s.pair?.expires>now?s.pair.code:null,expires:s.pair?.expires||0}
}
export const help='Aurora 14 · /ceo /dexuat /vatlieu /selene /camera 06 /nhansu\n/lo 3 may bay · /chapnhan P1 · /tuchoi P1\nAurora · /nghiencuu /thieu /chiphi\n/3d /ca /robot a1 /robot stock /robot jobs\n/trangthai /baocao /web\n/maybay /tenlua /tructhang /tiepvan\n/viec Tên việc | Người phụ trách\n/nhan 12 · /xong 12 Kết quả · /duyet 12 · /tralai 12\n/duan · /lich · /tin Nội dung · /kho · /quy\n/ngay /dem · /bat · /tat · /nhac 18 · /huy'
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
  const extra=zalo14(s,text,t,base,notify)
  if(extra){result=extra;if(s.u14&&s.studio)stepStudio(s,t)}
  else if(['thieu','chiphi','nghiencuu'].includes(cmd)){
   const {labs,parts,costs:c}=operations(s),cash=v=>v.toLocaleString('vi-VN')+' ₫'
   if(cmd==='thieu')result=parts.filter(v=>v.short).map(v=>v.name+' · thiếu '+v.short+' · '+(v.price?cash(v.estimate):'chưa báo giá')).join('\n')||'Đủ vật tư theo định mức đã khai báo.'
   if(cmd==='chiphi')result='Đã chi nhập kho '+cash(c.imports)+'\nPhát triển '+cash(c.development)+'\nCần nhập thêm '+cash(c.estimate)+' · '+c.unpriced+' mặt hàng chưa báo giá.'
   if(cmd==='nghiencuu')result=labs.map(p=>'DA'+p.id+' · '+p.title+' · '+p.percent+'% · '+p.next+' · '+p.materials.filter(n=>n.short).length+' loại còn thiếu').join('\n')||'Chưa có dự án nghiên cứu.'
  }else if(cmd==='3d'){
   result=[...roundJobs(s,t),...s.jobs.filter(j=>j.city||j.end)].slice(0,10).map(j=>'#'+j.id+' · '+j.title+' · '+(j.closed?j.result||'Hoàn tất':j.city?j.city.percent+'% · '+j.note:stages[j.phase])).join('\n')||'Chưa có lệnh mô phỏng.'
  }else if(cmd==='robot'){
   result=Object.hasOwn(routines,tail)?startRobot(s,tail,t,'Zalo'):'Chọn /robot a1, /robot jobs, /robot stock hoặc /robot shift.'
  }else if(cmd==='ca'){
   wakeDuty(s,t)
   result=s.duty.on?s.duty.current.name+' · '+s.duty.current.person+' · '+s.duty.current.robot+'\n'+s.duty.current.last:'Đang tạm dừng ca trực.'
  }else if(['bat','tat','nhac','huy'].includes(cmd)){
   const on=cmd==='bat',off=cmd==='huy',daily=cmd==='nhac'
   if(on||off||cmd==='tat')s.cityAlerts=on
   if(off||cmd==='tat')s.shiftAlerts=false
   apply(s,'prefs',{alerts:off||cmd==='tat'?false:on||s.alerts,daily:off?false:daily||s.daily,hour:daily?Number(tail||18):s.hour},t)
   result='Báo hoàn thành '+(s.alerts?'bật':'tắt')+' · Báo cáo hằng ngày '+(s.daily?s.hour+'h Việt Nam':'tắt')+'.'
  }else if(cmd==='kho'){
   ready(s);result='Tồn khả dụng\n'+s.catalog.slice(0,18).map((name,i)=>name+' · '+stock(s,i).available).join('\n')
  }else if(cmd==='quy'){
   ready(s);result='Số dư nội bộ · '+balance(s).toLocaleString('vi-VN')+' ₫'
  }else if(cmd==='duan'){
   const manual=s.projects?.filter(p=>!p.closed).slice(0,10).map(p=>{
    const jobs=s.jobs.filter(j=>j.project===p.id)
    return p.title+' · '+jobs.filter(j=>j.closed).length+'/'+jobs.length
   }).join('\n')
   result=[manual,s.studio?.last?'Gần nhất · DA'+s.studio.last.id+' · '+s.studio.last.report:'',roundSummary(s,t)].filter(Boolean).join('\n')||'Chưa có dự án đang mở.'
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
 ['Báo cáo định kỳ','launch',['Tổng hợp số liệu','Đối soát','Nộp báo cáo']],
 ['Nghiên cứu công nghệ','room',['Xác định câu hỏi và tiêu chí','Lập phương án thử nghiệm','Thử mô hình','Phân tích số liệu','Báo cáo kết quả']],
 ['Sinh thái trạm Selene','moon',['Xác định nhu cầu môi trường','Chuẩn bị mô hình trồng cây','Theo dõi chu kỳ sinh trưởng','Đánh giá và đề xuất']],
 ['Quan sát Trái Đất','jet',['Xác định khu vực khảo sát','Thu thập hình ảnh','Xử lý và kiểm tra dữ liệu','Bàn giao bản đồ']],
 ['Nghiên cứu và chế tạo','build',['Thu thập dữ liệu','So sánh lịch bàn giao','Chế tạo mẫu','Đối chiếu thành phẩm']]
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
 if(d.project&&Number(d.project)&&(!project||project.auto))throw Error('missing')
 if(op==='project'){
  const i=Number(d.template),type=Number.isInteger(i)&&templates[i]
  if(!type||!title)throw Error('title')
  const due=deadline(d.due,t)
  if(s.jobs.filter(j=>!j.robotLab&&!j.closed).length+type[2].length>48)throw Error('full')
  if(s.projects.filter(p=>!p.auto).length>=80){
   const ix=s.projects.findLastIndex(p=>p.closed&&!p.lab)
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
  if(project.lab?.needs.some(n=>n.issued<n.qty))throw Error('needs')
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
  if(e.purchase){
   const line=s.moves.find(m=>m.id===e.purchase)
   if(!line||stock(s,line.sku).available<line.delta)throw Error('stock')
   business(s,'out',{qty:line.delta,sku:line.sku,note:'Hoàn nhập · Hủy chi #'+e.id+' · '+note},t)
   s.moves[0].reversal=e.id
  }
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
  if(active.length>=224)throw Error('full')
  const type=['plane','rocket','heli','supply','moon','mission'].includes(d.type)?d.type:'mission'
  const staff=Number.isInteger(d.staff)&&d.staff>=0&&d.staff<96?d.staff:null
  j={id:++s.seq,kind:'city',phase:0,source:'Aurora 3D',title,team:txt(d.team,42)||'Đội mô phỏng',created:t,start:0,end:0,due:0,closed:0,city:{key:d.key,step:0,type,staff}}
  s.jobs.unshift(j)
  trimJobs(s)
 }
 if(j.closed||d.step<=j.city.step||(j.city.state==='active'&&d.state==='queued'))return ''
 const c=j.city
 c.step=d.step;c.updated=t
 if(!c.run)planRun(s,j,d,t)
 const r=c.run
 if(d.state==='done'||d.state==='stopped'){
  closeRun(s,j,t,d.state==='stopped',detail||resultFor(s,j,t))
  return j.result
 }
 if(d.summary&&!r.routine)r.summary=txt(d.summary,210)
 if(d.paused===true&&!r.paused)r.paused=t
 if(r.paused&&d.paused===false){
  const delta=t-r.paused
  r.start+=delta;r.end+=delta;delete r.paused
 }
 const pct=Math.min(99,Math.max(0,Math.floor(+d.percent||0)))
 if(pct>=(c.percent||0)||d.paused===true)j.note=r.paused?'Đã tạm dừng · '+detail:detail||j.note||'Đã nhận việc'
 c.percent=Math.max(c.percent||0,pct)
 if(!r.paused&&r.start<=t&&d.state==='active'&&!r.after.length){
  c.state='active';j.phase=1;j.start||=t
 }
 if(!c.state)c.state='queued'
 const msg='3D · #'+j.id+' · '+j.title+' · '+j.note
 if(d.step===1)record(s,msg,t)
 return msg
}
function trimJobs(s){
 if(s.jobs.filter(j=>!j.robotLab).length<=180)return
 const i=s.jobs.findLastIndex(j=>!j.robotLab&&j.closed&&!s.projects?.some(p=>p.id===j.project&&!p.closed))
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

// Server time is authoritative for simulations. Human assignments only change through dispatch.
const minute=60000,hour=60*minute
export const routines={
 a1:['Kiểm tra đội bay A1','Điều phối sân bay','R-01',['Xác nhận đội bay','Đối chiếu tồn kho','Kiểm tra bàn giao','Lập báo cáo']],
 jobs:['Rà soát tiến độ dự án','Điều phối dự án','R-02',['Tổng hợp công việc','So hạn chót','Kiểm tra mục chờ duyệt','Lập báo cáo']],
 stock:['Kiểm kê kho vật tư','Kho vận','R-03',['Đọc sổ kho','Đối chiếu phiếu giữ hàng','Tính số khả dụng','Lập báo cáo']],
 shift:['Kiểm tra bàn giao ca','Trực vận hành','R-04',['Kiểm tra nhân sự','Rà soát hoạt động 3D','Tổng hợp việc tồn','Bàn giao ca']]
}
// The four duty stations use staff IDs from the 3D directory.
export const operators={a1:[79,'Thành Công'],jobs:[72,'Minh Tâm'],stock:[78,'Ngọc Mai'],shift:[83,'Đức Long']}
const lineStages=['Nhận vật tư','Ghép thân','Lắp cụm chính','Lắp thiết bị','Hoàn thiện','Nghiệm thu','Rời xưởng','Vận chuyển','Hạ tại điểm nhận']
const lineTimes=[0,5,10,16,21,26,31,37,47,53]
const factory=k=>['plane','rocket'].includes(k)
const cleanList=a=>Array.isArray(a)?a.map(x=>txt(x,72)).filter(Boolean).slice(0,9):[]
function planRun(s,j,d,t){
 const c=j.city,k=c.type
 const routine=Object.hasOwn(routines,d.routine)?d.routine:''
 const labels=routine?routines[routine][3]:factory(k)?lineStages:cleanList(d.steps)
 const seconds=routine?40:factory(k)?53:k==='heli'?11:k==='supply'?42:Math.max(8,Math.min(600,Math.round(Number(d.seconds)|| (k==='moon'?18:60))))
 const group=factory(k)?k:routine?'robot-'+routine:c.staff!=null?'staff-'+c.staff:''
 const predecessor=group?s.jobs.filter(other=>other!==j&&!other.closed&&other.city?.run?.group===group).reduce((n,other)=>Math.max(n,other.city.run.end),0):0
 const start=Math.max(t-Math.round(seconds*10*Math.max(0,Math.min(99,+d.percent||0))),predecessor)
 const steps=labels.length?labels:['Nhận nhiệm vụ','Phân công nhân viên','Robot thực hiện','Kiểm tra','Bàn giao']
 c.run={group,routine,start,end:start+seconds*1000,steps,summary:txt(d.summary,210),stage:-1,
  after:Array.isArray(d.after)?d.after.filter(key=>typeof key==='string'&&/^[a-f0-9-]{36}$/.test(key)).slice(0,12):[]}
 if(start>t){j.phase=0;c.state='queued';j.note='Chờ lượt thực hiện'}
}
function facts(s,t){
 ready(s)
 const pending=s.jobs.filter(j=>j.kind==='task'&&!j.closed)
 return {open:pending.length,late:pending.filter(j=>j.due&&j.due<=t).length,review:pending.filter(j=>j.phase===2).length,
  running:s.jobs.filter(j=>j.city&&!j.closed).length,projects:s.projects.filter(p=>!p.closed).length,
  planes:stock(s,0).available,heli:stock(s,2).available,held:s.handoffs.filter(h=>h.status==='open').length}
}
export function routineResult(s,t,key){
 const f=facts(s,t)
 if(key==='a1')return 'Kho khả dụng · '+f.planes+' máy bay, '+f.heli+' trực thăng. '+f.held+' phiếu đang giữ hàng.'
 if(key==='jobs')return f.projects+' dự án mở · '+f.open+' việc còn lại · '+f.late+' quá hạn · '+f.review+' chờ duyệt.'
 if(key==='stock'){
  const skus=s.catalog.map((name,i)=>stock(s,i))
  const shortages=operations(s,{warehouse:true}).parts.filter(p=>p.short)
  return shortages.length+' loại cần nhập · '+skus.length+' mặt hàng · '+skus.reduce((n,row)=>n+row.onHand,0)+' tồn · '+skus.reduce((n,row)=>n+row.reserved,0)+' giữ chỗ · '+skus.filter(row=>row.available<=0).length+' hết hàng.'
 }
 return (s.members||[]).filter(m=>m.enabled).length+' tài khoản nhân viên đang bật · '+f.open+' việc tồn · '+f.running+' lệnh 3D · '+f.held+' phiếu cần bàn giao.'
}
function startRobot(s,key,t,source){
 if(!Object.hasOwn(routines,key))throw Error('invalid')
 const [title,team,robot]=routines[key]
 const [staff,person]=operators[key]
 const keyId=crypto.randomUUID()
 cityEvent(s,{key:keyId,step:1,type:'mission',routine:key,staff,state:'active',team:person+' · '+team+' · '+robot,title,detail:'Chuẩn bị dữ liệu'},t)
 const job=s.jobs.find(j=>j.city?.key===keyId)
 job.source=source+' · 24/7'
 return 'Đã nhận #'+job.id+' · '+title+' · '+robot
}
function resultFor(s,j,t){
 const c=j.city,r=c.run
 if(r.routine)return routineResult(s,t,r.routine)
 if(factory(c.type))return 'Đã hoàn tất lắp ráp và bàn giao tại '+(c.type==='plane'?'sân đỗ A1.':'bệ AU 07.')
 if(c.type==='heli')return 'Đã bàn giao trực thăng AU-H01 tại bãi H.'
 if(c.type==='supply')return 'Đã giao hàng và trở về sân bay.'
 return r.summary||('Đã thực hiện '+r.steps.length+' bước mô phỏng · '+r.steps.at(-1))
}
function closeRun(s,j,t,stopped,detail){
 const c=j.city
 if(j.closed)return
 c.updated=t;c.state=stopped?'stopped':'done'
 j.phase=3;j.closed=t;j.result=j.note=txt(detail,360)
 if(!stopped){
  c.percent=100
  if(Object.hasOwn(kinds,c.type)){
   s.cityMade??={}
   s.cityMade[c.type]=(s.cityMade[c.type]||0)+1
  }
 }
 const text='3D · #'+j.id+' · '+j.title+' · '+j.result
 record(s,text,t)
 if((s.cityAlerts??s.alerts))notify(s,'AURORA 3D · '+(stopped?'Đã dừng':'Hoàn tất')+' #'+j.id+'\n'+j.title+'\n'+j.team+'\n'+j.result,t,true)
}
function scheduleStep(j){
 const c=j.city,r=c?.run
 if(!r||j.closed||r.paused)return 0
 if(r.retryAt)return r.retryAt
 if(r.stage<0)return r.start
 if(factory(c.type))return r.start+1000*lineTimes[Math.min(lineTimes.length-1,r.stage+1)]
 return Math.min(r.end,r.start+Math.ceil((r.end-r.start)*(r.stage+1)/r.steps.length))
}
function runStep(s,j,t){
 const c=j.city
 if(!c.run)planRun(s,j,{percent:c.percent},t)
 const r=c.run
 if(r.paused||j.closed)return false
 const at=scheduleStep(j)
 if(at>t)return false
 const prior=r.group&&s.jobs.find(p=>p.id<j.id&&!p.closed&&p.city?.run?.group===r.group)
 if(prior){
  r.retryAt=Math.max(t+5000,prior.city.run.end)
  j.phase=0;c.state='queued';j.note='Chờ lượt thực hiện'
  return true
 }
 const blockers=r.after.map(key=>s.jobs.find(p=>p.city?.key===key))
 if(blockers.some(p=>p?.city.state==='stopped')){
  closeRun(s,j,t,true,'Bước trước đã dừng');return true
 }
 if(blockers.some(p=>!p?.closed)){
  if(t-j.created>86400000){closeRun(s,j,t,true,'Chưa có kết quả bước trước. Cần kiểm tra lại.');return true}
  r.retryAt=t+15000;j.note='Chờ bước trước hoàn thành';return true
 }
 if(r.retryAt){r.end=t+r.end-r.start;r.start=t;delete r.retryAt}
 if(t>=r.end){
  closeRun(s,j,r.end,false,resultFor(s,j,r.end));return true
 }
 const pct=(t-r.start)/(r.end-r.start)
 const stage=factory(c.type)?lineTimes.findLastIndex(n=>n*1000<=t-r.start):Math.floor(pct*r.steps.length)
 r.stage=Math.min(r.steps.length-1,Math.max(0,stage))
 if(!j.start)j.start=r.start
 c.updated=t;c.state='active';j.phase=1
 const before=c.percent||0
 c.percent=Math.max(before,Math.min(99,Math.floor(pct*100)))
 if(before<=Math.floor(pct*100)||!j.note)j.note=(r.stage+1)+'/'+r.steps.length+' · '+r.steps[r.stage]
 return true
}

// Continuous read-only checks. Schedule in the Durable Object, outside the
// manual job queue, so ticking a shift cannot approve work or create inventory.
const schedules=[
 ['a1','Đội bay & xưởng A1',60,['Kiểm tra đội bay','Đọc lệnh sản xuất','Đối chiếu bàn giao','Tổng hợp sân đỗ']],
 ['stock','Vật tư & dự toán',90,['Đọc sổ kho','Trừ hàng giữ chỗ','Tìm vật tư thiếu','Tính chi phí nhập']],
 ['jobs','Nghiên cứu & tiến độ',120,['Kiểm tra đề tài','Đối chiếu vật tư','Rà soát hạn chót','Xác định bước tiếp']],
 ['shift','Vận hành & bàn giao',150,['Kiểm tra nhân sự','Đọc hoạt động 3D','Tổng hợp việc tồn','Kiểm tra phiếu giao']]
]
function inspectRound(s,t,key){
 const f=facts(s,t)
 if(key==='a1'){
  const pending=s.jobs.filter(j=>!j.closed&&Object.hasOwn(kinds,j.city?.type||j.kind))
  const qty=s.counts.rocket+(s.cityMade?.rocket||0)
  return [f.planes+' máy bay và '+f.heli+' trực thăng khả dụng',pending.length+' lệnh đang mở',f.held+' phiếu giữ hàng',qty+' tên lửa mô phỏng đã bàn giao']
 }
 if(key==='stock'){
  const {parts,costs}=operations(s)
  const missing=parts.filter(p=>p.short)
  return [parts.length+' mặt hàng',parts.reduce((n,p)=>n+p.reserved,0)+' đơn vị đang giữ',
   missing.length?missing.length+' loại thiếu · '+missing[0].name+' × '+missing[0].short:'Không thiếu theo định mức hiện tại',
   'Dự toán '+costs.estimate.toLocaleString('vi-VN')+' ₫'+(costs.unpriced?' · '+costs.unpriced+' loại chưa có giá':'')]
 }
 if(key==='jobs'){
  const a=operations(s,{research:true}).labs.filter(p=>!p.closed)
  const missing=a.filter(p=>p.materials.some(m=>m.short)).length
  return [a.length+' đề tài trong '+f.projects+' dự án mở',missing+' đề tài thiếu vật tư',
   f.late+' việc trễ · '+f.review+' chờ duyệt',a.length?a[0].title+' · '+a[0].percent+'% · '+a[0].next:f.open+' công việc đang mở']
 }
 return [(s.members||[]).filter(m=>m.enabled).length+' tài khoản nhân viên hoạt động',f.running+' lệnh mô phỏng 3D',f.open+' việc cần xử lý',f.held+' phiếu chờ bàn giao']
}
function advanceRounds(s,t){
 const d=s.duty
 d.rounds??={}
 let changed=false
 for(const [key,,seconds,steps] of schedules){
  const step=seconds*1000
  let r=d.rounds[key]
  if(r&&r.next>t)continue
  // Sample once on a delayed wake. Never invent reports for time slots we missed.
  const data=inspectRound(s,t,key)
  const past=r?.past||[]
  if(r&&t>=r.end){
   past.unshift({at:t,text:data.join(' · ')})
   if(past.length>6)past.length=6
   r=null
  }
  if(!r)r=d.rounds[key]={start:t,end:t+step*steps.length,past}
  r.at=t;r.stage=Math.min(steps.length-1,Math.floor((t-r.start)/step))
  r.next=r.start+(r.stage+1)*step
  r.readings=data
  changed=true
 }
 return changed
}
// These projections are private to the owner. Stable display IDs let the same
// simulated operator show up in 3D, Kanban and the dashboard without new writes.
export function roundJobs(s,t){
 if(!s.duty?.on)return []
 return schedules.flatMap(([key,title,,steps],i)=>{
  const r=s.duty.rounds?.[key]
  if(!r)return []
  const [staff,person]=operators[key],robot=routines[key][2]
  const percent=Math.min(99,Math.max(0,Math.floor(100*(t-r.start)/(r.end-r.start))))
  return [{id:8000001+i,title,team:person+' · '+robot,kind:'city',phase:1,source:'Ca trực tự động',
   note:(r.stage+1)+'/4 · '+steps[r.stage],created:r.start,start:r.start,end:0,due:0,closed:0,
   city:{watch:key,type:'mission',staff,state:'active',percent,updated:r.at,run:{start:r.start,end:r.end,steps,stage:r.stage}}}]
 })
}
function roundSummary(s,t){
 return roundJobs(s,t).map(j=>j.title+' · '+j.city.percent+'% lượt kiểm tra · '+j.note).join('\n')
}


const interval=30*minute
const shiftSize=8*hour
const shiftStart=t=>Math.floor((t+VN-6*hour)/shiftSize)*shiftSize-VN+6*hour
function shiftName(t){return ({6:'Ca sáng',14:'Ca chiều',22:'Ca đêm'})[new Date(t+VN).getUTCHours()]}
export function wakeDuty(s,t){
 if(!s.duty)s.duty={on:true,history:[],notes:[],next:t}
 const d=s.duty
 if(!d.on)return false
 const advanced=advanceRounds(s,t)
 if(d.next>t)return advanced
 const start=shiftStart(t),slot=Math.floor((t-start)/interval)
 if(d.current&&start!==d.current.start){
  const prev=d.current
  d.history=[{...prev,end:prev.start+shiftSize},...d.history].slice(0,21)
  if(s.shiftAlerts&&prev.start+shiftSize>t-shiftSize)notify(s,'AURORA · '+prev.name+' · '+prev.done+' lượt trực\n'+[...new Map(prev.checks.slice().reverse().map(c=>[c.key,c.detail])).values()].join('\n'),t,true)
  d.current=null
 }
 d.current??={start,name:shiftName(start),done:0,checks:[]}
 const cur=d.current
 const k=Object.keys(routines)[slot%4],r=routines[k]
 const detail=routineResult(s,t,k)
 if(cur.checks[0]?.slot!==slot){
  cur.checks.unshift({at:t,slot,key:k,detail})
  cur.done++
 }
 cur.staff=operators[k][0];cur.person=operators[k][1];cur.task=r[0]
 cur.team=r[1];cur.robot=r[2];cur.last=detail;cur.at=t
 d.next=start+(slot+1)*interval
 return true
}
function dutyAction(s,op,d,t,source){
 if(op==='autoJob')return startRobot(s,d.routine,t,source)
 wakeDuty(s,t)
 if(op==='shiftNote'){
  const note=txt(d.note,420)
  if(!note)throw Error('text')
  s.duty.notes=[{at:t,note,detail:routineResult(s,t,'shift')},...s.duty.notes].slice(0,36)
  record(s,'Bàn giao ca · '+note,t)
  return 'Đã ghi sổ bàn giao ca.'
 }
 if(!s.duty.on&&d.on===true){
  for(const r of Object.values(s.duty.rounds||{})){
   const delta=Math.max(0,t-(s.duty.pausedAt||t))
   r.start+=delta;r.end+=delta;r.next+=delta
  }
  delete s.duty.pausedAt
 }
 if(s.duty.on&&d.on!==true)s.duty.pausedAt=t
 s.duty.on=d.on===true
 if(s.duty.on){s.duty.next=t;wakeDuty(s,t);if(s.studio)stepStudio(s,t)}
 return s.duty.on?'Đã bật ca trực tự động.':'Đã tạm dừng ca trực. Các nhiệm vụ đã giao vẫn chạy.'
}

// Workshop requisitions are separate from reservations for delivery.
// Allocate the same units only once, oldest open research project first.
const validQty=(v,max=100000)=>Number.isSafeInteger(v)&&v>=0&&v<=max
function numeric(v,max,error='quantity'){
 if(v==null||v===''||!validQty(+v,max))throw Error(error)
 return +v
}
const cashValue=v=>numeric(v,1e12,'amount')
const unitPrice=v=>numeric(v,1e9,'amount')
export function operations(s,rights={research:true,warehouse:true,costs:true}){
 ready(s)
 const canCost=!!rights.costs
 const rows=s.catalog.map((name,sku)=>{
  const item=s.supplyPlan?.[sku]||{},q=stock(s,sku)
  return {sku,name,...q,minimum:item.minimum||0,workshop:item.workshop||0,lab:0,free:Math.max(0,q.available-(item.workshop||0)),price:item.price||0}
 })
 const spent=project=>-s.ledger.reduce((sum,l)=>sum+(!l.voided&&l.rd===project?l.value:0),0)
 const labs=s.projects.filter(p=>p.lab).sort((a,b)=>a.id-b.id).map(p=>{
  const {goal,needs,budget,requirements}=p.lab
  const tasks=s.jobs.filter(j=>j.project===p.id).sort((a,b)=>a.id-b.id).map(j=>({id:j.id,title:j.title,phase:j.phase}))
  const done=tasks.filter(j=>j.phase===3).length
  const materials=needs.map(v=>{
   const r=rows[v.sku],open=p.closed?0:v.qty-v.issued
   const allocated=Math.min(open,r.free)
   r.free-=allocated;r.lab+=open
   return {...v,name:r.name,open,allocated,short:open-allocated,...(canCost?{price:r.price}:{} )}
  })
  const lab={id:p.id,...(p.auto?{automated:true}:{}),title:p.title,team:p.team,due:p.due,closed:p.closed,goal,requirements,materials,tasks,done,
   percent:p.closed?100:Math.floor(100*done/(tasks.length||1)),next:tasks.find(j=>j.phase!==3)?.title||(p.closed?'Đã nghiệm thu':'Chờ nghiệm thu')}
  if(canCost){
   const actual=spent(p.id)
   Object.assign(lab,{budget,actual,remaining:budget-actual,materialEstimate:materials.reduce((a,v)=>a+v.price*v.short,0),unpriced:materials.some(v=>v.short&&!v.price)})
  }
  return lab
 })
 for(const r of rows){
  r.required=r.minimum+r.workshop+r.lab
  r.short=Math.max(0,r.required-r.available)
  r.estimate=r.short*r.price
  if(!canCost){delete r.price;delete r.estimate}
  delete r.free
 }
 const data={}
 if(rights.research)data.labs=labs.reverse()
 if(rights.warehouse)data.parts=rows
 if(canCost){
  const entries=s.ledger.filter(x=>!x.voided&&(x.purchase||x.rd))
  data.costs={
   imports:-entries.reduce((n,x)=>n+(x.purchase?x.value:0),0),
   development:-entries.reduce((n,x)=>n+(x.rd?x.value:0),0),
   estimate:rows.reduce((n,r)=>n+r.estimate,0),
   unpriced:rows.filter(r=>r.short&&!r.price).length,
   budget:labs.reduce((n,p)=>n+p.budget,0),
   history:entries.slice(0,50).map(x=>({id:x.id,at:x.at,total:-x.value,kind:x.purchase?'Nhập kho':'Phát triển',note:x.note}))
  }
 }
 return data
}
function workshop(s,op,d,t,source){
 const id=Number(d.id),sku=Number(d.sku),p=s.projects.find(v=>v.id===id)
 const note=txt(d.note,260)
 const project=()=>{if(!p||p.auto||p.closed||!p.lab)throw Error('missing');return p.lab}
 function part(){
  if(!Number.isInteger(sku)||sku<0||!s.catalog[sku])throw Error('quantity')
  s.supplyPlan??={}
  return s.supplyPlan[sku]??={minimum:0,workshop:0,price:0}
 }
 if(op==='labCreate'||op==='labEdit'){
  const goal=txt(d.goal,320),requirements=txt(d.requirements,320),budget=cashValue(d.budget)
  if(!goal)throw Error('title')
  if(op==='labCreate'&&!id){
   const template=Number(d.template)
   if(!templates[template])throw Error('input')
   projectAction(s,'project',{title:d.title,team:d.team,due:d.due,template},t,source)
  }
  const x=op==='labCreate'&&!id?s.projects[0]:p
  if(!x||x.auto||x.closed||!!x.lab!==(op==='labEdit'))throw Error('missing')
  x.lab={goal,requirements,budget,needs:x.lab?.needs||[]}
  return 'Nghiên cứu · DA'+x.id+' · '+x.title
 }
 if(op==='labCost'){
  project()
  const msg=business(s,'expense',{note:'DA'+p.id+' · '+p.title+' · '+note,amount:cashValue(d.amount)},t)
  s.ledger[0].rd=p.id
  return 'Chi phát triển · '+msg
 }
 const item=part(),name=s.catalog[sku]
 if(op==='plan'){
  s.supplyPlan[sku]={minimum:numeric(d.minimum),workshop:numeric(d.workshop),price:unitPrice(d.price)}
  return 'Cập nhật nhu cầu xưởng · '+name
 }
 const qty=numeric(d.qty)
 if(op==='labNeed'){
  const lab=project(),v=lab.needs.find(n=>n.sku===sku)
  if(qty<(v?.issued||0))throw Error('quantity')
  if(v)v.qty=qty
  else if(qty)lab.needs.push({sku,qty,issued:0})
  lab.needs=lab.needs.filter(v=>v.qty)
  return 'DA'+id+' · Nhu cầu '+qty+' × '+name
 }
 if(!qty)throw Error('quantity')
 if(op==='purchase'){
  const price=unitPrice(d.price),amount=price*qty
  if(!amount||amount>1e12)throw Error('amount')
  if(s.moves.length>=1200||s.ledger.length>=1200)throw Error('capacity')
  const memo='Nhập '+qty+' × '+name+(note?' · '+note:'')
  business(s,'in',{qty,sku,note:memo},t)
  business(s,'expense',{amount,note:memo},t)
  s.moves[0].ledger=s.ledger[0].id;s.moves[0].price=price
  s.ledger[0].purchase=s.moves[0].id;item.price=price
  return memo+' · '+amount.toLocaleString('vi-VN')+' ₫'
 }
 if(op==='issue'){
  const v=id?project().needs.find(n=>n.sku===sku):null
  const a=operations(s)
  const cap=id?a.labs.find(l=>l.id===id).materials.find(n=>n.sku===sku)?.allocated||0:item.workshop
  if(!Number.isInteger(id)||qty>cap)throw Error('quantity')
  const memo='Cấp cho '+(id?'DA'+id:'xưởng')+' · '+name
  business(s,'out',{qty,sku,note:memo},t)
  if(id)v.issued+=qty
  else item.workshop-=qty
  return memo+' × '+qty
 }
 throw Error('input')
}


// Autonomous research uses only the virtual company's data. Each cycle owns
// four jobs. Only the factory job can credit inventory, via tick() above.
const prototypeKinds=['plane','rocket','heli']
const autoPlans={
 plane:['Nhịp bàn giao máy bay về A1','So sánh thời gian nhận máy bay tại sân A1 khi có một hoặc hai vị trí bàn giao.',0],
 rocket:['Điều phối bệ AU 07','So sánh lịch nhận mô hình vệ tinh tại AU 07. Mọi thao tác phóng do người chơi xác nhận.',1],
 heli:['Tiếp nhận trực thăng ở bãi H','So sánh thời gian chờ giao trực thăng trong hai phương án tiếp nhận tại bãi H.',2]
}
const makerTeams=['Minh Tâm · R-02','Ngọc Mai · R-03','Thành Công · R-01','Đức Long · R-04']
const makerStaff=[72,78,79,83]
const labIntervals=[15,60,240,480,1440]
export function openStudio(s,t){
 if(s.studio)return
 ready(s)
 s.studio={on:true,minutes:480,choice:'rotate',next:t,serial:0,completed:0,project:0}
 stepStudio(s,t)
}
function controlStudio(s,d,t){
 if(!s.studio)throw Error('auth')
 const a=s.studio
 if(d.op==='prototype'){
  if(a.project||!prototypeKinds.includes(d.kind))throw Error('busy')
  if(!authorize14(s,d.kind,t,notify))return s.u14.block
  beginPrototype(s,t,d.kind)
  return 'Đã bắt đầu DA'+a.project
 }
 if(!labIntervals.includes(d.minutes)||!['rotate',...prototypeKinds].includes(d.choice)||typeof d.on!=='boolean')throw Error('input')
 const enabled=!a.on&&d.on
 const reschedule=d.minutes!==a.minutes
 a.minutes=d.minutes;a.choice=d.choice;a.on=d.on
 if(!a.project&&enabled)a.next=t
 else if(reschedule)a.next=t+a.minutes*minute
 stepStudio(s,t)
 record(s,a.on?'Đã bật nghiên cứu và sản xuất tự động':'Đã dừng tạo đề tài mới',t)
 return 'Đã lưu lịch nghiên cứu'
}
function beginPrototype(s,t,kind){
 ready(s)
 const a=s.studio
 const [title,goal,sku]=autoPlans[kind],type=kinds[kind]
 // Keep the latest nine automated studies. No human project or posting is removed.
 const old=s.projects.filter(p=>p.auto&&p.closed).slice(8)
 const expired=new Set(old.map(p=>p.id))
 if(expired.size){
  s.projects=s.projects.filter(p=>!expired.has(p.id))
  s.jobs=s.jobs.filter(j=>!j.robotLab||!expired.has(j.project))
 }
 const sample=stock(s,sku)
 const queue=s.jobs.filter(j=>!j.closed&&(j.team===type[1]&&j.end||j.city?.type===kind&&j.city?.run?.end))
 const line=Math.max(t+45000,...queue.map(j=>j.end||j.city.run.end))
 const finish=line+type[2]*1000
 const seq=++a.serial
 const p={id:++s.serial,title:title+' · '+String(seq).padStart(3,'0'),template:10,team:'Đội mô phỏng · Aurora 13',
  created:t,due:0,closed:0,note:goal,
  lab:{goal,requirements:'Dữ liệu kho, hàng chờ tại '+type[1]+' và một mẫu 3D. Dùng tài nguyên mô phỏng, không ghi chi.',needs:[],budget:0},
  auto:{kind,sku,seq,sample,queued:queue.length,line,finish}}
 if(s.u14){p.team='Đội mô phỏng · Aurora 14';p.lab.requirements='Kho mô phỏng, nhân viên, robot và hai lịch bàn giao.'}
 a.project=p.id;a.next=t+a.minutes*minute
 s.projects.unshift(p)
 start14(s,p,t,notify)
 const times=[t,t+20000,t+45000,finish,finish+12000]
 const names=['Lấy mẫu dữ liệu tại '+type[1],'So sánh hai lịch bàn giao',type[0]+' · '+type[3],'Đối chiếu thành phẩm và lập báo cáo']
 for(let i=0;i<4;i++){
  const production=i===2
  const j={id:++s.seq,kind:production?kind:'experiment',robotLab:true,operator:makerStaff[i],project:p.id,step:i+1,
   title:names[i],team:production?type[1]:makerTeams[i],technician:makerTeams[i],source:s.u14?'Aurora 14 · Tự động':'Aurora 13 · Tự động',
   phase:i?0:1,created:t,start:production?line:times[i],until:times[i+1],end:production?finish:0,due:0,closed:0,
   note:i?'Chờ bước trước':'Đọc tồn kho và lịch giao 3D'}
  if(production)p.auto.order=j.id
  s.jobs.unshift(j)
 }
 record(s,'DA'+p.id+' · Tự tạo đề tài · '+p.title,t)
}
function stepStudio(s,t){
 const a=s.studio
 if(!a)return false
 let changed=false
 if(a.project){
  const p=s.projects.find(x=>x.id===a.project&&x.auto)
  if(!p)return false
  const info=p.auto,kind=info.kind,type=kinds[kind]
  const jobs=s.jobs.filter(j=>j.project===p.id&&j.robotLab).sort((a,b)=>a.step-b.step)
  const final=jobs[3]
  for(const j of jobs){
   if(j.closed||j.end||j.start>t)continue
   if(jobs[j.step-2]&&!jobs[j.step-2].closed)break
   if(!j.phase){j.phase=1;j.note=j.title;changed=true}
   if(j.until>t)break
   if(j.step===1){
    j.result='Khả dụng '+info.sample.available+' · Đã giữ '+info.sample.reserved+' · '+info.queued+' lệnh trước mẫu này.'
   }else if(j.step===2){
    // A small discrete-event simulation of virtual arrivals. The experiment
    // compares two staffing layouts, never overrides the actual factory queue.
    const count=Math.min(12,3+info.queued+info.sample.reserved)
    const trial=slots=>{
     const free=Array(slots).fill(0)
     let wait=0
     for(let i=0;i<count;i++){
      const arrival=i*Math.max(1,Math.ceil(type[2]/2))
      const k=free.indexOf(Math.min(...free)),start=Math.max(arrival,free[k])
      wait+=start-arrival;free[k]=start+type[2]
     }
     return Math.round(wait/count)
    }
    const one=trial(1),two=trial(2)
    info.trial={count,one,two}
    j.result=count+' lượt giả lập · Chờ trung bình '+one+' giây với 1 vị trí, '+two+' giây với 2 vị trí.'
   }else{
    if(!jobs[2]?.closed||!info.delivery||!info.trial)break
    j.result=info.delivery+' '+jobs[1].result
   }
   j.closed=j.until;j.phase=3;j.note=j.result;changed=true
   record(s,'DA'+p.id+' · '+j.team+' · '+j.result,j.until)
  }
  if(final?.closed){
   final.result+=finish14(s,p,final.closed)
   final.note=final.result
   p.closed=final.closed;p.auto.report=final.result;a.project=0;a.completed++
   a.last={id:p.id,title:p.title,at:p.closed,report:final.result}
   if(!(s.cityAlerts??s.alerts))info.zalo={status:'off',at:t}
   else if(!s.bot||!s.peer)info.zalo={status:'unpaired',at:t}
   else{
    const m=notify(s,(s.u14?'AURORA 14':'AURORA 13')+' · Hoàn tất DA'+p.id+'\n'+p.title+'\n'+final.result+'\n/duan · /nghiencuu · /kho',t,true)
    if(m){m.study=p.id;studioNotice(s,m,'queued',t)}
    else info.zalo={status:'full',at:t}
   }
   if(s.u14?.queue?.length)a.next=t+5000
   else if(a.next<=t)a.next=t+a.minutes*minute
   changed=true
  }
 }
 if(!a.project&&a.on&&a.next<=t&&s.duty?.on){
  const kind=choose14(s,a.choice==='rotate'?prototypeKinds[a.serial%3]:a.choice)
  if(!authorize14(s,kind,t,notify))return true
  beginPrototype(s,t,kind)
  changed=true
 }
 return changed
}
function studioWake(s){
 const a=s.studio
 if(!a)return 0
 if(!a.project)return a.on&&s.duty?.on?a.next:0
 const open=s.jobs.filter(j=>j.project===a.project&&!j.closed).sort((a,b)=>a.step-b.step)[0]
 if(!open||open.end)return 0
 return open.phase?open.until:open.start
}
