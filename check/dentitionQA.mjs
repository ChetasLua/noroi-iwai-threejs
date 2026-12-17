// Runtime gum and dental rig. The tongue probe repeats precisely the
// GPU lift, lateral swing and forward tip displacement before the hinge.
import {strict as assert} from 'node:assert'
import {T,vec,sin,ease} from '../src/math.js'
import {wolf} from '../src/wolf.js'
import {pursuit} from '../src/pursuit.js'
import {gap} from './envelope.mjs'
import {layer} from './exterior.mjs'

const scene=new T.Scene(),dog=wolf(scene),idle=()=>{}
const stage={crew:{dog},actor:idle,lens:idle,street:idle,beam:idle,contact:idle,mix:{sharp:0},air:{}}
const mesh=name=>dog.head.getObjectByName(name)
const tip=mesh('Tongue')
const moved=tip.geometry.clone(),cloud=new T.Mesh(moved,tip.material)
const p=vec(),axis=vec()
const rows=['Upper dentition','Lower dentition'].map(n=>{
  const m=mesh(n),{position}=m.geometry.attributes
  return m.userData.ranges.map(({s,i,first,last,offset,end})=>{
    const g=new T.BufferGeometry()
    g.setIndex(Array.from(m.geometry.index.array.slice(offset,end),x=>x-first))
    g.setAttribute('position',new T.BufferAttribute(position.array.slice(3*first,3*last),3))
    return {s,i,id:n[0]+s+'-'+i,m,part:new T.Mesh(g,m.material)}
  })
})
const problems={}
let comparisons=0,resolves=0,probes=0,t=0
function test(a,b){
   comparisons++
   if(!a.box.intersectsBox(b.box))return
   const safe=gap(a.set,b.set,axis.subVectors(b.at,a.at),2)
   if(safe>0)return
   resolves++
   let found=false
   a.touch(b,at=>{
      if(found)return;found=true
      const id=a.key+'/'+b.key
      if(!problems[id])problems[id]=[t*60,0,t*60]
      problems[id][1]++
      problems[id][2]=t*60
   })
}
const deform=(t,mouth)=>{
 const bind=tip.geometry.attributes.position,A=moved.attributes.position
 for(let i=0;i<bind.count;i++){
    p.fromBufferAttribute(bind,i)
    const lift=mouth*ease(.269,1.164,p.z)
    p.y+=lift*(.106+.048*sin(8.4*t-3.1*p.z)+.92*p.x*p.x+.113*ease(1.,1.234,p.z)+.074*sin(8.*p.z-1.9*t)*p.x)
    p.x+=.054*lift*sin(5.46*t-2.9*p.z)*ease(.608,1.079,p.z)
    p.x*=1-.082*Math.exp(-(((p.z-.773)/.363)**2))
    p.z+=.063*lift
    A.setXYZ(i,p.x,p.y,p.z)
 }
 cloud.matrixWorld.copy(tip.matrixWorld)
}
const step=Number(process.argv[2]||.25)
for(let i=1980;i<2340;i+=step){
 t=i/60
 if(t>=37.75&&t<38.633)continue
 pursuit(t,stage)
 dog.root.updateMatrixWorld(true)
 const mouth=tip.material.uniforms.mouth.value
 assert.ok(mouth>0&&mouth<1.43)
 deform(t,mouth)
 const tongue=layer('tongue',cloud)
 const [top,low]=rows.map(row=>row.map(({part,id,m})=>{
    part.matrixWorld.copy(m.matrixWorld)
    return layer(id,part)
 }))
 // Each arch is a rigid group; relative tooth separation can be
 // measured once. The swing through the opposite row cannot.
 for(const row of [top,low]){
    if(!probes)for(let j=0;j<row.length;j++)for(let k=0;k<j;k++)test(row[j],row[k])
    for(const tooth of row)test(tooth,tongue)
 }
 for(const a of top)for(const b of low)test(a,b)
 probes++
}
console.log({probes,comparisons,resolves,problems})
assert.equal(Object.keys(problems).length,0)
