// Burning crossing. Positions in mm above the crossing's -855 asphalt, +Z into
// the dolly lane. Keep the floor of the fight and the space above it open.
import {promenade} from './promenade.js'
import {T,vec,add,group,data,sin,cos,tau,random} from '../math.js'

export const active=(t,{place,street,weather})=>street==='ruin'||street==='fire'

// Pockets of heat in the fallen deck. x, z, size, rise of the exhaust.
// The hot rocks, reflections, updrafts and flying coals share these origins.
const vents=[
 [-8620,-3450,.73,6400],[-6240,-5270,1.1,9350],[-2450,-6490,.75,5410],
 [470,-6970,.53,3560],[3650,-6180,.93,7170],[7270,-6420,1.18,10100],
 [7730,-3090,.73,4800],[-10623,4361,.731,7260],[-5406,11104,.824,8327],
 [777,11729,1.162,9478],[5831,10931,.857,7446],[9693,6618,.957,9605],[10427,1753,.68,6419]
]
const iron=0x494657, tar=0x252337, tile=0xafa6ae, stone=0x736976, rust=0x77444a
const front=vec(0,0,1),up=vec(0,1,0)
const offset=(p,a,d)=>p.clone().addScaledVector(a,d)
const between=(a,b,f)=>a.clone().lerp(b,f)

// One flat-shaded batch. Keep separate face coordinates for the inked cut
// edges; no silhouette shells, texture lookups or per-fragment decal meshes.
class Salvage{
 constructor(){this.p=[];this.col=[];this.uv=[];this.ix=[]}
 face(c,a,b,d,e,kind=0){
  const i=this.p.length/3
  for(const p of e?[a,b,d,e]:[a,b,d]){
   this.p.push(p.x,p.y,p.z)
   this.col.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255,kind)
  }
  if(e){
   this.uv.push(0,0,1,0,1,1,0,1)
   this.ix.push(i,i+1,i+2,i,i+2,i+3)
  }else{
   this.uv.push(.5,.5,.5,.5,.5,.5)
   this.ix.push(i,i+1,i+2)
  }
 }
 beam(a,b,w,d,c=iron,kind=1,axis=front){
  const x=b.clone().sub(a).normalize()
  const y=vec().crossVectors(Math.abs(x.dot(axis))>.992?up:axis,x).normalize()
  const z=vec().crossVectors(x,y).multiplyScalar(d*.5)
  y.multiplyScalar(w*.5)
  const rim=p=>[[-1,1],[1,1],[1,-1],[-1,-1]].map(([s,t])=>offset(offset(p,y,s),z,t))
  const l=rim(a),r=rim(b)
  for(let i=0;i<4;i++){
   let j=(i+1)%4
   this.face(c,l[i],r[i],r[j],l[j],kind)
  }
  this.face(c,l[0],l[1],l[2],l[3],kind)
  this.face(c,r[3],r[2],r[1],r[0],kind)
 }
 cable(points,w=24,c=tar,kind=1){
  for(let i=1;i<points.length;i++)this.beam(points[i-1],points[i],w,w,c,kind)
 }
 // Irregular, sloping clasts with fresh exposed fracture planes.
 spall(r,p,x,y,z,angle,c){
  const n=Math.floor(r(4,8)),lo=[],hi=[],cap=vec(p.x,p.y+y,p.z)
  const tilt=r(-.56,.56),dx=r(-.27,.27),dz=r(-.24,.24)
  for(let i=0;i<n;i++){
   const a=(i+r(-.18,.18))*tau/n,f=r(.79,1.18),s=r(.38,1.04)
   const u=cos(a)*x*f,v=sin(a)*z*f
   const pt=(u,h,v)=>vec(p.x+u*cos(angle)-v*sin(angle),p.y+h,p.z+u*sin(angle)+v*cos(angle))
   lo.push(pt(u,0,v))
   hi.push(pt(u*s+x*dx,y*(1+cos(a)*tilt+r(-.22,.1)),v*s+z*dz))
  }
  for(let i=0;i<n;i++){
   const j=(i+1)%n
   this.face(c,lo[i],hi[i],hi[j],lo[j])
   this.face(c,hi[j],hi[i],cap)
   this.face(tar,lo[i],lo[j],p)
  }
 }
 geometry(){
  const g=new T.BufferGeometry()
  data(g,'position',this.p);data(g,'uv',this.uv,2);data(g,'paint',this.col,4)
  g.setIndex(this.ix);g.computeVertexNormals()
  return g
 }
}

// The span has sheared at both bearings. A short lip hangs on the west
// pier. Across the gap the long leaf has slid down almost to grade.
function footbridge(b,s,r){
 const west=s<0
 const end=west?vec(-5950,4580,-9790):vec(3680,1080,-9070)
 const heel=west?vec(-11180,5680,-10800):vec(10100,5370,-11180)
 const run=end.clone().sub(heel).normalize(),length=heel.distanceTo(end)
 const side=vec().crossVectors(run,up).normalize().multiplyScalar(-s)
 const rise=vec().crossVectors(side,run).multiplyScalar(-s)
 const pt=(u,h=0,z=0)=>offset(offset(offset(heel,run,u),rise,h),side,z)
 const bar=(a,d,w,h,c=iron,k=1)=>b.beam(pt(...a),pt(...d),w,h,c,k,side)
 const deck=(u,h,z,x,y,d,c,k)=>bar([u,h,z],[x,h,z],y,d,c,k)
 const base=vec(heel.x+s*570,-52,heel.z+165)
 const neck=offset(heel,up,-885)
 b.beam(base,neck,929,1470,stone,0)
 b.beam(offset(base,front,726),offset(neck,front,726),437,123,iron)
 b.beam(offset(neck,front,-1270),offset(neck,front,1270),1480,421,stone,0,up)
 for(const sign of [-1,1]){
  const z=sign*863
  // Web, flanges and riveted stiffeners are separate volumes.
  const e=length+r(-312,253)
  deck(-2070,-506,z,e,513,125,iron)
  for(const y of [-788,-227])deck(-2070,y,z,e+r(-90,143),76,353,tile)
  for(let i=-1290;i<e-200;i+=1210){
   bar([i,-772,z],[i,-257,z],77,300,rust)
   for(const y of [-646,-372])deck(i-35,y,z+sign*153,i+35,65,28,tile)
  }
  bar([e-185,-677,z],[e+372,-942,z-sign*179],64,167,iron)
 }
 // Broken fingers of concrete, tile nosing, cranked reinforcing bar.
 for(let i=0;i<7;i++){
  const z=(i-3)*374,e=length+r(-271,243)
  deck(-2030,-88,z,e,219,375,stone,0)
  if(i%2===0)deck(e-197,-108,z,e+104,141,235,tile,0)
  const bend=r(-498,160)
  b.cable([pt(e-70,-100,z),pt(e+150,-95,z),pt(e+r(395,740),bend,z+r(-80,75))],31,rust)
 }
 for(let i=-1760;i<length-477;i+=1181)
  deck(i,11,1283,i+1159,238,144,i<length-1450?tile:stone,0)
 // Buckled double handrail; the last post folds away from the blast.
 for(const sign of [-1,1]){
  const near=sign===1,z=sign*1239,n=west?5:7
  const rail=(i,y)=>{
   const bend=Math.max(0,i-(n-3))**2
   return pt(-1630+1260*i+y*bend*(near?118:-72),y*(1040-111*bend),z+sign*y*bend*146)
  }
  for(let i=0;i<=n;i++){
   b.beam(rail(i,0),rail(i,1),79,85,tile)
   if(i===n)break
   for(const y of [.44,.99])b.beam(rail(i,y),rail(i+1,y),55,58,tile)
   for(let k=1;k<4;k++){
    const at=y=>between(rail(i,y),rail(i+1,y),k/4)
    b.beam(at(.07),at(.45),33,31,iron)
   }
  }
 }
 // Service lines in a heavy sag below the deck, then torn free.
 for(let k=0;k<3;k++){
  const cable=[],z=954+k*117
  for(let i=0;i<=12;i++){
   const u=i/12
   cable.push(pt(length*(.04+u*.81),-762-(414+k*230)*4*u*(1-u),z))
  }
  cable.push(pt(length-67,-1124,z+173),pt(length+93,-1357-k*163,z+117))
  if(west)cable.push(pt(length-145,-2061-k*241,z+61),pt(length+195,-2262-k*216,z))
  b.cable(cable,30+k*7,k===0?iron:tar,west?4:1)
 }
 if(!west){
  // Remnant of an overhead direction sign: bent blue enamel, border, fork.
  const p=(x,y,z=0)=>pt(1710+x,y-453,z+1456)
  const sign=(a,d,w,c,h=31,z=129)=>b.beam(p(...a,z),p(...d,z),w,h,c,1,side)
  for(const x of [-910,910])sign([x,469],[x,-502],94,iron,326,-186)
  sign([-1330,0],[1330,0],1090,tile,174,0)
  sign([-1287,0],[1287,0],1007,0x30466e,40,103)
  for(const [a,d] of [[[-90,-365],[-90,326]],[[-90,343],[-297,134]],[[-90,343],[123,134]],[[-90,-137],[226,144]],[[222,144],[700,144]],[[700,144],[527,291]],[[700,144],[527,2]]])
   sign(a,d,80,0xe4dcd3)
  for(let i=0;i<3;i++)sign([-1101,i*135-143],[-661,i*135-143],56,tile)
 }
}

// The old three-aspect signal, bent at the service hatch. A hood is gone,
// one lens is smashed; only the stop lamp is still running on the feed.
function signal(b){
 const foot=vec(-5910,-24,-6540),hinge=vec(-5740,1158,-6530),head=vec(-5250,3790,-6790)
 b.beam(foot,hinge,237,217,iron)
 b.beam(hinge,head,143,149,iron)
 const mast=(f,g,w,c)=>b.beam(between(foot,hinge,f),between(foot,hinge,g),w,w,c)
 mast(0,.23,380,tar);mast(.22,.3,330,tile);mast(.76,.9,272,rust)
 for(let i=0;i<3;i++)mast(.34+.13*i,.4+.13*i,253,0xca9059)
 const spine=vec(.936,-.326,.135).normalize(),vertical=vec().crossVectors(front,spine).normalize()
 const face=vec().crossVectors(spine,vertical)
 const pt=(u,v,z=0)=>offset(offset(offset(head,spine,u),vertical,v),face,z)
 const bar=(a,d,w,h,c,k=1)=>b.beam(pt(...a),pt(...d),w,h,c,k,face)
 bar([-94,0,0],[2080,0,0],112,113,iron)
 bar([24,-460,0],[814,0,0],78,82,iron)
 bar([549,-193,153],[2179,-193,153],660,277,tar)
 bar([597,-193,312],[2133,-193,312],565,64,iron)
 for(let i=0;i<3;i++){
  const x=884+i*482
  const ring=(a,r,z)=>pt(x+cos(a)*r,-182+sin(a)*r,z)
  for(let j=0;j<14;j++){
   const a=tau*j/14,d=tau*(j+1)/14
   b.face(tar,ring(a,207,346),ring(d,207,346),ring(d,189,398),ring(a,189,398),1)
   if(i!==0||j%4!==1)
    b.face(i===2?0xff3823:0x262033,ring(a,187,395),ring(d,187,395),pt(x,-182,426),null,i===2?2:1)
   if(i!==1&&j<7)
    b.face(iron,ring(a,211,346),ring(d,211,346),ring(d,218,478),ring(a,218,478),1)
  }
 }
 for(let k=0;k<2;k++){
  const p=[]
  for(let j=0;j<=12;j++){
   const u=j/12
   p.push(pt(-24+u*(1303+180*k),-319-(670+147*k)*4*u*(1-u),193*k-99))
  }
  b.cable(p,26+k*11)
 }
 b.cable([pt(2055,-401,0),pt(2189,-667,0),pt(2046,-1254,85),pt(2094,-1471,161)],27,tar,5)
 return pt(1848,-182,426).multiplyScalar(.001)
}

// Knuckles of crushed guardrail, displaced curb blocks and cast-off aggregate.
function wreckage(b,r,stains){
 for(const [x,z,angle,h] of [[-9380,-3400,.73,810],[-5620,-6660,-.27,440],
   [-2880,-8620,-.23,584],[1720,-7570,-.44,709],[6610,-6310,.77,948],[9360,-790,1.47,680]]){
  const dir=vec(cos(angle),0,sin(angle)),normal=vec(-dir.z,0,dir.x)
  const p=(a,b,c)=>offset(offset(vec(x,b,z),dir,a),normal,c)
  const post=(i,u)=>p(1060*i+(i===1?441:-188)*u,(h+101-(i+1)**2*141)*u,194*u-248*i*i)
  for(let i=-1;i<=1;i++){
   b.beam(post(i,0),post(i,1),91,95,iron)
   if(i===1)break
   for(const t of [.42,.938]){
    let a=post(i,t),d=post(i+1,t),q=offset(between(a,d,.54),normal,i===0?246:41)
    q.y-=i===0?178:40
    b.beam(a,q,87,88,tile);b.beam(q,d,87,88,tile)
   }
  }
  for(let j=0;j<5;j++){
   const start=j*583-1610
   b.beam(p(start,83,r(2,142)),p(start+559,r(40,172),r(75,217)),198,333,stone,0)
  }
  stains.push([x,z,2170,986])
 }
 // Slabs wedged under the broken deck end, with straps projecting from the cuts.
 for(const [x,z,height,lean] of [[-7830,-5850,1957,823],[-6610,-9200,1660,-437],
   [-3626,-8260,982,594],[4210,-8020,1296,-665],[6403,-7344,1560,1068],[8260,-4620,1130,-744]]){
  const origin=vec(x,-220,z),end=vec(x+lean,height,z-462)
  const shaft=end.clone().sub(origin).normalize()
  const across=vec().crossVectors(shaft,front).normalize()
  // Spalled columns: step the broken crown back from the dressed face.
  b.beam(origin,offset(end,shaft,-240),731,1024,stone,0)
  const cap=offset(end,shaft,-288)
  b.beam(offset(cap,across,131),offset(end,across,147),421,868,stone,0)
  b.beam(offset(cap,across,-138),offset(offset(end,shaft,-104),across,-204),278,601,tile,0)
  for(const n of [-1,1]){
   const p=offset(offset(end,front,334*n),across,116)
   b.cable([offset(p,up,-180),offset(p,up,235),offset(offset(p,up,376),vec(1,0,0),r(-235,291))],41,rust)
  }
  stains.push([x,z,1490,1280])
 }
 for(const [x,z,w] of [[-8900,-4510,1.1],[-7430,-7570,1.65],[-5530,-6120,.91],
   [-3640,-7690,1.2],[-1870,-7380,.61],[-380,-8040,.62],[2290,-7970,.86],
   [4550,-7500,1.57],[6280,-6540,1.18],[7990,-4300,1.5],[9100,-1830,.94]]){
  stains.push([x,z,2300*w,1600*w])
  for(let i=0;i<29;i++){
   const a=r(0,tau),d=r(0,1),f=(1-d)*w
   const p=vec(x+cos(a)*d*2450*w,-12,z+sin(a)*d*1470*w)
   const l=r(112,794)*f+46
   b.spall(r,p,l,l*r(.39,1.39),l*r(.37,1.1),a+r(-1.3,1.3),[tar,iron,stone,0x615760,0x917578][i%5])
  }
 }
 // Blast spray: let the fragments diminish toward the clean action lane.
 for(let j=0;j<286;j++){
  const s=j%2?1:-1,x=r(260,9280)*s,z=r(-6370,-1480)
  if(Math.abs(x)<4250&&z>-5820)continue
  const l=17+146*r()**3
  b.spall(r,vec(x,-5,z),l,l*r(.35,.94),l*r(.37,1),r(0,tau),j%3===1?iron:tar)
  if(l>74)stains.push([x,z,l*2.2,l*1.8])
 }
 for(const [x,z,s] of vents){
  for(let i=0;i<28;i++){
   const a=r(0,tau),rad=r(30,838)*s,p=vec(x+cos(a)*rad,9,z+sin(a)*rad*.58)
   const d=vec(r(38,192)*cos(a),r(14,87),r(57,191)*sin(a))
   b.beam(p,p.clone().add(d),r(24,57),75,i%3===1?0xfd491a:tar,i%3===1?3:0)
  }
 }
}

const weatherGL=/* glsl */`
 uniform float clock,fire,heat,exposure;
 uniform vec4 hearth[${vents.length}];
`
const brush=/* glsl */`
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.131,.097,.117));
  q+=dot(q,q.zxy+31.29);
  return fract((q.x+q.y)*q.z);
 }
 float wash(vec2 p){
  vec2 u=fract(p);u=u*u*(3.-2.*u);p=floor(p);
  return mix(mix(hash(p),hash(p+vec2(1.,0.)),u.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),u.x),u.y);
 }
`
const salvageV=weatherGL+/* glsl */`
 attribute vec4 paint;
 varying vec4 coat;
 varying vec2 st;
 varying vec3 p,n;
 void main(){
  vec3 pos=position;
  n=normal;st=uv;coat=paint;
  // Only the snapped ends sway. The web, rail and fasteners stay still.
  if(paint.a>3.5){
   float loose=clamp(((paint.a>4.5?2730.:3710.)-pos.y)*.00095,0.,1.);
   float phase=clock*2.19+pos.z*.0014;
   pos.xz+=loose*loose*vec2(75.*sin(phase)+33.*sin(clock*.68),57.*cos(phase*.84));
   coat.a=1.;
  }
  p=pos*.001;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
 }
`
const salvageF=weatherGL+brush+/* glsl */`
 uniform vec3 lamp;
 varying vec4 coat;
 varying vec2 st;
 varying vec3 p,n;
 void main(){
  vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec3 eye=cameraPosition*.001+vec3(0.,.855,0.)-p;
  vec3 V=normalize(eye),R=reflect(-V,N);
  vec2 q=p.xy+vec2(.65,-.76)*p.z;
  float ash=wash(q*1.87)+.46*wash(q*6.2)+.21*wash(q*18.);
  float tracks=wash(q*vec2(14.,1.18));
  float charred=smoothstep(.71,.98,ash+.17*tracks);
  vec2 lines=min(st,1.-st)/max(fwidth(st),vec2(.0001));
  float rim=1.-smoothstep(.17,1.1,min(lines.x,lines.y));
  float metal=step(.5,coat.a);
  float key=dot(N,vec3(-.38,.83,.41));
  float stepLight=.14+.33*smoothstep(.21,.31,key)+.28*smoothstep(.75,.8,key);
  vec3 c=vec3(.047,.032,.079)+coat.rgb*stepLight*mix(vec3(.91,.57,.87),vec3(.96,.78,.79),fire);
  c*=1.-(.56-.14*metal)*charred;
  c+=vec3(.14,.132,.19)*metal*smoothstep(.49,.69,R.y)*(1.-.81*charred);
  c+=vec3(.14,.108,.087)*smoothstep(.81,.92,tracks)*smoothstep(.94,1.06,ash)*abs(N.z);
  float diffuse=0.,glint=0.;
  for(int j=0;j<${vents.length};j++){
   vec3 d=hearth[j].xyz-p;
   float r2=dot(d,d);
   vec3 l=d*inversesqrt(.001+r2);
   float a=hearth[j].w/(1.+.49*r2);
   diffuse+=a*(.16+max(0.,dot(N,l)));
   glint+=a*smoothstep(.67,.97,dot(l,R));
  }
  float edge=1.-smoothstep(.08,.37,dot(N,V));
  vec3 gold=vec3(1.,.364,.104);
  c*=1.-.62*rim;
  c+=gold*diffuse*(.67+.37*edge+.41*rim-.23*charred);
  c+=vec3(.99,.62,.26)*glint*(.39+.77*metal);
  c+=vec3(.19,.046,.018)*heat*(.27+edge+.77*max(0.,-N.y));
  // Amber bounce along the torn upper arrises, red spill from the lens.
  c+=heat*vec3(.474,.14,.042)*rim*smoothstep(.12,.77,N.y+.3*tracks);
  float lens=length(lamp-p);
  c+=vec3(.24,.016,.019)*exp(-lens*3.9);
  c*=.64+.36*smoothstep(0.,.4,p.y);
  if(clock>=78.493&&clock<81.){
    float t=clock-78.493;
    float advance=5.33*t+2.13*(1.-exp(-4.*t));
    vec2 dp=p.xz-vec2(-.059753,.982927);
    float q=length(dp)-advance;
    float halo=exp(-abs(q)*.641)*exp(-p.y*.831);
    vec3 incoming=normalize(vec3(-dp.x,.29,-dp.y));
    float light=max(0.,dot(incoming,N))*.814+.623*rim+.091;
    c+=vec3(1.121,.279,.098)*halo*light*(.718+.43*ash);
    c*=1.-smoothstep(.051,2.771,-q)*.317;
  }
  c=mix(c,mix(vec3(.24,.061,.128),vec3(.39,.146,.11),fire),.34*smoothstep(6.,20.,length(eye)));
  if(coat.a>1.5){
   float pulse=.92+.08*sin(clock*4.8+p.x*3.2);
   if(coat.a<2.5){
    float fresnel=1.-smoothstep(.055,.189,lens);
    c=vec3(.49,.043,.022)+coat.rgb*pulse*fresnel*.611;
    c+=vec3(.16,.143,.071)*smoothstep(.71,.81,fresnel);
   }else c=vec3(1.47,.418,.071)*pulse*(.51+.49*fire);
  }
  gl_FragColor=vec4(c*exposure,1.);
 }
`

// All the air elements are local to the set; one unit square instanced for
// each wisp, ash streak or patch of ground. The origin and seeds never move.
function layer(root,name,uniforms,records,vertexShader,fragmentShader,order){
 const g=new T.InstancedBufferGeometry()
 data(g,'position',[-1,-1,0, 1,-1,0, 1,1,0, -1,1,0])
 g.setIndex([0,1,2,0,2,3]);g.instanceCount=records.length
 const attr=(name,j)=>g.setAttribute(name,new T.InstancedBufferAttribute(
  new Float32Array(records.flatMap(row=>row.slice(j,j+4))),4))
 attr('source',0);attr('seed',4)
 const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,transparent:true,
  premultipliedAlpha:true,depthWrite:false,polygonOffset:order<0,
  polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 const o=add(root,g,m)
 o.name=name;o.frustumCulled=false;o.renderOrder=order
}
const localV=weatherGL+/* glsl */`
 attribute vec4 source,seed;
 varying vec2 st;
 varying vec4 info;
 // Counter camera roll without tilting the ash column away from vertical.
 vec4 upright(vec4 eye,vec2 delta){
  vec2 y=normalize(viewMatrix[1].xy);
  eye.xy+=mat2(y.y,-y.x,y.x,y.y)*delta;
  return projectionMatrix*eye;
 }
`
// Tarry footprints and a local, view-dependent smear of light in wet cracks.
// The crossing keeps its own mirror; nothing here touches that render pass.
const groundV=localV+/* glsl */`
 varying vec2 p;
 void main(){
  st=vec2(position.x,-position.y); // +X cross -Z faces up
  vec2 centre=source.xy;
  vec2 toward=normalize(cameraPosition.xz-centre);
  vec2 q=st*source.zw;
  if(seed.x>=0.)q=mat2(toward.y,-toward.x,toward.x,toward.y)*vec2(q.x,q.y+source.w*.53);
  vec2 point=centre+q;
  p=point*.001;
  info=vec4(seed.x>=0.?hearth[int(max(0.,seed.x))].w:0.,q.y*.001,0.,0.);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(point.x,3.,point.y,1.);
 }
`
const groundF=weatherGL+brush+/* glsl */`
 varying vec2 p,st;
 varying vec4 info;
 void main(){
  float grit=wash(p*13.1);
  float soot=wash(p*2.1)+.43*wash(p*5.7)+.3*grit;
  float footprint=(1.-smoothstep(.48,1.,length(st)+.31*(soot-.79)))*(1.-smoothstep(.84,1.,length(st)));
  float a=footprint*.59;
  vec3 c=vec3(.054,.029,.067)*a;
  if(info.x>.0){
   float ripple=wash(p*vec2(3.1,24.)+clock*.41);
   float split=abs(st.x+.26*(ripple-.5)+.21*(grit-.5));
   float hot=exp(-6.*split)*(.13+.61*smoothstep(.46,.82,ripple+.27*grit));
   hot*=smoothstep(-.71,-.12,info.y)*footprint*info.x*1.4;
   a*=.31;
   c=vec3(1.,.336,.061)*hot+vec3(.29,.212,.051)*smoothstep(.52,.93,hot);
  }
  gl_FragColor=vec4(c*exposure,a);
 }
`

// Rising curls. The core moves faster off the hot deck and spreads as it
// cools. The shared crosswind arrives later near the top of each column.
const plumeV=localV+/* glsl */`
 void main(){
  st=position.xy;
  float s=source.z,phase=seed.z;
  vec4 light=hearth[int(seed.w)];
  float age=fract(seed.x+clock*seed.y);
  float life=age*(1.46-.46*age);
  float height=source.w*life*(.69+.31*fire);
  float roll=phase+life*4.6;
  float wind=sin(clock*.68-height*.00072)+.47*sin(clock*1.13+source.x*.001);
  vec3 p=vec3(source.x,201.*s+height,source.y);
  p.x+=height*(.195+.096*wind)+s*(179.+life*631.)*sin(roll);
  p.z+=s*(206.+life*669.)*cos(roll);
  float radius=s*(412.+life*(1840.+251.*sin(phase)))*(1.+.091*sin(clock*.92+phase));
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float fade=smoothstep(0.,.114,age)*(1.-smoothstep(.63,1.,age));
  fade*=1.-smoothstep(.31,.49,radius*projectionMatrix[1][1]/max(1.,-eye.z));
  info=vec4(phase,age,light.w/(.64+height*.00038),fade);
  gl_Position=upright(eye,st*vec2(.99,1.27)*radius);
 }
`
const plumeF=weatherGL+brush+/* glsl */`
 varying vec2 st;
 varying vec4 info;
 void main(){
  vec2 p=st;
  float rr=dot(p,p);
  if(rr>.99||info.w<.002)discard;
  // Turn the inner curl against the rim; advect two scales through it.
  float a=info.x+info.y*3.57+(1.-rr)*(.78+.47*cos(info.x));
  p.x+=.17*sin(p.y*4.+a)*p.y;
  vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p;
  vec2 shift=vec2(info.x*7.4,-clock*.164);
  float lobes=wash(q*2.79+shift);
  float rags=wash(q*5.89+shift+lobes*.81);
  float eddy=lobes+.53*rags+.22*wash(q*13.8+shift*1.39);
  float cut=.499-rr+.629*(eddy-.859);
  float density=smoothstep(-.157,.16,cut)*(1.-smoothstep(.72,.98,rr));
  float burn=info.z*(.73-.47*p.y);
  float tier=smoothstep(.73,.86,eddy+.26*p.y);
  vec3 c=mix(vec3(.093,.056,.104),vec3(.241,.186,.267),tier);
  c+=vec3(.061,.042,.054)*smoothstep(.95,1.02,eddy+p.x*.31);
  // Warm broken scallops on the underbelly and cooler soot on the crest.
  float lip=1.-smoothstep(.038,.144,abs(cut-.061));
  c+=vec3(.99,.243,.061)*burn*(.39+.31*(1.-tier)+lip*.46);
  c+=vec3(.42,.29,.082)*max(0.,burn-.34)*lip;
  float alpha=density*info.w*(.51+.2*fire);
  gl_FragColor=vec4(c*alpha*exposure,alpha);
 }
`

// Ground skippers lose speed on successive contacts. Other coals are caught
// in the rising eddy. Both cool to black before the next analytical cycle.
const emberV=localV+/* glsl */`
 void main(){
  float life=fract(seed.x+seed.y*clock),angle=seed.z;
  vec3 p=vec3(source.x,39.,source.y);
  st=position.xy;
  // Small tongues at the edge of a hot seam. No flame in the rain cue.
  if(seed.w<0.){
   float h=source.z*fire*(92.+237.*seed.x)*(.86+.14*sin(clock*5.3+angle));
   p.xz+=vec2(cos(angle),sin(angle))*source.z*421.;
   p.y=16.+h;
   info=vec4(angle,seed.y,seed.w,0.);
   gl_Position=upright(modelViewMatrix*vec4(p,1.),h*vec2(.74,1.)*st);
   return;
  }
  float lift=life*(1.34-.34*life);
  float tumble=angle+life*(14.+7.*seed.w);
  vec2 size=vec2(.58,1.);
  float slide=1.-pow(1.-life,2.2);
  if(seed.w<.43){
   float bounce=fract(3.14*life+1.86*life*life);
   p.y=13.+4.*bounce*(1.-bounce)*(62.+53.*cos(angle))*(1.-life)*(1.-life);
   p.x+=slide*(1650.+1892.*sin(angle));
   p.z+=slide*(1543.+1280.*seed.w+772.*cos(angle));
   size=vec2(1.51,.57);
   tumble=.15+.23*sin(tumble);
  }else{
   p.y+=lift*(843.+source.w*(seed.w-.39));
   p.x+=life*1628.+(218.+357.*life)*sin(angle+life*8.2);
   p.z+=slide*393.+571.*cos(angle+life*7.4);
   tumble*=.4;
  }
  p.xz+=vec2(cos(angle),sin(angle))*source.z*512.;
  float twirl=.54+.46*abs(cos(3.5*angle+life*11.));
  float light=smoothstep(0.,.09,life)*(1.-smoothstep(.46,1.,life))*twirl;
  float radius=(39.+58.*seed.x*seed.x)*(.88+.12*fire);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  vec2 axes=size*radius*st;
  vec2 q=mat2(cos(tumble),sin(tumble),-sin(tumble),cos(tumble))*axes;
  info=vec4(light*(.87+.72*fire),life,seed.w,0.);
  gl_Position=upright(eye,q);
 }
`
const emberF=weatherGL+/* glsl */`
 varying vec4 info;
 varying vec2 st;
 void main(){
  if(info.z<0.){
   float y=.5+.5*st.y;
   float x=st.x-.34*y-.22*sin(y*8.-clock*7.+info.x)*y;
   float core=(1.-y)*.71-abs(x);
   float a=smoothstep(-.12,.06,core)*smoothstep(0.,.09,y)*(1.-smoothstep(.69,1.,y));
   vec3 colour=vec3(1.,.243,.029)+vec3(.15,.51,.13)*smoothstep(.12,.37,core);
   gl_FragColor=vec4(colour*a*exposure,.49*a);
   return;
  }
  vec2 p=st;p.x+=.16*p.y*p.y;
  float d=dot(p,p);
  float hot=1.-smoothstep(.041,.17,d);
  vec3 c=mix(vec3(1.,.724,.313),vec3(1.,.103,.015),info.y)*hot;
  c+=vec3(.61,.13,.024)*exp(-d*4.9);
  gl_FragColor=vec4(c*info.x*exposure,.12*hot*info.x);
 }
`

export function create(root,cam){
 const set=group(root,0,-855,0),b=new Salvage(),r=random(71503)
 const ground=[],smoke=[],embers=[]
 const lights=vents.map(([x,z])=>new T.Vector4(x*.001,0,z*.001,0))
 const uniforms={clock:{value:0},heat:{value:0},fire:{value:0},exposure:{value:1},hearth:{value:lights}}
 for(const s of [-1,1])footbridge(b,s,r)
 uniforms.lamp={value:signal(b)}
 wreckage(b,r,ground)
 promenade(b,ground)
 const solid=add(set,b.geometry(),new T.ShaderMaterial({
  uniforms,vertexShader:salvageV,fragmentShader:salvageF,side:T.DoubleSide
 }))
 solid.name='Severed footbridge · stalled signal · broken verge'
 const patches=ground.map(p=>[...p,-1,0,0,0])
 for(const [i,v] of vents.entries()){
  const [x,z,s,h]=v
  patches.push([x,z,s*1090,s*1730,i,0,0,0])
  const count=Math.round(h/583),rate=r(.064,.083)
  for(let j=0;j<count;j++)smoke.push([...v,(j+r(.05,.95))/count,rate,r(0,tau),i])
  for(let j=0;j<5;j++)embers.push([...v,.52+.45*sin(i+j*5.1),0,i+j*tau/5,-1])
  for(let j=0;j<57;j++)embers.push([...v,r(),r(.185,.426),r(0,tau),r()])
 }
 layer(set,'Ash beds · hot reflections',uniforms,patches,groundV,groundF,-1)
 layer(set,'Convection · soot',uniforms,smoke,plumeV,plumeF,1)
 layer(set,'Clinker · skippers and updraft',uniforms,embers,emberV,emberF,2)
 return function frame(t,{street,weather,seal=0}){
  const fire=+(street==='fire'),heat=weather.heat
  uniforms.clock.value=t;uniforms.heat.value=heat
  uniforms.fire.value=fire;uniforms.exposure.value=1-.86*seal
  for(let i=0;i<lights.length;i++){
   const phase=t*3.72+i*2.313,s=vents[i][2]
   const flutter=.94+.113*sin(phase)+.071*cos(2.33*phase)+.044*sin(4.15*phase)
   lights[i].y=s*(.42+1.08*fire)*flutter
   lights[i].w=s*heat*flutter
  }
 }
}
