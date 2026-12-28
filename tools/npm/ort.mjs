// node ort.mjs name:x,y,z,zx,zy,zz ...  -> Kamerabilder (tag); mit "=abend" am Ende andere Tageszeit
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try { const p = await b.newPage(); await p.setViewport({ width: 1280, height: 800 }); p.on('pageerror', e => console.log('[pageerror]', e.stack.slice(0, 500))); p.on('console', m => m.type() === 'error' && console.log('[error]', m.text().slice(0, 500)));
  await p.goto('http://localhost:8420/?test=1&q=hoch'); await p.waitForFunction('window.__game', { timeout: 45000 }); await p.evaluate(() => { __game.ES.setze('auto', false); __game.start(); document.getElementById('hud').style.display = 'none'; });
  for (const a of process.argv.slice(2)) { const [n, r] = a.split(':'), [c, z] = r.split('='); await p.evaluate((c, z) => { const G = __game; if (z) G.ES.setze('tageszeit', z); c[1] += G.W.groundH(c[0], c[2]); c[4] += G.W.groundH(c[3], c[5]); G.S.cam = c; G.S.x = c[3]; G.S.z = c[5]; }, c.split(',').map(Number), z); await new Promise(r => setTimeout(r, 900)); await p.screenshot({ path: `../../geodata/sheets/o_${n}.jpg`, type: 'jpeg', quality: 86 }); }
} finally { await b.close(); }
