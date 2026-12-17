import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {evaluate} from './stage.mjs'
import {socket,separation} from '../src/runoff.js'

const q=t=>socket(evaluate(t).cast[0],t).center
const h=1/18000
const at=q(separation),p=q(separation-h),last=q(separation-2*h)
const flow=at.clone().multiplyScalar(3).addScaledVector(p,-4).add(last).multiplyScalar(.5/h)
const write=p=>JSON.stringify(p.toArray().map(x=>+x.toFixed(6)))
const source='// From node check/bakeRunoff.mjs --write. World mm and mm/s.\n'
 +'export const launchPoint='+write(at)+'\nexport const launchFlow='+write(flow)+'\n'
const file=new URL('../src/outflow.js',import.meta.url)
if(process.argv.includes('--write'))writeFileSync(file,source)
else assert.equal(source,readFileSync(file,'utf8'))
console.log(source)
