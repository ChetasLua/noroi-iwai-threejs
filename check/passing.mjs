// Overlay every visible shutter sample with the convex envelopes of the
// far and near hands/forearms/boots. If planes cannot separate the pair,
// go back to the actual deformed triangles. Units: stage millimetres.
import {vec} from '../src/math.js'
import {buffer,collect,gap} from './envelope.mjs'
import {skin,meshGap} from './tangency.mjs'
import {evaluate} from './stage.mjs'
import {sun} from '../src/surface.js'
import {samples} from '../src/shutter.js'
const axis=vec(182,3,-2)
const bufferSet=new Map()
function section(id,...meshes){
 const set=bufferSet.get(id)||buffer()
 if(!bufferSet.has(id))bufferSet.set(id,set)
 collect(set,...meshes)
 return {id,set,meshes}
}
function read(role){
 let parts=[]
 for(const [i,g] of role.guides.entries()){
   g.sleeves?.cuff?.prepare()
   const part=(key,...meshes)=>parts.push(section(role.id+'.'+key+i,...meshes))
   part('palm',g.palm.mesh)
   part('wrist',g.fore.children.find(o=>o.isMesh))
   part('boot',...g.foot.children)
 }
 return parts
}
function pose(t){
  sun.clock.value=t
  const {cast,cam}=evaluate(t)
  const actors=['yuji','sukuna'].map(name=>cast.find(a=>a.id===name))
  for(const v of actors){v.simulate(t);v.body.updateWorldMatrix(true,true)}
  return {actors,cam}
}
function probe(a,b){
 let clearance=gap(a.set,b.set,axis,101)
 if(clearance<.45)clearance=meshGap(skin(...a.meshes),skin(...b.meshes)).gap
 return clearance
}
export function crossTest(start,end,each=true,filter=()=>true){
 const minima={},issue={},events={}
 let count=0,prints=0
 for(let f=start;f<end;f++){
   const n=samples(f/60)
   for(let j=0;j<(each?n:1);j++){
     const t=f/60+.25*j/(60*(n-1))
     const {actors}=pose(t)
     const [a,b]=actors.map(read)
     prints++
     for(const x of a)for(const y of b){
       const name=x.id+' : '+y.id
       if(!filter(x,y,t))continue
       let val=probe(x,y)
       count++
       if(!(minima[name]<=val)){
         minima[name]=+val.toFixed(5)
         events[name]=+(t*60).toFixed(5)
       }
       if(val<.002){
         const l=(issue[name]??=[])
         if(l.at(-1)!==f)l.push(f)
       }
     }
   }
 }
 return {count,prints,minima,events,issue}
}
if(process.argv[1].endsWith('/passing.mjs')){
 const [start,end,mode]=process.argv.slice(2)
 const {count,prints,minima,events,issue}=crossTest(+start,+end,mode==='full')
 console.log({count,prints,issue})
 for(const key in minima)if(minima[key]<70)console.log(key,minima[key],events[key])
}
