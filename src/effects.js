import {T,vec,cos,sin,tau,PI,mix,sat,add,abs,group,random,ease,max,min,ell,data,wire,Quilt,orient} from './math.js'
import {storm} from './conduction.js'
import {material,ink,metal,sun} from './surface.js'
const U=x=>({value:x}),nil=vec()
export const blue=vec(.115,.617,1),red=vec(1,.039,.088),white=vec(.85,.91,1),violet=vec(.75,.18,1),gold=vec(1,.64,.29)
function pieces(parent,sky){
 // A long irregular, two-sided prism with its own local barycentric edge distances.
 const g=new T.BufferGeometry(),pos=[],bary=[]
 const a=[-.22,0,0],b=[.96,.175,0],c=[-.03,.96,0],d=[.03,.26,.13],e=[.47,.54,-.078]
 for(let f of [[a,d,b],[a,c,d],[c,b,d],[a,b,e],[e,b,c],[c,a,e]]){
  pos.push(...f.flat());bary.push(1,0,0,0,1,0,0,0,1)
 }
 data(g,'position',pos);data(g,'edges',bary);g.computeVertexNormals()
 const params={cloud:sky.params.cloud,night:sky.params.night,heat:sky.params.heat,clock:sun.clock,twilight:sky.params.twilight,hue:U(blue),lightness:U(0)}
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:params,
 vertexShader:`
 attribute vec3 edges;varying vec3 w,n,v;
 uniform float clock;varying vec2 crystal;
 float jitter(float k){return fract(sin(k*54.188+1.37)*8631.17);}
 void main(){
  float r=float(gl_InstanceID);
  float a=jitter(r),b=jitter(r+.93);
  vec3 local=position;
  local.x+=a*(position.y*.32-position.z*.48);
  local.z+=(a-.25)*.096*position.y;
  if(position.x>.72)local.y+=.517*(b-.4);
  if(position.y>.862)local.y+=a*.27;
  local.z*=.43+.82*b;
  vec4 p=modelMatrix*instanceMatrix*vec4(local,1.);
  crystal=vec2(a,b);
  w=p.xyz;n=mat3(modelMatrix*instanceMatrix)*normal;v=edges;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,fragmentShader:`
 uniform sampler2D cloud;
 varying vec3 w,n,v;varying vec2 crystal;
 uniform float night,heat,clock,twilight,lightness;
 uniform vec3 hue;
 void main(){
  vec3 eye=normalize(cameraPosition-w);
  vec3 N=normalize(cross(dFdx(w),dFdy(w)));
  N*=sign(dot(N,eye));
  vec3 r=reflect(-eye,N);
  vec2 uv=vec2(atan(r.x,-r.z)*.159155+.5+clock*.002,asin(abs(r.y))*.62+.12);
  vec3 sky=texture2D(cloud,uv).rgb;
  float k=clamp(abs(dot(N,eye)),0.,1.);
  vec3 dis=vec3(1.)-smoothstep(vec3(.0001),max(fwidth(v)*1.3,vec3(.007)),v);
  float edge=max(dis.x,max(dis.y,dis.z));
  float cut=smoothstep(.06,.08,sin(18.*r.x+3.*r.y));
  float silver=pow(1.-k,3.);
  vec3 day=sky*(.53+.35*cut+.35*r.y)*vec3(.81,.94,1.)+vec3(.041,.065,.14);
  vec3 c=mix(day,hue*(sky*.19+cut*.32+silver+.094),night);
  c+=vec3(1.,.86,.75)*.39*twilight;
  c+=edge*(.32+silver+.41*cut)+silver*vec3(.4,.89,.97)+pow(max(dot(r,normalize(vec3(-.48,.71,.38))),0.),36.)*1.3;
  if(clock>=17.04&&clock<18.){
   vec3 ref=refract(-eye,N,.668);
   vec2 through=vec2(.5+.159155*atan(ref.x,-ref.z),asin(clamp(abs(ref.y),0.,1.))*.621+.107);
   vec3 bounce=texture2D(cloud,through).rgb;
   vec3 core=normalize(vec3(34.,742.,72.)-w);
   float lamp=max(0.,dot(r,core)),skyGlint=max(0.,dot(r,normalize(vec3(-.5,.53,.77))));
   float horizon=sin(11.*r.x+3.2*r.y+.0017*w.y+14.*crystal.x);
   float bar=1.-smoothstep(.05,.36,abs(horizon));
   float plane=sin(ref.z*14.+.0027*w.y+.0051*w.x+crystal.x*4.);
   float intensity=pow(.5+.5*plane,3.)*(1.-k*.441);
   float pale=max(0.,dot(N,normalize(vec3(.35,.741,.16))));
   float trail=pow(1.-min(1.,min(v.x,min(v.y,v.z))*3.),6.);
   float lobe=pow(lamp,7.);
   vec3 body=mix(vec3(.025,.044,.143),vec3(.126,.441,.906),.32*pale+.082*crystal.y+.33*intensity);
   body+=mix(vec3(.16,.197,.34)*bounce,vec3(.036,.254,.44)*sky,silver);
   body+=vec3(.061,.21,.29)*(bar*.51+trail*.55)*smoothstep(.14,.61,silver+pale*.64);
   body+=vec3(.098,.458,.773)*lobe+vec3(1.,.958,.781)*pow(skyGlint,17.);
   body+=vec3(.229,.67,.99)*pow(silver,.72)*(.54+bar*.46);
   body=mix(body,vec3(.15,.034,.461),.193*smoothstep(.16,.65,N.y));
   float bevel=edge*(.096+.97*lobe+.46*bar+.41*pale+silver);
   vec3 silverTone=mix(vec3(.18,.811,1.),vec3(.996,.771,1.),crystal.y*crystal.y);
   c=body+.164*silverTone*trail*intensity+bevel*silverTone;
  }
  gl_FragColor=vec4(c+hue*lightness,1.);
 }`})
 const N=530,mesh=new T.InstancedMesh(g,m,N),q=new T.Object3D()
 mesh.frustumCulled=false;parent.add(mesh)
 const rng=random(3431)
 const seeds=Array.from({length:N},(_,i)=>[rng(),rng(),rng(),rng(),rng(),rng()])
 return {mesh,show(t,base,{furl=1,burst=0,spiral=0,size=1,c=blue,power=0,count=N}={}){
  mesh.visible=true;mesh.rotation.y=0;mesh.count=count;mesh.position.copy(base);mesh.scale.setScalar(size)
  params.hue.value=c;params.lightness.value=power
  for(let i=0;i<count;i++){
   let [r,y,f,g,h,j]=seeds[i],side=i%2?1:-1
   let main=i<106,branch=main?Math.floor(i/2)/52:r
   let rad=branch*1.35+.094
   let dist=main?(620+570*y):260+1460*y
   let open=.125+furl*(.86+f*.21)
   let a=rad*.87+(1.-furl)*.74+.052*sin(t*2+3*y)
   let scalar=main?180+h*183:23+154*h*h
   let x=(210+dist*cos(a))*side*open,Y=80+dist*sin(a)*1.4-440*branch*branch-.42*dist*branch
   let z=-240-350*g+102*branch+sin(rad*2.6+t)*130
   if(!main){z+=410*f;Y-=1280*j*j}
   let angle=r*tau+t*(.3+f*.47),rr=441+dist*.57
   x=mix(x,sin(angle)*rr,spiral);z=mix(z,cos(angle)*rr,spiral);Y=mix(Y,(j-.5)*2462+sin(3*angle)*72,spiral)
   x+=side*(.26+h)*burst*2200;Y+=burst*(g-.45)*3320;z+=burst*(f-.38)*4300
   const orbit=t>=17.04&&t<18
   const beat=orbit?t-17.04:0
   if(orbit){
     const path=branch*3.941+side*.23+beat*.96
     z+=163*cos(path)+(j-.6)*351
     Y+=84*sin(beat*(3.14+4*h)+tau*r)+82*side-215*beat*g
     if(!main){
       if(i%7===2){z+=824*beat*beat;Y-=164; x*=1.17}
       z+=340*(2*r-1)
     }
     scalar*=main?.56+.44*r:.51+.36*g
   }
   q.position.set(x,Y,z)
   let ax=main?.14-.75*f:.48+4*f+t*h
   q.rotation.set(ax+burst*(f-.5)*16,(main?.38+g*.41:r*tau+t*.31)+burst*r*7,
    side*(-PI/2+a-.62*branch)+burst*g*16+spiral*(2.07*r+angle))
   let len=scalar*(main?1.47:1.)
   if(orbit){
    q.rotation.x+=1.835*(j-.5)+(.73+1.81*j)*beat*side
    q.rotation.y+=(1.371+beat*.531)*(h-.41)
    q.rotation.z+=sin(4*r+beat*2.49)*.337
   }
   q.scale.set(len*(orbit?main?.18+.31*g:.18+.49*f:main?.29:.55)*side,len,len)
   q.updateMatrix();mesh.setMatrixAt(i,q.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 }}
}
function particles(scene){
 const geo=new T.PlaneGeometry(1,1),N=2304
 const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{paint:U(white),mode:U(0),amp:U(.73),dwell:U(0)},
 vertexShader:`varying vec2 a,vClip;varying vec3 drop;
 attribute vec3 rainInfo;
 void main(){a=uv*2.-1.;drop=rainInfo;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);vClip=gl_Position.xy/gl_Position.w;}`,
 fragmentShader:`varying vec2 a,vClip;varying vec3 drop;uniform float mode,amp,dwell;uniform vec3 paint;
 void main(){
  float l=length(a);
  float profile=exp(-l*l*4.14)*.38+exp(-l*l*22.);
  if(mode>.5)profile=exp(-a.x*a.x*5.)*smoothstep(1.,0.,abs(a.y))*(.26+.67*step(1.5,mode));
  if(mode>.5&&mode<1.5){
    float blur=drop.y;
    float width=max(.01,fwidth(a.x));
    float wing=1.+.37*width;
    profile=.224*exp(-5.*a.x*a.x/(wing*wing))*(1.-smoothstep(.12,.98,abs(a.y)))/wing;
    vec2 p=a+vec2(0.,.041*sin(10.*drop.x));
    float r=length(p*vec2(1.,.953+.033*sin(3.*drop.x)));
    float edge=exp(-pow(abs(r-.57)/(.072+.14*blur),2.));
    float reflection=exp(-dot((p-vec2(-.25,.29))*(5.5-1.9*blur),(p-vec2(-.25,.29))*(5.5-1.9*blur)));
    float light=.148*exp(-4.1*r*r)+.201*edge*clamp(.38+p.y-.41*p.x,0.,1.)+reflection*.86;
    light+=.28*exp(-62.*dot(p-vec2(.19,-.42),p-vec2(.19,-.42)));
    float shield=1.-smoothstep(.17,.491,length(vClip*vec2(.923,1.)));
    profile=mix(profile*1.31,light*.681,dwell)*drop.z*(1.-.67*blur)*(1.-shield*.531*dwell);
  }
  gl_FragColor=vec4(paint,amp*profile);
 }`})
 const cloud=new T.InstancedMesh(geo,mat,N),q=new T.Object3D()
 scene.add(cloud);cloud.frustumCulled=false;cloud.renderOrder=4
 const rng=random(111)
 const seeds=Array.from({length:N},()=>[rng(),rng(),rng(),rng(),rng(),rng()])
 const rainInfo=new T.InstancedBufferAttribute(new Float32Array(N*3),3).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('rainInfo',rainInfo)
 const fract=v=>v-Math.floor(v)
 return {mesh:cloud,play(cam,t,{mode=0,color=white,speed=1,alpha=.78,gust=0,density=1,phase=t*speed,still=0,eddy=0}={}){
  cloud.visible=true;cloud.count=Math.floor(N*density)
  cloud.position.copy(cam.position);cloud.quaternion.copy(cam.quaternion)
  mat.uniforms.dwell.value=still
  mat.uniforms.mode.value=mode;mat.uniforms.paint.value=color;mat.uniforms.amp.value=alpha
  for(let i=0;i<cloud.count;i++){
   let [a,b,d,j,f,h]=seeds[i]
   let z=115+d*d*3600,tm=phase
   let x=a-.5,y=b-.5,w=.0012+j**3*.0048,len=w
   if(mode===1){
    const drift=(.094+gust*.258)*(1-.142*f+.183*h)
    const v=.847+1.952*j+.073*h
    y=fract(b-tm*v)-.5
    // Horizontal travel must not reset each time a bead crosses
    // the lower boundary. Cross the overscan, not the frame, on wrap.
    x=fract(a+tm*v*drift)-.5
    const tilt=Math.atan(drift*.967/.583),bokeh=ease(541,118,z)
    const diameter=(.00094+.0023*h**3+.00058*j)*(.83+.29*f)
    const size=(.91+.463*still)*diameter
    w=(size+(.0006+.00137*j)*bokeh)*(.43+.86*still)
    len=mix(.011+.036*v/2.1+.012*f,w*(1.06+.37*h),still)
    q.rotation.z=tilt*(1.-.436*still)+.081*(f-.5)
    rainInfo.setXYZ(i,h,bokeh,(.42+.99*f)*(.59+.41*j)*(.684+.316*still))
   }else{
    x=fract(a+sin(tm*.71+13*f)*.071+tm*.041+gust*tm*.052)-.5
    y=fract(b+tm*(.031+j*.053)+cos(tm+h*32)*.043)-.5
    w*=d<.07?4.6:.97;len=w
    if(mode===2){
     w*=.48;len*=3.2;q.rotation.z=-.69+sin(h*12+tm)*.32
     if(eddy!==0){
       const wake=sin(13*f+tm*2.87+h*8.67)*.57+sin(62*h+tm*1.2)*.43
       x+=.066*eddy*wake;y+=.047*eddy*cos(7*a+tm*1.93)
       q.rotation.z+=.72*eddy*wake
       len*=.37+.686*f-.21*eddy
       w*=.596+.594*h
     }
    }
    else q.rotation.z=0
   }
   q.scale.set(w*z*1.88,len*z*1.88,1);q.position.set(x*.967*z,y*.583*z,-z)
   q.updateMatrix();cloud.setMatrixAt(i,q.matrix)
  }
  if(mode===1)rainInfo.needsUpdate=true
  cloud.instanceMatrix.needsUpdate=true
 }}
}
function surge(scene,seed=1953){
 const root=group(scene),flare=group(root),ring=group(root)
 const corona=storm(root,seed)
 const energy=new T.ShaderMaterial({uniforms:{tone:U(blue),clock:sun.clock},side:T.DoubleSide,
  vertexShader:`varying vec3 w,n;void main(){w=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 tone;uniform float clock;varying vec3 w,n;void main(){
    float u=1.-abs(normalize(n).z);
    float z=sin(13.*w.y+8.*clock+sin(7.*w.x+clock*7.)+sin(w.z*9.));
    float filament=pow(.5+.5*z,7.);
    gl_FragColor=vec4(tone*(.62+.24*z)+.64*pow(1.-u,6.)+filament*.47+pow(u,7.),1.);
  }`})
 ell(flare,energy,0,0,0,1,1,1,40)
 const plasma=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{tint:U(blue),alpha:U(1)},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;uniform vec3 tint;uniform float alpha;void main(){
 float r=length(v-.5)*2.;gl_FragColor=vec4(tint,alpha*(pow(max(1.-r,0.),3.)*.52+exp(-r*r*48.)*.54));
 }`})
 const halo=add(flare,new T.PlaneGeometry(15,15),plasma)
 const silk=new T.ShaderMaterial({uniforms:{tint:U(blue),alpha:U(1)},side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false,vertexShader:`
 varying vec2 s;void main(){s=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`varying vec2 s;uniform vec3 tint;uniform float alpha;void main(){
 gl_FragColor=vec4(tint+vec3(.38),alpha*min(1.,4.*sin(3.14159*s.x)));
 }`})
 const rand=random(965)
 const arcs=Array.from({length:24},(_,i)=>{
  const q=new Quilt(),n=rand(3.5,6.27),t=i*.43
  q.patch(76,1,(u,w)=>{
   let a=u*n,r=1.+(w-.5)*(.007+(.012+.038*sin(t))*sin(PI*u)**2)+sin(a*9.+t)*.007
   return [vec(r*cos(a),r*sin(a),0)]
  })
  const strip=q.mesh(ring,silk)
  return [strip,rand(.47,1.78),rand(-.5,.5),rand(-.5,.5),rand(.76,2.42)]
 })
 const rays=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.ShaderMaterial({uniforms:{tint:U(blue)},vertexShader:`
 varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}
 `,fragmentShader:`uniform vec3 tint;varying float y;void main(){gl_FragColor=vec4(tint+vec3(.75,.61,.51)*(1.-abs(y)),1.);}`}),335)
 root.add(rays);rays.frustumCulled=false
 const q=new T.Object3D()
 const seeds=Array.from({length:rays.count},()=>[rand(0,tau),rand(-.76,.76),rand(),rand(),rand()])
 return {root,show(cam,t,pos,{color=blue,r=76,rad=350,power=1,explode=0,flow=0,opening=0,hand=null,gather=0,discharge=false}={}){
  root.visible=true;root.position.copy(pos)
  corona.run(cam,t,hand,pos,color,gather,power)
  rays.visible=!hand
  if(hand){flare.visible=false;ring.visible=false;return}
  flare.visible=r>0;flare.scale.setScalar(max(.02,r*(1+.04*sin(t*63.))))
  halo.quaternion.copy(cam.quaternion)
  plasma.uniforms.tint.value=energy.uniforms.tone.value=silk.uniforms.tint.value=rays.material.uniforms.tint.value=color
  plasma.uniforms.alpha.value=power*.61;silk.uniforms.alpha.value=power
  ring.scale.setScalar(rad);ring.visible=!discharge&&rad>0.
  ring.quaternion.copy(cam.quaternion)
  for(let i=0;i<arcs.length;i++){
   let [arc,a,x,y,z]=arcs[i];arc.visible=i<8+flow*16
   arc.scale.setScalar(a);arc.rotation.set(x*(1+flow*6),y*(1+flow*6),t*z*(i%2?1:-1)+i*1.4)
  }
  rays.count=opening?0:discharge?129:seeds.length
  for(let i=0;i<rays.count;i++){
   let [a,y,z,h,f]=seeds[i],p=a+flow*(t+z)*2.48
   let scale=rad*(.21+2.61*z),w=(.0018+h**3*.013)*rad*power
   let dir=vec(cos(p),sin(p),y).applyQuaternion(cam.quaternion)
   q.position.copy(dir).multiplyScalar(scale)
   q.position.y-=explode*explode*897
   if(flow)dir.lerp(vec(-sin(p),cos(p),y).applyQuaternion(cam.quaternion),flow).normalize()
   q.quaternion.setFromUnitVectors(vec(0,1,0),dir)
   q.scale.set(w,max(.03,rad*(f**5*.435+.032)*(1.-explode*.86)),w)
   q.updateMatrix();rays.setMatrixAt(i,q.matrix)
  }
  rays.instanceMatrix.needsUpdate=true
  sun.magnet.value.copy(pos);sun.nova.value.copy(color).multiplyScalar(power*1.9)
 }}
}
export function effects(scene,sky){
 const shards=pieces(scene,sky),motes=particles(scene),energy=surge(scene),twin=surge(scene,2194)
 return {shards,motes,energy,twin,reset(){shards.mesh.visible=motes.mesh.visible=twin.root.visible=energy.root.visible=false}}
}
