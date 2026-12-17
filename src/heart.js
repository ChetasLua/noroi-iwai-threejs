// A single seed between the paired fingers. Its silhouette is
// in the same depth buffer as the fingers, including the loose sparks.
import {T,group,vec,random,Quilt,sin,cos,PI,tau,ease,pulse} from './math.js'
export function heartRadius(t,amount){
 const beat=pulse(t,73.307,.076)
 const tall=ease(74.91,75.538,t),burst=ease(77.598,78.151,t)
 return (4.59+beat*4.18+1.31*sin(11.4*t)+16.21*tall)*amount*(1.-.251*burst)
}
// Exact lower support of the spinning mesh once upright. A triangle
// cannot extend below its lowest vertex; omitted bands never win.
export function heel(t){
 let h=0
 for(let j=0;j<10;j++){
   const phi=PI*(j/46-.5),y=sin(phi),r=cos(phi)
   const s=sin(7.4*y+11.4*t)
   for(let i=0;i<72;i++){
     const x=r*sin(tau*i/72),z=r*cos(tau*i/72)
     h=Math.max(h,-y*(1.+.036*(s+.72*cos(7.1*x+5.34*z-13.7*t))+.013*sin(x*14+8.4*t)))
   }
 }
 return h
}
export function heart(parent){
 const root=group(parent)
 const time={value:0}
 const seed=new Quilt()
 seed.patch(72,46,(u,v)=>{
   const theta=u*tau,gamma=PI*(v-.5),r=cos(gamma)
   return [vec(r*sin(theta),sin(gamma),r*cos(theta))]
 })
 const body=seed.mesh(root,new T.ShaderMaterial({
   uniforms:{time},side:T.DoubleSide,
   vertexShader:`
    varying vec3 p,n,view,screenNormal;
    uniform float time;
    void main(){
      vec3 a=position;
      float swell=sin(7.4*a.y+11.4*time)+.72*cos(7.1*a.x+5.34*a.z-13.7*time);
      float tip=smoothstep(.16,.99,a.y);
      float inferno=smoothstep(77.524,77.973,time);
      tip*=1.-inferno;
      p=a*(1.+(.073-.037*inferno)*swell+.013*inferno*sin(a.x*14.+8.4*time));
      screenNormal=normalMatrix*a;
      p.y+=.491*tip*tip+.293*smoothstep(78.167,78.532,time)*pow(max(.0,p.y),3.);
      p.x+=tip*tip*.239*sin(19.*time);
      vec4 q=modelMatrix*vec4(p,1.);
      n=mat3(modelMatrix)*a;view=cameraPosition-q.xyz;
      gl_Position=projectionMatrix*viewMatrix*q;
    }`,
   fragmentShader:`
    uniform float time;
    varying vec3 p,n,view,screenNormal;
    void main(){
      vec3 N=normalize(n),V=normalize(view);
      float f=clamp(dot(N,V),0.,1.);
      vec3 r=reflect(-V,N);
      float ribbon=sin(7.*p.y+6.*p.x+1.21*sin(8.*p.x-9.*time)+8.27*time);
      float inside=pow(f,2.7)*(.89+.24*ribbon);
      vec3 c=mix(vec3(.184,.008,.124),vec3(1.438,.019,.014),smoothstep(.09,.71,f));
      c+=vec3(1.29,.944,.314)*smoothstep(.38,.84,inside);
      c+=vec3(.993,.214,.126)*pow(1.-f,4.);
      c+=vec3(1.2,.831,.476)*pow(max(0.,dot(r,normalize(vec3(-.51,.72,.27)))),19.);
      float load=smoothstep(77.524,77.981,time);
      if(load>0.){
        vec2 normalEye=normalize(screenNormal).xy;
        float radius=length(normalEye);
        float phase=atan(normalEye.y,normalEye.x);
        float wind=phase+5.31*radius-time*5.7+.179*sin(5.*phase+5.*time-6.*radius);
        float ripple= sin(5.*wind-2.*time)+.77*sin(8.*wind-2.*radius+8.2*time);
        float curl=sin(15.*wind+1.35*ripple+7.*time)+.5*sin(23.*wind-1.66*ripple);
        float bell=radius+.023*ripple+.014*curl;
        float crest=exp(-pow(abs(bell-.855)*16.,2.));
        float hot=exp(-pow(abs(bell-.741)*12.,2.));
        float dark=1.-smoothstep(.54,.71,bell);
        float marks=exp(-pow(abs(radius-.503-.163*sin(2.*phase+4.*radius+time*8.46)-.032*ripple)*64.,2.));
        float vein=sin(phase*5.-3.*radius+.862*ripple+1.12*curl);
        float taper=smoothstep(.191,.981,vein)*pow(radius,1.3);
        float noisy=pow(max(0.,curl*.51+.53*ripple),2.);
        vec3 coal=vec3(.067,.006,.074)+vec3(.942,.026,.012)*smoothstep(.363,.987,radius);
        coal+=vec3(.787,.083,.014)*taper+.213*vec3(1.,.421,.116)*marks;
        coal+=vec3(.087,.009,.013)*noisy*(1.-dark);
        coal=mix(coal,vec3(.019,.005,.031),dark*(1.-.73*marks));
        coal+=vec3(1.341,.344,.044)*hot+.46*vec3(1.467,.181,.043)*pow(radius,21.);
        coal+=vec3(1.471,.994,.666)*crest*(.93+.423*ripple+.17*noisy);
        c=mix(c,coal,load);
      }
      gl_FragColor=vec4(c,1.);
    }`}))
 const halo=new Quilt(),R=random(8193)
 for(let j=0;j<74;j++){
   const a=R(0,tau),phase=R(),spin=R(.34,1.),rise=R(.69,1.)
   halo.patch(1,34,(q,v)=>[vec(a,phase,spin),[q,v,rise,j%3]])
 }
 const corona=halo.mesh(root,new T.ShaderMaterial({
   uniforms:{time},side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
   vertexShader:`
     uniform float time;
     attribute vec4 tag;
     varying vec3 f;
     void main(){
       float age=fract(position.y+(time-78.)*(.651+position.z*.67));
       float s=tag.y;
       float a=position.x+age*2.63-(.821+position.z)*s+.123*sin(7.*s+12.9*age);
       float width=.021+.079*tag.z+.046*sin(7.4*a-9.*s);
       float fringe=position.z*age*(.28+1.41*s);
       float r=.841+fringe+(tag.x-.5)*sin(3.14159*s)*width+.089*sin(9.*a-6.*s);
       float l=sin(3.14159*age)*sin(3.14159*s);
       vec3 p=vec3(r*cos(a),r*sin(a)+.41*fringe*fringe, .26+.481*sin(2.*a+position.x));
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       f=vec3(l*(1.-.67*smoothstep(.77,1.76,p.y)),tag.w,s);
     }`,
   fragmentShader:`
     varying vec3 f;
     void main(){
       vec3 c=mix(vec3(1.37,.026,.018),vec3(1.46,.741,.197),.29*f.y);
       gl_FragColor=vec4(c,f.x*(.673+.293*cos(8.33*f.z)));
     }`
 }))
 corona.frustumCulled=false;corona.material.forceSinglePass=true
 const count=118,randomize=random(9314)
 const geometry=new T.OctahedronGeometry(1)
 const chips=new T.InstancedMesh(geometry,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying float a;void main(){
     a=.52+.481*abs(normal.z);
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,fragmentShader:`varying float a;void main(){gl_FragColor=vec4(a*vec3(2.43,1.113,.377),.893);}`
 }),count)
 chips.frustumCulled=false;root.add(chips)
 const spin=Array.from({length:count},()=>[randomize(0,tau),randomize(),randomize(.38,1.29),randomize(0,1)])
 const obj=new T.Object3D()
 root.name='A held breath';root.visible=false
 root.show=(t,at,amount,q,flatten=0)=>{
   time.value=t
   root.visible=amount>.003
   root.position.copy(at);root.quaternion.copy(q)
   const beat=pulse(t,73.307,.076)
   const tall=ease(74.91,75.538,t)
   const burst=ease(77.598,78.151,t)
   const r=heartRadius(t,amount)
   body.scale.set(r*(1+.669*flatten),r*(1.-.91*flatten),r*(1+.669*flatten))
   corona.visible=t>77.726
   corona.scale.copy(body.scale).multiplyScalar(ease(77.726,77.946,t))
   let j=0
   for(const [theta,start,s,w] of spin){
     const u=(start+s*(t-72))%1
     const a=theta+u*(3.1+w*2.4)-1.67*t
     const r=8+u*u*(29+109*w)+11*beat+burst*(91+52*u)
     const size=s*Math.min(1.13,amount)*(.74+.466*beat+1.41*tall)*sin(PI*u)
     obj.position.set(cos(a)*r,sin(a)*r*.61+17*u-28*burst,7-65*u*w-72*burst*(w-.5))
     obj.scale.set(size,2.7*size*(1+u),.52*size)
     obj.rotation.set(.28,sin(a),a)
     obj.updateMatrix();chips.setMatrixAt(j++,obj.matrix)
   }
   chips.instanceMatrix.needsUpdate=true
 }
 return root
}
