import {test} from 'node:test'
import assert from 'node:assert/strict'
import answer from '../assets/miu.js'
import {balance,stock,paid} from '../cloud/jobs.mjs'

const now=Date.parse('2026-12-27T00:05:00+07:00')
const work={id:7,title:'Thiết kế ảnh bìa',team:'Minh Anh',phase:1,due:now+900000}
const old={id:1,title:'Kiểm tra đèn đáp',team:'Tổ trực',phase:0,due:now-600000}
const state={jobs:[work,old],projects:[],handoffs:[],ledger:[{value:150000},{value:-20000},{value:9000,voided:1}]}
const api={clock:()=>now,read:()=>state,balance,stock,paid}
const worker={...api,read:()=>({me:{role:'member',rights:{take:true,submit:false}},jobs:[work]})}

test('Miu uses local Vietnam dates, handles Vietnamese accents and ranks overdue tasks',()=>{
 assert.match(answer('Miu ơi, việc nào quá hạn?',api)[0],/#1 · Kiểm tra/)
 assert.equal(answer('/homnay',api)[2],7)
 assert.equal(answer('viec nao tre han',api)[2],1)
 assert.match(answer('/uutien',api)[0],/#1[\s\S]*#7/)
 assert.equal(answer('Tìm ảnh bìa',api)[2],7)
})
test('Miu answers follow-up questions using the current snapshot and keeps roles separate',()=>{
 const [msg,key,job]=answer('/viec 7',api)
 assert.match(msg,/Thiết kế ảnh bìa/)
 assert.equal(key,'job')
 assert.match(answer('Ai phụ trách?',api,job)[0],/Minh Anh/)
 assert.match(answer('Hạn khi nào?',worker,1)[0],/không tìm thấy/)
 for(const q of ['/quy','tồn kho','bàn giao','/kho','Zalo Bot','công nợ'])assert.match(answer(q,worker)[0],/không có quyền/)
 assert.match(answer('Cách nộp kết quả',worker)[0],/chưa được cấp quyền/)
 assert.match(answer('/quy',api)[0],/130.000/)
 assert.match(answer('/trogiup',worker)[0],/trangthai/)
 assert.doesNotMatch(answer('/trogiup',worker)[0],/quy|kho/)
})
test('Miu provides instructions only on the landing page and cannot execute write commands',()=>{
 assert.equal(answer('Làm sao đăng nhập?',{})[1],'accounts')
 assert.equal(answer('/trangthai',{})[1],'overview')
 const before=structuredClone(state)
 for(const q of ['/duyet 7','/xong 7 kết quả','/maybay','/nhan 1','/viec 7','/lichsu','/quy'])answer(q,api)
 assert.deepEqual(state,before)
})
