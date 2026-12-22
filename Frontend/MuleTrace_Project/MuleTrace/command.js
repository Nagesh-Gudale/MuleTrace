const menu=['Command Center','Transaction Network','Account Investigation','Mule Trace','Candidate Graphs','Model Intelligence','Risk Reports','Data Explorer','Settings'],mi=['bank','network','account','node','cube','pie','file','search','settings'];
function nav(label,target,img,i){return '<button class="'+(i===0?'active':'')+'" data-go="'+target+'" aria-label="'+label+'">'+icon(img)+'<span>'+label+'</span></button>'}
$('menu').innerHTML=menu.map((m,i)=>nav(m,m,mi[i],i)+(i===1?nav('Transaction Flow','Transaction Flow','globe',2):'')).join('');
$('top').innerHTML=['Overview','Network','Investigate','Pipeline','Model','Reports'].map((m,i)=>nav(m,[menu[0],menu[1],menu[2],'Pipeline',menu[5],menu[6]][i],['node','network','account','node','cube','file'][i],i)).join('');
$('services').innerHTML=['Graph Engine','ML Service','Data Pipeline','Real-time Feed'].map(s=>'<div class="service">'+s+'<span>Online</span></div>').join('');
const metrics=[['150,234','Total Accounts','bank','#6ed3b8','Data Explorer'],['2,48,921','Total Transactions','tx','#a0c9ee','Transaction Network'],['22,374','Candidate Graphs','node','#a3ccf1','Candidate Graphs'],['1,842','Suspicious Accounts','alert','#ff626f','Account Investigation'],['87.4%','Model Accuracy','bars','#64c8b5','Model Intelligence']];
$('metrics').innerHTML=metrics.map(([v,k,img,c,g])=>'<button class="metric" data-go="'+g+'" style="--tone:'+c+'">'+icon(img)+'<span><strong>'+v+'</strong><small>'+k+'</small></span></button>').join('')+'<button class="metric live" data-go="Pipeline"><span>LIVE<small>Real-time Analysis</small></span><svg viewBox="0 0 90 30"><path d="m1 21 6 1 4-5 5 5 5-13 5 10 5 4 5-6 4 2 5-8 7 13 6-21 6 14 5 4 6-12 6 7 5-1" fill="none" stroke="#68bca1"/></svg></button>';
const records=[['14:32:08','3924','Mule Account',87.4,'Received funds from multiple feeders and forwarded them to a shared exit account.'],['14:30:15','5187','Rapid Movement',76.1,'Forwarded incoming funds soon after receipt.'],['14:28:44','7712','High Connectivity',72.3,'Connected to several accounts within the same transfer cluster.'],['14:25:31','9934','Circular Transfer',69.8,'Participated in a transfer path that returned funds to its origin.'],['14:22:17','1204','Structuring Behavior',66.5,'Split outgoing transfers across several destinations.']];
records.push(
  ['14:19:44','8194','Mule Account',93,'Combined transfers from accounts 6072 and 4316 before forwarding funds to 1068.'],
  ['14:19:50','1068','Exit Account',85,'Received the final outward transfer from account 8194.'],
  ['14:18:16','6072','Rapid Movement',67,'Forwarded funds from 2491 to 8194 within the same transfer sequence.'],
  ['14:17:29','4316','Shared Destination',64,'Routed funds to the same recipient as 6072.'],
  ['14:15:06','2491','Source Account',29,'Originated transfers to 6072 and 4316.']
);
const ranked = [...records].sort((a,b)=>b[3]-a[3]);
records.sort((a,b)=>b[0].localeCompare(a[0]));
$('alerts').innerHTML=records.slice(0,5).map(([t,id,k,s])=>'<tr data-account="'+id+'"><td>'+t+'</td><td><button data-account="'+id+'">'+id+'</button></td><td>'+k+'</td><td>'+s+'</td></tr>').join('');

const qa=(q,el=document)=>[...el.querySelectorAll(q)],q=s=>document.querySelector(s);
const prefs={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},
set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const watch=new Set(prefs.get('muleWatch',[])),settings=prefs.get('amlOptions',{motion:!matchMedia('(prefers-reduced-motion:reduce)').matches,labels:false,depth:true});
const room=q('.room'),dlg=$('drawer');
let traceGroup='all',layer='',historyStack=[],activePage,selected='3924';
const acct=id=>chains.flat().find(a=>a[0]===id);
function chainFor(id){return chains.findIndex(c=>c.some(a=>a[0]===id))}
const types=[['Normal',72.1,'#508fe7',['2491']],['Business',14.3,'#839cb9',['4316','1204']],['High Activity',8.2,'#e88654',['5187','6072','7712']],['Suspicious',5.4,'#ed4257',['3924','8194','1068','9934']]];
const ranges=['0–20','20–40','40–60','60–80','80–100'],levels=['#63b4f1','#78c5ff','#ffcb6b','#fb7349','#f94254'];
function makeCharts(){
 let start=-Math.PI/2;
 const point=(r,t)=>[60+r*Math.cos(t),60+r*Math.sin(t)].join(',');
 $('wheel').innerHTML=types.map(([k,v,c],i)=>{
   const end=start+v*Math.PI/50,big=+(v>50);
   const path=`M${point(58,start)} A58 58 0 ${big} 1 ${point(58,end)} L${point(37,end)} A37 37 0 ${big} 0 ${point(37,start)}Z`;
   start=end;
   return `<path d="${path}" data-cat="${i}" fill="${c}"><title>${k} • ${v}%</title></path>`
 }).join('');
 $('keys').innerHTML=types.map(([k,v,c],i)=>`<button data-cat="${i}"><i style="--c:${c}"></i>${k}<em>${v}%</em></button>`).join('');
 qa('[data-cat]').forEach(el=>{
   const i=el.dataset.cat;
   el.onmouseenter=()=>{ $('wheel').children[i].classList.add('on');$('ringLabel').innerHTML=types[i][1]+'%<small>'+types[i][0]+'</small>'};
   el.onmouseleave=()=>{ $('wheel').children[i].classList.remove('on');$('ringLabel').innerHTML='150,234<small>Accounts</small>' };
 });
 $('bars').innerHTML=ranges.map((r,i)=>`<button class="bar" style="--h:${[65,88,53,26,16][i]}%;--c:${levels[i]}" data-range="${i}" aria-label="Inspect risk scores ${r}" title="View scores ${r}"><span>${r}</span></button>`).join('');
}
makeCharts();
qa('i[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
$('services').innerHTML=['Graph Engine','ML Service','Data Pipeline','Real-time Feed'].map((s,i)=>`<button data-go="${['Transaction Network','Model Intelligence','Pipeline','Pipeline'][i]}" class="service">${s}<span>Online</span></button>`).join('');
const tint=v=>v>=80?'#ff6573':v>=60?'#ffc076':'#73d5be';
const line=(k,v)=>`<div class="line"><span>${k}</span><strong>${v}</strong></div>`;
const btn=(title,key,val='',cls='')=>`<button class="primary ${cls}" data-${key}="${val}">${title}</button>`;
const goBtn=(title,target)=>btn(title,'go',target,'secondary');
function list(items){return items.map(([t,id,k,s])=>`<button class="record" data-account="${id}"><div>ACC-${id} · ${k}<small>CH-${chainCodes[chainFor(id)]} &nbsp; / &nbsp; ${t}</small></div><b style="--tone:${tint(s)}">${s}</b></button>`).join('')||'<p>No matching accounts in this sample.</p>'}
const showRecords=indices=>list(ranked.filter(r=>indices.includes(r[1])));
function setActive(dest){qa('nav button,#menu button').forEach(x=>x.classList.toggle('active',x.dataset.go===dest))}
function panel(title,html,tab=title){
 if(dlg.open&&activePage&&activePage.title!==title) historyStack.push({...activePage,scroll:dlg.scrollTop});
 if(!dlg.open)historyStack=[];
 activePage={title,html,tab};$('panelTitle').textContent=title;$('panelBody').innerHTML=html;$('prev').hidden=!historyStack.length;
 setActive(tab);if(!dlg.open)dlg.showModal();dlg.scrollTop=0;
}
function closePanel(){dlg.close();historyStack=[];activePage=null;setActive(room.hidden?menu[0]:menu[1])}
$('close').onclick=closePanel;
$('prev').onclick=()=>{const a=historyStack.pop();if(!a)return;activePage=null;if(a.title.startsWith('Account ')&&acct(a.title.slice(8)))account(a.title.slice(8));else if(['Settings','Pipeline','Investigator watchlist'].includes(a.title))go(a.title==='Investigator watchlist'?'Profile':a.title);else panel(a.title,a.html,a.tab);dlg.scrollTop=a.scroll};
dlg.addEventListener('cancel',()=>setActive(room.hidden?menu[0]:menu[1]));
dlg.addEventListener('click',e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)closePanel()});
function account(id){
 const record=records.find(r=>r[1]===id); if(!record)return;
 const g=chainFor(id),c=chains[g],index=c.findIndex(r=>r[0]===id),a=c[index];selected=id;
 window.scene3d?.select(id);
 const linked=transferEdges.filter(ed=>ed.includes(index)).map(([i,j])=>{
 const other=c[i===index?j:i];
 return `<button class="record" data-account="${other[0]}">${i===index?'Sent to':'Received from'} ACC-${other[0]}<b>${other[1]}</b></button>`
 }).join('');
 panel('Account '+id,`<div class="line"><span>${record[2]}</span><strong style="color:${tint(a[2])}">${a[2]} / 100</strong></div><div class="meter"><i style="--tone:${tint(a[2])};width:${a[2]}%"></i></div>`+
 '<p>'+record[4]+'</p>'+line('Network risk rank','#'+(ranked.indexOf(record)+1)+' of '+ranked.length)+line('Chain role',a[1]+' · CH-'+chainCodes[g])+line('Transfer volume','₹'+a[3].toFixed(1)+'L')+line('Last activity',record[0])+line('Transaction ID','TX-'+id+'01')+
 '<h3>Transfer links</h3>'+linked+btn('Trace on banking floor','floor',g)+btn('Trace CH-'+chainCodes[g]+' in 3D','trace',g,'secondary')+
 btn(watch.has(id)?'Remove from watchlist':'Add to watchlist','watch',id,'secondary')+
 `<a href="explorer.html?chain=${chainCodes[g]}" class="primary secondary">View rankings</a><a href="flow.html?account=${id}" class="primary secondary">View on transaction globe</a>`,menu[2]);
}
function graphCard(c,i){return `<h3>CH-${chainCodes[i]} · 5 accounts</h3>
 <div class="chainpath">${[0,1,3,2,4].map(j=>`<button data-account="${c[j][0]}" class="${j===2?'hot':''}">${c[j][0]}<small>${['Source','Relay','Mule','Relay','Exit'][j]}</small></button>`).join('')}</div>
 <small>${c[0][0]} splits to ${c[1][0]} and ${c[3][0]}. Both join at ${c[2][0]} before reaching ${c[4][0]}.</small>`+btn('Trace on banking floor','floor',i)+btn('Trace CH-'+chainCodes[i]+' in 3D','trace',i,'secondary')}
const explore='<a class="primary secondary" href="explorer.html">Open interactive chain explorer</a>';
function go(dest){
 if(dest==='Transaction Flow'){location.href='flow.html';return}
 if(dest===menu[0]){closePanel();room.hidden=true;document.body.classList.remove('orbiting','expanded');setActive(menu[0]);window.scene3d?.reset();return}
 const copy={'Account Investigation':'Select an account to inspect its risk signals, transfer links and position in a chain.','Recent Alerts':'Latest sample alerts, ordered by detection time.','Data Explorer':'10 sample accounts across 2 transaction chains. Search by account number or transaction ID.'};
 if(copy[dest]) {panel(dest,'<p>'+copy[dest]+'</p>'+list(dest===menu[2]?ranked:records)+explore);return}
 if([menu[1],menu[3],menu[4]].includes(dest)){
   const desc=dest===menu[3]?'Follow each source through two intermediaries to its consolidation and exit accounts.':dest===menu[4]?'2 sample graphs from the illustrative dashboard total of 22,374. Select any node to inspect its evidence.':'Explore the banking district in 360° or isolate a single transfer chain.';
   panel(dest,'<p>'+desc+'</p>'+btn('Open 360° district','trace','all')+goBtn('Open Transaction Flow','Transaction Flow')+chains.map(graphCard).join('')+explore);return
 }
 if(dest===menu[5]){
   panel(dest,line('Illustrative accuracy','87.4%')+line('Candidate graphs','22,374')+line('Suspicious accounts','1,842')+'<p>These values are demo metrics. No trained model or live inference service is connected.</p><h3>Example risk signals</h3>'+list([records[1],records[2],records[3],records[4]])+goBtn('Review pipeline','Pipeline'));return
 }
 if(dest==='Pipeline'){panel(dest,'<p>Simulated transaction processing. Select a stage to see its sample output.</p>'+['Transaction intake','Graph construction','Candidate extraction','Account scoring','Alert generation'].map((s,i)=>`<button class="record" data-go="${[menu[7],menu[1],menu[4],menu[5],'Recent Alerts'][i]}">${i+1}. ${s}<b style="--tone:#74dab9">Online</b></button>`).join('')+motionToggle());return}
 if(dest===menu[6]){panel(dest,'<p>Export risk ranks, transaction IDs, roles and investigation notes for the ten sample accounts.</p>'+btn('Download risk report (CSV)','download')+list(ranked));return}
 if(dest==='Profile'||dest==='Watchlist'){panel('Investigator watchlist',line('Saved on this device',watch.size+' accounts')+(watch.size?showRecords([...watch]):'<p>Choose an account and select Add to watchlist to pin it here.</p>')+goBtn('Investigate accounts',menu[2])+goBtn('Settings',menu[8]));return}
 if(dest==='Distribution'){panel('Account types',line('Total accounts','150,234')+types.map(([k,v,c],i)=>`<button data-cat="${i}" class="record">${k}<b style="--tone:${c}">${v}%</b></button>`).join('')+'<p>Choose a group to see example accounts. The dashboard shows simulated portfolio totals.</p>');return}
 if(dest==='Risk scores'){panel('Risk score distribution','<p>Choose a score range to inspect available examples.</p>'+ranges.map((k,i)=>`<button class="record" data-range="${i}">Score ${k}<b style="--tone:${levels[i]}">${byRange(i).length} in sample</b></button>`).join('')+goBtn('Review all scores',menu[2]));return}
 if(dest===menu[8])panel(dest,line('Environment','Simulation')+line('Currency','INR')+motionToggle()+check('labels','Show account markers')+check('depth','3D panel movement')+'<h3>Scene controls</h3><p>Drag to look around the banking floor. Use the wheel or + and − to zoom. Double-click the floor to reset. For a full orbit, select 360°.</p>'+goBtn('My watchlist','Profile')+btn('Reset camera','go',menu[0],'secondary'));
}
const check=(k,t)=>`<label class="line">${t}<input type="checkbox" data-opt="${k}" ${settings[k]?'checked':''}></label>`;
const motionToggle=()=>check('motion','Animate transaction flows');
const byRange=i=>ranked.filter(a=>a[3]>=i*20&&a[3]<(i+1)*20);
function report(){
 const rows=ranked.map(([t,id,k,s,n],i)=>[i+1,t,id,'TX-'+id+'01','CH-'+chainCodes[chainFor(id)],acct(id)[1],k,s,Math.round(acct(id)[3]*1e5),n]);
 const csv=[['Sample rank','Time','Account','Transaction ID','Chain','Role','Alert','Risk score','Volume INR','Reason'],...rows].map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const u=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='chainrank-sample-report.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)
}
function openDistrict(v){
 closePanel();traceGroup=String(v);room.hidden=false;
 document.body.classList.remove('expanded');document.body.classList.add('orbiting');
 $('chaininfo').textContent=traceGroup==='all'?'Drag to orbit · Scroll to zoom · Select a bank':'CH-'+chainCodes[v]+' · Source '+chains[v][0][0]+' · Relays '+chains[v][1][0]+' & '+chains[v][3][0]+' · Mule '+chains[v][2][0]+' · Exit '+chains[v][4][0];
 window.network3D?.trace(traceGroup);$('world').focus({preventScroll:true});
}
if(new URLSearchParams(location.search).get('motion')==='1')settings.motion=true;
$('motion').onclick=()=>{settings.motion=!settings.motion;prefs.set('amlOptions',settings);applyPrefs()};
function applyPrefs(){
 $('motion').textContent=settings.motion?'Pause':'Play';
 $('motion').title=(settings.motion?'Pause':'Play')+' transaction animation';
 document.body.classList.toggle('paused',!settings.motion);qa('.metric,.bottom article').forEach(el=>{el.style.removeProperty('--x');el.style.removeProperty('--y')});
 window.scene3d?.refresh()}
document.onchange=e=>{const k=e.target.dataset.opt;if(k){settings[k]=e.target.checked;prefs.set('amlOptions',settings);applyPrefs()}};
applyPrefs();
function setLayer(v){window.scene3d?.stop();layer=v===layer?'':v;qa('[data-layer]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.layer===layer)));window.scene3d?.refresh()}
function hideResults(){$('results').hidden=true;q('.search').classList.remove('open')}
function matches(){
 const s=$('query').value.trim().toLowerCase().replace(/[^a-z0-9]/g,'');
 return ranked.filter(r=>[r[1],'acc'+r[1],'tx'+r[1]+'01','ch'+chainCodes[chainFor(r[1])],r[2].replaceAll(' ','')].some(k=>k.toLowerCase().includes(s)))
}
$('searchBtn').onclick=()=>{q('.search').classList.add('open');$('query').focus()};
$('query').oninput=()=>{$('results').innerHTML=list(matches());$('results').hidden=!$('query').value.trim()};
$('query').onfocus=$('query').oninput;
$('query').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();const rows=matches();hideResults();$('query').blur();if(rows.length===1)account(rows[0][1]);else panel('Search results',list(rows))}if(e.key==='ArrowDown')$('results').querySelector('button')?.focus()};
document.addEventListener('click',e=>{
 if(!e.target.closest('.search')||e.target.closest('#results button'))hideResults();
 const el=e.target.closest('[data-floor],[data-account],[data-go],[data-trace],[data-range],[data-cat],[data-watch],[data-download],[data-layer]');if(!el)return;const d=el.dataset;
 if(d.floor!==undefined){closePanel();room.hidden=true;document.body.classList.remove('orbiting');setActive(menu[3]);window.scene3d.trace(+d.floor)}
 else if(d.account)account(d.account);else if(d.go)go(d.go);else if(d.trace!==undefined)openDistrict(d.trace);
 else if(d.watch){watch.has(d.watch)?watch.delete(d.watch):watch.add(d.watch);prefs.set('muleWatch',[...watch]);account(d.watch)}
 else if(d.range!==undefined)panel('Risk scores '+ranges[d.range],list(byRange(+d.range))+goBtn('All score ranges','Risk scores'),menu[2]);
 else if(d.cat!==undefined){const [k,v,,ids]=types[d.cat];panel(k+' accounts',line('Share of portfolio',v+'%')+'<h3>Sample accounts</h3>'+showRecords(ids)+goBtn('All account types','Distribution'),menu[7])}
 else if(d.download!==undefined)report();else if(d.layer)setLayer(d.layer);
});
$('orbit').onclick=()=>openDistrict('all');
$('focusScene').onclick=()=>{const on=document.body.classList.toggle('expanded');$('focusScene').title=on?'Restore dashboard':'Expand command center';$('focusScene').setAttribute('aria-label',$('focusScene').title)};
document.addEventListener('keydown',e=>{
 if(dlg.open)return;
 if(e.key==='Escape'){hideResults();$('query').blur();if(!room.hidden)go(menu[0]);else if(document.body.classList.contains('expanded'))$('focusScene').click();else window.scene3d?.reset()}
 if(e.key==='/'&&e.target!==$('query')&&room.hidden){e.preventDefault();$('searchBtn').click()}
});
qa('.metric,.bottom article').forEach(el=>{
 el.onpointermove=e=>{if(!settings.depth||e.pointerType==='touch')return;const r=el.getBoundingClientRect();el.style.setProperty('--y',((e.clientX-r.left)/r.width-.5)*9+'deg');el.style.setProperty('--x',(.5-(e.clientY-r.top)/r.height)*9+'deg')};
 el.onpointerleave=()=>{el.style.removeProperty('--x');el.style.removeProperty('--y')};
});


const initial=new URLSearchParams(location.search);
if(acct(initial.get('account')))account(initial.get('account'));
else if([...menu,'Recent Alerts','Profile','Pipeline'].includes(initial.get('panel')))go(initial.get('panel'));
