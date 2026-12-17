// A geometry check at shutter open only; no renderer or graphics context.
import assert from 'node:assert/strict'
import {T,vec} from '../src/math.js'
import {create} from '../src/world/road.js'
import {hill} from '../src/hill.js'
import {evaluate} from './stage.mjs'

const frame=723,t=frame/60,{cam,loc}=evaluate(t)
const road=new T.Group(),update=create(road,cam)
update(t)
for(const m of road.children){
  assert.equal(m.material.uniforms.time.value,t)
  for(const a of Object.values(m.geometry.attributes))assert(a.array.every(Number.isFinite))
  if(m.isInstancedMesh)assert(m.instanceMatrix.array.every(Number.isFinite))
}
const all=new T.Scene(),walk=hill(all)
walk.update(t,'road')
const endpoints=[]
walk.root.traverseVisible(o=>{
  if(o.geometry?.type!=='CylinderGeometry')return
  const matrix=new T.Matrix4()
  for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,matrix)
    endpoints.push(vec(0,.5,0).applyMatrix4(matrix))
  }
})
const leaf=road.children.find(m=>m.geometry.attributes.foot).geometry
const {foot,tip}=leaf.attributes
const numbers=[]
const mounts=[[-8251,470,-11053],[-5949,-55,-9535],[-1854,926,-32500]]
for(const q of mounts){
 const root=vec(...q)
 let index=-1
 for(let j=0;j<leaf.instanceCount;j++){
   if(vec().fromBufferAttribute(foot,j).distanceTo(root)<.01&&foot.getW(j)===0){index=j;break}
 }
 assert(index>=0,'Missing anchored shoot')
 numbers.push(index)
 assert(Math.min(...endpoints.map(p=>p.distanceTo(root)))<1,'Loose branch base')
}
let nearest=Infinity
const bounds=[[Infinity,Infinity,-Infinity,-Infinity],[Infinity,Infinity,-Infinity,-Infinity]]
for(let j=numbers[0];j<leaf.instanceCount;j++){
 const q=vec().fromBufferAttribute(tip,j)
 nearest=Math.min(nearest,q.distanceTo(cam.position))
 const box=bounds[j>=numbers[2]?1:0]
 const [x,y]=loc(q)
 box[0]=Math.min(box[0],x);box[1]=Math.min(box[1],y)
 box[2]=Math.max(box[2],x);box[3]=Math.max(box[3],y)
 assert(q.x< -3000||q.z< -30000)
}
assert(nearest>8000)
const boxes=road.children.find(m=>m.geometry.type==='BoxGeometry')
const matrix=new T.Matrix4()
let annexLeft=Infinity,hood=0
for(let i=0;i<boxes.count;i++){
 boxes.getMatrixAt(i,matrix)
 const p=vec().setFromMatrixPosition(matrix)
 if(p.x===-15540&&p.y>2220){
   assert(p.z< -25000)
   hood++
 }
 if(boxes.geometry.attributes.coat.getW(i)!==3)continue
 for(const x of [-.5,.5])for(const z of [-.5,.5])for(const y of [-.5,.5]){
   const world=vec(x,y,z).applyMatrix4(matrix)
   assert(world.z< -34900)
   const [u,v]=loc(world)
   if(v<1080)annexLeft=Math.min(annexLeft,u)
 }
}
assert(annexLeft>1550&&annexLeft<1890)
assert.equal(hood,4)
const surface=road.children.find(m=>m.geometry.attributes.mark).geometry
const {mark,position}=surface.attributes
let wash=0
for(let j=0;j<mark.count;j++)if(mark.getZ(j)===5){
 assert(position.getZ(j)<=-6300&&position.getZ(j)>=-25900)
 assert.equal(position.getY(j),-851)
 wash++
}
assert.equal(wash,4)
console.log({frame,nearestShootMm:Math.round(nearest),tipBounds:bounds,annexLeft,hood,wearCorners:wash})
