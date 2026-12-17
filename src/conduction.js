// The origin of a discharge is a bone, not the camera. Thin streamers
// split off the crests of six migrating roots. All branch roots share
// position with the parent *on the current subframe*. No white noise
// lookup uses a frame count, so shutter integration can see the motion.
import {T,vec,random,sat,sin,cos,PI,add,ease} from './math.js'
import {sun} from './surface.js'
const mat=new T.ShaderMaterial({
 uniforms:{tone:{value:vec()},strength:{value:0}},
 side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
 vertexShader:`
 attribute vec4 band;
 varying vec4 ch;
 void main(){
   ch=band;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec4 ch;uniform vec3 tone;uniform float strength;
 void main(){
   float f=abs(ch.x),a=max(fwidth(ch.x)*.71,.015);
   float w=.195+.11*ch.y;
   float edge=smoothstep(w-a,w+a,f);
   float fire=(1.-smoothstep(.36,.95,f))*edge;
   float fog=pow(max(1.-f,0.),2.);
   float hair=(1.-smoothstep(.04,.074+a,f))*ch.w;
   vec3 dark=vec3(.04,.007,.062);
   vec3 c=mix(dark,tone*1.15,edge);
   c+=.61*fire*tone+hair*vec3(1.175,.867,.762);
   c+=vec3(.18,.052,.037)*fire*ch.y;
   float alpha=clamp(fog*2.56+.54*fire+hair,0.,1.)*ch.z;
   gl_FragColor=vec4(c,alpha*strength);
 }`
})
export function storm(parent,seed){
 const rand=random(seed),g=new T.BufferGeometry(),material=mat.clone()
 const pts=[],indices=[],attr=[]
 function make(n,at,parent,root){
  const first=pts.length/3
  const nodes=Array.from({length:n+1},(_,i)=>{
   const id=pts.length/3
   if(i)indices.push(id-2,id-1,id,id,id-1,id+1)
   pts.push(0,0,0,0,0,0);attr.push(0,0,0,0,0,0,0,0)
   return {w:vec(),idx:id,turn:rand(-1,1),v:rand(-1,1),h:rand(-1,1)}
  })
  return {first,at,parent,root,n,nodes,t:rand(0,6.28),k:rand(.76,1.33),wax:rand(.72,1.31),dia:rand(.62,1.27),direction:rand()>.44?1:-1}
 }
 const list=[]
 for(let i=0;i<6;i++){
   const q=make(22,i)
   list.push(q)
   for(let j=0;j<3;j++)list.push(make(8,i,q,Math.floor(rand(3,17))))
 }
 const P=new T.Float32BufferAttribute(pts,3),A=new T.Float32BufferAttribute(attr,4)
 P.setUsage(T.DynamicDrawUsage);A.setUsage(T.DynamicDrawUsage);g.setIndex(indices)
 g.setAttribute('position',P);g.setAttribute('band',A)
 const mesh=add(parent,g,material)
 mesh.frustumCulled=false;mesh.renderOrder=5;mesh.name='Fist / split aether'
 const eye=vec(),side=vec(),path=vec(),hand=new T.Quaternion(),axis=vec()
 function run(cam,t,palm,tip,tone,wind,power){
  mesh.visible=Boolean(palm&&power>.001)
  if(!mesh.visible)return
  const tm=t-40
  palm.getWorldQuaternion(hand)
  material.uniforms.tone.value.copy(tone)
  material.uniforms.strength.value=sat(power*6.52)
  const intensity=.29+.71*wind
  for(const q of list){
   const {parent,root,at,n,nodes}=q
   const k=tm*q.k,theta=at*2.39996+q.t
   const open=.5+.5*sin(12.73*k+theta)
   const alive=.24+.76*ease(.056,.85,open)
   const thick=(parent?2.12:6.85)*q.dia*(.48+.67*wind)*(.69+.31*alive)
   const amp=q.wax*(.37+.63*open)*(.54+.46*intensity)
   const h0=theta+k*3.9
   for(let i=0;i<=n;i++){
    const {w,v,h,turn}=nodes[i]
    const u=i/n,b=sin(PI*u),spread=ease(0,.061,u)*(.17+.83*b)
    const crack=turn+sin(k*22+i*17.89)*.59
    if(!parent){
     const j=u*u
     const a=h0+q.direction*(3.12*u+.141*crack*b+sin(u*8.15-k*2.15)*.46)
     const r=37+u*(70+wind*73)+sin(k*5.-u*10.)*13+spread*(11.8+9.9*v+8.6*crack)
     const alt=16-119*u+29*cos(a*1.44+q.t)+spread*(19.5*h+5.4*sin(k*23.1+i*27))
     w.set(r*cos(a),alt,r*sin(a)).applyQuaternion(hand)
     w.x-=j*(82+224*wind)*q.wax
     w.y+=j*(77+117*wind)*cos(q.t)
     w.z-=j*79*sin(q.t)
    }else{
     const start=parent.nodes[root].w
     const shift=(.36+wind*.64)*q.k
     w.set((u*(114*cos(h0)-59)+spread*11.14*crack)*shift,
          (u*134*sin(h0)+spread*(10.8*h+3*crack))*shift,
          (u*71*cos(theta)+spread*16*v)*shift).add(start)
    }
   }
   for(let i=0;i<=n;i++){
    const {idx,w,h,turn}=nodes[i],u=i/n
    path.subVectors(nodes[Math.min(n,i+1)].w,nodes[Math.max(i-1,0)].w)
    eye.subVectors(cam.position,tip).sub(w).normalize()
    side.crossVectors(path,eye).normalize()
    const phase=k*19.2+theta-u*11
    const crest=Math.max(0,sin(phase))**4
    const profile=(.74+.19*sin(phase+.57)+.24*h+.28*crest)
    const width=thick*profile*(1-u**1.23)*(parent?1:.37+.84*ease(0,.32,u))*(1+.39*open)
    const c=alive*(1-ease(.58,1,u))*(parent?.93:.66+.34*ease(0,.2,u))
    const flash=sat(.243+1.48*crest+.41*turn+.36*wind)
    for(let j=0;j<2;j++){
      axis.copy(w).addScaledVector(side,(j*2-1)*width)
      P.setXYZ(idx+j,axis.x,axis.y,axis.z)
      A.setXYZW(idx+j,j*2-1,profile,c*(parent?amp:1),flash)
    }
   }
  }
  P.needsUpdate=A.needsUpdate=true
  sun.magnet.value.copy(tip)
  sun.nova.value.copy(tone).multiplyScalar(power*.913)
 }
 return {mesh,run}
}
