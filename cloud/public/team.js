import {supplies,study,costBook} from './lab.js?v=9'
import {directory} from './staff.js'
const $=id=>document.getElementById(id)
const e=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const btn=(op,label,id='',css='')=>`<button type="button" class="${css}" data-team="${op}" data-key="${e(id)}">${label}</button>`
const chip=(txt,i=0)=>`<span class="chip p${i}">${e(txt)}</span>`
const when=t=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(t)
const stages=['Chờ nhận','Đang làm','Chờ duyệt','Hoàn tất']
const fileLink=j=>j?.file?`<a class="plain attachment" download href="/api/file?id=${encodeURIComponent(j.file.id)}">↓ ${e(j.file.name)} · ${Math.ceil(j.file.size/1000)} KB</a>`:''
const urlLink=j=>j?.url&&/^https:\/\//.test(j.url)?`<a class="plain" target="_blank" rel="noopener noreferrer" href="${e(j.url)}">Mở liên kết ↗</a>`:''
const rightsNames={lead:'Điều phối sản xuất mô phỏng, từng mẫu',flight:'Xem trạm và giao chuyến tiếp tế Selene',take:'Nhận việc',submit:'Nộp kết quả',comment:'Trao đổi trong việc',news:'Xem bảng tin chung',research:'Xem các đề tài, tiến độ và nhu cầu nghiên cứu',warehouse:'Xem tồn kho và nhu cầu xưởng',costs:'Xem chi phí, đơn giá và ngân sách nghiên cứu'}
const permissionList=m=>Object.keys(rightsNames).filter(k=>m.rights[k]).map(k=>rightsNames[k]).join(' · ')||'Chỉ xem việc được giao'
export function memberPicker(s,id){
 if(!s.accounts?.length)return ''
 return `<label for="assignee">Giao cho tài khoản</label><select name="member" id="assignee">
 <option value="">Chỉ ghi tên · không chia sẻ công việc</option>${s.accounts.filter(a=>a.enabled||a.id===id).map(a=>`<option value="${a.id}" ${a.id===id?'selected':''}>${a.id} · ${e(a.name)}${a.enabled?'':' · Đã khóa'}</option>`).join('')}</select>`
}
export function detailsFor(j,s){
 if(!j.member&&s.me?.role!=='member')return ''
 const prev=(j.versions||[]).slice().reverse().map(v=>`<div class="oldVersion"><small>${when(v.at)}</small><p class="rowText">${e(v.result)}</p>${urlLink(v)}${fileLink(v)}<p class="late">${e(v.feedback)}</p></div>`).join('')
 const thread=j.thread||[]
 return `<div class="intask">${j.member?chip(j.member,1):''}${fileLink(j)}
 ${prev?`<details><summary>Các bản trước (${j.versions.length})</summary>${prev}</details>`:''}
 ${thread.length?`<details><summary>Trao đổi (${thread.length}) · ${e(thread.at(-1).by)}</summary>${thread.map(m=>`<div class="oldVersion"><small>${e(m.by)} · ${when(m.at)}</small><p class="rowText">${e(m.text)}</p></div>`).join('')}</details>`:''}
 ${!j.closed&&(s.me?.role==='owner'||s.me?.rights?.comment)?btn('comment','＋ Trao đổi',j.id,'subtle'):''}</div>`
}
export function setupTeam({state,api,draw,note,errors,ownerLogin,newTask,refresh,update}){
 const dialog=$('teamDialog'),fields=$('teamFields'),err=$('teamError'),send=$('teamSend'),close=$('teamClose')
 let handler,busy=false,search='',filter='',view='jobs',phase='active',keyword=''
 const msg={...errors,auth:'Phiên đã hết hạn. Đăng nhập lại để tiếp tục.',signedin:'Thiết bị này đã đăng nhập. Mở lời mời trên máy của nhân viên hoặc cửa sổ riêng tư.',
  badinvite:'Lời mời đã hết hạn, đã dùng hoặc bị hủy. Hãy xin chủ văn phòng một liên kết mới.',
  expired:'Đã hết thời gian xác nhận. Vui lòng thử lại.',passkey:'Chưa xác thực được khóa. Hãy chọn đúng tài khoản hoặc xin cấp lại lời mời.',
  device:'Thiết bị chưa hỗ trợ khóa đăng nhập. Hãy dùng trình duyệt hệ thống hoặc mở lời mời do quản trị viên cấp.',
  cancel:'Chưa hoàn tất xác nhận trên thiết bị.',disabled:'Tài khoản đã bị khóa.',credential:'Khóa đã thay đổi. Hãy tải lại trang.',account:'Điền tên và chọn tài khoản đang hoạt động.',
  duplicate:'Hồ sơ này đã có tài khoản.',denied:'Bạn chưa được cấp quyền cho thao tác này.',text:'Nhập nội dung trước khi gửi.',filetype:'Chỉ nhận PDF, JPG, PNG hoặc WebP. Kiểm tra lại định dạng tệp.',filesize:'Chọn tệp dưới 2 MB hoặc dán liên kết HTTPS.',filelimit:'Kho tệp đã đầy. Hãy nộp liên kết HTTPS.',capacity:'Đã đạt giới hạn. Xóa khóa cũ hoặc liên hệ chủ văn phòng.'}
 function pop(name,body,label,run){
  err.textContent='';$('dialogTitle').textContent=name;fields.innerHTML=body
  send.hidden=!label;send.textContent=label||'';handler=run
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=0
 }
 dialog.oncancel=ev=>{if(busy)ev.preventDefault()}
 close.onclick=()=>{if(!busy)dialog.close()}
 dialog.onclose=()=>{fields.replaceChildren();handler=null;err.textContent=''}
 const access=(op,data={})=>api('access',{...data,op})
 async function run(fn){
  if(busy)return
  busy=true;send.disabled=close.disabled=true;err.textContent=''
  try{await fn()}catch(ex){
   const text=msg[ex.message]||msg.offline
   if(dialog.open)err.textContent=text
   else toast(text)
   if(ex.message==='auth')location.replace('/office?tab=accounts')
  }finally{busy=false;send.disabled=close.disabled=false}
 }
 $('teamForm').onsubmit=ev=>{
  ev.preventDefault()
  if(!handler)return
  const fn=handler,data=Object.fromEntries(new FormData(ev.currentTarget))
  run(async()=>{await fn(data);if(handler===fn)dialog.close()})
 }
 function login(){
  pop('Đăng nhập văn phòng',`<p>Dùng khóa đã lưu trên thiết bị để mở đúng tài khoản.</p>
  ${btn('login','Đăng nhập bằng khóa thiết bị','','mint wide')}
  <div class="roleBox"><b>Nhân viên mới</b><p>Mở liên kết mời riêng từ chủ văn phòng trên máy của bạn. Liên kết chỉ dùng một lần.</p></div>
  <div class="roleBox"><b>Chủ văn phòng</b><p>Dùng mã từ lệnh /web gửi cho bot đã ghép hoặc mở tệp kích hoạt cá nhân lần đầu.</p>${btn('owner','Nhập mã từ Zalo')}</div>`)
 }
 function signed(v){
  history.replaceState(null,'',v.me.role==='owner'?'/office?tab=accounts':'/office?tab=mine')
  location.reload()
 }
 function invite(code){
  pop('Lời mời vào Aurora Work',`<p>Mở văn phòng cá nhân trên thiết bị của bạn. Lời mời chỉ sử dụng được một lần.</p>
  <p>Bạn có thể lưu khóa đăng nhập sau khi vào để dùng lại trên thiết bị này.</p>`,'Tham gia văn phòng',async()=>signed(await access('redeem',{invite:code})))
 }
 async function passkey(register){
  if(!window.SimpleWebAuthnBrowser||!window.PublicKeyCredential)throw Error('device')
  const kind=register?'register':'login'
  const {request,options}=await access(kind+'Options')
  let response
  try{const client=window.SimpleWebAuthnBrowser
   response=await (register?client.startRegistration:client.startAuthentication)({optionsJSON:options})
  }catch{throw Error('cancel')}
  const res=await access(kind+'Finish',{request,response})
  if(!register)return signed(res)
  update(res);dialog.close();note('Đã lưu khóa đăng nhập.')
 }
 function credentialPanel(m){
  return `<section class="card pane"><div class="sectionHead"><h2>Khóa đăng nhập của tôi</h2>${chip(m.passkeys.length+' / 5',1)}</div>
  <p>Xác nhận bằng khuôn mặt, vân tay hoặc mã PIN trên thiết bị. Chỉ thêm khóa trên thiết bị bạn tin cậy.</p>
  ${m.passkeys.map((k,i)=>`<div class="path"><div><strong>Khóa ${i+1} · ${when(k.created)}</strong><small class="block">${k.last?'Dùng lần cuối '+when(k.last):'Chưa đăng nhập lại'}</small></div>${btn('forget','Gỡ khóa',k.key,'danger')}</div>`).join('')}
  <div class="flex">${m.passkeys.length<5?btn('register','＋ Lưu khóa thiết bị','','mint'):''}${btn('others','Đăng xuất máy khác')}</div></section>`
 }
 function invitation(r){
  update(r.state)
  pop('Gửi lời mời riêng',`<p><b>${e(r.name)} · ${r.id}</b></p><p>Chỉ gửi cho đúng người. Ai mở và chấp nhận đầu tiên sẽ nhận quyền tài khoản này.</p>
  <label for="privateInvite">Dùng một lần đến ${when(r.until)} giờ Việt Nam</label>
  <textarea readonly id="privateInvite" rows="4" spellcheck="false"></textarea>
  ${btn('copyInvite','Sao chép liên kết','','mint wide')}<p id="copyState">Sau khi đóng, bạn cần cấp liên kết mới nếu chưa sao chép.</p>`)
  $('privateInvite').value=location.origin+'/office#join='+r.invite
 }
 function edit(m,staff){
  const entry=directory[staff]
  const perms=m?.rights||{take:true,submit:true,comment:true,news:false}
  const name=m?.name||entry?.[0]||'',title=m?.title||entry?.[3]||''
  const free=directory.map(([n,f,dep],i)=>state().accounts.some(a=>a.staff===i)?'':`<option value="${i}" ${staff===i?'selected':''}>${e(n)} · T${f} · ${e(dep)}</option>`).join('')
  pop(m?'Phân quyền · '+m.id:'Tạo tài khoản nhân viên',`
  ${m?'':`<label for="roster">Hồ sơ nhân sự</label><select id="roster" name="roster"><option value="">Nhân viên khác</option>${free}</select>`}
  <label for="accountName">Họ tên</label><input name="name" id="accountName" required maxlength="42" value="${e(name)}" ${m?'readonly':''}>
  <label for="accountTitle">Vị trí hoặc bộ phận</label><input name="title" id="accountTitle" maxlength="60" value="${e(title)}">
  <label>Mẫu vị trí<select id="role14"><option value="">Tùy chỉnh từng quyền</option><option value="1">Nhân viên</option><option value="2">Giám đốc</option><option value="3">Nhà khoa học</option><option value="4">Thủ kho</option><option value="5">Phi hành gia</option></select></label>
  <div class="roleBox"><b>Quyền cá nhân</b>${Object.entries(rightsNames).map(([k,v])=>`<label><input name="${k}" type="checkbox" ${perms[k]?'checked':''}>${v}</label>`).join('')}</div>
  <p>Nhân viên chỉ nhận và nộp việc của mình. Các mục nghiên cứu, vật tư và chi phí cho phép xem toàn công ty theo từng quyền đã chọn. Chủ văn phòng giữ quyền duyệt, ghi sổ và quản trị bot.</p>`,m?'Lưu quyền':'Tạo và lấy liên kết mời',async d=>{
   const options={id:m?.id,name:d.name,title:d.title,staff:d.roster?Number(d.roster):null}
   for(const k of Object.keys(rightsNames))options[k]=!!d[k]
   const r=await access(m?'permissions':'create',options)
   if(m)update(r);else{filter=search='';invitation(r)}
  })
  $('role14').onchange=()=>{
   const presets=['','news','news research warehouse costs lead flight','news research','news warehouse','news research flight']
   const id=+$('role14').value
   if(!id)return
   const grant=('take submit comment '+presets[id]).split(' ')
   for(const k of Object.keys(rightsNames))fields.querySelector('[name="'+k+'"]').checked=grant.includes(k)
   $('accountTitle').value=$('role14').selectedOptions[0].textContent
  }
  if(!m)$('roster').onchange=()=>{const data=directory[$('roster').value];$('accountName').value=data?.[0]||'';$('accountTitle').value=data?.[3]||''}
 }
 function memberCards(){
  const s=state(),accounts=s.accounts.filter(m=>(m.id+' '+m.name+' '+m.title).toLowerCase().includes(search.toLowerCase())&&(!filter||status(m)===filter))
  return accounts.map(m=>{
   const jobs=s.jobs.filter(j=>j.member===m.id&&!j.closed)
   return `<section class="card memberCard" data-member="${m.id}"><div class="sectionHead"><div><small>${m.id}</small><h2>${e(m.name)}</h2></div>${chip(status(m),!m.enabled?0:m.joined?3:2)}</div>
   <p>${e(m.title)||'Nhân viên'} · ${jobs.length} việc mở</p><small>${e(permissionList(m))}</small>
   <div class="memberMeta">${m.sessions} phiên · ${m.keys} khóa ${m.last?' · Đăng nhập '+when(m.last):''}</div>
   <div class="flex">${m.enabled?btn('assign','Giao việc',m.id,'mint'):''}${btn('edit','Phân quyền',m.id)}</div>
   <details><summary>Quản lý truy cập</summary>
   ${m.expires?`<p>Lời mời còn hạn đến ${when(m.expires)}.</p>`:''}
   <div class="flex">${m.enabled?btn('issue','Cấp lời mời',m.id)+(m.expires?btn('cancelInvite','Hủy lời mời',m.id):'')+btn('reset','Đặt lại',m.id)+btn('lock','Khóa tài khoản',m.id,'danger'):btn('enable','Mở khóa',m.id)}</div></details></section>`
  }).join('')||'<div class="emptyTeam">Chưa có tài khoản phù hợp.</div>'
 }
 const status=m=>!m.enabled?'Đã khóa':m.joined?'Đã tham gia':'Chờ tham gia'
 function accounts(){
  const s=state()
  if(!s.me)return `<section class="accessHero"><small>AURORA WORK</small><h2>Mỗi người một tài khoản</h2><p>Nhận nhiệm vụ, nộp thành phẩm và xem phản hồi trong cùng một nơi.</p>${btn('signIn','Đăng nhập','','mint')}</section>
  <div class="duo"><div class="card"><h2>Chủ văn phòng</h2><p>Đăng nhập để tạo tài khoản, chọn quyền và cấp lời mời riêng cho từng người. Chỉ chủ văn phòng được duyệt hoặc trả lại kết quả.</p></div>
  <div class="card"><h2>Nhân viên</h2><p>Lần đầu, mở liên kết mời và bấm Tham gia văn phòng. Lưu khóa thiết bị để lần sau đăng nhập bằng khuôn mặt, vân tay hoặc PIN.</p></div></div>`
  const count=s.accounts.length
  return `<section class="accessHero"><small>QUẢN TRỊ · ${count} TÀI KHOẢN</small><h2>Nhóm của bạn</h2><p>${s.accounts.filter(a=>a.joined&&a.enabled).length} đã tham gia · ${s.accounts.filter(a=>!a.joined&&a.enabled).length} chờ tham gia · ${s.accounts.filter(a=>!a.enabled).length} đã khóa</p>
  <div class="flex">${btn('create','＋ Tạo tài khoản','','mint')}${btn('mykeys','Khóa đăng nhập của tôi')}</div></section>
  <div class="filters"><input id="accountSearch" type="search" value="${e(search)}" placeholder="Tìm tên, mã nhân viên, bộ phận" aria-label="Tìm tài khoản">
  <select id="accountFilter" aria-label="Trạng thái"><option value="">Tất cả trạng thái</option>${['Đã tham gia','Chờ tham gia','Đã khóa'].map(k=>`<option ${filter===k?'selected':''}>${k}</option>`).join('')}</select></div>
  <div class="grid3" id="accountCards">${count?memberCards():'<section class="card welcomeAccess"><h2>Bắt đầu với nhân viên đầu tiên</h2><p>Chọn hồ sơ từ danh bạ 96 người hoặc nhập tên mới. Cấp liên kết riêng rồi chọn mã nhân viên trong biểu mẫu giao việc.</p></section>'}</div>`
 }


 function cards(){
  const s=state(),r=s.me.rights
  const rows=s.jobs.filter(j=>(phase==='all'||(phase==='active'?j.phase<2:j.phase===+phase))&&[j.title,j.projectName,j.note,'#'+j.id].join(' ').toLowerCase().includes(keyword.toLowerCase())).sort((a,b)=>Number(!!b.feedback)-Number(!!a.feedback)||Number(!!b.urgent)-Number(!!a.urgent)||(a.due||Infinity)-(b.due||Infinity)||b.id-a.id)
  return rows.map(j=>`<section class="card ownCard" data-jobid="${j.id}"><div class="sectionHead"><small>#${j.id} ${e(j.projectName)}</small>${chip(j.feedback?'Cần chỉnh sửa':stages[j.phase],j.feedback?2:j.phase)}</div><h2>${e(j.title)}</h2>
   ${j.urgent?chip('Ưu tiên cao',2):''}
   <p class="rowText">${e(j.note)||'Chưa có mô tả bổ sung.'}</p>
   <small class="${j.due&&j.due<s.now&&!j.closed?'late':''}">${j.closed?'Đã duyệt '+when(j.closed):j.due?'Hạn '+when(j.due)+' · VN':'Chưa đặt hạn'}</small>
   ${j.feedback?`<div class="reviewNote"><b>Yêu cầu sửa từ quản trị</b><p class="rowText">${e(j.feedback)}</p></div>`:''}
   ${j.submitted?`<div class="submission"><small>Nộp lúc ${when(j.submitted)}</small><p class="rowText">${e(j.result)}</p>${urlLink(j)}</div>`:''}
   ${detailsFor(j,s)}
   ${j.phase===0&&r.take?btn('take','Nhận việc',j.id,'mint wide'):j.phase===1&&r.submit?btn('submit',j.feedback?'Nộp lại kết quả':'Nộp kết quả',j.id,'mint wide'):j.phase<2?'<small class="block">Bạn chưa được cấp quyền cho bước này.</small>':''}</section>`).join('')||`<div class="card emptyTeam">Chưa có việc trong nhóm này. ${phase!=='all'?btn('filter','Xem tất cả','all','subtle'):''}</div>`
 }
 function render(){
  const s=state(),m=s.me
  document.title='Việc của tôi · Aurora Work'
  if(view==='news'&&!m.rights.news)view='jobs'
  const sections=s.sections||{}
  const tabs=[['jobs','Việc của tôi'],...(sections.labs?[['research','Nghiên cứu']]:[]),...(sections.parts?[['supplies','Vật tư']]:[]),...(sections.costs?[['costs','Chi phí']]:[]),...(m.rights.news?[['news','Bảng tin']]:[]),['profile','Tài khoản']]
  const counts=[0,1,2,3].map(i=>s.jobs.filter(j=>j.phase===i).length)
  if(!tabs.some(([k])=>k===view))view='jobs'
  const content=view==='research'?study(sections):view==='supplies'?supplies(sections):view==='costs'?costBook(sections):view==='profile'?credentialPanel(m)+`<div class="card"><h2>Quyền của tôi</h2><p>${e(permissionList(m))}</p>${btn('exit','Đăng xuất','','danger')}</div>`:view==='news'?
   s.news.map(n=>`<section class="card pane"><small>${when(n.at)}</small><p class="rowText">${e(n.text)}</p></section>`).join('')||'<p>Chưa có thông báo.</p>':
   `${!m.passkeys.length?`<div class="keyTip"><span>Lưu khóa trên thiết bị cá nhân để đăng nhập lần sau.</span>${btn('register','Lưu khóa')}</div>`:''}
   <div class="metrics">${counts.map((v,i)=>`<button class="metric c${[0,1,4,3][i]}" data-team="filter" data-key="${i}"><span>${['Chờ nhận','Đang làm','Chờ duyệt','Đã duyệt'][i]}</span><b>${v}</b></button>`).join('')}</div>
   <div class="myFilter"><div class="choices">${[['active','Cần xử lý'],['2','Chờ duyệt'],['3','Đã duyệt'],['all','Tất cả']].map(([k,n])=>btn('filter',n,k,phase===k?'picked':'')).join('')}</div>
   <input type="search" id="mySearch" placeholder="Tìm việc hoặc dự án" aria-label="Tìm việc" value="${e(keyword)}"></div>
   <div class="sectionHead"><h2>${stages[phase]|| (phase==='active'?'Cần xử lý':'Tất cả công việc')}</h2>${btn('refresh','Làm mới','','subtle')}</div>
   <div id="myJobs">${cards()}</div>`
  $('personal').innerHTML=`<header><div class="myBar"><a class="brand" href="/"><img src="/icon-192.png" width="35" height="35" alt="">Aurora <b>Work</b></a>${btn('exit','Đăng xuất')}</div></header>
   <div class="myMain"><div class="profileIntro"><div><small>${m.id} · ${e(m.title)||'Nhân viên'}</small><h1>${e(m.name)}</h1></div><span id="memberSync">Đã đồng bộ · ${when(s.now)}</span></div>
   <div class="personalTabs"><a class="subtle" href="/aurora.html#work">Việc 3D ↗</a>${tabs.map(([k,n])=>btn('page',n,k,view===k?'picked':'')).join('')}</div>
   <div class="flex"><a class="uLink" href="/aurora.html#plaza">Quảng trường 3D ↗</a></div>
   ${s.progress?'<section class="card"><h2>Điều hành mô phỏng</h2><p>Chế tạo '+s.progress.count.join(' / ')+' · Selene '+s.progress.modules+'/4 khu · '+s.progress.science+' điểm · '+s.progress.transit+' chuyến đang chạy</p><div class="flex">'+(m.rights.lead?btn('lot14','Xếp mẫu sản xuất'):'')+(m.rights.flight?btn('flight14','Tiếp tế Selene')+'<a class="uLink" href="/aurora.html#moon">Mở trạm ↗</a>':'')+'</div></section>':''}
   <div role="status" id="personalStatus"></div>${content}</div>`
 }
 function toast(msg){
  if(!$('personalStatus'))return note(msg)
  const el=$('personalStatus');el.textContent=msg;setTimeout(()=>{el.textContent=''},4200)
 }
 function submit(j){
  pop('Nộp kết quả #'+j.id,`<p><b>${e(j.title)}</b></p>
   <label for="teamResult">Kết quả công việc</label><textarea id="teamResult" name="result" rows="5" required maxlength="440">${e(j.result)}</textarea>
   <label for="teamURL">Liên kết HTTPS nếu có</label><input id="teamURL" type="url" name="url" maxlength="560" value="${e(j.url)}" placeholder="https://…">
   <label for="filePick">Đính kèm một tệp nếu có</label><input type="file" id="filePick" name="file" accept=".pdf,.jpg,.jpeg,.png,.webp"><small>PDF, JPG, PNG hoặc WebP · tối đa 2 MB. Tệp lớn hơn có thể gửi bằng liên kết.</small>`,'Gửi chủ văn phòng duyệt',async data=>{
   if(!data.result.trim())throw Error('text')
   let v
   if(data.file?.size){
    if(data.file.size>2000000)throw Error('filesize')
    const form=new FormData($('teamForm'));form.append('id',j.id)
    const r=await fetch('/api/file',{method:'POST',headers:{'X-Aurora':'office-v3'},body:form,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(60000)})
    v=await r.json();if(!r.ok)throw Error(v.error||'filesize')
   }else v=await api('action',{op:'submit',id:j.id,url:data.url,result:data.result})
   phase='2';update(v);toast('Đã gửi duyệt.')
  })
 }
 function keys(){
  pop('Cài đặt tài khoản',credentialPanel(state().me))
 }
 function ask(op,id,name,question,label){
  pop(name,`<p>${e(question)}</p>`,label,async()=>{
   const r=await access(op,{id,key:id})
   if(r.invite)invitation(r);else{update(r);toast('Đã cập nhật quyền truy cập.')}
  })
 }
 document.addEventListener('input',ev=>{
  if(ev.target.id==='accountSearch'){search=ev.target.value;$('accountCards').innerHTML=memberCards()}
  if(ev.target.id==='mySearch'){keyword=ev.target.value;$('myJobs').innerHTML=cards()}
 })
 document.addEventListener('change',ev=>{
  if(ev.target.id==='accountFilter'){filter=ev.target.value;$('accountCards').innerHTML=memberCards()}
 })
 document.addEventListener('click',ev=>{
  const target=ev.target.closest('[data-team]')
  if(!target||busy)return
  const op=target.dataset.team,id=target.dataset.key
  const m=state()?.accounts?.find(v=>v.id===id),j=state()?.jobs?.find(v=>v.id===+id)
  switch(op){
   case 'lot14':case 'flight14':{
    const lot=op==='lot14'
    return pop(lot?'Giao một mẫu':'Tiếp tế Selene',lot?'<select name="kind"><option value="plane">Máy bay</option><option value="rocket">Tên lửa mô phỏng</option><option value="heli">Trực thăng</option></select>':'<p>Chuyển một kiện mô phỏng tới trạm.</p>','Giao việc',async d=>{update(await api('action',{op:'ultimate',task:lot?'batch':'dispatch',kind:d.kind,index:3,qty:1}));draw()})
   }
   case 'owner':dialog.close();return ownerLogin()
   case 'signIn':return login()
   case 'exit':return pop('Đăng xuất',`<p>${state().me.passkeys.length?'Bạn có thể đăng nhập lại bằng khóa thiết bị.':'Bạn chưa lưu khóa. Sau khi đăng xuất, cần xin liên kết mời mới từ quản trị viên.'}</p>`,'Đăng xuất',async()=>{await api('logout',{});location.replace('/office?tab=accounts')})
   case 'create':return edit(null,id===''?null:+id)
   case 'edit':return edit(m)
   case 'assign':return newTask(m.name,0,null,m.id)
   case 'mykeys':return keys()
   case 'register':return run(()=>passkey(true))
   case 'login':return run(()=>passkey(false))
   case 'copyInvite':return run(async()=>{const el=$('privateInvite');el.select();try{await navigator.clipboard.writeText(el.value);$('copyState').textContent='Đã sao chép. Chỉ gửi cho nhân viên này.'}catch{$('copyState').textContent='Đã chọn liên kết. Hãy dùng lệnh Sao chép trên máy.'}})
   case 'issue':return ask('invite',id,'Mời '+m.name+' · '+id,'Liên kết cũ chưa dùng sẽ hết hiệu lực. Các phiên đang đăng nhập vẫn được giữ.','Cấp lời mời')
   case 'cancelInvite':return ask(op,id,'Hủy lời mời · '+id,'Liên kết đã gửi sẽ không sử dụng được nữa.','Hủy lời mời')
   case 'reset':return ask(op,id,'Đặt lại · '+id,'Xóa khóa đăng nhập, thu hồi mọi phiên của nhân viên này và tạo lời mời mới. Công việc vẫn được giữ.','Đặt lại')
   case 'lock':return ask(op,id,'Khóa · '+id,'Thu hồi mọi phiên, khóa thiết bị và lời mời ngay. Khi mở khóa, bạn cần cấp lời mời mới.','Khóa tài khoản')
   case 'enable':return ask(op,id,'Mở khóa · '+id,'Tài khoản sẽ hoạt động lại. Hãy cấp liên kết mới để đăng nhập.','Mở khóa')
   case 'forget':return ask(op,id,'Gỡ khóa đăng nhập','Bạn vẫn đăng nhập trên máy này. Để ngắt máy khác, hãy dùng Đăng xuất máy khác.','Gỡ khóa')
   case 'others':return ask('otherSessions',id,'Thu hồi phiên khác','Chỉ giữ phiên đăng nhập hiện tại của bạn.','Xác nhận')
   case 'page':view=id;render();return
   case 'filter':phase=id;render();return
   case 'refresh':return refresh(true)
   case 'take':return run(async()=>{phase='1';update(await api('action',{op:'take',id:+id}));toast('Đã nhận việc #'+id)})
   case 'submit':return submit(j)
   case 'comment':return pop('Trao đổi #'+id,`<p>${e(j.title)}</p><label for="privateComment">Chỉ chủ văn phòng và người được giao đọc được</label><textarea name="note" id="privateComment" maxlength="480" rows="4" required></textarea>`,'Gửi trao đổi',async data=>{update(await api('action',{op:'comment',id:+id,note:data.note}));toast('Đã gửi trao đổi.')})
  }
 })
 function synced(old){
  const s=state(),staff=s.me.role==='member'
  if(staff&&$('memberSync'))$('memberSync').textContent='Đã đồng bộ · '+when(s.now)
  const previous=new Map(old.jobs.map(j=>[j.id,j]))
  const j=s.jobs.find(j=>j.phase!==previous.get(j.id)?.phase&&(staff||j.member&&j.phase===2))
  if(!j)return
  if(!staff){note(j.team+' vừa nộp việc #'+j.id+' · '+j.title);return}
  if(view==='jobs'&&!keyword){
   phase=j.phase<2?'active':String(j.phase)
   render()
  }
  toast('#'+j.id+' · '+j.title+' · '+(j.feedback?'Có yêu cầu sửa':stages[j.phase]))
 }
 return {login,accounts,render,invite,synced,get busy(){return busy},
  offline:()=>{if($('memberSync'))$('memberSync').textContent='Đang kết nối lại…'},
  directory:(i,name,action)=>{
   const m=state().accounts?.find(v=>v.staff===i)
   if(m)return m.enabled?btn('assign','Giao cho '+m.id,m.id):chip('Đã khóa')
   return action('assign','Giao việc',name)+(state().me?.role==='owner'?btn('create','Mời',i):'')
  }}
}
