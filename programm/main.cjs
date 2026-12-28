// Altingen als Windows-Programm: eigenes Fenster, stärkste Grafikkarte, keine Browserleiste, kein Server nötig
const { app, BrowserWindow, protocol, net, shell, Menu } = require('electron'), path = require('path'), fs = require('fs'), { pathToFileURL } = require('url');
const SPIEL = app.isPackaged ? path.join(process.resourcesPath, 'game') : path.join(__dirname, '..', 'game');
app.commandLine.appendSwitch('force_high_performance_gpu'); app.commandLine.appendSwitch('ignore-gpu-blocklist'); app.commandLine.appendSwitch('disable-renderer-backgrounding'); app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
protocol.registerSchemesAsPrivileged([{ scheme: 'altingen', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, codeCache: true } }]);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  let F = null; app.on('second-instance', () => { if (F) { if (F.isMinimized()) F.restore(); F.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('altingen', q => { let p = decodeURIComponent(new URL(q.url).pathname); if (p === '/') p = '/index.html'; const f = path.normalize(path.join(SPIEL, p)); return f.startsWith(SPIEL + path.sep) && fs.existsSync(f) ? net.fetch(pathToFileURL(f).toString()) : new Response('404', { status: 404 }); });
    F = new BrowserWindow({ width: 1280, height: 760, show: false, backgroundColor: '#10161c', title: 'Altingen', autoHideMenuBar: true, icon: path.join(__dirname, 'altingen.ico'), webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false } });
    const test = process.argv.includes('--test'); F.once('ready-to-show', () => { if (!test) F.maximize(); F.show(); });
    F.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
    F.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('altingen://')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
    F.webContents.on('before-input-event', (e, i) => { if (i.type !== 'keyDown') return; if (i.key === 'F11' || i.alt && i.key === 'Enter') { F.setFullScreen(!F.isFullScreen()); e.preventDefault(); } else if (i.key === 'F12') { F.webContents.toggleDevTools(); e.preventDefault(); } });
    F.loadURL('altingen://spiel/' + (test ? '?test=1&q=mittel' : ''));
  });
  app.on('window-all-closed', () => app.quit());
}
