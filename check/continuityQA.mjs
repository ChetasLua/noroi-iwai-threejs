import assert from 'node:assert/strict'
import {T,vec,v,point,sin,cos} from '../src/math.js'
import {smear} from '../src/duel.js'
import {character} from '../src/body.js'
import {wolf} from '../src/wolf.js'
import {sequence} from '../src/sequence.js'
import {crossesCut} from '../src/shutter.js'
import {joinHands} from '../src/departments.js'
import {kata} from '../src/kata.js'

const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,16/9,4,250000),cast=new Map(),onStage=[]
const noop=()=>{},fx={energy:{show:noop},twin:{show:noop},shards:{show:noop}}
let t=0,tracked=0,prev=new Map(),peak=new Map(),flicks=[]
const d={scene,register:(...a)=>onStage.push(...a),cam,air:{},weather:{},crew:{reach:joinHands,trail:smear(scene),dog:wolf(scene),gag:{update:noop},plumes:noop,omens:{omen:noop,release:noop}},
   mix:{},fx,street:noop,flash:{show:noop},beam:noop,contact:noop,title:{show:noop},wing:{fly:noop},demon:{play:noop},
 lens(pos,dist,az=0,alt=0,roll=0,shake=0,fov=27){
   const target=v(pos).clone().add(vec((.47*sin(t*51)+.31*sin(t*27))*shake,(.51*cos(t*41+.23)+.31*cos(t*21))*shake,0))
   cam.position.copy(target).add(vec(dist*sin(az)*cos(alt),dist*sin(alt),dist*cos(az)*cos(alt)))
   cam.lookAt(target);cam.rotateZ(roll+shake/dist*.57*sin(36*t));cam.fov=fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
 },
 actor(id,center,pose,emotion,options){
   if(!cast.has(id))cast.set(id,character(scene,id))
   const a=cast.get(id),s=['gojo','yuji','megumi','nobara','nanami','sukuna','utahime'].indexOf(id)*2.3
   onStage.push(a)
   return a.poseAt({hands:[4,4],lean:.006*sin(2.6*t+s),nod:.009*sin(2.37*t+s),...options,time:t,center,limbs:typeof pose==='string'?kata[pose]:pose,emotion})
 }}
function angle(key,o,state){
 const q=o.getWorldQuaternion(new T.Quaternion())
 state.set(key,q)
 if(!prev.has(key))return
 const value=q.angleTo(prev.get(key))*180/Math.PI
 assert(Number.isFinite(value))
 tracked++
 const type=key.split(':')[1]
 if(!peak.has(type)||peak.get(type).value<value)peak.set(type,{value,key,t})
 if(value>65)flicks.push([+t.toFixed(3),key,+value.toFixed(1)])
}
for(let n=0;n<7200;n++){
 const time=n/60
 if(crossesCut(t,time))prev.clear()
 t=time;onStage.length=0
 sequence(t,d)
 let state=new Map()
 angle('main:camera',cam,state)
 for(let a of onStage){
   angle(a.id+':head',a.root,state)
   for(let [j,g] of a.guides.entries()){
     for(let id of ['arm','fore','leg','shin','foot'])angle(a.id+':'+id+':'+j,g[id],state)
     angle(a.id+':palm:'+j,g.palm.node,state)
   }
 }
 prev=state
}
console.log('Adjacent intra-shot camera + bone pairs:',tracked)
console.table([...peak.values()])
console.log('Steps above 65 degrees:',flicks.length,flicks.slice(0,23))
assert.ok(peak.get('camera').value<2,'Intra-shot camera step over two degrees')
assert.ok([...peak.values()].every(x=>x.value<48),'Abnormally fast limb rotation')
assert.equal(flicks.length,0)
