import {T,vec,point} from '../src/math.js'
import {arch,archLocal,site,seat,cue} from '../src/challenge.js'
import {wheel} from '../src/wheel.js'
import {evaluate} from './stage.mjs'
import {skin,meshGap} from './tangency.mjs'
import {sun} from '../src/surface.js'
const scene=new T.Scene(),demon=wheel(scene)
const xyz=p=>p.toArray().map(x=>+x.toFixed(5))
export function meet(dt,fit=false,extra=false){
 const t=cue+dt,base=seat.z
 demon.play(t,arch(t));scene.updateMatrixWorld(true)
 const rib=skin(demon.rib.children[0])
 const local=p=>xyz(demon.rib.worldToLocal(p.clone()))
 sun.clock.value=t
 function measure(z){
   seat.z=z
   const {cast:[a]}=evaluate(t)
   a.simulate(t);a.body.updateWorldMatrix(true,true)
   const g=a.guides[0],tip=point(g.palm.node,0,99,0)
   const hand=skin(g.palm.mesh)
   const {gap,type,from,to}=meshGap(hand,rib)
   const result={dt,z,err:tip.distanceTo(a.challenge.anchor),gap,type,from:local(from),to:local(to),world:xyz(to)}
   if(extra){
     const get=o=>o.children.filter(n=>n.isMesh)
     const beads=demon.body.children.filter(b=>b.name.startsWith('Obsidian ')).filter(b=>b.getWorldPosition(vec()).distanceTo(tip)<495)
     if(beads.length){
       const neck=skin(...beads.map(b=>get(b)[0]))
       result.necklace=meshGap(hand,neck).gap
       result.sleeve=meshGap(skin(...get(g.fore).filter(m=>m.visible)),neck).gap
     }
     result.carpus=meshGap(skin(...get(g.fore).filter(m=>m.visible)),rib).gap
   }
   return result
 }
 let row=measure(base)
 if(fit){
   let safe=46,low=-28
   for(let it=0;it<15;it++){
     const x=(low+safe)/2
     row=measure(x)
     if(row.gap<.056)low=x;else safe=x
   }
   row=measure(safe)
 }
 seat.z=base
 return row
}

// Restart at the same anchor and approach on the print's actual sampling
// lattice. The necklace, unlike the knuckle, remembers its previous poses.
export function windUp(){
 for(let i=4860;i<5056;i++){
   for(let j=0;j<5;j++){
     const t=i/60+j/960
     demon.play(t,arch(t))
   }
 }
}

