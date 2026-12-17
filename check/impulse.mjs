// Local temporal audit of three *decoded* frames. A still-camera comparison
// falsely flags every pan. For each third exposure locate patches not explained
// by either neighbour; then search for their motion along an approximately
// straight track. An impact, moving sparkle, occlusion or edit can also score
// highly. This produces a short list to inspect, NOT a pass/fail art verdict.
import {strict as assert} from 'node:assert'
import {spawn} from 'node:child_process'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {once} from 'node:events'
import {readJournal} from './journalQA.mjs'
import {titles} from '../src/geography.js'

const dir=process.argv[2]||'lab/master',file=process.argv[3]||join(dir,'Film.mp4')
const ff=process.env.FFMPEG||'ffmpeg'
const {entries,meta}=readJournal(dir)
const w=480,h=270,N=w*h,W=w/6,H=h/6,fields=W*H
const blocks=Array.from({length:3},()=>Buffer.allocUnsafe(N))
const a=new Uint32Array(fields),b=new Uint32Array(fields),d=new Uint32Array(fields),m=new Uint32Array(fields),rank=new Float32Array(fields)
const l=new Int32Array(w)
for(let i=0;i<w;i++)l[i]=Math.floor(i/6)
const {abs,min,max,round}=Math,f=v=>round(v*100)/100
const rows=[]
function residual(first,mid,last,x,y){
 // Symmetric change of viewpoint in pixels, then free the two sides
 // to see whether a small region is accelerating relative to its set.
 const xMax=min(32,x-9,w-10-x),yMax=min(32,y-9,h-10-y)
 const sample=(dx,dy,stride,out)=>{
    const pos=y*w+x,dir=dy*w+dx
    let low=0,high=0
    for(let v=-8;v<=8;v+=stride){
      for(let u=pos+v*w-8,uMax=u+16;u<=uMax;u+=stride){
        const t=mid[u]
        low+=min(122,abs(t-first[u-dir]));high+=min(122,abs(t-last[u+dir]))
      }
    }
    const test=out[0],prev=out[1],next=out[2]
    const dist=dx*dx+dy*dy,weight=stride===1?.021:.001
    if(low+high+dist*weight<test.cost){test.cost=low+high+dist*weight;test.error=low+high;test.x=dx;test.y=dy}
    if(low+dist*weight<prev.cost){prev.cost=low+dist*weight;prev.error=low;prev.x=dx;prev.y=dy}
    if(high+dist*weight<next.cost){next.cost=high+dist*weight;next.error=high;next.x=dx;next.y=dy}
 }
 const init=()=>[{cost:Infinity},{cost:Infinity},{cost:Infinity}]
 let pass=init()
 sample(0,0,4,pass)
 for(let i=-28;i<=28;i+=4)for(let j=-28;j<=28;j+=4){
    if(abs(i)>xMax||abs(j)>yMax)continue
    sample(i,j,4,pass)
 }
 for(const stride of [2,1]){
   const fine=init()
   sample(0,0,stride,fine)
   for(const p of pass)for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
     let u=p.x+i*stride,v=p.y+j*stride
     if(abs(u)>xMax||abs(v)>yMax)continue
     sample(u,v,stride,fine)
   }
   pass=fine
 }
 const [t,a,b]=pass
 const err=f(t.error/578),unlocked=f((a.error+b.error)/578),turn=f(Math.hypot(a.x-b.x,a.y-b.y))
 return {err,unlocked,turnPx:turn,from:[a.x,a.y],to:[b.x,b.y]}
}
function examine(first,mid,last,e){
 a.fill(0);b.fill(0);d.fill(0);m.fill(0);rank.fill(0)
 let sum=0,flash=0
 for(let y=2;y<h-2;y++){
    const line=y*w,j=(y/6|0)*W
    for(let x=2;x<w-2;x++){
      const k=line+x,z=j+l[x]
      const q=mid[k],old=first[k],now=last[k],ds=q-old,dt=q-now
      d[z]+=abs(old-now)
      m[z]+=abs(ds)+abs(dt)
      sum+=ds+dt
      // A single bright or dark excursion. Reject an edge which also
      // exists in the 5x5 footprint of the last OR next exposure.
      if(ds*dt<=121||abs(ds)<11||abs(dt)<11)continue
      let diff=min(abs(ds),abs(dt))
      const sign=ds>0?1:-1
      for(let i=-2;i<=2&&diff>9;i++){
         let t=k+i*w-2
         for(let h=0;h<5;h++,t++){
            const pass=sign>0?q-max(first[t],last[t]):min(first[t],last[t])-q
            if(pass<diff)diff=pass
            if(diff<=9)break
         }
      }
      if(diff>9){
         if(sign>0)a[z]+=diff-9
         else b[z]+=diff-9
         flash+=diff-9
      }
    }
 }
 const jump=abs(sum/(N*2)),global=flash/N
 const window=(set,i)=>set[i-1-W]+set[i-W]+set[i+1-W]+set[i-1]+set[i]+set[i+1]+set[i-1+W]+set[i+W]+set[i+1+W]
 for(let v=1;v<H-1;v++)for(let u=1;u<W-1;u++){
   const k=v*W+u
   rank[k]=(window(a,k)+window(b,k))/324
 }
 let best={score:0,x:1920,y:1080},probe=0
 for(let i=0;i<3;i++){
   let level=0,k=0
   for(let j=W;j<fields-W;j++)if(rank[j]>level){level=rank[j];k=j}
   if(level<.012)break
   if(!i)probe=f(level)
   const u=k%W,v=k/W|0,x=u*6+3,y=v*6+3
   const r=residual(first,mid,last,x,y),tail=window(d,k)/324,energy=window(m,k)/648
   const steady=1-min(.82,tail/max(1,energy)*.41)
   // Keep both the energetic event and the exceptional turn. Reduce
   // fast constant translation where the symmetric fit explains it.
   const ratio=min(1,r.err/max(2,energy)),impact=min(1,r.turnPx/7)*min(1,max(0,r.err-r.unlocked)/11)
   const score=f(level*(.192+.808*ratio)*(.668+.287*impact)*(.623+.423*steady))
   if(score>best.score)best={score,x:x*8,y:y*8,amplitude:f(level),polarity:window(a,k)>window(b,k)?'light':'dark',tail:f(tail),energy:f(energy),...r}
   for(let y=max(v-3,0);y<min(H,v+4);y++)for(let x=max(0,u-3);x<min(W,u+4);x++)rank[x+y*W]=0
 }
 rows.push({f:e.f,s:e.s,probe,jump:f(jump),global:f(global),...best})
}
const child=spawn(ff,['-v','error','-nostdin','-xerror','-i',file,'-an','-vf','scale='+w+':'+h+':flags=area','-fps_mode','passthrough','-pix_fmt','gray','-f','rawvideo','-'],{stdio:['ignore','pipe','inherit']})
const close=once(child,'close')
let n=0,k=0
for await (const input of child.stdout){
 let offset=0
 while(offset<input.length){
    const block=blocks[k%3],len=min(N-n,input.length-offset)
    input.copy(block,n,offset,offset+len);n+=len;offset+=len
    if(n===N){
       assert(entries[k])
       if(k>=2&&entries[k-2].s===entries[k].s)examine(blocks[(k+1)%3],blocks[(k+2)%3],block,entries[k-1])
       k++;n=0
    }
 }
}
const [code]=await close
assert.equal(code,0)
assert.equal(n,0)
assert.equal(k,entries.length)
const sorted=rows.slice().sort((a,b)=>b.score-a.score),loud=sorted.filter(e=>e.jump>3||e.global>1)
const quiet=sorted.filter(e=>e.jump<=3&&e.global<=1)
const sections=titles.map((title,s)=>{
  const section=sorted.filter(e=>e.s===s)
  return {s,title,frames:section.length,peak:section[0],local:quiet.find(e=>e.s===s)}
}).filter(s=>s.frames)
const out={width:meta.width,screen:[w,h],full:[3840,2160],first:meta.first,frames:k,checked:rows.length,sections,
  abrupt:quiet.slice(0,120),events:loud.slice(0,30),rows}
writeFileSync(join(dir,'impulse.json'),JSON.stringify(out)+'\n')
const lines=['# Three-frame temporal audit','','Decoded '+k+' frames and tested '+rows.length+' valid centres. The two endpoints at each edit are excluded. Coordinates are 3840 × 2160 and refer to the middle exposure. The read was made at 480 × 270, and patches cover 17 × 17 samples. These are ranked witnesses, not labels of defects. Restraint of global flashes only affects the local column.','',
'Score combines one-frame excursions outside a 5 × 5 envelope in both adjacent pictures with the residual from a local constant-motion fit. The fit also tries independent motion on each side to help find sharp turns. Genuine impacts and reflections will still rank; this does not filter or interpolate the movie.','',
'|Section|Centres|Index (largest)|Position|Largest local index|Position|','|---|---:|---:|---|---:|---|']
for(const {title,frames,peak:p,local:q} of sections)lines.push('| '+title+' | '+frames+' | '+p.f+' | '+p.x+', '+p.y+' | '+(q?q.f:'–')+' | '+(q?q.x+', '+q.y:'–')+' |')
writeFileSync(join(dir,'impulse.md'),lines.join('\n')+'\n')
console.log('Frames',k,'three-frame centres',rows.length)
console.log(quiet.slice(0,14).map(q=>[q.f,q.score,q.x,q.y,q.probe,q.turnPx].join(' ')).join('\n'))

