import {init14,city14} from './ultimate.mjs'
import {identity,officeView,accessErrors,manage,logout,dispatch} from './access.mjs'
import {maxBody,attachments,upload,download} from './files.mjs'
import {openStudio,studioNotice,clearNotices,fresh,wakeDuty,cityEvent,apply,tick,receive,record,nextWake,notify} from './jobs.mjs'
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
  const res=await fetch('https://bot-api.zaloplatforms.com/bot'+token+'/'+method,{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json','Accept':'application/json','User-Agent':'Aurora-Work/9'},redirect:'manual',signal:AbortSignal.timeout(11500)})
  if(res.status>=300&&res.status<400)throw Error('apiBlocked')
  if(res.status===429)throw Error('apiLimit')
  if(res.status===403)throw Error('apiBlocked')
  const r=await res.json().catch(()=>{throw Error('apiFormat')})
  if(res.ok&&r.ok)return r.result||{}
  const reason=String(r.description||'').toLowerCase()
  const hint=/webhook/.test(reason)&&/(not found|not set|not configured|no webhook|chưa cài|chưa được|chưa thiết lập)/.test(reason)?'empty':
   /token|unauth|authentication/.test(reason)?'credential':/subscription|package|plan|gói/.test(reason)?'plan':
   /quota|limit/.test(reason)?'limit':/permission|forbidden/.test(reason)?'permission':/not found/.test(reason)?'missing':'unknown'
  // A bot without a webhook can return an application-level 404 inside HTTP 200.
  // Never accept a missing HTTP endpoint or a failed identity check as an empty configuration.
  if(method==='getWebhookInfo'&&res.status===200&&r.error_code===404&&['empty','missing'].includes(hint)&&!r.result?.url)return {url:''}
  const err=Error('rejected')
  err.api={method,status:res.status,code:Number.isSafeInteger(r.error_code)?r.error_code:null,hint}
  throw err
 }catch(e){
  if(e.api)throw e
  if(['apiLimit','apiBlocked','apiFormat'].includes(e.message))throw e
  throw Error(e.name==='TimeoutError'?'apiTimeout':'network')
 }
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
const errors=['botMismatch','needs','apiFormat','apiBlocked','apiTimeout','apiLimit',...accessErrors,'size','input','token','busy','existing','pending','rejected','network','time','phase','title','full','job','due','unverified','notpaired','url','missing','stock','quantity','recipient','amount','debt','duplicate','capacity']
export class AuroraOffice{
 constructor(ctx,env){this.ctx=ctx;this.db=ctx.storage;this.env=env}
 async read(){return await this.db.get('office')||fresh()}
 async write(fn){
  const outcome=await this.ctx.blockConcurrencyWhile(async()=>{
   const s=await this.read(),t=Date.now()
   if(this.env.AUTO_STUDIO==='1'&&(s.keys?.length||s.bot))init14(s,t)
   tick(s,t)
   if(!s.duty&&(s.keys?.length||s.bot))wakeDuty(s,t)
   if(this.env.AUTO_STUDIO==='1'&&!s.studio&&(s.keys?.length||s.bot))openStudio(s,t)
   const before=attachments(s)
   let result
   try{result=await fn(s,t)}catch(error){return {error}}
   s.revision=(s.revision||0)+1
   await this.db.put('office',s)
   if(before.length){
    const after=new Set(attachments(s).map(f=>f.id))
    const orphaned=before.filter(f=>!after.has(f.id)).map(f=>'attachment:'+f.id)
    if(orphaned.length)await this.db.delete(orphaned)
   }
   const at=nextWake(s)
   if(at)await this.db.setAlarm(Math.max(at,t+80))
   else if(await this.db.getAlarm()!==null)await this.db.deleteAlarm()
   for(const ws of this.ctx.getWebSockets?.()||[]){
    try{
     const {sid,who}=ws.deserializeAttachment()
     if(!who||identity(s,sid,t)!==who)ws.close(4001,'session')
     else ws.send('refresh')
    }catch{}
   }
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
   if(!ok&&++queued.n<4){studioNotice(s,m,'retry',t);queued.at=t+[0,6000,30000,120000][queued.n];s.lastError='Zalo chưa nhận tin. Máy chủ sẽ thử lại.';return}
   studioNotice(s,m,ok?'sent':'failed',t)
   s.out=s.out.filter(q=>q.id!==m.id)
   if(ok){s.sent++;s.lastError=''}else{s.failed++;s.lastError='Một tin gửi thất bại. Kiểm tra token và hạn mức Zalo.'}
  })
 }
 async configure(token,base,stage,sid,renew=false){
  if(!/^[\w.:~-]{16,400}$/.test(token))throw Error('token')
  const me=await botCall(token,'getMe')
  if(!me.id)throw Error('token')
  const url=base+'/api/webhook',prev=await botCall(token,'getWebhookInfo')
  if(prev.url&&prev.url!==url)throw Error('existing')
  const hook=random(),wh=await hash(hook),crypt=await seal(this.env.AURORA_MASTER,token)
  const bot={id:String(me.id),name:String(me.account_name||'Zalo Bot').slice(0,65),token:crypt,wh,connected:false}
  await this.write((s,t)=>{
   if(identity(s,sid,t)!=='owner')throw Error('denied')
   if(s.busy>t)throw Error('pending')
   if(renew){
    if(!s.bot?.connected||s.bot.id!==bot.id)throw Error('botMismatch')
    s.pendingHook=wh
   }else{
    if(s.bot&&(s.bot.id!==bot.id||s.bot.connected))throw Error('busy')
    s.bot=bot;s.pair=null
   }
   s.busy=t+35000
  })
  try{
   const r=await botCall(token,'setWebhook',{url,secret_token:hook})
   if(r.verification?.ok===false)throw Error('unverified')
   const now=await botCall(token,'getWebhookInfo')
   if(now.url!==url)throw Error('unverified')
   return await this.write((s,t)=>{
    if(renew){
     if(s.pendingHook!==wh||s.bot?.id!==bot.id)throw Error('busy')
     s.bot=bot;s.link=null;s.lastError=''
     delete s.pendingHook
    }
    if(s.bot?.wh!==wh)throw Error('busy')
    s.busy=0;delete s.lastBotIssue;s.bot.connected=true
    if(renew){
     if(!s.peer)s.pair={code:pin(),created:t,expires:t+180000,wrong:0}
     record(s,'Đã thay token và xác minh lại webhook Zalo',t)
     return identity(s,sid,t)==='owner'?json(officeView(s,t)):json({},401)
    }
    s.pair={code:pin(),created:t,expires:t+180000,wrong:0}
    s.alerts=stage.alerts===true;s.cityAlerts=s.alerts;s.shiftAlerts=false;s.daily=stage.daily===true
    apply(s,'prefs',{daily:s.daily,hour:18,alerts:s.alerts},t)
    record(s,'Đã đăng ký webhook Zalo',t);return identity(s,sid,t)==='owner'?json(officeView(s,t)):json({},401)
   })
  }catch(e){await this.write(s=>{if(s.pendingHook===wh){delete s.pendingHook;s.busy=0}else if(s.bot?.wh===wh)s.busy=0});throw e}
 }
 webSocketMessage(ws){ws.close(1008,'read only')}
 webSocketClose(ws){try{ws.close(1000)}catch{}}
 webSocketError(ws){try{ws.close(1011)}catch{}}
 async fetch(req){
  try{return await this.route(req)}catch(e){return json({error:errors.includes(e?.message)?e.message:'invalid'},e.message==='denied'?403:e.message==='auth'?401:400)}
 }
 async route(req){
  const u=new URL(req.url),op=u.pathname.slice(5),t=Date.now()
  if(op==='health')return json({service:'Aurora AI',version:14,online:true})
  if(!this.env.AURORA_MASTER)return json({error:'setup'},503)
  let s=await this.read()
  if(u.pathname==='/internal/duty'){
   if((s.keys?.length||s.bot)&&(this.env.AUTO_STUDIO==='1'&&(!s.studio||!s.u14)||!s.duty||s.duty.on&&(!s.duty.rounds||s.duty.next<=t)||nextWake(s)&&nextWake(s)<=t))await this.write(()=>true)
   return json({ok:true})
  }
  if(op==='webhook'){
   if(!s.bot||req.method!=='POST')return json({},403)
   const supplied=await hash(req.headers.get('X-Bot-Api-Secret-Token')||'')
   if(s.bot.wh!==supplied){
    // During a token rotation, acknowledge Zalo's verification probe only.
    if(s.busy>t&&s.pendingHook===supplied)return json({ok:true})
    return json({},403)
   }
   const data=await payload(req)
   if(data?.event_name==='message.text.received'){
    const code=pin(),wh=s.bot.wh
    await this.write((v,now)=>{if(v.bot?.wh===wh&&v.bot.connected)receive(v,data,now,u.origin,code)})
   }
   return json({ok:true})
  }
  if(req.method!=='GET'&&(req.method!=='POST'||req.headers.get('origin')!==u.origin||req.headers.get('X-Aurora')!=='office-v3'||(op==='file'?!req.headers.get('content-type')?.startsWith('multipart/form-data;'):req.headers.get('content-type')!=='application/json')))return json({},403)
  const input=req.method==='POST'&&op!=='file'?await payload(req):{}
  const sid=await hash((req.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-office=([a-f0-9]{64})(?:;|$)/)?.[1]||'')
  const who=identity(s,sid,t)
  if(op==='access'&&req.method==='POST')return this.write((v,now)=>manage(v,sid,input,now,u,json))
  if(req.method==='POST'&&op==='claim'){
   const {claim,code}=input
   const proof=typeof claim==='string'&&claim.length===64?await hash(claim):''
   const [expected,expires]=String(this.env.AURORA_CLAIM||'').split('.')
   if(!proof&&!/^\d{8}$/.test(code||''))return json({error:'code'},403)
   if(proof&&(!expected||proof!==expected||Number(expires)<t||s.used===expected))return json({error:'code'},403)
   if(!proof&&(!s.link||s.link.expires<t))return json({error:'code'},403)
   const pass=random(),id=await hash(pass)
   return await this.write((v,now)=>{
    if(proof&&v.used!==expected&&now<Number(expires)){v.used=expected;v.keys=[];v.link=null;v.passes=(v.passes||[]).filter(k=>k.user!=='owner')}
    else if(!proof&&v.link&&v.link.expires>now){
     if(v.link.code!==code){if(++v.link.wrong>=5)v.link=null;return json({error:'code'},403)}
     v.link=null
    }else return json({error:'code'},403)
    v.keys=v.keys.filter(k=>k.until>now).slice(-5)
    v.keys.push({id,until:now+lifetime})
    wakeDuty(v,now)
    if(this.env.AUTO_STUDIO==='1'){init14(v,now);openStudio(v,now)}
    return json(officeView(v,now),200,pass)
   })
  }
  if(req.method==='GET'&&!who&&['state','sync','city'].includes(op))return json({login:false})
  if(!who)return json({error:'auth'},401)
  if(op==='plaza'&&req.method==='POST'){
   // Only explicit visitors publish a short-lived game position. No coordinates outside the simulation.
   const peers=this.plaza??=new Map()
   for(const [id,p] of peers)if(t-p.at>9500||identity(s,p.session,t)!==id)peers.delete(id)
   if(input.leave){peers.delete(who);return json({ok:true})}
   if(![input.x,input.z].every(n=>Number.isFinite(n)&&Math.abs(n)<=8))return json({},400)
   if(!peers.has(who)&&peers.size>=32)return json({error:'full'},429)
   peers.set(who,{id:who,x:input.x,z:input.z,session:sid,at:t})
   return json({you:who,peers:Array.from(peers.values(),({id,x,z})=>({id,x,z}))})
  }
  if(req.method==='GET'){
   if(who==='owner'&&['state','city'].includes(op)&&(this.env.AUTO_STUDIO==='1'&&(!s.studio||!s.u14)||!s.duty||s.duty.on&&!s.duty.rounds)){
    await this.write((v,now)=>{wakeDuty(v,now)})
    s=await this.read()
   }
   if(op==='events'){
    if(req.headers.get('Origin')!==u.origin||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return json({},403)
    const [client,socket]=Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(socket)
    socket.serializeAttachment({who,sid})
    return new Response(null,{status:101,webSocket:client})
   }
   if(op==='state'){
    const data=officeView(s,t,who)
    if(who==='owner'&&!s.bot?.connected)data.connectionIssue=s.lastBotIssue
    return json(data)
   }
   if(op==='city'){
    const v=officeView(s,t,who),owner=who==='owner'
    const accounts=owner?v.accounts.filter(m=>m.enabled).map(({id,name,staff})=>({id,name,staff})):[]
    const {id,role,name,rights}=v.me
    const staff=owner?null:s.members.find(m=>m.id===who)?.staff
    const jobs=v.jobs.map(j=>({
     id:j.id,title:j.title,team:owner?j.team:name,member:owner?j.member:id,staff:owner?(j.operator??j.city?.staff??accounts.find(m=>m.id===j.member)?.staff):staff,
     robotLab:j.robotLab,project:j.project,until:j.until,technician:j.technician,phase:j.phase,kind:j.kind||'task',due:j.due,start:j.start,end:j.end,submitted:j.submitted,urgent:j.urgent,
     result:j.result,note:j.note,feedback:j.feedback,city:j.city,hasFile:!!(j.file||j.url)
    }))
    const production=owner?{studio:s.studio?{id:s.studio.project,last:s.studio.last?.id,next:s.studio.on&&s.duty?.on?s.studio.next:0}:null,world:s.world,duty:s.duty?.on?s.duty.current:null,counts:s.counts,light:s.light,lightAt:s.lightAt,active:jobs.filter(j=>j.phase===1&&j.end)}:{}
    return json({now:t,me:{id,name,role,rights},jobs,accounts,city14:owner||rights?.flight?city14(s.u14):undefined,...production})
   }
   if(op==='file')return download(this.db,s,who,u.searchParams.get('id'))
   if(who!=='owner')return json({login:false})
   if(op==='sync')return json({world:s.world,counts:s.counts,light:s.light,lightAt:s.lightAt,now:t,active:s.jobs.filter(j=>j.phase===1&&j.end).map(j=>({kind:j.kind,start:j.start,end:j.end,id:j.id}))})
   return json({},404)
  }
  if(who!=='owner'&&!['logout','action','file'].includes(op))return json({error:'denied'},403)
  if(op==='botProbe'&&who==='owner'){
   // A negative API response is expected for this public dummy credential.
   try{await botCall('INVALID','getMe')}catch(e){if(e.message!=='rejected')return json({reachable:false,diagnostic:e.message})}
   return json({reachable:true})
  }
  if(op==='connect'||op==='renew'){
   try{return await this.configure(String(input.token||'').trim(),u.origin,input,sid,op==='renew')}
   catch(e){
    if(e.api)await this.write((v,now)=>{v.lastBotIssue={...e.api,at:now}})
    throw e
   }
  }
  if(op==='file'){
   const body=await upload(req)
   return this.write(async(v,now)=>{
    if(identity(v,sid,now)!==who)throw Error('auth')
    if(attachments(v).reduce((sum,f)=>sum+f.size,0)+body.file.size>120000000)throw Error('filelimit')
    dispatch(v,who,body.action,now,body.file)
    await this.db.put('attachment:'+body.file.id,body.data)
    return json(officeView(v,now,who))
   })
  }
  if(op==='disconnect'&&s.bot){
   if(s.busy>t)throw Error('pending')
   const token=await seal(this.env.AURORA_MASTER,s.bot.token,true)
   if((await botCall(token,'getWebhookInfo')).url===u.origin+'/api/webhook')await botCall(token,'deleteWebhook')
  }
  return this.write((v,now)=>{
   if(identity(v,sid,now)!==who)return json({error:'auth'},401)
   if(op==='logout'){logout(v,sid,who);return json({},200,'')}
   if(op==='disconnect'){
    delete v.pendingHook;delete v.lastBotIssue;v.bot=v.pair=v.uid=v.peer=v.link=null;clearNotices(v,now);v.seen=[];v.alerts=v.daily=false
    v.keys=v.keys.filter(k=>k.id===sid)
    v.lastError='';record(v,'Đã gỡ kết nối Zalo',now)
   }else if(op==='pair'){
    if(!v.bot?.connected||v.peer)throw Error('busy')
    v.pair={code:pin(),created:now,expires:now+180000,wrong:0}
   }else if(op==='test'){
    if(!v.peer)throw Error('notpaired')
    notify(v,'Aurora AI · Đã nhận yêu cầu gửi thử. '+dateVN(now),now,true)
   }else if(op==='city'){
    if(who!=='owner'||input.world!==v.world)throw Error('denied')
    if(!Array.isArray(input.events)||input.events.length<1||input.events.length>5)throw Error('invalid')
    for(const d of input.events)cityEvent(v,d,now)
    return json({ok:true})
   }else if(op==='action'){
    if(input.cityActor&&(who!==input.cityActor||who==='owner'&&input.cityWorld!==v.world))throw Error('denied')
    dispatch(v,who,input,now)
   }else return json({},404)
   return json(officeView(v,now,who))
  })
 }
}
function dateVN(t){return new Date(t+7*3600000).toISOString().slice(0,16).replace('T',' ')+' (VN)'}
export default {
 async scheduled(event,env,ctx){
  const office=env.OFFICE.get(env.OFFICE.idFromName('aurora-live-v1'))
  ctx.waitUntil(office.fetch('https://internal/internal/duty').then(r=>{if(!r.ok)throw Error('duty')}))
 },
 async fetch(req,env){
  const url=new URL(req.url)
  if(url.pathname.startsWith('/api/')){
   if(Number(req.headers.get('content-length'))>(url.pathname==='/api/file'?maxBody:8192))return json({},413)
   return env.OFFICE.get(env.OFFICE.idFromName('aurora-live-v1')).fetch(req)
  }
  // Serve stable HTML URLs so a cached response can also be used for offline navigation.
  if(url.pathname==='/index.html')url.pathname='/'
  if(url.pathname==='/visit.html')url.pathname='/visit'
  if(url.pathname==='/portal.html')url.pathname='/portal'
  if(url.pathname==='/aurora.html')url.pathname='/aurora'
  const r=await env.ASSETS.fetch(new Request(url,req))
  const out=new Response(r.body,r)
  out.headers.set('X-Frame-Options','DENY')
  out.headers.set('Referrer-Policy','no-referrer')
  out.headers.set('X-Content-Type-Options','nosniff')
  out.headers.set('Permissions-Policy','camera=(), microphone=(self), geolocation=()')
  if(url.pathname.startsWith('/office')){
   out.headers.set('Cache-Control','no-store')
   out.headers.set('Content-Security-Policy',`default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; font-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' wss://${url.host}`)
  }
  return out
 }
}
