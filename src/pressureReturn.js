// Ground wash uses the same coordinates as the particle emitter.
// All distances in metres. Never animate the noise with the front:
// the exposed stone has to hold its position across the travelling film.
import {sparks,closing} from './sheet.js'
export const breaks=`
 if(((time>=94.125 && time<96.)||(time>=97.458 && time<99.)) && heat>.5){
   float aaS=max(.001,.71*length(fwidth(p)));
   float wetS=smoothstep(.19,.83,wet+.151*crust);
   float speckS=n(vec2(p.x*51.+p.y*8.46,p.y*35.));
   float cutS=.031*(speckS-.5)+.062*(crust-.5);
   float fireS=max(0.,.78+.69*speckS-.61*crust);
   float bruiseS=0.,paintS=0.;
   vec2 swirlS=vec2(0.);
   ${sparks.concat(closing).map(([start,x,z,force,wind,r])=>`
   {
     float dt=time-${start};
     if(dt>0. && dt<.714){
       vec2 rel=p-vec2(${x*.001},${z*.001});
       vec2 axis=vec2(rel.x-.000055*${wind}.0*dt,rel.y*1.043);
       float u=length(axis);
       float gain=${force}*smoothstep(.0,.037,dt)*(1.-smoothstep(.061,.704,dt));
       float D=u-${r*.001}-.879*pow(dt,.898)+cutS;
       float width=.0078+.028*dt+aaS;
       float ridge=H(D/width)+.59*H((D+.059)/(width*.72));
       float slash=H((D-.019)/(width*1.34));
       float foil=H((D+.026)/(width*.81));
       float melt=H(u/.301)*gain;
       bruiseS+=gain*(.35*slash+.24*foil)+.307*melt;
       paintS+=gain*ridge;
       swirlS+=(slash-foil)*axis/max(.024,u)*gain;
     }
   }`).join('')}
   float leakS=H((p.y+.081)/.688)*H((p.x-1.06)/.79);
   float dtS=time-94.125;
   float fieldS=smoothstep(0.,.032,dtS)*(1.-smoothstep(.081,.703,dtS));
   c=mix(c,texture2D(reflection,q+.039*swirlS).rgb,.414*wetS*clamp(length(swirlS),0.,1.));
   c*=1.-min(.673,bruiseS)*(.46+.42*wetS);
   c+=vec3(.83,.499,.305)*paintS*(.21+.57*wetS)*fireS;
   c+=vec3(.731,.012,.059)*fieldS*leakS*(.211+.43*wetS)*fireS;
   if(time>=98.25){
      // The aerial wave runs down 1.02 m before it can sweep the road.
      vec2 middle=p-vec2(.002,.0385);
      float pathP=sqrt(1.04+dot(middle,middle));
      float dtP=time-98.25;
      float waveP=12.5*dtP-1.21*dtP*dtP;
      float frontP=pathP-waveP+.092*(crust-.561)+.029*(speckS-.48);
      float ridgeP=H(frontP/.086)+.48*H((frontP+.121)/.024);
      float ringP=H((frontP+.271)/.146);
      float pressureP=H((frontP+.511)/.516);
      float sheenP=H((p.x+.024*speckS-.01)/(.142+.237*dtP));
      vec3 glowP=mix(vec3(.32,.038,.061),vec3(1.24,.619,.247),fireS);
      c=mix(c,texture2D(reflection,q+.069*middle/pathP*(ridgeP-.56*ringP)).rgb,.66*wetS*pressureP);
      c*=1.-(.56-.24*crust)*pressureP-.167*ringP;
      c+=glowP*(ridgeP+.17*ringP)*(.367+.29*wetS+.283*speckS);
      c+=vec3(1.01,.089,.057)*sheenP*H((dtP-.154)/.138)*(.39+.42*wetS)*fireS;
   }
   if(time>95.224&&time<96.){
     vec2 rel=p-vec2(2.972,-.342);
     float handS=smoothstep(95.319,95.409,time)*(1.-smoothstep(95.518,95.651,time));
     float heelS=length((rel-vec2(.117,.012))*vec2(6.4,9.6));
     float tipsS=length(rel*vec2(14.,13.));
     float touchS=H(tipsS)+.41*H(heelS);
     occlusion*=1.-min(.87,.733*handS*touchS);
   }
 }
`

