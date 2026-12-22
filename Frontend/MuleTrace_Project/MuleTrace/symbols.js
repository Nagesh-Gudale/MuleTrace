const $=id=>document.getElementById(id);
const shapes={bank:'M2 9l10-7 10 7H2zm2 11h16M2 23h20M6 11v7m4-7v7m4-7v7m4-7v7',network:'M5 6l7 5 7-6M5 19l7-8 7 8 M7 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm7 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm7-7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM7 20a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm14 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',account:'M4 22V6l8-4 8 4v16H4zm4-3h8M8 15h8m-7-4 3-3 3 3',cube:'M12 2l10 5v11l-10 5-10-5V7l10-5zm0 10 10-5M12 12 2 7m10 5v11',pie:'M11 2a10 10 0 1 0 10 11H11V2zm3 0v8h8a10 10 0 0 0-8-8z',file:'M5 2h9l5 5v15H5V2zm9 0v6h5M8 12h8m-8 4h8',settings:'M9 3l3-2 3 2 3 1 3 3-1 3 1 3-1 5-4 1-3 3-4-2-4-1-2-4 1-4-1-3 3-4z M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0zm-1 5 6 6',bell:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5l-2 3zm6 3q2 3 4 0',tx:'M2 7h19l-4-4m4 4-4 4M22 17H3l4-4m-4 4 4 4',alert:'M12 2 23 21H1L12 2zm0 7v5m0 2v2',bars:'M4 20V10h3v10zm6 0V3h3v17zm6 0V7h3v13z'};
Object.assign(shapes,{
  bank:'M1 8l11-7 11 7H1zm3 2h16M4 20h16M2 23h20M5 11v7m4.5-7v7m5-7v7m4.5-7v7M12 5v.3',
  reset:'M3 10a9 9 0 1 1 2 8M3 3v7h7',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  pin:'M19 11c0 5-4 9-7 11-3-2-7-6-7-11a7 7 0 0 1 14 0zM12 8v6M9 11h6',
  node:'M8 8 5 16m4 3h6m4-3-5-8M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  eye:'M2 12Q12 -4 22 12Q12 28 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  user:'M4 21a8 7 0 0 1 16 0M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  settings:'M9 5 10 2h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0'
});
function icon(k){if(k==='alert')return '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 3Q12 0 14 3L23 20Q24 23 21 23H3Q0 23 1 20Z"/><path stroke="#511d29" stroke-width="2.2" d="M12 8v7m0 2v2"/></svg>';return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+shapes[k]+'"/></svg>'}
Object.assign(shapes,{
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
 map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3V5m7-3v17m6 3V5',
 cross:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0zM12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 pulse:'M1 12h5l4-9 4 18 4-9h5',download:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',play:'M6 3v18l15-9z',pause:'M7 4v16M17 4v16',
 tag:'M2 3h9l11 11-8 8L2 11V3zm5 4v.3',
 spin:'M5 8c3-4 11-5 15-1s1 8-3 10-10 3-14 0c-3-3 0-6 3-7m-2 4 2-4-5-1M12 2v20',
 back:'M20 12H4m6-6-6 6 6 6',close:'M5 5l14 14M5 19 19 5', chevron:'m9 6 6 6-6 6',
 rupee:'M5 4h14M5 9h14M7 4c10 0 10 10 0 10l8 8',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM12 11v6M12 7v.2'
});
