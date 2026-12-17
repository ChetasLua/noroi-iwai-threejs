// Two independent inverse-square returns. Radii use the same unit as
// the head rig (mm). Mixing the lobes rather than the source positions
// prevents the cyan hand illuminating only the red half of the face.
export const pairLighting=`
 uniform vec4 wellA,wellB,wellC;
 vec3 wellSample(vec4 s,vec3 tint,vec3 n,vec3 p){
   vec3 d=s.xyz-p;
   float r=length(d);
   float nd=dot(n,d/max(.1,r));
   float wrap=smoothstep(-.21,.91,nd);
   float falloff=1./(1.+r*r*.0000133);
   float glint=pow(max(.0,dot(reflect(-d/max(.1,r),n),normalize(cameraPosition-p))),9.);
   return s.w*(.074+.601*wrap+.48*glint)*falloff*tint;
 }
 vec3 returnFromWells(vec3 n,vec3 p){
   vec3 z=vec3(0.);
   if(wellA.w>0.)z+=wellSample(wellA,vec3(1.12,.046,.127),n,p);
   if(wellB.w>0.)z+=wellSample(wellB,vec3(.014,.491,1.258),n,p);
   if(wellC.w>0.)z+=wellSample(wellC,vec3(.661,.182,1.312),n,p);
   return z;
 }
`
