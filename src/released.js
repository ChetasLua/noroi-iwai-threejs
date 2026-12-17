// A single rigid body. mm / seconds, mass normalised to one. A lens pair,
// frame and two open temples make an asymmetric principal inertia. At first
// contact transfer angular momentum about the actual mesh extremity.
import {T,vec,sat,ease,sin,cos,mix} from './math.js'
import {opticalScale as scale,headFrame} from './saltair.js'
import {wornPose} from './unhook.js'
const Q=()=>new T.Quaternion()
const offset=vec(0,1,72),up=vec(0,1,0),ground=-855
const invI=vec(1/921,1/2430,1/2014)
const h=1/1440
export const release=61.82
// Camera speed ramp. Never change the acceleration, only the exposure clock.
export const freeTime=t=>{
 const s=Math.max(0,t-release)
 return .582*s+.418*.091*(1.-Math.exp(-s/.091))
}
export function printTime(s){
 let x=0,y=3
 for(let i=0;i<41;i++){
   const t=(x+y)/2
   if(freeTime(release+t)<s)x=t
   else y=t
 }
 return release+(x+y)/2
}
export function atHand(t){
 const head=headFrame(t),lens=wornPose(t)
 const p=offset.clone().applyQuaternion(lens.q).add(lens.p).multiplyScalar(scale)
  .applyQuaternion(head.q).add(head.p)
 const q=head.q.multiply(lens.q)
 return {p,q}
}
export function initial(){
 const {p,q}=atHand(release),delta=.000005
 const prev=atHand(release-delta)
 const v=p.clone().sub(prev.p).divideScalar(delta)
 const rot=q.clone().multiply(prev.q.invert())
 const spin=vec(rot.x,rot.y,rot.z).multiplyScalar(2/delta)
 const L=spin.clone().applyQuaternion(q.clone().invert()).divide(invI).applyQuaternion(q)
 return {p,q,v,L,spin}
}
// Use the returned positions rather than an enlarged bounding box; the
// nearest point switches between two hinge arms, the rims and the bridge.
function extremity(glasses){
 const cloud=[],v=vec(),m=new T.Matrix4(),text=new T.Matrix4()
 glasses.updateWorldMatrix(true,true)
 const undo=glasses.matrixWorld.clone().invert()
 glasses.traverse(n=>{
   if(!n.isMesh)return
   text.multiplyMatrices(undo,n.matrixWorld)
   const xyz=n.geometry.attributes.position
   for(let j=0;j<xyz.count;j++){
     v.fromBufferAttribute(xyz,j).applyMatrix4(text).sub(offset).multiplyScalar(scale)
     cloud.push(v.x,v.y,v.z)
   }
 })
 const a=new Float64Array(cloud)
 return q=>{
   const r=m.makeRotationFromQuaternion(q).elements
   const x=r[1],y=r[5],z=r[9]
   let min=Infinity,id=0
   for(let i=0;i<a.length;i+=3){
     const f=a[i]*x+a[i+1]*y+a[i+2]*z
     if(f<min){min=f;id=i}
   }
   return vec(a[id],a[id+1],a[id+2]).applyQuaternion(q)
 }
}
function move(q,spin,dt){
 const w=spin.length()
 if(w>1e-8)q.premultiply(Q().setFromAxisAngle(spin.clone().multiplyScalar(1/w),w*dt)).normalize()
}
function integrate(glasses){
 const support=extremity(glasses)
 const {p,q,v,L}=initial(),data=[],hits=[]
 const inverse=(k,R=q)=>k.clone().applyQuaternion(R.clone().invert()).multiply(invI).applyQuaternion(R)
 const omega=(R=q)=>inverse(L,R)
 const store=()=>data.push({p:p.clone(),q:q.clone(),v:v.clone(),spin:omega()})
 const acc=9810
 store()
 for(let j=1;j<=1728;j++){
   p.addScaledVector(v,h)
   p.y-=.5*acc*h*h
   v.y-=acc*h
   const mid=q.clone()
   move(mid,omega(),h*.5)
   move(q,omega(mid),h)
   const r=support(q)
   const depth=ground-r.y-p.y
   if(depth>=0){
     p.y+=depth
     const point=r.clone().add(p)
     const velocity=()=>v.clone().add(omega().cross(r))
     const impact=-velocity().y
     const impulse=(direction,amount)=>{
       const kick=direction.clone().multiplyScalar(amount)
       L.add(r.clone().cross(kick));v.add(kick)
     }
     const mass=dir=>1/(1+inverse(r.clone().cross(dir)).cross(r).dot(dir))
     if(impact>0){
       const restitution=.126*ease(120,1430,impact)
       const J=(1+restitution)*impact*mass(up)
       impulse(up,J)
       const t=velocity()
       t.y=0
       const speed=t.length()
       if(speed>1e-7){
         t.multiplyScalar(1/speed)
         impulse(t,-Math.min(.563*J,speed*mass(t)))
       }
       // Loose sand damps rotation as the leading rim packs the grains.
       L.multiplyScalar(Math.exp(-.000418*J-13*h))
       v.multiplyScalar(Math.exp(-5*h-.00017*J))
       if(impact>287)hits.push({time:printTime(h*j),s:h*j,point,impact,J})
     }
     if(impact<45&&v.length()<15&&omega().length()<.166){
       v.setScalar(0);L.setScalar(0)
       store();break
     }
   }
   store()
 }
 return {
   hits,elapsed:(data.length-1)*h,
   sample(s){
     const f=sat(s/h,0,data.length-1),i=Math.min(data.length-2,Math.floor(f)),u=f-i
     const a=data[i],b=data[i+1]
     const p=a.p.clone().lerp(b.p,u),q=a.q.clone().slerp(b.q,u)
     const point=support(q).add(p)
     if(point.y<ground){p.y+=ground-point.y;point.y=ground}
     return {p,q,point,v:a.v.clone().lerp(b.v,u),spin:a.spin.clone().lerp(b.spin,u)}
   }
 }
}
const memory=new WeakMap()
export function flight(glass){
 if(!memory.has(glass))memory.set(glass,integrate(glass))
 return memory.get(glass)
}
export function land(n,t){
 const g=n.glasses,F=flight(g)
 const time=freeTime(t)
 const pose=F.sample(time)
 const {p,q}=pose
 const origin=p.clone().sub(offset.clone().multiplyScalar(scale).applyQuaternion(q))
 g.position.copy(n.root.worldToLocal(origin))
 g.quaternion.copy(n.root.getWorldQuaternion(Q()).invert()).multiply(q)
 g.visible=true
 g.updateWorldMatrix(true,true)
 // Damped head: the lens doesn't have to bounce with the frames.
 let sled=pose.p.y
 if(t>62.417){
   sled=0
   for(let i=-5;i<=5;i++){
     const tt=t+.0053*i
     const {p}=F.sample(freeTime(tt))
     sled+=p.y*(6-Math.abs(i))/36
   }
 }
 return {...pose,time,sled,hits:F.hits}
}
