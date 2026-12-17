// The final collision. Units: mm, radians, seconds from the attack.
// A low rising straight versus a descending counter, not two copies of
// the same wind-up. Both back heels peel under sustained pressure.
import {sin,PI,ease,mix,vec,pulse} from './math.js'

export const centreX=[-1055,973]
export const heightF=192

export function finalTracks(dt,side,floor){
 const rises=side>0
 const home=centreX[+!rises]
 const late=rises?0:.071
 const approach=dt-late
 const a=ease(-.921,-.604,approach),b=ease(-.6,-.314,approach)
 const c=ease(-.308,-.106,approach)
 const brake=ease(rises?.103:.133,rises?.616:.684,dt-.42*late)
 const distance=rises?-414:356
 const pass=ease(-.95,-.03,approach)
 const feet=[0,1].map(i=>{
   const land=dt-.51*late
   const drop=i?ease(.127,.364,land):ease(.369,.706,land)
   const front=rises?397:359,back=rises?507:494
   const coast=(i?588*b+156:341*a+403*c)
   const x=home+side*((i?-back:front)+coast-744-distance*drop)
   const y=floor+(i?174*sin(PI*b):138*sin(PI*a)+126*sin(PI*c))+92*sin(PI*drop)
   return vec(x,y,side*(i?-153:139))
 })
 return {x:home-side*(744*(1-pass)+distance*brake),feet}
}

export function lockPose(c,side,limbs,pose,face){
 const rises=side>0,idx=rises?0:1
 const {dt}=c
 const tuck=ease(-.718,-.38,dt)*ease(-.03,-.234,dt)
 const arrive=ease(-.439,-.046,dt)
 const drive=ease(-.285,.007,dt)
 const plant=arrive*(1-ease(.064,.515,dt))
 const torque=drive*(1-ease(.061,.44,dt))
 const shake=pulse(dt,.063,.087)
 const kick=ease(.009,.15,dt)*(1-ease(.217,.589,dt))
 const jolt=ease(0,.08,dt)*ease(.285,.107,dt)
 const fall=ease(.244,.729,dt)
 const rise=1-fall
 const surge=ease(-.392,-.107,dt)*ease(.122,.043,dt)
 const start=ease(-.86,-.369,dt)
 const peak=ease(-.794,-.22,dt)*ease(.065,-.109,dt)
 const chamber=pulse(dt,-.287,.136)
 const coast=ease(.124,.305,dt)*(1-ease(.449,.737,dt))
 pose.pivot=side*(-.151*tuck+.141*torque+.031*coast)
 pose.twist=side*(-.29*tuck+.339*torque+.111*jolt-.232*coast)
 pose.lean=.24+(.147-.042*side)*tuck+(rises?.446:.288)*plant-.113*kick-.068*fall
 pose.bank=side*((rises?.16:-.079)*tuck+(rises?-.119:-.033)*torque-.111*kick+.067*coast)
 pose.turn=-.83*(pose.pivot+pose.twist)-side*.047+.072*side*kick
 pose.nod=-.116-.744*(pose.lean-.23)+(rises?-.198:.04)*plant+.094*shake+.133*kick-.152*fall
 const headStart=1.-ease(-.809,-.406,dt)
 pose.lean+=(rises?.156:.109)*headStart
 pose.nod-=(rises?.104:.086)*headStart
 pose.rollRelease=1
 // Exit the drive up onto the back toe, collect the foot only as
 // it is set back on the ground. A light plantar turn follows the shin.
 pose.pressure=(rises?.851:.711)*ease(-.253,-.034,dt)*(1-ease(.176,.361,dt-.51*(rises?0:.071)))
 pose.pressure+=(rises?.753:.709)*(1-ease(-.258,-.034,dt))
 pose.pressure+=(rises?.712:.569)*ease(.206,.33,dt)
 pose.pressure+=.064*ease(.43,.697,dt)
 pose.throw=1;pose.rearBend=56;pose.toeCarry=1
 const wind=limbs[idx],open=limbs[1-idx]
 for(let j=0;j<3;j++){
   const coiled=(rises?[296,207,133]:[306,306,171])[j]
   const loose=(rises?[321,104,-263]:[396,183,-236])[j]
   const free=(rises?[263,271,294]:[167,537,248])[j]
   wind[j+3]=mix(wind[j+3],coiled,peak*.75+.18*chamber)
   wind[j+3]+=[57,-96,51][j]*headStart
   open[j+3]=mix(open[j+3],free,tuck)
   open[j+3]=mix(open[j+3],loose,ease(-.293,.044,dt)*ease(.563,.146,dt))
   open[j+3]+=[135,-93,-42][j]*coast
   open[j+3]+=[116,-85,-12][j]*pulse(dt,.445,.128)
   if(!rises)open[j+3]+=[151,-132,92][j]*pulse(dt,-.145,.132)
 }
 face.wind=1.71+.43*tuck+.91*torque+1.396*kick
 face.shut=.07+.177*tuck+.271*jolt+.26*kick
 face.pain=.81+.13*kick
 face.anger=1.29+.183*torque
 face.fire=.41+.113*drive+.376*shake
 face.joy=rises?0:.519*(1-ease(-.51,-.086,dt))
 face.roll=side*(-.063*peak+.119*kick-.028*torque)
 face.x=side*(.83-1.47*(pose.pivot+pose.twist)*side)
 face.y=(rises?1.49:-1.32)*plant-.82*shake
 face.mouth=.147+.163*chamber+(rises?.521:.342)*torque+.112*jolt+.086*coast
 // On release it is Yuji who advances. Keep his striking shoulder
 // low across the new step; Sukuna unwinds in the opposite direction.
 const punch=ease(.061,.252,dt)*ease(.821,.468,dt)
 const over=ease(.112,.398,dt)
 const rocked=ease(.031,.284,dt)
 const openBack=rocked*(1-ease(.326,.701,dt))
 const drag=ease(.129,.442,dt)*(1-ease(.518,.796,dt))
 if(rises){
   pose.twist+=.483*drag+.252*over
   pose.pivot+=.16*drag
   pose.turn-=.52*drag+.187*over
   pose.lean+=.341*drag+.107*punch
   pose.bank-=.134*over
   pose.nod-=.133*punch+.335*drag
   face.shut+=.191*punch
   face.roll-=.101*drag
   face.mouth+=.431*over
   for(let j=0;j<3;j++){
     wind[j+3]=mix(wind[j+3],[237,498,533][j],.997*punch)
     open[j+3]=mix(open[j+3],[364,117,-39][j],.82*drag)
   }
 }else{
   pose.pivot+=.184*openBack
   pose.twist+=.445*openBack+.283*rocked
   pose.lean-=.45*openBack+.29*rocked
   pose.nod+=.17*openBack-.157*pulse(dt,.349,.117)
   pose.turn-=.397*openBack
   pose.openHand=.941*ease(.119,.374,dt)
   pose.bank+=.199*drag
   face.shut+=.571*rocked
   face.roll+=.151*openBack
   face.mouth+=.422*openBack
   for(let j=0;j<3;j++){
      wind[j+3]=mix(wind[j+3],[398,387,386][j],rocked)
      open[j+3]=mix(open[j+3],[433,263,284][j],over)
   }
 }
 const height=rises?-93:-81
 const shift=-71*tuck+(rises?97:72)*surge-(rises?31:64)*kick-29*coast+(rises?71*over:-69*openBack)
 const dip=height-63*start*rise-(rises?19:4)*peak+(rises?-26:35)*plant-18*kick+(rises?-49:57)*openBack
 return {limbs,face,pose,h:dip,x:side*shift,z:21*side+34*tuck+13*plant,footLift:0}
}

