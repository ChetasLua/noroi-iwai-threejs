// Body, insect and optical separation on the actual five-sample clock.
import {evaluate} from './stage.mjs'
import {T,vec,point} from '../src/math.js'
import {morpho} from '../src/wings.js'
import {liftOff} from '../src/benison.js'
import {samples,crossesCut,openFraction} from '../src/shutter.js'
import {skin,meshGap} from './tangency.mjs'
import assert from 'node:assert/strict'
const d=evaluate(63)
Object.assign(d.wing,morpho(d.scene))
let count=0,grip=0,probes=0,gap=1e4,head=1e4,abdomen=1e4,seal=0,face=1e4,margin=1e4,speed=0,turn=0,peak=0
const p=vec(),q=vec(),eyes=vec(),prev=vec()
let last=null
for(let i=3780;i<3960;i++){
 const base=i/60,width=openFraction(base)/60,n=crossesCut(base,base+width)?1:samples(base)
 for(let j=0;j<n;j++){
   const t=base+(n===1?0:j*width/(n-1))
   const {cam,wing,cast:[a]}=evaluate(t)
   const [membrane,legs,skull,tail]=wing.frame.children
   const at=wing.root.position
   if(t<=liftOff){
     assert.equal(wing.feet.length,6)
     for(const {pad,tip} of wing.feet){
       seal=Math.max(seal,pad.distanceTo(tip));grip++
     }
   }
   if(t<63.999&&(j===0||t>63.701)){
     const hand=skin(a.guides[0].palm.mesh)
     gap=Math.min(gap,meshGap(hand,skin(membrane)).gap)
     head=Math.min(head,meshGap(hand,skin(skull)).gap)
     abdomen=Math.min(abdomen,meshGap(hand,skin(tail)).gap)
     probes++
   }
   const u=wing.frame.getWorldQuaternion(new T.Quaternion())
   if(!j){
     if(last){
       speed=Math.max(speed,at.distanceTo(prev))
       turn=Math.max(turn,u.angleTo(last)*180/Math.PI)
     }
     last=u;prev.copy(at)
   }
   const pos=membrane.geometry.attributes.position
   const proj=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   eyes.copy(point(a.root,0,0,77)).applyMatrix4(proj)
   proj.multiply(membrane.matrixWorld)
   for(let k=0;k<pos.count;k++){
     p.fromBufferAttribute(pos,k).applyMatrix4(proj)
     margin=Math.min(margin,960-960*Math.abs(p.x),540-540*Math.abs(p.y))
     if(t<65.24){
       const area=Math.hypot((p.x-eyes.x)*960,(p.y-eyes.y)*540)
       if(area<face){face=area;peak=i}
     }
   }
   count++
 }
}
console.log('Blue morpho',{count,grip,seal,probes,gap,head,abdomen,face,peak,margin,speed,turn})
assert(grip>=1330&&seal<.00001&&probes>=110)
assert(gap>2&&head>4&&abdomen>4)
assert(face>127&&margin>26&&speed<39&&turn<18)
