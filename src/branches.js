import {T,vec,group,random,sin,cos,PI,tau,Quilt} from './math.js'
// A gap in another blossom tree, between the camera and the road set.
// Dimensions below are centimetre-scale; the depth pass, not the blossom
// shader, produces the out-of-focus petals.
export function garden(scene){
 const set=group(scene)
 const R=random(48102)
 const mat=new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:`
    attribute vec4 tag;
    varying vec4 color;
    varying vec2 st;
    void main(){st=uv;color=tag;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
    varying vec4 color;
    varying vec2 st;
    void main(){
      float cup=.21*pow(1.-st.y,2.);
      gl_FragColor=vec4(color.rgb*(1.-cup)+color.a*st.y,1.);
    }`
 })
 const tree=new Quilt()
 const stem=(path,r)=>{
  const c=new T.CatmullRomCurve3(path.map(p=>vec(...p)))
  tree.patch(8,15,(u,t)=>{
   const p=c.getPoint(t),n=c.getTangent(t)
   const w=vec(0,0,1).cross(n).normalize().applyAxisAngle(n,tau*u).multiplyScalar(r*(1-.91*t))
   return [p.add(w),[.337,.321,.4,.117]]
  })
  return c
 }
 const twigs=[
  stem([[-552,1118,-413],[-388,1023,-362],[-294,966,-347],[-192,927,-351]],8.9),
  stem([[-381,1013,-364],[-320,995,-356],[-217,1012,-349],[-168,978,-359]],4.3),
  stem([[-384,1017,-360],[-353,927,-357],[-314,878,-341],[-271,869,-347]],4.4)]
 for(const b of twigs)for(let k=0;k<35;k++){
   const y=b.getPoint(R(.23,1)),f=R(0,1)
   y.add(vec(R(-35,35),R(-36,37),R(-44,46)))
   const r=R(4.4,11.9),l=R(.78,1.12),a=R(0,tau)
   const bright=R(0,1)<.109?.37:.012
   const col=f>.211?[1.04*l,.794*l,.851*l,bright]:[.65*l,.735*l,.448*l,.024]
   for(let j=0;j<5;j++)tree.patch(4,4,(u,t)=>{
     const x=(2*u-1)*r*Math.pow(Math.max(0,sin(PI*t)),.56)*.48
     const p=vec(x,r*t*(1-.046*Math.cos(6*PI*u)),r*.41*t*t)
     p.applyAxisAngle(vec(0,0,1),a+j*tau/5).applyAxisAngle(vec(0,1,0),3.4*f)
     return [p.add(y),col]
   })
 }
 tree.mesh(set,mat)
 // Soft, variable-size overexposed discs where neighbouring leaves
 // separate. Render in the background only; no overlay on the skin.
 const bokeh=new Quilt()
 for(let k=0;k<119;k++){
   const left=k<77
   const x=left?R(-390,-169):R(417,815),y=left?R(843,1075):R(824,1109),z=R(-511,-333)
   const r=R(2.7,13.4)*(k%9===0?1.48:1)
   const l=R(.14,.349),warm=R(.6,1)
   bokeh.patch(1,1,(u,v)=>[vec(x+r*(u*2-1),y+r*(v*2-1),z),[l,l*warm,l*warm*.8,0]])
 }
 const gleam=mat.clone()
 gleam.transparent=true;gleam.depthWrite=false;gleam.blending=T.AdditiveBlending
 gleam.fragmentShader=`
 varying vec4 color;
 varying vec2 st;
 void main(){
   vec2 uv=st*2.-1.;
   float r=length(uv);
   float blade=.956+.034*cos(7.*atan(uv.y,uv.x));
   float b=(1.-smoothstep(blade-.114,blade,r))*(.732+.268*r*r);
   gl_FragColor=vec4(color.rgb,b);
 }`
 bokeh.mesh(set,gleam)
 return set
}
