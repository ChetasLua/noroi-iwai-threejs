import {evaluate} from './stage.mjs'
import {space} from './weave.mjs'
import {hemFit} from '../src/rally.js'
const epochs=[5220,5228,5232,5236,5239,5242,5245,5248,5252,5254,5255,5256,5258,5261,5264,5268]
const table=[]
function probe(f,x){
 hemFit.mm=x
 const t=f/60,{cast:[a]}=evaluate(t)
 a.simulate(t);a.body.updateMatrixWorld(true)
 return space(a.guides[1]).gap
}
for(let f of epochs){
 let a=-42,b=18
 for(let i=0;i<12;i++){
    const p=(a+b)*.5
    if(probe(f,p)<.34)a=p
    else b=p
 }
 const gap=probe(f,b)
 table.push([f,+b.toFixed(5)])
 console.log(f,b,gap)
}
console.log(JSON.stringify(table))
