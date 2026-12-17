// Approximate soft shadowing from the articulated head on the moving neck.
// Ellipsoids for cheek, jaw and chin are measured in the very same space
// as the eye rig. The occluders do not follow a screen-space ramp.
import {T} from './math.js'
const field=`
uniform mat4 headInv;
vec2 coverageN(vec3 start,vec3 ray,vec3 radius,vec3 center){
 vec3 p=(start-center)/radius;
 vec3 d=ray/radius;
 float t=max(0.,-dot(p,d)/max(.00000001,dot(d,d)));
 float disc=length(p+d*t);
 float spread=.027+t*.0021;
 return vec2((1.-smoothstep(1.-spread,1.+spread,disc))*smoothstep(0.,8.,t),
   1.-smoothstep(.889,1.281,length(p)));
}
`
export const jawOcclusion=`
 vec3 jawP=(headInv*vec4(world,1.)).xyz;
 vec3 towardsN=normalize((headInv*vec4(L,0.)).xyz);
 vec2 coverage=coverageN(jawP,towardsN,vec3(69.,65.,75.),vec3(0.,-13.,-2.));
 coverage=max(coverage,coverageN(jawP,towardsN,vec3(58.,39.,56.),vec3(0.,-47.,13.)));
 coverage=max(coverage,coverageN(jawP,towardsN,vec3(36.,23.,38.),vec3(0.,-79.,35.)));
 if(clock>=72.&&clock<81.){
    vec2 hookN=coverageN(jawP,towardsN,vec3(29.,25.,39.),vec3(0.,-86.,36.));
    coverage=max(coverage,hookN);
    float castN=H((jawP.y+105.-.131*jawP.x+.0029*jawP.x*jawP.x)/10.96);
    float cornerN=H((jawP.x+8.14)/31.72);
    col*=1.-vec3(.334,.411,.428)*castN*cornerN;
    col+=vec3(.169,.056,.031)*H((p.x-7.9+.173*(p.y-628.))/6.62)*H((p.y-612.)/18.);
 }
 vec3 coolN=mix(vec3(.79,.593,.634),vec3(.486,.306,.431),coverage.x);
 vec3 throatTint=mix(col*coolN,base*(fill*.413+rim*.063),.261+.224*coverage.x);
 col=mix(col,throatTint,.823*coverage.x);
 col*=1.-vec3(.203,.268,.197)*coverage.y;
 col+=base*vec3(.096,.013,.023)*coverage.x*(1.-coverage.y)*H((p.y-626.)/21.);
`
export function followHead(shaft,head){
 const map=new T.Matrix4()
 shaft.material.uniforms.headInv={value:map}
 shaft.material.fragmentShader=field+shaft.material.fragmentShader
 shaft.onBeforeRender=()=>{map.copy(head.matrixWorld).invert()}
}
