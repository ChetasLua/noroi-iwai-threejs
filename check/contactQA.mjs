import assert from 'node:assert/strict'
import {character} from '../src/body.js'
import {T,vec,point,sin,cos} from '../src/math.js'
import {exchange,A,B,smear,guardLine,guardOffset,offset,aimMark,bootContact} from '../src/duel.js'
import {radius} from '../src/kneel.js'
const soleHeight=-855+radius(0)
import {kata} from '../src/kata.js'

// Use the film's real rigs and lens math; omit only GPU draws and particles.
// Angles are in degrees; positions in mm; image coordinates are for 1920x1080.
const cuts=[39,39.6,45,46.375,47,48,90,94.45,96,96.711,97.458,99]
const scene=new T.Scene(),cast={yuji:character(scene,'yuji'),sukuna:character(scene,'sukuna')}
const noop=()=>{},cam=new T.PerspectiveCamera(28,16/9,4,250000)
const fx={energy:{show:noop},twin:{show:noop},shards:{show:noop}}
const onStage=new Set(),debug=process.argv.includes('--detail')
let t,mark
const d={cam,air:{},weather:{},crew:{trail:smear(scene)},mix:{},fx,street:noop,flash:{show:noop},beam:noop,
 lens(pos,dist,az=0,alt=0,roll=0,shake=0,fov=27){
  const target=pos.clone().add(vec((.47*sin(t*51)+.31*sin(t*27))*shake,(.51*cos(t*41+.23)+.31*cos(t*21))*shake,0))
  cam.position.copy(target).add(vec(dist*sin(az)*cos(alt),dist*sin(alt),dist*cos(az)*cos(alt)))
  cam.lookAt(target);cam.rotateZ(roll+shake/dist*.57*sin(36*t));cam.fov=fov
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 },
 actor(id,center,pose,emotion,options){
  onStage.add(id)
  return cast[id].poseAt({...options,time:t,center,limbs:typeof pose==='string'?kata[pose]:pose,emotion})
 },
 contact(p){mark=p}
}
function evaluate(time,plan){
 t=time;mark=null;onStage.clear()
 exchange(t,d,plan===B)
 const joints={},rolls={}
 for(const id of onStage){
  const a=cast[id]
  joints[id+'.head']=point(a.root,0,0,0)
  joints[id+'.hip']=point(a.body,0,0,0)
  for(const [i,g] of a.guides.entries()){
   joints[id+'.elbow'+i]=point(g.fore,0,0,0)
   joints[id+'.fist'+i]=point(g.palm.node,0,99,0)
   joints[id+'.knee'+i]=point(g.shin,0,0,0)
   joints[id+'.ankle'+i]=point(g.foot,0,0,0)
   for(const [bone,node] of Object.entries({palm:g.palm.node,arm:g.arm,leg:g.leg,shin:g.shin,boot:g.foot})){
    rolls[id+'.'+bone+i]=node.getWorldQuaternion(new T.Quaternion())
   }
  }
 }
 return {t,position:cam.position.clone(),q:cam.quaternion.clone(),shot:cuts.findIndex(c=>c>t),joints,rolls}
}
function surfaceError(event){
 const [,s,kind,react]=event
 if(react==='slip'){assert.equal(mark,null);return 0}
 const f=cast[s>0?'yuji':'sukuna'],v=cast[s>0?'sukuna':'yuji'],i=kind==='cross'?1:0
 const tip=['kick','spin'].includes(kind)?bootContact(f.guides[0].foot,kind):point(f.guides[i].palm.node,0,99,0)
 const guard=v.guides[kind==='rise'?0:1].fore
 const surface=react==='clash'?point(v.guides[1].palm.node,0,99,0):
  react==='block'?point(guard,0,guardLine(event[0],kind),0).add(vec(-s*guardOffset(event[0],t-event[0]),0,0)):
  (kind==='kick'?point(v.chest,18,267,131):point(v.root,...aimMark(event[0]))).add(vec(-s*offset(event[0],t-event[0]),0,0))
 if(react==='clash'){
    const half=offset(event[0],t-event[0])*.5
    return Math.max(mark.distanceTo(tip.add(vec(half,0,0))),mark.distanceTo(surface.add(vec(-half,0,0))))
 }
 return Math.max(mark.distanceTo(tip),surface.distanceTo(tip))
}
const metrics={}
function measure(name,value,joint=''){
 assert.ok(Number.isFinite(value),name+' at '+t)
 ;(metrics[name]??=[]).push({value,t,joint})
}
let floor=Infinity,minCam=Infinity,standing=0
const baseline=new Map()
for(const plan of [A,B]){
 const start=plan===A?39:90
 let prev=null,older=null
 for(let frame=0;frame<9*60;frame++){
  const now=evaluate(start+frame/60,plan)
  baseline.set(Math.round(t*60),now)
  const event=plan.find(e=>Math.ceil(e[0]*60)===Math.round(t*60))
  if(event)measure('firstSample',surfaceError(event),event[2])
  for(const ribbon of d.crew.trail.root.children){
   if(ribbon.visible)assert.ok(ribbon.geometry.attributes.position.array.every(Number.isFinite),'ribbon at '+t)
  }
  for(const id of onStage){
   const a=cast[id]
   for(const g of a.guides)floor=Math.min(floor,point(g.foot,0,-74,51).y)
   for(const p of [now.joints[id+'.head'],point(a.chest,0,350,0),now.joints[id+'.hip']])
    minCam=Math.min(minCam,p.distanceTo(cam.position))
  }
  const pixels={}
  for(const [name,p] of Object.entries(now.joints)){
   const image=p.clone().project(cam)
   pixels[name]=vec(960*image.x,540*image.y,0)
   if(event&&name.endsWith('head'))assert.ok(Math.abs(image.x)<.94&&Math.abs(image.y)<.87,'head outside image at '+t)
  }
  now.pixels=pixels
  const earlier=baseline.get(Math.round(t*60)-8)
  if(earlier?.shot===now.shot){
   for(const id of onStage){
    const moved=Object.keys(now.joints).filter(name=>name.startsWith(id)).some(name=>now.joints[name].distanceTo(earlier.joints[name])>.25)
    assert.ok(moved,'actor held motionless for 8 frames: '+id+' at '+t)
   }
  }
  if(prev?.shot===now.shot){
   for(const [name,q] of Object.entries(now.rolls)){
    measure('jointAngle',q.angleTo(prev.rolls[name])*180/Math.PI,name)
   }
   measure('lensStep',now.position.distanceTo(prev.position))
   measure('lensAngle',now.q.angleTo(prev.q)*180/Math.PI)
   if(older?.shot===now.shot)measure('lensAccel',now.position.clone().sub(prev.position).sub(prev.position).add(older.position).length())
   for(const [name,p] of Object.entries(now.joints)){
    const prevJoint=prev.joints[name],diff=p.distanceTo(prevJoint)
    const type=name.split('.')[1].replace(/[01]/,'')
    measure(type+'Step',diff,name)
    if(type==='ankle'&&Math.abs(p.y-soleHeight)<.0001&&Math.abs(prevJoint.y-soleHeight)<.0001){
     measure('plantDrift',diff,name)
     if(name.startsWith('yuji')&&t<start+1.2)standing++
    }
    if(older?.shot!==now.shot)continue
    const accel=p.clone().sub(prevJoint).sub(prevJoint).add(older.joints[name]).length()
    measure('jointAccel',accel,name)
    if(type==='head'||type==='hip')measure('trunkAccel',accel,name)
    if([now,prev,older].some(frame=>Math.abs(frame.pixels[name].x)>960||Math.abs(frame.pixels[name].y)>540))continue
    measure('imageAccel',pixels[name].clone().sub(prev.pixels[name]).sub(prev.pixels[name]).add(older.pixels[name]).length(),name)
   }
  }
  older=prev;prev=now
 }
}
// Exact hit times include half frames (e.g. 91.875 s). Test independently of
// the first displayed frame, and compare repeated poses sampled at 120 Hz.
for(const plan of [A,B]){
 const start=plan===A?39:90
 for(let sample=0;sample<9*120;sample++){
  const now=evaluate(start+sample/120,plan)
  const event=plan.find(e=>e[0]===t)
  if(event)measure('exactContact',surfaceError(event),event[2])
  if(sample%2)continue
  const saved=baseline.get(Math.round(t*60))
  for(const [name,p] of Object.entries(now.joints))measure('rateDrift',p.distanceTo(saved.joints[name]),name)
 }
}
// Probe both sides of each former nearest-cue swap, and the end of each
// sprint, at subframe resolution. An actual discontinuity persists as dt -> 0.
for(const plan of [A,B]){
 const seams=[plan[0][0]-.25,...plan.map(c=>c[0])]
 for(let i=1;i<plan.length-1;i++)seams.push((plan[i-1][0]+plan[i][0])/2)
 for(const seam of seams){
  const l=evaluate(seam-.00001,plan),r=evaluate(seam+.00001,plan)
  measure('seamGap',l.position.distanceTo(r.position),'lens')
  for(const [name,p] of Object.entries(l.joints))measure('seamGap',p.distanceTo(r.joints[name]),name)
 }
}
for(const [key,items] of Object.entries(metrics)){
 items.sort((a,b)=>b.value-a.value)
 const peak=items[0],p99=items[Math.floor(items.length*.01)],rms=Math.sqrt(items.reduce((s,o)=>s+o.value**2,0)/items.length)
 console.log(key.padEnd(15),'max',peak.value.toFixed(3),'at',peak.t.toFixed(4),peak.joint,'p99',p99.value.toFixed(3),'RMS',rms.toFixed(3))
 if(debug)console.log(items.slice(0,10).map(x=>x.t.toFixed(3)+':'+x.value.toFixed(2)+' '+x.joint).join('  '))
}
console.log('Sprint ground pairs',standing,'minimum sole Y',floor.toFixed(4),'minimum lens clearance to head/chest/hip centres',minCam.toFixed(1))
assert.ok(standing>=20&&floor>=-855.01&&minCam>365)
assert.equal(metrics.exactContact.length,A.length+B.length)
assert.equal(metrics.firstSample.length,A.length+B.length)
const caps={exactContact:1,firstSample:1,rateDrift:.001,seamGap:.5,plantDrift:.001,
 lensAngle:2.25,lensStep:140,jointAngle:40,jointAccel:135,trunkAccel:45,imageAccel:85}
for(const [key,limit] of Object.entries(caps)){
 const peak=metrics[key][0]
 assert.ok(peak.value<limit,key+' exceeded '+limit+' at '+peak.t+' '+peak.joint)
}
