// Metres on the posed street plane. The shader and the debris emitter
// have one propagation function; a fragment can only lift at arrival.
export const rupture=78.493
export const radiusAt=t=>t<=0?0:5.33*t+2.13*(1-Math.exp(-4*t))
export const speedAt=t=>5.33+8.52*Math.exp(-4*Math.max(0,t))
export const groundFlare=`
 if(time>=78.&&time<87.){
   vec2 hot=time<78.493?coal.xz*.001:vec2(-.059753,.982927);
   vec2 dp=p-hot;
   float high=time>78.592?.024:max(.024,.855+.001*coal.y);
   float d=length(dp);
   vec2 axis=dp/max(.0001,d);
   float rough=crust*.43+wet*.61;
   vec2 way=cameraPosition.xz*.001-hot;
   vec2 dir=normalize(way);
   vec2 crossingPoint=way*high/(high+.855+.001*cameraPosition.y);
   vec2 wetFire=dp-crossingPoint;
   float ripple=wet-.612+.18*crust+.17*grit;
   float foot=dot(wetFire,vec2(dir.y,-dir.x))+.091*ripple;
   float streak=H(foot/.111)*H(dot(wetFire,dir)/.69);
   float grazing=H(d/(.74+.84*high));
   float then=time-${rupture};
   float phase=max(0.,then);
   float key=smoothstep(78.061,78.487,time)*(1.-smoothstep(.03,.253,phase));
   c*=1.-.344*key*H(d/2.446);
   c+=vec3(.97,.161,.041)*(.12+key)*grazing*(.381+.811*rough);
   c+=vec3(1.,.441,.047)*streak*smoothstep(.229,.932,ripple+.362)*(.329+.883*key);
   float started=smoothstep(-.006,.034,then);
   float radius=5.33*phase+2.13*(1.-exp(-4.*phase));
   float quiver=n(14.*axis+4.)-.52;
   float split=(.27+radius*.051)*(quiver+.217*n(46.*axis+.219*wet));
   float front=d-radius+split+.093*(crust-.46);
   float blur=max(.012,.71*fwidth(front));
   float ashR=started*(1.-smoothstep(-.2,.02,front));
   float band=H((front+.09)/(.306+.24*phase));
   float tip=H(front/(.049+blur));
   float lobe=H((front+.379+.083*rough)/(.032+blur));
   float behind=exp(min(front,0.)*.76);
   // Converge branching seams toward a melted hub. Use a distance
   // difference in a broken 2D cell lattice, rather than a polar map
   // for the whole field (which pinched to one pixel at the impact).
   vec2 field=p*.91+.327*vec2(n(p*.971),n(p*.891+2.11))+.029*crust;
   vec2 lattice=floor(field),shift=fract(field);
   vec2 dist=vec2(2.);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
     vec2 cell=vec2(float(x),float(y));
     vec2 jitter=vec2(hash(lattice+cell),hash(lattice+cell+vec2(1.144,3.133)));
     vec2 dd=cell+(.086+.827*jitter)-shift;
     float here=dot(dd,dd);
     dist.y=min(max(dist.x,here),dist.y);
     dist.x=min(dist.x,here);
   }
   float seam=sqrt(dist.y)-sqrt(dist.x);
   float radial=atan(axis.x+.0001,axis.y)*9.+1.716*n(axis*3.53)+1.41*n(p*1.23)+.248*crust;
   radial+=.162*n(p*12.)+.241*n(axis*11.7);
   float keyWay=n(axis*10.211)+.24*n(p*1.76+.97);
   float major=abs(sin(radial))*max(.56,d)*.091+.031*(1.-smoothstep(.183,.56,keyWay));
   float minor=seam+.017*(crust-.397);
   float path=min(major,minor);
   float blur2=clamp(fwidth(path),.001,.009);
   float rift=(1.-smoothstep(.002,.008+blur2,path));
   float residual=H((n(p*2.263)+.297*crust-.864)/.09)*H((wet-.614)/.127);
   float roughR=d+.081*wet+.071*(n(p*6.1)-.5)+.023*crust;
   float dish=1.-smoothstep(.117,.423,roughR);
   float cool=exp(-.621*phase);
   float grade=H((roughR-.277)/.059);
   float scraps=n(p*6.87)+.68*n(p*17.61)+.58*crust;
   float holes=smoothstep(.868,1.42,scraps);
   vec3 crusted=c*vec3(.623,.472,.551)+vec3(.069,.009,.021)*rough;
   c=mix(c,crusted,ashR*.747);
   c*=1.-.68*ashR*H((path-.012)/.016)*(1.-dish);
   c+=vec3(.999,.081,.023)*rift*ashR*(1.-.839*dish)*(.471+.736*behind)*(.28+.61*rough)*(.451+holes);
   vec3 molten=vec3(.114,.025,.063)+vec3(.399,.046,.028)*holes;
   molten+=vec3(1.21,.294,.017)*cool*(.151+.563*holes);
   c+=vec3(.591,.112,.031)*ashR*residual*(.478+.588*cool)*smoothstep(.38,.593,crust);
   c=mix(c,molten,ashR*dish);
   c+=vec3(1.,.274,.037)*grade*(.27+cool)*ashR*(.104+.896*holes);
   c+=started*vec3(.696,.054,.033)*band*(.384+crust);
   c+=started*vec3(1.321,.693,.31)*(.938*tip+.617*lobe)*(.497+.558*rough);
 }
`

