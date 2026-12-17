import {T,vec,point} from '../src/math.js'
import {casting,releaseAt,points} from '../src/shardCast.js'
import {character} from '../src/body.js'
import {omens} from '../src/omens.js'
import assert from 'node:assert/strict'
const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,16/9,1,10000)
const gems=omens(scene),actor=character(scene,'nobara')
let t,meter={},last,flown=0
const cues=[]
const d={cam:camera,mix:{},crew:{omens:gems},beam(){},
 lens(target,r,az,alt,roll){
  camera.position.copy(target).add(vec(r*Math.sin(az)*Math.cos(alt),r*Math.sin(alt),r*Math.cos(az)*Math.cos(alt)))
  camera.lookAt(target);camera.rotateZ(roll);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 },
 actor(id,center,limbs,emotion,opts){return actor.poseAt({time:t,center,limbs,emotion,...opts})}}
const worst=(key,val)=>{
 assert(Number.isFinite(val))
 if(!meter[key]||val>meter[key].v)meter[key]={v:+val.toFixed(5),t}
}
if(process.argv.includes('--guides')){
 for(let i=0;i<6;i++){
  t=releaseAt(i)
  const {guide,tip}=casting(t,d)
  console.log(i,t,guide.toArray().map(Math.round),tip.toArray().map(Math.round),camera.position.toArray().map(Math.round))
 }
 process.exit()
}
for(let f=2265;f<2318;f++){
 t=f/60
 const {n,tip,guide}=casting(t,d)
 if(d.crew.shardTime.cue!==-1)cues.push(d.crew.shardTime.cue)
 n.simulate(t)
 const g=n.guides[0],hand=g.palm
 const elbow=point(g.fore,0,0,0),wrist=point(hand.node,0,0,0)
 const arm=wrist.clone().sub(elbow).normalize()
 const turning=hand.node.getWorldQuaternion(new T.Quaternion())
 worst('extension',arm.angleTo(vec(0,1,0).applyQuaternion(turning))*180/Math.PI)
 if(last){
   worst('tipStep',last.tip.distanceTo(tip))
   worst('wristStep',last.wrist.distanceTo(wrist))
   worst('turn',turning.angleTo(last.turning)*180/Math.PI)
   worst('elbow',elbow.distanceTo(last.elbow))
 }
 last={tip,turning,elbow,wrist}
 const pads=[point(hand.node,0,68,0),wrist,...hand.tips.map(q=>point(q,0,0,0))]
 for(const [i,gem] of gems.talismans.entries()){
   const node=gem.children[0],p=node.geometry.attributes.position
   if(process.env.DEBUG&&f>2305&&i===5)console.log(f,'NDC',gem.position.clone().project(camera).toArray().map(x=>x.toFixed(2)), 'index',tip.clone().project(camera).toArray().map(x=>x.toFixed(2)))
   node.updateWorldMatrix(true,false)
   if(t>=releaseAt(i))flown++
   for(let j=0;j<p.count;j++){
     const q=vec().fromBufferAttribute(p,j).applyMatrix4(node.matrixWorld)
     for(const [k,pad] of pads.entries())worst('clearanceError',(k===0?41:k===1?43:13)-q.distanceTo(pad))
     if(t>releaseAt(i))continue
     const u=q.project(camera)
     worst('frustum',Math.max(Math.abs(u.x),Math.abs(u.y)))
   }
 }
}
console.table(meter)
console.log('Gem-time samples after release',flown)
assert.deepEqual(cues,[0,1,2,3,4,5])
assert.equal(flown,110)
assert(meter.clearanceError.v< -43&&meter.frustum.v<.99)
assert(meter.turn.v<8&&meter.elbow.v<42&&meter.tipStep.v<63)
assert(meter.extension.v<50)
for(let i=0;i<6;i++){
 t=releaseAt(i)
 const {guide}=casting(t,d)
 assert(guide.distanceTo(vec(...points[i]))<1.42,'launch line '+i)
}
console.log('All six independent releases match the glass notes.')

