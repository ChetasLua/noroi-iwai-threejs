// Cheek cover in head-local mm. Probe an oblique projection of the same
// nose, jaw and cheek profile used by the skull. Unlike a +Z height field,
// this wraps around the side of the face under the first two fingertips.
import {T,vec,point,sin,mix,ease,pulse,PI} from './math.js'
import {posedCheek} from './cheekPlane.js'
import {sun} from './surface.js'
export const catchField=posedCheek
export function cover(t,y,slap){
 y.cover=null
 if(!slap)return
 const hand=y.guides[1],H=y.root
 const line=H.getWorldQuaternion(new T.Quaternion())
 const jolt=pulse(t,13.397,.061)
 const light=sin(PI*slap)
 const handOn=H.localToWorld(vec(116,-147,86))
 const fingers=vec(-.51,.848,.13).normalize().applyQuaternion(line)
 const dorsal=vec(.62,.16,.84).normalize().applyQuaternion(line)
 const arc=vec(38,11,61).multiplyScalar(light*slap)
 const pole=point(y.chest,318+114*light,282,252)
 pole.lerp(point(hand.fore,0,0,0),1-slap)
 const palm=hand.palm
 hand.reach(handOn,pole,fingers,dorsal,slap,.08,{offset:arc,turn:slap})
 const hold=ease(.28,.933,slap)
 const set=[.239,.214,.36,.551]
 const params={portrait:hold,fan:1-.728*hold,4:[-.167*hold,-.31*hold,-.19*hold,.176*hold]}
 for(let k=0;k<4;k++)params[k]=[hold*set[k],hold*.010*jolt,-hold*.081]
 palm.flex(mix(.112,.035,slap),4,1,params)
 if(slap>.7){
   const sheet=catchField(y),weight=ease(.928,1,slap)
   let contacts=palm.contact(sheet)
   const paint=y.pose.coverDab.value
   const local=H.matrixWorld.clone().invert()
   const stamp=()=>{
      for(let k=0;k<3;k++){
         const center=contacts.pads[k].clone().applyMatrix4(local)
         const pressed=ease(2.2,.22,contacts.gaps[k])
         paint[k].set(...center.toArray(),weight*pressed*(k===2?.464:1))
      }
      sheet.press()
   }
   stamp()
   // Approach along the true phalanx arc. First seat the distal pad;
   // then reproject the pressure rim in oblique coordinates. No joint
   // correction is fed into the next sample or into the other hand.
   const want=.112-.071*jolt
   if(weight)for(let pass=0;pass<5;pass++){
      contacts=palm.contact(sheet)
      for(let k=0;k<3;k++){
        const target=k===2?.627:want
        const e=contacts.gaps[k]-target
        const trim=(k===2?Math.min(e,0):e)*(k===0?.0126:.0124)
        params[k][0]+=weight*.021*Math.tanh(trim/.021)
      }
      palm.flex(mix(.112,.035,slap),4,1,params)
      contacts=palm.contact(sheet)
      if(pass===1)stamp()
   }
   contacts=palm.contact(sheet)
   y.pose.coverAir.value=ease(.7,.927,slap)
   y.pose.pressLine.value.copy(sun.L.value).applyQuaternion(line.clone().invert())
   y.cover={t,slap,sheet,...contacts}
 }
}
