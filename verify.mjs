// Verify the actual encoded file, not only a duration in the timeline.
import {execFileSync} from 'node:child_process'
import {writeFileSync,createReadStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {join,dirname} from 'node:path'
import {strictCadence} from './check/cadenceQA.mjs'
const file=process.argv[2]||'build/Noroi.mp4'
const duration=Number(process.argv[3]||120),frameCount=Math.round(60*duration)
assert.ok(Number.isFinite(duration)&&duration>0&&duration<=120)
const ff=process.env.FFMPEG||'ffmpeg'
const probe=process.env.FFPROBE||join(dirname(ff),'ffprobe')
const streams=JSON.parse(execFileSync(probe,['-v','error','-show_entries','stream=codec_name,codec_type,width,height,r_frame_rate,avg_frame_rate,sample_rate,channels,nb_frames,duration,pix_fmt,start_time','-of','json',file],{encoding:'utf8'})).streams
const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
assert.equal(v.codec_name,'h264')
assert.equal(v.pix_fmt,'yuv420p')
assert.equal(v.width*9,v.height*16)
assert.equal(v.avg_frame_rate,'60/1')
assert.equal(+v.nb_frames,frameCount)
assert.ok(Math.abs(+v.duration-duration)<1e-5)
assert.equal(+v.start_time,0)
assert.equal(a.codec_name,'aac')
assert.equal(a.channels,2)
assert.equal(+a.sample_rate,48000)
assert(Math.abs(+a.duration-duration)<.022)
assert(Math.abs(+a.start_time)<.022)
// Only the diagnostic thumbnails are small. Decode every frame in sequence.
const pixels=execFileSync(ff,['-hide_banner','-v','error','-xerror','-i',file,'-an','-vf','scale=96:54:flags=area','-pix_fmt','gray','-fps_mode','passthrough','-f','rawvideo','-'],{maxBuffer:56*1024*1024})
const size=96*54,count=pixels.length/size,black=[],white=[]
assert.equal(count,frameCount)
let freeze=0,maximumFreeze=0
for(let i=0;i<count;i++){
 const strip=pixels.subarray(i*size,(i+1)*size)
 const mean=strip.reduce((a,b)=>a+b,0)/size
 if(mean<5)black.push(i)
 if(mean>246)white.push(i)
 if(i&&strip.equals(pixels.subarray((i-1)*size,i*size)))freeze++
 else freeze=0
 maximumFreeze=Math.max(maximumFreeze,freeze)
}
assert(maximumFreeze<12,'held or missing frames')
const audio=execFileSync(ff,['-v','error','-xerror','-i',file,'-vn','-ar','48000','-ac','2','-f','s16le','-'],{maxBuffer:28*1024*1024})
assert(Math.abs(audio.length/4-48000*duration)<2048)
const hash=createHash('sha256')
for await(let b of createReadStream(file))hash.update(b)
const cadence=strictCadence(file,probe,frameCount)
const record={file,streams,count,cadence,maximumFreeze,black,white,decodedAudioFrames:audio.length/4,sha256:hash.digest('hex')}
console.log(JSON.stringify(record,null,2))
writeFileSync(file+'.json',JSON.stringify(record,null,2)+'\n')
