import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,fresh,operations,stock,balance,receive} from '../cloud/jobs.mjs'
import {dispatch,officeView} from '../cloud/access.mjs'

const t=Date.parse('2026-12-27T08:00:00+07:00')
function office(){
 const s=fresh()
 const post=(op,d)=>apply(s,op,d,t)
 post('plan',{sku:3,minimum:2,workshop:3,price:700000})
 post('purchase',{sku:3,qty:10,price:600000,note:'Lô thử nghiệm'})
 post('handoff',{sku:3,qty:2,recipient:'Bàn giao nội bộ',amount:0})
 for(const title of ['Phân tích mây','Nhà kính Selene']){
  post('labCreate',{title,goal:'Khảo sát',requirements:'Bộ cảm biến',team:'Nghiên cứu',template:7,budget:10000000})
  post('labNeed',{id:s.projects[0].id,sku:3,qty:4})
 }
 const id=s.projects.at(-1).id
 post('labCost',{id,amount:750000,note:'Đo kiểm mẫu'})
 return {s,post,id}
}
test('Shared material plan respects handoffs, workshop, research order and safety stock',()=>{
 const {s,post,id}=office()
 let a=operations(s)
 assert.equal(a.parts[3].short,5)
 assert.equal(a.costs.estimate,3000000)
 assert.equal(a.labs[0].materials[0].allocated,1)
 assert.equal(a.labs[1].materials[0].allocated,4)
 assert.throws(()=>post('issue',{id:a.labs[0].id,qty:2,sku:3}),/quantity/)
 post('issue',{id,qty:4,sku:3})
 assert.equal(stock(s,3).available,4)
 assert.equal(operations(s).parts[3].short,5)
 assert.throws(()=>post('labNeed',{id,qty:2,sku:3}),/quantity/)
 post('purchase',{qty:5,price:500000,sku:3})
 a=operations(s)
 assert.equal(a.parts[3].short,0)
 assert.equal(a.costs.imports,8500000)
 assert.equal(a.costs.development,750000)
 assert.equal(balance(s),-9250000)
 post('voidEntry',{id:s.ledger[0].id,note:'Sai lô'})
 assert.equal(operations(s).parts[3].short,5)
 assert.equal(balance(s),-6750000)
 assert.throws(()=>post('voidEntry',{id:s.ledger.at(-1).id,note:'Đã cấp'}),/stock/)
 post('plan',{sku:4,price:0,minimum:4,workshop:1})
 assert.equal(operations(s).costs.unpriced,1)
})
test('Progress uses approved steps only. Acceptance requires all requested items',()=>{
 const {s,id,post}=office()
 const jobs=s.jobs.filter(j=>j.project===id)
 for(const [i,j] of jobs.entries()){
  post('take',{id:j.id});post('submit',{id:j.id,result:'Test'})
  assert.equal(operations(s).labs.at(-1).done,i)
  post('approve',{id:j.id})
 }
 assert.equal(operations(s).labs.at(-1).percent,100)
 assert.throws(()=>post('accept',{project:id}),/needs/)
 post('issue',{id,sku:3,qty:4})
 post('accept',{project:id})
 assert.equal(operations(s).labs.at(-1).closed,t)
 assert.throws(()=>post('labCost',{id,amount:1}),/missing/)
})
test('Read scopes do not grant financial data, unrelated tasks, writes or duties',()=>{
 const {s,id}=office()
 const m={id:'NV001',name:'An',enabled:true,sessions:[],rights:{}}
 s.members=[m]
 const read=()=>officeView(s,t,m.id)
 assert.equal(read().sections,undefined)
 m.rights={research:true}
 let a=read()
 assert.equal(a.sections.labs.length,2)
 assert.equal(a.sections.labs[0].budget,undefined)
 assert.equal(a.sections.parts,undefined)
 assert(!JSON.stringify(a).includes('600000'))
 m.rights={warehouse:true}
 a=read()
 assert.equal(a.sections.labs,undefined)
 assert.equal(a.sections.parts[3].short,5)
 assert.equal(a.sections.parts[3].price,undefined)
 assert.equal(a.sections.costs,undefined)
 m.rights.costs=true
 assert.equal(read().sections.costs.development,750000)
 for(const op of ['labEdit','plan','labNeed','issue','purchase','labCost','autoJob','approve'])assert.throws(()=>dispatch(s,m.id,{op,id},t),/denied/)
 m.rights={}
 assert.equal(read().sections,undefined)
 m.enabled=false
 assert.throws(read,/denied/)
})
test('No purchase on invalid input and only paired Zalo reads business summaries',()=>{
 const {s,post}=office()
 const before=balance(s),count=s.moves.length
 for(const price of [-1,0,0.1,1e12,'foo'])assert.throws(()=>post('purchase',{sku:3,qty:3,price}))
 assert.equal(balance(s),before);assert.equal(s.moves.length,count)
 Object.assign(s,{bot:{connected:true},uid:'qa',peer:'private',since:t})
 function ask(text,who='qa'){return receive(s,{event_name:'message.text.received',message:{text,date:t,message_id:crypto.randomUUID(),from:{id:who,is_bot:false},chat:{chat_type:'PRIVATE',id:'private'}}},t)}
 assert.equal(ask('/chiphi','other'),false)
 ask('/thieu');assert.match(s.out.at(-1).text,/thiếu 5/)
 ask('/nghiencuu');assert.match(s.out.at(-1).text,/Nhà kính Selene/)
 ask('/chiphi');assert.match(s.out.at(-1).text,/750.000/)
})
