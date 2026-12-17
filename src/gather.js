// The breast pocket takes a compressive load. In a cross section the
// knuckles make a trough, a shallow ridge then a tapered release. The
// stitching at the placket anchors the inner end. Units: jacket mm.
import {ease} from './math.js'
const H=x=>Math.exp(-x*x)
export function compression(p,load){
 if(!(load>0&&p.x>48&&p.z>46))return 0
 const x=p.x-99,y=p.y-390
 const d=Math.hypot(x+.184*y,y*1.13)
 const gate=ease(48,67,p.x)*ease(46,91,p.z)
 return gate*load*(-6.85*H(d/43)+2.24*H((d-63)/14)-1.21*H((y+.66*x)/9)*H((x-63)/48))
}
export const pocketDeflection=`
 if(graspAmount>.0001 && p.x>48. && p.z>46.){
  vec2 c=p.xy-vec2(99.,390.);
  vec2 a=vec2(c.x+.184*c.y,c.y*1.13);
  float d=length(a);
  float w=graspAmount*smoothstep(48.,67.,p.x)*smoothstep(46.,91.,p.z);
  float underG=H(d/43.), ridgeG=H((d-63.)/14.);
  float seamG=H((c.y+.66*c.x)/9.)*H((c.x-63.)/48.);
  float slopeG=(13.7/1849.)*d*underG-(4.48/196.)*(d-63.)*ridgeG;
  n.xy-=w*slopeG*vec2(a.x,a.y*1.13+.184*a.x)/max(.01,d);
  n=normalize(n);
  p.z+=w*(-6.85*underG+2.24*ridgeG-1.21*seamG);
 }
`
export const pocketShade=`
 if(graspAmount>.0001 && local.z>37.){
   vec2 d=local.xy-vec2(99.,390.);
   float bodyShade=H((d.x+6.)/52.)*H((d.y+7.)/61.);
   float stress1=d.y+.66*d.x-3.1*sin(.064*d.x);
   float stress2=d.y-1.13*d.x+7.8*sin(.031*d.x+.36);
   float drawG=H((d.x-67.)/53.)*H(d.y/119.);
   float paperG=H((d.x-51.)/47.)*H(d.y/116.);
   float creaseG=drawG*H(stress1/5.2)+.83*paperG*H(stress2/8.1);
   float rimG=drawG*H((stress1-7.)/6.1)+.59*paperG*H((stress2-12.)/7.1);
   col*=1.-graspAmount*(.413*bodyShade+.266*creaseG);
   col+=vec3(.061,.078,.128)*rimG*graspAmount*soft;
 }
`
