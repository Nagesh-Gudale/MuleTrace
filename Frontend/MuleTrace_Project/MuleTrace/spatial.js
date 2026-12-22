(() => {
  const desk=document.querySelector('#console'), root=document.querySelector('#volume');
  const isExplorer=document.body.classList.contains('explorer');
  // Keep live controls on each front face. Four perpendicular sides share its geometry.
  function solid(element, depth) {
    const mount=document.createElement('div');
    mount.className='solid housing-'+(element.id||element.classList[0]||element.tagName.toLowerCase());
    mount.style.setProperty('--depth',depth+'px');
    element.before(mount);
    mount.append(element);
    element.classList.add('front');
    for(const direction of ['top','bottom','left','right']){
      const edge=document.createElement('i');
      edge.className='edge side-'+direction;
      edge.setAttribute('aria-hidden','true');
      mount.append(edge);
    }
    return mount;
  }
  solid(desk.querySelector('header'),18);
  if(isExplorer){
    desk.querySelectorAll('.stat,.panel').forEach(el=>solid(el,14));
  }else{
    solid(desk.querySelector('aside'),24);
    desk.querySelectorAll('.metric').forEach(el=>solid(el,14));
    solid(desk.querySelector('.room'),28);
    desk.querySelectorAll('.bottom article').forEach(el=>solid(el,20));
  }
  const controls=document.createElement('div');
  controls.className='camera-rail';
  controls.innerHTML='<span class="camera-label">Workspace camera</span><button aria-label="Turn workspace left" title="Turn workspace left">◂</button><button aria-label="Center workspace camera" title="Center workspace camera">Center</button><button aria-label="Turn workspace right" title="Turn workspace right">▸</button><button aria-label="Tilt workspace upward" title="Tilt workspace upward">▴</button><button aria-label="Tilt workspace downward" title="Tilt workspace downward">▾</button>';
  root.after(controls);
  let pitch=-3,yaw=6;
  function camera(){
    desk.style.setProperty('--rx',pitch+'deg');desk.style.setProperty('--ry',yaw+'deg');
  }
  function move(x,y){yaw=Math.max(-21,Math.min(21,yaw+x));pitch=Math.max(-14,Math.min(14,pitch+y));camera()}
  const keys=controls.querySelectorAll('button');
  keys[0].onclick=()=>move(-5,0);keys[1].onclick=()=>{yaw=6;pitch=-3;camera()};keys[2].onclick=()=>move(5,0);keys[3].onclick=()=>move(0,4);keys[4].onclick=()=>move(0,-4);
  // A rim drag rotates the whole instrument, separate from the banking model's orbit.
  let drag=null;
  controls.querySelector('span').title='Drag to rotate the entire console';
  controls.onpointerdown=e=>{if(e.target.closest('button'))return;controls.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch]};
  controls.onpointermove=e=>{if(!drag)return;yaw=drag[2];pitch=drag[3];move((e.clientX-drag[0])*.15,(drag[1]-e.clientY)*.13)};
  controls.onpointerup=controls.onpointercancel=()=>drag=null;
  camera();
})();
