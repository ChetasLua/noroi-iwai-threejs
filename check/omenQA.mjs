import {T,vec,point} from '../src/math.js'
import {sequence} from '../src/sequence.js'
import {character} from '../src/body.js'
import {omens} from '../src/omens.js'
import {kata} from '../src/kata.js'
import assert from 'node:assert/strict'
// Check the actual animated gemstone vertices against the index and
// screen plane; don't substitute the radius of the orbital path.
const scene=new T.Scene(),cast={},camera=new T.PerspectiveCamera(27,16/9,1,30000)
const o=omens(scene)
let t,meter={},count=0
const d={cam:camera,mix:{},crew:{omens:o,plumes(){}},street(){},weather:{},beam(){},air:{},
 lens(target,r,az,alt,roll){
  camera.position.copy(target).add(vec(r*Math.sin(az)*Math.cos(alt),r*Math.sin(alt),r*Math.cos(az)*Math.cos(alt)))
  camera.lookAt(target);camera.rotateZ(roll);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 },
 actor(id,center,limbs,emotion,opts){
   const actor=cast[id]??=character(scene,id)
   return actor.poseAt({time:t,center,limbs:typeof limbs==='string'?kata[limbs]:limbs,emotion,...opts})
 }}
const worst=(key,val)=>{
 assert(Number.isFinite(val))
 if(!meter[key]||val>meter[key].v)meter[key]={v:val,t}
}
let last
for(let i=1800;i<=1882;i++){
 t=i/60
 sequence(t,d)
 const n=cast.nobara,g=n.guides[0],hand=g.palm
 n.simulate(t)
 const tip=hand.node.localToWorld(hand.pad(0,96,0)),elbow=point(g.fore,0,0,0)
 const wrist=point(hand.node,0,0,0)
 const arm=wrist.clone().sub(elbow).normalize()
 const turning=hand.node.getWorldQuaternion(new T.Quaternion())
 worst('extension',arm.angleTo(vec(0,1,0).applyQuaternion(turning))*180/Math.PI)
 if(last){
   worst('tip speed',last.tip.distanceTo(tip))
   worst('turn',turning.angleTo(last.turning)*180/Math.PI)
   worst('elbow',elbow.distanceTo(last.elbow))
 }
 last={tip,turning,elbow}
 if(t<31.131)continue
 if(t>=31.131)assert.equal(o.talismans.filter(g=>g.visible).length,6)
 for(const gem of o.talismans){
   count++
   let node=gem.children[0],p=node.geometry.attributes.position
   node.updateWorldMatrix(true,false)
   for(let j=0;j<p.count;j++){
     const q=vec().fromBufferAttribute(p,j).applyMatrix4(node.matrixWorld)
     worst('minus tip gap',-q.distanceTo(tip))
     const u=q.project(camera)
     worst('frustum edge',Math.max(Math.abs(u.x),Math.abs(u.y)))
   }
 }
}
console.table(meter)
console.log('Gemstone exposures',count)
assert(count>=84)
assert(meter['minus tip gap'].v< -9&&meter['frustum edge'].v<1)
assert(meter.extension.v<=72&&meter.turn.v<=30&&meter.elbow.v<52)

