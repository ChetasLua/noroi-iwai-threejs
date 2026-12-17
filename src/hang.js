import {T,vec} from './math.js'

// Gravity in millimetres / second². Work in world space; acceleration of
// a pin includes the motion imparted by every ascending part of the rig.
// Low pass the carrier *before* differencing it again at subframe spacing.
export function driver(pin){
 const p=vec(),previous=vec(),v=vec(),next=vec(),a=vec(),q=new T.Quaternion()
 let last
 return (t,step)=>{
   if(t===last)return
   pin.getWorldPosition(p);pin.getWorldQuaternion(q)
   const dt=t-last;last=t
   if(!(dt>1e-7&&dt<.09)){
     previous.copy(p);v.set(0,0,0);a.set(0,0,0)
     step(0,a,q);return
   }
   const tau=.037
   const r=-Math.expm1(-dt/tau)
   next.subVectors(p,previous).multiplyScalar(1/dt).clampLength(0,2420)
   previous.copy(p)
   a.multiplyScalar(1-r).addScaledVector(next,r/tau).addScaledVector(v,-r/tau).clampLength(0,6476)
   v.lerp(next,r)
   const n=Math.ceil(dt*360)
   for(let i=0;i<n;i++)step(dt/n,a,q)
 }
}
export function jewel(pin,drop){
 const down=vec(0,-1,0),line=down.clone(),speed=vec(),load=vec()
 const orient=new T.Quaternion()
 const carrier=driver(pin)
 return time=>{
   carrier(time,(dt,a,q)=>{
     if(!dt){
       line.copy(down);speed.set(0,0,0)
     }else{
       // Pendulum of effective length 20.8 mm; tangent projection
       // enforces constant chain length and viscous hinge friction.
       load.set(145*Math.cos(7.8*time)-294,-9810,82*Math.sin(time*5.82)+140)
       load.addScaledVector(a,-.89)
       load.addScaledVector(line,-load.dot(line))
       speed.addScaledVector(load,dt/20.8).multiplyScalar(Math.exp(-5.8*dt))
       line.addScaledVector(speed,dt).normalize()
       speed.addScaledVector(line,-line.dot(speed))
     }
     orient.setFromUnitVectors(down,line)
     drop.quaternion.copy(q).invert().multiply(orient)
   })
 }
}
