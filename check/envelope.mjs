// A positive gap certifies *all* enclosed triangles. Negative numbers
// are inconclusive: follow those with a non-convex narrow phase.
import {T,vec} from '../src/math.js'
const a=vec(),b=vec(),seg=vec(),u=vec(),d=vec(),w=vec(),q=vec(),p=vec(),r=vec(),turn=new T.Quaternion()

export function buffer(max=90000){
 const cloud={v:new Float64Array(3*max),n:0}
 cloud.add=x=>{if(cloud.n>=cloud.v.length)throw Error('Cloud capacity '+max);x.toArray(cloud.v,cloud.n);cloud.n+=3}
 return cloud
}
function support(set,v,sign,into){
 if(!set.n)throw Error('Empty envelope')
 let high=-Infinity,index=-1
 for(let i=0;i<set.n;i+=3){
   const value=sign*(set.v[i]*v.x+set.v[i+1]*v.y+set.v[i+2]*v.z)
   if(value>high){high=value;index=i}
 }
 if(index<0)throw Error('Invalid hull')
 return into.fromArray(set.v,index)
}
export function gap(A,B,axis=vec(0,146,0),cap=300){
 let best=-Infinity
 d.copy(axis)
 for(let i=0;i<61;i++){
   const L=d.length()
   if(L<1e-6)break
   support(A,d,1,a);support(B,d,-1,b)
   seg.subVectors(b,a)
   best=Math.max(best,seg.dot(d)/L)
   if(L-best<.101||best>cap)break
   w.subVectors(seg,d)
   d.addScaledVector(w,Math.max(0,Math.min(1,-w.dot(d)/Math.max(.000001,w.lengthSq()))))
 }
 return best
}

export function scalp(set,hair,exclusive=true){
 const g=hair.geometry,{position,bone}=g.attributes
 // Subdivided guides can exceed an old fixed 90k-vertex cloud. Reserve
 // for the complete geometry before inspecting the visible draw range.
 if(set.v.length<3*position.count)set.v=new Float64Array(3*position.count)
 const data=hair.material.uniforms.palette.value.image.data
 let live
 if(exclusive){
    live=new Uint8Array(position.count)
    const inds=g.index.array,start=g.drawRange.start,end=Math.min(inds.length,start+g.drawRange.count)
    for(let i=start;i<end;i++)live[inds[i]]=1
 }
 set.n=0
 for(let i=0;i<position.count;i++){
   if(exclusive&&!live[i])continue
   const id=bone.getX(i),j=Math.floor(id),f=id-j,k=j*8
   p.fromBufferAttribute(position,i)
   q.copy(p).applyQuaternion(turn.fromArray(data,k)).add(u.fromArray(data,k+4))
   r.copy(p).applyQuaternion(turn.fromArray(data,k+8)).add(u.fromArray(data,k+12))
   set.add(q.lerp(r,f).applyMatrix4(hair.matrixWorld))
 }
 return set
}

export function collect(set,...meshes){
 set.n=0
 for(const mesh of meshes){
    const g=mesh.geometry.attributes
    const v=g.wearPosition&&mesh.material.uniforms.fitted?.value>.5?g.wearPosition:g.position
    for(let i=0;i<v.count;i++)set.add(p.fromBufferAttribute(v,i).applyMatrix4(mesh.matrixWorld))
 }
 return set
}
