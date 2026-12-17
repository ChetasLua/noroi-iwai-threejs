// The ledger uses no dependencies and makes no network requests.
const $=id=>document.getElementById(id)
const error=msg=>{$('status').hidden=false;$('status').textContent=msg}
const pad=n=>String(n).padStart(2,'0')
const sec=f=>[Math.floor(f/3600),Math.floor(f/60)%60,f%60].map(pad).join(':')
const render=async()=>{
 const coded=atob($('payload').textContent.trim())
 const bytes=new Uint8Array(coded.length)
 for(let i=0;i<coded.length;i++)bytes[i]=coded.charCodeAt(i)
 $('payload').remove()
 const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 const {titles,defects,frames,first,last,width,movie,base}=data
 const show=(k,x)=>$(k).textContent=x
 const film=$('film'),proof=$('proof'),track=$('track'),field=$('frame'),scene=$('scene')
 const panel=$('overlay'),ctx=panel.getContext('2d')
 const clamp=i=>Math.max(first,Math.min(last-1,Math.trunc(i)))
 const choose=+location.hash.slice(1)
 let index=location.hash&&Number.isFinite(choose)?clamp(choose):clamp(99)
 let source=film,selected=0,pane='original',running=false,serial=0
 const list=e=>pane==='remaining'?e.review:pane==='retry'&&e.retry?e.retry.test:e.points
 show('counter',frames.length.toLocaleString('en-US')+' FRAMES    /    60 FPS    /    '+width+' × '+(width*9/16))
 show('letter','Ledger SHA-256 · '+data.journalSHA)
 $('movieLink').href=movie
 for(const [id,name] of titles.entries()){
   const note=frames.find(f=>f.s===id)
   if(!note)continue
   const o=new Option(name,note.f)
   o.dataset.cut=id;scene.add(o)
 }
 for(const input of [track,field]){input.min=first;input.max=last-1}
 const rows=Array.from({length:10},(_,j)=>{
   const el=document.createElement('button');el.className='site'
   el.innerHTML='<span class="no">'+pad(j+1)+'</span><span><strong></strong><em></em></span><span class="score"></span>'
   el.onclick=()=>{if(running)pause();selected=j;panel.hidden=false;show('marks','Hide marks');update()}
   $('sites').append(el);return el
 })
 function marks(a){
   ctx.clearRect(0,0,panel.width,panel.height)
   if(panel.hidden)return
   for(let j=0;j<=10;j++){
     if(j===selected)continue
     let picked=j===10
     let m=picked?selected:j
     const [id,X,Y]=a[m],x=60*(id%32),y=60*Math.floor(id/32)
     const cx=X/2,cy=Y/2
     const color=picked?'#ff7655':'#fff6d8'
     ctx.save()
     ctx.globalAlpha=picked?1:.78
     ctx.lineWidth=picked?4:2
     ctx.strokeStyle=color
     ctx.shadowColor='#141419';ctx.shadowBlur=4
     ctx.strokeRect(x+2,y+2,56,56)
     if(picked){ctx.beginPath();ctx.arc(cx,cy,5,0,Math.PI*2);ctx.stroke()}
     const yy=y<38?y+61:y-32
     ctx.fillStyle=picked?color:'#10141e'
     ctx.fillRect(x+3,yy,43,31)
     ctx.fillStyle=picked?'#10141e':color;ctx.font='bold 22px monospace';ctx.textAlign='center'
     ctx.fillText(pad(m+1),x+24,yy+23)
     ctx.restore()
   }
 }
 function contacts(e){
   const g=e.geom||{},text=[]
   if(g.duet){
     const [gap,nose,wrist,reach]=g.duet
     text.push('Lip anchors '+gap+' mm apart',nose==null?'Nose outside cheek field':'Tip clearance '+nose+' mm','Wrist error '+wrist+' mm','Reach '+Math.round(100*reach)+'%')
   }
   if(g.grips){
     const seated=g.grips.filter(g=>g[0]>=1),pads=seated.flatMap(g=>g.slice(2))
     text.push(seated.length+' of '+g.grips.length+' hands fully seated')
     if(pads.length)text.push(pads.length+' pads · max air '+Math.max(0,...pads)+' mm · max depth '+Math.max(0,...pads.map(v=>-v))+' mm')
   }
   if(g.paws)text.push('Hound · '+g.paws.filter(p=>p[0]).length+' of 4 paws in stance')
   if(g.giant){
     text.push('Counterstrike · '+g.giant[0]+' ms')
     if(Math.abs(g.giant[0])<=200)text.push('Knuckle to aim point '+g.giant[1]+' mm')
     text.push('Guardian · road anchors '+g.giant.slice(2).join(' / ')+' mm')
   }
   if(g.petals)text.push('Porcelain · '+g.petals[0]+' pieces released · '+g.petals[1]+' airborne')
   if(g.glass)text.push('Glass cue '+g.glass+' / 6 · launch')
   if(g.shatter)text.push((g.shatter[0]?'Glass '+g.shatter[0]+' / 6 · contact':'Fall')+' · '+g.shatter[1]+' facets / glints')
   if(g.intercept)text.push('Leading knuckle ↔ snout · '+g.intercept[1]+' mm'+(g.intercept[0]?' at contact':''))
   if(g.cue){
     let [time,type,response,delta,dist]=g.cue
     text.push(type+' / '+response+' at '+time+' s',delta.toFixed(3)+' s relative to cue',(response==='slip'?'Air target ':'Anchor separation ')+dist+' mm')
   }
   if(g.wrap){
     let [amt,rise,gap]=g.wrap
     text.push('Silk catch '+Math.round(amt*100)+'%','Lift '+Math.round(rise*100)+'%','Pad to hem '+gap+' mm')
   }
   if(g.cover){
     const [amt,a,b]=g.cover
     text.push('Cheek cover '+Math.round(amt*100)+'%','Index pad '+a+' mm','Middle pad '+b+' mm')
   }
   if(g.sign&&g.sign[0]>.05){
     const [u,lock,ears,...pads]=g.sign
     text.push('Hound sign '+Math.round(100*u)+'%','Raised tips '+ears+' mm apart')
     if(lock)text.push('3 folded pad gaps · '+pads.join(' / ')+' mm')
   }
   if(g.ring&&g.ring[0])text.push(g.ring[0]+' crystals'+(g.ring[1]?' · closest centres '+g.ring[1]+' mm':''))
   if(g.ledge){
     const [n,d,p,s]=g.ledge
     text.push(n+' planted feet · max ankle drift '+d+' mm',p+' hands on rail · max vertical error '+s+' mm')
   }
   if(g.timeCheck&&e.s===12){
     const [turn,person,insert]=g.timeCheck
     const degrees=u=>(Math.acos(Math.min(1,Math.max(-1,u)))*180/Math.PI).toFixed(1)+'°'
     text.push('Watch obliquity · gaze '+degrees(person)+' / camera '+degrees(insert))
   }
   if(g.seal)text.push('Seal · index / middle / thumb pad gaps '+g.seal.join(' / ')+' mm')
   if(g.rally)text.push((g.rally[0]?'Fist planted':'Fist lifted')+' · lowest vertex '+g.rally[1]+' mm above road')
   if(g.kneel){
     const [pitch,pressure,drift,ht]=g.kneel
     text.push('Boot pitch '+pitch+'°','Knee load '+Math.round(pressure*100)+'%',pressure>=1?'Seat drift '+drift+' mm':'Knee above asphalt '+ht+' mm')
   }
   if(g.rig?.loads.length){
     let h=Math.min(...g.rig.loads.map(row=>row[2]))
     text.push('Lowest in-view sole · '+h+' mm vs ground datum')
   }
   if(!text.length&&g.secondary){
     let [actors,joints,panels,tip,rate]=g.secondary
     text.push(actors+' rig'+(actors===1?'':'s')+' · '+joints+' hair joints · '+panels+' cloth panels','Peak guide rotation '+tip+'°'+(rate==null?'':' · '+rate+' mm/s RMS'))
   }
   if(!text.length&&e.j?.[0])text.push('Largest world-space step · '+e.j[1]+' · '+e.j[2]+' mm')
   if(e.retry)text.push('Extra optical print '+(e.retry.accept?'selected':'rejected')+' · '+e.retry.reason)
   show('contact',text.join('   /   '))
 }
 function update(){
   const e=frames[index-first]
   $('retry').hidden=!e.retry
   if(!e.retry&&pane==='retry')pane='original'
   const a=list(e)
   for(const name of ['original','remaining','retry'])$(name).classList.toggle('active',name===pane)
   const option=scene.options[scene.selectedIndex]
   if(!option||+option.dataset.cut!==e.s)scene.selectedIndex=Array.from(scene.options).findIndex(o=>+o.dataset.cut===e.s)
   if(document.activeElement!==field)field.value=index
   track.value=index
   show('time',sec(index))
   $('prev').disabled=index===first;$('next').disabled=index===last-1
   for(const [j,q] of a.entries()){
      const [id,x,y,site,k,b,r,after,score]=q
      const row=rows[j]
      row.classList.toggle('active',j===selected)
      row.children[1].children[0].textContent=site
      row.children[1].children[1].textContent=defects[k][0]+'  ·  '+x+', '+y
      row.children[2].innerHTML=score==null?r.toFixed(1)+'/100':r.toFixed(1)+' → <span class="'+(score<r?'better':score>r?'higher':'')+'">'+score.toFixed(1)+'</span>'
   }
   marks(a)
   const [,x,y,site,k,b,r,after,score]=a[selected]
   const [label,unit,expect,response]=defects[k]
   show('name',label);show('where',site+'  /  '+x+', '+y)
   show('camera','Camera · '+expect)
   show('action',(pane==='remaining'?'Possible adjustment · ':'Response · ')+response)
   show('measure',unit+' · '+b+(score==null?'':' → '+after)+'   /   Risk '+r+(score==null?'':' → '+score)+' out of 100')
   const improved=e.points.filter(p=>p[8]<p[6]).length
   $('readout').innerHTML=[['Scene samples',e.n],['Mean light',e.b[0].toFixed(1)+' → '+e.v[0].toFixed(1)],['Lower risk',improved+' / 10'],['Final signature',e.v[4]]].map(([k,v])=>'<section><span>'+k+'</span><b>'+v+'</b></section>').join('')
   contacts(e)
 }
 function pause(){serial++;running=false;source.pause();show('play','Play')}
 function go(i){
   if(!Number.isFinite(i))return
   pause();index=clamp(i);source.currentTime=(index-first+.24)/60
   update()
 }
 function showSource(el){
    if(source===el)return
    pause();source=el
    $('picture').classList.toggle('draft',el===proof)
    $('before').classList.toggle('active',el===proof)
    $('after').classList.toggle('active',el===film)
    $('status').hidden=true
    go(index)
 }
 function marksOff(){panel.hidden=!panel.hidden;show('marks',panel.hidden?'Show marks':'Hide marks');update()}
 function modeButton(name){$(name).onclick=()=>{pane=name;selected=0;update()}}
 for(const k of ['original','remaining','retry'])modeButton(k)
 const play=async()=>{
    if(running){pause();return}
    if(index===last-1)go(first)
    const key=++serial
    source.playbackRate=+$('speed').value
    try{await source.play()}catch(ex){if(ex.name!=='AbortError')error(ex.message);return}
    if(key!==serial)return
    running=true;show('play','Pause')
    const tick=(now,frame)=>{
       if(key!==serial||!running)return
       const n=clamp(first+Math.floor(((frame?.mediaTime??source.currentTime)+.00012)*60))
       if(n!==index){index=n;update()}
       if(source.requestVideoFrameCallback)source.requestVideoFrameCallback(tick);else requestAnimationFrame(tick)
    }
    tick()
 }
 $('prev').onclick=()=>go(index-1)
 $('next').onclick=()=>go(index+1)
 track.oninput=()=>go(+track.value)
 field.onchange=()=>{go(+field.value);field.value=index;field.blur()}
 field.onkeydown=e=>{if(e.key==='Enter')field.blur()}
 scene.onchange=()=>go(+scene.value)
 $('speed').onchange=()=>source.playbackRate=+$('speed').value
 $('play').onclick=play;$('marks').onclick=marksOff
 $('before').onclick=()=>showSource(proof);$('after').onclick=()=>showSource(film)
 document.addEventListener('keydown',e=>{
   if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,select,textarea'))return
   const d=e.shiftKey?60:1
   switch(e.key.toLowerCase()){
     case ' ':play();break
     case 'arrowleft':go(index-d);break
     case 'arrowright':go(index+d);break
     case 'd':marksOff();break
     case 'b':showSource(source===film?proof:film);break
     default:return
   }
   e.preventDefault()
 })
 for(const [media,url] of [[film,movie],[proof,base]]){
    media.onended=()=>{if(source===media){pause();index=last-1;update()}}
    media.onerror=()=>{if(media===source)error('Cannot open '+url+'. Keep this page beside both MP4 files.')}
    media.onloadeddata=()=>{if(source===media)$('status').hidden=true}
    media.src=url
 }
 update()
 if(!film.readyState)await new Promise((resolve,reject)=>{film.addEventListener('loadedmetadata',resolve,{once:true});film.addEventListener('error',()=>reject(Error('Video not beside the ledger: '+movie)),{once:true})})
 go(index)
 window.ready=true
}
render().catch(e=>error(String(e)))

