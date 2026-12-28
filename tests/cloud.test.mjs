import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import {openStudio, apply, receive, fresh, nextHour, nextWake, tick, view} from '../cloud/jobs.mjs'
import {AuroraOffice} from '../cloud/worker.mjs'
const base='https://example.test',zero=Date.parse('2026-12-24T17:59:30+07:00')
function event(text,t=zero,id=crypto.randomUUID(),sender='owner'){
 return {event_name:'message.text.received',message:{chat:{id:sender,chat_type:'PRIVATE'},from:{id:sender,is_bot:false},date:t,text,message_id:id}}
}
function paired(){
 const s=fresh()
 s.bot={name:'QA',connected:true};s.pair={code:'12345678',created:zero,expires:zero+180000,wrong:0}
 s.alerts=true
 receive(s,event('/ghep 12345678'),zero,base)
 return s
}
test('Only paired private chat, no stale events, no repeat orders',()=>{
 const s=paired()
 assert.equal(s.peer,'owner')
 const group=event('/maybay');group.message.chat.chat_type='GROUP'
 for(const bad of [group,event('/maybay',zero,'1','other'),event('/maybay',zero-200000)]){
  assert.equal(receive(s,bad,zero,base),false)
 }
 const one=event('/maybay')
 assert.equal(receive(s,one,zero,base),true)
 assert.equal(receive(s,one,zero,base),false)
 assert.equal(s.jobs.length,1)
 receive(s,event('/web'),zero,base,'87654321')
 assert.equal(s.link.expires,zero+300000)
 assert(!JSON.stringify(view(s,zero)).includes('87654321'))
})
test('Queue per line, deliveries run without an open page, alarm replay is safe',()=>{
 const s=paired()
 for(const c of ['maybay','maybay','tenlua','tructhang','tiepvan'])receive(s,event('/'+c),zero,base)
 assert.deepEqual(s.jobs.map(j=>j.phase),[0,1,1,0,1])
 s.out=[]
 assert.equal(nextWake(s),zero+11000)
 tick(s,zero+53000)
 assert.deepEqual(s.counts,{plane:1,rocket:1,heli:1,supply:1})
 assert.equal(s.jobs.find(j=>j.id===2).phase,1)
 tick(s,zero+106000);tick(s,zero+106000)
 assert.equal(s.counts.plane,2);assert.equal(s.out.length,5)
 s.out=[]
 assert.equal(nextWake(s),0)
})
test('Vietnam hours, one deadline message and daily report, opt out',()=>{
 const s=paired()
 receive(s,event('/nhac 18'),zero,base)
 const due=zero+10000
 apply(s,'task',{title:'Báo cáo',due},zero)
 s.out=[]
 assert.equal(nextWake(s),due)
 tick(s,due);tick(s,due)
 assert.equal(s.out.length,1);assert.match(s.out[0].text,/Đến hạn/)
 s.out=[]
 assert.equal(nextWake(s),zero+30000)
 tick(s,zero+30000);tick(s,zero+30100)
 assert.equal(s.out.length,1)
 assert.equal(s.nextDaily,nextHour(zero,18)+86400000)
 receive(s,event('/huy'),zero+30500,base)
 assert.equal(s.daily,false);assert.equal(s.alerts,false)
})
test('Task review from Zalo and web with resubmission',()=>{
 const s=paired()
 for(const c of ['viec Kiểm tra A1 | Hà','nhan 1','xong 1 Lần đầu','tralai 1','xong 1 Đã sửa'])receive(s,event('/'+c),zero,base)
 assert.equal(s.jobs[0].phase,2);assert.equal(s.jobs[0].team,'Hà')
 assert.equal(s.jobs[0].result,'Đã sửa')
 apply(s,'approve',{id:1},zero+1)
 assert.throws(()=>apply(s,'take',{id:1},zero+2))
 assert.equal(s.jobs[0].phase,3)
})
test('End-to-end API with fake storage and mocked Zalo only',async t=>{
 const key=()=>randomBytes(32).toString('hex'),claim=key(),token=key()
 const env={AURORA_MASTER:key(),AURORA_CLAIM:createHash('sha256').update(claim).digest('hex')+'.'+(Date.now()+60000)}
 const db={async get(){return structuredClone(this.row)},async put(k,v){this.row=structuredClone(v)},async setAlarm(t){this.at=t},async getAlarm(){return this.at||null},async deleteAlarm(){this.at=null}}
 const office=new AuroraOffice({storage:db,blockConcurrencyWhile:fn=>fn()},env)
 const replacement=key(),other=key()
 let session='',hook='',target='',sent=[],reject=false
 const request=(path,data,cookie=session,extra={})=>office.fetch(new Request(base+'/api/'+path,{method:data?'POST':'GET',headers:{cookie,origin:base,'Content-Type':'application/json','X-Aurora':'office-v3',...extra},body:data&&JSON.stringify(data)}))
 const callback=data=>request('webhook',data,'',{'X-Bot-Api-Secret-Token':hook})
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(![token,replacement,other].some(k=>url.startsWith('https://bot-api.zaloplatforms.com/bot'+k+'/')))throw Error('Unexpected request')
  const arg=JSON.parse(options.body);let result
  switch(url.split('/').pop()){
   case 'getMe':result={id:url.includes(other)?'other':'bot',account_name:'QA'};break
   case 'getWebhookInfo':
    if(target===null||target==='')return Response.json({ok:false,error_code:404,description:'Not found'},{status:target===null?404:200})
    result={url:target};break
   case 'setWebhook':target=arg.url;hook=arg.secret_token;result={verification:{ok:(await callback({})).status===200}};break
   case 'sendMessage':if(reject)return Response.json({ok:false});sent.push(arg);result={message_id:'ok'};break
   case 'deleteWebhook':target='';result=true;break
   default:throw Error('Unexpected method')
  }
  return Response.json({ok:true,result})
 })
 assert.equal((await request('action',{op:'plane'})).status,401)
 const grant=await request('claim',{claim})
 assert.equal(grant.status,200)
 session=grant.headers.get('set-cookie').split(';')[0]
 assert.equal((await request('claim',{claim})).status,403)
 assert.equal((await request('connect',{token},session,{origin:'https://example.net'})).status,403)
 target=null
 assert.equal((await (await request('connect',{token})).json()).error,'rejected')
 assert.equal(target,null)
 assert.equal((await (await request('state')).json()).connectionIssue.method,'getWebhookInfo')
 target='https://elsewhere.test/'
 assert.equal((await (await request('connect',{token})).json()).error,'existing')
 target=''
 const s=await (await request('connect',{token,alerts:true})).json()
 assert.equal(s.connectionIssue,undefined)
 assert.equal(s.connected,true);assert.equal(target,base+'/api/webhook')
 assert(!JSON.stringify(db.row).includes(token))
 assert(!JSON.stringify(s).includes(hook))
 assert.equal((await request('webhook',event('/maybay',Date.now()),'')).status,403)
 await callback(event('/ghep '+s.code,Date.now()))
 assert.equal(db.row.peer,'owner')
 await office.alarm()
 assert.equal(sent[0].chat_id,'owner')
 const cmd=event('/tenlua',Date.now())
 await callback(cmd);await callback(cmd)
 assert.equal(db.row.jobs.length,1)
 reject=true;await office.alarm()
 assert.equal(db.row.out[0].n,1);assert(db.at>Date.now())
 db.row.out[0].at=Date.now();reject=false;await office.alarm()
 assert.equal(sent.length,2)
 const robot=event('/robot jobs',Date.now())
 await callback(robot);await callback(robot)
 await office.alarm()
 assert.equal(db.row.jobs.length,2)
 assert.match(sent.at(-1).text,/Đã nhận/)
 const wall=Date.now()
 t.mock.method(Date,'now',()=>wall+42000)
 await office.alarm()
 await office.alarm()
 assert.equal(sent.filter(m=>m.text.includes('AURORA 3D')).length,1)
 assert.equal(sent.at(-1).chat_id,'owner')
 assert.match(sent.at(-1).text,/quá hạn/)
 await callback(event('/web',Date.now()))
 const code=db.row.link.code
 assert.equal((await request('claim',{code},'')).status,200)
 assert.equal((await request('claim',{code},'')).status,403)
 const previous=hook,oldKey=db.row.bot.token.value
 assert.equal((await request('renew',{token:replacement},'')).status,401)
 assert.equal((await (await request('renew',{token:other})).json()).error,'botMismatch')
 assert.equal(hook,previous)
 const updated=await (await request('renew',{token:replacement})).json()
 assert.equal(updated.connected,true)
 assert.equal(updated.paired,true)
 assert.equal(db.row.peer,'owner')
 assert.equal(db.row.alerts,true)
 assert.notEqual(hook,previous)
 assert.notEqual(oldKey,db.row.bot.token.value)
 assert(!JSON.stringify(db.row).includes(replacement))
 assert(!JSON.stringify(updated).includes(replacement))
 assert.equal((await request('webhook',{},'',{'X-Bot-Api-Secret-Token':previous})).status,403)
 assert.equal((await callback({})).status,200)
 // Age a simulation in the private office while Zalo is temporarily unavailable.
 db.row.out=[]
 db.row.cityAlerts=true
 openStudio(db.row,Date.now()-120000)
 reject=true
 await office.alarm()
 assert.equal(db.row.projects[0].auto.zalo.status,'retry')
 assert.equal(db.row.out[0].study,db.row.projects[0].id)
 db.row.out[0].at=Date.now();reject=false
 await office.alarm()
 await office.alarm()
 assert.equal(db.row.projects[0].auto.zalo.status,'sent')
 const receipts=sent.filter(m=>m.text.startsWith('AURORA 13'))
 assert.equal(receipts.length,1)
 assert.equal(receipts[0].chat_id,'owner')
 await request('disconnect',{})
 assert(!target&&!db.row.peer&&!db.row.bot)
 await request('logout',{})
 assert.deepEqual(await (await request('state')).json(),{login:false})
})
