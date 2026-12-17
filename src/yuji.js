import {T,group,vec,Quilt,sat,ease,sin,pulse} from './math.js'
import {material} from './surface.js'
// Keep the same triangles as the animated head, including the eye fold.
// Only retain cheek indices. There is no projected quad to detach in profile.
function cheek(parent) {
 const skin=parent.children.find(o=>o.material?.defines?.SKIN)
 if(!skin) return null
 const {attributes:a,index}=skin.geometry
 const g=new T.BufferGeometry(),ids=[]
 for(const [name,buffer] of Object.entries(a))g.setAttribute(name,buffer)
 for(let j=0;j<index.count;j+=3){
  let i=index.array[j],x=a.position.getX(i),y=a.position.getY(i)
  if(Math.abs(x)>6 && a.position.getZ(i)>13 && y<0 && y>-68)
    ids.push(i,index.array[j+1],index.array[j+2])
 }
 g.setIndex(ids)
 return {g,skin:skin.material}
}
const cheekInk=`
 float brush(float d,float w){
   float b=max(.008,.53*fwidth(d));
   return min(1.,w/b)*(1.-smoothstep(w-b,w+b,abs(d)));
 }
 float softEdge(float d){
   float b=max(.008,.53*fwidth(d));
   return 1.-smoothstep(-b,b,d);
 }
`
const grin=`
 vec3 dark=vec3(.155,.069,.121);
 vec3 dye=mix(fill,key,.54+.37*soft);
 float amt=blush;
 // Start short enough to hold a continuous ink edge at preview size.
 float width=23.*mix(amt,sqrt(amt),smoothstep(.0,.32,amt))*(1.077-.085*roll);
 float X=(p.x-36.)/width, u=abs(X);
 float shape=max(0.,1.-u*u);
 float a=pow(shape,.69);
 float up=p.y+34.+X*2.25*amt-amt*(.38*sin(8.3*X)-.43*cos(4.5*X));
 float h=roll*amt;
 float top=up-6.*a*h;
 float low=up+11.1*h*a*(1.-.127*X);
 float mouthEdge=max(max(top,-low),width*(u-1.));
 float r=(.25+.75*smoothstep(.0,.51,amt))*(.24+.85*sqrt(shape));
 float perimeter=softEdge(mouthEdge-r);
 vec3 lips=dark;
 vec3 cavity=mix(vec3(.102,.027,.082),vec3(.467,.094,.175),.21+.68*H((low-2.)/5.));
 // Interlocking, individually tapered teeth. The lower arc is offset half
 // a pitch and the canines lengthen close to the corners.
 for(int i=0;i<2;i++){
   float row=float(i);
   float tooth=X*5.65+.31*X*X*X+.51*row;
   float slope=abs(fract(tooth)-.5)*2.;
   float tip=H((abs(floor(tooth)+.5)-3.5)/.24);
   float jaw=sin(floor(tooth)*12.931+row*4.57);
   float height=(5.9-2.45*row+1.8*tip+.44*jaw)*pow(shape,.35)*h;
   slope=abs(slope+.024*jaw);
   float dist=mix(-top,low,row);
   float shade=softEdge(dist-height*.37);
   float fang=max(dist-height*(1.-(.729-.124*jaw)*slope*slope),slope-.86+.027*jaw);
   float cover=softEdge(fang)*smoothstep(.69,1.73,dist);
   vec3 toothTint=mix(vec3(1.,.976,.905),vec3(.82,.679,.765),.65*shade+.24*row);
   float shell=smoothstep(.166,.923,slope);
   float wetF=H((slope-.19)/.14)*H((dist-.639*height)/.83);
   toothTint*=1.-.234*shell-.293*H(dist/2.34)-.236*u*u;
   toothTint+=vec3(.193,.146,.151)*wetF;
   toothTint+=vec3(.133,.061,.034)*H((tooth+.36)/2.1)*row;
   cavity+=vec3(.114,.059,.052)*H((dist-.57)/.413)*(.58+.33*jaw);
   cavity=mix(cavity,mix(dark,toothTint,cover),softEdge(fang-.36));
 }
 lips=mix(lips,cavity,softEdge(mouthEdge+.89)*smoothstep(.055,.29,h));
 float bottomShade=brush(low+4.1*a*amt,2.07*a*amt);
 float lowerLine=brush(low+6.1*a*amt,.37*a*amt);
 float upperLine=brush(top-7.1*a*amt,.43*a*amt);
 float glint=brush(top-4.58*a*amt,.48*a*amt)*smoothstep(.06,.56,a);
 glint*=.635+.333*sin(X*8.1+1.371*amt);
 float shade=bottomShade+lowerLine+upperLine+glint;
 vec3 lipEdge=mix(vec3(.794,.442,.367),vec3(.469,.218,.213),C(upperLine+lowerLine));
 lipEdge=mix(lipEdge,vec3(1.,.935,.753),glint);
 float solid=max(perimeter,C(shade)*step(u,1.));
 float pad=H((low+3.9*a*amt)/2.86)*a*amt;
 lipEdge*=1.-vec3(.213,.285,.262)*H((low+1.85)/2.17);
 lipEdge+=vec3(.148,.116,.131)*pad*(.63+.36*H((X+.33)/.44));
 lipEdge+=vec3(.159,.159,.173)*brush(low+3.98*a,.362)*H((X+.29)/.164);
 col=mix(lipEdge,lips,perimeter)*dye;
 col*=1.-.154*smoothstep(.691,.942,u);
 col+=vec3(.064,.028,.027)*H((mouthEdge+1.3)/.636)*perimeter;
 // The two cheek strokes belong to the skin, not to the prank mouth.
 // A delayed pearl of sweat on the far side, with a hard broken glint.
 vec2 pt=vec2(p.x+47.-1.7*cry,p.y+18.+17.*cry);
 float dropRadius=amt*3.12*smoothstep(.01,.28,cry);
 float bead=length(pt*vec2(1.+.82*C(pt.y/6.),.71))+.22*pt.y;
 float wet=softEdge(bead-dropRadius)*step(.3,dropRadius);
 vec3 water=mix(dark,mix(vec3(.751,.816,.88),vec3(.88,.983,1.),C(.66-.21*pt.x)),softEdge(bead-dropRadius+.46));
 water+=.29*softEdge(length(pt-vec2(-.73,1.2))-.94);
 float meniscus=softEdge(bead-dropRadius+.55);
 vec2 uvD=pt/max(.41,dropRadius);
 float topD=H((uvD.x+.29)/.393)*H((uvD.y-.46)/.261);
 float returnD=H((uvD.x-.37)/.891)*H((uvD.y+.711)/.395);
 vec3 scatter=mix(vec3(.729,.411,.358),vec3(.694,.768,.852),smoothstep(-.46,.631,uvD.y));
 scatter+=topD*vec3(.529,.486,.384)+returnD*vec3(.286,.253,.19);
 scatter+=.16*H((bead-dropRadius+.82)/.316);
 water=mix(water,scatter,.737*meniscus);
 col=mix(col,water,wet);solid=max(solid,wet);
 if(solid<.44)discard;
`
export function prank(parent){
 const root=group(parent),patch=cheek(parent)
 const controls={roll:{value:0},blush:{value:0},cry:{value:0}}
 const skin=patch?.skin
 const lip=material('#361525',grin,{pose:{
   ...skin?.uniforms,
   ...controls
 },defs:patch?{TAGGED:1,FOLD:1,INK:1,CHEEK_INK:1}:{}})
 lip.fragmentShader=cheekInk+lip.fragmentShader
 lip.vertexShader=(skin?.vertexShader??lip.vertexShader).replace('modelMatrix*vec4(p,1.)','modelMatrix*vec4(p+n*.079,1.)')
 if(patch)root.add(new T.Mesh(patch.g,lip))
 else new Quilt().patch(56,32,(u,v)=>{
   const x=10+54*u,y=-61+54*v
   return [vec(x,y,69-.00635*x*x-.00000046*x**4)]
 }).mesh(root,lip)
 // A pair of staggered diamond sparkles punctuate the first syllable.
 const sparks=[0,1].map(i=>{
   const flare=new T.Shape()
   flare.moveTo(0,12)
   flare.quadraticCurveTo(1,1.3,8,0)
   flare.quadraticCurveTo(1,-1.3,0,-12)
   flare.quadraticCurveTo(-1,-1.3,-8,0)
   flare.quadraticCurveTo(-1,1.3,0,12)
   const star=new T.Mesh(new T.ShapeGeometry(flare,7),material('#ffe778',`
     col=mix(vec3(1.67,1.54,1.09),base,smoothstep(.8,1.14,min(q.x,q.y)+.076*length(q)));
   `))
   star.position.set(67+i*9,-20-i*13,60)
   star.rotation.y=.3
   root.add(star)
   return star
 })
 const tongueMat=material('#ed5973',`
  float s=2.*st.x-1., t=st.y;
  float m=s-.099*sin(3.1*t+.017*clock);
  float groove=H(m/.083)*(1.-smoothstep(.24,.88,t));
  float speck=noise(vec2(32.*s+.162*sin(16.*t),56.*t))-.5;
  float edgeD=max(abs(s)*sqrt(1.-.747*smoothstep(.76,1.,t)),smoothstep(.79,1.,t));
  float flank=smoothstep(.28,.99,abs(s));
  float bent=smoothstep(.21,.37,t+.023*sin(7.*m));
  float r=smoothstep(.011,.224,t);
  vec3 flesh=mix(vec3(.347,.072,.149),vec3(.867,.277,.347),r);
  flesh=mix(flesh,vec3(.992,.483,.487),bent*.74*(1.-flank));
  flesh*=1.-vec3(.24,.426,.383)*(.94*flank+.39*groove+.47*(1.-r));
  flesh+=vec3(.118,.086,.081)*H((m+.128)/.091)*(1.-t);
  float slip=H((m+.493+.14*sin(6.3*t))/(.092+.091*t))*H((t-.672)/.108);
  float bead=H((m+.456+.17*sin(5.61*t))/.069)*H((t-.689)/.049);
  float back=H((s-.52)/.097)*H((t-.527)/.21);
  float lip=smoothstep(.913,.973,edgeD);
  float ridge=H((edgeD-.91)/.081)*r*(.59+.33*sin(15.71*t+.51*s));
  flesh+=vec3(.037,.022,.035)*(speck+.36*sin(6.*m+11.71*t));
  flesh+=vec3(.434,.471,.454)*(slip*.53+bead*.86+.29*back+.39*ridge);
  flesh*=.74+.26*soft;
  col=mix(flesh,vec3(.218,.066,.127),lip*.861)*(.35*fill+.65*key);
 `)
 const tongue=new Quilt().patch(45,63,(u,v)=>[vec(u,v,0)]).mesh(root,tongueMat)
 tongue.frustumCulled=false
 const {position,uv}=tongue.geometry.attributes
 position.setUsage(T.DynamicDrawUsage)
  root.visible=false
 return {root,tongue,update(t,amount=0){
    const a=sat(amount)
    root.visible=a>.002
    if(skin)skin.uniforms.raspberry.value.w=0
    if(!root.visible)return
    // Vowels, a held grin, then a short raspberry. Absolute time keeps
    // tongue follow-through identical on random-access, off-line renders.
    const syllable=pulse(t,12.51,.087)+1.27*pulse(t,12.747,.126)+1.42*pulse(t,13.04,.115)
    const open=ease(.19,.88,a)*sat(.36+.46*syllable)
    controls.blush.value=a;controls.roll.value=open
    controls.cry.value=ease(12.68,14.29,t)
    sparks.forEach((star,i)=>{
      const scale=pulse(t,12.71+.134*i,.102)*a*(1.-.39*i)
      star.visible=scale>.13
      star.rotation.z=.27+.92*(t-12.7)
      star.scale.setScalar(scale)
    })
    // The tongue follows the lip by three frames, then retracts
    // in advance of the palm. Keep the director's visibility envelope.
    const follow=pulse(t,12.798,.122)+.89*pulse(t,13.092,.106)
    const out=ease(.39,.95,a)*ease(12.48,12.68,t)*ease(13.29,13.145,t)*sat(.29+.81*follow)
    // Withdraw behind the cheek, not down to a tiny red point. The
    // quadratic follows the cheek section measured at y=-35 mm.
    const tuck=7.46*(1-ease(.14,.49,out))
    tongue.visible=out>.14
    if(!tongue.visible)return
    for(let i=0;i<position.count;i++){
      const s=uv.getX(i)*2-1,v=uv.getY(i),tail=v*v
      const edge=sat((v-.68)/.32),round=Math.sqrt(1-.999*edge*edge)
      const w=(.72+.28*out)*(6.7+1.73*sin(3.5*v))*round
      const wiggle=out*tail*(5.9*sin((t-12.64)*12.-1.34*v)-1.1)
      const x=35.+s*w+wiggle
      const y=-33.67-out*v*(18.7+5.1*open+2.*sin(15.*t))-.116*s*w
      const mid=s-.099*sin(3.1*v+.017*t)
      const groove=(1-s*s)*Math.exp(-((mid/.082)**2))*(1-ease(.24,.88,v))
      const z=64.2-.424*(x-35)-.0184*(x-35)**2-tuck-4.78*(1-ease(0,.274,v))+
        out*(9.61*sin(2.14*v)+3.24*v+round*(2.41*(1-s*s)-1.066*s*s-.79*groove)-1.53*edge**3)
      if(i===position.count-23)skin?.uniforms.raspberry.value.set(x,y,z,out)
      position.setXYZ(i,x,y,z)
    }
    position.needsUpdate=true
    tongue.geometry.computeVertexNormals()
 }}
}
