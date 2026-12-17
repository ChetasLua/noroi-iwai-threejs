// Hot grit in the release. The signed derivative of each orbit is computed
// from its continuous path, not from the previous frame. A plume thins behind
// the particle. Its support, width and curvature are projected at its own depth.
import {T,vec,ease,cos,sin,tau,sat,pulse} from './math.js'
export function wellScale(age){
 const merge=ease(2.229,2.546,age),throwOut=ease(2.588,3.022,age)
 const flight=ease(2.625,3.081,age)
 const r=35+22*ease(.012,1.081,age)+3.49*sin(5.4*age)-9*sin(Math.PI*ease(1.513,2.411,age))
 return [r*(1-merge),1.06*r*(1-merge),(82+141*throwOut+87*flight*flight+15*pulse(age,2.483,.111))*merge]
}
export function orientation(age,mode){
 const phase=mode<0?-1:1
 return new T.Quaternion().setFromEuler(new T.Euler(
     1.143+.351*sin(.816*age+mode),-.39*phase+.27*cos(1.87*age+mode),
     phase*(.542+.106*age),'ZXY'))
}
// Compute the derivative of the rotating, expanding local basis. The centre
// translation is treated separately by the global multisample shutter.
export function flowJacobian(age,mode){
 const h=1e-5,i=mode<0?1:mode===2?2:0
 const make=t=>new T.Matrix4().makeRotationFromQuaternion(orientation(t,mode))
    .multiplyScalar(wellScale(t)[i])
 const jac=new T.Matrix4().makeRotationFromQuaternion(orientation(age,mode).invert())
 const grad=make(age+h),a=grad.elements,b=make(age-h).elements
 const scl=.5/(h*Math.max(.1,wellScale(age)[i]))
 for(let k=0;k<16;k++)a[k]=(a[k]-b[k])*scl
 return new T.Matrix3().setFromMatrix4(jac.multiply(grad))
}
export function guide(a,age,mode,out){
 const phase=mode<0?-1:1,dt=age*a.f+a.p
 const r=a.r+.3*sin(dt)
 const w=phase*(1.827+1.29*a.m)/Math.pow(a.r,.88)
 const th=a.p+age*w,S=sin(th),C=cos(th)
 const u=mode>1.5?sat((age-2.62)/.451):0
 const scatter=u*u*(3-2*u),v=6*u*(1-u)/.451
 const l=r+scatter*(1.244+3.5*a.t)
 const vd=.3*a.f*cos(dt)+v*(1.244+3.5*a.t)
 const plane=(.157+a.t)*(.74+.31*sin(2.9*th))
 const spin=(.157+a.t)*.31*2.9*w*cos(2.9*th)
 out.p.set(l*C,l*S,plane+scatter*(a.t-2.8))
 out.v.set(vd*C-w*l*S,vd*S+w*l*C,spin+v*(a.t-2.8))
 out.size=a.d*(.917+.516*a.h)*(.931+.523*scatter)
 out.strength=a.h*(.47+.53*sin(a.p+age*a.f))**2*ease(3.91,1.28,r)*(1.+.926*scatter)
 return out
}
export function ionWake(parent,rnd,mode,light){
 const points=Array.from({length:221},()=>({
   r:1.+(rnd()**1.7)*2.57,p:rnd(0,tau),a:rnd(-.94,.94),m:rnd(.34,1.13),
   d:rnd(.003,.033),f:rnd(1.41,6.71),t:rnd()**2,h:rnd(.38,1.17)
 }))
 const mat=new T.ShaderMaterial({depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true,vertexShader:`
    varying vec2 st;
    varying vec3 heat;
    varying float softness;
    void main(){
       vec4 p=modelViewMatrix*instanceMatrix[3];
       vec3 d=mat3(modelViewMatrix)*instanceMatrix[0].xyz;
       float z=max(1.,-p.z);
       vec2 v=d.xy+p.xy*d.z/z;
       float size=length(mat3(modelViewMatrix)*instanceMatrix[1].xyz);
       float life=length(instanceMatrix[2].xyz);
       float support=length(v);
       float coc=smoothstep(.002,.016,size/z);
       float fade=smoothstep(28.,211.,z)*(1.-.81*smoothstep(.009,.034,size/z));
       float stroke=.0112+.0109*life;
       float radius=min(.0091*z,max(.00027*z,size));
       float exposure=support*.00417/max(.01,radius);
       // A hot dust point cannot keep its static peak when laid across
       // multiple widths during a 90 degree exposure.
       float energy=inversesqrt(1.+.181*exposure*exposure);
       float sweep=smoothstep(.029,.136,support*.01666667/z);
       vec2 T=v/max(.00001,support),B=vec2(-T.y,T.x);
       st=uv;
       float lane=1.-uv.x;
       float bend=lane*lane*sign(instanceMatrix[1].y);
       float trail=min(.165*z,stroke*support);
       float a=2.1*radius*position.x-lane*trail;
       float b=(position.y*(1.37+.47*coc+.33*sweep)+bend*.57)*radius;
       p.xy+=a*T+b*B;
       softness=min(1.,coc+.561*sweep);
       heat=instanceColor*fade*energy*(1.-.467*coc);
       gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 heat;
      varying float softness;
      void main(){
        float x=st.x,side=abs(st.y-.5);
        float core=(x-.768)*5.47,d=side*(9.21-3.9*softness);
        float tail=exp(-pow(side*(13.4-6.*x),2.))*smoothstep(.006,.67,x)*(1.-smoothstep(.73,.989,x));
        float joint=exp(-core*core-d*d);
        float mist=exp(-.37*core*core-13.*side*side);
        float a=(.51*tail+.697*joint+.141*mist)*(1.-smoothstep(.884,.999,x));
        gl_FragColor=vec4(heat+joint*vec3(.92,.76,.7)*heat,clamp(a,.0,.986));
      }`
 })
 const plume=new T.InstancedMesh(new T.PlaneGeometry(2,2,13,1),mat,points.length)
 plume.frustumCulled=false;plume.renderOrder=6;parent.add(plume)
 plume.name='Ion wakes / '+mode
 const ink=new T.Color(),q=new T.Matrix4(),up=vec(),depth=vec(),out={p:vec(),v:vec()}
 plume.setColorAt(0,ink)
 plume.instanceMatrix.setUsage(T.DynamicDrawUsage);plume.instanceColor.setUsage(T.DynamicDrawUsage)
 const ambient=vec()
 return age=>{
   const J=flowJacobian(age,mode)
   for(let j=0;j<points.length;j++){
      const a=points[j]
      const {p,v,size,strength:k}=guide(a,age,mode,out)
      v.add(ambient.copy(p).applyMatrix3(J))
      // Store the signed velocity and two scalar channels in the instance
      // basis. Body-to-world scale and depth are applied in the vertex code.
      up.set(0,(mode<0?-1:1)*(a.a<-.566?-1:1)*size,0)
      depth.set(0,0,a.t)
      q.makeBasis(v,up,depth).setPosition(p)
      plume.setMatrixAt(j,q)
      ink.setRGB((light[0]+a.t*.63)*k,(light[1]+a.t*.62)*k,(light[2]+a.t*.48)*k)
      plume.setColorAt(j,ink)
   }
   plume.instanceMatrix.needsUpdate=plume.instanceColor.needsUpdate=true
 }
}
