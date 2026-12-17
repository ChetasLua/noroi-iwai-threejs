// Numeric, no renderer. node check/mudraQA.mjs [--camera]
// Distances here are bind mm, before the wrist's uniform .93 scale.
// The test works from indexed skin triangles, not from bone radii.
import assert from 'node:assert/strict'
import {T,vec,sat,mix} from '../src/math.js'
import {hand} from '../src/body.js'
import {crossFingers} from '../src/mudra.js'

const palm=hand(new T.Scene(),'#ffdec9',-1)
const g=palm.mesh.geometry,{position,normal,tag,uv}=g.attributes
const points=Array.from({length:position.count},()=>vec())
const names=['heel','index','middle','ring','little','thumb']
const patch=names.map(()=>new Map())
const rows=names.map(()=>new Set())
const tris=g.index.array
for(let i=0;i<tris.length;i+=3){
 const face=[tris[i],tris[i+1],tris[i+2]]
 const digit=tag.getW(face[0])
 const row=Math.min(...face.map(id=>tag.getY(id)))
 rows[digit].add(row)
 const quadrant=Math.floor(4*uv.getX(face[0]))
 const key=row+'-'+quadrant
 if(!patch[digit].has(key))patch[digit].set(key,{
  row,box:new T.Box3(),points:new Set(),edges:new Map(),faces:[]
 })
 const part=patch[digit].get(key)
 part.faces.push(face)
 for(let j=0;j<3;j++){
  const a=face[j],b=face[(j+1)%3]
  part.points.add(a)
  part.edges.set(Math.min(a,b)*points.length+Math.max(a,b),[a,b])
 }
}
const buckets=patch.map((m,i)=>[...m.values()].map(part=>({
 ...part,points:[...part.points],edges:[...part.edges.values()],
 band:[...rows[i]].sort((a,b)=>a-b).indexOf(part.row)
})))
let step=0,boneError=0
function sync(u){
 crossFingers(palm,u,16.68)
 for(let i=0;i<points.length;i++){
  const a=points[i],x=position.getX(i),y=position.getY(i),z=position.getZ(i)
  if(u!==0)step=Math.max(step,Math.sqrt((a.x-x)**2+(a.y-y)**2+(a.z-z)**2))
  assert(Number.isFinite(x+y+z+normal.getX(i)+normal.getY(i)+normal.getZ(i)))
  a.set(x,y,z)
 }
 for(const region of buckets)for(const part of region){
  part.box.makeEmpty()
  for(const i of part.points)part.box.expandByPoint(points[i])
 }
 for(const [f,tip] of palm.tips.entries()){
  const end=tip.position.clone()
  for(let k=2;k>=0;k--){
   const joint=palm.centers[f][k].clone().multiplyScalar(2).sub(end)
   const expected=f===4?[41,32,27][k]:[42,29,24][k]*[.958,1,.917,.76][f]
   boneError=Math.max(boneError,Math.abs(end.distanceTo(joint)-expected))
   end.copy(joint)
  }
 }
}

const ray=new T.Ray(),tri=new T.Triangle(),hit=vec(),bary=vec(),d=vec(),e=vec(),r=vec()
function gap2(a,b){
 const x=Math.max(a.min.x-b.max.x,b.min.x-a.max.x,0)
 const y=Math.max(a.min.y-b.max.y,b.min.y-a.max.y,0)
 const z=Math.max(a.min.z-b.max.z,b.min.z-a.max.z,0)
 return x*x+y*y+z*z
}
let level
function crossing(a,b){
 for(const [i,j] of a.edges){
  const p=points[i],q=points[j],dist=p.distanceToSquared(q)
  if(dist<1e-12)continue
  ray.origin.copy(p);ray.direction.subVectors(q,p).normalize()
  for(const [k,l,m] of b.faces){
   if(ray.intersectTriangle(points[k],points[l],points[m],false,hit)&&p.distanceToSquared(hit)<=dist)
    throw Error('Surface crossing at closure '+level+': '+[i,j,k,l,m].join(','))
  }
 }
}
// For disjoint triangles the closest points are vertex/face or interior
// edge/edge. Both cases matter: the thumb grazes the ring on two edges.
function closest(f,h,minA,minB,maxDistance=0){
 const witness={distance2:maxDistance*maxDistance}
 function vertices(a,b,reverse){
  for(const i of a.points){
   const q=points[i]
   for(const [k,l,m] of b.faces){
    tri.a=points[k];tri.b=points[l];tri.c=points[m]
    tri.closestPointToPoint(q,hit)
    const d2=q.distanceToSquared(hit)
    if(d2>=witness.distance2||!tri.getBarycoord(hit,bary))continue
    const x=tag.getY(i),y=bary.x*tag.getY(k)+bary.y*tag.getY(l)+bary.z*tag.getY(m)
    Object.assign(witness,{distance2:d2,at:reverse?[y,x]:[x,y],mode:'vertex-face'})
   }
  }
 }
 function edges(a,b){
  for(const [i,j] of a.edges){
   const lenD=d.subVectors(points[j],points[i]).lengthSq()
   for(const [k,l] of b.edges){
    const lenE=e.subVectors(points[l],points[k]).lengthSq()
    const dot=d.dot(e),det=lenD*lenE-dot*dot
    if(det<1e-12)continue
    r.subVectors(points[i],points[k])
    const ax=d.dot(r),bx=e.dot(r)
    const s=(dot*bx-lenE*ax)/det,t=(lenD*bx-dot*ax)/det
    if(s<=0||s>=1||t<=0||t>=1)continue
    const d2=r.addScaledVector(d,s).addScaledVector(e,-t).lengthSq()
    if(d2>=witness.distance2)continue
    const x=mix(tag.getY(i),tag.getY(j),s),y=mix(tag.getY(k),tag.getY(l),t)
    Object.assign(witness,{distance2:d2,at:[x,y],mode:'edge-edge'})
   }
  }
 }
 for(const a of buckets[f]){
  if(a.row<minA)continue
  for(const b of buckets[h]){
   if(b.row<minB||(f===h&&a.band+1>=b.band))continue
   const bound=gap2(a.box,b.box)
   if(bound===0){crossing(a,b);crossing(b,a)}
   if(bound>=witness.distance2)continue
   vertices(a,b,false);vertices(b,a,true);edges(a,b)
  }
 }
 if(witness.mode)return {mm:Math.sqrt(witness.distance2),type:witness.mode,
  a:witness.at[0],b:witness.at[1]}
}

// Adjacent strips share an edge. First -16 mm ring joins the webs,
// and the thumb base is embedded in the thenar pad up to the MCP.
// Test all the free portions, including the returned fingertips.
const count=240
const holds={}
for(let i=0;i<=count;i++){
 level=i/count
 sync(level)
 for(let f=1;f<=5;f++){
  closest(f,f,-16,-16)
  for(let j=f+1;j<=5;j++){
   const measure=(f===1&&j===2)||(f===3&&j===5)
   const v=closest(f,j,-10,j===5?0:-10,i===count&&measure?2:0)
   if(measure&&i===count)holds[names[f]+'-'+names[j]]=v
  }
  const v=closest(f,0,f===5?42:10,-32,i===count&&[3,4].includes(f)?2:0)
  if(v)holds[names[f]+'-heel']=v
 }
}
const dip=holds['index-middle'],opposed=holds['ring-thumb']
assert(dip.mm<.001&&Math.abs(dip.a-71)<3&&Math.abs(dip.b-71)<3)
assert(opposed.mm<.002&&opposed.b>=86)
assert(holds['ring-heel'].mm<.5&&holds['little-heel'].mm<.5)
assert(boneError<1e-8)
const saved=position.array.slice()
crossFingers(palm,.21,15.1)
crossFingers(palm,1,17.72)
assert.deepEqual(saved,position.array)
palm.flex(.47,2,.8)
const fresh=hand(new T.Scene(),'#ffdec9',-1)
fresh.flex(.47,2,.8)
assert.deepEqual(position.array,fresh.mesh.geometry.attributes.position.array)
assert.deepEqual(normal.array,fresh.mesh.geometry.attributes.normal.array)
console.log({poses:count+1,peakStep:step,boneError})
console.table(holds)

// Optional registration check. Follow the real camera and pose channels;
// only the signed screen coordinates of the joint centres are measured.
if(process.argv.includes('--camera')){
 const {character}=await import('../src/body.js')
 const {reveal}=await import('../src/reveal.js')
 const {point,v,sin,cos}=await import('../src/math.js')
 const actor=character(new T.Scene(),'gojo'),guide=actor.guides[0]
 const p=guide.palm,wrist=p.node
 const cam=new T.PerspectiveCamera(27,16/9,4,250000)
 const idle=()=>{},at=o=>point(o,0,0,0)
 let t
 const stage={crew:{},air:{},weather:{},mix:{},fx:{shards:{show:idle}},beam:idle,
  lens(p,d,az=0,alt=0,roll=0,shake=0,fov=27){
   const target=v(p).clone().add(vec((.47*sin(t*51)+.31*sin(t*27))*shake,
    (.51*cos(t*41+.23)+.31*cos(t*21))*shake,0))
   cam.position.copy(target).add(vec(d*sin(az)*cos(alt),d*sin(alt),d*cos(az)*cos(alt)))
   cam.lookAt(target);cam.rotateZ(roll+shake/d*.57*sin(36*t))
   cam.near=sat(d*.004,1.4,38);cam.fov=fov
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
  },
  actor(id,center,limbs,emotion,options){
   return actor.poseAt({hands:[4,4],lean:.006*sin(2.6*t),nod:.009*sin(2.37*t),
    ...options,time:t,center,limbs,emotion})
  }}
 function project(q){
  const a=q.clone().project(cam)
  return new T.Vector2((1+a.x)*960,(1-a.y)*540)
 }
 function trace(f){
  const end=p.tips[f].position.clone(),joints=[end.clone()]
  for(let k=2;k>=0;k--){
   end.copy(p.centers[f][k].clone().multiplyScalar(2).sub(end))
   joints.unshift(end.clone())
  }
  return joints.map(q=>project(p.mesh.localToWorld(q)))
 }
 function intersection(A,B){
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   const left=A[i+1].clone().sub(A[i]),right=B[j+1].clone().sub(B[j])
   const start=B[j].clone().sub(A[i]),den=left.cross(right)
   if(Math.abs(den)<1e-8)continue
   const a=start.cross(right)/den,b=start.cross(left)/den
   if(a>=0&&a<=1&&b>=0&&b<=1)return [0,42,71][i]+a*[42,29,24][i]
  }
  return null
 }
 let flex=0,peakTurn=0,previous,pose1001
 for(let frame=900;frame<1080;frame++){
  t=frame/60;reveal(t,stage);actor.simulate(t)
  const axis=point(wrist,0,1,0).sub(at(wrist))
  const bend=axis.angleTo(at(wrist).sub(at(guide.fore)))*180/Math.PI
  const q=wrist.getWorldQuaternion(new T.Quaternion())
  if(previous)peakTurn=Math.max(peakTurn,q.angleTo(previous)*180/Math.PI)
  flex=Math.max(flex,bend);previous=q
  if(frame===1001){
   const A=trace(0),B=trace(1),at=intersection(A,B)
   const px=A[3].distanceTo(B[3])
   pose1001={bend,crossingOf95:at,tipSeparationPx:px}
   assert(at!==null&&px>36,'seal is not legible in projection')
   assert.deepEqual(p.mesh.geometry.attributes.position.array,saved,'seal geometry replaced in shot')
  }
 }
 console.log({worstWristBend:flex,peakTurn,pose1001})
 assert(flex<73&&peakTurn<17)
}
