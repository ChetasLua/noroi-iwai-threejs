// The meter sees rendered light, not scene labels in isolation.
// The sensor has 32 x 18 fields. Each integrates 20 x 20 RGB + focus
// samples taken from the *current exposure*. Coordinates are upper left.
export const nx=32,ny=18,pitch=20,W=nx*pitch,H=ny*pitch
export const defects=[
 ['Blocked shadows','weighted % below toe','A black coat or unlit surface normally still receives light from the surroundings.','Open the toe locally; pass sky colour into occluded cloth and hair.'],
 ['Hot plateau','% above 239','Specular cores can saturate; the approach to them normally retains colour and gradation.','Compress the upper shoulder before quantization; spread a little light around the core.'],
 ['Pure chroma','mean RGB spread','A lens mixes neighbouring colours; pigments seldom sustain a full-scale channel difference over a large area.','Roll back extreme channel differences, preserving luminance and the hue of the effect.'],
 ['Brittle transition','mean high-pass','An optical edge has a finite transition, even on sharp ink or a strand of hair.','Apply a subpixel optical footprint to abrupt changes, sparing broad contours.'],
 ['Needle highlight','peak above local field','An isolated bright point leaves a lower, wider skirt of light instead of a needle.','Reduce the isolated core and scatter the excess across adjacent samples.'],
 ['Colour fringe','mean chroma change','Chromatic focus and the sensor normally reduce colour resolution slightly before luminance detail.','Blend chroma, not the ink value, at steep colour transitions.'],
 ['Dead gradient','% very smooth samples','A continuous tone carries faint grain, surface relief or atmospheric variation rather than a featureless fill.','Add a signal-dependent grain floor and restore material variation in broad tones.'],
 ['Weak local modelling','local range σ','Light reflected from neighbouring planes carries a small change of value across a surface.','Restore broad local contrast with a filtered surround, not a sharpened outline.'],
 ['Dark step at an overlap','contrast at depth discontinuity','Contacts have a tight dark base and a widening penumbra; distant planes do not all share a black contour.','Use depth to separate near and far contours and soften only the defocused side.'],
 ['Off-focus detail','out-of-focus high-pass','Points away from the focus plane merge into nearby colours, especially fine bright marks.','Increase defocus sampling behind the focal plane; preserve the near-side edge.'],
 ['Chalky skin','% pale warm samples','Skin facing the key typically retains some warmth, even in the lightest plane.','Limit white fill on skin; restore warm medium-scale diffuse variation.'],
 ['Saturated shadow','dark chroma range','A dark surface usually loses colour purity as the indirect light takes over.','Return a little reflected sky and lower chroma only in the deepest colour.'],
 ['Even bright field','% light with little contrast','Continuous white material has a soft knee, reflected colour and fine texture.','Separate the bright mids from the white point and restore subtle surface response.'],
 ['Edge on fine strands','local edge energy','Fine hair and fur glints follow the fibre; adjacent strands do not read as identically dark wire.','Reduce the darkest outline at fine high-contrast hair tips and broaden the grazing response.'],
 ['Ink and paper boundary','mean transition','Paper fibres interrupt the brush edge and leave small gaps in the wash.','Preserve the ink silhouette but mix a finite coverage across its narrowest edges.'],
 ['Intentional exposure limit','mean luma','A lens at full fade or flash gives too little information to diagnose a particular surface.','Protect the authored transition. Do not invent missing detail.']
]
const cap=v=>Math.min(1,Math.max(0,v))
// A rational shoulder retains measurable differences on difficult surfaces.
const risk=x=>x<=0?0:x/(.63+x)
const mbyte=n=>Math.floor(cap(n)*255+.5)
const fixed=x=>Math.round(x*100)/100
const face=/eye|brow|temple|nose|chin|mouth|cheek|ear|hand|finger|support|wrist|kiss/
const fur=/hair|hound|temple|ear|eyelash|^(?!guardian).*crown/
export function locate(g,x,y,z){
 let best=0,choice=''
 for(const m of g.marks){
  const dy=y-m.y,dx=(x-m.x)*16/9
  const q=(dx*dx+dy*dy)/(.00027+m.r*m.r)
  if(q>1.23)continue
  const delta=Math.abs(z-m.near)/Math.max(.13,m.near)
  if(delta>.49+Math.min(.36,m.r))continue
  const w=m.priority/(1+1.53*q+delta*3+Math.min(.3,m.r*.23))
  if(w>best){best=w;choice=m.name}
 }
 if(choice)return choice
 return g.book?(x>.24&&x<.76?'brush field':'paper margin'):g.set
}
export function readFields(buf,geo,registered=null){
 const rows=[],h=W*4,N=pitch*pitch
 let total=0,tot2=0,lo=255,hi=0,hash=2166136261
 // This signature is a diagnostic checksum, not a hash of the encoded file.
 const data=new Float32Array(W*H)
 for(let i=0,k=0;i<buf.length;i+=4,k++){
    const a=buf[i],b=buf[i+1],c=buf[i+2]
    const y=.223*a+.689*b+.088*c
    data[k]=y;total+=y;tot2+=y*y;lo=Math.min(lo,y);hi=Math.max(hi,y)
    hash=Math.imul(hash^((a<<16)|(b<<8)|c),16777619)
 }
 const mean=total/(W*H),dev=Math.sqrt(Math.max(0,tot2/(W*H)-mean*mean))
 const bare=(dev<1.6&&hi-lo<20)||(geo.mode>.974&&dev<3.8)
 for(let by=0;by<ny;by++)for(let bx=0;bx<nx;bx++){
    let toe=0,hot=0,dye=0,high=0,impulse=0,colors=0,flat=0,sum=0,s2=0
    let close=0,zlo=10,zhi=0,edgeD=0,veil=0,wax=0,dark=0,paper=0,lines=0
    let highX=0,highY=0,peak=0
    for(let v=0;v<pitch;v++){
      const y=H-1-(by*pitch+v),yp=y===0?0:-W,yn=y===H-1?0:W
      for(let u=0;u<pitch;u++){
        const x=bx*pitch+u,k=y*W+x,j=k*4,prior=x===0?0:-1,after=x===W-1?0:1
        const a=buf[j],b=buf[j+1],c=buf[j+2],l=data[k],z=buf[j+3]/85
        const light=Math.max(a,b,c),shade=Math.min(a,b,c),range=light-shade
        const L=data[k+prior],R=data[k+after],T=data[k+yp],B=data[k+yn]
        const residual=l-.25*(L+R+T+B),ac=Math.abs(residual),contrast=Math.abs(L-R)+Math.abs(T-B)
        const dr=a-b,db=c-b,p=j+4*after,q=j+4*yn
        const chroma=(Math.abs(dr-buf[p]+buf[p+1])+Math.abs(db-buf[p+2]+buf[p+1])+Math.abs(dr-buf[q]+buf[q+1])+Math.abs(db-buf[q+2]+buf[q+1]))*.25
        const dz=(Math.abs(z-buf[p+3]/85)+Math.abs(z-buf[q+3]/85))*.5
        const isolated=Math.max(0,l-Math.max(L,R,T,B))
        toe+=cap((32-l)/21);hot+=light>239?1:0
        dye+=range;high+=ac;colors+=chroma
        impulse=Math.max(impulse,isolated)
        flat+=ac<.47&&contrast<2.7?1:0
        sum+=l;s2+=l*l;close+=z
        zlo=Math.min(zlo,z);zhi=Math.max(zhi,z)
        edgeD+=Math.min(dz,1)*(contrast/(56+contrast))
        veil+=ac*cap((Math.abs(z-1)-.08)*1.64)
        wax+=l>185&&range<38&&a>c+6&&a>b+4?1:0
        dark+=range*cap((94-l)/57)
        paper+=l>193&&contrast<5?1:0
        lines+=Math.min(contrast,80)
        // Centroid remains within the measured tile even on flat fields.
        const w=1+Math.min(11,ac*.33+contrast*.145)+.093*isolated
        highX+=(x+.5)*w;highY+=(H-.5-y)*w;peak+=w
      }
    }
    const X=highX/peak/W,Y=highY/peak/H
    const label=registered?.rows[by*nx+bx]?.name??locate(geo,X,Y,close/N)
    const avg=sum/N,sd=Math.sqrt(Math.max(0,s2/N-avg*avg))
    const body=face.test(label),fibres=fur.test(label)
    const detail=body||fibres||/jacket|sleeve|crow|seal|foot|wrist|cap|collar|torso/.test(label)
    const active=cap((avg-3)/25)*cap((253-avg)/25)
    const value=[100*toe/N,100*hot/N,dye/N,high/N,impulse,colors/N,100*flat/N,sd,100*edgeD/N,veil/N,100*wax/N,dark/N,100*paper/N,lines/N,lines/N,avg]
    const score=[
      risk(value[0]/50)*(.55+.45*cap(sd/17))*cap(avg/7),
      risk(value[1]/33)*(.62+.38*cap(sd/26)),
      risk((value[2]-72)/86)*.84,risk((value[3]-.96)/6.1),
      risk((value[4]-12)/83),risk((value[5]-1.01)/8.8),
      risk((value[6]-17)/64)*active*(detail?.82:.6),
      cap((17.6-sd)/17.6)*active*(detail?.56:.276),
      risk((value[8]-.052)/1.42)*cap((zhi-zlo)*3.6)*.863,
      risk((value[9]-.47)/4.7)*.81,
      body?risk((value[10]-7)/55)*.83:0,
      risk((value[11]-21)/61)*.843,
      risk((value[12]-26)/59)*.639,
      fibres?risk((value[13]-6.6)/23):0,geo.book?risk(value[14]/22):0,
      bare?1:0
    ]
    if(bare)score.fill(0,0,15)
    rows.push({name:label,x:X,y:Y,depth:close/N,id:by*nx+bx,value,score,detail})
 }
 return {rows,mean:fixed(mean),dev:fixed(dev),min:Math.round(lo),max:Math.round(hi),bare,code:(hash>>>0).toString(16).padStart(8,'0')}
}

// Diversify a risk ranking rather than logging the same catchlight ten
// times. All values below come from the current data, never the time index.
export function rank(meter){
 const pick=[],counts=Array(defects.length).fill(0),w=Array(nx*ny).fill(1),sites={}
 let seen=new Set()
 while(pick.length<10){
   let best=-1,chosen=-1,kind=-1
   for(const a of meter.rows){
     if(!w[a.id])continue
     const fav=(a.detail?1.24:1)/(1+.13*(sites[a.name]||0))
     for(let j=0;j<a.score.length;j++){
       if(j===15&&!meter.bare||meter.bare&&j!==15)continue
       if(a.score[j]===0&&j!==6&&j!==7)continue
       const key=((a.score[j]+.00001)*fav*w[a.id])/(1+.334*counts[j])
       if(key>best){best=key;chosen=a.id;kind=j}
     }
   }
   if(chosen<0||seen.has(chosen))throw Error('Meter did not cover the exposure')
   const a=meter.rows[chosen]
   seen.add(chosen);counts[kind]++;sites[a.name]=(sites[a.name]||0)+1
   pick.push({a,kind})
   for(const b of meter.rows){
     const d2=((a.x-b.x)*nx)**2+((a.y-b.y)*ny)**2
     w[b.id]*=d2<.5?0:d2<4?.02:d2<9?.62:1
   }
 }
 return pick
}
export function record(choices,after){
 return choices.map(({a,kind})=>{
   const b=after?.rows[a.id]
   return [a.id,Math.min(3839,Math.round(3840*a.x)),Math.min(2159,Math.round(2160*a.y)),a.name,kind,fixed(a.value[kind]),fixed(100*a.score[kind]),...(b?[fixed(b.value[kind]),fixed(100*b.score[kind])]:[])]
 })
}
export function luminance(m){return [m.mean,m.dev,m.min,m.max,m.code]}
export function correction(meter,selection,g,plates,amount=1){
 // Three continuously filtered fields drive every surface. The ten most
 // objectionable regions get an extra weight, but there are no hard masks
 // or per-frame changes of shader. Amounts are limited at flash and fade.
 const gate=amount*(meter.bare?0:(1-.91*cap(g.mode))*(g.book?.51:1))
 const demand=new Float32Array(meter.rows.length*12)
 const priority=new Map(selection.map(({a,kind})=>[a.id,kind]))
 const signal=[0,0,0,0]
 let n=0
 for(const a of meter.rows){
   const s=a.score,j=a.id*12
   const v=kind=>s[kind]*(priority.get(a.id)===kind?1.17:1)
   const curve=[v(0),Math.max(v(1),v(12)),v(2),Math.max(v(3),v(13),v(14)),
     v(4),v(5),v(6),v(7),v(8),v(9),v(10),v(11)]
   for(let i=0;i<12;i++)demand[j+i]=cap(curve[i])
   const area=a.detail?2:1
   signal[0]+=area*v(0);signal[1]+=area*curve[1];signal[2]+=area*Math.max(v(2),v(11));signal[3]+=area*(v(6)+v(7))
   n+=area
 }
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const q=4*((ny-y-1)*nx+x)
   for(let p=0;p<12;p++){
     let total=0,weights=0
     for(let u=-2;u<=2;u++){
       if(x+u<0||x+u>=nx)continue
       for(let v=-2;v<=2;v++){
         if(y+v<0||y+v>=ny)continue
         const w=(u===0?6:Math.abs(u)===1?4:1)*(v===0?6:Math.abs(v)===1?4:1)
         total+=w*demand[12*((y+v)*nx+x+u)+p];weights+=w
       }
     }
     plates[p>>2].image.data[q+(p&3)]=mbyte(total/weights)
   }
 }
 for(const p of plates)p.needsUpdate=true
 return {gate,gain:signal.map(v=>gate*cap(.21+v*2.04/n))}
}

// Residual → one additional optical print, with no feedback of colour
// pixels. Entries live on the original physical 32 × 18 scene grid.
// RGBA: broaden edge, restore volume, increase shadow fill, warm surface.
export function repairMap(proof,decision,selection,residual,map,relief){
 const data=map.image.data
 data.fill(0)
 const model=relief?.image.data
 if(model)model.fill(0)
 const seen=new Map()
 for(const {a,kind} of selection)seen.set(a.id,kind)
 const fresh=new Map(residual.map(({a,kind})=>[a.id,kind]))
 const exposure=[0,0,0,0]
 const spread=new Float32Array(nx*ny*4)
 for(const before of proof.rows){
   const id=before.id
   const after=decision.rows[id]
   const x=id%nx,y=ny-1-Math.floor(id/nx)
   let blur=0,volume=0,toe=0,warm=0
   if(model){
     // Only a mean and contrast statistics, never resampled image pixels.
     const q=4*(y*nx+x),s=after.value[7]
     model[q]=mbyte(after.value[15]/255)
     model[q+1]=mbyte(cap((23-s)/12))
     model[q+2]=mbyte(cap((s-6)/17))
     model[q+3]=mbyte(cap(.5+after.depth*.21))
   }
   for(let k=0;k<15;k++){
     const priority=seen.get(id)===k
     const other=fresh.get(id)===k
     const diff=after.score[k]-before.score[k]
     const amount=cap((diff+.003)*(priority?23:other?10:2.2))
     const drive=amount*(priority?1:other?.48:.14)
     if(k===0||k===11)toe=Math.max(toe,drive)
     if(k===10||k===12||k===1)warm=Math.max(warm,drive)
     if(k===6||k===7)volume=Math.max(volume,drive)
     if(k===2)warm=Math.max(warm,drive*.41)
     if(k===3||k===4||k===5||k===8||k===9||k===13||k===14)blur=Math.max(blur,drive)
   }
   exposure[0]=blur;exposure[1]=volume;exposure[2]=toe;exposure[3]=warm
   for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
     if(x+i<0||x+i>=nx||y+j<0||y+j>=ny)continue
     const weight=[1,.58,.113][Math.abs(i)]*[1,.58,.113][Math.abs(j)]
     const q=4*((y+j)*nx+x+i)
     for(let k=0;k<4;k++)spread[q+k]=Math.max(spread[q+k],weight*exposure[k])
   }
 }
 for(let i=0;i<data.length;i++)data[i]=mbyte(spread[i])
 map.needsUpdate=true
 if(relief)relief.needsUpdate=true
}

