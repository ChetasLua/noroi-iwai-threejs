// Exterior triangles that break through one another can be invisible
// to bone-space tests. Broad phase: support function of every deformed
// vertex (positive distance certifies separation). Then enumerate triangle
// crossings through a 12 mm grid; keep their actual positions in gate px.
import {T,vec} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {jacket} from './wardrobe.mjs'
import {gap,collect,buffer} from './envelope.mjs'
import {pressedPanels} from './weave.mjs'
import {prison} from '../src/prison.js'
import {crossesCut,openFraction,samples} from '../src/shutter.js'
import {sun} from '../src/surface.js'
const {min,max,floor}=Math,ray=new T.Ray(),point=vec(),axis=vec(),s=vec()
function slice(layer,fn){
 const {v}=layer.set
 let start=0
 const a=vec(),b=vec(),c=vec()
 for(const mesh of layer.meshes){
    const idx=mesh.geometry.index.array
    for(let i=0;i<idx.length;i+=3){
      a.fromArray(v,start+idx[i]*3)
      b.fromArray(v,start+idx[i+1]*3)
      c.fromArray(v,start+idx[i+2]*3)
      if(fn(a,b,c))return
    }
    start+=mesh.geometry.attributes.position.count*3
 }
}
function hit(a,b,c,d,e){
 ray.origin.copy(d);ray.direction.subVectors(e,d)
 return ray.intersectTriangle(a,b,c,false,point)&&point.distanceToSquared(d)<=ray.direction.lengthSq()+1e-8
}
function face(a,b,c,d,e,f){return hit(a,b,c,d,e)||hit(a,b,c,e,f)||hit(a,b,c,f,d)}
function indexed(part){
 const grid=new Map(),pts=[],touched=[],W=12
 const {x,y,z}=part.at
 const X=floor(x/W),Y=floor(y/W),Z=floor(z/W)
 function hash(a,b,c,visit){
   const x0=floor(min(a.x,b.x,c.x)/W)-X,x1=floor(max(a.x,b.x,c.x)/W)-X
   const y0=floor(min(a.y,b.y,c.y)/W)-Y,y1=floor(max(a.y,b.y,c.y)/W)-Y
   const z0=floor(min(a.z,b.z,c.z)/W)-Z,z1=floor(max(a.z,b.z,c.z)/W)-Z
   for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++)for(let k=z0;k<=z1;k++)visit(i+j*256+k*65536)
 }
 slice(part,(a,b,c)=>{
   const id=pts.length
   pts.push(a.clone(),b.clone(),c.clone())
   hash(a,b,c,h=>{
     let list=grid.get(h)
     if(list===undefined){list=[];grid.set(h,list)}
     list.push(id)
   })
 })
 let n=0
 return (other,act)=>{
   const {min:L,max:H}=part.box
   slice(other,(a,b,c)=>{
     if(min(a.x,b.x,c.x)>H.x||min(a.y,b.y,c.y)>H.y||min(a.z,b.z,c.z)>H.z||
        max(a.x,b.x,c.x)<L.x||max(a.y,b.y,c.y)<L.y||max(a.z,b.z,c.z)<L.z)return
     ++n
     hash(a,b,c,h=>{
       const list=grid.get(h)
       if(!list)return
       for(let t=0;t<list.length;t++){
         const j=list[t];if(touched[j]===n)continue
         touched[j]=n
         const d=pts[j],e=pts[j+1],f=pts[j+2]
         if(face(a,b,c,d,e,f)||face(d,e,f,a,b,c))act(point)
       }
     })
   })
 }
}
const pool=new Map()
export function layer(key,...meshes){
 const set=pool.get(key)||buffer(50000),box=new T.Box3()
 pool.set(key,set)
 collect(set,...meshes)
 for(let i=0;i<set.n;i+=3)box.expandByPoint(s.fromArray(set.v,i))
 let query
 return {key,set,box,at:box.getCenter(vec()),meshes,touch(o,act){(query??=indexed(this))(o,act)}}
}
const view=new T.Frustum(),transform=new T.Matrix4()
function* shutterTimes(start,end,stride,all){
 for(let i=start;i<end;i+=stride){
   const t=i/60,span=openFraction(t)
   yield i
   if(!all||crossesCut(t,t+span/60))continue
   const n=samples(t)
   for(let j=1;j<n;j++)yield i+span*j/(n-1)
 }
}
function dressed(a){
 const shell=jacket(a)
 let rail
 a.chest.traverse(o=>{if(o.geometry?.attributes.position.count===7812&&o.material?.uniforms?.legSwing)rail=o.parent})
 const fronts=rail.children.slice(2,7)
 if(fronts.length!==5||fronts.some(x=>x.children.length!==3))throw Error('Five snap fasteners expected')
 return [shell,jacket(a,552),...fronts.flatMap(x=>x.children)]
}
export function exterior(start=0,end=6570,stride=1,emit=console.log,all=false){
 const {scene,crew}=evaluate(3240/60)
 crew.cube??=prison(scene)
 let poses=0,tests=0,frames=0,exact=0,touches=0,live=0
 for(const i of shutterTimes(start,end,stride,all)){
   const t=i/60
   sun.clock.value=t
   const {cast,cam}=evaluate(t)
   transform.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
   view.setFromProjectionMatrix(transform)
   ++frames
   function cross(a,b){
      ++tests
      if(!a.box.intersectsBox(b.box)||!view.intersectsBox(a.box)||!view.intersectsBox(b.box))return
      if(gap(a.set,b.set,axis.subVectors(b.at,a.at),2)>0)return
      ++exact
      const box=new T.Box3(),screen=new T.Box3()
      let n=0,visible=0
      const left=a.set.n<b.set.n?a:b
      left.touch(left===a?b:a,p=>{
         ++n
         box.expandByPoint(p)
         if(!view.containsPoint(p))return
         s.copy(p).applyMatrix4(transform)
         s.set((1+s.x)*1920,(1-s.y)*1080,0)
         screen.expandByPoint(s);++visible
      })
      if(n){
         ++touches
         if(visible)++live
         const mm=box.getSize(vec()).length(),px=visible?screen.getSize(vec()).length():0
         const {x,y}=screen.getCenter(vec())
         emit({i,pair:a.key+'/'+b.key,n,visible,mm:+mm.toFixed(4),px:+px.toFixed(3),x:Math.round(x),y:Math.round(y)})
      }
   }
   for(const a of cast){
      ++poses
      const id=a.id
      a.simulate(t);a.body.updateWorldMatrix(true,true)
      const limb=a.guides.map((g,j)=>{
         if(g.sleeves?.cap){
           if(!g.arm.children[0].material.uniforms.fitted.value)g.sleeves.cap.prepare()
           if(!g.fore.children[0].material.uniforms.fitted.value)g.sleeves.cuff.prepare()
         }
         return ['cap','fore','palm'].map((name,k)=>layer(id+'-'+name+j,[g.arm.children[0],g.fore.children[0],g.palm.mesh][k]))
      })
      const front=limb.flatMap(row=>row.slice(1)).filter(b=>view.intersectsBox(b.box))
      if(!front.length)continue
      const coat=id==='nanami'?[a.chest.children.find(o=>o.geometry?.attributes.position.count===5236)]:
        id==='sukuna'?a.chest.children.filter(o=>o.name.startsWith('Mantle / ')):dressed(a)
      const upper=layer(id+'-ribs',...coat)
      const panels=a.guides.flatMap(pressedPanels)
      if(id==='nobara')panels.push(a.pelvis.getObjectByName('Indigo • pressed overskirt'))
      const hips=layer(id+'-legs',...panels)
      for(const b of front){
         cross(b,upper)
         cross(b,hips)
      }
      for(const o of limb[0])for(const p of limb[1])if(front.includes(o)||front.includes(p))cross(o,p)
      for(const row of limb)cross(row[2],row[0])
   }
 }
 return {frames,poses,tests,exact,touches,live}
}
