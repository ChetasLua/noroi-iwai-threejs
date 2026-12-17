// Structural transition from a shaved temple into the lifted locks.
// Each guard has its own end in skin, curve and taper. This is the very
// short crop (4–17 mm), not a second layer of the long, simulated groom.
import {vec,Quilt,PI,sin,cos,abs,ease,random,mix} from './math.js'
import {material} from './surface.js'
export function scalpPoint(a,t=0){
 const b=abs(a)
 const seam=57-43*ease(.55,1.34,b)-61*ease(1.55,2.9,b)+1.52*sin(a*16)+.725*sin(a*23.1+1.35)
 const cut=seam+6.4*ease(.01,.44,b)*(1-ease(.58,1.22,b))
 const k=Math.asin((cut-13)/108),q=k+(PI*.5-.001-k)*t
 const top=cos(q)
 return vec(79*sin(a)*top,13+108*sin(q),-10+(94+14*ease(1.3,2.1,b))*cos(a)*top)
}
export function cinders(root,depth){
 const brush=new Quilt(),R=random(7649)
 const down=material('#372033',`
  float u=D.x,liftF=D.y,j=D.z;
  float fibre=noise(vec2(7.1*u+131.*j,1.6*liftF+14.*j));
  float ridges=noise(vec2(u*2.31+37.*j,liftF*.74));
  float gloss=H((liftF-.667+.083*j-.112*u)/.19)*ridges;
  float stroke=.477+.203*ridges+.087*fibre+.203*j;
  float towards=.26+.29*soft+.121*H((local.x-19.)/26.);
  vec3 bed=mix(fill*vec3(.263,.135,.196),key*vec3(.471,.241,.245),towards);
  vec3 tip=mix(vec3(.347,.159,.23)*fill,vec3(.741,.386,.393)*key,towards);
  float spread=smoothstep(.19,1.,liftF+(.47*j-.28));
  col=mix(bed,tip,spread)*stroke+key*.031*gloss*facing+rim*.017*edge;
  col*=.79+.21*smoothstep(.02,.58,liftF);
 `,{defs:{TAGGED:1}})
 for(let i=0;i<98;i++){
   const a=(i+.5+R(-.38,.38))*.0248-1.215
   const hand=Math.sign(a),s=R(-.16,.15)+.37*a
   const len=R(8,14)*(1-.32*abs(a)),edge=R(-1.24,.69)
   const lift=R(.71,1.92)
   for(let j=0,n=Math.round(R(2.1,5.81));j<n;j++){
     const central=j===0
     const pt=scalpPoint(a+R(-.021,.021)),shade=R()
     const y=pt.y+edge+R(-.79,1.31)
     const bend=s+R(-.23,.23),length=len*R(.73,1.21)
     const w=central?R(.406,.753):R(.093,.263),h=R(-.73,.8)
     const z0=depth(pt.x,y)+R(-.52,.42)
     const z1=Math.max(z0+1.4,pt.z)+lift+R(-.3,.32)-2.1*abs(a)
     brush.patch(central?3:1,7,(u,t)=>{
       const x=(2*u-1)*w*(.011+Math.pow(sin(t*PI),.681))
       const drift=t*length*bend+(.41*hand+h)*sin(PI*t)
       const z=mix(z0,z1,ease(0,.784,t))+.7*sin(PI*t)-4.26*t**4
       return [vec(pt.x+x+drift,y+t*length-x*bend,z-a*x+.12*sin(u*PI)),[u,t,shade,a]]
     })
   }
 }
 const crop=brush.mesh(root,down)
 crop.name='Ember · lifted guard hairs'
 crop.visible=false
 return time=>{crop.visible=(time>=72&&time<81)||(time>=96.711&&time<97.458)}
}

