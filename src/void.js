import {T,group,add,random,ease,tau,cos,sin} from './math.js'
import {skyVertex,night} from './world/infinity.js'

// The disc is seen three times: a blue arch over the umbra, a thin, reversed
// image below, and the near edge passing IN FRONT of the dark centre. All
// coordinates below are in photon radii. No history, texture or second pass.
const space=night+`
 uniform vec2 axis;
 const vec3 ink=vec3(.011,.013,.019);
 const vec3 indigo=vec3(.26,.23,.87);

 // Streaks follow each orbit. Don't let the threads turn into a screen
 // door as the lens recedes: converge to the mean below the pixel scale.
 float silk(float d,vec2 along){
   vec2 flow=along+vec2(-.72,.43)*clock;
   float tooth=noise(flow*2.6+vec2(1.5*d,d));
   float r=d+.043*(tooth-.5);
   float broad=noise(vec2(13.*r,1.4*flow.x+flow.y));
   float fine=noise(vec2(62.*r,2.1*flow.y-flow.x));
   fine=mix(fine,.5,smoothstep(.007,.028,fwidth(r)));
   return .12+.56*broad*broad+.37*fine+.23*tooth;
 }

 vec3 beyond(vec2 u,vec2 q,float r){
   // Gravity compresses the distant sheet more strongly; the nearer veil
   // slides faster during the dolly. Neither sheet is tied to the lens.
   vec3 bend=vec3(u*(.593/max(r*r,.75)),0.)*mat3(viewMatrix);
   vec2 nearUV=layer(sight-.48*bend,8600.);
   vec2 farUV=layer(sight-bend,46000.);
   vec3 stars=firmament(nearUV,farUV);
   stars*=1.-.67*H((p.x+.056)/.164)*H((p.y-.079)/.228);
   float rolling=clock*.09;
   float body=wash(farUV*vec2(3.2,5.)+rolling);
   float web=wash(nearUV*vec2(4.,6.3)-vec2(.6,rolling));
   float cloud=body*.52+web*.48;
   // A cool, broken counter-curve on the long, empty side of the shot.
   vec2 w=(p+vec2(-.32,-.32))+.059*(nearUV-.5);
   float tide=length(w*vec2(.64,1.16))-.692+.03*(cloud-.51);
   float band=noise(vec2(43.*tide,3.*p.x+clock*.42));
   float bank=H(tide/.13)*(.26+.74*web)*smoothstep(.11,.52,-p.x);
   float shore=stroke(tide-.012,.0022)+.38*stroke(tide+.023+.018*web,.0016);
   vec3 mist=mix(indigo,blue,body)*(.21*bank+.24*cloud*H(q.y*.59));
   mist+=ice*bank*(.17*shore+.161*band*band+.045*body);
   // Fainter near-side reflection under the figure on the wide hold.
   float veil=length((p-vec2(.21,.35))*vec2(.78,1.))-.741+.091*(web-.5);
   float catchBlue=H(veil/.153)*H(p.x/.51)*smoothstep(.11,.36,-p.y);
   mist+=mix(indigo,blue,body)*(.052+.098*web)*catchBlue;
   return vec3(.021,.023,.037)+vec3(.022,.039,.096)*cloud*cloud+mist+stars;
 }

 void main(){
   vec2 u=p-lens.xy;
   vec2 q=mat2(axis.x,-axis.y,axis.y,axis.x)*u/lens.z;
   float r=max(.001,length(q)), x=q.x, y=q.y;
   vec2 dir=q/r;
   float corona=noise(4.1*dir-clock*.68);
   float glow=noise(7.6*dir+clock*.43);
   float east=smoothstep(-1.,.77,dir.x);
   float above=smoothstep(-.12,.41,dir.y);
   vec3 farLight=mix(vec3(.34,.28,.98),blue,east);
   vec3 sky=beyond(u,q,r);

   // Project the far lip onto a slightly offset, asymmetric caustic. The
   // thin inverted crescent drops away in the shadow of the near lip.
   float curl=length(vec2(.89*x+.048*y,.821*y))-.105*y+.029*x;
   float arch=curl-1.094+.028*(glow-.5)+.037*(corona-.5);
   float ridge=silk(arch,dir);
   float tear=smoothstep(.05,.84,.81*corona+.51*glow-.18);
   float exposure=(.39+.42*east+.27*corona)*(.23+.77*above);
   float pen=stroke(arch,.012)+.64*stroke(arch+.066,.006)
            +.46*stroke(arch-.124+.03*corona,.006);
   float swept=H(arch/.147)*ridge*ridge;
   float fly=arch-.24-.096*dir.x+.057*glow;
   float brush=(.09*H(fly/.06)+.28*stroke(fly,.007)+.19*stroke(fly+.049,.003));
   sky+=ice*brush*above*(.15+.85*tear);
   sky+=exposure*(farLight*(.38*H(arch/.31)+.64*swept)
      +ice*(.33*swept+.22*H(arch/.037))+pearl*pen*(.13+.62*tear));
   float companion=r-1.134-.021*dir.x+.019*corona;
   float flank=H((dir.x+.48)/.45)*(1.-above)+.14;
   sky+=flank*(blue*.51*H(companion/.081)+ice*.76*stroke(companion,.009));

   // Broken nacre rim. Shadow cast by the disc interrupts the contour at
   // lower left, rather than a uniform white vector circle.
   float flare=H(length(dir-vec2(.98,.21))/.37);
   float edge=r-1.+.007*(corona-.5);
   float strength=.31+.47*corona+.22*dir.y+.63*flare;
   float aa=max(.001,.61*fwidth(edge));
   sky+=mix(farLight,ice,east*.69)*strength*(.53*H(edge/.113)+.24*H(edge/.31));
   vec3 col=mix(ink,sky,smoothstep(-aa,aa,edge));
   col+=strength*(ice*.56*H(edge/.036)+pearl*(1.67*stroke(edge,.012)
        +.44*stroke(edge-.045,.004)));
   col+=ice*.229*H((edge+.027)/.087)*(.33+flare);

   // Shallow near ellipse. Cut channels of ink between bands of light.
   float bend=.091*H(.89*x)+.016*sin(.86*x-clock*.81);
   float z=y+bend;
   float pitch=.119+.021*cos(clock*1.04);
   vec2 disc=vec2(x,z/pitch);
   float d=max(.001,length(disc));
   float split=1.-smoothstep(-.16,.26,z);
   float light=(.19+.81*split)*(.37+.67*smoothstep(-1.,1.81,x));
   float drift=silk(.58*d,disc/d+.24*x);
   float wing=smoothstep(1.03,1.68,d)*H((d-2.37)/1.91);
   float braid=stroke(d-1.48,.052)+.62*stroke(d-1.82,.024)
              +.49*stroke(d-2.63,.042)+.4*stroke(d-3.61,.024);
   vec3 tint=mix(indigo,ice,.55+.39*cos(2.1*d-.84*clock));
   col*=1.-.59*H((d-2.06)/.126)*split;
   col+=light*(wing*(tint*drift*.91+blue*.4)+pearl*braid*(.29+.71*drift));
   // Shredded luminous clumps and the dark streamline immediately below.
   // Fuse them below one pixel; otherwise distant knots twinkle on pans.
   float ann=1.-smoothstep(.031,.378,fwidth(d));
   vec2 polar=disc/d;
   float lane=11.*d+.71*noise(polar*2.3+d);
   float spinC=clock*(1.78/(.71+d));
   mat2 knotC=mat2(cos(spinC),sin(spinC),-sin(spinC),cos(spinC));
   vec2 driftC=knotC*polar;
   float shellC=noise(6.*driftC+vec2(.77*lane,.41*lane));
   float knot=noise(16.*driftC+1.33*lane+shellC);
   float soot=wing*split*ann*(.48*shellC+.52*knot);
   col*=1.-.51*soot;
   col+=mix(vec3(.263,.26,.86),vec3(.73,.938,.996),shellC)*light*2.16*soot*smoothstep(.38,.856,knot);
   float dustR=H((arch-.058)/.157)*tear*smoothstep(.11,.414,dir.y);
   col+=dustR*vec3(.336,.141,.541)*smoothstep(.13,.683,noise(dir*10.+4.*arch+clock*.173));
   float beam=z+.117+.045*H(x*.953);
   float silkLight=H((x-.75)/2.79)*(.24+.65*drift);
   col+=silkLight*(ice*.32*H(beam/.097)+pearl*.76*stroke(beam,.013));

   // Catch-light on the approaching edge, surrounded by falling blue.
   vec2 glint=q-vec2(1.06,-.127);
   col+=ice*H(length(glint*vec2(.4,1.))/.19)*.35;
   col+=pearl*H(length(glint*vec2(.23,1.))/.033)*.75;
   gl_FragColor=vec4(col,1.);
 }`

// A single instanced stream. The long tails converge in arcs; dust-sized
// heads orbit in the same potential. Their depth test excludes the cast.
function trails(root,uniforms){
 const R=random(80116),seeds=[]
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2,8,1))
 for(let i=0;i<1096;i++){
  const a=i<344?R(-.28,.28)+(i%3?2.84:-.39):R(0,tau)
  seeds.push(a,R(),R(),i<548?1:0)
 }
 g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
 g.instanceCount=seeds.length/4
 const mesh=add(root,g,new T.ShaderMaterial({
   uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
    uniform vec4 lens;
    uniform vec2 axis;
    uniform float clock;
    attribute vec4 seed;
    varying vec2 local;
    varying vec3 tint;
    void main(){
      float k=seed.z;
      float travel=fract(seed.y-clock*(.087+.123*k));
      float life=smoothstep(.008,.27,travel)*(1.-smoothstep(.83,1.,travel));
      float r=1.03+travel*(2.17+6.19*travel);
      float width=(.015+.011*k*k);
      float tail=mix(width,(.051+.94*k*k)*(.21+travel),seed.w);
      float h=r+tail*position.x;
      float a=seed.x+2.16/(h+.46)+clock*.081;
      vec2 ray=mat2(axis.x,axis.y,-axis.y,axis.x)*vec2(cos(a),sin(a));
      vec2 at=lens.xy+lens.z*(ray*h+vec2(-ray.y,ray.x)*position.y*width);
      local=position.xy;
      float strength=life*(.16+.84*k*k)*(.26-.101*seed.w);
      tint=mix(vec3(.23,.37,.98),vec3(.59,.91,1.),k)*strength;
      gl_Position=vec4(at*vec2(2./lens.w,2.),.99998,1.);
    }`,fragmentShader:`
    varying vec2 local;
    varying vec3 tint;
    void main(){
      float aa=max(.303,.6*fwidth(local.y));
      float edge=exp2(-local.y*local.y/(aa*aa))*.303/aa;
      gl_FragColor=vec4(tint,edge*max(0.,1.-dot(local,local)));
    }`
 }))
 mesh.frustumCulled=false
 mesh.renderOrder=-900
}

export function domain(scene){
 const root=group(scene),uniforms={
   lens:{value:new T.Vector4()},axis:{value:new T.Vector2()},clock:{value:0}
 }
 root.visible=false
 const bg=add(root,new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,depthWrite:false,depthTest:false,vertexShader:skyVertex,fragmentShader:space
 }))
 bg.frustumCulled=false
 bg.renderOrder=-990
 trails(root,uniforms)
 return {root,update(t,cam,r,cupped){
   root.visible=true
   const e=ease(0,.949,r),a=.221+.184*e
   // Keep daylight between the inner caustic and the hair during the push.
   const collect=ease(.23,.984,r)
   const screen=cupped.clone().project(cam)
   const centreX=.413-.061*e,centreY=.067+.071*e
   // Leading edge clears the fingers as it arcs in behind him, then
   // slows as the apparent orbit settles just above his unsealing hand.
   const r0=.211-.078*e
   const targetX=screen.x*.5*cam.aspect+.071
   const targetY=screen.y*.5+r0+.046
   // Keep a narrow ribbon of night between the curved fingers and
   // the inner caustic. Smooth positive part prevents a camera jerk.
   const cx=centreX+collect*(targetX-centreX),cy=centreY+collect*(targetY-centreY)
   const dx=cx-screen.x*.5*cam.aspect,dy=cy-screen.y*.5
   const offset=Math.hypot(dx,dy)
   const over=r0+.052-offset
   const margin=.5*(over+Math.sqrt(over*over+.000177))/Math.max(.01,offset)
   uniforms.lens.value.set(cx+margin*dx,cy+margin*dy,r0,cam.aspect)
   uniforms.axis.value.set(cos(a),sin(a))
   uniforms.clock.value=t-52.165
 }}
}
