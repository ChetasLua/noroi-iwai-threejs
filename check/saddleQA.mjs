// Reconstruct the overlapping hip weights with actual groom vertices.
// Check both rigid limits against the independent world-space leg transform,
// and velocities relative to the moving skin through the stride and leap.
import assert from 'node:assert/strict'
import {T,vec,ease} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {unit} from '../src/gait.js'

const p=vec(),a=vec(),b=vec(),old=vec()
const dog=evaluate(33).crew.dog
const {skin,legs}=dog.torso
const batch=skin.children.filter(o=>o.name.startsWith('Loin'))
assert.equal(batch.length,2)
const loom=batch.map((mesh,j)=>{
 const M=mesh.material.uniforms.croupMotion.value
 const {position}=mesh.geometry.attributes
 const bind=new T.Matrix4().makeBasis(vec(.97,0,0),vec(0,-1.27,.59),vec(0,-.402,-.868))
 bind.setPosition(j?.622:-.622,-.053,-5.72)
 const inv=bind.invert()
 const samples=[]
 for(let k=0;k<position.count;k++){
    p.fromBufferAttribute(position,k)
    const hip=ease(-.49,.526,p.y-.19*(p.z+5.863)+.023*Math.sin(8.3*p.z))
    assert.ok(Number.isFinite(hip))
    if(k%137===0)samples.push({p:p.clone(),ref:p.clone().applyMatrix4(inv),weight:1-hip,last:null,drift:vec()})
 }
 for(const w of [0,.5,1])assert.ok(samples.some(sample=>Math.abs(sample.weight-w)<.07))
 return {mesh,M,samples,thigh:legs[1+2*j].thigh}
})
let minDet=Infinity,maxDet=0,delta=0,acc=0,bindError=0,checked=0,peak=0,top=0,poses=0
const saved=new Map()
function read(i){
 const d=evaluate(i/60)
 assert.equal(d.crew.dog,dog)
 dog.root.updateMatrixWorld(true)
 return loom.flatMap(({M})=>M.elements.slice())
}
for(let k=1980*4;k<2265*4;k++){
 const i=k/4
 const result=read(i)
 if(k%51===0)saved.set(i,result)
 for(const {mesh,M,samples,thigh} of loom){
   const det=M.determinant()
   assert.ok(Number.isFinite(det))
   minDet=Math.min(minDet,det);maxDet=Math.max(maxDet,det)
   for(const q of samples){
      const {p,ref,weight,drift,last}=q
      a.copy(p).applyMatrix4(M)
      b.copy(ref).applyMatrix4(thigh.matrixWorld)
      old.copy(a).applyMatrix4(mesh.matrixWorld)
      bindError=Math.max(bindError,b.distanceTo(old))
      old.copy(p).lerp(a,weight)
      assert.ok(Number.isFinite(old.lengthSq()))
      if(last){
        b.copy(old).sub(last).multiplyScalar(unit)
        if(b.length()>delta){peak=i;delta=b.length()}
        if(poses>1&&drift.distanceTo(b)>acc){acc=drift.distanceTo(b);top=i}
        drift.copy(b)
        last.copy(old)
      }else q.last=old.clone()
      checked++
   }
 }
 poses++
}
for(const [i,expected] of [...saved].reverse())assert.deepEqual(read(i),expected)
console.log({poses,checked,minDet,maxDet,bindError,deltaMmPer240Hz:delta,peak,accMmPerTick2:acc,top,revisited:saved.size})
assert.ok(minDet>.71&&maxDet<1.33)
assert.ok(bindError<.000001)
assert.ok(delta>0&&delta<37&&acc<10)

