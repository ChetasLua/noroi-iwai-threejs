// Single instant. --solve varies longitudinal offset, not the camera,
// stance, turn, light or time. --warm runs 30 prior shutter cycles.
import {contact} from './exchange.mjs'
const [at,dt]=process.argv.slice(2)
const flag=key=>process.argv.includes('--'+key)
console.log(JSON.stringify(contact(+at,+dt||0,flag('solve'),flag('warm'),flag('others'))))
