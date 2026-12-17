// The physical answer must not depend on how many intermediate
// photographs are requested. Includes collar ribbons and metal drops.
import {T,vec} from '../src/math.js'
import {character} from '../src/body.js'
import {cast} from '../src/face.js'
import {kata} from '../src/kata.js'
import {evaluate} from './stage.mjs'
import {samples,openFraction} from '../src/shutter.js'
import assert from 'node:assert/strict'
const v=vec(),scene=new T.Scene()
let tested=0,root=0,worst=0,flex=0,total=0
for(const id of Object.keys(cast)){
 const actor=character(scene,id)
 const same=t=>{
   actor.body.position.set(112*t,26*t,-106*t)
   actor.body.updateWorldMatrix(true,true)
   actor.clothSim.simulate(t,.73)
 }
 actor.poseAt({time:0,limbs:kata.guard})
 const reference=[]
 for(const probes of [1,5]){
   const pieces=actor.clothSim.pieces
   for(let f=0;f<72;f++){
     let k=0
     for(let j=0;j<probes;j++){
       const t=(f+.152*j/4)/60
       same(t)
       for(const piece of pieces){
         for(const p of piece.nodes){
           if(p.fixed)root=Math.max(root,p.pos.distanceTo(v.copy(p.local).applyMatrix4(piece.shape.parent.matrixWorld)))
           if(j===0){
             if(probes===1)reference.push(p.pos.clone())
             else{
               const d=reference[total+k].distanceTo(p.pos)
               if(!Number.isFinite(d))throw Error('Nonfinite point on '+id)
               worst=Math.max(worst,d);tested++
             }
             k++
           }
           flex=Math.max(flex,v.copy(p.pos).applyMatrix4(new T.Matrix4().copy(piece.shape.parent.matrixWorld).invert()).distanceTo(p.local))
         }
       }
     }
     if(probes===5)total+=k
   }
 }
 total=0;scene.remove(actor.body)
}
console.log('Clock comparison',{tested,root,worst,flex})
assert(root<.00001&&worst<.001&&flex>1&&flex<300)
let speed=0,tip=0,tension=0,dist=0,traces=0
const prev=[],acc=[]
for(let f=3780;f<3960;f++){
 const t=f/60,span=openFraction(t)/60,N=samples(t)
 for(let j=0;j<N;j++){
   const time=t+span*j/(N-1)
   const a=evaluate(time).cast[0]
   a.simulate(time)
   const tie=a.clothSim.pieces.at(-1),nodes=tie.nodes
   const inv=tie.shape.parent.matrixWorld.clone().invert()
   for(let i=0;i<nodes.length;i++){
     const p=nodes[i],q=nodes[i-9]
     if(q)tension=Math.max(tension,p.pos.distanceTo(q.pos)/p.local.distanceTo(q.local))
     dist=Math.max(dist,v.copy(p.pos).applyMatrix4(inv).distanceTo(p.local))
     if(j===0){
       if(prev[i]){
         const diff=p.pos.clone().sub(prev[i])
         speed=Math.max(speed,diff.length())
         if(acc[i])tip=Math.max(tip,acc[i].distanceTo(diff))
         acc[i]=diff
       }
       prev[i]=p.pos.clone()
     }
     traces++
   }
 }
}
console.log('Silk under irregular shutters',{traces,speed,tip,tension,dist})
assert(speed<13&&tip<8&&tension<1.111&&dist<88)
