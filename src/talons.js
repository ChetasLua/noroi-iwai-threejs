import {T,vec,group,ease,pulse,sin,cos,profile} from './math.js'
const down=vec(0,-1,0)
export const fingerLength=[249,276,254,203,212]

// Reaction, not the strike. All tracks are in the reflected side's *own*
// coordinates. +x abducts either arm, +z reaches towards the opponent.
// Absolute-time curves also evaluate correctly for reverse seeks and for
// independent shutter samples. The earlier collision solver is unchanged.
const release=84.576,landing=85.435,lost=86.68
const tracks=keys=>keys[0].slice(1).map((_,i)=>profile(keys.map(row=>[row[0],row[i+1]])))
const active=t=>t>release&&t<87
const entry=t=>ease(release,release+.159,t)
const {exp}=Math
// A continuous impulse response, with zero slope on arrival.
function returnWave(t,w,k){
 if(t<=0)return 0
 return (1-exp(-31*t))*sin(w*t)*exp(-k*t)
}

// Rows: wrist in side space [mm], palm flex, lateral drift and roll
// [radians relative to the forearm]. The retrieved + hand is thrown out
// wide; the off hand reaches forward and recovers after the braced side.
const sweepPlus=tracks([
 [release,1503,-1483,-866,-.38,-.48,-.64],
 [84.741,1694,-1338,-827,-.29,-.23,-.51],
 [84.943,2078,-914,-489,.536,-.047,-.442],
 [85.124,2185,-784,-118,.432,-.193,-.792],
 [85.286,2114,-978,146,.28,-.19,-.84],
 [landing,1914,-1403,347,-.04,.12,-.59],
 [85.538,1551,-1927,421,-.31,.27,-.33],
 [85.732,1449,-1666,652,-.49,-.12,-.47],
 [85.931,1637,-1471,541,-.14,.08,-.68],
 [86.235,1444,-1638,503,-.23,-.09,-.51],
 [86.487,1338,-1724,548,-.04,-.19,-.36],
 [lost,1151,-1981,287,.15,.04,-.51],
 [86.817,1123,-2072,74,-.21,.16,-.62],
 [87,1197,-2028,151,-.09,.04,-.47]
])
const sweepMinus=tracks([
 [release,1411,-1811,-288,-.19,.04,.39],
 [84.744,1507,-1537,142,.22,.08,.61],
 [84.921,1438,-1111,1137,.29,-.16,.47],
 [85.071,1261,-958,1351,.07,-.23,.19],
 [85.247,1379,-1127,1187,-.19,-.25,.11],
 [landing,1502,-1502,928,-.34,.06,.24],
 [85.584,1471,-1885,510,-.07,.18,.68],
 [85.781,1568,-1611,707,-.29,-.04,.55],
 [85.965,1463,-1791,361,-.09,.07,.31],
 [86.242,1256,-1943,231,.03,-.16,.44],
 [86.541,1234,-1922,46,.12,.07,.32],
 [lost,1137,-2014,-29,.02,.08,.17],
 [86.859,1076,-2096,-103,-.19,-.13,.26],
 [87,1133,-2061,38,-.11,-.04,.38]
])
const plusPole=tracks([
 [release,1,-.17,-.84],[84.928,.84,-.49,-.96],[85.163,.71,-.66,-.73],
 [landing,1,-.41,-.88],[85.571,1,-.17,-.65],[85.943,.98,-.34,-.91],
 [lost,.78,-.15,-.86],[87,.87,-.18,-.81]
])
const minusPole=tracks([
 [release,1,-.17,-.84],[84.874,1.12,-.58,-.45],[85.112,1.08,-.69,-.39],
 [landing,1,-.42,-.65],[85.651,1.14,-.22,-.62],[85.942,.99,-.38,-.86],
 [lost,.82,-.15,-.77],[87,.91,-.12,-.85]
])

// Extension / tendon closure / fan width. The softer outer two fingers
// trail the index; the opposing thumb stays on its own diagonal.
const fan=tracks([
 [release,0,0,0],[84.726,.2,.43,.19],[84.986,.91,.05,.86],
 [85.19,.78,.12,.74],[85.413,.29,.22,.39],[85.537,1,.01,1],
 [85.755,.04,.94,.28],[85.977,.35,.36,.47],[86.259,.17,.43,.31],
 [86.514,.53,.13,.54],[lost,.44,.06,.47],[86.828,.04,.6,.06],[87,.17,.46,.18]
])
const lag=[.009,.026,.048,.071,.037],opening=[-.293,-.083,.114,.364,-.376]
const strength=[.8,.91,1.05,1.16,.63]
function knuckle(t,j,attack,root){
 const age=t-lag[j]-(attack?0:.045)
 if(age<=release)return 0
 const w=entry(age),thumb=j===4
 const spread=fan[2](age),ext=fan[0](age)
 const kick=returnWave(age-landing,20,6)
 const yieldAfter=returnWave(age-lost,16,7)
 const curl=fan[1](age)+.18*yieldAfter-.13*kick
 const load=strength[j]*curl
 if(root){
   const x=-.204+(thumb?.143:.221)*ext-.422*load
      +.119*kick+.027*sin((age-release)*10+j*.76)
   const z=(thumb?-.874:(j-1.5)*.119)+opening[j]*(spread+.13*kick)
   root.rotation.x+=(x-root.rotation.x)*w
   root.rotation.z+=(z-root.rotation.z)*w
 }
 return w*(.33*load-.113*ext-.092*kick+.053*yieldAfter)
}
// Flex the middle joint progressively, with a smaller return at the
// terminal joint. Beyond 69% of the digit even the tip of the nail travels
// as one rigid hook. Used by both the geometry and the sampling witness.
function crook(p,L,angle){
 const h=-p.y/L
 if(!angle||h<=.219)return p
 const hinge=(y,z,a)=>{
  const x=p.y-y,d=p.z-z,c=cos(a),s=sin(a)
  p.y=y+x*c-d*s;p.z=z+x*s+d*c
 }
 hinge(-.661*L,29,-.512*angle*ease(.551,.687,h))
 hinge(-.371*L,5,-angle*ease(.219,.551,h))
 return p
}
// Save the two sweeps once, never the spherical knuckle. Restore exact
// positions AND authored normals when seeking back through the strike.
function articulate(digits){
 const p=vec()
 const bind=digits.map(o=>o.children.slice(0,2).filter(m=>m.isMesh).map(m=>{
   const g=m.geometry,{position,normal}=g.attributes
   return {g,position,normal,rest:position.clone(),restN:normal.clone()}
 }))
 const current=digits.map(()=>0)
 return (j,angle)=>{
   if(current[j]===angle)return
   current[j]=angle
   for(const {g,position,normal,rest,restN} of bind[j]){
    if(!angle){
     position.array.set(rest.array);normal.array.set(restN.array)
    }else{
     for(let i=0;i<position.count;i++){
      crook(p.fromBufferAttribute(rest,i),fingerLength[j],angle)
      position.setXYZ(i,p.x,p.y,p.z)
     }
     g.computeVertexNormals()
    }
    position.needsUpdate=normal.needsUpdate=true
    g.boundingSphere=null
   }
 }
}

export function motion(sign,side,upper,lower,palm,digits,flesh){
 const shoulder=vec(783,-557,-33),A=744,B=866
 const P=vec(),E=vec(),D=vec(),bend=vec(),direction=vec()
 const path=sign===1?sweepPlus:sweepMinus
 const pole=sign===1?plusPole:minusPole
 const tip=vec(),joint=new T.Quaternion(),rot=new T.Euler(),drag=articulate(digits)
 const pose=(o,a,b)=>{
    o.position.copy(a);o.quaternion.setFromUnitVectors(down,direction.subVectors(b,a).normalize())
 }
 const place=(t,s,aim)=>{
   const attack=sign===1,reach=ease(0,.31,s),cut=ease(.31,.78,s),peak=pulse(s,.578,.193)
   if(attack){
    P.set(1235+reach*877-cut*2510, -1889+reach*1840-cut*607+peak*305,274+333*reach+777*peak+302*cut)
   }else P.set(1104+270*reach+256*peak,-2049+reach*211+peak*294,265+reach*386-cut*939)
   P.x+=41*sin(1.8*t+sign);P.y+=23*cos(t*1.7)
   if(aim&&attack&&aim.retrieve>0){
     const r=aim.retrieve
     P.lerp(vec(1503,-1483,-866),r)
     P.x+=446*sin(Math.PI*r)
     P.z+=781*sin(Math.PI*r)
   }
   if(aim&&attack&&aim.weight>0){
     P.lerp(side.worldToLocal(aim.point.clone()),aim.weight)
   }
   const follow=active(t)
   const f=follow?entry(t):0
   const hit=follow?returnWave(t-landing-(attack?0:.036),18.9,6.8):0
   const drop=follow?returnWave(t-lost-(attack?.028:0),17.3,6.2):0
   if(follow){
    tip.set(path[0](t)+24*hit,path[1](t)-43*hit-37*drop,
       path[2](t)+(attack?63:-56)*hit-41*drop)
    P.lerp(tip,f)
   }
   D.subVectors(P,shoulder)
   const raw=D.length(),limit=A+B-7
   // A soft reach limit avoids a derivative jump at a fully extended elbow.
   const len=Math.max(Math.abs(B-A)+8,limit-.5*(limit-raw+Math.hypot(limit-raw,45)))
   D.normalize();P.copy(shoulder).addScaledVector(D,len)
   bend.set(1,-.17,-.84)
   if(follow)bend.lerp(tip.set(pole[0](t),pole[1](t),pole[2](t)),f)
   bend.addScaledVector(D,-D.dot(bend)).normalize()
   const along=(A*A-B*B+len*len)/(2*len)
   E.copy(shoulder).addScaledVector(D,along).addScaledVector(bend,Math.sqrt(Math.max(0,A*A-along*along)))
   pose(upper,shoulder,E);pose(lower,E,P)
   palm.position.copy(P)
   direction.set(.26-.18*reach-(attack?.96*cut:0),-.9+(attack?1.47*peak:0),.18+(attack?.98*reach:.18)).normalize()
   if(aim&&attack&&aim.weight>0){
     const model=side.matrixWorld.clone().invert()
     const dir=aim.direction.clone().transformDirection(model)
     direction.lerp(dir,aim.weight).normalize()
   }
   palm.quaternion.setFromUnitVectors(down,direction)
   palm.rotateY(attack?-.42-.82*peak-.22*cut-.824*(aim?.weight||0):.39)
   if(follow){
     // Roll last about the palm's own longitudinal axis. This allows a
     // loose hand to trail without letting the cuff steer the fingers.
     rot.set(path[3](t)+.257*hit-.171*drop,
             path[5](t)+(attack?-.329:.283)*hit-.137*drop,
             path[4](t)+.137*hit+.081*drop,'XZY')
     joint.setFromEuler(rot).premultiply(lower.quaternion)
     palm.quaternion.slerp(joint,f)
   }
   flesh(t)
   for(const [j,o] of digits.entries()){
    const stretch=attack?pulse(s,.554+.014*j,.151):.16*peak
    o.rotation.x=-.21-.069*sin(t*2.82+j*.614)+.19*stretch
    o.rotation.z=j===4?-.94-.23*stretch:(j-1.5)*(.143+.108*stretch)
    drag(j,follow?knuckle(t,j,attack,o):0)
   }
 }
 return Object.assign(place,{upper,lower,palm,digits,side,sign})
}

// Same palm and finger pivots as the visible mesh, no simulation state,
// no assignment to the actual guardian, and no dependence on elapsed frames.
export function sampler(){
 const side=group(null),upper=group(side),lower=group(side),palm=group(side)
 const fingers=fingerLength.map((v,j)=>group(palm,j===4?-114:(j-1.5)*72,j===4?-80:-223,j===4?16:0))
 const solve=motion(1,side,upper,lower,palm,fingers,()=>{})
 const target=fingers.slice(0,4).map(()=>vec())
 const x=vec(),y=vec(),z=vec(),centre=vec()
 side.matrixAutoUpdate=false
 return (time,pose,space)=>{
   centre.copy(space(vec()))
   x.copy(space(vec(1,0,0))).sub(centre).normalize()
   y.copy(space(vec(0,1,0))).sub(centre).normalize()
   z.copy(space(vec(0,0,1))).sub(centre).normalize()
   side.matrix.makeBasis(x,y,z).setPosition(centre)
   side.updateMatrixWorld(true)
   solve(time,pose.swipe,pose.aim)
   side.updateMatrixWorld(true)
   for(let j=0;j<4;j++){
    const L=fingerLength[j],tip=target[j].set(0,-.99*L,187)
    if(active(time))crook(tip,L,knuckle(time,j,true))
    tip.applyMatrix4(fingers[j].matrixWorld)
   }
   return target
 }
}

