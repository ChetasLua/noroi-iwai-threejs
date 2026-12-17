import {T,Quilt,vec,sin,cos,ease,PI} from './math.js'
import {sampler} from './talons.js'
// A cold, sharp leading thread at each nail and a warmer afterglow
// peeling from it. History is sampled from the actual analytical trajectory.
export function wakes(parent){
 const mesh=new Quilt(),steps=47,knots=[],sample=sampler()
 for(let j=0;j<4;j++){
   mesh.patch(1,steps,(u,v)=>[vec(),[u,v,j,0]])
   knots.push(Array.from({length:steps+1},()=>vec()))
 }
 const opacity={value:0}
 const s=new T.ShaderMaterial({
   uniforms:{opacity},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     attribute vec4 tag;
     varying vec3 field;
     void main(){field=tag.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
     varying vec3 field;
     uniform float opacity;
     void main(){
       float v=field.y,f=field.x*2.-1.;
       float skew=f-.34*sin(7.*v+field.z)*v;
       float core=exp(-skew*skew*273.);
       float mid=exp(-skew*skew*31.);
       float lip=exp(-f*f*5.);
       float weave=smoothstep(.46,1.,cos(81.*v+.4*field.z));
       vec3 c=(core+.394*mid)*vec3(1.124,1.248,1.361);
       c+=vec3(.14,.33,1.)*lip*.747;
       c+=vec3(.98,.613,.176)*(.246+.366*weave)*exp(-59.*(f-.519)*(f-.519))*sin(3.14159*v);
       float a=(1.-v)*(1.-v)*(.63+.18*field.z)*opacity;
       gl_FragColor=vec4(c,a);
     }`
 })
 const o=mesh.mesh(parent,s)
 s.forceSinglePass=true;o.frustumCulled=false;o.renderOrder=4;o.name='Four severed threads'
 const pos=o.geometry.attributes.position
 const dir=vec(),u=vec(),n=vec(),ray=vec(),pt=vec()
 o.paint=(t,eye,arch,local)=>{
    o.visible=true
    opacity.value=ease(82.669,82.963,t)*ease(83.599,83.291,t)
    for(let k=0;k<=steps;k++){
      const when=t-k/steps*.211,opt=arch(when)
      const p=sample(when,opt,local(when,opt))
      for(let j=0;j<4;j++)knots[j][k].copy(p[j])
    }
    let idx=0
    for(let j=0;j<4;j++){
      const path=knots[j]
      for(let k=0;k<=steps;k++){
       const v=k/steps
       dir.subVectors(path[Math.min(steps,k+1)],path[Math.max(0,k-1)]).normalize()
       ray.subVectors(eye,path[k]).normalize()
       n.crossVectors(dir,ray).normalize()
       u.crossVectors(n,dir)
       const gust=v*v*(23*sin(j*2.19+8.37*v-16*t)+12*sin(18*v+j+13*t))
       for(let sign of [-1,1]){
        pt.copy(path[k]).addScaledVector(n,(sign*(17+39*sin(v*PI)+j*2.58)+gust))
        pt.addScaledVector(u,12*v*sin(8*v+11*t))
        pos.setXYZ(idx++,pt.x,pt.y,pt.z)
       }
      }
    }
    pos.needsUpdate=true
    return knots.map(k=>k[0])
 }
 return o
}
