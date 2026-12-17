// The three moving coordinate systems here are the left shoulder, the
// head and the glasses. The grip lives on the frames, in their local mm.
import {T,PI,vec,point,alignSleeve,ease,sat,mix,sin,cos,pulse} from './math.js'
import {opticalScale} from './saltair.js'
import {bend} from './dynamics.js'
const Q=()=>new T.Quaternion()
const Z=vec(0,0,1)
const tilt=Q().setFromAxisAngle(vec(1,0,0),PI/2)
const seat=vec(43,.337,90.631),direct=vec(-.13,.99,.18).normalize()
const mounts=new WeakMap()
function fingers(p,k,loose=0,free=0){
 const r=1-k
 p.flex(.179+.037*k-.079*loose,4,1,{portrait:.961*k,webbing:k,fan:.57+.14*k,cross:{3:{splay:.071+.09*k+.141*loose*k},2:{splay:.052+.072*loose*k}},
   0:[-.08*r-.086*loose],1:[.124*k,.271*k,.104*k],
   2:[.183*k-.071*loose*k,.249*k,.168*k],3:[.122*k,.403*k,.297*k],4:[.079*loose-.337*free,-.118*loose+.137*free,.106*free,.096*loose+.104*free]})
 p.bearing.value=.683*k*(1-loose)
}
function pinch(p){
 if(!mounts.has(p)){
  fingers(p,1)
  const pad=j=>p.pad(j,87,0).lerp(p.pad(j,87,12),.5)
  const a=pad(0),b=pad(4),axis=a.clone().sub(b).normalize()
  const q=Q().setFromAxisAngle(direct,5.369*PI/8).multiply(Q().setFromUnitVectors(axis,direct))
  const w=seat.clone().sub(a.lerp(b,.5).multiplyScalar(.93/opticalScale).applyQuaternion(q))
  mounts.set(p,{q,w})
 }
 return mounts.get(p)
}

export function wornPose(t){
 // Nose pads clear the bridge before the temples move past the ear.
 const ready=ease(59.71,61.24,t)
 const slide=ease(61.173,61.621,t),high=ease(61.154,61.343,t)
 const pull=ease(61.386,62.029,t)
 const slip=ease(61.732,61.941,t),cast=ease(61.436,61.994,t)
 const pitch=.04+.0032*ready-.069*high+.183*pull+.484*slip
 const angle=new T.Euler(pitch,-.118*pull-.084*slip,.13*cast+.316*slip,'YXZ')
 const p=vec(6*slide+111*cast,-.08*ready*29+9*high-156*pull,117*slide+57*pull)
 return {p,q:Q().setFromEuler(angle)}
}
const elbow=(a,w,b)=>{
 const axis=w.clone().sub(a).normalize(),d=b.clone().sub(a)
 return d.addScaledVector(axis,-axis.dot(d)).normalize()
}
const foreQ=(b,w)=>Q().setFromUnitVectors(Z,w.clone().sub(b).normalize()).multiply(tilt)
const local=(n,v)=>n.chest.worldToLocal(v.clone())
export function unhook(n,t){
 const {palm:p,arm,fore}=n.guides[1]
 const glass=n.glasses
 const timer=Math.min(t,61.82)+.036*(1-Math.exp(-Math.max(0,t-61.82)/.036))
 const {p:pos,q:rot}=wornPose(timer)
 glass.position.copy(pos);glass.quaternion.copy(rot)
 const h=ease(60.261,61.136,t)
 if(h===0)return
 const part=1-ease(62.127,63.217,t)
 if(part===0)return
 const {q,w}=pinch(p)
 const a=arm.position,w0=p.node.position.clone(),b0=fore.position.clone()
 const q0=fore.quaternion.clone().invert().multiply(p.node.quaternion)
 const mat=glass.getWorldQuaternion(Q()).premultiply(n.chest.getWorldQuaternion(Q()).invert())
 const base=local(n,glass.localToWorld(w.clone()))
 const pole=vec(157,401,425)
 const w1=base.clone(),b1=bend(a,w1,pole,303,284,vec(1,-.6,-.4))
 const hand1=mat.clone().multiply(q)
 const q1=foreQ(b1,w1).invert().multiply(hand1)
 const u=h*part
 const swing=sin(PI*u),loose=ease(61.818,61.952,t)
 const seatLift=1-ease(60.91,61.132,t)
 const wrist=w0.clone().lerp(w1,u)
 wrist.x+=swing*(87+48*loose)
 wrist.z+=swing*(292-113*loose)
 wrist.addScaledVector(vec(.732,.116,.96).applyQuaternion(mat),65*loose*part)
 const axis=wrist.clone().sub(a).normalize()
 const carry=(w,B)=>elbow(a,w,B).applyQuaternion(Q().setFromUnitVectors(w.clone().sub(a).normalize(),axis))
 const normal=carry(w0,b0),finish=carry(w1,b1)
 const arc=Math.atan2(axis.dot(normal.clone().cross(finish)),normal.dot(finish))
 normal.applyAxisAngle(axis,arc*u)
 const b=bend(a,wrist,normal.multiplyScalar(263).add(a),303,284,vec(1,-.6,-.4))
 alignSleeve(arm,a,b);alignSleeve(fore,b,wrist)
 p.node.position.copy(wrist)
 p.node.quaternion.copy(fore.quaternion).multiply(q0.slerp(q1,u))
 fingers(p,u,Math.max(loose,seatLift)*u,ease(61.779,61.871,t)*(1-ease(61.879,62.106,t)))
}
