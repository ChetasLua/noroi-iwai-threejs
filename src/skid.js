// Water on the ruined crossing. Distances in metres unless noted; the
// asphalt has its own mirror and receives real-axis tread pairs each frame.
import {T,vec,random,ease,sin,cos,tau} from './math.js'
import {axis,ground} from './eclipse.js'
import {arch,leaf,cog} from './challenge.js'

const down=vec(sin(axis),0,cos(axis))
const boots=85.374,giant=85.435,braking=.31
const entering=4.931*(1-Math.exp(-.889/.062))

// This runs in the asphalt shader after the fracture, not on a decal.
// Keep the wet film in survey space when the camera pans under the soles.
export const skidMark=`
 if(time>${boots} && time<87. && heat>.5){
   vec2 slide=vec2(${down.x},${down.z});
   vec2 rightward=vec2(slide.y,-slide.x);
   float mm=clamp(.43*max(length(dFdx(p)),length(dFdy(p))),.003,.048);
   for(int k=0;k<8;k++){
     vec4 plant=shadows[k];
     if(plant.w<1.5 || plant.z<=0.) continue;
     bool giant=plant.w>2.5;
     float since=time-(giant?${giant}:${boots});
     vec2 rel=p-plant.xy;
     if(since<=0. || dot(rel,rel)>(giant?4.41:1.)) continue;
     vec2 along=tread[k].xy;
     vec2 lateral=vec2(along.y,-along.x);
     float roll=giant?0.:tread[k].w;
     float s=(giant?-1.:1.)*sign(dot(along,rightward));
     vec2 foot=vec2(dot(rel,lateral)*s,dot(rel,along));
     vec2 moveIn=vec2(dot(slide,lateral)*s,dot(slide,along));
     float clock=min(since,${braking});
     float advance=giant?${entering}*clock*(1.-.5*clock/${braking}):0.;
     float speed=giant?1.-clock/${braking}:0.;
     float force=smoothstep(0.,.009,since);
     float ringOut=exp(-5.2*since), rollOut=exp(-2.76*since);
     float scale=giant?1.:.51;
     float len=giant?.288:.128-.065*roll;
     float wid=giant?.143:.063-.014*roll;
     foot.y-=giant?.021:.009*roll;
     // Decompose the swept area along the metric normal to the sole.
     // The oncoming +Z heel, not the trailing toes, piles up the film.
     vec2 aspect=vec2(1.,wid/len);
     vec2 slideLocal=moveIn*aspect;
     float back=clamp(-dot(foot*aspect,slideLocal)/max(.033,dot(slideLocal,slideLocal)),0.,advance);
     vec2 swept=foot+moveIn*back;
     float heel=1.-smoothstep(-.13,.09,foot.y);
     float ball=smoothstep(-.025,.121,foot.y);
     float contour=giant?.014*heel-.026*ball+.012*ball*clamp(foot.x/.14,-1.,1.):0.;
     float edge=length(foot*aspect)-wid+contour;
     float scuff=length(swept*aspect)-wid;
     float stone=n(p*17.41+2.71*crust);
     float nick=scale*(.044*(stone-.5)+.021*(crust-.5)+.013*(wet-.7));
     float shoulder=scuff+nick;
     float gap=edge+nick;
     vec2 outflow=rel/max(.018,length(rel));
     float bow=.19+.81*smoothstep(-.47,.88,dot(outflow,slide));
     float drive=ringOut+.74*speed*bow;
     float aa=mm+.007*scale;
     float patchy=smoothstep(.129,.811,.74*stone+.26*crust);
     float bed=1.-smoothstep(-.029*scale-aa,.019*scale+aa,shoulder);
     float trail=smoothstep(.012,.108,back);
     float alongCut=dot(rel,rightward);
     float vein=n(vec2(67.5*alongCut,3.47*dot(p,slide)));
     float channel=trail*bed*(.237+.7*vein);
     float contact=1.-smoothstep(-.029*scale-aa,.069*scale+aa,edge);
     float ret=H((shoulder-.014*scale)/(.027*scale+aa));
     float groove=H((shoulder+.012*scale)/(.015*scale+aa));
     float waveDist=scale*(.026+.197*(1.-exp(-18.*since))+.043*speed*bow);
     float face=H((gap-waveDist)/(.024*scale+aa));
     float trough=H((gap-waveDist+.039*scale)/(.048*scale+aa));
     float breakLip=H((gap-.029*scale)/(.014*scale+aa));
     float drain=H((gap-.122*scale)/(.119*scale+aa));
     // A grazing crest has specular islands, not a glowing white seam.
     // Keep the roughness field locked to the same stones as it recedes.
     float ridges=n(vec2(dot(p,slide)*11.67,dot(p,rightward)*4.58));
     float facet=giant?.24+.88*smoothstep(.314,.696,.77*ridges+.23*stone):1.;
     float crest=facet*(.49+.88*patchy)*(.28*ret+face*drive+.33*breakLip);
     float push=drive*(face-.75*trough)+.55*ret*trail+.21*channel;
     vec3 normal=viewMatrix[0].xyz*outflow.x+viewMatrix[2].xyz*outflow.y;
     vec2 offset=vec2(-.007*normal.x,.021*normal.z-.011*normal.y);
     vec3 reflected=texture2D(reflection,clamp(q+offset*push,.001,.999)).rgb;
     float glaze=.39*crest+.18*drain*rollOut+.19*channel;
     vec3 shade=c*(1.-.44*bed-.21*groove-.27*channel-.26*trough*drive);
     shade=mix(shade,reflected*vec3(.77,.79,.91),min(.78,glaze));
     // atmosphere() adds its own street-wide orange term after occlusion.
     // Suppress just the blocked fraction; keep a cold sky reflection on
     // the curved lip opposite the orange shopfront.
     float block=.76*contact+.24*bed+.31*channel+.15*drain*rollOut;
     shade-=vec3(.212,.069,.012)*block/max(.45,occlusion);
     vec3 fireSide=mix(vec3(.28,.403,.601),vec3(1.06,.519,.233),
                       smoothstep(.12,.81,.43*stone+.31*dot(outflow,slide)+.36*wet));
     shade+=fireSide*(crest*(.26+.79*patchy)+.25*trail*ret*vein);
     shade+=vec3(.119,.151,.191)*drain*rollOut*patchy;
     c=mix(c,shade,force);
   }
 }
`

// Survey the pressure strip, not the leg or hip. At contact the guardian's
// pivots move with the braking root; the rolling boots move around the toe.
const up=vec(0,1,0)
function release(t,i,isGiant,heel,a){
 const side=i?1:-1
 let centre,yaw,dx,dz,carry
 if(isGiant){
   const pose=arch(t)
   centre=vec(side*661,-3770,i?202:-246).applyAxisAngle(up,pose.turn)
     .add(vec(pose.x,pose.y,pose.z))
   yaw=pose.turn+.38*side
   const toe=ease(-.58,.73,cos(a))
   dx=sin(a)*(.144+.038*toe)
   dz=.152+.285*cos(a)-.046*toe*sin(a)
   const before=arch(t-.0001),after=arch(t+.0001)
   carry=vec(after.x-before.x,0,after.z-before.z).multiplyScalar(5)
 }else{
   const {at,dir,tilt}=leaf(t,i,cog(t))
   centre=at.clone()
   yaw=dir
   const frontier=.115+.029*ease(.132,.37,tilt)
   dx=(heel?.055:.061)*sin(a)
   dz=(heel?-.037:frontier)+.047*cos(a)
   // The boots are rolling about live tread points, not sliding.
   carry=vec()
 }
 const point=centre.multiplyScalar(.001)
   .add(vec(dx*side,0,dz).applyAxisAngle(up,yaw))
 point.y=0
 const normal=vec(sin(a)*side,0,cos(a)).applyAxisAngle(up,yaw)
 return {point,normal,carry}
}

function spray(){
 const rng=random(53072),origin=[],velocity=[],layer=[]
 const halfG=4.905
 function write(t,where,speed,duration,drag,size,tint,kind,id){
   origin.push(where.x,t-85,where.z,duration)
   velocity.push(speed.x,speed.y,speed.z,drag)
   layer.push(size,tint,kind,id)
 }
 // Fine tips of the pressure jet decelerate vertically as well. Solve
 // y(t)=0 after the apex so each secondary ring uses its real flight.
 function tipTime(speed,k){
   const terminal=9.81/k
   let low=Math.log1p(speed/terminal)/k,high=(speed+terminal)/9.81
   for(let j=0;j<30;j++){
     const t=(low+high)*.5
     const y=(speed+terminal)*(-Math.expm1(-k*t)/k)-terminal*t
     if(y>0)low=t
     else high=t
   }
   return (low+high)*.5
 }
 function eject(t,at,v,size,returns,id,fine){
   const drag=3.7+3.3*ease(.021,.003,size)
   const flight=fine?tipTime(v.y,2.2*drag):v.y/halfG,tint=rng()
   write(t,at,v,flight,drag,size,tint,fine?-1:0,id)
   if(returns){
     const spot=at.clone().addScaledVector(v,-Math.expm1(-drag*flight)/drag)
     write(t+flight,spot,v,rng(.143,.327),drag,rng(.048,.115),tint,1,id)
   }
 }
 for(const isGiant of [false,true])for(let i=0;i<2;i++){
   const begin=isGiant?giant:boots,id=(isGiant?2:0)+i
   // Two fixed pressure impulses enter the water as the sole loads.
   for(const heel of [false,true]){
     const onset=isGiant?begin:begin+(heel?(i?.296:.121):0.)
     const {point,normal}=release(onset,i,isGiant,heel,heel?Math.PI:0)
     write(onset,point,normal,isGiant?.732:.513,0,isGiant?.576:.329,rng(),2,id)
   }
   // Each packet is a narrow fan, with surface tension allowing larger
   // drops to follow the tip before the attached film pinches off.
   const impact=isGiant?32:17,brake=isGiant?41:9
   for(let k=0;k<impact+brake;k++){
     const late=k>=impact,heel=late&&!isGiant
     const u=late?(k-impact+rng())/brake:0
     const onset=late?(isGiant?.013+.287*u:(i?.291:.118)+.038*u)
                   :rng()**2*(isGiant?.023:.036)
     const finger=isGiant&&!late&&(5*k+3*i)%7<2
     const t0=begin+onset*(finger?.21:1.)
     const angle=late?(isGiant?Math.PI+rng(-1.42,1.42):Math.PI+rng(-1.31,1.31))
                     :k*2.39996323+.759*i+rng(-.21,.22)
     // On a rolling forefoot water vents to the sides and forward.
     // A full 360° fan would shoot backwards through the tread.
     const launch=isGiant||late?angle:Math.asin(sin(angle))
     const strength=late?(isGiant?.87-.68*u:.54):1
     const speed=rng(1.47,isGiant?6.13:3.1)*strength
     const leap=(isGiant?rng(.84,3.28):rng(.59,2.31))*strength
     const wide=(isGiant?rng(.008,.021):rng(.006,.013))
     const span=late?rng(.014,.039):rng(.009,.024)
     const count=isGiant?10:7,load=rng(.64,.97)
     for(let j=0;j<count;j++){
       const f=j/(count-1),t=t0+span*f
       const a=launch+rng(-.129,.129)*(.39+.61*f)
       const {point,normal,carry}=release(t,i,isGiant,heel,a)
       const fine=finger&&j<4
       const fingerTip=fine?1.-.25*j:0.
       const wave=speed*(1.-.68*f)*rng(.87,1.1)+2.9*fingerTip
       // Keep leading ejecta ahead of the closing heel. The wet sheet
       // carries the sole velocity until it tears, so the slowest beads
       // need extra forward displacement to offset aerodynamic loss.
       const drive=normal.dot(carry)
       const match=drive>0?Math.max(load,1.32-wave/drive):load
       const v=normal.multiplyScalar(wave).addScaledVector(carry,match)
       v.y=leap*(1.-.68*f)*rng(.84,1.091)+fingerTip*(4.1+1.63*sin(1.31*k+5*i))
       const size=wide*(.61+.34*sin(f*2.81))*rng(.54,1.18)+.0023*fingerTip
       eject(t,point,v,size,j===2,id,fine)
     }
   }
 }
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, -1,1,0, 1,1,0],3))
 g.setIndex([0,1,2,2,1,3])
 for(const [key,values] of Object.entries({origin,velocity,layer}))
   g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(values),4))
 g.instanceCount=origin.length/4
 return g
}

export function skidding(scene){
 const clock={value:0}
 const m=new T.ShaderMaterial({
   uniforms:{clock},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`
    uniform float clock;
    attribute vec4 origin,velocity,layer;
    varying vec4 flow;
    varying vec2 uvDrop,light;
    void main(){
      float age=clock-origin.y;
      uvDrop=position.xy;
      light=position.xy;
      flow=vec4(0.);
      if(age<=0. || age>=origin.w){
        gl_Position=vec4(2.,2.,2.,1.);
        return;
      }
      float life=age/origin.w;
      float gate=smoothstep(0.,.0035,age)*smoothstep(0.,.019,origin.w-age);
      flow=vec4(layer.y,life,layer.z,gate);
      if(layer.z>.5){
        float radius=layer.x*(.12+.78*sqrt(life)+.35*life);
        vec2 w=origin.xz+position.xy*radius;
        flow.w*=smoothstep(34.,355.,cameraPosition.y+855.)*(1.-life);
        vec3 pos=vec3(w.x,.004,w.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos*1000.,1.);
        return;
      }
      float decay=exp(-velocity.w*age);
      vec2 plane=origin.xz+velocity.xz*((1.-decay)/velocity.w);
      float y=age*(velocity.y-4.905*age);
      float vertical=velocity.y-9.81*age;
      if(layer.z<-.5){
        float k=2.2*velocity.w;
        float terminal=9.81/k;
        float lag=exp(-k*age);
        y=(velocity.y+terminal)*(1.-lag)/k-terminal*age;
        vertical=(velocity.y+terminal)*lag-terminal;
      }
      vec4 view=modelViewMatrix*vec4(1000.*vec3(plane.x,y,plane.y),1.);
      vec3 dv=mat3(modelViewMatrix)*vec3(velocity.x*decay,vertical,velocity.z*decay);
      vec2 axis=dv.xy+view.xy*dv.z/max(1.,-view.z);
      float rate=length(axis);
      vec2 tangent=rate>.00001?axis/rate:vec2(0.,1.);
      vec2 side=vec2(tangent.y,-tangent.x);
      float width=layer.x*(.78+.17*sin(life*4.2));
      float drag=min(rate*.0032,2.61*width)*exp(-8.*age);
      float tail=width+drag;
      float bind=smoothstep(.0,1.3*width,y);
      light=position.x*side+position.y*tangent;
      vec2 delta=position.x*side*width+position.y*tangent*tail;
      // At release the bead is still flattened into an adherent skirt.
      delta.y*=.38+.62*bind;
      view.xy+=delta*1000.;
      flow.w*=.56+.44*bind;
      gl_Position=projectionMatrix*view;
    }`,
   fragmentShader:`
    varying vec4 flow;
    varying vec2 uvDrop,light;
    float bell(float x){return exp(-x*x);}
    void main(){
      float r=length(uvDrop),age=flow.y,seed=flow.x;
      float aa=clamp(.49*fwidth(r),.019,.48);
      if(flow.z>.5){
        float heading=seed*6.283185+.38*age;
        float along=dot(uvDrop,vec2(cos(heading),sin(heading)));
        float eddy=sin(7.7*uvDrop.x+3.4*uvDrop.y+heading)
                   +.6*cos(9.1*uvDrop.y-3.8*uvDrop.x+heading);
        float signedR=r-.77+.037*eddy+.061*along;
        float front=bell(signedR/(.031+aa));
        float trough=bell((signedR+.061)/(.046+aa));
        float ring=front+.31*bell((signedR+.149)/(.018+aa));
        float broken=smoothstep(-.59,.47,along+.39*eddy);
        float visible=flow.w*(1.-smoothstep(.11,.34,aa));
        vec3 glint=mix(vec3(.37,.511,.779),vec3(1.06,.61,.329),
                        smoothstep(-.28,.71,along));
        vec3 col=mix(vec3(.071,.054,.086),glint,min(1.,ring*broken));
        float a=(.49*ring+.17*trough)*visible*(.22+.78*broken);
        gl_FragColor=vec4(col,a*(flow.z>1.5?1.:.68));
        return;
      }
      float mask=1.-smoothstep(.953-aa,1.,r);
      vec2 spec=light-vec2(.62*seed-.31,.48+.094*sin(7.*seed+age));
      float glint=bell(length(spec)/(.26+.59*aa));
      float rim=bell((r-.767)/(.134+.41*aa))*smoothstep(-.26,.79,light.x-light.y);
      float front=smoothstep(-.4,.48,light.y-.38*light.x);
      vec3 ink=mix(vec3(.039,.033,.078),vec3(.315,.443,.638),front);
      vec3 flame=mix(vec3(1.24,.64,.239),vec3(1.01,1.13,1.25),seed);
      ink+=flame*(.384*rim+.89*glint)+vec3(.18,.126,.089)*(1.-age);
      gl_FragColor=vec4(ink,mask*flow.w*(.66+.18*seed));
    }`
 })
 m.forceSinglePass=true
 const root=new T.Mesh(spray(),m)
 root.position.y=ground;root.name='Water • loaded tread and brake'
 root.visible=false;root.frustumCulled=false;root.renderOrder=4
 const events=root.geometry.attributes.origin
 let last=0
 for(let i=0;i<events.count;i++)last=Math.max(last,events.getY(i)+events.getW(i))
 root.move=t=>{
   clock.value=t-85
   root.visible=t>boots&&clock.value<last
 }
 scene.add(root)
 return root
}

