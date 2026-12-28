import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try { const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); const err = []; p.on('pageerror', e => err.push(e.message)); const w = ms => new Promise(r => setTimeout(r, ms));
  await p.goto('http://localhost:8420/'); await p.waitForSelector('#play:not([disabled])', { timeout: 40000 });
  const pos = () => p.evaluate(() => { const S = __game.S; return { x: +S.x.toFixed(1), z: +S.z.toFixed(1), auto: S.auto?.typ || null, kmh: S.auto ? Math.round(S.auto.v * 3.6) : 0, m: __game.state().mission, maus: !!document.pointerLockElement, spielt: S.playing }; });
  await (await p.$$('.rolle'))[0].click(); await p.click('#play'); await w(400); console.log('Start   ', await pos()); await p.keyboard.press('KeyE'); await w(200);
  await p.keyboard.down('KeyW'); await w(900); await p.keyboard.up('KeyW'); console.log('W laufen', await pos());
  await p.evaluate(() => { const G = __game, c = G.autos[0]; G.S.x = c.position.x + 1.6; G.S.z = c.position.z; }); await p.keyboard.press('KeyF'); await w(150); await p.keyboard.down('KeyW'); await w(1500); console.log('F fahren', await pos()); await p.keyboard.up('KeyW'); console.log('Fehler:', err);
  await p.screenshot({ path: '../../geodata/sheets/v_fahrt.jpg', type: 'jpeg', quality: 88 });
} finally { await b.close(); }
