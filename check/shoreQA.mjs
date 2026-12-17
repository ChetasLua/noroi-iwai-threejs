import assert from 'node:assert/strict'
import {T,vec,point} from '../src/math.js'
import {atHand,flight,release,freeTime,initial} from '../src/released.js'
import {survey} from '../src/load.js'
import {samples,openFraction,crossesCut} from '../src/shutter.js'
import {evaluate} from './stage.mjs'
import {probe,lensTree,cheekTree} from './spectacleProbe.mjs'
import {coatSheet} from './coatsheet.mjs'

const prev={},feet=[],u=vec(),movement={},margin=[1e4,1e4,1e4,1e4]
const n0=evaluate(59.25).cast[0],sheet=coatSheet(n0),F=flight(n0.glasses)
let ground=0,drift=0,reach=0,penetration=0,ankle=0,dropCount=0,witness=0
let sealA=0,sealB=0,pads=0,maxA=0,maxB=0,lowest=1e4,free=1e4,cheek=1e4,seal=0,gap=0,peakWrist=0,wristAt=0,count=0,handExit=1e3
for(let i=3555;i<3960;i++){
 const t=i/60,open=openFraction(t)/60,n=crossesCut(t,t+open)?1:samples(t)
 for(let j=0;j<n;j++){
   const time=t+(n===1?0:j*open/(n-1))
   const {cast:[a],cam,loc}=evaluate(time),gl=a.glasses
   const r=survey(a,cam)
   count++;reach=Math.max(reach,r.err)
   const watch=a.guides[1],w=watch.palm.node
   for(let [index,k] of r.limbs.entries()){
     ground=Math.max(ground,Math.abs(k.gap))
     feet[index]??=k.shoe.clone()
     drift=Math.max(drift,feet[index].distanceTo(k.shoe))
     const {arm,fore,palm}=a.guides[index]
     const wr=vec(0,1,0).applyQuaternion(palm.node.quaternion)
        .angleTo(palm.node.position.clone().sub(fore.position))*180/Math.PI
     if(wr>peakWrist){peakWrist=wr;wristAt=time}
     if(j===0)for(const [key,bone] of Object.entries({arm,fore,palm:palm.node})){
        const id=key+index
        if(prev[id]){
          const turn=prev[id].angleTo(bone.quaternion)*180/Math.PI
          if((movement[id]?.turn??0)<turn)movement[id]={turn,i}
        }
        prev[id]=bone.quaternion.clone()
     }
   }
   if(time<59.65){
     const p=a.guides[0].palm,xyz=p.mesh.geometry.attributes.position
     sheet.world()
     for(let k=0;k<xyz.count;k++){
       handExit=Math.min(handExit,sheet.gap(u.fromBufferAttribute(xyz,k).applyMatrix4(p.mesh.matrixWorld)))
     }
   }
   if(time<release&&time>61.12){
     const o=atHand(time),err=point(gl,0,1,72).distanceTo(o.p)
     gap=Math.max(gap,err)
     const origin=gl.worldToLocal(w.getWorldPosition(vec()))
     if(time<61.778){
        const check=vec(43,.337,90.631)
        const v=watch.palm.pad(0,87,0).lerp(watch.palm.pad(0,87,12),.5)
        const z=watch.palm.pad(4,87,0).lerp(watch.palm.pad(4,87,12),.5)
        const h=gl.worldToLocal(w.localToWorld(v.lerp(z,.5)))
        if(time>61.139){seal=Math.max(seal,h.distanceTo(check));pads++}
     }
   }
   if(time>=release&&time<63){
     const s=F.sample(freeTime(time))
     const err=point(gl,0,1,72).distanceTo(s.p)
     let base=1e6
     gl.traverse(m=>{
       if(!m.isMesh)return
       const xy=m.geometry.attributes.position
       for(let k=0;k<xy.count;k++){
          u.fromBufferAttribute(xy,k).applyMatrix4(m.matrixWorld)
          base=Math.min(base,u.y)
          u.project(cam)
          margin[0]=Math.min(margin[0],(1+u.x)*960)
          margin[1]=Math.min(margin[1],(1-u.x)*960)
          margin[2]=Math.min(margin[2],(1-u.y)*540)
          margin[3]=Math.min(margin[3],(1+u.y)*540)
       }
     })
     penetration=Math.max(penetration,-855-base)
     witness=Math.max(witness,Math.abs(base-s.point.y),err)
     dropCount++
   }
 }
}
const probes=[61.043,61.095,61.11,61.121,61.131,61.136,61.143,61.19,61.214,61.321,61.5,61.66,61.778,61.79,61.801,61.816,61.819,61.82]
for(let j=1;j<=30;j++)probes.push(61.82+j*.004)
for(const time of probes){
  const a=evaluate(time).cast[0],p=probe(a,lensTree(a),time<61.3?cheekTree(a):null)
  lowest=Math.min(lowest,p[0].gap,p[1].gap)
  free=Math.min(free,p[2].gap)
  if(p[3])cheek=Math.min(cheek,p[3].gap)
  if(time>=61.136&&time<=61.816){sealA++;maxA=Math.max(maxA,p[0].gap)}
  if(time>=61.136&&time<=61.778){sealB++;maxB=Math.max(maxB,p[1].gap)}
}
console.log('Sea air',{count,ground,drift,reach,handExit,movement,peakWrist,wristAt,pads,seal,gap,probes:probes.length,sealA,sealB,maxA,maxB,free,lowest,cheek,dropCount,witness,penetration,margin,contacts:F.hits.map(h=>h.time)})
assert(ground<.001&&drift<.001&&reach<.001)
assert(handExit>0&&peakWrist<47)
assert(Object.values(movement).every(x=>x.turn<9))
assert(pads>=170&&seal<.0001&&gap<.01)
assert(maxA<.05&&maxB<.05&&lowest>0&&free>14&&cheek>9)
assert(witness<.001&&penetration<.001&&dropCount>=340&&margin.every(n=>n>60))
assert(Math.abs(F.hits[0].time-62.584)<.0005)
const {v}=initial()
for(const t of [.25,.32,.44])assert(Math.abs(F.sample(t).v.y-v.y+9810*t)<.001)
assert(F.sample(1.11).v.length()<.001)
