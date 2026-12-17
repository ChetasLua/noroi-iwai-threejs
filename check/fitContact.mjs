// Solve one contact window in isolation. Values are suggestions to
// inspect in the camera, not runtime searches or automatic source edits.
import {follow} from '../src/duel.js'
import {contact} from './exchange.mjs'
const at=Number(process.argv[2]),a=1/240,b=.014
follow.delete(at)
const out=[0,a,b].map(dt=>contact(at,dt,true))
const [x,y,z]=out.map(r=>r.x)
const acc=((z-x)/b-(y-x)/a)/(b-a)
const v=(y-x)/a-acc*a
console.log(JSON.stringify({at,x,v:+v.toFixed(3),acc:+acc.toFixed(3),samples:out.map(r=>[r.marker,r.mm,r.P,r.local])}))
if(out.some(r=>Math.abs(r.mm-.05)>.004||r.marker>.0001))process.exitCode=1
