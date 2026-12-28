import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,fresh,stock,balance,paid,view,ready,tick,nextWake,receive,templates} from '../cloud/jobs.mjs'
const t=Date.parse('2026-12-27T10:00:00+07:00')
function sample(){
 const s=fresh()
 const act=(op,data={})=>apply(s,op,data,t)
 return {s,act}
}
test('A v3 office gains sections without changing existing work, keys or counts',()=>{
 const {s,act}=sample()
 for(const k of ['serial','projects','messages','posts'])delete s[k]
 const world=s.world
 s.keys=[{id:'private'}];s.bot={token:'hidden',name:'MyBot'};s.counts.plane=3
 act('task',{title:'Kiểm tra'})
 const v=view(s,t)
 assert.equal(v.jobs.length,1);assert.equal(v.world,world)
 assert.equal(stock(v,0).onHand,3);assert.equal(v.projects.length,0)
 assert(!('keys' in v));assert(!JSON.stringify(v).includes('hidden'))
 assert.equal(s.keys[0].id,'private')
})
test('All templates create ordered steps, require review, support changes and acceptance',()=>{
 assert.equal(templates.length,11)
 for(const [i,template] of templates.entries()){
  const {s,act}=sample()
  act('project',{title:'QA',template:i,due:t+3600000})
  const project=s.projects[0].id
  assert.equal(s.jobs.length,template[2].length)
  assert.equal(s.jobs[0].due,t+3600000)
  assert.throws(()=>act('accept',{project}),/phase/)
  for(const j of s.jobs){
   const id=j.id
   act('edit',{id,title:j.title,team:'Lan Chi',urgent:true})
   act('take',{id})
   assert.throws(()=>act('submit',{id,result:'Test',url:'javascript:void(0)'}),/url/)
   act('submit',{id,result:'V1',url:'https://example.org/'})
   act('return',{id,feedback:'Vui lòng sửa'})
   assert.equal(j.returns,1)
   act('submit',{id,result:'V2'})
   act('approve',{id})
   assert.equal(j.result,'V2')
  }
  act('accept',{project});assert.equal(s.projects[0].closed,t)
  assert.throws(()=>act('task',{title:'Việc sau nghiệm thu',project}),/missing/)
 }
})
test('Template capacity check does not partially create a project',()=>{
 const {s,act}=sample()
 for(let i=0;i<47;i++)act('task',{title:'test'})
 assert.throws(()=>act('project',{title:'test',template:1}),/full/)
 assert.equal(s.jobs.length,47);assert.equal(s.projects.length,0)
})
test('Reservations prevent overselling, cancellation releases stock, delivery is single-use',()=>{
 const {s,act}=sample()
 act('heli');tick(s,t+14000)
 act('handoff',{sku:2,qty:1,recipient:'H'})
 const id=s.handoffs[0].id
 assert.deepEqual(stock(s,2),{produced:1,onHand:1,reserved:1,available:0})
 assert.throws(()=>act('out',{sku:2,qty:1,note:'QA'}),/stock/)
 assert.throws(()=>act('handoff',{sku:2,qty:1,recipient:'H2'}),/stock/)
 act('dismiss',{id})
 assert.equal(stock(s,2).available,1)
 assert.throws(()=>act('deliver',{id}),/phase/)
 act('handoff',{sku:2,qty:1,recipient:'H2'})
 const next=s.handoffs[0].id
 act('deliver',{id:next});assert.throws(()=>act('deliver',{id:next}),/phase/)
 assert.equal(stock(s,2).onHand,0);assert.equal(s.counts.heli,1)
})
test('Partial receipts, excess prevention, reversal with reason and linked debt',()=>{
 const {s,act}=sample()
 act('sku',{title:'Linh kiện'})
 assert.throws(()=>act('sku',{title:'linh kiện'}),/duplicate/)
 const sku=s.catalog.length-1
 act('in',{sku,qty:10,note:'A'})
 act('handoff',{sku,qty:7,recipient:'Lan',amount:1000000})
 const h=s.handoffs[0],id=h.id
 assert.throws(()=>act('collect',{id,amount:1}),/debt/)
 act('deliver',{id})
 act('collect',{id,amount:450000})
 assert.throws(()=>act('collect',{id,amount:550001}),/debt/)
 act('collect',{id,amount:550000})
 act('expense',{note:'Phụ tùng',amount:200000})
 assert.equal(balance(s),800000);assert.equal(paid(s,h),h.amount)
 const entry={id:s.ledger[1].id,note:'Sai số tiền'}
 act('voidEntry',entry);assert.throws(()=>act('voidEntry',entry),/phase/)
 assert.equal(balance(s),250000);assert.equal(paid(s,h),450000)
 for(const amount of [-2,0,1000000000001,1.5])assert.throws(()=>act('income',{note:'x',amount}),/amount/)
 assert.equal(stock(s,sku).onHand,3)
})
test('Posting reminders fire once and never publish content',()=>{
 const {s,act}=sample()
 s.peer='owner';s.bot={name:'sample'};s.alerts=true
 act('post',{title:'Kênh 1',due:t+5000});act('post',{title:'Kênh 2',due:t+4000})
 act('cancelPost',{id:s.posts[0].id})
 assert.equal(nextWake(s),t+5000)
 tick(s,t+6000);tick(s,t+6100)
 assert.equal(s.out.length,1);assert.equal(s.posts[0].done,0)
 act('posted',{id:s.posts[0].id})
 assert.throws(()=>act('posted',{id:s.posts[0].id}),/phase/)
})
test('Private bot extensions read totals or add an internal note once',()=>{
 const {s,act}=sample();ready(s)
 s.peer=s.uid='owner';s.bot={name:'sample'};s.since=t
 act('income',{note:'A',amount:10000})
 for(const text of ['/kho','/quy','/duan','/lich','/tin Họp nhóm']){
  const msg={event_name:'message.text.received',message:{date:t,message_id:text,from:{id:'owner',is_bot:false},chat:{id:'owner',chat_type:'PRIVATE'},text}}
  assert(receive(s,msg,t,'https://example.org'));assert(!receive(s,msg,t,'https://example.org'))
 }
 assert.equal(s.messages[0].note,'Họp nhóm');assert.equal(s.out.length,5)
})
