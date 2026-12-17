import {meet} from './meet.mjs'
import {seat} from '../src/challenge.js'
seat.fit=true
const nums=[0,1,2,3,4,6,8,10,12,13.44,15,17]
const table=[]
let initial
for(let k of nums){
 const row=meet(k/960,true)
 if(!k)initial=row.z
 if(row.err>.001||Math.abs(row.gap-.057)>.004)throw Error('Failed to converge '+JSON.stringify(row))
 console.log(row)
 table.push([k,+(row.z-initial).toFixed(7)])
}
console.log(JSON.stringify({initial,table}))
