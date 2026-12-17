// Frame-resolved screening of the actual encoded video. Inter-frame checks
// are reset at editorial cuts. Review candidates are ranked, not silently
// deleted or labelled "bad animation" from a pixel-only measurement.
import {spawn,execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {strict as assert} from 'node:assert'
import {join,dirname} from 'node:path'
import {strictCadence} from './cadenceQA.mjs'
import {slot,titles} from '../src/geography.js'
import {readJournal} from './journalQA.mjs'

const dir=process.argv[2]||'lab/master',file=process.argv[3]||dir+'/Film.mp4'
const ff=process.env.FFMPEG||'ffmpeg'
const probe=process.env.FFPROBE||join(dirname(ff),'ffprobe')
const w=320,h=180,stride=w*h,tiles=144
const {entries,meta}=readJournal(dir)
const cadence=strictCadence(file,probe,entries.length)
if(meta.archive)strictCadence(dir+'/Proof.mp4',probe,entries.length)
const width=Number(execFileSync(probe,['-v','error','-select_streams','v','-show_entries','stream=width','-of','csv=p=0',file]))
assert(width>=w&&Number.isInteger(width))
const f=z=>+z.toFixed(3)
const out=[],scenes=titles.map((s,i)=>({id:i,title:s,frames:0,maxJump:[0,0],chatter:[0,0],maxLight:[0,0],maxClip:[0,0],maxTile:[0,0],maxMeanDrift:[0,0],maxRepeat:[0,0]}))
let previous,old,peak=[],allFreeze=0,repeat=0
const blocks=Array.from({length:3},()=>Buffer.allocUnsafe(stride))
const processFrame=curr=>{
 const e=entries[out.length]
 if(!e)throw Error('Too many decoded frames')
 let i=e.f,scene=scenes[e.s]
 if(scene.frames===0){old=previous=undefined;repeat=0}
 let sum=0,s2=0,gradient=0,delta=0,peakDelta=0,change=0,nBright=0,nBlack=0,sharp=0
 const d2=new Float64Array(tiles),mix=new Float64Array(tiles)
 for(let y=0,k=0;y<h;y++){
   const tile0=(y/20|0)*16
   for(let x=0;x<w;x++,k++){
     const a=curr[k],b=x?curr[k-1]:a,c=y?curr[k-w]:a
     sum+=a;s2+=a*a
     nBright+=a>=246?1:0;nBlack+=a<=5?1:0
     const d=Math.abs(a-b)+Math.abs(a-c)
     gradient+=d;sharp+=d>126?1:0
     if(!previous)continue
     const tick=a-previous[k],speed=Math.abs(tick),j=tile0+(x/20|0)
     delta+=speed;mix[j]+=speed;peakDelta=Math.max(peakDelta,speed)
     if(!old)continue
     const jerk=Math.abs(tick-(previous[k]-old[k]))
     change+=jerk;d2[j]+=jerk
   }
 }
 const mean=sum/stride,std=Math.sqrt(Math.max(0,s2/stride-mean*mean))
 const avg=delta/stride,acc=change/stride,local=Math.max(...d2),id=d2.indexOf(local),violent=mix.indexOf(Math.max(...mix))
 const drift=Math.abs(mean-e.v[0])
 const exposure=previous?Math.abs(mean-out.at(-1).mean):0
 if(previous&&curr.equals(previous))repeat++;else repeat=0
 let row={i,s:e.s,mean:f(mean),std:f(std),edge:f(gradient/stride),hard:f(sharp*100/stride),
   black:f(100*nBlack/stride),white:f(100*nBright/stride),mae:f(avg),d2:f(acc),bright:f(exposure),
   peak:peakDelta,drift:f(drift),x:(id%16)*240+120,y:(id/16|0)*240+120,pulse:f(local/400),
   rush:f(mix[violent]/400),repeat}
 allFreeze=Math.max(allFreeze,repeat)
 const store=(k,v)=>{if(v>scene[k][0])scene[k]=[f(v),i]}
 scene.frames++
 store('maxJump',avg);store('chatter',acc);store('maxLight',exposure);store('maxTile',row.pulse);
 store('maxClip',Math.max(row.white,row.black));store('maxRepeat',repeat);store('maxMeanDrift',drift)
 out.push(row)
 old=previous;previous=curr
}
const child=spawn(ff,['-v','error','-nostdin','-xerror','-i',file,'-an','-vf','scale='+w+':'+h+':flags=area','-fps_mode','passthrough','-pix_fmt','gray','-f','rawvideo','-'],{stdio:['ignore','pipe','inherit']})
const result=once(child,'close')
let n=0
for await(const buf of child.stdout){
 let off=0
 while(off<buf.length){
   const block=blocks[out.length%3],len=Math.min(stride-n,buf.length-off)
   buf.copy(block,n,off,off+len);n+=len;off+=len
   if(n===stride){processFrame(block);n=0}
 }
}
const [code]=await result
assert.equal(code,0);assert.equal(n,0);assert.equal(out.length,entries.length)
let flash=[],jitter=[],irregular=[]
for(const [j,x] of out.entries()){
   if(x.bright>34)flash.push([x.i,x.bright])
   if(x.drift>10)irregular.push([x.i,x.drift])
   const window=out.slice(Math.max(0,j-6),j+7).filter(q=>q.s===x.s&&q.i!==x.i)
   if(x.d2<3||window.length<5)continue
   const median=k=>window.map(q=>q[k]).sort((a,b)=>a-b)[window.length>>1]
   const cost=x.d2/(median('d2')+1.23)
   if(cost>2.51)jitter.push([x.i,f(cost),x.d2,x.pulse,x.x,x.y])
}
const order=(q,n=30)=>q.sort((a,b)=>b[1]-a[1]).slice(0,n)
const report={path:file,width,cadence,allFreeze,exactRepeats:out.filter(x=>x.repeat).map(x=>x.i),
   exposureEdges:flash,intraCutJumps:order(jitter,130),highDrift:order(irregular),
   sections:scenes.filter(s=>s.frames),records:out}
writeFileSync(dir+'/image-'+width+'.json',JSON.stringify(report)+'\n')
const lines=['# Decoded image checks','',
 'The encoder receives the corrected full-resolution canvas. This test decodes every packet in presentation order, looking at 320 × 180 area-sampled luminance. At cuts it resets both previous exposures. It checks frame length, repeated frames, broad changes and the strongest local second difference. No frame is invented or removed.','',
 'Frames: '+out.length+' · native width: '+width+' · ticks per frame: '+cadence.ticksPerFrame+' · maximum equal neighbours: '+allFreeze+'.',
 '', 'Columns are maximum adjacent mean absolute change and maximum second difference in 8-bit luminance. Values in parentheses are the 60 Hz frame index. Fast pans and authored flares also produce high values.','',
 '| Section | Frames | Change | Second difference | Global exposure |','|---|---:|---:|---:|---:|']
for(const s of report.sections)lines.push('| '+s.title+' | '+s.frames+' | '+[s.maxJump,s.chatter,s.maxLight].map(([q,i])=>q+' ('+i+')').join(' | ')+' |')
writeFileSync(dir+'/image-'+width+'.md',lines.join('\n')+'\n')
console.log(JSON.stringify({cadence,allFreeze,exactRepeats:report.exactRepeats.length,exposureEdges:flash.length,candidates:report.intraCutJumps.slice(0,18),highDrift:report.highDrift.slice(0,4)}))
assert(allFreeze<10,'Decode shows a long identical run')

