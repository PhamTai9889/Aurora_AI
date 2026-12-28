import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,view,apply,tick,openStudio,wakeDuty,receive,nextWake} from '../cloud/jobs.mjs'
import {init14,view14,city14,choose14,ask14,summary14} from '../cloud/ultimate.mjs'
import {officeView,dispatch} from '../cloud/access.mjs'

const at=Date.parse('2026-12-28T07:30:00+07:00')
function setup(start=true){
 const s={...fresh(),bot:{connected:true},peer:'private',uid:'u1',alerts:true,cityAlerts:true,since:at}
 wakeDuty(s,at);init14(s,at)
 if(start)openStudio(s,at)
 return s
}
const run=(s,d,t=at)=>apply(s,'ultimate',d,t)
const chat=(s,text,t=at,id=crypto.randomUUID(),peer='private')=>receive(s,{event_name:'message.text.received',message:{date:t,message_id:id,text,chat:{id:peer,chat_type:'PRIVATE'},from:{id:'u1',is_bot:false}}},t,'https://test.invalid')
test('U14 · Acquires a contract, issues supplies, pays simulated staff once, ships and reports',()=>{
 const s=setup(),u=s.u14
 assert.deepEqual(u.stock,[15,15,11])
 assert.equal(u.cash,25000-728)
 assert.equal(u.expense,728)
 s.handoffs.push({sku:0,qty:1,status:'open'})
 assert.equal(view(s,at).u14.available[0],0)
 s.handoffs.pop()
 assert.equal(nextWake(s),at+20000)
 tick(s,at+45000);tick(s,at+110000);tick(s,at+110000)
 assert.equal(s.counts.plane,1)
 assert.equal(u.cash,25180)
 assert.equal(u.history.filter(h=>h.scene==='line-0'&&h.span===53000).length,1)
 assert.equal(u.freight.length,1)
 assert.equal(u.crew[2].cycles,1)
 tick(s,at+200000);tick(s,at+200000)
 assert.equal(u.transport,1)
 assert.match(s.out[0].text,/728 CR/)
 assert.equal(s.out.length,1)
 assert.equal(s.ledger.length+s.moves.length,0)
 assert.equal(view(s,at+200000).u14.completed[0],1)
})
test('U14 · Zalo private intent, duplicate suppression, batch, delayed retries and battery cycles',()=>{
 const s=setup()
 assert(!chat(s,'Sản xuất 2 máy bay',at,'1','stranger'))
 assert(chat(s,'Giao cho đội robot sản xuất 3 máy bay mô phỏng',at,'2'))
 assert(!chat(s,'Giao cho đội robot sản xuất 3 máy bay mô phỏng',at,'2'))
 assert.equal(s.u14.queue.length,3)
 for(let i=0;i<4;i++){
  tick(s,at+115000*i+110000)
  tick(s,at+115000*i+115000)
 }
 assert.equal(s.counts.plane,4)
 assert.equal(s.u14.queue.length,0)
 assert.equal(s.u14.crew[2].service,'Sạc pin')
 assert(s.u14.offers.length>0)
 const p=s.u14.offers[0]
 assert(chat(s,'/chapnhan P'+p.id,at+470000))
 assert.equal(p.state,'approved')
 assert.throws(()=>run(s,{task:'decision',id:p.id,yes:true},at+470001))
 const q=s.u14.stock[p.sku]
 tick(s,at+600000)
 assert.equal(s.u14.stock[p.sku],q+p.qty)
 assert.equal(s.u14.crew[2].battery,100)
 assert.equal(s.ledger.length,0)
 assert.match(ask14(s,'Cho tôi xem camera xưởng 06',at,'https://x.test'),/line-0/)
 assert.match(ask14(s,'Nhân viên nào đang rảnh?',at),/R-01/)
 assert.match(summary14(s,at),/Lương/)
})
test('U14 · A stock shortage waits for a private approval and a shipment, then restarts once',()=>{
 const s=setup(false)
 s.u14.stock[0]=0
 openStudio(s,at)
 assert.equal(s.studio.project,0)
 assert.equal(s.u14.offers.length,1)
 const id=s.u14.offers[0].id
 run(s,{task:'decision',id,yes:true})
 tick(s,at+59000)
 assert.equal(s.studio.project,0)
 tick(s,at+60000)
 assert(s.studio.project)
 assert.equal(s.projects[0].auto.sim.amount,728-3*80)
 tick(s,at+171000)
 assert.equal(s.counts.plane,1)
 assert.equal(s.u14.cash,25000-18*80-488+908)
})
test('U14 · Budget caps, demand and rejection cannot trigger duplicate billing',()=>{
 const s=setup(false)
 s.u14.limit=5;s.u14.policy='demand';s.u14.target=[0,10,0]
 openStudio(s,at)
 assert.equal(choose14(s,'heli'),'rocket')
 assert.equal(s.u14.cash,25000)
 assert.equal(s.studio.project,0)
 const p=s.u14.offers[0]
 run(s,{task:'decision',id:p.id,yes:false})
 assert.equal(s.studio.project,0)
 run(s,{task:'policy',policy:'demand',limit:1000,target:[0,10,0]})
 assert.equal(s.projects[0].auto.kind,'rocket')
 assert.equal(s.u14.expense,778)
 assert.equal(s.u14.income,0)
})
test('U14 · Selene, tourism, manual operations, retention and privacy',()=>{
 const s=setup()
 run(s,{task:'tour',index:1,seats:4})
 assert.throws(()=>run(s,{task:'tour',index:0,seats:18}))
 run(s,{task:'dispatch',index:3,qty:1})
 run(s,{task:'weather',mode:'rain'})
 tick(s,at+3600000)
 assert.deepEqual(s.u14.modules,[0])
 assert.equal(s.u14.tickets[0].done,at+180000)
 assert.equal(s.u14.income,908+180)
 const publicWorld=city14(s.u14)
 assert.equal(publicWorld.weather,'rain')
 assert(!publicWorld.cash&&!publicWorld.entries&&!publicWorld.offers)
 assert(view14(s,at+90000000).history.every(e=>e.at===at+3600000))
 assert.equal(view14(s,at+90000001).history.length,0)
 assert(!('u14' in officeView({...s,members:[{id:'a',enabled:true,rights:{}}]},at,'a')))
})
test('U14 · Least privilege for crew leads and lunar crews, including revoked rights',()=>{
 const s=setup()
 const m={id:'NV001',enabled:true,rights:{flight:true}}
 s.members=[m]
 const issue=d=>dispatch(s,m.id,{op:'ultimate',...d},at)
 assert.throws(()=>issue({task:'decision',id:1,yes:true}))
 assert.throws(()=>issue({task:'dispatch',index:0,qty:1}))
 issue({task:'dispatch',index:3,qty:1})
 assert(!officeView(s,at,m.id).u14)
 assert.equal(officeView(s,at,m.id).progress.transit,1)
 m.rights={lead:true}
 assert.throws(()=>issue({task:'batch',qty:2,kind:'plane'}))
 issue({task:'batch',qty:1,kind:'heli'})
 assert.deepEqual(s.u14.queue,['heli'])
 m.enabled=false
 assert.throws(()=>issue({task:'batch',qty:1,kind:'plane'}))
})
test('U14 · Existing simulations keep their project and office ledger through migration',()=>{
 const s=fresh()
 wakeDuty(s,at);openStudio(s,at)
 const project=s.studio.project
 s.ledger.push({id:1,value:11000})
 init14(s,at+20000);tick(s,at+190000)
 assert.equal(s.studio.last.id,project)
 assert.equal(s.u14.cash,25000)
 assert.equal(s.ledger[0].value,11000)
 assert.equal(s.counts.plane,1)
})
