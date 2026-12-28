'use strict'
const $=id=>document.getElementById(id)
const worlds=[
 ['mercury','Sao Thủy','Hành tinh đá',4879,57.9,88,3.7,167,0.034,'Thế giới nhỏ nhất và gần Mặt Trời nhất trong tám hành tinh. Bề mặt của Sao Thủy mang dấu tích của vô số vụ va chạm.','Vì sao nhiệt độ thay đổi mạnh?','Lớp khí bao quanh quá mỏng để giữ và phân phối nhiệt. Vùng có ánh sáng rất nóng trong khi vùng ban đêm lạnh sâu.'],
 ['venus','Sao Kim','Hành tinh đá',12104,108.2,224.7,8.9,464,177.4,'Sau lớp mây sáng là hành tinh nóng nhất Hệ Mặt Trời. Sao Kim có kích thước gần bằng Trái Đất nhưng bầu khí quyển rất khác.','Một ngày dài hơn một năm?','Sao Kim cần khoảng 243 ngày Trái Đất để tự quay một vòng so với các sao xa, lâu hơn thời gian hoàn thành một quỹ đạo. Nó cũng quay ngược hướng Trái Đất.'],
 ['earth','Trái Đất','Hành tinh đá',12756,149.6,365.2,9.8,15,23.4,'Đại dương bao phủ phần lớn bề mặt hành tinh xanh. Đây là nơi duy nhất chúng ta biết có sự sống.','Vì sao Trái Đất có các mùa?','Trục nghiêng khiến hai bán cầu luân phiên nhận ánh sáng ở góc khác nhau khi đi quanh Mặt Trời. Vì thế mùa hè ở bán cầu Bắc trùng với mùa đông ở bán cầu Nam.'],
 ['mars','Sao Hỏa','Hành tinh đá',6792,228,687,3.7,-65,25.2,'Bụi chứa oxit sắt khiến Sao Hỏa mang màu đỏ đặc trưng. Những lòng sông cổ lưu lại dấu vết của nước từng chảy trên bề mặt.','Một ngày trên Sao Hỏa','Một ngày Mặt Trời ở đây dài khoảng 24 giờ 40 phút. Các nhóm vận hành xe tự hành thường đếm ngày theo đơn vị sol.'],
 ['jupiter','Sao Mộc','Khổng lồ khí',142984,778.5,4331,23.1,-110,3.1,'Hành tinh lớn nhất Hệ Mặt Trời có những dải mây chuyển động ngược chiều nhau. Vết Đỏ Lớn là một cơn bão khổng lồ.','Vì sao có nhiều dải mây?','Các luồng gió mạnh thổi theo hướng đông và tây ở những vĩ độ khác nhau. Chúng phân chia các vùng mây sáng và sẫm màu.'],
 ['saturn','Sao Thổ','Khổng lồ khí',120536,1432,10747,9,-140,26.7,'Hàng vô số mảnh băng, bụi và đá tạo nên những vành đai bao quanh Sao Thổ. Mỗi mảnh nhỏ đều có quỹ đạo riêng.','Vành đai có liền khối không?','Nhìn từ xa, các vành có vẻ đặc. Khi quan sát gần hơn, chúng gồm nhiều hạt và khối băng với kích thước rất khác nhau.'],
 ['uranus','Sao Thiên Vương','Khổng lồ băng',51118,2867,30589,8.7,-195,97.8,'Trục quay nghiêng gần 98 độ khiến hành tinh như lăn trên quỹ đạo. Mỗi mùa ở đây kéo dài khoảng 21 năm Trái Đất.','Màu xanh đến từ đâu?','Khí mê-tan trong khí quyển hấp thụ ánh sáng đỏ. Ánh sáng còn lại góp phần tạo nên sắc xanh lục lam khi nhìn từ xa.'],
 ['neptune','Sao Hải Vương','Khổng lồ băng',49528,4515,59800,11,-200,28.3,'Ở rìa ngoài của tám hành tinh, Sao Hải Vương nhận rất ít ánh sáng Mặt Trời. Khí quyển của nó có những luồng gió cực mạnh.','Ánh sáng đi tới đây mất bao lâu?','Ánh sáng cần hơn bốn giờ để vượt khoảng cách trung bình từ Mặt Trời đến Sao Hải Vương. Với Trái Đất, hành trình chỉ hơn tám phút.']
]
const labels=['Đường kính','Cách Mặt Trời','Chu kỳ quỹ đạo','Gia tốc hấp dẫn','Nhiệt độ TB','Độ nghiêng trục']
const fmt=x=>x.toLocaleString('vi-VN',{maximumFractionDigits:3})
const metrics=w=>[fmt(w[3])+' km',fmt(w[4])+' tr. km',fmt(w[5])+' ngày',fmt(w[6])+' m/s²',fmt(w[7])+' °C',fmt(w[8])+'°']
const loc=name=>'./assets/space/'+name+'.webp'
const worldImg=w=>loc(w[0]+'-globe')
const art=['mercury','venus_atmosphere','earth_daymap','mars','jupiter','saturn','uranus','neptune']
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const planet14=new URLSearchParams(location.search).get('planet')
let index=/^[0-7]$/.test(planet14)?Number(planet14):2,yaw=0,tilt=0,spin=!reduced,drawSphere,stamp=0,drag=null,renderId=0
const canvas=$('sphere'),still=$('still')
const vertex=`attribute vec2 p; varying vec2 screen;
void main(){screen=p;gl_Position=vec4(p,0.,1.);}`
const fragment=`precision highp float;
varying vec2 screen;
uniform sampler2D base,clouds,night,rings;
uniform float yaw,pitch;
uniform int id;
vec2 coords(vec3 n){
 n.yz=mat2(cos(pitch),sin(pitch),-sin(pitch),cos(pitch))*n.yz;
 return vec2(fract(.5+(atan(n.x,n.z)+yaw)/6.2831853),.5-asin(clamp(n.y,-1.,1.))/3.14159265);
}
void main(){
 bool earth=id==2, sat=id==5;
 vec2 p=screen*(sat?2.28:1.26);
 if(sat)p=mat2(.951,-.309,.309,.951)*p;
 float r=length(p);
 vec3 blue=earth?vec3(.14,.56,1.):id==3?vec3(1.,.49,.28):id==0?vec3(.67,.66,.72):vec3(.36,.66,1.);
 vec3 sun=normalize(vec3(-.80,.42,.48));
 float light=clamp(.46+p.y*.22-p.x*.48,0.,1.);
 vec4 color=vec4(0.);
 float z=sqrt(max(0.,1.-r*r));
 if(r<=1.){
  vec3 n=vec3(p,z);
  float l=dot(n,sun);
  vec2 uv=coords(n);
  vec3 c=texture2D(base,uv).rgb;
  if(earth){
   c=pow(c,vec3(.89))*vec3(.87,1.05,1.18);
   float q=texture2D(clouds,uv).r;
   c=mix(c,vec3(1.),min(1.,q*1.20));
  }
  c*=.045+1.16*pow(max(l,0.),.61)+.095*smoothstep(-.28,.12,l);
  if(earth){
   c+=texture2D(night,uv).rgb*vec3(1.34,1.04,.71)*(1.-smoothstep(-.23,.18,l));
   c+=blue*pow(1.-z,2.4)*light*.93;
   c+=vec3(.1,.18,.24)*pow(max(0.,dot(n,normalize(sun+vec3(0,0,1)))),22.);
  }
  c+=blue*pow(1.-z,6.)*(earth?1.1:.36)*light;
  color=vec4(c,1.);
 }else if(!sat){
  color=vec4(blue,(.67*exp(-52.*(r-1.))+.25*exp(-12.*(r-1.)))*light*(earth?1.:.24));
 }
 if(sat){
  float d=length(vec2(p.x,p.y/.36));
  if(d>1.14&&d<2.22&&(r>1.||p.y<0.)){
   vec4 band=texture2D(rings,vec2((d-1.14)/1.08,.5));
   float a=band.a;
   vec3 ring=mix(vec3(.92,.82,.65),band.rgb,.55)*(.84-.13*p.x);
   color=color.a>.99?vec4(mix(color.rgb,ring,a),1.):vec4(ring,a);
  }
 }
 gl_FragColor=color;
}`
function renderer(){
 const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true})
 if(!gl)throw Error('WebGL')
 const program=gl.createProgram()
 for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const sh=gl.createShader(kind)
  gl.shaderSource(sh,src);gl.compileShader(sh)
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh))
  gl.attachShader(program,sh)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL')
 gl.useProgram(program)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const pos=gl.getAttribLocation(program,'p')
 gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
 const uniform=k=>gl.getUniformLocation(program,k)
 const rot=uniform('yaw'),pitch=uniform('pitch'),id=uniform('id')
 const pool=new Map()
 const fetchImage=src=>{
  if(!pool.has(src))pool.set(src,new Promise((ok,fail)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=fail;im.src=loc(src)}))
  return pool.get(src)
 }
 const slots=['base','clouds','night','rings'].map((k,i)=>{
  gl.uniform1i(uniform(k),i)
  const t=gl.createTexture()
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]))
  return t
 })
 return async(k,version)=>{
  const names=[art[k],k===2?'earth_clouds':null,k===2?'earth_nightmap':null,k===5?'saturn_ring_alpha':null]
  const textures=await Promise.all(names.map(n=>n&&fetchImage(n)))
  if(version!==renderId)return
  textures.forEach((im,i)=>{
   if(im){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,slots[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im)}
  })
  gl.uniform1i(id,k)
  drawSphere=()=>{
   const w=Math.max(320,Math.min(1300,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio||1))))
   if(canvas.width!==w){canvas.width=canvas.height=w;gl.viewport(0,0,w,w)}
   gl.uniform1f(rot,yaw);gl.uniform1f(pitch,tilt);gl.drawArrays(gl.TRIANGLES,0,3)
  }
  drawSphere();canvas.hidden=false;still.hidden=true
  $('pause').hidden=$('restart').hidden=false;$('hint').textContent='Kéo để xoay'
 }
}


let loadWorld
try{if(location.protocol!=='file:')loadWorld=renderer()}catch{}
function staticMode(){
 canvas.hidden=true;still.hidden=false;drawSphere=null
 $('pause').hidden=$('restart').hidden=true;$('hint').textContent='Mô hình minh họa'
}
function spinning(on){
 spin=on;$('pause').innerHTML='<svg><use href="#'+(spin?'stop':'play')+'"/></svg>'
 $('pause').setAttribute('aria-label',spin?'Dừng xoay':'Tự động xoay')
}
function reset(){yaw=index===2?1.25:0;tilt=index===2?.18:0;drawSphere?.()}
function select(k){
 index=(k+8)%8
 const w=worlds[index],m=metrics(w)
 $('planet').textContent=w[1];$('planet').classList.toggle('long',w[1].length>9)
 $('intro').textContent=w[9];$('type').textContent=w[2];$('idx').textContent='0'+(index+1)+' / 08'
 $('stats').innerHTML=m.slice(0,3).map((v,i)=>`<div><dt>${labels[i]}</dt><dd>${v}</dd></div>`).join('')
 $('learnName').textContent='Tìm hiểu '+w[1];$('nasa').href='https://science.nasa.gov/'+w[0]+'/facts/'
 const seconds=Math.round(w[4]*1e6/299792.458)
 const delay=Math.floor(seconds/60)+' phút '+seconds%60+' giây'
 $('notes').innerHTML=[[w[10],w[11]],['Ánh sáng tới đây sau bao lâu?','Từ Mặt Trời, ánh sáng mất khoảng '+delay+' để đến '+w[1]+' ở khoảng cách trung bình '+fmt(w[4])+' triệu km.'],['Những con số đặc trưng','Nhiệt độ trung bình khoảng '+m[4]+'. Gia tốc hấp dẫn là '+m[3]+'. Trục tự quay nghiêng khoảng '+m[5]+' so với phương vuông góc mặt phẳng quỹ đạo.']].map(([a,b],i)=>`<article><small>0${i+1} &nbsp; / &nbsp; ${['ĐẶC ĐIỂM','KHOẢNG CÁCH','VẬT LÝ'][i]}</small><h3>${a}</h3><p>${b}</p></article>`).join('')
 for(const [i,b] of [...$('planets').children].entries())b.setAttribute('aria-pressed',i===index)
 drawSphere=null;reset();const v=++renderId
 still.src=worldImg(w);still.alt=w[1];still.hidden=false;canvas.style.opacity='0';canvas.hidden=false
 if(loadWorld)loadWorld(index,v).then(()=>{if(v===renderId)canvas.style.opacity='1'}).catch(()=>{if(v===renderId)staticMode()})
 else staticMode()
}
$('planets').innerHTML=worlds.map((w,i)=>`<button data-i="${i}"><img alt="" src="${worldImg(w)}">${w[1]}</button>`).join('')
$('planets').onclick=e=>{const b=e.target.closest('[data-i]');if(b)select(+b.dataset.i)}
$('previous').onclick=()=>select(index-1);$('forward').onclick=()=>select(index+1)
$('pause').onclick=()=>spinning(!spin)
$('restart').onclick=()=>{reset();spinning(!reduced)}
function rotate(x,y){yaw-=x;tilt=Math.max(-1.4,Math.min(1.4,tilt+y));drawSphere?.()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];spinning(false)}
canvas.onpointermove=e=>{
 if(!drag)return
 rotate((e.clientX-drag[0])*4/canvas.clientWidth,(e.clientY-drag[1])*3/canvas.clientWidth)
 drag=[e.clientX,e.clientY]
}
canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=null
canvas.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault();spinning(false)
 rotate(e.key==='ArrowRight'?.12:e.key==='ArrowLeft'?-.12:0,e.key==='ArrowDown'?.1:e.key==='ArrowUp'?-.1:0)
}
canvas.addEventListener('webglcontextlost',staticMode)
window.addEventListener('resize',()=>drawSphere?.())
let visible=true
if(window.IntersectionObserver)new IntersectionObserver(e=>visible=e[0].isIntersecting).observe(canvas)
function animate(t){
 if(t-stamp>40){
  if(visible&&spin&&drawSphere&&!$('viewer').open){
   yaw+=Math.min(t-stamp,100)*.000058*(index===1||index===6?-1:1);drawSphere()
  }
  stamp=t
 }
 requestAnimationFrame(animate)
}
spinning(spin);select(index);requestAnimationFrame(animate)
function menu(on){$('navigation').classList.toggle('open',on);$('menu').setAttribute('aria-expanded',on)}
$('menu').onclick=()=>menu(!$('navigation').classList.contains('open'))
$('navigation').onclick=()=>menu(false)
window.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const viewer=$('viewer'),panel=$('panel')
$('close').onclick=()=>viewer.close()
function show(title,html){
 $('dialogTitle').textContent=title;panel.innerHTML=html
 if(!viewer.open)viewer.showModal()
}
function compare(a=index,b=(index+1)%8){
 show('So sánh hành tinh','<div class="compare">'+[a,b].map((k,j)=>`<div><select aria-label="Hành tinh ${j+1}">${worlds.map((w,i)=>`<option value="${i}" ${i===k?'selected':''}>${w[1]}</option>`).join('')}</select><img alt="" src="${worldImg(worlds[k])}">${metrics(worlds[k]).map((v,i)=>`<p>${labels[i]}<b>${v}</b></p>`).join('')}</div>`).join('')+'</div><p>Đường kính '+worlds[a][1]+' bằng '+fmt(worlds[a][3]/worlds[b][3])+' lần đường kính '+worlds[b][1]+'.</p>')
 const inputs=panel.querySelectorAll('select')
 for(const s of inputs)s.onchange=()=>compare(...[...inputs].map(b=>+b.value))
}
function atlas(){
 show('Quỹ đạo Hệ Mặt Trời',`<canvas id="orbits" aria-label="Mô hình các hành tinh quay quanh Mặt Trời"></canvas>
 <div class="flex"><button id="toggle" class="pill">Tạm dừng</button><label>Tốc độ <select id="speed"><option value="1">1 ngày / giây</option><option value="15" selected>15 ngày / giây</option><option value="120">120 ngày / giây</option></select></label><span id="elapsed"></span></div>
 <p>Chu kỳ theo ngày Trái Đất. Quỹ đạo tròn, kích thước và khoảng cách đã điều chỉnh để dễ quan sát. Vị trí chỉ mang tính minh họa.</p>`)
 const c=$('orbits'),ctx=c.getContext('2d')
 let last=performance.now(),days=0,play=!reduced
 function button(){$('toggle').textContent=play?'Tạm dừng':'Chạy mô hình'}
 button();$('toggle').onclick=()=>{play=!play;button()}
 function frame(t){
  if(!viewer.open||!c.isConnected)return
  requestAnimationFrame(frame)
  if(t-last<33)return
  if(play)days+=Math.min(.1,(t-last)/1000)*+$('speed').value
  last=t;$('elapsed').textContent='Ngày '+fmt(Math.floor(days))
  const w=c.clientWidth,h=c.clientHeight
  if(c.width!==2*w||c.height!==2*h){c.width=2*w;c.height=2*h}
  ctx.setTransform(2,0,0,2,w,h);ctx.clearRect(-w/2,-h/2,w,h)
  const r=Math.min(w*.433,h*.58)
  const dot=(x,y,n,f)=>{ctx.fillStyle=f;ctx.beginPath();ctx.arc(x,y,n,0,Math.PI*2);ctx.fill()}
  ctx.fillStyle='#0309178c';ctx.fillRect(-w/2,-h/2,w,h)
  const glow=ctx.createRadialGradient(0,0,3,0,0,27);glow.addColorStop(0,'#ffb938');glow.addColorStop(1,'#ff970000')
  dot(0,0,27,glow);dot(0,0,9,'#ffdf80')
  for(const [i,a] of worlds.entries()){
   const rad=r*(.155+i*.116)
   ctx.beginPath();ctx.ellipse(0,0,rad,rad*.73,0,0,Math.PI*2)
   ctx.strokeStyle=i===index?'#76e8d4':'#7eadd74d';ctx.stroke()
  }
  for(const [i,a] of worlds.entries()){
   const rad=r*(.155+i*.116),q=i*2.35-days/a[5]*Math.PI*2
   const x=rad*Math.cos(q),y=.73*rad*Math.sin(q)
   dot(x,y,[3,4,5,4,8,7,5,5][i],['#b5abab','#fad18a','#429ff9','#e97040','#edb489','#f5d39b','#69e3ef','#527fff'][i])
   ctx.fillStyle=i===index?'#85f0de':'white';ctx.font='11px Be,sans-serif'
   ctx.textAlign=x>0?'right':'left'
   ctx.fillText(a[1],x+(x>0?-6:6),y-8)
  }
 }
 requestAnimationFrame(frame)
}
function quiz(q=0,score=0){
 const questions=[['Hành tinh nào nhỏ nhất?',0,[3,0,7]],['Hành tinh nào nóng nhất?',1,[0,5,1]],['Hành tinh nào có Vết Đỏ Lớn?',4,[4,2,6]],['Hành tinh nào có trục nghiêng gần 98°?',6,[5,6,1]],['Hành tinh nào xa Mặt Trời nhất?',7,[6,3,7]]]
 if(q===questions.length){show('Hoàn thành chuyến khám phá',`<h3>Bạn trả lời đúng ${score}/5 câu</h3><button class="cta" id="again">Chơi lại</button>`);$('again').onclick=()=>quiz();return}
 const [prompt,correct,answers]=questions[q]
 show('Đố vui · '+(q+1)+' / 5','<h3>'+prompt+'</h3>'+answers.map(i=>`<button class="answer" data-world="${i}">${worlds[i][1]}</button>`).join('')+'<div id="why" aria-live="polite"></div>')
 for(const b of panel.querySelectorAll('.answer'))b.onclick=()=>{
  for(const v of panel.querySelectorAll('.answer')){v.disabled=true;if(+v.dataset.world===correct)v.classList.add('ok')}
  const hit=+b.dataset.world===correct
  if(!hit)b.classList.add('bad')
  $('why').innerHTML=`<p>${hit?'Chính xác! ':'Đáp án là '+worlds[correct][1]+'. '}${worlds[correct][9]}</p><button class="cta" id="continue">Tiếp tục →</button>`
  $('continue').onclick=()=>quiz(q+1,score+Number(hit))
 }
}
for(const b of document.querySelectorAll('[data-do]'))b.onclick=()=>({atlas,compare:()=>compare(),quiz:()=>quiz()})[b.dataset.do]()
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{})
