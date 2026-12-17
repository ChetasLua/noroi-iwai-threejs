import {T,vec,ease,cos,sin,mix,sat,point,pulse} from './math.js'
import {tween} from './kata.js'

// Roll a real outsole over the surveyed street, y = -855 mm. The arch
// itself never supports the boot: use the envelope of the heel and toe
// cross sections from tailor.footwear, and integrate over that envelope.
const tread=[]
for(const [y,w,front,back] of [[-74,59,178,-77],[-72,63,182,-81],[-67,64,184,-82],[-59,64,185,-83]]){
 for(let i=0;i<=26;i++){
  const a=Math.cos(Math.PI*i/26)
  const z=mix(back,front,.5+.5*Math.sign(a)*Math.abs(a)**.74)
  const rise=12*ease(114,185,z)+7*Math.exp(-(((z-13)/32)**2))*ease(-48,-73,y)
  tread.push([rise+y,z])
 }
}
export function radius(a){
 let y=0
 const s=sin(a),c=cos(a)
 for(const [p,q] of tread)y=Math.max(y,q*s-p*c)
 return y
}
const inc=1/384,track=[0]
for(let j=1;j<=512;j++)track[j]=track[j-1]+inc*radius(inc*(j-.5))
export function arc(tilt){
 const t=tilt/inc,i=Math.floor(t)
 return mix(track[i],track[i+1],t-i)
}
const up=vec(0,1,0),floor=-855
const contactY=-783.5
export function sink(t,f,heave,catchAir){
 const pitch=1.093*ease(66.413,67.345,t)
 const rear=vec(-191,floor+radius(pitch),-326+arc(pitch))
 const front=vec(216,floor+radius(0),377)
 const slump=pulse(t,67.449,.168)
 const slide=20*ease(66.33,67.12,t)
 const x=16*ease(66.08,66.614,t)-28*f+6.4*slump
 const z=19+49*f-26*slump+13*heave-5*catchAir
 // The exposed knee has a 73 mm half-thickness. Preserve the bone
 // lengths as the pelvis pivots around that contact with each breath.
 const footDelta=16
 const focus=rear.clone().add(vec(footDelta,contactY-rear.y,0))
 focus.z+=Math.sqrt(402**2-footDelta**2-(rear.y-contactY)**2)
 const base=focus.y+Math.sqrt(398**2-(focus.x-x+95)**2-(focus.z-z)**2)
 const center=[x,mix(-87,base,f),z]
 const legs=tween('rest','down',f)
 // The knee pole sweeps forward rather than rotating through the thigh.
 legs[0].splice(6,3,mix(162,-focus.x+x,f),mix(-330,contactY-center[1],f),mix(191,focus.z-z,f))
 legs[1].splice(6,3,200+slide,-223+169*f,340)
 // The right side absorbs the drop, the left closes at the sternum.
 const drag=ease(66.384,67.531,t)
 const gather=ease(66.047,67.324,t)*ease(71.451,70.088,t)
 const swing=sin(Math.PI*gather),open=ease(70.456,71.565,t)
 legs[0].splice(0,6,302-14*drag,191+31*drag,-12+52*drag,
   324-7*drag+15*heave,-82+24*drag+12*slump,34+145*drag-27*heave)
 legs[1].splice(0,6,356+35*open,146+57*gather,-74+186*gather,
   359+95*swing-220*gather+61*open,-73+417*gather+90*open,42+207*swing+166*gather+176*open)
 return {center,legs,planted:[rear,front],pitch,focus,slump,gather,drag,open,heave}
}
export function brace(t,y,pose){
 const {pitch,focus,gather:u,slump,drag}=pose
 const [fall,heart]=y.guides
 fall.foot.rotation.set(pitch,0,0)
 const dir=vec(-.731,.664,-.151).normalize(),dorsal=vec(-.08,.09,1)
 const load=ease(.971,1,u)*(.816+.235*slump+.105*pose.heave)
 y.chest.userData.graspAmount.value=load
 // The bearing moves from the index ridge to the middle knuckle
 // halfway through the clench. Stay on the pocket as it breathes.
 const bearing=205.5-6.7*load-5.92*slump-.86*sin(Math.PI*slump)+.183*pose.heave
 const wrist=point(y.chest,147,332,bearing)
 const pole=point(y.chest,368+142*pose.open,181,133-197*pose.open)
 heart.reach(wrist,pole,dir.applyQuaternion(y.chest.getWorldQuaternion(new T.Quaternion())),
   dorsal.applyQuaternion(y.chest.getWorldQuaternion(new T.Quaternion())),u,.736+.119*slump)
 const grasp=ease(66.33,66.97,t)*ease(70.82,69.728,t)
 const loose=pulse(t,67.596,.157)
 fall.palm.flex(.26+.688*grasp-.135*loose,4)
 const q=point(fall.shin,0,0,0)
 y.kneel={q,focus,pitch,t,pressure:ease(67.349,67.389,t),drift:q.distanceTo(focus)}
}
