// The sky is rendered to a small HDR-look plate, in spherical coordinates.
// This exact shader runs in Three.js or on the optional headless GPU bake.
export const cloudCode=`
precision highp float;
precision highp int;
float rand3(ivec3 q){
 uvec3 v=uvec3(q)*uvec3(177497941u,983299921u,14551711u);
 uint n=v.x^v.y^v.z;n=(n^(n>>13))*1274126177u;
 return float(n^(n>>16))/4294967295.;
}
float noise3(vec3 p){
 ivec3 b=ivec3(floor(p));vec3 t=fract(p);t=t*t*(3.-2.*t);
 return mix(mix(mix(rand3(b),rand3(b+ivec3(1,0,0)),t.x),
                mix(rand3(b+ivec3(0,1,0)),rand3(b+ivec3(1,1,0)),t.x),t.y),
            mix(mix(rand3(b+ivec3(0,0,1)),rand3(b+ivec3(1,0,1)),t.x),
                mix(rand3(b+ivec3(0,1,1)),rand3(b+ivec3(1,1,1)),t.x),t.y),t.z);
}
float density(vec3 p,int oct){
 float h=p.y;
 p.y*=.82;p.z-=.22*p.y;
 p+=vec3(3.2,7.8,-12.65);
 float n=0.,am=.57;
 for(int j=0;j<8;j++){
  if(j>=oct)break;
  n+=am*noise3(p);am*=.496;
  p=vec3(.8*p.x+.6*p.z,p.y,.8*p.z-.6*p.x)*2.145+vec3(2.,.7,1.);
 }
 float shape=abs((h-1.83)*.93);
 return clamp((n-.482-shape*shape*.24)*5.,0.,1.);
}
vec3 skyAt(vec2 uv){
 vec2 a=(uv-vec2(.5,.12))*vec2(6.283185,1.62);
 vec3 ray=vec3(sin(a.x)*cos(a.y),sin(a.y),-cos(a.x)*cos(a.y));
 vec3 lamp=normalize(vec3(-.436,.487,-.839));
 float sunlit=pow(max(dot(ray,lamp),.0),16.);
 float y=max(ray.y,.01);
 vec3 air=mix(vec3(.84,.927,.972),vec3(.105,.342,.583),1.-exp(-y*3.02));
 air+=vec3(.26,.208,.146)*sunlit;
 air+=vec3(.67,.61,.51)*pow(max(dot(ray,lamp),0.),408.);
 if(y<.018)return air;
 float travel=.768/y,stepSize=clamp((2.331/y)/74.,.017,.146);
 float jitter=rand3(ivec3(gl_FragCoord.xy,1));
 float total=0.;
 vec3 cloud=vec3(0.);
 for(int i=0;i<89;i++){
   vec3 pos=ray*(travel+stepSize*jitter);
   if(pos.y>3.08||travel>43.||total>.992)break;
   float d=density(pos,7);
   if(d>.005){
    float shade=0.;
    for(int j=1;j<=6;j++){
     float k=float(j);float dis=.011+.033*k*k;
     shade+=density(pos+lamp*dis,5)*(.47-.047*k);
    }
    float silver=pow(1.-d,3.);
    vec3 color=mix(vec3(.425,.545,.724),vec3(1.067,1.026,.967),exp(-shade*2.49));
    color+=.078*(pos.y-1.8)+.093*silver+.19*sunlit;
    color=mix(color,air,1.-exp(-.014*travel));
    float cover=(1.-exp(-d*stepSize*9.8))*(1.-total);
    cloud+=cover*color;total+=cover;
   }
   travel+=stepSize;
 }
 return mix(air,cloud+air*(1.-total),smoothstep(.012,.092,y));
}
`
