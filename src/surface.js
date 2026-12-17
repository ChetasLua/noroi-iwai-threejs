import {unravel} from './blown.js'
import {T,vec} from './math.js'
import {pairLighting} from './twoLights.js'
import {canopy} from './daylight.js'
const u=value=>({value})
export const sun={peers:u(Array.from({length:12},()=>new T.Vector4())),wristA:u(new T.Matrix4()),wristB:u(new T.Matrix4()),wellA:u(new T.Vector4(0,0,0,0)),wellB:u(new T.Vector4(0,0,0,0)),wellC:u(new T.Vector4(0,0,0,0)),insect:u(new T.Vector4()),filmFill:u(new T.Vector4()),setLight:u(vec()),cheekLoad:u(0),handLoad:u(0),duetAnchor:u(vec()),clock:u(0),L:u(vec(-.55,.6,.62)),key:u(vec(1,.98,.97)),fill:u(vec(.96,.9,1)),rim:u(vec(.62,.82,1)),power:u(1),magnet:u(vec()),nova:u(vec()),dust:u(0)}
export const rgb=h=>new T.Color(h).convertLinearToSRGB()
export const set=(m,k,v)=>m.uniforms[k].value=v
export function light(key,fill,rim,power=1,x=-.61,y=.63,z=.65){
 sun.L.value.set(x,y,z).normalize();sun.key.value.fromArray(rgb(key).toArray());sun.fill.value.fromArray(rgb(fill).toArray());sun.rim.value.fromArray(rgb(rim).toArray());sun.power.value=power;sun.nova.value.setScalar(0)
}
export function rig(){
 return {shut:u(0),anger:u(0),mouth:u(0),joy:u(0),gaze:u(new T.Vector2()),cry:u(0),wind:u(0),pain:u(0),roll:u(0),fire:u(0),impulse:u(0),blush:u(0)}
}
const vary=`
 varying vec3 world,nn,local;
 #if (defined(SKIN) && defined(VESSEL)) || defined(CHEEK_INK)
 uniform vec3 lipCtl,pressLine;
 uniform vec4 raspberry;
 uniform vec4 coverDab[3];
 uniform float coverAir;
 #endif
 #if defined(SKIN) && defined(SIX)
 uniform vec4 padAnchor[4];
 uniform vec3 otherFace[2];
 #endif
 varying vec4 D;
 varying vec2 st;
 uniform float clock,shut,anger,mouth,joy,cry,wind,pain,roll,fire,impulse,blush;
 uniform vec2 gaze;
 uniform mat4 wristA,wristB;
 uniform vec3 setLight;
 uniform vec4 filmFill,insect;
 uniform vec4 peers[12];
 uniform float cheekLoad,handLoad;
 uniform vec3 duetAnchor;
 uniform vec3 L,key,fill,rim,magnet,nova;
 uniform float power,dust;
 float C(float x){return clamp(x,0.,1.);}
 float H(float x){return exp(-x*x);}
 float bell(vec2 p,vec2 m,vec2 s){vec2 d=(p-m)/s;return exp(-dot(d,d));}
`
const vertex=vary+`
#if defined(SKIN) && defined(SHRINE)
 attribute vec3 contactMove;
#endif
#ifdef TAGGED
 attribute vec4 tag;
#endif
#ifdef FOLD
 attribute vec3 fold,restN;
#endif
void main(){
 vec3 p=position;vec3 n=normal;local=p;st=uv;D=vec4(0.);
 #ifdef TAGGED
 D=tag;
 #endif
 #ifdef FOLD
 float k=clamp(shut,0.,1.);
 p=mix(position,fold,k);
 n=mix(normal,restN,k);
 #endif
 #if defined(SKIN) || defined(BROW) || defined(INK)
 float visible=smoothstep(25.,52.,p.z);
 vec2 q=vec2(abs(p.x),p.y);
 float pull=bell(q,vec2(22.,-64.),vec2(12.,7.));
 p.y+=visible*(joy*1.98*pull-mouth*8.3*(1.-smoothstep(-87.,-61.,p.y))
   -anger*4.2*bell(q,vec2(18.,14.),vec2(16.,8.))
   +anger*2.3*bell(q,vec2(54.,18.),vec2(18.,7.)));
 p.x+=sign(p.x)*pull*joy*3.*visible;
 if(clock>=57.&&clock<59.25)p.y+=visible*pain*bell(p.xy,vec2(-18.,17.),vec2(13.,8.))*(1.77+.51*sin(clock*6.13));
 #endif
 #if defined(SKIN) && defined(SIX)
 // Early compression at the lip line; displaced tissue rises beside the
 // imprint. Keep the orbital rim and the opposite side out of the solve.
 float mark=bell(p.xy,vec2(54.,-43.),vec2(12.5,8.5))*smoothstep(20.,37.,p.z)*cheekLoad;
 float returnPad=bell(p.xy,vec2(51.,-39.),vec2(20.,14.))*cheekLoad;
 for(int j=0;j<4;j++){
   vec3 gap=p-padAnchor[j].xyz;
   float len=max(.01,length(gap)),contact=H(max(0.,len-padAnchor[j].w)/2.16);
   float padPressure=contact*handLoad;
   p+=gap/len*(.306*padPressure+.181*contact);
   n=normalize(n-.063*padPressure*(gap/len-n*dot(n,gap/len)));
 }
 p.x+=.75*returnPad-3.42*mark;
 p.z+=.71*returnPad-2.35*mark;
 p.y+=.95*returnPad-.56*mark;
 n=normalize(n+mark*vec3((54.-p.x)*.015,(-43.-p.y)*.058,(p.x-54.)*.017));
 #endif
 #ifdef CRADLE
 // The pressure on the pad is opposed to the supporting cheek. Keep
 // the dorsal nail surface clear of this small normal displacement.
 float pressing=handLoad*C(D.z)*smoothstep(.35,.91,-n.z+.19*n.x);
 p-=n*(pressing*.339);
 #endif
 #if defined(SKIN) && defined(SHRINE)
 float gather=bell(p.xy,vec2(0.,-63.),vec2(18.,8.))*smoothstep(41.,59.,p.z)*cheekLoad;
 p.x*=1.-.26*gather;
 p.z+=gather*(3.31+.46*cos(1.22*(p.y+63.)));
 p.y-=.58*gather;
 p+=contactMove*cheekLoad;
 #endif

 vec4 mat=modelMatrix*vec4(p,1.);
 nn=(vec4(normalize(normalMatrix*n),0.)*viewMatrix).xyz;
 world=mat.xyz;
 gl_Position=projectionMatrix*viewMatrix*mat;
}
`
const start=vary+canopy+pairLighting+`
 uniform vec3 base,accent;
 uniform float sheen;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float band(float low,float high,float x){return smoothstep(low,high,x);}
 float powc(float x,float k){return pow(C(x),k);}
 void main(){
 vec3 n=normalize(nn);
 vec3 v=normalize(cameraPosition-world);
 if(dot(n,v)<0.)n=-n;
 vec3 hv=normalize(v+L);
 float facing=C(dot(n,v)),e=dot(n,L);
 float soft=C(.54*e+.51),stepLight=smoothstep(.035,.102,e);
 float l=.18*soft+.68*stepLight+.14*smoothstep(.52,.55,e);
 float edge=.44*powc(1.-facing,2.7)+.56*(1.-smoothstep(.135,.162,facing));
 float spec=dot(n,hv);
 float shine=powc(spec,36.);
 vec3 direct=mix(vec3(.528,.512,.675)*fill,key*(.897+.151*soft),l);
 vec3 shineEdge=rim*edge*(.19+.69*C(dot(n,normalize(vec3(-L.x,.5,-.36)))));
 vec3 col=base*direct;
 vec2 p=local.xy, q=vec2(abs(p.x),p.y);
`
const end=`
  #ifdef SLEEPER
   if(insect.w>.1){
     float rise=insect.y-world.y;
     float delta=rise*.39;
     vec2 offset=world.xz-insect.xz+L.xz*delta;
     vec2 scale=vec2(insect.w)+vec2(.165,.131)*max(0.,rise);
     float gap=length((abs(offset)-vec2(.38,.19)*insect.w)/scale);
     float touch=H(1.75*gap)*smoothstep(-11.,51.,rise)*(1.-smoothstep(227.,506.,rise));
     col*=1.-.294*touch*vec3(.95,.836,.581);
   }
  #endif
  // Key, reflected pavement and broad sky are evaluated on the same
  // normal before the optical pass; dark cloth picks up coloured edges.
  if(setLight.x>.0){
    float leaf=leavesAt(world,clock);
    float back=powc(1.-facing,2.48)*smoothstep(-.34,.83,dot(n,normalize(vec3(-.41,.8,-.48))));
    col*=1.-setLight.x*leaf*vec3(.208,.202,.139);
    col+=setLight.x*(vec3(.27,.186,.105)*back*(1.-.78*leaf)+
         vec3(.014,.018,.039)*max(0.,n.y)+vec3(.034,.015,.01)*max(0.,-n.y));
  }
  if(clock>=106.5&&clock<109.5){
     // Cast in physical world space. Three elliptical occluders per
     // performer: the head and two shoulders. No dark silhouettes
     // attached to a screen location or the side of another jacket.
     float shadeP=0.,aoP=0.;
     for(int i=0;i<12;++i){
       vec3 dp=peers[i].xyz-world;
       vec3 scaleP=i%3==0?vec3(.98,.827,.938):vec3(1.,.791,1.12);
       float radiusP=peers[i].w;
       float depthP=dot(dp,L);
       float fallP=smoothstep(.47,1.04,depthP/radiusP)*(1.-smoothstep(276.,800.,depthP));
       float widthP=radiusP+max(depthP,0.)*.18;
       float acrossP=length((dp-L*depthP)*scaleP)/widthP;
       shadeP=max(shadeP,fallP*(1.-smoothstep(.42,1.31,acrossP)));
       float distP=length(dp*scaleP);
       float riseP=dot(n,dp)/max(1.,distP);
       aoP=max(aoP,H(max(.0,distP-radiusP)/92.)*smoothstep(-.03,.91,riseP));
     }
     float mutedP=1.-smoothstep(.18,.56,max(col.b,col.r));
     col*=1.-shadeP*vec3(.214,.194,.123)*(.21+.79*mutedP)-aoP*.352;
     col+=vec3(.055,.046,.062)*powc(1.-facing,2.81)*mutedP*(1.-shadeP)*(.187+.813*soft);
  }
  if(setLight.y>.0){
    float pulse=.825+.129*sin(clock*8.84+world.x*.003)+.046*sin(clock*15.4+world.z*.0017);
    float grazing=powc(1.-facing,1.69)*smoothstep(-.35,.86,-n.z+.27*n.x+.27*n.y);
    float blaze=max(0.,dot(n,normalize(vec3(.34,-.59,-.71))));
    col=mix(col,col*vec3(.966,.919,.937)+pulse*(vec3(.57,.216,.058)*grazing+
        vec3(.134,.038,.011)*blaze+vec3(.021,.008,.007)*max(0.,-n.y)),setLight.y);
  }
  if(clock>=98.25&&clock<98.94){
    vec3 reachR=vec3(1.6,164.61,38.49)-world;
    float rangeR=length(reachR);
    float dtR=clock-98.25;
    vec3 lightR=reachR/max(3.,rangeR);
    float incidenceR=smoothstep(-.14,.58,dot(n,lightR));
    float rimR=.677*edge+.31*smoothstep(.14,.814,dot(hv,lightR));
    float energyR=smoothstep(0.,.039,dtR)*(1.-smoothstep(.129,.491,dtR))/(1.+.00000126*rangeR*rangeR);
    float waveR=H((rangeR-12500.*dtR+1210.*dtR*dtR)/326.);
    col*=1.-vec3(.117,.61,.584)*energyR*(1.-incidenceR);
    col+=vec3(1.,.23,.105)*energyR*(incidenceR*(.28+.27*l)+.368*rimR);
    col+=vec3(1.,.591,.41)*waveR*(.27*incidenceR+.4*edge);
  }
  if(clock>=59.25&&clock<66.){
    // Warm sand under the jaw / reflected blue-green on the seaward side.
    float salt=max(0.,dot(n,normalize(vec3(.57,.03,-.81))));
    float amber=max(0.,dot(n,normalize(vec3(.27,-.96,.016))));
    col+=vec3(.006,.164,.185)*salt*(.54+.46*edge)+vec3(.119,.077,.046)*amber;
    if(clock>=63.){
      float streak=H((world.y-456.-.13*world.x-41.*sin(clock*3.41))/72.);
      col+=vec3(.003,.074,.083)*streak*(.79-.62*l);
    }
  }
  if(clock>=72.&&clock<81.){
    // The heel and forearm meshes meet under flexion. Use the same
    // tendon envelope on both sides; roll and pressure travel with it.
    for(int w=0;w<2;w++){
      mat4 seat=w==0?wristA:wristB;
      vec3 qC=(seat*vec4(world,1.)).xyz;
      float jointR=(1.-smoothstep(13.,53.,abs(qC.y-9.)))*(1.-smoothstep(41.,50.,length(qC.xz)));
      if(jointR>0.){
        vec3 radial=normalize(vec3(.63*qC.x,.048*qC.y-.116*qC.x,qC.z));
        vec3 axis=normalize(radial*mat3(seat));
        float d=dot(axis,L);
        float lit=smoothstep(-.37,.61,d)*.67+.33*smoothstep(.031,.079,d);
        vec3 tone=mix(fill*vec3(.596,.359,.338),key*vec3(.935,.701,.564),lit);
        float line=H((qC.y-5.+.38*qC.x+.008*qC.x*qC.x)/1.42);
        float flexR=H((qC.x+.167*qC.y-9.)/2.97)*H(qC.y/38.);
        tone*=1.-.126*line*smoothstep(.22,.81,-radial.z)-.128*flexR;
        tone+=vec3(.053,.023,.019)*H((qC.x+.167*qC.y-4.)/4.);
        tone+=vec3(.153,.056,.062)*max(0.,-axis.y);
        tone+=vec3(.122,.043,.046)*max(0.,-axis.y)*smoothstep(77.482,77.931,clock);
        col=mix(col,tone,jointR*.953);
      }
    }
    float slantR=smoothstep(72.798,73.293,clock)*(1.-smoothstep(73.39,73.741,clock));
    float lampR=smoothstep(74.91,75.583,clock)*(1.-smoothstep(77.571,77.792,clock));
    float dstR=length(world-magnet);
    float nearR=H(dstR/106.);
    vec3 axisR=(magnet-world)/max(.001,dstR);
    float litR=max(0.,dot(axisR,n));
    float glintR=powc(dot(normalize(normalize(cameraPosition-world)+axisR),n),45.);
    col*=1.-slantR*vec3(.416,.619,.649)*(.72+.28*l);
    col+=slantR*nearR*(vec3(.883,.114,.061)*litR+vec3(.616,.311,.118)*glintR);
    col+=lampR*nearR*vec3(.679,.106,.039)*litR;
    col+=slantR*vec3(.174,.041,.048)*edge*(1.-l);
    #ifdef CURSE
    col+=slantR*vec3(.241,.074,.046)*max(0.,-n.y)*H((local.y+37.)/86.);
    #endif
    // At the edge of the flood the leather darkens from the hem down.
    // The cut in the reflected return follows the welt in world space.
    if(world.y< -634.){
      vec3 bootR=reflect(-v,n);
      float aboveR=world.y+855.;
      float bootFade=1.-smoothstep(137.,211.,aboveR);
      float crestR=noise(world.xz*.051+clock*.06);
      float stripeR=H((aboveR-4.6-2.92*crestR)/3.35);
      float wetR=1.-smoothstep(3.,56.,aboveR-12.*crestR);
      float lineR=H((bootR.y+.38+.21*bootR.x)/.169);
      float cordR=H((bootR.x-.61-.19*bootR.y)/.072);
      float skyR=H((bootR.y-.809+.34*bootR.x)/.189);
      float waveK=.71+.19*sin(.18*world.z+.12*world.x-3.7*clock)+.091*cos(.037*world.z+clock*6.4);
      vec3 sheenR=vec3(.216,.011,.037)*(.61*lineR+.28*max(0.,-bootR.y)+.37*wetR)*waveK;
      sheenR+=vec3(.211,.111,.089)*(.68*skyR+.331*cordR)*(1.-.17*crestR);
      col*=1.-.139*bootFade*wetR;
      col+=bootFade*(sheenR+stripeR*vec3(.197,.042,.049)*waveK);
    }
    if(clock>=78.&&clock<78.684){
      float reachH=H(dstR/633.);
      float toeH=H((dstR-151.)/197.);
      float nearH=H(dstR/404.);
      vec3 reflH=reflect(-v,n);
      float glossH=powc(dot(reflH,axisR),9.);
      col+=reachH*nearH*vec3(.676,.242,.079)*litR;
      col+=vec3(1.,.72,.33)*(.366*glossH+.141*glintR)*toeH;
      col+=reachH*vec3(.317,.067,.063)*powc(1.-facing,3.)*litR;
      col*=1.-(1.-reachH)*vec3(.041,.114,.127)*(.86-.47*l);
    }
    float warmR=max(0.,dot(n,normalize(vec3(-.717,.121,-.724))));
    float waveR=.66+.142*sin(.034*world.y-.014*world.x+3.37*clock)+.092*sin(.014*world.z-.008*world.y+clock*2.64);
    col+=vec3(.463,.037,.014)*(.142+.81*edge)*warmR;
    col+=waveR*vec3(.194,.021,.039)*max(0.,-n.y)*(1.-.44*l);
  }
  if(clock>=58.816&&clock<59.25){
    float rimN=smoothstep(58.816+.12*H(world.x/236.),59.25,clock);
    float liftN=max(0.,dot(n,normalize(vec3(.75,.4,.13))));
    col+=rimN*(vec3(.22,.454,.511)*liftN*(.461+.539*edge)+vec3(.041,.106,.143)*max(0.,n.y));
  }
  if(setLight.z>0.)col+=vec3(.031,.04,.068)*setLight.z*max(-n.y,0.);
  #if defined(SKIN) && defined(SIX)
   for(int j=0;j<4;j++){
     float space=max(0.,length(local-padAnchor[j].xyz)-padAnchor[j].w);
     col*=1.-vec3(.249,.341,.281)*H(space/3.31);
     col+=vec3(.046,.006,.001)*H((space-4.)/2.94);
   }
   // Short-range warm fill and a soft core shadow from the other head.
   float noseSpace=length(local-otherFace[0]);
   float breathSpace=length(local-otherFace[1]);
   float prox=H(noseSpace/16.2)+.47*H(breathSpace/9.1);
   col+=vec3(.072,.028,.019)*prox;
   col*=1.-vec3(.114,.164,.156)*H(noseSpace/6.7);
   float ind=bell(p,vec2(54.,-43.),vec2(7.4,4.91))*cheekLoad;
   col*=1.-ind*vec3(.056,.119,.104);
   col+=vec3(.055,.022,.014)*cheekLoad*bell(p,vec2(47.,-35.),vec2(12.,5.));
  #endif
  #if defined(SKIN) && defined(SHRINE)
   col*=1.-vec3(.063,.145,.146)*cheekLoad*bell(p,vec2(0.,-63.),vec2(7.,4.));
  #endif
  #if (defined(SKIN) && defined(VESSEL)) || defined(CHEEK_INK)
   if(lipCtl.x>.01 && local.z>6. && p.x>4. && p.y<0.){
     float amt=lipCtl.x,X=(p.x-36.)/max(.01,lipCtl.z);
     float E=pow(max(.0,1.-X*X),.69),hA=lipCtl.y*amt;
     float centre=p.y+34.+X*2.25*amt-amt*(.38*sin(8.3*X)-.43*cos(4.5*X));
     float roll=centre+11.1*hA*E*(1.-.127*X);
     float tailW=H((abs(X)-1.)/.188)*H(centre/2.11);
     float creaseW=H((roll+5.22*E*amt)/3.1)*E;
     col*=1.-vec3(.161,.303,.239)*(tailW+.482*creaseW)*amt;
     if(raspberry.w>.103){
        vec2 baseM=vec2(36.,-36.);
        vec2 arc=raspberry.xy-baseM;
        float h=clamp(dot(p-baseM,arc)/max(.01,dot(arc,arc)),0.,1.);
        vec2 toT=p-baseM-arc*h;
        vec2 warp=vec2(3.81,-4.1)*h*raspberry.w;
        float contact=H(length(toT)/(9.53-.62*h));
        float shadeT=H(length(toT-warp)/(8.21+1.67*h));
        float weight=smoothstep(.13,.54,raspberry.w);
        col*=1.-vec3(.277,.339,.313)*weight*(.47*contact+.66*shadeT);
        col+=vec3(.045,.012,.019)*weight*H((length(toT)-9.7)/4.21);
     }
   }
   if(coverDab[0].w+coverAir>.001)for(int j=0;j<3;j++){
     vec3 d=local-coverDab[j].xyz;
     float reach=length(d);
     float mark=coverDab[j].w;
     float qL=max(0.,dot(-d,pressLine));
     float away=length(d+pressLine*qL);
     float canopy=H(away/(10.7+.34*qL))*H(qL/48.);
     float shadowH=H(reach/23.)+.527*H(reach/49.);
     col*=1.-vec3(.166,.237,.223)*coverAir*((.434-.189*mark)*shadowH+(.769-.449*mark)*canopy);
     col+=vec3(.045,.012,.007)*coverAir*H((reach-18.)/16.);
     // A soft occlusion inside the compressed patch, followed by a
     // short warm meniscus. Head-local so it follows the recoil.
     col*=1.-mark*(vec3(.333,.385,.374)*H(reach/7.93)+vec3(.047,.107,.113)*H(reach/16.3));
     col+=mark*vec3(.056,.015,.007)*H((reach-12.)/6.4);
   }
  #endif
  if(cheekLoad>.0){
    float gapField=H((world.y-duetAnchor.y+19.)/49.)*H((world.x-duetAnchor.x)/51.)*H((world.z-duetAnchor.z)/144.);
    col+=cheekLoad*vec3(.167,.087,.076)*gapField*(1.-smoothstep(.053,.281,dot(col,vec3(.22,.71,.07))));
  }
  vec3 beam=magnet-world;
  float radius=length(beam);
  col=power*col+nova*(.046+(.38+.51*max(0.,dot(n,beam/max(.01,radius))))/(1.+radius*radius*.000019));
  if(clock>=78.493&&clock<81.){
    float t=clock-78.493;
    float wave=5.33*t+2.13*(1.-exp(-4.*t));
    float dx=wave-length(beam.xz)*.001;
    float outwards=1.-2.*smoothstep(-.181,.181,dx);
    vec3 src=normalize(vec3(beam.x*outwards,-.167*world.y-157.,beam.z*outwards));
    float lift=clamp(world.y*.001+.855,0.,2.);
    float k=exp(-abs(dx)*1.23)*exp(-lift*1.06)*smoothstep(.016,.119,t);
    col+=vec3(.973,.165,.068)*k*(.21+.592*max(dot(n,src),0.));
  }
  if(wellA.w+wellB.w+wellC.w>.0){
    vec3 incoming=returnFromWells(n,world)*(.641+.257*col);
    vec3 margin=max(vec3(.206),1.113-col);
    col+=incoming*margin/(margin+.527*incoming);
  }
  if(clock>=52.165&&clock<54.){
    // The luminous disc is behind and above his screen-right shoulder.
    float acE=powc(1.-facing,2.11);
    float arcE=H((world.y-732.-.237*world.x)/613.);
    float litE=smoothstep(-.21,.683,dot(n,vec3(.813,.27,-.469)));
    float fineE=1.-smoothstep(.231,.248,facing);
    col+=vec3(.116,.371,.685)*litE*(.39+.61*arcE)*(.73*acE+.27*fineE);
    col+=vec3(.08,.049,.227)*powc(1.-facing,2.93)*smoothstep(.314,.781,-n.x);
  }
  ${unravel}if(dust>.001||(dust<-.001&&world.x>0.)){ 
   float field=(world.x+world.y*.27)*.00041+.331*noise(world.xy*.011+world.z*.004)+.162*noise(world.xz*.053)+.07*noise(world.yz*.19)+.19;
   if(dust<0.)field+=(600.-1.654*world.x)*.00041;
     if(field<abs(dust))discard;
   col+=vec3(1.59,.74,2.37)*H((field-abs(dust))/.064);
  }
  // Second exposure: sample the same moving surface with a measured
  // bounce and lower the diffuse shoulder before any colour is clamped.
  if(dot(filmFill,filmFill)>.000001){
   float density=dot(col,vec3(.24,.67,.09));
   float edgeB=powc(1.-facing,1.88);
   float skyB=smoothstep(-.67,.97,n.y);
   vec3 bounceB=mix(vec3(.067,.045,.067),vec3(.154,.192,.259),skyB)*mix(fill,key,.27);
   col+=filmFill.x*bounceB*(1.-smoothstep(.051,.31,density))*(.11+.31*edgeB);
   col-=filmFill.y*.163*max(vec3(0.),col-.669);
   vec3 h=col-vec3(density);
   col-=filmFill.z*.033*h;
   #ifdef SKIN
    // Keep variation bound to the cheek or lid as the actor turns.
    float sc=1.-smoothstep(.6,2.75,length(fwidth(local)));
    float n0=noise(local.xy*.097+local.zz*.12)-.5;
    float n1=noise(local.xy*1.13+.24*local.z)-.5;
    col+=vec3(.061,.037,.036)*(n0+.63*n1*sc)*filmFill.w;
    col+=vec3(.041,.001,-.012)*filmFill.y*smoothstep(.43,.93,density);
    col+=vec3(.037,.008,.004)*filmFill.w*H((e+.06)/.36)*edgeB;
   #else
    float textile=1.-smoothstep(2.2,9.8,length(fwidth(local)));
    col*=1.+filmFill.w*(.047*textile*(noise(local.xz*.71+local.y*.38)-.5));
   #endif
  }
  #ifdef PAD_LACQUER
   if(clock>=77.546&&clock<81.){
     float hardN=smoothstep(77.546,77.973,clock);
     col=mix(col,vec3(.131,.049,.119)+vec3(.241,.031,.024)*l+.14*shineN*key,nail*digit*.836*hardN);
   }
  #endif
  gl_FragColor=vec4(max(col,vec3(0.)),1.);
 }`
export function material(color,body='',opts={}){
 const {pose={},defs={},accent='#ffffff',sheen=1}=opts
 return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:start+body+end,defines:defs,uniforms:{...sun,...pose,base:u(rgb(color)),accent:u(rgb(accent)),sheen:u(sheen)},side:T.DoubleSide})
}
const db=new Map()
export function cloth(col,s=.33){
 let id=col+'cloth'+s;if(db.has(id))return db.get(id)
 const m=material(col,`
 float filament=noise(local.xy*vec2(.74,1.88))-.47;
 float vshade=powc(dot(n,normalize(v-.55*L)),9.);
 float reflectance=smoothstep(.38,.41,dot(n,normalize(vec3(.46,.78,-.17))));
 float shadeStep=smoothstep(.73,.79,shine);
 col+=sheen*(key*(.053*shadeStep+.015*vshade)+shineEdge*.42+rim*.091*reflectance);
 col*=.82+.18*smoothstep(.26,.32,facing);
 vec2 woven=vec2(local.y+.42*local.x,local.x-.64*local.y+.61*local.z);
 float under=1.-smoothstep(.71,3.62,length(fwidth(woven)));
 float weave=sin(2.3*woven.x)*cos(1.5*woven.y);
 float nap=powc(1.-facing,2.17)*max(0.,dot(n,normalize(vec3(.16,.88,.35))));
 col+=filament*.006+.011*rim+under*weave*.008+nap*.086*key;
 col*=vec3(.94,.94,.974)+.096*soft;
 col+=setLight.x*vec3(.071,.093,.172)*(.24+.76*powc(1.-facing,1.6))*(.53+.47*n.y);
 `,{sheen:s});db.set(id,m);return m
}
export function metal(col='#deb061'){
 let id=col+'alloy';if(db.has(id))return db.get(id)
 const m=material(col,`
 vec3 r=reflect(-v,n);float h=.448+r.y*.435;
 float a=smoothstep(.325,.961,cos(12.69*h+sin(r.x*3.7)));
 col=base*(.196+(.483*soft+.371*a+.328*h)*key)+shineEdge*.693
  +key*(.477*powc(spec,37.)+.459*powc(dot(r,normalize(vec3(.6,.24,.5))),48.));
 if(clock>=99.&&clock<106.5)col=col*vec3(.827,.874,.902)+.033*rim*h;
 `);db.set(id,m);return m
}
export function meat(pale){
 const id=pale+'skin';if(db.has(id))return db.get(id)
 const m=material(pale,`vec3 d=mix(fill*vec3(.721,.539,.603),key,.09*soft+.91*stepLight);col=base*d+shineEdge*.46+smoothstep(.62,.67,shine)*key*.027;col*=.73+.27*smoothstep(.09,.134,facing);`);db.set(id,m);return m
}
export function ink(hex){let k=hex+'ink';if(!db.has(k))db.set(k,material(hex,'col=base;'));return db.get(k)}

