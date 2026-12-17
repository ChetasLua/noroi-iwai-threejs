import {T,group,vec,sin,cos,PI,tau,mix,ease,Quilt} from './math.js'
import {material} from './surface.js'

// The last animal leaving the shore is solid even when the suit dissolves.
const shed=`
 if(clock>=63.&&clock<66.){
   gl_FragColor=vec4(power*col,1.);
   return;
 }
`
const tagged={defs:{TAGGED:1}}

// u runs from costa to trailing edge, r from the thorax to the scallops.
// Tag: forewing flag, number of bays, transverse and radial lengths in mm.
const scales=`
 float u=st.x, r=st.y, fore=D.x, bays=D.y;
 float lane=u*bays;
 float across=D.z/bays;
 float pixel=max(.018,length(fwidth(st)*D.zw)*.75);

 // Radial forks, cubitus, and two or three median branches leaving a
 // closed discal cell. The distal ends land on the raised ribs of the mesh.
 float arc=sin(3.14159*r);
 float radial=3.-.42*arc, cubitus=5.+fore+.24*arc;
 float fork=radial-smoothstep(.28,.93,r);
 vec4 branches=vec4(fork-smoothstep(.52,.98,r),fork,radial,cubitus);
 vec4 gaps=abs(lane-branches);
 float d=min(min(gaps.x,gaps.y),min(gaps.z,gaps.w));
 d=min(d,abs(lane-cubitus-smoothstep(.18,.85,r)));
 float disc=C((lane-radial)/(cubitus-radial));
 float cap=.48+.081*sin(disc*3.14159)-.033*disc;
 float crossbar=length(vec2((r-cap)*D.w,across*(lane-clamp(lane,radial,cubitus))));
 float mid=min(abs(lane-4.+.22*arc),abs(lane-5.-.123*arc)+1.-fore);
 float gap=min(crossbar,min(d*across,length(vec2(mid*across,min(0.,r-cap)*D.w))));
 float nib=mix(.165,.078,r);
 float line=C(min(2.*nib,nib+.5*pixel-gap)/pixel)*smoothstep(.09,.33,r);

 // Structural blue: the flash follows the curved normal, but the scale
 // grain, the ink and the bright shoulder of each vein travel with the wing.
 float ridge=sin(3.14159*lane);
 float flash=C(.58*facing+.38*soft+.21*spec-.23+.072*ridge*ridge);
 float foil=smoothstep(.39,.91,flash+.14*sin(6.2*r-1.9*u));
 vec3 velvet=vec3(.051,.036,.114)+vec3(.041,.055,.12)*soft;
 vec3 blue=mix(vec3(.165,.112,.69),vec3(.015,.44,1.),smoothstep(.11,.66,flash));
 blue=mix(blue,vec3(.084,.955,1.),foil*(.64+.36*ridge*ridge));
 blue*=.76+.24*smoothstep(.12,.48,r)+.082*fore;
 blue+=vec3(.13,.23,.24)*H((r-.59-.16*cos(3.*u+4.*flash))/.119);
 blue+=(noise(st*vec2(97.,68.))-.5)*.104*(1.-smoothstep(.1,.6,pixel));
 blue=mix(velvet,blue,smoothstep(.028,.26,r+.042*ridge*ridge));
 vec3 wire=mix(vec3(.36,.39,1.),vec3(.54,1.,1.),foil);
 blue+=wire*(.12+.24*shine)*H((gap-.19)/(.12+.22*pixel));
 blue=mix(blue,velvet+.096*wire*foil,line*.93);
 if(!gl_FrontFacing)blue=mix(blue,vec3(.17,.115,.32),.56);
 if(clock>=64.&&clock<66.)blue+=vec3(.012,.096,.099)*max(0.,-n.y)*(.43+.39*ridge*ridge);

 // Heavy apical ink, an interrupted string of pearl spots, a fine
 // forget-me-not blue hairline inside the outer contour.
 float apex=fore*(1.-smoothstep(.12,.59,u));
 float margin=1.8+2.16*apex+.4*ridge*ridge+.36*sin(7.*u+fore);
 float outer=(1.-r)*D.w;
 float side=min(u,1.-u)*D.z;
 float field=min(outer-margin,side-mix(.94,.56,u));
 float aa=max(.07,.52*pixel);
 col=mix(velvet,blue,smoothstep(-aa,aa,field));
 float pearl=length(vec2((fract(lane)-.5)*across,(outer-.57*margin)*.84));
 float size=.3+.52*apex+.21*(1.-fore)+.09*cos(13.*u);
 float spots=smoothstep(.13,.45,side)*(1.-smoothstep(size-aa,size+aa,pearl));
 col=mix(col,mix(vec3(.31,.76,1.),vec3(1.,.98,.85),.31+.69*apex),spots);
 col+=wire*.48*H((outer-.41)/(.12+.2*pixel))+.23*shineEdge;
 if(clock>=64.&&clock<66.)col+=vec3(.236,.241,.189)*max(0.,-n.y)*H(outer/1.24);
 if(clock>=63.&&clock<64.13)col+=vec3(.18,.093,.069)*H((r-.18)/.26)*(1.-fore)*(1.-smoothstep(63.752,64.13,clock));
`+shed

// Right-hand outlines, in the original ~47 x 34 mm envelope. The bowed
// leading edge of the hindwing tucks underneath the forewing's tornus.
const planforms=[
 {fore:0,bays:7,root:[-.23,-1.63],bow:[.44,.14],
  rim:[[15.2,1.36],[17.42,-.31],[18.1,-3.73],[17.6,-7.2],[15.1,-10.86],
       [11.2,-13.52],[7.17,-15.43],[4.46,-15.07],[2.72,-13.37]]},
 {fore:1,bays:8,root:[2.51,.33],bow:[2.94,-1.06],
  rim:[[19.56,18.28],[22.16,18.08],[23.42,16.12],[23.43,13.45],[22.68,9.64],
       [22.26,6.42],[20.89,2.83],[18.21,-.31],[14.27,-2.23]]}
]

function membranes(frame){
 const sheet=new Quilt(),sides=[]
 const hingeX=.91
 for(const sign of [-1,1]){
  const nodes=[]
  sides.push({sign,nodes})
  for(const {fore,bays,root,bow,rim} of planforms){
   const edge=new T.CatmullRomCurve3(rim.map(([x,y])=>vec(x,y)))
   const tips=edge.getSpacedPoints(bays*8),length=edge.getLength()
   sheet.patch(bays*8,19,(u,r,i)=>{
    const tip=tips[i],pin=mix(root[0],root[1],u),bend=4*r*(1-r)
    const rib=cos(tau*bays*u),scallop=(fore?.16:.27)*(1-rib)*sin(PI*u)
    const radius=Math.hypot(tip.x-hingeX,tip.y-pin)
    const f=r*(1-scallop/radius)
    const x=(tip.x-hingeX)*f-(fore?0:.56*u*u*bend)
    const y=mix(pin,tip.y,f)+mix(bow[0],bow[1],u)*bend
    // Flatten the hind costa where the forewing bears on it, even under
    // maximum air load. Let it inflate again below the overlapping seam.
    const free=fore?1:ease(-1.67,-8.4,y)
    const arch=.42*bend+(.28+1.21*free)*sin(PI*u)*sin(2.64*r)+.134*r*r*rib
    const z=(fore?.49:-.49)+arch-.42*r*(1-free)
    // Store rest samples, never a deformed previous frame. Both wings
    // share the same delay near the overlap; the soft hind margin lags most.
    const lag=.62*(x/22.6)**2+.12*r+.012*(2.51-y)+(fore?0:.022+.46*u*u*r)
    nodes.push({x,y,pin,z,arch,lag})
    return [vec(sign*(hingeX+x),y,z),[fore,bays,mix(root[0]-root[1],length,r),radius]]
   },sign<0)
  }
 }
 const skin=sheet.mesh(frame,material('#19d9ff',scales,tagged))
 const g=skin.geometry,pos=g.attributes.position
 pos.setUsage(T.DynamicDrawUsage)
 g.attributes.normal.setUsage(T.DynamicDrawUsage)
 g.boundingSphere=new T.Sphere(vec(),32)
 return (phase,effort,bank,crest,latch=0)=>{
  let index=0
  for(const {sign,nodes} of sides){
   const beat=phase+.194*sign*bank,drive=effort*(1-.107*bank*sign)
   const sweep=.046*drive*cos(beat-.41),c=cos(sweep),s=sin(sweep)
   for(const node of nodes){
    const wave=beat-node.lag
    const a=mix(mix(.17+drive*(.275+.706*sin(wave)),1.11,.39*crest),1.21+.113*sin(wave+.34*sign),latch)
    const ca=cos(a),sa=sin(a)
    const x=c*node.x-s*(node.y-node.pin)
    const y=node.pin+c*(node.y-node.pin)+s*node.x
    const z=node.z-.57*node.arch*drive*cos(wave)
    pos.setXYZ(index++,sign*(hingeX+x*ca-z*sa),y,x*sa+z*ca)
   }
  }
  pos.needsUpdate=true
  g.computeVertexNormals()
 }
}

// Combine the little plates and appendages by moving part, not per scale.
function anatomy(frame,feet){
 const legs=[]
 const shell=material('#16132c',`
   float collar=D.w*H((st.y-.74)/.1);
   col=D.rgb*(.54+.62*soft)+vec3(.09,.42,.63)*collar;
   col+=vec3(.093,.245,.52)*powc(1.-facing,2.)+.72*key*powc(spec,59.);
   col=mix(vec3(.034,.018,.067),col,smoothstep(.04,.23,facing));
   if(clock>=63.&&clock<63.99)col+=vec3(.128,.056,.028)*max(0.,-n.y)*(1.-smoothstep(63.752,63.956,clock));
 `+shed,tagged)
 const dark=[.06,.037,.092,0],thorax=[.105,.105,.215,.41]
 const ring=[.091,.077,.15,.64],pearl=[.93,.94,.86,0]
 const chest=new Quilt(),face=new Quilt(),tail=new Quilt()
 function plate(q,tint,x,y,z,rx,ry,rz){
  q.patch(16,8,(u,v)=>{
   const a=u*tau,b=(v-.5)*PI,r=cos(b)
   return [vec(x+rx*r*sin(a),y+ry*sin(b),z+rz*r*cos(a)),tint]
  })
 }
 function filament(q,path,radius){
  const curve=new T.CatmullRomCurve3(path.map(p=>vec(...p)))
  const points=curve.getPoints(14),tangents=points.map((_,i)=>curve.getTangent(i/14))
  q.patch(6,14,(u,v,i,j)=>{
   const p=points[j],d=tangents[j],a=tau*u,r=radius*(1-.36*v)
   return [vec(p.x+d.y*r*sin(a),p.y-d.x*r*sin(a),p.z+r*cos(a)),dark]
  })
 }
 plate(chest,dark,0,3.33,0,1.46,1.09,1.17)
 plate(chest,thorax,0,1.54,0,1.86,1.98,1.54)
 plate(chest,thorax,0,-.67,0,1.51,1.41,1.29)
 plate(face,thorax,0,1,0,1.45,1.48,1.25)
 for(const s of [-1,1]){
  plate(face,dark,s*1.05,1.24,.53,.77,.95,.79)
  plate(face,pearl,s*1.19,1.64,1.21,.21,.25,.16)
  filament(face,[[s*.52,1.9,.61],[s*1.2,4.13,.98],[s*2.49,6.23,1.3],[s*4.24,7.65,1.12]],.16)
  plate(face,dark,s*4.29,7.71,1.12,.31,.38,.3)
  plate(face,pearl,s*4.31,7.79,1.38,.15,.16,.095)
  for(let i=0;i<3;i++){
   const y=2.49-i*1.41
   legs.push({start:chest.P.length/3,s,i,y})
   filament(chest,[[s*.79,y,-.78],[s*(1.93+.3*i),y+.44,-1.76],
    [s*(2.22+.17*i),y-1.62,-2.24],[s*1.7,y-2.79,-1.89]],.139)
  }
 }
 for(let i=0;i<7;i++){
  const radius=1.18-.017*i*i
  plate(tail,ring,0,-.55-1.23*i,-.028*i*i,radius,.95,radius*.91)
 }
 const trunk=chest.mesh(frame,shell)
 const pos=trunk.geometry.attributes.position
 pos.setUsage(T.DynamicDrawUsage)
 let bent=false
 function land(toe,leave,time){
   feet.length=0
   if(!toe||leave>=1){
     if(bent){pos.array.set(chest.P);pos.needsUpdate=true;trunk.geometry.computeVertexNormals();bent=false}
     return
   }
   bent=true
   frame.updateWorldMatrix(true,false)
   for(const {start,s,i,y} of legs){
     // Each tarsus closes against a measured point on the knuckle.
     const h=[87,83,77][i]
     const release=ease(.004*(2-i),.068-.007*i,time)
     const a=frame.worldToLocal(toe(h,10)),b=frame.worldToLocal(toe(h,14))
     const pad=s*a.x>s*b.x?a:b
     const end=vec(s*1.7,y-2.79,-1.89)
     const move=pad.clone().sub(end)
     for(let k=0;k<15;k++){
       const bias=ease(.394,1,k/14)*(1-release)
       for(let r=0;r<=6;r++){
         const j=start+k*7+r,p=vec().fromArray(chest.P,j*3)
         if(k===14)p.lerp(end,1-release)
         p.addScaledVector(move,bias)
         pos.setXYZ(j,p.x,p.y,p.z)
       }
     }
     const tip=vec().fromBufferAttribute(pos,start+14*7)
     feet.push({tip:frame.localToWorld(tip),pad:frame.localToWorld(pad)})
   }
   pos.needsUpdate=true;trunk.geometry.computeVertexNormals()
 }
 const head=face.mesh(frame,shell),abdomen=tail.mesh(frame,shell)
 head.position.y=3.86;abdomen.position.y=-1.6
 return (phase,effort,bank,toe,leave,time)=>{
  land(toe,leave,time)
  head.rotation.set(-.08*effort*cos(phase-.43),.16*bank,-.21*bank)
  abdomen.rotation.set(.09+.17*effort*cos(phase-.97)-.401*(1-leave),0,.34*bank+.04*sin(phase-1.2))
 }
}

export function morpho(parent){
 const root=group(parent),frame=group(root)
 const feet=[],flap=membranes(frame),flex=anatomy(frame,feet)
 return {root,frame,feet,fly(t,cam,p,{s=1,roll=0,angle=.25,rate=1,perch=null,leave=1,toe=null,time=0,direction=null,banking=0}={}){
  root.visible=true;root.position.copy(p);root.quaternion.copy(cam.quaternion)
  root.rotateZ(roll);root.rotateX(angle);root.scale.setScalar(s)
  if(direction)root.quaternion.slerp(direction,banking)
  // Keep the director's anchor fixed. A few firm beats, a shallow glide,
  // then a recovery. The long-axis bank leads the head and abdomen.
  const tick=t*rate,breath=3.37*tick+.41*sin(1.82*tick)
  const beat=19.3*tick+.24*sin(breath)+.21
  const phase=beat-.19*cos(beat),effort=1-.52*(.5+.5*cos(breath))**3
  const bank=.361*sin(2.71*tick+.54*sin(breath))-.12*roll
  const pitch=.116*effort*cos(phase-.64)+.062*sin(breath-.4)
  // The last two climbs in benediction() rise with sin(7*t). Pitch into
  // the turn and tuck the high wing at each crest, keeping the title path.
  const crest=t>118.34?(.5+.5*sin(7*t))**2:0
  frame.rotation.set(pitch+.41*crest,bank+.38*crest,-.08-.28*bank+.053*sin(breath)+.1*crest,'ZXY')
  if(perch&&leave<1)frame.quaternion.copy(root.quaternion.clone().invert().multiply(perch).slerp(frame.quaternion,leave))
  flap(phase,effort*mix(.27,1,leave),bank,crest,1-ease(.434,1,leave))
  flex(phase,effort,bank,toe,leave,time)
 }}
}
