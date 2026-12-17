// One-frame geometry and material audit. No renderer, image or GL context.
import assert from 'node:assert/strict'
import {T,vec} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {create} from '../src/world/snow.js'
import {snowRubble} from '../src/world/snowRubble.js'

const time=4078/60
const {cam,cast,loc,air}=evaluate(time)
const scene=new T.Scene(),root=new T.Group()
scene.add(root)
const update=create(root,cam)
const sample={cam,cast,actors:[],air,mirrorMap:null}
update(time,sample)
const repairs=root.getObjectByName('Rain • failed retaining wall')
assert(repairs?.visible)
assert.equal(repairs.position.y,-855)
scene.updateMatrixWorld(true)
const [mass,bed]=repairs.children
const {position:P,outward:N,coat:C}=mass.geometry.attributes
assert.equal(P.count,N.count)
assert.equal(P.count,C.count)
for(const a of [P,N,C,...Object.values(bed.geometry.attributes)])assert(a.array.every(Number.isFinite))
const counts={slab:0,chip:0,steel:0}
const parts=mass.userData.fragments
const v=i=>vec().fromBufferAttribute(P,i)
const a=vec(),b=vec(),c=vec()
let smallest=Infinity,minimumRange=Infinity,lowest=0,overHair=0
const inspect=(mesh,q)=>{
  const p=q.clone().applyMatrix4(mesh.matrixWorld)
  const [x,y]=loc(p)
  minimumRange=Math.min(minimumRange,Math.hypot(p.x,p.z))
  if(x>=0&&x<1920)lowest=Math.max(lowest,y)
  // Only opaque contours can create a tangent. Contact apron corners
  // have zero shader opacity; still test the full apron for lane limits.
  if(mesh===mass&&x>922&&x<1144)overHair=Math.max(overHair,y)
}
for(const part of parts){
  counts[part.type]++
  let min=Infinity,max=-Infinity
  for(let i=part.first;i<part.end;i++){
    inspect(mass,v(i))
    min=Math.min(min,P.getY(i))
    max=Math.max(max,P.getY(i))
    assert(Math.abs(vec().fromBufferAttribute(N,i).length()-1)<1e-5)
    if(i%3===0){
      a.fromBufferAttribute(P,i)
      b.fromBufferAttribute(P,i+1).sub(a)
      c.fromBufferAttribute(P,i+2).sub(a)
      smallest=Math.min(smallest,b.cross(c).length()*.5)
    }
  }
  if(part.type!=='steel')assert(min<0&&max>0,'not seated: '+part.first)
}
for(let i=0;i<bed.geometry.attributes.position.count;i++)
  inspect(bed,vec().fromBufferAttribute(bed.geometry.attributes.position,i))
assert(smallest>.01&&minimumRange>8100)
assert(lowest<321,'rubble intrudes into the open floor')
assert(overHair<153,'hot tangent at top of hair')
// Verify reinforcement roots are physically inside closed concrete.
// Count crossings per individual slab; neighbouring slabs can overlap.
const res=vec(),direction=vec(.421,.881,-.267).normalize()
const inside=(point,part)=>{
  const ray=new T.Ray(point,direction)
  let hits=0
  for(let i=part.first;i<part.end;i+=3){
    if(ray.intersectTriangle(v(i),v(i+1),v(i+2),false,res))hits++
  }
  return hits%2===1
}
for(const part of parts.filter(p=>p.type==='steel')){
  const start=vec()
  for(let j=0;j<6;j++)start.add(v(part.first+6*j))
  start.multiplyScalar(1/6)
  assert(parts.some(p=>p.type==='slab'&&inside(start,p)),'unsupported rod at '+start.toArray())
}
// Seeking to this cut must not change the pattern or spawn another copy.
update(99,{...sample,air:{mode:0}})
assert(!repairs.visible)
update(time,sample)
assert.equal(root.children.filter(x=>x.name===repairs.name).length,1)
assert(repairs.visible)
const again=snowRubble()
assert.deepEqual(P.array,again.children[0].geometry.attributes.position.array)
console.log({frame:4078,counts,triangles:P.count/3,minimumRange,lowest,overHair,smallest})
