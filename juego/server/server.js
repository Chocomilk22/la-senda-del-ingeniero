/* =====================================================================
   La Senda del Ingeniero · servidor de salas (protocolo v1)
   - Sirve los archivos del juego (carpeta superior) y el WebSocket en /ws.
   - Solo reenvía la presencia de cada jugador dentro de su sala; no guarda partidas.
   - Valida tipo, tamaño, frecuencia, nombre de sala y pertenencia.
   Uso: node server.js   (variables: PORT=8080, STATIC_DIR=.., MAX_ROOM=4, ORIGINS=https://tu-web)
   ===================================================================== */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PROTO = 1;
const PORT = +process.env.PORT || 8080;
const STATIC_DIR = path.resolve(__dirname, process.env.STATIC_DIR || '..');
const MAX_ROOM = Math.max(2, Math.min(8, +process.env.MAX_ROOM || 4));   // jugadores por sala con nombre
const MAX_LOBBY = +process.env.MAX_LOBBY || 500;                          // conexiones en total
const MAX_MSG = 8 * 1024;                                                 // bytes por mensaje
const MAX_PRES = 4 * 1024;                                                // bytes de presencia
const RATE = 40, BURST = 80;                                              // mensajes por segundo
const ROOM_RE = /^[a-z0-9][a-z0-9_.-]{0,47}$/;
const LOBBY = '';
const GRACE = +process.env.GRACE_MS || 10000;                             // ms que se guarda el puesto tras un corte
const SID_RE = /^[a-f0-9]{32}$/;
const ghosts = new Map();           // id -> {c, timer}: jugadores cortados que aún pueden volver

/* ---------------- archivos estáticos ---------------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.webp': 'image/webp', '.ico': 'image/x-icon' };
const HIDDEN = /^(server|src|node_modules)(\/|$)|(^|\/)\./;
const server = http.createServer((req, res) => {
  let u;
  try { u = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (u === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  if (u.endsWith('/')) u += 'index.html';
  const rel = path.normalize(u).replace(/^([/\\])+/, '');
  const file = path.join(STATIC_DIR, rel);
  if (!file.startsWith(STATIC_DIR + path.sep) || HIDDEN.test(rel.split(path.sep).join('/'))) { res.writeHead(404); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('No encontrado'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'content-length': st.size,
      'cache-control': /\.(html|json|js)$/.test(file) ? 'no-cache' : 'public, max-age=86400', 'x-content-type-options': 'nosniff' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});

/* ---------------- salas ---------------- */
const rooms = new Map();            // nombre -> Map(id -> cliente)
const clients = new Set();
function roomOf(name) { let r = rooms.get(name); if (!r) { r = new Map(); rooms.set(name, r); } return r; }
function send(c, o) { if (c.ws.readyState === 1) c.ws.send(JSON.stringify(o)); }
function bcast(name, o, except) { const r = rooms.get(name); if (!r) return; const s = JSON.stringify(o); for (const c of r.values()) if (c !== except && c.ws.readyState === 1) c.ws.send(s); }
function peerList(name) { const r = rooms.get(name); return r ? [...r.values()].map(c => ({ peer: c.id, presence: c.pres.get(name) || {} })) : []; }
function leaveRoom(c, name) {
  const r = rooms.get(name); if (!r || !r.has(c.id)) return;
  r.delete(c.id); c.pres.delete(name); c.rooms.delete(name);
  if (!r.size && name !== LOBBY) rooms.delete(name); else bcast(name, { t: 'left', room: name, peer: c.id });
}
function err(c, code, msg, extra) { send(c, Object.assign({ t: 'err', code, msg }, extra || {})); }

/* ORIGINS: lista separada por comas de las webs que pueden conectarse (vacía = cualquiera).
   Ej.: ORIGINS=https://lustrous-brigadeiros-4b168c.netlify.app */
const ORIGINS = (process.env.ORIGINS || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
function originOk(o) { if (!ORIGINS.length) return true; if (!o) return false; o = String(o).replace(/\/+$/, ''); return ORIGINS.includes(o) || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o); }
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: MAX_MSG, verifyClient: info => originOk(info.origin || (info.req && info.req.headers.origin)) });
wss.on('connection', (ws, req) => {
  if (clients.size >= MAX_LOBBY) { ws.close(1013, 'lleno'); return; }
  const c = { ws, id: crypto.randomBytes(8).toString('hex'), rooms: new Set(), pres: new Map(), hello: false, tok: BURST, last: Date.now(), alive: true, strikes: 0 };
  clients.add(c);
  ws.on('pong', () => { c.alive = true; });
  ws.on('message', (data, isBin) => {
    /* frecuencia: cubeta de fichas */
    const now = Date.now(); c.tok = Math.min(BURST, c.tok + (now - c.last) / 1000 * RATE); c.last = now;
    if (c.tok < 1) { if (++c.strikes > 200) ws.close(1008, 'demasiados mensajes'); return; }
    c.tok -= 1;
    if (isBin) return err(c, 'invalid_argument', 'Mensaje no válido');
    let m; try { m = JSON.parse(data.toString('utf8')); } catch (e) { return err(c, 'invalid_argument', 'Mensaje no válido'); }
    if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string') return err(c, 'invalid_argument', 'Mensaje no válido');
    if (m.t === 'ping') return send(c, { t: 'pong', n: typeof m.n === 'number' ? m.n : 0 });
    if (m.t === 'bye') { c.bye = true; return ws.close(1000, 'adiós'); }   // cierre voluntario: sale sin plazo de espera
    if (m.t === 'hello') {
      if (c.hello) return;
      if (m.v !== PROTO) { err(c, 'version', 'Versión del juego distinta a la del servidor: recarga la página.'); return ws.close(1008, 'version'); }
      /* identidad estable entre reconexiones: el cliente guarda un secreto (sid) y todos ven solo su huella */
      if (typeof m.sid === 'string' && SID_RE.test(m.sid)) c.id = crypto.createHash('sha256').update(m.sid).digest('hex').slice(0, 16);
      let prev = null;
      for (const o of clients) if (o !== c && o.id === c.id && o.hello) { prev = o; o.replaced = true; o.ws.terminate(); }   // conexión vieja de la misma pestaña
      const g = ghosts.get(c.id); if (g) { clearTimeout(g.timer); ghosts.delete(c.id); prev = prev || g.c; }
      c.hello = true;
      c.caps = { pp: !!(m.caps && typeof m.caps === 'object' && m.caps.pp) };   // parches de presencia (solo a quien los entiende)
      if (prev) {                                // vuelve: recupera sus salas sin avisar «salió/entró»
        for (const n of prev.rooms) { const r = roomOf(n); r.set(c.id, c); c.rooms.add(n); if (prev.pres.has(n)) c.pres.set(n, prev.pres.get(n)); }
      } else { roomOf(LOBBY).set(c.id, c); c.rooms.add(LOBBY); bcast(LOBBY, { t: 'pres', room: LOBBY, peer: c.id, p: {} }, c); }
      send(c, { t: 'welcome', v: PROTO, id: c.id, maxRoom: MAX_ROOM, caps: { pp: 1 } });
      send(c, { t: 'peers', room: LOBBY, peers: peerList(LOBBY) });
      return;
    }
    if (!c.hello) return err(c, 'invalid_argument', 'Falta el saludo');
    const name = m.room;
    if (typeof name !== 'string' || (name !== LOBBY && !ROOM_RE.test(name))) return err(c, 'invalid_argument', 'Código de sala no válido', { room: name, rq: m.rq });
    if (m.t === 'join') {
      if (name === LOBBY) return send(c, { t: 'joined', room: name, rq: m.rq });
      if (c.rooms.has(name)) return send(c, { t: 'joined', room: name, rq: m.rq }), send(c, { t: 'peers', room: name, peers: peerList(name) });
      if (c.rooms.size >= 4) return err(c, 'limit_reached', 'Demasiadas salas abiertas a la vez', { room: name, rq: m.rq });
      const r = roomOf(name);
      if (r.size >= MAX_ROOM) { if (!r.size) rooms.delete(name); return err(c, 'room_full', 'La sala está llena (máximo ' + MAX_ROOM + ' jugadores)', { room: name, rq: m.rq }); }
      r.set(c.id, c); c.rooms.add(name);
      send(c, { t: 'joined', room: name, rq: m.rq });
      send(c, { t: 'peers', room: name, peers: peerList(name) });
      bcast(name, { t: 'pres', room: name, peer: c.id, p: {} }, c);
      return;
    }
    if (!c.rooms.has(name)) return err(c, 'not_member', 'No estás en esa sala', { room: name });
    if (m.t === 'leave') { if (name !== LOBBY) leaveRoom(c, name); return send(c, { t: 'gone', room: name, rq: m.rq }); }
    if (m.t === 'pres') {
      const p = m.p;
      if (!p || typeof p !== 'object' || Array.isArray(p)) return err(c, 'invalid_argument', 'Presencia no válida', { room: name });
      const s = JSON.stringify(p);
      if (Buffer.byteLength(s) > MAX_PRES) return err(c, 'invalid_argument', 'Presencia demasiado grande', { room: name });
      if (depth(p) > 8) return err(c, 'invalid_argument', 'Presencia demasiado anidada', { room: name });
      c.pres.set(name, p);
      bcast(name, { t: 'pres', room: name, peer: c.id, p }, c);   // sin eco: el emisor ya conoce su presencia
      return;
    }
    if (m.t === 'pp') {                         // parche: solo las claves que cambiaron
      const p = m.p, d = Array.isArray(m.d) ? m.d : [];
      if (!p || typeof p !== 'object' || Array.isArray(p) || d.length > 64 || d.some(k => typeof k !== 'string' || k.length > 64)) return err(c, 'invalid_argument', 'Presencia no válida', { room: name });
      const keys = Object.keys(p); if (keys.length > 64 || keys.some(k => k.length > 64)) return err(c, 'invalid_argument', 'Presencia no válida', { room: name });
      const cur = Object.assign({}, c.pres.get(name) || {});
      for (const k of keys) cur[k] = p[k];
      for (const k of d) delete cur[k];
      if (Buffer.byteLength(JSON.stringify(cur)) > MAX_PRES) return err(c, 'invalid_argument', 'Presencia demasiado grande', { room: name });
      if (depth(cur) > 8) return err(c, 'invalid_argument', 'Presencia demasiado anidada', { room: name });
      c.pres.set(name, cur);
      const r = rooms.get(name); if (!r) return;
      let sp = null, sf = null;
      for (const o of r.values()) {
        if (o === c || o.ws.readyState !== 1) continue;
        if (o.caps && o.caps.pp) o.ws.send(sp || (sp = JSON.stringify(d.length ? { t: 'pp', room: name, peer: c.id, p, d } : { t: 'pp', room: name, peer: c.id, p })));
        else o.ws.send(sf || (sf = JSON.stringify({ t: 'pres', room: name, peer: c.id, p: cur })));   // clientes antiguos: estado completo
      }
      return;
    }
    err(c, 'invalid_argument', 'Mensaje desconocido');
  });
  ws.on('close', () => {
    clients.delete(c);
    if (c.replaced || !c.hello) return;
    if (c.bye || !GRACE) { for (const n of [...c.rooms]) leaveRoom(c, n); return; }
    /* corte: se guarda el puesto unos segundos por si reconecta */
    const old = ghosts.get(c.id); if (old) clearTimeout(old.timer);
    const g = { c, timer: setTimeout(() => { if (ghosts.get(c.id) !== g) return; ghosts.delete(c.id); for (const n of [...c.rooms]) leaveRoom(c, n); }, GRACE) };
    ghosts.set(c.id, g);
  });
  ws.on('error', () => {});
});
function depth(o, d = 0) { if (d > 9) return d; if (o && typeof o === 'object') { let m = d + 1; for (const k in o) m = Math.max(m, depth(o[k], d + 1)); return m; } return d; }

/* latido: se cierra quien no responde en 20 s */
const hb = setInterval(() => { for (const c of clients) { if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; try { c.ws.ping(); } catch (e) {} } }, 10000);
wss.on('close', () => clearInterval(hb));

/* arranque: «node server.js» escucha solo; la app de escritorio lo arranca con start(puerto, host) */
function start(port, host) {
  return new Promise((ok, ko) => {
    const onErr = e => { server.off('listening', onOk); ko(e); };
    const onOk = () => { server.off('error', onErr); ok(server.address().port); };
    server.once('error', onErr); server.once('listening', onOk); server.listen(port, host);
  });
}
if (require.main === module) server.listen(PORT, process.env.HOST || undefined, () => console.log('La Senda del Ingeniero · servidor en http://localhost:' + PORT + ' (juego) y /ws (salas). Archivos: ' + STATIC_DIR));
module.exports = { server, wss, start };
