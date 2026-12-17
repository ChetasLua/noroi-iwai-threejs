// node check/instepQA.mjs — frame 2430 only, CPU geometry in world mm.
// No renderer, no neighbouring frames and no call to the private tuck math.
import assert from 'node:assert/strict'
import {T,vec,sin,cos} from '../src/math.js'
import {character} from '../src/body.js'
import {exchange} from '../src/duel.js'
import {sun} from '../src/surface.js'

const frame=2430,t=frame/60,scene=new T.Scene()
const cast={yuji:character(scene,'yuji'),sukuna:character(scene,'sukuna')}
const cam=new T.PerspectiveCamera(28,16/9,4,250000)
const noop=()=>{},crew={},fx={energy:{show:noop},twin:{show:noop},shards:{show:noop}}
sun.clock.value=t
exchange(t,{
 cam,crew,air:{},mix:{},fx,street:noop,flash:{show:noop},beam:noop,contact:noop,
 actor(id,center,limbs,emotion,options){
   return cast[id].poseAt({...options,time:t,center,limbs,emotion})
 },
 lens(pos,dist,az=0,alt=0,roll=0,shake=0,fov=27){
   assert.equal(shake,0)
   cam.position.copy(pos).add(vec(dist*sin(az)*cos(alt),dist*sin(alt),dist*cos(az)*cos(alt)))
   cam.lookAt(pos);cam.rotateZ(roll);cam.fov=fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
})
assert.equal(crew.contactWitness.impact,t)
assert.equal(crew.contactWitness.kind,'jab')
assert.equal(crew.contactWitness.response,'block')
scene.updateMatrixWorld(true)

// Take the control after the planted-foot solve, before the wardrobe is fitted.
const vertices=m=>{
 const p=m.geometry.attributes.position
 return Array.from({length:p.count},(_,i)=>vec().fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld))
}
const width=m=>{
 const uv=m.geometry.attributes.uv
 let n=1
 while(n<uv.count&&uv.getY(n)===0)n++
 assert(n<uv.count&&uv.count%n===0,'expected a regular boot grid')
 return n
}
const cases=Object.entries(cast).flatMap(([id,a])=>a.guides.map(({foot,shin},side)=>{
 const [sole,upper]=foot.children,[calf,cuff,lining]=shin.children
 assert(sole&&upper&&calf&&cuff&&lining)
 return {id:id+'['+side+']',sole,upper,calf,cuff,lining,foot,shin,
   tread:vertices(sole),before:vertices(upper),open:vertices(cuff),
   treadBuffer:sole.geometry.attributes.position.array.slice()}
}))
assert.equal(cases.length,4)
for(const a of Object.values(cast))a.simulate(t)
scene.updateMatrixWorld(true)

// Recover the actual throat axis from the rolled edge of the boot upper.
// Two non-collinear samples determine a rotation about the ankle pivot;
// the other samples independently test its residual.
function throat(foot,upper,before,after){
 const origin=foot.getWorldPosition(vec()),n=width(upper)
 const basis=points=>{
   const last=points.slice(-2*n,-n)
   const x=last[0].clone().sub(origin).normalize()
   const z=x.clone().cross(last[Math.floor((n-1)/4)].clone().sub(origin)).normalize()
   const y=z.clone().cross(x)
   return new T.Matrix4().makeBasis(x,y,z)
 }
 const turn=basis(after).multiply(basis(before).invert())
 const restUp=vec(0,1,0).transformDirection(foot.matrixWorld)
 const up=restUp.clone().transformDirection(turn)
 const diff=before.slice(-2*n,-n).map((p,i)=>p.clone().sub(origin).applyMatrix4(turn).add(origin)
   .distanceTo(after[after.length-2*n+i]))
 assert(Math.max(...diff)<.0001,'non-rigid throat')
 return {origin,up,tilt:restUp.angleTo(up)*180/Math.PI}
}

// Proof of separation: radial distance is convex over a triangle. The
// largest cloth radius is attained at a vertex, including the cut points
// where the spreading leg is clipped at the lowest boot-crest height.
function radialEnvelope(mesh,points,origin,up,maxHeight=Infinity){
 const q=vec(),center=vec()
 let maxR=0,minH=Infinity,maxH=-Infinity
 function take(p,h){
   q.subVectors(p,origin).addScaledVector(up,-h)
   maxR=Math.max(maxR,q.length())
   minH=Math.min(minH,h)
   maxH=Math.max(maxH,h)
 }
 const heights=points.map(p=>q.subVectors(p,origin).dot(up))
 points.forEach((p,i)=>{if(heights[i]<=maxHeight)take(p,heights[i])})
 const idx=mesh.geometry.index.array
 if(Number.isFinite(maxHeight))for(let j=0;j<idx.length;j+=3){
   for(let e=0;e<3;e++){
     const a=idx[j+e],b=idx[j+(e+1)%3]
     const x=heights[a],y=heights[b]
     if((x<=maxHeight)===(y<=maxHeight))continue
     take(center.lerpVectors(points[a],points[b],(maxHeight-x)/(y-x)),maxHeight)
   }
 }
 return {maxR,minH,maxH}
}

// Project all leather triangles perpendicular to the true shaft. The
// distance of the closest point gives a conservative inscribed cylinder.
// Check winding as well, so this cannot certify a detached patch of hide.
function insideRadius(upper,pts,origin,up){
 const projected=pts.map(p=>{
   const q=p.clone().sub(origin)
   return q.addScaledVector(up,-q.dot(up))
 })
 const zero=vec(),tmp=vec(),index=upper.geometry.index.array
 let radius=Infinity
 const ring=projected.slice(-width(upper))
 let winding=0
 for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i]
   winding+=Math.atan2(tmp.crossVectors(a,b).dot(up),a.dot(b))
 }
 assert(Math.abs(Math.abs(winding)-2*Math.PI)<1e-5,'open boot throat')
 for(let j=0;j<index.length;j+=3){
   const tri=new T.Triangle(projected[index[j]],projected[index[j+1]],projected[index[j+2]])
   const r=tri.closestPointToPoint(zero,tmp).length()
   assert(Number.isFinite(r),'degenerate wall projection')
   radius=Math.min(radius,r)
 }
 return radius
}

function surface(mesh,points){
 const index=mesh.geometry.index.array,faces=[],strip=6*(width(mesh)-1)
 for(let j=0;j<index.length;j+=3){
   const tri=new T.Triangle(points[index[j]],points[index[j+1]],points[index[j+2]])
   if(tri.getArea()<1e-10)continue
   const box=new T.Box3().setFromPoints([tri.a,tri.b,tri.c])
   faces.push({row:Math.floor(j/strip),tri,box,v:[tri.a,tri.b,tri.c]})
 }
 return faces
}

// For the now-proven disjoint surfaces, the closest pair is a vertex/face
// or edge/edge pair. Do not infer a Euclidean gap from a radial allowance.
function exactGap(A,B){
 const p=vec(),q=vec(),l=new T.Line3(),m=new T.Line3()
 let best=Infinity
 for(const a of A)for(const b of B){
   const x=a.box,y=b.box
   const dx=Math.max(x.min.x-y.max.x,y.min.x-x.max.x,0)
   const dy=Math.max(x.min.y-y.max.y,y.min.y-x.max.y,0)
   const dz=Math.max(x.min.z-y.max.z,y.min.z-x.max.z,0)
   if(dx*dx+dy*dy+dz*dz>=best)continue
   for(let i=0;i<3;i++){
     best=Math.min(best,a.tri.closestPointToPoint(b.v[i],p).distanceToSquared(b.v[i]),
       b.tri.closestPointToPoint(a.v[i],q).distanceToSquared(a.v[i]))
     l.set(a.v[i],a.v[(i+1)%3])
     for(let j=0;j<3;j++){
       m.set(b.v[j],b.v[(j+1)%3])
       best=Math.min(best,l.distanceSqToLine3(m,p,q))
     }
   }
 }
 return Math.sqrt(best)
}

// The trouser panel above the tuck gathers over the rolled lip. Record
// crossings there separately; no assertion of a collision-free whole outfit.
function intersections(A,B,origin,up){
 const hit=vec(),ray=new T.Ray()
 let low=Infinity,high=-Infinity,count=0,firstRow=Infinity
 function mark(p){
   const h=p.sub(origin).dot(up)
   low=Math.min(low,h);high=Math.max(high,h);count++
 }
 function cut(a,b){
   for(let j=0;j<3;j++){
     ray.origin.copy(a.v[j]);ray.direction.subVectors(a.v[(j+1)%3],ray.origin)
     const length=ray.direction.length()
     if(length<1e-10)continue
     ray.direction.divideScalar(length)
     if(ray.intersectTriangle(b.tri.a,b.tri.b,b.tri.c,false,hit)&&hit.distanceTo(ray.origin)<=length+1e-8)mark(hit)
   }
 }
 for(const a of A)for(const b of B){
   if(!a.box.intersectsBox(b.box))continue
   const before=count
   cut(a,b);cut(b,a)
   if(count>before)firstRow=Math.min(firstRow,b.row)
 }
 return {count,low,high,firstRow}
}

const round=x=>+x.toFixed(4)
const results=[]
for(const c of cases){
 const {id,sole,tread,treadBuffer,foot,shin,upper,before,calf,cuff,lining}=c
 const floor=vertices(sole),after=vertices(upper)
 assert.deepEqual(sole.geometry.attributes.position.array,treadBuffer,id+' tread buffer changed')
 const drift=Math.max(...floor.map((p,i)=>p.distanceTo(tread[i])))
 const ground=Math.min(...floor.map(p=>p.y))
 assert(drift===0&&Math.abs(ground+855)<.01,id+' tread left contact')
 const {origin,up,tilt}=throat(foot,upper,before,after)
 const shaft=vec(0,-1,0).transformDirection(shin.matrixWorld)
 const lean=shaft.angleTo(vec(0,1,0).transformDirection(foot.matrixWorld))*180/Math.PI
 assert(tilt>0&&tilt<lean&&shaft.angleTo(up)*180/Math.PI<lean,id+' wrong boot lean')
 const w=width(upper),height=p=>p.clone().sub(origin).dot(up)
 const crest=Math.min(...after.slice(-2*w,-w).map(height))
 const wallR=insideRadius(upper,after,origin,up)
 const wall=surface(upper,after)
 const upperBottom=Math.max(...after.slice(0,w).map(p=>foot.worldToLocal(p.clone()).y))
 const cloth=vertices(cuff),liningPts=vertices(lining),calfPts=vertices(calf)
 const ring=radialEnvelope(cuff,cloth,origin,up)
 const inner=radialEnvelope(lining,liningPts,origin,up)
 const lower=radialEnvelope(calf,calfPts,origin,up,crest)
 const radius=Math.max(ring.maxR,inner.maxR,lower.maxR)
 const bury=crest-Math.max(ring.maxH,inner.maxH)
 const end=crest-ring.minH
 const localY=Math.min(...[...cloth,...liningPts].map(p=>foot.worldToLocal(p.clone()).y))
 assert(localY>upperBottom&&bury>1&&end>35,id+' unseated cuff')
 assert(wallR>radius,id+' tucked panel leaves boot bore')
 assert(c.open.some((p,i)=>p.distanceTo(cloth[i])>10),id+' cuff was never fitted')
 const cuffGap=exactGap(surface(cuff,cloth),wall)
 const liningGap=exactGap(surface(lining,liningPts),wall)
 assert(cuffGap>=wallR-ring.maxR-1e-6&&liningGap>=wallR-inner.maxR-1e-6,id+' clearance mismatch')
 const gather=intersections(surface(calf,calfPts),wall,origin,up)
 assert(gather.low>=crest&&gather.firstRow>=after.length/w-4,id+' trouser crosses below roll')
 results.push({id,sole:floor.length,drift,floor:round(ground),shinDeg:round(lean),bootDeg:round(tilt),
   buried:round(bury),deepest:round(end),cuffGap:round(cuffGap),liningGap:round(liningGap),
   spareR:round(wallR-radius),gather:gather.count?round(gather.low)+'–'+round(gather.high):'none'})
}
console.log('Frame',frame,'· distances in mm · gather = trouser / rolled lip intersection heights above ankle')
console.table(results)
