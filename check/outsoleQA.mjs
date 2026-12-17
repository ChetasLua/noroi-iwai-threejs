// Frame 2500 only. CPU ray/footprint probes, not a GL compile or a render.
// node check/outsoleQA.mjs [--integrated]
import assert from 'node:assert/strict'
import {T,ease,mix,sat} from '../src/math.js'
import {sun} from '../src/surface.js'
import {treadLight} from '../src/outsole.js'
import {evaluate} from './stage.mjs'

const t=2500/60,{cast,cam}=evaluate(t),ray=new T.Raycaster()
const shoes=id=>cast.find(a=>a.id===id).guides.map(g=>g.foot.children[0])
const red=shoes('yuji'),other=shoes('sukuna')
const attached=red.every(o=>o.material.fragmentShader.includes(treadLight.trim()))
if(process.argv.includes('--integrated'))assert(attached,'Insert treadLight in Yuji sole only')
assert(!other.some(o=>o.material.fragmentShader.includes(treadLight.trim())))
assert(!/texture|gl_FragDepth|gl_Position|uniform\s|discard/.test(treadLight))
assert(treadLight.includes('fwidth(lastXZ)')&&treadLight.includes('clock>41.25 && clock<42.'))
assert(!/\bst\.x\b/.test(treadLight),'A spoke texture is singular at the sole hub')
const H=x=>Math.exp(-x*x)
const gain=s=>ease(41.25,41.48,s)*(1-ease(41.89,42,s))
assert(gain(41.25)===0&&gain(t)===1&&gain(42)===0)
function sample(x,y){
 ray.setFromCamera(new T.Vector2(x/960-1,1-y/540),cam)
 const h=ray.intersectObjects(red,false)[0]
 assert(h,'missing outsole at '+x+', '+y)
 const n=h.normal.clone().transformDirection(h.object.matrixWorld)
 const v=cam.position.clone().sub(h.point).normalize()
 return {o:h.object,p:h.object.worldToLocal(h.point.clone()),r:11*h.uv.y,n,
  facing:v.dot(n),light:sat(.54*n.dot(sun.L.value)+.51),reflect:v.negate().reflect(n)}
}
// Independent relief estimate at neutral grain. This bounds cut separation
// and load response; it does not emulate tone mapping or the film finish.
function probe(px,py){
 const {o,p,r,n,facing,light,reflect}=sample(px,py)
 const dx=sample(px+.25,py).p.sub(sample(px-.25,py).p)
 const dy=sample(px,py+.25).p.sub(sample(px,py-.25).p)
 const mm=Math.hypot(Math.abs(dx.x)+Math.abs(dy.x),Math.abs(dx.z)+Math.abs(dy.z))
 const res=(1-ease(3.8,9.1,mm))*ease(.09,.41,facing)
 const {x,z}=p,m=z-15
 const bell=(a,b,w,h)=>H((x-a)/w)*H((z-b)/h)
 const wear=sat(bell(-16,-54,27,25)+bell(14,139,27,36)+.79*bell(-5,92,41,27))
 const arch=H((z-12+.29*x)/37)
 const widths=[4.2,4.8,4.1,3.7]
 const cuts=[z+45-.104*x-.0057*x*x,z-69+.23*x-.0038*x*x,
             z-114+.15*x+.0038*x*x,x+19+.13*m-.00195*m*m]
 const ends=[1-ease(11,31,x),1-ease(29,49,x),ease(-44,-17,x),ease(-22,5,z)*(1-ease(86,123,z))]
 const sum=fn=>sat(cuts.reduce((v,c,i)=>v+fn(c,widths[i])*ends[i],0)*res*(1-ease(.87,1,r)))
 const gutter=sum((c,w)=>H(c/(w+.13*mm)))
 const lip=sum((c,w)=>H((c-1.29*w)/(2.15+.23*mm)))
 const polish=sat(.48+.39*wear-.27*arch)
 const slip=H((reflect.x+.28*reflect.z-.188)/.159)
 const road=ease(.12,.89,-reflect.y)*(.353+.647*slip)*polish
 const bevel=H((r-.936)/.067)*(.37+.63*res),bead=H((r-.819)/.048)*res
 const window=H((reflect.y-.36+.19*reflect.x)/.31)
 const fill=sun.fill.value.toArray(),key=sun.key.value.toArray(),rim=sun.rim.value.toArray()
 const base=o.material.uniforms.base.value.toArray(),wallV=r/11
 const e=n.dot(sun.L.value),lit=.18*light+.68*ease(.035,.102,e)+.14*ease(.52,.55,e)
 const edge=.44*(1-facing)**2.7+.56*(1-ease(.135,.162,facing))
 const rimFacing=sat(n.dot(sun.L.value.clone().multiply(new T.Vector3(-1,1,-1))))
 const rib=H((wallV-.32)/.031)+.51*H((wallV-.44)/.03)
 const lug=H(Math.sin(z*.16)/.41)*ease(.4,.6,Math.abs(x)/63)*(1-ease(.3,.4,wallV))
 const ridge=H((r-2.51)/.52)+.56*H((r-5.34)/.38)
 const rgb=[.053,.043,.069].map((shade,i)=>{
  let c=shade*(.84+.28*light)+[.031,.026,.025][i]*wear+.014*fill[i]+.009*key[i]*light
  c*=1-.315*arch-.275*bead
  c+=[.056,.013,.026][i]*road+key[i]*(.052*lip+.045*bevel)*.77
  c+=rim[i]*(.018*window+.019*(1-facing)**2.15)*polish
  c=mix(c,[.023,.018,.037][i]+.012*fill[i],.895*gutter)
  const direct=mix([.528,.512,.675][i]*fill[i],key[i]*(.897+.151*light),lit)
  let wall=base[i]*direct*(1-.32*rib-.3*lug)+key[i]*.035*H((wallV-.615)/.036)*light
  wall+=rim[i]*edge*(.19+.69*rimFacing)*.14
  wall*=1-.134*H((r-3.43)/.56)
  wall+=ridge*(.56+.44*light)*.84*([.034,.019,.029][i]+key[i]*.023*window)
  return mix(c,wall,ease(.975,1.67,r))
 })
 const value=.24*rgb[0]+.67*rgb[1]+.09*rgb[2]
 assert([mm,res,value,gutter,road,...rgb].every(Number.isFinite))
 return {px,py,shoe:red.indexOf(o),r,z,mm,res,wear,arch,gutter,road,value}
}
const sites=[[675,728],[675,737],[683,743],[672,748],[669,756],[666,767],
 [686,777],[657,793],[654,805],[645,818],[754,692]]
const rows=sites.map(p=>probe(...p))
console.table(rows.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,+v.toFixed(3)]))))
const [wall,edge,heel,heelCut,heelBack,arch,waist,flex,ball,toe,far]=rows
assert(wall.r>1.67&&edge.r>.9&&edge.r<1.2)
assert(heel.z<-40&&toe.z>126&&arch.z<20&&ball.z>85)
assert(heel.wear>.77&&toe.wear>.72&&arch.arch>.89&&arch.wear<.13)
assert(heelCut.gutter>.66&&flex.gutter>.5&&ball.gutter<.36)
assert(heel.value>1.6*heelCut.value&&ball.value>1.42*arch.value)
assert(ball.road>.49&&far.shoe!==heel.shoe&&far.res<.24&&waist.res>.57)
assert(Math.max(...rows.map(a=>a.value))<.153)
console.log({attached,frame:2500,probes:rows.length,unit:'linear shader values before common lighting and film finish'})
