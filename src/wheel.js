import {temper} from './lastWheel.js'
import {motion,fingerLength} from './talons.js'
// Eightfold: the supplied winged giant, in skull-centred coordinates.
import {T,vec,group,add,ell,shell,wire,orient,Quilt,random,sat,ease,pulse,cos,sin,tau,PI,mix,profile} from './math.js'
import {giantFoot} from './giantFoot.js'
import {giantArm} from './giantArm.js'
import {metal,ink,material,cloth} from './surface.js'

const down=vec(0,-1,0)
const beadCount=23
const mirrored=(parent,sign)=>{
 const side=group(parent)
 side.scale.x=sign
 return side
}
function ring(parent,m,r,width,y=0,z=0,count=64){
 return add(parent,new T.TorusGeometry(r,width,8,count),m,0,y,z)
}

// Monotone interpolation keeps the surface tangent continuous at a section
// without overshoot near a joint.
function loft(parent,mat,rows,angles=40,rings=34,warp=p=>p){
 const curves=rows[0].slice(1).map((_,i)=>profile(rows.map(r=>[r[0],r[i+1]])))
 const q=new Quilt()
 q.patch(angles,rings,(u,w)=>{
  const a=(u-.5)*tau,y=mix(rows[0][0],rows.at(-1)[0],w)
  const [rx,rz,x=0,z=0]=curves.map(f=>f(y))
  return [warp(vec(rx*sin(a)+x,y,rz*cos(a)+z),a,w)]
 })
 return q.mesh(parent,mat)
}
// Batch elliptical sweeps for the feathers and fine tapered markings.
function sections(rows,N){
 const path=new T.CatmullRomCurve3(rows.map(a=>vec(a[0],a[1],a[2])))
 const normal=vec(),binormal=vec(),Z=vec(0,0,1)
 const radius=profile(rows.map((p,i)=>[i,p[3]])),depth=profile(rows.map((p,i)=>[i,p[4]??p[3]]))
 return Array.from({length:N+1},(_,i)=>{
  const u=i/N,t=path.getTangent(u),f=u*(rows.length-1),r=radius(f),d=depth(f)
  normal.crossVectors(Z,t).normalize();binormal.crossVectors(t,normal)
  return [path.getPoint(u),normal.clone().multiplyScalar(r),binormal.clone().multiplyScalar(d)]
 })
}
function sweep(q,rows,N=22,M=12,shape=null){
 const frames=sections(rows,N)
 q.patch(N,M,(u,w,i)=>{
  const [p,n,b]=frames[i]
  const relief=shape?shape(u,w):1
  return [p.clone().addScaledVector(n,relief*cos(w*tau)).addScaledVector(b,relief*sin(w*tau))]
 })
}
// One bite curve shared by the sockets, both rolls of the lip and the
// cheek attachments. Off-centre lift on the left; a deep chin at centre.
// The mandible's pivot is (0,-155,45) in skull space.
function socket(t,lower,y=0,d=0){
 const a=sin(t),h=-209+67*a*a+9*a**4-7.7*a+1.8*sin(5*t)
 const root=lower?h+155-57+20*a*a:h+66-19*a*a
 return vec(((lower?155:166)+d)*a,root+y,(lower?94:153)+((lower?111:117)+d)*cos(t))
}
function dentistry(parent,m,lower){
 const teeth=new Quilt(),gum=new Quilt(),lip=new Quilt(),dir=lower?1:-1
 // The lower canines fall OUTSIDE the upper pair. The worn cutting faces
 // and the (much longer) hooked cusps are different sections of the loft.
 const edges=lower?[0,.212,.433,.669,.891,1.125,1.355,1.568]:[0,.268,.481,.742,.932,1.175,1.377,1.568]
 const breadth=profile([[0,.47],[.19,.86],[.42,.99],[.76,.95],[.91,.89],[.975,.8],[1,.63]])
 const depth=profile([[0,.35],[.21,.98],[.54,1],[.81,.82],[.949,.47],[1,.012]])
 const fangWidth=profile([[0,.52],[.23,.98],[.47,.94],[.71,.64],[.9,.29],[1,.039]])
 for(const s of [-1,1])for(let i=0;i<edges.length-1;i++){
   const canine=i===(lower?3:2),incisor=i<(lower?3:2)
   const centre=.5*(edges[i]+edges[i+1]),span=.5*(edges[i+1]-edges[i])
   const seed=sin(3.68*i+2.09*s+(lower?1.38:0))
   const lean=canine?-.31:.11*seed,tilt=3.9*cos(5.13*i+1.94*s)
   const reach=canine?(lower?21:33)+3.2*seed:incisor?(i===0?1:-1)+2.42*seed:-3+2.8*seed
   teeth.patch(i<4?20:12,i<4?14:9,(u,v)=>{
     const angle=(u-.5)*tau,f=1-(1-v)**1.52
     const across=sin(angle),out=cos(angle)
     const x=Math.sign(across)*Math.abs(across)**(canine?.85:.68)
     const z=Math.sign(out)*Math.abs(out)**(canine?.98:.51)
     const width=(canine?fangWidth(f):breadth(f))*(.997-.039*seed)
     const t=s*(centre+span*(x*width+lean*(f*f-.29)))
     const chip=(i===1||i===4||(!lower&&!i&&s===1)?5.4:1.1)*pulse(x,.5*seed,.214)
     const cut=incisor?3.7*x*x+chip:canine?5*x*x:5.6*pulse(x,.12*seed,.34)+3*x*x
     const len=(lower?57:66)-(lower?20:19)*sin(t)**2+reach-1.8
     const y=dir*((len+6)*f-6+(tilt*x-cut)*f**4)
     const rake=canine?13*sin(f*2.52)+1:5*f+1.45*seed
     const relief=(canine?5*bell(x-.08,.37):1.7*bell(x,.67))*Math.max(0,z)
     const d=rake+depth(f)*(z*(incisor?13.5:16.5)+relief)
     return [socket(t,lower,y,d),[x,f,z,dir*(i+1)]]
   })
 }
 gum.patch(62,8,(u,v)=>{
  const t=(u-.5)*3.22,a=tau*v
  return [socket(t,lower,dir*(11*sin(a)+2.3*cos(25*t)-1),14*cos(a)-2)]
 })
 // Turn the lip into the socket, with a peaked bow above the incisors.
 const roll=profile([[0,-4],[.16,15],[.32,22],[.51,23],[.73,12],[1,-75]])
 const pad=profile([[0,-13],[.12,-10],[.28,-3],[.49,9],[.74,27],[1,43]])
 lip.patch(74,16,(u,v)=>{
   const t=(u-.5)*3.41,a=Math.abs(t)
   const pull=(lower?1.55:1.1)*sin(5*t)+3.7*pulse(a,.72,.22)
   const bow=lower?0:4.1*pulse(a,.24,.14)-1.6*pulse(a,0,.12)
   const y=-dir*(pad(v)+pull+bow+5*ease(.72,1.36,a))
   const d=roll(v)+3*sin(PI*v)*cos(t*7)-15*ease(.44,.98,a)
   return [socket(t,lower,y,d)]
 })
 gum.mesh(parent,m.gum);teeth.mesh(parent,m.tooth);lip.mesh(parent,m.lip)
}
function gullet(skull,jaw,m){
 const mouth=new Quilt(),webs=new Quilt(),aperture={value:0}
 // Endpoints share the jaw's bind transform. Only the free span folds.
 const hinge=vec(1,0,0)
 const section=(upper,lower,v,a)=>upper.clone().lerp(lower.clone().applyAxisAngle(hinge,a).add(jaw.position),v)
 mouth.patch(54,24,(u,v)=>{
   const t=(u-.5)*3.58,s=sin(t),c=cos(t)
   const upper=socket(t,false,7,-16),lower=socket(t,true,-7,-13)
   const at=a=>{
     const p=section(upper,lower,v,a)
     p.x+=9*s**3*sin(PI*v)
     p.z-=c*c*(38+13*cos(PI*v))*sin(PI*v)
     return p
   }
   return [at(0),null,at(.62)]
 })
 // The corner pinches up against the cheek bone in the clench. At the
 // roar the ridge lengthens into two taut tendons, with a recessed seam.
 for(const sign of [-1,1])webs.patch(29,26,(u,v)=>{
   const t=sign*(.56+1.44*u),bulge=sin(PI*v),back=ease(.54,1,u)
   const upper=socket(t,false,25+19*u,20-48*back)
   const lower=socket(t,true,-32+18*u,20-37*back)
   const at=a=>{
     const p=section(upper,lower,v,a)
     const pinch=bulge*(1-back),tension=a/.62
     const slant=u+.17*v+.06*tension*v
     const ridge=15*pulse(slant,.278,.055)-8*pulse(slant,.183,.036)
     p.x+=sign*(pinch*(54-13*tension-22*u)+sin(PI*u)*19+ridge)
     p.y+=pinch*(35-19*tension-24*v-5*sign)
     p.z+=pinch*(18-27*tension+ridge)+sin(PI*u)*11-37*back
     return p
   }
   return [at(0),null,at(.62)]
 })
 const cheek=m.stone('#a1aabc',`
   float tendon=st.x+(.17+.06*shut)*st.y;
   float tension=H((tendon-.278)/.061);
   float groove=H((tendon-.183)/.032)+.47*H((tendon-.354)/.017);
   float pit=H((st.y-.44)/.39);
   float pinch=(.14+.69*smoothstep(.016,.24,st.x))*(1.-.64*pit*groove);
   col*=pinch*(1.-.28*pit+.16*tension);
   float pinchLine=H((tendon-.176)/.012)*H((st.y-.43)/.29);
   float scratch=H((tendon-.269+.24*(st.y-.33))/.009)*H((st.y-.5)/.17);
   float scarp=H((st.x-.106-.44*(st.y-.39)*(st.y-.39))/.074)*pit;
   col*=1.-.82*pinchLine-.58*scratch-.28*scarp;
   col+=.105*key*tension*(.55+.45*shut)*pit;
   col=mix(col,vec3(.024,.014,.045),.88*(1.-smoothstep(.006,.047,st.x)));
   // The turned-away face of each web is the dark inner cheek, not stone.
   if(gl_FrontFacing==(local.x>0.))col=vec3(.074,.016,.045)*(.42+.5*tension);
 `,{defs:{FOLD:1},pose:{shut:aperture}})
 webs.mesh(skull,cheek)
 const inside=material('#42162c',`
  float h=st.y,x=abs(st.x-.5);
  float mound=h-.826+.154*H(x/.211);
  float tongue=smoothstep(-.076,.02,mound)*H(x/.224);
  float gloss=H((mound+.029)/.017)*H((x-.102)/.052);
  float pillars=H((x-.288+.09*h)/.053)*H((h-.41)/.27);
  col=vec3(.027,.009,.031)+base*(.29*pillars+1.07*tongue)*(1.-.56*H(x/.021));
  col+=key*(.138*gloss+.049*pillars)*shut;
  col*=.36+.64*H((h-.55)/.31);
 `,{defs:{FOLD:1},pose:{shut:aperture}})
 mouth.mesh(skull,inside)
 return a=>{aperture.value=sat(a/.62)}
}
function palette(){
 // The crown lights only this actor. Bind its centre and radius once per
 // pose; an edge can turn into its white pool even behind the scene key.
 const pool={haloOrigin:{value:vec()},haloRadius:{value:1}}
 const shadows=Array.from({length:beadCount},()=>vec())
 const porcelain=`
   vec2 uv=local.xy+local.z*vec2(.61,.14);
   float grain=noise(uv*.043)-.5;
   float patina=noise(uv*.009)+.34*grain;
   float detail=1.-smoothstep(3.,12.,length(fwidth(uv)));
   float stria=.342*uv.x+.185*uv.y+1.18*grain;
   float inklet=smoothstep(.72,.98,sin(stria))*(1.-smoothstep(.92,3.,fwidth(stria)));
   float hatch=inklet*smoothstep(.71,.94,patina)*detail*smoothstep(-.07,.19,grain);
   float ember=smoothstep(.12,.43,key.r-key.b);
   float night=(1.-ember)*(1.-smoothstep(.32,.59,fill.g));
   vec3 source=haloOrigin-world;
   float dist=max(1.,length(source));
   float halo=1.-smoothstep(.56,1.29,dist/max(1.,haloRadius));
   float turn=dot(n,source/dist);
   float edgeLight=halo*(.14*smoothstep(.01,.48,turn)+.54*smoothstep(.41,.52,turn)+.42*powc(turn,6.));
   vec3 pearl=mix(vec3(.81,.918,1.),vec3(1.,.75,.43),ember);
   // A broken cel terminator, broad cool bounce, then deep ink in silhouette.
   float facingKey=e+.118*(patina-.5);
   float value=.21*smoothstep(-.48,.54,e)+.54*smoothstep(.055,.137,facingKey)
     +.25*smoothstep(.48,.56,facingKey);
   vec3 shade=fill*vec3(.36,.369,.531);
   vec3 light=key*(.862+.092*soft);
   col=base*mix(shade,light,value)*(.904-.342*night-.073*ember);
   col+=night*vec3(.039,.059,.093)*(.48+.52*n.y)*(.33+.67*halo);
   col*=.942+.081*smoothstep(.56,.61,patina)+.064*grain-.33*hatch;
   col+=shineEdge*.47+key*(.041*smoothstep(.74,.819,spec)+.086*powc(spec,53.));
   col+=rim*(.084+.111*ember)*powc(1.-facing,1.97)*smoothstep(-.47,.28,e);
   col+=pearl*edgeLight*(.41+.572*night+.23*ember);
   col+=detail*pearl*night*powc(1.-facing,2.16)*(.038+.179*patina);
   col*=.14+.86*smoothstep(.042,.235,facing+.046*grain);
 `
 function stone(color,body='',opts={}){
   const shader=material(color,porcelain+body,{...opts,pose:{...pool,...opts.pose}})
   shader.fragmentShader='uniform vec3 haloOrigin; uniform float haloRadius;\n'+shader.fragmentShader
   return shader
 }
 const tissue=stone('#c6cbd7',`
    vec2 a=vec2(abs(local.x),local.y);
    float front=smoothstep(-13.,97.,local.z);
    float cleft=H(a.x/26.)*smoothstep(-1390.,-918.,a.y);
    float crease=H((a.y+852.-.174*(a.x-310.))/28.)*H((a.x-295.)/293.);
    float ribs=smoothstep(.70,1.,cos((a.y-.66*a.x)*.059))*H((a.y+1037.)/240.)*H((a.x-387.)/83.);
    float absFold=(.72+.28*cos(2.*a.x*.014))*H((a.y+1114.)/328.)*H((a.x-144.)/186.);
    float cuts=smoothstep(.57,.986,cos((a.y+1046.-.081*a.x)*.033))*absFold;
    float valley=H((a.y+500.-.174*a.x)/55.)*H((a.x-258.)/283.);
    float canopy=smoothstep(-640.,-348.,a.y-.123*a.x+44.*grain);
    float collar=H((a.y+470.-.16*a.x)/14.)*H((a.x-263.)/201.);
    float tendon=H((a.y+478.-.26*a.x-.0003*(a.x-315.)*(a.x-315.))/8.)*H((a.x-219.)/133.);
    float underarm=H((a.x-583.-.17*(a.y+734.))/46.)*H((a.y+710.)/143.);
    float shadeBody=.47*cleft+.57*crease+.38*ribs+.41*cuts+.37*valley+.54*tendon+.48*underarm;
    col*=1.-front*min(.75,shadeBody);
    col+=.086*key*collar*front;
    col*=1.-.55*canopy-.39*night*smoothstep(420.,982.,-a.y);
    // Closest bead, in rib space. Keep contact attached as the cord swings
    // and fade the penumbra as each sphere leaves the breathing chest.
    if(front>.5&&a.x<735.&&a.y> -1090.&&a.y< -291.){
      float nearBall=8.;
      for(int i=0;i<${beadCount};i++){
        vec3 delta=local-beadPos[i]+vec3(0.,13.,0.);
        nearBall=min(nearBall,dot(delta,delta)*(i==${(beadCount-1)/2}?.000127:.000284));
      }
      col*=1.-.67*(1.-smoothstep(.15,2.82,nearBall));
    }
 `,{pose:{beadPos:{value:shadows}}})
 tissue.fragmentShader=`uniform vec3 beadPos[${beadCount}];\n`+tissue.fragmentShader
 return {
  pool,stone,tissue,shadows,
  bone:stone('#d6d8de'),
  ash:stone('#8b95ac'),
  neck:stone('#adb5c4',`
    float throat=H(local.x/235.)*smoothstep(-511.,-234.,local.y);
    float shelf=H((local.y+478.-.172*abs(local.x))/26.);
    float tension=H((q.x-169.-.55*(p.y+262.))/7.)*H((p.y+332.)/83.);
    float inlay=H((p.y+458.-.19*q.x)/5.)*H((q.x-185.)/104.);
    col*=1.-.56*throat-.29*shelf-.45*tension-.42*inlay;
  `),
  skull:stone('#cfd6df',`
    float brow=smoothstep(0.,94.,local.z);
    float crease=q.x-23.-.0029*(p.y+71.)*(p.y+71.);
    float hollow=H((q.y+55.-.13*q.x)/65.)*smoothstep(24.,79.,q.x);
    float stripe=H(crease/5.)*H((q.y-22.)/99.);
    float etch=H((crease-11.)/2.7)*H((q.y-16.)/41.);
    float ridge=H((crease+11.)/6.)*H((q.y-62.)/106.);
    float fold=smoothstep(.1,.8,hollow);
    float wrinkle=q.x-39.-.235*p.y-2.1*grain;
    float scowl=H(wrinkle/3.6)*H((q.y-42.)/51.);
    float pinch=H((wrinkle-10.-.089*p.y)/2.2)*H((q.y-21.)/33.);
    float temple=H((q.x-113.+.005*(q.y-109.)*(q.y-109.))/3.8)*H((q.y-127.)/57.);
    float brush=H((q.x-63.-.345*p.y)/17.)*H((q.y-33.)/31.);
    float hatchBrow=smoothstep(.48,.96,cos(.64*q.x-.31*p.y+grain))*brush*detail;
    col*=1.-brow*min(.88,.51*stripe+.61*etch+.65*fold+.22*H((q.y+88.)/67.)+.51*scowl+.74*pinch+.61*temple+.56*hatchBrow);
    float rake=q.x-22.-.27*q.y-.0032*(q.y-38.)*(q.y-38.);
    float vein=H((rake+.16*p.x+3.*grain)/2.7)*H((p.y-130.)/76.);
    float stitch=H((q.x-13.-.32*(q.y+74.))/2.5)*H((p.y+45.)/27.);
    col*=1.-brow*(.79*vein+.58*stitch);
    col+=brow*(.081*key*ridge+.43*pearl*halo*H((q.x-34.)/117.)*smoothstep(158.,228.,q.y));
  `),
  chin:stone('#c7cddd',`
    float below=H((q.y+137.-.0017*q.x*q.x)/17.);
    float splitChin=H(q.x/13.)*H((q.y+169.)/31.);
    float notch=H((q.x-47.+.39*(q.y+174.))/6.)*H((q.y+172.)/25.);
    col*=1.-.51*below-.38*splitChin-.31*notch;
  `),
  lip:stone('#9098ac',`
    float crease=H((st.y-.205)/.056)+.43*H((st.y-.685)/.038);
    float gather=smoothstep(.17,.33,abs(st.x-.5));
    col*=smoothstep(.08,.43,st.y)*(.94-.69*crease-.29*gather);
    col+=key*.067*H((st.y-.357)/.053)*H((st.x-.5)/.32);
  `),
  quill:flex=>stone('#d6dbe2',`
    float x=D.x,t=D.y,salt=D.z;
    float vane=step(1.5,D.w),primary=step(2.5,D.w);
    float arch=1.-step(.5,D.w);
    float ridge=x-.087+.13*sin(4.*t+4.*salt);
    float blade=H((ridge-.04)/.082);
    float lip=smoothstep(-.11,.07,ridge);
    float throat=mix(.77,.41,vane)+mix(.23,.59,vane)*smoothstep(.04,.65,t);
    float barbs=67.*t+6.2*salt-7.6*abs(ridge)+1.9*grain;
    float cut=smoothstep(.65,.98,sin(barbs))*(1.-smoothstep(.8,3.,fwidth(barbs)));
    float stroke=smoothstep(.25,.89,abs(x))*(.26+.72*vane)*smoothstep(.35,.68,t);
    float nick=H((t-.711-.09*salt+.39*(1.-x))/.014)*smoothstep(.21,.84,x);
    float spine=H((ridge-.28+.13*sin(4.*t+salt)+.047*grain)/.035)*H((t-.77)/.193);
    float rake=H((ridge+.48-.48*(t-.4)-.065*grain)/.028)*H((t-.63)/.29);
    float ink=H((ridge+.088)/.041)*smoothstep(.22,.51,t)*(1.-smoothstep(.69,.96,t));
    float etch=H((ridge+.55-.16*sin(13.*t+salt))/.031)*H((t-.37)/.19);
    float nib=H((ridge-.47-.17*cos(9.*t+salt))/.025)*H((t-.63)/.18);
    float lowerShade=(1.-lip)*(.31-.09*primary+.11*arch);
    float shoulder=smoothstep(.36,.71,x)*smoothstep(.08,.37,t);
    float tip=smoothstep(.64,.94,t);
    float moonEdge=smoothstep(.63,.93,x+.07*grain);
    float crownSide=smoothstep(77.,324.,p.y)*primary;
    float lightRake=halo*(.21*shoulder+.52*moonEdge)*(.21+.79*vane);
    lightRake+=crownSide*(.23*shoulder+.47*moonEdge)*smoothstep(.12,.86,turn);
    float outline=smoothstep(.86,.971,abs(x)+.031*grain);
    col*=throat*(1.-lowerShade)*(1.-.21*stroke);
    col+=key*blade*(.039+.061*vane)*smoothstep(.023,.33,t)*(1.-.59*tip);
    col+=pearl*(.047*lip+lightRake+.142*tip*primary)*(.73+.27*soft);
    col+=pearl*.12*H((x-.61+.08*grain)/.089)*crownSide*halo;
    col*=1.-min(.84,.63*ink+.73*etch+.69*nib+.82*nick+.55*spine+.58*rake+.34*cut*stroke);
    col*=1.-.73*outline;
    col*=.17+.83*smoothstep(.027,.129,facing);
  `,{defs:{TAGGED:1,FOLD:1},pose:{shut:flex}}),
  tooth:material('#f6e7cf',`
    float x=D.x,y=D.y,back=1.-smoothstep(-.05,.79,D.z);
    float low=step(.5,D.w),index=abs(D.w)-1.;
    float heat=smoothstep(.08,.44,key.r-key.b);
    float hood=(1.-heat)*(1.-smoothstep(.32,.59,fill.g));
    float wear=noise(vec2(local.x*.39,local.y*.046))-.5;
    float wall=smoothstep(.7,.92,abs(x)+.043*wear);
    float socketShade=smoothstep(.15+.077*x*x,.62+.133*x*x,y+.036*wear);
    float glimmer=H((y-.879+.12*x+.049*sin(2.*D.w))/.032)*H((x+.07)/.71);
    float hairline=H((x-.19-.46*y-.054*wear)/.048)*H((y-.49)/.23)*step(.7,sin(4.26*D.w));
    float sunward=smoothstep(-.36,.59,e);
    vec3 enamel=base*mix(vec3(.39,.387,.617)*fill,key,.27+.69*sunward);
    enamel=mix(enamel,vec3(.61,.72,.8)*key,.28*smoothstep(.8,.98,y));
    float value=(.29+.69*socketShade)*(.98-.12*low-.35*hood);
    value*=1.-.65*smoothstep(1.17,5.8,index)-.24*back;
    col=enamel*value*(1.-.42*wall-.124*x*x+.057*wear-.41*hairline);
    col+=key*(.17*glimmer+.195*powc(spec,47.))*socketShade*(1.-back);
    col+=.072*key*H((y-.74)/.24)*smoothstep(.09,.62,D.z)*(1.-hood*.51);
    col*=.24+.76*smoothstep(.09,.34,facing);
  `,{defs:{TAGGED:1}}),
  gum:material('#462136','col=base*(.24+.51*direct)+key*.065*shine;'),
  line:ink('#101021'),gold:metal('#edba65'),
  obsidian:metal('#372740'),silk:cloth('#bfc5d2',.44),trim:cloth('#65314a',.4),
  cloth:material('#292746',`
    float hem=1.-smoothstep(.004,.009,abs(st.y-.12));
    float stripes=smoothstep(.88,.91,cos(st.x*100.53))*smoothstep(.012,.23,st.y);
    col+=shineEdge*.376+rim*(.12*smoothstep(.56,.61,spec)+.044*stripes);
    col=mix(col,vec3(.83,.57,.29)*direct,hem*.88);
    float lap=H((st.y-.086-.016*sin(31.*st.x))/.077);
    float fold=H((st.y-.87)/.053);
    float grain=noise(vec2(271.*st.x,127.*st.y));
    col+=vec3(.062,.057,.127)*lap*smoothstep(.31,.71,e);
    col*=.396+.604*smoothstep(0.,.22,facing);
    col*=.97+.064*grain-.14*fold-.42*smoothstep(.779,.964,st.y);
  `)
 }
}

// A brush arc is a narrow crowned section, tapered at both ends. Keep the
// irregularities in the wheel's own frame so they don't crawl when it turns.
function strokeArc(q,r,w,start,span,z,salt){
 q.patch(Math.ceil(10*span),3,(u,v)=>{
   const a=start+span*u,s=2*v-1
   const pressure=sin(PI*u)**.83*(.87+.11*sin(8*a+salt)+.13*sin(15*a+1.3*salt))
   const bend=4.7*sin(3*a+salt)+2.1*cos(6*a-salt)+.063*r*(u-.41)
   const radius=r+bend+s*w*pressure
   return [vec(radius*sin(a),radius*cos(a),z+w*(1-s*s)*.42+3*sin(4*a+salt))]
 })
}

function crown(body,m){
 const mount=group(body,0,770,-380),halo=group(mount),hub=group(halo)
 const spokes=[],bezels=[],chambers=[],pressure=filamentTrail(mount)
 m.lanterns=chambers
 const tinder=`
   float firelight=smoothstep(.09,.44,key.r-key.b);
   vec3 snow=mix(vec3(.81,.926,1.),vec3(1.,.681,.31),firelight);
 `
 const foil=material('#be8642',tinder+`
   vec3 r=reflect(-v,n);
   float metalBand=smoothstep(.45,.61,sin(12.*r.y-2.6*r.x+1.46));
   float stroke=noise(local.xy*.063);
   vec3 bronze=base*(.21*fill+(.19+.67*metalBand+.41*soft)*key);
   col=bronze*(.67+.45*stroke)+snow*(.47*shine+.24*edge+.25*soft);
 `)
 const frost=material('#ffffff',tinder+`
   float glaze=smoothstep(.13,.76,facing);
   float leaf=noise(local.xy*.072);
   float tick=sin(st.x*19.+4.*leaf)-.62;
   vec3 edgeTint=mix(vec3(.46,.293,.145),vec3(.51,.637,.82),.75*(1.-firelight));
   col=mix(edgeTint,snow,glaze)*(.82+.36*leaf+.16*tick)+vec3(.41*glaze);
   col/=max(.25,power);
 `)
 const pearl=material('#ffffff',tinder+`
   float liquid=noise(local.xy*.067+local.z*.027);
   float border=facing+.19*(liquid-.52);
   float core=smoothstep(.379,.994,border);
   float brush=smoothstep(.58,.93,sin(19.*facing+liquid*6.));
   float paint=.29+.42*brush+.57*powc(1.-facing,3.);
   vec3 shell=mix(vec3(.46,.282,.122),snow,.53+.36*soft);
   vec3 veinTint=mix(vec3(.144,.229,.397),vec3(.514,.137,.074),firelight);
   float flick=.839+.121*sin(clock*6.12+dot(world,vec3(.0021,.0053,.0037)));
   float edgeWick=H((border-.46-.115*liquid)/.067);
   float flashLight=powc(facing,8.)*(.22*flick+.24*brush+.12);
   col=mix(shell*(.28+.81*paint)+veinTint*.38,snow*(.782+.185*flick)+.049,core);
   float inside=H((border-.612-.109*liquid)/.064);
   float web=sin(21.*n.y+liquid*8.);
   col+=edgeWick*snow*.29+vec3(.219)*key*shine+flashLight*snow;
   col*=1.-.221*smoothstep(.11,.83,-n.y)*(1.-core);
   col+=inside*vec3(.11,.14,.16)*(.61+.39*web);
   col+=vec3(.186,.163,.154)*H((.24-n.x+.097*liquid)/.23)*H((n.y-.39)/.24);
   col/=max(.26,power);
 `)
 // Local additive penumbrae, sized with each lantern during the reveal.
 // These are procedural surfaces in the actor group, not a screen pass.
 const haze=material('#ffffff',tinder+`
   float r=length(2.*st-1.);
   col=snow*(.421*H(3.34*r)+.146*H(1.89*r))*(1.-smoothstep(.73,1.,r))/max(.26,power);
 `)
 haze.transparent=true;haze.depthWrite=false;haze.blending=T.AdditiveBlending
 haze.forceSinglePass=true
 const square=new T.PlaneGeometry(1,1)
 function lightWell(parent,y,diameter){
   add(parent,square,haze,0,y,0).scale.setScalar(diameter)
 }
 lightWell(hub,0,1250)
 ell(hub,pearl,0,0,0,121,121,89,28)
 ring(hub,foil,301,18,0,0,112)
 const rings=new Quilt()
 for(let i=0;i<4;i++){
   const a=i*PI/2
   strokeArc(rings,125,8,a,2.03,20,6*i)
   strokeArc(rings,291,13,a+.22,2.48,23,4*i)
   strokeArc(rings,312,8,a-.4,2.69,25,6*i+3)
   strokeArc(rings,334,3,a+.64,1.43,19,7*i)
   strokeArc(rings,267,4.7,a+.18,.84,17,5*i+1)
   strokeArc(rings,352,1.83,a-.478,1.148,-9,18-i)
 }
 rings.mesh(hub,frost)
 for(let j=0;j<8;j++){
   const axis=group(halo)
   axis.rotation.z=-j*tau/8
   const spoke=group(axis),chamber=group(axis,0,578,0),arc=group(chamber)
   chambers.push(chamber)
   spokes.push(spoke);bezels.push(arc)
   // Thin shanks flare where they are beaten into the ring. One side is
   // hammered gold, the other a broken white vein down to the hub.
   shell(spoke,foil,[[63,28,22],[154,14,12],[231,9,8],[289,27,17],
     [309,26,20],[353,8,7],[458,11,9],[513,20,12]],12)
   const trace=new Quilt()
   for(const s of [-1,1])trace.patch(24,3,(u,v)=>{
     const y=76+471*u,bulge=pulse(y,299,47)+pulse(y,126,79)
     const w=(s>0?8:3.6)*(1+.22*sin(26*u+j)+bulge+.091*cos(u*72+j*17))
     const x=s*(s>0?3:13)+w*(2*v-1)+4.2*cos(7*u+j)+.7*sin(31*u+j)
     return [vec(x,y,13+8*bulge+2*sin(v*PI))]
   })
   trace.mesh(spoke,frost)
   ell(chamber,pearl,0,0,0,86,86,81,34)
   lightWell(chamber,0,590)
   const tracery=new Quilt()
   for(let i=0;i<3;i++){
     const a=i*tau/3+j*1.43
     strokeArc(tracery,78,12,a,2.41,31,j*3+i)
     strokeArc(tracery,96,6,a+.73,2.6,-7,j*2+i)
     strokeArc(tracery,111,3.1,a-.33,1.74,4,j+i*11)
   }
   tracery.mesh(arc,frost)
 }
 return (t,spin,reveal,twist)=>{
  pressure(t)
  mount.rotation.y=-twist*.71+.023*sin(t*1.951)
  mount.rotation.x=-.482+.048*cos(t*2)
  mount.position.y=806+13*sin(t*2.3)
  mount.scale.setScalar(.86)
  mount.getWorldPosition(m.pool.haloOrigin.value)
  halo.rotation.z=t*spin
  hub.visible=reveal>.00001;hub.scale.setScalar(.001+.999*ease(0,.202,reveal))
  for(const [i,o] of spokes.entries()){
    const r=ease(i*.108,i*.108+.186,reveal)
    const tip=ease(.52,1.,r)
    const ignite=.107*pulse(r,.928,.071)+tip
    o.visible=r>.001;o.scale.set(.731+.269*r,.00001+.99999*r,.849+.151*r)
    chambers[i].visible=tip>.001;chambers[i].scale.setScalar(.0001+.9999*ignite)
    const h=t*2.34+i*tau/8
    bezels[i].rotation.set(.31*sin(h),.24*cos(h+.54),h*.42)
    bezels[i].scale.setScalar(1+.038*cos(2.7*h+i))
  }
 }
}

// The section is lenticular with a raised, off-axis shaft. Superimpose
// notches on the *edge*, never across the shaft or on both vanes at once.
function plume(q,rows,layer,seed,steps,cuts=16){
 const frames=sections(rows,steps)
 q.patch(steps,cuts,(u,v,i)=>{
   const [p,n,b]=frames[i],x=cos(v*tau),z=sin(v*tau)
   const split=bell(u-.71-.09*seed,.024)+.73*bell(u-.885+.033*seed,.017)
   const nick=layer<2?0:split*Math.max(0,x)**4
   const shaft=bell(x-.087+.13*sin(4*u+seed*4),.19)
   const bevel=layer<2?.86+.12*x+.12*shaft:.78+.25*shaft-.16*x*x
   const point=p.clone().addScaledVector(n,x*(1-.23*nick)).addScaledVector(b,z*bevel)
   // Load begins at the root. The long vanes bend up and fan back;
   // the short ones move only a few millimetres against their sockets.
   const bend=(layer===3?64:layer===2?14:4)*(.79+.34*seed)*u*u*u
   const flexed=point.clone().add(vec(-.39*bend,bend,-1.31*bend))
   return [point,[x,u,seed,layer],flexed]
 })
}
function pinions(skull,m,sign){
 const side=mirrored(skull,sign),wing=group(side,35,-33,135)
 const ridges=new Quilt(),flight=new Quilt(),dark=new Quilt(),rng=random(sign>0?473:893)
 // Two slow S curves share a deep socket. There is a single broad shadow
 // between them: no row of separate sockets or round scales.
 sweep(dark,[[7,-58,61,24],[101,-20,57,65,62],[238,-27,26,107,81],
   [396,-108,-19,113,68],[586,-103,-62,126,74],[796,19,-142,139,97],
   [896,171,-174,84,63],[955,289,-188,1]],35,14)
 plume(ridges,[[-10,-38,90,13,24],[63,4,104,57,53],[180,55,94,75,76],
   [283,37,79,73,78],[417,-11,57,81,75],[546,-14,31,81,69],[709,44,1,74,66],
   [841,167,-31,57,43],[928,323,-82,1]],0,.29,48,20)
 plume(ridges,[[0,-91,102,7],[91,-52,103,35,43],[183,-58,77,47,53],
   [305,-139,52,66,69],[406,-183,32,73,64],[523,-162,11,69,56],
   [682,-98,-17,64,47],[827,4,-54,38,33],[905,119,-91,1]],1,.65,46,20)
 // Long flight feathers. Offset tips in depth and let the lower vanes
 // recede behind the ones above, leaving air between their torn ends.
 const outer=[[852,613,664,343],[976,547,729,258],[1004,436,791,183],
  [1091,349,821,117],[1043,215,820,45],[1056,96,807,-41],[983,-17,758,-114],[887,-93,689,-164]]
 for(const [j,[x,y,cx,cy]] of outer.entries()){
   const z=-25*j
   plume(flight,[[130+24*j,40-21*j,z-25,12],[323+24*j,114-36*j,z-16,92,67],
     [cx-123,cy*.65-9*j,z-34,114,74],[cx,cy,z-57,101,61],
     [x-85,y*.74-6*j,z-89,57,43],[x+rng(-19,18),y+rng(-22,19),z-165,1]],3,rng(),26)
 }
 // Coverts lie in overlapping families, not a picket line. The leading
 // edges catch the light of the crown, bending back at the very tips.
 for(const [x,y,z,reach,lift,w] of [
   [37,27,88,196,165,64],[115,66,93,253,143,65],[226,52,90,226,119,61],
   [315,12,69,287,194,64],[434,13,49,290,288,77],[542,11,10,287,389,71],
   [627,26,-14,311,380,63]
 ]){
   plume(flight,[[x,y,z,12],[x+reach*.31,y+lift*.19,z+9,w,w*.74],
     [x+reach*.72,y+lift*.54,z+4,w*.79,w*.52],
     [x+reach,y+lift+rng(-17,18),z-49,1]],2,rng(),18)
 }
 for(const [x,y,z,lift,reach,w] of [
   [108,-48,88,56,187,34],[185,-104,72,98,204,37],[258,-135,66,55,224,49],
   [344,-153,64,82,243,42],[465,-155,39,127,248,46],[600,-92,2,174,249,53]
 ]){
   plume(ridges,[[x,y,z,6],[x+reach*.32,y+.01*lift,z+23,w,w*.6],
     [x+reach*.68,y+lift*.39,z+17,w*.77,w*.53],[x+reach,y+lift+rng(-14,14),z-24,1]],2,rng(),16)
 }
 // Short splits at the roots tie the pinched bridge into the rising brow.
 for(const [x,y,z,reach,lift,w] of [
   [1,-45,120,139,129,28],[42,7,131,185,113,35],[125,58,131,195,72,32],
   [227,49,115,244,43,44],[349,4,96,246,105,46],[455,14,82,237,150,37]
 ]){
   plume(ridges,[[x,y,z,3],[x+.29*reach,y+.44*lift,z+19,w,24],
    [x+.64*reach,y+.64*lift,z+19,w*.72,18],[x+reach,y+lift,z+1,1]],2,rng(),15,12)
 }
 const flex={value:0},plumage=m.quill(flex)
 dark.mesh(wing,m.ash)
 ridges.mesh(wing,plumage)
 const fan=flight.mesh(wing,plumage)
 return (t,roar,drive)=>{
  const phase=t*1.77+sign*.71
  flex.value=.184+.096*sin(phase-.92)+.584*ease(.24,.96,roar)-.067*drive
  wing.rotation.z=.024*sin(phase)+.021*sin(phase*.61)+roar*.087-.077*drive
  wing.rotation.y=.043*sin(phase*.933)-.049*roar+.034*sign*drive
  fan.rotation.set(.052*cos(phase-.45)-.114*roar,.024*sin(phase+.292),.036*sin(phase-.6)+.05*roar)
 }
}

function visage(body,m){
 const skull=group(body),wings=[],jaw=group(skull,0,-155,45)
 loft(skull,m.skull,[[-157,146,153,0,19],[-118,198,186,0,25],[-56,211,211,0,17],
  [57,213,224,0,-4],[145,190,203,0,-28],[208,132,156,14,-60],[231,79,97,36,-80],[244,1,1,58,-96]],84,47,
  (p,a)=>{
    const x=Math.abs(p.x),h=p.y+71,r=x-23-.0029*h*h
    const furrow=(14*bell(r+10,21)-19*bell(r,8)+17*bell(r-31,22))*bell(h-67,124)
    p.z+=(furrow+37*bell(x,46)*bell(h-45,121))*Math.max(0,cos(a))
    return p
  })
 loft(jaw,m.chin,[[-216,2,2,0,64],[-201,63,102,0,71],[-173,117,139,0,68],[-152,143,154,0,51],
  [-118,161,156,0,42],[-91,176,146,0,23],[-72,174,127,0,17],[-46,176,104,0,-14],
  [-9,174,86,0,-29],[46,129,101,0,-36]],56,32,
    (p,a)=>{
      const x=Math.abs(p.x),h=p.y+168
      p.z+=(14*bell(x-52,43)-12*bell(x,13))*bell(h,29)*Math.max(0,cos(a))
      p.z-=13*bell(h-31-.0017*x*x,12)*Math.max(0,cos(a))
      return p
    })
 const gape=gullet(skull,jaw,m)
 dentistry(skull,m,false);dentistry(jaw,m,true)
 const crest=new Quilt(),arch=new Quilt(),folds=new Quilt()
 // A single growing horn curls around the light. The inner wall of the
 // return stroke is a mirror to the wheel; it narrows to a counter-tip.
 sweep(crest,[[0,38,-38,105],[142,145,-189,128],[424,134,-448,139],
   [742,285,-595,133],[863,614,-607,124],[823,1002,-582,108],
   [571,1353,-474,94],[191,1478,-421,87],[-267,1473,-416,79],
   [-644,1302,-453,79],[-826,994,-471,77],[-800,615,-462,63],
   [-609,368,-444,42],[-258,262,-403,1]],154,36,(u,w)=>{
     const a=w*tau
     const furrow=.069*cos(6*a+6*u)+.034*sin(11*a-12*u)
     return 1+furrow*(.34+.66*bell(u-.13,.21))+.018*sin(46*u+2*a)
   })
 const stream=crest.mesh(skull,m.stone('#bbc4d3',`
  float x=st.x,a=st.y*6.283185;
  float inner=cos(a-.23);
  float arc=smoothstep(.012,.43,inner+.24*(patina-.56))*smoothstep(.075,.24,x);
  float lightSide=smoothstep(.02,.65,inner);
  float grooves=sin(a*6.+6.*x)+.24*sin(11.*a-12.*x);
  float strake=smoothstep(.62,1.12,grooves);
  // Fractures fork across the inside in short, staggered strokes rather
  // than segmenting the silhouette into identical rings.
  float forked=noise(vec2(12.3*x-2.*inner,6.3*inner+5.1*x));
  float flake=noise(vec2(113.*x,22.*inner+13.*x));
  float turnLine=18.4*x+1.17*sin(8.9*x)+.68*inner+.119*sin(3.*a+29.*x)+.44*forked+.107*flake;
  float split=abs(fract(turnLine)-.5);
  float aa=.49*fwidth(turnLine);
  float crack=(1.-smoothstep(.004,.014+aa,split))*min(1.,.034/max(aa,.001));
  float branch=H((fract(turnLine+.037)-.67+.43*inner)/.014)*H((inner-.21)/.26);
  float scratch=H((grooves-.36)/.074)*smoothstep(.63,.81,patina)*detail;
  float interrupted=smoothstep(.31,.71,.46*patina+.53*forked+.333*cos(17.*x+a));
  col*=.65+.17*strake;
  col+=pearl*(.15*arc+.32*lightSide*halo+.08*edgeLight+.13*arc*strake);
  col*=1.-.15*smoothstep(.36,.78,inner)*smoothstep(.24,.46,turn);
  col*=1.-(.554*crack+.671*branch)*interrupted-.61*scratch;
  col+=pearl*(.057*flake+.047*smoothstep(.43,.79,forked))*strake;
  col+=.049*key*H((split-.049)/.028)*interrupted;
 `))
 // Raked nasal wedge and two scowling ridges that flow into the wing roots.
 sweep(arch,[[0,174,114,47],[0,92,193,42,37],[0,7,220,31,48],[0,-67,237,24,43],
   [0,-101,258,29,35],[0,-125,264,26,26],[0,-139,249,3]],32,23)
 for(const s of [-1,1]){
  wings.push(pinions(skull,m,s))
  sweep(arch,[[s*15,-118,238,12],[s*38,-109,255,24,22],[s*52,-94,238,12],[s*48,-67,214,3]],15,14)
  sweep(arch,[[s*43,-116,219,4],[s*82,-87,228,29],[s*147,-72,194,42],
    [s*191,-54,141,53],[s*212,-9,42,3]],22,14)
  sweep(arch,[[s*134,-66,120,12],[s*187,-106,101,35],[s*186,-192,82,27],[s*162,-234,45,3]],18,13)
  sweep(folds,[[s*16,-124,287,.3],[s*28,-119,280,4],[s*44,-111,276,6],[s*54,-99,250,.5]],14,8)
  sweep(folds,[[s*40,-102,268,1],[s*32,-71,260,2],[s*36,-31,252,3],[s*60,5,231,.2]],16,7)
  sweep(folds,[[s*62,-113,263,.4],[s*86,-101,252,3],[s*114,-98,235,3],[s*151,-89,217,.2]],15,7)
 }
 arch.mesh(skull,m.skull);folds.mesh(skull,m.line)
 return (t,tilt,roar,twist,swing)=>{
  const breath=sin(t*2.33),drive=pulse(swing,.86,.318)
  skull.rotation.set(tilt-.16*roar+.021*sin(t*1.63)+.014*breath,-.58*twist+.022*sin(t*.81),.056*sin(t*1.35)-.076*swing)
  skull.position.set(6*sin(t*1.87),8*breath,swing*97+9*cos(t*1.72))
  const open=.014+.009*breath+roar*(.565+.018*sin(t*7.07))
  jaw.rotation.set(open,.013*roar*sin(t*6.15),.009*roar*cos(t*3.2))
  gape(open)
  stream.rotation.z=.021*sin(1.83*t-.88)+.027*drive
  stream.rotation.y=.046*cos(1.7*t-.25)
  for(const w of wings)w(t,roar,swing)
 }
}

// The ribcage is one continuous sculpt. The contact function is also used
// by the necklace; a bead follows the moving pectoral surface, not its rest z.
const chestRows=[[-1740,427,281,0,-60],[-1510,377,241,0,-42],[-1290,414,277,0,-29],
 [-1050,532,310,0,-38],[-836,664,334,0,-42],[-663,745,349,0,-54],[-513,794,331,0,-73],
 [-455,718,307,0,-86],[-331,465,264,0,-123],[-159,266,212,0,-102],[-53,178,175,0,-93]]
const chest=chestRows[0].slice(1).map((_,i)=>profile(chestRows.map(r=>[r[0],r[i+1]])))
const bell=(x,h)=>Math.exp(-x*x/(h*h))
function anatomy(x,y){
 const a=Math.abs(x),u=(a-319)/371,v=(y+655-.145*(a-337))/214
 const plane=(u**4+v**4),sternum=ease(0,55,a)
 const pec=(119+42*bell(a-418,235))*Math.exp(-plane*.86)*(.32+.68*sternum)
 const collar=bell(y+460-.112*a-14*sin(a*.009),37)*bell(a-259,354)*35
 const abdomen=bell(a-119,151)*(.64+.36*sternum)*(94*bell(y+947-8*sin(a*.01),88)+
   107*bell(y+1137-18*sin(a*.01),81)+82*bell(y+1329-25*sin(a*.01),86))
 const flank=bell(a-316-.254*(y+1300),89)*bell(y+1097,233)
 const rib=flank*(88+23*cos((y-.6*a)*.049))
 const cleft=28*bell(x,11)*bell(y+935,426)+24*bell(y+860-.14*(a-292),20)*bell(a-307,241)
 return pec+abdomen+rib+collar-cleft
}
function chestAt(x,y){
 const [rx,rz,,z]=chest,ratio=x/rx(y)
 const f=Math.sqrt(Math.max(0,1-ratio*ratio))
 return z(y)+rz(y)*f+anatomy(x,y)*ease(0,.66,f)
}
import {giantTorso} from './giantTorso.js'
function torso(body,m){
 const rib=group(body)
 const thorax=loft(rib,m.tissue,chestRows,192,124,(p,a)=>{
   const f=cos(a),x=Math.abs(p.x),y=p.y
   if(f>0)p.z+=anatomy(x,y)*ease(0,.66,f)
   else{
    const lats=89*bell(x-384,225)*bell(y+776-.276*x,311)
    const spine=(41*bell(x-94,74)-26*bell(x,38))*bell(y+852,587)
    p.z-=(lats+spine)*ease(0,.61,-f)
   }
   return p
 })
 const flexRibs=giantTorso(thorax)
 const tendons=new Quilt()
 for(const s of [-1,1]){
  sweep(tendons,[[s*89,-88,-127,72],[s*186,-207,-142,134],[s*415,-344,-130,119],
    [s*661,-425,-121,84],[s*849,-510,-69,5]],23,16)
  sweep(tendons,[[s*171,-85,43,19],[s*182,-185,87,42],[s*134,-291,112,46],
    [s*74,-379,165,32],[s*24,-464,216,12]],23,14)
  sweep(tendons,[[s*267,-225,8,12],[s*247,-270,69,23],[s*188,-357,123,29],
    [s*132,-421,198,7]],17,12)
  sweep(tendons,[[s*15,-467,214,5],[s*155,-430,210,34],[s*356,-403,189,31],
    [s*505,-400,139,28],[s*752,-452,76,4]],25,14)
 }
 tendons.mesh(rib,m.neck)
 return (t,roar,drive)=>{
  flexRibs(t,roar,drive)
  rib.scale.z=1+.026*sin(t*2.304-.71)+.021*roar-.019*drive
  return rib.scale.z
 }
}

// Constrained necklace in ribcage space. Inertial forcing comes from the
// actual animated chest transform, including the actor's translation and turn.
// Integrate velocity in units/second: fractional substeps must not rescale it.
function necklace(body,m){
 const half=[vec(0,-939,395),vec(203,-844,430),vec(356,-696,466),vec(472,-541,390),
    vec(512,-437,299),vec(493,-368,133)]
 const guide=new T.CatmullRomCurve3(half.slice(1).reverse().map(p=>vec(-p.x,p.y,p.z)).concat(half))
 const N=beadCount-1,M=N/2,rest=guide.getSpacedPoints(N),radius=i=>i===M?63:39
 const beads=[],spans=[],links=[]
 for(let i=0;i<=N;i++){
   const b=group(body),r=radius(i),pt=rest[i]
   b.name='Obsidian '+i
   if(i&&i<N)pt.z=Math.max(pt.z,chestAt(pt.x,pt.y)+r+8)
   ell(b,m.obsidian,0,0,0,r,r,r,17)
   ring(b,m.gold,.984*r,3.2,0,0,22).rotation.y=PI*.5
   if(i===M){
    ring(b,m.gold,44,6,0,45,28)
    ring(b,m.gold,28,3,0,56,24)
    ell(b,m.gold,0,0,61,19,19,8,12)
   }
   beads.push(b)
   if(i)spans.push([i-1,i,pt.distanceTo(rest[i-1])])
 }
 // The hanging knot, bell and silk each have their own unconstrained angle.
 const pivot=rest[M],tails=[]
 for(let i=0;i<3;i++){
   const b=group(body),start=i?N+i:M
   rest.push(pivot.clone().add(vec(0,-[85,145,205][i],[18,29,36][i])))
   const end=N+1+i
   spans.push([start,end,rest[start].distanceTo(rest[end])])
   b.name='Pendant '+i
   if(!i)ell(b,m.trim,0,0,0,15,25,15,14)
   if(i===1){
     ring(b,m.gold,34,7,0,0,27)
     ell(b,m.obsidian,0,0,0,15)
   }
   if(i===2){
     ell(b,m.gold,0,0,0,21,19,21,14)
     for(let j=-3;j<=3;j++){
       const strand=new Quilt()
       sweep(strand,[[0,4,0,4],[j*5,-28,-4*cos(j),8],[j*9,-69,j*2,6],[j*11,-116+11*Math.abs(j),j*5,1]],10,7)
       tails.push(strand.mesh(b,j===0?m.gold:m.trim))
     }
   }
   beads.push(b)
 }
 for(let i=0;i<spans.length;i++){
   const cord=add(body,new T.CylinderGeometry(i<N?8:5,i<N?8:5,1,8),m.gold)
   cord.name='Prayer cord '+i
   links.push(cord)
 }
 const p=rest.map(v=>v.clone()),prev=p.map(v=>v.clone()),vel=p.map(()=>vec())
 const anchor=vec(),last=vec(),velocity=vec(),prior=vec(),accel=vec(),force=vec()
 const delta=vec(),axis=vec(1,0,0),direction=vec(),inv=new T.Quaternion()
 const pin=i=>i===0||i===N
 let tick=-Infinity
 return (t,inflate)=>{
  const dt=t-tick,reset=dt<0||dt>.185
  if(dt===0)return
  body.updateWorldMatrix(true,false)
  anchor.set(0,-640,330).applyMatrix4(body.matrixWorld)
  const scale=Math.max(.001,body.getWorldScale(direction).x)
  body.getWorldQuaternion(inv).invert()
  if(reset){
   last.copy(anchor);prior.setScalar(0);accel.setScalar(0)
   for(let i=0;i<p.length;i++){p[i].copy(rest[i]);vel[i].setScalar(0)}
  }
  velocity.subVectors(anchor,last).divideScalar(reset?1:dt)
  force.subVectors(velocity,prior).divideScalar((reset?1:dt)*scale)
  if(!reset)accel.lerp(force.clampLength(0,46000),1-Math.exp(-dt*19))
  last.copy(anchor);prior.copy(velocity)
  force.set(0,-9480,0).addScaledVector(accel,-.46).applyQuaternion(inv)
  const steps=reset?56:Math.max(1,Math.ceil(dt*240-1e-6)),h=reset?1/240:dt/steps
  for(let step=0;step<steps;step++){
   for(let i=1;i<p.length;i++)if(!pin(i)){
     const x=p[i],v=vel[i]
     prev[i].copy(x)
     delta.subVectors(rest[i],x)
     v.multiplyScalar(Math.exp(-(i>N?3.4:5.3)*h))
     v.addScaledVector(force,h).addScaledVector(delta,(i>N?1.6:18)*h)
     x.addScaledVector(v,h)
   }
   for(let k=0;k<11;k++){
    for(let j=0;j<spans.length;j++){
      const [a,b,len]=spans[k%2?spans.length-j-1:j]
      delta.subVectors(p[b],p[a])
      const wa=pin(a)?0:a===M?.45:1,wb=pin(b)?0:b===M?.45:1
      delta.multiplyScalar((1-len/Math.max(.001,delta.length()))/(wa+wb))
      p[a].addScaledVector(delta,wa);p[b].addScaledVector(delta,-wb)
    }
    if(k===2||k===6||k===10)for(let i=1;i<p.length;i++)if(!pin(i)){
      const a=p[i],clearance=i>N?32:radius(i)
      a.z=Math.max(a.z,chestAt(a.x,a.y)*inflate+clearance+7)
    }
   }
   for(let i=1;i<p.length;i++)if(!pin(i)){
     vel[i].subVectors(p[i],prev[i]).divideScalar(h).clampLength(0,1890)
   }
  }
  for(let i=0;i<p.length;i++){
   const b=beads[i]
   b.position.copy(p[i])
   if(i<=N)m.shadows[i].set(p[i].x,p[i].y,p[i].z/inflate)
   if(i>N){
    const parent=i===N+1?M:i-1
    direction.subVectors(p[i],p[parent]).normalize()
    b.quaternion.setFromUnitVectors(down,direction)
   }else if(i!==M){
    direction.subVectors(p[Math.min(N,i+1)],p[Math.max(0,i-1)]).normalize()
    b.quaternion.setFromUnitVectors(axis,direction)
   }
  }
  for(const [i,[a,b]] of spans.entries())orient(links[i],p[a],p[b])
  for(const [i,o] of tails.entries())o.rotation.z=.068*sin(t*5+i*.73)-.00021*vel.at(-1).x
  tick=t
 }
}

function arm(body,m,sign){
 const side=mirrored(body,sign),upper=group(side),lower=group(side),palm=group(side)
 const flesh=giantArm({side,upper,lower,palm,m,sign})
 for(let j=0;j<4;j++){
  const r=136+7*j
  const cuff=shell(lower,j===0||j===3?m.gold:m.obsidian,[[-39,r-9,r-7],[-32,r,r+5],[27,r,r+4],[33,r-6,r-4]],24)
  cuff.position.y=-796+j*59;cuff.rotation.z=.065*sin(j*2.29)
 }
 // Inlaid diamonds and fine ridged borders follow the taper of the bracer.
 const inlay=new Quilt()
 for(let j=0;j<12;j++){
   const a=j*tau/12
   inlay.patch(8,10,(u,v)=>{
    const k=a+.16*cos(tau*u)*sin(PI*v),y=-748+85*v,r=146+10*v+4*sin(tau*u)*sin(PI*v)
    return [vec(r*sin(k),y,r*cos(k))]
   })
 }
 inlay.mesh(lower,m.gold)
 for(let j=0;j<2;j++){
   const band=ring(lower,m.gold,144+j*9,3,-761+j*111,0,42)
   band.rotation.x=PI*.5
 }
 shell(palm,m.bone,[[-272,125,65],[-230,152,93],[-157,163,99],[-31,114,101],[47,99,86]],22)
 ell(palm,m.bone,0,-3,0,116,105,103,17)
 const knuckles=new Quilt(),creases=new Quilt()
 for(let k=0;k<4;k++){
  const x=(k-1.5)*72
  sweep(knuckles,[[x*.42,-38,-79,3],[x*.73,-133,-92+Math.abs(x)*.15,12],
    [x,-217,-73,15],[x,-249,-38,5]],13,8)
  sweep(creases,[[x*.55,-78,-96,1],[x*.85,-170,-99+.11*Math.abs(x),1.8],[x+12,-204,-88,1]],10,6)
 }
 knuckles.mesh(palm,m.bone);creases.mesh(palm,m.ash)
 const digits=[]
 for(let j=0;j<5;j++){
   const thumb=j===4
   const finger=group(palm,thumb?-114:(j-1.5)*72,thumb?-80:-223,thumb?16:0)
   const L=fingerLength[j]
   const skin=new Quilt(),nail=new Quilt()
   sweep(skin,[[0,28,0,30],[0,-L*.12,0,47],[1,-L*.43,9,37],[0,-L*.58,28,40],
      [0,-L*.76,67,32],[0,-L*.91,102,22]],17,9)
   sweep(nail,[[0,-L*.69,36,24],[0,-L*.91,91,31],[0,-L,147,14],[0,-L*.99,187,1]],10,8)
   skin.mesh(finger,m.bone);nail.mesh(finger,m.obsidian)
   ell(finger,m.bone,0,-9,-18,42,43,34,11)
   finger.rotation.y=thumb?.57:0
   digits.push(finger)
 }
 return motion(sign,side,upper,lower,palm,digits,flesh)
}

import {haunch,landingLinen} from './haunch.js'
function hakama(actor,m,soles){
 const tails=[],legs=[],linen=landingLinen(m.silk)
 for(const s of [-1,1]){
   const side=mirrored(actor,s)
   // Staggered planted feet; the upper legs disappear inside two billowing
   // trouser legs. Pleats compress irregularly at the tied cuffs.
   const z=s===1?202:-246
   const shin=shell(side,m.bone,[[-3702,121,149,667,z],[-3541,124,139,652,z],[-3418,112,119,646,z],
    [-3156,149,161,609,z+14],[-2910,190,176,587,z+24]],20)
   const foot=group(side,661,-3770,z);foot.rotation.y=.38;soles.push(foot)
   giantFoot(foot,m)
   const trousers=loft(side,m.cloth,[[-3165,173,184,591,z],[-3104,241,252,614,z],[-2967,321,328,649,z],
    [-2856,278,274,657,z+34],[-2736,324,302,676,z+81],[-2675,310,277,639,z+97],[-2471,387,352,578,z+157],
    [-2307,368,360,537,z+108],[-2142,395,374,459,z+41],[-1850,373,371,343,z*.51],
    [-1668,291,319,243,z*.21],[-1491,212,235,196,-26]],123,74,
    (p,a,w)=>{
     const top=ease(.938,.679,w)
     const t=14*a+2.9*w+.91*sin(6*w+2*a)+.49*cos(2*a-12*w)
     const knee=bell(w-.34,.142),cuff=bell(w-.116,.096)
     const crease=22*knee*cos(47*w+3*a+2*cos(a*2.))+14*cuff*cos(68*w-2*a)
     const r=top*(27*sin(t)+11*sin(t*2)+13*cos(5*a+14*w)+crease+(knee+cuff)*12*sin(t+22*w))
     p.x+=r*sin(a);p.z+=r*cos(a);p.y+=top*(sin(a*4+14*w)*32+26*cos(2*a))
     return p
    })
   const bands=[]
   for(let i=0;i<6;i++){
     const r=166-7*i
     const band=shell(side,i===0||i===5?m.gold:linen,[[-34,r-4,r],[-18,r,r+6],[27,r,r+6],[31,r-11,r-3]],22)
     band.position.set(613+i*6,-3161-i*54,z)
     band.rotation.z=.082*cos(i*2.46)
     bands.push(band)
   }
   const panel=group(side,174,-1512,342),flutter={value:0}
   const sashWeave=material('#863454',`
    float border=smoothstep(.925,.949,abs(st.x-.5)*2.);
    float stitch=smoothstep(.57,.88,cos(st.y*182.))*H((abs(st.x-.5)-.442)/.008);
    col=mix(col,vec3(.964,.666,.322)*direct,stitch+.711*border);
    col+=.24*shineEdge+.11*shine*key;
    if(clock>84.572){
      float u=st.x-.5,load=smoothstep(84.572,84.843,clock);
      float bias=sin(12.4*u+st.y*6.4+.31*sin(6.28*st.y));
      float lip=1.-smoothstep(.013,.028,st.y);
      float hem=H((st.y-.041)/.008)*smoothstep(-.18,.68,cos(49.*u));
      float tuck=smoothstep(.736,.971,st.y);
      col*=1.-load*(.36*tuck+.13*H((bias-.78)/.25)+.18*H((st.y-.032)/.012));
      col+=load*(.077*H((bias+.67)/.23)*(.34+.66*soft)+.115*H((st.y-.059)/.026))*key;
      col=mix(col,vec3(.92,.614,.287)*direct,load*(.64*lip+.54*hem));
    }
   `,{defs:{FOLD:1},pose:{shut:flutter}})
   const clothMesh=new Quilt()
   clothMesh.patch(18,32,(u,v)=>{
     const h=1-v,x=u-.5
     const p=vec(x*(211+176*h)+h*620+137*sin(3.5*h),-h*(1164-164*u)+42*h*cos(5*u),
       8+h*(z+176)+352*sin(h*2.68)+cos(13*u+4*h)*24)
     const q=p.clone().add(vec(130*h*h,57*h*h,102*h*sin(5*h+.81*u)))
     return [p,null,q]
   })
   const silk=clothMesh.mesh(panel,sashWeave)
   legs.push({s,z,shin,trousers,bands,silk,panel,flutter})
   tails.push({panel,flutter})
 }
 const sash=group(actor,0,-1520,-42)
 const wrap=shell(sash,linen,[[-197,518,397],[-145,537,423],[-82,526,411],[10,516,395],[102,495,371],[155,487,365],[171,444,331]],74,
    (p,a,w)=>{p.y+=41*sin(a*2+w*3)+10*cos(11*a+3*w);return p})
 for(let i=0;i<3;i++){
   const pts=[]
   for(let j=0;j<36;j++){
     const a=j*tau/36
     pts.push([528*sin(a),-113+i*68+74*sin(a+i*1.42),433*cos(a)])
   }
   wire(sash,i===0?m.gold:m.trim,i===0?14:27,pts,true)
 }
 ell(sash,m.obsidian,0,-67,445,110,115,49,19)
 ring(sash,m.gold,91,13,-67,475,32)
 for(let k=0;k<8;k++){
   const spoke=group(sash,0,-67,493);spoke.rotation.z=k*tau/8
   ell(spoke,m.gold,0,46,0,7,40,8,9)
 }
 const flex=haunch(actor,sash,legs,wrap)
 return (t,twist,swing,hips)=>{
  sash.rotation.set(0,twist*.38,0)
  for(const [i,{panel:p,flutter}] of tails.entries()){
   flutter.value=.43+.21*sin(2.72*t+i*1.71)+.14*sin(4.16*t+i)+.19*swing
   p.rotation.y=0
   p.rotation.x=.026*sin(t*2.2+i)-.37*swing
   p.rotation.z=.073*sin(t*2.33+i)+twist*(i?1:-1)*.45
  }
  flex(t,hips)
 }
}

import {cinders,filamentTrail} from './cinders.js'
export function wheel(parent){
 const actor=group(parent),hips=group(actor,0,-1460,0),body=group(hips,0,1460,0)
 const m=palette(),ash=cinders(actor)
 const soles=[]
 const halo=crown(body,m),head=visage(body,m),drape=hakama(actor,m,soles)
 const before=body.children.length
 const breathe=torso(body,m),rib=body.children[before]
 const beads=necklace(body,m),arms=[arm(body,m,-1),arm(body,m,1)]
 return {actor,body,hips,soles,rib,arms,lanterns:m.lanterns,breach:temper(actor),anchor:m.pool.haloOrigin.value,play(t,{size=1,x=0,y=0,z=0,turn=0,tilt=0,spin=1,swipe=0,reveal=1,roar=0,bow=0,duck=0,bias=0,roll=0,aim=null}={}){
  actor.visible=true;actor.position.set(x,y,z);actor.scale.setScalar(size);actor.rotation.y=turn
  const s=sat(swipe),swing=ease(0,.39,s)*(1-ease(.65,1,s))
  const twist=bias+.027*sin(t*1.99)+.31*ease(0,.31,s)-.93*ease(.33,.78,s)+.24*ease(.8,1,s)
  hips.rotation.set(bow+.013*cos(t*1.71)+.117*swing,twist,roll+.015*sin(t*1.72)+twist*.12)
  hips.position.y=-1460+13*sin(t*2.34)-36*swing-duck
  halo(t,spin,sat(reveal),twist)
  m.pool.haloRadius.value=size*1110*ease(0,.32,reveal)
  head(t,tilt,sat(roar),twist,swing);ash(t,reveal)
  drape(t,twist,swing,hips);beads(t,breathe(t,sat(roar),swing))
  for(const pose of arms)pose(t,s,aim)
 }}
}
