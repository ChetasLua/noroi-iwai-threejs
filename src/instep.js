// Flex at the instep, not at the floor. The tread is the contact surface
// used by foot IK; its vertices must remain identical even during a kick.
// The top part of the boot and the tucked cloth share a moving ring. Work
// in metric space so a non-unit shin scale cannot stretch the radial tuck.
import {T,vec,ease,mix,min,max} from './math.js'
const up=vec(0,1,0),q0=new T.Quaternion()
function panels(nodes,trouser){
 return nodes.map(({geometry:g})=>{
  const a=g.attributes.position,rest=a.clone(),affected=[]
  for(let i=0;i<a.count;i++){
   const h=rest.getY(i)
   if(h>(trouser?126:-12))affected.push(i)
  }
  return {g,a,rest,affected}
 })
}
function publish({g,a}){
 a.needsUpdate=true
 g.computeVertexNormals()
 g.boundingSphere=null
}
const bell=x=>Math.exp(-x*x)
export function instep(shin,short=false){
 const trouser=panels(shin.children,true),p=vec(),calf=vec()
 const footFromShin=new T.Quaternion(),toShin=new T.Quaternion()
 const turn=new T.Quaternion(),q=new T.Quaternion()
 let shoes
 const collar=short?56:91
 return function roll(foot){
  if(!foot)return
  shoes??=panels(foot.children.slice(1),false)
  const scale=shin.scale.y
  footFromShin.copy(foot.quaternion).invert().multiply(shin.quaternion)
  toShin.copy(footFromShin).invert()
  calf.set(0,-1,0).applyQuaternion(footFromShin)
  turn.setFromUnitVectors(up,calf)
  const angle=turn.angleTo(q0),share=min(.57,.57/max(.05,angle))
  const pressure=ease(.08,1.24,angle)
  for(const panel of shoes){
   const {a,rest,affected}=panel
   for(const i of affected){
    p.fromBufferAttribute(rest,i)
    const u=ease(-12,collar-13,p.y)
    p.applyQuaternion(q.slerpQuaternions(q0,turn,share*u))
    a.setXYZ(i,p.x,p.y,p.z)
   }
   publish(panel)
  }
  for(const panel of trouser){
   const {a,rest,affected}=panel
   for(const i of affected){
    p.fromBufferAttribute(rest,i)
    const h=(300-p.y)*scale
    // The last 35 mm are buried, not chopped off at ankle height.
    const f=ease(165,35,h),rise=short?14:33
    const above=h+rise*f
    const u=ease(collar-4,202,above)
    const r=Math.hypot(p.x,p.z),pinch=ease(collar+25,collar-5,above)
    const offset=3.3*bell((above-collar-22)/11)*(1+pressure)
    const taper=mix(1,min(1,37/max(1,r)),pinch)+offset/max(r,10)
    p.x*=taper;p.y=0;p.z*=taper
    p.applyQuaternion(footFromShin).addScaledVector(calf,above)
    q.slerpQuaternions(q0,turn,-(1-share)*(1-u))
    p.applyQuaternion(q).applyQuaternion(toShin)
    a.setXYZ(i,p.x,300+p.y/scale,p.z)
   }
   publish(panel)
  }
 }
}
