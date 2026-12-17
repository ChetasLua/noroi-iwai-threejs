// The evening local. All distances in mm, colours in the display space of hill.js.
import {T,add,vec,group,data,sin,cos,random,tau} from '../math.js'

export const active=(t,{place,street,weather})=>place==='sunset'

const light = `
uniform float seconds;
const vec2 setting=vec2(.093,.021); // solar direction on hill's -Z plane
float bell(float x){return exp(-x*x);}
float hash(vec2 p){
 vec3 k=fract(p.xyx*vec3(.1031,.11369,.13787));
 k+=dot(k,k.yzx+19.19);
 return fract((k.x+k.y)*k.z);
}
float wash(vec2 p){
 vec2 f=fract(p);f*=f*(3.-2.*f);p=floor(p);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);
}
`

// Two depth-tested washes: high cirrus beyond the bay, and light suspended
// *between* the far blocks and the local line. Leave the swallows in front.
function air(root,uniforms){
 const vertexShader=`
  varying vec3 ray;
  void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   ray=p.xyz-cameraPosition;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`
 const layers=light+`
  varying vec3 ray;
  float scud(vec2 p){
   mat2 m=mat2(1.83,-1.08,1.08,1.83);
   return .51*wash(p)+.26*wash(m*p)+.139*wash(m*m*p)+.091*wash(m*m*m*p);
  }
  void main(){
   vec2 p=ray.xy/(-ray.z),d=p-setting;
   float r=length(d),a=seconds*.0036;
   #ifdef CIRRUS
    vec2 wind=p+vec2(a,-a*.15);
    float curl=scud(wind*vec2(17.,56.)+vec2(7.,2.));
    float h=wind.y-.074-.27*abs(wind.x+.02)-.028*(curl-.5);
    float w=scud(vec2(wind.x*7.,h*39.)+.83*curl);
    float shape=.71*w+.29*curl-.512-.143*bell(r*6.)-.084*bell(h*32.);
    float mist=smoothstep(.026,.099,p.y);
    float mass=smoothstep(-.037,.025,shape)*mist;
    vec3 tops=mix(vec3(.929,.492,.437),vec3(.353,.288,.521),smoothstep(.09,.282,p.y));
    vec3 rim=mix(vec3(1.,.84,.514),vec3(.974,.565,.479),smoothstep(.122,.237,p.y));
    float edge=1.-smoothstep(.013,.031,shape);
    vec3 clouds=mix(tops,rim,.72*edge+.18*curl+.08);
    // Grade the aureole, not the disk. Narrow streaks of vapour across it.
    float halo=bell(r*5.93)*smoothstep(-.071,-.003,p.y);
    float outside=.71*smoothstep(.023,.0266,r)+.29*smoothstep(.021,.047,r);
    vec3 amber=mix(vec3(1.,.471,.316),vec3(1.,.719,.431),bell(r*16.7));
    float streak=scud((p+vec2(a,0.))*vec2(15.,317.));
    float veil=smoothstep(.535,.633,streak)*bell(d.y*27.);
    float filament=bell((d.y+.011+.003*streak)*766.)*bell(d.x*14.);
    float shaft=wash(vec2(d.x/max(.021,abs(d.y))*4.+a,3.));
    float v=halo*(outside*(.657+.105*shaft)+.176*veil+.22*filament);
    float c=mass*.83;
    gl_FragColor=vec4((clouds*c+amber*v*(1.-c))/max(.001,c+v*(1.-c)),c+v*(1.-c));
   #else
    float low=bell((p.y+.047)*9.);
    float shaft=wash(vec2(d.x/(.28-d.y)*8.+a*3.,7.));
    float gold=bell(d.x*4.6)+.277*bell((p.x+.133)*8.);
    vec3 haze=mix(vec3(.564,.475,.687),vec3(1.,.79,.555),gold);
    float feather=smoothstep(-.29,-.17,p.y)*(1.-smoothstep(.043,.127,p.y));
    gl_FragColor=vec4(haze,feather*low*(.27+.16*gold+.32*gold*shaft));
   #endif
  }`
 for(const [depth,top,bottom,defines] of [[156000,.32,-.10,{CIRRUS:1}],[46200,.17,-.35,{}]]){
  const g=new T.PlaneGeometry(depth*1.26,(top-bottom)*depth)
  const m=new T.ShaderMaterial({uniforms,defines,vertexShader,fragmentShader:layers,transparent:true,depthWrite:false})
  add(root,g,m,0,depth*(top+bottom)/2,-depth)
 }
}

// Each batch has a local street bearing. The carriages share a transform
// but not a draw call with the town; all the other solids stay put.
const facade=1,tile=2,glass=3,paint=4,concrete=5
function workshop(root,material){
 const boxes=[],round=[],unit=vec(0,1,0),frame=new T.Matrix4()
 function street(x=0,z=0,yaw=0){
  frame.makeRotationY(yaw).setPosition(x,0,z)
 }
 function put(parts,mid,q,size,c,k){
  const matrix=new T.Matrix4().compose(mid,q,size).premultiply(frame)
  parts.push([matrix,(c>>16)/255,((c>>8)&255)/255,(c&255)/255,k])
 }
 function box(x,y,z,w,h,d,c,k=0,tilt=0){
  put(boxes,vec(x,y,z),new T.Quaternion().setFromAxisAngle(vec(0,0,1),tilt),vec(w,h,d),c,k)
 }
 function rod(x,y,z,X,Y,Z,r,c,k=0){
  const axis=vec(X-x,Y-y,Z-z),size=vec(r,axis.length(),r)
  put(round,vec((x+X)/2,(y+Y)/2,(z+Z)/2),new T.Quaternion().setFromUnitVectors(unit,axis.normalize()),size,c,k)
 }
 function finish(){
  for(const parts of [boxes,round]){
   if(!parts.length)continue
   const geo=parts===boxes?new T.BoxGeometry():new T.CylinderGeometry(1,1,1,16)
   const mesh=new T.InstancedMesh(geo,material,parts.length),coats=[]
   parts.forEach(([matrix,...rgba],i)=>{mesh.setMatrixAt(i,matrix);coats.push(...rgba)})
   geo.setAttribute('pigment',new T.InstancedBufferAttribute(new Float32Array(coats),4))
   root.add(mesh)
  }
 }
 return {street,box,rod,finish,point:(x,y,z)=>vec(x,y,z).applyMatrix4(frame)}
}

function townMaterial(uniforms){
 return new T.ShaderMaterial({uniforms,vertexShader:`
  attribute vec4 pigment;
  varying vec4 dye;
  varying vec3 p,n;
  varying vec2 st,span;
  void main(){
   mat4 m=modelMatrix*instanceMatrix;
   vec3 size=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));
   span=abs(normal.y)>.5?size.xz:abs(normal.x)>.5?size.zy:size.xy;
   dye=pigment;st=uv;
   n=normalize(mat3(m)*normal);
   p=(m*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,fragmentShader:light+`
  varying vec4 dye;
  varying vec3 p,n;
  varying vec2 st,span;
  float band(float u,float h,float w){return 1.-smoothstep(h-w,h+w,abs(u));}
  void main(){
   vec3 v=p-cameraPosition,N=normalize(n);
   vec2 ray=v.xy/(-v.z)-setting;
   float dist=length(v),sun=bell(length(ray)*4.);
   float bounce=max(0.,N.y*.77-N.z*.34-sign(ray.x)*N.x*.53);
   vec3 col=dye.rgb*(.825+.175*abs(N.z)+.21*N.y)+vec3(.4,.203,.098)*bounce;
   float k=floor(.5+dye.a);
   if(k==1. && abs(N.y)<.1){
    vec2 cell=st*max(vec2(1.),floor(span/vec2(1090.,1610.)+.25));
    vec2 id=floor(cell),uv=fract(cell)-.5,aa=max(vec2(.006),fwidth(cell)*.51);
    float family=hash(floor(span*.021)+floor(dye.rb*241.));
    float f=hash(id+floor(span*.021)+family);
    float pane=band(uv.x,.369,aa.x)*band(uv.y,.301,aa.y);
    float phase=(f-.75)*14.;
    float on=smoothstep(phase,phase+.38,seconds)*step(.69,f);
    float drape=smoothstep(-.025,.025,uv.x+.48-.63*smoothstep(.45+f,1.45+f,seconds)*step(.86,f));
    vec3 room=mix(vec3(.168,.164,.286),vec3(.558,.462,.536),.21+f*.61+.34*uv.y);
    float slat=step(.827,f)*smoothstep(-.22,.32,.1+uv.y+.11*sin(uv.x*7.+5.1*family));
    room=mix(room,vec3(1.,.772,.501),on*(.36+.64*drape));
    room=mix(room,vec3(.48,.321,.419),slat*(.62+.17*cos(23.6*uv.y)));
    room+=vec3(.144,.076,.048)*step(.625,uv.x*1.9+uv.y+.43*f)*step(.34,f);
    float blind=smoothstep(.386-f,.416-f,uv.y)*step(f,.46);
    room=mix(room,vec3(.43,.36,.45)+.04*cos(cell.y*68.),blind*.77);
    // Reflected sky belongs to the block, blinds and occupants to a
    // single pane. The small mullion glints change with the moving lens.
    float facing=dot(N,-normalize(v));
    float stroke=uv.y+(.31+.09*family)*uv.x-.42*family+.23-.67*ray.x;
    float sunrail=bell(stroke*9.)*smoothstep(.56,.94,f);
    float milk=bell((stroke+.12)*3.)*(.43+.57*family);
    room+=vec3(.179,.117,.068)*milk+vec3(.422,.193,.067)*sunrail;
    room=mix(room,vec3(.46,.516,.677),(.218+.31*(1.-facing))*(1.-on));
    room*=1.-.44*band(uv.x,.019,aa.x);
    room*=1.-.31*smoothstep(.145,.18,uv.y)-.33*band(uv.y-.175,.016,aa.y);
    col*=.8+.2*smoothstep(-.488,-.271,uv.y);
    col=mix(col,room,pane);
    col+=.12*band(uv.y+.353,.032,aa.y);
    col+=vec3(.104,.061,.03)*sunrail*band(uv.x-.069,.019,aa.x);
   }else if(k==2. && N.y>.41){
    vec2 u=st*span/vec2(201.,156.),foot=fwidth(u);
    vec2 a=max(vec2(.01),.51*foot),q=fract(u+.5)-.5;
    vec2 ink=1.-smoothstep(vec2(.21),vec2(.69),foot);
    float roll=sin(q.y*6.283185)*ink.y;
    col*=.685+.14*hash(floor(u))*ink.x*ink.y+.067*roll;
    col*=1.-.32*band(q.x,.046,a.x)*ink.x;
    col+=vec3(.165,.104,.087)*band(q.x-.136,.039,a.x)*(.53+.44*roll)*ink.x;
    col+=vec3(.247,.136,.088)*band(q.y-.21,.054,a.y)*bounce*ink.y;
   }else if(k==3. && N.z>.5){
    // Light inside the carriage, interrupted by commuters and door frames.
    float shade=band(st.x-.5,.462,.055)*band(st.y-.5,.40,.055);
    float seat=hash(floor(dye.rg*255.+.5));
    vec2 seatPos=st-vec2(.18+.651*seat,.36+.11*seat);
    float figure=bell(seatPos.x*7.5)*bell(seatPos.y*7.)+
     .89*bell(seatPos.x*4.1)*bell((st.y-.139)*6.4);
    col*=.45+.55*shade;
    col*=1.-.62*figure*step(.36,seat);
    col+=vec3(.14,.11,.08)*band(st.y-.784,.038,.052);
   }else if(k==4.){
    float h=N.y;
    float joint=abs(mod(p.x,1800.)-900.);
    float worn=wash(p.xy*.049)+.36*wash(p.xy*.18);
    float shadow=.48*bell((joint-87.)*.022)+.32*bell((p.y+676.)*.019);
    col=dye.rgb*(.71+.247*smoothstep(-.74,.05,h)-.28*shadow);
    col+=vec3(.17,.129,.124)*smoothstep(.19,.74,h);
    col+=vec3(.52,.327,.125)*smoothstep(.638,.79,h)*(.62+.38*worn);
    col+=vec3(.54,.361,.168)*bell(ray.x*9.)*smoothstep(.54,.84,h);
    col-=vec3(.148,.15,.172)*smoothstep(1.096,1.23,worn);
   }else if(k==5.){
    float q=abs(mod(p.x+900.,1800.)-900.);
    float streak=wash(vec2(p.x*.051,p.y*.009));
    col*=.79+.123*streak+.151*wash(p.xy*.17);
    col*=1.-.5*bell(q/6.)-.29*bell((q-900.)/179.);
    col+=vec3(.47,.237,.136)*smoothstep(-753.,-731.,p.y);
   }
   float fog=1.-exp(-.00002*max(0.,dist-11600.));
   vec3 mist=mix(vec3(.655,.45,.553),vec3(1.,.681,.459),sun);
   col=mix(col,mist,.73*fog)+vec3(1.,.53,.209)*sun*(.058+.422*fog);
   gl_FragColor=vec4(col,1.);
  }`})
}

// Thin enamel skins follow the existing 61/39 mm tubes in hill.walk.
// Couplers, reflectors and anchor shoes sit on the real 1800 mm centres.
function overlook({street,box,rod}){
 street(0,-3440)
 const pearl=0x8b8cb2,collar=0x646280,iron=0x423951
 box(0,-792,134,9000,124,12,0x625f86,concrete)
 box(0,-731,131,9000,15,26,0xb59898,concrete)
 for(const [y,r] of [[122,64],[-171,42],[-476,42]]){
  rod(-4500,y,0,4500,y,0,r,pearl,paint)
  for(let x=-2700;x<=2700;x+=1800){
   rod(x-98,y,0,x+98,y,0,r+5,collar,paint)
   for(const s of [-1,1]){
    rod(x+s*72,y,0,x+s*91,y,0,r+8,pearl,paint)
    rod(x+s*95,y,0,x+s*101,y,0,r+6,iron)
   }
  }
 }
 for(let x=-2700;x<=2700;x+=1800){
  rod(x,-717,0,x,185,0,65,pearl,paint)
  rod(x,171,0,x,201,0,73,collar,paint)
  rod(x,201,0,x,209,0,65,0xa69189)
  rod(x,-708,0,x,-645,0,77,collar,paint)
  rod(x,-656,0,x,-642,0,81,pearl,paint)
  box(x,-713,0,262,28,237,iron)
  for(const s of [-1,1])rod(x+s*97,-703,81,x+s*97,-679,81,17,0x978190)
  rod(x,87,39,x,87,77,38,iron)
  rod(x,87,76,x,87,81,30,0xcc7651)
  rod(x,93,81,x,93,84,19,0xffc470)
  for(let y of [-171,-476])rod(x,y,51,x,y,72,19,collar)
 }
}

function aerial({rod},x,y,z,h){
 const graphite=0x38334c
 rod(x,y,z,x,y+h,z,29,graphite)
 rod(x-474,y+h-71,z-73,x+537,y+h-16,z+41,18,graphite)
 for(let i=0;i<5;i++){
  const a=x-422+i*217,b=y+h-68+i*12
  rod(a-89,b,z-249,a+89,b,z+249,14,graphite)
 }
 rod(x,y+h*.44,z,x-369,y+h-65,z-37,12,graphite)
}

// A recognisable high point on the left, well outside the arc of the wave.
function cistern({box,rod},x,y,z){
 const steel=0x39304b
 for(const i of [-1,1]){
  for(const j of [-1,1])rod(x+i*534,y,z+j*564,x+i*534,y+1267,z+j*564,57,steel)
  rod(x+i*534,y,z+564,x-i*534,y+1197,z+564,31,steel)
  rod(x+534,y,z+i*564,x+534,y+1197,z-i*564,31,steel)
 }
 box(x,y+1189,z,1671,138,1730,steel)
 rod(x,y+1242,z,x,y+2558,z,804,0x706179)
 for(let a of [1283,1690,2140,2539])rod(x,y+a,z,x,y+a+59,z,841,0x473f59)
 rod(x,y+2572,z,x,y+2657,z,819,0xba826e)
 rod(x,y+2637,z,x,y+2758,z,264,steel)
 for(const j of [-1,1])rod(x+915,y,z+216+j*217,x+915,y+2806,z+216+j*217,26,steel)
 for(let i=0;i<9;i++)box(x+917,y+328+i*285,z+216,54,36,463,steel)
}

function apartments(kit,x,z,y,w,d,bearing,color){
 const {street,box,rod}=kit
 street(x,z,bearing)
 box(0,y-4250,0,w,8500,d,color,facade)
 box(0,y-52,0,w+348,177,d+373,0x554e6a)
 box(0,y+42,0,w+462,58,d+457,0xb18b8a)
 for(let i=1;i<5;i++){
  let h=y-1700*i
  box(0,h,d*.5+212,w+310,152,683,0x59516d)
  box(0,h+287,d*.5+491,w+261,449,86,color)
  box(0,h+529,d*.5+487,w+324,49,124,0xab8480)
  for(let j=-1;j<2;j++)box(j*w*.465,h+844,d*.5+146,104,1689,526,0x574f69)
  if(x>0){
   box(0,h+688,d*.5+510,w+322,36,56,0x524657)
   for(let j=-4;j<=4;j++)box(j*w*.119,h+616,d*.5+507,33,176,39,0x524657)
  }
 }
 rod(w*.44,y-6610,d*.5+62,w*.44,y,d*.5+62,51,0x443851)
 box(-w*.273,y+504,-263,w*.268,898,d*.474,0x6f627b)
 box(-w*.273,y+987,-263,w*.304,82,d*.481,0xa7777a)
 for(let i=0;i<3;i++)box(-w*.273,y+366+162*i,d*.237-225,w*.194,71,98,0x494056)
}

// Local eaves run down Z. Two pitched slabs and mirror-cut plaster infill.
function house(kit,x,z,ridge,w,d,yaw,roof,wall,antenna){
 const {street,box,rod}=kit
 street(x,z,yaw)
 const pitch=.353,half=w/2,drop=half*Math.tan(pitch),y=ridge-drop
 box(0,y-2525,0,w-411,5100,d-428,wall,facade)
 for(let s of [-1,1]){
  const angle=-s*pitch
  box(s*(half*.5-drop*.5*Math.tan(pitch)),ridge-drop,0,half/cos(pitch),drop/cos(pitch),d-431,wall,0,angle)
  box(s*w*.25,ridge-drop*.5,0,half/cos(pitch)+33,118,d,roof,tile,angle)
  box(s*w*.25,ridge-drop*.5-68,d*.5-33,half/cos(pitch)+13,96,82,0x342e49,0,angle)
  box(s*w*.25,ridge-drop*.5+17,d*.5+6,half/cos(pitch)+13,45,55,0xb47672,0,angle)
  box(s*half,y-52,0,115,103,d+75,0x3b334f)
  rod(s*(half-88),y-36,d*.305,s*(half-88),y-4620,d*.305,42,0x48384b)
 }
 rod(0,ridge+57,-d*.5-74,0,ridge+57,d*.5+74,92,0x423853)
 rod(0,ridge+96,-d*.5-82,0,ridge+96,d*.5+82,62,0x835f6f)
 rod(0,ridge+63,d*.5+53,0,ridge+63,d*.5+97,96,0x41354c)
 rod(0,ridge+63,d*.5+93,0,ridge+63,d*.5+110,49,0x926b75)
 box(0,y+185,d*.5-206,w*.167,126,52,0x43374b)
 box(0,y-1501,d*.5-124,w-273,105,502,0x443550)
 if(antenna)aerial(kit,-w*.21,ridge-drop*.53,0,antenna)
 else{
  box(-w*.285,ridge-drop*.44,-596,416,707,454,0x70556a)
  box(-w*.285,ridge-drop*.44+341,-596,538,87,552,0x48415b)
 }
}

function rooftops(kit){
 const {street,box}=kit
 // Distant headlands break up the repeated square blocks on the bluff.
 const R=random(18917)
 for(let s of [-1,1]){
  for(let x=30600;x<70200;x+=R(3420,7090)){
   const z=-R(101000,125000)
   street(s*x,z,R(-.54,.47))
   const top=R(2020,6870),w=R(2350,6890)
   if(s===-1&&x/(-z)<.38)continue
   box(0,top-6050,0,w,12100,4160,0x715981)
   box(w*.24,top+380,0,w*.376,878,2860,0x78678c)
  }
 }
 apartments(kit,-15650,-43500,1450,8160,3190,-.294,0x796d87)
 cistern(kit,3070,1518,-455)
 aerial(kit,-2200,2474,0,1214)
 // The return of the school hides the vanishing end of the viaduct.
 apartments(kit,-3230,-30700,-806,5180,3440,-.22,0x7b6479)
 apartments(kit,9680,-27100,-1097,5320,3570,-.21,0x926e76)
 house(kit,-11900,-23700,-1720,4140,3560,-.26,0x574a6a,0x977788,0)
 house(kit,-7380,-17900,-1720,4530,4030,.56,0x504361,0xa98482,947)
 house(kit,-3390,-16900,-2220,3620,3330,-.74,0x765169,0x8b6e77,0)
 house(kit,-5700,-11900,-2160,3940,3680,-1.07,0x40445f,0x7f697e,0)
 house(kit,10620,-19630,-1530,4390,3830,-.38,0x605371,0x9d8190,1240)
 house(kit,6770,-18550,-1770,3570,3400,.69,0x915a65,0x846f82,0)
 house(kit,7450,-13100,-2660,3920,4470,.31,0x434060,0x8f7087,0)
 apartments(kit,16200,-34200,1320,6190,3870,.097,0x736787)
 aerial(kit,-1670,2320,163,1274)
 const y=2660,z=1032
 for(let x of [-537,2725])kit.rod(x,1380,z,x,y+117,z,33,0x53475e)
 kit.rod(-612,y,z,2800,y,z,29,0x514b62)
 return [kit.point(-537,y,z),kit.point(2725,y,z)]
}

// The line runs obliquely towards the school, beyond the power wires.
// Its scale follows the compressed storeys of the existing distant village.
function local(root,kit,material){
 const x=-14300,z=-39700,yaw=-.361
 kit.street(x,z,yaw)
 kit.box(-4000,-3392,0,36000,749,2510,0x433952)
 kit.box(-4000,-3037,0,36000,179,2840,0x776478)
 kit.box(-4000,-2890,556,36000,86,97,0x44334c)
 for(let u=-16500;u<13900;u+=5900){
  kit.box(u,-6000,0,1160,4840,1600,0x433953)
  kit.box(u,-3890,0,3120,486,1880,0x655670)
 }
 const route=group(root,x,0,z),cars=group(route)
 route.rotation.y=yaw
 const {box,finish}=workshop(cars,material)
 const skirt=0x372942,cream=0xc4a296,stripe=0xa9443c,ink=0x38324b
 for(let i=0;i<2;i++){
  const mid=-4100-8370*i
  box(mid,-2702,0,7730,290,1130,skirt)
  box(mid,-1900,0,8110,1360,1340,cream)
  box(mid,-1232,0,7926,185,1203,0x70627a)
  box(mid,-1315,0,8091,65,1370,0xf6b481)
  box(mid,-2270,0,8135,187,1386,stripe)
  box(mid,-1790,670,8070,705,56,ink)
  for(const s of [-1,1]){
   const end=mid+s*2640
   box(mid+s*1470,-1084,0,1901,178,821,0x826d80)
   box(end,-1961,708,768,1213,56,0x826472)
   for(let j of [-1,1])box(end+j*170,-1766,749,273,466,42,0xffb473,glass)
   box(mid+s*3371,-1755,728,528,574,64,0xc67f5f,glass)
  }
  for(let j=-3;j<=3;j++){
   box(mid+602*j,-1776,728,511,556,52,0xffcb83-(j+3+i*7)*0x030403,glass)
  }
  box(mid+4010,-1769,0,177,676,1323,ink)
  for(const s of [-1,1])box(mid+4109,-1787,s*298,42,453,493,0x745368)
  box(mid+4130,-1964,0,42,59,1182,0x41304b)
  box(mid+4010,-2320,0,196,299,1330,stripe)
  box(mid+4098,-1410,0,70,107,599,0xf8bb71)
  for(let s of [-1,1])box(mid+4117,-2262,452*s,67,139,174,0xffe899)
 }
 finish()
 return t=>{cars.position.x=-11100+7010*t}
}

// The same leftward front goes through loose leaves and two patches of
// susuki. Each plume shares the bend coordinates of its stalk, including
// tip lag. No integrator state to carry over a cut or shutter resample.
function breeze(root,uniforms,[left,right]){
 const R=random(39487),P=[],C=[],F=[],indices=[]
 function strip(steps,shape){
  for(let j=0;j<=steps;j++){
   let b=P.length/3
   for(const side of [-1,1]){
    const [x,y,z,c,params]=shape(j/steps,side)
    P.push(x,y,z);C.push(...c);F.push(...params)
   }
   if(j)indices.push(b-2,b-1,b,b-1,b+1,b)
  }
 }
 function tuft(cx,z,radius,height,count){
  for(let i=0;i<count;i++){
   const x=cx+R(-radius,radius),d=z+R(-101,101),a=R(-1,1)
   const h=height*R(.46,.92),width=R(8,21),tone=R(.41,.98)
   const bend=h*R(.062,.135)
   strip(7,(u,s)=>{
    let f=u*u,light=tone*u
    return [x+h*(a*.73*f-.15*u)+s*width*(1.-f),-941+h*(1.46*u-(.46+.51*a*a)*f),
     d+a*f*84,[.182+.363*light,.169+.279*light,.246+.092*light],[x,u,bend,0]]
   })
  }
  for(let i=0;i<count/9;i++){
   const x=cx+R(-radius,radius),d=z+R(-85,92),h=R(.72,1.14)*height
   const reach=R(-.364,.058),amp=h*R(.079,.124)
   const stem=(u,offset,c)=>[x+reach*h*u*u+offset,-945+h*(1.192*u-.192*u*u),d,c,[x,u,amp,1]]
   strip(10,(u,s)=>stem(u,s*5,[.566,.397,.266]))
   // Branching awns, from the shaded underside to the sun-catching tips.
   for(let j=0;j<19;j++){
    const b=.725+.014*j,side=j%2?-1:1
    const l=R(.043,.142)*(1-.86*(j/19)**3),shine=R(.44,1)
    strip(3,(t,s)=>{
     const u=b+l*t,k=shine*(.58+t*.4)
     return stem(u,side*h*l*.25*t+s*(1-t*t)*10,[.54+k*.72,.31+k*.65,.234+k*.406])
    })
   }
  }
 }
 tuft(-2810,-3840,429,895,58)
 tuft(-3580,-3860,290,1080,37)
 tuft(3350,-3950,504,1250,58)
 tuft(4070,-4160,319,784,42)
 // Three pieces of linen on the east roof. The whole top seam is fixed;
 // the lower corners lift and then trail as the pressure front leaves.
 for(let [a,w,h,c] of [[.05,.245,844,[.717,.587,.651]],[.339,.31,1006,[.897,.704,.643]],[.712,.236,702,[.485,.457,.643]]]){
  for(let j=0;j<5;j++)strip(10,(u,s)=>{
   const v=(j+.5+s*.5)/5
   const p=left.clone().lerp(right,a+w*u)
   return [p.x,p.y-v*h,p.z,c,[u,v,a,2]]
  })
 }
 // Fold two asymmetric halves around the midrib. Centres remain well
 // beyond the actor line; these are not screen-facing particles.
 for(const [x,y,z,l] of [[-2260,1750,-4120,119],[-735,2570,-5270,142],
   [-3580,2030,-10150,123],[-4390,1350,-8170,97],
   [4340,1580,-4180,126],[4820,2350,-9400,143],[2670,3610,-8300,103]]){
  const tag=[x,y,z,-R(.1,tau)]
  for(let side of [-1,1])strip(9,(u,s)=>{
   const e=(s+1)*.5,f=sin(Math.PI*u)
   const color=side>0?[.541,.371,.179]:[.231,.227,.177]
   return [l*(.042*f+side*.214*e*f),l*(u-.5),l*(.17*f-.09*e*f),color,tag]
  })
  strip(2,(u,s)=>[s*2,-l*(.49+u*.192),0,[.35,.226,.178],tag])
 }
 const g=new T.BufferGeometry()
 data(g,'position',P);data(g,'base',C);data(g,'flow',F,4);g.setIndex(indices)
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:light+`
  attribute vec3 base;
  attribute vec4 flow;
  varying vec3 colorOut;
  mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  void main(){
   vec3 p=position;
   colorOut=base;
   if(flow.w<0.){
    float phase=-flow.w,t=seconds,spin=phase+3.08*t+.51*sin(phase+2.31*t);
    float drift=phase+2.52*t;
    p.xz=turn(spin)*p.xz;
    p.yz=turn(.49*cos(drift))*p.yz;
    p.xy=turn(-.78+.92*sin(drift))*p.xy;
    p+=flow.xyz;
    p.x-=t*(608.+42.*sin(phase))+122.*sin(drift);
    p.y-=t*(164.+44.*t)+91.*cos(drift)+34.*cos(2.*drift);
    p.z+=176.*cos(2.08*t+phase);
    colorOut+=vec3(.541,.306,.113)*smoothstep(.31,.982,cos(spin));
   }else if(flow.w>1.5){
    float u=flow.x,v=flow.y;
    float t=seconds+.54*flow.z-.36*v;
    float fold=sin(16.*u-4.6*t+flow.z*15.);
    float wind=.42+.18*sin(3.41*t)+.47*bell((t-2.28)*3.);
    p.x-=v*v*(365.*wind+41.*fold);
    p.y+=v*(147.*wind*wind+24.*fold);
    p.z+=v*(81.*fold+88.*wind);
    colorOut*=.94+.082*fold-.091*v;
   }else{
    float u=flow.y,arrival=seconds+.00032*flow.x-u*.24;
    float wave=.216*sin(2.41*arrival)+.164*sin(4.9*arrival+flow.x*.002);
    float gust=.56+.64*bell((arrival-1.38)*2.38)+wave;
    float bend=u*u*flow.z;
    p.x-=bend*gust;
    p.y-=bend*.26*gust*gust;
    p.z+=bend*.296*wave;
    colorOut+=vec3(.31,.171,.087)*u*u*(.44+.56*flow.w)*gust;
   }
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,fragmentShader:`
  varying vec3 colorOut;
  void main(){gl_FragColor=vec4(colorOut,1.);}`})
 add(root,g,mat).frustumCulled=false
}

export function create(root,cam){
 const uniforms={seconds:{value:0}},material=townMaterial(uniforms)
 const kit=workshop(root,material)
 air(root,uniforms)
 overlook(kit)
 const line=rooftops(kit)
 const train=local(root,kit,material)
 kit.finish()
 breeze(root,uniforms,line)
 return function frame(t){
  const s=t-21
  uniforms.seconds.value=s
  train(s)
 }
}
