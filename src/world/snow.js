// Lament / benediction. The crossing has a common frosted road for both
// scenes. These are local washes, water and powder above its -855 mm survey.
import {sole} from '../load.js'
import {sink} from '../kneel.js'
import {snowRubble} from './snowRubble.js'
import {T,add,data,vec,point,random,ease,tau,sin,cos} from '../math.js'

export const active=(t,{place,street,weather})=>street==='snow'

const rainRate=1.047
import {prints,kneelTime as powderHit} from '../snowloss.js'

function batch(root,name,geometry,uniforms,order,vertexShader,fragmentShader){
 const mesh=add(root,geometry,new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false
 }))
 mesh.name=name
 mesh.renderOrder=order
 mesh.frustumCulled=false
 return mesh
}

function cards(sites,extras){
 const g=new T.InstancedBufferGeometry()
 data(g,'position',[-1,-1,0, 1,-1,0, 1,1,0, -1,1,0])
 g.setIndex([0,1,2,0,2,3])
 g.setAttribute('site',sites)
 if(extras)g.setAttribute('extra',extras)
 g.instanceCount=sites.count
 return g
}
const field=values=>new T.InstancedBufferAttribute(new Float32Array(values),4)
const paint=`
uniform float clock, winter, gathering, warmth, portrait;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1073,.119,.097));q+=dot(q,q.yzx+32.57);
 return fract((q.x+q.y)*q.z);
}
float wash(vec2 p){
 vec2 u=fract(p); u=u*u*(3.-2.*u); p=floor(p);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),u.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),u.x),u.y);
}
float bell(float a){return exp(-a*a);}
float line(float d,float w,float aa){
 return 1.-smoothstep(max(0.,w-aa),w+aa,abs(d));
}
`

// A broken reflection instead of glass. Streamlets and their travelling
// highlights share the drops' signed exposure clock, not wall time.
function surface(root,U){
 const g=new T.PlaneGeometry(36000,30000).rotateX(-Math.PI*.5).translate(0,-853,-5800)
 batch(root,'Runoff / first ice',g,U,5,`
 varying vec3 world;varying vec4 clipRain;
 void main(){
  world=position;
  clipRain=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_Position=clipRain;
 }`,paint+`
 uniform vec4 stance[3],rests[12];
 uniform sampler2D mirrorRain;
 varying vec4 clipRain;
 varying vec3 world;
 void main(){
  vec2 p=world.xz*.001;
  float dist=length(cameraPosition-world);
  float nearWash=1.-smoothstep(5800.,17400.,dist);
  float detail=nearWash*(1.-portrait*.8);
  vec2 q=mat2(.92,-.39,.39,.92)*p;
  float sky=wash(q*vec2(.58,.89));
  float pool=wash(q*vec2(1.12,1.65)+1.6);
  float fleck=wash(q*vec2(6.5,10.));
  float chip=wash(q*vec2(24.,47.));
  float tooth=(chip-.5)*.056+(fleck-.5)*.142;
  float h=sky+.38*pool+tooth;
  float aa=.009+fwidth(h);
  float shadow=0.,refill=0.;
  for(int i=0;i<3;i++){
   vec2 offset=world.xz-stance[i].xy;
   offset.x-=.24*offset.y;
   vec2 delta=offset*vec2(.81,1.1)/stance[i].z;
   float pad=1.-smoothstep(.25,1.7,length(delta));
   shadow=max(shadow,pad*(1.-stance[i].w));
   refill=max(refill,pad*stance[i].w);
  }
  vec3 color;
  float opacity;
  if(winter<.5){
   float wet=smoothstep(.645-aa,.645+aa,h);
   float band=wash(p*vec2(1.63,8.8)+vec2(clock*.067,-clock*.27));
   float flow=wash(q*vec2(8.3,42.)+vec2(0.,-clock*1.46));
   // A meandering thread splits around the high spots in the aggregate.
   float channel=q.x*.61+pool*.34+sky*.56+tooth*.37;
   float bank=abs(fract(channel)-.5);
   float gate=smoothstep(.27,.76,pool+.11*fleck);
   float width=.004+gate*(.013+.015*fleck);
   float filterWidth=.002+fwidth(channel);
   float stream=gate*(1.-smoothstep(width-filterWidth,width+filterWidth,bank));
   float silver=line(bank-width,.0026,filterWidth)*gate*smoothstep(.41,.86,band+.27*flow);
   float lip=line(h-.65,.016,aa)*smoothstep(.41,.78,band);
   vec2 ray=(world.xz-cameraPosition.xz)/max(200.,cameraPosition.y-world.y);
   float split=wash(ray*vec2(2.1,.5)+tooth+band*.038);
   float reflected=smoothstep(.26,.35,split+.061*flow);
   vec3 slate=vec3(.187,.222,.31)+.09*pool+.051*fleck+.033*chip;
   vec3 water=mix(vec3(.206,.261,.357),vec3(.395,.473,.593),reflected);
   water+=.12*(band-.42)+.063*sky+.04*flow;
   color=mix(slate,water,max(wet,stream*.91));
   color+=vec3(.46,.58,.72)*detail*(.3*lip+.29*silver+.12*stream*flow);
   color=mix(color,vec3(.268,.336,.45),.54*(1.-detail));
   opacity=(.54+.13*wet)*(1.-portrait*.45);
  }else{
   // Snow catches on the same edges, leaving islands of blue ice exposed.
   float level=h+.21*(fleck-.5)+.142*gathering;
   float cover=smoothstep(.59-aa,.64+aa,level);
   float ridge=line(level-.64,.028,aa)*(.3+.7*fleck);
   float feather=wash(q*vec2(2.95,22.5)+pool);
   vec3 blue=vec3(.398,.47,.605)+.131*pool+.087*feather+.038*chip;
   vec3 chalk=vec3(.633,.709,.836)+.089*sky+.072*(feather-.5)+.074*warmth*vec3(1.,.61,.31);
   color=mix(blue,chalk,cover)+vec3(.085,.084,.078)*ridge;
   color-=.086*line(level-.555,.043,aa)*(1.-cover);
   opacity=mix(.63+.17*cover,.958,refill);
   // A shallow pressure ridge is much fainter than the body's contact AO.
   vec2 scar=world.xz-vec2(1204.55,15.19);
   float pressScar=length(vec2(scar.x-.36*scar.y,scar.y*1.34));
   float oldMark=smoothstep(.35,.62,clock)*(1.-smoothstep(.85,2.86,clock));
   color+=vec3(.72,.81,.89)*(.093*line(pressScar-96.,7.,4.)-.078*bell(pressScar/83.))*oldMark;
  }
  // Small patches of standing water expose the same reflected camera
  // as the street. Sample on the tilted water normal, not a screen stamp.
  vec2 ray=vec2(.5)+vec2(-.5,.5)*clipRain.xy/clipRain.w;
  vec2 ripple=vec2(.013*(fleck-.5),.072*(wash(p*vec2(9.,56.)+.15*clock)-.52)+.016*(chip-.5));
  vec2 stepR=vec2(.002,.008)*(1.3-.48*pool);
  vec3 image=.493*texture2D(mirrorRain,ray+ripple).rgb+
    .254*(texture2D(mirrorRain,ray+ripple-stepR).rgb+texture2D(mirrorRain,ray+ripple+stepR).rgb);
  float wetGround=smoothstep(.81,.891,h)*(.124+.452*smoothstep(.61,.93,sky));
  float sheen=(.18+.26*shadow+wetGround)*(1.-.9*winter);
  color=mix(color,image*vec3(.653,.78,.917)+vec3(.079,.104,.159),sheen*(1.-portrait));
  color*=1.-.38*shadow;
  opacity*=1.-.41*shadow;
  float pressure=0.,river=0.;
  for(int i=0;i<12;i++){
   vec4 v=rests[i];
   if(v.w<.005)continue;
   vec2 offset=(world.xz-v.xy)/max(1.,v.z);
   float dist=length(offset)+.021*(chip-.5);
   float body=v.w*(.731*bell(dist/.88)+.41*bell(dist/1.67));
   pressure=max(body,pressure);
   river=max(river,line(dist-1.15,.041,.091)*v.w*chip);
  }
  color=mix(color,vec3(.025,.024,.064),min(1.,pressure));
  color+=vec3(.41,.52,.627)*river*(1.-winter)*.39;
  gl_FragColor=vec4(color,max(opacity,pressure*.96)*(.43+.57*nearWash));
 }`)
}

// In the low angles the upper bank is seen through gaps in the towers.
// Two concentric arcs let the sill of fog slide past the more distant veil.
function mist(root,U){
 const g=new T.BufferGeometry(),p=[],index=[],layer=[]
 for(const radius of [8050,3650]){
  for(let j=0;j<=32;j++){
   const a=(j/32-.5)*3.5,i=p.length/3
   for(let y of [-855,radius>4000?17100:1050]){
    p.push(radius*sin(a),y,-radius*cos(a))
    layer.push(radius>4000?1:0)
   }
   if(j<32)index.push(i,i+2,i+1,i+1,i+2,i+3)
  }
 }
 data(g,'position',p);data(g,'bank',layer,1);g.setIndex(index)
 batch(root,'Ice fog · two depths',g,U,8,`
 attribute float bank;
 varying vec3 world;
 varying float farBank;
 void main(){
  world=position;farBank=bank;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,paint+`
 varying vec3 world;
 varying float farBank;
 void main(){
  vec2 q=vec2(world.x-.38*world.z,world.y+855.)*.001;
  float h=q.y;
  q.x+=clock*mix(-.26,.17,winter);
  vec2 u=q*vec2(.21,.55+1.3*(1.-farBank));
  float a=wash(u+farBank*6.);
  float b=wash(u*vec2(2.42,3.2)+.69*a-vec2(clock*.081,0.));
  float w=.56*a+.3*b+.14*wash(u*vec2(7.4,9.1)+b*.6);
  float roll=bell((h-.39-w*.83)*1.46);
  float high=smoothstep(1.,8.,h);
  float ray=smoothstep(.56,.76,w);
  vec3 shade=mix(vec3(.424,.496,.605),vec3(.177,.201,.319),high);
  shade+=vec3(.08,.092,.118)*(w-.51)+.062*ray;
  vec3 frost=mix(vec3(.682,.76,.887),vec3(.489,.55,.732),high);
  frost+=vec3(.133,.073,.058)*warmth*(1.-high*.79)+.14*(w-.41)+.075*ray;
  vec3 color=mix(shade,frost,winter);
  float strength=mix(.32+.27*w+.13*roll,.19+.31*w+.15*roll,winter);
  if(farBank<.5){
   strength=roll*(.063+.33*smoothstep(.4,.69,w))*(1.-smoothstep(.99,1.84,h));
   color+=.082;
  }
  gl_FragColor=vec4(color,strength*smoothstep(0.,.46,h));
 }`)
}

// A few waterlogged leaves, not an airborne confetti layer. The split
// highlight down the central fold keeps their scale legible from overhead.
function leaves(root,U){
 const sites=field([-940,-335,94,-.76, 1070,-1740,103,1.26, -490,-1630,81,.15,
  -1555,-2825,82,-1.7, 679,195,72,2.3, -1225,720,83,1.52, 2090,-410,97,-.47])
 return batch(root,'Last leaves in the pools',cards(sites),U,7,`
 attribute vec4 site;
 uniform float clock;
 varying vec2 uvLeaf;
 void main(){
  uvLeaf=position.xy;
  float a=site.w+.064*sin(clock*1.94+site.x);
  vec2 center=site.xy+vec2(14.*sin(clock+site.z),clock*11.);
  vec2 p=center+mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(.53,-1.)*uvLeaf*site.z;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,-851.,p.y,1.);
 }`,paint+`
 varying vec2 uvLeaf;
 void main(){
  vec2 p=uvLeaf; p.x+=.19*p.y*p.y;
  float width=(1.-pow(abs(p.y+.09),1.37)*1.33)*(.75+.44*p.y);
  float d=abs(p.x)-width;
  float aa=max(.017,fwidth(p.x));
  float edge=1.-smoothstep(-aa,aa,d);
  float stem=line(p.x,.034,aa)*smoothstep(-.83,-.41,p.y);
  float vein=line(fract((p.y+.32*abs(p.x))*3.)-.5,.026,aa);
  vec3 c=mix(vec3(.041,.109,.131),vec3(.105,.189,.167),smoothstep(-.1,.1,p.x));
  c+=.125*stem+.068*vein+.21*line(d+.076,.043,aa)*smoothstep(.05,.24,p.x);
  float rim=line(d-.12,.037,aa)*smoothstep(.0,.46,-p.x);
  gl_FragColor=vec4(mix(c,vec3(.642,.707,.8),rim),max(max(edge,stem),rim*.68)*.96);
 }`)
}

// Tangent-plane distances to the posed faces and palms. A slow feather
// removes *our* foreground marks before they can stripe an eye or a grip.
const protection=`
uniform vec3 clearings[9];
float clearOfCast(vec4 eye){
 vec2 xy=eye.xy/max(1.,-eye.z);
 float d=4.;
 for(int i=0;i<9;i++){
  vec2 q=(xy-clearings[i].xy)*clearings[i].z;
  d=min(d,dot(q,q));
 }
 return smoothstep(.87,1.84,d);
}
`

// Each site stores an actual landing (x,z,phase,radius). Negative age
// is the descending bead. Positive age is the capillary wave and spray.
// Both branches therefore retrace the same contact on the reverse run.
function rainfall(root,U,R){
 const strikes=[]
 for(let i=0;i<1030;i++){
  const x=R(-3770,4370),z=R(-7750,1910)
  if(x*x+z*z<300*300)continue
  strikes.push(x,z,R(-.91,5.65),R(48,114)+R()**4*90)
 }
 // Wider ripples near the leaves, and hanging lenses beside (not on)
 // the face during the lift. The latter reverse before reaching the road.
 strikes.push(-944,-292,.448,185, 688,239,.59,155, 998,-1652,1.7,203,
  -1550,-2810,1.90,178, -803,182,3.34,192, 815,-295,3.23,171)
 const lenses=field([509,236,4.3278,260, 291,-14,4.3032,210, 709,-12,4.307,238,
  667,-239,4.3157,215, 238,128,4.2932,212, 648,204,4.301,227])
 // Shin planted at the scripted hit, 67.386. This is a wave only.
 const pad=sink(67.386,1,0,0).focus
 strikes.push(pad.x,pad.z,rainRate*(67.386-66),523)
 const sites=field(strikes)
 const drops=batch(root,'Needles / suspended glass',cards(sites),U,9,protection+`
 attribute vec4 site;
 uniform float clock, still, velocity;
 varying vec2 xy;
 varying float strength, bead;
 #ifdef LENS
 varying vec2 horizon;
 #endif
 void main(){
  float age=clock-site.z;
  float speed=3400.+site.w*14.;
  #ifdef LENS
   speed=3810.;
  #endif
  float h=-age*speed;
  if(h<0.||h>6400.||site.w>400.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 tilt=vec3(-.41,1.,.065);
  vec3 p=vec3(site.x,-852.,site.y)+h*tilt;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float z=max(1.,-eye.z);
  float k=site.w/210.;
  float focus=smoothstep(120.,420.,z)*(1.-smoothstep(3200.,10900.,z));
  float r=clamp((1.16+2.52*k)*(1.+.31*still),.00155*z,.013*z);
  float tail=min(66.+82.*k,z*.135)*velocity;
  strength=focus*clearOfCast(eye)*(.34+.5*k)*(.47+.53*still);
  strength*=smoothstep(0.,14.,h)*(1.-smoothstep(5200.,6400.,h));
  #ifdef LENS
   horizon=eye.xy/z;
   r=min(.0094*z,r+.036*(site.w-205.))*smoothstep(.71,.98,still)*smoothstep(.01,.68,strength);
   tail*=.24;
  #endif
  float halfHeight=1.68*r+.5*abs(tail);
  bead=1.68*r/max(.001,halfHeight);
  vec2 axis=(modelViewMatrix*vec4(tilt,0.)).xy;
  axis/=max(.001,length(axis));
  xy=position.xy;
  eye.xy+=mat2(axis.y,-axis.x,axis.x,axis.y)*vec2(xy.x*r*1.33,xy.y*halfHeight+.5*tail);
  gl_Position=projectionMatrix*eye;
 }`,paint+`
 varying vec2 xy;
 varying float strength,bead;
 #ifdef LENS
 varying vec2 horizon;
 #endif
 void main(){
  vec2 p=vec2(xy.x*1.48,(xy.y+.155)*1.52);
  p.x*=1.+.27*p.y;
  float d=length(p),aa=clamp(fwidth(d)*.65,.025,.48);
  float rim=line(d-.81,.104,aa)*smoothstep(-.02,.89,-p.y+.29*p.x);
  float glint=bell(length((p-vec2(-.24,.37))*vec2(4.1,5.7)));
  #ifdef LENS
   if(d>.98)discard;
   // Bow the reflected sky around the dark core, with a double pin light.
   float edge=p.y+(.16+horizon.x)*p.x+.43*d*d-horizon.y;
   float sky=smoothstep(.06,.22,edge);
   vec3 cut=mix(vec3(.204,.318,.459),vec3(.587,.729,.874),sky);
   cut+=vec3(.17,.228,.29)*smoothstep(.52,.918,d);
   float pin=1.-smoothstep(.033,.103,length(p-vec2(.12,.56)));
   float silver=clamp(rim*1.23+glint*1.39+pin*.89,0.,1.);
   float meniscus=smoothstep(.047,.91,d);
   float reflection=.121+.267*meniscus+.572*silver;
   // At the shoulder the transmission term dominates. Keep only the
   // sky / lamp reflection on the outer half of the meniscus.
   vec3 water=mix(cut,vec3(.934,.963,1.),silver);
   water*=.759+.245*sky;
   float taper=1.-smoothstep(.81,.981,d);
   gl_FragColor=vec4(water,taper*reflection*smoothstep(.02,.536,strength));
  #else
   float streak=bell(xy.x*3.48)*(1.-smoothstep(.15,1.,abs(xy.y)));
   float body=1.-smoothstep(.96-aa,.96+aa,d);
   float small=1.-smoothstep(.113,.169+aa*.48,length(p-vec2(.084,1.35)));
   vec3 silver=vec3(.754,.876,.979);
   vec3 glass=mix(vec3(.12,.173,.265),vec3(.449,.586,.707),smoothstep(-.16,.27,p.y));
   glass=mix(glass,vec3(.949,.992,1.),min(1.,rim+glint*1.3+small));
   float lens=body*(.44+.51*rim+.51*glint)+.69*small;
   gl_FragColor=vec4(mix(silver,glass,bead),strength*mix(streak,lens,bead));
  #endif
 }`)
 // These few drops enter the focus plane during the hold. Give only
 // their actual silhouettes depth so the film lens can resolve the rim.
 const glass=batch(root,'Held meniscus',cards(lenses),U,10,drops.material.vertexShader,drops.material.fragmentShader)
 glass.material.defines={LENS:1}
 glass.material.depthWrite=true
 const rings=batch(root,'Interrupted menisci',cards(sites),U,6,`
 attribute vec4 site;
 uniform float clock;
 varying vec2 uvWave;
 varying float life, seed, scale, strength;
 void main(){
  float age=clock-site.z;
  life=age/(.414+site.w*.00231);
  if(life<0.||life>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  uvWave=position.xy;
  seed=fract(site.z*13.07)*6.28;
  scale=site.w;
  vec2 q=site.xy+vec2(1.,-1.)*uvWave*site.w;
  vec4 eye=modelViewMatrix*vec4(q.x,-852.,q.y,1.);
  strength=(1.-smoothstep(6000.,12800.,-eye.z))*min(1.,.47+.004*scale);
  gl_Position=projectionMatrix*eye;
 }`,paint+`
 varying vec2 uvWave;
 varying float life,seed,scale,strength;
 void main(){
  float r=length(uvWave);
  vec2 u=uvWave/max(.015,r);
  float s=sin(seed+u.x*6.+2.*u.y)+.66*sin(5.*u.y-3.*u.x+seed*.73);
  float grain=wash(u*11.+seed);
  float dash=smoothstep(-.92,.17,s+.61*(grain-.5));
  float crest=.059+.827*life*(1.71-.71*life);
  float blow=smoothstep(272.,421.,scale);
  float grit=wash(uvWave*3.7+seed);
  float d=r-crest+.009*s+.016*(grain-.5)+(.018+.038*blow)*(grit-.524);
  float aa=max(.004,.67*fwidth(r));
  float w=(.018+2.1/scale)*(1.13-.43*life)*(1.-.578*blow);
  float arc=line(d,w,aa)*(.17+.83*dash);
  float wake=line(d+.125,w*.72,aa)*smoothstep(.03,.17,life)*smoothstep(-.37,.48,.34-s);
  wake+=.71*line(d+.249,w*.64,aa)*smoothstep(.15,.39,life)*dash;
  float trough=line(d-.058,w*1.3,aa)*(.39+.61*dash)+.59*line(d+.169,w,aa);
  float foam=line(d-.079,w*.76,aa)*smoothstep(.58,.89,grain);
  float gleam=arc+.68*wake+.83*foam;
  float k=strength*smoothstep(0.,.048,life)*(1.-smoothstep(.22,1.,life))*(1.-.81*portrait);
  k*=mix(.43+.39*smoothstep(.154,.782,grit),.179+.795*grit,blow);
  vec3 col=mix(vec3(.099,.156,.256),vec3(.753,.838,.922),smoothstep(.0,.64,gleam));
  gl_FragColor=vec4(col,k*min(.86,.49*trough+.78*gleam));
 }`)
 return {drops,glass,rings,strikes}
}

function spray(root,U,R,strikes){
 const sites=[],bits=[]
 function fan(x,z,time,r,count){
  for(let j=0;j<count;j++){
   const knee=r>400,angle=tau*(j+R(.01,.94))/count
   const range=knee?R(116,368):r*R(.09,.46)
   sites.push(x,z,time,r)
   const carry=knee&&time>0&&time<2&&x<0?(1+.43*sin(angle+1.147)):1
   bits.push(range*cos(angle)*carry,range*sin(angle)*carry,knee?R(17,127):R(7,42),R())
  }
 }
 for(let i=0;i<strikes.length;i+=4){
  const radius=strikes[i+3]
  if(radius>98)fan(strikes[i],strikes[i+1],strikes[i+2],radius,radius>400?62:4)
 }
 // First brush of the left trouser with the snow, just before the insert.
 const powderStart=sites.length/4
 const knee=prints[2]
 fan(knee.x,knee.z,knee.at-99,knee.r,knee.n)
 // Don't advance the weather noise stream when adding footprint sprays.
 R=random(455028)
 for(const {at,x,z,r,n} of prints.slice(0,2))fan(x,z,at-99,r,n)
 const uniforms={...U,powderStart:{value:powderStart}}
 return batch(root,'Crown spray / kicked powder',cards(field(sites),field(bits)),uniforms,10,`
 attribute vec4 site,extra;
 uniform float clock,winter;
 uniform int powderStart;
 varying vec2 mark;
 varying float alpha;
 void main(){
  if((gl_InstanceID>=powderStart)!=(winter>.5)){gl_Position=vec4(2.,2.,2.,1.);return;}
  float age=clock-site.z;
  float u=age/(sqrt(8.*extra.z/9810.)*(1.+.37*winter));
  if(u<0.||u>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec2 q=site.xy+extra.xy*(.135+.865*u*(1.61-.61*u));
  float h=4.*u*(1.-u)*extra.z;
  vec4 eye=modelViewMatrix*vec4(q.x,-852.+h,q.y,1.);
  float size=max(2.1+extra.w*3.2+2.*winter,-eye.z*.0016);
  mark=position.xy;
  eye.xy+=mark*size*vec2(.82,1.34-.32*winter);
  gl_Position=projectionMatrix*eye;
  alpha=(1.-smoothstep(.53,1.,u))*(.29+.69*extra.w);
 }`,`
 varying vec2 mark;
 varying float alpha;
 void main(){
  float d=length(mark);
  gl_FragColor=vec4(mix(vec3(.92,.967,1.),vec3(.59,.727,.84),d),alpha*(1.-smoothstep(.36,.98,d)));
 }`)
}

// Wind packs broad shelves on the windward side and breaks their lower
// edges into shorter lobes. The same shallow section forms the stone caps.
function drifts(root,U,R){
 const g=new T.InstancedBufferGeometry(),p=[],index=[],sites=[],shape=[],banks=[]
 const profile=[[0,1],[.29,.983],[.58,.88],[.8,.71],[.925,.54],[.98,.27],[1,0],[1.11,-.26],[1.27,-.55]]
 const n=26
 for(let row=0;row<profile.length;row++){
  const [r,h]=profile[row]
  for(let j=0;j<=n;j++){
   const a=tau*j/n,i=p.length/3
   p.push(r*cos(a),h,r*sin(a))
   if(row&&j)index.push(i-n-2,i-n-1,i-1, i-1,i-n-1,i)
  }
 }
 data(g,'position',p);g.setIndex(index)
 function drift(x,z,y,w,d,h,a){
  banks.push([x,y,z,h,w,d,a,R(0,tau)])
 }
 // Surveyed crown positions and half-spans of the larger crossing stones,
 // in mm above the road after the crossing's 0.865 frost compression.
 for(const cap of [
  [-10131,-7846,517,424,465,104,1.35],[-6070,-7977,357,272,247,87,-1.56],
  [-4997,-10778,237,212,222,83,-2.91],[-1272,-9829,517,675,986,129,-2.91],
  [-1263,-10902,395,560,568,89,-2.62],[-484,-12990,753,171,244,87,-.66],
  [318,-11133,548,510,342,107,-2.88],[1973,-13016,636,295,324,108,-2.37],
  [6054,-15348,685,508,751,121,-2.94],[6515,-7236,875,349,542,136,1.16]
 ])drift(...cap)
 for(const [x,z,w,d,h,a] of [
  [-1820,-890,810,281,71,-.4],[1940,-181,1010,418,99,.15],
  [-274,-2520,987,299,82,-.37],[1450,-3290,1402,565,136,.29],
  [-2880,-4610,1879,738,174,-.17],[3400,-5320,1479,550,116,-.24],
  [-4890,-7340,2560,822,226,.24],[-439,-8140,2346,1032,184,-.11],
  [2470,-9270,1780,657,241,.16],[6150,-6550,1838,626,233,-.27],
  [-9780,-9240,3505,1300,274,.28],[-3460,-12510,3180,1170,263,-.1],
  [1170,-15420,3870,1344,306,.11]
 ]){
  drift(x,z,0,w,d,h*1.29,a)
  for(let j=0;j<6;j++){
   const b=R(0,tau),u=w*cos(b),v=d*sin(b)
   const k=R(.18,.52)
   const span=w*k,depth=Math.max(span*.48,d*R(.27,.94))
   drift(x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a),0,span,depth,h*k*R(.91,1.72),a+R(-.43,.43))
  }
 }
 // Back to front for the dolly lane. Leave the continuous road depth
 // intact so distant drifts do not ink a hard contour across the grips.
 for(const [x,y,z,h,w,d,a,f] of banks.sort((a,b)=>a[2]-b[2])){
  sites.push(x,y,z,h)
  shape.push(w,d,a,f)
 }
 g.setAttribute('site',field(sites));g.setAttribute('extra',field(shape))
 g.instanceCount=sites.length/4
 return batch(root,'Leeward shelves · first accumulation',g,U,6,`
 attribute vec4 site,extra;
 uniform float gathering;
 varying vec3 world;
 varying float top,shade;
 void main(){
  float a=extra.z,f=extra.w;
  vec2 q=position.xz;
  mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
  float r=length(q);
  vec2 u=q/max(.01,r);
  float edge=sin(5.*u.x+3.*u.y+f)+.49*cos(9.*u.y+2.*f)+.32*sin(13.*u.x-f);
  bool cap=site.y>0.;
  vec2 p=site.xz+turn*(extra.xy*q*(1.+.098*edge+.053*gathering));
  top=position.y;
  float h=top*(.79+.29*gathering)*(.98+.15*edge*r+.17*q.x);
  if(!cap)h=max(0.,h);
  world=vec3(p.x,-852.+site.y+site.w*h,p.y);
  shade=dot(turn*q,vec2(-.42,-.53))+.65*top+.066*edge*r;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
 }`,paint+`
 varying vec3 world;
 varying float top,shade;
 void main(){
  float tooth=wash(.018*world.xz)+.4*wash(.062*world.xz)-.68;
  float sun=shade+.085*tooth;
  float side=smoothstep(.09,.18,sun);
  vec3 ice=mix(vec3(.457,.522,.67),vec3(.707,.783,.881),.56*side+.42*top);
  vec3 powder=vec3(.813,.861,.938)+vec3(.079,.038,.016)*warmth;
  vec3 c=mix(ice,powder,smoothstep(.39,.465,sun));
  c+=.051*tooth-.059*(1.-smoothstep(.01,.34,top));
  gl_FragColor=vec4(c,.91*smoothstep(-.51,.08,top));
 }`)
}

function snowfall(root,U,R){
 const sites=[],bits=[]
 for(let i=0;i<2620;i++){
  const close=i<1010
  const x=close?R(-1400,2150):R(-6760,6760)
  const z=close?R(-1660,2760):R(-11280,-890)
  sites.push(x,R(0,5250),z,3.6+R()**1.55*12.6)
  bits.push(R(297,671),R(0,tau),R(),R())
 }
 return batch(root,'Slow tumbling snow',cards(field(sites),field(bits)),U,9,protection+`
 attribute vec4 site,extra;
 uniform float clock,focusPlane;
 varying vec2 uvFlake;
 varying float strength,soft,seed;
 void main(){
  float fall=extra.x,phase=extra.y;
  float h=mod(site.y-clock*fall,5250.)-489.;
  // At touchdown stop both the fall and the lateral motion. The grain
  // settles into the wash before wrapping in the empty space above frame.
  float t=clock+min(0.,h)/fall;
  float gust=.85*t+phase;
  float slip=sin(gust)*126.+28.6*sin(2.42*t+phase);
  vec3 p=vec3(site.x-t*(54.+extra.z*74.)+slip,
    -851.+max(0.,h),site.z+91.*cos(gust)+28.*sin(t*1.74+phase));
  vec4 eye=modelViewMatrix*vec4(p,1.);
  float z=max(1.,-eye.z);
  float fade=smoothstep(147.,463.,z)*(1.-smoothstep(4860.,12700.,z));
  float spin=phase+t*(.74+extra.z*1.6)+.5*cos(gust);
  float tilt=.47+.53*abs(cos(spin*.88));
  // The circle of confusion is angular, so a nearby flake expands
  // about its own centre as the lens racks toward the actors. Conserve
  // the intercepted area: enlarging a plate mustn't light the coat.
  float size=clamp(site.w,.00148*z,.015*z);
  float circle=min(.026*z,12.31*abs(1.-z/max(90.,focusPlane)));
  float projected=sqrt(size*size+circle*circle);
  float areaRatio=(size*size)/(projected*projected);
  seed=extra.w;
  soft=1.-areaRatio;
  strength=clearOfCast(eye)*fade*(.4+.43*seed+.13*tilt)*areaRatio;
  tilt=mix(tilt,1.,soft);
  strength*=.72+.23*tilt;
  strength*=smoothstep(-458.,-70.,h)*(1.-smoothstep(3840.,4700.,h));
  uvFlake=position.xy;
  eye.xy+=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*
    (uvFlake*vec2(1.,tilt))*projected;
  gl_Position=projectionMatrix*eye;
 }`,paint+`
 varying vec2 uvFlake;
 varying float strength,soft,seed;
 void main(){
  vec2 p=uvFlake;
  float d=length(p);
  vec2 u=p/max(.001,d);
  float facet=u.x*(4.*u.x*u.x-3.);
  float serration=.72*facet*facet+.28*sin(12.*u.y+9.*seed)*cos(u.x*7.);
  float shape=d+(.084+.267*seed)*serration+.098*u.y+.145*u.x*(seed-.5);
  float aa=clamp(fwidth(d)*.67,.107,.43)+sqrt(soft)*.326;
  float plate=1.-smoothstep(.706-aa,.706+aa,shape);
  float bud=1.-smoothstep(.14-aa*.48,.207+aa*.43,length(p-vec2(.46,.41*seed)));
  float rim=1.-smoothstep(.44,.842,d);
  float cluster=(.63+.37*smoothstep(.12,.61,facet*facet+.19*u.y))*max(plate,bud*seed);
  float frost=smoothstep(-.32,.17,.47-p.y-shape*.5+.27*seed);
  vec3 c=mix(vec3(.551,.673,.811),vec3(.917,.967,1.),frost);
  c+=warmth*vec3(.063,.017,-.02);
  float a=mix(cluster,.451*rim*(.61+.39*bell(d*2.1)),smoothstep(.02,.87,sqrt(soft)));
  gl_FragColor=vec4(c,strength*a);
 }`)
}

export function create(root,cam){
 const R=random(170645)
 const stance=Array.from({length:3},()=>new T.Vector4())
 const rests=Array.from({length:12},()=>new T.Vector4())
 const clearings=Array.from({length:9},()=>vec())
 const U={
  stance:{value:stance},clearings:{value:clearings},rests:{value:rests},mirrorRain:{value:null},
  clock:{value:0},winter:{value:0},gathering:{value:0},warmth:{value:0},
  still:{value:0},velocity:{value:1},portrait:{value:0},focusPlane:{value:2250}
 }
 surface(root,U)
 mist(root,U)
 const foliage=leaves(root,U)
 const {drops,glass,rings,strikes}=rainfall(root,U,R)
 const crowns=spray(root,U,R,strikes)
 const banks=drifts(root,U,R),flakes=snowfall(root,U,R)
 let fallout
 const view=vec()
 function protect(node,i,y,z,r,camera){
  view.set(0,y,z).applyMatrix4(node.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
  const depth=-view.z
  if(depth>1)clearings[i].set(view.x/depth,view.y/depth,depth/r)
  return depth
 }
 return function frame(t,{cam:camera=cam,air,cast,actors,mirrorMap}){
  U.mirrorRain.value=mirrorMap
  for(const q of rests)q.w=0
  const rain=air.mode===1
  if(rain&&t>=66&&t<72)fallout??=snowRubble(root)
  if(fallout)fallout.visible=rain&&t>=66&&t<72
  foliage.visible=drops.visible=rings.visible=rain
  glass.visible=rain&&air.still>.71
  crowns.visible=rain||(t>=prints[0].at&&t<powderHit+.45)
  flakes.visible=banks.visible=!rain
  U.winter.value=+!rain
  // Follow the integrated phase in sequence.lament, including both ends
  // of its hold. Velocity only controls the signed exposure length.
  U.clock.value=rain?air.phase-rainRate*66:t-99
  U.still.value=air.still??0
  U.velocity.value=rain?Math.min(1,Math.max(0,(70.11-t)/.59))-.514*Math.max(0,t-70.61)/rainRate:0
  U.gathering.value=ease(99,106.5,t)
  U.warmth.value=.4*ease(101.4,102.5,t)+.6*ease(104.323,105.711,t)
  let closest=Infinity
  for(let i=0;i<3;i++){
   const contact=actors[i],a=cast[i],j=i*3
   // As the second figure dissolves, let powder close over the dark
   // footprint. The crossing itself still has a contact until the cut.
   const refill=i===1&&!rain&&t<102?ease(99.539,99.936,t):0
   if(contact)stance[i].set(contact[0],contact[1],Math.max(1,contact[2]),refill)
   else stance[i].set(50000,50000,1,0)
   for(let k=j;k<j+3;k++)clearings[k].set(10,10,1)
   if(!a?.body.visible)continue
   for(const [index,g] of a.guides.entries()){
     const p=point(g.foot,0,-70,56),toe=point(g.foot,0,-56,171),knee=point(g.shin,0,0,0)
     const q=4*i+index*2
     if(!rain&&t>=99){
       // Rolling heel: the load is at the toe, not on the ankle centre.
       const support=sole(g.foot),lift=ease(19,129,p.y-support.y)
       p.lerp(support,.932*lift)
       rests[q].set(p.x,p.z,108-25*lift,ease(-720,-852,support.y)*(1-refill))
     }else rests[q].set(p.x,p.z,108,ease(-645,-844,p.y)*(1-refill))
     const fold=rain?ease(-652,-782,knee.y):ease(-695,-783,knee.y)
     const a0=fold>.15?knee:toe
     rests[q+1].set(a0.x,a0.z,fold>.15?(rain?116:91):88,(fold>.15?fold:ease(-720,-831,toe.y))*(1-refill))
   }
   closest=Math.min(closest,protect(a.root,j,-13,37,132,camera))
   protect(a.guides[0].palm.node,j+1,75,0,111,camera)
   protect(a.guides[1].palm.node,j+2,75,0,111,camera)
  }
  U.portrait.value=ease(1280,662,closest)
  U.focusPlane.value=Math.max(150,Math.min(10500,closest))
 }
}
