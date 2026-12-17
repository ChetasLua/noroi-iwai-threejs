// Hill figures. Local XY is the plane of the lawn; Z is height in mm.
// These are the little round-faced designs, not scaled-down hero skeletons.
import {T,vec,group,ell,wire,Quilt,shell,sin,cos,abs,tau,PI,ease,pulse} from './math.js'
import {cloth,ink,material,metal} from './surface.js'

const sides=[-1,1]
const crease=cloth('#18172c'),gold=metal('#e4ac57'),scarf=cloth('#c32a39',.8)
const jackets=['#393958','#32324e','#282c49','#34314c']
const paint=[
 // skin, hair in sun, hair in shade
 ['#ffe4d2','#f6f7ff','#8a93bc'],
 ['#ffdbc3','#ff9288','#9f3d53'],
 ['#ffe2cd','#2e3c5c','#101127'],
 ['#ffe3cc','#ba643d','#612c31']
]

// Strokes live on the round face in local mm. The apparent line pressure
// survives the pullback; eyelid, lash and its shadow always travel together.
function face(head,id){
 const pose={shut:{value:0},mouth:{value:0},joy:{value:0},blush:{value:0}}
 const skin=material(paint[id][0],`
  p*=vec2(131.,104.);
  q=vec2(abs(p.x),p.y);
  float aa=max(.32,.53*length(fwidth(p)));
  vec3 line=vec3(.144,.077,.151);
  vec3 shade=vec3(.86,.593,.615)*mix(fill,key,.43);
  col=base*mix(shade,mix(key,vec3(1.),.58),.76*smoothstep(-.11,.04,e)+.24*soft);
  float front=smoothstep(.02,.35,local.z);
  float side=sign(p.x);
  vec2 cheekCenter=vec2(71.,-38.+4.*shut);
  float cheek=bell(q,cheekCenter,vec2(27.,14.));
  float stripe=cos(.76*(p.x-.44*p.y));
  float hatch=smoothstep(.2,.72,stripe)*(1.-smoothstep(2.4,5.,aa));
  col=mix(col,vec3(1.,.414,.42),(.36+.23*hatch+.17*blush)*cheek*front);
  float fleck=bell(q,cheekCenter+vec2(4.,6.),vec2(5.,2.5));
  col+=key*.32*fleck*front;
  #if SLEEPER == 0
    float hem=-35.+16.*H(q.x/27.)+13.*smoothstep(60.,129.,q.x);
    col*=1.-front*vec3(.106,.226,.173)*smoothstep(hem-8.,hem,p.y);
  #else
    float x=C((q.x-23.)/53.);
    float arch=4.*x*(1.-x);
    float fold=shut*(1.+.22*side);
    float y=-7.-(10.-3.*fold)*arch-2.*x+3.*fold;
    float brow=15.+4.*arch-6.*x+4.*fold;
    float bold=3.8;
    #if SLEEPER == 1
      y+=2.+3.*x+1.8*side*(1.-x);
      float scar=abs(p.y-y+10.-1.7*x)-(2.2*H((x-.63)/.31));
      scar=max(scar,abs(q.x-56.)-17.);
      col=mix(col,vec3(.46,.205,.211),front*.92*(1.-smoothstep(-aa,aa,scar)));
    #elif SLEEPER == 2
      y+=6.*x-4.+4.*arch;
      brow+=9.*x-8.;
      bold=3.45;
    #else
      y-=2.5*x+1.6*arch;
      bold=4.35;
    #endif
    float lid=p.y-y;
    float lash=abs(lid)-bold*(.16+.58*arch+.49*x+.14*fold);
    lash=max(lash,abs(q.x-49.5)-26.5);
    #if SLEEPER == 3
      // Two tapering flicks, not extra pairs of eyelids.
      vec2 d=vec2(q.x-68.,p.y+12.-5.*fold);
      float tip=max(abs(d.y+.68*d.x)-2.4+.11*d.x,abs(d.x-6.)-7.);
      float fan=max(abs(d.y+7.+1.3*(d.x+6.))-2.+.12*(d.x+6.),abs(d.x+4.)-4.);
      lash=min(lash,min(tip,fan));
    #endif
    float lidWash=H((lid-3.)/10.)*H((q.x-49.)/26.);
    col*=1.-vec3(.064,.151,.109)*front*lidWash;
    float archLine=max(abs(p.y-brow)-2.08*arch,abs(q.x-47.)-23.);
    col=mix(col,line,front*.67*(1.-smoothstep(-aa,aa,archLine)));
    col=mix(col,line,front*(1.-smoothstep(-aa,aa,lash)));
    col+=.11*key*front*H((lid+6.)/2.4)*arch;
  #endif
  float nose=max(abs(p.y+29.-.1*p.x-.076*q.x*q.x)-1.45,q.x-4.8);
  col=mix(col,vec3(.68,.345,.329),front*(1.-smoothstep(-aa,aa,nose)));

  // The O closes continuously into a sleepy smile, including the tongue.
  float wide=16.+.32*mouth;
  #if SLEEPER == 2
    wide=12.;
  #elif SLEEPER == 3
    wide=16.;
  #endif
  float u=min(1.,q.x/wide);
  float curve=joy*(6.*u*u+3.4*H(u/.23)-1.9+.053*p.x);
  #if SLEEPER == 3
    curve=joy*(6.5*u*u+.11*p.x);
  #endif
  float lip=p.y+53.-curve;
  float open=mouth*sqrt(max(0.,1.-u*u));
  float dist=max(abs(lip)-open,q.x-wide);
  float rimWidth=2.9-.95*u;
  float edgeM=max(dist-rimWidth,q.x-wide-.5);
  vec3 throat=mix(vec3(.31,.078,.155),vec3(.59,.181,.239),C(.55-lip*.054));
  float tongue=lip+.14*mouth+.019*p.x*p.x+.11*p.x;
  throat=mix(throat,vec3(1.,.546,.504)+.13*H((tongue+4.)/1.8),1.-smoothstep(-aa,aa,tongue));
  vec3 lips=mix(line,throat,(1.-smoothstep(-aa,aa,dist))*smoothstep(0.,3.,mouth));
  col=mix(col,lips,front*(1.-smoothstep(-aa,aa,edgeM)));
  col*=1.-.079*front*H((lip+mouth+6.)/3.)*H(p.x/11.);
  col=mix(col+.118*shineEdge,line,.69*(1.-smoothstep(.09,.25,facing)));
 `,{pose,defs:{SLEEPER:id}})
 ell(head,skin,0,0,0,131,104,102,52)
 const ear=material(paint[id][0],`
  float cup=bell(p,vec2(0.,.04),vec2(.62,.56));
  col=base*mix(vec3(.73,.39,.42),mix(key,vec3(1.),.45),.24+.7*soft);
  col=mix(col,vec3(.61,.27,.267),.41*cup+.39*H((length(p)-.48)/.098)*smoothstep(-.22,.5,p.y));
  col*=.59+.41*smoothstep(.15,.34,facing);
 `)
 for(const s of sides){
  ell(head,ear,127*s,-21,17,20,25,18,16)
  if(id===3)ell(head,gold,129*s,-39,37,6,7,5,12)
 }
 return (breath,squeeze,surprise,smile)=>{
  pose.shut.value=squeeze+.18*breath
  pose.blush.value=.26+.42*breath+.32*squeeze
  pose.joy.value=id===0?smile:id===1?.32:id===2?.55:1+.32*squeeze
  pose.mouth.value=id===0?(9+5*breath+3.9*surprise)*(1-smile):
   id===1?5+10*breath+2*squeeze:0
 }
}

// Cut the four silhouettes by hand. Each haircut is one folded
// surface batch: the second pose bends only the free ends, not the roots.
function coiffure(head,id){
 const [,base,accent]=paint[id],bend={value:.5},tufts=new Quilt()
 const dye=material(base,`
  float across=D.x,t=D.y,seed=D.z;
  float facet=smoothstep(.24,.34,across+.21*sin(4.7*t+6.*seed));
  float lightPlane=smoothstep(-.05,.057,e);
  float upper=smoothstep(-7.,101.,local.y);
  float lit=.09+.46*lightPlane+.23*upper+.18*soft-.22*facet;
  vec3 tint=mix(base*key,base,.69);
  #ifdef PEARL
    float plane=smoothstep(.16,.22,e+.16*seed);
    lit=.11+.34*lightPlane+.15*plane+.21*upper+.14*soft-.23*facet;
    tint=base*vec3(1.031,1.013,.983);
    float vein=across+.058*sin(8.*t+1.7*seed)-.147*t;
    float weight=1.-smoothstep(.066,.163,fwidth(vein));
    float group=.7*sin(17.*vein+77.*seed)+.3*sin(31.*vein+8.*seed);
    lit+=weight*(.141*group+.035*sin(63.*vein-6.*seed))*H((t-.53)/.34);
    lit+=.072*H((vein-.23)/.116)-.064*H((vein-.49)/.089);
  #endif
  col=mix(accent*mix(key,fill,.62),tint,C(lit));
  float crest=local.y+.00276*local.x*local.x-.09*local.x;
  float notch=abs(fract(across*1.32+seed)-.5);
  float ribbon=abs(crest-104.+9.*notch-12.*seed)-3.-8.*notch;
  float glint=(1.-smoothstep(-2.,2.,ribbon))*(1.-smoothstep(.21,.76,abs(across+.23)));
  float streak=H((across+.41-.25*t)/.067)*H((t-.58)/.223);
  col+=key*(.128*glint+.085*streak)*lightPlane+.19*shineEdge;
  float slash=abs(across-.63+.42*t+.13*sin(4.*t+3.*seed));
  float aa=max(.009,.58*fwidth(slash));
  float etch=(1.-smoothstep(.037-aa,.037+aa,slash))*H((t-.54)/.211)*step(.44,seed);
  #ifdef PEARL
    // Short pen accents above the wrap, ending before the colour break.
    float inkArc=across+.33-.43*t+.16*sin(5.2*t);
    float nib=.058*H((t-.38)/.16);
    float pen=(1.-smoothstep(nib-aa,nib+aa,abs(inkArc)))*smoothstep(.0,.03,nib);
    etch=max(etch,pen*smoothstep(61.,85.,local.z)*step(.52,seed));
  #endif
  float line=1.-smoothstep(.09,.28,facing);
  col=mix(col,vec3(.111,.083,.17),.74*max(line,.84*etch));
 `,{defs:{TAGGED:1,FOLD:1,SLEEPER:id,...(id===0?{PEARL:1}:{})},pose:{shut:bend},accent})
 ell(head,cloth(accent),0,22,-12,id===3?146:140,118,98)
 let index=0
 function lock(a,b,c,r,flat=.59,flex=1){
  const A=vec(...a),B=vec(...b),C=vec(...c)
  const seed=(++index*.618034)%1
  const curve=new T.QuadraticBezierCurve3(A,B,C)
  const drift=vec(11+10*seed,(seed-.4)*10,4+3*seed).multiplyScalar(flex)
  const rings=17
  const frames=Array.from({length:rings+1},(_,j)=>{
   const w=j/rings,d=curve.getTangent(w)
   const edge=vec(d.y,-d.x,0).normalize(),high=edge.clone().cross(d)
   const taper=id===0?(1-w)**1.42*(.72+2.3*w):id===1?(1-w)*(1+1.29*w):(1-w*w)*(.64+.41*ease(0,.22,w))
   const width=r*(.006+taper)
   const center=curve.getPoint(w)
   if(id===0){
     const bend=sin(PI*w)*(.48+.56*w)*r
     center.addScaledVector(edge,bend*(.71*sin(14*seed)+.28*sin(3.81*w+42*seed)))
     edge.applyAxisAngle(d,.62*w*cos(22*seed))
     high.copy(edge).cross(d)
   }
   return {center,edge,high,width}
  })
  tufts.patch(12,rings,(u,w,i,j)=>{
   const {center,edge,high,width}=frames[j]
   const x=-sin(tau*u),front=-cos(tau*u)
   const p=center.clone().addScaledVector(edge,x*width).addScaledVector(high,width*flat*front)
   return [p.clone().addScaledVector(drift,-w*w),[x,w,seed,0],p.addScaledVector(drift,w*w)]
  })
 }
 if(id===0){
  // A few big upturned scoops like the lawn drawing, with split tips.
  for(const [x,y,bx,by,tx,ty,z,w] of [
   [-77,13,-154,-21,-195,3,9,34],[-69,34,-136,2,-224,68,12,49],
   [-48,59,-125,62,-193,154,6,54],[-36,69,-59,153,-139,181,19,47],
   [-16,62,-17,144,-86,229,3,58],[21,65,85,161,31,253,6,57],
   [44,60,97,115,144,202,9,45],[60,42,135,61,209,144,15,53],
   [75,24,176,19,198,46,9,38],[80,9,133,-19,191,-17,14,32]
  ])lock([x,y,z],[bx,by,z+29],[tx,ty,z+11],w,.69)
  for(const [x,bx,by,tx,ty,w] of [
   [-115,-143,10,-175,29,23],[-91,-126,62,-192,101,32],[-64,-64,115,-140,138,37],
   [-26,-3,106,-46,157,37],[14,0,140,78,211,43],[40,70,98,120,133,33],
   [73,97,103,162,165,35],[103,129,32,197,84,30],[117,150,-12,164,10,21]
  ]){
   const k=(x/125)**2
   lock([x,28-12*k,86-51*k],[bx,by,114-54*k],[tx,ty,75-48*k],w,.46,1.21)
  }
  // A few narrow secondaries peel away at the edge and respond
  // more strongly than the long backing locks.
  lock([84,34,49],[170,20,85],[190,63,64],8.6,.49,1.96)
  lock([-106,27,42],[-146,63,105],[-177,49,64],8.4,.49,1.93)
  lock([36,89,34],[55,163,92],[3,185,67],17,.47,1.57)
  lock([-18,78,33],[-58,136,108],[-55,206,27],12,.54,1.72)
  lock([80,31,68],[132,64,91],[132,135,89],12.4,.51,1.61)
  lock([23,102,54],[98,159,108],[67,207,65],8.6,.5,2.49)
  lock([7,62,84],[22,131,126],[-3,181,89],13,.55,1.5)
  lock([-75,74,56],[-103,124,88],[-132,128,89],13,.54,1.35)
 }else if(id===3){
  // A low chestnut bob, with staggered under-turns and a single part.
  for(const s of sides){
   for(let j=0;j<4;j++){
    lock([s*39,94,30-21*j],[s*(193-j*7),93,56-21*j],
     [s*(107+13*j),-114+j*11-s*6,35-21*j],41,.72,.56)
   }
   lock([s*58,99,34],[s*159,57,67],[s*97,-79+s*7,57],26,.59,.74)
  }
  lock([32,115,27],[-96,121,92],[-116,-32,62],42,.5,.51)
  lock([42,112,38],[-12,45,119],[-107,14,74],37,.51,.53)
  lock([35,104,55],[-6,66,118],[-66,22,96],15,.5,.73)
  lock([31,110,45],[83,53,95],[110,-10,64],40,.52,.59)
  lock([30,111,42],[51,65,113],[82,18,82],23,.51,.74)
 }else{
  // The crop has little flame tips; the raven cut reaches out sideways.
  const crop=id===1
  const points=crop?
   [[178,5,37],[180,73,32],[151,103,31],[130,141,36],[85,157,32],[61,172,35],[5,171,37]]:
   [[209,-17,36],[231,46,37],[188,83,35],[192,142,40],[132,169,43],[103,208,39],[43,229,38]]
  for(const s of sides){
   for(let j=0;j<points.length;j++){
    const [x,y,width]=points[j],z=j%2?17:-8
    const dx=s*16*cos(3.5*j),dy=s*13*sin(1.9*j)
    const swing=crop?-4:18
    lock([s*x*.34,17+.27*y,z],[s*(x*.7+swing),y*.59+6,(crop?43:58)+z],
      [s*x+dx,y+dy,z+6],width,.78)
    if(j%2)lock([s*x*.34,21+.27*y,28],[s*x*.67,y*.64,89],
      [s*(x*.86-12),y*.97+16,54],width*.69,.73,1.35)
   }
   if(crop)lock([s*85,72,25],[s*138,34,57],[s*119,-23,43],26,.54,.34)
  }
  if(!crop)lock([0,61,7],[-22,147,76],[14,208,26],38,.65,1.21)
  const fringe=crop?
   [[-81,-114,8,22],[-66,-73,29,22],[-32,-43,36,26],[-16,-22,22,17],
    [17,8,37,22],[49,30,27,26],[63,75,36,25],[79,114,2,27]]:
   [[-76,-103,-26,30],[-72,-73,2,29],[-45,-38,14,25],[-27,-12,-18,26],
    [8,25,3,32],[29,52,18,25],[66,81,-8,31],[72,120,-35,32]]
  for(const [x,tip,y,w] of fringe){
   const z=106-.0031*tip*tip
   lock([x*.47,103,26],[x,89,z+17],[tip,y,z],w,.51,.72)
  }
 }
 tufts.mesh(head,dye)
 return (lag,wind,kick)=>{bend.value=.5+.091*lag+.11*wind+.226*kick}
}

// The wrap turns up at the temples. One gathered tail peeks out from
// behind the ear; the front and its little nose notch stay uninterrupted.
function blindfold(head){
 const silk=material('#211c31',`
  float a=abs(st.x-.5)*6.283,t=st.y;
  float tuck=abs(t-.22-.23*a+.053*sin(5.*a));
  float pull=abs(t-.85+.29*a);
  float pool=smoothstep(.42,.452,t+.14*sin(3.*a)-.09*a);
  float folds=H(tuck/.045)+.72*H(pull/.047);
  float hem=smoothstep(.84,.92,abs(t*2.-1.));
  col=base*mix(vec3(.56,.52,.7)*fill,1.22*key,.77*stepLight+.23*soft);
  col+=vec3(.087,.076,.089)*pool*soft+.048*rim*H((t-.89)/.056);
  float draw=smoothstep(.26,.83,a);
  col+=vec3(.091,.075,.102)*draw*H((t-.77+.29*a)/.049);
  col*=1.-.52*hem-.68*folds*draw;
  float bias=t+.28*(st.x-.5);
  col+=key*(.044*H((bias-.41+.071*sin(st.x*7.))/.076)+.087*H((t-.157-.19*a)/.049)*draw);
  col+=.011*sin(bias*74.)*(1.-smoothstep(.02,.058,fwidth(bias)));
  col*=1.-.29*H((t-.113)/.033);
  col+=.22*shineEdge;
 `,{defs:{SLEEPER:0}})
 shell(head,silk,[[-33,132,102],[-30,136,107],[-22,139,110],[-4,140,112],
  [16,141,114],[35,138,110],[47,131,102],[49,128,97]],84,(p,a,w)=>{
  const temple=ease(.49,1.64,abs(a))
  p.y+=16*Math.exp(-((a/.206)**2))*(1-w)+3*sin(4*a+w)+temple*(21-42*w)
  p.z-=temple*10*cos(a)
  return p
 })
 const tail=new Quilt()
 for(const s of sides){
  tail.patch(6,12,(u,t)=>{
   const strip=sin(PI*t),r=(u-.5)*(29*strip+13*(1-t))
   return [vec(s*(110+64*t)+r*.5,-17-19*strip-10*t+r,-7-12*t+3*sin(PI*u))]
  })
 }
 tail.mesh(head,crease)
}

const bubble=new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`varying vec3 n;
 void main(){
  n=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`varying vec3 n;
 void main(){
  vec3 v=normalize(n);
  float rim=1.-max(0.,v.z);
  vec2 p=v.xy;
  float r=length(p);
  float aa=max(.014,.54*fwidth(r));
  float gleam=dot(p,vec2(-.69,.72));
  float glint=(1.-smoothstep(.078-aa,.078+aa,abs(r-.76)))*smoothstep(.52,.65,gleam);
  glint+=1.-smoothstep(.056-aa,.056+aa,length(p-vec2(-.78,.094)));
  glint+=.84*(1.-smoothstep(.043-aa,.043+aa,abs(r-.86)))*smoothstep(.68,.79,-gleam);
  vec3 c=mix(vec3(.35,.84,1.),vec3(.96,.77,.99),smoothstep(-.9,.47,v.y));
  c+=vec3(.29,.21,.05)*smoothstep(-.38,-.1,v.y)*(1.-smoothstep(-.1,.04,v.y));
  float edge=smoothstep(.44,.83,rim);
  glint+=.69*exp(-pow(max(0.,abs(r-.627)*12.),2.))*smoothstep(.288,.59,gleam);
  c+=vec3(.016,.056,.164)*smoothstep(.442,.651,r);
  gl_FragColor=vec4(mix(c,vec3(1.),min(1.,max(edge,glint))),min(1.,.16+.54*rim*rim+.52*edge+glint));
 }`
})

const popTime=7.75
function snore(body,head){
 const foam=group(head,-6,-32,103)
 const soap=ell(foam,bubble,0,0,1,1,1,1,40)
 const spray=group(body)
 const drops=Array.from({length:11},(_,i)=>{
  const a=i*tau/11+.16*sin(3*i),speed=103+33*cos(7*i)
  const bead=ell(spray,ink(i%3?'#f6fcff':'#89e8ff'),0,0,0,1,1,1,10)
  bead.rotation.z=-a
  return {bead,x:sin(a),y:cos(a),speed}
 })
 function inflate(t,breath){
  const strain=ease(popTime-.16,popTime,t)
  const r=24+44*breath+4*strain
  foam.rotation.set(-.14+.032*breath,-.86+.116*sin(5*t),0)
  foam.scale.set(r*(1-.07*strain),r*(.965+.086*strain),r*(1+.06*strain))
 }
 // Bake the release in body space. Drops must not get dragged back by
 // the head recoil, and a direct seek into the burst needs the same origin.
 inflate(popTime,breathing(0,popTime-.043))
 spray.position.copy(body.worldToLocal(soap.localToWorld(vec())))
 return (t,breath)=>{
  const dt=t-popTime,popped=dt>=0&&dt<2
  foam.visible=!popped
  inflate(t,breath)
  spray.visible=popped&&dt<.36
  if(!spray.visible)return
  const u=dt/.36
  for(let i=0;i<drops.length;i++){
   const {bead,x,y,speed}=drops[i]
   const radius=53+speed*u*(1.38-.38*u)
   const life=1-ease(.12,.85+.15*sin(2*i),u)
   bead.position.set(radius*x-28*u,radius*y+6*u,32+(54+24*sin(i))*u-128*u*u)
   bead.scale.set(4.7*life,(13+5*cos(i*4))*life,4.7*life)
   bead.visible=life>.004
  }
 }
}

// One feathered contact batch under the outstretched limbs. The hill's
// two large occluders per actor still compress the grass under head/trunk.
const occlusion=new T.ShaderMaterial({
 transparent:true,depthWrite:false,
 vertexShader:`varying vec2 q;
 void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 q;
 void main(){
  float r=length(q);
  float k=.41*(1.-smoothstep(.44,.94,r))+.19*(1.-smoothstep(.67,.74,r));
  gl_FragColor=vec4(.044,.113,.147,k);
 }`
})
function contact(batch,a,b,radius){
 const axis=vec(b.x-a.x,b.y-a.y,0),length=axis.length()
 axis.normalize()
 const across=vec(-axis.y,axis.x,0)
 batch.patch(1,1,(u,v)=>{
  const center=vec((a.x+b.x)*.5,(a.y+b.y)*.5,2)
  return [center.addScaledVector(axis,(u-.5)*(length+2*radius)).addScaledVector(across,(v-.5)*2*radius)]
 })
}

const jacketDye=jackets.map(color=>material(color,`
 float h=p.y,a=q.x;
 float front=smoothstep(2.,31.,local.z);
 float dart=abs(h+47.+(a-38.)*.63+.004*(a-38.)*(a-38.));
 float welt=smoothstep(29.,34.,a)*(1.-smoothstep(61.,68.,a));
 float lapel=p.x-3.-.118*max(0.,h+18.);
 float hem=abs(h+84.-.046*a);
 float fold=abs(h-14.+.51*(a-47.)+.005*(a-41.)*(a-41.));
 float armpit=smoothstep(37.,69.,a)*H(fold/3.3);
 lapel+=1.7*sin(.06*h);
 float slit=1.-smoothstep(1.1,2.8,abs(lapel));
 float seams=max(max(welt*(1.-smoothstep(1.4,3.9,dart)),armpit),slit);
 float trim=H((lapel-6.)/2.5)+.53*H((hem-4.)/2.1)+.54*welt*H((dart-4.)/1.78);
 float gathered=h+69.+.27*p.x-2.*sin(.081*p.x);
 col*=1.-.43*H(gathered/5.)*H((p.x-32.)/33.)*front;
 col+=.082*key*trim*front+.052*rim*smoothstep(.49,.57,shine);
 col+=key*.052*H((gathered-5.)/3.7)*H((p.x-28.)/44.)*front;
 col*=1.-front*(.71*seams+.39*H(hem/2.3)+.32*smoothstep(8.,29.,h));
 col*=.57+.43*smoothstep(.16,.28,facing);
 col+=.34*shineEdge;
`))

function uniform(chest,id){
 shell(chest,jacketDye[id],[[-99,0,0],[-95,81,47],[-90,83,49],[-64,76,46],
  [-24,74,52],[8,79,53],[28,83,51],[47,62,42],[52,0,0]],40)
 for(let i=0;i<2;i++)ell(chest,gold,id?17:11,-10-i*40,54-i*6,6.3,6.3,3.8,14)
 const neck=group(chest,0,35,25),red=id===1
 if(red)ell(neck,cloth('#962438'),0,0,-22,92,55,55)
 const lapel=material(red?'#db3641':jackets[id],`
  float a=st.x-.5,t=st.y;
  float front=smoothstep(-.5,.6,cos(a*6.283));
  float slit=abs(a-.021-.024*t);
  float hook=abs(t-.51+1.77*a+2.8*a*a);
  float selvedge=smoothstep(.67,.78,abs(t*2.-1.));
  col+=key*.073*H((t-.78)/.061)+.076*rim*H((hook-.12)/.055)*front+.22*shineEdge;
  col*=1.-.58*selvedge-.59*front*(1.-smoothstep(.003,.009,slit));
  col*=1.-front*.54*H(hook/.061)*smoothstep(.031,.153,abs(a));
 `)
 shell(neck,lapel,[[-29,47,36],[-25,65,50],[-14,68,54],[4,67,55],[18,68,51],[24,66,49],[26,54,44]],48,(p,a,w)=>{
  p.y+=4*sin(a*2+w)-6*cos(a)+(red?9*sin(a):0)
  return p
 })
 if(id)ell(neck,gold,red?24:31,-8,red?51:49,7,7,4,14)
}

// Each arm has its own elbow, resting wrist and mitten silhouette. A sleepy
// echo of the V in the group study just clears the bob in the back row.
import {poses,legAngles} from './bed.js'

const sleeves=jackets.map(color=>material(color,`
 float t=st.y,x=st.x*6.283;
 float tuck=t-.476-.115*sin(x-.43);
 float pinch=abs(tuck-.12*sin(x));
 float fold=H((tuck+.031)/.023)+.39*H(pinch/.032);
 float cuff=smoothstep(.756,.784,t);
 float roll=H((t-.778)/.017)+H((t-.948)/.019);
 col+=key*(.051*H((tuck-.009)/.033)+.069*H((t-.824)/.023)+.057*cuff*soft);
 col*=1.-.46*fold-.59*roll-.51*smoothstep(.959,.992,t);
 col*=.56+.44*smoothstep(.16,.35,facing);
 col+=.24*shineEdge;
`))

function mitten(parent,id,s,kind){
 const palm=group(parent),pads=new Quilt(),peace=kind==='peace',curl=kind==='curl'
 palm.scale.x=s
 // Compress the three knuckles into one scalloped outer contour.
 function pad(x,y,z,a,b,c,angle=0){
  pads.patch(14,10,(u,t)=>{
   const lat=PI*(t-.5),dx=a*cos(lat)*sin(tau*u),dy=b*sin(lat)
   return [vec(x+dx*cos(angle)-dy*sin(angle),y+dx*sin(angle)+dy*cos(angle),z+c*cos(lat)*cos(tau*u))]
  })
 }
 pad(0,-12,0,21,22,16)
 pad(0,1,0,17,13,14)
 if(peace){
  pad(9,-38,1,8.3,29,8,.28)
  pad(-9,-39,1,8.3,27,8,-.33)
  pad(-13,-23,11,8,13,8,-.5)
  pad(9,-17,13,9,18,8,-.87)
 }else{
  const len=curl?10:kind==='fold'?14:17
  for(let j=-1;j<=1;j++){
   pad(j*12,-25+3*abs(j),curl?7:2,8.6,len-abs(j),10.5,j*(curl?.03:.119))
  }
  pad(curl?14:19,-16,curl?12:7,9.8,16.2,10,curl?-.85:.71)
 }
 pads.mesh(palm,material(paint[id][0],`
  float pinch=smoothstep(11.,21.,q.x)*H((p.y+17.)/8.);
  col=base*mix(vec3(.73,.443,.457),mix(key,vec3(1.),.51),.19*soft+.78*stepLight);
  col*=1.-.42*smoothstep(-5.,4.,p.y)-.08*pinch;
  col+=vec3(.153,.063,.047)*smoothstep(18.,24.,-p.y)*powc(1.-facing,1.2);
  col=mix(col,vec3(.39,.17,.204),.56*(1.-smoothstep(.1,.31,facing)));
 `))
 return palm
}

function arm(body,id,s,shadow){
 const [joint,tip,kind]=poses[id][s<0?0:1]
 const shoulder=vec(58*s,-134,43),elbow=vec(...joint),wrist=vec(...tip)
 const curve=new T.CatmullRomCurve3([shoulder,elbow,wrist])
 const clothSkin=new Quilt(),rings=28
 const frames=Array.from({length:rings+1},(_,j)=>{
  const t=j/rings,along=curve.getTangentAt(t)
  const side=vec(-along.y,along.x,0).normalize()
  const back=along.negate(),up=side.clone().cross(back)
  return {center:curve.getPointAt(t).sub(wrist),side,back,up}
 })
 clothSkin.patch(24,rings,(u,t,i,j)=>{
  const {center,side,up}=frames[j],a=tau*u
  const tipFold=pulse(t,.84,.089)
  const radius=32-6*t+3*tipFold+2.88*cos(18*t+.63*sin(a))*sin(PI*t)
   -5*ease(.95,1,t)-2.7*pulse(t,.741,.03)
  return [center.clone().addScaledVector(side,sin(a)*radius).addScaledVector(up,cos(a)*radius*.922)]
 })
 const sleeve=clothSkin.mesh(body,sleeves[id])
 sleeve.position.copy(wrist)
 const {side,back,up}=frames[rings]
 const cuff=group(body,...tip)
 cuff.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,back,up))
 ell(cuff,crease,0,.7,0,23,2.1,21,16)
 if(id)ell(cuff,gold,s*7,16,25.5,4.6,4.7,2.1,10)
 const hand=mitten(cuff,id,s,kind)
 hand.scale.multiplyScalar(1.082)
 contact(shadow,shoulder,elbow,43)
 if(wrist.z<50)contact(shadow,elbow,wrist.clone().addScaledVector(back,-25),42)
 // This scale is about the cuff, never the shoulder: the resting palm
 // remains seated while the chest and upper arm rise under the cloth.
 return (breath,flick)=>{
  sleeve.scale.z=1+(wrist.z<50?.086:-.038)*breath
  const lift=kind==='fold'?.28:kind==='peace'?.32:.08
  hand.rotation.set(.222-lift*breath-.41*flick,.136*s,s*(.076*breath+.22*flick))
 }
}

const soles=[false,true].map(red=>material(red?'#efaa78':'#59516a',`
 vec2 uv=local.xz;
 float tread=abs(uv.y+.32*(uv.x*uv.x)-.27);
 float heel=abs(uv.y+.48);
 float border=length(uv);
 float groove=1.-smoothstep(.042,.093,min(tread,heel));
 float wall=smoothstep(.815,.892,border);
 col=base*mix(.75*fill,key,.18+.66*soft);
 col*=1.-.63*max(wall,groove);
 col+=.104*key*H((border-.754)/.039);
`))

function lower(body,id,shadow){
 const pants=cloth(id===3?'#211e32':'#292942')
 const angles=legAngles
 for(const s of sides){
  const angle=angles[id][s<0?0:1]
  const leg=group(body,s*38,-218,37)
  leg.rotation.z=angle
  shell(leg,pants,[[-144,23,22],[-137,34,30],[-122,34,30],[-118,31,29],
   [-99,32,32],[-85,36,34],[-72,31,31],[-63,35,33],[-17,39,37],[16,35,31],[22,0,0]],24)
  wire(leg,crease,1.9,[[-24,-116,21],[0,-120,29],[24,-116,20]])
  const shoe=group(leg,0,-141,1)
  shoe.rotation.set(-.85,s*.121,-s*.084)
  const red=id===1
  ell(shoe,red?scarf:cloth('#211c2d'),0,0,0,35,27,48)
  ell(shoe,soles[+red],0,-19,0,30,11,41)
  const heel=leg.localToWorld(vec(0,-143,0))
  contact(shadow,leg.position,body.worldToLocal(heel),55)
  contact(shadow,heel,heel.clone().add(vec(4,2,0)),61)
 }
 if(id===3)shell(body,jacketDye[id],[[-274,102,47],[-270,107,49],[-224,82,46],[-217,61,42]],56,
  (p,a)=>{p.z+=52+3*cos(17*a);return p})
}

// Peaks and periods in seconds. A short intake, a softer release and a
// pause at the bottom. Delays are evaluated in score time, never integrated.
const rhythm=[
 {peak:7.685,period:1.84,skew:.24,roll:.026,tilt:-.067,depth:.178}, // Gojo
 {peak:113.35,period:1.68,skew:.28,roll:-.078,tilt:.062,depth:.22}, // Yuji
 {peak:114.23,period:2.71,skew:.11,roll:.09,tilt:.128,depth:.137},  // Megumi
 {peak:112.87,period:2.24,skew:.18,roll:-.06,tilt:-.105,depth:.152} // Nobara
]
function breathing(id,t){
 const {peak,period,skew}=rhythm[id]
 const a=tau*(t-peak)/period
 const phase=a-skew*(1-cos(a))
 const air=.5+.5*cos(phase)
 return air*(.67+.33*air)
}
function recoil(dt){
 if(dt<=0||dt>=.65)return 0
 const settle=-.31*pulse(dt,.226,.069)+.09*pulse(dt,.365,.091)
 return ease(0,.079,dt)*(1-ease(.081,.179,dt)+settle*ease(.65,.53,dt))
}
function poseHead(head,id,t){
 const lift=breathing(id,t-.091),kick=id===0?recoil(t-popTime):0
 const {peak,roll,tilt}=rhythm[id]
 let turn=sin((t-peak)*2.16+id),nuzzle=0
 // In the meadow the sleepers drift instead of metronoming, and each one
 // settles its head after its own dream squeeze (overlap, not unison).
 if(t>100){
  turn=.55*sin((t-peak)*(.83+.11*id)+id)+.25*sin((t-peak)*1.37+2.3*id)
  nuzzle=[0,.11*ease(114.42,115.2,t),.07*ease(115.8,116.3,t),-.09*ease(113.75,114.5,t)][id]
 }
 head.position.z=111+3*lift+3*kick
 head.rotation.set(.181+.057*lift+.104*kick,tilt+.044*turn+nuzzle,.055*turn+roll+.131*kick+.6*nuzzle)
}

function figure(root,id){
 const body=group(root),head=group(body),chest=group(body,0,-146,53)
 const shadow=new Quilt()
 const flick=coiffure(head,id),express=face(head,id)
 poseHead(head,id,popTime)
 if(!id)blindfold(head)
 const soap=id===0?snore(body,head):null
 uniform(chest,id)
 const left=arm(body,id,-1,shadow),right=arm(body,id,1,shadow)
 lower(body,id,shadow)
 shadow.mesh(body,occlusion)
 return {body,tick(t){
  const air=breathing(id,t),lag=breathing(id,t-.125)
  const dt=t-popTime,kick=id===0?recoil(dt):0
  // Small dream squeezes as the butterfly crosses the returning cast.
  const squeeze=id===1?pulse(t,114.35,.112)+.48*pulse(t,114.57,.093):
   id===2?pulse(t,115.73,.15):id===3?.81*pulse(t,113.68,.192):0
  const smile=id===0?ease(.102,.176,dt)*ease(2,1.78,dt):0
  const depth=rhythm[id].depth*air+.064*kick
  chest.scale.set(1+.31*depth,1+.18*depth,1+depth)
  chest.position.set(0,-146+depth*12,53*(1+depth))
  poseHead(head,id,t)
  express(lag,squeeze,kick,smile)
  soap?.(t,breathing(id,t-.043))
  left(lag,id===0?recoil(dt-.048):.38*squeeze)
  right(air,id===0?.74*recoil(dt-.075):.21*squeeze)
  const wind=sin(-2.5*t+id)+.41*sin(3.6*t-id)
  flick(breathing(id,t-.19),wind,id===0?recoil(dt-.068)-kick:.33*squeeze)
 }}
}

// The blocking and two hill contact anchors per sleeper are shared cues.
function mark(x,y,angle,size){
 const contacts=[[0,23,192],[0,-196,144]].map(([a,b,r])=>
  [x+size*(a*cos(angle)-b*sin(angle)),-y-size*(a*sin(angle)+b*cos(angle)),r*size])
 return {x,y,angle,size,contacts}
}
const single=mark(105,52,-.624,.99)
const gathering=[mark(-513,65,-.41,1.38),mark(-19,-89,-.36,1.35),
 mark(515,75,.46,1.3),mark(162,384,-.12,1.29)]
export function chibi(scene){
 const root=group(scene,0,-855,0),contacts=[]
 root.rotation.x=-PI/2
 root.visible=false
 const cast=[0,1,2,3].map(i=>figure(root,i))
 function update(t,crowd=false){
  root.visible=true
  contacts.length=0
  for(let i=0;i<cast.length;i++){
   const {body,tick}=cast[i]
   body.visible=!i||crowd
   if(!body.visible)continue
   const m=crowd?gathering[i]:single
   body.position.set(m.x,m.y,0)
   body.rotation.z=m.angle
   body.scale.setScalar(m.size)
   contacts.push(m.contacts[0],m.contacts[1])
   tick(t)
  }
 }
 return {root,update,contacts}
}
