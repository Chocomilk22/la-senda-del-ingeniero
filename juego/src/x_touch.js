/* =====================================================================
   CONTROLES TÁCTILES (opcionales)
   - Solo aparecen si el jugador los acepta y no hay teclado ni mando en uso:
     al tocar la pantalla jugando sin mando ni teclado, el juego pregunta una vez.
   - Si se conecta un mando o se pulsa una tecla, se ocultan solos; vuelven al tocar.
   - Joystick flotante a la izquierda, botones de acción a la derecha y arrastre
     en el lado derecho para girar la cámara. Se cambian en Configuración.
   - En las cinemáticas: tocar avanza, el círculo responde a las pulsaciones a tiempo
     y SALTAR se mantiene pulsado.
   ===================================================================== */
const TCH={cap:('ontouchstart' in window)||(navigator.maxTouchPoints||0)>0,last:-1e9,ptr:new Map(),ax:0,ay:0,m:0,held:{},stick:null,skipHeld:false,skipTap:false,asked:false,askT:0,hintT:7};
const TB=[
 {c:'KeyJ',x:868,y:446,r:46,l:'ATACAR'},
 {c:'KeyK',x:772,y:494,r:30,l:'ESCUDO'},
 {c:'KeyF',x:780,y:400,r:29,l:'SALTO'},
 {c:'ShiftLeft',x:928,y:372,r:26,l:'RODAR'},
 {c:'KeyI',x:690,y:452,r:26,l:'PESADO'},
 {c:'KeyZ',x:680,y:512,r:21,l:'FIJAR'},
 {c:'KeyQ',x:612,y:404,r:20,l:'INTEL.',pw:1},
 {c:'KeyE',x:650,y:370,r:20,l:'CREAT.',pw:1},
 {c:'KeyR',x:696,y:348,r:20,l:'INNOV.',pw:1},
 {c:'KeyB',x:916,y:296,r:26,l:'EQUIPO',show:()=>typeof tcCanPress==='function'&&tcCanPress(),col:'#7dffb0'},
 {c:'KeyG',x:764,y:318,r:27,l:'MAESTRO',show:()=>G.p&&(G.p.fury||0)>=100,col:'#ffb347'},
 {c:'KeyH',x:600,y:462,r:21,l:'RECARGA',show:()=>typeof canRech==='function'&&canRech(),col:'#7dffa0'},
 {c:'Enter',x:840,y:344,r:28,l:'',show:()=>!!G.near||!!CO.rvR,ctx:1,col:'#7dffb0'},
 {c:'wpn',x:600,y:514,r:20,l:'ARMA',fn:()=>{if(G.p&&typeof WPK!=='undefined')G.p.bufW=WPK[(WPK.indexOf(wpnKey())+1)%WPK.length]}},
 {c:'KeyP',x:32,y:100,r:16,l:'II',top:1},
 {c:'Tab',x:74,y:100,r:16,l:'MAPA',top:1},
 {c:'KeyU',x:116,y:100,r:16,l:'INV.',top:1}
];
function tchMode(){const v=SV&&SV.opt&&SV.opt.touch;return v==='on'||v==='off'?v:'ask'}
function tchKbUsed(){return !!(KLAST&&KLAST.t>TCH.last)}
function tchVisible(){return TCH.cap&&tchMode()==='on'&&!padOn()&&!tchKbUsed()}
function tchShown(b){return !b.show||b.show()}
function tchBtnAt(P){for(const b of TB){if(!tchShown(b))continue;if(Math.hypot(P.x-b.x,P.y-b.y)<=b.r+8)return b}return null}
function tchPress(b){
  if(b.fn){b.fn();sfx('select');return}
  keys[b.c]=true;press[b.c]=true;TCH.held[b.c]=(TCH.held[b.c]||0)+1;
}
function tchRelease(b){if(!b||b.fn)return;const n=(TCH.held[b.c]||1)-1;if(n<=0){delete TCH.held[b.c];keys[b.c]=false}else TCH.held[b.c]=n}
function tchReleaseAll(){for(const c in TCH.held)keys[c]=false;TCH.held={};TCH.ptr.clear();TCH.stick=null;TCH.ax=TCH.ay=TCH.m=0;TCH.skipHeld=false;IC.th={}}
function tchCapture(){return (state==='play'&&tchVisible())||state==='cine'}
function tchDown(id,P){
  if(state==='cine'){
    UI.mx=P.x;UI.my=P.y;const i=uiHit();if(i>=0){const b=UI.btns[i];UI.sel=i;if(b.fn)b.fn();return}
    const s=IC.skipBtn;if(s&&P.x>=s.x-8&&P.x<=s.x+s.w+8&&P.y>=s.y-8&&P.y<=s.y+s.h+8){TCH.ptr.set(id,{k:'skip'});TCH.skipHeld=true;TCH.skipTap=true;return}
    if(IC.btn){const a=IC.btn.act;TCH.ptr.set(id,{k:'qte',act:a});IC.tp[a]=true;IC.th[a]=true;return}
    keys.Enter=false;press.Enter=true;return;
  }
  if(state!=='play')return;
  if(!tchVisible()){
    if(tchMode()==='ask'&&TCH.cap&&!padOn()&&!TCH.asked&&!(KLAST&&KLAST.t>performance.now()-8000)&&G&&G.p&&!G.p.dead){
      TCH.asked=true;TCH.askT=performance.now();for(const k in keys)keys[k]=false;state='pause';UI.panel='touchask';UI.sel=0;G.autoP=false;PAUSEWHY='';sfx('select')}
    return;
  }
  const b=tchBtnAt(P);if(b){TCH.ptr.set(id,{k:'btn',b});tchPress(b);return}
  if(P.x<440&&P.y>170){TCH.ptr.set(id,{k:'stick'});TCH.stick={id,x0:clamp(P.x,70,370),y0:clamp(P.y,230,470),x:P.x,y:P.y};tchMove(id,P);return}
  TCH.ptr.set(id,{k:'cam',x:P.x,y:P.y});
}
function tchMove(id,P){
  const r=TCH.ptr.get(id);if(!r)return;
  if(r.k==='stick'&&TCH.stick){const S=TCH.stick,R=58;let dx=P.x-S.x0,dy=P.y-S.y0;const l=Math.hypot(dx,dy);
    if(l>R*1.6){S.x0+=dx*(1-R*1.6/l);S.y0+=dy*(1-R*1.6/l);dx=P.x-S.x0;dy=P.y-S.y0}
    S.x=P.x;S.y=P.y;const m=Math.min(1,Math.hypot(dx,dy)/R);const a=Math.atan2(dy,dx);TCH.m=m;TCH.ax=Math.cos(a)*m;TCH.ay=Math.sin(a)*m}
  else if(r.k==='cam'&&state==='play'){CY+=(P.x-r.x)*.0085*(SV.opt.cam||1);r.x=P.x;r.y=P.y;TCH.hintT=0}
}
function tchUp(id){
  const r=TCH.ptr.get(id);if(!r)return;TCH.ptr.delete(id);
  if(r.k==='btn')tchRelease(r.b);
  else if(r.k==='stick'){TCH.stick=null;TCH.ax=TCH.ay=TCH.m=0}
  else if(r.k==='skip')TCH.skipHeld=false;
  else if(r.k==='qte')IC.th[r.act]=false;
}
function tchTick(dt){
  if(TCH.hintT>0&&state==='play'&&tchVisible())TCH.hintT-=dt;
  if(state==='play'&&!tchVisible()&&(TCH.ptr.size||Object.keys(TCH.held).length))tchReleaseAll();
  if(state!=='play'&&state!=='cine'&&(TCH.stick||Object.keys(TCH.held).length))tchReleaseAll();
}
(function(){
  const st=document.getElementById('stage');if(!st)return;
  const pos=e=>{const r=st.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*960,y:(e.clientY-r.top)/r.height*540}};
  const tp=e=>{TCH.last=performance.now();if(tchCapture()&&e.cancelable)e.preventDefault()};
  st.addEventListener('touchstart',tp,{passive:false});st.addEventListener('touchmove',e=>{if(tchCapture()&&e.cancelable)e.preventDefault()},{passive:false});
  st.addEventListener('touchend',e=>{if(tchCapture()&&e.cancelable)e.preventDefault()},{passive:false});
  st.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;TCH.last=performance.now();try{initAudio()}catch(x){}tchDown(e.pointerId,pos(e))});
  st.addEventListener('pointermove',e=>{if(e.pointerType!=='touch')return;tchMove(e.pointerId,pos(e))});
  const up=e=>{if(e.pointerType!=='touch')return;tchUp(e.pointerId)};
  st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
})();

/* ---------------- dibujo ---------------- */
function tchDraw(){
  if(state!=='play'||!tchVisible())return;
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.save();
  const S=TCH.stick,bx=S?S.x0:150,by=S?S.y0:420;
  ctx.globalAlpha=S?.55:.28;ctx.fillStyle='rgba(10,14,36,.55)';ctx.beginPath();ctx.arc(bx,by,58,0,PI*2);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=2;ctx.stroke();
  ctx.globalAlpha=S?.85:.4;ctx.fillStyle='rgba(220,232,255,.85)';ctx.beginPath();ctx.arc(bx+TCH.ax*58,by+TCH.ay*58,24,0,PI*2);ctx.fill();
  ctx.globalAlpha=1;
  for(const b of TB){if(!tchShown(b))continue;const held=b.fn?false:!!TCH.held[b.c];
    ctx.globalAlpha=held?.85:(b.ctx||b.c==='KeyG'?.75:.45);ctx.fillStyle=held?'rgba(255,226,122,.55)':'rgba(10,14,36,.6)';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,PI*2);ctx.fill();
    ctx.strokeStyle=b.col||(b.pw?'rgba(160,200,255,.8)':'rgba(255,255,255,.75)');ctx.lineWidth=b.r>40?2.5:1.6;ctx.stroke();
    let l=b.l;if(b.ctx&&G.near){const k=G.near.k;l=k==='lmk'?'ENTRAR':k==='npc'?'HABLAR':k==='chest'?'ABRIR':'USAR'}
    if(b.c==='wpn')l=(typeof wpnKey==='function'?wpnKey().toUpperCase().slice(0,6):'ARMA');
    ctx.globalAlpha=held?1:.9;txt(l,b.x,b.y+1,b.r>40?13:b.r>25?10:8,'#ffffff','center',false)}
  ctx.globalAlpha=1;
  if(TCH.hintT>0){ctx.globalAlpha=clamp(TCH.hintT,0,1)*.8;txt('Izquierda: moverte · derecha: arrastra para girar la cámara',480,214,12,'#dfe6ff','center',false);ctx.globalAlpha=1}
  ctx.restore();
}
function drawTouchAsk(){
  dim();panel(220,130,520,280);
  txt('¿USAR CONTROLES TÁCTILES?',480,168,22,'#ffd84a','center',true,FSER);
  ['No hay teclado ni mando en uso. Puedes jugar tocando la pantalla:','joystick a la izquierda, botones a la derecha y arrastre para la cámara.','Se ocultan solos si conectas un mando o usas el teclado.'].forEach((s,i)=>txt(s,480,206+i*20,12,'#cfd8ff','center',false));
  const ok=fn=>()=>{if(performance.now()-TCH.askT<450)return;fn();saveSV();UI.panel=null;state='play'};
  uiBtn('SÍ, USAR CONTROLES TÁCTILES',270,282,420,42,ok(()=>{SV.opt.touch='on';TCH.last=performance.now();TCH.hintT=7}));
  uiBtn('NO, JUEGO CON TECLADO O MANDO',270,334,420,42,ok(()=>{SV.opt.touch='off'}));
  txt('Puedes cambiarlo cuando quieras en Configuración',480,394,11,'#8890a8','center',false);
}
function tchName(){return {on:'ACTIVADOS',off:'DESACTIVADOS',ask:'PREGUNTAR'}[tchMode()]}
function tchCycle(d){const L=['ask','on','off'],i=L.indexOf(tchMode());SV.opt.touch=L[(i+(d||1)+3)%3];if(SV.opt.touch==='on')TCH.last=performance.now();saveSV()}
