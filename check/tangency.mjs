// Posed surface distances in stage mm; see also the signed guardProbe.
import {morphPatch} from '../src/compression.js'
import assert from 'node:assert/strict'
import {T,vec,ease,sat} from '../src/math.js'
const gaussian=x=>Math.exp(-x*x)
function warp(mesh){
 const {position,wearPosition,fold}=mesh.geometry.attributes
 const {uniforms:u,defines}=mesh.material
 if(wearPosition&&u.fitted.value>.5)return i=>vec().fromBufferAttribute(wearPosition,i)
 if(!defines?.SKIN)return i=>vec().fromBufferAttribute(position,i)
 // CPU mirror of surface.js SKIN + FOLD for the fight cast.
 assert.ok(!(defines.SIX||defines.SHRINE))
 assert.ok(!u.coverDab||u.coverDab.value.every(v=>v.w===0))
 const {joy:{value:j},anger:{value:a},mouth:{value:m},shut:{value:k}}=u
 const delta=vec(),face=u.faceCue.value
 assert.ok(defines.CURSE&&face.w===0,'This surface probe requires a protected Sukuna jaw')
 return i=>{
   const p=vec().fromBufferAttribute(position,i)
   const side=Math.sign(p.x),lead=side*face.x,shut=sat(k)
   if(fold)p.lerp(delta.fromBufferAttribute(fold,i),sat(shut+(1-shut)*(.041*Math.max(0,lead)+.31*shut*lead)))
   const f=ease(25,52,p.z)
   if(!f)return p
   const qx=Math.abs(p.x),qy=p.y
   const b=(x,y,rx,ry)=>gaussian((qx-x)/rx)*gaussian((qy-y)/ry)
   const pull=b(22,-64,12,7)
   p.y+=f*(j*1.98*pull-m*8.3*(1-ease(-87,-61,p.y))-a*4.2*b(18,14,16,8)+a*2.3*b(54,18,18,7))
   p.x+=side*pull*j*3*f
   const u=sat((Math.abs(p.x)-9)/50),bow=4*u*(1-u)
   const reach=ease(-30,-8,p.y)*ease(23,8,p.y),arch=b(20,17,22,8)*ease(2,12,qx)
   const shift=f*(reach*bow*(face.z+.53*lead+1.08*sat(j)+.56*face.y)+arch*(1.92*lead+.93*sat(j)-.83*face.y))
   p.z-=.012*shift*(2*p.y+shift)*reach
   p.y+=shift
   return morphPatch(p,mesh.material.uniforms.socketF.value)
 }
}
export function skin(...meshes){
 const faces=[]
 for(const mesh of meshes){
   const {geometry:g}=mesh,indices=g.index.array
   const facial=mesh.material.defines?.SKIN
   const pos=g.attributes.position
   const at=warp(mesh),pts=Array(pos.count)
   for(let i=0;i<pts.length;i++){
     // Limit the facial test to anterior jaw, cheeks, nose and sockets.
     if(facial&&(pos.getY(i)>45||pos.getZ(i)<-4))continue
     pts[i]=at(i).applyMatrix4(mesh.matrixWorld)
   }
   for(let i=0;i<indices.length;i+=3){
     const a=pts[indices[i]],b=pts[indices[i+1]],c=pts[indices[i+2]]
     if(!a||!b||!c)continue
     const tri=new T.Triangle(a,b,c)
     if(tri.getArea()<1e-9)continue
     const box=new T.Box3().expandByPoint(a).expandByPoint(b).expandByPoint(c)
     faces.push({tri,center:tri.getMidpoint(vec()),box})
   }
 }
 assert.ok(faces.length)
 function build(items){
   const box=new T.Box3()
   for(const {tri} of items)box.expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
   if(items.length<=9)return {box,items}
   const d=box.getSize(vec())
   const key=d.x>=d.y&&d.x>=d.z?'x':d.y>=d.z?'y':'z'
   const midpoint=.5*(box.min[key]+box.max[key])
   let left=[],right=[]
   for(const f of items)(f.center[key]<midpoint?left:right).push(f)
   if(Math.min(left.length,right.length)<.08*items.length){
      const split=items.length>>1
      left=items.slice(0,split);right=items.slice(split)
   }
   return {box,left:build(left),right:build(right)}
 }
 return {root:build(faces)}
}
export function meshGap(a,b){
 const c1=vec(),c2=vec(),ray=new T.Ray(),scratch=vec(),from=vec(),to=vec(),sizes=vec()
 const path=new T.Line3(),other=new T.Line3()
 const vertices=face=>[face.tri.a,face.tri.b,face.tri.c]
 let best=Infinity,type=''
 function save(x,y,k){
   const v=x.distanceToSquared(y)
   if(v<best){best=v;type=k;from.copy(x);to.copy(y)}
 }
 function bounds(A,B){
   const a=A.box,b=B.box
   const x=Math.max(0,a.min.x-b.max.x,b.min.x-a.max.x)
   const y=Math.max(0,a.min.y-b.max.y,b.min.y-a.max.y)
   const z=Math.max(0,a.min.z-b.max.z,b.min.z-a.max.z)
   return x*x+y*y+z*z
 }
 function cut(x,y,tri){
   ray.direction.subVectors(y,x)
   const length=ray.direction.length()
   if(length<1e-10)return false
   ray.set(x,ray.direction.divideScalar(length))
   if(!ray.intersectTriangle(tri.a,tri.b,tri.c,false,scratch))return false
   return scratch.distanceTo(x)<=length+1e-10
 }
 function narrow(A,B){
   const x=vertices(A),y=vertices(B)
   for(let i=0;i<3;++i){
     if(cut(x[i],x[(i+1)%3],B.tri)||cut(y[i],y[(i+1)%3],A.tri)){
        save(scratch,scratch,'intersect')
        return
     }
     save(x[i],B.tri.closestPointToPoint(x[i],c1),'vertex / face')
     save(A.tri.closestPointToPoint(y[i],c2),y[i],'face / vertex')
     path.set(x[i],x[(i+1)%3])
     for(let j=0;j<3;j++){
       other.set(y[j],y[(j+1)%3])
       path.distanceSqToLine3(other,c1,c2)
       save(c1,c2,'edge / edge')
     }
   }
 }
 function visit(A,B){
   if(bounds(A,B)>=best)return
   if(A.items&&B.items){
     for(const a of A.items)for(const b of B.items){
       if(bounds(a,b)<best)narrow(a,b)
       if(best===0)return
     }
   }else if(B.items||(!A.items&&A.box.getSize(sizes).lengthSq()>=B.box.getSize(sizes).lengthSq())){
     const near=bounds(A.left,B)<bounds(A.right,B)
     visit(near?A.left:A.right,B);visit(near?A.right:A.left,B)
   }else{
     const near=bounds(A,B.left)<bounds(A,B.right)
     visit(A,near?B.left:B.right);visit(A,near?B.right:B.left)
   }
 }
 visit(a.root,b.root)
 assert.ok(Number.isFinite(best))
 return {type,gap:Math.sqrt(best),from,to}
}
