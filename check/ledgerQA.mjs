import {spawn} from 'node:child_process'
import {readFileSync,writeFileSync,mkdtempSync,existsSync,rmSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const browser=process.env.CHROME||['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync)
const path=resolve(process.argv[2]||'build','Frame-Ledger.html')
if(!browser||!existsSync(path))throw Error('Missing browser or ledger: '+path)
const profile=mkdtempSync(join(tmpdir(),'ledger-qa-'))
const file=join(profile,'DevToolsActivePort')
const chrome=spawn(browser,['--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking','--mute-audio','--disable-sync','--user-data-dir='+profile,'--remote-debugging-port=0','about:blank'],{stdio:'ignore'})
let ws
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const frame=process.env.FRAME||'6666'
try{
 for(let i=0;i<200&&!existsSync(file);i++)await wait(100)
 const port=readFileSync(file,'utf8').split('\n')[0]
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
 await once(ws,'open')
 const requests=new Map()
 let ix=0
 ws.onmessage=e=>{const msg=JSON.parse(e.data);if(msg.id)requests.get(msg.id)?.(msg)}
 function cdp(method,params={}){
  const id=++ix
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error(method+' timeout')),25000)
    requests.set(id,msg=>{
      clearTimeout(timeout);requests.delete(id)
      if(msg.error)reject(Error(JSON.stringify(msg.error)));else resolve(msg.result)
    })
    ws.send(JSON.stringify({id,method,params}))
  })
 }
 async function call(expression){
   const v=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
   if(v.exceptionDetails)throw Error(v.exceptionDetails.exception?.description||v.exceptionDetails.text)
   return v.result?.value
 }
 await cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
 await cdp('Page.navigate',{url:pathToFileURL(path).href+'#'+frame})
 for(let i=0;i<130;i++){
   if(await call('!!window.ready&&document.querySelector("#film").readyState>=2&&!document.querySelector("#film").seeking'))break
   await wait(105)
 }
 const info=await call('({ready:window.ready,rows:document.querySelectorAll("#sites button").length,status:document.querySelector("#status").textContent,hidden:document.querySelector("#status").hidden,index:+document.querySelector("#frame").value,first:+document.querySelector("#frame").min,last:+document.querySelector("#frame").max,movie:document.querySelector("#film").videoWidth,duration:document.querySelector("#film").duration})')
 console.log(info)
 assert.equal(info.ready,true);assert.equal(info.hidden,true);assert.equal(info.rows,10)
 assert(Math.abs(info.duration-(info.last-info.first+1)/60)<.002)
 await call('document.querySelector("#sites button:nth-child(3)").click()')
 if(process.env.QA_IMAGE){
   const shot=await cdp('Page.captureScreenshot',{format:'jpeg',quality:91})
   writeFileSync(process.env.QA_IMAGE,Buffer.from(shot.data,'base64'))
 }
 const inspect=await call(`(async()=>{
  const get=i=>document.querySelector('#'+i),wait=()=>new Promise(r=>setTimeout(r,53))
  const mark=document.querySelector('.site.active .no').textContent
  const width=document.body.scrollWidth
  const reading=get('where').textContent
  get('remaining').click()
  const type=get('remaining').className
  get('original').click()
  get('before').click()
  for(let i=0;i<100&&(get('proof').seeking||get('proof').readyState<2);i++)await wait()
  const proof=get('proof').videoWidth,proofTime=get('proof').currentTime
  get('after').click()
  if(!get('next').disabled)get('next').click()
  for(let i=0;i<100&&get('film').seeking;i++)await wait()
  const second=+get('frame').value,media=get('film').currentTime
  get('marks').click();get('marks').click()
  const rail=get('track')
  const tests=[]
  for(const i of [rail.min,rail.max,Math.trunc((+rail.min + +rail.max)/2)]){
   rail.value=i
   rail.dispatchEvent(new Event('input'))
   for(let n=0;n<99&&get('film').seeking;n++)await wait()
   tests.push([+i,+get('frame').value,get('film').currentTime,document.querySelectorAll('.site').length])
  }
  return {mark,type,reading,width,proof,proofTime,second,media,tests}
 })()`)
 console.log(inspect)
 assert.equal(inspect.mark,'03');assert.equal(inspect.type,'active')
 assert.equal(inspect.proof,640);assert(inspect.width<=1440)
 assert.equal(inspect.second,Math.min(info.last,info.index+1))
 assert.equal(Math.floor(inspect.proofTime*60),info.index-info.first)
 for(const [a,b,t,n] of inspect.tests){assert.equal(a,b);assert.equal(n,10);assert.equal(Math.floor(t*60),a-info.first)}
 await cdp('Emulation.setDeviceMetricsOverride',{width:375,height:844,mobile:true,deviceScaleFactor:1})
 assert((await call('document.documentElement.scrollWidth'))<=375,'Mobile ledger overflow')
 console.log('Ledger control, file, seek and layout checks passed.')
}finally{
 ws?.close();chrome.kill();await wait(355)
 try{rmSync(profile,{force:true,recursive:true,maxRetries:4})}catch{}
}
