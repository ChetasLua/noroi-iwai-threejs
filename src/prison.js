import {T,vec,group,add,Quilt,tau,PI,sin,cos,ease,pulse,random} from './math.js'
import {material,ink} from './surface.js'

// Six independent leaves. Their local +Z is always the eye-bearing surface.
const faces=[[0,0],[0,-PI/2],[0,PI/2],[-PI/2,0],[PI/2,0],[0,PI]]
const openPose=[[0,-225,2],[-232,0,4],[232,0,3],[0,223,-5],[0,-338,-54],[0,0,-210]]
const openAngles=[[-.35,0,0],[0,.93,-.15],[0,-.92,.11],[.55,0,.08],[-.74,0,0],[0,0,0]]
// Reserve a channel between the upper leaves for the face on the reverse.
const cagePose=[[489,-571,201],[-737,55,14],[748,16,-22],[-470,645,-102],[-329,-634,-45],[471,559,-269]]
const cageAngles=[[.4,-.55,.32],[-.19,.81,-.35],[.17,-.77,.56],[.68,-.17,-.12],[-.71,.14,.26],[.12,-.49,-.41]]

import {winding} from './tether.js'
import {plate,lamina} from './lamina.js'

// A single instanced patch for all thirty orbits. For each eye, cue.xy is
// the projected gaze, z the aperture, w the pupil dilation. Only the visible
// interval on the dome changes during a blink; the iris never squashes.
const eyeVertex=`
 attribute vec4 cue;
 attribute float chamber;
 varying float chamberId;
 varying vec3 world,nn,local;
 varying vec4 D;
 varying vec2 st;
 float line(float x){return .053*x*x+.025*x-.014;}
 float edge(float x,float v){
   return line(x)+(1.-x*x)*(-.214+cue.z*mix(-.31,.795,v));
 }
 float heightAt(float x,float y){return .086+.318*(1.-x*x-1.43*y*y);}
 vec3 lid(float x,float v,float side){
   float w=max(0.,1.-x*x);
   float outer=line(x)+side*(.696*w+.102*sqrt(w));
   float y=mix(edge(x,step(0.,side)),outer,v);
   float b=x*(1.+.109*v);
   float lip=heightAt(b,y)+.009;
   float z=mix(lip,-.154,smoothstep(.43,1.,v));
   z+=(.052+.014*side)*w*sin(3.14159*v);
   z+=.021*w*sin(9.42478*v)*(.34+.66*cue.z);
   return vec3(b,y,z);
 }
 void main(){
   float x=position.x,v=position.y,side=position.z;
   vec3 p,n;
   if(side==0.){
     float y=edge(x,v);
     p=vec3(x,y,heightAt(x,y));
     n=vec3(.636*x,.90948*y,1.);
   }else{
     p=lid(x,v,side);
     vec3 across=lid(min(1.,x+.01),v,side)-lid(max(-1.,x-.01),v,side);
     vec3 roll=lid(x,v+.01,side)-lid(x,v-.01,side);
     n=side*cross(across,roll)+vec3(0.,0.,.0000001);
   }
   mat4 eye=modelMatrix*instanceMatrix;
   world=(eye*vec4(p,1.)).xyz;
   nn=normalize(mat3(eye)*n);
   chamberId=chamber;
   local=p;D=cue;st=vec2(side,v);
   gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`

function glass(){
 const m=material('#ffe6cc',`
 float seedC=fract(.67124*chamberId+.21);
 float mainC=1.-step(.4,mod(chamberId,5.));
 if(abs(st.x)>.5){
   // Folded wine-red tissue, a dark waterline and a cold wet return.
   float s=st.y;
   float fold=noise(vec2(p.x*5.,s*2.)+seedC*7.);
   float scar=noise(p*vec2(29.,13.)+7.2*seedC);
   float seam=.48+.132*fold+.026*sin(p.x*14.);
   float thread=H((s-seam)/.043);
   float rip=H((s-.216+.056*fold)/.048);
   float furrow=.5+.5*sin(41.*s+2.54*fold+.39*scar);
   float edge=band(.15,.58,s)*(.36+.57*(1.-D.z));
   vec3 tissue=mix(vec3(.19,.042,.098),vec3(.407,.117,.142),fold);
   vec3 shell=vec3(.37,.245,.271)*(.54+.27*furrow+.44*scar);
   col=mix(tissue,shell,edge)*(.14+.86*direct)*(.58+.49*band(.22,.61,s));
   col*=.35+.65*band(.016,.14,s);
   col*=1.-.81*band(.72,.97,s);
   col*=1.-.64*thread-.47*H((s-.32+.06*fold)/.032);
   col+=vec3(.28,.036,.061)*H((s-seam-.063)/.028)*(.24+.74*scar);
   col+=vec3(.26,.081,.138)*rip*(.31+.69*facing);
   col+=rim*(.09*shine+.13*thread*shine)+shineEdge*.52;
   col+=key*(.32*band(.52,.63,shine)*(.16+.84*scar)+.24*H((s-.078)/.028)*fold);
 }else{
   float gap=max(.001,(1.-p.x*p.x)*D.z*1.105);
   float upper=gap*(1.-st.y),lower=gap*st.y;
   float lip=min(upper,lower);
   vec2 eye=p-D.xy;
   float r=length(eye);
   vec2 dir=eye/max(.001,r);
   float aa=max(.008,.64*fwidth(r));
   // Red capillaries branch only into the corners.
   float branch=noise(p*9.+seedC*12.);
   float rawC=15.*p.y+1.71*branch+2.4*p.x+seedC*2.;
   float vein=H(sin(rawC)/.126);
   vein+=.69*H(sin(rawC-.168*sin(p.y*11.)+2.74*abs(p.x-.51))/.093);
   vein*=.68+.41*branch;
   vein*=band(.44,.92,abs(p.x));
   col=base*(.59+.41*direct)*(.79+.21*band(.09,.36,lip));
   col-=vec3(.056,.23,.17)*vein;
   float fibres=noise(dir*14.+r*5.+7.3*seedC);
   float tuft=noise(dir*9.3+1.7*r+4.7*seedC);
   float pupil=length(eye*vec2(mix(1.98,1.13,D.w),.92));
   float radius=.143+.067*D.w;
   float banding=H((r-.317+.071*(tuft-.5))/.141);
   vec3 iris=mix(vec3(.39,.062,.057),vec3(1.19,.56,.139),C(.46-1.48*eye.y+.34*tuft));
   iris*=.17+banding*(.36+.44*fibres+.41*tuft);
   iris+=vec3(.69,.38,.068)*H((r-.37)/.018)*(.18+.82*tuft);
   iris+=vec3(.81,.55,.137)*H((pupil-radius-.039)/.042)*fibres;
   iris+=vec3(.34,.31,.14)*banding*band(.73,.94,fibres);
   iris=mix(vec3(.054,.013,.036),iris,band(radius-aa,radius+aa,pupil));
   iris=mix(iris,vec3(.107,.029,.043),band(.37,.425,r));
   float frost=1.-smoothstep(.009,.061,fwidth(r));
   float rip=noise(dir*46.+.78*tuft+7.12*r+11.1*seedC);
   float crypt=H((r-.242-.054*(tuft-.5))/.027);
   iris*=1.-.446*frost*rip*banding;
   iris+=vec3(.48,.238,.15)*frost*crypt*rip;
   iris*=mix(vec3(1.11,.617,.924),vec3(1.,1.09,.871),C(seedC+.19*mainC));
   if(chamberId<.5&&clock>=56.38){
     float prisoner=H((clock-56.696)/.143);
     vec3 cyan=mix(vec3(.038,.105,.235),vec3(.14,.753,.951),C(.76-1.4*eye.y));
     cyan*=.62+.61*fibres+.41*rip;
     cyan+=vec3(.34,.61,.707)*H((r-.167)/.043);
     cyan*=band(.091,.117,r)*(1.-band(.381,.449,r));
     float leak=H(length(eye-vec2(-.14,.07))/.18);
     iris=mix(iris,cyan,C(prisoner*(.63+.74*leak)));
   }
   col=mix(iris,col,band(.438-aa,.438+aa,r+.013*frost*(tuft-.5)));
   // Occlusion follows the advancing upper lid. The lower shelf reflects
   // a thin strip of the same blue that catches the glancing corneal cap.
   col*=mix(vec3(.31,.216,.344),vec3(1.),band(.032,.31,upper));
   col*=.67+.33*band(.014,.119,lower);
   float pane=p.y-.14+.31*p.x*p.x+.068*p.x;
   float window=band(.008,.042,pane)*(1.-band(.19,.25,pane));
   col+=vec3(.073,.204,.34)*window*H(eye.x/.47);
   col+=vec3(.42,.69,.93)*H((lower-.044)/.014)*H((p.x-.16)/.35);
   // The corneal mirror faces the intersection. The vertical slits,
   // canopy and reflected wet curb travel over the pupils as the cube
   // rolls. Calculate them from the *world* view; don't paint each glint
   // at the same point on the iris plane.
   vec3 hR=reflect(-v,normalize(n+.11*vec3(p.x,p.y,0.)));
   float sill=hR.y+.062-.147*hR.x;
   float blindC=H((sill-.22)/.067)*smoothstep(.17,.49,hR.z);
   float fence=H((fract((hR.x+.22*hR.y)*4.83)-.26)/.226);
   float glareC=H((sill-.165)/.27)*(.294+.71*fence);
   col+=vec3(.157,.253,.39)*(.82*blindC+.53*glareC);
   col+=vec3(.51,.09,.021)*H((sill+.32)/.036)*H((hR.x-.14)/.47)*fence;
   col+=vec3(.26,.34,.424)*H((sill+.62)/.079)*(.38+.63*noise(hR.xy*6.));
   col+=vec3(.251,.46,.573)*H((lower-.056-.008*sin(p.x*14.))/.01)*band(.26,.74,branch)*frost;
   vec2 g=p-.39*D.xy+vec2(.142+.11*v.x,-.153+.134*v.y);
   g+=.067*hR.xy;
   float cut=max(abs(g.x+.34*g.y)/.059,abs(g.y-.19*g.x)/.047);
   float fleck=H(length(g-vec2(.118,.061))/.029)+H(length(g-vec2(.347,-.333))/.037);
   float catchLight=1.-band(.76,1.24,cut)+fleck;
   col+=vec3(.95,1.17,1.32)*(catchLight+.23*H(length(g)/.141))*(.58+.57*max(0.,hR.z));
   col*=1.-.22*H((lip-.042)/.041);
   col+=.28*key*band(.27,.63,shine)+.18*shineEdge;
   col=mix(vec3(.073,.019,.041),col,band(.003,.027,lip));
 }
 `)
 m.fragmentShader='varying float chamberId;\n'+m.fragmentShader
 m.vertexShader=eyeVertex
 return m
}

function eyes(box){
 const orbit=new Quilt()
 for(const side of [0,1,-1]){
  orbit.patch(56,side?13:20,(u,v)=>[vec(2*u-1,v,side)],side<0)
 }
 const g=orbit.build()
 const cue=new T.InstancedBufferAttribute(new Float32Array(30*4),4).setUsage(T.DynamicDrawUsage)
 g.setAttribute('cue',cue)
 g.setAttribute('chamber',new T.InstancedBufferAttribute(Float32Array.from({length:30},(_,i)=>i),1))
 const gaze=new T.InstancedMesh(g,glass(),30)
 box.add(gaze)
 gaze.name='Seal · wet corneas and rolling lids'
 gaze.instanceMatrix.setUsage(T.DynamicDrawUsage)
 gaze.frustumCulled=false
 const seats=faces.map((_,i)=>{
  const spin=random(8881+i)(-.14,.14)
  const sockets=[[0,0,68,spin],[-54,66,26,-.34],[52,68,30,.32],[53,-68,22,-.24],[-49,-65,32,.28]]
  return sockets.map(([x,y,r,a])=>new T.Matrix4().makeRotationZ(a).scale(vec(r,r,r)).setPosition(x,y,2))
 })
 const seat=new T.Matrix4(),inverse=new T.Matrix4(),look=vec()
 return (leaves,t,open,snap,wide)=>{
  for(const [i,{panel}] of leaves.entries()){
   for(let j=0;j<5;j++){
    const id=i*5+j,k=i*.031+j*.052
    seat.multiplyMatrices(panel.matrix,seats[i][j])
    gaze.setMatrixAt(id,seat)
    // Converge in each tilted socket's own frame, not just the plate frame.
    inverse.copy(seat).invert()
    look.set(16,wide?241:0,wide?0:-76).applyMatrix4(inverse).normalize()
    // The leading eye finds the target; the four smaller muscles follow.
    const t0=t-.34*k
    const wake=ease(53.92+k,54.48+k,t)
    const blink=pulse(t,54.73+k+.091*sin(id*3.41),.061-.009*cos(id*4.63))+.97*pulse(t,56.557+.127*k,.063+.017*sin(id*5.45))
    const hunt=ease(55.07,55.32,t0)*open
    const startle=pulse(t0,54.567,.063)+.68*pulse(t0,54.931,.049)
    const roll=.146-.31*ease(54.49,54.565,t0)+.214*ease(54.86,54.91,t0)
    const flinch=pulse(t-.083*k,56.337,.079)
    const x=(roll-.046*startle-.169*ease(56.531+k*.124,56.834,t))*(1.-hunt)+.34*hunt*look.x+.02*sin(9.54*id)
    const y=.03*sin(5.31*t+id)+.19*hunt*look.y-.023*blink
    const slit=(.096+(.904-(j?.204+.161*cos(id*2.31):0))*wake)*(1-.994*blink)*(1-.37*flinch-.094*startle)
    const dilation=.731+.104*sin(id*7.71)-.49*startle-.29*hunt+.135*blink-.26*flinch+.084*snap
    cue.setXYZW(id,x,y,slit,dilation)
   }
  }
  cue.needsUpdate=gaze.instanceMatrix.needsUpdate=true
 }
}

const nerve=()=>material('#662436',`
 float along=st.y;
 float pressure=D.x;
 float taut=D.y;
 float twist=st.x*18.849556+along*(12.-taut*3.)+D.z;
 float flank=.5+.5*cos(twist+.36*sin(2.*twist-7.*along));
 float wire=H((flank-.71)/.163);
 float strands=H((flank-.4)/.117);
 float tendon=band(.09,.47,flank);
 float muscle=H((flank-.925)/.078);
 col=base*(.16+.84*direct)*(.29+.51*tendon+.29*wire);
 col+=vec3(.45,.171,.21)*muscle*(.29+.56*facing);
 col+=vec3(.31,.04,.055)*(.14+.43*wire+.062*strands)*tendon;
 col+=vec3(.91,.289,.111)*pressure*(.31+.69*wire+.21*strands);
 col+=key*(.44+.31*taut)*band(.48,.63,shine)*(.42+.58*tendon);
 col+=shineEdge*.49+rim*shine*(.117+.34*wire);
 col+=rim*(.17+.19*taut)*H((facing-.78)/.083)*tendon*band(.09,.78,e);
 col*=.54+.46*band(.005,.094,min(along,1.-along));
`,{defs:{TAGGED:1}})

// Each group of six has its own route through the leaves. The arch and
// diagonal return strands run behind the head; the belly loops under it.
// Entries give the two leaves, then the bow in leaf-local millimetres.
const routes=[
 [1,3,-96,57,-93],[3,5,13,122,-141],[5,2,84,61,-105],
 [2,0,131,-138,-54],[0,4,15,-78,-55],[4,1,-61,-18,-56],
 [1,3,68,-62,-57],[3,5,-27,-47,-162],[5,2,-55,-63,-49],
 [2,0,58,-138,-94],[0,4,-22,69,-44],[4,1,39,41,-77],
 [1,5,-88,132,-137],[3,2,63,93,-131],[2,1,31,-96,-148],
 [2,4,73,-114,-73],[0,1,-61,-96,-42],[4,3,-47,23,-123],
 [1,3,-109,24,-29],[3,5,-74,148,-49],[5,2,94,29,-33],
 [2,0,132,-83,-56],[0,4,18,-123,-16],[4,1,-104,12,-68]
]

// Compute and then KEEP each attachment in plate coordinates. No sliding
// anchors on a moving panel and no tendons growing out of the irises.
function sockets(anchors,angles){
 const frames=angles.map(a=>new T.Quaternion().setFromEuler(new T.Euler(...a)).invert())
 function port(i,j,offset){
  const l=vec(...anchors[j]).sub(vec(...anchors[i])).applyQuaternion(frames[i])
  const x=l.x,y=l.y,len=Math.max(1,Math.abs(x),Math.abs(y))
  const edge=vec((x*94-y*offset)/len,(y*94+x*offset)/len,0)
  edge.multiplyScalar(98/Math.max(1,Math.abs(edge.x),Math.abs(edge.y)))
  edge.z=-7
  return edge
 }
 return routes.map(([i,j],id)=>[port(i,j,52*sin(2.41*id)),port(j,i,59*cos(1.97*id))])
}

function cords(box){
 const steps=40,ribs=10,q=new Quilt()
 for(let i=0;i<routes.length;i++){
  q.patch(ribs,steps,(u,v)=>[vec(cos(u*tau),sin(u*tau),v),[0,0,2.37*i,0]])
 }
 const bundle=q.mesh(box,nerve())
 bundle.frustumCulled=false
 bundle.name='Seal · tension web'
 const {position,normal,tag}=bundle.geometry.attributes
 for(const a of [position,normal,tag])a.setUsage(T.DynamicDrawUsage)
 const chain=Array.from({length:steps+1},()=>vec())
 const radius=new Float32Array(steps+1),heat=new Float32Array(steps+1)
 const tangent=vec(),side=vec(),up=vec(),a=vec(),b=vec(),bow=vec()
 const near=sockets(openPose,openAngles),far=sockets(cagePose,cageAngles)
 return (leaves,t,scale,open,wide)=>{
  bundle.visible=open>.001
  if(!bundle.visible)return
  const ports=wide?far:near
  let out=0
  for(let id=0;id<routes.length;id++){
   const [from,to,x,y,z]=routes[id],seed=id*2.37
   a.copy(ports[id][0]).applyMatrix4(leaves[from].panel.matrix)
   b.copy(ports[id][1]).applyMatrix4(leaves[to].panel.matrix)
   const bulk=(id<6?10.2:id<12?6.1:id<18?4.5:2.8)*scale*open
   const length=a.distanceTo(b)
   const stretch=ease(142,368,length/scale)
   const caught=ease(55.15,55.85,t)*.56+.44*ease(56.13,56.325,t)
   const taut=.41*stretch+.59*caught
   const slack=1-.53*taut
   bow.set(x,y,z)
   if(!wide){
    // Bow round the collar on the portrait cut, not across the corneas.
    bow.z-=28
    if(id===14)bow.z-=184
    if(id===0||id===2)bow.y-=99
    if(id===5||id===3)bow.y+=146
    if(id===6||id===8){
     bow.y+=id===6?70:41
     bow.z-=43
    }
    if(from===1||to===1)bow.x+=19
    if(from===2||to===2)bow.x-=19
    // The return trip on the bottom corners has to pass *outside*
    // the upturned collar. Move only the slack, never a mounted end.
    if(t>=55.095){
      if(from===1||to===1)bow.x-=177
      if(from===2||to===2)bow.x+=177
      if(id===15||id===23)bow.x+=(id===15?143:-143)
      if(id===11)bow.x-=66
    }
   }
   bow.x*=slack
   bow.y*=slack
   bow.multiplyScalar(scale*open)
   for(let j=0;j<=steps;j++){
    const u=j/steps,k=sin(PI*u)
    const pt=chain[j].lerpVectors(a,b,u).addScaledVector(bow,k)
    // Ends move first. A delayed belly sags, then snaps into tension; a
    // pressure front runs to the other socket and changes both hue and girth.
    const delay=.087*k+.023*(1.+sin(seed))
    const time=t-delay
    const fromTip=id%2?u:1.-u
    const launch=wide?55.941:55.104
    const signal=pulse(t,launch+fromTip*(wide?.35:.54)+.067*(1+sin(seed)),.079)
    const hit=pulse(time,wide?56.293:55.67,.088)
    const recoil=pulse(time,wide?56.391:55.819,.112)
    const wave=(u*7.9-7.1*(time-55.))+seed
    const freedom=k*open*(.061*length+13*scale)*slack
    pt.x+=freedom*(.72*sin(wave)+.25*cos(wave*1.97)+.63*(hit-recoil)*cos(seed))
    pt.y+=freedom*(.81*cos(wave*.81)-.64+.96*hit-.58*recoil)
    pt.z+=freedom*(.83*sin(wave*.61)-.86*hit)
    // Maintain some separation between the two halves of each slack loop.
    if(wide&&(id===6||id===8))pt.y+=(id===6?-32:37)*scale*open*k*sin(tau*u)
    heat[j]=.84*signal+.39*hit
    radius[j]=bulk*(1.21-k*(.31+.23*taut)+.26*signal+.07*sin(33*u+seed))
   }
   up.set(0,0,1)
   for(let j=0;j<=steps;j++){
    const p=chain[j],u=j/steps
    tangent.subVectors(chain[Math.min(j+1,steps)],chain[Math.max(0,j-1)]).normalize()
    if(Math.abs(up.dot(tangent))>.999)up.set(0,1,Math.abs(tangent.y)>.95?1:0)
    side.crossVectors(up,tangent).normalize()
    up.crossVectors(tangent,side).normalize()
    for(let k=0;k<=ribs;k++){
     const angle=tau*k/ribs+u*1.41
     const c=cos(angle),s=sin(angle)
     const nx=c*side.x+s*up.x,ny=c*side.y+s*up.y,nz=c*side.z+s*up.z
     const r=radius[j]
     position.setXYZ(out,p.x+r*nx,p.y+r*ny,p.z+r*nz)
     normal.setXYZ(out,nx,ny,nz)
     tag.setXY(out,heat[j],taut)
     out++
    }
   }
  }
  position.needsUpdate=normal.needsUpdate=tag.needsUpdate=true
 }
}

export function prison(scene){
 const root=group(scene),box=group(root)
 root.visible=false
 const core=add(box,new T.BoxGeometry(204,204,204,12,12,12),material('#1a0e18',`
  // Light still caught between the closing leaves, disappearing along
  // the joints after they latch. Noise is in cage coordinates.
  float latch=H((clock-56.453)/.067)+.72*H((clock-55.074)/.128);
  float grain=noise(p*.027+.116*clock);
  float edgeC=H((max(abs(p.x),abs(p.y))-93.)/22.);
  col+=latch*(vec3(.636,.027,.043)*(.37+.57*edgeC)+vec3(.22,.045,.016)*grain);
  col+=rim*.113*shine;
 `))
 const surface=plate(),hide=lamina()
 const leaves=faces.map(([x,y])=>{
  const panel=group(box)
  add(panel,surface,hide,0,0,-6.5)
  return {panel,folded:new T.Quaternion().setFromEuler(new T.Euler(x,y,0))}
 })
 const blink=eyes(box),weave=cords(box),bind=winding(box,nerve())
 const pose=new T.Quaternion(),angles=new T.Euler(),target=vec(),centre=vec(0,268,0)
 return {root,update(t,c,snap,actor){
  root.visible=true
  const close=t>=55.095&&t<55.917
  const wide=t>=55.917
  const open=close?1:wide?1-ease(56.244,56.535,t):ease(54.96,55.41,t)
  const pull=ease(55.12,55.86,t)
  const born=ease(54.01,54.49,t)
  const scale=wide?1.48+1.213*open:1
  root.position.copy(c)
  if(close){
   if(actor)root.position.copy(actor.root.localToWorld(vec(0,-8,45)))
   else root.position.set(-16,725,76-snap*159)
  }
  if(wide){
   root.position.z-=413*open*(1.-ease(56.132,56.42,t))
   root.position.x+=149*open
  }
  box.rotation.set((.109+.042*sin(t*5))*(1-open),(.29-.478*born+snap*.98)*(1-open),(-.23+.15*born+snap*.285)*(1-open))
  if(wide){
    const roll=ease(56.41,57.21,t)
    const ring=ease(56.467,56.555,t)*Math.exp(-5.43*Math.max(0,t-56.551))
    box.rotation.y-=.558*roll+.128*ring*sin(27*(t-56.54))
    box.rotation.x+=.17*roll+.044*ring
    box.rotation.z-=.112*roll+.041*ring*cos(23*(t-56.55))
    root.position.y+=21*ring*cos(16*t)-43*roll
  }
  const anchor=wide?cagePose:openPose,turns=wide?cageAngles:openAngles
  core.visible=open<.835
  core.scale.setScalar(scale*(1.-ease(.061,.84,open)))
  for(const [i,{panel,folded}] of leaves.entries()){
   target.set(...anchor[i])
   if(wide){
    target.x+=74*sin(13*t+2*i)+Math.sign(anchor[i][0])*(i===3||i===5?133:76)
    target.y+=86*cos(11*t+i)
    target.z+=113*sin(9*t+i*3)-92
    if(i===0||i===4)target.z+=i===0?-103:-164
   }else if(i===1||i===2){
     target.x+=(i===1?39:-39)*pull
     if(close){
       target.z+=63+12*sin(8*t+i)
       target.y+=35+13*sin(8*t+i*3)
       target.x+=(i===1?-6:6)
     }
   }else if(close){
     if(i===0){target.z=-337;target.y=-258}
     if(i===3){target.y=298;target.z=-40}
     if(i===4){target.z=-281;target.y=-524}
     if(i===5)target.z=-356
   }
   panel.position.set(0,0,113*scale).applyQuaternion(folded).lerp(target,open)
   const [x,y,z]=turns[i]
   pose.setFromEuler(angles.set(x,y,z+(wide?.42*sin(t*14+i):0)))
   panel.quaternion.copy(folded).slerp(pose,open)
   panel.scale.setScalar(scale)
   panel.updateMatrix()
  }
  blink(leaves,t,open,snap,wide)
  weave(leaves,t,scale,open,wide)
  bind(t,wide,actor,leaves)
 }}
}
