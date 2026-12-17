// Shrine / raised-waist trousers. h measures cloth length in millimetres
// from the knee, not the length of either independently scaled rig node.
// One continuous cut; two draw surfaces only to preserve rig ownership.
import {T,vec,Quilt,tau,sin,cos,ease,profile} from './math.js'
import {material} from './surface.js'
const G=x=>Math.exp(-x*x)
const width=profile([[-462,72],[-377,98],[-313,106],[-225,103],[-138,97],
 [-77,90],[-11,82],[35,82],[94,89],[159,92],[208,87],[250,78],[314,64],[402,38]])

// The outer lip catches light; the smaller radius inside the return is
// sheltered. D.y / D.z carry this steepness, not a painted black stripe.
function pattern(h,a,side){
 const x=sin(a),z=cos(a),out=x*side,fore=-z
 const front=ease(-.35,.73,fore),rear=ease(-.22,.76,z)
 const outer=ease(-.21,.88,out),inner=ease(-.16,.96,-out)
 let fall=0,shade=0,lip=0
 function turn(d,b,m){
  const trough=G(d/b),crest=G((d/b+1.47)/1.68)
  fall+=m*(.62*crest-.73*trough)
  shade+=m*.017*trough
  lip+=m*.007*crest
 }
 const thigh=G((h+250)/147)
 const drop=out*97-.111*(h+192)-11*side
 turn(drop-16,12,9.7*front*thigh)
 turn(h+252-82*out+24*side,13.5,10.9*front*G((h+245)/97))
 turn(drop+40,15,6.7*front*G((h+288)/104))
 turn(out*94+13+.124*(h+191),22,8.1*rear*thigh)
 // A loaded bias cut accumulates towards the inside of the flexion,
 // not an array of parallel hoops at every level of the leg.
 turn(h+151-66*out-22*fore+21*side,18,8.9*(.9*outer+.56*front))
 turn(h+83+49*out+12*z-13*side,13,8.1*inner)
 turn(h-54-54*out+17*side-17*fore,15,8.4*(.51*front+.78*inner+.35*rear))
 const shank=G((h-153)/109)
 turn(out*91-29+15*side+.16*(h-147),18,8.6*front*shank)
 turn(h-195+37*fore+38*out-13*side,15,8.3*(.91*outer+.63*rear))
 turn(h-225-49*out+16*z+22*side,15,10.1*(.66*inner+.78*front))
 turn(h-268+29*fore+17*out-6*side,12,7.7*(.67*outer+.58*front))
 const seam=102*(z+.635+.054*sin(.01*h+.47*side))
 fall+=outer*(2.8*G((seam+3)/9)-2.2*G((seam-4)/6))
 // Contact on the kneecap pulls forward smoothly. The return behind
 // the joint bunches on the two cheeks rather than scaling like a hose.
 const dart=h+35*out+13*side
 const hollow=G((dart-4)/20),shelf=G((dart+28)/25)+.73*G((dart-36)/24)
 const flex=rear*(9.9*shelf-16.8*hollow-5.7*G(h/65))+15*G(h/88)*front
 const r=width(h)+fall+2.27*sin(3*a+.006*h+side*.77)*G((h+82)/334)
 const depth=r+11*thigh+6.4*G(h/76)+4.7*shank
 return {x:x*r+side*(3.6*shank+2.2*outer),z:z*depth+3.2*thigh-4.1*shank,
     dx:x*flex,dz:z*flex,shade:shade+.14*inner*thigh+.13*rear*hollow,
     lip}
}

// An even number of angular divisions and half-edges at each original
// anchor interval retain every other vertex on the existing bindings.
const cols=84,rows=100,stride=cols+1
function cut(upper,side){
 const stations=[],q=new Quilt()
 q.patch(cols,rows,(u,w,i,j)=>{
  const h=upper?(w-1)*348*398/300:w*402
  const f=pattern(h,(u-.5)*tau,side)
  if(!i)stations.push({h,lock:upper?ease(-255,-378,h):ease(195,323,h),samples:[]})
  stations[j].samples.push(f)
  return [vec(f.x,h,f.z),[h,f.shade,f.lip,side]]
 })
 const g=q.build()
 g.attributes.position.setUsage(T.DynamicDrawUsage)
 g.attributes.normal.setUsage(T.DynamicDrawUsage)
 g.boundingSphere=new T.Sphere(vec(0,142,0),430)
 return {g,stations,upper}
}

// The rig's dark pelvic collision proxy is smaller than the leg panels
// and is exposed through the V between them. This is the missing cut of
// cloth: an inset between both inseams, gathered up under the sash.
function gusset(tone){
 const q=new Quilt()
 q.patch(108,46,(u,w)=>{
  const a=(u-.5)*tau,b=-.093+1.662*w
  const c=cos(a),r=cos(b),y=-128*sin(b)
  const x=169*r*sin(a)
  const join=x+.196*(y+68)-3.2*sin(.027*y)
  const inner=G(join/6.2),rim=G((join+9)/9),contact=G((y+97)/29)
  const bias=G((y+92-.64*Math.abs(x))/13)
  const pleat=G((y+76-.64*Math.abs(x))/19)
  const gather=3.4*rim-3.2*inner-5.1*bias+3.9*pleat
  const z=c*r*(143+gather)
  const occl=.105+.16*inner+.13*bias+.07*contact
  return [vec(x,y,z),[-393-y,occl,.036*rim+.025*pleat,0]]
 },true)
 const fabric=material('#ffffff','{'+shrineWeave+'}',{defs:{TAGGED:1}})
 fabric.uniforms.base.value.copy(tone)
 const mesh=new T.Mesh(q.build(),fabric)
 mesh.name='Shinobi / inset under bias wrap'
 return mesh
}

export function shinobi(thigh,shin,side){
 const [A]=thigh.children,[B]=shin.children
 const belt=A.geometry,hem=B.geometry
 const u=vec(),v=vec(),center=vec(),anchor=vec(),tmp=vec(),p=vec()
 const stretch=new T.Quaternion(),inv=new T.Quaternion(),bend=new T.Quaternion()
 const ru=new T.Quaternion(),rv=new T.Quaternion()
 let top,bottom,inset
 function sample(a,i,j){
  const index=(i>>1)+43*(j>>1)
  anchor.fromBufferAttribute(a,index)
  if(i&1)anchor.lerp(tmp.fromBufferAttribute(a,index+1),.5)
  if(j&1){
   p.fromBufferAttribute(a,index+43)
   if(i&1)p.lerp(tmp.fromBufferAttribute(a,index+44),.5)
   anchor.lerp(p,.5)
  }
 }
 function dress({g,stations,upper},bone,original,L,load){
  const {position,normal}=g.attributes
  inv.copy(bone.quaternion).invert()
  let k=0
  for(let j=0;j<=rows;j++){
   const {h,lock,samples}=stations[j]
   // A quadratic arc splices both solved axes at exactly their tangents.
   // Longer blend under high flexion keeps the back from folding through.
   if(h<=-L)center.copy(u).multiplyScalar(h)
   else if(h>=L)center.copy(v).multiplyScalar(h)
   else{
    const s=.5+.5*h/L
    center.copy(u).multiplyScalar(-L*(1-s)*(1-s)).addScaledVector(v,L*s*s)
   }
   center.add(shin.position).sub(bone.position).applyQuaternion(inv)
   bend.slerpQuaternions(thigh.quaternion,shin.quaternion,ease(-L,L,h))
   stretch.multiplyQuaternions(inv,bend)
   for(let i=0;i<=cols;i++,k++){
    const f=samples[i]
    if(lock)sample(original,i,j+(upper?0:16))
    p.set(f.x+f.dx*load,0,f.z+f.dz*load).applyQuaternion(stretch).add(center).divide(bone.scale)
    if(lock===1)p.copy(anchor)
    else if(lock)p.lerp(anchor,lock)
    position.setXYZ(k,p.x,p.y,p.z)
   }
  }
  position.needsUpdate=true
  g.computeVertexNormals()
  for(let k=0;k<normal.count;k+=stride){
   p.fromBufferAttribute(normal,k).add(tmp.fromBufferAttribute(normal,k+cols)).normalize()
   normal.setXYZ(k,p.x,p.y,p.z)
   normal.setXYZ(k+cols,p.x,p.y,p.z)
  }
 }
 return t=>{
  if(!(t>=72&&t<81)){
   A.geometry=belt;B.geometry=hem
   if(side<0&&((t>=39&&t<48)||(t>=90&&t<99))){
     inset??=gusset(A.material.uniforms.base.value)
     if(!inset.parent){thigh.parent.add(inset);inset.updateWorldMatrix(true,false)}
   }else inset?.removeFromParent()
   return
  }
  if(side<0){
   inset??=gusset(A.material.uniforms.base.value)
   if(!inset.parent){
    thigh.parent.add(inset)
    inset.updateWorldMatrix(true,false)
   }
  }
  top??=cut(true,side);bottom??=cut(false,side)
  A.geometry=top.g;B.geometry=bottom.g
  u.set(0,1,0).applyQuaternion(thigh.quaternion)
  v.set(0,1,0).applyQuaternion(shin.quaternion)
  const angle=u.angleTo(v),load=ease(.07,1.21,angle),L=91+87*load
  dress(top,thigh,belt.attributes.position,L,load)
  dress(bottom,shin,hem.attributes.position,L,load)
  // Weld the gradients in unscaled pelvis space, then put each half
  // back in its own local normal space. Positions already meet exactly.
  const an=top.g.attributes.normal,bn=bottom.g.attributes.normal
  ru.copy(thigh.quaternion).invert();rv.copy(shin.quaternion).invert()
  for(let i=0;i<stride;i++){
   const k=rows*stride+i
   p.fromBufferAttribute(an,k).divide(thigh.scale).applyQuaternion(thigh.quaternion).normalize()
   tmp.fromBufferAttribute(bn,i).divide(shin.scale).applyQuaternion(shin.quaternion).normalize()
   p.add(tmp).normalize()
   tmp.copy(p).applyQuaternion(ru).multiply(thigh.scale).normalize()
   an.setXYZ(k,tmp.x,tmp.y,tmp.z)
   p.applyQuaternion(rv).multiply(shin.scale).normalize()
   bn.setXYZ(i,p.x,p.y,p.z)
  }
 }
}

export const shrineWeave=`
   float h=D.x;
   float a=(st.x-.5)*6.283185307;
   float outside=D.w*sin(a);
   float seam=102.*(cos(a)+.635+.054*sin(.01*h+.47*D.w));
   float sideWeight=smoothstep(.38,.68,outside);
   float halfPixel=min(9.,.5*fwidth(seam));
   float ridge=H((seam+3.7)/(2.75+halfPixel));
   float join=H((seam-3.1)/(2.27+halfPixel))+.64*H((seam+8.6)/(1.72+halfPixel));
   float knees=H(h/149.);
   float grain=noise(vec2(sin(a)*39.+cos(a)*21.,h*.112))-.5;
   float thread=cos(1.025*h+.16*seam)*(1.-smoothstep(1.3,4.,fwidth(h)));
   float occl=C(D.y+.26*(1.-smoothstep(-343.,-223.,h))+.39*smoothstep(267.,329.,h));
   float diffuse=.58*smoothstep(-.64,.77,e)+.24*smoothstep(-.08,.153,e)+.18*soft;
   vec3 night=fill*vec3(.458,.41,.54)+vec3(.121,.091,.139);
   vec3 ivory=key*vec3(.947,.922,.87)+vec3(.024,.018,.022);
   col=base*mix(night,ivory,diffuse);
   col*=1.-occl*vec3(.71,.83,.59)-sideWeight*join*(.341+.064*thread)+.019*grain;
   col+=key*(.71*D.z+.127*ridge*sideWeight)*soft;
   col+=rim*(.053*powc(1.-facing,2.)+.041*knees*powc(spec,8.));
   col+=vec3(.052,.028,.039)*max(0.,-n.y);
`

