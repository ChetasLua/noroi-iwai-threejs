import {defects} from './src/assess.js'
import {titles} from './src/geography.js'
const describe=(q,i)=>{
  let [,x,y,site,k,v,r,w,s]=q
  const [name,unit,expected,fix]=defects[k]
  return (i+1)+'. **'+site+' · ('+x+', '+y+') · '+name+'** — '+v+' '+unit+'; risk '+r+'/100.\n   - Camera: '+expected+'\n   - Response: '+fix+(s==null?'':'\n   - Same field on return: '+w+' '+unit+'; risk '+s+'/100.')+'\n'
}
export function list(entry){
 let rows='# '+titles[entry.s]+' · frame '+entry.f+' · '+(entry.f/60).toFixed(4)+' s\n\nAutomated optical checks. 3840 × 2160 sensor coordinates at upper left, regardless of proof size. Labels identify nearby rig landmarks or the set. Risks are comparative, not claims of real anatomy. Each post-correction list reports remaining concerns; low scores may be intentional.\n\n'
 const g=entry.geom
 if(g?.secondary||g?.duet||g?.paws){
   rows+='## Pose at shutter open\n\n'
   if(g.secondary){
     const [actors,joints,panels,tip,rate]=g.secondary
     rows+='- '+actors+' rigs, '+joints+' strand joints, '+panels+' cloth panels; max guide rotation '+tip+'°, RMS speed '+rate+' mm/s.\n'
   }
   if(g.giant)rows+='- Counterstrike: '+g.giant[0]+' ms from contact. Knuckle-to-target marker error '+g.giant[1]+' mm (distance to the aim point, not the skin gap). Guardian foot anchors above road '+g.giant.slice(2).join(' / ')+' mm.\n'
   if(g.petals)rows+='- Eightfold: '+g.petals[0]+' sampled points released; '+g.petals[1]+' currently emitting mesh shards.\n'
   if(g.seal)rows+='- Index, middle and thumb pair gaps: '+g.seal.join(' / ')+' mm.\n'
   if(g.kneel)rows+='- Knee load: '+(100*g.kneel[1]).toFixed(1)+'%; '+(g.kneel[1]===1?'registration drift '+g.kneel[2]+' mm':'height of joint '+g.kneel[3]+' mm')+'.\n'
   if(g.rally)rows+='- Supporting fist: '+(g.rally[0]?'held':'released')+'; lowest vertex '+g.rally[1]+' mm above road.\n'
   if(g.paws)rows+='- Hound: '+g.paws.filter(p=>p[0]).length+' paws in stance.\n'
   if(g.duet)rows+='- Lip gap '+g.duet[0]+' mm, wrist target error '+g.duet[2]+' mm.\n'
   if(g.rig?.loads.length){
     rows+='- In-frame sole offsets from y = −855 mm (not the ground surface in every set): '+g.rig.loads.map(([a,i,h])=>a+' '+(i?'L':'R')+' '+h+' mm').join(', ')+'.\n'
   }
   for(const [label,item] of [['Same rig',g.rig?.near],['Between rigs',g.rig?.lock]]){
     if(!item)continue
     rows+='- '+label+', broad check: '+item[0]+' at ('+item[1].join(', ')+'); proxy clearance '+item.at(-1)+' mm. Capsule screen, not a skin collision verdict.\n'
   }
   if(g.cue)rows+='- '+g.cue[1]+' vs '+g.cue[2]+' · '+g.cue[3]+' s relative to contact cue, '+g.cue[4]+' mm between animation markers. See the rig tests for surface contact.\n'
   rows+='\n'
 }
 rows+='## Proof → corrected exposure\n\n'+entry.points.map(describe).join('\n')+'\n'
 if(entry.retry)rows+='## First print · original ten sites\n\n'+entry.retry.edits.map(describe).join('\n')+'\n'
 if(entry.retry)rows+='## Extra print · '+entry.retry.reason+' · '+(entry.retry.accept?'selected':'held back')+'\n\n'+entry.retry.test.map(describe).join('\n')+'\n## Extra print residuals\n\n'+entry.retry.residual.map(describe).join('\n')+'\n'
 rows+='## Selected exposure · ten residuals\n\n'+entry.review.map(describe).join('\n')
 return rows+'\n'
}
