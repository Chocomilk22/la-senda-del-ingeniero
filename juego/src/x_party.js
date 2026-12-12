/* =====================================================================
   JUGAR JUNTOS · LA HISTORIA EN GRUPO (modo online)
   - En una sala, alguien crea el grupo y es su anfitrión: elige la partida
     (nueva, una de sus PARTIDAS ONLINE o una copia de su partida en solitario)
     y la dificultad. Los demás pulsan LISTO y todos empiezan a la vez.
   - Una sola historia: el anfitrión es la autoridad. Emite eventos numerados
     (empezar, portal, puerta, continuar, repetir, misiones…) y una foto de la
     historia; los demás le envían peticiones. Todo viaja como presencia («pt»).
   - Las partidas de grupo se guardan en PARTIDAS ONLINE, nunca en la partida
     en solitario.
   Lo que llega de otros jugadores se valida y se acota.
   ===================================================================== */
const PT={stage:'off',id:'',lead:0,lname:'',rdy:false,dif:'normal',src:'new',osi:-1,gid:'',sn:0,evs:[],req:[],rq:0,seen:{},
  h:null,lh:null,hT:0,go:null,paid:{},mates:[],gate:0,gateT0:0,gok:0,cr:0,nClear:0,leadMiss:0,pend:null,delT:0,delI:-1};
const PT_MAX=5,PT_TYPES=['go','ch','cl','nx','rt','vw','end','qa','qp','qx','qd','sd','vv'];
const PT_SRC={new:'Partida nueva',oslot:'Partida online guardada',solo:'Copia de tu partida en solitario'};

function ptOn(){return PT.stage==='juego'}
function ptLead(){return PT.stage!=='off'&&PT.lead===CO.tk}
function ptMembers(){const L=[];if(PT.stage==='off')return L;for(const R of OL.peers.values())if(R.P&&R.tk&&R.pt&&R.pt.i===PT.id&&R.pt.s)L.push(R);return L}
function ptLeadR(){for(const R of OL.peers.values())if(R.P&&R.tk===PT.lead&&R.pt&&R.pt.i===PT.id)return R;return null}
function ptInvites(){const L=[];if(PT.stage!=='off')return L;for(const R of OL.peers.values())if(R.P&&R.tk&&R.pt&&R.pt.s==='l'&&R.pt.L===R.tk)L.push(R);return L}
function ptRunning(){const L=[];if(PT.stage!=='off')return L;for(const R of OL.peers.values())if(R.P&&R.tk&&R.pt&&R.pt.s==='j'&&R.pt.L===R.tk)L.push(R);return L}
function ptReset(){Object.assign(PT,{vvGo:null,late:false,leadAt:0,hAt:0,adT:0,adCD:0,stage:'off',id:'',lead:0,lname:'',rdy:false,src:'new',osi:-1,gid:'',sn:0,evs:[],req:[],rq:0,seen:{},h:null,lh:null,go:null,paid:{},mates:[],gate:0,gok:0,cr:0,pend:null})}
function ptNames(){return ptMembers().map(R=>R.name)}

/* ---------------- presencia ---------------- */
function ptState(){
  if(PT.stage==='off')return null;
  const o={i:PT.id,L:PT.lead,s:PT.stage==='juego'?'j':'l',r:PT.rdy?1:0};
  if(PT.gok)o.g=PT.gok;if(PT.cr)o.c=PT.cr;
  if(ptLead()){o.d=PT.dif;o.o=PT.src;if(PT.gid)o.gid=PT.gid;if(PT.evs.length)o.e=PT.evs;if(PT.h)o.h=PT.h}
  else if(PT.req.length)o.q=PT.req;
  return o;
}
function ptStr(v,n){return typeof v==='string'?v.replace(/[^a-z0-9-]/g,'').slice(0,n):''}
function ptRecv(R,pr){
  const t=pr&&pr.pt;if(!t||typeof t!=='object'){R.pt=null;return}
  const L=(a,n,m)=>Array.isArray(a)?a.filter(x=>Array.isArray(x)&&x.length>=n&&coN(x[0],1,1e9)!=null&&PT_TYPES.includes(x[1])).slice(-m):[];
  R.pt={i:ptStr(t.i,12),L:coN(t.L,1,4e9)||0,s:t.s==='j'?'j':t.s==='l'?'l':'',r:t.r?1:0,g:coN(t.g,0,1e9)||0,c:coN(t.c,0,1e9)||0,
    d:typeof t.d==='string'&&DIFS[t.d]?t.d:'normal',o:PT_SRC[t.o]?t.o:'new',gid:ptStr(t.gid,24),e:L(t.e,2,8),q:L(t.q,2,6),h:ptCleanH(t.h)};
  if(PT.stage==='off'||R.pt.i!==PT.id)return;
  if(R.tk===PT.lead&&!ptLead())ptFromLead(R);
  else if(ptLead())ptFromMem(R);
}
/* foto de la historia que manda el anfitrión */
function ptCleanH(h){
  if(!h||typeof h!=='object')return null;const n=(v,a,b)=>coN(v,a,b);
  const o={p:clamp(n(h.p,0,99)|0,0,LV.length),dn:n(h.dn,0,2**30)|0,hc:clamp(n(h.hc,0,40)|0,0,40),tod:n(h.tod,0,1),w:null,qs:{},sh:[]};
  if(Array.isArray(h.w)&&n(h.w[0],0,1e4)!=null&&n(h.w[1],0,1e4)!=null)o.w=[h.w[0],h.w[1]];
  if(h.qs&&typeof h.qs==='object')for(const q of SQ){const a=h.qs[q.id];if(Array.isArray(a))o.qs[q.id]=[clamp(n(a[0],0,3)|0,0,3),clamp(n(a[1],0,99)|0,0,99),n(a[2],0,2**20)|0]}
  if(Array.isArray(h.sh)&&typeof SHR!=='undefined')o.sh=h.sh.filter(id=>typeof id==='string'&&SHR.some(s=>s.id===id)).slice(0,12);
  return o;
}
function ptBits(a){return (a||[]).reduce((m,v,i)=>v&&i<30?m|(1<<i):m,0)}
function ptUnbits(m,n){return Array.from({length:n},(_,i)=>!!(m>>i&1))}
function ptQs(qs){const o={},C={active:1,ready:2,done:3};for(const q of SQ){const s=qs&&qs[q.id];if(s&&C[s.st])o[q.id]=[C[s.st],s.n|0,ptBits((s.p||[]).reduce((a,k)=>{a[k]=1;return a},[]))]}return o}
function ptStoryOf(s){
  const sh=s&&s.av&&s.av.shr?Object.keys(s.av.shr).filter(k=>s.av.shr[k]&&s.av.shr[k].done):[];
  return {p:s.prog|0,dn:ptBits(s.done),hc:s.hc|0,tod:Math.round((s.tod==null?.1:s.tod)*100)/100,w:s.wpos?[Math.round(s.wpos.x*10)/10,Math.round(s.wpos.y*10)/10]:null,qs:ptQs(s.qs),sh};
}
function ptStory(){
  if(!G||!G.p)return PT.h;
  const sh=G.av&&G.av.shr?Object.keys(G.av.shr).filter(k=>G.av.shr[k]&&G.av.shr[k].done):[];
  const w=G.L&&G.L.world?{x:G.p.x/T,y:G.p.y/T}:G.wpos;
  return {p:G.prog|0,dn:ptBits(G.done),hc:G.hc|0,tod:Math.round((G.tod==null?.1:G.tod)*100)/100,w:w?[Math.round(w.x*10)/10,Math.round(w.y*10)/10]:null,qs:ptQs(G.qs),sh};
}

/* ---------------- eventos y peticiones ---------------- */
function ptEmit(type,arg){
  if(!ptLead())return;const ev=[++PT.sn,type,arg==null?0:arg];
  PT.evs.push(ev);if(PT.evs.length>8)PT.evs.shift();
  if(ptOn()||type==='go')PT.h=ptOn()?ptStory():PT.h;
  ptApply(ev);
}
function ptReq(type,arg){
  if(PT.stage==='off')return;
  if(ptLead()){ptOnReq(null,type,arg);return}
  PT.req.push([++PT.rq,type,arg==null?0:arg]);if(PT.req.length>6)PT.req.shift();OL.wantAct=true;
}
function ptFromLead(R){
  const P=R.pt;PT.lname=R.name;
  if(P.h){PT.lh=P.h;if(ptOn())ptAdopt(P.h)}
  PT.dif=P.d;PT.src=P.o;if(P.gid)PT.gid=P.gid;
  const evs=P.e.slice().sort((a,b)=>a[0]-b[0]);
  for(const ev of evs){if(ev[0]<=PT.sn)continue;PT.sn=ev[0];ptApply(ev)}
}
function ptFromMem(R){
  const P=R.pt,k=R.tk,last=PT.seen[k];
  if(last==null){PT.seen[k]=P.q.reduce((m,x)=>Math.max(m,x[0]),0);return}   /* lo anterior a unirse no se aplica */
  for(const x of P.q.slice().sort((a,b)=>a[0]-b[0])){if(x[0]<=PT.seen[k])continue;PT.seen[k]=x[0];ptOnReq(R,x[1],x[2])}
  if(!PT.mates.includes(R.name))PT.mates.push(R.name);
}
/* el anfitrión valida cada petición y la convierte en evento */
function ptOnReq(R,type,arg){
  const PTR=typeof PT_REQ!=='undefined'?PT_REQ[type]:null;
  if(PTR)PTR(R,arg);
}
const PT_REQ={};
const PT_APPLY={};
function ptApply(ev){const f=PT_APPLY[ev[1]];if(f)try{f(ev[2],ev[0])}catch(e){console.warn('grupo',ev[1],e)}}

/* ---------------- vestíbulo ---------------- */
function ptCreate(){
  if(!OL.sala){uiToast('Entra primero a una sala',2.4);return}
  ptReset();PT.stage='lobby';PT.id=olRand()+olRand();PT.lead=CO.tk;PT.lname=olNick();PT.rdy=true;PT.dif=DIF||'normal';PT.src='new';PT.osi=-1;
  OL.wantAct=true;
}
function ptPropose(src,dif,osi){
  if(!ptLead()||PT.stage!=='lobby')return;
  if(!PT_SRC[src])src='new';if(src==='solo'&&!SV.slot)src='new';
  const L=SV.oslots||[];if(src==='oslot'&&!L[osi])src='new';
  PT.src=src;PT.osi=src==='oslot'?osi:-1;PT.dif=src==='oslot'?(DIFS[L[osi].dif]?L[osi].dif:'normal'):src==='solo'?(DIFS[SV.slot.dif]?SV.slot.dif:'normal'):(DIFS[dif]?dif:'normal');
}
function ptJoin(R){
  if(!R||!R.pt||!R.tk)return;
  ptReset();PT.stage=R.pt.s==='j'?'juego':'lobby';PT.id=R.pt.i;PT.lead=R.tk;PT.lname=R.name;PT.rdy=false;PT.dif=R.pt.d;PT.src=R.pt.o;PT.gid=R.pt.gid;
  PT.sn=R.pt.e.reduce((m,x)=>Math.max(m,x[0]),0);   /* no se repite lo que ya pasó */
  if(PT.stage==='juego'&&typeof ptLateJoin==='function')ptLateJoin(R);
  OL.wantAct=true;
}
function ptSetReady(b){if(PT.stage==='lobby'&&!ptLead()){PT.rdy=!!b;OL.wantAct=true}}
function ptLeave(){
  if(PT.stage==='off')return;const was=ptOn();
  if(was&&G&&G.p)ptSave();
  if(ptLead()&&PT.stage==='lobby'){ptReset();return}
  ptReset();OL.wantAct=true;
  if(was){if(CINE)cineEnd();toTitle();uiToast('Saliste del grupo: tu partida online quedó guardada',3.2)}
}
function ptCanStart(){const M=ptMembers();return ptLead()&&PT.stage==='lobby'&&M.some(R=>R.pt.s==='l'&&R.pt.r)}
function ptStart(){
  if(!ptCanStart()){uiToast('Espera a que al menos un compañero esté LISTO',2.6);return}
  const L=SV.oslots||[];let s=null;
  if(PT.src==='oslot'&&L[PT.osi]){s=L[PT.osi];PT.gid=s.gid;PT.paid=Object.assign({},s.paid||{});PT.mates=(s.mates||[]).slice(0,8)}
  else{PT.gid=PT.id+'-'+Date.now().toString(36);if(PT.src==='solo'&&SV.slot)s=JSON.parse(JSON.stringify(SV.slot))}
  PT.base=s;PT.h=s?ptStoryOf(s):null;
  for(const n of ptNames())if(!PT.mates.includes(n))PT.mates.push(n);
  ptEmit('go',{d:PT.dif,s:PT.src,gid:PT.gid,t:3});
}
PT_APPLY.go=(a,sn)=>{PT.goSn=sn;
  if(!a||typeof a!=='object')return;
  PT.dif=DIFS[a.d]?a.d:'normal';PT.src=PT_SRC[a.s]?a.s:'new';if(typeof a.gid==='string'&&a.gid)PT.gid=ptStr(a.gid,24);
  if(PT.stage==='lobby'&&!ptLead()&&!PT.rdy){ptReset();OL.wantAct=true;uiToast('El grupo empezó sin ti: puedes unirte cuando quieras desde JUGAR JUNTOS',3.4);return}   /* quien no estaba listo se queda fuera */
  PT.go={at:performance.now()+clamp(coN(a.t,0,5)||3,0,5)*1000};sfx('select');
};
function ptTick(dt){
  if(PT.stage==='off')return;
  if(!OL.sala){if(ptOn()){if(G&&G.p)ptSave();uiToast('Sin conexión con la sala: tu partida online quedó guardada',3.4)}ptReset();return}
  if(PT.go&&performance.now()>=PT.go.at){PT.go=null;uiGo(ptBegin,'PREPARANDO LA AVENTURA EN GRUPO')}
  const now=performance.now();
  if(ptLead()&&ptOn()&&now-(PT.hAt||0)>1000){PT.hAt=now;PT.h=ptStory()}
  if(!ptLead()){
    if(ptLeadR()||!PT.leadAt)PT.leadAt=now;else if(PT.stage==='lobby'&&now-PT.leadAt>4000){ptReset();uiToast('El anfitrión cerró el grupo',2.8)}
    if(ptOn())ptRelay(dt);
  }
  if(typeof ptGateTick==='function')ptGateTick(dt);
  if(typeof ptAllDownTick==='function')ptAllDownTick(dt);
  if(PT.delT>0){PT.delT-=dt;if(PT.delT<=0)PT.delI=-1}
}
/* empieza la partida del grupo en este equipo */
function ptBegin(){
  if(CINE)cineEnd();
  if(PT.stage!=='juego'&&G&&G.p&&G.L&&state!=='title'&&state!=='victory'&&!G.pvp)saveGame();   /* tu partida en solitario, como siempre */
  setDif(PT.dif);PT.stage='juego';PT.rdy=true;UI.panel=null;state='play';
  const own=(SV.oslots||[]).find(o=>o.gid===PT.gid)||null;if(own&&!ptLead())PT.paid=Object.assign({},own.paid||{});
  if(PT.src==='new'&&!PT.late)newGame();
  else{
    let s;
    if(ptLead()&&PT.base)s=JSON.parse(JSON.stringify(PT.base));
    else{const h=PT.lh||{p:0,dn:0,hc:0,tod:.1,w:null,qs:{},sh:[]};
      s=Object.assign({score:0,capital:0,hp:99,av:null,reg:{},ev:{}},own?JSON.parse(JSON.stringify(own)):{});
      Object.assign(s,{dif:PT.dif,lvl:0,name:NAME,world:true,prog:h.p,done:ptUnbits(h.dn,LV.length),hc:h.hc,tod:h.tod,qs:ptUnQs(h.qs,s.qs),wpos:h.w?{x:h.w[0]+1.6,y:h.w[1]+.8}:null,wsc:WSC,wv:3});
      s.av=s.av||null;if(h.sh.length){s.av=s.av||{inv:{pocion:2,cafe:1},mem:[],shr:{},quick:'pocion',seen:{}};s.av.shr=s.av.shr||{};for(const id of h.sh)s.av.shr[id]=Object.assign(s.av.shr[id]||{},{done:1})}}
    gFromSlot(s);enterWorld(s.wpos?{}:{at:Math.min(G.prog,LV.length-1)});
  }
  PT.inCh=0;PT.clSn=0;PT.cr=0;ptGateOpen(PT.goSn||PT.sn);
  PT.late=false;G.grp=PT.gid;ptSave();OL.wantAct=true;
  banner('¡JUGANDO EN GRUPO!','#7dffb0',2.2);
}
/* estado de misiones a partir de la foto (sin perder lo propio que no viene en ella) */
function ptUnQs(qs,base){
  const o=JSON.parse(JSON.stringify(base||{})),N=['','active','ready','done'];
  for(const id in qs){const a=qs[id],q=SQ.find(x=>x.id===id);if(!q)continue;const p=[];for(let k=0;k<20;k++)if(a[2]>>k&1)p.push(k);o[id]=Object.assign(o[id]||{},{st:N[a[0]]||'active',n:a[1],p})}
  return o;
}
/* el invitado adopta la historia del anfitrión */
function ptAdopt(h){
  if(!G||!G.p||!h)return;
  if(h.p>(G.prog|0))G.prog=h.p;
  const dn=ptUnbits(h.dn,LV.length);G.done=G.done||[];for(let i=0;i<dn.length;i++)if(dn[i])G.done[i]=true;
  if((h.hc|0)>(G.hc|0)){const d=(h.hc|0)-(G.hc|0);G.hc=h.hc|0;G.maxhp+=2*d;G.hp=G.maxhp;G.p.hp=Math.min(G.maxhp,G.p.hp+2*d)}
  if(h.tod!=null&&G.tod!=null&&Math.abs(h.tod-G.tod)>.03&&Math.abs(h.tod-G.tod)<.97)G.tod=h.tod;
  if(typeof ptAdoptQuests==='function')ptAdoptQuests(h);
}

/* ---------------- PARTIDAS ONLINE ---------------- */
function ptSave(){
  /* fuera del grupo (por ejemplo, tras salir de la sala) la partida sigue siendo online: se guarda en su entrada */
  const gid=ptOn()?PT.gid:G&&G.grp;if(!G||!G.p||!gid)return false;
  const L=SV.oslots||(SV.oslots=[]),old=L.find(o=>o.gid===gid)||{},s=slotData();s.gid=gid;s.t=Date.now();
  if(ptOn()){s.lead=PT.lname||olNick();s.mates=PT.mates.concat(ptNames().filter(n=>!PT.mates.includes(n))).slice(0,8);s.paid=PT.paid}
  else{s.lead=old.lead||olNick();s.mates=old.mates||[];s.paid=old.paid||{}}
  const i=L.findIndex(o=>o.gid===gid);
  if(i>=0)L[i]=s;else{if(L.length>=PT_MAX){let o=0;L.forEach((x,k)=>{if((x.t||0)<(L[o].t||0))o=k});L.splice(o,1)}L.push(s)}
  saveSV();return true;
}
function ptSlotLine(s){
  const who=(s.mates&&s.mates.length?'Con '+s.mates.slice(0,3).join(', '):'Grupo de '+(s.lead||'?'));
  const d=new Date(s.t||0),f=('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);
  return [who,'Capítulo '+Math.min((s.prog|0)+1,LV.length)+' · '+((DIFS[s.dif]||DIFS.normal).n)+' · '+f];
}
function ptDelSlot(i){
  if(PT.delI!==i){PT.delI=i;PT.delT=3;uiToast('Pulsa otra vez BORRAR para confirmar',2.6);return}
  const L=SV.oslots||[];if(!L[i])return;if(ptOn()&&L[i].gid===PT.gid){uiToast('No puedes borrar la partida que estás jugando',2.6);return}
  L.splice(i,1);PT.delI=-1;saveSV();sfx('select');uiToast('Partida online borrada',2);
}
function drawOSlots(){
  dim();panel(170,36,620,470);txt('PARTIDAS ONLINE',480,68,24,'#ffd84a','center',true,FSER);
  txt('Solo se juegan en grupo, desde JUGAR JUNTOS. Tu partida en solitario no cambia.',480,96,11,'#9fb4ff','center',false);
  const L=SV.oslots||[];
  if(!L.length)txt('Todavía no tienes partidas online.',480,200,14,'#cfd8ff','center');
  L.forEach((s,i)=>{const [a,b]=ptSlotLine(s),y=118+i*62;
    uiBtn('',200,y,430,54,()=>{},{draw:(bx,by,bw,bh)=>{txt(a,bx+16,by+18,14,'#fff','left');txt(b,bx+16,by+38,11,'#9fb4ff','left',false)}});
    uiBtn(PT.delI===i?'¿SEGURO?':'BORRAR',640,y+10,120,34,()=>ptDelSlot(i),{sz:12})});
  uiBtn('VOLVER  [ESC]',380,462,200,32,()=>uiOpen('online'),{sz:12});
}

/* ---------------- panel JUGAR JUNTOS ---------------- */
function ptOpen(){uiOpen('party')}
function drawParty(){
  dim();panel(150,30,660,480);txt('JUGAR JUNTOS',480,62,24,'#ffd84a','center',true,FSER);
  const back=()=>uiBtn('VOLVER  [ESC]',380,466,200,30,()=>uiOpen('online'),{sz:12});
  if(!OL.sala){txt('Entra primero a una sala desde MODO ONLINE.',480,200,14,'#cfd8ff','center');back();return}
  if(PT.go){txt('¡Empezamos en '+Math.max(1,Math.ceil((PT.go.at-performance.now())/1000))+'!',480,240,34,'#7dffb0','center',true,FSER);return}
  if(PT.stage==='off'){
    txt('Toda la historia juntos: misma dificultad, mismos enemigos, misiones y capítulos a la vez.',480,90,11,'#9fb4ff','center',false);
    const inv=ptInvites(),run=ptRunning();let y=116;
    inv.slice(0,3).forEach(R=>{uiBtn('',190,y,580,40,()=>ptJoin(R),{draw:(bx,by,bw,bh)=>{txt(R.name+' te invita · '+(DIFS[R.pt.d]||DIFS.normal).n+' · '+PT_SRC[R.pt.o],bx+16,by+bh/2,13,'#fff','left');txt('UNIRME',bx+bw-16,by+bh/2,13,'#7dffb0','right')}});y+=46});
    run.slice(0,2).forEach(R=>{uiBtn('',190,y,580,40,()=>ptJoin(R),{draw:(bx,by,bw,bh)=>{txt('Grupo de '+R.name+' en marcha',bx+16,by+bh/2,13,'#fff','left');txt('UNIRSE AL GRUPO',bx+bw-16,by+bh/2,13,'#7dffb0','right')}});y+=46});
    if(!inv.length&&!run.length)txt('Nadie te ha invitado todavía.',480,140,12,'#8890a8','center',false);
    uiBtn('CREAR GRUPO (SERÁS EL ANFITRIÓN)',290,Math.max(y+10,200),380,40,ptCreate,{sz:14});
    uiBtn('PARTIDAS ONLINE',380,Math.max(y+60,250),200,32,()=>uiOpen('oslots'),{sz:12});
    back();return;
  }
  const M=ptMembers();
  if(PT.stage==='lobby'&&ptLead()){
    txt('PARTIDA',480,92,12,'#ffd84a','center');
    const L=SV.oslots||[];
    const opt=(x,y,w,lab,src,osi,off)=>{const on=PT.src===src&&(src!=='oslot'||PT.osi===osi);uiBtn('',x,y,w,30,()=>ptPropose(src,PT.dif,osi),{off,draw:(bx,by,bw,bh)=>txt((on?'● ':'')+lab,bx+bw/2,by+bh/2,11,on?'#7dffb0':off?'#777':'#dfe6ff','center')})};
    opt(190,102,140,'NUEVA','new',-1,false);opt(338,102,282,'COPIAR MI PARTIDA EN SOLITARIO','solo',-1,!SV.slot);
    L.slice(0,PT_MAX).forEach((o,i)=>opt(190+i*118,138,112,'CAP. '+Math.min((o.prog|0)+1,LV.length)+' · '+String((o.mates&&o.mates[0])||o.lead||'?').slice(0,8),'oslot',i,false));
    if(!L.length)txt('Sin partidas online guardadas',480,153,10,'#8890a8','center',false);
    if(PT.src!=='oslot'&&L.length>=PT_MAX)txt('PARTIDAS ONLINE está llena: se sustituirá la más antigua (puedes borrar una antes).',480,180,10,'#ffb08a','center',false);
    txt('DIFICULTAD'+(PT.src!=='new'?' (la de la partida elegida)':''),480,200,12,'#ffd84a','center');
    DIFK.forEach((k,i)=>{const d=DIFS[k],on=PT.dif===k;uiBtn('',190+i*148,212,140,30,()=>ptPropose(PT.src,k,PT.osi),{off:PT.src!=='new',draw:(bx,by,bw,bh)=>txt((on?'● ':'')+d.n,bx+bw/2,by+bh/2,12,on?d.c:PT.src!=='new'?'#777':'#dfe6ff','center')})});
    txt('COMPAÑEROS',480,264,12,'#ffd84a','center');
    if(!M.length)txt('Esperando a que alguien de la sala se una…',480,288,12,'#8890a8','center',false);
    M.slice(0,4).forEach((R,i)=>{const y2=288+i*20;txt(R.name,330,y2,13,'#fff','left');txt(R.pt.s==='l'&&R.pt.r?'LISTO':'esperando…',630,y2,12,R.pt.r?'#7dffb0':'#ffb08a','right',false)});
    uiBtn('EMPEZAR',300,380,170,38,ptStart,{off:!ptCanStart(),sz:16});
    uiBtn('CANCELAR GRUPO',490,380,170,38,ptLeave,{sz:12});
    back();return;
  }
  const lead=ptLead()?olNick():PT.lname||'…';
  txt((ptOn()?'GRUPO EN MARCHA':'GRUPO DE '+lead.toUpperCase()),480,100,18,'#7dffb0','center',true);
  txt('Anfitrión: '+lead+' · '+(DIFS[PT.dif]||DIFS.normal).n+' · '+PT_SRC[PT.src],480,126,12,'#cfd8ff','center',false);
  const rows=[['Tú',ptOn()?olZoneName(olZone()):PT.rdy?'LISTO':'sin confirmar']];for(const R of M)rows.push([R.name,R.pt.s==='j'?olZoneName(R.P.z):R.pt.r?'LISTO':'esperando…']);
  rows.slice(0,5).forEach((r,i)=>{const y2=170+i*20;txt(r[0],330,y2,13,'#fff','left');txt(r[1],630,y2,12,'#9fb4ff','right',false)});
  if(PT.stage==='lobby'&&!ptLead()){
    txt('Espera a que '+lead+' pulse EMPEZAR. Todos entraréis a la vez.',480,290,12,'#9fb4ff','center',false);
    uiBtn(PT.rdy?'NO ESTOY LISTO':'¡LISTO!',300,330,170,40,()=>ptSetReady(!PT.rdy),{sz:16});
  }
  uiBtn('SALIR DEL GRUPO',490,330,170,40,ptLeave,{sz:12});
  back();
}
/* aviso de cuenta atrás y de espera, encima de todo */
function ptDraw(){
  if(PT.go&&UI.panel!=='party'){const n=Math.max(1,Math.ceil((PT.go.at-performance.now())/1000));ctx.fillStyle='rgba(4,6,18,.55)';ctx.fillRect(0,200,960,110);txt('¡JUGAR JUNTOS! Empezamos en '+n,480,255,30,'#7dffb0','center',true,FSER)}
  if(typeof ptGateDraw==='function')ptGateDraw();
  if(typeof tcHUD==='function'){tcHUD();tcDraw()}
  if(typeof emoDraw==='function')emoDraw();if(typeof perfDraw==='function')perfDraw();
}

/* ---------------- la historia juntos: portales, puerta, continuar ---------------- */
function ptMeReady(){return !CINE&&state!=='cine'&&state!=='fade'&&state!=='title'&&!(typeof FADE!=='undefined'&&FADE.fn)&&!PT.chGo}
function ptGateOpen(sn){PT.gate=sn|0;PT.gateT0=performance.now();PT.gok=0}
function ptWaitingFor(){
  if(!ptOn()||!PT.gate||PT.gok<PT.gate||performance.now()-PT.gateT0>30000)return [];
  return ptMembers().filter(R=>R.pt.s==='j'&&R.pt.g<PT.gate).map(R=>R.name);
}
function ptFrozen(){return state==='play'&&ptWaitingFor().length>0}
function ptGateTick(dt){
  if(!ptOn())return;
  if(PT.gate&&PT.gok<PT.gate&&ptMeReady()){PT.gok=PT.gate;OL.wantAct=true}
  if(PT.chGo&&performance.now()>=PT.chGo.at){const c=PT.chGo;PT.chGo=null;ptGoChapter(c.li,c.sn)}
  if(PT.vvGo&&performance.now()>=PT.vvGo.at){const v=PT.vvGo;PT.vvGo=null;ptGoValley(v.sn)}
  /* pantalla de capítulo completado: el anfitrión continúa cuando todos están listos (o a los 30 s) */
  if(ptLead()&&PT.clSn&&PT.nxFor!==PT.clSn){
    const M=ptMembers().filter(R=>R.pt.s==='j'),me=PT.cr>=PT.clSn,ready=M.filter(R=>R.pt.c>=PT.clSn).length+(me?1:0);
    if(ready>0&&!PT.nxT0)PT.nxT0=performance.now();
    if((me&&ready===M.length+1)||(PT.nxT0&&performance.now()-PT.nxT0>30000)){PT.nxFor=PT.clSn;ptEmit('nx',PT.clSn)}
  }
}
function ptGoChapter(li,sn){
  if(!G||!G.p)return;
  if(CINE)cineEnd();UI.panel=null;if(state!=='play'){state='play';FADE.fn=null}
  const go=()=>{G.wpos={x:LMK[li].x,y:LMK[li].y+2.6};startLevel(li);PT.inCh=sn;PT.nClear=0;PT.clSn=0;PT.cr=0;PT.nxT0=0;ptGateOpen(sn)};
  sfx('reveal');if(typeof fadeTo==='function'&&!FADE.fn&&state==='play')fadeTo(go);else go();
}
PT_REQ.ch=(R,a)=>{
  const li=coN(a,0,LV.length-1);if(li==null||!G||!G.L||!G.L.world||PT.chGo)return;
  if((li|0)>Math.min(G.prog|0,LV.length-1))return;
  ptEmit('ch',{n:li|0,by:R?R.name:olNick()});
};
PT_APPLY.ch=(a,sn)=>{
  const li=coN(a&&a.n,0,LV.length-1);if(li==null)return;const by=a&&typeof a.by==='string'?olClean(a.by):'';
  PT.chGo={li:li|0,sn,at:performance.now()+5000,by};
  banner((by?by+' entra':'Entráis')+' al capítulo '+((li|0)+1),'#7dffb0',2.4);sfx('select');
};
function ptClear(){   /* llamado desde levelClear */
  if(!ptOn())return;PT.nClear=(PT.nClear|0)+1;ptReq('cl',G.lvl|0);
}
PT_REQ.cl=(R,a)=>{if(!G||!G.L||G.L.world)return;const key=PT.inCh||-1;if(PT.clFor===key)return;PT.clFor=key;ptEmit('cl',G.lvl|0)};
PT_APPLY.cl=(a,sn)=>{
  PT.clSn=sn;PT.nxT0=0;
  if(!G||!G.L||G.L.world||state==='clear'||state==='victory')return;
  if(CINE)cineEnd();UI.panel=null;if(G.p.downT>0)G.p.downT=0;G.p.dead=false;state='play';levelClear();
};
function ptClearReady(){if(!ptOn()||state!=='clear')return;PT.cr=PT.clSn||PT.cr||1;OL.wantAct=true;sfx('select')}
function ptContinue(){if(ptOn())ptClearReady();else uiGo(nextLevel,'SIGUIENTE CAPÍTULO')}
PT_APPLY.nx=(a,sn)=>{
  PT.clSn=0;PT.cr=0;PT.nxT0=0;
  if(!G||!G.L||G.L.world)return;
  if(state!=='clear'){if(CINE)cineEnd();levelClear()}
  UI.panel=null;uiGo(()=>{nextLevel();ptGateOpen(sn)},'SIGUIENTE CAPÍTULO');
};
function ptGateDraw(){
  if(!ptOn())return;
  if(PT.vvGo){const n=Math.max(1,Math.ceil((PT.vvGo.at-performance.now())/1000));txt('Volvéis al valle con el grupo · '+n,480,120,18,'#ffe9a0','center',true,FSER)}
  if(PT.chGo){const n=Math.max(1,Math.ceil((PT.chGo.at-performance.now())/1000));txt((PT.chGo.by?PT.chGo.by+' entra':'Entráis')+' al capítulo '+(PT.chGo.li+1)+' · '+n,480,120,18,'#7dffb0','center',true,FSER)}
  const W=ptWaitingFor();
  if(W.length&&state==='play'){const left=Math.max(0,Math.ceil(30-(performance.now()-PT.gateT0)/1000));ctx.fillStyle='rgba(4,6,18,.55)';ctx.fillRect(0,236,960,64);
    txt('Esperando a '+W.slice(0,3).join(', ')+'…',480,262,20,'#ffe9a0','center',true,FSER);txt('El grupo sigue en '+left+' s',480,286,11,'#cfd8ff','center',false)}
  if(state==='clear'&&PT.cr){const M=ptMembers().filter(R=>R.pt.s==='j'&&!(R.pt.c>=PT.cr)).map(R=>R.name);
    ctx.fillStyle='rgba(4,6,18,.6)';ctx.fillRect(0,466,960,40);txt(M.length?'Esperando a '+M.slice(0,3).join(', ')+' para continuar…':'¡Continuamos!',480,486,15,'#7dffb0','center',true)}
}

/* ---------------- caen todos: el grupo reaparece junto ---------------- */
function ptAllDownTick(dt){
  if(!ptLead()||!ptOn()||!G||!G.p||!G.L)return;
  const now=performance.now();if(now<(PT.adCD||0))return;
  const M=coPeers();
  if(G.p.downT>0&&M.length&&M.every(R=>R.dw>0)){if(!PT.adT)PT.adT=now;if(now-PT.adT>1000){PT.adT=0;PT.adCD=now+6000;ptEmit(G.L.world?'vw':'rt',G.L.world?0:G.lvl|0)}}
  else PT.adT=0;
}
PT_APPLY.vw=()=>{
  PT.vwN=(PT.vwN|0)+1;if(!G||!G.p||!G.L||!G.L.world)return;
  const p=G.p,k=ptLead()?0:1+((CO.tk>>3)%3);const [x,y]=freeNear(VILLAGE.x+4.5+k*1.2,VILLAGE.y+.5+(k&1)*1.2);
  p.x=x*T;p.y=y*T;p.dead=false;p.downT=0;p.hp=G.maxhp;p.inv=2;p.kx=p.ky=0;G.c3={x:p.x,y:p.y,vx:0,vy:0};if(p.an){p.an.px=p.x;p.an.py=p.y}
  for(const e of G.enemies)if(e.loc)e.dead=true;
  ring(p.x,p.y,40,'#7dffb0');sfx('heart');banner('EL GRUPO VUELVE A LA ALDEA','#7dffb0',2.4);
};
PT_APPLY.rt=(a,sn)=>{
  if(!G||!G.p||!G.L||G.L.world||(G.lvl|0)!==(coN(a,0,99)|0))return;
  if(CINE)cineEnd();UI.panel=null;G.p.downT=0;G.p.dead=false;state='play';
  PT.inCh=sn;PT.nClear=0;PT.clSn=0;PT.cr=0;retry();ptGateOpen(sn);banner('EL GRUPO REPITE EL CAPÍTULO','#ffe9a0',2.4);
};

/* ---------------- misiones secundarias y santuarios del grupo ---------------- */
function ptQ(id){return typeof id==='string'?SQ.find(q=>q.id===id):null}
function ptMine(by){return !by||by===olNick()}
PT_REQ.qa=(R,id)=>{const q=ptQ(id);if(!q||(G.prog|0)<q.u)return;ptEmit('qa',{id,by:R?R.name:olNick()})};
PT_REQ.qp=(R,a)=>{if(!Array.isArray(a))return;const q=ptQ(a[0]),k=coN(a[1],0,19);if(!q||k==null)return;ptEmit('qp',[q.id,k|0,R?R.name:olNick()])};
PT_REQ.qd=(R,id)=>{const q=ptQ(id);if(!q)return;ptEmit('qd',{id,by:R?R.name:olNick()})};
PT_REQ.sd=(R,id)=>{if(typeof SHR==='undefined'||!SHR.some(s=>s.id===id))return;ptEmit('sd',{id,by:R?R.name:olNick()})};
function ptWorld(){return G&&G.p&&G.L}
PT_APPLY.qa=(a)=>{
  const q=ptQ(a&&a.id);if(!q||!ptWorld())return;const by=a.by?olClean(a.by):'';
  if(!qS(q.id)&&G.npcs){questActivate(q);banner('NUEVA MISIÓN: '+q.n.toUpperCase(),'#9fd8ff',2.4);if(!ptMine(by))msg(by+' aceptó la misión: '+q.d,4)}
};
PT_APPLY.qp=(a)=>{
  if(!Array.isArray(a)||!ptWorld())return;const q=ptQ(a[0]),k=coN(a[1],0,19)|0,by=typeof a[2]==='string'?olClean(a[2]):'';if(!q)return;
  let s=qS(q.id);if(!s){if(!G.npcs)return;s=questActivate(q)}if(s.st!=='active')return;
  s.p=s.p||[];if(!s.p.includes(k)){s.p.push(k);s.n=s.p.length;for(const it of G.qitems||[])if(it.q===q&&it.k===k)it.got=true;G.qitems=(G.qitems||[]).filter(it=>!it.got);
    if(!ptMine(by))fl(G.p.x,G.p.y-30,by+': '+q.n+' '+s.n+'/'+q.k,'#ffe27a');
    if(s.n>=q.k){s.st='ready';banner('¡Vuelve con '+q.g.n+'!','#7dffb0',2.4)}}
};
function ptQuestDone(q,by){
  let s=qS(q.id);if(!s){if(!G.npcs)return;s=questActivate(q)}
  if(!PT.paid[q.id]){PT.applying=1;let t='';try{t=completeQuest(q)}finally{PT.applying=0}PT.paid[q.id]=1;banner('¡MISIÓN COMPLETADA!','#ffe27a',2.4);msg(q.n+(t?' · '+t:''),3.4)}
  else{s.st='done';G.npcs=G.npcs.filter(n=>!(n.q===q&&n.role==='target'));G.qitems=G.qitems.filter(i=>i.q!==q)}
  for(const c of G.chests||[])if(c.q===q&&!c.open){c.open=true;c.t=0}
}
PT_APPLY.qd=(a)=>{const q=ptQ(a&&a.id);if(q&&ptWorld())ptQuestDone(q,a.by)};
function ptShrineDone(id,by){
  const s=typeof SHR!=='undefined'?SHR.find(x=>x.id===id):null;if(!s)return;const st=shrState(id);
  if(!PT.paid['s:'+id]){PT.applying=1;try{shrReward(s)}finally{PT.applying=0}PT.paid['s:'+id]=1;banner('¡SANTUARIO SUPERADO!','#ffe27a',2.4);msg(s.n+(by&&!ptMine(by)?' · lo superó '+by:'')+' · '+s.rw,3.4)}
  else{st.done=1;rtOf(s).st='done'}
}
PT_APPLY.sd=(a)=>{if(a&&ptWorld())ptShrineDone(a.id,a.by?olClean(a.by):'')};
/* la foto del anfitrión corrige cualquier diferencia (eventos perdidos, reconexiones) */
function ptAdoptQuests(h){
  if(!h||!ptWorld()||!G.L.world||ptLead())return;
  for(const id in h.qs){const q=ptQ(id),a=h.qs[id];if(!q)continue;let s=qS(id);
    if(!s){if(!G.npcs||(G.prog|0)<q.u)continue;s=questActivate(q)}
    if(a[0]===3){if(s.st!=='done')ptQuestDone(q,'');continue}
    if(q.t==='collect'){for(let k=0;k<20;k++)if(a[2]>>k&1&&!(s.p||[]).includes(k)){(s.p=s.p||[]).push(k);for(const it of G.qitems)if(it.q===q&&it.k===k)it.got=true}G.qitems=G.qitems.filter(it=>!it.got);s.n=s.p.length}
    else s.n=Math.max(s.n|0,a[1]|0);
    if(a[0]===2&&s.st==='active')s.st='ready';
  }
  for(const id of h.sh||[])if(!shrState(id).done||!PT.paid['s:'+id])ptShrineDone(id,'');
}

/* ---------------- unirse tarde, relevo del anfitrión ---------------- */
function ptLateJoin(R){
  /* entra con la historia del grupo y aparece donde está el anfitrión */
  PT.stage='lobby';PT.rdy=true;PT.lh=R.pt.h;PT.late=true;PT.goSn=PT.sn;
  const z=R.P&&R.P.z||'valle';
  uiGo(()=>{ptBegin();const n=/^c\d+$/.test(z)?+z.slice(1):-1;if(n>=0&&n<LV.length&&G&&G.p){PT.inCh=PT.sn;startLevel(n);ptGateOpen(PT.sn)}
    else if(G&&G.p&&R.q){const [x,y]=freeNear(R.q.x/T+1.4,R.q.y/T+.8);G.p.x=x*T;G.p.y=y*T;G.c3={x:G.p.x,y:G.p.y,vx:0,vy:0}}},'UNIÉNDOTE AL GRUPO');
}
function ptRelay(dt){
  const now=performance.now();if(ptLeadR()||!PT.leadAt){PT.leadAt=now;return}
  if(now-PT.leadAt<3000)return;
  /* el anfitrión se fue: lo sustituye quien tenga el número de jugador más bajo */
  const M=ptMembers().filter(R=>R.pt.s==='j'),nl=Math.min(CO.tk,...M.map(R=>R.tk));
  const was=PT.lname;PT.lead=nl;PT.leadAt=now;
  if(nl===CO.tk){PT.lname=olNick();PT.evs=[];PT.req=[];PT.seen={};PT.h=ptStory();PT.hT=0;banner('AHORA ERES EL ANFITRIÓN DEL GRUPO','#7dffb0',2.6)}
  else{const R=M.find(x=>x.tk===nl);PT.lname=R?R.name:'…';PT.req=[]}
  msg((was?was+' salió del grupo. ':'')+'Anfitrión: '+PT.lname,3);OL.wantAct=true;
}

/* ---------------- el anfitrión vuelve al valle con todo el grupo ---------------- */
function ptCanReturn(){return ptOn()&&ptLead()&&!!(G&&G.L&&!G.L.world)&&state!=='clear'&&state!=='victory'&&!PT.vvGo}
PT_REQ.vv=(R)=>{if(R||!ptCanReturn())return;ptEmit('vv',G.lvl|0)};
PT_APPLY.vv=(a,sn)=>{
  if(!G||!G.L||G.L.world||state==='clear'||state==='victory')return;
  PT.vvGo={at:performance.now()+5000,sn};banner('EL ANFITRIÓN VUELVE AL VALLE CON EL GRUPO','#ffe9a0',2.6);sfx('select');
};
function ptGoValley(sn){
  if(!G||!G.L||G.L.world||state==='clear'||state==='victory')return;
  if(CINE)cineEnd();UI.panel=null;if(state!=='play'){state='play';FADE.fn=null}
  const go=()=>{G.score=G.lvScore;G.capital=G.lvCap;G.hp=Math.max(G.hp,G.p.hp);G.p.dead=false;G.p.downT=0;enterWorld({at:G.lvl});PT.inCh=0;PT.clSn=0;PT.cr=0;ptGateOpen(sn)};
  if(!FADE.fn&&state==='play')fadeTo(go);else go();
}
