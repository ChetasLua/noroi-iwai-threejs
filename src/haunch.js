// The Guardian's air-to-asphalt follow-through. In actor mm; solve the two
// staggered sides in their unmirrored spaces. No previous sample is an input:
// a shutter tap, a scrub and a forward sequence yield the same folds.
import {T,vec,PI,tau,sin,cos,ease,pulse,mix,sat} from './math.js'

const Q=()=>new T.Quaternion(),pivot=vec(0,-1460,0)
const damp=(age,w,b)=>age>0?Math.exp(-b*age)*sin(age*w):0
const softMax=(a,b,w)=>Math.max(a,b)+Math.max(0,w-Math.abs(a-b))**2/(4*w)
const launch=84.546,air=.889,touch=launch+air
// Weak references keep the numerical inspection hooks out of scene export.
export const haunchData=new WeakMap()

// Keep the original linen/weave and global light uniforms. Add the contact
// rolls before the common lighting pass, without touching other costumes.
export function landingLinen(source){
 const m=source.clone(),tail='#ifdef SLEEPER'
 m.uniforms={...source.uniforms}
 const relief=`
  if(clock>84.572){
    float bindWeight=smoothstep(84.572,84.843,clock);
    float angle=6.2831853*(st.x-.5);
    float arc=sin(2.*angle+.43)+.27*cos(5.*angle-.67);
    float fibre=noise(vec2(81.*st.x,10.*st.y))-.5;
    float contact=0.,lip=0.;
    if(length(local.xz)>235.){
      float y=local.y-17.*arc;
      float pleat=y-68.-13.*sin(angle+.5)-5.*sin(6.*angle);
      float knot=H(local.x/157.)*H((local.y+66.)/147.)*smoothstep(271.,340.,local.z);
      float cord=H((local.y-23.-74.*sin(angle+2.84))/36.);
      float shadow=H((local.y+45.-74.*sin(angle+1.42))/32.);
      contact=.48*knot+.22*cord+.19*shadow+.24*H(pleat/14.)+.17*H((pleat+68.)/18.);
      contact+=.18*H((local.y-158.)/26.)+.15*H((local.y+163.)/23.);
      lip=.104*H((pleat-18.)/18.)+.059*H((pleat+51.)/17.);
    }else{
      float y=local.y+7.*arc;
      float bias=sin(3.*angle+.055*local.y+.5);
      float r=length(local.xz);
      float top=smoothstep(146.,159.,r),end=1.-smoothstep(138.,147.,r);
      contact=.33*top+.16*end+.32*H((y-25.)/12.)+.14*H((y+25.)/12.);
      contact+=.13*H((bias-.67)/.32)*H(y/23.);
      lip=.113*H((y-9.)/12.)+.05*H((bias+.49)/.48);
    }
    col*=1.-bindWeight*min(.68,contact)*vec3(.96,.94,.795);
    col+=bindWeight*(lip*(.32+.68*soft)*key+vec3(fibre*.029));
  }`
 if(!m.fragmentShader.includes(tail))throw Error('Landing linen: missing common lighting pass')
 m.fragmentShader=m.fragmentShader.replace(tail,relief+'\n  '+tail)
 return m
}

function bind(mesh,closed){
 const g=mesh.geometry,{position:p,normal:n,uv,fold}=g.attributes
 const rest=p.clone(),norm=n.clone()
 let cols=1
 while(cols<p.count&&uv.getY(cols)===0)cols++
 function finish(){
  p.needsUpdate=true
  g.computeVertexNormals()
  if(closed){
   const a=vec(),b=vec()
   for(let i=0;i<n.count;i+=cols){
    const j=i+cols-1
    a.fromBufferAttribute(n,i).add(b.fromBufferAttribute(n,j)).normalize()
    n.setXYZ(i,a.x,a.y,a.z);n.setXYZ(j,a.x,a.y,a.z)
   }
  }
  g.computeBoundingSphere()
 }
 function restore(){
  p.array.set(rest.array);n.array.set(norm.array)
  p.needsUpdate=n.needsUpdate=true
  g.computeBoundingSphere()
 }
 return {p,n,rest,uv,fold,cols,finish,restore}
}

// Smooth front support of the actual curved pleats. Splat their depth with a
// slope penalty into each of the four adjoining cells, extend it over gaps,
// then sample continuously. The ribbons can lift free, but not enter the leg.
function support(){
 const nx=57,ny=66,pitch=36,depth=new Float32Array(nx*ny)
 const X=x=>sat((x+355)/pitch,0,nx-1.001),Y=y=>sat((y+3480)/pitch,0,ny-1.001)
 function fill(p){
  depth.fill(-2200)
  for(let i=0;i<p.count;i++){
   const a=X(p.getX(i)),b=Y(p.getY(i)),j=Math.floor(a),k=Math.floor(b),idx=j+k*nx
   const z=p.getZ(i),x=(a-j)*pitch,y=(b-k)*pitch
   depth[idx]=Math.max(depth[idx],z-x-y)
   depth[idx+1]=Math.max(depth[idx+1],z+x-y-pitch)
   depth[idx+nx]=Math.max(depth[idx+nx],z-x+y-pitch)
   depth[idx+nx+1]=Math.max(depth[idx+nx+1],z+x+y-2*pitch)
  }
  for(let i=0;i<depth.length;i++){
   if(i%nx)depth[i]=Math.max(depth[i],depth[i-1]-pitch)
   if(i>=nx)depth[i]=Math.max(depth[i],depth[i-nx]-pitch)
  }
  for(let i=depth.length-1;i>=0;i--){
   if(i%nx!==nx-1)depth[i]=Math.max(depth[i],depth[i+1]-pitch)
   if(i<depth.length-nx)depth[i]=Math.max(depth[i],depth[i+nx]-pitch)
  }
 }
 function at(x,y){
  const a=X(x),b=Y(y),i=Math.floor(a),j=Math.floor(b),d=j*nx+i
  return mix(mix(depth[d],depth[d+1],a-i),mix(depth[d+nx],depth[d+nx+1],a-i),b-j)
 }
 return {fill,at}
}

function fitLeg(leg,belt0){
 const {s,z,panel,flutter}=leg
 const cloth=bind(leg.trousers,true),shin=bind(leg.shin,true),silk=bind(leg.silk,false)
 const bands=leg.bands.map((o,i)=>({o,x:o.position.clone(),q:o.quaternion.clone(),i,
  wrap:i>0&&i<5?bind(o,true):null}))
 const tie=panel.position.clone(),front=support()
 const h0=vec(217,-1520,z*.102),k0=vec(642,-2523,z+192),ankle=vec(661,-3702,z)
 const L=h0.distanceTo(k0),M=ankle.distanceTo(k0),hip=h0.clone(),knee=k0.clone()
 const footAxis=k0.clone().sub(ankle).normalize(),femur=k0.clone().sub(h0).normalize()
 const upper=Q(),lower=Q(),belt=Q(),shift=vec(),turn=Q(),v=vec(),u=vec()
 function restore(){
  for(const obj of [cloth,shin,silk])obj.restore()
  for(const {o,x,q,wrap} of bands){o.position.copy(x);o.quaternion.copy(q);wrap?.restore()}
  panel.position.copy(tie);hip.copy(h0);knee.copy(k0);lower.identity();upper.identity()
 }
 function pose(t,load,sash,hips){
  const age=t-launch,land=t-touch,flight=sat(age/air),hang=sin(PI*flight)**2
  const pre=pulse(land,-.017,.114),kick=pulse(land,.121,.117)
  const delay=s>0?0:.031,brake=damp(land-delay,13.1,4.52)
  // Do not impart the pre-takeoff belt's decorative twist to the skeleton.
  const q=hips.quaternion
  belt.identity().slerp(turn.set(q.x,s*q.y,s*q.z,q.w),load)
  shift.copy(sash.position);shift.x*=s
  const carry=p=>p.sub(belt0).applyQuaternion(belt).add(shift)
  carry(hip.copy(h0))
  const axis=ankle.clone().sub(hip),d=axis.length()
  axis.divideScalar(d)
  const reach=(L*L-M*M+d*d)/(2*d),radius=Math.sqrt(Math.max(0,L*L-reach*reach))
  const angle=.417+.114*s+(s>0?.36:-.23)*hang+.151*pre+.079*kick-.118*brake
  const pole=femur.clone().projectOnPlane(axis).normalize()
  pole.lerp(u.set(sin(angle),0,cos(angle)).projectOnPlane(axis).normalize(),load).normalize()
  knee.copy(hip).addScaledVector(axis,reach).addScaledVector(pole,radius)
  lower.setFromUnitVectors(footAxis,u.copy(knee).sub(ankle).normalize())
  upper.setFromUnitVectors(femur,u.copy(knee).sub(hip).normalize())

  // The bottom row stays glued to the original foot. The wrap stack follows
  // a single tibia rather than six independently rotated bracelets.
  for(let i=0;i<shin.p.count;i++){
   v.fromBufferAttribute(shin.rest,i)
   turn.identity().slerp(lower,ease(-3702,-3470,v.y))
   v.sub(ankle).applyQuaternion(turn).add(ankle)
   shin.p.setXYZ(i,v.x,v.y,v.z)
  }
  shin.finish()
  for(const {o,x,q,i,wrap} of bands){
   o.position.copy(x).sub(ankle).applyQuaternion(lower).add(ankle)
   o.quaternion.multiplyQuaternions(lower,q)
   if(!wrap)continue
   for(let k=0;k<wrap.p.count;k++){
    const a=tau*(wrap.uv.getX(k)-.5),h=wrap.uv.getY(k)
    const fold=(4.7+1.9*kick)*sin(2*a+s*.62)+2.9*cos(5*a+1.83*h+i*.59)
    const puff=load*(3.1+fold*.53+4.5*sin(PI*h)+1.8*cos(a*3+.55*i))
    v.fromBufferAttribute(wrap.rest,k)
    wrap.p.setXYZ(k,v.x+puff*sin(a),v.y+load*(fold+2.8*(h-.5)),v.z+puff*cos(a))
   }
   wrap.finish()
  }

  // A rotation, not linear skinning, transports each ring. Blend at the knee
  // in the knee's frame; transfer to the pelvic frame above it. Angular waves
  // use integer harmonics so the UV seam remains watertight at every time.
  const crush=sat((L+M-d-53)/352)
  for(let i=0;i<cloth.p.count;i+=cloth.cols){
   const w=cloth.uv.getY(i),y=mix(-3165,-1491,w),low=y<-2180
   if(low)turn.copy(lower).slerp(upper,ease(-3010,-2180,y))
   else turn.copy(upper).slerp(belt,ease(-2180,-1694,y))
   const origin=low?k0:h0,target=low?knee:hip
   const free=load*ease(.011,.17,w)*ease(.876,.61,w)
   const onset=land-delay-.165*w
   const wave=damp(onset,22.4,6.21),gust=damp(age-.26*(1-w),10,3.71)
   const kneeW=pulse(w,.382,.158),above=pulse(w,.573,.24),below=pulse(w,.155,.103)
   const tuck=(29*crush+18*pre+34*wave)*kneeW
   const slack=13*hang+20*gust+14*above*brake+27*wave*below
   const back=(74*hang+49*gust-88*brake)*above
   const valley=.48*s+age*5.8-14*w
   for(let j=i;j<i+cloth.cols;j++){
    const a=tau*(cloth.uv.getX(j)-.5),x=sin(a),z=cos(a)
    const frontK=sat(.5+.5*(x*sin(angle)+z*cos(angle)))
    const r=free*(slack*(.77+.39*cos(3*a+valley))+
     tuck*(1.27*frontK+.88*(1-frontK)*cos(52*w+3*a-5*wave))+
     (9+13*crush)*sin(8*a+valley)*sin(2*a+7*w+1.7*s))
    v.fromBufferAttribute(cloth.rest,j).sub(origin)
    v.x+=r*x+free*(18*gust+26*brake)*below
    v.z+=r*z+free*back
    v.y+=free*(below*33*wave+above*(26*hang-35*brake)+tuck*.42*sin(3*a+valley))
    v.applyQuaternion(turn).add(target)
    cloth.p.setXYZ(j,v.x,v.y,v.z)
   }
  }
  cloth.finish()
  front.fill(cloth.p)
  // Bake the existing authored FOLD into this solve once, so clearance is
  // evaluated against the visible silk, not an invisible rest-state proxy.
  const fold=sat(flutter.value)
  flutter.value=0
  panel.position.copy(tie).lerp(carry(v.set(129,-1587,411)),load)
  const base=panel.quaternion.clone(),inv=base.clone().invert(),tieQ=belt.clone()
  for(let i=0;i<silk.p.count;i+=silk.cols){
   const h=1-silk.uv.getY(i),free=ease(.025,.87,h)
   const gust=damp(age-.31*h-delay,9.1,2.5),lag=damp(land-.19*h-delay,15.5,3.85)
   const settle=damp(land-.21*h-delay,21,4.8)
   const release=ease(.008,.173,h)
   turn.copy(base).slerp(tieQ,load*(1-ease(0,.45,h)))
   for(let j=i;j<i+silk.cols;j++){
    const x=silk.uv.getX(j)-.5,phase=10.1*h-9.7*age+s*.91+3*x
    v.fromBufferAttribute(silk.rest,j).lerp(u.fromBufferAttribute(silk.fold,j),fold)
    // Tight throat at the knot, a moving bias fold, then a turned, curling
    // free edge. Move across the grain, not by scaling a rigid ribbon.
    const lip=ease(.842,1,h),roll=.61*sin(phase-x*2.75)+.32*s+.76*lag
    v.x-=load*x*(70*ease(.29,0,h)+free*82*(1-cos(roll)))
    v.y+=load*lip*(48*x*roll+21*cos(7*x+.6*s)+19*sin(phase))
    v.z+=load*(free*139*x*sin(roll)+lip*43*sin(phase+1.4*s)+
      13*release*sin(10*x+1.46*phase)*sin(PI*h))
    v.applyQuaternion(turn).add(panel.position)
    v.x+=load*free*(76*hang+128*gust-119*lag+43*sin(phase)+64*pre)
    v.y+=load*free*(81*hang+102*gust-137*settle+22*cos(phase)-68*pre)
    v.z+=load*free*(148*hang+136*gust-182*lag+56*cos(phase)+47*pre)
    v.z=mix(v.z,softMax(v.z,front.at(v.x,v.y)+58,92),release*load)
    v.sub(panel.position).applyQuaternion(inv)
    silk.p.setXYZ(j,v.x,v.y,v.z)
   }
  }
  silk.finish()
 }
 return {pose,restore,s,z,hip,knee,ankle,h0,k0,L,M,lower,upper,cloth,shin,silk,front,panel,bands}
}

export function haunch(actor,sash,legs,wrap){
 const belt0=sash.position.clone(),sides=legs.map(l=>fitLeg(l,belt0))
 const waist=bind(wrap,true),v=vec()
 haunchData.set(actor,{sash,belt0,sides,waist})
 let active=false
 return (t,hips)=>{
  const load=ease(84.572,84.843,t)
  if(!load){
   if(active){sash.position.copy(belt0);waist.restore();for(const leg of sides)leg.restore()}
   active=false
   return
  }
  active=true
  const centre=belt0.clone().sub(pivot).applyQuaternion(hips.quaternion).add(hips.position)
  sash.position.copy(belt0).lerp(centre,load)
  sash.quaternion.slerp(hips.quaternion,load)
  const compression=sat((-1460-hips.position.y)/310),slip=damp(t-touch-.018,21.2,6.9)
  for(let i=0;i<waist.p.count;i++){
   const a=tau*(waist.uv.getX(i)-.5),w=waist.uv.getY(i),buckle=sin(a*2+.72)
   v.fromBufferAttribute(waist.rest,i)
   const boss=pulse(a,0,.361)*pulse(v.y,-67,113)
   const fold=sin(11.2*w+1.5*buckle)+.36*cos(17*w+3*a)
   const r=load*((8+4*compression)*fold+5*sin(a*4+.91)+4*cos(7*a-1.8*w)+
     compression*(5+7*buckle)+5*slip*sin(4*a+2*w)-18*boss)
   const y=load*((7+7*compression)*buckle+6*cos(6*a+4*w)-29*compression*(w-.5)+10*slip)
   waist.p.setXYZ(i,v.x+sin(a)*r,v.y+y,v.z+cos(a)*r)
  }
  waist.finish()
  for(const leg of sides)leg.pose(t,load,sash,hips)
 }
}
