// Satoru · millimetres in the head frame. The two cuts have separate
// bind poses, but share the moving guide solver and a single hair mesh.
import {PI,abs,cos,sin,exp,ease,pulse,sat} from '../math.js'
import {material} from '../surface.js'

export const palette={
 skin:'#ffe5dd',hair:'#eceffc',tint:'#929ac9',shine:'#edffff',
 eye:'#16469e',iris:'#81efff',brow:'#f3f3ff',jaw:.966,tip:.93,lid:1,bang:1
}
export const anatomy=[-.7,3.8,2.2,2.2,1.25,1.75]

// Sharpen the bridge and break the light at the outer orbital ridge.
// Ease the notch below the lip without disturbing the kiss at (54,-43).
export function sculpt(x,y){
 const a=abs(x)
 const pad=(u,v,w,h)=>exp(-(((a-u)/w)**2+((y-v)/h)**2))
 if(y<-56&&a<24)return ease(-56,-67,y)*ease(24,16,a)*
   (2.25*pad(0,-75,15,7)-1.42*pad(0,-90,17,12))
 if(y<=-34||y>=54)return 0
 return ease(-34,-20,y)*ease(54,34,y)*(
    .86*pad(1,-19,3.5,19)-.71*pad(7,-19,4.2,16)
   +1.12*pad(48,-17,15,10)-.82*pad(57,7,9,13)
   -.69*pad(33,14,22,6)+.74*pad(23,21,18,6))
}

// A flatter inner sweep, cut high at the outside corner. The two rails
// collapse onto the same shallow bow; all deltas vanish at both canthi.
export function lid({u,top,low,fold,mask}){
 const arc=4*u*(1-u),rake=arc*(u-.51)
 return {u,mask,top:top-1.18*arc+3.76*rake,low:low+.16*arc+1.36*rake,
   fold:fold+3.43*arc+1.47*rake}
}

const X=[1,0,0],Y=[0,1,0],sides=[-1,1]
const flip=(side,path)=>path.map(([x,y,z])=>[side*x,y,z])

// Short shingled underlayer. Tangential edges follow the skull, so that
// the nape doesn't become a curtain of vertical needles when he turns.
function nape(lock,lifted){
 for(const s of sides){
  for(let i=0;i<8;i++){
   const t=(i+.5)/8,a=1.43+(PI-1.43)*t
   const point=(angle,r,y)=>[s*sin(angle)*r,y,-10+cos(angle)*(r+27)]
   const lean=.12*sin(3.4*i+s)+.08*(1-t)
   const bottom=(lifted?6:-13)-54*t+5*sin(4.6*i+1.7*s)
   lock([point(a-.16,49,74),point(a-.085,78,40),
         point(a,82,14-21*t),point(a+.5*lean,81-4*t,bottom*.63),
         point(a+lean,79-7*t+(lifted?0:6),bottom)],14.5+1.6*cos(i),{
     axis:[cos(a),0,-s*sin(a)],depth:.42,tail:lifted?.62:.66,layer:lifted?-1:0
   })
  }
 }
}

// The shorter row turns over the occiput; the larger one breaks the
// profile above it. A third row bridges the raised crest in side view.
function rear(lock,lifted){
 for(const s of sides)for(let i=0;i<6;i++){
  const f=(i+.42)/6,a=1.57+1.57*f,stagger=sin(i*3.8+s*1.63)
  const at=(r,y,back=0)=>[s*r*sin(a+back),y,-10+(r+23)*cos(a+back)]
  const axis=[cos(a),0,-s*sin(a)]
  if(lifted){
   lock([at(64,18,-.11),at(82,33,-.09),at(94,46,.02),
     at(109,59+9*stagger,.09),at(118+8*stagger,74+14*stagger,.16)],17,
     {axis:[.67*cos(a),.82,-.67*s*sin(a)],depth:.68,tail:.43})
   lock([at(48,64,-.14),at(67,89,-.08),at(75,104),
     at(87,119+stagger*5,.06),at(99+stagger*7,137+12*stagger-17*f,.14)],21,
     {axis,depth:.72,tail:.4})
   lock([at(65,34),at(79,53,.03),at(86,72,.09),
     at(98,84-6*stagger,.18),at(113,104-11*stagger,.27)],18,
     {axis:[cos(a),.6,-s*sin(a)],depth:.64,tail:.48})
  }else{
   lock([at(49,77,-.13),at(73,64,-.08),at(89,44-8*f),
     at(99,31-16*f+6*stagger,.06),at(108+7*stagger,33-22*f+10*stagger,.14)],
     18,{axis,depth:.61,tail:.45})
   lock([at(14,106,-.14),at(46,108,-.09),at(73,88),
     at(95,74+9*stagger,.03),at(113+6*stagger,82+14*stagger-14*f,.1)],
     20,{axis,depth:.61,tail:.43})
  }
 }
}

function loose(lock){
 const fringe=(path,w,tail=.46,depth=.4)=>lock(path,w,{axis:X,depth,tail})
 for(const s of sides){
  const temple=(path,w,tail=.44)=>lock(flip(s,path),w,{axis:[.53,0,-s],depth:.44,tail})
  // The sideburn on the cheek he offers is shorter. Both return behind
  // the glasses' rims, leaving the ear and contact patch open.
  temple([[21,100,21],[54,89,34],[72,54,41],[74,14,38],[68,-26+6*s,35]],19,.6)
  temple([[43,86,16],[69,61,29],[80,25,27],[80,8,24],[74,-11+4*s,26]],12)
  temple([[57,70,43],[70,42,48],[76,11,40],[78,-11+5*s,32]],9)

  // Broad, convex shoulders with concave ends. Stagger the flares at
  // different depths so the side view reads as turns, not a flat star.
  const sweep=(p,w,d=.54)=>lock(flip(s,p),w,{axis:[0,.69,-.72],depth:d,tail:.46})
  sweep([[38,81,9],[66,69,15],[86,38,13],[98,21+7*s,7],[108,18+5*s,-2]],16)
  sweep([[21,104,26],[56,88,33],[81,61,30],[101,47-6*s,24],[118,50-6*s,16]],20)
  sweep([[29,105,3],[61,91,8],[86,80,1],[110,76+8*s,-10],[124,84+9*s,-17]],19)
  sweep([[13,112,12],[44,111,16],[75,98,8],[95,94-3*s,2],[113,101-5*s,-5]],17)
  sweep([[26,108,20],[56,95,35],[82,75,37],[103,68+7*s,28]],7,.43)
 }
 // Unequal crown feathers follow a part just off the centre line.
 for(const [tip,h,z,width] of [
    [-99,119,-19,17],[-72,144,8,17],[-38,148,-22,16],[-31,141,31,10],
    [34,156,-11,18],[64,144,-32,20],[86,135,7,18],[102,121,-37,16]
 ]){
  const bend=tip*.48
  lock([[6,99,8],[6+bend*.33,118,z*.61+6],[bend,124+(h-121)*.29,z],
    [tip*.77,119+(h-121)*.56,z-5],[tip,h,z-11]],width,
    {axis:[0,.46,1],depth:.59,tail:.39})
 }
 lock([[-12,96,18],[-11,115,22],[-4,132,16],[7,143,14],[12,157,7]],11,
   {axis:[.81,0,.57],depth:.52,tail:.41})
 lock([[-1,102,11],[-9,122,13],[-22,136,7],[-27,151,1]],7,
   {axis:X,depth:.58,tail:.38})
 // Fan from the offset part: leave two windows at the irises. The
 // heavy centre fold runs into the nose line; its counterstroke is finer.
 fringe([[8,108,14],[-31,105,40],[-55,73,54],[-63,37,53],[-69,13,47]],16)
 fringe([[7,111,17],[-19,101,53],[-38,69,71],[-46,38,71],[-54,15,60]],19)
 fringe([[7,111,18],[-10,102,57],[-25,73,76],[-31,43,81],[-26,13,78]],15)
 fringe([[13,109,19],[3,99,62],[-7,72,83],[-14,41,85],[-20,4,79]],16,.4)
 fringe([[17,107,24],[16,101,61],[12,78,78],[4,42,86],[-6,9,85],[-7,-9,80]],21,.46)
 fringe([[17,109,23],[29,99,56],[30,68,77],[27,40,82],[23,17,80]],15)
 fringe([[15,107,30],[35,96,54],[45,67,69],[49,34,68],[54,6.6,61]],18,.52)
 fringe([[26,104,24],[49,87,47],[62,53,56],[64,24,53],[61,-5,49]],14)
 // Flipped-back, lighter splits catching the sky on the near plane.
 fringe([[13,109,24],[-9,105,55],[-33,86,70],[-49,68,73],[-61,57,68]],10)
 fringe([[17,112,23],[9,104,59],[-9,76,86],[-27,56,88],[-40,49,80]],9)
 fringe([[15,112,24],[30,103,56],[42,83,73],[54,59,72],[66,49,60]],12)
 fringe([[-18,93,51],[-38,66,78],[-39,35,76],[-44,10,70]],4)
 fringe([[5,91,71],[-6,67,86],[-11,32,86],[-10,0,83]],4)
 fringe([[23,99,57],[22,73,84],[15,42,89],[6,16,87],[4,2,81]],5)
 fringe([[33,93,53],[38,68,79],[38,41,78],[44,19,71]],4)
 fringe([[-23,90,68],[-32,79,78],[-40,54,83],[-41,28,81],[-38,14,74]],.74,.27,.43)
 fringe([[13,103,52],[27,86,78],[34,59,81],[36,26,78],[31,11,74]],1.12,.36,.47)
 fringe([[-4,98,64],[-13,80,82],[-15,55,87],[-19,23,84],[-27,4,79]],.86,.39,.35)
 fringe([[11,113,39],[5,103,67],[-21,85,86],[-43,79,75],[-59,80,69]],1.79,.16,.42)
 // Dispersed tip wisps around the near temple and the dropped fringe.
 // Drawn from separate physical guides so they do not move as stripes.
 for(let i=0;i<4;i++){
  const u=(i-1.5)*.6667,tip=sin(5.31*i)
  fringe([[-38,80,41],[-59+u*2,53,47],[-69+u*2,31,41],[-74+u*2.3,2+6*tip,38],[-71+u*4,-24+7*tip,33+4*u]],.43+.13*tip,.29,.51)
 }
 fringe([[-11,83,66],[-22,59,82],[-27,28,84],[-23,1.8,78]],.37,.36,.39)
 fringe([[-26,87,71],[-41,59,81],[-44,31,75],[-49,3,64]],.49,.35,.38)
 fringe([[-8,88,72],[-16,62,84],[-23,31,87],[-27,8.6,82]],.46,.36,.41)
 // Fine lifted edges follow the part across the break in the crown.
 lock([[9,111,16],[-11,124,24],[-37,122,37],[-67,117,33],[-80,122,23]],7,
   {axis:[0,.68,1],depth:.42,tail:.33})
 lock([[4,110,14],[19,123,29],[37,119,38],[56,106,39],[79,103,32]],9,
   {axis:[0,.7,1],depth:.48,tail:.45})
 lock([[-32,102,16],[-55,96,27],[-83,87,24],[-108,83,18],[-123,88,9]],4,
   {axis:Y,depth:.42,tail:.39})
}

function liftedCut(lock){
 // Front wave: one rhythm of scooped blades turns across the forehead,
 // another recedes over it. Roots sit UNDER the silk, not on its face.
 for(const [x,dx,h,z,w,bow] of [
    [-65,-49,89,7,17,-6],[-55,-48,122,-8,21,-7],[-46,-20,126,38,16,-5],
    [-37,-38,155,3,21,-7],[-22,-16,143,35,22,-9],[-9,4,169,-14,22,-11],
    [7,36,161,17,21,-6],[20,44,146,-16,22,1],[36,49,141,22,20,3],
    [49,54,120,-3,20,5],[62,51,90,11,16,8]
 ]){
  const f=(x/68)**2,r=76-39*f,start=24-5*f,rise=h-start
  const path=[[x,start,r-13],[x+bow*.55,start+.24*rise,r+2],
    [x+.18*dx+bow,start+.52*rise,.87*r+.13*z+8],
    [x+.54*dx+.55*bow,start+.79*rise,.49*r+.51*z+6],[x+dx,h,z]]
  lock(path,w,{axis:[1,0,-.012*x],depth:.62,tail:.41})
 }
 // The band traps about a centimetre of the roots, but not the fine
 // oblique strands carried above it when the temple is pulled up.
 for(const [x,dx,y,bow,w] of [[-51,-19,114,-21,3.4],[-41,4,140,-31,4.6],[-30,-32,122,-9,2.5],[-9,22,138,-12,7.2],[1,-9,161,28,2.88],[17,49,129,-3,5.8],[33,31,112,13,3.65],[49,43,102,9,4.9]]){
  const z=79-.0081*x*x
  lock([[x,29,z-12],[x+bow*.21,54,z+9],[x+bow*.59+.15*dx,62+.142*y,z+16],[x+bow*.36+.64*dx,y*.87,z+4],[x+dx,y,z-9]],w,
   {axis:[1,0,-x*.011],depth:.44,tail:.263})
 }
 // Turn the top over into the back. The mid-plane fills the saddle
 // between temples and crest in profile, without another solid cap.
 for(let i=-3;i<=3;i++){
  const x=19*i,k=i*i/9,y=146-26*k+8*cos(4*i+.5)
  lock([[x*.76,74,4],[x,102-13*k,-4],[x*1.14+3,125-18*k,-22],
   [x*1.26+10,y-8,-48],[x*1.4+18,y+12,-74-8*sin(3*i)]],21,
   {axis:X,depth:.76,tail:.45})
 }
 for(const s of sides){
  const fan=(path,w,d=.59)=>lock(flip(s,path),w,{axis:Y,depth:d,tail:.42})
  lock(flip(s,[[55,19,39],[68,38,42],[80,66,38],[86,89,25],[106,113,10]]),17,
    {axis:[.54,0,-s],depth:.59,tail:.46})
  fan([[57,23,22],[77,40,22],[90,51,16],[103,52-5*s,4],[116,63-6*s,-11]],16)
  fan([[64,30,9],[79,39,-5],[93,42,-19],[106,43+3*s,-31],[123,56+6*s,-42]],13)
  fan([[56,42,28],[69,64,23],[83,76,7],[100,83,-11],[114,99+5*s,-30]],20)
  fan([[48,68,16],[59,90,12],[70,105,-5],[85,119,-28],[95,135-8*s,-45]],19)
  fan([[56,23,29],[75,38,28],[87,45,26],[111,53,18]],9,.42)
  fan([[71,36,-4],[82,54,-16],[103,68,-26],[120,83+7*s,-38]],6,.46)
 }
 lock([[-42,28,51],[-49,52,65],[-55,77,63],[-55,98,51],[-63,125,37]],6,
   {axis:X,depth:.49,tail:.39})
 lock([[7,27,66],[8,58,84],[17,87,82],[38,117,67],[59,136,33]],5,
   {axis:X,depth:.54,tail:.42})
 // Ivory overlap over the wide planes, sprung separately from them.
 for(const [x,dx,h,w] of [[-58,-42,77,9],[-41,-33,114,14],[-25,-28,135,5],
    [-18,13,115,12],[-3,40,147,10],[9,43,121,17],[35,41,103,12],[53,52,96,6]]){
  const z=76-.0081*x*x
  lock([[x,25,z-12],[x-3,51,z+4],[x+.24*dx,.69*h,z+7],
      [x+.67*dx,.91*h,z+2],[x+dx,h,z-10]],w,{axis:X,depth:.39,tail:.35})
 }
}

export function groom({lifted,lock}){
 nape(lock,lifted)
 rear(lock,lifted)
 if(lifted)liftedCut(lock)
 else loose(lock)
}

// The two practicals move in the reflected hemisphere, not across the
// image plane. Each eye sees both, biased toward its own side. The
// waterline and the cornea share the same light positions and timing.
const reversedLight=`
  float uniteG=smoothstep(49.59,50.55,clock);
  float pairG=1.-uniteG;
  float eyeG=sign(p.x);
  float riseG=smoothstep(48.,48.46,clock);
  float fluxG=(.52+.48*riseG)*(1.-smoothstep(50.76,51.,clock));
  vec3 emberG=vec3(1.,.185,.206);
  vec3 frostG=vec3(.147,.754,1.);
  vec3 violetG=vec3(.763,.374,1.);
  vec3 returnG=mix(mix(emberG,frostG,.5+.42*eyeG),violetG,uniteG);
`

// Recompose from the shared sclera and iris fibres, before the film's
// exposure and bloom. Z is refracted iris space, D.xy the lid aperture.
// The clear surface follows the gaze less than the iris does.
import {lacunae,wheelCoat} from '../sixReturn.js'
export const eyeGLSL=`
 float energy=C(fire);
 float openEye=1.-C(shut);
 // Along an iso-u line the ratio dy/dv is the actual open height in
 // mm. Screen foreshortening cancels; both lids share the same fold.
 vec2 alongV=vec2(-dFdy(D.x),dFdx(D.x));
 float dy=dot(alongV,vec2(dFdx(p.y),dFdy(p.y)));
 float dv=dot(alongV,vec2(dFdx(D.y),dFdy(D.y)));
 float heightAtX=min(22.,abs(dy)/max(1.e-10,abs(dv)))*openEye;
 float above=(1.-D.y)*heightAtX;
 float below=D.y*heightAtX;
 float wing=(2.*D.x-1.)*D.z;
 float footprint=length(fwidth(Z));
 float nearEye=1.-smoothstep(.037,.145,footprint);

 // Light under the upper lid is interrupted by the lashes. Losing
 // clearance during a blink darkens even the centre of the pupil.
 float projection=2.4+2.1*headLight.y+.95*headLight.x*wing+1.31*corner;
 float comb=sin(54.*D.x+1.6*D.z+.49*above)+.53*sin(94.*D.x+.73*above);
 float fall=above-projection-.47*nearEye*comb;
 float hood=1.-smoothstep(-2.9,2.3,fall);
 float lashAO=1.-smoothstep(.04,2.25,above);
 float lowerAO=1.-smoothstep(.0,1.42,below);
 float overlap=C(hood*.68+lashAO*.34+lowerAO*.16);
 vec3 white=sclera*mix(.83*key+.17*fill,vec3(.54,.53,.74)*fill,overlap);
 white*=1.-.12*lashAO;
 white+=vec3(.012,.062,.095)*energy*H((rad-1.03)/.37)*(1.-overlap);

 // Deep blue vault over a bright, scalloped glacial shelf. Keep the
 // individual fractures in the stroma, rather than on the reflection.
 float scalloped=Z.y+.14*Z.x*Z.x+.037*sin(11.*Z.x+2.*D.z);
 float lake=1.-smoothstep(-.55,.42,scalloped);
 vec3 ice=mix(base*.83,vec3(.047,.52,.913),lake);
 ice=mix(ice,accent,.73*smoothstep(.15,.89,lake)*smoothstep(.21,.78,zone));
 float edgeLight=H((zone-.63)/.34)*bottom;
 float brightBed=H((rad-.55-.049*sin(6.*wave+.62*D.z))/.29);
 float spokes=.57*fibres*focus+(.49*filaments+.107*spoke)*fine;
 float cleft=H((scallop-.085)/.046)*focus;
 ice*=.95+spokes*volume-.21*cleft;
 ice+=vec3(.046,.149,.199)*brightBed*(.43+.57*energy);
 ice+=vec3(.11,.098,.075)*edgeLight;
 ice+=vec3(.41,.48,.55)*H(scallop/.055)*focus*volume;

 // Six irregular, broken planes of light with a darker opposite facet.
 // Ray derivatives prefilter the fissures as the lens pulls back.
 float lobes=6.*wave+.35*sin(3.*wave)+.27*D.z-.71*zone;
 float faces=powc(.5+.5*cos(lobes),6.);
 float truss=powc(.5+.5*cos(lobes-.37),22.);
 float broken=C(.46+1.21*fibres+.39*filaments);
 ice+=volume*focus*broken*((.11+.33*energy)*faces*vec3(.55,1.,1.)-.27*truss);
 float chips=noise(17.*Z+3.*direction+D.z*9.);
 float sleet=smoothstep(.701,.871,chips)*nearEye;
 ice=mix(ice,vec3(.86,.986,1.),.77*sleet*volume);
 ice=mix(ice,vec3(.037,.08,.226),.94*smoothstep(.78,.987,rad));
 ice+=vec3(.035,.181,.232)*H((rad-.887)/.052)*bottom;

 // At the pupil the returned light forms a broken collar; a thin
 // sapphire ring surrounds a near-black, view-independent centre.
 float aperture=pit+.032+.016*joy;
 if(clock>=48.&&clock<51.){
   // Delayed constriction as the two inner reflections approach.
   aperture+=.049-.066*smoothstep(49.912,50.705,clock);
 }
 // Partial recovery following the violet flare, then a small reflex
 // as the wheel comes into focus. The reflex lags the exposure peak.
 if(clock>=51.&&clock<52.165){
   aperture+=-.039+.062*smoothstep(51.203,51.816,clock)-.032*smoothstep(51.763,52.156,clock);
 }
 if(clock>=54.&&clock<55.917){
   float flashEye=H((clock-55.356-.031*D.z)/.237);
   aperture-=.073*flashEye+.034*smoothstep(55.576,55.916,clock);
 }
 float rimD=rad-aperture;
 float corona=H((rimD-.079-.024*sin(12.*wave))/.043);
 float halo=H((rimD-.063)/.116);
 ice+=vec3(.244,.389,.47)*halo*(.7+.30*energy);
 ice=mix(ice,vec3(.84,1.,1.),C(corona*(.46+.82*broken)*focus));
 ice=mix(ice,vec3(.044,.204,.391),.92*nib(rimD-.013,.024));
 vec3 inky=mix(vec3(.019,.03,.108),vec3(.046,.263,.49),C(-Z.y*3.2+.07));
 inky+=vec3(.018,.06,.114)*H((rimD+.052)/.042)*energy;
 ice=mix(ice,inky,edgeAA(rimD));
 ice*=mix(vec3(.91)+.09*key,vec3(.42,.49,.73)*mix(fill,vec3(1.),.52),
    overlap*(1.-.22*energy));
 ice*=1.-.269*lashAO;
 ice*=1.-.135*hood*(1.-.48*energy)*smoothstep(-.31,.463,Z.y);
 ice*=vec3(.914,.917,.997)*(.87+.126*lake);
 col=mix(white,ice,edgeAA(rad-1.));
 ${lacunae}

 // Slight outward tilt per cornea. The light source and its
 // secondary reflection traverse different radii on the clear coat.
 vec2 coat=Z+.62*gaze/iris+vec2(.089*D.z,0.);
 vec2 source=.54*headLight.xy+.5*headView.xy+vec2(-.11,.099);
 vec2 panel=coat-source;
 panel.y+=.24*panel.x*(panel.x+source.x);
 panel.x-=.32*panel.y;
 float clearArea=smoothstep(.018,2.36,above)*smoothstep(.0,1.33,below);
 float clarity=clearArea*(1.-.33*hood)*(1.-.62*corner);
 float box=edgeAA(length(panel*vec2(6.7,8.1))-1.);
 float gap=nib(panel.x+.04+.16*panel.y,.009);
 box*=1.-.74*gap*nearEye;
 float glint=edgeAA(length(panel-vec2(.199,.052))-.058);
 glint+=edgeAA(length(panel-vec2(.246,-.043))-.027)*nearEye;
 vec2 fleck=coat+.94*source-vec2(.082,-.071);
 float reflected=edgeAA(length(fleck*vec2(1.,1.61))-.092)
   +.83*edgeAA(length(fleck+vec2(.129,.016))-.039);
 if(glassTake>.5){glint*=.79;reflected*=.61;box*=.961;}
 float skylight=coat.y-.3+.28*coat.x*coat.x-.25*headView.y;
 float ribbon=H(skylight/.134)*H((coat.x+.17*headView.x)/.84);
 float sheenLine=nib(skylight+.124,.014)*H((coat.x+.18)/.46);
 col+=vec3(.19,.245,.313)*clarity*(ribbon*(.48+.54*hood)+sheenLine*.74);
 col+=vec3(.23,.28,.34)*clarity*H(length(panel)/.26);
 col=mix(col,vec3(.986,1.,1.),C(clarity*(1.17*box+glint+.84*reflected)));

 // The blue plane is behind a clear sphere. Sky broken by the
 // canopy runs over the pupil and limbus; it is not iris emission.
 vec2 reflectUV=Z+.32*gaze/iris;
 float archSky=reflectUV.y+.29*reflectUV.x*reflectUV.x;
 float blueArc=H((archSky-.08)/.111)*H((reflectUV.x+.294)/.69);
 float cloudlets=smoothstep(.27,.84,noise(7.*reflectUV+vec2(5.,24.)));
 float catchlight=edgeAA(length((reflectUV-vec2(-.29,.083))*vec2(9.1,12.7))-1.);
 float skyReflect=clarity*edgeAA(rad-.983);
 col=mix(col,vec3(.676,.865,1.),skyReflect*blueArc*(.22+.28*cloudlets));
 col=mix(col,vec3(1.,.994,.988),catchlight*skyReflect*(.94-.378*glassTake));
 // The low, open strip of the afternoon sky remains visible below
 // the shaded iris. Reflect it only in the sunny courtyard.
 vec2 gateUV=reflectUV-vec2(-.286,-.13);
 float gardenWindow=edgeAA(length(gateUV*vec2(5.51,8.61))-1.);
 gardenWindow*=1.-.52*nib(gateUV.x+.06+.36*gateUV.y,.014);
 float lowPoint=edgeAA(length(gateUV-vec2(.256,.08))-.066);
 float reflectionDoor=clamp(gardenWindow+.82*lowPoint,0.,1.);
 float courtyard=smoothstep(.08,.36,setLight.x);
 col=mix(col,vec3(.96,.992,1.),courtyard*clearArea*reflectionDoor*edgeAA(rad-1.));
 // A narrower, wet highlight follows the waterline, not the pupil.
 float lowerLight=H((D.x-.41-.13*headView.x)/.18)+.56*H((D.x-.68)/.077);
 col+=vec3(.4,.65,.73)*nib(below-.37,.127)*lowerLight*openEye;
 col+=vec3(.22,.34,.48)*courtyard*nib(below-.633,.19)*H((D.x-.633)/.088)*openEye;
 col+=key*.39*canthus*H((D.y-.28)/.073);
 ${wheelCoat}
 if(clock>=55.095&&clock<55.917){
   // Two amber apertures reflected along the opposite sides of the dome.
   float saccadeG=smoothstep(55.508,55.592,clock);
   for(int i=0;i<2;i++){
     float eastG=2.*float(i)-1.;
     vec2 orbitG=coat-vec2(.742*eastG,.011+.061*eastG)+.183*headView.xy;
     orbitG.x*=1.25;
     orbitG.y+=.156*orbitG.x;
     float blindG=H(length(orbitG)/.358);
     float rimG=H((length(orbitG)-.164)/.042);
     float reflectiveG=clarity*(.36+.29*eastG*(2.*saccadeG-1.))*(1.-.88*edgeAA(rimD));
     col+=reflectiveG*(vec3(.893,.337,.124)*blindG+vec3(.931,.583,.192)*rimG);
   }
 }
 if(clock>=48.&&clock<51.){
  ${reversedLight}
  // The iris turns under an optically distinct outer surface. A broad
  // glancing shelf and a tiny sharp return travel in opposite arcs;
  // coverage follows the actual gap at the asymmetric lid, not just shut.
  float visibleG=clearF*clarity*(1.-.74*lowerAO)*fluxG;
  float coreG=edgeAA(rad-(aperture-.008));
  col=mix(col,vec3(.011,.035,.113)+.076*returnG,coreG*.74*clearF);
  // Short reflected soffit across the optical coat. The pupil
  // continues moving behind it; do not anchor the specular to its UVs.
  vec2 ledgeG=coat-.237*headView.xy-vec2(-.237,.203);
  ledgeG.y+=.161*ledgeG.x-.17*ledgeG.x*ledgeG.x;
  float paneG=edgeAA(length(ledgeG*vec2(.82,1.179))-.119);
  paneG*=1.-.61*nib(ledgeG.x-.036,.012);
  float spotG=edgeAA(length(ledgeG-vec2(.184,.012))-.039);
  float glazeG=H((ledgeG.y+.071)/.041)*H((ledgeG.x+.057)/.451);
  float coverageG=clearArea*edgeAA(rad-1.)*(1.-smoothstep(.52,.986,shut));
  col+=vec3(.941,1.012,1.096)*coverageG*(.943*paneG+.854*spotG+.231*glazeG);
  float shelfG=H((rad-.611)/.197)*C(.23-1.39*Z.y);
  col+=vec3(.107,.202,.239)*shelfG*visibleG;
  vec2 arcG=coat-.26*headView.xy+vec2(.026*D.z,.256-.135*riseG);
  arcG.y+=.253*arcG.x*arcG.x-.089*arcG.x;
  for(int nG=0;nG<2;nG++){
    float sideG=2.*float(nG)-1.;
    vec2 dG=arcG-vec2(.529*sideG*pairG,.037*sideG*pairG);
    float incidenceG=mix(.235,.925,.5+.5*sideG*eyeG);
    vec3 hueG=mix(nG==0?emberG:frostG,violetG,uniteG);
    float pointG=edgeAA(length(dG*vec2(.858,1.21))-.11);
    float spreadG=H(length(dG)/.253);
    float clipG=visibleG*incidenceG;
    col+=hueG*(.74*pointG+.41*spreadG)*clipG;
    col+=vec3(.92,.983,1.)*pointG*clipG;
  }
  // The pool is far thinner than the iris. Suppress the two ends where
  // a highlight would otherwise jump to the tear duct on a blink.
  float glintG=H((D.x-.478-.148*pairG+.084*eyeG*headView.x)/.121);
  col+=returnG*fluxG*nib(lowerGapF-.541,.184)*glintG*openEye*.624;
 }
`

// Use the rig's own two folded ink meshes. Root colours and curves are
// graded along each actual tuft, including the smaller compact version.
export function portrait({root,pose,ball}){
 const brush=material('#19162c',`
   float high=step(.0,D.z);
   vec3 pearl=mix(vec3(.92,.955,1.),key,.22);
   vec3 rootBlue=vec3(.385,.455,.625)*mix(fill,key,.4);
   vec3 stroke=base*(.73+.27*key);
   if(D.w>.0){
     float border=min(D.x,1.-D.x);
     float aa=min(.23,.44*fwidth(D.x));
     float line=smoothstep(.019-aa,.117+aa,border);
     line=mix(line,.75,smoothstep(.39,.86,fwidth(D.x)));
     float curl=smoothstep(.039,.679,D.y+.12*D.w);
     vec3 frost=mix(rootBlue,pearl,.119+.861*curl)*(.844+.156*D.w);
     frost+=vec3(.037,.115,.137)*fire*(1.-D.y);
     float gleam=H((D.y-.53-.137*D.w)/.21);
     frost+=vec3(.16,.17,.2)*gleam;
     col=mix(mix(stroke,rootBlue,.658),frost,line);
   }else{
     float feather=smoothstep(.2,.45,D.x)*(1.-smoothstep(.89,1.,D.x));
     float broken=1.-.46*noise(vec2(113.*D.x-2.6*D.y,1.6*D.y+sign(p.x)*4.));
     float snow=smoothstep(.34,.73,D.y)*(.14+.84*feather)*high*(1.-.52*shut)*broken;
     float edge=H((D.y-.91)/.25)*feather;
     col=mix(vec3(.27,.158,.198)*(.8+.2*fill),stroke,high);
     col=mix(col,mix(rootBlue,pearl,.53+.43*edge),snow);
     col+=vec3(.016,.077,.11)*fire*(.3+.7*high);
   }
 `,{pose,defs:{TAGGED:1,FOLD:1,INK:1}})
 for(const mesh of root.children){
  if(!mesh.material?.defines?.INK||mesh.material===ball)continue
  const g=mesh.geometry,{tag}=g.attributes
  // Liner vertices have tag.w=0; lashes carry their strand weight.
  if(tag.getW(0)>0){
   const {position,normal,fold,restN}=g.attributes
   for(const closed of [true,false]){
    const pos=closed?fold:position
    let phase=0
    for(let i=0;i<tag.count;i++){
     if(tag.getZ(i)<0)continue
     // Keep each strip on its own follicle. Sampling the moving vertex x
     // used to fold thin strips into little zigzags at the outside corner.
     if(tag.getY(i)===0&&tag.getX(i)===0)phase=pos.getX(i+1)
     const x=pos.getX(i),s=Math.sign(x),w=tag.getY(i),u=tag.getX(i)-.5
     const sweep=ease(16,57,abs(phase))
     const f=w*(1-w),split=tag.getW(i)-.63
     const twist=(1.46*sweep+(1.4+1.08*sweep)*split)*w-(1.66+4.94*sweep)*f
     const curl=closed?-.32*w:(.42+2.73*split-1.76*sweep+.74*cos(7*phase))*(w-.8*f)+1.51*f
     pos.setXYZ(i,x+s*(twist+.44*u*f-2.18*w*ease(44,54,abs(phase))),
       pos.getY(i)+curl*sweep,
       pos.getZ(i)+(.62+1.15*sweep)*w+.94*f)
    }
    // Rebuild the folded normals first, and restore the open attributes.
    g.setAttribute('position',pos)
    g.setAttribute('normal',closed?restN:normal)
    g.computeVertexNormals()
   }
  }
  mesh.material.dispose()
  mesh.material=brush
 }
}

// Tailor the front of this actor's three collar pieces (shell, lining
// and piping). In the two-shot the uncut hem ran over the lips.
export function costume({actor,chest}){
 const collar=[]
 for(const part of chest.children){
  if(!part.isGroup||part===actor.root)continue
  for(const mesh of part.children){
   if(!mesh.isMesh)continue
   const g=mesh.geometry
   g.computeBoundingBox()
   const {min,max}=g.boundingBox
   if(min.y<480||max.y<640||min.x>-100||max.x<100||max.z<100)continue
   collar.push(mesh)
   const p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const front=ease(28,98,z)*ease(521,662,y)
    const dip=40-12*ease(18,101,abs(x-12))
    p.setY(i,y-dip*front)
   }
   g.computeVertexNormals()
   g.computeBoundingBox()
   g.computeBoundingSphere()
  }
 }
 // The night sequence wears the collar up, as in the seal study.
 // Both wardrobe changes happen between scenes, off stage.
 return t=>{
  const rise=30*ease(47,48,t)*ease(58,57,t)
  for(const piece of collar)piece.position.y=rise
 }
}

// Acting is sampled at score time, even for shutter subframes. A corner
// leads the seal, the teeth flash once, then the mouth closes on the cut.
export function expression(t,e){
 if(t>=48&&t<51){
  // One corner of the smile leads the opening; the lower lid only
  // follows the cheek once the upper lid has released the keyed blink.
  const invite=ease(48.04,48.49,t)*ease(49.986,49.216,t)
  const catchEye=ease(48.607,48.694,t)*ease(48.813,48.68,t)
  const focus=ease(49.404,50.395,t)
  const inhale=pulse(t,50.348,.152)
  const clamped=sat(e.shut??0)
  return {...e,
   joy:sat((e.joy??0)+.327*invite-.117*focus),
   mouth:sat((e.mouth??0)+.207*invite*ease(48.179,48.578,t)+.044*inhale),
   pull:sat((e.pull??0)+.54*invite-.24*focus,-1,1),
   brace:sat((e.brace??0)-.103*invite+.314*focus),
   anger:sat((e.anger??0)-.158*invite+.248*focus),
   shut:sat(clamped-.074*invite-.161*catchEye+.242*pulse(t,48.608,.023)+.089*focus-.071*inhale),
   y:(e.y??0)-.61*invite+.39*focus-.414*inhale,
   x:(e.x??0)-.346*invite+.411*pulse(t,49.574,.154)
  }
 }
 if(e.blindfold&&t>=15&&t<18){
  const curl=ease(15.87,16.48,t)*ease(17.18,16.54,t)
  const flash=ease(16.27,16.59,t)*ease(16.99,16.68,t)
  return {...e,joy:sat((e.joy??0)+.31*curl),mouth:sat((e.mouth??0)+.27*flash)}
 }
 if(e.glass!=null&&t>=106.5&&t<109.5){
  const laugh=ease(106.76,107.56,t)*ease(109.46,108.41,t)
  return {...e,mouth:sat((e.mouth??0)+.12*laugh),joy:(e.joy??0)+.13*laugh}
 }
 if(t<109.5||t>=112.5||e.blush==null)return e

 // He catches her glance, checks his smile and holds his breath. The
 // scripted blink lands at 110.79; cheeks and smile return at different
 // speeds. No head, cheek-contact, glasses or pose keys are retimed.
 const caught=pulse(t,110.36,.228)
 const inhale=pulse(t,110.44,.137)
 const melt=ease(110.71,111.18,t)*ease(112.42,111.61,t)
 const colour=ease(110.41,111.09,t)*ease(112.5,111.76,t)
 const listen=ease(109.71,110.18,t)*ease(112.46,111.63,t)
 const softness=.212*melt+.062*listen+.09*pulse(t,110.88,.159)
 return {...e,
  x:(e.x??0)+1.71*listen-.88*melt,y:(e.y??0)-.61*caught+.53*melt,
  joy:sat((e.joy??0)-.37*caught+.41*melt),
  mouth:sat((e.mouth??0)+.142*inhale+.048*pulse(t,111.42,.21)),
  shut:softness+(1-softness)*(e.shut??0),
  anger:(e.anger??0)-.29*listen-.17*caught,
  blush:sat(.56*e.blush+.44*colour+.16*pulse(t,110.46,.216))
 }
}

export const skinGLSL=`
 // Cool reflected light just below the waterline; keep the wrapped
 // silhouette separate so there is never a glow through the cloth.
 float lowerLid=dip*(1.-upper)*arch*face*(1.-blindfold);
 float caustic=H((p.x-31.43*sign(p.x)-gaze.x)/12.5)*lowerLid;
 float glacial=(1.-C(shut))*C(fire)*caustic;
 col+=vec3(.026,.127,.192)*glacial*H((D.y-1.21)/2.76);
 float edgeFlash=H((lidU-.34)/.095)+.69*H((lidU-.591)/.054);
 col+=vec3(.138,.172,.209)*nib(D.y-1.21,.17)*caustic*edgeFlash*(1.-C(shut));
 float arcEnd=H((lidU-.81)/.129)*lowerLid;
 col=mix(col,mix(deep,inkTone,.31),.57*arcEnd*nib(D.y-2.86-.51*arch,.29));

 // Warmth arrives first on the offered cheek and spreads over the
 // bridge. A narrow outer half-tone breaks into the shared hatch.
 float flush=C(blush);
 float nearSide=smoothstep(-29.,39.,p.x);
 float spread=bell(q,vec2(37.,-24.8),vec2(27.6,12.5));
 float blushMask=C(flush*(.74+.38*nearSide)+.04*joy)*face;
 float washNose=H((p.y+29.)/8.7)*H(p.x/20.);
 col*=1.+vec3(.024,-.083,-.064)*blushMask*(spread+.79*washNose);
 col+=key*blushMask*.087*bell(q,vec2(44.,-16.4),vec2(6.6,1.33));

 // A little folded pocket on the raised side of his smile. The upper
 // teeth read as one tapered shape, not individual drawn rectangles.
 float smile=C(joy)*face;
 float dimple=nib(lip-.8+1.13*(q.x-wide),.37*H((q.x-wide-.3)/1.36));
 col=mix(col,inkTone,smile*(.108+.23*nearSide)*dimple);
 float gleam=H((lower+2.51*amp)/.53)*H((x+.22)/.186);
 col+=key*.056*pad*smile*gleam;
 float grinWide=smoothstep(.52,.94,joy)*smoothstep(.083,.239,talk);
 float inTeeth=inside*(1.-max(rule,cornerLine))*face;
 float bevel=edgeAA(-lower+.18+.48*u)*edgeAA(u-.952);
 vec3 teeth=mix(enamel,vec3(.994,.989,1.)*key,.46-.24*u);
 teeth*=1.-.11*H((lip+.42)/.71)-.088*H((lower-.62)/.73);
 float laughF=H((lower-3.76-2.461*u*u-.45*x-.28*ridgeToothF)/.55);
 teeth*=1.-photo*(.049*seamTooth+.118*H((lower-2.73)/2.7)+.153*laughF);
 float cornerF=smoothstep(.48,.92,abs(x+.066))*photo;
 float marginF=smoothstep(3.69,8.33,lower);
 col=mix(col,teeth,grinWide*inTeeth*bevel*(1.-.79*cornerF*(1.-marginF)));
 if(clock>=48.&&clock<51.){
  ${reversedLight}
  vec2 UVG=(p+vec2(.08*local.z,.2*local.z))*.128;
  vec2 siteG=floor(UVG);
  float mG=hash(siteG+1.793);
  vec2 beadG=(fract(UVG)-vec2(.224+.557*hash(siteG),.264+.514*hash(siteG+.143)))*vec2(1.,.84)/(.052+.061*mG);
  float altitudeG=face*H((q.x-49.)/18.)*H((p.y+26.)/25.);
  float beadCoverG=altitudeG*smoothstep(.742,.918,mG)*(1.-smoothstep(.24,.89,mm));
  float waterG=edgeAA(length(beadG)-1.);
  float lensG=H(length(beadG-vec2(-.31,.437))/.47)+.81*H((length(beadG)-.764)/.187)*C(-beadG.y);
  col*=1.-beadCoverG*(.211*waterG+.17*H((length(beadG)-1.12)/.265));
  col+=vec3(.931,.936,1.02)*beadCoverG*lensG;
  col+=vec3(.094,.116,.193)*face*bell(p,vec2(-2.82,-33.7),vec2(1.056,3.427));
  col+=vec3(.11,.08,.156)*face*pad*lipPearl*H((x+.237)/.327);
  float lowerG=lowerLid*fluxG*(1.-smoothstep(.46,.954,shut));
  float catchG=.488+.124*pairG-.071*eyeG*headView.x;
  float interruptedG=H((lidU-catchG)/.104)+.56*H((lidU-catchG+.177)/.046);
  float pooledG=nib(underF-.096-.159*interruptedG,.241)*interruptedG;
  col+=lowerG*returnG*(.539*pooledG+.122*H((underF-1.221)/1.53));
  col*=1.-.132*lowerG*H((underF-2.221)/.812)*H((lidU-.584)/.328);
  // Compressed, warm cheek turning into the mouth corner. The enamel
  // falls into shadow behind the trailing corner before the lips close.
  float curlG=smoothstep(.54,.769,joy)*face;
  col*=1.-.238*inTeeth*curlG*smoothstep(.318,.96,u-.06*x);
  col+=returnG*.078*curlG*lipPearl*pad*(.41+.59*lipShine);
  col+=returnG*.094*fluxG*malarF*face*(.56+.44*cheek);
 }
`
