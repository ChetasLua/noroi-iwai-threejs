// One mesh from the buried clavicle return to the heel of the hand.
// Coordinates in local millimetres of wheel.arm's mirrored side. The
// independent rig nodes, hardware and palm are read only.
import {T,vec,Quilt,tau,cos,sin,ease,profile} from './math.js'

const G=x=>Math.exp(-x*x)
const columns=96,rows=184,stride=columns+1
// Distance from elbow; first station under the shoulder and last inside
// the heel. Additional stations at the fossae and bracer returns.
const station=profile([[0,-965],[12,-909],[36,-700],[61,-395],[81,-146],
 [104,0],[121,123],[143,376],[158,553],[166,642],[176,812],[184,902]])
const width=profile([[-965,2],[-956,56],[-921,131],[-869,188],[-799,228],
 [-710,237],[-633,230],[-536,213],[-479,195],[-369,199],[-290,185],
 [-176,158],[-94,147],[-28,147],[14,145],[65,153],[126,182],[196,202],
 [305,192],[414,173],[488,158],[554,153],[581,152],[600,145],[657,136],[728,128],
 [793,124],[826,124],[834,127],[853,112],[878,88],[902,52]])
const depth=profile([[-965,3],[-956,64],[-921,138],[-870,208],[-790,247],
 [-704,256],[-622,232],[-542,205],[-456,193],[-358,204],[-270,201],
 [-159,164],[-78,146],[-16,135],[25,137],[103,154],[168,187],[238,199],
 [344,181],[430,166],[525,155],[554,154],[583,152],[603,146],[657,138],[728,130],
 [803,124],[826,126],[834,128],[862,103],[902,57]])

// Angular distances are periodic. The two edges of the UV island have
// identical shape and relief even on the back of the triceps.
function relief(h,a,sign){
 const x=sin(a),f=cos(a),t=h+744
 const lat=ease(-.16,.79,x),front=ease(-.12,.82,f),back=ease(-.12,.84,-f)
 const wave=(center,extent)=>G(2*sin(.5*(a-center))/extent)
 let r=0,b=0,ao=0,lip=0
 // A shallow crease returns into the adjacent belly rather than slicing
 // all the way round the arm. Both margins travel with the muscle.
 function groove(d,w,m){
  const u=d/w,hollow=G(u),shelf=G((u+1.41)/1.36)
  r+=m*(.28*shelf-.77*hollow)
  ao+=m*.019*hollow
  lip+=m*.0057*shelf
 }
 // Three converging deltoid heads, rolling toward the lateral insertion.
 const cap=G((t-76)/171),head=G((t-62)/154)
 r+=cap*(31*wave(1.41+.0014*t,.71)+17*wave(.48+.0015*t,.57)
    +25*wave(2.34-.0018*t,.63))
 // The deltoid ends as a tapered wedge in the humerus, not a dark
 // transverse ring. The central tendon continues through that boundary.
 const valley=G((a-1.65)/.73)
 const insertion=91+194*valley-50*f
 const border=wave(1.61,1.07)*(1-.66*G((a-1.47)/.44))
 groove(t-insertion,37,9.7*border*G((t-172)/183))
 r+=13.54*wave(1.47,.42)*G((t-236)/101)
 r+=8.43*wave(.89,.57)*G((t-193)/121)
 groove(189*(a-.83-.00171*t),31,5.3*head)
 groove(177*(a-2.15+.00168*t),29,4.9*head)
 const fold=G((t-113-28*sign)/132)*wave(-.36+.0017*t,.49)
 ao+=.29*fold+.32*G((t+11)/180)*ease(.34,.93,-x)
 r-=12*fold
 // The anterior head shortens and lifts over its tendon in flexion.
 // b is signed excursion from the unloaded profile.
 const belly=G((h+318)/161),tail=G((h+152)/133)
 const bi=wave(.19+.00052*(h+216),.84)
 const triceps=wave(2.71-.00129*(h+279),.88)
 r+=belly*(27*bi+34*triceps+9*wave(-2.62,.53))
 b+=45*G((h+369)/148)*bi-12*tail*bi-8*belly*triceps
 const split=G((h+273)/181),path=1.13+.00076*(h+310)+.000003*(h+238)**2
 groove(177*(a-path),23,15.7*split)
 groove(174*(a-2.09+.00147*(h+288)),26,12.6*G((h+262)/153))
 groove(157*(a+.97+.00142*(h+290)),21,9.7*split)
 r+=21*wave(1.53+.0019*(h+226),.46)*G((h+208)/138)
 r+=11*G((h+135)/114)*wave(.15,.28)
 // Offset epicondyles straddle the hinge, with a projecting posterior
 // tip. The inside of the bend has an oblique valley and two margins.
 const lipAxis=h-28*x+10
 const dimple=G((h+26)/86)*wave(1.37,.38)
 r+=18.7*G((h+25)/47)*wave(1.84,.53)+15.6*G((h+58)/55)*wave(-1.67,.54)
 r+=24.8*G((h-8)/58)*wave(3.03,.67)-8.6*dimple
 b+=13*G((h-3)/74)*back
 ao+=.119*dimple
 const pit=G(lipAxis/18),roll=G((lipAxis+31)/27)+.86*G((lipAxis-27)/24)
 b+=front*(12.1*roll-17.4*pit-9*G(h/97))
 r+=front*(4.6*roll-5.8*pit)
 ao+=.156*front*pit
 lip+=.045*roll*front
 // Supinator and extensor masses under one envelope, with the radial
 // ridge spiralling diagonally towards the thumb side of the bracer.
 const swell=G((h-201)/167),sweep=G((h-271)/219)
 const k=1.41-.00134*h
 r+=25*wave(k,.52)*swell+19*wave(2.34-.00072*h,.65)*swell
 r+=13.1*wave(-.77+.0017*h,.58)*sweep
 b+=15*G((h-124)/99)*wave(.73,.56)+9*G((h-156)/141)*lat
 groove(174*(a-k+.44),22,12.1*sweep)
 groove(169*(a-k-.58),26,14.3*G((h-263)/209))
 groove(153*(a-2.51+.00076*h),18,8.1*G((h-326)/198))
 groove(h-125-82*x,17,7.13*G((h-101)/103)*front)
 const cords=G((h-437)/136)*ease(577,498,h)
 r+=cords*(7.6*wave(.54,.19)+6.34*wave(1.18,.17)+6.16*wave(2.17,.23))
 // Tuck the skin inside the original metal, not the reverse.
 const press=G((h-589)/14),cuff=ease(514,577,h)
 r=r*(1-cuff)+4.27*G((h-548)/26)-2.45*press
 b*=1-cuff
 ao+=.27*ease(551,589,h)+.08*press
 ao*=1-ease(814,872,h)
 const off=17*G((t-75)/162)-166*ease(-38,-221,t)+9*G((h-168)/143)
 const offset=-21*G((t+81)/104)-12*G((h+288)/219)
 return {x:(width(h)+r)*x+off,z:(depth(h)+r)*f+offset,
    dx:x*b,dz:f*b,ao,lip,inner:front*pit}
}

const marbling=`
 {
   float hA=D.x;
   float thetaA=6.2831853*(st.x-.5);
   float deltoidA=H((hA+692.)/173.);
   float rootA=H((local.x-616.)/97.)*H((local.y+655.)/195.);
   float tissueA=min(.66,D.y+.29*rootA+.23*D.w);
   vec3 rollA=base*mix(shade,light,smoothstep(-.51,.71,e))*(.804-.31*night);
   col=mix(col,rollA,.14*(1.-night)*smoothstep(.1,.44,facing));
   col*=1.-tissueA*vec3(.89,.98,.79);
   col*=1.+vec3(.077,.062,.031)*smoothstep(209.,827.,hA);
   float strandA=thetaA*29.+.014*hA+.66*grain;
   float fiberA=sin(strandA)*(1.-smoothstep(1.34,3.23,fwidth(strandA)));
   float crossA=H((hA+347.)/197.)+H((hA-224.)/221.)+.85*deltoidA;
   col+=key*(D.z*(.33+.47*soft)+.019*fiberA*crossA*(1.-tissueA));
   col+=rim*max(0.,-.754*n.y+.09*n.z)*(.026+.036*ember)*(1.-night);
 }
`

// Renderless bind: no world transforms, no scene.update and no writes to
// the solved shoulder, elbow, wrist, cuff, hand, or their ancestors.
export function giantArm({side,upper,lower,palm,m,sign}){
 const rings=[],skin=new Quilt()
 skin.patch(columns,rows,(u,w,i,j)=>{
  const h=station(j),a=i===columns?-.5*tau:(u-.5)*tau
  const f=relief(h,a,sign)
  if(!i)rings.push({h,samples:[]})
  rings[j].samples.push(f)
  return [vec(f.x,-h,f.z),[h,f.ao,f.lip,0]]
 },true)
 // Close the two buried ends. Only the proximal end can ever become
 // visible on extreme shoulder rotation.
 for(let i=1,k=rows*stride;i<columns-1;i++){
  skin.I.push(0,i,i+1,k,k+i+1,k+i)
 }
 const mesh=skin.mesh(side,m.stone('#c6cbd7',marbling,{defs:{TAGGED:1}}))
 mesh.name='Eightfold / continuous arm '+(sign===1?'R':'L')
 const g=mesh.geometry,{position,normal,tag}=g.attributes
 for(const a of [position,normal,tag])a.setUsage(T.DynamicDrawUsage)
 g.boundingSphere=new T.Sphere(upper.position.clone(),2030)
 const u=vec(),v=vec(),lat=vec(),fwd=vec(),mid=vec(),inward=vec(),centre=vec()
 const p=vec(),q=vec(),thumb=vec()
 return function pose(t){
  u.subVectors(lower.position,upper.position).normalize()
  v.subVectors(palm.position,lower.position).normalize()
  lat.crossVectors(v,u)
  // The production IK soft stop keeps this well away from zero.
  if(lat.lengthSq()<1e-9)lat.set(1,0,0).applyQuaternion(upper.quaternion)
  lat.normalize()
  mid.copy(u).add(v).normalize()
  inward.crossVectors(mid,lat).normalize()
  const half=u.angleTo(v)*.5,flex=ease(.11,1.51,2*half)
  const sa=sin(half),ca=cos(half)
  // Arc fillet, tangent to the two straight spans at the tangent points.
  // The bend radius exceeds the deepest flexor, so the valley does not
  // invert on contact. Carry the olecranon back over the solved elbow.
  const R=263,K=sa/Math.max(.51,ca),L=R*K
  const sag=R*(1/Math.max(.51,ca)-1)
  thumb.set(1,0,0).applyQuaternion(palm.quaternion)
  const twist=.27*thumb.dot(fwd.crossVectors(v,lat))
  let k=0
  for(const {h,samples} of rings){
   if(h<=-L||h>=L){
    const axis=h<0?u:v
    centre.copy(lower.position).addScaledVector(axis,h)
    fwd.crossVectors(axis,lat)
   }else{
    const s=h/L
    const angle=.5*s*(3*half-K+(K-half)*s*s)
    fwd.copy(inward).multiplyScalar(cos(angle)).addScaledVector(mid,-sin(angle))
    centre.copy(lower.position).addScaledVector(inward,R/ca).addScaledVector(fwd,-R)
   }
   const recover=.77*sag*G(h/(124+L*.75))
   const pronate=twist*ease(56,774,h)
   const c=cos(pronate),s=sin(pronate)
   for(const f of samples){
    const dx=f.x+f.dx*flex,dz=f.z+f.dz*flex-recover
    p.copy(centre).addScaledVector(lat,dx*c+dz*s).addScaledVector(fwd,dz*c-dx*s)
    position.setXYZ(k,p.x,p.y,p.z)
    tag.setW(k++,f.inner*flex)
   }
  }
  position.needsUpdate=true
  tag.needsUpdate=true
  g.computeVertexNormals()
  for(let k=0;k<position.count;k+=stride){
   p.fromBufferAttribute(normal,k).add(q.fromBufferAttribute(normal,k+columns)).normalize()
   normal.setXYZ(k,p.x,p.y,p.z)
   normal.setXYZ(k+columns,p.x,p.y,p.z)
  }
  g.boundingSphere.center.copy(upper.position)
 }
}

