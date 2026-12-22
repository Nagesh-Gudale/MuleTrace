// Calibrated perspective scene. Each vertex stores a 3D position and its coordinates
// on the supplied material atlas. At the home pose each facade aligns to that view.
(()=>{
'use strict';
const box=$('atrium'),surface=$('lobby'),fx=$('light'),g=fx.getContext('2d'),call=$('callout'),
mini=$('mini'),mc=mini.getContext('2d'),img=new Image();
const bound=(x,a,b)=>Math.max(a,Math.min(b,x));
const F=1250,CX=864,CY=439,objs=[],faces=[],points=[],flights=[];
const camera={yaw:0,tilt:0,zoom:1,pan:0},target={...camera};
let W=1,H=1,dpr=1,sx=1,sy=1,ox=0,oy=0,drag=null,hover=null,invalid=true,loaded=false,hoverDelay;
let co=1,si=0,ct=1,st=0;
// Positive depth points towards the investigator. Build the room surfaces in camera space.
function vertex(u,v,z=0,tx=u,ty=v){
 const k=(F-z)/F,p={u:tx,v:ty,x:(u-CX)*k,y:(v-CY)*k,z,X:0,Y:0};
 points.push(p);return p
}
function project(p){
 const dz=si*p.x+co*p.z,z=ct*dz+st*p.y,scale=F/(F-z);
 p.X=ox+(co*p.x-si*p.z)*scale*sx;
 p.Y=oy+(ct*p.y-st*dz)*scale*sy;
}
function ground(y){return bound((y-465)*1.32,-150,340)}
function tri(a,b,c,shade=1,o=null){faces.push({a,b,c,shade,o})}
function quad(a,b,c,d,shade=1,o=null){tri(a,b,c,shade,o);tri(a,c,d,shade,o)}
// Hidden wall and floor returns extend the scene past the camera frustum.
const rows=[[-430,528,-215],[12,255,-215],[136,136,-215],[300,300,-189],[365,365,-145],[420,420,-64],[465,465,0],[545,545,106],[620,620,204],[680,680,284],[748,748,370],[911,608,461],[1210,400,520]];
const columns=[[-120,436,-78],[193,193,-80],[318,318,-110],[630,630,0],[1040,1040,0],[1380,1380,-90],[1535,1535,-100],[1890,1268,-72]];
const roomMesh=rows.map(([v,t,z])=>columns.map(([u,s,b])=>vertex(u,v,z-b*bound((465-v)/200,0,1),s,t)));
for(let i=1;i<rows.length;i++)for(let j=1;j<columns.length;j++){
 const a=roomMesh[i-1],b=roomMesh[i];quad(a[j-1],a[j],b[j],b[j-1],i<=2||i>=11||j===1||j===7?.48:1);
}
// Screen casings, roofs, porticos and kiosks are separate solids. Sides and
// fascia returns cover the gap exposed when the camera circles the front faces.
function solid(name,key,outline,center,kind='bank',back=0,uv){
 const points3=outline.map(([x,y,z])=>vertex(x,y,z,...(uv?uv(x,y):[x,y])));
 const hub=vertex(...center,...(uv?uv(center[0],center[1]):center.slice(0,2)));
 const o={name,key,kind,points:points3,center:hub,level:0,mark:points3.reduce((a,b)=>a.y<b.y?a:b)};
 if(name){
   const b=document.createElement('button');b.ariaLabel=name;b.title=name;b.type='button';
   b.onfocus=()=>setHover(o);b.onblur=()=>setHover(null);b.onclick=()=>activate(o);
   $('picks').append(b);o.btn=b;objs.push(o)
 }
 const count=points3.length;
 const behind=points3.map((p,i)=>{
   let [x,y]=outline[i],z=typeof back==='function'?back(x,y):back;
   return vertex(x,y,z,p.u+(x-center[0])*.06,p.v+(y-center[1])*.04)
 });
 for(let j=0;j<count;j++){
   const k=(j+1)%count;quad(behind[j],behind[k],points3[k],points3[j],.64,o);
 }
 for(let j=0;j<count;j++)tri(hub,points3[j],points3[(j+1)%count],1,o);
 return o;
}
const baseZ=(x,y)=>ground(y);
solid('Global transaction flow','Transaction Flow',[[321,161,-42],[584,211,-143],[584,347,-143],[321,392,-42]],[452,276,-93],'screen',(x,y)=>-179+bound((571-x)*.32,0,80));
solid('Risk distribution','Risk scores',[[1068,212,-158],[1245,203,-108],[1247,319,-108],[1068,306,-158]],[1156,261,-132],'screen',-184);
solid('Mule cluster detection','Candidate Graphs',[[1246,201,-109],[1483,185,-32],[1484,383,-32],[1246,348,-109]],[1363,278,-68],'screen',(x,y)=>-168+bound((x-1240)*.31,0,75));
solid('ChainRank model','Model Intelligence',[[697,193,-165],[928,191,-165],[928,260,-165],[697,260,-165]],[810,224,-165],'screen',-191);
function kiosk(id,x,y,w,h,z){
 return solid('ATM · Account '+id,id,[[x,y+10,z+8],[x+w*.24,y,z-22],[x+w*.84,y+1,z-23],[x+w,y+7,z-18],[x+w,y+h-7,z-15],[x+w*.72,y+h,z+12],[x,y+h-5,z+9]],[x+w*.47,y+h*.52,z+14],'atm',baseZ)
}
kiosk('2491',640,329,49,62,-99);
kiosk('4316',1145,350,54,78,-50);
// The central bank is symmetric. Project its western stonework onto the far portico.
solid('Central bank · Data explorer','Data Explorer',[[712,403,-68],[727,398,-67],[727,327,-70],[753,315,-68],[817,275,-79],[838,274,-88],[909,313,-77],[922,324,-68],[924,405,-64],[908,418,-46],[785,431,-40],[714,415,-47]],[819,354,-45],'bank',baseZ);
function branch(id,x,y,w,h,z,flip=1){
 const xyz=(u,v,d)=>[x+u*w,y+v*h,z+d*flip];
 return solid('Bank · Account '+id,id,[xyz(0,.15,-2),xyz(.45,0,-31),xyz(1,.13,-3),xyz(.97,.24,-2),xyz(.96,.86,2),xyz(.55,1,35),xyz(.04,.84,0),xyz(.04,.26,0) ],xyz(.54,.54,35),'bank',baseZ)
}
branch('1204',562,369,78,79,-34);
branch('9934',1032,366,82,69,-50);
branch('1068',1175,409,82,86,22);
kiosk('6072',555,431,51,77,57);
branch('5187',625,442,106,118,99);
const redBank=branch('3924',830,389,101,109,30);
solid('High risk · Account 3924','3924',[[868,376,54],[880,369,56],[895,376,56],[896,392,56],[884,401,58],[870,395,56]],[882,385,63],'alert',-89);
branch('7712',1108,449,116,123,116);
kiosk('8194',1041,494,88,124,170);
// Foreground console and the three physical monitor faces.
solid('Review risk reports','Risk Reports',[[258,606,227],[306,583,211],[361,606,226],[318,636,250]],[308,610,235],'monitor',baseZ);
solid('Candidate graph terminal','Candidate Graphs',[[613,607,341],[754,619,346],[744,716,349],[607,697,346]],[679,661,356],'monitor',baseZ);
solid('Account investigation terminal','Account Investigation',[[753,619,346],[898,634,352],[887,738,355],[743,716,349]],[820,678,354],'monitor',baseZ);
solid('Reports terminal','Risk Reports',[[899,634,352],[1057,649,365],[1044,747,368],[888,738,355]],[974,692,361],'monitor',baseZ);
const forId=id=>objs.find(o=>o.key===id);
function flight(coords,risk=false,fixedDepth=null){
 const ps=coords.map(([x,y])=>vertex(x,y,fixedDepth??ground(y)+2));flights.push({ps,risk,fixedDepth})
}
flight([[552,427],[501,441],[459,455],[537,480],[555,474]]);
flight([[604,462],[644,474],[705,493],[785,474],[823,461]]);
flight([[685,391],[643,405],[690,421],[750,434],[824,457]]);
flight([[733,519],[800,543],[861,558],[946,575]]);
flight([[806,524],[845,499],[866,479]],true);
flight([[928,439],[980,419],[1020,433],[1079,444],[1172,440]],false);
flight([[911,477],[940,490],[1011,517],[1043,530]],true);
flight([[911,449],[956,432],[980,419],[963,411]],true);
flight([[1210,579],[1248,590],[1270,571],[1304,547],[1340,515]]);
flight([[405,280],[429,270],[491,279],[520,299],[546,301]],false,-98);
flight([[1299,241],[1341,251],[1373,262],[1411,283],[1451,305],[1428,337],[1382,329],[1338,326],[1313,303],[1310,274],[1341,251]],true,-75);
// Render the same projected triangles through the GPU or Canvas 2D on systems
// without WebGL. UV interpolation reproduces the calibrated home view exactly.
function renderer(){
 // Project the occluded architectural returns into the atlas before rendering.
 const material=document.createElement('canvas');material.width=1536;material.height=1024;
 const mat=material.getContext('2d',{willReadFrequently:true});
 mat.drawImage(img,193,136,1343,612,193,136,1343,612);
 function returnFace(x,y,w,h,u,v,sw,sh,flipped=false,light=1){
   mat.save();mat.fillStyle='#0a111a';mat.fillRect(x,y,w,h);
   mat.globalAlpha=light;mat.translate(x+(flipped?w:0),y);if(flipped)mat.scale(-1,1);
   mat.drawImage(img,u,v,sw,sh,0,0,w,h);mat.restore()
 }
 returnFace(868,294,166,70,926,221,108,70,false,.87);
 returnFace(920,327,114,37,926,257,108,35,false,.9);
 returnFace(868,294,58,70,724,294,58,70,true,.97);
 returnFace(1330,556,180,121,1161,599,168,78,true,.83);
 returnFace(1426,556,84,121,1511,557,25,121,false,.92);
// Prepare the material once. A restrained detail pass keeps the small stone
// trim, window lines, signs and display elements distinct when magnified.
const texels=mat.getImageData(0,0,1536,1024);
const bytes=texels.data,copy=new Uint8Array(bytes);
for(let y=137;y<747;y++)for(let i=(y*1536+194)*4,end=(y*1536+1534)*4;i<end;i+=4){
 for(let k=i;k<i+3;k++){
   const c=copy[k],n=copy[k-6144],s=copy[k+6144],e=copy[k+4],w=copy[k-4];
   const edge=c-(n+s+e+w)*.25;
   const body=c-(copy[k-12288]+copy[k+12288]+copy[k-8]+copy[k+8])*.25;
   bytes[k]=c+Math.max(-27,Math.min(27,.94*edge+.22*body));
 }
}
mat.putImageData(texels,0,0);
const gl=surface.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});
if(!gl){
 // Drawing hundreds of clipped copies of the full texture becomes expensive on
 // software compositors. Walk only the covered spans, writing a single frame.
 const ctx=surface.getContext('2d',{alpha:false});
 const base=new Uint32Array(bytes.buffer),tones=new Map([[1,base]]);
 for(const {shade} of faces)if(!tones.has(shade)){
   const toned=new Uint32Array(base.length);
   for(let i=0;i<base.length;i++){
     const v=base[i];toned[i]=0xff000000|((v&255)*shade)|(((v>>8&255)*shade)<<8)|(((v>>16&255)*shade)<<16);
   }
   tones.set(shade,toned)
 }
 for(const f of faces)f.material=tones.get(f.shade);
 let frame,pixels,width,height;
 // 8-bit weights; interpolate red and blue in parallel.
 function mix(a,b,t){
   const rb=0x00ff00ff,R=a&rb,G=a&0xff00;
   return ((R+((((b&rb)-R)*t)>>8))&rb) | ((G+((((b&0xff00)-G)*t)>>8))&0xff00);
 }
 function textured(f){
   let a=f.a,b=f.b,c=f.c,t;
   if(a.Y>b.Y){t=a;a=b;b=t}if(b.Y>c.Y){t=b;b=c;c=t}if(a.Y>b.Y){t=a;a=b;b=t}
   const ax=a.X*dpr,ay=a.Y*dpr,bx=b.X*dpr,by=b.Y*dpr,cx=c.X*dpr,cy=c.Y*dpr;
   const first=Math.max(0,Math.ceil(ay-.5)),end=Math.min(height,Math.ceil(cy-.5));
   if(first>=end||Math.min(ax,bx,cx)>=width||Math.max(ax,bx,cx)<0)return;
   const area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
   if(Math.abs(area)<.00001)return;
   const ux=((b.u-a.u)*(cy-ay)-(c.u-a.u)*(by-ay))/area;
   const vx=((b.v-a.v)*(cy-ay)-(c.v-a.v)*(by-ay))/area;
   const uy=((c.u-a.u)*(bx-ax)-(b.u-a.u)*(cx-ax))/area;
   const vy=((c.v-a.v)*(bx-ax)-(b.v-a.v)*(cx-ax))/area;
   const ac=(cx-ax)/(cy-ay),ab=by===ay?0:(bx-ax)/(by-ay),bc=cy===by?0:(cx-bx)/(cy-by);
   const tex=f.material;
   for(let y=first;y<end;y++){
      const dy=y+.5-ay;
      const p=ax+ac*dy,q=y+.5<by?ax+ab*dy:bx+bc*(y+.5-by);
      const start=Math.max(0,Math.ceil(Math.min(p,q)-.5)),stop=Math.min(width,Math.ceil(Math.max(p,q)-.5));
      let u=a.u-.5+uy*dy+ux*(start+.5-ax),v=a.v-.5+vy*dy+vx*(start+.5-ax);
      for(let j=y*width+start,finish=y*width+stop;j<finish;j++,u+=ux,v+=vx){
        const i=(v|0)*1536+(u|0),fx=(u*256)&255,fy=(v*256)&255;
        pixels[j]=0xff000000|mix(mix(tex[i],tex[i+1],fx),mix(tex[i+1536],tex[i+1537],fx),fy);
      }
   }
 }
 return ()=>{
   if(!frame||width!==surface.width||height!==surface.height){
    width=surface.width;height=surface.height;
    frame=ctx.createImageData(width,height);pixels=new Uint32Array(frame.data.buffer)
   }
   for(let i=0;i<faces.length;i++)textured(faces[i]);
   ctx.putImageData(frame,0,0)
 }
}
 const program=gl.createProgram();
 function shader(kind,code){let sh=gl.createShader(kind);gl.shaderSource(sh,code);gl.compileShader(sh);gl.attachShader(program,sh)}
 shader(gl.VERTEX_SHADER,'attribute vec2 pos,uv; attribute float brightness; varying highp vec2 tex; varying mediump float light;void main(){gl_Position=vec4(pos,0.,1.);tex=uv;light=brightness;}');
 shader(gl.FRAGMENT_SHADER,'precision highp float; uniform sampler2D atlas; varying highp vec2 tex; varying mediump float light;void main(){gl_FragColor=vec4(texture2D(atlas,tex).rgb*light,1.);}');
 gl.linkProgram(program);gl.useProgram(program);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,material);
 const vertices=new Float32Array(faces.length*15);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 for(const [name,n,start] of [['pos',2,0],['uv',2,8],['brightness',1,16]]){
   const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,20,start)
 }
 return ()=>{
   gl.viewport(0,0,surface.width,surface.height);
   let i=0;for(const f of faces)for(const p of [f.a,f.b,f.c]){
     vertices[i++]=2*p.X/W-1;vertices[i++]=1-2*p.Y/H;vertices[i++]=p.u/1536;vertices[i++]=p.v/1024;vertices[i++]=f.shade
   }
   gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,faces.length*3)
 }
}

let paint,floor=-1,viewDirty=true,labelsDirty=true,callW=0,callH=0;
const skyLinks=chains.map(c=>transferEdges.map(([i,j],n)=>{
 const a=forId(c[i][0]),b=forId(c[j][0]);
 const u=a.center,v=b.center,points3=[];
 for(let k=0;k<=36;k++){
   const t=k/36,r=1-t;
   const p=vertex(0,0,0);
   p.x=r*u.x+t*v.x;p.z=r*u.z+t*v.z;
   p.y=r*u.y+t*v.y-4*t*r*[74,138,61,51,95][n];
   points3.push(p);
 }
 return {a,b,arc:points3,hot:i===2||j===2}
}));
function stopTrace(){
 floor=-1;$('floorTools').hidden=true;invalid=true;
 if(!q('#menu .active')||q('#menu .active').dataset.go===menu[3])setActive(menu[0]);
}
function startTrace(group){
 if(layer)setLayer(layer);floor=group;setActive(menu[3]);
 $('routeName').textContent='Mule Trace';$('floorTools').hidden=false;
 qa('#floorTools [data-floor]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.floor===group)));
 Object.assign(target,{yaw:0,tilt:0,pan:0,zoom:1});setHover(null);invalid=true;
}
$('off').onclick=stopTrace;
function drawTrace(t){
 g.save();g.fillStyle='#00091796';g.fillRect(0,0,W,H);
 const group=chains[floor];
 for(const [id] of group){
  const o=forId(id);pathOf(o);g.save();g.clip();g.clearRect(o.x-2,o.y-2,o.w+4,o.h+4);g.restore()
 }
 for(const {arc,hot} of skyLinks[floor]){
   const color=hot?'#ff5664':'#61cdff';g.strokeStyle=color;g.fillStyle='#f8ffff';g.lineWidth=1.8;
   g.shadowBlur=8;g.shadowColor=color;g.beginPath();
   for(const p of arc)g.lineTo(p.X,p.Y);
   g.stroke();
   for(let k=0;k<2;k++){
     const f=((t*.00039+k*.5+.21)%1)*36,i=Math.floor(f),a=arc[i],b=arc[i+1],u=f-i;
     const x=a.X*(1-u)+b.X*u,y=a.Y*(1-u)+b.Y*u;
     glow(g,x,y,12,color);g.save();g.translate(x,y);g.rotate(Math.atan2(b.Y-a.Y,b.X-a.X));
     g.fillStyle='#ffffff';g.beginPath();g.moveTo(-4,-3.5);g.lineTo(5,0);g.lineTo(-4,3.5);g.fill();g.restore()
   }
 }
 g.shadowBlur=0;
 for(const [id,role] of group){
  const o=forId(id),color=role==='Mule'?'#ff6676':'#8cd9ff';
  const compact=W<790,label=compact?id:id+'  ·  '+role;
  g.font='bold 12px Room, sans-serif';const w=g.measureText(label).width+18;
  const x=o.center.X-w/2,y=o.y-15;
  if(o.center.X<0||o.center.X>W)continue;
  g.fillStyle='#071523f7';g.strokeStyle=color;g.lineWidth=1;
  g.beginPath();g.roundRect(x,y,w,24,5);g.fill();g.stroke();
  g.fillStyle=color;g.fillText(label,x+9,y+16);o.traceBox=[x,y,w]
 }
 g.restore()
}

// Fine architectural linework is projected from the same triangles as the
// underlying facades. Vector strokes and type stay independent of the photo.
const details=document.createElement('canvas');
details.id='details';details.setAttribute('aria-hidden','true');surface.after(details);
const pen=details.getContext('2d'),marks=[];
function pointAt(x,y){
 for(let i=faces.length-1;i>=0;i--){
  const {a,b,c,shade}=faces[i];if(shade!==1)continue;
  const X=b.u-a.u,Y=b.v-a.v,U=c.u-a.u,V=c.v-a.v,D=X*V-U*Y;
  if(Math.abs(D)<.01)continue;
  const s=((x-a.u)*V-(y-a.v)*U)/D,t=(X*(y-a.v)-Y*(x-a.u))/D;
  if(s>=-.0001&&t>=-.0001&&s+t<=1.0001)return ()=>[a.X+s*(b.X-a.X)+t*(c.X-a.X),a.Y+s*(b.Y-a.Y)+t*(c.Y-a.Y)]
 }
 return ()=>[ox+(x-CX)*sx,oy+(y-CY)*sy]
}
function stroke(color,width,...xy){
 const pts=[];for(let i=0;i<xy.length;i+=2)pts.push(pointAt(xy[i],xy[i+1]));
 marks.push(()=>{pen.beginPath();for(const p of pts)pen.lineTo(...p());pen.strokeStyle=color;pen.lineWidth=Math.max(.52,width*sx);pen.stroke()})
}
function sign(x,y,w,h,angle,caption,bg,fg,font='Arial'){
 const pos=pointAt(x,y);
 marks.push(()=>{
  pen.save();pen.translate(...pos());pen.scale(sx,sy);pen.rotate(angle);
  const grad=pen.createLinearGradient(0,-h/2,0,h/2);
  grad.addColorStop(0,bg+'cd');grad.addColorStop(.25,bg);grad.addColorStop(.8,bg);grad.addColorStop(1,bg+'db');
  pen.fillStyle=grad;pen.fillRect(-w/2,-h/2,w,h);
  pen.fillStyle=fg;pen.textAlign='center';pen.textBaseline='middle';
  pen.font='bold '+h*.86+'px '+font+', sans-serif';pen.fillText(caption,0,h*.045,w*.96);pen.restore()
 })
}
const gold='#ffebbdc7',dark='#22130cbb',ice='#b7e5ffc9';
stroke(gold,1,741,319,821,278,900,319);
stroke(dark,1,755,316,821,283,886,316);
stroke(gold,.8,765,313,821,286,878,313,765,313);
stroke(gold,1,728,326,765,325,765,318,878,318);
stroke(gold,.85,727,332,767,334,869,334);
for(const x of [770,794,850,874]){
 stroke(dark,.9,x-5,343,x-5,399);
 stroke(gold,.9,x-3,342,x-3,399);
 stroke('#fff3d66e',.55,x,343,x,399);
 stroke(dark,.9,x+5,342,x+5,399);
 for(const y of [338,341,400,403])stroke(gold,.75,x-7,y,x+7,y);
}
for(const x of [747,763,881,897])for(const y of [347,375]){
 stroke(dark,.95,x-3,y+13,x-3,y,x+3,y,x+3,y+13,x-3,y+13);
 stroke('#ffdf8dba',.7,x-1,y+1,x-1,y+11);
 stroke(dark,.65,x-3,y+6,x+3,y+6)
}
stroke('#f8cd8ab0',.9,813,399,813,360,816,352,825,345,834,352,837,360,837,398);
stroke('#f1bf7777',.7,825,347,825,400);
sign(821,326.5,62,15,0,'BANK','#50351c','#fff1c8','Georgia');
for(const [x,y,w,h,red] of [[562,369,78,79],[1032,366,82,69],[1175,409,82,86],[625,442,106,118],[1108,449,116,123],[830,389,101,109,true]]){
 const s=(col,th,...a)=>stroke(col,th,...a.map((v,i)=>i%2?y+v*h:x+v*w));
 const c=red?'#ffd9bc':gold,b=red?'#862121aa':dark;
 s(c,1,0,.16,.46,.013,.99,.15,.54,.277,0,.16);
 s(b,.8,.08,.16,.46,.048,.91,.15,.54,.246,.08,.16);
 s(c,.65,.04,.223,.54,.342,.96,.21);
 s(b,.9,.04,.239,.54,.357,.96,.226);
 for(const [u,top,end] of [[.095,.26,.8],[.435,.34,.89],[.608,.335,.88],[.903,.25,.8]]){
  s(c,.85,u-.029,top,u-.029,end);
  s(b,.88,u+.032,top,u+.032,end);
  for(const v of [top,end])s(c,.72,u-.046,v,u+.046,v);
 }
 s(c,.85,.045,.843,.54,.96,.956,.823);
 s(b,.85,.03,.87,.54,.99,.97,.85);
}
sign(867,417,31,9,.219,'BANK','#9a3628','#ffe8c3','Georgia');
sign(648,474,30,9,.25,'BANK','#644121','#fff0c5','Georgia');
for(const [x,y,w,h,a] of [[1073,531,44,17,.19],[1165,366,24,11,.13],[573,450,21,10,.26],[653,342,17,8,.06],[676,341,17,8,-.1]]){
 sign(x,y,w,h,a,'ATM','#073979','#f3fcff');
 if(w>17){
  const k=w/44;
  const l=(c,t,...a)=>stroke(c,t,...a.map((n,i)=>i%2?y+n*k:x+n*k));
  l(ice,.95,-22,4,20,12,17,60,-23,51,-22,4);
  l('#6784a9',1.25,-10,16,12,20,8,39,-14,35,-10,16);
  for(let i=0;i<4;i++)l('#85c6f8',1,14,22+i*4,17,22+i*4);
  l('#07111c',2,-14,48,6,52)
 }
}
sign(839,224,167,23,-.005,'CHAINRANK-AML','#071726','#d4eeff');
sign(839,244,167,13,-.005,'SUSPICIOUS ACCOUNT DETECTION','#071726','#deedff');
sign(382,188,101,12,.166,'Global Transaction Flow','#051323','#e4f4ff');
sign(1114,226,76,12,-.04,'Risk Distribution','#061625','#e4f4ff');
sign(1318,214,121,13,-.052,'Mule Cluster Detection','#061625','#e4f4ff');
for(const pts of [[327,166,581,213,581,345,327,388,327,166],[1071,215,1241,207,1242,315,1071,303,1071,215],[1251,205,1479,190,1479,378,1251,345,1251,205]])stroke('#87c1ef98',.8,...pts);
const network=[[1299,241],[1341,251],[1310,274],[1373,262],[1339,290],[1411,283],[1382,329],[1338,326],[1313,303],[1428,337],[1451,305],[1268,309],[1292,328],[1287,291]];
for(const [a,b] of [[0,1],[1,2],[1,3],[2,4],[3,5],[5,6],[6,7],[2,7],[8,9],[5,9],[5,10],[1,7],[3,7],[4,6],[9,10],[8,12],[12,11],[11,13],[13,2]])stroke('#fb6575c9',.68,...network[a],...network[b]);
function badge(x,y,r,c,alert){
 const center=pointAt(x,y);
 marks.push(()=>{const [X,Y]=center();pen.beginPath();pen.arc(X,Y,r*sx,0,2*Math.PI);pen.fillStyle=c;pen.fill();pen.strokeStyle='#fff2d9';pen.lineWidth=Math.max(.8,.82*sx);pen.stroke();pen.fillStyle='white';
 if(alert){pen.font='bold '+r*sx*1.57+'px Arial';pen.textAlign='center';pen.textBaseline='middle';pen.fillText('!',X,Y+sx)}
 else{pen.beginPath();pen.arc(X,Y,r*sx*.38,0,2*Math.PI);pen.fill()}
 })
}
network.forEach(([x,y],i)=>badge(x,y,[1,5,6].includes(i)?4.6:2.7,'#e53c4b'));
badge(882,385,13,'#c9212c',true);
function paintDetails(){
 pen.clearRect(0,0,W,H);pen.lineJoin='round';pen.lineCap='round';
 for(const draw of marks)draw()
}
function resize(){
 if(!box.clientWidth)return;
 W=box.clientWidth;H=box.clientHeight;dpr=Math.min(Math.max(1,devicePixelRatio||1),2.5,Math.sqrt(5700000/(W*H)));
 viewDirty=labelsDirty=true;callW=callH=0;
 for(const c of [surface,fx]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
 const density=Math.min(Math.max(2,dpr),3,Math.sqrt(8700000/(W*H)));
 details.width=Math.round(W*density);details.height=Math.round(H*density);
 pen.setTransform(details.width/W,0,0,details.height/H,0,0);g.setTransform(dpr,0,0,dpr,0,0);invalid=true
}
new ResizeObserver(resize).observe(box);
function update(){
 co=Math.cos(camera.yaw);si=Math.sin(camera.yaw);ct=Math.cos(camera.tilt);st=Math.sin(camera.tilt);
 const width=W/1340,height=H/604;
 sx=Math.max(width,height*.91)*camera.zoom;
 sy=bound(height*camera.zoom,sx*.91,sx*1.1);
 ox=W/2+camera.pan*sx;oy=H*.5;
 for(const p of points)project(p);
 paint();paintDetails();
 for(const o of objs){
   const xs=o.points.map(p=>p.X),ys=o.points.map(p=>p.Y);
   o.x=Math.min(...xs);o.y=Math.min(...ys);o.w=Math.max(...xs)-o.x;o.h=Math.max(...ys)-o.y;
   if(!labelsDirty)continue;
   o.btn.hidden=o.x+o.w<4||o.x>W-4||o.y+o.h<4||o.y>H-4;
   o.btn.style.cssText=`left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px`;
 }
 labelsDirty=false;
}
function placeCallout(){
 const obj=hover||forId(selected)||redBank;
 if(!obj)return;
 const key=obj.key;
 const c=key==='3924'?objs.find(o=>o.kind==='alert'):obj;
 const a=c.center.X;
 const hide=(floor!==-1&&!hover)||a<-12||a>W+12||c.y>H+12||c.y<-12||!!layer&&!hover;
 if(hide){if(!call.hidden)call.hidden=true;return}
 if(call.hidden)call.hidden=false;
 if(call.dataset.name!==obj.name||!callW){
 let label,body;
 if(acct(key)){
  const [,role,s]=acct(key),flag=s>=75;
  label=`Account ID: ${key}`;
  body=`<span>${icon('user')}${label}</span><span class="${flag?'flag':'ok'}">${icon(flag?'alert':'node')}${flag?'High':s>=50?'Moderate':'Low'} Risk</span><span class="${flag?'flag':'ok'}"><i></i>${role==='Mule'?'Mule Cluster Member':role+' · '+s+' / 100'}</span>`;
  if(obj.kind==='atm')body=body.replace('Account ID:', 'ATM · Account');
  call.dataset.account=key;delete call.dataset.go;
 }else{
  label=obj.name;body='<span>'+icon('expand')+label+'</span>';delete call.dataset.account;call.dataset.go=key;
 }
   call.innerHTML=body;call.dataset.name=obj.name;call.setAttribute('aria-label','Inspect '+label);
   callW=call.offsetWidth;callH=call.offsetHeight;
 }
 const x=bound(a,12+callW*.09,W-callW*.91-10), y=bound(c.y-6,callH+9,H-12);
 call.style.transform='translate3d('+Math.round(x-callW*.09)+'px,'+Math.round(y-callH)+'px,0)';
}
function setHover(o){
 clearTimeout(hoverDelay);
 if(o===hover)return;
 hover=o;surface.style.cursor=o?'pointer':'grab';invalid=true
}
function activate(o){if(acct(o.key))account(o.key);else go(o.key)}
function pick(x,y){
 if(floor>=0){
   for(const [id] of chains[floor]){
      const o=forId(id),[a,b,w]=o.traceBox||[-300,-300,0];
      if(x>a&&x<a+w&&y>b&&y<b+24)return o
   }
   for(const {arc,b} of skyLinks[floor]){
     if(arc.some(p=>Math.hypot(x-p.X,y-p.Y)<7))return b
   }
 }
 for(let i=objs.length-1;i>=0;i--){
   const o=objs[i];if(x<o.x-3||x>o.x+o.w+3||y<o.y-4||y>o.y+o.h+4)continue;
   let hit=false,ps=o.points;
   for(let j=0,k=ps.length-1;j<ps.length;k=j++){
     const a=ps[j],b=ps[k];
     if((a.Y>y)!==(b.Y>y)&&x<(b.X-a.X)*(y-a.Y)/(b.Y-a.Y)+a.X)hit=!hit
   }
   if(hit)return o
 }
 // Pick visible light paths by their actual projected endpoints.
 for(const [i,f] of flights.entries()){
   if(layer&&layer!==(f.risk?'risk':'normal'))continue;
   for(let j=1;j<f.ps.length;j++){
     const a=f.ps[j-1],b=f.ps[j],dx=b.X-a.X,dy=b.Y-a.Y;
     const k=bound(((x-a.X)*dx+(y-a.Y)*dy)/(dx*dx+dy*dy||1),0,1);
     if(Math.hypot(x-a.X-k*dx,y-a.Y-k*dy)<6)return forId(['1204','5187','1204','5187','3924','9934','7712','3924','1068'][i])
   }
 }
 return null
}
const glows=new Map();
function glow(ctx,x,y,r,c,alpha=1){
 let stamp=glows.get(c);
 if(!stamp){
   stamp=document.createElement('canvas');stamp.width=stamp.height=80;
   const b=stamp.getContext('2d'),grad=b.createRadialGradient(40,40,0,40,40,40);grad.addColorStop(0,'#ffffff');grad.addColorStop(.18,c);grad.addColorStop(1,c+'00');b.fillStyle=grad;b.fillRect(0,0,80,80);glows.set(c,stamp)
 }
 ctx.globalAlpha=alpha;ctx.drawImage(stamp,x-r,y-r,2*r,2*r);ctx.globalAlpha=1
}
function pathOf(o){g.beginPath();for(const p of o.points)g.lineTo(p.X,p.Y);g.closePath()}
const lamps=[[359,548,198],[612,313,-149],[1192,344,-100],[259,260,-65],[1364,403,0],[799,464,27],[1012,566,134],[737,508,81],[548,417,-36],[694,381,-104]].map(v=>vertex(...v));
function lights(t){
 g.clearRect(0,0,W,H);g.save();
 if(floor!==-1){drawTrace(t);g.restore();return}
 if(layer){g.fillStyle='rgba(2,8,15,.62)';g.fillRect(0,0,W,H)}
 if(layer==='bank'||layer==='high'){
  for(const o of objs)if(layer==='bank'?o.kind==='bank':acct(o.key)?.[2]>=75){pathOf(o);g.save();g.clip();g.clearRect(o.x-2,o.y-2,o.w+4,o.h+4);g.restore()}
 }
 g.globalCompositeOperation='lighter';
 for(const [i,{ps,risk,fixedDepth}] of flights.entries()){
   const on=layer===(risk?'risk':'normal');
   if(layer&&!on)continue;
   const color=risk?'#ff2139':'#4ba7ff';
   g.beginPath();for(const p of ps)g.lineTo(p.X,p.Y);
   g.strokeStyle=on?color:risk?'#ff303c7f':'#46acff45';g.lineWidth=on?2.2:1;g.stroke();
   if(on)for(const p of ps)glow(g,p.X,p.Y,7,color);
   for(let k=0;k<(on?4:2);k++){
     const phase=(t*.00028+i*.356+k/(on?4:2))%1*(ps.length-1),j=Math.floor(phase),a=ps[j],b=ps[j+1],mix=phase-j;
     const x=a.X+(b.X-a.X)*mix,y=a.Y+(b.Y-a.Y)*mix;
     const len=Math.hypot(b.X-a.X,b.Y-a.Y)||1;
     const tail=Math.min(15,len*mix);
     g.beginPath();g.moveTo(x-tail*(b.X-a.X)/len,y-tail*(b.Y-a.Y)/len);g.lineTo(x,y);
     g.lineWidth=fixedDepth?1:1.75;g.strokeStyle=risk?'#ff6365':'#83d4ff';g.stroke();
     glow(g,x,y,(fixedDepth?4:7)*bound(sx,.72,1.65),color,.75);
     g.fillStyle='white';g.beginPath();g.arc(x,y,fixedDepth?1.25:2.1,0,Math.PI*2);g.fill()
   }
 }
 // Photometric sources are anchored in the scene, independent of the DOM.
 for(const p of lamps){
   const intensity=.12+.018*Math.sin(t*.002+p.x);
   if(!layer)glow(g,p.X,p.Y,21*sx,'#ffb25c',intensity);
 }
 const alert=objs.find(o=>o.kind==='alert').center,beat=t%2150/2150;
 if(!layer||layer==='high'||layer==='risk'){
   glow(g,alert.X,alert.Y,28*sx,'#ff1020',.24+.09*Math.sin(beat*6.28));
   g.beginPath();g.arc(alert.X,alert.Y,(13+beat*17)*sx,0,Math.PI*2);g.strokeStyle='rgba(255,80,75,'+(1-beat)*.95+')';g.lineWidth=1.5;g.stroke();
 }
 g.restore();
 for(const o of objs){
   const badge=acct(o.key),hot=badge?.[2]>=75,c=hot?'#ff7074':'#75ceff';
   const marked=layer==='high'&&hot||layer==='bank'&&o.kind==='bank';
   if(o===hover||marked){
     g.save();pathOf(o);g.strokeStyle=c;g.shadowColor=c;g.shadowBlur=14;g.lineWidth=1.45;g.stroke();g.fillStyle=c+'23';g.fill();g.restore()
   }
   if((marked||settings.labels)&&badge&&o.kind!=='alert'&&o!==hover){
     const x=o.center.X,y=o.y-8;
     g.fillStyle='#071422eb';g.fillRect(x-22,y-15,44,19);g.font='12px Room,sans-serif';g.textAlign='center';g.fillStyle=c;g.fillText(o.key,x,y-1)
   }
 }
}
function miniMap(t){
 const w=mini.clientWidth,h=mini.clientHeight;if(!w||!h)return;
 const d=Math.min(3,Math.max(2,devicePixelRatio||1));
 if(mini.width!==Math.round(w*d)||mini.height!==Math.round(h*d)){mini.width=Math.round(w*d);mini.height=Math.round(h*d)}
 mc.setTransform(w*d/273,0,0,h*d/173,0,0);
 mc.drawImage(img,560,795,273,173,0,0,273,173);
 mc.globalCompositeOperation='lighter';
 const nodes=[[42,141],[89,126],[125,118],[136,79],[161,74],[182,64],[232,56],[164,95],[244,150],[119,100],[145,58]];
 nodes.forEach(([x,y],i)=>{
   const hot=i%5===0||i===6;if(layer==='normal'&&hot||layer==='risk'&&!hot)return;
   const color=hot?'#ff4856':'#448eff',b=nodes[(i+1)%nodes.length],v=(t*.00034+i*.47)%1;
   glow(mc,x,y,5+3*Math.sin(t*.003+i),color,.85);
   if(i<8)glow(mc,x+(b[0]-x)*v,y+(b[1]-y)*v,3,color,.94)
 });
 mc.globalCompositeOperation='source-over'
}
let last=-100,miniTime=-200,previousTick=0,settled=true;
const keys=Object.keys(camera);
function tick(now){
 requestAnimationFrame(tick);
 if(document.hidden||!loaded||!room.hidden||!W||dlg.open)return;
 const dt=bound(now-previousTick,1,80);previousTick=now;
 const ease=drag?.moved||!settings.depth?1:1-Math.exp(-dt/45);
 let moving=false;
 for(let i=0;i<keys.length;i++){
   const k=keys[i],d=target[k]-camera[k];if(!d)continue;
   const done=Math.abs(d)<(k==='pan'?.35:.00065)||ease===1;
   camera[k]=done?target[k]:camera[k]+d*ease;
   moving=true
 }
 const ended=!moving&&!settled;
 if(ended)labelsDirty=true;
 settled=!moving;
 const draw=invalid||moving||ended||viewDirty;
 if(!draw&&(!settings.motion||now-last<30))return;
 if(viewDirty||moving||ended){update();viewDirty=false}
 if(draw)placeCallout();
 const t=settings.motion?now:257;lights(t);last=now;
 if((!moving||miniTime<0)&&(invalid||now-miniTime>96)){miniMap(t);miniTime=now}
 invalid=false
}
function zoom(f){target.zoom=bound(target.zoom*f,1,2.25);if(target.zoom<=1.01)target.pan=0;invalid=true}
function reset(){
 stopTrace();Object.assign(target,{yaw:0,tilt:0,pan:0,zoom:1});selected='3924';setHover(null);
 if(layer)setLayer(layer);invalid=true
}
function aim(dx,dy,base){
 target.yaw=bound(base.yaw-dx*.0009,-.135,.135);
 target.tilt=bound(base.tilt-dy*.00092,-.095,.095);
 const limit=Math.max(0,662-W/(2*sx));
 target.pan=bound(base.pan+dx/sx*.85,-limit,limit); if(limit<1)target.zoom=1+Math.min(.064,Math.hypot(target.yaw,target.tilt)*.51)
}
surface.onpointerdown=e=>{
 if(drag)return;surface.setPointerCapture(e.pointerId);
 drag={...target,x:e.clientX,y:e.clientY,id:e.pointerId,moved:false}
};
surface.onpointermove=e=>{
 if(!drag){
   const o=pick(e.offsetX,e.offsetY);
   if(!o&&hover){clearTimeout(hoverDelay);hoverDelay=setTimeout(()=>setHover(null),180)}else setHover(o);
   return
 }
 if(e.pointerId!==drag.id)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(Math.hypot(dx,dy)>4)drag.moved=true;
 if(drag.moved){setHover(null);surface.style.cursor='grabbing';aim(dx,dy,drag)}
};
surface.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const o=pick(e.offsetX,e.offsetY);if(!drag.moved&&o)activate(o);
 drag=null;surface.style.cursor=o?'pointer':'grab'
};
surface.onpointercancel=()=>{drag=null};
surface.onpointerleave=()=>{if(!drag)hoverDelay=setTimeout(()=>setHover(null),200)};
call.onpointerenter=()=>clearTimeout(hoverDelay);
box.onpointerleave=()=>setHover(null);
surface.ondblclick=reset;
surface.addEventListener('wheel',e=>{if(e.ctrlKey||innerWidth<=720)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))},{passive:false});
surface.onkeydown=e=>{
 const arrows={ArrowLeft:[65,0],ArrowRight:[-65,0],ArrowUp:[0,42],ArrowDown:[0,-42]};
 if(arrows[e.key])aim(...arrows[e.key],{...target});else if(e.key==='Home')reset();else if('+-='.includes(e.key))zoom(e.key==='-'?.84:1.19);else return;
 e.preventDefault()
};
$('plus').onclick=()=>zoom(1.18);$('minus').onclick=()=>zoom(1/1.18);$('reset').onclick=reset;
window.scene3d={trace:startTrace,stop:stopTrace,reset,refresh(){invalid=true},select(id){selected=id;hover=null;invalid=true}};
$('orbit').onclick=()=>openDistrict(floor<0?'all':floor);
img.onload=()=>{loaded=true;paint=renderer();resize();requestAnimationFrame(tick)};
img.src=window.localAtlas||'atrium.webp';
surface.addEventListener('webglcontextlost',e=>{e.preventDefault();loaded=false});
surface.addEventListener('webglcontextrestored',()=>{paint=renderer();loaded=true;invalid=true});
})();
