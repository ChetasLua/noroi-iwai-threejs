// Add a small, continuous facial rig to the actor's own materials, not the
// renderer. Distances are in head-local millimetres. A shared closure function
// is important: an eyelash or iris using a different blink will float.
import {socket,press} from './compression.js'
const channels=socket+`
 uniform vec4 faceCue; // signed pull, brace, vertical pursuit, free jaw weight
 float eyeClosure(float amount,float side){
   float t=clamp(amount,0.,1.);
   // One side leads through a blink, without ever reopening the closed eye.
   float lead=side*faceCue.x;
   return clamp(t+(1.-t)*(.041*max(0.,lead)+.31*t*lead),0.,1.);
 }
`
const orbit=`
 // Lift the soft tissue, crease and lashes together. Pursuit is delayed
 // relative to gaze, while the iris itself stays fixed in its socket.
 float handF=sign(p.x);
 float spanF=clamp((abs(p.x)-9.)/50.,0.,1.);
 float bowF=4.*spanF*(1.-spanF);
 float leadF=handF*faceCue.x;
 float braceF=faceCue.y;
 float grinF=clamp(joy,0.,1.);
 float reachF=smoothstep(-30.,-8.,p.y)*(1.-smoothstep(8.,23.,p.y));
 float archF=bell(q,vec2(20.,17.),vec2(22.,8.))*smoothstep(2.,12.,q.x);
 float elevateF=visible*(
    reachF*bowF*(faceCue.z+.53*leadF+1.08*grinF+.56*braceF)
    +archF*(1.92*leadF+.93*grinF-.83*braceF)
 );
 p.z-=.012*elevateF*(2.*p.y+elevateF)*reachF;
 p.y+=elevateF;
`
const cheek=`
 vec3 stillF=mix(position,fold,k);
 // A mouth opening already has some vertical travel in the base rig.
 // The remaining motion turns the chin towards the throat about a point
 // just anterior to the ear; the upper lip stays with the maxilla.
 if(p.y<1. && p.z>6.){
   float tF=clamp(mouth,0.,1.);
   float freeF=faceCue.w*smoothstep(6.,42.,p.z);
   float angleF=.121*tF*(1.-.33*grinF);
   float hingeF=(1.-smoothstep(-88.,-52.,p.y))*freeF;
   vec2 armF=p.yz-vec2(-22.,6.);
   vec2 turnF=vec2(-armF.y,armF.x)*sin(angleF)+armF*(cos(angleF)-1.);
   p.yz+=turnF*hingeF;
   p.x+=hingeF*(1.69*faceCue.x-.026*tF*p.x);
   float padF=bell(q,vec2(39.,-28.),vec2(19.,16.));
   float bunchF=freeF*(1.+.36*leadF)*(.68*braceF+grinF);
   float jawF=bell(q,vec2(48.,-55.),vec2(15.,19.));
   p.y+=padF*(3.91*bunchF-1.65*freeF*tF);
   // Bunch the cheek just under the socket. It travels less than the lip.
   float cheekF=bell(q,vec2(31.,-18.),vec2(18.,7.));
   p.z+=.86*bunchF*cheekF;
   p.y+=1.12*bunchF*cheekF;
   #ifdef VESSEL
   // Fold flesh towards the moving edge of Yuji's cheek incision.
   float woundF=local.x+42.09+.204*local.y+.94*sin(.26*local.y);
   float tractionF=pain*freeF*exp(-pow(abs(local.y+33.)/21.,2.));
   p.z+=tractionF*(.54*exp(-pow(abs(woundF-2.1)/1.97,2.))-.48*exp(-woundF*woundF/2.09));
   #endif
   p.z+=1.67*padF*bunchF+jawF*freeF*(1.66*braceF-2.17*tF);
   p.x+=handF*jawF*freeF*(1.52*braceF-1.73*tF);
   if(q.y< -39. && q.y> -100. && q.x<43.){
     float widthF=19.+7.*grinF+3.9*tF;
     float xf=local.x/widthF;
     float curveF=clamp(1.-xf*xf,0.,1.);
     float lipF=local.y+63.-(2.9*tF-1.2*grinF)-(5.8*grinF-2.1*anger)*(1.-curveF);
     float gapeF=(15.9+9.4*cry*pain)*tF*curveF;
     float outerF=bell(vec2(q.x,lipF),vec2(widthF,0.),vec2(9.,8.));
     float pullF=freeF*outerF;
     // The moving corner leaves a dimple. A broad basin behind the
     // vermilion changes parallax without introducing a cut through the mesh.
     p.y+=pullF*(1.75*leadF-1.04*braceF);
     p.z-=pullF*(.73+.72*braceF+.47*grinF);
     float recessF=smoothstep(-1.,4.,min(-lipF,lipF+gapeF));
     float padsF=.64*exp(-pow(abs(lipF-1.34)/2.21,2.))
       +1.13*exp(-pow(abs(lipF+gapeF+1.91)/2.49,2.));
     p.z+=freeF*curveF*(padsF-3.66*recessF);
   }
 }
 ${press}
 facialShift=mat3(modelMatrix)*(p-stillF);
`
// Correct the smooth sculpted normals by the *change* of tangent planes.
// Using screen derivatives of the posed mesh alone would expose its facets.
export const movedNormals=`
 vec3 txF=dFdx(world),tyF=dFdy(world);
 vec3 dfX=dFdx(facialShift),dfY=dFdy(facialShift);
 vec3 bendF=cross(txF,tyF)-cross(txF-dfX,tyF-dfY);
 float areaF=max(.00001,length(cross(txF,tyF)));
 n=normalize(n+clamp(bendF/areaF,vec3(-.52),vec3(.52))*.69);
 facing=C(dot(n,v));e=dot(n,L);spec=dot(n,hv);
`
export function bindFacialRig(root,ball){
 const draw='vec4 mat=modelMatrix*vec4(p,1.);'
 const fold='float k=clamp(shut,0.,1.);'
 const shift='varying vec3 facialShift;\n'
 for(const mesh of root.children){
   const m=mesh.material,d=m?.defines
   if(!d||!(d.INK||d.BROW||d.SKIN)||m.vertexShader.includes('float eyeClosure('))continue
   if(!m.uniforms.faceCue||!m.vertexShader.includes(draw)||(d.FOLD&&!m.vertexShader.includes(fold)))
     throw Error('Face rig: incompatible skin, brow or aperture transform')
   const track=m===ball?'local.y+=elevateF; D.w+=elevateF;\n':''
   const prelude=channels+(d.SKIN?shift:'')
   m.vertexShader=prelude+m.vertexShader
    .replace(fold,'float k=eyeClosure(shut,sign(position.x));')
    .replace(draw,orbit+track+(d.SKIN?cheek:'')+draw)
   if(d.SKIN||m===ball)m.fragmentShader=prelude+m.fragmentShader
 }
}
