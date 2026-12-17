// Geometry/clock audit only. No renderer and no render target are created.
import assert from 'node:assert/strict'
import {T,vec,point} from '../src/math.js'
import {arch,cog,leaf} from '../src/challenge.js'
import {axis,ground} from '../src/eclipse.js'
import {skidMark,skidding} from '../src/skid.js'
import {sole} from '../src/load.js'
import {evaluate} from './stage.mjs'

const frame=5127,at=frame/60
const zero=vec(0,1,0),slide=vec(Math.sin(axis),0,Math.cos(axis))
const scene=new T.Scene(),root=skidding(scene),g=root.geometry
const {origin:b,velocity:v,layer:l}=g.attributes
assert.equal(root.visible,false)
assert.equal(root.position.y,ground)
assert.equal(g.instanceCount,b.count)
for(const a of [b,v,l]){
  assert.equal(a.count,g.instanceCount)
  assert.ok(a.array.every(Number.isFinite))
}
assert(!skidMark.includes('undefined')&&!skidMark.includes('NaN'))
const incoming=4.931*(1-Math.exp(-.889/.062))
assert(skidMark.includes(String(incoming)))
const base=arch(85.435)
let worstBrake=0,bootError=0,soleGap=0,releaseRadius=0
for(let k=0;k<=41;k++){
  const dt=k*.01,o=arch(85.435+dt),t=Math.min(dt,.31)
  const displacement=vec(o.x-base.x,o.y-base.y,o.z-base.z)
  const exact=slide.clone().multiplyScalar(incoming*t*(1.-.5*t/.31)*1000)
  worstBrake=Math.max(worstBrake,displacement.distanceTo(exact))
}
for(const t of [85.374,at,85.515,85.572,85.659,85.694]){
  const {cast:[a]}=evaluate(t)
  for(const [i,{foot}] of a.guides.entries()){
    const {at:goal,dir}=leaf(t,i,cog(t))
    const p=point(foot,0,0,0)
    const d=point(foot,0,0,100).sub(p).setY(0).normalize()
    bootError=Math.max(bootError,p.distanceTo(goal),100*d.distanceTo(vec(Math.sin(dir),0,Math.cos(dir))))
    soleGap=Math.max(soleGap,Math.abs(sole(foot).y-ground))
  }
}
const {cam}=evaluate(at)
let count=0,returns=0,linkedError=0,landGap=0,last=0
const active=[0,0,0,0],inFrame=[0,0,0,0]
let envelopeTests=0,inside=0
let fast=0,rise=0
for(let j=0;j<b.count;j++){
  const id=l.getW(j),kind=l.getZ(j),i=id%2,s=i?1:-1
  const born=b.getY(j)+85,life=b.getW(j),dt=at-born,drag=v.getW(j)
  const pos=vec(b.getX(j),0,b.getZ(j))
  assert.ok(born>=(id<2?85.374:85.435)-1e-6&&life>0)
  last=Math.max(last,born+life)
  if(kind===1){
    const flight=b.getW(j-1),lag=-Math.expm1(-drag*flight)/drag
    assert(l.getZ(j-1)<=0)
    const landing=vec(b.getX(j-1)+lag*v.getX(j),0,b.getZ(j-1)+lag*v.getZ(j))
    linkedError=Math.max(linkedError,landing.distanceTo(pos)*1000)
    assert(Math.abs(b.getY(j)-b.getY(j-1)-flight)<1e-6)
    returns++
    continue
  }
  let pivot,yaw
  if(id>1){
    const o=arch(born)
    pivot=vec(s*661,-3770,i?202:-246).applyAxisAngle(zero,o.turn).add(vec(o.x,o.y,o.z))
    yaw=o.turn+.38*s
  }else{
    const survey=leaf(born,i,cog(born))
    pivot=survey.at.clone();yaw=survey.dir
  }
  const delta=pos.clone().multiplyScalar(1000).sub(pivot).setY(0).applyAxisAngle(zero,-yaw)
  const span=id<2?[62,85,195]:[183,141,455]
  const ratio=Math.max(Math.abs(delta.x)/span[0],delta.z<0?-delta.z/span[1]:delta.z/span[2])
  assert(ratio<1.001,'spray beyond the surveyed pressure zone: '+[id,j,delta.toArray()])
  releaseRadius=Math.max(releaseRadius,ratio)
  if(kind>0)continue
  count++
  assert(drag>0)
  if(kind<0)fast++
  const height=age=>{
    const speed=v.getY(j)
    if(kind===0)return age*(speed-4.905*age)
    const k=drag*2.2
    return ((speed+9.81/k)*(-Math.expm1(-k*age))-9.81*age)/k
  }
  landGap=Math.max(landGap,Math.abs(height(life))*1000)
  // Independent conservative shoe cores, not a full mesh collision
  // claim. In particular the forefoot jets must not run under the arch.
  for(let age=.012;age<life;age+=.009){
    const lag=-Math.expm1(-age*drag)/drag
    const world=pos.clone().add(vec(lag*v.getX(j),height(age),lag*v.getZ(j))).multiplyScalar(1000)
    world.y+=ground
    envelopeTests++
    if(id>1){
      const o=arch(born+age)
      const base=vec(s*661,-3770,i?202:-246).applyAxisAngle(zero,o.turn).add(vec(o.x,o.y,o.z))
      const {x,y,z}=world.sub(base).applyAxisAngle(zero,-o.turn-.38*s)
      if(y>10&&y<110&&Math.hypot(x/144,(z-122)/250)<.92)inside++
    }else{
      const time=born+age
      const {at,dir,tilt}=leaf(time,i,cog(time))
      const {x,y,z}=world.sub(at).applyAxisAngle(zero,-dir).applyAxisAngle(vec(1,0,0),-tilt)
      if(y>-66&&y<13&&Math.hypot(Math.max(0,Math.abs(z-45)-65),x)<49)inside++
    }
  }
  if(dt<=0||dt>=life)continue
  active[id]++
  const lag=-Math.expm1(-drag*dt)/drag
  const h=height(dt)
  if(id>1)rise=Math.max(rise,h*1000)
  assert(h>0)
  const p=pos.add(vec(lag*v.getX(j),h,lag*v.getZ(j))).multiplyScalar(1000)
  p.y+=ground
  p.project(cam)
  if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)inFrame[id]++
}
assert(last<87)
for(let j=0;j<=430;j++){
  const time=85.285+j/240
  root.move(time)
  assert.equal(root.visible,time>85.374&&time<last)
  assert.equal(root.material.uniforms.clock.value,time-85)
}
assert(worstBrake<.001&&bootError<.05&&soleGap<.05)
assert(landGap<.001&&linkedError<.001)
assert(active.every(x=>x>0))
assert(inFrame.every(x=>x>0))
assert.equal(inside,0)
assert(fast>0&&rise>=70&&rise<150)
console.log({count,fast,rise,returns,active,inFrame,last,worstBrake,bootError,soleGap,releaseRadius,landGap,linkedError,envelopeTests,inside})
