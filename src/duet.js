import {T,vec,ease,pulse,sin,cos,point} from './math.js'
import {sun,light} from './surface.js'
import {character} from './duetBody.js'
import {cradle} from './cradle.js'
import {manifold} from './pads.js'
import {press} from './daylight.js'
import {radius,raw} from './face.js'

import {garden} from './branches.js'
import {group, mix} from './math.js'
import {handheld,creep} from './motion.js'
const rest=[219,187,-26,217,-73,34,133,-386,32,148,-779,1]
function pose(a,t,s,center,face,settings){
 return a.poseAt({time:t,center,limbs:[rest,rest],hands:[4,4],
   lean:.006*sin(2.6*t+s),nod:.009*sin(2.37*t+s),...settings,
   emotion:{wind:.4,y:.21*sin(4*t+s),x:.23*sin(5.2*t+s),...face}})
}
const bell=(a,b)=>Math.exp(-a*a-b*b)
export function cheek(a,x=54,y=-43,q=1){
 const z=raw(x,y,a.m)
 const mark=bell((x-54)/12.5,(y+43)/8.5)*ease(20,37,z)*q
 const pad=bell((x-51)/20,(y+39)/14)*q
 const joy=a.pose.joy.value
 const pull=bell((Math.abs(x)-22)/12,(y+64)/7)*joy*ease(25,52,z)
 return vec(x+.75*pad-3.42*mark+Math.sign(x)*3*pull,y+.95*pad-.56*mark+1.98*pull,z+.71*pad-2.35*mark)
}
export function mouth(b,x=0,y=-63,q=1){
 const z=raw(x,y,b.m)
 const gather=bell(x/18,(y+63)/8)*ease(41,59,z)*q
 const pull=bell((Math.abs(x)-22)/12,(y+64)/7)*b.pose.joy.value*ease(25,52,z)
 return vec((x+Math.sign(x)*3*pull)*(1-.26*gather),y-.58*gather+1.98*pull,z+gather*(3.31+.46*cos(1.22*(y+63))))
}
function mark(a,b,u,q){
 const c=a.root.localToWorld(cheek(a,54,-43,q))
 const m=b.root.localToWorld(mouth(b,0,-63,q))
 b.body.position.addScaledVector(c.sub(m),u)
}
// The rest pose was sculpted with the hand on the cheek. Bind both
// contact fields once. All subsequent positioning is driven by the faces,
// not by a screen-space target or the remembered location of a jacket.
function pair(a,b,t,bind=false){
  const k=(t-109.5)/3,u=ease(109.74,110.83,t)*ease(112.39,111.567,t),contact=press(t),inhale=pulse(t,110.31,.221),recoil=pulse(t,110.939,.166)
  sun.cheekLoad.value=contact
  const settle=ease(110.96,111.427,t)*ease(112.35,111.61,t)
  const offer=ease(109.91,110.67,t)*ease(112.32,111.62,t)
  pose(a,t,0,[-95-6*recoil+5*settle,3.4*inhale-2*settle,0],{
    fire:.279*u,joy:.195+.29*k+.09*settle,shut:pulse(t,110.79,.072)+.12*pulse(t,109.73,.173)+.2*settle+.85*pulse(t,112.06,.06),wind:.74,x:6.56*offer+(1-offer)*(5.1+1.76*inhale),y:-1.07-.85*inhale,
    blush:.71*ease(110.29,111.12,t),roll:-.054*u-.049*recoil+.022*settle-.041*inhale},
    {turn:.023+.093*offer-.088*recoil-.041*settle+.171*(1-offer),nod:.026*u-.051*inhale+.047*settle,bank:.015*recoil})
  pose(b,t,13.8,[313-10*offer,20+28*u+5.7*inhale,29+16*offer],{
    shut:.174+.826*ease(109.898,110.671,t)-.58*ease(111.93,112.27,t)+.5*pulse(t,112.4,.05),x:-3.4*(1-u),y:-1.25*(1-u),joy:.353-.288*contact+.132*settle,wind:.637+.17*offer,
    blush:.43+.233*offer,roll:.029*offer+.047*settle},
    {yaw:-1.19-.095*u,lean:.132+.054*u+.03*inhale,nod:-.151-.53*u-.045*settle,turn:-.017-.009*offer})
  // The free head inclines first; the last approach is along the outward
  // normal of the cheek, so that the nose cannot lead the lip into the skin.
  const align=bind?1:ease(109.656,110.6,t)*ease(112.41,111.79,t)
  const rel=new T.Quaternion().setFromEuler(new T.Euler(-.558,-1.735,-.347,'YXZ'))
  const parent=b.root.parent.getWorldQuaternion(new T.Quaternion()).invert()
  b.root.quaternion.slerp(parent.multiply(a.root.getWorldQuaternion(new T.Quaternion())).multiply(rel),align)
  const bring=ease(109.74,110.83,t)*ease(112.39,111.567,t)
  mark(a,b,bring,contact)
  return {settle,contact,bring}
}
function bindDuo(scene){
 const root=group(scene), a=character(root,'gojo'),b=character(root,'utahime')
 const gardenSet=garden(root)
 const time=111.1
 for(let j=12;j>=0;j--){
   const t=time-j/60
   pair(a,b,t,true)
 }
 root.updateMatrixWorld(true)
 const pads=manifold(a,b,cheek,mouth)
 pads.bind()
 const skin=a.root.children.find(o=>o.material?.defines?.SKIN).material
 const hand=cradle(a,b)
 const wrist=vec(-14,553,159)
 root.updateMatrixWorld(true)
 // Record only a bind matrix. Four curved pads and their nails share
 // one transform. Reparent while preserving their original world pose.
 a.root.attach(hand.rig)
 const rest=hand.rig.matrix.clone()
 const pivot=hand.pads[1].clone().applyMatrix4(rest)
 const grip=skin.uniforms.padAnchor.value
 const peer=skin.uniforms.otherFace.value
 const local=new T.Matrix4(),spin=new T.Matrix4(),inv=new T.Matrix4()
 function play(t){
   const {settle,contact,bring}=pair(a,b,t)
   const reach=ease(109.598,110.579,t)*ease(112.62,111.865,t)
   // Curl up from outside the collar. First the finger pads, then the
   // thumb and finally the palm bear weight. Tiny wrist relaxation takes
   // place about the middle fingertip rather than levering it off his face.
   const f=1-reach, wind=sin(4.16*(t-time)),roll=.003*wind*reach
   const drift=vec(f*(190*f-26),-f*(249+56*f),f*(153+148*(1-f)))
   const q=new T.Quaternion().setFromEuler(new T.Euler(.361*f+.001*wind,-.512*f+roll,-.613*f-.002*wind,'YXZ'))
   local.makeTranslation(pivot.x+drift.x,pivot.y+drift.y,pivot.z+drift.z)
      .multiply(spin.makeRotationFromQuaternion(q))
      .multiply(inv.makeTranslation(-pivot.x,-pivot.y,-pivot.z)).multiply(rest)
   local.decompose(hand.rig.position,hand.rig.quaternion,hand.rig.scale)
   hand.rig.updateWorldMatrix(true,true)
   const target=hand.rig.localToWorld(wrist.clone())
   hand.wrist.copy(target)
   const arm=b.guides[1]
   arm.arm.position.set(175-17*reach,487+60*reach,23*reach)
   arm.palm.node.visible=false
   arm.reach(target,point(a.chest,179+155*f,225-33*f+8*wind,372+68*f),vec(-.35,.83,-.29),vec(.28,0,-1),1,.14)
   for(let j=0;j<4;j++){
      const p=hand.pads[[0,1,2,4][j]].clone().applyMatrix4(local)
      grip[j].set(p.x,p.y,p.z,grip[j].w)
   }
   for(let j=0;j<2;j++)peer[j].copy(a.root.worldToLocal(b.root.localToWorld(mouth(b,0,j?-60:-35,contact))))
   gardenSet.rotation.z=.00247*sin(2.9*(t-time))
   gardenSet.position.x=4.1*sin(2.61*(t-time))
   root.updateMatrixWorld(true)
   return {settle,contact,bring,reach}
 }
 return {root, a,b, hand, play, pads, skin}
}
export function duet(t,d){
 const state=d.crew.duo??=bindDuo(d.scene??new T.Scene())
 state.root.visible=true
 light('#ffeccb','#eedbde','#fff1af',.984,-.536,.57,.65)
 d.crew.place='road'
 const {settle,contact,bring,reach}=state.play(t)
 const {a,b}=state
 d.register?.(a,b)
 const k=(t-109.5)/3
 // Calm tripod that breathes; it keeps creeping in after the lips
 // land and eases away with her, never parking.
 // Offsets are measured from the 111.1 s anchor frame, which keeps its
 // exact composition (cheekQA pins the lip pixel there).
 const life=u=>{const o=handheld(u,7,.42),h=ease(110.62,111.6,u)*ease(112.45,111.7,u)
   return [-60*creep(109.5,112.5,u)+43*(u-109.5)/3-14*h,o.az,o.alt,o.roll-.01*h]}
 const [dz,daz,dalt,droll]=life(t).map((v,j)=>v-life(111.1)[j])
 d.lens([10-41*bring,728+3*settle,74],938-166*bring-43*k+dz,-.27-.104*bring+daz,.045-.128*bring+dalt,.056-.112*k+droll)
 const lip=a.root.localToWorld(cheek(a,54,-43,contact))
 sun.duetAnchor.value.copy(lip)
 sun.handLoad.value=ease(.937,1,reach)
 const end=b.root.localToWorld(mouth(b,0,-63,contact))
 const bridge=b.root.localToWorld(mouth(b,0,-35,contact))
 const focal=-lip.clone().applyMatrix4(d.cam.matrixWorldInverse).z
 d.mix.sharp=mix(d.mix.sharp??focal,focal-15,bring)
 d.mix.aperture=1.037+.133*bring
 d.mix.bloom=.268;d.mix.outline=.632
 state.observation={contact,reach,lip,bridge,gap:lip.distanceTo(end),nose:distance(a,bridge),wrist:state.hand.wrist.distanceTo(point(b.guides[1].palm.node,0,0,0))}
 return state
}
// Approximate closest signed distance (mm) to the receiver cheek, not to
// the rest of the skull. Invert the x/y displacement by fixed-point steps.
export function distance(a,world){
 const p=a.root.worldToLocal(world.clone())
 let x=p.x,y=p.y
 if(y>58||y< -101||x<10||x>radius(y,a.m)+16)return Infinity
 for(let i=0;i<10;i++){
  const q=cheek(a,x,y)
  x+=p.x-q.x;y+=p.y-q.y
 }
 const u=cheek(a,x,y)
 const A=cheek(a,x+.1,y).sub(cheek(a,x-.1,y)),B=cheek(a,x,y+.1).sub(cheek(a,x,y-.1))
 if(x>=radius(y,a.m))return Math.hypot(x-radius(y,a.m),Math.max(p.z-u.z,0))
 return p.sub(u).dot(A.cross(B).normalize())
}
