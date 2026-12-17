// Black Divine Dog, 33–39s. Two dolly takes and a cutaway.
// Distances are mm. Feet move in road space; time only drives the pace.
import {T,vec,PI,mix,cos,sin,ease,sat,jump,pulse,random,tau} from './math.js'
import {light} from './surface.js'
import {blue} from './effects.js'
import {radius as tread} from './kneel.js'
import {fall,shatter,angle,addCrash} from './cinder.js'
import {intercept} from './intercept.js'
import * as M from './motion.js'
import {perform} from './kata.js'
import {unit,span,rush,hit,launch,landing,lead,cut,accel,approach,phase0,phase1,feet,gate,
        rise,contactAt,gait,toeCenter} from './gait.js'

// Every paw strike as [time, weight]: the operator's rig takes a small
// downward jolt on each, heavier for the fore pair that brake the body.
const plants=feet.flatMap(leg=>[1,2,3,4,5,6,7].map(n=>[contactAt(leg,n),leg.rear?.6:1]))
  .filter(([c])=>c<launch).concat([[34.391,1]])
const thud=t=>plants.reduce((s,[c,w])=>s+w*M.impact(c,t,.045,.5),0)

export function travel(t){
  if(t<cut){
    let d=.5*accel*Math.max(0,t-lead)**2
    return {x:-4740+d-approach,y:-855,z:-16,yaw:PI/2,run:gate(33.883,34.56,t)*(.352+.648*gate(34.127,35.869,t)),cycles:phase0+d/span,leap:0}
  }
  // After the catch, shed forward momentum over the first 270 ms.
  let u=sat((t-hit)/.27)
  let d=rush*(Math.min(hit,t)-cut+.27*(u-u**3+.5*u**4))
  const leap=gate(launch-.055,launch+.209,t)*gate(landing,landing-.208,t)
  return {x:-4740+d,y:-855+rise(t),z:-16,yaw:PI/2,
    cycles:phase1+d/span,run:1-ease(hit,37.999,t),leap}
}

// Contact times are analytic, so seeking or changing render rate doesn't change
// splash trajectories. Instancing keeps all droplets and ripple edges in two draws.
function wetRoad(dog){
 const root=dog.root,points=[],r=random(44712)
 for(const leg of feet){
   const steps=[1,2,3,4].map(n=>contactAt(leg,n)).filter(t=>t<launch)
   if(!leg.rear&&leg.side<0)steps.unshift(34.391)
   for(const t of steps){
     const {x,z,cycles,run}=travel(t)
     const {path,width,rest,scale}=gait(t,cycles,run,0,true,leg)
     const offX=(width*leg.side+sin(.037*leg.side)*toeCenter*scale)*unit
     const offZ=(rest+path+cos(.037)*toeCenter*scale)*unit
     const drops=[],power=.43+.57*run
     for(let j=0;j<29;j++){
        const a=r(0,tau),v=r(175,1310)*power
        drops.push([sin(a)*v,cos(a)*v-r(0,620)*power,r(498,1752)*power,r(1.2,4.8)])
     }
     points.push({t,x:x+offZ,z:z-offX,drops})
   }
 }
 addCrash(points,r)
 const make=(geometry,opacity,count)=>{
    const m=new T.MeshBasicMaterial({color:0x91ddff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,opacity})
    const b=new T.InstancedMesh(geometry,m,count)
    b.frustumCulled=false;root.add(b)
    b.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return b
 }
 const drops=make(new T.IcosahedronGeometry(1,0),.83,512),ripples=make(new T.RingGeometry(.976,1,72),.38,32)
 const fade=new T.Color()
 ripples.setColorAt(0,fade)
 ripples.instanceColor.setUsage(T.DynamicDrawUsage)
 const mat=new T.Matrix4(),inv=new T.Matrix4(),dummy=new T.Object3D(),Y=vec(0,1,0)
 return t=>{
   root.updateWorldMatrix(true,false)
   inv.copy(root.matrixWorld).invert()
   drops.count=ripples.count=0
   const add=mesh=>{
      dummy.updateMatrix()
      mesh.setMatrixAt(mesh.count++,mat.multiplyMatrices(inv,dummy.matrix))
   }
   for(let o of points){
     const dt=t-o.t
     if(dt<0||dt>.52)continue
     dummy.position.set(o.x,-852,o.z)
     dummy.rotation.set(-Math.PI/2,0,0)
     for(let k=0;k<2;k++){
       const rad=61+dt*(599-117*k)
       dummy.scale.setScalar(rad)
       const life=.47-k*.092
       if(dt<life){
         const light=.91*gate(life,.063,dt)
         ripples.setColorAt(ripples.count,fade.setRGB(light,light,light))
         add(ripples)
       }
     }
     for(let [a,b,c,r] of o.drops){
       let h=dt*(c-4905*dt)
       if(h<=0)continue
       const vx=b,vz=-a
       dummy.position.set(o.x+vx*dt,-851+h,o.z+vz*dt)
       dummy.quaternion.setFromUnitVectors(Y,vec(vx,c-9810*dt,vz).normalize())
       let w=r*ease(.48,.223,dt)
       dummy.scale.set(w,w*2.21,w);add(drops)
     }
   }
   for(let m of [drops,ripples])m.instanceMatrix.needsUpdate=true
   ripples.instanceColor.needsUpdate=true
 }
}
// Rain shaken from the fur at the cushion of the impact. All fragments
// are born near the guard, integrate linear drag, and retain the wind's
// downstream component; unlike a lens sparkle these pass behind the arms.
function rainComb(dog){
 const parent=dog.root,pick=random(3982)
 const spray=Array.from({length:147},(_,j)=>{
    const a=pick(-PI,PI)
    const speed=pick(478,2831),s=sin(a)
    const thrust=j%4===0?.29:1
    return [pick(-.006,.077),pick(-63,45),pick(-46,41),pick(-44,51),
       410+thrust*speed*s-.493*speed,cos(a)*speed+449,330+pick(-1561,1924),
       pick(1.01,4.14),pick(.12,.341)]
 })
 const mat=new T.MeshBasicMaterial({color:0xcaf4ff,transparent:true,opacity:.731,blending:T.AdditiveBlending,depthWrite:false})
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mat,spray.length)
 drops.frustumCulled=false;drops.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const card=new T.Object3D(),world=new T.Matrix4(),local=new T.Matrix4(),Y=vec(0,1,0),v=vec(),c=new T.Color()
 drops.setColorAt(0,c)
 drops.instanceColor.setUsage(T.DynamicDrawUsage)
 parent.add(drops)
 return t=>{
    drops.count=0
    if(t<hit-.006||t>hit+.429)return
    parent.updateWorldMatrix(true,false)
    local.copy(parent.matrixWorld).invert()
    for(let i=0;i<spray.length;i++){
      const [delay,x,y,z,vx,vy,vz,r,life]=spray[i]
      const dt=t-hit-delay
      if(dt<=0||dt>life)continue
      const air=Math.exp(-2.7*dt),s=(1-air)/2.7
      const l=ease(0,.023,dt)*ease(life,life*.53,dt)
      card.position.set(878+x+delay*2420+s*vx,605+y-delay*826+s*vy-4905*dt*dt,-11+z+s*vz)
      v.set(vx*air,vy*air-9810*dt,vz*air)
      card.scale.set(r*l,(r+v.length()*.0039)*l,r*l)
      card.quaternion.setFromUnitVectors(Y,v.normalize())
      card.updateMatrix()
      const f=.48+.39*cos(31*dt+2.5*i)
      drops.setColorAt(drops.count,c.setRGB(.745*f,.95*f,f))
      drops.setMatrixAt(drops.count++,world.multiplyMatrices(local,card.matrix))
    }
    drops.instanceColor.needsUpdate=drops.instanceMatrix.needsUpdate=true
 }
}
export function pursuit(t,d){
 const {crew,actor,lens,mix:post,street,beam,contact,air}=d
 light('#aecfff','#9cb9ef','#82edff',1.04,t<cut?.66:-.66,.39,.65)
 street('night',.43);air.density=.146
 const dog=crew.dog,chase=t>=cut
 const {x,y,z,yaw,cycles,run,leap}=travel(t)
 if(t<38.633)dog.storm?.(t,null)
 dog.root.visible=true;dog.root.rotation.y=yaw;dog.root.position.set(x,y,z)
 post.outline=.306;post.bloom=.302
 const close=ease(33.21,36.23,t),brace=ease(hit-.096,hit+.164,t)
 const attack=gate(35.984,36.341,t)
 const growl=ease(33.398,34.116,t)*(.398+.51*close)+.452*pulse(t,34.173,.228)
 const roar=mix(growl,.623,attack)+.382*leap-.538*brace
 const drop=.816*pulse(t,37.115,.116)+.516*pulse(t,37.923,.139)
     +.458*ease(34.236,33.826,t)+.412*pulse(t,33.839,.172)
 dog.update(t,roar,run,{cycles,leap,drop,brace,traveling:true,gust:.64+run*.52,
    tilt:mix(-.164*ease(33.914,33.412,t)+.026*sin(t*5.44),-.142,attack)+.172*leap+.041*brace,
    turn:-.185*gate(34.438,33.494,t)-.054*attack+.046*brace})
 dog.splash??=wetRoad(dog)
 dog.splash(t)
 dog.impactSpray??=rainComb(dog)
 dog.impactSpray(t)
 if(!chase){
   const target=vec(x-187+212*close,mix(-154,91,close),z)
   target.lerp(dog.root.localToWorld(dog.aim.clone()),close*.549)
   target.y-=26*close
   const op=M.handheld(t,22,1.1+1.4*run),beat=thud(t)*(.3+.7*run)
   target.y-=12*beat
   lens(target,3479-2167*close-90*M.creep(33,36,t),PI/2-1.127+1.19*close+op.az,.021-.024*close+op.alt,-.098+.139*close+op.roll+.0022*beat,0,34.4)
   beam(dog.gazePoint(-1),.124+.054*pulse(t,34.14,.2),blue)
   // Catch the muzzle and leading teeth while preserving the distant
   // lights at full disc. The iris and the leading splash share focus.
   post.sharp-=44*close
   post.nearGate=.281+.534*close
   post.streak=.101+.033*close;post.expose=.163*jump(t,33,.081)
   return
 }
 light('#ffdbc4','#8b9ed5','#a1eaff',.959,-.66,.41,.47)
 const r=.528*ease(hit-.018,38.88,t)+.472*ease(hit-.031,37.949,t),arc=sin(r*PI),kick=jump(t,hit,.196)*ease(hit-.021,hit+.053,t)
 // Match both boots to the pavement before the hit. Release each foot
 // from the contact plane into the aerial pose, then catch the second landing.
 const recover=ease(38.623,38.94,t), push=ease(37.18,37.463,t)
 const base=1420,sole=-855+tread(0)
 const center=[base+(2328-base)*r,-79+636*arc-31*push-249*recover,-137]
 const pose=perform(t,[36,'guard'],[37.404,'block'],[37.532,'block'],[37.876,'hit'],[38.336,'thrown'],[38.95,'land'])
 // Move the return around the elbow, never through the shoulder.
 const swing=gate(37.454,37.932,t)
 pose[1][3]+=282*sin(swing*PI)
 pose[1][5]+=86*sin(swing*PI)
 const {u,legs,weight,brace:guard,drive,k:age}=fall(t,center,pose)
 const roll=-.39*arc*(1-u)
 const rotation=new T.Euler(0,-1.36,roll,'YXZ')
 const planted=pose.map((leg,i)=>{
   let s=i?1:-1,b=vec(leg[9]*s,leg[10],leg[11]).applyEuler(rotation).add(vec(...center))
   let heel=vec(base+(i?303:-243),sole,-137+s*141)
   b.lerp(heel,ease(37.678,hit-.007,t))
   b.y=Math.max(sole,b.y)
   b.lerp(vec(2328+(i?364:-272),sole,-137+s*161),recover)
   b.lerp(legs[i],u)
   const hip=vec(s*95,0,0).applyEuler(rotation).add(vec(...center))
   const reach=b.distanceTo(hip)
   if(reach>762)b.lerp(hip,1-(762+32*Math.tanh((reach-762)/32))/reach)
   // A transported knee normal preserves which side of the shin we
   // see when the aerial leg folds behind the pelvis.
   const axis=b.clone().sub(hip).applyQuaternion(new T.Quaternion().setFromEuler(rotation).invert()).normalize()
   const pole=vec(85*s,0,366).applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,-1,0),axis))
   leg[6]=95+s*pole.x;leg[7]=pole.y;leg[8]=pole.z
   return b
 })
 const snap=pulse(age,.083,.077)
 // A fighter's guard never freezes: bounce, sway and breath in the upper
 // body (the feet stay on their marks) until the block takes over.
 const life=M.idle(t,11),pre=1-ease(37.22,37.42,t)
 const lean=mix(.222+.062*push-.87*r+.81*recover,-.358-.291*guard+.732*drive+.139*weight,u)+.045*life.bounce*pre
 const foe=actor('sukuna',center,pose,
    {anger:.61+.36*guard,wind:1.65+.5*snap,joy:.26-.31*brace,fire:.46,x:1.24,y:-1.41+.93*push,shut:.81*kick+.792*snap,mouth:.327*kick+.332*snap+.093*guard},
    {yaw:-1.36,nod:.181-.164*push-.091*kick+.293*guard-.268*drive+.022*life.breath*pre,turn:.121+.206*kick+.153*guard-.104*drive+.05*life.sway*pre,twist:-.041*u+.124*guard-.178*drive+.06*life.shift*pre,lean,roll,hit:kick+.362*snap+.623*weight,hands:[0,0],planted})
 if(foe){
   for(let i=0;i<2;i++){
      const {foot,palm}=foe.guides[i]
      if(u>.006){
        if(i){
          // A shock shakes the unfocused fingers open; the forearm rotates
          // as the fist is drawn back only after the shoe takes a load.
          const loose=u*(.46+.443*snap-.263*weight)
          palm.node.rotateY(-.319*u-.206*drive)
          palm.node.rotateX(-.187*u+.228*guard-.143*drive)
          palm.flex(.979-.664*loose,0,1,{fan:1+.37*loose,3:[-.136*loose,-.201*loose,.142*loose]})
        }else{
          palm.node.rotateY(.209*u)
          palm.flex(.982-.194*snap,0)
        }
      }
      const fold=ease(hit+.041+i*.019,hit+.236+i*.041,t)*ease(38.81,38.613,t)
      const lift=Math.max(0,planted[i].y-sole)
      foot.rotateX(mix(Math.min(.00494*lift,fold*(i?.473:.941)),i?angle:0,u))
      foot.rotateZ((i?-.219:.174)*fold*(1-u))
   }
 }
 const impact=crew.interception=intercept(t,foe,dog)
 if(t<37.75){
   // Operator already moving at the cut, 3/4 from behind the dog; pushes in
   // as it leaves the road, is knocked back by the catch, then recovers.
   const pan=M.creep(36,37.723,t),follow=ease(36.813,37.55,t)
   const op=M.handheld(t,23,2+1.2*ease(hit,hit+.1,t)),beat=thud(t),jolt=M.impact(hit,t,.05,.3)
   const dolly=M.snap(37.02,37.42,t)
   lens([x+mix(514,506,follow)+813*sin(pan*PI)+60*jolt,-151+549*follow-10*beat+110*jolt,0],6685-3353*pan-430*dolly+330*jolt,
     -.43+.774*pan*pan+op.az,.061-.126*pan+op.alt-.012*jolt,.063-.179*pan+op.roll+.0025*beat+.045*jolt,9*kick+M.shake(t,[[launch,8],[hit,26]],.14),35.2)
   post.streak=.096+.095*leap
   const marker=impact?impact.nose.clone():vec(862,582,6)
   marker.x-=Math.max(0,t-hit)*722
   marker.y+=Math.max(0,t-hit)*792
   contact(marker,blue,t-hit,.621)
   if(t>=hit)post.streak*=.467
   post.sumi=.061*pulse(t,hit,.032)
 }else{
   let k=(t-38.633)/.367
   const op=M.handheld(t,25,2.4),land=M.impact(38.94,t,.05,.4)
   lens([2019+193*k,49-171*k-48*land,-117],3943+198*k-60*M.snap(38.633,38.8,t),-.284-.123*k+op.az,.131+op.alt-.006*land,.099-.063*k+op.roll-.012*land,3.4*(1-k)+3.1*weight+M.shake(t,[[38.94,9]],.12))
   if(foe)shatter(t,foe,d)
 }
}
