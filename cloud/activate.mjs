// Run only on a trusted device with Wrangler signed in. No keys on the command line.
import {spawnSync} from 'node:child_process'
import {randomBytes,createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const dir=dirname(fileURLToPath(import.meta.url))
const output=resolve(process.argv[2]||'../Kich-hoat-Aurora.html')
if(!output.toLowerCase().endsWith('.html')||output.startsWith(dirname(dir)))throw Error('Hãy chọn tệp HTML riêng ở ngoài kho Git')
const base=new URL(process.env.AURORA_ORIGIN||'https://aurora-ai-ops-9889.aurora-phamtai9889.workers.dev')
if(base.protocol!=='https:'||!base.hostname.endsWith('.workers.dev')||base.port)throw Error('Cần địa chỉ HTTPS của Worker')
function wrangler(args,data){
 const r=spawnSync(process.execPath,[process.env.WRANGLER_JS||resolve(dir,'../node_modules/wrangler/bin/wrangler.js'),...args],{cwd:dir,stdio:['pipe','pipe','pipe'],input:data,encoding:'utf8',env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true',NO_COLOR:'1'}})
 if(r.status!==0)throw Error('Không cập nhật được Cloudflare. Kiểm tra wrangler login và quyền Workers.')
 return r.stdout
}
const list=JSON.parse(wrangler(['secret','list','--format','json']))
const code=randomBytes(32).toString('hex'),expiration=Date.now()+86400000
const config={AURORA_CLAIM:createHash('sha256').update(code).digest('hex')+'.'+expiration}
if(!list.some(x=>x.name==='AURORA_MASTER')){
 if(!process.argv.includes('--first'))throw Error('Chưa có khóa máy chủ. Chỉ dùng --first khi cài lần đầu.')
 config.AURORA_MASTER=randomBytes(32).toString('hex')
}
wrangler(['secret','bulk'],JSON.stringify(config))
const link=base.origin+'/office#claim='+code
writeFileSync(output,`<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>Kích hoạt Aurora AI</title><style>body{margin:0;background:#071421;color:#fff;font:17px/1.6 system-ui;padding:7vw}main{margin:9vh auto;max-width:490px;border:1px solid #325169;background:#102237;border-radius:25px;padding:26px}b{color:#89f6d6}a{display:block;text-align:center;background:#80f4d2;padding:15px;color:#092336;border-radius:14px;font-weight:700;text-decoration:none}small{color:#bbcfdb}</style></head><body><main><b>AURORA AI · QUẢN TRỊ</b><h1>Kích hoạt văn phòng</h1><p>Nút bên dưới cấp quyền quản lý cho trình duyệt này. Dùng một lần trước ${new Date(expiration).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} (giờ Việt Nam).</p><a href="${link}">Mở văn phòng riêng</a><p>Chọn Zalo Bot, nhập token của bot riêng và làm theo hướng dẫn. Sau khi ghép, nhắn /web cho bot để đăng nhập trên điện thoại.</p><small>Giữ riêng tệp này. Không gửi vào chat hoặc tải lên kho Git. Kích hoạt lại sẽ đăng xuất các thiết bị cũ.</small></main></body></html>`,{mode:0o600})
console.log('Đã tạo liên kết quản trị riêng dùng một lần. Không chia sẻ tệp này.')
