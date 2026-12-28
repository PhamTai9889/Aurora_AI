// Membership and passkeys live in the same Durable Object as the tasks.
import {generateAuthenticationOptions,generateRegistrationOptions,verifyAuthenticationResponse,verifyRegistrationResponse} from '@simplewebauthn/server'
import {apply,record,view,notify,operations} from './jobs.mjs'
const enc=new TextEncoder()
const hex=buf=>Array.from(new Uint8Array(buf),b=>b.toString(16).padStart(2,'0')).join('')
const secret=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const digest=async val=>hex(await crypto.subtle.digest('SHA-256',enc.encode(val)))
const name=(v,n)=>typeof v==='string'?v.replace(/[\x00-\x1f]/g,' ').trim().slice(0,n):''
const owner='owner'
const lifetime=30*86400000
export const accessErrors=['denied','expired','badinvite','passkey','disabled','account','signedin','credential','filetype','filesize','filelimit','text','stale']
function check(ok,error='denied'){if(!ok)throw Error(error)}
export function identity(s,sid,t){
 if(!sid)return null
 if(s.keys.some(k=>k.id===sid&&k.until>t))return owner
 return (s.members||[]).find(a=>a.enabled&&a.sessions.some(k=>k.id===sid&&k.until>t))?.id||null
}
const employee=(s,id)=>s.members?.find(a=>a.id===id)
const validAccount=(s,id)=>id===owner||employee(s,id)?.enabled===true
const keyInfo=(s,id)=>(s.passes||[]).filter(k=>k.user===id).map(k=>({key:k.key,created:k.created,last:k.last||0}))
function userInfo(s,id){
 const m=employee(s,id)
 return {id,name:id===owner?'Chủ văn phòng':m.name,role:id===owner?'owner':'member',title:m?.title||'',rights:m?.rights,passkeys:keyInfo(s,id)}
}
export function officeView(s,t,id=owner){
 if(id===owner){
  const accounts=(s.members||[]).map(m=>({
   id:m.id,name:m.name,title:m.title,staff:m.staff,enabled:m.enabled,rights:m.rights,
   created:m.created,joined:m.joined,last:m.last,expires:m.invite?.until>t?m.invite.until:0,
   sessions:m.sessions.filter(k=>k.until>t).length,keys:keyInfo(s,m.id).length
  }))
  return {...view(s,t),me:userInfo(s,id),accounts}
 }
 check(validAccount(s,id))
 const me=userInfo(s,id)
 const jobs=s.jobs.filter(j=>j.kind==='task'&&j.member===id).map(j=>({
  id:j.id,title:j.title,projectName:s.projects?.find(p=>p.id===j.project)?.title||'',
  note:j.note,created:j.created,phase:j.phase,due:j.due,late:j.late,urgent:j.urgent,
  start:j.start,closed:j.closed,submitted:j.submitted,result:j.result,url:j.url,file:j.file,
  feedback:j.feedback,returns:j.returns,thread:j.thread||[],versions:j.versions||[]
 }))
 const r=me.rights
 const sections=r.research||r.costs||r.warehouse?{sections:operations(s,r)}:{}
 const shared=s.u14&&(r.flight||r.lead)?{progress:{count:s.u14.completed,modules:s.u14.modules.length,science:s.u14.science,transit:s.u14.freight.filter(f=>!f.done).length,...(r.lead?{pending:s.u14.offers.filter(o=>o.state==='pending').length}:{} )}}:{}
 return {now:t,me,jobs,...sections,...shared,news:me.rights.news?(s.messages||[]).filter(r=>r.channel==='news'&&!r.project).slice(0,25).map(r=>({at:r.created,text:r.note})):[]}
}
export function logout(s,sid,who){
 if(who===owner)s.keys=s.keys.filter(k=>k.id!==sid)
 else {const m=employee(s,who);m.sessions=m.sessions.filter(k=>k.id!==sid)}
}
function disable(s,m){
 m.sessions=[];m.invite=null
 s.passes=s.passes.filter(k=>k.user!==m.id)
 s.challenges=s.challenges.filter(k=>k.user!==m.id)
}
function rights(d){
 return {take:d.take===true,submit:d.submit===true,comment:d.comment===true,news:d.news===true,research:d.research===true,warehouse:d.warehouse===true,costs:d.costs===true,flight:d.flight===true,lead:d.lead===true}
}
async function session(s,id,t,json){
 const token=secret(),key={id:await digest(token),until:t+lifetime}
 const m=employee(s,id)
 const active=(m?m.sessions:s.keys).filter(k=>k.until>t).slice(-5)
 active.push(key)
 if(m){m.sessions=active;m.last=t;m.joined||=t}
 else s.keys=active
 return json(officeView(s,t,id),200,token)
}
async function passkey(s,who,sid,d,t,u,json){
 const register=d.op.startsWith('register'),rpID=u.hostname
 if(register)check(who,'auth')
 else check(!who,'signedin')
 if(d.op.endsWith('Options')){
  const args={rpID,timeout:90000}
  let options
  if(register){
   const me=userInfo(s,who)
   check(me.passkeys.length<5,'capacity')
   const label=who===owner?'Quản trị Aurora':me.name+' · '+who
   options=await generateRegistrationOptions({...args,rpName:'Aurora Work',
    userName:label,userDisplayName:label,userID:enc.encode(s.world+'-'+who),
    authenticatorSelection:{residentKey:'required',userVerification:'required'},
    attestationType:'none',supportedAlgorithmIDs:[-7,-257],
    excludeCredentials:s.passes.filter(k=>k.user===who).map(k=>({id:k.credential.id}))})
  }else options=await generateAuthenticationOptions({...args,userVerification:'required'})
  const request=crypto.randomUUID()
  s.challenges=s.challenges.filter(c=>c.until>t).slice(-95)
  s.challenges.push({request,user:who,sid:register?sid:null,challenge:options.challenge,until:t+120000,register})
  return json({request,options})
 }
 const ix=s.challenges.findIndex(c=>c.request===d.request&&c.register===register&&c.user===who&&(!register||c.sid===sid))
 check(ix>=0,'expired')
 const [pending]=s.challenges.splice(ix,1)
 if(pending.until<=t)return json({error:'expired'},400)
 const opts={response:d.response,expectedChallenge:pending.challenge,expectedOrigin:u.origin,expectedRPID:rpID,requireUserVerification:true}
 try{
  if(register){
   const {verified,registrationInfo}=await verifyRegistrationResponse({...opts,supportedAlgorithmIDs:[-7,-257]})
   const credential=registrationInfo?.credential
   check(verified&&registrationInfo.userVerified&&credential?.id)
   check(!s.passes.some(k=>k.credential.id===credential.id)&&keyInfo(s,who).length<5)
   s.passes.push({key:crypto.randomUUID(),user:who,credential:{id:credential.id,publicKey:new Uint8Array(credential.publicKey),counter:credential.counter},created:t})
   record(s,'Đã tạo khóa đăng nhập · '+userInfo(s,who).name,t)
   return json(officeView(s,t,who))
  }
  const k=s.passes.find(x=>x.credential.id===d.response?.id)
  check(k&&validAccount(s,k.user))
  const {verified,authenticationInfo}=await verifyAuthenticationResponse({...opts,credential:k.credential})
  check(verified&&authenticationInfo.userVerified)
  k.credential.counter=authenticationInfo.newCounter;k.last=t
  return await session(s,k.user,t,json)
 }catch{return json({error:'passkey'},403)}
}
export async function manage(s,sid,d,t,u,json){
 s.members??=[];s.passes??=[];s.challenges??=[]
 const who=identity(s,sid,t)
 if(d.op==='redeem'){
  check(!who,'signedin')
  check(typeof d.invite==='string'&&/^[a-f0-9]{64}$/.test(d.invite),'badinvite')
  const proof=await digest(d.invite)
  const m=s.members.find(m=>m.enabled&&m.invite?.until>t&&m.invite.proof===proof)
  check(m,'badinvite')
  m.invite=null
  record(s,m.name+' · Đã sử dụng lời mời '+m.id,t)
  return session(s,m.id,t,json)
 }
 if(['loginOptions','loginFinish','registerOptions','registerFinish'].includes(d.op))return passkey(s,who,sid,d,t,u,json)
 check(who,'auth')
 if(d.op==='forget'){
  check(s.passes.some(k=>k.user===who&&k.key===d.key),'credential')
  s.passes=s.passes.filter(k=>!(k.user===who&&k.key===d.key))
  return json(officeView(s,t,who))
 }
 if(d.op==='otherSessions'){
  const u=who===owner?null:employee(s,who)
  if(u)u.sessions=u.sessions.filter(k=>k.id===sid)
  else s.keys=s.keys.filter(k=>k.id===sid)
  return json(officeView(s,t,who))
 }
 check(who===owner)
 let m=employee(s,d.id)
 if(d.op==='create'){
  const staff=Number.isInteger(d.staff)&&d.staff>=0&&d.staff<96?d.staff:null
  check(s.members.length<200,'capacity')
  check(staff===null||!s.members.some(v=>v.staff===staff),'duplicate')
  const label=name(d.name,42)
  check(label,'account')
  m={id:'NV'+String(s.members.length+1).padStart(3,'0'),name:label,title:name(d.title,60),staff,rights:rights(d),enabled:true,created:t,sessions:[],joined:0,last:0}
  s.members.push(m)
 }else check(m,'account')
 if(d.op==='create'||d.op==='invite'||d.op==='reset'){
  check(m.enabled,'disabled')
  if(d.op==='reset')disable(s,m)
  const invite=secret()
  m.invite={proof:await digest(invite),until:t+24*3600000}
  record(s,m.id+' · '+m.name+' · '+(d.op==='reset'?'Đặt lại quyền truy cập':'Tạo lời mời riêng'),t)
  return json({state:officeView(s,t),invite,id:m.id,name:m.name,until:m.invite.until})
 }
 if(d.op==='permissions'){
  m.rights=rights(d);m.title=name(d.title,60)
 }else if(d.op==='lock'){disable(s,m);m.enabled=false}
 else if(d.op==='enable'){m.enabled=true}
 else if(d.op==='cancelInvite'){m.invite=null}
 else throw Error('input')
 const msg={permissions:'Đã cập nhật quyền',lock:'Đã khóa',enable:'Đã mở khóa',cancelInvite:'Đã hủy lời mời'}[d.op]
 record(s,msg+' · '+m.name+' · '+m.id,t)
 return json(officeView(s,t))
}
export function dispatch(s,who,d,t,file){
 const m=employee(s,who)
 const j=s.jobs.find(v=>v.kind==='task'&&v.id===Number(d.id))
 if(who!==owner&&d.op==='ultimate'){
  check(m?.enabled&&((m.rights.lead&&d.task==='batch'&&d.qty===1)||(m.rights.flight&&d.task==='dispatch'&&d.index===3&&d.qty===1)))
  const result=apply(s,'ultimate',d,t,m.name,m.id)
  notify(s,m.name+' · '+result,t)
  return
 }
 if(who!==owner){
  check(m?.enabled&&j&&j.member===who&&['take','submit','comment'].includes(d.op)&&m.rights[d.op])
  check(!j.closed,'phase')
  if(d.op==='submit')check(name(d.result,440),'text')
 }
 if(d.op==='comment'){
  check(j&&!j.closed,'job')
  const text=name(d.note,480)
  check(text,'text')
  j.thread=[...(j.thread||[]).slice(-19),{by:m?.name||'Chủ văn phòng',author:who,text,at:t}]
  record(s,'Trao đổi #'+j.id+' · '+j.title,t)
  if(m)notify(s,m.name+' đã nhắn trong việc #'+j.id+' · '+j.title,t)
  return
 }
 const data=m?{id:j.id,result:d.result,url:d.url}:d
 const message=apply(s,d.op,data,t,m?m.name:'Web',m?.id)
 if(file&&d.op==='submit')j.file=file
 if(!['prefs','report','message'].includes(d.op))notify(s,(m?m.name+' · ':'')+message,t)
}
