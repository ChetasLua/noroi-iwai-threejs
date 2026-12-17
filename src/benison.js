import {T,vec,point,ease,mix,pulse,sin,cos,alignSleeve} from './math.js'
import {bend} from './dynamics.js'
import {sun} from './surface.js'
import {handheld} from './motion.js'
const basis=(x,y,z)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
export const liftOff=63.739
export function quietHand(t,n){
 // Let the far elbow take a little of the load as the hand unfurls.
 const u=ease(62.46,63.084,t)
 if(!u)return
 const raise=ease(63.18,63.871,t)
 const leave=ease(63.959,65.1,t)
 const catchAir=pulse(t,63.865,.179)
 const {arm,fore,palm:p}=n.guides[0]
 const q0=fore.quaternion.clone().invert().multiply(p.node.quaternion)
 const w=p.node.position.clone().lerp(vec(-219-49*raise-36*leave,323+74*raise-133*leave,
    344+36*catchAir+39*raise-34*leave),u)
 const b=bend(arm.position,w,fore.position.clone().lerp(vec(-391,122,118),u),303,284,vec(-1,-.6,-.4))
 const y=vec(-.528-.073*raise,.417+.21*catchAir-.27*leave,.682).normalize()
 const x=y.clone().cross(vec(-.157,-1.,.298)).normalize(),z=x.clone().cross(y)
 const aim=basis(x,y,z)
 p.node.position.copy(w)
 alignSleeve(arm,arm.position,b)
 alignSleeve(fore,b,w)
 p.node.quaternion.copy(fore.quaternion).multiply(q0.slerp(fore.quaternion.clone().invert().multiply(aim),u))
 const finger=vec(0,1,0).applyQuaternion(p.node.quaternion)
 const foreAxis=w.clone().sub(b).normalize()
 const turn=finger.angleTo(foreAxis)
 if(turn>.584){
   const arc=finger.clone().cross(foreAxis).normalize()
   const relief=(turn-.584)**2/(turn-.514)
   p.node.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(arc,relief))
 }
 const roll=ease(liftOff-.02,liftOff+.482,t)
 p.node.rotateY(-.913*u-.201*roll)
 p.flex(.105-.053*raise+.147*leave,4,1,{portrait:.88*u,webbing:u,fan:1.036-.045*roll,
    0:[-.117*u,-.014*u],1:[.071*u+.089*(u-roll),.102*u],2:[.119*u+.104*(u-roll),.134*u,.034*u],3:[.246*u,.184*u,.023*u],4:[-.218*u-.326*(u-roll),.114*u,.046*u,-.161*u]})
}

export function shoreWind(t,n,d){
 const {wing,cam,lens,mix:post,air}=d
 const f=ease(liftOff,65.789,t),w=ease(63.364,65.435,t)
 const travel=ease(liftOff,64.171,t)
 const arm=n.guides[0].palm,take=ease(liftOff,liftOff+.217,t)
 const worldPad=(h,i)=>arm.node.localToWorld(arm.pad(0,h,i))
 const x=worldPad(83,10).sub(worldPad(83,14)).normalize()
 const y0=worldPad(90,12).sub(worldPad(77,12)).normalize()
 if(x.clone().cross(y0).dot(vec(0,1,0))<0)x.negate()
 const z=x.clone().cross(y0).normalize(),y=z.clone().cross(x)
 const cradle=basis(x,y,z)
 const middle=worldPad(83,12)
 const held=middle.clone().addScaledVector(z,11.87).addScaledVector(y,1.27)
 const target=held.clone()
 const time=Math.max(0,t-liftOff)
 // Air displacement alternates with the stroke; lift first, bank second.
 target.x+=travel*(-48+43*sin(4.7*time))+f*(431+112*sin(3.87*time))
 target.y+=travel*(196+21*sin(6.4*time)+7*sin(17.4*time))+f*545
 target.z+=travel*(189+31*cos(time*4.38))+f*(883+137*sin(time*4.721))
 const dolly=ease(63.,65.848,t)
 const hero=point(n.root,0,-42,25)
 const axisTarget=hero.clone().lerp(held,.496).add(vec(-59,-46,0))
 axisTarget.x+=85*w
 axisTarget.y+=w*139+travel*49+f*142+31*(1-travel)
 axisTarget.lerp(target,ease(64.181,65.918,t)*.86)
 const steady=ease(64.208,65.6,t)
 // A calm tripod that breathes, and the operator's small late tilt
 // after the wing as it climbs out of the palm.
 const op=handheld(t,42,.4),chase=.035*ease(liftOff+.05,64.9,t)
 lens(axisTarget,1608+469*dolly,.462-.691*dolly+op.az,-.009+.047*travel-.128*dolly+op.alt+chase*(1-steady),.011-.041*dolly+.024*steady+op.roll,.19)
 post.empty=ease(64.326,65.074,t)
 n.body.visible=post.empty<1
 sun.dust.value=.26+.847*Math.max(0,t-63.)
 // The little blue animal does not face the camera as it gains speed:
 // bank around the chord of the ascent, leading the changing turn.
 const head=vec(.287+.32*sin(3.79*time+2.03),.84+.117*sin(6.4*time),.471+.297*cos(4.721*time)).normalize()
 const right=head.clone().cross(vec(0,0,1)).normalize()
 const up=right.clone().cross(head)
 const bank=basis(right,head,up).multiply(new T.Quaternion().setFromAxisAngle(vec(0,1,0),.436*sin(time*5.11+.146)))
 wing.fly(t,cam,target,{s:3.06,roll:.346+.44*sin(time*3.07),angle:.274+.147*sin(time*5.73),rate:1.179,
   perch:cradle,leave:take,toe:worldPad,time,direction:bank,banking:ease(64.151,64.852,t)})
 sun.insect.value.set(target.x,target.y,target.z,take<1?61:0)
 post.outline=.561;post.aperture=.273-.092*ease(64.381,65.248,t)
 post.fade=ease(65.699,66.032,t)
 return {target,hero,held,cradle,take,worldPad}
}
