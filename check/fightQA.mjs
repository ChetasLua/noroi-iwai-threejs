// CPU only. Geometry is measured on the film's own posed rigs and lens.
// contactQA checks the scored frames. Probe the intervals either side too:
// a wrist passing through the guard, then backing up, can ace a single frame.
import assert from 'node:assert/strict'
import {T,point,vec,sin,cos} from '../src/math.js'
import {character} from '../src/body.js'
import {A,B,exchange,guardLine,guardOffset,offset,aimMark,bootContact} from '../src/duel.js'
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
const pos=node=>point(node,0,0,0)
const knuckle=g=>point(g.palm.node,0,99,0)
function pair(cue,delay,simulate=false){
 const [at,s,kind,response]=cue
 sample(at+delay)
 if(simulate)for(const role of cast)role.simulate(t)
 const actor=cast[s>0?0:1],other=cast[s>0?1:0]
 const hand=actor.guides[kind==='cross'?1:0],guard=other.guides[kind==='rise'?0:1]
 const tip=kind==='kick'||kind==='spin'?bootContact(hand.foot,kind):knuckle(hand)
 const atGuard=point(guard.fore,0,guardLine(at,kind),0).add(vec(-s*guardOffset(at,delay),0,0))
 const target=response==='block'?atGuard:response==='clash'?knuckle(guard):
  (kind==='kick'?point(other.chest,18,267,131):point(other.root,...aimMark(at))).add(vec(-s*offset(at,delay),0,0))
 if(response==='clash'){
    // Each side receives one half of the knuckle calibration.
    const half=offset(at,delay)*.5;tip.x+=half;target.x-=half
 }
 const head=pos(other.root),reach=s*(head.x-pos(other.body).x)
 return {tip,target,head,reach,elbow:pos(hand.fore)}
}

let contacts=0,locked=0,contactError=0,overshoot=0,inkDrift=0,peakTrail=0
let approach=Infinity,release=Infinity,slipGap=Infinity,footMargin=Infinity
let closeCoverage=Infinity,closeMarks=0
let blockYield=Infinity,bodyYield=Infinity,maxFlashStep=0
for(const cue of [...A,...B]){
 const [at,s,kind,response]=cue
 const anchor=pair(cue,0)
 // Test all four sole corners on the wide beats. The first outgoing
 // launch and the close three-punch combination are upper-body shots.
 if(at>=93&&at<=93.75){
   const marks=[anchor.tip,anchor.target,...cast.flatMap(a=>[
      point(a.root,0,142,0),point(a.root,0,-95,0),point(a.chest,0,240,0)])]
   for(const p of marks){
      const q=p.clone().project(cam)
      closeCoverage=Math.min(closeCoverage,(1-Math.abs(q.x))*960,(1-Math.abs(q.y))*540)
      closeMarks++
   }
 }else if(cue!==A.at(-1)){
  for(const a of cast)for(const g of a.guides)for(const x of [-48,48])for(const z of [-61,174]){
   footMargin=Math.min(footMargin,540*(1+point(g.foot,x,-74,z).project(cam).y))
  }
 }
 if(response==='slip'){
  for(let i=-48;i<=48;i++){
   const {head,tip,elbow}=pair(cue,i/240)
   const closest=new T.Line3(elbow,tip).closestPointToPoint(head,true,vec())
   slipGap=Math.min(slipGap,head.distanceTo(closest))
   if(Math.abs(i)<=24)assert.equal(mark,null,'false contact at '+t)
  }
  continue
 }
 contacts++
 let yielded=0,ink
 for(let i=-24;i<=36;i++){
  const {tip,target,reach}=pair(cue,i/240)
  if(i<=24)overshoot=Math.max(overshoot,(tip.x-target.x)*s)
  if(i===-12)approach=Math.min(approach,tip.distanceTo(target))
  if(i===19&&kind!=='clash')release=Math.min(release,tip.distanceTo(target))
  if(i>=0&&i<=3){
   // Exact impact through the last sub-exposure of a half-frame beat.
   assert.ok(mark,'missing contact at '+t)
   contactError=Math.max(contactError,mark.distanceTo(tip),target.distanceTo(tip))
   peakTrail=Math.max(peakTrail,ribbon)
   locked++
  }
  if(i>=0&&mark)inkDrift=Math.max(inkDrift,mark.distanceTo(anchor.tip))
  if(i>0)yielded=Math.max(yielded,reach-anchor.reach)
  if(i>=0&&i%4===0){
   const next=d.mix.sumi??0
   if(ink!==undefined)maxFlashStep=Math.max(maxFlashStep,Math.abs(next-ink))
   ink=next
  }
 }
 if(response==='block')blockYield=Math.min(blockYield,yielded)
 else if(response!=='clash')bodyYield=Math.min(bodyYield,yielded)
}

// A 90° shutter spans 1/240 s. Recheck all five exposure times on
// the first *displayed* frame, after hair, cloth and sleeve fitting.
let exposures=0,simulationError=0
for(const cue of [...A,...B]){
 if(cue[3]==='slip')continue
 const first=Math.ceil(cue[0]*60)/60
 for(let i=0;i<5;i++){
  const {tip,target}=pair(cue,first-cue[0]+i/960,true)
  simulationError=Math.max(simulationError,mark.distanceTo(tip),target.distanceTo(tip))
  for(const role of cast){
   assert.ok(role.hair.material.uniforms.palette.value.image.data.every(Number.isFinite))
   for(const piece of role.clothSim.pieces)
    assert.ok(piece.shape.geometry.attributes.position.array.every(Number.isFinite))
  }
  exposures++
 }
}

let pairs=0,unsupported=0,toeSlide=0,rolls=0,minFloor=1e9
// Exclude sprints, flight, and cutaways. Count supports on both actors,
// including the bystander during the two intentional airborne turns.
for(const [start,end] of [[40.5,45],[46.375,47.25],[91.5,94.125],[97.458,99]]){
 const previous=[]
 for(let i=0;i/120<end-start;i++){
  sample(start+i/120)
  for(const [a,actor] of cast.entries()){
   let grounded=false
   for(const [j,g] of actor.guides.entries()){
    const k=2*a+j
    const bottom=sole(g.foot)
    minFloor=Math.min(minFloor,bottom.y)
    if(Math.abs(bottom.y+855)>.0001){previous[k]=null;continue}
    grounded=true
    // When the tread rolls, compare the developed surface coordinate
    // instead of one rigid point that is no longer touching the street.
    const z=point(g.foot,0,0,1).sub(pos(g.foot)).normalize()
    const angle=-Math.asin(z.y)
    assert.ok(angle>-.00001&&angle<1.31)
    const toe=point(g.foot,0,-74,146)
    if(angle>1e-6){
      rolls++
      assert.ok(Math.abs(pos(g.foot).y-radius(angle)+855)<.0001)
      z.y=0;z.normalize()
      toe.copy(pos(g.foot)).addScaledVector(z,146-arc(angle));toe.y=soleHeight-74
    }
    if(previous[k])toeSlide=Math.max(toeSlide,previous[k].distanceTo(toe))
    previous[k]=toe
   }
   const dt=t-(t<80?42:91.5)
   if(!a&&dt>=-.53&&dt<=(t<80?.26:.146))continue
   pairs++
   if(!grounded)unsupported++
  }
 }
}
const results={contacts,locked,contactError,exposures,simulationError,overshoot,approach,release,slipGap,blockYield,bodyYield,
               peakTrail,inkDrift,maxFlashStep,footMargin,closeCoverage,closeMarks,pairs,unsupported,toeSlide,rolls,minFloor}
console.log('Duel transients: mm, 1080p pixels, normalized gains and counts')
console.log(Object.fromEntries(Object.entries(results).map(([k,x])=>[k,+x.toFixed(4)])))
assert.ok(Object.values(results).every(Number.isFinite))
assert.ok(contacts===14&&locked===56&&contactError<.001)
assert.ok(exposures===70&&simulationError<.001)
assert.ok(overshoot<.001&&approach>50&&release>45)
assert.ok(slipGap>165&&blockYield>50&&bodyYield>106)
assert.ok(peakTrail===0&&inkDrift<110&&maxFlashStep<.52)
assert.ok(minFloor>=-855.001&&rolls>22)
assert.equal(closeMarks,24)
assert.ok(closeCoverage>28)
assert.ok(footMargin>8&&pairs>2100&&unsupported===0&&toeSlide<.001)
