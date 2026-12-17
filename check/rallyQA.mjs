// Measure the two-point brace and support transfer on the image shutter,
// including the non-selected hand (which is not an elbow IK target).
import assert from 'node:assert/strict'
import {evaluate} from './stage.mjs'
import {space,draping} from './weave.mjs'
import {survey} from '../src/load.js'
import {knuckle} from '../src/rally.js'
import {crossesCut,openFraction,samples} from '../src/shutter.js'

const floorHeight=h=>h<5?.137+4.863*(Math.max(0,h+4.726)/9.726)**2:h
let contact,prevPose
const mm={ankle:0,bone:0,kneeSlip:0,kneeMin:1e4,kneeHeld:0,fistMin:1e4,fistSlip:0,restMin:1e4,restMax:0,releaseMin:1e4,degrees:0}
let count=0,locked=0,supported=0,rest=0,elbow=0
const min=(k,v)=>mm[k]=Math.min(mm[k],v)
const max=(k,v)=>mm[k]=Math.max(mm[k],v)
for(let f=5220;f<5400;f++){
 const t0=f/60,end=t0+openFraction(t0)/60
 const n=crossesCut(t0,end)?1:samples(t0)
 for(let s=0;s<n;s++){
   const t=s?t0+s*(end-t0)/(n-1):t0
   const {cam,cast:[a]}=evaluate(t)
   a.simulate(t)
   a.body.updateWorldMatrix(true,true)
   const q=survey(a,cam)
   assert.equal(a.rally.t,t)
   const {tip}=a.rally,{pressure,drift}=a.kneel
   max('bone',q.err);min('fistMin',tip.y+855)
   const pose=[]
   for(let i=0;i<2;i++){
     const g=a.guides[i]
     max('ankle',Math.abs(q.limbs[i].gap))
     for(const p of [g.fore,g.arm,g.palm.node,g.shin,g.foot])pose.push(p.quaternion.clone())
   }
   if(prevPose)pose.forEach((p,i)=>max('degrees',p.angleTo(prevPose[i])*180/Math.PI))
   prevPose=pose
   if(a.rally.locked){
      contact??=tip.clone()
      max('fistSlip',contact.distanceTo(tip))
      assert(Math.abs(tip.y+855-.183)<.001,'support fist '+t)
      locked++
   }
   const k=floorHeight(Math.min(...draping(a.guides[0]).map(o=>knuckle(o).y+855)))
   min('kneeMin',k)
   if(pressure===1){
     max('kneeSlip',drift)
     max('kneeHeld',k);supported++
   }
   if(f<5310){
      const {gap}=space(a.guides[1])
      if(f<=5254){
        min('restMin',gap);max('restMax',gap);rest++
      }else min('releaseMin',gap)
      elbow++
   }
   count++
 }
}
console.log({sampleCount:count,fistLocked:locked,kneeAnchored:supported,elbowChecked:elbow,elbowRest:rest,mm})
assert.equal(count,360)
assert.equal(locked,70)
assert.equal(rest,70)
assert(supported>=76&&mm.kneeSlip<.001&&mm.kneeMin>.136&&mm.kneeHeld<.26)
assert(mm.ankle<.002&&mm.bone<.001&&mm.fistMin>.17&&mm.fistSlip<.001)
assert(mm.restMin>.14&&mm.restMax<.5&&mm.releaseMin>.14)
assert(mm.degrees<10)
