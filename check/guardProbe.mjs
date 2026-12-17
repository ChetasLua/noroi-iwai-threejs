// Frame 2430 only. Surface-space jab check. No draw, files, or neighbouring poses.
// Run: node check/guardProbe.mjs [--verbose]. Distances in stage millimetres.
import assert from 'node:assert/strict'
import {T,point,vec,sin,cos} from '../src/math.js'
import {character} from '../src/body.js'
import {exchange,punchTo,guardOffset} from '../src/duel.js'
import {sun} from '../src/surface.js'

const frame=2430,t=frame/60
const scene=new T.Scene(),yuji=character(scene,'yuji'),sukuna=character(scene,'sukuna')
const cam=new T.PerspectiveCamera(28,16/9,4,250000)
const noop=()=>{},crew={},fx={energy:{show:noop},twin:{show:noop},shards:{show:noop}}
let flash
sun.clock.value=t
exchange(t,{
 cam,crew,air:{},mix:{},fx,street:noop,flash:{show:noop},beam:noop,
 actor(id,center,limbs,emotion,options){
   const a={yuji,sukuna}[id]
   assert.ok(a)
   return a.poseAt({...options,time:t,center,limbs,emotion})
 },
 lens(pos,dist,az=0,alt=0,roll=0,shake=0,fov=27){
   assert.equal(shake,0)
   cam.position.copy(pos).add(vec(dist*sin(az)*cos(alt),dist*sin(alt),dist*cos(az)*cos(alt)))
   cam.lookAt(pos);cam.rotateZ(roll);cam.fov=fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
 },
 contact(p){flash=p.clone()}
})
yuji.simulate(t);sukuna.simulate(t);scene.updateMatrixWorld(true)
const witness=crew.contactWitness
assert.equal(witness.impact,t)
assert.equal(witness.kind,'jab')
assert.equal(witness.response,'block')
assert.ok(flash.distanceTo(witness.tip)<.01)
const fmt=(v,n=4)=>+v.toFixed(n)
const xyz=p=>p.toArray().map(x=>fmt(x,3))
function screen(p){
 const q=p.clone().project(cam)
 return [Math.round((q.x+1)*864),Math.round((1-q.y)*486)]
}
const debug=process.argv.includes('--verbose')
function skin(mesh){
 const g=mesh.geometry,{position:p,normal:n}=g.attributes
 const nmat=new T.Matrix3().getNormalMatrix(mesh.matrixWorld)
 const pts=Array.from({length:p.count},(_,i)=>vec().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld))
 const normals=pts.map((_,i)=>vec().fromBufferAttribute(n,i).applyNormalMatrix(nmat))
 assert.ok(g.index&&pts.length>=1000&&pts.every(x=>Number.isFinite(x.x+x.y+x.z)))
 const faces=[]
 const row=g.index.array
 for(let i=0;i<row.length;i+=3){
   const ids=[row[i],row[i+1],row[i+2]]
   const tri=new T.Triangle(...ids.map(j=>pts[j]))
   if(tri.getArea()<1e-9)continue
   const center=tri.getMidpoint(vec())
   faces.push({tri,center,ids,index:i/3})
 }
 // Non-uniform bone scales and handedness have already been applied. Use
 // the true posed surface, not a capsule swept along the forearm's centre.
 function build(items){
   const box=new T.Box3()
   for(const {tri} of items)box.expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
   if(items.length<=9)return {box,items}
   const d=box.getSize(vec())
   const key=d.x>=d.y&&d.x>=d.z?'x':d.y>=d.z?'y':'z'
   items.sort((a,b)=>a.center[key]-b.center[key])
   const split=items.length>>1
   return {box,left:build(items.slice(0,split)),right:build(items.slice(split))}
 }
 const root=build(faces.slice())
 const target=vec(),clipped=vec(),bary=vec(),normal=vec()
 function nearest(q){
   let best=Infinity,bestFace
   const p=vec()
   const lower=node=>node.box.clampPoint(q,clipped).distanceToSquared(q)
   function descend(node){
     if(node.items){
       for(const face of node.items){
         face.tri.closestPointToPoint(q,target)
         const gap=target.distanceToSquared(q)
         if(gap<best){best=gap;bestFace=face;p.copy(target)}
       }
       return
     }
     const a=node.left,b=node.right,u=lower(a),v=lower(b)
     if(Math.min(u,v)<best)descend(u<v?a:b)
     if(Math.max(u,v)<best)descend(u<v?b:a)
   }
   descend(root)
   assert.ok(Number.isFinite(best))
   const {tri,ids}=bestFace
   tri.getBarycoord(p,bary)
   normal.copy(normals[ids[0]]).multiplyScalar(bary.x)
     .addScaledVector(normals[ids[1]],bary.y).addScaledVector(normals[ids[2]],bary.z).normalize()
   const offset=q.clone().sub(p)
   return {q,p,face:bestFace,signed:offset.dot(normal)<0?-Math.sqrt(best):Math.sqrt(best),
     normal:normal.clone(),gap:Math.sqrt(best)}
 }
 return {mesh,pts,normals,faces,root,nearest}
}
const hand=skin(yuji.guides[0].palm.mesh)
const arms=sukuna.guides.map(g=>skin(g.fore.children.find(o=>o.isMesh)))
const guards=sukuna.guides.map(g=>skin(g.palm.mesh))
const digit=i=>['heel','index','middle','ring','little','thumb'][hand.mesh.geometry.attributes.tag.getW(i)]
function firstPass(arm,hand){
 const off=vec()
 let deep,inside=0
 const by={}
 for(let i=0;i<hand.pts.length;i++){
   const q=off.copy(hand.pts[i])
   const z=arm.nearest(q)
   if(z.signed<0)inside++
   if(!deep||z.signed<deep.signed)deep={...z,i,q:q.clone()}
   const k=digit(i);by[k]=Math.min(by[k]??Infinity,z.signed)
 }
 return {deep,inside,by}
}
const front=arms[1]
const {deep,inside,by}=firstPass(front,hand)
const mark=front.nearest(flash)
console.log('Frame',frame,'lens 1728 × 972, origin upper left. Marker',xyz(flash),screen(flash),'skin clearance',fmt(mark.signed))
console.log({samples:hand.pts.length,inside,deepest:fmt(deep.signed),zone:digit(deep.i),hand:xyz(deep.q),at:screen(deep.q),receiver:xyz(deep.p),normal:xyz(deep.normal),by})

// True unsigned boundary distance. Vertex/face checks can miss two
// crossing edges or a triangle passing through a larger face. Search
// paired axis boxes and test every feature of surviving triangle pairs.
function meshGap(a,b){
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
       narrow(a,b)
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
function describe(name,pair){
 const {gap,from,to,type}=pair
 assert.ok(Math.abs(from.distanceTo(to)-gap)<1e-8)
 const p=screen(from),q=screen(to)
 console.log(name,fmt(gap),'mm',type,p,'→',q,debug?JSON.stringify([xyz(from),xyz(to)]):'')
}
const pair=meshGap(hand,front)
describe('Yuji fist → near guard',pair)
describe('Yuji fist → rear guard',meshGap(hand,arms[0]))
describe('Yuji fist → near hand',meshGap(hand,guards[1]))
describe('Yuji fist → rear hand',meshGap(hand,guards[0]))
describe('Sukuna near → rear hand',meshGap(guards[1],guards[0]))
describe('Sukuna near → rear forearm',meshGap(front,arms[0]))
assert.ok(pair.gap<=Math.abs(deep.signed)+1e-6)
assert.ok(inside===0||pair.gap<1e-8,'Signed probe disagrees with triangle test')
const test=front.nearest(deep.q)
assert.ok(Math.abs(test.signed-deep.signed)<1e-6)
const local=sukuna.guides[1].fore.worldToLocal(test.p.clone())
const outward=test.normal.clone().transformDirection(sukuna.guides[1].fore.matrixWorld.clone().invert())
assert.ok(local.x*outward.x+local.z*outward.z>10,'Unexpected inward winding on guard')
const baseline=point(sukuna.guides[1].fore,0,195,0)
const start=guardOffset(t)
assert.ok(Math.abs(start-baseline.x+flash.x)<.001,'Flash not calibrated to guard')
console.log('Forearm/X offset',fmt(start),'mm. Closest guard point in local space:',xyz(local))
if(process.argv.includes('--solve')){
 // Same pose only. Keep defender, shoulder target and shot fixed, changing
 // just the desired knuckle location along X. Re-evaluate the actual IK
 // and recheck the entire transformed hand after each candidate solve.
 let offset=start,result=pair,converged=false
 for(let pass=0;pass<8;pass++){
   const goal=flash.clone()
   goal.x=baseline.x-offset
   punchTo(yuji,0,goal,1)
   scene.updateMatrixWorld(true)
   const posed=skin(yuji.guides[0].palm.mesh)
   const patch=firstPass(front,posed)
   result=meshGap(posed,front)
   const error=point(yuji.guides[0].palm.node,0,99,0).distanceTo(goal)
   const d=patch.deep
   const signed=d.signed<0?d.signed:result.gap
   console.log('trial',pass,fmt(offset,6),'→',fmt(signed,6),'mm at',digit(d.i),'; marker error',fmt(error,6))
   if(Math.abs(signed-.025)<.001){
     describe('Corrected nearest',result)
     console.log('Recommended offset',fmt(offset,6),'mm, ray-safe target',xyz(goal))
     converged=true
     break
   }
   offset+=(.025-signed)/Math.max(.4,-d.normal.x)
   assert.ok(offset>5&&offset<120,'IK limit reached; reposition the shoulder')
 }
 assert.ok(converged,'Failed to find a supported stance within 8 iterations')
}
if(process.argv.includes('--strict')){
 assert.equal(inside,0)
 assert.ok(pair.gap>0&&pair.gap<.1,'Contact surfaces not seated within 0.1 mm')
}
