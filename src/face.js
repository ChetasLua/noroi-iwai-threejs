import {auricle} from './auricle.js'
import {squeeze} from './compression.js'
import {T,PI,tau,sin,cos,pow,abs,max,exp,sat,vec,mix,profile,Quilt,random,wire,ell,group,ease} from './math.js'
import {material,rig,metal} from './surface.js'
import {complexion} from './derma.js'
import {bindFacialRig} from './facialDetail.js'
import {groom} from './fiber.js'
import * as gojo from './roles/gojo.js'
import * as sukuna from './roles/sukuna.js'
import * as yuji from './roles/yuji.js'
import * as megumi from './roles/megumi.js'
import * as nobara from './roles/nobara.js'
import * as utahime from './roles/utahime.js'
import * as nanami from './roles/nanami.js'
const designs={gojo,sukuna,yuji,megumi,nobara,utahime,nanami}
export const cast=Object.fromEntries(Object.entries(designs).map(([id,d])=>[id,d.palette]))
// Head local space: +Z towards camera, +Y up. Eye centre to menton = 106 mm.
// The figures share the eye rig but not the soft tissue over the skull.
// Values are local offsets in mm: chin breadth, zygoma, cheek hollow,
// brow ridge, upper lip fullness and chin projection.
const width=profile([[-106,.45],[-104,9],[-96,21],[-83,36],[-64,54],[-55,60],[-32,68],[-15,74],[16,76],[49,73],[74,63],[95,46],[109,24],[115,.35]])
const front=profile([[-106,52],[-103,63],[-97,67],[-87,68],[-76,65],[-62,70],[-49,69],[-31,68],[-14,67],[0,65],[13,70],[30,71],[55,67],[79,56],[102,33],[115,-6]])
const G=x=>exp(-x*x)
export function radius(y,m){
 // Retain the angular anime jaw but round the last turn into the chin.
 // Nanami has his own squared-off menton in the role's geometry pass.
 const chin=(m.blond?0:m.f?1.09:1.74)*G((y+99)/8.3)*ease(-106,-103,y)
 return width(y)*(1+(m.jaw-1)*G((y+66)/42))+chin+m.anatomy[0]*G((y+91)/12)*ease(-106,-96,y)
}
function baseZ(y){return -8+60*G((y+106)/23)}
export function raw(x,y,m){
 const a=abs(x),k=radius(y,m),z=mix(baseZ(y),front(y),pow(max(0,1-(x/k)**2),.352))
 const h=(u,v,l,d)=>G((a-u)/l)*G((y-v)/d)
 const [,cheek,hollow,brow,lip,chin]=m.anatomy
 let sculpt=-3.2*h(30,0,23,14)+brow*h(25,16,27,8)+cheek*h(41,-21,21,16)
 sculpt-=hollow*h(50,-42,14,18)+1.7*h(63,14,13,24)+.9*h(15,-13,7,10)
 // A soft radix, narrow bony ridge and round paired wings. Keep a
 // shallow groove where the upper lip meets each nostril in profile.
 const bridge=G(a/(5.65+.061*max(0,-y)))
 sculpt+=m.tip*(13.7*bridge*G((y+26)/26)+8.1*h(0,-35,6.83,6.4)+4.5*h(7.31,-38,4.39,4.62)
   +1.4*h(0,-41,2.3,4)-1.14*h(5.8,-41,2.1,2.8))
 sculpt+=2*h(10,-57,16,13)+lip*h(4,-58,12,3.8)+1.76*h(0,-66,14,4.4)-1.2*h(0,-74,13,4)
 sculpt+=.58*h(3.2,-52,1.9,6)-.54*h(0,-52,1.9,6)-.9*h(21,-62,4,5)+chin*h(0,-90,16,12)
 if(m.miko){
   // Broad, healed scar, cut shallowly into the apple of the cheek.
   const path=y+20+.13*(x+41)+1.24*sin(x*.161)+.48*sin(x*.33)
   sculpt-=.49*G(path/1.32)*G((x+35)/36)
 }
 sculpt+=m.design.sculpt?.(x,y,m)??0
 return z+sculpt*ease(1,.84,a/k)*ease(-106,-99,y)
}
const inner=11.2,span=45.2
// The aperture is a pair of asymmetric ink curves, not an ellipse. Both
// lids fold onto the very same arc; the lower lid travels much less.
const upper=profile([[0,-4.8],[.095,1.5],[.27,6.55],[.49,9.05],[.69,8.35],[.875,5.15],[1,1.62]])
const lower=profile([[0,-4.8],[.22,-7.01],[.46,-7.72],[.68,-6.45],[.874,-3.41],[1,1.62]])
// A flat, raked lid casts a diagonal over the upper half of the iris.
const curseUpper=profile([[0,-6.3],[.16,-2.9],[.38,.44],[.69,3.67],[.89,4.5],[1,4.59]])
const curseLower=profile([[0,-6.3],[.16,-8.65],[.42,-9.3],[.64,-7.41],[.86,-3.3],[1,4.59]])
function edges(x,m){
 const u=sat((x-inner)/span),wave=sin(PI*u)
 const shift=((m.raven?4:0)+(m.crop?-1.5:0))*(u-.54)
 const top=m.suk?curseUpper(u):upper(u)+(m.lid-1)*11.4*wave+shift-(m.raven?1.9:0)*wave
 const low=m.suk?curseLower(u):lower(u)-(m.lid-1)*7.3*wave+shift
 const e={u,top,low,fold:low+.96*wave,mask:ease(6,inner,x)*ease(63,inner+span,x)}
 return m.design.lid?.(e,m)??e
}
function dome(x,y,m){
 const h=x-32
 return 64.7-.274*h-.0122*h*h-.014*y*y+(m.f?.82:0)+1.19*G(h/12.8)*G(y/11.7)
}
function lid(x,side,d,half,m,close=0){
 const {top,low,fold,mask}=edges(x,m)
 const edge=mix(half>0?top:low,fold,close)
 const y=half*d+edge*(1-ease(0,23,d))*mask
 const z=raw(side*x,y,m),off=.31+1.11*ease(0,1.48,d)
 const pleat=half>0?.64*G((d-2)/2)-.51*G((d-5.42-close*5)/1.6):.81*G((d-1.73)/1.69)-.32*G((d-4.83)/2.3)
 return vec(side*x,y,mix(z,dome(x,y,m)+off+pleat*ease(0,1,d),mask*ease(14,1.5,d)))
}
function sutra(root){
 // Continuous silk, folded under at both hems. On a tug the temple
 // climbs and the upper selvage takes up the slack. No texture slides.
 const band=new Quilt(),node=group(root),pin=vec()
 const rises=[],ridge=24,nu=164,nw=44
 band.patch(nu,nw,(u,w)=>{
   const a=(u-.5)*tau,b=abs(a),front=1-ease(1.01,1.71,b)
   const s=sin(a),c=cos(a),gather=G((b-1.16)/.45)
   const bottom=-23+10.4*G(a/.245)+26*ease(.54,1.64,b)+1.1*s
   const top=35-9*ease(.57,1.85,b)+2*s
   const t=sat((w-.04)/.92)
   const edge=-3.8*ease(.953,1,abs(2*w-1))
   const pleat=(.49+gather)*(1.07*sin(18*t-3.2*a+1.2*c)+.42*sin(31*t+5*a))
   const x=(79.3+1.09*gather+pleat+edge)*s
   const y=mix(bottom,top,t)+1.42*sin(5*a+1.8*t)
   const z=-5+(92.37+1.14*gather+pleat+edge)*c+front*(3.6*G(a/.22)-3.1*G((b-.4)/.22)*G((t-.33)/.19))
   // Vertex 106 of the third turn is the pressure point. The gathered
   // fabric cannot be displaced independently of this actual vertex.
   const tug=ease(-.36,.424,a)*ease(1.649,.93,a)
   const end=G((a-ridge*tau/nu)/.18)
   const stroke=G((t-.226-.478*(a-.91))/.118)
   const dx=s*tug*(1.82*stroke+6.8*end+1.76)
   const dy=tug*(mix(43.5,12.1,t)+2.53*sin(6.7*a)*t+end*3.16*(1.-t))
   const dz=tug*(4.48*c+1.74*stroke+9.6*end-.77+1.6*sin(t*21.+a*3))
   rises.push(dx,dy,dz)
   return [vec(x,y,z),[a,t,pleat,front]]
 })
 const mesh=band.mesh(node,material('#18172c',`
  float a=D.x,t=D.y;
  float crest=t-.715+.109*cos(2.73*a+.72)-.141*abs(a);
  float foldLine=abs(crest-.063*sin(4.1*a+1.6));
  float swoop=abs(t-.214-.069*pow(abs(a),1.7)-.067*cos(a*4.));
  float streak=smoothstep(.21,.87,abs(a))*(1.-smoothstep(.013,.081,foldLine));
  float bounce=H(swoop/.078)*H((a+.58)/.695);
  float selvage=1.-smoothstep(.012,.038,min(t,1.-t));
  float weave=sin(267.*t+26.*a+3.*sin(a*3.9))*(1.-smoothstep(.006,.023,fwidth(t)));
  float sheen=.76*smoothstep(-.26,.43,e)+.24*soft;
  col=base*mix(.46*fill,1.18*key,sheen);
  col*=1.-.254*H((a-.916)/.134)*H(t/.248)-.218*H((t-.053)/.033);
  col+=vec3(.053,.051,.097)*key*(.89*H((t-.83)/.067)+.36*H((t-.193)/.166)+.53*powc(spec,12.));
  col+=vec3(.11,.115,.187)*rim*(streak+bounce+.31*selvage);
  col+=shineEdge*.259+.014*(noise(st*vec2(411.,101.))-.5)+weave*.005;
  float pressure=H((a-.92)/.176)*H((t-.043)/.212);
  float bright=H((abs(crest)-.074)/.041)*smoothstep(.297,.83,a);
  col+=vec3(.043,.073,.161)*bright;
  col*=1.-.72*selvage-.162*H((crest+.067)/.051);
  col*=1.-.403*pressure;
 `,{defs:{TAGGED:1}}))
 const g=mesh.geometry,p=g.attributes.position,rest=p.array.slice()
 p.setUsage(T.DynamicDrawUsage)
 if(rises.length!==p.array.length)throw Error('Blindfold topology')
 let before=0
 node.userData.lift=amount=>{
   if(amount===before)return
   before=amount
   for(let i=0;i<rises.length;i++)p.array[i]=rest[i]+amount*rises[i]
   p.needsUpdate=true
   g.computeVertexNormals()
   g.computeBoundingSphere()
 }
 // Origin is directly on a rendered point, not on a fitted sphere.
 const h=3*(nu+1)+nu/2+ridge
 node.userData.hem=()=>pin.fromBufferAttribute(p,h).clone()
 node.visible=false
 return node
}
// Each quadrant has separate UVs for the lid folds. Average coincident
// boundary normals once, on both morph targets, without welding the lips
// of the eye opening. Otherwise a thin center seam catches the key light.
function blendSeams(g,nx,ny){
 const step=nx+1,size=step*(ny+1),a=vec(),b=vec()
 for(const [points,normals] of [['position','normal'],['fold','restN']]){
   const P=g.attributes[points],N=g.attributes[normals]
   function join(i,j){
    if(a.fromBufferAttribute(P,i).distanceToSquared(b.fromBufferAttribute(P,j))>1e-7)return
    a.fromBufferAttribute(N,i).add(b.fromBufferAttribute(N,j))
    if(a.lengthSq()<.0001)return
    a.normalize()
    N.setXYZ(i,a.x,a.y,a.z);N.setXYZ(j,a.x,a.y,a.z)
   }
   for(let j=0;j<=ny;j++){
    for(const off of [0,nx,size,size+nx])join(j*step+off,j*step+off+2*size)
   }
   for(let i=0;i<=nx;i++){
    join(i,i+size);join(i+2*size,i+3*size)
   }
 }
}
export function face(parent,id,compact=false){
 const design=designs[id],m={...cast[id],id,design,anatomy:design.anatomy},pose={...rig(),socketF:{value:new T.Vector4(0,0,0,0)},faceCue:{value:new T.Vector4(0,0,0,1)},blindfold:{value:0},reveal:{value:0},headLight:{value:vec()},headView:{value:vec()}}
 if(m.suk)Object.assign(pose,{extra:{value:1},vanish:{value:0}})
 if(id==='yuji'){
  pose.coverDab={value:Array.from({length:3},()=>new T.Vector4(0,0,-400,0))}
  pose.coverAir={value:0}
  pose.lipCtl={value:vec()}
  pose.raspberry={value:new T.Vector4()}
  pose.pressLine={value:vec()}
 }
 const {skin,ball}=complexion(m,pose),root=group(parent),rng=random(312)
 const skull=new Quilt(),eyes=new Quilt(),liner=new Quilt(),lashes=new Quilt(),brows=new Quilt()
 const nx=compact?100:316,ny=compact?70:209
 for(const side of [-1,1]){
  for(const half of [-1,1]){
   skull.patch(nx,ny,(u,w)=>{
    const d=(half>0?115:106)*pow(w,1.43),a=u*PI,y=half*d
    const f=radius(y,m)
    let x=sin(a)*f
    if(d<23)x=mix(x,76*sin(a),ease(23,12,d))
    if(a>PI*.5){
     // The mass behind the ear turns into the neck well before the chin.
     // Without this the close-cut profile carries a square lower corner.
     const nape=m.crop?.452*ease(1,-68,y)*ease(0,.57,-cos(a)):0
     const z=baseZ(y)+1.28*f*cos(a)*ease(-106,-46,y)*(1-nape)
     const p=vec(x*side,y,z)
     return [p,[0,0,0,0],p]
    }
    if(d<23){
     const e=edges(x,m)
     return [lid(x,side,d,half,m),[e.mask*half*ease(22.9,18,d),d,e.u,0],lid(x,side,d,half,m,1)]
    }
    const p=vec(side*x,y,raw(x,y,m));return [p,[0,0,0,0],p]
   },side*half<0)
   const thick=u=>half>0?(.68+2.36*ease(0,.56,u)+.45*ease(.64,.95,u))*(m.bang||m.f?1:.74)*(1-.38*ease(.901,1,u)):
     (.19+.74*ease(.14,.76,u))*(.84+.16*sin(17*u))
   liner.patch(78,4,(u,w)=>{
    const x=inner+u*span,d=thick(u)*w
    const f=k=>lid(x,side,d*(1-.235*k),half,m,k).add(vec(0,0,.47))
    return [f(0),[u,w,half,0],f(1)]
   })
   // A tapered brush flick beyond the outside corner.
   if(half>0)liner.patch(9,3,(u,w)=>{
    const f=k=>lid(inner+span,side,thick(1)*w*(1-u)*(1-.235*k),half,m,k)
       .add(vec(side*(m.crop?2.46:5.05)*u,u*(m.crop?.51:1)*(3.84-2.8*k),.47-1.37*u))
    return [f(0),[1,w,half,0],f(1)]
   })
   // Lashes bend out from the lid before curling. Keep the cells separated
   // instead of stacking coincident triangles that flicker in motion.
   function tuft(t,r,len,reach,shade){
    if(m.crop){len*=.43+.18*sin(t*44.6);reach*=.58}
    const taper=m.bang?(.45+.29*shade+.15*sin(t*57)):1
    lashes.patch(2,m.bang?12:7,(u,w)=>{
     const t0=sat(t+(u-.5)*taper*r*(1-.996*w**(m.bang?.86:1.27)))
     const f=k=>{
      const x=inner+span*t0
      const d=thick(t0)*.66*(1-.235*k)
      let p=lid(x,side,d,half,m,k)
      const sweep=w*(.42+.58*w),curl=w*(1.36-.36*w)
      return p.add(vec(side*reach*curl,len*sweep*half*(1-(half>0?1.61:.68)*k),
        .34+curl*(2.6+len*.32)-.28*reach*w+.47*shade*w))
     }
     return [f(0),[u,w,half,shade],f(1)]
    })
   }
   if(half>0){
    const fl=m.bang?1:m.bob?.91:m.miko?.84:m.raven?.53:.42
    const bunches=m.bang||m.f?10:7
    for(let i=0;i<bunches;i++){
     const t=.17+.79*(i+rng(.33,.61))/bunches+(m.bang?.019*sin(i*1.83+side):0)
     const len=(2.65+4.54*t)*rng(.74,1.06)*fl*(m.bang?.84+.161*cos(5.2*i+side):.58+.42*ease(.14,.59,t))
     const sweep=(.33+6.63*t*t)*fl
     const mass=(m.bang?.044:m.f?.054:.022)*(.52+.64*t)
     tuft(t,mass,len,sweep,rng(.4,1))
     if(!compact){
      tuft(t-.022,.017,len*rng(.84,1.32),sweep-.61,rng(.3,.7))
      tuft(t+.025,.012,len*rng(.88,1.2),sweep+1.37,rng(.45,1))
     }
    }
   }else{
    if(m.bang||m.f)for(let i=0;i<8;i++){
     // Pair some of the fine lower lashes; the gaps between bunches
     // should not read as a row of identically spaced spikes.
     const t=.454+.067*i+.014*sin(i*2.14+.68*side)
     const len=rng(1.19,2.48)*(.61+.083*i)
     const out=.17+.29*i+.37*cos(2.31*i-side)
     tuft(t,.011+.00126*i,len,out,.92)
     if(!compact&&(i===2||i===5||i===6))tuft(t-.022,.009,len*.77,out-.64,.58)
    }
   }
  }
  eyes.patch(80,24,(u,w)=>{
   const x=inner+u*span,{top,low,fold}=edges(x,m)
   const y=mix(low-.3,top+.3,w)
   return [vec(side*x,y,dome(x,y,m)+.13),[u,w,side,fold],vec(side*x,fold,dome(x,fold,m)-.21)]
  },side<0)
  const brow=(t,off)=>{
   const x=9.4+51.4*t
   const shape=m.suk?-5.9+5.3*t:m.crop?7.21-7.46*t:m.miko?4.7-3.3*t:m.bob?1.92+1.93*t:m.blond?1.3-5.7*t:m.raven?-1.1+2*t:0
   const y=11.08+10.6*t-6.55*ease(.69,1.04,t)+3.71*sin(2.75*t)+shape+off
   return vec(x*side,y,raw(x,y,m)+1.5)
  }
  const weight=t=>m.suk?(8.13-3.14*ease(0,.47,t))*(1-pow(t,3.9)):
    ((m.f?3.51:m.crop?4.78:m.blond?5.85:4.48)*(.35+.65*ease(0,.147,t))*(1-.98*pow(t,2.47)))
  brows.patch(86,9,(u,w)=>{
   const start=(.009+.017*w+.009*sin(w*9.+side))*ease(.142,0,u)
   const shape=1+.061*sin(35*u+side)+.039*cos(67*u-.71*side)
   return [brow(u+start,(w-.5)*shape*weight(u)),[u+start,w,0,0]]
  })
  // Tapered, separate filaments at the inner end break its blunt profile.
  if(!compact)for(let i=0;i<11;i++){
   const t=.062*i/11,r=.39+.12*cos(i*5.+side)
   brows.patch(2,5,(u,w)=>{
    const pos=t+(.066+.016*sin(i+side))*w
    const y=(-.45+i*.028+.74*w-.13*w*w+.061*sin(1.31*i+side))*weight(pos)+r*(u-.5)*(1.-w*w)
    const p=brow(pos,y)
    p.z+=.28+.089*w+i*.007
    return [p,[pos,u,1,w]]
   })
  }
  for(let i=0;i<(compact?5:27);i++){
   const t=rng(.002,.817),a=rng(-.69,.15),len=rng(.032,.148),fine=rng(.174,.51)
   brows.patch(1,5,(u,w)=>{
    const pos=t+w*len
    const body=m.crop?(.741*a+(.587-.29*t)*w):a+(.81-.37*t)*w
    const p=brow(pos,body*weight(pos)+fine*(u-.5)*(1-w))
    p.z+=.32+.14*w+i*.004
    return [p,[pos,u,1,w]]
   })
  }
  if(m.crop&&!compact){
   const tuft=random(side<0?5102:71855)
   for(let i=0;i<247;i++){
      const f=tuft(.002,.878),h=tuft(-.41,.37)
      const fan=(1.-f),fall=tuft(-.39,.411)
      const len=tuft(.067,.185)*(1-.622*f),cut=tuft(.144,.351)
      const pigment=tuft(.033,.92)
      brows.patch(1,6,(u,w)=>{
        const k=f+len*w,swing=.354+.25*fan-.588*h
        const offset=(h+swing*w-.363*w*w+fall*.19)*weight(k)
        const p=brow(k,offset+cut*(u-.5)*(1.014-w*w)+fall*w*.42)
        p.z+=.29+.133*w+.242*pigment+.187*w*(1-w)
        return [p,[k,pigment,3,w]]
      })
   }
  }
  if(m.bang&&!compact){
   // Slim irregular foil gathers in the direction of the arch; sparse at
   // the temporal end. No RNG consumption to displace the second eye.
   for(let i=0;i<116;i++){
    const r=sin(i*179.29+side*.64),v=cos(i*2.69+side)
    const from=.004+.945*(i+.36*r)/116, len=(.079+.028*r)*(1-.614*from)
    const base=-.259+.45*v,dir=.62-.47*from-.78*base+.072*r
    brows.patch(1,6,(u,w)=>{
     const s=from+w*len
     const fall=(.04+.31*from)*v*w*(.82+.18*r)
     const p=brow(s,(base+dir*w-.21*w*w)*weight(s)+(.121+.047*v)*(u-.5)*(1.-w*w)+fall)
     p.z+=.47+.145*w+i*.0016+.091*r
     return [p,[s,u,2,w]]
    })
   }
  }
  auricle(root,side,m.skin)
  if(m.bob)ell(root,metal('#f4ce87'),side*75,-32,16.6,2.37)
 }
 const skinMesh=skull.mesh(root,skin),inverse=new T.Matrix4()
 blendSeams(skinMesh.geometry,nx,ny)
 skinMesh.onBeforeRender=(renderer,scene,cam)=>{
  inverse.copy(skinMesh.matrixWorld).invert()
  pose.headLight.value.copy(skin.uniforms.L.value).transformDirection(inverse)
  pose.headView.value.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inverse).normalize()
 }
 const aperture=eyes.mesh(root,ball)
 if(m.bang){
   // Empty channels are always outside the character; no default pad at the origin.
   skin.uniforms.otherFace={value:[vec(0,0,-1200),vec(0,0,-1200)]}
   skin.uniforms.padAnchor={value:Array.from({length:4},()=>new T.Vector4(0,0,-1200,1))}
 }
 if(m.miko)skinMesh.geometry.setAttribute('contactMove',new T.BufferAttribute(new Float32Array(skinMesh.geometry.attributes.position.count*3),3))
 const fold={defs:{TAGGED:1,FOLD:1,INK:1},pose}
 const lines=liner.mesh(root,material('#1b1525',`
  float low=1.-step(0.,D.z);
  float duct=1.-smoothstep(.064,.42,D.x);
  float wet=H((D.x-.343-.021*sign(p.x))/.091)+.46*H((D.x-.737)/.032);
  col=mix(base,vec3(.31,.164,.189),low*.69)*(.79+.21*key);
  col+=low*(vec3(.16,.064,.049)*duct+.106*wet*H(D.y/.41)*key);
 `,fold))
 const feather=lashes.mesh(root,material(m.bang?'#fcfcff':'#291928',`
  float edgeInk=smoothstep(.025,.19,min(D.x,1.-D.x)*(1.-.31*D.y));
  col=mix(vec3(.151,.096,.164),base*(.66+.29*D.w),edgeInk)*key;
  col+=rim*.086*H((D.y-.41-.17*D.w)/.18)*edgeInk;
 `,fold))
 const arches=brows.mesh(root,material(m.brow,`
  // Cone-filtered microfibres. Slope and clump phase change over the brow.
  float bend=D.x-(.138-.096*D.x)*D.y+.017*D.y*D.y;
  float noiseA=noise(vec2(90.*bend,3.25*D.y+5.1*sign(p.x)));
  float noiseB=noise(vec2(223.*bend+2.8*noiseA,1.6*D.y));
  float filament=.63*(noiseB-.5)+.49*(noiseA-.5)+.18*sin(722.*bend+17.*noiseA);
  float fade=1.-smoothstep(.003,.019,fwidth(D.x));
  float tip=1.-smoothstep(.024,.33,D.x);
  float mass=1.-smoothstep(.29,.51,abs(D.y-.5));
  float root=noise(vec2(86.*D.x+5.*D.y,2.1*D.y+4.*sign(p.x)));
  float wear=(.13+.24*tip)*(1.-mass)*(.48+.86*root*fade);
  float cover=mix(smoothstep(.042,.177,min(D.y,1.-D.y)),.66,min(1.,D.z));
  col=mix(vec3(.217,.147,.193),base,cover)*mix(.81*fill,key,.73);
  col*=.948+.1*D.y+.19*filament*fade*(1.-D.z);
  col=mix(col,vec3(.664,.418,.378)*mix(key,fill,.5),wear*(1.-D.z));
  if(D.z>1.5)col=base*(.61+.35*noise(vec2(182.*D.x,3.5*D.w)))*mix(fill,key,.79);
  #ifdef CROPPED
   if(D.z<.5){
     col+=vec3(.074,.053,.042)*(.512+.49*D.y);
     col*=.876+.41*noiseA+.083*filament;
   }else if(D.z>2.5){
     col=base*mix(fill,key,.41+.33*soft)*(.646+.66*D.y+.219*D.w);
     col+=vec3(.117,.067,.079)*D.y*H((D.w-.36-.12*D.y)/.26);
   }
  #endif
  
 `,{defs:{BROW:1,TAGGED:1,...(m.crop?{CROPPED:1}:{})},pose}))
 const hair=groom(root,m,pose,compact)
 const blindfold=m.bang?sutra(root):group(root)
 const glasses=group(root),nano=!!m.blond
 const lens=material(nano?'#355533':'#0c1131',`
 vec3 r=reflect(-v,n);
 float t=r.y-.28*r.x;
 float horizon=smoothstep(-.064,.061,t);
 float fresnel=powc(1.-facing,2.41);
 float pane=H((t-.356)/.118)*H((r.x+.184)/.567);
 float frame=H((r.x+.314+.25*r.y)/.023)+H((r.x-.075+.25*r.y)/.019);
 vec3 sky=mix(.71*fill,key,.59);
 col=base*(.68+.29*r.y)*(.619+.37*key);
 col+=sky*((.116+.097*r.y)*horizon+.049*H((t+.097)/.052));
 col+=key*(.195*pane*(1.-.85*frame)+.29*powc(spec,31.)+.47*powc(spec,271.));
 col+=rim*(.14*fresnel+.071*H((t+.44)/.112))+shineEdge*.32;
 float photo=smoothstep(106.481,106.65,clock)*(1.-smoothstep(109.484,109.503,clock));
 vec2 cloudUV=r.xy*vec2(3.31,6.73)+r.z*2.42;
 float cloud=smoothstep(.41,.719,noise(cloudUV)+.21*noise(cloudUV*2.876)-.11);
 float reflectedSky=smoothstep(-.19,.33,t+.111*cloud);
 col+=photo*(vec3(.072,.148,.264)+.099*cloud)*reflectedSky;
 float foliage=1.-smoothstep(.023,.073,r.y-.18*cloud-.079*noise(cloudUV*5.67)+.031+.264*sin(2.9*r.x));
 col=mix(col,col*.73+vec3(.064,.107,.062)*cloud,photo*foliage*.739);
 col+=photo*vec3(.31,.319,.34)*H((t-.276-.19*r.x)/.026)*H((r.x+.32)/.183);
 col+=photo*vec3(.44,.47,.57)*H((r.x+.23)/.042)*H((r.y-.163)/.029);
 `)
 const rim=metal('#58474a')
 if(id==='gojo'||m.blond){
   const r=nano?21:26.9
   for(let s of [-1,1]){
     const g=group(glasses,35*s,0,86);g.rotation.y=s*.165
     ell(g,lens,0,0,0,r,r*.989,5.3,54)
     const ring=new T.Mesh(new T.TorusGeometry(r,1.13,10,64),rim);g.add(ring)
     wire(glasses,rim,1.32,[[s*(35+r),1,81],[s*75,3,50],[s*82,5,15],[s*79,-1,0]])
   }
   wire(glasses,rim,1.18,[[r-35,2,86],[0,5,90],[35-r,2,86]])
 }
 glasses.visible=nano
 // Nobara clones her folded materials for a wink. Bind before that split
 // and then pick up any custom lash brushes added by the other roles.
 bindFacialRig(root,ball)
 const animate=design.portrait?.({root,m,pose,hair,glasses,blindfold,skin,ball,compact,skull:skinMesh,depth:(x,y)=>raw(x,y,m)})
 bindFacialRig(root,ball)
 if(m.miko){
  // Upper and lower lids roll back into the orbit on closure. Apply to
  // every morph rail, including the two lash groups, before skinning.
  for(const mesh of root.children){
   if(!mesh.material?.defines?.FOLD||!mesh.material.uniforms.faceCue)continue
   const g=mesh.geometry,f=g.attributes.fold
   for(let i=0;i<f.count;i++){
    const x=f.getX(i),y=f.getY(i),z=f.getZ(i)
    const orbit=G((x+29)/23.8)*G((y+7.4)/10.6)*ease(39,59,z)*ease(3,-12,x)
    const setback=mesh===skinMesh?11.1:mesh===aperture?11.4:21.6
    f.setZ(i,z-orbit*setback)
   }
   const rest=g.attributes.position
   g.setAttribute('position',f);g.computeVertexNormals()
   g.setAttribute('restN',g.attributes.normal.clone())
   g.setAttribute('position',rest);g.computeVertexNormals()
   if(mesh===skinMesh)blendSeams(g,nx,ny)
  }
 }
 return {id,m,root,pose,hair,glasses,blindfold,express(opt={},time=0){
   if(pose.coverDab){pose.coverAir.value=0;pose.lipCtl.value.setScalar(0);pose.raspberry.value.w=0;for(const pad of pose.coverDab.value)pad.w=0}
   for(let k of ['shut','anger','mouth','joy','cry','wind','pain','roll','fire','impulse','blush'])pose[k].value=opt[k]??0
   if(m.suk){
    squeeze(pose.socketF.value,time)
    pose.extra.value=sat(opt.extra??(1-pose.shut.value))
    pose.vanish.value=sat(opt.vanish??0)
   }
   pose.gaze.value.set(opt.x||0,opt.y||0)
   pose.faceCue.value.set(opt.pull??0,opt.brace??0,opt.pursuit??0,opt.freeJaw??1)
   blindfold.visible=!!m.bang&&Number(opt.blindfold??0)>=.5
   pose.blindfold.value=Number(blindfold.visible)
   pose.reveal.value=opt.reveal||0
   blindfold.userData.lift?.(pose.reveal.value)
   aperture.visible=lines.visible=feather.visible=arches.visible=!blindfold.visible||pose.reveal.value>0
   glasses.visible=nano||(!blindfold.visible&&opt.glass!=null)
   glasses.position.y=-(opt.glass??0)*29
   glasses.rotation.x=.04+(opt.glass??0)*.04
   animate?.(time,opt)
 }}
}
