import {T,vec} from '../src/math.js'
import {samples,crossesCut} from '../src/shutter.js'
import {evaluate} from './stage.mjs'
import {prison} from '../src/prison.js'
import {survey} from '../src/load.js'
import assert from 'node:assert/strict'
const {scene,crew}=evaluate(3240/60)
const prisonRoot=crew.cube=prison(scene)
const box=prisonRoot.root.children[0]
const cords=box.getObjectByName('Seal · tension web'),ties=box.getObjectByName('Seal · cuff turns')
let count=0,steps=0,contacts=0,high=0,low=1e5,wrist=0,worst=0,join=0,fast=0,skin=1e5,web=1e5
const prior={},p=vec(),q=vec(),f=new T.Matrix4()
function envelope(a,m){
 const xyz=m.geometry.attributes.position
 f.copy(a.chest.matrixWorld).invert().multiply(m.matrixWorld)
 let least=1e6
 for(let j=0;j<xyz.count;j++){
   const v=p.fromBufferAttribute(xyz,j).applyMatrix4(f)
   const x=Math.abs(v.x),y=v.y,z=v.z
   // Broad-phase ellipses around collar, chest and cheeks in actor
   // space. This is not a test of the gaps between individual hairs.
   if(y>860||y<0)continue
   const r=y>645?Math.hypot(x,(z-27)*.96)-92:y>552?Math.hypot(x*.812,z)-139:Math.hypot(x*.62,z)-143
   least=Math.min(least,r)
 }
 return least
}
for(let i=3240;i<3420;i++){
 const n=samples(i/60),width=n===2?.168:.25
 const shutter=crossesCut(i/60,(i+width)/60)?1:n
 for(let j=0;j<shutter;j++){
   const t=(i+width*j/(n-1))/60
   const {cast:[a],cam}=evaluate(t)
   count++
   if(!a.body.visible)continue
   const rig=survey(a,cam)
   low=Math.min(low,...rig.limbs.map(m=>m.gap))
   high=Math.max(high,...rig.limbs.map(m=>m.gap))
   worst=Math.max(worst,rig.err)
   for(const [side,{palm,fore,arm}] of a.guides.entries()){
     const reach=palm.node.position.clone().sub(fore.position)
     const dir=vec(0,1,0).applyQuaternion(palm.node.quaternion)
     wrist=Math.max(wrist,dir.angleTo(reach)*180/Math.PI)
     if(!j)for(const [slot,b] of [palm.node,fore,arm].entries()){
       const k=side*3+slot
       if(prior[k]&&![3306,3356].includes(i)){
         fast=Math.max(fast,b.quaternion.angleTo(prior[k])*180/Math.PI)
         steps++
       }
       prior[k]=b.quaternion.clone()
     }
   }
   if(t>=55.095){
     web=Math.min(web,envelope(a,cords))
     // All six shells on every printed pose.
     if(!j)for(const node of box.children.slice(1,7))skin=Math.min(skin,envelope(a,node.children[0]))
   }
   if(ties.visible){
    for(let k=0;k<4;k++){
     const guide=a.guides[k>>1],cloth=guide.fore.children[1],rim=cloth.geometry.attributes.position
     const pos=ties.geometry.attributes.position,loop=k%2,coef=loop?.29:.135
     for(let w=0;w<44;w++){
       const l=((loop?3:2)*45+w)
       p.fromBufferAttribute(rim,l).lerp(q.fromBufferAttribute(rim,l+45),coef).applyMatrix4(cloth.matrixWorld)
       q.fromBufferAttribute(pos,((45+49)*k+w)*13+6).applyMatrix4(box.matrixWorld)
       join=Math.max(join,p.distanceTo(q))
       contacts++
     }
    }
   }
 }
}
console.log({count,steps,fast,low,high,worst,wrist,contacts,join,skin,web})
assert.ok(contacts>15000&&join<.00015)
assert.ok(worst<.001&&wrist<61&&fast<14&&low>-.001)
assert.ok(skin>0&&web>0)
