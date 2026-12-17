import {T,vec,group,ell,sat,PI,tau,mix,sin,cos,ease,Quilt,alignLeg,abs,profile,pulse} from './math.js'
import {saddle} from './saddle.js'
import {Pelt,section,darkHide,tendril,spinalCoat} from './pelt.js'
import {material} from './surface.js'
import {bend} from './dynamics.js'
import {feet,gait,toeHeight,toeCenter,gate,launch} from './gait.js'
export {stride} from './gait.js'

const claw=material('#716455',`
 float horn=sin(16.*st.x+.38*sin(3.1416*st.y))*.082;
 float vein=.086*noise(vec2(35.*st.x,2.4*st.y));
 col=mix(vec3(.103,.106,.142)*fill,base*key,.63*soft+.19*stepLight);
 col*=.4+.49*smoothstep(.16,.93,st.y)+horn+vein;
 col+=key*(.084*shine+.063*powc(spec,13.))+.132*shineEdge;
 col*=.869+.064*H((st.y-.816)/.31);
 `)
const pad=material('#0d0f16','col=base*(.54+soft)+vec3(.023)*(noise(local.xz*53.)+.6*edge);')
const centerZ=-3.63

function paw(parent,leg,fur){
 const {side,scale}=leg
 const base=group(parent),pelt=new Pelt(base,fur,1811+side),{r}=pelt,talons=new Quilt()
 // Offsets of the heel cushion and digital pads give both an analytic
 // contact plane and a real, broad sole there. The coat ends above it.
 const palm=section([[-.291,-.119,.127,.029],[-.161,-.206,.275,.214],[.029,-.214,.301,.295],
  [.181,-.211,.249,.323],[.337,-.162,.142,.311],[.49,-.109,-.018,.142],[.528,-.082,-.067,.015]])
 palm.skin(base,darkHide,21,28)
 ell(base,pad,0,-.176,toeCenter,.273,.10,.292,20)
 const digits=new Quilt()
 for(let i=0;i<4;i++){
   const x=.179*(i-1.5),z=.45-1.86*x*x-.032*x*side+.011*sin(4.94*i+side)
   const u=abs(x),w=.107-.061*u,fan=.569*x
   const toe=section([[-.251,-.084,.024,.023],[-.078,-.201,.162-.15*u,.936*w],
    [.046,-.215,.151-.26*u,w],[.14,-.201,.088-.18*u,.842*w],[.216,-.144,-.041,.499*w],
    [.231,-.111,-.097,.012]])
   const digit=(h,a)=>{
     const p=toe.surface(h,a)
     return vec(x+p.x+fan*h,p.y,z+h)
   }
   digits.patch(16,17,(t,h)=>[digit(mix(-.251,.231,h),t*tau)])
   ell(base,pad,x,-.19,z+.022,.086,.086,.134,16)
   const length=.284+.024*sin(1.9*i+side*2.8)-u*.047
   tendril(talons,[x*1.064,-.05,z+.128],[x*1.147,-.034,z+.73*length],
       [x*1.217,-.203+.018*cos(i),z+length],.043,.051,.799)
   for(let j=0;j<63;j++){
     const a=r(-1.67,1.67),n=vec(sin(a),cos(a),.184)
     const p=digit(r(-.146,.054),a)
     pelt.comb(p,vec(x*.093,-.038,r(.064,.145)),n,r(.006,.027),r(.026,.159),.019,3)
   }
 }
 for(let j=0;j<137;j++){
   const a=r(-1.8,1.8)
   const n=vec(sin(a),cos(a),.05),p=palm.surface(r(-.149,.158),a)
   pelt.comb(p,vec(n.x*.078,-.066,r(.141,.286)),n,r(.012,.046),r(.021,.116),.031)
 }
 digits.mesh(base,darkHide);talons.mesh(base,claw);pelt.finish()
 base.scale.setScalar(scale)
 return base
}

// Cross sections in bone space: axial fraction, half breadth, sagittal
// depth and sweep toward local +Z (caudal on a vertical leg). Joining the
// bellies directly to the joint avoids a row of spherical articulations.
const anatomy={
 blade:[[-.19,.02,.03,0],[.03,.24,.38,.02],[.31,.344,.557,.025],[.66,.389,.601,.02],[.93,.338,.423,0],[1.22,.159,.212,0],[1.31,.01,.01,0]],
 fore:[[-.28,.026,.036,-.045],[-.04,.349,.477,0],[.23,.426,.586,.087],[.49,.387,.51,.087],[.74,.285,.349,.059],[1,.238,.253,.023],[1.16,.018,.026,0]],
 haunch:[[-.41,.031,.052,.08],[-.13,.384,.624,.048],[.15,.474,.762,.144],[.38,.455,.687,.132],[.64,.335,.512,.093],[.9,.267,.315,.012],[1.11,.165,.218,0],[1.19,.01,.01,0]],
 radius:[[-.16,.01,.023,0],[.02,.235,.276,.023],[.22,.246,.305,.035],[.55,.169,.194,.015],[.8,.131,.154,-.018],[1,.169,.191,.004],[1.12,.013,.022,0]],
 shin:[[-.15,.021,.045,0],[0,.273,.327,.013],[.236,.297,.415,.047],[.449,.231,.324,.05],[.74,.147,.187,.027],[.98,.145,.204,.029],[1.133,.026,.034,.015]],
 pastern:[[-.204,.021,.04,.037],[.013,.17,.21,.04],[.316,.142,.151,.019],[.584,.126,.143,0],[.909,.175,.202,-.011],[1.09,.144,.161,0],[1.18,.031,.039,0]]
}
const muscle=material('#141a25',`
 float cut=H((st.x-.21-.095*st.y)/.028)+H((st.x-.72+.094*st.y)/.032);
 float shineBand=H((st.x-.158-.091*st.y)/.045)+H((st.x-.77+.06*st.y)/.048);
 float sweep=sin(st.x*81.+5.*st.y);
 float lit=smoothstep(.084,.512,e+.036*sweep);
 col=mix(vec3(.041,.054,.077)*fill,base*key*1.24,.47*soft+.53*lit);
 float comb=st.x*132.+3.9*sin(4.*st.y+st.x*19.)+.93*sin(31.2*st.x);
 float fiber=(noise(vec2(comb,7.*st.y))-.5)*(1.-smoothstep(1.,3.6,fwidth(comb)));
 float nap=noise(vec2(62.*st.x+1.84*st.y,3.7*st.y));
 col+=vec3(.021,.033,.055)*soft*shineBand*key+.131*shineEdge+.051*fiber;
 col*=.873+.207*nap;
 col*=.98+.02*sweep-.29*cut*H((st.y-.52)/.29);
 col*=.67+.33*smoothstep(.04,.52,st.y);
 `)
function segment(parent,fur,kind,seed){
 const g=group(parent),coat=new Pelt(g,fur,seed),{r}=coat,rows=anatomy[kind]
 const curve=i=>profile(rows.map(k=>[k[0],k[i]]))
 const rx=curve(1),rz=curve(2),bow=curve(3)
 const broad=kind==='blade'||kind==='haunch'||kind==='fore'
 const muscleDepth=kind==='blade'?.872:kind==='fore'?.918:kind==='haunch'?.931:1
 const slim=kind==='pastern'
 function on(t,a){
   const tendon=1+(broad?.083:.046)*sin(3*a-.91*t)*sin(PI*t)
   return vec(rx(t)*sin(a)*tendon*muscleDepth,t,rz(t)*cos(a)*tendon*muscleDepth+bow(t))
 }
 new Quilt().patch(40,31,(u,t)=>[on(mix(rows[0][0],rows.at(-1)[0],t),u*tau)]).mesh(g,muscle)
 for(let i=0;i<(broad?498:slim?211:322);i++){
   const a=r(0,tau),n=vec(sin(a),0,cos(a)),t=r(.028,.93)
   const p=on(t,a),length=r(.126,.307)*(slim?.457:1)
   const fringe=ease(-.28,.92,n.z)*(broad?.745:.379)
   const fan=kind==='haunch'||kind==='blade'?
      (.71*ease(.74,.07,t)+.158)*(.81+.23*sin(a+t*5.63)):0
   const sweep=(kind==='haunch'?.32:kind==='blade'?.41:.082)*sin(a-3.72*t)
   const d=vec((n.x*.26+sweep)*length,length*1.036,length*(fringe+.084*n.z+.87*sweep))
   d.z+=length*fan
   d.addScaledVector(n,r(.002,.024))
   p.addScaledVector(n,r(-.004,.011))
   if(i%19===0&&broad)coat.tuft(p,d,n,r(.034,.068),r(.016,.091),3,.024)
   else coat.comb(p,d,n,r(.007,.028)*(slim?.751:1.156),r(.011,.095),r(.012,.031),5)
 }
 if(broad){
   // Feather the convex cap into the body instead of exposing a smooth
   // rotating dome as the blade protracts or the thigh folds underneath.
   const start=kind==='haunch'?-.298:kind==='blade'?-.111:-.153
   for(let j=0;j<36;j++){
     const a=tau*(j+r(-.41,.41))/12,t=start+Math.floor(j/12)*.085
     const p=on(t,a),n=vec(sin(a),-.236,cos(a)).normalize()
     const d=vec(n.x*r(.036,.096),r(.247,.398),n.z*.116+.076+(kind==='blade'?.179:.023))
     coat.tuft(p,d,n,r(.041,.092),r(.017,.098),2,.036)
   }
 }
 if(!slim){
   const tiers=broad?5:2
   for(let j=0;j<tiers;j++)for(let k=0;k<13;k++){
     const a=tau*(k+.359*j+r(-.369,.369))/13
     const t=.026+.168*j+r(-.058,.071),p=on(t,a),n=vec(sin(a),0,cos(a))
     const drape=(kind==='blade'||kind==='haunch'?.168:.071)+.112*cos(6*t+.83*a)
     const d=vec(.041*n.x,r(.215,.386),n.z*.061+drape*(.4+.6*n.z))
     coat.tuft(p,d,n,r(.026,.073)*(broad?.962:.72),r(.014,.088),3,r(.019,.049))
   }
 }
 coat.finish()
 return g
}

// Smooth one-sided limit, avoiding the velocity spike of a hard IK clamp.
function excess(x,transition=.092){
 return x<=-transition?0:x>=transition?x:(x+transition)**2/(4*transition)
}

function limb(body,fur,leg){
 const {side:s,rear,rootZ}=leg,seed=rear?553:143
 const blade=rear?null:segment(body,fur,'blade',seed+s)
 const thigh=segment(body,fur,rear?'haunch':'fore',seed+21+s)
 const calf=segment(body,fur,rear?'shin':'radius',seed+42+s)
 const wrist=segment(body,fur,'pastern',seed+63+s),foot=paw(body,leg,fur)
 calf.scale.x=rear?.953:1.032;calf.scale.z=rear?.94:1.008
 wrist.scale.x=rear?1.013:1.18;wrist.scale.z=rear?1.02:1.154
 const hip=vec(),to=vec(),hock=vec(),axis=vec(),pole=vec(),temp=vec(),fallback=vec(s*.11,0,rear?1:-1)
 const lengths=rear?[1.397,1.431,1.117]:[1.252,1.378,.663]
 const [upper,lower,pastern]=lengths
 const sample={a:0,stance:false,foot,load:0}
 function move(t,cycles,run,flight,compression,trunk,brace,traveling){
   const {a,h,swing,reach,lockY,grounded,rest,width,scale,path}=gait(t,cycles,run,flight,traveling,leg)
   const lift=swing*(rear?.833:.958)*(1-.36*compression)
   const curl=(rear?.526:.841)*swing*(1-gate(.423,.786,h))
   const open=gate(.51,.91,h)*swing
   to.set(s*(width+swing*.113),toeHeight*scale+lift+curl*.283,
     rest+path)
   const stagger=s*(.182-.079*brace)
   to.lerp(temp.set(s*(rear?.758:.889),rear?1.146+.777*brace+.134*s:2.219+.353*brace+.154*s,
     rootZ+(rear?-1.976+brace*1.082:2.614-.708*brace)+stagger),reach)
   to.y-=lockY

   const drive=run*(1-flight),press=drive*(.5+.5*cos(tau*(a-.137)))**5
   // The blade carries the advancing humerus. Protraction follows actual
   // stride, including the collecting step at the start, not elapsed time.
   const sweep=rear?.173*(to.z-rest):.328*(to.z-rest)-.149*compression-.391*reach
   hip.set(s*((rear?.622:.748)+.056*press),-.041-.136*press-.046*compression,
      rootZ-centerZ+sweep)
   hip.applyQuaternion(trunk.quaternion).add(trunk.position)
   axis.subVectors(to,hip)
   const len=axis.length()
   const glide=excess(len-(upper+lower+pastern-.146),.164)
   hip.addScaledVector(axis,glide/Math.max(.001,len))
   if(blade){
     const withers=temp.set(s*(.608+.026*press),.723-.063*press,
         -2.251-centerZ+.43*sweep)
     withers.applyQuaternion(trunk.quaternion).add(trunk.position)
     alignLeg(blade,withers,hip)
     blade.scale.x=1.013+.096*press
   }
   // Fixed metacarpal length. Rotate the pastern into the reachable cone
   // of the other two bones *before* solving the elbow. This prevents a
   // stretched wrist and a pop where a running paw hits full extension.
   const dx=-s*.041,dy=hip.y-to.y,dz=to.z-hip.z
   const R=Math.sqrt(pastern*pastern-dx*dx),D=Math.max(.001,Math.hypot(dy,dz))
   const limit=(upper+lower-.065)**2-(hip.x-to.x-dx)**2
   const cone=Math.acos(sat((D*D+R*R-limit)/(2*D*R),-1,1))
   const driveOff=rear&&traveling?gate(launch-.04,launch+.147,t)*gate(launch+.64,launch+.486,t):0
   const goal=mix((rear?.631:.145)+.213*dz-.273*curl,rear?-.674:1.183,1-(1-reach)*(1-.796*driveOff))
   const center=Math.atan2(dz,dy)
   const angle=goal-excess(goal-center-cone,.146)+excess(center-goal-cone,.146)
   hock.set(dx,R*cos(angle),-R*sin(angle)).add(to)
   axis.subVectors(hock,hip)
   pole.set(1,0,0).cross(axis).normalize().multiplyScalar(rear?-1:1)
   pole.x=.061*s
   const knee=bend(hip,hock,temp.copy(hip).add(pole),upper,lower,fallback)
   alignLeg(thigh,hip,knee);alignLeg(calf,knee,hock);alignLeg(wrist,hock,to)
   thigh.scale.x=(rear?.953:.978)+.085*press+.028*compression
   thigh.scale.z=.963+.04*press
   foot.position.copy(to)
   foot.scale.set(scale*(1+.081*press),scale,scale)
   foot.rotation.set(mix(curl-.316*open,rear?.502:.039-.176*brace,reach),
      s*(.037+.088*lift*(1-reach)),-.139*lift*s*(1-reach))
   sample.a=a;sample.stance=grounded&&(traveling||run===0)
   sample.load=press;sample.glide=glide
   return sample
 }
 return {move,foot,blade,thigh,calf,wrist,lengths}
}

function ribcage(trunk,coat,spine){
 const {hide,fur}=spinalCoat(coat,spine)
 const torso=section([[-6.72,-.073,.039,.047],[-6.5,-.473,.594,.542],[-5.96,-.773,.884,.811],
  [-5.44,-.747,.919,.751],[-4.7,-.464,.851,.575],[-4.162,-.469,.833,.599],
  [-3.094,-.889,.954,.813],[-2.171,-1.014,1.041,.879],[-1.589,-.972,.976,.828],
  [-.926,-.636,.632,.576],[-.691,-.247,.164,.219],[-.603,-.078,-.023,.029]])
 const ribs=(p)=>{
   const x=abs(p.x),z=p.z
   const flank=pulse(z,-3.43,.783)*pulse(p.y,-.15,.65)
   const lat=pulse(z+.71*p.y,-2.886,.358)*pulse(p.y,.14,.69)
   p.x*=1+.116*lat+.028*flank*sin(14*z+7*p.y)
   p.y-=.109*pulse(z,-1.557,.721)*pulse(x,0,.381)*ease(0,-.754,p.y)
   return p
 }
 torso.skin(trunk,hide,78,46,ribs)
 const hair=new Pelt(trunk,fur,1817),{r}=hair
 // Shorter nap over the flank and loin leaves room for the tuck-up.
 for(let i=0;i<3248;i++){
   const z=r(-6.49,-.887),a=r(-PI,PI),n=vec(sin(a),cos(a),0)
   const mantle=ease(-3.9,-1.675,z)*ease(-.53,.78,n.y)
   const from=ribs(torso.surface(z,a))
   const brush=.101*pulse(z,-3.27,.94)-.123*pulse(z,-5.198,.732)
   const d=vec(n.x*.075,n.y*(.046+.139*mantle)-.073-brush*abs(n.x),-r(.259,.523)*(.761+mantle))
   hair.comb(from,d,n,r(.015,.064),r(.017,.132),.029+.036*mantle,4)
 }
 for(let j=0;j<14;j++){
   const z=-1.14-.371*j
   for(let k=-5;k<=5;k++){
     const a=.31*k+r(-.1,.1),n=vec(sin(a),cos(a),0),crest=ease(-4.469,-1.854,z)
     const p=ribs(torso.surface(z+r(-.106,.102),a))
     const out=(.065+.197*crest)*(.42+.58*cos(a))
     const d=vec(n.x*out,n.y*out-.093,-r(.427,.874)-.206*crest)
     hair.tuft(p,d,n,r(.077,.148),r(.017,.109),4,.051)
   }
 }
 // A long mantle overlaps the two travelling blade caps from the
 // withers. Its roots ride the thorax and sweep onto the proximal leg.
 for(const s of [-1,1]){
  for(let i=0;i<351;i++){
    const z=r(-2.273,-1.157),a=s*r(.829,1.646)
    const p=ribs(torso.surface(z,a)),n=vec(sin(a),cos(a),0)
    const fall=r(.227,.778),h=r(.017,.1),yaw=r(-.067,.081)
    const d=vec(s*(.267+yaw+cos(a)*.15),-fall,-r(.491,1.148))
    if(i%11===0)hair.tuft(p,d,n,r(.043,.077),h,4,.128)
    else hair.comb(p,d,n,r(.012,.061),h,r(.067,.186),5)
  }
 }
 hair.finish()
 return {torso,fur}
}

function ruff(neck,fur){
 const breast=section([[-1.974,-.466,.376,.261],[-1.662,-.853,.766,.763],[-1.172,-.963,.861,.791],
  [-.732,-.896,.772,.678],[-.276,-.629,.516,.529],[.019,-.402,.26,.365],[.111,-.19,.064,.116]])
 breast.skin(neck,darkHide)
 const mane=new Pelt(neck,fur,8710),{r}=mane
 for(let i=0;i<1356;i++){
   const z=r(-1.673,-.207),a=r(0,tau),n=vec(sin(a),cos(a),.126)
   mane.comb(breast.surface(z,a),vec(n.x*.171,n.y*.231-.161-r(.002,.083),-r(.346,.756)),n,
     r(.021,.079),r(.043,.151),.054,4)
 }
 for(let layer=0;layer<4;layer++){
   for(let k=0;k<23;k++){
     const a=tau*(k+.44*layer+r(-.13,.13))/23,n=vec(sin(a),cos(a),.12)
     const z=-.228-layer*.366+r(-.126,.096)
     const tuck=ease(-.221,-.748,n.y)
     const shoulder=ease(.657,.925,abs(n.x))*ease(-.252,-1.162,z)
     const d=vec(n.x*r(.226,.438),n.y*r(.236,.425)-.121-r(0,.063),-r(.58,1.142))
     d.x*=1-.871*shoulder
     d.z*=1-.42*shoulder
     d.y-=tuck*.112
     if(tuck>0)d.z+=.555*tuck
     const ash=(.209+.081*cos(3*a))*tuck+r(.017,.128)
     mane.tuft(breast.surface(z,a),d,n,r(.093,.183),ash,8,r(.045,.128))
   }
 }
 // A projecting cape of thin wet guard hairs covers the shoulder
 // root and continues into the downward comb of the upper foreleg.
 for(let s of [-1,1])for(let i=0;i<733;i++){
   const z=r(-1.664,-.609),angle=r(1.042,2.07),u=sin(angle),c=cos(angle)
   const p=breast.surface(z,s*angle),n=vec(s*u,c,.133)
   const side=1.-abs(c),down=ease(-.657,-1.619,z),v=r(-.103,.097)
   const d=vec(s*(.197+.217*side+v),-.143-.485*down+.226*c+v,-r(.396,.772))
   mane.comb(p,d,n,r(.009,.056),r(.057,.204),r(.047,.106),5)
 }
 mane.finish()
}

function brush(trunk,fur){
 const tail=[]
 let hinge=group(trunk,0,.319,-6.183)
 for(let j=0;j<7;j++){
    const a=group(hinge,0,0,j?-.534:0),q=new Pelt(a,fur,921+j),{r}=q
    const radius=.135+.174*sin((j+.59)*PI/7)
    ell(a,darkHide,0,0,-.217,radius,radius,.427,16)
    for(let k=0;k<30;k++){
       const w=k*tau/15+(k<15?0:.154),n=vec(sin(w),cos(w),0)
       const p=n.clone().multiplyScalar(radius*.865);p.z=r(-.137,.027)-(k<15?0:.264)
       const flare=j<5?.191:j===5?.068:-.077
       q.tuft(p,vec(n.x*flare,n.y*flare-.06,-r(.535,.935)),n,r(.067,.135),r(.031,.145)+.073*(j/6)**3,3,.057)
    }
    q.finish()
    tail.push(a);hinge=a
 }
 return tail
}

export function quadruped(body,fur){
 const trunk=group(body),skin=group(trunk,0,0,-centerZ),neck=group(body)
 const spine={value:new T.Vector4()}
 const parts=ribcage(skin,fur,spine);ruff(neck,fur)
 const legs=feet.map(leg=>limb(body,fur,leg))
 const flanks=saddle(skin,legs,parts,anatomy.haunch)
 const tail=brush(skin,fur),state=[]
 const droop=[-.538,-.143,-.108,-.039,.062,.134,.188]
 return {legs,trunk,neck,skin,tail,get stance(){return state},update(t,cycles,run,flight,compression,brace,lift,traveling){
    const a=tau*cycles,drive=run*(1-flight)
    // Two opposed mass centres: a forefoot load pitches the withers down
    // and frees the croup; a hind load reverses it. Roll rides the lead leg.
    const weight=drive*cos(a-.816),roll=drive*sin(a-.74)
    const arch=drive*sin(a-.263)
    trunk.position.set(.064*roll,3.214+lift-.443*compression,centerZ+.058*arch)
    trunk.rotation.set(.081*weight+.039*compression-.031*flight,.027*roll,-.054*roll)
    spine.value.set(.073*roll,.176*arch+.118*compression-.139*flight,
        .049*sin(t*3.1)+.031*arch,.034*sin(t*3.1-.662)-.026*arch)
    neck.position.set(.049*roll,3.595+lift-.112*weight-.483*compression,.092*drive)
    neck.rotation.set(.031*sin(3*t)-.063*run+.096*compression+.048*weight,.045*roll,-.034*roll)
    for(let j=0;j<tail.length;j++){
       const part=tail[j],delay=.467*j
       const bend=traveling?run*(1-.35*gate(37.397,37.741,t)):run
       part.rotation.x=mix(droop[j],j===0?-.147:.008,bend)+.062*sin(a-delay)*drive+
         .021*sin(2.78*t-delay)-.048*flight*sin(.22+delay)+.041*brace*cos(delay)
       part.rotation.y=.071*sin(3.54*t-delay)+.064*drive*cos(a-delay-.46)
         +.095*flight*sin(5.6*t-delay)
    }
    for(let i=0;i<legs.length;i++)state[i]=legs[i].move(t,cycles,run,flight,compression,trunk,brace,traveling)
    flanks()
 }}
}
