// A spring guide samples the motion of a lock, not its polygon budget.
// Insert subordinate joints where a crescent is wide enough to see a kink.
// Use the tangent of the offset curve, not a cubic in world position,
// to avoid rounding out a deliberately pointed tuft at rest.
import {vec,T} from './math.js'
const bind=vec(),delta=vec(),temp=vec(),rotation=new T.Quaternion()
export function materialize(chain,curve,sub){
 chain.sub=sub
 const patches=chain.patches=[]
 if(sub<2)return
 const n=chain.nodes.length-1
 for(let i=0;i<n;i++)for(let j=1;j<sub;j++){
   const t=j/sub,u=1-t,w=[-.5*t*u*u,1-t*t*(2.5-1.5*t),1-u*u*(2.5-1.5*u),-.5*u*t*t]
   const ids=[Math.max(0,i-1),i,i+1,Math.min(n,i+2)]
   // Linearly extrapolate the endpoint phantom knot instead of
   // flattening the velocity at a bend right below the scalp.
   if(i===0){w[1]+=2*w[0];w[2]-=w[0];w[0]=0}
   if(i===n-1){w[2]+=2*w[3];w[1]-=w[3];w[3]=0}
   patches.push({ids,w,local:curve.getPointAt((i+t)/n),j:(chain.start+i*sub+j)*8})
 }
}
export function complete(chain,values){
 const {nodes,sub,start}=chain
 if(sub<2)return
 for(const {ids,w,local,j} of chain.patches){
   let x=0,y=0,z=0,d=0
   delta.set(0,0,0)
   for(let i=0;i<4;i++){
     const k=ids[i],a=nodes[k],p=(start+sub*k)*8,f=w[i]
     x+=values[p]*f;y+=values[p+1]*f;z+=values[p+2]*f;d+=values[p+3]*f
     delta.addScaledVector(temp.subVectors(a.p,a.bind),f)
   }
   rotation.set(x,y,z,d).normalize().toArray(values,j)
   bind.copy(local).applyQuaternion(rotation)
   delta.add(local).sub(bind).toArray(values,j+4)
 }
}
