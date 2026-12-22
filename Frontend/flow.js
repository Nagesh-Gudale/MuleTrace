'use strict';
const all=q=>[...document.querySelectorAll(q)];
all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const homeView={lon:79,lat:21,zoom:1,flat:false},mapView={lon:0,lat:0,zoom:1,flat:true};
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let playing=!reduced;
try{playing=playing&&(JSON.parse(localStorage.getItem('amlOptions'))?.motion??true)}catch{}
let mode='all',scope=null,selectedEvent=null,hours=24,ago=0,rate=1,clock=0;
let inWindow=[],shown=[],active=[],markers=[],drawn=[],labels=[],hover=null,preview=null,auto=false,showNames=true;
let preset='home',ready=false,dirty=true,redraw=true,animateTo=null,drawOnce=true,touched=0,run=0;
const blue='#53bdff',red='#ff526d',large=()=>!matchMedia('(max-width:850px)').matches;
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
const sum=list=>list.reduce((v,e)=>v+e.value,0);
const routeName=r=>r.a.name+' → '+r.b.name;
const arrow='<svg viewBox="0 0 20 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 6h17m-5-5 5 5-5 5"/></svg>';
const currentFocus=()=>scope?.kind==='country'?scope.obj:scope?.kind==='city'?countries.get(scope.obj.country):preset==='home'?countries.get('India'):null;
function scopeTest(e){
 if(!scope)return true;
 const {a,b}=e.route,{kind,obj}=scope;
 if(kind==='country')return a.country===obj.name||b.country===obj.name;
 if(kind==='city')return a===obj||b===obj;
 if(kind==='account')return [e.from,e.to].includes(obj);
 if(kind==='chain')return e.chain===obj;
 return true
}
const scopeName=()=>!scope?'':scope.kind==='account'?'ACC-'+scope.obj:scope.kind==='chain'?'CH-'+scope.obj:scope.obj.name;
function update(resetList=true,justTime=false){
 const cutoff=hours*3600;
 ago=clamp(ago,0,hours*60);
 $('scrub').max=String(60*hours);
 if(justTime){
  $('clock').textContent=clockAt(ago*60,false);
  $('latest').disabled=ago===0&&!replaying;
  $('scrub').value=String(hours*60-ago);
  $('scrub').setAttribute('aria-valuetext',clockAt(ago*60,false)+' IST');
  $('tick').style.left=(100*(1-ago/(hours*60)))+'%';
  Array.from($('histogram').children).forEach((bar,i)=>bar.classList.toggle('future',(i+.5)/72>1-ago/60/hours));
  if(shown.length===inWindow.filter(e=>e.age>=ago*60).length)return
 }
 inWindow=transfers.filter(e=>e.age<=cutoff&&scopeTest(e)&&(mode==='all'||e.route.risk===(mode==='risk')));
 shown=inWindow.filter(e=>e.age>=ago*60);
 const groups=new Map();
 for(const e of shown){
  const r=e.route;
  if(!groups.has(r))groups.set(r,[]);
  groups.get(r).push(e);
 }
 active=[...groups].map(([r,events])=>({r,events}));
 const flags=shown.filter(e=>e.route.risk);
 $('scope').hidden=!scope;
 $('scope').innerHTML=scope?icon(scope.kind==='country'?'globe':'pin')+scopeName()+'<button id="removeScope">Clear</button>':'';
 if(scope)$('removeScope').onclick=()=>clearScope();
 $('count').textContent=shown.length;
 $('status').innerHTML='<span>'+active.length+' route'+(active.length===1?'':'s')+' · '+flags.length+' suspicious</span><strong>'+compact(sum(shown))+'</strong>';
 $('stats').innerHTML=[['tx','Transactions',shown.length,'#60b9ff','all'],['rupee','Total value',compact(sum(shown)),'#59dabe','amount'],['alert','Suspicious',flags.length,'#ff637a','risk']].map(([i,k,v,c,a])=>'<button class="stat" data-stat="'+a+'" style="--c:'+c+'" title="'+(a==='amount'?'Sort transfers by amount':a==='all'?'Show all transfers':'Show suspicious transfers')+'"><span class="glyph">'+icon(i)+'</span><span><small>'+k+'</small><strong>'+v+'</strong></span></button>').join('');
 all('[data-filter]').forEach(el=>pressed(el,el.dataset.filter===mode));
 $('stats').hidden=!!scope||!!selectedEvent;
 $('clock').textContent=clockAt(ago*60,false);
 $('latest').disabled=ago===0&&!replaying;
 $('scrub').value=String(hours*60-ago);$('scrub').setAttribute('aria-valuetext',clockAt(ago*60,false)+' IST');
 $('tick').style.left=(100*(1-ago/(hours*60)))+'%';
 $('times').innerHTML=Array.from({length:7},(_,i)=>'<span>'+clockAt(hours*3600*(1-i/6),false)+'</span>').join('');
 const bins=Array.from({length:72},()=>[0,0]);
 for(const e of inWindow)bins[clamp(71-Math.floor(e.age/cutoff*72),0,71)][+e.route.risk]++;
 const max=Math.max(1,...bins.map(v=>v[0]+v[1]));
 $('histogram').innerHTML=bins.map(([a,b],i)=>'<i class="'+((i+.5)/72>1-ago/60/hours?'future':'')+'" style="height:'+(Math.sqrt((a+b)/max)*100)+'%;--p:'+(a+b?a*100/(a+b):100)+'%;'+(a+b?'':'opacity:.18')+'"></i>').join('');
 listRows(resetList);if(selectedEvent&&!shown.includes(selectedEvent))hideDetails();
 refresh(resetList);
}
let byAmount=false;
function listRows(reset){
 const events=byAmount?[...shown].sort((a,b)=>b.value-a.value):shown;
 const dest=$('items');
 dest.innerHTML=(byAmount?'<button id="sortTime">Highest value first · Return to time order</button>':'')+events.map(e=>{
  const {a,b,risk,id}=e.route;
  return '<button class="transaction '+(risk?'risk':'')+'" data-id="'+e.id+'" data-route="'+id+'"><span>'+icon(risk?'alert':'tx')+'</span><span class="route"><span>'+a.name+arrow+b.name+'</span><small>'+e.id+' · '+clockAt(e.age,false)+'</small></span><span class="amt">'+money(e.value)+'<small>'+(risk?'Suspicious':'Normal')+'</small></span></button>';
 }).join('');
 if(!events.length)dest.innerHTML='<div class="empty"><strong>No matching transfers</strong>'+(scope?'No transfers for '+scopeName()+' match this time and risk selection.':'Change the time or risk filter to see more transfers.')+'<button class="action" id="showEverything">Show all sample transfers</button></div>';
 if(reset)dest.scrollTop=0;
 $('csv').disabled=!events.length;
}
function stopSpin(){auto=false;pressed($('spin'),false)}
function clearScope(all=false){
 scope=null;hideDetails();byAmount=false;
 if(all){hours=24;$('hours').value=24;ago=0;mode='all';replaying=false}
 update();if(all)goView('home');
}
function openList(){
 if(document.body.classList.contains('wide'))setWide(false);
 if(!large())$('activity').scrollIntoView({block:'start',behavior:reduced?'instant':'smooth'});
}
function hideDetails(){
 selectedEvent=null;$('detail').hidden=true;$('stats').hidden=!!scope;preview=null;refresh(false);
}
function only(kind,obj,show=true){
 if(!obj)return;
 if(replaying){replaying=false;setPlay(false)}
 scope={kind,obj};hideDetails();stopSpin();dismissTip();
 const origin=kind==='account'?transfers.find(e=>e.from===obj||e.to===obj):null;
 const center=origin?(origin.from===obj?origin.route.a:origin.route.b):null;
 const [lon,lat]=kind==='country'||kind==='city'?[obj.lon,obj.lat]:center?[center.lon,center.lat]:[79,21];
 let zoom=kind==='city'?3.1:kind==='country'?clamp(70/Math.max(5,obj.span),1.2,6):1.65;
 if(cam.flat)zoom=Math.min(7,zoom*1.5);
 fly({lon,lat,zoom,flat:cam.flat});
 update();if(show)openList();
}
function detail(e,move=true){
 if(!e)return;
 stopSpin();dismissTip();preview=null;
 const r=e.route,{a,b,risk}=r;
 selectedEvent=e;
 if(replaying){replaying=false;setPlay(false)}
 if(!shown.includes(e)){
  scope=null;mode='all';ago=0;hours=24;$('hours').value=24;replaying=false;update()
 }
 const fact=(k,v)=>'<div class="fact"><span>'+k+'</span><strong>'+v+'</strong></div>';
 const stop=(k,city,account)=>'<button data-city="'+city.id+'">'+icon('pin')+'<span><small>'+k+' · ACC-'+account+'</small>'+city.name+', '+city.country+'</span></button>';
 const link=id=>'<a class="action" href="index.html?account='+id+'">'+icon('account')+'Investigate ACC-'+id+'</a>';
 const group=e.chain?'<button class="action" data-chain="'+e.chain+'">'+icon('network')+'Trace CH-'+e.chain+'</button>'+link(e.to)+link(e.from):'<button class="action" data-account="'+e.from+'">All transfers for ACC-'+e.from+'</button><button class="action" data-account="'+e.to+'">All transfers for ACC-'+e.to+'</button>';
 const note=e.chain?'This transfer belongs to the flagged split-and-merge chain CH-'+e.chain+'. Select either account for its risk score and connected accounts.':risk?'This sample route is flagged for repeated transfers between the same two accounts.':'No alert is attached to this simulated transfer.';
 const body=$('detail');
 body.innerHTML='<div class="detailsTop"><button id="return">'+icon('back')+'Transfer activity</button><button id="dismiss" aria-label="Close transfer">'+icon('close')+'</button></div><span class="flag '+(risk?'risk':'')+'">'+(risk?'Suspicious':'Normal')+' transfer</span><h2>'+money(e.value)+'</h2><div class="fine">'+e.id+' &nbsp; · &nbsp; '+clockAt(e.age)+' IST</div><div class="stops">'+stop('From',a,e.from)+stop('To',b,e.to)+'</div>'+fact('Route',a.country===b.country?'Domestic':'Cross-border')+fact('Transfers on route',shown.filter(v=>v.route===r).length)+fact('Route value',money(sum(shown.filter(v=>v.route===r))))+'<p>'+note+'</p><button class="action" id="focusRoute">'+icon('cross')+'Focus route</button>'+group;
 body.hidden=false;body.scrollTop=0;$('stats').hidden=true;
 if(move)focusRoute(r);
 openList();refresh(false);
}
function focusRoute(r){
 const {mid,distance,a,b}=r;
 if(cam.flat){
  const dx=Math.abs(a.lon-b.lon),dy=Math.abs(a.lat-b.lat);
  const z=clamp(220/Math.max(dx,dy*2),1,6);
  fly({flat:true,lon:(a.lon+b.lon)/2,lat:(a.lat+b.lat)/2,zoom:z})
 }else fly({lon:mid[0],lat:mid[1],zoom:clamp(.72/Math.max(.05,sin(distance/2)),1,7),flat:false});
}
function goView(id){
 if(id==='home')scope=null;hideDetails();dismissTip();stopSpin();
 fly(id==='flat'?mapView:id==='home'?homeView:{lon:cam.lon,lat:cam.lat,zoom:.81,flat:false},id);
 update()
}
$('activity').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if(d.id)detail(shown.find(v=>v.id===d.id));
 if(d.city!==undefined)only('city',cities[d.city]);
 if(d.chain)only('chain',d.chain);
 if(d.account)only('account',d.account);
 if(['return','dismiss'].includes(b.id))hideDetails();
 if(b.id==='showEverything')clearScope(true);
 if(b.id==='sortTime'){byAmount=false;listRows(true)}
 if(b.id==='focusRoute'){focusRoute(selectedEvent.route);if(!large())$('stage').scrollIntoView({block:'start'})}
};
$('items').onpointerover=e=>{
 const el=e.target.closest('[data-route]');const r=el?batches[el.dataset.route]:null;
 if(preview!==r){preview=r;refresh(false)}
};
$('items').onpointerleave=()=>{preview=null;refresh(false)};
all('[data-filter]').forEach(b=>b.onclick=()=>{
 hideDetails();mode=mode===b.dataset.filter?'all':b.dataset.filter;byAmount=false;preview=null;update()
});
$('stats').onclick=e=>{
 const action=e.target.closest('[data-stat]')?.dataset.stat;
 if(!action)return;
 byAmount=action==='amount'&&!byAmount;
 if(action!=='amount')mode=action;
 update();openList()
};
$('csv').onclick=()=>{
 const data=[['Simulated transaction','Time IST','Age seconds','Source account','Destination account','Source city','Source country','Destination city','Destination country','Amount INR','Flag','Chain'],...shown.map(e=>[e.id,clockAt(e.age),e.age,e.from,e.to,e.route.a.name,e.route.a.country,e.route.b.name,e.route.b.country,e.value,e.route.risk?'Suspicious':'Normal',e.chain||''])];
 const csv=data.map(row=>row.map(cell=>'"'+String(cell).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const href=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.href=href;link.download='ChainRank-simulated-transfers.csv';link.click();setTimeout(()=>URL.revokeObjectURL(href),2000)
};
let replaying=false;
function setPlay(on){
 playing=on;
 const message=on?'Pause transaction animation':ago?'Play timeline':'Play transaction animation';
 $('play').title=message;$('play').setAttribute('aria-label',message);$('play').innerHTML=icon(on?'pause':'play');
 refresh(false)
}
$('play').onclick=()=>{if(!playing&&ago)replaying=true;setPlay(!playing)};
$('latest').onclick=()=>{ago=0;replaying=false;update();setPlay(true)};
$('hours').onchange=()=>{hours=+$('hours').value;ago=0;replaying=false;update();setPlay(playing)};
$('speed').onclick=()=>{rate=rate===4?.5:rate*2;$('speed').textContent=rate+'×'};
$('scrub').oninput=()=>{ago=hours*60-Number($('scrub').value);replaying=false;setPlay(false);update(false,true)};
$('scrub').onpointermove=e=>{
 const box=$('scrub').getBoundingClientRect(),frac=clamp((e.clientX-box.left)/box.width,0,1),idx=clamp(Math.floor(frac*72),0,71);
 const t=hours*3600,items=inWindow.filter(e=>clamp(71-Math.floor(e.age/t*72),0,71)===idx);
 $('timeTip').style.left=clamp(frac*100,15,85)+'%';
 $('timeTip').textContent=clockAt((1-frac)*t,false)+' IST · '+items.length+' transfers';$('timeTip').hidden=false;
};
$('scrub').onpointerleave=$('scrub').onpointerup=()=>$('timeTip').hidden=true;
$('toFeed').onclick=openList;
$('help').onclick=()=>$('guide').showModal();
$('closeGuide').onclick=()=>$('guide').close();
const normalized=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases={'United States of America':'usa us america','United Kingdom':'uk britain','United Arab Emirates':'uae','Turkey':'turkiye','South Korea':'korea','Macedonia':'north macedonia',Bengaluru:'bangalore',Mumbai:'bombay',Kolkata:'calcutta',Delhi:'new delhi',Chennai:'madras'};
let results=[];
function search(){
 const key=normalized($('query').value);
 const match=o=>normalized(o.name).includes(key)||(aliases[o.name]||'').split(' ').includes(key);
 const entry=(name,label,symbol,take)=>({name,label,symbol,take});
 const named=(list,kind,symbol)=>list.filter(match).map(o=>entry(o.name,kind==='city'?o.country:'Country',symbol,()=>only(kind,o,false)));
 const ids=[...new Set(transfers.flatMap(e=>[e.from,e.to]))];
 const accounts=ids.filter(a=>('acc'+a).includes(key)).map(id=>entry('ACC-'+id,'Account','account',()=>only('account',id,false)));
 const cases=chainCodes.filter(a=>('ch'+a).includes(key)).map(id=>entry('CH-'+id,'Chain','network',()=>only('chain',id,false)));
 const tx=transfers.filter(e=>normalized(e.id).includes(key)).map(e=>entry(e.id,routeName(e.route),'tx',()=>detail(e)));
 results=key?[...named(cities,'city','pin'),...named(nations,'country','globe'),...accounts,...cases,...tx].sort((a,b)=>Number(normalized(b.name).startsWith(key))-Number(normalized(a.name).startsWith(key))):[];
 $('hits').innerHTML=results.map((o,i)=>'<button data-hit="'+i+'">'+icon(o.symbol)+o.name+'<small>'+o.label+'</small></button>').join('')||'<div class="empty">No matching location, account or transaction.</div>';
 $('hits').hidden=!key;$('clear').hidden=false;
}
function closeSearch(){
 if(!$('searchBox').classList.contains('open')&&$('hits').hidden)return;
 $('hits').hidden=true;$('searchBox').classList.remove('open');$('query').value='';$('query').blur();$('clear').hidden=true
}
function choose(i){const result=results[i];if(!result)return;closeSearch();result.take()}
$('query').oninput=search;
$('query').onfocus=()=>{$('searchBox').classList.add('open');search()};
$('find').onclick=()=>{$('searchBox').classList.add('open');$('query').focus()};
$('clear').onclick=closeSearch;
$('hits').onclick=e=>choose(e.target.closest('[data-hit]')?.dataset.hit);
$('searchBox').onkeydown=e=>{
 if(e.key==='Enter'&&e.target===$('query')){e.preventDefault();choose(0)}
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const i=e.target===$('query')?-1:+e.target.dataset.hit;
 if(e.key==='ArrowUp'&&i<=0)$('query').focus();else $('hits').children[i+(e.key==='ArrowDown'?1:-1)]?.focus()}
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#searchBox'))closeSearch()});
document.addEventListener('keydown',e=>{
 if($('guide').open)return;
 if(e.key==='Escape'){
  if($('searchBox').classList.contains('open'))closeSearch();
  else if(document.body.classList.contains('wide'))setWide(false);
  else if(selectedEvent)hideDetails();else if(scope)clearScope();else goView('home')
 }
 if(e.key==='/'&&e.target!==$('query')){e.preventDefault();$('find').click()}
});

// Geographic arcs are lifted along the local surface normal. The far side is occulted by Earth.
for(const city of cities)city.p=xyz(city.lon,city.lat);
for(const r of batches){
 const {a,b}=r,p=a.p,q=b.p;
 const d=Math.acos(clamp(p[0]*q[0]+p[1]*q[1]+p[2]*q[2],-1,1));
 r.distance=d;r.color=r.risk?red:blue;
 const norm=sin(d),lift=Math.min(.208,d*.225),bend=Math.min(.072,d*.125);
 const side=[(p[1]*q[2]-p[2]*q[1])/norm,(p[2]*q[0]-p[0]*q[2])/norm,(p[0]*q[1]-p[1]*q[0])/norm];
 r.arc=Array.from({length:81},(_,idx)=>{
  const t=idx/80,f=sin((1-t)*d)/norm,g=sin(t*d)/norm,k=sin(PI*t);
  const base=p.map((x,i)=>x*f+q[i]*g);
  if(idx===40)r.mid=geographic(...base);
  const v=base.map((x,i)=>x*(1+lift*k)+side[i]*k*bend);
  return {v,ll:geographic(...base),k};
 });
}
function projectRoute(r){
 if(!cam.flat&&project(r.a.p)[2]<0&&project(r.b.p)[2]<0)return;
 const {flat,r:R,cx,cy}=cam;
 const pts=[],path=new Path2D();let prev=null,visible=false;
 for(const {v,ll,k} of r.arc){
  const p=project(v,ll);
  if(flat)p[1]-=k*Math.min(50,R*r.distance*.2);
  if(!flat&&p[2]<0&&(p[0]-cx)**2+(p[1]-cy)**2<R*R){pts.push(null);prev=null;continue}
  if(prev&&(!flat||Math.abs(p[0]-prev[0])<R*PI)){
   path.lineTo(p[0],p[1]);visible=true
  }else path.moveTo(p[0],p[1]);
  pts.push(p);prev=p;
 }
 if(!visible)return;
 return {r,pts,path}
}
function stroke(ctx,path,col,width,alpha=1){
 ctx.globalAlpha=alpha;ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(path);ctx.globalAlpha=1
}
function dot(ctx,x,y,r,color){
 ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fillStyle=color;ctx.fill();
}
function labelAt(ctx,text,x,y,dim=false){
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=3.2;
 ctx.strokeStyle='#04101fea';ctx.strokeText(text,x,y);ctx.fillStyle=dim?'#b1c3dc':'#f6fbff';ctx.fillText(text,x,y);
}
const sprite=new Map();
function glow(ctx,x,y,r,c){
 if(!sprite.has(c)){
  const el=canvas(80,80),g=el.getContext('2d'),grad=g.createRadialGradient(40,40,0,40,40,40);
  grad.addColorStop(0,c+'f0');grad.addColorStop(.19,c+'92');grad.addColorStop(.5,c+'35');grad.addColorStop(1,c+'00');
  g.fillStyle=grad;g.fillRect(0,0,80,80);sprite.set(c,el)
 }
 ctx.drawImage(sprite.get(c),x-r,y-r,2*r,2*r)
}
function paintRoutes(){
 const focus=selectedEvent?.route||preview||hover?.r,city=hover?.city;
 const {r:R,w,h,flat}=cam;
 labels=[];markers=[];drawn=[];
 const selectedCities=new Map();
 for(const {r} of active){
  const hot=focus===r||city===r.a||city===r.b;
  const dim=(focus||city)&&!hot;
  for(const o of [r.a,r.b]){
   const m=selectedCities.get(o)||{o,hot:false,risk:false,n:0,bright:false};
   m.hot||=hot;m.bright||=!dim;m.risk||=r.risk&&(hot||!focus);m.n++;selectedCities.set(o,m);
  }
  const item=projectRoute(r);
  if(item)drawn.push({...item,hot,dim});
 }
 if(scope?.kind==='city'&&!selectedCities.has(scope.obj))selectedCities.set(scope.obj,{o:scope.obj,hot:true,bright:true,n:0});
 if(hover?.nation)highlight(ink,hover.nation,'#d1f6ff',1.55);
 drawn.sort((a,b)=>Number(a.hot)-Number(b.hot)||Number(a.r.risk)-Number(b.r.risk));
 ink.lineCap='round';ink.lineJoin='round';
 for(const {r,path,hot,dim} of drawn){
  const c=r.color,k=hot?1.7:flat?.86:1,a=dim?.16:hot?1:r.risk?.94:.81;
  stroke(ink,path,c,8*k,a*.094);stroke(ink,path,c,3.7*k,a*.3);
  stroke(ink,path,hot?'#ffffff':r.risk?'#ff6579':'#66caff',k*(r.risk?1.75:1.27),a);
 }
 const priority=['Mumbai','Delhi','Dubai','Singapore','London','Tokyo','Nairobi','Sydney','New York','São Paulo','Bengaluru','Cape Town','Moscow','Perth','Jakarta','Shanghai','Kolkata','Hong Kong','Frankfurt','Bangkok','Toronto','Riyadh','Cairo','Lagos','San Francisco'];
 const rank=m=>m.hot?200:m.o===scope?.obj?150:priority.includes(m.o.name)?100-priority.indexOf(m.o.name):m.n;
 for(const m of selectedCities.values()){
  const {o,bright,hot,risk}=m,[x,y,z]=project(o.p,[o.lon,o.lat]);
  if(z<0||x<0||x>w||y<0||y>h)continue;
  const c=risk?red:blue,size=hot?5:flat&&cam.zoom<1.2?2.6:o.name==='Mumbai'?5:3.5;
  m.x=x;m.y=y;m.color=c;m.size=size;m.z=z;markers.push(m);
 }
 markers.sort((a,b)=>rank(a)-rank(b));
 for(const {x,y,size:s,color:c,bright,hot,n,o} of markers){
  ink.globalAlpha=bright?1:.29;
  glow(ink,x,y,s*4.8,c);dot(ink,x,y,s+1,'#e8f8ff');dot(ink,x,y,s,c);dot(ink,x,y,s*.45,'#fff');
  if(hot||n>=4||o.name==='Mumbai'||(o.country==='India'&&R>600)){
   ink.beginPath();ink.arc(x,y,s+3.4,0,2*PI);ink.strokeStyle=c;ink.lineWidth=1.3;ink.stroke()
  }
  ink.globalAlpha=1;
 }
 const size=w<530?12:w<910?13:14;
 ink.font='500 '+size+'px Room, sans-serif';
 const occupied=markers.map(m=>[m.x-7,m.y-7,m.x+7,m.y+7]);
 const mobile=!large();
 occupied.push([0,0,Math.min(340,w),mobile?151:125],[w-65,h-300,w,h],[0,h-50,255,h]);
 if(!flat&&!mobile&&!scope&&!selectedEvent)occupied.push([0,132,w>790?172:118,370]);
 for(const m of markers.slice().reverse()){
  const {x,y,o,z,hot,bright}=m;
  if(!bright||(!hot&&(!showNames||z<.16)))continue;
  if(!hot&&rank(m)<10&&R<490)continue;
  const sizeX=Math.ceil(ink.measureText(o.name).width/2)+3;
  const sides=[[0,-18],[0,18],[sizeX+10,1],[-sizeX-10,1],[sizeX+5,-14],[-sizeX-5,15]];
  if(o.name==='Mumbai'||o.name==='Dubai')sides.unshift([-sizeX-12,1]);
  if(o.name==='Singapore'||o.name==='Bengaluru')sides.unshift([sizeX+10,5]);
  for(const [dx,dy] of sides){
   const X=Math.round(x+dx),Y=Math.round(y+dy),l=X-sizeX,t=Y-9,r=X+sizeX,b=Y+9;
   if(l<5||r>w-5||t<4||b>h-5)continue;
   if(occupied.some(box=>l<box[2]&&r>box[0]&&t<box[3]&&b>box[1]))continue;
   occupied.push([l,t,r,b]);labels.push({city:o,l,t,r,b});
   labelAt(ink,o.name,X,Y);break
  }
 }
}
function packets(){
 const {w,h}=cam;fx.clearRect(0,0,w,h);
 fx.lineCap='round';
 for(const {r,pts,hot,dim} of drawn){
  if(dim)continue;
  const f=((clock/(2450+Math.min(5100,r.distance*4200))+.618*r.id)%1)*80;
  const k=Math.floor(f),p=pts[k],q=pts[k+1];
  if(!p||!q||Math.abs(p[0]-q[0])>cam.r*PI)continue;
  const x=p[0]+(q[0]-p[0])*(f-k),y=p[1]+(q[1]-p[1])*(f-k);
  if(x< -10||x>w+10||y< -10||y>h+10)continue;
  let u=x,v=y;
  for(let j=k;j>=Math.max(k-6,0);j--){
   const s=pts[j];if(!s||Math.abs(u-s[0])>cam.r*PI)break;
   fx.beginPath();fx.moveTo(u,v);fx.lineTo(s[0],s[1]);fx.lineWidth=hot?3:1.75;
   fx.strokeStyle='rgba(235,251,255,'+(.96-(k-j)*.14)+')';fx.stroke();u=s[0];v=s[1]
  }
  glow(fx,x,y,hot?16:10,r.color);dot(fx,x,y,hot?2.6:1.65,'#f5fcff')
 }
}
function hit(x,y){
 const threshold=large()?9:12;
 let best=threshold,node;
 for(const m of markers){
  const dist=Math.hypot(x-m.x,y-m.y);
  if(dist<best){best=dist;node=m.o}
 }
 if(node)return {city:node};
 const label=labels.find(l=>x>=l.l&&x<=l.r&&y>=l.t&&y<=l.b);
 if(label)return {city:label.city};
 best=large()?5.5:8;let match;
 for(const {r,pts} of drawn){
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i];if(!a||!b)continue;
   const dx=b[0]-a[0],dy=b[1]-a[1];if(Math.abs(dx)>cam.r*PI)continue;
   const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
   const dist=Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
   if(dist<best){best=dist;match=r}
  }
 }
 if(match)return {r:match};
 const ll=unproject(x,y),n=ll&&countryAt(...ll);
 if(n)return {nation:n};
}
function dismissTip(){
 $('hint').hidden=true;$('traffic').style.cursor='';
 if(hover){hover=null;refresh(false)}
}
function tooltip(x,y){
 const found=hit(x,y);
 if(!found){dismissTip();return}
 const {r,city,nation}=found;
 const text=r?routeName(r):city?city.name+', '+city.country:nation.name;
 const hint=$('hint');
 if(hover?.r!==r||hover?.city!==city||hover?.nation!==nation||hint.hidden){
  hover=found;refresh(false);
  const group=shown.filter(v=>r?v.route===r:city?v.route.a===city||v.route.b===city:v.route.a.country===nation.name||v.route.b.country===nation.name);
  hint.innerHTML=text+'<small>'+(group.length?group.length+' transfer'+(group.length===1?'':'s')+' · '+compact(sum(group)):'No matching transfers')+'</small>';
  hint.hidden=false;$('traffic').style.cursor='pointer';
 }
 hint.style.transform='translate('+Math.round(clamp(x+15,6,cam.w-hint.offsetWidth-6))+'px,'+Math.round(y>hint.offsetHeight+19?y-hint.offsetHeight-13:y+17)+'px)';
}
function pick(x,y){
 const found=hit(x,y);dismissTip();
 if(!found){if(selectedEvent)hideDetails();else if(scope)clearScope();return}
 const {r,city,nation}=found;
 if(r)detail(shown.find(e=>e.route===r));
 else if(city)only('city',city);
 else only('country',nation);
}

function selectPreset(id){
 preset=id;for(const key of ['home','globe','flat'])pressed($(key),key===id);
 document.body.classList.toggle('flat',cam.flat);
 $('spin').disabled=cam.flat;
 $('tutorial').innerHTML=cam.flat?'Select a country <span>·</span> Scroll to zoom':'Drag to rotate <span>·</span> Scroll to zoom';
}
function fly(target,id=target.flat?'flat':'globe'){
 stopSpin();dismissTip();
 if(cam.flat!==target.flat||reduced){Object.assign(cam,target);animateTo=null}
 else animateTo={start:performance.now(),time:650,lon:cam.lon,lat:cam.lat,zoom:cam.zoom,dl:target.flat?target.lon-cam.lon:wrap(target.lon-cam.lon),target};
 selectPreset(id);refresh(true)
}
function setWide(enable){
 document.body.classList.toggle('wide',enable);
 const label=enable?'Restore dashboard':'Expand map';$('expand').title=label;$('expand').setAttribute('aria-label',label);
 if(enable)window.scrollTo(0,0);
 resizeWorld();refresh(true)
}
function manual(){
 animateTo=null;stopSpin();dismissTip();selectPreset(cam.flat?'flat':'globe')
}
function zoom(factor,x=cam.cx,y=cam.cy){
 const before=unproject(x,y);manual();
 cam.zoom=clamp(cam.zoom*factor,cam.flat?1:.5,cam.flat?10:8);setCamera();
 const after=unproject(x,y);
 if(before&&after){
  cam.lon+=wrap(before[0]-after[0]);cam.lat=clamp(cam.lat+before[1]-after[1],-89,89);
  if(!cam.flat)cam.lon=wrap(cam.lon)
 }
 touched=performance.now()+110;refresh(true);
}
for(const id of ['home','globe','flat'])$(id).onclick=()=>goView(id);
$('reset').onclick=()=>fly(cam.flat?mapView:homeView,cam.flat?'flat':'home');
$('zoomIn').onclick=()=>zoom(1.32);$('zoomOut').onclick=()=>zoom(1/1.32);
$('expand').onclick=()=>setWide(!document.body.classList.contains('wide'));
$('tags').onclick=()=>{showNames=!showNames;pressed($('tags'),showNames);refresh(false)};
$('spin').onclick=()=>{
 auto=!auto;animateTo=null;pressed($('spin'),auto);
 if(auto){selectPreset('globe');dismissTip()}
 refresh(true)
};
const target=$('traffic'),touches=new Map();
let start,dragging=false;
function relative(e){const box=target.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]}
function pair(){
 const [a,b]=touches.values();return [Math.hypot(a[0]-b[0],a[1]-b[1]),(a[0]+b[0])/2,(a[1]+b[1])/2]
}
target.onwheel=e=>{
 e.preventDefault();
 zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?16:1),-160,160)*.0019),...relative(e));
};
target.onpointerdown=e=>{
 if(e.button!==0||!ready)return;
 stopSpin();animateTo=null;dismissTip();target.setPointerCapture(e.pointerId);
 start=relative(e);touches.set(e.pointerId,start);
 dragging=touches.size>1;
};
target.onpointermove=e=>{
 if(!ready)return;
 const xy=relative(e),last=touches.get(e.pointerId);
 if(!last){if(!auto&&!animateTo&&e.pointerType!=='touch')tooltip(...xy);return}
 if(touches.size>1){
  const [before]=pair();touches.set(e.pointerId,xy);const [after,x,y]=pair();
  if(before&&after)zoom(after/before,x,y);return;
 }
 if(!dragging&&Math.hypot(xy[0]-start[0],xy[1]-start[1])<3)return;
 if(!dragging){manual();dragging=true}
 touches.set(e.pointerId,xy);
 const dx=(xy[0]-last[0])/cam.r/rad,dy=(xy[1]-last[1])/cam.r/rad;
 cam.lon=cam.flat?cam.lon-dx:wrap(cam.lon-dx*1.16);cam.lat=clamp(cam.lat+dy,-89.98,89.98);
 touched=performance.now()+100;refresh(true)
};
target.onpointerup=e=>{
 if(!touches.has(e.pointerId))return;
 touches.delete(e.pointerId);
 if(!dragging)pick(...relative(e));
 if(!touches.size){dragging=false;refresh(true)}
};
target.onlostpointercapture=target.onpointercancel=e=>{touches.delete(e.pointerId);if(!touches.size)dragging=false};
target.onpointerleave=dismissTip;
target.onkeydown=e=>{
 if(e.key==='Home'){e.preventDefault();goView('home');return}
 if(['=','+','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?.82:1.22);return}
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(!d)return;
 e.preventDefault();manual();cam.lon+=d[0]*12/cam.zoom;cam.lat=clamp(cam.lat+d[1]*10/cam.zoom,-89.98,89.98);
 if(!cam.flat)cam.lon=wrap(cam.lon);
 refresh(true)
};
function refresh(geometry){
 dirty||=geometry;redraw=true;drawOnce=true;
 if(!run&&ready&&!document.hidden)run=requestAnimationFrame(frame)
}
let previous=0,lastPaint=0,replayDelta=0,wasMoving=false;
function frame(now){
 run=0;if(document.hidden)return;
 const dt=Math.min(90,now-(previous||now));previous=now;
 if(playing)clock+=dt*rate;
 if(replaying&&playing){
  replayDelta+=dt*rate;
  if(replayDelta>=270){
   ago=Math.max(0,ago-Math.max(1,Math.round(replayDelta*hours*60/35000)));replayDelta=0;
   if(!ago)replaying=false;
   update(false,true)
  }
 }
 if(animateTo){
  const a=animateTo,t=clamp((now-a.start)/a.time,0,1),f=t*t*(3-2*t);
  cam.lon=a.lon+a.dl*f;cam.lat=a.lat+(a.target.lat-a.lat)*f;cam.zoom=a.zoom+(a.target.zoom-a.zoom)*f;
  if(t===1){Object.assign(cam,a.target);animateTo=null}
  dirty=true
 }
 if(auto){cam.lon=wrap(cam.lon+dt*.006);dirty=true}
 const moving=Boolean(animateTo||auto||touched>now);
 if(wasMoving&&!moving)dirty=true;wasMoving=moving;
 if(dirty){setCamera();renderSurface(moving,currentFocus());redraw=true;dirty=false}
 if(redraw){
  ink.clearRect(0,0,cam.w,cam.h);paintRoutes();redraw=false;drawOnce=true;
  $('zoomIn').disabled=cam.zoom>=(cam.flat?10:8);
  $('zoomOut').disabled=cam.zoom<=(cam.flat?1:.5);
 }
 if(drawOnce||(playing&&now-lastPaint>24)){packets();lastPaint=now;drawOnce=false}
 if(!run&&(moving||playing))run=requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(run);run=0}else {previous=0;refresh(true)}});
new ResizeObserver(()=>{resizeWorld();refresh(true)}).observe(view);
resizeWorld();update();setPlay(playing);
prepareEarth().then(()=>{
 ready=true;$('loading').hidden=true;resizeWorld();
 const id=new URLSearchParams(location.search).get('account');
 if(id&&chains.flat().some(r=>r[0]===id))only('account',id,false);
 refresh(true);
}).catch(err=>{
 $('loading').innerHTML='Map unavailable. <button id="retry">Retry</button>';
 $('retry').onclick=()=>location.reload();console.error(err)
});
