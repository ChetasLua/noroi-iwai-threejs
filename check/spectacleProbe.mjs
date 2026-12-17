import {skin,meshGap} from './tangency.mjs'
import {T,vec} from '../src/math.js'
export function reduced(source,include,matrixWorld=source.matrixWorld){
 const g=source.geometry
 const {position,tag}=g.attributes,idx=g.index,remap=new Map()
 const items=[],data=[]
 const hit=j=>include(j,position,tag)
 const vertex=j=>{
   if(remap.has(j))return remap.get(j)
   const index=data.length/3
   data.push(position.getX(j),position.getY(j),position.getZ(j))
   remap.set(j,index)
   return index
 }
 for(let j=0;j<idx.count;j+=3){
   const a=idx.getX(j),b=idx.getX(j+1),c=idx.getX(j+2)
   if(hit(a)||hit(b)||hit(c))items.push(vertex(a),vertex(b),vertex(c))
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(data,3))
 geometry.setIndex(items)
 return {geometry,matrixWorld,material:{defines:{}}}
}
export function lensTree(n){
 const marks=[]
 n.glasses.traverse(m=>{if(m.isMesh)marks.push(m)})
 return skin(...marks)
}
export function cheekTree(a){
 const jaw=a.root.children.find(n=>n.material?.defines?.SKIN)
 const head=reduced(jaw,(i,p)=>p.getX(i)>9&&p.getZ(i)>8&&p.getY(i)<82)
 return skin(head,...a.root.children.filter(n=>n.name?.includes('Pinna')))
}
export function fingers(palm,which){
 return skin(reduced(palm.mesh,(i,p,tag)=>which.includes(tag.getW(i))))
}
export function probe(g,tree=lensTree(g),facial){
 const palm=g.guides[1].palm
 const parts=[[1],[5],[0,2,3,4]].map(arr=>fingers(palm,arr))
 const data=parts.map(f=>meshGap(f,tree))
 if(facial)data.push(meshGap(skin(palm.mesh),facial))
 return data
}
