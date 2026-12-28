// Miu only reads the current role-filtered view. Messages stay in the current page.
;(()=>{
 const base=typeof document==='undefined'?null:new URL('.',document.currentScript.src)
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d').replace(/[^a-z0-9#]+/g,' ').trim()
 const dates=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
 const day=t=>Math.floor((t+7*3600000)/86400000)
 const title=['Chờ nhận','Đang làm','Chờ duyệt','Hoàn tất']
 const vn=n=>n.toLocaleString('vi-VN')+' ₫'
 const labels={city:'Văn phòng 3D',accounts:'Tài khoản',overview:'Tổng quan',board:'Công việc',job:'Xem công việc',dates:'Hạn chót',bot:'Zalo Bot',review:'Chờ duyệt',projects:'Dự án',outputs:'Thành phẩm',calendar:'Lịch đăng kênh',stock:'Kho hàng',handover:'Bàn giao',cash:'Sổ thu chi',shop:'Xưởng sản xuất',feed:'Bảng tin',loads:'Khối lượng',late:'Việc quá hạn',three:'Vào thành phố 3D'}
 const guides=[
  [/dang nhap|mat khau|khoa thiet bi|kich hoat/,'Nhân viên mở lời mời riêng rồi lưu khóa thiết bị để đăng nhập lần sau. Chủ văn phòng nhắn /web tới bot đã ghép để lấy mã.','accounts'],
  [/tai khoan|phan quyen|moi nhan vien|them nhan vien/,'Chủ văn phòng vào Tài khoản để mời nhân viên và đặt quyền nhận việc, nộp kết quả, trao đổi, xem bảng tin. Chỉ gửi liên kết cho đúng người.','accounts'],
  [/cach nop|nop lai|nop ket qua|gui duyet|gui ket qua|lam sao.*nop/,'Mở việc đang làm, chọn Nộp kết quả hoặc Gửi duyệt. Ghi nội dung đã làm và thêm liên kết nếu cần. Nếu bị trả lại, đọc góp ý và nộp lại.','board'],
  [/nhan viec/,'Mở việc chờ nhận rồi bấm Nhận việc. Khi làm xong, mở lại việc đó để nộp kết quả.','board'],
  [/giao viec|tao viec|phan cong/,'Chọn ＋ Giao việc, ghi tên việc, chọn tài khoản nhân viên và đặt hạn. Chỉ ghi tên người làm sẽ không chia sẻ việc với tài khoản của họ.','board'],
  [/cach duyet|duyet bai|tra lai|duyet ket qua/,'Mở Chờ tôi duyệt, kiểm tra bài nộp, sau đó chọn Duyệt hoặc Làm lại và ghi góp ý.','review'],
  [/zalo|bot|token/,'Ghép bot riêng trong Zalo Bot. Dùng /trangthai để xem tiến độ, /baocao để xem báo cáo hoặc /nhac 18 để hẹn báo cáo lúc 18 giờ. Đừng nhập token vào đây.','bot'],
  [/ban giao/,'Trong Kho hàng, chọn Bàn giao ở mặt hàng khả dụng. Khi giao xong hãy xác nhận trên phiếu rồi ghi thu theo phiếu để cập nhật công nợ.','handover'],
  [/\bkho\b|ton hang|kha dung/,'Kho hàng hiển thị tồn và số lượng đã giữ cho các phiếu bàn giao. Chỉ số lượng khả dụng mới có thể xuất tiếp.','stock'],
  [/thu chi|\bquy\b|cong no|ghi thu|ghi chi|so du|phai thu|tong thu|tong chi/,'Sổ thu chi theo dõi thu, chi và số dư. Tiền thu của đơn bàn giao cần ghi theo phiếu để giảm khoản phải thu.','cash'],
  [/tao du an|lap du an|quy trinh/,'Chọn ＋ Dự án, chọn quy trình rồi đặt tên, người phụ trách và thời hạn. Mở dự án để theo dõi từng bước.','projects'],
  [/san xuat|dat don|che tao|lap rap/,'Mở Xưởng sản xuất để đặt đơn và theo dõi tiến độ. Máy bay, tên lửa và trực thăng hoàn thành trong bản 3D đồng bộ được ghi nhận vào kho.','shop'],
  [/3d|mat trang|selene|san bay|truc thang|may bay|ten lua|au 07|thanh pho/,'Vào thành phố 3D để tham quan trụ sở, tới sân bay lái máy bay hoặc đến trạm AU 07 để khởi hành lên Mặt Trăng.','three'],
  [/bang tin/,'Bảng tin hiển thị thông báo chung cho những tài khoản có quyền xem.','feed']
 ]
 const commands={'3d':'tiến độ 3D',trangthai:'tổng quan',baocao:'báo cáo',kho:'tồn kho',quy:'số dư quỹ',duan:'tiến độ dự án',lich:'lịch đăng',homnay:'đến hạn hôm nay',quahan:'quá hạn',choduyet:'chờ duyệt',uutien:'nên làm gì trước',web:'đăng nhập',zalo:'Zalo Bot',nhan:'cách nhận việc',xong:'cách nộp kết quả',duyet:'cách duyệt',tralai:'trả lại',maybay:'đặt đơn',tenlua:'đặt đơn',tructhang:'đặt đơn',tiepvan:'đặt đơn'}
 function answer(raw,api,lastJob){
  const command=raw.match(/^\/(\w+)(?:\s+(.+))?$/),cmd=command?.[1].toLowerCase()
  const q=norm(cmd==='viec'&&command[2]?'#'+command[2]:Object.hasOwn(commands,cmd)?commands[cmd]:raw).replace(/^(?:miu oi |miu |cho (?:toi|minh) hoi )/,'')
  const s=api.read?.(),member=s?.me?.role==='member',rights=s?.me?.rights||{}
  const explicit=q.match(/(?:#|viec |ma )\s*(\d+)\b/)
  const previous=lastJob&&/^(?:ai (?:phu trach|lam|nhan)|han (?:chot|khi nao|luc nao)|bao gio (?:xong|den han)|viec (?:nay|do)|khi nao den han|trang thai|xem lai|co gop y gi|chi tiet)/.test(q)
  if(s&&(explicit||previous)){
   const j=s.jobs.find(j=>j.id===(explicit?+explicit[1]:lastJob))
   return j?[['#'+j.id+' · '+j.title,title[j.phase]+(member?'':' · '+j.team),j.due?'Hạn '+dates.format(j.due):'Chưa đặt hạn',j.feedback?'Góp ý: '+j.feedback:'',j.note||''].filter(Boolean).join('\n'),'job',j.id]:['Mình không tìm thấy mã việc này trong danh sách bạn được xem.','board']
  }
  if(s&&(/(3d|mo phong|thanh pho|xuong).*(lam gi|dang|tien do|hoat dong|nhiem vu|cong viec|san xuat)|(?:tien do|viec|nhiem vu|hoat dong).*(?:3d|mo phong|xuong)/.test(q)||q==='3d'&&cmd)){
   if(member)return ['Bạn chỉ xem được các việc giao cho tài khoản của mình.','board']
   const a=s.jobs.filter(j=>!j.closed&&(j.city||j.end))
   return [a.length?[a.length+' hoạt động 3D đang chạy',...a.slice(0,5).map(j=>'#'+j.id+' · '+j.title+' · '+(j.city?j.city.percent+'% · '+j.note:title[j.phase]))].join('\n'):'Hiện chưa có nhiệm vụ 3D hay đơn sản xuất đang chạy.', 'city']
  }
  const guide=guides.find(([re])=>re.test(q)),topic=guide?.[2]
  const deny=['Tài khoản này không có quyền xem mục đó. Mình có thể tra cứu việc được giao cho bạn.','board']
  if(/^(tro giup|trogiup|lenh|help|start|menu|huong dan|ban lam duoc gi|ban co the lam gi)$/.test(norm(raw))){
   return ['Bạn có thể hỏi bằng tiếng Việt hoặc gõ lệnh.\n\n/trangthai · Tiến độ\n/viec 12 · Tra cứu việc #12\n/uutien · Nên làm gì trước\n/homnay · Đến hạn hôm nay\n/quahan · Việc quá hạn\n/choduyet · Đang chờ duyệt'+(member?'':'\n/3d · Tiến độ mô phỏng\n/duan · Tiến độ dự án\n/lich · Lịch đăng\n/kho · Tồn khả dụng\n/quy · Số dư')+'\n\nMiu chỉ tra cứu và hướng dẫn. Bạn xác nhận thao tác ngay trong văn phòng.',s?undefined:'overview']
  }
  if(cmd==='viec'&&!/^\d+$/.test(command[2]||''))return ['Gõ /viec 12 để xem việc #12. Để tạo việc, hãy mở Công việc và chọn Giao việc.', 'board']
  if(cmd&&!Object.hasOwn(commands,cmd)&&cmd!=='viec')return ['Mình chưa có lệnh này. Gõ /trogiup để xem các lệnh tra cứu.']
  if(!q)return ['Bạn thử hỏi “Làm sao để nhận việc?” nhé.']
  if(member){
   if(['cash','stock','handover','bot','review','shop','projects'].includes(topic)||/nhan vien khac|tai khoan khac|toan cong ty|phan quyen|giao viec|phan cong|tao viec|tat ca nhan vien/.test(q))return deny
   if(topic==='feed'&&!rights.news)return deny
   if((/nhan viec/.test(q)&&!rights.take)||(/nop ket qua|gui duyet|gui ket qua/.test(q)&&!rights.submit))return ['Bạn chưa được cấp quyền này. Hãy liên hệ chủ văn phòng để được hỗ trợ.','accounts']
   if(topic==='accounts'||/quyen cua toi/.test(q))return ['Quyền của bạn gồm '+(['xem việc được giao',rights.take&&'nhận việc',rights.submit&&'nộp kết quả',rights.comment&&'trao đổi',rights.news&&'xem bảng tin'].filter(Boolean).join(', '))+'.','accounts']
  }
  if(guide&&(!s||!['stock','handover','cash'].includes(topic)||/cach|lam sao|the nao|huong dan|o dau|tao moi/.test(q)))return guide.slice(1)
  if(/^(chao|xin chao|hi|hello|miu|ban la ai|cam on)( |$)/.test(q)&&q.length<17)return ['Chào bạn! Mình là Miu, trợ lý Aurora. Bạn muốn xem việc cần làm hay tìm hiểu cách dùng văn phòng?']
  if(!s)return ['Hãy mở Tổng quan để tra cứu dữ liệu theo tài khoản. Khi chưa đăng nhập, bạn sẽ thấy dữ liệu mẫu trên thiết bị.','overview']
  const now=api.clock(),jobs=s.jobs||[],open=jobs.filter(j=>j.phase<3)
  const late=j=>j.due>0&&j.due<=now&&j.phase<3
  const rank=(a,b)=>Number(late(b))-Number(late(a))||Number(!!b.urgent)-Number(!!a.urgent)||(a.due||Infinity)-(b.due||Infinity)||b.id-a.id
  const row=j=>'#'+j.id+' · '+j.title+'\n'+[title[j.phase],!member&&j.team,j.due&&dates.format(j.due),late(j)&&'quá hạn'].filter(Boolean).join(' · ')
  const show=(list,summary,key='board',sort=rank)=>{
   const top=list.slice().sort(sort)
   return [[summary,...top.slice(0,4).map(row),top.length>4?'Còn '+(top.length-4)+' việc khác.':''].filter(Boolean).join('\n\n'),top.length===1?'job':key,top[0]?.id]
  }
  if(!member){
   if(topic==='cash'){
    const income=s.ledger.filter(e=>!e.voided&&e.value>0).reduce((v,e)=>v+e.value,0),net=api.balance(s)
    const due=s.handoffs.filter(h=>h.status==='done').reduce((v,h)=>v+h.amount-api.paid(s,h),0)
    return [`Số dư ${vn(net)}\nTổng thu ${vn(income)} · Chi ${vn(income-net)}\nCòn phải thu ${vn(due)}`,'cash']
   }
   if(topic==='stock'){
    const all=s.catalog.map((name,i)=>({name,...api.stock(s,i)})),some=all.filter(r=>q.includes(norm(r.name)))
    return ['Số lượng khả dụng\n'+(some.length?some:all).slice(0,8).map(r=>r.name+' · '+r.available+' (giữ '+r.reserved+')').join('\n'),'stock']
   }
   if(topic==='handover')return ['Có '+s.handoffs.filter(v=>v.status==='open').length+' phiếu đang giữ hàng và '+s.handoffs.filter(v=>v.status==='done').length+' phiếu đã giao.','handover']
   if(/lich dang|dang kenh/.test(q))return ['Lịch sắp tới\n'+(s.posts.filter(p=>!p.done).sort((a,b)=>a.due-b.due).slice(0,4).map(p=>dates.format(p.due)+' · '+p.title).join('\n')||'Chưa có lịch.'),'calendar']
   if(/du an/.test(q)){
    const delayed=/qua han|cham|tre/.test(q)
    const a=s.projects.filter(p=>!p.closed&&(!delayed||(p.due&&p.due<=now)||jobs.some(j=>j.project===p.id&&late(j))))
    return [[a.length+(delayed?' dự án trễ hạn hoặc có việc trễ hạn':' dự án đang triển khai'),...a.slice(0,5).map(p=>{
     const tasks=jobs.filter(j=>j.project===p.id)
     return p.title+' · '+tasks.filter(j=>j.closed).length+'/'+tasks.length+' việc hoàn tất'
    })].join('\n'),'projects']
   }
   if(/ai dang|ai nhieu|khoi luong|phan bo|ban nhat/.test(q)){
    const teams=new Map()
    open.forEach(j=>teams.set(j.team,(teams.get(j.team)||0)+1))
    return ['Việc đang mở theo người phụ trách\n'+([...teams].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>k+' · '+n).join('\n')||'Chưa có việc.'),'loads']
   }
  }
  if(/qua han|tre han|cham han|bi tre/.test(q)){
   const a=open.filter(late);return show(a,'Có '+a.length+' việc quá hạn.','late')
  }
  if(/cho duyet|can duyet|da nop|duyet viec|cho toi duyet/.test(q)){
   const a=jobs.filter(j=>j.phase===2),n=member?0:s.projects.filter(p=>!p.closed&&jobs.filter(j=>j.project===p.id).every(j=>j.closed)).length
   return show(a,a.length+' việc chờ duyệt.'+(n?' Có thêm '+n+' dự án chờ nghiệm thu.':''),'review')
  }
  if(/hom nay|ngay mai|den han|han chot|sap toi|gan nhat|deadline/.test(q)){
   const target=/ngay mai/.test(q)?1:/hom nay/.test(q)?0:null
   const a=open.filter(j=>j.due&&(target===null||day(j.due)-day(now)===target))
   return show(a,a.length+' việc '+(target===null?'có đặt hạn.':target?'đến hạn ngày mai.':'đến hạn hôm nay.'),'dates',(a,b)=>a.due-b.due)
  }
  if(/lich dang|du an/.test(q)&&member)return show(open,'Các việc đang mở trong tài khoản của bạn')
  if(/tien do|tong quan|thong ke|bao cao|bao nhieu viec/.test(q))return [[jobs.length+' công việc',...title.map((v,i)=>v+' · '+jobs.filter(j=>j.phase===i).length)].join('\n'),'board']
  if(/hoan tat|da xong|hoan thanh|da duyet/.test(q))return show(jobs.filter(j=>j.phase===3),'Việc đã hoàn tất','outputs')
  if(/cho nhan|chua nhan/.test(q))return show(open.filter(j=>!j.phase),'Việc chờ nhận')
  if(/dang lam/.test(q))return show(open.filter(j=>j.phase===1),'Việc đang làm')
  if(/viec cua toi|viec toi|toi co viec|can lam gi|lam gi truoc/.test(q))return show(member?open.filter(j=>j.phase<2):open,'Việc cần xử lý theo hạn và mức khẩn cấp')
  const term=q.replace(/^(tim kiem|tim|viec cua|viec|cong viec cua|cong viec|xem|tra cuu|ai phu trach) /,'')
  const found=jobs.filter(j=>term.length>=2&&norm([j.title,j.team,j.projectName,j.member].join(' ')).includes(term))
  if(found.length)return show(found,'Tìm thấy '+found.length+' việc.')
  if(/uu tien|viec gi|can lam|lam gi|viec cua|con viec|viec mo|xu ly|viec nao|nhiem vu|viec gap/.test(q)){
   const a=member?open.filter(j=>j.phase<2):open
   return show(a,!a.length?'Bạn đã xử lý xong các việc hiện tại.':'Gợi ý thứ tự xử lý theo hạn và mức khẩn cấp')
  }
  return ['Mình tra cứu được việc theo mã, tên, hạn và trạng thái. Bạn có thể hỏi “Việc nào quá hạn?”, “#12” hoặc “Cách nộp kết quả?”.']
 }
 const $=id=>document.getElementById(id)
 let identity='',api,lastJob
 function message(value,style='miuReply',key,id){
  const bubble=document.createElement('div')
  bubble.className=style;bubble.textContent=value
  if(key){
   const link=document.createElement('button')
   link.type='button';link.className='miuLink'
   const mine=api.read?.()?.me?.role==='member'
   link.textContent=(mine&&['dates','late','board','outputs'].includes(key)?'Việc của tôi':labels[key])+' →'
   link.onclick=()=>{
    $('miuDialog').close()
    if(key==='three')location.assign(new URL('../aurora.html',base))
    else if(api.open)api.open(key,id)
    else location.assign(new URL('?tab='+key,document.querySelector('.focal').href))
   }
   bubble.append(link)
  }
  const log=$('miuLog')
  log.append(bubble)
  while(log.childElementCount>30)log.firstChild.remove()
  reveal(log)
 }
 function reveal(log){
  const reply=log.lastElementChild
  if(!reply)return
  const target=reply.previousElementSibling||reply
  log.scrollTop=Math.max(0,target.offsetTop-log.offsetTop-9)
 }
 function sync(){
  if(!$('miuDialog'))return
  const s=api.read?.(),me=s?.me
  const next=JSON.stringify([me?.role,me?.id,me?.rights,s?'work':'home'])
  if(next===identity)return
  identity=next;lastJob=undefined
  $('miuDialog').close()
  $('miuAsk').value=''
  $('miuLog').replaceChildren()
  $('miuScope').textContent=!s?'Hướng dẫn Aurora':!me?'Bản thử · Dữ liệu trên máy':me.role==='member'?'Việc của bạn · '+me.id:'Văn phòng riêng'
  message(!s?'Chào bạn! Mình là Miu. Bạn muốn tìm hiểu văn phòng hay khám phá thành phố 3D?':
   me?.role==='member'?'Chào '+me.name+'! Mình giúp bạn tìm việc được giao, xem hạn và cách nộp kết quả.':
   'Chào bạn! Mình có thể tìm việc theo mã hoặc tên, xem tiến độ và gợi ý việc cần làm trước.'+(!me?' Số liệu ở đây là bản thử.':''))
  const choices=!s?['Cách đăng nhập','Giao việc','Vào 3D','Zalo Bot']:me?.role==='member'?['Việc của tôi','Đến hạn hôm nay','Cách nộp kết quả','Quyền của tôi']:['Nên làm gì trước?','Chờ duyệt','Tiến độ dự án','Tồn kho','Số dư quỹ']
  choices.push('/trogiup')
  $('miuChoices').replaceChildren(...choices.map(q=>{
   const b=document.createElement('button')
   b.type='button';b.textContent=q;b.onclick=()=>ask(q)
   return b
  }))
 }
 function ask(value){
  const q=value.trim().slice(0,280)
  if(!q)return
  sync()
  if(/^\/(ghep|web|token)\s/i.test(q)||/^\d{8}$/.test(q)){
   $('miuAsk').value=''
   message('Mình không nhận mã đăng nhập hoặc mã ghép bot. Hãy dùng đúng cửa sổ đăng nhập hoặc cuộc trò chuyện riêng với bot.');return
  }
  const answer14=api.extra?.(q)
  const [reply,key,id]=answer14?[answer14]:answer(q,api,lastJob)
  lastJob=key==='job'?id:undefined
  message(q,'miuUser')
  message(reply,'miuReply',key,id)
  if($('read14')?.checked&&window.speechSynthesis){
   const msg=new SpeechSynthesisUtterance(reply);msg.lang='vi-VN'
   const local=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('vi'))
   if(local)msg.voice=local
   speechSynthesis.cancel();speechSynthesis.speak(msg)
  }
  $('miuAsk').value=''
 }
 function mount(ctx={}){
  if($('miuDialog'))return
  api=ctx
  document.body.insertAdjacentHTML('beforeend',`<button type="button" id="miuLaunch" data-miu aria-label="Hỏi Miu" title="Hỏi Miu" aria-haspopup="dialog" aria-controls="miuDialog"><img alt=""><span>Hỏi Miu</span></button>
   <dialog id="miuDialog" aria-labelledby="miuTitle">
   <div class="miuHead"><img alt=""><div><b id="miuTitle">Miu · Trợ lý Aurora</b><small id="miuScope"></small></div>
   <button type="button" id="miuClear" aria-label="Xóa hội thoại" title="Xóa hội thoại">↺</button>
   <button type="button" id="miuClose" aria-label="Đóng trợ lý">×</button></div>
   <div id="miuLog" role="log" aria-live="polite"></div>
   <div id="miuChoices"></div>
   <form id="miuForm" autocomplete="off"><input id="miuAsk" aria-label="Hỏi Miu về Aurora" maxlength="280" placeholder="Nhập câu hỏi về Aurora…" enterkeyhint="send" required>
   <button type="submit" aria-label="Gửi câu hỏi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3 21 12 3 21l3-9Zm3 9h15"/></svg></button></form>
   <small class="privacy">Tra cứu trên thiết bị · Đừng nhập mã hoặc token</small>
   </dialog>`)
  const modal=$('miuDialog'),launch=$('miuLaunch')
  const asset=new URL('miu.webp',base)
  launch.querySelector('img').src=asset;modal.querySelector('img').src=asset
  sync()
  const mobile=matchMedia('(max-width:960px)')
  if(!ctx.read){
   const nav=document.createElement('nav')
   nav.id='miuQuick'
   nav.setAttribute('aria-label','Truy cập nhanh')
   nav.innerHTML='<a href="'+new URL('?tab=overview',document.querySelector('.focal').href)+'">Tổng quan</a><a href="./aurora.html">Thành phố 3D</a>'
   document.body.insertBefore(nav,launch)
  }
  const voice=document.createElement('div')
  voice.style.cssText='display:flex;align-items:center;gap:10px;padding:6px 14px;flex-wrap:wrap;font-size:12px;color:#254060;background:#f3f7ff'
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
  voice.innerHTML=(Speech?'<button type="button" id="listen14" style="border:1px solid #9fafdc;padding:6px 10px;border-radius:12px;background:white;color:#274394">Nói với Miu</button>':'')+(window.speechSynthesis?'<label style="display:flex;gap:5px;align-items:center;margin:0"><input type="checkbox" id="read14" style="width:auto;margin:0"> Đọc câu trả lời</label>':'')
  if(voice.childElementCount){
   const privacy=modal.querySelector('.privacy')
   privacy.textContent='Giọng nói có thể dùng dịch vụ của trình duyệt. Tránh đọc dữ liệu riêng.'
   privacy.style.display='block';privacy.prepend(voice)
  }
  if(Speech){
   let recognition
   $('listen14').onclick=()=>{
    if(recognition){recognition.stop();return}
    const r=recognition=new Speech();r.lang='vi-VN'
    r.onresult=ev=>{$('miuAsk').value=ev.results[0][0].transcript.slice(0,280);$('miuAsk').focus()}
    r.onend=()=>{recognition=null;$('listen14').textContent='Nói với Miu'}
    r.onerror=()=>message('Chưa nhận được giọng nói. Bạn có thể nhập câu hỏi bằng bàn phím.')
    try{r.start();$('listen14').textContent='Dừng nghe'}catch{r.onend()}
   }
   modal.addEventListener('close',()=>recognition?.abort())
  }
  modal.addEventListener('close',()=>{if($('read14')?.checked)speechSynthesis.cancel()})
  function place(){
   const dock=$('dock')
   if(!dock){
    if(mobile.matches)$('miuQuick').append(launch)
    else document.body.insertBefore(launch,modal)
    return
   }
   if(document.body.classList.contains('employee'))document.body.insertBefore(launch,modal)
   else if(mobile.matches)dock.append(launch)
   else document.querySelector('#bar .right').append(launch)
  }
  place();mobile.addEventListener('change',place)
  if($('dock'))new MutationObserver(place).observe(document.body,{attributes:true,attributeFilter:['class']})
  function fit(){
   const v=window.visualViewport
   if(v&&modal.open){
    modal.style.setProperty('--available',v.height+'px')
    modal.style.setProperty('--lift',Math.max(0,innerHeight-v.height-v.offsetTop)+'px')
    reveal($('miuLog'))
   }
  }
  window.visualViewport?.addEventListener('resize',fit)
  document.addEventListener('click',e=>{
   const trigger=e.target.closest('[data-miu]')
   if(!trigger||modal.open)return
   sync();modal.showModal();fit()
   if(trigger.dataset.miu)ask(trigger.dataset.miu)
   if(!mobile.matches)$('miuAsk').focus()
  })
  $('miuClear').onclick=()=>{
   lastJob=undefined;$('miuLog').replaceChildren();$('miuAsk').value=''
   message('Đã xóa hội thoại. Bạn muốn tra cứu gì?')
  }
  $('miuClose').onclick=()=>modal.close()
  modal.onclick=e=>{
   const r=modal.getBoundingClientRect()
   if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
  }
  $('miuForm').onsubmit=e=>{e.preventDefault();ask($('miuAsk').value)}
 }
 if(!base){module.exports=answer;return}
 window.Miu={mount,sync}
 if($('workRail'))mount()
})()
