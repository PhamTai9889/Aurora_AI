import {copyFile,mkdir,readdir} from 'node:fs/promises'
const here=new URL('./',import.meta.url)
await mkdir(new URL('public/assets/',here),{recursive:true})
await mkdir(new URL('public/assets/space/',here),{recursive:true})
const space=(await readdir(new URL('../assets/space/',here))).filter(n=>/^[a-z_-]+\.webp$/.test(n)).map(n=>'assets/space/'+n)
for(const path of ['visit.html',...space,'assets/fonts.css','assets/space.js','assets/space.css','portal.html','index.html','aurora.html','manifest.webmanifest','sw.js','icon-192.png','icon-512.png','assets/site.js','assets/miu.js','assets/orbit.css','assets/miu.webp','assets/site.css',...['jet','build','heli','moon','launch','hq','room'].map(n=>'assets/'+n+'.webp')]){
 await copyFile(new URL('../'+path,here),new URL('public/'+path,here))
}
for(const k of ['jobs','live','city-link'])await copyFile(new URL(k+'.mjs',here),new URL('public/'+k+'.js',here))
await copyFile(new URL('ultimate.mjs',here),new URL('public/ultimate.mjs',here))
const client=new URL('node_modules/@simplewebauthn/browser/',here)
await copyFile(new URL('dist/bundle/index.umd.min.js',client),new URL('public/webauthn.js',here))
await copyFile(new URL('LICENSE.md',client),new URL('public/webauthn-license.txt',here))
