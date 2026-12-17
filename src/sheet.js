// Thin water over asphalt, separate from free-falling rain. Schedules
// come from the posed outsole, not a root position or the shadow disk.
// [onset, centre x, centre z, impulse, drift x, source radius]
import {T,vec,add,group,tau,sin,cos,PI,random,ease,sat,Quilt} from './math.js'
import {rainstep} from './rainstep.js'
export const soles=[
 [47.305,371.868,-138.277,.47,862,78],
 [47.305,609.707,146.107,.43,523,56],
 [47.869,2691.849,146.314,1.09,488,65],
 [47.919,2458.868,-138.277,.881,162,96]
]
// Independently registered to the two takeoffs, rear and leading boot,
// then the four pads on the trailing hand, in the furnace light.
export const sparks=[
 [94.18,1003.868,-138.277,.62,1101,83],
 [94.18,1205.767,146.105,.79,845,78],
 [95.324,3919.662,77.28,1.186,756,73],
 [95.396,3462.868,-82.277,.929,263,119],
 [95.411,2962,-346,.516,-176,48]
]
// Entries 0..4: leading plant, collecting back toe, committed lead,
// recoil toe catch and recovery step. The counter lands after the lead.
export const closing=[
 [97.646,-1083.2256,136.1719,.48,562,59],
 [97.936,-1379.7379,-128.6303,.74,392,63],
 [98.144,-680.2256,136.1719,.896,381,74],
 [98.614,-965.7475,-128.6319,.806,411,61],
 [98.956,-266.2256,136.1719,.458,384,66],
 [97.717,1039.3684,-140.2771,.591,-593,76],
 [98.007,1283.3641,162.3139,.678,-463,58],
 [98.215,636.3684,-140.2771,.974,-497,83],
 [98.65021,1640.2416,162.2769,.734,589,66],
 [98.99221,992.3684,-140.2771,.557,342,75]
]
export function backwash(scene){
 const root=group(scene),R=random(0x4c128),gravity=9810
 root.name='Crown / spray and surface tension'
 const tracks=soles.concat(sparks,closing,rainstep).map(([start,x,z,power,wind,r,walk])=>{
   const lobes=Array.from({length:13},()=>R(.4,1.41))
   function crown(a,k){
     const l=a*13
     return lobes[Math.floor(l)%13]*(.62+.32*cos(tau*l)+.12*cos(91*tau*a+k))
   }
   const phase=R(0,tau)
   const jet=Array.from({length:134},(_,i)=>{
     const t=i/134,angle=t*tau+phase,dx=cos(angle),dz=sin(angle),q=crown(t,.81)
     const speed=R(231,1957)*(.49+.51*q)*Math.sqrt(power)
     return {dx,dz,vx:speed*dx+wind,vz:speed*dz,vy:R(463,2272)*(.61+.39*q)*power,
      size:R(1.17,4.87),delay:R(.002,.041),bright:R(.26,1.12),burst:R(.65,1.24)}
   })
   const q=new Quilt()
   q.patch(157,5,(a,h)=>{
      const angle=tau*a+phase,lift=crown(a,h*3)
      return [vec(cos(angle),h,sin(angle)),[lift,cos(angle)*.43+.51*sin(angle*7),a,h]]
   })
   const clock={value:0}
   const crownM=new T.ShaderMaterial({
     uniforms:{age:clock,force:{value:power},r:{value:r},wind:{value:wind}},
     side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
     vertexShader:`
       uniform float age,force,r,wind;attribute vec4 tag;varying vec4 w;
       void main(){
         w=tag;
         float h=position.y;
         float s=age*.91;
         float range=r+age*(371.+963.*h*(.91+.31*tag.y))*sqrt(force);
         float y=max(0.,(1734.*force*tag.x-4905.*s)*s)*h*h;
         vec3 local=vec3(position.x*range+wind*s,y+1.,position.z*(range-.34*r));
         gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
       }`,
     fragmentShader:`
       varying vec4 w;uniform float age,force;
       void main(){
         float foam=smoothstep(.909,.979,w.w);
         float screen=.58+.42*sin(611.*w.z-13.*w.w+8.*age);
         float holes=smoothstep(0.,.52,w.x+screen-w.w*.613);
         float life=smoothstep(.0,.029,age)*(1.-smoothstep(.047,.183,age));
         vec3 c=mix(vec3(.266,.264,.552),vec3(.616,.896,1.),screen);
         c+=vec3(.63,.34,.32)*foam;
         ${start>90?'c=mix(vec3(.157,.089,.208),vec3(.98,.439,.106),screen)+vec3(.779,.815,.951)*foam;':''}
         gl_FragColor=vec4(c,(.39*foam+.283)*life*holes*min(1.,w.x*1.6)*force);
       }`
   })
   const curtain=q.mesh(root,crownM)
   curtain.frustumCulled=false;curtain.position.set(x,-854,z);curtain.renderOrder=3
   return {start,x,z,wind,r,power,jet,clock,curtain,walk}
 })
 const mount=(geo,count)=>{
   const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
   const mesh=new T.InstancedMesh(geo,mat,count)
   mesh.setColorAt(0,new T.Color())
   mesh.frustumCulled=false;mesh.renderOrder=4
   mesh.instanceColor.setUsage(T.DynamicDrawUsage);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   root.add(mesh);return mesh
 }
 const drops=mount(new T.IcosahedronGeometry(1,0),tracks.length*134)
 const rings=mount(new T.RingGeometry(.976,1,89,1),tracks.length*3)
 const tint=new T.Color(),sprite=new T.Object3D(),axis=vec(0,1,0),v=vec()
 let glowing=false
 const put=(mesh,p,hot)=>{
   if(mesh.count>=mesh.instanceMatrix.count)throw Error('Spray capacity')
   sprite.updateMatrix()
   if(glowing)tint.setRGB(.979+hot*.48,.613+.257*hot,.381+.41*hot).multiplyScalar(p)
   else tint.setRGB(.528+hot*.41,.77-.158*hot,.973-.106*hot).multiplyScalar(p)
   mesh.setColorAt(mesh.count,tint)
   mesh.setMatrixAt(mesh.count++,sprite.matrix)
 }
 return {root,run(time){
   drops.count=rings.count=0;root.visible=false;glowing=time>90
   for(const {start,x,z,r,wind,power,jet,clock,curtain,walk} of tracks){
     const age=time-start
     curtain.visible=age>0&&age<.183
     if(age<0||age>.657)continue
     root.visible=true
     clock.value=age
     // The fine ripples from smaller steps refract the road in crossing.js.
     if(!walk)for(let i=0;i<3;i++){
       const k=age-.032*i
       if(k<=0)continue
       const life=ease(.66,.02,k)*ease(.0,.028,k)
       sprite.position.set(x+.055*wind*k,-852,z)
       sprite.rotation.set(-PI/2,0,0)
       const radius=r+(879-i*123)*k**.898
       sprite.scale.set(radius,radius-r*.34,1)
       put(rings,.347*power*life,cos(k*3.7))
     }
     for(const d of jet){
       const a=age-d.delay
       if(a<0)continue
       const h=a*(d.vy-.5*gravity*a)
       if(h<0)continue
       const path=(1-Math.exp(-a*3.2))/3.2
       sprite.position.set(x+path*d.vx+d.dx*r*d.burst,-853+h,z+d.vz*path+d.dz*.66*r*d.burst)
       v.set(d.vx*(1-3.2*path),d.vy-gravity*a,d.vz*(1-3.2*path))
       const speed=v.length(),size=d.size*ease(.6,.18,a)*ease(0,.017,a)*(walk?.58+.41*power:1)
       sprite.quaternion.setFromUnitVectors(axis,v.normalize())
       sprite.scale.set(size,size+speed*.00293,size)
       put(drops,d.bright*ease(.56,.194,a)*(walk?.597+.256*power:1),d.dx)
     }
   }
   for(const m of [drops,rings])if(m.count)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
   return [drops.count,rings.count]
 }}
}
