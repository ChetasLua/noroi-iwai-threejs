import {T,orient,point,vec,lerp,sin,cos,abs,ease,sat,mix as interp,tau,PI,max,min,group,add,pulse,jump,profile,data} from './math.js'
import {bend} from './dynamics.js'
import {heightF,finalTracks,lockPose} from './fulcrum.js'
import {pressureWake} from './pressure.js'
import {rupture} from './rupture.js'
import {kata,tween} from './kata.js'
import {light} from './surface.js'
import {insideLine} from './insideLine.js'
import {airborne as turnInAir,centre,displacement,ankles,down as touchdown} from './toss.js'
import {radius,arc as rollTrack} from './kneel.js'
import {blue,red,gold,white,violet} from './effects.js'
import * as M from './motion.js'
import {impact as recoil,spring,softJump,handheld,shake as quake,idle} from './motion.js'

// Exact beats (seconds), striking side, action/answer, stage centre, separation,
// and the original shot references. These are not quantised to output frames.
// Tangent clearances measured on the receiving sleeves / arm (mm).
export const seats=new Map([[40.5,33.121084],[42,17.1948],[42.75,60.7266],[43.5,1.4956],[44.25,81.0361],[47.25,8.8823],[91.5,55.8643],[92.25,48.9512],[92.625,7.7681],[93,23.2588],[93.375,16.1221],[93.75,25.3936],[94.125,-7.2178],[98.25,9.249]])
// Linear and quadratic travel of a skin patch *relative* to the skeletal
// marker during 14 ms follow-through. Ease out only on separation.
export const follow=new Map([[42.75,[3.3,507]],[44.25,[-130.391,639.167]],[91.5,[-1.162,6465.153]],[92.25,[-41.568,0]]])
export const travel=new Map([[42,[[0,0],[2,-0.5805],[4,-1.2065],[6,-1.7953],[8,-2.3486],[10,-2.8637],[12,-3.3393],[13.44,-3.6557]]],[43.5,[[0,0],[2,-0.5209],[4,-1.019],[6,-1.3158],[8,-1.0639],[10,-0.7778],[12,-0.4535],[13.44,-0.1977]]],[47.25,[[0,0],[2,-1.1317],[4,-2.1669],[6,-2.4921],[8,-2.6727],[10,-2.7948],[12,-2.8524],[13.44,-2.8475]]],[92.625,[[0,0],[2,-1.6996],[4,-3.3217],[6,-4.7729],[8,-6.0502],[10,-7.1498],[12,-8.0717],[13.44,-8.6244]]],[93,[[0,0],[2,-0.496],[4,-0.9218],[6,-1.1728],[8,-1.2714],[10,-1.2314],[12,-1.0478],[13.44,-0.8525]]],[93.375,[[0,0],[2,-1.6718],[4,-2.9316],[6,-3.8955],[8,-4.7665],[10,-5.6894],[12,-6.5019],[13.44,-6.9716]]],[93.75,[[0,0],[2,-0.7568],[4,-1.4443],[6,-1.956],[8,-2.2939],[10,-2.4433],[12,-2.417],[13.44,-2.3027]]],[94.125,[[0,0],[2,-1.1757],[4,-2.1376],[6,-2.6991],[8,-3.2177],[10,-3.6669],[12,-4.0419],[13.44,-4.2831]]],[98.25,[[0,0],[2,0.1036],[4,0.1134],[6,0.1173],[8,0.1134],[10,0.088],[12,0.0138],[13.44,-0.0702]]]])
const compliant=new Map([...travel].map(([at,points])=>[at,profile(points)]))
function drift(at,t){
 if(travel.has(at)){
   // The finger pad that takes the force is not necessarily the first
   // ridge to pass the lip on entry and again on disengagement.
   let x=compliant.get(at)(t*960)*(1-ease(.018,.049,Math.abs(t)))
   if(at===47.25)x+=.562*ease(0,.00372,-t)*(1-ease(.012,.034,-t))
   if(at===94.125)x+=.372*ease(0,.0014,-t)*ease(.009,.003,-t)
   if(at===93.375){
     x+=2.08*ease(0,.0017,-t)*ease(.019,.007,-t)+1.35*ease(.0014,.004,-t)*ease(.010,.006,-t)
     x+=3.24*ease(.03,.041,t)*ease(.057,.046,t)
   }
   if(at===93)x+=.159*ease(.01398,.01663,t)*ease(.031,.023,t)
   if(at===43.5)x+=.708*ease(.0137,.0169,t)*(1-ease(.022,.036,t))
   return x
 }
 const [v,a]=follow.get(at)??[0,0]
 const x=sat(t,-.011,.019)
 if(at===92.25){
   // The inside ridge holds for 4.2 ms. The next ridge, 9.3 mm up
   // the sleeve, is moving away in the other direction. A quadratic
   // between the end points drove the second ridge through the guard.
   // Use the smooth maximum of both measured contact trajectories.
   const lead=x*v,trail=67.39*x-.462
   return .5*(lead+trail+Math.hypot(lead-trail,.018)+.462-Math.hypot(.462,.018))*(1-ease(.018,.055,Math.abs(t)))
 }
 return x*(v+a*x)*(1-ease(.018,.055,Math.abs(t)))
}
// A spinning shoe needs the longer forearm clearance below the wrist.
// 195 mm gives the heel room, but drives the top of the shoe through a thumb.
export const guardLine=(at,kind)=>at===91.5?133:kind==='rise'?236:195
export const guardOffset=(at,t=0)=>(seats.get(at)??51)+drift(at,t)
export const offset=(at,t=0)=>(seats.get(at)??0)+drift(at,t)
const lightPatch=new Map([
 [98.25,vec(1.6,-27.39,29.49)],[94.125,vec(3.06,-20.52,-20.1)],
 [93.75,vec(12.14,-10.55,-.43)],
 [93.375,vec(-9.56,-28.4,-42.1)],
 [93,vec(13.1,.4,-35.9)],[92.625,vec(10.6,-39,17.7)],[92.25,vec(-8.3,-6.1,-33.6)],[91.5,vec(11.7,-31.1,2)],[40.5,vec(-2,2,-5)],[42,vec(-13,38,5)],[42.75,vec(-12,-37,-20)],
 [47.25,vec(18.8,-32.3,8.7)],[43.5,vec(-3,1,-13)],[44.25,vec(-30,-26,-11)]
])
const shoeMark=kind=>kind==='spin'?vec(0,-73,-48):vec(0,-73,-34)
// Head-local aim marks. The jaw cross, cheek jab, rising blow and last
// hook do not have a shared origin. The surface solver picks the exact
// leading ridge after the receiving head and the fist have both turned.
export const aimMark=at=>at===93.375?[64,-32,63]:at===93.75?[4,-95,55]:at===94.125?[73,-2,48]:[0,-68,70]
export const bootContact=(node,kind)=>node.localToWorld(shoeMark(kind))
export const A=[
 [40.5, 1,'jab','block',-815,713,.38,-.254,3590],
 [41.25,-1,'hook','slip',-962,721,.05,.18,2460],
 [42,1,'spin','hit',-571,834,-.237,-.126,3855],
 [42.75,-1,'kick','block',-111,831,.129,.772,4020],
 [43.5,1,'cross','hit',178,677,-.38,.228,2772],
 [44.25,-1,'rise','block',304,734,.463,-.48,3198],
 [47.25,1,'jab','launch',125,759,-.142,-.174,3180]
]
export const B=[
 [91.5,1,'spin','block',-1289,801,.439,-.32,3460],
 [91.875,-1,'cross','slip',-1098,720,.194,-.127,2839],
 [92.25,-1,'hook','block',-1162,701,.22,-.17,2810],
 [92.625,1,'kick','hit',-1047,820,.16,-.21,3358],
 [93,1,'cross','hit',-678,686,-.51,.118,2468],
 [93.375,1,'jab','hit',-204,721,.183,-.094,2299],
 [93.75,1,'rise','hit',194,677,-.202,-.264,2393],
 [94.125,1,'hook','launch',746,678,.088,-.293,3364],
 [98.25,1,'clash','clash',0,1216,0,.006,3838]
]
// Contact poses are intentionally kept short in local space. Moving the
// full-reach pose *and* blending that towards the target swept the wrist
// through its partner before the beat. Only the final IK pass extends it.
function arms(right,left){
 return [right,left].map((p,i)=>[...kata.guard[i].slice(0,3),...p,...kata.guard[i].slice(6)])
}
const guard=arms([137,435,231],[148,547,189])
const tucked=arms([162,425,216],[133,584,184])
const dodge=arms([200,361,217],[175,466,177])
const sideGuard=arms([133,637,226],[137,531,243])
const recoilGuard=arms([209,397,197],[218,470,198])
const castBack=arms([337,251,212],[336,263,151])
const draw=arms([187,309,104],[143,535,214])
const drawLow=arms([185,223,143],[151,523,212])
const drawWide=arms([258,362,140],[147,518,202])
const chamber=arms([221,322,127],[142,518,222])
const push=arms([141,416,289],[166,434,153])
const liftPose=arms([156,309,258],[162,446,140])
const sweepPose=arms([231,451,241],[164,427,145])
const balance=arms([378,167,-159],[111,504,212])
const skidPose=arms([326,487,409],[257,133,-392])
const brake=arms([232,164,241],[381,229,-242])
const airborne=arms([371,201,-208],[235,423,264])
const mirror=pose=>[pose[1],pose[0]]
const accents={
 jab:  [draw,push],cross:[mirror(draw),mirror(push)],clash:[draw,push],
 hook: [drawWide,sweepPose],rise:[drawLow,liftPose],
 spin: [chamber,airborne],kick:[chamber,balance]
}
export const gait=(phase,running=true)=>{
 const reach=running?371:179
 let legs=[0,1].map(i=>{
  let a=tau*phase+i*PI,c=cos(a),s=sin(a),lift=max(0,s)
  if(running)return [244,317-67*c,256*c,174,365+215*c,353*c-121-102*lift,149,-223+178*lift,-c*reach*.71,127,-611+245*lift,-c*reach]
  return [213,173+18*c,91*c,215,-86+49*c,c*195,107,-389+31*lift,-c*109+66,109,-778+79*lift,-c*reach]
 })
 return legs
}
export function smear(parent){
 // Keep the same exposure duration whether rendering 24, 60 or 120 Hz.
 let root=group(parent),list=[]
 for(let side=0;side<2;side++){
  let g=new T.BufferGeometry()
  let p=[],uv=[],ix=[]
  for(let j=0;j<15;j++){
   p.push(0,0,0,0,0,0);uv.push(j/14,0,j/14,1)
   let k=2*j;if(j<14)ix.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  data(g,'position',p);data(g,'uv',uv,2);g.setIndex(ix)
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{tone:{value:side?vec(1,.046,.081):vec(1,.63,.17)},alpha:{value:1}},
   vertexShader:'varying vec2 a;void main(){a=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 a;uniform vec3 tone;uniform float alpha;void main(){
    float h=abs(a.y-.5),body=1.-smoothstep(.06,.5,h);
    float s=sin(a.y*43.+a.x*1.5);
    float line=smoothstep(.21,.95,s)*smoothstep(.11,.31,h)*(1.-smoothstep(.31,.5,h));
    gl_FragColor=vec4(tone+vec3(.35)*line,alpha*(.61*body+.35*line)*pow(1.-a.x,1.36));
   }`})
  let mesh=add(root,g,mat);mesh.frustumCulled=false;mesh.renderOrder=2
  list.push({mesh,g,track:[],last:-2})
 }
 return {root,run(i,cam,time,id,p,width,level){
   let state=list[i],{mesh,g,track}=state;root.visible=true
   if(time-state.last>.12||state.last>=time||id!==state.id)track.length=0
   state.id=id;state.last=time;track.unshift({time,p})
   const start=time-.056
   while(track.length>2&&track[track.length-2].time<=start)track.pop()
   mesh.visible=track.length>1&&level>.015
   if(!mesh.visible)return
   // Shutter samples arrive in clusters. Use elapsed time as the ribbon
   // parameter rather than giving a 1 ms and a 12 ms segment equal weight.
   const span=min(.056,time-track.at(-1).time),up=cam.getWorldDirection(vec()),points=[]
   let n=1
   for(let j=0;j<=14;j++){
    const at=time-span*j/14
    while(n+1<track.length&&track[n].time>at)n++
    const a=track[n],b=track[n-1]
    points.push(lerp(a.p,b.p,sat((at-a.time)/(b.time-a.time))))
   }
   for(let j=0;j<=14;j++){
    const u=j/14,b=points[j]
    const dir=points[min(14,j+1)].clone().sub(points[max(0,j-1)]).cross(up)
    dir.normalize().multiplyScalar(width*(1.-.7*u))
    for(let k=0;k<2;k++){let x=b.clone().addScaledVector(dir,k?1:-1);g.attributes.position.setXYZ(j*2+k,x.x,x.y,x.z)}
   }
   mesh.material.uniforms.alpha.value=level;g.attributes.position.needsUpdate=true
 }}
}

// A single C1 rail per take. Changing the striking side or the nearest cue
// never changes the camera. Keys are t, aim x/y, distance, pan, tilt, roll.
// Angles use radians. Stay on the same side of the line of action.
function rail(keys,fov){
 const curves=keys[0].slice(1).map((_,i)=>profile(keys.map(key=>[key[0],key[i+1]])))
 return (t,lens,impulse=0,op=null)=>{
  const [x,y,d,pan,tilt,roll]=curves.map(fn=>fn(t))
  if(op)lens(vec(x+impulse*7+op.dx,y+impulse*13+op.dy,0),(d-impulse*24)*(1-op.push),pan+op.az,tilt+op.alt,roll+.006*impulse+op.roll,0,fov)
  else lens(vec(x+impulse*7,y+impulse*13,0),d-impulse*24,pan,tilt,roll+.006*impulse,0,fov)
 }
}
// Seat both wide exchanges low enough to see the support transfer.
// The launch shot and the portraits remain deliberately tight.
const firstTake=rail([
 [39.6,-2725,191,3880,-.136,.041,-.082],
 [40.5, -837,-11,3712,.121,.047,-.117],
 [41.25,-943, -16,3620, -.155,.034,.064],
 [42,   -561,119,3760,-.176,-.043,-.021],
 [42.75,-102, 44,3670, .027,.386,.057],
 [43.5,  182, -27,3685,-.517,-.046,.162],
 [44.25, 314, 15,3560, .284,-.223,-.071],
 [45,    360,125,3240, .349,-.131,-.033]
],33)
// First exchange only (39-48 s): an operator wraps the rail. A 3/4 angle that
// swings to favour the receiving face, a push-in that peaks just after each
// scored contact (with a breath of pull-back before it), an impact kick and
// shoulder-rig life. The rail keys and the cut stay exactly as they were.
const firstBeats=A.slice(0,6)
const quarter=profile([[39.6,.05],...firstBeats.map(c=>[c[0]-.08,.2-.06*c[1]]),[45,.24]])
const rake=profile([[39.6,0],...firstBeats.map(c=>[c[0]-.08,c[2]==='kick'||c[2]==='rise'?-.05:.03]),[45,.02]])
// A hit lands with a two-frame attack, then rings down (no one-frame step).
// It starts 25 ms after the scored time: the fist stays seated on the
// measured surface for the whole lock window, and only then does the body give.
// 4 arguments: first-exchange form. 5 arguments: second-exchange form.
const struck=(c,t,peak,zeta,attack)=>attack===undefined?M.impact(c+.025,t,peak,zeta)*ease(0,.034,t-c-.025):recoil(c,t,peak,zeta)*sat((t-c)/attack)**2*(3-2*sat((t-c)/attack))
// The camera kick of the launch waits until the last baked footfall of the
// shot (47.303 s) so the splash stereo pans in src/rainstep.js still match.
const firstHits=[...firstBeats.filter(c=>c[3]!=='slip').map(c=>[c[0],c[3]==='hit'?1:.55]),[47.29,1.5]]
// The 39.6-45 operator (3/4 swing, push-ins, jolts) is ready but off: every
// footfall's stereo pan in src/rainstep.js is baked from the screen position
// of the boot under this camera, and rainstepQA requires that table byte for
// byte. Turned on 2026-12-17 together with `node check/bakeSteps.mjs --write`
// and the matching STANCE table in score.py (footstep pans follow the camera).
const retake=true
// outsoleQA ray-casts fixed pixels of the boot at exactly frame 2500 under
// the rail camera: the operator eases back onto the rail around that instant.
const pin=t=>1-Math.exp(-(((t-2500/60)/.16)**2))
const CLOSE=.96
function operator(t,lens,amt=2.2,az=0,alt=0,w=1,close=1){
 const h=M.handheld(t,7,amt*w)
 let push=0
 for(const c of firstBeats){
  if(c[3]==='slip')continue
  const k=c[3]==='hit'?1:.6
  push+=k*(.085*max(0,struck(c[0],t,.13,.62))-.025*pulse(t,c[0]-.13,.075))
 }
 // The impact kick is a damped jolt of the rig (low bandwidth), not
 // per-frame noise: the film's lens shake stays zero in the exchanges.
 let jolt=0,tip=0
 for(const [c,k] of firstHits){jolt+=k*struck(c,t,.055,.28);tip+=k*struck(c,t,.075,.34)}
 push*=w;jolt*=w;tip*=w;az*=w;alt*=w
 close=1-(1-close)*w
 return (p,d,pan,tilt,roll,sh=0,fov)=>lens(p,d*(close-push),pan+az+h.az+.0045*jolt,tilt+alt+h.alt-.0035*tip,roll+h.roll+.004*jolt,sh,fov)
}
const rushTake=rail([
 [90,    -4670,201,3940, .142,.033,.073],
 [90.655,-2570, -47,4110,.181,-.168,-.078],
 [91.5,  -1277,105,3820, .206,-.161,-.042],
 [91.91, -1150, 32,3590, .201,-.057,-.079],
 [92.26, -1091,-37,3580,.053,.167,.086],
 [92.59, -1031, -4,3570,-.036,.033,-.114],
 [93,     -602,373,2160,-.274,.133,.063],
 [93.375, -149,447,1626,.176,.081,.044],
 [93.75,   239,284,2195,.216,-.174,-.099],
 [94.125,  795, 54,3550,.031,-.044,-.114],
 [94.45,  1165,265,3820, .142,-.112,-.061]
],33)
const firstLaunch=rail([
 [47,    76,348,3220,-.466,-.081,-.163],
 [47.25,210,382,2530,-.246,-.164,-.124],
 [47.656,865,201,4210, .063,-.106,-.046],
 [48,  1192,81,5310, .178,.021,.064]
],31)
const lastLaunch=rail([
 [94.45,1274,254,4050, .153,-.131,.033],
 [94.91,1949,376,4894,-.192,.053,-.026],
 [95.47,2201,-18,5048,-.477,.145,-.088],
 [96,   2327,-73,5152,-.722,.153,.029]
],37)
const finalClash=rail([
 [97.458, -109,  -88,4760,-.578,.143,-.108],
 [97.89, -19,-105,4560,-.352,.023,-.144],
 [98.25, -41,-107,3641,-.072,.044,-.075],
 [98.48,  116,  -58,3874,.119,.041,.028],
 [98.77,  329, -37,3898,.341,.106,.076],
 [99,     452, 27,3810,.463,.163,.116]
],31)
// Operator for the second fight only: a shoulder rig that breathes between
// beats, eases back a hair before each landed blow, then punches in and
// shakes on contact. Strength per score beat; the beats are the B table.
// No lens-shake channel here (the rig is audited for a clean optical path):
// the jolt is a damped bump of the aim point and roll with a 2-frame attack.
const blows=[[91.5,.45],[92.25,.5],[92.625,.85],[93,.8],[93.375,.75],[93.75,1],[94.125,1.5],[98.25,1.4]]
function operator2(t){
 const hand=handheld(t,7,t>=97.458?1.7:t>=94.45?1.3:2.2)
 let push=0,dy=0,dx=0,roll=hand.roll
 for(const [c,k] of blows){
  const hit=softJump(t,c+.008,.28,.1)
  const bump=struck(c+.008,t,.075,.3,.034)
  push+=k*(.045*hit-.012*pulse(t,c-.09,.07))
  dy-=k*(10*hit+14*bump)
  dx+=k*7*bump
  roll+=k*.0045*bump
 }
 // Exchange (90-94.45): swing a little off the flat profile toward a 3/4 view.
 const quarter=t<94.45?.13*ease(90.08,90.66,t)*(1-ease(93.95,94.45,t)):0
 return {az:hand.az+quarter,alt:hand.alt,roll,push,dx,dy,kick:0}
}

// A fixed elbow hint can become collinear as the wrist crosses its line.
// Transport the bend plane with the limb instead. Both legs and arms share
// a rest axis pointing down; a forward ankle swing therefore raises the knee.
const down=vec(0,-1,0),up=vec(0,1,0)
export const floorY=-855+radius(0)
function pole(start,end,hinge){
 const axis=end.clone().sub(start).normalize()
 return hinge.applyQuaternion(new T.Quaternion().setFromUnitVectors(down,axis)).add(start)
}
function armPole(shoulder,end,side,flare=0){
 return pole(shoulder,end,vec(side*(168+127*flare),0,-246+136*flare))
}
// Shortest-arc Y -> bone orientation is undefined at straight down. A
// shared bend-plane normal instead keeps the cuff, fist and trouser seam
// from rotating half a turn as the limb passes vertical.
function alignPair(upper,lower,end,hand=false){
 const a=lower.position.clone().sub(upper.position).normalize()
 const b=end.position.clone().sub(lower.position).normalize()
 const normal=a.clone().cross(b).normalize()
 if(hand)normal.negate()
 const basis=new T.Matrix4()
 upper.quaternion.setFromRotationMatrix(basis.makeBasis(normal,a,normal.clone().cross(a)))
 lower.quaternion.setFromRotationMatrix(basis.makeBasis(normal,b,normal.clone().cross(b)))
 if(hand){
  end.quaternion.copy(lower.quaternion)
  end.rotateY(upper.position.x>0?1.36:-1.36)
 }
}
// Solve through the front of the fist. The last 92.07 mm travel with the
// forearm, so the wrist never needs a compensating angle at full extension.
// Keep a few degrees in the elbow as partners separate. The hard clamp at
// maximum reach still allows a derivative spike when the wrist comes back.
function softenReach(anchor,tip,limit){
 const d=tip.distanceTo(anchor),start=limit-41
 if(d>start)tip.lerp(anchor,1-(start+41*Math.tanh((d-start)/41))/d)
}
export function punchTo(a,index,goal,weight,arc=0,scoop=0,undercut=0){
 if(weight<=0)return
 const {arm,fore,palm}=a.guides[index],hand=palm.node,side=index?1:-1
 const end=point(hand,0,99,0).lerp(goal,weight)
 const bow=sin(PI*weight)
 end.z+=arc*bow
 end.y+=scoop*bow
 const shoulder=arm.position,tip=a.chest.worldToLocal(end)
 softenReach(shoulder,tip,672)
 const axis=hand.position.clone().lerp(tip,weight)
 const hint=armPole(shoulder,axis,side,undercut===null?0:undercut?undercut*weight:arc?weight*.5:0)
 const elbow=bend(shoulder,tip,hint,303,376.07,vec(side,-.6,-.4))
 const wrist=tip.clone().lerp(elbow,92.07/376.07)
 orient(arm,shoulder,elbow,300);orient(fore,elbow,wrist,300)
 hand.position.copy(wrist)
 alignPair(arm,fore,hand,true)
}
// Four tips coming down on the slick road. Each bend is calibrated to
// the lowest vertex of its particular pad (local depth 112.5 mm).
// The thumb is on the uphill side. World-space pose holds through load.
export const clawStart=95.411,clawEnd=95.517
const axisHand=vec(-.81,-.54,-.164).normalize(),edgeHand=axisHand.clone().cross(up).normalize()
const palmTurn=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
 edgeHand,axisHand,edgeHand.clone().cross(axisHand)))
const seatAngles=[-.10756645,-.26602730,-.23233192,.12795708]
function arrest(a,t,g){
 const k=ease(95.173,clawStart,t)*ease(95.796,clawEnd,t)
 if(!k)return
 const {arm,fore,palm}=g,hand=palm.node
 const start=arm.position,tip=point(hand,0,0,0)
 const joint=vec(3071,-855+112.5*hand.scale.x+.079,-327)
 const reach=tip.lerp(joint,k)
 reach.y+=76*sin(k*PI)
 reach.z-=171*sin(k*PI)
 reach.x-=65*sin(k*PI)
 const p=a.chest.worldToLocal(reach)
 if(p.distanceTo(start)>577){
   const d=p.distanceTo(start)
   p.lerp(start,1-(577+9*Math.tanh((d-577)/9))/d)
 }
 const normal=armPole(start,p,-1,.56*k)
 normal.lerp(a.chest.worldToLocal(vec(3415,-578,-499)),k*.69)
 const elbow=bend(start,p,normal,303,284,vec(-1,-.6,-.4))
 const q=hand.quaternion.clone()
 orient(arm,start,elbow,300);orient(fore,elbow,p,300);hand.position.copy(p)
 alignPair(arm,fore,hand,true)
 const world=a.chest.getWorldQuaternion(new T.Quaternion()).invert()
 hand.quaternion.copy(q).slerp(world.multiply(palmTurn),k)
 let opts={fan:1.19+.60*k,portrait:.49*(1-k),4:[.028*k,.068*k,.041*k,.043*k]}
 for(let i=0;i<4;i++)opts[i]=[seatAngles[i]*k,0,0]
 palm.flex(interp(.129,.098,k),0,1,opts)
 palm.bearing.value=k
}
function supportFrame(center,pose){
 const {yaw,planted,pitch=0,roll=0}=pose
 const rotation=new T.Quaternion().setFromAxisAngle(up,yaw)
 rotation.multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,0,roll,'ZYX')))
 // A long split step lowers the hips rather than silently shortening a
 // world-space print during the reach clamp in the two-link solve.
 for(const [i,foot] of planted.entries()){
  const hip=vec(i?95:-95,0,0).applyQuaternion(rotation)
  const r2=(foot.x-center.x-hip.x)**2+(foot.z-center.z-hip.z)**2
  const support=1-ease(floorY+180,floorY+280,foot.y)
  if(!support)continue
  const cap=foot.y-hip.y+Math.sqrt(max(0,788**2-r2))
  const overflow=center.y-cap
  center.y-=.5*support*(overflow+Math.sqrt(overflow*overflow+2116))
 }
 return rotation
}
function performActor(actor,id,center,raw,face,pose){
 const {planted,lean=0,twist=0,bank=0,pressure=0}=pose
 // The metatarsal rolls while the instep straightens. Integrate the
 // measured tread profile; rotating around a fixed heel skates the toe.
 const tilt=pressure*(1-(pose.air||0)),rise=radius(tilt)-radius(0)
 const roll=tilt>0?vec(0,rise,rollTrack(tilt)).applyAxisAngle(up,pose.yaw-pose.pivot):null
 if(roll&&pose.toeCarry)planted[1].add(roll)
 const rotation=supportFrame(center,pose).invert()
 if(roll&&!pose.toeCarry)planted[1].add(roll)
 const limbs=raw.map((p,i)=>{
  const side=i?1:-1,shoulder=vec(205*side,486,0),wrist=vec(side*p[3],p[4],p[5])
  const elbow=armPole(shoulder,wrist,side)
  const ankle=planted[i].clone().sub(center).applyQuaternion(rotation)
  const knee=pole(vec(95*side,0,0),ankle,vec(side*(59+(i?(pose.rearBend||0):104*(pose.footLift||0)+(pose.fanKnee||0))),0,337))
  return [elbow.x*side,elbow.y,elbow.z,p[3],p[4],p[5],knee.x*side,knee.y,knee.z,p[9],p[10],p[11]]
 })
 const a=actor(id,center,limbs,face,{...pose,hands:[0,0]})
 // In a scored exchange the torso recoil is already an analytic pulse in
 // the pose. Do not integrate a second hit once per displayed subframe.
 a.chest.position.set(0,0,0)
 a.chest.rotation.set(lean,twist,bank,'YXZ')
 for(const [i,g] of a.guides.entries()){
  alignPair(g.arm,g.fore,g.palm.node,true)
  alignPair(g.leg,g.shin,g.foot)
  // Plant direction belongs to the road. The belt can rotate over it.
  const lift=ease(floorY+4,floorY+229,planted[i].y-(i?rise:0))
  const air=pose.air||0
  const flex=i?.46*lift+(.252+.351*(pose.trailB||0))*air:(.193+.286*(pose.skid||0)+.456*(pose.cock||0))*lift
  const turn=-(pose.pivot||0)*(1-lift)
  g.foot.rotateY(turn);g.foot.rotateX(flex+(i?tilt:0))
  if(!i&&pose.toe)g.foot.quaternion.slerp(pose.toe.rotation,pose.toe.lock)
  if(!i&&pose.toe?.free){
    const upBoot=up.clone().applyQuaternion(g.foot.quaternion)
    const calf=vec(0,-1,0).applyQuaternion(g.shin.quaternion)
    const a=upBoot.angleTo(calf)
    const turn=new T.Quaternion().setFromUnitVectors(upBoot,calf)
    turn.slerp(new T.Quaternion(),1-pose.toe.free*sat(1-.377/(a+.00001)))
    g.foot.quaternion.premultiply(turn)
  }
  if(air>0&&!i)g.palm.node.rotateY(.291*air)
  if(pose.openHand>0){
   const spread=pose.openHand
   g.palm.flex(.98-(i?.93:.851)*spread,0,1,{fan:1+spread*.27,portrait:spread*.68})
   if(!i||!pose.toeCarry){
     g.palm.node.rotateY(spread*(i?.93:-.78))
     g.palm.node.rotateX((i?.15:-.21)*spread)
   }
  }
  if(!i&&pose.arrest)arrest(a,pose.arrest,g)
  if(pose.rollRelease){
   const grounded=rotation.clone().multiply(new T.Quaternion().setFromAxisAngle(up,pose.yaw-pose.pivot))
   grounded.multiply(new T.Quaternion().setFromAxisAngle(vec(1,0,0),i?tilt:0))
   g.foot.quaternion.slerp(grounded,1-ease(0,119,planted[i].y-floorY-(i?rise:0)))
  }
  if(pose.throw>0){
   const bootUp=up.clone().applyQuaternion(g.foot.quaternion)
   const calf=vec(0,-1,0).applyQuaternion(g.shin.quaternion)
   const a=bootUp.angleTo(calf)
   const release=ease(floorY+132,floorY+248,planted[i].y)
   const q=new T.Quaternion().setFromUnitVectors(bootUp,calf)
   q.slerp(new T.Quaternion(),1-release*sat(1.-.217/(a+.001)))
   g.foot.quaternion.premultiply(q)
  }
 }
 return a
}

// Separate the silhouettes on the wider gestures. These are stance marks,
// not additional events: camera targets and score times stay on the edit.
const clearance=new Map([
 [A[0],439],[A[1],59],[A[2],16],[A[3],196],[A[4],323],[A[5],195],[A[6],138],
 [B[0],193],[B[1],217],[B[2],426],[B[3],55],[B[4],251],[B[5],176],[B[6],71],[B[7],205],[B[8],149]
])
const stageX=(cue,side)=>cue[4]-side*(cue[5]+clearance.get(cue))*.5
const printAt=(x,side,i,narrow=0)=>vec(x+side*(i?-215+narrow:224-narrow),floorY,side*(i?-137:137))
const cueTracks=[A,B].map(plan=>{
 const chain=plan.slice(0,-1)
 const arrival=chain[0][0],start=arrival-1.5,end=chain.at(-1)[0]
 const tracks=[1,-1].map(side=>{
  const startX=stageX(chain[0],side),speed=(startX+5031)/1.27
  const keys=chain.map(cue=>[cue[0],stageX(cue,side)])
  const travel=profile([[arrival-.1,startX],...keys,[end+.1,keys.at(-1)[1]]])
  const approach=elapsed=>elapsed<1.04?-5031+speed*elapsed:
   startX-speed*Math.max(0,1.5-elapsed)**2/.92
  function root(t){
   if(t<arrival)return side===1?approach(t-start):startX
   return travel(t)
  }
  // Narrow a running stance before a long stride. Otherwise the front
  // ankle lands outside the reach of the hip during double support.
  const widths=keys.map(([,x],n)=>{
   if(!n)return 0
   if(chain[n]===B[7])return side===1?-17:18
   const span=max(abs(keys[n-1][1]-x),abs((keys[n+1]?.[1]??x)-x))
   return chain[n][3]==='slip'&&side===1? -38:97*ease(183,514,span)
  })
  function print(t,i){
   if(t<arrival&&side===1){
    const phase=2.4*(t-start)+i*.5-.58,n=Math.floor(phase)
    if((n-i*.5+.58)/2.4>1.25)return printAt(startX,side,i)
    const step=ease(.34,1,phase-n)
    const stamp=k=>{
     const touchdown=(k-i*.5+.58)/2.4
     if(touchdown>1.25)return printAt(startX,side,i)
     return vec(approach(touchdown+.17/2.4),floorY,i?-137:137)
    }
    const out=stamp(n).lerp(stamp(n+1),step)
    out.y+=271*sin(PI*step)*(1-.55*slideAt(t,plan))
    return out
   }
   let n=0
   while(n+1<keys.length&&keys[n+1][0]<=t)n++
   const [t0,x0]=keys[n],out=printAt(x0,side,i,widths[n])
   if(n+1===keys.length)return out
   const [t1,x1]=keys[n+1],u=(t-t0)/(t1-t0)
   // Double support at each transfer. Set the supporting boot before a
   // single-legged pose, and land the free foot first as that pose unwinds.
   const set=chain[n+1][1]===side&&chain[n+1][2]==='kick'
   const land=chain[n][1]===side&&chain[n][2]==='kick'
   const first=set?1:land?0:(x1-x0)*side>0?0:1
   const step=i===first?ease(.023,set?.435:.487,u):ease(.508,.978,u)
   const stride=printAt(x1,side,i,widths[n+1]).x-out.x
   out.x+=stride*step
   out.y+=min(78,abs(stride)*.33)*sin(PI*step)
   return out
  }
  function transfer(t){
   if(t<arrival||t>=end)return 0
   let n=0
   while(n+1<keys.length&&keys[n+1][0]<=t)n++
   const [t0,x0]=keys[n],[t1,x1]=keys[n+1]
   return -max(0,abs(x1-x0)-206)*.135*sin(PI*(t-t0)/(t1-t0))**2
  }
  return {root,print,transfer}
 })
 return {start,tracks}
})
const slideAt=(t,plan)=>plan===B?pulse(t,90.58,.17):0
function approachFinal(t,cue,side){
 const dt=t-cue[0],drive=ease(-.86,-.07,dt)
 const clash=cue[2]==='clash',back=clash?ease(.129,.713,dt):0
 if(clash)return finalTracks(dt,side,floorY)
 const x=stageX(cue,side)
 const feet=[0,1].map(i=>{
  const p=printAt(x,side,i)
  const a=ease(-.874,-.555,dt),b=ease(-.55,-.251,dt),c=ease(-.247,-.024,dt)
  const walk=i?676.5*b:329*a+347.5*c
  const retreat=i?ease(.119,.403,dt):ease(.408,.728,dt)
  p.x-=side*(676.5-walk+(clash?195*retreat:0))
  p.y+=i?114*sin(PI*b):83*sin(PI*a)+72*sin(PI*c)
  if(clash)p.y+=50*sin(PI*retreat)
  return p
 })
 return {x:x-side*(676.5*(1-drive)+195*back),feet}
}

// Blend by actor, not by "attacker". Let the next draw begin while the
// previous action is still recovering, avoiding a neutral between every pose.
function activeCues(t,plan,final){
 if(final)return [[plan.at(-1),1]]
 let i=0
 while(i<plan.length-2&&t>=plan[i+1][0])i++
 const a=plan[i],b=plan[i+1]
 if(i===plan.length-2)return [[a,1]]
 const k=ease(.195,.805,(t-a[0])/(b[0]-a[0]))
 if(k===0)return [[a,1]]
 if(k===1)return [[b,1]]
 return [[a,1-k],[b,k]]
}
// A late acceleration, a short soft stop, then an independently timed
// recovery. Keep 14 ms of shared motion for the half-frame beats and shutter.
// The envelope is zero *before* ownership of the effector switches.
const approachCurve=profile([[-.1,0],[0,0],[.24,.071],[.56,.322],[.82,.773],[.956,.976],[1,1],[1.1,1]])
function phaseFor(t,cue,second){
 const [impact,side,kind,response]=cue
 const dt=t-impact,clash=kind==='clash',launch=response==='launch'
 const run=clash||launch&&!second,flip=kind==='spin',kick=flip||kind==='kick'
 const lead=run?.807:flip?.447:second?.221:.421
 const recovery=launch?.512:clash?.587:second?.241:.414
 const wind=ease(-lead*1.09,-lead*.52,dt)
 const drive=ease(-lead*(run?.38:.74),.036,dt)
 const fall=ease(.031,recovery,dt)
 const load=wind*(1-drive),stab=drive*(1-fall)
 const carry=ease(-.018,second?.064:.099,dt)*(1-fall)
 const reach=run?.312:flip?.25:second?.172:kick?.263:.226
 const retract=clash?.41:launch?.222:second?.185:kick?.301:.266
 const u=(dt+reach)/reach
 const swing=interp(approachCurve(u),ease(0,1,u),kick?.53:kind==='rise'?.51:.19)
 const lock=swing*(1-ease(clash?.079:.014,retract,dt))
 return {cue,side,kind,response,dt,wind,fall,drive,stab,load,carry,lock,launch,clash,kick,flip}
}
// A quartic pulse has one continuous crest, rather than a sudden
// hand-off from full deceleration to a rigid hold at maximum displacement.
function responsePulse(dt,start,span){
 const u=sat((dt-start)/span)
 return 16*u*u*(1-u)*(1-u)
}
function rolePose(c,attacking,second){
 const {kind,response,side:s,dt,wind,fall,drive,stab,load,carry,launch,clash,kick,flip}=c
 const block=response==='block',duck=response==='slip',rise=kind==='rise'
 const quick=second&&!clash&&!launch
 if(attacking||clash){
  const side=attacking?s:-s
  const cross=kind==='cross'||!attacking,hook=kind==='hook'
  const sign=cross?-1:1
  const [drawn,extended]=accents[attacking?kind:'cross']
  const limbs=tween(tween(tween(guard,drawn,wind),extended,drive),launch?brake:tucked,fall)
  if(launch)limbs[1][3]+=81*sin(PI*fall)
  // The belt starts first. Ribs follow through the contact, but the eyes
  // stay on the other silhouette instead of rotating with the shirt.
  const driveHip=ease(-.16,0,dt)*(1-ease(.031,quick?.208:.33,dt))
  const pivot=sign*(-.124*load+.105*driveHip)
  const twist=sign*(-.318*load+(hook?.32:kick?.215:.24)*stab+.093*carry)
  const settle=launch?fall*(1-.63*ease(.564,1.42,dt)):0
  const lean=.122+.22*settle+(rise?.191:.097)*load+(kick?-.338:clash?.04:.092)*stab-.049*carry
  const pose={pressure:0,lean,twist:twist+.126*settle,pivot,bank:sign*(-.103*stab+.061*load-.054*carry),
   nod:-.061-.164*settle-.128*load+(kick?.145:-.115)*stab-.027*carry,
   turn:-.72*(pivot+twist)-side*.037,pitch:0,roll:0}
  const face={shut:.092+.092*load+.033*carry,anger:1.11,pain:second?.941:.37,
   mouth:.13+.39*stab+.172*carry,wind:1.63,impulse:stab,fire:.716,
   x:-1.09*twist,y:(rise?.78:.36)*load-.41*stab,roll:-.047*sign*carry}
  if(clash)return lockPose(c,side,limbs,pose,face)
  const straight=kind==='jab'&&!launch&&!second?stab:0
  if(duck){
    const missed=stab+.45*carry
    limbs[cross?0:1][5]+=105*missed
    limbs[cross?0:1][4]+=35*missed
    pose.turn+=.176*missed;pose.nod+=.224*missed
    face.y-=1.8*missed;pose.twist+=sign*.139*missed
    if(second){
       pose.turn+=.269*missed;pose.lean+=.177*missed
       pose.nod-=.342*missed
       limbs[0][4]-=191*missed;limbs[0][5]-=138*missed
       pose.pressure=.547*ease(-.161,-.011,dt)*(1-ease(.031,.191,dt))
    }
  }
  if(straight){
    limbs[1][5]+=106*straight;limbs[1][4]-=21*straight
    pose.lean+=.162*straight
    pose.nod-=.024*straight
    pose.turn-=.153*straight
    pose.twist+=.105*straight
    face.y+=1.46*straight
    face.anger+=.139*straight
  }
  if(launch&&second){
    const through=ease(-.069,.041,dt)*(1-ease(.139,.42,dt))
    pose.pressure=.687*ease(-.131,-.029,dt)*(1-.164*ease(.139,.477,dt)-.106*ease(.68,1.612,dt))
    pose.lean+=.121*load+.134*stab+.063*through
    pose.nod-=.106*load+.087*stab
    pose.twist-=.171*stab-.121*through
    pose.pivot+=.086*stab-.062*load
    pose.bank-=.061*load+.017*through
    pose.turn-=.047*stab+.101*through;pose.nod-=.061*through
    limbs[1][3]+=165*stab;limbs[1][4]+=98*load-64*stab
    limbs[1][5]+=48*stab+148*through
    face.wind+=1.67*through;face.mouth+=.348*stab+.206*through
    face.anger+=.29*stab;face.roll+=.084*through
  }
  if(launch&&!second){
    // Turn the palm in and bank over the draw. The near shoulder lifts
    // before the hand; travel of the lead arm then opens the silhouette.
    const march=1-ease(-.277,-.04,dt)
    const pump=pulse(dt,-.652,.118)
    limbs[1][4]+=51*stab+235*settle;limbs[1][5]+=157*stab+572*settle
    limbs[1][3]-=157*settle
    limbs[0][4]+=121*settle;limbs[0][5]+=185*settle
    pose.lean+=.16*settle;pose.nod-=.137*settle
    pose.lean+=.209*march+.112*stab
    pose.nod+=.017*march-.117*stab
    pose.twist-=.154*march
    pose.turn-=.116*march
    pose.bank-=.058*march
    pose.pressure=.598*ease(-.912,-.655,dt)*(1-ease(-.571,-.432,dt))+.762*ease(-.242,.11,dt)-.14*ease(.268,.687,dt)
    face.y+=1.47*march;face.pain+=.167*march
    face.mouth+=.351*march+.17*stab;face.shut+=.079*march;face.anger+=.128*march
    limbs[0][3]+=77*march
    limbs[0][4]+=(119+119*load+42*pump)*march
    limbs[0][5]+=(26+113*load)*march
    limbs[1][3]+=57*march;limbs[1][4]+=72*march;limbs[1][5]+=102*march
  }
  if(rise&&second){
    pose.pressure=.485*ease(-.153,-.031,dt)*(1-ease(.025,.167,dt))
    pose.lean+=.072*load+.038*stab;pose.twist+=.081*stab
    pose.turn-=.127*stab;pose.nod-=.128*stab
    pose.bank-=.126*load+.081*stab
    limbs[1][3]+=108*stab;limbs[1][4]+=188*stab;limbs[1][5]+=63*stab
    face.y-=1.216*stab;face.mouth+=.221*stab;face.anger+=.167*stab
    face.wind+=.941*pulse(dt,.061,.077)
  }
  if(rise&&!second){
    pose.pressure=.352*ease(-.246,-.036,dt)*(1-ease(.019,.242,dt))
    pose.lean+=.118*stab;pose.bank-=.134*stab
    pose.twist+=.089*stab;pose.turn-=.124*stab
    pose.nod+=.16*stab
    limbs[1][3]+=111*stab;limbs[1][4]-=108*stab;limbs[1][5]+=112*stab
    face.y-=1.18*stab;face.mouth+=.176*stab
  }
  if(kind==='jab'&&second){
    pose.lean+=.108*stab;pose.bank-=.067*stab
    pose.turn-=.074*stab;pose.nod+=.046*stab
    pose.twist+=.058*stab;pose.pitch-=.023*stab
    limbs[1][4]+=149*stab;limbs[1][5]+=99*stab
    limbs[1][3]+=23*stab
    face.mouth+=.217*stab;face.y+=.492*stab;face.anger+=.13*stab
    face.wind+=1.151*pulse(dt,.029,.064)
  }
  if(kind==='cross'&&second&&!duck){
    pose.pressure=.621*ease(-.177,-.029,dt)*(1-ease(.032,.178,dt))
    pose.lean+=.221*stab;pose.twist-=.199*stab
    pose.nod-=.137*stab;pose.turn+=.108*stab
    pose.bank+=.172*stab;pose.roll-=.059*driveHip
    limbs[0][3]+=18*stab;limbs[0][4]+=225*stab;limbs[0][5]-=19*stab
    face.y+=.41*stab;face.anger+=.173*stab
  }
  if(kind==='cross'&&!second){
    pose.lean+=.16*stab;pose.bank+=.119*stab
    pose.twist-=.159*stab;pose.turn+=.056*stab
    pose.nod-=.081*stab;face.anger+=.219*stab
    face.y+=.64*stab
    limbs[0][3]+=86*stab;limbs[0][4]+=63*stab;limbs[0][5]+=93*stab
  }
  if(hook&&block&&second){
    // Rotate around the lead foot, bring the left shoulder in with it.
    pose.pressure=.613*ease(-.182,-.034,dt)*(1-ease(.027,.175,dt))
    pose.lean+=.199*stab+.122*load
    pose.turn-=.318*stab;pose.nod-=.262*stab
    pose.bank+=.132*stab;pose.twist+=.094*stab
    pose.pivot+=.089*stab
    limbs[1][3]+=86*stab;limbs[1][4]-=128*stab;limbs[1][5]+=83*stab
    face.y+=.434*stab;face.mouth+=.261*stab
  }
  if(flip){
    pose.lean-=.356*stab
    pose.nod+=.583*stab
    pose.twist-=.581*stab
    pose.turn+=.417*stab
    pose.bank+=.114*stab
    const reach=limbs[0],cover=limbs[1]
    reach[3]-=39*stab;reach[4]+=(second?39:72)*stab;reach[5]-=(second?94:281)*stab
    cover[4]+=(second?196:135)*stab;cover[5]-=(second?14:48)*stab
    if(second){
       cover[3]-=87*stab
       pose.turn-=.136*stab
       pose.nod-=.119*stab
       pose.pressure=.431*ease(-.28,-.032,dt)*(1-ease(.037,.216,dt))
    }
    face.y-=1.23*stab;face.mouth+=.248*stab
  }
  if(kick&&!flip&&second){
    // Sweep a clear line outside the rising knee. The opposite guard
    // stays up at the jaw; through the push the first arm counters back.
    const guard=wind*(1-fall)
    limbs[0][3]-=99*guard;limbs[0][4]+=22*guard-24*stab;limbs[0][5]-=287*stab
    limbs[1][4]+=139*guard;limbs[1][3]-=22*guard;limbs[1][5]+=64*stab
    pose.lean-=.115*stab;pose.bank+=.146*load
    pose.nod+=.298*stab;pose.twist+=.068*stab
    pose.turn-=.179*stab+.224*load
    face.y-=1.05*stab;face.mouth+=.217*stab;face.shut+=.04*stab
  }else if(kick&&!flip){
    const far=limbs[0],near=limbs[1]
    far[3]-=127*stab;far[4]+=(second?199:362)*stab;far[5]+=(second?449:554)*stab
    near[4]-=(second?97:55)*stab;near[5]+=(second?102:43)*stab
    pose.twist-=.193*stab;pose.turn+=.107*stab
    pose.lean-=.108*stab;pose.nod+=.292*stab
    face.y-=1.248*stab
  }
  if(launch&&second){
    const lend=ease(.082,.227,dt)*(1-ease(.512,1.243,dt))
    pose.lean+=.137*lend;pose.turn-=.139*lend
    pose.twist+=.21*lend;pose.bank+=.088*lend
    pose.nod-=.181*lend
    limbs[0][3]-=51*lend;limbs[0][4]-=64*lend;limbs[0][5]+=222*lend
    const reach=ease(.199,.437,dt)*(1-ease(.627,1.176,dt))
    limbs[1][4]-=102*lend+103*reach;limbs[1][5]+=46*lend+133*reach
    pose.lean-=.103*reach
    pose.nod-=.146*reach
    pose.turn+=.141*reach
    const close=ease(.672,1.426,dt)
    for(const [i,limb] of limbs.entries())for(const j of [3,4,5])limb[j]=interp(limb[j],guard[i][j],close)
    limbs[1][4]-=105*sin(close*PI)
    limbs[1][5]+=114*sin(close*PI)
    face.mouth+=.151*lend;face.shut+=.372*ease(.518,.636,dt)*(1-ease(.648,.792,dt))
  }
  const lift=kick&&!flip?ease(quick?-.211:-.369,quick?-.062:-.172,dt)*
    (1-ease(quick?-.021:.03,quick?.129:.284,dt)):0
  const h=-83*settle-58*straight-(hook&&block&&second?92*stab:0)-(rise?(second?65:119)*stab:0)-(rise?121:kick?88:76)*load+(rise?54:kick?8:17)*stab-36*carry
  const x=side*(-57*load+(kick?-44:31)*stab+(clash?-67:19)*carry)
  const z=sign*side*(43*load-13*stab)
  return {limbs,face,pose,h,x,z,footLift:lift}
 }
 // The guard gives first, then the rib cage, then the weight over the hips.
 // Avoid a second copy of the same head bob on every note in the fast run.
 const brace=ease(quick?-.197:-.336,quick?-.048:-.089,dt)*(1-fall)
 const slip=ease(quick?-.204:-.312,-.035,dt)*(1-ease(.051,quick?.236:.37,dt))
 const flinch=duck?0:ease(-.046,.029,dt)*(1-ease(.044,.18,dt))
 const catchArm=ease(0,quick?.053:.079,dt)*(1-ease(.073,quick?.211:.332,dt))
 const sweep=ease(.006,quick?.108:.139,dt)*(1-ease(.124,quick?.281:.373,dt))
 const chest=responsePulse(dt,.004,quick?.258:.344)
 const weight=responsePulse(dt,.025,quick?.286:.401)
 const respond=duck?0:block?.48:kind==='jab'?.83:kick?1.04:1
 const twistSign=kind==='cross'||kind==='kick'?-1:1
 let limbs
 if(duck){
  limbs=tween(guard,dodge,slip)
  limbs[1][4]+=79*slip;limbs[1][5]+=11*slip
  limbs[0][4]+=81*slip
 }
 else if(block){
  limbs=tween(guard,sideGuard,brace)
  const cover=limbs[rise?1:0]
  // Behind the guard, the free fist protects the floating ribs and
  // stays clear of the carrying forearm, even in foreshortening.
  cover[3]+=89*brace;cover[4]-=218*brace;cover[5]-=93*brace
  const wrist=limbs[rise?0:1]
  wrist[4]+=(rise?16:-35)*catchArm
  wrist[5]-=57*catchArm
  if(rise){cover[5]+=83*brace;cover[4]+=78*brace;wrist[5]+=35*brace}
  if(flip){
    wrist[3]+=16*brace;wrist[4]+=83*brace;wrist[5]-=34*brace
    cover[4]+=134*brace;cover[5]+=46*brace
  }
  if(kind==='kick'){cover[5]+=96*brace;cover[4]-=49*brace}
  if(kind==='jab'){
    wrist[4]+=131*brace
    wrist[3]-=48*brace;wrist[5]+=41*brace
    cover[4]-=98*brace;cover[5]+=85*brace+56*catchArm
  }
 }else{
  limbs=tween(tween(guard,recoilGuard,brace),castBack,.86*sweep)
 }
 const nod=duck?-.633*slip:(kind==='jab'?.022:.076)*brace-(rise?.32:.212)*respond*catchArm
 const twist=twistSign*(.118*brace-.289*respond*chest)
 const pose={
  pressure:duck?.864*ease(second?-.129:-.327,-.043,dt)*(1-ease(second?.026:.088,second?.15:.337,dt)):0,
  lean:.097+(duck?.548*slip:.021*brace-(rise?.163:kick&&!flip?.225:.258)*respond*chest),
  nod,twist,turn:s*.05-.72*twist-twistSign*.251*respond*catchArm,
  bank:duck?(second?-.095:.079)*slip:twistSign*.13*respond*chest,
  pivot:twistSign*(.06*brace-.106*respond*weight),pitch:0,roll:0}
 const face={shut:(block?.67:.84)*flinch,anger:.87,pain:(second?.931:.43)+.08*flinch,
  mouth:.084+.43*respond*catchArm,wind:1.32,fire:s>0?.67:.231,impulse:0,
  x:.8*twistSign*brace,y:duck?1.08*slip:-.8*brace,roll:-twistSign*.071*respond*chest}
 if(kind==='kick'&&second){
   limbs[0][3]-=29*brace;limbs[0][4]+=68*brace;limbs[0][5]+=48*brace
   limbs[1][3]+=102*brace;limbs[1][4]+=123*brace;limbs[1][5]+=49*brace
   pose.pressure=.337*ease(-.171,-.027,dt)*(1-ease(.042,.187,dt))
   pose.twist-=.169*brace;pose.turn+=.166*brace
   const recoil=ease(.017,.142,dt)*(1-ease(.145,.249,dt))
   const buckle=ease(0,.084,dt)*ease(.218,.087,dt)
   pose.lean-=.153*brace-.085*buckle+.143*recoil;pose.nod+=.236*flinch+.113*recoil
   face.y-=1.63*brace;face.shut+=.16*flinch;face.mouth+=.32*flinch
 }
 if(duck&&second){
   pose.twist+=.167*slip;pose.turn-=.263*slip;pose.nod-=.071*slip
   limbs[0][4]+=102*slip;limbs[0][5]-=52*slip
   face.wind+=2.63*pulse(dt,.033,.048)
   face.impulse=.851*pulse(dt,.012,.04)
 }
 if(kind==='hook'&&block&&second){
    pose.lean+=.121*brace;pose.bank-=.092*brace
    pose.twist-=.229*brace;pose.turn+=.041*brace
    pose.nod-=.062*brace
    limbs[0][4]-=76*brace;limbs[0][5]+=39*brace
    limbs[1][4]+=69*brace;limbs[1][3]-=32*brace
    limbs[1][5]-=84*brace
    face.shut+=.151*flinch;face.pain+=.22*flinch
 }
 if(rise&&second){
    pose.nod-=.228*brace+.292*catchArm;pose.lean-=.122*chest
    pose.twist-=.114*brace+.117*sweep;pose.turn+=.166*brace
    pose.bank+=.15*chest
    limbs[1][4]-=237*brace;limbs[1][3]+=42*brace;limbs[1][5]+=89*brace
    limbs[0][4]-=93*brace;limbs[0][3]+=68*brace;limbs[0][5]-=54*brace
    face.pain+=.147*flinch;face.shut+=.13*flinch;face.mouth+=.365*brace
    face.roll+=.071*brace+.166*catchArm;face.y-=.351*brace
 }
 if(rise&&block){
    pose.pressure=.448*ease(-.268,-.074,dt)*(1-ease(.038,.312,dt))
    pose.turn-=.134*brace;pose.nod-=.057*brace
 }
 if(kind==='jab'&&second){
   pose.lean+=.063*brace;pose.turn+=.337*brace+.172*sweep
   pose.nod+=.01*brace-.287*catchArm
   pose.bank-=.151*chest
   limbs[0][3]+=93*brace;limbs[0][4]+=37*brace;limbs[0][5]-=78*brace
   limbs[1][3]+=42*brace;limbs[1][4]-=67*brace;limbs[1][5]+=69*brace
   face.shut-=.502*flinch*ease(.081,.013,dt)
   face.roll-=.091*brace+.18*catchArm;face.mouth+=.347*brace
   face.y+=.273*brace
 }
 if(kind==='cross'&&second&&!duck){
   limbs[0][4]-=151*brace;limbs[0][5]-=76*brace
   limbs[1][4]+=24*brace;limbs[1][3]+=92*brace
   pose.lean+=.086*brace
   pose.nod+=.043*brace-.112*flinch
   pose.turn+=.317*brace-.282*sweep
   pose.twist+=.176*brace-.134*sweep
   face.roll+=.131*catchArm
   face.pain+=.26*flinch;face.mouth+=.279*brace+.128*flinch
 }
 if(kind==='cross'&&!second){
   limbs[0][3]+=101*brace;limbs[0][4]-=185*brace;limbs[0][5]-=109*brace
   limbs[1][3]-=47*brace;limbs[1][4]+=42*brace;limbs[1][5]+=37*brace
   pose.nod-=.079*flinch;pose.turn+=.139*flinch
   face.mouth+=.38*flinch;face.pain+=.44*flinch;face.shut+=.15*flinch
 }
 if(launch&&second){
   pose.pressure=.419*ease(-.156,-.061,dt)*(1-ease(.019,.138,dt))
   pose.nod-=.139*brace+.123*catchArm
   pose.bank-=.061*brace;pose.twist+=.132*brace+.171*sweep
   pose.turn-=.563*brace+.271*catchArm
   pose.lean+=.113*brace-.087*chest
   limbs[1][3]+=84*brace;limbs[1][4]-=144*brace;limbs[1][5]+=183*brace
   limbs[0][3]+=69*brace;limbs[0][4]+=64*brace;limbs[0][5]+=57*brace
   face.shut+=.028*flinch;face.mouth+=.321*brace+.28*flinch
   face.wind+=1.481*chest;face.roll-=.127*brace+.133*catchArm
   face.y+=.72*brace;face.pain+=.203*brace
 }
 if(launch&&!second){
   pose.pressure=.418*ease(-.231,-.028,dt)*(1-ease(.041,.172,dt))+.776*ease(.448,.607,dt)
   limbs[1][3]+=32*brace;limbs[1][4]-=105*brace;limbs[1][5]+=71*brace
   limbs[0][3]+=118*brace;limbs[0][5]-=64*brace;limbs[0][4]-=37*brace
 }
 if(flip){pose.nod-=.097*flinch;face.shut+=.265*flinch;face.mouth+=.227*flinch}
 const h=duck?-214*slip:block?-(kind==='hook'&&second?113:54)*brace-54*weight:-11*brace+(rise?82:-39)*weight
 const x=s*(duck?119*slip:respond*(62*weight+24*chest))
 const z=duck?(second?-123:146)*slip:twistSign*s*46*respond*weight
 return {limbs,face,pose,h,x,z,footLift:0}
}
function blendPose(a,b,w){
 const blend=(x,y)=>{
  const out={}
  for(const key of Object.keys(x))out[key]=interp(x[key],y[key],w)
  return out
 }
 return {limbs:tween(a.limbs,b.limbs,w),pose:blend(a.pose,b.pose),face:blend(a.face,b.face),
  h:interp(a.h,b.h,w),x:interp(a.x,b.x,w),z:interp(a.z,b.z,w),footLift:interp(a.footLift,b.footLift,w)}
}
function airPhase(x){
 // A short acceleration ramp at either end of ballistic flight keeps
 // position and velocity continuous through takeoff and touchdown.
 const r=.117
 x=sat(x)
 if(x<r)return x*x/(2*r*(1-r))
 if(x>1-r)return 1-(1-x)**2/(2*r*(1-r))
 return (x-.5*r)/(1-r)
}
// The airborne pelvis follows its own arc; sprint bob and pose blends
// cannot add a second downward beat halfway through takeoff.
function spinHeight(dt,second,h){
 const landing=second?.146:.26
 if(dt<-.6||dt>landing+.27)return h
 const u=(dt+.53)/(.53+landing)
 const from=second?-155:-255,to=second?-131:-155
 const arc=interp(from,to,u)+4*(second?250:319)*u*(1-u)
 const flight=ease(-.6,-.437,dt)*(1-ease(landing-.103,landing+.056,dt))
 const compression=second?0:62*pulse(dt,landing+.023,.089)*(1-ease(.17,.255,dt-landing))
 return interp(h-compression,arc+98,flight)
}
function stageActor(t,side,plan,final,active){
 const second=plan===B,{start,tracks}=cueTracks[+second],track=tracks[side===1?0:1]
 const age=t-start,slide=slideAt(t,plan),run=1-ease(.896,second?1.19:1.415,age)
 const [a,b]=active
 let state=rolePose(a,a.side===side,second)
 if(b)state=blendPose(state,rolePose(b,b.side===side,second),b.weight)
 let {pose,face,limbs,h,footLift}=state
 if(side===1&&second){
   // Route the trailing hand under the elbow on its way back up.
   // A straight 3-D blend cut through a tightly folded wrist and made
   // the visible elbow race ahead by almost a fifth of a metre.
   const fold=at=>ease(at+.021,at+.128,t)*ease(at+.261,at+.172,t)
   const curve=fold(91.5)+1.14*fold(92.625)
   const chamber=ease(92.379,92.516,t)*ease(92.642,92.558,t)
   limbs[0][3]+=67*curve+91*chamber
   limbs[0][4]-=128*curve+121*chamber
 }
 if(!second&&side===-1&&t>43.206&&t<43.617){
   // The guard rolls open just before the cross. His own sleeve should
   // not strike or catch the outside of the incoming hand on the way in.
   const clear=ease(43.206,43.405,t)*ease(43.617,43.493,t)
   limbs[1][3]+=103*clear
   limbs[1][4]-=84*clear
   limbs[1][5]-=61*clear
 }
 if(second&&!final){
   // Thread the far hands past one another, not through each other,
   // while the right shoulder is still going up after the body punch.
   const reel=ease(93.844,94.002,t)*ease(94.124,94.042,t)
   if(side>0){
     limbs[1][3]+=54*reel
     limbs[1][4]+=111*reel
     limbs[1][5]-=73*reel
   }else{
     limbs[0][4]-=73*reel
     limbs[0][5]-=149*reel
   }
 }
 const motion=final?approachFinal(t,plan.at(-1),side):{x:track.root(t),feet:[track.print(t,0),track.print(t,1)]}
 const feet=motion.feet
 let x=motion.x+state.x,z=state.z,fly=0
 const rhythm=sin(t*5.12+side*.692)
 h+=7*rhythm
 pose.lean+=.012*sin(5.64*t+side)
 pose.nod+=.016*cos(5.53*t+side)
 let live=null
 if(!second&&!final){
  const x0=x,h0=h,z0=z
  // First exchange: the blow travels head -> ribs -> hips on the receiver
  // (each a step later down the chain), knees give, the weight is carried
  // back and springs past centre on the recovery. The striker overruns the
  // contact a touch and settles. Nothing moves before a contact time.
  const quiet=1-run
  // Every scored contact keeps its measured pose: the living layers fade
  // out just before the lock window and back in after it.
  // The seat window is taken over ALL beats first, so the ringing tail of
  // an earlier reaction is also silenced inside the next contact's lock.
  let near=0,seat=1
  for(const [at] of firstBeats){
   near=max(near,pulse(t,at,.2))
   seat*=1-ease(at-.12,at-.035,t)*(1-ease(at+.03,at+.11,t))
  }
  for(const c of firstBeats){
   const [at,cs,,answer]=c
   if(answer==='slip')continue
   const k=answer==='hit'?1:.55
   if(cs!==side){
    const head=seat*struck(at,t,.06,.32),rib=seat*struck(at,M.lag(t,1,2),.08,.36),hip=seat*struck(at,M.lag(t,2,2),.11,.42)
    pose.nod-=.15*k*head;pose.turn-=cs*.12*k*head
    pose.lean-=.1*k*rib;pose.bank+=cs*.055*k*rib;pose.twist-=cs*.06*k*rib
    h-=24*k*hip;x+=cs*38*k*hip
    face.shut+=.34*k*max(0,head);face.pain+=.22*k*max(0,rib);face.mouth+=.16*k*max(0,rib)
   }else{
    const over=seat*struck(at,M.lag(t,1,2),.09,.5)
    pose.lean+=.05*k*over;pose.twist+=cs*.04*k*over
    h-=10*k*over
    // A small sink into the legs right before the strike leaves.
    h-=13*pulse(t,at-.19,.07)*seat
   }
  }
  // Living guard: a fighter's bounce and sway between beats instead of a
  // frozen hold, damped near each contact so the strikes read clean.
  const life=M.idle(t,side>0?1:2,160),free=quiet*(1-.75*near)*seat
  h+=9*life.bounce*free+5*life.breath*quiet*seat
  pose.lean+=.022*life.sway*free;pose.nod+=.018*life.breath*quiet*seat
  pose.turn+=.03*life.shift*free;z+=14*life.shift*free
  live={x:x-x0,h:h-h0,z:z-z0}
 }
 if(second&&!final&&t<94.125)x+=react(t,side,pose,face,h0=>h+=h0)
 if(second&&final&&t>98.25){
  // Both bodies take the clash: heads snap, hips sink, then shudder.
  const head=struck(98.267,t,.06,.3,.034),body=struck(98.29,t,.1,.38,.05)
  h-=12*body
  pose.nod+=-.11*head
  face.shut+=.55*head
  face.mouth=(face.mouth??0)+.15*head
 }
 if(second&&!final&&side===1&&t>94.2){
  // Aftershock: he does not freeze in the follow-through. The punching
  // shoulder settles past and back, then the chest heaves for breath.
  const k=ease(94.2,94.62,t),settle=k*(spring(94.3,t,.34,.38)-1)
  const pant=sin(2*PI*1.55*(t-94.2)),drift=idle(t,3)
  h+=k*(-22+14*pant+9*drift.shift)+26*settle
  pose.lean+=k*(.045*pant+.02*drift.sway)-.08*settle
  pose.nod+=k*(-.035*pant+.03*drift.sway)
  pose.twist+=k*.025*drift.shift
  face.mouth=(face.mouth??0)+k*(.12+.1*pant)
  face.shut=(face.shut??0)+.9*k*blink(t,95.07)
 }
 if(run>0&&side===1){
  const f=age*2.4
  // Swing an already-flexed arm, not the wrist through its own shoulder.
  const sprint=gait(f).map((p,i)=>{
   const angle=.91*cos(tau*f+i*PI)-.044,fore=angle+1.91
   p[3]=267
   p[4]=486-295*cos(angle)-272*cos(fore)
   p[5]=295*sin(angle)+272*sin(fore)
   return p
  })
  limbs=tween(limbs,tween(sprint,skidPose,slide),run)
  h=interp(h,-1-35*cos(tau*2*(f-.25))-196*slide,run)
  pose.lean=interp(pose.lean,.54+.169*slide,run)
  pose.nod=interp(pose.nod,-.533-.19*slide,run)
  pose.twist=interp(pose.twist,.222*sin(tau*f)+.129*slide,run)
  pose.turn=interp(pose.turn,-.167-.111*slide,run)
  pose.pivot=interp(pose.pivot,-.076*sin(tau*f),run)
  face.anger=interp(face.anger,1.12,run);face.wind=interp(face.wind,1.53,run)
  face.pain=interp(face.pain,second?.877:.132,run)
  face.fire=interp(face.fire,.54,run);face.mouth=interp(face.mouth,.097+.414*slide,run)
  face.shut*=1-run
 }else if(side===-1&&run>0){
  face.wind=interp(face.wind,.754,run);face.anger=interp(face.anger,.96,run);face.joy=.548*run
 }
 const launch=active.find(c=>c.launch&&c.side!==side&&c.dt>0)
 if(launch){
  const {dt}=launch,flight=second?1.29:.614
  const arc=second?turnInAir(t):null
  fly=second?arc.f:airPhase((dt-.055)/flight)
  const drift=launch.side*(second?displacement(fly):fly*(2818-731*fly))
  const apex=4*fly*(1-fly),landing=ease(.504,.987,fly)
  const compression=second?arc.snap:pulse(dt,.098+flight,.092)
  const tumble=second?arc.toss:ease(.05,.416,dt)*(1-landing)
  x+=drift;h+=second?centre(t)-77*compression-164*arc.settle:416*apex-143*compression
  z+=76*apex
  pose.pitch=-(second?1.064:1.017)*tumble;pose.roll=launch.side*(second?.124:.179)*tumble
  pose.rollRelease=true
  pose.throw=tumble
  if(second){
    // His hips first continue in the direction of the hit. The head
    // lags, then whips forward to sight the ground over his shoulder.
    const see=ease(.33,.817,fly),land=arc.settle
    pose.bank+=.093*arc.turn-.129*land
    pose.twist+=.367*arc.turn+.28*land
    pose.nod+=.434*arc.toss+.157*compression-.133*land
    pose.turn-=.226*arc.turn+.137*land
    pose.pressure+=ease(.72,.973,fly)*(.446+.651*ease(touchdown-.124,touchdown+.046,t)*(1-ease(touchdown+.108,touchdown+.451,t)))
    const bite=ease(touchdown-.182,touchdown+.019,t)*ease(touchdown+.392,touchdown+.117,t)
    x-=111*bite
    h-=35*bite
    pose.lean+=.514*land-.18*arc.toss+.34*bite
    pose.bank+=.42*bite
    pose.nod-=.416*bite
    pose.arrest=t
    pose.turn+=.286*bite
    pose.openHand=ease(.033,.193,dt)*(1-.43*ease(.697,1,fly))
    face.shut+=.196*arc.turn+.417*compression
    face.wind+=1.48*apex
    face.mouth+=.216*arc.turn+.229*compression
    face.x+=1.11*see;face.y-=1.47*land
    face.anger+=.373*land
  }
  if(!second){
   pose.nod+=.249*tumble
   pose.twist+=.167*tumble
   pose.lean-=.124*tumble
   pose.openHand=ease(.092,.244,dt)*(1-.25*ease(.79,.986,fly))
  }
  pose.pivot+=launch.side*.32*tumble
  pose.lean+=.34*compression
  pose.nod+=.148*tumble
  // The free arm trails the turn and releases before touchdown.
  const spread=ease(.015,second?.51:.452,dt)*(1-ease(.447,.991,fly))
  limbs=tween(limbs,'thrown',spread)
  limbs[1][3]+=194*sin(PI*spread)
  limbs[1][4]-=209*sin(PI*spread)
  limbs[1][5]+=132*sin(PI*spread)
  if(!second){
   // He cannot be back in a guard before his own feet land. The open
   // near hand trails the shoulder; his far arm catches the pitch.
   const arrive=ease(.682,.978,fly)
   limbs=tween(limbs,arms([194,433,463],[327,94,-283]),arrive)
   pose.lean+=.375*arrive
   pose.twist+=.113*arrive
   pose.nod+=.049*compression-.095*arrive
   face.shut+=.619*compression;face.mouth+=.297*compression
   face.pain+=.611*arrive;face.wind+=.897*tumble
  }
  if(second){
   const fan=ease(.123,.466,dt)*(1-ease(.493,.914,fly))
   limbs=tween(limbs,arms([379,89,307],[410,774,-409]),fan)
   limbs=tween(limbs,arms([327,104,357],[369,127,-386]),ease(.466,.842,fly))
   limbs=tween(limbs,arms([247,472,265],[151,214,337]),ease(touchdown+.097,touchdown+.669,t))
   ankles(t,feet)
  }
  else for(const [i,p] of feet.entries()){
   const phase=i?airPhase((dt-.055+.05*ease(.311,.617,dt))/flight):fly
   const toss=4*phase*(1-phase)
   p.x+=launch.side*phase*(2818-731*phase)-(i?71:219)*toss
   p.y+=(i?397:634)*toss
   p.z+=(i?117:-95)*toss
  }
 }
 // Shift onto the leg still in contact. A fixed world print should not be
 // dragged along with the small vertical and lateral motion of the pelvis.
 const support=feet.map(p=>1-sat((p.y-floorY)/123))
 const shift=side*(support[0]*(1-footLift)-support[1])
 z+=34*shift
 h-=9*shift*shift
 if(!final)h+=track.transfer(t)
 let yaw=side*1.479+pose.pivot
 const spinTime=t-(second?91.5:42)
 const air=side===1?ease(-.53,-.362,spinTime)*(1-ease(second?-.016:.014,second?.146:.26,spinTime)):0
 if(side===1){
  yaw+=tau*ease(-.517,-.028,spinTime)
  if(live)live.h=spinHeight(spinTime,second,h)-spinHeight(spinTime,second,h-live.h)
  h=spinHeight(spinTime,second,h)
 }
 const center=vec(x,-98+h,z)
 // A lifted boot hangs from the pelvis the stance tracks define; the living
 // layers ride on top and never move a takeoff or touchdown (baked splashes).
 const hang=()=>live?center.clone().sub(vec(live.x,live.h,live.z)):center
 // Wind up over the back heel, opening negative space even in projection.
 // The takeoff feet remain in world coordinates while the mass loads.
 if(side===1&&!second){
   const sink=ease(-.718,-.435,spinTime)*ease(-.085,-.351,spinTime)
   center.x-=112*sink
   // Separate the shin bands before the turn, not just at the apex.
   const cock=ease(-.728,-.566,spinTime)*ease(-.299,-.47,spinTime)
   const brace=ease(-.955,-.668,spinTime)*ease(-.361,-.604,spinTime)
   center.x-=76*brace+48*cock
   pose.fanKnee=96*brace+39*cock
   pose.cock=cock
   pose.lean+=.089*brace
   pose.bank-=.057*cock
   limbs[1][3]+=62*cock
   limbs[1][5]+=46*cock
 }
 // On the first turn the lead instep and returning heel used to
 // touch the other fighter's same knee ten frames apart. Tuck on
 // separate arcs, and reopen the heel only after passing the hip.
 const chamber=side===1&&!second?ease(-.529,-.392,spinTime)*ease(-.184,-.302,spinTime):0
 const coil=side===1&&!second?ease(-.413,-.258,spinTime)*ease(-.042,-.197,spinTime):0
 if(chamber+coil>0){
   const wheel=ease(-.49,-.251,spinTime)*ease(-.053,-.154,spinTime)
   pose.trailB=.792*coil
   pose.bank-=.137*wheel
   pose.turn+=1.074*wheel-.32*chamber
   pose.twist+=.114*wheel
   pose.nod+=.197*wheel
   const snap=ease(-.388,-.257,spinTime)*ease(-.126,-.232,spinTime)
   face.y-=2.016*snap
   face.wind+=.79*wheel
   face.mouth+=.219*wheel
   face.anger+=.183*wheel
   face.x+=4.56*wheel-1.78*chamber
   face.roll-=.113*wheel
   // A straight path through the shoulder leaves only 92 mm between
   // cuff and deltoid, accelerating the elbow pole by 56 degrees in
   // one exposure. Swing the free wrist around, rather than across,
   // the axis while the shoulders turn their back to the lens.
   const wrap=ease(-.473,-.335,spinTime)*ease(-.209,-.337,spinTime)
   limbs[0][3]+=89*chamber+143*wrap
   limbs[0][4]+=87*chamber-93*wheel-133*wrap
   const fan=ease(-.401,-.25,spinTime)*ease(-.069,-.205,spinTime)
   limbs[0][5]-=41*wheel+254*fan+196*snap
   limbs[0][3]-=39*snap
   limbs[1][3]+=131*wheel-61*fan
   limbs[1][4]+=18*wheel-66*fan
   limbs[1][5]+=63*wheel+177*fan
 }
 insideLine(t,side,limbs)
 if(air>0){
  const tuck=vec(156+16*coil,second?-437:-332+61*coil,second?-532:-446+142*coil).applyAxisAngle(up,yaw).add(hang())
  tuck.y=max(floorY+76,tuck.y)
  feet[1].lerp(tuck,air)
  footLift+=air*(1-footLift)
 }
 if(second&&side===1){pose.trailB=1;pose.skid=slide}
 const raised=vec(-185-38*chamber,-206+41*chamber-33*coil,240-141*chamber).applyAxisAngle(up,yaw).add(hang())
 feet[0].lerp(raised,footLift)
 if(pose.cock)feet[0].x-=112*pose.cock
 return {id:side===1?'yuji':'sukuna',center,limbs,face,pose:{...pose,yaw,planted:feet,air,footLift},fly}
}
// Receiver reactions for the second rush. The head whips one frame after
// the beat (never inside the 14 ms contact window), the torso follows two
// frames later, then both rebound and settle before the next beat lands.
// Returns the stagger along x; writes pose, face and height in place.
const takes=[[91.5,-1,'block'],[92.25,1,'block'],[92.625,-1,'kick'],[93,-1,'cross'],[93.375,-1,'jab'],[93.75,-1,'rise']]
const blink=(t,c)=>pulse(t,c,.035)
function react(t,side,pose,face,lift){
 let dx=0
 for(const [c,who,kind] of takes){
  if(who!==side||t<c||t>c+.37)continue
  const out=ease(c+.36,c+.25,t)
  const head=struck(c+.017,t,.07,.36,.05)*out,body=struck(c+.04,t,.1,.42,.06)*out
  const away=-side
  // Blocks and the body kick hold their hips and arms still: the striking
  // boot is solved onto that guard/chest and its baked rain step would move.
  if(kind==='block'||kind==='kick'){
   pose.nod+=kind==='kick'?.16*head:-.09*head
   pose.turn+=(kind==='kick'?-.08:.07)*head
   face.shut+=(kind==='kick'?.75:.4)*head
   face.pain=(face.pain??0)+.2*head
   face.mouth=(face.mouth??0)+(kind==='kick'?.22:.08)*head
   continue
  }
  const w=kind==='rise'?.55:1
  dx+=away*w*44*body
  lift(kind==='rise'?10*body:-14*body)
  pose.lean-=(kind==='rise'?.05:.09)*body
  pose.nod+=kind==='rise'?-.2*head:-.13*head
  pose.turn+=kind==='cross'?-.26*head:kind==='jab'?.14*head:0
  pose.twist+=kind==='cross'?-.09*body:kind==='jab'?.05*body:0
  pose.bank+=kind==='cross'?.07*body:kind==='rise'?-.04*body:0
  face.shut+=.7*head
  face.pain=(face.pain??0)+.25*head
  face.mouth=(face.mouth??0)+.18*head
 }
 return dx
}
function put(actor,state){
 const {id,center,limbs,face,pose}=state
 return performActor(actor,id,center,limbs,face,pose)
}

// Particles outlive the contact. Re-evaluate the one receiver anchor at
// exact score time instead of sticking it to the retreating rig, or caching
// whichever video frame first happened to sample the impact. No extra actor
// evaluations, simulation steps or dependence on the order of the frames.
const origins=new Map()
function originAt(cue,plan,final,victim){
 if(origins.has(cue))return origins.get(cue)
 const [at,s,kind,response]=cue
 const phase={...phaseFor(at,cue,plan===B),weight:1}
 const {center,pose,face,limbs}=stageActor(at,-s,plan,final,[phase])
 const rotation=supportFrame(center,pose)
 rotation.multiply(new T.Quaternion().setFromEuler(new T.Euler(pose.lean,pose.twist,pose.bank,'YXZ')))
 let p
 if(response==='block'){
  const high=kind==='rise',side=high?-1:1,arm=limbs[high?0:1]
  const shoulder=vec(205*side,486,0),wrist=vec(arm[3]*side,arm[4],arm[5])
  const elbow=bend(shoulder,wrist,armPole(shoulder,wrist,side),303,284,vec(side,-.6,-.4))
  p=elbow.lerp(wrist,guardLine(at,kind)/300)
 }else if(kind==='kick')p=vec(18,267,131)
 else{
  p=vec(...aimMark(at)).multiply(victim.root.scale)
  p.applyEuler(new T.Euler(pose.nod,pose.turn,face.roll,'YXZ'))
  p.add(vec(0,victim.root.position.y,20+31*pose.nod))
 }
 p.applyQuaternion(rotation).add(center)
 p.x-=(response==='block'?guardOffset(at):offset(at))*s
 origins.set(cue,p)
 return p
}

function portrait(t,d,second){
 const age=t-(second?96:45),villain=second&&t>=96.711
 const side=villain?-1:1,progress=ease(0,1.42,age),breath=sin(age*6.4)
 const center=vec(0,-97+11*breath,0)
 // The opponents share a cut, not a motion curve. Yuji checks the
 // other hand before leaning in; Sukuna takes time to answer.
 const beat=age-(villain?.711:0)
 const focus=ease(.072,.338,beat),snap=ease(.317,.706,beat)
 const press=villain?ease(.308,.723,beat):ease(.193,.502,beat)
 const inhale=pulse(beat,villain?.303:.144,villain?.176:.109)
 const ripple=pulse(beat,villain?.533:.401,villain?.072:.066)
 let lean=.256+.032*breath,turn=side*(.027-.084*progress),nod=-.091-.084*progress+.017*breath,bank=0
 const limbs=tween('load','guard',.068+.063*cos(4.9*age))
 const face={pain:second?.934:.361,wind:1.64,mouth:.432,anger:1.21,fire:.11+.65*progress,x:3*side,shut:.14}
 if(!second){
    const lock=ease(.384,.701,age),tight=ease(.73,1.18,age)
    const catchBreath=pulse(age,.457,.173),hit=pulse(age,.885,.068)
    face.shut=.026+.267*(1-lock)+.681*pulse(age,.289,.069)+.081*tight
    face.x=1.13+2.43*ease(.426,.537,age)-.609*hit+.34*tight
    face.y=-1.745+1.956*lock-.133*hit
    face.mouth=.335+.258*catchBreath+.061*lock-.134*tight
    face.anger=.776+.492*lock;face.pain=.347+.218*catchBreath+.116*tight
    face.roll=-.065+.091*lock;face.fire=.17+.19*tight
    face.wind=1.19+.732*hit+.241*breath
    light('#ffe2c8','#795a91','#7fceff',1.018,-.642+.336*progress,.408+.14*lock,.688)
  }else{
   Object.assign(d.air,{density:.082,speed:1.072,alpha:.348+.149*ripple-.103*snap,gust:.057})
   if(!villain){
     center.y+=8.14*inhale-19.4*snap
     lean=.176-.038*inhale+.143*snap
     turn=.096-.158*focus+.017*snap
     nod=-.136-.041*inhale-.062*snap
     bank=-.043+.092*press
     face.x=2.12+1.71*ease(.099,.158,beat)-.64*press+.136*ripple
     face.y=-1.986+2.77*ease(.103,.183,beat)+.406*snap-.167*ripple
     face.anger=.947+.373*press;face.pain=.844+.129*inhale
     face.mouth=.372+.169*inhale-.071*press+.041*ripple
     face.wind=1.19+.481*press+.521*ripple;face.fire=.223+.302*snap
     face.roll=.097-.152*press
     face.shut=.161-.098*focus+.135*press+.066*ripple
     light('#ffddbd','#785f90','#ffa853',.994+.021*sin(36.61*t),-.58+.176*snap,.372+.084*inhale,.521)
   }else{
     center.y+=7.77*inhale-13.26*press
     lean=.32-.054*inhale+.107*press
     turn=-.141+.127*focus
     nod=-.139-.145*focus-.017*inhale+.041*snap
     bank=.137-.149*press
     face.x=-3.056-.998*ease(.09,.19,beat)+.215*snap
     face.y=1.36-2.089*focus+.42*snap
     face.anger=1.161-.246*press;face.pain=.905-.161*press
     face.joy=.112+.59*ease(.164,.591,beat)
     face.mouth=.253-.107*focus+.221*press+.153*ripple
     face.wind=1.264+.27*inhale+.811*press
     face.fire=.188+.601*press
     face.roll=-.108+.13*press
     face.shut=.214+.134*inhale-.137*press-.046*ripple
     light('#ffc08a','#633f86','#ffba6a',.973+.019*cos(38.51*t),.763-.137*press,.361-.119*press,.447)
   }
  }
 const actor=performActor(d.actor,villain?'sukuna':'yuji',center,limbs,face,
  {yaw:.501*side,lean,twist:side*(-.168+.049*progress),turn,nod,bank,
   planted:[vec(-32,floorY,245),vec(45,floorY,-249)]})
 const op=second?handheld(t,11,1.1):{az:0,alt:0,roll:0}
 if(villain)d.lens(point(actor.root,-6+14*press,-14-4*snap,44),512-89*snap-26*focus,.143-.202*press+op.az,-.043+.141*press+op.alt,-.261+.112*press+op.roll)
 else if(second)d.lens(point(actor.root,6-3*focus,-13+6*snap,43),524-94*press-30*snap,-.206+.229*press+op.az,-.103+.201*snap+op.alt,.138-.077*press+op.roll)
 else operator(t,d.lens,1.1)(point(actor.root,15+6*progress,-15,42),592-147*progress+4.7*breath,
    -.313+.278*progress,.014-.093*progress,.177-.104*progress)
 d.mix.aperture=1
}
export function exchange(t,d,second=false){
 const {actor,cam,air,lens,mix,fx,flash,contact,beam,crew}=d
 const plan=second?B:A
 d.street(second?'fire':'ruin')
 if(second)light('#ffb474','#ae4c5c','#ff8b46',1.06,.145,.481,.809)
 else light('#e0daff','#66569f','#42d4ff',1.06,-.593,.42,.567)
 Object.assign(air,{mode:second?2:1,density:second?.143:.283,speed:1.58,color:second?gold:blue,alpha:second?.917:1.15,gust:.123})
 const final=t>=(second?97.458:46.375)
 if(!final&&t>=(second?96:45))return portrait(t,d,second)
 const active=activeCues(t,plan,final).map(([cue,weight])=>({...phaseFor(t,cue,second),weight}))
 // IK has compact support strictly inside the current beat; neither the
 // solver nor the ribbon is active when ownership transfers mid-interval.
 const c=active.length===2&&active[1].weight>.5?active[1]:active[0]
 const {cue,dt,side:s,kind,response,lock,clash,launch,kick}=c
 const [impact,,,,middle]=cue
 const slow=launch||clash,duck=response==='slip',block=response==='block',high=kind==='rise'
 const striker=stageActor(t,s,plan,final,active)
 const defender=stageActor(t,-s,plan,final,active)
 const victim=put(actor,defender)
 const shield=victim.guides[high?0:1]
 if(block)shield.sleeves?.cuff?.brace(ease(-.098,-.023,dt)*(1-ease(.022,.114,dt)))
 const target=clash?vec(middle,heightF-23*ease(.018,.145,dt),9):
   duck?vec(middle+s*203,kind==='cross'?504:597,kind==='cross'?127:-58):
   block?point(shield.fore,0,guardLine(impact,kind),0).add(vec(-s*guardOffset(impact,dt),0,0)):
   kind==='kick'?point(victim.chest,18,267,131):point(victim.root,...aimMark(impact))
 if(!duck&&!clash&&!block)target.x-=s*offset(impact,dt)
 const close=sin(PI*lock)
 if(kick&&lock>0){
  // Solve for the toe on the moving shoe, not an axis-aligned ankle plus
  // a cosmetic rotation. Lift and recoil describe two different arcs.
  const {yaw,pivot,planted}=striker.pose
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(kind==='spin'?(second?-1.974:-1.825):second?-1.879:-1.797,
   s*(PI*.5-1.479)-pivot,-.139*s,'YXZ'))
  const toe=shoeMark(kind).applyQuaternion(rotation).applyAxisAngle(up,yaw)
  const ankle=planted[0]
  ankle.lerp(target.clone().sub(toe),lock)
  ankle.z+=(dt<0?117:65)*s*close
  ankle.x-=s*41*close
  if(second&&kind==='kick'){
    // Reel the instep clear before dropping it. The first pass was
    // collision-free in 3-D and still looked like a second hit on film.
    const draw=ease(.024,.121,dt)*ease(.185,.121,dt)
    ankle.x-=214*draw
    ankle.y-=51*draw
  }
  striker.pose.toe={rotation,lock,free:second&&kind==='kick'?ease(.023,.083,dt)*ease(.167,.117,dt):0}
 }
 const fighter=put(actor,striker),ja=kind==='cross'?1:0
 if(!second&&launch){
  const k=1-ease(-.295,-.071,dt)
  const raised=fighter.guides[1].palm
  raised.node.rotateY(-.88*k);raised.node.rotateX(.289*k)
  raised.flex(.98,0,1,{portrait:k*.61,4:[.049*k,.067*k,.02*k,.036*k]})
 }
 if(clash){
  const sep=149*(1-lock)+offset(impact,dt)*.5
  const finish=ease(.071,.176,dt)*ease(.812,.47,dt)
  const reach=point(fighter.guides[ja].arm,0,0,0).add(vec(612,93-168*ease(.326,.672,dt),42))
  const end=target.clone().add(vec(-sep,0,0)).lerp(reach,finish)
  punchTo(fighter,ja,end,lock+(1-lock)*finish,dt<0?206:77,dt<0?8:-34,null)
  punchTo(victim,1,target.clone().add(vec(sep,0,0)),lock,dt<0?163:91,dt<0?68:-21,null)
  // Apply the letting-go roll after the IK pass; otherwise the wrist
  // snaps as the last tiny fraction of the extension goes to zero.
  const k=defender.pose.openHand??0
  victim.guides[1].palm.node.rotateY(.93*k).rotateX(.15*k)
 }else if(!kick){
  const arc=kind==='hook'?(dt<0?138:duck?276:53)*s:duck?65:0
  const scoop=high?(dt<0?-114:-59):duck?81:launch&&second&&dt<0?-123:kind==='hook'?35:0
  punchTo(fighter,ja,target,lock,arc,scoop,second?(high?-2.53:launch?-.881:0):0)
 }
 const tip=kick?bootContact(fighter.guides[0].foot,kind):point(fighter.guides[ja].palm.node,0,99,0)
 const bTip=point(victim.guides[1].palm.node,0,99,0)
 // Record a geometric witness, not the centre of a drawn impact flare.
 // A feint is measured against its intended air marker, not against skin.
 // Both knuckles have thickness. Preserve both raw skeletal marks
 // and the common datum rather than burying one fist in the other.
 crew.contactWitness={t,impact,kind,response,dt,tip,other:clash?bTip:target,
   seat:clash?offset(impact,dt):0,datum:clash?target.clone():null}
 const marker=target.clone()
 if(dt>.014&&!duck&&!clash){
  marker.lerp(originAt(cue,plan,final,victim),ease(.014,.052,dt))
  const drift=ease(.014,.145,dt)
  marker.x+=s*drift*(launch?78:second?65:45)
  marker.y+=drift*(high?82:13)
 }
 crew.water?.run(t)
 const shock=jump(t,impact,.103)
 // The camera has its own limited-bandwidth impulse, not per-frame noise.
 const impulse=active.reduce((sum,a)=>{
  if(a.response==='slip'||a.dt<0)return sum
  return sum+a.weight*ease(0,.035,a.dt)*Math.exp(-a.dt/.121)*sin(27*a.dt)*(a.clash?.79:.42)
 },0)
 const runTime=t-(second?90:39)
 if(runTime<1.49)mix.streak=(.296+.046*slideAt(t,plan))*(1-ease(1.03,1.49,runTime))
 if(!second&&t<39.6){
  // Camera alongside, not strapped square to the runner's forehead. His
  // near eye crosses a cool practical just before the breath is released.
  const k=runTime/.6,u=ease(.04,.569,runTime),sweep=pulse(t,39.212,.092)
  light('#ffdbbd','#79689f','#91d8ff',1.012+.123*sweep,-.223+.217*u,.633,.737)
  const look=point(fighter.root,15+31*k,-11-11*k,65)
  look.y+=9*sin(runTime*15.08+.495)
  lens(look,955-255*k,.928-.421*k,.059+.047*k,-.156+.142*k-.031*cos(15.08*runTime))
  beam(point(fighter.root,-32,-1,65),.097+.221*sweep,gold)
  air.density=.083;air.alpha=.521;air.still=.356
  mix.streak=.097+.109*u
  mix.aperture=1.05
  mix.outline=.365
  mix.bloom=.256
 }else if(second&&final)finalClash(t,lens,impulse,operator2(t))
 else if(second&&t>=94.45){
  const fly=defender.fly
  lastLaunch(t,lens,impulse,operator2(t))
  mix.sumi=-.072*fly*(1-ease(.841,1.,fly))
  air.alpha=.393;air.density=.109
 }else if(second){
   // The rush stays on its rail until the last footfall (94.1165): the
   // baked rain steps carry each boot's stereo pan from this very lens.
   rushTake(t,lens,impulse,operator2(t))
   mix.aperture=(mix.aperture??0)+.377*slideAt(t,plan)
   // As the dolly runs beside the last three blows, deepen the field:
   // one face passes nearly half a metre in front of the contact.
   const flurry=ease(92.68,92.961,t)*ease(94.103,93.724,t)
   mix.aperture*=1.-.694*flurry
   mix.sharp=(mix.sharp??0)-117*flurry
 }
 else if(final&&t<47){
  const wind=ease(46.375,47,t)
  const load=pulse(t,46.765,.153)
  light('#ffdfc6','#7b6795','#6fc7fc',1.069,-.224,.548,.74)
  const look=point(fighter.root,0,-58,42).lerp(tip,.374+.013*load)
  look.y+=44*wind
  lens(look,1450-352*wind,.885-.514*wind,-.156+.286*wind,.173-.26*wind)
  beam(tip,.187+.448*wind,red)
  mix.streak=.015+.032*wind
  air.density=.103;air.alpha=.814
  mix.aperture=.964
  mix.bloom=.314
 }else if(final)firstLaunch(t,operator(t,lens,2.4,0,0,ease(47.303,47.42,t)),impulse)
 else {
   firstTake(t,retake?operator(t,lens,2.2,quarter(t),rake(t),pin(t),CLOSE):lens,impulse)
   const spot=ease(41.49,41.72,t)*ease(41.934,41.808,t)
   if(spot>0){
    mix.aperture*=1.-.47*spot
    light('#e0daff','#66569f','#42d4ff',1.06+.14*spot,-.593+.29*spot,.42+.168*spot,.567)
   }
 }
 // Tilt off the flame as the inverse arc rises. Keep the light on the
 // cheek; a foreground cinder ought not to erase the eye for three beats.
 if(second&&!final){
   const iris=ease(92.73,92.971,t)*ease(94.476,94.232,t)
   air.alpha*=1.-.557*iris-.241*pulse(t,93.729,.153)
   mix.aperture=(mix.aperture??1)+.107*iris
 }
 const exposure=slow?.322:second?.161:.264
 const tone=second||launch?red:s>0?gold:violet
 // Aim the local light at the visible surface rather than the heel pivot.
 const shift=lightPatch.get(impact)
 const lamp=shift?marker.clone().add(shift):marker
 if(duck&&dt>-.034&&dt<.202)crew.spray?.wake(dt,target,s,tone)
 if(crew.spray&&!duck&&dt>=0&&dt<(slow?.318:.246)){
    crew.contactWitness.particles=crew.spray.show(impact,dt,lamp,s,tone,kind,slow)
 }
 if(!duck&&dt>=0&&dt<exposure){
  contact(marker,tone,dt*.411/exposure,slow?1.39:.683,slow?.179+.54*ease(.005,.081,dt):kick?.188:high?.233:block?.358:.248,lamp,slow)
  if(slow){
   // One ink accent, then a much quieter continuous return to colour.
   mix.sumi=.041*responsePulse(dt,.014,.123)
  }else mix.expose=.025*shock
 }else if(dt<0&&slow){
  const pot=ease(-.879,-.013,dt)
  const strength=final?1:ease(-.18,-.077,dt)
  fx.energy.show(cam,t,tip,{color:red,power:(.213+.474*pot)*strength,hand:fighter.guides[ja].palm.node,gather:pot})
  if(clash)fx.twin.show(cam,t,bTip,{color:blue,power:.378+.105*pot,hand:victim.guides[1].palm.node,gather:pot})
 }
 if(clash){
  air.alpha=.326;air.density=.091;air.speed=1.26
  light('#ffdcc7','#70558e','#ffa656',1.03,-.359,.468,.661)
 }
 if(clash&&dt>=0){
   // Reproject the exact fixed ignition as the camera passes the actors.
   const p=vec(1.6,164.61,38.49).project(cam)
   mix.focus=[.5+.5*p.x,.5+.5*p.y]
   if(d.gl&&d.scene){
     const shock=crew.rupture??=rupture(d.scene)
     shock.userData.expose(t,tip,victim)
   }
 }
 if(clash&&dt>.078){
  mix.expose=ease(.387,.747,dt)
 }
 if(second&&launch&&dt>0&&d.scene&&d.gl){
   // Keep only the compact common ignition, behind the two faces.
   if(flash.root.visible){
      flash.root.scale.multiplyScalar(.792-.337*ease(.021,.094,dt))
      flash.root.translateZ(-106-326*ease(.004,.094,dt))
   }
   const wake=crew.pressureWake??=pressureWake(d.scene)
   wake.userData.expose(t)
 }
 if(crew.trail){
  // Only expose the approach. Do not stripe the contact silhouette.
  const streak=ease(.021,.358,lock)*(1-ease(-.078,-.024,dt))
  crew.trail.run(0,cam,t,impact,tip,kick?67:48,streak*.41)
  crew.trail.run(1,cam,t,impact,bTip,48,clash?streak*.41:0)
 }
}
