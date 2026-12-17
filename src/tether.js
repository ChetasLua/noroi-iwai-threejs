// Two turns of living thread round each rolled cuff. The cuff section
// comes from its 44-sided sewn geometry. Even at a sub-millimetre scale
// the inner sample sits on the sleeve, not on a projected bone.
import {T,Quilt,vec,point,cos,sin,tau,PI,sat,mix,ease,pulse} from './math.js'
const ribs=12,cols=44,stride=cols+1,spans=48
const tmp=vec(),up=vec(),x=vec(),z=vec(),cross=vec()
function unroll(attr,s,a,j,out){
 const lo=s*stride+j
 return out.fromBufferAttribute(attr,lo).lerp(tmp.fromBufferAttribute(attr,lo+stride),a)
}
function hoop(guide,v,j,out){
 const cloth=guide.fore.children[1]
 const data=cloth.geometry.attributes.position
 if(data.count!==405)throw new Error('cuff trim lost')
 const start=v?3:2,k=v?.29:.135
 return unroll(data,start,k,j,out).applyMatrix4(cloth.matrixWorld)
}
export function winding(box,mat){
 const q=new Quilt()
 for(let i=0;i<4;i++){
   q.patch(ribs,cols,(u,v)=>[vec(),[0,0,i*2.22,0]])
   q.patch(ribs,spans,(u,v)=>[vec(),[0,0,i*2.22,0]])
 }
 const mesh=q.mesh(box,mat)
 mesh.name='Seal · cuff turns'
 mesh.frustumCulled=false
 const {position,normal,tag}=mesh.geometry.attributes
 for(const b of [position,normal,tag])b.setUsage(T.DynamicDrawUsage)
 const axis=vec(),ring=vec(),radial=vec(),inv=new T.Matrix4(),start=vec(),end=vec()
 const p=vec(),n=vec(),target=vec(),elbow=vec(),knee=vec()
 const curve=new T.CubicBezierCurve3(start,elbow,knee,end)
 const points=Array.from({length:spans+1},()=>vec())
 let offset=0,taut=0
 function emit(centre,side,up,radius,signal){
  for(let i=0;i<=ribs;i++){
   const a=tau*i/ribs
   n.copy(side).multiplyScalar(cos(a)).addScaledVector(up,sin(a))
   p.copy(centre).addScaledVector(n,radius)
   position.setXYZ(offset,p.x,p.y,p.z)
   normal.setXYZ(offset,n.x,n.y,n.z)
   tag.setXY(offset++,signal,taut)
  }
 }
 function update(t,wide,actor,leaves){
  mesh.visible=!!(wide&&actor?.body.visible)
  if(!mesh.visible)return
  box.updateWorldMatrix(true,true)
  inv.copy(box.matrixWorld).invert()
  actor.body.updateWorldMatrix(true,true)
  offset=0
  const size=actor.body.scale.x
  for(let hand=0;hand<2;hand++){
   const a=actor.guides[hand]
   const s=hand?1:-1
   const m=a.fore.matrixWorld
   axis.set(0,1,0).transformDirection(m).transformDirection(inv)
   for(let loop=0;loop<2;loop++){
    const i=hand*2+loop
    const index=loop?(hand?5:3):hand?2:1
    const port=leaves[index].panel
    end.copy(point(port,loop?76*s:-88*s,loop?-94:67,1)).applyMatrix4(inv)
    const radius=(loop?6.2:8.7)*size
    const crest=56.133+.072*hand+.011*loop
    const tense=ease(55.926+.02*hand,crest,t)
    taut=.29+.71*tense
    const current=pulse(t,crest,.127)
    target.set(0,loop?292:272,0).applyMatrix4(m).applyMatrix4(inv)
    radial.subVectors(end,target)
    radial.addScaledVector(axis,-radial.dot(axis)).normalize()
    // The second return takes the outside of the wrist and feeds a
    // different plate. Both turns are continuous and have no loose end.
    radial.applyAxisAngle(axis,s*(loop?.744:-.656))
    const seed=2.46*i
    let mass=0
    z.setScalar(0);start.setScalar(0)
    for(let j=0;j<=cols;j++){
     hoop(a,loop,j,ring).applyMatrix4(inv)
     x.subVectors(ring,target)
     x.addScaledVector(axis,-x.dot(axis)).normalize()
     ring.addScaledVector(x,radius)
     const alignment=x.dot(radial)
     // Normalized smooth support prevents single angular sample jumps
     // as the pulling direction sweeps over a seam between cuff faces.
     const influence=Math.exp((alignment-1)*103)
     start.addScaledVector(ring,influence)
     z.addScaledVector(x,influence)
     mass+=influence
     const heat=pulse(t,crest+.027*cos(tau*j/cols),.096)
     emit(ring,x,axis,radius,.43*heat+.103)
    }
    start.multiplyScalar(1/Math.max(1e-8,mass))
    z.normalize()
    curve.v1.copy(start).addScaledVector(z,132*size)
    curve.v2.copy(end).lerp(start,.28)
    const bend=113*(1.-.46*tense)
    curve.v2.x+=s*bend
    curve.v2.y+=(loop?1:-1)*(.43+current)*bend
    const gap=start.distanceTo(end)
    for(let j=0;j<=spans;j++){
     const f=j/spans,k=sin(PI*f),phase=14*(t-.12*f)+seed
     const slack=k*(.138-.099*tense)*Math.min(900,gap)
     const h=curve.getPoint(f,points[j])
     h.y+=slack*(sin(phase+5.9*f)-.53)
     h.x+=slack*s*(.53*cos(phase+3.16*f)+1.)
    }
    up.copy(axis)
    for(let j=0;j<=spans;j++){
     const f=j/spans
     cross.subVectors(points[Math.min(spans,j+1)],points[Math.max(0,j-1)]).normalize()
     if(Math.abs(cross.dot(up))>.998)up.set(0,1,.372).normalize()
     x.crossVectors(up,cross).normalize()
     up.crossVectors(cross,x).normalize()
     const load=pulse(t,crest-.11*f,.064)
     const r=radius*(1.+.62*ease(.66,1,f)+.48*load+.081*cos(f*37-seed))
     emit(points[j],x,up,r,.086+.694*load)
    }
   }
  }
  if(offset!==position.count)throw new Error('lost thread samples')
  tag.needsUpdate=position.needsUpdate=normal.needsUpdate=true
 }
 return update
}
