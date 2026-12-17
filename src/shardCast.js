import {T,vec,PI,sin,cos,tau,mix,ease,pulse,point} from './math.js'
import {handheld,impact,shake} from './motion.js'
import {tween} from './kata.js'
import {blue} from './effects.js'
import {sun,light} from './surface.js'

// Single uninterrupted wrist stroke. The little inflection on each release
// is audible in score.py, rather than an unrelated sine wave on the arm.
export const releaseAt=i=>38.118+.081*i
// Measured launch guides (node check/castQA.mjs --guides). Each is a
// world-space point in mm. The last few cm before release let the moving
// index seat the floating orbit on a reproducible launch line.
export const points=[[-391,619,-38],[-412,634,117],[-385,630,389],[-243,571,636],[-44,481,761],[89,396,793]]
function ribbons(parent){
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:`
    attribute vec2 fade;
    varying vec3 v;
    void main(){
     v=vec3(fade,uv.y);
     gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec3 v;
    void main(){
     float line=v.z-.5,focus=exp(-132.*line*line);
     float fire=exp(-16.*line*line);
     float weight=pow(max(0.,1.-v.x),1.32)*v.y;
     gl_FragColor=vec4(vec3(.016,.46,.86)*fire+vec3(.31,.63,.79)*focus,weight);
    }`})
 const geo=new T.PlaneGeometry(1,1,24,1)
 const {position:pos}=geo.attributes
 const fade=new T.BufferAttribute(new Float32Array(pos.count*2),2)
 geo.setAttribute('fade',fade)
 const wire=new T.Mesh(geo,mat)
 wire.frustumCulled=false
 wire.renderOrder=1
 parent.add(wire)
 return {pos,fade,wire}
}
function castSix(t,origin,gems){
 const spin=q=>2.92*(q-38.118)+.057*sin((q-37.952)*7.36)
 for(const [i,gem] of gems.talismans.entries()){
   const at=releaseAt(i),dt=t-at
   const drift=Math.max(0,dt)
   const tether=origin.clone().lerp(vec(...points[i]),ease(-.022,0,dt))
   const phase=tau*(i/6+.043)+spin(Math.min(t,at))
   const R=124-28*(i===5?1:0)*ease(38.35,38.496,t)+15*sin(2.62*i+.41)+3.7*sin(10.11*Math.min(t,at))
   const h=sin(phase),x=cos(phase)
   const hinge=vec(R*x,99*h-7,87-76*h+24*x).add(tether)
   gem.position.copy(hinge)
   const speed=7270-343*i
   gem.position.add(vec((1441+673*x-257*i)*drift,(508+644*h-4905*drift)*drift,speed*drift))
   const aim=ease(-.052,.091,dt)
   gem.rotation.set(.081-.222*h-1.74*aim,.31+.385*h+.711*drift,phase-.263+.14*sin(4.27*t+i)+2.6*drift,'ZYX')
   gem.scale.setScalar((.566+.033*i+.038*cos(t*8.761+i))*(1+.087*pulse(t,at,.049)))
   gem.visible=dt<.192
   const {pos,fade,wire}=gem.userData.wake??=ribbons(gems.marks)
   wire.visible=gem.visible
   if(!wire.visible)continue
   const surge=ease(-.081,0,dt)
   const vx=1441+673*x-257*i,vy=508+644*h
   for(let j=0;j<=24;j++){
      const u=j/24,b=dt-u*(.082+.09*(1-surge)),lag=Math.max(0,b)
      const angle=phase+Math.min(0,b-Math.min(0,dt))*3.8
      const offset=.614*sin(11*u+17.4*t+4*i)*Math.sin(Math.PI*u)
      const len=R+offset*(4.7+6*surge)
      const A=vec(len*cos(angle)+vx*lag,99*sin(angle)-7+(vy-4905*lag)*lag,
               87-76*sin(angle)+24*cos(angle)+speed*lag).add(tether)
      const w=(3.16+6*surge+2.5*sin(2.3*i+4*u))*(1-.716*u)
      const outer=vec(w*cos(angle),w*sin(angle),0)
      for(let k=0;k<=1;k++){
        const p=A.clone().addScaledVector(outer,2*k-1),idx=j+25*k
        pos.setXYZ(idx,p.x,p.y,p.z);fade.setXY(idx,u,(.38+.462*surge)*ease(.188,.126,dt))
      }
   }
   pos.needsUpdate=fade.needsUpdate=true
 }
}
export function casting(t,d){
 const {crew,actor,lens,beam,mix:post}=d
 const load=ease(37.726,38.048,t),swing=ease(38.095,38.557,t),finish=ease(38.437,38.691,t)
 const swingArc=sin(PI*swing)
 let pressure=0,curl=0
 for(let i=0;i<6;i++){
    const at=releaseAt(i)
    pressure+=pulse(t,at,.023)
    curl+=pulse(t,at+.012,.022)-.59*pulse(t,at+.047,.018)
 }
 const p=tween('wave','push',swing)
 p[0][0]=337+41*load-151*swing+52*swingArc
 p[0][1]=382-84*load+115*swing
 p[0][2]=83+121*swing
 p[0][3]=296+33*load-219*swing+62*swingArc
 p[0][4]=581-49*load+37*swing+53*swingArc-71*finish+2.9*curl
 p[0][5]=158-33*load+376*swing+68*swingArc+1.8*pressure
 // The other shoulder rolls back to counterbalance the outstretched arm.
 // The returning hand passes outside the jacket hem, not inside it.
 p[1][3]+=108*swing+54*(1-swing)
 p[1][0]+=47*swing+39*(1-swing)
 const w=[.142-.202*load+1.52*swing+.105*finish+.023*curl,-.412+.286*load+.091*swing,.233-.351*load-.58*swing]
 const n=actor('nobara',[0,-79-23*load+11*swing,-17+42*swing],p,
  {anger:.584-.115*load+.264*swing,wind:1.49+.536*swingArc,
    joy:.39+.287*load-.479*swing,mouth:.21*swingArc+.354*finish,
    fire:.131,shut:.111+.39*pulse(t,37.839,.039)+.097*swing,roll:-.129+.073*swing,
    x:-1.327+2.169*ease(37.949,38.106,t),y:-.57+.273*swing},
  {lean:-.052+.138*swing,twist:-.179-.149*load+.603*swing,
   turn:.037+.212*load-.238*swing,nod:.169-.118*load+.117*finish,
   bank:.057+.055*swing,hands:[3,0],wrists:[w,null],
   clavicles:[vec(0,17+13*swing,15+33*swing),vec(0,-4,-17*swing)]})
 const h=n.guides[0].palm
 h.node.rotateY(-1.083*ease(.109,.972,swing))
 const tip=h.node.localToWorld(h.pad(0,96,0))
 const guide=tip.clone().add(vec(-8,34-74*swing,14+79*swing))
 const origin=point(n.root,-179+185*swing,-46-43*swing,109+91*swing)
 light('#ffe1cf','#95a9ef','#9fedff',.896,-.712,.61,.394)
 // Shoulder rig: settles in on the load, whips with the throw.
 const op=handheld(t,24,1.5),whip=impact(38.118,t,.06,.4)
 lens(origin,1284-218*load+323*swing-40*whip,.218-.324*swing+op.az-.012*whip,-.058-.077*swing+op.alt,-.038-.074*swing+op.roll-.016*whip,1.2*pressure+shake(t,[[38.118,5]],.12))
 if(d.air){d.air.density=.146;d.air.alpha=.381}
 post.aperture=.91-.594*swing
 post.streak=.027+.163*swingArc;post.expose=.047*ease(.936,1,swing)
 post.bloom=.367
 crew.omens.release(t,guide,1,0)
 crew.shardTime={time:t,tip,cue:points.findIndex((_,i)=>t>=releaseAt(i)&&t<releaseAt(i)+1/60)}
 if(crew.omens.talismans)castSix(t,guide,crew.omens)
 sun.magnet.value.copy(guide);sun.nova.value.copy(blue).multiplyScalar(.104+.077*pressure)
 beam(guide,.146+.061*pressure,blue)
 return {n,tip,guide}
}
