// CPU only: node check/pleatQA.mjs [--dense | --probe=9.3]
import {T,vec,sat,ease} from '../src/math.js'
import {character} from '../src/body.js'
import {joinHands} from '../src/assist.js'
import {sequence} from '../src/sequence.js'
import {kata} from '../src/kata.js'
import assert from 'node:assert/strict'
const scene=new T.Scene()
const table=Object.fromEntries(['yuji','nobara','megumi'].map(id=>[id,character(scene,id)]))
const {nobara:n}=table
let t
const d={street(){},lens(){},mix:{},air:{},crew:{reach(...args){joinHands(...args)}},actor(id,center,pose,emotion,options){
 return table[id].poseAt({hands:[4,4],...options,center,limbs:typeof pose==='string'?kata[pose]:pose,emotion,time:t})
}}
for (const id of ['sukuna','gojo','nanami'])table[id]=character(scene,id)
const noop=()=>{}
Object.assign(d,{weather:{},fx:{energy:{show:noop},twin:{show:noop},shards:{show:noop}},beam:noop,contact:noop,flash:{show:noop},cam:new T.PerspectiveCamera(28,16/9,4,250000)})
Object.assign(d.crew,{gag:{update:noop},plumes:noop,omens:{omen:noop,release:noop}})
const mesh=n.pelvis.getObjectByName("Indigo • pressed overskirt"),{position:p,normal:nrm}=mesh.geometry.attributes
const N=252,M=40
const sample=(tt)=>{ t=tt;sequence(t,d);n.simulate(t); n.body.updateWorldMatrix(true,true) }
// Binary search by angular strip, then ray-cast the actual triangles.
function build(skirt){
 const attr=skirt.geometry.attributes.position
 const v=Array.from({length:attr.count},(_,i)=>vec().fromBufferAttribute(attr,i))
 const radial=new Float64Array(v.length)
 for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
  const n=j*(N+1)+i
  radial[n]=Math.atan2(v[n].x,v[n].z)+(i<N/4&&v[n].x>0?-2*Math.PI:i>=3*N/4&&v[n].x<0?2*Math.PI:0)
 }
 const tmp=vec()
 function cross(zero,ang,s,c,out){
  let a=zero,b=zero+N
  while(b>a+1){const m=(a+b)>>1;if(radial[m]>ang)b=m;else a=m}
  const p=v[a],q=v[b],X=p.x*c-p.z*s,Y=q.x*c-q.z*s
  out.copy(p).lerp(q,sat(X/(X-Y)))
  return a-zero
 }
 const upper=vec(),lower=vec(),ray=new T.Ray()
 return p=>{
  if(p.y>54.01||p.y< -414)return NaN
  const r=Math.hypot(p.x,p.z),theta=Math.atan2(p.x,p.z),s=p.x/r,c=p.z/r
  let a=0,b=M
  while(b>a+1){
   const m=(a+b)>>1
   cross(m*(N+1),theta,s,c,tmp)
   if(tmp.y>p.y)a=m;else b=m
  }
  const ca=cross(a*(N+1),theta,s,c,upper),cb=cross(b*(N+1),theta,s,c,lower)
  if(upper.y<p.y||lower.y>p.y)return NaN
  ray.origin.set(0,p.y,0);ray.direction.set(s,0,c)
  for(let i=Math.min(ca,cb);i<=Math.max(ca,cb);i++){
   const l=a*(N+1)+i,h=l+N+1
   if(ray.intersectTriangle(v[l],v[h],v[l+1],false,tmp)||
      ray.intersectTriangle(v[h],v[h+1],v[l+1],false,tmp))return r-tmp.dot(ray.direction)
  }
  return NaN
 }
}
const chest=n.chest
const coats=[]
chest.traverse(o=>{if(o.material?.uniforms?.legSwing&&o.material.vertexShader.includes('float pressLeg='))coats.push(o)})
const tails=n.clothSim.pieces.filter(q=>q.shape.parent===chest&&q.nodes[0].local.y>0&&q.nodes[0].local.y<150).map(q=>q.shape)
const bell=x=>Math.exp(-x*x)
const mix=(x,y,k)=>x+(y-x)*k
function probeCoat(gap){
 for(const [i,ob] of [...coats,...tails].entries()){
  const m=n.pelvis.matrixWorld.clone().invert().multiply(ob.matrixWorld)
  if(!ob.visible)continue
  const pos=ob.geometry.attributes.position
  const {hipFrame,legSwing,coatDrag,lift,socketA,socketB}=ob.material.uniforms
  let high=-Infinity
  for(let j=ob.geometry.index.array[ob.geometry.drawRange.start];j<pos.count;j++){
   const p=vec().fromBufferAttribute(pos,j)
   if(p.y>97)continue
   if(hipFrame){
    const x=p.x,y=p.y,z=p.z,ax=Math.abs(x)
    const up=x<0?lift.value.x:lift.value.y,front=x<0?lift.value.z:lift.value.w
    const pocket=ease(57,204,ax)*bell((y-397)/129)
    const load=(up*.78+Math.abs(front)*.6)*pocket
    const line=y-336-.714*(ax-114)-32*up+22*front*Math.sign(x)
    p.y+=pocket*(21*up-8*Math.abs(front))
    p.z+=pocket*12*front+load*(5.9*bell((line-14)/14)-8*bell(line/11))*Math.sign(z)
    p.x+=Math.sign(x)*load*(3*bell((line-14)/14)-5*bell(line/11))
    p.addScaledVector((x<0?socketA:socketB).value,ease(93,219,ax)*bell((y-483)/93))
    const dr=ease(91,-106,y)*ease(101,-68,z),u=ease(-35,35,x),cd=coatDrag.value
    p.x+=dr*mix(cd.x,cd.z,u);p.z+=dr*mix(cd.y,cd.w,u)
    p.lerp(p.clone().applyMatrix3(hipFrame.value),.86*ease(193,-58,y))
    const travel=mix(legSwing.value.x,legSwing.value.y,ease(-17,17,p.x))
    const press=ease(50,-112,y)*ease(-51,66,p.z)
    p.z+=press*(13+bell((Math.abs(p.x)-98)/92)*(29+92*travel))
    p.x+=press*Math.sign(x)*ease(131,192,ax)*(6+14*travel)
    p.y+=press*travel*31
   }
   p.applyMatrix4(m)
   const d=gap(p)
   if(d>high)high=d
  }
  record(i?'placket':'jacket',-high)
 }
}

// Mirror the knee compression in the trouser shader rather than treating
// a straight capsule as the drawn leg.
function wrinkle(o,j,q,upper){
 const {x,y,z,w}=o.material.uniforms.hinge.value
 const a=(o.geometry.attributes.uv.getX(j)-.5)*2*Math.PI,s=Math.sin(a),c=Math.cos(a)
 const dist=upper?300-q.y:q.y
 const push=z*ease(-.4,.87,s*x+c*y),sweep=(-s*y+c*x)*w
 const fold=Math.sin(2*a+.43*w)
 const d1=dist-40-21*sweep-12*fold,d2=dist-74+32*sweep-7*fold
 const r1=bell(d1/11)-.83*bell((d1+13)/8)
 const r2=bell(d2/13)-.72*bell((d2+15)/9)
 const radius=(7.2*r1+6.8*r2)*(.28+.84*push)-8.4*push*bell((dist-17)/41)
 q.x+=s*radius;q.z+=c*radius
}
const worst={},before=p.array.slice(),travel={}
const record=(key,value)=>{
 if(!Number.isFinite(value))throw Error(key+' at '+t)
 if(!worst[key]||value<worst[key].value)worst[key]={value,t}
}
const single=process.argv.find(a=>a.startsWith('--probe='))
const stride=single||process.argv.includes('--dense')?1:3
let probes=0,frames=0,last
function inspect(tt,first){
 sample(tt)
 frames++
 assert(mesh.visible&&!mesh.material.transparent&&mesh.material.depthWrite)
 assert.equal(coats.length,2)
 assert(tails.every(v=>!v.visible))
 const gap=build(mesh)
 probeCoat(gap)
 let step=0
 const q=vec(),prev=vec()
 for(let i=0;i<p.count;i++){
  q.fromBufferAttribute(p,i)
  assert(Number.isFinite(q.lengthSq())&&Number.isFinite(nrm.getX(i)))
  if(i<(N+1)*M)record('outward radial normal',q.x*nrm.getX(i)+q.z*nrm.getZ(i))
  if(i%(N+1)===N)assert(q.equals(prev.fromBufferAttribute(p,i-N)))
  if(!first)step=Math.max(step,q.distanceTo(prev.fromArray(before,3*i)))
 }
 const phase=t<12?'walk':t<15?'reaction':t<24?'sunset':t<39?'sign':t<106.5?'lift':'group'
 if(!first){
  const perTick=step/((tt-last)*60)
  if(!travel[phase]||perTick>travel[phase].perTick)travel[phase]={perTick,tt}
 }
 last=tt
 before.set(p.array)
 for(const [id,g] of n.guides.entries()){
  const checks={thigh:g.leg.children[0],calf:g.shin.children[0]}
  if(tt<12)checks.hand=g.palm.mesh
  for(const [key,object] of Object.entries(checks)){
   const m=n.pelvis.matrixWorld.clone().invert().multiply(object.matrixWorld)
   const pos=object.geometry.attributes.position
   for(let j=0;j<pos.count;j+=stride){
    q.fromBufferAttribute(pos,j)
    if(key!=='hand')wrinkle(object,j,q,key==='thigh')
    const d=gap(q.applyMatrix4(m))
    if(Number.isFinite(d)){record(key+id,d*(key==='hand'?1:-1));probes++}
   }
  }
 }
}
if(single)inspect(Number(single.split('=')[1]),true)
else{
 for(const [start,end] of [[9,12],[12,15],[21,24],[37.75,38.633],[102,106.5],[106.5,109.5]]){
  // Include both ends of static cuts, sample changes in between.
  const skip=start===9||stride===1?1:start===12||start===21?20:3
  for(let f=0;start+f/60<end;f+=skip)inspect(start+f/60,f===0)
 }
 sample(9.3)
 const ref=p.array.slice()
 sample(104.54)
 sample(9.3)
 assert.deepEqual(p.array,ref,'same walk pose after reverse seek')
 for(const time of [8.99,15,20.99,24,37.749,38.633,101.99,109.5]){
  n.poseAt({time,limbs:kata.rest});n.simulate(time)
  assert(!mesh.visible)
  assert(coats.every(c=>c.geometry.drawRange.start===0))
  assert(tails.every(o=>o.visible))
 }
}
console.log({frames,probes})
if(!single)console.table(travel)
console.table(worst)
for(const [k,o] of Object.entries(worst))assert(o.value>0,k+' clipping at '+o.t)

