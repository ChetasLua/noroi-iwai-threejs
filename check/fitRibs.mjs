// Run after a change to the lapel profile to reseat the five distal pads.
import {evaluate} from './stage.mjs'
import {coatSheet} from './coatsheet.mjs'
import {lastWalk} from '../src/fatigue.js'
const t=3500/60,d=evaluate(t),sheet=coatSheet(d.cast[0])
const root=[.038,-.028,-.058,-.057,.091]
function check(){
 const delta=Object.fromEntries(root.map((v,i)=>[i,i===4?[0,0,0,v]:[v]]))
 const a=lastWalk(t,d,{wrist:[-181.7,211,51.63],flex:.075,axis:[.643,.342,.738],normal:[-.68,-.25,.67],delta})
 a.body.updateWorldMatrix(true,true)
 return a.guides[0].palm.contact(sheet.world()).gaps
}
for(let j=0;j<5;j++){
 const q=check()
 for(let i=0;i<5;i++)root[i]+=.0015
 const p=check()
 for(let i=0;i<5;i++){
  const goal=i===4?.362:.219
  root[i]+=.0015*((goal-q[i])/(p[i]-q[i])-1)
 }
}
console.log('Correction angles:',root,'mm:',check())
