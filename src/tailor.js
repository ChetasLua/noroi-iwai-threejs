// Pattern cutting in mm. All seams are parameterized on the same surfaces
// as the garment. Displacements use solved bones, not the frame number.
import {newBlocking} from './cutPhysics.js'
import {T,vec,group,Quilt,wire,shell,sin,cos,abs,min,max,mix,sat,ease,profile,PI,tau} from './math.js'
import {pocketShade,pocketDeflection} from './gather.js'
import {treadLight} from './outsole.js'
import {instep} from './instep.js'
import {shinobi,shrineWeave} from './shinobi.js'
import {shoulderLight} from './ryomen.js'
import {welt} from './welt.js'
import {cloth,material} from './surface.js'

const bell=x=>Math.exp(-x*x)
const signPow=(x,k)=>Math.sign(x)*abs(x)**k
const u=value=>({value})
const place=(m,head,warp)=>{
 const at=/vec4 mat\s*=\s*modelMatrix/
 if(!at.test(m.vertexShader))throw Error('Missing tailoring transform')
 m.vertexShader=head+'\n'+m.vertexShader.replace(at,warp+'\n vec4 mat=modelMatrix')
 m.fragmentShader=head+'\n'+m.fragmentShader
 return m
}
const twill=`
 float weave=(local.x+local.z*.673)*1.45+local.y*2.46;
 float textureStep=sin(weave)*(1.-smoothstep(.92,2.85,fwidth(weave)));
 col+=key*(.0072*textureStep+.023*shine)*soft+shineEdge*.259;
 col*=.71+.29*smoothstep(.065,.29,facing);
 if(clock>=102.&&clock<106.5){
   // Broad fill below the snow line and thin airlight on the turning
   // shoulder. Crystals sit in material space, never a projected overlay.
   float skyW=smoothstep(-.87,.67,n.y);
   float turnW=powc(1.-facing,1.83);
   float litW=.62*turnW+.14+.24*(1.-skyW);
   vec2 napW=local.xy+.57*local.zx+vec2(0.,.331*local.z);
   float lightW=noise(.048*napW);
   vec2 iceW=.337*napW;
   float speckW=noise(iceW);
   float footprint=1.-smoothstep(.53,1.44,length(fwidth(iceW)));
   float snowW=smoothstep(.67,.934,n.y)*smoothstep(.53,.753,lightW)
             *smoothstep(.836,.991,speckW)*footprint;
   col+=vec3(.032,.048,.081)*litW*(.82+.25*lightW);
   col+=vec3(.04,.049,.079)*turnW*skyW;
   col+=vec3(.227,.287,.37)*snowW*(.61+.39*smoothstep(102.,106.,clock));
 }
 if((clock>=39.&&clock<45.)||(clock>=90.&&clock<94.45)){
   float beadK=noise(local.xz*.084+local.y*.021+.064*local.xy);
   float brushK=noise(local.xy*.042+local.z*.018);
   float apronK=1.-smoothstep(81.,261.,world.y+855.+.48*local.x+42.*(brushK-.58)+16.*beadK);
   float veilK=powc(1.-facing,2.45)*(.41+.59*beadK);
   float laneK=smoothstep(-.526,.62,-.79*n.z+.31*n.y-.34*n.x);
   vec3 blueK=clock<45.?vec3(.064,.148,.26):vec3(.158,.065,.136);
   col*=1.-.237*apronK*(.6+.4*brushK);
   col+=blueK*veilK*(.508+.944*laneK)+vec3(.057,.033,.085)*apronK*(.32+.68*beadK);
   col+=key*.101*smoothstep(.7,.91,beadK)*powc(spec,9.)*(.35+apronK);
 }
 if(clock>=48.&&clock<51.){
   vec2 warpF=vec2(st.x*125.,local.y*.177+.49*sin(st.x*15.7));
   float matF=noise(.51*warpF);
   float glintF=noise(warpF*1.74+vec2(0.,clock*2.));
   float silkF=H((facing-.246)/.227)*(.21+.79*matF);
   vec3 catchF=returnFromWells(n,world);
   col*=.828+.134*matF+.067*glintF;
   col+=vec3(.102,.117,.193)*silkF;
   col+=catchF*(.571*silkF+.258*smoothstep(.71,.91,glintF));
 }
`
const clothPanels=[
 // Crown, deltoid cap, biceps, creases into elbow and the return seam.
 [[-49,1,1],[-46,26,24],[-37,47,46],[-26,59,58],[-11,66,69],[18,71,75],
  [63,72,73],[114,69,70],[158,67,67],[192,66,65],[228,64,64],[248,66,63],
  [264,62,62],[288,62,61],[301,59,58],[318,53,51],[336,33,35],[344,1,1]],
 [[-54,1,1],[-47,29,32],[-33,49,48],[-16,58,57],[8,62,60],[33,60,60],
  [49,61,59],[80,62,61],[116,58,58],[164,55,52],[198,52,50],[231,49,50],
  [245,51,47],[258,44,44],[271,40,42],[285,38,38]],
 [[-48,47,53],[-27,78,83],[8,97,107],[51,99,105],[113,94,102],[160,89,97],
  [192,86,91],[215,82,84],[231,82,82],[253,79,80],[263,80,80],
  [291,78,77],[310,73,71],[329,60,59],[343,37,37],[351,1,1]],
 [[-50,1,1],[-44,35,36],[-31,60,65],[-11,72,74],[6,77,76],[29,75,73],
  [43,73,76],[68,75,79],[112,76,78],[154,70,75],[184,67,68],[219,65,63],
  [243,68,69],[255,61,61],[268,63,62],[281,61,59],[289,54,55],[295,47,49]]
]
const bare=[
 [[-88,1,1],[-83,24,17],[-72,40,31],[-56,55,44],[-28,67,58],[5,73,67],
  [38,74,67],[79,66,62],[115,57,56],[152,60,57],[174,58,58],[201,54,55],
  [230,47,48],[256,43,43],[281,44,42],[300,45,43]],
 [[0,45,43],[31,46,44],[59,49,48],[86,51,49],[119,47,44],
  [155,43,41],[198,35,34],[254,29,30],[303,26,25],[333,10,11]]
]
// Compression is evaluated on the *inside* of the hinge only. The peak of
// the wrinkle travels with the bend; the opposite side goes into tension.
// Flatten the last few millimetres of cloth into the road's contact
// patch. Operate in world space, not along the rolled shin axis.
const compressKnee=`
 if((clock>=66.&&clock<72.)||(clock>=87.&&clock<90.)||(clock>=99.&&clock<106.5)){
    float h=(modelMatrix*vec4(p,1.)).y+855.;
    if(h<5.){
      float depth=.137+4.863*pow(max(.0,h+4.726)/9.726,2.);
      float lobe=smoothstep(.0,5.,5.-h);
      p+=inverse(mat3(modelMatrix))*vec3(0.,depth-h,0.);
      vec3 upSeam=normalize(transpose(mat3(modelMatrix))*vec3(0.,-1.,0.));
      n=normalize(mix(n,upSeam,.696*lobe));
    }
 }`
const hingeHead='uniform vec4 hinge;'
const hingeField=`
 float phi=(st.x-.5)*6.2831853;
 vec2 rad=vec2(sin(phi),cos(phi));
 float s=hinge.w;
 float pressure=dot(rad,hinge.xy);
 float sweep=dot(rad,vec2(-hinge.y,hinge.x));
 float push=hinge.z*smoothstep(-.4,.87,pressure);
 float sideFold=sin(phi*2.+.43*s);
 float d1=dist-40.-21.*sweep*s-12.*sideFold;
 float d2=dist-74.+32.*sweep*s-7.*sideFold;
 float roll=H(d1/11.)-.83*H((d1+13.)/8.);
 float ridge=H(d2/13.)-.72*H((d2+15.)/9.);
`
// Both ends are pinned. Gravity and the inertia of the span act across the
// bone, never along it; a dropped arm keeps its stitched length and a raised
// sleeve sags below the forearm. A loaded sleeve is fitted on the CPU to let
// the collision queries and the draw call use exactly the same triangles.
const sleeveVars='uniform vec3 drape; uniform float fitted; varying float compression;'
const freeSpan=`
   float span=clamp(local.y/300.,0.,1.);
   float belly=4.*span*(1.-span);
   p.xz+=drape.xy*belly;
   n.y-=dot(n.xz,drape.xy)*(4.-8.*span)/300.;
   n=normalize(n);
   compression=0.;
   if(fitted>.5){
     p=wearPosition;
     n=wearNormal.xyz;
     compression=wearNormal.w;
   }
`
function clothSleeve(base,stage,sign,hinge,drape,fitted,wide=false){
 const top=stage%2===0,leg=stage>1
 const dist='float dist='+(top?'300.-local.y;':'local.y;')
 const shrine=wide&&leg
 const cut=shrine?'if(clock>=72.&&clock<81.){'+shrineWeave+'}else{':''
 const m=material('#ffffff',cut+dist+hingeField+`
   float inner=smoothstep(.15,.83,pressure);
   float seam=sin(phi-.68*s+.12*sin(local.y*.015));
   float dart=H((seam-.02)/.029);
   float curve=H((seam+.046)/.068);
   float pull=.28+.72*push;
   float gathers=H((dist-59.)/52.);
   float ridgeLine=H((d1+9.)/3.)+.72*H((d2+10.)/4.);
   float edge1=smoothstep(.21,.54,roll+.43*ridge);
   float crease=H((d1+6.)/7.)+.79*H((d2+5.)/7.);
   float underside=H((dist-3.)/48.)*(.19+.61*push);
   float bellows=H((local.y-237.-11.*sideFold-14.*sweep)/6.);
   float cuff=${top?'0.':'smoothstep(232.,268.,local.y)'};
   float lapel=${top&&!leg?'H((local.y-53.-19.*rad.x*s-6.*sideFold)/4.2)*smoothstep(-.41,.63,rad.x*s)':'0.'};
   col=base*mix(direct,mix(fill*vec3(.52,.51,.67),key,soft),.21);
   col*=1.-.24*dart-.29*lapel;
   if(clock>=9.&&clock<15.){
      float seamD=local.y-77.-25.*rad.x*s+11.*rad.y-6.*sideFold;
      float pinchD=smoothstep(-.64,.73,rad.y+.17*rad.x*s);
      col*=1.-(.318*H((seamD+12.)/3.98)+.17*H((seamD+20.)/8.41))*pinchD;
      col+=vec3(.031,.028,.031)*H((seamD+8.)/6.17)*pinchD;
      col+=key*.021*H((local.y-37.)/77.)*(.61+.39*soft);
   }
   if(clock>=99.&&clock<106.5){
     float leanSnow=local.y-69.-26.*s*rad.y+19.*rad.x+6.*sideFold;
     float wrinkleSnow=H((leanSnow+23.)/4.)+.618*H((leanSnow+12.)/2.7);
     float dartSnow=H((leanSnow+38.*rad.y*s-12.)/8.1)*H(pressure/.737);
     col*=1.-(.237*wrinkleSnow+.353*dartSnow)*(.601+.36*pressure);
     col+=key*(.013*H((leanSnow+19.)/4.6)+.014*H((leanSnow+27.)/6.))*soft;
   }
   if(clock>=48.&&clock<51.){
     float toss=dist+22.*sweep+pressure*31.+3.17*sin(phi*3.2);
     float pressed=H((toss-117.)/8.1)*H((dist-117.)/49.)+.73*H((toss-105.)/3.);
     float outer=H((toss-89.)/7.1)*H((dist-78.)/42.);
     col=col*(1.-.51*pressed-.32*inner*gathers);
     col+=(key*.039+.283*returnFromWells(n,world))*(edge1*pull+.54*outer);
   }
   ${top&&!leg?`
   float cutD=local.y-73.+39.*rad.x*s+21.*rad.y-9.*sin(2.*phi+.62*s);
   float tuckD=(1.-smoothstep(-.48,.67,rad.y))*(.28+.72*soft);
   col*=1.-(.294*H(cutD/6.1)+.196*H((cutD+19.)/4.7))*tuckD;
   col+=key*tuckD*(.033*H((cutD-14.)/8.)+.02*H((cutD+12.)/5.2));
   `:''}
   col*=1.-.54*underside-.32*inner*gathers;
   col*=1.-.37*crease*pull-.23*ridgeLine*pull;
   col*=1.-.42*cuff-.22*bellows*${top?'.2':'1.'};
   col+=key*(.023*curve+.055*edge1*pull+.019*max(-seam,0.))*soft;
   col+=rim*.038*smoothstep(.52,.64,dot(n,normalize(vec3(.5,.71,-.4))));
  `+(!wide?'':`
   // Cotton gathers under the sash, then opens into two deferred pleats.
   float c=phi+.0014*local.y-.08*sin(.017*local.y);
   float bite=sin(3.5*c+.23*s);
   float gather=H((bite+.113)/.146)*H((local.y-125.)/132.);
   float rollUp=H((bite-.162)/.386)*H((local.y-114.)/147.);
   float tension=H((local.y+${top?'29.':'-24.'}*sin(3.*phi+.16*s)-177.)/8.4);
   float shade=${top?'1.-smoothstep(56.,143.+36.*rad.y,local.y)':'H((local.y-239.)/21.)'};
   float wet=smoothstep(0.,1.,.52+.34*noise(local.xz*.064+.021*local.y)+.127*sin(37.*phi));
   col*=mix(vec3(.768,.691,.824),vec3(1.),1.-shade);
   col*=1.-.213*gather-.104*tension-.061*wet;
   col+=vec3(.041,.036,.062)*rollUp*soft;
   col+=vec3(.039,.061,.112)*smoothstep(.31,.97,-n.y)*(1.-.713*l);
   col+=vec3(.137,.054,.087)*powc(1.-facing,2.)*max(0.,-n.x);
  `)+twill+(leg?'':`
   // A cast occlusion, not a black line painted on a particular view.
   col*=1.-.55*compression;
   if(clock>=102.&&clock<106.5){
     float seatShadow=smoothstep(.003,.38,compression);
     // Compression comes from the registered pad imprints. A low lip
     // of displaced wool faces the sky; dents on its far side stay cool.
     float sweepW=.063*sin(local.y*.076+2.*rad.y)+.027*sin(11.*rad.x+local.y*.068);
     float lipW=compression+sweepW*smoothstep(.0,.29,compression);
     float rimW=H((lipW-.327)/.126);
     float pullW=H((lipW-.176)/.087)*smoothstep(.01,.134,compression);
     float pileW=H((lipW-.526)/.103);
     col*=1.-.239*seatShadow-.109*pileW-.129*pullW;
     col+=vec3(.017,.023,.051)*rimW*(.58+.42*soft)*seatShadow;
     col+=vec3(.012,.014,.027)*H((compression-.109)/.062)*seatShadow;
   }
   col+=vec3(.023,.021,.038)*compression*(1.-compression);
   col*=1.-.09*drape.z*H((dist-98.)/66.)*smoothstep(-.3,.76,pressure);
  `)+(shrine?'}':''),{defs:shrine?{TAGGED:1}:{},pose:{hinge:u(hinge),drape:u(drape),fitted}})
 m.uniforms.base.value.copy(base.uniforms.base.value)
 if(!leg)m.vertexShader='attribute vec3 wearPosition; attribute vec4 wearNormal;\n'+m.vertexShader
 const warp=shrine?'if(clock<72.||clock>=81.){':''
 return place(m,hingeHead+(leg?'':sleeveVars),warp+dist+hingeField+`
   float offset=(7.2*roll+6.8*ridge)*(.28+.84*push);
   float pinch=8.4*push*H((dist-17.)/41.);
   p.xz+=rad*(offset-pinch);
   float dRoll=-.119*d1*H(d1/11.)+.186*(d1+13.)*H((d1+13.)/8.);
   float dRidge=-.081*d2*H(d2/13.)+.126*(d2+15.)*H((d2+15.)/9.);
   n.y += ${top?'1.':'-1.'}*(dRoll+dRidge)*(.26+.74*push);
   n=normalize(n);
 `+(leg?compressKnee:freeSpan)+(shrine?'}':''))
}
// The bare sleeve is skin, not a cloth capsule. The two solved bones share
// their X axis (elbow hinge); -Z is the inside of the bend. Use that basis
// for both the pressure lines and the angular muscle attachments.
function muscle(tint,stage,hinge){
 const mat=material(tint,`
  float upper=${stage?'0.':'1.'};
  float y=D.x,dist=mix(y,300.-y,upper),f=hinge.z;
  float phi=(st.x-.5)*6.2831853;
  float side=sin(phi)*hinge.w,outer=cos(phi),inside=-outer;
  float bearing=smoothstep(-.21,.94,inside);
  float contact=H((dist-7.-9.*side)/8.7)*smoothstep(.12,.72,inside);
  float pit=H((dist-21.+6.*side)/22.)*bearing;
  float hingeAO=(.34*contact+.24*pit)*(.48+.84*f);
  bool lastExchange=clock>=90.&&clock<99.;
  bool shrineArm=(clock>=72.&&clock<81.)||lastExchange;
  float foldDistance=(1.-2.*upper)*dist-12.*side+4.2*side*side+3.*outer;
  if(shrineArm){
    // One oblique crease crosses both bones; mirrored pressure shadows
    // made a row of dark folds instead of one compressing cubital fossa.
    float penumbra=H(foldDistance/34.)*bearing;
    float crease=H(foldDistance/max(4.3,.9*fwidth(foldDistance)))*bearing;
    hingeAO=(.128*penumbra+.203*crease)*(.38+.62*f);
  }
  float point=H(dist/17.)*smoothstep(.32,.98,outer);
  float knob=H((outer-.08)/.41)*H(dist/24.);
  float elbow=H(dist/51.);
  float turn=.28*soft+.32*stepLight+.4*smoothstep(-.43,.69,e);
  vec3 hue=base*mix(vec3(.713,.485,.552)*fill,key*(.869+.138*soft),turn);
  // Give the far side a blue street reflection. The warm plane over the
  // bony ends is diffuse, not a white highlight drawn over the tattoo.
  float floorR=smoothstep(-.22,.82,-n.y);
  float sky=smoothstep(-.36,.77,n.y);
  float rimR=powc(1.-facing,1.92);
  hue+=rim*vec3(.048,.061,.116)*floorR*(.41+.59*rimR);
  hue+=key*(.032*shine+.033*powc(spec,10.)+.031*point+.021*knob);
  hue+=vec3(.033,-.018,-.012)*elbow+.32*shineEdge;
  hue+=mix(base*fill,key,.23)*D.z*(.59+.41*sky);
  // The lit and reflected planes meet in a narrow cel break. Bound
  // it to the actual deltoid and triceps turn; a normal facing the key
  // should not wash out the form at the lowest point of the biceps.
  float chop=.58*e+.32*n.y+.19*outer+.12*D.z-.81*D.y;
  float shadowA=1.-smoothstep(.131,.236,chop);
  if(shrineArm)shadowA=1.-smoothstep(.052,.33,chop+.063*bearing);
  float midA=1.-smoothstep(.28,.35,chop);
  hue=mix(hue,hue*vec3(.753,.639,.769)+rim*vec3(.02,.028,.043),shadowA);
  hue*=1.-midA*.073;
  float carve=smoothstep(.083,.159,D.y);
  hue*=1.-min(.63,(shrineArm?.68:1.)*(D.y+.113*carve)+hingeAO);
  // A pair of unequal planar cuts around the lateral epicondyle. Signed
  // distance crosses the weld, so neither line ends at the joint seam.
  float joint=(1.-2.*upper)*dist;
  float extensor=outer-.195+.0094*joint+.000065*joint*joint;
  float jointSide=smoothstep(.31,.91,abs(side));
  float spur=H((joint+5.)/33.)*jointSide;
  float edgeA=max(.049,.58*fwidth(extensor));
  float cutA=H(extensor/edgeA)*spur;
  float planeA=(1.-smoothstep(-.18,-.065,extensor))*spur;
  float bendA=H((joint+15.-31.*outer)/5.)*smoothstep(.07,.64,inside)*H((joint+23.)/26.);
  hue*=1.-.29*cutA-.16*planeA-(shrineArm?0.:.241)*bendA;
  if(shrineArm){
    // A warm turn under a tendon, a narrower cool reflection from
    // outside. Material coordinates stay fixed as the muscles flex.
    float mound=H((joint+94.-27.*side)/59.)*bearing;
    float tendon=H((side+.254+.0024*joint)/.173)*mound;
    float crest=H((joint-63.-26.*side)/46.)*H((outer+.63)/.32);
    float thread=H((foldDistance-10.)/7.6)*bearing;
    // The lower belly turns into a narrow angled tendon, rather than
    // ending at a perfectly transverse, light-to-dark contour.
    float headLift=H((joint+124.+34.*side)/75.)*bearing;
    float cleave=side-.44-.0032*(joint+118.)+.031*sin(joint*.066);
    float undercut=H((joint+113.)/52.)*bearing;
    float lineWidth=max(.047,.73*fwidth(cleave));
    float fineCut=H(cleave/lineWidth);
    float ridge=H((cleave+.112)/.097);
    float dart=H((side+.263-.0038*joint)/.098)*H((joint+56.)/33.)*bearing;
    hue*=1.-.123*undercut*fineCut-.123*dart;
    hue+=vec3(.065,.036,.022)*ridge*undercut;
    hue+=vec3(.071,.044,.038)*headLift*(1.-soft);
    float nearFold=H((joint+4.)/75.)*bearing;
    hue+=vec3(.057,.037,.027)*(mound+thread+.51*crest)*(.34+.66*soft);
    hue+=vec3(.082,.021,.024)*nearFold*(.39+.61*floorR);
    hue+=vec3(.048,.014,.011)*H((joint-94.)/97.)*floorR;
    hue*=1.-.117*tendon-.096*crest;
    hue+=rim*vec3(.069,.049,.095)*rimR*smoothstep(-.77,.58,-n.z);
    float warm=H((y-171.)/143.)*H((side-.499)/.364);
    hue+=warm*vec3(.047,.023,.008)*(.62+.38*sin(4.31*clock+.014*world.y));
  }
  hue+=key*vec3(.077,.052,.035)*H((extensor-.18)/.13)*spur;
  float pore=noise(vec2(y,.54*local.z+.71*local.x)*.273)-.5;
  hue*=.991+.018*pore;
  // At the heel of the hand match the palm shader without changing its
  // contact mesh or snapping the wrist line to a camera-facing normal.
  float wrist=${stage?'D.w':'0.'};
  vec3 hand=base*mix(vec3(.706,.518,.591)*fill,key,.49*smoothstep(-.02,.13,e)+.31*smoothstep(-.42,.43,e)+.2*soft);
  hand=(hand+.23*shineEdge+key*.019*shine)*(.75+.25*smoothstep(.06,.31,facing));
  hue=mix(hue,hand*(1.-D.y)+D.z*key*.41,.91*wrist);
  if(lastExchange){
    vec3 castW=base*mix(vec3(.706,.518,.591)*fill,key,.26+.53*(.49*smoothstep(-.02,.13,e)+.31*smoothstep(-.42,.43,e)+.2*soft)+.16*soft);
    hue=mix(hue,castW,.68*wrist);
  }
  if(shrineArm&&upper<.5){
    float longRadial=sin(phi)*.20924-cos(phi)*.97786*hinge.w;
    float dorsal=cos(phi)*.20924+sin(phi)*.97786*hinge.w;
    float track=longRadial*hinge.w-.16-.0029*(y-235.);
    float reach=H((y-232.)/46.)*smoothstep(.06,.69,dorsal);
    float tendon=H((track+.07)/.163)+.77*H((track+.543)/.128);
    hue+=vec3(.043,.029,.016)*tendon*reach;
    hue*=1.-.083*H((track+.242)/.128)*reach;
    hue+=vec3(.024,.013,.014)*H((y-281.)/24.)*floorR;
  }
  ${stage?'':shoulderLight}
  float path=y-(3.+2.43*upper)*sin(phi+.17)-2.45*outer-2.1*outer*side;
  float mark=min(abs(path-54.),abs(path-91.-1.9*outer));
  float width=clamp(.57*fwidth(path),.96,3.1);
  float bandInk=1.-smoothstep(9.2-width,9.2+width,mark);
  vec3 ink=vec3(.089,.042,.106)*direct+.036*shineEdge+.016*key*shine;
  if(shrineArm){
    // Pigment is in the skin, not a hard plastic collar. Carry the
    // facing-dependent reflection and the same fire return into the black.
    ink+=vec3(.051,.024,.029)*sky*soft+vec3(.046,.009,.014)*floorR;
    ink+=key*.051*powc(spec,17.)+.047*hue*rimR;
    if(lastExchange){
      ink+=vec3(.034,.039,.098)*rimR*(.36+.64*sky);
      hue+=rim*vec3(.019,.027,.052)*sky*powc(1.-facing,2.2);
    }
    hue*=1.-.057*H((mark-10.1)/(1.1+width));
  }
  col=mix(hue,ink,bandInk);
 `,{defs:{TAGGED:1},pose:{hinge:u(hinge)}})
 mat.fragmentShader=hingeHead+'\n'+mat.fragmentShader
 return mat
}

const armColumns=64,armRows=84
// At the wrist X turns into the dorsal plane of the hand. A flattened,
// slightly squared cross section hides the open heel inside the radius.
const wristW=profile([[176,41],[224,35],[260,32],[279,32.7],[295,30.7],[306,31.3],[316,30.2],[326,22.2],[333,9]])
const wristD=profile([[176,41],[224,32],[260,26.5],[275,24.1],[293,22],[304,20.7],[315,19.5],[325,16],[333,11]])
function armSkin(upper,x,z,side,y,w,d){
 const lateral=x*side
 let k=0,dx=0,dz=0,light=0,shade=0
 if(upper){
   const cap=bell((y+3)/74)
   const bridge=bell((y+29)/54)*ease(-.69,.46,z)
   const cleft=bell((z-.16+.0042*y)/.162)*bell((y-5)/51)
   const insertion=y-107+36*z-21*lateral
   const tail=bell(insertion/11.5)*ease(-.52,.77,lateral)
   const under=bell((y-11)/39)*ease(.16,-.92,z)
   const bundle=bell((y-166)/53)*ease(.29,-.9,z)
   const long=bell((y-157)/73)*ease(-.33,.64,z)
   const split=bell((z+.21-.0034*(y-170))/.139)*bell((y-171)/63)
   const shaft=bell((z-.26+.002*(y-192))/.24)*bell((y-201)/61)
   const pull=bell((y-249)/39)*ease(.37,-.74,z)
   dx=side*(5.7*cap+3.6*bridge+1.9*long)
   dz=9.7*bridge+4.7*cap+2.4*long
   k=5.6*bridge-3.5*cleft-3.5*tail-4.5*under+11.3*bundle+5.7*long-4.2*split+3.2*shaft-3.3*pull
   const seal=ease(-88,-51,y)
   k*=seal;dx*=seal;dz*=seal
   light=.082*bridge+.084*bundle+.064*shaft+.049*long
   shade=.127*cleft+.159*tail+.162*under+.175*split+.098*pull
   // The return underneath the arm is close to the chest. Fade this
   // short attachment shadow before the deltoid meets the free humerus.
   shade+=.21*ease(-8,-66,y)*ease(.35,-.79,z)
 }else{
   const belly=bell((y-91)/51)*ease(.48,-.78,z)
   const ridge=bell((z+.39-.0025*(y-115))/.33)*bell((y-121)/71)
   const cut=bell((z+.049-.0034*(y-121))/.123)*bell((y-138)/71)
   const ulna=bell((z-.63)/.18)*bell((y-162)/103)
   const radial=x*cos(1.36)-z*sin(1.36)*side
   const dorsal=z*cos(1.36)+x*sin(1.36)*side
   const taper=ease(154,255,y)
   const span=1/Math.pow((abs(radial)/wristW(y))**2.51+(abs(dorsal)/wristD(y))**2.51,1/2.51)
   w=mix(w,span,taper);d=mix(d,span,taper)
   const line=radial*side+.11-.0016*(y-247)
   const back=ease(.17,.81,dorsal)*bell((y-263)/62)
   const tendon=(bell((line-.31)/.161)+.81*bell((line+.29)/.153))*back
   const groove=bell(line/.114)*back
   const end=bell((y-276+6*radial*side)/12)*ease(.42,.95,abs(radial))
   const heel=bell((y-296-4*radial)/4.7)*ease(.33,-.86,dorsal)
   k=6.4*belly+5.8*ridge-3.3*cut+2.3*ulna+1.92*tendon-.91*groove+2.21*end-.94*heel
   dz=-3.9*bell((y-117)/74)
   light=.081*ridge+.045*ulna+.065*tendon+.043*end
   shade=.166*cut+.123*groove+.147*heel+.096*bell((z-.398)/.114)*bell((y-193)/72)
 }
 // Fade into the common elbow ring. Keep pigment tied to the unbent
 // station, otherwise the bands slide when the elbow curls.
 const fade=ease(1,55,upper?300-y:y)
 return [vec(x*(w+k)+dx,y,z*(d+k)+dz),[y,shade*fade,light*fade,upper?0:ease(255,309,y)]]
}

// A shared ring in the angular bisector plane replaces both elbow caps.
// Each branch is local to its original bone. Its metric is converted from
// millimetres before welding, including the forearm's 284/300 Y scale.
function skinFit(mesh,part,upper,side){
 const g=mesh.geometry,{position:p,normal:n}=g.attributes
 const rest=p.array.slice(),jStride=armColumns+1
 const cut=upper?jStride*armRows:0
 const offset=upper?-1:1
 const v=vec(),other=vec()
 // The rig owns the rotation of the hand, including the recovery after
 // impact. Locate the palm by its wrist joint, not by a scene child index.
 // Read its rotation only; no hand vertices or bone transforms are edited.
 let hand
 const restTurn=new T.Quaternion().setFromAxisAngle(vec(0,1,0),-side*1.36)
 const twist=new T.Quaternion(),turn=new T.Quaternion()
 // Shrine close-up. Independent bind surface: both fights must return
 // to their calibrated contact geometry without drift.
 let handSign=false,loaded
 const axial=new T.Quaternion(),swing=new T.Quaternion(),subTurn=new T.Quaternion()
 const carpus=vec()
 function prepareSign(){
   loaded=rest.slice()
   for(let j=0;j<=armRows;j++){
     const start=j*jStride,y=rest[3*start+1]
     if(upper&&y<=83)continue
     for(let i=0;i<jStride;i++){
       const k=3*(start+i),phi=(i/armColumns-.5)*tau
       const x=sin(phi),z=cos(phi),s=side*x
       if(upper){
         // Extend the brachialis behind the distal biceps. Two unequal
         // sides: the medial tendon and the lateral triceps sweep.
         const low=bell((y-229+9*s)/58),long=bell((y-189-17*s)/71)
         const split=bell((z+.21-.0034*(y-170))/.139)*bell((y-171)/63)
         const taper=ease(83,131,y)
         const cord=bell((z+.36-.003*(y-218))/.244)*low
         const relief=(6.54*low+1.86*long+2.45*split+1.71*cord)*taper
         loaded[k]+=x*relief
         loaded[k+2]+=z*(relief-5.11*bell((y-164)/41)*taper)
           -2.13*low*taper
       }else{
         const bundle=bell((y-77.-23*s)/49)
         const sweep=bell((y-59.)/52)*ease(.41,-.92,z)
         const roll=bell((z+.34+.0012*(y-129))/.293)*bell((y-114)/67)
         const relief=(1.63*bundle+3.75*sweep-1.74*roll)*ease(203,156,y)
         loaded[k]+=x*(relief+1.3*sweep)
         loaded[k+2]+=z*relief
       }
     }
   }
 }
 function followWrist(finisher){
   if(!hand){
     const joint=v.set(0,300*part.scale.y,0).applyQuaternion(part.quaternion).add(part.position)
     const chest=part.parent
     chest.traverse(o=>{
       if(!o.isMesh||!o.material?.uniforms?.grip)return
       let node=o
       while(node.parent!==chest)node=node.parent
       if(node.position.distanceToSquared(joint)<.01)hand=node
     })
   }
   if(!hand)return
   twist.copy(part.quaternion).invert().multiply(hand.quaternion).multiply(restTurn).normalize()
   const scale=part.scale.y
   if(handSign){
     // Pronation is shared by the shaft. Flexion belongs to the carpus:
     // rotating the whole radius about a point at its far end bows its
     // centreline by over 30 mm in a modestly flexed sign.
     axial.set(0,twist.y,0,twist.w).normalize()
     swing.copy(twist).multiply(subTurn.copy(axial).invert()).normalize()
     carpus.set(0,1,0).applyQuaternion(swing);carpus.y=0
   }
   const close=handSign?ease(.635,.893,2*Math.acos(min(1,abs(swing.w)))):0
   for(let j=0;j<=armRows;j++){
     const start=j*jStride,y=rest[3*start+1]
     if(y<160)continue
     const bind=handSign?loaded:rest
     if(handSign){
       turn.identity().slerp(swing,ease(218-19*close,288-9*close,y))
       turn.multiply(subTurn.identity().slerp(axial,ease(160,255,y)))
     }else turn.identity().slerp(twist,ease(160,263,y))
     // The distal radius is nearly straight; only the fleshy heel
     // fills the compressed side. Keep enough cover over the open cuff.
     const fan=handSign?bell((y-247)/24)*ease(288,269,y):0
     const support=handSign?1.+.026*bell((y-266)/22.)+.072*fan*carpus.length():1-.119*finisher*ease(278,310,y)
     for(let i=start;i<start+jStride;i++){
       v.set(bind[3*i]*support,(y-300)*scale,bind[3*i+2]*support).applyQuaternion(turn)
       if(handSign)v.addScaledVector(carpus,9.8*fan*(1.-.57*close))
       p.setXYZ(i,v.x,300+v.y/scale,v.z)
     }
   }
 }
 function move(c,s,load,sign,finisher){
   if(handSign!==sign){
     handSign=sign
     if(handSign&&!loaded)prepareSign()
     p.array.set(handSign?loaded:rest)
   }
   const bind=handSign?loaded:rest
   const scale=part.scale.y
   for(let i=0;i<jStride;i++){
     const phi=(i/armColumns-.5)*tau,x=sin(phi),z=cos(phi)
     const inside=ease(.19,-.87,z)
     const lobe=bell((z-.08)/.48)
     const settle=handSign?1:finisher
     const jointX=x*(43.1+6.4*lobe+1.82*x*side+(2.7+2.73*load)*settle)
     // The fossa is not a pinched hourglass. Its inner surface spans the
     // intersection of two muscular ellipses, limited at deep flexion.
     const hold=mix(12*load,min(81.,42.8/max(.42,c))-42.3,settle)
     const jointZ=z*(42.3+9.3*ease(.54,.96,z)+inside*hold)
     const reach=68+76*load*inside+(10-2*load*inside)*settle
     const k0=-jointZ*s,z0=jointZ*c
     const elbow=upper?300:0
     for(let j=0;j<=armRows;j++){
       const id=cut+i+j*jStride*offset
       const start=3*id,y=rest[start+1]
       const dist=abs(y-elbow)*scale
       if(dist>=156)break
       const h=sat(dist/reach),gather=1-ease(0,1,h)
       const u=h*(1-h)*(1-h)
       // The term in u sets a common tangent at the joint. A longer
       // excursion on the inner arc keeps the folded skin out of the hinge.
       // Keep the same tangent across the weld. At the inside, shorten
       // *both* components of that tangent as the skin compresses.
       const speed=1.-.638*load*inside*settle
       const thick=mix(1.-.46*inside,speed,settle)
       const along=dist+k0*gather+(c*speed-1)*u*reach
       const z1=mix(bind[start+2],z0,gather)+s*u*reach*thick
       const x1=mix(bind[start],jointX,gather)
       const pinch=inside*load*bell((dist-16)/12)*ease(0,13,dist)
       p.setXYZ(id,x1,elbow+offset*along/scale,z1+(3.7-3.01*settle)*pinch)
     }
   }
   if(!upper)followWrist(finisher)
   p.needsUpdate=true
   g.computeVertexNormals()
   if(handSign){
     // Blend toward the long fibre direction across the distal biceps.
     // A single 9 mm bump should not turn off an entire band of key.
     for(let j=0;j<=armRows;j++){
       const first=j*jStride,y=rest[3*first+1]
       const strength=upper?.58*ease(91,152,y)*ease(274,212,y):
          .28*ease(25,87,y)*ease(245,171,y)
       if(strength<.001)continue
       for(let i=0;i<=armColumns;i++){
         const phi=(i/armColumns-.5)*tau,index=first+i
         const longitudinal=upper?-.073*cos(phi+.024*(y-161)): .092
         other.set(sin(phi),longitudinal,cos(phi)).normalize()
         v.fromBufferAttribute(n,index).lerp(other,strength).normalize()
         n.setXYZ(index,v.x,v.y,v.z)
       }
     }
   }
   for(let i=0;i<n.count;i+=jStride){
     const j=i+armColumns
     v.fromBufferAttribute(n,i).add(other.fromBufferAttribute(n,j)).normalize()
     n.setXYZ(i,v.x,v.y,v.z);n.setXYZ(j,v.x,v.y,v.z)
   }
   n.needsUpdate=true
 }
 return {move,cut,n}
}
function skinHinge(a,b){
 const av=vec(),bv=vec(),qa=new T.Quaternion(),qb=new T.Quaternion()
 return t=>{
   const A=a.part,B=b.part
   const sign=t>=72&&t<81
   av.set(0,1,0).applyQuaternion(A.quaternion)
   bv.set(0,1,0).applyQuaternion(B.quaternion)
   const c=Math.sqrt(sat(.5+.5*av.dot(bv))),s=Math.sqrt(sat(1-c*c))
   // Rise into the tighter view only after the kick has cleared the
   // wrist. Both halves must share this factor at the elbow's weld.
   const counter=ease(92.73,92.954,t)*ease(99.,98.887,t)
   a.skin.move(c,s,a.hinge.z,sign,counter);b.skin.move(c,s,a.hinge.z,sign,counter)
   qa.copy(A.quaternion).invert();qb.copy(B.quaternion).invert()
   for(let i=0;i<=armColumns;i++){
     const j=i+a.skin.cut,n=a.skin.n,m=b.skin.n
     av.fromBufferAttribute(n,j).divide(A.scale).applyQuaternion(A.quaternion).normalize()
     bv.fromBufferAttribute(m,i).divide(B.scale).applyQuaternion(B.quaternion).normalize()
     av.add(bv).normalize()
     bv.copy(av).applyQuaternion(qb).multiply(B.scale).normalize()
     av.applyQuaternion(qa).multiply(A.scale).normalize()
     n.setXYZ(j,av.x,av.y,av.z);m.setXYZ(i,bv.x,bv.y,bv.z)
   }
 }
}
// Axis-aligned boxes over the fixed UV grid. Refit, do not rebuild, when
// the elbow moves. The distance is measured in world millimetres even when
// the owner and helper have different scales. There is no camera in this solve.
function sheetDistance(width,height){
 const points=Array.from({length:(width+1)*(height+1)},()=>vec())
 const blocks=[]
 function split(x,y,w,h){
  const node={lo:vec(),hi:vec()}
  if(w*h<=4){
   node.indices=[]
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=x+i+(y+j)*(width+1)
    node.indices.push(a,a+1,a+width+1,a+1,a+width+2,a+width+1)
   }
  }else if(w>=h){
   const n=w>>1
   node.l=split(x,y,n,h);node.r=split(x+n,y,w-n,h)
  }else{
   const n=h>>1
   node.l=split(x,y,w,n);node.r=split(x,y+n,w,h-n)
  }
  blocks.push(node)
  return node
 }
 const tree=split(0,0,width,height)
 const basis=new T.Matrix3()
 let surfaceNormals
 function refresh(local,world,normals){
  surfaceNormals=normals;basis.getNormalMatrix(world)
  for(let i=0;i<points.length;i++)points[i].fromBufferAttribute(local,i).applyMatrix4(world)
  for(const {lo,hi,indices,l,r} of blocks){
   if(!indices){lo.copy(l.lo).min(r.lo);hi.copy(l.hi).max(r.hi);continue}
   lo.setScalar(Infinity);hi.setScalar(-Infinity)
   for(const i of indices){lo.min(points[i]);hi.max(points[i])}
  }
 }
 const triangle=new T.Triangle(),q=vec(),nearest=vec(),hitNormal=vec(),test=vec()
 let best=0,ia=0,ib=0,ic=0
 const lower=({lo,hi})=>{
  const dx=max(0,lo.x-test.x,test.x-hi.x),dy=max(0,lo.y-test.y,test.y-hi.y),dz=max(0,lo.z-test.z,test.z-hi.z)
  return dx*dx+dy*dy+dz*dz
 }
 function visit(node){
  const {l,r,indices}=node
  if(indices){
   for(let j=0;j<indices.length;j+=3){
    triangle.a=points[indices[j]];triangle.b=points[indices[j+1]];triangle.c=points[indices[j+2]]
    triangle.closestPointToPoint(test,q)
    const d=q.distanceToSquared(test)
    if(d<best){
     best=d;nearest.copy(q);triangle.getNormal(hitNormal)
     ia=indices[j];ib=indices[j+1];ic=indices[j+2]
    }
   }
   return
  }
  const a=lower(l),b=lower(r)
  if(a<b){if(a<best)visit(l);if(b<best)visit(r)}
  else{if(b<best)visit(r);if(a<best)visit(l)}
 }
 const bary=vec(),vertexNormal=vec()
 function gap(p,normal,hit){
  test.copy(p);best=Infinity;visit(tree)
  // On a sharp ridge the closest point can be *on* an edge. One adjacent
  // triangle can then face away from a point which is actually outside.
  // Use the shared vertex normals for the sign, not whichever triangle
  // happened to win the tie. Keep the exact point-to-triangle distance.
  const d=q.subVectors(test,nearest).dot(hitNormal)
  if(d*d<best*.99999){
   T.Triangle.getBarycoord(nearest,points[ia],points[ib],points[ic],bary)
   hitNormal.fromBufferAttribute(surfaceNormals,ia).multiplyScalar(bary.x)
    .addScaledVector(vertexNormal.fromBufferAttribute(surfaceNormals,ib),bary.y)
    .addScaledVector(vertexNormal.fromBufferAttribute(surfaceNormals,ic),bary.z)
    .applyNormalMatrix(basis)
  }
  normal?.copy(hitNormal);hit?.copy(nearest)
  return Math.sqrt(best)*(q.subVectors(test,nearest).dot(hitNormal)<0?-1:1)
 }
 return {points,refresh,gap}
}
const spanColumns=42,spanRows=58
function loadedSleeve(mesh,top,hinge,drape,fitted){
 const g=mesh.geometry,rest=g.attributes.position
 const simulated=new T.BufferGeometry()
 const position=new T.BufferAttribute(new Float32Array(rest.count*3),3).setUsage(T.DynamicDrawUsage)
 const normal=new T.BufferAttribute(new Float32Array(rest.count*4),4).setUsage(T.DynamicDrawUsage)
 g.setAttribute('wearPosition',position);g.setAttribute('wearNormal',normal)
 simulated.setIndex(g.index);simulated.setAttribute('position',position)
 const sag=vec(),wind=vec(),anchor=vec(),last=vec(),delta=vec(),inverse=new T.Quaternion()
 let previous=-1e3,braced=0
 function hang(t){
  mesh.updateWorldMatrix(true,false)
  const mid=anchor.set(0,150,0).applyMatrix4(mesh.matrixWorld)
  const dt=t-previous,step=dt>0&&dt<.099&&!newBlocking(previous,t)
  if(!step){
   if(dt!==0||!mid.equals(last)){sag.setScalar(0);wind.setScalar(0)}
  }else{
   // Relax a lagging piece of lining, including short uneven shutter
   // intervals. The exponential step stays bounded during fast cuts.
   delta.subVectors(mid,last)
   if(delta.length()>180){sag.setScalar(0);wind.setScalar(0)}
   else{
    sag.addScaledVector(delta,-.075).multiplyScalar(Math.exp(-16*dt)).clampLength(0,6.2)
    wind.lerp(sag,1-Math.exp(-24*dt))
   }
  }
  previous=t;last.copy(mid)
  mesh.getWorldQuaternion(inverse).invert()
  delta.set(0,top?-3.6:-5.1,0).addScaledVector(wind,1-braced).applyQuaternion(inverse)
  drape.set(delta.x,delta.z,min(1,wind.length()/6.2))
 }
 let shell
 const local=vec(),lip=vec(),radial=vec()
 function publish(){
  simulated.computeVertexNormals()
  const n=simulated.attributes.normal
  // Share normals at both copies of the tube seam, but leave UVs split.
  for(let i=0;i<n.count;i+=spanColumns+1){
   const j=i+spanColumns
   lip.fromBufferAttribute(n,i).add(local.fromBufferAttribute(n,j)).normalize()
   n.setXYZ(i,lip.x,lip.y,lip.z);n.setXYZ(j,lip.x,lip.y,lip.z)
  }
  for(let i=0;i<n.count;i++)normal.setXYZ(i,n.getX(i),n.getY(i),n.getZ(i))
  normal.needsUpdate=true;position.needsUpdate=true
  shell.refresh(position,mesh.matrixWorld,n)
 }
 function prepare(){
  shell??=sheetDistance(spanColumns,spanRows)
  fitted.value=1
  const {x,y,z,w:side}=hinge
  for(let j=0;j<rest.count;j++){
   // Evaluate the same free sleeve as hingeField and freeSpan before
   // contact. The loaded draw uses the result rather than warping twice.
   local.fromBufferAttribute(rest,j)
   const a=(g.attributes.uv.getX(j)-.5)*tau,c=cos(a),s=sin(a)
   const dist=top?300-local.y:local.y
   const push=z*ease(-.4,.87,s*x+c*y),sweep=(-s*y+c*x)*side
   const fold=sin(2*a+.43*side)
   const d1=dist-40-21*sweep-12*fold,d2=dist-74+32*sweep-7*fold
   const r1=bell(d1/11)-.83*bell((d1+13)/8)
   const r2=bell(d2/13)-.72*bell((d2+15)/9)
   const radius=(7.2*r1+6.8*r2)*(.28+.84*push)-8.4*push*bell((dist-17)/41)
   const u=sat(local.y/300),f=4*u*(1-u)
   position.setXYZ(j,local.x+s*radius+drape.x*f,local.y,local.z+c*radius+drape.y*f)
   normal.setW(j,0)
  }
  publish()
  return shell
 }
 const depth=new Float32Array(rest.count),pressure=new Float32Array(rest.count)
 function compress(stamps){
  // Each pad drives a finite patch. Combine by maximum to avoid adding
  // two adjacent fingers into a trench. Return a small raised ridge at
  // the edge, as the wool displaced by the palm bunches under the grip.
  depth.fill(0);pressure.fill(0)
  for(const {center,width,amount,force} of stamps){
   const d=width*width,limit=5.3*d
   for(let i=0;i<rest.count;i++){
    const r2=center.distanceToSquared(shell.points[i])
    if(r2>limit)continue
    const w=Math.exp(-r2/d)
    depth[i]=max(depth[i],w*amount)
    pressure[i]=max(pressure[i],Math.sqrt(w)*force)
   }
  }
  for(let i=0;i<rest.count;i++){
   const v=pressure[i],depression=depth[i]-.68*v*bell((v-.35)/.17)
   normal.setW(i,v)
   if(!v)continue
   radial.fromBufferAttribute(normal,i)
   local.fromBufferAttribute(position,i).addScaledVector(radial,-depression)
   position.setXYZ(i,local.x,local.y,local.z)
  }
  publish()
 }
 return {hang,prepare,compress,brace(k){braced=sat(k)},reset(){fitted.value=0;braced=0},get surface(){return shell}}
}
// The turned cuff can slide up the arm. Take up the length above its
// fastening, and keep a narrow wrinkle where the cloth has to gather.
// Move the rest attribute itself; the tactile solver must read exactly
// the shell the camera will see. No changes to upper arm or to leg.
function slidingCuff(part,mesh,edge,lining,stud){
 const p=mesh.geometry.attributes.position,initial=p.array.slice()
 const band=[edge,lining,stud].map(o=>[o,o.position.y])
 const pickups=[]
 for(let i=0;i<p.count;i++){
   const y=p.getY(i)
   if(y<=205)continue
   const x=p.getX(i),z=p.getZ(i),a=Math.atan2(x,z)
   const w=ease(205,283,y)
   const ridge=.033*bell((y-246+6*sin(2*a))/8)-.02*bell((y-232+6*sin(2*a))/7)
   pickups.push({i,w,ridge})
 }
 let current=0
 return (pull=0)=>{
   if(pull===current)return
   current=part.userData.pull=pull
   for(const [o,y] of band)o.position.y=y-pull
   for(const {i,w,ridge} of pickups){
     let j=3*i
     const scale=1+pull*ridge/42
     p.setXYZ(i,initial[j]*scale,initial[j+1]-pull*w,initial[j+2]*scale)
   }
   p.needsUpdate=true
   mesh.geometry.computeVertexNormals()
 }
}
function cutSleeve(root,side,base,stage,m,fasten){
 const part=group(root),upper=stage%2===0,leg=stage>1,skin=!leg&&m.suk
 const rows=skin?bare[stage]:clothPanels[stage]
 const hinge=new T.Vector4(0,0,0,side)
 const drape=vec(),fitted=u(0)
 const mat=skin?muscle(m.skin,stage,hinge):clothSleeve(base,stage,side,hinge,drape,fitted,leg&&m.suk)
 const rx=profile(rows.map(([h,x])=>[h,x])),rz=profile(rows.map(([h,x,z])=>[h,z]))
 const shape=new Quilt(),h0=rows[0][0],h1=rows.at(-1)[0]
 const size=m.f?(leg?.92:.866):1
 shape.patch(skin?armColumns:spanColumns,skin?armRows:spanRows,(u,w)=>{
  const a=tau*(u-.5),y=mix(h0,h1,w)
  const x=sin(a),z=cos(a),fade=ease(h0,h0+54,y)*ease(h1,h1-40,y)
  let dx=0,dz=0,dy=0,k=0
  if(skin)return armSkin(upper,x,z,side,y,rx(y),rz(y))
  else{
   const seam=y+13*sin(a*2+.31*side)-16*side*cos(a)
   const band=upper?bell((y-81)/73):bell((y-193)/72)
   k=1.86*sin(a*4.0+.009*y)*fade+2.21*cos(a*3-.021*y)*fade
   k+=band*(3.91*bell((seam-178)/17)-2.6*bell((seam-187)/9))
   if(!upper)k+=4.9*bell((seam-235)/12)-3.8*bell((seam-247)/9)
   if(upper&&!leg){
    // A bias-cut crown continues the jacket slope into the sleeve.
    // The folded dart runs down and away from the shoulder seam.
    const cap=bell((y+17)/68),outside=x*side
    const line=y-73+39*outside+21*z-9*sin(2*a+.62*side)
    dx=-side*5.7*cap
    // The bias must vanish at the cap pole or a single vertex
    // protrudes through the shoulder of every coat on a long lens.
    dy+=15.4*outside*cap*(rx(y)/71)
    k+=fade*(4.1*bell((line-16)/12)-4.3*bell(line/9)
        +2.76*bell((line+12)/8)-2.46*bell((line+19)/7))*ease(.67,-.48,z)
    k+=fade*(2.31*bell((y-131+21*z-29*outside)/9)-2.2*bell((y-143+21*z-29*outside)/13))
   }
   if(leg){
    if(m.suk){
     const open=upper?ease(42,117,y)*ease(324,163,y):ease(-11,114,y)*ease(284,163,y)
     const fan=a+.0014*y-.08*sin(.017*y)
     const folds=sin(3.5*fan+.23*side)
     const scallop=6*bell((folds-.25)/.54)-7.1*bell((folds+.11)/.25)
     const seam=y+(upper?29:-24)*sin(3*a+.16*side)-177
     k+=open*((upper?9.7:8.1)+scallop-3.72*bell(seam/11)+5.8*bell((seam-14)/15))
     if(!upper)k+=5.81*bell((y-217+23*cos(2*a+.24))/12)
    }
    dz=(upper?7:-8)*bell((y-128)/99)
    k+=4.36*cos(3*a-.47*side)*fade*bell((y-103)/74)
   }
   dy+=fade*(4.1*sin(3*a+.013*y)+3.8*cos(a*2-.02*y))
  }
  return [vec(size*(x*(rx(y)+k)+dx),y+dy,size*(z*(rz(y)+k)+dz))]
 })
 const mesh=shape.mesh(part,mat)
 const fabric=leg||skin?null:loadedSleeve(mesh,upper,hinge,drape,fitted)
 let drawBack
 if(!upper&&!skin){
  // Folded cuff and actual turned lining. The button lands on its top leaf.
  const w=(leg?59:42)*size,d=(leg?58:41)*size,h=leg?292:300
  const cuff=material('#ffffff',`
   float a=(st.x-.5)*6.283185;
   float overlap=H((sin(a+.11)-.4)/.023);
   float edgeBand=H((st.y-.19)/.025)+H((st.y-.58)/.022);
   float shape=smoothstep(.66,.79,st.y);
   col=base*direct*(1.-.41*overlap-.37*edgeBand-.52*shape);
   col+=key*.068*H((st.y-.54)/.029)*soft;
  `+twill)
  cuff.uniforms.base.value.copy(base.uniforms.base.value)
  const lip=leg?19:34
  const edge=shell(part,cuff,[[h-lip-4,w-2,d-4],[h-lip,w+2,d+1],[h-lip+3,w+3,d+2],
   [h-10,w+2,d+1],[h-3,w+1,d],[h+1,w,d],[h+1,w-4,d-4],
   [h-4,w-6,d-6],[h-13,w-6,d-7]],44,(p,a)=>{p.y+=2.7*sin(2*a)+2.3*cos(a);return p})
  const lining=shell(part,cloth('#090b19'),[[h-27,w-4,d-4],[h-25,w-11,d-11],[h-27,1,1]],32)
  if(!leg)drawBack=slidingCuff(part,mesh,edge,lining,fasten(part,1,h-17,d+1.2,7))
 }
 return {part,hinge,fabric,drawBack,skin:skin?skinFit(mesh,part,upper,side):null}
}
export function suitPair(root,side,model,base,leg,fasten){
 const a=cutSleeve(root,side,base,leg?2:0,model,fasten)
 const b=cutSleeve(root,side,base,leg?3:1,model,fasten)
 const articulate=a.skin?skinHinge(a,b):null
 const seat=leg?instep(b.part,model.blond):null
 const garment=leg&&model.suk?shinobi(a.part,b.part,side):null
 const rel=new T.Quaternion(),dir=vec()
 function crease(hinge,inverse=false){
  dir.set(0,inverse?-1:1,0).applyQuaternion(rel)
  const flex=ease(.998,-.7,dir.y*(inverse?-1:1))
  const r=max(.08,Math.hypot(dir.x,dir.z))
  hinge.set(dir.x/r,dir.z/r,flex,side)
 }
 return {upper:a.part,lower:b.part,cap:a.fabric,cuff:b.fabric,
 drawBack:b.drawBack,
 reset(){a.fabric?.reset();b.fabric?.reset();b.drawBack?.()},
 fit(t,foot){
  seat?.(foot)
  garment?.(t)
  rel.copy(a.part.quaternion).invert().multiply(b.part.quaternion)
  crease(a.hinge)
  rel.invert()
  crease(b.hinge,true)
  articulate?.(t)
  if(Number.isFinite(t)){a.fabric?.hang(t);b.fabric?.hang(t)}
 }}
}

const jacketPattern=[
 [-106,192,148],[-74,191,145],[-10,187,143],[61,180,134],[106,172,127],
 [157,165,126],[201,168,127],[239,165,126],[294,173,130],[356,191,141],
 [413,208,148],[465,218,145],[493,226,139],[514,223,132],[532,208,122],
 [552,169,108],[573,111,91],[592,74,75],[602,45,43]]
const widthAt=profile(jacketPattern.map(([y,x])=>[y,x]))
const depthAt=profile(jacketPattern.map(([y,x,z])=>[y,z]))
const lapAt=y=>7+.017*(y-180)+.000811*max(0,y-274)**2+2.75*sin(y*.014)
const buttonAt=j=>478-j*102
function coatPosition(a,y,phase,tag=false){
 const x=widthAt(y)*sin(a),side=Math.sign(x),u=abs(x),front=cos(a)
 const waist=bell((y-138)/119),hem=ease(71,-104,y)
 const span=(c,w)=>bell((y-c)/w)
 const under=y-309-.794*(u-102)+.0014*(u-133)**2-8*side-22*sin(phase*2+.013*u+side)
 const fold=y-139+.31*(u-98)*side-18*sin(2*a+phase)
 const inset=ease(48,171,u)
 // Bias-cut waist and asymmetric bunching under the lifted arm.
 let r=(1.9*sin(a*5+phase+y*.008)+1.3*cos(a*3-y*.011))*ease(592,468,y)
 r+=inset*(5.2*bell((under-20)/16)-7.6*bell(under/12.5)+3.8*bell((under+26)/13))
 r+=(.4+.6*inset)*(7.8*bell((fold-16)/17)-6.1*bell(fold/10)+3.5*bell((fold+21)/13))
 r+=waist*2.6*sin(3*a-.008*y)+hem*4.2*sin(a*4+.52)
 const lip=x-lapAt(y)
 let z=(depthAt(y)+r)*signPow(front,.867)
 if(front>0){
  z+=ease(0,.79,front)*(6.5*span(432,73)*bell((u-96)/71)-4.6*span(369,71)*bell(u/24))
  z+=2*bell((lip-13)/12)-1.7*bell(lip/4)
  for(let j=0;j<5;j++)z-=2.2*bell((x-lapAt(buttonAt(j))-18)/21)*span(buttonAt(j),8)
 }else z-=3.7*bell((u-97)/71)*span(413,94)
 return vec(x+sin(a)*r,y+hem*(6.3*sin(a*3+phase)-5.3*cos(a)+3.1*side),z)
}
const tailorHead='uniform float graspAmount; uniform vec4 lift,legSwing,coatDrag; uniform vec3 socketA,socketB; uniform mat3 hipFrame;'
const raise=`
 float height=local.y,knee=1.-smoothstep(-58.,193.,height);
 float ax=abs(local.x),sgnX=sign(local.x);
 float upArm=mix(lift.x,lift.y,step(0.,local.x));
 float forwardArm=mix(lift.z,lift.w,step(0.,local.x));
 float pocket=smoothstep(57.,204.,ax)*H((height-397.)/129.);
 float line=height-336.-.714*(ax-114.)-32.*upArm+22.*forwardArm*sgnX;
 float pressure=(upArm*.78+abs(forwardArm)*.6)*pocket;
 p.y+=pocket*(21.*upArm-8.*abs(forwardArm));
 p.z+=pocket*12.*forwardArm+pressure*(5.9*H((line-14.)/14.)-8.*H(line/11.))*sign(local.z);
 p.x+=sgnX*pressure*(3.*H((line-14.)/14.)-5.*H(line/11.));
 // Feed the solved clavicle motion into the armhole. A second seam
 // follows the free skirt particles around each rear quarter of the coat.
 vec3 load=mix(socketA,socketB,step(0.,local.x));
 float socket=smoothstep(93.,219.,ax)*H((height-483.)/93.);
 p+=load*socket;
 float drape=(1.-smoothstep(-106.,91.,height))*(1.-smoothstep(-68.,101.,local.z));
 p.xz+=drape*mix(coatDrag.xy,coatDrag.zw,smoothstep(-35.,35.,local.x));
 p=mix(p,hipFrame*p,.86*knee);
 n=normalize(mix(n,hipFrame*n,.86*knee));
 // A leading thigh catches the skirt before it crosses the front panel.
 float travel=mix(legSwing.x,legSwing.y,smoothstep(-17.,17.,p.x));
 float pressLeg=(1.-smoothstep(-112.,50.,height))*smoothstep(-51.,66.,p.z);
 float thigh=H((abs(p.x)-98.)/92.);
 p.z+=pressLeg*(13.+thigh*(29.+92.*travel));
 p.x+=pressLeg*sgnX*smoothstep(131.,192.,ax)*(6.+14.*travel);
 p.y+=pressLeg*travel*31.;
 // The side opening hikes up when a thigh passes horizontal. The
 // placket is pinned at the lowest snap; the hem collects into folds.
 float hike=mix(legSwing.z,legSwing.w,smoothstep(-92.,92.,local.x));
 float reach=hike*(1.-smoothstep(-123.,68.,height))*smoothstep(-88.,64.,local.z);
 float fold=sin(local.x*.061+.031*local.y)+.45*sin(.099*local.x-.093*height);
 p.y+=reach*(91.+7.*fold);
 p.z+=reach*(-54.+7.*fold);
 p.x+=reach*sgnX*(12.+6.*fold);
`
function coatCloth(shade,phase,pose,panel=false,miko=false){
 const m=material(shade,`
  float x=local.x,a=abs(x),y=local.y,s=sign(x);
  float angle=(st.x-.5)*6.283185;
  float front=smoothstep(32.,102.,local.z);
  float shoulder=y-517.+.327*(a-155.)+.00072*(a-139.)*(a-139.);
  float cap=H(shoulder/1.71)*smoothstep(80.,159.,a);
  float bias=H((shoulder+2.8)/1.86)*smoothstep(83.,165.,a);
  float upArm=mix(lift.x,lift.y,step(0.,x));
  float forwardArm=mix(lift.z,lift.w,step(0.,x));
  float tension=upArm*.78+abs(forwardArm)*.6;
  float dy=y-336.-.714*(a-114.)-32.*upArm+22.*forwardArm*s;
  float pit=H((y-437.)/93.)*smoothstep(142.,211.,a);
  float under=y-309.-.794*(a-102.)+.0014*(a-133.)*(a-133.)-8.*s-22.*sin(${(phase*2).toFixed(4)}+.013*a+s);
  float valley=y-139.+.31*(a-98.)*s-18.*sin(2.*angle+${phase.toFixed(4)});
  float gate=smoothstep(35.,154.,a);
  float shadow=(.56*H(under/8.)+.78*H((under+4.)/3.9)+.56*H((under+28.-.26*(a-102.))/6.))*gate;
  shadow+=tension*gate*(H(dy/9.)+.34*H((dy+9.)/4.));
  shadow+=(.42*H(valley/9.)+.54*H((valley-5.)/4.)+.37*H((valley+34.-s*.39*a)/7.))*gate;
  float shineFold=H((under-16.)/11.)+.7*H((valley-12.)/13.)+tension*H((dy-11.)/7.);
  float lap=7.+.017*(y-180.)+.000811*pow(max(0.,y-274.),2.)+2.75*sin(y*.014);
  float pin=H((x-lap-18.)/21.)*H((mod(y-19.,102.)-51.)/17.)*smoothstep(33.,73.,y)*(1.-smoothstep(481.,499.,y));
  float relX=x-lap-18.;
  float dyPin=mod(y-19.,102.)-51.;
  float yank=dyPin-.26*relX-.0014*relX*relX;
  float tug=H(relX/65.)*smoothstep(9.,28.,abs(relX))*smoothstep(35.,72.,y)*(1.-smoothstep(485.,493.,y));
  shadow+=front*.41*tug*H(yank/5.);
  shineFold+=.56*tug*H((yank-6.)/6.);
  float piping=H((abs(angle)-1.094-.046*sin(y*.019))/.017)*(1.-smoothstep(341.,399.,y));
  float hem=H((y+94.)/3.4);
  float underCollar=smoothstep(461.,563.,y)*(1.-smoothstep(68.,154.,a));
  float collarFall=H((y-494.+.0018*a*a)/31.)*(1.-smoothstep(49.,154.,a));
  vec3 clothBase=base*mix(direct,mix(fill*vec3(.47,.45,.63),key,soft),.23);
  col=clothBase*(1.-.38*min(1.24,shadow)-.34*pit-.25*piping-.29*hem);
  float capLight=H((shoulder+14.)/15.);
  col+=key*(.072*gate*smoothstep(.21,.63,shineFold)+.023*capLight)*soft;
  float ruck=H((y-239.)/157.)*gate;
  float creases=H((dy-11.)/12.)+H((valley+17.)/11.)+.51*H((valley-23.)/13.);
  col+=setLight.x*vec3(.041,.043,.062)*(.58*capLight+.23*gate+.51*ruck*creases+.79*front*tension*gate*H((dy-12.)/13.));
  col*=1.-setLight.x*.087*ruck*H((dy+7.)/9.);
  col+=rim*(.017*gate*smoothstep(.26,.56,shineFold)+.018*tug*H((yank-6.)/5.));
  col*=1.-.54*underCollar-.21*collarFall;
  ${phase===.75?`
  float fallS=y-467.+.001444*a*a+8.6*sin(.021*x+.26);
  col*=1.-.31*H(fallS/26.)*front;
  col+=vec3(.044,.0035,.009)*front*H((fallS+13.)/63.)*H(a/157.);
  `:''}
  col*=1.-front*(.29*cap+${miko?'0.':'.47*pin+.48*H((x-lap+2.)/4.5)'});
  col+=key*.078*bias*soft+rim*.011;
  ${panel?`
   float ridge=smoothstep(.057,.15,st.x);
   float seam=H((st.x-.239)/.021)+H((st.x-.871)/.023);
   col=clothBase*(.64+.32*ridge-.28*seam-.46*pin);
   col+=key*.054*H((st.x-.17)/.028)*soft;
  `:''}
  ${phase===.75?pocketShade:''}
 `+twill,{pose})
 return place(m,tailorHead,raise+(phase===.75?pocketDeflection:''))
}
function hood(jacket,pose,fasten){
 const outer=material('#b61c31',`
  float a=(st.x-.5)*6.283185,h=st.y;
  float fold=H((h-.382)/.081)+.48*H((h-.654)/.061);
  float pull=H((h-.19-.056*sin(a*2.))/.029)*smoothstep(.19,.79,abs(sin(a)));
  float lip=H((h-.793)/.017),gutter=H((h-.731)/.019);
  float underside=1.-smoothstep(.03,.21,h);
  vec3 cotton=base*mix(fill*vec3(.56,.365,.53),key,.59*stepLight+.41*soft);
  col=cotton*(1.-.29*fold-.35*pull-.41*underside-.42*gutter);
  col*=1.-.57*smoothstep(.801,.881,h);
  col+=key*(.098*lip+.055*H((h-.452)/.059))*soft+shineEdge*.18;
  float splitH=a-.219+.14*(h-.447)-.046*sin(7.*h);
  float seam=H(splitH/.022);
  float seam2=H((splitH-.032)/.011)*smoothstep(.14,.81,cos(205.*h+1.8*a));
  float ridgeH=H((splitH+.053)/.037);
  col=col*(1.-.441*seam-.085*ridgeH)+key*(.087*ridgeH+.144*seam2)*soft;
  float wetC=smoothstep(65.7,66.29,clock)*(1.-smoothstep(71.68,72.1,clock))+.86*smoothstep(26.901,27.18,clock)*(1.-smoothstep(29.94,30.,clock));
  float torn=smoothstep(38.89,39.01,clock)*(1.-smoothstep(47.92,48.,clock));
  wetC+=.956*torn;
  float wash=H((h-.529-.096*sin(3.1*a-.324)-.069*cos(2.*a))/.048);
  float tensionH=H((h-.588+.189*sin(a*1.33)-.218*a)/.072)*H((a-.231)/.654);
  col*=1.-torn*(.097*tensionH+.121*wash+.062*H((h-.767)/.021));
  col+=torn*key*.076*H((h-.584-.096*sin(3.1*a-.324)-.069*cos(2.*a))/.022)*soft;
  float twistC=a*159.+h*33.;
  float twill=.041*cos(twistC*4.1)*cos(h*590.)*(1.-smoothstep(.19,.7,fwidth(twistC)));
  float weft=noise(vec2(a*219.,h*16.));
  float seamC=H((h-.766)/.007)*smoothstep(-.003,.42,cos(a*132.));
  col*=1.-wetC*(.097+.185*fold+.116*gutter+.175*(weft-.38))+twill;
  col+=vec3(.36,.33,.418)*(.242*seamC+.147*wetC*lip*weft)*key;
  // Tension around both studs stretches the soft diagonal rib.
  for(int k=0;k<2;k++){
    vec2 delta=vec2(152.*a-10.854*(4.-float(k)),(h-(7.+4.*float(k))/23.)*198.);
    float d=length(delta);
    col*=1.-.384*H(d/13.)-.191*H((d-11.3)/3.14);
    col+=vec3(.064,.028,.019)*H((d-14.51)/2.87)*smoothstep(-3.,9.,delta.y);
  }
  float ridge=3.2*a-9.8*h+1.11*sin(a*4.-h*6.);
  float ribs=H((h-.579-.08*cos(a*3.1))/.157);
  col*=1.-.077*ribs*H(sin(ridge)*5.1)+.035*(noise(vec2(a*53.+h*51.,h*269.))-.5);
 `,{pose})
 const pattern=[[0,97,115],[.049,123,139],[.112,143,153],[.195,151,159],[.27,153,157],
  [.31,150,151],[.362,147,148],[.404,151,155],[.457,157,163],[.538,159,166],
  [.607,153,151],[.656,147,148],[.716,141,147],[.762,137,143],[.83,132,138],
  [.904,122,132],[.946,115,128],[.978,114,126],[1,110,123],[.957,104,116],
  [.916,105,115],[.801,107,112],[.657,99,109],[.339,88,93]]
 const q=new Quilt()
 q.patch(88,pattern.length-1,(u,v,i,j)=>{
   const a=tau*(u-.5),[t,w,d]=pattern[j],x=sin(a),z=cos(a)
   const front=ease(-.33,.97,z),side=abs(x)
   const low=506+27*side-9*front+7*sin(a*2+.24)+8*x
   const high=633-22*front-5*x+5.5*cos(a*3+.62)+6*sin(a*4.13)*front
   const shear=sin(a*2+.61+2*t)*sin(PI*t)
   const y=mix(low,high,t)+shear*8.6+4.1*x*cos(PI*2*t)
   const inset=bell((a-.245-.103*(t-.46))/.204)*bell((t-.55)/.34)
   const ripple=bell((t-.57-.258*sin(1.831*a-.933))/.081)*bell((a+.078)/.96)
   const rise=6*sin(a*4-3*t)*sin(PI*t)+5.6*shear-6.7*inset-5.71*ripple
   return [vec((w+rise)*x+6*t,y,(d+rise)*z-5+11*front-5*side)]
 })
 return welt(q,outer,jacket,pose,fasten)
}
function collar(jacket,id,fasten){
 const h=id==='gojo'?668:id==='megumi'?639:630
 const mat=material(id==='megumi'?'#182139':'#202344',`
  float a=(st.x-.5)*6.283185;
  float t=st.y;
  float line=sin(a-.56+.17*t);
  float flap=H(line/.026)*(1.-smoothstep(.692,.78,t));
  float welt=H((t-.69)/.029);
  float gap=H((t-.603)/.013);
  float fan=t-.24-.14*abs(sin(a))+.071*sin(a*3.);
  float crease=smoothstep(.23,.69,abs(sin(a)))*H(fan/.029);
  col=base*direct*(1.-.34*flap-.31*gap-.31*crease);
  col*=1.-.58*smoothstep(.708,.819,t)-.21*(1.-smoothstep(.035,.26,t));
  col+=key*(.077*welt+.041*H((fan-.052)/.062))*soft;
  col+=key*.035*H((line+.031)/.028)*soft;
  col*=1.-.23*H((line-.041)/.042);
  // The crest of a turn-under runs proud of the padded edge by 1.4 mm.
  // Put the intermittent stitching below the fold, not on the inner wall.
  float nap=H((t-.624)/.026);
  float cuts=.33+.67*smoothstep(.13,.82,sin(83.*a+.21));
  float pin=H((t-.558)/.009)*cuts;
  float crossing=H((line-.058)/.023)*(1.-smoothstep(.441,.601,t));
  float cobalt=H((clock-38.137)/.491)*smoothstep(-.86,-.41,n.x)*soft;
  col+=key*(.054*nap+.057*pin+.041*crossing);
  col+=vec3(.045,.084,.139)*cobalt*(.476+.79*nap);
  col+=vec3(.064,.036,.091)*powc(1.-facing,2.9)*H((t-.58)/.324);
  col*=1.-.127*H((fan+.054)/.052)*(1.-soft);
 `+twill)
 const rows=[[496,96,123],[512,104,126],[532,111,127],[555,115,126],[576,112,125],
  [595,109,122],[h-27,111,122],[h-17,113,123],[h-9,117,124],[h-5,119,125],
  [h-1,120,126],[h,119,125],[h-1,115,121],[h-5,112,117],[h-17,108,113],
  [574,102,111],[531,76,88]]
 shell(jacket,mat,rows,72,(p,a)=>{
  const k=ease(497,h,p.y)
  const flap=bell((a-.49)/.3)
  p.y+=k*(10*sin(a*2+.48)-8*cos(a)-16*flap+6.7*sin(a*3-.1))
  p.z+=2.7*sin(3*a+p.y*.018)+8.3*flap+2.2*sin(a*4-3.1*k)
  p.x+=3.1*cos(a*3-2*k)
  return p
 })
 fasten(jacket,62,557,111,10.1)
}
export function schoolCoat(chest,model,id,fasten){
 const jacket=group(chest),miko=model.miko
 jacket.scale.x=model.f?.874:1
 const phase=id==='gojo'?1.2:id==='yuji'?.75:id==='nobara'?3:2.3
 const tint=miko?'#f7f2e9':id==='megumi'?'#192239':id==='gojo'?'#1c203c':'#202443'
 const lift=new T.Vector4(),hipFrame=new T.Matrix3()
 const legSwing=new T.Vector4()
 const socketA=vec(),socketB=vec(),coatDrag=new T.Vector4(0,0,0,0)
 const graspAmount=chest.userData.graspAmount=u(0)
 const pose={graspAmount,lift:u(lift),legSwing:u(legSwing),hipFrame:u(hipFrame),socketA:u(socketA),socketB:u(socketB),coatDrag:u(coatDrag)}
 const surface=new Quilt()
 surface.patch(92,83,(u,v)=>[coatPosition(tau*(u-.5),mix(-106,602,v),phase)])
 surface.mesh(jacket,coatCloth(tint,phase,pose,false,miko))
 const sample=(x,y)=>coatPosition(Math.asin(sat(x/widthAt(y),-.996,.996)),y,phase)
 const buttons=[]
 let cowl=null
 if(miko){
  for(const s of [-1,1]){
   const panel=new Quilt()
   panel.patch(9,32,(u,t)=>{
    const y=554-289*t,x=s*(97-124*t+(u-.5)*55),p=sample(x,y)
    p.z+=2.1+(s>0?5:1)+2*sin(u*PI)
    return [p]
   })
   panel.mesh(jacket,cloth('#a32135'))
  }
 }else{
  const placket=new Quilt()
  placket.patch(7,68,(u,v)=>{
   const y=mix(-105,526,v),p=sample(lapAt(y)+u*32,y)
   p.z+=.86+ease(0,.16,u)*3.3-ease(.84,1,u)*2.8
   return [p]
  })
  placket.mesh(jacket,coatCloth(tint,phase,pose,true))
  for(let j=0;j<5;j++){
   const y=buttonAt(j),x=lapAt(y)+18,p=sample(x,y)
   p.z+=6.2
   const button=fasten(jacket,p.x,p.y,p.z,11.9)
   button.rotation.y=x*.0034
   buttons.push([button,p,button.quaternion.clone()])
  }
  if(id==='yuji')cowl=hood(jacket,pose,fasten)
  else collar(jacket,id,fasten)
 }
 const inverted=new T.Quaternion(),towards=vec(),R=new T.Matrix4(),origin=vec()
 let hems
 function skirtDrag(sim){
  if(!sim)return
  // Take up slack from the existing lower-body cloth simulation. Cache
  // the two hem rows once; scarf tails, ties and jewellery stay independent.
  hems??=sim.pieces.filter(piece=>(piece.shape?.parent===chest||piece.shape?.parent===chest.parent)&&
   piece.nodes[0].local.y>0&&piece.nodes[0].local.y<150)
   .map(piece=>piece.nodes.filter(n=>n.h===1))
  R.copy((id==='yuji'?chest.parent:chest).matrixWorld).invert()
  for(const row of hems){
   if(!row.length)continue
   const i=row[0].local.x>0?2:0
   origin.setScalar(0)
   for(const n of row)origin.add(towards.copy(n.pos).applyMatrix4(R).sub(n.local))
   origin.divideScalar(row.length)
   coatDrag.setComponent(i,16*Math.tanh(origin.x/35))
   coatDrag.setComponent(i+1,13*Math.tanh(origin.z/33))
  }
 }
 return {fit(guides,clothSim){
  inverted.copy(chest.quaternion).invert()
  hipFrame.setFromMatrix4(R.makeRotationFromQuaternion(inverted))
  skirtDrag(clothSim)
  for(let i=0;i<2;i++){
   const socket=i?socketB:socketA
   socket.copy(guides[i].arm.position)
   socket.x=(socket.x-(i?1:-1)*(model.f?179:205))/jacket.scale.x
   socket.y-=486
   socket.clampLength(0,49)
   towards.set(0,1,0).applyQuaternion(guides[i].arm.quaternion)
   lift.setComponent(i,ease(-.76,.74,towards.y))
   lift.setComponent(i+2,towards.z)
   towards.set(0,1,0).applyQuaternion(guides[i].leg.quaternion)
   legSwing.setComponent(i,max(0,towards.z))
   legSwing.setComponent(i+2,id==='yuji'?ease(-.14,.38,towards.y):0)
  }
  cowl?.()
  for(const [button,p,q] of buttons){
   const f=.86*ease(193,-58,p.y)
   const pos=button.position.copy(p)
   // The front snaps are all inside the armhole and above the free back
   // skirt. Mirror the placket pressure and hip warp at their actual seats.
   const pocket=ease(57,204,p.x)*bell((p.y-397)/129)
   const force=(lift.y*.78+abs(lift.w)*.6)*pocket
   const line=p.y-336-.714*(p.x-114)-32*lift.y+22*lift.w
   pos.x+=force*(3*bell((line-14)/14)-5*bell(line/11))
   pos.y+=pocket*(21*lift.y-8*abs(lift.w))
   pos.z+=pocket*12*lift.w+force*(5.9*bell((line-14)/14)-8*bell(line/11))
   pos.lerp(origin.copy(pos).applyQuaternion(inverted),f)
   button.quaternion.identity().slerp(inverted,f).multiply(q)
  }
 }}
}
// Flat heel and forefoot, an arch at the waist of the sole, and a rolled
// toe. Keep the fight/foot-roll reference points at -74 and (-31,+185).
export function footwear(root,id,side){
 const foot=group(root),red=id==='yuji',loafer=id==='nanami'
 const sole=material('#111020',`
  float edgeBand=H((st.y-.615)/.036);
  float tread=H((st.y-.32)/.031)+.51*H((st.y-.44)/.03);
  float lug=H(sin(local.z*.16)/.41)*smoothstep(.4,.6,abs(local.x)/63.)*(1.-smoothstep(.3,.4,st.y));
  col=base*direct*(1.-.32*tread-.3*lug)+key*.035*edgeBand*soft+shineEdge*.14;
  ${red?treadLight:''}
 `)
 const hide=material(red?'#b52a34':loafer?'#412b2d':'#2e2634',`
  float tip=H((local.z-121.+.004*local.x*local.x)/2.4);
  float collar=smoothstep(.852,.94,st.y);
  float inset=smoothstep(.2,.9,abs(local.x)/60.)*H((local.y-37.+.24*local.z)/1.71);
  float polish=powc(spec,28.);
  float flank=smoothstep(.24,.87,abs(sin((st.x-.5)*6.283185)));
  float flap=H((st.y-.45-.26*sin((st.x+.1)*6.28))/.017)*flank;
  float piping=H((st.y-.794)/.011)*flank;
  float stitch=H((st.y-.082)/.014)*smoothstep(-.25,.16,sin(st.x*471.24));
  float laceHem=H((abs(st.x-.5)-.087)/.009)*smoothstep(.31,.44,st.y)*(1.-smoothstep(.62,.69,st.y));
  float eyelet=H((abs(st.x-.5)-.079)/.008)*H(sin(st.y*47.124)/.267)*laceHem;
  col=base*direct*(1.-.41*tip-.29*inset-.54*collar-.22*flap-.25*laceHem)+shineEdge*.26+key*.137*polish;
  col+=key*(.084*stitch+.102*piping+.73*eyelet)*soft;
  if(clock>=59.25&&clock<66.){
    float sandy=smoothstep(118.,185.,local.z)*(.46+.54*max(0.,-n.x));
    col+=vec3(.122,.074,.035)*sandy+.037*key*stitch;
  }
 `)
 const toe=(angle,w,front,back,y)=>{
  const z=mix(back,front,.5+.5*signPow(cos(angle),.74))
  const key=ease(61,156,z),narrow=bell((z-19)/46)
  const x=signPow(sin(angle),.78)*w*(1-.119*narrow-.074*ease(18,-63,z))-.056*side*max(z-47,0)
  return vec(x,y,z)
 }
 const outsole=[[-74,1,53,51],[-74,59,178,-77],[-72,63,182,-81],[-67,64,184,-82],
  [-59,64,185,-83],[-53,64,185,-83],[-49,64.4,184,-83],[-47,63,184,-82],
  [-44,64,185,-82],[-42,62,184,-81],[-42,58,176,-78],[-45,55,173,-74]]
 const rubber=new Quilt()
 rubber.patch(52,outsole.length-1,(u,v,i,j)=>{
   const [y,w,front,back]=outsole[j]
   const p=toe(tau*(u-.5),w,front,back,y)
   p.y+=12*ease(114,185,p.z)+7*bell((p.z-13)/32)*ease(-48,-73,y)
   return [p]
 })
 rubber.mesh(foot,sole)
 const upper=[[-47,61,183,-80],[-38,61,185,-80],[-31,61,185,-80],
  [-21,61,177,-80],[-13,60,155,-79],[-3,58,124,-77],[7,57,103,-76],
  [20,56,85,-74],[35,55,74,-71],[50,54,65,-67],[69,53,58,-64],[84,53,55,-61],
  [89,54,56,-62],[93,54,56,-62],[94,49,53,-56],[83,45,49,-51]]
 const top=new Quilt()
 const leather=(a,j)=>{
  const [y,w,front,back]=upper[j],p=toe(a,w,front,back,y)
  p.y+=ease(-37,39,y)*(3.4*cos(a*2)+2.7*sin(a*3))
  if(y>59)p.y+=5*cos(a)
  if(loafer)p.y=mix(p.y,p.y*.63,ease(4,41,y))
  return p
 }
 top.patch(52,upper.length-1,(u,v,i,j)=>[leather(tau*(u-.5),j)])
 top.mesh(foot,hide)
 const lace=cloth(red?'#5b1725':loafer?'#2a141e':'#574858')
 for(let j=5;j<9;j++)for(const s of [-1,1]){
  const knots=[]
  for(let k=0;k<=6;k++){
   const u=k/6,a=s*.49*(2*u-1)
   const p=leather(a,j).lerp(leather(a,j+1),u)
   p.y+=1.4+(s+1)*.8;p.z+=2.7+(s+1)*1.75
   knots.push(p)
  }
  wire(foot,lace,2.41,knots,false,9)
 }
 return foot
}
