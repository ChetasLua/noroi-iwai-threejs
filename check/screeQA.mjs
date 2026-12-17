import assert from 'node:assert/strict'
import {T,vec} from '../src/math.js'
import {sets} from '../src/scree.js'
import {arch,leaf,cog} from '../src/challenge.js'
import {flight} from '../src/breaker.js'
import {ground} from '../src/eclipse.js'
import {evaluate} from './stage.mjs'
import {survey} from '../src/load.js'
const stone=new T.Object3D()
const {list,powder}=sets(arch,leaf,cog)
let tested=0,poses=0,step=0,lift=0,low=1e6,rest=vec(),high=0,last=0
for(const item of list){
  assert(!flight(item.launch-.001,item,stone))
  for(let tick=0;tick<=516;tick++){
    const t=item.launch+tick/240
    if(!flight(t,item,stone))continue
    poses++
    const m=stone.matrix.elements
    for(const p of item.support){
      const y=p.x*m[1]+p.y*m[5]+p.z*m[9]+m[13]
      low=Math.min(low,y);tested++
      high=Math.max(high,y)
    }
    if(tick===480)rest.fromArray(m,12)
    if(tick===516){
      const point=vec().fromArray(m,12)
      step=Math.max(step,rest.distanceTo(point))
    }
  }
}
assert(low>-.0001)
let checkFrames=0,bootError=0,slip=0
for(let i=5096;i<5220;i++)for(let j=0;j<5;j++){
  const t=i/60+j/960
  const giant=arch(t)
  const height=giant.y-3770-ground
  assert(height>=-.001)
  if(t>=85.435)assert(height<.001)
  lift=Math.max(height,lift)
  if(last&&t>=85.762)slip=Math.max(slip,Math.abs(giant.z-last))
  last=giant.z
  const {cast:[s],cam}=evaluate(t)
  const check=survey(s,cam)
  for(const k of check.limbs){
     bootError=Math.max(bootError,t>=85.374?Math.abs(k.gap):Math.max(0,-k.gap))
     checkFrames++
  }
}
console.log({slip,lift,bootError,checkFrames,items:list.length,patches:powder.length,tested,poses,low,high,step})
assert(bootError<.003&&slip<.0001)
assert(step<.001)
