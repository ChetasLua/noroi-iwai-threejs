// Nobara · +X is the tucked ear, −X the longer side, in head-local mm.
import {PI,abs,sin,cos,exp,ease,pulse,mix,sat,vec,Quilt,ell} from '../math.js'
import {material,metal} from '../surface.js'
import {inProfile,bobline,chainCore} from './bobline.js'

export const palette={
 skin:'#ffe2cc',hair:'#994e34',tint:'#432332',shine:'#f3ae73',
 eye:'#48222c',iris:'#b87240',brow:'#763c31',jaw:.988,tip:.675,lid:1.248,f:1,bob:1
}
export const anatomy=[2.61,4.92,.49,1.3,1.92,1.03]
const casting=t=>t>=37.75&&t<38.633
const onCast='clock>=37.75&&clock<38.633'

// The crown parts above the far brow. Stagger the scissor line around the
// nape and turn the ends under; the short side passes *behind* the lobule.
export function groom({lock}){
 for(const side of [-1,1]){
  const start=side<0?1.15:1.51
  for(let i=0;i<9;i++){
   const f=(i+.5)/9,a=side*mix(start,PI,f),x=sin(a),z=cos(a)
   const at=(r,y,d=r+19)=>[x*r,y,z*d-10]
   const hem=mix(side<0?-106:-95,-88,f)+2.6*sin(2.7*i+side)
   lock([[-10+13*x,119,17*z-5],at(36,111,44),at(60,94,72),at(84,55,101),at(92,3,110),
         at(91,-46,111),at(87,hem+17,105),at(78+4*sin(i*3.94),hem,94)],
        20+2*cos(3*i),{axis:[z,0,-x],depth:.43,tail:.9+.025*cos(i*1.85)})
   // A denser shadow layer bridges the cut ends in backlight.
   if(i%2===1)lock([at(68,54,85),at(82,12,101),at(82,-39,100),
         at(74,hem+14,89),at(67,hem+2,78)],28,{axis:[z,0,-x],depth:.28,tail:.94})
  }
 }
 const panel=(p,w,axis,tail=.74,depth=.38)=>lock(p,w,{axis,depth,tail})
 // Broad, heavy curtain and quicker slips along the left cheek.
 panel([[-24,113,12],[-64,91,20],[-88,45,22],[-95,-13,20],[-93,-72,22],[-81,-107,15]],23,[0,0,1])
 panel([[-28,111,20],[-58,88,44],[-81,39,46],[-87,-28,43],[-83,-75,45],[-67,-113,42]],20,[.57,0,1],.8)
 panel([[-30,105,36],[-58,77,61],[-73,28,59],[-77,-20,53],[-71,-68,54],[-54,-107,49]],14,[1,-.32,.79],.72)
 panel([[-42,97,39],[-72,56,58],[-85,-7,55],[-81,-66,56],[-67,-98,56]],5,[.91,0,.77])
 panel([[-61,70,49],[-76,26,51],[-74,-24,42],[-66,-49,45],[-56,-76,53]],8,[.87,0,.52],.63)
 panel([[-72,43,57],[-79,12,58],[-77,-36,59],[-62,-79,58]],2.1,[.87,0,.52],.57)
 // Comb the right half back over the ear. Reserve the gap below it for gold.
 panel([[-22,115,4],[22,115,14],[68,87,14],[90,48,9],[93,6,-10],[92,-57,-23],[78,-98,-27]],21,[0,0,1],.79)
 panel([[-29,111,24],[19,108,41],[69,76,37],[85,40,24],[89,16,1],[91,-18,-17]],17,[0,.2,1],.68)
 panel([[46,77,47],[68,47,47],[73,14,39],[71,-18,36],[60,-52,43]],10,[.76,0,-1],.61)
 panel([[79,62,13],[93,16,-12],[96,-49,-15],[86,-91,-16]],7,[0,0,1],.69)
 // Overlapping, swept planes. The underside finishes above the lashes,
 // rather than growing a row of disconnected points across the forehead.
 panel([[-28,110,13],[-3,103,52],[43,84,62],[74,51,44],[86,23,12]],22,[.79,.58,0],.67)
 panel([[-29,111,21],[-15,96,61],[20,70,78],[56,51,63],[80,26,29]],24,[1,.28,0],.68)
 panel([[-33,107,28],[-32,91,63],[-12,64,81],[26,44,78],[57,34,61],[75,22,35]],22,[1,.1,0],.57)
 panel([[-31,103,44],[-29,83,71],[-8,58,86],[33,38,78],[63,31,57]],8,[1,.22,0],.65)
 panel([[-35,90,55],[-28,66,79],[-4,44,86],[33,30,75],[57,24,59]],4,[.9,.45,0],.51)
 panel([[-37,85,58],[-28,61,79],[4,41,85],[48,28,68]],1.7,[.88,.62,0],.66)

 // Wind-peeled wet edge locks. Append these *after* the previous guides
 // so their indices, rest lengths and imbalances remain unchanged.
 const wet=(path,w,axis,tail=.52)=>lock(path,w,{axis,tail,depth:.33,layer:1.42})
 const crown=[.73,.47,-.2],wisp=[.91,-.23,.46]
 wet([[-35,104,34],[-43,79,60],[-43,62,74],[-25,47,82],[-1,42,86]],7.7,crown,.35)
 wet([[-33,103,31],[-48,82,55],[-51,55,68],[-42,31,79]],5.2,wisp)
 wet([[-38,93,46],[-47,72,61],[-48,50,73],[-40,37,79],[-31,30,79]],1.45,wisp)
 wet([[-35,91,53],[-38,67,77],[-25,48,86],[2,38,87],[20,30,77]],2.67,crown)
 wet([[-32,101,32],[-33,77,78],[-14,54,90],[13,43,85],[44,31,75]],.78,crown)
 wet([[-31,108,19],[-11,99,63],[29,75,81],[60,45,64],[86,23,28]],4.4,crown,.46)
 wet([[-31,112,9],[-3,102,54],[27,91,66],[72,49,55],[90,29,11]],1.11,crown)
 wet([[-24,104,34],[-8,91,72],[21,68,88],[46,56,79],[73,33,52]],.68,crown)
 // The outer turns are on their own dynamic guide chains, not on the
 // rigid scalp. Thin points have less restoring torque than the bob.
 wet([[-32,111,7],[-48,124,6],[-67,116,17],[-89,91,7]],1.11,[.2,1,.4])
 wet([[-32,111,8],[-23,125,13],[0,122,30],[20,117,22]],1.63,[0,1,.28])
 wet([[-34,111,8],[-16,130,12],[4,126,13],[29,114,15]],.64,[.24,1,.32])
 wet([[-29,106,13],[-72,90,36],[-96,52,30],[-106,11,21],[-98,-28,30]],1.36,wisp)
 wet([[-63,74,37],[-83,41,52],[-86,0,57],[-87,-56,58],[-71,-101,55]],1.72,wisp)
 wet([[-67,50,52],[-74,20,60],[-70,-36,66],[-57,-64,66],[-42,-74,59]],1.51,wisp,.41)
 wet([[-47,76,48],[-65,38,65],[-64,-18,76],[-55,-47,70],[-40,-63,62]],.57,wisp)
 wet([[-77,50,46],[-95,9,44],[-105,-41,32],[-103,-74,13],[-90,-103,11]],1.83,[0,.23,1])
 wet([[-81,36,51],[-93,-29,52],[-104,-63,41],[-102,-91,32]],.74,[.41,.26,1])
 wet([[44,92,37],[77,73,34],[93,28,14],[98,4,-11],[104,-47,-26]],1.01,[.8,0,.4])
 wet([[67,47,37],[70,12,42],[70,-22,48],[73,-46,37]],.86,[.56,.03,1])
}

const bell=x=>exp(-x*x)
export function sculpt(x,y){
 const a=abs(x)
 // A short philtrum, twin peaks, a fuller central lower lip and dimples.
 return .78*bell((a-5)/3.4)*bell((y+59)/3.2)-.39*bell(a/2.8)*bell((y+57)/4)
   +.71*bell(a/10.6)*bell((y+66)/3.9)-.76*bell((a-21)/3.6)*bell((y+61)/4.1)
   +1.02*bell((a-41)/17)*bell((y+24)/12)
}

export function lid(e){
 const {u,mask}=e,w=4*u*(1-u)
 const top=e.top+w*(.62+1.39*u),low=e.low-w*(1.32-.92*u)
 // Both leaves and the ink fold onto the same smiling crescent.
 return {u,top,low,fold:mix(low,top,.59+.053*w),mask}
}

// Sample the real liner edge in both poses, including its depth, rather
// than guessing the skull curvature. A broad brush and a finer separated
// point make each upper cluster; leave a rest between each pair.
function lashFans(line,feather,compact){
 const {tag,position,fold}=line.geometry.attributes
 const fans=new Quilt()
 for(const side of [-1,1])for(const half of [-1,1]){
  const rim=[]
  for(let i=0;i<tag.count;i++){
   if(tag.getZ(i)===half && tag.getY(i)===1 && position.getX(i)*side>0){
    rim.push(i)
    if(tag.getX(i)===1)break // stop before the extended wing
   }
  }
  if(rim.length<2)return // retain the original feathers if the topology changes
  function flick(t,width,out,height,tone=1){
   fans.patch(2,compact?4:7,(u,v)=>{
    const f=sat(t+width*(u-.5)*(1-.998*v**1.45))*(rim.length-1)
    const j=Math.min(rim.length-2,Math.floor(f)),sweep=v*(1.42-.42*v)
    function tip(source,closed){
     const p=vec().fromBufferAttribute(source,rim[j]).lerp(vec().fromBufferAttribute(source,rim[j+1]),f-j)
     const curl=closed?(half>0?-1.08:.16):1
     p.x+=side*out*sweep*(closed?1.24:1)
     p.y+=half*(height*v*(.5+.5*v)*curl-.61*(1-v))
     p.z+=.21+sweep*((closed?2.7:1.76)+.44*height-.27*out)
     return p
    }
    return [tip(position,false),[u,v,half,tone],tip(fold,true)]
   })
  }
  if(half>0){
   flick(.322,.037,.26,2.24)
   for(const [t,w,x,h] of [[.482,.064,.9,3.1],[.634,.09,2.57,4.86],[.776,.106,4.48,5.9],[.897,.113,6.41,5.36],[.967,.061,7.16,3.32]]){
    flick(t,w,x,h)
    flick(t-.032,.027,x-.84,h*1.12,.56)
    if(!compact&&t>.59)flick(t+.028,.021,x+1.79,h*.79,.73)
   }
  }else{
   flick(.54,.019,.25,1.57)
   flick(.705,.029,.91,2.04)
   flick(.808,.036,1.93,2.31)
   flick(.878,.025,2.22,1.69)
  }
 }
 feather.geometry.dispose()
 feather.geometry=fans.build()
}

function edgePaint(hair){
 // Only expose these extra locks on the casting close-up. The solver
 // still evaluates them through the same bending, drag and neck limits.
 const g=hair.geometry,tag=g.attributes.tag
 const original=g.index.array.findIndex(i=>tag.getW(i)>1.409&&tag.getW(i)<1.431)
 if(original<=0||original%3)throw Error('Unregistered casting locks')
 const advance=hair.userData.simulate
 g.setDrawRange(0,original)
 hair.userData.simulate=t=>{
   advance(t)
   g.setDrawRange(0,casting(t)?g.index.count:original)
 }
 // Break the broad swept planes at two scales. A single bent brush mark
 // rides the row of locks; smaller highlights follow wet fibre tangents.
 const mat=hair.material,spot='paper=mix(paper,ink,min(1.,line));'
 if(!mat.fragmentShader.includes(spot))throw Error('Nobara: missing hair paint pass')
 mat.fragmentShader=mat.fragmentShader.replace(spot,`
  if(${onCast}){
   float turnN=dot(halfDir,tangent);
   float lobeN=exp(-77.*(turnN+.11+.084*comb)*(turnN+.11+.084*comb));
   float narrowN=abs(x+.18+.38*sin(4.8*t+8.6*seed));
   float brokenN=band(narrowN,.044+.121*seed)*band(t-.347-.23*seed,.268);
   float railN=local.y+.0023*local.x*local.x-.25*local.z-46.;
   float streakN=band(railN+5.6*stripe+3.64*seed,4.1+6.9*notch);
   float brokenArcN=streakN*clear*(.63+.57*comb)*step(.14,seed);
   vec3 planeN=mix(vec3(.171,.076,.104)*fill,vec3(.674,.349,.225)*key,.11+.48*light+.27*lit);
   paper=mix(paper,planeN,.35+.09*wedge);
   paper*=1.-.21*folded*clear*(.51+.49*seed)-.088*comb;
   paper+=glaze*(.147*brokenN+.19*brokenArcN)*clear*(.38+.63*lit);
   paper+=vec3(.187,.223,.267)*lobeN*bounce*(.45+.34*stripe+.219*seed);
   paper+=vec3(.14,.081,.049)*cap*smoothstep(.28,.86,crown);
   line=max(line,.46*clear*band(x+.49-.27*t+.18*seed,.025)*band(t-.6,.19));
  }
  if(clock>=104.702&&clock<106.5){
   float hemN=(1.-smoothstep(-78.,-39.,local.y))*smoothstep(-8.,35.,local.x);
   float tuckN=smoothstep(64.,84.,local.x)*(1.-smoothstep(-8.,23.,local.y));
   line*=1.-.29*max(hemN,tuckN)*(.76+.24*comb);
  }
  `+spot)
}
export function portrait({root,pose,ball,hair,compact}){
 edgePaint(hair)
 bobline(hair)
 // face.js emits the negative and positive halves consecutively into
 // each FOLD mesh. Split the draw only during the wink. Light, gaze,
 // anger, etc. stay shared; the single independent channel is closure.
 const folds=root.children.filter(o=>o.material?.defines?.FOLD)
 const ink=folds.filter(o=>o.material!==ball&&o.material.defines.INK)
 const line=ink.find(o=>o.geometry.attributes.tag.getW(0)===0)
 const feather=ink.find(o=>o.geometry.attributes.tag.getW(0)>0)
 if(line&&feather)lashFans(line,feather,compact)
 const left={value:0},brow=root.children.find(o=>o.material?.defines?.BROW)
 const tension={value:0}
 brow.material.uniforms.anger=tension
 const pair=folds.map(mesh=>{
  const {geometry:g,material:m}=mesh,half=g.index.count/2
  g.addGroup(0,half,0);g.addGroup(half,half,1)
  const wink=m.clone()
  wink.uniforms={...m.uniforms,shut:left}
  m.addEventListener('dispose',()=>wink.dispose())
  return {mesh,single:m,split:[wink,m]}
 })
 return (time,{wink=0})=>{
  const load=casting(time)
  const pinch=load?.052+.064*pulse(time,38.281,.092):wink
  left.value=mix(pose.shut.value,1,pinch)
  tension.value=pose.anger.value-.36*pose.joy.value-.82*wink+(load?.073:0)
  for(const draw of pair)draw.mesh.material=pinch>0?draw.split:draw.single
 }
}

// Layer the warm body colour under the existing, view-dependent cornea.
export const eyeGLSL=`
 float lowerLight=smoothstep(-.08,.69,-Z.y);
 float scallops=.019*sin(13.*wave+.48)+.022*sin(7.*wave);
 float rimArc=nib(rad-.768-scallops*focus,.074)*lowerLight;
 float flecks=powc(.5+.5*sin(19.*wave+sin(7.*wave)),4.)*focus;
 vec3 coffee=mix(vec3(.146,.069,.094),vec3(.57,.246,.117),bottom);
 vec3 layer=mix(coffee,inside,.37+.11*lowerLight);
 layer*=1.-.44*smoothstep(-.127,.326,Z.y);
 layer+=vec3(.214,.126,.049)*lowerLight*H((rad-.683)/.189);
 layer+=vec3(.224,.159,.091)*rimArc*(.43+.86*flecks);
 float pitEdge=pit+.081-.019*fire;
 layer+=vec3(.179,.081,.04)*nib(rad-pitEdge-.058-scallops*focus,.031)*bottom;
 layer=mix(layer,vec3(.075,.042,.077),smoothstep(.814,.954,rad));
 layer=mix(layer,vec3(.063,.033,.058),edgeAA(rad-pitEdge));
 float reflected=spot*(1.-smoothstep(.81,1.,shut));
 col+=(layer-inside)*shade*edgeAA(rad-1.)*(1.-reflected);
 float glass=edgeAA(length(a*vec2(5.39,4.62))-1.);
 float bead=edgeAA(length(secondary)-.098);
 col=mix(col,vec3(1.,.994,.937),max(.96*glass,.78*bead)*(1.-smoothstep(.81,1.,shut)));
 col=mix(col,vec3(.127,.069,.113)*fill,.92*smoothstep(.57,.89,shut));
 if(${onCast}){
   // A compressed shadow where the upper lid closes over the sphere;
   // the forward eye catches more of the cool facets than the far one.
   float edgeN=1.-smoothstep(.16,3.7,browGapF);
   float tuckedN=1.-smoothstep(.31,1.83,lowerGapF);
   float hotN=glass*strengthF*(.88-.08*D.z);
   vec3 irisN=vec3(.447,.174,.066)*H((rad-.64)/.154)*lowerLight;
   vec3 catchN=vec3(.209,.371,.517)*H((h.y+.54+.15*h.x)/.072)*
      (H((h.x+.34+.07*D.z)/.29)+.44*H((h.x-.41)/.111));
   float apertureN=H((a.x+.054+.317*a.y)/.029);
   float cutN=1.-.391*apertureN-.17*H((a.y-.036)/.031);
   vec3 baseN=mix(pearl,layer,.76*mixIrisF)*shade;
   vec3 planeN=baseN+irisN*.29+catchN*clearF+spot*.14*key;
   planeN+=vec3(.135,.152,.167)*window;
   planeN*=1.-.38*edgeN-.15*tuckedN;
   planeN+=vec3(.124,.078,.046)*nib(lowerGapF-.81,.26)*tearGleam;
   planeN=mix(planeN,vec3(.992,.998,1.),C(hotN*cutN+.54*bead*clearF));
   col=mix(col,planeN,.673*(1.-smoothstep(.48,.87,shut)));
 }
`

export const skinGLSL=`
 // The diagonal fringe casts a continuous shadow instead of the short
 // spikes of the stock bob. Follow the key through the head's transform.
 float border=29.-.392*sf+.0038*sf*sf;
 float sweep=smoothstep(-4.7,3.8,p.y-border);
 vec3 browPlane=mix(base*softskin,mix(wash,deep,.52*shadow+.15),sweep*.75);
 col=mix(col,browPlane,face*smoothstep(17.,27.,p.y));
 // Wine wash along the lifted outer corner, with a fine ink echo.
 float flick=smoothstep(.23,.87,lidU)*arch;
 float lashBase=edgeAA(D.y-2.65-1.47*flick-1.48*arch*shut)*upper*dip*arch;
 float flickLine=nib(D.y-6.38-1.54*arch-5.8*shut,.37*flick)*upper*dip;
 col=mix(col,vec3(.124,.062,.097)*mix(key,fill,.47),face*((.75+.22*shut)*lashBase+.63*flickLine));
 // A notched rose bow over a rounded lower pad. lip and lower track
 // opposite sides of the aperture even while the teeth are exposed.
 float peaks=1.52*H((u-.254)/.159)-.76*H(x/.115);
 float crest=(2.32+peaks)*amp;
 float petal=3.19*amp*(.67+.39*H(x/.41));
 float topEdge=edgeAA(max(lip-crest,.12-lip));
 float petalEdge=edgeAA(max(-lower-petal,lower+.18));
 float pigment=face*bound*smoothstep(.01,.48,amp);
 col=mix(col,vec3(.815,.266,.297)*softskin,.55*topEdge*pigment);
 col=mix(col,vec3(.994,.469,.428)*softskin,.51*petalEdge*pigment);
 float pearlLine=nib(lower+2.19*amp+.37*x,.422*amp);
 col+=key*vec3(.31,.245,.176)*pearlLine*(H((x+.22)/.147)+.62*H((x-.044)/.049))*pigment;
 float turn=nib(lip-1.32*smoothstep(.75,1.,u),.86*H((x-.913)/.11));
 col=mix(col,inkTone,.81*turn*face*bound);
 if(${onCast}){
   // A large coloured plane, not a spot of rouge. Let the warm bounce
   // from the cinema reach the shaded side but not the socket liner.
   float litN=smoothstep(.006,.169,flatDot+.061*warmth);
   float templeN=H((q.x-62.)/13.)*H((p.y-18.)/52.);
   float blushN=bell(q,vec2(39.,-22.),vec2(25.,12.));
   float petalN=powc(.5+.5*sin(p.x*2.26-.92*p.y+.4*warmth),9.)*detail;
   float cheekN=bell(q,vec2(37.,-40.),vec2(28.,24.));
   float toneN=face*C(.87*apple+.51*upperJaw+.75*menton+.38*nose+.51*templeN);
   vec3 freshN=mix(vec3(.613,.344,.368)*mix(fill,key,.41),vec3(.96,.766,.691)*mix(key,vec3(1.),.38),litN);
   float protectN=C(1.-lashBase-.77*socket-.89*rule*bound-.92*inside);
   col=mix(col,freshN,toneN*protectN*.253);
   col*=1.+face*vec3(.04,-.007,-.031)*protectN;
   col*=1.-face*blushN*vec3(.015,.097,.082)*(.47+.29*petalN+.32*mottling);
   col+=face*vec3(.062,.012,.004)*cheekN*(.57+.43*litN);
   float fringeN=p.y-border+2.16*cos(.47*p.x+wind*.14);
   float softN=1.-smoothstep(-3.,4.,fringeN);
   col*=1.-.11*face*templeN-.118*face*H((fringeN-3.)/5.3)*sweep;
   col+=vec3(.051,.021,.016)*face*softN*H((fringeN+4.)/7.);
   float tipN=H((p.y+37.64)/7.21)*H(q.x/11.);
   float pockN=H(floorN/1.63)*H(nostrilX/.91);
   col=mix(col,base*softskin,face*(.47*pockN+.18*tipN));
   col+=vec3(.088,.008,.007)*tipN*face;
   col=mix(col,inkTone,.31*face*nostril*step(0.,s));
   col+=key*.096*face*nib(p.y+36.66-.23*s,.44)*H((s+1.)/2.14);
   float edgeN=shelfF*H((underF-.59)/1.14);
   col-=vec3(.052,.056,.036)*face*waterline*(1.-C(shortF));
   col+=vec3(.123,.114,.127)*edgeN*H((lidU-.712)/.053);
   // Keep the thin ink of a held challenge. The dark opening lies behind
   // both lips, and is never tinted over when the jaw opens on the launch.
   float cornerN=H((x-.911)/.17)*H((lip+.013)/3.);
   float trimN=C(topEdge+petalEdge+lowerPad*.74+upperPad*.53);
   float surfaceN=trimN*face*bound*(1.-inside)*(1.-.84*rule);
   col=mix(col,base*softskin,.406*surfaceN);
   float strokeN=max(rule,nib(lip,.51+.29*H((x-.53)/.72)));
   col=mix(col,inkTone,.632*strokeN*face*bound);
   col*=1.-.111*cornerN*face;
   col+=key*.089*face*nib(lower+1.84*amp,.33)*H((x+.29)/.223)*bound;
 }
`

export function expression(t,e){
 // Snap left just as the close-up cuts in; let the lower lid catch up.
 const glance=ease(13.532,13.618,t)*ease(14.068,13.85,t)
 const narrow=ease(13.602,13.715,t)*ease(14.092,13.882,t)
 // Convert the group-photo blink into a unilateral squeeze.
 const wink=ease(107.49,107.701,t)*ease(109.04,108.797,t)
 const closed=e.shut??0
 if(casting(t)){
   // Gaze settles before the arm. The cheek tightens on the exhale and
   // one eye (the split draw above) narrows more than its partner.
   const resolve=ease(37.868,38.049,t),snap=pulse(t,38.31,.099)
   const squint=.072+.037*resolve-.035*ease(38.31,38.54,t)
   return {...e,wink,
    x:(e.x??0)-.49+.38*resolve+.287*pulse(t,38.044,.066),
    y:(e.y??0)+.524-.379*snap,
    shut:mix(closed,1,squint),blush:.132+.059*snap,
    mouth:sat((e.mouth??0)*(.37+.57*ease(38.18,38.39,t))),
    pull:sat((e.pull??.37)*.817+.079*snap,-1,1),
    brace:sat((e.brace??0)+.104*snap),
    joy:(e.joy??0)*(.768+.124*resolve-.117*snap)
   }
 }
 return {...e,wink,
  x:(e.x??0)+1.67*pulse(t,13.51,.053)-4.12*glance-.71*pulse(t,13.616,.047),
  y:(e.y??0)+.72*glance-.22*narrow,
  shut:mix(closed,1,.15*narrow+.69*ease(.5,1,closed))*(1-wink),
  mouth:mix(e.mouth??0,1,.82*wink),
  blush:(e.blush||0)+.14*wink
 }
}

// Put the pressure marks on the existing joint shells. Their value
// separation has to survive the blue exposure over the pointing hand.
function hands(guides){
 const grip={value:0}
 const paint=material(palette.skin,`
  vec3 wash=mix(vec3(.711,.483,.572)*fill,key,.16*soft+.84*stepLight);
  float dorsal=smoothstep(3.,14.,local.z);
  float finger=1.-step(1.5,D.z);
  float lane=abs(fract((p.x-32.5)/22.+.5)-.5);
  float pad=H(lane/.32)*H((p.y-83.)/12.)*dorsal;
  float bend=H((st.y-.245-.024*cos(st.x*6.28))/.064);
  float crease=mix(H((p.y-79.+13.*lane*lane)/1.12)*H(lane/.29)*dorsal,bend,finger);
  float flush=mix(pad,H((st.y-.23)/.22),finger);
  float ink=1.-smoothstep(.124,.31,facing);
  col=base*wash*(.93+.07*soft)+shineEdge*.24;
  col*=1.-vec3(.056,.188,.141)*flush*(.61+.39*grip);
  col*=1.-(.072+.19*grip)*crease-(.17+.19*grip)*ink;
  col+=vec3(.094,.081,.062)*key*pad*grip;
 `,{defs:{TAGGED:1},pose:{grip}})
 paint.fragmentShader='uniform float grip;\n'+paint.fragmentShader
 const nail=material('#edaf9d',`
  float border=smoothstep(.7,.96,length(p));
  col=base*direct*(1.-.29*border)+key*(.217*H((p.x+.29)/.16)*H((p.y-.14)/.42)+.16*smoothstep(.54,.74,p.y));
 `)
 for(const {palm} of guides){
  const mount=palm.node.children[0]
  mount.traverse(o=>{
   if(!o.isMesh)return
   if(o.geometry.type==='SphereGeometry'&&o.scale.z<2)o.material=nail
   const tag=o.geometry.attributes.tag
   if(!tag)return
   if(o.parent===mount)for(let i=0;i<tag.count;i++)tag.setZ(i,2)
   o.material=paint
  })
 }
 return grip
}

// The drop remains weighted by its cloth-solver links. Two tiny catches
// slide with the actual end pairs, not with a time-based screen orbit.
function enamelDrop(anchor,stone,chain){
 const frame=stone.children[0]
 const original=stone.material,bezel=frame.material
 const inlay=material('#dc7523',`
   vec3 skyN=reflect(-v,n);
   float plateN=smoothstep(-.23,.31,skyN.x+.65*skyN.y);
   float lightN=H((skyN.y+.19+.56*skyN.x)/.213);
   float starN=H((skyN.y-.49+.29*skyN.x)/.111);
   float depthN=H((local.y+1.37)/1.39);
   col=mix(vec3(.31,.118,.042)*fill,vec3(.999,.644,.258)*key,.28+.52*plateN);
   col*=1.-.26*depthN;
   col+=vec3(.096,.18,.249)*lightN+.53*key*starN;
   col+=shineEdge*.394+.032*noise(local.xy*3.);
 `)
 const gold=material('#ffc865',`
   vec3 rayN=reflect(-v,n);
   float windowN=H((rayN.y-.41-.27*rayN.x)/.171);
   float tinyN=powc(dot(rayN,normalize(vec3(-.5,.48,.63))),24.);
   col=base*(.29+.31*stepLight+.38*soft)*mix(key,vec3(1.),.36);
   col+=vec3(.387,.276,.091)*windowN+key*tinyN+.53*shineEdge;
   col*=.72+.28*smoothstep(-1.,.37,n.y);
 `)
 const bead=[ell(anchor,gold,0,0,0,1.03,1.16,1.03,10),ell(anchor,gold,0,0,0,.92,1.04,.92,10)]
 const glint=ell(stone,gold,-2.37,.73,2.18,.58,.397,.436,10)
 const wire=chainCore(anchor,chain,stone,gold)
 glint.visible=false
 for(const o of bead)o.visible=false
 return time=>{
   const profile=inProfile(time),on=casting(time)||profile
   wire(profile)
   stone.material=on?inlay:original
   frame.material=on?gold:bezel
   if(profile)glint.position.set(2.13,.45,1.04)
   else glint.position.set(-2.37,.73,2.18)
   glint.visible=on
   for(let i=0;i<2;i++){
     const shell=bead[i],k=i?10:4
     shell.visible=on
     if(on)anchor.worldToLocal(shell.position.copy(chain.nodes[k].pos).lerp(chain.nodes[k+1].pos,.5))
   }
 }
}
export function costume({actor,guides,clothSim}){
 let drop
 // The head already owns two fabric pendulums. Keep the small stud on
 // the covered side and let just the near drop swing on its solved chain.
 for(const piece of clothSim.pieces){
  const anchor=piece.shape.parent
  if(anchor.parent!==actor.root)continue
  const stone=anchor.children.find(o=>o.geometry?.type==='OctahedronGeometry')
  if(!stone)continue
  anchor.visible=anchor.position.x>0
  if(anchor.visible){
   // A repeat exposure should not trigger fabric's discontinuity reset.
   const solve=piece.step
   let last
   piece.step=(t,wind)=>{if(t!==last){solve(t,wind);last=t}}
   stone.scale.multiplyScalar(1.24)
   stone.material=metal('#f1a445')
   drop=enamelDrop(anchor,stone,piece)
  }
 }
 const hand=guides[0].palm,other=guides[1].palm,pressure=hands(guides)
 return t=>{
  drop?.(t)
  // Regenerate only finger bends. The wrist frames, crystal origins,
  // outstretched index and late two-person IK solution stay untouched.
  pressure.value=0
  if(t>=12&&t<15){
   const squeeze=ease(13.09,13.32,t)*ease(14.64,14.18,t)
   pressure.value=.48+.52*squeeze
   hand.flex(.81+.174*squeeze,0)
   other.flex(.83+.155*squeeze,0)
  }else if(t>=37.75&&t<38.633){
   const gather=ease(37.78,38.053,t),release=ease(38.236,38.51,t)
   pressure.value=gather*(1-release)
   hand.flex(.57+.43*gather-.062*release,3)
  }else if(t>=103.34&&t<106.5){
   const clasp=ease(103.34,103.48,t)*ease(104.18,103.61,t)
   const lift=ease(104.225,104.5,t)*ease(106.233,105.42,t)
   pressure.value=clasp+lift
   hand.flex(.63+.102*clasp+.086*lift,4)
  }
 }
}
