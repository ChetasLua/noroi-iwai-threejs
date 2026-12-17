import {jewel as pendulum} from '../hang.js'
import {bow} from '../bow.js'
import {T,PI,tau,abs,sin,cos,ease,mix,pulse,sat,vec,Quilt,ell,wire,group} from '../math.js'
import {material,metal} from '../surface.js'

// Utahime · head space in mm. The long end of the healed mark is on −X;
// the short, pointed return (+X) is the one the road camera actually sees.
export const palette={
 skin:'#ffe5dc',hair:'#392e50',tint:'#1a142f',shine:'#907eae',
 eye:'#46102b',iris:'#a63950',brow:'#311c39',
 jaw:.918,tip:.69,lid:1.178,f:1,miko:1
}
export const anatomy=[-.4,3.4,1.2,1.5,1.77, .67]

export function sculpt(x,y){
 // Soften the existing furrow into older tissue and model a shallow
 // continuation over the bridge. Keep the lip and chin surface unchanged.
 if(y>0||y< -46)return 0
 const channel=y+20+.13*(x+41)+1.24*sin(x*.161)+.48*sin(x*.33)
 const line=y+23.6+.058*x-.004*x*x+.48*sin(.21*x)
 const tip=ease(-18,6,x)*ease(47,21,x)
 return .31*pulse(channel,0,1.32)*pulse(x,-35,36)
       -tip*.24*pulse(line,0,2.7)
}

export function lid(e){
 // Full near the tear duct, less of a cat-eye lift at the outer rim.
 // Both curves close onto one continuous stroke, even during the hold.
 const {u,top,low,fold}=e
 const span=4*u*(1-u),lift=span*(1.78-2.92*u)
 return {...e,top:top+lift+.94*span,low:low+lift-1.5*span,
   fold:fold+lift-.64*span}
}

export function expression(t,e){
 if(t<109.5||t>=112.5)return e
 // A glance at his cheek, a little intake of breath, then a second look
 // before committing. Never move either anchor or re-open the scripted blink.
 const catchBreath=ease(109.51,109.78,t)*ease(110.28,109.94,t)
 const lookUp=ease(109.79,109.976,t)*ease(110.38,110.11,t)
 const pause=ease(109.78,110.01,t)*ease(110.44,110.12,t)
 const open=1-e.shut
 const inhale=ease(109.54,109.81,t)*ease(110.29,110.01,t)
 const warm=ease(110.,110.77,t)*ease(112.49,111.91,t)
 return {...e,
  x:e.x-open*(1.58*catchBreath+2.72*lookUp),
  y:e.y+open*(1.83*lookUp-3.45*catchBreath)-2.67*pulse(t,110.38,.254),
  shut:e.shut*(1-open*(.31*pause+.166*catchBreath)),
  anger:(e.anger??0)-.31*catchBreath,
  mouth:Math.max(e.mouth??0,.153*inhale),
  joy:e.joy*(1-.83*inhale)+.13*pulse(t,112.09,.208),
  blush:sat((e.blush??0)+.145*warm-.146*catchBreath)
 }
}

export const skinGLSL=`
 // Desaturate the old fine channel; its uneven upper edge remains visible
 // inside the broader, asymmetric swath of warm, matte scar tissue.
 float farBank = smoothstep(-62.,-42.,p.x)*(1.-smoothstep(-39.,-3.,p.x));
 float nearBank = smoothstep(-17.,5.,p.x);
 float taper = smoothstep(-65.,-48.,p.x)*(1.-smoothstep(32.,51.,p.x));
 float oldTrack = (channel-p.y);
 float overNose = 23.6+.058*p.x-.004*p.x*p.x+.48*sin(.21*p.x);
 float path = mix(oldTrack+2.04+4.56*farBank,overNose,nearBank);
 float breadth = mix(2.84+5.07*farBank,2.79+1.28*H((p.x-17.)/9.),nearBank);
 breadth *= smoothstep(-64.,-46.,p.x)*(1.-smoothstep(22.,49.,p.x));
 float dist = p.y+path+.64*warmth+.41*detail*grain+.24*sin(.76*p.x);
 float buff = H(channel/3.15)*across;
 col = mix(col,base*softskin,.46*buff);
 float matt = mix(nib(dist,max(.005,breadth)),1.-smoothstep(-1.4,1.78,abs(dist)-breadth),.79);
 float pool = H(dist/(2.36+breadth));
 float floss = noise(vec2(.192*p.x-.306*dist,.143*dist));
 float striae = mix(.48,H((floss-.64)/.153),detail);
 vec3 rose = mix(vec3(.678,.394,.421),vec3(.907,.704,.673),.21+.6*floss);
 rose *= softskin;
 float coverage = face*taper*(.202*pool+matt*(.302+.077*farBank+.127*striae));
 col = mix(col,rose,coverage);
 // Broken ridge, not an outline around a stripe.
 col *= 1.-vec3(.083,.128,.093)*taper*face*nib(dist-.54*breadth,.61)*striae;
 col += key*taper*face*(.133*striae+.03)*nib(dist+.76*breadth,.68);
 // Powdered eyelid and a small half-moon of reflected light under the lashes.
 float silkLid = upper*dip*arch*face;
 col *= 1.-vec3(.034,.131,.09)*silkLid*H((D.y-3.44)/4.5);
 col += vec3(.078,.043,.041)*key*silkLid*H((D.y-7.1)/2.46)*shut;
 float pooled=H((lidU-.342)/.156)+.66*H((lidU-.694)/.072);
 col+=key*silkLid*.154*pooled*nib(D.y-1.36-.42*arch,.24);
 float taperLip = pad*amp*amp*(1.-inside)*(1.-rule);
 float pink = .39*H((lip-1.66-.43*cupid)/2.12)+.32*H((lower+2.16)/2.51);
 col = mix(col,vec3(.852,.364,.411)*softskin,taperLip*pink);
 col += key*taperLip*.219*nib(lower+2.7,.574)*H((p.x-2.4)/3.22);
 float reflection=H((p.x-5.19)/2.41)+.53*H((p.x-8.47)/.857);
 float moisture=H((lower+2.1+.44*H((p.x-4.86)/2.6)+.182*grain)/.56);
 col+=key*vec3(.319,.273,.214)*reflection*moisture*pad*cheekLoad;
`

export const eyeGLSL=`
 // Keep the shared iris fibres and corneal reflections. A wine-dark upper
 // plane breaks into a lit garnet crescent just above the lower limbus.
 float lens = edgeAA(rad-.967)*(1.-smoothstep(.88,1.,shut));
 float enamelArc = smoothstep(.16,.59,-Z.y+.13*Z.x);
 float arc = nib(rad-.737+.054*Z.x,.144)*enamelArc;
 vec3 wine = mix(vec3(.18,.036,.116),vec3(.634,.137,.253),bottom)*shade;
 wine = mix(wine,col,.58);
 wine *= 1.-.28*smoothstep(-.22,.42,Z.y);
 wine += vec3(.221,.121,.084)*key*arc;
 wine = mix(wine,vec3(.087,.035,.095)*shade,edgeAA(rad-pit-.027));
 wine += vec3(.051,.047,.099)*window;
 vec2 glimmer = h-lightPos;
 float petal = edgeAA(length(glimmer*vec2(4.99,4.48))-1.);
 float catchLight = max(spot,petal);
 wine = mix(wine,vec3(1.,.987,.948),catchLight);
 wine += vec3(.46,.255,.215)*edgeAA(length(Z-vec2(-.36,-.506))-.091);
 col = mix(col,wine,lens);
`

// Long cuts are routed at the nape, before they reach the shoulder.
// The near temple falls forward over the lapel; the off-side tress tucks
// behind the ear, away from the other actor's collar as the heads meet.
export function groom({lock}){
 // A fine-over-broad sweep closes the crown without plugging the part.
 for(let j=0;j<11;j++){
   const k=j/10,Y=1.78*sin(j*2.29)
   lock([[10-17*k,99,20],[24+11*k,111+Y,27-32*k],[48+9*k,100+Y,36-56*k],
     [70+7*k,78+Y,34-66*k],[84+5*k,55+14*k,23-64*k]],j%3?3.6:7.2,
     {axis:[-.2,-.12,1],depth:.39,tail:.48+.21*k})
 }
 for(const s of [-1,1]){
  const strand=(p,w,tail=.63,depth=.43,layer=0)=>
    lock(p.map(([x,y,z])=>[s*x,y,z]),w,{axis:[.56,0,-s],tail,depth,layer})
  for(let i=0;i<10;i++){
   const a=1.306+(PI-1.306)*(i+.5)/10, x=sin(a),z=cos(a)
   const r=(w,h,d,b)=>[s*x*w,h,z*d-b]
   const sway=sin(3.73*i+s),tip=-422+39*sway
   lock([[2,112,-5],r(45,105,64,9),r(78,71,96,11),r(91,14,110,12),
    r(91,-36,103,42),r(97,-93,63,164),r(106,-163,54,244),
    r(117+sway*7,-267,51,301),r(126+sway*13,tip,64,355-19*sway)],
    19.5+1.85*sway,{axis:[z,0,-s*x],depth:.49,tail:.62+.072*sway})
  }
  strand([[8,111,17],[62,94,23],[86,55,4],[92,-6,-27],[97,-47,-68],
    [107,-97,-148],[117,-151,-224],[136,-248,-283],[117,-383,-339]],21)
  strand([[44,95,15],[83,67,-2],[98,4,-29],[104,-58,-55],[122,-98,-119],
    [133,-147,-211],[153,-234,-278],[163,-318,-313]],6,.45)
  if(s<0){
   strand([[17,111,16],[62,91,33],[77,47,43],[82,7,32],[87,-32,23],
     [99,-79,-95],[117,-123,-214],[133,-213,-263],[105,-321,-321]],16)
   strand([[41,97,25],[70,69,42],[72,22,48],[76,-24,34],[91,-68,-16]],6,.55)
  }else{
   strand([[15,111,23],[59,92,37],[78,44,44],[78,-13,49],[80,-62,33],
     [102,-126,36],[155,-175,42],[194,-239,18],[201,-291,-17]],10.4,.376,.43,.421)
   strand([[33,102,34],[67,73,47],[71,19,52],[67,-41,42],[72,-81,38],
     [107,-120,33],[137,-167,43],[166,-219,37]],4.36,.31,.33,.421)
   strand([[28,106,24],[71,80,35],[90,21,-7],[91,-42,-34],[105,-84,-61],
     [117,-143,-74],[137,-189,-122],[144,-242,-146],[149,-271,-184]],9.5,.56)
   strand([[56,80,37],[84,43,51],[78,-8,52],[79,-65,36],[87,-108,11]],2.3,.52,.28,.421)
  }
 }
 // A graded temple, swept behind the ear. Shorter hairs leave
 // a curved, scalloped edge rather than a rectangular part.
 for(let i=0;i<9;i++){
   const f=i/8,d=Math.sin(4.47*i),w=i%3===1?2.3:5.4
   lock([[24+13*f,100+4*d,16+12*f],[55+7*f,88,27+8*f],
     [78+5*f,61+3*d,21+19*f],[85+2*f,37+7*d,5+29*f],
     [87+3*f,24+6*d,-14+28*f],[89+f,-3+18*f,-26+21*f]],w,
     {axis:[.28,.44,-1],tail:.364+.21*f,depth:.49})
 }
 for(let i=0;i<7;i++){
    const d=Math.sin(3.31*i),q=Math.cos(i*1.53)
    lock([[54,82,44],[76,35,55+2*d],[76+3*i,-22,53+2.5*q],
         [73+3*i,-63,36+6*d],[77+4*i,-94,19+5*q],[81+i*5,-146+26*d,-12+17*q]],
       i%3===0?1.9:.85,{axis:[.23,0,-1],tail:.35,depth:.32,layer:.421})
 }
 // Brushed under-layer: the root follows the skull rather than
 // jumping from a bank of long locks to the visible upper helix.
 for(let i=0;i<6;i++){
    const k=i/5
    lock([[56,71,34],[74,58,30],[84,39,16+k*24],[85+2*k,27,13+21*k],
      [81+k*5,25-19*k+5*sin(4.7*i),17+13*k+4.4*cos(i)],[79+4*k,16-35*k+7*sin(i),8+22*k+6*cos(3.71*i)]],i===1?9.4:i===2?4.47:2.25,
      {axis:[.48,-.25,1],depth:.47,tail:.24})
 }
 // Two independent long guides, keeping the short temple tufts
 // out of the earring on the approach.
 for(let j=0;j<5;j++){
   const d=sin(j*4.88)
   lock([[9,99,6],[42+j*2,113+5*d,10+3*j],[64+j,103+4*d,-12+5*j],
     [67+j,87+d*3,-28+2*j],[57+3*j,85,-52+8*d]],.42+.24*cos(7.3*j),
      {axis:[.23,1,-.33],depth:.49,tail:.19})
 }
 // A fan coming from the parietal hairline. Points flanking the ear
 // are shorter and nest beneath the hair crossing the shoulder.
 for(let i=0;i<9;i++){
   const d=i/8,h=sin(i*4.321)
   lock([[42,96,6],[76,68,15+12*d],[89+4*d,45,12+17*d],
       [91+4*d,26+3*h,13+19*d],[95,16-11*d+2*h,2+21*d],
       [99+3*h,3-22*d+5*h,-15+32*d]],i%3===1?1.24:3.9+1.3*h,
         {axis:[.28,.17,-1],depth:.37,tail:.3})
 }
 // Meeting the convex sleeve: fan across its surface rather than
 // sending every strand underneath the shoulder. Measurements from
 // camera rays transformed into the head joint's local space, in mm.
 for(let i=0;i<5;i++){
  lock([[35,101,9],[56,103,3*i],[77+2*i,79,6+4*i],[85+3*i,50,3+4*i],[87,26,6*i-19]],
     i%2===1?4.55:1.74,{axis:[.11,.54,-1],depth:.41,tail:.24})
 }
 const bank=(d,w,h,lift,shift,tail)=>{
   const s=sin(d*PI)
   const path=[[39,103,15-46*d],[76,81,14-58*d],[90+2*h,56,8-65*d],
       [99+4*s,22+14*d,5-79*d],[107+9*s,-11+36*d,-4-78*d],
       [119+11*s,-42+53*d,-8-81*d+shift],
       [146+9*s,-65+54*d,-15-80*d+shift],
       [162+10*s,-84+54*d+5*h,-23-83*d+shift+lift],
       [165+16*d+13*h,-103+52*d+8*h,-39-83*d+shift+lift*1.31],
       [161+22*d+15*h,-131+58*d+13*h,-59-92*d+shift+lift*1.56]]
   const sweep=ease(.087,.942,d),bank=sweep*(1.-sweep)*4
   for(let n=5;n<path.length;n++){
     const k=ease(4.,9.,n)
     path[n][2]+=k*(5.-64.*sweep-12.*bank+6.*h)
     path[n][0]+=k*(21.+18.*sweep-8.*bank+6.*h)
     path[n][1]+=k*(38.*sweep+11.*bank)
   }
   if(w<4||d>1.05)path.pop()
   lock(path,w,{axis:[.29,-.284,1],depth:.324,tail:tail-.171,layer:.383})
 }
 for(const [u,w,n,t] of [[-.02,4.63,7,.34],[.015,7.73,-3,.53],[.126,8.11,3,.59],[.244,9.4,3,.41],[.311,6.24,3,.57],[.411,12.2,-11,.67],
       [.548,9.3,-10,.53],[.73,12.48,2,.61],[.861,10.23,-9,.34],[.989,9.57,-9,.52],[1.12,7.4,-22,.46]]){
   bank(u,w,cos(u*12.),n,0,t)
   bank(u+.047,2.74,sin(4.6*u),n+3,-.7,.37)
   bank(u-.048,.66,cos(u*12.),n+4,1,.33)
 }
 // Alternating panels and little split ends; layer 1 denotes the hems
 // which get a blunt cut after the shared moving fibre sweep.
 for(const [x,dx,w] of [[-59,-2.7,10.8],[-46,1.2,7.5],[-35,-1,7.3],[-22,1,8.7],
   [-7,1.4,8.6],[6,-.8,4.1],[15,1.7,6.4],[28,-1,7.2],[40,1.3,5.4],[51,3.5,7.8],[61,2,8.7]]){
  const z=82-.0059*x*x
  lock([[x*.17,113,4],[x*.72,100-.0039*x*x,55],[x,64,z-4],
    [x+.25*dx,39,z],[x+dx,21-.0019*x*x,z-2.6]],
    w,{axis:[1,0,-.011*x],depth:.37,tail:.979,layer:1})
 }
 for(const [x,tip,end,w] of [[-52,-48,16,1.6],[-31,-33,18,2.2],[-4,0,23,1.9],
    [9,12,20,1.6],[34,37,17,1.8],[54,57,11,2.25],[60,62,8,2.6]]){
  const z=86-.0063*x*x
  lock([[x*.46,104,32],[x*.86,80,z-11],[x,47,z],[tip,end,z-2.7]],
   w,{axis:[1,0,-.012*x],depth:.47,tail:.71})
 }
 // A recessed under-row keeps the little partings shaded as the bangs
 // swing apart, with a few mm of bare forehead left above the brows.
 for(const x of [-48,-29,-14,2,21,36,46,57]){
  const z=77-.0054*x*x
  lock([[x*.36,99,27],[x*.84,75,z-8],[x,45,z],[x+1.4,25,z-1]],
   8.8,{axis:[1,0,-.011*x],depth:.25,tail:.9})
 }
 // A narrow bridge between the front and ear locks keeps their parting
 // from strobing over the earring in the profile shot.
 lock([[46,91,27],[75,70,35],[89,25,42],[92,-23,44],[95,-66,28],
  [98,-106,-4],[100,-141,-33],[101,-168,-54]],4.87,
  {axis:[.52,0,-1],depth:.41,tail:.53,layer:.421})
}

function cutFringe(geometry){
 // Compress only the final section of each marked guide into a curved,
 // scissor-cut hem. Bone weights, animated frames and closed edges survive.
 const {position:p,tag}=geometry.attributes
 for(let i=0;i<p.count;i++){
  const t=tag.getY(i)
  if(tag.getW(i)!==1||t<=.71)continue
  const x=p.getX(i),seed=tag.getZ(i)-.5
  const across=tag.getX(i)*(1-ease(.97,1,t))
  const cut=22.4-.00186*x*x+seed*4.1+across*(seed*3.2-.026*x)
  p.setY(i,mix(p.getY(i),cut+14*(1-t),ease(.71,.91,t)))
  p.setZ(i,p.getZ(i)-1.17*ease(.89,1,t))
 }
 geometry.computeVertexNormals()
}

// Trace the upper lip of the actual open and shut eye, not an estimated
// sphere. This also works on the reduced-density head used for wide views.
function lashFans(root,skull,pose){
 const {position,tag,fold}=skull.geometry.attributes,rail=[]
 for(let i=0;i<tag.count;i++){
  // Include the first transition sample past each canthus; on a compact
  // head the last fully weighted sample ends before the outermost fan.
  if(tag.getX(i)>.5&&tag.getY(i)===0&&position.getX(i)>0)
   rail.push({u:tag.getZ(i),a:vec().fromBufferAttribute(position,i),b:vec().fromBufferAttribute(fold,i)})
 }
 rail.sort((l,r)=>l.u-r.u)
 const fan=new Quilt()
 for(const side of [-1,1]){
  for(const [t,len,w] of [[.297,3.9,.87],[.391,4.68,1.01],[.429,5.3,.69],[.528,7.32,1.61],
    [.638,8.59,2.12],[.69,6.74,1.18],[.772,7.81,1.41],[.812,8.13,1.67],[.858,7.52,1.4],[.931,8.46,1.77]]){
   fan.patch(2,8,(u,v)=>{
    const spread=(u-.5)*w*(1-v*v)*(1-.62*v)
    const x=t+spread/45.2
    let i=1
    while(i+1<rail.length&&rail[i].u<x)i++
    const l=rail[i-1],r=rail[i]
    const f=sat((x-l.u)/Math.max(1e-6,r.u-l.u))
    const curl=(closed)=>{
     const h=closed?'b':'a',p=l[h].clone().lerp(r[h],f)
     p.x=side*(p.x+(1.04+t*t*6.13)*v+v*(1-v)*1.94)
     p.y+=closed?.67-(len*.54-1.7*t)*(v+.23*sin(PI*v)):
       1.02+len*(.62*v+.38*v*v)*(1-.48*t*t)
     p.z+=1.06+v*(3.89-1.72*t)+1.48*sin(PI*v)
     return p
    }
    return [curl(false),[u,v,t,0],curl(true)]
   },side<0)
  }
 }
 fan.mesh(root,material('#23152d',`
   col=base*mix(fill,key,.66)+vec3(.082,.027,.037)*D.y;
   col+=.089*rim*H((D.y-.61)/.134)*H((D.x-.5)/.37);
   col+=vec3(.119,.061,.038)*D.y*D.y;
 `,{defs:{TAGGED:1,FOLD:1,INK:1},pose}))
}

const silkLight=`
 // Pale silk picks up cool sky in shadow; do not let the afternoon key
 // turn the white folds the same hue as her skin.
 vec3 skySilk=vec3(.68,.659,.793)*mix(fill,key,.18);
 vec3 litSilk=vec3(1.,1.02,1.112)*mix(key,vec3(1.),.21);
 vec3 satin=mix(skySilk,litSilk,.11*soft+.74*stepLight+.15*l);
 float weaveLight=(1.-smoothstep(.53,3.81,length(fwidth(local))))*(noise(local.zy*.66+.218*local.x)-.5);
   satin*=1.+.049*weaveLight;
   satin+=.064*rim*powc(1.-facing,2.1)+.085*key*powc(spec,23.);
`

export function portrait({root,pose,hair,skull,compact}){
 cutFringe(hair.geometry)
 lashFans(root,skull,pose)
 root.userData.silk=bow(root,compact)
}

// Guides are laid out for the deepest nod. As the head comes up, let
// their long ends hang in chest space instead of lifting off the back.
// Rotate the fresh per-joint palette after the fibre solve (not the nodes
// or shared shader), leaving its inertial response intact.
function settleHair({root,hair},sleeve){
 const {position,bone,tag}=hair.geometry.attributes
 const data=hair.material.uniforms.palette.value.image.data
 const bends=new Map(),overArm=new Map(),temple=new Map()
 for(let i=0;i<bone.count;i++){
  const joint=bone.getX(i),y=position.getY(i),z=position.getZ(i)
  if(!joint||!Number.isInteger(joint))continue
  if(Math.abs(tag.getW(i)-.383)<.002){
    if(!overArm.has(joint))overArm.set(joint,{v:vec(),n:0,w:tag.getY(i)})
    const a=overArm.get(joint);a.n++;a.v.add(vec().fromBufferAttribute(position,i))
  }
  else if(Math.abs(tag.getW(i)-.421)<.002){
    if(!temple.has(joint))temple.set(joint,{v:vec(),n:0})
    const a=temple.get(joint);a.n++;a.v.add(vec().fromBufferAttribute(position,i))
  }
  if(y> -26||z> -12)continue
  const id=joint*8,w=ease(-26,-141,y)*ease(-12,-173,z)
  bends.set(id,Math.max(w,bends.get(id)??0))
 }
 for(const a of [...overArm.values(),...temple.values()])a.v.multiplyScalar(1/a.n)
 const centre=vec(),turned=vec(),pin=vec(91,12,-14),Z=vec(0,0,1),extra=vec(),direction=vec()
 const Y=vec(0,1,0),pitch=new T.Quaternion()
 const ids=[...bends.keys()],weights=Array.from(bends.values())
 const axis=vec(1,0,0),swing=new T.Quaternion(),orient=new T.Quaternion(),offset=vec()
 let last
 return t=>{
  if(t===last)return
  last=t
  const angle=sat(.354+root.rotation.x,0,.48)
  const upright=ease(-.731,-.207,root.rotation.x)
  const release=.64*upright+.36*(1-ease(109.91,110.814,t)*ease(112.414,111.632,t))
  const toCoat=sleeve.parent.matrixWorld.clone().invert().multiply(root.matrixWorld)
  const toHair=toCoat.clone().invert()
  root.worldToLocal(sleeve.getWorldPosition(centre))
  for(let i=0;i<ids.length;i++){
   const id=ids[i]
   swing.setFromAxisAngle(axis,-angle*weights[i])
   orient.fromArray(data,id).premultiply(swing).toArray(data,id)
   offset.fromArray(data,id+4).applyQuaternion(swing).toArray(data,id+4)
  }
  // From vertical to the crest of the arm. Solve the moving contact
  // against the cap in head space; don't smear or clip the ends in 2D.
  for(const [joint,{w,v}] of overArm){
    const id=joint*8
    if(w<.115)continue
    const weight=ease(.13,.86,w)
    swing.setFromAxisAngle(Z,-.279*release*weight)
    pitch.setFromAxisAngle(Y,.979*release*ease(.05,.81,w))
    swing.premultiply(pitch)
    orient.fromArray(data,id).premultiply(swing).toArray(data,id)
    offset.fromArray(data,id+4).sub(pin).applyQuaternion(swing).add(pin)
    turned.copy(v).applyQuaternion(orient).add(offset)
    direction.subVectors(turned,centre)
    const dist=direction.length()
    if(dist<82&&dist>1e-4&&release<.97){
       extra.copy(direction).normalize();extra.x=Math.max(.17,extra.x)
       extra.normalize().multiplyScalar((82-dist)*Math.min(1,weight*2.12)*(1-ease(.36,.97,release)))
       offset.add(extra)
    }
    const coat=extra.copy(v).applyQuaternion(orient).add(offset).applyMatrix4(toCoat)
    const radial=Math.hypot(coat.x,coat.z)
    const softPad=108+79*ease(687,581,coat.y)
    const d=softPad-radial
    const correction=(d+Math.sqrt(d*d+47))*.5*ease(.86,.14,upright)*weight
    // Smoothly project outside the fold's elliptic cross section.
    // Distinct contact paths for front and rear panels are preserved.
    direction.set(.89*coat.x,0,coat.z*1.12+17).normalize()
    coat.addScaledVector(direction,correction).applyMatrix4(toHair)
    turned.copy(v).applyQuaternion(orient)
    coat.sub(turned).toArray(data,id+4)
  }
  // Front locks lie along the forward facing. Its sloping top edge
  // rises towards +X on reach. Maintain a short clearance there and
  // let the sideburns follow the chest when the neck is upright.
  for(const [joint,{v}] of temple){
    const id=joint*8,k=ease(-19,-94,v.y)
    offset.fromArray(data,id+4)
    orient.fromArray(data,id)
    turned.copy(v).applyQuaternion(orient).add(offset)
    const margin=46+62*ease(-31,-119,v.y)
    const press=Math.max(0,margin-turned.z)
    offset.z+=press*k*upright
    offset.x+=k*upright*(Math.max(0,99-turned.x)*.64-68*ease(-73,-251,v.y))
    offset.toArray(data,id+4)
  }
 }
}

// Nape to chest: the red under-collar is a narrow reveal inside the
// white silk facing, not two flat red strips stuck across the robe.
function lapels(chest){
 const bands=new Quilt()
 for(const s of [-1,1]){
  const rail=pts=>new T.CatmullRomCurve3(pts.map(([x,y,z])=>vec(s*x,y,z)))
  const inset=rail([[0,637,-59],[33,635,-46],[49,632,-5],[44,620,32],
    [34,603,61],[18,577,101],[0,548,123],[-29,491,152],[-66,420,143],[-94,339,116],[-126,228,70]])
  const outside=rail([[0,583,-94],[74,586,-69],[104,587,-7],[106,581,50],
    [97,568,91],[81,548,115],[63,521,127],[35,463,156],[1,393,151],[-36,320,136],[-77,212,109]])
  bands.patch(24,74,(u,t)=>{
   const p=inset.getPoint(t).lerp(outside.getPoint(t),u)
   const a=PI*1.19*Math.min(.83,t*1.77)
   const rolled=2.8*pulse(u,.075,.085)+3.67*pulse(u,.287,.133)+2.4*pulse(u,.931,.107)
   const lift=rolled+1.31*sin(PI*u)+.87*sin(17*t+2*u)*sin(PI*u)
   p.x+=s*lift*sin(a);p.z-=lift*cos(a)
   if(s>0)p.z+=9.5*ease(.34,.55,t)*ease(.967,.81,t)
   // Turn the lining down and in. At profile angles an open ribbon
   // would leave a strip of daylight between the silk and her neck.
   const hem=ease(.949,1,u),inside=ease(.064,0,u)
   p.x*=1-.083*hem-.212*inside
   p.z*=1-.072*hem-(.187+.39*ease(.26,.46,t))*inside
   p.y-=8.5*hem+6.3*inside
   const raised=ease(429,581,p.y)*ease(-84,105,p.x)
   p.y+=raised*54+22*ease(478,610,p.y)
   p.z+=raised*26
   return [p,[u,t,s,rolled]]
  },s<0)
 }
 // Meet the pleats at a high, twice-wrapped waistband. The bottom of
 // the overlapping lapel slips underneath rather than ending in midair.
 bands.patch(84,16,(u,t)=>{
  const a=(u-.5)*tau,lip=pulse(t,.94,.041)+pulse(t,.075,.057)
  const roll=1.3*sin(t*11+sin(a*2))+lip*2
  const x=(152+4*t+roll)*sin(a),z=(145+6*t+roll)*cos(a)
  return [vec(x,191+93*t+7*sin(a*2)-5*cos(a),z),[a,t,0,lip]]
 })
 bands.mesh(chest,material('#fffdf9',silkLight+`
  float w=D.x,t=D.y;
  if(D.z<0. && t>.46 && local.x>.51*(local.y-548.)+14.)discard;
  float band=1.-smoothstep(.171,.189,w);
  float tuck=H((w-.21)/.023)+.59*H((w-.89)/.041);
  float hem=min(w,1.-w);
  float aa=max(fwidth(hem)*.53,.002);
  float selvedge=1.-smoothstep(.014-aa,.014+aa,hem);
  float under=D.z<0.?1.-smoothstep(.48,.54,t):1.;
  float turnIn=smoothstep(.584,.659,t);
  vec3 crimson=mix(vec3(.402,.058,.146)*fill,vec3(.824,.13,.211)*key,.26+.61*l);
  col=mix(base*satin,crimson,band*(1.-turnIn));
  col*=.92+.028*D.w-.21*tuck-.17*H((w-.169)/.031);
  col*=1.-.17*(1.-under)-.18*H((t-.205)/.246)*(1.-w);
  col*=1.-.28*(1.-smoothstep(.017,.066,w))-.17*H((w-.064)/.012);
  col+=key*.074*H((w-.263)/.021)+rim*.064*H((w-.048)/.016);
  col=mix(col,vec3(.226,.141,.228)*fill,.74*selvedge);
  if(abs(D.z)<.5){
   float turn=H((t-.46-.15*sin(2.*w))/.031);
   col=crimson*(.71+.16*D.w-.35*turn)+.09*shineEdge;
   col*=.6+.4*smoothstep(.0,.04,min(t,1.-t));
  }
 `,{defs:{TAGGED:1}}))
}

export function costume({actor,chest,guides,suit}){
 // Only this role's fitted jacket has a reduced X scale. Keep the shared
 // shell, replace its flat placket and piping with a single wrapped facing.
 const jacket=chest.children.find(g=>g.isGroup&&g.scale.x!==g.scale.y)
 if(!jacket)return
 const [shell,...placket]=jacket.children
 for(const old of placket)old.visible=false
 // Tuck the bottom of the standard long jacket inside the hip volume.
 // The silk above the sash keeps its original fit and shoulder seams.
 const p=shell.geometry.attributes.position
 for(let i=0;i<p.count;i++){
  const y=p.getY(i)
  if(y>408){
    const x=p.getX(i),z=p.getZ(i),lift=ease(410,548,y)*ease(-49,167,x)
    p.setXYZ(i,x-15*lift,y+60*lift+27*ease(508,589,y),z+25*lift)
  }
  if(y>=153)continue
  const gather=1-.4*ease(153,0,y)
  p.setXYZ(i,p.getX(i)*(1-.33*ease(87,-10,y)),Math.max(y,-26),p.getZ(i)*gather)
 }
 shell.geometry.computeVertexNormals()
 shell.material=material('#fffcf7',silkLight+`
  float x=abs(local.x)*.874,y=local.y;
  float pull=y-576.+.315*(x-79.)+.0027*(x-89.)*(x-89.);
  float front=smoothstep(5.,74.,local.z);
  float tension=H((pull+3.)/4.7)+.66*H((pull+24.-.18*x)/6.7);
  float glint=H((pull-4.)/7.)+.71*H((pull+16.-.18*x)/8.);
  float wrap=H((y-555.+1.26*x)/11.3);
  float seam=H((x-117.+.119*(y-439.))/4.)*H((y-407.)/113.);
  float shadeBand=H((x-62.-.389*(y-537.))/18.2)*smoothstep(383.,531.,y);
  // Cut through the shell to the existing neck mesh under the V.
  if(local.z>7. && y>574.+1.39*x)discard;
  float shoulder=smoothstep(51.,138.,x);
  col=base*satin*(1.-.166*tension*shoulder-.23*seam-.21*shadeBand*front-.1*wrap);
  col+=key*.071*glint*shoulder+.176*shineEdge;
  // Diagonal tension from the raised shoulder seam; the garment's
  // original local pigment is not used as a fake baked shadow.
  float Y=local.y,X=local.x,Z=local.z;
  float panel=smoothstep(568.,646.,Y)*smoothstep(42.,119.,X);
  float seamPath=X-149.+.42*(Y-659.)-.22*Z+.0023*(Z-49.)*(Z-49.);
  float seamV=H(seamPath/1.48)+.44*H((seamPath+3.1)/.71);
  float creaseA=Y-651.-.358*(X-115.)-.31*Z+.0031*(X-112.)*(X-112.);
  float creaseB=Y-655.+.18*(X-146.)+.108*Z;
  float pinch=H(creaseA/5.3)*H((Z-42.)/51.)+.78*H(creaseB/5.74)*H((Z-81.)/24.);
  float topLight=H((creaseA-6.)/6.85)*H((Z-48.)/51.)+.72*H((creaseB-7.)/8.)*H((Z-71.)/31.);
  float silk=cos(3.34*Y+1.56*X)*sin(1.86*Z-.33*Y);
  float smallStitch=H((seamPath-2.94)/.67)*smoothstep(-.24,.43,sin(Z*1.65+Y*1.142));
  col*=1.-vec3(.147,.158,.083)*panel*(.474*seamV+pinch+.29*(1.-soft)+.5*smallStitch);
  col+=panel*key*(.106*topLight+.071*H((seamPath-1.94)/1.04)+.019*silk+.055*smallStitch);
  if(y<228.){
   float pleat=cos(16.*atan(local.x,local.z)+.0027*y);
   col=vec3(.651,.125,.188)*direct*(.91+.102*pleat-.16*smoothstep(.78,.88,pleat));
  }
 `)
 const sleeve=material('#fcf9f5',silkLight+`
  float ripple=H((local.y-172.+.7*local.x)/11.);
  col=base*satin*(.965-.11*ripple)+.135*shineEdge;
 `)
 for(const {arm,fore} of guides)for(const part of [arm,fore])
  for(const patch of part.children)if(patch.material===suit)patch.material=sleeve
 lapels(chest)
 // Fit an articulated stud and a gravity-hung drop on the visible lobe.
 const metalwork=material('#f3b254',`
   vec3 bounce=reflect(-v,n);
   vec3 sky=vec3(1.22,1.04,.74)*key;
   vec3 earth=vec3(.403,.188,.149)*fill;
   float hills=.115*sin(5.71*bounce.x+1.8*bounce.z)+.029*sin(12.*bounce.z);
   float horizon=smoothstep(-.34,.36,bounce.y+.119*bounce.z+hills);
   float door=H((bounce.x-.35)/.142)*H((bounce.y-.12+hills)/.542);
   col=mix(earth,sky,horizon)*base+.176*shineEdge;
   col+=vec3(.96,.91,.84)*powc(spec,61.);
   col+=key*(.36*door+.18*H((bounce.y+.17+hills)/.145));
   col*=1.-.26*smoothstep(.08,.6,bounce.z)*H((bounce.y-.49)/.163);
   col+=vec3(.25,.134,.06)*H((bounce.y+.52)/.223);
 `),jewel=material('#ac1935',`
  col=base*(.29+.67*soft)+vec3(1.,.63,.52)*powc(spec,41.)+.21*shineEdge;
  col+=vec3(.77,.54,.59)*powc(max(0.,dot(normalize(vec3(-.37,.59,.73)),n)),114.);
  col+=vec3(.299,.054,.067)*powc(1.-facing,1.3)*smoothstep(.1,.78,-n.y);
 `)
 const mount=group(actor.root,80,-31,16.8)
 ell(mount,metalwork,0,0,0,3.64)
 const drop=group(mount)
 wire(drop,metalwork,.54,[[0,-2,0],[1,-5,0],[2,-7,0],[1.7,-12,0],[1,-15,0]])
 ell(drop,jewel,1,-18,0,3.7,5.16,3.53)
 ell(drop,metalwork,1,-14.73,0,2.59,1.59,2.62)
 ell(drop,metalwork,1,-24,0,1.34,1.89,1.38)
 const settle=settleHair(actor,guides[1].arm),swing=pendulum(mount,drop)
 actor.root.userData.drop=drop
 return t=>{
    settle(t)
    actor.root.userData.silk?.(t)
    swing(t)
 }
}
