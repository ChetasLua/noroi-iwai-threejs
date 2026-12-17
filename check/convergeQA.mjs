import assert from 'node:assert/strict'
import {point,vec} from '../src/math.js'
import {samples} from '../src/shutter.js'
import {wellClearance} from '../src/converge.js'
import {evaluate} from './stage.mjs'
let count=0,clearance=1e5,maxAngle=0,maxArm=0,maxSpeed=0,contact=1e6,worst
const last=[null,null]
let disc=0,measures=0,peakDisc=0
for(let f=2880;f<3060;f++){
 const n=samples(f/60)
 for(let j=0;j<n;j++){
   const t=f/60+(n===5?.25:.168)*j/(60*(n-1))
   const {cast:[a],crew:{orbits},cam,mix}=evaluate(t)
   assert.ok(Number.isFinite(mix.sharp)&&mix.sharp>60)
   if(f>=3039){
      const z=-orbits.points[2].clone().applyMatrix4(cam.matrixWorldInverse).z,r=orbits.radii[2]
      assert.ok(z>1.04*r)
      const image=r*cam.projectionMatrix.elements[5]/Math.sqrt(z*z-r*r)
      if(!j){assert.ok(image>=disc,'Moving away: '+f);disc=image;measures++}
      peakDisc=Math.max(image,peakDisc)
   }
   const axis=vec()
   for(const [i,g] of a.guides.entries()){
      const {gap,spot}=wellClearance(g,orbits)
      if(gap<clearance){clearance=gap;worst=t}
      const wrist=point(g.palm.node,0,0,0),elbow=point(g.fore,0,0,0)
      const fingers=point(g.palm.node,0,100,0).sub(wrist)
      maxAngle=Math.max(maxAngle,fingers.angleTo(wrist.clone().sub(elbow))*180/Math.PI)
      maxArm=Math.max(maxArm,Math.abs(wrist.distanceTo(elbow)-284))
      const x=g.palm.mesh.geometry.attributes.position
      for(let k=0;k<x.count;k++){
        axis.fromBufferAttribute(x,k).applyMatrix4(g.palm.mesh.matrixWorld)
        contact=Math.min(contact,(i?1:-1)*axis.x)
      }
      if(!j){
        if(last[i])maxSpeed=Math.max(maxSpeed,wrist.distanceTo(last[i]))
        last[i]=wrist
      }
      ++count
   }
 }
}
assert.ok(measures===21&&peakDisc>.96)
console.log({measures,peakDisc,count,clearance,worst,maxAngle,maxArm,maxSpeed,contact})
assert.ok(count===2*(74*2+106*5)&&clearance>7&&maxAngle<36&&maxArm<.01&&maxSpeed<33&&contact>4)
