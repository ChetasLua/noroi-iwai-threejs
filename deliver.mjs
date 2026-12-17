// Distribution copies and frame proofs taken from the finished master.
// FFmpeg is used only to select, resize, encode and mux existing output.
import {execFileSync} from 'node:child_process'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const ff=process.env.FFMPEG||'ffmpeg'
const master='build/Noroi.mp4'
const encode=(args)=>execFileSync(ff,['-nostdin','-v','error','-y',...args],{stdio:'inherit'})
const codec=process.platform==='darwin'?['-c:v','h264_videotoolbox','-b:v','18M','-profile:v','high']:['-c:v','libx264','-preset','medium','-crf','17']
function transcode(file,start,duration){
 encode(['-ss',String(start),'-i',master,'-t',String(duration),
   '-vf','scale=1920:1080:flags=lanczos',...codec,'-pix_fmt','yuv420p',
   ...(start?['-c:a','aac','-b:a','256k']:['-c:a','copy']),
   '-movflags','+faststart',file])
 execFileSync(process.execPath,['verify.mjs',file,String(duration)],{stdio:'inherit'})
}
const mode=process.argv[2]||'all'
if(!['all','compact','preview','proofs'].includes(mode))throw Error('Use all, compact, preview or proofs')
if(mode==='all'||mode==='compact')transcode('build/Noroi-1080p.mp4',0,120)
if(mode==='all'||mode==='preview')transcode('build/DivineDog-60.mp4',33,15)
if(mode==='all'||mode==='proofs'){
 const times=[2.65,3.98,13.81,32.26,35.79,52.03,61.16,69.035,110.336]
 const match=times.map(t=>'eq(n,'+Math.round(t*60)+')').join('+')
 encode(['-i',master,'-an','-vf',"select='"+match+"',scale=768:432:flags=lanczos,tile=3x3:padding=5:color=0x090d18",
   '-frames:v','1','-q:v','1','build/Portraits.jpg'])
}
