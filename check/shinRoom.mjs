// A spinning heel can clear the opponent's boot and still catch a knee
// for just a few milliseconds. Use the shaped panels after dressing.
import {evaluate} from './stage.mjs'
import {section} from './wingspan.mjs'
import {gap} from './envelope.mjs'
import {meshGap} from './tangency.mjs'
import {vec,point} from '../src/math.js'
import {pressedPanels} from './weave.mjs'
import {sun} from '../src/surface.js'
const axis=vec(311,10,10)
const limb=a=>a.guides.flatMap((g,i)=>{
 const [thigh,calf]=pressedPanels(g)
 const part=(name,...meshes)=>section(a.id+'-'+name+i,...meshes)
 return [part('thigh',thigh),part('calf',calf),part('toe',...g.foot.children)]
})
export function turnTest(start,end,sub=[0]){
 const closest={},violations={},max={}
 let checks=0,narrow=0,poses=0
 function peak(k,v,f){
    if(!max[k]||v>max[k][0])max[k]=[+v.toFixed(6),f]
 }
 let prev,old
 for(let i=start;i<end;i++){
  for(const j of sub){
    const f=i+j,t=f/60
    sun.clock.value=t
    const {cast}=evaluate(t)
    for(const a of cast){a.simulate(t);a.body.updateWorldMatrix(true,true)}
    const [y,s]=['yuji','sukuna'].map(id=>cast.find(x=>x.id===id))
    if(!y||!s)throw Error('No pair at '+f)
    ++poses
    for(const a of [y,s]){
      for(let i=0;i<2;i++){
        const {foot,shin}=a.guides[i],ankle=point(foot,0,0,0)
        const calf=point(shin,0,0,0).sub(ankle)
        const a1=point(foot,0,10,0).sub(ankle)
        peak(a.id+i+' pivot',calf.angleTo(a1)*180/Math.PI,f)
      }
    }
    if(!j){
       const p=point(y.guides[1].foot,0,0,0)
       if(prev){
        const diff=p.clone().sub(prev)
        peak('rear travel',diff.length(),f)
        if(old)peak('rear second difference',diff.distanceTo(old),f-1)
        old=diff
       }
       prev=p
    }
    const b=limb(s)
    for(const left of limb(y))for(const right of b){
      ++checks
      let val=gap(left.set,right.set,axis,11)
      if(val<1.52){
         ++narrow
         val=meshGap(left.surface(),right.surface()).gap
      }
      if(!Number.isFinite(val))throw Error('Bad triangle pair')
      const k=left.key+' : '+right.key
      if(!closest[k]||val<closest[k][0])closest[k]=[+val.toFixed(5),f]
      if(val<.1){
        const list=violations[k]??=[]
        if(list.at(-1)!==i)list.push(i)
      }
    }
  }
 }
 return {checks,poses,narrow,violations,max,min:Object.entries(closest).sort((a,b)=>a[1][0]-b[1][0]).slice(0,4)}
}
