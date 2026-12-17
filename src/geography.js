import {T,vec,point,sat} from './math.js'
import {fingerLength} from './talons.js'
import {cuts} from './shutter.js'
import {wellClearance} from './converge.js'
import {mechanics} from './load.js'
import {gripContacts} from './assist.js'

// These are focus pulls and cuts in the score, not selections of frames.
// A location in the report always refers to the projection in this exposure.
export const titles=[
 '01   Eight lanterns','02   Second sight','03   Ink / paper','04   Ink / red',
 '05   First breath','06   School road','07   The interruption','08   Side-eye','09   Not funny',
 '10   The teacher','11   Orbit','12   Overtime','13   Second hand','14   One last look',
 '15   The hill','16   Lights out','17   Something watching','18   The pupil',
 '19   The summons','20   Concentration','21   Shadow sign',
 '22   The hound','23   Airborne','24   Six shards','25   Breakaway',
 '26   Face-off','27   First exchange','28   Reaction','29   Follow-through','30   Reversal',
 '31   Red and blue','32   Convergence','33   Iris','34   The void',
 '35   The box','36   Recognition','37   Sealed','38   Through the embers',
 '39   Horizon','40   At rest','41   Falling lenses','42   A memory of light',
 '43   Knees on asphalt','44   Hold the breath','45   The release','46   Pull away',
 '47   Invocation','48   A smile','49   The shrine','50   Detonation',
 '51   Scale','52   Under the arc','53   Rise','54   The wheel breaks',
 '55   Stand up','56   Resolve','57   Second exchange','58   Aftershock',
 '59   The glance','60   Cross the gap','61   Last impact','62   In the snow',
 '63   Left behind','64   Hands','65   Recognition','66   On his feet',
 '67   Picture day','68   A kiss','69   In the grass','70   Blessing'
]
if(titles.length!==cuts.length)throw Error('Cut labels out of sync: '+titles.length+' / '+cuts.length)
export const slot=t=>cuts.findIndex(end=>t<end-1e-8)
export function setName(t){
 if(t<3)return 'blue-black air'
 if(t<4.5)return 'crimson sky'
 if(t<6||t>=116)return 'ink and paper'
 if(t<9||t>=112.5)return 'flowering meadow'
 if(t<17.04||t>=106.5)return 'sunlit school road'
 if(t<18)return 'crystal field'
 if(t<21)return 'evening crossing'
 if(t<24)return 'sunset roofline'
 if(t<39)return 'rain and glass'
 if(t<48)return 'broken crossing'
 if(t<51)return 'night crossing'
 if(t<54)return 'accretion disc'
 if(t<57)return 'darkened crossing'
 if(t<59.25)return 'ruins and ash'
 if(t<66)return 'wind and surf'
 if(t<72)return 'rain on asphalt'
 if(t<75)return 'field of sparks'
 if(t<78)return 'shrine and mist'
 if(t<99)return 'fire and debris'
 return 'snow on asphalt'
}
const names={gojo:'Gojo',utahime:'Utahime',sukuna:'Sukuna',yuji:'Yuji',megumi:'Megumi',nanami:'Nanami',nobara:'Nobara'}
const finite=x=>Number.isFinite(x)
const mm=v=>Number.isFinite(v)?Math.round(v*1000)/1000:null
export function geography(scene){
 const {cam,cast,crew,t,wing,demon,mix,flash,fx}=scene
 const marks=[],focus=Math.max(1,mix.sharp??1000)
 const lengths={},joints=[]
 let actors=0,links=0,panels=0,bend=0,speed2=0
 const v=new T.Vector3(),qy=new T.Vector3(),clip=cam.projectionMatrix.elements[5]
 const put=(name,p,r,priority=1)=>{
    if(!p||!finite(r)||!p.toArray().every(finite))throw Error('Bad marker '+name)
    v.copy(p).applyMatrix4(cam.matrixWorldInverse)
    const d=-v.z
    if(d<Math.max(cam.near,.001)||d>cam.far)return
    const sigma=.5*r*Math.abs(clip)/d
    v.applyMatrix4(cam.projectionMatrix)
    const x=(v.x+1)*.5,y=.5*(1-v.y)
    if(!finite(x+y)||Math.abs(x)>4||Math.abs(y)>4||x< -sigma||y< -sigma||x>1+sigma||y>1+sigma)return
    // The relative depth lets the meter reject landmarks hidden
    // behind foreground objects. Radius is in sensor heights.
    marks.push({name,x,y,r:sigma,near:focus/d,priority})
 }
 const at=(name,node,x,y,z,r,importance)=>put(name,point(node,x,y,z),r,importance)
 const bone=(id,node)=>{
   const p=node.getWorldPosition(qy)
   if(!p.toArray().every(finite))throw Error('Unstable bone '+id)
   joints.push([id,p.x,p.y,p.z])
 }
 for(const a of cast){
   if(!a.body.visible)continue
   const id=names[a.id],H=a.root
   const [j,b,energy]=a.hair.userData.witness()
   ++actors;links+=j;bend=Math.max(bend,b);speed2+=energy
   for(const part of a.clothSim.pieces){
     if(part.shape?.visible===false)continue
     panels++
     for(const {pos} of part.nodes){
       if(!finite(pos.x+pos.y+pos.z))throw Error('Nonfinite fabric point: '+a.id+' '+t)
     }
   }
   bone(a.id+' head',H);bone(a.id+' pelvis',a.pelvis)
   const face=(q,x,y,z,r,w=1)=>at(id+' · '+q,H,x,y,z,r,w)
   face('brow',0,26,70,32)
   face('hairline',0,64,62,52)
   face('crown',0,108,2,75)
   face('rear hair',0,23,-91,83)
   face('mouth',0,-65,70,29,1.24)
   face('chin',0,-94,63,25)
   face('nose',0,-29,75,22)
   for(const [i,s] of [-1,1].entries()){
     const suffix=i?' +X':' −X'
     face((a.blindfold.visible&&!(s>0&&a.pose.reveal?.value>.511)?'blindfold':'eye')+suffix,s*33,1,66,28,1.23)
     face('brow'+suffix,s*32,15,66,22,1.05)
     face('temple'+suffix,s*62,58,43,45)
     face('cheek'+suffix,s*48,-36,56,37)
     face('ear'+suffix,s*78,-13,12,29)
     face('lower hair'+suffix,s*82,-23,-39,44)
     if(a.glasses.visible)at(id+' · lens'+suffix,a.glasses,s*34,0,75,34,1.28)
     if(a.m.bob||a.m.miko)face('earring'+suffix,s*76,-48,14,14,1.29)
     const g=a.guides[i]
     for(const [label,node] of [['shoulder',g.arm],['elbow',g.fore],['wrist',g.palm.node],['knee',g.shin],['foot',g.foot]])bone(a.id+label+i,node)
     const link=(label,object,h,r)=>at(id+' · '+label+suffix,object,0,h,0,r,1)
     link('upper arm',g.arm,88,107);link('elbow',g.fore,8,84);link(a.m.suk?'forearm':'sleeve',g.fore,184,91)
     if(g.palm.node.visible){
       at(id+' · hand'+suffix,g.palm.node,0,66,3,67,1.19)
       // A single rest-space mark projects through the nose when
       // fingers fold into a fist. Register each actual distal joint.
       const fingers=['index','middle','ring','little','thumb']
       for(const [k,tip] of (g.palm.tips??[]).entries()){
         at(id+' · '+fingers[k]+' fingertip'+suffix,tip,0,0,0,17,1.18)
       }
       at(id+' · knuckle'+suffix,g.palm.node,0,87,0,40,1.11)
     }
     link('thigh',g.leg,195,156);link('knee',g.shin,10,102);link('shin',g.shin,205,121)
     at(id+' · shoe'+suffix,g.foot,0,-41,68,115,1.08)
   }
   if(a.m.suk){
     for(const s of [-1,1]){
       at(id+' · shoulder blade',a.chest,109*s,466,-96,110)
       at(id+' · side of ribs',a.chest,157*s,313,-7,89)
     }
     at(id+' · silk sash',a.chest,0,42,0,196)
   }
   if(a.vow?.t===t){
     const {seed,star,pairs}=a.vow
     lengths.seal=pairs.map(({center,gap},j)=>{
       if(!finite(gap)||gap<.018||gap>.083)throw Error('Split mudra '+j+' @ '+t+' / '+gap)
       put('Sukuna · '+['index','middle','thumb'][j]+' seal',center,14,1.52)
       return mm(gap)
     })
     if(star>.01)put('Sukuna · ember',seed,24,1.34)
   }
   if(a.rally?.t===t){
      const {tip,locked}=a.rally
      const gap=tip.y+855
      if(gap<-.01||(locked&&Math.abs(gap-.183)>.006))throw Error('Fist on street '+gap+' mm')
      lengths.rally=[+locked,mm(gap),mm(tip.x),mm(tip.z)]
      if(gap<211)put('Yuji · weighted knuckle',tip,52,1.52)
   }
   if(a.kneel?.t===t){
      const {q,pitch,drift,pressure}=a.kneel
      put(t<99?'Yuji · knee on asphalt':'Yuji · knee in snow',q,99,1.33)
      lengths.kneel=[mm(pitch*180/Math.PI),pressure===1?1:Math.min(.999,mm(pressure)),mm(drift),mm(q.y+855)]
   }
   if(a.maskTouch?.t===t){
     const {contact,finger,u,rise,gap}=a.maskTouch
     if(u>=1&&!(gap<.001))throw Error('Blindfold registration at '+t)
     lengths.wrap=[+u.toFixed(6),+rise.toFixed(6),mm(gap)]
     put('Gojo · pulled silk hem',contact,28,1.74)
     put('Gojo · pressure pad',finger,20,1.51)
   }
   if(a.cover?.t===t){
     const {slap,gaps,pads}=a.cover
     lengths.cover=[+slap.toFixed(6),mm(gaps[0]),mm(gaps[1])]
     put('Yuji · index on cheek',pads[0],22,1.54)
     put('Yuji · middle on cheek',pads[1],19,1.66)
   }
   if(a.sign?.t===t){
     const {contacts,ears,center,amount,locked}=a.sign
     lengths.sign=[+amount.toFixed(6),+locked,mm(ears[0].distanceTo(ears[1])),...contacts.map(c=>mm(c.gap))]
     if(amount>.63){
       put('Megumi · shadow origin',center,31,1.37)
       for(const c of contacts)put('Megumi · '+c.digit+' contact',c.mid,22,1.55)
       for(const [i,pt] of ears.entries())put('Megumi · raised finger '+(i+1),pt,18,1.61)
     }
   }
   if(a.ledge?.t===t){
     const {planted,palms}=a.ledge
     const ledge=lengths.ledge??=[0,0,0,0]
     for(let i=0;i<2;i++){
       const ankle=point(a.guides[i].foot,0,0,0)
       ledge[0]++
       ledge[1]=Math.max(ledge[1],mm(ankle.distanceTo(planted[i])))
       if(palms){
         ledge[2]++
         ledge[3]=Math.max(ledge[3],mm(Math.abs(palms[i])))
         at(id+' · upper rail',a.guides[i].palm.node,0,86,0,64,1.4)
       }
     }
   }
   if(a.timeCheck?.t===t){
     const {roll,cos,aim,normal}=a.timeCheck
     const facing=cam.position.clone().sub(aim).normalize().dot(normal)
     lengths.timeCheck=[mm(roll),mm(cos),mm(facing)]
     if(t>18.846&&t<19.623){
       at('Nanami · crown',a.watch,27,0,-4,5,1.44)
       at('Nanami · minute track',a.watch,0,19,0,9,1.37)
       at('Nanami · escapement',a.watch,0,0,1.5,12,1.54)
     }
   }
   if(a.watch)at(id+' · watch',a.watch,0,0,0,36,1.54)
   for(const [text,h,r] of [['collar',570,145],['sternum',410,183],['waist',170,186],['hips',40,213]])at(id+' · '+text,a.chest,0,h,105,r,.94)
   if(a.id==='yuji'&&t>=102&&t<106.5){
     const contact=gripContacts(a)
     if(contact?.length)lengths.grips=contact.map((g,i)=>{
       put('support · '+g.hand+' '+g.role,g.palm,54,1.33)
       return [mm(g.amount),mm(g.palmGap),...g.gaps.map(mm)]
     })
   }
 }
 if(actors){
   lengths.secondary=[actors,links,panels,mm(bend),mm(Math.sqrt(speed2/links))]
   lengths.rig=mechanics(cast,cam)
 }
 const parry=crew.interception
 if(parry&&parry.t===t){
   const {nose,tip,dt,error,gap}=parry
   put('hound · snout support',nose,60,1.42)
   put('Sukuna · leading knuckle',tip,46,1.5)
   const seated=dt>=-.002&&dt<=.042
   if(!finite(error)||!finite(gap)||seated&&error>.1||gap<-.1)
      throw Error('Hound contact error '+error+' / '+gap+' mm')
   lengths.intercept=[+seated,mm(error),mm(gap)]
 }
 if(crew.fall?.t===t){
   const {origin,pieces,hit}=crew.fall
   if(!Number.isInteger(pieces)||pieces<5)throw Error('No shatter at '+t)
   put('Sukuna · moving glass contact',origin,81,1.58)
   lengths.shatter=[hit+1,pieces]
 }
 const touch=crew.contactWitness
 if(touch&&touch.t===t){
   const {impact,kind,response,dt,tip,other}=touch
   const reach=tip.distanceTo(other)
   const gap=touch.datum?Math.max(tip.clone().add(vec(touch.seat*.5,0,0)).distanceTo(touch.datum),
    other.clone().add(vec(-touch.seat*.5,0,0)).distanceTo(touch.datum)):reach
   if(touch.datum)lengths.clash=[mm(reach),mm(touch.seat)]
   if(!finite(gap))throw Error('Nonfinite contact '+impact)
   if(dt>=-1e-8&&dt<=.014&&response!=='slip'&&gap>.01)
     throw Error('Unseated strike '+impact+' / '+gap+' mm')
   put('duel · '+kind+' lead',tip,84,1.62)
   if(response!=='slip')put('duel · '+response+' anchor',other,74,1.67)
   lengths.cue=[impact,kind,response,Math.round(dt*1e6)/1e6,mm(gap)]
 }
 if(crew.duo?.root.visible){
   const {observation:o,hand}=crew.duo
   put('kiss · edge of lip',o.lip,18,1.67)
   put('kiss · tip of nose',o.bridge,15,1.36)
   put('supporting wrist',hand.wrist,53,1.31)
   for(const [i,p] of hand.pads.entries())put('cheek · '+['index','middle','ring','little finger','thumb'][i],hand.rig.localToWorld(p.clone()),16,1.39)
   at('back of hand',hand.rig,-24,605,150,49,1.23)
   lengths.duet=[mm(o.gap),mm(o.nose),mm(o.wrist),mm(o.reach)]
 }
 if(crew.orbits){
   const names=['red well','blue well','violet front']
   const {radii,points}=crew.orbits
   radii.forEach((r,j)=>{if(r>.5)put(names[j],points[j],r*1.24,1.25)})
   lengths.wells=cast.find(a=>a.id==='gojo').guides.map((g,i)=>{
     const {gap,spot,which}=wellClearance(g,crew.orbits)
     if(!finite(gap)||gap<0)throw Error('Energy through palm '+t+' '+i+' '+gap)
     put('Gojo · '+(i?'left':'right')+' hand near '+names[which],spot,15,1.47)
     return mm(gap)
   })
 }
 if(crew.shardTime?.time===t){
   const {tip,cue}=crew.shardTime
   put('Nobara · release pad',tip,30,1.41)
   if(cue!==-1)lengths.glass=cue+1
 }
 if(crew.omens.root.visible){
   const {eyes,talismans,marks:orbit,wake}=crew.omens
   if(wake.visible)for(const {eye,sz,n,side} of eyes)if(eye.visible)at('Omen · '+(side===1?'R':'L')+(n+1),eye,0,0,0,sz,1.52)
   if(orbit.visible){
     let minimum=Infinity,active=[]
     for(const [i,gem] of talismans.entries())if(gem.visible){
       const q=point(gem,0,0,0)
       for(const p of active)minimum=Math.min(minimum,p.distanceTo(q))
       put('Nobara · suspended crystal '+(i+1),q,Math.max(13,52*gem.scale.x),1.74)
       active.push(q)
     }
     lengths.ring=[active.length,minimum<Infinity?mm(minimum):null]
   }
 }
 if(crew.dog.root.visible){
   const dog=crew.dog.landmarks()
   for(const k of ['head','nose','jaw','body','rump','withers'])put('hound · '+k,dog[k],k==='body'?472:k==='nose'?121:236,k==='nose'?1.4:1)
   dog.eyes.forEach((p,i)=>put('hound · eye '+(i+1),p,88,1.52))
   dog.paws.forEach((p,i)=>put('hound · paw '+(i+1),p,142,1.09))
   lengths.paws=dog.paws.map((p,i)=>[+dog.stance[i],mm(p.x),mm(p.y),mm(p.z)])
 }
 if(demon.actor.visible){
   for(const [name,x,y,z,r] of [['crown',0,770,-380,760],['mouth',0,-118,286,258],['upper torso',0,-815,266,829],['beads',0,-1112,449,401],['left fan',-728,52,152,494],['right fan',728,52,152,494]]){
     at('guardian · '+name,demon.body,x,y,z,r,1.1)
   }
   if(crew.thump?.t===t){
     const {tip,contact,dt,goal}=crew.thump
     const gap=tip.distanceTo(goal)
     if(!finite(gap)||(dt>=0&&dt<=.0177&&gap>.001))throw Error('Unseated pressure '+dt+' / '+gap)
     const feet=demon.soles.map((o,j)=>{
       const pt=point(o,0,0,0)
       put('guardian · foot '+(j+1),pt,271,1.13)
       return mm(pt.y+855)
     })
     for(const [j,arm] of demon.arms.entries()){
       at('guardian · wrist '+(j+1),arm.palm,0,0,0,217,1.09)
       if(j===1&&t<83.8)for(const [k,f] of arm.digits.slice(0,4).entries()){
         at('guardian · claw '+(k+1),f,0,-.99*fingerLength[k],187,104,1.49)
       }
     }
     if(Math.abs(dt)<.67){
       put('Sukuna · striking fist',tip,54,1.72)
       put('guardian · rib contact',contact,78,1.67)
     }
     lengths.giant=[mm(dt*1000),mm(gap),...feet]
     if(crew.thump.shards)lengths.petals=crew.thump.shards
   }
 }
 if(crew.nap.root.visible)crew.nap.contacts.forEach(([x,z,r],i)=>put('sleeper '+(1+(i>>1))+(i%2?' · head':' · jacket'),vec(x,-748,z),Math.max(164,r||205),1.04))
 if(wing.root.visible)at('butterfly',wing.root,0,0,0,83,1.31)
 if(crew.cube.root.visible)at('seal · cube',crew.cube.root,0,0,0,178,1.21)
 if(flash.root.visible)at('contact burst',flash.root,0,0,0,269,1.22)
 for(const [k,name] of [['energy','energy core'],['twin','second core']])if(fx[k].root.visible)at(name,fx[k].root,0,0,0,267,1.3)
 return {marks,lengths,joints,set:setName(t),shot:slot(t),focus,near:cam.near,mode:Math.max(mix.fade||0,mix.expose||0,Math.abs(mix.sumi||0)),book:(t>=4.5&&t<6)||t>=116}
}
