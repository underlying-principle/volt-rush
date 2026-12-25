import {useEffect,useRef} from 'react';

// Portrait coordinates are in the source photo's UV space, before cover cropping.
const centers:Record<string,[number,number]>={Maya:[.668,.19],Dante:[.618,.165],Elena:[.667,.168],Luca:[.652,.18],Amara:[.59,.19],Priya:[.625,.165],Tane:[.618,.232],Erik:[.613,.172]};
const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec2 st;
uniform vec2 eyes, gaze, crop;
out vec2 uv;
out float depth;
float volume(vec2 p,vec2 r){vec2 q=p/r;return pow(max(.0,1.-dot(q,q)),1.5);}
void main(){
 uv=st;vec2 p=uv-eyes;
 float skull=volume(p-vec2(.005,.018),vec2(.112,.264));
 float nose=volume(p-vec2(-.005,.048),vec2(.029,.078));
 float body=volume(p-vec2(.0,.46),vec2(.246,.39));
 depth=.88*skull+.13*nose+.7*body;
 vec2 pos=(uv-(1.-crop)*vec2(.51,.12)+depth*gaze*vec2(.004,.0035))/crop;
 gl_Position=vec4(pos*vec2(2.,-2.)+vec2(-1.,1.),depth*-.1,1.);
}`;
const fragment=`#version 300 es
precision highp float;
uniform sampler2D portrait;
uniform vec2 gaze;
in vec2 uv;
in float depth;
out vec4 outColor;
void main(){
 vec3 c=texture(portrait,uv).rgb;
 vec2 slope=vec2(dFdx(depth),dFdy(depth))*150.;
 float bounce=clamp(dot(gaze,slope),-1.,1.);
 outColor=vec4(c*(1.+bounce*vec3(.043,.032,.023)),1.);
}`;
// Index the grid so neighbouring triangles reuse transformed vertices.
let grid:{vertices:Float32Array,indices:Uint16Array}|undefined;
function mesh(){
 if(grid)return grid;
 const vertices=new Float32Array(169*97*2),indices=new Uint16Array(168*96*6);
 let i=0;
 for(let y=0;y<=96;y++)for(let x=0;x<=168;x++){
  const n=y*169+x;vertices[n*2]=x/168;vertices[n*2+1]=y/96;
  if(x===168||y===96)continue;
  indices[i++]=n;indices[i++]=n+1;indices[i++]=n+169;
  indices[i++]=n+169;indices[i++]=n+1;indices[i++]=n+170;
 }
 return grid={vertices,indices};
}
export function Portrait({name}:{name:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current;
  if(!canvas||matchMedia('(prefers-reduced-motion: reduce), (pointer:coarse), (max-width:760px)').matches)return;
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
  if(!gl)return;
  const program=gl.createProgram();if(!program)return;
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){
   const shader=gl.createShader(type);if(!shader)continue;
   gl.shaderSource(shader,code);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return}
  gl.useProgram(program);
  const {vertices,indices}=mesh();
  const elements=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.uniform2fv(gl.getUniformLocation(program,'eyes'),centers[name]);
  const eye=gl.getUniformLocation(program,'gaze'),crop=gl.getUniformLocation(program,'crop');
  const texture=gl.createTexture(),photo=new Image();
  let frame=0,x=0,y=0,tx=0,ty=0,ready=false;
  function paint(){
   if(!gl||!canvas||!ready)return;
   frame=0;x+=(tx-x)*.16;y+=(ty-y)*.16;
   gl.uniform2f(eye,x,y);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
   if(Math.abs(tx-x)+Math.abs(ty-y)>.004)frame=requestAnimationFrame(paint);
  }
  const resize=()=>{
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const scale=Math.min(devicePixelRatio,2560/w);canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   const ratio=w/h*9/16;
   gl.viewport(0,0,canvas.width,canvas.height);gl.uniform2f(crop,Math.min(1,ratio),Math.min(1,1/ratio));
   if(!frame)paint();
  };
  const move=(e:PointerEvent)=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;if(!frame)paint()};
  const observer=new ResizeObserver(resize);
  photo.onload=()=>{
   gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,photo);
   gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   ready=true;resize();canvas.style.opacity='1';observer.observe(canvas);window.addEventListener('pointermove',move);
  };
  photo.src='drivers/'+name.toLowerCase()+'.webp';
  return ()=>{photo.onload=null;window.removeEventListener('pointermove',move);observer.disconnect();cancelAnimationFrame(frame);gl.deleteBuffer(elements);gl.deleteBuffer(buf);gl.deleteTexture(texture);gl.deleteProgram(program);canvas.style.opacity='0'};
 },[name]);
 return <canvas aria-hidden="true" ref={ref} style={{position:'absolute',inset:0,width:'100%',height:'100%',opacity:0,pointerEvents:'none'}}/>;
}
