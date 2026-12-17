import {T,vec,sat,sin,cos,tau,PI,mix,ease,pulse} from './math.js'
import {tween} from './kata.js'
import {gait} from './duel.js'
import {snap,spring,handheld} from './motion.js'

// Stance is expressed in world units. The rate of each walker is different,
// but the sole stays put because stride * frequency is the tracking speed.
// The ballistic swing is separate from the heel / toe contact arc.
const speed=787.6,pace=[1.025,1.083,1.165],lead=[-.026,.341,.723]
export function footprints(t,i){
 const rate=pace[i],stride=speed/rate,size=i===2?.932:1
 const f=(t-9)*rate+lead[i],a=tau*f,x=(i-1)*627
 const z=-1450+(t-9)*speed+[0,129,-64][i]
 const ground=-855+74*size
 const marks=[0,1].map(j=>{
   const s=j?1:-1,h=f+.5*j,phi=h-Math.floor(h),u=sat(phi*2)
   const recover=ease(0,1,u),drive=.25-phi+recover-.5
   const lift=sin(PI*u)**2
   const pitch=lift*(.819*cos(PI*u)+.081)
   const footX=x+s*size*(i===1?102:i===2?79:89)
   const ankle=vec(footX+s*17*lift,ground+(113+47*cos(PI*u))*lift*size,z+stride*drive-57*lift*cos(PI*u))
   const yaw=s*(i===0?.116:i===1?.084:.052)
   return {ankle,pitch,yaw,stance:phi>=.5}
 })
 return {size,a,x,z,f,marks}
}

export function companions(t,d){
 const {actor,lens,air}=d
 const k=(t-9)/3,laugh=ease(10.13,10.72,t),answer=ease(10.29,10.88,t)
 for(const [i,name] of ['megumi','yuji','nobara'].entries()){
   const {a,f,x,z,size,marks}=footprints(t,i)
   const pose=gait(f,false),up=i===2?ease(9.87,10.69,t):0
   const winds=[.96,.83,1.12],sg=i-1
   const side=sin(a),c=cos(a),weight=Math.sin(a-.18),lift=cos(a*2-.58)
   // Eyes lead the head: the eye glance starts ~3 frames before the head.
   const glance=ease(9.11,9.6,t)*ease(11.9,11.2,t),glanceEye=ease(9.04,9.34,t)*ease(11.82,11.1,t)
   const giggle=sin(16.7*t+.7)*laugh
   const movement=up*ease(11.91,11.42,t),clavicles=[]
   for(let j=0;j<2;j++){
     const s=j?1:-1
     const sway=cos(a+j*PI-.18)
     // Humerus swing trails the opposite leg. Keep the elbow clear of
     // the jacket, and tilt the radial side of the wrist towards the body.
     const flute=sin(a+j*PI-.48),protract=i===2&&j?up:0
     const dx=i===1?-19+5*flute:-4+6*protract
     const dy=i===1?29+5*sway+4*giggle:5.4*flute-5+11*protract
     clavicles.push(vec(dx*s,dy,i===1?-9+5*flute:23*sway+18*protract))
     const lay=i===0?293:232
     pose[j].splice(0,6,lay+(i===0?6:i===2?34:44),196+25*sway,-74+61*sway,
       lay+(i===2?68:0)+9*sway-9*flute,-73+43*sway*sway+10*flute,47+171*sway)
     if(i===1)pose[j].splice(0,6,437,597+s*61+35*c+11*giggle,-27-s*34,
       101+s*3,659+15*s+6*c+6*giggle,-171+s*42)
     // Provide a knee hint in front of the leg axis, even at toe-off.
     pose[j][6]=107;pose[j][7]=-324;pose[j][8]=201+59*sin(a+PI*j)
   }
   if(up){
     let target=tween(pose,'peace',up)[1].slice(0,6)
     const arc=sin(up*PI)
     target[0]+=25*up+54*arc;target[3]+=movement*(23+26*sin(8.7*t))+43*arc
     target[4]+=35*movement;target[5]+=25*up+121*arc
     pose[1].splice(0,6,...target)
   }
   // Head turns cushion in with a little overshoot instead of a tween.
   const headTurn=[.096+.34*glance-.16*answer,-.31+.74*spring(9.43,t,.52,.62)-.52*snap(10.7,11.6,t),-.175-.26*glance+.27*snap(10.27,10.86,t)][i]
   const joy=[.02+.195*ease(10.68,11.75,t),.319+.65*laugh,.16+.73*answer][i]
   const look=[1.3+2.02*glanceEye,-1.63+3.91*ease(9.23,9.81,t)-.9*ease(10.6,10.78,t),-2.75*glanceEye][i]
   const nod=.023*sin(2*a-.77)+.018*sin(2*a-1.25)*(i===1?.6:1)+(i===1?-.136*laugh+.04*giggle:i===0?.043+.048*answer:-.025*up)
   const limbs={scale:size,clavicles,roll:-.026*weight,bank:.068*side+sg*.052*answer,nod,
      twist:(i===1?.056:.139)*cos(a-.18),turn:headTurn,
      lean:.017+.028*lift+(i===1?-.035*answer+.019*giggle:.012),
      hands:[4,i===2?2:4],
      handsWeight:[1,ease(.16,.847,up)],planted:marks.map(g=>g.ankle)}
   const breathe=sin(t*3.6+i)*2.4
   const body=[x+(i===1?34:45)*weight,-855+size*(827-17*lift+breathe+(i===1?6*giggle:0)),z]
   // Blinks lead each head turn (a turn starts with a blink).
   const turnBlink=[pulse(t,11.18,.07),pulse(t,9.39,.07)+pulse(t,10.68,.07),pulse(t,10.25,.07)+pulse(t,11.62,.07)][i]
   const h=actor(name,body,pose,{joy,shut:pulse(t,9.82+i*.37,.073)+turnBlink+(i===1?.87*laugh:i===2?.19*answer:0),
     mouth:i===0?.041*answer:i===1?.173+.58*laugh+.122*giggle:.08+.16*answer+.149*pulse(t,11.31,.171),
     anger:i===0?.27-.17*answer:0,x:look,y:i===2?1.07:.113,wind:winds[i],roll:-sg*up*.058+.012*sin(a+.3)},limbs)
   for(const [j,g] of h.guides.entries()){
     const q=marks[j],s=j?1:-1
     g.foot.rotateY(q.yaw);g.foot.rotateX(q.pitch)
     const wrist=g.palm.node,breath=sin(a+j*PI-.22)
     const blade=wrist.position.clone().sub(g.fore.position).normalize()
     const shape=(Y,normal)=>{
       const X=Y.clone().cross(normal).normalize()
       return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,X.clone().cross(Y)))
     }
     if(i===1){
       const axis=vec(-s,.05*s+.056*cos(3.41*t),-.06).normalize()
       wrist.quaternion.copy(shape(axis,vec(.258*s,.115,-1)))
       g.palm.flex(.151+.019*breath,4)
     }else{
       const axis=blade.clone()
       axis.x+=s*(i===2?.283:.053);axis.z+=.127+.072*breath;axis.normalize()
       const side=vec(.96*s,-.02,.58+.18*breath)
       if(i!==2||!j){
         wrist.quaternion.copy(shape(axis,side))
         g.palm.flex(.119+.04*breath,4,1,{2:[.036,.091,.065],3:[.112,.147,.093]})
       }else{
         const amt=ease(.082,.94,up)
         const goal=vec(-.205-.18*sin(7.2*t),1,.189).normalize()
         const normal=vec(-.22+.123*breath,-.082,-1)
         // Transport two vectors along a front arc. A slerp around a
         // near-antipodal forearm takes different arcs on successive ticks.
         const guide=vec(0,0,1)
         const roll=vec(1,0,0)
         const across=new T.Quaternion().setFromUnitVectors(guide,axis)
         across.slerp(new T.Quaternion().setFromUnitVectors(guide,goal),ease(.41,.997,up))
         const end=shape(goal,normal).premultiply(new T.Quaternion().setFromUnitVectors(goal,guide))
         const start=shape(axis,side).premultiply(new T.Quaternion().setFromUnitVectors(axis,guide))
         const yaw0=Math.atan2(roll.clone().applyQuaternion(start).y,roll.clone().applyQuaternion(start).x)
         const yaw1=Math.atan2(roll.clone().applyQuaternion(end).y,roll.clone().applyQuaternion(end).x)
         const phase=mix(yaw0<0?yaw0+tau:yaw0,yaw1<0?yaw1+tau:yaw1,amt)
         wrist.quaternion.copy(across).multiply(new T.Quaternion().setFromAxisAngle(guide,phase))
             .multiply(new T.Quaternion().setFromAxisAngle(roll,PI/2))
         g.palm.flex(mix(.148,.972,amt),2,amt,{portrait:amt,2:[-.074*amt,-.04*amt,-.023*amt],3:[-.1*amt,-.047*amt,-.087*amt]})
       }
     }
   }
 }
 const early=1-ease(9.41,10.66,t)
 const track=-1332+(t-9)*speed
 // Walking-backwards operator: the step bob is small and soft, the rest is
 // irregular hand-held drift instead of pure sines.
 const hh=handheld(t,6,1.4)
 lens([6*sin(2.4*t),133+393*k+4*sin(5.72*t),track],4650-2090*k+380*early,
      -.121+.271*k+hh.az,.051+.008*cos(t*6.4)+hh.alt,-.012*cos(t*2)+hh.roll,0,28)
 air.density=.023;air.alpha=.48
}
