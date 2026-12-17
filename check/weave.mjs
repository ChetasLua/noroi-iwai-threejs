// CPU mirror of tailor.js hingeField for a normal trouser panel.
// The local hinge and strain are evaluated after the pose has settled.
import {T,vec,sin,cos,tau,ease} from '../src/math.js'
import {skin,meshGap} from './tangency.mjs'
const H=x=>Math.exp(-x*x)
export function hem(o,above){
 const clone=o.clone(false)
 const g=clone.geometry=o.geometry.clone()
 const {position:rest,uv}=g.attributes,h=o.material.uniforms.hinge.value
 const {x,y,z,w:side}=h
 const v=vec()
 for(let j=0;j<rest.count;j++){
    v.fromBufferAttribute(rest,j)
    const angle=(uv.getX(j)-.5)*tau,c=cos(angle),s=sin(angle)
    const dist=above?300-v.y:v.y
    const push=z*ease(-.4,.87,s*x+c*y),sweep=(-s*y+c*x)*side
    const fold=sin(2*angle+.43*side)
    const d1=dist-40-21*sweep-12*fold,d2=dist-74+32*sweep-7*fold
    const r1=H(d1/11)-.83*H((d1+13)/8)
    const r2=H(d2/13)-.72*H((d2+15)/9)
    const r=(7.2*r1+6.8*r2)*(.28+.84*push)-8.4*push*H((dist-17)/41)
    rest.setXYZ(j,v.x+s*r,v.y,v.z+c*r)
 }
 clone.matrixAutoUpdate=clone.matrixWorldAutoUpdate=false
 clone.matrixWorld.copy(o.matrixWorld)
 return clone
}
export function draping(g){
 const a=hem(g.leg.children[0],true),b=hem(g.shin.children[0],false)
 return [a,b]
}
export function space(g){
 const knee=skin(...draping(g))
 g.sleeves.cuff.prepare()
 g.sleeves.cap.prepare()
 const regions=skin(g.arm.children[0],g.fore.children[0])
 return meshGap(regions,knee)
}

// Mirror the last operation of the leg vertex program once the free
// panels have met the road. No change to hands or cuffs above the patch.
export function pressedPanels(g){
 const p=vec(),panels=draping(g)
 for(const panel of panels){
    const points=panel.geometry.attributes.position
    const inv=panel.matrixWorld.clone().invert()
    for(let j=0;j<points.count;j++){
      p.fromBufferAttribute(points,j).applyMatrix4(panel.matrixWorld)
      const h=p.y+855
      if(h>=5)continue
      p.y=-855+.137+4.863*(Math.max(0,h+4.726)/9.726)**2
      p.applyMatrix4(inv)
      points.setXYZ(j,p.x,p.y,p.z)
    }
 }
 return panels
}
export function panelHeight(panels){
 const q=vec()
 let low=1e10
 for(const panel of panels){
    const p=panel.geometry.attributes.position
    for(let i=0;i<p.count;i++)low=Math.min(low,q.fromBufferAttribute(p,i).applyMatrix4(panel.matrixWorld).y+855)
 }
 return low
}
