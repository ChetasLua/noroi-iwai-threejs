import {T,vec,point} from '../src/math.js'
import {character} from '../src/body.js'
import {wolf} from '../src/wolf.js'
import {pursuit} from '../src/pursuit.js'
import {hit} from '../src/gait.js'
import {sun} from '../src/surface.js'
import assert from 'node:assert/strict'

const scene=new T.Scene(),dog=wolf(scene),noop=()=>{},a=character(scene,'sukuna')
let t,feet=null
const d={crew:{dog},actor(id,center,limbs,emotion,opts){
 feet=opts.planted
 return a.poseAt({time:t,center,limbs,emotion,...opts})
},lens:noop,street:noop,beam:noop,contact:noop,mix:{},air:{}}
const peak={},prior={},at=o=>point(o,0,0,0),short=x=>+x.toFixed(6)
let held=0,planted=0,count=0
const high=(k,v,i)=>{
 assert(Number.isFinite(v),k)
 if(!peak[k]||peak[k].v<v)peak[k]={v:short(v),at:short(t*60),side:i}
}
function sample(q,ix){
 t=q;sun.clock.value=t
 pursuit(t,d)
 const z=d.crew.interception,dt=t-hit
 count++
 if(z){
  high('penetration',Math.max(0,-z.gap),1)
  if(dt>=-.002&&dt<=.042){high('contact',z.error,1);held++}
 }
 for(let i=0;i<2;i++){
  const g=a.guides[i]
  const shoulder=at(g.arm),elbow=at(g.fore),wrist=at(g.palm.node)
  const foot=at(g.foot),knee=at(g.shin)
  const q=g.palm.node.getWorldQuaternion(new T.Quaternion())
  high('bone',Math.max(Math.abs(shoulder.distanceTo(elbow)-303),Math.abs(wrist.distanceTo(elbow)-284),Math.abs(knee.distanceTo(foot)-402)),i)
  const tread=g.foot.children[0]
  tread.updateWorldMatrix(true,false)
  const P=tread.geometry.attributes.position
  let low=Infinity
  const pos=vec()
  for(let j=0;j<P.count;j++)low=Math.min(low,pos.fromBufferAttribute(P,j).applyMatrix4(tread.matrixWorld).y+855)
  high('soleDepth',Math.max(0,-low),i)
  if(dt<-.025){
   high('plant',Math.abs(low),i)
   high('heel',foot.distanceTo(feet[i]),i);planted++
  }
  const pts={shoulder,elbow,wrist,foot,knee},old=prior[i]
  if(!ix){
    let rates={}
    if(old){
     for(const [k,p] of Object.entries(pts)){
       rates[k]=p.clone().sub(old[k])
       if(t<37.75||t>38.66){
         high(k,rates[k].length(),i)
         if(old.rates[k])high(k+'Impulse',rates[k].distanceTo(old.rates[k]),i)
       }
     }
     high('turn',q.angleTo(old.q)*180/Math.PI,i)
     if(process.env.DEBUG &&i&&t>=37.47&&t<37.75)console.log(t*60,...['shoulder','elbow','wrist','foot','knee'].map(k=>short(rates[k].length())),short(q.angleTo(old.q)*180/Math.PI))
    }
    prior[i]={...pts,q,rates}
  }
 }
}
for(let f=2160;f<2340;f++){
 for(let i=0;i<5;i++)sample((f+i/16)/60,i)
}
console.log({count,planted,held});console.table(peak)
assert.equal(count,900)
assert(held===15&&peak.contact.v<.1,'unseated block')
assert(peak.bone.v<.0001&&peak.heel.v<.001,'stretch/dropped heel')
assert(peak.plant.v<.01&&peak.soleDepth.v<.01,'under road')
assert(peak.penetration.v<.1,'clipping')
assert(peak.elbow.v<126&&peak.turn.v<18&&peak.kneeImpulse.v<27,'arm trajectory')

