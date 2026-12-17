// Alignment of the well and the two players: +z down the avenue,
// x points across it. Every shot uses the same two street marks, in mm.
import {T,Quilt,tau,cos,sin,ease,pulse,vec,group,random} from './math.js'
export const axis=.45618
export const ground=-855
export const range=3650
export const line=(x,y,z)=>vec(x*cos(axis)+z*sin(axis),y,z*cos(axis)-x*sin(axis))
export const gate=line(0,ground,range)
export const travel=t=>ease(80.159,80.939,t)
export const lip=t=>ease(79.78,80.261,t)*ease(81.916,80.876,t)
export function omen(t,d){
 const fall=travel(t)
 const h=2915-5742*(1-fall)
 const kick=pulse(t,80.899,.105)
 const twist=ease(80.275,81.13,t)
 const opt={x:gate.x,y:h,z:gate.z,turn:axis-Math.PI-.218*(1-twist),
     tilt:.258+.221*twist-.078*kick,spin:.394,reveal:ease(80.101,80.649,t),roar:.61*kick}
 d.demon.play(t,opt)
 if(d.gl&&lip(t)>.00001)(d.crew.riseMist??=rise(d.scene)).move(t)
 return opt
}
export const well=`
 if(time>79.78&&time<81.916){
   // Metres on the actual street. A logarithmic shear carries the
   // reflected light inwards faster at the throat than on the apron.
   vec2 localWell=p-vec2(${gate.x*.001},${gate.z*.001});
   float disk=length(localWell);
   if(disk<4.6){
    float dt=time-80.159;
    float contact=smoothstep(79.78,80.261,time)*(1.-smoothstep(80.876,81.916,time));
    float phase=smoothstep(.003,.52,contact);
    float draw=1.04*dt-1.24*log(.51+disk);
    vec2 turn=mat2(cos(draw),-sin(draw),sin(draw),cos(draw))*localWell;
    vec2 D=turn/max(.086,disk);
    float knot=n(3.6*D+turn*.68+.21*dt);
    float scud=n(8.7*D+.36*turn+.91*knot-.28*dt);
    float curl=n(2.38*turn+1.16*knot-.21*dt);
    float tide=.58*knot+.42*scud;
    float splinter=n(10.35*turn+.48*D+2.*curl);
    float tooth=(.14*(wet-.64)+.051*(crust-.5)+.041*(n(19.*p)-.5));
    float cork=n(17.3*D+.31*turn+1.53*curl);
    float bank=2.401*contact+.149*(sqrt(contact)-contact)+
               contact*(.389*(knot-.5)+.181*(scud-.5)+.091*(cork-.5)+tooth);
    float gap=disk-bank;
    float pix=max(length(dFdx(p)),length(dFdy(p)));
    float aa=clamp(.47*pix,.002,.067);
    float close=1.-smoothstep(.028,.156,pix);
    float pocket=smoothstep(.61,.811,.64*cork+.36*splinter);
    float fall=1.-smoothstep(-.061-aa,.024+aa,gap+.14*pocket);
    float whirl=disk+.286*curl+.134*scud+.06*splinter+.38*dt;
    float h=sin(whirl*19.+.47*tide);
    float jaw=smoothstep(.1,.94,disk)*smoothstep(.1,.75,curl);
    float wedge=H((h-.83)/.137)*jaw*close;
    float hollow=smoothstep(.028,.57,bank-disk);
    float lipWave=H((gap+.043)/(.087+aa))*(.26+.74*tide);
    float frostLine=H((gap+.018)/(.012+aa))*smoothstep(.221,.751,tide);
    float fringe=H((gap-.064-.146*curl)/(.019+aa))
               *smoothstep(.453,.769,.55*scud+.45*splinter)*close;
    float hook=H((gap+.164+.114*cork)/(.021+aa))
              *smoothstep(.37,.71,.62*splinter+.38*knot)*close;

    float emerge=smoothstep(80.566,80.894,time)*(1.-smoothstep(81.06,81.35,time));
    float yaw=${axis}-3.14159265-.218*(1.-smoothstep(80.275,81.13,time));
    vec2 stance=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*localWell;
    vec2 foot=stance-(stance.x<0.?vec2(-.661,-.246):vec2(.661,.202));
    float footGap=length(foot*vec2(1.13,.911))-.154;
    float load=emerge*H(max(0.,footGap)/.168);
    float wake=H((footGap-.041)/(.019+aa))+
               .44*H((footGap-.138-.021*h)/(.017+aa));
    float film=H((gap+.233)/.422);
    float pressure=smoothstep(80.71,80.97,time);
    float throwR=H((disk-.683-1.66*(time-80.768)-.134*scud)/.131)*pressure;
    float crease=.197*wedge+.095*jaw*max(0.,h)+.151*throwR;
    vec3 lake=vec3(.031,.044,.094)+vec3(.023,.087,.173)*tide;
    lake+=vec3(.029,.098,.157)*film*(.37+.63*knot);
    lake+=vec3(.106,.343,.651)*crease;
    lake*=1.-.265*hollow-.285*load;

    // The mirror is the existing live render, not a second environment.
    vec2 slope=(D*(.58*h+.42*(splinter-.5))+vec2(D.y,-D.x)*(tide-.37));
    vec3 normal=viewMatrix[0].xyz*slope.x+viewMatrix[2].xyz*slope.y;
    vec2 ref=q+vec2(-.008*normal.x,.022*normal.z-.008*normal.y);
    vec3 glint=texture2D(reflection,clamp(ref,.002,.998)).rgb;
    lake+=glint*vec3(.24,.31,.36)*(.062+.399*film+.739*crease)*(1.-.72*load);
    lake+=vec3(.143,.517,.817)*emerge*wake*(.29+.57*knot);

    // Advected, oblique glints on breaking facets inside the hole.
    // The facet stays in its material cell; time only turns it through
    // the light. Filter both the short return and its narrow caustic.
    vec2 tile=3.37*turn,cell=floor(tile);
    float seed=hash(cell+1.23);
    vec2 bit=fract(tile)-.5+.319*(vec2(seed,hash(cell-6.9))-.5);
    vec2 tangent=vec2(D.y,-D.x);
    vec2 uvBit=vec2(dot(tangent,bit),dot(D,bit));
    float wash=H(uvBit.x/(.107+aa))*H(uvBit.y/(.027+1.41*aa));
    float roll=.54+.46*sin(5.41*dt+9.67*seed+disk);
    float spark=wash*roll*smoothstep(.471,.789,hash(cell+vec2(7.2,1.)));
    float seam=H((sin(15.3*disk+4.89*curl+.51*scud+3.4*dt)-.953)/.118);
    float burst=seam*smoothstep(.437,.811,.41*scud+.59*splinter);
    float scatter=smoothstep(.25,.78,disk)*close*(1.-.73*load);
    lake+=scatter*(vec3(.462,.901,1.22)*spark+vec3(.113,.394,.594)*burst);

    // The street adds a fire bounce to every slab below atmosphere().
    // The deep opening is not a slab. Remove just that contribution
    // under the submerged patch, leaving distant haze and the wet edge.
    float veil=.89*(1.-exp(-max(.0,range-6.)*(.008+.006*heat)));
    lake-=heat*vec3(.226,.081,.031)*(.93+.067*hollow)/max(.4,1.-veil);
    float damp=H(gap/.287)*(.31+.69*scud);
    c*=1.-phase*damp*.47;
    c=mix(c,lake,fall*phase);
    c+=phase*(vec3(.047,.121,.221)*damp
      +vec3(.062,.238,.449)*lipWave
      +vec3(.225,.463,.724)*(frostLine+.58*fringe+.39*hook));
   }
 }
`
export function rise(parent){
 // Metres and seconds relative to frame time 80. Every parcel is launched
 // once. Seeking straight to a shutter sample never re-randomises the spray.
 const R=random(5907173),birth=[],speed=[],fluid=[]
 const halfG=4.905
 function emit(t,angle,radius,up,radial,spin,size,glint,splash=false){
   const limit=lip(t)
   if(limit<.043)return
   const x=cos(angle),z=sin(angle),r=radius*limit
   const vx=radial*x-spin*z,vz=radial*z+spin*x
   const drag=.317+.89*ease(.027,.004,size)
   const flight=up/halfG
   birth.push(r*x,t-80,r*z,flight)
   speed.push(vx,up,vz,drag)
   fluid.push(size,R(),glint,0)
   if(splash){
     // A larger bead throws a pinched crescent when its underside
     // returns to ground. Solve for that instant and horizontal drift.
     const lag=(1-Math.exp(-drag*flight))/drag
     birth.push(r*x+lag*vx,t-80+flight,r*z+lag*vz,R(.156,.319))
     speed.push(vx,up,vz,drag)
     fluid.push(size,R(),glint,1)
   }
 }
 // Short jets unspool into globules. Give the leading bead more
 // impulse; subsequent drops leave later, lower and a little wider.
 for(let i=0;i<83;i++){
   const t=i<13?R(80.023,80.347):i<57?R(80.304,80.749):R(80.741,81.253)
   const a=i*2.39996323+1.07*(t-80)+R(-.329,.229)
   const r=R(.99,1.84)
   const drive=.53+.32*pulse(t,80.523,.249)+.16*pulse(t,80.824,.147)
   // Through the aperture's near side the incoming stream is shallow.
   // This also keeps a clear sightline through the gap between the shins.
   const channel=ease(.185,.906,-cos(a))
   const up=R(2.4,5.18)*drive*(1.-.559*channel)
   const spin=R(.77,1.64)*r*drive
   const kick=R(.26,1.01)*drive
   const spread=R(.082,.19),wide=R(.017,.037)
   const count=Math.floor(R(13,26))
   for(let j=0;j<count;j++){
     const u=j/(count-1),m=sin(Math.PI*u)
     const size=wide*(.517+.44*m+.157*u)*R(.81,1.16)
     emit(t+u*spread,a+spread*.93*u+R(-.009,.009),r+R(-.012,.012),
       up*(1.034-.312*u+.031*m+.023*Math.cos(12.87*j+.2*i)),kick*(1.-.18*u),spin*(1.-.23*u),
       size,R(.38,1.),j===2||j===count-2)
   }
   for(let j=0;j<12;j++){
     const u=R()
     emit(t+spread*u,a+R(-.096,.12),r+R(-.139,.12),up*R(.41,1.17),
       kick+R(-.22,.81),spin*R(.72,1.21),R(.006,.024),R(.36,1.),j===0)
   }
 }
 // Short spray from the turning trough. Unlike the jets these can
 // glance inwards and fall back through the same dark opening.
 for(let i=0;i<821;i++){
   const t=R(79.957,81.574),a=R(0,tau)
   const lift=.38+.72*pulse(t,80.568,.418)
   const up=lift*R(.72,3.58)*(1.-.46*ease(.292,.925,-cos(a)))
   emit(t,a,R(.751,2.117),up,R(-.314,.874),R(.45,2.08),
     .005+R()**2*.018,R(.21,1.),i%11===0)
 }
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(
   [-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
 g.setIndex([0,1,2,2,1,3])
 for(const [key,data] of Object.entries({birth,speed,fluid}))
   g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),4))
 g.instanceCount=birth.length/4
 const U={age:{value:0},power:{value:0}}
 const mat=new T.ShaderMaterial({
  uniforms:U,side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`
   uniform float age,power;
   attribute vec4 birth,speed,fluid;
   varying vec4 bead;
   varying vec4 coat;
   varying vec2 lightDir;
   void main(){
    float dt=age-birth.y;
    bead=vec4(position.xy,0.,fluid.w);coat=vec4(0.);
    lightDir=position.xy;
    if(dt<=0.||dt>=birth.w||power<=.001){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float t=dt/birth.w;
    float seal=power*smoothstep(.003,.27,power);
    float amp=seal*smoothstep(0.,.031,dt)*smoothstep(0.,.047,birth.w-dt);
    bead.z=t;
    if(fluid.w>.5){
      float radius=.016+(fluid.x+.071)*sqrt(t)+.109*t;
      vec2 spot=birth.xz+position.xy*radius+.017*speed.xz*t;
      vec3 w=vec3(spot.x,.006,spot.y);
      coat=vec4(fluid.y,fluid.z,amp*(1.-t)*smoothstep(60.,422.,cameraPosition.y+855.),0.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(w*1000.,1.);
      return;
    }
    float decay=exp(-speed.w*dt);
    float lag=(1.-decay)/speed.w;
    vec3 pos=birth.xyz;
    pos.xz+=lag*speed.xz;
    pos.y=dt*(speed.y-4.905*dt);
    vec3 v=vec3(speed.x*decay,speed.y-9.81*dt,speed.z*decay);
    vec4 view=modelViewMatrix*vec4(pos*1000.,1.);
    vec3 drift=mat3(modelViewMatrix)*v;
    // Short exposure along the true tangent, including perspective.
    vec2 dv=drift.xy+drift.z*view.xy/max(-view.z,1.);
    float rate=length(dv);
    vec2 forward=rate>.00001?dv/rate:vec2(0.,1.);
    vec2 side=vec2(forward.y,-forward.x);
    float width=fluid.x*(.81+.22*sin(t*3.14159));
    float stretch=min(.77*width,.00232*rate);
    float press=1.-smoothstep(0.,1.37*width,pos.y);
    float tail=width+stretch*(1.-press);
    view.xy+=1000.*(position.x*side*width+position.y*forward*tail);
    lightDir=position.x*side+position.y*forward;
    float fade=smoothstep(0.,width,pos.y);
    coat=vec4(fluid.y,fluid.z,amp*fade,clamp(width*39.,.12,1.));
    gl_Position=projectionMatrix*view;
   }`,
  fragmentShader:`
   varying vec4 bead,coat;
   varying vec2 lightDir;
   float bell(float x){return exp(-x*x);}
   void main(){
    vec2 q=bead.xy;
    float r=length(q),aa=clamp(.58*fwidth(r),.032,.46);
    if(bead.w>.5){
      float a=6.283185*coat.x+bead.z;
      float arc=dot(q,vec2(cos(a),sin(a)));
      float mask=smoothstep(-.42,.71,arc+.19*sin(12.*q.y+4.*q.x));
      float line=bell((r-.73+.061*arc)/(.057+.31*aa));
      float foam=line*mask*coat.z*(1.-smoothstep(.19,.46,aa));
      gl_FragColor=vec4(.178,.446,.692,foam*.72);
      return;
    }
    float alpha=coat.z*(1.-smoothstep(.925-aa,.98,r));
    // A rounded dark interior, not a cyan contour. The narrow
    // blister on the sun side is separate from the blue return.
    vec2 uv=lightDir;
    float edge=1.-sqrt(max(0.,1.-min(1.,r*r)));
    float turn=coat.x*2.6+.44*bead.z;
    vec2 lumen=vec2(.421*cos(turn),.56+.15*sin(turn));
    vec2 rim=uv-lumen;
    float lobe=bell(length(rim)/(.237+.37*aa));
    float scatter=max(0.,.5-.49*uv.y+.124*uv.x);
    float sky=edge*smoothstep(.18,.937,uv.y-.54*uv.x);
    float back=bell((r-.827)/(.084+.51*aa))*smoothstep(.13,.87,uv.x-uv.y);
    vec3 ink=mix(vec3(.007,.012,.029),vec3(.018,.089,.184),scatter*scatter);
    ink+=vec3(.102,.331,.625)*back*coat.y;
    ink+=vec3(.315,.573,.856)*sky*(.19+.57*coat.y);
    ink+=mix(vec3(.714,1.09,1.364),vec3(1.17,.516,.211),smoothstep(.68,.96,coat.x))*lobe*(.19+.83*coat.y);
    gl_FragColor=vec4(ink,alpha*(.627+.288*coat.w));
   }`
 })
 const root=new T.Mesh(g,mat)
 root.position.copy(gate);root.name='Malignant tide';root.frustumCulled=false
 mat.forceSinglePass=true;root.renderOrder=4
 root.move=t=>{
   U.age.value=t-80;U.power.value=lip(t);root.visible=U.power.value>0
 }
 parent.add(root)
 return root
}
