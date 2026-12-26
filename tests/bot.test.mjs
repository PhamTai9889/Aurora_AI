import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Bot} from '../bridge/bot.mjs'
import {localServer} from '../bridge/server.mjs'
delete process.env.ZALO_BOT_TOKEN
const fake='simulated-token-for-test-only'
const event=(text,user='one',id='m1')=>({event_name:'message.text.received',message:{date:Date.now(),message_id:id,chat:{id:user,chat_type:'PRIVATE'},from:{id:user,is_bot:false},text}})
test('Private pairing, deduplication, confirmation and expiry',async()=>{
 const sent=[],bot=new Bot(async(t,op,d)=>{
  if(op==='sendMessage')sent.push(d)
  return {ok:true,result:op==='getMe'?{account_name:'Bot Test',id:'test'}:{}}
 })
 const pair=await bot.start(fake,false)
 assert(!JSON.stringify(pair).includes(fake))
 bot.receive(event('/ghep 0'));assert.equal(bot.stage,'pair')
 const group=event('/ghep '+pair.code,'one','group');group.message.chat.chat_type='GROUP'
 bot.receive(group);assert.equal(bot.stage,'pair')
 bot.receive(event('/ghep '+pair.code,'one','m2'));assert.equal(bot.stage,'on')
 bot.receive(event('/maybay','stranger','m3'));assert.equal(bot.queue.length,0)
 bot.receive(event('/phong','one','m4'));assert.equal(bot.queue.length,0)
 bot.receive(event('/maybay','one','m5'));bot.receive(event('/maybay','one','m5'))
 const q=bot.take('screen')
 assert.equal(q.op,'plane');assert.equal(bot.take('other'),null)
 assert.equal((await bot.action({op:'verify',client:'other',id:q.id})).valid,false)
 await bot.action({op:'ack',id:q.id,client:'screen',ok:true})
 assert.equal(bot.take('screen'),null)
 await bot.action({op:'event',client:'screen',kind:'plane'});assert.equal(sent.length,1)
 await bot.action({op:'options',alerts:true})
 await bot.action({op:'event',client:'screen',kind:'plane'});assert.equal(sent.length,2)
 assert(sent.every(v=>v.chat_id==='one'))
 bot.stop();assert.equal(bot.token,'');assert.equal(bot.chat,'')
 const fresh=await bot.start(fake,false);bot.pairBy=Date.now()-1;bot.receive(event('/ghep '+fresh.code));assert.equal(bot.stage,'pair');bot.stop()
})
test('Refuse a bot that has an existing webhook',async()=>{
 const bot=new Bot(async()=>({ok:true,result:{id:'abc',url:'https://example.org'}}))
 await assert.rejects(bot.start(fake,false),/webhook/);assert.equal(bot.token,'')
})
test('Local HTTP origin and file allowlist',async t=>{
 const s=localServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));t.after(()=>s.close())
 const root='http://127.0.0.1:'+s.address().port
 assert.equal((await fetch(root+'/bridge/bot.mjs')).status,404)
 assert.equal((await fetch(root+'/api/zalo',{method:'POST'})).status,403)
 assert.equal((await fetch(root+'/')).status,200)
})
