// Ryomen Sukuna · head space in mm. Keep the strike anchor and the shared
// expression tracks; the extra eyes and the ink live on the moving skin.
import {cinders} from '../coals.js'
import {abs,exp,sin,cos,PI,profile,ease} from '../math.js'

export const palette={skin:'#f5bd99',hair:'#ee9082',tint:'#76364c',shine:'#ffb499',eye:'#990329',iris:'#ff2739',brow:'#261528',jaw:1.105,tip:1.037,lid:.9,suk:1}
export const anatomy=[1.4,3.7,3.1,4.1,1.31,2.21]

// A ledge over the orbit, then a hooked cheekbone with a long hollow
// beneath. Keep the front of the jaw fixed at the choreographed contact.
export function sculpt(x,y){
 const a=abs(x)
 const pad=(i,j,r,h)=>exp(-(((a-i)/r)**2+((y-j)/h)**2))
 const relief=1.8*pad(19,12+.16*a,17,6)-1.42*pad(55,11,13,13)
   +1.58*pad(48,-24+.24*(a-48),15,6.8)-1.95*pad(44,-42,11,15)
   +.82*pad(4,-26,4,15)-.91*pad(24,-53,6,9)+1.15*pad(31,-74,12,11)
 return relief*(1-ease(-49,-60,y)*ease(17,8,a))
}

// Flat at the bottom, sudden upturn at the outer canthus. Both rims
// close on one curve, including the last few mm under the lash flick.
const high=profile([[0,-6.3],[.12,-2.46],[.31,-.15],[.69,3.05],[1,4.59]])
const low=profile([[0,-6.3],[.17,-8.03],[.47,-8.69],[.72,-7.96],[.89,-3.8],[1,4.59]])
export function lid(e){
 const t=e.u
 e.top=high(t);e.low=low(t)
 e.fold=e.low+1.58*sin(PI*t)
 return e
}

// Stagger broad planes and fine splinters. The outer tips leave the scalp
// tangentially, then turn back past the ear, rather than radiating from it.
export function groom({lock}){
 const blade=(path,w,axis,tail=.34,depth=.58,layer=1)=>lock(path,w,{axis,tail,depth,layer})
 // Hairline x, tip xyz, half-width. The two open notches flank the seal.
 for(const [x,tx,h,tz,w] of [
   [-62,-114,86,-24,14],[-52,-104,115,-13,16],[-39,-82,135,-6,18],
   [-27,-42,111,21,12],[-17,-51,150,-19,17],[-4,15,161,-21,18],
   [11,39,128,12,14],[23,60,151,-36,20],[38,74,119,-8,17],
   [50,97,127,-51,16],[61,111,90,-27,14]
 ]){
   const k=(x/64)**2,y=58+8*sin(.062*abs(x))-15*k,z=74-35*k,dx=tx-x
   const path=[[x,y-5,z-15],[x+.1*dx,y+.23*(h-y),z+3],
     [x+.39*dx,y+.64*(h-y),z*.79+tz*.21+5],[tx,h,tz]]
   blade(path,w,[1,-.004*x,-.012*x],.29+.06*k,.63)
 }
 // The short blades split away from a main ridge. Each still has its own
 // length constraints and inertia in the common 120 Hz solver.
 for(const [x,tx,h,tz,w] of [
   [-54,-91,93,21,6],[-35,-64,134,17,5],[-23,-27,142,-2,5],
   [-5,3,123,38,8],[6,21,144,11,5],[26,51,119,23,6],[48,86,98,5,7]
 ]){
   const z=77-.0087*x*x,y=63-.006*x*x
   blade([[x,y,z-14],[x+1,y+17,z+11],[(x+tx)*.5,h-23,z+3],[tx,h,tz]],w,[1,0,-.009*x],.32,.48)
 }
 // A shingled bridge across the crown keeps the crop from showing
 // through between the first and second tiers in the side cameras.
 for(let i=-4;i<=4;i++){
   const x=i*15.7,k=i*i/16,h=144-41*k+9*sin(3.71*i)
   blade([[.83*x,72-15*k,29],[x,103-29*k,28],[1.14*x,124-34*k,-8],
     [x*1.5+7,h,-87+15*sin(4.1*i)]],19,[1,-.86*i/4,0],.4,.72,0)
   blade([[.65*x,85,-26],[x,103-32*k,-48],[x*1.13,106-31*k,-86],
     [x*1.44-5,h-25,-134+18*k]],18,[1,-.82*i/4,0],.39,.77,0)
 }
 for(const s of [-1,1]){
   const side=path=>path.map(([x,y,z])=>[s*x,y,z])
   blade(side([[62,55,26],[71,31,31],[74,11,26],[76,-10,19]]),12,[.44,0,-s],.53,.46,-1)
   blade(side([[53,50,28],[66,47,33],[75,42,21],[83,49,-23]]),13,[.46*s,1,-.32],.39,.57,-1)
   // Receding temples fan up from behind the shaved point. The lower
   // sweeps start in front of the ear and finish well behind it.
   for(const [y,ty,tx,tz,w] of [
     [29,32,111,-50,13],[37,57,118,-56,15],[48,80,111,-83,18],
     [57,101,99,-71,17],[66,108,87,-97,16]
   ]){
     const k=(y-29)/37
     blade(side([[66-21*k,y,18],[78-13*k,y+6,13],[89-13*k,y+10+16*k,-14],
       [tx+3*s,ty+4*s,tz]]),w,[.42*s,1,-.14],.34,.7)
   }
   for(let i=0;i<9;i++){
     const a=1.48+.195*i,x=sin(a),z=cos(a)
     const y=23-2.9*i+3*sin(i*2.37+s),r=98+8*sin(i*2.68+s)
     const arc=(d,h,b)=>[x*d,h,z*(d+21)-10-b]
     const edge=[s*z,.32,-x]
     blade(side([arc(58,y+15,0),arc(78,y+9,2),arc(88,y+2,7),
       arc(r,y+3+10*sin(i*4.1),24)]),15,edge,.44,.7)
     blade(side([arc(53,y+31,0),arc(76,y+23,3),arc(91,y+24,10),
       arc(r+6,y+36+11*sin(i*2.3),28)]),17,edge,.4,.74,0)
     if(i>0)blade(side([arc(48,y+57,2),arc(69,y+48,6),arc(85,y+56,15),
       arc(r+2,y+75+12*cos(2.23*i+s),32)]),19,edge,.43,.73,0)
   }
 }
 // Fill the crown above the nape, then split the profile at the temples.
 for(let i=-3;i<=3;i++){
   const x=i*16,k=i*i/9
   blade([[.54*x,71,-49],[.83*x,84-14*k,-81+11*k],[x,86-22*k,-116+19*k],
     [1.26*x+6*cos(i*3.1),99-24*k+10*sin(i*2.25),-152+24*k]],18,[1,-.24*i,.3],.41,.76,0)
 }
 for(const s of [-1,1]){
   blade([[s*63,38,29],[s*73,49,35],[s*86,64,25],[s*108,72,-5]],9,[.31*s,1,-.62],.32,.54)
 }
 // The fine upper tufts fan out of the same small widow's peak.
 // Short guides carry the free ends, not the rest skull.
 for(const [x,y,w,dx,dy] of [[-18,58,3.41,-7,27],[-6,56.4,4.36,-8,31],[1,55.1,4.96,7,38],[8,56,3.27,9,29],[18,60,3.6,11,27],[-.4,53.4,.78,-.97,27],[12.5,56.3,.66,8,27]]){
   const z=76-.014*x*x
   blade([[x,y,z-10],[x-.4+.061*dx,y+4,z+5.4],[x+.29*dx,y+.54*dy,z+9.16],[x+dx,y+dy,z+8.9]],w*.763,[1,.02,-x*.011],.23,.41,1.11)
 }
}

// Signed distance to a bowed pen stroke. Pressure at entry, belly and
// release is independent; sharing an endpoint makes a watertight joint.
const brush=`
float stroke(vec2 at,vec4 ends,vec3 pressure,float arc){
 vec2 axis=ends.zw-ends.xy,delta=at-ends.xy;
 float t=clamp(dot(delta,axis)/dot(axis,axis),0.,1.);
 float hump=4.*t*(1.-t);
 float r=mix(pressure.x,pressure.z,t)+hump*(pressure.y-.5*(pressure.x+pressure.z));
 vec2 normal=normalize(vec2(-axis.y,axis.x));
 return length(delta-t*axis-normal*(arc*hump))-r;
}
`

// Keep the shared joy and speech controls independent. One corner catches
// first and stays high as the other one relaxes into the grin.
const smile=`
 float lipSide=clamp(x,-1.,1.);
 float curl=snarl*(.79+.21*C(joy));
 float sneer=lipSide*(1.45+2.97*u*u);
 float lift=6.82*u*u+1.32*u*u*u*u+sneer;
 lip=mix(lip-(.67+1.68*pain)*lipSide*u-.89*pain*u*u,p.y+62.36-lift*curl-3.73*talk,snarl);
 opening=mix(opening*(1.-.26*pain*lipSide),(10.3+8.5*talk)*pow(amp,.805)*(1.-.092*lipSide),snarl);
`

const enamelPaint=`
 // Read enamel as a single lit plane. Only two canines turn the broken
 // biting edge, and only the back corners disappear into the cavity.
 float toothX=abs(x-.032);
 float bevel=C((toothX-.41)/.48);
 float canine=max(0.,1.-abs(x-.548)/.081)+.73*max(0.,1.-abs(x+.612)/.074);
 float bite=-lip-opening*(.592+.047*x)-1.08*canine+.18*sin(8.1*x+.45);
 float notch=nib(bite,.119+.27*bevel+.232*canine)
   *(.094+.906*smoothstep(.04,.47,abs(x+.161)));
 float cutA=nib(x-.478+.016*lip,.013)*H((lip+1.05)/1.39);
 float cutB=nib(x+.563-.012*lip,.01)*H((lip+1.)/1.18);
 float cutC=nib(x-.61+.022*lower,.011)*H((lower-.88)/1.36);
 float cavity=edgeAA(toothX-.882+.087*H(bite/1.73));
 vec3 bone=enamel*(.99-.255*bevel-.065*smoothstep(-.1,.48,bite));
 bone+=key*.077*H((lip+2.62)/1.94)*H((x+.17)/.37);
 // The biting faces share the stroke of the grin. Bring a soft
 // highlight across each convex plate; show only partial seams.
 float lowerJaw=smoothstep(-.21,.29,bite);
 float enamelSpan=x*3.87+.975*x*x*x+.069*x+.03*sin(13.*x);
 float planeX=enamelSpan-.163*lowerJaw+.012*lip*sign(x);
 float edgeX=abs(fract(planeX+.013)-.5)*2.;
 float patchX=abs(fract(planeX+.513)-.5)*2.;
 float enamelLine=H((edgeX-.992)/.083)*(1.-smoothstep(.087,.371,fwidth(planeX)));
 float seamStroke=H((abs(bite)-.35)/1.49)+.47*H((lip+.93)/1.79);
 vec3 mouthTint=mix(vec3(.19,.087,.133),vec3(.33,.248,.276),lowerJaw);
 bone*=1.-vec3(.056,.071,.048)*powc(edgeX,2.95);
 bone=mix(bone,mouthTint*fill,.171*enamelLine*seamStroke*detail);
 bone+=key*.061*H((edgeX-.39)/.23)*H((lip+3.91)/1.671)*detail;
 bone*=1.-.067*lowerJaw*H((bite-.35)/1.2);
 bone+=vec3(.013,.023,.047)*H((bite+.758)/.277)*(1.-edgeX);
 if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
   float archE=H((lip+.482+.8*bevel-.21*x)/1.847);
   float shadeE=smoothstep(.411,.93,abs(x+.071*headView.x));
   float facetE=noise(vec2(floor(planeX),lowerJaw));
   vec3 pearlE=vec3(.108,.042,.062)*fill;
   bone=mix(bone,pearlE,.267*archE+.327*shadeE+.171*lowerJaw*H((bite-.613)/1.01)+.066*H(bite/.459));
   bone*=.91+.12*facetE+.06*sin(7.01*planeX)*H((lip+2.74)/2.16);
   float catchE=H((lip+3.91-.392*planeX+.522*facetE)/.436)*H((planeX-.59+.47*headView.x)/1.166);
   bone+=key*(.113+.041*facetE)*catchE*(1.-edgeX);
   if(clock>96.)bone+=vec3(.283,.171,.137)*H((x-.32)/.49)*H((lip+4.2)/3.2)*(.82+.163*facetE)*(1.-.28*edgeX);
 }
 vec3 darkMouth=vec3(.117,.041,.075)*mix(fill,key,.61);
 bone=mix(bone,darkMouth,C(notch+.6*max(max(cutA,cutB),cutC)*detail));
 float hiss=C(pain+.25*anger)*smoothstep(.045,.29,talk);
 float gap=edgeAA(abs(bite)-(3.67+1.21*talk)*talk*amp)*smoothstep(.023,.279,talk);
 vec3 hollow=darkMouth+vec3(.114,.019,.052)*key*H((lower-1.87)/1.85)*hiss;
 vec3 clench=mix(hollow,bone,cavity*(1.-gap));
 throat=mix(throat,clench,max(hiss,smoothstep(.046,.39,snarl)));
 pressure+=.12+.26*snarl;
 cornerLine=nib(lip-.8*smoothstep(.873,1.,u),(.38+.26*snarl)*H((u-.936)/.057));
 rule=max(nib(lip,pressure+.36*smoothstep(.63,.94,u)),nib(lower,pressure*.76));
`

const inkPaint=`
 vec3 pitch=vec3(.071,.043,.096)*(.73*key+.27*fill)+.013*grain*detail+.048*shineSkin;
 float hand=sign(p.x);
 vec3 clay=lit;

 // Deep red-brown sockets, with a dark leading edge and a broken
 // reflected edge on the lower shelf. D follows the actual folding lid.
 float orbit=bell(q,vec2(34.,-2.),vec2(30.,16.));
 float socketTop=upper*dip*arch*(1.-smoothstep(3.,8.4,D.y));
 float socketLow=(1.-upper)*dip*arch;
 float trough=socketLow*(1.-smoothstep(2.,6.2,D.y-1.8*lidU));
 float slant=p.y+17.26-.17*abs(q.x-32.4)-.29*max(0.,29.-q.x);
 float lowerShade=edgeAA(-slant)*bell(q,vec2(36.,-12.),vec2(24.,5.9));
 vec3 wine=mix(deep,vec3(.292,.086,.158)*fill,.53);
 clay=mix(clay,wine,C(.24*orbit+.42*socketTop+.35*trough+.42*lowerShade));
 float rollLine=nib(D.y-1.48-.18*arch,.14+.29*lidU)*socketLow;
 float sweep=stroke(q,vec4(21.,-11.9,43.,-12.45),vec3(0.,.33,.03),-.58);
 sweep=min(sweep,stroke(q,vec4(45.,-10.3,58.,1.4),vec3(.03,.56,0.),-2.36));
 sweep=min(sweep,stroke(q,vec4(4.9,11.5,14.6,4.8),vec3(0.,.31,0.),-1.61));
 float pinch=nib(D.y-3.21+.93*arch,.43*H((lidU-.135)/.112))*upper*dip*(1.-shut);
 sweep=min(sweep,stroke(q,vec4(12.,-8.2,22.,-12.6),vec3(.06,.44,.01),-.36));
 clay=mix(clay,pitch,C(.47*rollLine+.72*edgeAA(sweep)+.64*pinch+shut*dip*H(D.y/.92)));
 clay+=key*vec3(.237,.116,.091)*socketLow*nib(D.y-1.06,.366)*H((lidU-.57)/.21);
 clay+=key*vec3(.49,.265,.195)*detail*bell(vec2(lidU,D.y),vec2(.614,2.24),vec2(.014,.36))*socketLow;

 // Cheekbone break and tapered occlusion under the pulled lip. The fold
 // sits in the same rest coordinates as the lip, not on a moving decal.
 float facet=stroke(q,vec4(38.,-43.,51.,-34.),vec3(0.,1.06,0.),-.45);
 facet=min(facet,stroke(q,vec4(45.,-44.,49.,-36.),vec3(0.,.62,0.),.13));
 clay=mix(clay,wine,(.19+.133*hand)*edgeAA(facet)+.108*bell(q,vec2(46.,-41.),vec2(8.,18.)));
 if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
   vec2 pullC=q+vec2(-.41,.81)+.126*vec2(grain,mottling);
   float biteC=stroke(pullC,vec4(38.,-43.,51.,-34.),vec3(0.,.91,0.),-.45);
   float splitC=H((biteC+.15)/.514)*edgeAA(facet);
   float grazeC=stroke(pullC,vec4(36.7,-44.8,41.32,-41.26),vec3(0.,.22,.014),-.15);
   float furrowC=noise(pullC*1.839);
   clay+=key*vec3(.251,.121,.118)*splitC*(.46+.16*hand)*(.34+furrowC);
   clay=mix(clay,wine,edgeAA(grazeC)*(.239+.156*hand));
 }
 if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
   float cutoff=H((q.x-67.-.093*p.y)/9.3)*H((p.y-15.)/32.);
   clay*=1.-vec3(.121,.193,.147)*cutoff;
   clay*=1.-vec3(.192,.191,.172)*H((q.x-70.-.136*p.y)/3.59)*H((p.y-5.)/14.42);
   float boneN=H((p.x-2.66-.61*headView.x)/1.89)*H((p.y+30.)/2.81);
   clay+=key*vec3(.102,.071,.056)*boneN*(.726+grain);
   float rootN=H((p.y-54.-.173*q.x+.74*sin(.6*p.x))/4.66)*H(p.x/28.);
   clay*=1.-vec3(.27,.344,.28)*rootN;
 }
 float cornerY=-62.36+(8.14+4.42*hand)*curl+3.73*talk;
 vec2 cheekFold=vec2(q.x-wide,p.y-cornerY);
 float hook=stroke(cheekFold,vec4(-5.4,2.46,.11,.08),vec3(0.,.68,.83),.58);
 hook=min(hook,stroke(cheekFold,vec4(.11,.08,-1.53,-5.4),vec3(.83,.53,0.),.65));
 float tension=stroke(cheekFold,vec4(-4.1,4.1,.28,-6.1),vec3(0.,1.69,.04),2.52);
 float pull=snarl*(.81+.18*hand);
 clay=mix(clay,wine,pull*(.4*edgeAA(tension)+.21*bell(cheekFold,vec2(-.54,.38),vec2(4.,4.24))));
 clay=mix(clay,pitch,pull*edgeAA(hook));
 float ledge=lower+6.17-.037*p.x;
 clay=mix(clay,wine,(.51*snarl+.33*hiss)*edgeAA(abs(ledge)-1.54+.012*p.x*p.x));
 clay+=key*.078*snarl*H((ledge-3.24)/.83)*H((p.x+4.6)/6.42);

 // Secondary lids. Let the outer third open widest. The cornea and
 // pupil move with gaze, independently of both lid pairs' apertures.
 float t=C((q.x-34.2)/26.);
 float cutEye=p.y+17.8-.57*t-11.81*t*t*t+.24*hand;
 float lens=4.*t*(1.-t)*(.51+.884*t);
 float reveal=extra*(1.+.092*hand*(1.-extra));
 if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
   float flutter=H((clock-73.638-.214*hand)/.366);
   reveal*=.932+.069*smoothstep(74.3,74.924,clock)-.37*flutter-.058*H((clock-74.718+.041*hand)/.228);
   if(clock>96.){
     float tuckF=H((clock-97.026-.04*hand)/.076);
     reveal*=.84-.461*tuckF+.216*smoothstep(97.14,97.34,clock);
   }
   cutEye+=.283*hand*lens+.21*H((q.x-46.)/4.1)*hand;
 }
 float roof=cutEye-2.65*reveal*lens,bed=cutEye+2.28*reveal*lens;
 float aperture=edgeAA(max(max(roof,-bed),abs(q.x-47.2)-13.))*smoothstep(0.,.057,extra);
 vec2 iris2=vec2(p.x-49.48*hand,p.y+13.87)-.5*gaze;
 float rr=length(iris2+.12*headLight.xy);
 vec3 red=mix(vec3(.374,.009,.069),vec3(1.04,.052,.11),C(.58-.24*iris2.y));
 red+=vec3(.39,.11,.041)*nib(rr-2.53,.31)*smoothstep(-.38,1.78,-iris2.y);
 red=mix(red,pitch,max(edgeAA(length(iris2*vec2(1.97,.86))-1.71),1.-edgeAA(rr-2.92)));
 red+=vec3(1.,.81,.74)*edgeAA(length(iris2-vec2(-1.19,-.33))-.48);
 vec3 white=mix(vec3(.991,.935,.907)*key,vec3(.537,.319,.428)*fill,edgeAA(-roof-1.01));
 vec3 echo=mix(white,red,edgeAA(rr-3.52));
 float secondaryShade=1.-smoothstep(-1.48,1.03,-roof-.48);
 float radius2=length(iris2*vec2(1.01,.97));
 float gleam2=H((cutEye-.26+.0087*(q.x-47.)*(q.x-47.))/.287);
 float edge2=H((radius2-1.87)/.173)*smoothstep(-.44,.72,-iris2.y);
 echo*=1.-vec3(.316,.436,.385)*secondaryShade;
 echo+=vec3(.263,.078,.044)*edge2+vec3(.166,.167,.256)*gleam2;
 echo+=vec3(.734,.684,.666)*edgeAA(length(iris2-vec2(-1.27,-.056))-.409);
 if(clock>=72.&&clock<74.){
   float emberS=H((clock-73.284)/.316);
   echo+=emberS*vec3(1.07,.073,.039)*H(rr/3.12);
   echo+=vec3(.857,.617,.529)*emberS*H(length(iris2-vec2(.663,-1.003))/.71);
 }
 if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
    float poolS=H((bed-.41)/.627)*H((t-.49-.081*hand)/.239);
    float postS=H((iris2.x+.34*hand-1.413*headView.x+.34*iris2.y)/.342);
    float beamS=H((cutEye-.139+.027*iris2.x*iris2.x)/.287);
    echo*=1.-vec3(.161,.279,.234)*(.826*H(roof/1.818)+postS*beamS);
    echo*=.78+.22*H((q.x-49.)/4.63);
    echo+=vec3(.674,.558,.338)*poolS*(.39+.82*noise(vec2(23.15*t,hand)));
    echo+=vec3(.792,.263,.074)*H((iris2.x+.87+.26*hand-2.24*headView.x)/.556)*beamS;
 }
 float ledge2=nib(bed+1.99-.72*t,.32*lens);
 float liner2=max(nib(roof,(.83+.41*t)*lens),nib(bed,.439*lens));
 vec3 cursed=mix(clay,wine,.57*lens*H((cutEye+.74)/4.98));
 cursed=mix(cursed,echo,aperture);
 cursed=mix(cursed,pitch,max(liner2,.71*ledge2));
 float tear2=nib(bed-.692,.237)*H((t-.53)/.247);
 cursed+=key*vec3(.227,.261,.297)*tear2*lens;
 cursed*=1.-vec3(.083,.153,.107)*H((bed+1.18)/1.13)*lens;

 // Bead and broken crown. Short pressure strokes sharpen the forks;
 // the left and right nibs arrive on slightly different paths.
 vec2 seal=q+vec2(.29*hand*sin(.28*p.y),.33*hand);
 float crest=length(vec2(q.x*(1.+.064*clamp(43.-p.y,-5.,5.)),.64*(p.y-43.)))-2.81;
 crest=min(crest,stroke(seal,vec4(8.3,51.1,17.4,31.6),vec3(.0,1.97,2.21),2.08));
 crest=min(crest,stroke(seal,vec4(17.4,31.6,22.7,27.4),vec3(2.21,1.69,0.),-.41));
 crest=min(crest,stroke(seal,vec4(17.4,31.6,6.65,28.6),vec3(2.21,2.05,2.01),-2.11));
 crest=min(crest,stroke(seal,vec4(8.4,40.,3.9,18.8),vec3(0.,2.4,0.),-.33));
 // A single slash across the radix. Its shoulder drops down onto each
 // side of the nose; the outer tips turn with the cheek rather than up.
 float bridgeT=C((q.x-5.)/7.4);
 float slash=p.y+17.85+4.54*bridgeT+.84*smoothstep(11.,28.,q.x);
 float widthInk=(2.07+.29*bridgeT)*(1.-C((q.x-11.6)/16.8));
 float noseInk=nib(slash,widthInk);

 // Unroll the zygoma a little as Z turns away. This keeps both lines
 // separated and nearly constant in width on the steep side of the jaw.
 vec2 jaw=vec2(q.x+.268*max(0.,58.-local.z),p.y);
 jaw.y+=.41*hand*sin(.157*p.y+.1*q.x);
 float track=stroke(jaw,vec4(42.,-25.4,55.,-24.1),vec3(0.,1.18,1.19),1.01);
 track=min(track,stroke(jaw,vec4(55.,-24.1,58.8,-26.),vec3(1.19,1.26,.94),.21));
 track=min(track,stroke(jaw,vec4(58.8,-26.,64.8,-13.2),vec3(.96,1.21,.0),1.18));
 track=min(track,stroke(jaw,vec4(42.,-32.,50.6,-29.7),vec3(.0,1.18,1.78),.73));
 track=min(track,stroke(jaw,vec4(50.6,-29.7,55.7,-31.),vec3(1.78,1.9,1.92),.19));
 track=min(track,stroke(jaw,vec4(55.7,-31.,62.1,-27.3),vec3(1.92,1.82,1.74),-.14));
 track=min(track,stroke(jaw,vec4(62.1,-27.3,68.,-16.9),vec3(1.74,1.47,.0),.97));
 track=min(track,stroke(jaw,vec4(60.6,-28.5,63.7,-35.6),vec3(1.71,2.03,2.03),.14));
 track=min(track,stroke(jaw,vec4(63.7,-35.6,53.,-58.2),vec3(2.03,2.12,2.3),.35));
 track=min(track,stroke(jaw,vec4(53.,-58.2,25.,-83.3),vec3(2.3,2.08,2.33),.41));
 track=min(track,stroke(jaw,vec4(25.,-83.3,18.3,-82.),vec3(2.33,2.26,2.14),-.04));
 track=min(track,stroke(jaw,vec4(18.3,-82.,10.7,-98.6),vec3(2.14,1.65,.0),-.73));
 track=min(track,stroke(jaw,vec4(74.,-26.,58.,-59.),vec3(0.,.93,1.01),-.51));
 track=min(track,stroke(jaw,vec4(58.,-59.,30.,-86.7),vec3(1.01,.82,.0),.38));
 float barb=C((-jaw.y-82.9)/15.4);
 float split=nib(jaw.x-9.41+4.41*barb*barb,2.48*(1.-barb))
   *edgeAA(jaw.y+82.74-.39*(jaw.x-9.41));
 float sealInk=max(max(noseInk,split),edgeAA(min(crest,track)));
 vec3 imbued=mix(pitch,pitch*(.91+.143*soft)+.018*(mottling+.28*warmth)+.043*shineSkin,.762);
 if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
   float burnN=noise(2.41*p+.42*grain);
   float bridgeGlow=H((p.x+4.5*headLight.x-3.4*headView.x)/5.9)*H((slash+.437)/1.56);
   float turnN=H((p.x-21.*headLight.x+3.46*cos(.093*p.y))/18.4);
   imbued+=vec3(.071,.034,.041)*key*(.628*burnN+.18*grain+.54*bridgeGlow+.417*turnN);
   imbued+=key*(.024+.911*bridgeGlow+.172*turnN)*shineSkin;
   imbued+=.097*burnN*key*H((slash-1.67)/.897)*bridgeGlow;
 }
 cursed=mix(cursed,imbued,sealInk);
 cursed+=vec3(.061,.035,.028)*key*snarl*H((abs(p.x)-33.31)/3.2)*H((lip-2.04)/2.9);
 if((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458)){
   float shineC=H((lip-1.372-.023*p.x)/.276)*H((p.x-25.38)/5.215);
   cursed+=key*vec3(.116,.076,.064)*shineC*(.817+grain)+vec3(.076,.024,.023)*key*H((cheekFold.x-1.36)/.956)*H((cheekFold.y+.35)/1.988);
 }
 lit=mix(lit,mix(clay,cursed,1.-vanish),face);
`

// Narrow the limbus and raise it under the lid, without scaling gaze.
// Leave a band of light below each pupil. A sliver of reflected sky rides
// the cornea; it is cut by the lid instead of shrinking during a blink.
export const eyeGLSL=`
 vec2 ruby=(Z-vec2(0.,.208))*vec2(1.217,1.197);
 float r=length(ruby);
 float foot=C(.48-1.09*ruby.y);
 vec2 radial=ruby/max(.001,r);
 float resolved=1.-smoothstep(.052,.19,length(fwidth(radial)));
 float rays=noise(radial*14.7+r*1.48)-.5;
 vec3 garnet=mix(base*.42,accent,foot);
 garnet*=.718+(.18*fibres+.57*rays)*resolved+.37*fine*filaments;
 float ember=H((r-.691-.073*rays*resolved)/.15);
 garnet+=vec3(.52,.119,.062)*ember*foot*(1.+resolved*rays);
 garnet+=vec3(.37,.121,.046)*nib(r-.756,.042)*foot;
 float coreD=length(ruby*vec2(1.58,.84));
 garnet=mix(garnet,vec3(.072,.008,.049),edgeAA(coreD-.463));
 garnet=mix(garnet,vec3(.088,.031,.067),1.-edgeAA(r-.876));
 garnet*=1.-.49*lidShade;
 garnet+=vec3(.157,.018,.019)*fire*H((r-.617)/.245);
 vec2 catchPos=ruby-.35*headView.xy-.34*headLight.xy;
 float sheenLine=nib(catchPos.y+.265-.14*catchPos.x,.057)
     *H((abs(catchPos.x)-.643)/.372);
 float spark=edgeAA(length((catchPos+vec2(.318,.29))*vec2(.88,1.27))-.113);
 float fleck=edgeAA(length(catchPos-vec2(.49,-.49))-.047);
 float shrineF=step(72.,clock)*(1.-step(81.,clock));
 garnet+=vec3(1.,.83,.78)*(spark+.66*sheenLine+.81*fleck)*(1.-.583*shrineF);
 if(shrineF>.5){
   // Pupil is deeper than the moving specular surface. Curved reflection
   // of the rope and the highlights of two candles cross opposite pupils.
   vec2 arc=ruby-.52*headView.xy-.21*headLight.xy+vec2(-.15*D.z,.071*D.z);
   float arcLine=arc.y+.164+.38*arc.x*arc.x+.131*arc.x;
   float spanH=H(arc.x/.837);
   float loopH=H(arcLine/.055)*spanH*(.5+.213*cos(21.*arc.x));
   float postH=H((arc.x-.3+.19*arc.y)/.074);
   float candleX=arc.x+.531+.176*D.z;
   float highF=H((candleX+.038*sin(6.3*clock))/.088)*H((arc.y+.17-.023*sin(12.7*clock))/.164);
   float lowF=H((arc.x-.471)/.041)*H((arc.y+.341)/.081);
   float waveF=H((r-.657+.071*rays)/.186)*foot;
   float radialF=noise(26.*radial+2.*r+3.7*D.z);
   garnet*=1.-.44*postH*spanH*H(arcLine/.32)-.279*H((r-.52)/.061);
   garnet+=vec3(.478,.191,.106)*waveF*radialF*resolved;
   garnet+=vec3(.41,.273,.234)*loopH+vec3(1.24,.913,.621)*(1.51*highF+.93*lowF)+vec3(1.07,.951,.92)*H((arc.x+.286)/.064)*H((arc.y+.117)/.049);
   garnet+=vec3(.233,.056,.034)*H((arc.y+.27)/.13)*H(candleX/.253);
 }
 if(clock>=96.711&&clock<97.458){
   vec2 ember=ruby-.461*headView.xy-.136*gaze/iris;
   float railF=ember.y+.238*ember.x*ember.x+.164*ember.x-.13;
   float flick=noise(vec2(11.73*ember.x+1.17*D.z,5.13*ember.y-4.609*clock));
   float flare=H((ember.x+.474-.194*D.z)/.327);
   float fringe=H((railF-.372*flick+.243)/.21)*flare;
   float windowF=H((ember.x+.431-.193*D.z-.236*ember.y)/.092);
   garnet*=1.-.171*H((r-.67+.06*rays)/.097);
   garnet+=vec3(.953,.378,.083)*fringe*flick*(1.-windowF)*resolved;
   garnet+=vec3(1.,.77,.46)*H((railF-.052)/.049)*flare*resolved;
 }
 vec3 pearlLight=sclera*shade;
 pearlLight*=1.-vec3(.087,.157,.139)*H((D.y-.98)/.28);
 pearlLight+=key*(.13*nib(D.y-.057,.027)*tearGleam+.074*canthus);
 if(shrineF>.5||(clock>=96.711&&clock<97.458)){
   float lowerT=H((D.y-.063)/.029)*(H((D.x-.52+.089*D.z)/.16)+.62*H((D.x-.24)/.052));
   float veinT=noise(vec2(52.*D.x+.31*D.y,2.2*D.z));
   pearlLight+=vec3(.628,.522,.459)*lowerT*(.34+veinT);
   pearlLight*=1.-vec3(.057,.13,.117)*H((D.y-.864)/.423);
 }
 col=mix(mix(pearlLight,garnet,edgeAA(r-1.)),pupil,smoothstep(.85,.98,shut));
`

const darkRoots=`
 // A few large wedges instead of alternating light and dark root bars.
 float splitX=x+.24-.54*seed+.53*t;
 float peak=max(0.,1.-abs(splitX)*1.43);
 float vein=band(splitX-.38+.17*sin(5.*t+seed*6.),.012+.046*(1.-t))
   *band(t-.33,.206)*step(.32,seed);
 paper=mix(paper,accent*fill,.49*vein);
 float tap=max(0.,1.-abs(splitX-.45)*4.28);
 float lineT=.061+.12*peak*peak+.067*tap+.032*seed-t;
 float aa=.007+min(.12,.52*fwidth(lineT));
 float streaks=noise(vec2(x*14.+seed*270.,t*3.3))-.5;
 float roots=smoothstep(-aa-.071,aa+.052,lineT+.111*streaks)*(.67+.14*peak);
 if(D.w>1.10&&D.w<1.12){
  float tiltG=t-.103*streaks+.029*sin(11.*x+seed);
  roots=max(roots,.84*(1.-smoothstep(.024,.786,tiltG)));
  paper*=vec3(.73,.649,.723)+vec3(.132,.107,.122)*tiltG;
 }
 clear*=1.-.91*roots;
`

// Replace only the named branches on these two private ShaderMaterials
// before their first compilation. Painting here (not over final colour)
// keeps the shared pain/scratch, rim, dissolution and light passes intact.
// Refuse a mismatched core rather than silently drawing two sets of teeth.
function branch(shader,anchor,flag,body){
 const at=shader.indexOf(anchor),start=shader.lastIndexOf('#if',at)
 const enter=shader.indexOf('\n',start),end=shader.indexOf('#',enter)
 const opener=shader.slice(start,enter).trim()
 if(at<0||start<0||enter<0||end<at||!(opener==='#ifdef '+flag||opener==='#if defined('+flag+')'))
   throw Error('Sukuna: missing '+flag+' paint branch for '+anchor)
 return shader.slice(0,enter+1)+body+'\n '+shader.slice(end)
}
function refold(mesh,edit){
 if(!mesh)return
 const g=mesh.geometry,{fold,tag,normal,position}=g.attributes
 for(let i=0;i<fold.count;i++)edit(fold,tag,i)
 g.setAttribute('position',fold).setAttribute('normal',g.attributes.restN)
 g.computeVertexNormals()
 g.setAttribute('position',position).setAttribute('normal',normal)
}
export function portrait({root,skin,hair,ball,depth}){
 let f=skin.fragmentShader
 f=branch(f,'float snarl=','CURSE',`
   float snarl=smoothstep(.045,.639,joy);
   wide=20.1+13.8*snarl+3.29*talk;
 `)
 f=branch(f,'lip=mix(lip,','CURSE',smile)
 f=branch(f,'vec3 bite=','CURSE',enamelPaint)
 skin.fragmentShader=brush+branch(f,'vec3 sumi=','CURSE',inkPaint)
 const mat=hair.material
 mat.fragmentShader=branch(mat.fragmentShader,'float roots=','DARK_ROOT',darkRoots)
 mat.uniforms.shaved.value.setRGB(.233,.12,.157)

 // In the opening high angle, long lashes at full curl strobe against
 // the first sliver of sclera. Tuck the folded tips back into the liner.
 // In the INK meshes a positive shade tag identifies the lash tufts.
 const fringe=root.children.find(o=>o.material?.defines?.INK && o.geometry.attributes.tag.getW(0)>0)
 refold(fringe,(fold,tag,i)=>{
   const t=tag.getY(i),outer=ease(43,56,abs(fold.getX(i)))
   fold.setY(i,fold.getY(i)+t*(1.24+1.78*outer))
   fold.setZ(i,fold.getZ(i)-2.33*t)
 })
 // At grazing angles the closed eye needs a little overdraw behind
 // the lower lid. Keep the iris' tagged Y in sync with the new margin.
 refold(root.children.find(o=>o.material===ball),(fold,tag,i)=>{
   const y=fold.getY(i)+.56*(2*tag.getY(i)-1)**5
   fold.setY(i,y);tag.setW(i,y)
 })

 // Sharpen the inner wedge and raise just the right brow. All of the
 // original brow filaments travel with it, including the anger morph.
 const arches=root.children.find(o=>o.material?.defines?.BROW)
 if(!arches)return
 const {position,tag}=arches.geometry.attributes
 for(let i=0;i<position.count;i++){
   const x=position.getX(i),y=position.getY(i),s=Math.sign(x),t=tag.getX(i)
   const u=ease(.143,0,t)
   const a=x+s*1.72*u*(.52+.084*(y-4.))
   const b=y-1.57*sin(PI*t)**2+s*(.36+1.14*t)-.87*u*(y-5.13-21.*t)
   position.setXYZ(i,a,b,position.getZ(i)+depth(a,b)-depth(x,y))
 }
 arches.geometry.computeVertexNormals()
 const brushA=arches.material
 brushA.fragmentShader=brushA.fragmentShader.replace('if(D.z>1.5)col=',`
  if(((clock>=72.&&clock<81.)||(clock>=96.711&&clock<97.458))&&D.z<1.5){
   float lightF=noise(vec2(75.*bend+noiseB+.23,1.481*D.y));
   float rootF=noise(vec2(181.*bend+lightF,1.56*D.y));
   float popF=smoothstep(.495,.824,lightF)*smoothstep(.317,.618,rootF);
   col+=key*vec3(.086,.039,.041)*fade*(rootF*.69+.842*popF);
   float fringeF=(1.-mass)*(.079+.263*popF+.068*rootF+.41*H((D.x-.13)/.107)*lightF)*fade;
   col=mix(col,vec3(.676,.292,.263)*mix(key,fill,.316),fringeF);
  }
  if(D.z>1.5)col=`)
 return cinders(root,depth)
}

// The close-cut underlayer descends behind the pinna, not over it. Its
// length and tint depend on the skin coordinates, never a camera mask.
export const skinGLSL=`
 float zone=1.-smoothstep(-10.,18.,local.z);
 float edgeN=powc((-local.z-2.)/104.,1.28);
 float rise=local.y+37.9*edgeN+5.*H((local.z+38.)/18.);
 float taper=smoothstep(-32.,12.,rise);
 float bed=smoothstep(-38.,-12.,rise);
 vec2 stubbleUV=vec2(.937*local.z+.347*local.x+.214*local.y,.64*local.y);
 float freq=1.-smoothstep(.376,2.281,length(fwidth(stubbleUV)));
 float stubble=(noise(stubbleUV)-.47)*freq;
 float lengthF=smoothstep(-33.,17.,rise+3.7*stubble);
 float fringeK=1.-smoothstep(-3.,6.,rise-1.49*stubble);
 vec3 headBase=mix(vec3(.241,.126,.161),vec3(.138,.083,.131),.72*lengthF);
 vec3 contourH=mix(fill,key,soft)*headBase;
 contourH+=rim*vec3(.072,.051,.063)*powc(1.-facing,2.);
 contourH+=vec3(.097,.076,.079)*stubble+.022*sin(local.z*.391+local.y*.172)*fringeK;
 col=mix(col,contourH,(.24*bed+.76*taper)*zone);
 col*=1.-vec3(.083,.138,.139)*H((rise+13.)/6.)*zone;
`

