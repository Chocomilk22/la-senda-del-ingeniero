/* =====================================================================
   PANEL DE RENDIMIENTO (F8) E INFORME (F9)
   Mide de verdad, en este equipo: fps medio y 1 % bajo, tiempo por
   fotograma, ms de lógica y de dibujo, llamadas de dibujo y triángulos,
   memoria JS, red (KB/s y mensajes/s), ida y vuelta con el servidor,
   jitter y regularidad de llegada de los compañeros.
   No toca el juego: solo cuenta. El informe se guarda como JSON.
   ===================================================================== */
const PERF={show:false,fr:[],lg:[],rd:[],dc:[],tr:[],nt:[],t1:0,rate:{kbo:0,kbi:0,mo:0,mi:0},n0:null};
const NETST={bo:0,bi:0,mo:0,mi:0,rtt:[],jit:0,lastRtt:null};
function perfPush(a,v){a.push(v);if(a.length>600)a.shift()}
/* llamado desde el bucle principal, una vez por fotograma */
function perfFrame(ms,lg,rd,drew,keysOnly){
  if(keysOnly){if(pr('F8')){PERF.show=!PERF.show;sfx('select')}if(pr('F9'))perfExport();return}
  perfPush(PERF.fr,ms);perfPush(PERF.lg,lg);if(drew){perfPush(PERF.rd,rd);if(RN&&RN.info&&RN.info.render.calls>0){perfPush(PERF.dc,RN.info.render.calls);perfPush(PERF.tr,RN.info.render.triangles)}}
  const now=performance.now();if(!PERF.n0)PERF.n0={t:now,bo:NETST.bo,bi:NETST.bi,mo:NETST.mo,mi:NETST.mi};
  if(now-PERF.n0.t>=1000){const s=(now-PERF.n0.t)/1000,o=PERF.n0;PERF.rate={kbo:(NETST.bo-o.bo)/1024/s,kbi:(NETST.bi-o.bi)/1024/s,mo:(NETST.mo-o.mo)/s,mi:(NETST.mi-o.mi)/s};
    perfPush(PERF.nt,PERF.rate);PERF.n0={t:now,bo:NETST.bo,bi:NETST.bi,mo:NETST.mo,mi:NETST.mi}}
}
function perfStats(a){
  if(!a.length)return {n:0,avg:0,p50:0,p95:0,max:0};const s=a.slice().sort((x,y)=>x-y),r=v=>Math.round(v*100)/100;
  return {n:a.length,avg:r(a.reduce((x,y)=>x+y,0)/a.length),p50:r(s[s.length>>1]),p95:r(s[Math.floor(s.length*.95)]),max:r(s[s.length-1])};
}
function perfReport(){
  const f=perfStats(PERF.fr),s=PERF.fr.slice().sort((a,b)=>a-b),p99=s.length?s[Math.floor(s.length*.99)]:0,nt=PERF.nt.slice(-10),av=k=>nt.length?Math.round(nt.reduce((x,o)=>x+o[k],0)/nt.length*100)/100:0;
  let ia=0,iaj=0,np=0;if(typeof OL!=='undefined')for(const R of OL.peers.values())if(R.P&&R.ia){ia+=R.ia;iaj+=R.iaj||0;np++}
  return {fps:f.avg?Math.round(1000/f.avg*10)/10:0,low1:p99?Math.round(1000/p99*10)/10:0,frame:f,logic:perfStats(PERF.lg),render:perfStats(PERF.rd),calls:perfStats(PERF.dc),tris:perfStats(PERF.tr),
    memMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null,
    net:{kbOut:av('kbo'),kbIn:av('kbi'),msgOut:av('mo'),msgIn:av('mi')},rtt:perfStats(NETST.rtt),jitter:Math.round(NETST.jit*10)/10,
    arrival:{ms:np?Math.round(ia/np):0,dev:np?Math.round(iaj/np):0},
    role:typeof CO!=='undefined'?CO.role:'solo',players:typeof olCount==='function'?olCount()+1:1,enemies:G&&G.enemies?G.enemies.filter(e=>!e.dead).length:0,
    quality:typeof QL!=='undefined'?QL.lvl:'',rs:typeof QL!=='undefined'?Math.round(QL.rs*100):100,det:typeof QL!=='undefined'?(QL.det|0):0,
    device:{ua:navigator.userAgent.slice(0,140),cores:navigator.hardwareConcurrency||0,apple:typeof APL!=='undefined'&&APL?APL.kind:''},version:typeof SIGN!=='undefined'&&SIGN.man?SIGN.man.game.version:''};
}
function perfExport(){
  const d=new Date(),z=n=>('0'+n).slice(-2),name='senda_rendimiento_'+d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'_'+z(d.getHours())+z(d.getMinutes())+'.json';
  try{const b=new Blob([JSON.stringify(perfReport(),null,1)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;
    if(!navigator.webdriver)a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);uiToast('Informe de rendimiento guardado: '+name,3)}catch(e){console.warn('informe',e)}
  return name;
}
function perfDraw(){
  if(!PERF.show)return;const r=perfReport(),x=12,y=356,w=330,h=176;
  ctx.fillStyle='rgba(4,8,20,.78)';ctx.fillRect(x,y,w,h);ctx.strokeStyle='rgba(125,184,255,.6)';ctx.strokeRect(x+.5,y+.5,w,h);
  const L=[['RENDIMIENTO · F8 ocultar · F9 guardar informe','#7db8ff'],
    ['FPS '+r.fps+' · 1 % bajo '+r.low1+' · fotograma '+r.frame.p50+' ms (p95 '+r.frame.p95+')',r.fps>=55?'#7dffb0':r.fps>=28?'#ffe27a':'#ff8a7a'],
    ['Lógica '+r.logic.avg+' ms · Dibujo '+r.render.avg+' ms','#dfe6ff'],
    ['Llamadas '+Math.round(r.calls.avg)+' · Triángulos '+(r.tris.avg/1e6).toFixed(2)+' M','#dfe6ff'],
    ['Memoria JS '+(r.memMB==null?'n/d':r.memMB+' MB')+' · Calidad '+String(r.quality).toUpperCase()+' '+r.rs+' % · detalle '+r.det,'#dfe6ff'],
    ['Red ↑ '+r.net.kbOut+' KB/s ('+r.net.msgOut+'/s)  ↓ '+r.net.kbIn+' KB/s ('+r.net.msgIn+'/s)','#dfe6ff'],
    ['Ida y vuelta '+(r.rtt.n?r.rtt.avg+' ms (p95 '+r.rtt.p95+')':'—')+' · jitter '+r.jitter+' ms','#dfe6ff'],
    ['Llegada de compañeros cada '+r.arrival.ms+' ms (±'+r.arrival.dev+')','#dfe6ff'],
    ['Rol: '+({host:'anfitrión',guest:'invitado',solo:'solo'}[r.role]||r.role)+' · '+r.players+' jugador'+(r.players>1?'es':'')+' · '+r.enemies+' enemigos','#ffe9a0']];
  L.forEach((l,i)=>txt(l[0],x+10,y+16+i*18,i?11:10,l[1],'left',false));
}
