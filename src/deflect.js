// Moving contact spray. These are instanced, depth-tested particles in
// world space, not screen stickers. +Y is up, all distances in millimetres.
import {T,vec,group,sin,cos,tau,random,ease,mix} from './math.js'

export function squeeze(parent){
 const root=group(parent)
 root.name='Break / water and sparks'
 const geometry=new T.OctahedronGeometry(1)
 const material=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
    varying vec4 ray;
    void main(){
      ray=vec4(instanceColor,position.y);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
  fragmentShader:`
    varying vec4 ray;
    void main(){
      float hot=smoothstep(-.3,.8,ray.w);
      vec3 col=mix(ray.rgb,ray.rgb*(.89+.59*hot)+.205*dot(ray.rgb,vec3(.22,.68,.1))*hot,hot);
      gl_FragColor=vec4(col,.59+.33*hot);
    }`})
 const rays=new T.InstancedMesh(geometry,material,297)
 rays.frustumCulled=false
 rays.instanceMatrix.setUsage(T.DynamicDrawUsage)
 rays.setColorAt(0,new T.Color());rays.instanceColor.setUsage(T.DynamicDrawUsage)
 rays.renderOrder=3;root.add(rays)
 const r=random(1511994)
 const entries=Array.from({length:252},(_,j)=>{
   // The first population is water travelling across the guard. The
   // second is the longer-lived, coloured discharge, favouring travel.
   const cold=j%3!==1
   return {cold,n:r(-1,1),x:r(-.86,1),p:r(0,tau),fine:r(),
     delay:j<86?-r(.003,.009):r(.001,.054),width:r(1.05,6.27),stretch:r(1.09,3.31),
     speed:r(1451,6210),life:r(.092,.32),elongate:j<21?r(44,178):0}
 })
 const card=new T.Object3D(),v=vec(),y=vec(0,1,0),color=new T.Color()
 const submit=(width,span,strength,glow,cold)=>{
    card.quaternion.setFromUnitVectors(y,v.normalize())
    card.scale.set(width,span,width)
    card.updateMatrix()
    if(cold)color.setRGB(.412,.687,.921)
    else color.setRGB(.96*glow.x+.269,.953*glow.y+.141,.788*glow.z+.091)
    rays.setColorAt(rays.count,color.multiplyScalar(strength))
    rays.setMatrixAt(rays.count++,card.matrix)
 }
 return {root,wake(t,anchor,side,tone){
    // A miss carries silver water off the fist in one direction. There is
    // no spark, burst, impact mark or backwards impulse on the other actor.
    const dt=t+.034
    root.visible=true;rays.count=0
    for(let j=0;j<78;j++){
      const {x,p,n,speed,width,fine,life,delay}=entries[j+42]
      const a=dt-delay*.77
      if(a<=0||a>life*.68)continue
      const fade=ease(0,.017,a)*ease(life*.68,life*.24,a)
      const vx=side*(.75*speed+210),vy=x*481+193,vz=side*(410+370*cos(p))
      const flight=(1-Math.exp(-a*5))/5
      card.position.copy(anchor).addScaledVector(v.set(vx,vy,vz),flight)
      card.position.y+=25*sin(p)+n*19-4905*a*a
      card.position.z+=31*cos(p)
      v.multiplyScalar(1-5*flight);v.y-=9810*a
      submit(width*.51*fade,(3+speed*.0023)*fade,fade*(.24+.46*fine),tone,true)
    }
    rays.instanceMatrix.needsUpdate=rays.instanceColor.needsUpdate=true
 },show(id,t,anchor,side,tone,kind,large){
    root.visible=true;rays.count=0
    const salt=id*.431
    const life=large?1:.758
    const upward=kind==='rise',lateral=kind==='kick'||kind==='spin'
    for(let j=0;j<entries.length;j++){
       const {cold,n,x,p,fine,delay,width,stretch,speed,life:span,elongate}=entries[j]
       const dt=t-delay,end=span*life
       if(dt<=0||dt>=end)continue
       const a=salt+p,sy=sin(a),sz=cos(a)
       const edge=elongate!==0
       // Fragments sweep across the axis of load and disperse. The slow
       // component is drag-limited, whereas the hot cores decay rapidly.
       const normal=side*(x*(cold?.41:.716)+(cold?.124:.51))
       const v0=speed*(large?1.365:1)
       let vx=v0*normal,vy=v0*sy,vz=v0*sz
       if(upward){const tmp=vy;vy=.74*vx+.46*vy+.41*v0;vx=tmp*side*.819}
       if(lateral)vz+=.288*v0*side
       const drag=cold?4.32:7.48
       const speedRatio=Math.exp(-drag*dt),travel=(1-speedRatio)/drag
       v.set(vx*speedRatio,vy*speedRatio-9810*dt,vz*speedRatio)
       const burst=1-ease(.005,.092,dt)
       const k=ease(end,end*.36,dt)
       const length=width*stretch+v.length()*(cold?.00117:.002718)+elongate*burst
       card.position.copy(anchor).add(vec(vx,vy,vz).multiplyScalar(travel))
       card.position.y-=4905*dt*dt
       card.position.z+=n*23
       if(edge)card.position.addScaledVector(v,.77*length/Math.max(1,v.length()))
       const fade=k*(edge?.951+.31*burst:.426+.47*fine)*(edge?1:.71+.29*cos(p+39*dt))
       submit(k*width*(cold?.612:.919),length,fade,tone,cold&&!edge)
    }
    rays.instanceMatrix.needsUpdate=rays.instanceColor.needsUpdate=true
    return rays.count
 }}
}
