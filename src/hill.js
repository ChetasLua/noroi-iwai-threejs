// The bluff, looking down over the houses and the Inland Sea. Units: mm.
// Pigments here are display values, as in finish.js; no light rigs or image files.
import {T,vec,group,add,random,data,sin,cos,tau,sat} from './math.js'

import {canopy} from './daylight.js'
import {loadShape} from './bed.js'
const shared=canopy+`
uniform float t,evening,park;
uniform vec3 contact[26];
uniform int count;
float gauss(float d){return exp(-d*d);}
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.123,.136,.153));a+=dot(a,a.yzx+31.77);return fract((a.x+a.y)*a.z);
}
float noise2d(vec2 p){
 vec2 f=fract(p);p=floor(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);
}
float brush(vec2 p){
 mat2 m=mat2(1.85,-1.14,1.14,1.85);
 return .53*noise2d(p)+.26*noise2d(m*p)+.14*noise2d(m*m*p)+.07*noise2d(m*m*m*p);
}
vec3 solar(){return normalize(mix(vec3(-.29,.075,-1.),vec3(.093,.021,-1.),evening));}
float shadow(vec2 p){
 float occl=0.;
 for(int j=0;j<26;j++){
  if(j>=count)break;
  vec2 d=(p-contact[j].xy)/contact[j].z;
  float b=gauss(length(d)*.81)*.58+.32*gauss(length(d)*2.1);
  b*=1.-.52*evening;
  if(contact[j].z<170.){
    if(park>.5)b=1.47*gauss(length(d*vec2(1.51,.76))*.931);
    else{
     float bed=length(d*vec2(1.13,.861));
     float lip=.78*(1.-smoothstep(.321,.856,bed));
     b=(lip*(1.+.45*evening)+.63*gauss(bed*(.541+.171*evening)))*smoothstep(9.,96.,contact[j].z);
    }
  }
  d.x+=d.y*solar().x;
  if(evening>.5 && contact[j].z<170.)b+=.482*smoothstep(-.2,1.,d.y)*gauss(d.x/(.664+.024*max(0.,d.y)))*gauss(d.y*.051);
  occl=max(occl,b+(1.-park)*step(170.,contact[j].z)*.286*gauss(length((d-vec2(0.,3.9))*vec2(1.06,.196))));
 }
 return min(occl,.89+.37*evening);
}
vec3 haze(vec3 color,vec3 p){
 vec3 v=p-cameraPosition;
 float glow=gauss(length(normalize(v)-solar())*4.);
 float f=1.-exp(-length(v)*.000017);
 vec3 air=mix(vec3(.99,.823,.633),vec3(.73,.476,.583),evening);
 return mix(color,air,f*.79)+glow*vec3(1.,.68,.28)*(.079+f*.39);
}
`
function horizon(parent,uniforms){
 const q=add(parent,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthWrite:false,depthTest:false,vertexShader:`
  varying vec3 ray;
  void main(){
   ray=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
   gl_Position=vec4(position.xy,.999999,1.);
  }`,fragmentShader:shared+`
  varying vec3 ray;
  uniform sampler2D clouds;
  uniform bool plate;
  float shore(float a){
   float k=abs(a-.09);
   return -.04+smoothstep(.036,.37,k)*(.037+brush(vec2(9.*a,3.))*.062);
  }
  void main(){
   vec3 v=normalize(ray);
   float a=atan(v.x,-v.z),y=v.y,dist=length(v-solar());
   vec2 uv=vec2(.5+.159155*a+.00046*t,asin(y)*.61728+.12);
   vec3 c=plate?texture2D(clouds,uv).rgb:vec3(.47,.733,.92);
   float h=smoothstep(-.03,.36,y);
   vec3 air=mix(mix(vec3(1.,.849,.598),vec3(.227,.518,.754),h),
                mix(vec3(1.,.53,.367),vec3(.227,.264,.538),h),evening);
   float q=brush(vec2(a*7.+t*.051,y*16.));
   float cloud=plate?smoothstep(.017,.175,c.r-c.b+.17):smoothstep(.515,.703,q);
   cloud*=smoothstep(.008,.17,y);
   float lit=smoothstep(.456,1.,c.r+.14*q);
   air=mix(air,mix(vec3(.59,.574,.743)-vec3(.125,.185,.09)*evening,
                         vec3(1.,.906,.766)-vec3(0.,.203,.136)*evening,lit),cloud*.84);
   float ripples=brush(vec2(a*13.,y*195.+t*.037));
   air+=vec3(.18,.113,.08)*smoothstep(.52,.68,ripples)*gauss((y-.045)*16.);
   air+=(vec3(.56,.34,.149)*gauss(dist*3.2)+vec3(.43,.46,.19)*gauss(dist*8.6))*(.68+.32*evening);
   air+=vec3(1.,.96,.95)*(1.-smoothstep(.025,.027,dist))+.32*gauss(dist*22.);
   float coast=shore(a);
   if(y<coast){
     float top=coast-y;
     air=mix(vec3(.69,.58,.691),vec3(.458,.506,.628),smoothstep(.0,.034,top))+
      vec3(.32,.204,.136)*gauss(dist*4.9)+.092*brush(vec2(a,y)*85.);
     if(y<coast-.017-.027*q)air*=vec3(.83,.762,.81);
   }
   if(y<-.04){
    float f=1./(-y+.003);
    vec2 p=vec2(a*f*3.4,f*4.);
    float wav=brush(p+vec2(t*.68,t*.93));
    air=mix(vec3(.241,.328,.537),vec3(.99,.625,.592),.38+wav*.415);
    float w=gauss((a-.093)*17.);
    air+=vec3(1.,.71,.392)*w*(.61+1.1*smoothstep(.48,.581,wav));
    air+=smoothstep(.56,.774,wav)*.163;
   }
   if(park>.5)air=mix(vec3(.729,.95,.869),c,smoothstep(.0,.31,y));
   gl_FragColor=vec4(air,1.);
  }`}))
 q.renderOrder=-900;q.frustumCulled=false
}
const meadow=`
float wind(vec2 p){
 return sin(dot(p,vec2(.0045,-.0022))-t*2.5)+.49*sin(.011*p.y-.016*p.x+t*3.6);
}
vec3 grass(vec2 p){
 float u=wind(p);
 vec2 x=p*.0012+vec2(.043*u,.035*u);
 float w=brush(x+vec2(3.09,12.7))+.08*noise2d(17.*x)+.032*u;
 vec3 c=mix(vec3(.091,.415,.364),vec3(.522,.793,.318),smoothstep(.197,.59,w));
 c=mix(c,vec3(.907,.954,.514),smoothstep(.526,.823,w));
 float d=length(p*vec2(.62,1.));
 float hill=smoothstep(1800.,5150.,d+297.*sin(.0014*p.x));
 c=mix(c,vec3(.48,.844,.736)+.29*(w-.41),hill*.916);
 return c*(1.-shadow(p)*vec3(.86,.63,.421));
}
`
function lawn(parent,U,R){
 const base=add(parent,new T.PlaneGeometry(52000,52000),new T.ShaderMaterial({
  uniforms:U,vertexShader:'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
  fragmentShader:shared+meadow+`
   varying vec3 p;
   void main(){
    vec2 q=p.xz;
    float b=wind(q)*.21+.324;
    vec2 fiber=vec2(q.x-b*25.-.63*q.y,q.y);
    float fur=noise2d(fiber*vec2(.21,.036));
    gl_FragColor=vec4(grass(q)+.087*(fur-.5),1.);
   }`}),0,-855)
 base.rotation.x=-Math.PI/2
 const geo=new T.InstancedBufferGeometry()
 data(geo,'position',[ -1,0,0, 1,0,0, .63,.62,0, -.63,.62,0, 0,1,0])
 geo.setIndex([0,1,3,1,2,3,3,2,4])
 const tufts=[]
 for(let i=0;i<78000;i++){
  let x=R(-4050,4050),z=R(-3150,3150)
  tufts.push(x,z,R(23,83),R(-1,1))
 }
 geo.setAttribute('tuft',new T.InstancedBufferAttribute(new Float32Array(tufts),4))
 geo.instanceCount=tufts.length/4
 add(parent,geo,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:shared+meadow+`
  attribute vec4 tuft; varying vec3 paint;
  void main(){
   vec2 x=tuft.xy;
   float w=wind(x),a=tuft.w,f=position.y;
   float h=tuft.z*(1.-.78*shadow(x));
   vec3 p=vec3(x.x,-856.+f*h,x.y);
   p.xz+=h*f*vec2(.27*a+.369+f*.243*w,-.394+a*.319)+vec2(1.,a)*position.x*h*.085;
   paint=grass(x)*(.824+.238*f+.099*a)+vec3(.055,.061,.037)*f;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,fragmentShader:'varying vec3 paint; void main(){gl_FragColor=vec4(paint,1.);}'
 })).frustumCulled=false
 // Each bloom is a fan of scalloped petals, two sepals and a flexible stem.
 const pos=[],color=[],head=[]
 function flower(x,z,r,h,pigment){
  const addV=(a,u,y,k,f=1)=>{
   pos.push(x+u*r*cos(a),-855+y,z+u*r*sin(a));color.push(...k);head.push(x,z,f)
  }
  const stem=[.195,.534,.241],leaf=[.422,.703,.278],anther=[1,.638,.103]
  for(let j=0;j<2;j++){
   let a=j*1.57
   addV(a,-.09,0,stem,0);addV(a,.09,0,stem,0);addV(a,0,h,stem)
   addV(a,0,h*.267,stem,.267);addV(a+.56,.38,h*.52,leaf,.52);addV(a,1,h*.64,leaf,.64)
  }
  let spin=R(0,tau),n=R()<.5?5:7
  for(let i=0;i<n;i++){
   let a=spin+tau*i/n,s=2.6/n,b=r*R(.06,.38),tip=pigment.map(c=>c*1.09)
   const rim=[[-.76,.32],[-1,.68],[-.87,.873],[-.46,1.033],[-.15,.961],[.29,1.029],[.77,.941],[1,.711],[.86,.358]]
   const extent=.973+.075*cos(i*2.82+x*.051)
   function point([k,d]){
     let glow=.79+.19*d-.083*k+.049*cos(a)
     const y=h+b*(.34*d*d+.5*d+.51*k*k)+.13*r*cos(a)*d
     addV(a+k*s,d*extent,y,tip.map(c=>c*glow))
   }
   const throat=pigment.map((c,i)=>c*[.961,.663,.571][i])
   for(let k=0;k<rim.length-1;k++){
    addV(a,.14,h,throat);point(rim[k]);point(rim[k+1])
   }
   const inner=[1,.85,.213]
   for(let k=0;k<2;k++){
     addV(a,0,h+.278*r,inner);addV(a+k*.5*tau/n,.299,h+.098*r,anther);addV(a+(k+1)*.5*tau/n,.299,h+.098*r,anther)
   }
  }
 }
 const palette=[[.979,.947,.89],[1,.806,.277],[1,.636,.692],[.781,.697,.966]]
 for(let i=0;i<46;i++){
  let a=R(0,tau),d=R(612,3080),x=1.28*d*cos(a),z=d*sin(a),shade=palette[Math.floor(R(0,4))]
  for(let j=0;j<14;j++){
   let r=R(12,32)
   flower(x+R(-280,280),z+R(-174,174),r,r*3.53+R(4,69),R()<.25?palette[0]:shade)
  }
 }
 const blooms=new T.BufferGeometry()
 data(blooms,'position',pos);data(blooms,'dye',color);data(blooms,'head',head)
 add(parent,blooms,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:shared+meadow+`
${loadShape}
 attribute vec3 dye,head;varying vec3 paint;
 void main(){
  vec3 p=position;
  float f=head.z;
  float gust=wind(head.xy);
  p.y+=dot(p.xz-head.xy,vec2(-.31-.2*gust,.24*sin(.3+head.x*.26)))*f;
  p.x+=f*f*(18.+gust*14.);
  p.y-=f*(8.*gust+103.*shadow(head.xy));
  float gap=277.;
  if(park>.5)for(int i=0;i<4;i++){
    if(i*2+1>=count)break;
    vec2 b=(contact[2*i+1].xy-contact[2*i].xy)/219.;
    vec2 q=head.xy-(contact[2*i].xy+23.*b);
    if(dot(q,q)>780.*780.)continue;
    vec2 pt=vec2(dot(q,vec2(b.y,-b.x)),dot(q,b))/max(.01,dot(b,b));
    gap=min(gap,stamped(i,pt)*length(b));
  }
  float clearStem=smoothstep(23.,99.,gap);
  p.y=mix(-866.,p.y,clearStem);
  paint=dye*(.77+.255*f)*(1.-.53*shadow(head.xy))*mix(.61,1.,clearStem);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:'varying vec3 paint;void main(){gl_FragColor=vec4(paint,1.);}' }))
}
const masonry=shared+`
varying vec4 tint;
varying vec3 p,n;
void main(){
 vec3 base=tint.rgb;
 float k=tint.w;
 vec3 ray=normalize(p-cameraPosition);
 float h=max(dot(n,normalize(vec3(solar().x-.32,.65,-.85))),0.);
 vec3 amb=mix(vec3(.739,.687,.742),vec3(.424,.424,.647),evening);
 vec3 c=base*(amb+vec3(.653,.424,.26)*h);
 vec2 s=vec2(abs(n.x)>.52?p.z:p.x,p.y);
 if(k==1.||k==2.){
  vec2 unit=s/(k==2.?vec2(872.,1443.):vec2(1530.,1650.));
  vec2 u=fract(unit);
  float val=hash(floor(unit));
  c*=.93+.09*hash(floor(unit)*vec2(.0,1.));
  if(abs(n.y)<.5){
   if(u.y>.29&&u.y<.871&&u.x>.091&&u.x<.89){
    c=mix(vec3(.146,.164,.273),vec3(.729,.613,.738),val*.74);
    if(val>.91)c=vec3(1.,.864,.606);
    if(u.y>.788||abs(u.x-.491)<.031)c*=.57;
   }
   if(k==2.){
    if(u.y<.203)c=mix(c,base*.443,.872);
    if(u.y>.92)c*=1.29;
    if(abs(u.y-.417)<.026||abs(u.x-.124)<.018)c*=.472;
   }
  }
 }else if(k==3.){
   c*=.943+.074*cos(p.x*.063)+.074*sin(p.z*.047);
 }else if(k==4.){
   vec2 a=s/vec2(411.,155.);
   a.x+=floor(a.y)*.5;
   c*=.81+.26*hash(floor(a));
   if(min(fract(a.x)*2.,fract(a.y))<.046)c*=.614;
   c*=.64+.44*smoothstep(.396,.57,brush(s*.0018+t*.033));
 }else if(k==5.){
   vec2 x=p.xz;
   float d=brush(x*.0011+sin(t)*.031);
   float mottled=smoothstep(.41,.515,d+noise2d(x*.0091)*.15-.074);
   vec2 tile=fract(x/vec2(544.,415.));
   c*=.789+.241*d+.113*noise2d(x*.273)+.172*noise2d(x*.012);
   if(min(tile.x,tile.y)<.012)c*=.77;
   c+=vec3(.267,.148,.06)*mottled;
   if(evening<.5){
    if(abs(abs(x.x)-2050.)<41.)c+=.231;
    if(abs(x.x)>2190.)c*=.73;
    float post=gauss((x.x+2640.-.831*mod(x.y+14400.,1800.))*.045);
    c*=1.-post*.213;
   }
   if(evening>.5){
     // The shadow of each upright widens with its distance from
     // the rail. At this altitude the crossbars fall outside the shot.
     float pathD=max(x.y+3440.,0.);
     float stanchion=mod(x.x+.093*pathD,1800.)-900.;
     float castPost=gauss(stanchion/(63.+.032*pathD));
     c*=1.-vec3(.306,.263,.193)*castPost*gauss(pathD*.00031);
   }
   c*=1.-shadow(x)*vec3(.451,.405,.313);
   c*=1.-.184*leavesAt(p,t)*(1.-evening*.66);
 }else if(k==6.){
   c+=vec3(1.,.669,.304)*smoothstep(.412,.81,n.y)*.612;
 }
 gl_FragColor=vec4(haze(c,p),1.);
}`
function kit(parent,U,R){
 const boxes=[],cylinders=[],leaves=[]
 const unit=vec(0,1,0)
 function instance(rows,p,q,s,c,k){
  let m=new T.Matrix4().compose(p,q,s)
  rows.push([m,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,k])
 }
 function box(x,y,z,w,h,d,c,k=0,yaw=0,tilt=0){
  instance(boxes,vec(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,yaw,tilt)),vec(w,h,d),c,k)
 }
 function pole(a,b,r,c,k=0){
  let v=b.clone().sub(a),s=vec(r,v.length(),r)
  instance(cylinders,a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(unit,v.normalize()),s,c,k)
 }
 function rail(x,z,n,along){
  const p=(a,y)=>vec(x+(along?0:a),y,z+(along?a:0))
  let L=n*1800
  for(let j=0;j<=n;j++){
   let a=j*1800
   pole(p(a,-856),p(a,181),61,0xe1e2e6,6)
   pole(p(a,169),p(a,190),64,0xb3afb4)
   pole(p(a,-855),p(a,-709),103,0x817a87)
  }
  for(let y of [122,-171,-476])pole(p(0,y),p(L,y),y>0?61:39,0xe6e8fc,6)
  box(x+(along?0:L*.5),-792,z+(along?L*.5:0),along?270:L,130,along?L:270,0xc1c2cf)
 }
 function poles(points){
  const wires=[]
  for(let [x,y,z] of points){
   const p=(a,b)=>vec(x+a,y+b,z)
   pole(p(0,-15300),p(0,100),108,0x5a5157)
   pole(p(0,-2020),p(0,-1320),157,0x80747b)
   pole(p(198,-1840),p(198,-1103),150,0x685f6a)
   for(let h of [-120,-650]){
    box(x,y+h,z,1600,74,88,0x594f55)
    for(let flip of [-1,1])pole(p(flip*483,h),p(0,h-232),16,0x49445a)
   }
   for(let i=0;i<6;i++){
    let a=(i%3-1)*601+84,h=i<3?-120:-650
    let b=p(a,h+134),prev=wires[i]
    pole(p(a,h),b,31,0x52495a);pole(p(a,h+57),p(a,h+94),52,0xa09a9b)
    if(prev){
      let d=prev.distanceTo(b)*(.036+i*.0021),v=prev
      for(let j=1;j<=19;j++){
       let f=j/19,w=prev.clone().lerp(b,f)
       w.y-=d*f*(1-f)*4
       pole(v,w,i===4?16:10,0x312b40)
       v=w
      }
    }
    wires[i]=b
   }
  }
 }
 function tree(x,y,z,r,pink){
  const stem=vec(x,y,z)
  let crown=stem.clone().add(vec(r*.25,r*1.48,0))
  pole(stem,crown,r*.099,0x514050)
  for(let j=0;j<14;j++){
   let a=2.4*j,l=r*R(.56,1.09),h=r*R(.016,.568)
   const p=crown.clone().add(vec(l*cos(a),h,l*sin(a)))
   pole(crown.clone().add(vec(0,-.58*r,0)),p,r*.034,0x54394a)
   for(let i=0;i<39;i++){
    let b=R(0,tau),s=Math.sqrt(R())*.54,u=R(-.234,.33)
    let q=p.clone().add(vec(s*cos(b),u,s*sin(b)).multiplyScalar(r))
    leaves.push(q.x,q.y,q.z,r*R(.084,.294),sat(.42+u+.62*h/r-.225*cos(a)+R(-.224,.112)),+pink,R(0,tau))
   }
  }
 }
 function finish(){
  const mat=new T.ShaderMaterial({uniforms:U,vertexShader:`
   attribute vec4 coat;varying vec4 tint;
   varying vec3 p,n;
   void main(){
    p=(instanceMatrix*vec4(position,1.)).xyz;
    n=normalize(mat3(instanceMatrix)*normal);
    tint=coat;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,fragmentShader:masonry})
  for(let [rows,geo] of [[boxes,new T.BoxGeometry(1,1,1)],[cylinders,new T.CylinderGeometry(1,1,1,8)]]){
   let m=new T.InstancedMesh(geo,mat,rows.length),coats=[]
   rows.forEach(([matrix,...color],i)=>{m.setMatrixAt(i,matrix);coats.push(...color)})
   geo.setAttribute('coat',new T.InstancedBufferAttribute(new Float32Array(coats),4))
   parent.add(m)
  }
  if(!leaves.length)return
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
  g.instanceCount=leaves.length/7
  const src=new T.InstancedInterleavedBuffer(new Float32Array(leaves),7)
  g.setAttribute('leaf',new T.InterleavedBufferAttribute(src,4,0))
  g.setAttribute('dye',new T.InterleavedBufferAttribute(src,3,4))
  add(parent,g,new T.ShaderMaterial({uniforms:U,vertexShader:shared+`
   attribute vec4 leaf;attribute vec3 dye;
   varying vec3 p,col;varying vec2 xy;
   void main(){
    p=leaf.xyz;xy=position.xy;
    p.x+=sin(p.x*.003+t*2.73+p.z*.002)*leaf.w*.16;
    float h=dye.z+.146*sin(t*3.39+dye.z),cs=cos(h),sn=sin(h);
    vec2 f=mat2(cs,-sn,sn,cs)*position.xy*vec2(1.,.74);
    p+=vec3(f,0.)*leaf.w*mat3(viewMatrix);
    col=dye;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,fragmentShader:shared+`
   varying vec3 p,col;varying vec2 xy;
   void main(){
    float u=brush(xy*4.3+col.z);
    if(length(xy)>u*.923+.236)discard;
    float w=col.x+u*.82-.41;
    vec3 green=mix(vec3(.053,.137,.179),vec3(.392,.596,.289),w);
    green+=vec3(.28,.222,.066)*smoothstep(.785,.871,w);
    vec3 pink=mix(vec3(.66,.309,.457),vec3(1.,.886,.812),w);
    vec3 c=mix(green,pink,col.y);
    c*=mix(vec3(1.),vec3(.793,.65,.873),evening);
    gl_FragColor=vec4(haze(c,p),1.);
   }`})).frustumCulled=false
 }
 return {box,pole,rail,poles,tree,finish}
}
function village(parent,U,R){
 const {box,tree,finish}=kit(parent,U,R)
 for(let lane=0;lane<6;lane++){
  for(let i=-10;i<=10;i++){
   let x=i*4520+R(-835,835),z=-21400-lane*4770+R(-665,665)
   let y=R(-1890,-847)+z*.107,w=R(1280,1920),d=R(2710,3710)
   box(x,y-5920,z,w*2,11840,d,0xc7bcc1,1)
   const c=[0x5e647d,0x977076,0x888099,0x676882][Math.floor(R(0,4))]
   for(let a of [-1,1])box(x+a*w*.51,y+192,z,w*1.174,150,d+544,c,3,0,-a*.332)
   box(x,y+573,z,155,117,d+564,c)
  }
 }
 for(let i=0;i<69;i++){
  let z=R(-97000,-49000),x=(i%2?-1:1)*R(.168,.924)*-z
  let y=R(-3200,3000),w=R(2790,6550),d=R(3300,5010)
  box(x,y-11400,z,w,22800,d,0xc3bac2,2)
  box(x,y,z,w+264,241,d+164,0xe1dddf)
  box(x-.175*w,y+499,z,1440,913,1635,0xaaa2b5)
  box(x+.094*w,y+822,z,94,1644,64,0x635970)
 }
 for(let i=-8;i<=8;i++)tree(3148*i,-7720,-14590,R(1610,2470),i%8===1)
 finish()
}
function walk(parent,U,R,evening){
 let {box,tree,rail,poles,finish}=kit(parent,U,R)
 if(evening){
  box(0,-922,8180,38900,134,23600,0x807889,5)
  rail(-15300,-3440,17,false)
  poles([[-41900,-229,-22700],[-10500,311,-23500],[14800,-235,-22300],[35200,671,-23700]])
  for(let i of [-1,1])tree(i*6410,-1498,-4490,2180,i===1)
 }else{
  box(0,-922,-8410,6000,134,37000,0xa09697,5)
  rail(-2750,-25900,20,true)
  rail(-2700,-26420,5,false)
  box(0,-873,-26420,10800,36,6800,0x9e998f,5)
  box(-8120,-6530,-38250,6270,15300,4140,0xb5b9c6,2)
  box(-6980,1290,-38250,1100,450,1610,0xb5b9c6)
  box(4820,-6080,-36500,3520,14160,3850,0xd7beb1,2)
  tree(4020,-2130,-31200,1780,false)
  tree(-3850,-2490,-32500,1690,false)
  box(2930,-120,-8700,402,1780,36900,0xd1bdac,4)
  box(2930,790,-8700,461,92,36900,0xf0ded9)
  poles([[-3690,6390,7200],[-2190,3320,-12600],[5130,4910,-26300],[7390,3490,-56500]])
  for(let i=0;i<8;i++)tree(4340,-884,4730-i*4570,R(1450,2160),i%3===2)
  for(let i=0;i<3;i++)tree(-7430,-3520,1580-i*6200,R(1910,2570),i===0)
 }
 finish()
}
// A staggered group of swallows. Rigid body, hinged tapered wings, banking flight.
function swallows(parent,U,R){
 const g=new T.InstancedBufferGeometry()
 data(g,'position',[
   0,0,0, .54,.24,0, .52,.11,-.03, 0,0,0, .52,.11,-.03, 0,-.114,-.13,
   .52,.11,-.03, .54,.24,0, 1,.12,-.08,
   0,0,0, -.54,.24,0, -.52,.11,-.03, 0,0,0, -.52,.11,-.03, 0,-.114,-.13,
   -.52,.11,-.03, -.54,.24,0, -1,.12,-.08,
   -.14,-.03,0, .14,-.03,0, 0,-.22,.27
 ])
 const seed=[]
 for(let i=0;i<15;i++){
  let f=i/15
  seed.push(f*9000+R(-750,750),R(-1190,1190)+2730*Math.abs(f-.5),R(-41900,-29800),R(108,288))
 }
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4));g.instanceCount=15
 add(parent,g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:shared+`
 attribute vec4 seed;
 void main(){
  float a=t*1.34+seed.x;
  vec3 d=position;
  d.y+=abs(d.x)*sin(t*13.+seed.y)*.42*(.61+.39*sin(a*.67));
  d.y+=d.x*.22*sin(a);
  vec3 p=seed.xyz+d*seed.w;
  p.x+=mod(t*1480.,42400.)-25500.;
  p.y+=4050.+.0000432*seed.y*seed.y+172.*sin(a)+738.*sin(t*.44);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:'void main(){gl_FragColor=vec4(.226,.165,.273,1.);}' })).frustumCulled=false
}
function confetti(parent,U,R){
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 let seeds=[]
 for(let i=0;i<163;i++)seeds.push(R(),R(),R(-8300,2560),R(5,26))
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
 g.instanceCount=seeds.length/4
 add(parent,g,new T.ShaderMaterial({uniforms:U,side:T.DoubleSide,vertexShader:shared+`
  attribute vec4 seed;varying vec2 st;
  varying vec3 tint;
  void main(){
   float a=seed.x*212.+t*3.22,b=seed.y*425.+t*2.24;
   st=position.xy;
   vec3 p=vec3(10500.*(.5-fract(seed.x+t*.072)) +133.*sin(a),4400.*fract(seed.y-t*.081)-970.+65.*sin(b),seed.z+89.*cos(b));
   // At the group mark the blossom fall is in the next row of trees.
   // Use one volume transform, never a per-character disappearance mask.
   if(t>=106.5&&t<109.5)p.z-=3440.;
   vec2 d=mat2(cos(a),-sin(a),sin(a),cos(a))*(st*vec2(.679*cos(b),1.));
   p+=vec3(d,0.)*seed.w*mat3(viewMatrix);
   tint=mix(vec3(1.,.684,.768),vec3(1.,.949,.866),.51+.5*cos(b));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,fragmentShader:`
  varying vec3 tint;varying vec2 st;
  void main(){
   if(length(st)>.865+.122*st.y||st.y>.63+abs(st.x))discard;
   float dip=exp(-pow(abs(st.x*3.65-.32*st.y),2.));
   float shade=.861+.125*st.y-.156*dip;
   gl_FragColor=vec4(tint*vec3(.976,.937,.946)*shade+vec3(.132,.043,.017)*dip,1.);
  }`})).frustumCulled=false
}
export function hill(scene,sky){
 const root=group(scene),field=group(root),urban=group(root),road=group(urban),sunset=group(urban)
 const R=random(64079),U={t:{value:0},park:{value:0},evening:{value:0},count:{value:0},
  contact:{value:Array.from({length:26},()=>vec(0,0,1))},
  clouds:sky?.params?.cloud??{value:null},plate:{value:!!sky?.params?.cloud}}
 horizon(root,U);lawn(field,U,R);village(urban,U,R)
 walk(road,U,R,false);walk(sunset,U,R,true);confetti(urban,U,R);swallows(urban,U,R)
 root.visible=false
 return {root,update(t,mode='grass',actors=[]){
  root.visible=true;U.t.value=t
  field.visible=mode==='grass';urban.visible=!field.visible
  sunset.visible=mode==='sunset';road.visible=!sunset.visible
  U.park.value=+field.visible;U.evening.value=+sunset.visible
  U.count.value=Math.min(actors.length,U.contact.value.length)
  for(let i=0;i<U.count.value;i++){
   const [x,z,r=255]=actors[i]
   U.contact.value[i].set(x,z,Math.max(1,r))
  }
 }}
}
