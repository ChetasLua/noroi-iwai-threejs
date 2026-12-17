// CPU only. Geometry is measured on the film's own posed rigs and lens.
// contactQA checks the scored frames. Probe the intervals either side too:
// a wrist passing through the guard, then backing up, can ace a single frame.
import assert from 'node:assert/strict'
import {T,point,vec,sin,cos} from '../src/math.js'
import {character} from '../src/body.js'
import {A,B,exchange,guardOffset,offset,seats} from '../src/duel.js'
import {sole} from '../src/load.js'
import {radius,arc} from '../src/kneel.js'
const soleHeight=-855+radius(0)

const scene=new T.Scene(),cast=[character(scene,'yuji'),character(scene,'sukuna')]
const cam=new T.PerspectiveCamera(28,16/9,4,250000)
const noop=()=>{},fx={energy:{show:noop},twin:{show:noop},shards:{show:noop}}
let t,mark,ribbon
const d={cam,air:{},mix:{},fx,street:noop,flash:{show:noop},beam:noop,
 crew:{trail:{run(i,cam,time,id,p,width,gain){ribbon=Math.max(ribbon,gain)}}},
 actor(id,center,limbs,emotion,options){
  return cast[id==='yuji'?0:1].poseAt({...options,time:t,center,limbs,emotion})
 },
 lens(pos,dist,az=0,alt=0,roll=0,shake=0,fov=27){
  assert.equal(shake,0)
  cam.position.copy(pos).add(vec(dist*sin(az)*cos(alt),dist*sin(alt),dist*cos(az)*cos(alt)))
  cam.lookAt(pos);cam.rotateZ(roll);cam.fov=fov
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 },
 contact(p){mark=p}
}
function sample(time){
 t=time;mark=null;ribbon=0;d.mix={}
 exchange(t,d,t>=90)
}
import {skin,meshGap} from './tangency.mjs'
import {sun} from '../src/surface.js'
const fmt=x=>+x.toFixed(4)
const xyz=p=>p.toArray().map(fmt)
function screen(p){
 const q=p.clone().project(cam)
 return [Math.round((1+q.x)*1920),Math.round((1-q.y)*1080)]
}
function fore(g){
 g.sleeves?.cuff?.prepare()
 return g.fore.children.find(o=>o.isMesh)
}
function step(t){
 sun.clock.value=t
 sample(t)
 for(const a of cast)a.simulate(t)
 scene.updateMatrixWorld(true)
}
const list=[...A,...B]
export function contact(at,dt=0,solve=false,warm=false,extra=false){
 const cue=list.find(c=>c[0]===at)
 assert.ok(cue,'not a scored exchange: '+at)
 const [,s,kind,response]=cue
 const attacker=cast[s===1?0:1],victim=cast[s===1?1:0]
 const kick=kind==='spin'||kind==='kick',clash=response==='clash',block=response==='block'
 const i=kind==='cross'?1:0
 const moving=attacker.guides[i],guard=victim.guides[kind==='rise'?0:1]
 assert.notEqual(response,'slip')
 let target,baseline=block?guardOffset(at):offset(at)
 if(warm){
   const start=Math.floor(at*60)-30
   for(let f=start;f/60<at+dt;f++)for(let i=0;i<5;i++){
     const u=f/60+i/960
     if(u<at+dt)step(u)
   }
 }
 function measure(x){
   seats.set(at,x)
   step(at+dt)
   const witness=d.crew.contactWitness
   const half=clash?offset(at,dt)*.5:0
   const error=clash?Math.max(witness.tip.clone().add(vec(half,0,0)).distanceTo(witness.datum),
     witness.other.clone().add(vec(-half,0,0)).distanceTo(witness.datum)):witness.tip.distanceTo(witness.other)
   const foot=moving.foot
   const striker=kick?skin(...foot.children):skin(moving.palm.mesh)
   if(!target||clash){
     const mesh=clash?guard.palm.mesh:block?fore(guard):kind==='kick'?
         victim.chest.getObjectByName('Mantle / thorax'):victim.root.children.find(o=>o.material?.defines?.SKIN)
     target=skin(mesh)
   }
   const {gap,type,from,to}=meshGap(striker,target)
   const P=screen(from),Q=screen(to)
   const result={at,dt,kind,response,x:fmt(x),marker:fmt(error),mm:fmt(gap),type,P,Q,contact:xyz(to),
      local:xyz((block?guard.fore:kind==='kick'?victim.chest:victim.root).worldToLocal(to.clone()))}
   if(extra&&!solve){
     result.others={}
     for(const [i,g] of victim.guides.entries()){
       for(const [j,m] of [g.palm.mesh,fore(g)].entries()){
          if(block&&g===guard&&j||clash&&g===guard&&!j)continue
          result.others[(j?'fore':'palm')+i]=fmt(meshGap(striker,skin(m)).gap)
       }
     }
     if(kick){
       const v=vec(0,-1,0).applyQuaternion(moving.shin.quaternion).applyQuaternion(foot.quaternion.clone().invert())
       result.tilt=fmt(Math.acos(v.y)*180/Math.PI)
     }
   }
   return result
 }
 const first=measure(baseline)
 if(!solve)return first
 console.log('initial',JSON.stringify(first))
 let low=baseline,high=baseline,fit
 for(let j=1;j<=7;j++){
   const move=2**j
   if(first.mm>.05){
      low=baseline-move
      if(measure(low).mm<=.05)break
   }else{
      high=baseline+move
      if(measure(high).mm>=.05)break
   }
 }
 for(let j=0;j<17;j++){
   const middle=(low+high)/2
   fit=measure(middle)
   if(Math.abs(fit.mm-.05)<.0005)break
   if(fit.mm>.05)high=middle
   else low=middle
 }
 seats.set(at,baseline)
 return fit
}
export {A,B}
