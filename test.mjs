import assert from 'node:assert/strict'
import {T,vec,cos,sin,point} from './src/math.js'
import {A,B,gait} from './src/duel.js'
import {kata} from './src/kata.js'
import {character} from './src/body.js'
import {cast} from './src/face.js'
import {wheel} from './src/wheel.js'
import {wolf} from './src/wolf.js'
import {bend} from './src/dynamics.js'
import {chibi} from './src/chibi.js'
import {readFileSync,readdirSync} from 'node:fs'

const scene=new T.Scene(),finite=(a,s)=>assert.ok(a.every(Number.isFinite),s)
let triangles=0
function validate(root) {
 root.updateWorldMatrix(true,true)
 root.traverse(o=>{
   finite(o.matrixWorld.elements,'non-finite joint '+o.name)
   if(!o.geometry)return
   for(const [key,attribute] of Object.entries(o.geometry.attributes))finite(attribute.array,o.name+' '+key)
   triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
 })
}
for(let d of [0,5,67,203,412,521,580,902]){
 const a=vec(),c=vec(d,0,0),b=bend(a,c,vec(23,25,13),303,284,vec(1,-1,0))
 assert.ok(Math.abs(a.distanceTo(b)-303)<.0001)
 assert.ok(Math.abs(b.distanceTo(c)-284)<.0001)
}
for(const id of Object.keys(cast)){
 let actor=character(scene,id)
 const buffer=actor.hair.material.uniforms.palette.value.image.data
 let rest,initial=0,diff=0
 for(let i=0;i<=80;i++){
  let t=i/60
  const x=60*sin(5*t),ease=i>30?1:0
  actor.poseAt({time:t,center:[x,-61,0],limbs:gait(t,false),hands:[0,4],turn:.383*sin(4*t),nod:.082*cos(2*t),
   lean:.05*sin(3*t),emotion:{wind:1.82*ease,anger:.34,joy:.71,mouth:t*.61,blindfold:false,shut:i===55?1:.08},
   planted:[vec(-150,-781,0),vec(150,-781,0)]})
  actor.simulate(t)
  eachFoot(actor)
  finite(buffer,id+' hair')
  if(i===0){rest=buffer.slice();initial=actor.hair.geometry.drawRange.count}
  else for(let j=0;j<buffer.length;j++)diff=Math.max(diff,Math.abs(rest[j]-buffer[j]))
  for(const piece of actor.clothSim.pieces)for(const n of piece.nodes)finite(n.pos.toArray(),id+' drape')
 }
 assert.ok(diff>.05,id+' hair simulation did not change')
 if(id==='gojo'){
  actor.poseAt({limbs:kata.seal,time:2,emotion:{blindfold:true,wind:.8}});actor.simulate(2)
  assert.ok(actor.blindfold.visible)
  assert.notEqual(initial,actor.hair.geometry.drawRange.count)
 }
 validate(actor.body)
 console.log(id,buffer.length/8,'hair joints /',actor.clothSim.pieces.length,'cloth meshes / finite')
 scene.remove(actor.body)
}
function eachFoot(actor){
 for(let i of [0,1])assert.ok(point(actor.guides[i].foot,0,0,0).distanceTo(vec(i?150:-150,-781,0))<.0002,'locked shoe')
}
const giant=wheel(scene),dog=wolf(scene),nap=chibi(scene)
for(let i=0;i<90;i++){
 const t=i/60
 giant.play(t,{roar:t/2,swipe:t/1.5})
 dog.update(t,.94,1)
 nap.update(112+t,true)
}
validate(giant.actor);validate(dog.root);validate(nap.root)
for(let [time] of [...A,...B])assert.equal(time*120,Math.round(time*120))
const files=readdirSync('src',{recursive:true}).filter(f=>f.endsWith('.js'))
for(const f of files){
 const src=readFileSync('src/'+f,'utf8')
 assert.ok(!/\b(?:GLTFLoader|TextureLoader|FileLoader|ImageLoader|AudioLoader|FontLoader|fetch|XMLHttpRequest)\b/.test(src),'External media call in '+f)
}
console.log('Validated',Object.keys(cast).length,'actors + wheel, wolf, sleepers;',Math.round(triangles),'mesh triangles incl. alternates;',A.length+B.length,'half-frame-grid combat cues')

