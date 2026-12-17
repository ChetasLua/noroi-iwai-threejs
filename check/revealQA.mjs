// Registered position of a vertex on the blindfold edge versus the skin
// of the pointing index. Also check all world-space rotations and IK.
import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {reveal} from '../src/reveal.js'
import {samples,crossesCut} from '../src/shutter.js'
import assert from 'node:assert/strict'
const y=character(new T.Scene(),'gojo')
let t=15,f
const blank=()=>{}
const d={air:{},mix:{},crew:{},fx:{shards:{show:blank}},beam:blank,lens:blank,weather:{},
 actor(id,center,limbs,emotion,opts){
   return y.poseAt({time:t,center,limbs,emotion,...opts})
 }}
let tally={},count=0,hits=0
function peak(name,val,key){
 if(!Number.isFinite(val))throw Error(name+' '+t)
 if(tally[name]===undefined||val>tally[name].v)tally[name]={v:+val.toFixed(5),t:+t.toFixed(4),key}
}
const at=o=>point(o,0,0,0),toDeg=180/Math.PI
let prev=[]
for(f=900;f<1080;f++){
 const n=samples(f/60),span=n===5?.25:.168
 const shutter=crossesCut(f/60,(f+span)/60)?1:n
 for(let j=0;j<shutter;j++){
   t=(f+span*j/(n-1))/60
   reveal(t,d);y.simulate(t)
   count++
   const {gap,u,contact,finger,rise}=y.maskTouch
   peak('tension',rise)
   if(u===1){
     hits++
     peak('touch',gap)
     const pad=y.guides[1].palm
     const v=pad.node.localToWorld(pad.pad(0))
     peak('on-screen pressure gap',v.distanceTo(contact))
   }
   if(j)continue
   for(const [k,g] of y.guides.entries()){
     const q=g.palm.node,A=at(g.arm),B=at(g.fore),C=at(q),tr=q.getWorldQuaternion(new T.Quaternion())
     const arm=C.clone().sub(B),hand=point(q,0,70,0).sub(C)
     const tip=at(g.palm.tips[0])
     peak('bend',arm.angleTo(hand)*toDeg,k)
     peak('upper',Math.abs(A.distanceTo(B)-303),k)
     peak('fore',Math.abs(B.distanceTo(C)-284),k)
     peak('elbow flexion',B.clone().sub(A).angleTo(arm)*toDeg,k)
     if(prev[k]){
       const b=prev[k]
       peak('elbow step',B.distanceTo(b.B),k)
       peak('palm rotation',tr.angleTo(b.tr)*toDeg,k)
       peak('tip step',tip.distanceTo(b.tip),k)
       peak('wrist step',C.distanceTo(b.C),k)
     }
     prev[k]={B,C,tip,tr}
   }
 }
}
console.log(count,hits,tally)
assert(count>=360&&hits>205)
for(const k of ['touch','on-screen pressure gap','upper','fore'])assert(tally[k].v<.001,k)
assert(tally['bend'].v<73)
assert(tally['palm rotation'].v<17)
assert(tally['elbow step'].v<24)
assert(tally['wrist step'].v<24)
assert(tally['tip step'].v<49)
