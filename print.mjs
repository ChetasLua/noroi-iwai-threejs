import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {openSync,closeSync,renameSync,existsSync,statSync,readFileSync,writeFileSync,writeSync,fsyncSync,truncateSync} from 'node:fs'
import {join} from 'node:path'

const env=process.env
const out=(stream,block)=>{
  for(let j=0;j<block.length;){
   const n=writeSync(stream,block,j,block.length-j)
   if(!n)throw Error('Incomplete write to movie')
   j+=n
  }
}
const fingerprint=buf=>createHash('sha256').update(buf).digest('hex')
export function reviewFrame(e,i){
 if(e.f!==i||e.points?.length!==10||e.review?.length!==10||![1,2,5,13].includes(e.n))
   throw Error('Missing receipt '+i)
 for(const a of [e.points,e.review,...(e.retry?[e.retry.test,e.retry.residual,e.retry.edits]:[])]){
   if(a.length!==10||new Set(a.map(r=>r[0])).size!==10)throw Error('Duplicate or missing sites '+i)
   const returned=a===e.points||a===e.retry?.test||a===e.retry?.edits
   for(const row of a){
     if(row.length!==(returned?9:7)||!Number.isInteger(row[4])||row[4]<0||row[4]>15)
       throw Error('Missing per-site reading '+i)
     const [id,x,y,subject,kind,v,b,w=0,k=0]=row
     if(!subject||![id,x,y,kind,v,b,w,k].every(Number.isFinite)||x<0||x>=3840||y<0||y>=2160||Math.floor(x/120)+Math.floor(y/120)*32!==id||b<0||b>100||k<0||k>100)
       throw Error('Out of bounds in frame '+i+' / field '+id)
   }
 }
}
export function mux({ff,dir,first,last,archive,output,audio}){
 const mean=String((last-first)/60),offset=String(first/60)
 const cmd=(args,name)=>{
   const stage=name+'.part.mp4'
   execFileSync(ff,['-v','error','-nostdin','-xerror','-y','-fflags','+genpts','-framerate','60','-r','60',...args,'-c:v','copy','-video_track_timescale','60000','-movflags','+faststart',stage],{stdio:'inherit'})
   renameSync(stage,name)
 }
 if(archive)cmd(['-i',dir+'/proof.h264','-an'],dir+'/Proof.mp4')
 cmd(['-i',dir+'/take.h264',...(audio?
    ['-ss',offset,'-t',mean,'-i',audio,'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','288k']:
    ['-an']),'-metadata','title=Noroi / Iwai  ·  Refrain','-metadata','artist=Frame lab'],output)
}

// Kept as a function to run unchanged in Chromium. No time-based playback
// in production and no browser-side loop over a group of frames.
async function startRecorder({width,rate,archive,first}){
 async function writer(w,h,bps){
   const config={codec:w>1920?'avc1.640034':w>1280?'avc1.64002a':'avc1.640020',width:w,height:h,
     framerate:60,bitrate:bps,avc:{format:'annexb'},latencyMode:'realtime'}
   const support=await VideoEncoder.isConfigSupported(config)
   if(!support.supported)throw Error('Unsupported H.264 config: '+JSON.stringify(config))
   const units=[]
   let problem=null
   const encoder=new VideoEncoder({
     output(c){let a=new Uint8Array(c.byteLength);c.copyTo(a);units.push({a,t:c.timestamp,key:c.type==='key'})},
     error(e){problem=e}
   })
   encoder.configure(config)
   return {
     close:()=>encoder.close(),
     async print(canvas,index,keyFrame){
       const pts=Math.round(1e6*index/60),end=Math.round(1e6*(index+1)/60)
       const picture=new VideoFrame(canvas,{timestamp:pts,duration:end-pts})
       try{encoder.encode(picture,{keyFrame})}finally{picture.close()}
       await encoder.flush()
       if(problem)throw problem
       if(units.length!==1||units[0].t!==pts||keyFrame&&!units[0].key)
         throw Error('H.264 packet mismatch at '+index+' '+units.length+' '+units[0]?.t)
       const {a,key}=units.pop()
       let packet
       if(a.toBase64)packet=a.toBase64()
       else{
         let s=''
         for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192))
         packet=btoa(s)
       }
       return {packet,key,size:a.length}
     }
   }
 }
 const accepted=await writer(width,width*9/16,rate)
 const reference=archive?await writer(640,360,4600000):null
 let expected=first,shot=-1
 window.printOne=async i=>{
   if(i!==expected)throw Error('Print order: '+i+' vs '+expected)
   const start=performance.now()
   const {entry,preview}=window.film.gate.step(i,{archive})
   if(entry.f!==i||entry.points.length!==10||entry.review.length!==10)throw Error('No frame receipt')
   const renderMs=performance.now()-start
   const key=i===first||entry.s!==shot||i%60===0
   // The second writer stores only a metering proof from this same
   // exposure. It does not advance the simulation or generate any scene.
   const done=await accepted.print(window.img,i,key)
   const draft=reference?await reference.print(preview,i,key):null
   const g=window.film.gl.getContext()
   if(g.isContextLost()||g.getError())throw Error('WebGL context error at '+i)
   expected++;shot=entry.s
   return {entry,done,draft,renderMs,ms:performance.now()-start}
 }
 window.stopWriter=()=>{accepted.close();reference?.close();return true}
 return true
}
export async function encode({first,last,run,dir,width,stamp,ff}){
 const archive=env.PROOFS!=='0',output=env.OUT||(dir==='lab/master'?'build/Noroi.mp4':dir+'/Film.mp4')
 const rate=Number(env.BPS??(width>=3200?119000000:width>1920?70000000:width>1280?39000000:17500000))
 if(!Number.isInteger(rate)||rate<=0||rate>250000000)throw Error('Set BPS to an integer in [1, 250000000]')
 const label=dir+'/take.json',audit=dir+'/frames.jsonl',origin={first,last,stamp,width,rate,archive}
 let wrote=0,journal=0,reference=0,start=first,keys=0,older=0
 const frames=dir+'/take.h264',base=dir+'/proof.h264'
 if(existsSync(label)){
   const m=JSON.parse(readFileSync(label,'utf8'))
   if(!env.RESUME||Object.keys(origin).some(k=>origin[k]!==m[k]))
     throw Error('Take already exists; use another TAKE name, or RESUME=1 with the same program and bounds')
   start=m.next
   if(!Number.isSafeInteger(start)||start<first||start>last)throw Error('Bad recovery checkpoint')
   wrote=m.wrote;journal=m.journal;reference=m.reference;keys=m.keys;older=m.elapsed
   for(const [file,n] of [[frames,wrote],[audit,journal],...(archive?[[base,reference]]:[])]){
     if(statSync(file).size<n)throw Error('Missing bytes for '+file)
     truncateSync(file,n)
   }
   // Restore subsequent mechanical state without redrawing previous frames.
   // No pixels, poses or images from earlier work are an input to this take.
   if(start>first&&start<last){
     for(let n=Math.max(first,start-240);n<start;n+=40){
       await run('for(let j='+n+';j<'+Math.min(start,n+40)+';j++)film.warmFrame(j);true')
     }
   }
 }
 const f=openSync(frames,'a'),b=archive?openSync(base,'a'):undefined,r=openSync(audit,'a')
 const initial=Date.now()
 const checkpoint=(next)=>{
   fsyncSync(f);if(b!==undefined)fsyncSync(b);fsyncSync(r)
   const m={...origin,wrote,reference,journal,keys,next,elapsed:older+(Date.now()-initial)*.001,complete:next===last}
   writeFileSync(label+'.tmp',JSON.stringify(m,null,2)+'\n')
   renameSync(label+'.tmp',label)
 }
 try{
   if(start<last){
     await run('('+startRecorder.toString()+')('+JSON.stringify({first:start,width,rate,archive})+')')
     checkpoint(start)
     let seen=-1
     for(let i=start;i<last;i++){
       const {entry:e,done,draft,ms,renderMs}=await run('printOne('+i+')')
       reviewFrame(e,i)
       const packet=Buffer.from(done.packet,'base64')
       if(packet.length!==done.size||packet.length<5||packet.readUInt16BE(0)!==0)throw Error('Invalid H.264 at '+i)
       const note=archive?Buffer.from(draft.packet,'base64'):null
       if(archive&&note.length!==draft.size)throw Error('Bad proof at '+i)
       e.packet=[wrote,packet.length,Number(done.key),fingerprint(packet)]
       if(note)e.proof=[reference,note.length,Number(draft.key),fingerprint(note)]
       const text=Buffer.from(JSON.stringify(e)+'\n')
       // The next CDP request is made only after the ten original findings,
       // ten return readings, residuals AND this packet have been recorded.
       out(f,packet);out(r,text)
       if(note){out(b,note);reference+=note.length}
       wrote+=packet.length;journal+=text.length;keys+=Number(done.key)
       if(i===start||e.s!==seen||i+1===last||(i+1)%60===0){
         checkpoint(i+1)
         console.log('accepted',i,'shot',e.s+1,'| checks',e.points.length,'+',e.review.length,
            '| '+e.n+'x | '+Math.round(renderMs)+' ms scene, '+Math.round(ms)+' ms total',
            '| '+((Date.now()-initial)/1000).toFixed(1)+' s | '+(1e3*(i-start+1)/Math.max(1,Date.now()-initial)).toFixed(2)+' fps | '+Math.round(wrote/1e6)+' MB')
       }
       seen=e.s
     }
     await run('stopWriter()')
   }
 }finally{
   closeSync(f);if(b!==undefined)closeSync(b);closeSync(r)
 }
 if(!env.NOMUX)mux({ff,dir,first,last,archive,output,audio:env.MUTE?null:env.WAV||'build/Noroi.wav'})
 console.log('Finished',dir,'|',last-first,'frames,',keys,'keyframes,',wrote,'bytes')
}
