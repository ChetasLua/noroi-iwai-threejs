// The shock expands in metres on a horizontal plane. Its signed age is
// shared by a curling sheet, lofted aggregate and short-lived filaments.
// Heavy particles land; the smaller glowing flecks burn out in the air.
import {T,vec,random,Quilt,tau,sin,cos,ease,group} from './math.js'
import {gate} from './eclipse.js'
import {radiusAt,rupture} from './rift.js'
const fields=`
 uniform float age,front;
 float h(vec2 p){
  vec3 q=fract(vec3(p.x,p.y,p.x)*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
 }
 float n(vec2 p){
  vec2 a=floor(p),d=fract(p);
  d=d*d*(3.-2.*d);
  return mix(mix(h(a),h(a+vec2(1.,0.)),d.x),mix(h(a+vec2(0.,1.)),h(a+1.),d.x),d.y);
 }
 float f(vec2 p){
  mat2 m=mat2(.777,.63,-.63,.777);
  float c=n(p);
  p=m*p*2.221+vec2(8.,7.);
  c+=.491*n(p);
  p=m*p*2.137+vec2(1.,6.);
  c+=.256*n(p);
  return .573*c;
 }
 float bell(float x){return exp(-x*x);}
`
function shell(root,U){
 const q=new Quilt()
 q.patch(523,39,(u,v)=>[vec(cos(tau*u),v,sin(tau*u))])
 const sheet=q.mesh(root,new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:U,depthWrite:false,transparent:true,
  vertexShader:fields+`
   varying vec4 facet;
   varying vec3 band;
   void main(){
    vec2 x=position.xz;
    float v=position.y;
    float lift=smoothstep(.001,.227,age);
    float tooth=f(27.*x+age*.86);
    float billow=f(9.*x-age*.719);
    float gas=f(61.*x-vec2(1.72,-1.16)*v+2.*age);
    float fold=.64*billow+.36*tooth+.28*(gas-.47);
    float crack=.247*(tooth-.47)+.633*(billow-.47)+.12*(gas-.47);
    float crest=.26+lift*(.419+.237*front);
    float angle=1.792*v+1.51*(fold-.541);
    float radial=front+crest*crack-.053+crest*(.84*sin(angle)-1.078*v-.086);
    float stripe=tooth+.18*billow;
    float y=.008+(.13+lift*.49+front*.043)*(v*(.436+fold)+1.351*pow(fold,3.)*v);
    y+=.143*crest*sin(1.352*v*3.1416)*v;
    vec2 dir=normalize(x+vec2(x.y,-x.x)*.027*v*billow);
    vec3 point=vec3(radial*dir.x,y,radial*dir.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(point*1000.,1.);
    facet=vec4(x,v,gas);
    band=vec3(stripe,fold,radial);
   }`,
  fragmentShader:fields+`
   varying vec4 facet;
   varying vec3 band;
   void main(){
     float v=facet.z;
     vec2 p=facet.xy*(24.+1.84*front);
     vec2 d=vec2(facet.y,-facet.x);
     vec2 flow=p+facet.xy*(1.67*v-1.869*age)+d*(1.89*v+.34*band.x);
     float a=f(flow),b=f(2.71*flow+vec2(1.091,-1.36)*age+6.7*a);
     float residue=band.y+.561*a+.31*b;
     float depth=(residue-.821)*1.7+.759-1.09*v+.054*sin(8.*v+21.*b);
     float edge=bell((depth-.169)/.117);
     float alpha=smoothstep(-.097,.246,depth)*(1.-smoothstep(.42,1.,v));
     alpha*=smoothstep(.015,.189,band.z)*smoothstep(.002,.061,age);
     float bright=.796*bell((v-.083)/.214)+.297*(1.-v)+.64*edge;
     float mag=clamp(bright*(.773+.49*a)+.811*(b-.5),0.,1.22);
     vec3 dark=vec3(.119,.046,.102)+vec3(.318,.142,.086)*a;
     vec3 c=mix(dark,vec3(1.25,.11,.038),smoothstep(.251,.802,mag));
     c+=vec3(.994,.627,.18)*smoothstep(.599,1.17,mag);
     c+=vec3(.22,.179,.112)*bell((v+.136*b-.216)/.036);
     gl_FragColor=vec4(c,alpha*(1.-smoothstep(1.31,2.49,age))*(.598+.169*a+.134*edge));
   }`
 }))
 sheet.name='Swept ash';sheet.renderOrder=4;sheet.frustumCulled=false;sheet.material.forceSinglePass=true
 // Torn incandescent strips that hug the rolling lip of the updraught.
 const flare=new Quilt(),r=random(1377)
 for(let k=0;k<94;k++){
   const theta=r(0,tau),span=r(.104,.769),seed=r(.03,.98)
   flare.patch(1,83,(u,v)=>[vec(theta+v*span,seed,k),[u,v,span,theta]])
 }
 const flame=flare.mesh(root,new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:U,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:fields+`
   attribute vec4 tag;
   varying float lum;
   varying float tint;
   void main(){
    float u=tag.x,v=tag.y,s=position.y;
    float a=position.x+age*(.067+.154*s);
    float rise=smoothstep(.03,.531,age);
    vec2 D=vec2(cos(a),sin(a));
    float f0=n(6.47*D-1.11*age+2.737*s);
    float f1=n(14.143*D+.83*age+position.z);
    float m=(.17+rise)*(.379+.066*front);
    float off=.273*front*(s-.47)-.31*m+.62*m*(f0-.417+.38*(f1-.51));
    float end=sin(3.14159265*v);
    float w=(.006+.021*s+.011*f0)*(.173+rise)*(.64+front*.078)*end;
    float radius=front+off+(u-.5)*w;
    float y=.016+(.037+rise+.107*front)*(.036+.41*s*s*f0+.192*f1)*end;
    y+=.86*(u-.5)*w;
    vec3 p=vec3(D.x*radius,y,D.y*radius);
    lum=smoothstep(.019,.217,age)*(1.-smoothstep(1.331,2.162,age))*end*(.213+.492*f1)*smoothstep(.295,.521,f0+.168*sin(v*12.+age*3.33));
    tint=.538*s+.679*f1;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p*1000.,1.);
   }`,fragmentShader:`
   varying float lum;
   varying float tint;
   void main(){
    vec3 c=mix(vec3(1.02,.064,.013),vec3(1.628,1.067,.547),smoothstep(.386,1.11,tint));
    gl_FragColor=vec4(c,lum);
   }`
 }))
 flame.frustumCulled=false;flame.material.forceSinglePass=true
 flame.name='Fire riding the front';flame.renderOrder=6
}
// Solve age directly; randomising age would lift stones before the flash.
export function arrival(r){
 let lo=0,hi=3
 for(let i=0;i<26;i++){
   const mid=(lo+hi)*.5
   if(radiusAt(mid)<r)lo=mid
   else hi=mid
 }
 return hi
}
export function spall(id){
 const R=random(917+319*id),sides=4+id%4,rings=[]
 const skew=R(-.3,.22)
 for(let i=0;i<sides;i++){
   const a=tau*(i+R(-.252,.252))/sides
   const r=R(.73,1.32),x=cos(a)*r,z=sin(a)*r
   const upper=R(.52,.94),lower=R(.52,.919)
   rings.push([vec(x*lower+skew,-1,z*lower),vec(x,R(-.47,.29),z),vec(x*upper,R(.53,1.),z*upper)])
 }
 const vertices=[],edges=[]
 function face(a,b,c){
   vertices.push(...a.toArray(),...b.toArray(),...c.toArray())
   edges.push(1,0,0,0,1,0,0,0,1)
 }
 for(let i=0;i<sides;i++){
   const a=rings[i],b=rings[(i+1)%sides]
   for(let j=0;j<2;j++){
     face(a[j],a[j+1],b[j]);face(a[j+1],b[j+1],b[j])
   }
   face(vec(skew,-1,0),a[0],b[0])
   face(vec(0,1,0),b[2],a[2])
 }
 return {vertices,edges,support:rings.flat().concat([vec(0,1,0)])}
}
const cuts=Array.from({length:11},(_,k)=>spall(k))
export function quarry(){
 const R=random(144009)
 const rubble=[]
 for(let i=0;i<1826;i++){
   const a=R(0,tau),r=R(1.583,16.827)
   const coarse=R()**3
   const gx=(gate.x+59.753)*.001,gz=(gate.z-982.9)*.001
   if(Math.hypot(r*cos(a)-gx,r*sin(a)-gz)<1.95)continue
   if(R()>.743+.191*cos(4*a+.22*r)+.17*sin(9*a+r*.51))continue
   const w=R(.006,.037)+coarse*(.043+.0043*r)
   const launch=arrival(r)+R(.014,.041)
   const scale=vec(w*(1.07+R()*.81),w*R(.317,.701),w*R(.59,1.4))
   const shape=rubble.length%cuts.length
   const keep=1.-.342*ease(.41,.97,sin(a))*(1.-ease(2.32,5.7,r))
   rubble.push({a,r,launch,scale,shape,support:cuts[shape].support,tilt:R(-.21,.21),spin:R(-13.29,12.87),vy:(R(1.39,6.36)-1.18*coarse)*keep,
     vr:R(.79,3.48)-.36*coarse,drag:R(.72,1.81),bounce:R(.156,.393)})
 }
 return rubble
}
export function flight(t,item,out){
 const {a,r,launch,scale,tilt,spin,vy,vr,drag,bounce}=item
 let time=t-launch
 if(time<=0)return false
 const nominal=2*vy/9.81
 const airborne=nominal*(1+bounce+bounce*bounce)
 const tt=Math.min(time,airborne)
 let u=tt,s=vy
 for(let j=0;u>nominal*s/vy+1e-8&&j<2;j++){
   u-=2*s/9.81;s*=bounce
 }
 const y=Math.max(0,u*(s-4.905*u))
 const size=ease(0,.079,time)
 const x=r+vr*(1-Math.exp(-tt*drag))/drag
 const angle=a+.09*tilt*tt
 const e=.297*(1.-ease(nominal*.92,airborne+.04,time))
 const spinTime=Math.min(nominal,tt)
 const roll=tilt+spinTime*spin
 out.rotation.set(roll*e,angle+roll*.91,2.42*e*sin(roll))
 out.scale.copy(scale).multiplyScalar(1000*size)
 out.position.set(1000*x*cos(angle),1000*y,1000*x*sin(angle))
 out.updateMatrix()
 // Test the actual fractured shape, not a cuboidal proxy.
 const m=out.matrix.elements
 let low=0
 for(const p of item.support)low=Math.min(low,p.x*m[1]+p.y*m[5]+p.z*m[9])
 m[13]-=low
 if(item.source){
   m[12]+=item.source.x
   m[14]+=item.source.z
 }
 return true
}
export function aggregate(root,U,list=quarry()){
 const s=new T.Object3D()
 const chip=new T.ShaderMaterial({
  uniforms:U,
  vertexShader:`
   attribute vec3 margin;
   varying vec3 dir,at,local;
   void main(){
     vec4 p=instanceMatrix*vec4(position,1.);
     mat3 L=mat3(instanceMatrix);
     vec3 d=vec3(dot(L[0],L[0]),dot(L[1],L[1]),dot(L[2],L[2]));
     dir=normalize(L*(normal/max(d,vec3(.0001))));
     at=p.xyz*.001;
     local=margin;
     gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,
  fragmentShader:fields+`
   varying vec3 dir,at,local;
   void main(){
     vec3 D=normalize(vec3(-at.x,.12,-at.z));
     vec3 N=normalize(dir);
     float a=dot(D,N);
     vec3 xyz=abs(local);
     vec3 lines=smoothstep(vec3(0.),fwidth(local)*.639,xyz);
     float edge=1.-min(min(lines.x,lines.y),lines.z);
     float light=clamp(dot(vec3(-.23,.81,-.34),N),0.,1.);
     float red=bell((length(at.xz)-front)/1.77);
     float ash=f(at.xy*15.7+at.z*9.71);
     vec3 c=vec3(.081,.039,.086)+vec3(.31,.203,.17)*light*(.733+.77*(ash-.49));
     c+=vec3(.89,.134,.064)*red*(.058+.719*max(-a,0.)+.113*edge);
     c+=vec3(.63,.261,.101)*edge*(.137+.142*light+.531*red*max(-a,.17));
     c*=.5+.5*smoothstep(.0,.071,at.y);
     gl_FragColor=vec4(c,1.);
   }`
 })
 const meshes=cuts.map(({vertices,edges},i)=>{
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
   geo.setAttribute('margin',new T.Float32BufferAttribute(edges,3));geo.computeVertexNormals()
   const mesh=new T.InstancedMesh(geo,chip,Math.ceil(list.length/cuts.length))
   mesh.name='Lofted aggregate '+i;mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   root.add(mesh);return mesh
 })
 const shade=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   varying vec2 on;
   varying float cover;
   void main(){
    vec3 p=instanceMatrix[3].xyz;
    vec2 u=normalize(p.xz+vec2(.1));
    float size=length(instanceMatrix[0].xyz);
    float slack=.272*p.y;
    vec2 ground=p.xz+(size*1.211+slack*.31)*vec2(u.y,-u.x)*position.x;
    ground+=(position.y*(size*1.412+slack)-slack)*u;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(ground.x,4.,ground.y,1.);
    on=position.xy;
    cover=clamp(size/(.24+size+slack*1.598),0.,1.);
   }`,fragmentShader:`
   varying vec2 on;
   varying float cover;
   void main(){
    gl_FragColor=vec4(.031,.002,.059,.534*cover*(1.-smoothstep(.043,.958,dot(on,on))));
   }`
 }),list.length)
 shade.name='Cast umbrae';shade.frustumCulled=false;shade.material.forceSinglePass=true
 shade.renderOrder=2;root.add(shade)
 return t=>{
   for(const mesh of meshes)mesh.count=0
   shade.count=0
   for(const item of list)if(flight(t,item,s)){
     const mesh=meshes[item.shape]
     mesh.setMatrixAt(mesh.count++,s.matrix)
     shade.setMatrixAt(shade.count++,s.matrix)
   }
   for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true
   shade.instanceMatrix.needsUpdate=true
 }
}
function fan(root,U){
 const R=random(18277),q=new Quilt()
 for(let i=0;i<2163;i++){
  const a=R(0,tau),r=i<318?0:R(.096,16.6)
  const start=arrival(r)+R(0,r===0?.018:.121)
  const v=R(.11,1),w=R(.02,1)
  q.patch(1,3,(x,y)=>[vec(a,r,start),[x,y,v,w]])
 }
 const sparks=q.mesh(root,new T.ShaderMaterial({
  uniforms:U,side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:fields+`
   attribute vec4 tag;
   varying float heat,thick;
   void main(){
    float power=tag.z;
    float duration=.137+.79*tag.w;
    float dt=age-position.z;
    float u=clamp(dt/duration,0.,1.);
    float elapsed=max(0.,dt-tag.y*(.009+.051*power));
    float radial=position.y+elapsed*(1.82+power*6.79)/(1.+elapsed*1.84);
    float alt=elapsed*(.361+6.32*tag.w-4.905*elapsed);
    float a=position.x+.137*elapsed*tag.w;
    float width=(.002+.013*power*tag.w)*(.814+.041*front);
    vec3 p=vec3(cos(a)*radial,.013+alt,sin(a)*radial);
    vec4 view=modelViewMatrix*vec4(p*1000.,1.);
    vec3 dir=mat3(modelViewMatrix)*vec3(cos(a),tag.w-.813*elapsed,sin(a));
    view.xy+=normalize(vec2(-dir.y,dir.x)+.0001)*(tag.x-.5)*width*1000.;
    heat=(1.-smoothstep(1.929,2.53,age))*(1.-u)*(.8+.28*tag.w)*(1.-.934*tag.y)*step(0.,dt);
    thick=power*(1.-u);
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`
    varying float heat,thick;
    void main(){
     vec3 c=mix(vec3(1.327,.122,.025),vec3(1.631,1.124,.417),thick);
     gl_FragColor=vec4(c,heat);
    }`
 }))
 sparks.name='Ballistic cinders';sparks.frustumCulled=false;sparks.renderOrder=7
 sparks.material.forceSinglePass=true
}
export function fracture(parent){
 const root=group(parent),U={age:{value:0},front:{value:0}}
 root.name='The street answers'
 shell(root,U)
 const fall=aggregate(root,U)
 fan(root,U)
 root.break=(t,origin)=>{
   const age=t-rupture
   root.visible=age>=0;root.position.set(origin.x,-855,origin.z)
   U.age.value=age;U.front.value=radiusAt(age)
   for(const o of root.children)if(!o.isInstancedMesh)o.visible=age<2.537
   fall(age)
 }
 return root
}
