import test from 'node:test'
import assert from 'node:assert/strict'
import {apply,cityEvent,fresh,stock,view,tick,report} from '../cloud/jobs.mjs'
import {dispatch,officeView} from '../cloud/access.mjs'

const at=Date.parse('2026-12-27T01:00:00Z')
const unit=()=>({key:crypto.randomUUID(),title:'Máy bay A1',type:'plane',team:'Xưởng 06',state:'active',step:1,percent:5})
test('City delivery is idempotent across retries and never echoes back to the same 3D line',()=>{
 const s=fresh(),d=unit()
 cityEvent(s,d,at)
 cityEvent(s,{...d,step:3,percent:71},at+300)
 cityEvent(s,{...d,step:2,percent:32},at+310)
 assert.equal(s.jobs[0].city.percent,71)
 const done={...d,step:4,state:'done',detail:'Bàn giao A1'}
 cityEvent(s,done,at+400);cityEvent(s,done,at+450)
 cityEvent(s,{...d,step:5},at+500)
 assert.equal(s.jobs.length,1)
 assert.equal(s.jobs[0].phase,3)
 assert.equal(s.counts.plane,0)
 assert.equal(stock(s,0).available,1)
 assert.equal(view(s,at+500).cityMade.plane,1)
 apply(s,'plane',{},at+501)
 tick(s,at+54000)
 assert.equal(stock(s,0).onHand,2)
 assert.equal(s.counts.plane,1)
 assert.match(report(s,at+56000),/2 máy bay/)
})
test('A stopped simulation cannot be restarted by a late delivery and cannot fill real work',()=>{
 const s=fresh(),d=unit()
 cityEvent(s,d,at)
 assert.throws(()=>apply(s,'approve',{id:1},at+5))
 apply(s,'stopCity',{id:1},at+6)
 cityEvent(s,{...d,step:8,state:'done'},at+50)
 assert.equal(stock(s,0).onHand,0)
 assert.equal(s.jobs[0].city.state,'stopped')
 assert.throws(()=>cityEvent(s,{...d,key:'invalid'},at))
 assert.throws(()=>cityEvent(s,{...d,state:'edit'},at))
})
test('A person must submit their own work even if their avatar has completed a mission',()=>{
 const s=fresh()
 s.members=[{id:'NV001',name:'Lan',staff:7,enabled:true,rights:{take:true,submit:true},sessions:[]}]
 apply(s,'task',{title:'Đối soát',member:'NV001'},at)
 cityEvent(s,{...unit(),type:'mission',staff:7,team:'Lan',state:'done'},at+10)
 assert.equal(s.jobs.find(j=>j.member==='NV001').phase,0)
 assert.equal(officeView(s,at+10,'NV001').jobs.length,1)
 assert.throws(()=>dispatch(s,'NV001',{op:'stopCity',id:2},at+12))
 assert.equal(stock(s,0).onHand,0)
})
