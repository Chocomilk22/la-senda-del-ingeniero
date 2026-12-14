(function(){
  const st=document.getElementById('stage');let on=false,lx=0;
  st.addEventListener('mousedown',e=>{on=state==='play';lx=e.clientX;initAudio()});
  addEventListener('mouseup',()=>{on=false});
  addEventListener('mousemove',e=>{if(on){CY+=(e.clientX-lx)*0.008*SV.opt.cam;lx=e.clientX}});
})();
function fmtT(s){s=Math.floor(s);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
let VIG=null;
function vignette(){
  if(!VIG){VIG=document.createElement('canvas');VIG.width=480;VIG.height=270;const c=VIG.getContext('2d'),g=c.createRadialGradient(240,135,80,240,135,300);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');c.fillStyle=g;c.fillRect(0,0,480,270)}
  ctx.drawImage(VIG,0,0,960,540);
}
function drawFloats2D(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 16px '+FNT;
  for(const e of G.enemies){
    if(e.dead||e.type==='boss'||e.type==='imp')continue;
    if(!(e.hp<e.max||G.p.lock===e))continue;
    const s=proj(e.x/T,1.3,e.y/T);if(!s)continue;
    rr(s[0]-20,s[1]-4,40,8,4);ctx.fillStyle='rgba(0,0,0,.75)';ctx.fill();
    rr(s[0]-18,s[1]-2,36*Math.max(0,e.hp/e.max),4,2);ctx.fillStyle=e.elite?'#ffd84a':'#ff4466';ctx.fill();
  }
  for(const f of G.floats){
    const s=proj(f.x/T,1.3,f.y/T);if(!s)continue;
    const y=s[1]-f.t*45,k=Math.min(1,f.t*8);ctx.globalAlpha=clamp(1.4-f.t,0,1);
    ctx.font='bold '+Math.round(14+4*(1-k)+2)+'px '+FNT;
    ctx.fillStyle='rgba(0,0,0,.7)';ctx.fillText(f.s,s[0]+1.5,y+2);ctx.fillStyle=f.c;ctx.fillText(f.s,s[0],y);
  }
  ctx.globalAlpha=1;
}
function drawScreenFx(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const pp=QL.post&&RT&&RT.ok;
  if(SV.opt.fx&&!pp)vignette();
  if(G.slowT>0){ctx.fillStyle='rgba(70,110,255,'+(pp?.07:.14)+')';ctx.fillRect(0,0,960,540)}
  if(G.p.flash>0){ctx.fillStyle='rgba(255,40,70,'+G.p.flash*0.45+')';ctx.fillRect(0,0,960,540)}
  const b=Math.round(G.bars);
  if(b>0){ctx.fillStyle='#000';ctx.fillRect(0,0,960,b);ctx.fillRect(0,540-b,960,b)}
}
function bar(x,y,w,h,f,c1,c2,bg){rr(x-2,y-2,w+4,h+4,(h+4)/2);ctx.fillStyle='rgba(0,0,0,.7)';ctx.fill();rr(x,y,w,h,h/2);ctx.fillStyle=bg||'rgba(255,255,255,.08)';ctx.fill();if(f>0){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,c1);g.addColorStop(1,c2);rr(x,y,Math.max(h,w*f),h,h/2);ctx.fillStyle=g;ctx.fill()}}
function drawHUD(){
  const p=G.p,L=G.L;
  ctx.setTransform(GCS,0,0,GCS,0,0);
  hudHearts(p);
  txt('ENERGÍA',16,50,11,'#9fe8b0');
  UI.enD=UI.enD==null?p.en:UI.enD+(p.en-UI.enD)*Math.min(1,(UI.dt||.016)*9);bar(16,59,160,9,UI.enD/100,p.en<35?'#ffe27a':'#7dffa0',p.en<35?'#c9a23a':'#2fb85a');
  if(canRech()&&!p.dead){if(p.rech){ctx.globalAlpha=.65+.35*Math.sin(tt*10);txt('RECARGANDO… te expones',184,64,11,'#7dffa0');ctx.globalAlpha=1}else if(p.rechCD>0&&p.rechHit)txt('H bloqueada',184,64,10,'#ff8aa0');else if(p.en<99.5)txt('Mantén H: recargar',184,64,10,p.en<35?'#ffe27a':'#9fb4c8')}
  plusHUD();avHUD();
  const top=L.world?'EL VALLE DE LA SENDA':L.boss?(L.boss==='final'?'JEFE FINAL':'MINI-JEFE'):('CAPÍTULO '+(G.lvl+1));
  txt(G.pvp?'ARENA PvP · TODOS CONTRA TODOS':top+(L.world?'':' · '+L.n.toUpperCase()),480,28,15,G.pvp?'#ff8aa0':'#ffd84a','center');
  if(L.world)txt('CAPÍTULOS '+(G.prog||0)+' / '+LV.length+'   ·   MISIONES '+qDone()+' / '+SQ.length,480,49,13,'#fff','center');
  else if(!L.boss)txt(L.tok.toUpperCase()+' '+G.got+'/'+G.tn+(G.doorOpen?'  →  ¡SALIDA ABIERTA!':''),480,49,13,G.doorOpen?'#7dffb0':'#fff','center');
  txt('PUNTOS '+String(Math.round(G.dispScore)).padStart(7,'0'),944,24,18,'#fff','right');
  const m=mult();
  if(G.streak>=2)txt('RACHA '+G.streak+(m>1?'  x'+m.toFixed(1):''),944,46,13,m>1?'#ffd84a':'#cde','right');
  txt('CAPITAL $'+G.capital+(!L.boss&&!L.world?' / $'+L.meta:''),944,66,12,'#ffd84a','right');
  if(!L.boss&&!L.world)bar(765,75,178,5,clamp(G.capital/L.meta,0,1),'#ffe27a','#c9961a');
  txt('RELOJ '+fmtT(G.time),944,96,12,'#9bb','right');
  const ab=[['Q','INTELIG.',35,G.slowT>0?G.slowT/4:0],['E','CREATIV.',10,p.ecd>0?p.ecd/0.28:0],['R','INNOVAC.',60-6*upLv('innov'),p.rcd>0?p.rcd:0],['F','SALTO',JMPC,p.jcd>0?p.jcd/JMPCD:0]];
  if(false)ab.forEach((a,i)=>{
    const x=16+i*66,y=486,ok=p.en>=a[2];
    rr(x,y,60,44,8);ctx.fillStyle=ok?'rgba(20,28,70,.88)':'rgba(30,20,24,.88)';ctx.fill();ctx.strokeStyle=ok?'rgba(255,216,74,.9)':'#555';ctx.lineWidth=2;ctx.stroke();
    txt(a[0],x+8,y+13,15,ok?'#fff':'#777');txt(a[1],x+6,y+30,9,ok?'#ffe27a':'#777');
    ctx.fillStyle='#3fd86a';ctx.fillRect(x+5,y+38,50*(a[2]/100),2);
    if(a[3]>0){ctx.save();rr(x,y,60,44,8);ctx.clip();ctx.fillStyle='rgba(120,160,255,.45)';ctx.fillRect(x,y,60*clamp(a[3],0,1),44);ctx.restore()}
  });
  if(p.chg>0){const k=clamp(p.chg/CHGT,0,1);bar(430,300,100,6,k,k>=1?'#fff2a0':'#bff0ff',k>=1?'#ffd84a':'#5ab0ff');if(k>=1)txt('¡SUELTA!',480,288,12,'#ffe27a','center')}
  const boss=G.enemies.find(e=>(e.type==='boss'||e.type==='imp')&&!e.dead);
  if(boss&&state==='play'){
    txt(boss.name,480,458,15,'#d8b8ff','center',true,FSER);
    bar(282,472,396,12,boss.hp/boss.max,'#d080ff','#7a2ad6','rgba(60,20,90,.6)');
    if(boss.type==='boss'){
      const w=clamp(boss.noHit/5.5,0,1);txt(boss.meter||'POSTERGACIÓN',480,500,11,w>0.6?'#ff7a9a':'#a99','center');
      bar(381,510,198,6,w,w>0.6?'#ff7a9a':'#a58ac8',w>0.6?'#ff3b5c':'#7a5a9a');
    }
  }
  if(state==='play'){drawObjective();drawBanner()}
  if(G.msg&&G.msg.t>0&&state==='play'&&!EMW.open&&!(G.bubbles&&G.bubbles.length)){const age=(G.msg.d0||G.msg.t)-G.msg.t,ki=Math.min(1,age*5),e=1-Math.pow(1-ki,3),a=Math.min(e,G.msg.t*3),w=Math.min(720,wrapW(G.msg.s)+44)*(.92+.08*e);ctx.save();ctx.globalAlpha=a;ctx.translate(0,(1-e)*-10);rr(480-w/2,106,w,32,10);ctx.fillStyle='rgba(10,8,30,.82)';ctx.fill();ctx.strokeStyle='rgba(255,216,74,.85)';ctx.lineWidth=1.5;ctx.stroke();txt(G.msg.s,480,122,15,'#fff','center');ctx.restore()}
  if(state==='play')drawBubbles();
  if(L.world&&(state==='play'||state==='map'))drawWorldHUD();
  if(G.lvl===0&&G.time<20&&state==='play'&&!tchVisible()&&!padOn()&&!EMW.open){
    const l=['WASD: mover · Shift/L: rodar en bola (quieto = atrás)','J/Espacio: espada (combo x3) · mantén J: carga giratoria','K: escudo (gira con WASD) · K+J: golpe de escudo','Z (mantén): fijar objetivo · F: salto de ataque','Q: Inteligencia · E: Creatividad · R: Innovación','I: ataque pesado · 1-4: armas · T: lanzar/recuperar hacha','G: Golpe Maestro (con la furia llena) · O: modo foto','C/V o ratón: cámara · TAB: mapa · ENTER: hablar/entrar','U: inventario · X: objeto rápido · Y: gestos · nada en lagos',...(OL.sala?['B: combo de equipo (online, con la SINCRONÍA llena)']:[])];
    rr(552,352,392,176,10);ctx.fillStyle='rgba(10,8,30,.55)';ctx.fill();
    l.forEach((s,i)=>txt(s,564,368+i*18,11.5,'#dfe6ff'));
  }
}
function wrapW(s){ctx.font='bold 15px '+FNT;return ctx.measureText(s).width}
function drawClear(){
  const L=G.L,nx=LV[G.lvl+1];G.clearT=(G.clearT||0)+1/60;
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.fillStyle='rgba(5,3,20,.72)';ctx.fillRect(0,0,960,540);
  panel(70,54,820,438);
  txt('LA SENDA DE '+NAME,480,86,15,'#bcd4ff','center',true,FSER);
  txt(L.boss?'¡MINI-JEFE DERROTADO!':'¡CAPÍTULO '+(G.lvl+1)+' COMPLETADO!',480,116,28,'#ffd84a','center',true,FSER);
  drawStoryMap(96,136,768,120,G.lvl,Math.max(0,G.clearT-.6)/1.6);
  const lines=wrap('"'+L.done+'"',640,17,FSER);lines.forEach((l,i)=>txt(l,480,282+i*22,17,'#ffe9a0','center',true,FSER));
  if(nx)txt('Siguiente: '+nx.sub+' — '+nx.n,480,282+lines.length*22+6,13,'#9fd8ff','center');
  txt('Tiempo '+fmtT(G.time)+' (+'+G.clearBonus+')   ·   Puntos '+G.score+'   ·   Capital $'+G.capital,480,362,14,'#dfe6ff','center');
  if(L.heart)txt('+1 CORAZÓN CONTENEDOR · vida completa',480,386,14,'#ff7a9a','center');
  uiBtn(ptOn()&&PT.cr?'ESPERANDO…':'CONTINUAR  [ENTER]',250,420,230,40,ptContinue);uiBtn('TIENDA  [B]',490,420,220,40,()=>uiOpen('shop'));
}
function drawOver(){
  const h=HAB[G.overKind]||HAB.evasion,a=clamp((G.overT-.6)/1.2,0,1);
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.fillStyle='rgba(40,0,10,'+0.82*a+')';ctx.fillRect(0,0,960,540);
  if(a<1)return;
  txt('GAME OVER',480,92,56,'#ff3b5c','center',true,FSER);
  panel(120,148,720,292,'rgba(26,6,14,.93)');
  txt('TE DERROTÓ: '+h.t,480,188,21,'#ffd84a','center');
  wrap(h.d,640,16).forEach((s,i)=>txt(s,480,232+i*22,16,'#fff','center'));
  wrap(h.a,640,14).forEach((s,i)=>txt(s,480,322+i*20,14,'#9fe8b0','center'));
  txt((G.L.world?'Caíste en: El Valle de la Senda':'Caíste en: Capítulo '+(G.lvl+1)+' · '+G.L.n)+' · Puntos '+G.score,480,410,12,'#bbb','center');
  uiBtn('REINTENTAR  [ENTER]',130,452,260,40,retry);uiBtn('MENÚ  [T]',400,452,170,40,toTitle);uiBtn('TIENDA  [B]',580,452,250,40,()=>uiOpen('shop'));
}
function drawVictory(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const g=ctx.createLinearGradient(0,0,0,540);g.addColorStop(0,'#140c46');g.addColorStop(.6,'#8a3a7a');g.addColorStop(1,'#ffb060');
  ctx.fillStyle=g;ctx.fillRect(0,0,960,540);
  const sg=ctx.createRadialGradient(480,470,10,480,470,260);sg.addColorStop(0,'rgba(255,240,180,.9)');sg.addColorStop(.3,'rgba(255,200,120,.35)');sg.addColorStop(1,'rgba(255,160,90,0)');ctx.fillStyle=sg;ctx.fillRect(0,200,960,340);
  ctx.fillStyle='#ffe9a0';ctx.beginPath();ctx.arc(480,470,66+Math.sin(tt)*3,0,PI*2);ctx.fill();
  ctx.fillStyle='#2a1440';ctx.beginPath();ctx.moveTo(0,540);ctx.lineTo(0,470);ctx.bezierCurveTo(80,430,140,420,220,450);ctx.bezierCurveTo(300,480,380,420,480,432);ctx.bezierCurveTo(580,444,640,500,720,470);ctx.bezierCurveTo(800,440,880,430,960,470);ctx.lineTo(960,540);ctx.fill();
  for(let b=0;b<6;b++){
    const per=2.4,tm=tt+b*0.9,ph=(tm%per)/per,seed=Math.floor(tm/per)*7+b;
    const cx=(Math.sin(seed*12.9)*.5+.5)*820+70,cy=(Math.sin(seed*78.2)*.5+.5)*160+40;
    for(let k=0;k<22;k++){const an=k/22*PI*2,r=ph*95;ctx.globalAlpha=1-ph;ctx.fillStyle=k%2?'#ffd84a':'#ff7ac8';ctx.beginPath();ctx.arc(cx+Math.cos(an)*r,cy+Math.sin(an)*r+ph*ph*30,2,0,PI*2);ctx.fill()}
  }
  ctx.globalAlpha=1;
  txt('¡LO LOGRASTE, '+NAME+'!',480,58,36,'#fff','center',true,FSER);
  txt('Ingeniero en sistemas · Líder · Emprendedor · Inversor · Dueño de tu futuro',480,98,15,'#ffe9a0','center');
  txt('Esto es lo que realmente quieres vivir:',480,146,16,'#fff','center');
  const n=clamp(Math.floor((G.vt-1)/0.9)+1,0,WIN.length);
  for(let i=0;i<n;i++)txt('★ '+WIN[i],480,186+i*32,i===WIN.length-1?19:21,i===WIN.length-1?'#ffd84a':'#fff','center');
  if(G.vt>6.5){
    txt('Puntos: '+G.score+'   ·   Capital final: $'+G.capital+'   ·   Mejor: '+best,480,398,15,'#fff','center');
    txt('Cada hábito que venciste fue un paso. Sigue avanzando: el miedo se hace pequeño cuando actúas.',480,428,13,'#ffe9a0','center');
    txt('ENTER: volver al título',480,468,16,'#7dffb0','center');
  }
}
function titlePanel(){
  if(UI.panel==='name')drawName();
  else if(UI.panel==='dif')drawDif();
  else if(UI.panel==='settings')drawSettings();
  else if(UI.panel==='ach'){dim();drawAch()}
  else if(UI.panel==='firma')drawFirma();
  else if(UI.panel==='mando')drawMando();
  else if(UI.panel==='online')drawOnline();
  else if(UI.panel==='party')drawParty();
  else if(UI.panel==='oslots')drawOSlots();
  else if(UI.panel==='studio')drawStudio();
  else{drawTitleMenu();if(UI.introDone)drawSignBadge()}
}
/* ---------- transiciones de interfaz: cada pantalla entra con fundido y escala, y sale con fundido cruzado ---------- */
const OV={a:null,ax:null,p:null,px:null,key:null,t:0,pt:-1,soft:false,pIn:false};
function ovCanvas(){
  if(!OV.a){OV.a=document.createElement('canvas');OV.ax=OV.a.getContext('2d');OV.p=document.createElement('canvas');OV.px=OV.p.getContext('2d')}
  for(const c of [OV.a,OV.p])if(c.width!==cv.width||c.height!==cv.height){c.width=cv.width;c.height=cv.height}
}
function ovRun(fn,key){
  const now=UI.lastNow||performance.now()/1000;if(!fn)key=null;
  if(key!==OV.key){
    ovCanvas();const base=k=>k?k.split('#')[0]:null;
    OV.soft=!!(OV.key&&key&&base(OV.key)===base(key));
    if(OV.key&&!OV.soft){OV.px.setTransform(1,0,0,1,0,0);OV.px.clearRect(0,0,OV.p.width,OV.p.height);OV.px.drawImage(OV.a,0,0);OV.pt=now;OV.pIn=!!key}else if(!OV.soft)OV.pt=-1;
    OV.key=key;OV.t=now;UI.sk=[];
  }
  const inK=key?Math.min(1,(now-OV.t)/(OV.soft?.2:.32)):0,outK=OV.pt>=0?Math.min(1,(now-OV.pt)/(OV.pIn?.26:.24)):1;
  if(!key&&outK>=1)return;
  ovCanvas();
  if(key){const X=OV.ax;X.setTransform(GCS,0,0,GCS,0,0);X.clearRect(0,0,960,540);X.globalAlpha=1;ctx=X;try{fn()}finally{ctx=MAINCTX}}
  const W=cv.width,H=cv.height,M=MAINCTX;M.save();M.setTransform(1,0,0,1,0,0);
  if(OV.pt>=0&&outK<1){const e=1-outK;if(key){M.globalAlpha=e*e*(3-2*e);M.drawImage(OV.p,0,0)}else{const sy=Math.max(.02,e*e*(3-2*e)),hh=H*sy;M.globalAlpha=Math.min(1,e*1.5);M.drawImage(OV.p,0,(H-hh)/2-0,W,hh);M.globalAlpha=e;M.fillStyle='#bff4ff';M.fillRect(0,H/2-GCS,W,2*GCS)}}
  if(key){const e=1-Math.pow(1-inK,3);
    if(OV.soft){M.globalAlpha=e;M.setTransform(1,0,0,1,(1-e)*24*GCS,0);M.drawImage(OV.a,0,0)}
    else{const hh=H*Math.min(1,e*1.15),y0=(H-hh)/2;M.save();M.beginPath();M.rect(0,y0,W,hh);M.clip();M.globalAlpha=Math.min(1,e*1.6);
      if(inK<.35){for(let b=0;b<6;b++){const sy=H*b/6,sh=H/6,dx=(Math.random()-.5)*(1-inK/.35)*30*GCS;M.drawImage(OV.a,0,sy,W,sh,dx,sy,W,sh)}}else M.drawImage(OV.a,0,0);M.restore();
      if(inK<1){M.globalAlpha=(1-inK)*.9;M.fillStyle='#bff4ff';M.fillRect(0,y0-1.5*GCS,W,2*GCS);M.fillRect(0,y0+hh-.5*GCS,W,2*GCS)}}}
  M.restore();
}
/* corazones con latido al ganar o perder vida */
function hudHearts(p){
  const n=G.maxhp/2;UI.hpP=UI.hpP==null?p.hp:UI.hpP;UI.hpT=Math.max(0,(UI.hpT||0)-(UI.dt||.016));
  if(p.hp!==UI.hpP){UI.hpI=Math.floor(Math.max(0,Math.min(p.hp,UI.hpP)-.01)/2);UI.hpUp=p.hp>UI.hpP;UI.hpT=.45;UI.hpP=p.hp}
  if(n!==UI.hN){if(UI.hN!=null&&n>UI.hN){UI.hpI=n-1;UI.hpUp=true;UI.hpT=.6}UI.hN=n}
  for(let i=0;i<n;i++){const x=16+i*25,y=14,f=clamp((p.hp-i*2)/2,0,1);let s=1;
    if(UI.hpT>0&&(i===UI.hpI||(UI.hpUp&&Math.abs(i-UI.hpI)<=1))){const k=1-UI.hpT/.45;s=1+Math.sin(clamp(k,0,1)*PI)*(i===UI.hpI?.38:.14)*(UI.hpUp?1:.8)}
    if(f<.5&&p.hp>0&&p.hp<=2&&i===0)s*=1+.08*Math.sin(tt*9);
    if(s!==1){ctx.save();ctx.translate(x+9,y+8);ctx.scale(s,s);ctx.translate(-x-9,-y-8);heart(x,y,f);ctx.restore()}else heart(x,y,f)}
}
function render(){
  ctx=MAINCTX;const nowS=performance.now()/1000;UI.dt=Math.min(.1,nowS-(UI.lastNow||nowS));UI.lastNow=nowS;
  ctx.setTransform(GCS,0,0,GCS,0,0);ctx.clearRect(0,0,960,540);
  UI.btns=[];
  if(state==='title'){
    if(NEON.on&&!UI.panel){neonBg(true);drawNeonIntro();if(NEON.on){uiToastDraw();return}}
    neonBg(false);
    if(GLOK){if(UI.panel==='shop')drawShopScene3D();else drawTitle3D()}
    if(UI.panel==='shop')ovRun(drawShop,'shop|');
    else{drawTitle();ovRun(titlePanel,'title|'+(UI.panel||'')+(UI.introDone?'':'~'))}
    netAfter();ptDraw();uiToastDraw();return;
  }
  neonBg(false);
  if(state==='victory'){drawVictory();return}
  if(!GLOK){ctx.fillStyle='#10081f';ctx.fillRect(0,0,960,540);txt('Tu navegador no pudo iniciar WebGL.',480,250,22,'#ff7a9a','center');txt('Prueba con Chrome, Edge o Firefox actualizados.',480,290,16,'#fff','center');return}
  if(UI.panel==='shop'&&state!=='play'&&state!=='cine'){drawShopScene3D();ovRun(drawShop,'shop|');uiToastDraw();return}
  const m3=state==='map'&&map3dOk();if(state!=='map')MAP3.open=false;
  if(m3)drawMap3D();else drawWorld3D();
  if(state==='cine'){drawScreenFx();drawCine();ptDraw();uiToastDraw();return}
  if(state==='photo'){drawPhoto();uiToastDraw();return}
  if(!m3){drawFloats2D();drawScreenFx();drawHUD()}
  if(state==='play')hudBtns();
  const ovf={map:m3?drawMap3DUI:drawMapScreen,clear:drawClear,over:drawOver,pause:drawPause}[state]||null;
  ovRun(ovf,state+'|'+(UI.panel||'')+'#'+(UI.panel==='inv'?UI.avTab|0:''));
  ptDraw();uiToastDraw();
}

/* ============================ PROGRESO, TIENDA Y OPCIONES ============================ */
const SKINS={
 azul:{n:'Clásico',d:'Armadura azul de ingeniero, escudo con engranaje.',tun:'#2f6fdb',arm:'#3a78e0',cloth:'#22304a',acc:'#ff9a2e',metal:'#b8c2d0',visor:'#0e1622',cost:0,sw:'steel',sh:{f1:'#2f6fdb',f2:'#e8e0cc',trim:'#d9b54a',em:'gear',ec:'#ffffff'}},
 rojo:{n:'Carmesí',d:'Armadura roja, capa carmesí y escudo de llama.',tun:'#c0392b',arm:'#c8402e',cloth:'#3a1a18',acc:'#ffd84a',metal:'#d8c8a0',visor:'#1a0a08',cost:300,cape:'#8a1a1a',ctrim:'#ffd84a',sw:'gold',sh:{f1:'#a82a20',f2:'#2a1010',trim:'#ffd84a',em:'flame',ec:'#ffd84a'}},
 bosque:{n:'Guardabosque',d:'Verde bosque con capa de cazador.',tun:'#2e9e4a',arm:'#4a8a3a',cloth:'#3a2a18',acc:'#f0e0a0',metal:'#a89878',visor:'#101a0c',cost:300,cape:'#2e4a22',ctrim:'#c8a860',sw:'steel',sh:{f1:'#3a6a2a',f2:'#6a4a28',trim:'#c8a860',em:'leaf',ec:'#f0e0a0'}},
 sombra:{n:'Sombra',d:'Negro absoluto, visor y runas rojas.',tun:'#26263a',arm:'#22222c',cloth:'#141418',acc:'#ff3b5c',metal:'#4a4a58',visor:'#2a0008',glow:'#ff2a4a',cost:500,em:.6,cape:'#121218',ctrim:'#ff3b5c',sw:'obsidian',sh:{f1:'#18181e',f2:'#2a1018',trim:'#ff3b5c',em:'moon',ec:'#ff3b5c'}},
 neon:{n:'Neón Dev',d:'Líneas de energía y visor luminoso de programador.',tun:'#12302c',arm:'#16302e',cloth:'#0a1414',acc:'#2cf2a3',metal:'#3a5a58',visor:'#04221a',glow:'#2cf2a3',cost:650,em:1,hat:'visor',sw:'neon',sh:{f1:'#0c1c1a',f2:'#102a26',trim:'#2cf2a3',em:'circuit',ec:'#2cf2a3'}},
 oro:{n:'Inversionista',d:'Armadura dorada, corona y capa púrpura.',tun:'#e8c04a',arm:'#e8b840',cloth:'#2a1a40',acc:'#7a3ad0',metal:'#fff0b0',visor:'#1a1020',gloss:.75,cost:900,em:.2,hat:'crown',cape:'#3a1a5a',ctrim:'#ffd84a',sw:'gold',sh:{f1:'#e8c04a',f2:'#3a1a5a',trim:'#fff0a0',em:'coin',ec:'#3a1a5a'}},
 astral:{n:'Ingeniero Estelar',d:'Aureola, capa de galaxia y espada de cristal.',tun:'#6a3acf',arm:'#5a3ac0',cloth:'#1a1040',acc:'#7dffea',metal:'#c8c0ff',visor:'#0a1830',glow:'#7dffea',cost:1200,em:.7,hat:'halo',trail:1,cape:'galaxy',ctrim:'#7dffea',sw:'crystal',sh:{f1:'#1a1050',f2:'#3a2a90',trim:'#7dffea',em:'star',ec:'#7dffea'}},
 hacker:{n:'Hacker Ético',d:'Recompensa de misión: «Bugs en el bosque».',tun:'#1a2a20',arm:'#1c2a22',cloth:'#0a120c',acc:'#3cff7a',metal:'#2a4a32',visor:'#022a0c',glow:'#3cff7a',cost:0,quest:'Bugs en el bosque',em:.9,hat:'visor',sw:'neon',swc:'#3cff7a',sh:{f1:'#0a140c',f2:'#122a18',trim:'#3cff7a',em:'code',ec:'#3cff7a'}},
 aurora:{n:'Aurora',d:'Recompensa de misión: «Silenciar la duda».',tun:'#e8f4f8',arm:'#e6f2f6',cloth:'#2a6a7a',acc:'#7affd8',metal:'#bfe8f0',visor:'#0a3040',glow:'#7affd8',cost:0,quest:'Silenciar la duda',em:.5,cape:'aurora',ctrim:'#7affd8',sw:'crystal',swc:'#7affd8',sh:{f1:'#dff2f6',f2:'#2a7a8a',trim:'#7affd8',em:'wave',ec:'#2a7a8a'}},
 brasa:{n:'Guardiana de Brasas',d:'Armadura de pizarra con circuitos de brasa, visor de brasa y capa de viaje.',tun:'#2a2622',arm:'#2c2824',cloth:'#3a2418',acc:'#ff7a2a',metal:'#5a4a3e',visor:'#1a0a04',glow:'#ff6a1a',em:.85,cost:600,hat:'visor',cape:'#3a2418',ctrim:'#ff7a2a',sw:'obsidian',swc:'#ff8a3a',sh:{f1:'#24201c',f2:'#3a2418',trim:'#ff7a2a',em:'circuit',ec:'#ff7a2a'}},
 musgo:{n:'Exploradora del Bosque',d:'Piedra y musgo con runas cian que se encienden.',tun:'#4a5a3a',arm:'#4e5e3c',cloth:'#2a3a22',acc:'#7fe8ff',metal:'#8a8a78',visor:'#0a1a14',glow:'#5ae8ff',em:.7,cost:550,cape:'#2e4a26',ctrim:'#7fe8ff',sw:'crystal',swc:'#7fe8ff',sh:{f1:'#3a4a2e',f2:'#6a6a58',trim:'#7fe8ff',em:'leaf',ec:'#7fe8ff'}},
 ruinas:{n:'Arquitecta de las Ruinas',d:'Marfil antiguo con glifos ámbar del Sistema Antiguo.',tun:'#d8ceb4',arm:'#d6ccb0',cloth:'#5a3a24',acc:'#ffb84a',metal:'#e8dcc0',visor:'#2a1a0a',glow:'#ffb84a',em:.6,cost:750,cape:'#6a4a2a',ctrim:'#ffb84a',sw:'gold',swc:'#ffe2a0',sh:{f1:'#d8ceb4',f2:'#6a4a2a',trim:'#ffb84a',em:'gear',ec:'#6a4a2a'}},
 eterno:{n:'Guardián de la Senda',d:'El protagonista: casco perla con engranaje dorado, túnica negra y blanca y fragmentos de energía.',eter:1,tun:'#dcdce6',arm:'#e2e2ea',cloth:'#141218',acc:'#ffc84a',dark:'#0c0b10',metal:'#d6a648',visor:'#0c0b10',glow:'#ffc23a',em:.55,gloss:.4,cost:0,sw:'gold',sh:{f1:'#141218',f2:'#e6e6ee',trim:'#ffc84a',em:'gear',ec:'#ffc84a'}},
 leyenda:{n:'Leyenda',d:'Recompensa de misión: «El cofre del legado».',tun:'#f4ead2',arm:'#f2e6c8',cloth:'#6a1a28',acc:'#ffd84a',metal:'#ffe9a0',visor:'#2a1a08',glow:'#ffd84a',gloss:.6,cost:0,quest:'El cofre del legado',em:.5,hat:'halo',cape:'#c02040',ctrim:'#ffd84a',sw:'gold',swc:'#fff2a0',sh:{f1:'#f4ead2',f2:'#c02040',trim:'#ffd84a',em:'sun',ec:'#ffd84a'}}
};
const UPS=[
 {id:'vida',n:'Corazón extra',d:'+1 corazón de vida máxima',max:5,cost:[200,350,550,800,1100]},
 {id:'filo',n:'Espada afilada',d:'+25% de daño de espada',max:5,cost:[150,260,420,650,950]},
 {id:'energia',n:'Mente rápida',d:'Recuperas energía más rápido',max:5,cost:[120,220,360,540,780]},
 {id:'vel',n:'Botas veloces',d:'+5% de velocidad al caminar',max:4,cost:[150,300,500,800]},
 {id:'innov',n:'Chispa creativa',d:'La Innovación (R) cuesta menos',max:4,cost:[180,320,520,780]}
];
const SVK='senda_3d_v3';
let SV={gold:0,skins:['azul','eterno'],skin:'eterno',up:{vida:0,filo:0,energia:0,vel:0,innov:0},opt:{mus:.7,sfx:.9,cam:1,fx:true,shake:true,q:'auto',camMode:'cine'},slot:null,oslots:[]};
function loadSV(){
  try{
    let raw=localStorage.getItem(SVK),old=false;if(!raw){raw=localStorage.getItem('senda_3d_v2');old=!!raw}
    const s=JSON.parse(raw||'null');if(!s)return;if(old)s.slot=null;
    SV.gold=Math.max(0,+s.gold||0);
    if(Array.isArray(s.skins))SV.skins=s.skins.filter(k=>SKINS[k]);
    if(!SV.skins.includes('azul'))SV.skins.unshift('azul');
    SV.skin=(SKINS[s.skin]&&SV.skins.includes(s.skin))?s.skin:'azul';
    Object.assign(SV.up,s.up||{});Object.assign(SV.opt,s.opt||{});
    SV.slot=(s.slot&&typeof s.slot.lvl==='number'&&LV[s.slot.lvl])?s.slot:null;
    for(const k of ['ach','st','wpn','coop','padMap','vozHeroe'])if(s[k]!=null)SV[k]=s[k];
    SV.oslots=Array.isArray(s.oslots)?s.oslots.filter(o=>o&&typeof o==='object'&&typeof o.gid==='string'&&typeof o.prog==='number'&&typeof o.lvl==='number'&&LV[o.lvl]).slice(0,5):[];
    /* el Guardián de la Senda es el protagonista: se añade y se equipa una vez */
    if(!SV.skins.includes('eterno'))SV.skins.push('eterno');if(!s.eterMig){SV.skin='eterno';SV.eterMig=1}else SV.eterMig=1;
  }catch(e){}
}
function saveSV(){try{localStorage.setItem(SVK,JSON.stringify(SV))}catch(e){}}
loadSV();fit();
initRender();if(GLOK){hwApply();applyQuality()}
const upLv=id=>SV.up[id]|0;
function earn(n){SV.gold+=Math.round(n*(blessK('curio')?1.5:1))}
function buyUp(u){
  const l=upLv(u.id);if(l>=u.max)return 'max';
  const c=u.cost[l];if(SV.gold<c)return 'poco';
  SV.gold-=c;SV.up[u.id]=l+1;
  if(u.id==='vida'&&G){G.maxhp+=2;G.hp+=2;if(G.p&&!G.p.dead)G.p.hp=Math.min(G.maxhp,G.p.hp+2)}
  saveSV();return 'ok';
}
function buySkin(k){
  const s=SKINS[k];if(SV.skins.includes(k)){SV.skin=k;saveSV();return 'equip'}
  if(s.quest)return 'quest';
  if(SV.gold<s.cost)return 'poco';
  SV.gold-=s.cost;SV.skins.push(k);SV.skin=k;saveSV();return 'ok';
}
function saveGame(){
  if(!G)return false;
  if(ptOn()||G.grp)return ptSave();
  SV.slot=slotData();
  saveSV();return true;
}
function slotData(){
  return {dif:DIF,lvl:G.lvl,score:G.L.world?G.score:G.lvScore,capital:G.L.world?G.capital:G.lvCap,hc:G.hc||0,hp:G.L.world?G.p.hp:G.hp,name:NAME,t:Date.now(),world:true,prog:G.prog||0,done:G.done||[],qs:G.qs||{},wpos:G.wpos||null,tod:G.tod==null?.1:G.tod,reg:G.regSeen||{},av:G.av||null,ev:G.ev||{},wv:3,wsc:WSC};
}
function loadGame(){
  const s=SV.slot;if(!s)return false;
  gFromSlot(s);
  enterWorld(s.wpos?{}:{at:Math.min(G.prog,LV.length-1)});return true;
}
function gFromSlot(s){
  if(s.wpos){const from=s.wsc||(s.wv===2?1.4:1);if(from!==WSC){s.wpos={x:s.wpos.x*WSC/from,y:s.wpos.y*WSC/from};s.wsc=WSC;s.wv=3}}
  NAME=s.name||NAME;setDif(s.dif||'normal');
  G={lvl:s.lvl,score:s.score,capital:s.capital,hc:s.hc||0,maxhp:12,hp:s.hp||99,dispScore:s.score,vt:0,lvScore:s.score,lvCap:s.capital,
    prog:s.world?s.prog:s.lvl,done:s.world?(s.done||[]):Array.from({length:s.lvl},()=>true),qs:s.qs||{},wpos:s.wpos||null,tod:s.tod==null?.1:s.tod,regSeen:s.reg||{},av:s.av||null,ev:s.ev||{}};
}
function applyVol(){
  if(!A.ctx)return;
  A.mus.gain.value=SV.opt.mus*0.7;A.sfx.gain.value=SV.opt.sfx*0.9;
}
function skinFx(){
  const k=SKINS[SV.skin];
  if(k&&k.trail&&G.p.moving&&Math.random()<.6)part(G.p.x,G.p.y,Math.random()<.5?'#7dffea':'#ffe27a',24);
}
/* "FAHHH": imitación sintetizada (voz con formantes), no es el audio original del meme */
const FAHH_K=0.5;
function fahh(c,t,d){
  const out=c.createGain();out.gain.value=FAHH_K;out.connect(d);
  nz(t,0.14,0.5,out,5200,2600);
  const o=c.createOscillator();o.type='sawtooth';
  o.frequency.setValueAtTime(300,t+0.06);
  o.frequency.exponentialRampToValueAtTime(470,t+0.28);
  o.frequency.exponentialRampToValueAtTime(380,t+1.3);
  const lfo=c.createOscillator(),lg=c.createGain();lfo.frequency.value=5.5;lg.gain.value=9;lfo.connect(lg);lg.connect(o.frequency);
  const g=c.createGain();
  g.gain.setValueAtTime(0.0001,t+0.05);g.gain.linearRampToValueAtTime(1,t+0.14);
  g.gain.setValueAtTime(1,t+0.85);g.gain.exponentialRampToValueAtTime(0.0001,t+1.35);
  o.connect(g);
  for(const F of [[800,6,2.4],[1200,8,1.6],[2800,10,.9]]){
    const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=F[0];b.Q.value=F[1];
    const bg=c.createGain();bg.gain.value=F[2];g.connect(b);b.connect(bg);bg.connect(out);
  }
  o.start(t+0.05);lfo.start(t+0.05);o.stop(t+1.4);lfo.stop(t+1.4);
}

/* ============================ INTERFAZ: BOTONES Y MENÚS ============================ */
const UI={panel:null,btns:[],sel:0,mx:-1,my:-1,tab:0,msg:'',msgT:0,prev:'azul'};
function uiOpen(p){UI.panel=p;UI.sel=0;UI.tab=0;UI.prev=SV.skin;sfx('select')}
function uiToast(s,t){if(UI.msg!==s||UI.msgT<=0)UI.msgA=0;UI.msg=s;UI.msgT=t||2.4}
function uiBtn(label,x,y,w,h,fn,o){
  o=o||{};const i=UI.btns.length,sel=!o.off&&UI.sel===i;
  UI.btns.push({x,y,w,h,fn,adj:o.adj,off:!!o.off});
  if(o.hidden)return sel;
  const sk=UI.sk||(UI.sk=[]);sk[i]=(sk[i]||0)+((sel?1:0)-(sk[i]||0))*Math.min(1,(UI.dt||.016)*15);const s=sk[i];
  const age=(UI.lastNow||0)-(OV.t||0),ek=OV.key?clamp((age-Math.min(i,14)*.026)/.28,0,1):1,e=1-Math.pow(1-ek,3);
  ctx.save();if(e<1){ctx.globalAlpha*=e;ctx.translate(-(1-e)*46,0)}
  const cc=Math.min(10,h*.32),mx=(a,b)=>a+(b-a)*s;ctx.translate(s*4,0);
  chPath(x,y,w,h,cc);
  if(o.off)ctx.fillStyle='rgba(30,32,40,.75)';else{const g=ctx.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'rgba('+(mx(10,30)|0)+','+(mx(16,120)|0)+','+(mx(34,190)|0)+','+mx(.82,.95)+')');g.addColorStop(1,'rgba('+(mx(8,70)|0)+','+(mx(12,40)|0)+','+(mx(28,150)|0)+','+mx(.82,.92)+')');ctx.fillStyle=g}
  ctx.fill();chPath(x,y,w,h,cc);ctx.strokeStyle=o.off?'#444':'rgba(90,216,255,'+(.32+.6*s)+')';ctx.lineWidth=1.2+s;ctx.stroke();
  if(!o.off&&s>.02){ctx.save();chPath(x,y,w,h,cc);ctx.clip();ctx.fillStyle='rgba(255,179,71,'+s+')';ctx.fillRect(x,y,4*s,h);
    const sx=x-60+(((UI.lastNow||0)*.7)%1.4)*(w+120)/1.0,sg=ctx.createLinearGradient(sx,0,sx+70,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(255,255,255,'+(.16*s)+')');sg.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=sg;ctx.fillRect(x,y,w,h);ctx.restore();
    ctx.fillStyle='rgba(255,179,71,'+s+')';ctx.beginPath();ctx.moveTo(x-12+s*4,y+h/2-5);ctx.lineTo(x-4+s*4,y+h/2);ctx.lineTo(x-12+s*4,y+h/2+5);ctx.fill()}
  if(o.draw)o.draw(x,y,w,h,sel);
  else if(label)txt(label,x+w/2,y+h/2+1,o.sz||16,o.off?'#888':s>.5?'#fff':'#dfe6ff','center');
  ctx.restore();
  return sel;
}
function uiHit(){
  for(let i=UI.btns.length-1;i>=0;i--){const b=UI.btns[i];if(!b.off&&UI.mx>=b.x&&UI.mx<=b.x+b.w&&UI.my>=b.y&&UI.my<=b.y+b.h)return i}
  return -1;
}
function uiPos(e){const r=document.getElementById('stage').getBoundingClientRect();UI.mx=(e.clientX-r.left)/r.width*960;UI.my=(e.clientY-r.top)/r.height*540}
(function(){
  const st=document.getElementById('stage');
  st.addEventListener('mousemove',e=>{
    uiPos(e);const i=uiHit();if(i>=0)UI.sel=i;
    st.style.cursor=i>=0?'pointer':(state==='play'?'grab':'default');
  });
  st.addEventListener('click',e=>{
    initAudio();uiPos(e);const i=uiHit();
    if(i>=0){const b=UI.btns[i];UI.sel=i;sfx('select');if(b.fn)b.fn()}
  });
})();
function uiKeys(){
  const n=UI.btns.length;if(!n)return;
  const ok=i=>!UI.btns[i].off;
  UI.sel=clamp(UI.sel,0,n-1);
  const mv=d=>{for(let k=1;k<=n;k++){const j=(UI.sel+d*k+n*k)%n;if(ok(j)){UI.sel=j;sfx('select');return}}};
  if(pr('ArrowDown','KeyS'))mv(1);
  if(pr('ArrowUp','KeyW'))mv(-1);
  const b=UI.btns[UI.sel];
  if(b&&b.adj){if(pr('ArrowLeft','KeyA')){b.adj(-1);sfx('select')}if(pr('ArrowRight','KeyD')){b.adj(1);sfx('select')}}
  if(b&&!b.off&&pr('Enter','Space')){sfx('select');if(b.fn)b.fn()}
}
function uiBack(){
  if(UI.panel)uiOpen(null);
  else if(state==='pause')state='play';
}
function uiUpdate(){
  if(state==='title'&&NEON.on&&!UI.panel){netInput();return}
  if(state==='title'&&!UI.panel&&!UI.introDone){for(const kk in press)if(press[kk]){UI.introDone=true;sfx('select');for(const k3 in press)press[k3]=false;return}}
  if(UI.panel==='name'){
    if(pr('Enter')&&NAME.trim())startNew();
    if(pr('Escape'))uiOpen(null);
    return;
  }
  if(UI.cal){if(pr('Escape')){UI.cal=null;sfx('select')}return}
  if(UI.remap){if(pr('Escape')){UI.remap=null;sfx('select')}return}
  if(UI.panel==='dif'&&pr('Escape')){uiOpen('name');return}
  if(pr('Escape')||(pr('KeyP')&&state==='pause')){uiBack();return}
  if(UI.panel==='shop'){
    if(pr('KeyQ')){UI.tab=(UI.tab+2)%3;UI.sel=3;sfx('select')}
    if(pr('KeyE')){UI.tab=(UI.tab+1)%3;UI.sel=3;sfx('select')}
  }
  uiKeys();
}
function startNew(){NAME=NAME.trim()||'INGENIERO';uiOpen('dif');UI.sel=Math.max(0,DIFK.indexOf((SV.opt&&SV.opt.dif)||'normal'))}
function startWithDif(k){setDif(k);SV.opt.dif=k;saveSV();UI.panel=null;sfx('select');newGame()}
function drawDif(){
  dim();panel(170,64,620,412);
  txt('ELIGE LA DIFICULTAD',480,100,24,'#ffd84a','center',true,FSER);
  DIFK.forEach((k,i)=>{const d=DIFS[k];
    uiBtn('',200,122+i*72,560,64,()=>uiGo(()=>startWithDif(k),'PREPARANDO TU AVENTURA'),{draw:(x,y,w,h,sel)=>{
      txt(d.n,x+16,y+22,19,d.c,'left',true);
      const words=d.d.split(' ');let l1='',l2='';for(const wd of words){if((l1+' '+wd).length<=62&&!l2)l1+=(l1?' ':'')+wd;else l2+=(l2?' ':'')+wd}
      txt(l1,x+16,y+(l2?38:44),12,sel?'#fff':'#cfd8ff','left');
      if(l2)txt(l2,x+16,y+h-13,12,sel?'#fff':'#cfd8ff','left');
    }})});
  uiBtn('VOLVER  [ESC]',320,418,320,40,()=>uiOpen('name'));
  txt('↑ ↓ para elegir · ENTER para comenzar',480,468,11,'#9bb','center');
}
function loadAndStart(){UI.panel=null;loadGame()}
function dim(){const g=ctx.createRadialGradient(480,270,80,480,270,620);g.addColorStop(0,'rgba(6,10,26,.62)');g.addColorStop(1,'rgba(2,3,10,.88)');ctx.fillStyle=g;ctx.fillRect(0,0,960,540);ctx.fillStyle='rgba(90,216,255,.035)';for(let y=0;y<540;y+=4)ctx.fillRect(0,y,960,1)}
function uiToastDraw(){
  fadeDraw();achDraw();
  if(UI.msgT<=0)return;
  UI.msgA=Math.min(1,(UI.msgA||0)+(UI.dt||.016)*5);const ea=1-Math.pow(1-UI.msgA,3),a=Math.min(ea,UI.msgT*2.5),y=((state==='play')?168:508)+(1-ea)*(state==='play'?-14:14);
  ctx.font='bold 15px "Courier New",monospace';const w=ctx.measureText(UI.msg).width+36;
  ctx.globalAlpha=a;ctx.fillStyle='rgba(10,8,30,.9)';ctx.fillRect(480-w/2,y-16,w,32);
  ctx.strokeStyle='#7dffb0';ctx.lineWidth=2;ctx.strokeRect(480-w/2+1,y-15,w-2,30);
  txt(UI.msg,480,y+1,15,'#fff','center');ctx.globalAlpha=1;
}
/* ---------- filas de configuración ---------- */
function uiRow(label,val,y,fn,adj,h){
  h=h||34;const fs=h<30?13:15;
  uiBtn('',280,y,400,h,fn,{adj,draw:(x,yy,w,hh,sel)=>{
    txt(label,x+14,yy+hh/2+1,fs,sel?'#fff':'#dfe6ff');
    txt((sel?'‹ ':'')+val+(sel?' ›':''),x+w-14,yy+hh/2+1,fs,'#ffe27a','right');
  }});
}
const pct=v=>Math.round(v*100)+'%';
const QN={auto:'AUTOMÁTICA',ultra:'ULTRA (MÁXIMA)',alta:'ALTA',media:'MEDIA',baja:'BAJA'},QK=['auto','ultra','alta','media','baja'];
function cycQ(v){const o=SV.opt,i=QK.indexOf(o.q||'auto');o.q=QK[(i+(v||1)+QK.length)%QK.length];QL.lvl=HW.tier||'alta';QL.ban={};QL.rs=1;QL.warm=0;fit();applyQuality();saveSV()}
function drawSettings(){
  dim();panel(240,30,480,500);
  txt('CONFIGURACIÓN',480,54,22,'#ffd84a','center',true,FSER);
  const o=SV.opt,st=(k,d,mn,mx)=>v=>{o[k]=clamp(Math.round((o[k]+v*d)*100)/100,mn,mx);applyVol();saveSV()};
  const cyc=(k,d,mn,mx)=>()=>{o[k]=o[k]+d>mx+.001?mn:Math.round((o[k]+d)*100)/100;applyVol();saveSV()};
  const tg=k=>()=>{o[k]=!o[k];saveSV()};
  const vt=()=>{o.voz=o.voz===false;saveSV();if(o.voz===false)voxStop();else voxSay('Así sonarán las voces de las escenas.','N')};
  const vh=d=>{const L=['auto','f','m'];SV.vozHeroe=L[(L.indexOf(SV.vozHeroe||'auto')+(d||1)+3)%3];saveSV();voxSay('Esta es mi voz.','N')};
  const esc=d=>{const L=['auto','nativo','rend'];o.esc=L[(L.indexOf(escMode())+(d||1)+3)%3];QL.cool=0;QL.win.length=0;if(o.esc==='auto')QL.rs=Math.min(QL.rs,QL.max);saveSV()};
  const cm=()=>{o.camMode=o.camMode==='clasica'?'cine':'clasica';saveSV()};
  const R=[
    ['Música',pct(o.mus),cyc('mus',.1,0,1),st('mus',.1,0,1)],
    ['Efectos de sonido',pct(o.sfx),cyc('sfx',.1,0,1),st('sfx',.1,0,1)],
    ['Sonido general',A.on?'ACTIVADO':'SILENCIADO',toggleMute,toggleMute],
    ['Sensibilidad de cámara',o.cam.toFixed(2)+'x',cyc('cam',.25,.5,2),st('cam',.25,.5,2)],
    ['Efectos visuales (viñeta, partículas)',o.fx?'SÍ':'NO',tg('fx'),tg('fx')],
    ['Sacudida de pantalla',o.shake?'SÍ':'NO',tg('shake'),tg('shake')],
    ['Desenfoque de movimiento',['NO','SUAVE','FUERTE'][o.mb|0],()=>{o.mb=((o.mb|0)+1)%3;saveSV()},v=>{o.mb=((o.mb|0)+(v||1)+3)%3;saveSV()}],
    ['Calidad gráfica',(o.q||'auto')==='auto'?'AUTOMÁTICA · '+(QN[QL.lvl]||QL.lvl).replace(' (MÁXIMA)',''):QN[o.q],()=>cycQ(1),v=>cycQ(v)],
    ['Escalado de resolución',escName(),()=>esc(1),v=>esc(v)],
    ['Cámara',o.camMode==='clasica'?'CLÁSICA (CENITAL)':'CINEMÁTICA (3ª PERSONA)',cm,cm],
    ['Controles táctiles',tchName(),()=>tchCycle(1),v=>tchCycle(v)],
    ['Avance automático de diálogos',o.autoAv?'SÍ':'NO',tg('autoAv'),tg('autoAv')],
    ['Voces en las escenas',o.voz===false?'NO':'SÍ',vt,vt],
    ['Voz del protagonista',{auto:'AUTOMÁTICA',f:'FEMENINA',m:'MASCULINA'}[SV.vozHeroe||'auto'],()=>vh(1),v=>vh(v)]];
  R.forEach((r,i)=>uiRow(r[0],r[1],68+i*26,r[2],r[3],24));
  uiBtn('VOLVER  [ESC]',250,458,220,30,()=>uiOpen(null),{sz:13});uiBtn('ESTUDIO DE VOCES',490,458,220,30,()=>uiOpen('studio'),{sz:13});
  const rn=R[UI.sel]&&R[UI.sel][0],sel=rn==='Escalado de resolución'?'Inteligente: ajusta la resolución interna para mantener la fluidez y la reescala con nitidez.':rn==='Controles táctiles'?'Táctiles: solo se muestran si no usas teclado ni mando.':rn==='Desenfoque de movimiento'?'Difumina al girar la cámara rápido. Necesita calidad Media o superior.':null;
  txt(sel||(VOX.ready?'Voz: '+(VOX.voices[0].name)+' · iPad: Ajustes › Accesibilidad › Contenido leído › Voces › descarga una voz «Mejorada»':'Usa ↑ ↓ para elegir y ← → para cambiar'),480,504,10,'#9bb','center');
}
function drawConfirm(){
  dim();panel(200,160,560,230);
  txt('¿SALIR AL MENÚ DE INICIO?',480,198,22,'#ffd84a','center');
  txt('El progreso no guardado se perderá.',480,234,14,'#fff','center');
  uiBtn('GUARDAR Y SALIR',224,266,250,42,()=>{saveGame();toTitle()});
  uiBtn('SALIR SIN GUARDAR',486,266,250,42,()=>toTitle());
  uiBtn('CANCELAR',344,320,272,42,()=>uiOpen(null));
}
function drawName(){
  dim();panel(200,140,560,250);
  txt('¿CÓMO TE LLAMAS, INGENIERO?',480,182,22,'#ffd84a','center');
  txt(NAME+(((tt*2)|0)%2?'_':' '),480,240,34,'#fff','center');
  txt('Escribe tu nombre (máx. 12 letras) y pulsa ENTER',480,288,13,'#9bb','center');
  uiBtn('COMENZAR AVENTURA',224,318,290,42,startNew,{off:!NAME.trim()});
  uiBtn('VOLVER',526,318,210,42,()=>uiOpen(null));
}
function drawPause(){
  dim();
  if(UI.panel==='settings')return drawSettings();
  if(UI.panel==='confirm')return drawConfirm();
  if(UI.panel==='ach')return drawAch();
  if(UI.panel==='firma')return drawFirma();
  if(UI.panel==='arsenal')return drawArsenal();
  if(UI.panel==='mando')return drawMando();
  if(UI.panel==='online')return drawOnline();
  if(UI.panel==='party')return drawParty();
  if(UI.panel==='oslots')return drawOSlots();
  if(UI.panel==='touchask')return drawTouchAsk();
  if(UI.panel==='studio')return drawStudio();
  if(UI.panel==='inv')return drawInv();
  txt('PAUSA',480,56,32,'#ffd84a','center');if(PAUSEWHY)txt('Pausado por: '+PAUSEWHY,944,524,10,'rgba(200,215,255,.6)','right',false);
  const it=[['CONTINUAR  [P]',()=>{state='play'}],['GUARDAR PARTIDA',()=>{saveGame();sfx('coin');uiToast('Partida guardada')}],['INVENTARIO  [U]',()=>{uiOpen('inv');UI.avTab=0}],['MODO FOTO  [O]',()=>{state='play';if(!photoStart())uiToast('Espera a que el héroe esté quieto')}],
    ['ARSENAL  (1-4)',()=>uiOpen('arsenal')],['MANDO Y COOPERATIVO',()=>uiOpen('mando')],['MODO ONLINE'+(OL.sala?'  · '+(OL.sala===OL_PUB?'PLAZA':OL.sala.toUpperCase()):''),olOpen],['ESTUDIO DE VOCES',()=>uiOpen('studio')],['LOGROS  '+achN()+'/'+ACH.length,()=>uiOpen('ach')],['FIRMA DEL CREADOR',()=>uiOpen('firma')],['CONFIGURACIÓN',()=>uiOpen('settings')],['TIENDA Y CASILLERO',()=>uiOpen('shop')],['SALIR AL MENÚ',()=>uiOpen('confirm')]];
  if(ptCanReturn())it.push(['VOLVER AL VALLE CON EL GRUPO',()=>{ptReq('vv');UI.panel=null;state='play'}]);
  if(!G.L.world&&!ptOn())it.push(['VOLVER AL VALLE',()=>{G.score=G.lvScore;G.capital=G.lvCap;G.hp=Math.max(G.hp,G.p.hp);enterWorld({at:G.lvl})}]);
  it.forEach((b,k)=>uiBtn(b[0],320,76+k*30,320,26,b[1],{sz:13}));
  txt(G.L.world?'Guardar conserva tu progreso en el valle':'Guardar conserva el capítulo y el valle',480,518,12,'#9bb','center');
}
function hudBtns(){
  txt('ORO '+SV.gold,944,114,12,'#ffd84a','right');
  if(G.bless&&!G.L.world)txt('BENDICIÓN · '+G.bless.t,944,OL.sala?150:132,11,'#ffe9a0','right',false);
  coHUD();wtDraw();tchDraw();
}

/* ============================ TIENDA Y CASILLERO ============================ */
let SKINOV=null;
function shopUp(u){
  const r=buyUp(u);
  if(r==='ok'){sfx('buy');uiToast('¡'+u.n+' mejorada a nivel '+upLv(u.id)+'!')}
  else if(r==='max'){sfx('deny');uiToast('Ya está al máximo')}
  else{sfx('deny');uiToast('Te falta oro')}
}
function shopSkin(k){
  const r=buySkin(k);
  if(r==='ok'){sfx('buy');uiToast('¡Compraste y equipaste '+SKINS[k].n+'!')}
  else if(r==='equip'){sfx('equip');uiToast('Equipada: '+SKINS[k].n)}
  else if(r==='quest'){sfx('deny');uiToast('Se desbloquea con la misión «'+SKINS[k].quest+'»',3)}
  else{sfx('deny');uiToast('Te falta oro')}
}
function pips(x,y,n,max){
  for(let i=0;i<max;i++){ctx.fillStyle=i<n?'#ffd84a':'#3a3560';ctx.beginPath();ctx.arc(x+i*16,y,5,0,PI*2);ctx.fill();ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.stroke()}
}
function drawShop(){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const g=ctx.createLinearGradient(0,0,620,0);
  g.addColorStop(0,'rgba(6,4,22,.94)');g.addColorStop(.88,'rgba(6,4,22,.88)');g.addColorStop(1,'rgba(6,4,22,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,620,540);
  txt('TIENDA Y CASILLERO',40,38,22,'#ffd84a');
  txt('ORO  '+SV.gold,560,38,20,'#ffe27a','right');
  ['MEJORAS','SKINS','CASILLERO'].forEach((s,i)=>
    uiBtn((UI.tab===i?'▶ ':'')+s,40+i*174,62,166,34,()=>{UI.tab=i;UI.sel=3},{sz:14}));
  if(UI.tab===0)UI.prev=SV.skin;
  const y0=108,st=58;
  if(UI.tab===0){
    UPS.forEach((u,i)=>{
      const l=upLv(u.id),mx=l>=u.max,c=mx?0:u.cost[l];
      uiBtn('',40,y0+i*st,520,54,()=>shopUp(u),{draw:(x,y,w,h)=>{
        txt(u.n,x+12,y+19,16,'#fff');txt(u.d,x+12,y+39,11,'#a9b4e8');
        pips(x+w-232,y+h/2,l,u.max);
        if(mx)txt('MÁX',x+w-12,y+h/2,15,'#7dffb0','right');
        else txt('$'+c,x+w-12,y+h/2,16,SV.gold>=c?'#7dffb0':'#ff7a9a','right');
      }});
    });
  }else{
    const ids=Object.keys(SKINS).filter(k=>UI.tab===1||SV.skins.includes(k)),st2=ids.length>10?32:ids.length>7?41:st,bh=st2-4;
    ids.forEach((k,i)=>{
      const s=SKINS[k],own=SV.skins.includes(k),eq=SV.skin===k;
      uiBtn('',40,y0+i*st2,520,bh,()=>shopSkin(k),{draw:(x,y,w,h,sel)=>{if(h<50){
        if(sel)UI.prev=k;ctx.fillStyle=s.arm||s.tun;ctx.fillRect(x+12,y+7,14,h-14);ctx.fillStyle=s.acc;ctx.fillRect(x+12,y+h/2,14,4);
        txt(s.n,x+38,y+h/2-6,14,'#fff');txt(s.d,x+38,y+h/2+9,10,'#a9b4e8');
        if(eq)txt('EQUIPADA ✓',x+w-12,y+h/2,13,'#7dffb0','right');else if(own)txt(UI.tab===2?'EQUIPAR':'TUYA',x+w-12,y+h/2,13,'#ffe27a','right');
        else if(s.quest)txt('MISIÓN',x+w-12,y+h/2,13,'#9fd8ff','right');else txt('$'+s.cost,x+w-12,y+h/2,14,SV.gold>=s.cost?'#7dffb0':'#ff7a9a','right');return}
        if(sel)UI.prev=k;
        ctx.fillStyle=s.tun;ctx.fillRect(x+12,y+12,18,30);ctx.fillStyle=s.acc;ctx.fillRect(x+12,y+30,18,6);
        ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.strokeRect(x+12.5,y+12.5,17,29);
        txt(s.n,x+44,y+19,16,'#fff');txt(s.d,x+44,y+39,11,'#a9b4e8');
        if(eq)txt('EQUIPADA ✓',x+w-12,y+h/2,14,'#7dffb0','right');
        else if(own)txt(UI.tab===2?'EQUIPAR':'COMPRADA',x+w-12,y+h/2,14,'#ffe27a','right');
        else txt('$'+s.cost,x+w-12,y+h/2,16,SV.gold>=s.cost?'#7dffb0':'#ff7a9a','right');
      }});
    });
  }
  const pv=SKINS[UI.prev]||SKINS.azul;
  txt(pv.n.toUpperCase(),760,76,24,'#ffd84a','center');
  txt(pv.d,760,102,12,'#dfe6ff','center');
  ctx.fillStyle='rgba(6,4,22,.62)';ctx.fillRect(636,346,300,98);
  txt('MEJORAS ACTIVAS',786,360,12,'#ffd84a','center');
  UPS.forEach((u,i)=>txt(u.n+'  '+upLv(u.id)+'/'+u.max,650,378+i*14,11,upLv(u.id)?'#7dffb0':'#8a90b8'));
  txt('Q / E: cambiar pestaña',786,462,11,'#9bb','center');
  uiBtn('VOLVER  [ESC]',676,478,220,40,()=>uiOpen(null));
}

/* ============================ HISTORIA VIVA: personajes, provocaciones, recuerdos ============================ */
const STORY=[
 {tokS:['Matemáticas: la primera vez que no te rendiste ante un problema.','Literatura: aprendiste que las palabras también construyen.','Ciencias: descubriste que preguntar "¿por qué?" lo cambia todo.'],mid:'¿Ves? Ya vas a la mitad. Así se avanza: un libro a la vez.',
  npc:{n:'Profe Marta',skin:{tun:'#8a4a7a',acc:'#f0d080',hair:'#3a2a20',long:true,pants:'#3a2a3a',eye:'#3a2a1a'},lines:['¡{N}! Tus libros quedaron regados por el patio.','Termina lo que empiezas. Eso te llevará lejos.']}},
 {tokS:['Primer crédito: sobreviviste a Cálculo I.','Segundo crédito: tu primer proyecto en equipo.','Tercer crédito: la noche antes del examen final... y lo pasaste.'],mid:'La universidad no premia al más listo, sino al que no abandona.',
  npc:{n:'Andrés, compañero',skin:{tun:'#3a6a3a',acc:'#e0e0e0',hair:'#1a1410',pants:'#2a2a3a'},lines:['¿Primer semestre? Yo tampoco entiendo nada todavía.','Dicen que el último crédito siempre es el más difícil.']}},
 {tokS:['Tu primer "Hola mundo". Todo empezó aquí.','Tu primer bucle infinito... y tu primera depuración.','Funciones: aprendiste a dividir problemas grandes en pequeños.','Tu primer programa útil. Alguien lo usó. Y funcionó.'],mid:'El error no es fracaso: es información. Sigue compilando.',
  npc:{n:'Ada, mentora',skin:{tun:'#1a3a3a',acc:'#2cf2a3',hair:'#e8e8f0',long:true,pants:'#102020',eye:'#2cb08a'},lines:['¿Recuerdas tu primer "Hola mundo"? Yo sí.','Cada error que corriges te hace mejor programador.']}},
 {tokS:['Capítulo 1: el problema. Por fin supiste qué querías resolver.','Capítulo 2: el marco teórico. Cien lecturas, una idea.','Capítulo 3: la solución. Tu código, tus pruebas, tu esfuerzo.','Capítulo 4: conclusiones. Lo lograste.'],mid:'La duda grita fuerte, pero tú escribes más fuerte.',
  npc:{n:'Tutor de tesis',skin:{tun:'#4a3a2a',acc:'#c0a060',hair:'#8a8a8a',pants:'#2a2a2a'},lines:['El capítulo 3 necesita más fuentes...','Pero vas bien. Mejor de lo que crees.']}},
 {tokS:['Primer contrato: tu primer sueldo como ingeniero.','Segundo contrato: te confiaron un sistema en producción.','Tercer contrato: ya no eres el nuevo.'],mid:'Lo que aprendiste en las noches de tesis hoy te abre puertas.',
  npc:{n:'Recursos Humanos',skin:{tun:'#2a3a5a',acc:'#ffffff',hair:'#5a3020',long:true,pants:'#1a2030'},lines:['Tu entrevista fue excelente.','Firma los contratos y bienvenido al equipo.']}},
 {},
 {tokS:['Primer ahorro: renunciaste a un gusto para invertir en ti.','Segundo ahorro: tu fondo de emergencia. Tranquilidad.','Tercer ahorro: dejaste de vivir al día.','Cuarto ahorro: tu dinero empezó a trabajar para ti.'],mid:'Lo poco, constante, se vuelve mucho.',
  npc:{n:'Tu familia',skin:{tun:'#a85a3a',acc:'#ffe0a0',hair:'#2a1a10',long:true,pants:'#3a2a20'},lines:['Estamos orgullosos de ti.','Guarda un poquito cada mes. Lo poco, constante, se vuelve mucho.']}},
 {tokS:['Entregable 1: el plan. Todos saben hacia dónde van.','Entregable 2: el prototipo. Funciona... casi.','Entregable 3: las pruebas. Encontraron los errores antes que el cliente.','Entregable 4: salida a producción. Tu equipo celebra.'],mid:'Liderar es quitar piedras del camino de tu equipo.',
  npc:{n:'Tu equipo',skin:{tun:'#3a5a8a',acc:'#ff9a6a',hair:'#1a1a1a',pants:'#2a2a3a'},lines:['¡Líder, el servidor de pruebas cayó otra vez!','Tranquilo, confiamos en ti. Dinos el siguiente paso.']}},
 {tokS:['Primera inversión: aprendiste a leer antes de comprar.','Segunda: diversificar. No todo en una sola canasta.','Tercera: el mercado cayó... y no vendiste por pánico.','Cuarta: el interés compuesto hizo su magia.'],mid:'Paciencia. El tiempo es el mejor socio del inversor.',
  npc:{n:'Asesor financiero',skin:{tun:'#1a4a40',acc:'#3fcf9a',hair:'#3a3a3a',pants:'#102a26'},lines:['Diversifica y ten paciencia.','El interés compuesto es tu mejor aliado.']}},
 {tokS:['Primer cliente: alguien creyó en tu idea.','Segundo cliente: llegó por recomendación del primero.','Tercer cliente: ya tienes un producto, no solo una idea.','Cuarto cliente: contrataste a tu primera persona.','Quinto cliente: esto ya es una empresa.'],mid:'Cada "no" te acercó al "sí" que necesitabas.',
  npc:{n:'Primer cliente',skin:{tun:'#5a2a4a',acc:'#ffb060',hair:'#a06030',long:true,pants:'#2a1a2a'},lines:['Vi tu propuesta. Me encantó.','Si lo haces bien, te recomendaré con todos.']}},
 {tokS:['Primera certificación: lo que hacías por intuición, ahora con método.','Segunda: metodologías ágiles. Equipos que se adaptan al cambio.','Tercera: datos y aprendizaje automático. Una nueva forma de ver los problemas.','Cuarta: tu experiencia, reconocida oficialmente.'],mid:'Estudiar con trabajo, clientes y empresa encima es de valientes.',
  npc:{n:'Examinadora',skin:{tun:'#3a4a6a',acc:'#9fd0ff',pants:'#1a2030'},lines:['Tómate tu tiempo. Respira.','La experiencia se nota en tus respuestas.']}},
 {tokS:['Módulo 1: clientes y proveedores. Diez años de datos, intactos.','Módulo 2: inventario. Cada pieza en su lugar.','Módulo 3: contabilidad. Cuadró al centavo.','Módulo 4: facturación electrónica. Cumple con todas las normas.','Módulo 5: reportes. El cliente sonríe por primera vez en semanas.'],mid:'Lo viejo no se destruye: se transforma con cuidado.',
  npc:{n:'Usuario veterano',skin:{tun:'#6a5a3a',acc:'#ffcf7a',pants:'#3a3020'},lines:['¡Este sistema lo uso desde hace diez años!','Si no pierdo mis reportes, te invito un café.']}},
 {},
 {tokS:['Primer aprendiz: su primer módulo funcionó a la primera.','Segundo: aprendió a preguntar antes de asumir.','Tercero: ya resuelve incidencias sin ayuda.','Cuarto: ahora enseña a los nuevos.'],mid:'Un buen líder no crea seguidores: crea más líderes.',
  npc:{n:'Aprendiz nervioso',skin:{tun:'#4a6a8a',acc:'#ffb060',pants:'#2a3040'},lines:['¿Y si rompo algo en producción?','¡Gracias por tenerme paciencia!']}},
 {tokS:['Decisión 1: una arquitectura pensada para crecer.','Decisión 2: decir «no» a un proyecto que no convenía.','Decisión 3: invertir en la formación del equipo.','Decisión 4: automatizar lo repetitivo.','Decisión 5: tu visión, escrita y compartida.'],mid:'Liderar la tecnología es decidir hoy pensando en dentro de cinco años.',
  npc:{n:'Socia del directorio',skin:{tun:'#2a3a6a',acc:'#7a9cff',pants:'#141a34'},lines:['Confiamos en tu criterio técnico.','Necesitamos una visión clara para los próximos años.']}},
 {tokS:['Propuesta 1: entendiste el problema real del cliente.','Propuesta 2: la estimación, hora por hora.','Propuesta 3: un plan para cada país.','Propuesta 4: la demostración. Funcionó en vivo.','Propuesta 5: la negociación final. Firmado.'],mid:'Un buen contrato se gana escuchando más de lo que se habla.',
  npc:{n:'Gerente del cliente',skin:{tun:'#3a5a7a',acc:'#7ad0ff',pants:'#1a2a3a'},lines:['Operamos en varios países. ¿Pueden con eso?','Convénzanme con hechos, no con promesas.']}},
 {},
 {tokS:['Un desayuno sin el celular en la mesa.','Una tarde en el parque, sin prisas.','Llegar a tiempo a esa presentación tan esperada.','Un viaje corto, solo para descansar.','Una cena donde nadie habló de trabajo.'],mid:'El éxito que no se comparte pesa demasiado.',
  npc:{n:'Tu familia',skin:{tun:'#a85a3a',acc:'#ffe0a0',pants:'#3a2a20'},lines:['¡Viniste! Te extrañábamos.','Hoy no hay correos. Hoy estás con nosotros.']}},
 {tokS:['La primera persona que formaste hoy dirige su propio equipo.','Tus guías y manuales ayudan a gente que nunca conocerás.','Abriste la puerta a alguien que nadie más veía.','Una comunidad que crece cuando compartes lo que sabes.','Tu ejemplo: alguien empezó su camino porque vio el tuyo.'],mid:'El legado no es lo que dejas a la gente: es lo que dejas en ella.',
  npc:{n:'Tu primera aprendiz',skin:{tun:'#6a4a8a',acc:'#ffe9a0',pants:'#2a1a3a'},lines:['¿Te acuerdas de mí? Me enseñaste todo.','Ahora yo enseño a otros. Gracias.']}},
 {}
];
STORY.forEach((s,i)=>{if(LV[i])Object.assign(LV[i],s)});
const TAUNT={
 ev:['¿Y si primero revisas el celular?','Solo un video más...','Mañana lo haces, tranqui','Mejor ordena tu cuarto primero','¡Allá hay algo más divertido!'],
 ta:['¡Responde ese correo YA!','¡Reunión sin agenda!','¡Formatea el informe otra vez!','¡Urgente! (no lo es)','¡Copia y pega 200 filas!'],
 es:['No vas a llegar a tiempo...','Todo depende de ti','¿Y si sale mal?','Respira... si puedes','El plazo era ayer'],
 dd:['¿Seguro que puedes?','¿Y si no eres suficiente?','Otros lo hacen mejor...','¿Para qué intentarlo?','Espera el momento perfecto...'],
 imp:['Tú no mereces estar aquí','Te van a descubrir','Fue suerte, nada más','Soy lo que realmente eres'],
 burn:['Una hora más, no pasa nada','Descansar es para débiles','Contesta ese mensaje a medianoche','Si paras, todo se cae'],
 perf:['Todavía no está listo','Hazlo otra vez, desde cero','Un error y todo se arruina','¿Y si alguien nota ese detalle?'],
 boss:['Ya es tarde para tu sueño','Posterga un poco más...','Nunca lo vas a lograr','Soy tu objetivo... perdido']
};
const QUIPS=['¡Uno menos!','Paso a paso.','¡Sigo adelante!','No hoy, mal hábito.','¡Siguiente!'];
function bubble(ent,text,d,o){
  if(!G||!ent)return;o=o||{};G.bubbles=(G.bubbles||[]).filter(b=>b.ent!==ent);
  G.bubbles.push({ent,text:fmtS(text),t:0,d:d||2.6,name:o.name||'',col:o.col||'#ffffff',bg:o.bg||'rgba(14,12,34,.9)',h:o.h||1.75});
  if(G.bubbles.length>3)G.bubbles.shift();
}
function banner(s,c,d){if(G)G.banner={s,c:c||'#ffd84a',t:0,d:d||1.8}}
function setupStory(){
  G.bubbles=[];G.tauntT=5;G.banner=null;G.slow2=0;G.hadWave=false;G.ghost=null;G.npcs=[];
  const L=G.L;if(!L.npc)return;
  const sx=G.p.x/T,sy=G.p.y/T;let best=null,bd=1e9;
  for(const f of G.free){const x=f[0]+.5,y=f[1]+.5,d=Math.hypot(x-(sx+3.2),y-(sy-1.6));if(d<bd&&!inPond(x,y)&&Math.hypot(x-sx,y-sy)>2){bd=d;best=[x,y]}}
  if(!best)return;
  const n={x:best[0]*T,y:best[1]*T,face:Math.atan2(sy-best[1],sx-best[0]),moving:false,inv:0,rl:0,sw:0,shield:false,dead:false,combo:1,swDir:0,flash:0,skin:L.npc.skin,name:L.npc.n,lines:L.npc.lines,i:0,near:false};
  n.an=newAn(n);G.npcs.push(n);
}
function inPond(x,y){if(!G||!G.ponds)return false;for(const p of G.ponds)if(Math.hypot(x-p.x,y-p.z)<p.r)return true;return false}
function storyTick(dt){
  if(!G||!G.p)return;const p=G.p;
  for(const n of G.npcs||[]){
    const dx=p.x-n.x,dy=p.y-n.y,d=Math.hypot(dx,dy)/T;
    if(d<4.5)n.face=Math.atan2(dy,dx);heroAnim(n,dt);
    if(state==='play'&&n.lines){if(d<2.3&&!n.near){n.near=true;bubble(n,n.lines[n.i%n.lines.length],4.2,{name:n.name,h:1.85});n.i++;sfx('blip')}else if(d>3.4)n.near=false}
  }
  if(G.bubbles){for(const b of G.bubbles)b.t+=dt;G.bubbles=G.bubbles.filter(b=>b.t<b.d&&!(b.ent.dead&&b.ent!==p))}
  if(G.banner){G.banner.t+=dt;if(G.banner.t>G.banner.d)G.banner=null}
  if(G.ghost&&!G.ghost.keep){const g=G.ghost;g.t+=dt;g.a=g.t<.6?g.t/.6:(g.t>4.6?Math.max(0,1-(g.t-4.6)/.6):1);
    const tx=p.x+26,ty=p.y-22;g.x+=(tx-g.x)*Math.min(1,dt*2);g.y+=(ty-g.y)*Math.min(1,dt*2);g.face=Math.atan2(p.y-g.y,p.x-g.x);heroAnim(g,dt);
    if(!g.said&&g.t>.5){g.said=true;bubble(g,g.line,4,{name:'TU YO DEL FUTURO',col:'#ffe9a0',h:1.9})}
    if(g.t>5.2)G.ghost=null}
  if(state==='play'){
    G.tauntT-=dt;
    if(G.tauntT<=0){G.tauntT=rnd(3.5,6.5);const c=G.enemies.filter(e=>!e.dead&&!(e.spawnT>0)&&!(e.type==='dd'&&e.st==='v')&&hyp(e.x-p.x,e.y-p.y)<8*T);
      if(c.length){const e=c[(Math.random()*c.length)|0],L=TAUNT[e.tk||e.type]||TAUNT.ev;bubble(e,L[(Math.random()*L.length)|0],2.4,{col:'#ffd6de',bg:'rgba(50,8,24,.88)',h:e.type==='boss'?e.r/T*3.6:(e.type==='imp'?1.95:1.45)})}}
    if(G.ponds&&p.moving&&inPond(p.x/T,p.y/T)&&Math.random()<dt*14){for(let i=0;i<3;i++)part(p.x+rnd(-4,4),p.y+rnd(-4,4),'#d8f4ff',45);if(Math.random()<.3)ring(p.x,p.y,14,'#bfefff')}
  }
}
/* ---- dibujo: globos de diálogo anclados al mundo ---- */
function drawBubbles(){
  if(!G.bubbles)return;
  for(const b of G.bubbles){
    const s=proj(b.ent.x/T,b.h,b.ent.y/T);if(!s)continue;
    const a=Math.min(1,b.t*6,(b.d-b.t)*4),n=Math.floor(b.t*42),lines=wrap(b.text,240,13),w=Math.min(270,Math.max(...lines.map(l=>{ctx.font='bold 13px '+FNT;return ctx.measureText(l).width}))+24),h=lines.length*17+14+(b.name?6:0);
    const x=clamp(s[0]-w/2,8,952-w),y=clamp(s[1]-h-14,40,460);
    ctx.globalAlpha=a;rr(x,y,w,h,10);ctx.fillStyle=b.bg;ctx.fill();ctx.strokeStyle=b.col;ctx.globalAlpha=a*.7;ctx.lineWidth=1.5;ctx.stroke();ctx.globalAlpha=a;
    ctx.fillStyle=b.bg;ctx.beginPath();ctx.moveTo(clamp(s[0],x+12,x+w-12)-7,y+h-.5);ctx.lineTo(clamp(s[0],x+12,x+w-12)+7,y+h-.5);ctx.lineTo(clamp(s[0],x+6,x+w-6),y+h+10);ctx.fill();
    if(b.name){rr(x+10,y-11,ctx.measureText(b.name).width+16,18,6);ctx.fillStyle='#2a1f60';ctx.fill();txt(b.name,x+18,y-2,11,'#ffd84a','left',false)}
    let left=n;lines.forEach((l,i)=>{if(left<=0)return;txt(l.slice(0,left),x+12,y+16+i*17+(b.name?5:0),13,b.col,'left',false);left-=l.length+1});
    ctx.globalAlpha=1;
  }
}
function drawBanner(){
  const B=G.banner;if(!B)return;const k=B.t/B.d,a=Math.min(1,B.t*5,(B.d-B.t)*3),sc2=1+Math.max(0,.35-B.t)*1.6;
  ctx.save();ctx.globalAlpha=a;ctx.translate(480,190);ctx.scale(sc2,sc2);
  const g=ctx.createLinearGradient(-300,0,300,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.2,'rgba(10,6,30,.75)');g.addColorStop(.8,'rgba(10,6,30,.75)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(-320,-26,640,52);
  txt(B.s,0,1,30,B.c,'center',true,FSER);ctx.restore();ctx.globalAlpha=1;
}
/* ---- objetivo y flecha guía ---- */
function objTarget(){
  if(G.L.world)return worldObj();
  const p=G.p;let t=null,bd=1e9;
  for(const k of G.tokens)if(!k.got){const d=hyp(k.x-p.x,k.y-p.y);if(d<bd){bd=d;t={x:k.x,y:k.y}}}
  if(G.enemies.some(e=>!e.dead&&!(e.spawnT>0))&&(G.hadWave||!t)){let e0=null;bd=1e9;for(const e of G.enemies){if(e.dead)continue;const d=hyp(e.x-p.x,e.y-p.y);if(d<bd){bd=d;e0=e}}if(e0)return{x:e0.x,y:e0.y,txt:'Vence la emboscada de hábitos',c:'#ff8aa0'}}
  if(t)return{x:t.x,y:t.y,txt:'Reúne: '+G.L.tok+' ('+G.got+'/'+G.tn+')',c:'#ffe27a'};
  if(G.doorOpen){const d=doorInfo();return{x:d.x*T,y:d.z*T,txt:'Cruza la puerta hacia tu siguiente etapa',c:'#7dffb0'}}
  return null;
}
function drawObjective(){
  if(G.L.boss||state!=='play')return;const o=objTarget();if(!o)return;
  let s=proj(o.x/T,.8,o.y/T);const cx=480,cy=290;
  if(s&&s[0]>40&&s[0]<920&&s[1]>70&&s[1]<480){const bob=Math.sin(tt*5)*4;ctx.fillStyle=o.c;ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(s[0]-9,s[1]-46+bob);ctx.lineTo(s[0]+9,s[1]-46+bob);ctx.lineTo(s[0],s[1]-34+bob);ctx.fill();ctx.globalAlpha=1;return}
  let dx,dy;if(s){dx=s[0]-cx;dy=s[1]-cy}else{const p=G.p,wx=o.x-p.x,wz=o.y-p.y,c=Math.cos(CYV),sn=Math.sin(CYV);dx=wx*c-wz*sn;dy=wx*sn+wz*c}
  const an=Math.atan2(dy,dx),ex=cx+Math.cos(an)*400,ey=cy+Math.sin(an)*210;
  ctx.save();ctx.translate(ex,ey);ctx.rotate(an);ctx.globalAlpha=.8+.2*Math.sin(tt*6);ctx.fillStyle=o.c;ctx.beginPath();ctx.moveTo(16,0);ctx.lineTo(-8,-11);ctx.lineTo(-3,0);ctx.lineTo(-8,11);ctx.fill();ctx.restore();ctx.globalAlpha=1;
}
/* ---- mapa de La Senda (entre capítulos) ---- */
function drawStoryMap(x,y,w,h,cur,k){
  const n=LV.length,pt=i=>[x+28+i*(w-56)/(n-1),y+h/2+Math.sin(i*1.25+.4)*h*.3];
  ctx.lineWidth=3;for(let i=0;i<n-1;i++){const a=pt(i),b=pt(i+1);ctx.strokeStyle=i<cur?'rgba(255,216,74,.9)':'rgba(160,150,220,.35)';ctx.setLineDash(i<cur?[]:[6,6]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2-14,b[0],b[1]);ctx.stroke()}ctx.setLineDash([]);
  for(let i=0;i<n;i++){const q=pt(i),done=i<=cur,boss=!!LV[i].boss;ctx.beginPath();ctx.arc(q[0],q[1],boss?13:11,0,PI*2);ctx.fillStyle=done?(boss?'#d080ff':'#ffd84a'):'rgba(30,24,60,.95)';ctx.fill();ctx.strokeStyle=done?'#fff':'rgba(180,170,240,.6)';ctx.lineWidth=2;ctx.stroke();
    txt(String(i+1),q[0],q[1]+1,11,done?'#1a1030':'#aab','center',false)}
  const a=pt(cur),b=pt(Math.min(n-1,cur+1)),e=Math.min(1,k),hx=a[0]+(b[0]-a[0])*e,hy=a[1]+(b[1]-a[1])*e-18-Math.abs(Math.sin(k*9))*4*(e<1?1:0);
  ctx.fillStyle=(SKINS[SV.skin]||SKINS.azul).tun;ctx.beginPath();ctx.arc(hx,hy,7,0,PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#f2c49a';ctx.beginPath();ctx.arc(hx,hy-9,5,0,PI*2);ctx.fill();
  const nx=Math.min(n-1,cur+1),cl=v=>clamp(v,x+90,x+w-90);txt(LV[cur].n,cl(a[0]),Math.max(a[1],b[1])+28,11,'#ffe9a0','center');if(nx!==cur)txt(LV[nx].n,cl(b[0]),Math.min(a[1],b[1])-30,11,'#bcd4ff','center');
}
/* ---- geometría orgánica: troncos, helechos, hiedra, hongos ---- */
function gLog(g,ax,ay,az,bx,by,bz,r,col,seed,moss){
  const dx=bx-ax,dy=by-ay,dz=bz-az,L=Math.hypot(dx,dy,dz),ux=dx/L,uy=dy/L,uz=dz/L;
  let px=uz,py=0,pz=-ux,pl=Math.hypot(px,pz)||1;px/=pl;pz/=pl;const qx=py*uz-pz*uy,qy=pz*ux-px*uz,qz=px*uy-py*ux;
  const nu=14,nv=Math.max(3,Math.round(L*5)),o=g.P.length/3,mc=C(moss||'#5a8a30');
  for(let j=0;j<=nv;j++){const t=j/nv,end=Math.min(t,1-t)<.08?.88:1;
    for(let i=0;i<=nu;i++){const an=i/nu*PI*2,ca=Math.cos(an),sa=Math.sin(an),nr=1+(vn(t*L*2.2+seed,i*.9+seed*.3)-.5)*.32+(vn(t*L*.7+seed*2,3)-.5)*.2,rr2=r*nr*end;
      const nx=px*ca+qx*sa,ny=py*ca+qy*sa,nz=pz*ca+qz*sa,x=ax+dx*t+nx*rr2,y=ay+dy*t+ny*rr2,z=az+dz*t+nz*rr2;
      let c=shd3(col,.72+vn(i*1.7+seed,t*L*6)*.45);if(ny>.55){c=mixc(c,mc,clamp((ny-.55)*1.8*(.3+vn(x*2,z*2)*.7),0,.75))}
      gV(g,x,y,z,nx,ny,nz,c,0)}}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;g.I.push(a,c,b,b,c,d)}
}
function gFrond(g,x,y,z,s,c1,c2,seed,nl){
  nl=nl||7;
  for(let l=0;l<nl;l++){const a=l/nl*PI*2+hh(seed,l)*.6,len=s*(.75+hh(l,seed)*.45),hgt=s*(.35+hh(seed*3,l)*.25),wd=s*.13,ca=Math.cos(a),sa=Math.sin(a),o=g.P.length/3,m=7;
    for(let k=0;k<=m;k++){const t=k/m,cx=x+ca*len*t,cz=z+sa*len*t,cy=y+Math.sin(t*PI*.8)*hgt-t*t*hgt*.35,w=wd*Math.sin(Math.min(1,t*1.15)*PI)*(1-t*.25),col=mixc(c1,c2,t);
      gV(g,cx-sa*w,cy-w*.25,cz+ca*w,-sa*.3,.9,ca*.3,col,t);gV(g,cx,cy+w*.12,cz,0,1,0,col,t);gV(g,cx+sa*w,cy-w*.25,cz-ca*w,sa*.3,.9,-ca*.3,col,t)}
    for(let k=0;k<m;k++){const b=o+k*3;g.I.push(b,b+3,b+1,b+1,b+3,b+4,b+1,b+4,b+2,b+2,b+4,b+5)}}
}
function gIvy(g,x,y0,z,y1,nx,nz,seed,cols){
  const n=Math.round((y0-y1)*7);
  for(let k=0;k<n;k++){const t=k/n,y=y0-(y0-y1)*t,sx=Math.sin(t*9+seed)*.05,s=.06+hh(seed,k)*.04,px=-nz,pz=nx,cx=x+px*sx+nx*.02,cz=z+pz*sx+nz*.02,c=C(cols[(k+seed)%cols.length]),side=k%2?1:-1;
    const lx=cx+px*s*side,lz=cz+pz*s*side;gQuad(g,[cx,y,cz],[lx+nx*.03,y-s*.4,lz+nz*.03],[lx+px*s*.6*side,y-s*1.2,lz+pz*s*.6*side],[cx+px*s*.2*side,y-s*.9,cz+pz*s*.2*side],[nx,.3,nz],c,.25)}
}
function gShroom(g,gs,x,z,s,cap){gCyl(gs,x,0,z,.025*s,.02*s,.1*s,6,C('#efe6d0'),true);gIco(g,x,.1*s,z,.07*s,.035*s,.07*s,C(cap),(x*99)|0,.1,false)}
function buildRootWall(gb,E,tx,ty,alongX,pal,R){
  const X=tx,Z=ty,hs=hh(tx*7,ty*13),bark=mixc('#5e4230',pal.wall,.18),gw=gb('wood',X,Z),gf=gb('fol',X,Z),seed=(tx*31+ty*17)%97;
  const A=alongX?[X-.12,Z+.5]:[X+.5,Z-.12],B=alongX?[X+1.12,Z+.5]:[X+.5,Z+1.12];
  gIco(gb('stn',X,Z),X+.5,.06,Z+.5,.52,.3,.52,shd3(C(pal.rock),.9),seed,.35,true,0,true,C(E.mossC));
  gLog(gw,A[0],.6+hs*.08,A[1],B[0],.6+(1-hs)*.08,B[1],.43+hs*.05,bark,seed,E.mossC);
  if((tx+ty)%3!==0)gLog(gw,A[0]+(alongX?.2:0),1.12,A[1]+(alongX?0:.2),B[0]-(alongX?.25:0),1.08,B[1]-(alongX?0:.25),.25+hs*.04,bark,seed+40,E.mossC);
  if(hs>.45)gIco(gf,X+.3+hs*.4,1.0+hs*.04,Z+.5,.24,.07,.24,shd3(mixc(E.mossC,'#5a8a2a',hs),.8),seed,.35,false,0,false,C('#7ab040'));
  const ivc=['#2f6a22','#3f8a2a','#56a234','#2a5a1c'];
  for(const sd of [-1,1]){const nx=alongX?0:sd,nz=alongX?sd:0;for(let k=0;k<2;k++){if(hh(tx+k,ty*sd+5)<.45)continue;const o=.2+k*.55;gIvy(gf,(alongX?X+o:X+.5+nx*.45),1.05,(alongX?Z+.5+nz*.45:Z+o),.15+hh(k,tx)*.4,nx,nz,seed+k*7,ivc)}}
  if(hs<.3){const sd=hs<.15?1:-1;for(let k=0;k<3;k++){const ox=alongX?.25+k*.2:.5+sd*.5,oz=alongX?.5+sd*.5:.25+k*.2;gShroom(gb('cloth',X,Z),gb('cloth',X,Z),X+ox,Z+oz,.8+hh(k,seed)*.7,k%2?'#e8a060':'#f0d8b0')}}
}
function choosePonds(){
  G.ponds=[];const W=G.w,H=G.h,c=[];
  for(const f of G.free){const x=f[0],y=f[1];if(x<8||x>W-7||y<3||y>H-4)continue;let ok=true;for(let j=-2;j<=2&&ok;j++)for(let i=-2;i<=2;i++)if(G.grid[y+j]&&G.grid[y+j][x+i]!==0){ok=false;break}if(!ok)continue;if(G.tokens.some(t=>Math.hypot(t.x/T-x-.5,t.y/T-y-.5)<2.8))continue;c.push([x+.5,y+.5])}
  const R=rng(77+G.lvl);for(let k=0;k<40&&G.ponds.length<2&&c.length;k++){const q=c[Math.floor(R()*c.length)];if(G.ponds.every(p=>Math.hypot(p.x-q[0],p.z-q[1])>7))G.ponds.push({x:q[0],z:q[1],r:1.35+R()*.45})}
}
function drawPonds(){
  if(!G.ponds||PASS)return;
  for(const p of G.ponds){if(!vis(p.x,0,p.z,p.r+.5))continue;pu();tr(p.x,.035,p.z);M(5,.05);qa(MD,p.r,1,p.r,'#08384a',0,.55,0);po();
    pu();tr(p.x,.045,p.z);qadd(MR,p.r*1.0,1,p.r*1.0,'#e8fbff',.13+.04*Math.sin(tt*2));qadd(MR,p.r*.82+Math.sin(tt*1.3)*.06,1,p.r*.82+Math.sin(tt*1.3)*.06,'#bfefff',.06);po()}
}

/* ============================ CINEMÁTICAS (cámara, letterbox, diálogos) ============================ */
let CINE=null;const SEEN={};
const WHO={F:'TU YO DEL FUTURO',N:null};
function fmtS(s){const n=NAME.charAt(0)+NAME.slice(1).toLowerCase();return s.replace(/\{N\}/g,n)}
function cine(beats,after,o){
  o=o||{};
  CINE={b:beats,i:-1,t:0,after,cam:G&&G.lastCam?G.lastCam:null,prev:null,fut:o.fut||null,item:null,title:null,boss:null,banner:null,full:'',n:0,who:'',o,skip:o.skip!==false};
  if(G&&G.p){const p=G.p;p.lock=null;p.chg=0;p.shield=false;p.bash=0;p.sw=0;p.spin=0;if(p.an){p.an.sh=0;p.an.pose=null}}
  state='cine';cineNext();
}
function cineNext(){
  const c=CINE;if(!c)return;c.i++;c.t=0;c.prev=c.cam;c.ts=1;c.qslow=0;c.wait=0;
  if(c.i>=c.b.length){cineEnd();return}
  const b=c.b[c.i];
  c.who=b.who?(b.who==='N'?NAME:WHO[b.who]||b.who):'';c.full=b.say?fmtS(b.say):'';c.n=0;c.blip=-1;c.lines=c.full?wrap(c.full,680,18):[];
  if(b.title)c.title=Object.assign({t:0},b.title);
  if(b.boss)c.boss=Object.assign({t:0},b.boss);
  if(b.banner!==undefined)c.banner=b.banner;
  if(b.on)b.on(c);
  if(c.full)lineSpeak(b,c.full);
  if(b.cam)c.cam=b.cam(0,c.prev||c.cam,c);
  c.bl=(!b.say&&c.prev&&c.i>0&&!b.lin)?0:1;c.blFrom=c.prev;
}
function cineEnd(){
  const c=CINE;CINE=null;actClear(c);voxStop();stuStop();if(STU.rec)try{STU.rec.stop()}catch(e){}
  if(c.o&&c.o.cleanup)try{c.o.cleanup(c)}catch(e){console.warn('cine',e)}IC.btn=null;IC.skipBtn=null;
  if(G&&G.p){G.p.faceOv=null;if(G.p.an)G.p.an.pose=null;G.camFrom=c.cam;G.camBlend=c.cam?1:0}
  state='play';
  if(c.after)c.after();
}
function cineUpdate(dt){
  const c=CINE;if(!c)return;
  const rdt=dt;dt*=c.ts||1;
  const b=c.b[c.i];c.t+=dt;
  animTick(dt);updateFx(dt);G.dispScore+=(G.score-G.dispScore)*Math.min(1,dt*8);
  if(c.fut){heroAnim(c.fut,dt)}
  if(b.tick)b.tick(dt,c);actTick(c,b,dt);
  const d=b.d||2.2,k=clamp(c.t/d,0,1),e=k*k*(3-2*k);
  if(b.cam){c.cam=b.cam(b.lin?k:e,c.prev||c.cam,c);if(c.bl<1&&c.blFrom){c.bl=Math.min(1,c.bl+dt/.55);const q=c.bl*c.bl*(3-2*c.bl);c.cam=lerpCam(c.blFrom,c.cam,q)}}
  if(c.full&&c.n<c.full.length){c.n=Math.min(c.full.length,c.n+dt*46);const q=(c.n|0)>>1;if(q!==c.blip){c.blip=q;if(c.full[c.n|0]!==' ')sfx('blip')}}
  if(c.title)c.title.t+=dt;if(c.boss)c.boss.t+=dt;
  G.bars+=((c.o.bars==null?62:c.o.bars)-G.bars)*Math.min(1,dt*5);
  if(icSkipTick(c,rdt)){icSkip(c);cineEnd();return}
  if(icBeat(c,b,rdt))return;
  if(SV.opt.grab&&c.full&&pr('KeyR'))stuRecToggle();
  const adv=!STU.rec&&pr('Enter','Space','KeyJ');
  if(c.full){if(adv){if(c.n<c.full.length)c.n=c.full.length;else{sfx('select');cineNext()}}else if(icAuto(c,rdt))cineNext()}
  else if(c.t>=d||(adv&&c.skip&&!b.hold))cineNext();
}
/* ---- dibujo de capas de cinemática ---- */
function drawCine(){
  const c=CINE;if(!c)return;ctx.setTransform(GCS,0,0,GCS,0,0);
  if(c.title){const t=c.title,d=t.d||3.4,a=t.t<.7?t.t/.7:(t.t>d-.7?Math.max(0,(d-t.t)/.7):1);
    if(a>0){ctx.globalAlpha=a;const lw=40+260*Math.min(1,t.t/1.2);
      txt(t.a,480,196,15,'#ffe9a0','center',true,FSER);
      ctx.strokeStyle='rgba(255,226,140,.8)';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(480-lw,214);ctx.lineTo(480+lw,214);ctx.stroke();
      glitchTxt(t.b,480,246,38,'#ffffff',Math.max(0,1-t.t/.9),FSER);
      ctx.beginPath();ctx.moveTo(480-lw,276);ctx.lineTo(480+lw,276);ctx.stroke();
      if(t.s)txt(t.s,480,298,17,'#cfd8ff','center',true,FSER);ctx.globalAlpha=1}}
  if(c.boss){const t=c.boss,d=t.d||3,a=t.t<.4?t.t/.4:(t.t>d-.5?Math.max(0,(d-t.t)/.5):1),sl=(1-Math.min(1,t.t/.5))*60;
    if(a>0){ctx.globalAlpha=a;txt(t.s,70-sl,370,18,'#e8d0ff','left',true,FSER);glitchTxt(t.n,70-sl*1.5,412,t.n.length>22?32:42,'#ffffff',Math.max(0,1-t.t/.8),FSER,'left');
      ctx.fillStyle='rgba(255,90,140,.85)';ctx.fillRect(70-sl,440,Math.min(560,t.t*900),2);ctx.globalAlpha=1}}
  if(c.banner){const B=c.banner;rr(170,384,620,92,14);const g=ctx.createLinearGradient(0,384,0,476);g.addColorStop(0,'rgba(14,16,44,.92)');g.addColorStop(1,'rgba(6,6,20,.94)');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='rgba(255,216,74,.9)';ctx.lineWidth=2;ctx.stroke();
    txt(B.a,480,412,21,'#ffd84a','center',true,FSER);txt(B.b,480,444,15,'#ffffff','center');if(B.n)txt(B.n,770,462,12,'#9fe8b0','right')}
  if(c.full){
    /* subtítulos cinematográficos: sin caja, centrados, con nombre del personaje */
    const L2=wrap(c.full,700,19),nL=L2.length,base=474-Math.max(0,G.bars-40)*.4,y0=base-(nL-1)*25,vill=c.b[c.i].v;
    const g=ctx.createLinearGradient(0,y0-62,0,540);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.45,'rgba(0,0,0,.42)');g.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=g;ctx.fillRect(0,y0-62,960,600-y0);
    if(c.who){const col=vill?'#ff8aa0':c.b[c.i].who==='F'?'#ffe9a0':c.b[c.i].who==='N'?'#9fd0ff':'#cfe8c8';ctx.save();ctx.font='bold 13px '+FSER;ctx.textAlign='center';ctx.textBaseline='middle';
      const nm=c.who.toUpperCase().split('').join(String.fromCharCode(8202));ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=8;ctx.fillStyle=col;ctx.fillText(nm,480,y0-30);
      const tw=ctx.measureText(nm).width/2+18;ctx.strokeStyle=col;ctx.globalAlpha=.55;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(480-tw-40,y0-30);ctx.lineTo(480-tw,y0-30);ctx.moveTo(480+tw,y0-30);ctx.lineTo(480+tw+40,y0-30);ctx.stroke();ctx.restore()}
    let left=c.n|0;ctx.save();ctx.font='600 19px '+FNT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(0,0,0,.95)';ctx.shadowBlur=10;ctx.shadowOffsetY=2;
    L2.forEach((l,k)=>{if(left<=0)return;const sh=l.slice(0,left);left-=l.length+1;const full=ctx.measureText(l).width;ctx.textAlign='left';ctx.fillStyle='#ffffff';ctx.fillText(sh,480-full/2,y0+k*25)});ctx.restore();
    if(c.n>=c.full.length){const a=.45+.45*Math.sin(tt*5);ctx.globalAlpha=a;ctx.fillStyle='#ffe9a0';ctx.beginPath();ctx.moveTo(474,base+20);ctx.lineTo(486,base+20);ctx.lineTo(480,base+27);ctx.fill();ctx.globalAlpha=1}
  }
  drawStudioCine();
  icDraw(c);icHint(c);
}
/* ---- utilidades de cámara cinematográfica ---- */
const CV=(e,c,f)=>({e,c,fov:f||.85});
function orbitCam(cx,cz,r,y,a0,a1,ty,f){return k=>{const a=a0+(a1-a0)*k;return CV([cx+Math.cos(a)*r,y,cz+Math.sin(a)*r],[cx,ty,cz],f)}}
let TWO_N=0;
function twoShot(H,F,who,drift){
  const dx=F[0]-H[0],dz=F[1]-H[1],l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,px=-uz,pz=ux;
  if((TWO_N++)%2===0)return who==='N'?faceCam(H[0],H[1],1.2,Math.atan2(uz,ux),1.35,.38,.2,.55):faceCam(F[0],F[1],1.23,Math.atan2(-uz,-ux),1.45,-.36,.2,.55);
  return k=>{const dr=(k-.5)*(drift||.35);
    if(who==='N')return CV([F[0]+ux*1.05-px*(.5+dr*.6),1.34,F[1]+uz*1.05-pz*(.5+dr*.6)],[H[0]-ux*.1,1.2,H[1]-uz*.1],.6);
    return CV([H[0]-ux*1.05+px*(.5+dr*.6),1.36,H[1]-uz*1.05+pz*(.5+dr*.6)],[F[0]+ux*.1,1.25,F[1]+uz*.1],.6)};
}
function futAt(x,y,face){const f={x,y,face,moving:false,inv:0,rl:0,sw:0,shield:false,dead:false,combo:1,swDir:0,flash:0,a:0};f.an=newAn(f);return f}
/* ---- intro de capítulo ---- */
function startIntro(){
  if(G.noIntro){G.noIntro=false;return}
  const L=G.L,full=!SEEN[G.lvl];SEEN[G.lvl]=1;
  const p=G.p,w=G.w,h=G.h,hx=p.x/T,hz=p.y/T,beats=[];
  const over=k=>CV([w-2-k*w*.55,8.4-k*1.4,h/2+9.5-k*.8],[w-5-k*w*.5,0,h/2],.88);
  const tit={a:L.boss?(L.boss==='final'?'CAPÍTULO FINAL':'MINI-JEFE'):'CAPÍTULO '+(G.lvl+1),b:L.n,s:(L.sub.split('·')[1]||'').trim(),d:full?3.8:2.6};
  beats.push({d:full?3.6:2.6,cam:k=>over(k),title:tit,on:()=>sfx('reveal')});
  const A=over(1),B=CV([hx+2.9,1.55,hz+2.5],[hx+.3,1,hz],.78);
  if(full&&L.intro&&L.intro.length){
    beats.push({d:2,cam:k=>lerpCam(A,B,k)});
    const F=futSpot([hx+1.9,hz-1.3],hx,hz),H=[hx,hz];
    const fa=Math.atan2(H[1]-F[1],H[0]-F[0]),ha=Math.atan2(F[1]-H[1],F[0]-H[0]);
    beats.push({d:1.5,on:c=>{c.fut=futAt(F[0]*T,F[1]*T,fa);p.faceOv=ha;sfx('appear')},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt*1.1)},cam:k=>lerpCam(B,CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78),k)});
    for(const [who,say] of L.intro)beats.push({who,say,d:4,cam:twoShot(H,F,who)});
    icBless(beats,H,F);
    beats.push({d:1.1,tick:(dt,c)=>{c.fut.a=Math.max(0,c.fut.a-dt*1.2)},on:()=>sfx('appear'),cam:k=>CV([hx+.9,1.7+k*.6,hz+3.6+k*.5],[hx+1,.9,hz-.6],.78)});
    beats.push({d:.1,on:c=>{c.fut=null}});
  }else beats.push({d:1.3,cam:k=>lerpCam(A,gameCam(),k)});
  const boss=G.enemies.find(e=>e.type==='boss'||e.type==='imp');
  if(boss)bossIntro(beats,boss,full);
  cine(beats,()=>{if(boss){sfx('roar');msg((L.bcfg&&L.bcfg.intro)||'¡Aparece EL FANTASMA DEL OBJETIVO PERDIDO!',3)}else if(G.lvl===0&&full)msg('¡Reúne los libros! WASD para moverte',3)});
}
function bossIntro(beats,e,full){
  const X=e.x/T,Z=e.y/T,imp=e.type==='imp';
  beats.push({d:imp?1.6:2,cam:k=>CV([X-3.2+k*.6,.8+k*.4,Z+3.4-k*.4],[X,imp?.9:1.4+k*.5,Z],.8),on:()=>{sfx(imp?'appear':'roar');G.shk=8}});
  beats.push({d:2.8,cam:k=>CV([X-2.4-k*.4,1.3,Z+2.6+k*.4],[X,imp?1:1.8,Z],.82),boss:{s:e.sub||(imp?'Tu reflejo que duda de ti':'La Sombra del Miedo'),n:e.name,d:2.8},on:()=>sfx(imp?'grow':'roar')});
  if(full&&e.say){const hx=G.p.x/T,hz=G.p.y/T,ta=Math.atan2(Z-hz,X-hx),bh=imp?1:(e.r/T)*1.4;let i=0;
    for(const [who,say] of e.say){const alt=(i++)%2;beats.push({who,say,d:4,cam:who==='N'?(alt?k=>heroLow(hx,hz,ta,k):faceCam(hx,hz,1.2,ta,1.35,-.4,.22,.55)):(alt?k=>CV([hx-2.2,1.6,hz+2.4-k*.3],[(hx+X)/2,.9,(hz+Z)/2],.85):faceCam(X,Z,bh+.25,ta+PI,(imp?.5:e.r/T)*2.2+1.6,.7,bh*.55,.58))})}}
  icBossParry(beats,e);
  beats.push({d:1,cam:(k,prev)=>lerpCam(prev,gameCam(),k)});
}
/* ---- obtener objeto ---- */
function getCine(after){
  if(whenIdle(()=>getCine(after)))return;
  const p=G.p,L=G.L,hx=p.x/T,hz=p.y/T,cam0=G.lastCam||gameCam();
  const front=CV([hx+Math.sin(CYV)*2.5,1.6,hz+Math.cos(CYV)*2.5],[hx,1.25,hz],.8);
  p.faceOv=Math.atan2(Math.cos(CYV),Math.sin(CYV));
  const ban={a:'¡Conseguiste: '+L.tok.toUpperCase()+'!',b:(L.tokS&&L.tokS[G.got-1])||L.tokD||'',n:G.got+' / '+G.tn};
  cine([
    {d:.4,cam:k=>lerpCam(cam0,front,k),on:c=>{p.an.pose='raise';c.item=L.tm;sfx('get')}},
    {d:1.5,cam:k=>CV([front.e[0],front.e[1]+k*.1,front.e[2]],front.c,.8-k*.04),banner:ban},
    {d:.35,banner:null,on:c=>{c.item=null;p.an.pose=null},cam:k=>lerpCam(front,gameCam(),k)}
  ],after,{bars:40});
}
/* ---- puerta abierta ---- */
function doorCine(){
  if(coGroupN()){msg('¡La salida está abierta! Cada uno sale por la puerta para completar el capítulo',3.4);return}
  if(whenIdle(()=>doorCine()))return;
  const L=G.L,d=doorInfo(),cam0=G.lastCam||gameCam(),D=CV([d.x-d.nx*3.6+d.tx*3.2,2.4,d.z-d.nz*3.6+d.tz*3.2],[d.x,.9,d.z],.8);
  const door=[{d:1.1,cam:(k,prev)=>lerpCam(prev||cam0,D,k)},{d:1.4,cam:k=>CV([D.e[0]-d.tx*k*.5,D.e[1]+k*.2,D.e[2]-d.tz*k*.5],D.c,.8),on:()=>{sfx('door');G.shk=3}},{d:.7,cam:k=>lerpCam(D,gameCam(),k)}];
  if(L.drama&&L.drama.end)dramaEnd(L,door);
  else cine(door,()=>msg('¡La salida está abierta!',3),{bars:40});
}
/* ---- epílogo ---- */
function epilogueCine(){
  const p=G.p,hx=p.x/T,hz=p.y/T,F=futSpot([hx+1.8,hz-1.2],hx,hz),H=[hx,hz],fa=Math.atan2(H[1]-F[1],H[0]-F[0]),ha=Math.atan2(F[1]-H[1],F[0]-H[0]);
  setTrack(TRK.title);
  const beats=[
    {d:2.4,cam:orbitCam(hx,hz,3.2,1.6,PI*.2,PI*.65,.95,.8),on:c=>{p.an.pose='victory';p.faceOv=ha}},
    {d:1.6,on:c=>{c.fut=futAt(F[0]*T,F[1]*T,fa);sfx('appear');p.an.pose=null},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt)},cam:k=>CV([hx+.9,1.6,hz+3.5],[hx+.9,.9,hz-.6],.78)},
    {who:'F',say:'Lo lograste, {N}. ¿Sabes por qué te reconocí desde el primer día, en aquel patio del colegio?',cam:twoShot(H,F,'F')},
    {who:'F',say:'Porque yo soy lo que tú construiste, paso a paso. Nunca fui tu guía... siempre fui tu destino.',cam:twoShot(H,F,'F')},
    ...(dreamLine()?[{who:'F',say:dreamLine(),cam:twoShot(H,F,'F')}]:[]),
    {who:'N',say:'Entonces, cada hábito que vencí, cada miedo que enfrenté... eras tú esperándome.',cam:twoShot(H,F,'N'),on:()=>{p.an.pose=null}},
    {who:'F',say:'Era yo. Ahora ve y vive lo que realmente quieres vivir. Te estaré esperando más adelante.',cam:twoShot(H,F,'F')},
    {d:2.6,tick:(dt,c)=>{c.fut.a=Math.max(0,c.fut.a-dt*.55)},on:()=>{sfx('appear');p.an.pose='victory'},cam:k=>CV([hx+1.2-k*.4,1.6+k*3.5,hz+3.4+k*2],[hx+.8,.9+k*1.5,hz-.4],.8)}
  ];
  cine(beats,()=>{endGame()},{});
}

let last=0,BGN=0;
/* ventana sin foco con el online abierto (p. ej. dos ventanas del juego en la misma computadora):
   la de atrás se dibuja a 30 fps para dejarle la tarjeta gráfica a la que estás usando */
function bgThrottle(){try{return !!(OL&&OL.sala)&&!document.hasFocus()&&!padOn()}catch(e){return false}}
function loop(now){
  const fms=(now-last)||16.7,raw=Math.min(.1,(now-last)/1000||0.016);last=now;
  const thr=bgThrottle(),skipR=(thr||(QL.cap30&&raw<.025))&&((BGN++)&1)===1,w0=performance.now();
  if(RT.lost){for(const k in press)press[k]=false;requestAnimationFrame(loop);return}
  if(GLOK&&!document.hidden&&!thr)qualityTick(Math.min(raw,.25));
  /* subpasos: con fps bajos la lógica sigue a velocidad real (sin cámara lenta) */
  const n=state==='play'||state==='cine'?Math.min(3,Math.max(1,Math.ceil(raw/.0345))):1,dt=n>1?raw/n:Math.min(.033,raw);
  try{const u0=performance.now();for(let i=0;i<n;i++){tt+=dt;update(dt);if(i===0){perfFrame(fms,0,0,false,1);for(const k in press)press[k]=false}}const u1=performance.now();
    if(!skipR){if(RN&&RN.info){RN.info.autoReset=false;RN.info.reset()}render()}const u2=performance.now();perfFrame(fms,u1-u0,u2-u1,!skipR)}catch(err){console.error(err)}
  RT.work=performance.now()-w0;
  for(const k in press)press[k]=false;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
