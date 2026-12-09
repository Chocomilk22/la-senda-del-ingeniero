/* =====================================================================
   TRANSICIONES FLUIDAS Y TEXTO EN CACHÉ
   - Las esperas largas (empezar partida, cargar, siguiente capítulo) quedan
     tapadas por una cortina con animación CSS. Esa animación la mueve el
     compositor del navegador, así que sigue girando aunque el juego esté
     construyendo el mundo o compilando efectos; al terminar se funde.
   - Tras montar un nivel en mitad del juego: corte a negro y fundido.
   - Texto del interfaz: lo que se repite se dibuja una vez en una imagen y
     luego se copia (dibujar letras es de lo más caro del lienzo 2D en iOS).
   ===================================================================== */
const TR={on:false,el:null,force:false};
const trAuto=()=>!!(navigator.webdriver&&!TR.force);   /* en pruebas automáticas todo va directo */
function trEl(){if(TR.el)return TR.el;const st=document.getElementById('stage');if(!st)return null;
  const d=document.createElement('div');d.id='trf';d.innerHTML='<div class="tg"><i></i><i></i><b></b></div><div class="tt"></div>';st.appendChild(d);TR.el=d;return d}
function trOut(frames){let n=0;const w=()=>{if(++n<frames){requestAnimationFrame(w);return}const d=trEl();if(d)d.classList.remove('fast','on');TR.on=false};requestAnimationFrame(w)}
/* tapa la pantalla, espera a que la cortina esté pintada y entonces hace el trabajo pesado */
function uiGo(fn,msg){
  if(TR.on)return;if(trAuto()){fn();return}
  const d=trEl();if(!d){fn();return}
  TR.on=true;d.querySelector('.tt').textContent=msg||'PREPARANDO…';d.classList.remove('fast');d.classList.add('on');
  setTimeout(()=>requestAnimationFrame(()=>{try{fn()}catch(e){console.error(e)}trOut(4)}),250);
}
/* corte a negro y fundido de entrada (después de montar un nivel desde el propio juego) */
function trFlash(){if(trAuto()||TR.on)return;const d=trEl();if(!d)return;d.querySelector('.tt').textContent='';d.classList.add('fast','on');void d.offsetWidth;TR.on=true;trOut(4)}
/* pantalla de carga: se funde cuando el título ya está dibujando */
function loadReveal(){const el=document.getElementById('load');if(!el)return;let n=0;const w=()=>{if(++n<4){requestAnimationFrame(w);return}el.classList.add('out');setTimeout(()=>{el.style.display='none'},600)};requestAnimationFrame(w)}
function loadPhase(t){const el=document.getElementById('lt');if(el&&el.textContent!==t)el.textContent=t}
/* ---------- texto en caché ---------- */
const TXC=new Map(),TXS=new Map();
function txCached(s,font,c,sh,sz){
  const key=font+'|'+c+'|'+(sh?1:0)+'|'+s;let e=TXC.get(key);if(e)return e;
  /* sólo se guarda lo que se ha pedido al menos dos veces (contadores que cambian cada fotograma no) */
  const n=(TXS.get(key)||0)+1;if(n<2){TXS.set(key,n);if(TXS.size>900)TXS.clear();return null}TXS.delete(key);
  const K=GCS,pad=Math.ceil(sz*.25)+2,cv=document.createElement('canvas'),x=cv.getContext('2d');x.font=font;
  const w=Math.ceil(x.measureText(s).width),h=Math.ceil(sz*1.6)+4;cv.width=Math.max(1,Math.ceil((w+pad*2+2)*K));cv.height=Math.max(1,Math.ceil((h+2)*K));
  x.scale(K,K);x.font=font;x.textBaseline='middle';x.textAlign='left';
  if(sh){x.fillStyle='rgba(0,0,0,.6)';x.fillText(s,pad+1.5,h/2+2)}x.fillStyle=c;x.fillText(s,pad,h/2);
  e={c:cv,w,h,pad,dw:cv.width/K,dh:cv.height/K,K};TXC.set(key,e);
  if(TXC.size>220){const k0=TXC.keys().next().value;TXC.delete(k0)}
  return e;
}
function txtFast(s,x,y,sz,c,al,sh,ff){
  const font='bold '+sz+'px '+(ff||FNT);
  ctx.font=font;ctx.textAlign=al||'left';ctx.textBaseline='middle';
  if(typeof c==='string'&&sz<=40){const str=''+s;if(str.length&&str.length<=48){const e=txCached(str,font,c,sh!==false,sz);
    if(e&&e.K===GCS){const a=al||'left',dx=a==='center'?-e.w/2:a==='right'?-e.w:0;ctx.drawImage(e.c,x+dx-e.pad,y-e.h/2,e.dw,e.dh);ctx.fillStyle=c;return}}}
  if(sh!==false){ctx.fillStyle='rgba(0,0,0,.6)';ctx.fillText(s,x+1.5,y+2)}
  ctx.fillStyle=c;ctx.fillText(s,x,y);
}
