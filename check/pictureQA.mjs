// Lens-space separation and world-space transport of real fingertips.
import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {picture} from '../src/picture.js'
import assert from 'node:assert/strict'
const cam=new T.PerspectiveCamera(26,16/9,2,250000),parent=new T.Scene()
const names=['megumi','yuji','nobara','gojo']
const people=Object.fromEntries(names.map(id=>[id,character(parent,id)]))
let t,f
const data={actor(id,center,limbs,emotion,opt){
 return people[id].poseAt({...opt,center,limbs,time:t,emotion})
},mix:{},crew:{},air:{},lens(pos,d,y,x,r,j,fov){
 const p=vec(...pos)
 p.x+=j*(.47*Math.sin(51*t)+.31*Math.sin(27*t))
 p.y+=j*(.51*Math.cos(41*t+.23)+.31*Math.cos(21*t))
 cam.position.copy(p).add(vec(d*Math.sin(y)*Math.cos(x),d*Math.sin(x),d*Math.cos(y)*Math.cos(x)))
 cam.lookAt(p);cam.rotateZ(r+j/d*.57*Math.sin(36*t))
 cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}}
function xy(v){
 v=v.clone().project(cam)
 return new T.Vector2((1+v.x)*960,(1-v.y)*540)
}
const tally={},history=new Map()
function test(label,d,where='',min=false){
 assert(Number.isFinite(d),label)
 if(!tally[label]||(min?d<tally[label][0]:d>tally[label][0]))tally[label]=[+d.toFixed(4),f,where]
}
const at=o=>point(o,0,0,0)
function track(name,role,value){
 const id=name+role
 if(history.has(id))test(name+' step',value.distanceTo(history.get(id)),role)
 history.set(id,value)
}
for(f=6390;f<6570;f++){
 t=f/60
 picture(t,data)
 const faces=[]
 for(const [id,a] of Object.entries(people)){
  a.body.updateWorldMatrix(true,true)
  let head=at(a.root)
  for(const [other,o] of faces)test('head centre spacing',head.distanceTo(o),id+' to '+other,true)
  faces.push([id,head])
  track('head',id,head)
  for(const [k,g] of a.guides.entries()){
    const wrist=at(g.palm.node),elbow=at(g.fore),shoulder=at(g.arm)
    const axis=point(g.palm.node,0,100,0).sub(wrist)
    const who=id+' '+k
    track('wrist',who,wrist);track('elbow',who,elbow)
    test('arm length residual',Math.abs(elbow.distanceTo(shoulder)/a.body.scale.x-303),who)
    test('forearm length residual',Math.abs(elbow.distanceTo(wrist)/a.body.scale.x-284),who)
    const angle=wrist.clone().sub(elbow).angleTo(axis)*180/Math.PI
    test('wrist bend',angle,who)
    if(id==='gojo'&&k===0)test('wave angle',angle,who)
    if(!(id==='yuji'&&!k||id==='nobara'&&k||(id==='gojo'&&!k)))continue
    for(const [n,o] of g.palm.tips.entries()){
     let tip=at(o),label=who+'/'+n
     track('tip',label,tip)
     for(const [name,person] of Object.entries(people)){
       const head=at(person.root)
       test('finger to head axis',tip.distanceTo(head),label+' to '+name,true)
       for(const side of [-1,1]){
        const d=xy(tip).distanceTo(xy(point(person.root,side*33,0,64)))
        test('finger to pupil projection',d,label+' to '+name,true)
       }
     }
     if(id==='gojo'&&n<4)test('headroom',xy(tip).y,label,true)
    }
  }
 }
}
console.log(tally)
assert(tally['arm length residual'][0]<.001&&tally['forearm length residual'][0]<.001)
assert(tally['finger to pupil projection'][0]>35)
assert(tally['head centre spacing'][0]>165)
assert(tally['tip step'][0]<43)
assert(tally['elbow step'][0]<30)
assert(tally['wrist bend'][0]<75)
assert(tally['headroom'][0]>8)
assert(tally['wrist step'][0]<20)
assert(tally['head step'][0]<12)
