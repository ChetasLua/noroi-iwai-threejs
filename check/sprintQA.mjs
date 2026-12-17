import {sun} from '../src/surface.js'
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
const [a]=cast
let count=0,welt,last,peakStep=0,peakTurn=0,peakMotion=0,peakGap=0,maxEdge=0,minSpread=Infinity,peakJitter=0,maxJump=0
a.chest.traverse(obj=>{if(obj.userData.welt)welt=obj.userData.welt})
assert(welt&&welt.pins.length===2)
const hist=[]
for(let i=2340;i<2376;i++){
 for(let j=0;j<5;j++){
   const test=(i+j*.0625)/60
   sun.clock.value=test
   sample(test)
   a.simulate(test)
   assert(Number.isFinite(welt.turn+welt.offset+welt.motion.length()))
   peakGap=Math.max(peakGap,welt.offset);peakMotion=Math.max(peakMotion,welt.motion.length())
   peakTurn=Math.max(peakTurn,welt.turn)
   const frame=welt.pins.map(p=>p.pin.quaternion.clone())
   if(last)for(let k=0;k<2;k++)peakStep=Math.max(peakStep,last[k].angleTo(frame[k])*180/Math.PI)
   last=frame
   const gaze=[-1,1].map(s=>point(a.root,s*33,1,65).project(cam))
   for(const q of gaze)maxEdge=Math.max(maxEdge,Math.abs(q.x),Math.abs(q.y))
   minSpread=Math.min(minSpread,Math.abs(gaze[0].x-gaze[1].x)*960)
   if(!j){
      const m=gaze[0].clone().lerp(gaze[1],.5).multiply(vec(960,540,0))
      const u={m}
      if(hist.length){
        u.step=m.clone().sub(hist.at(-1).m)
        maxJump=Math.max(maxJump,u.step.length())
        if(hist.length>1)peakJitter=Math.max(peakJitter,u.step.distanceTo(hist.at(-1).step))
      }
      hist.push(u)
   }
   count++
 }
}
console.log({count,peakStep,peakTurn,peakMotion,peakGap,maxEdge,minSpread,peakJitter,maxJump})
assert.equal(count,180)
assert(peakMotion>2&&peakStep<12&&peakGap<.0001)
assert(maxEdge<.8&&minSpread>91&&maxJump<38&&peakJitter<9)

