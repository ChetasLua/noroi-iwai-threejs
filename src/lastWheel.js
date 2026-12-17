// A single signed arrival field in mm drives ignition and dissolution.
// A departing piece is sampled on a real moving triangle, not a cloud.
import {T,vec,cos,sin,random,ease,group,sat,tau} from './math.js'
import {ground} from './eclipse.js'
const start=85.938,rate=5817
export const front=(t)=>rate*(t-start)
export function debt(p,origin,t){
 const x=p.x-origin.x,y=p.y-origin.y,z=p.z-origin.z
 // Return through the contact patch. Without the upward wave the
 // last white silhouettes were a pair of disembodied feet.
 const floor=697+Math.max(0,p.y-ground)*.336
 return Math.min(Math.sqrt(.847*x*x+.876*y*y+.843*z*z)+.119*y,floor)
       +66*sin(.0111*x+.0141*y-.0063*z)+31*sin(.0223*y+.0177*z)
       +17*cos(.0571*x+.0332*z)-front(t)
}
const blaze=`
 if(clock>85.591 && clock<87.){
   vec3 d=world-breach;
   float r=length(d*vec3(.920326,.935949,.918151))+.119*d.y;
   float k=dot(d,vec3(.0111,.0141,-.0063));
   float floorEcho=697.+max(0.,world.y+855.)*.336;
   float signedR=min(r,floorEcho)+66.*sin(k)+31.*sin(.0223*d.y+.0177*d.z)
                 +17.*cos(.0571*d.x+.0332*d.z)-5817.*(clock-85.938);
   float rough=.49*noise(.0134*d.xy-.0072*d.zy)+.34*noise(.0332*d.xz+.0254*d.yy)+.17*noise(.1291*d.zy);
   float deep=signedR+157.*(rough-.5);
   if(deep<0.)discard;
   float wick=smoothstep(85.591,85.899,clock);
   float halo=1.-smoothstep(797.,2119.,r);
   float filament=d.y-.58*d.x+.63*d.z+66.*(rough-.5);
   float trace=wick*H(filament/(6.+wick*13.))*halo;
   float crease=H((filament-31.)/12.)*wick*halo;
   float glow=H(filament/131.)*wick*halo;
   vec3 air=vec3(.51,.831,1.64);
   vec3 gold=vec3(1.19,.282,.071);
   float temp=smoothstep(134.,2237.,d.y);
   col*=1.-.82*crease;
   col+=mix(gold,air,temp)*(.476*glow+1.6*trace);
   col+=vec3(1.,.98,.851)*trace;
   float curls=.45+.55*rough;
   float peak=H(deep/182.);
   float foot=H(deep/446.);
   vec3 pen=mix(air,vec3(1.26,.62,.135),smoothstep(-415.,415.,-d.y));
   col=col*(1.-.669*H((deep-199.)/89.))+
       pen*curls*(.39*foot+1.24*peak)+vec3(1.3,1.3,1.2)*H(deep/72.);
 }`
export function temper(actor){
 const hit={value:vec()},materials=new Set()
 const anchor='gl_FragColor=vec4(max(col,vec3(0.)),1.);'
 actor.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||materials.has(o.material))return
   const m=o.material
   if(!m.fragmentShader?.includes(anchor))return
   m.uniforms.breach=hit
   m.fragmentShader='uniform vec3 breach;\n'+m.fragmentShader.replace(anchor,blaze+'\n'+anchor)
   materials.add(m)
 })
 return {point:hit.value,materials}
}

// Surface area weighted sampling. The triangle id and barycentric weights
// stay fixed while the character moves. No time-varying random choices.
export function sampleShell(demon,count){
 const rnd=random(640930),batch=[]
 const X=vec(),Y=vec(),Z=vec()
 let area=0
 demon.actor.updateWorldMatrix(true,true)
 demon.actor.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material.transparent||!demon.breach.materials.has(o.material))return
   const {index,attributes:{position:V}}=o.geometry
   const N=index?index.count:V.count
   const map=new Float64Array(N/3),a=index?.array,base=area
   for(let i=0;i+2<N;i+=3){
      X.fromBufferAttribute(V,a?a[i]:i).applyMatrix4(o.matrixWorld)
      Y.fromBufferAttribute(V,a?a[i+1]:i+1).applyMatrix4(o.matrixWorld).sub(X)
      Z.fromBufferAttribute(V,a?a[i+2]:i+2).applyMatrix4(o.matrixWorld).sub(X)
      area+=Z.cross(Y).length()*.5
      map[i/3]=area
   }
   if(area>base)batch.push({map,a,V,o,area})
 })
 const list=[]
 let n=0
 for(let j=0;j<count;j++){
   const target=area*(j+rnd())/count
   while(n+1<batch.length&&batch[n].area<target)n++
   const {map,a,V,o}=batch[n]
   let lo=0,hi=map.length-1
   while(lo<hi){
     const mid=(lo+hi)>>>1
     if(map[mid]<target)lo=mid+1
     else hi=mid
   }
   const k=3*lo,b=Math.sqrt(rnd()),v=b*rnd()
   const ix=a?[a[k],a[k+1],a[k+2]]:[k,k+1,k+2]
   const scale=9+65*rnd()**5
   list.push({V,ix,o,weights:[1-b,b-v,v],seed:rnd(),angle:rnd(0,tau),W:scale,H:scale*rnd(.31,1.11),
     scatter:rnd(780,4957),twirl:rnd(-14,18),life:rnd(.339,.931),
     spot:vec(),pivot:vec(),old:vec(),velocity:vec(),stamp:Infinity,gain:0})
 }
 return {list,area,meshes:batch.length}
}
export function track(q,P){
 const a=q.V.array
 let x=0,y=0,z=0
 for(let k=0;k<3;k++){
   const i=q.ix[k]*3,w=q.weights[k]
   x+=a[i]*w;y+=a[i+1]*w;z+=a[i+2]*w
 }
 return P.set(x,y,z).applyMatrix4(q.o.matrixWorld)
}

// Animate only after the positive-to-negative transit. A clipped time
// interval at a cut cannot launch anything from outside the sculpture.
export function shedding(parent){
 const root=group(parent)
 const N=3912,frag=new T.OctahedronGeometry(1,0)
 const material=new T.ShaderMaterial({
   vertexShader:`
    varying vec3 tone,n;
    varying vec2 p;
    void main(){
      p=position.xy;
      tone=instanceColor;
      mat3 B=mat3(instanceMatrix);
      vec3 s=vec3(dot(B[0],B[0]),dot(B[1],B[1]),dot(B[2],B[2]));
      n=normalize(B*(normal/max(s,vec3(.0001))));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
     varying vec3 tone,n;
     varying vec2 p;
     void main(){
       float f=dot(n,vec3(.51,.81,.29));
       float b=smoothstep(.21,.29,f)+.71*smoothstep(.74,.77,f);
       float rim=smoothstep(.671,.834,abs(p.x)+abs(p.y));
       vec3 ink=mix(vec3(.023,.013,.038),tone,.46+.391*b);
       gl_FragColor=vec4(ink+vec3(.761,.287,.031)*rim*(.24+.26*b),1.);
     }`
 })
 const petals=new T.InstancedMesh(frag,material,N)
 petals.name='Relics of the eight lanterns'
 petals.frustumCulled=false
 petals.setColorAt(0,new T.Color())
 petals.instanceMatrix.setUsage(T.DynamicDrawUsage)
 petals.instanceColor.setUsage(T.DynamicDrawUsage)
 root.add(petals)
 let data=null,last=-1
 const test=vec(),prior=vec(),memory=vec(),light=new T.Color(),state=new T.Object3D()
 const gold=new T.Color(1.43,.697,.256),blue=new T.Color(.449,.869,1.373),night=new T.Color(.09,.063,.157)
 const warm=new T.Color(1.6,1.56,1.48)
 root.evaluate=(t,demon)=>{
    root.visible=true
    if(!data||last>t){
      data=sampleShell(demon,N)
      last=-1
    }
    if(last===t)return data
    demon.actor.updateWorldMatrix(true,true)
    const centre=demon.breach.point
    const dt=last>0?t-last:0
    petals.count=0
    data.detached=0;data.remaining=N
    let lastHit=-Infinity
    for(const q of data.list){
       if(q.stamp===Infinity){
          track(q,test)
          const here=debt(test,centre,t)
          if(here>0){
            q.gain=here;q.old.copy(test);continue
          }
          const weight=dt>0?sat(q.gain/Math.max(.0001,q.gain-here)):1.
          q.stamp=t-dt*(1.-weight)
          q.pivot.lerpVectors(q.old,test,weight)
          prior.subVectors(test,q.old).divideScalar(Math.max(.0001,dt)).clampLength(0,4400)
          const u=q.angle
          memory.subVectors(q.pivot,centre).normalize()
          q.velocity.copy(memory).multiplyScalar(q.scatter*.486)
          q.velocity.x+=(cos(u)-.337)*q.scatter
          q.velocity.z+=(sin(u)-.183)*q.scatter
          q.velocity.y+=q.scatter*(.77+sin(q.seed*10.7)*.678)+1154
          q.velocity.addScaledVector(prior,dt>0?.497:0)
          q.load=here
       }
       data.detached++;data.remaining--
       lastHit=Math.max(lastHit,q.stamp)
       const j=Math.max(0,t-q.stamp)
       if(j>q.life)continue
       const h=j/q.life
       const size=ease(-.024,.054,j)*ease(1,.517,h)
       const fall=(1.-Math.exp(-2.27*j))/2.27
       const lift=(1.-Math.exp(-5.44*j))/5.44
       state.position.copy(q.pivot).addScaledVector(q.velocity,fall)
       // A pressure plume turns into a rising thermal wake, while the
       // denser unlit core takes a shorter, lower trajectory.
       state.position.y+=(j-lift)*q.seed*2384-3027*j*j
       if(state.position.y<ground+size*q.W)continue
       q.spot.copy(state.position)
       const s=q.twirl*j
       state.rotation.set(.3*s+q.angle,-.86*s+6*q.seed,s*1.16)
       state.scale.set(q.H,.951*q.W,q.H*.273).multiplyScalar(size)
       if(q.seed>.857)state.scale.y*=1.76
       state.updateMatrix()
       const cool=ease(.021,.153,j)
       light.copy(q.pivot.y<centre.y-59?gold:blue)
       light.lerp(warm,.733*(1-cool))
       if(q.seed<.71)light.lerp(night,ease(.037,.144,j)*(.47+.53*ease(.712,.153,q.seed)))
       petals.setColorAt(petals.count,light)
       petals.setMatrixAt(petals.count++,state.matrix)
    }
    petals.instanceMatrix.needsUpdate=petals.instanceColor.needsUpdate=true
    data.live=petals.count;data.lastHit=lastHit
    last=t
    return data
 }
 return root
}
