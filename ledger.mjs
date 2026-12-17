import {mkdirSync,readFileSync,writeFileSync,copyFileSync,existsSync,renameSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {dirname,join,resolve} from 'node:path'
import {list} from './notes.mjs'
import {titles} from './src/geography.js'
import {defects} from './src/assess.js'
import {readJournal,analyze} from './check/journalQA.mjs'
const dir=process.argv[2]||'lab/master',portion=process.argv[3]||'build'
const expose=process.env.MOVIE||'Noroi.mp4',low='Proof.mp4'
if(!/^[A-Za-z0-9_. -]+$/.test(expose))throw Error('MOVIE is the adjacent filename, not a path')
const read=f=>readFileSync(f,'utf8')
const {entries,meta,journalSHA}=readJournal(dir)
const {first,last,width}=meta
if(!meta.archive)throw Error('Audit book requires the 640 × 360 metering stream')
mkdirSync(portion,{recursive:true})
if(resolve(dir)!==resolve(portion))copyFileSync(join(dir,low),join(portion,low))
if(!existsSync(join(portion,expose)))throw Error('Missing movie: '+expose)
const frames=entries.map(({packet,proof,...e})=>e)
const data={titles,defects,frames,first,last,width,movie:expose,base:low,journalSHA}
const b64=gzipSync(JSON.stringify(data),{level:8}).toString('base64')
const html=read('book.html').replace('@@STYLE@@',()=>read('book.css')).replace('@@SCRIPT@@',()=>read('book.js')).replace('@@DATA@@',()=>b64)
writeFileSync(join(portion,'Frame-Ledger.html'),html)
console.log('Ledger',last-first,'records ·',html.length,'bytes')
if(process.env.HTML_ONLY)process.exit()
analyze(dir)
const reports=join(dir,'Audit'),chapters=join(reports,'Readings')
mkdirSync(chapters,{recursive:true})
copyFileSync(join(dir,'ledger.md'),join(reports,'Summary.md'))
for(const s of ['review.json','frames.jsonl','take.json','impulse.json','impulse.md','image-'+width+'.json','image-'+width+'.md']){
 if(existsSync(join(dir,s)))copyFileSync(join(dir,s),join(reports,s))
}
for(const s of readdirSync('report').sort()){
 if(/^[a-zA-Z0-9_-]+\.md$/.test(s))copyFileSync(join('report',s),join(reports,s))
}
for(let t=0;t<entries.length;t+=60){
 const group=entries.slice(t,t+60)
 const file=String(group[0].f).padStart(4,'0')+'-'+String(group.at(-1).f).padStart(4,'0')+'.md'
 writeFileSync(join(chapters,file),group.map(list).join('\n---\n\n'))
}
const name=resolve(portion,'Frame-Audit.zip')
const temp=resolve(portion,'Frame-Audit-'+process.pid+'.zip')
execFileSync('zip',['-9qr',temp,'Audit'],{cwd:dir,stdio:'inherit'})
renameSync(temp,name)
console.log(name)

