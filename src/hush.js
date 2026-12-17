// White-out to the same crossing. Millimetres, +Y up.
// Front boot holds, back heel rises. Keep the rear knee seated even as
// the chest moves and the ankle rolls over the rounded toe.
import {vec,point,sin,cos,PI,ease,mix,pulse} from './math.js'
import {radius,arc} from './kneel.js'
import {light,sun} from './surface.js'
import {tween} from './kata.js'
import {armPoleAt} from './windward.js'
import {handheld,creep,impact} from './motion.js'

const floor=-855,boneY=-783.5
import {kneelTime,releaseTime,extinct} from './snowloss.js'
const upAxis=vec(0,1,0)
const streetPoint=(v,base,yaw)=>v.clone().applyAxisAngle(upAxis,yaw).add(base)
const held=vec(-612,0,44)
const yaw=1.129
const rearStart=-354
const toeUp=1.107
export function yielding(time){
 const t=time
 const sink=ease(99.516,kneelTime,t)
 const pick=ease(99.013,99.468,t)
 const slip=ease(99.983,100.718,t)
 const q=ease(99.307,99.904,t)
 const tremble=pulse(t,100.513,.127)
 const sob=pulse(t,100.863,.162)
 const turn=ease(101.244,101.966,t)
 const breath=sin(7.16*(t-99)+1)
 const pull=ease(99.916,kneelTime,t)
 const tilt=mix(.444,toeUp,ease(99.505,100.421,t))
 const back=vec(-183,floor+radius(tilt),rearStart+arc(tilt))
 const step=vec(178,floor+radius(0)+117*sin(PI*pick),134+236*pick)
 const active=back.clone().add(vec(16,boneY-back.y,0))
 active.z+=Math.sqrt(402**2-16**2-(back.y-boneY)**2)
 const x=-13-19*sink+6.7*tremble+3.1*breath
 const z=-61+72*pick+16*sink-21*tremble+8.7*sob+2.21*breath
 const height=boneY+Math.sqrt(398**2-(active.x-x+95)**2-(active.z-z)**2)
 const y=mix(-164-29*cos(PI*pick)-36*sin(PI*pick),height,sink)
 const origin=vec(x,y,z)
 const legs=tween('jab','down',sink)
 legs[0].splice(6,3,mix(169,-active.x+x,sink),mix(-255,boneY-y,sink),mix(268,active.z-z,sink))
 legs[1].splice(6,3,211,-207+177*sink,350)
 // The fist stays where the opponent was. Lose elbow extension before
 // dropping the hand; the far arm absorbs the counter-turn at the ribs.
 const drop=ease(99.256,100.455,t)
 const delay=ease(99.919,100.644,t)
 const low=ease(100.606,101.962,t)
 const hang=sin(PI*drop)
 const shockArm=pulse(t,99.184,.155)
 const glove=vec(-228-82*hang+22*shockArm-57*drop-38*tremble,556-536*drop-42*tremble+7.8*breath,528-332*drop+29*low-27*tremble)
 const spare=vec(257+143*delay+53*hang-7*low+31*pulse(t,100.238,.22),186-142*delay-37*low-13*sob,156-54*q+73*low)
 for(const [j,w] of [glove,spare].entries())legs[j].splice(0,6,...armPoleAt(w,j),Math.abs(w.x),w.y,w.z)
 const shock=pulse(t,99.21,.197)
 const slack=ease(99.497,100.737,t)
 const brace=pulse(t,100.311,.206)
 const away=ease(100.52,101.047,t)
 const twist=.138+.091*shock-.337*slack-.126*away+.168*turn+.037*sob
 const lean=.229+.059*shock+.164*pull+.211*tremble+.047*sob-.104*turn
 const look=ease(100.112,100.741,t)
 const roam=pulse(t,100.281,.095)
 const seek=ease(99.308,99.61,t)
 const face={shut:.047+.131*shock+.188*slip+.384*tremble+.158*sob,
    pain:.912-.121*turn,mouth:.471-.219*look+.176*brace+.24*tremble+.137*sob,
    cry:.08+.327*slack+.141*ease(100.592,100.961,t)+.249*ease(101.227,101.896,t),anger:.874-.558*slack-.134*seek-.071*turn,wind:1.186-.623*sink+.118*breath,
    x:3.41+.82*seek-.97*roam-2.61*look-3.27*turn,y:.263-1.11*seek+.612*slack-1.13*look-.86*roam+.47*tremble,
    roll:-.077+.098*slack+.056*sob-.106*turn}
 const pose={yaw,lean,twist,turn:.207-.104*shock+.154*slack-.649*look-.049*away-.481*turn,
    nod:-.242-.046*shock+.07*seek-.084*slack+.218*look+.174*tremble+.083*sob+.038*turn+.017*breath*ease(100.45,100.9,t),
    bank:-.041+.082*brace-.091*tremble,hands:[0,0],braceChest:1,
    planted:[streetPoint(back,held,yaw),streetPoint(step,held,yaw)]}
 return {face,pose,center:streetPoint(origin,held,yaw),legs,focus:streetPoint(active,held,yaw),tilt,drop,delay,low,tremble,sob,sink}
}
export function fall(t,d){
 const {face,pose,center,legs,focus,tilt,drop,delay,low,tremble,sob,sink}=yielding(t)
 const y=d.actor('yuji',center,legs,face,pose)
 const [arm,far]=y.guides
 arm.foot.rotation.set(tilt,0,0)
 arm.palm.node.rotateY(.61*drop-.093*tremble).rotateX(-.155*drop+.106*sob)
 far.palm.node.rotateX(.157*delay).rotateY(-.38*delay)
 arm.palm.flex(.966-.752*drop-.081*low+.157*tremble+.081*sob,4,1,{fan:.97+.171*drop,portrait:.43*drop})
 far.palm.flex(.81-.561*delay-.078*low+.146*sob,4)
 const q=point(arm.shin,0,0,0)
 y.kneel={q,focus,pitch:tilt,t,pressure:sink,drift:q.distanceTo(focus)}
 return y
}
const enemy=vec(971,0,-94),yawB=-1.291
export function parting(t,d){
 const a=ease(99.003,99.542,t),b=ease(99.431,100.16,t),c=ease(99.849,100.454,t)
 const jolt=pulse(t,99.296,.124),hit=pulse(t,99.662,.127)
 const split=ease(99.006,99.355,t)
 const toe=.697-.083*a+.158*b
 const front=vec(-167,floor+radius(0),289)
 const back=vec(177,floor+radius(toe)+103*sin(PI*split),-164-214*split+arc(toe))
 const center=vec(0,-139-49*sin(PI*split)-76*a-59*b,-34-79*a-29*b)
 const legs=tween('hit','rest',b)
 for(let j=0;j<2;j++){
    const w=j?vec(381+52*hit-41*b,364-146*b-171*c,348+101*hit-115*b)
             :vec(-403-57*jolt-62*b-14*hit,201-18*a-191*b,342-162*a+71*b)
    legs[j].splice(0,9,...armPoleAt(w,j),Math.abs(w.x),w.y,w.z,j?187:146,-227,326)
 }
 const face={shut:.102+.331*jolt+.792*ease(99.809,100.271,t),
    joy:.216-.118*a-.093*b,mouth:.36+.212*jolt-.329*b+.17*hit,pain:.967,anger:.421-.347*b,wind:1.762-.42*b,
    vanish:.917*ease(99.488,100.218,t),extra:.927*ease(99.838,99.352,t),
    x:-1.69+1.94*b,y:-.923-.967*hit,roll:.08+.128*a-.224*b}
 const pose={yaw:yawB,lean:-.235-.149*a+.42*b+.193*c,bank:.173+.212*a-.164*b,
    nod:.034-.214*jolt+.198*hit-.065*b,twist:.217+.211*a-.153*b,
    turn:-.018-.131*hit+.043*b,hands:[4,4],braceChest:1,
    planted:[streetPoint(front,enemy,yawB),streetPoint(back,enemy,yawB)]}
 const s=d.actor('sukuna',streetPoint(center,enemy,yawB),legs,face,pose)
 s.guides[1].foot.rotation.set(toe,0,0)
 for(let j=0;j<2;j++){
   const p=s.guides[j].palm
   p.node.rotateY((j?.43:-.58)*(.81-.32*b+.644*hit)).rotateX(-.164+.254*a+.173*hit)
   p.flex(.237-.155*a+.182*b+.227*jolt+.104*hit,4,1,{fan:1.24-.114*b})
 }
 s.body.visible=t<100.64
 return s
}
export function hush(t,d){
 const {air,lens,mix}=d
 const u=ease(99.061,100.591,t)
 d.street('snow')
 light('#e5e7fe','#6e6599','#a6edff',1.038,-.416+.79*u,.463,.759)
 const y=fall(t,d)
 parting(t,d)
 sun.dust.value=-1.124*ease(releaseTime,extinct,t)
 if(t<100.64){
   // Operator on a long lens: a breath of hand-held on the drift, and a small give in the frame as Sukuna's last pulse lands.
   const h=handheld(t,62,.55),kick=.0032*impact(99.296,t,.09,.34)
   lens(vec(237-401*u,12-153*u,51),4346-596*u,.457-.293*u+h.az,.164+.059*u+h.alt+kick,.056-.11*u+h.roll)
   mix.expose=ease(99.273,98.927,t)
 }else{
   // Close on him alone: the move keeps creeping (never parks) and the
   // operator's hands breathe with his sobs instead of a locked tripod.
   const v=creep(100.641,101.991,t),h=handheld(t,63,.85)
   lens(point(y.root,14-39*v,-19+18*v,48),1128-253*v-62*pulse(t,101.159,.236)-14*pulse(t,100.863,.18),.201+.202*v+h.az,-.143+.206*v+h.alt,.109-.172*v+h.roll)
   mix.aperture=1.176
   light('#f0f0ff','#786da9','#abdcff',1.033,-.516+.697*ease(100.641,101.991,t),.486,.786)
 }
 air.alpha=.339-.098*u
}

