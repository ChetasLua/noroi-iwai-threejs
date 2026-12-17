import {T,PI,sin,abs,ease,sat,mix,pulse} from '../math.js'
import {relief} from '../cheekPlane.js'
import {laughLight} from '../laugh.js'

// Head-local millimetres. A short, soft chin and a high round cheek;
// keep the philtrum and mouth contact point on the shared face.
export const palette={skin:'#ffd1ae',hair:'#ffa18e',tint:'#a34b50',shine:'#ffdab0',eye:'#633337',iris:'#c5803e',brow:'#57302d',jaw:1.084,tip:.713,lid:1.044,crop:1}
export const anatomy=[3.8,4.92,.32,1.82,1.22,1.12]

export function sculpt(x,y){
 const a=abs(x)
 return 2.31*pulse(a,35,23)*pulse(y,-34,18)
   +1.54*pulse(a,39,14)*pulse(y,-58,17)
   +1.41*pulse(a,0,14)*pulse(y,-77,5)
   +.53*pulse(a,6,5)*pulse(y,-36,6)
}

export function lid(e){
 const {u}=e,bow=4*u*(1-u),tilt=-1.19*u*bow
 if(u===0||u===1)return e
 const top=e.top+tilt+.84*bow
 const low=e.low+tilt-.85*bow*(1.27-u)
 return {...e,top,low,fold:low+2.18*bow}
}

const duel=t=>(t>=39&&t<48)||(t>=90&&t<99)
export function groom(kit){
 restGroom(kit)
 loadedGroom(kit.lock)
}

function restGroom({lock,base}){
 // Let the back fan out instead of combing the whole crown upwards.
 // Keep the underlayer and its sprung razor edge, but shorten the
 // sideburn in front of the ear. Replace only the downward fringe.
 base((path,w,opts)=>{
   const [x,y,z]=path[0],tip=path.at(-1)
   if(opts.layer===-1&&y>=70&&tip[2]<-26){
     // The shaved nape lies close to the tapering occiput. The old
     // cylindrical fringe projected as a few isolated black wires.
     const back=ease(-27,-85,tip[2])
     const fitted=path.map(([a,b,c],i)=>{
       const f=i/(path.length-1),tuck=f*f*back
       return [a*(1-.158*tuck),b+17*tuck,c+34*tuck]
     })
     lock(fitted,w,{...opts,depth:.323,tail:.56})
     return
   }
   if(opts.layer===-1&&y<70&&z>20){
     const s=Math.sign(x)
     lock([[s*61,54,30],[s*70,31,30],[s*73,11,26],[s*75,-5,23]],11,
       {...opts,depth:.39,tail:.7})
     return
   }
   if(opts.layer===1&&z>24&&y<=50&&path.length===4){
     const side=Math.sign(x-2),rise=tip[1]-y
     if(rise>31){
       // The two fans diverge from one hairline: comb the rising crest
       // inside the roots of the fringe before it lifts off the forehead.
       const tuck=5.93+1.88*sin(.211*x+.6)+.83*sin(.73*x)
       const long=rise>42?1:0
       const sweep=side*(5.8+3.3*sin(.21*x))*long
       const arc=path.map(([a,b,c],i)=>{
         const k=i/(path.length-1)
         const fold=i===1?1:i===2?.32:0
         return [a+sweep*k*k+fold*1.6*sin(.35*x),
           b-long*(.113*rise+4*sin(.17*x))*k*k+1.98*fold*sin(.48*x),
           c+7*k*k*long-fold*tuck]
       })
       const rnd=sin(x*.63)
       arc.at(-1)[0]+=4.21*rnd*long
       arc.at(-1)[1]+=6.4*sin(x*1.831)*long
       lock(arc,w*(.933+.113*rnd),{...opts,depth:opts.depth*.822,tail:opts.tail-.016+.074*rnd})
       return
     }
   }
   if(opts.layer!==undefined)lock(path,w,opts)
 })

 // A small high break over the right brow, two opposing fans and
 // irregular split tips. Leave breathing room for the lifted brows.
 // A shallow underfan bridges the crown when viewed down from the rail.
 for(let i=-4;i<=4;i++){
   const x=i*11,k=i*i/16
   lock([[x*.74,78-10*k,5],[x,116-14*k,-6],[x+9*sin(i*7.1),130-12*k,-39],[x+14,133-24*k,-64]],
    14.9,{axis:[1,0,.41],depth:.67,tail:.53,layer:1})
 }
 const fringe=[
  [-60,-69,26,9],[-52,-55,40,10],[-45,-53,31,11],[-36,-36,46,8],
  [-26,-37,36,12],[-16,-23,42,10],[-7,-5,36,11],[3,-1,50,6],
  [10,18,43,12],[22,28,39,11],[32,33,45,8],[40,51,33,12],
  [52,59,39,9],[59,67,26,9]
 ]
 for(const [x,tip,h,w] of fringe){
   const f=x*x/3900,z=82-32*f,dx=tip-x
   const lay=sin(.172*x+.72),wet=sin(.39*x+.48)
   const swell=3.81+1.61*lay-.89*wet
   lock([[x*.73,93-20*f,z-33],[x*.89-4.52*lay,78-14*f+3.63*wet,z-3+2*sin(.23*x)+swell],
      [x+.93*lay+2.11*wet,62-11*f+1.83*wet,z+2+.88*swell],
      [x+.31*dx+1.39*lay,h+9,z+3+.39*swell],[tip,h,z+1-.009*(tip*tip-x*x)]],
      w,{axis:[1,0,-x*.012],tail:.438+.073*wet,depth:.393+.062*lay})
 }
 lock([[-13,98,56],[-12,83,76],[-14,65,89],[-21,49,82]],6,
   {axis:[1,0,.13],tail:.41,depth:.42})
 lock([[32,92,50],[29,77,74],[30,64,83],[41,45,73]],7,
   {axis:[1,0,-.29],tail:.42,depth:.41})
 // Overlap the mid crown in profile. Vary both the height of the
 // parting and the direction of the little hooks at the silhouette.
 for(const [x,tx,h,tz] of [[-48,-94,92,-3],[-41,-79,122,-4],[-30,-56,130,-25],
   [-13,-39,144,6],[0,11,132,-16],[13,47,141,2],[30,66,123,-24],
   [42,87,115,-5],[49,93,91,-23]]){
   const k=x*x/2401
   lock([[x*.75,77-15*k,45],[x*1.14,111-37*k,36],
     [x*1.57,126-37*k,17],[tx,h,tz]],17.5,{axis:[1,0,.5],depth:.74,tail:.47,layer:1})
 }
 for(const s of [-1,1]){
   const side=(a,y,z)=>[s*a,y,z]
   const axis=[.58,0,-s]
   lock([side(54,51,40),side(66,33,37),side(72,10,32)],4,{axis,layer:-1,tail:.41})
   lock([side(69,45,21),side(76,28,17),side(77,7,16)],6,{axis,layer:-1,tail:.52})
   lock([side(49,69,44),side(68,54,46),side(82,47,40),side(98,53+s*6,28)],
     10,{axis:[0,1,.25],depth:.48,tail:.33,layer:1})
   lock([side(47,63,47),side(63,52,50),side(73,37+4*s,44)],
     5,{axis,tail:.31,depth:.36})
   for(let i=0;i<4;i++){
     const z=8-23*i
     lock([side(34,88,z+3),side(63,84-i*3,z),side(78-i*3,76-i*5,z-14),
       side(94-6*i,82-i*3+9*sin(i*2+s),z-43)],16,
       {axis:[.1,.24,1],tail:.52,depth:.63,layer:1})
   }
 }
 // Under-fringe, short tumbled hooks. The temples turn out towards the
 // ear, not all down in parallel; the tips are clear of the brows.
 for(const [x,dx,h,w] of [[-53,-8,32,4],[-42,1,38,5],[-29,4,41,4],
    [-21,-6,40,2.7],[-12,4,45,2.3],[1,-4,44,4.8],[15,8,36,3.9],
    [22,-3,45,3.5],[30,9,40,3.3],[42,3,36,4],[50,10,31,4.7],[59,6,28,3.1]]){
   const k=x*x/3900,z=76-29*k
   const lean=2.63*sin(x*.32)
   lock([[x-4*lean,78-11*k,z-22],[x-1.3*lean,64-11*k,z],
     [x+.31*dx,h+6,z+4],[x+dx,h,z+4-.018*x*dx]],w,
        {axis:[1,0,-.011*x],tail:.32+.11*sin(x*.57),layer:.413,depth:.34})
 }
 for(const s of [-1,1])for(let i=0;i<3;i++){
   const lean=i*2.1
   lock([[s*(49+lean),52,36],[s*(60+lean),49-lean,43-lean],
     [s*(68+lean),35-lean,36-lean],[s*(75+lean),31-lean,24-lean*.71]],
     4.29-.38*i,{axis:[.53,.44,-s],tail:.539-.11*i,layer:.413,depth:.57})
 }
}

// A shorter, wind-loaded crop for the two running passages. Keep the
// shaved layer and the rear barbs; the front is re-parted, not scaled.
// Every fine fragment has its own inextensible guide and tip inertia.
function loadedGroom(lock){
 const brush=(path,w,axis,tail=.35,depth=.37,layer=1.117)=>
   lock(path,w,{axis,tail,depth,layer})
 // Offset the part. Some tips continue out, some return over their
 // neighbour, and the outside ones follow the curve above each ear.
 const comb=[
  [-64,-96,79,24,9,-3],[-56,-91,96,4,13,7],[-49,-69,113,16,11,4],
  [-38,-68,98,49,13,11],[-29,-40,128,18,14,-3],[-19,-38,109,61,9,5],
  [-6,-26,131,20,16,9],[7,1,116,42,13,-4],[19,34,122,23,12,-9],
  [28,58,125,-2,14,-7],[37,49,94,55,10,-9],[45,79,104,18,12,-8],
  [54,76,78,47,10,6],[62,100,84,5,12,-6],[67,93,58,35,7,-4]
 ]
 for(const [x,end,h,tz,w,curl] of comb){
   const k=x*x/4225,y=51-11*k,z=74-34*k,dx=end-x,dy=h-y
   const mid=x+.22*dx+curl
   const axis=[1,.07,-x*.013]
   const path=[[x,y,z-17],[x+.09*dx+.36*curl,y+.28*dy,z+4],
     [mid,y+.59*dy,z+4+.28*(tz-z)],[x+.71*dx+.72*curl,y+.82*dy,z+.59*(tz-z)],[end,h,tz]]
   brush(path,w,axis,.27+.09*sin(x*3.735),.37+.068*sin(.72*x))
   const sign=dx<0?-1:1
   if(w>9)brush([path[0],[mid-.17*dx,y+.418*dy,z+9],
      [mid+.28*dx-.24*sign*w,y+.716*dy,z+.37*(tz-z)+9],
      [end-sign*(7+3*sin(x)),h-5+8*sin(.59*x),tz+15]],
      3.15+.91*sin(5.73*x),axis,.49,.37)
 }
 // Fill the centre behind the part. The near edge of this fan is
 // lower, so the fine forward-combed tips can cross it in silhouette.
 for(const [x,dx,h,z] of [[-57,-28,89,-42],[-48,-16,112,-28],
  [-31,-24,127,-12],[-24,3,129,-33],[-11,-16,134,-4],[1,8,145,-23],
  [13,9,132,-41],[25,24,136,-17],[37,28,119,-21],[47,37,107,-25],
  [63,26,92,-18]]){
   const f=x*x/4000
   brush([[x*.74,78-f*22,31],[x,106-f*37,32],[x+.31*dx,h-9,14],[x+dx,h,z]],
      13.8+2.3*sin(x*7.37),[1,0,.31],.24,.57)
 }
 // A low bank behind the two fans rolls with the head. In a head-on
 // sprint their spring tips diverge, so neither bank can seal the part
 // alone. The short middle locks are seated well *inside* the hairline.
 for(const [x,h,drift] of [[-34,104,-17],[-23,110,-21],[-11,119,-8],
      [1,112,-19],[10,114,9],[21,111,21],[34,107,15]]){
   const z=66-.009*x*x
   brush([[x,67,z-11],[x+2,81,z+4],[x+.29*drift,93,z],[x+drift,h,z-23]],
      10.9+.92*sin(7.11*x),[1,0,-x*.01],.31,.47,.227)
 }
 // Fringe paths start behind the front fan and arc out over the brow;
 // several shorter comb cuts fall under a single longer curved lock.
 const pieces=[[-61,-71,27,6],[-55,-63,38,9],[-48,-62,41,7],
   [-41,-50,26,7],[-32,-45,34,9],[-27,-18,47,6],[-17,-30,36,8],
   [-8,-13,26,8],[2,-3,43,8],[12,17,36,8],[20,14,51,7],
   [26,39,39,11],[35,53,31,9],[45,56,45,8],[53,66,34,8],[59,65,27,6]]
 for(const [x,tx,h,w] of pieces){
   const k=x*x/4225,z=82-35*k,dx=tx-x,bend=4.73*sin(x*3.341)
   const axis=[1,.14,-.014*x]
   const fan=5.81*sin(.793*x+2.2)
   const wind=sin(x*.741+1.995),lean=sin(x*1.275),lead=x<5?-1:1
   const endZ=z+4-.008*(tx*tx-x*x)+2*lean
   const roll=Math.max(h+17,56-11*k+.49*fan)
   const turn=Math.max(roll+11,73-14*k+.61*fan)
   const spike=tx+wind*1.87
   const P=[[x*.58-4,99-21*k+fan,z-38],[x*.82-1.6+.46*bend,Math.max(turn+8,88-19*k+fan),z-7],
       [x-.13*dx+.72*bend,turn,z+5+2*wind],
       [x+.223*dx+.95*bend,roll,z+9+1.83*lean],
       [x+.65*dx+.46*bend+wind*.79,h+.427*(roll-h),endZ+4.23],
       [spike,h,endZ]]
   brush(P,w*(.991+.152*wind),axis,.222+.106*sin(x*.49),.291+.052*lean,.227)
   if(w>=8)brush([P[0],P[1],[x-.13*dx+.64*bend-1.8*lead,turn,z+9+2*wind],
       [x+.233*dx+.95*bend-2.58*lead,roll+1,z+12.61+1.83*lean],
       [spike-4.1*lead,h+2+4.61*sin(x*6.1),endZ+2.6]],1.426+.61*wind,axis,.327,.34,.227)
 }
 for(const [x,z,deep,end,h] of [[-31,65,3,-28,35],[-20,74,6,-32,37],[-2,72,5,3,47],[9,74,1,7,36],[22,69,5,33,40],[42,56,4,41,42]]){
    const wing=Math.sign(x)
    brush([[x*.74,82,z-28],[x,73,z-1],[x+wing*4,56,z+deep],[end,h,z+3]],
      6.41+2.31*sin(x*6.61),[1,.26,-x*.012],.252,.356,.227)
 }
 for(const s of [-1,1]){
   const v=(x,y,z)=>[s*x,y,z]
   const axis=[.54,0,-s]
   // Graduated temple and small broken wisps ahead of the ear.
   for(let i=0;i<5;i++){
     brush([v(57+i,55-3*i,36-i),v(65+i,41-3*i,43-i*3),
        v(72+i,31-4*i,37-i*4),v(76+i,33-5*i+3*s,25-i*3)],
        4.7-.79*i,axis,.41,.41,.227)
   }
   for(let i=0;i<4;i++){
     brush([v(63,48,38-4*i),v(71+2*i,29,35-5*i),
      v(73+i,18,32-4*i),v(75+i,6+4*sin(i-.7*s),27-4*i)],
      1.12+.4*sin(i),axis,.43,.28,-1)
   }
   // A rose-to-brunette transition over the helix. Roots lie behind
   // the next lock; the ends curl backwards, against the fringe.
   brush([v(43,74,40),v(67,65,42),v(79,54,37),v(87,53,17),v(92,65,4)],
      9.2,[.44,.57,-s],.35,.36,.227)
   brush([v(62,65,19),v(77,55,21),v(85,48,14),v(88,39,-3),v(93,47,-16)],
      7.4,[.57,.71,-s],.39,.34,.227)
   brush([v(51,59,42),v(71,50,42),v(77,36,39),v(82,30,23)],
      5.3,[.69,.55,-s],.39,.42,.227)
   brush([v(62,54,21),v(77,42,26),v(82,38,19),v(90,45,5)],
      3.1,[.63,.78,-s],.51,.36,.227)
   brush([v(71,49,15),v(83,41,12),v(86,32,1),v(85,32,-10)],
      2.1,[.5,.67,-s],.28,.33,.227)
   brush([v(62,47,31),v(73,36,40),v(74,25,42),v(79,22,29)],
      1.1,[.71,.31,-s],.39,.26,.227)
   // Exterior wisps: dark and light contours don't terminate together.
   brush([v(47,61,32),v(74,65,37),v(91,59,30),v(105,69+6*s,19)],2.16,[0,1,.4],.44)
   brush([v(39,74,48),v(58,86,52),v(72,91,43),v(82,102-5*s,29)],1.14,[0,1,.14])
   brush([v(8,85,58),v(18,107,53),v(31,118,38),v(36,138-5*s,21)],1.09,[1,.14,.2])
 }
}

// Group complete ribbons by their shared seed (including the auxiliary
// filament emitted for that seed). Only indices are duplicated; the
// solver, bone textures, normals and draw call remain shared.
function parting(hair){
 const g=hair.geometry,{tag,position}=g.attributes,order=g.index.array
 const sep=order.findIndex(i=>Math.abs(tag.getW(i)-1.117)<.0001)
 if(sep<=0||sep%3)throw Error('Yuji: missing loaded hair range')
 const rear=new Set()
 for(let k=0;k<sep;k+=3){
    const i=order[k]
    if(tag.getW(i)<-.5||position.getZ(i)<-38)rear.add(tag.getZ(i))
 }
 const field=[]
 for(let k=0;k<sep;k+=3)if(rear.has(tag.getZ(order[k])))field.push(order[k],order[k+1],order[k+2])
 const n=order.length
 const indices=new order.constructor(n+field.length)
 indices.set(order.subarray(0,sep))
 indices.set(field,sep)
 indices.set(order.subarray(sep),sep+field.length)
 g.setIndex(new T.BufferAttribute(indices,1))
 const advance=hair.userData.simulate
 g.setDrawRange(0,sep)
 hair.userData.simulate=t=>{
   advance(t)
   if(duel(t)||(t>=87&&t<106.5)||(t>=66&&t<72))g.setDrawRange(sep,indices.length-sep)
   else g.setDrawRange(0,sep)
 }
}

// All beats use absolute score time; no frame history or new head transforms.
// The core still supplies the authored glances, blinks, recoil and wind.
export function expression(t,e){
 const a={shut:0,joy:0,mouth:0,x:0,y:0,...e}
 let lift=0,tilt=.62,arch=0,tail=0,press=0,sway=0
 let pool=ease(.085,.51,e.cry||0)
 if(t>=9&&t<15){
   // Finish the last chuckle on the far side of the cut. The eyebrow
   // feels the tickle first; the eyes dart over after the catch blink.
   const laugh=ease(10.16,10.73,t)*ease(12.42,12.07,t)
   const carry=ease(11.55,11.97,t)*ease(12.41,12.06,t)
   const chuckle=pulse(t,10.91,.16)+.79*pulse(t,11.37,.14)
   const catchBreath=pulse(t,11.62,.14)
   const tickle=pulse(t,12.34,.118)
   const surprise=ease(12.44,12.60,t)*ease(13.19,12.87,t)
   const stare=ease(12.71,13.04,t)*ease(13.39,13.22,t)
   const flinch=pulse(t,13.347,.115)
   a.joy=mix(a.joy,.89,carry)
   a.mouth=mix(sat(a.mouth+.12*chuckle-.19*catchBreath),.684,carry)
   a.mouth=sat(a.mouth*(1-.86*tickle-.82*stare)+.244*surprise)
   a.shut=mix(a.shut,1,sat(laugh+.21*chuckle))
   a.shut=mix(a.shut,1,sat(.4*pulse(t,12.44,.063)+.21*stare+.96*flinch))
   a.anger=(e.anger||0)*(1-.81*surprise-.39*stare)
   a.x+=2.41*surprise+1.48*stare
   a.y-=2.96*surprise+1.42*stare
   a.blush=.21*laugh+.13*surprise+.53*flinch+.21*pulse(t,14.38,.47)
   lift=1.6*laugh+2.4*tickle+7.5*surprise+2.1*stare-2.8*flinch
   tilt+=2.6*tickle+2.5*surprise+4.27*stare
   arch=3.2*laugh+.98*chuckle+4.2*surprise-1.7*stare
   tail=1.8*laugh+2.2*surprise-2.9*stare
   press=.68*tickle+.75*stare+.46*flinch-.97*surprise
   sway=1.41*surprise-1.7*stare-2.77*flinch
 }else if(t>=27&&t<30){
   const seen=ease(27.41,27.872,t)
   const lock=ease(28.677,29.834,t)
   const threat=pulse(t,28.621,.168)
   const start=seen*(1-lock)
   lift=2.6*start-2.41*lock+2.1*threat
   tilt+=2.6*start+.86*lock
   arch=-1.96*start+1.34*lock
   tail=-.83*start+.47*lock
   a.anger=sat(.181+.689*lock+.13*threat)
   a.x+=1.21*ease(27.414,27.545,t)-2.49*ease(28.101,28.206,t)+.42*threat
   a.y+=1.67*seen-.68*threat-2.36*lock
   a.shut=sat(a.shut+.18*lock+.14*pulse(t,27.918,.064))
   a.mouth=sat(.054+.29*start+.158*threat-.023*lock)
   press=.763*lock-.86*start
   sway=.734*threat-.514*lock
   pool=.207+.339*seen
 }else if(duel(t)){
   // The shoulders deliver the impulse. The brows initiate the squint,
   // the lid follows, then the lip line opens on the next short breath.
   // Never change the head transform or apply an extra free-jaw warp.
   const fast=t>=90,u=t-(fast?90:39)
   const sprint=1-ease(.46,1.22,u)
   const hold=ease(.023,.173,u)*ease(.794,.438,u)
   const brace=pulse(u,fast?.22:.258,.156)
   const release=pulse(u,.451,.126)
   const portrait=ease(fast?5.85:5.92,fast?6.11:6.26,u)*ease(fast?6.98:7.51,fast?6.57:7.22,u)
   const exhale=.5+.5*sin((fast?15.08:10.42)*u-1.28)
   const strain=sat((e.impulse||0)+.32*portrait)
   lift=-2.67-1.83*hold-1.86*strain+.63*release
   tilt+=.82*brace-.74*strain-.33*fast
   arch=-.88-.89*brace-.46*strain+.34*release
   tail=1.27+.96*sprint-.71*portrait
   const squeeze=.119+.146*hold+.051*brace+.064*strain
   a.shut=sat(a.shut+(1-a.shut)*squeeze)
   a.anger=Math.max(a.anger||0,1.06+.139*brace)
   a.mouth=mix(a.mouth,.272+.14*hold+.031*exhale+.063*release,sprint)
   a.mouth=sat(a.mouth+.067*(exhale-.45)*portrait)
   a.x+=.474*pulse(u,.119,.098)-.193*brace
   a.y+=.354*sprint+.307*strain
   a.wind=(a.wind??1)+.28*brace+.114*exhale
   a.impulse=(a.impulse||0)+.36*hold+.14*exhale*sprint
   if(t>=45&&t<46.375){
     const age=t-45,fix=ease(.36,.867,age),suck=pulse(age,.521,.238)
     a.shut=mix(sat(a.shut-.066*fix),1,ease(.205,.275,age)*ease(.369,.311,age))
     press=.14+.47*fix-.138*suck;sway=-.317+.98*fix+.16*sin(31*age)
     lift+=.953*(1-fix)-2.21*fix
     tilt+=1.14*fix-.781*suck
     arch+=.368*fix;tail-=1.45*fix
     a.pull=.428+.84*fix
     pool=.4+.247*suck
   }
 }else if(t>=66&&t<72&&e.cry>0){
   // Hold an intake of breath. Don't spend the tear on the wide:
   // it wells up, hangs on the lid, then spills as his chin gives.
   const intake=pulse(t,68.47,.23)
   const hold=ease(68.47,68.89,t)*ease(69.38,69.08,t)
   const fail=ease(68.74,69.38,t)*ease(70.73,69.88,t)
   const squeeze=ease(69.12,69.51,t)*ease(70.08,69.77,t)
   const gasp=ease(69.78,70.21,t)
   const tremor=pulse(t,69.18,.064)-.71*pulse(t,69.33,.081)+.54*pulse(t,69.53,.077)
   pool=ease(67.1,68.89,t)*(1-.23*ease(69.13,69.72,t))
   a.cry=e.cry*ease(68.91,69.51,t)
   a.shut=mix(a.shut,.196,hold*.76)
   a.shut=mix(a.shut,1,squeeze)
   a.mouth=sat((a.mouth+.096*intake)*(1-hold)+.062*pulse(t,69.33,.087)+.11*pulse(t,69.96,.115))
   a.x-=.76*hold+.38*fail+.18*tremor
   a.y-=.527*fail+.373*tremor
   a.mouth=sat(a.mouth-.041*tremor-.047*pulse(t,70.62,.1)+.049*pulse(t,71.04,.151))
   a.y-=2.21*ease(68.4,68.94,t)*(1-gasp)
   const cryOut=ease(69.912,70.227,t)*ease(71.718,71.147,t)
   const ache=pulse(t,70.295,.18)
   a.anger*=1-.29*cryOut
   a.shut=sat(a.shut-.158*ache+.172*pulse(t,70.834,.136))
   a.y+=.849*ache-.76*pulse(t,70.91,.189)
   a.x+=.702*pulse(t,70.381,.279)
   a.mouth=sat(a.mouth-.112*pulse(t,70.796,.093)-.074*pulse(t,71.397,.211))
   lift=3.1+2.44*intake+5.15*hold+6.52*fail-1.53*gasp+2.85*cryOut
   tilt+=1.25*intake-.99*fail+.47*tremor+1.33*ache-.28*cryOut
   arch=-1.3-1.37*hold-1.97*fail+.79*cryOut
   tail=-2.6-1.83*hold-2.45*fail-2.57*cryOut
   press=hold+.61*squeeze
   sway=-.66*hold+1.62*tremor+.69*pulse(t,69.91,.11)+1.38*ache-.43*cryOut
 }else if(t>=87&&t<90){
   // Hold the loss in the first look. The focus snap happens before
   // the chin dips and the last inhale exposes the upper incisors.
   const rise=ease(87.321,88.728,t)
   const see=pulse(t,89.127,.162)
   const aim=ease(89.188,89.546,t)
   const run=ease(89.668,89.985,t)
   const flare=pulse(t,89.641,.14)
   lift=3.54-5.21*rise+1.07*see-3.25*aim
   tilt+=1.19*rise-.91*aim-.756*flare
   arch=1.19*see-1.37*aim-.85*run
   tail=.764*rise+1.26*aim-.451*run
   a.shut=sat(a.shut+.074*rise-.079*see+.148*aim+.083*flare-.087*run)
   a.x+=1.147*see-.976*ease(89.173,89.246,t)+.531*run
   a.y+=.951*see+.58*aim-.24*run
   a.mouth=sat(a.mouth+.119*see+.034*aim+.244*run)
   a.pull=.453*rise+.417*aim
   a.anger+=.173*aim+.091*run
   press=.426*aim+.172*flare-.321*run-.373*see
   sway=-.647*rise-.913*aim+1.04*run+.128*sin(17.4*t)
   pool=.348*rise+.264*see+.183*aim-.183*run
 }else if(t>=96&&t<96.711){
   const u=t-96,brace=ease(.193,.502,u),inhale=pulse(u,.144,.109)
   const twitch=pulse(u,.401,.066)
   lift=1.64*inhale-3.141*brace
   tilt=1.943-2.426*brace+.636*twitch
   arch=.831*inhale-.928*brace-.37*twitch
   tail=-1.381*inhale+1.66*brace
   press=.244-.293*inhale+.5*brace+.193*twitch
   sway=-.813+.288*inhale+1.69*brace+.267*sin(22.1*t)
   pool=.545+.188*inhale-.116*brace
   a.pull=.42-.26*inhale+.713*brace
   a.impulse=(a.impulse||0)+.146*inhale+.183*twitch
 }else if(t>=99&&t<102){
   // A held breath, then a swallow. The right lid drops ahead of a
   // shudder in the lip; a voice from the side interrupts the grief.
   const lost=ease(99.373,100.517,t)
   const strike=pulse(t,100.53,.16)
   const cross=pulse(t,100.915,.263)
   const stop=ease(100.855,101.224,t)*ease(101.693,101.285,t)
   const blink=ease(100.972,101.147,t)*ease(101.373,101.186,t)
   const hear=ease(101.241,101.434,t)
   const look=ease(101.393,101.767,t)
   const echo=pulse(t,101.352,.085)-.39*pulse(t,101.455,.051)
   lift=.81+5.27*lost+1.94*strike+3.07*cross+1.73*stop-1.38*look
   tail=.36-3.95*lost-1.81*cross+1.26*look
   arch=-.59-1.86*lost-1.54*stop+1.44*hear
   tilt=.26-1.71*cross+.758*strike+1.52*stop+.416*hear
   press=.073*lost+.64*stop+.13*strike-.158*hear
   sway=-.87*cross+1.068*stop-.264*echo+.23*strike
   pool=.22+.735*lost-.278*stop+.107*look
   a.y-=1.266*cross+1.43*stop-1.58*hear-.451*echo
   a.x-=.73*cross+1.224*hear-.847*look+.92*echo
   a.shut=sat(mix(a.shut+.078*cross+.101*stop-.129*hear+.071*look,1,blink))
   a.mouth=sat((a.mouth-.116*cross)*(1-.967*stop)+.078*echo+.044*look)
   a.blush=.095*lost
 }else if(t>=102&&t<106.5){
   // Echo the same pinch, then let it go as he recognises his friends.
   const release=ease(104.19,105.27,t)
   const recognise=pulse(t,103.82,.245)
   lift=(5.54+2.42*recognise)*(1-release)
   tilt+=1.41*recognise
   arch=1.34*release
   tail=-2.6*(1-release)
   press=.58*pulse(t,104.08,.189)
   a.mouth*=1-.82*press
   a.blush=.26*release
   a.shut=sat(a.shut+.092*recognise+.132*release)
 }else if(t>=106.5&&t<109.5){
   a.shut=ease(.01,.958,a.shut)
   a.mouth=sat(a.mouth*.909)
   arch=3.5;tail=1.76;lift=1.2
   a.blush=.26
 }
 a.lift=lift;a.tilt=tilt;a.arch=arch;a.tail=tail
 a.press=press;a.sway=sway;a.pool=pool
 return a
}

// Apply the same warp to the skin, brows, both lid rims and lashes. This
// also lets the cheek patch in yuji.js reuse the *posed* vertex shader.
// yujiBrow: medial lift, side difference, arch and tail in mm.
// yujiAct: smile squint, jaw (slack < 0 < pressed), lateral mm, lid water.
const channels='uniform vec4 yujiBrow, yujiAct;\n'
const tissue=`
 float sideY=sign(p.x);
 float along=C((abs(p.x)-11.2)/45.2);
 float arcY=4.*along*(1.-along);
 float temple=smoothstep(2.,10.,abs(p.x))*(1.-smoothstep(56.,71.,abs(p.x)));
 float browY=mix(yujiBrow.x,yujiBrow.w,along)+arcY*yujiBrow.z;
 browY+=sideY*yujiBrow.y*(1.-.78*along);
 float above=smoothstep(9.,18.,p.y)*(1.-smoothstep(23.,48.,p.y));
 p.y+=visible*temple*above*browY;
 float eyeBand=smoothstep(-22.,-6.,p.y)*(1.-smoothstep(-2.,17.,p.y));
 float smile=yujiAct.x*visible*temple*eyeBand*(11.1*arcY-2.76*along*along);
 p.z-=.012*smile*(2.*p.y+smile);
 p.y+=smile;
 float jaw=visible*(1.-smoothstep(-77.,-43.,p.y));
 float pressY=C(yujiAct.y);
 float startle=C(-yujiAct.y)*visible*bell(q,vec2(0.,-66.),vec2(35.,19.));
 p.x+=jaw*(yujiAct.z-.027*pressY*p.x)-.398*startle*p.x;
 p.y+=jaw*pressY*(3.2-4.7*smoothstep(3.,26.,abs(p.x)));
 p.y+=startle*(.29*(p.y+63.)-2.7*smoothstep(2.,21.,q.x));
 p.z+=jaw*(.78*pressY-2.34*mouth*mouth);
`

// On the sprint, narrow glints follow the individual locks rather than
// the broadest plane of each ribbon. The scalp fade stays at the ear.
const rainComb=`
 if((clock>=39.&&clock<48.)||(clock>=87.&&clock<106.5)){
   float edgeAAf=1.-smoothstep(.081,.41,fwidth(x));
   float templeY=smoothstep(42.,69.,abs(local.x))*(1.-smoothstep(35.,62.,local.y));
   if(under>.5){
     // Mottle the cut edge, keeping real skin gaps at the lobe. A dark
     // clipped base turns to rose root before it meets the longer hair.
     float pY=local.y-.38*local.z;
     float qY=.263*local.z-.213*pY+.21*sin(.185*pY);
     float hairY=band(fract(qY)-.5,.09)*(1.-smoothstep(.16,.62,fwidth(qY)));
     float shadeY=noise(vec2(floor(qY)*3.6,.19*pY));
     float rootY=smoothstep(34.,71.,local.y+9.*shadeY+.17*local.z);
     paper=mix(paper,mix(accent*fill,base*key,.14+.33*light),.84*rootY);
     paper+=templeY*(.046+.067*hairY*shadeY)*mix(fill,key,.61);
     paper*=1.-.39*templeY*hairY*(1.-shadeY);
   }else{
     float grainY=noise(vec2(x*8.7+42.*seed+.34*sin(t*6.2),t*4.2));
     float stripeY=.56*x+.097*sin(t*4.+seed*19.)+.19-.23*t;
     float markY=band(stripeY,.019+.031*seed)*band(t-.53,.194);
     float rollY=local.y+.0037*local.x*local.x-.13*local.z;
     float lightY=band(rollY-69.+6.6*grainY-4.6*seed,2.41+1.86*seed);
     float turnY=smoothstep(-.39,.54,dot(n,L));
     float shaftY=.35+.65*turnY;
     float loadedY=smoothstep(.2,.78,seed);
     float combedY=band(x-.59+.43*t-.19*sin(2.*t+7.*seed),.022+.019*seed);
     vec3 warm=base*key*vec3(.947,.804,.72);
     vec3 shade=mix(accent*fill,shaved*key,.29);
     vec3 dye=mix(shade,warm,.09+.67*light+.14*turnY+.1*crown);
     paper=mix(paper,dye,.24+.18*light);
     paper*=1.-.145*(1.-turnY)-.096*templeY;
     paper*=1.-.227*combedY*loadedY*band(t-.47,.325)*edgeAAf;
     paper+=edgeAAf*shaftY*glaze*key*(.149*markY+.106*lightY*grainY);
     paper+=vec3(.082,.057,.047)*(grainY-.47)*edgeAAf;
     paper=mix(paper,ink,.204*edge*smoothstep(.31,.81,t)*edgeAAf);
     paper*=.856+.127*turnY+.066*grainY;
     float wetY=band(rollY-78.+13.*seed-6.*grainY,1.61+1.7*grainY);
     paper+=vec3(.196,.167,.174)*wetY*turnY*shaftY*grainY;
     if((clock>=87.&&clock<90.)||(clock>=99.&&clock<106.5)){
        paper*=vec3(.88,.93,.992)+.08*turnY;
        float dipY=smoothstep(.19,.83,t);
        float grooveY=x*.71+.211*sin(3.1*t+seed*4.)+.031*(grainY-.46);
        float veeY=smoothstep(-.027,.048,grooveY+.117*seed);
        float combY=noise(vec2(32.*grooveY+seed,2.1*t))-.521;
        float brightY=.126*band(grooveY-.031,.024)+.176*band(grooveY-.091,.017);
        float liftY=band(angle+.148*grainY+.092*seed-.168,.38);
        paper=mix(paper,shade*(.67+.42*light),.313*(1.-dipY)+.341*(1.-veeY)*(.32+.68*t));
        paper+=glaze*(brightY+.126*combY)*(.22+.78*liftY)*turnY*edgeAAf;
        float edgeY=smoothstep(.47,.96,t)*smoothstep(.13,.33,fwidth(x));
        paper=mix(paper,mix(shade,warm,.717),edgeY*.78);
     }
     if(clock>=99.&&clock<106.5){
        // Matted roots and caught ice. The narrow shine is continuous
        // over the clump fan but breaks where the strand twists away.
        float snowY=noise(vec2(t*11.43+seed*39.,x*37.+seed*83.));
        float catchY=band(rollY-73.+4.62*grainY-3.67*seed,1.17+1.56*grainY);
        float SC=(x-.66+seed*.27+.29*t)/.219; float shadeClump=exp(-SC*SC);
        float coldShade=.19*shadeClump+.17*(1.-smoothstep(.12,.62,t));
        paper*=vec3(1.,.966,1.113)-coldShade*edgeAAf;
        paper+=glaze*edgeAAf*(.124*catchY+.093*combedY)*snowY;
        paper+=vec3(.176,.212,.25)*edgeAAf*smoothstep(.75,.887,snowY)*smoothstep(62.,108.,local.y);
     }
     if(D.w>1.28&&D.w<1.38)paper=mix(paper,mix(shade,warm,.48+.19*turnY),.76);
   }
 }
`

// Short broken strokes comb back above the ear. Use strand coordinates
// on the moving sideburn and head coordinates on the clipped scalp.
const undercut=`
 if(under>.5){
   float h=local.y-.17*local.z;
   float comb=mix(5.7*x+.73*t+.34*sin(t*4.+seed),.42*(local.z-.26*h),cap);
   float skip=noise(vec2(floor(comb),h*.157+seed));
   float fade=1.-smoothstep(.16,.57,fwidth(comb));
   float hairline=band(fract(comb)-.5,.061+.073*skip)*fade;
   float nap=smoothstep(-14.,9.,h)*(1.-smoothstep(18.,45.,h));
   paper+=nap*(.036+.092*skip*hairline)*mix(fill,key,.72);
   paper*=1.-.36*nap*hairline*(1.-skip);
   paper=mix(paper,accent*fill,.47*smoothstep(44.,80.,h));
 }
`

// Set the short undercoat into the occiput rather than hanging a second,
// wider ellipsoid behind the ear. Read the actual horizontal skull rings
// once at bind time. The skin, sideburns and moving locks are read-only.
function taperNape(hair,skull){
 const {position:v,uv}=skull.geometry.attributes
 const nx=Math.round(1/uv.getX(1)),stride=nx+1,ny=Math.round(1/uv.getY(stride))
 const rows=[]
 for(let side=0;side<2;side++)for(let k=side;k<=ny;k++){
   const i=(side*(ny+1)+k)*stride,y=v.getY(i)
   if(abs(y)>74)break
   // The equator itself belongs to the cheek patch. The next meridian
   // and rear pole both belong to the back and determine its centre.
   const rear=v.getZ(i+nx),near=v.getZ(i+nx/2+1)
   const rz=(near-rear)/(1-sin(PI/nx))
   rows.push([y,abs(v.getX(i+nx/2)),rz,rear+rz])
 }
 rows.sort((a,b)=>a[0]-b[0])
 const g=hair.geometry,{position:p,tag}=g.attributes
 for(let i=0;i<p.count&&tag.getW(i)<-2.5;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   // The first camera ray through the part used to hit the flat rim
   // at z = 75.845 before the living locks behind it. Seat the rim
   // under both styles, without changing the meridians at the temples.
   if(z>42&&y>17){
      const part=ease(45,70,z)*ease(46,29,abs(x))*ease(86,61,y)
      p.setXYZ(i,x,y+2.7*part,z-11.8*part)
   }
   const fit=ease(3,-37,z)*ease(65,19,y)
   if(!fit)continue
   let j=1
   while(j<rows.length-1&&rows[j][0]<y)j++
   const a=rows[j-1],b=rows[j],w=sat((y-a[0])/(b[0]-a[0]))
   const rx=mix(a[1],b[1],w),rz=mix(a[2],b[2],w),cz=mix(a[3],b[3],w)
   const u=x/rx,vz=(z-cz)/rz,r=Math.hypot(u,vz)
   const angle=Math.atan2(u,-vz)
   // Start inside the existing stubble. A soft, irregular crossover
   // prevents the bottom row of the low-poly cap becoming an outline.
   const cut=y+18-42*ease(-93,-36,z)+2.6*sin(13*angle)+1.5*sin(24*angle)
   const pile=-1.64+3.1*ease(-8,8,cut)+1.57*ease(2,25,cut)
   p.setXYZ(i,mix(x,u*(rx+pile)/r,fit),y,mix(z,cz+vz*(rz+pile)/r,fit))
 }
 p.needsUpdate=true
 g.computeVertexNormals()
}

// Continue the cropped-skin tone into tiny sheared tufts, curving round
// the back of the head. Stroke spacing is measured on the head in mm.
const napeComb=`
 if(under>.5 && local.z<0.){
   float azY=atan(local.x,8.-local.z);
   float rankY=local.y+18.-42.*smoothstep(-93.,-36.,local.z);
   float arcY=81.*azY+.23*local.y*sin(azY)+.59*sin(.22*local.y+4.*azY);
   vec2 rowsY=vec2(.47*arcY,.132*local.y);
   float packY=noise(rowsY*vec2(.43,.69));
   float rootY=noise(vec2(floor(rowsY.x),rowsY.y));
   float nibY=abs(fract(rowsY.x+.31*packY)-.5);
   float fibreY=band(nibY,.064+.147*rootY)*(1.-smoothstep(.186,.67,fwidth(rowsY.x)));
   float rollY=dot(n,L);
   float napY=.36*clamp(.54*rollY+.51,0.,1.)+.52*smoothstep(.035,.102,rollY);
   vec3 clipY=mix(vec3(.111,.061,.133),vec3(.29,.169,.238),napY);
   clipY+=rim*(.028+.067*(1.-face))+key*(.032*packY+.026*rootY);
   float riseY=smoothstep(-4.,38.,rankY+9.*(packY-.5)+4.*fibreY);
   vec3 napTone=mix(clipY,paper,.849*riseY);
   napTone*=.95+.118*packY-.254*fibreY*(1.-.72*rootY);
   napTone+=key*.047*fibreY*rootY;
   float boundY=smoothstep(0.,31.,-local.z)*(1.-smoothstep(28.,62.,local.y));
   paper=mix(paper,napTone,boundY);
 }
`


const silkGrain=`
 if((clock>=9. && clock<15.)||(clock>106.45 && clock<109.5)){
   float temple=smoothstep(19.,49.,local.z);
   float high=smoothstep(23.,49.,local.y)*(1.-smoothstep(85.,119.,local.y))*temple;
   float rise=local.y+.00418*local.x*local.x+4.41*sin(.075*local.x+.53*stripe);
   float wave=noise(vec2(2.62+seed*5.4+x*3.1,t*3.2));
   float roll=high*exp(-pow(abs((rise-72.-4.91*wave)/12.3),2.));
   float roots=high*(1.-smoothstep(61.,85.,rise-2.*wave));
   float fibre=max(.0,1.-smoothstep(.39,.87,fwidth(x)));
   float streakY=1.-smoothstep(.134,.831,abs(x+.63*seed-.331*t));
   float undercoat=1.-smoothstep(.002,.07,abs(.413-D.w));
   float lineWeight=fibre*band(x-.38*sin(4.3*t+71.*seed)+.25,.016+.021*seed);
   vec3 groupTint=base*key*(.62+.198*light)+accent*fill*.176;
   paper=mix(paper,groupTint,roll*(.39+.258*wave));
   paper*=1.-.228*undercoat-.094*high*(1.-face);
   paper+=vec3(.047,.056,.063)*roll*(streakY*wave+.638*lineWeight);
   paper=mix(paper,accent*fill,.131*roots*(1.-streakY)+.098*high*fibre*(1.-wave));
   if(D.w>1.22 && D.w<1.49)paper=mix(paper,groupTint,.391);
   paper+=glaze*high*lineWeight*(.049+.096*wave);
 }
`
export function portrait({root,skin,ball,hair,depth,skull}){
 taperNape(hair,skull)
 parting(hair)
 const brow={value:new T.Vector4()},act={value:new T.Vector4()}
 const finish='vec3 beam=magnet-world;'
 hair.material.fragmentShader=hair.material.fragmentShader.replace(finish,undercut+rainComb+napeComb+silkGrain+finish)
 for(const {geometry,material:m} of root.children){
   if(!m?.defines||!(m.defines.SKIN||m.defines.INK||m.defines.BROW))continue
   if(m.defines.BROW){
     // Trim the tails in 3D and re-seat every filament on the new brow pad.
     const {position:p,tag}=geometry.attributes
     for(let i=0;i<p.count;i++){
       const x=p.getX(i),y=p.getY(i),t=tag.getX(i)
       const a=x+Math.sign(x)*(1.51-5.56*t),b=y+1.31-.64*t+.45*sin(PI*t)
       p.setXYZ(i,a,b,p.getZ(i)+depth(a,b)-depth(x,y))
     }
   }
   const seam='vec4 mat=modelMatrix*vec4(p,1.);'
   if(!m.vertexShader.includes(seam))throw Error('Yuji portrait: missing surface transform')
   m.uniforms.yujiBrow=brow;m.uniforms.yujiAct=act
   // Sample the iris in the lifted aperture, instead of carrying its
   // bottom edge upwards along with a half-open smiling lid.
   const track=m===ball?'local.y+=smile; D.w+=smile;\n':''
   m.vertexShader=channels+m.vertexShader.replace(seam,tissue+track+(m===skin?relief:'')+seam)
   if(m===skin||m===ball)m.fragmentShader=channels+m.fragmentShader
 }
 return (time,o)=>{
   brow.value.set(o.lift??0,o.tilt??.62,o.arch??0,o.tail??0)
   act.value.set(ease(.52,.92,o.joy||0)*sat(o.shut||0),o.press??0,o.sway??0,o.pool??0)
 }
}

// One pressure stroke and a lighter echo on each cheek. The vertical
// wound and oblique scar inherit the same pain envelope as the shared ink.
export const skinGLSL=`
 float cutTone=face*C(pain);
 float incision=p.x+42.09+.204*p.y+.94*sin(.26*p.y)+.14*grain;
 float taper=smoothstep(-70.,-48.,p.y)*(1.-smoothstep(-21.,-11.,p.y));
 float width=(.51+.26*H((p.y+25.)/10.)+.18*sin(.66*p.y))*taper;
 float seam=nib(incision,width);
 float lipLight=nib(incision-.95,.36*taper)*H((p.y+33.)/21.);
 float diagonal=p.y+36.+.53*(p.x-42.)+.26*sin(.53*p.x)+.12*grain;
 float nick=H((p.x-40.)/17.);
 float bevel=nib(diagonal+.92,.47*nick);
 float seam2=nib(diagonal,.49*nick);
 col=mix(col,vec3(.29,.069,.105)*mix(fill,key,.62),cutTone*(.74*seam+.52*seam2));
 col+=key*vec3(.256,.176,.133)*cutTone*(lipLight+.87*bevel);
 float stormY=smoothstep(27.,27.201,clock)*(1.-smoothstep(29.942,30.,clock));
 float coilY=H((clock-28.803)/.481)*stormY;
 col+=vec3(.108,.017,.011)*coilY*H((p.x+31.)/31.)*H((p.y+14.)/10.);
 col*=1.-.052*stormY*H((p.y-19.)/11.)*H((p.x+26.)/14.);
 float warmthY=.08+.15*joy+.12*C(yujiAct.y);
 col=mix(col,base*softskin,face*C(.13*slash+.29*echo+.38*joy*max(slash,echo)));
 col+=face*cheek*vec3(.062,-.085,-.053)*warmthY;
 col+=key*.072*face*raised;
 // Beads are in skin coordinates. The large, freely moving tear in
 // derma.js is kept optically distinct from these small rain contacts.
 float wetFace=smoothstep(66.01,67.43,clock)*(1.-smoothstep(71.9,72.,clock));
 float guardY=step(45.,clock)*(1.-step(47.,clock));
 wetFace=max(wetFace,guardY*.717);
 if(wetFace>.002){
  vec2 patches=(p+vec2(-2.41,.215*p.x))/vec2(9.33,8.13);
  vec2 cell=floor(patches);
  float seedR=hash(cell);
  float stockR=smoothstep(.744,.944,seedR);
  vec2 centerR=vec2(.29+.424*hash(cell+.31),.29+.37*hash(cell+5.37));
  centerR.y-=.081*smoothstep(68.,70.84,clock);
  vec2 z=(fract(patches)-centerR)/vec2(.105,.127)/(.53+.62*hash(cell-.71));
  float len=length(z),capR=1.-smoothstep(.53,1.2,len);
  float beadR=stockR*wetFace*face*(1.-smoothstep(.139,.49,fwidth(z.x)));
  beadR*=1.-.976*inside;
  col*=1.-beadR*(.227*capR+.135*nib(len-1.05,.174));
  float pearlR=H(length(z+vec2(.21,-.37))/.354)+.75*H(len-.83)*C(-z.y+.35*z.x)*capR;
  col+=vec3(.469,.621,.768)*pearlR*beadR;
  float cheekWet=H((incision-1.)/.503)*taper*(.22+.787*noise(vec2(p.y*.34,1.1)));
  col+=wetFace*face*vec3(.188,.221,.313)*cheekWet;
  col+=vec3(.214,.249,.277)*wetFace*spec*spec*.093*face*H((p.y+23.)/52.);
 }

 if(guardY>.5){
   // A small bead collects above the cheek, hangs under surface tension
   // and breaks free with the change of head angle.
   float runY=clamp(clock-45.357,0.,1.09);
   float fallY=9.7*runY+54.*runY*runY;
   float gravityY=p.y+21.4+fallY;
   float pathY=p.x+48.36+.00191*(p.y+17.)*(p.y+17.)+.15*sin(.39*p.y);
   float hangY=smoothstep(45.078,45.704,clock)*(1.-smoothstep(45.978,46.369,clock));
   float rY=.41+1.31*hangY;
   vec2 bead=vec2(pathY-.21*gravityY,gravityY*(.72-.177*hangY))/rY;
   float normY=length(bead);
   float bodyY=edgeAA(normY-1.);
   float spreadY=smoothstep(-.3,3.,gravityY)*(1.-smoothstep(3.,37.,gravityY));
   float trailY=spreadY*H(pathY/.739)*(1.-smoothstep(-27.,-20.,p.y));
   col*=1.-face*(.286*bodyY+.189*trailY+.088*nib(normY-1.17,.136));
   float reflectionY=H(length(bead-vec2(-.22,.409))/.241);
   reflectionY+=.741*H((normY-.78)/.16)*C(.27+.56*bead.x-bead.y)*bodyY;
   col+=face*hangY*(vec3(.978,.985,1.)*reflectionY+vec3(.248,.289,.314)*trailY*H((pathY-.319)/.23));
   float rawY=H(incision/2.57)*taper;
   col*=1.-face*vec3(.035,.132,.119)*rawY*(.34+.93*noise(vec2(.7*p.y,p.x*.09)));
   col+=key*face*vec3(.292,.143,.11)*lipLight*smoothstep(.27,.59,noise(vec2(p.y*.48,.093*p.x)));
 }
 // The small opening under a pressed lip should read as air, not a
 // broad stripe of tongue. Retain the cel edge and the enamel at release.
 float narrow=1.-smoothstep(3.,10.,opening);
 float closeLip=face*inside*narrow*(1.-C(joy))*(1.-max(rule,cornerLine))*(1.-.93*guardY);
 vec3 gap=mix(inkTone,vec3(.45,.139,.177)*key,.64*H((lower-.72)/1.7));
 gap=mix(gap,enamel,.93*grin*smoothstep(.135,.299,talk));
 col=mix(col,gap,.91*closeLip);
 float clench=bell(q,vec2(8.,-72.),vec2(12.,4.))*C(yujiAct.y);
 col*=1.-.105*face*clench;
 col+=key*.117*pad*C(yujiAct.y)*lipShine*lipPearl;
 ${laughLight}

 // D.y measures distance into the lower lid even when the eyelids fold.
 // Fill a curved pocket before any water escapes. A separate, smaller
 // pool on the other side stays caught; it doesn't mirror the tear.
 float rightY=step(0.,p.x);
 float water=yujiAct.w*(.77+.23*rightY)*(1.-.91*guardY*smoothstep(.56,.98,shut));
 float poolX=lidU-mix(.35,.54,rightY);
 float swell=H(poolX/.132);
 float extent=H((poolX+.025)/.31);
 float pocket=1.-smoothstep(.024,.157,abs(poolX));
 float depthY=water*(1.32*extent+2.86*pocket+.39*H((poolX-.19)/.075));
 float rimY=D.y-depthY;
 float lidMask=face*dip*(1.-upper)*arch*water;
 float bank=lidMask*edgeAA(rimY);
 vec3 sky=mix(vec3(.44,.53,.73)*fill,vec3(.77,.92,1.)*key,smoothstep(.2,2.2,D.y));
 col*=1.-.24*lidMask*H((rimY-.56)/.54);
 col=mix(col,sky,.44*bank);
 col*=1.-.24*bank*pocket*H((D.y-1.86)/.78);
 float sparkle=H((poolX+.027-.031*headLight.x)/.064)+.74*H((poolX-.133)/.027);
 float arcLight=nib(rimY+.39,.29+.29*swell)*extent;
 float pin=bell(vec2(poolX,rimY),vec2(-.026,-1.35),vec2(.03,.5));
 col+=vec3(.61,.79,.94)*lidMask*(arcLight*(.34+.72*sparkle)+.73*pin);
 col+=vec3(.47,.62,.77)*bank*nib(D.y-.82,.25)*extent;
 if(clock>=66.&&clock<72.){
   // Corrugator contraction is stronger at the medial end and crests
   // before the jaw. Naso-labial strain is softer on the far side.
   float holdF=face*smoothstep(1.6,9.7,yujiBrow.x);
   float frownF=p.y-17.23;
   float archF=q.x-6.22-.194*frownF+.47*sin(.36*frownF+.9*rightY);
   float loadF=H((frownF-2.61)/7.34)*holdF*(.853+.221*rightY);
   col*=1.-loadF*vec3(.172,.191,.17)*(nib(archF,.338)+.75*nib(archF-3.17,.219)+.52*H(archF/3.16));
   col+=key*.071*loadF*nib(archF+1.087,.491);
   float hingeF=H((p.y+44.83)/10.96);
   float labialF=q.x-19.04+(p.y+42.)*.612+.022*(p.y+43.)*(p.y+43.)-.192*sin(p.y*.378);
   float pullF=face*hingeF*smoothstep(.32,.83,talk)*(.71+.29*rightY);
   col*=1.-vec3(.052,.083,.104)*pullF*(H(labialF/3.31)+.691*nib(labialF,.371)*H((p.y+39.)/7.92));
   col+=key*vec3(.042,.029,.02)*pullF*H((labialF-3.1)/2.17);
   float bottomF=(1.-upper)*dip*arch*H((D.y-2.81)/5.89);
   col*=1.-vec3(.026,.12,.077)*bottomF*face*max(.31,holdF);
   col+=vec3(.089,.006,.021)*holdF*bottomF;
   float trembleF=nib(lower+1.293+.24*grain,.221)*H((x+.036)/.436);
   col+=key*vec3(.32,.202,.164)*trembleF*face*talk*(.29+noise(p*vec2(.43,.21)));
 }
 if(clock>=99.&&clock<106.5){
   float acheY=smoothstep(1.,8.7,yujiBrow.x)*face;
   vec2 frownY=vec2(p.x,p.y-16.6);
   float sideF=step(0.,p.x);
   float traceF=abs(frownY.x)-5.6-.177*frownY.y+.47*sin(frownY.y*.314+sideF);
   float depthF=H((frownY.y+1.93)/7.38);
   float foldF=nib(traceF,.46)*depthF+nib(traceF-2.97,.29)*H((frownY.y-3.)/4.1);
   float cheekF=bell(q,vec2(36.,-17.),vec2(22.,9.));
   float cheekGrain=noise(p.xy*vec2(.291,.412))-.411;
   float ledgeF=H((frownY.y-.87+pow(abs(p.x)*.064,2.))/11.)*H((p.x-18.)/14.);
   col*=1.-vec3(.146,.24,.26)*acheY*foldF;
   col*=1.-vec3(.095,.13,.127)*ledgeF*acheY;
   col+=key*vec3(.043,.034,.024)*nib(traceF+1.03,.66)*depthF*acheY;
   col+=vec3(.102,.018,.028)*acheY*cheekF*(.49+cheekGrain);
   float noseF=H((p.y+29.5)/13.7)*H((p.x-3.16)/4.16);
   float lipF=H((p.y+67.7)/9.4)*H(p.x/25.);
   col*=1.-vec3(.111,.113,.083)*acheY*(noseF+.872*lipF);
   col+=vec3(.093,.124,.163)*arcLight*lidMask*acheY;
   col*=1.-.164*lidMask*nib(rimY-.884,.289);
   col+=key*.179*nib(rimY+.077,.322)*swell*lidMask*acheY*shut;
   col*=1.-.139*(1.-talk)*lipF*acheY;
 }
`

export const eyeGLSL=`
 // Burnt honey beneath the reflected window. Match the meniscus on
 // the skin using the same horizontal lid parameter, not screen UVs.
 float irisMask=edgeAA(rad-.986)*(1.-spot);
 float heart=edgeAA(rad-pit-.057+.041*fire);
 vec3 darkIris=mix(col,pupil*shade,heart);
 darkIris*=vec3(.96,.89,.88)+.074*bottom;
 col=mix(col,darkIris,irisMask);
 float well=D.x-mix(.35,.54,step(0.,p.x));
 float sheenY=H((well+.027-.031*headLight.x)/.074)+.55*H((well-.133)/.022);
 float wetY=yujiAct.w*H(well/.32)*(1.-smoothstep(.67,.99,shut));
 col=mix(col,vec3(.63,.78,.95)*key,wetY*.39*H(D.y/.172));
 col+=wetY*vec3(.46,.63,.81)*nib(D.y-.071,.024)*(.24+sheenY);
 if(clock>=68.228&&clock<71.47){
   vec2 wetZ=Z+.048*D.z-.32*headView.xy+.114*gaze/iris;
   float hoodY=H((wetZ.y+.381+.11*wetZ.x*wetZ.x)/.092);
   float fringeY=smoothstep(-.849,-.602,wetZ.x)*(1.-smoothstep(.116,.719,wetZ.x));
   float lampY=H((wetZ.x+.31+.136*sin(4.*clock))/.081);
   float throwY=H((wetZ.x-.43)/.093)*H((wetZ.y-.32)/.062);
   col+=irisMask*vec3(.396,.54,.695)*(hoodY*fringeY*(.288+.385*lampY)+.579*throwY);
 }
 if(clock>=99.&&clock<106.5){
   vec2 glassY=Z+.027*D.z-.293*headView.xy+.101*gaze/iris;
   float sheenF=glassY.y+.197*glassY.x*glassY.x+.331;
   float bankF=H(sheenF/.149)*(.312+.688*H((glassY.x+.315)/.541));
   float slipY=smoothstep(101.165,101.436,clock)*(1.-smoothstep(102.641,103.059,clock));
   float memoryY=H((glassY.x+.796-.331*slipY)/.114)*slipY;
   float secondY=nib(sheenF-.127,.037)*H((glassY.x-.179)/.193);
   float showY=focus*clearF*(1.-spot);
   col+=vec3(.282,.364,.491)*showY*(bankF+.591*secondY)*(1.-memoryY);
   col+=vec3(.148,.184,.218)*wetY*nib(lowerGapF-.456,.171)*sheenY;
   col*=1.-.23*showY*memoryY*H((glassY.y+.09)/.48);
 }
 if((clock>=87.&&clock<90.)||(clock>=96.&&clock<96.711)){
   // Flame eating through the gantry, tilted and clipped by each cornea.
   float hotY=smoothstep(88.787,89.737,clock);
   float mixY=(.78+.113*sin(19.72*clock)+.132*cos(13.617*clock))*focus*clearF;
   vec2 B=Z+.111*D.z-.411*headView.xy+.15*gaze/iris;
   float ledgeY=B.y+.254*B.x*B.x-.19*B.x+.236;
   float ringY=H((B.x-.485+.323*headView.x)/.287);
   float grateY=H((B.x-.454-.227*B.y)/.033);
   float faceY=noise(vec2(B.x*12.1+1.07*sin(clock*4.),B.y*4.-6.3*clock));
   float bloomY=H((ledgeY-.183*faceY+.11)/.097)*ringY;
   float lineY=nib(ledgeY-.146*sin(3.82*B.x),.019)*H((B.x-.318)/.392);
   float flareY=length((B-vec2(.607-.227*headView.x,-.19))*vec2(.47,1.17));
   float brushY=H((ledgeY-.273*faceY+.128)/.32)*ringY*faceY;
   col*=1.-.314*spot;
   col+=mixY*vec3(.93,.218,.042)*(.464*bloomY+.54*brushY+.473*lineY)*(1.-grateY);
   col+=mixY*hotY*vec3(1.,.816,.41)*H(flareY/.074)*(.27+.76*H((clock-89.78)/.116));
   col+=mixY*vec3(.181,.344,.521)*nib(lowerGapF-.379,.144)*H((well+.043)/.326);
 }
 if(clock>=45.&&clock<46.375){
   // A red signal and the broken gantry bend in the cornea as the
   // head turns. The eyelids mask the reflection.
   vec2 cityY=Z+.29*gaze/iris+.079*D.z;
   cityY.y+=.187*cityY.x*cityY.x-.069*cityY.x;
   cityY.x+=.19*headView.x;
   float lensY=irisMask*clearF*focus;
   vec2 lampY=cityY-vec2(.574,.254);
   float coreY=edgeAA(length(lampY)-.072);
   float rimY=nib(cityY.y-.22,.026)*H((cityY.x-.31)/.583);
   float slitY=nib(cityY.x-.69-.28*cityY.y,.054)*H((cityY.y-.48)/.35);
   col*=1.-.28*lensY*slitY;
   col+=lensY*(vec3(.115,.137,.184)*rimY+vec3(.724,.217,.103)*(coreY+.51*H(length(lampY)/.181)));
 }
 if((clock>=46.375&&clock<47.)||(clock>=97.458&&clock<98.25)){
   vec2 B=Z-.122*headView.xy+.12*gaze/iris;
   float L=length(B-vec2(-.39+.187*headLight.x,.371));
   float pulse=.51+.19*sin(39.11*clock)+.18*sin(52.48*clock);
   float R=length((B-vec2(.274+.137*headView.x,-.579))*vec2(.45,1.61));
   col+=irisMask*(vec3(.86,.959,1.13)*H(L/.159)+vec3(1.,.233,.143)*H(R/.173)*pulse);
 }
 // A convex, corneal reflection of the skyline and the eight-lamp
 // apparition, occluded by the moving eyelids and independent of blink.
 if(clock>27.&&clock<30.){
   float hourY=smoothstep(28.48,28.866,clock)*(1.-smoothstep(29.591,29.963,clock));
   vec2 city=Z+.39*gaze/iris+.046*D.z;
   city.x+=.098*city.y+.023*sin(clock*5.);
   city.y+=.182*city.x*city.x;
   vec2 grid=vec2(8.7,18.7)*city;
   float row=hash(vec2(floor(grid.x*.45),1.));
   float windows=(1.-smoothstep(.22,.44,abs(fract(grid.x)-.5)))*(1.-smoothstep(.16,.39,abs(fract(grid.y)-.5)));
   windows*=smoothstep(.21,.24,city.y)*(1.-smoothstep(.38+row*.43,.42+row*.43,city.y));
   windows*=smoothstep(.48,.84,hash(floor(grid)))*focus*(1.-smoothstep(.36,1.,length(fwidth(city)*13.)))*H((city.x+.153)/.871);
   col+=vec3(.146,.215,.298)*windows*strengthF;
   col*=1.-.226*spot;
   vec2 origin=Z+.24*gaze/iris+vec2(.032*D.z-.041,.014)-.137*headView.xy;
   float dist=length(origin);
   float size=.113+.344*hourY;
   float fan=atan(origin.y,origin.x+.00001)+.51*clock+.31*hourY;
   float spoke=sin(fan*4.)*dist*.254;
   float ringY=H((dist-size*.68)/.008);
   float lampY=length(vec2(spoke,dist-size));
   float plate=H(spoke/.005)*smoothstep(.013,.045,dist)*(1.-smoothstep(size-.01,size,dist));
   float pins=H(lampY/.031)+.516*H(lampY/.075);
   float strength=hourY*clearF*focus;
   col=mix(col,col*vec3(.791,.44,.51),strength*H((dist-size)/.19));
   col+=vec3(1.,.18,.034)*strength*(.54*pins+.32*ringY+.224*plate+.632*H(dist/.041));
   col+=vec3(.94,.69,.44)*strength*(.73*H(lampY/.018)+.826*H(dist/.024));
   float wetLine=nib(lowerGapF-.611-.104*sin(D.x*24.+clock*7.),.136);
   col+=wetLine*strengthF*vec3(.51,.723,.837)*H((D.x-.45)/.324);
   float strand=veinF-.256-.67*sin(16.*D.x-1.17);
   col*=1.-vec3(.047,.157,.173)*nib(strand,.074)*corner*focus;
 }
`
