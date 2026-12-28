import {watchOffice,trialState} from './live.js?v=14'
import {apply,stages,storeTrial,cityEvent,roundJobs} from './jobs.js?v=14'

const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const when=t=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'}).format(t)
const action=(k,title,id='')=>`<button type="button" class="secondary" data-work="${k}" data-job="${id}">${esc(title)}</button>`
const phase=j=>j.city?.state==='stopped'?'Đã dừng':stages[j.phase]
const role=v=>v?.me?.role
const identity=v=>v&&(role(v)||'demo')+':'+(v.world||v.me?.id)
const errorLabel={denied:'Quyền thực hiện đã thay đổi.',auth:'Phiên đã hết hạn. Đăng nhập lại trong văn phòng.',phase:'Việc đã chuyển bước. Vui lòng kiểm tra lại.',full:'Bảng đang đầy. Hãy xử lý bớt công việc.',stale:'Đã có bài nộp mới. Vui lòng xem lại.',account:'Hãy chọn tài khoản đang hoạt động.',due:'Hạn cần nằm trong 366 ngày tới.'}

async function request(path,data){
 const res=await fetch('/api/'+path,{method:data?'POST':'GET',body:data?JSON.stringify(data):null,
  keepalive:path==='city'&&!!data,headers:{'X-Aurora':'office-v3','Content-Type':'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)})
 const out=await res.json()
 if(!res.ok)throw Error(out.error||'offline')
 return out
}

export function connectCity(ui){
 let state,busy=false,reading=false,again=false,lastRead=0,connection='Đang kết nối…',mode='open',staff=null,query='',signature='',focusJob=0
 const events=watchOffice(poll,'city')
 const owner=()=>role(state)==='owner',member=()=>role(state)==='member',trial=()=>state&&!state.me
 const byId=id=>state?.jobs.find(j=>j.id===id)
 const assigned=j=>j.staff??j.city?.staff??(!j.member?ui.find(j.team):null)
 const forStaff=i=>state?.jobs.filter(j=>j.phase<3&&assigned(j)===i)||[]
 const desks=new Map()
 function updateLabel(){
  const n=state?.jobs.filter(j=>j.phase<3).length||0
  for(const id of ['workLabel','workTab']){
   const el=$(id)
   if(el)el.textContent=(id==='workTab'?'Việc':'Công việc web')+(n?' · '+n:'')
  }
  if($('linkState'))$('linkState').textContent=connection+(flushing||outbox.size?' · Đang gửi '+outbox.size:'')
  if($('shiftLabel'))$('shiftLabel').textContent=outbox.size?'Đang gửi '+outbox.size+' lệnh lên máy chủ':owner()?'24/7 · Đã đồng bộ':trial()?'Bản thử trên máy':connection
  if($('staffWork'))$('staffWork').textContent='Việc web · '+forStaff(+$('staffWork').dataset.staff).length
 }
 function draw(){
  updateLabel()
  if(!$('cityRows')||!state)return
  if($('dutyInfo'))$('dutyInfo').textContent=owner()?(state.duty?state.duty.name+' · '+(state.duty.person||state.duty.team)+' · '+state.duty.robot+' trực 24/7':'Máy chủ xử lý các lệnh đã nhận khi đóng web.'):trial()?'Bản thử chỉ chạy trên máy. Đăng nhập văn phòng để giao việc 24/7.':'Chỉ hiển thị việc được giao cho bạn.'
  const match=v=>String(v).toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
  const all=state.jobs.filter(j=>(staff===null||assigned(j)===staff)&&(!query||match([j.title,j.team,'#'+j.id].join(' ')).includes(match(query))))
  const list=all.filter(j=>mode==='all'||(mode==='open'?j.phase!==3:mode==='3d'?j.city||j.robotLab:mode==='2'?j.phase===2:j.phase===3))
  list.sort((a,b)=>(b.id===focusJob)-(a.id===focusJob)||b.id-a.id)
  const update=JSON.stringify([mode,focusJob,list,state.me?.rights])
  if(signature!==update){
   signature=update
   $('cityRows').innerHTML=list.map(j=>{
    const idx=assigned(j),person=Number.isInteger(idx)?ui.person(idx):null,access=state.me?.rights||{}
    const human=j.kind==='task',self=member()||!j.member
    const controls=[
     human&&self&&!j.phase&&(!member()||access.take)&&action('take','Nhận việc',j.id),
     human&&self&&j.phase===1&&(!member()||access.submit)&&action('submit','Nộp kết quả',j.id),
     human&&!member()&&j.phase===2&&action('approve','Xem và duyệt',j.id),
     human&&!member()&&j.phase===2&&action('return','Yêu cầu sửa',j.id),
     person&&action('locate','Tìm '+person.name,idx),
     j.end&&j.phase===1&&['plane','rocket'].includes(j.kind)&&owner()&&action('watch','Xem lắp ráp',j.kind==='plane'?0:1)
    ].filter(Boolean)
    const text=j.robotLab&&j.phase===1?' · '+Math.max(0,Math.min(99,Math.floor(100*(state.now-j.start)/(j.until-j.start))))+'%':j.city?.percent!=null?' · '+j.city.percent+'%':''
    return `<article class="wcJob ${focusJob===j.id?'wcFocus':''}" data-work-id="${j.id}">
     <div class="wcLine"><small>#${j.id} ${j.robotLab?'· Nghiên cứu 3D':j.city?.watch?'· Ca tự động':j.city?'· Mô phỏng':j.end?'· Dây chuyền':''}</small><b>${phase(j)}${text}</b></div>
     <h3>${esc(j.title)}</h3><p>${esc(j.team)}${j.due?' · Hạn '+when(j.due):''}</p>
     ${j.note?'<p>'+esc(j.note)+'</p>':''}
     ${j.result&&!j.city?'<p>Kết quả · '+esc(j.result)+'</p>':''}
     ${j.feedback?'<p>Cần sửa · '+esc(j.feedback)+'</p>':''}
     <div class="wcButtons">${controls.join('')}<a href="/office?tab=board&job=${j.id}" target="_blank" rel="noopener">${j.hasFile?'Mở bài và tệp':'Xem trên web'} ↗</a></div></article>`
   }).join('')||'<p>Chưa có công việc trong mục này.</p>'
  }
  $('wcCreate').hidden=member()
  $('wcTabs').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.job===mode)))
 }
 function show(id=0,who=null){
  staff=who;query='';focusJob=id;mode=id||who!==null?'all':'open';signature=''
  ui.modal('Công việc · Aurora Work',`<section id="wc">
   <div class="wcLine"><small id="linkState"></small><a href="/office?tab=overview" target="_blank" rel="noopener">Văn phòng ↗</a></div>
   ${staff!==null?'<div class="wcButtons"><b>'+esc(ui.person(staff)?.name)+'</b>'+action('reset','Tất cả nhân sự')+'</div>':''}
   <div id="dutyInfo"></div><div class="wcButtons" id="wcTabs">${[['open','Đang mở'],['2','Chờ duyệt'],['3d','Mô phỏng'],['3','Đã đóng'],['all','Tất cả']].map(([id,name])=>action('mode',name,id)).join('')}</div>
   <div class="wcLine"><input id="wcSearch" placeholder="Tên, mã việc, nhân sự…" aria-label="Tìm công việc"><div id="wcCreate" hidden>${action('new','＋ Giao việc')}</div></div>
   <div id="wcForm"></div><small id="wcNote" role="status"></small>
   <div id="cityRows" aria-live="polite">Đang tải công việc…</div>
  </section>`)
  $('wcSearch').oninput=e=>{query=e.target.value;focusJob=0;draw()}
  $('wc').onclick=click
  draw();poll()
 }
 function form(type,j){
  const account=state.accounts?.find(m=>staff!==null&&m.staff===staff)
  const team=staff!==null?ui.person(staff)?.name:'Điều phối'
  const options=(state.accounts||[]).map(m=>`<option value="${esc(m.id)}" ${account?.id===m.id?'selected':''}>${esc(m.name)} · ${esc(m.id)}</option>`).join('')
  const body=type==='new'?`<label>Công việc<input name="title" maxlength="96" required></label>
    <label>Người nhận<select name="member"><option value="">${esc(team)} · chỉ ghi tên</option>${options}</select></label>
    <label>Hạn theo giờ Việt Nam<input type="datetime-local" name="due"></label>
    <label>Yêu cầu<textarea name="note" maxlength="450"></textarea></label>`:
   type==='approve'?`<p>${esc(j.result)}${j.hasFile?' · Vui lòng kiểm tra tệp trên web trước khi duyệt.':''}</p>`:
   type==='take'?'':`<label>${type==='submit'?'Kết quả':'Yêu cầu chỉnh sửa'}<textarea required name="${type==='submit'?'result':'feedback'}" maxlength="${type==='submit'?440:240}"></textarea></label>`
  const label=({new:'Giao việc',approve:'Duyệt kết quả',take:'Nhận việc',submit:'Gửi duyệt',return:'Yêu cầu sửa'})[type]
  $('wcForm').innerHTML=`<form><b>${label}${j?' #'+j.id+' · '+esc(j.title):''}</b>${body}
    <div class="wcButtons"><button class="primary" type="submit">${label}</button>${action('cancel','Hủy')}</div></form>`
  const f=$('wcForm').querySelector('form')
  f.scrollIntoView({block:'nearest'})
  f.onsubmit=async e=>{
   e.preventDefault()
   if(busy)return
   const data=Object.fromEntries(new FormData(f))
   if(data.due)data.due=Date.parse(data.due+':00+07:00')
   const d={...data,op:type==='new'?'task':type,id:j?.id,team,reviewAt:j?.submitted}
   busy=true;f.querySelector('button').disabled=true
   try{
    if(trial()){
     const copy=trialState()
     apply(copy,d.op,d,Date.now(),'3D · Bản thử')
     storeTrial(copy)
    }else await request('action',{...d,cityActor:state.me.id,cityWorld:state.world})
    events.changed()
    mode='all';query='';$('wcSearch').value='';staff=null;focusJob=j?.id||0
    $('wcForm').replaceChildren();$('wcNote').textContent='Đã cập nhật công việc.'
   }catch(e){if($('wcNote'))$('wcNote').textContent=errorLabel[e.message]||'Không lưu được. Kiểm tra mạng hoặc mở lại công việc.'}
   finally{busy=false;f.querySelector('button').disabled=false;poll()}
  }
 }
 function click(e){
  const btn=e.target.closest('[data-work]')
  if(!btn||busy)return
  const {work,job}=btn.dataset
  if(work==='reset')return show()
  if(work==='locate')return ui.locate(+job)
  if(work==='watch')return ui.watch(+job)
  if(work==='cancel')return $('wcForm').replaceChildren()
  if(work==='mode'){mode=job;focusJob=0;draw();return}
  if(!state)return
  form(work,byId(+job))
 }

 const outbox=new Map(),refs=new WeakMap(),early=[]
 let flushing=false,account='',opening=true
 function stage(target,data){
  if(!state){
   if(opening&&early.length<100)early.push([target,data])
   return
  }
  if(member())return
  let entry=refs.get(target)
  if(!entry){
   const saved=typeof target.key==='string'&&/^[a-f0-9-]{36}$/.test(target.key)&&Number.isSafeInteger(target.step)&&target.step>=0
   if(saved&&target.scope!==account)return
   entry={key:saved?target.key:crypto.randomUUID(),step:saved?target.step:0,scope:account}
   refs.set(target,entry)
  }
  if(entry.scope!==account||entry.finished)return
  const value=JSON.stringify(data)
  if(value===entry.last)return
  entry.last=value
  entry.finished=['done','stopped'].includes(data.state)
  const event={...data,key:entry.key,step:++entry.step}
  if(['plane','rocket','heli','moon','supply'].includes(data.type))Object.assign(target,{key:event.key,step:event.step,scope:account})
  if(owner())ui.tracked(target,event)
  outbox.set(event.key,event)
  retain()
  updateLabel()
  flush()
 }
 function retain(){
  if(!owner())return
  try{
   const key='Aurora.queue.'+state.world
   if(!outbox.size)sessionStorage.removeItem(key)
   else sessionStorage.setItem(key,JSON.stringify([...outbox.values()]))
  }catch{}
 }
 async function flush(){
  if(flushing||!state||member()||!outbox.size)return
  const eventsToSend=[...outbox.values()].slice(0,3)
  while(eventsToSend.length>1&&new TextEncoder().encode(JSON.stringify(eventsToSend)).length>7400)eventsToSend.pop()
  let retry=200
  flushing=true
  try{
   if(trial()){
    const copy=trialState()
    if(copy.world!==state.world)throw Error('auth')
    for(const d of eventsToSend)cityEvent(copy,d,Date.now())
    storeTrial(copy)
   }else{
    await request('city',{events:eventsToSend,world:state.world})
    if(eventsToSend.some(d=>d.step===1))ui.notice('Máy chủ đã nhận nhiệm vụ 24/7')
   }
   for(const d of eventsToSend)if(outbox.get(d.key)===d)outbox.delete(d.key)
   retain();events.changed()
   poll()
  }catch(e){
   connection=errorLabel[e.message]||'Mất kết nối · Đang thử gửi lại'
   retry=8000
   if(['denied','auth'].includes(e.message))poll()
  }finally{
   flushing=false;updateLabel()
   if(outbox.size)setTimeout(flush,retry)
  }
 }
 async function poll(){
  if(reading||busy){again=true;return}
  reading=true
  try{
   let v=await request('city')
   if(v.login===false){
    const d=trialState()
    v={world:d.world,jobs:[...d.jobs,...roundJobs(d,Date.now())],accounts:[],now:Date.now()}
   }
   const changed=account!==identity(v)
   if(account&&changed){
    try{if(state.world)sessionStorage.removeItem('Aurora.queue.'+state.world)}catch{}
    outbox.clear()
    if($('wc'))ui.close()
    ui.world14?.(null);ui.clear()
   }
   const old=state
   account=identity(v)
   state=v;lastRead=Date.now()
   desks.clear()
   for(const j of v.jobs)if(j.phase<3){
    const index=assigned(j)
    if(Number.isInteger(index)&&!desks.has(index))desks.set(index,j)
   }
   if(owner()&&Number.isInteger(v.duty?.staff)&&!desks.has(v.duty.staff)){
    desks.set(v.duty.staff,{id:v.duty.robot,title:v.duty.task+' · '+v.duty.name})
   }
   if(owner()&&changed){
    try{
     const saved=JSON.parse(sessionStorage.getItem('Aurora.queue.'+v.world)||'[]')
     if(Array.isArray(saved))for(const data of saved)if(data?.key)outbox.set(data.key,data)
    }catch{}
    flush()
   }
   events.use(!!v.me)
   connection=(trial()?'Bản thử · Máy này':member()?v.me.name:'Văn phòng riêng')+' · '+when(v.now)
   ui.world14?.(v.city14)
   if(owner())ui.sync(v)
   else ui.sync(false)
   opening=false
   for(const [target,data] of early.splice(0))stage(target,data)
   if(!changed&&old&&!$('wc')){
    const modified=v.jobs.find(j=>{const before=old.jobs.find(k=>k.id===j.id);return !j.city&&(!before||before.phase!==j.phase||before.team!==j.team||before.title!==j.title)})
    if(modified)ui.notice('Việc #'+modified.id+' · '+phase(modified)+' · '+modified.title)
   }
   draw()
  }catch{
   connection='Ngoại tuyến · Chờ kết nối lại'
   ui.offline()
   updateLabel()
  }finally{reading=false;if(again){again=false;setTimeout(poll,240)}}
 }
 setInterval(()=>{
  if(!document.hidden&&(!events.connected||Date.now()-lastRead>15000))poll()
 },4000)
 window.addEventListener('focus',poll)
 window.addEventListener('offline',()=>{connection='Ngoại tuyến · Chờ kết nối lại';updateLabel()})
 poll()
 return {show,stage,poll,updateLabel,forStaff,firstFor:id=>desks.get(id)}
}
