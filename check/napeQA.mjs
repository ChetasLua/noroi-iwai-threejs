// Only frame 6286. An unposed, immutable construction copy supplies the bind
// mesh. No other timestamp, image, GL context, renderer, or output media.
import assert from 'node:assert/strict'
import {T,vec} from '../src/math.js'
import {face} from '../src/face.js'
import {clipHeight} from '../src/roles/megumiNape.js'
import {evaluate} from './stage.mjs'

const t=6286/60
const baseline=face(new T.Group(),'megumi')
const {cast,cam}=evaluate(t)
const a=cast.find(o=>o.id==='megumi')
a.simulate(t)
const hair=a.hair,geometry=hair.geometry
const {tag,bone,position,normal,uv}=geometry.attributes
const rest=baseline.hair.geometry.attributes
const data=hair.material.uniforms.palette.value.image.data
const basis=p=>p.root.children.find(o=>o.material?.defines?.SKIN)
const skull=basis(a)
const ears=a.root.children.filter(o=>o.name.startsWith('Pinna'))
assert.deepEqual(tag.array,rest.tag.array)
assert.deepEqual(bone.array,rest.bone.array)
assert.deepEqual(geometry.index.array,baseline.hair.geometry.index.array)
assert.deepEqual(skull.geometry.attributes.position.array,basis(baseline).geometry.attributes.position.array)
assert.equal(ears.length,2)
for(const ear of ears){
 const ear0=baseline.root.children.find(o=>o.name===ear.name)
 assert.deepEqual(ear.geometry.attributes.position.array,ear0.geometry.attributes.position.array)
 assert(ear.material.fragmentShader.includes('float bowlN='))
}
assert.equal(data.length,3600)
assert.equal(hair.userData.witness()[0],357)
assert(a.pose.gaze.value.distanceTo(new T.Vector2(-3.6580096499970294,-.2783243343735342))<1e-6)
const changed=new Set()
let nCap=0,nEnds=0,peak=0
const pos=vec(),bind=vec(),q=new T.Quaternion(),off=vec()
const posed=geometry.clone(),p=posed.attributes.position
function transform(x,k){
 return x.applyQuaternion(q.fromArray(data,8*k)).add(off.fromArray(data,8*k+4))
}
for(let i=0;i<position.count;i++){
 pos.fromBufferAttribute(position,i)
 bind.fromBufferAttribute(rest.position,i)
 const d=pos.distanceTo(bind),j=bone.getX(i)
 assert(Number.isFinite(d)&&Number.isFinite(off.fromBufferAttribute(normal,i).lengthSq()))
 if(d>.00001){
  if(!j){
   nCap++
   assert(bind.z<8&&bind.y<50&&tag.getW(i)<-1.5,'invalid cap region')
  }else{
   nEnds++
   changed.add(tag.getZ(i))
   assert(tag.getY(i)>.408&&tag.getW(i)!==.25&&tag.getW(i)!==1)
   peak=Math.max(peak,d)
  }
 }
 const k=Math.floor(j)
 const x=transform(pos.clone(),k).lerp(transform(pos,k+1),j-k)
 p.setXYZ(i,x.x,x.y,x.z)
}
assert.equal(changed.size,18)
assert(peak<15&&nCap>60&&nEnds>400)
const stride=Math.round(1/uv.getX(1))+1
for(let i=0;bone.getX(i)===0;i+=stride){
 assert(pos.fromBufferAttribute(position,i).distanceTo(bind.fromBufferAttribute(position,i+stride-1))<.0001)
 if(bone.getX(i+stride)!==0)break
 for(let j=i;j<i+stride;j++)assert(position.getY(j+stride)>position.getY(j),'folded cap row')
}
// Cast against the deformed locks, pinna and skull. The narrow region
// between scalp and bare skin carries shader stubble, not a solid sheet.
const mesh=new T.Mesh(posed,hair.material)
mesh.matrixAutoUpdate=false
mesh.matrixWorld.copy(hair.matrixWorld)
const ray=new T.Raycaster()
const points=[[556,255,'cap'],[543,278,'cap'],[529,278,'cap'],[572,267,'crop'],
 [595,267,'pinna'],[605,255,'pinna'],[605,278,'pinna'],[605,288,'pinna'],
 [584,298,'skin'],[615,298,'skin'],[635,288,'skin']]
function probe([x,y,want]){
 ray.setFromCamera(new T.Vector2(x/960-1,1-y/540),cam)
 const h=ray.intersectObjects([mesh,skull,...ears],false)[0]
 const local=hair.worldToLocal(h.point.clone()),margin=local.y-clipHeight(local.z)
 let got=h.object===mesh?(tag.getW(h.face.a)<-1.5?'cap':'lock'):
  h.object===skull?(local.z< -16&&margin>9?'crop':'skin'):'pinna'
 assert.equal(got,want,'site '+x+','+y)
 return [x,y,got]
}
console.log({frame:6286,capVertexCount:nCap,adjustedEndVertices:nEnds,guideGroups:changed.size,
 maxBindEndShift:peak,witness:hair.userData.witness(),gaze:a.pose.gaze.value.toArray(),sites:points.map(probe)})
