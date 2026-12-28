// node foto.mjs name=x,y,z,tx,ty,tz ... -> feste Kameras fotografieren
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1280,720'] });
try { const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); p.on('console', m => { if (m.type() === 'error') console.log('[error]', m.text().slice(0, 300)); }); p.on('pageerror', e => console.log('[pageerror]', e.stack.slice(0, 500)));
  await p.goto('http://localhost:8420/?test=1&q=mittel'); await p.waitForFunction('window.__game', { timeout: 40000 }); await p.evaluate(() => { __game.start(); document.getElementById('hud').hidden = true; });
  const L = [...process.argv.slice(2), ...(await p.evaluate(() => __game.W.world.schilder)).map((c, i) => 'schild' + i + '=' + c.join(','))]; for (const a of L) { const [k, c] = a.split('='); await p.evaluate(c => { __game.S.cam = c; }, c.split(',').map(Number)); await new Promise(r => setTimeout(r, 1100)); await p.screenshot({ path: `../../geodata/sheets/f_${k}.jpg`, type: 'jpeg', quality: 88 }); console.log(k, await p.evaluate(() => Math.round(window.__fps) + ' fps ' + __game.renderer.info.render.calls)); }
} finally { await b.close(); }
