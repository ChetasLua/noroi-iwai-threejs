// The shikigami is built at 255 mm/unit, facing local +Z.
import {T,vec,group,tau,sin,cos,ease,pulse,point,sat} from './math.js'
import {peltShader} from './pelt.js'
import {quadruped} from './quadruped.js'
import {canine} from './canine.js'
import {unit,toeCenter,toeHeight,hit} from './gait.js'

export function wolf(scene){
 const root=group(scene),body=group(root),aim=vec()
 body.scale.setScalar(unit)
 const pose={leftEye:{value:vec()},rightEye:{value:vec()},velocity:{value:0},gust:{value:.37},mouth:{value:0},wake:{value:vec()},
   windFrame:{value:new T.Matrix3()},origin:{value:vec()},shut:{value:0},
   gaze:{value:new T.Vector2()},anger:{value:0}}
 const fur=peltShader(pose),torso=quadruped(body,fur),{head,jaw,ears,gazePoint}=canine(body,fur,pose)
 // Longer facial axis than neurocranium; the collar laps the occiput,
 // leaving the lower jaw and the cheek whiskers clear on a head turn.
 head.scale.set(.817,.829,.931)
 function update(t,roar=0,run=0,controls={}){
   const {traveling=false,cycles=t*1.91,leap=0,drop=0,gust=.61,turn=0,tilt=0,brace=0}=controls
   const a=tau*cycles,drive=run*(1-leap)
   // Follow-through is evaluated in phase space, never integrated in
   // exposure order. The two beats are fore and hind load acceptance.
   const beat=2*(a-.742),breathe=.031*sin(t*3.1)+.007*sin(t*6.2-.51)
   const lift=breathe-drive*(.118*cos(beat-.377)+.038*cos(a-.725))
   const catchLag=pulse(t,hit+.052,.069)-.44*pulse(t,hit+.184,.091)
   const recoil=brace*catchLag
   const fling=drive*(.089*sin(beat-.94)+.036*cos(a-.55))
   pose.velocity.value=run;pose.gust.value=gust
   pose.wake.value.set(.039*drive*cos(a-.83)-.187*turn,
      fling+.085*drop-.096*leap+.156*recoil,-.051*run+.26*recoil-.041*drop)
   // Wind follows the dog's heading, not the wildly different joint
   // axes of a rotating femur, ear or brush segment.
   root.updateWorldMatrix(true,false)
   pose.windFrame.value.setFromMatrix4(root.matrixWorld)
   pose.origin.value.setFromMatrixPosition(root.matrixWorld)
   pose.anger.value=ease(.01,.79,roar)
   const blink=.73*pulse(t,33.316,.048)+.325*brace*pulse(t,hit+.023,.071)
   pose.shut.value=sat(.032+.079*drop+.053*run+blink,0,.947)
   const orient=ease(33.291,33.553,t)-ease(34.136,34.774,t)
   pose.gaze.value.set(.056*turn+.0081*sin(t*2.3)+.011*orient,
       .004*run-.012*drop+.009*leap)
   const lag=.016*sin(t*9.8)+.032*drive*cos(beat-1.136)+.015*drive*sin(a-.37)
   // The closed snarl keeps the lower fangs clear of the hard palate;
   // increased lip elevation, not hinge angle alone, exposes the canines.
   jaw.rotation.x=pose.mouth.value=.198+roar*(.522+lag)-.064*recoil
   torso.update(t,cycles,run,leap,drop,brace,lift,traveling)

   // The neck carries most of the vertical impulse. The gaze leads the
   // turn while the muzzle resists roll and recovers after the impact.
   const follow=.91*breathe-.048*drive*cos(beat-1.223)-.074*drive*cos(a-.964)
   const surge=.07*run*sin(a-.405)+.094*drive-.092*drop-.152*recoil
   head.position.set(.037*sin(3*t)+.041*drive*sin(a-.716)+.173*turn,
      3.973+follow-.489*drop+.031*leap-.059*recoil,.069+surge)
   head.rotation.set(.246-.146*roar+.026*run*sin(a-.261)+tilt+
      .017*drive*sin(beat-1.15)+.041*drop+.082*recoil,
      turn+.028*sin(t*3.18)-.017*drive*sin(a-.274),
      -.026*cos(t*3.63)+.021*drive*cos(a-.51)-.058*turn)
   for(let i=0;i<2;i++){
     const s=1-2*i
     const flick=time=>pulse(time,33.402+.108*i,.088)-.38*pulse(time,33.535+.108*i,.103)
     const load=time=>.267*drive*pulse(time,35.781+.114*i,.113)+.129*drive*sin(beat-.63*i+.27)
     const twitch=flick(t)+load(t),delayed=flick(t-.052)+load(t-.052)
     const pitch=k=>.064*drive*sin(beat-k-.22*i)+.023*sin(4*t-k+.61*i)
     const ear=ears[i]
     ear.rotation.set(-.065-.325*run+.033*drop-.184*twitch+pitch(.7)+.191*recoil-.18*leap,
       .40*turn+(.31*twitch+.095*roar-.091+.029*sin(3.1*t+i))*s,
       (.037+.072*run+.153*twitch+.041*drive*cos(a-.53*i)+.023*s)*s)
     ear.userData.flex.value=pitch(1.62)-pitch(.7)+.29*(twitch-delayed)-.092*run+.16*recoil
   }
   pose.leftEye.value.copy(gazePoint(-1));pose.rightEye.value.copy(gazePoint(1))
   aim.set(0,.116,.691).multiply(head.scale).applyQuaternion(head.quaternion)
       .add(head.position).multiplyScalar(unit)
 }

 // Each call returns independent vectors in world millimetres, so the
 // previous sample is still valid after update(). Order: -X fore, -X hind,
 // +X fore, +X hind. A paw is the heel pad on the road, not the ankle.
 function landmarks(){
   const {trunk,skin,stance}=torso
   return {
     head:point(head,0,0,0),nose:point(head,0,.031,1.731),
     eyes:[-1,1].map(gazePoint),
     jaw:point(jaw,0,-.315,1.592),
     body:point(trunk,0,0,0),withers:point(skin,0,1.041,-2.171),rump:point(skin,0,.876,-5.963),
     paws:stance.map(({foot})=>point(foot,0,-toeHeight,toeCenter)),
     stance:stance.map(v=>v.stance)
   }
 }
 update(0)
 return {root,head,aim,update,torso,landmarks,gazePoint}
}
