// A knee that receives a fingertip on the way past will read as a
// second impact. Confirm actual garment clearance through the reach.
import assert from 'node:assert/strict'
import {evaluate} from './stage.mjs'
import {collect,buffer,gap} from './envelope.mjs'
import {sun} from '../src/surface.js'
import {draping} from './weave.mjs'
import {skin,meshGap} from './tangency.mjs'
import {point,vec} from '../src/math.js'
const U=buffer(),P=buffer(),axis=vec(-1,-122,-1)
const low=[Infinity,Infinity,Infinity]
let n=0,wrist=0
for(let f=5704;f<=5749;f++)for(let phase=0;phase<5;phase++){
  const t=f/60+phase/960
  sun.clock.value=t
  const k=evaluate(t).cast.find(a=>a.id==='sukuna'),g=k.guides[0]
  k.simulate(t);k.body.updateWorldMatrix(true,true)
  const foot=draping(g)
  const parts=[g.arm.children[0],g.fore.children[0],g.palm.mesh]
  collect(P,...foot)
  for(const [i,m] of parts.entries()){
   let v=gap(collect(U,m),P,axis,115)
   if(v<=2)v=meshGap(skin(m),skin(...foot)).gap
   assert.ok(v>.01,JSON.stringify({f,t,v,i}))
   low[i]=Math.min(low[i],v)
  }
  let dir=point(g.fore,0,0,0),axisF=point(g.palm.node,0,0,0).sub(dir),reach=point(g.palm.node,0,90,0).sub(point(g.palm.node,0,0,0))
  wrist=Math.max(wrist,180/Math.PI*axisF.angleTo(reach));n++
}
assert.ok(n===230&&wrist<43)
console.log({n,low,wrist})
