import {T,vec,sat,sin,cos,tau,point,pulse,ease} from './math.js'
import {sun,light} from './surface.js'
import {character} from './body.js'
import {kata,perform} from './kata.js'
import {wolf} from './wolf.js'
import {wheel} from './wheel.js'
import {finish} from './finish.js'

const names=['Satoru Gojo','Yuji Itadori','Megumi Fushiguro','Nobara Kugisaki','Utahime Iori','Kento Nanami','Ryomen Sukuna','Mahoraga','Divine Dog']
const ids=['gojo','yuji','megumi','nobara','utahime','nanami','sukuna','wheel','dog']
const $=id=>document.getElementById(id)
const stage=$('stage'),gl=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(27,1,.9,33000)
gl.debug.onShaderError=(g,p,v,f)=>{throw Error(g.getShaderInfoLog(v)+g.getShaderInfoLog(f))}
const canvas=gl.domElement
stage.append(canvas)
const post=finish(gl),actors=[],num=new Intl.NumberFormat('en-US')
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{sky:{value:vec(0,0,0)}},depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 s;void main(){s=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`varying vec2 s;uniform vec3 sky;void main(){
   vec2 q=s-vec2(.51,.537);
   float k=exp(-dot(q,q)*6.);
   gl_FragColor=vec4(vec3(.026,.045,.092)+sky*(.16+.81*k),1.);
 }`
}))
bg.renderOrder=-12;bg.frustumCulled=false;scene.add(bg)
const places=[
 ['Daylight','#fff4e3','#edcbe2','#fff3d4',vec(.312,.404,.543)],
 ['Moon','#93d3ff','#678bcc','#5ff4ff',vec(.041,.212,.537)],
 ['Ember','#ffb886','#a2375d','#ff5493',vec(.546,.102,.116)]
]
let slow=false,action=false,paused=false,gustAt=-50,time=0,blind=false,which=-1,look=0,full=false,turn=false,drag=null,az=0,el=0,z=1,move=0,width,height
function press(b,on){b.setAttribute('aria-pressed',on?'true':'false')}
$('blind').onclick=()=>{blind=!blind;refresh()}
$('perform').onclick=()=>{action=!action;paused=false;refresh()}
$('gust').onclick=()=>{paused=false;gustAt=time;refresh()}
$('freeze').onclick=()=>{paused=!paused;refresh()}
$('slow').onclick=()=>{slow=!slow;refresh()}
function refresh(){
 press($('slow'),slow);press($('perform'),action);$('freeze').textContent=paused?'Resume':'Pause'
 $('gust').disabled=which===7
 $('blind').hidden=which!==0;press($('blind'),blind)
 press($('head'),!full);press($('wide'),full);press($('orbit'),turn)
 for(let [i,b] of [...$('looks').children].entries())press(b,i===look)
 for(let [i,b] of [...$('cast').children].entries())press(b,i===which)
}
function reset(){az=which===8?.487:.144;el=which===8?.079:.024;move=0;z=1;refresh()}
function set(n){
 paused=false
 which=(n+names.length)%names.length
 if(!actors[which]){
   let a=which===8?wolf(scene):which===7?wheel(scene):character(scene,ids[which])
   a.node=which===8?a.root:which===7?a.actor:a.body
   let count=0
   a.node.traverse(o=>{if(o.isMesh)count+=o.geometry.index?.count??o.geometry.attributes.position.count})
   a.faces=Math.round(count/3);actors[which]=a
 }
 actors.forEach((a,i)=>a.node.visible=i===which)
 $('name').textContent=names[which]
 $('count').textContent=num.format(actors[which].faces)+' triangles'
 $('breeze').disabled=which===7
 $('cast').children[which].scrollIntoView({block:'nearest',inline:'nearest'})
 reset()
}
for(let [i,name] of names.entries()){
 const b=document.createElement('button'),key=document.createElement('span')
 key.className='n';key.textContent='0'+(i+1);b.append(key,name)
 b.onclick=()=>set(i);$('cast').append(b)
}
places.forEach(([name],i)=>{
 const b=document.createElement('button')
 b.textContent=name;b.onclick=()=>{look=i;refresh()};$('looks').append(b)
})
$('head').onclick=()=>{full=false;reset()}
$('wide').onclick=()=>{full=true;reset()}
$('orbit').onclick=()=>{turn=!turn;refresh()}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];turn=false;refresh()}
canvas.onpointermove=e=>{
 if(!drag)return
 move=(e.clientX-drag[0])*.008
 az-=move;el=sat(el+(e.clientY-drag[1])*.007,-1.31,1.31)
 drag=[e.clientX,e.clientY]
}
canvas.onlostpointercapture=()=>drag=null
canvas.ondblclick=reset
canvas.onwheel=e=>{e.preventDefault();z=sat(z*Math.exp(.0011*e.deltaY),.257,2.75)}
onkeydown=e=>{
 if(e.target===$('breeze'))return
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();$('freeze').click()}
 if(e.code==='KeyS')$('slow').click()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')set(which+(e.key==='ArrowRight'?1:-1))
 if(/^[1-9]$/.test(e.key))set(+e.key-1)
}
function resize(){
 const ratio=Math.min(2,devicePixelRatio,2440/stage.clientWidth,1800/stage.clientHeight)
 width=Math.max(64,Math.floor(stage.clientWidth*ratio));height=Math.max(64,Math.floor(stage.clientHeight*ratio))
 cam.aspect=width/height;cam.updateProjectionMatrix();gl.setSize(width,height,false);post.resize(width,height)
}
new ResizeObserver(resize).observe(stage)
function draw(t){
 let a=actors[which]
 sun.clock.value=t
 const [,key,fill,rim,sky]=places[look]
 bg.material.uniforms.sky.value.copy(sky)
 light(key,fill,rim,.944,sin(az-.877),.667,cos(az-.877))
 let target=vec(),dist
 const loop=t%5.26,kick=action?ease(.21,1.13,loop)*ease(4.91,3.17,loop):0
 const impulse=pulse(t,gustAt+.18,.142),wind=+$('breeze').value*.026+3.64*impulse-1.31*pulse(t,gustAt+.527,.266)
 if(which===7){
   a.play(t,{spin:.204,tilt:.09*sin(t),roar:kick,swipe:action?ease(.37,3.24,loop)*ease(5.08,4.32,loop):0})
   target.y=full?-1170:419
   dist=full?12400:4850
 }else if(which===8){
   a.update(t,.18+.794*kick,kick,{cycles:t*1.58,gust:wind,turn:.103*sin(t*1.73),tilt:.034*sin(t*2.407)-.065*kick,drop:.35*pulse(loop,.445,.23)*action})
   target=full?vec(0,615,-1122):vec(0,1013-58*kick,131)
   dist=full?5371*Math.max(1,1.62/cam.aspect):2274
 }else{
   const stance=['seal','guard','star','peace','wave','call','block'][which]
   const gesture=[[1,4],[0,0],[4,4],[4,2],[4,4],[4,0],[0,0]][which]
   const bright=which===3||which===4||which===0
   const limbs=action?perform(loop,[0,'rest'],[.21,'rest'],[1.11,stance],[3.087,stance],[4.97,'rest']):kata.rest
   a.poseAt({time:t,limbs,hands:gesture,handsWeight:[kick,kick],
    nod:.024*sin(1.71*t)-.119*kick+.064*impulse,turn:.105*sin(1.4*t)+move*.23+.422*kick*sin(t*2.39),bank:.019*cos(t*2.9)+.067*kick,lean:.017*sin(t*2.9)+.129*kick,
    twist:.282*kick*cos(t*2.03),
    emotion:{blindfold:which===0&&blind,shut:.043+.942*pulse(t%4.218,3.72,.084),wind,
     x:.91*sin(t*1.61),y:.33*cos(t*2),fire:look?.49:.54*kick,joy:which===6?.461+.49*kick:.186+(bright?.74:0)*kick,mouth:(bright?.32:.193)*kick,
     anger:which===6?.719:which===2?.416:.113+(bright?0:.71)*kick,impulse:move*2+impulse*2.1}})
   target=full?vec(0,10,0):point(a.root,0,1.,11)
   dist=full?4576:861
 }
 const m=z*dist*Math.max(1,.817/cam.aspect)
 cam.position.copy(target).add(vec(m*sin(az)*cos(el),m*sin(el),m*cos(az)*cos(el)))
 cam.lookAt(target)
 scene.updateMatrixWorld(true);if(which<7&&!paused)a.simulate(t)
 post.actors(cam,[a.node],m,null,null,sun.L.value)
 post.begin();gl.render(scene,cam);post.print(t,{bloom:look?.315:.227,outline:which===8?.321:.86})
}
set(0);resize()
let last=0
function animate(ms){
 let dt=Math.min(.054,(ms-last)/1000);last=ms
 if(!paused){
  if(turn)az=(az+dt*.442)%tau
  move*=Math.exp(-11*dt);time+=dt*(slow?.25:1)
 }
 draw(time);requestAnimationFrame(animate)
}
if(location.search.includes('render')){
 window.film={gl,draw(t){let i=t>=9?8:Math.floor(t)%8;blind=t>=8&&t<9;set(i);az+=(t%1)*3;look=i%3;refresh();draw(1.24)},resize(){resize();return canvas}}
}else requestAnimationFrame(animate)
