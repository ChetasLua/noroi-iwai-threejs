// Check the internal wake and actual projected visibility through release.
import {strict as assert} from 'node:assert'
import {random,tau,point,vec} from '../src/math.js'
import {guide,flowJacobian,orientation,wellScale} from '../src/ion.js'
import {evaluate} from './stage.mjs'
import {samples,openFraction} from '../src/shutter.js'
const R=random(515),eps=2e-6,state=()=>({p:vec(),v:vec()})
const P=state(),A=state(),B=state()
let measurements=0,speed=0,error=0
for(const [i,mode] of [1,-1,2].entries()){
 const agents=Array.from({length:103},()=>({
     p:R(0,tau),m:R(.34,1.13),f:R(1.41,6.71),d:R(.003,.033),
     t:R()**2,r:1.+R()**1.7*2.57,h:R(.38,1.17)}))
 for(let f=0;f<180*4;f++){
   const age=(f+.135)/240,at=wellScale(age)[i]
   if(at<.1)continue
   const J=flowJacobian(age,mode)
   const relative=(s,t,a)=>guide(a,t,mode,s).p.multiplyScalar(wellScale(t)[i]).applyQuaternion(orientation(t,mode))
   const q=orientation(age,mode)
   for(const a of agents){
     const {p,v,size,strength}=guide(a,age,mode,P)
     assert.ok(size>0&&strength>=0)
     const vel=v.add(p.applyMatrix3(J)).multiplyScalar(at).applyQuaternion(q)
     const fd=relative(A,age+eps,a).sub(relative(B,age-eps,a)).multiplyScalar(.5/eps)
     error=Math.max(error,vel.distanceTo(fd))
     speed=Math.max(speed,vel.length());measurements++
   }
 }
}
let near=1e4,eyeRays=0
for(let i=3039;i<3060;i++){
 const n=samples(i/60)
 for(let j=0;j<n;j++){
  const {cast:[a],crew:{orbits:o},cam}=evaluate((i+j*openFraction(i/60)/(n-1))/60)
  for(const side of [-1,1]){
    const q=point(a.root,side*32,0,66),ray=q.clone().sub(cam.position).normalize()
    const p=o.points[2].clone().sub(cam.position),s=p.dot(ray)
    const clearance=p.distanceTo(ray.multiplyScalar(s))-o.radii[2]*1.036
    near=Math.min(near,clearance);eyeRays++
    assert.ok(s>0&&s<q.distanceTo(cam.position))
  }
 }
}
console.log({measurements,speed,error,eyeRays,near})
assert.ok(measurements>128000&&error<.0006&&eyeRays===210&&near>2)

