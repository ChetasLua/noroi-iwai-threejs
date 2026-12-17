// Exposed hand skin vs a deformed cheek, not the hand/wrist controls.
// The cheek samples are from the same indexed mesh and vertex transforms
// checked independently by node render.mjs probe (WebGL transform feedback).
import {strict as assert} from 'node:assert'
import {T,vec} from '../src/math.js'
import {posePoint,inset} from '../src/cheekPlane.js'
import {evaluate} from './stage.mjs'
import {skin,meshGap} from './tangency.mjs'
import {samples,openFraction,crossesCut} from '../src/shutter.js'
import {prank} from '../src/yuji.js'
import {sun} from '../src/surface.js'

const gag=prank(evaluate(12.499).cast[0].root)
let limb,tongue=Infinity,held=0,closest=1e4,farthest=0,read=0,licks=0,error=0,narrow=0
function crop(mesh){
 const {position,fold}=mesh.geometry.attributes
 const good=new Int32Array(position.count).fill(-1),faces=[],list=[]
 for(let i=0;i<position.count;i++){
   if(position.getX(i)<8||position.getY(i)> -10.7||position.getY(i)< -74||position.getZ(i)<24)continue
   good[i]=list.length;list.push(i)
 }
 const idx=mesh.geometry.index.array
 for(let i=0;i<idx.length;i+=3){
   const a=good[idx[i]],b=good[idx[i+1]],c=good[idx[i+2]]
   if(a>=0&&b>=0&&c>=0)faces.push(a,b,c)
 }
 const pos=new T.Float32BufferAttribute(new Float32Array(3*list.length),3)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',pos);geo.setIndex(faces)
 const view=new T.Mesh(geo),p=vec(),u=mesh.material.uniforms
 return ()=>{
   for(let j=0;j<list.length;j++){
     posePoint(u,position,fold,list[j],p)
     const drop=inset(.8*p.x-.6*p.z,p.y,u.coverDab.value)
     pos.setXYZ(j,p.x-.6*drop,p.y,p.z-.8*drop)
   }
   view.matrixWorld.copy(mesh.matrixWorld)
   return view
 }
}
const short=process.argv.includes('--quick')
let worst
for(let f=782;f<884;f++){
 const t=f/60,N=crossesCut(t,t+openFraction(t)/60)?1:samples(t)
 if(short&&!([786,791,792,794,795,796,797,798,799,804,807,812,842,858,866,873].includes(f)))continue
 for(let j=0;j<N;j++){
   if(short&&j)break
   const time=t+j*openFraction(t)/(60*Math.max(1,N-1))
   sun.clock.value=time
   const {cast:[a]}=evaluate(time)
   gag.update(time,a.pose.lipCtl.value.x)
   const c=a.cover
   a.body.updateWorldMatrix(true,true)
   const hand=a.guides[1].palm.mesh
   if(gag.root.visible&&gag.tongue.visible){
     const s=meshGap(skin(hand),skin(gag.tongue))
     tongue=Math.min(tongue,s.gap);licks++
     assert.ok(s.gap>.01,'Tongue at '+time+' '+s.gap)
   }
   if(c?.t!==time)continue
   read++
   if(c.slap===1){
     held++
     error=Math.max(error,...c.gaps.slice(0,2).map(Math.abs))
   }
   if(c.slap>.958){
     limb??=crop(a.root.children.find(o=>o.material?.defines?.SKIN))
     const hit=meshGap(skin(hand),skin(limb()));narrow++
     if(hit.gap<closest){
       closest=hit.gap;worst={f,j,from:a.root.worldToLocal(hit.from).toArray(),type:hit.type,t:time}
     }
     if(c.slap===1)farthest=Math.max(farthest,hit.gap)
   }
 }
}
console.log({tongue,licks,read,narrow,held,closest,farthest,error,worst})
assert.ok(closest>.002&&farthest<.15&&error<.18&&held>0)

