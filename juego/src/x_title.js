/* =====================================================================
   PORTADA: intro cinematográfica y menú sobre el valle al atardecer
   ===================================================================== */
function titleK(){return UI.introDone?99:(UI.tk||0)}
function drawTitle(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  if(!GLOK){ctx.fillStyle='#0a0620';ctx.fillRect(0,0,960,540)}
  const k=titleK(),ez=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  if(k>=9.8&&!UI.introDone)UI.introDone=true;
  let g=ctx.createLinearGradient(0,0,560,0);g.addColorStop(0,'rgba(8,5,22,'+(.72*ez((k-8.3)/1))+')');g.addColorStop(1,'rgba(8,5,22,0)');ctx.fillStyle=g;ctx.fillRect(0,0,560,540);
  g=ctx.createLinearGradient(0,380,0,540);g.addColorStop(0,'rgba(5,3,20,0)');g.addColorStop(1,'rgba(5,3,20,.75)');ctx.fillStyle=g;ctx.fillRect(0,380,960,160);
  const bars=70*(1-ez((k-7.8)/1.3));if(bars>1){ctx.fillStyle='#000';ctx.fillRect(0,0,960,bars);ctx.fillRect(0,540-bars,960,bars)}
  const T1='LA SENDA',T2='DEL INGENIERO',t0=7.2;
  ctx.save();ctx.textBaseline='middle';ctx.textAlign='left';
  const drawWord=(w,x,y,sz,col,start,step,ff)=>{ctx.font='bold '+sz+'px '+ff;let cx=x;for(let i=0;i<w.length;i++){const ch=w[i],cw=ctx.measureText(ch).width,a=ez((k-start-i*step)/.35);if(a>0){ctx.globalAlpha=a;const yy=y+(1-a)*-18;ctx.shadowColor='rgba(255,190,80,'+(.6*a)+')';ctx.shadowBlur=22*(2-a);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fillText(ch,cx+2,yy+3);ctx.fillStyle=col;ctx.fillText(ch,cx,yy)}cx+=cw}return cx};
  const e1=drawWord(T1,60,96,70,'#ffd84a',t0,.07,FSER);
  drawWord(T2,64,154,34,'#dfe8ff',t0+.6,.045,FSER);
  ctx.restore();ctx.globalAlpha=1;
  if(k>t0+1.3&&k<t0+2.6){const sx=40+(k-t0-1.3)/1.3*560;ctx.save();ctx.font='bold 70px '+FSER;ctx.globalCompositeOperation='lighter';const sg=ctx.createLinearGradient(sx-60,0,sx+60,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,250,220,.75)');sg.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=sg;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(T1,60,96);ctx.restore()}
  const la=ez((k-t0-1)/.8);if(la>0){ctx.globalAlpha=la;const lw=(e1-60)*la;ctx.strokeStyle='rgba(255,216,74,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(62,182);ctx.lineTo(62+lw,182);ctx.stroke();ctx.fillStyle='#ffd84a';ctx.beginPath();ctx.moveTo(62+lw,176);ctx.lineTo(68+lw,182);ctx.lineTo(62+lw,188);ctx.lineTo(56+lw,182);ctx.fill();ctx.globalAlpha=1}
  const sub='Una aventura hecha con tus metas, tus hábitos y tus fortalezas',n=Math.floor(clamp((k-t0-1.4)*38,0,sub.length));if(n>0)txt(sub.slice(0,n),62,206,14,'#e8ecff','left');
  const fa=ez((k-9)/.8);if(fa>0){ctx.globalAlpha=fa;
    txt('WASD: mover  J: espada  K: escudo (K+J: golpe)  Shift: rodar  Z: fijar  F: salto  I: pesado  1-4: armas  G: Maestro',480,494,12,'#cfd8ff','center');
    txt('Q/E/R: superpoderes  C/V o ratón: cámara  P: pausa  TAB: mapa  O: modo foto  ENTER: hablar  M: sonido',480,512,12,'#cfd8ff','center');
    txt('Mejor puntuación: '+best,944,530,11,'#ffd84a','right');ctx.globalAlpha=1}
  if(!UI.introDone&&k<9.8&&((tt*2)|0)%2)txt('Pulsa cualquier tecla para saltar la intro',944,522,11,'rgba(255,255,255,.65)','right',false);
  const fb=1-ez(k/1.4);if(fb>0){ctx.fillStyle='rgba(0,0,0,'+fb+')';ctx.fillRect(0,0,960,540)}
}
function drawTitleMenu(){
  const k=titleK(),ez=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  if(!UI.introDone){uiBtn('',0,0,960,540,()=>{UI.introDone=true;sfx('select')},{hidden:true});return}
  const s=SV.slot,sl=(1-ez((k-8.9)/.9))*-340,x=64+sl,w=270;
  const pg=ctx.createLinearGradient(0,226,0,470);pg.addColorStop(0,'rgba(20,16,48,.55)');pg.addColorStop(1,'rgba(8,6,24,.7)');rr(x-14,224,w+28,262,16);ctx.fillStyle=pg;ctx.fill();ctx.strokeStyle='rgba(255,216,74,.35)';ctx.lineWidth=1;ctx.stroke();
  uiBtn('NUEVA PARTIDA',x,232,w,32,()=>uiOpen('name'));
  uiBtn('',x,268,w,32,()=>uiGo(loadAndStart,'CARGANDO PARTIDA'),{off:!s,draw:(bx,by,bw,bh)=>{
    txt('CARGAR PARTIDA',bx+bw/2,by+(s?10:16),16,s?'#dfe6ff':'#888','center');
    if(s)txt((s.world?'Capítulos '+(s.prog||0)+'/20':'Nivel '+(s.lvl+1))+' · '+s.score+' pts · '+s.name,bx+bw/2,by+24,9,'#9fb4ff','center');
  }});
  uiBtn('TIENDA Y CASILLERO',x,304,w,32,()=>uiOpen('shop'));
  uiBtn('LOGROS  '+achN()+' / '+ACH.length,x,340,w,32,()=>uiOpen('ach'));
  uiBtn('MANDO Y COOPERATIVO',x,376,w,32,()=>uiOpen('mando'));
  uiBtn('CONFIGURACIÓN',x,412,w,32,()=>uiOpen('settings'));
  uiBtn('MODO ONLINE'+(OL.sala?'  · '+(OL.sala===OL_PUB?'PLAZA':OL.sala.toUpperCase()):''),x,448,w,32,olOpen);
  txt('ORO  '+SV.gold,944,26,18,'#ffe27a','right');
}
