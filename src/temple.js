// The offering hall. The local origin is the waterline under the central bay.
// All surfaces are built in mm and share the film compositor's display-space palette.
import {T,vec,add,group,data,random,sat,sin,cos,PI,tau,mix} from './math.js'
import {brine} from './brine.js'
import {Reflector} from 'three/addons/objects/Reflector.js'

const soot=0x160f1b, lacquer=0xa52532, umber=0x552437, tile=0x352839, gold=0xd48e5c
const bone=0xedd3b9, tarnish=0xa1857f, ash=0x645266
const vermilion=0xdf392a, brass=0xf1ac65, indigo=0x242035
const sides=[-1,1]
const common=`
uniform float time,rise;
float H(float x){return exp(-x*x);}
float hash(vec2 p){
 vec3 k=fract(p.xyx*vec3(.1371,.103,.1237));
 k+=dot(k,k.zxy+18.17);return fract((k.x+k.y)*k.z);
}
float n(vec2 p){
 vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(q),hash(q+vec2(1.,0.)),f.x),mix(hash(q+vec2(0.,1.)),hash(q+1.),f.x),f.y);
}
`
// One indexed batch per rise track. The low nibble of paint.w is the
// material: wood, bone, gilt, fire, cloth, throat, tile, pillar, seal, fold.
// +10 moves the jaw. The high bits select a fixed hanging pivot, if any.
class Carver{
 p=[];c=[];uv=[];index=[];jaw=false
 pivot=0;pivots=[new T.Vector4()]
 patch(c,kind,N,M,vertex,repeatU=1,repeatV=1){
  kind+=this.jaw?10:16*this.pivot
  const k=this.p.length/3,r=(c>>>16)/255,g=((c>>>8)&255)/255,b=(c&255)/255
  for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
   const u=i/N,v=j/M
   this.p.push(...vertex(u,v,i,j));this.c.push(r,g,b,kind);this.uv.push(u*repeatU,v*repeatV)
   const a=k+j*(N+1)+i,s=a+N+1
   if(i<N&&j<M)this.index.push(a,a+1,s,s,a+1,s+1)
  }
 }
 box(c,x,y,z,w,h,d,kind=0){
  for(const s of sides){
   this.patch(c,kind,1,1,(u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z+s*d/2])
   this.patch(c,kind,1,1,(u,v)=>[x+s*w/2,y+(v-.5)*h,z+(u-.5)*d])
   this.patch(c,kind,1,1,(u,v)=>[x+(u-.5)*w,y+s*h/2,z+(v-.5)*d])
  }
 }
 // Sweep a convex cross-section along a jointed centreline. Transport the
 // section's frame so the sharp facets continue through bent horns.
 rod(c,nodes,kind=0,N=8,flat=1){
  const last=nodes.length-1
  let axis=vec(0,0,1)
  const frame=nodes.map(([x,y,z,r],j)=>{
   const tangent=vec(...nodes[Math.min(last,j+1)]).sub(vec(...nodes[Math.max(0,j-1)])).normalize()
   if(Math.abs(axis.dot(tangent))>.99)axis=Math.abs(tangent.x)<.5?vec(1,0,0):vec(0,1,0)
   const right=vec().crossVectors(axis,tangent).normalize()
   axis=vec().crossVectors(tangent,right).normalize()
   return [x,y,z,right.multiplyScalar(r),axis.clone().multiplyScalar(r*flat)]
  })
  this.patch(c,kind,N,last,(u,v,i,j)=>{
   const [x,y,z,a,b]=frame[j],s=sin(tau*u),t=cos(tau*u)
   return [x+a.x*s+b.x*t,y+a.y*s+b.y*t,z+a.z*s+b.z*t]
  })
 }
 orb(c,x,y,z,w,h,d,kind=0,N=10){
  this.patch(c,kind,N,Math.ceil(N*.6),(u,v)=>{
   const k=sin(PI*v);return [x+w*k*sin(tau*u),y-h*cos(PI*v),z+d*k*cos(tau*u)]
  })
 }
 mesh(parent,uniforms,approach=false){
  const g=new T.BufferGeometry()
  data(g,'position',this.p);data(g,'paint',this.c,4);data(g,'uv',this.uv,2);g.setIndex(this.index)
  return add(parent,g,new T.ShaderMaterial({
   uniforms:{...uniforms,pivots:{value:this.pivots}},side:T.DoubleSide,vertexShader:`
   attribute vec4 paint;
   uniform float time,rise;
   uniform vec4 pivots[${this.pivots.length}];
   varying vec4 tint;
   varying vec3 p,world;
   varying vec2 st;
   mat2 turn(float a){
    float c=cos(a),s=sin(a);
    return mat2(c,s,-s,c);
   }
   void main(){
    tint=paint;st=uv;p=position;
    int joint=int(paint.w/16.);
    tint.a-=16.*float(joint);
    if(tint.a>9.5){
     tint.a-=10.;
     float breath=.024*sin(time*4.15+p.x*.0014);
     p.y=1505.+(p.y-1505.)*(.6+.4*smoothstep(.713,.957,rise)+breath);
    }
    if(joint>0){
     // A travelling gust drives the heavy bell first, then folds the paper
     // below its tongue. All motion is analytic, including water breakout.
     vec4 h=pivots[joint];
     vec3 d=p-h.xyz;
     float age=max(0.,(h.y+modelMatrix[3].y+855.)*.001);
     float kick=sin(3.4*age)*exp(-1.28*age)*4.*rise*(1.-rise);
     float t=time-75.,phase=.00091*h.x+.0013*h.z;
     float wind=(t-.13*h.w)*4.1-phase;
     float swing=.125+.168*sin(wind)+.075*sin(wind*1.76+.92)+.44*kick;
     if(abs(tint.a-4.)<.5||tint.a>=8.){
      float u=uv.y,flap=t*8.6-phase*1.2-4.8*u;
      float lift=u*u*h.w*(1.+.67*kick);
      d.x+=lift*(155.+94.*sin(flap)+74.*sin(wind-2.3*u));
      d.y+=lift*(54.+37.*sin(flap+.91));
      d.z+=lift*(97.*cos(flap)-61.)+h.w*51.*(uv.x-.5)*sin(flap)*u;
     }
     d.xy=turn(swing)*d.xy;
     d.zy=turn(.115*cos(wind*.81)-.083*kick)*d.zy;
     p=h.xyz+d;
    }
    ${approach?`
    if(tint.a==3.){
      float a=uv.y,phase=position.x*.00414+position.z*.0079;
      float start=p.y-138.*a;
      float wet=smoothstep(1.,106.,start+modelMatrix[3].y+855.);
      float riseF=.867+.091*sin(time*11.7+phase)+.084*sin(time*7.43+phase*3.17);
      float wind=(time-74.)*5.6+phase*.81-2.3*a;
      float flex=sin(wind)+.31*sin(2.3*wind+phase)+.66;
      p.x+=flex*(11.+13.*a)*a*a;
      p.z+=a*a*13.*cos(1.39*wind);
      p.y=start+138.*a*riseF*wet;
    }
    `:''}
    vec4 a=modelMatrix*vec4(p,1.);
    p=position; // patina follows the rest surface, not the swinging world point
    world=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;
   }`,fragmentShader:common+`
   varying vec4 tint;
   varying vec3 p,world;
   varying vec2 st;
   void main(){
    vec3 v=normalize(cameraPosition-world);
    vec3 a=cross(dFdx(world),dFdy(world));
    vec3 N=a*inversesqrt(max(dot(a,a),1.e-9));
    if(dot(v,N)<0.)N=-N;
    float k=floor(tint.a+.5);
    vec3 L=normalize(vec3(-.66,.77,.415));
    float f=dot(L,N),edge=1.-smoothstep(.07,.19,dot(v,N));
    float spec=dot(normalize(v+L),N);
    float warm=dot(N,normalize(vec3(.85,.33,-.82)));
    float bone=float(k==1.),gold=float(k==2.);
    vec2 q=p.xy+vec2(.46,-.31)*p.z;
    vec2 grain=k==7.?q.yx:q;
    float weather=n(q*.0037)*.67+n(q*.014)*.33;
    float fibre=n(grain*vec2(.0039,.043)+vec2(0.,weather*1.6));
    float stain=weather*.75+fibre*.25;
    float band=.43+.18*f+.32*smoothstep(.21,.26,f)+.14*smoothstep(.61,.65,f);
    float cut=dot(q,vec2(.11,.195))+stain*7.;
    float hatch=smoothstep(.39,.72,sin(cut))*(1.-smoothstep(1.3,4.,fwidth(cut)));
    vec3 c=tint.rgb*mix(vec3(.84,.61,.79),vec3(1.,.92,.83),smoothstep(-.1,.5,f))*band;
    c*=.69+.51*stain+.042*hatch;
    c+=vec3(.98,.22,.155)*smoothstep(.36,.79,warm)*(.25+.14*bone);
    c+=vec3(1.,.72,.58)*(.064+.41*gold+.125*bone)*smoothstep(.87,.93,spec);
    float rim=smoothstep(.32,.58,dot(N,normalize(vec3(-.55,.72,-.41))));
    c+=vec3(1.,.55,.44)*rim*(.062+edge*.34);
    c*=1.-edge*.52;
    if(k==0.||k==7.){
     // Worn through to warm end grain, then long checks along the timber.
     float flake=smoothstep(.65,.7,stain+.12*(fibre-.5));
     c=mix(c,vec3(.53,.27,.185)*band,flake*.48);
     c*=1.-.49*smoothstep(.75,.85,fibre)-.19*hatch*step(stain,.36);
     c+=vec3(.17,.025,.023)*smoothstep(.52,.76,fibre)*step(.4,f);
     if(k==7.)c*=.66+.5*sin(3.14159*st.y);
    }else if(k==1.){
     c*=.76+.23*smoothstep(.39,.454,stain)+.098*step(.67,stain);
     float cracks=n(q*.007+stain*.54)+.23*n(q*.016);
     c*=1.-.49*H((cracks-.51)*48.)*smoothstep(.3,.64,weather)-.28*hatch*step(stain,.41);
     c+=vec3(.29,.033,.049)*smoothstep(.6,.88,-N.x*sign(p.x))*smoothstep(3000.,4700.,abs(p.x));
    }else if(k==2.){
     c=mix(c,vec3(.145,.066,.09),.72*smoothstep(.61,.69,stain));
     c+=vec3(.27,.114,.039)*smoothstep(.3,.37,fibre);
    }else if(k==3.){
     c=tint.rgb*(.915+.085*sin(time*5.4+p.x*.004));
    }else if(k==4.||k>=8.){
     // Inked selvedges and split diamond seals painted on the moving sheet.
     vec2 a=abs(st-vec2(.5,.34));
     float seal=a.x+3.9*a.y;
     float mark=step(seal,.36)-step(seal,.22)+step(seal,.11);
     float line=step(abs(st.y-.855),.019)+step(abs(st.y-.919),.009);
     vec3 ink=k>=8.?vec3(.55,.029,.057):vec3(.94,.49,.18);
     if(k==9.)mark=0.;
     c=mix(c*.68+tint.rgb*.45,ink,clamp(mark+line+.61*step(.431,a.x),0.,1.));
    }else if(k==5.){
     float ridges=sin(st.y*26.+stain*5.+time*1.32+sin(st.x*44.));
     c=vec3(.046,.01,.043)+vec3(.218,.013,.044)*st.y*st.y*(.57+.42*ridges);
    }else if(k==6.){
     // Glazed pans. The overlap and drip edge follow each receding tile row.
     vec2 cell=floor(st),t=fract(st);
     vec2 footprint=fwidth(st);
     float resolve=1.-smoothstep(.28,1.,max(footprint.x,footprint.y));
     float firing=mix(.47,hash(cell),resolve);
     float glint=H((t.x-.76)*6.)*step(.32,firing)*resolve;
     c=mix(c,vec3(.46,.325,.31)*band,.44*firing);
     c+=vec3(.208,.144,.135)*glint+.06*smoothstep(.57,.63,stain);
     c*=1.-.34*resolve*(1.-smoothstep(.025,.16,t.y));
     c+=vec3(.24,.11,.061)*smoothstep(.876,.978,t.y)*firing*resolve;
    }
    c*=.71+.29*smoothstep(0.,460.,world.y+855.);
    ${approach?`
    float press=smoothstep(458.,7740.,4100.-p.z);
    float haze=smoothstep(3130.,9600.,distance(cameraPosition,world));
    c*=mix(vec3(.791,.684,.671),vec3(.286,.154,.211),press);
    c=mix(c,vec3(.247,.023,.081),.377*haze);
    c+=vec3(.239,.039,.026)*H((world.y+840.)/112.)*(.7+.3*sin(world.z*.032+time*4.74));
    if(k==3.){
      float flameP=p.x*.00414+p.z*.0079;
      float cutF=smoothstep(1.,106.,world.y-138.*st.y+855.);
      if(cutF<.03) discard;
      float bodyF=H((st.y-.38)/.331)*smoothstep(.04,.65,dot(N,v));
      float intensity=.947+.081*sin(time*11.7+flameP)+.071*sin(time*8.93-flameP);
      c=mix(vec3(1.136,.196,.046),vec3(1.773,1.325,.729),bodyF);
      c+=vec3(.32,.154,.471)*H((st.y-.07)/.094);
      c*=intensity*cutF;
    }
    `:''}
    if(time>=75.&&time<78.){
      float breath=H((p.y-1523.)/872.)*H(p.x/1038.)*smoothstep(635.,1197.,p.z);
      float red=breath*smoothstep(.672,.942,rise);
      c+=vec3(.337,.029,.016)*red*(.14+max(0.,-N.y)+.48*bone);
      c*=1.-bone*.306*smoothstep(5.,293.,1396.-p.z)*breath;
      c+=vec3(.257,.083,.044)*red*bone*H((dot(N,v)-.492)/.16);
      if(bone>.5&&breath>.05){
        float hold=smoothstep(.043,.161,st.y);
        c*=mix(vec3(.747,.45,.537),vec3(1.),hold);
        c+=red*H((spec-.67)*12.)*vec3(.417,.279,.214)*smoothstep(.06,.429,st.y);
      }
      if(k==5.){
        float echo=st.y+.041*sin(18.8496*st.x+3.1*time)-.11*sin(time*5.7);
        c*=.42+.49*st.y;
        float charge=smoothstep(77.543,78.,time);
        float twirl=sin(st.x*50.265+8.*time+4.24*st.y);
        c+=vec3(.44,.021,.038)*charge*H((st.y-.541-.016*twirl)/.33)*(.76+.24*twirl);
        c+=vec3(.192,.032,.073)*H((echo-.712)*6.3)*H((p.x+262.)/442.);
      }
      float farGold=smoothstep(3741.,5320.,p.y);
      c=mix(c,c*vec3(.72,.594,.672)+vec3(.126,.023,.064),farGold*.687);
      c*=1.-.176*H((world.y+823.)/78.);
    }
    float distanceFog=smoothstep(12300.,27600.,length(world-cameraPosition));
    c=mix(c,vec3(.305,.018,.062),distanceFog*.83);
    gl_FragColor=vec4(c,1.);
   }`}))
 }
}

// Elongated skulls with hollow sockets, split snouts and recurved horns.
function mask(b,x,y,z,r,horns=true,c=bone){
 if(horns)b.box(soot,x,y+r*.19,z-r*.77,r*.82,r*.8,r*1.37)
 const rows=[[-1.3,.23,.19,-.02],[-1.16,.32,.32,.04],[-.55,.49,.41,.05],[-.18,.77,.45,.02],[.26,.86,.56,0],[.66,.62,.39,-.06],[.82,.23,.21,-.12],[.85,0,0,-.11]]
 b.patch(c,1,12,rows.length-1,(u,v,i,j)=>{
  const [h,w,d,dz]=rows[j];return [x+sin(tau*u)*r*w,y+h*r,z+r*(dz+cos(tau*u)*d)]
 })
 const P=(u,v,w,a)=>[x+r*u,y+r*v,z+r*w,r*a]
 for(const s of sides){
  b.orb(0x0f0b16,...P(.556*s,.039,.37,.216),.29*r,.12*r,0,8)
  b.orb(0x150e19,...P(.127*s,-.983,.325,.075),.16*r,.053*r,0,7)
  b.rod(c,[P(.27*s,.17,.535,.048),P(.56*s,.348,.397,.084),P(.818*s,.30,.16,.062)],1,5)
  if(horns){
   b.rod(c,[P(.51*s,.375,-.04,.24),P(1.13*s,.51,.02,.213),P(1.86*s,.789,.1,.183),P(2.43*s,1.23,.18,.15),P(2.77*s,1.83,.25,.099),P(2.84*s,2.43,.37,.052),P(2.71*s,2.84,.47,0)],1,9)
   b.rod(gold,[P(1.18*s,.531,.03,.237),P(1.35*s,.59,.043,.229)],2,9)
   b.orb(0xff2530,...P(.54*s,.025,.495,.062),.105*r,.037*r,3,6)
   b.rod(soot,[P(.46*s,.57,.304,.018),P(.31*s,.442,.47,.065),P(.12*s,.28,.571,.058),P(0,.026,.531,.01)],0,5)
  }
 }
}
function fang(b,x,y,z,width,h,lean=0,c=bone){
 b.rod(c,Array.from({length:9},(_,i)=>{
   const q=i/8
   return [x+lean*q*(.53+.47*q),y+h*q,z+width*(.43*sin(q*PI)-.212*q*q),
     width*(1.-q)*(.962+1.124*q-.487*q*q)]
 }),1,13,.77)
}

// One hinge for everything below a knot. The bell is a rigid turned profile;
// its slip and the two tails of red cord can flex without leaving the knot.
function pendant(b,x,y,z,a,bell){
 b.pivot=b.pivots.push(new T.Vector4(x,y,z,a))-1
 const post=(c,k,rows,N=8)=>b.rod(c,rows.map(([h,r])=>[x,y-h*a,z,r*a]),k,N)
 const knot=(d,r,c)=>b.orb(c,x,y-a*d,z,r*a,r*a*.91,r*a,2,7)
 const left=x<0
 const drop=bell?492:157
 post(soot,0,[[0,22],[drop,15]],5)
 knot(41,48,gold)
 if(bell){
  knot(171,48,vermilion)
  post(0xac6241,2,[[193,25],[224,74],[276,91],[341,104],[387,151],[409,148],[401,112],[314,12]],12)
  post(soot,0,[[311,102],[350,118]])
  post(brass,2,[[351,118],[371,142]])
  knot(461,52,brass)
 }else knot(142,60,vermilion)
 const length=(left?689:818)*(bell?1:.91)
 const tail=(c,w,h,dx,dz,kind,folded=false)=>{
  b.patch(c,kind,4,24,(u,v,i,j)=>{
   const fold=folded&&j>0?(j%12<6?-1:1):0
   const bias=fold*43+dx*v+sin(v*7.8)*27
   const end=Math.max(0,v*4-3)*(29*u+33*(i%2))
   return [x+a*(bias+(u-.5)*w*(.56+.44*sat(v*9))),
    y-a*(drop+h*v-end),z+a*((dz+19*sin(PI*u))*sat(v*9)+fold*24+28*sin(6*v))]
  })
 }
 tail(left?0xd5252b:0x8a1025,63,length*1.31,-127,-46,4)
 tail(vermilion,42,length*.88,141,-29,4)
 tail(bell?0xffe5bc:0xe6c49e,141,length,-12,8,bell?8:9,!bell)
 b.pivot=0
}

// A sagging cord bridges the end of the outer cantilever to the eave.
function garland(b,from,to,a){
 const path=t=>[mix(from[0],to[0],t),mix(from[1],to[1],t)-a*1400*t*(1-t),mix(from[2],to[2],t)]
 const strand=(offset,c,k)=>b.rod(c,Array.from({length:17},(_,i)=>{
  const [x,y,z]=path(i/16)
  return [x,y+offset*a,z+offset*.33,18*a]
 }),k,5)
 strand(0,soot,0);strand(31,gold,2)
 pendant(b,...path(.5),a*.84,false)
 pendant(b,...to,a,true)
}
function roof(b,Y,W,D,H,teeth,rng,seat){
 const high=teeth===21,main=teeth===50
 const rise=H*(high?.68:main?.97:.89),lip=H*.228
 const kiln=random(718+teeth)
 b.box(soot,0,Y-.4*lip,0,W*1.39,lip*1.85,D*1.33)
 // Shared hip curves; the front ridge breaks upward like a second brow.
 for(const side of sides)for(const end of [false,true]){
  const A=end?D:W,B=end?W:D,X=end?.012:.438,Z=end?.438:.012
  const front=!end&&side===1,back=!end&&side===-1
  const E=(u,v,dy=0,dz=0)=>{
   const a=u*A*mix(1,X,v)
   const z=side*(B*mix(1,Z,v)+dz)
   const edge=Math.abs(u)**4.15
   const brow=front?H*(main?.4:.195)*Math.max(0,1-Math.abs(u)*(main?2.96:3.8))**2:0
   const y=Y+(rise*edge+brow-H*.075*sin(PI*u)**2)*(1-v)**2+H*(.28*v+.72*v*v)+dy
   return end?[z,y,a]:[a,y,z]
  }
  const count=end?Math.floor(teeth*.46):teeth
  b.patch(indigo,6,count,9,(u,v)=>E(2*u-1,v),count,main?7:5)
  b.patch(soot,0,count,7,(u,v)=>E(2*u-1,v,-lip))
  for(const [color,dy,h,d,k] of [[soot,-1,1,0,0],[lacquer,-.86,.28,16,0],[gold,-.62,.104,24,2],[0x704354,-.29,.23,13,0]]){
   b.patch(color,k,count*2,1,(u,v)=>E(2*u-1,0,lip*(dy+h*v),d))
  }
  for(let i=0;i<=count;i++){
   const u=2*i/count-1
   const tooth=rng(.09,.195)*H
   // Keep the original sequence of lengths for the growth and spray seeds.
   // The hidden upper courses on the far face need no individual end caps.
   if(back)continue
   const boss=i%5===0,clay=kiln(),r=kiln(24,35)*(boss?1.29:1)
   const line=(h,r,c,k,N)=>{
    const pts=[]
    for(let j=0;j<=N;j++)pts.push([...E(u,j/N,h),r*(1-.62*j/N)])
    b.rod(c,pts,k,5)
   }
   line(7,r,boss?0x9b695b:clay>.68?ash:0x4a3b50,boss?2:0,7)
   if(i%2===0)line(-lip,43,umber,0,4)
   const [x,y,z]=E(u,0,-lip+18,-33)
   if(clay>.139)fang(b,x,y,z,W/count*(boss?.66:.47),-tooth*(boss?1.67:1),u*35,boss?bone:tarnish)
   const [a,e,f]=E(u,0,6,kiln(-9,26))
   b.orb(clay>.37?0x745667:0x433147,a,e,f,r*1.28,r*1.17,r*1.28,0,6)
   if(boss||clay>.76){
    const [cx,cy,cz]=E(u,0,9,r*1.47)
    b.orb(boss?brass:gold,cx,cy,cz,r*.68,r*.68,r*.68,2,5)
   }
  }
  if(!end)for(const s of sides){
   const P=(x,y,z,d)=>[s*(W+x),Y+rise+y*H,side*(D+z),d*H]
   // A black swallow tail under a pale, broken cutting edge.
   b.rod(soot,[P(-196,-.19,-118,.126),P(0,-.077,-29,.135),P(291,.09,13,.086),P(592,.392,16,0)],0,7)
   b.rod(tarnish,[P(-198,-.145,-71,.104),P(0,-.024,0,.11),P(203,.12,52,.076),P(362,.321,104,.054),P(458,.61,132,.036),P(493,.97,125,0)],1,9)
   b.rod(brass,[P(-81,-.065,-38,.127),P(20,-.014,12,.122)],2,8)
   const points=[]
   for(let i=0;i<=10;i++)points.push([...E(s,i*.1,27),59-16*i*.1])
   b.rod(0x82544a,points,2,7)
   if(front){
    const [x,y,z]=seat
    garland(b,[s*x,y,z],E(s*.992,0,-.74*lip,29),high?.67:main?1.11:.86)
   }
  }
 }
 b.box(soot,0,Y+H,0,W*.97,137,128)
 b.box(gold,0,Y+H+57,0,W*.991,19,151,2)
 for(const s of sides){
  const a=s*.449*W
  b.rod(tarnish,[[a,Y+H,0,89],[a+154*s,Y+H+93,0,64],[a+256*s,Y+H+232,-23,35],[a+312*s,Y+H+448,-82,0]],1)
 }
}

// Successive bearing blocks project one step toward the viewer. Each
// cross-arm has cropped, lifted shoulders and a pair of inset tenons.
function bracket(b,x,top,z,r){
 for(let i=0;i<3;i++){
  const y=top-(2.62-i)*r,d=z+(.97+i*.76)*r,w=(1.49+i*.63)*r
  const arm=(u,v,t)=>[x+(2*u-1)*w,y+r*(.48*(2*u-1)**4+.57*v),d+r*(t-.5)]
  const c=i===1?umber:lacquer
  for(const end of [0,1]){
   b.patch(c,0,8,1,(u,v)=>arm(u,v,end))
   b.patch(soot,0,8,1,(u,v)=>arm(u,end,v))
   b.patch(gold,2,1,1,(u,v)=>arm(end,u,v))
  }
  b.patch(i===1?brass:vermilion,i===1?2:0,8,1,(u,v)=>arm(u,.15+.155*v,1.02))
  for(const s of sides){
   const tx=x+s*w*.728
   b.box(soot,tx,y+r*.88,d-.76*r,.88*r,.57*r,3.12*r)
   b.box(i===1?lacquer:gold,tx,y+r*.88,d+.86*r,.61*r,.44*r,.22*r,2)
  }
  b.box(soot,x,y+.24*r,d-.41*r,1.12*r,.87*r,3*r)
  b.box(i===1?vermilion:umber,x,y+.26*r,d+1.12*r,r,.77*r,.25*r)
  b.orb(brass,x,y+.26*r,d+1.27*r,.245*r,.238*r,.099*r,2,6)
 }
}

function level(b,y,h,w,d,a,r){
 const top=y+h,unit=Math.min(r,h*.097),cap=top-unit*2.67
 b.box(soot,0,y+h*.5,0,w*1.76,h,d*1.57)
 b.box(0x541229,0,y+h*.518,d*.8,w*1.71,h*.86,69)
 for(const s of sides){
  for(let i=0;i<6;i++){
   const x=w*s*(.072+i*.138)
   const c=i%3===0?0xf86031:i%2===0?0xb32224:0xcc2925
   b.box(c,x,y+h*.49,d*.8+43,w*.087,h*.536,21,3)
   b.box(soot,x,y+h*.49,d*.8+66,w*.018,h*.56,27)
  }
  b.box(umber,s*w*.88,y+.51*h,0,97,h,d*1.77)
 }
 for(const t of [.192,.332,.56,.612,.775]){
  b.box(soot,0,y+h*t,d*.8+83,w*1.8,h*.041,42)
 }
 b.box(umber,0,top-.1*unit,0,w*2.33,unit*1.17,d*2.43)
 b.box(soot,0,cap,d*.93,w*2.18,.84*unit,unit*2.01)
 for(const s of sides)for(let i=0;i<a;i++){
  const x=w*s*(1-.61*i/(a-1)),z=d*(1-.029*i)
  b.rod(lacquer,[[x,y,z,r*1.21],[x,y+h*.14,z,r],[x,cap-r*.39,z,r*.94],[x,cap,z,r*1.17]],7,12)
  for(const [height,c,width] of [[y+r*.97,soot,.51],[y+r*1.46,gold,.19],[cap-r*.66,gold,.19],[cap-r*.19,soot,.48]]){
   b.rod(c,[[x,height-r*width*.5,z,r*1.18],[x,height+r*width*.5,z,r*1.18]],c===gold?2:0,12)
  }
  b.box(soot,x,cap,z,r*2.59,unit,2.54*r)
  bracket(b,x,top,z,unit)
  b.box(soot,x,y+.35*r,z,r*3.1,.84*r,r*3.1)
  if(i===0){
   const P=(dx,dy,dz,R)=>[x+s*r*dx,cap+r*dy,z+r*dz,r*R]
   b.rod(umber,[P(0,-2.61,0,.61),P(1.63,-.65,.1,.52),P(2.86,.039,.3,.44),P(3.7,1.85,.66,.18)],0,6)
   b.rod(gold,[P(2.43,-.24,.25,.48),P(2.69,-.112,.27,.47)],2,6)
   for(let j=0;j<5;j++)fang(b,x,cap-r*(1.1+j*.739),z+r*1.064,r*.299,-r*.737,s*r*.06,tarnish)
  }
 }
 return [w,top-1.37*unit,d+2.87*unit]
}
function maw(b,rng){
 const cy=1505,z=1350
 b.jaw=true
 // Bell-shaped throat, rounded square entrance. The gums track the same
 // curve as the sockets. Each tooth is swept separately and has its own profile.
 const shape=(u,w=1,dz=0)=>{
  let a=tau*u,X=sin(a),Y=cos(a)
  const f=k=>Math.sign(k)*Math.abs(k)**.798*(1+.017*sin(13*a)+.026*cos(7*a))
  return [w*903*f(X),cy+w*739*f(Y),z+dz-253*X*X]
 }
 b.patch(0x170918,5,64,5,(u,v)=>shape(u,v*1.07,(v-1)*184))
 for(const [c,w,r,d] of [[0x310f1f,1.23,153,-54],[0x791124,1.098,121,53],[0xb5212a,1.027,67,111]]){
  const pts=[]
  for(let i=0;i<=48;i++)pts.push([...shape(i/48,w,d),r*(1+.06*sin(i*7))])
  b.rod(c,pts,0,8)
 }
 for(const s of sides){
  for(let i=-6;i<=6;i++){
   const u=i/6,tip=Math.abs(i)===4
   const h=739*Math.pow(1-Math.abs(.94*u)**2.506,.398)
   const x=848*u
   const len=(tip?637:Math.abs(i)===6?226:rng(276,525))*(1+.114*cos(i*3.61+s*1.39)+.111*sin(i*5.71+s))
   fang(b,x,cy+s*(h*1.009+56*sin(i*.719+2.781*s)),z+117-212*u*u+39*cos(i*2.7+s),tip?111:rng(66,93),-s*len,rng(-43,43)-u*59+26*sin(4.1*i+.89*s),tip?0xffebce:bone)
  }
 }
 b.jaw=false
 // Stone steps interrupted by the vermilion tongue descending to the lake.
 for(let i=0;i<12;i++){
  const y=57+i*65,z=2920-i*125,w=806-i*16
  b.box(ash,0,y-71,z,w*2,139,152)
  b.box(lacquer,0,y-24,z+5,w*1.61,69,160)
  b.box(0xda3434,0,y+9,z+72,w*1.562,15,19,2)
 }
}

function foundation(b,rng){
 b.box(soot,0,81,0,7240,463,3240)
 b.box(tile,0,362,0,6680,292,3160)
 b.box(ash,0,547,0,6370,93,3010)
 b.box(umber,0,628,0,5930,97,2700)
 for(const s of sides){
  // Broken skulls and curved shards scatter out from the stairs.
  for(let i=0;i<49;i++){
   const x=rng(960,4660),d=rng(1230,2430),y=rng(31,388)*(1-(d-1230)/1500)
   const r=rng(121,253)
   // Fractured rather than spherical; keep the same scale and anchors.
   const tumble=.38*sin(i*4.71+s)
   b.patch(i%4===0?ash:tile,0,7,4,(u,v,k,j)=>{
      const a=u*tau,g=sin(v*PI),h=-cos(v*PI)
      const rough=1+.194*sin(i+3*a+j*1.13)+.13*cos(a-.35*i)
      return [x*s+r*g*rough*1.66*cos(a),y-78+r*(h*.821+g*tumble*cos(a)),d+g*r*1.383*rough*sin(a)]
   })
   if(i%3===0)mask(b,x*s,y+r*.61,d+r*1.46,r*.81,false,i%6===0?bone:tarnish)
   if(i%4===1){
    const q=rng(410,919)
    b.rod(tarnish,[[s*x,y,d,73],[s*(x+130),y+q*.28,d+34,58],[s*(x+q*.46),y+q*.51,d+98,39],[s*(x+q),y+q*.63,d+213,0]],1,7)
   }
  }
  // Unequal, splayed fingers leave red slivers between the claws.
  for(let j=0;j<5;j++){
   const a=2690+j*88,z=823-j*243,h=660+j*118
   const reach=778+j*254+57*sin(j*3.84+s)
   const P=(u,dy,d,r)=>[s*(a+reach*u),h+dy,z+d,r]
   b.rod(j%2===0?tarnish:ash,[[s*a,385,z,149],P(.09,0,0,121),P(.32,375,24,92),P(.67,611,86,73),P(.83,632,171,57),P(.96,523,233,36),P(1.04,-432+j*63+186*sin(j*2+s),328,1)],1,8)
  }
 }
}

// The front two ribs carry much longer strips of mourning silk. They rise on
// the cage track, not the hall track, and lead the eaves through the pan.
function binding(b,s,lo,hi){
 const t=s<0?.73:.51
 const ring=(dt,k=1)=>lo.map((v,i)=>mix(v,hi[i],t+dt)*(i===3?k:1))
 const [x,y,z,r]=ring(0)
 for(const [c,offset,w,scale] of [[soot,0,.194,1.084],[gold,.165,.017,1.12],[gold,-.165,.017,1.12],[lacquer,.051,.052,1.16],[umber,-.064,.043,1.16]]){
  b.rod(c,[ring(offset-w-.008,.96),ring(offset-w,scale),ring(offset+w,scale),ring(offset+w+.008,.96)],c===gold?2:0,12,.914)
 }
 const X=x-s*r*.45,Z=z+r*.926
 b.orb(umber,X,y,Z,161,175,98,0,8)
 b.orb(gold,X,y,Z+74,105,115,46,2,8)
 b.orb(soot,X,y,Z+114,52,72,31,0,7)
 b.pivot=b.pivots.push(new T.Vector4(X,y-92,Z+77,1.41))-1
 const h=s<0?1950:1493
 for(const [width,length,dx,c] of [[104,h*.94,199,vermilion],[208,h,-138,0x301327]]){
  b.patch(c,4,6,21,(u,v,i)=>{
   const torn=Math.max(0,3*v-2)*(157*u+44*(i%2)+76*sin(u*PI))
   return [X+(u-.5)*width*(.55+.45*sat(v*6))+dx*v+63*sin(6*v),
     y-92-v*length+torn,Z+77+v*277+36*sin(9*v+u*PI)+dx*.27*v]
  })
 }
 b.pivot=0
}

function ribs(b,rng){
 for(const s of sides){
  for(let j=0;j<6;j++){
   const a=5810+j*683+rng(-168,195),z=2661-j*2176,t=rng(-.14,.19),m=1+.088*j
   const P=(x,y,d,r)=>[s*(a+m*x+y*t),y*m,z+d,r*m]
   const nodes=[P(130,-610,0,643),P(93,214,-81,542),P(-93,1160,-105,458),P(-361,2401,-102,419),P(-769,3738,-61,344),P(-1360,5090,43,282),P(-2124,6126,185,229),P(-3190,6890,334,163),P(-4597,7384,474,0)]
   b.rod(j===0?0x806372:j%2===0?0x554151:0x322539,nodes,1,10,.87)
   if(j===0)binding(b,s,nodes[4],nodes[5])
   for(let i=2;i<7;i++){
    const [x,y,z,r]=nodes[i]
    b.rod(0x493346,[[x,y,z,r*.61],[x+s*r*1.36,y+r,z-28,r*.306],[x+s*r*1.86,y+2.5*r,z-96,0]],1,6)
    if(i>=4){
     const d=rng(136,666)
     b.rod(0x684253,[[x,y,z,r*.41],[x-s*r,y-r*.84,z+27,r*.25],[x-s*r*1.28,y-d-r,z+66,0]],1,6)
    }
   }
  }
 }
}
function shrine(b,rng){
 foundation(b,rng)
 const base=level(b,673,1780,2577,955,3,144)
 maw(b,rng)
 roof(b,2670,3850,1676,742,50,rng,base)
 const gallery=level(b,3220,939,1440,705,2,116)
 roof(b,4320,2430,1246,568,34,rng,gallery)
 const crown=level(b,4732,614,789,415,2,79)
 roof(b,5455,1460,816,483,21,rng,crown)
 mask(b,0,4135,1428,333,true,0xffe9cf)
 mask(b,0,5955,117,186)
 for(const s of sides){
  mask(b,s*2912,2854,1824,174)
  // Embers deep behind the ribs of the towers.
  for(let i=0;i<4;i++)b.box(0xa2152b,s*(406+i*174),4949,420,69,316,43,3)
 }
}

// A cylindrical bank of wind-torn red haze. The sky and moon are visible
// through the gaps; vertical streaks bend towards the roof's centre.
function veil(root,uniforms){
 const g=new T.CylinderGeometry(15800,15800,23600,48,1,true)
 const q=add(root,g,new T.ShaderMaterial({uniforms,side:T.BackSide,transparent:true,depthWrite:false,vertexShader:`
  varying vec3 p;
  void main(){
   p=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,fragmentShader:common+`
  varying vec3 p;
  void main(){
   float a=atan(p.x,-p.z),h=(p.y+7000.)/15800.;
   vec2 f=vec2(a*10.+2.72*h*sin(1.3*a),h*2.8-.24*time);
   float plume=n(f)*.56+.27*n(f*2.3)+.17*n(f*4.87);
   float threads=n(vec2(f.x*8.,f.y*1.63));
   float flow=plume*.86+threads*.14;
   float wake=smoothstep(.036,.31,rise);
   float hot=H(a*(1.32+.12*wake))*H((h-.29-.03*wake)*(1.64+.25*wake));
   float glow=(.32+.78*hot+.07*wake*(hot-1.))*(.17-.055*wake+.53*flow+(.41-.05*wake)*smoothstep(.38,.66,flow));
   vec3 c=mix(vec3(.106-.04*wake,.008,.052),vec3(.91-.06*wake,.02,.114),glow);
   c+=vec3(.57-.08*wake,.098,.082)*hot*H((h-.146-.084*wake)*4.6);
   float smoke=smoothstep(.24,.76,plume+.43*H(2.*a));
   c*=.78+.16*rise+.09*smoke;
   c*=1.-.37*smoothstep(.74,.86,threads)*smoothstep(.19,.58,h);
   c*=.62+.38*smoothstep(-.12,.21,h);
   float coil=n(vec2(a*9.7-1.4*h+time*.572,h*17.1+.58*time));
   float ink=n(vec2(a*7.2-2.1*h+coil,h*13.7-.694*time))+n(vec2(a*18.9+2.1*coil,h*35.4+.52*time))*.42;
   float vespers=1.-smoothstep(.063,.62,rise);
   c=mix(c,vec3(.061,.014,.074),vespers*(.18+.48*smoothstep(.42,1.04,ink)+.131*smoothstep(.21,.497,h)));
   c+=vec3(.146,.019,.009)*vespers*H((h-.071)/.21)*H((ink-.59)/.21);
   gl_FragColor=vec4(c,(.81+.183*flow)*(1.-smoothstep(.69,1.14,h)));
  }`}),0,7000,0)
 q.renderOrder=-50
}

// A single ordered batch through the mist, in metres in the shader. Integrate
// opacity over the ray length through each slice; opaque depth stops the light
// between ribs, under the eaves and in the mirrored camera. The low steam
// stops short of the actor's plane (local z=6000), even on the opening orbit.
function incense(root,uniforms){
 const g=new T.BufferGeometry(),positions=[],layers=[],index=[]
 const slices=[[-10200,10600],[-6400,9700],[-3400,8200],[-1100,6450],[930,3720],[2060,2460],[4380,1660]]
 let prev=-12300
 for(let i=0;i<slices.length;i++){
  const [z,h]=slices[i],k=4*i,next=i+1<slices.length?(z+slices[i+1][0])*.5:5150
  for(const v of [0,1])for(const s of sides){
   positions.push(s*15800,v*h,z)
   layers.push(v,(next-prev)*.001)
  }
  index.push(k,k+1,k+2,k+2,k+1,k+3)
  prev=next
 }
 data(g,'position',positions)
 data(g,'layer',layers,2)
 g.setIndex(index)
 const haze=add(root,g,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec2 layer;
   varying vec3 p,ray;
   varying vec2 fog;
   void main(){
    p=position*.001;
    fog=layer;
    vec4 world=modelMatrix*vec4(position,1.);
    ray=world.xyz-cameraPosition;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,fragmentShader:common+`
   varying vec3 p,ray;
   varying vec2 fog;
   void main(){
    float t=time-75.,r=length(p.xz);
    float deep=1.-smoothstep(-3.5,1.4,p.z);
    float surge=4.*rise*(1.-rise);
    float wave=surge*H((r-(1.4+6.3*rise))*.69);
    // Sheared rising billows aloft, long eddies driven out along the water.
    vec2 f=vec2(p.x*.55+.39*p.z,p.y*(1.56-.99*deep)-.248*p.z);
    f-=t*vec2(.32,.46)+vec2((smoothstep(-1.86,1.86,p.x)-.5)*2.84*rise,.72*wave);
    float roll=n(f*.64+vec2(.18*t,3.8));
    f+=vec2(1.25*roll,1.03*sin(f.x*1.56+roll*4.)+.41*roll);
    float plume=n(f)*.59+n(f*2.15+vec2(.7,-.42*t))*.28+n(f*4.76)*.13;
    float curl=smoothstep(.37,.72,plume);
    float lip=H((plume-.604)*23.);
    float mantle=H((abs(p.x)-3.74-.24*p.y)*.37);
    float low=H(p.y/(.29+.54*wave+.87*deep+.36*(roll-.35)));
    float light=H((r-5.7)*.186)*H((p.y-2.3)*.28);
    float fogBank=(.035+.081*deep)*(.41+mantle)*(.24+1.68*curl);
    float steam=(.13+.237*wave)*low*(.102+curl+.38*lip);
    float density=fogBank+steam;
    density*=smoothstep(.0,.13,p.y)*(1.-smoothstep(.55,1.,fog.x));
    density*=(1.-smoothstep(12.,15.7,r))*smoothstep(.036,.31,rise);
    vec3 wine=vec3(.205,.006,.075);
    vec3 ember=vec3(1.,.055,.113)+vec3(.21,.075,.007)*low;
    vec3 c=mix(wine,ember,clamp(.16+.64*light+.26*mantle+.14*wave,0.,1.));
    c+=vec3(.31,.092,.061)*(lip*.41+curl*.58)*(.54+low+.6*wave);
    float path=fog.y*length(ray)/max(1.,abs(ray.z));
    gl_FragColor=vec4(c,1.-exp(-density*path));
   }`
 }))
 haze.name='Incense and displaced steam'
 haze.renderOrder=-49
}

function lake(root,uniforms){
 // Recover the post sections from the carved rods, not their screen
 // positions or a second RNG. The final vertex of every ring repeats.
 const markers=root.getObjectByName('Markers in the red tide')
 const {position,paint,uv}=markers.geometry.attributes
 const posts=[]
 for(let i=0;i<position.count;i++){
   if(paint.getW(i)!==7||uv.getX(i)!==0||uv.getY(i)!==0)continue
   const rings=[]
   for(let j=i;j<position.count;){
     const h=position.getY(j)
     let x=0,z=0,n=0
     for(;uv.getX(j)<1;j++){
       x+=position.getX(j);z+=position.getZ(j);n++
     }
     const end=uv.getY(j)===1
     if(n===0)throw Error('No timber section in red tide')
     rings.push([h,Math.hypot(x/n-position.getX(j),z/n-position.getZ(j))])
     j++
     if(end){
       const lamp=rings.length===4
       const center=new T.Vector4(.001*(root.position.x+x/n),.001*(root.position.z+z/n),0,0)
       posts.push({center,rings,lamp,cap:h+(lamp?96:288)})
       break
     }
   }
 }
 if(posts.length!==24)throw Error('Missing shrine markers: '+posts.length)
 // Each row has four rods per bank. Sort once to bound the shader loop.
 posts.sort((a,b)=>Math.sign(a.center.x)-Math.sign(b.center.x)||b.center.y-a.center.y)
 function immersion(){
   const sink=-markers.position.y
   for(const {center,rings,lamp,cap} of posts){
     let j=1
     while(j+1<rings.length&&rings[j][0]<sink)j++
     const [lo,a]=rings[j-1],[hi,b]=rings[j]
     const neck=mix(a,b,sat((sink-lo)/(hi-lo)))
     center.z=.001*neck*(lamp?1:-1)
     center.w=.001*(cap-sink)
   }
 }
 const shader={
  name:'Vermilion lake',uniforms:Reflector.ReflectorShader.uniforms,
  vertexShader:`
   uniform mat4 textureMatrix;
   varying vec4 reflected;
   varying vec3 world;
   void main(){
    vec4 p=vec4(position,1.);
    world=(modelMatrix*p).xyz;
    reflected=textureMatrix*p;
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }`,fragmentShader:common+`
   uniform sampler2D tDiffuse;
   varying vec4 reflected;
   varying vec3 world;
   uniform sampler2D hitDepth;
   uniform mat4 textureMatrix,unclip;
   uniform vec4 markers[24]; // x,z, signed radius (+lamp), exposed height
   struct Surface {
     vec2 slope;
     float edge;
     float dark;
     float pin;
     float amber;
   };
   vec2 unit(vec2 q){return q*inversesqrt(max(.0000003,dot(q,q)));}

   // The sole is the superellipse cut in tailor.js; project the toe
   // turn and the arch into this contact band rather than using ankle dots.
   void stepWake(inout Surface w,vec2 p,vec2 ankle,float yaw,float side,
                 float foot,float grain){
    vec2 d=p-ankle;
    float c=cos(yaw),s=sin(yaw);
    vec2 q=mat2(c,s,-s,c)*d;
    q.x+=.056*side*max(0.,q.y-.047);
    float roll=smoothstep(.114,.185,q.y);
    float arch=H((q.y-.013)/.032);
    float span=.059*(1.-.119*H((q.y-.019)/.046)-.074*(1.-smoothstep(-.063,.018,q.y)));
    vec2 x=abs(q-vec2(0.,.0505))/vec2(span,.1275);
    float radius=pow(pow(x.x,2.5641)+pow(x.y,2.7027),.382);
    float gap=(radius-1.)*mix(.1275,span,smoothstep(.04,.88,x.x));
    float wet=1.-.73*roll-.52*arch;
    float width=.0056+.32*foot;
    float rim=H((gap-.011)/width);
    w.pin=max(w.pin,1.-smoothstep(.004,.084,gap));
    w.dark+=.69*H(max(0.,gap)/(.027+.48*foot))*(.56+.44*wet);
    w.edge+=rim*(.28+.79*grain)*wet*.87;

    // Separate heel and ball contacts feed a shallow dispersive packet.
    // Body weight sinks at the command and unloads before the cut.
    vec2 heel=d-vec2(s,c)*mix(-.046,.09,.5+.5*side);
    float r=length(heel);
    float age=time-(74.87+.091*side);
    float release=time-77.532-.035*side;
    float front=r-.106-.647*age;
    float train=r-.074-.45*age;
    float tail=r-.05-.934*release;
    float l=1.-smoothstep(.024,.102,foot);
    float packet=H(front/.161)*smoothstep(-.02,.28,age)*exp(-max(0.,age)*.59);
    float echo=H(tail/.15)*smoothstep(-.02,.09,release);
    float phase=front*36.+.82*sin(5.7*p.x+8.4*p.y+side)+1.1*grain;
    float drift=sin(phase)*packet+.42*H(train/.121)*sin(54.*train+grain)
               +echo*sin(39.*tail+.6*grain);
    float eddy=sin(61.*r-5.34*time+grain*2.+side)*H((r-.143)/.104);
    w.slope+=unit(heel)*l*(.014*drift+.006*eddy);
    w.edge+=l*(.54*packet*smoothstep(.48,1.,cos(phase))
          +.38*echo*smoothstep(.44,1.,cos(39.*tail+.6*grain))
          +.21*max(0.,eddy))*(.36+.89*grain);
    w.dark+=.13*l*max(0.,drift);
   }

   void timber(inout Surface w,vec2 p,vec4 marker,float foot,float grain,
               float pull,vec2 eye,float height){
    vec2 q=p-marker.xy;
    float r=length(q),radius=abs(marker.z);
    float age=marker.w;
    if(age < -1.47)return;
    if(r<1.09){
     vec2 outward=unit(q);
     float live=smoothstep(-.036,.153,age);
     float gap=r-radius;
     float collar=H((gap-.013)/(.008+.279*foot));
     float lee=.5+.5*dot(outward,vec2(.587,.809));
     float reach=(.19+.602*pull)*(.72+.28*lee);
     float phase=gap*23.4-4.13*time+2.7*marker.x+2.*grain;
     float ring=H(gap/reach)*smoothstep(-.016,.067,gap);
     float release=H((gap+.68*age)/.23)*smoothstep(.0,.139,-age);
     float band=(ring*(.21+.79*pull)*live+.79*release)*(1.-smoothstep(.061,.217,foot));
     w.pin=max(w.pin,live*(1.-smoothstep(.004,.178,gap)));
     w.slope+=outward*(.017+.016*lee)*sin(phase)*band;
     w.dark+=.59*live*H(max(0.,gap)/(.072+.32*foot))+.18*band*max(0.,sin(phase));
     w.edge+=(live*collar*(.35+.56*lee)+.55*band*smoothstep(.54,.99,cos(phase)))
              *(.27+.82*grain);
    }
    if(marker.z>0.&&age>0.){
     // Project the flame into the mirror along the bearing back to
     // the eye. Keep the dark silhouettes between the gold shards.
     vec2 toEye=eye-marker.xy,forward=unit(toEye);
     float across=dot(q,vec2(-forward.y,forward.x));
     float along=dot(q,forward);
     float crest=length(toEye)*age/(age+height);
     // A narrow angular lobe, with local alternating facets rather
     // than matching stripes painted across all six flame returns.
     float spread=.029+.012*max(0.,along);
     if(abs(across)<4.*spread){
      float packet=n(vec2(5.3*across+3.4*marker.y,6.41*along-.82*time));
      float notch=n(vec2(16.1*across+6.5*marker.x,9.*along+.67*time)+2.1*grain);
      float beam=H(across/spread+1.54*(packet-.5));
      float lengthwise=H((along-crest)/(.173+.362*crest));
      float breakup=smoothstep(.476,.772,.36*grain+.39*packet+.31*notch);
      w.amber+=beam*lengthwise*breakup*smoothstep(.02,.21,age);
     }
    }
   }

   // The three rectangular lips start their bow waves at different
   // depths. The upswept corners and the centre brow break out first.
   void breakout(inout Surface w,vec2 site,vec2 bounds,float y,float h,
                 float grain,float footprint){
    vec2 q=abs(site)-bounds;
    float gap=length(max(q,vec2(0.)))+min(max(q.x,q.y),0.);
    vec2 side=sign(site);
    vec2 normal=q.x>0.&&q.y>0.?unit(side*q):(q.x>q.y?vec2(side.x,0.):vec2(0.,side.y));
    vec2 uv=abs(site)/bounds;
    float u=clamp(q.y>q.x?uv.x:uv.y,0.,1.);
    float wing=pow(u,4.15)*(.68+.29*smoothstep(1.42,3.85,bounds.x));
    float brow=.29*pow(max(1.-u*3.33,0.),2.)*step(0.,site.y)*step(q.x,q.y);
    float lip=y+h*(wing+brow-.075*pow(sin(3.14159*u),2.));
    // Invert the hall's smoothstep lift to get elapsed physical time,
    // not fraction of rise, so the waves travel after the hall stops.
    float birth=74.88+2.45*(.5-sin(asin(clamp(2.*lip/6.66-1.,-1.,1.))/3.));
    float age=time-birth;
    float wake=gap-2.98*age-.136*(grain-.5)-.104*sin(site.x*2.5+.36*site.y);
    float start=smoothstep(-.116,.09,age);
    float size=H(wake/.608)*start*exp(-max(0.,age)*1.04);
    float line=H((lip-6.66*(1.-rise))/.307)*H(gap/.201);
    float amp=size*(1.-smoothstep(.098,.31,footprint));
    float phase=15.26*wake+2.*grain;
    w.slope+=normal*(.042*sin(phase)*amp+.014*line);
    w.dark+=.38*line+.24*amp*smoothstep(-.05,.98,sin(phase));
    w.edge+=(line*.66+.94*amp*smoothstep(.29,.99,cos(phase)))*(.23+1.08*grain);
    w.pin=max(w.pin,.78*line);
   }

   vec3 reflection(vec3 incident,vec2 slope,float pin){
    vec2 straight=reflected.xy/reflected.w;
    // Oblique clipping changes z/w. Undo the actual clipped projection
    // instead of using the main camera's near/far. A surface hit right
    // at the contact line has no remaining travel for refraction error.
    float depth=texture2D(hitDepth,straight).x;
    vec4 hit=unclip*vec4(vec3(straight,depth)*2.-1.,1.);
    float road=depth>.99999?1.:clamp(1.+reflected.w*hit.w/min(-.0001,hit.z),0.,1.);
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 ray=reflect(incident,N);
    // Inverse rotation of the XZ water plane; w=0 projects the ray at
    // infinity through the frame's actual pitch, lens, roll and dolly.
    vec4 bent=textureMatrix*vec4(ray.x,-ray.z,ray.y,0.);
    vec2 delta=bent.xy/max(.01,bent.w)-straight;
    vec2 warped=straight+clamp(delta,vec2(-.036),vec2(.036))*road*(1.-pin);
    // Integrate the unresolved slope fan. Distant thin horns should
    // dissolve in the reflection before the actual fine carving does.
    // The lobe collapses at the boot or post where the ray has no travel.
    vec2 fuzz=vec2(.00157,.0036)*road*(1.-pin);
    vec2 a=vec2(.873,.417)*fuzz,b=vec2(-.355,.915)*fuzz;
    vec3 back=texture2D(tDiffuse,warped).rgb*.243;
    back+=.157*(texture2D(tDiffuse,warped+a).rgb+texture2D(tDiffuse,warped-a).rgb);
    back+=.136*(texture2D(tDiffuse,warped+b).rgb+texture2D(tDiffuse,warped-b).rgb);
    back+=.0855*(texture2D(tDiffuse,warped+1.57*(a+b)).rgb+texture2D(tDiffuse,warped-1.57*(a+b)).rgb);
    return back;
   }

   vec3 ceremony(){
    vec2 p=world.xz*.001;
    vec2 eye=cameraPosition.xz*.001;
    float height=max(.01,(cameraPosition.y-world.y)*.001);
    vec3 incident=normalize(world-cameraPosition);
    vec2 view=unit(incident.xz);
    float foot=max(length(dFdx(p)),length(dFdy(p)));
    float aa=clamp(foot,.002,.129);
    float r=length(p);
    float age=time-75.;
    vec2 curl=p+vec2(.027,-.106)*age;
    float broad=n(curl*vec2(1.46,4.81));
    float wave=n(p*vec2(3.31,10.7)+age*vec2(.19,.684)+.83*broad);
    float fine=n(curl*vec2(14.3,38.18)+.96*wave-.514*age);
    float resolved=1.-smoothstep(.019,.089,foot);
    float grain=mix(.57*broad+.43*wave,.71*wave+.29*fine,resolved);
    float micro=sin(61.*p.y+9.*p.x+5.*grain-time*4.27)*resolved;
    float scrim=n(p*vec2(9.3,5.17)+vec2(.618,-.61)*age+.7*grain);
    float chop=sin(24.*p.y-8.3*p.x+grain*6.+2.7*age+1.97*scrim);
    float band=1.-smoothstep(.12,.47,foot);
    vec2 slope=vec2(.026*(broad-.5)+.009*(wave-.5),.012*(grain-.5)+.006*chop+.003*micro);
    Surface s=Surface(slope*(.34+.66*band),0.,0.,0.,0.);
    if(r<3.6){
     stepWake(s,p,vec2(-.204,.133),-.296,-1.,aa,grain);
     stepWake(s,p,vec2(.206,-.121), .188, 1.,aa,grain);
    }
    float pull=4.*rise*(1.-rise);
    if(rise<.97&&p.y> -7.4&&abs(p.x)<5.37){
     for(int i=0;i<24;i++){
      vec4 marker=markers[i];
      if(marker.x*p.x>-.98)timber(s,p,marker,aa,grain,pull,eye,height);
     }
    }
    vec2 site=p+vec2(0.,6.);
    if(p.y<2.&&abs(site.x)<9.8){
     breakout(s,site,vec2(1.46,.816),5.455,.483,grain,foot);
     breakout(s,site,vec2(2.43,1.246),4.320,.568,grain,foot);
     breakout(s,site,vec2(3.85,1.676),2.670,.742,grain,foot);
    }

    vec3 m=reflection(incident,s.slope,s.pin);
    float grazing=1.-smoothstep(.093,.542,abs(incident.y));
    vec3 c=vec3(.072,.003,.029)+m*vec3(.694,.463,.537)*(.77+.23*grazing);
    float facet=grain+.112*chop+.061*micro-.117*dot(view,unit(s.slope));
    c+=vec3(.181,.013,.039)*smoothstep(.61,.774,facet)*band;
    c+=vec3(.45,.096,.129)*smoothstep(.84,.973,facet)*band;
    c*=1.-.39*H(r*2.18);
    // At a grazing angle the virtual source is below the water; project
    // its path through the slope field to the camera's crossing point.
    float drawGlow=smoothstep(77.448,78.,time);
    vec2 fire=vec2(.016,.32+.249*drawGlow);
    vec2 crossGlow=mix(fire,eye,1.321/(height+1.321));
    vec2 lineGlow=p-crossGlow+s.slope*14.;
    float acrossGlow=dot(lineGlow,vec2(-view.y,view.x));
    float alongGlow=dot(lineGlow,view);
    float pathGlow=H(acrossGlow/.33)*H(alongGlow/2.);
    c+=drawGlow*vec3(.417,.073,.086)*(pathGlow*smoothstep(.379,.876,facet)+.47*H(length(p-fire)*1.37));
    c+=drawGlow*vec3(.93,.412,.164)*pathGlow*smoothstep(.773,.901,facet);
    c*=1.-min(.81,s.dark);
    c+=vec3(.656,.102,.131)*min(.92,s.edge);
    c+=vec3(.544,.211,.092)*min(.862,s.amber)*(.52+.48*resolved);
    return c;
   }
   void main(){
    if(time>=72.&&time<78.){
     gl_FragColor=vec4(ceremony(),1.);
     return;
    }
    vec2 p=.001*world.xz;
    float r=length(p),d=length(p+vec2(0.,6.));
    float f=n(p*vec2(1.47,6.73)-time*.43)*.64+n(p*vec2(3.77,20.2)+time*.747)*.36;
    float ring=sin(28.*r-6.*time)*H((r-1.4)*.91);
    float strike=H((d-(1.4+rise*6.3))*1.13)*sin(15.*d-41.*rise)*(1.-rise);
    float s=sin(p.y*27.+f*9.-time*3.2)*.36+.14*sin(95.*p.y+time*5.);
    vec2 coord=reflected.xy/reflected.w;
    coord+=vec2((f-.5)*.028,(s+f-.5)*.043+.006*ring+strike*.05);
    vec3 m=texture2D(tDiffuse,coord).rgb;
    vec3 c=vec3(.063,.002,.023)+m*vec3(.656,.412,.471);
    c+=vec3(.235,.013,.038)*smoothstep(.613,.698,f+.089*s+.065*ring);
    c+=vec3(.59,.105,.126)*smoothstep(.774,.837,f+.264*s+.303*strike);
    c+=vec3(.52,.097,.096)*H((r-mod(.78*time,2.54))*59.)*H((r-1.12)*.939);
    float lights=H((abs(p.x)-1.88)/.691)*H((p.y+1.2)/1.093);
    c+=vec3(.357,.099,.051)*lights*(1.-smoothstep(.06,.37,rise))*smoothstep(.44,.81,f+.24*s);
    c*=1.-.67*H(2.32*r);
    gl_FragColor=vec4(c,1.);
   }`
 }
 const water=new Reflector(new T.PlaneGeometry(160000,160000),{textureWidth:672,textureHeight:378,multisample:0,shader})
 Object.assign(water.material.uniforms,uniforms,{
   markers:{value:posts.map(p=>p.center)},
   hitDepth:{value:null},
   unclip:{value:new T.Matrix4()}
 })
 const mirror=water.onBeforeRender
 water.onBeforeRender=function(renderer,scene,camera,...args){
   const active=uniforms.time.value>=72&&uniforms.time.value<78
   const target=this.getRenderTarget(),u=this.material.uniforms
   if(active!==!!target.depthTexture){
     target.setSize(active?1152:672,active?648:378)
     target.depthTexture=active?new T.DepthTexture(1152,648,T.UnsignedIntType):null
     u.hitDepth.value=target.depthTexture
   }
   if(active)immersion()
   mirror.call(this,renderer,scene,camera,...args)
   if(active)u.unclip.value.copy(this.getReflectionCamera(camera).projectionMatrix).invert()
 }
 water.rotation.x=-PI/2
 root.add(water)
 return water
}
function cinders(root,uniforms,rng){
 const g=new T.BufferGeometry(),p=[],a=[]
 for(let i=0;i<1057;i++){
  p.push(rng(-9800,9800),rng(0,1),rng(-6330,10640))
  a.push(rng(.1,.88),rng(0,tau),rng(9,48),rng())
 }
 // Spray rises in a succession of expanding arcs from the shoreline.
 for(let i=0;i<724;i++){
  const u=rng(0,tau),r=rng(1850,3750)
  p.push(sin(u)*r*1.36,rng(0,.72),cos(u)*r*.79)
  a.push(rng(.17,.34),u,rng(12,57),1+rng())
 }
 data(g,'position',p);data(g,'seed',a,4)
 const q=new T.Points(g,new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:common+`
   attribute vec4 seed;
   varying vec4 color;
   void main(){
    vec3 p=position;
    float life=fract(p.y+.17*time*seed.x);
    float u=time+seed.y;
    p.y=life*7900.;
    p.x+=470.*sin(u+life*3.)+329.*life;
    p.z+=330.*cos(.769*u);
    bool spray=seed.w>1.;
    if(spray){
      life=clamp((rise-position.y)/seed.x,0.,1.);
      p.xz=position.xz*(1.+life*seed.x*1.59);
      p.y=4.*life*(1.-life)*(150.+1450.*(seed.w-1.));
    }
    vec4 eye=modelViewMatrix*vec4(p,1.);
    float nearFade=smoothstep(970.,3570.,-eye.z);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(seed.z*957./max(1.,-eye.z),1.4,34.);
    vec3 c=mix(vec3(.99,.028,.041),vec3(1.,.849,.623),step(.79,seed.w));
    if(spray)c=mix(vec3(.79,.02,.069),vec3(1.,.71,.598),step(1.72,seed.w));
    color=vec4(c,sin(3.14159*life)*nearFade*(.79+.21*cos(7.*u))*(spray?1.-smoothstep(.819,1.,rise):1.));
   }`,fragmentShader:`
   varying vec4 color;
   void main(){
    vec2 f=gl_PointCoord-.5;
    float d=length(vec2((f.x+.31*f.y)*1.48,f.y));
    gl_FragColor=vec4(color.rgb,color.a*(1.-smoothstep(.17,.51,d)));
   }`
 }))
 q.frustumCulled=false;root.add(q)
}
// The approach to the central bay. Drowned markers, two twisted lines
// of straw, bell pull, small bone votives. The flood takes them before
// the main hall reaches the water line; everything has a reflection.
function threshold(b){
 const R=random(51531)
 for(let row=0;row<3;row++){
   const z=4100-2071*row,w=1661+527*row,y=2377+759*row
   for(const side of sides){
     const x=w*side
     b.rod(0x321828,[[-171,176],[137,176],[174,156],[224,135],[231,105],
        [y-259,103],[y+31,88],[y+154,76],[y+188,73]].map(([h,r])=>[x,h,z,r]),7,18)
     for(const [h,r] of [[124,178],[183,165],[238,112],[y-271,108],[y-251,118],[y-175,108],[y+49,97],[y+168,74]]){
       b.rod(h===y-251?lacquer:tarnish,[[x,h-11,z,r],[x,h,z,r+3],[x,h+7,z,r]],2,16)
     }
     b.orb(0x130e1d,x,y+247,z,91,97,91,0,12)
     b.rod(brass,[[x,y+292,z,89],[x,y+345,z,39],[x,y+479,z,3]],2,12)
     for(let j=0;j<8;j++){
       const h=y-317-R(0,1209)
       b.orb(0x7d5131,x+74*sin(j),h,z+83*cos(j),11,11,11,2,8)
     }
     b.box(0x261322,x,y-391,z+101,96,317,41)
     for(const k of [-63,0,63])b.orb(gold,x,y-391+k,z+131,19.2,18,11,2)
     const hz=y-77+37*side
     b.rod(soot,[[x-side*152,hz,z-93,28],[x+side*153,hz,z+116,27]],0)
     pendant(b,x+side*137,hz,z+106,.71+.055*row,true)
     if(row<2)garland(b,[x,y-194,z],[x+side*527,y+399,z-2071],.714)
     for(const k of [0,1,2]){
       const xx=x+side*(394+k*465),zz=z+R(63,517),h=R(419,1371)
       b.rod(soot,[[xx,-64,zz,73],[xx,42,zz,76],[xx,h-119,zz,49],[xx,h,zz,58]],7,10)
       b.orb(0xd79a5c,xx,h,zz,66,43,66,2,11)
       // Rolled lip, charred wick and a slender tongue of flame. The
       // timbers, coals, billboards and water all use the same axes.
       b.rod(brass,[[xx,h+15,zz,63],[xx,h+26,zz,69],[xx,h+31,zz,68],[xx,h+33,zz,52]],2,16)
       b.rod(soot,[[xx,h+34,zz,5],[xx+1,h+58,zz,4],[xx+6,h+67,zz,1]],0,6)
       b.patch(0xffac51,3,13,11,(u,v)=>{
         const w=(24+3.6*cos(.64*xx))*Math.pow(Math.max(0,sin(PI*v)),.703)*(1.34-1.14*v)
         return [xx+w*cos(u*tau),h+46+138*v,zz+w*sin(u*tau)]
       })
       b.fire??=[];b.fire.push([xx,h+96,zz])
     }
   }
   const sag=t=>y-92-4*t*(1-t)*(227+87*row)+124*(2*t-1)
   for(let l=0;l<3;l++){
     b.rod([0x321624,0x806347,0xb78657][l],Array.from({length:225},(_,j)=>{
       const t=j/224,a=t*tau*31+l*tau/3
       return [w*(2*t-1),sag(t)+8*sin(a),z+9*cos(a),8.7]
     }),l===0?0:2,6)
   }
   for(let j=-5;j<=5;j++){
     const t=.5+j*.083+R(-.027,.023)
     if(j===0||row===1&&j<0||j===2&&row===0)continue
     pendant(b,w*(2*t-1),sag(t),z-9,.278+.313*R(),Math.abs(j)===4||j===-2)
   }
 }
}

function flameScatter(tide,markers,uniforms){
 // The same 18 lamps generate their air return in the mirror as well.
 const g=new T.BufferGeometry(),p=[],uv=[],idx=[]
 for(const [x,y,z] of markers){
  const i=p.length/3
  for(const dx of [-1,1])for(const dy of [-1,1]){
    p.push(x,y,z);uv.push(dx,dy)
  }
  idx.push(i,i+2,i+3,i,i+3,i+1)
 }
 g.setIndex(idx);data(g,'position',p);data(g,'uv',uv,2)
 const mist=new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
    varying vec2 axis;
    varying float wick;
    uniform float time;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      float phase=position.x*.00414+position.z*.0079;
      float life=smoothstep(0.,114.,w.y+805.);
      float glow=.87+.081*sin(11.7*time+phase)+.052*cos(7.1*time+phase);
      wick=life*glow;
      axis=uv;
      vec4 cam=viewMatrix*w;
      cam.xy+=vec2(211.,274.)*axis*(.69+.31*wick);
      cam.z+=36.;
      gl_Position=projectionMatrix*cam;
    }`,fragmentShader:`
    varying vec2 axis;
    varying float wick;
    void main(){
     float r=length(axis),air=exp(-r*3.41);
     float core=exp(-11.37*r*r);
     vec3 col=vec3(.379,.064,.014)*air+vec3(.466,.247,.092)*core;
     gl_FragColor=vec4(col,wick*(1.-smoothstep(.67,.99,r)));
    }`
 })
 const lamp=add(tide,g,mist)
 lamp.frustumCulled=false
 lamp.name='Flame scatter'
}
export function temple(scene){
 const root=group(scene,0,-855,-6000),rng=random(24572)
 const uniforms={time:{value:0},rise:{value:1}}
 const architecture=new Carver(),arches=new Carver()
 shrine(architecture,rng);ribs(arches,rng)
 const posts=new Carver();threshold(posts)
 const tide=posts.mesh(root,uniforms,true)
 tide.name='Markers in the red tide'
 flameScatter(tide,posts.fire,uniforms)
 const hall=architecture.mesh(root,uniforms),cage=arches.mesh(root,uniforms)
 hall.name='Three eaves and the offering hall'
 cage.name='Outer ribs'
 veil(root,uniforms)
 incense(root,uniforms)
 const water=lake(root,uniforms)
 const spume=brine(root,uniforms)
 cinders(root,uniforms,rng)
 root.visible=false
 function update(t,rise=1){
  root.visible=true
  const r=sat(rise)
  uniforms.time.value=t;uniforms.rise.value=r
  spume.visible=t>=75&&t<77.756
  tide.position.y=-4484*r*r*(2.46-1.46*r)
  tide.visible=r<.92
  hall.position.y=-6660*(1-r)
  cage.position.y=-10830*Math.pow(1-r,2.4)
 }
 function dispose(){
  root.removeFromParent()
  root.traverse(o=>{
   o.geometry?.dispose()
   if(o===water)water.dispose()
   else o.material?.dispose()
  })
 }
 return {root,update,dispose}
}
