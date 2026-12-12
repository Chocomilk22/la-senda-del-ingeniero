/* =====================================================================
   MANDO DE XBOX + COOPERATIVO LOCAL (pantalla compartida)
   - Sin cooperativo: el mando controla al jugador 1 (igual que el teclado).
   - Con cooperativo: teclado = Jugador 1, mando (de cualquier tipo) = Jugador 2.
   La cámara encuadra a los dos y se aleja si se separan.
   ===================================================================== */
const PAD={on:false,v:{},prevV:{},raw:{},prevR:{},ax:[0,0,0,0],n:0};
const PAD1={v:{},prevV:{},raw:{},prevR:{},ax:[0,0,0,0]};
const BTN_N=['A','B','X','Y','LB','RB','LT','RT','View','Menú','L3','R3','↑ Cruceta','↓ Cruceta','← Cruceta','→ Cruceta'];
const RAWK={A:0,B:1,X:2,Y:3,LB:4,RB:5,LT:6,RT:7,VIEW:8,MENU:9,L3:10,R3:11,UP:12,DOWN:13,LEFT:14,RIGHT:15};
const ACTS=[['attack','Ataque ligero',5,'KeyJ'],['heavy','Ataque pesado / remate',7,'KeyI'],['shield','Escudo',4,'KeyK'],['roll','Rodar en bola',1,'ShiftLeft'],
 ['jump','Salto de ataque',2,'KeyF'],['throw','Lanzar / recuperar hacha',3,'KeyT'],['lock','Fijar objetivo',6,'KeyZ'],['interact','Hablar / entrar / avanzar',0,'Enter'],
 ['ultimate','Golpe Maestro',11,'KeyG'],['recharge','Recargar energía',10,'KeyH'],['power1','Inteligencia',12,'KeyQ'],['power2','Creatividad',14,'KeyE'],
 ['power3','Innovación',15,'KeyR'],['weapon','Cambiar de arma',13,null],['map','Mapa',8,'Tab'],['pause','Pausa',9,'KeyP'],['item','Usar objeto rápido',null,'KeyX'],['inv','Inventario',null,'KeyU']];
function padMap(){SV.padMap=SV.padMap||{};for(const a of ACTS)if(SV.padMap[a[0]]==null)SV.padMap[a[0]]=a[2];return SV.padMap}
function padReset(){SV.padMap={};padMap();saveSV()}
addEventListener('gamepadconnected',e=>{try{uiToast('Mando conectado ('+padList().length+')',2.6)}catch(x){}});
addEventListener('gamepaddisconnected',()=>{try{uiToast('Mando desconectado',2.4)}catch(x){}});
function padList(){const ps=navigator.getGamepads?navigator.getGamepads():[],o=[];for(const g of ps)if(g&&g.connected)o.push(g);return o}
/* =====================================================================
   MANDOS DE CUALQUIER TIPO (USB-C, Bluetooth): Xbox, PlayStation, Switch,
   8BitDo y genéricos. Todo mando se traduce a una disposición estándar
   virtual de 16 botones y 4 ejes:
   - mapping 'standard' → se usa tal cual;
   - con perfil guardado (asistente CONFIGURAR MANDO) → botones, gatillos
     analógicos, cruceta como ejes o como "hat" y sticks según el perfil;
   - sin perfil → suposición razonable (detecta la cruceta tipo hat).
   ===================================================================== */
const PADHAT={};
/* tipos de mando elegibles por jugador (Automático los reconoce por su nombre) */
const PTYPES=[['auto','Automático'],['xbox','Xbox Series / One'],['x360','Xbox 360'],['ps5','PS5 · DualSense'],['ps4','PS4 · DualShock 4'],['switch','Switch Pro'],['gen','Genérico']];
const DPL=['↑ Cruceta','↓ Cruceta','← Cruceta','→ Cruceta'];
const PLAB={xbox:['A','B','X','Y','LB','RB','LT','RT','Vista','Menú','L3','R3'],x360:['A','B','X','Y','LB','RB','LT','RT','Back','Start','L3','R3'],
 ps5:['✕','○','□','△','L1','R1','L2','R2','Create','Options','L3','R3'],ps4:['✕','○','□','△','L1','R1','L2','R2','Share','Options','L3','R3'],
 switch:['B','A','Y','X','L','R','ZL','ZR','−','+','L3','R3']};
function padAutoType(g){const id=(g&&g.id||'').toLowerCase();if(/dualsense|0ce6|0df2|ps5/.test(id))return 'ps5';if(/054c|dualshock|wireless controller|05c4|09cc|ps4|playstation|sony/.test(id))return 'ps4';
  if(/057e|pro controller|nintendo|switch/.test(id))return 'switch';if(/360|028e|02a1|0719/.test(id))return 'x360';if(/xbox|xinput|045e|microsoft/.test(id))return 'xbox';return 'gen'}
function padTypeOf(g,pl){const t=(SV.padType||{})[pl||'p1']||'auto';return t==='auto'?padAutoType(g):t}
function padLabels(g,pl){return (PLAB[padTypeOf(g,pl)]||PLAB.xbox).concat(DPL)}
function ptypeName(pl){const t=(SV.padType||{})[pl]||'auto';return (PTYPES.find(x=>x[0]===t)||PTYPES[0])[1]}
function ptypeNext(pl){SV.padType=SV.padType||{};const i=PTYPES.findIndex(x=>x[0]===((SV.padType[pl])||'auto'));SV.padType[pl]=PTYPES[(i+1)%PTYPES.length][0];saveSV();sfx('select')}
/* disposiciones en bruto conocidas cuando el navegador no las da como estándar */
const PB=i=>({t:'b',i}),PA=(i,s,r,span)=>({t:'a',i,s,r,span});
const PRESET={ps:{b:[PB(1),PB(2),PB(0),PB(3),PB(4),PB(5),PB(6),PB(7),PB(8),PB(9),PB(10),PB(11),'H0','H4','H6','H2'],ax:[{i:0,s:1},{i:1,s:1},{i:2,s:1},{i:5,s:1}]},
 xin:{b:[PB(0),PB(1),PB(2),PB(3),PB(4),PB(5),PA(2,1,-1,2),PA(5,1,-1,2),PB(6),PB(7),PB(9),PB(10),PA(7,-1,0,1),PA(7,1,0,1),PA(6,-1,0,1),PA(6,1,0,1)],ax:[{i:0,s:1},{i:1,s:1},{i:3,s:1},{i:4,s:1}]},
 sw:{b:[PB(0),PB(1),PB(2),PB(3),PB(4),PB(5),PB(6),PB(7),PB(8),PB(9),PB(10),PB(11),'H0','H4','H6','H2'],ax:[{i:0,s:1},{i:1,s:1},{i:2,s:1},{i:3,s:1}]}};
function hatDir(v){return Math.abs(v)>1.05?-1:((Math.round((v+1)*3.5))%8+8)%8}
function hatHit(v,d){const h=hatDir(v);return h>=0&&(h===d||(h+1)%8===d||(h+7)%8===d)}
function padKind(g){if(!g)return '';const p=(SV.padProf||{})[g.id];if(p)return 'configurado';if(g.mapping==='standard')return 'estándar';const t=padTypeOf(g,'p1');return t==='gen'?'sin configurar':'perfil '+(PTYPES.find(x=>x[0]===t)||['',''])[1]}
function padName(g){const s=(g&&g.id||'Mando').replace(/\(.*?\)/g,'').replace(/Vendor:.*$/i,'').replace(/[0-9a-f]{4}-[0-9a-f]{4}-/i,'').trim();return (s||'Mando').slice(0,30)}
function padStd(g,pl){
  const hk=g.id+'#'+g.index;for(let i=0;i<g.axes.length;i++)if(Math.abs(g.axes[i]||0)>1.05)PADHAT[hk]=i;
  const ty=padTypeOf(g,pl),std=g.mapping==='standard'||!g.mapping&&g.buttons.length>=17&&g.axes.length===4;
  let P=(SV.padProf||{})[g.id];if(!P&&!std){const k=ty==='ps4'||ty==='ps5'?'ps':ty==='xbox'||ty==='x360'?'xin':ty==='switch'?'sw':null;if(k){const hi=PADHAT[hk]!=null?PADHAT[hk]:(g.axes.length>9?9:g.axes.length-1);P={b:PRESET[k].b.map(m=>typeof m==='string'?{t:'h',i:hi,d:+m[1]}:m),ax:PRESET[k].ax}}}
  const B=new Array(16).fill(0),btn=i=>{const q=g.buttons[i];return q?Math.max(q.pressed?1:0,q.value||0):0};
  let ax;
  if(P){for(let k=0;k<16;k++){const m=P.b[k];if(!m)continue;const a=g.axes[m.i]||0;B[k]=m.t==='b'?btn(m.i):m.t==='h'?(hatHit(a,m.d)?1:0):clamp((a-m.r)*m.s/Math.max(.4,m.span||1),0,1)}
    ax=[0,1,2,3].map(k=>{const m=P.ax[k];return m?(g.axes[m.i]||0)*m.s:(g.axes[k]||0)})}
  else if(std){for(let k=0;k<16;k++)B[k]=btn(k);ax=[g.axes[0]||0,g.axes[1]||0,g.axes[2]||0,g.axes[3]||0]}
  else{for(let k=0;k<12;k++)B[k]=btn(k);
    const hi=PADHAT[hk]==null?-1:PADHAT[hk];
    if(hi>=0){const a=g.axes[hi]||0;B[12]=hatHit(a,0)?1:0;B[15]=hatHit(a,2)?1:0;B[13]=hatHit(a,4)?1:0;B[14]=hatHit(a,6)?1:0}else for(let k=12;k<16;k++)B[k]=btn(k);
    const six=g.axes.length>=6,ri=six&&hi!==5?5:3,rx=hi===2?3:2;ax=[g.axes[0]||0,g.axes[1]||0,hi===rx?0:(g.axes[rx]||0),hi===ri?0:(g.axes[ri]||0)]}
  return{B,ax};
}
function padFill(g,st,pl){
  st.prevV=st.v;st.prevR=st.raw;st.v={};st.raw={};if(!g){st.ax=[0,0,0,0];return}
  const S=padStd(g,pl),b=i=>i!=null&&S.B[i]>.5,M=padMap();st.name=padName(g);st.kind=padKind(g);
  const act=g.buttons.some(q=>q&&(q.pressed||q.value>.5))||S.ax.some(v=>Math.abs(v)>.3);if(act)PAD.lastT=performance.now();
  if(M.pause!=null){st.pauseBtn=padLabels(g,pl)[M.pause]}
  for(const k in RAWK)st.raw[k]=b(RAWK[k]);for(const a of ACTS)st.v[a[0]]=b(M[a[0]]);st.btn=S.B.map((q,i)=>b(i));
  const dz=v=>Math.abs(v)<.22?0:(v-Math.sign(v)*.22)/.78;st.ax=S.ax.map(v=>dz(clamp(v,-1,1)));
}
/* asistente: pide cada botón y cada stick, y guarda un perfil por modelo de mando */
const CALS=[['Botón inferior · A en Xbox · ✕ en PlayStation · B en Nintendo',0],['Botón derecho · B · ○ · A en Nintendo',1],['Botón izquierdo · X · □ · Y en Nintendo',2],['Botón superior · Y · △ · X en Nintendo',3],
 ['Gatillo superior izquierdo · LB · L1 · L',4],['Gatillo superior derecho · RB · R1 · R',5],['Gatillo inferior izquierdo · LT · L2 · ZL',6],['Gatillo inferior derecho · RT · R2 · ZR',7],
 ['Botón Vista · Select · Share · −',8],['Botón Menú · Start · Options · +',9],['Pulsa el stick izquierdo (L3)',10],['Pulsa el stick derecho (R3)',11],
 ['Cruceta ↑',12],['Cruceta ↓',13],['Cruceta ←',14],['Cruceta →',15],['Mueve el stick izquierdo a la DERECHA','lx'],['Mueve el stick izquierdo hacia ABAJO','ly'],['Mueve el stick derecho a la DERECHA','rx'],['Mueve el stick derecho hacia ABAJO','ry']];
function calStart(){const L=padList();if(!L.length){uiToast('Conecta el mando y pulsa uno de sus botones',2.6);return}UI.cal={k:0,g:null,b:new Array(16).fill(null),ax:[null,null,null,null],base:null,wait:true};sfx('select')}
function calSnap(g){return{b:g.buttons.map(q=>!!q&&(q.pressed||q.value>.5)),a:g.axes.map(v=>v||0)}}
function calTick(){
  const C=UI.cal,L=padList();if(!C)return;
  let g=C.g?L.find(x=>x.id===C.gid&&x.index===C.gi):null;
  if(!g){for(const x of L){const s=calSnap(x);if(s.b.some(v=>v)){g=x;break}}if(!g){if(L.length===1)g=L[0];else return}C.g=1;C.gid=g.id;C.gi=g.index}
  const s=calSnap(g);
  if(C.wait){/* espera a que todo esté suelto para fijar la referencia */
    const idle=!s.b.some(v=>v)&&(!C.rest||s.a.every((v,i)=>Math.abs(v-C.rest[i])<.35));
    if(idle){C.idleT=(C.idleT||0)+1;if(C.idleT>6){if(!C.rest)C.rest=s.a.slice();C.base=s;C.wait=false;C.idleT=0}}else C.idleT=0;return}
  const step=CALS[C.k],tgt=step[1],stick=typeof tgt==='string';let got=null;
  if(!stick)for(let i=0;i<s.b.length;i++)if(s.b[i]&&!C.base.b[i]){got={t:'b',i};break}
  if(!got)for(let i=0;i<s.a.length;i++){const r=C.rest[i],v=s.a[i];
    if(Math.abs(r)>1.05){if(!stick&&Math.abs(v)<=1.05){const d=hatDir(v);got={t:'h',i,d:Math.round(d/2)*2%8};break}continue}
    const dd=v-r;if(Math.abs(dd)>.6){got=stick?{i,s:Math.sign(dd)}:{t:'a',i,s:Math.sign(dd),r,span:Math.min(2,Math.max(.5,Math.abs(dd)*1.15))};break}}
  if(!got)return;
  if(stick){const k=['lx','ly','rx','ry'].indexOf(tgt);C.ax[k]={i:got.i,s:got.s}}else C.b[tgt]=got;
  sfx('get');calNext()}
function calNext(){const C=UI.cal;C.k++;C.wait=true;C.idleT=0;if(C.k>=CALS.length)calSave()}
function calSave(){const C=UI.cal;if(C.gid){SV.padProf=SV.padProf||{};SV.padProf[C.gid]={b:C.b,ax:C.ax};saveSV();uiToast('Mando configurado: '+padName({id:C.gid}),2.8)}UI.cal=null}
function calForget(){const L=padList();let n=0;if(SV.padProf)for(const g of L)if(SV.padProf[g.id]){delete SV.padProf[g.id];n++}saveSV();uiToast(n?'Configuración del mando borrada':'Este mando usa la configuración automática',2.4)}
function drawCal(){
  const C=UI.cal,step=CALS[Math.min(C.k,CALS.length-1)];
  rr(150,96,660,350,12);ctx.fillStyle='rgba(8,12,30,.92)';ctx.fill();ctx.strokeStyle='#ffd84a';ctx.lineWidth=1.5;ctx.stroke();
  txt('CONFIGURAR MANDO  ·  paso '+(C.k+1)+' de '+CALS.length,480,124,14,'#ffd84a','center',false);
  ctx.fillStyle='rgba(255,216,74,.2)';ctx.fillRect(200,138,560,4);ctx.fillStyle='#ffd84a';ctx.fillRect(200,138,560*C.k/CALS.length,4);
  txt(C.gid?padName({id:C.gid}):'Pulsa cualquier botón del mando que quieras configurar',480,166,12,'#9fd8ff','center',false);
  const pulse=.7+.3*Math.sin(tt*5);ctx.globalAlpha=pulse;txt(C.wait?'Suelta todos los botones…':step[0],480,236,C.wait?16:20,'#ffffff','center',true,FSER);ctx.globalAlpha=1;
  txt(typeof step[1]==='string'?'Mueve el stick hasta el tope y suéltalo':'Pulsa el botón y suéltalo',480,276,12,'#cfd8ff','center',false);
  txt('Si tu mando no tiene ese botón, toca OMITIR',480,298,11,'#9fb4c8','center',false);
  uiBtn('OMITIR',230,380,150,34,()=>{sfx('select');calNext()},{sz:13});
  uiBtn('GUARDAR YA',405,380,150,34,()=>{sfx('select');calSave()},{sz:13});
  uiBtn('CANCELAR',580,380,150,34,()=>{UI.cal=null;sfx('select')},{sz:13});
}
addEventListener('gamepadconnected',e=>{try{const g=e.gamepad;if(g&&g.mapping!=='standard'&&!(SV.padProf||{})[g.id]&&padAutoType(g)==='gen')setTimeout(()=>uiToast('Mando «'+padName(g)+'»: si algún botón no responde, configúralo en Mando y cooperativo',4.2),2700)}catch(x){}});
const padHit=k=>PAD.v[k]&&!(PAD.prevV&&PAD.prevV[k]);
/* Teclado + Teclado: el Jugador 2 usa las flechas y el bloque derecho (o el teclado numérico) */
const K2={attack:['Period','Numpad1'],shield:['Slash','Numpad2'],roll:['Comma','Numpad3'],jump:['Semicolon','Numpad4'],heavy:['Quote','Numpad5'],throw:['BracketLeft','Numpad6'],
 weapon:['BracketRight','NumpadDecimal'],lock:['Digit0','Numpad0'],power1:['Digit5','Numpad7'],power2:['Digit6','Numpad8'],power3:['Digit7','Numpad9'],recharge:['Digit8','NumpadSubtract'],ultimate:['Digit9','NumpadAdd'],interact:['Backslash','NumpadEnter']};
function kbP2Fill(st){st.prevV=st.v;st.prevR=st.raw;st.v={};st.raw={};for(const a in K2)st.v[a]=K2[a].some(c=>keys[c]);
  st.ax=[(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0),(keys.ArrowDown?1:0)-(keys.ArrowUp?1:0),0,0];st.raw.A=st.v.attack;st.name='Teclado';st.kind='teclado'}
const K2N={attack:'.',shield:'- (/ en EE. UU.)',roll:',',jump:'Ñ (; en EE. UU.)',heavy:'tecla a la derecha de Ñ',throw:'tecla a la derecha de P',weapon:'tecla siguiente a la anterior',lock:'0',power1:'5',power2:'6',power3:'7',recharge:'8',ultimate:'9',interact:'tecla junto a Enter'};
function kkOn(){return coopMode()==='kk'&&coopOn()}
function coopMode(){return SV.coop===true?'kb':SV.coop||''}
function coopOn(){const m=coopMode(),n=PAD.n;return !!(m&&(m==='kk'?true:m==='kb'?n>=1:n>=2)&&G&&G.p&&!G.p.dead)}
const PADK={};
function padKeys(map){
  const want={};for(const k in map)if(map[k])want[k]=1;
  for(const c in want)if(!PADK[c]){keys[c]=true;press[c]=true;PADK[c]=1}
  for(const c in PADK)if(!want[c]){keys[c]=false;delete PADK[c]}
}
function padPoll(dt){
  const L=padList();PAD.n=L.length;PAD.on=L.length>0;
  const m=coopMode(),co=!!m&&(m==='kk'||(m==='kb'?L.length>=1:L.length>=2))&&G&&G.p&&!G.p.dead;
  const p1g=co?(m==='pp'||m==='kk'?L[0]:null):L[0],p2g=co?(m==='pp'?L[1]:m==='kk'?null:L[0]):null;
  padFill(p1g,PAD1,'p1');if(co&&m==='kk')kbP2Fill(PAD);else padFill(p2g,PAD,'p2');
  if(UI.cal){calTick();padKeys({});return}
  if(UI.remap){for(const g of L)padStd(g,'p1').B.forEach((q,i)=>{if(q>.5&&!UI.remapHeld){const M=padMap(),old=M[UI.remap];for(const a in M)if(M[a]===i)M[a]=old;M[UI.remap]=i;saveSV();sfx('get');uiToast(ACTS.find(a=>a[0]===UI.remap)[1]+' → '+padLabels(g,'p1')[i],2);UI.remap=null;UI.remapHeld=true}});
    if(!L.some(g=>g.buttons.some(q=>q.pressed||q.value>.5)))UI.remapHeld=false;padKeys({});return}
  if(UI.remapHeld){if(!L.some(g=>g.buttons.some(q=>q.pressed||q.value>.5)))UI.remapHeld=false;padKeys({});return}
  const P=PAD1,v=P.v,r=P.raw,ax=P.ax,play=state==='play';
  const up=r.UP||ax[1]<-.45,dn2=r.DOWN||ax[1]>.45,lf=r.LEFT||ax[0]<-.45,rt=r.RIGHT||ax[0]>.45;
  if(co&&m==='kb'){padKeys({KeyP:PAD.v.pause&&play});return}
  if(!p1g){padKeys({});return}
  if(!play&&state!=='photo'){padKeys({ArrowUp:up,ArrowDown:dn2,ArrowLeft:lf,ArrowRight:rt,Enter:r.A||(state==='cine'&&v.interact),Escape:r.B,KeyP:(r.MENU||v.pause)&&state==='pause',Tab:(r.VIEW||v.map)&&state==='map'});if(co&&PAD.v.pause&&!(PAD.prevV&&PAD.prevV.pause)&&state==='pause'){keys.KeyP=true;press.KeyP=true}return}
  if(state==='photo'){padKeys({KeyW:ax[3]<-.4,KeyS:ax[3]>.4,KeyA:ax[2]<-.4,KeyD:ax[2]>.4,KeyQ:r.RB,KeyE:r.LB,KeyZ:r.RT,KeyX:r.LT,KeyJ:r.A,Escape:r.B});return}
  const want={KeyW:ax[1]<-.45,KeyS:ax[1]>.45,KeyA:ax[0]<-.45,KeyD:ax[0]>.45};
  for(const a of ACTS)if(a[3])want[a[3]]=(want[a[3]]||false)||v[a[0]];
  if(co&&PAD.v.pause)want.KeyP=true;
  padKeys(want);
  if(v.weapon&&!(P.prevV&&P.prevV.weapon)&&G&&G.p)G.p.bufW=WPK[(WPK.indexOf(wpnKey())+1)%WPK.length];
  if(ax[2])CY-=ax[2]*2.4*dt*(SV.opt.cam||1);
}

/* ---------------- Jugador 2 ---------------- */
function p2Skin(){const ks=Object.keys(SKINS).filter(k=>k!==SV.skin);return SKINS[ks.indexOf('rojo')>=0?'rojo':ks[0]]}
function p2New(){
  const p=G.p,a=p.face+PI*.75;let x=p.x+Math.cos(a)*22,y=p.y+Math.sin(a)*22;if(blocked(x,y,5)){x=p.x;y=p.y}
  const q={wpn:'espada',fury:0,ecd:0,rcd:0,tcd:0,jcd:0,x,y,r:5,face:p.face,hp:12,max:12,en:100,sw:0,swHit:true,swDir:0,combo:0,comboT:0,shield:false,shT:0,rl:0,rlT:RLT,rdx:1,rdy:0,rollCD:0,inv:1,flash:0,kx:0,ky:0,moving:false,dead:false,spin:0,jmp:0,chg:0,hv:null,down:0,p2:true};
  q.an=newAn(q);return q;
}
function p2Tick(dt){
  if(!coopOn()){if(G.p2&&!SV.coop)G.p2=null;return}
  const p1=G.p;if(!G.p2||G.p2P!==p1){G.p2=p2New();G.p2P=p1;ring(G.p2.x,G.p2.y,26,'#ff8a5a')}
  const q=G.p2,v=PAD.v,rw=PAD.raw,ax=PAD.ax;
  q.inv=Math.max(0,q.inv-dt);q.flash=Math.max(0,q.flash-dt);q.sw=Math.max(0,q.sw-dt);q.comboT-=dt;q.rollCD-=dt;if(q.rl>0)q.rl-=dt;q.en=Math.min(100,q.en+9*dt);
  if(q.dead){const near=hyp(p1.x-q.x,p1.y-q.y)<34;q.down-=dt*(near?3:1);if(near&&Math.random()<dt*20)part(q.x,q.y,'#7dffb0',40);
    if(q.down<=0){if(hyp(p1.x-q.x,p1.y-q.y)>140){const a=p1.face+PI*.75;q.x=p1.x+Math.cos(a)*20;q.y=p1.y+Math.sin(a)*20;if(blocked(q.x,q.y,5)){q.x=p1.x;q.y=p1.y}if(q.an){q.an.px=q.x;q.an.py=q.y}}   /* reaparece junto al jugador 1 */
      q.dead=false;q.hp=6;q.inv=2;q.an.dt=0;fl(q.x,q.y-20,'¡JUGADOR 2 DE VUELTA!','#7dffb0');sfx('heart');ring(q.x,q.y,30,'#7dffb0')}heroAnim(q,dt);return}
  /* correa elástica: desde 190 px el jugador 2 es atraído hacia el 1 (más fuerte cuanto más lejos); más allá de 360 px reaparece a su lado.
     Y separación: si se pisan, se apartan suavemente */
  {const dx=p1.x-q.x,dy=p1.y-q.y,d=Math.hypot(dx,dy);q.teth=0;
   if(d>360){const a=p1.face+PI;q.x=p1.x+Math.cos(a)*18;q.y=p1.y+Math.sin(a)*18;if(blocked(q.x,q.y,5)){q.x=p1.x;q.y=p1.y}ring(q.x,q.y,24,'#ff8a5a');sfx('appear')}
   else if(d>190){const pull=Math.min(d-190,(d-190)*2.4*dt+40*dt);mv(q,dx/d*pull,dy/d*pull);q.teth=Math.min(1,(d-190)/170)}
   else if(d<12){const s=(12-d)*.6,ux=d>.5?dx/d:1,uy=d>.5?dy/d:0;mv(q,-ux*s,-uy*s)}}
  let mx=ax[0],my=ax[1];
  const l=Math.hypot(mx,my);q.moving=l>.1;if(l>1){mx/=l;my/=l}
  if(q.moving){const cc=Math.cos(CY),ss=Math.sin(CY),a2=mx*cc+my*ss,b2=-mx*ss+my*cc;mx=a2;my=b2}
  q.shield=v.shield&&q.rl<=0&&q.sw<=.02&&!q.hv;q.shT=q.shield?q.shT+dt:0;
  if(q.emo&&(q.moving||q.shield||padHit('attack')||padHit('roll')||padHit('heavy')))emoStop(q);
  if(padHit('roll')&&q.rollCD<=0&&q.rl<=0){q.rl=RLT;q.rlT=RLT;q.rollCD=.62;q.inv=Math.max(q.inv,IM.rollInv||.36);if(q.moving){q.rdx=mx;q.rdy=my;q.face=Math.atan2(my,mx)}else{q.rdx=-Math.cos(q.face);q.rdy=-Math.sin(q.face)}sfx('roll')}
  if(q.hv){q.hv-=dt;q.moving=false;if(Math.random()<dt*30)part(q.x+rnd(-8,8),q.y+rnd(-8,8),'#ffb08a',30);if(q.hv<=0){q.hv=null;if(q.an)q.an.pose=null;q.combo=3;q.sw=.26;q.swHit=true;q.swDir=q.face;p2Hit(3.2,32,1.7,300,2.6);shockAt(q.x+Math.cos(q.face)*18,q.y+Math.sin(q.face)*18,.9);G.shk=Math.max(G.shk,6);sfx('land')}}
  else if(padHit('heavy')&&q.sw<=0&&q.rl<=0&&!q.shield){q.hv=.42;if(q.an)q.an.pose='raise';sfx('charge')}
  else if(padHit('attack')&&q.sw<=.08&&q.rl<=0&&!q.shield){q.combo=q.comboT>0?(q.combo%3)+1:1;q.comboT=.6;q.sw=.26;q.swHit=false;
    const e=nearestTo(q,46);if(e){const a=Math.atan2(e.y-q.y,e.x-q.x);if(Math.abs(angD(a,q.face))<1.4)q.face=a}q.swDir=q.face;sfx('slash');q.kx+=Math.cos(q.face)*60;q.ky+=Math.sin(q.face)*60}
  p2Extra(q,dt,mx,my);
  if(q.sw>0&&!q.swHit&&q.sw<=.17){q.swHit=true;p2Hit(q.combo===3?2:1,q.combo===3?28:25,1.3,q.combo===3?230:140,1)}
  if(q.jmp>0){q.jmp-=dt;mv(q,q.jvx*dt,q.jvy*dt);if(q.jmp<=0){q.jmp=0;p2Land()}}
  else if(q.rl>0){const k=1-q.rl/(q.rlT||RLT),sp=k<.78?238:238*(1-(k-.78)/.22*.8);mv(q,q.rdx*sp*dt,q.rdy*sp*dt)}
  else if(!q.hv){let sp=82*Math.min(1,l);if(q.shield)sp*=.42;if(q.sw>0)sp*=.55;mv(q,mx*sp*dt,my*sp*dt);if(q.moving&&q.sw<=0&&!q.shield)q.face=Math.atan2(my,mx);else if(q.moving&&q.shield)q.face+=angD(Math.atan2(my,mx),q.face)*Math.min(1,dt*14)}
  mv(q,q.kx*dt,q.ky*dt);const kk=Math.exp(-11*dt);q.kx*=kk;q.ky*=kk;
  for(const pr2 of G.projs)if(pr2.from==='e'&&!pr2.dead&&hyp(pr2.x-q.x,pr2.y-q.y)<q.r+pr2.r+1){if(hurtP2(pr2.dmg,pr2.x,pr2.y,null))pr2.dead=true}
  for(const it of G.items){const d=hyp(q.x-it.x,q.y-it.y);if(d<16&&it.t>.2){it.x+=(q.x-it.x)*.5;it.y+=(q.y-it.y)*.5;if(it.type==='h'){it.dead=true;q.hp=Math.min(q.max,q.hp+it.v);sfx('heart');fl(it.x,it.y-6,'+♥ J2','#ff8a5a')}}}
  heroAnim(q,dt);
}
function nearestTo(q,r){let b=null,bd=r;for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=hyp(e.x-q.x,e.y-q.y);if(d<bd){bd=d;b=e}}return b}
function p2Hit(dm,reach,arc,kb,stm){
  const q=G.p2,w=WPN[q.wpn]||WPN.espada,F=(1+.25*upLv('filo'))*w.dmg;reach*=w.reach;arc=Math.max(arc,w.arc);let ex=null;
  for(const e of G.enemies){if(e.dead||e.spawnT>0)continue;const d=hyp(e.x-q.x,e.y-q.y),a=Math.atan2(e.y-q.y,e.x-q.x);
    if(d<reach+e.r&&(Math.abs(angD(a,q.swDir))<arc||d<e.r+7)){if(stm>2&&e.stunned&&e.type!=='boss'&&e.type!=='imp'){ex=e;break}hurtEnemy(e,dm*F,a,kb,false,stm);q.fury=Math.min(100,(q.fury||0)+(stm>2?10:5));if(q.fury>=100&&!q.furyN){q.furyN=1;fl(q.x,q.y-28,'¡FURIA J2 LLENA! (R3)','#ffb347');sfx('charge')}if(q.fury<100)q.furyN=0}}
  if(ex)execute(ex);
  for(const pr2 of G.projs)if(pr2.from==='e'&&hyp(pr2.x-q.x,pr2.y-q.y)<reach+4)pr2.dead=true;
}
function hurtP2(n,sx,sy,src){
  const q=G.p2;if(!q||q.dead||q.inv>0||q.rl>0)return false;const a=Math.atan2(sy-q.y,sx-q.x);
  if(q.shield&&Math.abs(angD(a,q.face))<1.35&&!(src&&src.unbl&&(src.st==='d'||src.st==='c'))){q.inv=.15;sfx('block');q.kx-=Math.cos(a)*70;q.ky-=Math.sin(a)*70;for(let i=0;i<5;i++)part(q.x+Math.cos(a)*8,q.y+Math.sin(a)*8,'#bfe8ff',60);return 'block'}
  q.hp-=Math.max(1,Math.round(n*IM.dmg));q.inv=1.1;q.flash=.3;q.kx=-Math.cos(a)*130;q.ky=-Math.sin(a)*130;sfx('hurt');fl(q.x,q.y-14,'-'+(n/2)+' ♥ J2','#ff8a5a');G.shk=Math.max(G.shk,4);
  if(q.hp<=0){q.hp=0;q.dead=true;q.down=8;q.an.dt=0;fl(q.x,q.y-22,'JUGADOR 2 CAÍDO · acércate para reanimarlo','#ff8a5a');sfx('over')}
  return true;
}
/* los enemigos comunes persiguen al jugador más cercano */
function coopTgt(e){let b=G.p,bd=G.p.dead?1e9:hyp(G.p.x-e.x,G.p.y-e.y);const q=G.p2;if(q&&!q.dead&&coopOn()&&(e.type==='ev'||e.type==='ta'||e.type==='es')){const d=hyp(q.x-e.x,q.y-e.y);if(d<bd){bd=d;b=q}}
  if(e.type!=='imp'){const L=coTargets();if(L.length){let bc=tcTgtCost(b,bd);for(const o of L){const d=hyp(o.x-e.x,o.y-e.y),c=tcTgtCost(o,d);if(c<bc){bc=c;b=o}}tcTgtAdd(b)}}return b}
/* zoom suavizado (lo lleva camFollow) para que la cámara no dé saltos cuando el jugador 2 rueda o reaparece */
function coopCamS(dt){const t=coopCam();G.cck=(G.cck||0)+(t-(G.cck||0))*Math.min(1,dt*2.5);return G.cck}
function coopCam(){const q=G.p2;if(!q||!coopOn()||state!=='play')return 0;return clamp((hyp(q.x-G.p.x,q.y-G.p.y)-50)/200,0,1)}

/* ---------------- 3D y HUD ---------------- */
function coopSync(dt){
  const q=G.p2,on=!!q&&coopOn();
  if(!on){if(R3.p2h)for(const o of [R3.p2h.root,R3.p2h.sword,R3.p2h.shield,R3.p2h.cape,R3.p2h.hat,R3.p2h.ballFx])if(o)o.visible=false;return}
  if(!R3.p2h){R3.p2h=mkHuman(p2Skin());humanTo(R3.p2h,SCENE)}
  setSkin(R3.p2h,p2Skin());
  if(state==='cine'&&!q.cinePos){const a=G.p.face+PI*.8;q.x=G.p.x+Math.cos(a)*20;q.y=G.p.y+Math.sin(a)*20;if(blocked(q.x,q.y,5)){q.x=G.p.x-16;q.y=G.p.y}q.face=G.p.face;q.cinePos=1;q.sw=0;q.hv=null;if(q.an){q.an.pose=null;q.an.px=q.x;q.an.py=q.y}}
  if(state!=='cine')q.cinePos=0;if(state==='cine')heroAnim(q,dt);
  syncHuman(R3.p2h,q,dt,{});
  if(q.rech&&!q.dead){const u=(tt*1.4)%1;glow(q.x/T,.9,q.y/T,2.2,'#7dffa0',.25);ringFx(q.x/T,.05+u*1.6,q.y/T,1-u*.45,'#7dffa0',.7*(1-u))}
  if(state==='play'&&q.teth>0&&!q.dead){const n=7;for(let i=1;i<n;i++){const u=i/n,x=q.x+(G.p.x-q.x)*u,y=q.y+(G.p.y-q.y)*u;glow(x/T,.5+Math.sin(u*PI)*.25,y/T,.5,'#ffb070',.12+.25*q.teth)}}   /* la correa se ve al tensarse */
  if(state==='play'){ringFx(q.x/T,.04,q.y/T,.42,'#ff8a5a',.6);ringFx(G.p.x/T,.04,G.p.y/T,.42,'#7db8ff',.6);if(q.dead)glow(q.x/T,.5,q.y/T,1.2,'#7dffb0',.25+.15*Math.sin(tt*6))}
}
function coopHUD(){
  const q=G.p2;if(!q||!coopOn())return;const y=152;
  rr(10,y-14,184,44,8);ctx.fillStyle='rgba(40,14,10,.7)';ctx.fill();ctx.strokeStyle='#ff8a5a';ctx.lineWidth=1.5;ctx.stroke();
  txt('J2',20,y,12,'#ff8a5a');for(let i=0;i<q.max/2;i++)heart(40+i*24,y-10,clamp((q.hp-i*2)/2,0,1));
  ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(110,y+15,78,4);ctx.fillStyle='#7dffa0';ctx.fillRect(110,y+15,78*q.en/100,4);ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(110,y+21,78,3);ctx.fillStyle=(q.fury||0)>=100?'#fff2a0':'#ffb347';ctx.fillRect(110,y+21,78*(q.fury||0)/100,3);
  txt(q.dead?'Caído · '+Math.ceil(q.down)+' s':q.rech?'Recargando…':coopMode()==='kk'?'Teclado':'Mando',20,y+20,9,q.dead?'#ff8a5a':q.rech?'#7dffa0':'#cfd8ff');
}
function coopLabel(){const m=coopMode();return m==='kb'?'Teclado + Mando':m==='pp'?'Mando + Mando':m==='kk'?'Teclado + Teclado':'Desactivado'}
function drawCoopInfo(){return 'MANDO Y COOPERATIVO'}
function drawMando(){
  dim();panel(110,28,740,488);txt('MANDO Y COOPERATIVO',480,52,22,'#ffd84a','center',true,FSER);
  const m=coopMode(),need=m==='kb'?1:m==='pp'?2:0,n=PAD.n;
  if(UI.cal){drawCal();return}
  const LS=padList();txt(n?'Mandos: '+LS.map((g,i)=>(i+1)+'. '+padName(g)+' ('+padKind(g)+')').join('   '):'Ningún mando detectado  ·  conéctalo (USB-C o Bluetooth) y pulsa uno de sus botones',480,72,11,n?'#7dffb0':'#ffb08a','center',false);
  if(LS[0]){const g=LS[0],on=[];g.buttons.forEach((q,i)=>{if(q&&(q.pressed||q.value>.5))on.push('botón '+i)});g.axes.forEach((v,i)=>{if(Math.abs(v||0)>.35&&Math.abs(v)<=1.05)on.push('eje '+i+(v>0?' +':' −'))});
    txt('Prueba del mando 1 · '+(on.length?on.join(' · '):'sin entrada')+'  ·  formato '+(g.mapping||'no estándar'),480,500,10,on.length?'#ffd84a':'#8090a8','center',false)}
  /* modos, siempre visibles */
  [['','UN JUGADOR'],['kb','TECLADO + MANDO'],['pp','MANDO + MANDO'],['kk','TECLADO + TECLADO']].forEach(([k,l],i)=>{const on=(m||'')===k;
    uiBtn('',130+i*176,84,170,28,()=>{SV.coop=k||false;saveSV();if(!SV.coop&&G)G.p2=null;sfx('select')},{draw:(bx,by,bw,bh,sel)=>{rr(bx,by,bw,bh,7);ctx.fillStyle=on?'rgba(255,216,74,.28)':sel?'rgba(255,255,255,.14)':'rgba(255,255,255,.06)';ctx.fill();ctx.strokeStyle=on?'#ffd84a':'rgba(200,220,255,.35)';ctx.lineWidth=on?1.6:1;ctx.stroke();txt(l,bx+bw/2,by+15,11,on?'#ffd84a':'#dfe6ff','center',false)}})});
  /* tipo de mando de cada jugador */
  const p2kb=m==='kk',p2pad=m==='kb'||m==='pp';
  uiBtn('',130,118,345,26,()=>ptypeNext('p1'),{draw:(bx,by,bw,bh,sel)=>{rr(bx,by,bw,bh,7);ctx.fillStyle=sel?'rgba(255,255,255,.14)':'rgba(255,255,255,.06)';ctx.fill();txt('Mando J1',bx+12,by+14,11,'#9fd8ff');txt('◂ '+ptypeName('p1')+' ▸',bx+bw-12,by+14,12,'#ffd84a','right',false)}});
  uiBtn('',485,118,345,26,()=>{if(p2pad)ptypeNext('p2')},{off:!p2pad,draw:(bx,by,bw,bh,sel)=>{rr(bx,by,bw,bh,7);ctx.fillStyle=sel&&p2pad?'rgba(255,255,255,.14)':'rgba(255,255,255,.06)';ctx.fill();txt('Mando J2',bx+12,by+14,11,p2pad?'#ffb08a':'#66708a');txt(p2pad?'◂ '+ptypeName('p2')+' ▸':p2kb?'usa el teclado':'—',bx+bw-12,by+14,12,p2pad?'#ffd84a':'#66708a','right',false)}});
  txt(m==='kb'?'Jugador 1: teclado  ·  Jugador 2: mando':m==='pp'?'Jugador 1: mando 1  ·  Jugador 2: mando 2':m==='kk'?'Jugador 1: WASD y sus teclas  ·  Jugador 2: flechas y el bloque derecho del teclado':'Un jugador: puedes usar teclado o mando',480,156,11,'#cfd8ff','center',false);
  if(need&&n<need)txt('Conecta '+(need-n)+' mando(s) más para activarlo',480,170,11,'#ffb08a','center',false);
  if(m==='kk'){drawKKLegend();}
  else{
    txt(UI.remap?'Pulsa en el mando el botón para «'+ACTS.find(a=>a[0]===UI.remap)[1]+'»  ·  ESC cancela':'Toca una acción y luego pulsa el botón del mando que quieras asignarle',480,184,11,UI.remap?'#ffe27a':'#9fb4c8','center',false);
    const M=padMap(),LB=padLabels(LS[0],'p1');
    ACTS.forEach((a,i)=>{const col=i%2,row=(i/2)|0,x=130+col*354,y=194+row*29,on=UI.remap===a[0];
      uiBtn('',x,y,346,26,()=>{UI.remap=a[0];UI.remapHeld=true;sfx('select')},{draw:(bx,by,bw,bh,sel)=>{txt(a[1],bx+12,by+14,12,on?'#ffe27a':sel?'#fff':'#dfe6ff');rr(bx+bw-104,by+3,96,21,6);ctx.fillStyle=on?'rgba(255,216,74,.35)':'rgba(255,255,255,.1)';ctx.fill();txt(on?'…':(M[a[0]]==null?'—':LB[M[a[0]]]||'?'),bx+bw-56,by+14,12,on?'#ffe27a':'#ffd84a','center',false)}})})}
  uiBtn('RESTABLECER',130,464,150,30,()=>{padReset();calForget();UI.remap=null;uiToast('Botones restablecidos',2)},{sz:12});
  uiBtn('CONFIGURAR MANDO',290,464,210,30,calStart,{sz:12});
  const apOn=!(SV.opt&&SV.opt.autoPause===false);
  uiBtn('PAUSA AUTO: '+(apOn?'SÍ':'NO'),510,464,170,30,()=>{SV.opt.autoPause=!apOn?true:false;saveSV();uiToast(apOn?'El juego ya no se pausará solo':'Se pausará solo al salir de la pestaña (sin mando)',2.6)},{sz:12});
  uiBtn('VOLVER  [ESC]',690,464,140,30,()=>{UI.remap=null;uiBack()},{sz:12});
}
function kkKey(c){try{if(KLM&&KLM.get(c))return KLM.get(c).toUpperCase()}catch(e){}return null}
let KLM=null;try{navigator.keyboard&&navigator.keyboard.getLayoutMap&&navigator.keyboard.getLayoutMap().then(m=>{KLM=m}).catch(()=>{})}catch(e){}
function drawKKLegend(){
  const P1=[['Mover','WASD'],['Ataque','J'],['Escudo','K'],['Rodar','L / Shift izq.'],['Salto de ataque','F'],['Pesado','I'],['Fijar','Z'],['Lanzar hacha','T'],['Poderes','Q · E · R'],['Golpe Maestro','G'],['Recargar','H'],['Armas','1 – 4']];
  const n2={attack:'Ataque',shield:'Escudo',roll:'Rodar',jump:'Salto de ataque',heavy:'Pesado',lock:'Fijar',throw:'Lanzar',weapon:'Cambiar arma',power1:'Inteligencia',power2:'Creatividad',power3:'Innovación',ultimate:'Golpe Maestro',recharge:'Recargar',interact:'Hablar'};
  rr(130,178,345,280,8);ctx.fillStyle='rgba(60,110,200,.12)';ctx.fill();rr(485,178,345,280,8);ctx.fillStyle='rgba(200,90,60,.12)';ctx.fill();
  txt('JUGADOR 1',302,192,12,'#7db8ff','center',false);txt('JUGADOR 2',657,192,12,'#ff8a5a','center',false);
  P1.forEach((r,i)=>{txt(r[0],144,212+i*19,11,'#dfe6ff');txt(r[1],462,212+i*19,11,'#ffd84a','right',false)});
  const rows=[['Mover','Flechas']].concat(Object.keys(K2).map(k=>[n2[k],(kkKey(K2[k][0])||K2N[k])+'  ·  Num '+K2[k][1].replace('Numpad','').replace('Subtract','−').replace('Add','+').replace('Decimal','.').replace('Enter','Intro')]));
  rows.forEach((r,i)=>{txt(r[0],499,210+i*16.6,10,'#dfe6ff');txt(r[1],818,210+i*16.6,10,'#ffd84a','right',false)});
  txt('Algunos teclados no registran muchas teclas a la vez: si una no responde, suelta las demás.',480,452,10,'#9fb4c8','center',false);
}
/* acciones completas del Jugador 2 (mando) */
function p2Extra(q,dt,mx,my){
  q.ecd-=dt;q.rcd-=dt;q.tcd-=dt;q.jcd-=dt;
  const free=q.sw<=0&&q.rl<=0&&!q.hv&&!(q.jmp>0),tg=nearestTo(q,190);
  if(PAD.v.lock&&tg){q.face=Math.atan2(tg.y-q.y,tg.x-q.x);if(Math.random()<dt*10)glow(tg.x/T,1.5,tg.y/T,.5,'#ff8a5a',.8)}
  if(padHit('weapon')){const ks=WPK;q.wpn=ks[(ks.indexOf(q.wpn)+1)%ks.length];sfx('select');fl(q.x,q.y-24,'J2: '+WPN[q.wpn].n,WPN[q.wpn].c)}
  if(padHit('jump')&&free&&q.jcd<=0&&q.en>=JMPC){q.en-=JMPC;q.jmp=JMPT;q.jcd=JMPCD;q.inv=Math.max(q.inv,IM.jmpInv||.32);
    let a=q.face,d=60;if(tg){a=Math.atan2(tg.y-q.y,tg.x-q.x);d=Math.min(70,hyp(tg.x-q.x,tg.y-q.y))}q.face=a;q.jvx=Math.cos(a)*d/JMPT;q.jvy=Math.sin(a)*d/JMPT;sfx('jump')}
  if(padHit('throw')&&q.tcd<=0&&q.en>=12){q.en-=12;q.tcd=.9;const a=tg?Math.atan2(tg.y-q.y,tg.x-q.x):q.face;q.face=a;
    G.projs.push({from:'p',x:q.x+Math.cos(a)*8,y:q.y+Math.sin(a)*8,vx:Math.cos(a)*300,vy:Math.sin(a)*300,r:5,dmg:2.5,l:.9,c:'#7fd8ff',kind:'idea',dead:false,frz:1});q.combo=1;q.sw=.2;q.swHit=true;q.swDir=a;sfx('spin')}
  if(padHit('power1')&&q.en>=35&&G.slowT<=0){q.en-=35;G.slowT=4;sfx('slow');fl(q.x,q.y-18,'INTELIGENCIA J2','#7db8ff');ring(q.x,q.y,60,'#7db8ff')}
  if(padHit('power2')&&q.en>=10&&q.ecd<=0){q.en-=10;q.ecd=.28;sfx('idea');const a=tg?Math.atan2(tg.y-q.y,tg.x-q.x):q.face;G.projs.push({from:'p',x:q.x+Math.cos(a)*8,y:q.y+Math.sin(a)*8,vx:Math.cos(a)*230,vy:Math.sin(a)*230,r:4,dmg:2,l:1.3,c:'#ffb08a',kind:'idea',dead:false})}
  if(padHit('power3')&&q.en>=54&&q.rcd<=0){q.en-=54;q.rcd=1;sfx('nova');shockAt(q.x,q.y,1.1);ring(q.x,q.y,80,'#ffb08a');G.shk=6;fl(q.x,q.y-18,'INNOVACIÓN J2','#ffe27a');
    for(const e of G.enemies)if(!e.dead&&hyp(e.x-q.x,e.y-q.y)<80+e.r)hurtEnemy(e,3,Math.atan2(e.y-q.y,e.x-q.x),260)}
  if(padHit('ultimate')){const p=G.p,own=(q.fury||0)>=100;if(own||(p.fury||0)>=100){if(own)q.fury=0;else p.fury=0;q.inv=Math.max(q.inv,1);sfx('nova');banner('¡GOLPE MAESTRO J2!','#ff8a5a',1.4);shockAt(q.x,q.y,1.8);G.shk=10;G.hitstop=.14;
      for(let i=0;i<3;i++)ring(q.x,q.y,40+i*28,i%2?'#ffb08a':'#ffffff');for(const e of G.enemies)if(!e.dead&&hyp(e.x-q.x,e.y-q.y)<110+e.r)hurtEnemy(e,7*(1+.25*upLv('filo')),Math.atan2(e.y-q.y,e.x-q.x),320,true,2)}
    else fl(q.x,q.y-22,'Furia J2: '+Math.floor(q.fury||0)+'%','#ff8a5a')}
  q.rech=canRech()&&PAD.v.recharge&&q.sw<=0&&!q.shield&&!q.hv&&!(q.jmp>0)&&q.rl<=0&&q.en<100;
  if(q.rech){q.en=Math.min(100,q.en+36*(q.moving?.75:1)*dt);q.rechT=(q.rechT||0)+dt;if(q.en>=100){q.rech=false;sfx('get');fl(q.x,q.y-22,'¡ENERGÍA J2 AL MÁXIMO!','#7dffa0')}if(Math.random()<dt*25)part(q.x+rnd(-9,9),q.y+rnd(-6,6),'#7dffa0',35)}
  if(padHit('interact')&&state==='play'){keys.Enter=true;press.Enter=true;setTimeout(()=>{keys.Enter=false},60)}
  if(padHit('map')&&state==='play'&&G.L.world){state='map';sfx('select')}
}
function p2Land(){
  const q=G.p2,w=WPN[q.wpn]||WPN.espada,dmg=3*w.dmg*(1+.25*upLv('filo'));
  for(const e of G.enemies){if(e.dead)continue;if(hyp(e.x-q.x,e.y-q.y)<28+e.r)hurtEnemy(e,dmg,Math.atan2(e.y-q.y,e.x-q.x),200,true)}
  sfx('land');ring(q.x,q.y,32,'#ffb08a');shockAt(q.x,q.y,.9);G.shk=Math.max(G.shk,6);for(let i=0;i<10;i++)part(q.x,q.y,'#cdbd9a',80);
}
