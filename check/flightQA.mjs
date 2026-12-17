import assert from 'node:assert/strict'
import {T,point,vec,sin,cos} from '../src/math.js'
import {character} from '../src/body.js'
import {A,B,exchange} from '../src/duel.js'

const scene=new T.Scene(),cast=[character(scene,'yuji'),character(scene,'sukuna')]
const cam=new T.PerspectiveCamera(28,16/9,4,250000)
const noop=()=>{},fx={energy:{show:noop},twin:{show:noop},shards:{show:noop}}
let t,mark,ribbon
const d={cam,air:{},mix:{},fx,street:noop,flash:{show:noop},beam:noop,
 crew:{trail:{run(i,cam,time,id,p,width,gain){ribbon=Math.max(ribbon,gain)}}},
 actor(id,center,limbs,emotion,options){
  return cast[id==='yuji'?0:1].poseAt({...options,time:t,center,limbs,emotion})
 },
 lens(pos,dist,az=0,alt=0,roll=0,shake=0,fov=27){
  assert.equal(shake,0)
  cam.position.copy(pos).add(vec(dist*sin(az)*cos(alt),dist*sin(alt),dist*cos(az)*cos(alt)))
  cam.lookAt(pos);cam.rotateZ(roll);cam.fov=fov
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 },
 contact(p){mark=p}
}
function sample(time){
 t=time;mark=null;ribbon=0;d.mix={}
 exchange(t,d,t>=90)
}
const pos=node=>point(node,0,0,0)
const knuckle=g=>point(g.palm.node,0,99,0)
import {sole} from '../src/load.js'
import {backwash,soles} from '../src/sheet.js'
import {arc} from '../src/kneel.js'
const water=backwash(scene)
let low=1e4,high=0,span=0,angle=0,roll=0,peak=0,peakDrops=0
const prev=new Map()
for(let j=0;j<360;j++){
 const t=47.25+j/480
 sample(t)
 const [drops]=water.run(t)
 peakDrops=Math.max(peakDrops,drops)
 for(const [k,a] of cast.entries())for(const [i,g]of a.guides.entries()){
  const toe=sole(g.foot),y=toe.y+855
  low=Math.min(low,y);high=Math.max(high,y)
  const v=vec(0,-1,0).applyQuaternion(g.shin.quaternion).applyQuaternion(g.foot.quaternion.clone().invert())
  angle=Math.max(angle,Math.acos(Math.min(1,v.y))*180/Math.PI)
  if(!k)assert.ok(Math.abs(y)<.0001,'lost support '+t+' '+i+' '+y)
  if(y>.001){prev.delete(g);continue}
  const axis=point(g.foot,0,0,1).sub(pos(g.foot)).normalize()
  const tilt=-Math.asin(axis.y)
  axis.y=0;axis.normalize()
  const print=pos(g.foot).addScaledVector(axis,146-arc(Math.max(0,tilt)))
  print.y=-855
  if(prev.has(g))roll=Math.max(roll,prev.get(g).distanceTo(print))
  prev.set(g,print)
 }
}
for(const [n,id] of [0,1,1,0].entries()){
 const [at,x,z]=soles[n]
 sample(at)
 const p=sole(cast[1].guides[id].foot)
 span=Math.max(span,p.distanceTo(vec(x,-855,z)))
 sample(at+(n>1?-.006:.006))
 const q=sole(cast[1].guides[id].foot)
 assert(q.y>-854.95,'early or late contact '+JSON.stringify({at,id,q}))
}
console.log({samples:360,peakDrops,low,high,angle,span,roll})
assert.ok(low>-.001&&high>595&&angle<39&&peakDrops>144&&span<.01&&roll<.001)
