/* =====================================================================
   TRANSPORTE ONLINE POR WEBSOCKET (protocolo v1)
   Imita la interfaz del «room» de Claude que usa el modo online (OL):
   presence, peers, onPeers, onConnection, connected, join(nombre) → sala
   con las mismas llamadas y leave(). Así OL funciona igual dentro de Claude
   (room) y fuera de Claude (este servidor).
   - Latido cada 5 s; sin noticias en 15 s se reconecta.
   - Reconexión con espera creciente: 1, 2, 4, 8 y 15 s (con algo de azar).
   - Al reconectar vuelve a entrar a sus salas y reenvía su presencia.
   - Todo lo recibido se trata como no confiable (lo valida OL).
   ===================================================================== */
const WSR_DEF='wss://senda-salas.onrender.com/ws',WSR_PROTO=1,WSR_RE=/^[a-z0-9][a-z0-9_.-]{0,47}$/;
function wsrUrl(){
  try{const q=new URLSearchParams(location.search).get('srv');if(q&&/^wss?:\/\/[^\s]+$/.test(q))return q}catch(e){}
  if(typeof window.SENDA_WS==='string'&&/^wss?:\/\//.test(window.SENDA_WS))return window.SENDA_WS;
  /* en tu computadora o tu red local: el servidor que va con el juego; en la web publicada: el servidor de salas de Render */
  const h=location.hostname;if(/^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[?::1\]?)$/.test(h)||location.protocol!=='https:')return (location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws';
  return WSR_DEF;
}
function wsrCreate(){
  const S={ws:null,id:null,conn:false,dead:false,why:'',tries:0,retryAt:0,timer:null,lastRx:0,rq:0,wait:new Map(),rooms:new Map(),connL:[],ever:false,ping:null};
  const lag=()=>Math.max(0,+(window.NETLAG||0));
  const later=(f)=>{const d=lag();if(d)setTimeout(f,d);else f()};
  /* prueba: NETJIT añade a lo recibido un retraso aleatorio de 0..NETJIT ms sin desordenar (como una conexión irregular) */
  let jitAt=0;const laterIn=(f)=>{const j=Math.max(0,+(window.NETJIT||0));if(!j){later(f);return}const now=performance.now(),at=Math.max(jitAt,now+lag()+Math.random()*j);jitAt=at;setTimeout(f,at-now)};
  function raw(o){const s=JSON.stringify(o);NETST.bo+=s.length;NETST.mo++;later(()=>{if(S.ws&&S.ws.readyState===1)try{S.ws.send(s)}catch(e){}})}
  const sentOf=o=>{const js={};for(const k in o)js[k]=JSON.stringify(o[k]);return js};
  /* ---- una sala (el vestíbulo es la sala '') ---- */
  function mkRoom(name){
    const R={name,pres:new Map(),cache:new Map(),mine:{},peerL:[],connL:[],errL:[],snap:Object.freeze([]),dirty:true,queued:false,left:false,joined:name===''};
    R.build=()=>{const out=[];for(const [peer,p] of R.pres){const me=peer===S.id;let o=R.cache.get(peer);if(!o||o.presence!==p||o.isMe!==me){o=Object.freeze({peer,by:null,isMe:me,sameTab:me,kind:'viewer',guest:false,presence:p,updatedAt:Date.now()});R.cache.set(peer,o)}out.push(o)}
      for(const k of [...R.cache.keys()])if(!R.pres.has(k))R.cache.delete(k);R.snap=Object.freeze(out);R.dirty=false};
    R.fire=()=>{R.dirty=true;if(R.queued)return;R.queued=true;queueMicrotask(()=>{R.queued=false;if(R.left)return;R.build();const ch={peers:R.snap,joined:[],left:[],updated:[]};for(const f of R.peerL.slice())try{f(ch)}catch(e){console.warn('online',e)}})};
    R.api=Object.freeze({
      name,
      presence(patch){
        if(R.left)return Promise.reject({code:'invalid_argument',message:'Ya saliste de esta sala'});
        if(!patch||typeof patch!=='object')return Promise.reject({code:'invalid_argument',message:'Presencia no válida'});
        const cur=Object.assign({},R.mine);for(const k in patch){if(patch[k]===null)delete cur[k];else cur[k]=patch[k]}
        const js=sentOf(cur);let n=2;for(const k in js)n+=k.length+js[k].length+4;
        if(n>1365&&new TextEncoder().encode(JSON.stringify(cur)).length>4096)return Promise.reject({code:'invalid_argument',message:'Presencia de más de 4 KiB'});
        R.mine=Object.freeze(cur);if(S.id)R.pres.set(S.id,R.mine);R.fire();
        if(S.conn&&R.joined){
          /* con un servidor que entiende parches se envían solo las claves que cambiaron */
          if(S.pp&&R.sent){const ch={},del=[];let c=0;for(const k in js)if(R.sent[k]!==js[k]){ch[k]=cur[k];c++}for(const k in R.sent)if(!(k in js))del.push(k);
            if(c||del.length)raw(del.length?{t:'pp',room:name,p:ch,d:del}:{t:'pp',room:name,p:ch})}
          else raw({t:'pres',room:name,p:R.mine});
          R.sent=js}
        return Promise.resolve();
      },
      peers(){if(R.dirty)R.build();return R.snap},
      onPeers(fn,onErr){if(typeof fn!=='function')throw new TypeError('onPeers');R.peerL.push(fn);if(onErr)R.errL.push(onErr);
        queueMicrotask(()=>{if(R.dirty)R.build();try{fn({peers:R.snap,joined:R.snap,left:[],updated:[]})}catch(e){}});return()=>{R.peerL=R.peerL.filter(f=>f!==fn)}},
      onConnection(fn,onErr){if(typeof fn!=='function')throw new TypeError('onConnection');R.connL.push(fn);if(onErr)R.errL.push(onErr);queueMicrotask(()=>{try{fn(S.conn)}catch(e){}});return()=>{R.connL=R.connL.filter(f=>f!==fn)}},
      connected(){return S.conn},
      emit(){return Promise.reject({code:'not_permitted',message:'Solo presencia'})},
      on(){return()=>{}},
      join:name===''?(n=>wsrJoin(n)):undefined,
      leave:name===''?undefined:(()=>{if(R.left)return Promise.resolve();R.left=true;S.rooms.delete(name);if(S.conn)raw({t:'leave',room:name});return Promise.resolve()}),
      drop(){try{if(S.ws)S.ws.close()}catch(e){}},   /* pruebas: corta la conexión como si se cayera la red (se reconecta sola) */
      status(){return{conn:S.conn,ever:S.ever,dead:S.dead,why:S.why,retryIn:S.conn?0:Math.max(0,Math.ceil((S.retryAt-Date.now())/1000)),url:wsrUrl()}}
    });
    return R;
  }
  const lobby=mkRoom('');S.rooms.set('',lobby);
  /* secreto de esta pestaña: el servidor lo usa para reconocerla al reconectar (nadie más lo ve) */
  S.sid=(()=>{const b=new Uint8Array(16);try{crypto.getRandomValues(b)}catch(e){for(let i=0;i<16;i++)b[i]=Math.random()*256|0}return [...b].map(x=>x.toString(16).padStart(2,'0')).join('')})();
  /* al cerrar la pestaña se avisa para salir al momento (sin plazo de espera) */
  try{addEventListener('pagehide',()=>{if(S.ws&&S.ws.readyState===1)try{S.ws.send(JSON.stringify({t:'bye'}))}catch(e){}})}catch(e){}
  function wsrJoin(n){
    if(typeof n!=='string'||!WSR_RE.test(n))return Promise.reject({code:'invalid_argument',message:'Código de sala no válido'});
    if(S.dead)return Promise.reject({code:'not_granted',message:S.why});
    const ex=S.rooms.get(n);if(ex&&ex.joined)return Promise.resolve(ex.api);
    const R=ex||mkRoom(n);S.rooms.set(n,R);
    /* el plazo de 15 s corre desde que la petición sale de verdad (si no hay conexión, espera a reconectar) */
    return new Promise((ok,ko)=>{const rq=++S.rq,w={room:n,t:null};
      w.arm=()=>{clearTimeout(w.t);w.t=setTimeout(()=>{if(!S.wait.has(rq))return;S.wait.delete(rq);if(!R.joined){S.rooms.delete(n);if(S.conn)raw({t:'leave',room:n});ko({code:'upstream_error',message:'El servidor no respondió'})}},15000)};
      w.ok=()=>{clearTimeout(w.t);ok(R.api)};w.ko=e=>{clearTimeout(w.t);S.rooms.delete(n);ko(e)};
      S.wait.set(rq,w);R.rq=rq;if(S.conn){raw({t:'join',room:n,rq});w.arm()}});
  }
  function setConn(c){if(S.conn===c)return;S.conn=c;for(const R of S.rooms.values())for(const f of R.connL.slice())try{f(c)}catch(e){}}
  function fatal(code,msg){S.dead=true;S.why=msg;setConn(false);for(const R of S.rooms.values())for(const f of R.errL.slice())try{f({code,message:msg})}catch(e){}
    for(const w of S.wait.values())w.ko({code,message:msg});S.wait.clear();try{S.ws&&S.ws.close()}catch(e){}}
  function onMsg(m){
    S.lastRx=Date.now();if(!m||typeof m!=='object')return;
    if(m.t==='welcome'){S.id=String(m.id||'');S.tries=0;S.ever=true;S.why='';S.pp=!window.NOPP&&!!(m.caps&&m.caps.pp);
      for(const R of S.rooms.values()){R.pres.clear();if(R.name===''){R.joined=true}else if(R.joined||R.rq){R.joined=false;raw({t:'join',room:R.name,rq:R.rq||(R.rq=++S.rq)});const w=S.wait.get(R.rq);if(w)w.arm()}}
      setConn(true);lobby.sent=null;if(Object.keys(lobby.mine).length){raw({t:'pres',room:'',p:lobby.mine});lobby.sent=sentOf(lobby.mine)}return}
    if(m.t==='pong'){const r=Date.now()-(+m.n||0);if(r>=0&&r<60000){NETST.rtt.push(r);if(NETST.rtt.length>30)NETST.rtt.shift();if(NETST.lastRtt!=null)NETST.jit+=(Math.abs(r-NETST.lastRtt)-NETST.jit)/16;NETST.lastRtt=r}return}
    const R=typeof m.room==='string'?S.rooms.get(m.room):null;
    if((m.t==='joined'||m.t==='peers')&&!R&&typeof m.room==='string'&&m.room){raw({t:'leave',room:m.room});return}  /* respuesta tardía de una sala ya abandonada */
    if(m.t==='joined'){const w=S.wait.get(m.rq);if(R){R.joined=true;R.sent=null;if(Object.keys(R.mine).length){raw({t:'pres',room:R.name,p:R.mine});R.sent=sentOf(R.mine)}}if(w){S.wait.delete(m.rq);w.ok()}return}
    if(m.t==='peers'&&R&&Array.isArray(m.peers)){R.pres.clear();for(const x of m.peers.slice(0,64))if(x&&typeof x.peer==='string'&&x.peer.length<=32)R.pres.set(x.peer,x.peer===S.id?R.mine:(x.presence&&typeof x.presence==='object'?Object.freeze(x.presence):{}));if(S.id)R.pres.set(S.id,R.mine);R.fire();return}
    if(m.t==='pp'&&R&&typeof m.peer==='string'&&m.peer.length<=32){if(m.peer===S.id)return;const cur=Object.assign({},R.pres.get(m.peer)||{});
      if(m.p&&typeof m.p==='object'&&!Array.isArray(m.p))for(const k of Object.keys(m.p).slice(0,64))cur[k]=m.p[k];if(Array.isArray(m.d))for(const k of m.d.slice(0,64))if(typeof k==='string')delete cur[k];
      R.pres.set(m.peer,Object.freeze(cur));R.fire();return}
    if(m.t==='pres'&&R&&typeof m.peer==='string'&&m.peer.length<=32){if(m.peer===S.id)return;R.pres.set(m.peer,m.p&&typeof m.p==='object'&&!Array.isArray(m.p)?Object.freeze(m.p):{});R.fire();return}
    if(m.t==='left'&&R&&typeof m.peer==='string'){if(R.pres.delete(m.peer))R.fire();return}
    if(m.t==='err'){
      if(m.code==='version')return fatal('version',String(m.msg||'Versión distinta del servidor: recarga la página.').slice(0,160));
      const w=m.rq!=null?S.wait.get(m.rq):null;const code=['room_full','limit_reached','invalid_argument','not_member'].includes(m.code)?m.code:'upstream_error';
      if(w){S.wait.delete(m.rq);w.ko({code,message:String(m.msg||'').slice(0,160)})}
      else if(code==='not_member'&&R&&R.name){R.joined=false;raw({t:'join',room:R.name,rq:R.rq||(R.rq=++S.rq)})}
    }
  }
  function connect(){
    if(S.dead)return;clearTimeout(S.timer);S.timer=null;
    let ws;try{ws=new WebSocket(wsrUrl())}catch(e){S.why='Dirección del servidor no válida';return retry()}
    S.ws=ws;S.lastRx=Date.now();
    ws.onopen=()=>{if(S.ws!==ws)return;raw(window.NOPP?{t:'hello',v:WSR_PROTO,sid:S.sid}:{t:'hello',v:WSR_PROTO,sid:S.sid,caps:{pp:1}})};
    ws.onmessage=e=>{if(S.ws!==ws)return;NETST.bi+=typeof e.data==='string'?e.data.length:0;NETST.mi++;let m;try{m=JSON.parse(e.data)}catch(x){return}laterIn(()=>{if(S.ws===ws)onMsg(m)})};
    ws.onclose=()=>{if(S.ws!==ws)return;S.ws=null;setConn(false);if(!S.dead)retry()};
    ws.onerror=()=>{};
  }
  function retry(){if(S.dead||S.timer)return;const d=Math.min(15,Math.pow(2,S.tries++))*1000*(0.8+Math.random()*.4);S.retryAt=Date.now()+d;if(!S.ever)S.why=S.tries>1?'No se pudo conectar con el servidor de salas':'';S.timer=setTimeout(()=>{S.timer=null;connect()},d)}
  S.ping=setInterval(()=>{if(!S.ws)return;if(S.ws.readyState===1){raw({t:'ping',n:Date.now()});if(Date.now()-S.lastRx>15000){try{S.ws.close()}catch(e){}}}},2000);
  /* al volver a la pestaña, reconectar de inmediato */
  try{document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!S.conn&&!S.dead&&S.timer){clearTimeout(S.timer);S.timer=null;S.tries=Math.max(0,S.tries-1);connect()}});addEventListener('online',()=>{if(!S.conn&&!S.dead){clearTimeout(S.timer);S.timer=null;connect()}})}catch(e){}
  /* ganchos para pruebas automáticas */
  window.NETCUT=()=>{try{S.ws&&S.ws.close()}catch(e){}};
  window.NETSTAT=()=>({conn:S.conn,id:S.id,tries:S.tries,rooms:[...S.rooms.keys()]});
  connect();
  return lobby.api;
}
