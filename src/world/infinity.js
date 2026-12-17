import {T,add,vec,ease,pulse} from '../math.js'

export const active=(t,{place,street,weather})=>weather.voidness>0

// Both exposures use the same pair of star planes. p is in frame heights;
// sight is an unnormalised world ray with unit camera-space depth.
export const skyVertex=`
 uniform vec4 lens;
 varying vec2 p;
 varying vec3 sight;
 void main(){
   p=.5*position.xy*vec2(lens.w,1.);
   sight=vec3(2.*p/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
   gl_Position=vec4(position.xy,.99999,1.);
 }`

export const night=`
 uniform vec4 lens;
 uniform float clock;
 varying vec2 p;
 varying vec3 sight;
 const vec3 blue=vec3(.113,.405,.955);
 const vec3 ice=vec3(.274,.787,1.);
 const vec3 pearl=vec3(.819,.956,1.);
 float H(float x){return exp2(-x*x);}
 float stroke(float d,float w){
   float a=max(.66*fwidth(d),w);
   return H(d/a)*w/a;
 }
 float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
   q+=dot(q,q.yzx+19.19);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
              mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 }
 float wash(vec2 p){
   mat2 m=mat2(2.32,1.61,-1.61,2.32);
   return .57*noise(p)+.29*noise(m*p)+.14*noise(m*m*p);
 }
 // Intersect the actual dolly/roll with a layer z millimetres behind the cast.
 vec2 layer(vec3 ray,float z){
   vec2 hit=cameraPosition.xy+ray.xy*((z+cameraPosition.z)/max(.17,-ray.z));
   return (hit-vec2(0.,690.))/(z*.56);
 }
 float dust(vec2 uv,float density,float width){
   vec2 id=floor(uv);
   float h=hash(id);
   vec2 off=vec2(hash(id+2.7),hash(id-45.3));
   vec2 f=fract(uv)-.5-.63*(off-.5);
   float radius=width*(.59+off.y*off.y);
   float aa=length(fwidth(uv))*.48;
   float w2=radius*radius+aa*aa;
   float light=exp2(-dot(f,f)/w2)*radius*radius/w2;
   light+=.082*H(length(f)/(.043+radius));
   return light*smoothstep(1.-density,1.,h)*(.72+.28*cos(20.*off.x+clock*1.7));
 }
 vec3 firmament(vec2 nearUV,vec2 farUV){
   float fixedStars=dust(32.*farUV,.26,.026);
   float ember=dust(10.*nearUV,.27,.021);
   return vec3(.55,.79,1.)*fixedStars+vec3(.64,.91,1.)*ember*.69;
 }`

// Two broken sweeps instead of a horizon. Place the light on opposite sides
// of the frame, leaving a pool of ink for the spokes / hand sign.
const prologue=night+`
 uniform float reveal,kick;
 void main(){
   vec2 farUV=layer(sight,46000.);
   vec2 nearUV=layer(sight,8600.);
   vec2 q=p-lens.xy;
   float d=length(q);
   float wing=smoothstep(.13,.65,abs(q.x));
   float room=smoothstep(.63*lens.z,1.25*lens.z+.087,d);
   float current=.025*clock+.075*kick;
   float smoke=wash(farUV*vec2(2.7,4.2)+vec2(-current,.3));
   float folds=wash(nearUV*vec2(4.,8.)+vec2(current,1.4));
   // Curved blue spill holds the dark edges of the crest, not another ring.
   float penumbra=H(length((q+vec2(-.043,.067))*vec2(.93,1.11))/(.16+.87*lens.z));
   float hold=H((d-.9*lens.z)/(.091+.4*lens.z));
   vec3 col=vec3(.019,.021,.029)+vec3(.042,.063,.108)*penumbra;
   col+=vec3(.043,.068,.107)*hold*(.58+.64*smoke);
   col+=vec3(.053,.084,.19)*reveal*H(length(q*vec2(1.,.53))/.41);

   vec2 a=mix(q,nearUV,.21);
   float left=length((a+vec2(-.081,.34))*vec2(.82,1.))-.767+.031*(folds-.5);
   float right=length((a+vec2(.31,-.41))*vec2(.79,1.))-.931+.02*(smoke-.5);
   float breakL=smoothstep(.025,.63,-a.x)*(.12+.98*smoothstep(.19,.77,folds));
   float breakR=smoothstep(.095,.59,a.x)*(.22+.78*smoke);
   float ink=H(left/.057)*breakL+H(right/.094)*breakR;
   float hair=(stroke(left,.0023)+.34*stroke(left+.021+.009*folds,.0012))*breakL
             +.72*stroke(right-.018,.0021)*breakR;
   float cloud=H(left/.25)*breakL+H(right/.25)*breakR;
   float density=(.59+.43*reveal+.23*kick)*(.61+.39*wing)*room;
   col+=density*(blue*(.24*cloud*smoke+.19*ink)+ice*.19*hair);
   // The shards uncover the lower edge of a second sheet. It recedes
   // with the dolly, rather than travelling with the glass or the actor.
   float fan=length((a+vec2(.016,-.34))*vec2(.77,1.))-.42-.11*reveal+.019*folds;
   float bank=H(fan/.092)*(.29+.71*folds);
   float thread=stroke(fan,.0041)+.46*stroke(fan+.032+.019*smoke,.0018);
   col+=reveal*reveal*wing*room*(blue*.48*bank+ice*.34*thread*smoke);
   col+=firmament(nearUV,farUV)*(.35+.47*reveal)*room;
  if(clock>=17.04&&clock<18.){
   vec3 orbitRay=normalize(sight);
   // Oblique disc a few metres behind the caster. Its colour streaks
   // shear at different radii. The apparent rate changes on the pullback.
   vec3 N=normalize(vec3(.19,.42,1.));
   vec3 T=normalize(vec3(1.,0.,-.19));
   vec3 B=cross(N,T);
   vec3 plane=vec3(-83.,758.,-1481.)-cameraPosition;
   vec3 hit=dot(plane,N)*orbitRay/min(-.01,dot(orbitRay,N))-plane;
   vec2 u=vec2(dot(hit,T),dot(hit,B))*.001;
   float r=length(u),a=atan(u.y,u.x),k=clock-17.04;
   float wobble=.032*sin(5.*a+1.33*k)+.021*cos(7.*a-1.1*k);
   float h=r-.877-wobble+.139*cos(2.*a+2.*r-1.3*k);
   float curl=a+1.773*r-.838*k;
   vec2 field=vec2(cos(curl),sin(curl));
   float slow=wash(4.9*field+3.*r);
   float fleck=wash(31.*field+9.*r);
   float furrow=wash(84.*field+r*11.);
   float glint=pow(max(0.,cos(h*79.+slow*9.)),8.);
   float bands=.57*H(h/.26)+.61*H((h-.037)/.044)+.72*H((h+.056)/.009);
   vec3 hue=mix(vec3(.067,.147,.739),vec3(.189,.724,1.),slow*.86+fleck*.13);
   col=col*.69+vec3(.021,.019,.064);
   col+=hue*(.14*H(r/.691)+bands*(.036+.56*slow*slow+.047*glint+.049*furrow));
   col+=vec3(.539,.617,1.)*H((h+.207-.153*slow)/.011)*smoothstep(.28,.72,fleck);
   col+=vec3(.509,.839,1.)*H((h+.032)/.046)*pow(max(.0,furrow),6.);
  }
   gl_FragColor=vec4(col,1.);
 }`

export function create(root,cam){
 const U={lens:{value:new T.Vector4()},clock:{value:0},reveal:{value:0},kick:{value:0}}
 const back=add(root,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:U,depthWrite:false,depthTest:false,vertexShader:skyVertex,fragmentShader:prologue
 }))
 back.name='Infinity · ink and reflected light'
 back.frustumCulled=false
 back.renderOrder=-995
 const anchor=vec()
 return function frame(t,{cam}){
  // At the reverse cut the lens in void.js samples these planes itself.
  back.visible=t<52.165
  if(!back.visible)return
  const crest=t<3
  U.clock.value=t
  U.reveal.value=crest?0:t<18?ease(17.04,17.46,t):.18
  U.kick.value=crest?pulse(t,1.51,.21)+.82*pulse(t,2.34,.18):0
  if(crest){
   anchor.set(0,770,-380).applyMatrix4(cam.matrixWorldInverse)
   const radius=290*cam.projectionMatrix.elements[5]/Math.max(1,-anchor.z)
   anchor.applyMatrix4(cam.projectionMatrix)
   U.lens.value.set(anchor.x*cam.aspect*.5,anchor.y*.5,radius,cam.aspect)
  }else U.lens.value.set(0,.074,.19,cam.aspect)
 }
}
