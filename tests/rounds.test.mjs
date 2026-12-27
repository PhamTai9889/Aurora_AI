import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,wakeDuty,tick,apply,nextWake,view,receive,roundJobs} from '../cloud/jobs.mjs'
import {officeView} from '../cloud/access.mjs'
const start=Date.parse('2026-12-27T21:58:00+07:00'),m=60000
test('Existing offices acquire live recurring projects without synthetic ledger entries or human approvals',()=>{
 const s=fresh()
 apply(s,'task',{title:'Nhân viên làm riêng'},start-100)
 apply(s,'plan',{sku:3,minimum:4,workshop:1,price:35000},start)
 const before=structuredClone([s.jobs,s.ledger,s.moves,s.projects,s.seq,s.counts])
 s.duty={on:true,history:[],notes:[],next:start+2*m}
 wakeDuty(s,start)
 const jobs=view(s,start+30000).jobs.filter(j=>j.city?.watch)
 assert.equal(jobs.length,4)
 assert.equal(new Set(jobs.map(j=>j.id)).size,4)
 assert.equal(jobs[0].city.percent,12)
 assert.equal(nextWake(s),start+m)
 for(let i=1;i<=20;i++){tick(s,start+i*m/2);tick(s,start+i*m/2)}
 const {a1,stock,jobs:r,shift}=s.duty.rounds
 assert.deepEqual([a1,stock,r,shift].map(v=>v.past.length),[2,1,1,1])
 assert.match(stock.past[0].text,/175\.000/)
 assert.equal(stock.stage,2)
 assert.equal(s.duty.current.name,'Ca đêm')
 assert.deepEqual([s.jobs,s.ledger,s.moves,s.projects,s.seq,s.counts],before)
 assert.equal(s.out.length,0)
 assert.throws(()=>apply(s,'approve',{id:jobs[0].id},start+10*m))
 assert.throws(()=>apply(s,'stopCity',{id:jobs[0].id},start+10*m))
})
test('Delay, duplicate alarm and pause create no phantom results. History is bounded',()=>{
 const s=fresh()
 wakeDuty(s,start)
 tick(s,start+100*m);tick(s,start+100*m)
 assert.equal(s.duty.rounds.shift.past.length,1)
 apply(s,'duty',{on:false},start+100*m)
 assert.equal(nextWake(s),0)
 assert.equal(view(s,start+101*m).jobs.length,0)
 tick(s,start+400*m)
 apply(s,'duty',{on:true},start+400*m)
 assert.equal(s.duty.rounds.shift.past.length,1)
 assert.equal(nextWake(s),start+401*m)
 for(let i=1;i<=96;i++)tick(s,start+(400+i)*m)
 assert(Object.values(s.duty.rounds).every(r=>r.past.length===6))
 assert.equal(s.jobs.length,0)
 assert.equal(roundJobs(s,start+496*m).length,4)
})
test('Owner sees the same four stations in private Zalo and on web. Employees never receive them',()=>{
 const s={...fresh(),bot:{connected:true},peer:'owner',uid:'user',since:start,alerts:true,members:[{id:'NV001',name:'An',enabled:true,rights:{},sessions:[]}]}
 wakeDuty(s,start)
 const member=officeView(s,start,'NV001')
 assert.equal(member.jobs.length,0)
 assert.equal(member.duty,undefined)
 const event={event_name:'message.text.received',message:{text:'/duan',date:start,message_id:'m1',from:{id:'user',is_bot:false},chat:{id:'owner',chat_type:'PRIVATE'}}}
 receive(s,event,start)
 assert.equal(s.out.length,1)
 for(const j of roundJobs(s,start))assert(s.out[0].text.includes(j.title))
})
