// Run the CPU rig suite without the film, a browser, or a graphics driver.
// Each worker exits before the next allocates its geometry.
import {execFileSync} from 'node:child_process'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readdirSync, mkdirSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

process.chdir(dirname(fileURLToPath(import.meta.url))+'/..')
const media=new Set(['ledgerQA.mjs','journalQA.mjs','imageQA.mjs','cadenceQA.mjs'])
const params={guardProbe:['--strict'],weight:['--shutter'],mudra:['--camera'],houndsign:['--dense'],pleat:['--dense']}
const js=readdirSync('check').filter(f=>f.endsWith('QA.mjs')&&!media.has(f)).sort()
const rows=[],failed=[]
mkdirSync('lab/qa',{recursive:true})
for(const f of ['test.mjs','check/guardProbe.mjs',...js.map(f=>'check/'+f)]){
 const id=f.split('/').pop().replace(/(QA)?\.mjs$/,'')
 const args=[f,...(params[id]||[])]
 const when=performance.now()
 let ok=false,out
 try{
   out=execFileSync(process.execPath,args,{maxBuffer:8<<20,encoding:'utf8',stdio:['ignore','pipe','pipe']})
   ok=true
 }catch(e){
   out=String(e.stdout||'')+'\n'+String(e.stderr||e)
   failed.push(f)
 }
 const path='lab/qa/'+id+'.log'
 writeFileSync(path,out)
 const seconds=((performance.now()-when)/1000).toFixed(2)
 rows.push({command:'node '+args.join(' '),ok,log:path,sha256:createHash('sha256').update(out).digest('hex')})
 console.log(ok?'PASS':'FAIL',seconds+'s',...args)
 if(!ok)console.error(out.slice(-1600))
}
writeFileSync('lab/qa/suite.json',JSON.stringify(rows,null,2)+'\n')
if(failed.length)throw Error('Failed tests: '+failed.join(', '))
console.log(rows.length+' suites passed; logs in lab/qa')

