// Real endpoints in world mm. The release front consumes the connections
// from the pad first. No vertices follow screen coordinates.
import {vec,T,Quilt,sin,cos,ease,PI} from './math.js'
export function filaments(parent){
 const q=new Quilt(),paths=[]
 for(let side of [0,1])for(let j=0;j<3;j++){
   const start=q.P.length/3,seed=side*3+j
   paths.push({side,j,seed,start})
   q.patch(1,38,(u,v)=>[vec(),[u,v,seed,j]])
 }
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{t:{value:0}},
   vertexShader:`
    attribute vec4 tag;
    varying vec4 cue;
    void main(){
     cue=tag;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,fragmentShader:`
    varying vec4 cue;
    uniform float t;
    void main(){
      float a=sin(3.14159*cue.y);
      float edge=abs(cue.x*2.-1.);
      float phase=cue.y*21.+cue.z*3.1-27.*t;
      float u=smoothstep(.022,.093,cue.y)+.48;
      float fade=smoothstep(.14,.32,t-.013*cue.z);
      float trail=1.-smoothstep(0.,.23,fade*1.27-cue.y);
      float hot=smoothstep(.72,1.,cos(phase))+.67*(1.-smoothstep(.051,.413,edge));
      vec3 c=mix(vec3(1.34,.071,.025),vec3(1.613,.967,.372),clamp(hot,0.,1.));
      float alpha=trail*(.54+.23*cos(phase))*(1.-.53*edge)*(.58+.42*a)*u;
      gl_FragColor=vec4(c,alpha);
    }`})
 mat.forceSinglePass=true
 const root=q.mesh(parent,mat),attr=root.geometry.attributes.position
 root.name='Fires from the fingertips'
 root.frustumCulled=false
 const p=vec(),u=vec(),y=vec(),z=vec(0,0,1)
 root.charge=(time,a,core,radius)=>{
   const t=time-78
   mat.uniforms.t.value=t;root.visible=t<.389
   for(const {side,j,seed,start} of paths){
     const g=a.guides[side].palm,tip=g.node.localToWorld(g.pad(j,j===1?90:87,12))
     const dir=side?1:-1
     const angle=-.318+.451*(1-j)+.26*sin(17*t+j*1.47+side)
     const end=vec(radius*.72*dir*cos(angle),radius*.991*sin(angle),radius*.42).add(core)
     u.subVectors(end,tip).normalize()
     y.crossVectors(z,u).normalize()
     for(let k=0;k<=38;k++){
       const v=k/38,phase=7.7*v-13*t+1.13*seed,press=sin(PI*v)
       const lag=press*(.761+.166*j)
       const sway=j*3.74*sin(1.37*phase+v)+21*sin(phase)+3.17*sin(3.4*phase)
       p.lerpVectors(tip,end,v).addScaledVector(y,sway*lag)
       p.z+=lag*(24+27*cos(phase+1.47))
       p.y+=lag*(32+84*ease(.013,.278,t))
       const w=(.47+press*1.84+.41*sin(3.8*phase))*(1.084-.17*j)
       for(const sign of [-1,1]){
         const i=start+k*2+(sign+1)/2
         attr.setXYZ(i,p.x+sign*y.x*w,p.y+sign*y.y*w,p.z)
       }
     }
   }
   attr.needsUpdate=true
 }
 return root
}

// Fire leaves a curved wake behind the release. Evaluate the same free
// flight as the source; never reconstruct it by offsetting a sprite.
export function shed(parent){
 const trails=new Quilt()
 for(let i=0;i<15;i++){
   trails.patch(1,36,(u,v)=>[vec(),[u,v,i,i%4]])
 }
 const mat=new T.ShaderMaterial({side:T.DoubleSide,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  uniforms:{t:{value:0},on:{value:0}},
  vertexShader:`
   attribute vec4 tag;
   varying vec4 a;
   void main(){
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     a=tag;
   }`,
  fragmentShader:`
   varying vec4 a;
   uniform float t,on;
   void main(){
     float r=1.-a.y;
     float m=(.3+.23*sin(a.z*1.3+13.*a.y-.9*t)+.4*r)*r;
     float k=smoothstep(.41,.87,cos(36.*a.y+a.z-41.*t));
     vec3 c=mix(vec3(1.373,.056,.037),vec3(1.32,.781,.241),a.w*.193+.3*k);
     gl_FragColor=vec4(c,on*m*(.79+.38*k));
   }`})
 mat.forceSinglePass=true
 const mesh=trails.mesh(parent,mat),P=mesh.geometry.attributes.position
 mesh.name='The slipstream';mesh.frustumCulled=false
 mesh.shed=(time,path,eye)=>{
   mesh.visible=true
   const u=time-78,weight=ease(.159,.29,u)
   mat.uniforms.t.value=u;mat.uniforms.on.value=weight*ease(.589,.483,u)
   let idx=0
   const p=vec(),d=vec(),right=vec(),near=vec(),w=vec(),z=vec()
   for(let i=0;i<15;i++){
     const life=.089+.071*(.5+.5*sin(i*4.71))
     for(let k=0;k<=36;k++){
       const v=k/36,at=time-v*life*weight,t=Math.max(78.163,Math.min(78.493,at))
       p.copy(path(t))
       d.subVectors(path(t-.002),p).normalize()
       near.subVectors(eye,p).normalize()
       right.crossVectors(d,near).normalize()
       z.crossVectors(right,d)
       const a=2.39*i+(1+sin(i*9.14))*v+.17*cos(i*2+18*v-time*19)
       const radius=74+28*sin(i*3.71-6*v)+16*sin(29*v+i*2-time*27)*v
       p.addScaledVector(right,radius*cos(a)).addScaledVector(z,radius*sin(a))
       p.y+=v*v*(49+51*cos(i*13.2))
       const width=(1-v)*(.73+1.819*(1+sin(15*v-22*time+i)))
       for(const j of [-1,1]){
         w.copy(p).addScaledVector(right,width*j)
         P.setXYZ(idx++,w.x,w.y,w.z)
       }
     }
   }
   P.needsUpdate=true
 }
 return mesh
}
