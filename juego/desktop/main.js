/* =====================================================================
   La Senda del Ingeniero · versión de escritorio (Windows)
   - Arranca el servidor del juego dentro de la app, solo en este equipo
     (127.0.0.1), y abre el juego en una ventana propia sin barra de navegador.
   - Los archivos del juego son exactamente los publicados y firmados:
     la firma de la creadora se sigue comprobando al iniciar.
   - F11 o Alt+Enter: pantalla completa. Las partidas se guardan en
     %APPDATA%\La Senda del Ingeniero.
   - Online con un servidor de salas publicado:
       "La Senda del Ingeniero.exe" --srv=wss://tu-servidor/ws
   ===================================================================== */
'use strict';
const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('path');

app.setName('La Senda del Ingeniero');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (!app.requestSingleInstanceLock()) { app.quit(); }

const GAME = path.join(__dirname, 'game');
process.env.STATIC_DIR = GAME;
const srv = require(path.join(GAME, 'server', 'server.js'));

/* puerto fijo para que las partidas guardadas sigan en el mismo sitio */
async function listen() {
  for (const p of [47821, 47822, 47823, 47824, 0]) {
    try { return await srv.start(p, '127.0.0.1'); }
    catch (e) { if (e && e.code !== 'EADDRINUSE') throw e; }
  }
  throw new Error('No hay puertos libres');
}
function srvArg() {
  const a = process.argv.find(x => /^--srv=/.test(x)), v = a ? a.slice(6) : (process.env.SENDA_SRV || '');
  return /^wss?:\/\/[^\s]+$/.test(v) ? v : '';
}

let win = null;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(async () => {
  let port;
  try { port = await listen(); }
  catch (e) { dialog.showErrorBox('La Senda del Ingeniero', 'No se pudo iniciar el juego: ' + (e && e.message || e)); app.quit(); return; }
  const base = 'http://127.0.0.1:' + port + '/';
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 960, minHeight: 540, show: false, backgroundColor: '#07070f',
    title: 'La Senda del Ingeniero', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false, spellcheck: false }
  });
  win.on('page-title-updated', e => e.preventDefault());
  win.once('ready-to-show', () => { win.maximize(); win.show(); win.focus(); });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11' || (i.alt && i.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  /* los enlaces externos se abren en el navegador; la ventana solo muestra el juego */
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(base)) { e.preventDefault(); if (/^https?:\/\//.test(url)) shell.openExternal(url); } });
  win.webContents.session.setPermissionRequestHandler((wc, perm, cb) => cb(['clipboard-sanitized-write', 'fullscreen', 'pointerLock', 'media'].includes(perm)));
  const s = srvArg();
  win.loadURL(base + 'index.html' + (s ? '?srv=' + encodeURIComponent(s) : ''));
});
app.on('window-all-closed', () => app.quit());
