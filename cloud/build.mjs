import {copyFile,mkdir} from 'node:fs/promises'
const here=new URL('./',import.meta.url)
await mkdir(new URL('public/assets/',here),{recursive:true})
for(const path of ['index.html','aurora.html','manifest.webmanifest','sw.js','icon-192.png','icon-512.png','assets/site.js','assets/site.css',...['jet','build','heli','moon','launch','hq','room'].map(n=>'assets/'+n+'.webp')]){
 await copyFile(new URL('../'+path,here),new URL('public/'+path,here))
}
await copyFile(new URL('jobs.mjs',here),new URL('public/jobs.js',here))
