// Heel, arch and digits in the sole basis: +z toward the toe tips.
// The mirrored arch carries the big toe inside on both feet.
import {T,Quilt,vec,profile,tau,sin,cos,ease,mix} from './math.js'
import {material} from './surface.js'
const G=(x,h)=>Math.exp(-x*x/(h*h))
const shell=[
 [-147,1,92,89,-8],[-127,96,147,22,-6],[-86,137,217,0,0],
 [-18,146,237,0,12],[77,137,211,4,19],[149,141,167,1,13],
 [236,173,135,0,2],[311,178,124,0,-2],[356,159,96,6,-10],[389,77,72,17,-69],[410,1,48,46,-111]]
export function giantFoot(foot,m){
 const [width,height,ground,skew]=[1,2,3,4].map(k=>profile(shell.map(q=>[q[0],q[k]])))
 const vessel=new Quilt()
 vessel.patch(96,82,(u,v)=>{
   const a=tau*(u-.5),s=sin(a),c=cos(a)
   const z=mix(-147,410,v)
   const x=width(z)*s+skew(z)
   const arch=45*G(z-84,86)*ease(.12,-.91,s)
   const heel=ground(z)+arch
   const high=height(z)+13*G(z-287,65)*G(s+.41,.37)
   let y=heel+(high-heel)*(.5+.5*Math.sign(c)*Math.pow(Math.abs(c),.709))
   let tendon=0
   for(let i=-2;i<=2;i++){
     const d=x-i*(21+.136*z)-.131*(z-216)
     tendon+=9*G(d,13)*G(z-222,146)
   }
   y+=tendon*ease(.08,.61,c)
   return [vec(x,y,z)]
 },true)
 vessel.mesh(foot,m.bone)
 const claw=material('#382b46',`
   float toeEdge=1.-smoothstep(.011,.089,min(1.-st.x,st.x));
   float grain=noise(vec2(st.x*41.,st.y*3.91));
   vec3 bed=mix(vec3(.098,.051,.147),vec3(.317,.217,.232),smoothstep(.11,.991,st.y));
   col=bed*direct+vec3(.19,.09,.083)*toeEdge+.44*shineEdge+.056*grain;
   col+=key*.38*H((st.x-.283+.09*st.y)/.097)*smoothstep(.011,.48,st.y);
   col*=.357+.643*smoothstep(.02,.174,st.y);
 `)
 for(let i=0;i<5;i++){
   const digit=new Quilt(),nail=new Quilt()
   const root=-131+71*i,tip=493-i*17-3*i*i
   const w=[46,37,36,34,30][i]
   const L=tip-264,axis=t=>root+(i-2)*11*t*t+.04*(i-2)*t
   const thickness=profile([[0,1.09],[.29,1.014],[.44,.94],[.576,.837],[.712,.943],[.847,.86],[.923,.681],[1,.024]])
   const toe=(a,v)=>{
     const z=264+L*v,c=cos(a)
     const y=49-2.1*i-9*v+6*G(v-.431,.116)
     const d=thickness(v)
     const x=axis(v)+sin(a)*w*d
     const joint=2.41*G(v-.524-.021*sin(a),.016)+1.38*G(v-.493,.017)
     return vec(x,Math.max(1.41,y+w*(1.09+.066*G(v-.26,.14))*d*c-joint*ease(.71,1.,c)),z)
   }
   digit.patch(28,36,(u,v)=>[toe(tau*(u-.5),v)],true)
   nail.patch(22,21,(u,v)=>{
     const q=2*u-1
     const t=.634+v*.311+.041*q*q*(1-2*v)
     const a=q*(.654+.13*sin(v*3.14))
     const p=toe(a,t),relief=1.38+3.96*sin(Math.PI*v)
     p.y+=relief*cos(a);p.x+=relief*sin(a);p.z+=8.9*v**3
     return [p]
   },true)
   digit.mesh(foot,m.bone);nail.mesh(foot,claw)
 }
}
