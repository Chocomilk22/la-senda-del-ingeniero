/* =====================================================================
   CINEMÁTICAS INTERACTIVAS
   - Pulsaciones a tiempo (QTE): pulsar, machacar o mantener un botón, con cámara lenta.
   - Decisiones en los diálogos con consecuencias (bendición del capítulo, tu sueño).
   - Caminar y hablar: tu yo del futuro camina contigo mientras tú controlas al héroe.
   - Saltar escenas manteniendo pulsado (ya no se salta sin querer) y avance automático.
   Funciona con teclado, mando y controles táctiles. Fallar nunca te mata: solo cambia
   lo que pasa después.
   ===================================================================== */
const IC_KEYS={attack:['KeyJ','Space'],shield:['KeyK'],roll:['ShiftLeft','ShiftRight','KeyL'],jump:['KeyF'],interact:['Enter'],heavy:['KeyI']};
const IC_KB={attack:'J',shield:'K',roll:'SHIFT',jump:'F',interact:'ENTER',heavy:'I'};
const IC_NAME={attack:'ATACAR',shield:'ESCUDO',roll:'RODAR',jump:'SALTAR',interact:'ACCIÓN',heavy:'GOLPE'};
const IC={tp:{},th:{}};
function icDev(){const k=(KLAST&&KLAST.t)||-1e9,pd=PAD.on?(PAD.lastT||0):-1e9,tc=(typeof TCH!=='undefined'&&TCH.last)||-1e9;if(tc>k&&tc>=pd)return 'touch';if(pd>k)return 'pad';return 'kb'}
function icPadLab(act){try{const g=padList()[0];if(!g)return null;const i=padMap()[act];return i==null?null:padLabels(g,'p1')[i]}catch(e){return null}}
function icGlyph(act){const d=icDev();if(d==='pad')return icPadLab(act)||'Ⓐ';if(d==='touch')return IC_NAME[act]||'TOCA';return IC_KB[act]||'ENTER'}
function icHit(act){return (IC_KEYS[act]||[]).some(k=>press[k])||!!(PAD1.v&&PAD1.v[act]&&!(PAD1.prevV&&PAD1.prevV[act]))||!!IC.tp[act]}
function icHeld(act){return (IC_KEYS[act]||[]).some(k=>keys[k])||!!(PAD1.v&&PAD1.v[act])||!!IC.th[act]}
function icDifK(){return {facil:1.45,normal:1,dificil:.85,imposible:.72}[DIF]||1}
function icInsert(c,beats){if(beats&&beats.length)c.b.splice(c.i+1,0,...beats)}
function icSpeaking(){try{return !!(window.speechSynthesis&&speechSynthesis.speaking)}catch(e){return false}}

/* ---------------- motor: se llama desde cineUpdate ---------------- */
function icBeat(c,b,rdt){
  if(b.qte)return icQte(c,b,rdt);
  if(b.choice)return icChoice(c,b,rdt);
  return false;
}
function icQte(c,b,rdt){
  const q=b.qte;if(!c.q||c.q.b!==b)c.q={b,t:0,n:0,h:0,res:null,rt:0,flash:0};const Q=c.q;
  Q.flash=Math.max(0,Q.flash-rdt*4);
  if(Q.res){Q.rt+=rdt;c.ts=Math.min(1,(c.ts||1)+rdt*2.5);c.qslow=Math.max(0,(c.qslow||0)-rdt*2);if(Q.rt>=(q.after||.55)){c.q=null;cineNext()}IC.tp={};return true}
  Q.t+=rdt;c.ts=q.slow||.3;c.qslow=.55;
  const win=(q.win||1.2)*(q.kind==='mash'?Math.sqrt(icDifK()):icDifK()),kind=q.kind||'tap';Q.win=win;
  let ok=false;
  if(kind==='tap')ok=icHit(q.act);
  else if(kind==='mash'){if(icHit(q.act)){Q.n++;Q.flash=1;sfx('select');if(q.onHit)q.onHit(c,Q.n)}ok=Q.n>=(q.need||8)}
  else if(kind==='hold'){if(icHeld(q.act))Q.h+=rdt;else Q.h=Math.max(0,Q.h-rdt*.6);ok=Q.h>=(q.need||1.2)}
  if(q.tick)q.tick(rdt,c,Q);
  if(ok||Q.t>=win){Q.res=ok?'ok':'fail';Q.rt=0;c.ts=1;c.qslow=0;sfx(ok?'parry':'deny');if(SV.opt.shake)G.shk=Math.max(G.shk,ok?5:8);
    const nb=ok?(q.ok&&q.ok(c)):(q.fail&&q.fail(c));icInsert(c,nb);G.icStat=G.icStat||{ok:0,n:0};G.icStat.n++;if(ok)G.icStat.ok++}
  IC.tp={};return true;
}
function icChoice(c,b,rdt){
  const C=b.choice;if(!c.ch||c.ch.b!==b)c.ch={b,sel:C.def||0,t:0,done:false};const S=c.ch;S.t+=rdt;
  if(S.done)return true;
  const n=C.opts.length,ready=!c.full||c.n>=c.full.length;
  if(!ready){if(pr('Enter','Space','KeyJ'))c.n=c.full.length;return true}
  if(pr('ArrowUp','KeyW')){S.sel=(S.sel+n-1)%n;sfx('select')}
  if(pr('ArrowDown','KeyS')){S.sel=(S.sel+1)%n;sfx('select')}
  for(let i=0;i<n;i++)if(pr('Digit'+(i+1),'Numpad'+(i+1))){icPick(c,i);return true}
  if(S.t>.35&&pr('Enter','Space','KeyJ'))icPick(c,S.sel);
  return true;
}
function icPick(c,i){
  const S=c&&c.ch;if(!S||S.done||!CINE||CINE!==c)return;const b=S.b,o=b.choice.opts[i];if(!o)return;
  S.done=true;S.sel=i;sfx('get');if(o.on)o.on(c,false);icInsert(c,o.beats);cineNext();
}
/* saltar la escena: hay que mantener ESC / Ⓑ / el botón SALTAR */
function icSkipTick(c,rdt){
  if(!c.skip)return false;
  const tch=typeof TCH!=='undefined'?TCH:{},held=!!keys.Escape||!!tch.skipHeld;
  if(pr('Escape')||tch.skipTap){c.skipHint=2.6;tch.skipTap=false}
  c.skipHint=Math.max(0,(c.skipHint||0)-rdt);
  const now=performance.now();if(held){if(!c.skip0)c.skip0=now;c.skipH=(now-c.skip0)/1000}else{c.skip0=0;c.skipH=Math.max(0,(c.skipH||0)-rdt*3)}
  return c.skipH>=.65;
}
/* al saltar: las decisiones pendientes toman su opción por defecto (sin diálogo) */
function icSkip(c){
  for(let i=Math.max(0,c.i);i<c.b.length;i++){const b=c.b[i];if(!b.choice)continue;if(c.ch&&c.ch.b===b&&c.ch.done)continue;const o=b.choice.opts[b.choice.def||0];if(o&&o.on)o.on(c,true)}
}
function icAuto(c,rdt){
  if(!SV.opt.autoAv||!c.full||c.n<c.full.length)return false;
  c.wait=(c.wait||0)+rdt;return c.wait>Math.max(1.7,c.full.length*.052)&&!icSpeaking()&&!STU.rec;
}

/* ---------------- dibujo ---------------- */
function icRing(x,y,r,k,col,w){ctx.strokeStyle=col;ctx.lineWidth=w||4;ctx.beginPath();ctx.arc(x,y,r,-PI/2,-PI/2+PI*2*clamp(k,0,1));ctx.stroke()}
function icDraw(c){
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const b=c.b[c.i];if(!b)return;
  if(b.qte&&c.q&&c.q.b===b){
    const q=b.qte,Q=c.q,X=480,Y=q.y||388,kind=q.kind||'tap',dev=icDev(),gl=icGlyph(q.act),R=dev==='touch'?54:42;
    if(Q.res){const a=clamp(1-(Q.rt-.25)/.3,0,1);ctx.globalAlpha=a;txt(Q.res==='ok'?(q.okTxt||'¡PERFECTO!'):(q.failTxt||'¡FALLASTE!'),X,Y,34,Q.res==='ok'?'#fff2a0':'#ff8aa0','center',true,FSER);ctx.globalAlpha=1;return}
    const pulse=1+.06*Math.sin(tt*14)+Q.flash*.12,left=1-Q.t/Q.win;
    ctx.save();ctx.translate(X,Y);ctx.scale(pulse,pulse);
    ctx.fillStyle='rgba(8,10,30,.78)';ctx.beginPath();ctx.arc(0,0,R,0,PI*2);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.25)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,R+8,0,PI*2);ctx.stroke();
    icRing(0,0,R+8,left,left<.3?'#ff7a7a':'#ffe27a',5);
    if(kind==='mash')icRing(0,0,R-6,Q.n/(q.need||8),'#7dffb0',6);
    if(kind==='hold')icRing(0,0,R-6,Q.h/(q.need||1.2),'#7dffb0',6);
    txt(gl,0,1,gl.length>3?(gl.length>6?13:17):30,'#ffffff','center',true,FNT);
    ctx.restore();
    txt(q.txt||'¡AHORA!',X,Y-R-30,24,'#ffe9a0','center',true,FSER);
    txt(kind==='mash'?(dev==='touch'?'Toca muchas veces':'¡Pulsa '+gl+' muchas veces!'):kind==='hold'?(dev==='touch'?'Mantén el dedo en el círculo':'Mantén '+gl):(dev==='touch'?'Toca el círculo':'Pulsa '+gl),X,Y+R+26,13,'#dfe6ff','center',false);
    IC.btn={x:X,y:Y,r:R+14,act:q.act,kind};return;
  }
  IC.btn=null;
  if(b.choice&&c.ch&&c.ch.b===b&&!c.ch.done&&(!c.full||c.n>=c.full.length)){
    const C=b.choice,n=C.opts.length,h=n>2?44:48,y0=c.full?Math.min(300,(474-Math.max(0,G.bars-40)*.4)-(wrap(c.full,700,19).length-1)*25-96-n*(h+8)):250,base=UI.btns.length;
    UI.sel=base+c.ch.sel;
    C.opts.forEach((o,i)=>uiBtn('',270,y0+i*(h+8),420,h,()=>icPick(c,i),{draw:(x,y,w,hh,sel)=>{
      txt((i+1)+'',x+20,y+hh/2+1,13,'#9fb4ff','center',false);
      txt(o.t,x+40,y+(o.d?hh/2-7:hh/2+1),16,sel?'#ffffff':'#dfe6ff','left',true);
      if(o.d)txt(o.d,x+40,y+hh/2+11,11,sel?'#ffe9a0':'#9fb4ff','left',false)}}));
    const dev=icDev();txt(dev==='touch'?'Toca una opción':dev==='pad'?'Stick para elegir · '+(icPadLab('interact')||'Ⓐ')+' para confirmar':'↑ ↓ o 1-'+n+' para elegir · ENTER para confirmar',480,y0-14,11,'rgba(255,255,255,.7)','center',false);
  }
}
/* indicaciones de la esquina: avanzar / mantener para saltar (según el dispositivo) */
function icHint(c){
  if(!c.skip){IC.skipBtn=null;return}const dev=icDev(),b=c.b[c.i]||{},ba=clamp((G.bars-20)/12,0,1);
  const adv=b.qte||b.choice?'':dev==='touch'?'Toca para avanzar':dev==='pad'?(icPadLab('interact')||'Ⓐ')+': avanzar':'ENTER: avanzar';
  const sk=dev==='touch'?'':dev==='pad'?'mantén Ⓑ: saltar':'mantén ESC: saltar';
  const s=[adv,sk].filter(Boolean).join('   ·   ');if(s&&ba>0)txt(s,dev==='touch'?836:944,31,11,'rgba(255,255,255,'+((c.skipHint>0?.95:.55)*ba).toFixed(2)+')','right',false);
  if(dev==='touch'){const x=892,y=16,w=60,h=28;rr(x,y,w,h,8);ctx.fillStyle='rgba(8,10,30,.6)';ctx.fill();ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1;ctx.stroke();txt('SALTAR',x+w/2,y+h/2+1,11,'#fff','center',false);IC.skipBtn={x,y,w,h}}else IC.skipBtn=null;
  if(c.skipH>0){const x=dev==='touch'?868:(944-ctx.measureText(s).width-18),y=31;icRing(x,y,8,c.skipH/.65,'#ffe27a',3)}
  if(c.skipHint>0&&c.skipH<=0)txt(dev==='touch'?'Mantén SALTAR para saltar la escena':'Mantén pulsado para saltar la escena',944,48,11,'#ffe9a0','right',false);
}

/* ---------------- 1) PARADA DEL JEFE (en la presentación de cada jefe) ---------------- */
function icBossParry(beats,e){
  const imp=e.type==='imp',hx=G.p.x/T,hz=G.p.y/T,X=e.x/T,Z=e.y/T,ta=Math.atan2(Z-hz,X-hx),bh=imp?1:Math.max(1,(e.r/T)*1.4);
  const side=icClearAt(hx-Math.cos(ta)*2+Math.cos(ta+PI/2)*1.1,hz-Math.sin(ta)*2+Math.sin(ta+PI/2)*1.1,hx,hz)?1:-1,sx=Math.cos(ta+PI/2)*side,sz=Math.sin(ta+PI/2)*side;
  const st={x0:e.x,y0:e.y};
  /* cámara sobre el hombro del héroe que sigue al jefe mientras embiste */
  const shoulder=(back,up,fov)=>k=>{const bx=e.x/T,bz=e.y/T;return CV([hx-Math.cos(ta)*back+sx*.75,up,hz-Math.sin(ta)*back+sz*.75],[hx+(bx-hx)*.7,bh*.65,hz+(bz-hz)*.7],fov-k*.05)};
  beats.push({d:.85,on:()=>{st.x0=e.x;st.y0=e.y;sfx(imp?'dash':'roar');actEmo(G.p,'shock',1)},
    tick:(dt,c)=>{const k=Math.min(1,c.t/.85),p=G.p;e.x=st.x0+(p.x-st.x0)*.3*k*k;e.y=st.y0+(p.y-st.y0)*.3*k*k;e.face=Math.atan2(p.y-e.y,p.x-e.x)},
    cam:shoulder(2.4,1.5,.72)});
  beats.push({d:1.8,qte:{act:'shield',kind:'tap',win:1.05,slow:.22,txt:'¡BLOQUEA!',okTxt:'¡PARADA PERFECTA!',failTxt:'¡TE ALCANZÓ!',
      tick:(dt,c,Q)=>{const p=G.p,k=.3+.38*Math.min(1,Q.t/Q.win);e.x=st.x0+(p.x-st.x0)*k;e.y=st.y0+(p.y-st.y0)*k},
      ok:c=>{const p=G.p,a=Math.atan2(e.y-p.y,e.x-p.x);p.shield=true;p.shT=0;p.face=a;if(p.an)p.an.sh=1;
        e.x=st.x0;e.y=st.y0;e.kx=Math.cos(a)*120;e.ky=Math.sin(a)*120;e.daze=2.8;e.flash=.25;e.hp=Math.max(1,e.hp-Math.round(e.max*.05));
        shockAt(p.x+Math.cos(a)*10,p.y+Math.sin(a)*10,1.2);ring(p.x,p.y,46,'#fff2a0');for(let i=0;i<16;i++)part(p.x+Math.cos(a)*9,p.y+Math.sin(a)*9,'#fff2a0',140);furyAdd(30);try{ach('parada')}catch(x){}
        return [{d:1.6,banner:{a:'¡PARADA PERFECTA!',b:e.name+' queda aturdido: ¡ataca ya!',n:'+30 de furia'},on:()=>{G.p.shield=false},cam:k=>CV([hx+sx*2.8-Math.cos(ta)*1.4,1.3+k*.2,hz+sz*2.8-Math.sin(ta)*1.4],[(hx+X)/2,1,(hz+Z)/2],.74)},{d:.1,banner:null}]},
      fail:c=>{const p=G.p,a=Math.atan2(p.y-e.y,p.x-e.x);p.hp=Math.max(1,p.hp-2);p.flash=.35;actEmo(p,'shock',1.2);
        const nx=p.x+Math.cos(a)*16,ny=p.y+Math.sin(a)*16;if(!blocked(nx,ny,5)){p.x=nx;p.y=ny}e.x=st.x0;e.y=st.y0;sfx('hurt');fl(p.x,p.y-20,'-1 ♥','#ff5470');
        return [{d:1,cam:k=>CV([hx+sx*2.6,1.25,hz+sz*2.6],[hx,1,hz],.72)}]}},
    cam:shoulder(1.9,1.2,.66)});
}

/* ---------------- 2) BENDICIÓN DEL CAPÍTULO (decisión con tu yo del futuro) ---------------- */
const BLESS=[
 {k:'valor',t:'EL VALOR',d:'+20 % de daño durante este capítulo',r:'El valor no es no tener miedo: es avanzar con él. Ve.'},
 {k:'calma',t:'LA CALMA',d:'La energía se recupera un 35 % más rápido',r:'Con calma se piensa mejor... y se golpea mejor.'},
 {k:'curio',t:'LA CURIOSIDAD',d:'+50 % de oro durante este capítulo',r:'La curiosidad siempre encuentra tesoros. Busca bien.'}];
const BLESS_Q=['Antes de cruzar, {N}: ¿qué te llevas contigo a este capítulo?','Respira. ¿Con qué vas a enfrentar lo que viene?','Elige bien: ¿qué fuerza te acompaña esta vez?','Una última cosa antes de empezar: ¿qué necesitas hoy?'];
function blessK(k){return !!(G&&G.bless&&G.bless.k===k&&G.L&&!G.L.world)}
function icBless(beats,H,F){
  const set=(o,quiet)=>{G.bless={k:o.k,t:o.t,d:o.d};if(!quiet){sfx('get');ring(G.p.x,G.p.y,40,'#ffe27a')}};
  beats.push({who:'F',say:BLESS_Q[(G.lvl|0)%BLESS_Q.length],cam:twoShot(H,F,'F'),
    choice:{def:0,opts:BLESS.map(o=>({t:o.t,d:o.d,on:(c,quiet)=>set(o,quiet),beats:[{who:'F',say:o.r,cam:twoShot(H,F,'F'),on:()=>actEmo(G.p,'resolve',1.8)}]}))}});
}

/* ---------------- 3) EVENTOS DEL VALLE (una vez por partida, al recorrer cada región) ---------------- */
function icCalm(){
  const p=G.p;if(!p||p.dead||state!=='play'||CINE||UI.panel||FADE.fn||G.wt||G.regCard||(p.swimK||0)>.05||playerBusy())return false;
  return !G.enemies.some(e=>!e.dead&&hyp(e.x-p.x,e.y-p.y)<10*T);
}
function icWorldTick(dt){
  if(!G||!G.L||!G.L.world||!G.p)return;
  if(G.wt)wtTick(dt);
  if(state!=='play'||CINE)return;
  G.ev=G.ev||{};
  if((G.prog|0)>=1&&!G.ev.wt1&&icCalm()){G.icT=(G.icT||0)+dt;if(G.icT>1.5){G.icT=0;G.ev.wt1=1;wtCompanion()}return}
  const r=G.reg;
  if(r>=1&&r<=4&&!G.ev['r'+r]){G.regIn=(G.regIn||0)+dt;if(G.regIn>5&&icCalm()){G.regIn=0;G.ev['r'+r]=1;[icWhispers,icBoulder,icIdea,icDream][r-1]()}}
  else G.regIn=0;
}
function icClearAt(x,z,hx,hz){if(!G.grid)return true;for(let t=0;t<=1.0001;t+=.2){const px=x+(hx-x)*t*.85,pz=z+(hz-z)*t*.85;for(const [ox,oz] of [[0,0],[.35,0],[-.35,0],[0,.35],[0,-.35]])if(solid(Math.floor(px+ox),Math.floor(pz+oz)))return false}return true}
function icAng(hx,hz,r,angs){for(const a of angs)if(icClearAt(hx+Math.cos(a)*r,hz+Math.sin(a)*r,hx,hz))return a;return angs[0]}
const icBack=(d)=>({d:d||1,cam:(k,prev)=>lerpCam(prev,gameCam(),k*k*(3-2*k))});
function icHeroCams(){const p=G.p,hx=p.x/T,hz=p.y/T,f=p.an?p.an.vf:p.face,fa=icAng(hx,hz,2.4,[f+.25,f-.25,f+.8,f-.8,f+PI*.5,f-PI*.5]),oa=icAng(hx,hz,3.3,[f+PI*.75,f+PI*1.25,f+PI*.45,f-PI*.45,f,f+PI]);return{hx,hz,f,
  front:k=>CV([hx+Math.cos(fa)*2.4+Math.cos(fa+PI/2)*.5,1.35+k*.1,hz+Math.sin(fa)*2.4+Math.sin(fa+PI/2)*.5],[hx,1.05,hz],.62),
  orbit:(r,y,a0,a1)=>k=>{const a=oa+(a0+(a1-a0)*k)*.35;return CV([hx+Math.cos(a)*r,y,hz+Math.sin(a)*r],[hx,1,hz],.72)}}}
/* Bosque de los Susurros: las dudas rodean al héroe → machacar ATAQUE */
function icWhispers(){
  const p=G.p,C=icHeroCams(),hx=C.hx,hz=C.hz,swing=dt=>{p.sw=Math.max(0,(p.sw||0)-dt)};
  cine([
    {d:1.5,on:c=>{actEmo(p,'shock',1.6);c.vfx={x:hx,z:hz,c:'#1a0f3a',c2:'#9a7aff'};sfx('spawn');G.shk=4},cam:C.orbit(3.4,1.1,PI*.75,PI*1.05),title:{a:'BOSQUE DE LOS SUSURROS',b:'Las voces de la duda',d:2.6}},
    {who:'VOCES DEL BOSQUE',say:'Nunca vas a ser suficiente... ¿para qué intentarlo siquiera?',v:1,cam:C.orbit(2.6,.7,PI*1.05,PI*1.25)},
    {who:'N',say:'Otra vez ustedes. Ya sé cómo callarlas.',cam:C.front},
    {d:3.6,tick:(dt)=>swing(dt),qte:{act:'attack',kind:'mash',need:Math.round(10*Math.min(1.2,1/icDifK()+.1)),win:3.4,slow:.75,txt:'¡SACÚDETE LAS DUDAS!',okTxt:'¡SILENCIO!',failTxt:'TE AGOTARON...',
      onHit:(c,n)=>{p.combo=(n%3)+1;p.sw=.26;p.swDir=p.face+n*1.3;p.face=p.swDir;ring(p.x,p.y,22+n*3,'#ffe27a');for(let i=0;i<5;i++)part(p.x,p.y,'#c8b0ff',110)},
      ok:c=>{c.vfx=null;shockAt(p.x,p.y,1.3);sfx('nova');earn(60);furyAdd(35);ring(p.x,p.y,80,'#fff2a0');
        return [{who:'N',say:'No. Hoy no me van a detener.',cam:C.front,on:()=>actEmo(p,'resolve',2)},{d:2.2,banner:{a:'¡DUDAS SILENCIADAS!',b:'Las voces se apagan entre los árboles',n:'+60 oro · +35 furia'},cam:C.orbit(3.2,1.6,0,.4)},{d:.1,banner:null}]},
      fail:c=>{c.vfx.c2='#4a3a7a';p.en=0;sfx('hurt');
        return [{who:'N',say:'Me dejaron agotado... pero sigo de pie. Eso también cuenta.',cam:C.front,on:()=>{c.vfx=null}}]}},
      cam:C.orbit(2.9,1.25,PI*.2,PI*.9)},
    icBack(1.1)
  ],()=>{p.sw=0;msg('Explora el Bosque de los Susurros',2.6)},{bars:54,drama:1});
}

/* Altos del Esfuerzo: una roca rueda colina abajo → RODAR a tiempo */
function icBoulder(){
  const p=G.p,C=icHeroCams(),hx=C.hx,hz=C.hz,f=C.f,a=f+PI*.5,dx=Math.cos(a),dz=Math.sin(a);
  const S=[hx+dx*15,hz+dz*15],E=[hx-dx*12,hz-dz*12],side=[Math.cos(f),Math.sin(f)];
  let R=null,u=0,smash=false;
  const put=()=>{if(!R)return;const x=S[0]+(E[0]-S[0])*u,z=S[1]+(E[1]-S[1])*u;R.position.set(x,gH(x,z)+1.1,z);R.rotation.x-=.09;R.rotation.z+=.05};
  const mk=()=>{if(R||typeof SCENE==='undefined'||!SCENE)return;R=new THREE.Mesh(rockGeo(55,3),MT.rock);R.scale.setScalar(1.25);R.castShadow=true;SCENE.add(R);put()};
  const kill=()=>{if(R){SCENE.remove(R);R.geometry.dispose();R=null}};
  const dodge=[p.x,p.y],ca=icAng(hx,hz,4.4,[f-.55,f+.55,f-1,f+1,f-1.4,f+PI]),cb=icAng(hx,hz,2.8,[f-.95,f-.6,f-1.3,f+.95,f+PI*.8]);
  cine([
    {d:1.4,on:()=>{mk();sfx('land');G.shk=7;actEmo(p,'shock',1.4)},tick:dt=>{u=Math.min(.22,u+dt*.15);put();if(SV.opt.shake)G.shk=Math.max(G.shk,3)},
      cam:k=>CV([hx+Math.cos(ca)*4.4,1.8,hz+Math.sin(ca)*4.4],[hx+dx*(3.5-k),1.2,hz+dz*(3.5-k)],.74),title:{a:'ALTOS DEL ESFUERZO',b:'¡Cuidado arriba!',d:1.6}},
    {d:1.6,qte:{act:'roll',kind:'tap',win:1.15,slow:.28,txt:'¡RUEDA!',okTxt:'¡ESQUIVADO!',failTxt:'¡AY!',
      tick:(dt,c,Q)=>{u=.22+.32*Math.min(1,Q.t/Q.win);put()},
      ok:c=>{p.rl=RLT;p.rlT=RLT;p.rdx=side[0];p.rdy=side[1];p.face=Math.atan2(side[1],side[0]);sfx('roll');earn(80);
        const nx=p.x+side[0]*2.2*T,ny=p.y+side[1]*2.2*T;if(!blocked(nx,ny,5)){dodge[0]=nx;dodge[1]=ny}
        return [{d:1.5,tick:dt=>{u=Math.min(1,u+dt*.5);put();p.rl=Math.max(0,p.rl-dt);p.x+=(dodge[0]-p.x)*Math.min(1,dt*6);p.y+=(dodge[1]-p.y)*Math.min(1,dt*6)},cam:k=>CV([hx+Math.cos(ca)*4.4,1.6,hz+Math.sin(ca)*4.4],[hx-dx*k*4,1,hz-dz*k*4],.74)},
          {who:'N',say:'¡Por poco! Subir también es saber cuándo apartarse.',cam:C.front,on:()=>actEmo(p,'resolve',1.8)},
          {d:2,banner:{a:'¡REFLEJOS DE ACERO!',b:'La roca siguió su camino... y tú el tuyo',n:'+80 oro'},cam:C.orbit(3.4,1.7,.2,.6)},{d:.1,banner:null}]},
      fail:c=>{smash=true;p.hp=Math.max(1,p.hp-2);p.flash=.35;G.shk=10;sfx('hurt');fl(p.x,p.y-20,'-1 ♥','#ff5470');
        const nx=p.x-side[0]*1.4*T,ny=p.y-side[1]*1.4*T;if(!blocked(nx,ny,5)){p.x=nx;p.y=ny}
        for(let i=0;i<30;i++)part(p.x+dx*12,p.y+dz*12,'#9a8a7a',160);kill();shockAt(p.x,p.y,.8);
        return [{who:'N',say:'Auch... Cada paso cuesta, ¿no? Pues sigo subiendo.',cam:C.front}]}},
      cam:k=>CV([hx+Math.cos(cb)*2.8,1.05,hz+Math.sin(cb)*2.8],[hx+dx*2.2,1.05,hz+dz*2.2],.66-k*.04)},
    icBack(1)
  ],()=>{kill();msg('Explora los Altos del Esfuerzo',2.6)},{bars:52,cleanup:kill});
}

/* Llanos de las Ideas: una idea luminosa se escapa → MANTÉN ACCIÓN para atraparla */
function icIdea(){
  const p=G.p,C=icHeroCams(),hx=C.hx,hz=C.hz,f=C.f,O={x:hx+Math.cos(f)*2.6,y:1.7,z:hz+Math.sin(f)*2.6,s:0,a:0,vx:Math.cos(f+.7),vz:Math.sin(f+.7)};
  const mx=hx+Math.cos(f)*1.3,mz=hz+Math.sin(f)*1.3,sa=icAng(mx,mz,3.2,[f+PI/2,f-PI/2,f+PI*.7,f-PI*.7,f+PI*.3,f-PI*.3]);
  const oc=k=>CV([mx+Math.cos(sa)*3.2,1.55,mz+Math.sin(sa)*3.2],[(hx+O.x)/2,1.25,(hz+O.z)/2],.66-k*.03);
  cine([
    {d:1.7,on:c=>{c.orb=O;sfx('idea')},tick:dt=>{O.s=Math.min(.9,O.s+dt*.8);O.a=Math.min(1,O.a+dt);O.y=1.7+Math.sin(tt*2)*.12},cam:oc,title:{a:'LLANOS DE LAS IDEAS',b:'Una idea brillante',d:2.2}},
    {who:'N',say:'Una idea... ¡y se me está escapando!',cam:oc,tick:()=>{O.y=1.7+Math.sin(tt*2)*.12}},
    {d:4.6,qte:{act:'interact',kind:'hold',need:1.3,win:4.2,slow:.85,txt:'¡ATRÁPALA!',okTxt:'¡LA TENGO!',failTxt:'SE FUE...',
      tick:(dt,c,Q)=>{const held=icHeld('interact');if(held){O.x+=(p.x/T-O.x)*dt*.9;O.z+=(p.y/T-O.z)*dt*.9;O.s=.9+Q.h*.2;if(Math.random()<dt*14)part(O.x*T,O.z*T,'#fff2a0',40)}else{O.x+=O.vx*dt*.7;O.z+=O.vz*dt*.7}O.y=1.6+Math.sin(tt*3)*.1},
      ok:c=>{p.en=100;earn(70);furyAdd(15);
        return [{d:.9,tick:dt=>{O.x+=(p.x/T-O.x)*dt*6;O.z+=(p.y/T-O.z)*dt*6;O.y+=(1.2-O.y)*dt*6;O.s=Math.max(0,O.s-dt*.6)},on:()=>sfx('get'),cam:C.front},
          {d:.1,on:c2=>{c2.orb=null;ring(p.x,p.y,60,'#fff2a0');shockAt(p.x,p.y,.7)}},
          {who:'N',say:'¡La tengo! Ahora sí: a construirla antes de que se enfríe.',cam:C.front,on:()=>actEmo(p,'resolve',1.8)},
          {d:2,banner:{a:'¡IDEA ATRAPADA!',b:'Energía al máximo',n:'+70 oro · +15 furia'},cam:C.orbit(3.2,1.6,.1,.5)},{d:.1,banner:null}]},
      fail:c=>[{d:1.2,tick:dt=>{O.y+=dt*3;O.a=Math.max(0,O.a-dt)},cam:k=>CV([hx,1.2,hz],[O.x,O.y,O.z],.7)},{d:.1,on:c2=>{c2.orb=null}},
          {who:'N',say:'Se fue... La próxima vez la anoto en cuanto llegue.',cam:C.front}]},
      cam:oc},
    icBack(1)
  ],()=>msg('Explora los Llanos de las Ideas',2.6),{bars:50,cleanup:c=>{if(c)c.orb=null}});
}

/* Confín del Mañana: ¿qué quieres construir? (decisión que recuerda el epílogo) */
const DREAM=[
 {k:'familia',t:'UNA FAMILIA FELIZ',r:'Entonces cada logro tendrá con quién celebrarse. Esa es la riqueza que no se devalúa.',e:'una familia feliz'},
 {k:'empresa',t:'UNA EMPRESA QUE DEJE HUELLA',r:'Entonces construye equipos, no solo productos. Las empresas, al final, son personas.',e:'una empresa que deja huella'},
 {k:'legado',t:'UN LEGADO QUE ENSEÑE A OTROS',r:'Entonces enseña todo lo que sabes. Lo que se comparte no se pierde: se multiplica.',e:'un legado que enseña a otros'}];
function icDream(){
  const p=G.p,hx=p.x/T,hz=p.y/T,f=p.an?p.an.vf:p.face,F=futSpot([hx+Math.cos(f+.9)*1.9,hz+Math.sin(f+.9)*1.9],hx,hz),H=[hx,hz],fa=Math.atan2(H[1]-F[1],H[0]-F[0]),ha=Math.atan2(F[1]-H[1],F[0]-H[0]);
  cine([
    {d:2.4,cam:k=>CV([hx-Math.cos(f)*3+k*.4,2.6+k*1.2,hz-Math.sin(f)*3],[hx+Math.cos(f)*30,3,hz+Math.sin(f)*30],.82),title:{a:'CONFÍN DEL MAÑANA',b:'Lo que aún no has vivido',d:2.4},on:()=>sfx('reveal')},
    {d:1.3,on:c=>{c.fut=futAt(F[0]*T,F[1]*T,fa);p.faceOv=ha;sfx('appear')},tick:(dt,c)=>{c.fut.a=Math.min(1,c.fut.a+dt*1.1)},cam:k=>CV([hx+.9,1.8,hz+3.6],[hx+1,1,hz-.6],.78)},
    {who:'F',say:'Desde aquí se ve todo lo que todavía no has vivido, {N}.',cam:twoShot(H,F,'F')},
    {who:'N',say:'Es enorme... ¿Qué hay allá?',cam:twoShot(H,F,'N')},
    {who:'F',say:'Eso depende de ti. Dime: ¿qué quieres construir?',cam:twoShot(H,F,'F'),
      choice:{def:0,opts:DREAM.map(o=>({t:o.t,on:()=>{G.ev=G.ev||{};G.ev.sueno=o.k},beats:[{who:'F',say:o.r,cam:twoShot(H,F,'F'),on:()=>actEmo(p,'resolve',1.8)}]}))}},
    {who:'N',say:'Gracias por mostrármelo. Ya sé hacia dónde camino.',cam:twoShot(H,F,'N'),on:()=>{earn(100)}},
    {d:2,banner:{a:'TU SUEÑO QUEDÓ GUARDADO',b:'El final del camino lo recordará',n:'+100 oro'},tick:(dt,c)=>{if(c.fut)c.fut.a=Math.max(0,c.fut.a-dt*.8)},cam:k=>CV([hx+.9,1.7+k*.6,hz+3.6+k*.5],[hx+1,.9,hz-.6],.78)},
    {d:.1,banner:null,on:c=>{c.fut=null}},
    icBack(1)
  ],()=>{p.faceOv=null;msg('Explora el Confín del Mañana',2.6)},{bars:56});
}
function dreamLine(){const s=G&&G.ev&&G.ev.sueno,o=DREAM.find(d=>d.k===s);return o?'Y aquel sueño que me contaste en el Confín del Mañana, '+o.e+'... ya lo estás construyendo.':null}

/* ---------------- 4) CAMINAR Y HABLAR: tu yo del futuro te acompaña ---------------- */
const WT1=[['F','Camina conmigo un rato, {N}. Quiero enseñarte algo del camino.'],['N','¿Otra lección? Acabo de terminar un capítulo entero.'],
 ['F','Justo por eso. Lo que acabas de vivir ya forma parte del valle: mira cómo cambió.'],['F','Cada portal que cruzas no te aleja de casa. Te acerca a quien vas a ser.'],
 ['N','Y si me pierdo... ¿me vas a esperar?'],['F','Siempre. Por eso camino un paso delante de ti, nunca diez.'],['F','El siguiente portal está cerca. Desde aquí, el camino es tuyo.']];
function wtCompanion(){
  const i=Math.min(G.prog|0,LMK.length-1),l=LMK[i];if(!l)return;
  const p=G.p,q=futAt(p.x+18,p.y-14,p.face);q.keep=true;q.a=0;q.t=0;G.ghost=q;
  G.wt={q,lines:WT1,i:-1,t:0,tx:l.x*T,ty:l.y*T,end:0,stuck:0,call:0};sfx('appear');wtNext();
}
function wtNext(){const W=G.wt;W.i++;W.t=0;if(W.i<W.lines.length){const [who,say]=W.lines[W.i];W.who=who;W.say=fmtS(say);try{lineSpeak({who,say},W.say)}catch(e){}}else{W.say='';W.end=.001}}
function wtTick(dt){
  const W=G.wt,p=G.p;if(!W||!p)return;const q=W.q;
  if(G.ghost!==q){G.wt=null;return}
  if(state!=='play'&&state!=='cine'){return}
  if(state==='cine'){heroAnim(q,0);return}
  const dP=hyp(q.x-p.x,q.y-p.y)/T,dT=hyp(W.tx-q.x,W.ty-q.y)/T,danger=G.enemies.some(e=>!e.dead&&hyp(e.x-p.x,e.y-p.y)<5*T);
  if(W.end){W.end+=dt;q.a=Math.max(0,1-W.end/1.2);q.moving=false;heroAnim(q,dt);if(W.end>1.3){G.ghost=null;G.wt=null;msg('Sigue la senda hasta el portal que brilla',2.8)}return}
  q.a=Math.min(.95,(q.a||0)+dt*1.2);
  const go=dP<4.2&&dT>3&&!danger;
  if(go){const sp=(dP<1.6?3.6:2.7)*T,ux=(W.tx-q.x)/(dT*T),uy=(W.ty-q.y)/(dT*T);let ang=Math.atan2(uy,ux),moved=false;
    for(const da of [0,.6,-.6,1.2,-1.2]){const a=ang+da,nx=q.x+Math.cos(a)*sp*dt,ny=q.y+Math.sin(a)*sp*dt;if(!blocked(nx,ny,4)){q.x=nx;q.y=ny;q.face=a;moved=true;break}}
    if(!moved){W.stuck+=dt;if(W.stuck>1.2){q.x+=ux*sp*dt;q.y+=uy*sp*dt;q.face=ang}}else W.stuck=0;q.moving=true}
  else{q.moving=false;q.face=Math.atan2(p.y-q.y,p.x-q.x)}
  heroAnim(q,dt);
  if(dP>9){W.call-=dt;if(W.call<=0){W.call=6;bubble(q,fmtS('¡Por aquí, {N}!'),2.2,{name:'TU YO DEL FUTURO',col:'#ffe9a0',h:1.9})}}
  if(dP<7)W.t+=dt*(danger?.4:1);
  if(W.t>Math.max(3.6,W.say.length*.064))wtNext();
  if(dT<3.2&&W.i>=W.lines.length-2&&W.t>2.5)wtNext();
}
function wtDraw(){
  const W=G.wt;if(!W||!W.say||state!=='play')return;
  ctx.setTransform(GCS,0,0,GCS,0,0);
  const L=wrap(W.say,680,17),y0=500-(L.length-1)*22,g=ctx.createLinearGradient(0,y0-44,0,540);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.55)');ctx.fillStyle=g;ctx.fillRect(0,y0-44,960,600-y0);
  txt(W.who==='F'?'TU YO DEL FUTURO':NAME,480,y0-24,12,W.who==='F'?'#ffe9a0':'#9fd0ff','center',true,FSER);
  L.forEach((l,i)=>txt(l,480,y0+i*22,17,'#ffffff','center',true));
}
