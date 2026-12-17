// School hill · dimensions follow the walk, rails and coping in hill.js (mm).
import {T,add,vec,data,random,cos,sin,tau,mix,ease} from '../math.js'
import {canopy} from '../daylight.js'

export const active=(t,{place,street,weather})=>place==='road'

const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]
const drains=[[2480,-1940],[2490,-5570],[2490,-9780],[-2430,-3510],[-2430,-8490]]
const light=`
uniform float time;
// Display pigments. Keep the same low sun as the bluff, with cool sky fill.
vec3 air(vec3 p,vec3 c){
 vec3 v=p-cameraPosition;
 float mist=1.-exp(-length(v)*.000017);
 vec3 d=normalize(v)-normalize(vec3(-.29,.075,-1.));
 float bloom=exp(-dot(d,d)*16.);
 return mix(c,vec3(1.,.86,.735),mist*.76)+bloom*vec3(1.,.73,.34)*(.066+mist*.30);
}
`
const breeze=`
float sway(vec3 p,float t){
 float a=dot(p.xz,vec2(.0011,-.0016))+t*2.16;
 float gust=.68+.32*cos(.94*t+.00064*p.z);
 return gust*(sin(a)+.37*sin(1.85*a+.0024*p.y));
}
vec3 bend(vec3 p,float k){
 float w=sway(p,time-.005*k);
 return k*vec3(-w,-.18*w*w,.41*w);
}
`
const paint='varying vec3 col; void main(){gl_FragColor=vec4(col,1.);}'

// Enamel, galvanised fittings and the classroom wing use two batches.
function fittings(root,uniforms,shade){
 const boxes=[],pipes=[],up=vec(0,1,0)
 function put(batch,x,y,z,q,w,h,d,c,kind){
  batch.push([new T.Matrix4().compose(vec(x,y,z),q,vec(w,h,d)),...rgb(c),kind])
 }
 function box(x,y,z,w,h,d,c,yaw=0,kind=0){
  put(boxes,x,y,z,new T.Quaternion().setFromAxisAngle(up,yaw),w,h,d,c,kind)
 }
 function rod(a,b,r,c,kind=0){
  const v=b.clone().sub(a),h=v.length(),p=a.clone().lerp(b,.5)
  put(pipes,p.x,p.y,p.z,new T.Quaternion().setFromUnitVectors(up,v.normalize()),r,h,r,c,kind)
 }
 const steel=0x787e91,white=0xebe9df,ink=0x454356
 // Clamped pipes, rolled socket lips, washers and amber cat's eyes. Post
 // centres are -25900 + 1800*i, not aligned to a whole metre.
 for(let i=0;i<14;i++){
  const z=-2500-i*1800
  const at=(y,d=0,x=0)=>vec(-2750+x,y,z+d)
  rod(at(-730),at(-700),106,steel)
  rod(at(-701),at(-674),78,0xb2adb1)
  rod(at(-674),at(-665),73,ink)
  rod(at(163),at(176),70,steel)
  rod(at(176),at(197),73,white)
  for(const y of [122,-171,-476]){
   const r=y===122?66:45
   // A gasket at the underside separates the enamel from its socket.
   rod(at(y-r-18),at(y-r+1),66,0x84808c)
   rod(at(y,-106),at(y,106),r,0xb9c1ce)
   for(const s of [-1,1]){
    rod(at(y,s*102),at(y,s*119),r+2,steel)
    rod(at(y,s*88),at(y,s*101),r+3,white)
   }
   rod(at(y,0,56),at(y,0,76),23,steel)
   rod(at(y,0,76),at(y,0,87),14,white)
  }
  rod(at(-599,54),at(-599,74),17,0x946f5e)
  if(i%3===1){
   rod(at(193),at(309),22,steel)
   rod(at(295,-24),at(295,22),79,ink)
   rod(at(295,22),at(295,36),76,white)
   rod(at(295,36),at(295,46),67,0x974638)
   rod(at(297,46),at(297,52),56,0xf18832,1)
   rod(at(319,52,-20),at(319,55,-20),12,0xffffeb)
  }
 }
 // Drain lids between the planting pockets; leave the white edge stripes free.
 for(const [x,z] of drains){
  box(x,-854,z,271,12,602,ink)
  for(let i=-7;i<=7;i++)box(x,-845,z+40*i,262,9,18,0x93939b)
  for(const s of [-1,1])box(x+s*122,-844,z,21,12,607,0xbcb6ac)
 }
 // The service pole already in the shot: caution sleeve, porcelain rings,
 // transformer bands, a drop lead and its return loop.
 const pole=(x,y,z=0)=>vec(x-2190,y,z-12600)
 rod(pole(0,-856),pole(0,-741),188,0x878291)
 rod(pole(0,-741),pole(0,-691),171,0xc0b5a8)
 rod(pole(0,-692),pole(0,-657),139,0x514c58)
 shade.pool(-2190,-12600,297,382,.52)
 rod(pole(0,-663),pole(0,286),120,0x494756)
 for(let j=0;j<4;j++)rod(pole(0,-608+j*229),pole(0,-499+j*229),124,0xf5b447)
 for(const [x,y] of [[0,1300],[198,1480]]){
  for(const h of [72,571,659])rod(pole(x,y+h),pole(x,y+h+34),162,0x4a4553)
  for(let j=0;j<3;j++)rod(pole(x,y+700+41*j),pole(x,y+723+41*j),66,0xc4c6c0)
  rod(pole(x,y+700),pole(x,2655),14,ink)
 }
 let prev=pole(357,1890)
 for(let i=1;i<=14;i++){
  const a=tau*i/14,p=pole(357+128*sin(a),1762+128*cos(a),61)
  rod(prev,p,11,ink);prev=p
 }
 rod(prev,pole(328,2670),12,ink)

 // A small 通学路 (school route) enamel plate screwed to two wall brackets.
 // Strokes on a 14-unit grid. Tilt the face slightly towards uphill traffic.
 const a=.974,cs=cos(a),sn=sin(a)
 const frame=(u,v,n)=>vec(2624+cs*u-sn*n,v,-4740+sn*u+cs*n)
 const plate=(v,n,w,h,d,c)=>{
  const p=frame(0,v,n);box(p.x,p.y,p.z,w,h,d,c,-a)
 }
 for(let y of [1,619])box(2665,y,-4775,126,38,49,steel)
 plate(310,0,248,756,30,0x414859)
 plate(310,15,239,746,10,0xf4f2df)
 plate(310,20,223,727,9,0x267567)
 const route=[
  [[.6,1,3.1,3.2],[.3,6,2.7,6,2.7,11.5,.3,13.4],[2.7,11.5,5.3,13.1,13.9,13.1],
   [4.1,.9,12.5,.9,9.2,3.8,6.6,2.3],[5,11.4,5,4.2,13,4.2,13,11.6,11.4,11.4],
   [5,6.6,13,6.6],[5,9,13,9],[9,4.2,9,11.6]],
  [[2,.6,3.8,3.1],[6,.3,7.2,2.8],[12,.4,10.2,3.1],[.9,6.3,.9,3.5,13.1,3.5,13.1,6.3],
   [3.3,6,10.4,6,7,8.6,7,13.3,4.9,13.3],[.3,9.5,13.7,9.5]],
  [[.9,1,5,1,5,5.3,.9,5.3,.9,1],[3.6,5.3,3.6,12],[.9,7.5,.9,12.7],[.2,13,6,11.4],
   [3.6,8.3,5.9,8.3],[8.8,.3,6.2,4.8],[8.2,2,12.7,2,10.9,5,6.1,8.1],[7.8,3.2,10.8,6.1,13.9,7.7],
   [7.5,13.8,7.5,8.5,12.8,8.5,12.8,13.8],[7.5,13,12.8,13]]
 ]
 for(const [i,letter] of route.entries())for(const stroke of letter){
  const tip=j=>frame((stroke[j]-7)*13.2,613-213*i-stroke[j+1]*13.2,29)
  for(let j=2;j<stroke.length;j+=2)rod(tip(j-2),tip(j),6.9,0xfff9db)
 }
 for(const y of [-26,649])rod(frame(0,y,22),frame(0,y,35),11,0xbcbaba)

 // Across the drop: sun on pale concrete, recessed windows reflecting the sky.
 const R=random(398)
 box(-11450,-3520,-27400,13400,11400,5470,0xbac6ce)
 for(let floor=0;floor<3;floor++){
  const y=1800-floor*3090
  box(-11450,y,-24410,13740,235,710,0xf7eedb)
  box(-11450,y-165,-24435,13600,124,506,0x6682a1)
  for(let i=0;i<17;i++){
   const x=-5300-i*770,col=R()<.11?0xffe6b8:R()<.6?0x4168a1:0x204d7f
   box(x,y-1160,-24603,693,1780,144,col,0,2)
   box(x,y-690,-24517,720,72,72,0xbacacf)
   if(i%4===0)box(x+386,y-1550,-24410,160,2960,426,0xe1e2db)
  }
 }
 box(-11450,2160,-24610,13510,125,290,0xfff3d9)
 for(let i=0;i<11;i++)box(-5630-i*1180,2580,-25100,39,816,43,0x79869a)
 for(let y of [2550,2980])box(-11530,y,-25100,11840,40,41,0x8494a3)
 box(-11060,2610,-26800,2670,970,2370,0xa9bacb)
 box(-11060,3110,-26800,2880,128,2500,0xe4e5df)
 // An intake behind the west safety rail. The service hood sits on
 // the same classroom roof (+2180), not on the distant foliage.
 box(-15540,2250,-25870,1640,146,1060,0x9fa5ac)
 box(-15540,2482,-25870,1410,334,823,0xb9c4c8)
 box(-15540,2460,-25444,1220,181,38,0x6c8296)
 box(-15540,2692,-25853,1610,101,1080,0xf0e6cf)
 // The low return shares the east block's foundation, behind the
 // uphill turn. Its nearest end overlaps the existing wing in hill.js.
 box(1840,-6284,-36800,3700,13632,2770,0xc3c4c7,0,3)
 box(1820,589,-36682,3880,138,3322,0xf0e3cb,0,3)
 box(1790,432,-35290,3740,181,456,0x8293a1,0,3)
 for(let i=0;i<4;i++){
  const x=428+824*i
  box(x,-441,-35372,769,1510,108,i===1?0x9dadba:0x7996aa,0,3)
  box(x,58,-35294,762,54,58,0xd5cec2,0,3)
  if(i%2===0)box(x-388,-716,-35254,123,2208,253,0xd4d4cc,0,3)
 }
 const mat=new T.ShaderMaterial({uniforms,vertexShader:light+`
  attribute vec4 coat;
  varying vec3 col;
  void main(){
   vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
   vec3 n=normalize(mat3(instanceMatrix)*normal);
   float h=dot(n,normalize(vec3(-.46,.7,-.61)));
   vec3 c=coat.rgb*(vec3(.795,.796,.91)+.16*h+.141*max(0.,n.y));
   c+=vec3(.23,.163,.078)*smoothstep(.31,.71,h);
   if(coat.a==1.){
    float glint=smoothstep(-.41,.72,-position.z-.63*position.x);
    float eye=max(0.,dot(n,normalize(cameraPosition-p)));
    c=coat.rgb*(.788+.22*eye)+glint*vec3(.249,.316,.099);
   }
   if(coat.a==2.)c+=vec3(.118,.158,.18)*(.5-position.y);
   if(coat.a==3.)c=mix(c,vec3(.795,.812,.85),.23);
   col=air(p,c);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,fragmentShader:paint})
 for(const [batch,geo] of [[boxes,new T.BoxGeometry()],[pipes,new T.CylinderGeometry(1,1,1,10)]]){
  const mesh=new T.InstancedMesh(geo,mat,batch.length),coats=[]
  batch.forEach(([m,...c],i)=>{mesh.setMatrixAt(i,m);coats.push(...c)})
  geo.setAttribute('coat',new T.InstancedBufferAttribute(new Float32Array(coats),4))
  root.add(mesh)
 }
}

// Thin washes on the verge only. The underlying pavement, actors' contacts
// and masonry stay intact. Local AO patches share this draw with the washes.
function verge(root,uniforms){
 const pos=[],tags=[],idx=[]
 function patch(kind,x,y,z,w,h,strength){
  const n=pos.length/3
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   const upright=kind===1||kind===3||kind===4
   pos.push(x+(upright?0:w*u),y+(upright?h*v:0),z+(upright?w*u:h*v))
   tags.push(u,v,kind,strength)
  }
  idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 for(let s of [-1,1])patch(0,s*1985,-852,-8350,735,9650,1)
 patch(1,2726,-56,-8350,9650,800,1)
 patch(4,2724,278,-4490,184,411,.235) // plate's shadow down the wall
 patch(5,0,-851,-15900,1950,9600,1) // far, worn centre of the lane
 return {
  pool(x,z,w,d,alpha){patch(2,x,-850,z,w,d,alpha)},
  stain(y,z,w,h,alpha){patch(3,2724,y,z,w,h,alpha)},
  finish(){
   const g=new T.BufferGeometry()
   data(g,'position',pos);data(g,'mark',tags,4);g.setIndex(idx)
   add(root,g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-.6,polygonOffsetUnits:-2,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
     attribute vec4 mark;varying vec4 m;varying vec3 p;
     void main(){m=mark;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
    `,fragmentShader:light+breeze+canopy+`
     varying vec4 m;varying vec3 p;
     float grain(vec2 p){
      vec3 q=fract(p.xyx*vec3(.123,.136,.153));
      q+=dot(q,q.yzx+31.77);
      return fract((q.x+q.y)*q.z);
     }
     float wash(vec2 p){
      vec2 f=fract(p);f=f*f*(3.-2.*f);p=floor(p);
      return mix(mix(grain(p),grain(p+vec2(1,0)),f.x),
                 mix(grain(p+vec2(0,1)),grain(p+1.),f.x),f.y);
     }
     void main(){
      float fade=smoothstep(-17900.,-12600.,p.z);
      vec3 c=vec3(.11,.121,.204);
      float a;
      if(m.z>4.5){
       // Soft shadow on the distant pitch of the road only. Follow
       // the shared daylight field so the shade cannot slide with the lens.
       fade=smoothstep(-25450.,-19200.,p.z)*(1.-smoothstep(-10100.,-6330.,p.z));
       fade*=1.-smoothstep(.61,1.,abs(m.x));
       vec2 uv=p.xz+vec2(41.,-26.)*sway(p,time);
       float clump=wash(uv*vec2(.0014,.00179));
       float scatter=wash(uv*.0087);
       float shade=leavesAt(p,time)*smoothstep(.13,.77,.78*clump+.22*scatter);
       float aggregate=wash(p.xz*vec2(.0086,.00173));
       float track=abs(abs(p.x+.021*p.z+173.*clump)-783.);
       float wear=(1.-smoothstep(82.,356.,track))*(.31+.69*aggregate);
       c=mix(vec3(.984,.808,.597),vec3(.189,.246,.379),smoothstep(.093,.48,shade));
       a=.099*wear+.168*shade+.033*scatter;
      }else if(m.z>3.5){
       a=m.w*(1.-smoothstep(.71,1.,max(abs(m.x),abs(m.y))));
      }else if(m.z>1.5){
       a=m.w*(1.-smoothstep(.09,1.,dot(m.xy,m.xy)));
      }else if(m.z>.5){
       // Water gathers under the coping and dries in pale, vertical runs.
       vec2 uv=p.zy;
       float fine=wash(uv*.042);
       float streak=wash(uv*vec2(.021,.0023))+.29*fine;
       float top=744.-p.y,foot=p.y+855.;
       float damp=1.-smoothstep(.0,100.+257.*streak,foot);
       float ledge=1.-smoothstep(5.,75.+31.*streak,top);
       float drip=smoothstep(.61,.94,streak)*max(0.,1.-top*.0016);
       c=mix(vec3(.21,.222,.31),vec3(.22,.34,.20),damp);
       a=.37*ledge+.18*drip+damp*(.204+.245*fine);
      }else{
       float x=abs(p.x),s=x-2050.;
       float edge=(p.x<0.?2615.:2729.)-x;
       vec2 uv=p.xz;
       float grit=wash(uv*.064);
       float soil=1.-smoothstep(7.,226.+59.*grit,edge);
       float joint=abs(fract((p.z+196.)/589.)-.5);
       float seam=smoothstep(.475,.498,joint)*smoothstep(2260.,2345.,x);
       float flakes=.59*grit+.41*wash(uv*vec2(.013,.0047));
       float scuff=(1.-smoothstep(35.,46.,abs(s)))*smoothstep(.63,.82,flakes);
       // Alternating pools of blue shade and warm, wind-shifted light.
       vec2 q=(uv+vec2(42.,-26.)*sway(p,time))*.0026;
       float dap=.7*wash(q)+.21*wash(q*3.71)+.09*grit;
       float sun=smoothstep(.49,.61,dap);
       c=mix(vec3(.138,.158,.288),vec3(1.,.862,.574),sun);
       float age=soil*.58+seam*.31+scuff*.23;
       c=mix(c,vec3(.205,.17,.207),min(1.,age*2.));
       a=(.14+age+.09*sun)*smoothstep(1250.,1950.,x);
      }
      gl_FragColor=vec4(c,clamp(a*fade,0.,.89));
     }
    `}))
  }
 }
}

// Use a single interleaved instance buffer for each repeated silhouette.
function scatter(root,uniforms,g,rows,attrs,vertexShader,fragmentShader=paint){
 const stride=Object.values(attrs).reduce((a,b)=>a+b,0)
 const src=new T.InstancedInterleavedBuffer(new Float32Array(rows),stride)
 let offset=0
 for(let [name,n] of Object.entries(attrs)){
  g.setAttribute(name,new T.InterleavedBufferAttribute(src,n,offset))
  offset+=n
 }
 g.instanceCount=rows.length/stride
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:light+breeze+vertexShader,fragmentShader})
 add(root,g,mat).frustumCulled=false
}

// Ajisai growing through the rail and in pockets along the block wall.
// A blade is a curved folded strip. Bend its base and tip separately so that
// stems stay planted and the attached bloom follows the end of the stem.
function garden(root,uniforms,shade){
 const R=random(13751),leaves=[],blooms=[]
 const shadeLeaf=rgb(0x163d43),green=rgb(0x529050),lime=rgb(0xcade66)
 const colours=[0x789af1,0xb18ee8,0xffe7c6,0x7ab7e7,0xeb9faf]
 const stem=rgb(0x536639)
 function blade(p,b,side,arch,c,start,end){
  leaves.push(...p,start,...b,end,...side,arch,...c)
 }
 function leaf(p,a,len,dy,w,lit,k,l){
  const b=vec(p.x+cos(a)*len,p.y+dy,p.z+sin(a)*len)
  const c=shadeLeaf.map((v,i)=>mix(mix(v,green[i],ease(.04,.8,lit)),lime[i],ease(.68,1.18,lit)))
  blade(p,b,vec(-sin(a)*w,R(-.65,.83)*w,cos(a)*w),len*R(.14,.46),c,k,l)
 }
 function floret(p,k,r,colour){
  // Irregular domes of overlapping four-sepal florets, not a flat sprite.
  const c=rgb(colour),spin=R(0,tau)
  for(let j=0;j<38;j++){
   const h=1.-(j+.5)*1.57/38,a=spin+j*2.4,d=Math.sqrt(1.-h*h)
   let s=r*R(.82,1.08),u=cos(a)*d,v=sin(a)*d
   const l=.67+.23*h-.145*u+R(-.135,.132)
   blooms.push(...p,k,u*s,h*s*.88,v*s,s*R(.302,.426),
    ...c.map(x=>x*l+.18*ease(.52,1,h)),R(0,tau))
  }
 }
 function shrub(x,z,r,h,count,tint){
  const y=x<-2800?-798:-852,facing=x>0?-1:1
  shade.pool(x,z,r*1.58,r*2.32,.65)
  if(x>0)shade.stain(y+.23*h,z,r*2.08,h*.84,.41)
  const spin=R(0,tau)
  for(let i=0;i<138;i++){
   const f=R(),a=spin+i*2.4,w=r*R(.51,1.06)*Math.sqrt(1.-f*f*.86)
   const p=vec(x+w*cos(a)*.48,y+f*h*.81,z+w*sin(a)*1.04)
   const lit=.14+.61*f-.17*cos(a)+R(-.244,.23)
   leaf(p,a,r*R(.32,.68),r*R(-.24,.29),r*R(.14,.27),lit,14*f*f,10+23*f*f)
  }
  for(let j=0;j<count;j++){
   const f=(j+.4)/count,a=spin+j*2.4
   let p=vec(x+facing*(.26+.27*cos(a))*r,y+h*R(.64,1.04),z+r*(f-.5)*2.42)
   const k=R(17,35)
   blade(vec(x,y,z),p,vec(7,0,3),0,stem,0,k)
   for(let i=0;i<6;i++){
    const b=p.clone();b.y-=R(32,92)
    leaf(b,a+i*2.4,.47*r,R(-81,14),r*.193,R(.49,.93),k,k+8)
   }
   floret(p,k,r*R(.254,.38),R()<.67?tint:colours[Math.floor(R(0,4))])
  }
 }
 for(const [x,z,r,h,n,c] of [
  [2510,-2450,296,470,4,1],[2530,-3180,402,807,6,0],[2470,-3750,271,523,3,3],
  [2550,-6700,345,506,4,2],[2480,-7410,405,726,5,1],[2510,-8380,294,409,3,0],
  [2490,-11350,340,665,4,0],[2510,-12100,370,852,5,4],[2540,-16300,385,492,3,1],
  [-3090,-2810,418,962,6,3],[-3050,-3630,320,696,4,2],[-2440,-5280,301,457,4,0],
  [-3120,-6650,434,987,5,2],[-3010,-7610,428,1189,6,1],[-2470,-9370,310,411,3,2],
  [-3020,-10680,398,859,4,4],[-2970,-12030,387,1060,4,2],[-3010,-16720,495,909,4,2]
 ])shrub(x,z,r,h,n,colours[c])

 // Small grass fans, rooted in joints rather than sprinkled across the road.
 for(let s of [-1,1])for(let j=0;j<67;j++){
  const z=R(-13900,-1120),x=s*R(2450,2590)
  if(drains.some(([u,v])=>u*s>0&&Math.abs(z-v)<385))continue
  const height=R(47,233)
  shade.pool(x,z,185,278,.31)
  for(let i=0;i<12;i++){
   const a=R(0,tau),h=height*R(.3,1.05),d=R(.15,.83)*h
   const p=vec(x+R(-29,29),-856,z+R(-75,75))
   const b=vec(p.x+cos(a)*d,p.y+h,p.z+sin(a)*d)
   const c=rgb(R()<.14?0xc7b964:0x729451)
   blade(p,b,vec(R(3,12),.6,R(-9,9)),d*.56,c,0,h*.116)
  }
  if(height>157){
   const p=vec(x,-857,z),b=vec(x-s*R(21,106),-866+height*1.37,z+R(-67,49))
   const end=vec(b.x-s*25,b.y+R(67,103),b.z+R(-42,48))
   blade(p,b,vec(4,0,-2),33,stem,0,25)
   blade(b,end,vec(11,2,-6),8,rgb(0xf2d788),25,34)
  }
 }
 // Ivy spilling over the coping; loose tips have more travel than the roots.
 for(const [z,w,depth] of [[-2510,773,524],[-3590,314,148],[-6020,885,489],
   [-7120,587,575],[-9090,684,333],[-11400,1561,519],[-15850,1390,328]]){
  shade.stain(726,z,w*1.39,depth*.92,.38)
  for(let i=0;i<17;i++){
   const s=R(-1,1),center=z+w*s,d=depth*R(.25,1.2)*(1.-s*s)
   let p=vec(2740,882+R(0,77),center),k=0
   const n=4+Math.floor(d/64)
   for(let j=1;j<=n;j++){
    const f=j/n,l=24*f*f
    const b=vec(2656+R(-33,28),883-d*f,center+R(-52,52)+f*s*82)
    blade(p,b,vec(0,0,7),0,stem,k,l)
    for(let side of [-1,1])leaf(b,3.14+side*1.09+R(-.8,.8),R(65,156),R(-111,82),R(26,58),R(.44,1.19)-.35*f,l,l+11)
    k=l;p=b
   }
  }
 }
 // Emerging shoots on the existing trees. Roots are the measured ends
 // of the three hill.js branches, so there is no floating foliage plane.
 // A node and all of its children receive exactly the same root sway.
 function shoot(knots,baseLight,scale){
   const bark=rgb(0x594d45)
   let p=vec(...knots[0]),k=0
   for(let i=1;i<knots.length;i++){
     const b=vec(...knots[i]),u=i/(knots.length-1),l=45*u*u
     blade(p,b,vec(-4,13-6*u,6),0,bark,k,l)
     const d=b.clone().sub(p)
     const heading=Math.atan2(d.z,d.x)
     for(const side of [-1,1]){
       const a=heading+side*R(.6,1.53)
       const span=R(138,311)*scale
       const tip=vec(b.x+cos(a)*span,b.y+R(-77,193)*scale,b.z+sin(a)*span)
       const wind=l+R(7,18)
       blade(b,tip,vec(0,6,3),0,stem,l,wind)
       for(let j=0;j<7;j++){
         const h=R(.44,1.09)*scale
         leaf(tip,a+j*2.399,154*h,R(-81,121)*h,48*h,
              baseLight+.24*u+R(-.21,.16),wind,wind+R(4,14))
       }
     }
     p=b;k=l
   }
 }
 shoot([[-8251,470,-11053],[-7725,850,-10410],[-7190,885,-9930],
        [-6560,1131,-9421],[-5990,1087,-9380]],.601,.89)
 shoot([[-5949,-55,-9535],[-5710,170,-8805],[-5545,350,-8220],
        [-5073,323,-7872],[-4871,653,-7923]],.397,.814)
 shoot([[-1854,926,-32500],[-1507,1311,-31800],[-977,1230,-31437]],.603,1.14)
 const g=new T.InstancedBufferGeometry()
 // Sectioned leaf with an off-centre rib, broad shoulders and a
 // narrowing tip. Irregularity rolls out from the stem, never from UV.
 const ribs=[],tris=[]
 for(const [j,u] of [0,.123,.244,.35,.49,.612,.699,.824,.924,1].entries()){
   const w=[.032,.631,.87,.99,.937,.864,.733,.493,.284,.002][j]
   for(const i of [-1,0,1]){
     const side=i*w
     ribs.push(u+.019*side*Math.sin(13*u),side*(1.-i*.043),i?-.176*Math.sin(u*7.+.52*i):1)
   }
   const k=3*j
   if(j)for(const i of [k,k+1])tris.push(i-3,i,i+1,i-3,i+1,i-2)
 }
 data(g,'position',ribs)
 g.setIndex(tris)
 scatter(root,uniforms,g,leaves,{foot:4,tip:4,wing:4,dye:3},`
  attribute vec4 foot,tip,wing;attribute vec3 dye;varying vec3 col;
  varying vec2 st;
  void main(){
   float u=position.x,w=position.y,f=4.*u*(1.-u);
   st=position.xy;
   vec3 a=foot.xyz+bend(foot.xyz,foot.w),b=tip.xyz+bend(tip.xyz,tip.w);
   float liveL=smoothstep(12.,37.,length(wing.xyz));
   float qL=dot(foot.xz,vec2(.0713,.1617));
   float bevelL=.135*sin(qL+8.9*u)+.091*sin(13.2*u-qL);
   vec3 p=mix(a,b,u)+wing.xyz*(w+liveL*(w*bevelL+.12*sin(qL)*f));
   p.y+=f*(wing.w+length(wing.xyz)*(.276*position.z+w*liveL*.283*cos(qL+5.2*u)));
   float fleck=.5+.5*sin(dot(p.xz,vec2(.007,.009))+time*1.6);
   vec3 c=dye*(.63+.52*u+.13*w+.09*position.z*f);
   c+=vec3(.226,.172,.054)*smoothstep(.66,.95,fleck)*u;
   col=air(p,c*(1.-.157*liveL*(1.-position.z)*(.5+.5*cos(qL))));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
  varying vec3 col;varying vec2 st;
  void main(){
   float y=abs(st.y);
   float fine=1.-smoothstep(.085,.29,fwidth(st.y));
   float vein=1.-smoothstep(.023,.117,y);
   float rib=1.-smoothstep(.03,.183,abs(fract(4.*st.x-.67*y)-.5));
   gl_FragColor=vec4(col+vec3(1.,.951,.519)*fine*(.072*vein+.036*rib),1.);
  }`)
 const petal=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2))
 scatter(root,uniforms,petal,blooms,{head:4,offset:4,pigment:4},`
  attribute vec4 head,offset,pigment;
  varying vec3 col;varying vec2 st;
  void main(){
   vec3 p=head.xyz+bend(head.xyz,head.w)+offset.xyz;
   float a=pigment.w+.14*sin(3.*time+head.z*.005);
   st=position.xy;
   vec2 f=mat2(cos(a),-sin(a),sin(a),cos(a))*st;
   p+=vec3(f,0.)*offset.w*mat3(viewMatrix);
   col=air(p,pigment.rgb);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,`
  varying vec3 col;varying vec2 st;
  void main(){
   vec2 q=abs(st);
   float r=length(st),u=.7071*(q.x+q.y),v=.7071*(q.y-q.x);
   vec2 lobe=vec2((u-.464)/.537,v/.384);
   if(dot(lobe,lobe)>1.)discard;
   float fold=smoothstep(-.21,.08,v);
   vec3 c=col*(.756+.341*r+.092*fold)+.056*fold;
   c=mix(c,vec3(1.,.896,.633),1.-smoothstep(.046,.128,r));
   gl_FragColor=vec4(c,1.);
  }`)
}

// Fallen blossom drifts. Only the low skimming petals pass in front of the
// walkers. All high flights stay downhill, behind the full walking interval.
function drift(root,uniforms){
 const R=random(4017),seeds=[]
 for(let i=0;i<24;i++){
  const z=R(-9760,-410),side=i%3?1:-1
  for(let j=0;j<15;j++){
   const x=side*(2410-1020*R()**2)
   seeds.push(x,z+R(-530,530),R(10,24),R(),0,0,0)
  }
 }
 for(let i=0;i<42;i++){
  const high=i>=13
  seeds.push(R(-2180,1280),high?R(-9850,-2750):R(-2650,930),R(18,35),R(),
   high?R(1500,2670):R(132,403),R(1090,2340),R(.113,.186))
 }
 const g=new T.InstancedBufferGeometry()
 data(g,'position',[0,-1,0,-.49,-.51,0,.49,-.51,0,-.63,.41,0,.63,.41,0,-.32,1,0,0,.71,0,.32,1,0])
 g.setIndex([0,1,2,1,3,2,2,3,4,3,5,6,3,6,4,4,6,7])
 scatter(root,uniforms,g,seeds,{landing:4,flight:3},`
  attribute vec4 landing;attribute vec3 flight;
  varying vec3 col;
  void main(){
   float phase=landing.w*6.283185;
   float u=fract(time*flight.z+landing.w);
   float h=1.-smoothstep(.12,.725,u);
   float a=phase+u*15.;
   float slide=1.-smoothstep(.03,.86,u);
   float live=step(.01,flight.z);
   float lift=h*flight.x;
   float flutter=live*(h+.19*(1.-smoothstep(.53,.79,u)));
   vec3 p=vec3(landing.x+slide*flight.y,-850.+lift,landing.y);
   p+=flutter*vec3(131.*sin(a),64.*(1.+cos(1.32*a)),113.*cos(a));
   float w=landing.z*mix(1.,smoothstep(0.,.057,u)*(1.-smoothstep(.953,1.,u)),live);
   float yaw=phase+slide*8.;
   float roll=flutter*(.92+sin(2.36*a));
   vec3 x=vec3(cos(yaw),0.,sin(yaw)),z=vec3(-x.z,0.,x.x);
   p+=w*(position.x*x+position.y*(z*cos(roll)+vec3(0.,sin(roll),0.)));
   p.y+=abs(position.x)*w*.28;
   vec3 c=mix(vec3(.955,.57,.641),vec3(1.,.99,.843),landing.w*.47+.27+.26*position.y);
   col=air(p,c*(.94+.12*sin(roll)));
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`)
}

export function create(root,cam){
 const uniforms={time:{value:0}}
 const shade=verge(root,uniforms)
 fittings(root,uniforms,shade)
 garden(root,uniforms,shade)
 shade.finish()
 drift(root,uniforms)
 return function frame(t){uniforms.time.value=t}
}
