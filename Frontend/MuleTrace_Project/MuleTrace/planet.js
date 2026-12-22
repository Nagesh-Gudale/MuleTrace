// Camera space uses x east, y north, z toward the viewer. A surface point has |p|=1.
// The planet is shaded only when the camera moves. Paths, labels and moving packets use separate layers.
const rad=Math.PI/180, {sin,cos,asin,atan2,sqrt,PI}=Math;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrap=x=>(x%360+540)%360-180;
function xyz(lon,lat){return [sin(lon*rad)*cos(lat*rad),sin(lat*rad),cos(lon*rad)*cos(lat*rad)]}
function geographic(x,y,z){return [atan2(x,z)/rad,asin(clamp(y,-1,1))/rad]}
const nations=[],countries=new Map();
function readAtlas(data){
 const {scale,translate}=data.transform;
 const arcs=data.arcs.map(arc=>{
  let x=0,y=0;
  return arc.map(([dx,dy])=>[(x+=dx)*scale[0]+translate[0],(y+=dy)*scale[1]+translate[1]]);
 });
 function ring(indices){
  const points=[];
  for(const ix of indices){
   if(points.length)points.pop();
   const arc=arcs[ix<0?~ix:ix];
   if(ix<0)for(let j=arc.length-1;j>=0;j--)points.push(arc[j]);
   else for(const p of arc)points.push(p);
  }
  // Unwrap the date line for polygon winding tests and texture fills.
  // Outlines keep the original coordinates so both edges stay selectable.
  let fill=points,offset=0;
  if(points.some(([x],i)=>i&&Math.abs(x-points[i-1][0])>180)){
   fill=points.map(([x,y],i)=>{
    if(i){const dx=x-points[i-1][0];if(dx>180)offset-=360;else if(dx< -180)offset+=360}
    return [x+offset,y]
   });
   if(offset&&fill[0][1]<-80)fill.push([fill.at(-1)[0],-90],[fill[0][0],-90],fill[0]);
  }
  let x0=180,x1=-180,y0=90,y1=-90,area=0;
  for(let i=0;i<points.length;i++){
   const [x,y]=points[i];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   if(i)area+=points[i-1][0]*y-x*points[i-1][1];
  }
  const size=Math.max(x1-x0,y1-y0),sphere=points.map(([x,y])=>xyz(x,y));
  let prev=0;
  const low=points.map((p,i)=>i).filter(i=>{
   if(i===0||i===points.length-1||Math.abs(points[i][0]-points[prev][0])+Math.abs(points[i][1]-points[prev][1])>.43){prev=i;return true}
   return false;
  });
  return {points,fill,sphere,low,area:Math.abs(area),size,x0,x1,y0,y1};
 }
 for(const geo of data.objects.countries.geometries){
  if(!geo.arcs?.length)continue;
  const polys=(geo.type==='Polygon'?[geo.arcs]:geo.arcs).map(poly=>poly.map(ring));
  const rings=polys.flat().sort((a,b)=>b.area-a.area);
  const {x0,x1,y0,y1}=rings[0],name=geo.properties.name;
  const n={name,rings,polys,lon:(x0+x1)/2,lat:(y0+y1)/2,span:Math.max((x1-x0)*cos((y0+y1)/2*rad),y1-y0)};
  if(name==='United States of America')Object.assign(n,{lon:-98,lat:39});
  if(name==='Russia')Object.assign(n,{lon:93,lat:60});
  if(name==='India')Object.assign(n,{lon:79,lat:21});
  nations.push(n);countries.set(name,n)
 }
 nations.sort((a,b)=>a.name.localeCompare(b.name));
}
function countryAt(lon,lat){
 for(const n of nations)for(const poly of n.polys){
  let inside=false;
  for(const r of poly){
   if(lon<r.x0||lon>r.x1||lat<r.y0||lat>r.y1)continue;
   for(const L of r.fill===r.points?[lon]:[lon-360,lon,lon+360])for(let i=1;i<r.fill.length;i++){
    const a=r.fill[i-1],b=r.fill[i];
    if((a[1]>lat)!==(b[1]>lat)&&L<(b[0]-a[0])*(lat-a[1])/(b[1]-a[1])+a[0])inside=!inside;
   }
  }
  if(inside)return n
 }
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function picture(url){
 return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=url})
}
const cityLights=[];
function makeSurface(night,relief){
 const w=4096,h=2048,tex=canvas(w,h),ctx=tex.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);ctx.fillStyle='#fff';
 ctx.setTransform(w/360,0,0,-h/180,w/2,h/2);
 for(const n of nations)for(const poly of n.polys){
  ctx.beginPath();for(const r of poly){
   for(const dx of r.fill===r.points?[0]:[-360,0,360]){
    ctx.moveTo(r.fill[0][0]+dx,r.fill[0][1]);for(const [x,y] of r.fill)ctx.lineTo(x+dx,y);ctx.closePath();
   }
  }ctx.fill('evenodd');
 }
 ctx.resetTransform();
 const mask=ctx.getImageData(0,0,w,h).data;
 if(relief)ctx.drawImage(relief,0,0,w,h);else ctx.clearRect(0,0,w,h);
 const hill=ctx.getImageData(0,0,w,h).data;
 if(night)ctx.drawImage(night,0,0,w,h);else ctx.clearRect(0,0,w,h);
 const out=ctx.getImageData(0,0,w,h),pixels=out.data;
 // Baked terrain lighting. Coastlines and data remain vector geometry at every zoom.
 for(let i=0;i<pixels.length;i+=4){
  const land=mask[i]/255;
  const energy=Math.max(0,pixels[i]-13);
  if(energy>16&&land>.25){
   // Store light sources as 3D points so they keep a small footprint at high zoom.
   const j=i>>>2,grain=(Math.imul(j^j>>>10,2654435761)>>>0)/4294967296;
   if(grain<Math.min(.83,energy*.009)){
    const ll=[((j%w)+.5)*360/w-180,90-((j>>>12)+.5)*180/h];
    cityLights.push([xyz(...ll),ll,energy,grain])
   }
  }
  const light=energy*.96;
  const slope=clamp(((hill[i-4]||0)+(hill[i-4*w]||0)-2*hill[i])*.84,-23,38);
  const terrain=land*(11+hill[i]*.105+slope)+(pixels[i+1]-18)*.24;
  pixels[i]=3+land*5+terrain*.52+light;
  pixels[i+1]=19+land*16+terrain+light*.70;
  pixels[i+2]=39+land*20+terrain*1.42+light*.36;
  pixels[i+3]=255;
 }
 ctx.putImageData(out,0,0);
 return {tex,pixels:new Uint32Array(pixels.buffer)}
}
const cam={lon:79,lat:21,zoom:1,flat:false,w:0,h:0,px:1,cx:0,cy:0,r:0};
let surface,renderGPU,buffer,ground=$('planet'),base,ink=$('paths').getContext('2d'),fx=$('traffic').getContext('2d');
const view=$('viewport');
function setCamera(){
 const c=cam,{w,h,flat,zoom}=c;
 const narrow=matchMedia('(max-width:850px)').matches;
 const inset=narrow?(flat?99:153):0;
 c.cx=w*(narrow?(w<580?.467:.49):flat?.5:w/h<1.4?.555:.535);
 c.cy=inset+(h-inset)*(narrow?.462:flat?.54:.495);
 c.base=flat?Math.min((w-(narrow?18:45))/(2*PI),(h-inset-(narrow?68:95))/PI):
  Math.min(w*(narrow?.43:.404),(h-inset)*(narrow?.426:.435));
 if(flat){
  c.r=c.base*Math.max(1,zoom);c.lon=clamp(c.lon,-180*(1-1/zoom),180*(1-1/zoom));
  c.lat=clamp(c.lat,-90*(1-1/zoom),90*(1-1/zoom));
 }else c.r=c.base*zoom;
 c.sx=sin(c.lon*rad);c.cx0=cos(c.lon*rad);c.sy=sin(c.lat*rad);c.cy0=cos(c.lat*rad);
}
function project(p,lnglat){
 const c=cam;
 if(c.flat)return [c.cx+(lnglat[0]-c.lon)*rad*c.r,c.cy-(lnglat[1]-c.lat)*rad*c.r,1];
 const z=p[0]*c.sx+p[2]*c.cx0;
 return [c.cx+c.r*(p[0]*c.cx0-p[2]*c.sx),c.cy-c.r*(p[1]*c.cy0-z*c.sy),z*c.cy0+p[1]*c.sy]
}
function unproject(x,y){
 const c=cam,u=(x-c.cx)/c.r,v=(c.cy-y)/c.r;
 if(c.flat){
  const a=c.lon+u/rad,b=c.lat+v/rad;
  if(Math.abs(a)<=180&&Math.abs(b)<=90)return [a,b];
  return;
 }
 if(u*u+v*v>1)return;
 const z=sqrt(1-u*u-v*v);
 return [wrap(c.lon+atan2(u,z*c.cy0-v*c.sy)/rad),asin(clamp(v*c.cy0+z*c.sy,-1,1))/rad]
}
function hardware(){
 const gl=ground.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false,preserveDrawingBuffer:false});
 if(!gl)return;
 const prog=gl.createProgram();
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(prog,s);
 }
 shader(gl.VERTEX_SHADER,`void main(){
   vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
   gl_Position=vec4(2.0*v-1.0,0,1);
 }`);
 shader(gl.FRAGMENT_SHADER,`precision highp float;
 uniform sampler2D earth;
 uniform vec3 shape;
 uniform vec3 rot;
 uniform int mode;
 out vec4 fragColor;
 const float pi=3.14159265359;
 void main(){
  vec2 v=(gl_FragCoord.xy-shape.xy)/shape.z;
  vec2 uv;
  if(mode==0){
   float rr=dot(v,v);
   if(rr>1.)discard;
   float z=sqrt(max(0.,1.-rr));
   float lon=atan(v.x,z*rot.z-v.y*rot.y)+rot.x;
   float lat=asin(clamp(v.y*rot.z+z*rot.y,-1.,1.));
   uv=vec2(.5+.5*lon/pi,.5-lat/pi);
  }else{
   uv=vec2(.5+.5*(v.x+rot.x)/pi,.5-(v.y+rot.y)/pi);
   if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)discard;
  }
  fragColor=vec4(texture(earth,uv).rgb,1.);
 }`);
 gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
 gl.useProgram(prog);
 const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface.tex);
 gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 const u=['shape','rot','mode'].map(name=>gl.getUniformLocation(prog,name));
 return ()=>{
  const c=cam;
  gl.viewport(0,0,ground.width,ground.height);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform3f(u[0],c.cx*c.px,ground.height-c.cy*c.px,c.r*c.px);
  gl.uniform3f(u[1],c.lon*rad,c.flat?c.lat*rad:c.sy,c.cy0);
  gl.uniform1i(u[2],+c.flat);gl.drawArrays(gl.TRIANGLES,0,3);
 }
}
function fallback(){
 if(!ground.getContext('2d')){
  const other=ground.cloneNode();ground.replaceWith(other);ground=other;
 }
 base=ground.getContext('2d');renderGPU=null;
}
// For software-only browsers sample exact sphere coordinates along short scanline spans.
// Two 8-bit channels can be interpolated together with 8-bit fixed-point weights.
function smoothSample(src,tx,ty){
 tx-=.5;ty=clamp(ty-.5,0,2046.999);
 const x=Math.floor(tx),y=ty|0,i=(y<<12)+(x&4095),j=(y<<12)+((x+1)&4095);
 const u=(tx-x)*256|0,v=(ty-y)*256|0;
 const a=src[i],b=src[j],c=src[i+4096],d=src[j+4096];
 const rb=0xff00ff,g=0xff00;
 const ab=(((a&rb)*(256-u)+(b&rb)*u)>>>8)&rb,cd=(((c&rb)*(256-u)+(d&rb)*u)>>>8)&rb;
 const green=(((a&g)*(256-u)+(b&g)*u)*(256-v)+((c&g)*(256-u)+(d&g)*u)*v)>>>16;
 return 0xff000000|(((ab*(256-v)+cd*v)>>>8)&rb)|(green&g)
}
function software(moving){
 const {cx,cy,r,px,flat,lon,lat,cy0,sy}=cam;
 const W=ground.width,H=ground.height,R=r*px,X=cx*px,Y=cy*px;
 if(!buffer||buffer.width!==W||buffer.height!==H)buffer=base.createImageData(W,H);
 if(flat){
  base.clearRect(0,0,W,H);base.drawImage(surface.tex,X-(180+lon)*rad*R,Y-(90-lat)*rad*R,2*PI*R,PI*R);return
 }
 const dest=new Uint32Array(buffer.data.buffer),src=surface.pixels;
 const smooth=R>750&&!moving;
 dest.fill(0);
 for(let y=Math.max(0,Math.floor(Y-R));y<Math.min(H,Y+R);y++){
  const v=(Y-y-.5)/R,rr=1-v*v;
  if(rr<=0)continue;
  const span=sqrt(rr)*R,max=Math.min(W,Math.ceil(X+span-.5));
  let x=Math.max(0,Math.ceil(X-span-.5)),u=0,z=0,tx=0,ty=0;
  while(x<max){
   const n=Math.min((span-Math.abs(x-X)<16||Math.abs(v-cy0)<.02)?1:5,max-x);
   u=(x+.5-X)/R;z=sqrt(Math.max(0,rr-u*u));
   tx=2048+lon*(4096/360)+atan2(u,z*cy0-v*sy)*(2048/PI);
   ty=1024-asin(clamp(v*cy0+z*sy,-1,1))*(2048/PI);
   let du=0,dv=0;
   if(n>1){
    u+=(n-1)/R;z=sqrt(Math.max(0,rr-u*u));
    du=2048+lon*(4096/360)+atan2(u,z*cy0-v*sy)*(2048/PI)-tx;
    if(du>2048)du-=4096;if(du< -2048)du+=4096;
    du/=n-1;dv=(1024-asin(clamp(v*cy0+z*sy,-1,1))*(2048/PI)-ty)/(n-1)
   }
   for(let i=0;i<n;i++,x++,tx+=du,ty+=dv)dest[y*W+x]=smooth?smoothSample(src,tx,ty):src[((Math.min(2047,ty)|0)<<12)+(Math.floor(tx)&4095)];
  }
 }
 base.putImageData(buffer,0,0);
}
function stars(){
 const ctx=$('stars').getContext('2d'),{w,h,px}=cam;
 ctx.setTransform(px,0,0,px,0,0);
 ctx.clearRect(0,0,w,h);
 let s=2941;
 const rng=()=>((s=s*16807%2147483647)/2147483647);
 for(let i=0;i<w*h/390;i++){
  const x=rng()*w,y=rng()*h,r=rng()**6;
  ctx.fillStyle='rgba(168,205,248,'+(.09+rng()*.55)+')';
  ctx.fillRect(x,y,.62+r,.62+r);
 }
}
function resizeWorld(){
 const {width,height}=view.getBoundingClientRect();cam.w=width;cam.h=height;
 cam.px=Math.min(Math.max(devicePixelRatio,1.25),2.5,Math.max(1,Math.sqrt(5400000/(width*height))));
 for(const id of ['planet','stars','borders','paths','traffic']){
  const native=id==='paths'||id==='traffic';
  const scale=native?Math.max(cam.px,Math.min(2,Math.sqrt(3700000/(width*height)))):cam.px;
  $(id).width=Math.round(width*scale);$(id).height=Math.round(height*scale);
  if(id!=='planet')$(id).getContext('2d').setTransform(scale,0,0,scale,0,0);
 }
 buffer=null;stars();setCamera();
}
function outlines(ctx,n,quick=false){
 const c=cam;
 for(const ring of n.rings){
  if(ring.size*c.r*rad<.7)continue;
  const low=quick&&ring.size>1.6;
  const length=low?ring.low.length:ring.points.length;
  let pen=false;
  for(let j=0;j<length;j++){
   const i=low?ring.low[j]:j,p=ring.sphere[i],ll=ring.points[i];
   let x,y;
   if(c.flat){x=c.cx+(ll[0]-c.lon)*rad*c.r;y=c.cy-(ll[1]-c.lat)*rad*c.r}
   else{
    const z=p[0]*c.sx+p[2]*c.cx0;
    if(z*c.cy0+p[1]*c.sy<0){pen=false;continue}
    x=c.cx+c.r*(p[0]*c.cx0-p[2]*c.sx);y=c.cy-c.r*(p[1]*c.cy0-z*c.sy);
   }
   if(c.flat&&i&&Math.abs(ll[0]-ring.points[i-1][0])>180)pen=false;
   if(!pen){ctx.moveTo(x,y);pen=true}else ctx.lineTo(x,y)
  }
 }
}
function highlight(ctx,n,color,width){
 if(!n)return;
 ctx.beginPath();outlines(ctx,n);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
}
const grid=[];
for(let i=-165;i<=180;i+=15)grid.push(Array.from({length:91},(_,j)=>[i,j*2-90]));
for(let i=-75;i<90;i+=15)grid.push(Array.from({length:181},(_,j)=>[j*2-180,i]));
const mesh=grid.map(line=>line.map(p=>[xyz(...p),p]));
function renderSurface(moving,focus){
 const ink=$('borders').getContext('2d');
 const c=cam,{cx,cy,r,w,h,flat}=c;
 if(!surface)return;
 if(renderGPU)renderGPU();else software(moving);
 ink.clearRect(0,0,w,h);
 ink.save();
 if(!flat){
  const halo=ink.createRadialGradient(cx,cy,r*.995,cx,cy,r*1.17);
  for(const [x,col] of [[0,'#62ceffe0'],[.036,'#268fff78'],[.15,'#1c81e642'],[.47,'#1e6ac117'],[1,'#1262ba00']])halo.addColorStop(x,col);
  ink.beginPath();ink.rect(0,0,w,h);ink.arc(cx,cy,r,0,PI*2);ink.fillStyle=halo;ink.fill('evenodd');
  ink.beginPath();ink.arc(cx,cy,r,0,PI*2);ink.clip();
  const edge=ink.createRadialGradient(cx,cy,r*.3,cx,cy,r);
  for(const [x,col] of [[0,'#02081300'],[.61,'#01132524'],[.89,'#1667aa4f'],[.967,'#2285d591'],[.995,'#66c6ffe6'],[1,'#ccfaff']])edge.addColorStop(x,col);
  ink.fillStyle=edge;ink.fillRect(0,0,w,h);
  const sun=ink.createLinearGradient(cx-r*.6,cy-r,cx+r*.3,cy+r*.95);
  sun.addColorStop(0,'#528ddf4f');sun.addColorStop(.45,'#2760af04');sun.addColorStop(.81,'#00061540');sun.addColorStop(1,'#000310b3');
  ink.fillStyle=sun;ink.fillRect(0,0,w,h);
 }
 ink.beginPath();
 for(const line of mesh){
  let pen=false;
  for(const v of line){
   const [x,y,z]=project(...v);
   if(z<0){pen=false;continue}
   if(pen)ink.lineTo(x,y);else ink.moveTo(x,y);pen=true;
  }
 }
 ink.lineWidth=.65;ink.strokeStyle='#78b9ec30';ink.stroke();
 ink.beginPath();
 for(const n of nations)outlines(ink,n,moving&&r<800);
 ink.lineJoin='round';ink.lineWidth=r>700?.92:.68;ink.strokeStyle=r>700?'#7ac1e89e':'#80bbdf89';ink.stroke();
 if(!moving)drawLights(ink,c);
 highlight(ink,focus,'#83e3ff',1.6);
 ink.restore()
}
function drawLights(ctx,c){
 const spacing=c.r/652,detail=Math.min(1,spacing);
 for(const [p,ll,energy,grain] of cityLights){
  let X,Y;
  if(c.flat){X=c.cx+(ll[0]-c.lon)*rad*c.r;Y=c.cy-(ll[1]-c.lat)*rad*c.r}
  else{
   const z=p[0]*c.sx+p[2]*c.cx0;
   if(z*c.cy0+p[1]*c.sy<.06)continue;
   X=c.cx+c.r*(p[0]*c.cx0-p[2]*c.sx);Y=c.cy-c.r*(p[1]*c.cy0-z*c.sy);
  }
  if(X<0||X>c.w||Y<0||Y>c.h)continue;
  const s=detail*.3+.45+Math.min(1,energy*.006);
  ctx.fillStyle=energy>75?'#fff1bf':'#ffc281';
  ctx.globalAlpha=Math.min(.88,.2+energy*.004);
  ctx.fillRect(X-s*.5,Y-s*.5,s,s);
  if(spacing>1.35){
   ctx.globalAlpha=.48;
   for(let i=1;i<=Math.min(6,spacing*1.3);i++){
    const a=grain*i*96;
    ctx.fillRect(X+sin(a)*spacing*.64,Y+cos(a*1.3)*spacing*.64,.88,.88)
   }
  }
 }
 ctx.globalAlpha=1;
}
async function prepareEarth(){
 const offline=window.offlineEarth;
 const [data,night,relief]=offline
   ? await Promise.all([offline.data,picture(offline.night),picture(offline.relief)])
   : await Promise.all([fetch('earth/countries-50m.json').then(r=>r.json()),picture('earth/earth-night.jpg').catch(()=>null),picture('earth/earth-topology.png').catch(()=>null)]);
 readAtlas(data);
 surface=makeSurface(night,relief);
 try{renderGPU=hardware()}catch{renderGPU=null}
 if(!renderGPU)fallback();
 else ground.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();refresh(true)});
}
