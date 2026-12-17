// The dial must face *his* eyes, not a staged camera on the far side
// of the road. Supinate the forearm about its actual current axis and
// take the insert through the shoulder gap. All dimensions are mm.
import {T,point,vec,mix,sin,cos,ease,sat,pulse,PI} from './math.js'
import {tween,kata} from './kata.js'
import {snap,idle,handheld,creep,shake} from './motion.js'
const at=o=>point(o,0,0,0)

export function timeCheck(t,d){
 const {actor,lens,crew,street,mix:post}=d
 crew.place=null;street('dusk')
 const up=snap(18,18.773,t,.72),lower=ease(20.039,20.871,t)
 // Head and eyes lead the arm up and lead it away again; breath never stops.
 const life=idle(t,2.9),head=snap(18,18.6,t,.6)*(1-snap(19.95,20.72,t,.75))
 const eyeGo=snap(20.04,20.31,t,.5),dart=.09*(snap(19.86,19.92,t)-snap(19.99,20.06,t)),turnGo=snap(20.189,20.95,t,.68)
 const a=up*(1-lower)
 const check=ease(18.375,18.933,t)*(1-ease(19.799,20.68,t))
 const tic=pulse(t,19.16,.068)
 const jaw=ease(19.107,19.821,t)
 const letGo=ease(20.189,20.93,t)
 const p=[kata.rest[0],[291,318,209,-41,452,342,...kata.rest[1].slice(6)]]
 const shape=tween('rest',p,a)
 // On the drop, the forearm has to clear the flare of the jacket.
 shape[0][0]+=64;shape[0][3]+=12
 shape[1][0]+=64*(1-a);shape[1][3]+=12*(1-a)
 const swing=sin(PI*a)
 shape[1][3]+=51*swing
 shape[1][5]+=78*swing+4*check*sin(6.3*t)
 shape[1][4]+=15*swing+6*check*sin(t*4.6)
 const n=actor('nanami',[0,0,0],shape,{y:-2.41*(.6*head+.4*a)+.58*jaw,x:-.64*a+1.63*eyeGo+dart,
   wind:.62+.57*lower,shut:.968*pulse(t,20.37,.081),
   anger:.112+.413*check+.352*jaw-.227*letGo,joy:.184*letGo,
   roll:.046*check-.06*letGo,pain:.351*jaw*(1-letGo),
   mouth:.041+.217*pulse(t,20.286,.237)},
   {hands:[4,0],nod:.066+.427*(.6*head+.4*a)-.168*letGo+.021*tic+.011*life.breath,turn:-.113*a+.34*turnGo+.01*life.sway,
    clavicles:[vec(-3,0,-7).multiplyScalar(a),vec(-7,13,20).multiplyScalar(a)],
    twist:-.079*a+.009*life.shift,lean:.045*check+.008*life.breath})
 const g=n.guides[1],w=n.watch,b=w.parent,h=g.palm
 const eye=point(n.root,0,1,86)
 const toward=b.worldToLocal(eye.clone())
 const theta=Math.atan2(toward.x,toward.z)
 // Avoid chasing the wrist singularity when the arm hangs straight down.
 const relax=ease(18.143,18.834,t)*ease(20.748,20.003,t)
 const roll=mix(.082,theta-.135+.018*sin(t*7),relax)
 g.fore.rotateY(roll)
 h.node.rotateY(roll)
 h.node.rotateX(-.056*check)
 h.flex(.28+.295*a+.268*check*jaw,0,1,{portrait:a,2:[0,.088*check,.041*check],3:[.084*a,.103*a,.082*a]})
 const aim=at(w),normal=point(w,0,0,2).sub(aim).normalize(),toEye=eye.clone().sub(aim).normalize()
 n.timeCheck={t,a,relax,roll,cos:toEye.dot(normal),eye,aim,normal}
 if(t>18.846&&t<19.623){
  const u=creep(18.846,19.623,t),h=handheld(t,5,.4)
  const r=vec(.48-.116*u,.018+.08*u,.92).applyQuaternion(w.getWorldQuaternion(new T.Quaternion())).normalize()
  const az=Math.atan2(r.x,r.z)
  lens(aim,205-47*u,az+h.az,Math.asin(r.y)+h.alt,.28-.126*u+h.roll,shake(t,[[19.125,1.1]],.12))
  post.sharp=205-47*u
  post.aperture=.61
  post.outline=.436
  post.bloom=.217
 }else if(t<=18.846){
  const k=snap(18,18.867,t,.8),h=handheld(t,6,.6)
  lens(point(n.chest,0,512,121),1982-505*k,.26+.195*k+h.az,.084-.158*k+h.alt,-.08+.04*k+h.roll)
  post.sharp=1994-495*k-214*ease(18.31,18.861,t)
  post.aperture=.72
 }else{
  const k=.55*creep(19.623,21,t)+.45*snap(20.1,20.98,t,.8),h=handheld(t,7,.45)
  lens(point(n.root,-1,-24+12*k,42),856-237*k,-.483+.327*k+h.az,-.146+.039*k+h.alt,.034-.095*k+h.roll)
  post.aperture=.77
 }
 return n
}
