import {T,vec} from '../src/math.js'
// An orthogonal projection in jacket space. Return signed separation
// to the foremost fabric in the local (-0.6,0,0.8) direction. Buckets
// list only candidate triangles; evaluate barycentric height precisely.
export function coatSheet(g){
 const bins=new Map(),q=vec(),p=vec(),inv=new T.Matrix4()
 const X=v=>.8*v.x+.6*v.z,Z=v=>-.6*v.x+.8*v.z
 const bin=(x,y)=>x+1024*y
 const cell=8
 for(const m of g.chest.children){
   if(!m.isMesh||!m.geometry.index)continue
   const {position}=m.geometry.attributes,idx=m.geometry.index
   m.updateMatrix()
   const pts=Array.from({length:position.count},(_,i)=>{
     p.fromBufferAttribute(position,i).applyMatrix4(m.matrix)
     return [X(p),p.y,Z(p)]
   })
   for(let i=0;i<idx.count;i+=3){
    const [a,b,h]=pts[idx.getX(i)]
    const [c,d,k]=pts[idx.getX(i+1)], [e,f,l]=pts[idx.getX(i+2)]
    if(Math.max(h,k,l)<21||Math.min(b,d,f)>425||Math.max(b,d,f)<52)continue
    const den=(c-a)*(f-b)-(e-a)*(d-b)
    if(Math.abs(den)<1e-7)continue
    const tri=[a,b,h,(f-b)/den,(a-e)/den,(b-d)/den,(c-a)/den,k-h,l-h]
    for(let x=Math.floor(Math.min(a,c,e)/cell);x<=Math.floor(Math.max(a,c,e)/cell);x++)
     for(let y=Math.floor(Math.min(b,d,f)/cell);y<=Math.floor(Math.max(b,d,f)/cell);y++){
      const key=bin(x,y)
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(tri)
     }
   }
 }
 const sheet={
  world(){inv.copy(g.chest.matrixWorld).invert();return sheet},
  gap(o){return sheet.gapLocal(q.copy(o).applyMatrix4(inv))},
  gapLocal(v){
    const u=X(v),y=v.y,z=Z(v)
    let best=1e4
    const list=bins.get(bin(Math.floor(u/cell),Math.floor(y/cell)))
    if(!list)return best
    for(const f of list){
     const x=u-f[0],b=y-f[1]
     const r=f[3]*x+f[4]*b,s=f[5]*x+f[6]*b
     if(r>=0&&s>=0&&r+s<=1)best=Math.min(best,z-f[2]-r*f[7]-s*f[8])
    }
    return best
  }
 }
 return sheet.world()
}
