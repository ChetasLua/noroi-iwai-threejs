// Two palms counter-rotate to compress the fields. A wrist is not an
// emitter: derive the focus from the posed palm and the finger envelope.
import {T,vec,point,lerp,sin,cos,PI,ease,mix,pulse,sat} from './math.js'
import {wellScale} from './ion.js'
import {light,sun} from './surface.js'
import {tween} from './kata.js'
import {violet} from './effects.js'
import {snap,launch,spring,impact,idle,handheld,shake,creep} from './motion.js'
const halt=(start,end,t)=>ease(start,end,t)
const Y=vec(0,1,0)
const aim=(node,facing,up,maxAngle)=>{
 const y=Y.clone().applyQuaternion(node.quaternion)
 const u=y.angleTo(facing)
 const q=new T.Quaternion().setFromUnitVectors(y,facing)
 q.slerp(new T.Quaternion(),1-Math.min(1,maxAngle/Math.max(.000001,u)))
 y.applyQuaternion(q).normalize()
 const x=y.clone().cross(up).normalize()
 const z=x.clone().cross(y)
 node.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
}
export function converge(t,d){
 const {actor,lens,cam,crew,beam,mix:film}=d
 const time=t-48,lead=ease(.012,1.081,time),draw=ease(1.513,2.411,time)
 const merge=ease(2.229,2.546,time),throwOut=ease(2.588,3.022,time)
 const intake=pulse(time,1.591,.338),throb=pulse(time,2.483,.111)
 const compress=sin(PI*draw)
 // Anticipation: chest fills and both palms open outward before the draw,
 // the pull then accelerates into the merge (no symmetric tween).
 const gather=pulse(time,1.33,.16)*(1-draw)
 const breath=idle(t,3).breath*(1-draw)
 const pull=launch(1.513,2.411,time,1.35)
 const follow=impact(50.6,t,.11,.38)
 const focus=halt(.238,.637,time)
 const turn=.342-.313*lead+.134*draw
 const lean=.021+.038*intake-.057*compress+.233*throwOut-.08*gather+.012*breath+.05*follow
 const rise=77*lead
 const hands=[-1,1].map((s,i)=>{
   const d2=mix(draw,pull,.55)
   const spread=338+28*lead-232*d2+81*throwOut+21*intake+64*gather+3*breath
   const h=(i?407:341)+rise+31*intake+(20-s*37)*draw+41*compress-106*throwOut+26*gather+4*breath
   const spill=18*sin(6.3*time+2.7*i)
   return vec(s*spread,h+.61*spill,288+s*(31+57*lead-69*draw)+123*draw+43*compress+62*throwOut)
 })
 const poles=[-1,1].map(s=>vec((469+27*s+77*compress)*s,206+38*s+31*draw+57*throwOut,66+36*intake))
 const pose=tween('star','seal',draw)
 const go=actor('gojo',[0,-23+7*cos(3.716*time)-15*throwOut+5*breath-12*follow,-16*follow],pose,
    {anger:.459,joy:.47-.335*draw,shut:.181+.57*pulse(t,48.61,.072),wind:1.21+.53*draw+1.17*throb,
     fire:.768+.17*merge,impulse:1.93*throwOut,x:1.02*focus-1.18*lead,y:1.17-.879*draw},
    {nod:.164-.136*lead+.174*draw-.181*throwOut-.05*gather+.04*follow,turn:.092-.69*turn+.139*focus-.21*draw,lean,
     twist:turn,bank:.026-.124*lead+.147*draw,hands:[4,4],handsAt:hands,poles})
 go.body.updateWorldMatrix(true,true)
 const inv=go.chest.getWorldQuaternion(new T.Quaternion()).invert()
 const points=[]
 for(const [i,g] of go.guides.entries()){
   const s=i?1:-1,hand=g.palm.node
   const cant=.291+.257*lead+.159*draw
   const facing=vec(-s*(.289+.27*draw),.079+.179*draw-.24*throwOut,1).normalize().applyQuaternion(inv)
   const up=vec(s*cant,-1,-.041+.137*intake).normalize().applyQuaternion(inv)
   aim(hand,facing,up,.623)
   const release=ease(50.47,50.831,t)
   const chain={portrait:.8,fan:1.49+.218*intake+.657*release,4:[-.146+.077*release,-.102+.066*release,-.073-.107*release,-.311+.194*release]}
   for(let j=0;j<4;j++){
     const flex=pulse(time,1.49+.083*j,.171)+.28*sin(time*6.3+j*.47+i)
     const load=release*(j===3?.331:j===2?.043:j===1?-.06:.032)
     chain[j]=[.057*flex+.026*j+.531*load,.151*flex+.081*sin(j*2.31+i)-.044*j+load,.166*flex+.036*j+.438*load]
   }
   g.palm.flex(.152+.024*sin(4*time+i)+.043*i+.132*draw-.174*throwOut,4,1,chain)
   const P=point(hand,s*6,73,-173-13*sin(time*4.1+1.3*i))
   points.push(P)
 }
 const home=lerp(points[0],points[1],.5)
 home.x+=48*draw;home.y+=.527*rise-12*draw-89*ease(1.83,2.329,time);home.z+=131+177*draw+582*throwOut
 // Separate release velocity from camera travel. The violet centre
 // accelerates down the track, not towards an offset attached to the lens.
 const flight=ease(2.625,3.081,time)
 const fly=flight*flight
 home.z+=1003*fly
 home.x+=156*flight-136*fly
 home.y+=46*flight
 const bind=ease(1.878,2.46,time)
 for(const [i,p] of points.entries()){
   const s=i?1:-1
   p.y+=(i?15:33)*pulse(time,1.351,.318)
   p.x+=s*(i?41:62)*(1-draw)-s*62*(1-lead)
   p.lerp(home,bind)
   p.y+=18*s*sin(PI*bind)-29*ease(1.931,2.173,time)*(1-bind)
   p.z+=91*sin(PI*bind)+64*pulse(time,2.039,.159)
   p.z+=73*bind*(1-bind)
 }
 points.push(home)
 const radii=wellScale(time)
 const gain=.41+.327*lead+.061*compress-.119*throb+.279*throwOut
 light('#bfcdf4','#81789e','#9beaff',.929+.11*throb,-.461,.651,.436)
 for(const [i,v] of [sun.wellA,sun.wellB,sun.wellC].entries()){
    const {x,y,z}=points[i]
    v.value.set(x,y,z,gain*(i===2?1.307*merge:(1-merge)*(1-.261*draw)))
 }
 if(time<1.23){
    const look=point(go.root,-11,-41,45).lerp(vec(0,575,116),lead)
    // Operator: the pull-back keeps drifting into the cut and breathes.
    const hh=handheld(t,5,1.3)
    lens(look,692+1078*ease(.025,.956,time)+70*creep(48.9,49.23,t),.498-.309*lead+hh.az-.035*creep(48.3,49.23,t),.041-.135*lead+hh.alt,.17-.046*lead+hh.roll)
    film.aperture=.925+.113*(1-ease(.14,.638,time))
    film.nearGate=.939*ease(.041,.573,time)
    film.sharp-=151*lead
 }else{
    const look=vec(0,551,219).lerp(home,.281+.111*throwOut)
    // Cross to his right as the wells change hands. There is enough
    // parallax to retain a face beyond the edge of the departing field.
    const sidestep=ease(50.337,50.931,t)
    look.x+=129*sidestep
    look.y+=37*ease(49.719,50.388,t)*(1.-.82*throwOut)
    // Push in on the gather, orbit with the draw, kick on the merge and the
    // throw; the hand-held settles out before the violet flies at the lens.
    const calm=1-ease(50.5,50.65,t)
    const hh=handheld(t,7,1.8*calm)
    const kick=shake(t,[[50.229,5],[50.483,9]],.09)*calm
    const push=150*creep(49.23,50.3,t)*(1-throwOut)+60*snap(50.2,50.42,t)*(1-throwOut)
    lens(look,2013-789*draw+1099*throwOut-push,
       -.398+.497*draw-.163*flight-.382*sidestep+hh.az+.05*gather,
       -.109+.183*draw-.179*throwOut+.012*sidestep+hh.alt,
       -.176+.221*draw-.137*flight+.036*sidestep+hh.roll,3.93*throwOut+kick)
    film.aperture=.838-.171*draw-.271*sidestep
    film.nearGate=.932
    film.sharp-=89+138*draw
    const target=home.clone().applyMatrix4(cam.matrixWorldInverse)
    film.sharp=mix(film.sharp,-target.z-radii[2]*.836,throwOut)
 }
 d.air.density=.097;d.air.alpha=.103+.269*lead;d.air.still=.516
 const field={points,radii,intensity:gain}
 crew.binary?.run(cam,t,field)
 crew.orbits=field
 if(merge>.001)beam(home,.36*merge+.482*throwOut,violet)
 film.dusk=.155*throb+.139*compress+.316*throwOut
 film.gravity=.011+.069*compress+.219*merge
 film.streak=.123*fly
 if(merge>.1){
   const p=home.clone().project(cam);film.focus=[(p.x+1)*.5,(p.y+1)*.5]
 }
 film.bloom=.37+.048*merge
 film.expose=.214*fly*fly
 film.outline=.503
}

// The vertex shader perturbs a radius by at most +3.42%. Use a 3.6%
// envelope and closest *triangles*, not an estimate at the palm origin.
export function wellClearance(g,orbits){
 const {points,radii}=orbits
 const {geometry,matrixWorld}=g.palm.mesh
 g.palm.mesh.updateWorldMatrix(true,false)
 const p=geometry.getAttribute('position'),ix=geometry.index.array
 const sample=vec(),tri=new T.Triangle()
 let least=Infinity,probe=vec(),which
 const local=matrixWorld.clone().invert(),m=vec().setFromMatrixScale(matrixWorld)
 for(let j=0;j<3;++j){
   const r=radii[j]*1.036
   if(r<.12)continue
   const q=points[j].clone().applyMatrix4(local)
   for(let k=0;k<ix.length;k+=3){
     tri.a.fromBufferAttribute(p,ix[k]);tri.b.fromBufferAttribute(p,ix[k+1]);tri.c.fromBufferAttribute(p,ix[k+2])
     tri.closestPointToPoint(q,sample)
     const gap=sample.distanceTo(q)*m.y-r
     if(gap<least){least=gap;probe.copy(sample);which=j}
   }
 }
 return {gap:least,spot:probe.applyMatrix4(matrixWorld),which}
}
