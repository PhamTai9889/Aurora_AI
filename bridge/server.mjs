import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve,extname} from 'node:path'
import {spawn} from 'node:child_process'
import {Bot} from './bot.mjs'
const base=fileURLToPath(new URL('../',import.meta.url))
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.css':'text/css'}
const allowed=/^\/(?:index\.html|aurora\.html|manifest\.webmanifest|icon-(?:192|512)\.png|sw\.js|assets\/[a-z0-9-]+\.(?:webp|js|css))$/
export function localServer(bot=new Bot()){
 const server=createServer(async (req,res)=>{
  const origin='http://127.0.0.1:'+server.address().port
  const reply=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
  if('http://'+req.headers.host!==origin)return reply(403,{error:'host'})
  if(req.url==='/api/zalo'){
   if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-aurora']!=='bot-1'||req.headers['content-type']!=='application/json')return reply(403,{error:'origin'})
   try{
    let buf=''
    for await(const chunk of req){buf+=chunk;if(buf.length>4000)return reply(413,{error:'size'})}
    const data=JSON.parse(buf)
    if(!data||typeof data.op!=='string'||typeof data.client!=='string'||!/^[\w-]{12,72}$/.test(data.client))throw Error('invalid')
    const result=await bot.action(data)
    return reply(200,{...result,configured:!!process.env.ZALO_BOT_TOKEN})
   }catch(e){return reply(400,{error:['format','api','webhook','token','busy','off'].includes(e.message)?e.message:'invalid'})}
  }
  if(!['GET','HEAD'].includes(req.method))return reply(405,{})
  const route=req.url.split('?')[0]||'/'
  const file=route==='/'?'/index.html':route
  if(!allowed.test(file))return reply(404,{})
  try{
   let bytes=await readFile(base+file.slice(1))
   if(file==='/aurora.html')bytes=Buffer.from(bytes.toString().replace('</head>','<meta name="aurora-local" content="active"></head>'))
   res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Length':bytes.length})
   res.end(req.method==='HEAD'?undefined:bytes)
  }catch{return reply(404,{})}
 })
 server.on('close',()=>bot.stop())
 return server
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const server=localServer()
 server.on('error',()=>{console.error('Không mở được cổng. Hãy kiểm tra xem Aurora đang chạy chưa.');process.exitCode=1})
 server.listen(Number(process.env.AURORA_PORT||4317),'127.0.0.1',()=>{
  const url='http://127.0.0.1:'+server.address().port+'/'
  console.log('Aurora AI · '+url+'   |   Ctrl+C để dừng')
  if(process.platform==='win32'&&process.argv.includes('--open'))spawn('explorer.exe',[url],{windowsHide:true})
 })
}
