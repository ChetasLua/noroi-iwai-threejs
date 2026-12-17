import {T,vec,random,PI,cos,sin,pulse,ease} from './math.js'
// Ring shavings, ash and dry ice in the guardian's coordinate system.
// Their size is in mm. No wrapping on screen: the camera travels through
// the volume and the vanes occlude particles behind the face.
export function cinders(parent){
 const n=1024,rng=random(58112),mat=new T.ShaderMaterial({
   transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{ignite:{value:0}},
   vertexShader:`
    attribute vec3 ember; varying vec4 d;
    void main(){
     vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     vec3 drift=mat3(instanceMatrix)*position;
     vec3 p=centre.xyz+vec3(drift.xy,0.);
     d=vec4(uv*2.-1.,ember.x,ember.y*smoothstep(72.,489.,-centre.z));
     gl_Position=projectionMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    varying vec4 d;uniform float ignite;
    void main(){
      float r=length(d.xy);
      float core=exp(-r*r*19.);
      float glint=max(.0,1.-abs(d.x)*31.)*exp(-abs(d.y)*4.);
      float fine=.139*exp(-r*r*2.93)+1.04*core+glint*.527*smoothstep(.61,.89,d.z);
      vec3 cold=mix(vec3(.337,.582,.938),vec3(.913,.974,1.),d.z);
      vec3 light=mix(cold,vec3(1.,.732,.486),.43*smoothstep(.79,.98,d.z));
      gl_FragColor=vec4(light,d.w*fine*(.711+.289*ignite)*(1.-smoothstep(.54,1.,r)));
    }`})
 const geo=new T.PlaneGeometry(1,1),param=new T.InstancedBufferAttribute(new Float32Array(n*3),3)
 geo.setAttribute('ember',param)
 const bank=new T.InstancedMesh(geo,mat,n)
 parent.add(bank);bank.frustumCulled=false;bank.renderOrder=3
 const p=new T.Object3D()
 const cells=Array.from({length:n},()=>{
   const surge=rng()>.52
   const radius=surge?rng(187,1510):rng(321,3480)
   return {a:rng(-PI,PI),r:radius,u:rng(.061,.361)*(rng()>.11?1:-1),
     z:surge?rng(-1136,502):rng(-2161,2197),life:rng(0,PI*2),
     size:6.4+rng()**2.52*(surge?43:68),hot:rng(),elong:1+rng()**4*2.42,level:rng(.17,.994)}
 })
 return (t,reveal)=>{
   bank.visible=t<3
   if(!bank.visible)return
   mat.uniforms.ignite.value=reveal
   const kick=ease(2.207,2.561,t),flare=pulse(t,2.36,.142)
   let j=0
   for(const {a,r,u,z,life,size,hot,elong,level} of cells){
      const angle=a+t*u+.23*kick+.021*cos(life+2.47*t)
      const d=r+.14*r*kick+21*sin(life+t*1.67)
      const x=d*sin(angle),y=673+d*cos(angle)-39*t+8*sin(3*t+life)
      p.position.set(x,y,z+104*t*u+66*cos(1.61*t+life))
      p.rotation.z=-angle-PI*.5-.257*cos(life+2.1*t)
      p.scale.set(size,size*(elong+.81*flare),1)
      p.updateMatrix();bank.setMatrixAt(j,p.matrix)
      param.setXYZ(j,hot,level*(.591+.368*sin(life+t*(1.5+1.3*hot))+.23*flare),0)
      j++
   }
   param.needsUpdate=bank.instanceMatrix.needsUpdate=true
 }
}

// Electrical pressure behind the bronze. Filaments are open three-
// dimensional curves living in the wheel's rotating mount, not UI rays.
export function filamentTrail(mount){
 const rng=random(7781)
 const attributes={positions:[],tags:[],index:[]}
 const {positions:P,tags:U,index:I}=attributes
 for(let i=0;i<158;i++){
   const seed=rng(0,17),a=rng(-PI,PI),b=rng(0,1)**1.3
   const radius=rng(263,386)+b*rng(88,341),stroke=rng(.029,.386)
   const start=rng(-130,-24),thick=rng(.48,5.1),tilt=rng(-175,102)
   const base=P.length/3
   for(let j=0;j<=19;j++){
     const u=j/19
     for(let side of [-1,1]){
       const ang=a+u*stroke
       const r=radius+.13*(u-.5)*(radius-300)+7*sin(3.1*u+seed)+3.1*cos(29*u+seed)+side*thick*sin(PI*u)**.58
       P.push(sin(ang)*r,cos(ang)*r,start+tilt*u)
       U.push(u,seed,b,side)
     }
     if(j<19){const q=base+j*2;I.push(q,q+1,q+2,q+1,q+2,q+3)}
   }
 }
 const mesh=new T.BufferGeometry()
 mesh.setAttribute('position',new T.Float32BufferAttribute(P,3));mesh.setAttribute('tag',new T.Float32BufferAttribute(U,4));mesh.setIndex(I)
 const phase={value:0},drive={value:0}
 const mat=new T.ShaderMaterial({
   uniforms:{phase,drive},side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,transparent:true,
   vertexShader:`attribute vec4 tag;uniform float phase,drive;varying vec4 v;
   void main(){
     v=tag;
     float th=phase*(.3+tag.z*.83)+tag.x*.63*drive;
     vec2 q=mat2(cos(th),sin(th),-sin(th),cos(th))*position.xy;
     q*=1.+.053*sin(phase*2.31+tag.y+tag.x*.76)+drive*(.04+.28*tag.z);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(q,position.z-126.*drive,1.);
   }`,
   fragmentShader:`varying vec4 v;uniform float phase,drive;
    void main(){
     float s=sin(6.4*phase+v.y+v.x*1.4);
     float a=(.056+.351*max(0.,s))*(1.-.56*v.z);
     vec3 k=mix(vec3(.297,.574,1.),vec3(.936,.881,.757),.5+.5*sin(v.y));
     a*=.53+.47*pow(1.-abs(v.w),2.);
     gl_FragColor=vec4(k,a*(1.+.48*drive));
    }`
 })
 mat.forceSinglePass=true
 const trails=new T.Mesh(mesh,mat);trails.frustumCulled=false;mount.add(trails)
 return t=>{
   trails.visible=t<3
   phase.value=t+.61*ease(2.207,2.41,t)
   drive.value=ease(2.201,2.399,t)+.4*pulse(t,1.45,.24)
 }
}
