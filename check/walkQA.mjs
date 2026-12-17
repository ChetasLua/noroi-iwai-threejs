import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {companions,footprints} from '../src/streetActing.js'
import assert from 'node:assert/strict'
const root=new T.Scene(),cast=['megumi','yuji','nobara'].map(id=>character(root,id))
let t,f
const previous=new Map(),numbers={},stance={},counts=[0,0,0],castByName=Object.fromEntries(cast.map(c=>[c.id,c]))
const stage={air:{},lens(){},actor(name,center,limbs,emotion,props){
 return castByName[name].poseAt({...props,center,limbs,emotion,time:t})
}}
function record(key,a,who){
 if(!Number.isFinite(a))throw Error(who+' '+key)
 if(!numbers[key]||a>numbers[key].value)numbers[key]={value:+a.toFixed(6),at:f,who}
}
const at=o=>point(o,0,0,0)
const p=vec()
for(f=540;f<720;f+=.5){
 t=f/60
 companions(t,stage)
 for(const [i,a] of cast.entries()){
   a.body.updateWorldMatrix(true,true)
   const {marks}=footprints(t,i)
   for(const [j,g] of a.guides.entries()){
     const name=a.id+j,q=marks[j]
     const x=at(g.arm),el=at(g.fore),wr=at(g.palm.node),finger=at(g.palm.tips[0])
     const deg=180/Math.PI
     for(const [k,part] of Object.entries({palm:g.palm.node,arm:g.arm,fore:g.fore,foot:g.foot,shin:g.shin})){
       const track=name+k
       const loc=at(part),rot=part.getWorldQuaternion(new T.Quaternion())
       if(previous.has(track)){
         const [p,r]=previous.get(track)
         record(k+' turn',deg*r.angleTo(rot),name)
         record(k+' delta',loc.distanceTo(p),name)
       }
       previous.set(track,[loc,rot])
     }
     record('wrist bend',wr.clone().sub(el).angleTo(point(g.palm.node,0,130,0).sub(wr))*deg,name)
     record('elbow flex',el.clone().sub(x).angleTo(wr.clone().sub(el))*deg,name)
     const mesh=g.foot.children[0],pos=mesh.geometry.attributes.position
     let base=1e5
     for(let l=0;l<pos.count;l++)base=Math.min(base,p.fromBufferAttribute(pos,l).applyMatrix4(mesh.matrixWorld).y+855)
     record('ground intersection',-base,name)
     const toe=point(g.foot,0,-74,129)
     if(q.stance){
       record('ground drift',Math.abs(base),name)
       record('ankle mismatch',at(g.foot).distanceTo(q.ankle),name)
       if(stance[name])record('sole slide',toe.distanceTo(stance[name]),name)
       stance[name]=toe
       counts[i]++
     }else stance[name]=null
     const ear=a.root.worldToLocal(finger.clone())
     record('finger near skull',1-Math.hypot(ear.x/81,ear.y/106,ear.z/84),name)
     if(a.id==='yuji'){
       const wrist=a.root.worldToLocal(wr.clone())
       record('wrist near skull',1-Math.hypot(wrist.x/101,wrist.y/119,wrist.z/113),name)
     }
   }
 }
}
console.log({counts,numbers})
assert.deepEqual(counts,[360,360,360])
for(const key of ['ground drift','ankle mismatch','sole slide','ground intersection'])assert(numbers[key].value<.001,key)
assert(numbers['finger near skull'].value<0)
assert(numbers['wrist near skull'].value<0)
assert(numbers['wrist bend'].value<48)
assert(numbers['palm turn'].value<9)
assert(numbers['elbow flex'].value<150)
assert(numbers['fore delta'].value<22)
assert(numbers['shin delta'].value<22)
