// Compile the *actual* vertex source of the lead, with only Three's built-in
// attribute prefix. Transform feedback captures local positions, not pixels.
// This never calls the film renderer or advances a film frame.
import {vec,T} from '../src/math.js'
import {evaluate} from './stage.mjs'
import {sun} from '../src/surface.js'
import {posePoint,inset} from '../src/cheekPlane.js'
import {prank} from '../src/yuji.js'

const check=(x,m)=>{if(!x)throw Error(m)}
function validate(gl){
 const lead=evaluate(12.56).cast[0]
 const gag=prank(lead.root)
 const mesh=lead.root.children.find(o=>o.material?.defines?.SKIN)
 const material=mesh.material,src=material.vertexShader
 const {position,fold}=mesh.geometry.attributes
 const indices=[]
 for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),y=position.getY(i)
    if(y< -10.5&&y> -99&&z>8&&x>5)indices.push(i)
 }
 const program=gl.createProgram()
 const compile=(type,source)=>{
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source);gl.compileShader(shader)
    check(gl.getShaderParameter(shader,gl.COMPILE_STATUS),gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 const pre=['#version 300 es','precision highp float;','precision highp int;',
    'uniform mat4 modelMatrix, modelViewMatrix, projectionMatrix, viewMatrix;',
    'uniform mat3 normalMatrix;','uniform vec3 cameraPosition;',
    'in vec3 position,normal;in vec2 uv;','#define attribute in','#define varying out']
 for(const [k,v] of Object.entries(material.defines))pre.push('#define '+k+' '+v)
 compile(gl.VERTEX_SHADER,pre.join('\n')+'\n'+src)
 compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 c;void main(){c=vec4(0.);}')
 gl.transformFeedbackVaryings(program,['world'],gl.INTERLEAVED_ATTRIBS)
 gl.linkProgram(program)
 check(gl.getProgramParameter(program,gl.LINK_STATUS),gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const buffers=[]
 for(const [name,a] of Object.entries(mesh.geometry.attributes)){
   const id=gl.getAttribLocation(program,name)
   if(id<0)continue
   const arr=new Float32Array(a.itemSize*indices.length)
   for(const [k,i] of indices.entries())
     for(let j=0;j<a.itemSize;j++)arr[k*a.itemSize+j]=a.array[i*a.itemSize+j]
   const b=gl.createBuffer()
   buffers.push(b)
   gl.bindBuffer(gl.ARRAY_BUFFER,b)
   gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW)
   gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,a.itemSize,gl.FLOAT,false,0,0)
 }
 const uniforms=[]
 for(let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++){
   const {name,type}=gl.getActiveUniform(program,i)
   const loc=gl.getUniformLocation(program,name),key=name.split('[')[0]
   if(type===gl.FLOAT_MAT4){gl.uniformMatrix4fv(loc,false,new T.Matrix4().elements);continue}
   if(type===gl.FLOAT_MAT3){gl.uniformMatrix3fv(loc,false,new T.Matrix3().elements);continue}
   const u=material.uniforms[key]
   check(u,'No such uniform: '+key)
   uniforms.push(()=>{
     const x=u.value
     if(type===gl.FLOAT)gl.uniform1f(loc,x)
     else if(type===gl.FLOAT_VEC4)gl.uniform4fv(loc,Array.isArray(x)?x.flatMap(a=>a.toArray()):x.toArray())
     else if(type===gl.FLOAT_VEC3)gl.uniform3fv(loc,x.toArray())
     else if(type===gl.FLOAT_VEC2)gl.uniform2fv(loc,x.toArray())
     else throw Error('Unsupported uniform '+key)
   })
 }
 const dest=new Float32Array(indices.length*3),out=gl.createBuffer()
 gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,out)
 gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,dest.byteLength,gl.STREAM_READ)
 gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,out)
 gl.enable(gl.RASTERIZER_DISCARD)
 const u=material.uniforms,p=vec(),q=vec()
 let count=0,poses=0,peak=0,spot
 try{
   for(const f of [755,772,786,790,791.5,793,794.25,796.5,797,797.25,798,799,804.5,808,823,846,855,860,864,870]){
     const t=f/60
     sun.clock.value=t
     const {cast:[a]}=evaluate(t)
     gag.update(t,u.lipCtl.value.x)
     uniforms.forEach(send=>send())
     gl.beginTransformFeedback(gl.POINTS)
     gl.drawArrays(gl.POINTS,0,indices.length)
     gl.endTransformFeedback()
     gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,dest)
     check(!gl.getError(),'Transform feedback failed at '+t)
     for(const [k,i] of indices.entries()){
       posePoint(u,position,fold,i,p)
       const pressure=inset(.8*p.x-.6*p.z,p.y,u.coverDab.value)
       p.x-=.6*pressure;p.z-=.8*pressure
       q.fromArray(dest,3*k)
       const d=p.distanceTo(q)
       if(d>peak){peak=d;spot={f,i,at:vec().fromBufferAttribute(position,i).toArray(),expected:p.toArray(),seen:q.toArray()}}
       check(Number.isFinite(d),'Non-finite deformation')
       count++
     }
     poses++
   }
 }finally{
   gl.disable(gl.RASTERIZER_DISCARD)
   gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,null)
   gl.deleteBuffer(out);for(const b of buffers)gl.deleteBuffer(b)
   gl.deleteProgram(program)
 }
 return {poses,count,peak,spot}
}
window.probe=()=>{
 const gl=document.createElement('canvas').getContext('webgl2')
 if(!gl)throw Error('WebGL 2 required')
 try{return validate(gl)}
 finally{gl.getExtension('WEBGL_lose_context')?.loseContext()}
}
