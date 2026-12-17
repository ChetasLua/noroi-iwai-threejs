import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {lookout} from '../src/lookout.js'
import {kata} from '../src/kata.js'
import assert from 'node:assert/strict'
const cast={},scene=new T.Scene(),cam=new T.PerspectiveCamera(29,16/9,1,50000)
let t,peak={},prev=new Map(),minGap=Infinity,braces=0,feet=0
const d={weather:{},crew:{},mix:{},actor(id,center,limbs,emotion,opts){
 const a=(cast[id]??=character(scene,id))
 return a.poseAt({time:t,center,limbs:typeof limbs==='string'?kata[limbs]:limbs,emotion,...opts})
},lens(c,d,az,alt,r){
 const p=vec(...c)
 cam.position.copy(p).add(vec(d*Math.sin(az)*Math.cos(alt),d*Math.sin(alt),d*Math.cos(az)*Math.cos(alt)))
 cam.lookAt(p);cam.rotateZ(r);cam.updateMatrixWorld()
}}
function high(k,v,id){
 assert(Number.isFinite(v))
 if(!peak[k]||peak[k].v<v)peak[k]={v:+v.toFixed(6),t:+t.toFixed(4),id}
}
const at=o=>point(o,0,0,0)
for(let i=1260;i<1440;i++){
 t=i/60
 const c=lookout(t,d),hands=[]
 for(const a of c){
   a.simulate(t)
   for(const [j,g] of a.guides.entries()){
     const {palm:p,arm,fore,shin,leg,foot}=g
     const id=a.id+j
     const q=p.node.getWorldQuaternion(new T.Quaternion())
     const w=at(p.node),b=at(fore),C=at(foot)
     high('upper',Math.abs(at(arm).distanceTo(b)/a.body.scale.x-303),id)
     high('fore',Math.abs(w.distanceTo(b)/a.body.scale.x-284),id)
     high('heel',Math.abs(point(foot,0,-74,0).y+855),id)
     high('ankle',C.distanceTo(a.ledge.planted[j]),id);feet++
     high('shin',Math.abs(C.distanceTo(at(shin))/a.body.scale.x-402),id)
     if(a.ledge.palms){
       high('palm',Math.abs(a.ledge.palms[j]),id)
       braces++
     }
     const last=prev.get(id)
     if(last){
       high('elbow',b.distanceTo(last.b),id)
       high('wrist',w.distanceTo(last.w),id)
       high('turn',180/Math.PI*q.angleTo(last.q),id)
       high('knee',at(shin).distanceTo(last.k),id)
     }
     prev.set(id,{w,b,k:at(shin),q})
     const axis=w.clone().sub(b).normalize()
     high('bend',180/Math.PI*axis.angleTo(vec(0,1,0).applyQuaternion(q)),id)
     hands.push({w:a.id,b,wrist:w,palm:point(p.node,0,74,0)})
   }
 }
 const y=cast.yuji,H=at(y.root),p=y.guides[1].palm
 const tip=p.node.localToWorld(p.pad(0))
 if(i>=1311&&i<=1397){
  const pa=tip.clone().project(cam),pb=H.clone().project(cam)
  const clear=Math.hypot((pa.x-pb.x)*960,(pa.y-pb.y)*540)
  high('sign vs head screen',-clear)
 }
 for(const [k,a] of hands.entries())for(const b of hands.slice(k+1)){
   if(a.w===b.w)continue
   high('elbow crowding',-a.b.distanceTo(b.b),a.w+' vs '+b.w)
   for(const x of [a.wrist,a.palm])for(const y of [b.wrist,b.palm])high('hands',-x.distanceTo(y),a.w+' vs '+b.w)
 }
}
console.table(peak)
console.log(feet,braces)
assert.equal(feet,1800)
assert.equal(braces,360)
for(const k of ['shin','fore','upper','ankle','heel','palm'])assert(peak[k].v<.01,k)
assert(peak['sign vs head screen'].v< -90)
assert(peak.turn.v<=23)
assert(peak.bend.v<75)
assert(peak.elbow.v<=40&&peak.knee.v<=28)
assert(peak['elbow crowding'].v< -124&&peak.hands.v< -88)
