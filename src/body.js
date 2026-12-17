import {T,PI,tau,sin,cos,max,min,abs,sat,ease,vec,v,lerp,mix,group,Quilt,add,ell,wire,shell,alignSleeve,alignLeg,profile} from './math.js'
import {wetFingers} from './wetFingers.js'
import {bearingLight} from './bearing.js'
import {metal,meat,cloth,material,ink} from './surface.js'
import {jawOcclusion,followHead} from './submental.js'
import {acting} from './acting.js'
import {face} from './face.js'
import {tailor} from './nanami.js'
import {mantle} from './ryomen.js'
import {suitPair,schoolCoat,footwear} from './tailor.js'
import {costume,bend,reaction} from './dynamics.js'
const brass=metal('#c59850')
const fold=(p,a,t)=>p.multiply(vec(1+.025*sin(a*9+4*t)+.032*cos(a*4-6*t),1,1+.033*sin(a*8-4*t)))
function fasten(p,x,y,z,size=11){
 const q=group(p,x,y,z)
 ell(q,brass,0,0,0,size,size,size*.46,20)
 add(q,new T.TorusGeometry(size*.77,.9,5,16),metal('#f0d087'),0,0,size*.36)
 const arr=[];for(let j=0;j<16;j++){let r=j*.43;arr.push([r*sin(j*.64),r*cos(.64*j),4])}
 wire(q,metal('#7e5024'),.89,arr,false,16)
 return q
}
// Smooth, contiguous cross sections share the wrist, webs and metacarpals.
// Local +Y = length, +Z = dorsum, +X = radial (before handedness mirror).
const boneLengths=[42,29,24],digitScale=[.958,1,.917,.76]
const handShading=`
 // Use the actual bend coordinate along each finger, not world space, for
 // nail beds and delicate, slightly asymmetric folds on both sides.
 float z=D.z,back=smoothstep(.18,.78,z),palm=smoothstep(.06,.62,-z);
 float x=D.x,y=D.y,thumb=step(4.5,D.w),digit=smoothstep(.1,.9,D.w);
 vec3 shade=vec3(.706,.518,.591)*fill;
 float cel=.49*smoothstep(-.02,.13,e)+.31*smoothstep(-.42,.43,e)+.2*soft;
 if(clock>=57.&&clock<59.25){
   float curlL=.102*sin(D.w*2.178+1.1)+.083*sin(.091*y+.313*D.w);
   float sweepL=smoothstep(-.427,.27,e+curlL);
   cel=.23*cel+.56*sweepL+.21*soft;
 }
 vec3 skin=base*mix(shade,key,cel);
 float nail=0.,nick=0.,tip=0.,white=0.,shineN=0.,line=0.,flush=0.,cavity=0.,lightBand=0.;
 if(digit>.5){
  float d1=y-42.-2.23*x*x+.53*x+.28*sin(D.w*2.57);
  float d2=y-71.+1.61*x*x+.43*sin(D.w*1.83)*x;
  float sideH=H((x-.086*sin(D.w*3.47))/.72);
  float split=1.-.85*H((x+.17)/.33);
  float fib=.42+.41*H((x-.2*sin(D.w*3.1415))/.56)+.17*noise(p*.46);
  float crease1=H(d1/.69)+.48*H((d1+2.1+.73*x)/.51)*H((x-.38)/.57);
  float crease2=.66*H(d2/.72)+.43*H((d2-2.13-.53*x)/.54)*H((x+.46)/.55);
  float bend=crease1+crease2;
  line=sideH*bend*((.31+.23*grip)*back*split+palm*.63+.069)*fib+.19*back*H((y-4.+4.*x*x)/.78)*H(x/.67);
  flush=(.56*H(d1/6.2)+.45*H(d2/4.5)+.82*H((y-89.)/12.)+.57*H(y/8.));
  lightBand=back*(.47*H((d1-3.)/2.)+.39*H((d2+3.)/1.9)+.67*H(y/6.4))*sideH;
  cavity=(.05+.16*grip)*palm*(.78*H(d1/5.)+.61*H(d2/4.)+.38);
  cavity+=.086*(1.-abs(z))*H((y-3.)/27.);
  // Rounded nail root cut into the pad, translucent crescent and a thin
  // free edge. The z test keeps the nail off the underside when curled.
  float ny=(y-85.46+.31*sin(D.w*1.76))/(7.72-.45*cos(2.3*D.w));
  float nx=(x+.039*cos(D.w*2.21)+.031*ny)/(.587+.045*thumb+.028*ny);
  nx*=(1.+.104*ny*ny+.041*ny);
  float corner=.759-.086*ny;
  vec2 rect=abs(vec2(nx,ny+.049*nx*nx))-(1.-corner);
  float plate=length(max(rect,vec2(0)))+min(0.,max(rect.x,rect.y))-corner;
  float aa=clamp(fwidth(plate)*.52,.027,.37);
  float mask=smoothstep(.38,.64,z);
  nail=(1.-smoothstep(-aa,aa,plate))*mask;
  nick=H((plate-.051)/(.069+aa*.224))*mask*(.47-.29*ny);
  tip=smoothstep(.72,.82,ny+.18*nx*nx);
  white=H((ny+1.08)/.47)*H(nx/.63);
  shineN=H((nx+.457+.13*ny)/.108)*H((ny-.17)/.43)*(.39+.61*soft);
 }else{
  float h=p.y;
  float dx=p.x/(.63+.0046*clamp(h,0.,79.))+.029*h;
  float lane=mod(dx,22.)-11.;
  float tendon=H((lane-.28)/1.66)*H((h-44.)/25.);
  float muscle=H((lane+3.)/4.4)*H((h-49.)/31.);
  float arc=h-61.+.15*p.x+.003*p.x*p.x;
  float heart=h-49.-.11*p.x+.003*p.x*p.x;
  float heel=p.x-6.-.015*(h-23.)*(h-23.)+.18*h;
  float lifeLine=H((heel+.57*sin(.21*h))/1.26)*H((h-32.)/16.);
  float archC=H((arc-.83*cos(dx*.133))/1.11)*H((p.x+13.)/20.);
  float ply=H((heart+1.03*sin(.123*dx))/1.02)*H(p.x/22.);
  line=palm*(.35*archC+.313*ply+.42*lifeLine+.24*H((h-11.+.14*p.x)/1.26));
  line*=.63+.32*noise(p*.21)+.042*sin(.51*h);
  float joint=back*H((h-75.+.176*abs(p.x))/6.)*H(lane/6.);
  float recess=back*H((h-67.)/12.)*H((abs(lane)-10.55)/3.61);
  line+=.26*recess+.083*joint;
  skin+=(.083*joint-.067*recess)*key;
  skin+=vec3(.063,.047,.034)*palm*(H(heel/9.)-.497*H(heart/9.));
  line+=(.089+.051*grip)*back*tendon;
  line+=.149*back*H((h-56.-3.*sin(dx*.129))/.93)*H(lane/6.1);
  flush=back*H((h-77.)/15.)*H(lane/8.)+.38*palm;
  lightBand=.73*back*muscle;
  cavity=.196*H((h+2.+wristPull)/13.)+.19*palm*grip+.188*grip*H((h-82.)/13.)*H((p.x+22.)/18.);
 }
 float sitF=smoothstep(106.5,107.35,clock)*(1.-smoothstep(109.43,109.51,clock));
 float padF=palm*H((p.y-52.)/18.)*H((p.x+12.)/26.);
 float claspF=H((p.y-69.)/18.)*H((p.x+19.)/16.);
 float wedgeF=H((p.y-94.)/8.)*H((p.x+23.)/19.);
 float reachF=H((abs(x)-.92)/.26);
 skin*=1.-sitF*(.257*padF+.164*claspF+.177*wedgeF+.089*digit*reachF)*grip*(1.-thumb);
 skin*=1.-vec3(.033,.155,.131)*flush*(.81+.41*grip);
 skin*=1.-vec3(.27,.49,.48)*line-vec3(cavity);
 // A closed fist falls into the sleeve return. Shade each side of
 // a flexed web from its *own* phalanx, leaving the knuckles light.
 float duelGrip=grip*(smoothstep(38.98,39.,clock)*(1.-smoothstep(47.99,48.,clock))+
   smoothstep(89.98,90.,clock)*(1.-smoothstep(98.99,99.,clock)));
 float folded=H((abs(x)-1.)/.316)*(.4+.58*H((y-27.)/25.));
 float cuffShade=H((p.y+5.)/15.);
 #if BARE_ARM==1
   if(clock>=90.&&clock<99.)cuffShade=0.;
 #endif
 skin*=1.-duelGrip*(.272*folded*digit+vec3(.239,.284,.341)*cuffShade+
    .127*palm*digit*H((y-58.)/26.)+vec3(.016,.101,.089)*flush);
 skin+=duelGrip*key*.078*back*H((p.y-61.)/9.)*soft;
 if(clock>=90.&&clock<99.){
   // The cheek strike is seen edge on. Model the flat of the hand
   // separately from the curled return under the MCPs.
   float pitchK=17.+4.26*smoothstep(13.,67.,p.y);
   float laneK=fract((p.x+.047*p.y)/pitchK+.47)-.5;
   float rosetteK=H((p.y-70.+.14*p.x+2.5*sin(.171*p.x))/12.8);
   float liftK=H((p.y-44.-.23*p.x)/24.)*back*(1.-digit)*duelGrip;
   float strokeK=H((laneK-.04)/.137);
   float twitchK=H((laneK-.189)/.113);
   float raisedK=rosetteK*H((abs(laneK)-.413)/.157);
   float rollK=H((y-16.)/20.4)*digit;
   float bentK=y-38.+.97*D.w-1.9*x*x;
   float creaseK=H(bentK/max(.9,.54*fwidth(bentK)))*H(x/.71);
   skin+=key*(.096*twitchK+.043*H((laneK+.37)/.18))*liftK;
   skin*=1.-.213*strokeK*liftK;
   skin*=1.-duelGrip*(.26*rosetteK*strokeK*(1.-digit)+.147*creaseK*digit+.21*rollK*H((abs(x)-.901)/.24));
   skin*=1.-vec3(.03,.14,.164)*duelGrip*(raisedK*back+.79*rollK);
   float pierceK=p.y-60.-.41*p.x;
   float scrapeK=H((p.x+13.)/8.)*H(pierceK/max(.9,.59*fwidth(pierceK)));
   scrapeK+=H((p.x+17.)/5.)*H((pierceK+4.6)/max(.77,.65*fwidth(pierceK)));
   skin*=1.-vec3(.169,.39,.36)*scrapeK*back*(1.-digit)*duelGrip;
   skin+=key*.105*duelGrip*(raisedK*back+.63*rollK)*soft;
 }
 // Compression and folded valleys in the transition from dorsal palm
 // to individual digits. The pinky has one unsupported flank.
 if((clock>=48.&&clock<51.)||(clock>=52.165&&clock<54.)){
   float shadeF=smoothstep(.48,.911,abs(x))*(1.-smoothstep(0.,29.,y))*digit;
   float rootF=H((p.y-71.)/10.6)*H((abs(fract(p.x/22.+.5)-.5))/.206);
   shadeF=max(shadeF,rootF*(clock>=52.165?1.-digit:1.));
   skin*=1.-(clock>=52.165?.341:.531)*shadeF-.118*H((p.y-8.)/11.);
   skin*=1.-vec3(.03,.127,.131)*flush;
   float pinchW=H((p.y-46.+.53*p.x-.0071*p.x*p.x)/1.161)*H((p.x-22.)/13.);
   float foldW=H((y-40.-3.*x*x)/1.319)*digit*H(x/.729);
   float tipW=H((y-80.+1.12*x)/6.)*back*digit;
   skin*=1.-.237*pinchW*palm-.171*foldW-.088*tipW;
   skin+=key*(.125*white+.107*lightBand)*soft;
   if(clock<51.){
     float bendH=smoothstep(.01,.69,abs(x))*(1.-smoothstep(.68,.983,abs(x)));
     vec3 roundH=base*mix(shade,key,.28*cel+.72*smoothstep(-.46,.49,e));
     float crestH=(.66+.34*back)*H((y-39.2+.91*x)/6.72);
     float baseH=H((p.y-61.4+.36*abs(p.x))/32.7)*(1.-digit);
     skin=mix(skin,roundH,.47*thumb+.19*digit*bendH);
     float bedH=H((y-82.1+1.9*x*x+.47*sin(3.*D.w))/3.17);
     float widthH=H((x-.21-.077*D.w)/.083);
     skin*=1.-vec3(.043,.093,.081)*(baseH+digit*crestH)-.046*digit*bendH;
     skin*=1.-nail*vec3(.042,.107,.08)*H((x+.31)/.55);
     skin+=vec3(.16,.151,.183)*nail*(.471*bedH+widthH+.47*white);
     skin+=key*.104*nail*H((x+.23)/.52)*H((y-89.)/4.724);
   }
 }
 // Compress the pads and shade the return under the cuff. Dorsal skin
 // blanches over a loaded knuckle; the nail stays in its own coordinate.
 float occluded=mix(H((p.y+1.+wristPull)/16.)+.58*palm,palm*H((y-77.)/37.),digit);
 if(clock>=59.25&&clock<66.)occluded*=.17;
 skin*=1.-vec3(.24,.32,.29)*bearing*occluded;
 skin+=vec3(.068,.046,.037)*bearing*back*flush*soft;
 skin+=key*(.077*lightBand*soft+.019*shine)+shineEdge*.23;
 skin=mix(skin,skin*vec3(.995,.908,.915)+key*(.14*tip+.081*white+.164*shineN)*soft,nail);
 skin*=1.-vec3(.29,.476,.429)*nick;
 if(clock>=106.5&&clock<109.5){
    float brightC=smoothstep(.58,.93,skin.r);
    float archC=digit*reachF*(.58+.42*H((y-46.)/20.));
    float underC=H((p.y+1.)/6.)*palm;
    skin*=1.-vec3(.063,.114,.118)*brightC-vec3(.087,.154,.156)*archC-.201*underC;
    skin=mix(skin,skin*vec3(.921,.819,.81)+vec3(.102,.038,.051),nail*.76);
    skin+=vec3(.067,.035,.028)*powc(1.-facing,2.39)*digit;
    skin+=vec3(.048,.019,.018)*(1.-brightC)*line;
 }
 // Delayed flush, below the pale part of the loaded fingertip.
 float hush=smoothstep(13.17,13.311,clock)*(1.-smoothstep(14.249,14.65,clock));
 float loaded=hush*back*digit;
 if(clock>13.083 && clock<14.86){
   // As the palm intercepts the warm key, a cooler grazing edge defines
   // each pad. Cuticle, quick and lunula roll with the actual finger.
   float cover=smoothstep(13.09,13.19,clock)*(1.-smoothstep(14.459,14.78,clock))*digit;
   float topC=H((y-86.)/12.);
   float edgeC=1.-smoothstep(.012,.374,facing);
   float flankC=H((abs(x)-.72)/.316)*(1.-.73*edgeC);
   float bedC=H((y-84.9-.74*x)/5.23)*H((x+.12)/.562);
   float shineC=H((y-87.6+1.33*cos(4.2*D.w)-1.72*x)/1.639)*H((x+.137-.142*sin(D.w*3.8))/.375);
   float cuticleC=H((y-77.3-7.2*x*x)/.81)*H(x/.549);
   float creaseC=H((y-69.97+1.36*x*x-.77*x)/.74)*H((x-.061)/.71);
   float seamC=H((y-71.7+1.67*x*x-.9*x)/.59)*H((x+.173)/.547);
   float knuckleC=H((y-70.3)/8.31);
   float shadeC=.057+.307*flankC+.31*edgeC+.074*knuckleC;
   vec3 realC=skin*(.942-.251*shadeC);
   realC*=1.-vec3(.186,.369,.387)*(topC*shadeC+.427*cuticleC+.54*creaseC+.39*seamC);
   realC*=1.-vec3(.021,.103,.087)*knuckleC;
   realC=mix(realC,realC*vec3(.993,.936,.961)+.052*white*key,.736*nail);
   realC+=key*nail*(.065*shineC-.031*shineN+.059*tip);
   realC+=vec3(.071,.046,.038)*bedC+.064*key*H((y-73.1)/1.1)*H(x/.41);
   realC+=vec3(.086,.061,.097)*edgeC;
   realC+=key*.058*back*H((x+.27+.139*sin(.166*y+D.w))/.324)*H((y-58.)/9.1);
   realC-=vec3(.028,.036,.031)*H((y-73.3+.967*x*x)/.48)*H((x-.23)/.44);
   realC-=vec3(.016,.025,.036)*nail*noise(p*.81);
   skin=mix(skin,realC,cover);
 }
 skin*=1.-vec3(.041,.169,.112)*loaded*H((y-76.)/6.2);
 skin+=vec3(.026,.059,.057)*loaded*nail*H((y-88.)/6.);
 skin-=vec3(.09,.122,.097)*loaded*(line+.28*H((y-43.)/4.));
 float sealing=smoothstep(15.134,15.92,clock)*(1.-smoothstep(17.974,18.,clock));
 float flexing=sealing*digit;
 float across=H((D.w-1.)/.334),pressed=H((y-87.)/11.);
 float webFold=H((y-5.)/19.)*smoothstep(.35,1.,abs(x))*grip;
 skin*=1.-flexing*(vec3(.033,.136,.11)*flush+.153*line+.286*webFold+.154*nick);
 skin*=1.-flexing*across*pressed*vec3(.007,.107,.096);
 skin+=sealing*back*vec3(.014,.006,.003)*(noise(.66*p)-.43);
 if(clock>=37.75 && clock<38.633){
   // Back of the casting hand: divergence of the tendons, the shadow
   // between adjacent MCPs and a thin semitransparent nail bevel.
   float pitch=19.+3.*smoothstep(.0,68.,p.y);
   float valley=abs(fract(p.x/pitch+.5)-.5);
   float ripple=H((p.y-48.)/32.)*H((valley-.12)/.074);
   float oa=(1.-digit)*back;
   skin*=1.-oa*(.088*ripple+.093*H((p.y-26.)/15.)+.253*H((p.y-74.)/11.)*H(valley/.178));
   skin*=1.-vec3(.114,.237,.156)*digit*flush-.113*webFold*digit;
   skin-=.137*vec3(.69,.86,1.)*(line*digit+nick);
   skin=mix(skin,skin*vec3(.837,.562,.61)+vec3(.047,.012,.027),nail*.767);
   skin+=vec3(.161,.187,.204)*nail*(.55*tip+white+.62*shineN);
 }
 if(clock>=57.&&clock<59.25){
   float gritL=noise(p*.19);
   float dipL=H((y-42.-3.24*x*x-1.78*x)/1.46);
   float cutL=H((y-68.+2.44*x)/1.01);
   float tautL=H((p.x+.271*p.y-28.)/2.84)*H((p.y-43.)/26.);
   skin*=1.-digit*(.12*cutL+.174*dipL)*(.47+.53*thumb)-.091*tautL*(1.-digit);
   skin*=1.-.27*line-.28*nick-vec3(.117,.217,.25)*smoothstep(.55,.89,gritL);
   skin+=key*(.073*flush*back+.035*tautL);
 }
 if(clock>=59.25&&clock<66.){
   float mN=(1.-digit);
   vec2 laneN=p-vec2(13.,25.);
   float pearN=laneN.x-.014*laneN.y*laneN.y+.463*laneN.y;
   float lifeN=H((p.x-3.+.094*p.y-.012*(p.y-21.)*(p.y-21.))/1.19);
   float heartN=H((p.y-49.-.13*p.x+.004*p.x*p.x-.71*sin(p.x*.29))/1.46);
   float foldN=H((p.y-9.+.21*p.x-.004*p.x*p.x)/1.11);
   float padN=H((y-86.+5.*x)/6.6)*digit;
   float stretchN=H((y-41.+2.31*x*x+.57*x)/2.16)*digit;
   skin+=key*mN*(.197*H((p.y+1.37)/13.4)+.084*H(pearN/13.)*H(laneN.y/21.));
   skin*=1.-mN*palm*(.14*lifeN*H((laneN.y-1.)/13.)*(.61+.57*noise(p*.083))+.093*heartN+.083*foldN);
   skin*=1.-vec3(.012,.163,.118)*(.61*padN+.5*stretchN);
   if(clock>=63.&&insect.w>.1){
     vec3 puff=insect.xyz-world;
     float softS=H(length((puff.xz-L.xz*.47*puff.y)/vec2(57.,38.)));
     float occlusion=1.21*H(length(puff)/16.)+.22*softS*smoothstep(0.,6.,puff.y)*H(puff.y/116.);
     skin*=1.-vec3(.507,.581,.596)*occlusion;
     skin+=vec3(.019,.094,.088)*softS*H(puff.y/75.);
   }
   float underN=smoothstep(60.75,61.116,clock)*(1.-smoothstep(61.82,62.,clock));
   float rimN=bell(p,vec2(62.,93.),vec2(6.1,4.8))*thumb+
     bell(p,vec2(47.,132.),vec2(5.,8.9))*H((D.w-1.)/.34);
   skin+=underN*vec3(.061,.109,.097)*rimN;
   float scoopN=H((p.y-17.)/21.)*H((p.x-31.)/13.);
   vec3 baseN=base*mix(shade,key,.811)*vec3(.967,.854,.878);
   skin=mix(skin,baseN,.78*scoopN*underN);
   skin*=1.-.116*H((y-29.-.94*x)/.87)*H((x+.48)/.31)*thumb;
   skin+=vec3(.036,.077,.099)*nail*tip+key*.071*nail*white;
   skin+=key*.129*H((y-76.+.89*x)/4.33)*H((x-.36)/.31)*digit;
   skin*=1.-digit*(.161*H((y-3.)/9.)*H((abs(x)-1.)/.31)+.323*thumb*H((y-96.)/5.4));
   skin+=key*mN*H((p.y+4.)/12.)*vec3(.051,.064,.051);
   skin*=1.-.114*digit*line-.11*nick;
 }
 if(clock>=72.&&clock<81.){
   float knot=H((y-42.)/6.4)+.82*H((y-68.)/5.1);
   float lineR=H((y-46.1+.73*x*x+.68*x)/.75)+.82*H((y-69.2-.716*x*x)/.86);
   float gripR=smoothstep(72.67,73.323,clock)*(1.-smoothstep(77.61,77.895,clock));
   float burn=H(length(world-magnet)/69.);
   skin*=1.-digit*(.147*lineR+.157*H((abs(x)-.856)/.23)*smoothstep(0.,34.,y));
   skin+=key*digit*(.051*knot+.063*H((y-39.79)/1.49));
   skin=mix(skin,vec3(.084,.045,.091)*(.423+.73*l)+vec3(.332,.157,.153)*shine,nail*.93*digit);
   skin*=1.-.294*gripR*palm*(.461+.54*digit);
   skin+=vec3(.279,.018,.014)*burn*gripR*(.367+.43*edge);
   float lineS=H((p.x-11.-.053*p.y)/2.84)*H((p.y-43.)/19.);
   float contactS=H((y-89.)/5.4)*digit*(1.-step(2.5,D.w)+thumb);
   float crimpS=H((y-66.-1.9*x*x)/.663)+.87*H((y-38.+2.3*x*x)/.809);
   skin*=1.-gripR*(.173*crimpS*digit+.43*contactS*palm+.117*lineS*(1.-digit));
   skin+=vec3(.123,.059,.046)*H((y-78.)/8.42)*digit*gripR*(1.-nail);
   skin+=key*.354*shineN*nail;
 }
 if(clock>=102.&&clock<106.5){
   ${bearingLight}
 }
 ${wetFingers}
 col=skin*(.75+.25*smoothstep(.06,.31,facing));
 #if BARE_ARM==1
   if(clock>=90.&&clock<99.){
     float joinSkin=(1.-digit)*(1.-smoothstep(2.,41.,p.y));
     vec3 tieW=base*mix(shade,key,.26+.53*cel+.16*soft);
     col=mix(col,tieW,.67*joinSkin);
     col+=.079*key*back*H((abs(p.x)-17.+.22*p.y)/5.8)*joinSkin;
   }
 #endif
 if(clock>=60.45&&clock<62.96){
   float gripN=smoothstep(60.45,61.084,clock)*(1.-smoothstep(62.14,62.96,clock));
   float healN=bell(p,vec2(31.,15.),vec2(12.,12.));
   col=mix(col,base*key*vec3(.885,.731,.646),gripN*min(1.,1.78*healN));
 }
`
const handSegments=24
const ringAngles=Array.from({length:handSegments},(_,i)=>{
 const a=i*tau/handSegments
 return [sin(a),cos(a)]
})
const powSigned=(x,k)=>Math.sign(x)*abs(x)**k
// A single ring at a joint pinches on the inside of a bend. Instead use a
// short fillet on each side of the axis, preserving the three bone lengths.
const stations=[
 [-16,1],[-10,1],[-5,1],[0,1.015],[5,1.023],[10,1.015],[16,1],[25,.945],[32,.937],
 [37,.962],[39.5,.992],[42,1.022],[45,.99],[48,.941],[51,.927],
 [56,.889],[62,.861],[66,.87],[69,.888],[71,.897],[74,.882],[77,.86],
 [79,.853],[83,.848],[87,.834],[90,.796],[92,.717],[94,.592],[96,.408],[97,.172],[97.35,.002]
]
const handAxis=vec(0,1,0)
export function hand(parent,tint,side,bareArm=false){
 const node=group(parent),mount=group(node),surface=group(mount)
 mount.scale.x=side
 const tips=Array.from({length:5},()=>group(mount))
 const centers=tips.map(()=>[vec(),vec(),vec()])
 const bearing={value:0},wristPull={value:0},wristMap={value:new T.Matrix3()}
 const skin=material(tint,handShading,{defs:{TAGGED:1,PAD_LACQUER:1,HEART_PALM:side===1?1:0,BARE_ARM:bareArm?1:0},pose:{grip:{value:0},bearing,wristPull,wristMap}})
 skin.fragmentShader='uniform mat3 wristMap;uniform float grip,bearing,wristPull;\n'+skin.fragmentShader
 const idx=[],P=[],tag=[],uv=[]
 const vertex=(x,y,z,kind,u,v)=>{
  const id=P.length/3
  P.push(0,0,0);tag.push(x,y,z,kind);uv.push(u,v)
  return id
 }
 const strip=(lo,hi)=>{
  for(let i=0;i<lo.length;i++){
   const j=(i+1)%lo.length
   idx.push(lo[i],lo[j],hi[i],lo[j],hi[j],hi[i])
  }
 }
 const rings=tips.map((_,f)=>{
  const list=[]
  for(const [k] of stations){
   const next=ringAngles.map(([x,z],i)=>vertex(x,k,z,f+1,i/24,(k+16)/114))
   if(list.length)strip(list.at(-1),next)
   list.push(next)
  }
  return list
 })
 // A rectangular seam is shared at the roots, becoming oval past the
 // interdigital web. Keep a copy of each edge so the UVs can change.
 const rim=[]
 for(let f=3;f>=0;f--)for(let i=f===3?-4:-3;i<5;i++)rim.push([f,(i+24)%24])
 for(let i=5;i<=7;i++)rim.push([0,i])
 for(let f=0;f<4;f++)for(let i=f?9:8;i<=16;i++)rim.push([f,i])
 for(let i=17;i<=19;i++)rim.push([3,i])
 const palmRows=[[-32,27,21],[-17,29,22],[-4,31,23],[7,33,22],[18,36,22],[32,40,21],[46,43,20],[57,44,19],[65,44,18],[70,44,17]]
 const palm=[]
 for(const [y] of palmRows){
  const next=rim.map(([f,i],j)=>vertex(0,y,ringAngles[i][1],0,j/rim.length,(y+32)/102))
  if(palm.length)strip(palm.at(-1),next)
  palm.push(next)
 }
 const g=new T.BufferGeometry()
 g.setIndex(idx)
 g.setAttribute('tag',new T.Float32BufferAttribute(tag,4))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('position',new T.Float32BufferAttribute(P,3).setUsage(T.DynamicDrawUsage))
 const pos=g.attributes.position
 const mesh=add(surface,g,skin)
 mesh.frustumCulled=false
 const pivot=tips.map(()=>[vec(),vec(),vec(),vec()])
 const frame=tips.map(()=>Array.from({length:4},()=>new T.Quaternion()))
 const tangent=vec(),center=vec(),st=vec(),out=vec(),normal=vec(),q=new T.Quaternion()
 const xAxis=vec(),zAxis=vec(),Y=vec(),Z=vec()
 let study=0,receiving=false
 const radialAxis=vec(),socketAxis=vec(),toWrist=new T.Quaternion(),turnWrist=new T.Quaternion()
 const rootX=(f,x)=>33-f*22+11*sat(x/.866025404,-1,1)
 function web(f,i,pressure){
  const [x,z]=ringAngles[i],u=rootX(f,x)
  const edge=abs(u)/44,k=1-.428*edge**2.7
  const height=73.7+.043*u-.0034*(u-6)**2+2.6*z-.92*(1-abs(z))-study*(2.62-.067*u)*(1-abs(z))
  const cross=sat(2*z,-1,1)
  const depth=(15.76+2.05*cross-2.14*(1-abs(z)))*cross*k-5.5*edge**3*pressure-1.8*edge**2
  return st.set(u+Math.sign(u)*ease(.992,1,edge)*1.2*(1-cross*cross),height,depth)
 }
 // Wrist styloid, hypothenar and thenar pads, cupped palm and low relief
 // extensor ridges are built into the silhouettes, not separate tubes.
 function palmSkin(pressure,wedge=0,cuff=1){
  for(let j=0;j<palm.length;j++){
   const [y,w,d]=palmRows[j],k=ease(46,70,y)
   if(receiving)turnWrist.identity().slerp(toWrist,ease(7,-27,y))
   for(let i=0;i<rim.length;i++){
    const [f,a]=rim[i],u=rootX(f,ringAngles[a][0])/44,z=ringAngles[a][1]
    const radial=sat(2*z,-1,1)
    const x=u*w+2.05*u*(1-radial*radial),zone=ease(0,47,y)
    const h=y+powSigned(u,3)*2.5*zone
    const round=Math.sqrt(max(.12,1-.88*abs(u)**2.76))
    let depth=d*radial*(.11+.89*round)
    const bump=(x,c,r)=>Math.exp(-(((x-c)/r)**2))
    if(z>0){
      depth+=(.52+study*(.86+1.38*bump(h,63,11)))*bump(Math.abs(x/(.65+.0046*y))%22,11,5.2)*zone
    }else{
      depth-=6.7*bump(x,22,16)*bump(h,36,31)+4.34*bump(x,-24,15)*bump(h,35,27)
      depth+=3.56*bump(x,-3,16)*bump(h,43,19)
    }
    depth-=5.6*abs(u)**3*pressure*zone
    const edge=web(f,a,pressure)
    const muscle=wedge*ease(14,37,x)*bump(h,29,21)
    depth-=muscle*(2.9+7.8*ease(.25,-.94,z))
    radialAxis.set(mix(x+7.3*muscle,edge.x,k),mix(h+2.7*muscle,edge.y-2.3*(70-y)*.28,k),mix(depth,edge.z,k))
    if(receiving){
      // The wrist ring is still under the lining when the hand levers
      // back. Change its tangent, never an already planted palm pad.
      if(y<7){
        const taper=mix(cuff,1,ease(-17,7,y))
        radialAxis.x*=taper;radialAxis.z*=taper
        radialAxis.y-=4.6*ease(4,-32,y)+wristPull.value*(y===-32?1:y===-17?.212:0)
        radialAxis.applyQuaternion(turnWrist)
      }
      const thenar=ease(11,36,x)*bump(h,17,15)*ease(-.3,.26,z)
      radialAxis.x+=thenar*3.1
      radialAxis.z+=thenar*2.96
    }
    pos.setXYZ(palm[j][i],radialAxis.x,radialAxis.y,radialAxis.z)
   }
  }
  // In a wrist extension the outer tendon takes a longer route than
  // the one in the fold. Hermite rails between forearm and hand let
  // the inside compress without letting the rings reverse or suddenly
  // changing tangent at the edge of the shirt.
  if(receiving)for(let i=0;i<rim.length;i++){
    xAxis.fromBufferAttribute(pos,palm[0][i])
    zAxis.fromBufferAttribute(pos,palm[3][i])
    const span=Z.subVectors(zAxis,xAxis).dot(socketAxis)
    const inner=min(31,.392*span)
    const outer=min(21,.372*span)
    for(let r=1;r<=2;r++){
      const j=palm[r][i]
      const t=r===1?.493:.784,s=1-t
      Y.lerpVectors(xAxis,zAxis,t*t*(3-2*t))
      Y.addScaledVector(socketAxis,3*t*s*s*inner)
      Y.y-=3*t*t*s*outer
      pos.setXYZ(j,Y.x,Y.y,Y.z)
    }
  }
 }
 const bendAt=[0,42,71,95],jointEuler=new T.Euler(0,0,0,'ZXY')
 function sculpt(f,pressure,probe=false){
  const joints=pivot[f],basis=frame[f],thumb=f===4
  const radius=[11.28,11.57,10.86,9.87,14.05][f]
  const size=thumb?1:digitScale[f]
  for(let j=0;j<3;j++){
   const h=thumb?[41,32,27][j]:boneLengths[j]*size
   joints[j+1].copy(joints[j]).addScaledVector(tangent.copy(handAxis).applyQuaternion(basis[j+1]),h)
   centers[f][j].lerpVectors(joints[j],joints[j+1],.5)
  }
  tips[f].position.copy(joints[3])
  tips[f].quaternion.copy(basis[3])
  for(let j=0;j<stations.length;j++){
   const [k,r]=stations[j],h=k<25?0:k<56?1:2
   if(probe&&!probeRows.has(k))continue
   const distance=k-bendAt[h],bend=sat((distance+10)/20)
   const last=basis[h],next=basis[h+1]
   const span=thumb?[41/42,32/29,27/24][h]:size
   const inside=min(1,2.93*(1-abs(last.dot(next))))*(1-abs(2*bend-1))
   q.slerpQuaternions(last,next,bend)
   tangent.copy(handAxis).applyQuaternion(last)
   out.copy(handAxis).applyQuaternion(next)
   center.copy(joints[h]).addScaledVector(tangent,-10*(1-bend)**2*span)
    .addScaledVector(out,10*bend**2*span)
   if(distance>10)center.addScaledVector(out,(distance-10)*span)
   if(distance< -10)center.addScaledVector(tangent,(distance+10)*span)
   xAxis.set(1,0,0).applyQuaternion(q)
   zAxis.set(0,0,1).applyQuaternion(q)
   const proximal=1-ease(-5,15,k),pad=ease(58,83,k),root=ease(-16,3,k)
   for(let a=0;a<24;a+=probe?2:1){
    const [x,z]=ringAngles[a]
    const thin=study*(.101*pad+.048*ease(11,46,k)-.041*ease(51,38,k)*ease(22,37,k))
    const sx=powSigned(x,.911)*radius*r*(1-thin+inside*.029+(thumb?.228*proximal:0))
    const cross=powSigned(z,.936-.097*pad)
    const skinDepth=z>0?1.01+.183*proximal+.096*inside-.105*pad:1.018+.091*pad-.4*inside
    const sz=cross*radius*r*skinDepth-(.49+1.33*pad)*r
    Y.copy(center).addScaledVector(xAxis,sx).addScaledVector(zAxis,sz-.071*thin*sz)
    if(!thumb&&root<1)Y.lerp(web(f,a,pressure),1-root)
    if(thumb&&k<0)Y.lerp(joints[0],1-ease(-16,0,k))
    if(thumb&&receiving&&k<19){
      // A reduced root ellipse runs beneath the thenar pad, not over
      // the outside of the arm. Preserve all three opposition links.
      const seat=1-ease(-3,19,k)
      Y.x-=(5.72*seat)*ease(13,37,Y.x)
      Y.y+=3.81*seat
      Y.z-=2.119*seat*ease(-11,5,Y.z)
    }
    pos.setXYZ(rings[f][j][a],Y.x,Y.y,Y.z)
   }
  }
 }
 // Duplicate seam vertices carry different finger/palm coordinates. Weld
 // their normals explicitly, including the short webs between the fingers.
 const weld=(a,b)=>{
  const n=g.attributes.normal
  normal.fromBufferAttribute(n,a).add(Z.fromBufferAttribute(n,b)).normalize()
  n.setXYZ(a,normal.x,normal.y,normal.z);n.setXYZ(b,normal.x,normal.y,normal.z)
 }
 const same=[],crossings=[]
 for(const [i,[f,a]] of rim.entries())same.push([palm.at(-1)[i],rings[f][0][a]])
 for(let f=0;f<3;f++)for(let i=4;i<=8;i++)crossings.push([rings[f+1][0][i],rings[f][0][24-i]])
 const previous=new Float64Array(3).fill(-999)
 let generation=0
 function flex(close=0,pose=0,weight=1,adjust){
  bearing.value=0
  // A role can supply an additional expression-driven pressure envelope.
  if(mesh.material!==skin&&mesh.material.uniforms.grip){
   skin.userData.roleGrip=true
   skin.uniforms.grip=mesh.material.uniforms.grip
   mesh.material=skin
  }else if(!skin.userData.roleGrip)skin.uniforms.grip.value=close
  if(!adjust&&previous[0]===close&&previous[1]===pose&&previous[2]===weight)return
  study=adjust?.portrait||0
  receiving=!!adjust?.socket
  wristPull.value=adjust?.slip||0
  if(receiving){
   radialAxis.copy(adjust.socket)
   radialAxis.x*=side
   toWrist.setFromUnitVectors(handAxis,socketAxis.copy(radialAxis))
  }
  previous[0]=adjust?NaN:close;previous[1]=pose;previous[2]=weight
  const pressure=sat(close),sign=pose===1||pose===2
  palmSkin(pressure,adjust?.webbing,adjust?.cuff)
  for(let f=0;f<4;f++){
   const crossing=adjust?.cross?.[f]
   const raised=sign&&f<=1||pose===3&&f===0
   const k=raised?weight:0,fold=sat(close+(f-1.4)*.067*close*(1-close))
   const spread=mix([-.161,-.036,.066,.19][f],[-.009,-.014,-.021,-.058][f],fold)*(adjust?.fan??1)
   const angle=crossing?.splay??mix(spread,pose===2?(f?.218:-.257):pose===1?(f?-.19:.176):.043,k)
   const start=[.038+f*.043,.04+f*.041,.062+f*.041]
   const seal=crossing?.bends??(pose===1?(f?[-.142,.019,.049]:[.257,-.014,-.076]):
     pose===2?(f?[-.047,.041,.087]:[.038,.052,.019]):[.006,.018,.069])
   // Offset the tightly closed distal joints by the thickness of the palm.
   // The two raised sign fingers and the knuckle strike point don't move.
   const pad=ease(.49,.971,fold)*(1-k)
   const closed=[1.488+.049*f,1.748+.016*f-pad*[.112,.275,.27,.211][f],1.186+.038*f-.081*pad]
   pivot[f][0].set(33-22*f,[85.2,87.8,84.2,78][f],[.6,1.4,.1,-2.2][f]-pressure*[3.5,0,1.48,6.25][f])
   if(crossing?.socket)pivot[f][0].add(crossing.socket)
   for(let j=0;j<3;j++){
    const curl=mix(mix(start[j],closed[j],fold),seal[j],k)+(adjust?.[f]?.[j]??0)
    const roll=j===0?(1-fold)*(.054*f-.086)+fold*(f-1)*.054:0
    frame[f][j+1].setFromEuler(jointEuler.set(-curl,roll,j?0:angle,'ZXY')).premultiply(frame[f][j])
   }
   sculpt(f,pressure)
  }
  // Oppose the thumb diagonally to the ring finger; the distal nail rolls
  // outwards rather than lying in the plane of the other four nails.
  const cup=pressure,opposition=ease(.07,.98,cup)
  const tucked=sign||pose===3
  pivot[4][0].set(tucked?18:23,6+study*5,-6-study*2.48)
  const lateral=vec(),z=vec(),basis=new T.Matrix4()
  const reach=[[.699,.658,-.274],[.46,.86,-.214],[.064,.974,.07]]
  const grasp=tucked?[[.414,.677,-.609],[-.454,.414,-.782],[-.961,.218,-.165]]:
   [[.558,.58,-.61],[-.255,.41,-.84],[-.938,.323,-.128]]
  const tuck=ease(.49,.97,cup)
  let delta=0
  for(let j=0;j<3;j++){
   delta+=(adjust?.[4]?.[j]??0)+tuck*[.017,.038,.041][j]
   const dir=vec(...reach[j]).lerp(vec(...grasp[j]),opposition).normalize()
   if(tucked&&study)dir.lerp(vec(...[[.329,.757,-.667],[-.523,.414,-.812],[-.965,.318,-.168]][j]),.893*study).normalize()
   dir.applyAxisAngle(Z.set(0,0,1),delta)
   // An opposing thumb has to clear the side seam at its MCP before
   // folding its terminal joint back down onto the load-bearing surface.
   const saddle=(adjust?.[4]?.[4]??0)*[.141,.047,-.232][j]
   dir.z+=(adjust?.[4]?.[3]??0)+saddle+tuck*(sign?.084:pose===3?.022:.031)
   dir.normalize()
   z.set(1-opposition*.41,-.25,.35-opposition*(.82+j*.33)).normalize()
   lateral.crossVectors(dir,z).normalize()
   z.crossVectors(lateral,dir)
   frame[4][j+1].setFromRotationMatrix(basis.makeBasis(lateral,dir,z))
  }
  frame[4][0].copy(frame[4][1])
  sculpt(4,pressure)
  finish()
 }
 function finish(){
  generation++
  pos.needsUpdate=true
  g.computeVertexNormals()
  for(const [a,b] of crossings)weld(a,b)
  for(const [a,b] of same)weld(a,b)
  for(const [a,b] of crossings)weld(a,b)
 }
 // Contact points are samples of the visible skin, not the hidden tip
 // pivots. One nearest point per distal pad and one on the palm. Keep the
 // thumb last so the same function works for both mirrored hands.
 const probeRows=new Set([79,83,87,92,96])
 const probeIds=rings.map(rows=>rows.flatMap((row,j)=>probeRows.has(stations[j][0])?row.filter((_,a)=>!(a%2)):[]))
 const padIds=rings.map(rows=>rows.flatMap((row,j)=>stations[j][0]>=79&&stations[j][0]<=96?row:[]))
 const palmIds=palm.slice(3,-1).flat()
 const p=vec()
 function underside(sheet,ids,smooth=0){
  let gap=Infinity,mass=0
  const hit=vec(),centroid=smooth?vec():null
  for(const index of ids){
   p.fromBufferAttribute(pos,index).applyMatrix4(mesh.matrixWorld)
   const d=sheet.gap(p)
   if(d<gap){gap=d;hit.copy(p)}
   if(smooth){
    const w=Math.exp(-sat(d/smooth,-18,60))
    centroid.addScaledVector(p,w);mass+=w
   }
  }
  return {point:hit,gap,center:centroid?.multiplyScalar(1/mass)}
 }
 function contact(sheet){
  mesh.updateWorldMatrix(true,false)
  // The witness can alternate between the two heel pads at equal depth.
  // Meter the contact centroid, while retaining the exact nearest point.
  const pads=padIds.map(ids=>underside(sheet,ids)),heel=underside(sheet,palmIds,4.7)
  return {palm:heel.center,palmWitness:heel.point,palmGap:heel.gap,pads:pads.map(a=>a.point),gaps:pads.map(a=>a.gap)}
 }
 // One flexor per digit, acting on three hinged links, with the thumb's
 // opposition in its own oblique plane. Re-evaluate the actual pad against
 // folded triangles. A bounded correction and a soft onset keep the solve
 // continuous even when the closest triangle changes under a fingernail.
 const basis0=frame.map(row=>row.map(()=>new T.Quaternion()))
 const across=tips.map(()=>vec(-1,0,0)),drives=new Float64Array(5)
 const samples=keys=>rings.map(rows=>rows.flatMap((row,j)=>keys.includes(stations[j][0])?row.filter((_,a)=>a%3===0):[]))
 const rootIds=samples([5,10,16,25]),proximalIds=samples([32,42,51,62,71])
 const heelGroups=[palm.slice(3,5),palm.slice(5,7),palm.slice(7,-1)].flatMap(band=>
  [0,1].map(s=>band.flatMap(row=>row.filter((id,i)=>Number(rim[i][0]>1)===s))))
 const roll=new T.Quaternion()
 function flexor(f,angle,pressure,probe=false){
  const weights=f===4?[.82,1,1.23]:[.7,1.1,1.31]
  for(let j=1;j<=3;j++){
   roll.setFromAxisAngle(across[f],angle*weights[j-1])
   frame[f][j].multiplyQuaternions(roll,basis0[f][j])
  }
  if(f===4)frame[f][0].copy(frame[f][1])
  sculpt(f,pressure,probe)
 }
 function conform(sheet,amount,load,pressure,stamps){
  if(amount<.52)return
  mesh.updateWorldMatrix(true,false)
  const unit=ease(.52,.94,amount),accept=ease(.912,.999,amount)
  const force=unit*(.71+.29*load)
  const flatten=2.91+1.24*load
  const target=-flatten*ease(.84,1,amount)
  const contact=(ids,width)=>{
   const {point:center,gap}=underside(sheet,ids)
   const shade=force*ease(16,-1,gap)
   if(shade>0)stamps.push({center,width,force:shade,amount:unit*sat(-gap+.03,0,7.8)})
  }
  const outward=across[4],tip=pivot[4][3],base=pivot[4][0]
  outward.set(base.y-tip.y,tip.x-base.x,0).normalize()
  for(let f=0;f<5;f++){
   for(let j=0;j<4;j++)basis0[f][j].copy(frame[f][j])
   let angle=0
   const slope=f===3?46:66
   for(let k=0;k<5;k++){
    const error=underside(sheet,probeIds[f]).gap-target
    const next=sat(angle+error/slope,f===3?-.499:-.41,.489)
    if(abs(next-angle)<.00045)break
    angle=next
    flexor(f,angle,pressure,true)
   }
   drives[f]=angle*(angle<0?unit:accept)
   flexor(f,drives[f],pressure)
   contact(padIds[f],f===4?19.5:15.4)
   contact(proximalIds[f],f===4?20:18)
   contact(rootIds[f],18.7)
  }
  for(const ids of heelGroups)contact(ids,32)
  return (settle=false)=>{
   for(let f=0;f<5;f++){
    // One bounded correction after the *shared* fabric has settled.
    // Restoring a role's hand later reuses the correction without creep.
    if(settle&&accept){
     const residual=underside(sheet,probeIds[f]).gap+.23
     drives[f]+=accept*sat(residual/(f===3?48:66),-.031,.031)
    }
    if(!settle||accept)flexor(f,drives[f],pressure)
   }
   finish()
   bearing.value=force
  }
 }
 flex()
 function pad(f,station=87,column=12){
   const row=stations.findIndex(([n])=>n===station)
   if(row<0||f<0||f>=rings.length||column<0||column>=24)throw Error('Unknown hand station')
   const p=vec().fromBufferAttribute(pos,rings[f][row][column])
   return p.multiply(mount.scale)
 }
 // Wrist root passes into a real turned cuff. On large deviations
 // the styloid would otherwise break out on the opposite side of
 // the lining. Keep the tips and knuckle rail unmodified.
 function seatCuff(fore,factor){
    mesh.updateWorldMatrix(true,false);fore.updateWorldMatrix(true,false)
    const rel=fore.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
    const back=rel.clone().invert(),b=vec()
    for(const j of [...palm.slice(0,-2).flat(),...rings[4].slice(0,10).flat()]){
       b.fromBufferAttribute(pos,j).applyMatrix4(rel)
       if(b.y>=325)continue
       const r=Math.hypot(b.x,b.z)/factor
       if(r<=28.3)continue
       const cover=ease(325,303,b.y)
       const radius=28.3+5.83*Math.tanh((r-28.3)/5.83)
       const m=1+cover*(radius/r-1)
       b.set(b.x*m,b.y,b.z*m).applyMatrix4(back)
       pos.setXYZ(j,b.x,b.y,b.z)
    }
    finish()
 }
 return {node,tips,centers,flex,mesh,contact,conform,bearing,drives,pad,seatCuff,
  get generation(){return generation},postPose:null}
}
function torso(parent,model,clothM,id,head){
 const suit=clothM
 const girly=model.f
 if(model.suk)return mantle(parent,model,fold,head)
 const neck=material(model.skin,`
   // Two unequal sternomastoid ridges point towards the mastoids.
   float throat=smoothstep(-9.,32.,local.z);
   float lineN=abs(p.x)-18.8-.307*(p.y-621.)-.65*sin(p.y*.081);
   float tendon=H(lineN/5.6);
   float ridge=H((lineN-7.)/6.8);
   float chin=smoothstep(635.,677.,p.y-2.*noise(local.xy*.11));
   float shadow=.18+.43*chin+.145*H((p.y-648.)/26.)*throat;
   float reflectanceN=.28*soft+.72*sqrt(l);
   vec3 tone=mix(fill*vec3(.496,.409,.532),key,reflectanceN);
   col=(base*tone+.32*shineEdge)*mix(vec3(1.),vec3(.47,.164,.283),shadow);
   float knot=bell(p,vec2(1.3,638.),vec2(8.,5.1));
   float depression=bell(p,vec2(-2.,628.),vec2(8.9,4.9));
   col*=1.-throat*(.183*tendon-.102*ridge+.158*depression-.105*knot);
   col+=throat*.047*knot*key+.031*noise(p*.6)*base;
   col*=1.-.23*H((p.y-590.+7.*sin(st.x*6.283))/13.);
   if(clock>=72.&&clock<81.){
     float darkN=smoothstep(596.,649.,p.y-.47*p.x-14.*sin(.091*p.x));
     float slopeN=H((p.y-625.+.17*p.x-2.41*sin(clock*7.3))/5.3);
     col*=1.-vec3(.377,.546,.552)*darkN*(.16+.72*throat);
     col+=vec3(.201,.071,.047)*edge*(.31+.69*throat)+vec3(.083,.061,.053)*slopeN*throat*H(p.x/11.);
   }
   if(clock>=90.&&clock<99.){
     float returnN=H((p.y-604.+.15*abs(p.x))/21.);
     float castN=smoothstep(604.,649.,p.y-11.*sin(p.x*.048));
     col*=1.-vec3(.156,.283,.274)*(returnN+.93*castN);
     col+=key*.086*H((lineN-4.)/4.13)*throat;
   }
   if(clock>=99.&&clock<106.5){
     float occludeN=smoothstep(601.,654.,p.y-.14*p.x-5.*sin(p.x*.081));
     col*=1.-vec3(.217,.264,.207)*occludeN;
     col+=vec3(.038,.036,.064)*throat*H((lineN-3.3)/2.71);
   }
   if(clock>=59.25&&clock<66.){
     col+=vec3(.052,.084,.117)*H((p.y-653.)/28.);
     col+=throat*key*.113*H((lineN-3.3)/2.71);
   }
 `+jawOcclusion)
 const shaft=shell(parent,neck,[[445,99,84],[546,80,73],[590,59,55,0,-5],[649,girly?37:48,46,0,-7],...(model.crop?[[674,49,50,0,-9],[702,53,54,0,-12]]:[[706,46,48,0,-9]]),[735,42,46,0,-13]],70)
 followHead(shaft,head)
 if(id==='yuji'){
  const rib=material('#222139',`
   float u=st.x*116.;
   float grain=cos(6.283185*u)*(1.-smoothstep(.21,.61,fwidth(u)));
   float cuff=H((st.y-.61)/.076);
   float sew=H((st.y-.318)/.046)*smoothstep(-.41,.39,sin(3.14159*u));
   col=base*mix(fill*vec3(.41,.31,.58),key,.17+.72*soft);
   col*=.827+.137*grain+.089*noise(p*.82);
   col+=rim*(.049+.044*grain)*H((st.y-.596)/.162)*soft;
   col*=1.-.297*H((st.y-.336+.061*sin(st.x*14.61))/ .147);
   col+=key*(.071*cuff+.024*sew)*soft+.21*shineEdge;
   col*=1.-.41*smoothstep(.75,.98,st.y);
  `)
  shell(parent,rib,[[551,93,84],[572,82,74],[586,73,65],[601,66,60],[613,65,56],[617,63,55],[618,60,54],[614,56,50],[602,52,46]],104,
   (p,a,u)=>{p.y+=4.8*sin(2*a+.51)-5.7*cos(a)+.96*sin(8*a);p.z-=5.6;return p})
 }
 if(id==='nanami')return tailor(parent,suit,model.skin)
 return schoolCoat(parent,model,id,fasten)
}
import {pleats} from './pleats.js'
export function character(scene,id,small=false){
 const body=group(scene),pelvis=group(body),chest=group(pelvis)
 const skirt=id==='nobara'?pleats(pelvis):null
 const actor=face(chest,id,small),m=actor.m
 actor.root.position.set(0,755,20)
 actor.root.scale.setScalar(m.f?1.142:1.134)
 const suit=cloth(m.miko?'#ebe4dc':m.blond?'#cabaa0':id==='megumi'?'#141d34':'#181a33',.78)
 const pants=cloth(m.suk?'#ddd9cf':m.miko?'#a62030':'#161831',.53)
 const tailoring=torso(chest,m,suit,id,actor.root)
 ell(pelvis,m.suk?cloth('#31192d'):pants,0,0,0,163,113,127)
 const guides=[],spring=reaction(),clothSim=costume({...actor,chest,pelvis},id)
 if(tailoring?.watch){actor.watch=tailoring.watch;clothSim.pieces.push(tailoring.tie)}
 const joints=[-1,1].map((s,i)=>{
   const upperPair=tailoring?.sleeves?null:suitPair(chest,s,m,suit,false,fasten)
   const arm=upperPair?.upper??tailoring.sleeves[i].arm
   const fore=upperPair?.lower??tailoring.sleeves[i].fore
   const palm=hand(chest,m.skin,s,!!m.suk)
   const lowerPair=suitPair(pelvis,s,m,pants,true,fasten)
   const leg=lowerPair.upper,shin=lowerPair.lower,foot=footwear(pelvis,id,s)
   // Late two-arm coupling is solved with world-space contact anchors,
   // without evaluating the trunk, inertia or lower-body IK a second time.
   const reach=(goal,pole,direction,up,amount,grip,arc={})=>{
     const q=chest.getWorldQuaternion(new T.Quaternion()).invert()
     const A=arm.position.clone(),W=palm.node.position.clone().lerp(chest.worldToLocal(goal.clone()),amount)
     if(arc.wrist)W.copy(chest.worldToLocal(arc.wrist.clone()))
     if(arc.offset)W.add(arc.offset.clone().applyQuaternion(q))
     // Let the helper seat the shoulder first. A planted elbow decouples
     // the return grip from the upper arm; the forearm sweeps a sphere.
     const B=arc.elbow?chest.worldToLocal(arc.elbow.clone()):
      bend(A,W,chest.worldToLocal(pole.clone()),303,284,vec(s,-.6,-.4))
     if(arc.elbow)W.sub(B).setLength(284).add(B)
     alignSleeve(arm,A,B,300);alignSleeve(fore,B,W,300)
     const axis=direction.clone().normalize(),side=axis.clone().cross(up).normalize(),front=side.clone().cross(axis)
     const basis=new T.Matrix4().makeBasis(side,axis,front)
     palm.node.quaternion.slerp(q.multiply(new T.Quaternion().setFromRotationMatrix(basis)),arc.turn??amount)
     palm.node.position.copy(W);palm.flex(mix(.13,grip,amount),4)
   }
   guides.push({arm,fore,palm,leg,shin,foot,reach,sleeves:upperPair,
    fit(t){upperPair?.fit(t);lowerPair.fit(t,foot)}})
   return (p,gesture,shoeTarget,handTarget,pole,wrist,weight=1,highArc=false,time=0,clavicle)=>{
    const shoulder=vec(s*(m.f?179:205),486,0)
    if(clavicle)shoulder.add(clavicle)
    const [el,wr,kn,ank]=[0,3,6,9].map(i=>vec(p[i]*s,p[i+1],p[i+2]))
    if(tailoring?.sleeves)wr.x+=s*62*ease(100,-55,wr.y)
    if(handTarget)wr.copy(chest.worldToLocal(v(handTarget).clone()))
    // Cheek catch: both authored endpoints are fixed. In between, the
    // straight wrist path ran past the shoulder and flipped the elbow.
    // Sweep in front of the ribs; only turn the palm up as it arrives.
    const catchCheek=id==='yuji'&&i===1&&wrist&&!handTarget&&time>=12&&time<15
    const catchWeight=catchCheek?sat((wr.y+73)/685):1
    if(catchCheek){
     const sweep=sin(PI*catchWeight)
     wr.x-=58*sweep;wr.z+=190*sweep
     el.x+=145*sweep;el.z+=45*sweep
    }
    const constrain=m.suk||highArc
    if(constrain){
      // Transport the elbow plane with the wrist through the overhead
      // throw. A static elbow hint flips while crossing the sternum.
      const axis=wr.clone().sub(shoulder).normalize()
      el.set(s*168,0,-246).applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,-1,0),axis)).add(shoulder)
    }
    if(pole){
      const hinge=chest.worldToLocal(v(pole).clone())
      if(pole.carry!=null)el.lerp(hinge,pole.carry)
      else el.copy(hinge)
    }
    el.copy(bend(shoulder,wr,el,303,284,vec(s,-.6,-.4)))
    const hip=vec(s*95,0,0)
    if(shoeTarget)ank.copy(pelvis.worldToLocal(v(shoeTarget).clone()))
    kn.copy(bend(hip,ank,kn,398,402,vec(.15*s,0,1)))
    alignSleeve(arm,shoulder,el,300);alignSleeve(fore,el,wr,300)
    if(constrain){
      const a=el.clone().sub(shoulder).normalize(),b=wr.clone().sub(el).normalize()
      const x=b.clone().cross(a).normalize(),basis=new T.Matrix4()
      arm.quaternion.setFromRotationMatrix(basis.makeBasis(x,a,x.clone().cross(a)))
      fore.quaternion.setFromRotationMatrix(basis.makeBasis(x,b,x.clone().cross(b)))
    }
    palm.postPose=null
    palm.drives.fill(0)
    upperPair?.reset()
    palm.node.position.copy(wr)
    palm.node.quaternion.copy(fore.quaternion)
    palm.node.rotateY(s*1.36)
    palm.node.scale.setScalar(.93)
    const sign=gesture===1||gesture===2||gesture===3
    if(sign){
      // A sign belongs to the raised arm, not the relaxed wrist by the
      // hip. Delay both the fingers and pronation until the hand clears it.
      const engage=weight*ease(-28,349,wr.y)
      const angles=wrist?new T.Euler(...wrist):new T.Euler(.04,-s*.56,-s*.082)
      palm.node.quaternion.slerp(new T.Quaternion().setFromEuler(angles),engage)
      // Leave the authored roll intact; ease out excessive wrist extension
      // as the fingertips turn towards camera during the raise.
      const axis=wr.clone().sub(el).normalize(),up=vec(0,1,0).applyQuaternion(palm.node.quaternion)
      const excess=up.angleTo(axis)-1.20
      if(excess>0)palm.node.quaternion.premultiply(
       new T.Quaternion().setFromAxisAngle(up.cross(axis).normalize(),excess**2/(excess+.046)))
      palm.flex(mix(.12,.97,engage),gesture,engage)
    }else palm.flex(gesture===4?.12:.98,gesture)
    if(catchCheek){
     const seat=new T.Quaternion().setFromEuler(new T.Euler(...wrist))
     palm.node.quaternion.slerp(seat,ease(.023,.996,catchWeight))
    }else if(wrist&&!sign)palm.node.rotation.set(...wrist)
    alignLeg(leg,hip,kn,300);alignLeg(shin,kn,ank,300)
    foot.position.copy(ank)
    foot.rotation.x=Math.atan2(ank.z-kn.z,kn.y-ank.y)
    foot.rotation.y=s*.14
    if(shoeTarget)foot.quaternion.copy(pelvis.getWorldQuaternion(new T.Quaternion()).invert()).multiply(body.quaternion)
   }
 })
 const finishCostume=m.design.costume?.({actor,body,pelvis,chest,guides,clothSim,suit,pants,small})
 return {...actor,body,pelvis,chest,guides,clothSim,simulate(t){
  body.updateWorldMatrix(true,true)
  actor.hair.userData.simulate?.(t)
  clothSim.simulate(t,actor.pose.wind.value)
  this.dress?.(t)
  finishCostume?.(t,this)
  for(const {palm,fit} of guides){
    palm.postPose?.(palm)
    if(t>=102&&t<106.5){
      palm.mesh.updateWorldMatrix(true,false)
      palm.mesh.material.uniforms.wristMap.value.getNormalMatrix(palm.mesh.matrixWorld)
    }
    fit(t)
  }
  tailoring?.fit?.(guides,clothSim)
  skirt?.(t,guides)
 },poseAt({center=[0,0,0],yaw=0,roll=0,pitch=0,turn=0,nod=0,lean=0,twist=0,bank=0,limbs,hands=[0,0],emotion={},scale=1,time=0,hit=0,planted=[],handsAt=[],poles=[],wrists=[],handsWeight=[],highArc=false,clavicles=[],braceChest=0}={}){
  if(chest.userData.graspAmount)chest.userData.graspAmount.value=0
  body.visible=true;body.scale.setScalar(scale);body.position.copy(v(center))
  this.contacts=null
  body.rotation.set(0,yaw,0)
  pelvis.rotation.set(pitch,0,roll,'ZYX')
  const delta=spring(time,body.position,hit).clone().applyQuaternion(body.quaternion.clone().invert()).multiplyScalar(1.-braceChest)
  chest.position.set(0,delta.y*.39,0)
  chest.rotation.set(lean+delta.z*.0026,twist,bank-delta.x*.0025,'YXZ')
  actor.root.position.z=20+31*nod
  actor.root.rotation.set(nod,turn,emotion.roll||0,'YXZ')
  const expression=acting(id,time,emotion)
  actor.express(m.design.expression?.(time,expression)??expression,time)
  for(let i=0;i<2;i++)joints[i](limbs[i],hands[i],planted[i],handsAt[i],poles[i],wrists[i],handsWeight[i],highArc,time,clavicles[i])
  return this
 }}
}

