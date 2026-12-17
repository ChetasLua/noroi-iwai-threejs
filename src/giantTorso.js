// Skull-local tissue, millimetres. st.x unrolls the entire ribcage;
// arc grows from the sternum (-715) through the axilla (0) to the back.
// The anterior plate below the beads and the two shoulder sockets are
// immutable: none of these shapes participate in the contact solution.
import {T,vec,tau,cos,sin,ease} from './math.js'
const bell=(x,w)=>Math.exp(-x*x/(w*w))
const arcLength=455
function relief(x,y,a){
 const right=a>=0?1:-1
 const f=cos(a),lateral=Math.abs(x)
 const arc=(Math.abs(a)-Math.PI*.5)*arcLength
 const ventral=ease(-.16,.3,f)
 // Protect the original necklace shell and impact plate, allowing an
 // opening towards the lower obliques but never under the pendant.
 const reserve=ease(243,347,lateral)*
    (1-ease(-1091,-961,y)*(1-ease(509,646,lateral)))
 const mask=(1-ventral*(1-reserve))*ease(-1427,-1314,y)*
    ease(-285,-509,y)*(1-ease(-892,-733,y)*ease(511,650,lateral))
 if(mask<1e-8)return null
 const side=ease(0,82,lateral)*right
 const q=y+930,lo=y+1194
 const line=(x,h,w,d)=>bell(x,w)*bell(h,d)
 // Saw-toothed slips alternate with external obliques. The free ends
 // run under the large lat fold instead of closing around the ribs.
 let slip=0,tendon=0
 for(let i=0;i<4;i++){
   const path=arc+206+i*16
   const cut=y+899+92*i+2.7*i*i-(.362+.067*i)*path+.00088*path*path+9*side
   const reach=bell(path-14,155-i*11)*ease(17,-89,arc)
   slip+=reach*(24*bell(cut,36)-11.2*bell(cut+38,21))
   tendon+=reach*bell(cut+16,26)
 }
 const ax=arc+23-.32*(y+879)
 const lat=line(ax-98,q+27,123,238)
 const furrow=line(ax+12,q-17,46,236)
 const under=line(arc-21,q-137,85,103)
 const apron=arc+166-.313*lo+.00093*lo*lo
 const oblique=line(apron,lo-15,68,180)
 const seam=line(apron-81,lo,44,173)
 const hip=line(arc+17,y+1325-.239*arc,171,65)
 const press=line(arc+39,y+1238-.254*arc,199,43)
 // The medial edge of the blade travels laterally when protracting.
 const ridge=y+603+.418*(arc-292)-.00083*(arc-267)**2+14*side
 const medial=arc-389+.189*(y+677)
 const scap=line(arc-282,y+698,163,179)
 const ridgeBody=line(arc-293,ridge,157,39)
 const wing=line(medial-13,y+687,38,153)
 const tip=line(arc-326,y+870+.41*(arc-370),86,45)
 const lumbar=line(arc-506+.342*lo,lo-149,64,258)
 const returnL=line(arc-373+.512*lo,lo-82,119,243)
 const shape=41*lat-19*furrow-31*under+slip+27*oblique-14*seam+31*hip-13*press+
    26*scap+28*ridgeBody-16*wing-17*tip+25*lumbar+21*returnL
 const rib=line(arc+42,q+28,315,276)
 const inhale=21*lat+15*rib+8*oblique-7*press+7*scap
 const swing=side*(37*lat-18*furrow+12*tendon+23*oblique-
    16*press+33*scap-26*wing+19*returnL)
 const creep=side*(29*ridgeBody+36*scap+19*tip+12*returnL-9*rib)
 const hitch=side*(31*lat+19*oblique+14*rib-21*press)
 // Travel in the skin's own radial and tangential bases. Shifting the
 // posterior fascia with the blade gives unequal compression each side.
 const dx=sin(a),dz=f
 return [dx*shape*mask,0,dz*shape*mask,dx*inhale*mask,
    (11*rib+4*scap+9*lat)*mask,dz*inhale*mask,
    (dx*swing+right*dz*creep)*mask,hitch*mask,(dz*swing-right*dx*creep)*mask]
}

export function giantTorso(mesh){
 const g=mesh.geometry,m=mesh.material
 const {position:p,uv,normal:n}=g.attributes
 const start=p.clone()
 const table=[]
 let stride=0
 for(let i=0;i<p.count;i++){
   const a=(uv.getX(i)-.5)*tau
   if(uv.getY(i)===0)stride++
   const r=relief(p.getX(i),p.getY(i),a)
   if(r)table.push(i,...r)
 }
 const map=new Float32Array(table)
 mesh.name='Eightfold · rib cage'
 g.setAttribute('thoraxBind',start)
 p.setUsage(T.DynamicDrawUsage)
 n.setUsage(T.DynamicDrawUsage)
 m.vertexShader='attribute vec3 thoraxBind; varying vec3 flankRest;\n'+m.vertexShader.replace('st=uv;','st=uv;flankRest=thoraxBind;')
 const anchor='float shadeBody='
 if(!m.fragmentShader.includes(anchor))throw Error('Missing chest pigment surface')
 m.fragmentShader='varying vec3 flankRest; uniform float giantLoad,giantDrive;\n'+
   m.fragmentShader.replace(anchor,folds+'\n    '+anchor)
 m.uniforms.giantLoad={value:0}
 m.uniforms.giantDrive={value:0}
 // The delivering fist targets a constantly indexed chart patch between
 // the tassel and the collar. Its local spring never moves the necklace.
 const plate=[]
 for(let i=0;i<start.count;i++){
    const x=start.getX(i)-181,y=start.getY(i)+661,z=start.getZ(i)
    if(z<308||Math.abs(x)>159||Math.abs(y)>169)continue
    const d=(x/86)**2+(y/79)**2
    const weight=Math.exp(-d)*ease(152,114,Math.abs(x))*ease(164,121,Math.abs(y))
    plate.push([i,weight])
 }
 let last=0
 const seam=vec()
 return (t,roar,drive)=>{
   const load=ease(79.779,80.377,t)*ease(87,86.77,t)
   m.uniforms.giantLoad.value=load
   m.uniforms.giantDrive.value=drive
   if(!load&&!last)return
   last=load
   const gust=.473*sin(2.304*t-.91)+.159*sin(4.608*t-.73)+.973*roar-.37*drive
   for(let k=0;k<map.length;k+=10){
     const i=map[k]
     p.setXYZ(i,start.getX(i)+load*(map[k+1]+map[k+4]*gust+map[k+7]*drive),
                start.getY(i)+load*(map[k+2]+map[k+5]*gust+map[k+8]*drive),
                start.getZ(i)+load*(map[k+3]+map[k+6]*gust+map[k+9]*drive))
   }
   const compression=11.46*ease(84.5,84.53,t)*ease(84.742,84.563,t)
   for(const [i,w] of plate)p.setZ(i,start.getZ(i)-compression*w)
   p.needsUpdate=true;g.computeVertexNormals()
   if(load)for(let i=0;i<p.count;i+=stride){
     const j=i+stride-1
     seam.set(n.getX(i)+n.getX(j),n.getY(i)+n.getY(j),n.getZ(i)+n.getZ(j)).normalize()
     n.setXYZ(i,seam.x,seam.y,seam.z);n.setXYZ(j,seam.x,seam.y,seam.z)
   }
   n.needsUpdate=true
 }
}

// Wider cuts and intermittent ink survive the short projection of this
// giant. Use the rest chart rather than screen noise or the moving z.
const folds=`
 if(giantLoad>.0001){
   float arcG=(abs(st.x-.5)*6.2831853-1.5707963)*455.;
   float xG=abs(flankRest.x),yG=flankRest.y;
   float handG=sign(flankRest.x);
   float dtG=max(.82,length(fwidth(flankRest.xy))*.42);
   float wetG=noise(flankRest.xy*.014+.009*flankRest.zz)-.5;
   float grainG=noise(flankRest.yz*.058+flankRest.xx*.023)-.5;
   float nibG=2.81+dtG*.41;
   float warmG=.52+.48*soft;
   float sideG=smoothstep(-453.,-267.,arcG)*(1.-smoothstep(68.,156.,arcG));
   float gateG=giantLoad*smoothstep(-1438.,-1321.,yG)*(1.-smoothstep(-489.,-358.,yG));
   float chestG=1.-smoothstep(-369.,-157.,arcG);
   float shadowG=0.,shineG=0.,lineG=0.;
   for(int iG=0;iG<4;iG++){
     float kG=float(iG),pathG=arcG+206.+kG*16.;
     float cutG=yG+899.+92.*kG+2.7*kG*kG-(.362+.067*kG)*pathG+.00088*pathG*pathG+9.*handG;
     float reachG=H((pathG-14.)/(155.-kG*11.))*(1.-smoothstep(-89.,17.,arcG));
     float hollowG=cutG+34.+6.2*wetG;
     shadowG+=.363*reachG*H(hollowG/21.);
     shineG+=.139*reachG*H((cutG-12.)/18.);
     lineG+=.914*H((hollowG-5.+2.1*grainG)/nibG)*H((pathG-27.+12.*kG)/(86.-4.*kG));
   }
   float axG=arcG+23.-.32*(yG+879.);
   float foldG=H((yG+911.)/206.);
   float basinG=H((arcG-12.)/121.)*H((yG+792.)/111.);
   float latG=H((axG-82.)/66.)*foldG;
   float loG=yG+1194.;
   float apronG=arcG+166.-.313*loG+.00093*loG*loG;
   float hipG=yG+1238.-.254*arcG;
   float tailG=H((arcG+39.)/178.);
   float pinchG=H((apronG-83.)/37.)*H(loG/154.);
   shadowG+=.347*H((axG+11.)/29.)*foldG+.482*basinG+.227*pinchG+
     .273*H(hipG/33.)*tailG;
   shineG+=.134*latG+.107*H(apronG/54.)*H(loG/158.)+.082*H((hipG+42.)/25.)*tailG;
   lineG+=.72*H((axG+8.+7.*wetG)/(nibG+1.1))*H((yG+891.)/112.)+
         .591*H((apronG-76.+9.*wetG)/nibG)*H(loG/104.);
   float ridgeG=yG+603.+.418*(arcG-292.)-.00083*(arcG-267.)*(arcG-267.)+14.*handG;
   float scapG=H((arcG-293.)/157.);
   float wingG=arcG-402.+.189*(yG+687.);
   float spineG=arcG-506.+.342*loG;
   shadowG+=.269*H((ridgeG+34.)/24.)*scapG+.237*H(wingG/27.)*H((yG+687.)/152.)+
     .123*H((spineG-56.)/41.)*H((loG-153.)/233.);
   shineG+=.154*H((ridgeG-3.)/27.)*scapG+.113*H(spineG/37.)*H((loG-149.)/227.);
   lineG+=.72*H((ridgeG+33.+5.6*wetG)/nibG)*scapG;
   // The lower return of the pec thins toward its close-packed origin.
   // Stop the brush before reaching the deltoid; the seam is not a hoop.
   float ledgeG=yG+856.-.146*(xG-306.)-.00039*(xG-268.)*(xG-268.)-7.*handG;
   float pecG=H((xG-293.)/244.)*chestG;
   float riftG=xG-287.-.267*(yG+1171.)-.23*(yG+1187.)*handG*.117;
   float bellyG=H((yG+1139.)/191.)*chestG;
   float braceG=H((xG-118.)/143.)*chestG;
   float girdG=yG+1032.-.092*xG+8.*handG;
   float notchG=H((girdG+4.7*wetG)/22.)+.72*H((girdG+194.+7.*wetG)/18.);
   shadowG+=.311*H((ledgeG+9.)/24.)*pecG+.286*H(riftG/28.)*bellyG+.183*notchG*braceG;
   shineG+=.097*H((ledgeG-34.)/31.)*pecG+.105*H((riftG-33.)/24.)*bellyG;
   lineG+=.894*H((ledgeG+7.+5.*wetG)/nibG)*pecG+.793*H((riftG-5.+6.*wetG)/nibG)*bellyG;
   float fanG=H((yG+649.-.08*xG)/127.)*H((xG-484.)/127.)*chestG;
   float fanLineG=yG+676.-.111*xG-.00041*(xG-377.)*(xG-377.);
   float fibreG=H((fanLineG+63.+6.*wetG)/12.)+.73*H((fanLineG+14.+7.*wetG)/9.);
   float cutG=.45*H((xG-577.-.141*(yG+612.))/21.)*H((yG+632.)/129.)*front;
   lineG+=.23*fibreG*fanG+cutG;
   shadowG+=.083*fibreG*fanG;
   // Thermal split: a hot back wall over a cool pool reflecting off
   // downward turns. Keep the shoulder root true to the arm material.
   float wellG=smoothstep(79.83,80.43,clock)*(1.-smoothstep(80.91,81.77,clock));
   float lowG=H((yG+1144.)/439.)*smoothstep(-.18,.73,-n.y);
   float fringeG=powc(1.-facing,2.1);
   float webG=smoothstep(.21,.81,sideG+.31*chestG+.3*scapG);
   vec3 valueG=col*(1.-min(.61,shadowG)*vec3(.81,.919,.83));
   valueG+=mix(vec3(.176,.164,.293),key,warmG)*shineG*(.871+.194*giantDrive);
   valueG+=vec3(.044,.117,.265)*lowG*(.18+.82*wellG);
   valueG+=vec3(.091,.049,.023)*fringeG*webG*(.62+.48*wetG);
   valueG*=1.+.059*wetG+.058*detail*grainG;
   valueG=mix(valueG,vec3(.059,.038,.094),.784*C(lineG)*(.653+.347*detail));
   col=mix(col,valueG,gateG);
   if(clock>=84.5 && clock<85.05 && flankRest.z>34.){
     vec2 delta=flankRest.xy-vec2(163.,-647.);
     delta.x+=.091*delta.y;
     delta.y*=1.24;
     float age=clock-84.5;
     float dist=length(delta)+18.*wetG+7.2*grainG;
     float caustic=smoothstep(52.,297.,flankRest.z)*smoothstep(-1521.,-1244.,flankRest.y);
     float d=dist-87.-2336.*age;
     float holl=H((d+39.)/31.);
     float core=H((d+7.)/11.)+H((d-14.)/(15.+dtG))*.581;
     float curl=noise(delta*.0129+wetG*.246);
     float dispersion=.46+.494*curl;
     float intensity=caustic*dispersion*(1.-smoothstep(.077,.54,age));
     col*=1.-holl*.779*intensity;
     col+=intensity*(vec3(1.31,.572,.224)*core+
         vec3(.694,.125,.082)*H((d+4.)/59.)+.67*vec3(1.33,.696,.322)*H(dist/125.));
   }
   ribs*=1.-.872*gateG;
   cuts*=1.-.716*gateG;
   crease*=1.-.758*gateG;
   cleft*=1.-.311*gateG;
 }
`

