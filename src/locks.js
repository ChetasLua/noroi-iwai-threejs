// Sculpted guide curves in the head frame, in mm. X is screen right,
// +Y up and +Z towards the observer. Widths here are half widths.
// 'axis' sets the broad edge at the root; the rest follows the tangent.
import {sin,cos,abs,PI,random} from './math.js'

const X=[1,0,0],Y=[0,1,0],signs=[-1,1]

function longCut(lock,R,bob){
 // Build from the part, not a cylinder. The bob turns inward at cheek
 // height, then flares into points. The longer hair clears the shoulders.
 for(const side of signs){
  for(let i=0;i<10;i++){
   const f=(i+.5)/10,a=side*(1.22+f*(PI-1.22)),x=sin(a),z=cos(a)
   const ring=(r,h,l=r+20)=>[x*r,h,z*l-11]
   const path=[[bob?16:2,112,-5],ring(43,104),ring(79,69),ring(91,16)]
   if(bob){
    const tip=-71+14*f+side*5+R(-9,4)
    path.push(ring(89,-22,104),ring(R(89,103),tip,R(89,104)))
   }else{
    const drift=R(-12,13),tip=R(-459,-371)
    path.push(ring(90,-47,111),[x*98,-132,z*115-63],
      [x*111+drift,-231,z*122-140],[x*104+drift,-314,z*128-163],
      [x*128+2*drift,tip,z*139-151])
   }
   lock(path,R(17,22),{axis:[z,0,-x],tail:bob?.78:.71,depth:.52})
  }
  // Stagger the sideburns so that the cheek and jewellery can show through.
  const pt=(...ps)=>ps.map(([x,y,z])=>[side*x,y,z])
  const temple=(path,w,t=.58,d=.46)=>lock(path,w,{axis:[.59,0,-side],tail:t,depth:d})
  if(bob){
   temple([[18,113,17],...pt([53,97,25],[81,59,27],[90,8,24],[85,-27,21],[93,-80+side*7,12])],23,.7)
   temple([[17,112,21],...pt([54,93,40],[78,48,42],[77,-11,42],[58,-56+side*7,51])],21,.59)
   temple(pt([32,103,39],[69,77,45],[83,24,47],[74,-28,50],[61,-48,53]),8,.48)
   temple(pt([54,77,37],[88,43,32],[91,-4,31],[99,-52,30]),6,.55)
  }else{
   temple(pt([10,112,18],[63,94,26],[86,55,25],[91,-5,23],[92,-87,7],[105,-164,-41],[127,-261,-97],[112,-346,-86]),21,.69)
   temple(pt([18,111,20],[64,84,35],[77,27,44],[73,-39,44],[79,-116,47],[87,-183,84],[74,-262,131],[85,-354,155]),15,.63)
   temple(pt([35,99,34],[70,67,48],[72,11,52],[65,-56,51],[73,-113,62],[63,-188,93]),7,.47)
   temple(pt([18,108,24],[69,81,36],[85,22,36],[85,-49,33],[102,-143,39],[98,-229,84],[106,-299,111]),6,.47)
   temple(pt([46,95,21],[88,56,10],[97,-4,8],[103,-82,-5],[129,-159,-41],[143,-248,-61]),6,.53)
  }
 }
 if(bob){
  // A broad sweeping plane and the narrower overlap follow the diagonal
  // of the left brow. Shorter slips cross it on the underside.
  const fore=(p,w,t=.59)=>lock(p,w,{axis:X,tail:t,depth:.38})
  fore([[15,110,21],[38,99,48],[53,69,60],[55,26,61]],15)
  fore([[19,114,18],[27,100,58],[47,67,69],[49,12,69]],15)
  fore([[15,113,19],[20,94,66],[21,56,81],[16,28,81]],5)
  fore([[13,113,24],[5,94,65],[-10,62,79],[-15,12,81]],6)
  fore([[17,113,16],[-20,104,54],[-58,71,62],[-70,19,53]],22)
  fore([[19,116,16],[6,105,57],[-20,68,80],[-47,34,75],[-69,-16,59]],29,.57)
  fore([[15,114,27],[9,98,67],[-16,66,86],[-47,35,81],[-62,3,69]],10,.55)
  fore([[10,110,29],[-13,89,67],[-32,52,81],[-42,4,75]],5)
  return
 }
 // A stepped, razor-cut fringe with an occasional longer split over a brow.
 for(const [x,dx,y,w] of [[-58,-5,5,12],[-47,3,20,12],[-37,6,17,11],
    [-22,-3,22,12],[-8,6,18,13],[8,6,25,11],[23,-2,21,12],
    [36,-5,19,11],[48,3,22,10],[58,5,7,11]]){
  const z=85-.006*x*x
  lock([[.22*x,113,6],[.73*x,98-.004*x*x,57],[x,60,z-4],[x+dx*.22,39,z],[x+dx,y,z-1]],
    w,{axis:X,tail:.78,depth:.43})
 }
 for(const x of [-51,-28,5,39,55]){
  const z=89-.006*x*x
  lock([[x*.5,102,36],[x*.87,78,z-10],[x,43,z],[x+R(-5,4),R(11,18),z-3]],3.6,{axis:X,tail:.56})
 }
 // Loops turn back into the knot. Each tail has its own chain so its
 // recoil lags the short loops without a separate animation clock.
 const silk=(p,w,axis=Y,tail=.8,depth=.21)=>lock(p,w,{axis,tail,depth,layer:2})
 for(const s of signs){
  silk([[0,42,-128],[s*41,58,-127],[s*94,70,-97],[s*114,76,-79],
    [s*103,55,-66],[s*65,43,-90],[s*9,40,-120]],21,Y,.74)
  silk([[s*5,40,-129],[s*58,29,-129],[s*102,2,-106],[s*117,-43,-95],
    [s*122,-93,-104],[s*138,-145+14*s,-143]],13,[.45,-1,0],.91)
 }
 silk([[0,56,-123],[0,48,-134],[0,34,-136],[0,24,-124]],17,X,.77,.65)
}

function starCut(lock,R){
 // The underlayer follows the occiput right around to the nape.
 for(const s of signs){
  for(let i=0;i<10;i++){
   const f=(i+.5)/10,a=s*(1.28+f*(PI-1.28)),x=sin(a),z=cos(a)
   const ring=(r,h)=>[x*r,h,z*(r+26)-10]
   lock([ring(35,100),ring(73,72),ring(85,19),ring(83,-13*f),
     ring(R(68,83),R(-14,-3)-52*f)],R(15,19),{axis:[z,0,-x],tail:.66,depth:.61})
  }
  // Upturned points by the ear; the low tier curls out almost horizontally.
  for(const [x,y,z,w] of [[124,6,13,14],[139,42,-8,19],[132,85,21,21],
        [121,123,-4,19],[104,131,37,17]]){
   const h=y*.53+11,k=abs(y)>80?1:0
   lock([[s*41,h+13-k*20,z-8],[s*(69-k*9),h+4,z],[s*(94-k*17),h-5+17*k,z+3],
       [s*(x+R(-8,5)),y+R(-5,5),z-7]],w,{axis:Y,depth:.68,tail:.38})
  }
  // Tilt each rear tier independently, so both side and back views
  // show distinct rays, not a single level of parallel quills.
  for(let i=0;i<7;i++){
   const a=s*(1.6+i*.235),x=sin(a),z=cos(a)
   for(let j=0;j<3;j++){
    const r=R(112,143)-j*10,h=R(0,29)+j*42
    lock([[x*41,42+j*22,z*59],[x*70,26+j*35,z*89-7],
      [x*93,13+j*42,z*112-9],[x*r,h,z*(r+29)-15]],R(16,22),
      {axis:j===2?[z,0,-x]:Y,depth:.74,tail:.41})
   }
  }
  lock([[s*39,99,34],[s*65,73,45],[s*76,30,38],[s*73,-24,37]],15,{axis:X})
  lock([[s*29,104,28],[s*56,87,45],[s*71,65,44],[s*81,34,35],[s*82,-3,18]],21,{axis:[.69,0,-s],depth:.57})
 }
 // Individual crown rays in three depth planes. Thick roots and concave
 // tips silhouette against the sky at different heights.
 for(const [x,y,z,w] of [[-109,132,9,20],[-81,156,-22,23],[-72,130,40,17],
     [-45,165,16,20],[-24,141,-47,22],[-8,155,39,17],[21,168,-7,20],
     [54,143,38,19],[72,158,-23,22],[99,132,11,21]]){
  lock([[x*.24,68,z*.4],[x*.4,92,z*.7],[x*.65,114,z*.85],[x,y,z]],w,{axis:X,depth:.83,tail:.33})
 }
 for(let i=-3;i<=3;i++){
  const x=i*24
  lock([[x*.41,84,-31],[x*.61,104,-59],[x*.88,115,-78],
    [x*1.27+R(-13,11),R(130,153)-abs(i)*6,R(-114,-72)]],22,{axis:X,depth:.72})
 }
 // Broken diagonals frame the eye corners without crossing the pupils.
 for(const [x,tip,h,w] of [[-51,-65,-8,16],[-40,-49,3,19],[-24,-26,14,16],
    [-19,-9,-4,14],[-3,5,13,12],[8,20,10,13],[23,46,13,21],[44,59,-3,17]]){
  const z=86-.006*x*x
  lock([[x*.54,110,19],[x*.88,96,57],[x,64,z-6],[(x+tip)*.5,37,z],
    [tip,h,82-.006*tip*tip]],w,{axis:X,depth:.48,tail:.51})
 }
 for(const [x,dx] of [[-50,-19],[-29,-9],[-3,13],[22,14],[47,27]]){
  const z=85-.006*x*x
  lock([[x*.22,115,15],[x,90,z-12],[x+dx*.5,71,z+1],[x+dx,R(25,45),z+4]],10,{axis:X})
 }
}

// Layer 1 is the dyed crest: the colour breaks to ink at its roots.
// A fan is measured from the hairline to the tip, not from the head centre.
// The forward row bends away from the scalp before turning over the crown.
function crest(lock,R,suk,lifted){
 const white=lifted,layer=white?0:1
 const fan=(path,w,axis=X,tail=.38,depth=.58)=>lock(path,w,{axis,tail,depth,layer})
 const front=white?[
  [-66,-108,98,23,19],[-57,-90,141,12,21],[-44,-62,115,49,18],
  [-36,-52,161,14,23],[-19,-22,151,43,20],[-6,9,178,8,23],
  [10,28,142,48,18],[23,49,164,6,24],[40,64,135,39,19],
  [51,91,152,-9,19],[62,105,104,18,18]
 ]:suk?[
  [-62,-108,88,-22,13],[-54,-89,116,-5,15],[-42,-68,130,-22,15],
  [-34,-53,105,36,12],[-24,-27,148,3,14],[-13,-5,118,49,12],
  [-3,16,154,-17,15],[9,27,110,45,11],[18,44,137,5,14],
  [33,70,151,-19,14],[41,68,115,21,15],[52,91,126,-24,14],[62,107,91,8,13]
 ]:[
  [-65,-98,82,24,12],[-57,-86,115,11,15],[-46,-50,108,56,12],
  [-38,-58,133,12,16],[-25,-19,124,38,14],[-16,-19,100,67,11],
  [-7,5,140,20,16],[5,11,118,54,12],[16,34,149,-7,16],
  [26,35,104,60,12],[35,58,132,23,16],[48,75,103,34,12],
  [56,93,115,1,13],[65,99,80,22,14]
 ]
 for(const [x,tip,h,tz,w] of front){
  const k=(x/65)**2,z=74-36*k,spread=tip-x
  const y=white?26-8*k:suk?56+7*sin(abs(x)*.063)-15*k:50-13*k
  const rise=h-y,bow=white?6:4
  const path=[[x,y,z-9],[x+.09*spread,y+.25*rise,z+bow],
    [x+.43*spread,y+.68*rise,z*.72+tz*.28+bow],[tip,h,tz]]
  fan(path,w,[1,0,-x*.009],R(.31,.49),white?.72:.61)
  // Splinter blades, set to one side of the main ridge with separate springs.
  if(R()>.3){
   const side=R()>.5?1:-1
   fan([path[0],[x+.1*spread+side*w*.34,y+.37*rise,z+bow+4],
    [x+.53*spread+side*w*.52,y+.72*rise,z*.7+tz*.3+bow+4],
    [tip+side*R(5,12),h+R(-12,5),tz+R(7,20)]],R(3,6),X,.52,.48)
  }
 }
 // Mid and rear barbs: kick backwards in profile, alternating their heights.
 for(let i=-4;i<=4;i++){
  const x=16*i,k=i*i/16,a=x*1.41+R(-11,7)
  const h=(white?157:suk?131:125)+R(-7,15)-32*k
  fan([[x*.71,74,-3],[x*.91,100-19*k,-15],[x*1.11,119-22*k,-39],
    [a,h,suk?R(-104,-77):R(-81,-48)]],R(15,21),X,.39,.85)
  fan([[x*.72,71,-41],[x,91-19*k,-61],[x*1.14,99-27*k,-83],
    [a+R(-9,11),h-R(14,31),R(-132,-106)+17*k]],R(14,20),X,.35,.71)
 }
 for(const s of signs){
  // Staggered fans spread back from above the ear. Shaved sideburns
  // continue just forward of the ear rather than covering the lobe.
  if(!white)lock([[s*61,57,30],[s*71,29,29],[s*74,7,25],[s*76,-11,21]],
    12,{axis:[.44,0,-s],tail:.57,layer:-1})
  for(let i=0;i<9;i++){
   const a=s*(1.22+i*.224),x=sin(a),z=cos(a),r=R(94,109)+(white?11:0)
   const at=(d,y,b=0)=>[x*d,y,z*(d+21)-11-b]
   const y=(white?37:suk?21:31)+R(-5,6)-i*1.7
   fan([at(59,y+13),at(78,y+5),at(88,y+5,4),at(r,y+R(-2,21),13)],R(10,15),Y,.37,.76)
   const h=y+R(37,61)
   fan([at(54,y+13),at(75,y+23),at(87,y+32,3),at(r+R(-6,9),h,19)],R(13,18),[z,.5,-x],.39,.67)
   if(i%2===0)fan([at(73,y+13),at(88,y+21),at(r+5,h-24,11)],6,Y,.4)
  }
 }
 if(white){
  // Broad scoops at the band and two narrower counter-curves.
  for(const [x,dx,h,w] of [[-62,-40,76,12],[-46,-21,103,16],[-23,-14,122,16],
    [-14,7,88,7],[1,35,133,18],[25,21,95,12],[47,31,116,16],[62,42,69,10]]){
   const z=77-.0074*x*x
   fan([[x,26,z-10],[x,48,z+3],[x+.47*dx,h*.75,z+5],[x+dx,h,z-2]],w,X,.32,.49)
  }
  return
 }
 // The curse exposes the central mark and has a dark V, not a fringe.
 // The boy's short irregular downward points break the shadow on the brow.
 if(!suk)for(const [x,dx,h,w] of [[-62,-3,23,9],[-53,6,37,8],[-42,2,29,11],
   [-30,4,43,8],[-22,6,32,10],[-12,2,46,8],[1,7,36,11],[15,6,44,8],
   [25,5,29,11],[38,7,40,8],[48,6,30,10],[57,7,24,9]]){
  const k=x*x/3900,z=81-33*k
  lock([[x,77-17*k,z-15],[x-2,61-11*k,z-3],[x-1,h+10,z+2],[x+dx,h,z+2]],
   w,{axis:[1,0,-x*.012],tail:.44,depth:.44})
 }
}

export function locks(m,lifted,lock){
 const base=(emit=lock)=>classic(m,lifted,emit)
 if(m.design?.groom)return m.design.groom({m,lifted,lock,base})
 return base()
}
function classic(m,lifted,lock){
 const R=random(402)
 if(m.bob||m.miko)return longCut(lock,R,m.bob)
 if(m.raven)return starCut(lock,R)
 const close=m.blond||m.crop||m.suk||lifted
 for(const side of signs){
  for(let i=0;i<9;i++){
   const f=(i+.5)/9,a=(1.19+f*(PI-1.19))*side,x=sin(a),z=cos(a)
   const ring=(r,h,l=r+17)=>[x*r,h,z*l-11]
   const tips=close?R(4,19)-68*f:R(-54,-30)-39*f
   const end=close?R(62,72):R(82,97)
   lock([ring(34,99),ring(73,54),ring(close?75:84,21-24*f),
     ring(end,tips)],R(13,19),{axis:[z,0,-x],layer:close?-1:0})
  }
 }

 if(m.blond){
  // A swept right-facing pompadour with an exposed left part.
  for(let i=0;i<6;i++){
   const z=59-15*i
   lock([[-44,68,z-8],[-13,81+7*i,z+12],[42,73+6*i,z+4],[73,42+4*i,z-13],[85,22+i*6,z-30]],16,
     {axis:[0,1,-.55],depth:.57,tail:.74})
   lock([[-39,77,z],[-61,70,z-5],[-76,49,z-18],[-82,24,z-36]],12,{axis:[0,0,1],tail:.65})
  }
  lock([[-39,74,59],[-23,86,73],[-4,58,79],[11,27,79]],6,{axis:X})
  for(let i=0;i<3;i++)lock([[8,94,52],[47,88-i*5,55],[79,75-i*9,38],[96-i*6,61-i*12,22]],3-i*.6,{axis:Y})
  return
 }

 if(lifted||m.crop||m.suk)return crest(lock,R,m.suk,lifted)

 // Ungathered crown: overlapping rakes with the longest flares to camera right.
 for(let s of signs){
  for(let i=0;i<6;i++){
   const z=38-i*23
   const y=117-i*4+R(-4,6)
   lock([[-7,101,z*.55],[s*22,y,z],[s*52,y-13,z],[s*(86+R(-8,17)),y-20+R(-12,22),z-21]],
       R(18,24),{axis:[0,0,1],depth:.59})
   lock([[s*37,76,z*.74],[s*64,72,z],[s*83,43,z],[s*R(87,101),R(-6,28),z-19]],
       17,{axis:[0,0,1]})
  }
  lock([[s*38,98,29],[s*64,72,48],[s*77,29,42],[s*69,-42,39]],18,{axis:X})
  lock([[s*39,102,41],[s*67,70,46],[s*80,24,40],[s*84,-21,36]],12,{axis:X})
 }
 lock([[-2,108,4],[16,125,13],[39,126,6],[67,122,-17]],17,{axis:[0,0,1]})
 lock([[-7,109,-7],[-25,118,8],[-54,116,-4],[-78,104,-11]],18,{axis:[0,0,1]})

 // A swept cowlick and stepped, thinner slips break up the top in profile.
 for(const [a,x,h,z,w] of [[-32,-77,125,-14,9],[-22,-40,140,7,8],
   [-11,25,144,5,13],[8,60,139,-14,9],[23,94,125,-42,11],[41,111,92,-19,7]]){
  lock([[a*.46,89,8],[a,113,22],[.6*a+.4*x,h-4,19],[x,h,z]],
    w,{axis:[.7,.4,1],tail:.37,depth:.64})
 }
 for(const [x,dx,h] of [[-62,-16,5],[-43,-15,28],[-21,-18,19],
   [-8,4,1],[16,13,25],[37,19,14],[52,21,-10]]){
  const z=90-.0068*x*x
  lock([[x*.47,105,34],[x,79,z-5],[x+dx*.3,48,z+1],
    [x+dx,h,85-.0061*(x+dx)**2]],5,{axis:X,tail:.44,depth:.44})
 }
 // Individual left/right accents and negative spaces between the fringe
 // tips are laid out relative to the eye corners, not distributed randomly.
 for(let [top,mid,x,y,w] of [
  [-38,-55,-63,11,16],[-25,-38,-43,24,17],[-21,-18,-27,5,14],
  [-8,2,-11,-9,18],[5,19,21,17,15],[18,32,38,3,17],
  [31,51,57,24,14],[45,65,68,-17,14]]){
  let z=85-.0065*mid*mid
  lock([[top*.63-3,109,14],[top,99-.008*top*top,57],[mid,61,z-3],
       [mid*.68+x*.32,39,z],[x,y,80-.006*x*x]],w,{axis:X,depth:.45})
 }
 for(let [x,dx,z,h] of [[-53,-25,42,45],[-31,-12,65,56],[6,3,63,42],[29,20,59,43],[54,21,47,40]]){
  lock([[x*.4,110,12],[x,99,z-6],[x+dx*.76,73,z+9],[x+dx,h,z+14]],10,{axis:X})
 }
}
