import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,openStudio,apply,view,stock,tick,wakeDuty,operations,nextWake,receive} from '../cloud/jobs.mjs'
import {officeView,dispatch} from '../cloud/access.mjs'
const at=Date.parse('2026-12-28T08:00:00+07:00')
function example(){
 const s={...fresh(),bot:{connected:true},peer:'owner',uid:'u1',alerts:true,cityAlerts:true,since:at}
 wakeDuty(s,at);openStudio(s,at)
 return s
}
test('Research advances into a real factory order and only one private final report',()=>{
 const s=example(),p=s.projects[0]
 assert.equal(s.jobs.length,4)
 assert.equal(nextWake(s),at+20000)
 assert.equal(operations(s).labs[0].done,0)
 tick(s,at+20000)
 assert.equal(operations(s).labs[0].done,1)
 tick(s,at+45000)
 assert.equal(operations(s).labs[0].done,2)
 assert.equal(s.jobs.find(j=>j.phase===1).kind,'plane')
 assert.equal(p.auto.trial.count,3)
 assert(p.auto.trial.one>p.auto.trial.two)
 assert.equal(nextWake(s),at+60000)
 tick(s,at+60000);tick(s,at+90000)
 assert.equal(nextWake(s),at+98000)
 assert.equal(s.out.length,0)
 tick(s,at+98000);tick(s,at+98000)
 assert.equal(stock(s,0).onHand,1)
 assert.equal(operations(s).labs[0].done,3)
 assert.equal(s.out.length,0)
 assert.equal(nextWake(s),at+110000)
 tick(s,at+110000);tick(s,at+110000)
 assert.equal(s.out.length,1)
 assert.equal(s.out[0].peer,'owner')
 assert.match(s.out[0].text,/DA1[^]*A1[^]*Chờ trung bình/)
 assert.equal(p.closed,at+110000)
 assert.equal(operations(s).labs[0].percent,100)
 assert.equal(s.counts.plane,1)
 assert.equal(s.moves.length+s.ledger.length,0)
 assert.equal(view(s,at+110000).studio.completed,1)
})
test('Rotation, delayed alarms, muted notifications, preservation of manual work and fixed history size',()=>{
 const s=example()
 s.cityAlerts=false
 apply(s,'project',{template:0,title:'Việc thật'},at+1000)
 const manual=s.projects[0],jobs=structuredClone(s.jobs.filter(j=>!j.robotLab))
 for(let i=0;i<12;i++){
  const t=at+i*480*60000
  tick(s,t);tick(s,t+120000);tick(s,t+125000)
  assert.equal(s.studio.completed,i+1)
 }
 assert.deepEqual(s.counts,{plane:4,rocket:4,heli:4,supply:0})
 assert.equal(s.out.length,0)
 assert.equal(s.projects.length,10)
 assert.equal(s.jobs.filter(j=>j.robotLab).length,36)
 assert.deepEqual(s.jobs.filter(j=>!j.robotLab),jobs)
 assert(!manual.closed)
 assert.equal(stock(s,1).onHand,4)
 assert.equal(s.ledger.length,0)
})
test('Pausing future starts lets in-flight work finish. Explicitly starting one job is idempotent while busy',()=>{
 const s=example()
 const id=s.projects[0].id
 assert.throws(()=>apply(s,'task',{project:id,title:'Fake'},at))
 assert.throws(()=>apply(s,'labCost',{id,amount:30,note:'x'},at))
 assert.throws(()=>apply(s,'accept',{project:id},at))
 assert.throws(()=>apply(s,'prototype',{kind:'rocket'},at))
 apply(s,'studio',{on:false,minutes:60,choice:'heli'},at+3000)
 tick(s,at+7200000)
 assert.equal(s.studio.completed,1)
 assert.equal(s.studio.project,0)
 apply(s,'prototype',{kind:'rocket'},at+7201000)
 assert.throws(()=>apply(s,'prototype',{kind:'rocket'},at+7201001))
 tick(s,at+7400000)
 assert.equal(s.counts.rocket,1)
 assert.equal(s.out.length,2)
 assert.match(s.out[1].text,/AU 07/)
 apply(s,'studio',{on:true,minutes:60,choice:'heli'},at+7401000)
 tick(s,at+7501000)
 assert.equal(s.counts.heli,1)
 assert.equal(s.out.length,3)
 assert.match(s.studio.last.report,/Bãi H/)
})
test('Employee read permissions exclude the controller, private reports and admin actions',()=>{
 const s=example()
 s.members=[{id:'NV001',enabled:true,name:'An',sessions:[],rights:{}}]
 assert.equal(officeView(s,at,'NV001').studio,undefined)
 assert.equal(officeView(s,at,'NV001').jobs.length,0)
 assert.throws(()=>dispatch(s,'NV001',{op:'studio',on:true,minutes:60,choice:'rocket'},at))
 s.members[0].rights.research=true
 const d=officeView(s,at,'NV001')
 assert.equal(d.sections.labs[0].automated,true)
 assert.equal(d.sections.labs[0].budget,undefined)
 assert.equal(d.studio,undefined)
 tick(s,at+120000)
 const event={event_name:'message.text.received',message:{text:'/duan',date:at+120000,message_id:'q',from:{id:'u1',is_bot:false},chat:{id:'owner',chat_type:'PRIVATE'}}}
 receive(s,event,at+120000)
 assert.match(s.out.at(-1).text,/Gần nhất · DA1/)
})
test('Queue uses the next available slot and never creates a second batch for a delayed callback',()=>{
 const s=fresh()
 wakeDuty(s,at)
 apply(s,'plane',{},at)
 apply(s,'plane',{},at)
 openStudio(s,at)
 assert.equal(s.projects[0].auto.line,at+106000)
 tick(s,at+172800000)
 assert.equal(s.counts.plane,3)
 assert.equal(s.studio.completed,1)
 assert.equal(s.studio.project,0)
 assert(s.studio.next>at+172800000)
})

test('Report history distinguishes a muted, unpaired, cancelled or backlogged report',()=>{
 for(const reason of ['off','unpaired','full','cancelled']){
  const s=example()
  if(reason==='off')s.cityAlerts=false
  if(reason==='unpaired')s.peer=null
  if(reason==='full')s.out=Array.from({length:32},()=>({at:at+200000}))
  tick(s,at+120000)
  if(reason==='cancelled'){
   assert.equal(s.projects[0].auto.zalo.status,'queued')
   apply(s,'prefs',{alerts:false,cityAlerts:false,shiftAlerts:false,daily:false,hour:18},at+120000)
   assert.equal(s.out.length,0)
  }
  assert.equal(s.projects[0].auto.zalo.status,reason)
 }
})
