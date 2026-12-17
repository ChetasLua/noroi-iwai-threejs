// The recovery group profile, not the solo and not the later portrait.
// Both cuts are hard cuts; the bind position changes only across the cut.
// Guide coordinates, link lengths, solver seeds and palette addresses stay put.
import {PI,tau,sin,cos,abs,mix,ease,vec} from '../math.js'
const start=104.702,end=106.5
const gate=`clock>=${start} && clock<${end}`

// This boundary is used in head-local millimetres on BOTH sides of the
// cap/skin crossover. At the pinna it clears the lobe, then turns down the
// occiput and softens into the warm skin at the neck.
export function clipHeight(z){
 return -11-39*ease(3,-43,z)-13*ease(-32,-82,z)
}
const comb=`
 float turnN=atan(local.x,max(1.,7.-local.z));
 float sweepN=73.*turnN+sign(turnN)*.178*local.y+1.11*sin(13.*turnN+.095*local.y);
 float taperN=local.y+11.+39.*smoothstep(-3.,43.,-local.z)+13.*smoothstep(32.,82.,-local.z);
 float tuftN=noise(vec2(.109*sweepN,.056*local.y+7.3));
 float shortN=noise(vec2(.381*sweepN,.099*local.y));
 float widthN=length(fwidth(vec2(sweepN,local.y)));
 float readN=1.-smoothstep(1.37,3.9,widthN);
 float directionN=.307*sweepN+.25*shortN;
 float toothN=1.-smoothstep(.042,.216,abs(fract(directionN)-.5));
 float fadeN=taperN+7.48*(tuftN-.5)+4.43*(shortN-.5)+2.83*(toothN-.45)*readN;
 float shadeN=.29+.47*smoothstep(-.36,.73,dot(nN,L));
 vec3 toneN=mix(vec3(.063,.069,.127)*fill,vec3(.142,.163,.242)*key,shadeN);
 toneN+=vec3(.027,.034,.049)*((.53-tuftN)+.71*(shortN-.5));
 toneN+=readN*(toothN-.43)*vec3(.034,.041,.062)*(.28+.72*tuftN);
 toneN*=.82+.18*smoothstep(14.,28.,fadeN);
`

export const napeSkin=`
 if(${gate}){
   vec3 nN=n;
   ${comb}
   float behindN=smoothstep(1.,19.,-local.z);
   float neckN=1.-smoothstep(15.,35.,local.y);
   float seatN=H((local.z+3.1+.097*local.y)/10.61)*H((local.y+17.)/20.);
   col*=1.-vec3(.235,.318,.321)*seatN;
   float coverN=smoothstep(-6.7,8.43,fadeN);
   float shadeRootN=H((fadeN+3.)/9.1);
   vec3 bedN=mix(col*vec3(.81,.77,.87),toneN,.57+.43*smoothstep(-5.,8.,fadeN));
   bedN+=vec3(.039,.026,.028)*shadeRootN;
   col=mix(col,bedN,behindN*neckN*coverN);
   col*=1.-behindN*neckN*(.177+.16*readN*toothN)*shadeRootN;
 }
`
export const napeFibre=`
 if(${gate}){
   vec3 nN=normalize(N);
   if(dot(nN,cameraPosition-world)<0.)nN=-nN;
   ${comb}
   float capN=1.-step(-1.5,D.w);
   float underN=capN*smoothstep(1.,19.,-local.z)*(1.-smoothstep(13.,35.,local.y));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,toneN*power,underN);
   // Cool the smaller rear planes together. Preserve the ink contrast on
   // their leading edges without adding a white fleck to every point.
   float backN=smoothstep(8.,62.,-local.z)*smoothstep(12.,63.,local.y);
   float rayN=step(.5,D.w)*backN;
   float groupN=.46+.32*sin(6.7*turnN+.023*local.y)+.22*cos(12.*turnN-.036*local.y);
   gl_FragColor.rgb*=1.-rayN*(.29-.17*groupN);
   gl_FragColor.rgb+=rayN*power*vec3(.012,.018,.03)*groupN*(1.-abs(D.x));
   float tipN=smoothstep(.43,.97,D.y)*(1.-smoothstep(0.,.18,abs(D.w)));
   float darkN=tipN*smoothstep(5.,36.,-local.z)*(1.-smoothstep(-5.,14.,local.y));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,toneN*power,.334*darkN);
 }
`

// These quantities are the signed auricle chart and its generated relief.
// Work on the actor's two private materials, never the common ear builder.
const earResponse=`
 if(${gate}){
   float tuckN=smoothstep(.25,.83,b)*(.74+.26*H((a-.04)/.61));
   float bowlN=bell(at,vec2(.171,-.019),vec2(.34,.483))*inner;
   float depthN=.191*tuckN+.174*bowlN+.187*entrance+.193*fossa;
   col*=1.-vec3(.87,.99,.91)*min(.46,depthN);
   col+=key*vec3(.124,.079,.063)*ridge*H((b-.053)/.336);
   col+=vec3(.069,.075,.092)*rim*roll*helix*(1.-tuckN);
   col+=vec3(.033,.008,.007)*H((b+.61)/.28);
 }
`

// Read actual posterior meridians, including the jaw taper, from the skull
// already present on this instance. No extra shell, scalp seam, or draw call.
function skullChart(skull){
 const {position:p,uv}=skull.geometry.attributes
 const nx=Math.round(1/uv.getX(1)),stride=nx+1,ny=Math.round(1/uv.getY(stride))
 const rows=[]
 for(let half=0;half<2;half++)for(let j=half;j<=ny;j++){
   const i=(half*(ny+1)+j)*stride,y=p.getY(i)
   if(abs(y)>85)break
   rows.push({i,y})
 }
 rows.sort((a,b)=>a.y-b.y)
 return (a,y,out)=>{
   let k=0
   while(k+2<rows.length&&rows[k+1].y<y)k++
   const lo=rows[k],hi=rows[k+1],v=(y-lo.y)/(hi.y-lo.y)
   const u=Math.max(nx/2,Math.min(nx,abs(a)*nx/PI)),i=Math.min(nx-1,Math.floor(u))
   const row=(f,r)=>mix(f.call(p,r.i+i),f.call(p,r.i+i+1),u-i)
   const read=f=>mix(row(f,lo),row(f,hi),v)
   return out.set(Math.sign(a)*abs(read(p.getX)),y,read(p.getZ))
 }
}

// Collect by original guide seed, not by a fragile absolute vertex or joint
// number. The same displacement applies to the lifted filaments of each lock.
function croppedGroups(position,tag){
 const roots=new Map(),groups=new Map()
 for(let i=0;i<tag.count;i++){
   if(tag.getW(i)!==0||tag.getY(i)!==0)continue
   const key=tag.getZ(i)
   if(!roots.has(key))roots.set(key,{centre:vec(),n:0})
   const row=roots.get(key)
   row.centre.add(vec().fromBufferAttribute(position,i));row.n++
 }
 const cuts=[[0,1,-1],[1,4,-7],[-2,-6,-3],[-1,3,5],
             [-4,-4,4],[-2,-8,9],[-4,1,6],[-2,8,10],[-1,-1,14]]
 for(const [key,{centre,n}] of roots){
   const p=centre.divideScalar(n)
   if(abs(p.y-100)>.03||p.z>=0)continue
   const a=Math.atan2(abs(p.x)/32,(p.z+10)/55)
   const index=Math.floor(9*(a-1.37)/(PI-1.37))
   if(!cuts[index])continue
   const [x,y,z]=cuts[index],s=Math.sign(p.x)
   groups.set(key,vec(s*x,y*(s<0?1:.77),z))
 }
 if(groups.size!==18)throw Error('Megumi: expected nine cropped guides on each side')
 return groups
}

function shape(hair,skull){
 const g=hair.geometry,{position:p,normal:n,tag,uv,bone}=g.attributes
 const before=[p.array.slice(),n.array.slice()],surface=skullChart(skull),point=vec()
 const groups=croppedGroups(p,tag)
 const base=new Map()
 for(let i=0;i<p.count;i++){
   if(bone.getX(i)!==0){
     const delta=groups.get(tag.getZ(i))
     if(!delta)continue
     const f=ease(.408,.992,tag.getY(i))
     point.fromBufferAttribute(p,i).addScaledVector(delta,f)
     p.setXYZ(i,point.x,point.y,point.z)
     continue
   }
   const a=(uv.getX(i)-.5)*tau,y=p.getY(i)
   if(abs(a)<=1.55||y>49)continue
   // Invert the curved cutoff on this meridian. The first row hides just
   // inside skin, the next rows lift into the short pile under the blades.
   if(!base.has(a)){
     let lo=-73,hi=5
     const cut=5.8+1.73*sin(13*a)+1.11*cos(23*a)
     for(let k=0;k<13;k++){
       const mid=(lo+hi)*.5
       if(mid>clipHeight(surface(a,mid,point).z)+cut)hi=mid
       else lo=mid
     }
     base.set(a,{y,edge:(hi+lo)*.5})
   }
   const {y:first,edge}=base.get(a)
   const shift=ease(49,first,y),sweep=ease(1.55,1.87,abs(a))
   const h=y+(edge-first)*shift
   const pile=mix(-1.04,3.36,ease(0,15,h-edge))+.39*sin(12*a+.092*h)
   surface(a,h,point)
   point.x+=sin(a)*pile;point.z+=cos(a)*pile
   const fit=sweep*ease(49,20,y)
   p.setXYZ(i,mix(p.getX(i),point.x,fit),mix(y,h,sweep),mix(p.getZ(i),point.z,fit))
 }
 p.needsUpdate=true
 g.computeVertexNormals()
 const after=[p.array.slice(),n.array.slice()]
 return {before,after}
}

export function installNape(root,hair,skull){
 for(const ear of root.children){
   if(!/^Pinna [LR]$/.test(ear.name))continue
   const mat=ear.material,pass='#ifdef SLEEPER'
   if(!mat.fragmentShader.includes(pass))throw Error('Megumi pinna: missing common light pass')
   mat.fragmentShader=mat.fragmentShader.replace(pass,earResponse+'\n  '+pass)
 }
 let active=false,states
 return t=>{
   const on=t>=start&&t<end
   if(on===active)return
   if(!states)states=shape(hair,skull)
   const [p,n]=on?states.after:states.before
   const {position,normal}=hair.geometry.attributes
   position.array.set(p);normal.array.set(n)
   position.needsUpdate=normal.needsUpdate=true
   active=on
 }
}
