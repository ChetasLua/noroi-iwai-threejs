import {group} from './math.js'
import * as meadow from './world/meadow.js'
import * as road from './world/road.js'
import * as sunset from './world/sunset.js'
import * as city from './world/city.js'
import * as ruins from './world/ruins.js'
import * as snow from './world/snow.js'
import * as infinity from './world/infinity.js'

// Local, lazy set builders in millimetres. A set only draws on its own cues.
// The street mirror already owns its reflection scene; these are beauty layers.
export function locations(scene,cam){
 const sites=Object.entries({meadow,road,sunset,city,ruins,snow,infinity}).map(([key,source])=>{
   const root=group(scene)
   root.name='Set · '+key;root.visible=false
   return {root,key,source,built:false}
 })
 return function stage(t,ctx){
   for(const b of sites){
     b.root.visible=!!b.source.active(t,ctx)
     if(!b.root.visible)continue
     if(!b.built){
       b.frame=b.source.create?.(b.root,cam)
       b.built=true
     }
     b.frame?.(t,ctx)
   }
 }
}
