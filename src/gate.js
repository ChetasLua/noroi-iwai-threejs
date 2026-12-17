// One in-flight frame. Analysis makes its own decisions from the actual GPU
// proof. The next frame cannot start until all ten sites have been measured
// again and a second ranked report exists for the corrected exposure.
import {cameraMeter} from './response.js'
import {geography} from './geography.js'
import {record,rank,luminance} from './assess.js'
import {crossesCut} from './shutter.js'
const round=x=>Math.round(x*1000)/1000
export function frameGate({gl,post,stage,expose,shutter,view}){
 const meter=cameraMeter(gl,post)
 let busy=false,previous=-1,oldJoints=new Map(),size=-1
 const progress=[]
 function continuity(g){
   let worst=0,name='',seen=0,next=new Map()
   for(const [id,x,y,z] of g.joints){
     const last=oldJoints.get(id)
     next.set(id,[x,y,z])
     if(!last)continue
     ++seen
     const u=Math.hypot(x-last[0],y-last[1],z-last[2])
     if(u>worst){worst=u;name=id}
   }
   oldJoints=next
   return [seen,name,round(worst)]
 }
 function step(index,options={}){
   if(busy||!Number.isSafeInteger(index)||index<0||index>=7200)throw Error('Invalid single-frame request: '+index)
   if(previous!==-1&&previous+1!==index)throw Error('Missing prior frame receipt for '+index)
   busy=true
   const w=gl.domElement.width
   if(size!==w){meter.resize();size=w}
   const t=index/60
   if(index===0||crossesCut((index-1)/60,t))oldJoints.clear()
   meter.reset()
   stage(t)
   const state=view(),geo=geography(state)
   const travel=continuity(geo)
   const reg=state.cam.matrixWorld.elements.slice()
   const lens=state.cam.projectionMatrix.elements.slice()
   const snap=target=>{meter.copy(target);return gl.domElement.toDataURL('image/jpeg',.972).split(',')[1]}
   expose(t,meter.base)
   const before=meter.meter(meter.base,geo,!!options.archive)
   const risk=rank(before)
   const a=record(risk)
   if(a.length!==10)throw Error('An unreviewed frame would advance')
   const draft=options.proof?snap(meter.base):null
   // Rerender the same posed scene, including the lighting on the
   // actual skin, hair, costume, and contact geometry. There is no film
   // feedback or raster remapping from the first exposure.
   const strength=meter.apply(before,risk,geo)
   const first=(tick,target)=>{
      if(tick!==t||!reg.every((v,k)=>v===state.cam.matrixWorld.elements[k])||
            !lens.every((v,k)=>v===state.cam.projectionMatrix.elements[k]))throw Error('Moved between checks')
      expose(tick,target)
   }
   const samples=shutter(t,options.noShutter?0:1/60,meter.retake,first)
   meter.expose(index,meter.retake,meter.master)
   let decision=meter.meter(meter.master,geo)
   let remaining=rank(decision)
   const edits=record(risk,decision)
   // Limit the second print if it pumps global brightness or worsens
   // local high-pass/colour peaks. Extreme white/black transitions are
   // scored but protected, not treated as missing geometry.
   const low=before.mean<42
   const meterShift=Math.abs(before.mean-decision.mean)
   const regressed=edits.filter(q=>q[8]>q[6]+.24).length
   const jump=Math.max(...edits.map(q=>q[8]-q[6]))
   const stepped=before.dev>9&&decision.dev<.897*before.dev
   const secondary=regressed>0||stepped||meterShift>(low?3.7:5.1)
   let attempt=null
   if(secondary&&geo.mode<.72&&!before.bare){
     // The same shutter, focus, exposure, micrograin seed and depth. The
     // second negative chases incremental problems, not the scene's look.
     attempt={sensor:luminance(decision),edits,reason:regressed?'local rise over 0.24':stepped?'contrast':'meter drift'}
     meter.revise(before,decision,risk,remaining)
     meter.expose(index,meter.retake,meter.reserve,stepped?.916:1.)
     const revised=meter.meter(meter.reserve,geo)
     const cost=m=>{
       const tile=({a,kind})=>m.rows[a.id].score[kind]-before.rows[a.id].score[kind]
       const changes=risk.map(tile)
       const peak=Math.max(0,...changes)
       return .014*Math.abs(m.mean-before.mean)+.027*Math.max(0,.94*before.dev-m.dev)+
         changes.reduce((s,v)=>s+v+.92*Math.max(0,v),0)+
         .256*remaining.reduce((s,v)=>s+tile(v),0)+1.67*peak
     }
     attempt.cost=[+cost(decision).toFixed(6),+cost(revised).toFixed(6)]
     attempt.rise=round(jump)
     attempt.test=record(remaining,revised)
     attempt.other=luminance(revised)
     attempt.residual=record(rank(revised))
     attempt.accept=cost(revised)+.0003<cost(decision)&&Math.abs(revised.mean-decision.mean)<.68
     if(attempt.accept){decision=revised;remaining=rank(decision)}
   }
   const after=attempt?.accept?meter.reserve:meter.master
   meter.copy(after)
   const entry={f:index,s:geo.shot,u:strength,n:samples,b:luminance(before),v:luminance(decision),j:travel,
     geom:geo.lengths,points:record(risk,decision),review:record(remaining)}
   if(attempt)entry.retry=attempt
   if(entry.review.length!==10||entry.points.length!==10||decision.mean<.31&&geo.mode<.79||
      entry.points.some(row=>[row[5],row[6],row[7],row[8]].some(x=>!Number.isFinite(x))))throw Error('Review failure at '+index)
   const g=gl.getContext()
   if(g.getError()||g.isContextLost())throw Error('Render context fault at '+index)
   if(progress.length>4)progress.shift()
   progress.push({f:index,values:entry.v})
   previous=index
   busy=false;meter.reset()
   return {entry,draft,image:options.proof?gl.domElement.toDataURL('image/png').split(',')[1]:null,preview:before.preview}
 }
 return {step,progress,get frame(){return previous}}
}
