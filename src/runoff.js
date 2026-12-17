// The surface track in derma.js ends on the moving mandibular surface.
// In the final 20 frames of the close-up the water needs its own silhouette.
// Coordinates: millimetres, world +Y up. Time is the unquantised score clock.
import {T,vec,sat,ease,sin,cos,Quilt,tau,pulse} from './math.js'
import {raw} from './face.js'
import {launchPoint,launchFlow} from './outflow.js'

export const separation=71.324
const start=71.048,end=71.47
// Evaluate only the lower-jaw branch in facialDetail / roles/yuji, in
// the same order as the skin vertex code. Eye and joy terms are zero in
// this gesture. Keep the three coordinates of the bead on the tissue.
export function posed(o,x,y,z){
 const skin=o.root.children.find(m=>m.material?.defines?.SKIN)
 const u=skin.material.uniforms
 const cue=u.faceCue.value,t=u.mouth.value,act=u.yujiAct.value
 const X=x,Y=y,vis=ease(25,52,z)
 const bell=(a,b,w,h)=>pulse(Math.abs(X),a,w)*pulse(Y,b,h)
 y-=8.3*t*vis*(1-ease(-87,-61,y))
 const free=cue.w*ease(6,42,z),h=free*(1-ease(-88,-52,y)),angle=.121*t
 const b=y+22,c=z-6
 y+=h*((cos(angle)-1)*b-c*sin(angle))
 z+=h*((cos(angle)-1)*c+b*sin(angle))
 x+=h*(1.69*cue.x-.026*t*x)
 const pad=bell(39,-28,19,16),jaw=bell(48,-55,15,19),bunch=free*(1+.36*cue.x)*.68*cue.y
 y+=pad*(3.91*bunch-1.65*free*t)
 z+=1.67*pad*bunch+jaw*free*(1.66*cue.y-2.17*t)
 x+=jaw*free*(1.52*cue.y-1.73*t)
 if(Y < -39 && Y > -100 && X < 43){
    const width=19+3.9*t,xx=X/width,curve=sat(1-xx*xx)
    const lip=Y+63-2.9*t+2.1*u.anger.value*(1-curve)
    const corner=free*pulse(X,width,9)*pulse(lip,0,8)
    y+=corner*(1.75*cue.x-1.04*cue.y)
    z-=corner*(.73+.72*cue.y)
    if(curve>0){
      const opening=(15.9+9.4*u.cry.value)*t*curve
      const lipRoll=.64*pulse(lip,1.34,2.21)+1.13*pulse(lip,-opening-1.91,2.49)
      z+=free*curve*(lipRoll-3.66*ease(-1,4,Math.min(-lip,lip+opening)))
    }
 }
 const arc=vis*(1-ease(-77,-43,y))
 x+=arc*act.z
 z-=2.34*arc*t*t
 return vec(x,y,z).applyMatrix4(o.root.matrixWorld)
}
export function socket(o,t){
 const y=-8-59.97-17.89*ease(70.447,71.161,t)-9.02*ease(71.15,separation,t)
 const x=37.6+.131*y+.92*sin(.246*y)+.84
 const point=(a,b)=>posed(o,a,b,raw(a,b,o.m))
 const at=point(x,y)
 const slope=point(x+.025,y).sub(point(x-.025,y))
 const normal=slope.cross(point(x,y+.025).sub(point(x,y-.025))).normalize()
 const drip=ease(start,71.215,t),pull=ease(71.228,separation,t)
 const r=1.26+.459*drip
 const depth=.027+.513*drip+.961*pull
 const center=at.clone().addScaledVector(normal,depth)
 center.y-=1.33*pull*pull
 return {at,normal,center,r}
}
export function airborne(t){
 const dt=t-separation
 const center=vec(...launchPoint).addScaledVector(vec(...launchFlow),dt)
 center.y-=4905*dt*dt
 return center
}
export function runoff(scene){
 const shape=new Quilt().patch(38,29,(u,w)=>{
   const a=u*tau,b=Math.PI*(w-.5),r=cos(b)*(1.-.109*sin(b))
   return [vec(sin(a)*r,sin(b),cos(a)*r)]
 })
 const neck={value:0}
 const glass=new T.ShaderMaterial({
   uniforms:{neck},
   vertexShader:`varying vec3 P,N;varying float along;uniform float neck;
     void main(){vec3 tip=position;along=tip.y;
       float rise=smoothstep(.03,1.,tip.y)*neck;
       tip.y+=.294*rise*rise;tip.xz*=1.-.417*rise;
       vec4 q=modelMatrix*vec4(tip,1.);
       N=(vec4(normalize(normalMatrix*normal),0.)*viewMatrix).xyz;P=q.xyz;
       gl_Position=projectionMatrix*viewMatrix*q;}`,
   fragmentShader:`varying vec3 P,N;varying float along;
     void main(){
       vec3 n=normalize(N),v=normalize(cameraPosition-P),d=reflect(-v,n);
       float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
       float sky=smoothstep(.016,.218,d.y+.116*d.x);
       float crown=exp(-pow(abs(d.y-.51+.06*d.x)/.125,2.));
       float spec=pow(max(0.,dot(d,normalize(vec3(.31,.251,.75)))),18.);
       float returnLight=pow(max(0.,dot(d,normalize(vec3(-.3,-.82,-.41)))),7.);
       float skyArc=exp(-pow(abs(dot(n,normalize(vec3(.28,-.74,.68)))-.953)/.097,2.));
       float pole=pow(max(0.,dot(d,normalize(vec3(-.651,.19,.3)))),21.);
       vec3 c=mix(vec3(.171,.226,.326),vec3(.821,.886,.984),sky);
       c+=vec3(.118,.067,.072)*smoothstep(-.25,.638,along);
       c+=vec3(.716,.817,.944)*(.895*skyArc+.423*pole);
       c+=vec3(.278,.434,.579)*(rim+returnLight)+vec3(.86,.87,.95)*(.54*crown+.91*spec);
       gl_FragColor=vec4(c,clamp(.344+.461*rim+.512*spec+.36*crown+.371*returnLight+.546*skyArc,0.,1.));}`,
   transparent:true,depthWrite:false,side:T.FrontSide
 })
 const mesh=shape.mesh(scene,glass)
 mesh.name='After-image / breakaway tear'
 mesh.renderOrder=7
 const down=vec(0,1,0),up=vec()
 return (t,o)=>{
   mesh.visible=t>=start&&t<end
   if(!mesh.visible)return
   const dt=t-separation,pull=ease(71.222,separation,t)
   neck.value=pull*ease(separation+.019,separation,t)
   const r=1.719*Math.sqrt(ease(start,71.151,t))
   const shape=1+.648*pull*cos(104*Math.max(0,dt))*Math.exp(-Math.max(0,dt)*24)
   mesh.scale.set(r/Math.sqrt(shape),r*shape,r/Math.sqrt(shape))
   if(t<separation){
      const q=socket(o,t)
      mesh.position.copy(q.center)
      up.copy(down).addScaledVector(q.normal,-.321*(1-pull)).normalize()
   }else{
      mesh.position.copy(airborne(t))
      up.copy(down)
   }
   mesh.quaternion.setFromUnitVectors(down,up)
   return mesh
 }
}
