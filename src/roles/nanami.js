import {T,PI,tau,sin,cos,exp,abs,sat,ease,pulse,vec,Quilt} from '../math.js'
import {material,rgb} from '../surface.js'
export {costume} from '../nanami.js'

// Head-local millimetres. The jaw flares at the angle, not through the cheek.
export const palette={skin:'#f5c6a7',hair:'#e1cb89',tint:'#846336',shine:'#fff4c1',eye:'#435b27',iris:'#ecbf65',brow:'#574328',jaw:1.12,tip:1.18,lid:.842,blond:1}
export const anatomy=[5.7,4.55,4.35,5.9,.42,3.25]

export function sculpt(x,y){
 const a=abs(x)
 // Long straight dorsum, a ledge below the orbit and a break in the
 // cheek plane where the zygomatic arch meets the chewing muscle.
 const h=(u,v,w,d)=>exp(-(((a-u)/w)**2+((y-v)/d)**2))
 return 3.1*h(0,-16,5.9,16)-1.26*h(0,-34,5,5)
   +1.41*h(13,10,8,8)-1.79*h(29,-15,17,4.6)
   -1.54*h(45+.46*(y+40),-39,10.5,18)+1.77*h(48,-58,13,14)
   +2.58*h(22,-83,12,12)+1.96*h(8,-77,15,7)-.72*h(0,-90,4,6)
}

function squareChin(geometry){
 // Broaden the bottom few rows into a short flat menton. Apply the
 // inverse-transpose shear to both sets of welded normals, seam included.
 for(const [p,n] of [['position','normal'],['fold','restN']]){
  const P=geometry.attributes[p],N=geometry.attributes[n],normal=vec()
  for(let i=0;i<P.count;i++){
   const h=P.getY(i)+106
   if(h>22)continue
   const k=.61*exp(-h*h/48),dx=-P.getX(i)*h*k/24
   P.setX(i,P.getX(i)*(1+k))
   normal.fromBufferAttribute(N,i)
   normal.x/=1+k
   normal.y-=dx*normal.x
   normal.normalize()
   N.setXYZ(i,normal.x,normal.y,normal.z)
  }
 }
}

export function lid(e){
 // Weigh down the inner two-thirds; the outer canthus stays sharp.
 const arc=sin(PI*e.u),low=e.low+arc*.48
 const top=low+(e.top-e.low)*(1-arc*(.399-.156*e.u))
 return {...e,top,low,fold:low-1.89*arc+.61*e.u*arc}
}

export function expression(t,e){
 // A step jolts the injured cheek. He clamps down, blinks through
 // the grit, then lets out one uneven breath before the cut outside.
 if(t>=57&&t<59.25){
  const clench=pulse(t,57.96,.218)+.58*pulse(t,58.78,.15)
  const blink=ease(57.83,57.917,t)*ease(58.16,57.96,t)
  const breath=ease(58.066,58.35,t)*ease(58.78,58.45,t)
  const easeOff=ease(58.79,59.25,t)
  const tired=(.135+.19*clench+.089*breath)*(1-easeOff)
  const shut=sat(e.shut||0)
  return {...e,
   shut:shut+(1-shut)*sat(tired+blink),
   anger:sat((e.anger||0)+.112*(e.pain||0)+.187*clench),
   mouth:sat((e.mouth||0)+.279*breath+.051*pulse(t,58.26,.064)),
   pull:sat((e.pull||0)-.45*clench-.73*breath,-1,1),
   brace:sat((e.brace||0)+.326*clench-.262*breath),
   x:(e.x||0)+.89*ease(57.9,58.077,t)*(1-easeOff),
   y:(e.y||0)-1.21*(1-easeOff)-.73*clench}
 }
 // A slight pinch as he takes the time. Release follows the scripted
 // blink; the sea smile takes one more breath to reach the eyes.
 const read=ease(18.09,18.51,t)*ease(20.48,20.29,t)
 const accept=ease(20.31,20.66,t)*ease(21.16,20.98,t)
 const soften=ease(60.36,61.41,t)*ease(63.087,62.44,t)
 const tight=pulse(t,20.13,.18)
 const shut=sat(e.shut||0)
 return {...e,shut:shut+(1-shut)*sat(.128*read+.081*tight+soften),
  anger:(e.anger||0)*(1-.69*accept)+.082*read+.089*tight+.112*(e.pain||0),
  joy:(e.joy||0)*(1-.15*soften),x:(e.x||0)-.51*read,y:(e.y||0)-.77*read+.44*pulse(t,20.25,.16)}
}

// Same two fire frequencies and spatial phase as the ruin-set return.
// Interpolate no new uniforms: the four materials share the world clock.
const firePulse=`
 float emberPower=.825+.129*sin(clock*8.84+world.x*.003)
                      +.046*sin(clock*15.4+world.z*.0017);
`

// The frames cast onto the face in head space. Worn weight and the drop
// of the bridge are separate from the actor's authored eye closure.
export const skinGLSL=`
 float height=p.y+5.7+nanamiOptics.w;
 vec2 lateral=vec2(abs(p.x+headLight.x*10.)-34.,height+headLight.y*10.);
 float lensShade=1.-smoothstep(18.,26.,length(lateral));
 vec3 pen=mix(inkTone,vec3(.28,.124,.11)*key,.37);
 float pocket=p.y+15.6-.0083*(q.x-31.)*(q.x-31.)-.14*(q.x-32.)-1.03*joy;
 float socketCrease=nib(pocket,.58*H((q.x-34.)/16.))*smoothstep(11.,23.,q.x);
 float socketEcho=nib(pocket+3.05-.16*(q.x-39.),.39*H((q.x-44.)/9.));
 float fan=nib(p.y+1.9+.57*(q.x-55.),.48*H((q.x-58.)/6.4));
 float lidPlane=H((pocket-2.5)/5.3)*H((q.x-34.)/20.);
 float compression=nib(q.x-7.3-.52*(p.y-9.),.69*H((p.y-12.)/5.1));
 float temple=nib(q.x-48.+.19*(p.y-36.),.61*H((p.y-42.)/6.5));
 float cutLine=p.y+39.6-.46*(q.x-51.)-.0025*(q.x-51.)*(q.x-51.);
 float cheekPlane=(1.-smoothstep(-1.1,1.1,cutLine))*H((q.x-52.)/13.)*H((p.y+41.)/10.);
 float cheekRule=nib(cutLine,.48*H((q.x-53.)/8.1))*smoothstep(.18,.72,abs(headLight.x-.4*sign(p.x)));
 float noseRule=nib(s-1.34-.181*down,.59*H((p.y+24.)/14.))
   *smoothstep(.04,.37,abs(headLight.x))*smoothstep(-41.,-36.,p.y);
 float nasalFacet=bridge*smoothstep(.05,.49,abs(headLight.x));
 vec3 shade=vec3(.106,.14,.118)*lensShade*nanamiOptics.z
   +vec3(.081,.142,.113)*lidPlane+vec3(.085,.132,.116)*cheekPlane
   +vec3(.11,.166,.134)*nasalFacet;
 col*=1.-shade*face;
 if(clock>=59.25&&clock<66.){
   float hollowN=bell(q,vec2(36.,-31.),vec2(21.,14.));
   col=mix(col,col*.784+vec3(.216,.153,.123),hollowN);
   col+=vec3(.091,.115,.093)*bell(p,vec2(-43.,-47.),vec2(19.,13.));
   float clearN=smoothstep(61.2,61.536,clock)*shut;
   float wetN=H((p.y+8.69+.091*(q.x-40.))/.52)*H((q.x-41.)/9.);
   float dewN=bell(p,vec2(-48.6,-8.76),vec2(1.13,.734));
   col+=clearN*vec3(.42,.65,.71)*(.354*wetN*H((q.x-46.)/5.7)*(.64+.34*sin(p.x*2.21))+.84*dewN);
   float squintN=bell(p,vec2(49.,3.),vec2(23.,16.));
   float handN=smoothstep(60.939,61.137,clock)*(1.-smoothstep(61.206,61.49,clock));
   col*=1.-vec3(.21,.27,.28)*handN*squintN;
 }

 col+=vec3(.023,.016,.012)*H((p.y-36.)/18.)*face*nanamiOptics.x;
 if(clock>=63.&&clock<66.){
   col+=vec3(.024,.118,.174)*smoothstep(.19,.81,-n.y)*H((p.y+84.)/21.)*(.27+.76*edge);
 }
 float dry=.53*socketCrease+.29*socketEcho+(.25+.27*joy)*fan
   +(.13+.62*anger)*compression+.45*temple+.41*cheekRule+.52*noseRule;
 col=mix(col,pen,C(dry)*face);
 // A cut plane under the lower lip and a short pair of pressure marks
 // at the corners travel with the vermilion, including on the exhale.
 float hollow=lower+8.2-.34*x-.34*sin(3.2*x);
 float shadowWidth=1.42*C(1.-powc(q.x/11.,1.65));
 float sublip=nib(hollow,shadowWidth);
 float setLip=nib(lip,.58*(1.-u*u))*bound*(1.-talk);
 float cornerTick=nib(lip-.57+.19*(q.x-wide),.46*H((q.x-wide+.07)/1.39));
 col=mix(col,pen,face*C(.47*sublip+.76*setLip+.47*cornerTick));
 col+=key*face*.047*nib(hollow+2.7,.66*H(p.x/6.8));
 if(clock>=57.&&clock<59.25){
   ${firePulse}
   // Sweat carries soot down the near temple. The breakup is in bind
   // coordinates, and is band-limited so it won't crawl under a push-in.
   float dirtN=noise(.102*uv+vec2(.21*uv.y,.028*uv.x)+19.);
   float crustN=noise(uv*vec2(.322,.19)+4.);
   float fadeN=1.-smoothstep(1.3,3.6,mm);
   float smudgeN=bell(p,vec2(-58.,-25.),vec2(22.,25.))
                +.87*bell(p,vec2(-39.,-65.),vec2(16.,15.))
                +.64*bell(p,vec2(-22.,41.),vec2(34.,14.))
                +.57*bell(p,vec2(29.,-53.),vec2(19.,12.));
   float gritN=.69*dirtN+.31*mix(.5,crustN,fadeN)+.18*mottling*fadeN;
   float powderN=smoothstep(.47,.81,gritN);
   float ashN=face*C(smudgeN*(.078+.492*powderN));
   col=mix(col,vec3(.133,.094,.128)*(.72+.28*soft),ashN);
   // The bottom of the struck socket remains cool even in firelight.
   float tiredN=bell(p,vec2(-43.,-18.),vec2(21.,11.))
                +.66*bell(p,vec2(33.,-19.),vec2(18.,9.));
   col*=1.-face*vec3(.182,.235,.118)*tiredN;
   float swellN=H((cutPath+.91+.76*mottling)/5.05)*cutFade;
   float spentN=face*pain;
   col*=1.-spentN*(vec3(.057,.135,.109)*swellN+
           vec3(.31,.16,.082)*cut*(.38+.62*powderN));
   float bloodEdgeN=nib(cutPath-1.82-.48*mottling,.594*cutFade);
   float edgeBreakN=smoothstep(.195,.816,crustN+.156*warmth);
   col+=spentN*vec3(.468,.237,.134)*bloodEdgeN*edgeBreakN*emberPower;
   // A grazed, pale upper bank over a fine darker groove. One mark
   // crosses each cheek, with different projected lengths at this angle.
   float grooveN=p.y+34.-.37*(p.x+53.)+.39*mottling;
   float spanN=H((p.x+53.)/11.9);
   float grazeN=nib(grooveN,.71*spanN)+.77*scratch;
   float lipN=nib(grooveN-1.31,.66*spanN)
             +nib(p.y+34.81+.53*(p.x-42.),.59*H((p.x-42.)/14.));
   col*=1.-spentN*vec3(.21,.33,.26)*grazeN;
   col+=spentN*vec3(.298,.236,.169)*lipN*(.38+.77*crustN);
   float bounceN=max(0.,dot(n,normalize(vec3(.81,-.41,.36))));
   float hotN=emberPower*bounceN*(1.-.84*lensShade)*face;
   col+=vec3(.113,.043,.009)*hotN*(.84+.32*warmth);
   // Let the dry bottom lip part; no continuous lipstick-like highlight.
   float peelN=nib(lower+2.01,.72*amp)*H((x+.21)/.62)*talk;
   col+=vec3(.74,.52,.36)*peelN*smoothstep(.17,.67,crustN);
 }
`

export const eyeGLSL=`
 // Warm, small iris under the shelf of the brow; take the white off
 // the exposed corners in the oblique watch shot.
 col*=mix(vec3(.79,.714,.718),vec3(.923,.891,.87),1.-corner);
 col*=1.-.17*smoothstep(.41,.75,D.y);
 col+=key*.14*spot*(1.-shut);
 if(clock>=63.&&clock<66.){
   col+=vec3(.091,.066,.029)*smoothstep(63.67,64.3,clock)*H(length(Z));
   float seaN=H((Z.y+.447-.12*Z.x+.086*sin(clock*3.37))/.169)*H((Z.x+.21)/.606);
   float sparkN=H((Z.y-.27)/.14)*H((Z.x+.328+.38*headView.x)/.217);
   col+=(vec3(.121,.327,.476)*seaN+vec3(.647,.861,.96)*sparkN)*(1.-shut);
 }
`

// Cut from an off-centre part above the left brow. Each lock is a
// separate inertial guide; roots fold up out of the scalp, then sweep
// back, rather than tracing horizontal bands across the forehead.
export function groom({lock}){
 const place=(path,w,axis,tail=.54,depth=.48,layer=0)=>lock(path,w,{axis,tail,depth,layer})
 for(const s of [-1,1]){
  // Short back and sides. Splay the ends over the occipital curve and
  // stagger the neckline. Leave room for the temples over both ears.
  for(let i=0;i<8;i++){
   const f=(i+.45)/8,a=s*(1.44+1.71*f)
   const arc=(r,y,turn=0)=>[r*sin(a+s*turn),y,-10+(r+26)*cos(a+s*turn)]
   const finish=7-56*f+4*sin(4*i+s)
   place([[s*14,111,-20],arc(62,80,-.1),arc(79,55-11*f),arc(81,29-30*f,.11),
    arc(76+4*sin(5*i),finish,.19)],16+1.9*cos(i),[cos(a),.1,-sin(a)],.62,.41,i===1||i===4?-1:0)
  }
  const temple=(pts,w,layer=0,tail=.63)=>place(pts.map(([x,y,z])=>[s*x,y,z]),w,[.42,.12,-s],tail,.4,layer)
  temple([[44,69,38],[62,48,41],[71,30,33],[73,12,24],[72,-9,25]],12,-1)
  temple([[32,78,51],[54,68,54],[67,53,44],[74,33,25],[76,13,11]],15,-1)
  temple([[25,101,19],[49,89,24],[66,74,19],[78,54,2],[79,38,-19]],18,-1)
  temple([[39,92,37],[61,77,32],[74,61,24],[83,44,11],[88,28,-9]],12)
  temple([[42,74,41],[62,55,46],[72,34,35],[76,8,23]],10)
  temple([[53,64,37],[70,49,35],[79,24,15],[82,10,-1]],12,-1)
  temple([[51,71,33],[74,58,30],[82,34,10],[85,12,-17]],11)
  temple([[53,66,15],[73,54,13],[83,36,-9],[89,22,-29]],8)
  temple([[70,24,21],[73,14,26],[74,2,24],[72,-8,21]],4)
 }
 // Low, dark roots exposed beneath the raised wave.
 const sweep=(p,w,tail=.59,layer=1)=>place(p,w,[1,-.53,-.51],tail,.47,layer)
 const short=(p,w,tail=.61,layer=1)=>place(p,w,[-1,-.48,-.6],tail,.45,layer)
 sweep([[-24,51,60],[-13,61,71],[16,67,70],[47,60,55],[68,36,35]],13,.66,-1)
 short([[-23,51,62],[-33,60,67],[-50,59,55],[-67,39,36],[-73,11,25]],12,.62,-1)
 sweep([[-22,53,64],[-8,76,77],[13,84,77],[48,65,60],[69,45,44],[81,24,21]],13)
 sweep([[-23,60,62],[-12,91,73],[10,99,68],[52,81,52],[77,55,32],[96,47,19]],16,.48)
 sweep([[-23,70,53],[-18,103,61],[6,111,53],[47,92,37],[75,69,1],[86,43,-29]],15)
 sweep([[-24,86,42],[-22,107,45],[1,117,34],[43,106,17],[69,79,-19],[86,57,-46]],16)
 short([[-22,54,65],[-38,68,72],[-59,54,58],[-72,33,41],[-76,12,20]],11)
 short([[-23,64,63],[-43,78,68],[-61,68,56],[-81,45,26],[-92,38,8]],13)
 short([[-26,72,54],[-38,88,54],[-61,78,36],[-80,56,9],[-87,31,-18]],14)
 short([[-23,84,39],[-33,101,43],[-62,90,24],[-79,69,-3],[-84,49,-28]],14)
 // Carry the part over the crown. These planes fan backwards, not
 // towards the viewer; the intervening shadow stays visible in profile.
 for(let i=0;i<5;i++){
  const z=25-i*18,y=117-1.21*(i-1)**2
  place([[-23,y-14,z],[-8,y+4,z-3],[22,y+6,z-8],[60,90-5*i,z-22],
   [78-4*i,64-7*i,z-39]],14,[0,.3,1],.51,.48)
  place([[-20,y-12,z],[-36,y-3,z-2],[-55,y-18,z-14],[-75,66-6*i,z-32],
   [-79+4*i,43-7*i,z-42]],14,[0,.14,1],.54,.48)
 }
 // An off-axis slip bridges the whorl into the short nape.
 place([[-24,108,-44],[-5,96,-84],[12,68,-112],[10,31,-121],[-6,-13,-118]],
  13,[1,.17,-.24],.46,.37)
 // Looser wet flyaways separate from the two banks of the part.
 sweep([[-23,52,63],[-12,75,81],[1,79,84],[39,66,78],[58,52,57]],2.25,.43)
 sweep([[-24,53,66],[-14,62,78],[-4,64,80],[4,54,78],[7,44,72]],1.54,.51)
 short([[-22,60,65],[-33,79,77],[-59,62,68],[-75,32,39],[-77,22,37]],2.42,.46)
 short([[-25,60,65],[-44,68,77],[-66,53,62],[-70,26,37]],1.45,.54)
 short([[-29,66,63],[-52,76,67],[-71,56,48],[-79,34,37],[-92,27,25]],1.18,.49)
 short([[-23,64,61],[-44,87,72],[-67,64,61],[-82,43,38],[-84,22,36]],1.52,.46)
 short([[-23,51,69],[-39,65,73],[-64,55,63],[-74,24,42],[-84,16,32]],1.01,.51)
 // Fine breaks on the illuminated side and at the edge of the part.
 sweep([[-21,51,65],[-8,74,83],[18,79,81],[44,64,65],[67,40,54]],6.5,.43)
 sweep([[-20,54,65],[-2,68,74],[24,71,70],[42,62,60],[60,44,52]],5.4,.41,-1)
 sweep([[-21,58,66],[-18,89,77],[7,97,78],[42,82,64],[69,58,51],[91,42,30]],6.3,.38)
 sweep([[-22,74,56],[-21,101,66],[6,112,60],[41,99,44],[77,76,19]],4.6)
 short([[-22,52,65],[-35,67,76],[-52,59,68],[-70,26,45]],5.6)
 short([[-24,63,63],[-38,78,73],[-66,61,56],[-90,43,32]],6.3,.41)
 short([[-23,64,59],[-29,86,67],[-50,84,56],[-69,73,39],[-85,55,25]],5.7,.36)
}

// Fine roots grow from the hairline into the wave. Both ends stay
// anchored to the skull; the longer locks above can lift in a gust.
function hairline(root,depth){
 const roots=new Quilt()
 for(const side of [-1,1]){
  const count=side>0?19:10
  for(let i=0;i<count;i++){
   const f=i/count,x=-22+side*f*(side>0?69:30)
   const y=52+4*sin(PI*f)+1.37*sin(5*i)+.91*cos(3.2*i)-3.2*f
   const w=2.56+.82*cos(1.4*i)
   roots.patch(2,4,(u,t)=>{
    const a=x+side*t*(7.6+2.8*sin(3*i))+(2*u-1)*w*(.035+1.33*t)
    const b=y+t*14
    return [vec(a,b,depth(a,b)+.45+8*t),[u,t,sin(7*i),0]]
   })
  }
 }
 roots.mesh(root,material('#66502e',`
  col=base*(.9+.13*D.z)*mix(fill,key,.7);
  col*=.55+.45*smoothstep(.0,.32,D.x);
 `,{defs:{TAGGED:1}}))
}

// Local finish on this actor's private fiber material only. Work before
// the common outline and dust pass, in the moving ribbons' coordinates.
function comb(mat){
 mat.uniforms.shaved.value.copy(rgb('#66502e'))
 const brush=`
   {
    float fore=step(.5,D.w),phase=seed*6.283;
    float flow=x+.14*sin(6.*t+phase)+.066*sin(12.*t+phase*x);
    float strand=flow*18.+phase;
    float fine=1.-smoothstep(.7,3.,fwidth(strand));
    float root=t+.066*abs(x)+.019*sin(2.*strand)*fine+.042*sin(8.*x+phase);
    float low=(1.-smoothstep(.045,.216,root))*fore;
    float roll=band(flow+.55-.68*t,.062+.127*seed)*band(t-.36,.28);
    float glazeLine=band(flow+.23-.45*t,.05)*band(t-.367,.04+.114*seed);
    float shineTip=band(t-.42-.055*sin(3.*flow+phase),.044*abs(cos(7.*flow)));
    float glint=glazeLine+.78*shineTip*band(flow+.21,.61);
    float stroke=band(flow-.21+.31*t,.014+.019*seed)*band(t-.47,.11+.18*seed);
    float shoulder=band(flow+.43-.22*t,.022)*band(t-.77,.16);
    float fiber=.71*sin(strand)+.29*cos(strand*1.51);
    paper=mix(paper,accent*fill,.23*roll*clear);
    paper=mix(paper,shaved*mix(fill,key,.54),low);
    paper*=1.+.072*fiber*clear*fine;
    paper=mix(paper,glaze*key,.73*min(1.,glint)*clear*light*(1.-under));
    paper=mix(paper,ink,clear*(.47*stroke+.34*shoulder));
    line=max(line,fore*edge*(.45+.48*t));
    if(clock>=57.&&clock<59.25){
      ${firePulse}
      // Local fibre coordinates bind ash to a lock, not to the camera.
      float cakedN=noise(vec2(5.6*flow+117.*seed,t*3.41+.57*flow));
      float streakN=smoothstep(.59,.86,cakedN)*clear;
      float rootsN=1.-smoothstep(.02,.35,root);
      float dullN=.068+.167*rootsN+.211*streakN+.068*seed;
      paper=mix(paper,vec3(.173,.087,.116)*fill,dullN);
      float sideN=smoothstep(-.11,.83,dot(n,normalize(vec3(.81,-.41,.36))));
      float curlN=band(t-.353-.081*sin(3.2*flow+phase),.061+.028*seed);
      float sparkN=(.27+.73*cakedN)*curlN*clear;
      paper+=vec3(.327,.161,.049)*emberPower*sideN*(.69*(1.-face)+sparkN);
    }
   }
 `
 mat.fragmentShader=mat.fragmentShader.replace('paper=mix(paper,ink,min(1.,line));',brush+'$&')
}

// x: city light boxes, y: sky and water, z: on face, w: bridge descent.
// Reflect directions in world space so the lights slide over each convex
// lens independently, including the back of the glass during the tumble.
const optics='uniform vec4 nanamiOptics;\n'
function lenses(state){
 const lens=material('#244626',`
  vec3 r=reflect(-v,n);
  float city=nanamiOptics.x,sea=nanamiOptics.y;
  float height=r.y-.21*r.x;
  float border=length(p);
  float fresnel=powc(1.-facing,2.3);
  float cut=mix(height,.56*p.y+.54*height-.19*p.x+.14*p.x*p.x,nanamiOptics.z);
  float grade=max(.009,.64*fwidth(cut));
  float upper=smoothstep(-grade,grade,cut+.016);
  vec3 bottle=base*(.49+.37*key+.14*fill);
  vec3 sky=mix(vec3(.41,.64,.293),vec3(.46,.762,.57),sea)*key;
  col=mix(bottle*(.74+.17*height),sky,(.67+.16*cut-.149*city)*upper);
  // Foreshortened light boxes, broken by the frame of the shop window.
  float pane=r.x+.24*r.y;
  float bars=abs(fract(2.11*pane+.226)-.5);
  float post=.36+.64*smoothstep(.022,.092,bars);
  float strip=height+.082+.36*pane;
  float neon=H((strip+.435)/.117)+.78*H((strip-.388)/.103);
  float window=H((strip-.032)/.22)*smoothstep(-.995,.2,r.x);
  col+=city*post*(vec3(.27,.152,.189)*neon+vec3(.11,.224,.24)*window);
  col+=city*vec3(.36,.173,.219)*H((strip+.47)/.036)*post;
  // The horizon is level in the reflected world. Broken sky glints
  // travel across the water below it instead of rotating with the rim.
  float skyLine=r.y-.103;
  float water=H((skyLine+.117)/.115);
  float ripple=sin(59.*skyLine+2.1*sin(12.*r.x-1.53*clock));
  col+=sea*(vec3(.037,.113,.181)*smoothstep(-.84,.033,-r.y)
       +vec3(.096,.253,.285)*water*(.78+.22*ripple)
       +vec3(.697,.611,.392)*H((r.x+.41)/.128)*H((r.y-.497)/.116)
       +vec3(.25,.32,.337)*H(skyLine/.031)+rim*.082*smoothstep(.1,.44,r.y));
  // Silvered arc at the ground bevel, a hard sun point and its halo.
  float glint=dot(r,L);
  float bevel=H((border-.905)/.034)*(.48+.52*cos(4.*p.y+1.8*p.x));
  col+=rim*(.23*bevel+.24*fresnel)+key*(mix(.29,.112,sea)*powc(glint,12.+36.*sea)+mix(.74,.451,sea)*powc(glint,173.+sea*732.));
  col+=key*.098*H((cut-.44)/.086)*H((p.x+.24)/.54);
  if(clock>=57.&&clock<59.25){
    ${firePulse}
    // Angles in the reflected world, not lens UVs. The two normals
    // sight different gaps between the same blackened piers.
    float azN=atan(r.x,r.z+.000001);
    float pierN=azN*3.37+.084*r.y;
    float bayN=floor(pierN);
    float offN=fract(pierN)-.5;
    float spanN=.077+.166*hash(vec2(bayN,4.));
    float aaN=clamp(.67*fwidth(pierN),.043,.27);
    float gapN=1.-smoothstep(.5-spanN-aaN,.5-spanN+aaN,abs(offN));
    float plumeN=noise(vec2(azN*8.1,r.y*3.7-.89*clock));
    float shelfN=r.y+.187-.109*sin(azN*4.4)-.081*(plumeN-.5);
    float flameN=H(shelfN/(.079+.189*plumeN))*(.29+.71*gapN);
    float coalN=H((shelfN+.057)/.049)*gapN;
    float returnN=H((shelfN+.173)/.112)*gapN*(.27+.73*plumeN);
    // His lowered chin catches a second, dimmer image in the wet road.
    // Use a continuous ground coordinate near the pole of the azimuth.
    vec2 streetN=r.xz/max(.27,-r.y);
    float poolN=noise(streetN*vec2(2.6,1.35)+.0007*world.xz);
    float ledgeN=r.y+.663-.141*(r.x-.24*r.z)+.116*(poolN-.5);
    float floorN=H(ledgeN/.127)*(.28+.72*poolN);
    float fleckN=H((ledgeN+.037)/.041)*smoothstep(.49,.774,poolN);
    float skyN=smoothstep(-.087,.3,r.y);
    vec3 forestN=mix(bottle*vec3(.58,.724,.748),vec3(.305,.462,.287)*key,skyN);
    col=mix(col,forestN,.748);
    col+=emberPower*(vec3(.586,.203,.041)*flameN+
                     vec3(.69,.434,.113)*coalN+vec3(.227,.112,.024)*returnN);
    float filmN=smoothstep(.15,.82,noise(streetN*1.71+world.xy*.011));
    col+=emberPower*(vec3(.311,.137,.039)*floorN+vec3(.26,.187,.098)*fleckN)*(.53+.47*filmN);
    col*=1.-.137*filmN*H((border-.64)/.21);
    // Keep a narrow, eye-independent specular edge on the ground glass.
    col+=vec3(.326,.214,.085)*bevel*emberPower;
    // First sight of the shore: the corneal glint arrives in the
    // glasses before the face swings fully out into the light.
    float lowTide=smoothstep(58.742+.069*r.x,59.184,clock);
    vec3 daylightN=mix(vec3(.029,.298,.31),vec3(.54,.82,.89),smoothstep(-.1,.31,skyLine));
    daylightN+=vec3(.68,.67,.51)*H(skyLine/.073)+water*.133*(.57+.43*ripple);
    col=mix(col,daylightN,lowTide*(.89-.36*border));
  }
  col*=1.-.28*smoothstep(.81,.94,border);
  float tideN=noise(vec2(r.x*12.,r.y*71.-2.*clock)+r.z*14.);
  col+=sea*(vec3(.138,.151,.117)*water*(tideN-.43)+.256*bevel*rim*tideN);
  col-=sea*vec3(.05,.083,.022)*H((r.y-.24)/.32)*(.56+.44*tideN);
  float pinchN=smoothstep(61.016,61.139,clock)*(1.-smoothstep(61.815,61.943,clock));
  if(reflective>.0){
    // The centre placement includes his moving free hand and the actual
    // sky geometry. Dielectric return climbs steeply at glancing angles.
    vec3 envN=distance(world,pivotA)<32.?textureCube(returnA,r).rgb:textureCube(returnB,r).rgb;
    float saltN=noise(p*vec2(189.,127.)+.31);
    float atEdge=smoothstep(.47,.94,border);
    float scatterN=smoothstep(.828,.983,saltN)*atEdge;
    float energyN=.206+.638*fresnel+.24*atEdge;
    vec3 reflectedN=envN*vec3(.612,.817,.792)*energyN;
    vec3 greenN=vec3(.022,.081,.068)+vec3(.055,.064,.029)*smoothstep(-.43,.91,r.y);
    vec2 uvN=p-vec2(.44,-.697);
    float curveN=length(uvN*vec2(1.,.71)+vec2(.02*sin(21.*p.y),0.));
    float printN=powc(.5+.5*sin(151.*curveN),3.)*(1.-smoothstep(.2,1.27,fwidth(curveN)*42.));
    printN*=H(curveN/.28)*(.27+.73*saltN);
    float flashN=powc(max(0.,glint),64.)*.192+powc(max(0.,glint),783.)*.64;
    vec3 wornN=greenN+reflectedN+vec3(.21,.25,.181)*scatterN+key*.106*printN;
    wornN+=key*(flashN+.055*bevel)+rim*.047*water;
    col=mix(col,wornN,.82*reflective);
  }
  col*=1.-.52*pinchN*H((p.x-.68)/.46)*H((p.y-.56)/.48);
  if(clock>62.582&&clock<63.){
    float stickN=H((world.y+855.)/5.1)*smoothstep(.779,.854,border);
    float particleN=smoothstep(.67,.82,noise(p*.99*23.3));
    col+=vec3(.49,.351,.196)*particleN*stickN;
  }
 `,{pose:state})
 Object.assign(lens.uniforms,{returnA:{value:null},returnB:{value:null},reflective:{value:0},pivotA:{value:vec()}})
 lens.fragmentShader='uniform samplerCube returnA,returnB; uniform vec3 pivotA; uniform float reflective;\n'+optics+lens.fragmentShader
 // A small green transmission retains the actual underlying eye and
 // blink. Draw only the near wall of the closed glass, keeping its depth.
 lens.side=T.FrontSide
 lens.transparent=true
 lens.blending=T.CustomBlending
 lens.blendSrc=T.OneFactor
 lens.blendDst=T.ConstantColorFactor
 lens.blendDstAlpha=T.ZeroFactor
 lens.blendSrcAlpha=T.OneFactor
 return lens
}

function spectacles(glasses,state){
 const lens=lenses(state)
 const silver=material('#a49e95',`
   vec3 r=reflect(-v,n);
   float line=smoothstep(.62,.91,cos(7.7*r.y-3.4*r.x));
   vec3 plate=base*(.29*fill+key*(.41*soft+.53*line+.21*r.y));
   col=mix(plate,vec3(.128,.103,.145)*(.77+.23*direct),D.x);
   col+=key*powc(spec,67.)*(1.-D.x)+shineEdge*.51;
   if(clock>=59.25&&clock<66.){
     float seamG=H((r.y+.21+.17*r.x)/.118);
     float gritG=noise(p*4.89)*.061+noise(p*.81)*.056;
     col+=vec3(.047,.202,.243)*seamG+key*(gritG-.063+.231*H((r.y-.68+.21*r.x)/.073));
     col*=1.-.169*H((r.y+.633)/.258);
     col*=1.-.2*H((r.y+.391)/.099);
   }
   if(clock>=61.82&&clock<63.){
     col+=vec3(.189,.121,.094)*D.x*H((r.y+.317)/.254);
     col*=1.-vec3(.38,.464,.493)*H((world.y+855.)/4.);
   }
   if(clock>=61.009&&clock<61.956){
    float holdN=smoothstep(61.005,61.138,clock)*(1.-smoothstep(61.828,61.956,clock));
    col*=1.-.61*holdN*(bell(p,vec2(17.,13.),vec2(8.,9.))+bell(p,vec2(8.,-20.),vec2(7.,4.)));
   }
   col+=rim*.069*(1.-D.x);
   if(clock>=57.&&clock<59.25){
     ${firePulse}
     float flashN=H((r.y+.147-.081*r.x)/.174);
     col+=vec3(.481,.204,.044)*emberPower*(1.-D.x)*flashN;
   }
 `,{defs:{TAGGED:1}})
 const mounts=new Quilt()
 // Stepped inner gasket, polished facing, bevel, dark channel and rear
 // return share a single section; neither face opens as the pair rolls.
 const section=[[18.96,-1.9,1],[18.96,1.9,1],[19.08,2.61,.95],[19.64,2.88,.64],
  [19.85,3,0],[20.98,2.93,0],[21.66,2.16,.18],[21.79,1.41,.02],
  [21.63,1.13,.85],[21.63,-1.13,.85],[21.79,-1.41,.02],[21.66,-2.16,.18],
  [20.98,-2.93,0],[19.85,-3,0],[19.64,-2.88,.64],[19.08,-2.61,.95],[18.96,-1.9,1]]
 const rim=new Quilt().patch(72,section.length-1,(u,h,i,j)=>{
  const [r,z,k]=section[j]
  return [vec(r*sin(tau*u),r*cos(tau*u),z),[k,0,0,0]]
 }).build()
 const metalTemple=material('#715958',`
   vec3 reflectionN=reflect(-v,n);
   float blueN=H((reflectionN.y+.18-.27*reflectionN.x)/.13);
   float skylightN=smoothstep(.02,.09,reflectionN.y);
   float endN=smoothstep(.63,.86,st.x);
   vec3 metalN=base*(.46+.41*skylightN+.22*soft)+.24*shineEdge+.12*fill;
   metalN+=vec3(.033,.187,.219)*blueN+key*powc(spec,73.)*.62;
   col=mix(metalN,vec3(.213,.112,.1)*(.39+.79*direct)+.11*shineEdge,endN);
 `)
 let oldLens
 for(const frame of glasses.children){
  const curve=frame.geometry?.parameters?.path
  if(curve){
    frame.material=metalTemple
  }
  if(curve&&abs(curve.getPoint(0).x)>40){
   // Slip a shaped, rounded end over each original wire. Reuse the
   // temple curve so the final few millimetres still sit on the ear.
   mounts.patch(8,14,(u,h)=>{
    const t=.76+.24*sat(1.15*h),tip=ease(.85,1,h)
    const tangent=curve.getTangentAt(t)
    const z=tangent.clone().cross(vec(1,0,0)).normalize()
    const x=z.clone().cross(tangent)
    const r=(1.33+.71*ease(.12,.54,h))*(1-.999*tip)
    const p=curve.getPointAt(t).addScaledVector(tangent,2.19*tip)
    p.addScaledVector(x,r*sin(tau*u)).addScaledVector(z,r*cos(tau*u))
    return [p,[.76,0,0,0]]
   })
  }
  if(!frame.isGroup)continue
  // Retain both lens pivots from face.js, as well as the temple wires
  // and the parent group used as the camera and release anchor.
  for(const part of frame.children){
   if(part.geometry.type==='SphereGeometry'){
    oldLens=part.material
    part.material=lens
   }else if(part.geometry.type==='TorusGeometry'){
    part.geometry.dispose()
    part.geometry=rim
    part.material=silver
   }
  }
  const s=Math.sign(frame.position.x)
  // Tapering side shield, recessed slot and the vertical hinge pin.
  mounts.patch(18,8,(u,h)=>{
   const y=1.17+u*1.3+(2*h-1)*(5.19-2.84*u)
   const x=55.24+14.8*u+1.23*sin(PI*u),z=83.17-u*22.2
   const slot=ease(.31,.38,u)*ease(.92,.8,u)*ease(.32,.15,abs(h-.5))
   return [vec(s*x,y,z),[.22+.73*slot,0,0,0]]
  })
  const pin=(x,y,z,a,b,c,k)=>mounts.patch(10,8,(u,h)=>{
   const r=sin(PI*h)
   return [vec(s*(x+a*r*sin(tau*u)),y+b*cos(PI*h),z+c*r*cos(tau*u)),[k,0,0,0]]
  })
  pin(59.21,1.47,78.2,1.93,5.98,1.98,.12)
  pin(60.9,1.51,79.01,1.07,1.16,1.1,.39)
  pin(68.9,2.32,64.7,.83,.89,.93,.08)
  pin(14.6,1.2,89.2,2.12,4.26,3.57,.11)
  pin(13.57,-1.69,86.3,1.21,2.37,2.8,.24)
  pin(12.8,-4.6,83.4,2.06,5.96,4.56,.67)
 }
 oldLens?.dispose()
 mounts.patch(10,25,(u,h)=>{
  const x=(h-.5)*30,r=2.04+.69*(x/15)**4
  return [vec(x,5.34-.018*x*x+r*cos(tau*u),91-.013*x*x+r*sin(tau*u)),[.05,0,0,0]]
 })
 mounts.mesh(glasses,silver)
 return lens
}

export function portrait({root,depth,skull,hair,glasses,skin}){
 squareChin(skull.geometry)
 hairline(root,depth)
 comb(hair.material)
 const control=new T.Vector4(),state={nanamiOptics:{value:control}}
 skin.uniforms.nanamiOptics=state.nanamiOptics
 skin.fragmentShader=optics+skin.fragmentShader
 const glass=spectacles(glasses,state)
 return (t,opt)=>{
  const shore=opt.glass!=null&&t>=59.25&&t<66
  const worn=shore?ease(61.43,61.189,t):1
  control.set(t>=18&&t<21?1:0,shore?1:0,worn,29*(opt.glass||0))
  const transmission=.041+(shore?.251*(1-worn):0)+.111*worn+.274*ease(19.49,19.856,t)*ease(21,20.317,t)
  glass.blendColor.setRGB(.44*transmission,transmission,.63*transmission)
 }
}
