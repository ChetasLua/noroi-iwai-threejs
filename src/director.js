import {T,vec,v,ease,sat,sin,cos,group,point,tau} from './math.js'
import {sun,light} from './surface.js'
import {character} from './body.js'
import {kata} from './kata.js'
import {skyfield} from './sky.js'
import {finish} from './finish.js'
import {effects,blue} from './effects.js'
import {crossing} from './crossing.js'
import {glyph,blackFlash} from './sumi.js'
import {wheel} from './wheel.js'
import {morpho} from './wings.js'
import {departments} from './departments.js'
import {frameGate} from './gate.js'
import {shutter,crossesCut,exposureSamples,exposureOpen} from './shutter.js'
import {locations} from './world.js'
import {sole} from './load.js'
import {press} from './daylight.js'
import {silver} from './silver.js'
import {runoff} from './runoff.js'
import {closeSnow,maskBody} from './snowloss.js'
import {shoal} from './blown.js'
import {sequence} from './sequence.js'

const batch=location.search.includes('render')
const gl=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:batch,powerPreference:'high-performance'})
gl.debug.onShaderError=(g,p,v,f)=>{throw Error('Program error: '+g.getProgramInfoLog(p)+g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
document.body.append(gl.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(28,16/9,4,250000)
const post=finish(gl),sky=skyfield(gl,scene),props=group(scene),fx=effects(props,sky)
const mirrorLenses=silver(gl,scene,sky)
const city=crossing(scene,gl,cam)
const title=glyph(props),flash=blackFlash(props),demon=wheel(props),wing=morpho(props)
const crew=departments({scene,cam,gl,props,sky})
const stage=locations(scene,cam)
const roles=new Map()
const ids=['gojo','yuji','megumi','nobara','nanami','sukuna','utahime']
let t=0,mix={},air={},weather={},street=null,seal=0,cast=[],size=0,split=false
function get(id){
 if(!roles.has(id)){
  let a=character(scene,id)
  a.body.visible=false
  crew.dress?.(a)
  if(id==='sukuna')maskBody(a)
  roles.set(id,a)
 }
 return roles.get(id)
}
function actor(id,center=[0,0,0],pose='rest',face={},options={}){
 const a=get(id),s=ids.indexOf(id)*2.3
 const settings={center,limbs:typeof pose==='string'?kata[pose]:pose,hands:[4,4],
   lean:.006*sin(2.6*t+s),nod:.009*sin(2.37*t+s),...options,
   time:t,emotion:{wind:.4,y:.21*sin(4*t+s),x:.23*sin(5.2*t+s),...face}}
 if(!settings.limbs)throw Error('No pose '+pose)
 a.poseAt(settings)
 cast.push(a)
 return a
}
function lens(p,d,az=0,alt=0,roll=0,shake=0,fov=27){
 p=v(p).clone().add(vec((.47*sin(t*51)+.31*sin(t*27))*shake,(.51*cos(t*41+.23)+.31*cos(t*21))*shake,0))
 cam.position.copy(p).add(vec(d*sin(az)*cos(alt),d*sin(alt),d*cos(az)*cos(alt)))
 cam.lookAt(p);cam.rotateZ(roll+shake/d*.57*sin(36*t))
 cam.near=sat(d*.004,1.4,38);cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 mix.near=cam.near;mix.sharp=d-(d<210?0:29);mix.aperture=.87*(1.-ease(741,4810,d))+.095*ease(6100,3200,d)
}
function project(p){let q=v(p).clone().project(cam);return [(1+q.x)*.5,(1+q.y)*.5]}
function beam(p,power=1,c=blue){mix.beam=vec(...project(p),power);mix.focus=project(p);mix.tint=c}
function contact(marker,c,dt,r=1,amplitude=1,p=marker,discharge=false){
 if(dt<0||dt>.429)return
 let life=sat(dt/.42)
 flash.show(cam,p,life,(451+life*626)*r*amplitude**.48,c,amplitude,discharge?-.51:0)
 fx.energy.show(cam,t,p,{r:45*(1-life)*amplitude,rad:(114+life*804)*r*amplitude**.25,explode:life,power:(discharge?.34:.478)*(1-life)**2*amplitude,flow:.03,color:c,discharge})
 mix.streak=(discharge?.223:.63)*(1-life)**2*amplitude**1.31
 mix.focus=project(p)
 mix.lens=.74*(1-life)*amplitude
 beam(p,.73*(1-life)**2*amplitude,c)
}
function reset(){
 for(const a of roles.values())a.body.visible=false
 title.root.visible=flash.root.visible=demon.actor.visible=wing.root.visible=city.root.visible=false
 crew.reset()
 if(crew.soot)crew.soot.visible=false
 if(crew.blessing)crew.blessing.visible=false
 if(crew.silkFlame)crew.silkFlame.visible=false
 if(crew.emberSeed)crew.emberSeed.visible=false
 if(crew.emberWake)crew.emberWake.visible=false
 if(crew.breaker)crew.breaker.visible=false
 if(crew.riseMist)crew.riseMist.visible=false
 if(crew.crescents)crew.crescents.visible=false
 if(crew.whorl)crew.whorl.visible=false
 if(crew.remains)crew.remains.visible=false
 if(crew.weight)crew.weight.visible=false
 if(crew.skid)crew.skid.visible=false
 if(crew.strikeHalo)crew.strikeHalo.visible=false
 if(crew.pressureWake)crew.pressureWake.visible=false
 if(crew.rupture)crew.rupture.visible=false
 fx.reset();sun.wellA.value.w=sun.wellB.value.w=sun.wellC.value.w=0;sun.clock.value=t;sun.dust.value=0;sun.insect.value.set(0,0,0,0)
 light('#fff4ef','#efdafa','#dbf0ff',1)
 mix={bloom:.295};air={density:0};street=null;seal=0;cast=[]
 weather={weather:0,heat:0,twilight:0,floor:-856,city:false}
 sky.params.ball.value.setScalar(0)
}
function drawStreet(mode='night',dark=0){
 street=mode;seal=dark
 weather.weather=mode==='snow'?.25:mode==='dusk'?.21:1
 weather.heat=mode==='fire'?1:mode==='ruin'?.224:.03
 weather.twilight=mode==='dusk'?1:0
}
function prepare(tick,warm=false){
 t=tick;reset()
 sequence(t,{scene,cam,gl,register:(...a)=>cast.push(...a),fx,crew,actor,get,lens,beam,project,title,flash,demon,wing,mix,air,weather,street:drawStreet,contact})
 sun.setLight.value.set(crew.place==='road'?(t<12?.96:.43):crew.place==='sunset'?.61:0,
      street==='fire'?1:street==='ruin'?.386:0,street==='snow'?1:0)
 sun.cheekLoad.value=press(t)
 for(let a of cast)a.simulate(t)
 if(t>=99&&t<102)closeSnow(t,crew,scene,cast[1])
 if((t>=71.048&&t<71.47)||crew.runoff){
   crew.runoff??=runoff(scene)
   crew.runoff(t,cast[0])
 }
 if(t>=63&&t<66)shoal({gl,crew,scene},cast[0],sun.dust.value)
 if(!Number.isFinite(cam.matrixWorld.elements[14]))throw Error('camera '+t)
 if(warm)return
 sky.frame(cam,weather)
 city.root.visible=!!street
 crew.before?.(t,cast)
 if(street){
   const suspended=(t>=39&&t<45)||(t>=90&&t<94.45)
   const shadows=cast.filter(a=>a.body.visible).map(a=>{
     if(suspended){
       // The theatrical air chamber doesn't lift a little black island
       // with it. Let the key's projected shadow spread as contact drops.
       const p=point(a.chest,0,279,0),hip=point(a.pelvis,0,0,0)
       const h=Math.max(0,Math.min(...a.guides.map(g=>sole(g.foot).y))+855)
       const sign=street==='fire'?-1:1
       const x=.39*p.x+.61*hip.x+.253*sign*h,z=.39*p.z+.61*hip.z+.339*h
       return [x,z,301+.289*h,5,sign,0,h]
     }
     return [a.body.position.x,a.body.position.z,
      Math.max(63,281-a.body.position.y*.217)*(t>=55.917&&t<57?a.body.scale.x:1)]
   })
   const dog=crew.dog
   if(dog.root.visible){
     const belly=point(dog.head,0,-1,-3.1)
     shadows.push([belly.x,belly.z,Math.max(214,616-(dog.root.position.y+855)*.44)])
     for(const {foot} of dog.torso.stance){
       const p=point(foot,0,-.276,.1)
       if(p.y< -739)shadows.push([p.x,p.z,155*ease(-739,-855,p.y),1])
     }
   }
   for(const a of cast)if(a.body.visible&&!(t>=99.773&&t<102&&a.id==='sukuna'))for(const {foot} of a.guides){
      const p=point(foot,0,-74,45),b=sole(foot)
      if(b.y< -707&&shadows.length<8){
        const f=point(foot,0,-74,145).sub(p)
        const len=Math.max(.01,Math.hypot(f.x,f.z))
        const toe=ease(1,31,p.y-b.y)
        p.lerp(b,.89*toe)
        shadows.push([p.x,p.z,114*ease(-707,-851,b.y),2,f.x/len,f.z/len,Math.max(0,b.y+855),toe])
      }
   }
   for(const a of cast){
      if(a.rally?.t===t&&shadows.length<8){
         const {tip}=a.rally
         const h=Math.max(0,tip.y+855)
         if(h<180)shadows.push([tip.x,tip.z,72*(1.-.93*ease(0,180,h)),4,1,0,h])
      }
      if(a.kneel?.t===t&&shadows.length<8){
         const knee=a.kneel.q
         const h=Math.max(0,knee.y+783.5)
         if(h<246)shadows.push([knee.x,knee.z,121*(1.-.941*ease(0,246,h)),4,1,0,h])
      }
   }
   if(demon.actor.visible&&t>=80.61&&t<86.123)for(const foot of demon.soles){
      const p=point(foot,0,0,126),axis=point(foot,0,0,261).sub(p).normalize()
      const h=p.y+855
      if(h>=-.001&&h<1451&&shadows.length<8)shadows.push([p.x,p.z,256,3,axis.x,axis.z,Math.max(0,h)])
   }
   const reflect=cast.map(a=>a.body)
   if(crew.cube.root.visible)reflect.push(crew.cube.root)
   if(crew.binary.root.visible)reflect.push(crew.binary.root)
   if(dog.root.visible)reflect.push(dog.root)
   if(demon.actor.visible&&(t<79.7||t>=80.939))reflect.push(demon.actor)
   city.update(t,street,shadows,seal,t<32.9||t>=39,reflect)
 }
 stage(t,{cam,cast,mirrorMap:city.mirrorMap,place:crew.place,street,air,weather,seal,actors:crew.nap.root.visible?crew.nap.contacts:cast.map(a=>[a.body.position.x,a.body.position.z,287])})
 if(roles.get('nanami')?.body.visible)mirrorLenses(t,roles.get('nanami'),cam,weather)
 if(air.density>0)fx.motes.play(cam,t,air)
 const bodies=cast.map(a=>a.body)
 if(crew.dog.root.visible)bodies.push(crew.dog.root)
 if(demon.actor.visible)bodies.push(demon.actor)
 if(crew.nap.root.visible)bodies.push(crew.nap.root)
 post.actors(cam,bodies,mix.sharp,street,crew.place,sun.L.value)
}
function expose(tick,target){
 if(tick!==t)throw Error('Exposure time mismatch')
 const empty=mix.empty??0
 if(empty>0&&empty<1){
   const performer=cast[0].body
   performer.visible=false
   try{post.begin();gl.render(scene,cam);post.print(t,mix,post.clean())}
   finally{performer.visible=true}
 }
 post.begin();gl.render(scene,cam);post.print(t,mix,target,empty<1?empty:0)
}
function draw(tick,target=null){
 prepare(tick);expose(tick,target)
}
function resize(w){
 size=w;gl.setSize(w,w*9/16,false);post.resize(w,w*9/16);return gl.domElement
}
const capture=shutter(gl,draw)
const view=()=>({cam,cast,crew,t,wing,demon,mix,flash,fx})
const gate=frameGate({gl,post,stage:prepare,expose,shutter:capture,view})
function warmFrame(i){
 const t=i/60,n=exposureSamples(t),span=exposureOpen(t)/60
 prepare(t,true)
 if(!crossesCut(t,t+span))for(let j=1;j<n;j++)prepare(t+span*j/(n-1),true)
}
window.film={draw,gl,resize,capture,gate,warm:t=>prepare(t,true),warmFrame}
if(!batch){
 resize(sat(Math.ceil(innerWidth/32)*32,896,1920));draw(.82)
 const track=new Audio('./Noroi.wav')
 let current=0,base=0,loop=0,play=false
 function frame(){
  if(!play)return
  current=track.readyState>1&&!track.paused?track.currentTime:performance.now()/1000-base
  if(current>=119.967){track.pause();current=0;play=false;draw(.82);return}
  draw(current);loop=requestAnimationFrame(frame)
 }
 function toggle(){
  play=!play
  if(!play){cancelAnimationFrame(loop);track.pause();return}
  base=performance.now()/1000-current;track.currentTime=current;track.play().catch(()=>{})
  frame()
 }
 gl.domElement.onclick=toggle
 onkeydown=e=>{
   if(e.key===' ')toggle()
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    current=sat(current+(e.key==='ArrowLeft'?-1:1)*2,0,119.96)
    base=performance.now()/1000-current
    track.currentTime=current;draw(current)
   }
 }
}
