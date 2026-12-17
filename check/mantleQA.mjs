// node check/mantleQA.mjs — CPU mesh checks for the one nominated pose.
// No WebGL context, image output or neighbouring frames.
import assert from 'node:assert/strict'
import {T,vec,tau,profile} from '../src/math.js'
import {character} from '../src/body.js'
import {wolf} from '../src/wolf.js'
import {pursuit} from '../src/pursuit.js'
import {sun} from '../src/surface.js'

const t=2260/60,scene=new T.Scene(),dog=wolf(scene),a=character(scene,'sukuna')
const noop=()=>{}
sun.clock.value=t
pursuit(t,{crew:{dog},mix:{},air:{},street:noop,beam:noop,lens:noop,contact:noop,
 actor(id,center,limbs,emotion,opts){
   assert.equal(id,'sukuna')
   return a.poseAt({time:t,center,limbs,emotion,...opts})
 }})
const before=a.guides.map(g=>[g.arm.position.clone(),g.fore.position.clone()])
a.simulate(t)
const [body,wrap,ends,tie]=['thorax','three bias passes','gathered ends','knot keeper']
 .map(id=>a.chest.getObjectByName('Mantle / '+id))
const V=(p,i)=>vec().fromBufferAttribute(p,i)
const stride=o=>{
 const uv=o.geometry.attributes.uv
 let i=1
 while(i<uv.count&&uv.getY(i)===0)i++
 assert(i<uv.count&&uv.count%i===0,o.name)
 return i
}
const stats={frame:2260,vertices:0,seam:0,frontError:0,frontSamples:0,capInside:[],trouserSamples:0,minClearance:Infinity}
for(const o of [body,wrap,ends,tie]){
 assert(o,'missing mantle geometry; check torso integration')
 const {position:p,normal:n,tag:d}=o.geometry.attributes,N=stride(o)
 stats.vertices+=p.count
 assert(d.array.every(Number.isFinite),o.name+' tags')
 for(let i=0;i<p.count;i++){
   const v=V(p,i),normal=V(n,i)
   assert(Number.isFinite(v.length())&&Math.abs(normal.length()-1)<1e-5,o.name+' mesh')
   if(i%N===0){
     stats.seam=Math.max(stats.seam,v.distanceTo(V(p,i+N-1)))
     assert(normal.distanceTo(V(n,i+N-1))<1e-6,o.name+' split normals')
   }
   if(o===body)assert(normal.dot(v.setY(0))>0,'reversed skin')
 }
}
assert(stats.seam<1e-5,'open UV cut')

// Independent check of the old contact surface around the duel kick
// witness (0,365,145); the witness itself is not the skin depth.
const depth=profile([[0,103],[95,105],[207,108],[337,123],[433,127],[513,108],[546,91],[574,83],[609,54]])
const {position:bp,uv:bu}=body.geometry.attributes
for(let i=0;i<bp.count;i++){
 const {x,y,z}=V(bp,i),r=Math.abs(x)
 if(y<311||y>432||r>82||z<0)continue
 const pad=(i,j,w,h)=>Math.exp(-(((i-r)/w)**2+((j-y)/h)**2))
 const old=depth(y)*Math.cos((bu.getX(i)-.5)*tau)+39*pad(109,426,86,79)-9*pad(0,414,11,73)
  +14*pad(45,309,42,35)+16*pad(41,246,43,34)+17*pad(43,181,46,37)
  +11*pad(120,270,27,67)+7*pad(78,521,68,10)
 stats.frontError=Math.max(stats.frontError,Math.abs(z-old));stats.frontSamples++
}
assert(stats.frontSamples>400&&stats.frontError<.0001,'duel surface changed')

// A ray from the waist axis cuts only the two triangles per strip
// in the corresponding angular sector. Report outermost radial clearance
// at each sample, not the distance to a proxy ellipse or to a vertex.
const N=stride(wrap),wp=wrap.geometry.attributes.position
const points=Array.from({length:wp.count},(_,i)=>V(wp,i))
const ray=new T.Ray(),out=vec()
function clearance(v){
 const sector=Math.min(N-2,Math.floor((Math.atan2(v.x,v.z)/tau+.5)*(N-1)))
 const r=Math.hypot(v.x,v.z)
 ray.origin.set(0,v.y,0)
 ray.direction.set(v.x/r,0,v.z/r)
 let best=-Infinity
 for(let i=sector;i<wp.count-N;i+=N){
   const A=points[i],B=points[i+1],C=points[i+N],D=points[i+1+N]
   if(Math.max(A.y,B.y,C.y,D.y)<v.y||Math.min(A.y,B.y,C.y,D.y)>v.y)continue
   if(ray.intersectTriangle(A,B,C,false,out))best=Math.max(best,ray.origin.distanceTo(out))
   if(ray.intersectTriangle(B,D,C,false,out))best=Math.max(best,ray.origin.distanceTo(out))
 }
 return best-r
}
function inspect(v){
 const c=clearance(v)
 if(c===-Infinity)return // Outside the height of the rolled hem.
 stats.trouserSamples++
 stats.minClearance=Math.min(stats.minClearance,c)
}
for(const [i,g] of a.guides.entries()){
 const [socket,elbow]=before[i]
 assert(g.arm.position.equals(socket)&&g.fore.position.equals(elbow),'arm moved during fit')
 assert(socket.equals(vec(i?205:-205,486,0)),'arm pin')
 assert(Math.abs(socket.distanceTo(elbow)-303)<1e-6,'changed humerus')
 // Require both buried and exposed vertices on the actual shoulder cap.
 const cap=g.arm.children[0].geometry.attributes.position
 let inside=0,outside=0
 for(let j=0;j<cap.count;j++){
   if(cap.getY(j)>39)continue
   const v=V(cap,j).applyMatrix4(g.arm.matrix)
   const local=vec(0,v.y,0),radial=v.clone().sub(local)
   const caster=new T.Raycaster(a.chest.localToWorld(local),radial.transformDirection(a.chest.matrixWorld))
   const hit=caster.intersectObject(body,false)[0]
   if(hit&&hit.distance>Math.hypot(v.x,v.z))inside++
   else outside++
 }
 assert(inside>50&&outside>50,'detached or buried shoulder')
 stats.capInside.push(inside)
 const panel=g.leg.children[0],p=panel.geometry.attributes.position,index=panel.geometry.index.array
 const transform=a.chest.matrix.clone().invert().multiply(g.leg.matrix).multiply(panel.matrix)
 const pts=Array.from({length:p.count},(_,k)=>V(p,k).applyMatrix4(transform))
 for(const v of pts)inspect(v)
 for(let j=0;j<index.length;j+=3){
   const A=pts[index[j]],B=pts[index[j+1]],C=pts[index[j+2]]
   inspect(A.clone().add(B).add(C).divideScalar(3))
   inspect(A.clone().lerp(B,.5))
 }
}
for(const knot of [ends,tie]){
 const p=knot.geometry.attributes.position
 let inWrap=0,exposed=0
 for(let j=0;j<p.count;j++){
   const c=clearance(V(p,j).add(knot.position))
   if(c>1)inWrap++
   else if(Number.isFinite(c)&&c< -1)exposed++
 }
 assert(inWrap>100&&exposed>100,'unseated knot')
}
assert(stats.trouserSamples>5000&&stats.minClearance>1,'trouser breach')
console.log(stats)
