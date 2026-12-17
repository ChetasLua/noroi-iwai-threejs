// Back on the street. Hold a tripod of knee, boot and fist. Release
// the hand, transfer the weight, lift the knee, and finally seat the heel.
import {vec,point,ease,sin,cos,mix,PI,pulse,profile} from './math.js'
import {sink,arc,radius} from './kneel.js'
import {light} from './surface.js'
import {gold} from './effects.js'
import {handheld,creep,lag} from './motion.js'

// Support plane fit on the compressed sleeve across the held roll.
export const hemFit={mm:null}
const elbowSeat=profile([[5220,-5.49609],[5228,-5.52539],[5232,-5.54004],[5248,-5.54004],[5252,-5.48145],[5253,-5.61328],[5254,-5.93555],[5254.38,-6.11133]])
const roll=1.093,floor=-855
export function knuckle(mesh){
 mesh.updateWorldMatrix(true,false)
 const m=mesh.matrixWorld.elements
 const V=mesh.geometry.attributes.position
 let y=Infinity,id=-1
 for(let i=0;i<V.count;i++){
   const h=V.getX(i)*m[1]+V.getY(i)*m[5]+V.getZ(i)*m[9]+m[13]
   if(h<y){y=h;id=i}
 }
 return vec().fromBufferAttribute(V,id).applyMatrix4(mesh.matrixWorld)
}
const lean=profile([[87,1.278],[87.37,1.317],[87.646,1.217],[88.148,.841],[88.416,.733],[88.942,.038],[89.226,-.032],[89.823,.162],[90,.208]])
const nod=profile([[87,-.281],[87.31,-.236],[87.745,-.771],[88.136,-.659],[88.412,-.454],[88.948,-.124],[89.259,-.022],[89.831,.084],[90,-.139]])
export function risePose(t){
 const load=1.-ease(87.636,88.986,t)
 const anchor=1.-ease(87.59,88.254,t)
 const kick=ease(89.344,89.988,t)
 const gasp=pulse(t,87.329,.169)-.43*pulse(t,87.644,.151)
 const p=sink(72,load,0,0)
 const pitch=roll*ease(88.931,88.18,t)+.43*kick
 p.planted[0].set(-191,floor+radius(pitch),-326+arc(pitch))
 const mid=sin(PI*load)
 const lunge=ease(89.483,89.976,t)
 p.center[0]+=mid*39+23*lunge
 p.center[1]-=26*mid+71*lunge
 p.center[2]+=66*mid+36*lunge
 const focus=p.focus
 const [x,y,z]=p.center
 p.legs[0].splice(6,3,mix(243,x-focus.x,load),mix(-169,focus.y-y,load),mix(327,focus.z-z,load))
 p.legs[1].splice(6,3,271,-221+238*load,301)
 const r=1-load
 p.legs[0].splice(0,6,316+54*mid,177,-151,311+76*mid,-37-31*r+193*kick,321-228*r-217*kick)
 p.legs[1].splice(0,6,481,237,139,417-79*r+86*mid,177-241*r+303*kick,11-56*r+207*kick)
 return {...p,pitch,load,anchor,kick,mid,gasp}
}
function plant(t,y,pose){
 const {anchor:u,pitch,focus,load}=pose
 const g=y.guides[0]
 g.foot.rotation.set(pitch,0,0)
 const leave=ease(87.573,87.981,t)
 const dir=vec(-.061,-1,.184)
 const front=vec(-1,.062,.32)
 const W=vec(-308,-741,569),elbow=vec(-586,-516,387)
 if(u>0){
    const old=point(g.palm.node,0,0,0)
    const pole=point(g.fore,0,0,0)
    const aim=(at,hint,f)=>{
      g.reach(at,hint,dir,front,1,.98,{turn:f})
      g.palm.flex(.98,0)
    }
    const orientation=g.palm.node.quaternion.clone()
    aim(W,elbow,1)
    W.y+=floor+.183-knuckle(g.palm.mesh).y
    W.y+=99*leave
    W.z-=73*leave
    g.palm.node.quaternion.copy(orientation)
    aim(old.lerp(W,u),pole.lerp(elbow,u),u)
 }
 const other=y.guides[1],K=point(other.shin,0,0,0)
 const drape=ease(88.559,87.53,t)
 if(drape>0){
    const sweep=sin(PI*drape)
    other.sleeves.cuff.brace(drape);other.sleeves.cap.brace(drape)
    const A=point(other.arm,0,0,0),B=point(other.fore,0,0,0),C=point(other.palm.node,0,0,0)
    const load=K.clone().add(vec(7,119+(hemFit.mm??elbowSeat(t*60)*ease(87.918,87.569,t)),57)).sub(A).normalize()
    const rest=B.clone().sub(A).normalize()
    const aim=load.lerp(rest,1.-drape)
    aim.x+=.228*sweep;aim.y+=.211*sweep
    const centre=aim.setLength(303).add(A)
    const Y=vec(.198,-.353,.907).normalize().lerp(C.sub(B).normalize(),1.-drape)
    Y.x+=.197*sweep;Y.y-=.753*sweep
    const W=Y.setLength(284).add(centre)
    other.reach(W,centre,vec(.167,-.799,.413),vec(.827,.146,.36),1,.273,{turn:drape,elbow:centre})
    other.palm.flex(.98-.704*drape,0)
 }
 const q=point(g.shin,0,0,0)
 y.kneel={q,focus,pitch,t,pressure:load,drift:q.distanceTo(focus)}
 y.rally={t,locked:t<=87.573,wrist:point(g.palm.node,0,0,0),tip:knuckle(g.palm.mesh)}
}
export function rally(t,d){
 const {actor,lens,beam,mix:post,air}=d
 const state=risePose(t)
 const {mid,kick,gasp,load,anchor}=state
 const steel=ease(87.384,89.145,t)
 const breath=ease(87.456,88.164,t)
 const spark=ease(88.937,89.756,t)
 const look=ease(87.313,87.859,t)
 const pose={hands:[0,0],planted:state.planted,braceChest:anchor,
    lean:lean(t),nod:nod(lag(t,3)),bank:.189*anchor-.027*mid,turn:-.107*load+.169*breath-.223*spark,
    twist:-.217*anchor+.179*mid-.208*kick}
 const mood={anger:.371+.691*steel,pain:.963-.197*steel,cry:.082+.068*steel+.717*ease(89.282,89.893,t),fire:.892*spark,wind:1.224+1.343*mid+.449*kick,
    shut:.85-.781*look+.376*pulse(t,88.112,.063),y:-.58+.917*look-.24*steel,x:-.187*load+.19*spark,
    mouth:.24+.177*gasp-.217*steel+.164*pulse(t,88.15,.239),roll:.081*anchor-.053*mid-.031*steel}
 const y=actor('yuji',state.center,state.legs,mood,pose)
 plant(t,y,state)
 const head=(x=0,h=0,z=0)=>point(y.root,x,h,z)
 const wide=ease(86.973,89.173,t)
 light('#ffd5ae','#6564a9','#ff4d2b',1.067,-.583,.616,.249)
 if(t<88.948){
   const centre=vec(-16,-346+618*wide,391-199*wide)
   const h=handheld(t,55,1.1)
   lens(centre,3666-679*wide-160*creep(87,88.948,t),-1.137+.831*wide+h.az,-.063-.039*wide+h.alt,.049-.167*wide+h.roll,.89+5.64*pulse(t,87.593,.154),29)
   post.aperture=.227+.083*wide
   post.bloom=.289
 }else{
   const h=handheld(t,56,.45)
   lens(head(-6,0,53),680-374*spark-18*creep(88.948,90,t),.375-.614*spark+h.az,-.089+h.alt,.074*spark+h.roll,(.312+.51*kick)*spark)
   post.outline=.462
   beam(head(33,3,77),.062*pulse(t,89.793,.068),gold)
 }
 post.expose=ease(87.293,86.94,t)
 return y
}
