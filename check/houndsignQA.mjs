// CPU only. node check/houndsignQA.mjs [--pose | --dense]
// Pose both arms through the reach with their real artwork and shutter
// clock, and project only the nominated sign at 32.8 s. No renderer.
import assert from 'node:assert/strict'
import {T,vec,v,point,sat,mix,sin,cos} from '../src/math.js'
import {character} from '../src/body.js'
import {sequence} from '../src/sequence.js'
import {kata} from '../src/kata.js'
import {crossesCut} from '../src/shutter.js'

const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,16/9,4,250000)
const cast=new Map(),noop=()=>{},heroTime=1968/60
let time,boneError=0
const stage={crew:{plumes:noop,omens:{release:noop}},weather:{},air:{},mix:{},beam:noop,street:noop,
 lens(p,d,az=0,alt=0,roll=0,shake=0,fov=27){
  if(time!==heroTime)return
  const target=v(p).clone().add(vec((.47*sin(time*51)+.31*sin(time*27))*shake,
   (.51*cos(time*41+.23)+.31*cos(time*21))*shake,0))
  cam.position.copy(target).add(vec(d*sin(az)*cos(alt),d*sin(alt),d*cos(az)*cos(alt)))
  cam.lookAt(target);cam.rotateZ(roll+shake/d*.57*sin(36*time))
  cam.near=sat(d*.004,1.4,38);cam.fov=fov
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 },
 actor(id,center,pose,emotion,options){
  if(!cast.has(id))cast.set(id,character(scene,id))
  const phase=(id==='megumi'?2:3)*2.3
  return cast.get(id).poseAt({hands:[4,4],lean:.006*sin(2.6*time+phase),nod:.009*sin(2.37*time+phase),
   ...options,center,time,limbs:typeof pose==='string'?kata[pose]:pose,emotion})
 }}
// Check nonadjacent surfaces of the same hand, including the inner
// knuckles. The base of the thumb is sewn into the thenar pad and the
// first row joins each web, so exclude these attachments from pair tests.
function handAudit(palm){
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
 function sync(){
  for(let i=0;i<points.length;i++){
   const a=points[i],x=position.getX(i),y=position.getY(i),z=position.getZ(i)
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
 function crossing(a,b){
  for(const [i,j] of a.edges){
   const p=points[i],q=points[j],dist=p.distanceToSquared(q)
   if(dist<1e-12)continue
   ray.origin.copy(p);ray.direction.subVectors(q,p).normalize()
   for(const [k,l,m] of b.faces){
    if(ray.intersectTriangle(points[k],points[l],points[m],false,hit)&&p.distanceToSquared(hit)<=dist)
     throw Error('Surface crossing at time '+time+': '+[i,j,k,l,m].join(','))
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

 return locked=>{
  sync()
  for(let i=1;i<=5;i++){
   closest(i,i,-16,-16)
   for(let j=i+1;j<=5;j++){
    const seat=locked&&i===2&&j===5
    const gap=closest(i,j,-10,j===5?0:-10,seat?2:0)
    if(seat){
     assert(gap&&gap.a>88&&gap.b>88,'thumb misses middle fingertip')
     peak('thumb / middle mm',gap.mm*palm.node.scale.x)
    }
   }
   closest(i,0,i===5?42:10,-32)
  }
 }
}

const metrics={},minima={},prior=[]
const measure=(table,key,value,order)=>{
 assert(Number.isFinite(value),key+' at '+time)
 if(!(key in table)||order*value>order*table[key].value)table[key]={value,time}
}
const peak=(key,value)=>measure(metrics,key,value,1)
const least=(key,value)=>measure(minima,key,value,-1)
const at=o=>point(o,0,0,0),deg=180/Math.PI
const sample=vec()
let exposures=0,handSamples=0,lockedSamples=0,screen,audits
function inspect(t,main){
 time=t
 sequence(time,stage)
 const actor=cast.get('megumi')
 actor.simulate(time)
 actor.body.updateWorldMatrix(true,true)
 const state=actor.sign
 assert.equal(state.t,time)
 if(state.locked)lockedSamples++
 audits??=actor.guides.map(g=>handAudit(g.palm))
 exposures++
 for(const [i,g] of actor.guides.entries()){
  const s=i?1:-1
  audits[i](state.locked)
  const elbow=at(g.fore),wrist=at(g.palm.node),root=at(g.arm)
  const upper=elbow.clone().sub(root),fore=wrist.clone().sub(elbow)
  const axis=point(g.palm.node,0,1,0).sub(wrist)
  const q=g.palm.node.getWorldQuaternion(new T.Quaternion())
  const ear=at(g.palm.tips[0])
  peak('placement error mm',Math.max(wrist.distanceTo(state.wrists[i]),ear.distanceTo(state.ears[i])))
  peak('link length error mm',Math.max(Math.abs(upper.length()-303),Math.abs(fore.length()-284)))
  peak('wrist bend deg',axis.angleTo(fore)*deg)
  peak('elbow bend deg',upper.angleTo(fore)*deg)
  // Linear half-space test: if every indexed vertex is on its own side,
  // the entire hand mesh is on that side, including the triangle interiors.
  const hand=g.palm.mesh,positions=hand.geometry.attributes.position
  let separation=Infinity
  for(let j=0;j<positions.count;j++){
   sample.fromBufferAttribute(positions,j).applyMatrix4(hand.matrixWorld)
   separation=Math.min(separation,s*sample.sub(state.origin).dot(state.normal))
   handSamples++
  }
  least('skin half-space mm',separation)
  // Check deformed sleeves too. prepare uses the hinge and gravity field
  // applied in the vertex shader, not the static pre-bend pattern.
  for(const cut of [g.sleeves.cap,g.sleeves.cuff]){
   const {points}=cut.prepare()
   let clearance=Infinity
   for(const p of points)clearance=Math.min(clearance,s*sample.subVectors(p,state.origin).dot(state.normal))
   least('sleeve half-space mm',clearance)
   cut.reset()
  }
  if(main){
   const old=prior[i],dp=old?wrist.clone().sub(old.wrist):null
   if(old){
    peak('wrist turn deg/tick',q.angleTo(old.q)*deg)
    peak('ear mm/tick',ear.distanceTo(old.ear))
    peak('wrist mm/tick',dp.length())
    peak('elbow mm/tick',elbow.distanceTo(old.elbow))
    if(old.dp)peak('wrist mm/tick²',dp.distanceTo(old.dp))
   }
   prior[i]={ear,wrist,elbow,q,dp}
  }
 }
 if(state.locked){
  const [left,right]=actor.guides.map(g=>g.palm)
  for(const [i,c] of state.contacts.entries()){
   const x=left.node.localToWorld(left.pad(i+1,74,23))
   const y=right.node.localToWorld(right.pad(i+1,74,23))
   peak(c.digit+' opposing mm',x.distanceTo(y))
   peak('witness drift mm',Math.max(c.left.distanceTo(x),c.right.distanceTo(y)))
  }
  const top=state.contacts[0].mid
  for(const ear of state.ears)least('ear rise above arch mm',ear.y-top.y)
  least('ear spacing mm',state.ears[0].distanceTo(state.ears[1]))
 }
 if(time===heroTime){
  const px=w=>{
   const p=w.clone().project(cam)
   assert(Math.abs(p.x)<1&&Math.abs(p.y)<1&&p.z>-1&&p.z<1,'out-of-shot landmark')
   return new T.Vector2((1+p.x)*960,(1-p.y)*540)
  }
  const [a,b]=state.ears.map(px),bridge=px(state.contacts[0].mid)
  screen={left:a.toArray(),right:b.toArray(),bridge:bridge.toArray(),
   width:a.distanceTo(b),height:bridge.y-Math.max(a.y,b.y)}
  assert(screen.width>225&&screen.height>95)
 }
}
const single=process.argv.includes('--pose')
const dense=process.argv.includes('--dense')
if(single)inspect(heroTime,true)
else inspect(31.561,false)
for(let i=1894;!single&&i<1980;i++){
 inspect(i/60,true)
 if(!crossesCut(i/60,(i+.168)/60))inspect((i+.168)/60,false)
 if(dense)for(const k of [.25,.5,.75])inspect((i+k)/60,false)
}
console.log({exposures,lockedSamples,handSamples,boneError,screen})
console.table(minima);console.table(metrics)
assert(screen&&lockedSamples>=(single?1:58)&&boneError<1e-8)
assert(minima['skin half-space mm'].value>0)
assert(minima['sleeve half-space mm'].value>12)
assert(minima['ear rise above arch mm'].value>75)
for(const [name,limit] of Object.entries({
 'placement error mm':1e-6,'link length error mm':1e-6,'witness drift mm':1e-6,
 'middle opposing mm':.001,'ring opposing mm':.001,'little opposing mm':.001,
 'thumb / middle mm':.001,'wrist turn deg/tick':10,'wrist bend deg':63,
 'ear mm/tick':39,'wrist mm/tick':23,'elbow mm/tick':18,'wrist mm/tick²':2.5
})){
 if(single&&name.includes('/tick'))continue
 assert(metrics[name].value<limit,name+' at '+metrics[name].time)
}

