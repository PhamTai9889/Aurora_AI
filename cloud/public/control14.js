import {craft14,names14,sites14,materials14,bases14} from './ultimate.mjs'
export const screens14={command:'Điều hành AI',materials:'Cung ứng & duyệt',treasury:'Tài chính mô phỏng',roster:'Nhân sự & robot',fleet:'Điều vận',selene:'Trạm Selene',tours:'Du lịch vũ trụ',replay:'Camera & phát lại'}
export const icons14={command:'automation',materials:'stock',treasury:'cash',roster:'people',fleet:'handover',selene:'research',tours:'projects',replay:'play'}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const num=v=>Number(v).toLocaleString('vi-VN')
const cr=n=>num(n)+' CR'
const time=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit'})
const act=(task,text,n='',css='')=>`<button type="button" class="${css}" data-go="u14" data-value="${task}/${n}">${text}</button>`
const jump=(tab,txt)=>`<button type="button" class="subtle" data-go="nav" data-value="${tab}">${txt||screens14[tab]} ↗</button>`
const link=(hash,text)=>`<a class="uLink" href="/aurora.html#${hash}">${text} ↗</a>`
const box=(title,body,aside='')=>`<section class="card uBox"><div class="uTitle"><h2>${title}</h2>${aside}</div>${body}</section>`
const grid=(...items)=>`<div class="uGrid">${items.join('')}</div>`
const row=(a,b='',c='')=>`<div class="uRow"><div><strong>${a}</strong><small>${b}</small></div><div class="uRight">${c}</div></div>`
const stats=items=>`<div class="uStats">${items.map(([k,v,h])=>`<div class="card"><small>${k}</small><b>${v}</b><small>${h}</small></div>`).join('')}</div>`
const bar=(v,max=100)=>`<progress max="${max}" value="${Math.max(0,Math.min(max,v))}" aria-label="Tiến độ"></progress>`
const list=(arr,fn,empty)=>arr.length?arr.map(fn).join(''):`<p>${empty}</p>`
const clockbar=(start,end)=>`<span data-uclock="${start},${end}">${bar(0)}<small></small></span>`
const weather={auto:'Theo giờ Việt Nam',clear:'Trời quang',mist:'Sương mù',rain:'Mưa',dawn:'Bình minh',sunset:'Hoàng hôn',stars:'Đêm sao'}
const scenes=[['build','Xưởng 06','line-0'],['launch','Xưởng 04','line-1'],['hq','Trụ sở','hq'],['heli','Bãi H','heli'],['jet','Sân bay','pilot'],['moon','Trạm Selene','moon']]
export function strip14(s){
 const u=s.u14
 if(!u)return ''
 return `<div class="uStrip"><div><i></i><b>Aurora 14 Ultimate</b> · ${u.block||names14[u.proposed]+' kế tiếp'} · ${u.offers.filter(p=>p.state==='pending').length} phiếu chờ</div><div>${jump('command','Điều hành')+jump('replay','Camera')}</div></div>`
}
export function screen14(s,tab,now){
 const u=s.u14
 if(!u)return '<p>Đăng nhập lại để đồng bộ với Aurora 14.</p>'
 const pending=u.offers.filter(p=>p.state==='pending'),active=s.studio.project
 const k=craft14.indexOf(u.proposed),name=names14[u.proposed],next=u.quotes[k]
 const month=u.months.find(m=>m.key===new Date(now+25200000).toISOString().slice(0,7))||{income:0,cost:0,pay:0}
 const gap=u.target.map((v,i)=>Math.max(0,v-u.available[i]))
 const crew=u.crew.map(c=>({...c,j:s.jobs.find(j=>j.robotLab&&j.phase===1&&j.operator===c.id)}))
 const money=stats([['Quỹ hiện tại',cr(u.cash),'Vốn đầu kỳ '+cr(25000+(u.capital||0))],['Thu tháng này',cr(month.income),'Hợp đồng và du lịch'],['Chi tháng này',cr(month.cost),'Trong đó lương '+cr(month.pay)],['Dòng tiền ròng',cr(month.income-month.cost),'Tháng hiện tại · Giờ VN']])
 const receipts=list(pending,p=>row('P'+p.id+' · '+p.label,p.reason+' · '+cr(p.amount),act('yes','Duyệt',p.id,'mint')+act('no','Từ chối',p.id,'subtle')),'Đã xử lý hết phiếu.')
 const schedule=s.studio.on&&s.duty?.on?time(s.studio.next):'Đã tạm dừng'
 const live=list(u.freight.filter(f=>!f.done),f=>row(f.label,'VT'+f.id+' · '+f.ref+' · '+f.qty+' kiện',clockbar(f.start,f.end)),'Các chuyến đã bàn giao hết.')
 const history=(items)=>list(items,h=>row(h.text,time(h.at),h.scene?.startsWith('line-')&&h.span>=50000&&h.at+h.span<=now?link(h.scene.replace('line','replay'),'Phát lại 3D'):link(h.scene,'Xem khu vực')),'Nhật ký sẽ cập nhật sau hoạt động đầu tiên.')
 let html=''
 if(tab==='command'){
  const reason=u.queue?.length?'Ưu tiên lô đã nhận':u.policy==='demand'&&gap[k]?'Thiếu '+gap[k]+' chiếc so với mục tiêu':'Theo lịch sản xuất'
  html=`<section class="uHero" style="--photo:url('/assets/${['jet','launch','heli'][k]}.webp')"><div><small>MẪU TIẾP THEO · ${active?'ĐANG CHẠY DA'+active:'KẾ HOẠCH KẾ TIẾP'}</small><h2>${name} · ${sites14[k]}</h2><p>${u.block||reason} · Dự toán ${cr(next.amount)} · ${schedule}</p><div class="flex">${act('batch','＋ Giao lô sản xuất','','mint')+act('policy','Quy tắc điều phối','','subtle')+jump('replay','Xem 3D')}</div></div></section>`+
  stats([['Thành phẩm V14',u.completed.reduce((a,b)=>a+b,0),'Đã nghiệm thu'],['Chờ phê duyệt',pending.length,'Kho và ngân sách'],['Quỹ mô phỏng',cr(u.cash),'Hạn mức '+cr(u.limit)+'/lô'],['Khu nghiên cứu',u.level+'/4','Thành phố 3D']])+
  grid(box('Nhu cầu theo kho',craft14.map((v,i)=>row(names14[v],u.available[i]+' khả dụng · mục tiêu '+u.target[i],gap[i]?'Thiếu '+gap[i]:'Đủ')).join('')+row('Hàng chờ',u.queue?.length?u.queue.map(x=>names14[x]).join(' → '):'Chưa có lô ưu tiên',u.queue?.length?act('cancelQueue','Bỏ hàng chờ','','subtle'):''),jump('fleet')),
  box('Cần bạn duyệt',receipts,jump('materials')))+grid(box('Nhịp vận hành',history(u.history.slice(0,4)),jump('replay')),box('Truy cập nhanh',`<nav class="uNav">${Object.keys(screens14).slice(1).map(k=>jump(k)).join('')}${link('plaza','Quảng trường chung')}</nav>`))+
  box('Lệnh Zalo riêng',`<p>Hỏi “Ai đang rảnh?”, “Kho còn thiếu gì?”, “Cho tôi xem camera xưởng 06” hoặc “Báo cáo tài chính tháng này”. Gõ <b>/lo 3 may bay</b> để xếp lô. Dùng <b>/dexuat</b> rồi <b>/chapnhan P1</b> hoặc <b>/tuchoi P1</b> theo mã phiếu.</p>`,jump('bot','Cài báo tin'))
 }
 if(tab==='materials')html=grid(box('Kho mô phỏng',materials14.map(([n,price,src],i)=>row(n+' · '+u.stock[i]+' bộ',src+' · '+cr(price)+'/bộ · dự trữ '+u.floor[i]+' · đã dùng '+u.used[i],act('purchase','Đề nghị nhập',i,'subtle'))).join(''),jump('supplies','Kho công ty')),
 box('Duyệt nhập và cấp vốn',receipts))+
 box('Định mức và dự toán',u.quotes.map((q,i)=>row(names14[craft14[i]],q.plan.map((n,j)=>n+' '+materials14[j][0].toLowerCase()).join(' · '),cr(q.amount))).join('')+'<p>Mỗi lô tính 65 CR nghiên cứu và tiền công của tổ chế tạo. Các bộ đã trả trước được trừ khỏi dự toán.</p>')+
 box('Lịch sử yêu cầu',list(u.offers.filter(x=>x.closed),p=>row('P'+p.id+' · '+p.label,time(p.closed),p.state==='approved'?'Đã duyệt':'Từ chối'),'Chưa có phiếu đã xử lý.'))
 if(tab==='treasury')html=money+grid(box('Kết quả theo tháng',list(u.months,m=>row(m.key,'Thu '+cr(m.income)+' · Chi '+cr(m.cost),cr(m.income-m.cost)),'Chưa có giao dịch.')+row('Lũy kế từ V14','Thu '+cr(u.income)+' · Chi '+cr(u.expense),cr(u.income-u.expense)),jump('cash','Sổ công ty')),
 box('Lương và chấm công',crew.map(c=>row(c.name,c.days+' ngày · '+c.cycles+' lượt',cr(c.wages))).join(''),jump('roster','Xem ngày công')))+box('Sổ mô phỏng · 240 dòng gần nhất',list(u.entries,e=>row(e.group+' · '+e.text,time(e.at),cr(e.amount)),'Chưa phát sinh thu chi.'),act('csv','Xuất CSV','','subtle'))
 if(tab==='roster')html=grid(...crew.map(c=>box(c.name+' · '+c.bot,`<p>${c.skill} · ${c.xp} XP · Cấp ${1+Math.floor(c.xp/40)}</p><strong>${c.ready?c.service+' đến '+time(c.ready):c.j?esc(c.j.title):'Sẵn sàng nhận lệnh'}</strong>${bar(c.battery)}<small>Pin ${c.battery}% · ${c.maintenance} lượt bảo trì · ${c.cycles} lượt sản xuất</small>${row('Lương '+cr(c.rate)+'/lượt',c.days+' ngày công',cr(c.wages))}<details><summary>Chấm công 31 ngày gần nhất</summary>${list(c.attendance,a=>row(a.date,a.count+' lượt',cr(a.pay)),'Chưa vào ca.')}</details><div class="flex">${link('staff-'+c.id,'Theo dõi 3D')}${!active&&!c.ready?act('service','Bảo trì',c.id,'subtle'):''}</div>`)))+box('Nhân viên công ty','<p>Tiền công phía trên chỉ áp dụng cho tổ chế tạo mô phỏng. Giao việc và cấp quyền cho nhân viên thật trong danh bạ.</p>',jump('people','96 hồ sơ'))
 if(tab==='fleet')html=link('fleet14','Quan sát vận tải 3D')+box('Chuyến đang điều phối',live,act('dispatch','＋ Điều vận','','mint'))+
 grid(box('Phương tiện',craft14.map((v,i)=>row(names14[v]+' · '+u.available[i]+' khả dụng',sites14[i],link(['pilot','pad','heli'][i],'Mở 3D'))).join(''),jump('stock','Kho')),box('Tuyến vận chuyển',u.routes.map((r,i)=>row(r,[60,80,55,120][i]+' giây',act('dispatch','Chọn',i,'subtle'))).join('')))+
 box('Đã tới nơi · '+u.transport,list(u.freight.filter(f=>f.done),f=>row('VT'+f.id+' · '+f.label,f.ref+' · '+time(f.done),f.qty+' kiện'),'Chưa có chuyến kết thúc.'))
 if(tab==='selene')html=`<section class="uHero" style="--photo:url('/assets/moon.webp')"><div><small>SELENE · CA KHẢO SÁT</small><h2>${u.modules.length}/4 khu đã xây</h2><p>${u.samples} mẫu · ${u.science} điểm khoa học · ${u.paused||!s.duty?.on?'Tạm dừng':'Ca tới '+time(u.nextMoon)}</p><div class="flex">${link('selene14','Tiền đồn 3D')+link('moon','Tàu Mặt Trăng')+act('lunar','Ca tự động','','subtle')+jump('fleet','Tiếp tế')}</div></div></section>`+
 grid(box('Kế hoạch xây dựng',bases14.map((n,i)=>row(n,['Tăng mẫu mỗi ca','Trồng cây trong trạm','Mở rộng khu nghỉ','Tăng điểm nghiên cứu'][i],u.modules.includes(i)?'Đã xây':act('base','Xây · 4 mẫu',i,'subtle'))).join('')),box('Bản đồ nhiệm vụ',`<p>Mỗi giờ, đội Selene khảo sát và lấy mẫu. Mỗi chuyến tiếp tế bổ sung 3 mẫu. Cứ 4 mẫu có thể xây thêm một khu.</p>${bar(u.modules.length,4)}<div class="flex">${link('pad','Trạm AU 07')+link('orbit','Vệ tinh')+link('campus','Khu mở rộng')}</div>`))+
 box('Nhật ký Selene',history(u.history.filter(h=>h.scene==='moon').slice(0,12)))
 if(tab==='tours')html=box('Lịch du lịch mô phỏng','<p>Mỗi chuyến kéo dài 3 phút, tối đa 16 khách cùng lúc. Sau chuyến đi, mỗi vé ghi nhận 45 CR.</p><a class="uLink" href="/visit.html">Mở cổng du khách ↗</a>',act('tour','Đặt chuyến','','mint'))+box('Danh sách vé',list(u.tickets,v=>row('V'+v.id+' · '+v.name,v.seats+' khách · '+time(v.start),v.done?'Hoàn tất':clockbar(v.start,v.end)),'Chưa có vé nội bộ.'))
 if(tab==='replay')html=box('Gặp gỡ trong thành phố','<p>Chọn một địa điểm để hỏi đội trực, xem công việc hoặc nghe cuộc trao đổi giữa các nhân viên.</p><div class="flex">'+link('talk','Hỏi Miu')+link('academy','Vào trường học')+link('ask-10','Trụ sở')+link('ask-9','Sân bóng')+link('ask-11','Phố ẩm thực')+link('ask-7','Hậu cần')+link('ask-8','Phòng nghiên cứu')+'</div>')+`<div class="uCams">${scenes.map(([pic,n,h])=>`<a href="/aurora.html#${h}"><img src="/assets/${pic}.webp" alt=""><div><small>CAMERA MÔ PHỎNG</small><b>${n} ↗</b></div></a>`).join('')}</div>`+
 box('Thành phố chung',`<div class="flex">${link('plaza','Gặp đồng nghiệp')+link('fleet14','Vận tải 3D')+link('campus','Khu nghiên cứu')+link('orbit','Quỹ đạo vệ tinh')+jump('people','Theo dõi nhân viên')}</div>`,act('weather',weather[u.weather],'','subtle'))+
 box('24 giờ qua',`<p>Phát lại dây chuyền từ mốc thời gian của lệnh. Các sự kiện khác mở vị trí tương ứng trong thành phố. Lưu tối đa 480 sự kiện.</p>`+history(u.history))
 return `<div class="u14">${html}<small>Aurora 14 Ultimate · CR là tín dụng mô phỏng. Sổ thu chi công ty được lưu riêng.</small></div>`
}
export function timers14(now){
 for(const el of document.querySelectorAll('[data-uclock]')){
  const [a,b]=el.dataset.uclock.split(',').map(Number)
  el.firstElementChild.value=100*(now-a)/(b-a)
  el.lastElementChild.textContent=now<a?'Chờ xuất phát':now>=b?'Đang đối chiếu':Math.ceil((b-now)/1000)+' giây'
 }
}


export function handle14(value,s,pop,act,note){
 const [task,key]=value.split('/'),index=+key,u=s.u14
 const pick=(name,options,selected=0)=>`<select name="${name}">${options.map((x,i)=>`<option value="${i}" ${i===selected?'selected':''}>${x}</option>`).join('')}</select>`
 const count=(key,label,max,n=1,lo=1)=>`<label>${label}<input type="number" inputmode="numeric" name="${key}" min="${lo}" max="${max}" value="${n}" required></label>`
 const run=data=>act('ultimate',{task,index,...data})
 const ask=(title,body,send='Xác nhận',parse=()=>({}))=>pop(title,body,send,d=>run(parse(d)))
 if(task==='csv'){
  const csv=['Giờ,Loại,Nội dung,CR',...u.entries.map(e=>[time(e.at),e.group,e.text,e.amount].map(x=>'"'+String(x).replaceAll('"','""')+'"').join(','))].join('\r\n')
  const a=document.createElement('a')
  a.download='Aurora-14-CR.csv';a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000);return
 }
 if(task==='yes'||task==='no'){
  const p=u.offers.find(p=>p.id===index)
  if(!p)return note('Phiếu đã thay đổi.')
  return ask('Phiếu P'+index,'<p>'+p.label+' · '+cr(p.amount)+' mô phỏng</p><p>'+p.reason+'</p>',task==='yes'?'Duyệt phiếu':'Từ chối',()=>({task:'decision',id:index,yes:task==='yes'}))
 }
 if(task==='policy')return ask('Điều phối AI theo quy tắc','<label>Ưu tiên'+pick('policy',['Theo lịch đã đặt','Bù thiếu hụt trước, sau đó luân phiên'],+(u.policy==='demand'))+'</label>'+count('limit','Tối đa mỗi lô (CR)',100000,u.limit,0)+craft14.map((k,i)=>count('t'+i,'Tồn mục tiêu · '+names14[k],1000,u.target[i],0)).join(''),'Lưu quy tắc',d=>({policy:+d.policy?'demand':'rotate',limit:+d.limit,target:craft14.map((_,i)=>+d['t'+i])}))
 if(task==='batch')return ask('Lô sản xuất ưu tiên',pick('kind',craft14.map(k=>names14[k]),craft14.indexOf(u.proposed))+count('qty','Số mẫu',10)+'<p>Lô tiếp theo chạy sau khi mẫu hiện tại hoàn tất, nếu ca trực và lịch tự động đang bật. Không tự phóng.</p>','Xếp lô',d=>({qty:+d.qty,kind:craft14[+d.kind]}))
 if(task==='purchase')return ask('Nhập '+materials14[index][0],count('qty','Số bộ · '+cr(materials14[index][1])+'/bộ',60,6),'Lập phiếu',d=>({qty:+d.qty}))
 if(task==='dispatch')return ask('Điều phối vận tải',pick('route',u.routes,index)+count('qty','Số kiện mô phỏng',30)+'<p>Tuyến A1 và H cần có phương tiện khả dụng.</p>','Giao chuyến',d=>({index:+d.route,qty:+d.qty}))
 if(task==='tour')return ask('Đặt chuyến mô phỏng',pick('route',['Vành đai Trái Đất','Trạm Selene','Sao Hỏa'])+count('seats','Số chỗ',8),'Đặt vé',d=>({index:+d.route,seats:+d.seats}))
 if(task==='weather')return ask('Thời tiết thành phố',pick('mode',Object.values(weather),Object.keys(weather).indexOf(u.weather)),'Áp dụng',d=>({mode:Object.keys(weather)[+d.mode]}))
 if(task==='lunar')return ask('Điều phối trạm Selene',`<label><input type="checkbox" name="on" ${u.paused?'':'checked'}> Khảo sát mỗi giờ trong ca trực</label><label><input type="checkbox" name="auto" ${u.autoBase?'checked':''}> Xây khi có đủ 4 mẫu</label>`,'Lưu',d=>({paused:!d.on,auto:!!d.auto}))
 if(task==='base')return ask(bases14[index],'<p>Dùng 4 mẫu tại trạm để xây dựng.</p>')
 if(task==='service')return ask('Lịch bảo trì','<p>Tạm ngừng robot này trong 2 phút. Đội chế tạo sẽ chờ đủ nhân sự.</p>')
 if(task==='cancelQueue')return ask('Bỏ các lô đang chờ?','<p>Lệnh đang chạy sẽ tiếp tục đến khi hoàn thành.</p>')
}
