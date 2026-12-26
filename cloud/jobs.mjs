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
export function fresh(){return {ver:1,seq:0,jobs:[],feed:[],out:[],seen:[],keys:[],daily:false,alerts:false,hour:18,counts:{plane:0,rocket:0,heli:0,supply:0},light:null,lightAt:0,world:crypto.randomUUID(),sent:0,failed:0}}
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
 const c=s.counts
 return ['AURORA · '+dateAt(t).split('-').reverse().join('/'),'Chờ nhận '+count(0)+' · Đang làm '+count(1)+' · Chờ duyệt '+count(2),
 'Xong hôm nay '+s.jobs.filter(j=>j.closed&&dateAt(j.closed)===dateAt(t)).length,
 'Đã bàn giao '+c.plane+' máy bay, '+c.rocket+' tên lửa, '+c.heli+' trực thăng · '+c.supply+' lượt tiếp vận.',...lines].join('\n')
}
function make(s,kind,data,now,source){
 if(s.jobs.filter(j=>j.phase!==3).length>=48)throw Error('full')
 const auto=Object.hasOwn(kinds,kind),type=auto?kinds[kind]:null
 const title=auto?type[0]+' · '+type[3]:txt(data.title)
 if(!title)throw Error('title')
 const due=Number(data.due)||0
 if(!auto&&due&&(!Number.isSafeInteger(due)||due<=now||due-now>366*86400000))throw Error('due')
 const start=auto?Math.max(now,...s.jobs.filter(j=>j.phase<3&&j.team===type[1]).map(j=>j.end||0)):0
 const job={id:++s.seq,kind:auto?kind:'task',title,team:auto?type[1]:txt(data.team,42)||'Điều phối',note:auto?'':txt(data.note,450),created:now,phase:auto&&start===now?1:0,source,start,end:auto?start+type[2]*1000:0,due:auto?0:due,closed:0}
 s.jobs.unshift(job)
 if(s.jobs.length>180){const i=s.jobs.findLastIndex(j=>j.closed);if(i>=0)s.jobs.splice(i,1)}
 record(s,'#'+job.id+' · '+job.title+' · '+job.team,now)
 return 'Đã nhận #'+job.id+' · '+job.title+' · '+job.team+(auto?' · khoảng '+Math.ceil((job.end-now)/1000)+' giây.':'')
}
export function apply(s,op,d,now,source='Web'){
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
 const allowed=[['take'],['submit'],['approve','return']]
 if(!allowed[job.phase]?.includes(op))throw Error('phase')
 if(op==='submit')job.result=txt(d.result,440)||'Đã hoàn thành và gửi duyệt.'
 if(op==='take')job.start=now
 if(op==='return')job.result=''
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
 for(const m of s.out)wake.push(m.at)
 return wake.length?Math.min(...wake):0
}
export function view(s,now){
 return {now,world:s.world,jobs:s.jobs,feed:s.feed,counts:s.counts,light:s.light,lightAt:s.lightAt,alerts:s.alerts,daily:s.daily,hour:s.hour,bot:s.bot?.name||'',paired:!!s.peer,queued:s.out.length,sent:s.sent,failed:s.failed,lastError:s.lastError||'',connected:!!s.bot?.connected,code:s.pair?.expires>now?s.pair.code:null,expires:s.pair?.expires||0}
}
export const help='Aurora · /trangthai /baocao /web\n/maybay /tenlua /tructhang /tiepvan\n/viec Tên việc | Người phụ trách\n/nhan 12 · /xong 12 Kết quả · /duyet 12 · /tralai 12\n/ngay /dem · /bat · /tat · /nhac 18 · /huy'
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
  }else if(cmd==='web'){
   s.link={code:oneTimeCode,expires:t+300000,wrong:0}
   result='Đăng nhập tại '+base+'/office với mã '+oneTimeCode+'. Mã dùng một lần trong 5 phút, không chia sẻ.'
  }else if(typeof action==='string'){
   const [title,team]=tail.split('|')
   result=apply(s,action,{id:rest[0],title,team,result:rest.slice(1).join(' ')},t,'Zalo')
  }else if(['trogiup','help','start'].includes(cmd))result=help
  else return true
 }catch{result='Lệnh chưa hợp lệ hoặc không đúng bước. Kiểm tra /trangthai hoặc xem /trogiup.'}
 notify(s,result,t,true);return true
}
