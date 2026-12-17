import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {timeCheck} from '../src/overtime.js'
import {samples,crossesCut} from '../src/shutter.js'
import assert from 'node:assert/strict'
const n=character(new T.Scene(),'nanami')
let t=18,f,camera
const d={crew:{},mix:{},street:()=>{},lens(target,d,az=0,alt=0){
 camera=vec(Math.sin(az)*Math.cos(alt),Math.sin(alt),Math.cos(alt)*Math.cos(az))
},actor(id,center,limbs,emotion,opts){return n.poseAt({time:t,center,limbs,emotion,...opts})}}
let peak={},previous,active=0,read=0
function check(k,v){
 assert(Number.isFinite(v))
 if(peak[k]===undefined||v>peak[k].v)peak[k]={v:+v.toFixed(6),t:+t.toFixed(5)}
}
const deg=180/Math.PI
for(f=1080;f<1260;f++){
 const num=samples(f/60),span=num===5?.25:.168
 for(let i=0;i<(crossesCut(f/60,(f+span)/60)?1:num);i++){
   t=(f+span*i/(num-1))/60
   const a=timeCheck(t,d)
   a.watch.userData.overtime=19.125
   a.simulate(t)
   const {roll,cos,normal,aim}=n.timeCheck
   if(t>18.846&&t<19.623){
     read++
     check('obliquity from eyes',deg*Math.acos(cos))
     check('obliquity from insert',deg*Math.acos(camera.dot(normal)))
   }
   const g=a.guides[1],w=point(g.palm.node,0,0,0),e=point(g.fore,0,0,0),s=point(g.arm,0,0,0)
   check('shoulder length error',Math.abs(e.distanceTo(s)-303))
   check('forearm length error',Math.abs(w.distanceTo(e)-284))
   check('mount',Math.abs(aim.distanceTo(point(n.watch.parent,0,0,0))-37))
   const axis=g.palm.node.getWorldQuaternion(new T.Quaternion())
   active++
   if(i>0)continue
   if(previous){
     check('elbow',e.distanceTo(previous.e))
     check('watch',aim.distanceTo(previous.aim))
     check('wrist angle step',deg*axis.angleTo(previous.axis))
     check('forearm roll step',deg*Math.abs(roll-previous.roll))
   }
   previous={e,aim,axis,roll}
 }
}
console.log(active,read,peak)
assert(read>=92&&peak['obliquity from eyes'].v<=21&&peak['obliquity from insert'].v<=32)
assert(peak['forearm roll step'].v<=12&&peak['wrist angle step'].v<=21&&peak['elbow'].v<=43)
assert(peak['shoulder length error'].v<.005&&peak['forearm length error'].v<.005&&peak.mount.v<.005)
