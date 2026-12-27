import {fresh,apply,tick,receive,record,nextWake,view,notify} from './jobs.mjs'
const enc=new TextEncoder()
const hex=a=>Array.from(a,v=>v.toString(16).padStart(2,'0')).join('')
const unhex=s=>Uint8Array.from(s.match(/.{2}/g)||[],x=>parseInt(x,16))
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const pin=()=>String(10000000+crypto.getRandomValues(new Uint32Array(1))[0]%90000000)
const hash=async x=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(x))))
const lifetime=30*86400000
const cookie=v=>'__Host-office='+v+'; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age='+(v?2592000:0)
const json=(obj={},status=200,c=null)=>Response.json(obj,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...(c!=null?{'Set-Cookie':cookie(c)}:{})}})
async function seal(master,data,decode=false){
 const key=await crypto.subtle.importKey('raw',unhex(master),'AES-GCM',false,['encrypt','decrypt'])
 const iv=decode?unhex(data.iv):crypto.getRandomValues(new Uint8Array(12))
 const opt={name:'AES-GCM',iv}
 if(decode)return new TextDecoder().decode(await crypto.subtle.decrypt(opt,key,unhex(data.value)))
 return {iv:hex(iv),value:hex(new Uint8Array(await crypto.subtle.encrypt(opt,key,enc.encode(data))))}
}
async function botCall(token,method,data={}){
 try{
  const res=await fetch('https://bot-api.zaloplatforms.com/bot'+token+'/'+method,{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(11500)})
  const r=await res.json()
  if(res.ok&&r.ok)return r.result||{}
  throw Error('reject')
 }catch(e){throw Error(e.message==='reject'?'rejected':'network')}
}
async function payload(req){
 const reader=req.body?.getReader(),buf=new Uint8Array(8192)
 let n=0
 while(reader){
  const {value,done}=await reader.read()
  if(done)break
  if(n+value.length>buf.length){reader.cancel().catch(()=>{});throw Error('size')}
  buf.set(value,n);n+=value.length
 }
 const v=JSON.parse(new TextDecoder().decode(buf.subarray(0,n))||'{}')
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('input')
 return v
}
const errors=['size','input','token','busy','existing','pending','rejected','network','time','phase','title','full','job','due','unverified','notpaired','url','missing','stock','quantity','recipient','amount','debt','duplicate','capacity']
export class AuroraOffice{
 constructor(ctx,env){this.ctx=ctx;this.db=ctx.storage;this.env=env}
 async read(){return await this.db.get('office')||fresh()}
 async write(fn){
  const outcome=await this.ctx.blockConcurrencyWhile(async()=>{
   const s=await this.read(),t=Date.now()
   tick(s,t)
   let result
   try{result=fn(s,t)}catch(error){return {error}}
   await this.db.put('office',s)
   const at=nextWake(s)
   if(at)await this.db.setAlarm(Math.max(at,t+80))
   else if(await this.db.getAlarm()!==null)await this.db.deleteAlarm()
   return {result}
  })
  if(outcome.error)throw outcome.error
  return outcome.result
 }
 async alarm(){
  const info=await this.write((s,t)=>{
   const m=s.out.find(v=>v.at<=t)
   if(!m||!s.peer||!s.bot)return null
   m.at=t+60000
   return {m,secret:s.bot.token}
  })
  if(!info)return
  const {m,secret}=info
  let ok=false
  try{
   const key=await seal(this.env.AURORA_MASTER,secret,true)
   await botCall(key,'sendMessage',{chat_id:m.peer,text:m.text});ok=true
  }catch{}
  await this.write((s,t)=>{
   const queued=s.out.find(q=>q.id===m.id)
   if(!queued)return
   if(!ok&&++queued.n<4){queued.at=t+[0,6000,30000,120000][queued.n];s.lastError='Zalo chưa nhận tin. Máy chủ sẽ thử lại.';return}
   s.out=s.out.filter(q=>q.id!==m.id)
   if(ok){s.sent++;s.lastError=''}else{s.failed++;s.lastError='Một tin gửi thất bại. Kiểm tra token và hạn mức Zalo.'}
  })
 }
 async configure(token,base,stage){
  if(!/^[\w.:~-]{16,400}$/.test(token))throw Error('token')
  const me=await botCall(token,'getMe')
  if(!me.id)throw Error('token')
  const url=base+'/api/webhook',prev=await botCall(token,'getWebhookInfo')
  if(prev.url&&prev.url!==url)throw Error('existing')
  const hook=random(),wh=await hash(hook),crypt=await seal(this.env.AURORA_MASTER,token)
  const bot={id:String(me.id),name:String(me.account_name||'Zalo Bot').slice(0,65),token:crypt,wh,connected:false}
  await this.write((s,t)=>{
   if(s.bot&&(s.bot.id!==bot.id||s.bot.connected))throw Error('busy')
   if(s.busy>t)throw Error('pending')
   s.busy=t+35000;s.bot=bot;s.pair=null
  })
  try{
   const r=await botCall(token,'setWebhook',{url,secret_token:hook})
   if(r.verification?.ok===false)throw Error('unverified')
   const now=await botCall(token,'getWebhookInfo')
   if(now.url!==url)throw Error('unverified')
   return await this.write((s,t)=>{
    if(s.bot?.wh!==wh)throw Error('busy')
    s.busy=0;s.bot.connected=true
    s.pair={code:pin(),created:t,expires:t+180000,wrong:0}
    s.alerts=stage.alerts===true;s.daily=stage.daily===true
    apply(s,'prefs',{daily:s.daily,hour:18,alerts:s.alerts},t)
    record(s,'Đã đăng ký webhook Zalo',t);return json(view(s,t))
   })
  }catch(e){await this.write(s=>{if(s.bot?.wh===wh)s.busy=0});throw e}
 }
 async fetch(req){
  try{return await this.route(req)}catch(e){return json({error:errors.includes(e?.message)?e.message:'invalid'},400)}
 }
 async route(req){
  const u=new URL(req.url),op=u.pathname.slice(5),t=Date.now()
  if(op==='health')return json({service:'Aurora AI',version:4,online:true})
  if(!this.env.AURORA_MASTER)return json({error:'setup'},503)
  const s=await this.read()
  if(op==='webhook'){
   if(!s.bot||req.method!=='POST'||s.bot.wh!==await hash(req.headers.get('X-Bot-Api-Secret-Token')||''))return json({},403)
   const data=await payload(req)
   if(data?.event_name==='message.text.received'){
    const code=pin(),wh=s.bot.wh
    await this.write((v,now)=>{if(v.bot?.wh===wh&&v.bot.connected)receive(v,data,now,u.origin,code)})
   }
   return json({ok:true})
  }
  if(req.method!=='GET'&&(req.method!=='POST'||req.headers.get('origin')!==u.origin||req.headers.get('X-Aurora')!=='office-v3'||req.headers.get('content-type')!=='application/json'))return json({},403)
  const input=req.method==='POST'?await payload(req):{}
  const sid=await hash((req.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-office=([a-f0-9]{64})(?:;|$)/)?.[1]||'')
  const authorized=s.keys.some(k=>k.id===sid&&k.until>t)
  if(req.method==='POST'&&op==='claim'){
   const {claim,code}=input
   const proof=typeof claim==='string'&&claim.length===64?await hash(claim):''
   const [expected,expires]=String(this.env.AURORA_CLAIM||'').split('.')
   if(!proof&&!/^\d{8}$/.test(code||''))return json({error:'code'},403)
   if(proof&&(!expected||proof!==expected||Number(expires)<t||s.used===expected))return json({error:'code'},403)
   if(!proof&&(!s.link||s.link.expires<t))return json({error:'code'},403)
   const pass=random(),id=await hash(pass)
   return await this.write((v,now)=>{
    if(proof&&v.used!==expected&&now<Number(expires)){v.used=expected;v.keys=[];v.link=null}
    else if(!proof&&v.link&&v.link.expires>now){
     if(v.link.code!==code){if(++v.link.wrong>=5)v.link=null;return json({error:'code'},403)}
     v.link=null
    }else return json({error:'code'},403)
    v.keys=v.keys.filter(k=>k.until>now).slice(-5)
    v.keys.push({id,until:now+lifetime})
    return json(view(v,now),200,pass)
   })
  }
  if(!authorized&&req.method==='GET'&&op==='state')return json({login:false})
  if(!authorized&&req.method==='GET'&&op==='sync')return json({login:false})
  if(!authorized)return json({error:'auth'},401)
  if(req.method==='GET'){
   if(op==='state')return json(view(s,t))
   if(op==='sync')return json({world:s.world,counts:s.counts,light:s.light,lightAt:s.lightAt,now:t,active:s.jobs.filter(j=>j.phase===1&&j.end).map(j=>({kind:j.kind,start:j.start,end:j.end,id:j.id}))})
   return json({},404)
  }
  if(op==='connect')return this.configure(String(input.token||'').trim(),u.origin,input)
  if(op==='disconnect'&&s.bot){
   if(s.busy>t)throw Error('pending')
   const token=await seal(this.env.AURORA_MASTER,s.bot.token,true)
   if((await botCall(token,'getWebhookInfo')).url===u.origin+'/api/webhook')await botCall(token,'deleteWebhook')
  }
  return this.write((v,now)=>{
   if(!v.keys.some(k=>k.id===sid&&k.until>now))return json({},401)
   if(op==='logout'){v.keys=v.keys.filter(k=>k.id!==sid);return json({},200,'')}
   if(op==='disconnect'){
    v.bot=v.pair=v.uid=v.peer=v.link=null;v.out=[];v.seen=[];v.alerts=v.daily=false
    v.keys=v.keys.filter(k=>k.id===sid)
    v.lastError='';record(v,'Đã gỡ kết nối Zalo',now)
   }else if(op==='pair'){
    if(!v.bot?.connected||v.peer)throw Error('busy')
    v.pair={code:pin(),created:now,expires:now+180000,wrong:0}
   }else if(op==='test'){
    if(!v.peer)throw Error('notpaired')
    notify(v,'Aurora AI · Đã nhận yêu cầu gửi thử. '+dateVN(now),now,true)
   }else if(op==='action'){
    const message=apply(v,input.op,input,now)
    if(!['prefs','report','message'].includes(input.op))notify(v,message,now)
   }else return json({},404)
   return json(view(v,now))
  })
 }
}
function dateVN(t){return new Date(t+7*3600000).toISOString().slice(0,16).replace('T',' ')+' (VN)'}
export default {
 async fetch(req,env){
  const url=new URL(req.url)
  if(url.pathname.startsWith('/api/')){
   if(Number(req.headers.get('content-length'))>8192)return json({},413)
   return env.OFFICE.get(env.OFFICE.idFromName('aurora-live-v1')).fetch(req)
  }
  // Serve stable HTML URLs so a cached response can also be used for offline navigation.
  if(url.pathname==='/index.html')url.pathname='/'
  if(url.pathname==='/aurora.html')url.pathname='/aurora'
  const r=await env.ASSETS.fetch(new Request(url,req))
  const out=new Response(r.body,r)
  out.headers.set('X-Frame-Options','DENY')
  out.headers.set('Referrer-Policy','no-referrer')
  out.headers.set('X-Content-Type-Options','nosniff')
  out.headers.set('Permissions-Policy','camera=(), microphone=(), geolocation=()')
  if(url.pathname.startsWith('/office')){
   out.headers.set('Cache-Control','no-store')
   out.headers.set('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; style-src 'self' 'unsafe-inline'")
  }
  return out
 }
}
