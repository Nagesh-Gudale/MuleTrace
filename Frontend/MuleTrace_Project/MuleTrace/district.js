'use strict';
(() => {
const canvas=document.getElementById('world'),room=canvas.parentElement,labels=document.getElementById('labels');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const vertices=[],faces=[],pickMeshes=[],markers=[],routes=[],particles=[];
let owner=null,seed=41;
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
const colorCache=new Map();
function rgb(color){if(!colorCache.has(color)){let n=parseInt(color.slice(1),16);colorCache.set(color,[(n>>16)/255,((n>>8)&255)/255,(n&255)/255])}return colorCache.get(color)}
// Static ambient occlusion and light falloff are baked per face in world space.
const lamps=[],beacons=[[.35,1.25,1.1],[3.72,.48,.78]];
for(let x=-8;x<=8;x+=2)for(const z of [-5.65,4.95])lamps.push([x,.74,z]);
function illuminate(a,b,c,color,light){
 const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3;
 const base=rgb(color);
 const emissive=base[2]>.8||base[0]>.94||color==='#c4a775'||color==='#ff7664';
 if(emissive)return base.map(v=>Math.min(1,v*light*1.13));
 const falloff=(X,Z)=>Math.exp(-((x-X)**2+(z-Z)**2)*.55);
 const warm=falloff(Math.round(x*.5)*2,z>0?4.95:-5.65)*.69+.36*falloff(.3,-3.1);
 const hot=1.15*falloff(.35,1.25)+.77*falloff(3.72,.48);
 const fade=1-Math.min(.34,Math.max(Math.abs(x)-8,Math.abs(z)-6,0)*.046);
 const sky=(.62+Math.min(y,.95)*.12+(y>1.56?.1:0))*fade;
 const facets=[sky+warm+hot,sky+warm*.69+hot*.16,sky*1.08+warm*.29+hot*.16];
 return base.map((v,i)=>Math.min(1,v*light*facets[i]+(i===0?.07*hot:0)+.02*warm));
}
function tri(a,b,c,color,light=1){let col=illuminate(a,b,c,color,light);for(const p of [a,b,c])vertices.push(...p,...col);faces.push({a,b,c,ink:(255<<24)|(Math.round(col[2]*255)<<16)|(Math.round(col[1]*255)<<8)|Math.round(col[0]*255)});if(owner)owner.tris.push([a,b,c])}
function quad(a,b,c,d,col,l){tri(a,b,c,col,l);tri(a,c,d,col,l)}
function box(x,y,z,w,h,d,c){const first=faces.length;const a=x-w/2,b=x+w/2,f=z+d/2,k=z-d/2,t=y+h;quad([a,t,k],[b,t,k],[b,t,f],[a,t,f],c,1.13);quad([a,y,f],[b,y,f],[b,t,f],[a,t,f],c,.89);quad([b,y,k],[a,y,k],[a,t,k],[b,t,k],c,.64);quad([a,y,k],[a,y,f],[a,t,f],[a,t,k],c,.69);quad([b,y,f],[b,y,k],[b,t,k],[b,t,f],c,.77);for(let i=first+2;i<faces.length;i++)faces[i].solid=true}
function cylinder(x,y,z,r,h,color,n=12,topRadius=r){const top=[x,y+h,z];for(let i=0;i<n;i++){let t=i*2*Math.PI/n,u=(i+1)*2*Math.PI/n;const a=[x+r*Math.cos(t),y,z+r*Math.sin(t)],b=[x+r*Math.cos(u),y,z+r*Math.sin(u)],c=[x+topRadius*Math.cos(u),y+h,z+topRadius*Math.sin(u)],d=[x+topRadius*Math.cos(t),y+h,z+topRadius*Math.sin(t)];quad(a,b,c,d,color,.78+.23*Math.cos(t-1));tri(top,d,c,color,1.12)}}
function strip(a,b,w,c){let dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)||1,ox=w*dz/len,oz=-w*dx/len;quad([a[0]+ox,a[1],a[2]+oz],[b[0]+ox,b[1],b[2]+oz],[b[0]-ox,b[1],b[2]-oz],[a[0]-ox,a[1],a[2]-oz],c)}
function ring(x,y,z,r,w,c){for(let i=0;i<64;i++){let a=i*Math.PI/32,b=(i+1)*Math.PI/32;strip([x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],w,c)}}
function marker(x,y,z,label,target,alert=false){const el=document.createElement('button');el.className='tag'+(alert?' alert':'');el.textContent=label;el.setAttribute('aria-label','Inspect '+label);el.onclick=()=>activate(target);labels.append(el);markers.push({x,y,z,el,target,label})}
function activate(target){/^\d+$/.test(target)?account(target):go(target)}
function object(target,build){owner={target,tris:[]};pickMeshes.push(owner);build();owner=null}
const gold='#c7a677',stone='#bab3a2',dark='#233241',blue='#79cfff',red='#ff7664';
// The district extends past the viewport in every direction.
quad([-20,-.04,-20],[20,-.04,-20],[20,-.04,20],[-20,-.04,20],'#0c1820');
for(let i=-11;i<11;i++)for(let j=-9;j<11;j++){
  const glow=Math.max(0,1-Math.hypot(i-.2,j-1.3)/4);
  const n=Math.floor(19+random()*7);
  const hex=[n+Math.round(34*glow),n+12,n+22].map(k=>k.toString(16).padStart(2,'0')).join('');
  quad([i,-.016,j],[i+.984,-.016,j],[i+.984,-.016,j+.984],[i,-.016,j+.984],'#'+hex);
}
function avenue(x,z,length,vertical){
  function lane(offset,start,end,width,color,y){
    const point=t=>vertical?[x+offset,y,z+t]:[x+t,y,z+offset];
    strip(point(start),point(end),width,color);
  }
  lane(0,-length,length,.64,'#0e1923',-.011);
  for(const side of [-1,1]){
    lane(.61*side,-length,length,.026,'#62625d',-.005);
    lane(.53*side,-length,length,.009,'#c6ac80',-.003);
  }
  for(let i=-length;i<length;i+=.72)lane(0,i,i+.32,.015,'#7c9099',-.002);
}
avenue(0,-6.4,17,false);
avenue(0,5.7,17,false);
for(const x of [-9.35,9.35])avenue(x,0,15,true);
function tower(x,z,width,height){
  const radius=width/2;
  box(x,0,z,width,height,width,'#182837');
  box(x,height,z,width+.05,.08,width+.05,'#475969');
  box(x,height+.08,z,width*.66,.22,width*.68,'#2b3946');
  for(let y=.32;y<height-.15;y+=.46){
    for(let n=0;n<5;n++){
      const start=width*(n/5-.46),end=start+width*.12;
      const tint=random()>.77?'#c4a775':random()>.57?'#486782':'#243e52';
      const front=z+radius+.005;
      quad([x+start,y,front],[x+end,y,front],[x+end,y+.21,front],[x+start,y+.21,front],tint);
      const side=x-Math.sign(x)* (radius+.005);
      quad([side,y,z+start],[side,y,z+end],[side,y+.21,z+end],[side,y+.21,z+start],tint,.75);
    }
  }
}
for(let i=-5;i<=5;i++){
  tower(i*2.85,-13,2.56,5+random()*6);
  tower(i*2.85,-9,2.3,2.6+random()*3.3);
}
for(const sign of [-1,1]){
  for(let j=-2;j<=3;j++)tower(sign*11.85,j*2.85,2.3,1.3+random()*2);
}
for(let i=-8;i<=8;i+=2){
  for(const z of [-5.65,4.95]){
    cylinder(i,.01,z,.046,.64,'#9c896a',6);
    cylinder(i,.65,z,.083,.13,'#ffda94',8);
    ring(i,.004,z,.19,.012,'#927349');
  }
}
// Raised lettering built out of front-facing strokes. The strokes are geometry
// in the scene, so roofs, walls and nearby towers can occlude them naturally.
const glyphs={
 A:[[0,0,.5,1],[.5,1,1,0],[.22,.43,.78,.43]],
 T:[[0,1,1,1],[.5,1,.5,0]],
 M:[[0,0,0,1],[0,1,.5,.32],[.5,.32,1,1],[1,1,1,0]],
 B:[[0,0,0,1],[0,1,.75,1],[.75,1,.95,.78],[.95,.78,.75,.52],[.75,.52,0,.52],[.75,.52,1,.27],[1,.27,.75,0],[.75,0,0,0]],
 N:[[0,0,0,1],[0,1,1,0],[1,0,1,1]],
 K:[[0,0,0,1],[1,1,0,.47],[.38,.66,1,0]]
};
function lettering(x,y,z,h,label,tone){
 for(let i=0;i<label.length;i++){
   const u=x+(i-label.length/2)*h*1.09;
   for(const [a,b,c,d] of glyphs[label[i]]){
     const dx=(c-a)*.78,dy=d-b,len=Math.hypot(dx,dy);
     const ox=dy*.078/len,oy=-dx*.078/len;
     const v=(s,t,side)=>[u+h*(s*.78+ox*side+.12),y+h*(t+oy*side),z];
     quad(v(a,b,1),v(c,d,1),v(c,d,-1),v(a,b,-1),tone)
   }
 }
}

function bank(x,z,s,id,hot=false){
object(id,()=>{const shadow=[[x-1.45*s,.006,z-1.1*s],[x+.99*s,.006,z-1.5*s],[x+1.56*s,.006,z+.84*s],[x-1.3*s,.006,z+1.13*s]];quad(...shadow,'#16212a');let c=hot?'#c48c7e':stone,trim=hot?'#f09a82':gold,roof=hot?'#924b4b':'#76736b';const B=(X,Y,Z,W,H,D,C)=>box(x+X*s,Y*s,z+Z*s,W*s,H*s,D*s,C),C=(X,Y,Z,R,H,col,n=12,r=R)=>cylinder(x+X*s,Y*s,z+Z*s,R*s,H*s,col,n,r*s);
B(0,.01,0,2.85,.12,2.22,'#212831');B(0,.13,0,2.76,.07,2.14,hot?red:'#a6936e');B(0,.2,0,2.59,.12,2.01,c);B(0,.32,-.11,2.37,.13,1.69,trim);B(0,.45,-.22,2.13,1.08,1.25,c);
for(let j=-1;j<=1;j++){B(j*.68,.59,.42,.43,.76,.04,'#544638');B(j*.68,.64,.448,.32,.62,.025,'#253d4a');B(j*.68,.65,.466,.025,.61,.012,trim);B(j*.68,1.02,.465,.32,.025,.01,trim)}
for(let side of [-1,1])for(let j=0;j<3;j++){let Z=-.63+j*.39;B(side*1.076,.66,Z,.026,.65,.21,'#424c4f');B(side*1.093,.74,Z,.016,.43,.13,'#b6a67e')}
for(let i=0;i<6;i++){let X=-1.015+i*.406;B(X,.45,.69,.245,.09,.245,trim);C(X,.54,.69,.126,.1,c);C(X,.64,.69,.092,.76,c,18,.077);C(X,.63,.69,.099,.038,trim,12);C(X,1.35,.69,.092,.04,trim,12);C(X,1.40,.69,.13,.085,trim);B(X,1.485,.69,.26,.08,.25,c)}
for(let i=0;i<3;i++)B(0,.04+i*.068,1.19-i*.11,1.52,.07,.24,c);
B(0,1.565,-.02,2.51,.13,1.91,trim);B(0,1.695,-.02,2.65,.06,2.00,c);
const P=(X,Y,Z)=>[x+X*s,Y*s,z+Z*s];for(let side of [-1,1]){let Z=side*.96;tri(P(-1.29,1.755,Z),P(1.29,1.755,Z),P(0,2.27,Z),trim);tri(P(-1.01,1.79,Z+side*.01),P(1.01,1.79,Z+side*.01),P(0,2.16,Z+side*.01),roof)}
for(const side of [-1,1])quad(P(0,2.28,-1.01),P(0,2.28,1.01),P(side*1.34,1.75,1.01),P(side*1.34,1.75,-1.01),roof,side===-1?1.24:.9);
B(0,2.265,0,.08,.055,2.1,trim);
B(0,1.53,1.021,1.03,.20,.048,hot?'#55212c':'#302718');
lettering(x,1.56*s,z+1.049*s,.145*s,'BANK','#fff1bd');
for(const side of [-1,1]){
 for(let i=1;i<=4;i++){
    const X=side*i*.266,Y=2.285-i*.104;
    quad(P(X-.012,Y+.005,-1),P(X+.012,Y+.005,-1),P(X+.012,Y+.005,1),P(X-.012,Y+.005,1),trim,.74)
 }
}

B(0,1.69,.98,2.59,.024,.045,hot?'#ff7664':'#ffe4ad');
B(0,.44,.90,2.61,.029,.037,hot?'#ff7664':'#ffe4ad');
for(let p=-1;p<=1;p++){
 B(p*.68,.605,.427,.37,.44,.046,hot?'#d95847':'#d7a765');
 B(p*.68,.605,.47,.018,.54,.013,trim);
}
for(let i=1;i<=5;i++){
 const yy=1.761+i*.071;
 B(0,yy,.999,2.495-i*.35,.016,.014,hot?'#f5aa81':'#dfc8a4');
}
for(let i=-5;i<=5;i++)B(i*.224,1.57,.956,.078,.075,.058,c);
if(hot){ring(x,.03,z,1.93*s,.035,red);ring(x,.035,z,2.09*s,.014,'#b75c55')}
});marker(x,2.34*s+.13,z,hot?'⚠  ACC-'+id:id==='Data Explorer'?'CENTRAL BANK':'ACC-'+id,id,hot)}
bank(0,-3.15,1.48,'Data Explorer');bank(.35,1.25,1.13,'3924',true);bank(-6.6,-1,.85,'1204');bank(-5.35,3.33,.92,'5187');bank(6.65,2.4,.96,'7712');bank(5.8,-2.2,.83,'9934');
// Glass-fronted branch offices form the second transaction network.
function branch(x,z,id,floors,hot=false){
  const trim=hot?'#ff9077':'#99d2e3';
  const glass=hot?'#65343c':'#24475b';
  const roof=.34+floors*.39;
  object(id,()=>{
    box(x,.01,z,1.82,.11,1.45,'#3c505b');
    box(x,.12,z,1.72,.045,1.34,trim);
    box(x,.17,z,1.63,.17,1.26,'#7c8890');
    for(let level=0;level<floors;level++){
      const y=.34+level*.39;
      box(x,y,z,1.45,.34,1.12,glass);
      for(let col=-2;col<=2;col++){
        const lit=(col+level+4)%3===0;
        box(x+col*.27,y+.045,z+.566,.23,.24,.015,lit?'#f7ca85':hot?'#ad5f54':'#568296');
      }
      for(const side of [-1,1]){
        for(let k=-1;k<=1;k++)box(x+side*.73,y+.045,z+k*.32,.02,.24,.27,'#45687a');
      }
      box(x,y+.34,z,1.53,.05,1.2,'#9bafb8');
    }
    box(x,roof,z,1.65,.075,1.32,trim);
    box(x,roof+.075,z,.98,.14,.82,'#485e6e');
    box(x,.185,z+.65,.49,.49,.12,'#132432');
    box(x,.675,z+.69,.74,.06,.28,trim);
    box(x,.055,z+.8,.8,.1,.23,'#aaa495');
    if(hot)ring(x,.035,z,1.14,.029,red);
  });
  marker(x,roof+.36,z,(hot?'⚠  ':'')+'ACC-'+id,id,hot);
}
branch(-3.7,-2.7,'2491',3);
branch(-3.18,.05,'6072',2);
branch(3.54,-2.65,'4316',3);
branch(3.72,.48,'8194',4,true);
branch(.1,4.04,'1068',2);
function tree(x,z,s){box(x,.005,z,.78*s,.13,.78*s,'#877763');box(x,.14,z,.66*s,.035,.66*s,'#384339');cylinder(x,.17,z,.07*s,.51*s,'#776450',7);cylinder(x,.4*s,z,.22*s,.41*s,'#506656',9,.33*s);cylinder(x,.81*s,z,.34*s,.47*s,'#64806a',9,.02*s)}
[[-8,-1.8],[-8,.4],[-7,3.2],[-3.75,3.5],[4.8,2.5],[8.3,2],[7.1,-2.6],[-2.5,-3.1],[2.6,-3.5],[-1.3,1.9],[2.05,.5]].forEach(([x,z],i)=>tree(x,z,.82+(i%3)*.13));
function atm(x,z,id){object(id,()=>{box(x,0,z,.82,.09,.82,'#76848b');box(x,.09,z,.7,1.18,.62,'#485c69');box(x,.63,z+.32,.57,.63,.055,'#172738');box(x,.82,z+.356,.43,.31,.025,'#519fcb');box(x,.85,z+.374,.32,.17,.01,'#7ed9ed');box(x,.61,z+.39,.52,.075,.20,'#a1acac');box(x,.35,z+.32,.35,.055,.035,'#16212a');box(x,1.27,z,.78,.12,.69,'#85bdd3');
box(x,1.12,z+.349,.59,.171,.045,'#084ed1');
lettering(x,1.14,z+.378,.123,'ATM','#ffffff');
for(let i=0;i<4;i++)box(x-.12+i*.08,.94,z+.382,.048,.019,.009,'#c8ebff');
for(let i=0;i<3;i++)for(let j=0;j<3;j++)box(x-.086+i*.086,.675+j*.045,z+.42,.063,.023,.024,'#b6c4ca');
box(x,.42,z+.353,.36,.014,.02,'#68efcc')})}
atm(-8.5,2,'5187');atm(3.6,4.45,'7712');atm(8.6,-.7,'9934');
function path(points,suspicious){const p=points.map(([x,z])=>[x,.042,z]);for(let i=1;i<p.length;i++){strip(p[i-1],p[i],.085,suspicious?'#a34d4a':'#305675');strip(p[i-1].map((v,k)=>v+(k===1?.008:0)),p[i].map((v,k)=>v+(k===1?.008:0)),.025,suspicious?'#ff9d8d':'#98ddff')}for(const [x,,z] of p.slice(1,-1))cylinder(x,.055,z,.082,.035,suspicious?red:blue);routes.push({p,suspicious})}
path([[-6.6,-1],[-6.6,1.8],[-5.35,2.35],[-5.35,3.33]],false);
path([[-6.6,-1],[-5.3,-1.3],[-4.9,-4.65],[2,-4.65],[5.8,-2.2]],false);
path([[-5.35,3.33],[-3.1,3.33],[-1.7,2.42],[.35,2.42],[.35,1.25]],true);
path([[.35,1.25],[2.2,1.25],[3.8,2.4],[6.65,2.4]],true);
path([[5.8,-2.2],[5.8,-.65],[3.3,-.65],[2,.5],[.35,.5]],true);
path([[-3.7,-2.7],[-3.7,-1.4],[-3.18,.05]],false);
path([[-3.7,-2.7],[-2.9,-1.4],[2.7,-1.4],[3.54,-2.65]],false);
path([[-3.18,.05],[-2.5,-.7],[2.3,-.7],[3.72,.48]],true);
path([[3.54,-2.65],[4.4,-1.5],[4.4,-.4],[3.72,.48]],true);
path([[3.72,.48],[3.72,1.6],[2.67,2.7],[2.67,4.04],[.1,4.04]],true);
// Instrument panels are framed objects with charts drawn in their local plane.
function display(x,z,y,w,h,yaw,kind,target){
object(target,()=>{const P=(u,v,d=0)=>[x+u*Math.cos(yaw)+d*Math.sin(yaw),y+v,z-u*Math.sin(yaw)+d*Math.cos(yaw)];
function rect(u,v,W,H,c,d=.035){quad(P(u,v,d),P(u+W,v,d),P(u+W,v+H,d),P(u,v+H,d),c)}
function stroke(u,v,a,b,width,col){let dx=a-u,dy=b-v,L=Math.hypot(dx,dy)||1,X=width*dy/L,Y=-width*dx/L;quad(P(u+X,v+Y,.057),P(a+X,b+Y,.057),P(a-X,b-Y,.057),P(u-X,v-Y,.057),col)}
rect(-w/2-.05,-.05,w+.1,h+.1,'#566e7a',0);rect(-w/2,0,w,h,'#10202c');for(let i=1;i<8;i++)rect(-w/2+i*w/8,0,.009,h,'#263d4c',.045);for(let i=1;i<5;i++)rect(-w/2,i*h/5,w,.008,'#263d4c',.045);rect(-w*.45,h*.88,w*.3,.04,'#87bdd6',.05);rect(-w*.45,h*.82,w*.16,.018,'#4e7990',.05);
let points=[];if(kind==='graph'){for(let j=0;j<16;j++)points.push([(random()-.5)*w*.82,(.1+random()*.62)*h]);for(let i=0;i<points.length;i++){let [a,b]=points[i];for(let j=i+1;j<points.length;j++){let [c,d]=points[j];if(Math.hypot(a-c,b-d)<w*.28)stroke(a,b,c,d,.008,'#b05a63')}rect(a-.03,b-.03,.06,.06,'#ff9387',.067)}}else{for(let i=0;i<20;i++){let u=-w*.43+i*w*.042,H=h*(.11+.22*random()+.23*i/20);rect(u,h*.11,w*.026,H,i>15?'#e17f6d':'#5798bd',.054)}}
for(const u of [-.32,.32]){let [X,,Z]=P(w*u,0);box(X,0,Z,.13,y,.16,'#455660');box(X,0,Z,.55,.085,.55,'#75818a')}
})}
display(-6.7,-4.78,.65,5.75,2.35,.13,'bar','Transaction Network');display(6.5,-4.98,.75,5.6,2.38,-.18,'graph','Candidate Graphs');
let yaw=-.17,pitch=.52,zoom=1,W=1,H=1,scale=1,base=1,dirty=true,hover='';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const gl=canvas.getContext('webgl',{powerPreference:'high-performance',alpha:true,antialias:true,premultipliedAlpha:false});
let ctx,program,mesh,pos,colour,camera,factors;
if(gl){
function shader(type,source){let s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,'attribute vec3 p,c;uniform vec4 camera;uniform vec3 factors;varying lowp vec3 tint;void main(){float x=p.x*camera.x-p.z*camera.y;float z=p.x*camera.y+p.z*camera.x;float y=p.y-1.05;float d=34.-z*camera.z-y*camera.w;gl_Position=vec4(x*factors.x,(y*camera.z-z*camera.w)*factors.y+factors.z*d,d-2.,d);tint=c;}'));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float;varying lowp vec3 tint;void main(){gl_FragColor=vec4(tint,1.);}'));gl.linkProgram(program);gl.useProgram(program);pos=gl.getAttribLocation(program,'p');colour=gl.getAttribLocation(program,'c');camera=gl.getUniformLocation(program,'camera');factors=gl.getUniformLocation(program,'factors');mesh=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mesh);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(colour);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0)
}else ctx=canvas.getContext('2d',{alpha:true});
function project(p){let [x,y,z]=p;y-=1.05;let depth=x*Math.sin(yaw)+z*Math.cos(yaw),d=34-depth*Math.cos(pitch)-y*Math.sin(pitch);return [W*.5+(x*Math.cos(yaw)-z*Math.sin(yaw))*scale/d,H*.465-(y*Math.cos(pitch)-depth*Math.sin(pitch))*scale/d,d]}
let activeChain=null;
function covered(p){
 const x=p[0],y=p[1];if(x<0||x>=W||y<0||y>=H)return true;
 if(ctx){const i=Math.floor(y*canvas.height/H)*canvas.width+Math.floor(x*canvas.width/W);return depthBuffer[i]>1/p[2]+.00016}
 return false
}
const traceLayer=$('traceLines');
const positions=new Map(markers.map(m=>[m.target,m]));
function traceChain(group){
  activeChain=group==='all'?null:chains[Number(group)];
  document.querySelectorAll('.trace-picker button').forEach(button=>{
    button.setAttribute('aria-pressed',String(button.dataset.trace===group));
  });
  $('drawer').close();
  traceLayer.replaceChildren();
  if(activeChain){
    for(const [from,to] of transferEdges){
      const link=document.createElementNS('http://www.w3.org/2000/svg','path');
      link.setAttribute('class',to===2||from===2?'flagged':'normal');
      traceLayer.append(link);
    }
    yaw=-.17;
    pitch=.55;
    zoom=Math.min(1,W/(base*18));
  }else {zoom=1;yaw=-.17;pitch=.52;}
  dirty=true;
}
window.network3D={trace(key){resize();traceChain(key);dirty=true}};
// Glow and reflected spill from physical district lamps and transfer hubs.
const effects=document.createElement('canvas');effects.className='glowFX';canvas.after(effects);
const screen=effects.getContext('2d');
function spot(center,w,h,col,opacity){
 screen.save();screen.translate(center[0],center[1]);screen.scale(w,h);
 const light=screen.createRadialGradient(0,0,0,0,0,1);light.addColorStop(0,col);light.addColorStop(1,col+'00');
 screen.globalAlpha=opacity;screen.fillStyle=light;screen.fillRect(-1,-1,2,2);screen.restore()
}
function lighting(){
 if(effects.width!==Math.round(W)||effects.height!==Math.round(H)){effects.width=Math.round(W);effects.height=Math.round(H)}
 screen.clearRect(0,0,W,H);
 const r=scale/34;
 for(const [x,y,z] of lamps){
  const p=project([x,y,z]);
  if(covered(p))continue;
  spot(p,.43*r,.43*r,'#ffbf5d',.41);
  spot(p,.12*r,.12*r,'#fff6da',.92);
  spot(project([x,.02,z]),.96*r,.22*r,'#ffaf56',.16)
 }
 for(const [x,z,s] of beacons){
  const p=project([x,s,z]);spot(p,1.96*r,1.82*r,'#ff1c16',.23);
  spot(project([x,.04,z]),2.5*r,.55*r,'#ff2121',.21)
 }
 for(const route of routes)for(const p of route.p.slice(1,-1)){
   const c=project(p);if(covered(c))continue;
   spot(c,.32*r,.26*r,route.suspicious?'#ff2619':'#139fff',.51)
 }
}
function positionLabels(){
  for(const m of markers){
    const [x,y]=project([m.x,m.y,m.z]);
    const record=activeChain?.find(row=>row[0]===m.target);
    m.el.hidden=x<12||x>W-12||y<18||y>H-10||!!(activeChain&&!record);
    if(m.el.hidden)continue;
    m.el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-100%)';
    const text=record?m.label+' · '+record[1]:m.label;
    if(m.el.textContent!==text)m.el.textContent=text;
  }
  if(!activeChain)return;
  const points=activeChain.map(([id])=>{
    const m=positions.get(id);
    return project([m.x,m.y,m.z]);
  });
  transferEdges.forEach(([from,to],i)=>{
    const [x,y]=points[from], [endX,endY]=points[to];
    const lift=Math.min(95,Math.hypot(endX-x,endY-y)*.22);
    traceLayer.children[i].setAttribute('d','M '+x+' '+y+' Q '+(x+endX)/2+' '+(Math.min(y,endY)-lift)+' '+endX+' '+endY);
  });
}
// Static indexed geometry. The GPU does not need CPU projections to draw the
// city. Keep the small set of clickable geometry available for hit-testing.
const vertexMap=new Map(),coords=[],closed=new Uint8Array(faces.length),indices=new Int32Array(faces.length*4);
function indexPoint(v){
 const key=v.join(',');
 let i=vertexMap.get(key);if(i!==undefined)return i;
 i=coords.length;coords.push(v[0],v[1],v[2]);vertexMap.set(key,i);return i
}
let vertexCount=0;
for(const obj of pickMeshes){
 const out=[];
 for(const tri of obj.tris)for(const p of tri)out.push(indexPoint(p));
 obj.ids=new Uint32Array(out);obj.unique=new Uint32Array(new Set(out));obj.tris=null;
 vertexCount=coords.length;
}
if(ctx){
 let off=0;
 for(const face of faces){
    closed[off>>2]=face.solid?1:0;indices[off++]=indexPoint(face.a);indices[off++]=indexPoint(face.b);
    indices[off++]=indexPoint(face.c);indices[off++]=face.ink
 }
 vertexCount=coords.length;
}
const xyz=new Float32Array(coords),screenXY=new Float32Array(vertexCount);
coords.length=0;faces.length=0;vertices.length=0;vertexMap.clear();
let frame,depthBuffer,ink;
function update(){
  base=Math.min(Math.max(W/21.7,H/19.5),H/13.25,W/17);
  scale=base*34*zoom;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  for(let i=0;i<vertexCount;i+=3){
    const x=xyz[i],y=xyz[i+1]-1.05,z=xyz[i+2],depth=x*sy+z*cy;
    const distance=34-depth*cp-y*sp;
    screenXY[i]=W*.5+(x*cy-z*sy)*scale/distance;
    screenXY[i+1]=H*.465-(y*cp-depth*sp)*scale/distance;
    screenXY[i+2]=1/distance
  }
  for(const obj of pickMeshes){
    let x0=W,y0=H,x1=0,y1=0;
    const ids=obj.unique;
    for(let j=0;j<ids.length;j++){
      const i=ids[j],x=screenXY[i],y=screenXY[i+1];
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
    }
    obj.left=x0;obj.right=x1;obj.top=y0;obj.bottom=y1
  }
  if(ctx)rasterize();else drawDistrict();
  lighting();positionLabels();dirty=false
}
function pick(x,y){
 let depth=0,target='';
 const ps=screenXY;
 for(const obj of pickMeshes){
  if(x<obj.left||x>obj.right||y<obj.top||y>obj.bottom)continue;
  const ids=obj.ids;
  for(let j=0;j<ids.length;j+=3){
    const a=ids[j],b=ids[j+1],c=ids[j+2],ax=ps[a],ay=ps[a+1],bx=ps[b],by=ps[b+1],cx=ps[c],cy=ps[c+1];
    const A=(x-ax)*(by-ay)-(y-ay)*(bx-ax),B=(x-bx)*(cy-by)-(y-by)*(cx-bx);
    if(A*B<0)continue;
    const C=(x-cx)*(ay-cy)-(y-cy)*(ax-cx);if(A*C<0||B*C<0)continue;
    const d=ps[a+2]+ps[b+2]+ps[c+2];if(d>depth){target=obj.target;depth=d}
  }
 }
 return target
}
// Scanline fill with planar inverse depth. The inner loop touches only pixels
// inside the triangle, avoiding per-pixel edge tests and temporary objects.
function rasterize(){
 const width=canvas.width,height=canvas.height,dx=width/W,dy=height/H;
 if(!frame||frame.width!==width||frame.height!==height){
  frame=ctx.createImageData(width,height);ink=new Uint32Array(frame.data.buffer);
  depthBuffer=new Float32Array(ink.length)
 }else{ink.fill(0);depthBuffer.fill(0)}
 const p=screenXY;
 for(let i=0;i<indices.length;i+=4){
   let a=indices[i],b=indices[i+1],c=indices[i+2],tmp;
   if(closed[i>>2]&&((p[b]-p[a])*(p[c+1]-p[a+1])-(p[c]-p[a])*(p[b+1]-p[a+1]))>=0)continue;
   if(p[a+1]>p[b+1]){tmp=a;a=b;b=tmp}if(p[b+1]>p[c+1]){tmp=b;b=c;c=tmp}if(p[a+1]>p[b+1]){tmp=a;a=b;b=tmp}
   const ay=p[a+1]*dy,cy=p[c+1]*dy,first=Math.max(0,Math.ceil(ay-.5)),end=Math.min(height,Math.ceil(cy-.5));
   if(end<=first)continue;
   const ax=p[a]*dx,bx=p[b]*dx,cx=p[c]*dx;
   if(Math.max(ax,bx,cx)<0||Math.min(ax,bx,cx)>width)continue;
   const by=p[b+1]*dy,area=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
   if(Math.abs(area)<.001)continue;
   const az=p[a+2],bz=p[b+2],cz=p[c+2];
   const sx=((bz-az)*(cy-ay)-(cz-az)*(by-ay))/area;
   const sy=((cz-az)*(bx-ax)-(bz-az)*(cx-ax))/area;
   const ac=(cx-ax)/(cy-ay),ab=by===ay?0:(bx-ax)/(by-ay),bc=cy===by?0:(cx-bx)/(cy-by),color=indices[i+3];
   for(let y=first;y<end;y++){
     const s=y+.5-ay;
     const X=ax+ac*s,Y=y+.5<by?ax+ab*s:bx+bc*(y+.5-by);
     const start=Math.max(0,Math.ceil(Math.min(X,Y)-.5)),stop=Math.min(width,Math.ceil(Math.max(X,Y)-.5));
     let z=az+sy*s+sx*(start+.5-ax);
     for(let j=y*width+start,finish=y*width+stop;j<finish;j++,z+=sx){
       if(z>depthBuffer[j]){depthBuffer[j]=z;ink[j]=color}
     }
   }
 }
 ctx.putImageData(frame,0,0)
}
function drawDistrict(){
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(camera,Math.cos(yaw),Math.sin(yaw),Math.cos(pitch),Math.sin(pitch));
  gl.uniform3f(factors,2*scale/W,2*scale/H,.07);
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh);
  gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);
  gl.vertexAttribPointer(colour,3,gl.FLOAT,false,24,12);
  gl.drawArrays(gl.TRIANGLES,0,vertices.length/6);
}

// The transfer lights move independently of the cached city.
for(const route of routes){
  for(let j=0;j<3;j++){
    const light=document.createElement('i');
    light.className='transfer-light'+(route.suspicious?' suspicious':'');
    room.append(light);
    particles.push({light,route,offset:j/3});
  }
}
function animateTransfers(time){
  for(const {light,route,offset} of particles){
    const path=route.p;
    const phase=((time*.00022+offset)%1)*(path.length-1);
    const index=Math.floor(phase),fraction=phase-index;
    const a=path[index],b=path[index+1];
    const [x,y,d]=project([a[0]+(b[0]-a[0])*fraction,.12,a[2]+(b[2]-a[2])*fraction]);
    let hidden=x<0||x>=W||y<0||y>=H;
    if(!hidden&&ctx){
      const pixel=Math.floor(y*canvas.height/H)*canvas.width+Math.floor(x*canvas.width/W);
      hidden=depthBuffer[pixel]>1/d+.00002;
    }else if(!hidden){for(const o of pickMeshes)if(x>o.left&&x<o.right&&y>o.top&&y<o.bottom){hidden=true;break}}
    light.hidden=hidden;
    if(!hidden)light.style.transform='translate3d('+x+'px,'+y+'px,0)';
  }
}
let lastMotion=-Infinity,lowResolution=false,restoreTimer;
function render(time){
  requestAnimationFrame(render);
  if(document.hidden||room.hidden||dlg.open)return;
  const changed=dirty;
  if(changed)update();
  if(!changed&&(!settings.motion||time-lastMotion<30))return;
  lastMotion=time;
  if(lowResolution&&ctx)return;
  animateTransfers(!settings.motion?0:time);
  
}

function resize(){
  if(room.hidden)return;
  W=Math.max(1,canvas.clientWidth);
  H=Math.max(1,canvas.clientHeight);
  const budget=ctx?(lowResolution?1650000:3800000):6000000;
  const ratio=Math.min(ctx&&lowResolution?1:Math.max(ctx?1.42:1.35,Math.min(2.25,devicePixelRatio||1)),Math.sqrt(budget/(W*H)));
  const width=Math.max(1,Math.round(W*ratio)),height=Math.max(1,Math.round(H*ratio));
  if(canvas.width!==width||canvas.height!==height){
    canvas.width=width;
    canvas.height=height;
  }
  dirty=true;
}
function cameraMoving(){
  if(gl)return;
  if(!lowResolution){
    lowResolution=true;
    for(const particle of particles)particle.light.hidden=true;
    resize();
  }
  clearTimeout(restoreTimer);
  restoreTimer=setTimeout(()=>{
    lowResolution=false;
    resize();
  },110);
}
new ResizeObserver(resize).observe(room);resize();
function zoomBy(f){cameraMoving();zoom=clamp(zoom*f,.35,2.6);dirty=true}
$('camIn').onclick=()=>zoomBy(1.18);$('camOut').onclick=()=>zoomBy(1/1.18);$('camReset').onclick=()=>{yaw=-.17;pitch=.52;zoom=1;dirty=true};
let drag=null;
canvas.onpointerdown=e=>{if(drag)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch,moved:false}};
canvas.onpointermove=e=>{if(!drag){hover=pick(e.offsetX,e.offsetY);canvas.style.cursor=hover?'pointer':'grab';return}if(e.pointerId!==drag.id)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>3)drag.moved=true;if(drag.moved){cameraMoving();yaw=drag.yaw-dx*.006;pitch=clamp(drag.pitch+dy*.005,.16,1.25);canvas.style.cursor='grabbing';dirty=true}};
canvas.onpointerup=e=>{if(!drag||e.pointerId!==drag.id)return;if(!drag.moved){let target=pick(e.offsetX,e.offsetY);if(target)activate(target)}drag=null;canvas.style.cursor='grab'};canvas.onpointercancel=()=>{drag=null};
canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0012))},{passive:false});
canvas.onkeydown=e=>{switch(e.key){case 'ArrowLeft':yaw-=.12;break;case 'ArrowRight':yaw+=.12;break;case 'ArrowUp':pitch=clamp(pitch+.08,.16,1.25);break;case 'ArrowDown':pitch=clamp(pitch-.08,.16,1.25);break;case '+':case '=':zoomBy(1.12);break;case '-':zoomBy(.89);break;case 'Home':$('camReset').click();break;default:return}dirty=true;e.preventDefault()};
requestAnimationFrame(render);
})();
