// Prüft das Spiel im echten Browser: Ansichten fotografieren (views) oder Mission durchspielen (mission).
import puppeteer from 'puppeteer-core';
const mode = process.argv[2] || 'views', only = process.argv[3]?.split(',');
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
try {
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 });
  p.on('console', m => { if (['error', 'warn'].includes(m.type())) console.log('[' + m.type() + ']', m.text().slice(0, 400)); }); p.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 500)));
  const t0 = Date.now(); await p.goto('http://localhost:8420/?test=1&q=mittel'); await p.waitForFunction('window.__game', { timeout: 45000 });
  console.log('geladen in', Date.now() - t0, 'ms', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g.getExtension('WEBGL_debug_renderer_info'); return JSON.stringify(__game.W.stats) + ' ' + g.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
  await p.evaluate(() => { __game.start(); });
  if (mode === 'views') {
    const V = { rathaus: { c: [-138, 7.2, 252, -147, 9, 228] }, dorf: { c: [-128, 9, 226, -108, 13, 150] }, haus28: { c: [-108, 7.5, 233, -80, 13, 247] }, strasse: { p: [-60, 238, 1.5, .1] }, baecker: { c: [243, 13.5, -297, 251.3, 13.4, -311.5], r: 'baeckerin', m: 9 }, opa: { r: 'opa', car: 1 }, schlacht: { r: 'volksbank', m: 3, at: [104, 122] }, feuerwehr: { r: 'feuerwehr', car: 1 }, oben: { c: [-190, 70, 330, -80, 5, 190] }, polizei: { r: 'polizist', car: 1 }, bruecke: { p: [98, 95, 3.0, .15] }, menue: { menu: 1 } };
    for (const [k, v] of Object.entries(V)) { if (only && !only.includes(k)) continue; await p.evaluate(v => { const G = __game, S = G.S; if (v.menu) { document.getElementById('menu').hidden = false; return; } if (v.r) { G.rolleSetzen(G.RO.find(r => r.id === v.r)); if (v.m) { G.use(); window.__manual = true; for (let i = 0; i < v.m * 30; i++) G.tick(1 / 30); window.__manual = false; } if (v.at) [S.x, S.z] = v.at, S.yaw = Math.atan2(113 - S.x, 130 - S.z); if (v.car) { const c = G.autos.find(a => a.typ === G.RO.find(r => r.id === v.r).auto); S.x = c.position.x + 1.5; S.z = c.position.z; G.einaus(); S.yaw += .6; } } S.cam = v.c || null; if (v.p) [S.x, S.z, S.yaw, S.pitch] = v.p; S.y = __game.W.groundH(S.x, S.z); }, v); await new Promise(r => setTimeout(r, 1200)); await p.screenshot({ path: `../../geodata/sheets/v_${k}.jpg`, type: 'jpeg', quality: 85 }); console.log(k, 'fps', await p.evaluate(() => window.__fps?.toFixed(0)), 'draws', await p.evaluate(() => __game.renderer.info.render.calls + ' tris ' + __game.renderer.info.render.triangles)); }
  } else {
    // Läuft mit echter Steuerlogik (Taste W + Kollision) die Route ab, Zeit vorgespult
    console.log(JSON.stringify(await p.evaluate(() => {
      window.__manual = true; const { S, K, W, tick, use, near, state } = __game, log = []; localStorage.removeItem('altingen.done');
      const go = (pts) => { for (const [x, z] of pts) { let n = 0, d; K.KeyW = K.ShiftLeft = true; while ((d = Math.hypot(x - S.x, z - S.z)) > 1.2 && n++ < 6000) { S.yaw = Math.atan2(x - S.x, z - S.z); tick(1 / 30); if (W.buildingAt(S.x, S.z)) throw Error('im Haus ' + S.x + ',' + S.z); } if (d > 1.2) { log.push(['FEST bei', S.x.toFixed(1), S.z.toFixed(1), 'Ziel', x, z]); return false; } } K.KeyW = K.ShiftLeft = false; tick(1 / 30); return true; };
      log.push(['Start', near(), state()]); use(); log.push(['angenommen', state()]);
      const st = W.path.reduce((a, q, i) => Math.hypot(q[0] - S.x, q[2] - S.z) < Math.hypot(W.path[a][0] - S.x, W.path[a][2] - S.z) ? i : a, 0), way = W.path.slice(st).filter((_, i) => i % 3 === 0).map(q => [q[0], q[2]]); const end = way.reduce((a, q, i) => Math.hypot(q[0] - 250, q[1] + 309) < Math.hypot(way[a][0] - 250, way[a][1] + 309) ? i : a, 0); const r = way.slice(0, end + 1);
      log.push(['Weg zum Bäcker', go([...r, [249.4, -308.4]]), S.x.toFixed(1), S.z.toFixed(1), state()]);
      for (let i = 0; i < 4; i++) { use(); } log.push(['nach Kauf', state()]);
      log.push(['Rückweg', go([...r.reverse(), [-124, 226], [-128, 203]]), state()]); return log;
    }), null, 0).replaceAll('],[', '],\n['));
    await p.evaluate(() => { window.__manual = false; }); await new Promise(r => setTimeout(r, 500)); await p.screenshot({ path: '../../geodata/sheets/v_ende.jpg', type: 'jpeg', quality: 85 });
  }
} finally { await b.close(); }
