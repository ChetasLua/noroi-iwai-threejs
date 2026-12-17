import './bakeRunoff.mjs'
import {separation,socket,runoff,airborne} from '../src/runoff.js'
import {evaluate} from './stage.mjs'
import {vec,T} from '../src/math.js'
import {strict as assert} from 'node:assert'
const mesh=runoff(new T.Scene()),n=960
const cache=[],clip=vec(),measure=(t)=>{
  const d=evaluate(t),a=d.cast[0]
  const q=mesh(t,a)
  assert.ok(q?.visible,'missing bead before edit')
  return {t,d,a,q,pos:q.position.clone()}
}
let last,acc=0,vel=0,speed=0,error=0,display=0,distance=0,fall=0,checks=0,neckError=0
const release=measure(separation)
const root=socket(release.a,separation)
assert(release.pos.distanceTo(root.center)<2e-6)
for(let i=0;i<411;i++){
  const t=71.0481+i/n
  if(t>=71.47)break
  const {a,d,q,pos}=measure(t)
  clip.copy(pos).project(d.cam)
  assert.ok(Number.isFinite(clip.length())&&Math.abs(clip.x)<1.1&&clip.z>0&&clip.z<1)
  if(Math.abs(clip.y)<=1)display++
  if(t<separation){
    const dock=socket(a,t)
    const reach=vec(0,1,0).applyQuaternion(q.quaternion)
    const upper=q.scale.y*(1+.294*q.material.uniforms.neck.value)
    distance=Math.max(distance,pos.distanceTo(dock.at))
    if(t>separation-.018){
       const toward=dock.at.clone().sub(pos).normalize()
       const length=Math.hypot(upper*reach.dot(toward),q.scale.x*Math.sqrt(1-reach.dot(toward)**2))
       neckError=Math.max(neckError,dock.at.distanceTo(pos)-length)
    }
  }else{
    const u=1/n
    const a=airborne(t-u).add(airborne(t+u)).addScaledVector(pos,-2).multiplyScalar(n*n)
    acc=Math.max(acc,a.distanceTo(vec(0,-9810,0)))
    fall=Math.max(fall,root.center.y-pos.y)
    error=Math.max(error,Math.abs(q.scale.x*q.scale.y*q.scale.z-1.719**3))
    checks++
  }
  if(last){
     const dp=pos.distanceTo(last)*n
     if(t<separation)vel=Math.max(vel,dp)
     speed=Math.max(speed,dp)
  }
  last=pos
  if(i%23===0)cache.push([t,pos])
}
for(const [t,p] of [...cache].reverse())assert.equal(measure(t).pos.distanceTo(p),0)
assert.equal(mesh(71.47,null),undefined)
console.log({visible:display,fall,accelerationError:acc,volumeScaleError:error,maxRoll:vel,peakSpeed:speed,checks,seek:cache.length,distance,neckError})
assert(acc<1e-5&&error<1e-10&&fall>92&&fall<111&&vel<250&&speed<1500&&checks>=135&&display>380)
assert(neckError<.18)
