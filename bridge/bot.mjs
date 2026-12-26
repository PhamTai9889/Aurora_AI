// One local operator, one private Zalo conversation. Volatile state only.
import {randomInt,randomUUID} from 'node:crypto'
const verbs={'trangthai':'status','bao cao':'status','trang thai':'status','status':'status','maybay':'plane','may bay':'plane','san xuat may bay':'plane','tenlua':'rocket','ten lua':'rocket','san xuat ten lua':'rocket','ngay':'day','dem':'night','trogiup':'help','help':'help'}
const events={plane:'Máy bay đã tới sân đỗ A1.',rocket:'Tên lửa đã tới AU 07.',orbit:'Vệ tinh đã vào quỹ đạo.',heli:'Trực thăng đã giao hàng và về sân bay.',landing:'Máy bay đã hạ cánh tại A1.',moon:'Đã tới trạm Selene.',earth:'Phi hành đoàn đã về Trái Đất.',colony:'Đã hoàn thành một công trình tại Selene.'}
const clean=t=>t.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d').trim().replace(/^\//,'').replace(/\s+/g,' ')
const menu='Aurora 3D · /trangthai · /ngay · /dem · /maybay · /tenlua. Lệnh sản xuất cần xác nhận trong Aurora.'
export async function callBot(token,method,data,signal){
 const res=await fetch('https://bot-api.zaloplatforms.com/bot'+token+'/'+method,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.any([signal,AbortSignal.timeout(method==='getUpdates'?29000:13000)]),redirect:'error'})
 if(!res.ok)throw Error('api')
 return res.json()
}
export class Bot{
 constructor(api=callBot){this.api=api;this.stop()}
 stop(){
  this.abort?.abort();clearTimeout(this.timer);clearTimeout(this.expire)
  Object.assign(this,{token:'',name:'',chat:'',sender:'',code:'',since:0,pairBy:0,stage:'off',alerts:false,queue:[],seen:new Set(),last:0,lastPing:0,owner:'',pending:null,count:0,issue:'',abort:new AbortController()})
 }
 view(){
  return {stage:this.stage,name:this.name,code:this.stage==='pair'?this.code:'',pairBy:this.pairBy,alerts:this.alerts,issue:this.issue,count:this.count}
 }
 async start(value,auto=true){
  if(this.stage!=='off')throw Error('busy')
  const token=(process.env.ZALO_BOT_TOKEN||value||'').trim()
  if(!/^[a-zA-Z0-9_.:~-]{16,400}$/.test(token))throw Error('format')
  this.stop();this.stage='checking'
  const signal=this.abort.signal
  try{
   const me=await this.api(token,'getMe',{},signal)
   if(!me?.ok||!me.result?.id)throw Error('token')
   const wh=await this.api(token,'getWebhookInfo',{},signal)
   if(!wh?.ok)throw Error('api')
   if(wh.result?.url)throw Error('webhook')
   if(signal.aborted)throw Error('expired')
   this.name=String(me.result.account_name||'Zalo Bot').slice(0,60)
   this.token=token;this.stage='pair';this.since=Date.now()
   this.pairBy=this.since+180000;this.code=String(randomInt(10000000,100000000))
   this.expire=setTimeout(()=>{if(this.stage==='pair')this.stop()},180000);this.expire.unref()
   if(auto)this.poll()
   return this.view()
  }catch(e){
   if(!signal.aborted)this.stop()
   throw Error(['token','webhook'].includes(e.message)?e.message:'api')
  }
 }
 async poll(){
  const signal=this.abort.signal
  if(!this.token)return
  let delay=550
  try{
   const r=await this.api(this.token,'getUpdates',{timeout:'20'},signal)
   if(signal.aborted)return
   if(r?.ok){if(this.issue==='Mất kết nối với Zalo. Đang thử lại…')this.issue='';this.receive(r.result)}
   else delay=3200
  }catch{
   if(!signal.aborted)this.issue='Mất kết nối với Zalo. Đang thử lại…'
   delay=5500
  }
  if(!signal.aborted)this.timer=setTimeout(()=>this.poll(),delay)
 }
 receive(event){
  const msg=event?.message,now=Date.now()
  if(event?.event_name!=='message.text.received'||msg?.chat?.chat_type!=='PRIVATE'||msg.from?.is_bot!==false||!msg.from.id||!msg.chat.id||!msg.message_id||typeof msg.text!=='string'||msg.text.length>90)return
  let at=Number(msg.date);if(at<1e12)at*=1000
  if(!Number.isFinite(at)||at<this.since-3000||at>now+30000||now-at>90000||this.seen.has(msg.message_id))return
  this.seen.add(msg.message_id);if(this.seen.size>500)this.seen.delete(this.seen.values().next().value)
  const cmd=clean(msg.text)
  if(this.stage==='pair'){
   if(now<=this.pairBy&&cmd==='ghep '+this.code){this.stage='on';this.chat=msg.chat.id;this.sender=msg.from.id;this.code='';this.since=now;clearTimeout(this.expire)}
   return
  }
  if(this.stage!=='on'||this.sender!==msg.from.id||this.chat!==msg.chat.id||now-this.last<1400)return
  const op=Object.hasOwn(verbs,cmd)&&verbs[cmd]
  if(!op)return
  this.last=now
  if(op==='help'){this.send(menu);return}
  this.queue=this.queue.filter(q=>q.end>now)
  if(this.queue.length<4)this.queue.push({id:randomUUID(),op,end:now+60000})
 }
 take(client){
  const now=Date.now()
  if(this.stage!=='on'||this.owner&&client!==this.owner&&now-this.lastPing<10000)return null
  this.owner=client;this.lastPing=now
  this.queue=this.queue.filter(q=>q.end>now)
  if(this.pending?.end>now)return null
  this.pending=this.queue.shift()
  return this.pending||null
 }
 async send(text){
  if(!this.chat||this.stage!=='on')throw Error('off')
  const signal=this.abort.signal
  try{
   const result=await this.api(this.token,'sendMessage',{chat_id:this.chat,text},signal)
   if(!signal.aborted){if(!result?.ok)throw Error();this.count++;this.issue='';return true}
  }catch{if(!signal.aborted)this.issue='Gửi chưa thành công. Kiểm tra mạng, quyền và hạn mức của bot.'}
  return false
 }
 async action(body){
  const {op,client}=body
  if(op==='start')return this.start(body.token)
  if(op==='stop')this.stop()
  if(op==='test')return {ok:await this.send('Aurora 3D · Đã ghép nối. Nhắn /trogiup để xem các lệnh.')}
  if(op==='options'&&this.stage==='on')this.alerts=body.alerts===true
  if(op==='verify')return {valid:!!this.pending&&this.pending.end>Date.now()&&this.pending.id===body.id&&client===this.owner&&this.stage==='on'}
  if(op==='next')return {...this.view(),command:this.take(client)}
  if(op==='ack'&&this.pending&&this.pending.id===body.id&&this.owner===client){
   const q=this.pending;this.pending=null
   if(q.end<Date.now())return this.view()
   const v=body.data||{},num=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e9?x:0
   if(q.op==='status')await this.send(['Aurora 3D','Máy bay đã giao · '+num(v.planes),'Vệ tinh · '+num(v.orbit),'Lượt tiếp vận · '+num(v.supply),'Selene · '+num(v.bases)+'/3 công trình','Huy hiệu · '+num(v.badges)+'/9'].join('\n'))
   else await this.send(body.ok===true?({plane:'Đã nhận đơn máy bay.',rocket:'Đã nhận đơn tên lửa.',day:'Đã chuyển sang ban ngày.',night:'Đã bật cảnh đêm.'})[q.op]:'Lệnh không được thực hiện. Hãy kiểm tra Aurora.')
  }
  if(op==='event'&&this.alerts&&this.stage==='on'&&client===this.owner&&Object.hasOwn(events,body.kind))await this.send('Aurora 3D · '+events[body.kind])
  return this.view()
 }
}

