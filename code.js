const $=id=>document.getElementById(id),NS='http://www.w3.org/2000/svg',svg=$('c');
const S={states:[],trans:[],start:null,mode:'move'};
let sim=null,drag=null,nid=0,tm=null;

const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e};
const h=(t,txt,p)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(p)p.appendChild(e);return e};
const find=id=>S.states.find(s=>s.id===id);
const msg=m=>$('msg').textContent=m||'';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

function addState(x,y){const s={id:'q'+nid++,x,y};S.states.push(s);if(!S.start)S.start=s.id}
function setActivePreset(btnId){
  document.querySelectorAll('.preset').forEach(b=>b.classList.toggle('on',b.id===btnId));
}
function load(p,btnId){
  S.states=[];S.trans=[];S.start=null;nid=0;
  p.s.forEach(([x,y])=>addState(x,y));
  p.t.forEach(([f,to,i,o])=>S.trans.push({from:f,to,input:i,output:o}));
  $('inp').value=p.inp;
  setActivePreset(btnId);
  msg('');changed();
}

$('ex1').onclick=()=>load({s:[[400,230]],t:[['q0','q0','0','1'],['q0','q0','1','0']],inp:'10110'},'ex1');
$('ex2').onclick=()=>load({s:[[250,230],[550,230]],t:[['q0','q0','0','0'],['q0','q1','1','0'],['q1','q0','0','0'],['q1','q1','1','1']],inp:'0110111'},'ex2');
$('ex3').onclick=()=>load({s:[[190,230],[400,230],[610,230]],t:[['q0','q0','0','0'],['q0','q1','1','0'],['q1','q2','0','0'],['q1','q1','1','0'],['q2','q0','0','0'],['q2','q1','1','1']],inp:'10101101'},'ex3');
$('ex4').onclick=()=>load({s:[[250,230],[550,230]],t:[['q0','q0','0','0'],['q0','q1','1','1'],['q1','q1','0','1'],['q1','q0','1','0']],inp:'110101'},'ex4');

$('btnClear').onclick=()=>{S.states=[];S.trans=[];S.start=null;nid=0;setActivePreset('');msg('Canvas cleared.');changed()};
$('btnExport').onclick=()=>{
  const data=JSON.stringify({states:S.states,start:S.start,transitions:S.trans},null,2);
  navigator.clipboard?.writeText(data);
  msg('Machine JSON copied to clipboard!');
};
$('copyOut').onclick=()=>{
  if(sim?.out){navigator.clipboard?.writeText(sim.out);msg('Output string copied!')}
};

$('modes').onclick=e=>{
  const b=e.target.closest('[data-m]');if(!b)return;
  const m=b.dataset.m;S.mode=m;
  [...$('modes').querySelectorAll('[data-m]')].forEach(x=>x.classList.toggle('on',x.dataset.m===m));
  msg(m==='add'?'Click an empty spot on the canvas to place a new state.':'');
};

function stopPlay(){clearInterval(tm);tm=null;$('play').textContent='▶ Play'}
function changed(){stopPlay();sim=null;refresh()}

function mkMarker(d,id,c){const m=el('marker',{id,viewBox:'0 0 10 10',refX:9,refY:5,markerWidth:7,markerHeight:7,orient:'auto'},d);el('path',{d:'M0 0L10 5L0 10z',class:c},m)}
function edge(A,B,ts,on,rev){
  let d,lx,ly;
  if(A===B){
    d=`M${A.x-16} ${A.y-24}C${A.x-48} ${A.y-88} ${A.x+48} ${A.y-88} ${A.x+16} ${A.y-24}`;
    lx=A.x;ly=A.y-78-(ts.length-1)*16;
  }else{
    const dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,c=rev?38:0;
    const cx=(A.x+B.x)/2+nx*c*2,cy=(A.y+B.y)/2+ny*c*2;
    const u=(px,py,qx,qy)=>{const l=Math.hypot(qx-px,qy-py)||1;return[(qx-px)/l,(qy-py)/l]};
    const[a1,a2]=u(A.x,A.y,cx,cy),[b1,b2]=u(B.x,B.y,cx,cy);
    const sx=A.x+a1*28,sy=A.y+a2*28,ex=B.x+b1*32,ey=B.y+b2*32;
    d=`M${sx} ${sy}Q${cx} ${cy} ${ex} ${ey}`;
    const off=rev?11:17;
    lx=.25*sx+.5*cx+.25*ex+nx*off;ly=.25*sy+.5*cy+.25*ey+ny*off-(ts.length-1)*8;
  }
  el('path',{d,class:'edge'+(on?' on':''),'marker-end':`url(#${on?'h':'a'})`},svg);
  ts.forEach((t,i)=>{
    const e=el('text',{x:lx,y:ly+i*16,class:'lbl'+(sim&&sim.last===t?' on':''),'text-anchor':'middle'},svg);
    e.textContent=t.input+' / '+t.output;
  });
}

function draw(){
  svg.innerHTML='';
  const d=el('defs',{},svg);mkMarker(d,'a','m-a');mkMarker(d,'h','m-h');
  const g={};S.trans.forEach(t=>(g[t.from+'>'+t.to]??=[]).push(t));
  for(const k in g){
    const[f,to]=k.split('>'),A=find(f),B=find(to);
    if(A&&B)edge(A,B,g[k],!!(sim&&sim.last&&sim.last.from===f&&sim.last.to===to),!!g[to+'>'+f]);
  }
  const st=find(S.start);
  if(st)el('path',{d:`M${Math.max(8,st.x-74)} ${st.y}L${st.x-31} ${st.y}`,class:'edge','marker-end':'url(#a)'},svg);
  S.states.forEach(s=>{
    const grp=el('g',{class:'st'+(sim&&sim.cur===s.id?' act':''),'data-id':s.id},svg);
    el('circle',{cx:s.x,cy:s.y,r:28},grp);
    el('text',{x:s.x,y:s.y+5,'text-anchor':'middle'},grp).textContent=s.id;
  });
}

function pt(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
svg.addEventListener('pointerdown',e=>{
  const g=e.target.closest('.st'),p=pt(e),s=g&&find(g.dataset.id);
  if(S.mode==='add'&&!s){addState(clamp(p.x,35,765),clamp(p.y,35,425));setActivePreset('');changed()}
  else if(S.mode==='move'&&s){drag=s;svg.setPointerCapture(e.pointerId)}
  else if(S.mode==='start'&&s){S.start=s.id;setActivePreset('');changed()}
  else if(S.mode==='del'&&s){
    S.states=S.states.filter(x=>x!==s);
    S.trans=S.trans.filter(t=>t.from!==s.id&&t.to!==s.id);
    if(S.start===s.id)S.start=S.states[0]?.id||null;
    setActivePreset('');changed();
  }
});
svg.addEventListener('pointermove',e=>{if(!drag)return;const p=pt(e);drag.x=clamp(p.x,35,765);drag.y=clamp(p.y,35,425);draw()});
svg.addEventListener('pointerup',()=>{drag=null});

$('addT').onclick=()=>{
  const f=$('f').value,t=$('t').value,i=$('i').value.trim(),o=$('o').value.trim();
  if(!f||!t){msg('Add at least one state first.');return}
  if(!i||!o){msg('Enter both an input symbol and an output symbol.');return}
  if(S.trans.some(x=>x.from===f&&x.input===i)){msg(`${f} already has a transition on "${i}". Each state allows one transition per input.`);return}
  S.trans.push({from:f,to:t,input:i,output:o});setActivePreset('');msg('');changed();$('i').value='';$('o').value='';
};

function checkCompleteness(ids,ins){
  const badge=$('valBadge');
  if(!ids.length){badge.textContent='No States';badge.className='status-pill status-warn';return}
  if(!ins.length){badge.textContent='No Transitions';badge.className='status-pill status-warn';return}
  let missing=0;
  ids.forEach(q=>ins.forEach(sym=>{if(!S.trans.some(t=>t.from===q&&t.input===sym))missing++}));
  if(missing===0){badge.textContent='Complete DFA';badge.className='status-pill status-ok'}
  else{badge.textContent=`${missing} Missing Transition${missing>1?'s':''}`;badge.className='status-pill status-warn'}
}

function refresh(){
  const ids=S.states.map(s=>s.id);
  ['f','t'].forEach(k=>{const sel=$(k),v=sel.value;sel.innerHTML='';ids.forEach(id=>{h('option',id,sel).value=id});if(ids.includes(v))sel.value=v});
  const tt=$('tt');tt.innerHTML='';
  const hr=h('tr',null,tt);['From','In','To','Out',''].forEach(x=>h('th',x,hr));
  S.trans.forEach((t,n)=>{
    const r=h('tr',null,tt);
    [t.from,t.input,t.to,t.output].forEach(x=>h('td',x,r));
    const b=h('button','✕',h('td',null,r));
    b.onclick=()=>{S.trans.splice(n,1);setActivePreset('');changed()};
  });
  if(!S.trans.length){const r=h('tr',null,tt);const c=h('td','No transitions defined.',r);c.colSpan=5;c.style.color='var(--mute)'}
  const ins=[...new Set(S.trans.map(t=>t.input))],outs=[...new Set(S.trans.map(t=>t.output))];
  checkCompleteness(ids,ins);
  $('tuple').textContent=`Q  = { ${ids.join(', ')||'∅'} }\nΣ  = { ${ins.join(', ')||'∅'} }\nΔ  = { ${outs.join(', ')||'∅'} }\nq₀ = ${S.start||'–'}`;
  renderSim();draw();
}

function mkSim(){
  if(!S.start){msg('Add a state first.');return false}
  sim={inp:$('inp').value.trim(),cur:S.start,i:0,out:'',rows:[],last:null,err:''};msg('');return true;
}
function step(){
  if(!sim&&!mkSim())return false;
  if(sim.i>=sim.inp.length||sim.err)return false;
  const ch=sim.inp[sim.i],t=S.trans.find(x=>x.from===sim.cur&&x.input===ch);
  if(!t){sim.err=`Halted: ${sim.cur} has no transition for input "${ch}".`;return false}
  sim.rows.push({from:sim.cur,ch,out:t.output,to:t.to});sim.out+=t.output;sim.cur=t.to;sim.last=t;sim.i++;return true;
}
function renderSim(){
  const tin=$('tin'),tout=$('tout'),tr=$('trace'),sum=$('outSummary');
  tin.innerHTML='';tout.innerHTML='';tr.innerHTML='';
  const inp=sim?sim.inp:$('inp').value.trim();
  $('inLen').textContent=inp?`${inp.length} chars`:'';
  [...inp].forEach((ch,k)=>{
    const c=h('span',ch,tin);
    c.className='cell'+(sim&&k<sim.i?' done':'')+(sim&&k===sim.i?(sim.err?' bad':' cur'):'');
  });
  $('cur').textContent=sim?`Active State: ${sim.cur}`:'';
  if(!sim){sum.style.display='none';$('outLen').textContent='';return}

  sim.rows.forEach(r=>{h('span',r.out,tout).className='cell done'});
  $('outLen').textContent=sim.rows.length?`${sim.rows.length} steps`:'';

  if(sim.out){
    sum.style.display='flex';
    $('finalOutTxt').textContent=sim.out;
  }else{sum.style.display='none'}

  const hr=h('tr',null,tr);['Step','Current','Input','Output','Next'].forEach(x=>h('th',x,hr));
  sim.rows.forEach((r,n)=>{
    const row=h('tr',null,tr);
    [n+1,r.from,r.ch,r.out,r.to].forEach(x=>h('td',x,row));
  });
  if(sim.err)msg(sim.err);
}

const go=()=>{renderSim();draw()};
$('stp').onclick=()=>{stopPlay();step();go()};
$('run').onclick=()=>{stopPlay();if(!mkSim())return;while(step());go()};
$('rst').onclick=()=>{stopPlay();sim=null;msg('');go()};
$('play').onclick=()=>{
  if(tm){stopPlay();return}
  if(sim&&(sim.i>=sim.inp.length||sim.err))sim=null;
  if(!sim&&!mkSim())return;
  $('play').textContent='⏸ Pause';go();
  tm=setInterval(()=>{if(!step())stopPlay();go()},+$('spd').value);
};
$('inp').oninput=()=>{stopPlay();sim=null;go()};
$('inp').onkeydown=e=>{if(e.key==='Enter')$('run').click()};

$('ex2').click();
