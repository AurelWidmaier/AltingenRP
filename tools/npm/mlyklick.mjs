// node mlyklick.mjs name lat lng "x,y x,y ..." -> öffnet die Fotos an diesen Kartenpunkten
import puppeteer from 'puppeteer-core';
const [, , name, lat, lng, pts] = process.argv;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--window-size=1400,900'] });
const w = ms => new Promise(r => setTimeout(r, ms));
try { let i = 0; const p = await b.newPage(); await p.setViewport({ width: 1400, height: 900 });
  for (const q of pts.split(' ')) { const [x, y] = q.split(',').map(Number);
    await p.goto('about:blank'); await p.goto(`https://www.mapillary.com/app/?lat=${lat}&lng=${lng}&z=18.5`, { timeout: 20000, waitUntil: 'domcontentloaded' }); await w(i ? 1500 : 3500);
    await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].find(e => /Optionale Cookies ablehnen|Decline optional/i.test(e.textContent))?.click()); await w(4500);
    await p.mouse.move(x, y); await w(500); await p.mouse.click(x, y); await w(6000);
    await p.screenshot({ path: `../../geodata/sheets/mly_${name}_${i}.jpg`, type: 'jpeg', quality: 80 }); console.log(name, i, q, (p.url().match(/pKey=\d+/) || ['kein Bild'])[0]); i++; }
} finally { await b.close(); }
