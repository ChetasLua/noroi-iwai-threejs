// Nobara's knife-pleated indigo overskirt. Millimetres in pelvis space;
// +Z faces the placket. A static load solve per pose, not a wind simulation.
import {T,vec,sin,cos,tau,max,min,abs,ease,sat,mix,profile,Quilt} from './math.js'
import {material} from './surface.js'

// The long face of each fold rolls under a shorter return. The centre front
// is a box pleat; knife pleats on either side open away from it. No normals,
// colours or fasteners are bound to the camera.
const repeat=18,along=14,N=repeat*along,M=40
const bell=x=>Math.exp(-x*x)
const seam=profile([[0,.14],[.065,.037],[.143,0],[.21,.048],[.31,.272],
 [.42,.693],[.51,.93],[.601,1],[.673,.925],[.79,.63],[.926,.318],[1,.14]])
const hip=profile([[-64,173],[-35,182],[1,189],[59,195],[120,199],[212,207],[391,233]])
const depth=profile([[-64,147],[-30,155],[4,160],[82,167],[164,159],[218,154],[391,177]])
const startY=54,drop=461
const slopes=[0,.13,.27,.45,.66,.92,1.27,1.76,2.5]
const planes=40,step=slopes.length
const normals=Array.from({length:planes},(_,k)=>[sin(k*tau/planes),cos(k*tau/planes)])
const columns=Array.from({length:N},(_,i)=>{
 const a=(i/N-.5)*tau,s=sin(a),c=cos(a)
 const q=Math.abs(i-N/2)/along+.592,f=q%1
 // Unequal flutes and a soft return along the centre back.
 const fold=seam(f),spread=1+.105*sin(5*a+.72)+.054*cos(7*a-.53)
 return {a,s,c,f,fold,spread}
})
const softMax=(a,b,k)=>max(a,b)+Math.max(0,k-abs(a-b))**2/(4*k)
const weave=`
 // The press line and the grazing light travel with the cloth. Use a
 // footprint-filtered twill so the distant walk doesn't shimmer.
 float flute=D.x, openness=D.y, d=st.y*461., hem=461.-d;
 float warp=st.x*1320.+d*.74;
 float grain=sin(warp)*(1.-smoothstep(.78,2.82,fwidth(warp)));
 float silk=powc(dot(n,hv),12.);
 vec3 dye=mix(base*direct,base*mix(fill*vec3(.45,.446,.66),key,soft),.41);
 float reach=.52+.48*soft, summit=smoothstep(.69,.99,flute)*openness;
 float occlusion=(1.-smoothstep(.04,.48,flute))*openness;
 col=dye*(.87+.14*flute*openness-.37*occlusion+.044*grain);
 col+=vec3(.047,.048,.074)*key*(summit*.56+silk*.612)*reach;
 col+=shineEdge*(.145+.065*summit);
 // Woven yoke over the tucked jacket. Its last brass snap sits above it.
 float yoke=1.-smoothstep(32.,36.,d);
 float seamB=H((d-34.)/2.3)+H((d-4.1)/1.7);
 col=mix(col,vec3(.078,.076,.156)*direct+key*.028*silk,yoke*.85);
 col*=1.-.49*seamB-.27*H((d-39.)/5.);
 col+=key*vec3(.058,.049,.061)*H((d-29.4)/1.62)*reach;
 // Two narrowly spaced satin picks and a copper-coloured stitch inside
 // the turned hem. Reflections, not emission, define the bands.
 float fw=max(.92,.43*fwidth(d));
 float pick=1.-smoothstep(4.4-fw,4.4+fw,abs(hem-28.5));
 float piping=1.-smoothstep(1.73-fw,1.73+fw,abs(hem-17.));
 float thread=1.-smoothstep(1.07-fw,1.07+fw,abs(hem-35.6));
 float gloss=.48+.41*powc(dot(n,hv),6.)+.36*soft+.27*summit;
 col+=gloss*(key*vec3(.071,.073,.118)*pick+rim*vec3(.088,.091,.144)*piping+
           key*vec3(.112,.072,.045)*thread)*(1.-.71*occlusion);
 col*=1.-.34*H((hem-7.6)/1.7)-.29*H((hem-38.)/1.5);
 col*=.48+.52*smoothstep(.02,.25,facing);
 col*=1.-.58*D.w;
 if(!gl_FrontFacing)col*=.47;
`

// Support planes through the *posed trousers*. For a plane (nx,k,nz),
// h = max(nx*x + k*y + nz*z). At height y, the outward allowance of a
// supporting plane is h-k*y. The tightest plane still contains both legs.
// Opposing knees can never carve a valley between them. The fold then
// adds material OUTSIDE this envelope instead of subtracting from it.
function loadField(){
 const hull=new Float64Array(planes*step)
 const m=new T.Matrix4(),p=vec()
 function collect(part,upper,reach=0){
  const cloth=part.children.find(o=>o.isMesh)
  if(!cloth)return
  part.updateMatrix();cloth.updateMatrix()
  m.multiplyMatrices(part.matrix,cloth.matrix)
  const pos=cloth.geometry.attributes.position
  for(let j=0;j<pos.count;j+=2){
   const below=upper?0:max(0,pos.getY(j)-reach)
   if(below>112)continue
   p.fromBufferAttribute(pos,j).applyMatrix4(m)
   for(let i=0;i<planes;i++){
    const axis=normals[i],u=axis[0]*p.x+axis[1]*p.z-below*below*.029
    let id=i*step
    for(let k=0;k<step;k++,id++){
     const limit=u+slopes[k]*p.y
     if(limit>hull[id])hull[id]=limit
    }
   }
  }
 }
 return (guides,field)=>{
  hull.fill(-Infinity)
  for(const g of guides){
   collect(g.leg,true)
   // In a deep crouch the back quarter must clear the upper calf too.
   // Fade that support over distance, never switch at a particular pose.
   collect(g.shin,false,137+143*ease(-656,-505,g.foot.position.y))
  }
  for(let j=0;j<=M;j++){
   const h=j*drop/M-startY
   for(let i=0;i<planes;i++){
    let d=Infinity
    for(let k=0;k<step;k++)d=min(d,hull[i*step+k]+h*slopes[k])
    field[j*planes+i]=d
   }
  }
 }
}

// The school coat is sewn as a grid, from bottom to top. Crop only its
// two hidden lower panels beneath the belt, leaving an overlap. Fold the
// separate rear vents away; their dynamics and anchors continue to run.
// Lazy binding: the outer garment is created before the rest of the suit.
function wardrobe(chest){
 const inserts=[],vents=[]
 chest.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,{position,uv}=g.attributes
  if(o.parent===chest&&position.count===80&&abs(position.getY(0)-91)<.01){
   vents.push([o,o.visible])
  }
  if(!o.material?.uniforms?.legSwing||!g.index||position.getY(0)>-65)return
  let width=1
  while(width<position.count&&uv.getY(width)===0)width++
  let row=0
  while(row*width<position.count&&position.getY(row*width)<13)row++
  const first=6*(width-1)*row
  if(first>0&&first<g.index.count)inserts.push([g,first,{...g.drawRange}])
 })
 return enabled=>{
  for(const [vent,visible] of vents)vent.visible=visible&&!enabled
  for(const [g,from,rest] of inserts){
   if(enabled)g.setDrawRange(from,g.index.count-from)
   else g.setDrawRange(rest.start,rest.count)
  }
 }
}

export function pleats(pelvis){
 let dressing
 const solve=loadField(),field=new Float64Array((M+1)*planes)
 const pattern=new Quilt()
 // Fold the last 14 mm of the fabric underneath. The rim has real
 // thickness; no alpha or cutout is involved, even viewed from below.
 const turn=[[0,0,0],[1.31,1.16,.22],[1.8,2.94,.63],[.42,4.1,.84],[-13,4.45,1]]
 pattern.patch(N,M+turn.length-1,(u,v,i,j)=>[vec(),[columns[i%N].fold,0,0,0]],true)
 const beltStart=(M+turn.length)*(N+1)
 const belt=[[0,0,0],[1.48,1,.13],[2,3.6,.36],[.8,8,.64],[-5,51,.98]]
 pattern.patch(N,belt.length-1,()=>[vec(),[0,0,0,0]])
 const skirt=pattern.mesh(pelvis,material('#272944',weave,{defs:{TAGGED:1}}))
 skirt.name='Indigo • pressed overskirt'
 skirt.visible=false
 const geometry=skirt.geometry,{position,normal,uv,tag}=geometry.attributes
 for(const attr of [position,normal,tag])attr.setUsage(T.DynamicDrawUsage)
 for(let j=0;j<=M+turn.length-1;j++)
  for(let i=0;i<=N;i++)uv.setXY(j*(N+1)+i,i/N,min(j,M)/M)
 for(let i=beltStart;i<uv.count;i++)uv.setY(i,0)
 const axisX=new Float64Array(N),axisZ=new Float64Array(N)
 const r0=new Float64Array(N),r1=new Float64Array(N),r2=new Float64Array(N)
 const hem=new Float64Array(N)
 // Convolve the pressure footprint around the ring, not over time.
 // No history is retained when scrubbing, repeating a shutter or cutting.
 function blur(src,dst){
  for(let i=0;i<N;i++)dst[i]=(src[(i+N-2)%N]+4*src[(i+N-1)%N]+6*src[i]+
     4*src[(i+1)%N]+src[(i+2)%N])/16
 }
 function contour(j,tuck){
  const frac=j/M
  for(let i=0;i<N;i++){
   const {a,s,c,fold}=columns[i]
   const h=frac*(drop-hem[i])-startY
   const g=sat((h+startY)*M/drop,0,M-.00001)
   const v=Math.floor(g),k=g-v
   const rx=hip(h),rz=depth(h)
   // Ease out the knife pleats at the yoke. A small bias cut walks down
   // each face of the pleat; the hem never moves through a rotating wave.
   const flare=ease(16,345,h)
   const theta=a+flare*(.043*sin(2*a-.6)+.016*cos(3*a)-.013*fold)*ease(-1,-.75,c)
   const x=sin(theta)*rx,z=cos(theta)*rz
   const d=Math.sqrt(x*x+z*z)
   const ux=x/d,uz=z/d
   axisX[i]=ux;axisZ[i]=uz
   let safe=Infinity
   for(let n=0;n<planes;n++){
    const dir=normals[n],dot=dir[0]*ux+dir[1]*uz
    if(dot<.15)continue
    const idx=v*planes+n
    safe=min(safe,(mix(field[idx],field[idx+planes],k)+6.6)/dot)
   }
   // The jacket is tucked at the waistband, with an allowance where
   // its front already rides the leading leg. Keep its rear vent covered.
   const travel=mix(tuck[0],tuck[1],ease(-.36,.36,s))
   const bib=(9+travel*37)*ease(.08,.67,c)*ease(-42,123,h)*(1-ease(137,307,h))
   const tail=4*ease(.07,.73,-c)*ease(-38,91,h)*(1-ease(115,265,h))
   const room=d+bib+tail
   r0[i]=softMax(room,safe,19)
  }
  blur(r0,r1);blur(r1,r2)
  for(let i=0;i<N;i++){
   const {a,c,fold,spread}=columns[i]
   const w=j*drop/M
   const open=ease(29,212,w),edge=ease(315,461,w)
   const depth0=softMax(r0[i],r2[i],5)
   const load=ease(185,302,depth0)*ease(-.09,.93,c)
   const gather=(13.9+6.3*edge)*spread*open*(1-.39*load)
   const r=depth0+fold*gather+1.62*bell((w-29)/6.7)+1.41*bell((w-457)/6.6)
   const y=startY-w+hem[i]*frac+edge*(3.8*sin(3*a+.68)+1.72*cos(5*a-.18)+3.42*fold)
   if(j===0)for(let n=0;n<belt.length;n++){
    const [dy,dr,under]=belt[n],id=beltStart+i+n*(N+1)
    position.setXYZ(id,axisX[i]*(r-dr),y+dy,axisZ[i]*(r-dr))
    tag.setXYZW(id,fold,0,0,under)
    if(i===0){position.copyAt(id+N,position,id);tag.copyAt(id+N,tag,id)}
   }
   for(let n=0;n<(j===M?turn.length:1);n++){
    const [dy,dr,under]=turn[n],id=i+(j+n)*(N+1)
    position.setXYZ(id,axisX[i]*(r-dr),y-dy,axisZ[i]*(r-dr))
    tag.setXYZW(id,fold,open,load,under)
   }
  }
  for(let n=0;n<(j===M?turn.length:1);n++){
   const id=(j+n)*(N+1)
   position.copyAt(id+N,position,id)
   tag.copyAt(id+N,tag,id)
  }
 }
 const tuck=[0,0]
 return function update(t,guides){
  skirt.visible=(t>=9&&t<15)||(t>=21&&t<24)||(t>=37.75&&t<38.633)||(t>=102&&t<109.5)
  dressing??=wardrobe(guides[0].arm.parent)
  dressing(skirt.visible)
  if(!skirt.visible)return
  solve(guides,field)
  const [left,right]=guides
  tuck[0]=max(0,left.shin.position.z/398)
  tuck[1]=max(0,right.shin.position.z/398)
  // Shorten the vertical drop by the amount of length taken up by the
  // advancing thigh. The opposite quarter hangs at its own rest length.
  for(let i=0;i<N;i++){
   const {s,c}=columns[i]
   let lift=0
   for(const g of guides){
    const a=g.leg.position,b=g.shin.position
    const drive=max(0,s*(b.x-a.x)+c*(b.z-a.z))
    lift=softMax(lift,drive*drive/818,5)
   }
   hem[i]=lift
  }
  for(let j=0;j<=M;j++)contour(j,tuck)
  position.needsUpdate=true;tag.needsUpdate=true
  geometry.computeVertexNormals()
  // Weld only the shading frame at the UV seam.
  for(let j=0;j<M+turn.length+belt.length;j++){
   const a=j*(N+1)
   const x=normal.getX(a)+normal.getX(a+N)
   const y=normal.getY(a)+normal.getY(a+N)
   const z=normal.getZ(a)+normal.getZ(a+N)
   const r=1/Math.max(1e-8,Math.hypot(x,y,z))
   normal.setXYZ(a,x*r,y*r,z*r);normal.copyAt(a+N,normal,a)
  }
  normal.needsUpdate=true
  geometry.computeBoundingSphere()
 }
}
