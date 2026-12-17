// All lenses cut across the same pair on the same crossing in mm.
import {T,point,vec,lerp,mix,PI,max,min,sin,cos,ease,pulse,jump,sat,profile} from './math.js'
import {axis,ground,range,line,lip,rise} from './eclipse.js'
import {rupture} from './rift.js'
import {trajectory} from './detonation.js'
import {starFall} from './dawn.js'
import {shedding} from './lastWheel.js'
import {impactDust} from './scree.js'
import {skidding} from './skid.js'
import {recoilHalo,strikeBasis} from './crescendo.js'
import {wakes} from './wake.js'
import {fracture} from './breaker.js'
import {light,sun} from './surface.js'
import {red,gold} from './effects.js'
import {punchTo} from './duel.js'
import {radius,arc} from './kneel.js'
import {handheld,shake,impact,creep,snap} from './motion.js'

export const cue=84.5
const launch=83.91,landTime=85.374
const y0=ground+radius(0),up=vec(0,1,0)
const start=[vec(-204,-781,133),vec(206,-781,-121)]
const stood=(x,z)=>line(x,y0,z)
const incident=trajectory(rupture,vec(),0)
export function arch(t){
 const drive=ease(81.723,82.51,t),strike=ease(82.511,83.512,t)
 const heave=ease(82.36,82.973,t)*ease(84.331,83.124,t)
 const wake=ease(83.221,84.373,t)
 const wind=ease(81.353,82.312,t)
 const swing=.294*drive+.706*strike
 const cross=ease(82.713,83.443,t)
 const pull=drive*ease(84.231,83.394,t)
 const reach=sin(PI*cross)
 const shock=ease(cue,cue+.239,t)
 const bend=ease(cue+.11,cue+.588,t)
 const breath=pulse(t,cue+.082,.091)
 const winding=wind*(1.-strike)
 const whip=impact(cue+.018,t,.05,.34)
 const bias=-.319*winding+.176*heave+.668*wake-.276*shock+.164*bend-.07*whip
 const aim={retrieve:ease(83.307,84.281,t),weight:pull,point:line(-1938+2952*cross,1574-837*heave+76*cross,2781-757*heave+111*reach),
    direction:line(.179+.216*cross,-.534-.419*reach,-.873+.584*cross)}
 const dt=max(0,t-(cue+.046)),air=.889
 const flight=min(dt,air),lift=flight*(air-flight)*4905
 const run=4931*(flight-.062*(1.-Math.exp(-flight/.062)))
 // The leading edge doesn't stop on a wet crossing. Continue the
 // lateral velocity into a bounded slide under rolling resistance.
 const skid=.31,u=sat((dt-air)/skid)
 const motion=run+4931*(1.-Math.exp(-air/.062))*skid*u*(1.-.5*u)
 const landing=dt-air
 const hit=landing<=0?0:ease(0,.104,landing)*ease(.41,.104,landing)
 const absorb=ease(-.041,.193,landing)*ease(.913,.193,landing)
 const lag=pulse(landing,.281,.174)
 const back=ease(.089,.366,dt)*ease(.089,-.174,landing)
 const fall=ease(.179,.573,landing)
 const quiver=ease(.019,.147,landing)*Math.sin((landing-.029)*17)*Math.exp(-3.9*Math.max(0,landing))
 const drift=72*shock+294*bend+568*ease(0,air,dt)
 const place=line(drift,2915+lift,range+motion)
 const shift=ease(80.275,81.13,t)
 const roar=.61*pulse(t,80.899,.105)+.86*ease(81.181,81.919,t)*(1.-ease(82.164,82.849,t))+.62*heave+.513*shock
 return {x:place.x,y:place.y,z:place.z,turn:axis-PI-.218*(1-shift)-.251*bend,
    tilt:.258+.221*shift-.078*pulse(t,80.899,.105)-.141*heave-.243*wake-.307*shock-.187*back+.21*hit+.032*lag+.144*quiver+.13*fall,
    spin:.394+(1.7*ease(.112,1.071,dt)+3.9*ease(.78,2.23,dt))/t,swipe:swing,bow:.498*heave+.096*wake-.436*shock-.15*whip+.253*bend-.093*back+.173*hit+.241*absorb+.164*lag+.139*quiver+.189*fall,
    duck:69*heave+51*breath+63*pulse(dt,air+.083,.123)+230*hit+67*lag+47*fall,
    roll:-.075*heave+.127*bend+.06*whip-.242*absorb+.11*quiver-.081*fall,roar:roar+.278*hit+.286*fall,bias:bias-.181*back-.081*lag+.118*quiver,aim}
}
// Replicate the deformed local chest transform without requiring a
// graphics driver. The marker on the real torso is checked separately.
export function archLocal(t,opt=arch(t)){
 const {swipe:s,bow,bias,roar,duck,turn,roll}=opt
 const r=ease(0,.39,s)*(1-ease(.65,1,s))
 const twist=bias+.027*sin(t*1.99)+.31*ease(0,.31,s)-.93*ease(.33,.78,s)+.24*ease(.8,1,s)
 const e=new T.Euler(bow+.013*cos(t*1.71)+.117*r,twist,roll+.015*sin(t*1.72)+twist*.12)
 const origin=vec(opt.x,opt.y,opt.z)
 const scale=1+.026*sin(t*2.304-.71)+.021*roar-.019*r
 return v=>{
   const q=v.clone()
   q.z*=scale
   q.y+=1460
   q.applyEuler(e)
   q.y+=-1460+13*sin(t*2.34)-36*r-duck
   return q.applyAxisAngle(up,turn).add(origin)
 }
}
const hop=(t,a,b)=>sin(PI*ease(a,b,t))
function step(t,i){
 let at=start[i].clone(),dir=i?.188:-.296,tilt=0,height=0
 const stops=i?[[81.46,81.94,201,393,.592,97],[82.366,82.785,183,1332,.696,161]]:
   [[81.95,82.349,-186,858,.192,126],[82.799,83.1,-178,1750,.224,139]]
 for(const [a,b,x,z,angle,mm] of stops){
   const v=ease(a,b,t)
   at.lerp(stood(x,z),v)
   dir=mix(dir,angle,v)
   tilt+=.372*hop(t,a-.094,b-.077)
   height+=mm*hop(t,a,b)
 }
 const heel=ease(83.664,launch,t)
 tilt+=(i?.68:.362)*heel
 at.y=ground+radius(tilt)+height
 at.addScaledVector(vec(sin(dir),0,cos(dir)),arc(tilt))
 return {at,dir,tilt}
}
const arrival=(i)=>stood(i?273:-124,i?535:993)
export function jumpPelvis(t){
 if(t<=cue){
   const dt=t-launch
   return -45+dt*(5612-4905*dt)
 }
 const f=t-cue,span=landTime-cue
 const h=jumpPelvis(cue)
 const vy=(-63-h+4905*span*span)/span
 return h+f*(vy-4905*f)
}
const loadX=profile([[81,-11.23],[81.37,-79],[81.96,83],[82.37,-102],[82.778,39],[83.11,-92],[83.419,74],[83.719,-47],[83.91,-56]])
const loadY=profile([[81,-95.422],[81.31,-109],[81.571,-77],[81.956,-116],[82.129,-84],[82.353,-161],[82.714,-134],[82.957,-295],[83.123,-346],[83.422,-264],[83.719,-347],[83.821,-298]])
const loadZ=profile([[81,-41.16],[81.28,-58],[81.68,48],[81.954,196],[82.182,356],[82.368,617],[82.578,849],[82.778,1108],[83.107,1395],[83.345,1467],[83.649,1461],[83.91,1641]])
const hermite=(u,a,b,m,n)=>a+(3*u*u-2*u*u*u)*(b-a)+u*(1-u)*(m*(1-u)-n*u)
export function cog(t){
 if(t<launch){
   const u=sat((t-83.821)/.089)
   const y=t<83.821?loadY(t):hermite(u,-298,-45,75,5612*.089)
   return line(loadX(t),y,loadZ(t))
 }
 const to=cue-launch,span=landTime-cue
 if(t<cue){
   const v=(t-launch)/to
   return line(mix(-56,-122,v),jumpPelvis(t),hermite(v,1641,2488,1093*to,1440*to))
 }
 if(t<landTime){
   const v=(t-cue)/span
   return line(-122+199*ease(cue,landTime,t),jumpPelvis(t),hermite(v,2488,762,622*span,-970*span))
 }
 const end=ease(landTime+.193,86.697,t),land=ease(landTime,landTime+.151,t)
 const s=sat((t-landTime)/.151)
 return line(77+28*land-109*end,hermite(s,-63,-341,-829,0)+219*end,762-116*land+116*end)
}
export function leaf(t,i,p){
 const s=i?1:-1
 if(t<=launch)return step(t,i)
 const end=arrival(i),roll=i?.215:.293
 const dir=axis+s*roll
 if(t>=landTime){
   const tilt=i?.392*ease(landTime+.32,landTime,t):.136*ease(landTime+.141,landTime,t)
   return {at:end.addScaledVector(vec(sin(dir),0,cos(dir)),arc(tilt)).setY(ground+radius(tilt)),tilt,dir}
 }
 const front=step(launch,i),inAir=ease(launch,launch+.286,t),ready=ease(landTime-.313,landTime,t)
 const beat=ease(launch+.267,cue+.126,t)
 const tuck=i?.45:.73
 const foot=p.clone().add(line(s*(185+41*tuck),i?-572-78*beat:-277-196*beat,i?-327+105*beat:211-248*beat))
 const first=front.at.clone().sub(cog(launch)).add(p)
 const last=leaf(landTime,i,cog(landTime)).at.sub(cog(landTime)).add(p)
 foot.lerp(first,1-inAir).lerp(last,ready)
 const tilt=mix(mix(front.tilt,i?.911:.597,inAir),i?.392:.136,ready)
 return {at:foot,tilt,dir:mix(front.dir,dir,beat)}
}
function fit(p,feet,yaw,bank){
 for(let i=0;i<2;i++){
   const off=vec(i?95:-95,0,0).applyAxisAngle(vec(0,0,1),bank).applyAxisAngle(up,yaw)
   const {at:q}=feet[i]
   const flat=(q.x-p.x-off.x)**2+(q.z-p.z-off.z)**2
   const stop=q.y-off.y+Math.sqrt(max(0,794**2-flat))
   const excess=p.y-stop
   if(excess>0)p.y-=excess
 }
}
export const site=vec(172,-609,399)
export const seat={z:19.83984375,fit:false}
const indentation=profile([[0,0],[1,-0.255188],[2,-0.5736084],[3,-0.9484863],[4,-1.3798218],[6,-2.3779907],[8,-3.5252075],[10,-4.7424316],[12,-6.0251465],[13.44,-6.9691162],[15,-7.9921265],[17,-9.272583]])
export function stop(t){
 const dt=t-cue
 const airgap=439*max(0,-dt)*ease(.162,.044,-dt)
 return seat.fit?seat.z:seat.z+indentation(dt*960)+39*ease(.018,.134,dt)+airgap
}
export function ward(t,d,anchor){
 const dt=t-cue,arm=ease(81.007,81.619,t),hunch=ease(82.498,83.039,t)*ease(83.844,83.223,t)
 const walk=ease(81.271,82.312,t),coil=ease(82.984,83.793,t)*ease(84.184,83.853,t)
 const drive=ease(83.716,84.437,t),recoil=ease(cue+.023,85.037,t),land=ease(85.112,85.446,t)*ease(86.346,85.61,t)
 const guard=ease(85.739,86.71,t),shield=ease(86.103,86.634,t)
 const yaw=axis*ease(81,81.91,t)-.314*coil+.197*drive-.323*recoil+.109*guard
 const roll=-.013+.113*hunch-.103*coil+.043*land
 const p=cog(t)
 const feet=[leaf(t,0,p),leaf(t,1,p)]
 fit(p,feet,yaw,roll)
 const twist=.564-.433*arm-.31*coil+.339*drive-.582*recoil+.274*guard-.127*shield
 const lean=.032+.125*arm+.696*hunch+.291*coil-.051*drive-.407*recoil+.889*land+.351*guard
 const nod=-.557+.105*arm-.367*hunch-.151*coil+.138*drive+.406*recoil-.276*land-.114*guard+.132*shield
 const wrist=[vec(215,396,373),vec(199,512,331)]
 const poles=[],limbs=[]
 for(let i of [0,1]){
   const s=i?1:-1
   const w=wrist[i]
   w.lerp(i?vec(97,594,289):vec(163,449,415),arm)
   w.lerp(i?vec(213,108,-363):vec(272,639,218),hunch)
   w.lerp(i?vec(177,517,437):vec(308,183,-139),coil)
   w.lerp(i?vec(419,221,-392):vec(167,525,428),drive)
   w.lerp(i?vec(559,119,-363):vec(433,379,233),recoil)
   w.lerp(i?vec(398,74,-348):vec(393,168,294),land)
   w.lerp(i?vec(382,223,-278):vec(142,381,331),guard)
   w.lerp(i?vec(494,124,-367):vec(73,741,297),shield)
   if(i){
     w.x+=193*sin(PI*hunch)*(1.-coil)+139*sin(PI*coil)*(1.-drive)+145*sin(PI*drive)
     w.y-=163*sin(PI*hunch)*ease(83.1,82.814,t)
   }else{
     w.x+=126*sin(PI*drive)+49*hunch
     w.y-=54*sin(PI*drive)
   }
   const busy=hop(t,81.372,82.673)
   w.y+=34*busy*sin(6.43*t+i*PI)
   // Transport both bend planes around the moving arm/leg. A fixed
   // knee hint coincident with the shin line inverted during the tuck.
   const pelvis=new T.Quaternion()
   pelvis.setFromAxisAngle(up,yaw).multiply(new T.Quaternion().setFromAxisAngle(vec(0,0,1),roll))
   const hip=vec(95*s,0,0),down=vec(0,-1,0)
   const ankle=feet[i].at.clone().sub(p).applyQuaternion(pelvis.clone().invert())
   const rot=new T.Quaternion().setFromUnitVectors(down,ankle.sub(hip).normalize())
   const k=vec(s*(77+43*hunch),0,321).applyQuaternion(rot).add(hip)
   k.lerp(vec(187*s,-301,i?69:291),1.-arm)
   limbs.push([337,83,87,...w.toArray(),k.x*s,k.y,k.z,131,-682,148])
   if(arm<1){
      const pole=i?vec(337,83,87):vec(-314,42,259)
      const shoulder=vec(s*214.1,i?464:466,22)
      const dir=vec(s*w.x,w.y,w.z).sub(shoulder).normalize()
      const hint=vec(168*s,0,-246).applyQuaternion(rot.setFromUnitVectors(down,dir)).add(shoulder)
      hint.applyEuler(new T.Euler(lean,twist,.008,'YXZ')).applyQuaternion(pelvis).add(p)
      poles.push(pole.lerp(hint,arm))
   }
 }
 const flag=pulse(t,cue+.025,.098)
 const a=d.actor('sukuna',p,limbs,{joy:.208+.383*walk-.242*coil,anger:.728+.263*drive,
   extra:1,shut:.047+.593*pulse(t,83.086,.11)+.56*pulse(t,85.44,.056)+.574*shield,fire:.916,
   mouth:.019+.317*flag+.073*hunch,wind:3.427-.893*arm+1.549*hunch+2.341*flag+3.81*pulse(t,83.113,.093),roll:-.028-.117*hunch,
   x:-.274+.711*arm-.47*drive,y:.23+1.01*arm-.882*hunch},
  {yaw,lean,nod,twist,braceChest:ease(cue-.27,cue-.071,t)*ease(cue+.332,cue+.081,t),bank:.008-.057*hunch-.107*coil-.206*drive+.363*recoil,roll,
   turn:-.081-.151*arm+.142*coil-.164*drive+.527*recoil+.261*shield,planted:feet.map(x=>x.at),hands:[0,0],poles,
   clavicles:[vec(-9.1,-20,22),vec(9.1,-22,22)]})
 const Q=new T.Quaternion()
 for(const [i,{palm,foot}] of a.guides.entries()){
    const {tilt,dir}=feet[i]
    foot.quaternion.copy(a.pelvis.getWorldQuaternion(Q).invert())
    foot.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(tilt,dir,0,'YXZ')))
    palm.node.rotateY((i?-1:1)*.279*(1.-arm)+(i?-.23:.948)*hunch)
 }
 const lock=ease(84.21,cue,t)*ease(84.737,cue+.018,t)
 if(lock>0)punchTo(a,0,anchor,lock,0,81)
 a.challenge={t,lock,anchor,p,feet}
 return a
}
const blast=strikeBasis(archLocal(cue),vec(163.36002,-647.51511,413.22564))
export function challenge(t,d){
 const {crew,demon,cam,beam,street,lens,mix:post}=d
 const opt=arch(t),toWorld=archLocal(t,opt),dt=t-cue
 street('fire',.308)
 d.weather.omens=1
 if(d.gl)(crew.breaker??=fracture(d.scene)).break(t,incident)
 if(d.gl&&lip(t)>.00001)(crew.riseMist??=rise(d.scene)).move(t)
 demon.play(t,opt)
 const target=toWorld(site.clone().add(vec(0,0,stop(t))))
 const a=ward(t,d,target)
 if(d.gl&&t>=landTime){
   ;(crew.skid??=skidding(d.scene)).move(t)
   ;(crew.weight??=impactDust(d.scene,arch,leaf,cog)).grit(t)
 }
 const p=a.body.position
 const tip=point(a.guides[0].palm.node,0,99,0)
 const contact=toWorld(lerp([163.36002, -647.51511, 413.22564],[161.43194, -643.55946, 406.02747],ease(0,.0177,dt)))
 crew.thump={t,tip,contact,goal:target,dt}
 const pan=ease(80.964,82.71,t),duck=ease(82.614,83.613,t),lift=ease(83.718,84.587,t),go=ease(84.93,86.731,t)
 light('#ffd0a4','#7575a7','#fa4933',.946,-.432,.614,-.482)
 if(t<82.64){
    const h=handheld(t,51,1.3),drift=creep(81,82.64,t)
    lens(line(159,1359+128*pan,2221+293*pan),8776-799*pan-420*drift,axis-PI+.719+.297*pan+h.az,-.202+.091*pan+h.alt,-.094+.189*pan+h.roll,1,37)
 }else if(t<83.57){
    const h=handheld(t,52,2.1),drift=creep(82.64,83.57,t)
    lens(line(-53,159-187*duck,1756),3704-558*duck-140*drift,axis-1.113-.268*duck+h.az,-.102+.123*duck+h.alt,.169-.319*duck+h.roll,2+shake(t,[[83.119,8]],.14),32)
 }else if(t<84.93){
    const look=p.clone().add(line(0,458+114*lift+247*ease(.068,.401,dt),437+426*ease(.093,.449,dt)))
    // Push in on the wind-up, get knocked back by the hit, then let the
    // operator ride the shock wave out.
    const h=handheld(t,53,2.2+2.4*Math.exp(-4*Math.max(0,dt))*(dt>0))
    const push=snap(83.95,cue,t)*(1-ease(cue,cue+.35,t)),kick=impact(cue,t,.055,.32)
    lens(look,(3975-971*lift+1169*ease(.074,.54,dt))*(1-.07*push+.06*kick),axis-1.709-.24*lift+h.az,-.106+.182*lift+h.alt-.02*kick,.262-.376*lift+h.roll+.035*kick,shake(t,[[cue,15],[cue+.087,6]],.12)+shake(t,[[launch,4]],.1),36)
 }else{
    const dive=ease(84.913,85.473,t),frame=ease(85.448,86.931,t)
    const shift=ease(84.217,85.611,t)
    const centre=line(571+104*go+36*frame,2131-532*dive+157*frame,3103+694*shift+415*dive-674*frame)
    const h=handheld(t,54,1.6)
    lens(centre,8633+258*dive-2719*frame,axis-1.88-.373*dive-.32*frame+h.az,-.118-.088*dive-.058*frame+h.alt-.012*impact(landTime,t,.07,.4),-.057+.158*dive-.176*frame+h.roll,2.2+shake(t,[[landTime,16],[85.943,6],[86.241,12]],.18),41)
 }
 post.aperture=.131+.092*lift-.087*go+.171*ease(-.129,.057,dt)*ease(.437,.308,dt)
 if(t>=84.93){
   const pull=ease(85.973,86.811,t)
   post.sharp*=.834+.172*pull
   post.aperture=.058+.074*pull
 }
 post.bloom=.438
 post.outline=.824
 post.expose=.062*jump(t,cue,.123)
 const charge=pulse(t,cue-.021,.119)
 const tone=.329*charge+1.592*jump(t,cue,.123)+.623*pulse(dt,.087,.047)+.262*pulse(dt,.226,.063)
 sun.magnet.value.copy(dt<0?tip:contact).lerp(blast.p,.793*ease(.019,.116,dt))
 sun.nova.value.set(1,.153+.221*pulse(dt,.018,.041),.047+.273*pulse(dt,.027,.073)).multiplyScalar(tone)
 if(dt>=0&&dt<.192)d.contact(tip,red,dt*2.29,.74,.32,contact)
 if(d.gl&&dt>=0&&dt<.731){
   // The first few centimetres of air are carried along with the fist,
   // then detach. The slower fragments start in the old contact plane.
   const ignition=blast.p.clone().lerp(contact,.736*ease(.215,.044,dt))
   ;(crew.strikeHalo??=recoilHalo(d.scene)).throw(dt,cam.position,ignition,blast.b,blast.p)
 }
 if(t>82.669&&t<83.599){
   if(d.gl)(crew.crescents??=wakes(d.scene)).paint(t,cam.position,arch,archLocal)
   if(demon.arms){
     sun.magnet.value.copy(point(demon.arms[1].digits[1],0,-273,187))
     sun.nova.value.set(.16,.261,.524).multiplyScalar(pulse(t,83.119,.147)*1.56)
   }
 }
 beam(dt<0?tip:blast.p,tone*.18*ease(.112,.041,dt),red)
 if(t>85.575){
    const ember=pulse(t,85.943,.117),ignition=pulse(t,86.241,.108),echo=ease(86.331,86.94,t)
    const crack=ease(85.804,86.274,t)
    const fulcrum=demon.anchor||toWorld(vec(0,806,-380))
    if(demon.breach)demon.breach.point.copy(contact)
    if(d.gl&&t>=85.8){
       const shed=(crew.remains??=shedding(d.scene)).evaluate(t,demon)
       crew.thump.shards=[shed.detached,shed.live]
    }
    // The source migrates from the point of contact to the hub.
    const anchor=d.gl&&t>=86.014?(crew.whorl??=starFall(d.scene)).release(t,cam.position,demon):fulcrum
    const P=contact.clone().lerp(anchor,crack)
    P.lerp(line(217,1379,7369),echo)
    const heat=.728*ember+1.466*ignition+.346*crack+1.417*echo
    const colour=vec(1,.239,.067).lerp(vec(.384,.762,1),crack)
    sun.nova.value.copy(colour).multiplyScalar(heat)
    sun.magnet.value.copy(P)
    sun.key.value.lerp(vec(.486,.698,1.063),.726*crack)
    sun.rim.value.lerp(vec(.193,.589,1.231),crack)
    post.bloom+=.119*ember+.126*ignition+.214*echo
    post.dusk=.461*crack*(1.-.63*echo)
    post.expose=.013*ember+.031*ignition+ease(86.531,87.091,t)
    beam(P,.199*ember+.592*ignition+.677*echo+.61*crack,colour)
 }
 return a
}
