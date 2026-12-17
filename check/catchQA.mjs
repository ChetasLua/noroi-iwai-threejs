import assert from 'node:assert/strict'
import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {sequence} from '../src/sequence.js'
let t=13.4
const scene=new T.Scene(),y=character(scene,'yuji')
const hand=y.guides[1],p=hand.palm
const d={air:{},mix:{},crew:{gag:{update(){}}},lens(){},
  actor(id,center,limbs,emotion,props){
    if(id!=='yuji')return y
    return y.poseAt({time:t,center,limbs,emotion,hands:[4,4],...props})
  }}
const deep=sheet=>{
  const g=p.mesh.geometry.attributes.position,w=vec()
  let worst=1e4,q
  for(let i=0;i<g.count;i++){
    w.fromBufferAttribute(g,i).applyMatrix4(p.mesh.matrixWorld)
    const b=sheet.gap(w)
    if(b<worst){worst=b;q=w.clone()}
  }
  return [worst,q]
}
const head=pt=>y.root.worldToLocal(pt.clone()).toArray().map(x=>+x.toFixed(2))
const at=o=>point(o,0,0,0)
let held=0, past
let tally={}
function max(field,x,loc=''){
 if(!Number.isFinite(x))throw Error(field)
 if(!(field in tally)||x>tally[field].x)tally[field]={x:+x.toFixed(5),t,loc}
}
for(let f=720;f<900;f++){
 t=f/60;sequence(t,d)
 y.body.updateWorldMatrix(true,true)
 const q=at(p.node),b=at(hand.fore),axis=point(p.node,0,100,0).sub(q)
 max('bend',q.clone().sub(b).angleTo(axis)*180/Math.PI)
 if(past){
   max('wrist step',q.distanceTo(past.q))
   max('elbow step',b.distanceTo(past.b))
   max('palm step',p.node.quaternion.angleTo(past.r)*180/Math.PI)
 }
 past={q,b,r:p.node.quaternion.clone()}
 if(y.cover?.t!==t)continue
 const {gaps,palmGap,pads,slap,sheet}=y.cover
 const [low,location]=deep(sheet)
 if(f===804) console.log('pad positions',pads.map(head),'gaps',gaps,'wrist',head(q),'palm',palmGap,'min',low,head(location))
 max('penetration',-low,head(location))
 if(slap===1){
   held++
   max('near',Math.max(...gaps.slice(0,2).map(Math.abs)))
   max('center',gaps[1])
 }
}
console.log(tally)
assert.equal(held,58)
assert(tally.near.x<.18)
assert(tally.penetration.x<.11)
assert(tally.bend.x<44)
assert(tally['wrist step'].x<90)
assert(tally['palm step'].x<22)
assert(tally['elbow step'].x<72)
