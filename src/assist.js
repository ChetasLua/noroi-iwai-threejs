import {T,vec,point,sat,mix,sin,cos,ease,pulse,lerp} from './math.js'

// Contacts are in world millimetres. Yuji's upper arm is the first link:
// behind the deltoid, then around the biceps, then back onto the helper's
// forearm. No solution depends on a wrist from a previous frame.
const unit=(a,b)=>b.clone().sub(a).normalize()
const normal=(v,axis)=>v.addScaledVector(axis,-v.dot(axis)).normalize()
const at=o=>point(o,0,0,0)
const horizon=vec(0,0,1)
function phase(axis,dorsal){
 const toFront=new T.Quaternion().setFromUnitVectors(axis,horizon)
 const up=dorsal.clone().applyQuaternion(toFront)
 return Math.atan2(up.y,up.x)
}
const handFrame=(p,N,T,r,roll=.18,bank=0)=>{
 // At the middle of the metacarpals, the pad is 19 mm below the pivot.
 // Start outside the radius so that the flared cuff clears the sleeve.
 const tangent=T.clone().multiplyScalar(cos(roll)).addScaledVector(N,-sin(roll))
 const dorsal=N.clone().multiplyScalar(cos(roll)).addScaledVector(T,sin(roll))
 dorsal.applyAxisAngle(tangent,bank)
 const wrist=p.clone().addScaledVector(N,r+18).addScaledVector(tangent,-43)
 return {wrist,tangent,dorsal}
}
// Only a bearing sleeve needs a triangulated collision query. Reuse the
// same query for every pad and expose the final world-space witnesses to
// the director without coupling the solve to a camera or a frame rate.
function loadSleeve(owner,wearer,cloth,hands,t,load,side){
 wearer.fit(t)
 const sheet=cloth.prepare(),stamps=[],bends=[]
 for(const [role,guide,hand,sleeve,amount] of hands){
  const {palm}=guide
  bends.push([palm,palm.conform(sheet,amount,load,palm.closure,stamps)])
  owner.contacts.push({role,guide,hand,sleeve,side,amount,sheet})
 }
 if(stamps.length)cloth.compress(stamps)
 for(const [palm,restore] of bends){
  restore?.(true)
  // A role's expressive hand pose can run after the coupled solve. Only
  // replay the saved bends when a role actually replaced this geometry.
  const shape=palm.postPose,version=palm.generation
  palm.postPose=p=>{
   if(version===p.generation)return
   shape(p);restore?.()
  }
 }
}
export function gripContacts(actor){
 return (actor.contacts??[]).map(({role,guide,hand,sleeve,side,amount,sheet})=>({
  role,hand,sleeve,side,amount,wrist:at(guide.palm.node),elbow:at(guide.fore),
  ...guide.palm.contact(sheet)
 }))
}

function seat(g,target,pole,u,curl,pressure,style,side,arcClearance=0,rescue=true){
 const {wrist,tangent,dorsal}=target
 const hint=lerp(at(g.fore),pole,u)
 const palm=g.palm.node
 const arc={}
 const wave=sin(Math.PI*u)
 let turn
 if(style==='brace'){
  // Don't chase the still moving sleeve through the centre of the body.
  // Lead the sweep with the forearm, then turn over, then take the load.
  const idle=at(palm)
  const begin=phase(unit(idle,point(palm,0,1,0)),unit(idle,point(palm,0,0,1)))
  const end=phase(tangent,dorsal)
  // Transport pronation separately from the sweep. Picking the shortest
  // orientation afresh each sample can flip 180° in the middle of a turn.
  const span=-side*((-side*(end-begin)+2*Math.PI)%(2*Math.PI))
  turn=begin+span*(u+.028*wave)
  const guide=vec(.20*side,.61,.78).normalize()
  const goal=guide.lerp(unit(pole,wrist),ease(.37,.87,u)).normalize()
  const free=1-u
  const reach=unit(pole,idle).multiplyScalar(free**3)
    .addScaledVector(vec(.08*side,-.32,1.04),3*free*free*u)
    .addScaledVector(vec(-.54*side,side<0?.82:.49,.74),3*free*u*u)
    .addScaledVector(goal,u**3)
  reach.x+=arcClearance
  arc.wrist=pole.clone().addScaledVector(reach.normalize(),284)
  arc.elbow=pole
 }else arc.offset=dorsal.clone().multiplyScalar((style==='cap'?106:82)*wave)
 g.reach(wrist,hint,tangent,dorsal,u,curl,arc)
 // Before touching cloth, transporting the palm through the wrist turn
 // in a straight quaternion blend can fold the hand back over the cuff.
 // Project excess extension onto a 70-degree cone around the forearm.
 const fore=unit(g.fore.position,palm.position)
 const axis=vec(0,1,0).applyQuaternion(palm.quaternion)
 if(style==='brace'){
   const trunk=palm.parent.getWorldQuaternion(new T.Quaternion())
   const aim=fore.clone().applyQuaternion(trunk)
   const hinge=aim.clone().cross(tangent).normalize()
   aim.applyAxisAngle(hinge,aim.angleTo(tangent)*ease(.06,.82,u))
   const up=vec(cos(turn),sin(turn),0).applyQuaternion(new T.Quaternion().setFromUnitVectors(horizon,aim))
   const aligned=new T.Matrix4().makeBasis(aim.clone().cross(up),aim,up)
   palm.quaternion.setFromRotationMatrix(aligned).premultiply(trunk.invert())
   axis.set(0,1,0).applyQuaternion(palm.quaternion)
 }
 const excess=axis.angleTo(fore)-1.215
 if(excess>0){
   const angle=excess*excess/(excess+.056)
   palm.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis.cross(fore).normalize(),angle))
 }
 const squash=ease(.73,1,u)
 const close=mix(.182,curl,u)
 g.palm.closure=close
 const adjust=style==='cap'?
   [[.102,-.001,.044],[.028,-.054,.006],[-.056,-.079,-.003],[-.14,-.091,-.06],[-.065,-.059,-.063,.065]]:
   [[.049,-.041,.029],[.037,-.052,.013],[-.067,-.107,-.042],[-.184,-.203,-.101],
    [-.106,-.086,-.052,style==='brace'?.156:side>0?.219:.224,style==='brace'?.27:side>0?1.81:.37]]
 const delta=adjust.map(row=>row.map(value=>value*squash*(1+.061*pressure)))
 // Carry the forearm tangent down into the wrist under the turned cuff.
 // The palm can oppose a partner's sleeve without turning the whole forearm.
 if(rescue){
   delta.socket=fore.clone().applyQuaternion(palm.quaternion.clone().invert())
   const flex=1-delta.socket.y
   const slip=style==='brace'?11.3+16*ease(.012,.236,flex)+6.4*ease(.28,.64,flex)
      :13.4+(side>0?10.6:0)+4.21*ease(.082,.587,flex)
   delta.cuff=(side>0&&style!=='brace')?.876:1
   delta.slip=slip+.83*pressure
   g.sleeves.drawBack(delta.slip)
 }
 const shape=palm=>palm.flex(close,4,1,delta)
 shape(g.palm)
 // Optional late callback in the articulated-hand rig, after role costuming.
 g.palm.postPose=shape
}
function coverSleeve(a,b,elbow,s,k){
 // Intersect the forearm-length sphere with a line parallel to the
 // helper's sleeve. This enforces Yuji's radius/ulna length even while
 // his partner's elbow changes direction and his rib cage starts to bank.
 const H=unit(a,b)
 const N=normal(s<0?vec(.239,.242,.99):vec(-.206,.1,.99),H)
 const across=N.clone().cross(H).multiplyScalar(s)
 const T=across.multiplyScalar(.954).addScaledVector(H,s<0?.158:.117).normalize()
 let h=143,contact
 for(let j=0;j<3;j++){
   const radius=(44+17*ease(35,208,h))*(s<0?1:.866)+1.3-1.3*k
   const grip=handFrame(a,N,T,radius+(s<0?-1.0+2.33*k:.67),s<0?.196:.201,s<0?.157:.013)
   const r=grip.wrist.clone().sub(elbow)
   const along=r.dot(H),r2=r.lengthSq()-along*along
   h=Math.sqrt(Math.max(0,284*284-r2))-along
   grip.wrist.addScaledVector(H,h)
   contact={...grip,h}
 }
 return contact
}
const eye=a=>point(a.root,0,0,61)
function direction(a,p){
 const r=a.root.worldToLocal(p.clone()).sub(vec(0,0,60)).normalize()
 return vec(Math.atan2(r.x,r.z),Math.asin(sat(r.y,-1,1)))
}
function attend(a,{x:yaw,y:pitch},weight,t){
 const gaze=a.pose.gaze.value
 gaze.x=mix(gaze.x,6.38*Math.tanh(1.81*yaw)+.073*sin(14*t),weight)
 gaze.y=mix(gaze.y,3.56*Math.tanh(2.67*pitch)+.052*cos(16*t),weight)
}

export function joinHands(t,{y,n,m},advance,lift){
 const records=[]
 y.contacts=[]
 for(const s of [-1,1]){
   const i=s<0?0:1,helper=s<0?m:n
   const arm=y.guides[i],near=helper.guides[i],far=helper.guides[1-i]
   const beat=t-(i?.144:0)
   const back=ease(102.045,102.783,beat)
   const scoop=ease(102.193,103.038,beat)
   const hold=ease(102.415,103.259,beat)
   const tug=pulse(beat,104.947,.334),breath=pulse(beat,103.478,.221)
   const load=sat(.83*tug+.41*breath+.17*lift)
   // Short clavicular glide. The helpers depress their outer shoulders
   // before the pull while his acromion rides up against the red collar.
   arm.arm.position.add(vec(s*(-14*load+7*advance),23*load+11*hold+5*s,23*scoop))
   near.arm.position.add(vec(-s*23*scoop,-14*scoop-19*load,32*scoop))
   far.arm.position.add(vec(s*18*back,11*back+8*tug,22*back))
   const shoulder=at(arm.arm)
   const carry=pulse(beat,104.984,.291),relax=ease(105.384,106.181,beat)
   // The two elbows are not mirror images: stagger the upper sleeves so
   // the return grip can wrap before it meets the other person's elbow.
   const goal=vec(s*(.171+.037*s+.034*lift-.053*relax),-.87+.091*load+.031*s,
    .34+.023*s+.078*load+.061*carry-.043*relax).normalize()
   goal.add(i?vec(-.016,0,.044):vec(-.102,0,.144)).normalize()
   const axis=unit(shoulder,at(arm.fore)).lerp(goal,ease(102.16,102.76,beat)).normalize()
   const elbow=shoulder.clone().addScaledVector(axis,303)
   // The far hand hooks over the rear shoulder cap. Thumb up on the
   // outside, fingers disappearing behind the jacket rather than his neck.
   const capN=vec(.724*s,.536-.143*s,-.361-.084*s).normalize()
   const capT=normal(vec(-.35*s,.43-.127*s,.95),capN)
   const cap=handFrame(shoulder,capN,capT,(i?55.55:52.6)-.59*load,.281,s*.067)
   const rearPole=at(far.arm).add(vec(s*271,-266,-313))
   if(!i){
     // As he takes the weight, carry the far elbow outside his open
     // jacket. Change the pole, not a single registered contact patch.
     const extra=89*pulse(t,102.412,.175)+193*pulse(t,105.071,.511)
     rearPole.add(vec(extra,0,extra*.317).applyQuaternion(m.chest.getWorldQuaternion(m.chest.quaternion.clone())))
   }
   seat(far,cap,rearPole,back,.228+.011*load,load,'cap',s)
   // The near hand cups his upper arm; its pole is forward of both coats
   // so the forearm stays on the visible side through the entire pull.
   const handHeight=(i?133:126)+3*carry-3.4*relax
   const mount=elbow.clone().addScaledVector(axis,-handHeight)
   const N=normal(vec((i?.13:.253)*s,.38,.86),axis)
   const T=axis.clone().cross(N).multiplyScalar(s).addScaledVector(axis,i?.355:.157).normalize()
   const cradle=handFrame(mount,N,T,(i?73.62:69.8)-1.37*load,i?.411:.382,i?.161:-.008)
   const nearPole=at(near.arm).add(vec(s*((i?105:79)-21*carry),i?158+24*load:94+38*load,(i?321:319)+37*relax))
   seat(near,cradle,nearPole,scoop,.245+.013*load,load,'cradle',s)
   const anchor=at(near.palm.node),support=at(near.fore)
   const grasp=coverSleeve(anchor,support,elbow,s,load)
   const sweep=i?.282*ease(102.371,102.692,t)*ease(103.163,102.776,t):0
   seat(arm,grasp,elbow,hold,.255+.013*load+.008*s,load,'brace',s,sweep)
   loadSleeve(y,arm,arm.sleeves.cap,[['cap',far,helper.id,y.id,back],['cradle',near,helper.id,y.id,scoop]],t,load,s)
   loadSleeve(y,near,near.sleeves.cuff,[['brace',arm,y.id,helper.id,hold]],t,load,s)
   records.push({s,shoulder,elbow,axis,mount,cap,cradle,grasp,anchor,support,back,scoop,hold})
 }
 const face=eye(y)
 attend(m,direction(m,lerp(records[0].anchor,face,ease(102.65,103.08,t))),.982,t)
 attend(n,direction(n,lerp(records[1].anchor,face,ease(102.904,103.39,t))),.989,t)
 const right=ease(102.326,102.57,t)-ease(102.831,103.065,t)+ease(103.805,104.152,t)-ease(105.536,105.831,t)
 const watch=lerp(direction(y,eye(m)),direction(y,eye(n)),right)
 const watchCuff=ease(102.099,102.246,t)*ease(102.541,102.297,t)
 attend(y,lerp(watch,direction(y,records[1].anchor),.621*watchCuff),.964,t)
 y.pose.gaze.value.y-=.739*pulse(t,104.163,.277)+.544*pulse(t,105.727,.314)
 return records
}

// A second and much lighter use of the same garment solver. The open
// fingers are visible against the back of the sleeve on the overlook.
export function reassurance(t,mentor,y,load){
 const sleeve=y.guides[0],g=mentor.guides[1]
 const A=at(sleeve.arm),axis=unit(A,at(sleeve.fore))
 const P=A.clone().addScaledVector(axis,102-6*load)
 const N=normal(vec(1.374,.38,.99),axis)
 const T=axis.clone().cross(N).addScaledVector(axis,.379).normalize()
 const pad=handFrame(P,N,T,73.166-.31*load,.343,-.006)
 const pole=at(g.arm).add(vec(-134,-295,65))
 seat(g,pad,pole,1,.215+.013*load,load,'cradle',-1,0,false)
 y.contacts=[]
 loadSleeve(y,sleeve,sleeve.sleeves.cap,[['reassure',g,mentor.id,y.id,1]],t,load,-1)
 return {N,T,pad}
}
