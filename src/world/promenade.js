// East exit. A damaged cantilever has buckled the service rack and
// seven panels of cladding. Coordinates in mm above road level.
import {vec,sin,cos,random,tau} from '../math.js'
const tar=0x201d2d,ivory=0xc1b1a8,blue=0x414965,verdigris=0x457984
const brown=0x73524a,glass=0x283144,steel=0x5d5363
const coat=[0x897681,0x776875,0x493e51,0x7e7067,0x493e46]
export function promenade(b,dirt){
 const r=random(21741)
 for(const [x,z,a,s] of [[11240,7220,-1.032,1],[-6630,11300,.251,-1]]){
  const p=(u,h,v)=>vec(x+u*cos(a)-v*sin(a),h,z+u*sin(a)+v*cos(a))
  const axis=vec(-sin(a),0,cos(a))
  const bar=(i,j,w,d,c=steel,m=1)=>b.beam(p(...i),p(...j),w,d,c,m,axis)
  const tilt=(i,u)=>i<4?u*61:-u*97
  const poses=s>0?[3616,3568,3504,2841,1142,937,718,544]:[1683,857,2193,2948,3260,3173,3211,3322]
  const deck=(i,h=0,v=0)=>[i*1086-3840+tilt(i,v*.001),poses[i]+h-.087*v+.127*(i-3)*v,-v]
  for(let i of [0,2,5,7]){
   const top=deck(i,0,175),rise=top[1]
   const bottom=[top[0]+r(-138,283),-129,168]
   const bent=rise<2100
   const knee=[top[0]+(bent?r(451,853):r(-133,152)),.473*rise,213]
   bar(bottom,knee,175,163,blue)
   bar(knee,top,175,163,blue)
   bar([bottom[0],0,184],[bottom[0],236,184],261,291,brown,0)
   bar(knee,deck(i<4?i+1:i-1,-104,337),61,74,steel)
  }
  for(let i=0;i<7;i++){
   const L=(n,v,h=0)=>deck(n,h,v)
   for(let v of [152,1370]){
    bar(L(i,v),L(i+1,v),164,84,brown)
    for(let h of [-103,91])bar(L(i,v,h),L(i+1,v,h),27,156,steel)
    const mid=[0,1,2].map(k=>(L(i,v)[k]+L(i+1,v)[k])*.5)
    const block=mid.slice();block[1]+=71
    bar([mid[0],mid[1]-91,mid[2]],block,36,148,tar)
   }
   bar(L(i,-27,126),L(i,1517,126),57,79,ivory)
   // Broken and pulled-away corrugations, on the original supports.
   for(let j=0;j<5;j++){
    const v=j*295
    if(r()>.794)continue
    const bent=i===2||i===3||i===5
    const drop=bent?r(94,561):r(19,166)
    const color=r()>.52?glass:blue
    const pin=(n,w,h)=>p(...L(n,w,198-h))
    b.face(color,pin(i,v,0),pin(i+1,v,drop*.716),pin(i+1,v+291,drop),pin(i,v+291,7),1)
    b.beam(pin(i,v+7,13),pin(i+1,v,drop*.716),19,34,ivory,1,axis)
   }
   if(i===3||i===0||i===5){
    let k=1435
    bar(L(i,k,-242),L(i+1,k,-242),378,48,verdigris)
    bar(L(i,k+33,-383),L(i+1,k+33,-383),33,27,ivory)
    bar(L(i,k+33,-99),L(i+1,k+33,-99),32,31,ivory)
   }
  }
  for(let i=0;i<5;i++){
   const anchor=deck(i%2,254-i*78,1197+i*47),tip=deck(6,0,1171)
   const pts=[]
   let slack=r(427,1968)
   for(let j=0;j<=23;j++){
     const t=j/23
     const pos=p(...anchor).lerp(p(...tip),t)
     pos.y=Math.max(11,pos.y-4*t*(1-t)*slack)
     pos.z+=191*sin(t*4.37+i)
     pts.push(pos)
   }
   b.cable(pts,r(12,27),i%3?tar:brown)
  }
 }
 // A crushed bicycle corral: rim, spokes, forks, bent chain stay, saddle.
 for(let j=0;j<4;j++){
   const a=j*.181-.76,u=6890+549*j,w=10074-279*j
   const tilt=.276+j*.394
   const ground=22+314*cos(tilt)
   const p=(x,y,z)=>vec(u+x*cos(a)-sin(a)*(sin(tilt)*y+cos(tilt)*z),ground+cos(tilt)*y-sin(tilt)*z,
      w+x*sin(a)+cos(a)*(sin(tilt)*y+cos(tilt)*z))
   const frame=j%2?blue:ivory
   for(let i of [-1,1]){
    const C=i*529
    const at=t=>p(C+335*cos(t),314*sin(t),10*sin(3*t))
    for(let k=0;k<28;k++){
      const t=tau*k/28
      b.beam(at(t),at(t+tau/28),38,32,tar)
      if(k%2===1)b.beam(p(C,0,0),at(t),9,7,steel)
    }
    b.beam(p(C,0,0),p(i*232,437,0),39,26,frame)
   }
   b.cable([p(-229,523,0),p(-127,0,0),p(225,399,0),p(-203,402,0)],33,frame)
   b.cable([p(-523,5,0),p(-127,0,0)],32,frame)
   b.cable([p(232,412,0),p(160,784,0),p(185,797,-231)],29,steel)
   b.beam(p(-356,509,0),p(-139,499,0),69,120,tar)
 }
 // Inhomogeneous clusters bridge the scale gap from floor grit to roof.
 for(const [x,z,h] of [[-10038,4231,987],[-8841,3713,617],[-9125,7531,1282],
  [-5341,9610,1396],[-1984,9882,818],[1605,11106,919],[4590,10480,1458],
  [8500,8742,927],[9240,6588,712],[11380,3984,1433],[9874,2535,736],[11211,1618,465]]){
   for(let i=0;i<49;i++){
    const t=r(0,tau),u=r(0,1)
    const q=vec(x+2107*cos(t)*u,-19,z+1468*sin(t)*u)
    if(Math.hypot(q.x,q.z)<9450)continue
    const w=i<4?r(.437,.711)*h:r(28,239)
    const ht=i<4?h*r(.139,.824):w*r(.421,1.134)
    b.spall(r,q,w,ht,w*r(.66,1.78),r(0,tau),coat[Math.floor(r(0,coat.length))])
    if(i<3){
      const top=q.clone().add(vec(67,.88*ht,53))
      const high=top.clone().add(vec(r(-91,174),r(184,391),35))
      b.cable([q,top,high,high.clone().add(vec(r(-213,142),57,r(-148,147)))],22,brown)
    }
   }
   dirt.push([x,z,1640+h*.117,1187])
 }
}
