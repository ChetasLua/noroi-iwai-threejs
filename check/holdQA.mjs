// Exercise a paused render and resume in the middle of a wind gust, not at rest.
// Compare physical state to an uninterrupted copy, including every cloth vertex.
import assert from 'node:assert/strict'
import {T,vec} from '../src/math.js'
import {character} from '../src/body.js'
import {cast} from '../src/face.js'
import {kata} from '../src/kata.js'
function frame(a,i) {
 const t=i/60
 a.poseAt({time:t,center:[Math.sin(8*t)*140,-50*Math.cos(4*t),Math.cos(t)*146],
   nod:.083*Math.sin(2*t),turn:.175*Math.sin(5*t),limbs:kata.guard,hit:i===21?.21:0,
   emotion:{joy:.38,anger:.36,wind:2+Math.sin(t),mouth:.39}})
 a.simulate(t)
 a.body.updateWorldMatrix(true,true)
}
function state(a){
 const data=[...a.chest.matrixWorld.elements,...a.hair.material.uniforms.palette.value.image.data]
 for(const piece of a.clothSim.pieces){
   for(const n of piece.nodes)data.push(n.pos.x,n.pos.y,n.pos.z,n.prev.x,n.prev.y,n.prev.z)
 }
 assert.ok(data.every(Number.isFinite))
 return data
}
const scene=new T.Scene()
let count=0
for(const id of Object.keys(cast)){
 const a=character(scene,id),b=character(scene,id)
 for(let i=0;i<=42;i++){
   frame(a,i);frame(b,i)
   if(i===21)for(let j=0;j<5;j++)frame(b,i)
   if(i<21)continue
   const actual=state(b),reference=state(a)
   assert.equal(actual.length,reference.length)
   for(let j=0;j<actual.length;j++)assert.ok(Math.abs(actual[j]-reference[j])<1e-6,id+' physics jumps after pause '+i+' at '+j)
   count+=actual.length
 }
 scene.remove(a.body,b.body)
}
console.log('Pause/resume: '+Object.keys(cast).length+' roles; '+count+' scalar comparisons within 1e-6')
