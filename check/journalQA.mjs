// Verify the exact bytes admitted by the one-frame gate, not just a count
// printed by a renderer. This also runs on review copies with a shorter span.
import {readFileSync,writeFileSync,statSync,openSync,closeSync,readSync} from 'node:fs'
import {join} from 'node:path'
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {reviewFrame} from '../print.mjs'
import {slot,titles} from '../src/geography.js'
import {defects} from '../src/assess.js'
import {exposureSamples as samples,crossesCut,exposureOpen as openFraction} from '../src/shutter.js'
import {fileURLToPath} from 'node:url'

export const digest=b=>createHash('sha256').update(b).digest('hex')
export function readJournal(dir){
 const meta=JSON.parse(readFileSync(join(dir,'take.json'),'utf8'))
 assert.equal(meta.next,meta.last,'partial print')
 assert.equal(meta.complete,true,'missing completion mark')
 const block=readFileSync(join(dir,'frames.jsonl'))
 assert.equal(block.byteLength,meta.journal)
 const entries=block.toString('utf8').trimEnd().split('\n').map(row=>JSON.parse(row))
 assert.equal(entries.length,meta.last-meta.first)
 return {entries,meta,journalSHA:digest(block)}
}
function stream(file){
 const id=openSync(file,'r')
 let offset=0,hash=createHash('sha256'),keys=0
 return {
   verify(row,i){
     let [p,n,key,signature]=row
     assert.equal(p,offset,'Packet boundary '+i)
     assert(n>4&&n<18000000,'Unreasonable packet length '+i)
     const bytes=Buffer.allocUnsafe(n)
     assert.equal(readSync(id,bytes,0,n,p),n,'Truncated '+file)
     if(digest(bytes)!==signature)throw Error('Hash mismatch '+i+' in '+file)
     assert.equal(bytes.readUInt16BE(0),0)
     hash.update(bytes);offset+=n;keys+=key
   },
   end(){
     closeSync(id)
     assert.equal(offset,statSync(file).size)
     return {bytes:offset,sha256:hash.digest('hex'),keys}
   }
 }
}

export function analyze(dir){
 const {entries,meta,journalSHA}=readJournal(dir)
 const accepted=stream(join(dir,'take.h264'))
 const proof=meta.archive?stream(join(dir,'proof.h264')):null
 const base={frames:0,counts:0,lower:0,equal:0,higher:0,protected:0,before:0,after:0}
 const groups=titles.map(name=>({name,...base,retries:0,selected:0,start:null,peak:null,contacts:0,end:null}))
 const risks=defects.map(d=>({name:d[0],...base}))
 const all={...base,subsamples:0,retries:0,selected:0,reads:0}
 const coverage={duet:0,noGap:0,maxWrist:0,grips:0,seated:0,maxAir:0,maxDepth:0,hound:0,planted:0,soleSlide:0}
 const motion={petals:0,giant:0,knuckles:[],apex:0,checks:0,boneError:0,soles:0,under:0,walkMin:0,inner:0,outer:0,sign:0,locked:0,crystals:0,feet:0,rail:0,clock:0,read:0,mask:0,grasp:0,cover:0,clamp:0,pressMax:0,joints:0,drapes:0,peakBend:0,rmsPeak:0,rally:0,fist:0,anchor:null,kneel:0,holds:0,slip:0,glass:[],shatter:[],returnFrames:0,parries:0,push:0,cues:[],blows:0,feints:0,gap:0}
 let paw,stills=[],movement=[],severity=[]
 for(const [index,e] of entries.entries()){
   let i=meta.first+index,t=i/60
   reviewFrame(e,i)
   assert.equal(e.s,slot(t))
   const count=samples(t)
   assert.equal(e.n,crossesCut(t,t+openFraction(t)/60)?1:count,'bad shutter frame '+i)
   for(const v of [e.b,e.v]){
     assert(v.slice(0,4).every(Number.isFinite)&&v[2]>=0&&v[3]<=255&&v[2]<=v[3])
     assert.match(v[4],/^[a-f0-9]{8}$/)
   }
   if(e.retry){
      assert.equal(e.retry.test.length,10)
      if(e.retry.cost&&e.retry.accept)assert(e.retry.cost[1]<e.retry.cost[0]&&Math.abs(e.retry.sensor[0]-e.retry.other[0])<.68)
      assert.equal(e.retry.residual.length,10)
      assert.equal(e.retry.edits.length,10)
      assert.equal(e.v[4],(e.retry.accept?e.retry.other:e.retry.sensor)[4])
   }
   const section=groups[e.s]
   all.frames++;section.frames++
   if(section.start==null)section.start=i
   section.end=i
   if(e.geom&&Object.keys(e.geom).length)section.contacts++
   all.subsamples+=e.n
   all.reads+=e.retry?3:2
   if(e.retry){section.retries++;all.retries++;if(e.retry.accept){all.selected++;section.selected++}}
   if(e.j?.[0]){
     assert(e.j[2]>=0&&Number.isFinite(e.j[2]))
     if(!section.peak||section.peak[0]<e.j[2])section.peak=[e.j[2],i,e.j[1]]
     movement.push([e.j[2],i,e.j[1]])
   }
   if(index&&entries[index-1].v[4]===e.v[4])stills.push(i)
   let penalty=0
   for(const a of e.points){
     const c=a[4]
     assert(defects[c])
     const before=a[6],after=a[8]
     for(const item of [all,section,risks[c]]){
       item.counts++
       if(c===15){item.protected++;continue}
       item.before+=before;item.after+=after
       if(before>after)item.lower++
       else if(before<after)item.higher++
       else item.equal++
     }
     if(c!==15)penalty+=after-before
   }
   severity.push([Math.round(penalty*100)/100,i])
   if(e.geom?.secondary){
     const [actors,links,panels,bend,rate]=e.geom.secondary
     assert(e.geom.secondary.every(Number.isFinite)&&actors>0&&links>0&&panels>=0&&bend>=0&&rate>=0,'Guide measurement '+i)
     motion.joints+=links;motion.drapes+=panels
     motion.peakBend=Math.max(motion.peakBend,bend);motion.rmsPeak=Math.max(motion.rmsPeak,rate)
   }
   if(e.geom?.cue){
     const [at,action,response,delay,distance]=e.geom.cue
     assert(Number.isFinite(distance)&&distance>=0&&Math.abs(t-at-delay)<1e-5,'Contact measurement '+i)
     if(delay>=0&&delay<=.014){
       motion.cues.push({i,at,action,response,distance})
       if(response==='slip')motion.feints++
       else{
         motion.blows++;motion.gap=Math.max(motion.gap,distance)
         assert(distance<.01,'Missed anchor '+i)
       }
     }
   }
   if(e.geom?.sign){
     const [u,lock,ears,...pads]=e.geom.sign
     assert(pads.length===3&&pads.every(Number.isFinite))
     motion.sign++
     if(lock){
       assert(u>=.999&&ears>84&&Math.max(...pads)<.15)
       motion.locked++
     }
   }
   if(e.geom?.ring&&t>31.131&&t<31.38){
     const [n,separation]=e.geom.ring
     assert(n===6&&separation>40)
     motion.crystals+=n
   }
   if(e.geom?.ledge){
     const [n,slip,p,h]=e.geom.ledge
     motion.feet+=n;motion.rail+=p
     assert(n===10&&slip<.01&&p===2&&h<.01)
   }
   if(e.geom?.timeCheck){
      motion.clock++
      if(t>18.846&&t<19.623){
        const [roll,person,camera]=e.geom.timeCheck
        assert(Number.isFinite(roll)&&person>.93&&camera>.83)
        motion.read++
      }
   }
   if(e.geom?.wrap){
     const [amt,rise,gap]=e.geom.wrap
     assert([amt,rise,gap].every(Number.isFinite))
     motion.mask++
     if(amt===1){motion.grasp++;assert(gap<.15)}
   }
   if(e.geom?.cover){
     const [amt,tipA,tipB]=e.geom.cover
     assert([amt,tipA,tipB].every(Number.isFinite))
     motion.cover++
     if(amt===1){
        motion.clamp++
        motion.pressMax=Math.max(motion.pressMax,Math.abs(tipA),Math.abs(tipB))
     }
   }
   if(e.geom?.rally){
     const [held,gap,x,z]=e.geom.rally
     assert([held,gap,x,z].every(Number.isFinite)&&gap>=.17)
     assert(i>=5220&&i<5400)
     motion.rally++
     if(held){
        motion.anchor??=[x,z]
        assert.deepEqual([x,z],motion.anchor)
        assert.equal(gap,.183)
        motion.fist++
     }
   }
   if(e.geom?.kneel){
     const [angle,pressure,drift,y]=e.geom.kneel
     assert([angle,pressure,drift,y].every(Number.isFinite))
     motion.kneel++
     if(pressure===1){
       motion.holds++
       motion.slip=Math.max(motion.slip,drift)
     }
   }
   if(e.geom?.duet){
     const [gap,nose,wrist]=e.geom.duet
     assert([gap,wrist].every(Number.isFinite)&&gap>=0&&wrist<.01)
     if(gap<=.001){assert(nose>.1);coverage.noGap++}
     coverage.maxWrist=Math.max(coverage.maxWrist,wrist)
     coverage.duet++
   }
   if(e.geom?.grips){
     coverage.grips++
     for(const [amount,palm,...pads] of e.geom.grips){
       assert.equal(pads.length,5)
       if(amount<1)continue
       coverage.seated+=pads.length
       coverage.maxAir=Math.max(coverage.maxAir,...pads)
       coverage.maxDepth=Math.max(coverage.maxDepth,...pads.map(q=>-q))
     }
   }
   if(e.geom?.rig){
     const {strain,loads,lock,near}=e.geom.rig
     assert(Number.isFinite(strain)&&strain<.1,'Limb length error '+strain+' mm at '+i)
     motion.boneError=Math.max(motion.boneError,strain)
     motion.checks++
     for(const [actor,k,y,h,x,z] of loads){
        assert(typeof actor==='string'&&(k===0||k===1)&&[x,h,y,z].every(Number.isFinite))
        motion.soles++
        motion.walkMin=Math.min(motion.walkMin,y)
        if(y< -1)motion.under++
     }
     if(near?.[3]< -10)motion.inner++
     if(lock?.[2]< -10)motion.outer++
   }
   if(e.geom?.glass){
     motion.glass.push(e.geom.glass)
     assert.equal(i,Math.ceil((38.118+.081*(e.geom.glass-1))*60))
   }
   if(e.geom?.shatter){
     const [hit,pieces]=e.geom.shatter
     assert(i>=2318&&i<2340&&pieces>=5)
     motion.returnFrames++
     if(hit){
       motion.shatter.push(hit)
       assert.equal(i,2318+[0,1,3,4,6,8][hit-1])
     }
   }
   if(e.geom?.intercept){
     const [held,gap,x]=e.geom.intercept
     assert(x>=-.1)
     if(held){motion.parries++;motion.push=Math.max(motion.push,gap);assert(gap<.1)}
   }
   if(e.geom?.giant){
     const [at,aim,f0,f1]=e.geom.giant
     assert(Math.abs(at-(i-5070)*1000/60)<.001&&Number.isFinite(aim)&&aim>=0)
     assert(f0>=-.001&&f1>=-.001&&Math.abs(f0-f1)<.002)
     motion.apex=Math.max(motion.apex,f0,f1)
     motion.giant++
     if(at>=0&&at<=17.7){
       assert(aim<=.001)
       motion.knuckles.push(i)
     }
   }
   if(e.geom?.petals){
     const [release,current]=e.geom.petals
     assert(release>=motion.petals&&release<=3912&&release>=current&&current>=0)
     motion.petals=release
   }
   if(e.geom?.paws){
     coverage.hound++
     for(let [k,[stance,x,y,z]] of e.geom.paws.entries()){
       if(!stance)continue
       coverage.planted++
       if(paw&&paw[k][0]){
         const [,X,Y,Z]=paw[k]
         coverage.soleSlide=Math.max(coverage.soleSlide,Math.hypot(x-X,y-Y,z-Z))
       }
     }
     paw=e.geom.paws
   }else paw=undefined
   accepted.verify(e.packet,i);if(proof)proof.verify(e.proof,i)
   if(index===0||e.s!==entries[index-1].s)assert(e.packet[2],'Cut not independently decodable: '+i)
 }
 function avg(group){
   const denom=group.counts-group.protected
   assert.equal(denom,group.lower+group.equal+group.higher)
   group.before=+(group.before/Math.max(1,denom)).toFixed(3)
   group.after=+(group.after/Math.max(1,denom)).toFixed(3)
   group.meanChange=+(group.after-group.before).toFixed(3)
   if(group.frames===0)delete group.frames
 }
 ;[all,...risks,...groups].forEach(avg)
 const master=accepted.end()
 assert.equal(master.bytes,meta.wrote)
 assert.equal(master.keys,meta.keys)
 const thumbnails=proof?.end()
 if(thumbnails)assert.equal(thumbnails.bytes,meta.reference)
 if(meta.first===0&&meta.last===7200){
   assert(groups.every(s=>s.frames>0),'Unreviewed passage')
   if(motion.joints>0){
     assert.equal(motion.blows,14)
     assert.equal(motion.giant,360)
     assert.equal(motion.petals,3912)
     assert.deepEqual(motion.knuckles,[5070,5071])
     assert.equal(motion.parries,3)
     assert.deepEqual(motion.glass,[1,2,3,4,5,6])
     assert.deepEqual(motion.shatter,[1,2,3,4,5,6])
     assert.equal(motion.returnFrames,22)
     assert.equal(motion.mask,180)
     assert.equal(motion.sign,180)
     assert.equal(motion.locked,30)
     assert.equal(motion.crystals,90)
     assert(motion.grasp>=115)
     assert(motion.clamp>=58&&motion.pressMax<.25)
     assert.equal(motion.feints,2)
     assert.equal(new Set(motion.cues.map(c=>c.at)).size,16)
     assert.equal(motion.rally,180)
     assert.equal(motion.fist,35)
     assert(motion.holds>250&&motion.kneel>=360)
     assert(motion.slip<.01,'Knee contact slipped')
   }
   if(motion.feet){assert.equal(motion.feet,1800);assert.equal(motion.rail,360)}
   if(motion.clock){assert.equal(motion.clock,180);assert.equal(motion.read,47)}
   assert.equal(coverage.duet,180)
   assert(coverage.noGap>40)
   assert(coverage.hound>300&&coverage.grips>=200&&coverage.seated>5000)
 }
 const head=a=>a.sort((x,y)=>y[0]-x[0]).slice(0,35)
 const report={meta,master,thumbnails,journalSHA,all,coverage,motion,stills,largestChanges:head(movement),mostAdverse:head(severity),groups,risks}
 writeFileSync(join(dir,'review.json'),JSON.stringify(report,null,2)+'\n')
 let md='# The exposure ledger\n\n'
 md+='Individual first exposures: '+all.frames+'. Selected checks: '+all.counts+'. Corrected shutter evaluations: '+all.subsamples+'. Total sensor reads: '+all.reads+'. Additional optical prints: '+all.retries+' ('+all.selected+' chosen).\n\n'
 md+='These are measurements of photographic cues, not scores for storytelling or character likeness. For each group, comparisons are made at the original ten sites; protection of full fades/flashes is counted separately. Risk uses a 0–100 scale, lower is better. The accepted frame may have a higher individual score if the surrounding image benefits. All original and remaining sites are in the per-frame files.\n\n'
 md+='| Passage | Indices | Lower | Equal | Higher | Protected | Mean before | Mean after |\n|---|---:|---:|---:|---:|---:|---:|---:|\n'
 for(const s of groups)if(s.frames)md+='| '+s.name+' | '+s.start+'–'+s.end+' | '+[s.lower,s.equal,s.higher,s.protected,s.before,s.after].join(' | ')+' |\n'
 md+='\n| Cue | Inspected | Improved | Unchanged | Higher | Before | After |\n|---|---:|---:|---:|---:|---:|---:|\n'
 for(const s of risks)md+='| '+s.name+' | '+[s.counts,s.lower,s.equal,s.higher,s.before,s.after].join(' | ')+' |\n'
 if(motion.joints){
   md+='\n### 3D motion witnesses\n\n'+(motion.rally?('Fist on asphalt: '+motion.fist+' seated, '+motion.rally+' checked. Floor stand-off during support: 0.183 mm.\n\n'):'')+motion.joints+' dynamic hair-link observations and '+motion.drapes+' complete cloth-panel checks. Peak angular deviation '+motion.peakBend+'°. Planted knee: '+motion.holds+' frames, maximum slip '+motion.slip+' mm.\n\n'
   if(motion.checks)md+=motion.checks+' exposures with an articulated figure checked for limb stretch (peak '+motion.boneError+' mm). '+motion.soles+' outsole samples entered the camera frustum. Lowest relative to the nominal street datum: '+motion.walkMin+' mm. Distance-to-axis probes are inspection flags, not exact surface clearances.\n\n'
   md+='The distance below is from the modeled knuckle or toe to the moving contact marker, not a claim that all skin and fabric meshes are collision-free. Feints use an air marker.\n\n| First available frame | Beat (s) | Action | Reply | Distance (mm) |\n|---:|---:|---|---|---:|\n'
   for(const {i,at,action,response,distance} of motion.cues)md+='| '+[i,at,action,response,distance].join(' | ')+' |\n'
 }
 md+='\nProof record SHA-256: '+journalSHA+'\n\nAnnex-B stream SHA-256: '+master.sha256+'\n'
 writeFileSync(join(dir,'ledger.md'),md)
 return report
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {all,coverage,mostAdverse,stills}=analyze(process.argv[2]||'lab/master')
 console.log({all,coverage,mostAdverse:mostAdverse.slice(0,5),stills:stills.length})
}
