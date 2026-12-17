import {T,PI,tau,sin,cos,max,min,abs,sat,ease,vec,v,lerp,mix,group,Quilt,add,ell,wire,shell,alignSleeve,alignLeg,profile} from './math.js'
import {metal,meat,cloth,material,ink} from './surface.js'
import {acting} from './acting.js'
import {face} from './face.js'

import {costume,bend,reaction} from './dynamics.js'
const black='#101124',brass=metal('#c59850'),seam=cloth('#454665')
const fold=(p,a,t)=>p.multiply(vec(1+.025*sin(a*9+4*t)+.032*cos(a*4-6*t),1,1+.033*sin(a*8-4*t)))
const elbow=(p,a,t)=>{p.y+=14*sin(a*2.16+t*9)*sin(t*PI);return fold(p,a,t)}
function fasten(p,x,y,z,size=11){
 const q=group(p,x,y,z)
 ell(q,brass,0,0,0,size,size,size*.46,20)
 add(q,new T.TorusGeometry(size*.77,.9,5,16),metal('#f0d087'),0,0,size*.36)
 const arr=[];for(let j=0;j<16;j++){let r=j*.43;arr.push([r*sin(j*.64),r*cos(.64*j),4])}
 wire(q,metal('#7e5024'),.89,arr,false,16)
}
// Hands are jointed at the wrist. Every pose rebuilds the three phalanx
// angles, including a separate saddle joint for the thumb.
export function hand(parent,tint,side){
 const node=group(parent),p=group(node);p.scale.x=side
 const rings=[],skin=meat(tint),nail=meat('#ffdfcd')
 shell(p,skin,[[-15,28,22],[12,36,25],[47,47,21],[81,44,20],[99,38,15],[100,28,6],[100,1,1]],24)
 for(let i=0;i<4;i++){
   const x=32.5-22*i,y=87-4*abs(i-1)
   let base=group(p,x,y,0),q=base,links=[]
   for(let j=0;j<3;j++){
    let r=(11.94-(i===3?1:0))-j*1.3,h=[42,29,24][j]*[.958,1,.917,.76][i]
    links.push(q)
    shell(q,skin,[[-5,r*.61,r*.59],[0,r*.93,r*.9],[h*.21,r,r*.97],[h*.79,r*.924,r*.901],[h*.98,r*.886,r*.84],[h*1.12,r*.4,r*.38],[h*1.13,.5,.5]],13)
    if(!j)ell(q,skin,0,-1,1,r,r*.94,r,12)
    if(j===2)ell(q,nail,0,h*.65,8.3,r*.66,h*.31,1.31,10)
    q=group(q,0,h,0)
   }
   rings.push(links)
 }
 for(let i=0;i<4;i++){
   let x=(i-1.5)*21
   wire(p,meat('#dd9988'),.54,[[x*.43,17,23.62],[x*.86,43,21.3],[x,78,17.2]])
 }
 const thumb=group(p,35,19,-3)
 ell(thumb,skin,0,27,0,19,46,17,16)
 const end=group(thumb,0,56,-1)
 ell(end,skin,0,17,0,14,31,13,14)
 return {node,flex(close=0,pose=0,weight=1){
   for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const bone=rings[i][j],extended=(pose===1||pose===2)&&i<2||pose===3&&i===0
    const k=extended?mix(.12,.03,weight):close;
    bone.rotation.x=-mix(.132+.037*i,[1.36,1.57,1.24][j],k)
    bone.rotation.z=j===0?mix((.10*i-.105)*(1-.86*k),pose===2?(i?.21:-.21):i?-.097:.138,extended?weight:0):0
   }
   thumb.rotation.set(-.31-.63*close,0,-.86+.95*close);end.rotation.set(-.031-.76*close,0,.72+.21*close)
 }}
}
function sleeve(root,a,b,suit,suk,stage){
 const p=group(root)
 const cuff=stage===1||stage===3
 const r=[71,61,94,83][stage],filled=suk&&stage<2
 const mat=filled?suk:suit
 const rows=[]
 for(let i=0;i<=20;i++){
  let t=i/20,y=t*300
  let rad=filled?(1-.29*t+.14*sin(PI*t)):(1.13-.24*t+.061*sin(t*6.4)+.097*sin(t*21)*t)
  if(stage===1)rad*=1-.26*t
  if(stage===2)rad*=1.02
  let w=r*rad
  if(i===0||i===20)w*=.88
  rows.push([y,w,w*.93])
 }
 shell(p,mat,rows,32,filled?(a=>a):elbow)
 ell(p,mat,0,6,0,r*1.05,61,r*.96)
 if(!filled){
   for(let j=0;j<4;j++){
    let t=.17+.19*j,depth=15,a=j*2.23
    const pts=[]
    for(let h=0;h<=5;h++){
     let u=h/5,phase=a+u*1.54,frac=t+u*.084,rad=rows[Math.min(20,Math.round(frac*20))][1]*1.018
     let pt=elbow(vec(rad*sin(phase),frac*300,rad*.93*cos(phase)),phase,frac)
     pts.push(pt)
    }
    wire(p,j%2?seam:cloth(black),1.55,pts,false,7)
   }
   if(cuff){
    let w=stage===1?42:66
    shell(p,suit,[[259,w,w],[272,w+3,w+4],[286,w+4,w+3],[304,w+1,w],[304,w*.8,w*.8]],30)
    if(stage===1)fasten(p,0,281,w,7)
   }
 }else{
   for(let t of [.142,.276]){
    let r1=r*(1-.29*t+.14*sin(PI*t))*1.03
    shell(p,cloth('#1b1020'),[[300*t,r1,r1*.94],[300*t+20,r1,r1*.94]],32)
   }
 }
 return p
}
function boots(root,shoes){
 const foot=group(root)
 ell(foot,shoes,0,-17,51,64,43,131)
 ell(foot,cloth('#090b18'),0,-48,51,66,26,137)
 shell(foot,shoes,[[-50,61,74],[-4,66,79],[46,62,66],[88,60,63],[100,56,58]],28)
 for(let j=0;j<4;j++)wire(foot,cloth('#595163'),3.3,[[-33,53-13*j,52+6*j],[7,46-13*j,71+7*j],[35,46-13*j,52+6*j]])
 return foot
}
// Tailoring lines are evaluated on the jacket surface rather than a decal.
// A forked crease under each arm and short diagonal folds break flat areas.
function uniform(miko,shade){
 return material(shade,`
   float a=abs(local.x),h=local.y,front=smoothstep(41.,106.,abs(local.z));
   float side=sign(local.x)*sign(local.z);
   float u=a/192.;
   float crease=0.,silk=0.;
   for(int i=0;i<4;i++){
      float f=float(i);
      float wh=mod(f,2.)<.5?1.:-1.;
      float low=51.+51.*f+side*8.;
      float slope=wh*(.19+.037*f);
      float d=h-low-(a-97.)*slope+.0013*(a-77.)*(a-77.);
      float gate=smoothstep(71.,195.,a+34.*wh);
      crease+=gate*(.48*H(d/7.9)+.52*H((d+4.)/3.7));
      silk+=gate*H((d-7.5)/5.8);
   }
   float pull=h-306.-.838*(a-61.)+.00165*(a-126.)*(a-126.)-side*8.;
   float puck=smoothstep(72.,168.,a);
   crease+=puck*(.72*H(pull/9.)+H((pull+18.-.21*(a-123.))/5.));
   silk+=puck*.569*H((pull-8.)/14.);
   float shoulder=H((h-512.+.35*(a-114.))/13.)*smoothstep(39.,176.,a);
   silk+=.87*shoulder;
   float ink=smoothstep(.38,.49,crease);
   col+=key*.056*smoothstep(.21,.31,silk)*front*soft;
   col*=1.-front*(.198*crease+.278*ink);
   col+=.49*shineEdge+.04*key*smoothstep(.69,.75,shine);
   col*=.69+.31*smoothstep(.116,.151,facing);
   col*=1.-.387*smoothstep(482.,557.,h)*(1.-smoothstep(71.,169.,a));
   col+=rim*.009+vec3(.009)*sin(3.19*h-2.24*a)*.43;
 `,{sheen:miko?.73:.33})
}
function torso(parent,model,clothM,id){
 const suit=clothM,collar=id==='yuji'?cloth('#a11c29'):cloth('#20223b')
 const girly=model.f
 const pale=meat(model.skin)
 const neck=material(model.skin,`
   float tendon=H((abs(p.x)-(23.-.32*(643.-p.y)))/6.3);
   float shadow=smoothstep(556.,702.,p.y)*.51+.19*H((p.y-645.)/38.)*smoothstep(-3.,38.,local.z);
   col=(base*direct+.27*shineEdge)*mix(vec3(1.),vec3(.37,.12,.26),shadow);
   col*=1.-.16*tendon;
 `)
 shell(parent,neck,[[445,99,84],[546,80,73],[590,59,55,0,-5],[649,girly?37:48,46,0,-7],[706,46,48,0,-9],[735,42,46,0,-13]],46)

 if(model.suk){
  // Muscle volumes displace a single seamless chest. The bands are evaluated
  // on that same surface so their silhouette follows it from every angle.
  const abdomen=material(model.skin,`
    float u=abs(p.x),vY=local.y;
    float front=smoothstep(2.,65.,local.z);
    float cut=H(u/4.62)*H((vY-342.)/179.);
    cut+=H((u-79.-.04*(vY-283.))/9.)*H((vY-267.)/119.);
    cut+=H((vY-358.-.00095*(u-73.)*(u-73.))/6.3)*H((u-76.)/94.);
    cut+=.36*H((vY-246.)/91.)*H((u-37.)/56.)*powc(.5+.5*cos((vY-130.)*.104),9.);
    float armpit=H((u-179.+.0015*(vY-390.)*(vY-390.))/12.)*H((vY-391.)/79.);
    float sideStriation=.14*sin(vY*.118+u*.107)*H((u-117.)/20.)*H((vY-302.)/79.);
    vec3 hue=base*direct+shineEdge*.53+key*shine*.056+vec3(.048,.021,.019)*(1.-l);
    hue*=1.-front*(.27*cut+sideStriation+.23*armpit);
    hue*=1.-.33*H((vY-556.)/61.)*H(u/65.);
    hue*=.958+.06*noise(p*.43);
    float bandGap=vY-343.-.0039*u*u;
    float arch=1.-smoothstep(10.,13.,min(abs(bandGap),abs(bandGap-76.)));
    float collar=1.-smoothstep(7.,10.,abs(vY-509.-.002*(u-73.)*(u-73.)));
    float cross=smoothstep(7.,11.,u)*(1.-smoothstep(136.,160.,u));
    float notch=1.-smoothstep(7.,10.,abs(u-132.+abs(vY-267.)*.6));
    float ink=front*max(max(arch,collar)*cross,notch*smoothstep(164.,177.,vY)*(1.-smoothstep(289.,313.,vY)));
    col=mix(hue,vec3(.084,.037,.095)*direct,ink);
  `)
  const mesh=new Quilt()
  const rx=profile([[0,135],[98,138],[207,154],[337,176],[433,209],[513,221],[546,191],[574,136],[609,59]])
  const rz=profile([[0,103],[95,105],[207,108],[337,123],[433,127],[513,108],[546,91],[574,83],[609,54]])
  mesh.patch(121,96,(u,w)=>{
    let a=(u-.5)*tau,y=609*w,x=rx(y)*sin(a),z=rz(y)*cos(a),r=abs(x)
    const bell=(xx,yy,wx,wy)=>Math.exp(-(((r-xx)/wx)**2+((y-yy)/wy)**2))
    z+=sat(cos(a)*2)*(39*bell(109,426,86,79)-9*bell(0,414,11,73)+14*bell(45,309,42,35)+16*bell(41,246,43,34)+17*bell(43,181,46,37)+11*bell(120,270,27,67)+7*bell(78,521,68,10))
    return [vec(x,y,z)]
  });mesh.mesh(parent,abdomen)
  shell(parent,cloth('#3c1a36'),[[-115,207,161],[-94,209,162],[-31,211,161],[26,204,155],[85,161,140],[117,148,121]],56,fold)
  const sash=cloth('#5d2c47')
  for(let i=0;i<3;i++)shell(parent,sash,[[36+24*i,198-i*18,155-i*9],[55+24*i,191-i*18,154-i*9]],58,(p,a)=>{p.y+=7*sin(a*3+i)+9*cos(a);return p})
  return
 }
 let fem=girly?.874:1
 const jacket=group(parent);jacket.scale.x=fem
 shell(jacket,uniform(model.miko,model.miko?'#f7f2e9':id==='megumi'?'#1b213a':'#202443'),[[-103,186,145],[-90,187,141],[-23,183,139],[82,166,128],[193,150,120],[239,158,125],[292,166,126],[370,191,142],[462,219,147],[516,237,125],[550,203,117],[569,148,98],[590,95,84],[596,41,38]],65,fold)
 const trim=model.miko?cloth('#a32535'):seam
 // Piped seams, layered placket and brass spiral clasps.
 for(let s of [-1,1]){
  wire(jacket,trim,2.4,[[s*56,584,72],[s*124,556,92],[s*194,531,91],[s*221,508,68]])
  wire(jacket,trim,1.62,[[s*207,405,47],[s*154,297,65],[s*133,201,66],[s*149,76,65]])
 }
 if(!model.miko){
   wire(jacket,cloth('#101023'),3.1,[[84,525,126],[42,488,149],[23,420,155],[5,210,128],[8,49,140],[0,-64,144]])
   for(let j=0;j<5;j++)fasten(jacket,45-j*5,476-j*103,[146,149,135,126,143][j],13)
 }
 if(model.miko){
   const x=cloth('#ab1b35')
   for(let s of [-1,1]){
     const panel=new Quilt()
     panel.patch(14,7,(t,r)=>[vec(s*(114-132*t+(r-.5)*60),568-274*t,124+37*t+11*r+(s>0?7:0))])
     panel.mesh(jacket,x)
   }
 }else{
  const red=id==='yuji'
  const h=id==='gojo'?669:637
  const shape=(p,a,t)=>{
    p.y+=t*(10*sin(2*a+.7)+8*cos(3*a+.6))
    p.z+=5*sin(3*a+8*t)
    if(id==='gojo'){
     const back=Math.exp(-(((a-2.16)/.68)**2))
     const bunch=Math.exp(-(((a-.32)/.39)**2))
     const pinch=Math.exp(-(((a+.47)/.32)**2))
     p.y+=(44*back-9*bunch-29*pinch)*t*t
     p.z-=pinch*t*(14+2*sin(21*t+a))
     const thumb=Math.exp(-(((a+.065)/.276)**2))*ease(587,641,p.y)
     p.y-=17*thumb
     p.z-=21*thumb
     p.z+=bunch*(7.3*sin(10*t-.71+3.7*a)+3*cos(23*t+a*2.3))*t
    }
    return p
  }
  const stand=material('#20223b',`
   float y=local.y,x=local.x;
   float roll=st.y;
   float front=smoothstep(0.,79.,local.z);
   float stress=y-593.+.19*x+12.*sin(.027*x);
   float valley=H((stress-1.)/9.)*H((x-17.)/91.);
   float crease=H((stress+8.)/6.)*H((x-16.)/89.);
   float piping=H((roll-.715)/.053);
   float edgeFold=H((roll-.862)/.087);
   float bend=smoothstep(-.3,.68,dot(n,L));
   float line=roll-.672;
   float path=st.x*923.;
   float thread=H(line/.0043)*smoothstep(.05,.41,cos(path));
   float grain=sin(1.73*y+.46*x)*cos(2.54*x+.28*y);
   float linen=noise(vec2(x*1.1+.92*y,2.04*y));
   col=base*mix(fill*vec3(.46,.47,.631),key,.22+.58*bend+.097*smoothstep(571.,664.,y));
   col+=vec3(.029,.036,.063)*crease*front+vec3(.022,.027,.057)*piping;
   col*=1.-.38*valley*front-.41*edgeFold-.19*H((roll-.657)/.0056);
   col+=vec3(.064,.069,.11)*H((roll-.742)/.016)*(.282+.61*soft);
   col+=vec3(.086,.093,.151)*thread+.063*rim*powc(1.-facing,2.57);
   col+=vec3(.03,.031,.042)*(.36*grain+linen-.5);
   float garden=smoothstep(.19,.89,-n.x)*smoothstep(592.,664.,y);
   col+=vec3(.038,.063,.052)*garden*(.34+.66*powc(1.-facing,1.26));
  `)
  shell(jacket,stand,[[502,110,115],[539,121,130],[570,114,132],[604,113,123],[h-24,119,122],[h,129,130],[h+3,124,125],[h,118,119]],64,shape)
  shell(jacket,cloth('#0b0c1c'),[[525,78,69],[h-27,106,102],[h-5,114,114]],64,shape)
  const hem=[]
  for(let i=0;i<=48;i++){let a=tau*i/48;hem.push(shape(vec(128*sin(a),h,129*cos(a)),a,1))}
  if(id!=='gojo')wire(jacket,red?cloth('#e7453c'):seam,2.1,hem,false,67)
  if(red){
   const q=add(jacket,new T.TorusGeometry(133,32,16,56),collar,0,573,-1);q.rotation.x=1.32
  }
  fasten(jacket,71,559,105)
 }
}
export function character(scene,id,small=false){
 const body=group(scene),pelvis=group(body),chest=group(pelvis)
 const actor=face(chest,id,small),m=actor.m
 actor.root.position.set(0,755,20)
 actor.root.scale.setScalar(m.f?1.142:1.134)
 const suit=cloth(m.miko?'#ebe4dc':m.blond?'#cabaa0':id==='megumi'?'#141d34':'#181a33',.78)
 const pants=cloth(m.suk?'#ddd9cf':m.miko?'#a62030':'#161831',.53)
 const shoes=cloth(id==='yuji'?'#ba2d33':'#261e2b')
 const skin=m.suk?meat(m.skin):null
 const tailoring=torso(chest,m,suit,id)
 ell(pelvis,m.suk?cloth('#31192d'):pants,0,0,0,163,113,127)
 const guides=[],spring=reaction(),clothSim=costume({...actor,chest,pelvis},id)
 if(tailoring){actor.watch=tailoring.watch;clothSim.pieces.push(tailoring.tie)}
 const joints=[-1,1].map((s,i)=>{
   const {arm,fore}=tailoring?.sleeves[i]??{arm:sleeve(chest,0,0,suit,skin,0),fore:sleeve(chest,0,0,suit,skin,1)}
   const palm=hand(chest,m.skin,s)
   const leg=sleeve(pelvis,0,0,pants,null,2),shin=sleeve(pelvis,0,0,pants,null,3),foot=boots(pelvis,shoes)
   // Late two-arm coupling is solved with world-space contact anchors,
   // without evaluating the trunk, inertia or lower-body IK a second time.
   const reach=(goal,pole,direction,up,amount,grip)=>{
     const q=chest.getWorldQuaternion(new T.Quaternion()).invert()
     const A=arm.position.clone(),W=palm.node.position.clone().lerp(chest.worldToLocal(goal.clone()),amount)
     const B=bend(A,W,chest.worldToLocal(pole.clone()),303,284,vec(s,-.6,-.4))
     alignSleeve(arm,A,B,300);alignSleeve(fore,B,W,300)
     const axis=direction.clone().normalize(),side=axis.clone().cross(up).normalize(),front=side.clone().cross(axis)
     const basis=new T.Matrix4().makeBasis(side,axis,front)
     palm.node.quaternion.slerp(q.multiply(new T.Quaternion().setFromRotationMatrix(basis)),amount)
     palm.node.position.copy(W);palm.flex(mix(.13,grip,amount),4)
   }
   guides.push({arm,fore,palm,leg,shin,foot,reach})
   return (p,gesture,shoeTarget,handTarget,pole,wrist,weight=1,highArc=false)=>{
    const shoulder=vec(s*(m.f?179:205),486,0)
    const [el,wr,kn,ank]=[0,3,6,9].map(i=>vec(p[i]*s,p[i+1],p[i+2]))
    if(tailoring)wr.x+=s*62*ease(100,-55,wr.y)
    if(handTarget)wr.copy(chest.worldToLocal(v(handTarget).clone()))
    const constrain=m.suk||highArc
    if(constrain){
      // Transport the elbow plane with the wrist through the overhead
      // throw. A static elbow hint flips while crossing the sternum.
      const axis=wr.clone().sub(shoulder).normalize()
      el.set(s*168,0,-246).applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,-1,0),axis)).add(shoulder)
    }
    if(pole)el.copy(chest.worldToLocal(v(pole).clone()))
    el.copy(bend(shoulder,wr,el,303,284,vec(s,-.6,-.4)))
    const hip=vec(s*95,0,0)
    if(shoeTarget)ank.copy(pelvis.worldToLocal(v(shoeTarget).clone()))
    kn.copy(bend(hip,ank,kn,398,402,vec(.15*s,0,1)))
    alignSleeve(arm,shoulder,el,300);alignSleeve(fore,el,wr,300)
    if(constrain){
      const a=el.clone().sub(shoulder).normalize(),b=wr.clone().sub(el).normalize()
      const x=b.clone().cross(a).normalize(),basis=new T.Matrix4()
      arm.quaternion.setFromRotationMatrix(basis.makeBasis(x,a,x.clone().cross(a)))
      fore.quaternion.setFromRotationMatrix(basis.makeBasis(x,b,x.clone().cross(b)))
    }
    palm.node.position.copy(wr)
    palm.node.quaternion.copy(fore.quaternion)
    palm.node.rotateY(s*1.36)
    palm.node.scale.setScalar(.93); palm.flex(gesture===4?.12:.98,gesture)
    if(gesture===1||gesture===2||gesture===3){
      const to=new T.Quaternion().setFromEuler(new T.Euler(.04,-s*.56,-s*.082))
      palm.node.quaternion.slerp(to,weight);palm.flex(mix(.12,.97,weight),gesture,weight)
    }
    if(wrist)palm.node.rotation.set(...wrist)
    alignLeg(leg,hip,kn,300);alignLeg(shin,kn,ank,300)
    foot.position.copy(ank)
    foot.rotation.x=Math.atan2(ank.z-kn.z,kn.y-ank.y)
    foot.rotation.y=s*.14
    if(shoeTarget)foot.quaternion.copy(pelvis.getWorldQuaternion(new T.Quaternion()).invert()).multiply(body.quaternion)
   }
 })
 const finishCostume=m.design.costume?.({actor,body,pelvis,chest,guides,clothSim,suit,pants,small})
 return {...actor,body,pelvis,chest,guides,clothSim,simulate(t){body.updateWorldMatrix(true,true);actor.hair.userData.simulate?.(t);clothSim.simulate(t,actor.pose.wind.value);this.dress?.(t);finishCostume?.(t,this)},poseAt({center=[0,0,0],yaw=0,roll=0,pitch=0,turn=0,nod=0,lean=0,twist=0,bank=0,limbs,hands=[0,0],emotion={},scale=1,time=0,hit=0,planted=[],handsAt=[],poles=[],wrists=[],handsWeight=[],highArc=false}={}){
  body.visible=true;body.scale.setScalar(scale);body.position.copy(v(center))
  body.rotation.set(0,yaw,0)
  pelvis.rotation.set(pitch,0,roll,'ZYX')
  const delta=spring(time,body.position,hit).clone().applyQuaternion(body.quaternion.clone().invert())
  chest.position.set(0,delta.y*.39,0)
  chest.rotation.set(lean+delta.z*.0026,twist,bank-delta.x*.0025,'YXZ')
  actor.root.position.z=20+31*nod
  actor.root.rotation.set(nod,turn,emotion.roll||0,'YXZ')
  const expression=acting(id,time,emotion)
  actor.express(m.design.expression?.(time,expression)??expression,time)
  for(let i=0;i<2;i++)joints[i](limbs[i],hands[i],planted[i],handsAt[i],poles[i],wrists[i],handsWeight[i],highArc)
  return this
 }}
}

