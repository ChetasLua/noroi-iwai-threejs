import {unravel} from './blown.js'
import {materialize,complete} from './glide.js'
import {newBlocking} from './cutPhysics.js'
import {T,PI,tau,sin,cos,abs,min,max,vec,v,Quilt,random,ease,sat,data} from './math.js'
import {sun,rgb} from './surface.js'
import {locks} from './locks.js'
import {pressureAt} from './rupture.js'

// Two RGBA32F entries per control joint, *not* a painted image:
// a quaternion and a translation in the head's bind frame. Blend two
// rigid transforms so the wide faces of a lock turn with its centre line.
const vertex=`
 uniform highp sampler2D palette;
 attribute float bone;
 attribute vec3 strandAxis;
 attribute vec4 tag;
 varying vec4 D;
 varying vec3 world,local,N,scalp,axial;
 vec3 turn(vec4 q,vec3 x){
   return x+2.*cross(q.xyz,cross(q.xyz,x)+q.w*x);
 }
 void main(){
   int id=int(floor(bone));
   float k=fract(bone);
   vec4 a=texelFetch(palette,ivec2(0,id),0);
   vec4 b=texelFetch(palette,ivec2(0,id+1),0);
   vec3 A=texelFetch(palette,ivec2(1,id),0).xyz;
   vec3 B=texelFetch(palette,ivec2(1,id+1),0).xyz;
   vec3 p=mix(turn(a,position)+A,turn(b,position)+B,k);
   vec3 n=mix(turn(a,normal),turn(b,normal),k);
   vec3 radial=(p-vec3(0.,11.,-10.))*vec3(1.,.76,.83);
   D=tag;local=p;
   N=mat3(modelMatrix)*n;
   axial=mat3(modelMatrix)*mix(turn(a,strandAxis),turn(b,strandAxis),k);
   scalp=mat3(modelMatrix)*radial;
   vec4 w=modelMatrix*vec4(p,1.);
   world=w.xyz;
   gl_Position=projectionMatrix*viewMatrix*w;
 }`

import {pairLighting} from './twoLights.js'
const fragment=pairLighting+`
 uniform vec3 L,key,fill,rim,magnet,nova;
 uniform vec3 base,accent,glaze,shaved;
 uniform float power,dust,clock;
 uniform vec4 filmFill;
 varying vec4 D;
 varying vec3 world,local,N,scalp,axial;
 float hash(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
   q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
     mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 }
 float band(float coord,float r){
   float aa=max(.0001,fwidth(coord)*.61);
   return 1.-smoothstep(r-aa,r+aa,abs(coord));
 }
 void main(){
   vec3 eye=normalize(cameraPosition-world);
   vec3 n=normalize(N);
   if(dot(n,eye)<0.)n=-n;
   vec3 sphere=normalize(scalp);
   float x=D.x,t=D.y,seed=D.z;
   float face=abs(dot(n,eye));
   float under=1.-step(-.5,D.w);
   float cap=1.-step(-1.5,D.w);
   #ifdef SILK_HAIR
     vec3 sheet=normalize(vec3(local.x,.63*(local.y-12.),.71*(local.z+7.)));
     n=normalize(mix(n,sheet*sign(.0001+dot(sheet,eye)),.19+.14*cap));
   #endif
   float clear=1.-cap;
   float facing=dot(sphere,L);
   float sunlit=mix(facing,dot(n,L),.18);
   float light=smoothstep(-.067,.189,sunlit);
   float crown=smoothstep(-9.,91.,local.y);
   float lit=.08+.71*light+.19*crown;
   float folded=step(.1,x*(seed>.48?1.:-1.)-.46-.26*sin(t*5.+seed*3.));
   float wedge=folded*clear*smoothstep(.22,.52,t);
   vec3 paper=mix(accent*fill,base*key,lit);
   vec3 ink=vec3(.092,.052,.125);
   #ifdef WHITE_HAIR
     // Pearl planes with a cool terminator; reserve white for turned edges.
     vec3 snow=vec3(.934,.957,1.014)*mix(key,vec3(.93,.98,1.),.22);
     vec3 shade=mix(accent,base,.18)*mix(fill,key,.32);
     float plane=smoothstep(.175,.477,dot(n,L)+.17*seed);
     paper=mix(shade,snow,.07+.43*light+.21*crown+.24*plane);
     paper*=vec3(.878,.914,.979)+vec3(.122,.086,.021)*crown;
     paper=mix(paper,shade,.59*wedge+.25*cap);
     float pearlKey=smoothstep(.182,.861,dot(n,L));
     float skylight=smoothstep(-.054,.634,n.y);
     float scatter=pow(clamp(1.-face,0.,1.),1.72)*crown;
     paper-=vec3(.093,.061,.022)*(1.-pearlKey)*(.31+.69*(1.-skylight))*clear;
     paper+=vec3(.068,.026,-.034)*pearlKey*skylight;
     paper+=vec3(-.064,-.026,.058)*(1.-pearlKey)*(1.-.45*skylight);
     paper+=vec3(.182,.126,.081)*scatter+.034*rim*pow(max(0.,1.-face),1.144);
     float eclipseF=smoothstep(15.11,16.339,clock)*(1.-smoothstep(17.96,18.04,clock));
     float shadeF=smoothstep(.11,.51,seed)*(.46+.54*step(.2,x))*(1.-smoothstep(.66,.931,t));
     float filamentF=band(x+.44-.29*t+.09*sin(5.*t+15.*seed),.061);
     float inkF=clear*eclipseF*(.247*shadeF+.42*band(x-.446+.297*t,.064)*band(t-.57,.163));
     paper=mix(paper,shade,min(.64,inkF));
     paper+=vec3(.111,.113,.096)*eclipseF*clear*(filamentF*band(t-.489,.229)+.152*plane);
     ink=vec3(.118,.111,.229);
   #else
     paper=mix(paper,accent*fill,.21*wedge+.29*cap);
     paper*=.965+.088*seed;
   #endif
   paper=mix(paper,shaved*mix(fill,key,light),.86*under);
   #ifdef ROSE_HAIR
     // Hand-inked fold with a tapered highlight on its opposite plane.
     float side=x*(seed>.43?1.:-1.);
     float cut=smoothstep(.23,.32,side-.26*sin(4.*t+seed*3.));
     float fang=band(x+.39-.25*t,.022+.097*sin(t*3.14))*band(t-.62,.238);
     paper=mix(paper,accent*fill,.37*clear*(1.-under)*cut);
     paper*=vec3(.966,.96,1.073);
     paper=mix(paper,glaze*key,(.236+.248*seed)*fang*light*clear*(1.-under));
     if(D.w>.5){
       float brush=.086*sin(x*16.+4.*t)+.047*sin(x*31.-6.*t);
       #ifdef DARK_ROOT
         float roots=1.-smoothstep(.115,.29,t+brush+.054*seed);
       #else
         float roots=.41*(1.-smoothstep(.05,.27,t+brush));
       #endif
       paper=mix(paper,shaved*fill,roots);
     }
   #endif
   // A broken ribbon of reflected light, with individual pointed notches
   // grouped into larger graphic shapes rather than a gloss per follicle.
   float y=local.y+.0027*local.x*local.x-.073*local.x;
   float glint=abs(x+.3-.24*sin(t*4.+seed*8.));
   float slash=band(glint,.021+.018*seed)*band(t-.43,.26*(1.-glint));
   float notch=abs(fract(x*1.64+seed)-.5);
   float bandY=71.+5.*seed;
   #if defined(ROSE_HAIR) || defined(WHITE_HAIR)
     bandY+=8.*(seed-.5)+.083*local.x;
   #endif
   float flash=band(y-bandY+6.*notch,2.5+8.*notch)*
     step(.14,seed)*band(x+.15,.5)*smoothstep(.13,.68,facing);
   #ifdef WHITE_HAIR
     paper+=glaze*key*(.113*slash+.053*flash)*clear;
   #else
     paper=mix(paper,glaze*key,(.041*flash+.092*slash)*clear*(1.-under));
   #endif
   // Thin tapering crescent strokes. fwidth keeps the stroke legible
   // when a strand turns edge-on or recedes in a long shot.
   float w=1.-abs(x);
   float dd=min(.68,fwidth(w));
   float edge=1.-smoothstep(-.22*dd,.032+1.04*dd,w);
   float taper=smoothstep(.19+seed*.1,.81,t);
   float etch=band(x-.57+.23*t+.14*sin(seed*5.+t*3.),.014)*
     band(t-.51,.13+.11*seed)*step(.56,seed);
   float line=clear*max(edge*(.26+.68*taper),.51*etch);
   float rimLight=smoothstep(.84,.98,1.-face)*smoothstep(-.27,.18,-facing);
   #ifdef WHITE_HAIR
     paper+=rim*rimLight*.13;
   #else
     paper+=rim*rimLight*.25;
   #endif
   // Smooth guide-frame interpolation follows the direction of each
   // lock. Reflections move with the fibre, not a stripe in world Y.
   vec3 tangent=normalize(axial+vec3(.00001));
   vec3 halfDir=normalize(eye+L);
   float angle=dot(tangent,halfDir);
   float bend=angle+.087*dot(n,halfDir)+.04*(seed-.5);
   float lustre=exp(-bend*bend*18.);
   float aac=1.-smoothstep(.053,.244,fwidth(x));
   float stripe=noise(vec2(11.*x+216.*seed+.84*sin(t*5.+seed*4.),t*6.))-.5;
   float fineStr=noise(vec2(49.*x+407.*seed+1.34*stripe,t*7.9))-.5;
   float comb=(.69*stripe+.45*fineStr*aac)*clear;
   float bounce=clear*(1.-under)*(.45+.55*light)*(.76+comb);
   #ifdef WHITE_HAIR
    paper+=comb*.072+rim*pow(max(.0,1.-face),2.)*.036+key*.078*bounce*lustre;
    if(clock>=55.095&&clock<55.917){
      float eastern=smoothstep(55.51,55.592,clock);
      float pulseF=exp(-pow(abs((clock-55.456)/.228),2.));
      float sideF=mix(.69-.43*n.x,.69+.43*n.x,eastern);
      paper+=vec3(.331,.109,.014)*sideF*smoothstep(52.,129.,abs(local.x))*(.73+.39*pulseF);
    }
    if(clock>=51.&&clock<52.165){
      float strandF=band(x-.411+.211*sin(t*4.61+seed*7.),.021);
      float inkF=noise(vec2(x*24.+seed*33.,4.21*t));
      paper+=clear*vec3(.86,.957,1.)*(.178*comb+.093*strandF+.083*inkF*lustre);
      paper+=vec3(.226,.387,.536)*max(0.,1.-face)*.218;
    }
   #else
    float displaced=x+sin(t*8.7+6.*seed)*.093;
    float hairline=band(displaced+.23+.34*seed,.006+.013*seed);
    float crescent=band(t-.36-.26*seed,.17)*hairline;
    float notchLight=exp(-pow(abs((angle+.09+stripe*.134)/.223),2.));
    float variation=.57+.43*sin(2.*seed+9.*t+1.06*x);
    paper+=comb*vec3(.026,.023,.037)+vec3(.062,.044,.103)*bounce*lustre;
    paper+=vec3(.064,.061,.116)*notchLight*(.53+.47*variation)*bounce;
    paper+=vec3(.212,.173,.281)*crescent*clear*(.19+.81*lustre);
    float crownSky=smoothstep(.18,.946,sphere.y);
    float skyBias=pow(max(.0,1.-abs(dot(eye,sphere))),2.68);
    float satinArc=exp(-pow(abs((angle-.183+comb*.13)/.16),2.));
    paper+=mix(vec3(.092,.073,.156),vec3(.29,.158,.143),crownSky)*skyBias*(.46+.54*crownSky);
    paper+=vec3(.032,.034,.062)*satinArc*bounce*clear;
    paper+=glaze*.054*exp(-55.*(angle-.21)*(angle-.21))*clear;
   #endif
   #ifdef DARK_ROOT
    if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
      vec2 fc=vec2(local.x-.185*local.y*sign(local.x)-.037*local.z,local.y);
      float flick=noise(fc*vec2(1.884,.163)+.65*stripe)-.5;
      float thin=noise(fc*vec2(3.618,.347)+flick*2.02)-.5;
      float detail=1.-smoothstep(.39,1.28,length(fwidth(fc)));
      float surface=1.-step(-.51,D.w);
      vec3 brushed=mix(shaved*fill,accent*key,.42+.24*light);
      paper=mix(paper,brushed,.33*surface);
      paper+=vec3(.142,.066,.071)*(.86*flick+.66*thin)*detail*surface;
      paper+=vec3(.136,.07,.068)*detail*comb;
      paper+=vec3(.203,.069,.063)*exp(-pow(abs((angle+.169+flick*.17)/.111),2.))*detail*clear*(.482+fineStr);
      paper+=glaze*.063*detail*band(x-.017-.149*sin(t*7.+6.1*seed),.014)*clear;
    }
   #endif
   #ifdef SILK_HAIR
    float beamSilk=local.y-57.+.0022*local.x*local.x-.199*local.z;
    float satin=exp(-pow(abs(beamSilk+9.*comb)/10.57,2.));
    paper+=glaze*.154*clear*satin*(.62+comb+.17*stripe);
    line*=.692;
   #endif
   if(D.w>1.22&&D.w<1.49)line*=.083;
   #ifndef WHITE_HAIR
    line*=.54+.46*(1.-smoothstep(-31.,62.,local.y));
    line*=1.-.61*crown*pow(1.-clamp(abs(dot(eye,sphere)),0.,1.),2.68);
    paper+=vec3(.021,.018,.038)*smoothstep(-72.,53.,local.y)*clear;
   #endif
   #ifdef ROSE_HAIR
    #ifndef DARK_ROOT
     // Adhered water bridges a few fibres in the same moving lock.
     float goldLight=smoothstep(106.41,106.81,clock)*(1.-smoothstep(109.384,109.5,clock));
     float field=local.y+.0034*local.x*local.x-.18*local.z-.131*local.x;
     float beamFold=exp(-pow(abs((field-76.+3.61*comb)/11.49),2.));
     vec3 dyeGroup=mix(accent*fill,base*key,smoothstep(-.128,.234,facing));
     paper=mix(paper,dyeGroup,.235*goldLight*clear);
     paper+=goldLight*glaze*key*beamFold*clear*(.128+.094*comb);
     float rain=smoothstep(65.59,66.74,clock)*(1.-smoothstep(71.82,72.03,clock));
     float clump=smoothstep(.09,.68,.305+comb*1.047+.063*cos(x*6.+seed*12.));
     float anis=.95*exp(-bend*bend*103.)+.62*exp(-pow(abs(bend+.156)*14.,2.));
     float oil=band(.404+.115*sin(seed*15.+x*2.)-t,.052)*clear;
     paper*=1.-rain*(.109+.092*cap+.181*clump-.056*fineStr);
     paper+=rain*vec3(.59,.751,.99)*(.197*anis*(.29+.71*light)*clump+.133*oil*clump);
     paper+=rain*vec3(.46,.78,.934)*.109*rimLight*clump;
    #endif
   #endif
   paper=mix(paper,ink,min(1.,line));
   // Layer 2: double-sided vermilion silk on the same joint palette.
   if(D.w>1.5){
     float silk=.14+.61*light+.19*face;
     paper=mix(vec3(.35,.025,.058)*fill,vec3(.98,.173,.188)*key,silk);
     paper+=vec3(.97,.43,.18)*band(abs(x)-.77,.037);
     paper=mix(paper,ink,edge*.68);
   }
   vec3 beam=magnet-world;
   float radius=length(beam);
   vec3 col=power*paper+returnFromWells(n,world)*(.81+.17*abs(dot(n,eye)))+nova*(.046+(.38+.51*max(0.,dot(n,beam/max(.01,radius))))/(1.+radius*radius*.000019));
   #ifdef DARK_ROOT
   if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
     float rake=pow(max(0.,dot(n,normalize(vec3(-.61,.672,-.414)))),2.33);
     col+=vec3(.197,.156,.349)*rake*(.41+.76*comb)*(.74+.18*sin(4.62*clock));
   }
   #endif
   ${unravel}if(dust>.001||(dust<-.001&&world.x>0.)){ 
     float field=(world.x+world.y*.27)*.00041+.331*noise(world.xy*.011+world.z*.004)+.162*noise(world.xz*.053)+.07*noise(world.yz*.19)+.19;
     if(dust<0.)field+=(600.-1.654*world.x)*.00041;
     if(field<abs(dust))discard;
     float d=(field-abs(dust))/.064;
     col+=vec3(1.59,.74,2.37)*exp(-d*d);
   }
   float valueF=dot(col,vec3(.223,.689,.088));
   col+=vec3(.023,.036,.062)*(.31+.69*(1.-face))*filmFill.x*(1.-smoothstep(.052,.32,valueF));
   col-=filmFill.y*.203*max(vec3(0.),col-.67);
   col+=comb*vec3(.039,.042,.055)*filmFill.w*clear;
   gl_FragColor=vec4(max(col,vec3(0.)),1.);
 }`

// Contact with the cranial ellipsoid is limited to the original clearance:
// roots just *inside* the skin must stay seated, not pop out as the solver starts.
function radial(p){
 const x=p.x/79,y=(p.y-11)/105,z=(p.z+11)/(p.z>0?87:99)
 return Math.sqrt(x*x+y*y+z*z)
}
function guide(curve,n,start,seed,width){
 const nodes=[]
 for(let i=0;i<=n;i++){
  const k=i/n,bind=curve.getPointAt(k)
  const rest=i?bind.distanceTo(nodes[i-1].bind):0
  nodes.push({bind,rest,p:bind.clone(),old:vec(),vel:vec(),stageVelocity:vec(),inertia:vec(),
    axis:i?bind.clone().sub(nodes[i-1].bind).normalize():vec(),weight:k*(.17+.83*k),radius:min(1.015,radial(bind)-.003)})
 }
 const length=curve.getLength()
 const omega=sat(45-length*.093,12,41)*(.92+.14*seed)*(.89+.11*sat(width/12))
 return {nodes,start,omega,phase:seed*tau}
}

function dynamics(mesh,styles,palette,pose){
 const values=palette.image.data,prev=new T.Matrix4(),inverse=new T.Matrix3()
 const gravity=vec(),delta=vec(),t0=vec(),t1=vec(),rotation=new T.Quaternion()
 const force=vec(),headSpeed=vec(),temp=vec(),anchorWave=vec(),returnWave=vec()
 let last=null,active=null,previousDt=0
 function headMotion(chains,world,dt,reset){
  inverse.setFromMatrix4(world).invert()
  gravity.set(0,-1,0).applyMatrix3(inverse).setLength(9810)
  for(const chain of chains)for(const a of chain.nodes){
   if(reset){
    a.p.copy(a.bind);a.vel.setScalar(0)
    a.inertia.setScalar(0);a.stageVelocity.setScalar(0)
    continue
   }
   // Acceleration at each bind point includes rotation around the neck,
   // not just translation at the centre of the head.
   headSpeed.copy(a.bind).applyMatrix4(world)
    .sub(temp.copy(a.bind).applyMatrix4(prev)).multiplyScalar(1/dt)
   a.inertia.copy(a.stageVelocity).sub(headSpeed)
    .multiplyScalar(2/(dt+previousDt)).applyMatrix3(inverse).clampLength(0,44000)
   a.stageVelocity.copy(headSpeed)
  }
  prev.copy(world)
  previousDt=dt
 }
 function substep(chain,h,time,wind,impulse){
  const {nodes,omega,phase}=chain,N=nodes.length-1
  const tip=nodes[N].bind
  const gust=sin(3.9*time+.015*tip.z)+.32*cos(7.5*time+.021*tip.x+phase)
  const lift=sin(time*5.1+.014*tip.y+phase*.24)
  force.set(wind*(6700+4100*gust)+950*gust,abs(wind)*(1950+1030*lift),wind*2450*lift-impulse*14500)
  if(time>=98.25&&time<98.86){
    anchorWave.copy(tip).applyMatrix4(prev)
    force.addScaledVector(pressureAt(time,anchorWave,returnWave).applyMatrix3(inverse),.596)
  }
  force.addScaledVector(gravity,.52)
  for(let i=1;i<=N;i++){
   const a=nodes[i],k=omega*(1.29-.29*a.weight)
   a.old.copy(a.p)
   delta.subVectors(a.bind,a.p).multiplyScalar(k*k)
    .addScaledVector(force,a.weight).addScaledVector(a.inertia,a.weight*.67)
   a.vel.addScaledVector(delta,h).multiplyScalar(1/(1+1.12*k*h))
   a.p.addScaledVector(a.vel,h)
  }
  // Position-based, root-to-tip inextensibility. Three contact projections
  // let the outer joints follow an earlier correction along the strand.
  for(let iter=0;iter<3;iter++)for(let i=1;i<=N;i++){
   const a=nodes[i],parent=nodes[i-1].p
   const r=radial(a.p)
   if(r<a.radius&&r>1e-6){
    const s=a.radius/r
    a.p.set(a.p.x*s,(a.p.y-11)*s+11,(a.p.z+11)*s-11)
   }
   if(a.p.y< -68&&a.p.y> -250){
    const d=Math.hypot(a.p.x,a.p.z)
    if(d<59&&d>1e-6){a.p.x*=59/d;a.p.z*=59/d}
   }
   delta.subVectors(a.p,parent).setLength(a.rest)
   // Cone-limited guide bend. Without a bound a short arched tip can
   // reverse along its bind direction under acceleration, exposing holes.
   const cap=.491+.237*(1.-a.weight)
   const projection=delta.dot(a.axis)/a.rest
   if(projection<cap){
    delta.addScaledVector(a.axis,-a.rest*projection)
    if(delta.lengthSq()<1e-12)delta.copy(a.axis).multiplyScalar(a.rest)
    else delta.setLength(a.rest*Math.sqrt(1-cap*cap)).addScaledVector(a.axis,cap*a.rest)
   }
   a.p.copy(parent).add(delta)
  }
  for(let i=1;i<=N;i++){
   const a=nodes[i]
   a.vel.subVectors(a.p,a.old).multiplyScalar(1/h)
  }
 }
 function write(chain){
  const {nodes,start,sub}=chain
  for(let i=1;i<nodes.length;i++){
   const a=nodes[i],before=nodes[i-1],after=nodes[min(i+1,nodes.length-1)]
   const j=(start+sub*i)*8
   t0.subVectors(after.bind,before.bind).normalize()
   t1.subVectors(after.p,before.p).normalize()
   rotation.setFromUnitVectors(t0,t1).toArray(values,j)
   delta.copy(a.bind).applyQuaternion(rotation)
   temp.subVectors(a.p,delta).toArray(values,j+4)
  }
  complete(chain,values)
 }
 function simulate(time){
  if(!Number.isFinite(time))throw Error('Hair: expected finite simulation time')
  const style=styles[Number(styles.length>1&&pose.blindfold?.value>=.5)]
  if(active===style&&last===time)return
  const dt=time-last,world=mesh.matrixWorld
  const reset=active!==style||dt<=0||dt>.18||newBlocking(last,time)
  if(active!==style)mesh.geometry.setDrawRange(style.offset,style.count)
  active=style;last=time
  const duration=reset?.25:dt
  const steps=Math.ceil(duration*120-1e-7)||1,h=duration/steps
  const wind=sat(pose.wind?.value||0,-5,5),impulse=sat(pose.impulse?.value||0,-3,3)
  headMotion(style.chains,world,h*steps,reset)
  for(const chain of style.chains){
   for(let i=0;i<steps;i++)substep(chain,h,time-(steps-1-i)*h,wind,impulse)
   write(chain)
  }
  palette.needsUpdate=true
 }
 mesh.userData.simulate=simulate
 mesh.userData.witness=()=>{
  if(!active)throw Error('Inactive guide palette on visible head')
  let n=0,least=1,energy=0
  for(const {start,nodes,sub} of active.chains){
   for(let i=1;i<nodes.length;i++){
    const j=(start+sub*i)*8
    const a=values[j],b=values[j+1],c=values[j+2],d=values[j+3]
    const q=a*a+b*b+c*c+d*d
    if(!(Math.abs(1-q)<.0001)||!Number.isFinite(values[j+4]+values[j+5]+values[j+6]))
     throw Error('Non-rigid hair joint '+(j>>3))
    ++n;least=Math.min(least,Math.abs(d))
    energy+=nodes[i].vel.lengthSq()
   }
  }
  if(!Number.isFinite(energy)||n===0)throw Error('Bad hair dynamics')
  return [n,Math.acos(least)*360/Math.PI,energy]
 }
 mesh.userData.reset=()=>{active=null;last=null}
}

import {scalpPoint} from './coals.js'
export function groom(root,m,pose,compact=false){
 const quilt=new Quilt(),bones=[],styles=[],axes=[]
 let next=1 // Joint zero is the undeformed scalp.
 for(const lifted of m.bang?[false,true]:[false]){
  const offset=quilt.I.length,chains=[],R=random(1288)
  const close=m.blond||m.suk||m.crop
  quilt.patch(m.suk?224:84,28,(u,t)=>{
   if(m.suk){bones.push(0);axes.push(0,1,0);return [scalpPoint((u-.5)*tau,t),[0,t,.4,-3]]}
   const a=(u-.5)*tau,b=abs(a)
   const cut=57-43*ease(.55,1.34,b)-61*ease(1.55,2.9,b)+2.7*sin(a*16)
   const k=Math.asin((cut-13)/108),q=k+(PI*.5-.001-k)*t
   const rx=m.f?85:79
   const p=vec(rx*sin(a)*cos(q),13+108*sin(q),-10+(94+14*ease(1.3,2.1,b))*cos(a)*cos(q))
   bones.push(0);axes.push(0,1,0)
   return [p,[0,t,.4,close?-3:-2]]
  })
  locks(m,lifted,(path,width,{axis,depth=.48,tail=.43,layer=0})=>{
   const curve=new T.CatmullRomCurve3(path.map(v))
   const links=Math.ceil(sat(curve.getLength()/34,3,12))
   const seed=layer===.413?.17+.79*abs(sin(path[0][0]*12.647+path[0][2])):R()
   const falling=m.crop&&layer===.227
   const pearl=m.crop&&layer>=0&&layer<=1&&path[0][2]>12
   const sub=!compact&&pearl?5:1
   const segments=links*(compact?2:pearl?15:width<2.5?10:falling?9:m.miko?7:m.suk?8:5),start=next
   const chain=guide(curve,links,start,seed,width)
   // Split tips yield more readily than the heavy supporting locks.
   if(layer>=0&&(m.bang||m.suk||m.crop))chain.omega*=width<8?.74:.94
   materialize(chain,curve,sub)
   chains.push(chain);next+=sub*links+1
   let edge=v(axis)
   const frames=[]
   for(let j=0;j<=segments;j++){
    const t=j/segments,p=curve.getPointAt(t),d=curve.getTangentAt(t)
    if(abs(d.dot(edge.clone().normalize()))>.997)edge=abs(d.y)<.8?vec(0,1,0):vec(0,0,1)
    edge.addScaledVector(d,-d.dot(edge)).normalize()
    const e=edge.clone().applyAxisAngle(d,(seed-.5)*.48*t),q=d.clone().cross(e)
    const f=sat((t-tail)/(1-tail))
    const w=width*(.61+.39*ease(0,.31,t))*(1-.999*f*(1.23-.23*f))
    frames.push({p,e,q,w,d})
   }
   // Lenticular ribbons with a wide paint face, a recessed under-face and
   // asymmetric, knife-thin edges. Both surfaces share a sharp, closed seam.
   for(const side of [-1,1])quilt.patch(compact?4:pearl?11:7,segments,(u,t,i,j)=>{
    const {p,e,q,w}=frames[j],x=2*u-1
    const ridge=(1-x*x)*(1+.27*x*(seed-.5)+.064*sin(7*t+11*seed+2*x))
    const vertex=p.clone().addScaledVector(e,x*w).addScaledVector(q,side*w*depth*ridge)
    bones.push(start+t*links*sub);frames[j].d.toArray(axes,axes.length)
    return [vertex,[x,t,seed,layer]]
   },side<0)
   // A lifted filament leaves the side of the same moving lock, then
   // rejoins it or misses the tip. No extra random draws affect the rig.
   if(!compact && layer>=0 && layer<1.5 && width>4.6 && seed>.19){
    const sign=sin(64.9*seed)>0?1:-1
    for(let h=0;h<(falling?1:seed>.67?2:1);h++){
     const dir=h?-sign:sign,whisk=(layer===1?1.7:2.9)*(1.37+cos(seed*60+h))
     quilt.patch(2,segments,(u,t,i,j)=>{
       const {p,e,q,w}=frames[j]
       const open=ease(.115+.12*seed,.75,t),bow=sin(PI*t)
       const radius=(falling?.329+.22*seed:.139+.19*seed)*(.28+.72*bow)*(1.-.969*t*t)
       const spread=dir*(w*(.56+.45*open)+(falling?.51:1)*whisk*open*(.86*bow+.63*t*t))
       const crest=(q.dot(p)>0?1:-1)*open*(.32+2.1*bow)
       const vert=p.clone().addScaledVector(e,spread+(2*u-1)*radius).addScaledVector(q,crest)
       bones.push(start+t*links*sub);frames[j].d.toArray(axes,axes.length)
       return [vert,[u*2-1,t,seed,1.31]]
     })
    }
   }
  })
  styles.push({chains,offset,count:quilt.I.length-offset})
 }
 const buffer=new Float32Array(8*(next+1))
 for(let j=3;j<buffer.length;j+=8)buffer[j]=1
 const palette=new T.DataTexture(buffer,2,next+1,T.RGBAFormat,T.FloatType)
 palette.needsUpdate=true
 const mat=new T.ShaderMaterial({
  vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
  defines:m.bang?{WHITE_HAIR:1}:m.suk?{ROSE_HAIR:1,DARK_ROOT:1}:m.crop?{ROSE_HAIR:1}:m.miko?{SILK_HAIR:1}:{},
  uniforms:{...sun,palette:{value:palette},base:{value:rgb(m.hair)},accent:{value:rgb(m.tint)},
    glaze:{value:rgb(m.shine)},shaved:{value:rgb(m.blond?'#a88353':m.bang?'#b4b6d3':'#432635')}}
 })
 const out=quilt.mesh(root,mat)
 data(out.geometry,'bone',bones,1)
 if(axes.length!==3*bones.length)throw Error('Strand frame alignment')
 data(out.geometry,'strandAxis',axes)
 out.geometry.setDrawRange(styles[0].offset,styles[0].count)
 out.frustumCulled=false
 out.geometry.addEventListener('dispose',()=>palette.dispose())
 dynamics(out,styles,palette,pose)
 return out
}
