// A cheek must cover the inner flange of the pinna exactly once in
// each of these image rows. No visible second edge of the anterior fold.
// Probe rest vertices: the test stays outside the orbits/jaw deformations.
import assert from 'node:assert/strict'
import {evaluate} from './stage.mjs'
import {T,point} from '../src/math.js'
const r=new T.Raycaster()
for(const f of [4460,4490,4499]){
 const {cam,cast:[a],loc}=evaluate(f/60)
 a.body.updateWorldMatrix(true,true)
 const objects=a.root.children.filter(c=>c.name==='Pinna L'||c.material?.defines?.SKIN)
 assert.equal(objects.length,2)
 const skull=objects[1],g=skull.geometry,pts=g.attributes.position,old=g.index
 const indices=[]
 for(let i=0;i<old.count;i+=3){
   const k=old.getX(i)
   if(pts.getX(k)<-58&&pts.getY(k)>-45&&pts.getY(k)<27&&pts.getZ(k)>-25)indices.push(k,old.getX(i+1),old.getX(i+2))
 }
 g.setIndex(indices)
 let rows=0,total=0
 try{
   for(let j=-31;j<=9;j++){
     const [cx,cy]=loc(point(a.root,-72,j,18))
     let sequence=''
     for(let k=-39;k<46;k++){
       r.setFromCamera(new T.Vector2((cx+k)/960-1,1-cy/540),cam)
       const first=r.intersectObjects(objects,false)[0]
       sequence+=first?first.object===skull?'C':'E':'-'
       total++
     }
     if(sequence.includes('EC'))rows++
     assert(!/EC+E/.test(sequence),'Double exposure at '+f+' y='+j+' '+sequence)
   }
 }finally{g.setIndex(old)}
 console.log('Pinna',{f,rows,total})
 assert(rows>=37)
}
