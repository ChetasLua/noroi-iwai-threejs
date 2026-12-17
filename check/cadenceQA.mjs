// A stream can advertise 60/1 and still be variable frame rate. Check the
// actual timestamps and durations, in presentation order, on every packet.
import {execFileSync} from 'node:child_process'
import {strict as assert} from 'node:assert'

export function strictCadence(file,probe,count){
 const info=JSON.parse(execFileSync(probe,['-v','error','-select_streams','v:0',
  '-show_entries','packet=pts,duration:stream=time_base','-of','json',file],{encoding:'utf8',maxBuffer:8*1024*1024}))
 const [num,den]=info.streams[0].time_base.split('/').map(Number)
 const clock=den/num,delta=clock/60
 assert.equal(info.packets.length,count)
 let maxError=0
 const stamps=info.packets.sort((a,b)=>a.pts-b.pts)
 for(const [i,m] of stamps.entries()){
   assert.ok(Number.isFinite(+m.pts),'missing PTS at '+i)
   const err=Math.abs(m.pts-delta*i)
   maxError=Math.max(maxError,err)
   assert.ok(err<=.51,'frame clock error at '+i)
   if(m.duration!==undefined)assert.ok(Math.abs(m.duration-delta)<1,'frame length error at '+i)
 }
 return {count,rate:60,ticksPerSecond:clock,ticksPerFrame:delta,maxErrorInTicks:maxError}
}
