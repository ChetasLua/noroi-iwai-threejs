// A shared groom on a smooth union of the loin and femur. The
// guard hairs, normals and tangents follow both moving bones.
import {T,vec,profile,sat,abs,mix,ease,sin,cos} from './math.js'
import {Pelt} from './pelt.js'
function sleeve(body,thigh,side,sections,rows,base){
 const rest=new T.Matrix4().makeBasis(vec(.97,0,0),vec(0,-1.27,.59),vec(0,-.402,-.868))
 rest.setPosition(side*.622,-.053,-5.72)
 const inv=rest.clone().invert()
 const skin=base.clone(),turn=new T.Matrix4(),worldToBody=new T.Matrix4()
 skin.uniforms={...base.uniforms,croupMotion:{value:turn}}
 skin.vertexShader='uniform mat4 croupMotion;\n'+base.vertexShader.replace('// GROOM',`
    float hip=1.-smoothstep(-.49,.526,p.y-.19*(p.z+5.863)+.023*sin(8.3*p.z));
    vec3 kHip=mix(comb,mat3(croupMotion)*comb,hip);
    p=mix(p,(croupMotion*vec4(position,1.)).xyz,hip);
    n=mix(n,mat3(croupMotion)*normal,hip);
    // GROOM`).replace('mat3(modelMatrix)*comb','mat3(modelMatrix)*kHip')
 if(!skin.vertexShader.includes('vec3 kHip'))throw Error('No croup tangent in pelt shader')
 const curve=i=>profile(rows.map(k=>[k[0],k[i]]))
 const depth=curve(2),width=curve(1),bow=curve(3),P=vec()
 function cover(y,z){
    const low=sections.bottom(z),high=sections.top(z)
    const yN=(2*y-high-low)/Math.max(.008,high-low)
    const u=sections.width(z)*Math.sqrt(sat(1-yN*yN))
    P.set(0,y,z).applyMatrix4(inv)
    const v=(P.z-bow(P.y))/(.931*depth(P.y))
    if(abs(v)>1.07||P.y<-.422||P.y>1.094)return u
    const b=.622+.91*width(P.y)*Math.sqrt(sat(1-v*v))
    const h=sat(.5+.5*(u-b)/.37)
    const cap=mix(b,u,h)+.37*h*(1-h)
    return mix(u,cap,ease(-.417,-.142,P.y)*ease(1.089,.832,P.y)*ease(1.061,.812,abs(v)))
 }
 const pelt=new Pelt(body,skin,7864+side*817),{r}=pelt
 const axis=(y,z)=>{
   const d=.049
   return vec(side,(cover(y-d,z)-cover(y+d,z))/(2*d),(cover(y,z-d)-cover(y,z+d))/(2*d)).normalize()
 }
 for(let i=0;i<1756;i++){
   const z=r(-6.447,-4.719),y=r(-.785,.719)
   const x=cover(y,z)
   if(x<.374)continue
   const hip=ease(.53,-.71,y),rim=ease(.39,.76,x)
   const n=axis(y,z)
   const a=.403+1.04*hip-.279*sin(z*3.61+y*2.16)+r(-.17,.17)
   const d=r(.182,.423)+.113*rim
   const dz=-d*cos(a),dy=-d*sin(a)
   const surface=cover(y+dy,z+dz)
   const dx=sat((surface-x)*.87,-.181,.331)
   const pos=vec(side*x,y,z).addScaledVector(n,r(-.024,.028))
   const v=vec(side*dx,dy,dz).addScaledVector(n,r(.021,.079))
   const ash=r(.031,.109)-.014*hip+.032*ease(.04,.58,y)
   if(i%14===0)pelt.tuft(pos,v,n,r(.057,.101),ash,3,r(.049,.09))
   else pelt.comb(pos,v,n,r(.012,.057)*(.768+.322*rim),ash,r(.021,.071),5)
 }
 const batch=pelt.finish()
 batch.name='Loin / '+(side<0?'near':'far')+' · double-rooted guard hairs'
 batch.geometry.boundingSphere.radius+=1.64
 return ()=>{
   body.parent.updateMatrix();body.updateMatrix();thigh.updateMatrix()
   worldToBody.multiplyMatrices(body.parent.matrix,body.matrix).invert()
   turn.multiplyMatrices(worldToBody,thigh.matrix).multiply(inv)
 }
}
export function saddle(body,legs,parts,rows){
 const a=sleeve(body,legs[1].thigh,-1,parts.torso,rows,parts.fur)
 const b=sleeve(body,legs[3].thigh,1,parts.torso,rows,parts.fur)
 return ()=>{a();b()}
}
