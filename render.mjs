// Local browser runner. Node built-ins for Chrome DevTools Protocol & streams.
import {build} from 'esbuild'
import {spawn,execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,writeFileSync,existsSync,rmSync,mkdirSync,openSync,writeSync,closeSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {once} from 'node:events'
process.chdir(dirname(fileURLToPath(import.meta.url)))
import {createHash} from 'node:crypto'
import {encode} from './print.mjs'
import {list} from './notes.mjs'
import {cuts,crossesCut} from './src/shutter.js'
const env=process.env,mode=process.argv[2]||'html',movie=mode==='film',proof=mode==='frame',studio=mode==='studio',probe=mode==='probe'
const width=Number(env.WIDTH||(movie?3840:1600))
const hash=data=>createHash('sha256').update(data).digest('hex')
const index=Number(process.argv[3])
if(!['html','frame','film','studio','probe'].includes(mode)||!Number.isInteger(width/32)||width<640||width>4096||
  proof&&(!Number.isInteger(index)||index<0||index>=7200||process.argv.length!==4)||!proof&&process.argv.length!==3){
  throw Error('Use node render.mjs frame ONE_INDEX, node render.mjs film, node render.mjs html, or node render.mjs studio')
}
const browser=env.CHROME||['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync)
const ff=env.FFMPEG||'ffmpeg'
const {outputFiles}=await build({entryPoints:[probe?'check/gpuMesh.mjs':studio?'src/studio.js':'src/director.js'],bundle:true,minify:true,write:false,target:'es2022'})
for(let p of ['build','check'])mkdirSync(p,{recursive:true})
const body=outputFiles[0].text.replaceAll('</script','<\\/script')
const page=studio?readFileSync('src/studio.html','utf8').replace('</body>',()=>'<script>'+body+'</script></body>'):'<!doctype html><meta charset="UTF-8"><title>Noroi / Iwai · Refrain</title><style>body{margin:0;background:#020414}canvas{position:fixed;width:min(100vw,177.77778vh);height:min(100vh,56.25vw);inset:0;margin:auto}</style><script>onerror=(m,u,l,c,e)=>window.problem=m+" "+e?.stack;</script><body><script>'+body+'</script>'
const file=probe?'build/MeshProbe.html':studio?'build/Cast.html':'build/Noroi.html'
writeFileSync(file,page+'<!--'+readFileSync('node_modules/three/LICENSE','utf8')+'-->')
if(mode==='html'||mode==='studio')process.exit()
const stamp=hash(readFileSync(file))
const target=env.TAKE||'master'
if(!/^[a-zA-Z0-9_-]{1,45}$/.test(target))throw Error('TAKE must be an alphanumeric label')
const dir=probe?'lab/qa':movie?'lab/'+target:'lab/studies/'+String(index).padStart(4,'0')
mkdirSync(dir,{recursive:true})
if(!browser)throw Error('Set CHROME path')
const profile=mkdtempSync(join(tmpdir(),'noroi-cel-'))
const chrome=spawn(browser,['--headless=new','--no-first-run','--no-default-browser-check','--disable-sync','--disable-background-networking','--disable-dev-shm-usage','--enable-webgl','--ignore-gpu-blocklist','--user-data-dir='+profile,'--remote-debugging-port=0','about:blank'],{stdio:'ignore'})
const wait=t=>new Promise(r=>setTimeout(r,t))
const active=join(profile,'DevToolsActivePort')
let ws,fd
async function stop(){
 if(fd!==undefined){closeSync(fd);fd=undefined}
 ws?.close()
 chrome.kill()
 await wait(380)
 try{rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}
}
process.once('SIGINT',async()=>{await stop();process.exit(130)})
try{
 for(let n=0;!existsSync(active)&&n<170;n++)await wait(80)
 const port=Number(readFileSync(active,'utf8').split('\n')[0])
 let tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
 let counter=0,requests=new Map()
 ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id)requests.get(m.id)?.(m)}
 await once(ws,'open')
 async function call(method,params={}){
  let id=++counter
  return new Promise((res,rej)=>{
   const expire=setTimeout(()=>rej(Error(method+' timed out')),360000)
   requests.set(id,m=>{clearTimeout(expire);requests.delete(id);if(m.error)rej(Error(JSON.stringify(m.error)));else res(m.result)})
   ws.send(JSON.stringify({id,method,params}))
  })
 }
 async function run(expression){
  let r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
  return r.result?.value
 }
 await call('Page.navigate',{url:pathToFileURL(resolve(file)).href+'?render'})
 for(let i=0;i<450;i++){
  const state=await run(probe?'window.problem||!!window.probe':'window.problem||!!window.film?.gate')
  if(state===true)break
  if(state)throw Error(String(state))
  await wait(60)
 }
 if(probe){
   const info=await run('window.probe()')
   console.log(info)
   writeFileSync(join(dir,'mesh-probe.json'),JSON.stringify({stamp,...info},null,2)+'\n')
   if(!(info?.count>350000&&info.peak<.003))throw Error('GPU and contact model differ')
 }else{
 await run('window.img=film.resize('+width+');1')
 const first=proof?index:Number(env.FIRST??0),last=proof?index+1:Number(env.LAST??7200)
 if(!Number.isInteger(first)||!Number.isInteger(last)||first<0||last<=first||last>7200)throw Error('Invalid index interval')
 console.log('Program',stamp,'indices ['+first+', '+last+')','width',width)
 const warm=Math.max(0,first-Math.min(240,Math.max(0,Number(env.WARM??(first>=5940&&first<6120?180:first>=3780&&first<3960?180:first>=5096&&first<5220?126:28)))))
 const cut=first>=5940&&first<6120?Math.max(5940,warm):Math.max(warm,Math.ceil(60*(cuts.filter(t=>t<=first/60).at(-1)||0)))
 await run('for(let f='+cut+';f<'+first+';f++)film.warmFrame(f);true')
 if(proof){
   let take=1
   while(existsSync(dir+'/v'+take+'.json'))take++
   const path=dir+'/v'+take
   const old=dir+'/v'+(take-1)
   if(take>1){
     const prev=JSON.parse(readFileSync(old+'.json'))
     if(prev.review.length!==10||prev.points.length!==10||!existsSync(old+'.md'))throw Error('Previous review incomplete')
     if(prev.stamp===stamp&&prev.width===width&&!env.CALIBRATE)throw Error('This frame was already reviewed. Change the code first.')
   }
   const result=await run('film.gate.step('+index+',{proof:true})')
   const before=Buffer.from(result.draft,'base64'),png=Buffer.from(result.image,'base64')
   if(png.readUInt32BE(16)!==width||png.readUInt32BE(20)!==width*9/16)throw Error('Bad proof')
   const receipt={...result.entry,width,stamp,before:hash(before),image:hash(png)}
   writeFileSync(path+'-base.jpg',before)
   writeFileSync(path+'.png',png)
   writeFileSync(path+'.md',list(receipt))
   writeFileSync(path+'.json',JSON.stringify(receipt,null,1))
   console.log(path,receipt.b,receipt.v,JSON.stringify(receipt.geom).slice(0,470))
   console.log('written:',receipt.points.length,'checks,',receipt.review.length,'residuals')
 }else{
   await encode({first,last,run,dir,width,stamp,ff})
 }
 }
}finally{await stop()}
