// Owners use complete aggregates. Employees receive only server-selected sections.
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const fmt=n=>n.toLocaleString('vi-VN')+' ₫'
const time=t=>new Date(t).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})
const op=(k,label,id='',cls='')=>`<button type="button" class="${cls}" data-go="${k}" data-value="${id}">${label}</button>`
const nav=(k,v)=>op('nav',v,k,'subtle')
const panel=(name,extra,body)=>`<section class="card pane"><div class="sectionHead"><h2>${name}</h2>${extra}</div>${body}</section>`
const summary=rows=>'<div class="labStats">'+rows.map(([name,v])=>`<div><small>${name}</small><b>${v}</b></div>`).join('')+'</div>'
const phase=['Chưa nhận','Đang làm','Chờ duyệt','Đã duyệt']
const partLine=(r,admin)=>`<div class="partLine"><div><b>${esc(r.name)}</b><small>Tồn ${r.onHand} · Giữ giao hàng ${r.reserved} · Còn dùng ${r.available}</small><small>Xưởng ${r.workshop} · Nghiên cứu ${r.lab} · Dự phòng ${r.minimum}</small></div>
 <div class="partQuote"><span class="chip p${r.short?2:3}">${r.short?'Thiếu '+r.short:'Đủ theo kế hoạch'}</span>${r.price!=null?`<small>${r.price?fmt(r.price)+'/đơn vị':'Chưa có giá'}</small>${r.short&&r.price?'<b>'+fmt(r.estimate)+'</b>':''}`:''}</div>
 ${admin?`<div class="flex">${op('plan','Định mức',r.sku)}${op('purchase','Nhập có giá',r.sku,'mint')}${r.workshop&&r.available?op('issue','Cấp cho xưởng','0-'+r.sku):''}</div>`:''}</div>`
export function supplies({parts:a,costs:c},admin=false,compact=false){
 const missing=a.filter(r=>r.short).sort((x,y)=>y.short-x.short)
 const list=compact?missing.slice(0,4):[...missing,...a.filter(r=>!r.short)]
 const top=summary([['Mặt hàng còn thiếu',missing.length],['Số lượng cần nhập',missing.reduce((n,r)=>n+r.short,0)],...(c?[['Dự toán đã có giá',fmt(c.estimate)],['Loại thiếu chưa có giá',c.unpriced]]:[])])
 return '<div class="labArea">'+panel('Kế hoạch vật tư',admin?(compact?nav('supplies','Xem định mức →'):nav('stock','Quản lý kho →')):'',top+
 '<p>Khả dụng bằng tồn kho trừ hàng đã giữ để bàn giao. Nhu cầu gồm xưởng, dự án đang mở và mức dự phòng. Hàng chưa có giá được tách khỏi dự toán.</p>'+
 (admin&&!compact?'<div class="flex">'+op('sku','＋ Mặt hàng')+nav('research','Nghiên cứu')+nav('costs','Chi phí')+'</div>':'')+
 (list.map(r=>partLine(r,admin)).join('')||'<p>Chưa có yêu cầu thiếu vật tư. Khai báo mức cần dùng để theo dõi tồn kho.</p>'))+'</div>'
}
export function study({labs:a},admin=false){
 const running=a.filter(p=>!p.closed)
 return '<div class="labArea">'+summary([['Đang nghiên cứu',running.length],['Đã nghiệm thu',a.length-running.length],['Cần bổ sung vật tư',running.filter(p=>p.materials.some(v=>v.short)).length],['Bước chờ duyệt',running.reduce((n,p)=>n+p.tasks.filter(t=>t.phase===2).length,0)]])+
 (admin?'<div class="flex stack">'+op('labCreate','＋ Đề tài mới','','mint')+op('labLink','Gắn dự án có sẵn')+nav('supplies','Vật tư →')+nav('costs','Chi phí →')+'</div>':'')+
 (a.map(p=>panel(esc(p.title),'<span class="chip p'+(p.closed?3:1)+'">DA'+p.id+' · '+p.percent+'%</span>',`
 <p>${esc(p.team)}${p.due?' · Hạn '+time(p.due):''} · ${p.done}/${p.tasks.length} bước ${p.automated?'tự động đã xong':'đã duyệt'}</p>
 <progress value="${p.percent}" max="100" aria-label="Tiến độ"></progress>
 <div class="labCols"><div><h3>Mục tiêu</h3><p>${esc(p.goal)}</p><h3>Điều kiện thực hiện</h3><p>${esc(p.requirements)||'Chưa khai báo điều kiện bổ sung.'}</p>
 <h3>Vật tư cần có</h3>${p.materials.map(v=>`<div class="needLine"><span><b>${esc(v.name)}</b><small>Đã cấp ${v.issued}/${v.qty} · Có thể cấp ${v.allocated}</small></span><span class="chip p${v.short?2:3}">${v.short?'Thiếu '+v.short:v.open?'Có sẵn':'Đã cấp đủ'}</span>${admin&&!p.closed&&!p.automated?'<div class="flex">'+op('labNeed','Sửa',p.id+'-'+v.sku,'subtle')+(v.allocated?op('issue','Cấp',p.id+'-'+v.sku):'')+'</div>':''}</div>`).join('')||'<p>Chưa có vật tư yêu cầu.</p>'}
 ${admin&&!p.closed&&!p.automated?op('labNeed','＋ Vật tư',p.id):''}</div>
 <div><h3>${p.closed?(p.automated?'Đã hoàn thành':'Đã nghiệm thu'):'Bước tiếp theo'}</h3><p>${p.closed?time(p.closed):esc(p.next)}</p>
 ${p.tasks.map(j=>`<div class="needLine"><span>${esc(j.title)}</span><span class="chip p${j.phase}">${p.automated?['Chờ lượt','Đang làm','Chờ kiểm tra','Hoàn tất'][j.phase]:phase[j.phase]}</span></div>`).join('')}
 ${admin?op('detail',p.automated?'Xem báo cáo mô phỏng →':'Mở dự án và phân công →',p.id,'subtle'):''}</div></div>
 ${p.budget!=null&&!p.automated?summary([['Ngân sách phát triển',fmt(p.budget)],['Đã chi phát triển',fmt(p.actual)],['Còn lại',fmt(p.remaining)],['Mua bổ sung cho đề tài',fmt(p.materialEstimate)+(p.unpriced?' + chưa đủ giá':'')]]):''}
 ${admin&&!p.closed&&!p.automated?'<div class="flex">'+op('labEdit','Sửa hồ sơ',p.id)+op('labCost','Ghi chi phát triển',p.id,'mint')+op('addStep','＋ Công việc',p.id)+'</div>':''}`)).join('')||panel('Hồ sơ nghiên cứu','','<p>Chưa có đề tài. Khi có dự án, tiến độ sẽ tính từ các công việc đã duyệt.</p>'))+'</div>'
}
export function costBook({costs:c,labs},admin=false){
 return '<div class="labArea">'+summary([['Đã chi nhập kho',fmt(c.imports)],['Đã chi phát triển',fmt(c.development)],['Tổng chi đã ghi',fmt(c.imports+c.development)],['Dự toán nhập thêm',fmt(c.estimate)]])+
 panel('Chi phí nghiên cứu và phát triển',admin?nav('cash','Sổ thu chi →'):'',
 '<p>Ngân sách phát triển '+fmt(c.budget)+'. Số liệu lấy từ các phiếu nhập có giá và chi phí gắn với đề tài, đã loại các bút toán hủy. Chi phí cấp vật tư đã nằm trong tiền nhập kho.</p>'+
 '<p>'+c.unpriced+' loại vật tư thiếu chưa có đơn giá. Dự toán tách riêng với tiền thực chi.</p>'+
 (labs||[]).map(p=>`<div class="needLine"><div><b>${esc(p.title)}</b><small>Đã chi ${fmt(p.actual)} / ${fmt(p.budget)}</small></div><b class="${p.remaining<0?'late':''}">${p.remaining<0?'Vượt ':'Còn '}${fmt(Math.abs(p.remaining))}</b>${admin&&!p.closed&&!p.automated?op('labCost','Ghi chi',p.id):''}</div>`).join(''))+
 panel('Chi tiết chi phí',admin?nav('supplies','Nhập vật tư →'):'',c.history.map(r=>`<div class="needLine"><div><b>${esc(r.note)}</b><small>${r.kind} · #${r.id} · ${time(r.at)}</small></div><strong>${fmt(r.total)}</strong></div>`).join('')||'<p>Chưa phát sinh chi phí.</p>')+'</div>'
}


export function startLab(k,v,s,data,templates,pop,act,asVN,note){
 const [id,sku]=String(v).split('-').map(Number)
 const input=(n,label,x='',type='text',attrs='')=>`<label>${label}<input name="${n}" type="${type}" value="${esc(x)}" ${attrs}></label>`
 const field=(n,label,x='',required=false)=>`<label>${label}<textarea name="${n}" maxlength="320" rows="3" ${required?'required':''}>${esc(x)}</textarea></label>`
 const num=(n,label,x,min=0,max=100000)=>input(n,label,x,'number','min="'+min+'" max="'+max+'" step="1" inputmode="numeric" required')
 const pick=(n,label,opts)=>`<label>${label}<select name="${n}" required>${opts.map(([key,text])=>'<option value="'+key+'">'+esc(text)+'</option>').join('')}</select></label>`
 const lab=data.labs.find(p=>p.id===id),part=data.parts.find(p=>p.sku===(Number.isInteger(sku)?sku:id))
 const run=(name,html,label,id0=id)=>pop(name,html,label,async d=>{
  const op=k==='labLink'?'labCreate':k
  await act(op,{id:id0,...d,...(d.due?{due:asVN(d.due)}:{})})
  note('Đã lưu thay đổi.')
 })
 if(['labCreate','labLink','labEdit'].includes(k)){
  const choices=s.projects.filter(p=>!p.lab&&!p.closed).map(p=>[p.id,p.title])
  if(k==='labLink'&&!choices.length)return note('Chưa có dự án đang mở để gắn. Chọn Đề tài mới.')
  const basic=k==='labEdit'?'':k==='labLink'?pick('id','Dự án',choices):input('title','Tên đề tài','','text','required maxlength="96"')+input('team','Người hoặc đội phụ trách','Phòng nghiên cứu','text','required maxlength="42"')+pick('template','Quy trình',templates.map(([name],i)=>[i,name]).slice(7))+input('due','Hạn theo giờ Việt Nam (tùy chọn)','','datetime-local')
  return run(lab?'Cập nhật hồ sơ':'Hồ sơ nghiên cứu',basic+field('goal','Mục tiêu và tiêu chí nghiệm thu',lab?.goal,true)+field('requirements','Dữ liệu, thiết bị, nhân lực và điều kiện cần có',lab?.requirements)+num('budget','Ngân sách phát triển (₫)',lab?.budget||0,0,1e12),'Lưu hồ sơ')
 }
 if(k==='labCost')return run('Chi phát triển · DA'+id,num('amount','Số tiền (₫)','',1,1e12)+input('note','Nội dung','','text','required maxlength="110"')+'<p>Khoản chi sẽ được ghi vào sổ thu chi.</p>','Ghi chi')
 if(k==='labNeed'){
  const v=lab.materials.find(n=>n.sku===sku)
  const opts=s.catalog.map((name,key)=>[key,name]).filter(([key])=>v?key===sku:!lab.materials.some(n=>n.sku===key))
  if(!opts.length)return note('Thêm mặt hàng trong kho hoặc sửa nhu cầu đã có.')
  return run('Nhu cầu vật tư · DA'+id,pick('sku','Mặt hàng',opts)+num('qty','Tổng cần, bao gồm cả lượng đã cấp',v?.qty||1,v?.issued||0)+'<p>Đặt về 0 để bỏ một mặt hàng chưa cấp. Vật tư được tính cho xưởng trước, sau đó tới đề tài có mã nhỏ hơn.</p>','Lưu nhu cầu')
 }
 const hidden=key=>'<input type="hidden" name="sku" value="'+key+'">'
 if(k==='plan')return run(esc(part.name),hidden(id)+num('workshop','Số lượng xưởng còn cần',part.workshop)+num('minimum','Mức dự phòng sau khi cấp',part.minimum)+num('price','Đơn giá dự tính (₫) · 0 nếu chưa rõ',part.price,0,1e9),'Lưu định mức')
 if(k==='purchase'){
  run('Nhập '+esc(part.name),hidden(id)+num('qty','Số lượng',Math.min(100000,part.short||1),1)+num('price','Đơn giá thực nhập (₫)',part.price||'',1,1e9)+input('note','Nhà cung cấp hoặc mã chứng từ','','text','maxlength="110"')+'<p>Sẽ tăng tồn kho, cập nhật giá dự tính và ghi chi <b id="invoiceSum"></b> vào sổ quỹ. Chỉ ghi nhận nội bộ.</p>','Nhập và ghi chi')
  const total=document.getElementById('invoiceSum'),form=total.closest('form')
  const update=()=>total.textContent=fmt(form.elements.qty.value*form.elements.price.value)
  form.elements.qty.oninput=form.elements.price.oninput=update;update()
  return
 }
 if(k==='issue'){
  const cap=id?lab.materials.find(n=>n.sku===sku).allocated:Math.min(part.available,part.workshop)
  return run('Cấp cho '+(id?'DA'+id:'xưởng'),hidden(sku)+num('qty',esc(part.name)+' · Tối đa '+cap,cap,1,cap)+'<p>Xác nhận sẽ trừ tồn kho và giảm nhu cầu còn lại.</p>','Xác nhận xuất')
 }
}
