import assert from 'node:assert/strict'
import {motion,fingerLength,sampler} from '../src/talons.js'
import {T,vec,group} from '../src/math.js'
import {wheel} from '../src/wheel.js'
import {arch,archLocal} from '../src/challenge.js'

const release=84.576,key=5096/60,landing=85.435,lost=86.68
const axis=vec(0,-1,0),deg=180/Math.PI
function fixture(sign,driver=motion){
 const side=group(null),upper=group(side),lower=group(side),palm=group(side)
 side.scale.x=sign
 const digits=fingerLength.map((L,j)=>group(palm,j===4?-114:(j-1.5)*72,j===4?-80:-223,j===4?16:0))
 digits[4].rotation.y=.57
 return driver(sign,side,upper,lower,palm,digits,()=>{})
}
const pose=(a,t)=>{const {swipe,aim}=arch(t);a(t,swipe,aim)}
const record=a=>[a.upper,a.lower,a.palm,...a.digits].flatMap(o=>[...o.position.toArray(),...o.quaternion.toArray()])
const angle=(a,b)=>axis.clone().applyQuaternion(a.quaternion).angleTo(axis.clone().applyQuaternion(b.quaternion))*deg
for(const sign of [-1,1]){
 const a=fixture(sign),{upper,lower,palm}=a
 let error=0,elbowMin=180,elbowMax=0,wristMax=0,peak=0,angular=0,peakAt=0,spinAt=0
 const q=new T.Quaternion(),p=vec(),sample=240
 for(let k=0;k<Math.floor((87-release)*sample);k++){
   const t=release+k/sample
   pose(a,t)
   assert(record(a).every(Number.isFinite))
   error=Math.max(error,Math.abs(upper.position.distanceTo(lower.position)-744),Math.abs(lower.position.distanceTo(palm.position)-866))
   elbowMin=Math.min(elbowMin,angle(upper,lower))
   elbowMax=Math.max(elbowMax,angle(upper,lower))
   if(t>release+.16)wristMax=Math.max(wristMax,angle(lower,palm))
   if(k){
    const speed=p.distanceTo(palm.position)*sample
    const spin=q.angleTo(palm.quaternion)*sample
    if(speed>peak){peak=speed;peakAt=t}
    if(spin>angular){angular=spin;spinAt=t}
   }
   p.copy(palm.position);q.copy(palm.quaternion)
 }
 console.log({sign,error,elbowMin,elbowMax,wristMax,peak,peakAt,angular,spinAt})
 assert(error<1e-6)
 assert(wristMax<45)
 pose(a,release);const bind=record(a)
 pose(a,key);const airborne=record(a)
 pose(a,landing);const strike=record(a)
 pose(a,lost);assert.notDeepEqual(record(a),strike)
 pose(a,key);assert.deepEqual(record(a),airborne)
 pose(a,release);assert.deepEqual(record(a),bind)
}

// Only the assigned 5096 exposure instantiates deformed geometry.
// Exercise exact restoration by seeking the isolated drivers back to the boundary.
const scene=new T.Scene(),model=wheel(scene)
const current=arch(key),world=archLocal(key,current)
const arrays=()=>model.arms.flatMap(a=>a.digits.flatMap(o=>o.children.slice(0,2).flatMap(m=>{
 const {position,normal}=m.geometry.attributes
 return [position.array.slice(),normal.array.slice()]
})))
const rest=arrays()
model.play(key,current)
scene.updateMatrixWorld(true)
const claw=sampler(),forecast=claw(key,current,world)
const open=arrays()
assert.notDeepEqual(open,rest)
let tipError=0
for(let i=0;i<4;i++){
 const nail=model.arms[1].digits[i].children[1]
 const att=nail.geometry.attributes.position
 const tip=vec()
 for(let j=0;j<8;j++)tip.add(vec().fromBufferAttribute(att,10+j*11))
 tip.multiplyScalar(1/8).applyMatrix4(nail.matrixWorld)
 tipError=Math.max(tipError,tip.distanceTo(forecast[i]))
}
assert(tipError<.001)
for(const a of model.arms)pose(a,release)
assert.deepEqual(arrays(),rest)
for(const a of model.arms)pose(a,key)
assert.deepEqual(arrays(),open)
console.log('nail witness error (mm)',tipError,'; exact restore / replay: OK')

