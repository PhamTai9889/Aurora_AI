// Attachment bodies use individual storage keys, never the public assets binding.
export const maxBody=2016384
function verify(bytes,name){
 const sig=(...a)=>a.every((v,i)=>bytes[i]===v)
 const match=ext=>name.endsWith('.'+ext)
 if(sig(0x89,80,78,71,13,10,26,10)&&match('png'))return
 if(sig(0xff,0xd8,0xff)&&(match('jpg')||match('jpeg')))return
 if(sig(37,80,68,70,45)&&match('pdf'))return
 if(sig(82,73,70,70)&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'&&match('webp'))return
 throw Error('filetype')
}
export async function upload(req){
 const n=Number(req.headers.get('content-length'))
 if(!n||n>maxBody)throw Error('filesize')
 const form=await req.formData(),file=form.get('file')
 if(!file?.size||file.size>2000000)throw Error('filesize')
 const result=form.get('result'),url=form.get('url')
 if(typeof result!=='string'||!result.trim()||result.length>440)throw Error('text')
 const name=file.name.replace(/[^\p{L}\p{N} _.-]/gu,'_').slice(-110)
 const data=await file.arrayBuffer()
 verify(new Uint8Array(data),name.toLowerCase())
 return {action:{op:'submit',id:Number(form.get('id')),result,url},file:{name,id:crypto.randomUUID(),size:file.size},data}
}
export const attachments=s=>s.jobs.flatMap(j=>[j.file,...(j.versions||[]).map(v=>v.file)]).filter(Boolean)
export async function download(db,s,who,key){
 const file=attachments({jobs:s.jobs.filter(j=>who==='owner'||j.member===who)}).find(f=>f.id===key)
 const bytes=file&&await db.get('attachment:'+file.id)
 if(!bytes)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}})
 return new Response(bytes,{headers:{'Content-Type':'application/octet-stream','X-Content-Type-Options':'nosniff',
  'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(file.name),
  'Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'; sandbox"}})
}
