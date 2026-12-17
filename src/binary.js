// Two opposed gravitational wells and the caustic of their collision.
// All colour is evaluated at object-space positions. The accretion
// surfaces are inclined in 3-D; hands can eclipse or split them.
import {T,vec,add,group,sin,cos,random} from './math.js'
import {ionWake,orientation} from './ion.js'
const shapes=`
 uniform vec3 tone,whites;
 uniform float age,phase,mode,drive;
 varying vec3 w,N,V;
 float hot(float d,float r){return exp(-d*d/(r*r));}
 float seed(vec3 p){
    p=fract(p*.1031);
    p+=dot(p,p.zxy+31.32);
    return fract((p.x+p.y)*p.z);
 }
 float rough(vec3 p){
   vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   vec3 t=vec3(1,0,1);
   return mix(mix(mix(seed(i),seed(i+t.xyy),f.x),mix(seed(i+t.yxy),seed(i+t.xxy),f.x),f.y),
              mix(mix(seed(i+t.yyx),seed(i+t.xyx),f.x),mix(seed(i+t.yxx),seed(i+1.),f.x),f.y),f.z);
 }
 mat2 twist(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float layer(vec3 p){
   mat3 R=mat3(.89,.21,-.39,-.441,.696,-.56,.149,.693,.709);
   p+=.15*rough(p*1.7+age*.52);
   float cloud=.52*rough(p);
   p=R*p*2.33+2.37;cloud+=.246*rough(p);
   p=R*p*2.35+4.1;cloud+=.148*rough(p);
   p=R*p*2.11-2.31;return cloud+.086*rough(p);
 }
`
const common=`
   w=position;
   vec4 v=modelViewMatrix*vec4(local,1.);
   N=normalMatrix*normal;V=-v.xyz;
   gl_Position=projectionMatrix*v;
`
const starVertex=shapes+`
 void main(){
   vec3 local=position;
   float flare=rough(position*4.1+vec3(age,0.,age*.7)+phase)-.52;
   local*=1.+.042*flare+.028*(rough(position*10.31-age)-.5);
   `+common+`
 }`
const starFragment=shapes+`
 void main(){
   vec3 p=normalize(w);
   float mu=clamp(dot(normalize(N),normalize(V)),.0,1.);
   float r=sqrt(max(0.,1.-mu*mu));
   p.xz=twist(phase+age*.67+3.2*mu)*p.xz;
   p.xy=twist(.54*age+.41*sin(age*7.)+.73*mode)*p.xy;
   float cloud=layer(p*2.6-vec3(.25*age,.81*age,0.));
   float ray=layer(p*(6.8+cloud*1.24)+vec3(age,0.,age));
   float knot=hot(cloud+.32*ray-.691,.032);
   float matte=smoothstep(.266,.741,ray);
   float contour=hot(r-.956+.08*(cloud-.5),.031+.02*matte);
   float bloom=hot(r-.85+.26*(cloud-.5),.161);
   float glint=hot(mu,.13);
   float lamp=(.092+.68*matte)*bloom;
   vec3 col=tone*(.056+lamp+.84*contour+.112*cloud)+whites*(.76*glint+.41*contour);
   float luminous=step(.1,mode);
   float dark=mix(.23,.81,luminous);
   float hoard=smoothstep(.12,.79,cloud+.34*(1.-mu));
   col+=tone*dark*hoard*(.147+1.31*ray+.72*knot);
   col+=whites*dark*(.561*knot*matte+1.24*hot(r,.31+.29*cloud)*luminous);
   // Negative mass has an inner silhouette. Luminous mass burns through it.
   float pupil=1.-smoothstep(.489,.674,r+.194*(ray-.47));
   col=mix(col,vec3(.018,.005,.043)+.113*tone*knot,pupil*(1.-luminous)*.951);
   col+=tone*(.38+.64*matte)*hot(r-.61+.14*(ray-.43),.031)*(1.-luminous);
   float point=hot(length(p.xy-vec2(.23,.11)),.024)*step(0.,p.z);
   col+=point*1.93+max(0.,drive-.82)*.869*whites;
   if(mode>1.5){
     float fuse=hot(r-.39+.14*ray-.094*knot,.036);
     col*=vec3(.861,.793,.932)*(.79+.35*ray);
     col*=1.-.584*hot(cloud-.481,.126)*(1.-.81*bloom);
     col+=.536*tone*fuse+.577*whites*hot(2.*cloud+ray-1.47,.049);
     col+=whites*(.67*hot(r,.158)+.198*hot(r-.433+.019*knot,.009));
     col*=.823+.193*matte;
   }
   gl_FragColor=vec4(col,1.);
 }`
const discV=shapes+`
 void main(){
   vec3 local=position;
   float r=length(local.xy);
   vec2 n=local.xy/r;
   local.z=.073*sin(n.x*7.12+.83*n.y-r*4.79+age*1.83)*smoothstep(1.,2.68,r);
   local.xy*=1.+.061*sin(r*2.4+3.1*n.y+age*4.78);
   `+common+`
 }`
const discF=shapes+`
 void main(){
   float r=length(w.xy),lrt=log(r);
   vec2 n=normalize(w.xy);
   float velocity=mix(-2.2,2.7,step(0.,mode));
   n=twist((age+phase)*velocity+7.61*lrt*sign(velocity))*n;
   float cloud=layer(vec3(n*2.69,r*1.77+age*.36));
   float clump=rough(vec3(n*6.9,r*4.1-age*.516));
   float life=rough(vec3(n*1.66,r+phase));
   float rn=r+.136*cloud+.026*clump;
   float fine=hot(rn-1.211,.023)+.34*hot(rn-1.34,.018);
   float phaseR=rn*42.+cloud*6.91;
   float sweep=smoothstep(.66,.934,cos(phaseR))*(.46+.91*cloud);
   float flow=smoothstep(.413,.654,cloud+.19*clump);
   float edge=(1.-smoothstep(1.32,2.73,r-.5*clump))*.736;
   float alpha=edge*(.172+sweep*.743)*flow*smoothstep(.068,.67,life+.21*clump);
   alpha+=fine*(.3+.78*flow);
   vec3 c=tone*(.932+.352*sweep)+whites*(.132*flow+.64*fine);
   gl_FragColor=vec4(c,min(.968,alpha*smoothstep(.842,.989,r)));
 }`
const mk=(s)=>({value:s})
function well(root,mode,rnd,light,white){
 const body=group(root),orbit=group(body)
 const clock=mk(0),ch=mk(.1)
 const uniforms={tone:mk(vec(...light)),whites:mk(vec(...white)),age:clock,mode:mk(mode),phase:mk(rnd(0,1)),drive:ch}
 const skin=new T.ShaderMaterial({uniforms,vertexShader:starVertex,fragmentShader:starFragment})
 const core=add(body,new T.SphereGeometry(1,87,53),skin)
 const flow=new T.ShaderMaterial({uniforms,vertexShader:discV,fragmentShader:discF,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,forceSinglePass:true})
 const arc=add(orbit,new T.RingGeometry(.876,3.02,192,17),flow)
 arc.renderOrder=5
 const lightM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`varying vec2 f;void main(){
       f=uv-.5;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 f;uniform vec3 tone;uniform float drive;
    void main(){
      float r=length(f);
      float glow=exp(-r*r*24.)*.187+.438*exp(-r*r*136.);
      float burn=.263*exp(-f.y*f.y*4401.-f.x*f.x*14.);
      gl_FragColor=vec4(tone,(glow+burn)*(.39+.61*drive));
    }`})
 const gleam=add(body,new T.PlaneGeometry(9.84,9.84),lightM)
 gleam.renderOrder=7
 const wakes=ionWake(orbit,rnd,mode,light)
 return (cam,t,pos,radius,gain)=>{
   body.visible=radius>.1
   if(!body.visible)return
   body.position.copy(pos)
   body.scale.setScalar(radius)
   const age=t-48,phase=mode<0?-1:1
   clock.value=age;ch.value=gain
   orbit.quaternion.copy(orientation(age,mode))
   core.rotation.set(.349+.46*age,-phase*age*.591,age*.436)
   gleam.quaternion.copy(cam.quaternion);gleam.rotateZ(.05*phase)
   wakes(age)
 }
}
export function binary(scene){
 const root=group(scene),R=random(3781)
 const hot=well(root,1,R,[1.21,.013,.048],[1.32,.761,.491])
 const cold=well(root,-1,R,[.016,.473,1.23],[.541,1.021,1.326])
 const mass=well(root,2,R,[.591,.069,1.22],[1.086,.815,1.222])
 return {root,run(cam,t,{points:[a,b,p],radii:[r,l,y],intensity:k}){
    root.visible=true
    hot(cam,t,a,r,k);cold(cam,t,b,l,k);mass(cam,t,p,y,1.12*k)
 }}
}
