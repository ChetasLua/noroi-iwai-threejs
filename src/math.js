import * as T from 'three'
export {T}
export const {sin,cos,atan2,sqrt,exp,abs,pow,hypot,PI,min,max,floor}=Math
export const tau=2*PI, vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),v=a=>a.isVector3?a:vec(...a),mix=(a,b,u)=>a+u*(b-a),lerp=(a,b,u)=>v(a).clone().lerp(v(b),u),sat=(x,a=0,b=1)=>max(a,min(x,b))
export const ease=(a,b,u)=>{let x=sat((u-a)/(b-a));return x*x*(3-2*x)},pulse=(t,c,s)=>exp(-(((t-c)/s)**2)),jump=(t,c,s)=>t>=c?exp((c-t)/s):0
export const ramp=(x,...keys)=>{for(let i=1;i<keys.length;i++){let [a,y]=keys[i-1],[b,z]=keys[i];if(x<=b)return mix(y,z,ease(a,b,x))}return keys.at(-1)[1]}
export const random=s=> (a=0,b=1)=>mix(a,b,((s=(Math.imul(s,22695477)+1)>>>0)/4294967296))
export function profile(keys){
 let d=keys.slice(1).map(([x,z],i)=>(z-keys[i][1])/(x-keys[i][0]))
 function m(i){let a=d[i-1]??d[i],b=d[i]??a;return a*b>0?2*a*b/(a+b):0}
 return y=>{
  let i=0;while(i+2<keys.length&&y>keys[i+1][0])i++
  let [lo,l]=keys[i],[hi,h]=keys[i+1],x=sat((y-lo)/(hi-lo))
  return mix(l,h,x*x*(3-2*x))+(hi-lo)*x*(1-x)*(m(i)*(1-x)-m(i+1)*x)
 }
}
export function group(parent,x=0,y=0,z=0){const q=new T.Group();q.position.set(x,y,z);parent?.add(q);return q}
export function add(parent,g,m,x=0,y=0,z=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
}
export function ell(parent,m,x,y,z,a,b=a,d=a,w=24){let q=add(parent,new T.SphereGeometry(1,w,Math.ceil(.7*w)),m,x,y,z);q.scale.set(a,b,d);return q}
export function wire(parent,m,r,pts,closed=false,tess=0){
 return add(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v),closed),tess||max(8,pts.length*3),r,6,closed),m)
}
export function data(g,k,a,n=3){g.setAttribute(k,new T.Float32BufferAttribute(a,n))}
export class Quilt{
 constructor(){this.P=[];this.A=[];this.B=[];this.I=[];this.U=[]}
 patch(n,m,fn,reverse=false){
  let base=this.P.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
    let u=i/n,w=j/m,[p,b,con]=fn(u,w,i,j)
    this.P.push(p.x,p.y,p.z);this.A.push(...(b??[u,w,0,0]));this.U.push(u,w)
    if(con)this.B.push(con.x,con.y,con.z)
    if(i<n&&j<m){let a=base+i+j*(n+1),e=a+n+2,f=reverse?a+n+1:a+1,h=reverse?a+1:a+n+1;this.I.push(a,f,h,f,e,h)}
  }return this
 }
 build(){
  const g=new T.BufferGeometry();g.setIndex(this.I);data(g,'uv',this.U,2);data(g,'tag',this.A,4)
  if(this.B.length){if(this.B.length!==this.P.length)throw Error('Pose mismatch');data(g,'position',this.B);g.computeVertexNormals();g.setAttribute('restN',g.attributes.normal.clone());g.setAttribute('fold',g.attributes.position)}
  data(g,'position',this.P);g.computeVertexNormals()
  return g
 }
 mesh(parent,m){return add(parent,this.build(),m)}
}
export function shell(parent,m,rows,count=46,style=(p)=>p){
 let q=new Quilt()
 q.patch(count,rows.length-1,(u,w,i,j)=>{
  const [y,x,z,ox=0,oz=0]=rows[j],a=(u-.5)*tau
  return [style(vec(x*sin(a)+ox,y,z*cos(a)+oz),a,w)]
 });return q.mesh(parent,m)
}
export function orient(o,a,b,length=1){a=v(a);b=v(b);o.position.copy(a);const d=b.clone().sub(a);o.scale.y=d.length()/length;o.quaternion.setFromUnitVectors(vec(0,1,0),d.normalize());return o}
export const point=(parent,x,y,z)=>parent.localToWorld(vec(x,y,z))


// A leg sweeps principally through its sagittal plane. Fastening the seam
// to lateral +X avoids the antipodal singularity at a straight-down pose.
export function alignLeg(part,a,b,restLength=1){
 const y=b.clone().sub(a),len=y.length()
 part.position.copy(a);part.scale.y=len/restLength
 if(len<1e-7)return
 y.multiplyScalar(1/len)
 const z=vec(1,0,0).cross(y)
 if(z.lengthSq()<1e-10)z.set(0,0,1).cross(y)
 z.normalize()
 const x=y.clone().cross(z)
 part.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}

// Arm seam transported from a forward-pointing rest frame, well away
// from the downward axis that the wrist passes twice during a walk.
const outward=vec(0,0,1),swingBasis=new T.Quaternion().setFromAxisAngle(vec(1,0,0),PI/2)
export function alignSleeve(part,a,b,restLength=300){
 const y=b.clone().sub(a),len=y.length()
 part.position.copy(a);part.scale.y=len/restLength
 if(len<1e-7)return
 part.quaternion.setFromUnitVectors(outward,y.multiplyScalar(1/len)).multiply(swingBasis)
}
