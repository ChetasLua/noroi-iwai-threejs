import {vec} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {jacket} from './wardrobe.mjs'
import {skin,meshGap} from './tangency.mjs'
import {collect,buffer,gap} from './envelope.mjs'
import {sole} from '../src/load.js'
import {sun} from '../src/surface.js'
import {crossesCut,openFraction,samples} from '../src/shutter.js'
const pool=new Map()
export function section(key,...meshes){
 const set=pool.get(key)||buffer(48000)
 pool.set(key,set)
 collect(set,...meshes)
 let cache
 return {key,set,surface:()=>cache??=skin(...meshes)}
}
export function trunk(a){
 const coat=a.id==='nanami'?a.chest.children.find(o=>o.geometry?.attributes.position.count===5236):jacket(a)
 const parts=[section(a.id+'-coat',coat)]
 for(const [k,g] of a.guides.entries()){
  if(g.sleeves){
    if(!g.arm.children[0].material.uniforms.fitted.value)g.sleeves.cap.prepare()
    if(!g.fore.children[0].material.uniforms.fitted.value)g.sleeves.cuff.prepare()
  }
  const grab=(id,o)=>parts.push(section(a.id+'-'+id+k,o))
  grab('cap',g.arm.children[0])
  grab('fore',g.fore.children[0])
  grab('hand',g.palm.mesh)
 }
 return parts
}
const right=vec(220,3,-59),left=right.clone().negate()
export function blocking(start,end,step=1,feet=false,limit=0.05){
 let checks=0,narrow=0,poses=0,footErr=0,drift=0,ground=0
 const marks={},min={},events={}
 function test(a,b,f,axis){
   ++checks
   let g=gap(a.set,b.set,axis,7)
   if(g<2){
      ++narrow
      g=meshGap(a.surface(),b.surface()).gap
   }
   if(!Number.isFinite(g))throw Error([a.key,b.key,f].join(' / '))
   const k=a.key+' / '+b.key
   if(!(k in min)||min[k][0]>g)min[k]=[g,f]
   if(g<=limit)(events[k]??=[]).push(f)
 }
 for(let i=start;i<end;i+=step){
   const span=openFraction(i/60)
   const n=step>1||crossesCut(i/60,(i+span)/60)?1:samples(i/60)
   for(let k=0;k<n;k++){
     ++poses
     const f=i+k*span/Math.max(1,n-1),t=f/60
     sun.clock.value=t
     const {cast}=evaluate(t)
     const layers=[]
     for(const a of cast){
       a.simulate(t);a.body.updateWorldMatrix(true,true)
       const group=trunk(a)
       for(let j=0;j<layers.length;j++){
         const axis=a.body.position.x>cast[j].body.position.x?right:left
         for(const other of layers[j])for(const piece of group)test(other,piece,f,axis)
       }
       layers.push(group)
       if(feet)for(const [side,g] of a.guides.entries()){
          const q=sole(g.foot),key=a.id+side
          ++ground
          marks[key]??=q
          drift=Math.max(drift,marks[key].distanceTo(q))
          footErr=Math.max(footErr,Math.abs(q.y+855))
       }
     }
   }
 }
 const faults=Object.entries(events).map(([key,l])=>[key,l.length,l[0],l.at(-1)])
 const closest=Object.entries(min).sort((a,b)=>a[1][0]-b[1][0]).slice(0,6)
 return {checks,narrow,poses,ground,footErr,drift,faults,closest}
}
