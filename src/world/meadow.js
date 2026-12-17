// Quiet meadow · a bent, translucent canopy over the short lawn in hill.js.
// +Y up, XZ in mm. Pigments, like the hill, are in the finish pass's display space.
import {T,add,data,random,sin,cos,tau} from '../math.js'

import {loadShape} from '../bed.js'
export const active=(t,{place,street,weather})=>place==='grass'

const shared=`
uniform float t;
uniform int count;
uniform vec4 rest[4]; // head origin, down-the-body vector of one local mm

${loadShape}
// The paired head/coat contacts in chibi.js encode both scale and attitude.
// Resolve the negative spaces between limbs rather than casting a round halo.
vec2 footprint(vec2 p){
 vec2 hit=vec2(200.,0.);
 for(int i=0;i<4;i++){
  if(i>=count)break;
  vec2 d=p-rest[i].xy, b=rest[i].zw;
  if(dot(d,d)>780.*780.||dot(b,b)<.0001)continue;
  vec2 q=vec2(dot(d,vec2(b.y,-b.x)),dot(d,b))/dot(b,b);
  float edge=stamped(i,q)*length(b);
  if(edge<hit.x)hit=vec2(edge,smoothstep(226.,310.,q.y));
 }
 return hit;
}
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.137,.103,.113));
 q+=dot(q,q.yzx+19.37);
 return fract((q.x+q.y)*q.z);
}
float wash(vec2 p){
 vec2 u=fract(p);u=u*u*(3.-2.*u);
 vec2 a=floor(p);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),u.x),
            mix(hash(a+vec2(0.,1.)),hash(a+1.),u.x),u.y);
}
// The long wave follows the hill; off-axis eddies delay and fold the combs.
// Lag is measured back from the root, so tips settle after the stiffer stems.
float wind(vec2 p,float lag){
 float phase=dot(p,vec2(.0045,-.0022))-2.5*t+lag;
 float crosswind=sin(.009*p.y+.003*p.x-.97*t+.43*lag);
 float fold=sin(.011*p.y-.016*p.x+3.6*t-1.44*lag);
 return (.68+.27*crosswind)*sin(phase+1.19*crosswind)+.34*fold;
}
float bedHeight(float d,float gust){
 return mix(12.,85.+1.8*gust,smoothstep(-11.,52.,d));
}
vec3 grass(vec2 p,float w){
 vec2 q=p+vec2(22.,-11.)*w;
 float copse=wash(q*.00165+vec2(2.61,7.23));
 float sweep=wash(vec2(.0034*q.x+.0016*q.y,.0059*q.y-.0023*q.x)+.8);
 float glade=1.-smoothstep(260.,1390.,length(vec2(.8*p.x+93.,p.y+.26*p.x-132.)));
 float sun=.60*copse+.33*sweep+.09+.055*w+.13*glade;
 sun=mix(sun,.73,.34*glade);
 vec3 col=mix(vec3(.116,.437,.363),vec3(.457,.755,.386),smoothstep(.25,.58,sun));
 return mix(col,vec3(.753,.894,.42),smoothstep(.54,.91,sun));
}
vec3 shaded(vec3 c,float d){
 float pool=1.-smoothstep(-8.,65.,d);
 float ink=1.-smoothstep(-13.,17.,d);
 return mix(mix(c,c*vec3(.417,.638,.911),.76*pool),vec3(.062,.223,.189),.79*ink);
}
`

function canopy(root,uniforms){
 // The woven surface catches shadow over the existing, much shorter grass.
 // Its depth sinks into the bed under each figure and rises between the limbs.
 const geo=new T.PlaneGeometry(2,2,296,192)
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:true,
  vertexShader:shared+`
   varying vec2 lawn;
   varying vec3 pigment;
   varying float gap,gust;
   void main(){
    vec2 u=vec2(position.x,-position.y);
    lawn=u*vec2(2760.,1920.)*(.59+.41*abs(u));
    vec2 pressure=footprint(lawn);
    gap=pressure.x;
    gust=wind(lawn,0.);
    // The distant ends of the legs are outside the base lawn's two
    // pressure circles. Keep the shaded canopy above that taller grass.
    float h=bedHeight(gap,gust)+15.*pressure.y*(1.-smoothstep(17.,52.,gap));
    pigment=grass(lawn,gust);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(lawn.x,-855.+h,lawn.y,1.);
   }`,
  fragmentShader:shared+`
   varying vec2 lawn;
   varying vec3 pigment;
   varying float gap,gust;
   // A breeze separates the leaves overhead, opening little almond-shaped
   // windows in the shade. The penumbra belongs to the world, not the lens.
   float opening(vec2 p){
    vec2 cell=floor(p);
    float h=hash(cell);
    vec2 f=fract(p)-.5-.37*(vec2(h,hash(cell+8.73))-.5);
    vec2 a=normalize(vec2(.55,2.*h-1.));
    vec2 v=vec2(dot(f,a),dot(f,vec2(a.y,-a.x)))*vec2(3.5,6.+4.*h);
    v*=1.+.91*hash(cell-3.85);
    return 1.-smoothstep(.22,1.,dot(v,v)+.36*abs(v.y));
   }
   void main(){
    // Low branches stir more slowly than the grass under them. Break the
    // penumbra with long leaf-shaped flecks, then stipple the contact edge.
    vec2 p=lawn+vec2(24.*sin(.94*t+.004*lawn.y),18.*sin(1.31*t-.002*lawn.x));
    vec2 q=vec2(p.x+.54*p.y,p.y-.54*p.x);
    float leaves=wash(q*vec2(.0065,.014)+3.1);
    float shade=wash(p*.0021+vec2(4.6,3.1))+.32*(leaves-.5);
    float dap=smoothstep(.51,.79,shade);
    float fleck=smoothstep(.62,.77,leaves);
    float speck=opening(.009*q+.37*leaves)*smoothstep(.55,.78,shade);
    vec2 stroke=vec2(lawn.x+.52*lawn.y+8.*gust,lawn.y);
    float tooth=wash(stroke*vec2(.086,.028));
    vec3 c=mix(pigment,vec3(.121,.431,.368),.54*dap);
    c+=vec3(.174,.138,.051)*fleck*(1.-.44*dap)+.046*(tooth-.5);
    c+=vec3(.24,.19,.087)*speck;
    float d=gap+19.*(tooth-.51)+12.*smoothstep(.61,.77,tooth);
    for(int i=0;i<4;i++){
     if(i>=count)break;
     vec2 b=rest[i].zw;
     vec2 ray=(lawn-rest[i].xy+b*27.)/length(b);
     float proj=length((ray-vec2(54.,-57.))*vec2(.94,1.09))+13.*(tooth-.51);
     float penumbra=1.-smoothstep(94.,213.,proj);
     c*=1.-penumbra*vec3(.5,.36,.159);
    }
    float opacity=mix(.56+.15*dap,.96,1.-smoothstep(5.,43.,d));
    gl_FragColor=vec4(shaded(c,d),opacity);
   }`
 })
 const bed=add(root,geo,mat)
 bed.frustumCulled=false
 bed.renderOrder=-3
}

function batch(root,uniforms,geo,rows,shader){
 const src=new T.InstancedInterleavedBuffer(new Float32Array(rows),8)
 geo.instanceCount=rows.length/8
 geo.setAttribute('seed',new T.InterleavedBufferAttribute(src,4,0))
 geo.setAttribute('shape',new T.InterleavedBufferAttribute(src,4,4))
 const m=add(root,geo,new T.ShaderMaterial({uniforms,side:T.DoubleSide,...shader}))
 m.frustumCulled=false
 return m
}
const flat='varying vec3 paint;void main(){gl_FragColor=vec4(paint,1.);}'

// Seed = root xz, height and half-width. Shape = fan direction xz, curl, dye.
// The same curve carries the glint; its centre is a vertex of the ribbon.
const blade=shared+`
attribute vec4 seed,shape;
vec3 bend(float f,float side,float d,out float gust){
 vec2 root=seed.xy,dir=shape.xy;
 float free=smoothstep(2.,104.,d);
 float h=mix(14.,seed.z,free);
 gust=wind(root,f*(.51+.24*shape.z));
 vec2 drift=vec2(.31+.34*gust,-.21+.13*sin(.006*root.x-1.65*t+.46*f));
 vec2 curl=dir*shape.z;
 vec2 run=(.22*dir+f*(drift+.63*curl))*f;
 float lift=f*(1.87-.51*f-.38*shape.z*f*f-.076*gust*f);
 vec2 axis=normalize(.82*dir+.45*drift);
 run+=vec2(-dir.y,dir.x)*(.56*f*(1.-f))*shape.w;
 vec2 across=vec2(-axis.y,axis.x)*side*seed.w*(.43+.57*free);
 vec2 p=root+h*run+across;
 return vec3(p.x,-855.+h*lift,p.y);
}
`

function blades(root,uniforms,R){
 const geo=new T.InstancedBufferGeometry(),pos=[],index=[]
 // Swelling waist, narrowing hooked tip. A small fold splits the light plane.
 for(const [f,r] of [[0,.38],[.37,.89],[.62,1],[.78,.79],[.91,.42],[1,0]]){
  const k=pos.length/3
  for(const s of [-1,0,1])pos.push(s*r,f,s)
  if(k)for(let j=k;j<k+2;j++)index.push(j-3,j-2,j,j,j-2,j+1)
 }
 data(geo,'position',pos)
 geo.setIndex(index)
 const reeds=[],drops=[]
 // Irregular runs of neighbouring fans, with common lean and local offsets.
 for(let i=0;i<530;i++){
  const x=R(-2530,2530),z=R(-1750,1480),a=R(-2.9,.46)
  const span=R(55,240),n=Math.floor(R(2,7)),lean=R(-1.1,1.1),tone=R(-1,1)
  const h=R(84,126),w=R(3.8,8.8)
  for(let j=0;j<n;j++){
   const u=j/(n-1)-.5,b=a+u*lean,l=span*u
   const px=x-l*sin(b)+R(-21,21),pz=z+l*cos(b)+R(-17,17)
   const size=R(.83,1.14),m=Math.floor(R(3,8))
   for(let k=0;k<m;k++){
    const fan=b+(k/(m-1)-.5)*R(.75,1.9)
    const row=[px+R(-14,14),pz+R(-14,14),h*size*R(.81,1.13),w*R(.73,1.11),
     cos(fan),sin(fan),R(.63,1.25),tone+R(-.28,.28)]
    reeds.push(...row)
    if(row[2]>103&&R()<.056)drops.push(...row)
   }
  }
 }
 const tips=batch(root,uniforms,geo,reeds,{
  transparent:true,depthWrite:true,forceSinglePass:true,
  vertexShader:blade+`
   varying vec4 paint;
   varying float rib;
   void main(){
    float f=position.y,s=position.z,d=footprint(seed.xy).x,w;
    vec3 p=bend(f,position.x,d,w);
    p.y+=seed.w*(1.-abs(s))*sin(f*3.14159)*.42;
    vec3 c=grass(seed.xy,w);
    c*=.78+.25*f+.111*shape.w+.062*s;
    c+=vec3(.103,.098,.031)*smoothstep(.72,1.,f)*(.76+.53*shape.w);
    // Feather the stalk where it emerges through the thatch. The extreme
    // tip can also bow back under the surface without switching on or off.
    float above=p.y+855.-bedHeight(d,w);
    paint=vec4(shaded(c,d+10.*f),.23+.77*smoothstep(-4.,18.,above));
    rib=s;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec4 paint;
   varying float rib;
   void main(){
    float edge=smoothstep(.72,1.,rib);
    gl_FragColor=vec4(paint.rgb+edge*vec3(.074,.065,.02),paint.a);
   }`
 })
 tips.renderOrder=-2
 fringe(root,uniforms,geo)
 const dot=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 const dew=batch(root,uniforms,dot,drops,{
  transparent:true,depthWrite:false,side:T.FrontSide,
  vertexShader:blade+`
   varying vec2 st;
   varying float flare;
   void main(){
    float d=footprint(seed.xy).x,w;
    vec3 p=bend(.91,0.,d,w);
    p.y+=seed.w*.51;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    vec3 view=normalize(cameraPosition-p);
    float glint=cos(5.4*view.x+4.3*view.z+shape.z*17.+1.84*w+.002*seed.y);
    flare=smoothstep(.68,1.,glint);
    st=position.xy*5.;
    eye.xy+=st*(1.+seed.w*.59)*smoothstep(77.,134.,d);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec2 st;
   varying float flare;
   void main(){
    float r=length(st);
    float bead=1.-smoothstep(.64,1.,r);
    float light=1.-smoothstep(.19,.59,length(st-vec2(-.21,.24)));
    vec2 ray=abs(st);
    float star=exp(-4.7*min(ray.x,ray.y)-.62*r);
    float shine=flare*(.51*exp(-r*r*.21)+1.74*star);
    vec3 c=mix(vec3(.98,.72,.21),vec3(1.,1.,.875),clamp(light+shine,0.,1.));
    gl_FragColor=vec4(c,min(1.,.76*bead+shine));
   }`
 })
 dew.renderOrder=-1
}

// Tiny broken edges of light on the near sides of cuffs and shoes. Grow
// these in the pressed-down space, using the same anchors as the shade.
function fringe(root,uniforms,ribbon){
 const R=random(5219),rows=[],geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',ribbon.getAttribute('position'))
 geo.setIndex(ribbon.index)
 // Signed attachment: 1 hand, 2 boot. Offsets are outwards and down.
 const marks=[[-1,-43,34],[1,-36,30],[-2,13,43],[2,13,44],[-2,-69,-39]]
 for(let i=0;i<4;i++)for(const [joint,x,z] of marks){
  const n=Math.floor(R(3,7)),lean=R(-4,8)
  for(let j=0;j<n;j++){
   const f=j/(n-1)-.5
   const length=R(54,70)+(Math.abs(joint)===2?9:0)
   rows.push(x+f*29,z+R(-6,7),i,joint,lean+f*21,R(-21,-11),length,R(3.4,5.4))
  }
 }
 batch(root,uniforms,geo,rows,{
  vertexShader:shared+`
   attribute vec4 seed,shape;
   varying vec3 paint;
   void main(){
    int i=int(seed.z);
    if(i>=count){gl_Position=vec4(0.,0.,2.,1.);return;}
    float side=sign(seed.w),f=position.y;
    int foot=2*i+(side<0.?0:1);
    vec2 q=vec2(seed.x*side,seed.y)+(abs(seed.w)<1.5?downWrist[foot]:downFoot[foot]);
    vec2 b=rest[i].zw;
    vec2 p=rest[i].xy+vec2(b.y,-b.x)*q.x+b*q.y;
    vec2 reach=shape.xy+vec2(5.*wind(p,.24*f),0.);
    p+=length(b)*(reach*f*f+vec2(position.x*shape.w,0.));
    float h=shape.z*f*(1.46-.46*f)*mix(1.,length(b),.53)*mix(.405,1.,smoothstep(-3.,17.,stamped(i,q)));
    paint=mix(vec3(.097,.335,.21),vec3(.595,.798,.38),f*f)+.037*position.z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,-855.+h,p.y,1.);
   }`,
  fragmentShader:flat
 })
}

function flowers(root,uniforms,R){
 // A second, much finer scale than the hill daisies: five cupped petals
 // around a raised honey centre. The leaves and blossoms ride the same stem.
 const geo=new T.InstancedBufferGeometry(),pos=[],dye=[],rows=[]
 function v(a,r,y,c){
  pos.push(r*cos(a),y,r*sin(a));dye.push(...c)
 }
 const stem=[.21,.49,.23],leaf=[.62,.84,.32],base=[.82,.73,.62]
 const light=[1,.996,.927],gold=[1,.681,.086]
 for(let j=0;j<2;j++){
  const a=j*Math.PI
  v(a*.5,-.092,0,stem);v(a*.5,.092,0,stem);v(a*.5,0,1,stem)
  v(a,0,.61,stem);v(a+.43,1.26,.76,leaf);v(a,2.1,.82,leaf)
 }
 for(let i=0;i<5;i++){
  const a=i*tau/5,r=R(.87,1.12),h=R(1.009,1.04)
  v(a,0,1,base);v(a-.51,r*.71,h,light);v(a-.23,r,h,light)
  v(a,0,1,base);v(a-.23,r,h,light);v(a+.24,r,h,light)
  v(a,0,1,base);v(a+.24,r,h,light);v(a+.51,r*.71,h,light)
  v(a,0,1.053,gold);v(a,.34,1.02,gold);v(a+tau/5,.34,1.02,gold)
 }
 data(geo,'position',pos);data(geo,'dye',dye)
 const patches=[[-409,116],[-522,-153],[-279,302],[367,-222],[451,64],
  [213,321],[-107,-394],[-803,374],[935,-364],[768,251],[-306,629]]
 for(let j=0;j<28;j++){
  const a=R(0,tau),r=R(910,1720)
  patches.push([1.33*r*cos(a),r*sin(a)])
 }
 for(const [x,z] of patches){
  const n=R(3,8),hue=R(),a=R(0,tau)
  for(let j=0;j<n;j++){
   const u=j*2.4+a,s=R(16,41)*Math.sqrt(j),angle=R(0,tau)
   rows.push(x+s*cos(u),z+s*sin(u),R(89,131),R(6,13),cos(angle),sin(angle),hue,R(-.3,.3))
  }
 }
 batch(root,uniforms,geo,rows,{
  vertexShader:shared+`
   attribute vec4 seed,shape;
   attribute vec3 dye;
   varying vec3 paint;
   void main(){
    float d=footprint(seed.xy).x;
    float f=min(position.y,1.),w=wind(seed.xy,.64*f);
    float free=smoothstep(56.,119.,d);
    vec2 off=mat2(shape.x,shape.y,-shape.y,shape.x)*position.xz*seed.w;
    vec2 q=seed.xy+(off+f*f*vec2(11.+14.*w,14.*shape.w))*free;
    float h=seed.z*position.y-4.*w*f+off.x*shape.w;
    vec3 petal=mix(vec3(1.),vec3(.72,.81,1.08),smoothstep(.53,.88,shape.z));
    paint=dye*(dye.b>.5?petal:vec3(1.));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(q.x,-855.+h*free,q.y,1.);
   }`,
  fragmentShader:flat
 })
}

export function create(root,cam){
 const R=random(123891)
 const rest=Array.from({length:4},()=>new T.Vector4())
 const uniforms={t:{value:0},rest:{value:rest},count:{value:0}}
 canopy(root,uniforms)
 blades(root,uniforms,R)
 flowers(root,uniforms,R)
 return function frame(t,{actors}){
  uniforms.t.value=t
  const n=Math.min(rest.length,Math.floor(actors.length/2))
  uniforms.count.value=n
  for(let i=0;i<n;i++){
   const [x,z]=actors[2*i],[u,v]=actors[2*i+1]
   // Local contact centres are at -23 and +196 along the head-to-coat axis.
   const dx=(u-x)/219,dz=(v-z)/219
   rest[i].set(x+23*dx,z+23*dz,dx,dz)
  }
 }
}
