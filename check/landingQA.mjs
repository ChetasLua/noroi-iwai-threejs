import {T,point,vec} from '../src/math.js'
import {sun} from '../src/surface.js'
import {wolf} from '../src/wolf.js'
import {character} from '../src/body.js'
import {pursuit} from '../src/pursuit.js'
import {hits,crack,stamp,markers,origins} from '../src/cinder.js'
import assert from 'node:assert/strict'

const s=new T.Scene(),dog=wolf(s),a=character(s,'sukuna'),noop=()=>{}
let t
const d={crew:{dog},actor(id,center,limbs,emotion,opts){
 return a.poseAt({time:t,center,limbs,emotion,...opts})
},lens:noop,street:noop,beam:noop,contact:noop,mix:{},air:{}}
const actual=[],arcs=[],held=[],joints=new Map(),w=vec()
let count=0,end=0,slip=0,penetration=0,air=0,offset=0,minKnee=Infinity,maxWrist=0,minBridge=Infinity
for(let frame=2318;frame<2340;frame++){
 for(let k=0;k<5;k++){
   t=(frame+k/16)/60;sun.clock.value=t;pursuit(t,d);a.simulate(t)
   const pose=d.crew.fall
   const sites=markers(a)
   const i=pose.hit
   if(k===0&&i!==-1){
     const at=crack+hits[i]/60
     assert(t>=at&&t-at<1/60)
     offset=Math.max(offset,sites[i].distanceTo(pose.sites[i]))
     actual.push(i)
     arcs.push(sites[i].toArray().map(x=>+x.toFixed(3)))
     if(!process.argv.includes('--guides'))assert(sites[i].distanceTo(vec(...origins[i]))<.01,'glass launch guide '+i)
   }
   assert(pose.pieces>5)
   for(let i=0;i<2;i++){
      const g=a.guides[i],knee=point(g.shin,0,0,0),ankle=point(g.foot,0,0,0),hand=point(g.palm.node,0,82,0)
      assert(Math.abs(knee.distanceTo(ankle)-402)<.001)
      const blade=g.foot.children[0],P=blade.geometry.attributes.position
      blade.updateWorldMatrix(true,false)
      let h=Infinity
      for(let j=0;j<P.count;j++)h=Math.min(h,w.fromBufferAttribute(P,j).applyMatrix4(blade.matrixWorld).y+855)
      penetration=Math.max(penetration,-h)
      minKnee=Math.min(minKnee,knee.y+855)
      if(t>=stamp-i*.031){
         held[i]??=ankle
         slip=Math.max(slip,held[i].distanceTo(ankle))
         air=Math.max(air,h)
         end++
      }else assert(h>0,'early contact')
      for(let e of a.guides){
         const axis=point(e.shin,0,0,0),bottom=point(e.leg,0,0,0)
         minBridge=Math.min(minBridge,new T.Line3(bottom,axis).closestPointToPoint(hand,true,vec()).distanceTo(hand))
      }
      if(k===0){
       const old=joints.get(i)
       if(old)maxWrist=Math.max(maxWrist,old.distanceTo(hand))
       joints.set(i,hand)
      }
   }
   count++
 }
}
const round=x=>+x.toFixed(6)
console.log({count,actual,end,slip:round(slip),air:round(air),penetration:round(penetration),minKnee:round(minKnee),maxWrist:round(maxWrist),minBridge:round(minBridge),offset:round(offset)})
if(process.argv.includes('--guides'))console.log(JSON.stringify(arcs))
assert.deepEqual(actual,[0,1,2,3,4,5])
assert.equal(count,110)
assert(held.length===2&&end>=50&&slip<.01&&air<.01&&penetration<.01)
assert(minKnee>82&&minBridge>148&&maxWrist<89&&offset<.1)

