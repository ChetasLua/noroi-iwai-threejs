import {strict as assert} from 'node:assert'
import {T,vec,point} from '../src/math.js'
import {wolf} from '../src/wolf.js'
import {pursuit,travel} from '../src/pursuit.js'
import {character} from '../src/body.js'
import {samples,crossesCut,openFraction} from '../src/shutter.js'

const scene=new T.Scene(),dog=wolf(scene),man=character(scene,'sukuna')
let count=0,maxSlip=0,maxSink=0,peak=0,stanceTop=-1e6,stanceLow=1e6,which='',height=-1e6
const none=()=>{},data={crew:{dog},lens:none,street:none,contact:none,beam:none,mix:{},air:{},
 actor(id,center,limbs,emotion,options){
    man.poseAt({time:time,center,limbs,emotion,...options})
    return man
 }}
let last=[],oldRot=[],time=0
for(let i=0;i<720;i++){
 time=33+i/120
 if(time>=37.75&&time<38.633){last=[];oldRot=[];continue}
 pursuit(time,data)
 dog.root.updateMatrixWorld(true)
 const pos=dog.torso.stance.map(({stance,foot},k)=>{
    const p=point(foot,0,-.276,.1)
    assert.ok(p.toArray().every(Number.isFinite))
    maxSink=Math.max(maxSink,-855-p.y)
    if(time>=37.5&&time<37.57)height=Math.max(height,p.y+855)
    if(stance){
      stanceTop=Math.max(stanceTop,p.y);stanceLow=Math.min(stanceLow,p.y)
      if(last[k]){count++;maxSlip=Math.max(maxSlip,p.distanceTo(last[k]))}
      return p
    }
    return null
 })
 last=pos
 const rot=[]
 let j=0
 dog.root.traverse(o=>{
   if(!o.isGroup)return
   if(oldRot[j]){
     const angle=o.quaternion.angleTo(oldRot[j])*180/Math.PI
     if(angle>peak){peak=angle;which='group '+j+' at '+time}
   }
   rot.push(o.quaternion.clone());j++
 })
 oldRot=rot
 if(time>=36&&time<=37.53){
    for(const g of man.guides)assert.ok(Math.abs(point(g.foot,0,0,0).y+781)<.01,'unplanted guard at '+time)
 }
}
let exposures=0
for(let n=0;n<7200;n++){
 const t=n/60,m=samples(t)
 exposures+=crossesCut(t,t+openFraction(t)/60)?1:m
}
const a=travel(36-.000001),b=travel(36+.000001)
assert.ok(Math.abs(a.x-b.x)<.007&&Math.abs(a.cycles-b.cycles)<.00001,'phase discontinuity')
console.log({count,maxSlip,stanceLow,stanceTop,maxSink,height,peak,which,exposures})
assert(count>220&&maxSlip<.001&&maxSink<1&&height>600&&peak<18)

