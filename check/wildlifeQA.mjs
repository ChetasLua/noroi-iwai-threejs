// Pure scene-graph and geometry checks. No canvas, GL context, renderer,
// external assets or image output. Includes the hidden part of the landing.
import assert from 'node:assert/strict'
import {T,point,vec} from '../src/math.js'
import {sun} from '../src/surface.js'
import {wolf} from '../src/wolf.js'
import {pursuit,travel} from '../src/pursuit.js'
import {feet,contactAt,cut,hit,landing,launch,lead,toeCenter,toeHeight,unit} from '../src/gait.js'

const scene=new T.Scene(),dog=wolf(scene),noop=()=>{}
const stage={crew:{dog},actor:noop,lens:noop,street:noop,beam:noop,contact:noop,mix:{},air:{}}
function pose(t){
 sun.clock.value=t
 pursuit(t,stage)
 dog.root.updateWorldMatrix(true,true)
 return dog.landmarks()
}
pose(33)
const objects=[],rotors=[],shapes=[],instances=[]
const stats={meshes:0,vertices:0,triangles:0,checkedScalars:0}
dog.root.traverse(o=>{
 objects.push(o)
 if(o.isGroup)rotors.push(o)
 if(o.isInstancedMesh){instances.push(o);return}
 if(!o.isMesh)return
 shapes.push(o)
 const g=o.geometry,count=g.attributes.position.count
 stats.meshes++;stats.vertices+=count
 stats.triangles+=(g.index?.count??count)/3
 for(const [k,attribute] of Object.entries(g.attributes)){
   assert.equal(attribute.count,count,k+' count')
   const {array:a}=attribute
   assert(a.every(Number.isFinite),k+' contains nonfinite data')
   stats.checkedScalars+=a.length
   if(['normal','restN','comb'].includes(k)){
     for(let j=0;j<a.length;j+=3)
       assert(a[j]**2+a[j+1]**2+a[j+2]**2>1e-11,'zero direction in '+k)
   }
 }
 if(g.index)assert(g.index.array.every(i=>i<count),'vertex index out of range')
 if(!g.boundingSphere)g.computeBoundingSphere()
 assert(Number.isFinite(g.boundingSphere.radius))
})

// Inspect actual soles, claws and leg vertices close to the road, not
// just the four IK endpoints. GPU-only hair is checked separately as
// bind positions, normals and comb directions, not displaced geometry.
const bound=new T.Sphere()
function roadClearance(){
 let minimum=Infinity
 for(const o of shapes){
   const g=o.geometry
   if(g.attributes.comb||o.material.defines?.CARTILAGE)continue
   bound.copy(g.boundingSphere).applyMatrix4(o.matrixWorld)
   if(bound.center.y-bound.radius>-810)continue
   const a=g.attributes.position.array,m=o.matrixWorld.elements
   for(let i=0;i<a.length;i+=3)
     minimum=Math.min(minimum,m[1]*a[i]+m[5]*a[i+1]+m[9]*a[i+2]+m[13]+855)
 }
 return minimum
}
const hz=240,road=-855,history=new Map(),turn=rotors.map(()=>new T.Quaternion())
const anchors=[null,null,null,null],episodes=[0,0,0,0]
let lock=0,slip=0,depth=0,gap=0,lengthError=0,angle=0,angle60=0,apex=-Infinity,airborne=0
const maxSpeed={},maxAccel={}
function probe(id,p){
 assert(p.toArray().every(Number.isFinite),id+' invalid coordinate')
 const key=id.replace(/[0-9]/g,''),prev=history.get(id)
 const velocity=prev?p.clone().sub(prev.p).multiplyScalar(hz*.001):null
 if(velocity)maxSpeed[key]=Math.max(maxSpeed[key]??0,velocity.length())
 if(prev?.velocity)maxAccel[key]=Math.max(maxAccel[key]??0,velocity.distanceTo(prev.velocity)*hz)
 history.set(id,{p,velocity})
}
const last60=turn.map(q=>q.clone())
for(let n=0;n<=6*hz;n++){
 const t=33+n/hz,m=pose(t)
 for(const o of objects)assert(o.matrixWorld.elements.every(Number.isFinite),'bad transform at '+t)
 for(const o of instances){
   assert(o.count<=o.instanceMatrix.count)
   assert(o.instanceMatrix.array.subarray(0,16*o.count).every(Number.isFinite))
   if(o.instanceColor)assert(o.instanceColor.array.subarray(0,3*o.count).every(Number.isFinite))
 }
 for(const [i,o] of rotors.entries()){
   if(n)angle=Math.max(angle,turn[i].angleTo(o.quaternion)*180/Math.PI)
   turn[i].copy(o.quaternion)
   if(!(n%4)){
     if(n)angle60=Math.max(angle60,last60[i].angleTo(o.quaternion)*180/Math.PI)
     last60[i].copy(o.quaternion)
   }
 }
 for(const id of ['body','withers','rump','head','nose','jaw'])probe(id,m[id])
 m.eyes.forEach((p,i)=>probe('eye'+i,p))
 if(!m.stance.some(Boolean))airborne++
 if(n%2===0)depth=Math.max(depth,-roadClearance())
 for(const [i,leg] of dog.torso.legs.entries()){
   const p=m.paws[i]
   probe('paw'+i,p)
   if(t>=hit-.028&&t<hit+.028)apex=Math.max(apex,p.y-road)
   if(m.stance[i]){
     if(!anchors[i]){anchors[i]=p;episodes[i]++}
     lock++
     slip=Math.max(slip,p.distanceTo(anchors[i]))
     gap=Math.max(gap,Math.abs(p.y-road))
   }else anchors[i]=null
   const chain=[leg.thigh,leg.calf,leg.wrist,leg.foot].map(o=>point(o,0,0,0))
   for(let j=0;j<3;j++){
     probe('joint'+i+j,chain[j])
     lengthError=Math.max(lengthError,Math.abs(chain[j].distanceTo(chain[j+1])-unit*leg.lengths[j]))
   }
 }
}
assert(episodes.every(n=>n>=5)&&lock>1800&&airborne>150,'lack of support or suspension')
assert(slip<.0001&&gap<.0001&&depth<.001,'sliding, floating or sunken contact')
assert(lengthError<.0001&&apex>950&&angle<4.3&&angle60<15,'bone stretch or snap')
assert(maxSpeed.head<5&&maxSpeed.paw<9&&maxAccel.paw<175&&maxAccel.nose<80,'abrupt trajectory')

// Compare the exact road-space ripple origins with the corresponding
// physical heel pads. These instanced marks remain fixed as the dog moves.
const rings=instances.find(o=>o.geometry.type==='RingGeometry')
assert(rings)
const matrix=new T.Matrix4(),seams=[lead,cut,hit,launch,landing,landing+.16]
let splashes=0,waterGap=0
for(const [i,spec] of feet.entries()){
 const landings=[1,2,3,4].map(n=>contactAt(spec,n)).filter(t=>t<launch)
 if(i===0)landings.unshift(34.391)
 for(const time of landings){
   seams.push(time)
   const pad=pose(time).paws[i]
   assert(Math.abs(pad.y-road)<.001,'splash out of contact')
   for(const dt of [0,.143,.36]){
     pose(time+dt)
     let nearest=Infinity
     for(let k=0;k<rings.count;k++){
       rings.getMatrixAt(k,matrix)
       const p=vec().setFromMatrixPosition(matrix).applyMatrix4(rings.matrixWorld)
       nearest=Math.min(nearest,Math.hypot(p.x-pad.x,p.z-pad.z))
     }
     waterGap=Math.max(waterGap,nearest)
   }
   splashes++
 }
}
assert(splashes>10&&waterGap<.001,'displaced ripple')
const tracked=m=>[m.head,m.nose,m.jaw,m.body,m.withers,m.rump,...m.eyes,...m.paws]
let seamStep=0
for(const t of seams){
 const a=tracked(pose(t-.000001)),b=tracked(pose(t+.000001))
 for(let i=0;i<a.length;i++)seamStep=Math.max(seamStep,a[i].distanceTo(b[i]))
}
assert(seamStep<.025,'sub-frame discontinuity')
const times=[33.55,34.204,35.809,36.014,37.169,37.247,hit,37.912,38.633]
const stored=times.map(t=>pose(t))
for(let i=times.length-1;i>=0;i--)assert.deepEqual(pose(times[i]),stored[i],'seek-dependent result')
assert.equal(travel(landing).y,road)
assert.equal(toeCenter,.1);assert.equal(toeHeight,.276)
console.log('Wildlife geometry',stats)
console.log('Wildlife movement (mm, degrees)',{samples:6*hz+1,lock,episodes,airborne,slip,gap,depth,lengthError,
    angle,angle60,apex,splashes,waterGap,seamStep,repeated:times.length})
console.table(Object.fromEntries(Object.keys(maxSpeed).map(k=>[k,{
  'max m/s':+maxSpeed[k].toFixed(3),'max m/s²':+maxAccel[k].toFixed(3)
}])))
