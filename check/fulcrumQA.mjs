// Audit a whole force chain rather than a convincing single flash.
// The geometric seal and edge-versus-edge tests are in check/exchange.
import assert from 'node:assert/strict'
import {vec,point} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {sole} from '../src/load.js'
import {closing} from '../src/sheet.js'
import {pressureAt} from '../src/rupture.js'
import {samples} from '../src/shutter.js'

let catches=0,soleError=0,flex=0,boots=0,shortest=Infinity
const pos=o=>point(o,0,0,0)
for(let [i,[t,x,z]] of closing.entries()){
   const id=i<5?'yuji':'sukuna',index=(i%5)%2
   const probe=time=>sole(evaluate(time).cast.find(a=>a.id===id).guides[index].foot)
   const foot=probe(t),before=probe(t-.003)
   const err=foot.distanceTo(vec(x,-855,z))
   soleError=Math.max(soleError,err)
   assert.ok(err<.002&&before.y>-854.971,JSON.stringify({t,x,z,foot,err,before}))
   catches++
}
let peak=0,lag=[0,0],rebound=0
const pre=new Map()
for(let f=5848;f<5940;f++){
  const n=samples(f/60)
  for(let s=0;s<n;s++){
   const t=f/60+s/960
   const {cast}=evaluate(t)
   for(const a of cast){
    const hip=pos(a.body)
    const id=a.id,j=id==='yuji'?0:1
    const skull=pos(a.root)
    const force=pressureAt(t,skull,vec())
    if(force.length()>10000&&!lag[j])lag[j]=t-98.25
    for(let [i,g] of a.guides.entries()){
      const arm=pos(g.arm),hand=pos(g.palm.node),wrist=g.palm.node.quaternion
      const calf=vec(0,-1,0).applyQuaternion(g.shin.quaternion)
      const toe=vec(0,1,0).applyQuaternion(g.foot.quaternion)
      flex=Math.max(flex,calf.angleTo(toe)*180/Math.PI)
      shortest=Math.min(shortest,hand.distanceTo(arm))
      if(s===0){
        const key=id+i
        if(pre.has(key))peak=Math.max(peak,wrist.angleTo(pre.get(key))*180/Math.PI)
        pre.set(key,wrist.clone())
      }
      boots++
    }
    if(f===5920&&s===0&&id==='yuji')assert.ok(pos(a.guides[0].palm.node).x>91)
    if(f===5920&&s===0&&id==='sukuna'){
       rebound=skull.x-hip.x
       assert.ok(rebound>2)
    }
   }
  }
}
console.log({boots,catches,soleError,flex,shortest,peak,lag,rebound})
assert.ok(catches===10&&boots===1840&&lag.every(x=>x>.023&&x<.112))
assert.ok(flex<50&&shortest>119&&peak<26)

