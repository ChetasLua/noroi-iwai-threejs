import {vec,mix,sin,cos,sqrt,abs,PI,tau,random,group,ell,Quilt,profile,ease,pulse} from './math.js'
import {ink,material} from './surface.js'
import {Pelt,section,tendril,darkHide,cartilage} from './pelt.js'

const frost=material('#d6f6ff',`
 float fibres=1.-smoothstep(.034,.13,fwidth(st.x));
 float split=st.x*16.+.391*sin(8.4*st.y+2.*st.x);
 float shaft=(noise(vec2(split,st.y*2.7))-.5)*fibres;
 float chalk=.072*sin(st.x*43.+2.43*st.y)*fibres+.297*shaft;
 col=base*(.491+.149*soft+.112*l+chalk)+shineEdge*.133;
 float marbling=noise(vec2(11.*st.x+sin(2.*st.y),5.*st.y));
 float wick=min(st.x,1.-st.x);
 col*=.329+.526*smoothstep(.004,.212,wick+.114*(marbling-.4))+.137*marbling;
 col*=.574+.426*smoothstep(.035,.42,st.y+.24*shaft);
 col+=vec3(.02,.08,.13)*H((st.y-.63)/.243)*marbling;
 `)
const smoke=()=>material('#9aaeca','float flash=H((st.y-.39-.24*sin(local.z*16.))/.112);col=base*(.09+.22*l+.15*flash)+vec3(.76,.93,1.)*(.46*shine+.087*edge);')
const width=profile([[-.756,.012],[-.624,.486],[-.38,.7],[-.115,.824],[.19,.826],[.46,.786],
 [.768,.636],[.942,.408],[1.067,.014]])
const fore=profile([[-.756,-.258],[-.562,.214],[-.368,.525],[-.12,.658],[.12,.64],[.316,.662],
 [.66,.546],[.851,.387],[.962,.123],[1.067,-.258]])
function scalp(x,y,back=false){
 const r=width(y),u=abs(x),k=sqrt(Math.max(0,1-(u/r)**2))
 if(back)return -.258-1.17*r*k
 const g=(a,b,w,h)=>pulse(u,a,w)*pulse(y,b,h)
 const plane=.104*g(.601,-.059,.196,.217)-.153*g(.427,.266,.248,.134)
   +.041*g(.483,.096,.18,.078)-.026*g(0,.526,.064,.201)
   +.073*g(.334,.431,.27,.097)+.152*g(0,.052,.186,.245)-.031*g(.24,.018,.062,.154)
 return -.258+(fore(y)+.258)*k+plane*ease(.0,.41,k)
}

// The inner and outer canthi meet at both extremes of a folded aperture.
// A small convex cornea sits between two lids that turn back into the head.
const high=profile([[0,.181],[.13,.239],[.38,.305],[.62,.349],[.85,.368],[1,.357]])
const low=profile([[0,.181],[.21,.151],[.416,.146],[.66,.186],[.887,.283],[1,.357]])
const corneaDepth=(x,y)=>.638-.493*(x-.42)-1.243*(x-.42)**2-1.93*(y-.252)**2
function eyePoint(s,u,w,fold,d=0){
 const x=.229+.414*u,opening=high(u)-low(u)
 const taper=ease(0,.134,u)*ease(1,.865,u)
 const y=low(u)+opening*mix(w,.204,fold)+d*taper
 const z=corneaDepth(x,y)
 const rim=.009+.022*pulse(abs(d),.034,.034)
 const depth=mix(scalp(x,y)+.004,z+(d?rim:0),ease(0,.079,u)*ease(1,.923,u))
 return vec(s*x,y,mix(depth,scalp(x,y)+.003,ease(.032,.153,abs(d))))
}
function eyes(head,pose){
 const globe=new Quilt(),lids=new Quilt(),tear=new Quilt()
 for(const s of [-1,1]){
   globe.patch(60,21,(u,w)=>{
     const shut=eyePoint(s,u,w,1)
     return [eyePoint(s,u,w,0),[u,w,s,shut.y],shut]
   })
   for(const up of [0,1]){
     lids.patch(60,14,(u,w)=>{
       const d=(up?1:-1)*(.001+.151*w**1.53)
       const at=k=>eyePoint(s,u,up,k,d)
       return [at(0),[u,w,up,d],at(1)]
     })
   }
   tear.patch(38,4,(t,w)=>{
     const u=.063+.811*t
     const at=k=>{
       const p=eyePoint(s,u,0,k,-.004-.009*w*sin(t*PI))
       p.z+=.004
       return p
     }
     return [at(0),[t,w,0,0],at(1)]
   })
 }
 const opts={pose,defs:{FOLD:1,TAGGED:1}}
 const pupil=material('#61ceff',`
   float side=D.z;
   vec2 pt=vec2(q.x,mix(q.y,D.w,shut));
   vec2 uv=(pt-vec2(.421+side*gaze.x,.247+gaze.y))/vec2(.129,.134);
   float r=length(uv),a=atan(uv.y,uv.x);
   float line=min(.163,.57*fwidth(r));
   float pit=.522-.084*anger;
   float rays=sin(a*39.+1.39*sin(a*7.+r*9.));
   float flutes=(.23*rays+.54*noise(uv*21.))*(1.-smoothstep(.071,.24,fwidth(r)));
   float light=C(.332-.81*uv.y+.573*flutes);
   vec3 ice=mix(vec3(.035,.162,.347),vec3(.249,.914,1.134),light);
   ice+=vec3(.41,.75,.973)*(.32*H((r-.701)/.153)+.49*H((r-pit-.073-.017*rays)/.043));
   ice=mix(ice,vec3(.029,.082,.211),smoothstep(.811-line,.985+line,r));
   // Most of a canine globe is pigmented. A narrow nictitating fold
   // meets the lower lid; the iris, not a white wedge, carries the light.
   vec3 white=mix(vec3(.254,.422,.61),vec3(.049,.087,.146),smoothstep(.157,.453,abs(D.x-.5)));
   white=mix(white,vec3(.193,.131,.176),1.-smoothstep(.023,.157,D.x+.058*D.y));
   col=mix(ice,white,smoothstep(.97-line,1.051+line,r));
   col=mix(vec3(.004,.012,.038),col,smoothstep(pit-.03-line,pit+.024+line,length(uv*vec2(1.09,.9))));
   col*=1.-.613*smoothstep(.503,.996,D.y)-.148*H(D.y/.117);
   // Light and camera are transformed into the head frame. The reflection
   // travels across the cornea even when the iris is holding its target.
   vec2 h=uv*vec2(side,1.);
   vec2 glint=vec2(.357*halfEye.x-.096,.247+.214*halfEye.y);
   vec2 spot=h-glint-.037*side*vec2(.992+.38*h.y,.356+h.x*.237);
   spot.x+=.26*spot.y;
   float gleam=1.-smoothstep(.109-line,.137+line,length(spot*vec2(.87,1.18)));
   vec2 glassUV=abs(spot-vec2(.064,.026));
   float pane=(1.-smoothstep(.144,.171,glassUV.x+glassUV.y*.32))*(1.-smoothstep(.059,.077,glassUV.y));
   gleam+=.137*pane+(.181-.133*side)*bell(spot,vec2(-.174,.066),vec2(.077,.035));
   float paneEdge=H((spot.y-.099+.161*spot.x)/.037)*H((spot.x-.178)/.427);
   gleam+=.54*paneEdge*(.52+.48*sin(29.4*spot.x))+.08*H((h.y+.48-.141*h.x)/.055);
   gleam+=.82*bell(spot,vec2(.206,.078),vec2(.058));
   gleam+=.69*bell(h,vec2(.38,-.369),vec2(.119,.057));
   col+=vec3(.156,.279,.417)*H((h.y-.38+.204*h.x*h.x)/.096)*H(h.x/.897);
   col+=vec3(1.24,1.42,1.61)*gleam+.19*shine;
   col+=vec3(.238,.32,.41)*H((h.y+.51-.23*h.x*h.x)/.051)*H((h.x-.223)/.248);
 `,opts)
 pupil.vertexShader='varying vec3 halfEye;\n'+pupil.vertexShader.replace('world=mat.xyz;',`
    world=mat.xyz;
    halfEye=normalize((normalize(cameraPosition-world)+L)*mat3(modelMatrix));
 `)
 pupil.fragmentShader='varying vec3 halfEye;\n'+pupil.fragmentShader
 globe.mesh(head,pupil)
 lids.mesh(head,material('#0b1020',`
   float wet=noise(vec2(D.x*34.,D.w*73.));
   float thick=mix(.012,.026,D.z)*(.633+.607*D.x)+.005*wet;
   float d=abs(D.w);
   float roll=smoothstep(thick-.006,thick+.006,d);
   col=mix(vec3(.008,.012,.029),base*direct*(.96+.9*soft),roll);
   float ridge=H((d-.072)/.031)*(.024+.053*D.z)*(.52+.646*wet);
   col+=key*ridge*soft;
   col+=vec3(.031,.106,.147)*H((d-.037)/.026)*H((D.x-.37)/.321)*(1.-D.z);
   col+=.058*shineEdge+.063*key*H((d-thick)/.0031)*wet*soft;
   col*=.745+.242*wet+.12*H((D.x-.5)/.154);
 `,opts))
 tear.mesh(head,material('#79acdc',`
  float drop=H((D.x-.23)/.17)+.76*H((D.x-.69)/.087);
  float wet=noise(vec2(D.x*29.,D.y*4.));
  float hold=smoothstep(.012,.132,D.x)*(1.-smoothstep(.87,1.,D.x));
  col=base*(.092+1.06*drop*hold)*H((D.y-.484-.101*wet)/(.37+.231*wet))+.263*shine;
  col+=vec3(.32,.49,.61)*H((D.x-.279)/.024)*H((D.y-.57)/.26);
 `,opts))
 // Sloping guard hairs are skinned to the two moving edges. A few 
 // cross the junction to the cheek. The wet rim itself remains bare.
 const brush=new Quilt(),r=random(205726)
 for(const s of [-1,1])for(let up=0;up<=1;up++)for(let k=0;k<475;k++){
    const root=r(.014,.998),depth=r(up?.034:.024,.147)
    const comb=r(.038,.19)*(up?1:.76)*ease(1.09,.869,root)
    const drift=r(.017,.063),elevation=r(.003,.015)
    const rad=r(.004,.027),ashen=r(.031,.197)
    brush.patch(1,4,(u,t)=>{
       const i=Math.min(.998,Math.max(.001,root+comb*t+rad*(2*u-1)*(1.01-t)))
       const h=depth+drift*t
       const P=fold=>{
          const q=eyePoint(s,i,up,fold,(up?1:-1)*h)
          q.z+=.0009+t*elevation+.006*sin(PI*t)
          q.x+=s*.026*t*t*ease(.856,.973,root)
          return q
       }
       return [P(0),[t,ashen,up,h],P(1)]
    })
 }
 const lidguard=brush.mesh(head,material('#18233b',`
   float loft=smoothstep(.028,.148,D.w);
   col=base*mix(fill,key,soft)*(.402+.412*loft+.489*D.x+1.733*D.y);
   col+=vec3(.34,.47,.67)*D.y*soft*H((D.x-.62)/.319)*(.37+.62*loft);
   col*=.731+.269*loft;
   col+=shineEdge*.046;
 `,opts))
 lidguard.name='Socket / folded guard hairs'
}

function visage(head,fur,pose){
 const crown=material('#192135',`
    vec2 hairline=vec2(108.*q.x/(1.06+.71*max(0.,q.y))+.81*sin(4.*q.y),11.*q.y);
    float micro=(noise(hairline)-.5)*(1.-smoothstep(.34,1.48,length(fwidth(hairline))));
    float bridge=bell(q,vec2(.083,.226),vec2(.109,.136));
    float socket=bell(q,vec2(.434,.241),vec2(.252,.136))*smoothstep(.03,.268,local.z);
    col=base*mix(fill,key,soft)*(.552+.783*soft+.256*micro);
    col+=key*vec3(.056,.073,.114)*powc(spec,11.)+.183*shineEdge;
    col*=1.-.219*bridge-.463*socket;
    col+=socket*vec3(.024,.063,.092)*(.4+.6*soft);
 `)
 new Quilt().patch(112,79,(u,r)=>{
   const y=mix(-.756,1.067,r),a=tau*(u-.5),x=width(y)*sin(a)
   return [vec(x,y,scalp(x,y,cos(a)<0))]
 }).mesh(head,crown)
 eyes(head,pose)
 const pelt=new Pelt(head,fur,7866),{r}=pelt,mark=new Quilt()
 for(let j=0;j<2620;j++){
   const y=r(-.608,1.034),x=width(y)*r(-.989,.989),s=Math.sign(x),u=abs(x)
   if(u>.132&&u<.72&&abs(y-(.248+.381*(u-.411)))<.173)continue
   if(y<0&&u<.42||y>.19&&u<.377&&y<.958)continue
   const z=scalp(x,y),n=vec(x,y-.164,z+.263).normalize()
   const outer=ease(.41,.805,u),beard=ease(.08,-.57,y)
   const len=r(.086,.147)+outer*.138+beard*.127
   const d=vec(s*(u*1.61+.234),y*1.67+.04+r(-.11,.129),-.296-.91*u-.74*y*y).setLength(len)
   pelt.comb(vec(x,y,z),d,n,r(.006,.021),r(.008,.093)+beard*.086,.018,3)
 }
 // The crest grows out of short, split forehead fur rather than a
 // smooth helmet. Clip the guards below the heights of the ivory mark.
 for(let i=0;i<714;i++){
   const x=r(-.399,.399),y=r(.386,.937)
   if(y<.348+.331*abs(x))continue
   const dx=.188*x+r(-.009,.009),dy=r(.039,.103)
   const z=scalp(x,y)
   pelt.comb(vec(x,y,z+.0008),vec(dx,dy,scalp(x+dx,y+dy)-z),
      vec(x,.31,.83),r(.003,.013),r(.009,.096),.006,3)
 }
 for(const s of [-1,1]){
   // Three ranks of drawn guides: swept temple, long cheek, drooping jowl.
   // Keep the bright broken crest clear of the socket in side view.
   for(let layer=0;layer<3;layer++){
     for(let i=0;i<8;i++){
       const fan=.531-i*.134+.029*layer+r(-.036,.034)
       const x=.624-.118*fan*fan+.041*layer
       const p=vec(s*x,fan,scalp(x,fan)-.028-.265*layer)
       const n=vec(s*.72,fan*.72,.764-.204*layer).normalize()
       const flare=pulse(fan,.036,.411)
       const reach=.247+.076*layer+.178*flare+r(-.068,.087)
       const d=vec(s*reach,fan*(.461+.036*layer)-.094+r(-.062,.068),-r(.491,.813)-.107*layer)
       pelt.tuft(p,d,n,r(.103,.167),r(.027,.146)+.127*pulse(fan,-.346,.203),6,.096)
     }
   }
   // Silhouette breaks: a few outward, curling locks at the zygoma.
   // Back-combed underfur alone foreshortens into a column on the dolly.
   for(const [x,y,z,reach,lift,w] of [[.69,.341,.219,.68,.326,.117],
     [.762,.213,.084,.817,.111,.129],[.657,.018,.166,.728,.065,.167],
     [.696,-.114,.074,.724,-.236,.159],[.619,-.287,.049,.659,-.434,.182],
     [.492,-.451,.168,.572,-.559,.143]]){
      const root=vec(s*x,y,z),n=vec(s*.48,y*.7,.83)
      const d=vec(s*reach*r(.631,.809),lift*.783+r(-.046,.032),-r(.339,.598))
      pelt.tuft(root,d,n,w*.83,r(.058,.171),5,.087)
   }
   for(let j=0;j<224;j++){
     const x=r(.487,.735),y=r(-.438,.117),n=vec(s*x,y,.609)
     pelt.comb(vec(x*s,y,scalp(x,y)),vec(s*r(.146,.381),y*.665-.061,-r(.257,.531)),n,
        r(.014,.041),r(.077,.249),.044,4)
   }
   for(let j=0;j<16;j++){
     const t=j/15,x=.196+t*.424,y=.267+.167*t+.034*sin(t*PI)+r(.0,.043)
     const p=vec(s*x,y,scalp(x,y)-.011)
     const d=vec(s*r(.203,.36),r(.112,.194),-.145-.185*t)
     pelt.tuft(p,d,vec(s*x,.234,.687),r(.039,.071),r(.103,.213),2,.035)
   }
   for(let j=0;j<8;j++){
     const x=r(.09,.49),y=.923-.31*x+r(-.037,.069)
     const p=vec(s*x,y,scalp(x,y)-.079)
     pelt.tuft(p,vec(s*(.08+.283*x),r(.178,.298),-r(.318,.581)),vec(s*x,.82,.41),r(.045,.088),r(.033,.108),3,.092)
   }
   for(let j=0;j<34;j++){
     const x=r(.038,.382),y=r(.334,.505)+.177*x
     if(y>.361&&x<.286)continue
     const p=vec(x*s,y,scalp(x,y)+.002)
     pelt.comb(p,vec(s*r(.109,.221),r(.128,.247),-.128),vec(s*x,.33,.79),r(.008,.019),r(.045,.158),.032,4)
   }
   // The ivory crest hugs the brow; no forward-facing card in profile.
   for(const [x0,x1,y0,y1,w] of [[.062,.254,.472,.888,.044],[.228,.367,.545,.706,.031]]){
     mark.patch(8,25,(u,t)=>{
       const x=s*(mix(x0,x1,t)+w*(u*2-1)*sin(t*PI)**.8)
       const y=mix(y0,y1,t)-.038*sin(t*PI)+.005*cos(17*t+4*u+s)*sin(t*PI)
       return [vec(x,y,scalp(x,y)+.014)]
     })
   }
 }
 mark.patch(10,29,(u,t)=>{
    const x=(2*u-1)*.053*sin(PI*t)**.87+.002*sin(47*t+3*u),y=.455+.529*t
    return [vec(x,y,scalp(x,y)+.017)]
 })
 mark.mesh(head,frost)
 // White guard hairs run obliquely out of the mark, some dying into blue.
 const fringe=new Quilt(),seed=random(892533)
 for(const s of [-1,1])for(const [x0,x1,y0,y1,w,n] of [
    [0,0,.455,.984,.053,91],[.062,.254,.472,.888,.044,112],
    [.228,.367,.545,.706,.031,51]]){
    for(let j=0;j<n;j++){
      const band=seed(x0?-1:0,1)
      const f=seed(.009,.851),length=seed(.08,.276),arc=seed(-.008,.008)
      const rad=seed(.0021,.0116),tone=seed(.164,.684)
      const h=seed(.012,.025),rise=seed(.009,.024)
      fringe.patch(1,4,(u,t)=>{
        const l=f+t*length
        const side=w*band*Math.max(.001,sin(f*PI))**.722
        const len=Math.min(l,1)
        const x=s*(mix(x0,x1,l)+side*(1.+.306*t)+rad*(u-.5)*(1.006-t)+arc*t*t)
        const y=Math.min(1.004,mix(y0,y1,l)-(x0?.038:0)*sin(len*PI))
        return [vec(x,y,scalp(x,y)+h+rise*t),[tone,abs(band),t,len]]
      })
    }
 }
 fringe.mesh(head,material('#cce9fa',`
    float strands=smoothstep(.007,.389,D.w);
    float edgeTint=smoothstep(.51,1.,D.y);
    col=base*(.21+.47*soft+.172*l+.211*D.x)*(.413+.571*strands);
    col+=key*.23*D.x*powc(spec,9.)+vec3(.066,.092,.133)*D.z;
    col*=.681+.341*(1.-edgeTint);
    col*=.834+.31*D.x;
 `,{defs:{TAGGED:1}})).name='Crest / split ivory filaments'
 // Cross the comb direction at the two visible root lines. Shorter
 // filaments are rooted below the skin instead of in the outside planes.
 const scruff=new Pelt(head,fur,6987632),pick=scruff.r
 for(const s of [-1,1]){
   // Short, bristly cheek down meets the recess below the orbit.
   for(let i=0;i<617;i++){
     const x=pick(.21,.694),frac=(x-.229)/.414
     const y=low(Math.min(.999,Math.max(.001,frac)))-pick(.072,.243)
     const z=scalp(x,y),size=pick(.041,.138)
     const u=Math.min(.764,x+size),v=y+pick(-.086,.008)
     const start=vec(s*x,y,z-.003)
     const d=vec(s*(u-x),v-y,scalp(u,v)-z+pick(.009,.057))
     scruff.comb(start,d,vec(s*x,y+.1,.839),pick(.002,.011),pick(.042,.169),pick(.016,.032),4)
   }
   for(let i=0;i<344;i++){
     const x=pick(.063,.544),y=.866-.219*x+pick(-.069,.077)
     if(x<.214&&y<.873 || x>width(y)*.932)continue
     const z=scalp(x,y)-.021,fall=pick(-.024,.052)
     const rake=pick(.085,.164),lift=pick(.097,.216)
     const d=vec(s*rake,lift,-.158-.64*lift)
     scruff.comb(vec(s*x,y,z),d,vec(s*x,y*.86,.79),pick(.004,.017),pick(.006,.102),.066+fall,5)
   }
   for(let i=0;i<171;i++){
     const t=pick(),x=.171+.432*t,y=.271+.148*t+.042*sin(PI*t)+pick(-.009,.047)
     const d=vec(s*pick(.062,.176),pick(.054,.116),-.116)
     scruff.comb(vec(s*x,y,scalp(x,y)-.012),d,vec(s*x,.17,.748),pick(.003,.011),pick(.005,.071),pick(.023,.04),4)
   }
 }
 for(let j=0;j<1196;j++){
    const x=pick(-.51,.51),y=pick(.581,.991)-.071*abs(x)
    if(abs(x)>.87*width(y))continue
    const Z=scalp(x,y)
    const n=vec(x,y-.17,Z+.263).normalize()
    const dx=pick(-.031,.031)+.264*x,dy=pick(.047,.151)
    const end=Math.min(.998,y+dy)
    const dz=Math.min(.073,scalp(x+dx,end)-Z)
    const anchor=vec(x,y,Z+pick(-.012,.003))
    const v=vec(dx,dy,dz+pick(-.034,.016))
    scruff.comb(anchor,v,n,pick(.004,.017),pick(.004,.129),pick(.008,.029),4)
 }
 const curl=new Pelt(head,fur,8848151),spread=curl.r
 for(let j=0;j<512;j++){
    const x=spread(-.463,.418),y=spread(.799,.967)-.201*x*x
    if(abs(x)>=width(y)*.908)continue
    const n=vec(x,y-.354,.139).normalize()
    const root=vec(x,y,scalp(x,y)-.087)
    const sway=.039*sin(28*x)+.117*x+spread(-.042,.048)
    const d=vec(sway,spread(.034,.191)-.16*x*x,-spread(.181,.438))
    curl.comb(root,d,n,spread(.006,.031),spread(.021,.119),spread(.047,.12),5)
 }
 curl.finish()
 scruff.finish()
 // Fill the occiput all the way to the nape. The rear quarter sees
 // *between* the ears and the long side guides when the skull turns.
 for(let row=0;row<6;row++){
   for(let j=-8;j<=8;j++){
     const a=.185*j+r(-.084,.083)
     const y=.955-.156*row+r(-.047,.049),x=width(y)*sin(a)
     const p=vec(x,y,scalp(x,y,true))
     const n=vec(sin(a),y-.03,-cos(a)).normalize()
     const d=vec(sin(a)*r(.181,.411),.371*y-.148+r(-.104,.071),-r(.548,.896))
     pelt.tuft(p,d,n,r(.117,.216),r(.029,.092),3,.105)
   }
 }
 // Bridge the side seam under each ear. These locks lie flush where
 // the lateral cheek fan and the swept nape have opposite root normals.
 for(const s of [-1,1])for(let i=0;i<18;i++){
   const y=.643-.063*(i%9)+r(-.018,.021),a=1.337+.301*Math.floor(i/9)
   const x=s*width(y)*sin(a),p=vec(x,y,scalp(x,y,cos(a)<0))
   const n=vec(s,y*.34,cos(a))
   pelt.tuft(p,vec(s*.116,y*.39-.085,-r(.328,.586)),n,r(.058,.106),r(.024,.097),2,.035)
 }
 // Short fur crosses the stop and grows away from the inner eye corners.
 // Hold it close enough that the forehead mark stays unbroken.
 for(const s of [-1,1])for(let i=0;i<149;i++){
   const x=r(.005,.276),y=r(.148,.373)+.294*x
   if(x>.142&&y<.287+.24*x)continue
   const p=vec(x*s,y,scalp(x,y)+.002)
   const d=vec(s*r(.043,.11),r(.058,.121),scalp(x+.069,y+.092)-p.z)
   pelt.comb(p,d,vec(s*x,.1,.83),r(.005,.016),r(.009,.083),.012,3)
 }
 pelt.finish()
}

function pinna(head,s,fur){
 const root=group(head,s*.526,.579,-.249)
 const flex={value:0}
 root.userData.flex=flex
 const guard=fur.clone()
 guard.uniforms={...fur.uniforms,flex}
 guard.defines={CARTILAGE:1}
 const pelt=new Pelt(root,guard,1079+s),{r}=pelt
 const skin=material('#4d374d',`
   float edgeDist=abs(D.x);
   float velvet=sin(23.*D.x+4.*D.y)*.038+.174*noise(local.xy*vec2(21.,11.));
   float hollow=H((D.x+.05)/.56)*H((D.y-.34)/.43);
   vec3 inner=mix(vec3(.368,.218,.234),vec3(.091,.038,.071),hollow);
   inner+=vec3(.127,.044,.032)*H((edgeDist-.588)/.091)*H((D.y-.39)/.35);
   float edgeMask=smoothstep(.52,.836,edgeDist+.1*D.y);
   col=mix(inner,vec3(.086,.117,.224),max(edgeMask,D.z));
   col*=mix(fill,key,soft)*(.51+.61*soft+velvet);
   col+=key*(.124*H((edgeDist-.794)/.095)+.071*D.w)+.18*shineEdge;
 `,{pose:{flex},defs:{TAGGED:1}})
 skin.vertexShader='uniform float flex;\n'+skin.vertexShader.replace('vec4 mat=modelMatrix',cartilage+'vec4 mat=modelMatrix')
 function dish(x,t,back){
    const half=.368*(1.004-t)**.941+.086*sin(t*PI)
    const rim=pulse(abs(x),.788,.19)
    const z=.168-.067*t-.237*t*t-.083*x*(1-t)
    const roll=.047*pulse(x+.27*t,.397,.143)*pulse(t,.323,.241)
    const relief=back?-.24*sqrt(Math.max(0,1-x*x)):.173*(x*x-1)+.093*rim*ease(1,.867,abs(x))+roll
    return vec(s*(x*half+.263*t+.066*sin(t*PI)),1.258*t+.036*x*(1-t),z+relief*(1-t))
 }
 const ear=new Quilt()
 for(let back=0;back<2;back++){
   ear.patch(30,26,(u,t)=>{
     const x=2*u-1
     return [dish(x,t,back),[x,t,back,pulse(abs(x),.32,.083)*pulse(t,.36,.17)]]
   })
 }
 ear.mesh(root,skin)
 for(let i=0;i<217;i++){
    const y=r(.021,.917),x=r(-1,1),edge=abs(x)>.734,back=i%3===0
    if(!edge&&!back&&y>.293)continue
    const p=dish(x,y,back),n=vec(x*s,.35,back?-1:1)
    const d=vec(s*(.034-x*.051),r(.094,.159)*(1-.52*y),back?-.061:r(.012,.03))
    pelt.comb(p,d,n,r(.005,.018),edge?r(.054,.157):r(.018,.143),.016,4)
 }
 for(let k=0;k<63;k++){
   const x=r(-.892,.896),y=r(.062,.781)
   const n=vec(.312*x*s,.27,-1)
   pelt.comb(dish(x,y,1),vec(s*(.076-.123*x),r(.134,.245),-.128),n,r(.019,.058),r(.014,.101),.031,4)
 }
 // Fine medial/downwind ear fringes share the cartilage flex.
 for(let j=0;j<97;j++){
   const x=(j%2?1:-1)*r(.782,.967),t=r(.113,.86)
   const p=dish(x,t,0),lift=(1-t)*r(.178,.349)
   const q=dish(x*.61,t+lift,0)
   q.z+=r(.026,.064)
   pelt.comb(p,q.sub(p),vec(x*s,.173,.876),r(.005,.019),r(.081,.261),.025,4)
 }
 for(let k=0;k<12;k++){
   const x=r(-.762,.693),y=r(.073,.328)
   pelt.tuft(dish(x,y,0),vec(s*(x*-.128+.023),r(.171,.307),.056),
     vec(x*s,.36,.82),r(.039,.066),r(.095,.293),1,.026)
 }
 pelt.finish()
 return root
}

// One hinge for bone, cheek webs and saliva; a lifted lip uncovers the
// tooth roots without dragging the maxilla or the nose along with it.
const hingeY=-.337,hingeZ=-.122
const rotateLower=`
 vec3 hinged(vec3 a,float angle){
   vec2 joint=vec2(${hingeY},${hingeZ});
   a.yz=joint+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(a.yz-joint);
   return a;
 }
`
const snarl=`
 float pull=smoothstep(.056,.291,abs(p.x))*(1.-smoothstep(-.143,.026,p.y));
 float wrinkle=H((p.z-.854)/.267)*H((p.y-.004)/.143);
 p.y+=anger*(pull*(.024+.068*H((p.z-1.106)/.314))+.021*wrinkle*cos(29.*p.z+3.*abs(p.x)));
 p.x+=anger*sign(p.x)*wrinkle*.014;
`
function raise(m,pose){
 m.uniforms.anger=pose.anger
 m.vertexShader=m.vertexShader.replace('vec4 mat=modelMatrix',snarl+'vec4 mat=modelMatrix')
 return m
}

function nose(head){
 // The wings roll around two hooded, lateral slots. Sculpt depth and
 // pigmentation with one signed contour, including the caudal slit.
 const widthAt=profile([[-.179,.007],[-.14,.117],[-.079,.229],[-.027,.258],[.009,.28],[.046,.291],[.077,.292],[.106,.28],
   [.148,.239],[.178,.182],[.198,.108],[.207,.008]])
 const height=profile([[-.179,1.588],[-.128,1.682],[-.037,1.741],[.071,1.734],[.144,1.687],[.207,1.541]])
 const hide=material('#111422',`
   float d=D.x;
   vec2 freckle=local.xy+local.z*vec2(.377,.116);
   float pebble=noise(freckle*53.);
   float cobble=.691*noise(84.*freckle+.62*pebble)+.309*noise(94.*(local.xy+local.z*vec2(-.284,.078)));
   float grain=(cobble-.5)*(1.-smoothstep(.008,.03,fwidth(local.x)+fwidth(local.y)));
   float upper=smoothstep(-.092,.108,p.y);
   col=base*mix(fill,key,soft)*(.42+.76*soft+.44*upper+.37*grain);
   col+=vec3(.065,.077,.116)*soft*upper+.117*shineEdge;
   // Pebbled rhinarium: a wet micro-lobe on the raised cobbles and
   // a broader broken reflection of the sky across the upper plane.
   float lacquer=powc(spec+.141*grain+.059*(pebble-.5),31.);
   vec3 reflected=reflect(-v,n);
   float skyBand=H((reflected.y-.372+.23*grain+.24*(pebble-.5))/.138)*H(reflected.x/.688);
   col+=vec3(.153,.185,.247)*skyBand*upper;
   float band=H((p.y-.139+.497*q.x*q.x+.012*grain)/.023)*H((q.x-.119)/.148);
   col+=key*(.446*lacquer+.143*band*upper+.213*D.z*soft+.179*grain*upper+.219*H((d-1.042-.057*grain)/.088)*upper*smoothstep(.45,.73,cobble));
   col=mix(vec3(.005,.006,.015),col,smoothstep(.723,1.033,d));
   col*=1.-.54*D.y;
   col*=.58+.42*smoothstep(.063,.28,facing);
 `,{defs:{TAGGED:1}})
 head.userData.rhinarium=new Quilt().patch(126,56,(u,t)=>{
    const a=(u-.5)*tau,y=mix(-.179,.207,t),c=cos(a),x=widthAt(y)*sin(a),l=abs(x)
    const mid=.032+.023*pulse(l,.163,.075)-.054*ease(.169,.273,l)
    const h=(y-mid)/(.017+.046*pulse(l,.128,.081))
    const d=c<=0?3:Math.hypot((l-.169)/.104,h)
    const groove=pulse(l,0,.015)*ease(.131,-.068,y)
    const hood=pulse(d,1.095,.274)*ease(.0,.87,h)
    const relief= .024*hood-.109*ease(1.128,.414,d)-.014*groove
    const z=1.507+c*(c>0?height(y)-1.507:.183*widthAt(y)/.322)+relief*ease(0,.32,c)
    return [vec(x,y,z),[Math.min(3,d),groove,hood,c]]
 }).mesh(head,hide)
}

const upper=section([[.068,-.416,.419,.561],[.337,-.359,.369,.592],[.568,-.294,.294,.504],
 [.761,-.284,.203,.431],[.967,-.313,.128,.384],[1.154,-.348,.095,.383],
 [1.313,-.381,.128,.401],[1.421,-.367,.126,.346],[1.537,-.329,.022,.238],
 [1.589,-.294,-.047,.113],[1.613,-.266,-.173,.002]])
function padPoint(z,t){
 const a=t*1.887,h=Math.abs(t)
 const x=upper.width(z)*sin(a)
 const wrinkle=pulse(z,.881,.293)*sin(27*z+3.92*h)
 const pad=pulse(z,1.314,.201)*pulse(h,.702,.31)
 const y=mix(upper.bottom(z),upper.top(z),(cos(a)-cos(1.887))/(1-cos(1.887)))
 const cleft=ease(1.473,1.61,z)*h*h
 return vec(x*(1+.071*pad+.024*wrinkle),y+.012*wrinkle*(1-h)-.034*pad+.029*cleft,z)
}
const jaw=section([[-.238,-.532,-.384,.043],[-.053,-.756,-.361,.446],[.256,-.846,-.413,.508],
 [.643,-.808,-.468,.426],[.925,-.758,-.495,.373],[1.123,-.763,-.501,.342],
 [1.319,-.786,-.532,.289],[1.428,-.745,-.554,.199],[1.493,-.69,-.581,.086],[1.508,-.659,-.593,.001]])

const lip=()=>material('#150f19',`
 float crease=H((st.y-.53)/.113);
 float wave=sin(17.*local.z+.5*sin(31.*local.z));
 col=base*(.41+.62*soft)+vec3(.073,.038,.065)*smoothstep(.52,.95,st.y);
 float lacquer=noise(vec2(local.z*43.+local.x*38.,st.y*4.));
 col+=key*(.326*shine+.117*crease*(.41+.55*wave))+.116*shineEdge;
 col+=vec3(.354,.434,.512)*powc(lacquer,4.)*H((st.y-.518-.11*wave)/.081)*(.33+.82*soft);
 col*=.55+.45*smoothstep(.0,.2,st.y);
 `)
function snout(head,lower,fur,pose){
 const hide=raise(material('#222940',`
   float z=local.z;
   float pad=H((z-1.336)/.279)*smoothstep(.07,.268,q.x)*(1.-smoothstep(-.183,.014,p.y));
   float ridge=27.*z+3.92*abs(2.*st.x-1.);
   float wrinkle=H((z-.846)/.312)*H((p.y-.048)/.19)*anger;
   float crease=powc(.5+.5*cos(ridge),4.);
   vec2 strand=vec2(12.*z-16.*q.x,114.*p.y+12.*q.x-12.*z);
   float hairs=(noise(strand)+.59*noise(strand*1.74)-.795)*(1.-smoothstep(.41,1.57,length(fwidth(strand))));
   float plane=smoothstep(.16,.31,e+.083*hairs);
   col=mix(vec3(.049,.061,.111)*fill,base*key,.33*soft+.67*plane);
   col+=pad*vec3(.113,.133,.169)*(.31+.66*soft);
   col*=1.+.358*hairs-.47*crease*wrinkle;
   float snuff=H((z-1.461)/.193)*H((q.y+.11)/.19);
   col*=1.-.11*snuff-.086*H((q.y+.241)/.066);
   col+=vec3(.107,.158,.224)*soft*(.74*powc(.5+.5*sin(ridge),4.)*wrinkle+.63*powc(spec,13.));
   col+=.184*shineEdge;
   col*=1.-.47*smoothstep(1.47,1.57,z)*smoothstep(-.204,-.051,p.y);
   col*=1.-.44*H(q.x/.023)*smoothstep(1.48,1.6,z);
   col*=1.-.43*smoothstep(.893,.998,abs(2.*st.x-1.));
 `),pose)
 new Quilt().patch(61,88,(u,t)=>[padPoint(mix(.068,1.613,t),2*u-1)]).mesh(head,hide)
 nose(head)
 // The central furrow thins into the lip, rather than continuing
 // through the silhouette into the opening.
 new Quilt().patch(9,24,(u,t)=>{
    const a=u*tau,rad=.0063*(1.003-t**4)**.69
    return [vec(rad*cos(a),-.124-.166*t,
      1.616+.05*(1-t)**6+rad*sin(a)+.0016*sin(t*9.)-.014*t**8)]
 }).mesh(head,ink('#090c1b'))
 const whiskers=new Quilt(),follicles=new Quilt(),guard=new Quilt(),r=random(113481)
 const top=new Quilt(),bottom=new Quilt(),beard=new Pelt(lower,fur,303)
 const chin=darkHide.clone()
 chin.uniforms={...darkHide.uniforms}
 chin.fragmentShader=chin.fragmentShader.replace('if(setLight.x>.0){',`
    float fold=smoothstep(1.238,1.49,local.z)*smoothstep(-.727,-.643,local.y);
    col=mix(col,vec3(.107,.039,.071)*(.634+.51*soft),fold);
    if(setLight.x>.0){`)
 jaw.skin(lower,chin,56,38)
 for(const s of [-1,1]){
   top.patch(71,13,(u,t)=>{
     const z=mix(.094,1.613,u),p=padPoint(z,s)
     const roll=sin(t*PI),front=ease(1.319,1.612,z)
     p.x*=(1.016+.051*roll-.171*t*t)*ease(1.6131,1.611,z)
     p.z+=front*(.016*roll-.03*t*t)
     const sulcus=pulse(z,1.439,.086)
     p.y+=.034-(.118+.046*sulcus-.019*front)*t-.013*roll
     return [p]
   })
   bottom.patch(66,12,(u,t)=>{
     const z=mix(.047,1.508,1-(1-u)**1.54),front=ease(1.238,1.508,z)
     const x=mix(jaw.width(z),.679*sqrt(Math.max(0,1.508-z)),ease(1.407,1.497,z))*s*(.974+.066*sin(t*PI)-.213*t*t)
     const y=jaw.top(z)-.128+(.147+.063*pulse(z,.836,.362))*t+.021*sin(PI*t)+.059*front*(1-t)
     return [vec(x,y+.011*front*front,z+front*(.015*sin(t*PI)-.036*t*t))]
   })
   for(let j=0;j<12;j++){
     const row=Math.floor(j/4),z=1.093+(j%4)*.116+row*.033+r(-.012,.017)
     const p=padPoint(z,s*(.568+.135*row+.044*(j%4)+r(-.041,.032)))
     const length=r(.276,.621)*(1-.084*row)
     // Root dots follow the same skin lift as the whiskers themselves.
     follicles.patch(8,5,(u,v)=>{
        const a=u*tau,b=PI*v
        return [p.clone().add(vec(.009*sin(b)*cos(a),.009*cos(b),.013*sin(a)*sin(b)))]
     })
     tendril(whiskers,p,p.clone().add(vec(s*length*.56,r(.046,.137),-.087)),
       p.clone().add(vec(s*length,r(-.218,-.078)-.063*row,-r(.216,.527))),.0037)
   }
   for(let j=0;j<986;j++){
     const z=r(.659,1.606),a=r(.036,.983),length=r(.034,.141)
     const width=r(.003,.015),lean=r(-.077,.081),tone=r(.111,.824),lift=r(.004,.019)
     guard.patch(1,4,(u,h)=>{
       const f=a+(u-.5)*width*(1-h)+lean*h
       const p=padPoint(z-length*h,s*f)
       p.x+=s*(.001+lift*(.57*h+.62*sin(PI*h)))
       p.y+=.004*(1-a)*h
       p.z+=.012*h+.006*sin(PI*h)+.011*ease(1.46,1.59,z)
       return [p,[tone,h,a,0]]
     })
   }
   for(let j=0;j<4;j++){
     const x=(.403+.061*j)*s,y=.382+.032*j,z=scalp(x,y)
     tendril(whiskers,[x,y,z],[x+s*.111,y+.172,z+.041],[x+s*.317,y+.268,z-.155],.0031)
   }
   for(let j=0;j<136;j++){
     const z=r(.203,1.46),a=s*r(1.21,PI)
     const p=jaw.surface(z,a),n=vec(sin(a),cos(a),.103)
     const d=vec(s*.047,-r(.056,.15),-r(.159,.327))
     if(j%10===0)beard.tuft(p,d,n,r(.045,.089),r(.062,.198),1,.023)
     else beard.comb(p,d,n,r(.012,.039),r(.067,.234),.026,4)
   }
 }
 top.mesh(head,raise(lip(),pose));bottom.mesh(lower,lip())
 follicles.mesh(head,raise(material('#090b15','col=base;'),pose))
 guard.mesh(head,raise(material('#344467',`
   float speck=H((local.z-1.343)/.211)*smoothstep(.063,.278,q.x);
   col=base*mix(fill,key,soft)*(.312+.235*soft+.546*D.x+.213*speck)+.058*shineEdge;
   col+=vec3(.099,.128,.159)*D.x*D.y*(.5+.53*speck);
   col*=.781+.299*D.y-.25*smoothstep(.76,.99,D.z);
 `,{defs:{TAGGED:1}}),pose)).name='Maxilla / raised whisker pads'
 whiskers.mesh(head,raise(smoke(),pose))
 beard.finish()
}

const enamel=material('#e5d9be',`
 float t=st.y;
 float collar=smoothstep(.122,.469,t);
 float flute=powc(.5+.5*cos(24.*st.x+1.3*t),3.);
 vec3 cold=mix(vec3(.219,.215,.271),vec3(.491,.506,.639),soft);
 vec3 ivory=mix(cold,base,smoothstep(-.243,.664,e));
 col=ivory*mix(vec3(.512,.329,.397),vec3(1.),collar)*(.931+.061*flute);
 col+=key*(.246*powc(spec,56.)+.049*flute*soft)*collar+.104*shineEdge;
 col*=.52+.48*smoothstep(.036,.33,facing);
 col*=.73+.147*soft;
 col*=.731+.269*smoothstep(.237,.496,t+.031*flute);
 col*=1.-.206*(1.-smoothstep(.134,.279,q.x));
 col*=.159+.841*smoothstep(.692,1.331,local.z);
 col*=.937+.073*sin(local.x*77.+2.5)*smoothstep(1.32,1.48,local.z);
 // A narrow translucent ivory edge but no emissive white tooth line.
 col+=vec3(.086,.062,.054)*soft*smoothstep(.71,.97,t);
 float bridge=H((t-.563-.037*sin(7.*st.x))/.17);
 float wetLine=H((dot(n,hv)-.958+.016*flute)/.024)*H((local.x+.13+.043*sin(local.z*5.))/.172);
 col+=vec3(.332,.341,.37)*bridge*wetLine*(.29+.64*flute)*smoothstep(1.004,1.26,local.z);
 col+=vec3(.099,.124,.127)*H((t-.879+.03*sin(8.*st.x))/.129)*(.51+.49*flute);
 `)
const gum=material('#662338',`
 float side=smoothstep(.184,.394,q.x);
 float detail=1.-smoothstep(.012,.048,length(fwidth(local.xz)));
 col=base*(.359+.451*soft+.143*side)*(1.+.161*(noise(local.xz*48.)-.5)*detail);
 col*=.422+.576*smoothstep(.126,1.039,local.z);
 float shade=smoothstep(1.096,1.431,local.z);
 col*=.628+.331*shade;
 col+=vec3(.147,.044,.054)*shade*H((q.x-.157)/.079);
 float capillary=noise(29.*local.xy+local.z*vec2(7.,26.));
 float gumline=H((p.y+.405+.023*sin(77.*p.x))/.043)*smoothstep(1.39,1.54,local.z);
 col+=vec3(.521,.327,.283)*shine+.089*shineEdge;
 col+=vec3(.26,.089,.108)*gumline*(.31+.684*capillary);
 col+=vec3(.437,.459,.501)*powc(capillary,3.)*powc(spec,6.)*shade;
 col*=1.-.313*(1.-smoothstep(.03,.145,facing))-.172*H((p.y+.356)/.047);
 `)
const palate=section([[.019,-.476,-.317,.451],[.43,-.414,-.221,.489],[.652,-.379,-.234,.438],
 [.937,-.404,-.26,.359],[1.226,-.436,-.304,.351],[1.404,-.457,-.312,.317],
 [1.498,-.435,-.251,.198],[1.559,-.393,-.249,.062],[1.608,-.342,-.263,.003]])
const gums=section([[.032,-.569,-.424,.406],[.341,-.613,-.408,.447],[.656,-.624,-.46,.39],
 [.948,-.633,-.486,.334],[1.167,-.658,-.492,.314],[1.314,-.683,-.506,.271],
 [1.422,-.691,-.553,.196],[1.461,-.658,-.584,.091],[1.477,-.646,-.604,.003]])
// [lateral position, depth, erupted length, basal radius]. The lower
// canines occupy the space just ahead of the upper pair, not tip-to-tip.
const upperArc=[[.039,1.498,.101,.039],[.115,1.471,.119,.040],[.196,1.431,.146,.043],
 [.303,1.257,.407,.074],[.313,1.101,.089,.041],[.323,.986,.121,.053],
 [.351,.837,.151,.061],[.385,.674,.203,.079],[.425,.502,.121,.066]]
const lowerArc=[[.033,1.428,.085,.032],[.099,1.411,.093,.032],[.166,1.381,.109,.032],
 [.222,1.303,.318,.058],[.273,1.087,.086,.044],[.291,.936,.103,.051],
 [.317,.756,.126,.058],[.336,.614,.141,.065],[.365,.496,.104,.061]]
function dentition(parent,top){
 const teeth=new Quilt(),collars=new Quilt(),dir=top?-1:1,ranges=[]
 const guide=top?palate:gums
 guide.skin(parent,gum,66,42)
 for(const s of [-1,1]){
   const row=top?upperArc:lowerArc
   for(const [i,[x,z,len,rad]] of row.entries()){
     const fang=i===3,incisor=i<3,first=teeth.P.length/3,offset=teeth.I.length
     const y=(top?guide.bottom(z):guide.top(z))-dir*.031
     const toe=fang?(top?-.123:.034):incisor?.007:-.021
     const arc=fang?(top?.036:.023):.006+.009*cos(i*2.67+s)
     const lateral=fang?(top?.006:-.017):incisor?(.0012*i+.0005):.004
     const asym=.984+.036*s*sin(3.75*i+.92)
     const shape=t=>vec(s*(x+lateral*t+(incisor?.0013:.009)*sin(PI*t)-(i>3?.021*t:0)),y+dir*len*t*asym,z+toe*t*t+arc*sin(PI*t)+(incisor?.009*t*sin(3.21*i+s):0))
     const rz=rad*(fang?1.159:incisor?.716:.843)
     teeth.patch(fang?26:incisor?24:12,fang?24:incisor?18:9,(u,t)=>{
       const a=u*tau
       // Wide, blunted incisor crowns; a narrow recurved fang and
       // laterally flattened cheek teeth rather than identical cones.
       const w=incisor?(.91+.096*sin(PI*t))*(1.00001-t**3.4)**.529
           :(1.002-t)**(fang?.728:.657)*(.913+.291*sin(PI*t))
       const p=shape(t)
       p.x+=cos(a)*rad*w*(fang||incisor?1:.836)
       p.z+=sin(a)*rz*w
       p.y+=dir*w*rad*(fang?.102:incisor?.087:.21)*cos(2*a)
       if(incisor){
          p.y+=dir*t*w*(.0043*cos(a*3)+.0036*sin(a+2.71*i+s))
          p.x+=s*.0031*t*t*(.24-i);p.z-=.007*t*t
       }
       return [p]
     })
     if(i===6||i===7){
       // Accessory cusp on the caudal blade of the carnassial.
       teeth.patch(12,8,(u,t)=>{
         const a=tau*u,w=.742*(1.002-t)**.679
         const p=shape(t*.632)
         p.z+=sin(a)*rz*w-.689*rz;p.x+=cos(a)*rad*w
         return [p]
       })
     }
     ranges.push({i,s,first,last:teeth.P.length/3,offset,end:teeth.I.length})
     collars.patch(22,11,(u,t)=>{
       const a=u*tau,w=.847+.352*sin(PI*t)+(incisor?.12:.021)
       const p=shape(.051)
       p.x+=rad*cos(a)*w;p.z+=rz*sin(a)*w
       p.y+=dir*(.065*(t-.649)+.009*cos(2*a)+(incisor?.0145+.004*sin(a*3+s*2):0))
       return [p]
     })
   }
 }
 const crowns=teeth.mesh(parent,enamel)
 crowns.name=top?'Upper dentition':'Lower dentition'
 crowns.userData.ranges=ranges
 collars.mesh(parent,gum)
}

function interior(head,lower,pose){
 dentition(head,true);dentition(lower,false)
 ell(head,ink('#110711'),0,-.499,.043,.534,.465,.423)
 const tongue=material('#91344a',`
   float h=local.z;
   float valley=H((p.x+.013*sin(6.*h))/.023);
   float ridge=H((q.x-.103-.019*cos(8.*h))/.061);
   float coarse=noise(14.*local.xz)-.5;
   float pores=(noise(local.xz*62.)-.5)*(1.-smoothstep(.009,.051,length(fwidth(local.xz))));
   float foamH=H((q.x-.161+.017*sin(23.*h+1.8*clock))/.019)*H((h-.966)/.234);
   float papilla=.51+.39*coarse+.331*pores;
   col=base*(.421+.617*soft)*(1.+.207*pores);
   col*=.716+.13*soft-.183*valley+.174*coarse;
   col+=vec3(.412,.32,.388)*foamH*(papilla+.27*shine);
   col+=vec3(.278,.161,.174)*(.92*shine+.141*edge+.407*ridge*soft);
   col+=vec3(.239,.15,.161)*H((q.x-.131-.013*cos(16.*h))/.017)*H((h-.914)/.216);
   col=mix(vec3(.065,.019,.056),col,smoothstep(.496,1.023,h));
 `,{pose})
 tongue.vertexShader=tongue.vertexShader.replace('vec4 mat=modelMatrix',`
    float lift=mouth*smoothstep(.269,1.164,p.z);
    p.y+=lift*(.106+.048*sin(8.4*clock-3.1*p.z)+.92*p.x*p.x+.113*smoothstep(1.,1.234,p.z)+.074*sin(8.*p.z-1.9*clock)*p.x);
    p.x+=.054*lift*sin(5.46*clock-2.9*p.z)*smoothstep(.608,1.079,p.z);
    p.x*=1.-.082*H((p.z-.773)/.363);
    p.z+=.063*lift;
    vec4 mat=modelMatrix`)
 section([[.046,-.578,-.267,.176],[.391,-.592,-.265,.326],[.663,-.594,-.339,.264],
   [.941,-.587,-.387,.227],[1.109,-.573,-.408,.193],[1.221,-.534,-.427,.136],[1.262,-.51,-.452,.086],
   [1.279,-.49,-.472,.013]]).skin(lower,tongue,51,38,p=>{
      p.y-=.022*pulse(p.x,0,.027)*ease(.361,1.021,p.z)*ease(1.29,1.171,p.z);return p
   }).name='Tongue'

 // The seam vanishes around the masseter and gathers at the mouth corner.
 // Tag.xyz stores the corresponding point in unrotated mandibular space.
 const web=material('#671c38',`
   float pleat=sin(23.*st.x+1.7*sin(3.1416*st.y));
   float roll=smoothstep(.689,.972,st.x);
   col=base*(.31+.69*roll)*(.601+.32*soft+.101*pleat);
   col=mix(col,vec3(.062,.029,.058),smoothstep(.91,.991,st.x));
   col+=key*.077*shine;
 `,{pose,defs:{TAGGED:1}})
 web.vertexShader=rotateLower+web.vertexShader.replace('vec4 mat=modelMatrix',`
   p=mix(position,hinged(tag.xyz,mouth),st.y);
   n=vec3(sign(p.x),-.071,.286*st.x);
   float stretch=sin(3.14159*st.y);
   p.z-=st.x*stretch*(.138+.113*mouth);
   p.x+=sign(p.x)*(.046*stretch-.032*mouth*stretch*st.x);
   vec4 mat=modelMatrix`)
 const hem=new Quilt()
 for(const s of [-1,1]){
   hem.patch(27,18,(u,t)=>{
     const z=.081+.802*u,p=padPoint(z,s)
     p.y-=.031
     return [p,[s*jaw.width(z)*.93,jaw.top(z)-.049,z,0]]
   })
 }
 hem.mesh(head,web)

 const saliva=material('#a8d6f3',`
   float strand=.217+.27*H((st.y-.648)/.13)+.21*shineEdge.b;
   float drip=H((st.y-.514-.127*sin(9.*local.z+6.*clock))/.033);
   col=base*(strand+.641*drip)+.73*shine+.363*powc(spec,.71);
   col+=vec3(.238,.281,.339)*H((st.y-.693+.112*sin(9.*clock+local.z))/.081);
 `,{pose,defs:{TAGGED:1}})
 saliva.vertexShader=rotateLower+saliva.vertexShader.replace('vec4 mat=modelMatrix',`
   float drape=sin(3.14159*st.y);
   p=mix(position,hinged(tag.xyz,mouth),st.y);
   n=vec3(cos(6.283185*st.x),.0,sin(6.283185*st.x));
   p.y-=.033*drape;
   p.z-=drape*(.027+.067*mouth);
   p.x+=drape*(.023*sin(9.7*clock+7.*position.z)+.005*sign(p.x));
   float bead=H((st.y-.514-.127*sin(9.*position.z+6.*clock))/.038);
   p.xz+=.0043*bead*n.xz;
   vec4 mat=modelMatrix`)
 const silk=new Quilt()
 for(const s of [-1,1])for(let j=0;j<(s<0?1:2);j++){
   const z=.947+.115*j+.038*s,b=z-.072-.101*j
   silk.patch(8,43,(u,t)=>{
     const radius=(j?.00207:.00327)+.015*abs(2*t-1)**19
     const x=radius*cos(u*tau),d=radius*sin(u*tau)
     return [vec(s*palate.width(z)*.875+x,palate.bottom(z)+.051,z+d),
       [s*gums.width(b)*.812+x,gums.top(b)-.043,b+d,0]]
   })
 }
 silk.mesh(head,saliva)
}

// Quilt caps, fully closed eyelids and unhinged mouth webs can collapse
// to a curve in bind space. Zero area must not feed normalize(0) on the
// GPU. Use an adjacent normal, the open pose for folded lids, and a
// lateral bind normal for webs whose actual normal is set in the shader.
function capNormals(head){
 head.traverse(node=>{
   if(!node.isMesh)return
   const {position,normal,restN}=node.geometry.attributes
   const n=vec()
   for(const attr of [normal,restN]){
     if(!attr)continue
     for(let i=0;i<attr.count;i++){
       n.fromBufferAttribute(attr,i)
       if(n.lengthSq()>.00001)continue
       if(attr===restN)n.fromBufferAttribute(normal,i)
       for(let j=1;j<20&&n.lengthSq()<.00001;j++){
         if(i+j<attr.count)n.fromBufferAttribute(attr,i+j)
         if(n.lengthSq()<.00001&&i>=j)n.fromBufferAttribute(attr,i-j)
       }
       if(n.lengthSq()<.00001)n.set(position.getX(i)<0?-1:1,0,0)
       attr.setXYZ(i,n.x,n.y,n.z)
     }
   }
 })
}

export function canine(parent,fur,pose){
 const head=group(parent),pivot=group(head,0,hingeY,hingeZ),lower=group(pivot,0,-hingeY,-hingeZ)
 visage(head,fur,pose)
 snout(head,lower,fur,pose)
 interior(head,lower,pose)
 const ears=[pinna(head,-1,fur),pinna(head,1,fur)]
 capNormals(head)
 function gazePoint(s){
   const x=.421+s*pose.gaze.value.x,y=.247+pose.gaze.value.y
   return head.localToWorld(vec(s*x,y,corneaDepth(x,y)))
 }
 return {head,jaw:pivot,ears,gazePoint}
}
