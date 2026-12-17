import {converge} from './converge.js'
import {duet} from './duet.js'
import {rally} from './rally.js'
import {sink,brace} from './kneel.js'
import {picture} from './picture.js'
import {restore,offer,kneeOff} from './rescue.js'
import {hush} from './hush.js'
import {aside} from './cheekPlane.js'
import {cover} from './catch.js'
import {houndSign} from './houndsign.js'
import * as M from './motion.js'
import {handShade} from './undertow.js'
import {lookout} from './lookout.js'
import {timeCheck} from './overtime.js'
import {encounter,recognition,seized} from './lockdown.js'
import {land} from './released.js'
import {shorePose} from './shore.js'
import {shoreWind} from './benison.js'
import {lastWalk} from './fatigue.js'
import {ascend} from './ascend.js'
import {reveal} from './reveal.js'
import {companions} from './streetActing.js'
import {press} from './daylight.js'
import {pursuit} from './pursuit.js'
import {casting} from './shardCast.js'
import {challenge} from './challenge.js'
import {recoil} from './detonation.js'
import {invocation} from './vow.js'
import {T,vec,cos,sin,tau,PI,point,min,max,pulse,jump,lerp,mix,sat,ease,ramp} from './math.js'
import {handheld as operator,impact as giveTo} from './motion.js'
import {light,sun} from './surface.js'
import {red,gold,white,blue,violet} from './effects.js'
import {handheld as rig,shake as kicks,snap as fling} from './motion.js'
import {perform,kata,tween} from './kata.js'
import {exchange} from './duel.js'
import {snap,spring,impact,handheld,creep,wave,launch} from './motion.js'
const dark=()=>light('#c5d4fc','#817cbe','#9df4ff',1.0,-.74,.43,.34)
const day=()=>light('#ffeccb','#eedbde','#fff1af',.984,-.536,.57,.65)
const ember=()=>light('#ffc28e','#a44d78','#ff6847',1.08,.7,.36,.56)
const blink=(t,c)=>pulse(t,c,.072)
const head=(a,y=-17,x=0,z=36)=>point(a.root,x,y,z)



// The recurring three-second phrase is two bars of 4/4 at 160 BPM.
// Motion is evaluated at exposure time, independent of the movie rate. Eyes, spring chains and air use their own clocks.
const dust=(air,color=gold,density=.145,mode=0,speed=.94,gust=.19)=>Object.assign(air,{mode,color,density,alpha:.84,speed,gust})
const luminance=(p,c,power)=>{sun.magnet.value.copy(p);sun.nova.value.copy(c).multiplyScalar(power)}
function sleep(t,d,crowd){
 const {crew,lens,wing,cam,air,mix:post,weather}=d,k=crowd?(t-112.5)/3.5:(t-6)/3
 day();crew.place='grass';weather.twilight=crowd?.26:0
 crew.nap?.update(t,crowd)
 post.outline=.41;post.bloom=.265
 // Opening nap: a slow crane that eases off and never stops, with a
 // breathing tripod. Meadow crane (crowd): floats up fast off the cut,
 // then glides and settles over the sleepers without ever parking.
 const c=crowd?.38*k+.62*(1-(1-k)**2):creep(6,9,t),hh=crowd?handheld(t,11,.35):handheld(t,5,.35)
 const z=crowd?3300+1770*c:2440-1020*c
 lens([0,-684,25],z,.34-c*.45+hh.az,.89+.42*c+hh.alt,-.073+.11*c+hh.roll)
 let p=vec(-588+1061*k,-395+59*sin(14*k)+112*cos(5*k),68+99*sin(7*k))
 wing.fly(t,cam,p,{s:crowd?3.5:2.23,roll:.3-.78*k,angle:.325*sin(6*k)})
 sun.insect.value.set(p.x,p.y,p.z,crowd?79:51)
 dust(air,gold,.047)
}
function warm(t,d){
 const {crew,actor,cam,air,lens,mix:post,weather,beam,fx}=d
 day();crew.place='road';dust(air,gold,.051)
 if(t<12){
  companions(t,d)
 }else if(t<15){
  const k=(t-12)/3,a=ease(12.09,12.624,t)*ease(14.84,14.52,t),react=ease(12.4,12.53,t)
  // Acting layer: eyes lead the head, the head settles with a little
  // overshoot, the hit whips the head and rebounds, the body follows late.
  const eyeReact=ease(12.36,12.47,t),headReact=spring(12.42,t,.16,.55)
  const whip=impact(13.308,t,.075,.38)*ease(13.308,13.33,t),breathY=Math.sin(2*PI*.31*(t-12)+.4)
  const u=sat((t-12.961)/.347)
  let slap=ease(0,1,u+.197*u*u*(1-u))*ease(14.907,14.281,t),jolt=jump(t,13.308,.196)*ease(13.308,13.373,t)
  const look=ease(14.06,14.247,t),turn=ease(14.32,14.792,t),body=ease(14.36,14.86,t)
  const headTurn=spring(14.3,t,.36,.62)
  const planted=[vec(-118,-781,38),vec(122,-781,-73)]
  const recoil=tween('rest',[kata.rest[0],[289,354,103,102,612,66,...kata.rest[1].slice(6)]],slap)
  recoil[0].splice(0,6,269,187,-32,281,-73,61)
  let y=actor('yuji',[9*body,-8-9*body,0],recoil,
   {joy:.52-.56*react+.152*body,anger:.73*react-.178*turn,wind:.724,shut:.63*blink(t,12.44)+.94*pulse(t,13.347,.144)+.58*blink(t,14.586)+.5*blink(t,14.27),
    mouth:.42-.29*react+.287*pulse(t,14.41,.104)-.098*body,x:2.83*eyeReact+1.474*look-2.693*turn,y:-.87-1.332*turn,roll:.153*react+.159*jolt-.24*turn},
   {planted,twist:.181*body-.03*jolt,turn:-.118*headReact-.308*jolt-.05*whip+.535*headTurn,nod:.054*body+.006*breathY+.028*jolt,bank:.024*react-.071*body-.022*whip,lean:-.012*jolt,wrists:[null,[.082,1.27,.14]],hit:.224*pulse(t,12.527,.069)+.36*jolt})
  const gagAmt=a*ease(13.294,13.161,t)
  y.pose.lipCtl.value.set(...aside(t,gagAmt))
  cover(t,y,slap)
  crew.gag.update(t,gagAmt)
  post.expose=.123*pulse(t,13.329,.042)
  air.density=.014
  air.alpha=.47
  post.outline=.757
  // Let her come back over the lead leg after the feint. The right
  // fist must clear both his raised forearm AND his falling elbow.
  const test=ease(14.36,14.827,t),peek=ease(14.418,14.71,t)
  // Shot 8: she breathes, her eyes flick to him and her head follows a
  // touch later; both return before the wide so shot 9 is unchanged.
  const dart=t<14.165?Math.sin(PI*sat((t-13.56)/.58))**2:0,nod8=t<14.165?Math.sin(PI*sat((t-13.64)/.5))**2:0
  const nBreath=t<14.165?Math.sin(2*PI*.34*(t-13.48)):0
  const guard=tween('guard','guard',0)
  guard[0].splice(0,6,191,224,164,63-36*test,452+57*test,271+13*test)
  guard[1][3]+=18*test+15;guard[1][0]-=49*test;guard[1][4]-=16*test
  const n=actor('nobara',[634-4*test,-65-5*test,-365+6*test],guard,
   {anger:.952-.214*test+.04*dart,x:-2.68-.584*turn-.42*dart,y:1.21+.816*test+.12*dart,roll:-.163+.129*test,shut:blink(t,13.41)+.768*blink(t,14.746)+.6*blink(t,13.9),mouth:.16+.45*pulse(t,14.09,.15)-.124*test,wind:1},
   {scale:.932,planted:[vec(539,-786.032,-282),vec(757,-786.032,-406)],turn:-.36-.154*test-.045*nod8,nod:-.061-.06*test-.022*nod8+.005*nBreath,yaw:-.18,lean:-.031-.076*react+.108*test+.004*nBreath,hands:[0,0]})
  if(n.id==='nobara'){
    const [fore,back]=n.guides
    fore.palm.node.rotateX(.15*test);fore.palm.node.rotateZ(-.086+.233*test)
    fore.palm.flex(.898+.083*test,0,1,{portrait:.53,0:[-.12,.04,.079],3:[-.126,.14,-.054],4:[-.04,.02,.03,-.014]})
    back.palm.flex(.982-.074*test,0,1,{portrait:.41,0:[.04,-.014,-.028],3:[-.051,.034,.011],4:[.022,.049,-.019]})
    back.palm.node.rotateY(-.319-.216*test)
  }
  const free=tween('rest','rest',0)
  free[0].splice(0,6,267,187,-28,277,-73,37)
  free[1].splice(0,6,268,187,-39,284,-73,21)
  actor('megumi',[-552,3,-202],free,{anger:.531-.199*peek,shut:.26+.74*ease(13.13,13.82,t)-.849*peek,x:2.4+1.131*peek,y:.78*peek,wind:.73,roll:.031-.116*peek},
   {yaw:.108,planted:[vec(-702,-781,-217),vec(-433,-781,-257)],turn:.27+.168*peek,nod:.214*ease(13.21,13.8,t)-.125*peek,twist:.056*peek,bank:-.049,clavicles:[vec(2,-6,7),vec(2,-8-6*peek,13*peek)]})
  if(t<13.48){
   // Close-up: operator on the shoulder; the push-in lands on his reaction
   // and the camera recoils with the slap.
   const hh=handheld(t,7,.9)
   lens(head(y,-21,17,56),486-185*snap(12.3,12.76,t)+51*k+22*whip,.342-.072*k+hh.az+.012*whip,.049+hh.alt,-.053+.15*react+hh.roll,1.12*pulse(t,12.45,.07)+2.43*jolt)
  }else if(t<14.165){
   // Side-eye: a slow push that keeps creeping, handheld breath.
   const hh=handheld(t,8,.7)
   lens(head(n),562-75*k-34*creep(13.48,14.165,t),-.17+hh.az,.013+hh.alt,-.121+hh.roll)
  }else {
   const hh=handheld(t,9,.55)
   lens([-10+73*turn,601,-37],1623+258*(k-.72),-.079+.085*turn+hh.az,.047+hh.alt,-.031+.021*turn+hh.roll);post.sharp+=107+23*turn;post.aperture*=.809}
 }else if(t<18){
  reveal(t,d)
 }else if(t<21){
  const n=timeCheck(t,d)
  n.watch.userData.overtime=19.125
 }else{
  lookout(t,d)
 }
}
function shadow(t,d){
 const {actor,crew,cam,lens,mix:post,beam,air,weather,street,contact}=d
 dark();street('night',t<27?ease(25,27,t):.19)
 const k=(t%3)/3
 if(t<27){
  const pull=ease(24.57,27.15,t)
  const air16=M.handheld(t,16,.6)
  lens([0,8600-5280*k+2390*pull,-13700+4615*k],62400-40200*k+1950*pull,-.25+.28*k+air16.az,.409-.273*k+air16.alt,.11-.199*k+air16.roll,0,46)
  post.fade=ease(24.374,24,t);post.outline=.29;post.bloom=.53
  return
 }
 dust(air,white,.245,1,1.14,-.25)
 if(t<30){
  if(t<28.5)crew.omens.omen(t)
  let recoil=jump(t,28.501,.329)
  const shudder=pulse(t,28.562,.069)-.34*pulse(t,28.684,.132)
  const throat=pulse(t,27.976,.331)+.582*pulse(t,28.537,.144)
  const stand=tween('rest','rest',0)
  for(const side of stand)side.splice(0,6,271,187,-31,282,-73,38)
  let y=actor('yuji',[0,0,-25],stand,{pain:.345,shut:blink(t,28.422),anger:.21+.74*ease(28.53,29.89,t),mouth:.248*(1-k),wind:1.21,x:-2+3.53*ease(28.36,28.59,t),fire:.731*recoil},{nod:-.268+.432*k-.083*shudder-.036*throat,turn:-.313+.476*k+.049*throat-.047*shudder,bank:.032*throat,clavicles:[vec(0,16,8).multiplyScalar(throat),vec(0,9,7).multiplyScalar(throat)],hit:recoil*.39})
  let h=head(y,-1,-33,74)
  const op=M.handheld(t,17,k<.5?.9:.45)
  if(k<.5){lens(head(y,-148+254*k),2025-2714*k,-.931+1.44*k+op.az,-.22+op.alt,.08+op.roll);post.aperture=.309+.51*ease(.278,.461,k);post.bloom=.47}
  else {lens(h,198-124*(k-.5)-9*M.creep(28.5,30,t),-.186+.103*ease(28.58,29.981,t)+op.az,.049+op.alt,.057+.149*k+op.roll,1.43*recoil);beam(h,recoil*.37,red);post.sharp=192-124*(k-.5);post.aperture=.541}
  post.sumi=.84*jump(t,28.5,.069)
 }else if(t<33){
  let a=ease(30.56,31.189,t),b=ease(31.561,32.654,t)
  const br=M.idle(t,3),bm=M.idle(t,7),inhale=pulse(t,32.17,.14)
  const act=tween('rest','call',a)
  act[0][3]=mix(219,199,a)
  act[0][4]=mix(-68,569,a)
  act[0][5]=mix(76,211,a)+146*sin(PI*a)
  act[0][0]=mix(243,344,a)
  act[0][1]=mix(204,322,a)
  const n=actor('nobara',[-272,-42,79],act,
   {anger:.756-.245*a,joy:.746*a,wind:1.48,shut:blink(t,30.793),
    x:2.39-5.68*ease(30.697,30.955,t)+6.211*ease(31.055,31.328,t),
    y:-.99*pulse(t,30.876,.118)+.67*a,roll:-.172*a,mouth:.208*pulse(t,31.104,.096)},
   {yaw:.21,turn:.389-.456*a+.014*br.sway,lean:.059+.011*br.breath,twist:-.075*a,
    bank:.058*a,hands:[3,4],wrists:[[-.057,-.152,.031+.137*a],null],
    handsWeight:[ease(.389,.876,a),1],clavicles:[vec(0,11,29).multiplyScalar(a),null]})
  let m=actor('megumi',[289,-9,-117],tween('rest','star',b),{anger:.863,mouth:.143*b+.05*inhale,wind:1.66,x:-1.3+.42*M.snap(31.43,31.52,t)-.42*M.snap(31.66,31.76,t),shut:blink(t,31.94),fire:.18*b},{yaw:-.527,turn:.126+.012*bm.sway,nod:.18-.27*b+.012*bm.breath+.045*inhale,lean:.01*bm.breath-.018*inhale,hands:[4,4]})
  const sealPoint=houndSign(m,t,b)
  if(k<.46){
   const pad=n.guides[0].palm
   const ready=ease(.389,.876,a)
   pad.flex(.226+.681*ready,3,ready,{portrait:ready,0:[-.045*ready,.188*ready,.076*ready],1:[.113*ready,.039*ready,-.051*ready]})
   const tip=pad.node.localToWorld(pad.pad(0,96,0))
   const p=tip.add(vec(3,114,32))
   const wake=ease(30.843,31.131,t)
   crew.omens.release(t,p,wake)
   const framing=ease(30.188,31.083,t)
   const target=head(n,-46+34*framing,-8-67*framing,51+45*framing)
   const op=M.handheld(t,19,.8),lean=M.creep(30,31.38,t),call=M.impact(31.131,t,.07,.45)
   lens(target,1058-239*framing-64*lean+9*call,.167+.173*framing+.03*lean+op.az,-.091+.143*framing+op.alt+.004*call,.156-.204*framing+op.roll-.006*call)
   post.aperture=.677
   luminance(p,blue,.13*wake+.2*pulse(t,31.131,.073))
   beam(p,.138*wake,blue);post.bloom=.441
  }
  else if(k<.828){
   const spell=ease(31.808,32.503,t)
   const op=M.handheld(t,20,.85),drift=M.creep(31.38,32.484,t)
   lens(head(m,-42+8*spell),838-284*b-58*drift,-.163+.119*spell+.045*drift+op.az,.08-.109*spell+op.alt-.012*inhale,-.175+.061*spell+op.roll)
   luminance(point(m.root,-23,-136,133),blue,.213*spell)
  }
  else{
   const q=sealPoint.clone().add(vec(4,-16,0))
   const tilt=M.snap(32.484,33,t,.75),lock=M.impact(32.5,t,.06,.38),op=M.handheld(t,21,1.15)
   const surge=pulse(t,32.586,.094)
   handShade(m)
   crew.plumes(t,q,-.527)
   lens(q,562-49*tilt-34*lock-22*M.creep(32.484,33,t),-.46+.348*tilt+op.az,.046-.183*tilt+op.alt-.012*lock,.167-.268*tilt+op.roll+.022*lock,2.24*surge+M.shake(t,[[32.5,6],[32.586,4]],.12))
   const touched=m.sign.contacts[0].mid
   beam(touched,.217+.213*surge,blue)
   luminance(touched,blue,.064+.071*surge)
   post.bloom=.491;post.aperture=.857
  }
 }else{
  if(t>=37.75&&t<38.633){
   // Nobara sends the six crystals through the shock left by the dog.
   casting(t,d)
   return
  }
  pursuit(t,d)
 }
}
function opening(t,d){
 const {actor,lens,mix:post,demon,beam,weather,air,title,cam}=d
 if(t<3){
  let k=t/3,b=ease(.42,2.317,t),r=ease(2.57,3,t)
  light('#e7f5ff','#424c70','#dbfaff',.35+.653*b,-.37,.41,-.553+.869*b)
  weather.voidness=1;weather.weather=1
  demon.play(t,{turn:.111-.168*k,tilt:.108-.15*b,spin:.046+(ease(2.207,2.354,t)*PI/4+.103*pulse(t,2.357,.065))/max(t,.01),reveal:ease(-.179,1.85,t),roar:r})
  const a=demon.anchor
  const hh=handheld(t,1,.45)
  lens([0,770-491*b-415*r,-318+318*b],1552+3183*b-2846*r,-.27+.41*k+hh.az,.04-.187*k+hh.alt,.234-.262*b+hh.roll,7*r+18*pulse(t,2.313,.079),30)
  air.density=0
  beam(a,.314+.64*pulse(t,1.51,.134)+.212*pulse(t,2.332,.142),white);post.bloom=.477;post.streak=.294*r
  post.fade=ease(.314,-.165,t);post.sumi=jump(t,2.913,.078)
 }else if(t<4.5){
  let k=(t-3)/1.5
  light('#ffd1b1','#832d61','#ff7356',1,-.7,.308,.406)
  weather.weather=weather.heat=weather.omens=1
  dust(air,gold,.091,2,.59,.14)
  air.alpha=.537
  // Eyes dart first (k .32-.48), the head follows them a beat later and
  // cushions in; the chin rises on an in-breath, not on a linear ramp.
  const hk=.3*k+.7*snap(.38,.86,k),nk=.4*k+.6*snap(.2,.8,k),breath=.012*Math.sin(2*PI*.6*(t-3))
  const a=actor('sukuna',[0,0,0],'rest',{anger:.874,joy:.093+.911*k,shut:ease(.427,.188,k),fire:.813,extra:ease(.183,.441,k),wind:1.39,x:-1.413+1.463*ease(.32,.48,k)},{nod:.31-.354*nk+breath,turn:-.337+.293*hk})
  const cr=creep(3,4.5,t),hh=handheld(t,2,.5)
  lens(head(a,4-29*k,0,58),168+302*cr,.077-.154*cr+hh.az,.03+hh.alt,-.183+.243*cr+hh.roll)
  post.aperture=.827
  beam(head(a,0,-33,67),.477*pulse(t,3.67,.14),red);post.streak=.168*ease(.9,1,k)
  post.sumi=-.92*jump(t,3,.076)
 }else{
  lens([0,0,0],600)
  title.show(cam,t,ease(4.45,5.279,t),0,t>=5.25,1.224+.124*ease(4.5,6,t));post.expose=.32*jump(t,5.25,.072);post.outline=0;post.bloom=.14;post.aperture=0
 }
}
export function sequence(t,d){
 if(t<6)return opening(t,d)
 if(t<9)return sleep(t,d,false)
 if(t<24)return warm(t,d)
 if(t<39)return shadow(t,d)
 if(t<48)return exchange(t,d)
 if(t<57)return limitless(t,d)
 if(t<66)return shore(t,d)
 if(t<72)return lament(t,d)
 if(t<90)return shrine(t,d)
 if(t<99)return exchange(t,d,true)
 return benediction(t,d)
}

function limitless(t,d){
 const {actor,crew,cam,lens,mix:post,beam,air,weather,street,fx}=d
 dark()
 if(t<51){
  street('night',.7);dust(air,white,.18,1,1.23,-.42)
  converge(t,d)
 }else if(t<54){
  const a=ease(51,51.98,t),k=(t-51)/3
  weather.voidness=1
  if(t<52.165){
   const g=actor('gojo',[0,0,0],'seal',{fire:.974,wind:1.984,anger:.827,shut:ease(51.286,51.04,t),x:.681+.692*ease(51.036,51.431,t)-.692*ease(51.436,51.52,t)-.085*ease(51.841,52.165,t)},{hands:[1,4],nod:.099*a})
   const q=head(g,0,-33,64)
   // Push hard on the eye, a breath of operator drift, and a kick as the
   // iris ignites; a last snap-in lands on the cut to the void.
   const hh=rig(t,11,.9)
   lens(q,309-224*a-6*ease(51.741,52.253,t)-9*fling(51.95,52.16,t),-.33+.428*a+hh.az,.119-.205*a+hh.alt,.139-.189*a-.009*ease(51.755,52.194,t)+hh.roll,kicks(t,[[51.089,1.4],[51.95,.8]],.1))
   const ignite=ease(51.089,51.235,t)
   beam(head(g,-6.1+6.65*ignite,-32.16,65),.312*ignite,blue)
   post.expose=.431*jump(t,51,.078)
  }else{
   ascend(t,d)
  }
 }else{
  street('night',.85)
  const snap=ease(55.583,56.51,t)
  const c=vec(-231+231*snap,453+141*ease(54,55.41,t),398-336*snap)
  if(t<55.095){
   encounter(t,d,c)
   crew.cube?.update(t,c,snap)
   return
  }
  if(t<55.917){recognition(t,d,c,snap);return}
  seized(t,d,c,snap)
 }
}
function shore(t,d){
 const {actor,crew,cam,lens,mix:post,beam,air,weather,street,fx,wing}=d
 const h=ease(59.49,61.27,t)
 if(t<59.25){street('ruin');ember()}else{day();crew.beach?.update(t);weather.floor=-855}
 if(t<59.25){dust(air,gold,.271,2,.612,.59);lastWalk(t,d);return}
 const n=shorePose(t,d)
 if(t<60.366){
   const windup=ease(59.39,60.47,t),op=handheld(t,39,.45)
   lens([19+77*windup,399+101*windup,0],4449-1271*(t-59.25),.669+.048*windup+op.az,.037-.055*windup+op.alt,.048-.038*windup+op.roll)
   dust(air,white,.033);air.alpha=.473;post.outline=.447
   post.aperture=.297
 }else if(t<61.82){
   const reach=ease(60.44,61.28,t),withdraw=ease(61.26,61.973,t)
   // Close-up on a breathing tripod: the operator eases in as the hand
   // comes up, then holds steady for the glasses.
   const op=handheld(t,40,.35*(1-.6*withdraw))
   lens(head(n,-51+35*h-18*withdraw,9+6*reach,41+17*withdraw),1141-395*h+94*withdraw-22*(t-60.366),
    .084-.477*h-.072*withdraw+op.az,-.022-.054*reach+op.alt,.061-.093*h+op.roll)
   post.sharp-=33
   post.aperture=.234
   dust(air,gold,.028);air.alpha=.391
 }else if(t<63){
   // Keep the camera on the mass centre. Depart from it on landing so
   // the second hinge can rock in the frame.
   const s=land(n,t),fall=t-61.82
   const f=ease(61.82,62.749,t),low=ease(62.293,62.688,t)
   const drift=ease(61.88,62.392,t)
   const anchor=s.p.clone()
   const soft=ease(62.438,62.526,t)
   anchor.x+=6*f-41*low;anchor.y+=7+28*drift+24*(1-ease(0,.192,fall))+12*pulse(t,62.148,.182)+5*low;anchor.z+=7
   if(soft>.0){
     const settled=s.sled
     anchor.y+=soft*(settled-s.p.y)
   }
   // Start tilting before the dolly drop. Keep the lens within its
   // angular velocity envelope, independent of the falling frame.
   const tilt=ease(62.167,62.721,t)
   lens(anchor,447+71*drift-41*low,-.463+.719*f,.096+.551*tilt,-.085+.111*f,.14,21.6)
   post.aperture=.489;post.sharp+=29
   post.follow=.004*ease(61.82,61.947,t)+.0035*low
   post.follow*=1.-ease(62.538,62.647,t)
   dust(air,white,.016);air.alpha=.314
   crew.beach?.rim?.(n.glasses,s)
 }else{
   shoreWind(t,n,d)
   dust(air,gold,.006,0,1.238,.721);air.alpha=.109
 }
 post.expose=.486*pulse(t,59.25,.293)+.331*pulse(t,63,.069)
 post.bloom=t>=59.25?.38:.29
}
function lament(t,d){
 const {actor,cam,lens,mix:post,air,weather,street}=d
 street('snow',.426);weather.weather=.91;light('#c0e0ff','#6964a3','#75baff',.908,.797,.415,.52)
 const f=ease(66.15,67.38,t),ob=ease(68.324,69.586,t),lift=ease(69.791,70.541,t),end=ease(71.431,71.96,t)
 const heave=pulse(t,68.494,.287)-.36*pulse(t,69.39,.218)+1.24*pulse(t,70.3,.145)+.42*pulse(t,70.744,.43)
 const catchAir=pulse(t,69.287,.112)-.73*pulse(t,69.487,.097)+.51*pulse(t,69.8,.123)
 const pose=sink(t,f,heave,catchAir)
 // Ragged breathing once the knee is down: the chest drives the
 // shoulders, the head follows a few frames late, and a fine tremor
 // runs through the head and lips that never lets a hold freeze.
 // He locks his breath for the held note: all of it stills before the
 // tear bead separates (runoff.js bakes the launch from this face).
 const still=ease(71.0,70.76,t)
 // Read from the high wide, the breath has to be bigger than in the close-up.
 const spent=ease(67.25,67.75,t)*(1-.45*lift)*still*(1+.6*ease(68.3,68.1,t))
 const br=sin(tau*.52*(t-67.2)),brLate=sin(tau*.52*(t-67.28))
 const shiver=(wave(10.5*t,3)*(.35+.65*ob)+.6*wave(7.3*t,8)*lift)*still
 // As the heave subsides the sternum braces. Keep the authored breathing,
 // but settle residual ballistic lag before the jaw hands off the bead.
 let y=actor('yuji',pose.center,pose.legs,{wind:.98+.616*lift,anger:.276+.778*lift,pain:1,cry:.26+.73*ob,shut:.093+.84*ob-.797*lift+.731*end,mouth:.38-.251*ob+.939*lift-.68*end+.022*wave(8.1*t,5)*lift*still+.012*br*spent*(1-lift),roll:.047*sin(5*t)+.025*catchAir+.006*shiver,impulse:1.72*pulse(t,70.104,.134)},{braceChest:ease(70.372,71.026,t)*ease(71.864,71.474,t),lean:.449*f-.519*lift+.17*end-.041*heave+.143*pose.slump-.022*br*spent,bank:.017*heave-.033*catchAir+.098*f-.093*lift+.061*pose.slump+.006*brLate*spent,twist:.086*pose.gather,planted:pose.planted,nod:.057+.293*f-.16*ob-.795*lift+.414*end+.028*catchAir+.014*heave+.026*brLate*spent+.009*shiver,turn:-.149+.26*ob+.021*heave,hands:[0,0],hit:.674*jump(t,67.386,.21)})
 brace(t,y,pose)
 // Each set-up has an operator: a slow creep in on the kneeling figure
 // after the drop, a held close-up that breathes with him, a looser
 // rig for the cry, and a crane that accelerates away.
 if(t<68.228){
  const op=handheld(t,43,.55),settle=sat((t-67.3)/.93)
  lens([0,61-263*f,99],4637-828*f-140*settle*settle*(3-2*settle)*.5-70*settle,-.857+.527*f+op.az+.02*settle,.681-.408*f+op.alt,-.091+.137*f+op.roll,6.1*pulse(t,67.361,.139))
 }else if(t<70.094){
  const op=handheld(t,44,.5)
  lens(head(y,-19,11,49),768-412*ob-18*(t-68.228),-.771+.63*ob+op.az,-.64+.138*ob+op.alt,.11-.243*ob+op.roll,1.2*ob)
 }else if(t<71.47){
  const op=handheld(t,45,.75)
  lens(head(y,-33),558+121*lift,.171+.408*lift+op.az,.176+.422*lift+op.alt,-.174+.21*lift+op.roll,2.66*lift)
 }else{
  const op=handheld(t,46,.5),rise=.5*end+.5*launch(71.431,71.96,t)
  lens([0,-40,96],2196+3914*rise,.26+op.az+.03*rise,1.3+op.alt,-.23+rise*.533+op.roll)
 }
 dust(air,white,.596,1,1.047,.31)
 // Integrate deceleration instead of multiplying the clock by a speed:
 // droplets hang for a beat and then run back toward the sky.
 const elapsed=sat(t-69.52,0,.59)
 air.phase=1.047*(min(t,69.52)+elapsed-elapsed*elapsed/1.18)-.257*Math.pow(max(0,t-70.61),2)
 air.still=ease(69.55,70.11,t)*ease(71.96,71.19,t)
 air.alpha=1.2+.38*air.still
 post.fade=ease(66.38,66,t)+ease(71.78,72,t)
 const sob=70.041 // music cue inside a shaped onset, not a one-frame jump
 post.sumi=.645*ease(sob-.043,sob+.046,t)*ease(sob+.231,sob+.059,t);post.bloom=.286
}


function shrine(t,d){
 const {actor,cam,demon,lens,mix:post,beam,weather,air,crew,contact,fx,street}=d
 const k=(t%3)/3
 ember();weather.weather=1;weather.heat=1
 dust(air,gold,.322,2,.814,.476)
 if(t<78){
   invocation(t,d)
   dust(air,gold,.024,2,.558,.104);air.alpha=.331
   post.sumi=-.476*jump(t,75,.106)
 }else if(t<81){
   recoil(t,d)
   dust(air,gold,.024+.076*ease(78.4,78.772,t)*ease(80.117,78.836,t),2,.447,.174);air.alpha=.367
 }else if(t<87){
   challenge(t,d)
   dust(air,gold,.042,2,.54,.181);air.alpha=.317
 }else{
   street('fire')
   rally(t,d)
   dust(air,gold,.142,2,.51,.148);air.alpha=.416
 }
}
function benediction(t,d){
 const {actor,lens,mix:post,cam,air,weather,street,crew,wing,title}=d
 if(t<102){
  dust(air,white,.258,0,.387,-.31)
  hush(t,d)
 }else if(t<106.5){
  street('snow')
  const thaw=ease(102.42,106.44,t)
  light('#fcf1f1','#8982aa','#c0e4ff',1.019,-.428+.138*thaw,.547,.756)
  sun.key.value.lerp(vec(1,.813,.652),.851*thaw)
  sun.fill.value.lerp(vec(.934,.823,.793),.741*thaw)
  // Reach, make a seat for his arms, take the weight, then stand. Megumi
  // starts the push; Nobara's other shoulder comes up four frames later.
  const q=ease(102.14,103.27,t),up=ease(kneeOff,105.705,t)
  const dip=pulse(t,104.521,.24),drive=pulse(t,105.034,.307)
  const release=ease(105.24,105.984,t),settle=pulse(t,105.817,.195)
  const breath=pulse(t,103.546,.239),sway=sin((t-102)*4.83)
  const legs=tween('down','rest',up)
  const {center,planted,measure,shiftZ,shiftY}=restore(t,legs,{q,up,dip,drive,sway,breath,settle})
  const friends=[]
  for(const s of [-1,1]){
   const girl=s===1,h=t-(girl?.087:0)
   const bend=ease(102.014,102.937,h),rise=ease(104.464,105.612,h)
   const brace=pulse(h,104.392,.237),haul=pulse(h,104.887,.322)
   const watch=ease(102.809,103.341,h)
   const yieldSpace=(girl?48:26)*ease(102.947,102.391,h)
   const x=s*(656+yieldSpace-54*bend-13*brace+22*rise+8*haul+(girl?62:9)*(bend-rise))
   const y=(girl?-114:-98)-(girl?164:151)*bend-34*brace+(girl?211:197)*rise+10*settle+5*sway*s
   const z=(girl?-203:-237)+27*bend+12*haul
   const pose=tween('rest','guard',bend)
   for(const leg of pose)leg.splice(6,3,178,-314,244)
   offer(pose,h,girl)
   const feet=[-1,1].map(k=>vec((girl?707:687)*s+(girl?-91:106)*k,-781,(girl?-248:-244)+194*s*k))
   friends.push(actor(girl?'nobara':'megumi',[x,y+shiftY,z+shiftZ],pose,
    {joy:(girl?.036:.014)+(girl?.664:.441)*release,anger:(girl?.514:.223)*(1-release)+.173*haul,
     mouth:girl?.144+.098*brace+.117*haul-.08*release-.093*pulse(t,104.301,.191):.119*haul+.063*pulse(t,105.927,.293),wind:girl?.906:1.079,
     shut:.135*haul+(girl?.237:.095)*release+.156*pulse(h,103.235,.157)+blink(t,girl?103.67:104.273)+.78*blink(t,girl?105.62:105.393),
     roll:s*(.071+.063*haul-.098*release),x:-2*s,y:-1},
    {yaw:-s*(.892+.122*bend-.237*release),turn:-s*(.321+.142*watch-.041*release),
     lean:.071+.171*bend-.204*rise+.073*brace+.011*sin(2.6*h+(girl?1.9:0))*ease(105.75,106.15,h),bank:s*(.021+.052*haul),
     nod:.482-.331*watch-.162*rise+.041*brace+.015*sway,twist:-s*(.08+.085*haul),planted:feet}))
  }
  const [m,n]=friends
  // Root yaw follows the person being lifted. The boot does not pirouette
  // on its heel while that happens. Fix both yaw and sole in street space.
  for(const [i,a] of friends.entries())for(const [j,g] of a.guides.entries()){
    const heading=(i?-1:1)*(i?.993:.913)+.11*(2*j-1)
    g.foot.rotation.set(0,heading-a.body.rotation.y,0)
  }
  const right=ease(102.31,102.69,t)-ease(102.946,103.414,t)+ease(103.904,104.486,t)-ease(105.656,106.182,t)
  const recognise=pulse(t,103.548,.259),catchBreath=pulse(t,104.124,.125)
  const link=1-ease(102.04,102.514,t)
  // Dead weight: as the haul lands his head lags and drops, then he lifts
  // it himself; once up he breathes out and keeps breathing. Every term is
  // exactly zero before 104.78 so the earlier grip and gaze frames stay.
  const y=actor('yuji',center,legs,
   {joy:.114*q+.118*recognise+.574*release,cry:.712+.171*recognise+.112*catchBreath-.213*release+.079*link,
    pain:.615+.166*link-.179*q+.271*drive-.297*release,mouth:.199+.2*recognise-.155*catchBreath+.178*drive-.097*release+.07*pulse(t,106.08,.16),
    wind:.627+.339*drive,anger:.216*drive,shut:.236*(1-q)+.213*pulse(t,102.357,.123)+.978*blink(t,104.046)+.094*drive+.407*blink(t,105.482),
    x:3*(2*right-1),y:1.4,roll:.086*(1-2*right)+.081*drive+.017*sway-.168*link},
   {turn:(2*right-1)*(.255+.601*q),lean:.361-.153*q+.121*dip+.091*drive-.166*up+.012*sin(2.4*t+.8)*ease(105.8,106.2,t),
    nod:.108-.428*q-.039*recognise+.281*up+.118*drive-.228*link+.078*(ease(104.78,104.9,t)-ease(104.93,105.19,t))-.028*(ease(105.04,105.16,t)-ease(105.18,105.42,t))+.014*sin(2.4*t)*ease(105.8,106.2,t),bank:-.049+.124*drive+.045*up-.049*settle,
    twist:-.079+.181*right-.053*drive,
    planted})
  measure(y)
  crew.reach?.(t,{y,n,m},q,up)
  // Operators, not tripods: the wide keeps a breath of hand-held and does
  // not park when the friends arrive; the close-up rides his head; the
  // lift shot trails his rise by a few frames, gives a little as the haul
  // lands and keeps easing in on the three of them after he is up.
  const op=operator(t,t<103.483?64:t<104.702?65:66,t<103.483?.6:t<104.702?.85:.75-.25*ease(105.9,106.5,t))
  if(t<103.483)lens([0,23+211*q,-125],4240-1917*q-46*ease(103.1,103.6,t),-.139+.261*q+op.az,.129-.04*q+op.alt,.027-.051*q+op.roll)
  else if(t<104.702){
    lens(head(y,-22),1067-115*ease(103.41,104.68,t)-18*pulse(t,103.548,.2),-.329+.632*right+op.az,.032+op.alt,-.052+op.roll)
    post.aperture=.571
  }
  else{
   // The operator settles in over the first frames of the shot (frame
   // 6286 keeps its exact framing for the nape probe), then trails him.
   const w=ease(104.77,104.98,t),follow=mix(up,ease(kneeOff,105.705,t-.075),w)
   lens([0,206+173*follow,-92],2472+325*follow-70*(ease(104.78,105.03,t)-ease(105.05,105.45,t))-150*ease(105.7,106.5,t),.217-.429*follow+.04*ease(105.6,106.5,t)+w*op.az,.061+w*op.alt+.0045*giveTo(104.92,t,.1,.4),.019+w*op.roll)
  }
  dust(air,white,.011);air.alpha=.183
  post.expose=ease(106.171,106.56,t)
 }else if(t<109.5){
  crew.place='road';day();dust(air,gold,.061)
  picture(t,d)
 }else if(t<112.5){
  return duet(t,d)
 }else if(t<116)return sleep(t,d,true)
 else{
  lens([0,0,0],600)
  const a=ease(116.93,118.331,t),glide=t-118.34
  title.show(cam,t,ease(115.914,116.786,t),a,false,1.414-.134*a)
  post.outline=0;post.bloom=.101;post.aperture=0;post.fade=ease(119.48,119.99,t)
  if(t>118.34)wing.fly(t,cam,cam.localToWorld(vec(-126+205*(1-Math.exp(-glide/1.25)),44+10*sin(7*t)-9*ease(.3,1.6,glide),-299)),{s:.44,roll:-.638+.12*ease(.2,1.4,glide),rate:.57-.07*ease(.5,1.6,glide)})
 }
}

