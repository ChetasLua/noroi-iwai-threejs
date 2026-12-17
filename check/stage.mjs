// Geometry-only stage for single-actor measurements; no GL, renderer or image input.
import {T,vec,v,point,sin,cos,sat,ease} from '../src/math.js'
import {smear} from '../src/duel.js'
import {character} from '../src/body.js'
import {wolf} from '../src/wolf.js'
import {sequence} from '../src/sequence.js'
import {joinHands} from '../src/departments.js'
import {kata} from '../src/kata.js'

const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,16/9,4,250000),cast=new Map(),onStage=[]
const noop=()=>{},fx={energy:{show:noop},twin:{show:noop},shards:{show:noop}}
let t=0
const d={scene,register:(...a)=>onStage.push(...a),cam,air:{},weather:{},crew:{reach:joinHands,trail:smear(scene),dog:wolf(scene),gag:{update:noop},plumes:noop,omens:{omen:noop,release:noop}},
   mix:{},fx,street:noop,flash:{show:noop},beam:noop,contact:noop,title:{show:noop},wing:{fly:noop},demon:{play:noop},
 lens(pos,dist,az=0,alt=0,roll=0,shake=0,fov=27){
   const target=v(pos).clone().add(vec((.47*sin(t*51)+.31*sin(t*27))*shake,(.51*cos(t*41+.23)+.31*cos(t*21))*shake,0))
   cam.position.copy(target).add(vec(dist*sin(az)*cos(alt),dist*sin(alt),dist*cos(az)*cos(alt)))
   cam.lookAt(target);cam.rotateZ(roll+shake/dist*.57*sin(36*t));cam.fov=fov
   cam.near=sat(dist*.004,1.4,38)
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   d.mix.near=cam.near;d.mix.sharp=dist-(dist<210?0:29)
   d.mix.aperture=.87*(1.-ease(741,4810,dist))+.095*ease(6100,3200,dist)
 },
 actor(id,center,pose,emotion,options){
   if(!cast.has(id))cast.set(id,character(scene,id))
   const a=cast.get(id),s=['gojo','yuji','megumi','nobara','nanami','sukuna','utahime'].indexOf(id)*2.3
   onStage.push(a)
   return a.poseAt({hands:[4,4],lean:.006*sin(2.6*t+s),nod:.009*sin(2.37*t+s),...options,time:t,center,limbs:typeof pose==='string'?kata[pose]:pose,emotion:{wind:.4,y:.21*sin(4*t+s),x:.23*sin(5.2*t+s),...emotion}})
 }}

export function evaluate(at){
 t=at;onStage.length=0;d.crew.orbits=null;d.mix={};d.air={}
 sequence(t,d)
 scene.updateMatrixWorld(true)
 const loc=p=>{const {x,y,z}=p.clone().project(cam);return [Math.round((1+x)*960),Math.round((1-y)*540)]}
 return {...d,cast:onStage,loc}
}
