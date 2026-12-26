import {fresh,apply,view,tick,stages,kinds} from './jobs.js'
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const df=(v,date=false)=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',...(date?{day:'2-digit',month:'2-digit'}:{})}).format(v)
const button=(a,t,id='',c='')=>'<button type="button" data-op="'+a+'" data-id="'+id+'" class="'+c+'">'+t+'</button>'
const field=(s,label,html)=>'<label for="'+s+'">'+label+'</label>'+html
const title={board:'Bảng công việc',shop:'Xưởng sản xuất',report:'Báo cáo',bot:'Kết nối Zalo'}
const errors={auth:'Phiên đã hết hạn. Nhắn /web cho bot để đăng nhập lại.',code:'Mã không đúng, đã dùng hoặc đã hết hạn.',existing:'Bot đang có webhook khác. Dùng bot riêng cho Aurora để giữ cấu hình cũ.',network:'Không kết nối được Zalo. Kiểm tra mạng và thử lại.',rejected:'Zalo từ chối yêu cầu. Hãy kiểm tra Bot Token và quyền sử dụng API.',invalid:'Không xử lý được. Hãy tải lại và kiểm tra trạng thái.',token:'Nhập đúng Bot Token do Zalo Bot Manager cấp.',unverified:'Zalo chưa xác minh webhook. Vui lòng thử kết nối lại.',busy:'Bot đã được cấu hình. Ngắt bot cũ trước khi đổi.',full:'Đã có 48 việc đang mở. Hãy duyệt bớt việc.',phase:'Bước này đã thay đổi. Hãy tải lại bảng.',title:'Hãy nhập nội dung công việc.',due:'Hạn phải trong 366 ngày tới, theo giờ Việt Nam.',pending:'Máy chủ đang kiểm tra bot. Thử lại sau một lát.',offline:'Chưa kết nối được máy chủ. Hãy thử lại.'}
const demoKey='aurora.office.trial.3'
let demo,live=false,tab='board',s,offset=0,query='',team='',noticeTimer,onSubmit,pending=false,loading=false,refreshId=0
let claim=new URLSearchParams(location.hash.slice(1)).get('claim')
if(claim)history.replaceState(null,'',location.pathname+'?tab=bot')
const requested=new URLSearchParams(location.search).get('tab')
if(Object.hasOwn(title,requested))tab=requested
const clock=()=>Date.now()+offset
function note(msg){clearTimeout(noticeTimer);$('notify').textContent=msg;noticeTimer=setTimeout(()=>$('notify').textContent='',4700)}
function trial(){
 try{demo=JSON.parse(localStorage.getItem(demoKey))}catch{}
 if(!demo?.jobs){demo=fresh()
 const now=Date.now()
 apply(demo,'task',{title:'Kiểm tra đèn bãi đáp',team:'Minh Anh'},now-224000)
 apply(demo,'take',{id:1},now-202000)
 apply(demo,'submit',{id:1,result:'Đã kiểm tra 16 đèn và nguồn dự phòng.'},now-188000)
 apply(demo,'task',{title:'Kiểm kê kho thiết bị A1',team:'Đội sân bay'},now-113000)
 apply(demo,'take',{id:2},now-102000)
 apply(demo,'task',{title:'Lập lịch khảo sát Selene',team:'Gia Huy'},now-32000)
 }
 syncDemo()
}
function syncDemo(){live=false;offset=0;tick(demo,Date.now());s=view(demo,Date.now());try{localStorage.setItem(demoKey,JSON.stringify(demo))}catch{}}
async function api(op,body){
 const r=await fetch('/api/'+op,{method:body?'POST':'GET',body:body?JSON.stringify(body):null,headers:{'X-Aurora':'office-v3','Content-Type':'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(47000)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||'invalid')
 return data
}
function update(data){live=true;s=data;offset=s.now-Date.now()}
async function change(op,data={}){
 ++refreshId
 if(live){update(await api(op,data))}
 else if(op==='action'){apply(demo,data.op,data,Date.now());syncDemo()}
 else throw Error('auth')
 draw()
}
function pop(heading,inner,act,fun){
 $('boxtitle').textContent=heading;$('fields').innerHTML=inner;$('error').textContent='';$('send').textContent=act;onSubmit=fun
 $('box').showModal()
}
function login(){
 pop('Đăng nhập văn phòng','<p>Nhắn <code>/web</code> cho bot Zalo đã ghép. Nhập mã 8 chữ số trong 5 phút.</p><input type="text" name="code" aria-label="Mã đăng nhập" inputmode="numeric" maxlength="8" pattern="[0-9]{8}" required placeholder="Mã từ Zalo"><details><summary>Lần đầu kích hoạt</summary><p>Mở tệp kích hoạt riêng được cấp khi triển khai Cloudflare trên máy của bạn. Không chia sẻ liên kết đó cho người khác.</p></details>','Đăng nhập',async data=>{update(await api('claim',data));team=query='';draw();note('Đã đăng nhập.')})
}
function newTask(){
 pop('Giao việc mới',field('jobName','Tên công việc','<input required name="title" id="jobName" maxlength="96" placeholder="Kiểm tra khoang lái">')+field('who','Người hoặc đội phụ trách','<input id="who" name="team" maxlength="42" placeholder="Đội điều phối" list="people"><datalist id="people">'+['Minh Anh','Quốc Bảo','Thu Hà','Gia Huy','Lan Chi','Đức Minh','Xưởng 06','Xưởng 04','Tổ tiếp vận'].map(n=>'<option>'+n+'</option>').join('')+'</datalist>')+field('due','Hạn theo giờ Việt Nam · tùy chọn','<input type="datetime-local" name="due" id="due">')+field('desc','Yêu cầu bàn giao','<textarea rows="3" id="desc" name="note" maxlength="450"></textarea>')+(live?'':'<p>Chế độ thử lưu trên trình duyệt này.</p>'),'Tạo công việc',async d=>{await change('action',{op:'task',...d,due:d.due?Date.parse(d.due+':00+07:00'):0});query=team='';switchTo('board')})
}
$('form').onsubmit=async e=>{
 e.preventDefault();if(pending)return;pending=true
 const data=Object.fromEntries(new FormData(e.currentTarget))
 $('send').disabled=true;$('close').disabled=true;$('error').textContent=''
 try{await onSubmit(data);$('box').close()}catch(e){$('error').textContent=errors[e.message]||errors.offline}
 finally{pending=false;$('send').disabled=false;$('close').disabled=false}
}
$('box').addEventListener('cancel',e=>{if(pending)e.preventDefault()})
$('box').addEventListener('close',()=>{$('fields').innerHTML='';onSubmit=null})
$('close').onclick=()=>$('box').close()
$('add').onclick=()=>{if(s)newTask()}
$('sign').onclick=()=>!live?login():pop('Đăng xuất','<p>Bot và các công việc vẫn chạy trên Cloudflare. Lần sau hãy dùng /web trên Zalo hoặc cấp lại liên kết quản trị riêng.</p>','Đăng xuất',async()=>{await api('logout',{});location.reload()})
function item(j){
 const controls=j.kind==='task'?[button('take','Nhận việc',j.id),button('submit','Gửi duyệt',j.id),button('approve','Duyệt',j.id,'mint')+button('return','Làm lại',j.id),''][j.phase]:''
 return '<article><header>#'+j.id+' · '+esc(j.source)+'<span>'+df(j.created,true)+'</span></header><h3>'+esc(j.title)+'</h3><p>'+esc(j.team)+'</p>'+
 (j.note?'<p class="rowText">'+esc(j.note)+'</p>':'')+
 (j.due&&!j.closed?'<div class="due '+(j.late?'late':'')+'">Hạn '+df(j.due,true)+'</div>':'')+
 (j.result?'<p class="rowText done">'+esc(j.result)+'</p>':'')+
 (j.end&&!j.closed?'<progress max="100" value="0" data-job="'+j.id+'"></progress><small></small>':'')+
 (j.closed?'<small class="done">Hoàn tất · '+df(j.closed,true)+'</small>':'')+
 (controls?'<div class="flex">'+controls+'</div>':'')+'</article>'
}
function timers(){
 for(const p of document.querySelectorAll('[data-job]')){
  const j=s.jobs.find(j=>j.id===+p.dataset.job);if(!j)continue
  const per=Math.min(100,Math.max(0,Math.floor(100*(clock()-j.start)/(j.end-j.start))))
  const label=j.start>clock()?'Chờ dây chuyền':j.kind==='supply'?(per<48?'Đến bệnh viện':per<61?'Bàn giao':'Bay về'):(per<15?'Chuẩn bị':per<52?'Lắp ráp':per<72?'Kiểm tra':'Vận chuyển')
  p.value=per;p.nextElementSibling.textContent=per===100?'Đang cập nhật…':label+' · '+Math.ceil((j.end-clock())/1000)+' giây'
 }
}
function lanes(){
 const rows=s.jobs.filter(j=>(!team||team===j.team)&&[j.title,j.team,j.note,'#'+j.id].join(' ').toLowerCase().includes(query.toLowerCase()))
 $('lanes').innerHTML=stages.map((name,i)=>{
  const subset=rows.filter(j=>j.phase===i)
  return '<section class="lane" style="--tone:'+['#93bde8','#70e3fa','#ffcc82','#79f3d0'][i]+'"><h2>'+name+'<span>'+subset.length+'</span></h2>'+(subset.map(item).join('')||'<p>Chưa có việc</p>')+'</section>'
 }).join('');timers()
}
function board(){
 const teams=[...new Set(s.jobs.map(j=>j.team))]
 if(!teams.includes(team))team=''
 $('content').innerHTML='<div class="filters"><input aria-label="Tìm công việc" placeholder="Tìm tên việc, mã hoặc người phụ trách" id="q" type="search"><select id="team" aria-label="Lọc theo người phụ trách"><option value="">Tất cả nhân sự</option>'+teams.map(t=>'<option>'+esc(t)+'</option>').join('')+'</select></div><div class="board" id="lanes"></div>'
 $('q').value=query;$('team').value=team
 $('q').oninput=e=>{query=e.target.value;lanes()};$('team').onchange=e=>{team=e.target.value;lanes()}
 lanes()
}
function shop(){
 const active=s.jobs.filter(j=>j.end&&!j.closed)
 $('content').innerHTML='<div class="duo products stack">'+Object.entries(kinds).map(([k,v])=>'<div class="card"><img alt="" src="/assets/'+({plane:'build',rocket:'launch',heli:'heli',supply:'jet'})[k]+'.webp"><div><h2>'+v[0]+'</h2><p>'+v[1]+' · '+v[2]+' giây<br>'+v[3]+'</p>'+button(k,k==='supply'?'Giao hàng':'Sản xuất','','mint')+'</div></div>').join('')+'</div><div class="card"><h2>Đang xử lý · '+active.length+'</h2><p>'+(live?'Cloudflare chạy đơn kể cả khi bạn đóng trang. Mở 3D trên tên miền này để nhận thành phẩm.':'Đơn thử chỉ cập nhật tại trình duyệt này, không chuyển vào mô hình.')+'</p><div class="duo">'+active.map(item).join('')+'</div><div class="flex">'+button('day','Ban ngày')+button('night','Ban đêm')+'<a class="plain" href="/aurora.html#factory">Mở xưởng 3D</a></div></div>'
 timers()
}
function report(){
 const rows=Object.create(null)
 for(const j of s.jobs){rows[j.team]??={n:0,done:0};rows[j.team].n++;if(j.closed)rows[j.team].done++}
 $('content').innerHTML='<div class="numbers">'+Object.keys(kinds).map(k=>'<div><b>'+s.counts[k]+'</b>'+kinds[k][0]+'</div>').join('')+'</div><div class="duo"><section class="card"><h2>Tiến độ nhân sự</h2><p>Đã xong '+s.jobs.filter(j=>j.closed).length+' / '+s.jobs.length+' việc gần nhất · '+s.jobs.filter(j=>j.late&&!j.closed).length+' việc quá hạn</p>'+Object.entries(rows).map(([k,v])=>'<div class="rule">'+esc(k)+' · '+v.done+'/'+v.n+'<progress max="'+v.n+'" value="'+v.done+'"></progress></div>').join('')+'</section><section class="card"><h2>Nhật ký</h2>'+(s.feed.map(v=>'<div class="rule"><small>'+df(v.at,true)+'</small><div>'+esc(v.note)+'</div></div>').join('')||'<p>Chưa có hoạt động.</p>')+'</section></div>'
}

function bot(){
 const commands=[['/trangthai','Tiến độ và mã việc'],['/viec Khảo sát | Thu Hà','Giao việc'],['/nhan 12','Nhận việc số 12'],['/xong 12 Đã khảo sát','Gửi kết quả'],['/duyet 12 · /tralai 12','Duyệt hoặc yêu cầu làm lại'],['/maybay · /tenlua','Đặt đơn sản xuất'],['/tructhang · /tiepvan','Lắp trực thăng hoặc giao hàng'],['/ngay · /dem','Ánh sáng mô hình'],['/bat · /tat','Báo khi hoàn tất'],['/nhac 18 · /huy','Báo cáo hằng ngày hoặc tắt thông báo'],['/baocao','Xem báo cáo ngay'],['/web','Lấy mã đăng nhập điện thoại']]
 let panel=''
 if(!live)panel='<h2>Điều hành từ điện thoại</h2><p>Đặt đơn sản xuất hoặc giao việc bằng Zalo. Công việc đã xác nhận trên máy chủ tiếp tục chạy khi bạn tắt máy tính.</p><p>Chủ văn phòng dùng tệp kích hoạt riêng lần đầu. Nếu đã ghép bot, hãy nhắn <code>/web</code> để lấy mã đăng nhập.</p>'+button('login','Đăng nhập quản trị','','mint')
 else if(!s.connected)panel='<h2>Kết nối bot của bạn</h2><p>Tìm Zalo Bot Manager trên Zalo. Chọn Tạo bot và dùng token của một bot riêng dành cho Aurora. Hãy ngắt chế độ cục bộ trước.</p><p>Token được gửi tới máy chủ Cloudflare của bạn để đăng ký webhook. Bot đang có webhook khác sẽ được giữ nguyên.</p>'+button('connect','Nhập Bot Token','','mint')
 else if(!s.paired)panel='<h2>'+esc(s.bot)+'</h2><p>Gửi lệnh dưới đây trong tin nhắn riêng tới đúng bot. Người gửi đúng mã đầu tiên có quyền điều hành. Không chia sẻ mã.</p>'+(s.code?'<code class="pin" id="pin">/ghep '+esc(s.code)+'</code><p>Hết hạn lúc '+df(s.expires)+' theo giờ Việt Nam.</p><div class="flex">'+button('copy','Sao chép lệnh','','mint')+button('pair','Đổi mã')+'</div>':button('pair','Tạo mã 3 phút','','mint'))
 else panel='<h2>'+esc(s.bot)+' · Đã ghép</h2><p>Bot chỉ nhận cuộc trò chuyện riêng đã ghép. Nhắn /web để đăng nhập trên thiết bị khác.</p><div class="line"><span>Đã gửi '+s.sent+' tin</span><span>'+s.queued+' chờ · '+s.failed+' lỗi</span></div><p>'+esc(s.lastError)+'</p><div class="flex">'+button('prefs','Cài đặt báo tin','','mint')+button('test','Gửi tin thử')+'</div><p>Thông báo '+(s.alerts?'bật':'tắt')+' · Báo cáo '+(s.daily?s.hour+'h Việt Nam':'tắt')+'</p>'
 if(live&&s.bot)panel+='<div class="rule"></div><p>'+button('disconnect','Ngắt kết nối','','danger')+'</p>'
 $('content').innerHTML='<div class="duo"><div><section class="card stack">'+panel+'</section><section class="card"><h2>Quyền riêng tư</h2><p>Không gửi token qua tin nhắn. Lệnh sản xuất là mô phỏng, không có lệnh phóng từ xa. Zalo áp dụng hạn mức nhắn tin của bot.</p><a class="plain" target="_blank" rel="noopener" href="https://docs.zaloplatforms.com/docs/BOT/create_bot">Hướng dẫn tạo Zalo Bot</a></section></div><section class="card"><h2>Sổ tay lệnh Zalo</h2>'+commands.map(([k,d])=>'<div class="rule"><code>'+k+'</code><div>'+d+'</div></div>').join('')+'</section></div>'
}
function draw(){
 $('sign').textContent=live?'Đăng xuất':'Đăng nhập'
 $('heading').textContent=title[tab]
 $('date').textContent=df(clock(),true)
 $('context').textContent=live?'AURORA · CLOUDFLARE':'AURORA · TRẢI NGHIỆM'
 $('mode').className=live?'live':''
 $('mode').innerHTML=live?'<span>Văn phòng riêng · '+(s.paired?'Đã ghép Zalo':s.connected?'Chờ ghép Zalo':'Chưa ghép Zalo')+' · '+s.jobs.filter(j=>j.phase!==3).length+' việc mở</span>'+button('refresh','Làm mới'):'<span>Bản thử với dữ liệu mẫu trên thiết bị này. Đăng nhập để chạy việc 24/7.</span>'+button('login','Đăng nhập')
 document.querySelectorAll('[data-tab]').forEach(b=>{b.className=b.dataset.tab===tab?'active':'';b.setAttribute('aria-pressed',b.dataset.tab===tab)})
 ;({board,shop,report,bot})[tab]()
}
function switchTo(name){tab=name;history.replaceState(null,'',location.pathname+'?tab='+name);draw()}
async function refresh(force=false){
 if(loading||pending||!s)return
 loading=true;const id=++refreshId
 try{
  const old=live?s:structuredClone(s)
  if(live){const v=await api('state');if(id!==refreshId)return;if(v.login===false){trial();draw();return}update(v)}
  else syncDemo()
  const mark=o=>JSON.stringify([o.feed[0],o.paired,o.code,o.counts,o.sent,o.alerts,o.daily,o.failed,o.queued,o.bot,o.lightAt,o.jobs.map(j=>[j.id,j.phase,j.late])])
  if(force||mark(s)!==mark(old))draw()
  else if(live)$('mode').querySelector('span').textContent='Văn phòng riêng · '+(s.paired?'Đã ghép Zalo':s.connected?'Chờ ghép Zalo':'Chưa ghép Zalo')+' · '+s.jobs.filter(j=>j.phase!==3).length+' việc mở'
 }catch(e){if(live)$('mode').querySelector('span').textContent='Đang kết nối lại · Dữ liệu lần cuối lúc '+df(s.now)}
 finally{loading=false}
}
$('tabs').onclick=e=>{if(e.target.dataset.tab&&s)switchTo(e.target.dataset.tab)}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-op]');if(!b||b.disabled||pending)return
 const op=b.dataset.op,id=Number(b.dataset.id)
 if(op==='login')return login()
 if(op==='refresh')return refresh(true)
 if(op==='copy'){try{await navigator.clipboard.writeText($('pin').textContent);note('Đã sao chép lệnh ghép nối')}catch{note('Chọn và sao chép mã trên màn hình.')}return}
 if(op==='connect')return pop('Ghép Zalo Bot','<p>Chỉ nhập token của bot riêng do bạn quản lý. Thao tác này đăng ký webhook trên Cloudflare.</p><label for="token">Bot Token</label><input type="password" maxlength="400" id="token" name="token" required autocomplete="off" spellcheck="false"><label><input type="checkbox" name="alerts" checked>Báo khi có kết quả</label><label><input type="checkbox" name="daily">Báo cáo lúc 18h Việt Nam</label>','Đăng ký webhook',d=>change('connect',{token:d.token,alerts:!!d.alerts,daily:!!d.daily}))
 if(op==='prefs')return pop('Cài đặt thông báo','<label><input type="checkbox" name="alerts" '+(s.alerts?'checked':'')+'>Báo hoàn thành và đến hạn</label><label><input type="checkbox" name="daily" '+(s.daily?'checked':'')+'>Báo cáo mỗi ngày</label><label for="hour">Giờ gửi theo giờ Việt Nam</label><input type="number" id="hour" name="hour" required min="0" max="23" value="'+s.hour+'">','Lưu',d=>change('action',{op,alerts:!!d.alerts,daily:!!d.daily,hour:+d.hour}))
 if(op==='disconnect')return pop('Ngắt bot?','<p>Gỡ webhook của Aurora, xóa token đang lưu và đăng xuất các thiết bị khác. Công việc đã lưu vẫn được giữ.</p>','Gỡ kết nối',()=>change('disconnect'))
 if(op==='submit')return pop('Gửi kết quả #'+id,'<label for="result">Nội dung bàn giao</label><textarea name="result" id="result" rows="5" maxlength="440" required></textarea>','Gửi duyệt',d=>change('action',{op,id,result:d.result}))
 b.disabled=true
 try{
  if(['pair','test'].includes(op))await change(op)
  else await change('action',{op,id})
  note(op==='test'?'Đã đưa tin thử vào hàng đợi.':live?'Đã cập nhật văn phòng.':'Đã cập nhật bản thử.')
 }catch(e){note(errors[e.message]||errors.offline)}
 finally{b.disabled=false}
})
async function start(){
 try{
  const result=claim?await api('claim',{claim}).catch(async err=>{const session=await api('state');if(session.login===false)throw err;return session}):await api('state')
  if(result.login!==false)update(result);else trial()
 }catch(e){trial();if(claim||e.message!=='auth')note(errors[e.message]||errors.offline)}
 draw()
 if(live&&claim&&!s.bot)note('Kích hoạt thành công. Hãy ghép bot của bạn.')
 claim=null
 setInterval(()=>{if(!document.hidden)timers()},1000)
 setInterval(()=>{if(!document.hidden&&!$('box').open&&!document.activeElement?.matches('input,select,textarea'))refresh()},5000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh(true)})
}
start()
