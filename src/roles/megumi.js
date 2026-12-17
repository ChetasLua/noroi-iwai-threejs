// Megumi · face proportions in local mm and role-specific style.
import {T,PI,sin,cos,abs,ease,mix,profile,vec} from '../math.js'
import {installNape,napeSkin,napeFibre} from './megumiNape.js'

export const palette={skin:'#ffe1d0',hair:'#1c2740',tint:'#0b0c1f',shine:'#657896',eye:'#183141',iris:'#589184',brow:'#13152e',jaw:.96,tip:1.04,lid:.91,raven:1}
export const anatomy=[-.8,3.5,2.7,3.2,1.11,2.23]

// Lower the brush across the pupil, not at the corners. Leave the lower
// edge nearly still through a blink, including the outer upward flick.
const pressure=profile([[0,0],[.11,.92],[.28,2.38],[.5,3.19],[.7,2.61],[.88,1.01],[1,0]])
export function lid(e){
 const {u}=e
 if(u===0||u===1)return e
 const top=e.top-pressure(u),low=e.low-.31*sin(PI*u)
 return {...e,top,low,fold:low+.106*(top-low)}
}

export const eyeGLSL=`
 // Slate in the upper iris, a narrow pool of reflected sky below. Keep
 // the shared pupil, glints and their view dependence through the blink.
 float disc=edgeAA(rad-1.);
 float callM=smoothstep(31.54,32.124,clock)*(1.-smoothstep(32.716,33.,clock));
 float value=dot(col,vec3(.22,.69,.09));
 vec3 slate=mix(col,value*vec3(.77,.92,1.15),.66);
 float shelf=smoothstep(.32,.82,D.y);
 slate*=.83-.27*shelf;
 float crescent=H((rad-.73)/.127)*smoothstep(.31,.71,-Z.y)*focus;
 slate+=mix(fill,key,.53)*vec3(.093,.15,.19)*crescent;
 col=mix(col,slate,disc*(1.-spot));
 col*=1.-(.128+.061*disc)*shelf*(1.-spot);
 // The main softbox often hides behind the low lid. A small lower
 // reflection stays visible, following the same view and light.
 vec2 notch=h-vec2(lightPos.x,.24*lightPos.y-.19);
 float spark=edgeAA(length(vec2(notch.x-.37*notch.y,1.29*notch.y))-.117);
 col=mix(col,vec3(.86,.94,1.),(.65+.3*C(joy))*spark*disc*(1.-smoothstep(.46,.8,shut)));
 if(clock>=106.5&&clock<109.5){
   col+=disc*vec3(.151,.189,.191)*crescent+.24*disc*spark;
 }
 vec2 waveM=h+vec2(.122*D.z,.386+.137*h.x*h.x);
 float stripe=H(waveM.y/.089)*H(waveM.x/.547);
 col+=vec3(.053,.392,.578)*callM*(stripe+.594*crescent)*strengthF;
 col+=callM*vec3(.112,.387,.439)*H((lowerGapF-.639)/.223)*H((D.x-.37)/.137);
`

// Forelocks: x at the temple plane, x and y at the free end, half-width.
// The two clear wedges either side of the long centre slip frame the gaze.
const forelocks=[
 [-53,-68,-13,16],[-33,-54,10,14],[-14,-30,17,10],
 [7,-8,-3,13],[16,23,21,11],[32,47,10,14],[51,64,-7,17]
]
const fringeLayer=.25,rayLayer=1

export function groom({lock}){
 const X=[1,0,0],Y=[0,1,0]
 // Radial guides start under the crown. Keep the broad edge in the
 // silhouette plane while the final third of each ray bends away.
 function ray(path,w,tail=.32,depth=.69,axis){
  const [[x,y],[a,b]]=path
  lock(path,w,{axis:axis??[y-b,a-x,0],depth,tail,layer:rayLayer})
 }
 for(const s of [-1,1]){
  const mirror=points=>points.map(([x,y,z])=>[s*x,y,z])
  // Tuck the base behind the ear. The nape tapers just inside the collar.
  for(let i=0;i<9;i++){
   const k=(i+.5)/9,a=s*(1.37+(PI-1.37)*k),x=sin(a),z=cos(a)
   const ring=(r,h)=>[x*r,h,z*(r+23)-10]
   lock([ring(32,100),ring(72,70),ring(82,21),ring(83,-8-13*k),
     ring(73+5*sin(i*4+s),-14-51*k+6*cos(4*i+s))],17,{axis:[z,0,-x],tail:.58,depth:.63})
  }
  // The back fans in two staggered arcs, swept out, then up. Keep these
  // lower than the crest so there is sky between the three highest tips.
  for(let i=0;i<6;i++){
   const a=s*(1.87+.233*i),x=sin(a),z=cos(a),bend=sin(2.3*i+s)
   const at=(r,h,twist=0)=>[sin(a+twist)*r,h,cos(a+twist)*(r+19)-10]
   // Pull the lower row diagonally across the nape rather than pointing
   // into the rear camera. Offset the upper tier in the other direction.
   ray([at(56,46,.21),at(83,34,.11),at(99,20+11*bend),at(119+9*bend,19+23*bend,-.18)],
    20,.41,.78,Y)
   ray([at(37,86,-.16),at(69,77,-.09),at(91,76+9*bend),at(112-11*bend,97+17*bend,.085)],
    23,.32,.81,[z,.87,-x])
  }
  // In front of the pinna, a blade and a finer fork, not a solid sideburn.
  lock(mirror([[18,110,10],[59,83,34],[80,39,21],[80,2,17]]),21,{axis:[.52,0,-s],depth:.58})
  lock(mirror([[43,88,31],[65,57,43],[73,23,37],[72,-24+4*s,33]]),13,{axis:[.61,0,-s],tail:.37})
  lock(mirror([[57,71,35],[74,44,41],[71,19,42],[64,-9,41]]),6,{axis:X,tail:.31})
  ray(mirror([[40,77,19],[66,69,8],[86,57,-18],[109,64,-69]]),17,.34,.63,Y)
  ray(mirror([[55,60,16],[74,37,17],[91,22,-8],[112,21,-48]]),14,.37,.58,Y)
 }
 // Unequal scoops with a long, nearly vertical reed just left of the part.
 ray([[1,80,-3],[-27,108,6],[-61,118,21],[-89,135,-13]],21,.31)
 ray([[-32,84,-24],[-21,113,-13],[-9,142,-6],[-17,175,-18]],18.3,.37)
 ray([[1,84,-4],[26,110,4],[51,134,6],[59,171,-21]],23,.41)
 ray([[-10,97,-12],[-29,119,-6],[-42,140,-5],[-43,158,-10]],4,.22,.53)
 ray([[25,96,-24],[46,117,-22],[54,144,-17],[53,162,-16]],7,.24,.57)
 ray([[20,99,-38],[54,108,-40],[85,119,-46],[104,145,-59]],16)
 ray([[-27,91,-28],[-48,109,-47],[-62,121,-70],[-75,135,-97]],23,.34,.78)
 ray([[6,95,-35],[-1,114,-62],[6,128,-86],[14,147,-110]],24,.36,.85,X)
 ray([[19,87,-23],[42,106,-43],[58,112,-74],[64,124,-107]],26,.36,.77,X)

 // Rake one side up and the other outwards. The small splinters share
 // the direction but not the length (or the spring) of a heavier point.
 ray([[-24,78,16],[-57,88,28],[-97,96,24],[-134,123,9]],25,.37)
 ray([[-37,59,17],[-67,63,29],[-110,58,24],[-150,73,4]],24,.33)
 ray([[-43,41,1],[-77,35,7],[-107,24,5],[-138,30,-6]],18)
 ray([[-58,26,-3],[-84,18,4],[-97,5,2],[-121,-2,-8]],13,.28)
 ray([[-73,73,22],[-95,80,27],[-112,86,25],[-126,98,18]],4,.22,.5)
 ray([[25,81,13],[64,93,27],[99,103,18],[130,131,3]],23,.31)
 ray([[27,69,14],[67,71,27],[108,77,24],[146,96,4]],24,.33)
 ray([[44,54,8],[81,53,14],[116,46,15],[141,56,1]],19)
 ray([[54,27,-5],[80,25,6],[113,12,4],[135,14,-6]],16,.28)
 ray([[68,34,11],[94,34,15],[111,32,16],[128,38,11]],5,.26,.5)

 ray([[-52,87,33],[-74,104,18],[-98,109,3],[-114,116,-16]],6.4,.26,.57)
 ray([[-21,101,11],[-15,129,8],[5,142,4],[12,157,-4]],9.5,.44,.52)
 ray([[38,88,35],[54,110,21],[75,123,4],[78,137,-12]],8.2,.36,.47)
 ray([[11,97,21],[19,123,14],[30,137,8],[37,159,2]],5,.36,.53)
 ray([[60,56,43],[86,60,16],[112,53,-21],[123,56,-33]],4.6,.31,.42)
 const front=(x,y,lift=0)=>[x,y,82-.0063*x*x+lift]
 for(const [x,tip,h,w] of forelocks){
  lock([[.38*x,109,13],[.72*x,96-.004*x*x,56-.002*x*x],
    front(x,63,-4),front(mix(x,tip,.62),35,1),front(tip,h,-2)],
   w,{axis:X,tail:.32,depth:.46,layer:fringeLayer})
 }
 // A short upper plane unifies the roots. The wisps end at the brow
 // ridge, leaving the dark strokes of the lids separate in a long shot.
 for(const [x,tip,h,w] of [[-52,-73,26,20],[-29,-49,38,18],[-7,-21,46,17],
     [16,5,39,17],[36,53,33,20],[55,77,24,19],[-17,-43,14,4],[27,38,19,5]]){
  lock([[x*.27,110,7],[x*.73,98-.004*x*x,60-.002*x*x],front(x,68,3),
    front(tip,h,5)],w,{axis:X,tail:.33,depth:.46})
 }
}

export const skinGLSL=`
 // Taper the cast shadow from the last full joint to the moving nib.
 // The local depth keeps each projection short on the bridge of the nose.
 float penumbra=.83+.42*min(mm,4.);
 if(clock>=106.5&&clock<109.5){
    float bounceM=H((abs(p.x)-36.)/41.)*H((p.y+32.)/27.);
    col+=vec3(.081,.069,.053)*bounceM*face*(.677+.323*max(.0,-n.y))*(1.-socket);
 }
 if(face>0. && p.y> -21. && p.y<56.){
   float fringe=0.;
   for(int i=0;i<${forelocks.length};i++){
     vec4 a=fringeNodes[2*i],b=fringeNodes[2*i+1];
     vec2 start=a.xy-headLight.xy*clamp(a.z-local.z,0.,20.)*.83;
     vec2 tip=b.xy-headLight.xy*clamp(b.z-local.z,0.,20.)*.83;
     float f=clamp((start.y-p.y)/max(1.,start.y-tip.y),-.5,1.);
     float dist=abs(p.x-mix(start.x,tip.x,f))-a.w*(1.-f);
     fringe=max(fringe,1.-smoothstep(-penumbra,penumbra,max(dist,tip.y-p.y)));
   }
   float coverage=face*(1.-smoothstep(32.,55.,p.y));
   col+=coverage*(1.-fringe)*.4*hood*(1.-socket)*(base*softskin-mix(wash,deep,.35));
   col*=1.-coverage*fringe*vec3(.176,.228,.195);
 }
 ${napeSkin}
`

function fitGroom(hair,skin){
 const {position,tag,bone}=hair.geometry.attributes
 const edges=new Map(),tips=new Set()
 for(let i=0;i<tag.count;i++){
  const id=bone.getX(i)
  // The cranium exceeds the common cap's horizontal section by up to
  // 2.1% near y=57. Ease out the fixed cap only, clear of the ears.
  if(id===0){
   const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
   const side=ease(30,50,abs(x))*ease(-7,12,z)
   const k=1+.034*side*ease(16,34,y)*ease(101,76,y)
   position.setXYZ(i,k*x,y,k*(z+10)-10)
   continue
  }
  // Gather the two fringe edges at each whole joint in the solver's
  // bind frame. No hardcoded bone numbers or assumptions about mesh LOD.
  const x=tag.getX(i)
  if(tag.getW(i)!==fringeLayer||abs(x)!==1||!Number.isInteger(id))continue
  if(!edges.has(id))edges.set(id,[])
  edges.get(id)[x<0?0:1]=vec().fromBufferAttribute(position,i)
  if(tag.getY(i)===1)tips.add(id)
 }
 hair.geometry.computeVertexNormals()
 if(tips.size!==forelocks.length)throw Error('Megumi: missing fringe joints')
 const binds=[],nodes=[]
 for(const tip of tips)for(const id of [tip-1,tip]){
  const [left,right]=edges.get(id)
  binds.push({offset:id*8,center:left.clone().lerp(right,.5)})
  nodes.push(new T.Vector4(0,0,0,left.distanceTo(right)*.41))
 }
 skin.uniforms.fringeNodes={value:nodes}
 skin.fragmentShader='uniform vec4 fringeNodes['+nodes.length+'];\n'+skin.fragmentShader
 const buffer=hair.material.uniforms.palette.value.image.data,q=new T.Quaternion(),p=vec()
 // Called after the shared simulation. No extra time step, texture, or
 // render pass; the same timestamp shades the same joints on a redraw.
 skin.onBeforeRender=()=>{
  for(let i=0;i<binds.length;i++){
   const {offset,center}=binds[i]
   p.copy(center).applyQuaternion(q.fromArray(buffer,offset))
   nodes[i].set(p.x+buffer[offset+4],p.y+buffer[offset+5],p.z+buffer[offset+6],nodes[i].w)
  }
 }
}

export function portrait({root,hair,skin,skull}){
 fitGroom(hair,skin)
 // Only the ray layer of this instance gets a thin, off-axis sky plane.
 // Retain the shared fibre ink, lighting, silhouette and joint palette.
 const mat=hair.material
 // The common undercut is chestnut; match the part to his ink instead.
 mat.uniforms.shaved.value.copy(mat.uniforms.accent.value).lerp(mat.uniforms.base.value,.61)
 mat.fragmentShader=`
 #define main shadeFibre
 ${mat.fragmentShader}
 #undef main
 void main(){
   shadeFibre();
   float across=D.x*(D.z>.48?1.:-1.);
   float flick=band(across-.39+.16*D.y,.078+.14*D.z);
   float feather=step(.5,D.w)*smoothstep(.48,.95,D.y);
   float inside=1.-smoothstep(.69,.97,abs(across));
   float sky=smoothstep(-.42,.69,dot(normalize(scalp),L));
   gl_FragColor.rgb+=power*feather*inside*(.52+.48*sky)*
     (.21*glaze*key+(.066+.13*flick)*rim);
   ${napeFibre}
 }`
 return installNape(root,hair,skull)
}

export function expression(t,e){
 const grasp=ease(102.08,102.54,t)*ease(104.97,104.23,t)
 const release=ease(105.02,105.73,t)*ease(106.57,106.19,t)
 const aside=ease(107.25,107.39,t)*ease(108.32,107.68,t)
 const smile=ease(107.55,107.96,t)*ease(109.47,108.64,t)
 // Check the grip first. Don't quite return the smile until after the
 // scripted blink, then allow one corner to lift in the group portrait.
 const down=ease(31.427,31.623,t)*ease(32.363,32.079,t)
 const reserve=.08+.079*grasp+.04*aside-.074*release-.07*smile
 return {...e,
  x:(e.x??0)+2.1*aside,
  y:(e.y??0)-1.08-1.36*down-1.19*grasp-.39*aside+.22*release,
  anger:(e.anger??0)*.74+.27*grasp+.1*aside*(1-smile),
  shut:mix(e.shut??0,1,reserve),
  joy:(e.joy??0)*(1-.35*grasp)+.072*release+.092*smile,
  blush:(e.blush??0)+.069*release+.087*smile
 }
}
