// Validate against the actual rendered outsole, bent leg chain and force
// registration. No canvas or GPU, no reliance on the pose generator's heel.
import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {sequence} from '../src/sequence.js'
import {crossesCut,samples,openFraction} from '../src/shutter.js'
import assert from 'node:assert/strict'
const scene=new T.Scene(),a=character(scene,'yuji'),floor=-855
let time
const stage={mix:{},air:{},weather:{},lens(){},street(){},actor(id,center,limbs,emotion,options){
  assert.equal(id,'yuji')
  return a.poseAt({...options,center,limbs,emotion,time})
}}
let count=0,holds=0
const numbers={},prior=new Map(),v=vec()
function maximum(field,n){
 if(!(Number.isFinite(n)))throw Error(field+' NaN')
 if(!numbers[field]||n>numbers[field].value)numbers[field]={value:+n.toFixed(7),at:time}
}
function height(g){
 const o=g.foot.children[0]
 const pos=o.geometry.attributes.position
 let y=1e8
 for(let i=0;i<pos.count;i++)y=Math.min(y,v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).y)
 return y-floor
}
for(let i=3960;i<4320;i++){
 const span=openFraction(i/60),density=samples(i/60)
 const shifts=crossesCut(i/60,(i+span)/60)?[0]:Array.from({length:density},(_,j)=>span*j/(density-1))
 for(const shift of shifts){
   time=(i+shift)/60
   sequence(time,stage);a.simulate(time)
   const {q,drift,pressure}=a.kneel
   if(pressure===1){
    maximum('planted knee anchor error',drift)
    holds++
   }
   for(const [k,g] of a.guides.entries()){
     const delta=height(g)
     maximum('tread gap',Math.abs(delta))
     const hip=point(g.leg,0,0,0),knee=point(g.shin,0,0,0),ankle=point(g.foot,0,0,0)
     maximum('femur length error',Math.abs(hip.distanceTo(knee)-398))
     maximum('tibia length error',Math.abs(ankle.distanceTo(knee)-402))
     maximum('boot contact depth',Math.max(0,-delta))
     const A=point(g.arm,0,0,0),B=point(g.fore,0,0,0),C=point(g.palm.node,0,0,0)
     maximum('forearm length error',Math.abs(B.distanceTo(C)-284))
     maximum('ground depth at knee',Math.max(0,-783.5-knee.y))
     if(!shift)for(const [index,p] of [hip,knee,ankle,A,B,C].entries()){
       const id=10*k+index
       if(prior.has(id))maximum('step '+['hip','knee','ankle','shoulder','elbow','wrist'][index],prior.get(id).distanceTo(p))
       prior.set(id,p)
     }
   }
   const [n,ang,energy]=a.hair.userData.witness()
   maximum('guide direction change',ang)
   maximum('RMS mm per second',Math.sqrt(energy/n))
   count++
 }
}
console.log({count,holds,numbers})
assert(count>710&&holds>520)
for(const k of ['tread gap','planted knee anchor error','femur length error','tibia length error','forearm length error','ground depth at knee'])assert(numbers[k].value<.01,k)
assert(numbers['step wrist'].value<34)
assert(numbers['step elbow'].value<40)
assert(numbers['step knee'].value<22)
