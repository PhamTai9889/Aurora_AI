import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {AuroraOffice} from '../cloud/worker.mjs'
import {receive} from '../cloud/jobs.mjs'

const origin='https://example.test'
async function office(){
 const token=()=>randomBytes(32).toString('hex'),secret=token()
 const store=new Map(),db={
  async get(k){return structuredClone(store.get(k))},
  async put(k,v){store.set(k,structuredClone(v))},
  async delete(ks){for(const k of ks)store.delete(k)},
  async getAlarm(){return this.alarm||null},async setAlarm(at){this.alarm=at},async deleteAlarm(){this.alarm=null}
 }
 const env={AURORA_MASTER:token(),AURORA_CLAIM:createHash('sha256').update(secret).digest('hex')+'.'+(Date.now()+60000)}
 const instance=new AuroraOffice({storage:db,blockConcurrencyWhile:f=>f()},env)
 function req(cookie,path,input,requestOrigin=origin){
  const body=input instanceof FormData?input:input&&JSON.stringify(input)
  return instance.fetch(new Request(origin+'/api/'+path,{method:body?'POST':'GET',body,headers:{origin:requestOrigin,cookie,'X-Aurora':'office-v3',...(input instanceof FormData?{'Content-Length':'1280'}:{'Content-Type':'application/json'})}}))
 }
 const grant=async r=>{const res=await r;assert.equal(res.status,200);return res.headers.get('set-cookie').split(';')[0]}
 const admin=await grant(req('','claim',{claim:secret}))
 const state=async c=>(await req(c,'state')).json()
 const manage=async (input,who=admin)=>(await req(who,'access',input)).json()
 const act=async (c,input,status=200)=>{
  const r=await req(c,'action',input);assert.equal(r.status,status);return r.json()
 }
 const create=async data=>{
  const info=await manage({op:'create',name:'Mai An',take:true,submit:true,comment:true,...data})
  const key=await grant(req('','access',{op:'redeem',invite:info.invite}))
  return {...info,key}
 }
 return {admin,req,act,manage,state,create,store}
}

test('Invite is private, single-use, expiring and cancelable. Only the owner manages membership.',async()=>{
 const {admin,req,manage,create,state,store}=await office()
 const a=await create({staff:2})
 assert.equal((await manage({op:'redeem',invite:a.invite},'')).error,'badinvite')
 assert.equal((await manage({op:'create',name:'Sarah',staff:2})).error,'duplicate')
 assert.equal((await req(a.key,'access',{op:'invite',id:a.id})).status,403)
 assert.equal((await req(admin,'access',{op:'lock',id:a.id},'https://other.test')).status,403)
 const x=await manage({op:'invite',id:a.id})
 assert(!JSON.stringify(await state(admin)).includes(x.invite))
 assert(!JSON.stringify(store.get('office')).includes(x.invite))
 await manage({op:'cancelInvite',id:a.id})
 assert.equal((await manage({op:'redeem',invite:x.invite},'')).error,'badinvite')
 const y=await manage({op:'invite',id:a.id})
 store.get('office').members[0].invite.until=1
 assert.equal((await manage({op:'redeem',invite:y.invite},'')).error,'badinvite')
})

test('Two people with identical names see only their own tasks. Owner data and operations stay private.',async()=>{
 const {admin,req,act,state,create}=await office()
 const a=await create(),b=await create({news:true})
 await act(admin,{op:'task',title:'Old label',team:'Mai An'})
 await act(admin,{op:'task',title:'Private A',member:a.id})
 await act(admin,{op:'project',template:0,title:'Private B',member:b.id})
 await act(admin,{op:'message',channel:'news',note:'Announcement'})
 await act(admin,{op:'message',channel:'chat',note:'Private chat'})
 const s=await state(a.key),other=await state(b.key)
 assert.deepEqual(s.jobs.map(j=>j.id),[2])
 assert.equal(other.jobs.length,4);assert.equal(other.news.length,1);assert.equal(s.news.length,0)
 assert(!JSON.stringify(s).includes('Private B'))
 for(const k of ['counts','world','feed','ledger','moves','keys','accounts','bot','code','messages','catalog'])assert(!(k in s))
 assert.deepEqual(await (await req(a.key,'sync')).json(),{login:false})
 for(const endpoint of ['connect','disconnect','pair','test'])assert.equal((await req(a.key,endpoint,{})).status,403)
 for(const op of ['approve','edit','task','income','post','prefs','project','accept','plane','return','message'])await act(a.key,{op,id:2},403)
 await act(b.key,{op:'take',id:2},403)
 await act(a.key,{op:'take',id:2})
 await act(a.key,{op:'submit',id:2,result:'Done',member:b.id})
 await act(a.key,{op:'approve',id:2},403)
 const v=await act(admin,{op:'approve',id:2})
 assert.equal(v.jobs.find(j=>j.id===2).phase,3)
})
test('Permissions and reassignment take effect on the next request. Device revocation is immediate.',async()=>{
 const {admin,act,state,create,manage}=await office()
 const a=await create({submit:false}),b=await create()
 await act(admin,{op:'task',title:'A',member:a.id})
 await act(a.key,{op:'take',id:1});await act(a.key,{op:'submit',id:1,result:'A'},403)
 await manage({op:'permissions',id:a.id,take:true,submit:true,comment:false})
 await act(a.key,{op:'comment',id:1,note:'B'},403)
 await act(a.key,{op:'submit',id:1,result:'A'})
 await act(admin,{op:'return',id:1,feedback:'Revision'})
 await act(admin,{op:'edit',id:1,title:'Reassigned',member:b.id})
 assert.equal((await state(a.key)).jobs.length,0)
 const job=(await state(b.key)).jobs[0]
 assert(!job.result&&!job.feedback&&job.phase===0)
 await manage({op:'lock',id:a.id});await manage({op:'enable',id:a.id})
 assert.deepEqual(await state(a.key),{login:false})
 await manage({op:'reset',id:b.id});assert.deepEqual(await state(b.key),{login:false})
})
test('Submissions support files, feedback and prior versions. File access follows task membership.',async()=>{
 const {admin,req,act,create,state}=await office()
 const a=await create(),b=await create()
 await act(admin,{op:'task',title:'Attachment',member:a.id})
 await act(a.key,{op:'take',id:1})
 const f=new FormData();f.append('id','1');f.append('result','V1')
 f.append('file',new Blob(['%PDF-test']),'A.pdf')
 assert.equal((await req(b.key,'file',f)).status,403)
 assert.equal((await req(a.key,'file',f)).status,200)
 const path='file?id='+(await state(a.key)).jobs[0].file.id
 assert.equal((await req(a.key,path)).status,200)
 assert.equal((await req(b.key,path)).status,404)
 assert.equal((await req('',path)).status,401)
 const download=await req(admin,path)
 assert.match(download.headers.get('content-disposition'),/^attachment/)
 await act(admin,{op:'return',id:1,feedback:'Fix'})
 await act(a.key,{op:'submit',id:1,result:'V2'})
 const j=(await state(admin)).jobs[0]
 assert.equal(j.versions[0].feedback,'Fix');assert.equal(j.result,'V2')
 assert.equal((await req(admin,path)).status,200)
 await act(admin,{op:'return',id:1,feedback:'Reallocate'})
 await act(admin,{op:'edit',id:1,title:'Next',member:b.id})
 assert.equal((await req(b.key,path)).status,404)
 assert.equal((await req(a.key,path)).status,404)
})
test('Zalo explicit membership, task replies and unaffected paired owner',async()=>{
 const {admin,store,create,state,act}=await office()
 const a=await create()
 const s=store.get('office'),t=Date.now()
 s.bot={connected:true,name:'test'};s.peer=s.uid='owner';s.since=t;s.alerts=true
 const event={event_name:'message.text.received',message:{chat:{chat_type:'PRIVATE',id:'owner'},from:{id:'owner',is_bot:false},date:t,text:'/viec New | @'+a.id,message_id:'m'}}
 receive(s,event,t,origin)
 assert.equal((await state(a.key)).jobs.length,1)
 await act(a.key,{op:'take',id:1})
 await act(a.key,{op:'submit',id:1,result:'Ready'})
 assert.equal((await state(admin)).paired,true)
 assert.match(store.get('office').out.at(-1).text,/Chờ duyệt/)
})
