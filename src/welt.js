// Dynamic cowl. Three damped modes of a roll sewn at its inner return:
// front lift, left/right differential and oblique compression. A measured
// change in shoulder velocity excites them even with a stationary camera.
import {T,vec,sin,cos,PI,tau,ease,mix} from './math.js'
import {sun} from './surface.js'

const clamp=(d,m)=>m*Math.tanh(d/m),h=x=>Math.exp(-x*x)
const zz=vec(0,0,1)
export function welt(q,material,parent,pose,fasten){
 const mesh=q.mesh(parent,material),g=mesh.geometry
 mesh.name='Hood / moving roll'
 const p=g.attributes.position,n=g.attributes.normal,original=p.array.slice()
 p.setUsage(T.DynamicDrawUsage);n.setUsage(T.DynamicDrawUsage)
 const pins=[]
 for(const [i,j] of [[48,7],[47,11]]){
   const index=i+89*j,pos=vec().fromBufferAttribute(p,index)
   const pin=fasten(parent,pos.x,pos.y,pos.z,10.57)
   pin.name='Hood / seated stud '+j
   pins.push({pin,index,pos,base:vec().fromBufferAttribute(n,index).normalize()})
 }
 const modes=Array.from({length:p.count},(_,idx)=>{
    const angle=tau*((idx%89)/88-.5),v=Math.floor(idx/89)/23
    const x=sin(angle),z=cos(angle),seat=ease(-.91,.873,x)
    const raised=h((v-.33)/.32)
    const free=Math.sin(PI*v)**2
    const crest=free*(.36+.64*ease(.93,.19,z))
    const pinch=sin(angle*3-2.82*v-.41)*free
    const corner=ease(.731,.171,z)
    return {x,z,seat,raised,free,crest,pinch,corner}
 })
 const acc=vec(),vel=vec(),last=vec(),v=vec(),anchor=vec()
 const axis=vec(),delta=vec(),rot=new T.Quaternion()
 const excursion=vec(),rate=vec(),drive=vec(),socket=vec()
 let previous=-999
 const stats={pins,motion:excursion,offset:0,turn:0,mesh}
 parent.userData.welt=stats
 return ()=>{
   const time=sun.clock.value,dt=time-previous,steps=Math.max(1,Math.ceil(120*dt-1e-6))
   const lifts=pose.lift.value,lt=pose.socketA.value,rt=pose.socketB.value
   const a=lifts.y-lifts.x,b=.5*(lifts.z-lifts.w)
   // Reference the roll's high seam, not the hips. This captures a nod
   // and chest swivel as well as translation across the street.
   anchor.set(0,598,27)
   parent.localToWorld(anchor)
   if(dt<0||dt>.088||anchor.distanceTo(last)>973){
     excursion.set(0,0,0);rate.set(0,0,0);vel.set(0,0,0)
   }else if(dt>.000001){
     v.subVectors(anchor,last).multiplyScalar(1/dt)
     parent.getWorldQuaternion(rot).invert()
     acc.subVectors(v,vel).applyQuaternion(rot).clampLength(0,2314)
     rate.x-=acc.y*.096+acc.z*.057
     rate.y-=acc.x*.074
     rate.z-=acc.z*.097
     vel.copy(v)
     drive.set((lifts.y+lifts.x-.651)*2.398,6.832*a,4.521*b)
     for(let i=0;i<steps;i++){
        const d=dt/steps
        delta.subVectors(drive,excursion)
        rate.x=(rate.x+delta.x*497*d)*Math.exp(-15.96*d)
        rate.y=(rate.y+delta.y*349*d)*Math.exp(-14.63*d)
        rate.z=(rate.z+delta.z*588*d)*Math.exp(-16.13*d)
        excursion.addScaledVector(rate,d)
     }
   }
   last.copy(anchor);previous=time
   const lift=clamp(excursion.x,14),skew=clamp(excursion.y,12),wind=clamp(excursion.z,13)
   for(let j=0;j<p.count;j++){
      const {x,z,seat,raised,free,crest,pinch,corner}=modes[j]
      const high=mix(lifts.x,lifts.y,seat),idx=3*j
      socket.lerpVectors(lt,rt,seat)
      const ripple=pinch*(.69*wind+.421*skew+.39*lift)
      const compress=2.41*high*raised+.283*lift*crest+1.26*ripple
      p.setXYZ(j,original[idx]+.24*raised*socket.x-x*compress+.63*skew*crest,
         original[idx+1]+(.34*socket.y+5.1*high)*raised+lift*free+skew*x*crest+ripple,
         original[idx+2]+.18*raised*socket.z-1.27*z*compress+wind*corner*free)
   }
   p.needsUpdate=true
   g.computeVertexNormals()
   stats.offset=stats.turn=0
   for(const {pin,index,base} of pins){
      const normal=axis.fromBufferAttribute(n,index).normalize()
      if(normal.dot(zz)<0)normal.negate()
      const seat=delta.fromBufferAttribute(p,index)
      pin.position.copy(seat).addScaledVector(normal,2.93)
      pin.quaternion.setFromUnitVectors(zz,normal)
      stats.offset=Math.max(stats.offset,Math.abs(pin.position.distanceTo(seat)-2.93))
      stats.turn=Math.max(stats.turn,Math.acos(Math.min(1,Math.abs(normal.dot(base))))*180/PI)
   }
 }
}
