// Prison: one camera movement to meet the creature and two reverses.
// d.crew.cube consumes the same world-space centre the camera is aimed at.
import {T,point,vec,ease,sin,cos,pulse,mix,PI,sat} from './math.js'
import {seal} from './reveal.js'
import {sun} from './surface.js'
import {blue} from './effects.js'
import {snap as quick,spring,impact,idle,handheld,shake,creep,windup} from './motion.js'
const plant=()=>[vec(-154,-781,29),vec(166,-781,-88)]
const ignition=(p,colour)=>{sun.magnet.value.copy(p);sun.nova.value.copy(colour)}

export function encounter(t,d,c){
 const {actor,lens,mix:post}=d
 const wake=ease(54.092,54.558,t)
 const notice=ease(54.513,54.873,t)
 const u=(t-54)/1.095
 const recoil=pulse(t,54.621,.157)
 const move=ease(54.736,55.36,t)
 // Head and torso lead the notice on a fast-out curve, the arms keep the
 // slower ease so they trail; the hold breathes; a startle on the recoil.
 const lead=quick(54.47,54.8,t),life=idle(t,21)
 const start=impact(54.621,t,.06,.4)
 c.y+=101-74*u+8.2*sin(u*4.31)
 c.x-=39+17.8*sin(u*3.66)
 c.z+=13.1*cos(6.29*u)
 const arms=[
  [233,241,242,-8+112*notice,572-141*notice,235+80*notice,121,-385,37,143,-778,13],
  [385,175,-133,419-139*notice,217-151*notice,117,119,-374,35,146,-779,-41]]
 const g=actor('gojo',[0,-3-28*notice,-36*notice],arms,{
   anger:.391+.322*wake-.443*recoil,joy:.12-.12*wake,fire:.77+.18*recoil,
   x:-1.6-1.65*notice,y:-2.43+.672*wake,roll:-.094+.191*notice,
   wind:1.03+1.16*notice,shut:.77*pulse(t,54.463,.053),mouth:.221*notice+.09*recoil
  },{planted:plant(),lean:.04-.126*notice+.012*life.breath-.03*start,turn:-.198-.23*lead+.012*life.sway,twist:-.101*lead,
    nod:.248-.139*lead+.01*life.breath+.04*start,hands:[1,4],clavicles:[vec(21,-14,21),vec(-17,-5,14)]})
 seal(t,g,1.-ease(54.71,55.193,t))
 // Reacquire the raised centre eye in head space after a quick check
 // of the near corner. The gaze displacement is in corneal mm.
 const target=g.root.worldToLocal(c.clone().add(vec(0,0,113))).sub(vec(0,0,58)).normalize()
 const glance=ease(54.48,54.543,t)*ease(54.912,54.833,t)
 g.pose.gaze.value.set(11.8*target.x-1.37*glance-.31,10.7*target.y-.67+.963*glance)
 g.guides[0].palm.node.rotateY(-.084*(1.-move))
 const focus=c.clone().add(vec(87+14*notice,52-29*u,-16))
 const hh=handheld(t,17,1.4)
 lens(focus,1083-131*u-70*quick(54.5,54.75,t),-.198+.361*u+hh.az,.176-.112*u+hh.alt,-.143+.048*notice+hh.roll,shake(t,[[54.621,3.5]],.12))
 post.sharp-=69-42*move
 post.aperture=.599
 post.nearGate=.434
 post.bloom=.263
 ignition(c,vec(.28,.098,.046).multiplyScalar(.44+.56*wake))
 return g
}

export function recognition(t,d,c,snap){
 const {actor,lens,mix:post,crew}=d
 const a=ease(55.114,55.496,t),b=ease(55.414,55.921,t)
 const u=(t-55.095)/.822
 const intake=pulse(t,55.46,.141)
 const clamp=pulse(t,55.813,.092)
 const turn=ease(55.486,55.765,t),whip=ease(55.508,55.592,t)
 const cross=pulse(t,55.47,.079)
 const h=sin(PI*a)
 // The whip is a snap with a recoil through the torso, not a tween.
 const jolt=impact(55.508,t,.07,.36),head=quick(55.486,55.7,t)
 const g=actor('gojo',[0,-29+21*a+34*b-5*jolt,-38-39*a-9*jolt],
  [[321+71*h,118,-96,-7+298*a,377-43*h-61*a,304-145*a,159,-347,58,147,-749,31],
   [354,226,87,281+113*a,66+263*b,116+109*b,127,-378,24,161,-750,-88]],
  {anger:.743-.558*a+.249*b,brace:.318+.415*clamp,
   pull:-.187*cross,joy:0,pain:.067+.318*b,wind:1.58+.994*b,
   shut:.193*(1-a)+.913*pulse(t,55.217,.039)+.42*clamp,
   mouth:.169+.379*intake+.233*b,
   x:-6.06-1.81*a+15.41*whip,y:-1.64+1.31*a+.79*cross-.718*b,
   fire:.372-.183*b,roll:-.064+.121*turn-.093*clamp},
  {planted:plant().map((q,i)=>q.add(vec((i?1:-1)*16*b,(i?54:119)*b,31*b))),turn:-.323+.438*head+.028*intake,nod:.183-.246*a+.151*clamp+.035*jolt,
    lean:-.076-.094*b-.03*jolt,twist:-.126+.131*turn,
    hands:[4,4],clavicles:[vec(23,-11+33*b,23),vec(-19,12+21*b,17)]})
 // A forearm does not remain palm-open after a startle. Release the
 // crossing before the overhead plates can obscure the lower jaw.
 for(const [i,{palm}] of g.guides.entries()){
   const fold=ease(55.157+i*.093,55.632+i*.141,t)
   const arm=g.guides[i],pull=palm.node.position.clone().sub(arm.fore.position).normalize()
   const dir=pull.clone().lerp(vec(i?.41:-.81,i?.89:.61,.26),.171).normalize()
   const basis=new T.Quaternion().setFromUnitVectors(vec(0,0,1),dir)
   const handAxis=vec(-.54,i?-.842:.842,0).normalize().applyQuaternion(basis)
   palm.node.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(handAxis,dir,handAxis.clone().cross(dir)))
   palm.flex(.221+.628*fold+.097*clamp,4,1,{fan:1.193-.42*fold,portrait:.62})
 }
 const focus=point(g.root,-4+7*turn,-18+7*a,59)
 // Hand-held close-up: snap in on the whip, kick with it, shudder on the clamp.
 const hh=handheld(t,19,1.7)
 lens(focus,541-110*u-38*quick(55.5,55.62,t),.166-.147*a-.019*turn+hh.az,-.076+.137*b+hh.alt,-.11-.111*a+.162*b+hh.roll,
   1.23*clamp+shake(t,[[55.508,3],[55.813,2.5]],.1))
 post.aperture=.482
 post.nearGate=.71
 post.bloom=.357
 crew.cube?.update(t,c,snap,g)
 const lamp=point(g.root,-142+284*whip,-7,128)
 ignition(lamp,vec(.327,.104,.025).multiplyScalar(.617+.57*intake+.27*clamp))
 return g
}

export function seized(t,d,c,snap){
 const {actor,crew,lens,mix:post,beam}=d
 const u=ease(55.937,56.238,t)
 const strained=pulse(t,56.177,.104)
 const kick=ease(56.031,56.319,t)
 const settle=ease(56.192,56.337,t)
 const recoil=pulse(t,56.244,.067)
 const stretch=ease(55.95,56.236,t)
 const collapse=ease(56.226,56.397,t)
 const remaining=1.-collapse
 // Struggle: he braces and shoves against the closing plates; the effort
 // shudders through the torso, each shove answered by the seal.
 const fight=ease(55.925,56.0,t)*(1.-ease(56.19,56.25,t))
 const tremor=(sin(47*t)+.6*sin(73*t+1.3))*fight
 const shove=windup(55.96,56.1,t,.5,.35)*(1.-collapse)
 const yank=impact(56.177,t,.06,.34)
 // Each shoulder takes the load on a different beat. Each authored first
 // set of three values is an elbow *pole*, not a free elbow position.
 const arms=[
  [299+92*u,176+55*u,-16-38*strained,327+196*stretch-116*settle,331+41*u+133*settle+9*tremor,192+86*u-119*recoil-6*tremor+30*shove,
   181,-281,326,137+94*kick,-702+235*kick,26+181*kick],
  [351,197+54*u,-16,388+165*u-131*settle,344+277*u-54*settle-8*tremor,239+38*strained-141*recoil+6*tremor+30*shove,
   144,-335,114,144+71*u,-748+96*kick,-51-214*kick]]
 const g=actor('gojo',[31*strained+9*tremor-34*shove,28+124*u+81*kick-28*shove,-25+217*u+22*yank],arms,
   {joy:0,wind:1.81+2.6*strained,impulse:1.31*recoil,brace:.87,anger:.941-.42*kick,
    fire:.622*(1.-kick),roll:.093*strained,x:4.8-6.97*u,y:-1.7+3.22*strained,
    pain:.13+.62*strained,shut:.119+.819*recoil,mouth:.424+.483*strained},
   {lean:-.104-.218*strained+.16*shove-.07*yank+.02*tremor,twist:.16+.176*u+.045*tremor-.14*shove,turn:.112-.354*stretch,
    bank:-.102*strained+.03*tremor+.06*shove,nod:.129-.197*strained+.08*yank+.1*shove,roll:.101+.099*kick,pitch:-.112*strained,yaw:-.12-.49*kick,hands:[4,4],
    clavicles:[vec(21,-9+14*strained,22),vec(-22,3+29*strained,11)]})
 for(const [i,{palm,fore,foot,shin}] of g.guides.entries()){
   const bend=pulse(t,56.127+.092*i,.091)
   const close=i?.634-.52*u+.72*settle:.773+.192*bend-.413*settle
   const pull=palm.node.position.clone().sub(fore.position).normalize()
   const outside=vec(i?.41:-.81,i?.89:.61,.26)
   const dir=pull.clone().lerp(outside,.333).normalize()
   const side=dir.clone().cross(vec(i?-.76:.69,.17,.89)).normalize()
   palm.node.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,dir,side.clone().cross(dir)))
   palm.flex(close,4,1,{fan:1.+.314*bend,portrait:.71,3:[.182*bend,.081*bend,0]})
   foot.quaternion.setFromUnitVectors(vec(0,1,0),vec(0,-1,0).applyQuaternion(shin.quaternion))
   foot.rotateX(.169+.249*u)
   foot.rotateY((i?1:-1)*.172)
 }
 const lock=ease(56.169,56.559,t)
 const centre=vec(-28+31*lock,333+63*lock,-313+462*lock)
 c.copy(centre)
 // Collapse about an advancing sternum, not the root on the pavement.
 const focus=point(g.chest,0,395,13)
 const offset=focus.clone().sub(g.body.position)
 const draw=ease(56.194,56.384,t)
 g.body.position.copy(focus.lerp(centre,draw)).addScaledVector(offset,-remaining)
 g.body.scale.setScalar(Math.max(.00081,remaining))
 if(remaining<.004)g.body.visible=false
 g.body.updateWorldMatrix(true,true)
 const arc=ease(55.917,56.542,t)
 const tighten=ease(56.321,56.853,t)
 const hh=handheld(t,23,2.6)
 const charge=quick(55.917,56.17,t)*(1.-collapse)
 lens([0,245+108*arc+28*tighten,19+126*tighten],3928+1271*arc-4031*tighten-1500*charge,
   -.339+.571*arc+.213*tighten+hh.az,.11+.071*arc+hh.alt,-.116+.161*arc+hh.roll+.014*impact(56.177,t,.1,.4),
   16*pulse(t,56.362,.098)+shake(t,[[55.93,20],[56.1,16],[56.177,28]],.1)+8*Math.abs(tremor))
 crew.cube?.update(t,c,snap,g)
 const hammer=pulse(t,56.331,.062)
 const p=point(g.guides[0].fore,-37,291,76)
 const q=point(g.guides[1].fore,51,277,79)
 sun.wellA.value.set(p.x,p.y,p.z,remaining*(.761+.39*strained))
 sun.wellB.value.set(q.x,q.y,q.z,remaining*(.296+.341*pulse(t,56.214,.061)))
 post.sumi=0
 post.sharp-=104*tighten
 post.bloom=.31+.261*hammer+.121*strained
 post.gravity=.158*strained+.329*hammer
 post.fade=ease(56.764,57,t)
 beam(centre,.53*hammer,vec(1.,.17,.026))
 ignition(centre,vec(.411,.018,.013).multiplyScalar(.418+2.1*hammer))
 return g
}
