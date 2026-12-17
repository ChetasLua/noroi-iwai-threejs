import {T,PI,tau,sin,cos,max,min,abs,sat,ease,mix,vec,group,Quilt,add,ell,wire,shell,profile} from './math.js'
import {cloth,meat,metal,material} from './surface.js'
import {fabric} from './dynamics.js'

// Shared pattern block, in chest-local mm. Both the coat facing and the collision
// envelope of the free tie are cut from this profile.
const block=[[-155,238,182],[-55,222,165],[-22,214,153],[76,176,139],[180,156,127],
 [264,167,131],[371,196,146],[455,221,148],[512,230,131],[545,211,114],
 [568,152,97],[594,86,79],[610,69,66]]
const width=profile(block),depth=profile(block.map(([y,,z])=>[y,z]))
const gap=profile([[-155,119],[-71,69],[87,43],[178,41],[311,64],[462,89],[535,87],[580,76],[610,58]])
const front=(x,y)=>depth(y)*Math.sqrt(max(.002,1-(x/width(y))**2))
const thread=cloth('#644f49'),piping=cloth('#142442')
const horn=metal('#4b3736'),steel=metal('#a7aec3')
const pearl=material('#e4e3dc',`
 float lip=smoothstep(.65,.74,length(p));
 float hole=1.-smoothstep(.105,.19,length(vec2(q.x-.26,q.y)));
 col=base*(.54+.46*direct)*(.87+.16*lip-.82*hole)+key*.24*shine;
 col*=1.-.34*smoothstep(.88,1.,length(p));
`)
const button=material('#48312e',`
 float r=length(p);
 float well=1.-smoothstep(.53,.69,r);
 float hole=1.-smoothstep(.082,.182,length(vec2(q.x-.22,abs(p.y)-.22)));
 float fiber=sin(14.*p.y-6.*p.x+2.5*noise(7.*p));
 col=base*(.39+.6*direct)*(.99+.12*fiber-.25*well-.74*hole);
 col+=key*(.31*powc(spec,61.)+.086*H((r-.73)/.112))*soft+shineEdge*.15;
 if(clock>=59.25&&clock<66.){
   col+=key*(.197*H((r-.86)/.043)*H((p.x-.37)/.31)
    +.23*H((p.y-.029-.337*p.x)/.069)*H(p.x/.34));
 }
`)

// Yarn narrows below a pixel in most shots. Attenuate the carrier, but
// keep the larger seam, pressure fold and glancing sheen at that scale.
const wool=`
 float pick=2.58*p.y-1.87*(p.x+.6*local.z);
 float warp=sin(pick)*(1.-smoothstep(.64,2.83,fwidth(pick)));
 col*=1.+.019*warp;
 col+=shineEdge*.33+rim*.022*soft;
`

// Burn pattern in millimetres of the garment's own cut. X, Y, slope,
// half-length, exposed lining half-width. One dominant snag, then a few
// smaller ones: heat and abrasion came from the wearer's right shoulder.
const bicepRips=[[3,72,-.56,36,4.9],[-11,92,-.31,17,1.74],[12,54,-.79,13,1.16]]
const elbowRips=[[24,227,.67,17,2.68]]
const lapelRips=[[-109,448,.74,17,2.81]]

// The tear is a sliver of lining beneath crumbled wool. Its two banks
// receive different light. Keep the line above its spatial AA threshold.
function openings(rips){
 return rips.map(([x,y,m,r,w])=>`{
   vec2 d=clothPt-vec2(${x.toFixed(2)},${y.toFixed(2)});
   float along=abs(d.x)/${r.toFixed(2)};
   float cut=d.y-d.x*(${m.toFixed(3)})-1.37*sin(.27*d.x+.3)-1.68*(grit-.5);
   float dist=abs(cut)-${w.toFixed(2)}*(1.-along*along)*(.48+speck+.25*grit);
   float fade=1.-smoothstep(.72,1.08,along);
   float lip=H((dist-1.5)/1.35)*fade;
   lint+=lip*(.29+.72*step(0.,cut))*(.42+.58*speck);
   core=max(core,(1.-smoothstep(-aa,aa,dist))*fade);
   hot=max(hot,(.45*lip+.52*H((dist-4.)/4.5))*fade*smoothstep(.52,.84,grit));
   stain+=fade*(.43*H(dist/7.)+.24*H((dist-1.)/14.));
  }`).join('\n')
}

// Wide, torn-edged shells of oxidised red-brown nap surround the dark
// centres. Two scales of pinned ash: bright flakes and a deposited film.
// No time input to the pattern, no screen-space flecks riding the lens.
function charred(coords,treatment){
 return `if(clock>=57. && clock<59.25){
   vec2 clothPt=${coords};
   float aa=clamp(.48*length(fwidth(clothPt)),.58,2.6);
   float dye=noise(clothPt*.028+vec2(11.4,16.2));
   float grit=noise(clothPt*.105);
   float speck=noise(clothPt*vec2(.39,.31));
   float streak=noise(vec2(.064*clothPt.x,.23*(clothPt.y-.59*clothPt.x)));
   float stain=0.,core=0.,hot=0.,lint=0.,smudge=0.;
   ${treatment}
   float load=C(stain+smudge);
   float plume=stain*(.39+.61*dye+.37*grit+.18*speck+.15*streak);
   float ash=C(.84*smudge+plume);
   float brown=smoothstep(.23,.69,plume);
   float coal=smoothstep(.74,.97,plume);
   float flakes=smoothstep(.71,.93,speck)*smoothstep(.45,.64,grit)*load;
   float dusting=smoothstep(.65,.91,streak)*load;
   col*=1.-vec3(.32,.42,.43)*ash-vec3(.16,.11,.088)*dusting;
   col=mix(col,vec3(.365,.203,.153)*direct,.66*brown);
   col=mix(col,vec3(.132,.087,.11)*(.41+.59*direct),coal*.86);
   col+=key*(.19*flakes+.064*dusting*coal);
   col=mix(col,vec3(.061,.037,.082)*(.69+.31*direct),.92*core);
   col+=key*.36*lint+vec3(.79,.237,.058)*hot;
 }`
}

const chestScorch=`
   float track=p.y-448.-.74*(p.x+109.);
   stain=.73*H(track/26.)*H((p.x+132.)/57.)
        +.69*bell(p,vec2(-171.,510.),vec2(63.,39.))
        +.18*bell(p,vec2(168.,466.),vec2(46.,84.));
   smudge=.21*H((track+34.)/25.)*H((p.x+96.)/60.)
       +.22*bell(p,vec2(-109.,236.),vec2(48.,85.));
   // Palm and five distal pads. Keep the occlusion seated on the lapel
   // as the ribs roll. The dark dart travels beneath a little raised lip.
   vec2 tension=p-vec2(-101.,238.);
   float aot=bell(p,vec2(-109.,246.),vec2(52.,52.));
   float small=bell(p,vec2(-82.,301.),vec2(15.,18.))
    +bell(p,vec2(-72.,279.),vec2(18.,14.))
    +bell(p,vec2(-67.,253.),vec2(18.,13.))
    +bell(p,vec2(-71.,222.),vec2(15.,11.))
    +bell(p,vec2(-143.,291.),vec2(15.,18.));
   float strain=tension.y+.69*tension.x-.0017*tension.x*tension.x;
   float w=H((tension.x+24.)/38.);
   float bunch=(.33*H((strain-56.)/4.)-.15*H((strain-62.)/6.))*w+
              (.27*H((strain+50.+.912*tension.x)/4.)-.1*H((strain+42.+.912*tension.x)/7.))*w;
   col*=1.-smoothstep(9.,49.,local.z)*(.717*C(aot*1.36+.96*small)+bunch*1.17);
`
const looseWarp=material('#e4bf94',`
 if(clock<57. || clock>=59.25)discard;
 float endDark=smoothstep(.57,.97,st.y);
 col=base*(.22+.78*direct)*(.33+.74*D.x)*(.63+.37*st.x)*(1.-.7*endDark);
 col+=vec3(.52,.157,.055)*D.y*H((st.y-.85)/.118);
`,{defs:{TAGGED:1}})

// Back-project every split yarn root onto the actual triangulated sleeve
// or facing, not the analytic ellipsoid. Mesh-local roots inherit the arm
// transform, including the changing length of each forearm/upper arm.
function unraveled(panel,rips,frontSign){
 const q=new Quilt(),ray=new T.Ray(),point=vec()
 const {attributes:{position},index}=panel.geometry
 const pts=Array.from({length:position.count},(_,i)=>vec().fromBufferAttribute(position,i))
 ray.direction.set(0,0,-frontSign)
 const at=(x,y)=>{
  ray.origin.set(x,y,200*frontSign)
  let z=-Infinity
  for(let k=0;k<index.count;k+=3){
   const a=pts[index.getX(k)],b=pts[index.getX(k+1)],c=pts[index.getX(k+2)]
   if(ray.intersectTriangle(a,b,c,false,point))z=max(z,frontSign*point.z)
  }
  if(!Number.isFinite(z))throw Error('Unattached yarn on Nanami: '+x+','+y)
  return frontSign*z
 }
 // Loose snarls curl back into the cloth; shorter threads stand up.
 for(const [x,y,m,r,w] of rips){
  const count=Math.ceil(r*.235)
  for(let j=0;j<count;j++){
   const k=j+x,h=sin(k*7.62)*.8,bank=j%3===0?-1:1
   const dx=r*h,xx=x+dx,yy=y+dx*m+1.37*sin(.27*dx+.3)+bank*w*(1.-h*h)
   const z=at(xx,yy),length=(.56+.44*cos(2.58*k))*(7+w*1.89)
   const lift=1.7+w*.68,shine=.57+.43*cos(6.86*k)
   q.patch(1,6,(u,v)=>{
    const curl=sin(PI*v),width=(u-.5)*(.91+w*.23)*(1.-.955*v)
    const a=xx+v*length*sin(3.65*k)+curl*2.9*bank+width
    const b=yy+bank*length*(v-.61*curl)+width*.78
    const c=z+frontSign*(.48+lift*(.78*v+.59*curl))
    return [vec(a,b,c),[shine,j%4===1?1:0,0,0]]
   })
  }
 }
 const threads=q.mesh(panel,looseWarp)
 threads.name='Singed wool • cut yarn'
 threads.visible=false
 return threads
}

// A fabric guide carries inertia, shear and stretch. The rendered silk is a
// watertight double skin with folded edges; only the midsurface is simulated.
function silk(chest){
 const cols=8,rows=21
 const tie=fabric(chest,{cols,rows,color:'#efbd42',stiff:.0067,drag:5.85,gravity:.71,
  rest:(u,h)=>{
   const f=2*u-1,w=18+26*Math.pow(h,.68)
   const y=559-514*h+35*abs(f)*h**7
   const x=f*w+5*sin(6*h)
   const z=depth(y)+12+6*(1-f*f)+3*sin(8*h+3*f)-7*Math.exp(-10*h-12*f*f)
   return vec(x,y,z)
  },
  obstacle:p=>{
   const raised=ease(gap(p.y)-18,gap(p.y),abs(p.x))
   p.z=max(p.z,front(p.x,p.y)+4+14*raised)
  }})
 const print=material('#dfb33d',`
   // D.xy are material coordinates, never the deformed vertex positions.
   float knot=1.-step(0.,D.w);
   vec2 silk=mix(D.xy,mat2(.92,-.392,.392,.92)*(D.xy-vec2(0.,564.)),knot);
   vec2 cell=(silk+vec2(2.,4.))/vec2(28.,25.);
   cell.x+=.5*mod(floor(cell.y),2.);
   vec2 id=floor(cell), f=fract(cell)-.5;
   float seed=hash(id);
   f+=.31*(vec2(hash(id+9.),hash(id+3.2))-.5);
   f.x+=(hash(id+17.)-.5)*.62*f.y; f.y*=.87;
   float spotRadius=length(f)+.13*(noise(8.*f+id)-.5)+.041*cos(15.*f.x+9.*f.y+17.*seed);
   float aa=clamp(length(fwidth(silk)/vec2(28.,25.))*.44,.017,.12);
   float mark=1.-smoothstep(.19+.127*seed-aa,.19+.127*seed+aa,spotRadius);
   float foldShade=.57+.43*smoothstep(0.,3.5,D.z);
   float twill=dot(silk,vec2(2.9,2.1));
   float strand=sin(twill)*(1.-smoothstep(.52,2.9,fwidth(twill)));
   float wrap=D.y-600.+.27*D.x;
   float ridge=H((wrap-2.)/2.)*knot;
   float dimple=H((D.x+1.9-.113*D.w)/5.3)*H((D.w-14.)/42.)*(1.-knot);
   float crease=H((D.x+13.-.066*D.w)/5.1)*H((D.w-26.)/64.)*(1.-knot);
   float gleam=.48*powc(spec,14.)+.33*H((e-.36)*13.)+.47*ridge+.46*crease;
   col=mix(base,vec3(.088,.069,.083),mark)*direct*foldShade*(1.+strand*.035);
   col+=key*(.173*gleam+.045*strand*shine)*(1.-.86*mark)+shineEdge*.34;
   col*=1.-.32*dimple-.15*knot*H(wrap/1.3)-.16*knot*smoothstep(606.,617.,D.y);
   col*=mix(.42+.58*smoothstep(4.,41.,D.w),.86+.14*smoothstep(550.,559.,D.y),knot);
   if(clock>=63.&&clock<66.){
     float hollowN=smoothstep(423.,594.,D.y+.36*D.x+19.*sin(2.8*clock));
     float skyN=H((D.y+.593*D.x-313.-54.*sin(clock*2.17))/73.);
     col*=1.-vec3(.26,.203,.14)*hollowN;
     col+=vec3(.067,.106,.15)*(.292+.708*soft)*skyN;
   }
  ${charred('D.xy',`
    float polished=H((D.y-408.-.63*D.x)/13.);
    smudge=.16+.45*polished+.23*knot+.19*H((D.x+23.)/13.);
    stain=.36*bell(D.xy,vec2(-19.,424.),vec2(20.,28.))+.18*polished;
    col=mix(col,vec3(dot(col,vec3(.26,.62,.12))),.11+.1*polished);
  `)}
 `,{defs:{TAGGED:1}})
 const knot=new Quilt()
 const knotRows=[[550,16,13,124],[552,20,18,123],[556,22,19,120],
  [574,24,21,111],[598,31,23,98],[609,31,21,95],[614,27,19,91],[616,23,13,88],[616,1,1,88]]
 // Narrow neck loop disappears under the two points, behind the knot.
 knot.patch(16,6,(u,h)=>{
  const a=(u-.5)*PI
  const x=(15+4*h)*sin(a),y=612-28*h-.31*abs(x)
  return [vec(x,y,49+(38+16*h)*cos(a)),[x,y,7,-1]]
 })
 knot.patch(40,knotRows.length-1,(u,h,i,j)=>{
  const [y,w,d,z]=knotRows[j],a=tau*(u-.5),x=w*sin(a)
  const tuck=3.1*sin(a)-1.9*cos(a)
  return [vec(x-2+4*h,y+tuck,z+d*cos(a)),[x,y+tuck,10,-1]]
 }).mesh(chest,print)

 const mid=tie.shape.geometry,skin=new Quilt(),map=[]
 function bind(i,j,side){
  const k=i+j*(cols+1),{local,h,u}=tie.nodes[k]
  map.push([k,side])
  const hem=min(u,1-u)*2*(18+26*h**.68)
  return [local,[local.x,local.y,min(hem,(1-h)*440),h*514]]
 }
 for(const sign of [-1,1]){
  skin.patch(cols,rows,(u,h,i,j)=>bind(i,j,sign),sign===-1)
  skin.patch(1,rows,(u,h)=>bind(sign<0?0:cols,Math.round(h*rows),2*u-1))
  skin.patch(cols,1,(u,h,i)=>bind(i,sign<0?0:rows,2*h-1))
 }
 tie.shape.material.dispose()
 tie.shape.material=print
 tie.shape.geometry=skin.build()
 const g=tie.shape.geometry,pos=g.attributes.position,normal=mid.attributes.normal
 pos.setUsage(T.DynamicDrawUsage)
 const advance=tie.step
 let last=null
 tie.step=(t,wind)=>{
  if(t===last)return
  last=t
  advance(t,wind*(1.-.437*ease(59.66,62.461,t)*ease(66.7,65.94,t)))
  for(let i=0;i<map.length;i++){
   const [k,s]=map[i],p=mid.attributes.position,d=s*1.86
   pos.setXYZ(i,p.getX(k)+normal.getX(k)*d,p.getY(k)+normal.getY(k)*d,p.getZ(k)+normal.getZ(k)*d)
  }
  pos.needsUpdate=true;g.computeVertexNormals()
 }
 return tie
}

function shirting(chest){
 const shirt=material('#386499',`
  float seam=H((q.x-14.)/1.2);
  float pleat=p.y-354.-.49*q.x-6.*sign(p.x);
  float crease=H(pleat/5.)*H((q.x-54.)/28.);
  float tuck=H((p.y-473.-.92*q.x)/7.)*H((q.x-61.)/24.);
  float under=H(p.x/44.)*smoothstep(0.,32.,local.z);
  float stand=smoothstep(469.,571.,p.y);
  col=base*direct*(1.-.23*seam-.24*crease-.37*under-.3*stand-.33*tuck);
  col+=key*.043*H((pleat-7.)/6.)*H((q.x-54.)/28.)+shineEdge*.31;
  ${charred('p',`
    float shadow=H((q.x-.13*(p.y-151.)-35.)/13.);
    float track=p.y-448.-.74*(p.x+109.);
    float smear=H((track+64.)/16.)*H((p.x+55.)/26.);
    stain=.30*smear+.19*bell(p,vec2(-42.,505.),vec2(48.,58.));
    smudge=.27*smear+.42*shadow;
    col*=1.-.17*shadow;
  `)}
 `)
 shell(chest,shirt,block.filter(([y])=>y>=-22).map(([y,x,z])=>[y,x-9,z-7]),64)
 // Stand with a low centre front and separate button-down points.
 const bandCloth=cloth('#213e67')
 const stand=bandCloth.clone()
 stand.uniforms=bandCloth.uniforms
 const detail=`
 if(clock>=59.25&&clock<66.){
    float seamN=local.y-637.+17.*smoothstep(1.,52.,local.z);
    float dashN=smoothstep(-.18,.45,cos(1.17*local.x-.19*local.y));
    float riseN=smoothstep(576.,637.,local.y)*H(local.x/69.);
    col*=1.-.32*riseN-.39*H(seamN/.747)-.18*dashN*H((seamN+2.7)/.63);
    col+=vec3(.077,.114,.124)*H((seamN+.99)/1.37)*soft+.056*key*H((seamN+22.)/16.);
 }
 `
 stand.fragmentShader=stand.fragmentShader.replace('#ifdef SLEEPER',detail+'\n  #ifdef SLEEPER')
 shell(chest,stand,[[558,98,96],[578,88,84],[615,69,67,0,-2],
  [640,61,56,0,-5],[643,58,54,0,-5],[641,50,47,0,-5],[605,46,43,0,-5]],56,
  (p,a,h)=>{p.y-=h*24*max(0,cos(a));return p})
 const poplin=material('#396595',`
  float edgeDist=min(D.x,D.y);
  float stitch=H((edgeDist-4.6)/.61)*smoothstep(.12,.54,sin(.97*p.y));
  float roll=H((D.z-7.)/9.);
  float placket=H((D.x-1.)/12.)*H((p.y-589.)/29.);
  float shadow=H((q.x-59.)/9.)*H((p.y-550.)/7.5);
  col=base*direct*(.62+.38*smoothstep(.51,3.7,edgeDist)-.27*stitch
    -.26*placket-.32*shadow-.43*H(D.z/7.));
  col+=key*(.087*roll+.032*H((edgeDist-3.)/1.4))*soft+shineEdge*.24;
  if(clock>=63.&&clock<66.){
     float throatN=H((p.x+49.-31.*smoothstep(63.65,64.53,clock))/95.)*smoothstep(547.,635.,p.y);
     col*=1.-vec3(.29,.23,.19)*throatN;
  }
  ${charred('p',`
    stain=.24*bell(p,vec2(-61.,558.),vec2(33.,56.));
    smudge=.22*H(edgeDist/4.)+.14*H((D.z-86.)/24.);
  `)}
 `,{defs:{TAGGED:1}})
 for(const s of [-1,1]){
  const collar=(u,h)=>{
   const a=.177+1.46*u
   const x=mix(59*sin(a),57,h)+18*u*sin(PI*h)
   const y=mix(639-14*cos(a),520,h)+14*u*sin(PI*h)
   const z=mix(-5+56*cos(a),136,h)+(24-9*u+12*sin(PI*u))*sin(PI*h)
   return vec(s*x,y,z)
  }
  const inside=[],outside=[]
  const point=new Quilt().patch(18,24,(u,h,i)=>{
   const p=collar(u,h)
   if(i===0)inside.push(p)
   if(i===18)outside.push(p)
   const w=53*(1-h)+18*sin(PI*h)
   return [p,[u*w,(1-u)*w,115*h,0]]
  })
  // Fold the inner edge back into the stand. Keep it in shadow under
  // the point; otherwise the space behind the knot is open in profile.
  point.patch(2,24,(u,h)=>{
   const p=collar(0,h)
   p.z-=u*(4+32*sin(PI*h))
   p.y-=u*9*sin(PI*h)
   return [p,[0,0,115*h,0]]
  })
  point.mesh(chest,poplin)
  wire(chest,piping,1.06,inside,false,24)
  wire(chest,piping,.83,outside,false,24)
  const {x,y,z}=collar(.41,.737)
  const stud=ell(chest,pearl,x,y,z+1,6.11,6.11,2.3,20)
  stud.rotation.set(-.29,.28*s,0)
 }
}

// The gorge is made by two opposed diagonals. Use the actual lengths
// across the roll and along its tip for the inset pick stitches.
function facings(chest){
 const lapel=material('#ddccb5',`
  float edgeDist=min(D.x,D.y);
  float phase=.93*(p.y-.46*q.x);
  float dashes=.51+.49*smoothstep(-.2,.22,sin(phase));
  float stitch=H((D.x-6.2)/.78)*mix(dashes,.73,smoothstep(.8,2.3,fwidth(phase)));
  float gorge=H(D.z/1.31);
  float tuck=H((D.z-1.9)/3.4)*smoothstep(0.,6.,edgeDist);
  float slit=p.y-463.-.36*(q.x-121.);
  float bout=H((q.x-121.)/14.)*step(0.,p.x);
  float bar=H(slit/1.41)*smoothstep(.28,.48,bout);
  float roll=H((D.y-12.)/11.)*smoothstep(14.,37.,D.x+D.y);
  col=base*direct*(.69+.31*smoothstep(.4,4.2,edgeDist)-.49*stitch-.48*gorge
   -.17*tuck-.76*bar-.21*H(D.y/7.));
  col+=key*(.041*roll+.11*bout*H((slit+2.2)/1.14)+.051*H((D.x-3.7)/1.5));
  ${wool}
  ${charred('p',`${chestScorch}
    float unroll=H((D.y-29.)/17.)*smoothstep(24.,39.,D.x+D.y);
    float recess=H((D.z-1.)/6.3)+.66*H((D.y-2.)/8.1);
    col*=1.-.19*unroll-.28*recess;
    col+=key*(.058*roll+.116*bout*H((slit+2.4)/.86)*streak);
    smudge+=.24*recess+.14*H((D.x-5.)/4.);
    ${openings(lapelRips)}
  `)}
 `,{defs:{TAGGED:1}})
 const cut=[[172,39,172],[237,58,236],[306,89,302],[381,121,377],
  [444,145,446],[478,153,486],[516,104,507],[537,141,525],
  [568,120,557],[593,89,585],[607,63,603]]
 const leaves=new Quilt()
 for(const s of [-1,1]){
  const roll=(u,j)=>{
   const [yi,xo,yo]=cut[j],xi=gap(yi)-4
   const x=mix(xi,xo,u),y=mix(yi,yo,u)
   const w=Math.hypot(xi-xo,yi-yo)
   const z=front(x,y)+5+(9*sin(PI*u)+8*(1-u))*ease(0,19,w)
   const gorge=y-507+.43*(x-104)
   return [vec(s*x,y,z),[(1-u)*w,u*w,j===6?0:gorge,0]]
  }
  leaves.patch(18,cut.length-1,(u,h,i,j)=>roll(u,j))
  // Return the free edge into the body so the notch has thickness
  // from the low beach camera as well as in the front portrait.
  leaves.patch(1,cut.length-1,(u,h,i,j)=>{
   const [p,d]=roll(1,j)
   p.z-=8*u
   return [p,d]
  })
  const edge=[]
  for(let j=0;j<cut.length;j++){
   const p=roll(1,j)[0],a=j&&roll(1,j-1)[0]
   if(a)for(let i=1;i<=5;i++)edge.push(a.clone().lerp(p,i/6))
   edge.push(p)
  }
  wire(chest,thread,1.06,edge,false,84)
 }
 return unraveled(leaves.mesh(chest,lapel),lapelRips,1)
}

function coat(chest,suit){
 shirting(chest)
 const fray=facings(chest)
 const weltMat=suit.clone()
 weltMat.uniforms=suit.uniforms
 // Use the existing clean fabric outside the concourse shot.
 const embellish=charred('p',`${chestScorch}
   float seam=H((st.y-.77)/.091);
   float endPull=H((st.x-.926)/.042)*H((st.y-.47)/.35);
   smudge+=.14+.39*H(st.y/.32)+.17*endPull;
   col*=1.-.21*seam*(.7+.3*cos(st.x*65.))-.23*endPull;
   col+=key*.068*H((st.y-.27)/.15);
 `)
 const tail='#ifdef SLEEPER'
 if(!suit.fragmentShader.includes(tail))throw Error('Missing cloth lighting block')
 weltMat.fragmentShader=suit.fragmentShader.replace(tail,embellish+'\n  '+tail)
 const canvas=material('#c9b79e',`
  float a=q.x,y=p.y;
  float front=smoothstep(24.,86.,local.z);
  float back=1.-smoothstep(-89.,-38.,local.z);
  float waist=H((y-192.)/115.);
  float dart=a-99.-.055*(y-190.)-.00028*(y-190.)*(y-190.);
  float pull=y-319.-.78*(a-90.)+.0027*(a-112.)*(a-112.)+sign(p.x)*8.;
  float armhole=H((a-162.)/41.);
  float seam=.44*H(dart/1.23)*waist+.19*H((dart-3.)/4.)*waist;
  float breakLine=y-114.+.37*(a-90.)-sign(p.x)*9.;
  float draw=smoothstep(83.,126.,a)*H((a-121.)/47.);
  float knife=H(pull/6.2)*armhole+H(breakLine/5.1)*draw;
  float crease=H((pull-19.+.35*(a-168.))/5.)*armhole;
  float peak=H((pull+9.)/9.)*armhole+H((breakLine-10.)/8.)*draw;
  float shoulder=H((y-559.+.39*(a-94.))/1.19)*smoothstep(63.,121.,a)*(1.-smoothstep(144.,192.,a));
  float falloff=H((D.x-42.)/32.)*smoothstep(239.,343.,y);
  float chest=H((p.x-152.)/25.)*H((y-391.-.21*(p.x-121.))/15.);
  col=base*direct*(1.-front*(seam+.24*knife+.13*crease+.46*shoulder
    +.23*falloff+.32*chest+.14*smoothstep(.5,.67,knife)));
  col+=key*.057*peak*front*soft;
  float blade=y-387.-.62*(a-109.);
  float yoke=.28*H(a/1.36)+.1*H((a-5.)/2.7)
    +.18*H(blade/6.9)*H((a-145.)/35.);
  col*=1.-yoke*back;
  col*=.77+.23*smoothstep(0.,8.,D.x);
  ${wool}
  ${charred('p',`${chestScorch}
    float apron=H((a-133.-.34*(p.y-397.))/12.)*H((p.y-405.)/103.);
    smudge+=front*(.21*armhole*H((p.y-448.)/86.)+.22*apron+.21*knife);
    col*=1.-.19*front*apron;
  `)}
 `,{defs:{TAGGED:1}})
 const coat=new Quilt()
 coat.patch(76,67,(u,h)=>{
  const y=mix(-151,609,h),cut=Math.asin(sat(gap(y)/width(y)))
  const a=mix(cut,tau-cut,u)
  const dart=sin(a*8+.008*y)*sin(PI*u)*sin(PI*h)
  const arc=width(y)*(tau-2*cut)*min(u,1-u)
  return [vec((width(y)+5*dart)*sin(a),y,(depth(y)+6*dart)*cos(a)),[arc,0,0,0]]
 }).mesh(chest,canvas)
 for(const s of [-1,1]){
  const seamPts=[]
  for(let j=0;j<=53;j++){
   const y=mix(-151,609,j/53),x=gap(y)
   seamPts.push([s*x,y,front(x,y)])
  }
  wire(chest,thread,1.72,seamPts)
  const welt=(y0,x0,len,height)=>{
   const edge=[],bottom=[]
   new Quilt().patch(16,4,(u,h,i,j)=>{
    const x=x0+len*u,y=y0+13*u-height*h+5*h*abs(2*u-1)**6
    const p=vec(s*x,y,front(x,y)+7+1.8*sin(PI*h))
    if(j===0)edge.push(p)
    if(j===4)bottom.push(p)
    return [p]
   }).mesh(chest,weltMat)
   wire(chest,thread,1.63,edge,false,24)
   wire(chest,thread,.97,bottom,false,24)
  }
  if(s>0)welt(403,119,68,17)
  welt(70,76,87,36)
 }
 for(const y of [155,38,-76]){
  const x=gap(y)+16,z=front(x,y)
  ell(chest,button,x,y,z+2,10,10,4,20)
  wire(chest,thread,1.45,[[-x-11,y,z-3],[-x,y,z+1],[-x+10,y,z+5]])
 }
 shell(chest,cloth('#3c2932'),[[-15,177,145],[18,175,144],[21,173,141]],56)
 add(chest,new T.BoxGeometry(51,31,7),steel,0,2,149)
 add(chest,new T.BoxGeometry(41,21,9),horn,0,2,149)
 return fray
}

// Match the two simulated back panels to the body canvas. The turned
// vent edge travels in material space with the cloth, not the pelvis.
export function costume({clothSim}){
 const vent=material('#c9b79e',`
  float fold=H(st.x/.023);
  float seam=H((st.x-.042)/.006);
  float hem=H((st.y-.976)/.005);
  col=base*direct*(1.-.24*fold-.18*seam-.28*hem);
  col+=key*.041*H((st.x-.078)/.032)*soft;
  ${wool}
 `)
 for(const panel of clothSim.pieces){
  if(panel.nodes[0].local.z>=0)continue // free silk stays on its own guide
  panel.shape.material.dispose()
  panel.shape.material=vent
  const step=panel.step
  let last=null
  panel.step=(t,wind)=>{
   if(t===last)return
   step(t,wind)
   last=t
  }
 }
}

// Compression fans meet the elbow, but the long seam remains straight
// all the way down to the pressed shirt cuff.
function sleeveCloth(upper,pressure){
 const woolen=material('#caba9f',`
  float theta=(st.x-.5)*6.283185;
  vec2 radial=vec2(sin(theta),cos(theta));
  float line=abs(sin(theta-.54*elbow.w));
  float seam=H(line/.019);
  float h=local.y;
  float bend=${upper?'300.-h':'h'};
  float press=dot(radial,elbow.xy);
  float sweep=dot(radial,vec2(-elbow.y,elbow.x));
  float gate=smoothstep(.04,.48,press)*(.57+.43*elbow.z);
  float diagonal=bend-47.+42.*sweep*elbow.w+13.*sin(theta*2.);
  float second=bend-69.-29.*sweep*elbow.w-14.*elbow.z;
  float tension=gate*(H(diagonal/5.1)+.73*H(second/4.7));
  float thread=gate*H((diagonal+8.)/7.2);
  float strain=H((bend-57.)/37.)*gate;
  float cuff=1.-smoothstep(.003,.044,1.-st.y);
  float crown=H((h-41.-29.*radial.x*elbow.w)/4.3)*H((radial.x*elbow.w+.51)/.38);
  col=base*direct*(1.-.28*seam-.15*strain-.25*tension-.12*smoothstep(.51,.68,tension)
   -.23*${upper?'crown':'cuff'});
  col+=key*(.048*thread+.032*H((line-.061)/.042))*soft;
  if(clock>=21.&&clock<24.){
    float grazeN=H((facing-.092)/.163);
    float sunsetN=smoothstep(-.22,.76,dot(n,normalize(vec3(-.61,.42,-.912))));
    col+=vec3(.29,.142,.061)*grazeN*(.32+.68*sunsetN);
    col+=vec3(.126,.059,.023)*sunsetN*thread;
  }
  if(clock>=63.&&clock<66.){
    float wornN=H((bend-56.-28.*sweep)/9.1);
    col+=base*direct*(.089*strain+.121*tension+.101*seam);
    col*=1.-.191*wornN*gate;
    col+=vec3(.068,.089,.135)*(1.-l)*(.41+wornN);
  }
  ${wool}
  ${charred('p',`
    float visor=smoothstep(6.,44.,-local.z);
    float cuffWear=H((bend-45.)/45.);
    smudge+=.34*cuffWear+.12*strain+.18*tension;
    ${upper?`
      if(elbow.w<0.){
        float abrasion=h-71.+.56*p.x;
        stain=.88*bell(p,vec2(-22.,-9.),vec2(55.,42.))
             +.26*H((h+28.)/26.)
             +.61*H(abrasion/48.)*H((p.x+14.)/57.)
             +.39*bell(p,vec2(-9.,247.),vec2(44.,29.));
        smudge+=.26*H((h-41.)/103.)+.13*H((abrasion-65.)/20.);
        if(visor>.51){${openings(bicepRips)}}
      }else{
        stain=.27*bell(p,vec2(47.,53.),vec2(31.,48.))
             +.33*bell(p,vec2(24.,231.),vec2(36.,22.));
        smudge+=.19*H((p.x-39.)/23.)*H((h-85.)/97.);
        if(visor>.51){${openings(elbowRips)}}
      }
    `:`
      float drag=h-87.-.82*p.x;
      stain=elbow.w<0.?.45*H((h-7.)/32.)+.42*H(drag/14.)*H(p.x/38.)
                      :.19*H((h+12.)/41.);
    `}
    col*=1.-.09*H((p.x-26.)/12.)-.063*H((h-148.+.83*p.x)/13.);
  `)}
 `,{pose:{elbow:{value:pressure}}})
 woolen.fragmentShader='uniform vec4 elbow;\n'+woolen.fragmentShader
 return woolen
}
const cuffBlue=material('#396496',`
 float top=25.-p.y;
 float seam=H((top-4.)/.45);
 float channel=H((top-6.1)/.54);
 float thread=smoothstep(-.15,.31,sin(st.x*395.));
 float roll=H((top-1.6)/1.35)+.47*H((top-7.)/1.4);
 float overlap=H((p.y-1.)/5.);
 float shear=2.1*local.y+1.46*(local.x-local.z);
 float yarn=sin(shear)*(1.-smoothstep(.51,2.57,fwidth(shear)));
 col=base*direct*(1.-.41*overlap-.36*seam-.21*channel-.41*H(top/1.11)+.031*yarn);
 col+=key*(.11*roll+.124*seam*thread+.049*shine)*soft+shineEdge*.24;
 if(clock>=63.&&clock<66.)col+=vec3(.015,.126,.143)*max(0.,-n.y)*(.76+.21*cos(4.52*clock+.04*local.z));
`)
function sleeve(chest,s,tint){
 const arm=group(chest),fore=group(chest)
 const top=new T.Vector4(),bottom=new T.Vector4(),q=new T.Quaternion(),dir=vec()
 const upperWool=sleeveCloth(true,top),lowerWool=sleeveCloth(false,bottom)
 const fold=(p,a,h)=>{
  const k=sin(PI*h)**2
  p.y+=k*(12*sin(2*a+h*6)+5*sin(3*a-h*7))
  p.z+=k*5*cos(4*a-p.y*.03)
  return p
 }
 const upperPanel=shell(arm,upperWool,[[-64,1,1],[-58,45,40],[-43,68,67],[-18,75,78],[9,79,80],
  [96,74,75],[164,66,67],[213,70,66],[235,61,62],[254,68,71],[272,58,58],[299,60,58],[316,45,45]],40,fold)
 const fray=unraveled(upperPanel,s<0?bicepRips:elbowRips,-1)
 const cuff=s>0?208:261
 shell(fore,lowerWool,[[-53,1,1],[-40,41,42],[-23,54,55],[6,62,64],[31,59,58],[48,65,66],
  [72,62,61],[131,54,57],[cuff-26,52,50],[cuff-3,51,49],[cuff,49,47],[cuff,40,40]],40,fold)
 const folded=s<0
 shell(fore,cuffBlue,[[-15,40,40],[18,40,38],[23,41,39],[25,39,37],[25,31,29]],48,(p,a,h)=>{
   if(folded){p.z*=1.-.177*h;p.x*=1.-.046*h;p.y+=h*(4.1*cos(a+.73)+2.7*sin(2*a))}
   return p
 }).position.y=cuff
 for(let j=0;j<3;j++)ell(fore,button,24*s,cuff-12-j*14,45+j*1.31,6.3,6.3,3.1,16).rotation.y=.49*s
 ell(fore,pearl,1,cuff+13,39,4.5,4.5,1.8,16)
 const wrist=group(fore);wrist.rotation.y=s*1.36
 const tissue=material(tint,`
  vec3 shade=vec3(.706,.518,.591)*fill;
  float cel=.49*smoothstep(-.02,.13,e)+.31*smoothstep(-.42,.43,e)+.2*soft;
  float endH=H((p.y-265.)/16.9);
  float baseH=H((p.y-234.)/6.4);
  float tendonH=cos(13.*st.x+sin(p.y*.08)+3.*sin(23.*st.x));
  col=base*mix(shade,key,cel)*(.75+.25*smoothstep(.06,.31,facing));
  col*=1.-vec3(.36,.54,.49)*endH-.263*baseH-.023*tendonH;
  if(clock>=59.25&&clock<66.)col*=1.-.29*H((abs(p.y-265.)-14.)/4.1);
  col+=.23*shineEdge+.02*key*shine;
 `)
 shell(wrist,tissue,[[cuff,37,34],[cuff+25,35,30],[263,32,25],[275,29.2,21.9],[287,26.3,19.9],[294,23,16]].filter(([y],j)=>j<2||y>cuff+25),36)
 // Express the opposite bone in each sleeve's frame. Compression fans
 // open on the inside only, tracking the watch hand without a second sim.
 return {arm,fore,fray,press(){
  q.copy(arm.quaternion).invert().multiply(fore.quaternion)
  dir.set(0,1,0).applyQuaternion(q)
  top.set(dir.x,dir.z,sat(1-dir.y),s)
  dir.set(0,-1,0).applyQuaternion(q.invert())
  bottom.set(dir.x,dir.z,top.z,s)
 }}
}

function timepiece(fore){
 const band=group(fore,0,265,0)
 band.rotation.y=1.36
 band.scale.y=300/284 // undo the forearm IK cylinder's length factor
 const leather=material('#543030',`
  float edgeDist=14.-abs(p.y);
  vec2 hide=vec2(st.x*202.,p.y);
  float grain=noise(hide*2.)+.37*noise(hide*4.5)-.69;
  float pitch=st.x*301.593+.16*p.y;
  float dash=smoothstep(-.13,.22,cos(pitch));
  float stitch=H((edgeDist-3.02)/.42)*dash;
  float groove=H((edgeDist-3.)/.83)+.86*H((edgeDist-1.36)/.37);
  float cut=1.-smoothstep(.5,1.4,edgeDist);
  float crease=H((edgeDist-4.8)/.69);
  col=base*direct*(1.-.37*groove-.41*cut-.18*crease+.18*grain);
  col+=vec3(.513,.395,.231)*stitch*direct+.13*key*shine+shineEdge*.34;
  col+=key*.043*H((edgeDist-2.02)/.37)*soft;
 `)
 shell(band,leather,[[-14,31,24],[-14,33,26],[-13,35,28],[-10,35,28],
  [-7,35.6,29.1],[0,36,29.5],[7,35.6,29.1],[10,35,28],[13,35,28],[14,33,26],[14,29,23]],64)
 const dial=group(band,0,0,37);dial.rotation.z=PI/2
 dial.userData.overtime=0
 // The brushed middle case curves into four lugs that actually descend
 // to strap depth. The channel below the polished bezel and the flutes
 // of the crown read in silhouette in the oblique insert.
 const casework=new Quilt()
 const bezel=[[.01,-10],[23,-10],[24.8,-9.43],[25.57,-8.35],[25.57,-2.8],
  [25.28,-2.35],[25.24,-1.87],[25.96,-1.43],[26,-.42],[25.68,.56],
  [24.45,1.54],[23.38,1.54],[22.73,1.21],[22.34,.56],[22.26,.11]]
 casework.patch(96,bezel.length-1,(u,h,i,j)=>{
  const [r,z]=bezel[j]
  return [vec(r*sin(tau*u),r*cos(tau*u),z),[1,0,0,0]]
 })
 const sections=[[15.6,15,-5.5,2.64,3.9],[15.8,19,-6.4,2.73,3.74],
  [16,23,-9.17,2.35,3.57],[16,26,-13.1,1.94,3.61],[16,27.4,-16,1.72,2.29],[16,27.71,-16,.01,.01]]
 const chamfer=[[-1,-.68],[-1,.68],[-.69,1],[.69,1],[1,.68],[1,-.68],[.69,-1],[-.69,-1],[-1,-.68]]
 for(const a of [-1,1])for(const b of [-1,1]){
  casework.patch(8,sections.length-1,(u,h,i,j)=>{
   const [x,y,z,w,d]=sections[j],[ex,ez]=chamfer[i]
   return [vec(a*(x+ex*w),b*y,z+ez*d),[0,0,0,0]]
  })
 }
 const crown=[[24,2.26],[26,2.26],[26.23,3.21],[28.41,3.21],[28.76,2.83],[29,1.5],[29,.01]]
 casework.patch(72,crown.length-1,(u,h,i,j)=>{
  const [x,r]=crown[j],a=tau*u,rim=r+((j===2||j===3) ? .22*cos(18*a) : 0)
  return [vec(x,rim*cos(a),-5+rim*sin(a)),[0,0,0,0]]
 })
 const caseMesh=casework.mesh(dial,material('#a9afbe',`
  vec3 r=reflect(-v,n);
  float streak=cos(8.14*r.y+2.8*r.x+2.*r.z);
  float stripe=smoothstep(.28,.34,streak);
  float brushed=smoothstep(-9.,-7.95,local.z)*(1.-smoothstep(-3.,-2.5,local.z))*D.x;
  float cut=H((local.z+2.17)/.33)*D.x;
  float gasket=(1.-smoothstep(22.31,22.95,length(p)))*D.x;
  float grain=noise(vec2(p.x*.43,local.z*6.1))-.5;
  float lightBand=mix(stripe,.42+.32*streak+.22*grain,brushed);
  col=base*(.24*fill+(.32*soft+.58*lightBand+.19*r.y)*key);
  col+=key*(powc(spec,84.)+.35*powc(streak,19.))+shineEdge*.36;
  col+=vec3(.23,.128,.052)*H((r.y+.253+.24*r.x)/.142)*(1.-brushed);
  col*=1.-.62*cut-.74*gasket;
 `,{defs:{TAGGED:1}}))
 // Weld the two normals at twelve o'clock across the UV seam; a
 // highlight can now cross the barrel without splitting on that line.
 const N=caseMesh.geometry.attributes.normal
 const n=vec(),other=vec()
 for(let i=0;i<bezel.length;i++){
  const k=i*97
  n.fromBufferAttribute(N,k).add(other.fromBufferAttribute(N,k+96)).normalize()
  N.setXYZ(k,n.x,n.y,n.z)
  N.setXYZ(k+96,n.x,n.y,n.z)
 }
 const enamel=material('#e3dfd7',`
  float r=length(p),angle=atan(p.x,p.y+.00001)/6.283185;
  float hour=abs(fract(angle*12.+.5)-.5)*10.8;
  float minute=abs(fract(angle*60.+.5)-.5)*2.16;
  float aa=clamp(.45*fwidth(r),.09,.65);
  float cardinal=1.-smoothstep(2.4,3.,min(q.x,abs(p.y)));
  float twelve=cardinal*smoothstep(15.,17.,p.y);
  float len=18.52-1.17*cardinal;
  float weight=.48+.21*cardinal-.16*twelve;
  hour=mix(hour,abs(q.x-1.02),twelve);
  float h=smoothstep(len-aa,len+aa,r)*(1.-smoothstep(weight-aa,weight+aa,hour));
  float m=smoothstep(20.4-aa,20.4+aa,r)*(1.-smoothstep(.16-aa,.16+aa,minute));
  float track=H((r-16.43)/max(.096,aa));
  float hub=H(r/2.63);
  float sweep=cos(12.56637*angle+.31);
  vec3 face=base*(.43+.57*direct)*(.76+.24*smoothstep(0.,3.1,22.-r));
  face*=1.+.051*sweep-.32*hub-.17*track;
  col=mix(face,vec3(.053,.059,.118),max(h,m*(1.-twelve)));
  col+=vec3(.6,.52,.33)*h*H((r-18.54)/.78)*H(hour/.219);
  vec3 refl=reflect(-v,n);
  float glass=refl.y+refl.x*.59+.018*p.y-.012*p.x;
  float tower=refl.y-.23*refl.x+.027*p.y-.013*p.x+.00036*dot(p,p);
  float bay=sin(1.1*p.x-.398*p.y);
  col+=vec3(.082,.157,.266)*smoothstep(.42,.49,tower)*(.64+.061*bay);
  col+=key*.052*smoothstep(.26,.32,glass)+rim*.068*H((glass-.29)/.032);
  col+=vec3(.072,.087,.121)*H((tower-.432)/.016);
  col*=1.-.067*H((r-21.7)/.6);
 `)
 add(dial,new T.CircleGeometry(22.6,64),enamel,0,0,.19)
 const hands=[]
 for(const [i,length] of [12.6,18.1,20.4].entries()){
  const hand=group(dial,0,0,.52+i*.31)
  const w=[1.47,.91,.41][i]
  const end=i===2?-6:-2.15
  const outline=[[end,w*.79],[0,w],[length-2,w*.74],[length,.06]]
  new Quilt().patch(1,3,(u,h,k,j)=>[vec((2*u-1)*outline[j][1],outline[j][0],0)])
   .mesh(hand,material(i===2?'#d72832':'#141526',`
    col=base*(.71+.29*direct);
    col+=key*(.256*smoothstep(.44,.51,st.x)+.182*H((st.x-.53)/.079))*soft;
   `))
  hands.push(hand)
 }
 ell(dial,horn,0,0,1.35,1.63,1.63,.47,18)
 ell(dial,steel,0,0,1.82,.7,.7,.17,14)
 function tick(t){
  const seconds=21600+t-dial.userData.overtime
  hands[0].rotation.z=-tau*seconds/43200
  hands[1].rotation.z=-tau*seconds/3600
  // Spring-driven seconds: the escapement releases just ahead of the
  // audible click and damps the slight bounce off the banking pin.
  const n=Math.floor(seconds+.026),x=seconds+.026-n
  hands[2].rotation.z=-tau*(n-1+ease(0,.046,x)+.085*ease(.027,.051,x)*Math.exp(-26*max(0,x-.051))*sin((x-.034)*92))/60
 }
 tick(0)
 return {dial,tick}
}

export function tailor(chest,suit,tint){
 const lapelFray=coat(chest,suit)
 const sleeves=[-1,1].map(s=>sleeve(chest,s,tint))
 const {dial,tick}=timepiece(sleeves[1].fore)
 const tie=silk(chest),advance=tie.step
 tie.step=(t,wind)=>{
  advance(t,wind)
  lapelFray.visible=t>=57&&t<59.25
  for(const part of sleeves){
   part.press()
   part.fray.visible=lapelFray.visible
  }
  tick(t)
 }
 return {sleeves,tie,watch:dial}
}
