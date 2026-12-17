// Local, compliant response centred on the *measured* receiving patch.
// The first 14 ms are the contact window (max load at 17.5 ms).
// A lower ring of returning tissue and a damped rebound follow the fist.
import {ease} from './math.js'
const pulses=[
 [42,-.71,-35.37,89.84,1.98],
 [43.5,-12.01,-66.94,69.86,2.27],
 [47.25,9.82,-96.71,66.9,2.66],
 [93,-31.521,-66.649,60.973,2.39],
 [93.375,21.254,-58.335,67.161,2.11],
 [93.75,-.688,-104.471,65.764,2.11],
 [94.125,60.06,-25.42,44.55,2.54]
]
export function squeeze(v,t){
 v.w=0
 for(const [beat,x,y,z,travel] of pulses){
   const dt=t-beat
   if(dt<=0||dt>=.141)continue
   const age=dt/.0175
   const load=age<=1?age*(2-age):
     1-ease(.0175,.063,dt)-.156*ease(.044,.068,dt)*(1-ease(.071,.118,dt))
   v.set(x,y,z,travel*load)
   break
 }
}
export function morphPatch(p,c){
 if(c.w===0||p.z<=25)return p
 const x=p.x-c.x,y=p.y-c.y,z=p.z-c.z
 const r2=x*x+y*y+z*z
 const d=Math.exp(-r2/441)*c.w*ease(25,52,p.z)
 p.z-=d*(1-.00107*r2);p.y+=d*(.267+y*.026);p.x+=d*x*.023
 return p
}
export const socket= `
 #ifdef CURSE
 uniform vec4 socketF;
 #endif
`
export const press=`
 #ifdef CURSE
 if(socketF.w!=0.){
   vec3 patchF=p-socketF.xyz;
   float rrF=dot(patchF,patchF);
   float forceF=exp(-rrF/441.)*socketF.w*smoothstep(25.,52.,p.z);
   p.z-=forceF*(1.-.00107*rrF);
   p.y+=forceF*(.267+patchF.y*.026);
   p.x+=forceF*patchF.x*.023;
 }
 #endif
`
