// Last exposure of the eight lamps. Freeze their *world* release
// directions when the luminous front reaches the outer wheel. The paths
// continue to scatter while the dissolving figurine falls out of focus.
import {T,Quilt,group,vec,sin,cos,ease,tau,random} from './math.js'
const N=89,start=86.087
const strand=`
 varying vec4 v;
 uniform float tick;
 void main(){
   float s=(v.x*2.-1.);
   float end=sin(3.141592*v.y);
   float f=s-.059*sin(28.*v.y+v.z*53.+tick*14.)-.044*cos(58.*v.y-9.*tick);
   float x=abs(f);
   float nib=1.-smoothstep(.006,.051,x);
   float body=exp(-39.*f*f);
   float surround=exp(-5.*s*s);
   float line=exp(-481.*(abs(f+.261)-.068)*(abs(f+.261)-.068))*.44;
   float w=.51+.36*cos(9.*v.y+v.z)+.148*sin(21.*v.y-v.z);
   vec3 ink=mix(vec3(.105,.43,.997),vec3(.872,.72,.267),smoothstep(.71,.96,v.z));
   vec3 c=ink*(.421*surround+.816*body+.44*line)+vec3(.937,1.062,1.28)*(nib+.32*body);
   gl_FragColor=vec4(c,v.w*(.613+.73*w)*smoothstep(.0,.124,end));
 }`
export function starFall(parent){
 const root=group(parent),r=random(57116),mesh=new Quilt(),data=[]
 root.name='The last turn'
 for(let i=0;i<8;i++){
   const curves=[]
   for(let j=0;j<4;j++){
     const seed=r(),speed=j===0?1:j===1?.91:r(.59,1.249)
     curves.push({seed,speed,delay:j===0?0:r(.016,.123),sway:r(-.347,.371),w:[117,52,34,71][j],tails:j>1})
     mesh.patch(1,N,(u,v)=>[vec(),[u,v,seed,0]])
   }
   data.push({curves,burst:r(-.26,.47),length:r(2509,5377),rise:r(-2167,1394),rot:r(1.18,2.28),delay:r(0,.097),P:vec()})
 }
 const tick={value:0}
 const M=mesh.mesh(root,new T.ShaderMaterial({
   uniforms:{tick},transparent:true,depthTest:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     attribute vec4 tag;
     varying vec4 v;
     void main(){
       v=tag;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,fragmentShader:strand
 }))
 M.frustumCulled=false;M.renderOrder=1;M.name='Unwound spokes'
 const {position:P,tag:A}=M.geometry.attributes
 P.setUsage(T.DynamicDrawUsage);A.setUsage(T.DynamicDrawUsage)
 const origin=vec(),face=vec(),diag=vec(),other=vec()
 const normal=vec(),ray=vec(),work=vec()
 const knots=Array.from({length:N+1},()=>vec())
 let caught=false
 root.release=(t,camera,demon)=>{
   const dt=t-start
   tick.value=dt;root.visible=true
   if(!caught||dt<=0){
     origin.copy(demon.anchor)
     for(let k=0;k<8;k++)demon.lanterns[k].getWorldPosition(data[k].P)
     diag.subVectors(data[0].P,origin)
     other.subVectors(data[2].P,origin)
     face.crossVectors(other,diag).normalize()
     caught=dt>0
   }
   let j=0
   const active=ease(-.071,.038,dt)*ease(.979,.644,dt)
   for(const {P:point,curves,burst,length,rise,rot,delay} of data){
    for(const {seed,speed,delay:wait,sway,w,tails} of curves){
      const age=Math.max(0,dt-wait-delay)
      const p=ease(-.01,.673,age)
      const amp=ease(-.136,.081,age)*active
      const strength=(tails?.976:2.27)*amp
      for(let i=0;i<=N;i++){
        const f=i/N
        const arc=age*(.19+.81*f)
        const expand=ease(0,.68,arc)
        const roll=speed*(.39*(f-.4)+rot*(1.37*arc+1.73*expand))
        const radius=1.+speed*(expand*length/512.+.148*p+sin(3.17*f+12*dt)*.098)
        const y=(rise-896.)*expand+414*expand*sin(arc*7.14+tau*seed)
        const u=knots[i]
        u.subVectors(point,origin).applyAxisAngle(face,roll).multiplyScalar(radius)
        u.addScaledVector(face,expand*(burst+sway)*length*.63+169*arc*sin(11*f+tau*seed))
        u.y+=y;u.add(origin)
      }
      for(let i=0;i<=N;i++){
        const f=i/N
        const p=knots[i]
        ray.subVectors(camera,p).normalize()
        normal.subVectors(knots[Math.min(N,i+1)],knots[Math.max(i-1,0)]).cross(ray).normalize()
        const width=w*(.19+.92*sin(3.14159*f))*(.716+1.371*amp)*(tails?.88:1.15)
        const glow=strength*(.52+1.176*f)*ease(1.01,.625,f)*(1.-ease(.56,.89,age)*(1.-f))
        for(const sign of [-1,1]){
          work.copy(p).addScaledVector(normal,width*sign)
          A.setW(j,glow);P.setXYZ(j++,work.x,work.y,work.z)
        }
      }
    }
   }
   P.needsUpdate=A.needsUpdate=true
   return origin
 }
 return root
}
