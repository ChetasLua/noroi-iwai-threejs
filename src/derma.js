import {material} from './surface.js'
import {movedNormals} from './facialDetail.js'
// Prefilter ink in screen space. Both the pressure and width of each
// brushstroke are specified in the head's local millimetre coordinates.
const ink=`
 #ifdef CURSE
 uniform float extra,vanish;
 #endif
 float edgeAA(float d) {
   float aa=max(.0008,.53*fwidth(d));
   return 1.-smoothstep(-aa,aa,d);
 }
 float nib(float d,float r) {
   float aa=max(.001,.55*fwidth(d));
   return (1.-smoothstep(max(0.,r-aa),r+aa,abs(d)))*min(1.,1.46*r/aa);
 }`
// Every channel is evaluated on the 3D surface, without image maps.
export function complexion(model,pose){
 const defs={TAGGED:1,FOLD:1,...(model.bang?{SIX:1}:{}),...(model.f?{WOMAN:1}:{}),...(model.suk?{CURSE:1}:{}),
   ...(model.crop?{VESSEL:1}:{}),...(model.miko?{SHRINE:1}:{}),...(model.raven?{RAVEN:1}:{}),
   ...(model.bob?{BOB:1}:{}),...(model.blond?{BLOND:1}:{})}
 const skin=material(model.skin,`
 ${movedNormals}
 // Texture coordinates stay in the unposed tissue. Unlike screen grain
 // they follow the cheek even when the camera and face travel together.
 vec2 uv=p+vec2(.052*local.z,.137*local.z);
 float face=smoothstep(9.,42.,local.z);
 float mm=max(length(dFdx(uv)),length(dFdy(uv)));
 float micro=1.-smoothstep(.115,.55,mm);
 float detail=1.-smoothstep(.53,1.43,mm);
 float pores=noise(uv*2.23+17.)-.5;
 float warmth=noise(uv*.093+153.)-.5;
 float grain=noise(uv*.74+15.)-.5;
 // Variation fine enough to show at a face close-up but not at the full
 // figure scale. Vascular tone and oil break up on different frequencies.
 float mottling=noise(uv*.263+vec2(11.,7.)+warmth*.51)-.5;
 float pulseSide=faceCue.x*(2.*smoothstep(-15.,15.,p.x)-1.);
 float pinchF=C(faceCue.y*(1.+.39*pulseSide));
 float apple=bell(q,vec2(39.,-28.),vec2(24.,17.));
 float upperJaw=bell(q,vec2(37.,-51.),vec2(23.,17.));
 // Diffuse the cheek and jaw into a broad light band, keeping the
 // silhouette of the anime light plane. Use the actual relief normals
 // on the nose, brow pads, lips and orbital rims.
 float down=max(0.,-p.y);
 float plane=74.-.18*max(0.,down-13.)-.38*max(0.,down-32.)
    +.18*max(0.,down-46.)-.42*max(0.,down-56.)-.38*max(0.,down-82.);
 float side=p.x/max(9.,plane);
 float slope=.062-.0044*down+.27*H((p.y+22.)/9.);
 vec3 flatN=normalize(vec3(side,slope,max(.12,1.-.665*abs(side))));
 float relief=bell(q,vec2(1.,-32.),vec2(15.,26.))+.53*bell(q,vec2(10.,-61.),vec2(19.,13.));
 float flatDot=dot(flatN,headLight);
 float facingLight=mix(e,flatDot,(.29+.39*abs(D.x))*(1.-C(relief))*face);
 float shadow=1.-smoothstep(-.28,.46,facingLight);
 float bandShadow=1.-smoothstep(-.078,.225,flatDot);
 float lightSide=C(.51+.52*facingLight);
 vec3 lightTint=key*vec3(.996,.982,.993);
 vec3 shadeTint=vec3(.875,.744,.823)*mix(key,fill,.63);
 vec3 softskin=mix(shadeTint,lightTint,1.-mix(shadow,bandShadow,.31*face));
 softskin*=.807+.19*lightSide;
 // Warm penumbra where the key cuts through skin, cooler bounced
 // skylight below the jaw. Soft occlusion survives a backlit reversal.
 vec3 scatter=vec3(.072,.019,.012)*key*H((facingLight-.04)/.33);
 float cheek=bell(q,vec2(42.+1.46*warmth,-23.+1.76*mottling),vec2(24.,13.));
 float nose=bell(q,vec2(0.,-36.),vec2(12.,8.));
 float menton=bell(q,vec2(0.,-86.),vec2(18.,12.));
 float foldAO=bell(q,vec2(13.,-40.),vec2(3.74,5.5));
 float softChin=bell(q,vec2(1.,-74.),vec2(17.,5.2));
 softskin+=scatter+vec3(.021,.033,.044)*fill*smoothstep(54.,101.,down);
 softskin*=1.-face*(.094*foldAO+.061*softChin);
 softskin*=1.+face*(vec3(.023,-.069,-.051)*cheek+vec3(.009,-.075,-.039)*nose);
 float thinSkin=C(apple+.61*nose+.47*upperJaw);
 float flushSkin=face*thinSkin*detail;
 softskin*=1.+vec3(.041,.071,.064)*warmth*detail
   +(.036*grain*detail+.052*pores*micro+.044*mottling*detail);
 softskin*=1.+vec3(.043,-.067,-.079)*flushSkin*(.41+warmth+1.41*mottling+.48*pinchF);
 // A plane turning toward the lower lip catches less sky than the cheek.
 float hollowJ=bell(q,vec2(46.,-46.),vec2(16.,17.));
 softskin*=1.-face*(.04+.047*mouth)*hollowJ;
 float jawCurveF=down-71.4+.37*q.x+.0067*(q.x-34.)*(q.x-34.);
 float masseterF=smoothstep(-3.,12.,jawCurveF)*H((q.x-42.)/22.);
 float jawTurnF=smoothstep(12.,39.,local.z);
 softskin*=1.-vec3(.114,.147,.121)*masseterF*jawTurnF*(.63+.31*pinchF+.36*mouth);
 float malarF=bell(q,vec2(31.,-20.4),vec2(16.,7.9));
 softskin+=key*malarF*face*vec3(.054,.023,.011)*pinchF;
 vec3 wash=base*shadeTint;
 vec3 deep=wash*vec3(.812,.706,.763);
 vec3 inkTone=vec3(.15,.078,.137)*(.53*fill+.47*key);
 vec3 lit=base*softskin;
 float oil=C(.14+cheek*.43+.47*menton+.87*nose+.56*bell(q,vec2(1.,9.),vec2(16.,22.)));
 float brokenOil=C(oil*(.89+.42*mottling*detail+.38*warmth));
 float shineSkin=(.061*powc(spec,11.)+.071*powc(spec,63.))*brokenOil;
 lit+=key*shineSkin*(1.+pores*.77*micro+grain*.4*detail)*face;
 lit+=fill*.039*powc(1.-facing,2.8);
 // Forelock projection: unequal, sharp sweeping tufts; the shadow follows
 // head orientation and has secondary motion from the wind controls.
 float sf=p.x+10.*headLight.x+1.18*wind*sin(.041*p.x+2.*clock);
 float hline=29.+.052*sf-12.*abs(fract((sf+.29*p.y)/24.)-.5)*2.;
 #if defined(SIX)
 hline=29.-17.*max(0.,1.-abs(sf-1.+.27*p.y)/12.)
         -16.*max(0.,1.-abs(sf+34.+.4*p.y)/15.)
         -15.*max(0.,1.-abs(sf-44.-.23*p.y)/13.);
 #elif defined(CURSE)
 hline=45.+.14*abs(sf)+2.2*sin(.32*sf)+1.4*sin(.61*sf);
 #elif defined(VESSEL)
 hline=38.+.14*abs(sf)-8.7*H((sf+9.)/11.)+2.9*sin(.43*sf);
 #elif defined(BLOND)
 hline=38.-12.*H((sf+31.)/16.)+11.*H((sf-32.)/24.)+2.1*sin(.2*sf);
 #elif defined(BOB)
 hline=39.-14.*H((sf+8.)/13.)-19.*H((sf-32.)/12.)-16.*smoothstep(32.,58.,abs(sf));
 #elif defined(RAVEN)
 hline=29.-13.*H((sf-11.+.34*p.y)/7.)-19.*H((sf+33.-.26*p.y)/12.)-11.*H((sf-41.)/8.);
 #elif defined(SHRINE)
 hline=25.+6.*sin(sf*.14)+3.3*sin(sf*.31)-11.*smoothstep(36.,60.,abs(sf));
 #endif
 float wrap=-27.+11.*max(0.,1.-q.x/29.)+20.*smoothstep(40.,79.,q.x);
 #ifdef SIX
 wrap+=reveal*42.*smoothstep(-27.,32.,p.x);
 #endif
 float hood=smoothstep(-4.7,3.8,p.y-mix(hline,wrap,blindfold));
 float dip=abs(D.x);
 float upper=step(.1,D.x);
 float lidU=D.z;
 float arch=sin(3.14159*lidU);
 float corner=(1.-smoothstep(.04,.62,lidU))*(1.-shut);
 float socket=upper*dip*(1.-smoothstep(-1.,4.4,D.y-1.42-5.5*corner-1.31*arch));
 float socketB=bell(q,vec2(11.,2.5),vec2(4.21,6.17));
 socket=max(socket,socketB*(1.-shut));
 float lidShadow=C(hood*.76+socket*.79)*face;
 lit=mix(lit,mix(wash,deep,.52*shadow+.15),lidShadow);
 float orbital=bell(q,vec2(32.,5.),vec2(27.,9.));
 float strain=C(anger*.43+pain*.46+.35*pinchF);
 float orbitalLow=bell(q,vec2(33.,-9.7),vec2(19.,3.97));
 lit*=1.-vec3(.055,.103,.078)*orbital*face;
 lit*=1.-vec3(.1,.13,.072)*orbitalLow*face*(.35+strain);
 float crease=nib(D.y-(4.24+3.89*arch+7.74*shut),.378*arch);
 #ifdef SIX
 if(clock>=51.&&clock<52.165){
   lit*=1.-vec3(.051,.114,.088)*face*(.46+.54*shut);
   float cvF=4.24+3.89*arch+7.74*shut+.23*sin(11.65*lidU);
   crease=nib(D.y-cvF,.281*arch);
   float secondF=H((D.y-cvF-.83)/.239);
   float depthF=H((D.y-cvF)/1.641);
   lit*=1.-upper*face*dip*(.11*depthF+.063*secondF)*arch;
   crease*=.811+.119*sin(33.*lidU);
 }
 #endif
 lit=mix(lit,inkTone,.46*crease*upper*dip*(1.-.68*shut));
 // The lower shelf has thickness. The blush sits on its inside, while
 // the interrupted reflection follows the outward-facing wet edge.
 float shelfF=dip*(1.-upper)*arch*face;
 float underF=D.y-.91-.39*arch-.21*pinchF;
 float shortF=H((lidU-.35-.13*headLight.x*sign(p.x))/.14)+.43*H((lidU-.77)/.062);
 float waterline=nib(underF,.29)*shelfF;
 lit*=1.-vec3(.071,.184,.126)*shelfF*H((underF+.64)/1.27);
 lit*=1.-vec3(.068,.147,.096)*shelfF*H((underF-3.06-.62*arch)/2.31)*(.61+.65*strain);
 lit+=key*shelfF*.047*H((underF-1.21)/1.01);
 lit+=key*waterline*vec3(.194,.164,.141)*(.26+shortF);
 #ifdef SIX
 if(clock>=51.&&clock<52.165){
   float wF=noise(vec2(77.*lidU,1.+.461*D.y));
   float waterF=smoothstep(.167,.682,wF)*H((underF+.186+.13*wF)/.181);
   lit+=shelfF*vec3(.43,.438,.492)*(.23+.77*shortF)*waterF;
   lit+=vec3(.23,.351,.417)*shelfF*H((underF-.28)/.253)*H((lidU-.42)/.157)*wF;
   lit*=1.-shelfF*H((underF-1.81)/.314)*(.174+.028*wF);
 }
 #endif
 #ifdef BLOND
 if(clock>=57.&&clock<59.25){
   float fN=H((p.y-17.)/8.6)*face;
   float wrinkleN=nib(p.x+8.+.057*(p.y-16.)+.014*(p.y-16.)*(p.y-16.),.54);
   lit*=1.-(.45*wrinkleN+.14*H((p.x+13.)/5.7))*pain*fN;
 }
 #endif
 // Contract the inner brow pad and roll into the shadow of the upper lid.
 float knitted=bell(q,vec2(9.+.071*p.y,12.),vec2(6.,8.));
 lit*=1.-.17*face*knitted*pinchF;
 float rootShadow=nib(q.x-5.41-.19*(p.y-10.),.39*H((p.y-9.)/6.1));
 lit=mix(lit,inkTone,.36*face*pinchF*rootShadow);
 float lidRoll=upper*dip*face*arch;
 lit*=1.-vec3(.052,.129,.101)*lidRoll*H((D.y-2.33)/2.19);
 lit+=key*.058*lidRoll*H((D.y-4.28-1.39*arch)/1.46);
 float eyeBag=nib(D.y-3.92+1.01*sin(lidU*5.),.35*arch)*dip*(1.-upper);
 lit=mix(lit,deep,(.19+.53*strain)*eyeBag);
 float hatch=powc(.5+.5*cos(1.88*p.x+.99*p.y+1.37*warmth+.57*mottling),11.)*detail;
 hatch*=C(.65+warmth+.66*mottling);
 lit*=1.+vec3(.016,-.215,-.143)*cheek*(.07+blush*(.533+.186*hatch+.17*warmth+.14*mottling)+.17*joy);
 #ifdef BLOND
 // Long angled lower orbital folds, glabella and masseter of the older face.
 float furrow=nib(q.x-3.7-.09*(p.y-10.),.41*H((p.y-13.)/9.));
 float sunken=H((p.y+13.-.17*(q.x-36.))/2.4)*H((q.x-34.)/16.);
 float planeCut=H((q.x-42.-.51*(p.y+48.))/4.5)*H((p.y+43.)/18.);
 float beard=smoothstep(47.,81.,down)*smoothstep(18.,34.,q.x);
 lit*=1.-face*(.26*furrow+.13*sunken+.079*planeCut+(.046+.07*grain*detail)*beard);
 #elif defined(RAVEN)
 float hollow=bell(q,vec2(32.,-13.),vec2(15.,5.3));
 float taper=H((q.x-31.)/17.);
 float arc=nib(p.y+14.-.0087*(q.x-26.)*(q.x-26.),.5*taper);
 lit=mix(lit,vec3(.47,.34,.43)*fill,face*(.21*hollow+.29*arc));
 #elif defined(BOB)
 // Rose and umber powder fade outwards from the outside corner.
 float shadowRose=bell(q,vec2(46.,10.),vec2(16.,5.7));
 lit*=1.-face*(vec3(.055,.19,.164)*shadowRose+vec3(.012,.053,.029)*cheek);
 lit+=key*face*.053*bell(q,vec2(42.,-16.),vec2(8.4,3.2));
 #elif defined(VESSEL)
 // A few close-up flecks in a warm complexion. No time-varying hash.
 float fleck=smoothstep(.825,.986,noise(uv*.691+92.));
 lit*=1.-vec3(.127,.191,.217)*detail*fleck*(cheek+.56*nose);
 #endif
 // The triangular cast of the bridge falls on the side away from the key.
 // Keep the two small ink accents on the shaded rim of each nostril.
 float s=sign(-headLight.x)*p.x;
 float bridgeAxis=1.31-.026*(p.y+23.);
 float ridge=1.27+.212*down;
 float bridgeDist=max(max(bridgeAxis-s,s-ridge),max(p.y-4.,-p.y-41.53+.23*q.x));
 float featherN=1.42+2.29*smoothstep(23.,41.,down)+.48*mm;
 float bridge=1.-smoothstep(-featherN,featherN,bridgeDist);
 float baseDist=max(abs(p.y+41.43-.135*q.x)-1.02-.92*H(q.x/3.7),q.x-8.1);
 float noseShadow=1.-smoothstep(-.85-.34*mm,.89+.34*mm,baseDist);
 float nostrilX=(q.x-7.36)/3.23;
 float floorN=p.y+40.02-1.22*nostrilX+.46*nostrilX*nostrilX+.13*pulseSide;
 float nostril=nib(floorN,.87*powc(1.-abs(nostrilX),.63));
 float wingAO=H(floorN/1.56)*H(nostrilX/.83);
 lit*=1.-face*wingAO*vec3(.26,.37,.33);
 lit+=key*.062*face*H((floorN+1.07)/.47)*H((nostrilX-.36)/.51);
 lit=mix(lit,mix(wash,deep,.59*shadow),face*bridge*.217*smoothstep(.075,.38,abs(headLight.x)));
 lit=mix(lit,mix(wash,deep,.49),face*noseShadow*.39);
 lit=mix(lit,inkTone,face*nostril*.69);
 float nasalCast=bell(p,vec2(-headLight.x*3.41,-42.71-1.76*headLight.y),vec2(8.11,3.87));
 float philtrumF=bell(p,vec2(-headLight.x*1.84,-51.32),vec2(3.91,6.16));
 lit*=1.-vec3(.131,.184,.149)*face*(nasalCast+.57*philtrumF);
 float glint=bell(vec2(s,p.y),vec2(-1.46,-36.3),vec2(1.71,.76));
 lit+=key*.106*face*glint*(1.+.53*grain*detail);
 float gliss=H((s+1.39+.24*warmth+.031*(p.y+25.))/1.53)*H((p.y+21.)/13.);
 lit+=key*.067*face*gliss*(.89+.67*mottling*detail);
 float alar=H((q.x-9.76+.029*(p.y+39.)*(p.y+39.))/.74)*H((p.y+39.)/3.3);
 lit*=1.-.127*face*alar;
 float dent=nib(q.x-5.01+.14*(p.y-8.),.46*H((p.y-8.)/5.47))*C(anger);
 #ifdef VESSEL
 if(clock>=87.&&clock<90.){
    dent*=.17;
    float rightR=step(0.,p.x);
    vec2 R=vec2(abs(p.x),p.y-9.1-2.66*rightR);
    float lineR=R.x-5.64-.081*R.y-.018*R.y*R.y;
    float rollR=H(R.y/(5.3+2.3*rightR))*C(anger)*face;
    lit*=1.-rollR*(.153*H(lineR/.96)+.184*H((lineR+.216)/.36));
    lit+=rollR*key*.09*H((lineR-1.42)/1.23);
 }
 #endif
 lit=mix(lit,inkTone,.64*face*dent);

 // Lip silhouette: keep the rest stroke tapered, smooth and asymmetric.
 // Mouth opening uncovers layered enamel, throat, tongue and a lower
 // shadow which travels with the jaw as it rotates down.
 float talk=C(mouth);
 #ifdef VESSEL
 // The two sprints load the bite before the shoulder. Release the
 // masseter off the score, not once per frame of the exposed teeth.
 float sprintF=max(step(39.,clock)*(1.-step(48.,clock)),step(90.,clock)*(1.-step(99.,clock)));
 float steelF=sprintF*C(anger*1.27)*(1.-.843*smoothstep(.47,.665,talk));
 #endif
 float wide=18.6+joy*3.82+talk*4.65;
 #if defined(CURSE)
 float snarl=smoothstep(.045,.615,joy);
 wide=19.1+11.6*snarl+3.35*talk;
 #elif defined(VESSEL)
 wide=18.9+9.66*C(joy)+3.4*talk+steelF*3.7;
 #endif
 float photo=smoothstep(106.51,107.27,clock)*(1.-smoothstep(109.432,109.5,clock));
 #if defined(BOB)
 wide+=photo*1.62;
 #elif defined(SIX)
 wide+=photo*4.28;
 if(clock>=55.095&&clock<56.392)wide-=2.17+3.6*talk;
 #endif
 float x=p.x/wide;
 float u=min(1.,abs(x));
 float amp=1.-u*u;
 float smirk=(joy*5.17-anger*2.14)*(u*u-.23)+joy*(1.93*x+1.71*x*x*x);
 #ifdef RAVEN
 smirk-=1.31*u*u;
 #elif defined(BLOND)
 smirk-=.97*u*u+.33*x;
 if(clock>=59.25&&clock<66.)smirk+=joy*(5.83*u*u-1.71+.61*x-.77*x*x*x);
 if(clock>=57.&&clock<59.25)
   smirk-=(3.98*u*u-.911*amp-1.17*x+.48*sin(6.1*x+.8))*pain;
 #elif defined(BOB)
 smirk+=1.33*x*u+.84*u*u;
 #elif defined(SHRINE)
 smirk+=.87*u*u-.41*x;
 #endif
 float lip=p.y+63.1-smirk-.249*u*u-.144*sin(3.91*x)-talk*(2.+1.47*amp);
 float opening=talk*(16.4-2.1*joy)*pow(amp,.745);
 #if defined(CURSE)
 // Joy peels the lips back; mouth adds jaw travel independently.
 lip=mix(lip,p.y+65.7-10.8*u*u-2.31*x-talk*4.44,snarl);
 opening=mix(opening,(13.8+8.2*talk)*pow(amp,.91),snarl);
 #elif defined(VESSEL)
 lip+=C(joy)*(1.13-3.67*u*u+1.46*x);
 opening=mix(opening,19.71*talk*pow(amp,.676),C(joy));
 #endif
 #ifdef VESSEL
   lip-=photo*(1.09-4.13*u*u+.96*x);
   lip+=steelF*(1.56*u*u-.84*x-.841*H(x/.325)+.496*sin(4.12*x));
   opening+=steelF*1.526*pow(amp,.51);
   opening+=photo*10.91*talk*pow(amp,.366);
 #elif defined(BOB)
   lip-=photo*(.617-3.06*u*u+1.91*x);
   opening+=photo*7.3*talk*pow(amp,.364);
 #elif defined(SIX)
   opening+=photo*6.9*talk*pow(amp,.53);
 #endif
 // Grief lifts the middle of the vermilion while the corners slacken.
 float grief=C(pain*cry*1.63)*(1.-C(joy*1.37));
 lip+=grief*(6.99*u*u-2.13+.527*sin(x*8.+clock*18.));
 lip+=.12*amp*(H(x/.13)-.53*H((u-.25)/.13))*(1.-talk);
 float heldLip=H((x+.19-.17*faceCue.x)/.43)*(1.-smoothstep(.06,.42,talk));
 opening+=grief*(1.24+9.28*talk)*pow(amp,.71);
 opening*=1.-.34*heldLip*grief;
 #ifdef BOB
 // When the lips peel off the teeth, the raised side goes first.
 opening*=1.+.19*clamp(x,-1.,1.)*C(joy);
 #elif defined(SIX)
 opening*=1.-.18*C(joy)*u*u;
 if(clock>=55.095&&clock<56.392){
  // His jaw drops before the scream. Corners hang *below* the centre;
  // an unweighted crescent reads like a smile even with zero joy.
  float reaction=H((clock-55.449)/.156);
  lip+=u*u*(2.63+4.16*talk)+.53*H(x/.47)-.32*faceCue.x*x+.063*sin(9.2*x+.4*clock);
  opening*=1.06+.23*reaction;
 }
 #endif
 // The two sides of the orbicularis pull at different times. Preserve
 // the contact centre while changing the angular tension at each end.
 lip-=faceCue.w*faceCue.x*clamp(x,-1.,1.)*(.57+.47*pinchF);
 opening*=1.+faceCue.w*.061*faceCue.x*clamp(x,-1.,1.);
 float lower=lip+opening;
 float bound=edgeAA(q.x-wide);
 float pressure=.089+.391*pow(amp,.64)+.156*H((u-.79)/.14);
 pressure*=.91+.13*pinchF+.079*detail*grain;
 float cornerLine=nib(lip-(.61+.69*joy)*smoothstep(.849,1.,u),.471*H((u-.929)/.066));
 float rule=max(nib(lip,pressure),nib(lower,pressure*.86));
 // The vermilion has two separate lobes. Diffuse on the upper pad,
 // pearl on the lower one, broken by narrow local-space lines.
 float cupid=1.13*H((u-.24)/.173)-.63*H(x/.159);
 float upperPad=H((lip-1.22-.46*cupid)/(.62+(2.02+.59*cupid)*amp));
 float rollLip=H((x+.237)/.203)+.87*H((x-.218)/.262);
 float lowerPad=H((lower+(1.89+.56*rollLip)*amp)/(.61+(2.96+.49*rollLip)*amp));
 float pairedLobes=H((lower+2.27+.49*rollLip)/1.61)*rollLip;
 float trace=noise(vec2(p.x*1.67+.21*lower,.44*lower))-.5;
 trace*=micro*(.31+.79*H((lower+1.86)/2.13));
 float dyeWeight=.54;
 vec3 rouge=vec3(.861,.429,.398);
 #ifdef BOB
 dyeWeight=.86;rouge=vec3(.899,.32,.343);
 #elif defined(SHRINE)
 dyeWeight=.72;rouge=vec3(.934,.414,.433);
 #elif defined(CURSE)
 dyeWeight=.47;rouge=vec3(.64,.211,.19);
 #elif defined(SIX)
 dyeWeight=.38;rouge=vec3(.869,.477,.492);
 #endif
 vec3 dye=mix(base,rouge,dyeWeight)*softskin;
 dye*=1.+.067*grain*detail+.058*mottling*detail;
 float pad=face*bound*C(amp*3.13);
 lit=mix(lit,dye*(.837+.108*trace),.83*upperPad*pad);
 float borderLight=nib(lip-(2.58+.93*cupid)*amp,.42+.19*amp);
 lit+=key*pad*borderLight*.072*H(x/.66);
 lit=mix(lit,dye*(1.027+.147*trace*detail),.82*lowerPad*pad);
 lit+=key*.067*pairedLobes*pad;
 lit*=1.-face*bound*vec3(.147,.196,.158)*H((lower+.54)/1.07)*amp;
 float mouthAO=H((q.x-wide+.77)/2.22)*H(lip/2.23);
 lit*=1.-.209*mouthAO*face;
 // Let the cheek envelope the moving corner. Only the middle of this
 // crease survives in shade; no dark point at the end of the lip.
 float dimpleF=q.x-wide-2.3-.43*lip+.117*lip*lip;
 float tensionF=C(.23+.68*joy+.37*pinchF+.33*mouth+.17*pulseSide);
 float pocketF=H((lip-.53)/4.6)*face*tensionF;
 lit*=1.-pocketF*(.139*H(dimpleF/2.41)+.066*nib(dimpleF,.43));
 float lipPearl=H((lower+(2.34+.61*rollLip)*amp+.37*trace-.34*x)/.67);
 float lipShine=H((x+.266)/.068)+.573*H((x+.131)/.035)+.73*H((x-.063)/.089);
 #ifdef SHRINE
   lipShine+=.97*H((x-.33)/.124);
 #endif
 lipShine*=.81+.41*smoothstep(-.29,.31,trace);
 lit+=key*(.119+.172*dyeWeight)*pad*lipPearl*lipShine*(1.+.57*trace*detail);
 float inside=bound*edgeAA(max(lip,-lower));
 vec3 throat=mix(inkTone,vec3(.31,.068,.122)*key,.68);
 throat*=.59+.36*C((-lip+1.)/9.);
 throat+=vec3(.126,.021,.034)*key*H((lower-7.)/5.3)*H((u-.57)/.32);
 // The throat and tongue sit behind the moving lip. Their apparent
 // position depends on the lens angle, unlike the edge of the lip.
 float depthF=smoothstep(3.,18.,opening);
 float tongueX=x-.29*depthF*headView.x;
 float tongueY=lower-3.9*depthF*headView.y;
 #ifdef VESSEL
   tongueX+=.113*photo;
   tongueY-=photo*(.62+2.79*x+.535*sin(12.*clock));
 #elif defined(BOB)
   tongueX-=.21*photo;
   tongueY+=photo*(1.32+1.18*x);
 #endif
 float tongueLine=tongueY-4.76-(.104+.091*photo)*opening+3.2*tongueX*tongueX+.93*cos(5.8*tongueX)+.94*tongueX;
 float rearF=H((x+.52*headLight.x)/.51)*H((lower-.37*opening)/(.42+.23*opening));
 throat*=1.-.48*rearF;
 throat*=1.-.27*smoothstep(.56,.96,u);
 float tongue=(1.-smoothstep(-.53-mm*.46,.53+mm*.46,tongueLine))*smoothstep(2.2,7.1,opening);
 vec3 flesh=mix(vec3(.624,.155,.267),vec3(.879,.386,.43),H((tongueLine+2.)/3.84))*key;
 flesh*=1.-.18*H((tongueX-.046)/.119)-.27*u*u-.19*H(lower/1.37);
 flesh+=vec3(.047,.018,.019)*key*H((tongueLine+1.63)/1.9)*H((x-.32)/.31);
 flesh+=key*.129*H((tongueLine+.85)/.65)*H((x+.42)/.23);
 flesh+=key*vec3(.137,.057,.041)*H((tongueLine+2.27)/1.64)*H((x-.24)/.31);
 flesh*=1.-.23*smoothstep(.54,.94,u)-.17*H((tongueLine+.33)/.96);
 flesh+=key*.141*nib(tongueLine+1.23+.31*grain,.31)*H((x-.22)/.17)*detail;
 throat=mix(throat,flesh,.92*tongue);
 float toothPhaseF=x*(3.17+.89*u*u)-.11-.026*lip*x;
 float ridgeToothF=2.*abs(fract(toothPhaseF)-.5);
 float chipF=smoothstep(.19,.75,talk)*detail*(.49*powc(ridgeToothF,5.)-.19*sin(7.88*x));
 float grin=edgeAA(-lip-(2.17+2.7*max(0.,joy))*(1.-.51*u)+chipF);
 #ifdef VESSEL
 grin=edgeAA(-lip-(2.17+4.12*C(joy)+2.38*grief*talk)*(1.-.69*u*u)+chipF);
 #endif
 #ifdef SIX
 grin=max(grin,photo*edgeAA(1.65+.41*x+.537*u*u-lower));
 #endif
 vec3 enamel=mix(vec3(.782,.737,.833)*fill,vec3(1.,.978,.982)*key,1.-.74*shadow);
 // One enamel read at distance. In a close-up only, shallow seams
 // pick up the shade of the upper lip and turn back at the rear teeth.
 float seamTooth=powc(ridgeToothF,7.)*detail*smoothstep(.05,.49,talk);
 enamel*=1.-.34*u*u-.221*H(lip/1.23)-.126*seamTooth-.116*photo*H((lip-.98)/4.39);
 enamel+=key*.053*H((lip+2.03)/.66)*H((x+.15)/.71);
 float occludedF=smoothstep(.68,.96,u)*(.6+.29*abs(headLight.x));
 #ifdef VESSEL
 if(clock>=68.228&&clock<71.47){
   float wetTooth=H((lip+2.64+.16*sin(18.*x))/.591)*H((x+.177)/.249);
   enamel=mix(enamel,vec3(.924,.843,.797)*key,.321);
   enamel*=1.-.26*H((lip+.31)/1.79)-.072*seamTooth-.128*u*u;
   enamel+=vec3(.141,.127,.116)*key*wetTooth;
   float softTongue=H((tongueLine+2.11)/2.69)*H((tongueX-.171)/.47);
   throat*=1.-.097*tongue*H((tongueLine+4.71)/4.81);
   throat+=vec3(.202,.159,.164)*softTongue*smoothstep(.4,.9,noise(p*vec2(.319,1.21)))*detail;
 }
 #endif
 throat=mix(throat,enamel,grin*smoothstep(.121,.293,talk)*(1.-occludedF));
 #ifdef VESSEL
 // Interlocking arcs. Their back corners fall out of light, and the
 // seams stop well before the gum line instead of forming a grille.
 float seamY=lip+min(opening*.579,4.371)+.295*sin(x*16.+.13)-.289*u*u;
 float toothK=1.-smoothstep(.82,.984,u);
 float biteArc=nib(seamY,.371+.179*u)*toothK;
 float enamelCut=.4*nib(seamY+.296*sin(36.*x),.36)*H((u-.764)/.127);
 float joinF=powc(ridgeToothF,17.)*detail*H(seamY/1.613);
 vec3 nearTeeth=enamel*mix(.82,1.08,smoothstep(-1.6,.15,seamY));
 nearTeeth*=1.-.262*H(lower/.937)-.096*joinF-(.162+.287*smoothstep(.13,.65,u))*biteArc-enamelCut;
 nearTeeth=mix(nearTeeth,vec3(.861,.831,.796)*key,.132*H(x/.529));
 nearTeeth+=key*.092*H((seamY-.873)/.589)*H((x+.27)/.274);
 if((clock>=45.&&clock<46.375)||(clock>=96.&&clock<96.711)){
   float off=seamY-.115*sin(x*16.+.13)+.093*sin(34.*x)-.137*x*H((x+.46)/.18);
   float strainY=yujiAct.y;
   float shutY=.193+.189*(1.-strainY)+.286*smoothstep(.31,.91,u);
   float gapY=nib(off,shutY)*toothK;
   float rimY=H((u-.236)/.482)*H((off-.822)/1.127);
   nearTeeth=mix(nearTeeth,vec3(.942,.868,.836)*key,.411+.22*rimY);
   nearTeeth*=(1.-.34*u*u-.144*joinF-.347*H(lower/1.11)-.363*H(lip/1.637));
   nearTeeth=mix(nearTeeth,vec3(.197,.083,.122),C((.47+.42*u)*gapY+.113*toothK*H(off/.851)));
   nearTeeth+=vec3(.13,.072,.043)*H((off-1.067)/.58)*H((x+.23)/.17);
 }
 throat=mix(throat,nearTeeth,steelF*smoothstep(.081,.297,talk)*(1.-.655*occludedF));
 #endif
 #ifdef CURSE
 // The two offset rows follow the lip arcs. Teeth compress into the
 // corners and the canine tips reach past the central biting edge.
 vec3 bite=vec3(.103,.046,.087);
 for(int row=0;row<2;row++){
   float b=float(row);
   float phase=x*(4.48+u*u)+b*.48+mix(lip,lower,b)*x*.057;
   float fang=H((abs(floor(phase)+.5)-3.5)/.27);
   float cusp=2.*abs(fract(phase)-.5);
   float size=(6.61-2.29*b+1.33*fang)*pow(amp,.66);
   float depth=mix(-lip,lower,b);
   float join=max(depth-size*(1.-(.097+.54*fang)*cusp*cusp),3.2*(cusp-.902));
   vec3 tooth=enamel*(1.-.09*b-.07*u*u-.09*H(depth/1.6)-.117*cusp*cusp);
   tooth+=key*.064*H((depth-2.91)/.76)*H(cusp/.49);
   bite=mix(bite,tooth,edgeAA(join));
 }
 throat=mix(throat,bite,snarl);
 pressure+=.48*snarl;
 rule=max(nib(lip,pressure),nib(lower,pressure*.83));
 #endif
 lit=mix(lit,throat,face*inside);
 #ifdef VESSEL
 if(sprintF>.5)lit=mix(lit,lit*vec3(1.05,.91,.904),.317*face*pad);
 #endif
 vec3 sealed=mix(inkTone,vec3(.41,.113,.149)*mix(fill,key,.62),.4*(1.-talk));
 float lineTone=face*bound*max(rule,cornerLine)*(.93-.139*H((x+.24)/.23));
 #ifdef SIX
   lineTone*=1.-.88*smoothstep(.818,1.011,u);
 #endif
 #ifdef SHRINE
   lineTone*=1.-.843*cheekLoad*H((x-.024)/.474);
   lineTone*=1.-.51*cheekLoad;
   lineTone*=1.-.95*cheekLoad*smoothstep(.39,.89,u);
   lit=mix(lit,dye*1.047,cheekLoad*pad*(.44*lowerPad+.16*upperPad));
   lit+=key*.191*pad*cheekLoad*H((x-.31)/.19)*H((lower+2.03)/.64);
 #endif
 #ifdef VESSEL
 if((clock>=45.&&clock<46.375)||(clock>=96.&&clock<96.711)){
   float bottomInk=H((lower-.21)/1.45)*H((x+.176)/.576);
   lineTone*=1.-.694*bottomInk-.182*H((x-.369)/.27);
   lit+=key*.12*H((lower+2.17)/.398)*H((x+.32)/.149)*face*bound;
 }
 #endif
 lit=mix(lit,sealed,lineTone);
 float chinLine=H((lower+8.13-.71*x)/1.74)*H((p.x+1.5)/7.64);
 lit=mix(lit,mix(wash,deep,.48),.43*face*chinLine);
 #ifdef CURSE
 // Fold both halves in head space. Model the forehead crest from
 // key_fuga: a floating bead, reverse hooks and two pointed fangs.
 vec3 sumi=vec3(.083,.048,.094)*(.68*key+.32*fill)+.013*grain*detail+.071*shineSkin;
 float bead=edgeAA(length(vec2(q.x, .84*(p.y-44.)))-2.72);
 float hookT=C((p.y-33.)/18.);
 float hookX=18.6-7.45*sin(hookT*2.99)-3.58*hookT;
 float hook=nib(q.x-hookX,2.21*(1.-pow(hookT,4.)))*edgeAA(33.-p.y);
 float wing=C((q.x-6.3)/14.51);
 hook=max(hook,nib(p.y-35.2+4.19*wing-2.04*wing*wing,2.26*pow(4.*wing*(1.-wing),.68)));
 float fangT=C((p.y-20.7)/17.87);
 float spike=nib(q.x-3.34-6.1*fangT*fangT,2.7*pow(4.*fangT*(1.-fangT),.78));
 float seal=max(max(spike,hook),bead);
 float r=C(q.x/23.);
 float bridgeInk=nib(p.y+19.55+5.04*smoothstep(.0,.61,r)-6.27*powc((r-.60)/.40,1.82),
                    (1.44+.97*sin(2.92*r))*(1.-smoothstep(.59,1.,r)));
 float chinT=C((-p.y-83.)/20.);
 float chin=nib(p.x+1.2*sin(3.64*chinT),1.75*pow(4.*chinT*(1.-chinT),.52));
 // Two notched bands at the temples wrap behind the cheek plane.
 float scales=0.;
 for(int i=0;i<2;i++){
   float j=float(i);
   vec2 v0=(q-vec2(49.1-4.7*j,-38.8-15.53*j))/(1.-.099*j);
   float a=C(v0.x/26.);
   float hi=3.26+4.77*(1.-smoothstep(.0,.41,a))-3.2*a*a;
   float lo=-6.33+4.01*a+2.37*a*a;
   float notch=8.16-.36*v0.y-1.17*abs(v0.y-.19);
   scales=max(scales,edgeAA(max(max(v0.y-hi,lo-v0.y),max(notch-v0.x,v0.x-26.))));
 }
 vec3 bare=lit;
 lit=mix(lit,sumi,max(max(seal,bridgeInk),max(chin,scales)));
 // Secondary eyes are drawn directly in the deforming cheek coordinates.
 // The aperture closes over a fixed iris, so neither gaze nor blink
 // squashes the pupil. Gaze uses the same units as the primary eye.
 float z=(q.x-41.4)/16.7;
 float arch2=C(1.-z*z);
 float baseline=p.y+21.08-5.31*z-1.57*z*z;
 float top2=baseline-3.97*extra*arch2;
 float low2=baseline+3.36*extra*arch2;
 float aperture=edgeAA(max(max(top2,-low2),16.7*(abs(z)-1.)))*smoothstep(.0,.046,extra);
 vec2 pupil2=vec2((q.x-41.7)*sign(p.x),p.y+20.54)-.57*gaze;
 float rad2=length(pupil2);
 vec3 ruby=mix(vec3(.67,.016,.094),vec3(1.,.092,.131),C(.52-.12*pupil2.y));
 ruby*=1.-.28*smoothstep(-2.,2.7,pupil2.y)+.132*cos(rad2*4.1)*detail;
 ruby+=vec3(.25,.081,.031)*H((rad2-3.56)/.47)*H((pupil2.y+2.7)/2.21);
 ruby=mix(ruby,sumi,edgeAA(length(pupil2*vec2(2.82,.914))-3.78));
 ruby=mix(ruby,sumi,1.-edgeAA(rad2-4.17));
 ruby=mix(ruby,vec3(1.,.886,.833),edgeAA(length(pupil2-vec2(-1.41,1.45))-.53));
 vec3 sclera2=mix(vec3(1.,.948,.893),vec3(.56,.403,.466),edgeAA(-top2-2.1));
 vec3 eye2=mix(sclera2*softskin,ruby,edgeAA(rad2-5.15));
 lit=mix(lit,eye2,aperture);
 float lids2=max(nib(top2,1.19*pow(arch2,.48)),nib(low2,.55*arch2));
 float crease2=nib(baseline+7.14+1.9*z,.48*arch2);
 lit=mix(lit,sumi,max(lids2,.72*crease2));
 // Broken dry strokes are filtered out at long shot distances.
 float inkDetail=1.-smoothstep(.59,1.94,fwidth(p.x));
 float hairline=.5+.5*cos(3.31*q.x+.87*p.y+.46*sin(q.x*2.91));
 float hatch2=hairline*hairline*arch2*H((low2+1.75)/1.74)*edgeAA(low2);
 float socketInk=hairline*hairline*dip*(1.-upper)*H((D.y-2.25)/2.64)*arch;
 float mouthFold=q.x-wide-2.54+.055*(p.y+56.)*(p.y+56.);
 float dimple=nib(mouthFold,.76*H((p.y+56.)/7.1))*snarl;
 float grinHatch=H((mouthFold-4.08)/4.37)*H((p.y+61.)/7.54)*snarl;
 lit=mix(lit,sumi,C(dimple+inkDetail*(hatch2+.74*socketInk+grinHatch*hairline)));
 lit=mix(bare,lit,face*(1.-vanish));
 #elif defined(VESSEL)
 // Yuji's two tapered, closed-eye scars.
 float scarX=C((q.x-41.2)/16.);
 float scarY=C((q.x-48.1)/9.2);
 float slash=nib(p.y+17.87-2.87*scarX-5.22*scarX*scarX,4.42*scarX*(1.-scarX));
 float echo=nib(p.y+20.17-4.73*scarY,2.94*scarY*(1.-scarY));
 float raised=nib(p.y+19.23-2.87*scarX-5.22*scarX*scarX,2.53*scarX*(1.-scarX));
 lit+=key*.104*face*raised;
 lit=mix(lit,inkTone,.862*face*max(slash,echo));
 if(sprintF>.0){
   float grooveV=p.y+12.41-.0092*(q.x-31.)*(q.x-31.)+.037*(q.x-27.);
   float underV=H((q.x-30.)/17.);
   float covV=underV*nib(grooveV,.529*H((q.x-24.)/14.));
   float spanV=H((q.x-20.)/8.)*H((p.y+15.)/4.61);
   float stressV=powc(.51+.49*cos(p.x*1.85+p.y*.895),7.)*spanV;
   float dartV=q.x-6.+.261*(p.y-13.)-.027*(p.y-13.)*(p.y-13.);
   float pinV=nib(dartV,.57*H((p.y-12.)/5.9));
   float muscleV=q.x-41.8-.348*(p.y+56.)+.0061*(p.y+57.)*(p.y+57.);
   float drawV=H((p.y+53.)/18.);
   float foldV=H((q.x-24.1+.039*(p.y+63.)*(p.y+63.))/1.04)*H((p.y+63.)/5.3);
   lit*=1.-face*(.217*underV*H((grooveV-2.44)/4.13)+.164*spanV+.163*stressV*detail+.291*pinV);
   lit+=face*key*(.113*underV*H((grooveV+.929)/1.22)+.11*H((dartV-1.21)/.89)*H((p.y-14.)/5.48));
   lit=mix(lit,inkTone,.573*face*covV);
   lit*=1.-steelF*face*(.16*H(muscleV/6.1)*drawV+.317*foldV);
   lit+=steelF*face*rim*.086*H((muscleV-6.)/3.39)*drawV;
 }

 #endif
 #ifdef SHRINE
 // Hue, channel shadow and the narrow highlight follow the modeled scar.
 float channel=p.y+20.+.13*(p.x+41.)+1.24*sin(p.x*.161)+.48*sin(p.x*.33);
 float across=H((p.x+35.)/36.)*face;
 float width=.56+1.16*across+.23*sin(p.x*.7);
 float scar=nib(channel+.27*grain,width);
 float raised=nib(channel+.86*width+.23*grain,.47*width);
 vec3 tissue=base*vec3(.866,.586,.59)*softskin;
 lit=mix(lit,tissue,across*(.21*H(channel/4.15)+.69*scar));
 lit*=1.-.22*across*nib(channel-.54*width,.41);
 lit+=key*across*raised*.153;
 lit+=key*.057*across*nib(channel+.1,.35)*H((p.x+27.)/13.);
 #endif
 float cutPath=p.x+41.8+.21*p.y+.94*sin(.26*p.y)+.75*noise(uv);
 float cutFade=smoothstep(-72.,-54.,p.y)*(1.-smoothstep(-21.,-1.,p.y));
 float cut=H(cutPath/1.66)*cutFade;
 float scratch=H((p.y+36.+.53*(p.x-42.))/.7)*H((p.x-42.)/15.);
 lit=mix(lit,vec3(.39,.031,.09)*key,face*pain*C(cut*.92+scratch+.36*bell(q,vec2(43.,-25.),vec2(12.,15.))));
 float lipWound=face*pain*cutFade*detail;
 lit*=1.-vec3(.091,.164,.137)*lipWound*H((cutPath+1.47)/1.69);
 lit+=vec3(.098,.043,.039)*key*lipWound*H((cutPath-1.63-.29*mottling)/.71)*(.67+warmth);
 // A tear is mostly transmitted skin colour. The view-dependent
 // specular path runs down only one side, bending around the bead.
 float tearline=p.x-37.6-.131*p.y-.92*sin(p.y*.246)-.27*warmth;
 float endY=-8.-cry*(59.+1.35*sin(5.2*clock));
 float wet=smoothstep(.025,.235,cry)*face;
 #ifdef VESSEL
 if(clock>=66.&&clock<72.){
   // Retained at the old incision; surface tension over the salt track
   // breaks again as the head rises. Signed distance is monotone in time.
   float streamY=25.66*smoothstep(68.932,69.231,clock)+5.64*smoothstep(69.224,69.473,clock)
     +21.51*smoothstep(69.417,69.791,clock)+7.16*smoothstep(69.903,70.417,clock)
     +17.89*smoothstep(70.447,71.161,clock)+9.02*smoothstep(71.15,71.324,clock);
   endY=-8.-streamY;
   tearline+=.814*H((p.y+36.6)/1.24)+.691*H((p.y+34.9)/3.12)
     +.154*mottling-.84*smoothstep(54.,74.,-p.y);
   wet*=1.-smoothstep(70.288,71.633,clock)*(
     .381+.274*H((p.y+31.)/7.36)+.229*mottling);
 }
 if(clock>=99.&&clock<106.5){
   // Capillary adhesion at a scar: pool, catch, and release, then only
   // the thin residue remains. A falling bead never climbs with the brow.
   float travelY=19.*smoothstep(99.576,100.729,clock)
          +14.73*smoothstep(100.747,101.016,clock)
          +15.36*smoothstep(101.198,101.771,clock)
          +32.*smoothstep(102.137,103.729,clock)
          +37.7*smoothstep(103.814,104.219,clock);
   endY=-8.-travelY;
   wet=face*smoothstep(99.416,99.87,clock)*(1.-.882*smoothstep(103.841,105.94,clock));
   wet*=1.-smoothstep(102.973,104.279,clock)*(.271+.363*H((p.y+23.)/8.)+.156*mottling);
   tearline+=.883*H((p.y+34.)/4.14)+.991*H((p.y+42.51)/1.43)+.161*mottling;
 }
 #endif
 float tear=smoothstep(endY-2.,endY+2.,p.y)*(1.-smoothstep(-8.,0.,p.y))*wet;
 float carried=1.;
 #ifdef VESSEL
 if(clock>=71.048&&clock<72.){
   carried=1.-smoothstep(71.048,71.172,clock);
   tear*=1.-.36*smoothstep(71.111,71.412,clock);
 }
 #endif
 float beadY=(p.y-endY-.91)/3.06;
 float beadX=tearline/(1.98-.67*smoothstep(-.24,1.1,beadY));
 float drop=length(vec2(beadX,beadY))+3.*(1.-carried);
 float trail=tearline/(1.26+.28*sin(.4*p.y)+.19*mottling);
 float glimmer=.29+.26*sin(.263*p.y+.97*headLight.x)+.19*warmth+.24*H((p.y+26.)/7.3);
 #ifdef VESSEL
 if(clock>=66.&&clock<72.){
   float rackT=noise(vec2(.731*tearline,.392*p.y));
   glimmer*=.422+.747*rackT+.337*H((p.y+29.)/3.02)+.191*H((p.y+17.)/2.);
   glimmer+=.217*H((p.y-endY-1.)/.69);
   trail*=1.+.17*(rackT-.5)+.13*H((p.y+28.)/3.4);
 }
 if(clock>=99.&&clock<106.5)glimmer*=.446+.519*H((p.y+14.)/7.47)+.686*H((p.y+37.)/9.17)+.299*noise(p.xy*.38);
 #endif
 float bevelT=.51+.21*headLight.x-.14*headView.x+.16*sin(.419*p.y);
 float dullT=1.-smoothstep(.4,1.32,drop);
 vec3 waterTint=mix(vec3(.428,.536,.649)*fill,vec3(.817,.923,.998)*key,.49);
 lit*=1.-.187*tear*H((trail+.86)/.53)-.23*wet*H((drop-1.11)/.18);
 lit=mix(lit,waterTint,.192*wet*dullT+.14*tear*H(trail));
 lit+=waterTint*tear*(.104*H(trail)+glimmer*nib(trail-bevelT,.238));
 float crescentT=H((drop-.77)/.192)*C(.31+.65*beadX-.51*beadY);
 vec2 pinT=vec2(beadX-.32-.116*headView.x,beadY-.24-.163*headView.y);
 lit+=wet*vec3(.484,.626,.744)*crescentT;
 lit+=carried*wet*vec3(.714,.826,.937)*H(length(pinT*vec2(3.09,2.58)));
 lit+=wet*vec3(.27,.31,.36)*waterline*H((p.x-36.)/8.);
 float contour=smoothstep(46.,67.,abs(side)*74.);
 float bounce=contour*(1.-smoothstep(.06,.48,facing));
 lit+=rim*bounce*(.076+.093*shadow);
 // Gentle return under the jaw; suppress the tiny lit gap behind the ear.
 float chinBounce=H((down-99.+.59*q.x)/6.1)*smoothstep(58.,81.,down);
 lit+=rim*face*chinBounce*(.038+.046*shadow);
 float earSeat=bell(vec2(q.x,local.z),vec2(72.,19.),vec2(8.,10.))*H((p.y+16.)/23.);
 lit*=1.-vec3(.142,.21,.179)*earSeat;
 // Accents remain legible in silhouette, without flooding the whole face
 // with specular. The final pass strokes the outer silhouette in depth.
 col=lit+shineEdge*.064;
 #if defined(VESSEL) || defined(CURSE)
 // The cropped temple carries around behind the ear. Restrict the
 // comb to that region of the actual head surface, including side shots.
 float occiput=smoothstep(-4.,41.,-local.z);
 float taperN=smoothstep(4.,29.,-local.z-.073*abs(p.x));
 float hairHeight=p.y+20.6+37.4*occiput+3.3*sin(p.x*.069)-2.8*sin(local.z*.267);
 float patternN=(p.x-.73*local.z+.225*p.y);
 float fibreN=powc(.51+.49*sin(patternN*2.26+.52*sin(p.y*.514)+1.7*mottling),5.);
 float bristleN=H((hairHeight+3.)/14.)*fibreN*(.62+.36*cos(.78*p.y+patternN));
 float cropN=C(smoothstep(-11.,29.,hairHeight+5.7*grain+5.7*fibreN)+.49*bristleN)*taperN;
 vec3 violetN=mix(vec3(.111,.061,.133),vec3(.29,.169,.238),.36*soft+.52*stepLight);
 violetN+=key*(.036*grain+.026*fibreN*detail)+rim*(.028+.101*bounce);
 col=mix(col,violetN,.965*cropN);
 col*=1.-.184*occiput*H((hairHeight+6.)/12.);
 float behindN=H((local.z+9.)/15.)*H((p.y+22.)/19.);
 float mastoidN=H((p.y+52.-.21*local.z)/12.)*H((local.z+13.)/37.);
 col*=1.-vec3(.154,.235,.228)*(behindN+.68*mastoidN);
 #endif
 #ifdef CURSE
 if(socketF.w!=0.){
   vec3 offsetF=local-socketF.xyz;
   float fieldF=H(length(offsetF)/24.);
   float ringF=H((length(offsetF)-23.)/5.5);
   float squeezeF=.38*socketF.w;
   col*=1.-vec3(.076,.231,.148)*fieldF*squeezeF;
   col+=squeezeF*(vec3(.112,.084,.049)*ringF*soft+vec3(.131,.029,.024)*fieldF);
 }
 #endif
 float unflush=photo*cheek*face;
 col.gb+=vec2(.049,.038)*unflush;
 col*=1.-photo*face*(.102*bandShadow+.049*smoothstep(.26,.61,shadow));
 vec3 dryF=col;
 { ${model.design?.skinGLSL??''} }
 #ifdef VESSEL
 // The bulging reservoir magnifies the skin but does not turn it into
 // a luminous ribbon. Keep one return on the near side of the meniscus.
 float pooledF=H((lidU-mix(.35,.54,step(0.,p.x)))/.23);
 float catchF=H((lidU-.48-.096*sign(p.x)-.051*headLight.x)/.06);
 float spillF=C(yujiAct.w)*shelfF*pooledF*H((D.y-1.91)/3.12);
 col=mix(col,dryF,spillF*(.49-.32*catchF+.11*mottling));
 #endif
 `,{pose,defs:{...defs,SKIN:1}})
 skin.fragmentShader='uniform vec3 headLight,headView; uniform float blindfold,reveal;\n'+ink+skin.fragmentShader
 const ball=material(model.eye,`
 // Render the iris at a constant physical size through an animated slit;
 // D.w is the closed lid Y for this exact vertex, not an iris UV.
 vec2 center=vec2(31.43*D.z,.77)+gaze;
 #ifdef BLOND
 if(clock>=63.&&clock<66.)center.x-=D.z*(.827-.618*smoothstep(63.794,64.648,clock));
 #endif
 float closureF=eyeClosure(shut,D.z);
 vec2 d=vec2(p.x,mix(p.y,D.w,closureF))-center;
 // Convert the aperture coordinate to millimetres. Use a directional
 // derivative along a constant-u line, so head roll and yaw cancel out.
 vec2 verticalF=vec2(-dFdy(D.x),dFdx(D.x));
 float dyF=dot(verticalF,vec2(dFdx(p.y),dFdy(p.y)));
 float dvF=dot(verticalF,vec2(dFdx(D.y),dFdy(D.y)));
 float gapF=min(27.,abs(dyF)/max(1.e-10,abs(dvF)))*(1.-closureF);
 float browGapF=(1.-D.y)*gapF,lowerGapF=D.y*gapF;
 float sideLightF=D.z*headLight.x;
 float iris=10.42;
 #ifdef WOMAN
 iris=11.61;
 #elif defined(RAVEN)
 iris=9.72;
 #elif defined(BLOND)
 iris=9.48;
 #elif defined(CURSE)
 iris=7.61;
 d.y+=3.15;
 #endif
 // The iris is under a convex clear coat, not painted onto its apex.
 // Displace it fractionally with the view; never squeeze it with the blink.
 vec2 Z=(d+.72*headView.xy)/vec2(iris,iris*1.038);
 // The iris plane tilts with a sideways glance under the clear surface.
 Z.x*=1.+.051*abs(headView.x-.065*gaze.x)+.019*D.z*headView.x;
 #ifdef VESSEL
 if((clock>=45.&&clock<46.375)||(clock>=96.&&clock<96.711)){
   float farEye=smoothstep(.09,.617,-D.z*headView.x);
   Z.x*=1.-.216*farEye;
   Z.x-=.018*farEye;
 }
 #endif
 Z.y+=.018*D.z*Z.x-.016*Z.x*Z.x;
 float rad=length(Z);
 vec2 ray=Z/max(.0001,rad);
 float wave=atan(ray.y,ray.x+1e-6);
 float focus=C(1.16-6.3*fwidth(rad));
 float pit=.37+.008*sin(2.13*clock)-.023*fire-.026*anger+.023*joy;
 pit+=.012*faceCue.y-.016*mouth;
 #ifdef VESSEL
 if(clock>=87.&&clock<90.)pit+=.026*H((clock-89.051)/.17)-.059*smoothstep(89.24,89.76,clock);
 float warning=H((clock-28.792)/.246);
 pit-=.112*warning+.058*smoothstep(28.49,29.,clock)*(1.-smoothstep(29.86,30.,clock));
 #endif
 #ifdef SIX
 pit=.266+.011*sin(1.47*clock)-.031*fire;
 #elif defined(RAVEN)
 pit+=.035;
 #elif defined(SHRINE)
 pit+=.021;
 #endif
 // Alternate crystal slivers on top of the iris bed; analytic LOD avoids
 // sparkle from radial detail in wide shots. Drift only the inlaid rings.
 float zone=C((rad-pit)/(1.-pit));
 float bottom=C(.56-.74*Z.y);
 vec3 pupil=vec3(.037,.038,.079);
 vec3 inside=mix(base,accent,C(.69*bottom+.45*(1.-zone)));
 float ang=wave*.159154943;
 float cells=ang*39.+.107*sin(rad*8.+D.z)+.24*D.z;
 float cuts=abs(fract(cells)-.5);
 float crystal=edgeAA(cuts-(.38-.39*abs(2.*zone-1.)));
 float variation=hash(vec2(floor(cells),27.));
 float shard=crystal*(.36+variation*.69)*focus;
 float dark=nib(fract(ang*23.+.31)-.5,.083*zone);
 inside=mix(inside,accent*1.27,shard*.34);
 inside*=1.-.31*dark*focus;
 // Curving iris fibres and a scalloped collarette. Filter angular detail
 // by ray footprint rather than shimmer at a distance or at the pupil.
 float fine=1.-smoothstep(.007,.039,length(fwidth(ray)));
 vec2 direction=ray+vec2(-ray.y,ray.x)*(.017*sin(8.*wave+rad*7.)+.013*cos(11.*rad));
 float fibres=noise(direction*27.+vec2(5.*zone,-1.4*zone)+9.*D.z)-.5;
 float filaments=noise(direction*61.+ray*3.1*zone+1.87+4.9*D.z)-.5;
 float spoke=sin(wave*59.+1.48*sin(9.*wave+13.*rad)+2.*fibres);
 float scallop=zone-.251+.043*sin(17.*wave)+.035*sin(7.*wave)+.082*fibres;
 float volume=C(4.3*zone*(1.-zone));
 inside*=.808+.18*bottom+.5*fibres*volume*focus+(.66*filaments+.127*spoke)*fine*volume;
 inside+=accent*(.24*H(scallop/.071)*focus+.173*H((zone-.104)/.129));
 inside*=1.-.18*H((scallop-.079)/.041)*focus;
 inside+=accent*(.21+.079*spoke*fine)*bottom*H((rad-.77)/.167);
 #ifdef BOB
 inside+=vec3(.169,.063,.017)*bottom*H((zone-.43)/.31);
 #elif defined(SHRINE)
 inside+=vec3(.21,.069,.137)*H((zone-.47)/.43);
 #elif defined(RAVEN)
 inside+=vec3(.081,.229,.21)*H((rad-.671)/.28)*bottom;
 #elif defined(VESSEL)
 inside+=vec3(.138,.047,.015)*H((zone-.36)/.31);
 float poolF=H((zone-.564-.081*fibres)/.33)*C(.44-.98*Z.y);
 inside+=vec3(.198,.122,.061)*poolF*(.74+.51*focus*fibres);
 #elif defined(BLOND)
 inside+=vec3(.21,.179,.049)*H((zone-.48)/.33)*bottom;
 #endif
 #ifdef SIX
 pupil=mix(vec3(.039,.087,.239),vec3(.112,.298,.593),C(-Z.y*2.93));
 float pulse=.14*clock;
 float facet=edgeAA(abs(fract(ang*17.+.11*sin(wave*5.))-.5)-.167*(1.-zone));
 inside+=vec3(.08,.121,.161)*facet*focus;
 float ring1=nib(rad-.555,.013)*smoothstep(.1,.34,sin(8.*wave+1.1*pulse));
 float ring2=nib(rad-.834,.008)*smoothstep(-.1,.29,cos(5.*wave-1.4*pulse));
 inside=mix(inside,vec3(.84,.982,1.),C(ring1+.72*ring2)*focus);
 float petals=.018*powc(abs(sin(7.*wave+.32)),3.);
 inside=mix(inside,vec3(.91,1.,1.),nib(rad-pit-.055-petals,.016));
 inside=mix(inside,base,nib(rad-pit-.015,.022));
 float outerArc=nib(rad-.693,.012)*smoothstep(.12,.33,cos(7.*wave+pulse));
 float innerArc=nib(rad-.468,.018)*smoothstep(-.38,.15,cos(9.*wave-pulse));
 float spark=nib(fract(11.*ang-.12)-.5,.036)*H((zone-.27)/.32);
 vec3 core=vec3(.87,.996,1.);
 float clouds=H((rad-.71+.053*sin(wave*16.))/.043)*smoothstep(.06,.46,cos(15.*wave+1.6*sin(7.*wave)));
 inside=mix(inside,core,C(.76*innerArc+.62*outerArc+.83*clouds*bottom+.69*spark)*focus);
 inside=mix(inside,core,.68*H(zone/.196));
 inside*=1.-.35*smoothstep(.035,.63,Z.y);
 inside+=fire*vec3(.014,.15,.26)*H((rad-.31)/.49);
 pupil+=fire*.088*accent;
 #endif
 #ifdef CURSE
 float slit=length(Z*vec2(2.61,.716));
 inside+=vec3(.26,.077,.022)*H((slit-.62)/.129)*H(Z.y/.53);
 inside=mix(inside,vec3(.09,.015,.066),edgeAA(slit-.521));
 #else
 inside=mix(inside,pupil,edgeAA(rad-pit));
 #endif
 float frayF=noise(11.*ray+vec2(D.z*12.,1.31))-.5;
 float rimF=rad+.019*frayF*focus+.005*sin(11.*wave+.91*D.z)*focus;
 inside=mix(inside,pupil,.89*smoothstep(.788,.987,rimF));
 inside+=.12*accent*H((rimF-.861)/.067)*bottom*(.78+.63*frayF*focus);
 // Grazing light disappears behind the heavier upper lid. A short
 // contact shadow remains even where the rest of the iris is lit.
 float projectionF=2.31+1.21*headLight.y+1.34*(D.x-.52)*sideLightF;
 float combF=.34*focus*(sin(49.*D.x+2.3*D.z+.58*browGapF)+.52*sin(86.*D.x+.87*browGapF));
 float lidShade=1.-smoothstep(-2.3,3.65,browGapF-projectionF-combF);
 float lashContactF=1.-smoothstep(.07,2.31,browGapF);
 float lowerContactF=1.-smoothstep(.08,1.52,lowerGapF);
 float corner=smoothstep(.55,.991,abs(2.*D.x-1.));
 float canthus=1.-smoothstep(.028,.139,D.x+.024*D.y);
 float bloodF=C(.076*anger+.24*pain+.16*cry);
 vec3 sclera=mix(vec3(.914,.894,.871),vec3(.794,.497,.476),corner*(.46+bloodF));
 sclera=mix(sclera,vec3(.831,.446,.426),.82*canthus);
 float webF=(D.y-.36)*gapF;
 float veinF=webF-1.21*sin(6.*D.x+.81*D.z)-.29*sin(46.*D.x+2.6*D.z);
 float vessel=nib(veinF,.092)+.71*nib(veinF-.39-2.7*D.x,.054);
 sclera*=1.-vec3(.041,.237,.182)*vessel*corner*focus*(.54+bloodF);
 sclera*=1.-.139*lowerContactF-.123*corner-.08*lashContactF;
 sclera*=1.-vec3(.013,.094,.053)*bloodF*H((D.y-.24)/.28);
 // A soft limbus, not an ink ring. Keep the lower reflected band.
 float mixIrisF=1.-smoothstep(.952-.48*fwidth(rad),1.041+.48*fwidth(rad),rimF);
 vec3 pearl=mix(sclera,inside,mixIrisF);
 float litIrisF=C(.65+.27*headLight.z+.23*sideLightF+.14*(2.*D.x-1.)*sideLightF);
 vec3 bounceF=mix(.79*fill,.84*key+.16*fill,.41+.59*litIrisF);
 vec3 shade=mix(bounceF,vec3(.551,.482,.623)*fill,lidShade);
 shade*=1.-.19*lashContactF;
 #ifdef CURSE
 // Keep the narrow upper pair close to the value of the cheek eyes.
 shade=mix(shade,.83*key+.17*fill,.31*(1.-lashContactF));
 #endif
 col=pearl*shade;
 #ifdef SIX
 col=mix(col,inside,edgeAA(rad-.99)*(.261+.49*C(fire)));
 #endif
 #ifdef VESSEL
 if((clock>=39.&&clock<48.)||(clock>=90.&&clock<99.)){
   // High-speed reflection of warm stall lights, cut by the passing posts.
   vec2 lane=Z+.237*headView.xy+.43*gaze/iris+vec2(-.085*D.z,.431);
   float lights=H((lane.y-.26*lane.x+.225*lane.x*lane.x)/.098);
   lights*=H(lane.x/.831)*(.13+.87*smoothstep(.123,.263,fract(3.21*lane.x-2.714*clock)));
   col+=vec3(.526,.289,.106)*lights*(1.-corner)*mixIrisF*focus*litIrisF;
 }
 #endif
 // A curved reflection moves with view and key light; its lower rim
 // scatters into the limbus. The narrow meniscus stays attached to the lid.
 vec2 h=Z+.41*gaze/iris+vec2(.069*D.z,-.017*sideLightF);
 vec2 lightPos=.46*headLight.xy+.37*headView.xy+vec2(-.091,.139);
 vec2 a=h-lightPos;
 a.x-=a.y*.41-.45*a.y*a.y;
 float softbox=edgeAA(length(a*vec2(7.24,6.36))-1.);
 float clearF=smoothstep(.05,1.95,browGapF)*smoothstep(.02,1.42,lowerGapF);
 float strengthF=clearF*(1.-.36*lidShade)*(1.-.49*corner);
 float split=1.-.38*edgeAA(abs(a.x+.036+.16*a.y)-.011)*focus;
 float spot=softbox*split;
 spot=max(spot,edgeAA(length(a-vec2(.186,.127))-.068));
 vec2 secondary=h+.85*lightPos;
 spot=max(spot,.74*edgeAA(length(secondary*vec2(.89,1.45))-.072));
 spot=max(spot,.59*edgeAA(length(secondary+vec2(.128,.052))-.035));
 spot*=strengthF;
 float skyLineF=h.y-.31+.139*h.x*h.x-.17*headView.y;
 float window=H(skyLineF/.187)*H(h.x/1.19)*clearF;
 float tearGleam=H((D.x-.371-.083*headView.x)/.183)+.58*H((D.x-.672)/.054);
 col+=vec3(.153,.181,.229)*window*(.41+.54*lidShade);
 col+=vec3(.129,.139,.148)*nib(skyLineF+.13,.013)*H((h.x-.19)/.61)*strengthF;
 col+=.148*mix(accent,key,.43)*H(length(a)/.386)*strengthF;
 col+=key*.26*nib(lowerGapF-.34,.121)*tearGleam+key*.41*canthus*H((D.y-.296)/.072);
 col=mix(col,vec3(1.,.995,.982),spot*(1.-smoothstep(.81,1.,shut)));
 { ${model.design?.eyeGLSL??''} }
 #if !defined(SIX) && !defined(CURSE)
 // When the key panel disappears behind the lashes the wet cornea can
 // still return a thin, less bright strip of sky at a lower elevation.
 // Actual eye clearance cuts off this reflection too during the blink.
 float clearanceF=browGapF+(h.y-lightPos.y)*iris;
 float reflectedF=1.-smoothstep(.67,3.83,clearanceF);
 vec2 paneF=Z+.28*gaze/iris+vec2(.073*D.z,0.);
 paneF-=vec2(.43*headLight.x+.19*headView.x-.092,.084+.131*headLight.y+.079*headView.y);
 paneF.y-=.31*paneF.x-.21*paneF.x*paneF.x;
 float sliverF=edgeAA(length(paneF*vec2(6.54,10.86))-1.);
 sliverF*=.89-.36*nib(paneF.x+.039,.013)*focus;
 sliverF+=.67*edgeAA(length(paneF-vec2(.178,.049))-.049);
 float passF=(.067+.91*reflectedF)*clearF*(1.-corner)*(.82+.17*litIrisF);
 col+=passF*vec3(.129,.161,.218)*H(length(paneF)/.31);
 col=mix(col,vec3(.903,.963,1.),C(sliverF*passF));
 #endif
 `,{pose,accent:model.iris,defs:{...defs,INK:1}})
 ball.fragmentShader='uniform vec3 headLight,headView;\n'+ink+ball.fragmentShader
 return {skin,ball}
}
