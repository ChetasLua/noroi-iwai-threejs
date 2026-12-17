// Kuantan. World millimetres, +Y up, the breakers run towards +Z.
// All three layers share the edit clock; a seek never needs a tide history.
import {colony} from './channel.js'
import {shading,macroBeach} from './sandprint.js'
import {T,group,add,vec,Quilt,sin,cos,tau,random,profile,ease} from './math.js'

const coastVaryings=`
 uniform float time;
 varying vec3 world;
 varying vec3 wash; // signed distance offshore, uprush, incoming velocity
 varying vec4 wave; // height phase, shore-facing slope, set strength, cross sea
`

const coastVertex=coastVaryings+`
 float shore(float x){
  return -2380.+.131*x-1030.*smoothstep(2900.,6100.,abs(x))
         +227.*sin(.0013*x)+137.*cos(.0023*x);
 }
 void main(){
  // Spend the grid on the first twelve metres. The camera never faces inland.
  float u=.5-.5*position.z;
  float x=position.x*(9940.+164000.*pow(abs(position.x),10.));
  float z=2550.-16500.*u-160000.*pow(u,14.);
  float d=shore(x)-z;
  float depth=max(d,0.);

  // Blend the curved isobaths into the direction of the offshore swell.
  // Integrating a decreasing wave number compresses the train on the shelf
  // without changing its period. The same shore phase drives the swash.
  float offshoreSpan=mix(depth,max(0.,-z-2380.),smoothstep(0.,8500.,depth));
  float arrival=2.27*time+.00028*x+.58*sin(.00107*x-.32)+.25*sin(.00191*x+.41);
  float seaPhase=2.27*time+.00031*x+.45*sin(.00069*x+.43);
  float phase=mix(arrival,seaPhase,smoothstep(0.,5600.,depth))
              +.00144*offshoreSpan+4.25*(1.-exp(-offshoreSpan/1560.));
  float crossSea=sin(.00279*offshoreSpan-.00119*x+2.87*time+.61*sin(.00075*x));
  float groupWave=.51+.31*sin(.00074*offshoreSpan-.00132*x+.91*time)
                     +.18*cos(.00037*offshoreSpan+.00057*x+1.19*time);
  float shelf=1.-smoothstep(2050.,9800.,depth);
  // A short diagonal set overtakes part of the main train. Its energy
  // dies on the dry shelf, so neither footing nor the prop datum moves.
  float packet=sin(.0037*offshoreSpan+.0043*x+3.61*time+.67*crossSea);
  float crossing=packet*(.62+.38*sin(.0013*x+.0021*depth+time));
  phase+=(.36*crossSea+.247*crossing*shelf)*smoothstep(0.,1800.,depth);
  phase-=.32*shelf*(1.-cos(phase)); // short face, longer back
  float c=cos(phase),f=-sin(phase);
  wave=vec4(c,f,groupWave,crossSea+.41*crossing*shelf);

  float run=(338.+68.*sin(.0026*x+.29*time))*sin(arrival-.16)
             +52.*sin(2.*arrival-.3)+51.*sin(.0041*x-.59*time);
  wash=vec3(d,run,cos(arrival-.16));
  // Limit the back slope at grazing angles: an occluding wall would also
  // draw an unwanted black contour through the depth-of-field pass.
  float steep=c+.16*(2.*c*c-1.)*shelf+.12*crossSea+.15*shelf*crossing;
  float rise=smoothstep(20.,1420.,depth)*(1.-smoothstep(6900.,16200.,depth));
  float h=rise*(27.+20.*groupWave+7.*shelf)*steep;
  // Keep the standing area and the falling-glasses insert at the original level.
  h-=63.*smoothstep(-1480.,130.,d);
  h+=10.*smoothstep(0.,152.,d+run)*(1.-smoothstep(100.,640.,d));
  world=vec3(x,-855.+h,z);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }
`

const surf=coastVaryings+`
 float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.137,.177,.149));
  a+=dot(a,a.yzx+19.71);return fract(a.z*(a.y+a.x));
 }
 float paint(vec2 p){
  vec2 i=floor(p),s=fract(p);s=s*s*(3.-2.*s);
  return mix(mix(hash(i),hash(i+vec2(1,0)),s.x),mix(hash(i+vec2(0,1)),hash(i+1.),s.x),s.y);
 }
 float bell(float x){return exp(-x*x);}
 float spot(vec2 p){return exp(-dot(p,p));}

 // Negative spaces in stretched, torn sheets of foam.
 float lace(vec2 p){
  vec2 cell=floor(p),f=fract(p);float d=1.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 u=vec2(float(i),float(j));
   vec2 v=u-f+.18+.64*vec2(hash(cell+u),hash(cell+u+5.85));
   d=min(d,dot(v,v));
  }
  return d;
 }

 // One clustered band of broken shells below the wind ripples. The
 // offset from the jittered cell centre is bounded so fragments cannot
 // pop at a cell boundary. Use the same position for the short shadow.
 vec3 shellBank(vec2 p,float foot,float band){
  vec2 cell=vec2(p.x+.32*p.y,p.y)/vec2(149.,117.);
  vec2 k=floor(cell);
  float h=hash(k),m=hash(k+17.4);
  float count=band*smoothstep(.48,.64,hash(k+1.31))*(1.-smoothstep(9.,34.,foot));
  vec2 q=fract(cell)-.5-.44*(vec2(h,m)-.5);
  q.x+=q.y*(.63-h*1.26);
  q/=vec2(.058+.12*m,.081+.062*h);
  float aa=min(.94,.16+.044*foot);
  float lip=length(q)+.32*max(0.,q.y+.39*q.x);
  float chip=1.-smoothstep(.88-aa,1.+aa,lip);
  float castShadow=spot((q-vec2(.43,-.58))*.79);
  vec3 sun=mix(vec3(.242,.22,.204),vec3(-.21,-.194,-.154),smoothstep(.19,.26,h));
  return count*(sun*chip-vec3(.28,.217,.18)*castShadow);
 }
 // First metre of the leaning bole. The day key comes from (-.536,.57,.65);
 // project a point on the flared trunk onto y=-855 along the same ray.
 float trunkShade(vec2 p,vec2 foot,vec2 run,float width){
  vec2 delta=p-foot;
  float h=clamp(dot(delta,run)/dot(run,run),0.,1.);
  float edge=length(delta-h*run);
  float r=width*(.58+.42*exp(-h*6.4));
  return (1.-smoothstep(r*.46,r+18.+h*169.,edge))*(1.-smoothstep(.46,1.,h));
 }
 ${shading}
 vec3 sandAt(vec2 p,float line,float sunPath,float foot){
  float bed=paint(p*.00157);
  vec2 rake=vec2(p.x-.33*p.y,p.y+.27*p.x+57.*bed);
  float drift=paint(rake*vec2(.00181,.0093));
  float grit=paint(p*vec2(.036,.072));
  float grain=paint(p*.277);
  float chips=smoothstep(.81,.92,grit)*(1.-smoothstep(5.,23.,foot));
  vec3 dry=mix(vec3(.802,.642,.501),vec3(.979,.858,.709),.24+.48*bed+.28*drift);
  dry+=.047*(grit-.5)*(1.-smoothstep(12.,59.,foot))
      +.084*(grain-.5)*(1.-smoothstep(2.,8.,foot))-.098*chips;
  // Previous high water is tied to the bed, not the moving foam. A second,
  // thinner film drains with the retreat and catches a peach sky reflection.
  float mark=wash.x+253.*(bed-.5)+142.*(drift-.5)+32.*(grit-.5);
  float ebb=paint(vec2(.0081*p.x+.003*p.y+.62*drift,.00183*p.y));
  mark+=198.*(ebb-.5);
  float damp=smoothstep(-1130.,-875.,mark);
  float mirror=smoothstep(-827.,-291.,mark+.23*wash.y-97.*wash.z);
  // The dry lip has a long falloff and a short shaded leeside. Mask out
  // the open patch beneath the actor and let water erase the crests.
  float verge=smoothstep(950.,2010.,length(p));
  float breeze=.017*rake.y+.005*p.x+4.3*bed+.76*drift;
  float ridge=sin(breeze)+.26*sin(2.*breeze+.4);
  float relief=verge*(1.-damp)*smoothstep(.25,.82,drift+.17*bed)
               *(1.-smoothstep(32.,89.,foot));
  dry+=relief*(vec3(.045,.041,.028)*ridge-vec3(.092,.089,.067)*bell((ridge+.93)/.28));
  vec3 wet=dry*vec3(.776,.751,.808);
  vec3 sky=mix(vec3(.48,.665,.748),vec3(1.,.831,.647),.26+.66*sunPath);
  wet=mix(wet,sky,.21+mirror*(.51+.19*drift));
  wet+=vec3(.19,.178,.145)*bell((line+113.)/122.);
  wet+=vec3(.12,.131,.146)*mirror*smoothstep(.57,.76,drift+.17*bed);
  vec3 sand=mix(dry,wet,damp);
  sand-=vec3(.093,.068,.049)*bell((mark+918.)/(49.+54.*ebb))*(.29+.93*drift);
  float wrack=bell((mark+1132.)/437.)*verge*smoothstep(.19,.77,bed+.41*ebb);
  sand+=shellBank(p,foot,wrack);
  sand-=vec3(.193,.115,.078)*bell((line+27.)/(24.+.32*foot));

  // Root and foot occlusion. The broad shade breaks up towards the crowns.
  float ao=.36*spot((p-vec2(139.,-156.))/vec2(280.,382.))+.34*spot(p/193.);
  vec2 canopy=p+vec2(64.*sin(1.9*time-.0008*p.x),31.*cos(1.17*time));
  float gaps=paint(canopy*vec2(.0037,.0061)+1.3*bed);
  float palms=spot((p-vec2(-5780.,-2440.))/vec2(2230.,974.))
              +spot((p-vec2(3990.,-1620.))/vec2(1620.,718.));
  vec2 leaf=canopy-vec2(-5160.,-2210.);
  float pennant=sin(.011*leaf.x+.007*leaf.y+2.78*gaps);
  float pinna=sin(.021*leaf.x-.028*leaf.y+2.2*bed+1.8*gaps);
  float penumbra=smoothstep(-.44,.74,pennant+.54*pinna+1.3*gaps-.57);
  ao+=palms*(.173+.29*smoothstep(.23,.65,gaps)+.294*penumbra);
  ao+=.49*trunkShade(p,vec2(-6522.,-2210.),vec2(1900.,-1450.),135.);
  ao+=.42*trunkShade(p,vec2(4011.,-1400.),vec2(470.,-1454.),122.);
  ao+=.5*trunkShade(p,vec2(-7470.,-2218.),vec2(1780.,-1450.),118.);
  ao+=.33*spot((p-vec2(-7502.,-2202.))/vec2(411.,180.));
  ao+=.38*spot((p-vec2(-6590.,-2210.))/vec2(530.,220.));
  ao+=.35*spot((p-vec2(4080.,-1400.))/vec2(430.,201.));
  float boots=spot((p-vec2(-142.,115.))/vec2(71.,144.))+spot((p-vec2(156.,14.))/vec2(74.,139.));
  ao+=.463*boots;
  float sharp=1.-smoothstep(.46,1.83,max(length(dFdx(p)),length(dFdy(p))));
  float mica=paint(p*1.31);
  float shellCrumb=paint(p*vec2(.435,.837)+16.);
  sand+=sharp*(.117*(mica-.55)+.098*(shellCrumb-.464));
  sand+=sharp*vec3(.21,.186,.127)*smoothstep(.846,.956,mica);
  sand-=sharp*vec3(.247,.238,.197)*smoothstep(.824,.971,shellCrumb);
  return imprint(mix(sand,vec3(.273,.281,.399),min(ao,.897)),p,foot);
 }

 void main(){
  vec2 p=world.xz;
  vec3 ray=world-cameraPosition;
  float r=length(ray);
  float foot=max(1.,max(length(dFdx(p)),length(dFdy(p))));
  float sunPath=bell((ray.x/r+.239)/.191);
  float core=sunPath*sunPath*sunPath;
  float d=wash.x;
  float run=d+wash.y;
  vec2 sheet=vec2(p.x-51.*time,run);
  float curl=paint(sheet*vec2(.0041,.0027));
  float fleck=paint(sheet*.0131+curl);
  float trace=paint(vec2(.0039*p.x+.0018*run-.16*time,.0019*run+.52*curl));
  float draw=(1.-smoothstep(-.92,.38,wash.z))*smoothstep(.31,.82,trace);
  float line=run+149.*(curl-.5)+59.*(fleck-.5)-136.*draw;
  float aa=clamp(.5*foot,1.,86.);
  vec3 sand=vec3(0.);
  if(line<aa+68.){
   sand=sandAt(p,line,sunPath,foot);
   if(line < -aa-12.){gl_FragColor=vec4(sand,1.);return;}
  }

  // Refracted sand bars, green shallows, then a cooler band under the haze.
  float coast=smoothstep(0.,1590.,line);
  float reef=paint(p*vec2(.00047,.00098)+.27*wave.w);
  float basin=d+1170.*(reef-.5)+328.*wave.w;
  vec3 sea=mix(vec3(.612,.811,.726),vec3(.072,.747,.698),coast);
  sea=mix(sea,vec3(.038,.472,.618),smoothstep(910.,5770.,basin));
  sea=mix(sea,vec3(.073,.376,.586),smoothstep(3900.,15600.,basin));
  sea+=vec3(.126,.112,.056)*(reef-.5)*(1.-smoothstep(5100.,12100.,d));
  sea=mix(sea,vec3(.385,.652,.786),smoothstep(13700.,85000.,r));
  sea=mix(sea,vec3(.619,.762,.835),.71*smoothstep(61900.,161000.,r));

  // A broken path of sunlight on tilted facets, never additive points. Filter
  // out short brush marks before perspective turns them into glitter.
  float detail=1.-smoothstep(12500.,26200.,r);
  float resolved=1.-smoothstep(66.,324.,foot);
  vec2 flow=p-vec2(87.,358.)*time+vec2(54.*wave.w,116.*wave.y);
  float field=paint(flow*vec2(.00143,.00402)+reef*.78);
  float chop=paint(flow*vec2(.0044,.013)+vec2(.46,-.69)*time+.81*field);
  float stroke=mix(field,mix(field,chop,.4),resolved);
  vec2 ocean=p-vec2(138.,676.)*time;
  float cloud=paint(ocean*vec2(.00021,.00028));
  float lane=paint(ocean*vec2(.00086,.00177)+1.32*cloud);
  lane=mix(lane,cloud,smoothstep(254.,1170.,foot));
  lane=mix(lane,.5,smoothstep(1100.,4540.,foot));
  // Sheltered water below the capes, open warm light through the gap.
  float bearing=ray.x/r;
  float hills=bell((bearing+.81)/.19)+bell((bearing-.53)/.21)+.73*bell((bearing+.37)/.093);
  float shade=hills*smoothstep(15900.,59100.,r);
  sea-=vec3(.081,.104,.092)*shade;
  sea+=vec3(.11,.066,.019)*sunPath+vec3(.197,.133,.056)*core*smoothstep(4200.,23500.,r);
  sea+=vec3(.168,.193,.189)*(lane-.5);
  float pool=smoothstep(.53,.76,lane+.13*core)*smoothstep(7210.,16900.,r);
  sea+=vec3(.363,.285,.144)*pool*(.074+.59*core);
  sea+=detail*vec3(.153,.169,.167)*(stroke-.5);
  float litFacet=smoothstep(.74-.11*sunPath,.833-.087*sunPath,
                            stroke+.136*wave.y+.16*(lane-.5));
  sea+=vec3(.328,.347,.291)*litFacet*(.47+.87*sunPath)*detail*(.19+.81*resolved);
  float foils=paint(ocean*vec2(.00218,.0066)+vec2(.47*time,.81*lane));
  float distanceFoil=smoothstep(5700.,11400.,r)*(1.-smoothstep(154.,729.,foot));
  sea+=vec3(.433,.467,.389)*distanceFoil*smoothstep(.674,.814,foils+.158*lane)*(.53+.47*sunPath);
  // Wind-driven facets interrupt the long brush strokes at grazing angles.
  // Average the subpixel ripples before testing them against the solar disc,
  // rather than sparkling independently in each exposure.
  float glintRange=smoothstep(2440.,6440.,d)*(1.-smoothstep(19500.,51100.,r));
  if(glintRange>0.){
   vec2 wind=vec2(ocean.x+.52*ocean.y,ocean.y-.327*ocean.x);
   float ridges=paint(wind*vec2(.00183,.0036)+vec2(.52*lane+.49*wave.w,.28*field));
   float facet=mix(.49,ridges,1.-smoothstep(75.,367.,foot));
   float flank=.47*facet+.31*stroke+.22*lane+.088*wave.y;
   float glints=smoothstep(.691,.79,flank+.09*core);
   float gleam=bell((flank-.702)/.056)*smoothstep(.61,.77,facet);
   sea+=glintRange*(vec3(.189,.172,.132)*(facet-.5)
      +vec3(.72,.55,.284)*(glints+.49*gleam)*(.21+.79*sunPath)
      -vec3(.026,.086,.094)*smoothstep(.55,.91,1.-flank));
  }

  // The same travelling face that lifts the mesh casts the trough shadow
  // and transmits warm light at the thin lip. Not every wave breaks at once.
  float face=wave.y+.38*(stroke-.5);
  float crest=smoothstep(.04,.89,wave.x+.32*(field-.5));
  float roll=detail*smoothstep(107.,839.,line);
  float shoal=1.-smoothstep(2080.,6130.,d);
  float spill=paint(vec2(.00263*p.x+.74*wave.w-.417*time,
                         .0014*d-.49*wave.y+.66*field));
  float power=.41*wave.z+.24*lane+.14*field+.21*spill;
  float breaking=smoothstep(.29,.66,power+.21*shoal-.09);
  vec3 through=mix(vec3(.204,.895,.805),vec3(1.,.897,.513),
                   .14+.62*sunPath+.19*power);
  sea+=roll*(vec3(.036,.104,.117)*wave.x-vec3(.06,.132,.108)*face);
  sea=mix(sea,through,roll*crest*(.18+.43*shoal+.14*sunPath));
  float amber=roll*crest*shoal*bell((face+.136)/.38)*(.11+.51*sunPath);
  sea=mix(sea,vec3(1.,.844,.511),amber);
  sea-=vec3(.052,.139,.126)*roll*bell((face-.876)/.244)*smoothstep(-.2,.4,wave.x);
  float curlFace=face-.34+.27*(chop-.5)+.27*(spill-.5);
  float lip=bell(curlFace/(.125+.14*shoal+.07*(1.-resolved)))*crest;
  float tongue=smoothstep(.19,.62,.68*spill+.32*wave.z);
  float white=roll*lip*mix(.16,.97,breaking)*(.34+.66*shoal)*(.37+.63*tongue);
  float cut=roll*bell((curlFace-.31)/.184)*crest*breaking*(.31+.69*tongue);
  sea-=vec3(.029,.174,.129)*cut;
  sea=mix(sea,vec3(.985,.987,.879),white);

  if(d<6130.){
   // Bounded orbital offsets follow the lip without continually stretching
   // the cells where incoming water meets the return flow.
   float upstream=smoothstep(430.,1830.,d);
   vec2 drift=mix(sheet,vec2(p.x-71.*time-75.*wave.w,d-284.*wave.y),upstream);
   vec2 pore=drift/vec2(243.,171.+80.*upstream)+vec2(1.22*curl,.73*field)+.24*fleck;
   float cells=lace(pore);
   float broken=smoothstep(.084,.197,cells+.15*(fleck-.49)+.071*(chop-.5));
   broken=mix(.36,broken,1.-smoothstep(71.,203.,foot));
   float rim=1.-smoothstep(16.-aa,51.+aa,line-47.*curl);
   float reach=241.+143.*(1.-wash.z)+178.*(curl-.5);
   float froth=bell((line-99.)/reach);
   float streak=bell((line-414.-224.*curl)/(56.+aa));
   float washFoam=max(rim,froth*(.23+.97*broken+.21*fleck)+streak*broken*.79);
   float comb=bell((curlFace+.05)/.52)*crest*roll*shoal*breaking;
   float cap=comb*(.18+1.16*broken+.19*fleck)*(.3+.82*tongue);
   float pockets=smoothstep(.38,.74,fleck*.4+.6*trace)*(1.-broken);
   float draining=bell((line-210.)/328.)*(.51*draw+.63*pockets)*(1.-rim);
   float foam=min(1.,max(cap,washFoam*(1.-.67*draining)));
   float film=bell((line-218.)/248.)*(.32+.26*wash.z)*(1.-rim);
   sea=mix(sea,vec3(.55,.763,.727),film);
   sea-=vec3(.075,.134,.084)*draining;
   vec3 milk=mix(vec3(.735,.912,.901),vec3(1.,.989,.892),
                 smoothstep(.16,.99,.47*foam+.35*curl+.39*sunPath+.36*rim));
   sea=mix(sea,milk,foam);
   sea+=vec3(.15,.143,.087)*bell((line-41.-62.*curl)/(17.+aa))*(.4+.6*trace);
  }
  gl_FragColor=vec4(mix(sand,sea,smoothstep(-5.-aa,5.+aa,line)),1.);
 }
`

function coast(root,uniforms){
 const mesh=new T.PlaneGeometry(2,2,188,156)
 mesh.rotateX(-Math.PI/2)
 const mat=new T.ShaderMaterial({uniforms,vertexShader:coastVertex,fragmentShader:surf})
 add(root,mesh,mat).frustumCulled=false
}

// Stepped capes in one mesh. Art-direct the gaps in bearing (radians) so the
// orbit looks through the strait at the dissolve, not at a flat blue seam.
function headlands(root){
 const islands=new Quilt(),R=random(2851)
 function ridge(range,keys,far){
  const top=profile(keys),seed=R(0,tau),start=keys[0][0],end=keys.at(-1)[0]
  const count=Math.ceil((end-start)*610)
  const bank=[]
  for(let i=0;i<=count;i++){
   const a=start+(end-start)*i/count
   const h=top(a),s=ease(0,.014,h)
   const crown=Math.max(0,h+s*(.0028*sin(88*a+seed)+.00134*sin(205*a)+.0009*cos(434*a+seed)+R(-.0011,.0011)))
   bank.push({a,crown,cut:sin(a*54+seed)+.45*sin(a*103)+.24*cos(216*a+seed)})
  }
  islands.patch(count,13,(v,u,i)=>{
   const {a,crown,cut}=bank[i]
   const r=range*(.84+.16*u+.046*cut+.039*cos(19*a+seed))
   // The first rows hug the waterline, the remaining planes turn across
   // the island. Displace the *lighting* ridges down the sloping strata.
   const height=u*(.43+.57*u)
   const y=-970+height*crown*range
   const light=ease(-.39,.52,cos(54*a+seed-.91*u)+.48*sin(103*a-.59*u)+.16*cut)
   const tint=far?[.564,.675,.798]:[.163,.405,.519]
   const vein=sin(33*a+seed*.41)+.63*sin(192*a-2.17*height)+.37*cos(464*a+4.7*u)
   const scar=83*a+seed-1.17*height+.47*cos(3.7*height+cut)+.79*vein
   const ridge=sin(scar)+.47*sin(1.68*scar+.82*cut+height)
   const rock=ease(-.45,.32,cut)*ease(-.36,.64,ridge)*ease(.07,.25,u)
   const crack=ease(.17,.98,cos(scar))*ease(.94,-.51,ridge)
   const sun=light*ease(.04,.75,height)*(far?.078:.153)
   const mist=(1-ease(.02,.64,height))*(far?.7:.34)
   const foot=(1-ease(.075,.16,u))*(.42+.58*light)
   const shelter=(1-ease(.08,.25,u))*ease(0,.099,u)
   const hue=tint.map((c,k)=>c+([.773,.84,.876][k]-c)*mist+sun*[.97,1,.56][k]
     +(far?.28:1)*([.082,.057,.012][k]*rock-[.036,.049,.041][k]*crack
       +[.163,.148,.093][k]*foot-[.087,.1,.075][k]*shelter))
   return [vec(r*sin(a),y,-r*cos(a)),[...hue,0]]
  })
 }
 ridge(139000,[[-1.26,.043],[-1.11,.072],[-.972,.051],[-.914,.067],[-.838,.038],[-.787,.031],[-.726,.006],[-.696,0]],true)
 ridge(77200,[[-1.22,.021],[-1.102,.059],[-1.032,.04],[-.996,.024],[-.949,.031],[-.875,.015],[-.839,.004],[-.791,0]],false)
 ridge(128000,[[-.555,0],[-.509,.012],[-.487,.011],[-.422,.032],[-.351,.022],[-.325,.006],[-.288,0]],true)
 ridge(78500,[[-.485,0],[-.454,.006],[-.429,.004],[-.389,.018],[-.362,.017],[-.342,.007],[-.291,.003],[-.265,0]],false)
 ridge(142000,[[.048,0],[.171,.023],[.217,.017],[.293,.037],[.369,.021],[.446,.055],[.491,.042],[.591,.049],[.747,0]],true)
 ridge(82200,[[.194,0],[.28,.008],[.341,.017],[.39,.014],[.471,.032],[.542,.019],[.613,.044],[.659,.049],[.704,.031],[.753,.025],[.82,.009],[.985,0]],false)
 islands.mesh(root,new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexShader:`
   attribute vec4 tag;
   varying vec3 tint;
   void main(){
    tint=tag.rgb;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'
 }))
}

function grove(root,uniforms,R){
 const trees=new Quilt()
 function palm(x,z,h,lean,back){
  const age=.0013*x+.0028*z
  const trunk=u=>vec(x+lean*u*(1.57-.57*u)+h*.011*sin(tau*u),-963+h*u,
                     z+back*u*u+.021*h*sin(3.141593*u)*cos(age+4.3*u))
  trees.patch(24,152,(v,u)=>{
   const a=v*tau,b=16*u+.48*sin(6*u+age)+.2*cos(12.1*u)
       +.11*sin(3*a+8*u)+.06*sin(7*a)+.079*sin(13*a-22*u)
   const heel=ease(.195,.036,u)
   const flute=cos(8*a-4*u+age)+.26*cos(15*a+age)
   const scar=ease(.41,.92,cos(b*tau+.68))
   const salt=sin(5*a+6.2*u+age)*sin(37*u-2*a)
   const bark=.827+.074*cos(b*tau)-.172*scar+.093*cos(7*a-3*u)+.091*salt+heel*.078*flute
   const w=h*(.026+.027*(1-u)**7+.00191*sin(b*tau)+.0017*sin(3*a+11*u)
             +heel*(.0068+.0057*flute))
   const key=ease(-.22,.33,.65*sin(a)-.54*cos(a))
   const face=[.284+.346*key,.25+.232*key,.279+.062*key]
   const edge=key*ease(.57,.94,cos(b*tau-1.22))*ease(-.84,.04,salt)
   const color=face.map((c,k)=>c*bark+edge*[.21,.14,.058][k]-heel*[.062,.053,.036][k])
   return [trunk(u).add(vec(w*cos(a),0,w*sin(a))),[...color,.23*u*u]]
  })
  const core=trunk(1)
  for(let j=0;j<15;j++){
   const theta=j*2.399+R(-.2,.2),dx=cos(theta),dz=sin(theta)
   // The windward fronds reach up, clearing the long-lens portrait.
   const swept=ease(.4,.85,-.69*dx-.71*dz)
   const s=j/14,reach=h*R(.373,.597)*(1.-.095*s-.12*swept)
   const lift=h*(.81-.5*s+.16*swept),drop=h*(.509+R(-.071,.042)),curl=R(-.169,.169)
   const stalk=u=>{
    const w=reach*u*(1.29-.29*u),c=reach*curl*u*u
    return core.clone().add(vec(w*dx-c*dz,lift*u-drop*u*u,w*dz+c*dx))
   }
   const flex=u=>.23+.87*u*u
   trees.patch(1,17,(v,u)=>{
    const q=(v-.5)*(29.-28.4*u)
    return [stalk(u).add(vec(-dz*q,q,dx*q)),[.51,.58,.201,flex(u)]]
   })
   for(let side of [-1,1])for(let k=0;k<19;k++){
    const a=.047+k*.049+R(-.015,.014),b=R(.038,.079)
    const len=reach*R(.208,.348)*Math.pow(sin(a*Math.PI),.6)*(R()<.103?.62:1)
    const shade=R(.73,1.02)*(1-.52*s)
    const warm=R(.03,.19),turn=R(.29,.76),twist=R(-.16,.23)
    const sunlit=ease(-.21,.47,side*(.57*dz+.67*dx)+.42-.85*s)
    const wear=.51+.26*sin(11.7*j+.96*k+age)+.23*cos(3.33*k+1.2*side-7.4*j)
    const split=ease(.61,.92,wear)*(.38+.56*s)
    const dry=ease(.59,.97,wear+.19*s)*(.26+.65*s)
    trees.patch(4,6,(v,u)=>{
     const along=u-u**4*split*(v===.5?.584:.037)
     const e=a+b*(1.-along*.935)*v
     const p=stalk(e),q=side*len*along*(.754-.26*a+twist*along)
     const f=len*along*(turn+.28*a)
     const tail=along*along*(.71+.18*dry)
     p.add(vec(dx*f-dz*q,len*(.12*along-tail-s*.19*along-.114*Math.abs(v-.5)*(1-along)),dz*f+dx*q))
     // The two folded planes take different amounts of transmitted light.
     const rim=sunlit*(.86-.48*v+.37*u)
     const light=shade*(1.037-.34*v+.12*sin(u*Math.PI)+.12*(v===.5)-.212*split*v)
     const edge=sunlit*ease(.08,.85,u)*ease(.54,.94,v)*(.29+.71*wear)
     const sienna=dry*ease(.25,.87,along)+.12*split*ease(.4,.78,along)
     const tint=[(.074+warm+.54*rim)*light+.473*sienna+.29*edge,
                 (.474+.406*rim)*light+.052*sienna+.213*edge,
                 .187*light+.061*rim+.064-.088*sienna+.083*edge]
     return [p,[...tint,-flex(e)]]
    })
   }
  }
 }
 palm(-6590,-2210,2750,1130,-276)
 palm(-7530,-2210,2280,718,-198)
 palm(-7910,-2000,3420,351,-38)
 palm(4080,-1400,2570,-1060,-223)
 palm(4920,-1050,3290,-644,-413)
 palm(4660,-1270,1930,478,120)
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:`
  attribute vec4 tag;
  uniform float time;
  varying vec3 tint;
  void main(){
   // A negative bend tag marks a pinna. Its base follows the rachis; the
   // free tip lags behind the passing gust and springs back a little faster.
   vec3 p=position;
   float bend=abs(tag.w);
   float tip=tag.w<0.?uv.y*uv.y:0.;
   float phase=1.93*time-.00077*p.x+.00029*p.z-1.18*bend;
   float swell=sin(phase)+.38*sin(1.54*phase+.72);
   float flick=.65*sin(4.73*time-.0041*p.x+.002*p.z-1.7*tip)+.49*sin(3.86*time-.0011*p.x+.002*p.y);
   p.x+=bend*(75.+79.*swell)+tip*(28.+28.*sin(phase-.73)+13.*flick);
   p.y+=bend*bend*(51.*cos(phase)+12.*sin(phase*2.14))
       +tip*(32.*cos(phase-.85)+18.*flick);
   p.z+=bend*(33.*cos(.78*phase)+22.*sin(1.7*phase))+tip*16.*flick;
   float haze=.052+.34*smoothstep(3720.,16500.,distance(p,cameraPosition));
   tint=mix(tag.rgb*(1.+.072*tip*flick),vec3(.699,.823,.897),haze);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
 `,fragmentShader:'varying vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'})
 trees.mesh(root,mat)
}

export function beach(scene){
 const root=group(scene),uniforms={time:{value:0}}
 root.visible=false
 const print=macroBeach(root,uniforms),wings=colony(root)
 coast(root,uniforms)
 headlands(root)
 grove(root,uniforms,random(73327))
 return {root,rim:print.rim,update(t){root.visible=true;wings(t);uniforms.time.value=t-59.25;print.clear()}}
}
