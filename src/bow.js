import {T,group,vec,Quilt,PI,tau,sin,cos,ease} from './math.js'
import {driver} from './hang.js'
import {material} from './surface.js'

// The knot is sewn over the swept bank of hair. Work in the knot's
// tangent plane, not a camera billboard. Both bights loop back into it.
export function bow(root){
 const pin=group(root,97,79,-46),cloth=new Quilt()
 const right=vec(-.14,.556,-.813).normalize(),up=vec(.07,.828,.558).normalize()
 const front=right.clone().cross(up).normalize()
 up.crossVectors(front,right).normalize()
 pin.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,front))
 for(const s of [-1,1]){
   const path=new T.CatmullRomCurve3((s>0?
    [[4,1,-1],[26,8,-6],[54,21,-13],[57,18,1],[49,11,8],[27,2,9],[6,0,4]]:
    [[-2,2,-4],[-14,20,-8],[-22,45,-13],[-28,42,-3],[-25,27,3],[-16,13,4],[-2,1,4]]).map(q=>vec(...q)))
   cloth.patch(28,66,(u,t)=>{
     const p=path.getPoint(t),w=u*2-1,r=sin(PI*t),g=sin(PI*u)
     const wide=(s>0?6.14:5.86)+(s>0?14:11)*r
     const flute=sin(9.4*u+.52*cos(t*tau+.7))*g
     p.addScaledVector(s>0?vec(-.255,1,.16):vec(-.89,-.384,.21),w*wide)
     p.z+=flute*(2+1.82*r)+r*w*w*(6.13-4*t)
     p.y+=2.11*g*sin(t*tau)*w+1.91*r*w
     const crimp=(1-ease(.046,.291,Math.min(t,1-t)))*sin(PI*u)
     p.y*=1-.166*crimp
     p.z+=2.89*crimp*cos(14.*u+2*t)
     return [p,[w,t,flute,s]]
   })
 }
 const fall=new T.CatmullRomCurve3([[2,-6,-3],[17,-27,-8],[24,-63,-12],[36,-96,-19],[27,-151,-23],[31,-174,-21]].map(q=>vec(...q)))
 cloth.patch(21,53,(u,t)=>{
    const p=fall.getPoint(t),w=u*2-1,angle=.47*sin(11*t)+.55*t
    const curl=sin(8.6*u+2*t)*sin(PI*u)
    p.addScaledVector(vec(cos(angle),.24*sin(7.5*t+3),sin(angle)),w*(5+11.7*ease(0,.34,t)))
    p.z+=2.47*curl
    p.y+=ease(.81,1,t)*(9.-8*Math.abs(w)+3*w)
    return [p,[w,t,curl,0]]
 })
 cloth.patch(48,19,(u,t)=>{
    const a=u*tau,w=2*t-1,turn=.94+.116*w*w+.071*cos(11*t+.7*sin(a))
    const p=vec(w*7.86,turn*10.92*sin(a)-w*2.78,4.1+turn*9.28*cos(a)+w*1.4)
    return [p,[w,u,cos(11*t+.7*sin(a)),2]]
 })
 const mesh=cloth.mesh(pin,material('#fff7fd',`
   float hem=abs(D.x);
   float thread=H((hem-.863)/.021);
   float ridge=H((hem-.929)/.033);
   float take=H(min(D.y,1.-D.y)/.174)*(1.-step(1.5,D.w));
   float lightRoll=mix(smoothstep(-.29,.48,e),smoothstep(.1,.18,e),.36);
   vec3 ivory=key*.936+.128*rim;
   vec3 lilac=vec3(.682,.674,.826)*fill;
   col=base*mix(lilac,ivory,.11+.8*lightRoll+.074*D.z)*(.99-.239*take);
   col+=.059*key*powc(spec,18.)+.063*shineEdge;
   col*=1.-.128*thread-.219*smoothstep(.976,.999,hem);
   float rib=sin(D.x*118.+D.y*41.)*cos(D.y*256.+D.x*19.);
   float tuck=H((abs(D.x)-.59)/.218)*H((D.y-.089)/.12);
   float gloss=H((D.z-.58)/.141)*powc(.53+.42*e,2.);
   float through=powc(1.-facing,1.84)*smoothstep(-.41,.71,-e);
   col+=key*(.129*ridge+.019*rib+.141*gloss);
   col+=rim*through*(.096+.193*smoothstep(.75,.96,hem));
   col*=1.-.072*H((D.y-.492+.16*D.x)/.07)*(1.-step(1.1,abs(D.w)));
   col*=1.-.191*tuck-.073*H((hem-.639)/.134)*step(1.5,D.w);
 `,{defs:{TAGGED:1}}))
 const g=mesh.geometry,p=g.attributes.position,tag=g.attributes.tag,rest=p.array.slice()
 const carrier=driver(pin),qinv=new T.Quaternion(),drive=vec()
 // Three normal modes: the sewn loops each flex about their knot and
 // the hanging ribbon has a longer time constant from root to tip.
 const state=[0,0,0,0],speed=[0,0,0,0]
 const bend=(k,goal,omega,dt)=>{
   if(dt===0){state[k]=goal;speed[k]=0;return}
   speed[k]+=dt*((goal-state[k])*omega*omega-1.02*omega*speed[k])
   state[k]+=dt*speed[k]
 }
 return time=>{
   carrier(time,(dt,a,q)=>{
     qinv.copy(q).invert()
     drive.set(1100+620*sin(4.7*time+.14),-1490,120*cos(6.27*time))
        .addScaledVector(a,-.61).applyQuaternion(qinv)
     bend(0,drive.x*.005,10,dt);bend(1,drive.z*.00483,13,dt)
     bend(2,drive.y*.000957+1.61*sin(6.1*time),16,dt)
     bend(3,drive.z*.00069+.82*sin(5.36*time),22,dt)
   })
   for(let i=0;i<p.count;i++){
     const w=tag.getX(i),t=tag.getY(i),s=tag.getW(i)
     if(s===2)continue
     let x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2]
     if(s===0){
       const energy=t*t*(1.74-.74*t)
       const bow=1.84*w*sin(8.4*t-7.56*time)+3.04*sin(6.23*t-4.77*time)
       x+=energy*(state[0]+bow)
       y+=energy*(.26*state[1]+.017*(state[0]**2+state[1]**2))
       z+=energy*(state[1]+1.67*w*sin(5.31*t-8.2*time))
     }else{
       const b=sin(PI*t)**1.83
       y+=b*(state[2]*s*.72+state[3]*.39*w)
       x+=b*(state[2]*.32*w+.048*state[0])
       z+=b*(state[3]*s*(1+.65*w)+.413*sin(13.*t-5.13*time))
     }
     p.setXYZ(i,x,y,z)
   }
   p.needsUpdate=true
   g.computeVertexNormals()
 }
}
