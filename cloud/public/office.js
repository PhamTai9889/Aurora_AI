import {watchOffice,trialState} from './live.js?v=7'
import {setupTeam,memberPicker,detailsFor} from './team.js?v=7'
import {directory,floors} from './staff.js'
import {storeTrial,apply,view,stages,kinds,templates,stock,balance,paid,ready,dateAt,VN,safeURL} from './jobs.js?v=7'
const $=id=>document.getElementById(id)
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const df=(v,date=false)=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',...(date?{day:'2-digit',month:'2-digit'}:{})}).format(v)
const button=(a,t,id='',c='')=>'<button type="button" data-op="'+a+'" data-id="'+id+'" class="'+c+'">'+t+'</button>'
const field=(s,label,html)=>'<label for="'+s+'">'+label+'</label>'+html
const sections=[
 ['Không gian làm việc',['overview','today','review','mine','chat']],
 ['Dự án',['projects','board','calendar','outputs']],
 ['Công ty',['report','feed','people','accounts','flows']],
 ['Vận hành',['shop','stock','handover','cash','bot','city']]
]
const title={accounts:'Tài khoản',stock:'Kho hàng',handover:'Bàn giao',cash:'Sổ thu chi',today:'Hôm nay',review:'Chờ tôi duyệt',chat:'Chat nội bộ',mine:'Việc của tôi',projects:'Dự án',board:'Công việc',calendar:'Lịch đăng kênh',outputs:'Thành phẩm',overview:'Tổng quan',report:'Báo cáo',feed:'Bảng tin',people:'Nhân sự',flows:'Quy trình',shop:'Xưởng sản xuất',bot:'Zalo Bot',city:'Văn phòng 3D'}
const strokes={
 accounts:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6zM8 12l3 3 5-6',
 stock:'M2 21V9l10-6 10 6v12H2zM6 21V11h12v10M6 15h12M6 18h12',
 handover:'M2 6h12v11H8M4 17H2V6M14 10h4l4 4v3h-2m-4 0h-2M8 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M20 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 cash:'M3 8V6l14-3v5M3 8h18v13H3zM21 12h-6v5h6',
 today:'M3 7h18v14H3z M7 3v6m10-6v6M3 12h18M8 16h3',
 review:'M9 5h8l3 3v13H4V5h3M9 3h6v4H9zM8 14l3 3 5-6',
 mine:'M9 11H3V5h6zM5 17l2 2 4-5m2-6h8m-8 9h8',
 chat:'M20 15a4 4 0 0 1-4 4H9l-6 3 1-6a7 7 0 0 1-1-4V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v3zM8 10h8M8 14h5',
 projects:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM2 10h20',
 board:'M3 4h18v16H3zM9 4v16m6-16v16M5 8h2m4 0h2m4 0h2',
 calendar:'M3 4h18v13H3zM9 21h6m-3-4v4M10 8l5 3-5 3z',
 outputs:'M12 2 2 7v11l10 5 10-5V7zM2 7l10 5 10-5M12 12v11M7 5l10 5',
 overview:'M3 3h7v10H3zM14 3h7v6h-7zM3 17h7v4H3zM14 13h7v8h-7z',
 report:'M3 3v18h19M8 16v-5m5 5V6m5 10V9',
 feed:'M4 4h13v16H5a2 2 0 0 1-2-2V4zM17 9h4v9q0 2-2 2h-2M7 9h6m-6 4h6m-6 3h4',
 people:'M2 21a7 7 0 0 1 14 0M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4q6 3 1 8m0 3q5 0 5 6',
 flows:'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4',
 shop:'M3 21V3h4l1 9 6-4v4l7-4v13zM7 16h1m4 0h1m4 0h1',
 bot:'M3 8h18v12H3zM12 4v4M10 4h4M8 13v2m8-2v2M1 12v4m22-4v4',
 city:'M2 21h20M5 21V8l9-5v18m0-11h5v11M9 10v1m0 3v1',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 menu:'M3 6h18M3 12h18M3 18h18',add:'M12 4v16M4 12h16',arrow:'M5 12h14m-6-6 6 6-6 6',
 done:'M3 13l6 6L21 5',clock:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 7v5l4 2',
 close:'M5 5l14 14M5 19 19 5',down:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
 alert:'M12 3 2 21h20zM12 10v4m0 3v.1'
}
const ico=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+strokes[k]+'"/></svg>'

const errors={stale:'Bài đã thay đổi. Hãy tải lại trước khi duyệt.',cancelled:'Đã giữ nguyên người nhận.',denied:'Bạn không có quyền thực hiện thao tác này.',account:'Hãy chọn tài khoản đang hoạt động.',authExpired:'Phiên đăng nhập đã hết hạn.',capacity:'Sổ đã đạt giới hạn lưu trữ.',quantity:'Số lượng phải là số nguyên từ 1 đến 100.000.',stock:'Tồn khả dụng không đủ. Kiểm tra các phiếu đang giữ hàng.',debt:'Số tiền vượt phần còn phải thu hoặc phiếu chưa giao.',recipient:'Cần tên người nhận.',amount:'Hãy nhập số tiền nguyên hợp lệ bằng đồng Việt Nam.',duplicate:'Tên mặt hàng trống hoặc đã có trong kho.',url:'Chỉ nhận liên kết HTTPS hợp lệ, tối đa 560 ký tự.',missing:'Dự án đã thay đổi. Hãy tải lại.',auth:'Phiên đã hết hạn. Nhắn /web cho bot để đăng nhập lại.',code:'Mã không đúng, đã dùng hoặc đã hết hạn.',existing:'Bot đang có webhook khác. Dùng bot riêng cho Aurora để giữ cấu hình cũ.',network:'Không kết nối được Zalo. Kiểm tra mạng và thử lại.',rejected:'Zalo từ chối yêu cầu. Hãy kiểm tra Bot Token và quyền sử dụng API.',invalid:'Không xử lý được. Hãy tải lại và kiểm tra trạng thái.',token:'Nhập đúng Bot Token do Zalo Bot Manager cấp.',unverified:'Zalo chưa xác minh webhook. Vui lòng thử kết nối lại.',busy:'Bot đã được cấu hình. Ngắt bot cũ trước khi đổi.',full:'Đã có 48 việc đang mở. Hãy duyệt bớt việc.',phase:'Bước này đã thay đổi. Hãy tải lại bảng.',title:'Hãy nhập nội dung công việc.',due:'Hạn phải trong 366 ngày tới, theo giờ Việt Nam.',pending:'Máy chủ đang kiểm tra bot. Thử lại sau một lát.',offline:'Chưa kết nối được máy chủ. Hãy thử lại.'}
const events=watchOffice(()=>queueRefresh(),'office')
let deferred=false,retryRefresh,checkedAt=0
let demo,live=false,tab='overview',s,offset=0,query='',team='',noticeTimer,onSubmit,pending=false,loading=false,refreshId=0
const fragment=new URLSearchParams(location.hash.slice(1))
let claim=fragment.get('claim'),invitation=fragment.get('join')
fragment.delete('claim');fragment.delete('join')
if(invitation)history.replaceState(null,'',location.pathname+'?tab=accounts')
if(claim)history.replaceState(null,'',location.pathname+'?tab=bot')
const requested=new URLSearchParams(location.search).get('tab')
if(Object.hasOwn(title,requested))tab=requested
const clock=()=>Date.now()+offset
function note(msg){clearTimeout(noticeTimer);$('notify').textContent=msg;noticeTimer=setTimeout(()=>$('notify').textContent='',4700)}
function trial(){
 live=false;events.use(false);offset=0
 demo=trialState();s=view(demo,Date.now())
}
async function api(op,body){
 const r=await fetch('/api/'+op,{method:body?'POST':'GET',body:body?JSON.stringify(body):null,headers:{'X-Aurora':'office-v3','Content-Type':'application/json'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(47000)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||'invalid')
 if(body)events.changed()
 return data
}
function update(data){live=true;checkedAt=Date.now();events.use(true);s=ready(data);offset=s.now-Date.now()}
async function change(op,data={}){
 ++refreshId
 if(live){update(await api(op,data))}
 else if(op==='action'){demo=trialState();apply(demo,data.op,data,Date.now());s=view(demo,Date.now());storeTrial(demo)}
 else throw Error('auth')
 draw()
}
function pop(heading,inner,act,fun){
 $('boxtitle').textContent=heading;$('fields').innerHTML=inner;$('error').textContent='';$('send').textContent=act;onSubmit=fun
 $('box').showModal()
}
function login(){return access.login()}
function ownerLogin(){
 pop('Đăng nhập văn phòng','<p>Nhắn <code>/web</code> cho bot Zalo đã ghép. Nhập mã 8 chữ số trong 5 phút.</p><input type="text" name="code" aria-label="Mã đăng nhập" inputmode="numeric" maxlength="8" pattern="[0-9]{8}" required placeholder="Mã từ Zalo"><details><summary>Lần đầu kích hoạt</summary><p>Mở tệp kích hoạt riêng được cấp khi triển khai Cloudflare trên máy của bạn. Không chia sẻ liên kết đó cho người khác.</p></details>','Đăng nhập',async data=>{update(await api('claim',data));team=query=personQ=myTeam=outputQuery='';prodFilter=chatProject=selected=0;draw();note('Đã đăng nhập.')})
}

const opt=(v,label,sel=false)=>'<option value="'+esc(v)+'"'+(sel?' selected':'')+'>'+esc(label)+'</option>'
const action=(key,label,id='',css='')=>'<button type="button" class="'+css+'" data-go="'+key+'" data-value="'+esc(id)+'">'+label+'</button>'
const go=(key,label,cls='subtle')=>action('nav',label||title[key],key,cls)
const image=k=>'<img class="cover" alt="" src="/assets/'+k+'.webp">'
const art=p=>templates[p?.template]?.[1]||'room'
const blank=(message,ctl='')=>'<div class="blank">'+ico('done')+'<span>'+message+'</span>'+ctl+'</div>'
const date=t=>dateAt(t||clock())
const midnight=()=>Date.parse(date()+'T00:00:00+07:00')
const longDate=t=>new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(t)
const stamp=v=>v?new Date(v+VN).toISOString().slice(0,16):''
const asVN=v=>v?Date.parse(v+':00+07:00'):0
const textKey=v=>String(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
const includes=(a,b)=>textKey(a).includes(textKey(b).trim())
const group=(name,extra='',body='')=>'<section class="card pane"><div class="sectionHead"><h2>'+name+'</h2>'+extra+'</div>'+body+'</section>'
const chip=(text,i=0)=>'<span class="chip p'+i+'">'+esc(text)+'</span>'
const stateChip=j=>chip(stages[j.phase],j.phase)
const avatar=(name,k=0)=>'<span class="face c'+(k%5)+'">'+esc(name.split(/\s+/).map(v=>v[0]).join('').slice(-2).toUpperCase())+'</span>'
const list=()=>s.jobs.filter(j=>!j.closed)
const needs=()=>s.jobs.filter(j=>j.phase===2)
const late=j=>j.due>0&&j.due<=clock()&&!j.closed
const active=()=>s.projects.filter(p=>!p.closed)
const proc=id=>s.projects.find(p=>p.id===+id)
const tasks=p=>s.jobs.filter(j=>j.project===p.id).sort((a,b)=>(a.step||100)-(b.step||100))
const acceptReady=()=>active().filter(p=>tasks(p).every(j=>j.closed))
const teams=()=>[...new Set([...s.jobs.map(j=>j.team),...directory.map(a=>a[0]),'Điều phối','Xưởng 04','Xưởng 06','Tổ tiếp vận'])]
const byDue=(a,b)=>Number(!!b.urgent)-Number(!!a.urgent)||(a.due||Infinity)-(b.due||Infinity)||b.id-a.id
const outURL=j=>j.url?'<a class="plain" href="'+esc(safeURL(j.url))+'" rel="noopener noreferrer" target="_blank">Mở liên kết ↗</a>':''
let stageFilter='',layout='kanban',personQ='',floor=0,sidebarOpen=false,chatProject=0,outputQuery='',prodFilter=0,calDay='',month='',selected=Number(new URLSearchParams(location.search).get('id'))||0,myTeam=''
const shortcut=key=>'<button data-tab="'+key+'" type="button">'+ico(key)+'<span>'+title[key]+'</span><b></b></button>'
$('tabs').innerHTML=sections.map(([label,keys])=>'<div class="sec">'+label+'</div>'+keys.map(shortcut).join('')).join('')
$('dock').innerHTML=shortcut('overview')+shortcut('projects')+'<button id="createMobile" aria-label="Tạo mới">'+ico('add')+'</button>'+shortcut('review')+'<button id="moreMenu">'+ico('menu')+'Menu</button>'
$('hamb').innerHTML=ico('menu')
$('lookup').innerHTML=ico('search')+'<span>Tìm dự án, công việc, nhân sự…</span><kbd>Ctrl K</kbd>'
function drawer(on){
 sidebarOpen=on;document.body.classList.toggle('menuOpen',on);$('shade').hidden=!on
 $('hamb').setAttribute('aria-expanded',String(on));$('workspace').inert=on;$('dock').inert=on
 if(on)$('hideSide').focus()
}
$('hamb').onclick=$('moreMenu').onclick=()=>drawer(true)
$('hideSide').onclick=$('shade').onclick=()=>drawer(false)
window.addEventListener('resize',()=>{if(innerWidth>960&&sidebarOpen)drawer(false)})
function showFind(){
 if(!s||s.me?.role==='member')return
 $('term').value='';searchAll();$('finder').showModal();$('term').focus()
}
function searchAll(){
 const v=$('term').value.trim()
 const link=(goTo,id,text,suffix)=>action(goTo,'<span>'+esc(text)+'</span><small>'+esc(suffix)+'</small>',id,'hit')
 $('hits').innerHTML=[
 ...Object.entries(title).filter(([k,n])=>includes(n,v)).map(([k,n])=>link('nav',k,n,'Mục')),
 ...s.projects.filter(p=>includes(p.title,v)).map(p=>link('detail',p.id,p.title,'Dự án')),
 ...s.jobs.filter(j=>includes('#'+j.id+' '+j.team+' '+j.title+' '+(j.note||''),v)).map(j=>link('job',j.id,j.title,'#'+j.id)),
 ...directory.map(([n,f,d,r],i)=>includes([n,d,r].join(' '),v)?link('staff',i,n,'Tầng '+f+' · '+d):'').filter(Boolean)
 ].slice(0,50).join('')||blank('Không tìm thấy kết quả')
}
$('term').oninput=searchAll;$('lookup').onclick=showFind;$('exitSearch').onclick=()=>$('finder').close()
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&sidebarOpen)drawer(false)
 if(!document.querySelector('dialog[open]')&&!document.body.classList.contains('employee')&&e.key.toLowerCase()==='k'&&(e.metaKey||e.ctrlKey)&&!$('box').open){e.preventDefault();showFind()}
})

function pSelect(id=0,label='Việc độc lập'){
 return '<select id="pid" name="project">'+opt(0,label)+active().map(p=>opt(p.id,p.title,p.id===+id)).join('')+'</select>'
}
function teamField(value='',id=''){
 return memberPicker(s,id)+field('who',s.accounts?.length?'Tên hiển thị nếu không gắn tài khoản':'Người hoặc đội phụ trách','<input id="who" name="team" list="peopleList" maxlength="42" placeholder="Điều phối" value="'+esc(value)+'"><datalist id="peopleList">'+teams().map(v=>opt(v,v)).join('')+'</datalist>')
}
const deadlineField=(value=0,required=false)=>field('due',(required?'Giờ đăng':'Hạn')+' theo giờ Việt Nam','<input type="datetime-local" name="due" id="due" value="'+stamp(value)+'" '+(required?'required':'')+'>')
const titleField=(v='',label='Tên công việc')=>field('jobName',label,'<input id="jobName" name="title" required maxlength="96" value="'+esc(v)+'">')
const memo=(label,v='')=>field('desc',label,'<textarea rows="3" id="desc" name="note" maxlength="450">'+esc(v)+'</textarea>')
const urlField=(url='')=>field('link','Liên kết HTTPS tùy chọn','<input id="link" name="url" type="url" placeholder="https://…" maxlength="560" value="'+esc(url)+'">')
const act=(op,d={})=>change('action',{...d,op})
function newTask(assigned='',pid=0,j=null,member=''){
 const pj=proc(pid)
 pop(j?'Chỉnh sửa #'+j.id:'Giao việc mới',titleField(j?.title)+teamField(j?.team||assigned||pj?.team,j?j.member:member||pj?.member)+(j?'':field('pid','Dự án',pSelect(pid)))+deadlineField(j?.due||0)+memo('Yêu cầu bàn giao',j?.note)+'<label><input type="checkbox" name="urgent" '+(j?.urgent?'checked':'')+'>Ưu tiên cao</label>',j?'Lưu thay đổi':'Tạo công việc',async d=>{
  if(j&&(j.member||j.phase>0)&&d.member!==undefined&&d.member!==(j.member||'')&&!confirm('Giao lại việc sẽ chuyển về Chờ nhận và bỏ các trao đổi, bản đã nộp của người cũ khỏi thẻ này. Tiếp tục?'))throw Error('cancelled')
  await act(j?'edit':'task',{...d,id:j?.id,project:+d.project||0,urgent:!!d.urgent,due:asVN(d.due)})
  query=team='';if(!j)switchTo(d.project>0?'projects':'board',+d.project||0)
 })
}
function newProject(i=0){
 const fields=field('template','Mẫu quy trình','<select name="template" id="template">'+templates.map(([name],k)=>opt(k,name,i===k)).join('')+'</select>')+'<p id="preview"></p>'
 pop('Giao dự án',titleField('','Tên dự án')+fields+teamField()+deadlineField()+memo('Mục tiêu và yêu cầu')+'<p>Các bước được chia hạn đều đến ngày kết thúc nếu bạn đặt hạn. Bạn có thể sửa người phụ trách từng bước.</p>','Tạo dự án',async d=>{
  await act('project',{...d,template:+d.template,due:asVN(d.due)});switchTo('projects',s.projects[0].id)
 })
 $('template').onchange=()=>$('preview').textContent=templates[+$('template').value][2].join(' → ');$('template').onchange()
}
function newPost(){
 const when=calDay?Date.parse(calDay+'T18:00+07:00'):0
 pop('Lên lịch đăng',titleField('','Tiêu đề')+field('chan','Kênh','<select name="channel" id="chan">'+['Facebook','TikTok','YouTube','Zalo','Website','Instagram'].map(v=>opt(v,v)).join('')+'</select>')+field('pid','Dự án',pSelect(0,'Không gắn dự án'))+deadlineField(when>clock()?when:0,true)+urlField()+'<p>Lịch nhắc bạn đăng bài thủ công. Khi đã ghép Zalo và bật báo tin, bot sẽ nhắc vào giờ này.</p>','Lưu lịch',async d=>{await act('post',{...d,project:+d.project,due:asVN(d.due)});calDay=d.due.slice(0,10);month=calDay.slice(0,7);switchTo('calendar')})
}
$('add').onclick=()=>{if(s)newTask()}
$('projectBtn').onclick=()=>{if(s)newProject()}
$('createMobile').onclick=()=>{if(s)newTask()}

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
$('sign').onclick=()=>!live?login():pop('Đăng xuất','<p>Bot và các công việc vẫn chạy trên Cloudflare. Lần sau hãy dùng /web trên Zalo hoặc cấp lại liên kết quản trị riêng.</p>','Đăng xuất',async()=>{await api('logout',{});location.reload()})
function cityItem(j){
 const c=j.city,ended=c.state==='stopped'
 return '<div class="fromCity">'+chip(ended?'Đã dừng':stages[j.phase],ended?2:j.phase)+' <b>'+c.percent+'%</b>'+
 '<progress max="100" value="'+c.percent+'"></progress><small>Cập nhật '+df(c.updated,true)+'</small></div>'
}
function item(j){
 const controls=j.city?'':j.member&&j.phase<2?chip(j.phase===0?'Chờ nhân viên nhận':'Nhân viên đang làm',1):j.kind==='task'?[button('take','Nhận việc',j.id),button('submit','Gửi duyệt',j.id),button('approve','Duyệt',j.id,'mint')+button('return','Làm lại',j.id),''][j.phase]:''
 return '<article><header>#'+j.id+' · '+esc(j.source)+'<span>'+df(j.created,true)+'</span></header><h3>'+esc(j.title)+'</h3>'+(j.urgent?chip('Ưu tiên cao',2):'')+(proc(j.project)?action('detail',esc(proc(j.project).title),j.project,'subtle'):'')+'<p>'+esc(j.team)+'</p>'+
 (j.city?cityItem(j):'')+(j.note&&(!j.city||!j.closed)?'<p class="rowText">'+esc(j.note)+'</p>':'')+
 (j.due&&!j.closed?'<div class="due '+(j.late?'late':'')+'">Hạn '+df(j.due,true)+'</div>':'')+
 (j.feedback?'<p class="rowText late">Yêu cầu sửa · '+esc(j.feedback)+'</p>':'')+outURL(j)+
 (j.result?'<p class="rowText done">'+esc(j.result)+'</p>':'')+
 (j.end&&!j.closed?'<progress max="100" value="0" data-job="'+j.id+'"></progress><small></small>':'')+
 (j.closed?'<small class="done">Hoàn tất · '+df(j.closed,true)+'</small>':'')+
 (j.city&&!j.closed?button('stopCity','Dừng theo dõi',j.id,'subtle'):'')+
   (!j.closed?'<a class="subtle see3d" href="/aurora.html#work-'+j.id+'">Xem trong 3D ↗</a>':'')+
   detailsFor(j,s)+ (controls?'<div class="flex">'+controls+(j.phase<2?action('edit','Sửa',j.id):'')+'</div>':'')+'</article>'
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
 const rows=s.jobs.filter(j=>(!stageFilter||(stageFilter==='open'?!j.closed:stageFilter==='late'?late(j):j.phase===+stageFilter))&&(!team||team===j.team)&&(/^#\d+$/.test(query)?'#'+j.id===query:includes([j.title,j.team,j.note,proc(j.project)?.title,'#'+j.id].join(' '),query)))
 $('lanes').className=layout==='kanban'?'board':layout==='list'?'duo':'card'
 if(layout!=='kanban'){
  $('lanes').innerHTML=layout==='list'?(rows.map(item).join('')||blank('Không có việc phù hợp')):extraViews(rows)
  timers();return
 }
 $('lanes').innerHTML=stages.map((name,i)=>{
  const subset=rows.filter(j=>j.phase===i)
  return '<section class="lane" style="--tone:'+['#425d81','#533fb3','#9a5300','#02745c'][i]+'"><h2>'+name+'<span>'+subset.length+'</span></h2>'+(subset.map(item).join('')||'<p>Chưa có việc</p>')+'</section>'
 }).join('');timers()
}
function board(){
 const teams=[...new Set(s.jobs.map(j=>j.team))]
 if(!teams.includes(team))team=''
 $('content').innerHTML='<div class="choices">'+[['kanban','Kanban'],['list','Danh sách'],['dates','Hạn chót'],['loads','Khối lượng']].map(([k,v])=>action('layout',v,k,layout===k?'picked':'')).join('')+'<div class="filters"><input aria-label="Tìm công việc" placeholder="Tìm tên việc, mã hoặc người phụ trách" id="q" type="search"><select id="team" aria-label="Lọc theo người phụ trách"><option value="">Tất cả nhân sự</option>'+teams.map(t=>'<option>'+esc(t)+'</option>').join('')+'</select></div><div class="board" id="lanes"></div>'
 if(stageFilter)$('lanes').insertAdjacentHTML('beforebegin',action('clearStage',(stageFilter==='open'?'Việc đang mở':stageFilter==='late'?'Quá hạn':stages[+stageFilter])+' &nbsp; ×',0,'clearStage'))
 $('q').value=query;$('team').value=team
 $('q').oninput=e=>{query=e.target.value;lanes()};$('team').onchange=e=>{team=e.target.value;lanes()}
 lanes()
}
function shop(){
 const active=s.jobs.filter(j=>!j.closed&&(j.end||['plane','rocket','heli','supply'].includes(j.city?.type)))
 $('content').innerHTML='<div class="duo products stack">'+Object.entries(kinds).map(([k,v])=>'<div class="card"><img alt="" src="/assets/'+({plane:'build',rocket:'launch',heli:'heli',supply:'jet'})[k]+'.webp"><div><h2>'+v[0]+'</h2><p>'+v[1]+' · '+v[2]+' giây<br>'+v[3]+'</p>'+button(k,k==='supply'?'Giao hàng':'Sản xuất','','mint')+'</div></div>').join('')+'</div><div class="card"><h2>Đang xử lý · '+active.length+'</h2><p>'+(live?'Cloudflare chạy đơn kể cả khi bạn đóng trang. Mở 3D trên tên miền này để nhận thành phẩm.':'Bản thử chia sẻ tiến độ với bảng việc 3D trên trình duyệt này. Đăng nhập để nhận thành phẩm trực tuyến.')+'</p><div class="duo">'+active.map(item).join('')+'</div><div class="flex">'+button('day','Ban ngày')+button('night','Ban đêm')+'<a class="plain" href="/aurora.html#factory">Mở xưởng 3D</a></div></div>'
 timers()
}
function report(){
 const rows=Object.create(null)
 for(const j of s.jobs){rows[j.team]??={n:0,done:0};rows[j.team].n++;if(j.closed)rows[j.team].done++}
 $('content').innerHTML='<div class="numbers">'+Object.keys(kinds).map(k=>'<div><b>'+(s.counts[k]+(s.cityMade?.[k]||0))+'</b>'+kinds[k][0]+'</div>').join('')+'</div><div class="duo"><section class="card"><h2>Tiến độ nhân sự</h2><p>Đã xong '+s.jobs.filter(j=>j.closed).length+' / '+s.jobs.length+' việc gần nhất · '+s.jobs.filter(j=>j.late&&!j.closed).length+' việc quá hạn</p>'+Object.entries(rows).map(([k,v])=>'<div class="rule">'+esc(k)+' · '+v.done+'/'+v.n+'<progress max="'+v.n+'" value="'+v.done+'"></progress></div>').join('')+'</section><section class="card"><h2>Nhật ký</h2>'+(s.feed.map(v=>'<div class="rule"><small>'+df(v.at,true)+'</small><div>'+esc(v.note)+'</div></div>').join('')||'<p>Chưa có hoạt động.</p>')+'</section></div>'
}

function bot(){
 const commands=[['/viec Kiểm tra A1 | @NV001','Giao cho mã nhân viên đang hoạt động'],['/duan · /lich','Dự án và lịch đăng kênh'],['/kho · /quy','Xem tồn kho và số dư'],['/tin Nội dung','Viết tin nội bộ'],['/trangthai','Tiến độ và mã việc'],['/viec Khảo sát | Thu Hà','Giao việc'],['/nhan 12','Nhận việc số 12'],['/xong 12 Đã khảo sát','Gửi kết quả'],['/duyet 12 · /tralai 12','Duyệt hoặc yêu cầu làm lại'],['/maybay · /tenlua','Đặt đơn sản xuất'],['/tructhang · /tiepvan','Lắp trực thăng hoặc giao hàng'],['/ngay · /dem','Ánh sáng mô hình'],['/bat · /tat','Báo khi hoàn tất'],['/nhac 18 · /huy','Báo cáo hằng ngày hoặc tắt thông báo'],['/baocao','Xem báo cáo ngay'],['/web','Lấy mã đăng nhập điện thoại']]
 let panel=''
 if(!live)panel='<h2>Điều hành từ điện thoại</h2><p>Đặt đơn sản xuất hoặc giao việc bằng Zalo. Công việc đã xác nhận trên máy chủ tiếp tục chạy khi bạn tắt máy tính.</p><p>Chủ văn phòng dùng tệp kích hoạt riêng lần đầu. Nếu đã ghép bot, hãy nhắn <code>/web</code> để lấy mã đăng nhập.</p>'+button('login','Đăng nhập quản trị','','mint')
 else if(!s.connected)panel='<h2>Kết nối bot của bạn</h2><p>Tìm Zalo Bot Manager trên Zalo. Chọn Tạo bot và dùng token của một bot riêng dành cho Aurora. Hãy ngắt chế độ cục bộ trước.</p><p>Token được gửi tới máy chủ Cloudflare của bạn để đăng ký webhook. Bot đang có webhook khác sẽ được giữ nguyên.</p>'+button('connect','Nhập Bot Token','','mint')
 else if(!s.paired)panel='<h2>'+esc(s.bot)+'</h2><p>Gửi lệnh dưới đây trong tin nhắn riêng tới đúng bot. Người gửi đúng mã đầu tiên có quyền điều hành. Không chia sẻ mã.</p>'+(s.code?'<code class="pin" id="pin">/ghep '+esc(s.code)+'</code><p>Hết hạn lúc '+df(s.expires)+' theo giờ Việt Nam.</p><div class="flex">'+button('copy','Sao chép lệnh','','mint')+button('pair','Đổi mã')+'</div>':button('pair','Tạo mã 3 phút','','mint'))
 else panel='<h2>'+esc(s.bot)+' · Đã ghép</h2><p>Bot chỉ nhận cuộc trò chuyện riêng đã ghép. Nhắn /web để đăng nhập trên thiết bị khác.</p><div class="line"><span>Đã gửi '+s.sent+' tin</span><span>'+s.queued+' chờ · '+s.failed+' lỗi</span></div><p>'+esc(s.lastError)+'</p><div class="flex">'+button('prefs','Cài đặt báo tin','','mint')+button('test','Gửi tin thử')+'</div><p>Thông báo '+(s.alerts?'bật':'tắt')+' · Báo cáo '+(s.daily?s.hour+'h Việt Nam':'tắt')+'</p>'
 if(live&&s.bot)panel+='<div class="rule"></div><p>'+button('disconnect','Ngắt kết nối','','danger')+'</p>'
 $('content').innerHTML='<div class="duo"><div><section class="card stack">'+panel+'</section><section class="card"><h2>Quyền riêng tư</h2><p>Không gửi token qua tin nhắn. Lệnh sản xuất là mô phỏng, không có lệnh phóng từ xa. Zalo áp dụng hạn mức nhắn tin của bot.</p><a class="plain" target="_blank" rel="noopener" href="https://docs.zaloplatforms.com/docs/BOT/create_bot">Hướng dẫn tạo Zalo Bot</a></section></div><section class="card"><h2>Sổ tay lệnh Zalo</h2>'+commands.map(([k,d])=>'<div class="rule"><code>'+k+'</code><div>'+d+'</div></div>').join('')+'</section></div>'
}
function row(j){
 return action('job',avatar(j.team,j.id)+'<span class="bodytext"><strong>'+(j.urgent?'↑ ':'')+esc(j.title)+'</strong><small class="'+(late(j)?'late':'')+'">#'+j.id+' · '+esc(j.team)+(j.due?' · '+df(j.due,true):'')+'</small></span>'+stateChip(j),j.id,'jobrow')
}
const rows=(a,empty='Chưa có công việc')=>a.length?a.map(row).join(''):blank(empty)
const pull=(label,val,k,color,icon=k)=>action('nav',ico(icon)+'<span>'+label+'</span><b>'+val+'</b>',k,'metric c'+color)
function metrics(){
 return '<div class="metrics">'+pull('Đang làm',list().filter(j=>j.phase===1).length,'board',0)+pull('Chờ duyệt',needs().length+acceptReady().length,'review',1)+pull('Quá hạn',list().filter(late).length,'board',2,'alert')+pull('Đã xong',s.jobs.filter(j=>j.closed).length,'outputs',3,'done')+'</div>'
}
function projectCard(p){
 const a=tasks(p),n=a.filter(j=>j.closed).length
 return action('detail',image(art(p))+'<span class="bodytext"><strong>'+esc(p.title)+'</strong><small>'+esc(p.team)+' · '+(p.closed?'Đã nghiệm thu':n+' / '+a.length+' việc')+'</small><progress value="'+n+'" max="'+(a.length||1)+'"></progress></span>',p.id,'proj')
}
function showToday(){
 const busy=list().sort(byDue),due=busy.filter(j=>j.due&&j.due<midnight()+86400000)
 const next=s.posts.filter(p=>!p.done).sort((a,b)=>a.due-b.due)[0]
 const hero='<div class="welcome"><div><small>'+esc(longDate(clock()))+'</small><h2>'+ (due.length?due.length+' việc cần xử lý':'Lịch làm việc hôm nay')+'</h2><p>'+busy.length+' việc mở · '+active().length+' dự án đang triển khai</p><div class="flex">'+go('review','Chờ tôi duyệt '+ico('arrow'),'mint')+'<a href="/aurora.html#hq" class="glass">Vào trụ sở</a></div></div></div>'
 return hero+metrics()+'<div class="two"><div>'+group('Việc cần chú ý',go('board','Xem tất cả →'),rows([...new Set([...needs(),...due,...busy])].slice(0,6),'Chưa có việc. Chọn Giao việc để bắt đầu.'))+group('Hoạt động mới',go('feed','Bảng tin'),journal(3))+'</div><div>'+group('Dự án đang chạy',go('projects','Tất cả →'),active().slice(0,3).map(projectCard).join('')||blank('Bắt đầu với một mẫu quy trình',go('flows','Chọn mẫu')))+group('Lịch đăng gần nhất',go('calendar','Mở lịch'),next?postRow(next):blank('Lịch đang trống',action('schedule','Thêm lịch')) )+'</div></div>'
}
function journal(n){return s.feed.slice(0,n).map(r=>'<div class="event"><i></i><div>'+esc(r.note)+'<small>'+df(r.at,true)+'</small></div></div>').join('')||blank('Chưa có hoạt động')}
function review(){
 const a=acceptReady()
 return group('Chờ duyệt thành phẩm',chip(needs().length,1),'<div class="duo">'+(needs().map(item).join('')||blank('Đã xử lý hết yêu cầu duyệt'))+'</div>')+group('Chờ nghiệm thu dự án',chip(a.length,2),a.map(projectCard).join('')||blank('Dự án hiện ở đây khi mọi bước đã được duyệt.'))
}
function mine(){
 const available=teams()
 if(!available.includes(myTeam))myTeam=available[0]
 const a=s.jobs.filter(j=>j.team===myTeam)
 return group('Theo người phụ trách',action('assign','Giao thêm việc',myTeam,'mint'),'<p>Chọn tên để theo dõi việc của bạn.</p><select id="me" aria-label="Người phụ trách">'+available.map(x=>opt(x,x,x===myTeam)).join('')+'</select>')+'<div class="duo">'+group('Cần xử lý','',rows(a.filter(j=>!j.closed).sort(byDue)))+group('Đã hoàn thành','',rows(a.filter(j=>j.closed)))+'</div>'
}
function projects(){
 const p=proc(selected)
 if(p){
  const a=tasks(p),done=a.filter(x=>x.closed).length
  return '<div class="path">'+go('projects','← Tất cả dự án')+(p.closed?chip('Đã nghiệm thu',3):action('addStep','＋ Thêm việc',p.id))+'</div>'+group(esc(p.title),!p.closed&&done===a.length?action('accept','Nghiệm thu',p.id,'mint'):chip(done+' / '+a.length+' việc',1),'<p>'+esc(templates[p.template][0])+' · '+esc(p.team)+(p.due?' · Hạn '+df(p.due,true):'')+'</p><div class="rowText">'+esc(p.note)+'</div><progress value="'+done+'" max="'+(a.length||1)+'"></progress><div class="flex">'+action('chat','Trao đổi dự án',p.id)+action('library','Xem thành phẩm',p.id)+'</div>')+'<div class="steps">'+a.map((j,i)=>'<div><span class="step">'+(i+1)+'</span>'+item(j)+'</div>').join('')+'</div>'
 }
 return '<div class="path"><b>'+s.projects.length+' dự án · '+active().length+' đang mở</b>'+go('flows','7 mẫu quy trình →')+'</div><div class="grid3">'+(s.projects.map(p=>'<section class="card tile">'+image(art(p))+'<div>'+chip(p.closed?'Đã nghiệm thu':templates[p.template][0],p.closed?3:1)+'<h2>'+esc(p.title)+'</h2><p>'+esc(p.team)+(p.due?' · '+df(p.due,true):'')+'</p><progress max="'+(tasks(p).length||1)+'" value="'+tasks(p).filter(j=>j.closed).length+'"></progress><div class="path"><small>'+tasks(p).filter(j=>j.closed).length+' / '+tasks(p).length+' việc</small>'+action('detail','Chi tiết →',p.id)+'</div></div></section>').join('')||blank('Bắt đầu bằng mẫu quy trình',action('template','Giao dự án',0,'mint')))+'</div>'
}
function flows(){
 return '<div class="grid3">'+templates.map(([name,pic,steps],i)=>'<section class="card tile">'+image(pic)+'<div><small>QUY TRÌNH 0'+(i+1)+'</small><h2>'+name+'</h2><ol>'+steps.map(v=>'<li>'+v+'</li>').join('')+'</ol>'+action('template','Dùng mẫu này',i,'mint')+'</div></section>').join('')+'</div>'
}
function loadRows(a){
 const m=new Map()
 a.forEach(j=>{if(!m.has(j.team))m.set(j.team,[]);m.get(j.team).push(j)})
 return [...m].sort((a,b)=>b[1].length-a[1].length).map(([name,v])=>{
  const done=v.filter(j=>j.closed).length
  return action('member',avatar(name,v[0].id)+'<span class="bodytext"><strong>'+esc(name)+'</strong><progress max="'+v.length+'" value="'+done+'"></progress><small>'+done+' / '+v.length+' hoàn tất · '+v.filter(late).length+' trễ</small></span>'+chip(v.length-done+' mở',1),name,'jobrow')
 }).join('')||blank('Chưa có dữ liệu')
}
function extraViews(a){
 if(layout==='dates'){
  const day=midnight()+86400000
  return [['Quá hạn',a.filter(late)],['Hôm nay',a.filter(j=>j.due&&j.due<day&&!late(j)&&!j.closed)],['Sắp tới',a.filter(j=>j.due>=day&&!j.closed)],['Chưa có hạn',a.filter(j=>!j.due&&!j.closed)]].map(([name,v])=>group(name,chip(v.length),rows(v.sort((a,b)=>a.due-b.due)))).join('')
 }
 return loadRows(a)
}
function outputs(){
 const a=s.jobs.filter(j=>j.kind==='task'&&j.phase>=2&&(!prodFilter||j.project===prodFilter)&&includes([j.title,j.team,j.result].join(' '),outputQuery))
 return '<div class="filters"><input id="filterOut" type="search" aria-label="Tìm kết quả" placeholder="Tìm thành phẩm…" value="'+esc(outputQuery)+'"><select id="outProj" aria-label="Lọc dự án">'+opt(0,'Tất cả dự án')+s.projects.map(p=>opt(p.id,p.title,p.id===prodFilter)).join('')+'</select></div><div id="works" class="grid3">'+(a.map(j=>'<section class="card tile">'+image(art(proc(j.project)))+'<div>'+stateChip(j)+'<h2>'+esc(j.title)+'</h2><small>'+esc(j.team)+' · #'+j.id+'</small><p class="rowText">'+esc(j.result)+'</p><div class="flex">'+action('job','Chi tiết',j.id)+outURL(j)+'</div></div></section>').join('')||blank('Thành phẩm hiện ra khi gửi duyệt.'))+'</div>'
}
function postRow(p){
 return '<div class="post"><div>'+chip(p.channel,1)+' <small class="'+(!p.done&&p.due<clock()?'late':'')+'">'+df(p.due,true)+'</small><h3>'+esc(p.title)+'</h3><small>'+esc(proc(p.project)?.title||'')+'</small></div><div class="flex">'+outURL(p)+(p.done?chip('Đã đăng',3):action('posted','Đã đăng',p.id)+action('cancelPost','Hủy lịch',p.id,'subtle'))+'</div></div>'
}
function calendar(){
 if(!month)month=date().slice(0,7)
 const first=new Date(month+'-01T00:00:00Z'),offset=(first.getUTCDay()+6)%7,end=new Date(first.getTime()+32*86400000);end.setUTCDate(0)
 const posts=s.posts.filter(p=>date(p.due).startsWith(calDay||month)).sort((a,b)=>a.due-b.due)
 let grid='<div class="days">'+['T2','T3','T4','T5','T6','T7','CN'].map(v=>'<small>'+v+'</small>').join('')+'<span></span>'.repeat(offset)
 for(let i=1;i<=end.getUTCDate();i++){
  const k=month+'-'+String(i).padStart(2,'0'),n=s.posts.filter(p=>date(p.due)===k).length
  grid+=action('day',i+(n?'<small>'+n+' bài</small>':''),k,(k===date()?'now ':'')+(calDay===k?'chosen':''))
 }
 return '<div class="two">'+group('Tháng '+month.split('-').reverse().join('/'),'<div class="flex">'+action('month','‹',-1)+action('month','Hôm nay',0)+action('month','›',1)+'</div>',grid+'</div><p>Chọn ngày để xem bài. Bạn tự đăng lên kênh đã chọn.</p>')+group(calDay?calDay.split('-').reverse().join('/'):'Cả tháng',action('schedule','＋ Lên lịch',0,'mint'),(calDay?action('day','Xem cả tháng','','subtle'):'')+(posts.map(postRow).join('')||blank('Chưa có lịch đăng')))+'</div>'
}

function people(){
 const labels=opt(0,'Tất cả 8 tầng')+floors.map((n,i)=>opt(i+1,'Tầng '+(i+1)+' · '+n,floor===i+1)).join('')
 return '<div class="filters"><input type="search" id="personQ" value="'+esc(personQ)+'" placeholder="Tìm tên, chuyên môn…" aria-label="Tìm nhân sự"><select id="floor" aria-label="Lọc tầng">'+labels+'</select><a class="plain" href="/aurora.html#team">Nhân sự trong 3D ↗</a></div><div id="staffList" class="grid3">'+staffList()+'</div>'
}
function staffList(){
 return directory.map(([name,f,dept,role],i)=> (!floor||floor===f)&&includes([name,dept,role,floors[f-1]].join(' '),personQ)?'<section class="card person" id="staff-'+i+'"><div class="flex">'+avatar(name,i)+'<div><strong>'+esc(name)+'</strong><small>Tầng '+f+' · '+esc(dept)+'</small></div></div><p>'+esc(role)+'</p><div class="path">'+action('member',list().filter(j=>j.member?s.accounts?.some(a=>a.id===j.member&&a.staff===i):j.team===name).length+' việc mở',name,'subtle')+access.directory(i,name,action)+'</div></section>':'').join('')||blank('Không tìm thấy nhân sự')
}
function city(){
 return group('Hoạt động trong thành phố','<a class="mint" href="/aurora.html#work">Mở bảng việc 3D ↗</a>',
  '<p>Các nhiệm vụ mô phỏng được ghi vào Công việc khi bạn chạy chúng trong thành phố. Nhân viên thật tự nhận và nộp kết quả bằng tài khoản của mình.</p>'+
  (s.jobs.filter(j=>j.city).slice(0,6).map(item).join('')||blank('Chưa có nhiệm vụ mô phỏng.')))+
  '<div class="grid3">'+[['hq','Trụ sở','Tham quan tầng 4','hq'],['room','Danh bạ','96 nhân sự trong 8 tầng','team'],['build','Xưởng chế tạo','Quan sát quá trình lắp ráp','factory'],['jet','Sân bay','Tự lái máy bay','pilot'],['heli','Bãi đáp H','Trực thăng và tiếp vận','heli'],['launch','Trạm AU 07','Kiểm tra và phóng vệ tinh','pad'],['moon','Trạm Selene','Lên tàu tới Mặt Trăng','moon'],['room','Nhiệm vụ 3D','Giao việc trong thành phố','job'],['hq','Trung tâm Aurora','Huy hiệu, hình ảnh và bản lưu','hub']].map(([pic,n,desc,k])=>'<a class="card tile" href="/aurora.html#'+k+'">'+image(pic)+'<div><h2>'+n+' ↗</h2><p>'+desc+'</p></div></a>').join('')+'</div>'
}
function news(chat=false){
 const msgs=s.messages.filter(m=>m.channel===(chat?'chat':'news')&&(!chat||!chatProject||m.project===chatProject))
 return '<div class="two"><div>'+group(chat?'Trao đổi nội bộ':'Thông báo',action(chat?'write':'announce',chat?'Viết tin':'Đăng tin',0,'mint'),(chat?'<p>Ghi chú và tin nhắn từ các thiết bị dùng chung văn phòng. Gửi /tin kèm nội dung từ Zalo để lưu tại đây.</p><select id="room" aria-label="Trao đổi theo dự án">'+opt(0,'Tất cả hội thoại')+s.projects.map(p=>opt(p.id,p.title,p.id===chatProject)).join('')+'</select>':'')+(msgs.map(m=>'<div class="event">'+avatar(m.source,m.id)+'<div><b>'+esc(m.source)+(m.project?' · '+esc(proc(m.project)?.title):'')+'</b><small>'+df(m.created,true)+'</small><p class="rowText">'+esc(m.note)+'</p></div></div>').join('')||blank('Chưa có nội dung')))+'</div>'+group('Nhật ký gần đây',go('report','Báo cáo'),journal(chat?5:20))+'</div>'
}
function classicSummary(){
 return metrics()+'<div class="two"><div>'+group('Phân bổ công việc',go('board','Bảng việc'),loadRows(s.jobs))+group('Tiến độ dự án',go('projects','Tất cả'),s.projects.slice(0,6).map(projectCard).join('')||blank('Chưa có dự án'))+'</div><div>'+group('Tình hình vận hành',go('shop','Mở xưởng'),Object.entries(kinds).map(([k,v])=>'<div class="path"><span>'+v[0]+'</span>'+chip((s.counts[k]+(s.cityMade?.[k]||0)),3)+'</div>').join('')+'<hr><div class="path">'+go('handover','Chờ bàn giao')+chip(s.handoffs.filter(h=>h.status==='open').length,1)+'</div><div class="path">'+go('cash','Số dư sổ quỹ')+esc(money(balance(s)))+'</div>')+group('Nhật ký','',journal(6))+'</div></div>'
}
function overview(){
 const open=list(),overdue=open.filter(late),due=open.filter(j=>j.due).sort((a,b)=>a.due-b.due)
 const today=due.filter(j=>j.due>=midnight()&&j.due<midnight()+86400000)
 const pending=needs().length+acceptReady().length
 const message=overdue.length?'Bạn có '+overdue.length+' việc quá hạn cần xử lý.':today.length?'Có '+today.length+' việc đến hạn hôm nay.':pending?'Có '+pending+' mục đang chờ bạn duyệt.':'Không có việc nào đến hạn hôm nay.'
 const hero='<section class="spaceHero welcome"><div class="stardust"></div><div class="orbitArt"><img src="/assets/miu.webp" alt=""></div>'+
  '<div class="greeting"><small>✦ &nbsp; '+esc(longDate(clock()))+'</small><h2>Chào bạn, mình là Miu!</h2><p>'+message+'</p><div class="jump"><button type="button" data-miu="Nên làm gì trước?">Gợi ý ưu tiên '+ico('arrow')+'</button>'+action('view','Khối lượng','loads')+'</div></div></section>'
 const metrics='<div class="metrics">'+pull('Dự án đang chạy',active().length,'projects',4)+action('stage',ico('board')+'<span>Việc đang mở</span><b>'+open.length+'</b>','open','metric c0')+pull('Chờ tôi duyệt',pending,'review',1)+action('stage',ico('alert')+'<span>Quá hạn</span><b>'+overdue.length+'</b>','late','metric c2')+'</div>'
 const total=s.jobs.length,colors=['#acb9d5','#7160e8','#ffb554','#25bda6']
 let angle=0
 const slices=[],keys=stages.map((name,i)=>{
  const n=s.jobs.filter(j=>j.phase===i).length,start=angle
  angle+=total?360*n/total:0
  if(n)slices.push(colors[i]+' '+start+'deg '+angle+'deg')
  return action('stage','<i style="background:'+colors[i]+'"></i>'+name+'<b>'+n+'</b>',i,'slice')
 }).join('')
 const chart='<div class="orbitChart"><div class="ring" style="background:'+(total?'conic-gradient('+slices.join(',')+')':'#eceefa')+'"><span><strong>'+total+'</strong>công việc</span></div><div>'+keys+'</div></div>'
 const projects=active().slice().sort((a,b)=>(a.due||Infinity)-(b.due||Infinity)).slice(0,4).map(p=>{
  const jobs=tasks(p),done=jobs.filter(j=>j.closed).length,pct=jobs.length?Math.round(done*100/jobs.length):0
  return action('detail',image(art(p))+'<span class="bodytext"><strong>'+esc(p.title)+'</strong><small>'+esc(p.team)+' · '+done+'/'+jobs.length+' việc</small><progress value="'+pct+'" max="100" aria-label="Tiến độ"></progress></span><b>'+pct+'%</b>',p.id,'proj')
 }).join('')
 return hero+metrics+livePanel()+'<div class="missionGrid">'+
  group('Tiến độ dự án',go('projects','Tất cả →'),projects||blank('Chưa có dự án đang chạy',go('flows','Chọn quy trình')))+
  group('Trạng thái công việc',action('view','Kanban →','kanban','subtle'),chart)+
  group('Hạn gần nhất',action('view','Lịch hạn →','dates','subtle'),rows(due.slice(0,5),'Chưa có việc đặt hạn'))+
  group('Hoạt động gần đây',go('feed','Bảng tin →'),journal(4))+'</div>'+
  '<details class="moreStats" '+(showMore?'open':'')+'><summary>Phân bổ công việc và tình hình vận hành</summary>'+classicSummary()+'</details>'
}
let showMore=false
function stats(){
 const timed=s.jobs.filter(j=>j.closed&&j.due),onTime=timed.filter(j=>j.closed<=j.due).length
 const checks=s.jobs.filter(j=>j.closed&&j.submitted),avg=checks.reduce((n,j)=>n+j.closed-j.submitted,0)/checks.length
 const lines=[['Đúng hạn',timed.length?Math.round(100*onTime/timed.length)+'%':'—'],['Đã duyệt',s.jobs.filter(j=>j.closed&&j.kind==='task').length],['Lượt trả lại',s.jobs.reduce((n,j)=>n+(j.returns||0),0)],['Duyệt trung bình',checks.length?Math.round(avg/60000)+' phút':'—']]
 return '<div class="path"><small>Đúng hạn tính trên '+timed.length+' việc có hạn đã hoàn tất.</small>'+action('export',ico('down')+' Xuất CSV','tasks')+'</div><div class="numbers">'+lines.map(([name,n])=>'<div><b>'+n+'</b>'+name+'</div>').join('')+'</div>'
}
function csv(what){
 const data=what==='cash'?[['Mã','Ngày giờ VN','Số tiền VND','Nội dung','Mã bàn giao','Trạng thái','Lý do hủy'],...s.ledger.map(v=>[v.id,stamp(v.at),v.value,v.note,v.handoff||'',v.voided?'Hủy':'Đã ghi',v.reason])]:
 what==='stock'?[['Mặt hàng','Đã sản xuất','Tồn kho','Giữ chỗ','Khả dụng'],...s.catalog.map((v,i)=>[v,...Object.values(stock(s,i))])]:
 what==='deliveries'?[['Mã','Người nhận','Hàng','Số lượng','Giá trị','Đã thu','Trạng thái','Thời điểm'],...s.handoffs.map(h=>[h.id,h.recipient,s.catalog[h.sku],h.qty,h.amount,paid(s,h),statusH[h.status],stamp(h.closed||h.created)])]:
 [['Mã','Dự án','Nội dung','Phụ trách','Trạng thái','Hạn VN','Đã xong','Kết quả','Liên kết'],...s.jobs.map(j=>[j.id,proc(j.project)?.title,j.title,j.team,stages[j.phase],stamp(j.due),stamp(j.closed),j.result,j.url])]
 const safe=x=>{let a=String(x??'');if(typeof x!=='number'&&/^\s*[=+@-]/.test(a))a="'"+a;return '"'+a.replaceAll('"','""')+'"'}
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(['\ufeff'+data.map(row=>row.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 link.download='Aurora-'+what+'-'+date()+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
const money=n=>n.toLocaleString('vi-VN')+' ₫'
const statusH={open:'Giữ hàng',done:'Đã giao',cancelled:'Đã hủy'}
let showH='',cashType='',showStock=''
const totals=pairs=>'<div class="numbers">'+pairs.map(([name,value])=>'<div>'+name+'<b>'+esc(value)+'</b></div>').join('')+'</div>'
function inventory(){
 const skus=s.catalog.map((name,i)=>({name,i,...stock(s,i)}))
 const controls=action('sku','＋ Mặt hàng')+action('in','Nhập kho',0,'mint')+action('out','Xuất kho')+action('export','Xuất CSV','stock')
 return '<div class="flex stack">'+controls+'</div>'+totals([['Mặt hàng',skus.length],...['onHand','reserved','available'].map((v,i)=>[['Tồn kho','Giữ chỗ','Khả dụng'][i],skus.reduce((a,b)=>a+b[v],0)])])+group('Tồn kho',go('handover','Phiếu bàn giao →'),'<p>Đơn máy bay, tên lửa và trực thăng hoàn tất trên web hoặc trong 3D sẽ tăng tồn kho. Xuất kho không xóa phương tiện đã nhận trong thành phố.</p><div class="grid3">'+skus.map(v=>'<article class="sku"><div class="path"><strong>'+esc(v.name)+'</strong>'+chip(v.available+' khả dụng',v.available?3:2)+'</div><p>Tồn '+v.onHand+' · Giữ '+v.reserved+' · Sản xuất '+v.produced+'</p><div class="flex">'+action('in','Nhập',v.i)+(v.available?action('out','Xuất',v.i)+action('handoff','Bàn giao',v.i):'')+'</div></article>').join('')+'</div>')+group('Nhật ký nhập và xuất','',s.moves.slice(0,60).map(m=>'<div class="event">'+chip((m.delta>0?'+':'')+m.delta,m.delta>0?3:2)+'<div><b>'+esc(s.catalog[m.sku])+'</b> · '+esc(m.note)+'<small>'+df(m.at,true)+'</small></div></div>').join('')||blank('Chưa có phiếu nhập hoặc xuất'))
}
function handover(){
 const hs=s.handoffs.filter(h=>!showH||h.status===showH)
 const done=s.handoffs.filter(h=>h.status==='done')
 const bar='<div class="flex stack">'+action('handoff','＋ Tạo phiếu',0,'mint')+action('export','Xuất CSV','deliveries')+go('stock','Kho hàng →')+'</div>'
 return bar+totals([['Đang giữ hàng',s.handoffs.filter(h=>h.status==='open').length],['Đã bàn giao',done.length],['Đã thu',money(done.reduce((n,h)=>n+paid(s,h),0))],['Còn phải thu',money(done.reduce((n,h)=>n+h.amount-paid(s,h),0))]])+
 '<div class="choices">'+Object.entries({'':'Tất cả',...statusH}).map(([k,v])=>action('filterH',v,k,showH===k?'picked':'')).join('')+'</div><div class="duo">'+(hs.map(h=>{
 const owed=h.amount-paid(s,h)
 return group('BG'+h.id+' · '+esc(h.recipient),chip(statusH[h.status],h.status==='done'?3:h.status==='open'?1:0),'<p>'+h.qty+' × '+esc(s.catalog[h.sku])+' · '+df(h.created,true)+'</p><p>'+esc(h.note)+'</p><b>'+money(h.amount)+'</b>'+(h.status==='done'?'<p>Đã thu '+money(paid(s,h))+' · Còn '+money(owed)+'</p>':'')+'<div class="flex foot">'+(h.status==='open'?action('deliver','Xác nhận giao',h.id,'mint')+action('dismiss','Hủy phiếu',h.id):h.status==='done'&&owed?action('collect','Ghi nhận thu',h.id,'mint'):h.closed?'<small>'+df(h.closed,true)+'</small>':'')+'</div>')
 }).join('')||blank('Chưa có phiếu phù hợp',action('handoff','Tạo phiếu')))+'</div>'
}
function cash(){
 const entries=s.ledger.filter(v=>!v.voided)
 const income=entries.reduce((sum,e)=>sum+Math.max(e.value,0),0),now=balance(s)
 const due=s.handoffs.filter(h=>h.status==='done').reduce((n,h)=>n+h.amount-paid(s,h),0)
 const rows=s.ledger.filter(e=>!cashType||(cashType==='void'?e.voided:!e.voided&&(cashType==='in'?e.value>0:e.value<0)))
 return '<div class="flex stack">'+action('income','＋ Ghi thu',0,'mint')+action('expense','− Ghi chi')+action('export',ico('down')+' CSV','cash')+go('handover','Thu theo phiếu →')+'</div>'+totals([['Tổng thu',money(income)],['Tổng chi',money(income-now)],['Số dư',money(now)],['Còn phải thu',money(due)]])+group('Sổ quỹ nội bộ','', '<p>Ghi nhận thủ công bằng VND. Thu theo phiếu ở mục Bàn giao để giảm công nợ. Không thực hiện chuyển tiền.</p><div class="choices">'+[['','Tất cả'],['in','Thu'],['out','Chi'],['void','Đã hủy']].map(([k,v])=>action('cashType',v,k,cashType===k?'picked':'')).join('')+'</div>'+ (rows.map(e=>'<div class="entry"><div><strong>'+esc(e.note)+'</strong><small>#'+e.id+' · '+df(e.at,true)+(e.handoff?' · BG'+e.handoff:'')+'</small></div><b class="'+(e.voided?'strike':e.value>0?'positive':'late')+'">'+money(e.value)+'</b>'+(e.voided?'<small>Đã hủy · '+esc(e.reason)+'</small>':action('voidEntry','Hủy ghi',e.id,'subtle'))+'</div>').join('')||blank('Chưa có bút toán phù hợp')))
}

function trade(key,id){
 const label={in:'Nhập kho',out:'Xuất kho',handoff:'Tạo phiếu bàn giao',income:'Ghi thu',expense:'Ghi chi',collect:'Thu theo phiếu',sku:'Thêm mặt hàng',voidEntry:'Hủy ghi sổ',deliver:'Xác nhận đã giao',dismiss:'Hủy phiếu',posted:'Xác nhận đã đăng',cancelPost:'Hủy lịch đăng',accept:'Nghiệm thu dự án'}[key]
 if(!label)return
 const h=s.handoffs.find(h=>h.id===id)
 let inner=''
 if(key==='sku')inner=titleField('','Tên mặt hàng')
 if(['in','out','handoff'].includes(key)){
  const options=s.catalog.map((v,i)=>opt(i,v+' · còn '+stock(s,i).available,i===id)).join('')
  inner=field('sku','Mặt hàng','<select name="sku" id="sku">'+options+'</select>')+field('quantity','Số lượng','<input required type="number" name="qty" min="1" max="100000" id="quantity" value="1">')
  if(key==='handoff')inner+=field('recipient','Người nhận','<input required id="recipient" name="recipient" maxlength="72">')
 }
 if(['income','expense','collect','handoff'].includes(key)){
  const left=key==='collect'?h.amount-paid(s,h):0
  if(left)inner='<p>BG'+h.id+' · '+esc(h.recipient)+' · Còn '+money(left)+'</p>'
  inner+=field('amount',key==='handoff'?'Tổng giá trị phiếu (₫)':'Số tiền (₫)','<input type="number" id="amount" required name="amount" min="'+(key==='handoff'?0:1)+'" max="'+(left||1e12)+'" value="'+(left||(key==='handoff'?0:''))+'" inputmode="numeric">')
 }
 if(['handoff','collect','in','out','income','expense','voidEntry'].includes(key)){
  const required=!['collect','handoff'].includes(key)
  inner+=field('desc',key==='voidEntry'?'Lý do hủy':required?'Nội dung':'Ghi chú','<textarea id="desc" maxlength="220" rows="2" name="note" '+(required?'required':'')+'></textarea>')
 }
 if(!inner){
  const entity=key==='accept'?proc(id)?.title:['posted','cancelPost'].includes(key)?s.posts.find(p=>p.id===id)?.title:'BG'+id+' · '+h?.recipient
  inner='<p>'+esc(entity)+'</p><p>'+({deliver:'Trừ hàng đã giữ khỏi kho. Ghi nhận thu tiền sau khi giao.',dismiss:'Trả số hàng đang giữ về tồn khả dụng.',posted:'Chỉ xác nhận bạn đã đăng bài thủ công.',cancelPost:'Xóa lịch và dừng nhắc bài này.',accept:'Đóng dự án và lưu kết quả đã duyệt.'})[key]+'</p>'
 }
 pop(label,inner,label,async data=>{await act(key,{...data,id});note('Đã cập nhật '+(live?'văn phòng.':'bản thử.'))})
}
function livePanel(){
 const a=s.jobs.filter(j=>j.city&&!j.closed)
 const recent=s.jobs.filter(j=>j.city&&j.closed).sort((x,y)=>y.closed-x.closed)
 const jobs=[...a,...recent].slice(0,4)
 return '<section class="livePanel"><div class="sectionHead"><div><h2><i></i> Kết nối thành phố 3D</h2><small>'+'<span id="wire">'+(live?'Đã kết nối văn phòng':'Bản thử · Cùng trình duyệt')+'</span>'+' · '+a.length+' nhiệm vụ đang chạy</small></div><a class="plain" href="/aurora.html#work">Mở bảng việc 3D ↗</a></div>'+
 jobs.map(j=>action('job','<span class="bodytext"><strong>'+esc(j.title)+'</strong><small>'+esc(j.team)+' · '+esc(j.note)+'</small></span>'+chip(j.city.state==='stopped'?'Đã dừng':j.city.percent+'%',j.phase),j.id,'jobrow')).join('')+'</section>'
}
const renderers={accounts:()=>access.accounts(),today:showToday,projects,review,mine,people,city,chat:()=>news(true),feed:()=>news(false),flows,outputs,calendar,overview,stock:inventory,handover,cash}
function draw(){
 if(!s)return
 const member=s.me?.role==='member'
 document.body.classList.toggle('employee',member)
 window.Miu?.sync()
 $('personal').hidden=!member
 if(member){access.render();return}
 document.title=title[tab]+' · Aurora Work'
 $('sign').textContent=live?'Đăng xuất':'Đăng nhập'
 $('heading').textContent=title[tab]
 $('date').textContent=df(clock(),true)
 $('context').textContent=sections.find(([,v])=>v.includes(tab))[0]
 $('mode').className=live?'live':''
 $('mode').innerHTML=live?'<span>Văn phòng riêng · '+(s.paired?'Đã ghép Zalo':s.connected?'Chờ ghép Zalo':'Chưa ghép Zalo')+'</span>'+button('refresh','Làm mới'):'<span>Bản thử · Dữ liệu lưu trên thiết bị này</span>'+button('login','Đăng nhập')
 const counts={review:needs().length+acceptReady().length,projects:active().length,board:list().length,handover:s.handoffs.filter(h=>h.status==='open').length}
 document.querySelectorAll('[data-tab]').forEach(b=>{const k=b.dataset.tab;b.classList.toggle('active',k===tab);b.setAttribute('aria-pressed',String(k===tab));b.querySelector('b').textContent=counts[k]||''})
 if(tab==='board')board()
 else if(tab==='shop')shop()
 else if(tab==='bot')bot()
 else if(tab==='report'){report();$('content').insertAdjacentHTML('afterbegin',stats())}
 else $('content').innerHTML=renderers[tab]()
 const more=$('content').querySelector('.moreStats');if(more)more.ontoggle=()=>showMore=more.open
 const listen=(k,fn,event='change')=>{if($(k))$(k).addEventListener(event,e=>fn(e.target.value))}
 listen('me',v=>{myTeam=v;draw()})
 listen('floor',v=>{floor=+v;$('staffList').innerHTML=staffList()})
 listen('personQ',v=>{personQ=v;$('staffList').innerHTML=staffList()},'input')
 listen('room',v=>{chatProject=+v;draw()})
 listen('outProj',v=>{prodFilter=+v;draw()})
 listen('filterOut',v=>{outputQuery=v;const tpl=document.createElement('template');tpl.innerHTML=outputs();$('works').replaceChildren(...tpl.content.querySelector('#works').childNodes)},'input')
}
function switchTo(name,id=0,push=true){
 if(s?.me?.role==='member')return
 if(!s||!Object.hasOwn(title,name))return
 drawer(false)
 if(name!=='board')stageFilter=''
 tab=name;selected=id
 if(push)history.pushState(null,'',location.pathname+'?tab='+name+(id?'&id='+id:''))
 draw();window.scrollTo(0,0)
}
window.onpopstate=()=>{const q=new URLSearchParams(location.search);switchTo(q.get('tab')||'overview',+q.get('id')||0,false)}
document.addEventListener('click',e=>{
 const nav=e.target.closest('[data-tab]'),b=e.target.closest('[data-go]')
 if(!s||pending)return
 if(nav){stageFilter=query=team='';switchTo(nav.dataset.tab);return}
 if(!b)return
 if($('finder').open)$('finder').close()
 const k=b.dataset.go,v=b.dataset.value,id=+v,j=s.jobs.find(v=>v.id===id)
 if(k==='stage'||k==='view'){goBoard(k==='stage'?'list':v,k==='stage'?v:'');return}
 if(k==='clearStage'){stageFilter='';draw();return}
 if(k==='nav'){stageFilter=team=query='';if(v==='board')layout=b.querySelector('.c2')||b.classList.contains('c2')?'dates':'kanban';if(v==='outputs'){prodFilter=0;outputQuery=''}switchTo(v);return}
 if(k==='job'){stageFilter=team='';layout='list';query='#'+id;switchTo('board');return}
 if(k==='edit')return newTask('',0,j)
 if(k==='layout'){stageFilter='';layout=v;draw();return}
 if(k==='assign')return newTask(v)
 if(k==='addStep')return newTask('',id)
 if(k==='detail')return switchTo('projects',id)
 if(k==='member'){myTeam=v;return switchTo('mine')}
 if(k==='staff'){personQ=directory[id][0];floor=directory[id][1];return switchTo('people')}
 if(k==='template')return newProject(id)
 if(k==='library'){outputQuery='';prodFilter=id;return switchTo('outputs')}
 if(k==='chat'){chatProject=id;return switchTo('chat')}
 if(k==='day'){calDay=v===calDay?'':v;draw();return}
 if(k==='month'){const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+id);month=id?d.toISOString().slice(0,7):date().slice(0,7);calDay='';draw();return}
 if(k==='schedule')return newPost()
 if(k==='export')return csv(v)
 if(k==='cashType'){cashType=v;draw();return}
 if(k==='filterH'){showH=v;draw();return}
 if(k==='write'||k==='announce'){
  const chat=k==='write'
  return pop(chat?'Viết tin nội bộ':'Thông báo mới',memo('Nội dung')+'<p>Hiển thị trong văn phòng. Tin này không gửi đến người ngoài.</p>',chat?'Gửi':'Đăng tin',d=>act('message',{channel:chat?'chat':'news',note:d.note,project:chat?chatProject:0}))
 }
 trade(k,id)
})

function queueRefresh(){
 deferred=true
 clearTimeout(retryRefresh)
 if(document.hidden)return
 if(pending||loading||access.busy||$('box').open||$('teamDialog').open||
    (document.activeElement?.matches('input,select,textarea')&&!$('miuDialog')?.open)){
  retryRefresh=setTimeout(queueRefresh,600)
  return
 }
 deferred=false
 refresh()
}
async function refresh(force=false){
 if(loading||pending||!s||access.busy)return
 loading=true;const id=++refreshId
 try{
  const old=live?s:structuredClone(s)
  if(live||!checkedAt||Date.now()-checkedAt>14000){
   const v=await api('state')
   if(id!==refreshId)return
   checkedAt=Date.now()
   if(!live&&v.login===false)trial()
   else if(v.login===false||v.me?.id!==s.me?.id){location.reload();return}
   else update(v)
  }
  else trial()
  const mark=o=>o.me?.role==='member'?JSON.stringify([o.me,o.jobs,o.news]):JSON.stringify([o.me,o.accounts,o.feed[0],o.messages?.[0]?.id,o.projects?.length,o.paired,o.code,o.counts,o.sent,o.alerts,o.daily,o.failed,o.queued,o.bot,o.lightAt,o.jobs.map(j=>[j.id,j.phase,j.late,j.city?.step,j.title,j.team,j.member,j.due,j.thread?.length,j.feedback,j.submitted])])
  if(force||mark(s)!==mark(old)){draw();if(live)access.synced(old)}
  else if(s.me?.role==='member')access.synced(old)
  else if(live&&s.me?.role!=='member')$('mode').querySelector('span').textContent='Văn phòng riêng · '+(s.paired?'Đã ghép Zalo':s.connected?'Chờ ghép Zalo':'Chưa ghép Zalo')+' · '+s.jobs.filter(j=>j.phase!==3).length+' việc mở'
 }catch(e){if(s?.me?.role==='member')access.offline();else if(live)$('mode').querySelector('span').textContent='Đang kết nối lại · Dữ liệu lần cuối lúc '+df(s.now)}
 finally{loading=false}
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-op]');if(!b||b.disabled||pending)return
 const op=b.dataset.op,id=Number(b.dataset.id)
 if(op==='stopCity')return pop('Dừng theo dõi #'+id+'?','<p>Thẻ này sẽ đóng. Mô phỏng trong thành phố vẫn chạy và không ghi thêm sản phẩm vào kho web cho thẻ này.</p>','Dừng theo dõi',()=>act('stopCity',{id}))
 if(op==='login')return login()
 if(op==='refresh')return refresh(true)
 if(op==='copy'){try{await navigator.clipboard.writeText($('pin').textContent);note('Đã sao chép lệnh ghép nối')}catch{note('Chọn và sao chép mã trên màn hình.')}return}
 if(op==='connect')return pop('Ghép Zalo Bot','<p>Chỉ nhập token của bot riêng do bạn quản lý. Thao tác này đăng ký webhook trên Cloudflare.</p><label for="token">Bot Token</label><input type="password" maxlength="400" id="token" name="token" required autocomplete="off" spellcheck="false"><label><input type="checkbox" name="alerts" checked>Báo khi có kết quả</label><label><input type="checkbox" name="daily">Báo cáo lúc 18h Việt Nam</label>','Đăng ký webhook',d=>change('connect',{token:d.token,alerts:!!d.alerts,daily:!!d.daily}))
 if(op==='prefs')return pop('Cài đặt thông báo','<label><input type="checkbox" name="alerts" '+(s.alerts?'checked':'')+'>Báo hoàn thành và đến hạn</label><label><input type="checkbox" name="daily" '+(s.daily?'checked':'')+'>Báo cáo mỗi ngày</label><label for="hour">Giờ gửi theo giờ Việt Nam</label><input type="number" id="hour" name="hour" required min="0" max="23" value="'+s.hour+'">','Lưu',d=>change('action',{op,alerts:!!d.alerts,daily:!!d.daily,hour:+d.hour}))
 if(op==='disconnect')return pop('Ngắt bot?','<p>Gỡ webhook của Aurora, xóa token đang lưu và đăng xuất các thiết bị khác. Công việc đã lưu vẫn được giữ.</p>','Gỡ kết nối',()=>change('disconnect'))
 if(op==='submit')return pop('Gửi kết quả #'+id,'<label for="result">Nội dung bàn giao</label><textarea name="result" id="result" rows="4" maxlength="440" required></textarea>'+urlField(),'Gửi duyệt',d=>act(op,{id,...d}))
 const reviewAt=s.jobs.find(j=>j.id===id)?.submitted
 if(op==='return')return pop('Yêu cầu làm lại #'+id,'<label for="reason">Nội dung cần chỉnh sửa</label><textarea name="feedback" maxlength="240" id="reason" rows="3" required></textarea>','Trả lại',d=>act(op,{id,reviewAt,...d}))
 b.disabled=true
 try{
  if(['pair','test'].includes(op))await change(op)
  else await change('action',{op,id,reviewAt})
  note(op==='test'?'Đã đưa tin thử vào hàng đợi.':live?'Đã cập nhật văn phòng.':'Đã cập nhật bản thử.')
 }catch(e){note(errors[e.message]||errors.offline)}
 finally{b.disabled=false}
})
const access=setupTeam({state:()=>s,api,draw,note,errors,df,ownerLogin,newTask,refresh,
 update:v=>{++refreshId;update(v);draw()}})
async function start(){
 try{
  const result=claim?await api('claim',{claim}).catch(async err=>{const session=await api('state');if(session.login===false)throw err;return session}):await api('state')
  if(result.login!==false)update(result);else trial()
 }catch(e){trial();if(claim||e.message!=='auth')note(errors[e.message]||errors.offline)}
 draw()
 if(live&&claim&&!s.bot&&s.me?.role==='owner')note('Kích hoạt thành công. Hãy ghép bot của bạn.')
 const job=Number(new URLSearchParams(location.search).get('job'))
 if(job&&s.jobs.some(j=>j.id===job)){
  if(s.me?.role==='member')openSuggestion('job',job)
  else{query='#'+job;team='';layout='list';switchTo('board',0,false)}
 }
 if(invitation)access.invite(invitation)
 invitation=claim=null
 setInterval(()=>{if(!document.hidden)timers()},1000)
 setInterval(()=>{
  if(!document.hidden&&(!events.connected||Date.now()-checkedAt>15000||deferred))queueRefresh()
  },3500)
 setInterval(()=>{
  const wire=$('wire')
  if(wire&&live)wire.textContent=!navigator.onLine||Date.now()-checkedAt>35000?'Chờ kết nối':(events.connected?'Trực tuyến':'Tự làm mới')+' · '+df(s.now)
 },1200)
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 window.addEventListener('focus',queueRefresh)
}
function goBoard(mode,stage='',term=''){
 layout=mode;team='';query=term;stageFilter=stage;switchTo('board')
}
function openSuggestion(key,value){
 if(s.me?.role==='member'){
  const page=key==='accounts'?'profile':key==='feed'&&s.me.rights.news?'news':'jobs'
  document.querySelector('[data-team="page"][data-key="'+page+'"]')?.click()
  if(page==='jobs'){
   const f=key==='review'?'2':key==='outputs'?'3':'all'
   document.querySelector('[data-team="filter"][data-key="'+f+'"]')?.click()
   $('mySearch').value=key==='job'?'#'+value:''
   $('mySearch').dispatchEvent(new Event('input',{bubbles:true}))
   $('myJobs').scrollIntoView({block:'center'})
  }
  return
 }
 if(key==='job')goBoard('list','','#'+value)
 else if(key==='dates'||key==='loads')goBoard(key)
 else if(key==='late')goBoard('list','late')
 else if(key==='board')goBoard('kanban')
 else switchTo(key)
}
window.Miu?.mount({read:()=>s,clock,open:openSuggestion,stock,balance,paid})
start()
