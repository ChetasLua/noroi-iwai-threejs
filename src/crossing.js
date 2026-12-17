// Five forks. Local survey coordinates in metres above the wet asphalt.
// Each lot is drawn relative to its shopfront, with +z pointing into the street.
import {T,vec,group,add,data,random,sin,cos,PI,tau} from './math.js'
import {sun} from './surface.js'
import {well} from './eclipse.js'
import {groundFlare} from './rift.js'
import {skidMark} from './skid.js'
import {rainstep,capacity} from './rainstep.js'
import {breaks} from './pressureReturn.js'
import {rainClock} from './world/city.js'

const signs=[0xff3768,0x21beef,0xffb943,0x985dff,0xe33eb3,0x3b77ed,0x44e5cd]
const ink=0x121427, iron=0x39384f, ivory=0xffedcf, red=0xff2343, ice=0x96ebff
const rgb=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]
const tint=(c,k)=>rgb(c).map(x=>x*k)
const ground=-855
class Batch{
 // Both looks share their vertex buffers. layer 0 is structural, +1 is the
 // working district and -1 the original unpowered set used after the collapse.
 constructor(split=false){
  this.p=[];this.f=[];this.u=[];this.idx=[];this.intact=split?[]:null;this.layer=0
  this.frame(0,0)
 }
 frame(x,z,a=0){this.x=x;this.z=z;this.c=cos(a);this.s=sin(a)}
 point(x,y,z){return [this.x+x*this.c+z*this.s,y,this.z+z*this.c-x*this.s]}
 face(c,k,pts,w=1,h=1){
  let i=this.p.length/3,C=Array.isArray(c)?c:rgb(c)
  for(let j=0;j<4;j++){
   this.p.push(...this.point(...pts[j]));this.f.push(...C,k)
   this.u.push(j===1||j===2?w:0,j>1?h:0)
  }
  if(this.layer<=0)this.idx.push(i,i+1,i+2,i,i+2,i+3)
  if(this.layer>=0&&this.intact)this.intact.push(i,i+1,i+2,i,i+2,i+3)
 }
 panel(x,y,z,w,h,c,k=0,u=1,v=1){
  this.face(c,k,[[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]],u,v)
 }
 box(x,y,z,w,h,d,c,k=0){
  let a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h
  this.panel(x,y,r,w,h,c,k,w,h)
  this.face(tint(c,.7),k,[[b,y,l],[a,y,l],[a,t,l],[b,t,l]],w,h)
  this.face(tint(c,.57),k,[[b,y,r],[b,y,l],[b,t,l],[b,t,r]],d,h)
  this.face(tint(c,.83),k,[[a,y,l],[a,y,r],[a,t,r],[a,t,l]],d,h)
  this.face(tint(c,1.36),Math.min(k,0),[[a,t,r],[b,t,r],[b,t,l],[a,t,l]])
  if(d<5)this.face(tint(c,.39),Math.min(k,0),[[a,y,l],[b,y,l],[b,y,r],[a,y,r]])
 }
 tube(x,y,z,r,s,h,c,k=0,n=8,depth=1){
  for(let j=0;j<n;j++){
   const p=(a,b,t)=>[x+sin(a*tau/n)*b,t,z+cos(a*tau/n)*b*depth]
   this.face(tint(c,.83+.22*cos((j+.5)*tau/n+.8)),k,[p(j,r,y),p(j+1,r,y),p(j+1,s,y+h),p(j,s,y+h)],r*tau/n,h)
  }
 }
 geometry(instanced=false){
  let g=instanced?new T.InstancedBufferGeometry():new T.BufferGeometry()
  data(g,'position',this.p);data(g,'paint',this.f,4);data(g,'uv',this.u,2)
  g.setIndex(this.idx);return g
 }
 pair(ruins,live,material,name){
  const a=this.geometry(),b=new T.BufferGeometry()
  for(const [key,attr] of Object.entries(a.attributes))b.setAttribute(key,attr)
  b.setIndex(this.intact)
  for(const m of [add(ruins,a,material),add(live,b,material)]){
   m.name=name;m.frustumCulled=false
  }
 }
}
// Isolated pen strokes, on a ten-unit typesetter's square, for the blade signs.
const kana={
 'カ':[[1,3,9,3,8,9,6,8.6],[5,.6,4,6,1,9]],
 'ラ':[[2,1,8,1],[1,4,9,4,7,7,3,9]],
 'オ':[[1,3,9,3],[6,0,6,9,4,8],[6,3,1,8]],
 'ケ':[[3,1,1,5],[2,3,9,3],[7,3,6,7,3,9]],
 'メ':[[8,1,6,5,2,9],[2,3,9,8]],
 'ン':[[1,1,4,3],[1,9,6,7,9,3]],
 'レ':[[2,1,2,9,6,7,9,4]],
 'シ':[[2,1,5,2],[1,4,4,5],[2,9,6,7,9,3]],
 'ブ':[[1,2,8,2,6,7,2,9],[6,0,7,1.6],[8,0,9,1.6]],
 'ヤ':[[.5,4,9,2,7,6],[3,1,5.5,9]],
 'ネ':[[4,0,6,1],[1,3,8,3,1,8],[5,5,5,10],[6,5,9,8]],
 'ホ':[[1,3,9,3],[5,0,5,9,3.5,8.5],[2,5,1,8],[7,5,9,8]],
 'テ':[[2,1,8,1],[1,4,9,4],[6,4,5,7,2,9]],
 'ル':[[3,1,3,6,1,9],[5.6,1,5.6,9,9,6]],
 '星':[[2,1,8,1,8,4,2,4,2,1],[2,2.5,8,2.5],[2,5,1,7],[2,5.6,9,5.6],[2,7.4,8,7.4],[1,9,9,9],[5,4,5,9]],
 '空':[[5,0,5,1.5],[1,3,1,1.5,9,1.5,9,3],[4,2.5,1,5],[6,2.5,6,4,9,4],[2,6,8,6],[5,6,5,9],[1,9,9,9]],
 'ー':[[5,1,5,9]],
 'マ':[[.7,2.1,9.3,2.1,5.2,6.3],[2.6,4.7,7.5,9]],
 'サ':[[1,3.8,9,3.8],[3,1,3,6.4],[7,1,7,5.7,5,8.7,3.8,9.2]],
 'キ':[[1.3,3,8.2,2.4],[1,6.7,9,6],[4,.7,5.7,9.5]],
 'ア':[[1,1.5,9,1.5,6.6,4.8],[4.7,3.2,4.7,6,2,9.3]],
 'ク':[[4,1,1,5],[3.1,2.8,8.8,2.8,6.8,7.1,2.8,9.1]],
 'ロ':[[1.6,8.9,1.6,1.8,8.4,1.8,8.4,8.9],[1.6,8,8.4,8]],
 'ス':[[1,1.8,7.8,1.8,5.2,6.1,.7,9],[5.5,5.4,9.3,9.2]],
 'ト':[[3,.5,3,9.6],[3,3.3,8.8,6]],
 'ミ':[[1.7,1,8.4,2.4],[2,4,7.7,5.4],[1.3,7,8.8,9]],
 'フ':[[1,2,8.9,2,7,6.9,2.6,9]],
 'ェ':[[2,4,8,4],[5,4,5,8.4],[1,8.4,9,8.4]],
 '月':[[1,9.5,2.3,6.5,2.3,.9,8,.9,8,9,6.1,9],[2,3.5,8,3.5],[2,6.1,8,6.1]],
 '光':[[1.4,.9,3,3.3],[5,.5,5,4.6],[8.8,.9,7,3.3],[.6,4.6,9.4,4.6],[3.6,4.6,3.1,7.4,.9,9.5],[6.3,4.6,6.3,9,9.2,9,9.2,7.5]]
}
const names=['カラオケ','シブヤ','ラーメン','ホテル','カメラ','ネオン','星空']
function type(b,x,y,z,w,h,name,vertical,c,weight=1){
 let d=Math.min(w/(vertical?1:name.length),h/(vertical?name.length:1))*.083
 for(let [i,ch] of [...name].entries()){
  let xx=x-5*d+(vertical?0:(i-(name.length-1)/2)*d*12)
  let yy=y+h/2+5*d-(vertical?(i-(name.length-1)/2)*d*12:0)
  for(let p of (ch==='ー'&&!vertical&&b.layer===1?[[1,5,9,5]]:kana[ch]))for(let j=0;j<p.length-2;j+=2){
   let a=xx+d*p[j],u=yy-d*p[j+1],e=xx+d*p[j+2],v=yy-d*p[j+3]
   let m=weight*d*(ch==='星'||ch==='空'?.48:.77)/Math.hypot(u-v,a-e),dx=(v-u)*m,dy=(a-e)*m
   b.face(c,9,[[a+dx,u+dy,z],[e+dx,v+dy,z],[e-dx,v-dy,z],[a-dx,u-dy,z]])
  }
 }
}
const common=`
uniform float time,dusk,ash,frost,heat,blackout;
uniform float walking;
float hash(vec2 u){
 vec3 p=fract(u.xyx*vec3(.1073,.113,.0973));p+=dot(p,p.yzx+39.34);
 return fract((p.x+p.y)*p.z);
}
float n(vec2 p){
 vec2 f=fract(p);f=f*f*(3.-2.*f);p=floor(p);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);
}
float H(float x){return exp(-x*x);}
float edge(float v,float a){return 1.-smoothstep(a,a+max(.001,fwidth(v)),v);}
vec3 atmosphere(vec3 c,vec3 p){
 float d=length(cameraPosition*.001-p+vec3(0.,.855,0.));
 vec3 fog=mix(vec3(.204,.171,.341),vec3(.76,.433,.363),dusk);
 fog=mix(fog,vec3(.32,.047,.087),ash);
 fog=mix(fog,vec3(.736,.789,.94),frost);
 fog=mix(fog,vec3(.454,.109,.044),heat);
 float k=1.-exp(-max(0.,d-6.)*(.008+.014*frost+.007*ash+.006*heat));
 c=mix(c,fog,.89*k);
 c+=H(p.y*.18)*smoothstep(7.,41.,d)*vec3(.105,.084,.141)*(1.-ash-heat);
 c+=H(p.y*.15)*vec3(.226,.081,.031)*(dusk*.65+heat);
 if(ash+heat+frost<.5){
  // Cool atmospheric shelves between the near arcades and the back towers.
  float back=smoothstep(25.,96.,length(p.xz));
  c=mix(c,mix(vec3(.22,.266,.47),vec3(.67,.398,.411),dusk),back*.57);
  float forks=H((abs(p.x)+p.z*.438)/5.)*smoothstep(16.,40.,-p.z);
  c+=vec3(.112,.184,.289)*forks*H(p.y*.089);
 }
 // The cinema is on a different circuit. Its blue spill remains on wet
 // umbrellas, across the arcade and in the air when the district goes out.
 float reserve=smoothstep(.215,.977,blackout)*(1.-ash-heat-frost);
 float volume=H((p.x+.93)/9.)*H((p.z+16.)/9.1);
 float split=smoothstep(24.,71.,length(p.xz));
 float rise=.072+.043*H((p.y-1.9)/.53);
 c*=1.-blackout*.707;
 c+=reserve*(vec3(.114,.313,.596)*volume*(rise+.075*H(p.y*.24))+
     vec3(.034,.048,.105)*split+vec3(.023,.039,.083)*H(p.y*.11));
 return c;
}
`
const vertex=`
attribute vec4 paint;
varying vec4 col;
varying vec2 st;
varying vec3 wp;
uniform float time,ash,frost,heat,dusk;
#ifdef MOVES
attribute vec4 route,pace,jacket;
#ifdef WALK
attribute vec4 canopy;
#endif
#endif
void main(){
 col=paint;st=uv;vec3 p=position;
#ifdef MOVES
 #ifdef WALK
 // A step takes half a cycle. In stance the foot translates by the exact
 // negative of route travel. The easing term returns it only during swing.
 float part=-paint.w,side=sign(p.x),style=jacket.w;
 float cycle=pace.x+time*pace.y/(2.*pace.w*pace.z);
 float wave=cycle*6.283185,bob=.034*pow(abs(sin(wave)),2.);
 float sway=-.024*sin(wave);
 float carry=step(.259+dusk*.557,canopy.w);
 float longCoat=step(.561,style);
 float lean=.054+.092*fract(style*11.);
 if(part==1.){
  float phase=fract(cycle+step(0.,side)*.5);
  float swing=clamp((phase-.54)/.46,0.,1.);
  float lift=sin(3.141593*swing);lift*=lift;
  float foot=2.*pace.w*(.27-phase+smoothstep(0.,1.,swing));
  float h=clamp((.837-p.y)/.703,0.,1.);
  float knee=4.*h*(1.-h);
  if(p.y<.13)p.y-=smoothstep(.054,.16,p.z)*.042*step(.08,p.y);
  p.z+=h*foot+knee*(.046+.151*lift);
  p.y+=h*lift*.134+bob*(1.-h);
  p.x+=sway*(1.-h);
 }else{
  if(part==2.){
   float hem=1.-smoothstep(.642,.958,p.y);
   p.z-=hem*(.025+.023*cos(2.*wave-.71));
   p.x*=.85+.228*fract(style*17.)+.202*hem*longCoat;
   p.y-=hem*longCoat*(.143+.112*style);
   col.rgb*=jacket.rgb;
  }else if(part==3.||part==8.||part==9.){
   float arm=clamp((1.36-p.y)/.588,0.,1.);
   bool under=carry>.5&&side>0.;
   bool pocket=style<.268&&side<0.;
   if(under||pocket){
    if(part!=3.){
     vec2 fore=vec2(p.y-1.071,p.z);
     if(under)fore*=.832;
     vec2 turn=under?vec2(-.332,.943):vec2(.681,.732);
     p.yz=mat2(turn.x,-turn.y,turn.y,turn.x)*fore+vec2(1.071,0.);
     if(pocket)p.x+=max(0.,1.071-p.y)*.415;
    }
   }else{
    p.z+=arm*(.197*side*cos(wave-.16)+.126*arm-.092);
    p.y+=arm*.059*abs(cos(wave));
   }
   if(part!=9.)col.rgb*=jacket.rgb;
  }else if(part==4.||part==5.){
   if(carry<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
   float angle=1.98*time+pace.x*16.;
   float tip=clamp((p.y-1.166)/.881,0.,1.);
   p.x+=.224+tip*(-.203+.067*sin(angle));
   p.z+=.251+tip*(-.179+.047*sin(wave-.723));
   if(part==4.){
    p.y+=.044*sin(angle)*p.x-.083*p.z-.43*bob;
    col.rgb*=canopy.rgb;
   }
  }else if(part==6.||part==10.){
   float fall=1.-smoothstep(1.382,1.615,p.y);
   float lengthKey=fract(7.*style);
   p.y-=fall*(.289*smoothstep(.43,.69,lengthKey)-.077);
   p.z-=fall*lengthKey*(.081+.041*cos(wave-.728));
   p.z+=.046*smoothstep(1.604,1.79,p.y)*sin(style*24.);
   col.rgb*=mix(vec3(.59,.729,.951),vec3(1.94,1.428,1.08),fract(3.*style));
  }else if(part==11.){
   if(fract(5.*style)<.588){gl_Position=vec4(2.,2.,2.,1.);return;}
   col.rgb*=canopy.rgb;
  }else if(part==7.){
   if(style<.438){gl_Position=vec4(2.,2.,2.,1.);return;}
   p.z-=.058*cos(wave-.725);
  }
  if(p.y>1.427&&part!=4.&&part!=5.){
   float tilt=style*.264+.074*cos(wave*.5);
   p.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*(p.yz-vec2(1.426,0.))+vec2(1.426,0.);
  }
  p.z+=lean*max(0.,min(p.y,1.59)-.82);
  p.y+=bob;
  p.x+=sway+.014*sin(wave-.617)*max(0.,p.y-.866);
 }
 p*=pace.z;
 #else
 // Queue for red. The integral of smoothstep brings both velocity and
 // acceleration continuously to zero at the stop.
 float dt=max(0.,pace.x-time);
 float u=min(dt*.5,1.);
 p.z-=pace.y*(max(dt-2.,0.)+2.*u*u*u*(1.-.5*u));
 if(paint.w<-.5)col.rgb*=jacket.rgb;
 #endif
 p.xz=mat2(route.w,-route.z,route.z,route.w)*p.xz+route.xy;
#else
 float ruin=ash+heat+frost;
 p.x+=ruin*(.074*p.y+.18*max(p.y-6.,0.))*sign(p.x);
 p.y*=1.-ruin*.135;
#endif
 wp=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const districtLight=`

// Local bay coordinates keep room lighting continuous round a corner and keep
// the mullions in front of the parallax-shifted interior, even in the mirror.
float rect(vec2 p,vec2 halfSize,vec2 aa){
 vec2 m=1.-smoothstep(halfSize-aa,halfSize+aa,abs(p));
 return m.x*m.y;
}
vec3 rooms(vec2 uv,vec3 pos,vec3 wall,float key){
 bool shop=key>=2.;
 float lot=fract(key)*2.13;
 vec2 pitch=shop?vec2(1.39,2.78):vec2(1.477+step(.68,lot)*.412,2.94);
 vec2 p=uv/pitch,f=fract(p),id=floor(p);
 vec2 aa=clamp(.55*fwidth(p),vec2(.002),vec2(.25));
 vec2 axis=dFdx(pos.xz)*dFdy(uv.y)-dFdy(pos.xz)*dFdx(uv.y);
 vec3 sight=normalize(cameraPosition*.001+vec3(0.,.855,0.)-pos);
 float view=dot(sight.xz,axis)/max(1.e-10,length(axis));
 float floorKey=hash(vec2(id.y,lot*101.));
 float seed=hash(id+lot*35.);
 float groupKey=hash(vec2(floor(id.x*.5),id.y)+lot*71.);
 float activeRoom=step(.509,groupKey*.54+seed*.21+floorKey*.41);
 float warm=step(.49,groupKey*.38+floorKey*.36+lot*.255);
 float lip=shop?.074:mix(.145,.318,step(.38,lot));
 vec2 size=shop?vec2(.472,.462):vec2(.462-.054*step(.67,lot),(.929-lip)*.5);
 vec2 local=f-vec2(.5,shop?.5:(.929+lip)*.5);
 float pane=rect(local,size,aa);
 vec2 q=local/size;
 vec2 room=q+vec2(view*.39,sight.y*.41);
 vec3 bulb=mix(vec3(.44,.826,1.),vec3(1.17,.793,.334),warm);
 bulb=mix(bulb,vec3(1.,.52,.48),step(.83,seed)*.58);
 if(shop){
  bulb=mix(vec3(1.,.651,.337),vec3(.49,.863,1.),step(.618,lot));
  activeRoom=.94;
 }
 // Warm pools of task light, a ceiling strip, a partly drawn blind or curtain.
 float lamps=activeRoom*(.276+.596*seed+.171*floorKey);
 float bar=rect(room-vec2(.24-groupKey*.42,.77),vec2(.67,.045),aa*2.);
 float sill=1.-smoothstep(-.68,-.54,room.y);
 float fold=step(.68,groupKey)*smoothstep(.365,.45,abs(room.x)+seed*.31);
 float shadeHeight=1.488-1.45*floorKey-.368*seed;
 float slat=smoothstep(shadeHeight,shadeHeight+.032,q.y);
 float blinds=slat*(.28+.16*sin(47.*q.y)*(1.-smoothstep(.012,.078,aa.y)));
 vec3 light=vec3(.036,.058,.134)+lamps*bulb*(.54+.32*q.y+.19*bar+.11*seed);
 light+=lamps*vec3(1.,.933,.748)*bar*.89;
 light*=1.-.42*sill-blinds*.9-.43*fold;
 float divider=rect(vec2(room.x-.41,room.y),vec2(.037,1.),aa*2.);
 light*=1.-.42*divider*step(.44,seed);
 if(shop){
  // Bottles in irregular groups, two shelf lips, and low hanging pendants.
  float x=room.x*4.+seed,bottle=hash(vec2(floor(x),id.x+lot));
  float goods=rect(vec2(fract(x)-.5,room.y+.475),vec2(.376,.088+.268*bottle),aa*vec2(6.,2.));
  float rails=rect(vec2(0.,fract((room.y+.81)*2.8)-.5),vec2(1.,.068),aa*4.)*step(room.y,.258);
  vec2 base=vec2(.34-.43*seed,.371+.186*seed);
  float strand=rect(room-base-vec2(0.,.452),vec2(.015,.419),aa*2.);
  float shade=rect(room-base,vec2(.14-(room.y-base.y)*.52,.087),aa*2.);
  float pendant=step(.114,seed)*step(lot,.723);
  light*=1.-.51*goods-.37*rails-.71*strand*pendant;
  light+=bulb*(.224+pendant*(.751*shade+.46*H(length((room-base)*vec2(1.,1.88))/.374)));
 }else{
  float height=hash(vec2(id.y+seed,floor(2.15*room.x)))*.57-.67;
  light*=.4+.6*smoothstep(height-.04,height+.04,room.y);
  light*=1.-.62*rect(vec2(q.x,0.),vec2(.046,2.),aa*2.)*step(.69,lot);
 }
 // Cobalt panes pick up vertical neon from the opposite row of shops.
 float streak=uv.x+view*3.1+lot*43.+.13*pos.y;
 float glint=H((fract(streak*.149)-.437)*8.);
 vec3 reflection=mix(vec3(.076,.174,.323),vec3(.438,.079,.241),step(.63,groupKey));
 light+=reflection*(.244+glint*.63+view*view*.47)*(1.-.36*activeRoom);
 light+=vec3(.134,.242,.36)*rect(vec2(q.x+.891,0.),vec2(.029,1.),aa*2.);
 wall*=.65+.28*floorKey+.17*lot;
 wall*=1.-.43*rect(local,size+.047,aa);
 wall+=vec3(.114,.141,.204)*rect(vec2(0.,f.y-lip+.072),vec2(1.,.022),aa);
 return mix(wall,light,pane);
}

// Each large canvas has one address in the city. The drum carries a gilded
// swimming koi and falling petals; the east parapet is a miniature railway.
vec3 display(vec2 uv,float id,vec3 c){
 vec2 p=uv-.5;
 if(id<11.5){
  p.y*=2.34;
  c=mix(vec3(.277,.024,.123),vec3(1.,.142,.102),uv.y);
  float sun=length(p-vec2(.06,.56));
  c+=vec3(.47,.475,.249)*edge(sun,.31);
  c+=vec3(.336,.269,.123)*edge(abs(sun-.357),.007);
  vec2 wave=vec2(p.x,p.y+.057*sin(p.x*5.+time*.77));
  float fan=length(vec2(fract(wave.x*2.)-.5,fract(wave.y*3.)-.5));
  c+=vec3(.154,.116,.097)*edge(abs(fan-.367),.037)*smoothstep(.07,.81,-p.y);
  p.x+=.176*sin(p.y*3.42+time*.83);
  p.y+=.123*cos(time*.72);
  float width=.175*sqrt(max(0.,1.-pow(abs(p.y-.052)*1.913,2.))) * (1.+.75*p.y);
  float tail=.269*smoothstep(.35,.78,-p.y);
  float fin=edge(abs(p.x),tail)*step(p.y,-.383)*step(abs(p.y),.62+abs(p.x)*.794);
  vec2 side=vec2(abs(p.x)-.213,p.y-.057);
  float lobe=length(vec2(side.x*1.39,(side.y+.852*side.x)*2.16));
  fin+=edge(lobe,.191);
  vec3 gold=vec3(1.,.801,.418);
  float rays=sin(37.*atan(p.x,-p.y-.351));
  c=mix(c,gold,clamp(fin,0.,1.)*(.769+.099*rays));
  float body=edge(abs(p.x)-width,0.)*step(abs(p.y-.052),.522);
  float spots=edge(length((p-vec2(-.085,.165))*vec2(1.,.78)),.112)
             +edge(length(p-vec2(.117,-.087)),.09)+edge(length(p-vec2(0.,.462)),.079);
  vec3 fish=mix(vec3(1.17,.966,.726),vec3(.965,.156,.059),clamp(spots,0.,1.));
  vec2 eye=vec2(abs(p.x)-.123,p.y-.373);
  float gill=length((p-vec2(0.,.445))*vec2(1.,.74));
  fish*=1.-.233*edge(abs(gill-.193),.004)*step(.041,abs(p.x));
  fish*=1.-.926*edge(length(eye),.021);
  fish+=.85*edge(length(eye-vec2(.003,.007)),.007);
  fish*=.831+.169*smoothstep(-.179,.064,p.x);
  c=mix(c,fish,body);
  for(int i=0;i<4;i++){
   float j=float(i);
   vec2 q=vec2(uv.x-.5-.317*cos(j*3.5),fract(uv.y-.057*time+j*.317)-.5)*vec2(1.,2.34);
   c+=gold*edge(abs(length(q)-.025-.007*j),.005)*.74;
  }
 }else if(id<12.5){
  p.y*=2.32;
  c=mix(vec3(.081,.067,.26),vec3(.62,.121,.469),uv.y);
  vec2 moon=p-vec2(-.084,.507);
  c+=vec3(.895,.679,.93)*edge(length(moon),.277)*(1.-edge(length(moon-vec2(.106,.087)),.234));
  c+=vec3(.47,.12,.416)*H(length(moon)*2.16);
  float b=p.x+.14+.51*p.y+.079*cos(p.y*7.);
  c=mix(c,vec3(.151,.026,.142),edge(abs(b),.023-.027*p.y));
  for(int i=0;i<7;i++){
   float j=float(i);
   vec2 q=p+vec2(.115+.087*(j-2.)+.13*cos(j*2.61),.816-.189*j);
   float r=length(q),a=atan(q.y,q.x)+j;
   float petal=.103+.031*cos(a*5.+.21*sin(time+j));
   c+=vec3(1.,.602,.701)*edge(r,petal)*(.91-3.28*r)+vec3(.33,.077,.306)*H(r/.18);
   c+=vec3(1.,.94,.681)*edge(r,.024);
  }
  vec2 leaf=vec2(p.x+.073*sin(3.*p.y+time),p.y+.206*time);
  c+=vec3(.985,.572,.64)*edge(length((fract(leaf*vec2(2.43,1.9))-.5)*vec2(1.4,.73)),.066);
 }else if(id<13.5){
  p.x*=3.;
  c=mix(vec3(1.,.419,.237),vec3(.179,.163,.584),uv.y);
  c+=vec3(1.,.753,.47)*edge(length(p-vec2(.736,.137)),.193);
  for(int i=0;i<2;i++){
   float j=float(i);
   float top=.32*hash(vec2(floor(p.x*9.+j*4.),13.+j))-.217-j*.173;
   c=mix(c,vec3(.372,.213,.465)-.183*j,step(p.y,top));
  }
  c*=1.-.83*(edge(abs(p.y+.259),.044)+edge(abs(p.y+.298),.074)*step(.91,fract(p.x*1.8)));
  float rail=p.x-time*.452;
  vec2 carriage=vec2(fract(rail*1.977)-.5,p.y+.132);
  float shell=rect(carriage,vec2(.478,.078),vec2(.011));
  float windows=rect(vec2(fract(rail*11.862)-.5,carriage.y-.019),vec2(.32,.025),vec2(.01));
  c=mix(c,vec3(.092,.109,.238)+windows*vec3(1.,.868,.623)+vec3(.73,.116,.132)*edge(abs(carriage.y+.039),.01),shell);
 }else{
  // Cyan walker and vermilion stop figure are on physically separate lenses.
  float go=walking*(1.-step(25.,time)*step(time,26.99)*step(.67,fract(time*2.)));
  bool stand=id>14.5;
  float x=p.x,y=p.y;
  float head=edge(length(p-vec2(stand?0.:.06,.278)),.081);
  float torso=rect(p-vec2(.014,.077),vec2(.081,.123),vec2(.024));
  float legs=rect(vec2(abs(x)-(stand?.065:.041-y*.61),y+.193),vec2(.051,.159),vec2(.023));
  float arms=rect(vec2(abs(x)-(stand?.143:.167-.64*y),y-.036),vec2(.045,.11),vec2(.024));
  float on=stand?1.-walking:go;
  c=c*(.077+on*(.24+1.44*max(max(head,torso),max(legs,arms))));
 }
 return c;
}
`
const facade=common+districtLight+`
varying vec4 col;
varying vec2 st;
varying vec3 wp;
// A moving iris, a shoal of flying koi, a blossom and a rolling metro strip.
vec3 poster(vec2 uv,float k,vec3 c){
 vec2 p=uv-.5;float r=length(p),a=atan(p.y,p.x);
 vec3 light=vec3(1.08,.966,.85);
 if(k<3.5){
  p-=vec2(.029*sin(time*.67),.022*cos(time*.63));r=length(p);
  float spokes=n(vec2(a*22.,r*16.-time))+.35*sin(63.*a+9.*r+time);
  float corona=.238+.012*sin(time*1.91)+.019*spokes;
  float orbit=H((r-corona)/.044)+.58*H((r-corona)/.097);
  c=mix(vec3(.538,.088,.592),vec3(.031,.21,.775),uv.x+.3*uv.y);
  c+=vec3(.062,.656,1.)*H((r-corona)/.199);
  c+=vec3(.47,.78,.98)*orbit+vec3(.1,.55,.8)*H((r-.392)/.003);
  float off=smoothstep(.31,1.,blackout);
  float spokes2=n(vec2(94.*a+r,18.*r+3.*sin(13.*a)));
  c*=1.-off*H((r-.22)/.088)*(.39*spokes2+.27*H((r-.202)/.08));
  float pupil=mix(corona*.625,.143+.041*off+.006*spokes2,off);
  c+=off*vec3(.032,.314,.633)*H((r-pupil-.036)/.052)*(.16+.84*spokes2);
  c=mix(c,vec3(.023,.067,.209)+vec3(.02,.22,.48)*r*6.,edge(r,pupil));
  vec2 glint=p-vec2(-.086,.116);
  glint.x-=.46*glint.y;
  c+=vec3(.9,1.,1.)*(.74*edge(length(glint*vec2(.683,1.66)),.047)+.31*H(length(glint)/.053));
  c+=vec3(.51,.84,1.)*.91*edge(length(glint-vec2(.075,.016)),.016);
  c+=vec3(.3,.76,.88)*H((r-.455)/.004)*step(.42,sin(a*29.+time));
  if(ash+heat+frost<.5){
   float track=a+.221*time;
   c*=1.-.211*H((r-.225)/.041)*(.52+.48*cos(34.*track));
   c+=vec3(.17,.34,.493)*edge(abs(r-.343),.002)*step(.49,cos(track*4.));
   vec2 star=p-.343*vec2(cos(.86-.221*time),sin(.86-.221*time));
   c+=vec3(.76,.936,1.1)*max(H(star.x/.005)*H(star.y/.047),H(star.y/.004)*H(star.x/.052));
  }
 }else if(k<4.5){
  c*=1.12-uv.y*.65;
  for(int i=0;i<4;i++){
   float f=float(i),d=1.-2.*mod(f,2.);
   vec2 q=vec2(p.x*d+.17*sin(time*.86+f*2.),(p.y+.332-f*.224)*2.28);
   q.y+=q.x*(.18+.24*sin(time*2.4+f));
   float fish=edge(length(q*vec2(1.,2.73)),.213);
   fish+=step(-.33,q.x)*step(q.x,-.157)*edge(abs(q.y),(-q.x-.145)*.82);
   c=mix(c,light,clamp(fish,0.,1.));
   c*=1.-.78*edge(length(q-vec2(.13,.014)),.017);
  }
 }else if(k<5.5){
  c*=.7+.3*cos(7.*r-time);
  for(int i=0;i<3;i++){
   float j=float(i);
   vec2 q=(p+vec2(.171*sin(2.3+j*2.),.292-j*.282))*vec2(1.,2.);
   float flower=.167+.058*cos(5.*atan(q.y,q.x)+time+j);
   c+=vec3(.924,.517,.845)*(edge(length(q),flower)+H(length(q)/.22));
   c+=vec3(1.)*edge(length(q),.048);
  }
 }else if(k<6.5){
  float m=fract(uv.x*8.-time*.8+.71*abs(p.y));
  c=vec3(.947,.93,1.)-vec3(.12,.63,.38)*edge(abs(m-.5),.139)*step(abs(p.y),.344);
 }else if(k<7.5){
  p.x*=2.53;r=length(p);a=atan(p.y,p.x);
  c*=1.12-.08*cos(p.y*28.);
  c*=1.-.74*(edge(r,.164)+edge(abs(r-.28),.018)+edge(abs(r-.362),.018)*step(.14,sin(a*12.+time)));
 }else{
  c*=.81+.153*sin(uv.y*3.+uv.x*2.+time);
  c+=.155*step(.826,fract(uv.x*5.+uv.y*1.5-.17*time));
 }
 return c*(.967+.033*sin(224.*uv.y))+.13*H((uv.y-fract(.24*time))/.041);
}
void main(){
 float k=col.w,die=ash+heat+frost;
 vec3 c=col.rgb;
 vec2 w=wp.xz+vec2(.43,-.87)*wp.y;
 float scorch=n(w*.46)+.45*n(w*1.83);
 if(k>.5&&k<2.5&&die<.5){
  c=rooms(st,wp,c,k);
 }else if(k>.5&&k<2.5){
  bool shop=k>1.5;
  vec2 modules=shop?vec2(1.48,3.22):vec2(1.32,2.94);
  vec2 p=st/modules,cell=floor(p),f=fract(p);
  float band=hash(vec2(cell.y,floor(wp.z*.05)));
  float v=hash(cell+floor(wp.xz*.07));
  float lit=shop?.67+.29*v:step(.624,v*.64+band*.41);
  float shade=step(.66,f.y)*.21;
  float pane=step(.069,f.x)*step(f.x,.979)*step(shop?.093:.227,f.y)*step(f.y,.915);
  float blind=step(.55,f.y)*step(.46,fract(f.y*17.))*.13;
  vec3 neon=mix(vec3(.42,.665,.998),vec3(1.,.769,.46),step(.626,band+.11*v));
  if(shop)neon=mix(vec3(.91,.456,.365),vec3(1.,.85,.62),v);
  float lamp=lit*(.22+.51*v+shade-blind)*(.93+.07*sin(time*2.+v*27.));
  lamp*=shop?.86:.77;
  vec3 glass=vec3(.069,.097,.192)+.064*vec3(v,v,1.)+.04*sin(3.*f.y);
  glass+=neon*lamp*(1.-.88*die);
  glass+=lit*step(.821,f.y)*vec3(.2,.22,.22)*(1.-die);
  if(shop){
   float shelf=step(f.y,.421)*step(.176,fract(f.x*4.+v))*.33;
   glass*=1.-shelf-.21*step(.92,fract(4.*f.y));
  }
  if(heat>.5){
    // The mullion and fracture never swim; hot air in the break does.
    float damage=hash(cell+vec2(89.172)+floor(wp.xz*.053));
    if(damage>.392){
      float broken=abs(f.x-.427-.227*v)+abs(f.y-.537)*.66+.62*n(4.926*w);
      float hole=1.-smoothstep(.631,.661,broken);
      float crack=1.-smoothstep(.004,.012,abs(.694-broken));
      vec2 air=vec2(wp.x*.764+wp.z*.536,wp.y*1.022-2.27*time);
      float eddy=n(air)+.38*n(air*1.965);
      float tongue=smoothstep(.19,.29,.91*eddy-.66*f.y);
      float dark=.64+.36*n(wp.xz*1.784+.031*wp.y);
      float room=step(.695,damage+.16*lit);
      float heatUp=room*dark*(.19+.66*tongue+.19*eddy);
      float bars=1.-.639*step(.92,fract(f.x*3.+.074*f.y+v));
      vec3 lobe=vec3(1.017,.215,.036)+vec3(.24,.37,.136)*smoothstep(.54,.96,heatUp);
      vec3 interior=vec3(.079,.058,.087)+lobe*heatUp*bars;
      glass=mix(glass,interior,hole);
      glass+=crack*vec3(.154,.192,.21);
    }
  }
  c=mix(c,glass,pane);
  c+=vec3(.047,.05,.088)*step(.946,f.y)+vec3(.069,.071,.12)*step(f.x,.022);
  c*=1.-step(f.y,.067)*.51;
 }else if(k>2.5&&k<9.5){
  if(k<8.5)c=poster(st,k,c);
  c=mix(c,vec3(.132,.114,.18),die*.924);
 }else if(k>10.5){
  c=display(st,k,c);
 }else if(k>9.5){
  c*=.62+.38*step(.75,sin(time*3.+wp.x));
 }else{
  c*=.82+.22*scorch;
 }
 c+=dusk*(vec3(.131,.064,.055)+.26*vec3(1.,.625,.46)*smoothstep(8.,29.,wp.y));
 if(die>.01){
  float broken=smoothstep(.34,.84,scorch);
  c*=.31+.73*broken;
  c+=vec3(.715,.758,.895)*frost*(.169+.165*scorch);
  c=mix(c,vec3(.157,.025,.045)+c*vec3(1.1,.29,.48),ash*.92);
  float blaze=smoothstep(.81,1.19,scorch+.14*sin(time*7.+wp.x));
  c+=heat*vec3(1.,.383,.049)*(.071+.997*blaze)*H(wp.y*.097);
 }
 if(frost>.52&&k<.5){
   float scratch=n(w*18.6)+.36*n(w*73.);
   float outward=abs(dot(normalize(cross(dFdx(wp),dFdy(wp))),vec3(.61,.657,-.416)));
   float salt=.31+.63*scratch;
   c*=.616+.311*outward;
   c+=vec3(.27,.329,.471)*(.34+.58*outward)*smoothstep(.525,.981,salt);
   float vein=abs(n(w*2.6)+.08*scratch-.4);
   c*=1.-.371*(1.-smoothstep(.003,.033,vein));
 }
 c*=.74+.26*smoothstep(0.,1.6,wp.y);
 vec3 air=atmosphere(c,wp);
 if(k>2.5&&k<3.5&&die<.1){
  float keep=smoothstep(.134,1.,blackout);
  air+=keep*c*vec3(.412,.37,.298);
 }
 gl_FragColor=vec4(air,1.);
}`
const asphalt=common+rainClock+`
 uniform vec3 coal;
 uniform vec4 glowA,glowB,glowC;
 // Position and normal of a real patch of road. Reflected figures and
 // emitter cores come from the opposite camera. Only diffuse and broad
 // roughness lobes are added here; no screen-locked glows.
 vec3 spillAt(vec3 p,vec3 n,vec3 eye,vec4 s,vec3 tint,float wet,float paint,float grain){
   vec3 delta=.001*s.xyz-p;
   float r2=max(.036,dot(delta,delta));
   vec3 wi=delta*inversesqrt(r2);
   float lambert=max(.0,dot(wi,n));
   vec3 h=normalize(wi+eye);
   float r=mix(.316,.117,wet)+.071*paint;
   float q=max(.0001,dot(n,h));
   float a2=r*r;
   float d=1.+q*q*(a2-1.);
   float kern=min(8.,a2/(d*d));
   float fresnel=.16+.834*pow(1.-min(1.,max(0.,dot(eye,h))),4.);
   float response=.397*lambert*(.5+grain+.54*paint)+kern*(.59+.631*wet)*fresnel;
   return tint*response*(s.w/(.83+.953*r2));
 }
uniform sampler2D reflection;
uniform vec4 shadows[8];
uniform vec4 imprints[${capacity}]; // x z seconds strength
uniform vec2 kicks[${capacity}];    // x component of spray, radius
uniform int footprints;
uniform vec4 tread[8];
varying vec3 wp;
varying vec4 screen;
float crossing(vec2 p,float at,float w,float len){
 float cut=edge(abs(p.y-at),w)*edge(abs(p.x),len);
 float gap=abs(fract(p.x/1.14)-.5);
 return cut*(1.-smoothstep(.239,.263+min(.27,fwidth(p.x)),gap));
}
float lanes(vec2 p,float d,float w){
 float x=abs(p.x);
 return step(d,p.y)*step(x,w)*max(max(edge(abs(x-w*.48),.083)*step(.39,fract(p.y*.156)),edge(abs(x-w+.38),.086)),step(p.x,0.)*edge(p.y-d,.27));
}
// Broken pairs of rings: xy slopes perturb the actual mirrored street, z is
// the thin lit rim and w the ink just behind it. All distances are on the road.
vec4 rings(vec2 uv,vec2 id,float pitch,float grain,vec2 footprint){
 vec4 hit=impact(id,time,0.);
 vec2 delta=(fract(uv)-hit.xy)*pitch;
 float dist=max(length(delta),.0001);
 vec2 radial=delta/dist;
 float age=hit.z;
 float radius=pitch*(.008+age*(.431-.171*age))*(.83+.138*hit.w);
 float dr=dist-radius+.011*(grain-.5);
 float aa=dot(abs(radial),footprint);
 float width=.006*pitch+.57*aa;
 float outer=H(dr/width);
 float inner=H((dr+.054*pitch)/width)*smoothstep(.097,.237,age);
 float wake=H((dr+.021*pitch)/width);
 float arc=smoothstep(.213,.72,grain+.46*radial.x*radial.y+.216*radial.y);
 arc*=.39+.61*smoothstep(.223,.478,abs(dot(radial,normalize(hit.xy))));
 float splash=H(dist/.036)*H(age/.114);
 float fade=(1.-smoothstep(.247,.837,age))*(1.-smoothstep(.019,.111,aa));
 return vec4(radial*(outer+.6*inner-wake),arc*(outer+.58*inner)+1.8*splash,wake*(.41+arc*.51))*fade;
}
vec3 roadLight(vec2 p,vec2 q,float wet,float crust,float grit,float walk,float gold,float range){
 vec2 foot=fwidth(p);
 float pixel=length(foot);
 float detail=1.-smoothstep(.008,.113,pixel);
 crust=mix(.5,crust,detail);
 grit=mix(.5,grit,1.-smoothstep(.007,.031,pixel));
 float pool=smoothstep(.637,.831,wet+.067*crust);
 float rim=H((wet+.067*crust-.76)/.046);
 float chip=.51*n(p*3.82)+.33*crust+.16*grit;
 float paint=walk*smoothstep(.212,.369,chip);
 vec3 base=vec3(.045,.051,.119)+crust*.094+wet*.046;
 base+=paint*vec3(.407,.427,.507)*(.61+.58*chip);
 base+=vec3(.746,.42,.138)*gold;
 // A recessed drain cover by the west stripe, with two machined lips.
 vec2 drain=p-vec2(-5.88,-1.67);
 float r=length(drain);
 float cap=edge(r,.389);
 float rib=step(.7,fract((abs(drain.x)+abs(drain.y))*22.))*(1.-smoothstep(.009,.054,pixel));
 base=mix(base,vec3(.091,.102,.179)*(.91-.42*rib)+.17*edge(abs(r-.335),.009),cap);
 vec2 first=p/dropPitch,second=p/.746+vec2(8.22,-3.45);
 vec4 wave=rings(first,floor(first),dropPitch,chip,foot);
 wave+=.69*rings(second,floor(second)+93.,.746,crust,foot);
 wave*=(.29+.94*pool)*(1.-.81*dusk)*(1.-cap*.86);
 // Project the water normal into the mirrored camera's frame. The source
 // coordinates of the grit and waves never move with the dolly.
 vec3 normal=viewMatrix[0].xyz*wave.x+viewMatrix[2].xyz*wave.y;
 float facing=clamp(1.-(cameraPosition.y*.001+.855)/range,0.,1.);
 vec2 scale=vec2(2.1,14.83);
 float grain=mix(n(p.yx*scale),n(p*scale),abs(viewMatrix[2].z));
 float flow=(grain-.5)*(.39+.61*detail)+.37*(crust-.5);
 float rough=(1.-pool*.813)*(.73+.44*crust)+.18*paint;
 vec2 jitter=rough*vec2(.013*(crust-.5),.149*flow);
 jitter+=vec2(-.008*normal.x,.016*normal.z-.011*normal.y);
 vec2 ray=q+jitter;
 vec2 filterStep=vec2(.0019,.0128)*rough;
 vec3 core=texture2D(reflection,ray).rgb;
 vec3 sides=texture2D(reflection,ray+filterStep).rgb+texture2D(reflection,ray-filterStep).rgb;
 vec3 echo=texture2D(reflection,ray+3.2*filterStep).rgb+texture2D(reflection,ray-3.2*filterStep).rgb;
 vec3 neon=(.39*core+.219*sides+.086*echo)*vec3(1.18,1.17,1.23);
 float border=1.-smoothstep(.498,.551,max(abs(ray.x-.5),abs(ray.y-.5)));
 float mirror=(.255+.301*pool+.246*facing)*(.73+.45*border)*(1.-.573*paint);
 vec3 c=mix(base,neon,mirror);
 if(glowA.w+glowB.w+glowC.w>0.){
   vec3 pt=vec3(p.x,-.855,p.y),eye=normalize(cameraPosition*.001-pt);
   vec3 nf=normalize(vec3(-wave.x*.024+.034*flow,1.,.041*wave.y+.041*rough*(chip-.52)));
   vec3 light=vec3(.0);
   if(glowA.w>.0)light+=spillAt(pt,nf,eye,glowA,vec3(1.18,.046,.127),pool,paint,chip);
   if(glowB.w>.0)light+=spillAt(pt,nf,eye,glowB,vec3(.018,.491,1.27),pool,paint,chip);
   if(glowC.w>.0)light+=spillAt(pt,nf,eye,glowC,vec3(.711,.182,1.514),pool,paint,chip);
   c+=.687*light/(1.+.917*light);
 }
 c+=vec3(.028,.121,.209)*H((p.x+.98)/3.8)*(.46+pool);
 c+=vec3(.126,.049,.083)*H((p.x+8.3)/3.6)*(.28+pool);
 c+=vec3(.091,.058,.022)*dusk;
 c+=vec3(.059,.117,.181)*rim*detail;
 c*=1.-.4*wave.w;
 c+=wave.z*(vec3(.417,.554,.686)+.41*neon);
 float strobe=smoothstep(.34,1.,blackout);
 float streak=H((p.x+1.-flow*1.5)/3.2)*(.28+.59*pool+.28*crust+.18*grain);
 c+=strobe*vec3(.106,.342,.68)*streak*(.57+.47*facing);
 c+=strobe*(.074+.358*streak)*paint*vec3(.41,.69,.81);
 return c;
}
// Rain over the damaged crossing. All marks are in world metres. The
// aggregate never swims with the camera; only the water and its reflected
// light move. A low shoulder of exposed stone interrupts the standing film.
vec3 stormRoad(vec2 p,vec2 q,float wet,float crust,float grit,float walk,float gold,float range){
 vec2 px=fwidth(p);
 float span=length(px);
 float nearRock=1.-smoothstep(.006,.027,span);
 float fine=1.-smoothstep(.003,.014,span);
 vec2 lane=mat2(.946,.324,-.324,.946)*p;
 float rut=n(lane*vec2(1.12,5.91)+19.);
 float tooth=n(lane*vec2(4.9,32.3)+rut*.81);
 // At near-boot range the coarse hash cells become square pixels.
 // Substitute an oblique, continuous aggregate in this material only.
 float gritAA=mix(.5,n(lane*vec2(121.3,156.1)+tooth*.87+23.),fine);
 float rock=mix(.5,crust+.32*(gritAA-grit),nearRock);
 float gouge=smoothstep(.37,.73,tooth*.72+rut*.28)*nearRock;
 float scuff=smoothstep(.26,.71,.51*rock+.25*rut+.24*tooth);
 float paint=walk*smoothstep(.42,.68,.34*n(p*4.7)+.37*rock+.29*tooth);
 // Paired wheel ruts collect narrow pools between the exposed stones.
 float channel=H((abs(lane.y+.368+.212*(rut-.5))-.811)/.232);
 float plane=.48*wet+.279*rut+.17*n(lane*1.26-3.)+.091*rock+.154*channel;
 float pool=smoothstep(.571,.73,plane);
 pool+=.47*(1.-pool)*channel*(.48+.52*tooth);
 float lip=H((plane-.659)/(.018+min(.05,span*.38)));
 // A shear fracture is a short, sloping channel. Do not draw a contour
 // around every patch of noise. Integrate its width over the pixel.
 float band=n(lane*1.13+6.);
 float shift=.25*(n(lane*2.72)-.5)+.039*(n(lane*11.27)-.5);
 float fault=lane.y+.29*lane.x-.511+.62*(band-.5)+shift;
 float width=.004+.009*scuff,aa=.6*fwidth(fault)+.0005;
 float broken=smoothstep(.26,.65,n(lane*vec2(1.85,.71))+.18*(rock-.5));
 float crack=H(fault/(width+aa))*broken*width/(width+aa);
 float ridge=H((fault-.021)/(.007+aa))*broken*nearRock;
 // Wet mineral face and the abraded, still faintly visible paint.
 vec3 base=mix(vec3(.126,.061,.112),vec3(.244,.104,.153),scuff);
 base+=vec3(.039,.048,.068)*(rock-.5)+vec3(.027,.032,.049)*gouge;
 base+=vec3(.124,.105,.118)*paint+vec3(.214,.085,.033)*gold;
 base*=1.-.36*crack-.124*pool;
 // Drive a vertically elongated reflection through shallow water. The
 // small slopes of the rain rings displace the same live mirror sample
 // as the broad runoff. Thin, gritty water scatters more than deep pools.
 vec2 grid=p/dropPitch;
 vec4 wave=rings(grid,floor(grid),dropPitch,rock,px);
 vec2 small=p/.796+vec2(6.4,-1.93);
 wave+=.73*rings(small,floor(small)+59.,.796,tooth,px);
 wave*=.224+.754*pool;
 float film=n(lane*vec2(2.31,17.4)+vec2(time*.24,-time*.16));
 float rough=(.68+.48*rock+.19*paint)*(1.-.768*pool);
 vec2 slope=vec2(.009*(rock-.5),.065*(film-.5)+.027*(tooth-.5)*nearRock)*rough;
 vec3 normal=viewMatrix[0].xyz*wave.x+viewMatrix[2].xyz*wave.y;
 vec2 ray=q+slope+vec2(-.007*normal.x,.012*normal.z-.008*normal.y);
 vec2 off=vec2(.0018,.0118)*rough;
 vec3 mirror=.38*texture2D(reflection,ray).rgb;
 mirror+=.223*(texture2D(reflection,ray-off).rgb+texture2D(reflection,ray+off).rgb);
 mirror+=.087*(texture2D(reflection,ray-off*2.86).rgb+texture2D(reflection,ray+off*2.86).rgb);
 float grazing=clamp(1.-(cameraPosition.y*.001+.855)/range,0.,1.);
 float rim=1.-smoothstep(.474,.516,max(abs(ray.x-.5),abs(ray.y-.5)));
 float shine=(.176+.369*pool+.31*grazing*grazing)*(.68+.32*rim)*(1.-.23*paint);
 vec3 c=mix(base,mirror*vec3(1.14,1.09,1.17),shine);
 // Broad red spill from the collapsed frontage and a weaker sky return
 // from the opposite side of the arcades. Broken highlights stay below
 // the value of the silhouettes. Only exposed lips carry a cool hairline.
 float fire=H((lane.y+2.56+.45*band)/3.27);
 float open=H((lane.x+.86+.44*film)/1.42);
 c+=vec3(.129,.017,.027)*fire*(.51+.49*rut+.49*pool);
 c+=vec3(.039,.057,.092)*open*(.24+.61*pool+.32*grazing);
 c+=vec3(.045,.069,.086)*(.64*ridge+.73*lip*scuff*nearRock);
 c*=1.-.227*wave.w;
 c+=wave.z*(vec3(.155,.167,.213)+.314*mirror);
 return c;
}
void main(){
 vec2 p=wp.xz,f=abs(p);
 vec2 a=vec2(p.x+p.y,p.x-p.y)*.707107;
 vec2 north=vec2(.9*f.x+.435*p.y,-.9*p.y+.435*f.x);
 float grit=hash(floor(p*96.));
 float wet=n(p*.57)+.39*n(p*1.93)+.22*n(p*8.51);
 float crust=n(p*13.)*.36+n(p*32.)*.32+.32*grit;
 float walk=max(max(crossing(a,0.,3.05,15.),crossing(p,13.46,2.93,10.83)),
   max(crossing(vec2(p.y,f.x),13.32,2.68,10.46),crossing(north,17.15,2.65,6.35)));
 float lines=max(max(lanes(p,17.22,10.72),lanes(vec2(p.y,f.x),16.82,10.46)),lanes(north,20.61,6.49));
 float gold=max(step(17.22,p.y)*edge(f.x,.075),step(16.82,f.x)*edge(f.y,.074));
 float die=ash+heat+frost;
 vec3 c;
 float range=length(cameraPosition*.001-wp+vec3(0.,.855,0.));
 vec2 uv=screen.xy/screen.w;
 vec2 q=vec2(.5-.5*uv.x,.5+.5*uv.y);
 if(die<.5){
  c=roadLight(p,q,wet,crust,grit,max(lines,walk),gold,range);
 }else if(ash>.5){
  c=stormRoad(p,q,wet,crust,grit,max(lines,walk),gold,range);
 }else{
  // The later fire and frost set looks keep their original asphalt.
  float puddle=smoothstep(.55,.947,wet);
  float stripe=max(lines,walk)*smoothstep(.16,.422,crust);
  c=vec3(.079,.081,.15)+.084*crust+.073*wet;
  c+=stripe*vec3(.44,.446,.502)*(.577+crust*.623)*(1.-die*.717);
  c+=vec3(.64,.32,.039)*gold;
  vec2 streak=p*vec2(2.,19.);
  float flow=n(streak+.17*time)+.51*n(streak*2.67-time*.49)+.21*grit-.878;
  float rough=(1.-puddle*.765)*(.788+.739*crust);
  vec2 ray=q+vec2(.011*(crust-.5),.107*flow)*rough;
  vec2 r=vec2(.0014,.0084)*rough;
  vec3 reflectionLight=.46*texture2D(reflection,ray).rgb+.27*(texture2D(reflection,ray+r).rgb+texture2D(reflection,ray-r).rgb);
  float facing=clamp(1.-(cameraPosition.y*.001+.855)/range,0.,1.);
  c=mix(c,reflectionLight*(1.12+.22*grit),(.217+.302*puddle+.207*facing)*(1.-.554*stripe)*(1.-frost));
  float split=abs(n(p*.79)+n(p*2.62)*.17+.05*grit-.56);
  c*=1.-.74*edge(split,.011);
  c=mix(c,vec3(.096,.012,.042)+c*vec3(1.,.283,.433),ash);
  c+=vec3(1.,.291,.079)*heat*(.087+.148*puddle+H(split*46.)*.66);
  c=mix(c,vec3(.565,.635,.781)+.133*wet+.112*crust,frost*(.633+.35*puddle));
 }
 float occlusion=1.;
 for(int i=0;i<8;i++){
  vec3 sh=shadows[i].xyz;
  if(sh.z>.0){
   vec2 v=(p-sh.xy)/sh.z;
   float core=length(v*vec2(.771,1.686));
   float tail=length(vec2(v.x-.44*v.y,v.y*.27));
   bool paw=shadows[i].w==1.;
   if(paw){
     float on=smoothstep(.021,.149,sh.z);
     vec2 sole=(p-sh.xy)*vec2(7.48,12.36);
     float foot=length(sole),spring=H((foot-1.168)/.065);
     float print=0.;
     for(int k=0;k<4;k++){
       float across=(float(k)-1.5)*.51;
       vec2 at=vec2(.73-.26*across*across,across);
       float toe=length((sole-at)*vec2(2.75,4.09));
       print=max(print,H(toe));
     }
     float wrinkle=sin(sole.x*4.7+sole.y*6.26+time*1.49);
     float wetEdge=H((foot-1.117+.041*wrinkle)/.104)*(.7+.3*wrinkle);
     c+=on*vec3(.064,.117,.178)*wetEdge;
     c+=on*vec3(.061,.082,.116)*spring*max(0.,wrinkle);
     occlusion*=1.-on*(.56*H(foot)-.083*wetEdge+.34*print+.093*H(tail));
   }else if(shadows[i].w==5.){
     float h=tread[i].z;
     float contact=1.-smoothstep(.0,.61,h);
     float pool=H(core*(1.08-.14*contact))*(.195+.247*contact);
     float crossArm=H(length(vec2(.82*v.x-tread[i].x*.54*v.y,.361*v.y)));
     occlusion*=(1.-pool)*(1.-crossArm*(.089+.07*contact));
   }else if(shadows[i].w==4.){
     float near=exp(-16.3*tread[i].z);
     float spot=length(v*vec2(.967,1.18));
     occlusion*=1.-near*(.56*H(spot)+.307*H(spot/.461));
     c+=near*vec3(.079,.037,.024)*H((spot-.841)/.102)*H(v.y);
   }else if(shadows[i].w==3.){
     vec2 q=p-sh.xy,axis=tread[i].xy;
     float altitude=max(0.,tread[i].z);
     float lift=smoothstep(.0,.281,altitude);
     vec2 swept=q+vec2(.114,.236)*altitude;
     float shadow=length(swept*vec2(1.12,.84))/(.574+.621*altitude);
     float retained=1.-smoothstep(86.031,86.123,time);
     float drop=retained*H(shadow)*(.311-.112*lift)*(1.-smoothstep(.69,1.45,altitude));
     occlusion*=1.-drop;
     vec2 sole=vec2(dot(q,axis),dot(q,vec2(axis.y,-axis.x)));
     vec2 fig=vec2(max(0.,abs(sole.x)-.158),sole.y);
     float size=length(fig)/(.176+.122*lift);
     float heat=H((size-1.133)/.097)*smoothstep(.068,.211,sole.x);
     occlusion*=1.-retained*(1.-lift)*(.63*H(size)+.389*H(size*.56));
     c+=retained*vec3(.162,.043,.041)*heat*(1.-lift);
   }else if(shadows[i].w==2.){
      float shoe=smoothstep(.004,.115,sh.z);
      vec2 toe=tread[i].xy;
      float lift=smoothstep(.001,.139,tread[i].z);
      vec2 q=p-sh.xy;
      vec2 u=vec2(dot(q,toe),dot(q,vec2(toe.y,-toe.x)));
      float arch=tread[i].w;
      float shape=length(vec2(max(0.,abs(u.x)-.076+.055*arch),u.y));
      float broken=sin(123.*p.x-79.*p.y+1.3*time)+.37*cos(341.*p.y+16.*u.x);
      float edge=shape-.067+.004*broken+.011*arch;
      float aa=.0028+.72*fwidth(edge);
      float worn=H(edge/(.004+aa));
      float crescent=max(0.,.47+.22*broken+u.x*1.53);
      float wake=H((edge-.013-.089*lift)/(.005+aa))+.39*H((edge-.053-.132*lift)/(.007+aa));
      float release=4.*lift*(1.-lift)+.49*arch;
      c+=vec3(.109,.146,.191)*shoe*crescent*(.32*worn+.92*release*wake)*(1.-frost);
      float shade=H(shape/(.073+.091*lift));
      occlusion*=1.-shoe*((.74-.32*lift)*shade+.168*H(tail));
   }else occlusion*=1.-.526*H(core)-.118*H(tail);
   if(die<.5){
    // A narrow contact penumbra interrupts the broken reflected colour.
    vec2 gaze=cameraPosition.xz*.001-sh.xy;
    vec2 along=gaze/max(.0001,length(gaze));
    float forward=dot(v,along),across=dot(v,vec2(along.y,-along.x));
    float penumbra=H(forward/3.18)*H(across/.867)*smoothstep(-.2,.83,forward);
    occlusion*=1.-.111*penumbra;
   }
  }
 }
 ${groundFlare}
 ${skidMark}
 // Project waves back into the same low-angle mirror. Separate waves
 // Superpose physically as slopes, never as light painted over the boot.
 if(footprints>0){
    float sizeW=clamp(.857*length(fwidth(p)),.0015,.027);
    float wetW=smoothstep(.21,.87,wet+.262*crust);
    float patchW=n(p*vec2(11.,24.))-.51;
    float breakupW=.034*patchW+.009*(grit-.5);
    float shore=0.,lip=0.;
    vec2 slope=vec2(0.);
    for(int j=0;j<${capacity};++j){
      if(j>=footprints)break;
      vec4 src=imprints[j];
      float age=src.z,amp=src.w;
      vec2 jump=kicks[j];
      vec2 rad=p-src.xy-vec2(jump.x*age*.091,0.);
      rad.y*=1.+.366*exp(-6.97*age);
      float d=length(rad);
      float arc=d+breakupW*(.69+age)-jump.y-.893*pow(age,.9);
      vec2 normal=rad/max(.001,d);
      float side=clamp(.71+.67*jump.x*normal.x+.72*patchW,.12,1.);
      float k=amp*smoothstep(.0,.028,age)*(1.-smoothstep(.123,.66,age))*side;
      float h=.014+sizeW+.017*age;
      float crest=H(arc/h)+.57*H((arc+.033+.112*age)/(.73*h));
      float trough=H((arc+.018+.034*age)/(.84*h))+.316*H((arc+.068+.131*age)/(.56*h));
      slope+=k*(crest-.68*trough)*normal;
      lip+=k*crest;
      shore+=k*(.47*trough+.24*H(d/(.166+.12*age)));
    }
    vec2 bent=q+vec2(.023,.116)*slope;
    vec3 bounce=texture2D(reflection,bent).rgb;
    c*=1.-clamp(shore*.7,0.,.54);
    c=mix(c,bounce,clamp(.71*length(slope)*(.39+.61*wetW),0.,.41));
    c+=mix(vec3(.313,.495,.678),vec3(.88,.491,.237),heat)*lip*(.44+.98*wetW);
 }
 ${breaks}
 ${well}
 c*=occlusion;
 gl_FragColor=vec4(atmosphere(c,wp),1.);
}`
const hazeV=`
attribute vec4 paint;
varying vec4 light;
varying vec2 st;
uniform float time,heat,ash,frost;
void main(){
 vec3 p=position;light=paint;st=uv*2.-1.;
 float k=paint.w;
 vec2 size=vec2(abs(k));
 if(k<0.){
  float s=position.x*73.+position.z*9.;
  p.y=mod(p.y+time*(.67+sin(s)*.357)*(1.-2.86*frost),6.);
  p.x+=.44*sin(.93*time+s);
  size*=vec2(1.1,1.83)*(.78+.4*sin(s+time*4.));
  light.rgb*=sin(p.y*.5236);
  light.rgb=mix(light.rgb,vec3(1.,.28,.015),heat);light.rgb=mix(light.rgb,vec3(.95,.97,1.1),frost);
 }else if(k>20.){
  size=vec2(k-20.)*vec2(.77,1.8);
  p.y=size.y*.823;
 }else{
  p.x+=(ash+heat+frost)*(.074*p.y+.18*max(p.y-6.,0.))*sign(p.x);
  p.y*=1.-.135*(ash+heat+frost);
 }
 vec4 v=modelViewMatrix*vec4(p,1.);
 if(k>20.){
   // A world-up quad with a foot on the deck. A view-facing plane at
   // the flame centre cut a rectangular line into the asphalt on the crane.
   vec2 eye=normalize(cameraPosition.xz*.001-p.xz);
   p.xz+=vec2(eye.y,-eye.x)*st.x*size.x;
   p.y+=size.y*.799*st.y;
   p.x+=.11*(st.y+1.)*size.y;
   v=modelViewMatrix*vec4(p,1.);
 }else v.xy+=st*size*1000.;
 gl_Position=projectionMatrix*v;
}`
const hazeF=common+`
varying vec4 light;varying vec2 st;
void main(){
 float k=light.w,r=length(st);
 vec3 c=light.rgb;
 if(k>20.){
  vec2 q=st*vec2(1.7,2.7)+vec2(k*8.,-time*1.9);
  float wav=n(q)+.45*n(q*2.81)+.177*n(q*6.88);
  vec2 flow=q*4.12+vec2(2.97*wav,.29*time);
  float tendon=n(flow)+.388*n(flow*2.126);
  float nearBurn=1.-smoothstep(-.573,.703,st.y);
  float eddies=.243*(tendon-.694)*(.49+nearBurn);
  float l=(1.-st.y)*.412-abs(st.x+.27*(wav-.55))+.699*(wav-.661)+eddies;
  c=vec3(1.,.279,.027)*smoothstep(.0,.59,l)+vec3(.686,.633,.22)*smoothstep(.401,.932,l);
  c*=.721+.23*smoothstep(.41,.943,tendon);
  float tip=H((l-.368)/.092)*(1.-smoothstep(.23,.729,st.y));
  c+=vec3(.491,.144,.045)*tip*nearBurn*smoothstep(.23,.74,tendon);
  c*=smoothstep(-.996,-.53,st.y+.11*(wav-.81)*(1.-abs(st.y)))*(1.-smoothstep(.164,.982,st.y))*(1.-smoothstep(.542,.967,abs(st.x)))*heat*.787;
 }else{
  c*=.773*H(3.1*r)+.243*H(1.42*r);
  if(k<2.)c+=light.rgb*(.57*H(16.*r)+.15*H(47.*st.y)*H(st.x*2.4));
  if(k>0.)c*=1.-.966*(heat+ash+frost);
  c*=1.-smoothstep(.761,1.,r);
 }
 gl_FragColor=vec4(c*(1.-blackout),1.);
}`

// Miniature commuters have a continuous route around the five zebra crossings.
// Bake the two arc-length paths once. No modulo teleport at a kerb or walking
// through the cinema, and the middle stays free for the principals.
function loop(outside){
 const half=outside?[[0,-19.69],[2,-19.24],[11.64,-14.569],[13.98,-12.46],
  [14.39,-9.71],[14.39,7.464],[13.19,9.32],[10.24,9.875],[9.075,12.96],[7.476,14.358],[0,14.358]]
 :[[0,-17.82],[2,-17.39],[10.48,-13.235],[12.57,-11.61],
  [12.56,-9.73],[12.56,6.84],[11.91,7.736],[8.86,8.591],[7.19,11.85],[6.33,12.484],[0,12.484]]
 const path=[...half,...half.slice(1,-1).reverse().map(([x,z])=>[-x,z])]
 const curve=new T.CatmullRomCurve3(path.map(([x,z])=>vec(x,0,z)),true)
 curve.arcLengthDivisions=2048
 const length=curve.getLength(),n=1024
 const points=curve.getSpacedPoints(n)
 for(let i=0;i<n;i++){
  const a=points[(i+n-1)%n],b=points[(i+1)%n],d=Math.hypot(b.x-a.x,b.z-a.z)
  points[i].dx=(b.x-a.x)/d;points[i].dz=(b.z-a.z)/d
 }
 points[n]=points[0]
 return {length,sample(attr,i,s,side,offset){
  const u=n*(s/length-Math.floor(s/length)),j=Math.floor(u),v=u-j
  const a=points[j],b=points[j+1]
  const x=a.x+(b.x-a.x)*v,z=a.z+(b.z-a.z)*v
  const dx=a.dx+(b.dx-a.dx)*v,dz=a.dz+(b.dz-a.dz)*v
  attr.setXYZW(i,x+dz*offset,z-dx*offset,dx*side,dz*side)
 }}
}

function commuter(b){
 // Negative paint codes label body parts for the pose shader.
 for(let s of [-1,1]){
  let x=s*.092
  b.tube(x,.123,0,.049,.076,.341,0x202036,-1,5)
  b.tube(x,.464,0,.076,.092,.373,0x24223a,-1,5)
  b.tube(x,.002,.044,.071,.061,.126,ink,-1,6,1.83)
  b.tube(s*.228,.778,0,.049,.061,.293,0xb0acbf,-8,5)
  b.tube(s*.228,1.071,0,.061,.077,.293,0xd1c8db,-3,5)
  b.tube(s*.228,.691,.01,.039,.052,.095,0xba8272,-9,5)
 }
 b.tube(0,.64,0,.212,.171,.368,0xb3a6bb,-2,7,.846)
 b.tube(0,1.008,0,.171,.241,.313,0xdfdbe6,-2,7,.691)
 b.tube(0,1.321,0,.241,.09,.092,0xfff6eb,-2,7,.691)
 b.tube(0,1.388,.01,.071,.079,.124,0xaa7967,0,6)
 b.tube(0,1.455,.028,.065,.119,.139,0xba8a7b,0,7,1.148)
 b.tube(0,1.572,.016,.136,.129,.113,0x261e30,-10,7)
 b.tube(0,1.685,.016,.129,.043,.062,0x443451,-10,7)
 b.tube(0,1.382,-.071,.086,.119,.211,0x221a30,-6,6,.811)
 b.tube(0,1.338,0,.147,.128,.107,0xf4c9af,-11,7,1.071)
 b.box(-.196,.661,-.102,.137,.314,.302,0x221e31,-7)
 b.tube(-.202,.923,-.11,.017,.017,.399,0x433346,-7,4)
 // Faceted vinyl, a scalloped hem, ferrule, and a shaft down to the grip.
 b.tube(0,1.107,0,.012,.012,.997,0x967b8a,-5,4)
 b.tube(0,2.076,0,.023,.013,.075,ink,-5,4)
 for(let i=0;i<10;i++){
  const p=(j,r,y)=>[sin(j*tau/10)*r,y,cos(j*tau/10)*r]
  const a=p(i,.586,1.787),e=p(i+1,.586,1.787),tip=p(i,0,2.09)
  const c=p(i,.404,1.991),d=p(i+1,.404,1.991)
  let shade=.71+.27*cos(i*tau/10+.77)
  b.face(tint(0xf1e4ff,shade),-4,[a,e,d,c])
  b.face(tint(0xf6f5ff,shade+.226),-4,[c,d,tip,tip])
  b.face(0xfff8ff,-4,[a,p(i+.5,.559,1.819),e,p(i+.5,.559,1.85)])
 }
}

function taxi(b){
 b.box(0,.19,0,1.782,.589,4.261,0xc4c5cc,-1)
 b.box(0,.761,-.11,1.747,.087,4.103,0xe3dbd1,-1)
 b.box(0,1.398,-.149,1.411,.095,1.873,0xe1dfe5,-1)
 b.box(0,1.493,-.095,.506,.171,.209,ivory,9)
 b.box(0,.351,2.138,.562,.211,.057,ivory,9)
 for(let s of [-1,1]){
  const edge=s*1.425-.128,top=s*.923-.149
  b.face(0x345171,0,[[-.861,.842,edge],[.861,.842,edge],[.704,1.412,top],[-.704,1.412,top]])
  b.face(0x181f34,0,[[s*.863,.842,-1.553],[s*.863,.842,1.297],[s*.704,1.414,.774],[s*.704,1.414,-1.072]])
  for(let z of [-.06,-1.414,1.235]){
   let v=z-.289*z
   b.face(0x34334a,0,[[s*.872,.842,z-.058],[s*.872,.842,z+.058],[s*.718,1.415,v+.058],[s*.718,1.415,v-.058]])
  }
  b.box(.623*s,.526,2.135,.439,.161,.05,0xfff5d4,9)
  b.box(.633*s,.537,-2.135,.463,.174,.05,red,9)
  b.box(.893*s,.614,0,.027,.095,4.197,0xffa833)
  b.box(.937*s,.931,1.03,.157,.095,.218,iron)
  for(let e of [-1,1])for(let j=0;j<8;j++){
   const p=(k,d)=>[s*d,.307+.306*sin(tau*k/8),e*1.346+.306*cos(tau*k/8)]
   b.face(ink,0,[p(j,.741),p(j,.932),p(j+1,.932),p(j+1,.741)])
   b.face(ink,0,[p(j,.932),p(j+1,.932),[s*.932,.307,e*1.346],[s*.932,.307,e*1.346]])
   const hub=k=>[s*.939,.307+.136*sin(tau*k/8),e*1.346+.136*cos(tau*k/8)]
   b.face(0x676377,0,[hub(j),hub(j+1),[s*.939,.307,e*1.346],[s*.939,.307,e*1.346]])
  }
 }
}

const trafficPaint=common+`
varying vec4 col;
varying vec3 wp;
void main(){
 vec3 c=col.rgb;
 float edgeLight=smoothstep(1.45,2.14,wp.y);
 c+=edgeLight*vec3(.063,.128,.212)+dusk*vec3(.092,.049,.041);
 c+=vec3(.152,.062,.023)*H((wp.y-1.26)*2.)*H((wp.z+19.)*.41);
 gl_FragColor=vec4(atmosphere(c,wp),1.);
}`

function stream(parent,uniforms,people){
 const r=random(people?314:441),pick=a=>a[Math.floor(r(0,a.length))]
 const b=new Batch(),route=[],pace=[],fabric=[],shade=[],walkers=[]
 const coats=[0x24273a,0x282e46,0x343653,0x423145,0x1e273d,0x99715a,0x4e5263,0x395562,0x743853]
 const silk=[0x7b87af,0xaebcd5,0x332e4e,0x497e8c,0xa24252,0xe6b48a,0x416487,0xb77283,0x2c3253]
 if(people){
  commuter(b)
  for(let dir of [-1,1]){
   const path=loop(dir>0),speed=dir>0?1.375:1.184
   // Paired intervals and occasional gaps instead of evenly spaced clones.
   for(let s=r(1.6,3.1);s<path.length-1.59;s+=r()<.43?r(1.76,2.314):r(2.731,4.841)){
    walkers.push({path,s,dir,speed,offset:r(-.189,.189)})
    route.push(0,0,0,1)
    pace.push(r(),speed,r(.874,1.061),r(.595,.727))
    fabric.push(...rgb(pick(coats)),r())
    shade.push(...rgb(pick(silk)),r())
   }
  }
 }else{
  taxi(b)
  function queue(x,z,dx,dz,n){
   for(let i=0;i<n;i++){
    route.push(x-dx*i*6.417,z-dz*i*6.417,dx,dz)
    pace.push(25.12+.38*i,3.14+.043*i,0,0)
    fabric.push(...rgb(pick([0x242332,0x394463,0xc9973a,0x295953,0xb1b5ca])),0)
   }
  }
  for(let s of [-1,1])queue(s*19.981,s*2.71,-s,0,4)
  queue(-3.38,20.397,0,-1,3)
 }
 const g=b.geometry(true)
 const attr=values=>new T.InstancedBufferAttribute(new Float32Array(values),4)
 const paths=attr(route)
 g.setAttribute('route',paths);g.setAttribute('pace',attr(pace));g.setAttribute('jacket',attr(fabric))
 if(people){
  paths.setUsage(T.DynamicDrawUsage)
  g.setAttribute('canopy',attr(shade))
 }
 g.instanceCount=pace.length/4
 const o=add(parent,g,new T.ShaderMaterial({uniforms,defines:people?{WALK:1,MOVES:1}:{MOVES:1},
    vertexShader:vertex,fragmentShader:trafficPaint,side:T.DoubleSide}))
 o.name=people?'Crosswalk • umbrella commuters':'Crosswalk • cab queue'
 o.frustumCulled=false
 if(people)return t=>{
  for(let i=0;i<walkers.length;i++){
   const {path,s,dir,speed,offset}=walkers[i]
   path.sample(paths,i,s+dir*speed*t,dir,offset)
  }
  paths.needsUpdate=true
 }
}
function district(city,uniforms){
 const r=random(78321),pick=a=>a[Math.floor(r(0,a.length))],b=new Batch(true),glow=new Batch(true),flame=new Batch()
 // Never spend the debris generator's random sequence on street dressing.
 const accent=random(9361)
 function layer(k,draw){
  const prev=b.layer
  b.layer=glow.layer=k;draw();b.layer=glow.layer=prev
 }
 const aura=(x,y,z,size,color,strength=.45,target=glow)=>{
  let q=b.point(x,y,z);target.face(tint(color,strength),size,[q,q,q,q])
 }
 const colors=[0x353755,0x343251,0x3d4162,0x2a2c48,0x454459,0x2b3050]
 function poster(x,y,z,w,h,c,id,show=0){
  function billboard(kind){
   b.box(x,y-.18,z,w+.34,h+.36,.32,ink)
   b.panel(x,y,z+.179,w,h,c,kind)
   if(w>2.8)aura(x,y+h*.5,z+.28,Math.max(w,h)*.91,c,.148)
  }
  layer(-1,()=>billboard(id))
  if(show)layer(1,()=>{
   billboard(show)
   for(let i of [-1,1]){
    b.panel(x+i*(.5*w+.111),y,z+.18,.042,h,0x848caf)
    b.panel(x+i*(.5*w+.111),y+h*.68,z+.19,.055,h*.31,ivory,9)
   }
  })
 }
 const tenants=['カメラ','カラオケ','月光','ネオン','カフェ','スキヤキ','アトラス','レトロ','ホシ','ホテル','サクラ','星空']
 let bladeId=0
 function blade(x,y,z,w,h,c,label){
  layer(-1,()=>{
   b.box(x,y-.083,z,w+.18,h+.166,.466,ink)
   b.panel(x,y,z+.245,w,h,c,8)
   type(b,x,y,z+.271,w*.86,h*.91,pick(names),true,ivory)
   b.panel(x,y+h+.106,z+.269,w,.101,c,9)
  })
  layer(1,()=>{
   let code=bladeId++,text=label||tenants[code%tenants.length]
   if(!label&&code%4===0)return
   let bright=label||code%3===1
   if(!label){w*=accent(.61,.93);h*=accent(.67,1.09)}
   b.box(x,y-.083,z,w+.18,h+.166,.466,ink)
   b.panel(x,y,z+.245,w,h,bright?c:0x171f38,9)
   for(const s of [-1,1]){
    b.panel(x+s*(w*.5-.068),y+.07,z+.267,.032,h-.14,bright?ivory:c,9)
    b.box(x,y+h*(.5+.421*s),z*.5,w*.63,.163,z,iron)
   }
   type(b,x,y,z+.281,w*.81,h*.894,text,true,bright?ivory:c,.81)
   b.panel(x,y+h-.268,z+.266,w*.6,.049,ivory,9)
   if(label)aura(x,y+h*.5,z+.342,w*2.03,c,.224)
  })
 }
 function roof(w,h,d){
  b.box(0,h,-d*.5,w+.139,.234,d+.14,iron)
  b.box(-.134*w,h,-d*.4,.37*w,1.89,.36*d,0x25283f)
  for(let j=0;j<4;j++)b.box(-.134*w,h+.29+.315*j,-.217*d,.34*w,.172,.081,ink)
  if(r()<.651){
   let x=.267*w,z=-d*.145,l=r(2.6,8.62)
   b.box(x,h,z,.122,l,.12,ink);b.box(x,h+l,z,.134,.164,.137,red,10)
   aura(x,h+l,z,.962,red,.53)
   for(let i=1;i<4;i++)b.box(x,h+l-.29*i,z,1.18,.055,.047,iron)
  }
 }
 // The two cinema entrances, five curved shop bays on the drum, and two
 // beneath the railway. Leave actual stretches of wall between the signs.
 const frontRow=[
  ['ラーメン',0xe5324b,0],['カフェ',0x4594cf,1],
  ['ロマン',0xef993f,2],['ホテル',0x32609e,1],['サクラ',0xfd557b,0],
  ['月光',0xeeb069,3],['カメラ',0x2b9bb1,2],
  ['アトラス',0x216fba,2],['ネオン',0xe33b82,1]
 ]
 let shopId=0
 function vending(x,z){
  b.box(x,.157,z,1.06,1.891,.643,0xb82342)
  b.panel(x,.89,z+.333,.956,1.019,0xffeec3,9)
  for(let i=0;i<3;i++){
   let y=.934+i*.321
   b.panel(x,y,z+.346,.924,.064,0x545773)
   for(let j=-3;j<=3;j++)b.panel(x+.124*j,y+.076,z+.349,.084,accent(.146,.216),signs[Math.floor(accent(0,7))],9)
  }
  b.panel(x,.32,z+.337,.713,.238,ink)
  b.panel(x+.289,.593,z+.338,.241,.216,iron)
  b.panel(x+.29,.684,z+.354,.183,.033,ice,9)
  aura(x,1.27,z+.411,1.38,ivory,.221)
 }
 function front(x,s,c){
  const index=shopId++,near=Math.hypot(b.x,b.z)<43
  const [name,col,style]=frontRow[index]||[tenants[(index*5+7)%tenants.length],c,index%4]
  const span=s-.18,lit=style===0||style===2
  const signHeight=lit?.94:.73,doors=style===1?-s*.193:s*.16
  b.panel(x,.157,.097,span,2.756,0x2a2141,2+accent(.024,.451),span,2.756)
  b.box(x-s*.5,.137,.162,.198,4.397,.403,iron)
  b.box(x,2.865,.366,span,1.494,.634,style===3?0x3c2942:0x191934)
  b.panel(x,3.139,.707,span-.066,signHeight,lit?col:ink,9)
  if(near||index%3!==0)type(b,x,3.139,.729,span*.87,signHeight*.93,name,false,lit?ivory:col,.834)
  b.box(x,2.709,.694,span,.137,1.49,ink)
  b.panel(x,2.732,1.452,span-.07,.056,col,9)
  b.panel(x,.201,.195,span,.261,ink)
  for(let j of [-1,1])b.panel(x+doors+.632*j,.163,.232,.067,2.55,ink)
  if(!near)return
  b.panel(x,4.222,.717,span,.044,lit?iron:col,9)
  b.panel(x+doors,.16,.228,.042,2.51,iron)
  b.panel(x+doors-.08,.916,.258,.049,.605,ivory)
  b.panel(x,1.042,.193,span,.049,col,9)
  b.box(x,2.661,1.22,span*.84,.055,.227,ivory,9)
  aura(x,2.411,1.328,2.938,col,.228)
  if(style===0){
   // A split noren and a pair of ribbed lanterns.
   for(let i=-2;i<=2;i++)b.panel(x+doors+i*.362,2.001+accent(-.044,.044),.665,.34,.667,0x8a2441)
   for(let side of [-1,1]){
    const a=x+side*span*.396
    b.tube(a,1.824,.963,.127,.226,.224,0xff772f,9)
    b.tube(a,2.048,.963,.226,.122,.376,0xffb65d,9)
    for(let j=0;j<3;j++)b.tube(a,1.94+j*.142,.963,.211,.211,.016,0x90303b,0,6)
    b.box(a,2.414,.963,.113,.28,.113,ink)
    aura(a,2.033,1.214,.896,0xff8235,.462)
   }
  }else if(style===1){
   // Sloping awning, a menu easel, and the low brass rail.
   b.face(col,0,[[x-span*.5,2.495,1.46],[x+span*.5,2.495,1.46],[x+span*.5,3.067,.707],[x-span*.5,3.067,.707]])
   b.panel(x,2.361,1.457,span,.147,col)
   b.panel(x,2.375,1.467,span,.036,ivory)
   b.box(x+s*.234,.16,1.365,.596,1.033,.169,ink)
   b.panel(x+s*.234,.31,1.458,.494,.791,0x3a4560)
   for(let j=0;j<4;j++)b.panel(x+s*.234,.479+.124*j,1.462,.284+.076*(j%2),.024,ivory)
  }else if(style===2&&s>4.06){
   vending(x-s*.323,1.12)
  }else{
   for(let j=0;j<3;j++)b.panel(x+(j-1)*.235*s,.51,.244,.167*s,1.33,signs[(index+j)%signs.length])
  }
 }
 function shops(w,c){
  let n=Math.max(1,Math.round(w/5.96)),s=(w-.4)/n
  for(let i=0;i<n;i++){
   let x=s*(i+.5-n/2),color=i?pick(signs):c
   layer(1,()=>front(x,s,color))
   layer(-1,()=>{
    b.panel(x,.166,.106,s-.16,3.32,0xa06c65,2,s-.16,3.32)
    b.box(x,2.817,.641,s-.17,.266,1.38,ink)
    b.box(x,2.777,1.057,s-.292,.082,.12,ivory,9)
    b.box(x,3.061,.42,s-.165,1.296,.714,iron)
    b.panel(x,3.114,.821,s-.27,1.113,color,8)
    type(b,x,3.126,.854,s-.63,1.083,pick(names),false,ivory)
    b.box(x-s*.5,.12,.138,.247,4.531,.557,iron)
    b.box(x,.144,.236,.117,2.701,.24,ink)
    b.panel(x,1.018,.366,s-.237,.181,color,9)
    aura(x,2.514,1.115,3.61,color,.18)
    if(r()>.67){
     b.box(x+s*.32,.164,1.42,1.211,1.955,.751,0x95223d)
     b.panel(x+s*.32,.981,1.812,1.021,.918,ivory,2,1.6,3.27)
     b.panel(x+s*.32,.451,1.82,.747,.177,ink)
    }
   })
  }
 }
 function block(x,z,a,w,h,d,c=pick(signs),level=1){
  b.frame(x,z,a)
  b.box(0,0,-d/2,w,h,d,pick(colors),1+accent(.01,.457))
  if(level===0)return
  roof(w,h,d)
  b.box(0,.012,-d/2+1.41,w+.43,.137,d+3.89,0x494559)
  b.box(0,.153,2.421,w,.031,.29,0xd3a654)
  shops(w,c)
  for(let y=4.489;y<h-.2;y+=5.88){
   b.box(0,y,.167,w+.114,.313,.538,iron)
   b.panel(0,y+.077,.452,w,.063,y===4.489?c:0x859abf,y===4.489?9:0)
  }
  layer(1,()=>{
   if(Math.hypot(x,z)>63)return
   const edge=w*.46*(z>0?-1:1),tint=accent()<.6?0x46556d:0x292a42
   // Recessed service stairs on selected blocks, otherwise an elevator rib.
   if(level===1&&x*z>0){
    const origin=w*.168
    for(let y=5.078;y<h-2.94;y+=2.94){
     b.box(origin,y,.98,3.297,.17,1.211,tint)
     b.panel(origin,y+.918,1.592,3.19,.056,0x9c94a1)
     b.face(iron,0,[[origin-1.32,y,.884],[origin-1.011,y,.884],[origin+1.362,y+3.,.884],[origin+1.021,y+3.,.884]])
     for(let i=-2;i<=2;i++)b.panel(origin+.709*i,y,1.59,.049,.918,iron)
    }
   }
   if(level===1)b.box(edge,4.82,.276,.677,h-4.821,.747,tint)
   // Rooftop plant and light-catching parapets on the foreground dolly lane.
   if(z>10&&z<21){
    b.box(0,h+.209,.013,w,.424,.135,tint)
    for(let dir of [-1,1]){
     b.box(dir*(w*.5-.051),h+.174,-d*.5,.139,.499,d,iron)
     b.box(dir*w*.321,h+.189,-2.25,1.596,.967,1.51,tint)
     for(let j=-2;j<=2;j++)b.box(dir*w*.321,h+1.158,-2.25+j*.223,1.389,.019,.122,ink)
    }
   }
  })
  if(level===1){
   let sign=pick([4,5,6,7])
   let wide=sign>5,H=wide?Math.min(5.25,w*.34):Math.min(9.3,h-6.42)
   if(r()<.632)poster(0,h-H-1.386,.696,wide?w*.83:w*.477,H,c,sign)
   blade(w*.39,4.786,1.131,1.52,6.47,pick(signs))
   if(r()<.651)blade(-w*.417,6.386,.817,1.361,7.716,pick(signs))
  }
 }
 // Central cinema: a faceted prow, stepped shop arcade, ribbons and a living LED eye.
 block(-.883,-25.6,0,14.2,24.67,14.29,0xff3971,2)
 for(let s of [-1,1]){
  b.tube(6.89*s,0,0,.674,.674,25.09,0x55536b,0,10)
  b.panel(6.84*s,5.12,.694,.115,18.974,s<0?0xff4de1:ice,9)
  b.box(6.84*s,24.91,0,1.339,.193,1.355,iron)
 }
 poster(0,8.896,.72,11.87,13.66,0x21ceff,3,3)
 poster(-3.03,5.012,.63,5.87,3.324,0xffb435,7)
 poster(3.033,5.012,.63,5.796,3.324,0xf63862,5)
 layer(1,()=>{
  // A single theatre marquee with stepped wings below the iris.
  b.box(0,4.906,.886,12.177,3.512,.87,ink)
  b.panel(0,5.058,1.34,11.86,3.218,0x591e45)
  type(b,0,5.586,1.391,6.71,2.156,'シネマ',false,0xffdda1,.795)
  for(let s of [-1,1]){
   for(let j=0;j<3;j++){
    let w=2.17-.459*j
    b.panel((3.48+w*.5)*s,6.966-.318*j,1.405,w,.117,0xffb852,9)
   }
   for(let i=-18;i<=18;i++)b.panel(i*.31,6.634+s*1.413,1.415,.099,.086,0xffecb0,9)
   b.panel(0,6.651+s*1.583,1.39,11.862,.047,0xff5071,9)
   b.box(s*6.391,4.993,1.02,.186,17.784,.231,iron)
   b.panel(s*6.391,5.321,1.144,.065,17.152,0xffae86,9)
   aura(s*2.6,6.8,1.52,4.783,0xff5a27,.241)
  }
 })
 b.box(0,23.013,.453,12.38,.319,.594,0x322438)
 b.panel(0,23.651,.436,5.88,.082,ice,9)
 aura(0,14.91,1.03,14.4,0x1d8eff,.23)
 for(let i=0;i<11;i++)b.box(-6.1+i*1.22,23.886,.091,.048,1.67,.048,ink)
 b.box(0,25.481,.091,12.286,.043,.052,ink)
 // Drum, with curved trim and two tangential screens.
 const drum=[-25.07,-20.84],R=7.52
 b.frame(...drum)
 b.tube(0,.0,0,R,R,26.78,0x4d435b,1,32)
 b.tube(0,26.717,0,R,0,.01,iron,0,32)
 b.tube(0,0,0,R+2,R+2,.142,iron,0,32)
 b.tube(0,.14,0,R+2,.01,.008,iron,0,32)
 b.box(0,26.776,0,7.427,1.678,6.64,0x1c1e32)
 for(let y of [4.27,7.53,11.1,15.87,20.63,24.84,26.11]){
  b.tube(0,y,0,R+.23,R+.23,.27,y===24.84?0xefbc94:iron,0,32)
  b.tube(0,y+.266,0,R+.24,R,.181,ink,0,32)
 }
 for(let i=-2;i<=2;i++){
  let a=.752+i*.567
  b.frame(drum[0]+R*sin(a),drum[1]+R*cos(a),a)
  shops(4.069,i%2?0xf73e5e:0x429aca)
 }
 for(let s of [-1,1]){
  let a=.782+.494*s
  b.frame(drum[0]+R*sin(a),drum[1]+R*cos(a),a)
  poster(0,6.721,.407,6.903,16.41,s<0?red:0x933cfa,s<0?4:5,s<0?11:12)
 }
 // Corner department store, projecting canopies, arcade strip and blades.
 block(18.284,-16.52,-.741,14.8,28.6,13.62,0x224ad6,2)
 for(let i=0;i<6;i++){
  let y=5.27+2.94*i
  b.box(0,y,.58,15.261,.416,1.404,0x393d57)
  b.panel(0,y+.168,1.291,14.628,.082,i%3===0?0xf7c249:0x7299e1,9)
 }
 poster(0,22.037,.701,13.891,4.616,0xffc9ee,6,13)
 blade(-5.669,6.184,1.728,2.144,9.627,0x3037be,'星空')
 blade(5.66,7.721,1.71,2.246,8.715,0xee265c,'シブヤ')
 layer(1,()=>{
  // Projecting balconies separate the retail floors from the offices.
  for(let j=0;j<5;j++){
   let y=5.685+2.94*j
   b.panel(0,y,1.249,10.41,.505,0x242d4a)
   b.panel(0,y+.794,1.262,10.52,.056,0xafbdce)
   for(let i=-6;i<=6;i++)b.panel(i*.856,y,1.253,.05,.79,iron)
  }
  for(let i of [-1,1])b.panel(i*7.184,4.994,1.329,.074,21.904,0x5abffa,9)
 })
 for(let s of [-1,1]){
  // Apartments adjoining the cinema, following the two diverging north roads.
  for(let j=0;j<4;j++){
   let d=j*12.19+32
   block(s*(d*.435+5.79),-d*.9+2.77,-s*1.119,11.674,r(13.3,31.9),10.27)
   if(j>0)block(s*(d*.435-6.06),-d*.9-2.27,s*1.97,11.595,r(17,39),11)
  }
  // Street flanking the camera: allowing for the open movie-set dolly lane.
  for(let j=0;j<4;j++){
   let z=17.635+14.585*j
   block(s*14.78,z,-s*1.571,14.39,j<2?r(7.324,11.25):r(18.75,29.),12.7,pick(signs),j<2?2:1)
   block(s*(33.453+j*15.62),14.562,PI,15.328,r(15,28),13.636)
   block(s*(37.925+j*15.82),-14.727,0,15.554,r(22,36),12.692)
  }
 }
 for(let i=0;i<83;i++){
  let a=tau*.381966*i,d=r(59,145)
  if(Math.abs(cos(a))>.84)d+=25
  let w=r(12.43,25.67),h=r(19.5,65.4)
  block(-sin(a)*d,-cos(a)*d,a,w,h,r(9.5,19.1),ice,0)
  b.box(-w*.17,h,-6,w*.39,r(1.9,5.1),6.19,iron)
  if(i%3===0){
   b.box(w*.347,h,-1,.14,4.67,.14,ink)
   b.box(w*.347,h+4.67,-1,.202,.243,.242,red,10)
  }
 }
 // A strip of lit tenants angled back into each of the two narrow streets.
 layer(1,()=>{
  for(let s of [-1,1]){
   for(let j=0;j<4;j++){
    const d=31.2+j*8.59
    b.frame(s*(.435*d-5.59),-.9*d-2.175,s*.82)
    const color=[0x6ee3ed,0xffbe63,0xff4891,0x3998ed][s<0?j:3-j]
    const h=6.2+j*1.79
    b.box(0,3.91,0,1.24,h,.293,ink)
    for(let i=0;i<5;i++){
     b.panel(0,4.03+i*h*.192,.17,1.111,h*.165,i===1?0xffe2b0:color,9)
     for(let k=-1;k<=1;k++)b.panel(.19*k,4.249+i*h*.192,.185,.091,h*.089,iron)
    }
    aura(0,5.18,.295,3.77,color,.39)
   }
  }
 })
 // Street furniture is silhouette geometry throughout: it reads even in a power failure.
 function lamp(x,z,a,signal){
  b.frame(x,z,a)
  b.tube(0,0,0,.111,.071,6.612,0x313148,0,6)
  b.tube(0,0,0,.192,.153,.81,0x29283d,0,6)
  b.box(0,6.455,.767,.093,.095,1.681,iron)
  b.box(0,6.312,1.876,.392,.187,1.078,ink)
  b.box(0,6.231,1.876,.321,.09,.977,ivory,9)
  aura(0,6.18,1.87,2.46,0xffc995,.86)
  layer(-1,()=>{
   b.box(0,2.79,.088,.318,.77,.166,ink)
   b.panel(0,2.847,.19,.271,.27,0x2ffee0,9)
  })
  layer(1,()=>{
   b.tube(0,.814,0,.135,.129,.176,0x908894,0,6)
   b.panel(0,.276,.209,.205,.096,0xffb935,9)
   if(!signal&&Math.abs(z)>22)return
   b.box(0,2.49,.179,.535,1.086,.294,0x191929)
   b.panel(0,2.528,.339,.462,.463,0x22ffdf,14)
   b.panel(0,3.036,.339,.462,.463,0xff392d,15)
   b.box(0,3.501,.436,.548,.05,.368,iron)
   b.box(0,3.004,.436,.548,.05,.368,iron)
   b.box(0,1.068,.076,.215,.343,.224,0xdf8425)
   b.panel(0,1.162,.192,.124,.122,ink)
  })
  if(signal){
   b.box(signal*1.716,5.132,0,3.64,.106,.145,iron)
   b.box(signal*3.317,4.805,.184,1.56,.596,.382,ink)
   for(let j=-1;j<=1;j++){
    let x=signal*3.317+j*.463,y=5.118
    b.box(x-.003,y+.18,.466,.397,.073,.401,0x171726)
    for(let i=0;i<12;i++){
     let p=m=>[x+.164*cos(m*PI/6),y+.164*sin(m*PI/6),.398]
     b.face(j===1?red:iron,j===1?9:0,[[x,y,.398],p(i),p(i+1),[x,y,.398]])
    }
    if(j===1)layer(-1,()=>aura(x,y,.56,1.629,red,.936))
    layer(1,()=>{
     const color=[0x103946,0x3e2d29,0xff1e21][j+1]
     for(let i=0;i<12;i++){
      let p=(m,r,z)=>[x+r*cos(m*PI/6),y+r*sin(m*PI/6),z]
      b.face(iron,0,[p(i,.199,.395),p(i+1,.199,.395),p(i+1,.167,.462),p(i,.167,.462)])
      b.face(color,9,[[x,y,.466],p(i,.166,.466),p(i+1,.166,.466),[x,y,.466]])
     }
     b.panel(x-.027,y+.072,.478,.148,.033,j===1?0xffcb96:0x74727a,9)
     if(j===1)aura(x,y,.589,1.224,0xff2413,.851)
     b.box(x,4.907,-.029,.292,.387,.084,0x39394b)
    })
   }
   layer(-1,()=>{
    b.box(-signal*.612,4.961,0,1.013,.637,.17,0x224383)
    b.panel(-signal*.612,5.173,.105,.658,.094,ivory,9)
    b.panel(-signal*.43,5.034,.105,.087,.399,ivory,9)
   })
   layer(1,()=>{
    let x=-signal*1.154
    b.box(x,4.743,0,2.062,.817,.143,0x667281)
    for(let h of [4.851,5.401])b.box(x,h,-.096,1.914,.062,.078,iron)
    b.panel(x,4.777,.084,1.981,.748,0x255c9f,9)
    type(b,x-.212*signal,4.866,.099,1.292,.541,'シブヤ',false,ivory,.86)
    let a=x+.608*signal
    b.panel(a,4.919,.107,.066,.446,ivory,9)
    for(let d of [-1,1]){
     b.face(ivory,9,[[a,5.411,.107],[a+.192*d,5.194,.107],[a+.124*d,5.194,.107],[a,5.312,.107]])
     b.box(2.419*signal,5.137+.275*d,.136,.071,.505,.127,iron)
    }
    b.face(iron,0,[[0,5.841,0],[signal*2.61,5.202,0],[signal*2.61,5.143,0],[0,5.769,0]])
   })
  }
 }
 for(let s of [-1,1]){
  lamp(s*11.251,-10.995,-s*.111,-s)
  lamp(s*11.231,11.52,s*.149+PI,s)
  lamp(s*6.34,-21.97,-s*.715,0)
  for(let j=0;j<4;j++){
   lamp(s*11.24,19.613+j*12.59,-s*PI/2,0)
   for(let v of [-1,1])lamp(s*(21.73+j*13.3),11.13*v,v>0?PI:0,0)
   lamp(s*(14.76+j*6.35),-19.26-j*12.61,-s*1.152,0)
  }
  // Guardrails and drooping cables.
  for(let v of [-1,1]){
   b.frame(s*11.05,v*17.643,-s*PI/2)
   for(let i=0;i<=6;i++)b.box(i*1.315*v*s,0,0,.089,.936,.089,0x757387)
   for(let y of [.337,.794])b.box(3.945*v*s,y,0,7.908,.069,.071,0x9693a1)
  }
  b.frame(s*10.761,-11.433,-s*PI/2)
  for(let k=0;k<3;k++)for(let i=0;i<14;i++){
   const p=(j,d)=>[s*j*22.93/14,6.24+k*.17-.797*sin(PI*j/14)+d,.06*k]
   b.face(ink,0,[p(i,0),p(i+1,0),p(i+1,.027),p(i,.027)])
  }
 }
 b.frame(0,0)
 layer(-1,()=>{
  for(let j=0;j<354;j++)aura(r(-18,18),r(0,6),r(-16,19),-r(.012,.058),pick([0xffad68,0xdeaaff,ice]),r(.38,.98))
 })
 for(let j=0;j<46;j++){
  let a=r(0,tau),d=r(9.73,20.763)
  aura(sin(a)*d,0,cos(a)*d,20+r(1.024,4.253),red,1,flame)
 }
 let ruins=group(city),live=group(city)
 const facadeMaterial=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:facade,side:T.DoubleSide})
 b.pair(ruins,live,facadeMaterial,'Cinema, drum, department stores, roofs and lightboxes')
 let haze=new T.ShaderMaterial({uniforms,vertexShader:hazeV,fragmentShader:hazeF,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 glow.pair(ruins,live,haze,'Street illumination')
 let fire=add(city,flame.geometry(),haze)
 fire.frustumCulled=false
 let moving=group(city)
 const walk=stream(moving,uniforms,true)
 stream(moving,uniforms,false)
 // Broken curb stones, collapsed wall slabs and abandoned rails around the arena.
 let stones=new Batch()
 for(let i=0;i<184;i++){
  let a=r(0,tau),d=r(i%13===0?11.2:9.33,17.1),s=.07+Math.pow(r(),3.7)*1.201
  stones.frame(sin(a)*d,cos(a)*d,r(0,tau))
  stones.tube(0,-.041,0,s,s*r(.081,.795),s*r(.32,1.28),pick(colors),0,5,r(.6,1.67))
  stones.box(.21*s,-.024,.122*s,.49*s,.207*s,1.98*s,iron)
  if(i%13===0){
   let h=r(.48,1.363),m=r(.24,1.062)
   stones.face(iron,0,[[-2,0,0],[2,0,0],[2+m,.56*h,0],[-1.7,h,0]])
   stones.face(ink,0,[[-2,0,0],[-1.7,h,0],[-1.7,h,-.49],[-2,0,-.49]])
   stones.face(iron,0,[[2,0,0],[2+m,.56*h,0],[2+m,.56*h,-.49],[2,0,-.49]])
   stones.face(iron,0,[[-2,0,-.49],[2,0,-.49],[2+m,.56*h,-.49],[-1.7,h,-.49]])
   stones.face(0x74788a,0,[[-1.7,h,0],[2+m,.56*h,0],[2+m,.56*h,-.49],[-1.7,h,-.49]])
  }
 }
 const icefront=add(ruins,stones.geometry(),facadeMaterial)
 return {moving,fire,ruins,live,walk,icefront}
}

// One low-resolution mirror pass, before the composer. No capture, imported images
// or texture atlases: the reflections consist of the very same generated meshes.
export function crossing(scene,gl,cam){
 const U=value=>({value}),shadows=Array.from({length:8},()=>new T.Vector4(0,0,0,0))
 const tread=Array.from({length:8},()=>new T.Vector4())
 const imprints=Array.from({length:capacity},()=>new T.Vector4())
 const kicks=Array.from({length:capacity},()=>new T.Vector2())
 const uniforms={imprints:U(imprints),kicks:U(kicks),footprints:U(0),tread:U(tread),time:U(0),ash:U(0),dusk:U(0),frost:U(0),heat:U(0),blackout:U(0),walking:U(0),shadows:U(shadows)}
 let root=group(scene,0,ground,0);root.scale.setScalar(1000)
 let city=group(root),{moving,fire,ruins,live,walk,icefront}=district(city,uniforms)
 let target=new T.WebGLRenderTarget(896,504,{depthBuffer:true})
 let mirror=new T.Scene(),sky=new T.Color()
 mirror.background=sky
 const duplicate=root.clone(true),reflected=duplicate.children[0]
 mirror.add(duplicate)
 let eye=new T.PerspectiveCamera(),dir=vec()
 const carpet=new T.PlaneGeometry(381,381)
 carpet.rotateX(-PI*.5)
 let road=add(root,carpet,new T.ShaderMaterial({
  uniforms:{...uniforms,reflection:U(target.texture),coal:sun.magnet,
    glowA:sun.wellA,glowB:sun.wellB,glowC:sun.wellC},
  vertexShader:`varying vec3 wp;varying vec4 screen;void main(){wp=position;screen=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=screen;}`,
  fragmentShader:asphalt
 }))
 road.name='Scramble • wet asphalt'
 const background={night:0x222144,dusk:0xfe8f72,ruin:0x350723,snow:0xa9b0d6,fire:0x773021}
 function show(o,visible){
  o.visible=reflected.children[city.children.indexOf(o)].visible=visible
 }
 function update(t,mode='night',actors=[],blackout=0,crowds=true,performers=[]){
  uniforms.time.value=t;uniforms.ash.value=+(mode==='ruin');uniforms.dusk.value=+(mode==='dusk')
  uniforms.frost.value=+(mode==='snow');uniforms.heat.value=+(mode==='fire')
  uniforms.blackout.value=blackout
  const intact=mode==='night'||mode==='dusk'
  // The crowd does not return for either of the post-pursuit night cuts.
  const open=intact&&crowds&&t<33
  uniforms.walking.value=+open
  show(live,intact);show(ruins,!intact);show(fire,mode==='fire');show(moving,open)
  icefront.visible=reflected.children[city.children.indexOf(ruins)].children[ruins.children.indexOf(icefront)].visible=mode==='snow'&&!(t>=66&&t<72)
  if(open)walk(t)
  for(let i=0;i<8;i++){
   let [x,z,r,k=0,dx=0,dz=1,h=0,roll=0]=actors[i]||[0,0,0]
   tread[i].set(dx,dz,h*.001,roll)
   shadows[i].set(x*.001,z*.001,r*.001,k)
  }
  let liveFoot=0
  if((mode==='fire'||mode==='ruin')&&((t>=39&&t<45)||(t>=46.375&&t<48)||(t>=90&&t<95))){
    for(const [at,x,z,s,v,r] of rainstep){
      const elapsed=t-at
      if(elapsed<0||elapsed>.66)continue
      if(liveFoot>=capacity)throw Error('Road impulse capacity')
      imprints[liveFoot].set(.001*x,.001*z,elapsed,s)
      kicks[liveFoot].set(.001*v,.001*r)
      liveFoot++
    }
  }
  uniforms.footprints.value=liveFoot
  if(!gl||!cam||!root.visible)return
  sky.setHex(background[mode]||background.night,T.LinearSRGBColorSpace)
  cam.updateWorldMatrix(true,false)
  cam.getWorldPosition(eye.position)
  eye.position.y=2*ground-eye.position.y
  cam.getWorldDirection(dir);dir.y=-dir.y
  eye.up.setFromMatrixColumn(cam.matrixWorld,1).normalize();eye.up.y=-eye.up.y
  eye.lookAt(dir.add(eye.position));eye.projectionMatrix.copy(cam.projectionMatrix)
  eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
  const prev=gl.getRenderTarget()
  // Reflect the deformed rigs along with the set, in world mm. They
  // retain their actual parents; the temporary roots never own them.
  const slots=mirror.children.length
  try{
   for(const a of performers)if(a.visible)mirror.children.push(a)
   gl.setRenderTarget(target);gl.render(mirror,eye)
  }finally{mirror.children.length=slots;gl.setRenderTarget(prev)}
 }
 return {root,update,mirrorMap:target.texture,dispose(){target.dispose()}}
}
