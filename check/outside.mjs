// Geometry-only, safe to distribute. Segment order does not affect
// camera pose, fingers, or the upper-arm folding fields.
import {exterior} from './exterior.mjs'
import {spawn} from 'node:child_process'
import {mkdirSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createInterface} from 'node:readline'
import {strict as assert} from 'node:assert'
import {availableParallelism} from 'node:os'

const [mode,first,last]=process.argv.slice(2)
if(mode==='range'){
 const r=exterior(+first,+last,1,o=>{
   if(o.visible)console.log(JSON.stringify(o))
 },true)
 console.log(JSON.stringify(r))
}else{
 const dir='lab/qa'
 mkdirSync(dir,{recursive:true})
 const log=dir+'/outside.jsonl',name=dir+'/outside.json'
 writeFileSync(log,'')
 const queue=[0,540,900,1260,1620,1980,2340,2520,2700,3060,3420,3780,4140,4500,4860,5220,5400,5550,5667,5850,6120,6270,6390,6570]
 const totals={frames:0,poses:0,tests:0,exact:0,touches:0,live:0}
 const detail=[]
 async function worker(){
    while(queue.length>1){
      const start=queue.shift(),end=queue[0]
      const p=spawn(process.execPath,[fileURLToPath(import.meta.url),'range',start,end],{stdio:['ignore','pipe','inherit']})
      const done=new Promise((resolve,reject)=>{p.on('error',reject);p.on('close',resolve)})
      let result
      for await(const line of createInterface({input:p.stdout})){
         const r=JSON.parse(line)
         if(r.frames)result=r
         else appendFileSync(log,line+'\n')
      }
      const code=await done
      if(code||!result)throw Error('Process at '+start+' ended '+code)
      console.log(start,end-1,result.tests+' pairs',result.live+' crossings')
      for(const k in totals)totals[k]+=result[k]
      detail.push({start,end,...result})
    }
 }
 await Promise.all(Array.from({length:Math.min(3,availableParallelism())},worker))
 detail.sort((a,b)=>a.start-b.start)
 const events=readFileSync(log,'utf8').split('\n').filter(Boolean).map(x=>JSON.parse(x)).sort((a,b)=>a.i-b.i)
 writeFileSync(name,JSON.stringify({totals,detail,events},null,2)+'\n')
 console.log(totals,name)
 assert.equal(totals.live,events.length)
 assert(totals.frames>20000&&totals.poses>20000&&totals.tests>260000)
 assert.equal(totals.live,0,'Check projected crossing coordinates in '+name)
}
