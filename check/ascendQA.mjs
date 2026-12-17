import {evaluate} from './stage.mjs'
import {skin,meshGap} from './tangency.mjs'
import {vec,T,point} from '../src/math.js'
import {sole,survey} from '../src/load.js'
import assert from 'node:assert/strict'
import {samples} from '../src/shutter.js'
import {domain} from '../src/void.js'
let prev=[],worst=0,spin=0,gap=1e4,count=0,skinGap=1e4,span=0,ankle=0,below=0,palmUp=1
const disc=domain(new T.Scene())
let gapToLight=1e6
for(let f=3130;f<3240;f++){
 const n=samples(f/60)
 for(let j=0;j<n;j++){
  const t=(f+(n===5?.25:.168)*j/(n-1))/60
  const {cast:[a],cam,loc}=evaluate(t)
  a.simulate(t)
  a.body.updateMatrixWorld(true)
  count++
  const r=survey(a,cam)
  span=Math.max(span,r.err)
  const [right,left]=a.guides
  if(f<3155){
   // Imported mesh and moving wrist, one frozen pose at a time.
   const bare=skin(left.palm.mesh)
   skinGap=Math.min(skinGap,meshGap(bare,skin(right.fore.children[0])).gap,
     meshGap(bare,skin(right.arm.children[0])).gap)
  }
  for(const [i,{palm,shin,foot,fore}] of a.guides.entries()){
   const up=vec(0,1,0).applyQuaternion(palm.node.quaternion)
   worst=Math.max(worst,up.angleTo(palm.node.position.clone().sub(fore.position))*180/Math.PI)
   if(prev[i]&&!j)spin=Math.max(spin,palm.node.quaternion.angleTo(prev[i])*180/Math.PI)
   if(!j)prev[i]=palm.node.quaternion.clone()
   const q=vec(0,-1,0).applyQuaternion(shin.quaternion).applyQuaternion(foot.quaternion.clone().invert())
   ankle=Math.max(ankle,q.angleTo(vec(0,1,0))*180/Math.PI)
   const toe=sole(foot)
   gap=Math.min(gap,toe.y+855)
   if(f>=3190)below=Math.max(below,loc(toe)[1])
  }
  const palm=left.palm
  disc.update(t,cam,(t-52.165)/1.835,point(palm.node,0,91,-7))
  const {x,y,z}=disc.root.children[0].material.uniforms.lens.value
  if(f>3217)palmUp=Math.min(palmUp,vec(0,0,-1).transformDirection(palm.node.matrixWorld).y)
  const w=point(palm.node,0,72,0).project(cam)
  gapToLight=Math.min(gapToLight,Math.hypot(x-.5*cam.aspect*w.x,y-.5*w.y)-z)
 }
}
console.log({count,worst,spin,gap,skinGap,span,ankle,below,palmUp,gapToLight})
assert.ok(gap>10&&span<.01&&spin<9&&worst<61&&ankle<34&&below<1072&&skinGap>5)
assert.ok(gapToLight>.026&&palmUp>.51)
