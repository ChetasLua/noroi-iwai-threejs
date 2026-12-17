// Follow the complete instep off the abdomen. Check the separation from
// shins, wrap and hands in space as well as the apparent screen tangent.
import {strict as assert} from 'node:assert'
import {T,vec} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {gap,buffer,collect} from './envelope.mjs'
import {sun} from '../src/surface.js'
import {draping} from './weave.mjs'
import {heelPressure} from '../src/ryomen.js'
const show=process.argv.includes('--show')
const A=buffer(),B=buffer(),D=buffer(),L=buffer(),proj=buffer(),projB=buffer()
function screen(set,cloud,cam){
  set.n=0
  const p=vec()
  for(let i=0;i<cloud.n;i+=3){
     p.fromArray(cloud.v,i).project(cam);p.z=0;p.x*=960;p.y*=540
     set.add(p)
  }
  return set
}
let n=0,height=0
const min={},frame={},where={},axis=vec(154,-114,0),side=vec(125,0,0)
const low=(key,val,f)=>{
 if(!(min[key]<=val)){min[key]=val;where[key]=f}
 frame[key]=val
}
for(let f=5546;f<=5571;f++){
 for(let j=0;j<5;j++){
    const t=f/60+j/960
    sun.clock.value=t
    const {cast,cam}=evaluate(t)
    const a=cast.find(o=>o.id==='yuji'),b=cast.find(o=>o.id==='sukuna')
    for(const v of [a,b]){v.simulate(t);v.body.updateWorldMatrix(true,true)}
    const shoe=a.guides[0].foot
    collect(A,...shoe.children);screen(proj,A,cam)
    collect(B,b.chest.getObjectByName('Mantle / three bias passes'))
    low('sash',gap(A,B,axis),t*60)
    low('sashPx',gap(proj,screen(projB,B,cam),side),t*60)
    for(let i=0;i<2;i++){
      const g=b.guides[i]
      const [leg,shin]=draping(g)
      collect(D,leg,shin)
      low('leg'+i,gap(A,D,axis),t*60)
      low('legPx'+i,gap(proj,screen(projB,D,cam),side),t*60)
      g.sleeves?.cuff?.prepare()
      collect(L,g.palm.mesh,g.fore.children.find(m=>m.isMesh))
      low('hand'+i,gap(A,L,axis),t*60)
    }
    height=Math.max(height,heelPressure(t));n++
    if(show&&!j)console.log(f,...Object.values(frame).map(x=>Math.round(x)))
 }
}
console.log({n,height,min,where})
if(!show){
 assert.equal(n,130)
 for(const key of ['leg0','leg1','sash','hand0','hand1'])assert(min[key]>2,key+' clearance: '+min[key])
 for(const k of ['legPx0','legPx1','sashPx'])assert(min[k]>3,'Unintended projection on '+k+' at '+where[k])
 assert(height>9&&height<9.32)
}
