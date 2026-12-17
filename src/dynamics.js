import {newBlocking} from './cutPhysics.js'
import {T,vec,group,add,sin,cos,PI,tau,sat,point,ell,Quilt,max,min,data,orient} from './math.js'
import {cloth,material,metal} from './surface.js'
import {pressureAt} from './rupture.js'

// Positions in mm. Fixed length two-segment solve with a signed plane pole,
// including the pole degeneracy at full extension.
export function bend(A,C,hint,L,M,normal){
 const axis=C.clone().sub(A)
 let len=axis.length()
 if(len<1e-6){axis.copy(normal);len=1}
 axis.normalize()
 let d=sat(len,Math.abs(L-M)+.01,L+M-.01)
 const along=(L*L-M*M+d*d)/(2*d)
 const side=hint.clone().sub(A)
 side.addScaledVector(axis,-side.dot(axis))
 if(side.lengthSq()<.0001){side.copy(normal);side.addScaledVector(axis,-axis.dot(side))}
 if(side.lengthSq()<.0001)side.crossVectors(axis,vec(0,1,0))
 C.copy(A).addScaledVector(axis,d)
 return A.clone().addScaledVector(axis,along).addScaledVector(side.normalize(),Math.sqrt(max(0,L*L-along*along)))
}
// Spring-loaded shoulder girdle. Position and velocity retained across consecutive
// frames only. Integrate analytically damped accelerations on a 120 Hz clock.
export function reaction(){
 const a=vec(),v=vec(),last=vec(),speed=vec()
 let before=-10
 return (t,center,hit=0)=>{
   // A paused orbit or repeated audio timestamp isn't a new force sample.
   // Preserve both position and velocity until physical time advances.
   if(t===before&&last.equals(center))return a
   const dt=t-before,splice=newBlocking(before,t);before=t
   if(splice||dt<.00001||dt>.099||last.distanceTo(center)>1583){
     last.copy(center);a.setScalar(0);v.setScalar(0);speed.setScalar(0);return a
   }
   let next=center.clone().sub(last).multiplyScalar(1/dt)
   const dv=next.clone().sub(speed).clampLength(0,4700)
   v.addScaledVector(dv,-.21);v.y-=hit*686*Math.min(1,dt*24)
   speed.copy(next);last.copy(center)
   let n=Math.max(1,Math.ceil(120*dt-1e-7)),h=dt/n
   while(n--){
     v.addScaledVector(a,-460*h).multiplyScalar(Math.exp(-21*h))
     a.addScaledVector(v,h).clampLength(0,36)
   }
   return a
 }
}
// Moving-anchor, position-based cloth solver. Row 0 is kinematic, all other
// particles integrate inertia. Six sweeps project shear, stretch and bend;
// a body-shaped convex obstacle prevents cloth from crossing the torso.
export function fabric(parent,{cols=5,rows=9,rest,color,trim,gravity=1,drag=5.6,stiff=.043,obstacle=null,metallic=false,closed=false}){
 const nodes=[],links=[],q=new Quilt(),w=cols+1
 q.patch(cols,rows,(u,h,i,j)=>{
    let local=rest(u,h)
    nodes.push({local,pos:vec(),prev:vec(),anchor:vec(),u,h,fixed:j===0})
    return [local]
 })
 function link(i,j,k){
    const a=nodes[i],b=nodes[j]
    links.push({a,b,span:a.local.distanceTo(b.local),k})
 }
 for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){
   let i=r*w+c
   if(r>0)link(i,i-w,.99)
   if(c>0)link(i,i-1,.952)
   if(c>0&&r>0){link(i,i-w-1,.63);link(i-1,i-w,.63)}
   if(r>1)link(i,i-w*2,.37)
   if(c>1)link(i,i-2,.26)
   if(closed&&c===cols)link(i,i-cols,1.)
 }
 const g=q.build()
 g.attributes.position.setUsage(T.DynamicDrawUsage)
 const muffler=color==='#b82138'
 const surface=metallic?metal(color):material(color,`
   float crease=sin(14.*st.x+3.2*st.y);
   col=base*direct*(.961+.037*crease)+shineEdge*.221;
   col+=base*key*.087*smoothstep(.56,.61,e);
   col*=.64+.36*smoothstep(.0,.29,st.y);
   float hem=min(min(st.x,1.-st.x),1.-st.y);
   col=mix(col,accent*direct,1.-smoothstep(.018,.027,hem));
   if(clock>=21.&&clock<24.){
     float edge=H((hem-.048)/max(.014,fwidth(hem)));
     float side=clamp(1.37-facing*1.45,0.,1.);
     float cut=H((st.y-.943)/max(.013,fwidth(st.y)));
     col*=1.-.146*cut-.065*edge;
     col+=key*(.011*edge+.038*side*side)*(.42+.58*soft);
     ${muffler?`
       float fold=st.x-.47-.16*sin(st.y*5.+.42);
       col+=vec3(.169,.041,.012)*(.71*H((fold+.24)/.218)+.39*(.5+.5*crease)+.26*edge);
       col*=1.-.274*H(fold/.133);
       col+=key*.043*side*H((st.x-.43)/.31);
     `:''}
   }
 `,{accent:trim||color})
 const shape=add(parent,g,surface);shape.frustumCulled=false
 const rel=vec(),delta=vec(),push=vec(),matrix=new T.Matrix4(),oldMatrix=new T.Matrix4()
 // Shutter samples do not set the integration rate. With Verlet, feeding
 // a .6ms contact projection back as a velocity into the 14ms blank
 // between exposures turns a stretched seam into an artificial catapult.
 // Commit invariably on the 120 Hz clock. Predict sub-tick poses from
 // that last state, with a separate constraint solve that gets no vote
 // in the next physical step.
 const surge=vec()
 const H=1/120,from=vec(),to=vec(),size0=vec(),size1=vec(),q0=new T.Quaternion(),q1=new T.Quaternion()
 const where=vec(),size=vec(),angle=new T.Quaternion(),sample=new T.Matrix4()
 for(const p of nodes){p.start=vec();p.past=vec()}
 let time=-3,cut=-3
 function project(world,inv,interval,wind,tick,commit){
   const damping=Math.exp(-drag*interval),force=.5*interval*(interval+H)
   for(const p of nodes){
     const anchor=p.anchor.copy(p.local).applyMatrix4(world)
     p.prev.copy(p.start)
     if(p.fixed){p.pos.copy(anchor);continue}
     const noise=sin(tick*6.7-3.2*p.h+p.u*1.7)+.44*sin(tick*14.4+4.2*p.h)
     delta.subVectors(p.start,p.past).clampLength(0,86)
     p.pos.copy(p.start).addScaledVector(delta,damping*interval/H)
     p.pos.addScaledVector(push.set((4000+noise*3160)*wind,-9810*gravity+2101*noise*wind,-3971*wind),force)
     if(tick>=98.25&&tick<98.86)
       p.pos.addScaledVector(pressureAt(tick,p.start,surge),force*(.21+1.071*p.h))
     p.pos.lerp(anchor,stiff*14400*force*(1.24-.61*p.h))
   }
   for(let sweep=0;sweep<6;sweep++){
     for(const {a,b,k,span} of links){
       if(a.fixed&&b.fixed)continue
       delta.subVectors(b.pos,a.pos)
       const l=delta.length()
       if(l<1e-5)continue
       delta.multiplyScalar(k*(l-span)/l*(a.fixed||b.fixed?1:.5))
       if(!a.fixed)a.pos.add(delta)
       if(!b.fixed)b.pos.sub(delta)
     }
     if(obstacle)for(const p of nodes)if(!p.fixed){
       rel.copy(p.pos).applyMatrix4(inv);obstacle(rel,p.h,p.u);p.pos.copy(rel).applyMatrix4(world)
     }
   }
   if(commit)for(const p of nodes){p.past.copy(p.start);p.start.copy(p.pos)}
 }
 function step(t,wind){
   const dt=t-time
   parent.updateWorldMatrix(true,false)
   const world=parent.matrixWorld,inv=matrix.copy(world).invert()
   if(dt===0&&world.equals(oldMatrix))return
   const travel=rel.setFromMatrixPosition(oldMatrix).distanceTo(delta.setFromMatrixPosition(world))
   if(dt<=0||dt>.092||travel>1170||newBlocking(time,t)){
     cut=t
     for(const p of nodes){
       p.pos.copy(p.local).applyMatrix4(world)
       p.prev.copy(p.pos);p.start.copy(p.pos);p.past.copy(p.pos);p.anchor.copy(p.pos)
     }
     // Settle the bound panel in its actual gravity and wind field. A
     // quarter second of unphotographed cloth motion establishes strain
     // and velocity at the new anchor without dragging the old set in.
     for(let k=29;k>=0;k--)project(world,inv,H,wind,t-k*H,true)
   }else{
     const count=Math.floor((t-cut)/H+1e-7)
     if(count){
       oldMatrix.decompose(from,q0,size0)
       world.decompose(to,q1,size1)
       for(let i=0;i<count;i++){
         cut+=H
         const a=sat((cut-time)/dt)
         sample.compose(where.lerpVectors(from,to,a),angle.slerpQuaternions(q0,q1,a),size.lerpVectors(size0,size1,a))
         project(sample,inv.copy(sample).invert(),H,wind,cut,true)
       }
       inv.copy(world).invert()
     }
     if(t-cut>1e-9)project(world,inv,t-cut,wind,t,false)
   }
   time=t;oldMatrix.copy(world)
   for(let i=0;i<nodes.length;i++){
    rel.copy(nodes[i].pos).applyMatrix4(inv)
    g.attributes.position.setXYZ(i,rel.x,rel.y,rel.z)
   }
   g.attributes.position.needsUpdate=true;g.computeVertexNormals()
 }
 return {nodes,shape,step}
}
export function costume(actor,id){
 const {root,chest,pelvis}=actor
 const pieces=[],tassels=[]
 const ribbon=p=>{let m=fabric(p.mount??chest,p);pieces.push(m);return m}
 if(id==='yuji'){
  for(let s of [-1,1])ribbon({color:'#b82138',trim:'#55112d',rows:18,cols:6,drag:4.12,gravity:.54,stiff:.0113,
    rest:(u,h)=>{
      const w=(u-.5)*(69-19*h),angle=.21+s*.65*h+.377*sin(5.33*h)
      const crest=24*sin(h*4.87+.91*s)*h
      return vec(s*(59+107*h+w*cos(angle)+crest),
        607-(s>0?252:160)*h+11*sin(PI*u)+.331*w*h*s+6*sin(h*9),
        -116-223*h+9*cos(PI*u)+w*sin(angle)+8*sin(8*h+4*u)*h)
    },
    obstacle:p=>{p.z=min(p.z,-132+min(66,Math.abs(p.x)*.241))}})
 }
 if(id==='sukuna'){
   for(let s of [-1,1])ribbon({color:'#572342',trim:'#271931',rows:14,cols:5,stiff:.018,
    rest:(u,h)=>vec(s*(118+81*h+72*(u-.5)),44-h*(s>0?429:318),-119-247*h+32*u),
    obstacle:p=>{p.z=min(-153,p.z)}})
 }
 if(id==='nobara'){
  // Two pendants; a fine brass chain ending in a real faceted drop.
  for(let s of [-1,1]){
    const anchor=group(root,s*76.5,-31.6,16.2)
    const chain=fabric(anchor,{color:'#f8bd54',metallic:true,rows:6,cols:1,stiff:.008,drag:4.72,
      rest:(u,h)=>vec((u-.5)*1.37+s*h*7,-h*19,h*2.5),obstacle:p=>{p.x=s*max(0,s*p.x);p.z=max(-7,p.z)}})
    pieces.push(chain)
    ell(anchor,metal('#f9cb89'),0,0,0,2.43)
    let drop=add(anchor,new T.OctahedronGeometry(3.6),metal(id==='nobara'?'#c87132':'#e64460'))
    drop.scale.y=1.96
    const setting=add(drop,new T.TorusGeometry(3.91,.414,6,18),metal('#e5bb82'))
    setting.scale.y=.97;setting.rotation.y=s*.37
    tassels.push({chain,drop,anchor})
  }
 }
 // Folded coat skirts on the rear of each clothed rig.
 if(!['sukuna','utahime'].includes(id)){
  let color=id==='nanami'?'#b9a582':id==='megumi'?'#202544':'#20203c'
  // Short uniform: the back vent overlaps the side seam and folds in
  // against the seat. Reserve the extra flare for longer vented jackets.
  const short=id==='megumi'
  for(let s of [-1,1])ribbon({color,mount:id==='yuji'?pelvis:chest,trim:id==='nanami'?'#957664':'#12152c',cols:short?15:9,rows:7,stiff:id==='yuji'?.081:short?.063:.047,
    rest:(u,h)=>short?vec(s*(173+16*h-5.1*h**5)*sin(.023+u*1.52),91-h*(196+4*sin(7*u+s)), -(133+18*h-6.4*h**5)*cos(1.54*u)-h*(3.6*sin(11.81*u+3.37*h)+2.6*cos(7.6*u+s*2.8*h))):vec(s*(179+31*h)*sin(.023+u*1.38),91-h*(id==='nanami'?283:id==='yuji'?201+9*cos(3*u):218),-(148+42*h)*cos(1.41*u)-h*(5*sin(11.81*u+3.37*h)+3.32*cos(7.6*u+s*2.8*h))),
    obstacle:(p,h)=>{p.z=min(p.z,-(short?139:153)*Math.sqrt(max(.02,1-(p.x/196)**2)))}})
 }
 return {pieces,simulate(t,wind){
    for(let m of pieces)m.step(t,wind)
    for(let {chain,drop,anchor} of tassels){
      const b=anchor.worldToLocal(chain.nodes.at(-1).pos.clone())
      const a=anchor.worldToLocal(chain.nodes.at(-5).pos.clone())
      const axis=b.clone().sub(a).normalize()
      drop.position.copy(b).addScaledVector(axis,4.7)
      drop.quaternion.setFromUnitVectors(vec(0,-1,0),axis)
    }
 }}
}
