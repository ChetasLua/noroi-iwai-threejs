// Pressure-sensitive ink strokes in world space. Tip, heel, scratch fibers.
import {T,group,Quilt,vec,add,ell,wire,sin,cos,sat,mix,tau,PI,ease,random,max,abs} from './math.js'
import {credits} from './caption.js'
const pathM={
 mouth:[[[0,17],[1,66]],[[0,20],[29,18],[26,60]],[[0,63],[27,61]]],
 spirit:[[[10,0],[17,10]],[[0,25],[27,20],[20,30],[11,41],[-3,54]],[[14,41],[13,91]],[[16,41],[29,51]]],
 sibling:[[[42,7],[42,46]],[[41,9],[84,6],[81,44]],[[43,43],[82,41]],[[54,46],[50,66],[40,83],[24,94]],[[68,45],[67,77],[70,85],[85,85],[92,81],[95,68]]]
}
function pigment(h){return new T.Color(h).convertLinearToSRGB()}
function blackStroke(points,key,side,amount){
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>vec(x-45,46-y,0)),false,'centripetal')
 let q=new Quilt(),rng=random(key+391)
 for(let b=0;b<13;b++){
   let gap=b<1?0:rng(-5.76,5.76)
   let width=b===0?4.1:rng(.11,.69)
   q.patch(74,3,(t,w)=>{
    const p=path.getPoint(t),d=path.getTangent(t)
    const pressure=.734+.193*sin(t*6+key)+.26*sin(PI*t)+.126*cos(t*13.+key*.72)
    const r=pressure*width+width*(.051+.047*t)*rng(-1.,1.)
    const chisel=(1-ease(0,.136,t))*(.89-1.78*w+sin(PI*w)*.17)
    p.addScaledVector(d,(-1.58+key*.31)*chisel+ease(.79,1,t)*(1.46*w+gap*.57))
    let k=(gap+r*(w*2-1))*(1-.74*ease(.78,1,t))
    p.addScaledVector(vec(-d.y,d.x,0),k)
    return [p,[t,key,side,b===0?1:rng(.13,.639)]]
   })
 }
 return q.build()
}
const grain=`
 float paperHash(vec2 p){
   vec3 s=fract(p.xyx*vec3(.113,.198,.154));
   s+=dot(s,s.yzx+39.3);
   return fract((s.x+s.y)*s.z);
 }
 float paperNoise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(paperHash(i),paperHash(i+vec2(1.,0.)),f.x),
      mix(paperHash(i+vec2(0.,1.)),paperHash(i+1.),f.x),f.y);
 }
`
export function glyph(parent){
 const root=group(parent),credit=credits(root)
 let parameters={draw:{value:0},swap:{value:0},ink:{value:pigment('#14101a')},paper:{value:pigment('#efeada')},time:{value:0}}
 const brush=new T.ShaderMaterial({uniforms:parameters,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,
  vertexShader:`attribute vec4 tag;varying vec4 f;varying vec4 local;
    uniform float swap;
    void main(){f=tag;local=vec4(position.xy,uv);vec3 p=position;if(f.z==1.)p.y-=max(0.,swap-.1)*35.*f.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec4 f;varying vec4 local;uniform vec3 ink;uniform float draw,swap;
   ${grain}
   void main(){
    float c=draw*8.-f.y-f.x;
    if(f.z==2.)c=swap*6.-f.y-f.x-.69;
    if(f.z==1.)c=min(c,.919-swap*3.2-f.x*.6);
    vec2 q=local.xy;
    float r=local.w-.5,crest=abs(r)*2.;
    float bristle=paperNoise(vec2(local.z*8.,r*73.+f.y*17.+1.41*sin(local.z*8.)));
    float blot=paperNoise(q*.229);
    float tooth=paperNoise(q*3.06);
    float dry=smoothstep(.44,.93,crest*.673+.324*f.x);
    c+=.048*(bristle-.43)+.029*(tooth-.5)+.091*(.26-r*r);
    if(c<0.)discard;
    float missing=smoothstep(.58,.849,bristle+.137*(tooth-.51))*dry;
    float soak=1.-.079*(blot-.37)-.091*(tooth-.41);
    vec3 colour=ink*soak+vec3(.031,.014,.011)*blot;
    gl_FragColor=vec4(colour,f.w*(.957+.043*tooth)*(1.-.87*missing));
   }`})
 let idx=0
 for(let [key,strokes] of Object.entries(pathM)){
   let h=0
   for(let path of strokes){
    const a=add(root,blackStroke(path,key==='spirit'?h++:idx++,key==='spirit'?2:key==='mouth'?1:0),brush)
    a.renderOrder=30
   }
 }
 const p=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:parameters,
 vertexShader:'varying vec2 u; void main(){u=uv;gl_Position=vec4(position.xy,.9999,1.);}',
 fragmentShader:`uniform vec3 paper,ink;uniform float swap,time;varying vec2 u;
 ${grain}
 void main(){
   vec2 p=(u-.5)*vec2(1.77778,1.);
   float fibre=paperNoise(p*vec2(223.,691.));
   float tooth=paperHash(gl_FragCoord.xy)-.5;
   float seed=paperNoise(p*4.7);
   float tide=paperNoise(p*9.41+seed*1.51);
   float pulp=.44*paperNoise(p*18.+tide*1.673)+.29*paperNoise(p*47.)+.27*paperNoise(p*124.+seed*.69);
   float grit=.58*fibre+.42*paperNoise(vec2(p.x*.77+p.y*.42,p.y-.51*p.x)*vec2(676.,156.));
   float body=1.+.126*(pulp-.5)+.086*(tide-.5)+.094*(grit-.5)+.061*tooth;
   vec3 c=paper*body;
   float weft=abs(paperNoise(p*vec2(91.,679.)+tide*3.51)-.491);
   c*=1.-.13*smoothstep(.387,.488,weft);
   // A single dry, broken gesture beneath the lettering. Vary bristles
   // along the tangent, never tile little pictures on the card.
   vec2 q=p*vec2(1.,1.041)+vec2(.073,-.089);
   float a=atan(q.y,q.x),r=length(q)+.044*(pulp-.5)+.017*seed;
   float radius=.508+.057*sin(2.*a+.77)+.019*cos(3.*a)-.068*a/6.283;
   float spread=.067+.051*cos(1.931*a-.5)+.022*cos(a*5.);
   float distance=abs(r-radius);
   float loop=1.-smoothstep(.013,.024,distance-spread);
   float call=paperNoise(vec2(a*5.1,(r-radius)*229.+seed));
   float dry=loop*smoothstep(.26,.67,call+spread-distance)*smoothstep(-2.31,-1.18,a)*smoothstep(-3.27,-2.47,-a);
   c*=1.-.123*dry-.122*dot(p,p)*.67;
   c=mix(c,c*vec3(.93,.841,.58),.278*tide*grit);
   gl_FragColor=vec4(c,1.);
 }`})
 const paper=add(root,new T.PlaneGeometry(2,2),p)
 paper.renderOrder=-388;paper.frustumCulled=false
 let rng=random(145)
 const flecks=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:parameters,transparent:true,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 v;varying float root;void main(){v=uv*2.-1.;root=float(gl_InstanceID)*14.71;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 ink; varying vec2 v; varying float root;
 ${grain}
 void main(){
   vec2 p=v;
   p.x+=.16*p.y*p.y;
   float rr=length(p)+.129*(paperNoise(p*7.+root)-.5)+.023*cos(8.*p.y+root);
   float w=clamp(fwidth(rr),.033,.43);
   float a=1.-smoothstep(.48-w,.54+w,rr);
   float drop=length(p-vec2(.35*sin(root),.74));
   a=max(a,.76*(1.-smoothstep(.083,.17+w*.75,drop)));
   gl_FragColor=vec4(ink*(.947+.086*paperNoise(p*3.817)),a*(.691+.31*sin(root)));
 }`
 }),233)
 const stamp=group(root,61.1,-35.3,1.62)
 stamp.rotation.z=-.061
 const cut=new T.ShaderMaterial({
   vertexShader:`varying vec2 v;void main(){v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;
    ${grain}
    float carve(vec2 p,vec2 a,vec2 b,float w,float t){
      vec2 q=p-a,d=b-a;float f=clamp(dot(q,d)/dot(d,d),0.,1.);
      return length(q-f*d)-mix(w,t,f);
    }
    void main(){
      float tooth=paperNoise(v*36.);
      float wood=paperNoise(v*6.+.271*tooth);
      vec2 k=v+.024*(vec2(wood,tooth)-.5);
      // 心. The two narrow wedges are separate from the sweeping heel.
      float c=carve(k,vec2(-.47,.069),vec2(-.624,-.325),.059,.103);
      c=min(c,carve(k,vec2(-.211,.154),vec2(-.174,-.369),.083,.109));
      c=min(c,carve(k,vec2(-.174,-.368),vec2(.056,-.487),.108,.089));
      c=min(c,carve(k,vec2(.041,-.49),vec2(.347,-.452),.088,.113));
      c=min(c,carve(k,vec2(.347,-.452),vec2(.387,-.226),.113,.031));
      c=min(c,carve(k,vec2(-.097,.563),vec2(.163,.326),.044,.123));
      c=min(c,carve(k,vec2(.413,.142),vec2(.658,-.224),.047,.108));
      float r=max(abs(k.x),abs(k.y));
      float edge=1.-smoothstep(.891,.921,r+.068*(wood-.5)+.034*tooth);
      float print=edge*smoothstep(-.036,.028,c);
      print*=1.-.961*smoothstep(.724,.751,r)*smoothstep(-.81,-.778,-r);
      print*=.97-.41*smoothstep(.76,.966,tooth+.07*wood);
      gl_FragColor=vec4(vec3(.681,.081,.123)+wood*.067,print);
    }`,
   depthTest:false,depthWrite:false,transparent:true
 })
 add(stamp,new T.PlaneGeometry(15.3,15.3),cut).renderOrder=36
 const drops=Array.from({length:233},()=>[rng(0,tau),rng(0,1),rng(0,1),rng(0,1)])
 flecks.frustumCulled=false;flecks.renderOrder=22;root.add(flecks)
 const q=new T.Object3D()
 return {root,show(cam,t,amount,swap,flip=false,scale=1){
  root.visible=true
  root.position.copy(cam.localToWorld(vec(0,0,-382)))
  root.quaternion.copy(cam.quaternion)
  root.scale.setScalar(scale)
  parameters.draw.value=amount;parameters.swap.value=swap
  credit(t,swap);parameters.time.value=t
  parameters.ink.value.copy(pigment(flip?'#fff9ed':'#110e18'))
  parameters.paper.value.copy(pigment(flip?'#c61c27':'#fff9e9'))
  stamp.visible=swap>.95
  for(let [i,[a,f,r,h]] of drops.entries()){
    let age=sat((amount-h*.89)*3),dist=32+r*61*age
    let size=(.361+f**3.51*2.97)*age
    q.position.set(sin(a)*dist,cos(a)*.8*dist-36*age*age*r,.15)
    size*=.022+.978*ease(3.,8.,abs(q.position.y+59)+Math.max(0,abs(q.position.x)-(t>116?107:56)))
    q.rotation.z=-a;q.scale.set(.59*size,size*(1+3.*(1.-age)),size)
    q.updateMatrix();flecks.setMatrixAt(i,q.matrix)
  }
  flecks.instanceMatrix.needsUpdate=true
 }}
}
// A ragged outline traveling along fracture paths. Vertices are generated
// exactly once. Age drives wavefront and branch growth in the vertex stage.
export function blackFlash(parent){
 const root=group(parent),R=random(499)

 const g=new Quilt()
 // A discharge grows along a few long leaders. It splits just after a
 // sharp turn, rather than firing 26 equal spokes out of a flat disc.
 // Ribbons are swept normal to their own local tangents. Their two edges
 // have different widths, so the brush has a heel and a cutting edge.
 function arc(origin,theta,length,z,start,delay,thickness,n,tier){
   const p=[origin.clone()],skew=R(-.58,.58),grain=R(0,6.284),wobble=R(.01,.038)
   let drift=R(-.1,.1)
   const knots=[]
   for(let j=0;j<=n;j++){
     const t=j/n,angle=theta+skew*t+drift
     if(j){
       drift=drift*.32+R(-.6,.6)*(.67+.38*sin(grain+11.*t))
       const stride=length/n*R(.47,1.57)
       const bend=R(-.052,.052)*Math.sqrt(length)
       const end=p[j-1].clone().add(vec(cos(angle)*stride-sin(angle)*bend,sin(angle)*stride+cos(angle)*bend,z*stride+R(-.012,.012)))
       p.push(end)
     }
     knots.push([cos(angle),sin(angle),R(.67,1.34)])
   }
   for(let m=0;m<2;m++)g.patch(n,1,(t,u,j)=>{
     const [dx,dy,q]=knots[j]
     const press=thickness*(1.-t)**.91*(.79+.21*q+.133*cos(9.*t+grain))
     const w=press*(m?.627:1.136)
     const a=p[j].clone().addScaledVector(vec(-dy,dx,0),w*(u*2-1)+press*(m?-.113:.073))
     a.z+=m*.015
     return [a,[start+t*delay,grain+5.21*t,m,1.-t]]
   })
   if(tier)for(let i=0;i<tier+1;i++){
      const pick=Math.floor(n*(i+R(.34,.91))/(tier+1)*.863)
      const s=R()<.54?1:-1,k=pick/n
      const turn=theta+skew*k+R(.31,1.06)*s
      arc(p[pick],turn,length*R(.17,.396),z+R(-.282,.236),start+k*delay,delay*R(.246,.57),thickness*(1-k)*R(.393,.689),10,tier-1)
   }
 }
 for(let i=0;i<13;i++){
    const theta=tau*(i+R(-.44,.43))/13
    const heavy=i===1||i===5||i===8||i===11
    arc(vec(),theta,heavy?R(1.19,2.02):R(.567,1.08),R(-.41,.51),
      R(0,.134),R(.582,.913),heavy?R(.022,.044):R(.009,.023),heavy?28:20,heavy?2:1)
 }
 const uniforms={life:{value:0},tone:{value:vec(1,.04,.11)},mass:{value:1}}
 const m=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false,vertexShader:`
 attribute vec4 tag; varying vec4 b;uniform float life;
 void main(){
  b=tag;vec3 p=position;
  p.xy*=.731+life*.762;
  p.xy+=p.yx*vec2(-1.,1.)*.05*sin(5.6*life+4.9*length(p));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,fragmentShader:`
 varying vec4 b;uniform vec3 tone;uniform float life,mass;
 void main(){
    float head=.147+life*2.686;
    float end=life*life*life*.647;
    if(b.x<end||b.x>head)discard;
    float arc=sin(b.y*3.732-12.7*life);
    float spark=pow(max(0.,arc),15.);
    float flame=smoothstep(.753,1.,1.-abs(head-b.x));
    vec3 hot=tone*(.76+.23*arc)+vec3(.42,.58,.77)*spark;
    vec3 core=vec3(.009,.005,.021)+tone*(.037+.136*spark);
    float full=smoothstep(.4,.81,mass);
    vec3 source=mix(.75*tone+vec3(.314,.199,.18),core,full);
    vec3 discharge=mix(b.z<.5?hot:source,tone+vec3(.69),flame*.76);
    float aa=.006+fwidth(b.x);
    float phase=smoothstep(end,end+.035+aa,b.x)*(1.-smoothstep(head-.048-aa,head,b.x));
    float fade=1.-smoothstep(.44+.15*full,.903,life);
    float density=mix(.63+.109*arc,.989,full);
    gl_FragColor=vec4(discharge,phase*fade*density*smoothstep(.03,.38,b.w));
 }`})
 const mesh=g.mesh(root,m);mesh.frustumCulled=false
 return {root,show(cam,pos,age,scale=1200,tone=vec(1,.016,.028),mass=1,spin=0){
   root.visible=true;root.position.copy(pos);root.quaternion.copy(cam.quaternion);root.rotateZ(spin+.123*age+.427*tone.y-.173*tone.z)
   uniforms.mass.value=mass;root.translateZ(-scale*(.16*(1-Math.min(1,mass))+(spin?.063:0)))
   root.scale.setScalar(scale);uniforms.tone.value.copy(tone);uniforms.life.value=age
 }}
}
