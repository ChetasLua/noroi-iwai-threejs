// The meshes can miss by > 10mm but still seem to collide in projection.
// Measure actual negative space on the film camera during the first spin.
import {T,vec,point} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {section} from './wingspan.mjs'
import {gap} from './envelope.mjs'
import {pressedPanels} from './weave.mjs'
import {openFraction} from '../src/shutter.js'
import {sun} from '../src/surface.js'
import assert from 'node:assert/strict'
function project(cam,name,...meshes){
 const {set:a}=section(name,...meshes)
 const mat=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
 const p=vec(),mid=vec()
 for(let i=0;i<a.n;i+=3){
   p.fromArray(a.v,i).applyMatrix4(mat)
   p.set(p.x*960+960,-p.y*540+540,0)
   p.toArray(a.v,i)
   mid.add(p)
 }
 return {a,mid:mid.multiplyScalar(3/a.n)}
}
const axis=vec()
let checks=0,shutters=0,maxReach=0
const lowest={}
function separation(name,f,first,last){
 for(const a of first)for(const b of last){
    const g=gap(a.a,b.a,axis.subVectors(b.mid,a.mid),30)
    if(!lowest[name]||g<lowest[name][0])lowest[name]=[+g.toFixed(4),f]
    ++checks
 }
}
for(let i=2468;i<2514;i++)for(let k=0;k<5;k++){
 const f=i+k*openFraction(i/60)/4,t=f/60
 sun.clock.value=t
 const {cast,cam}=evaluate(t)
 for(const a of cast){a.simulate(t);a.body.updateWorldMatrix(true,true)}
 const [y,s]=['yuji','sukuna'].map(id=>cast.find(o=>o.id===id))
 for(const g of y.guides){
   maxReach=Math.max(maxReach,point(g.arm,0,0,0).distanceTo(point(g.palm.node,0,0,0)))
 }
 const panels=(g,m)=>pressedPanels(g).map((x,i)=>project(cam,m+i,x))
 const right=panels(s.guides[0],'s')
 for(const [j,g] of y.guides.entries()){
   separation('boot'+j,f,[project(cam,'foot'+j,...g.foot.children)],right)
   separation('leg'+j,f,panels(g,'y'+j),right)
 }
 if(i>=2492&&i<2512){
    const fore=y.guides.map((g,k)=>project(cam,'sleeve'+k,g.fore.children[0]))
    const palm=s.guides.map((g,k)=>project(cam,'guard'+k,g.palm.mesh))
    separation('arm',f,fore,palm)
 }
 shutters++
}
console.log({shutters,checks,maxReach,lowest})
assert.ok(maxReach<584)
for(const v of Object.values(lowest))assert.ok(v[0]>21,'projected shoulder or boot overlap '+v)
