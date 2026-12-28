// node mlyserie.mjs name lat lng "x,y x,y ..." -> Fotos an Kartenpunkten (z 18.5) als saubere Vollbilder
import puppeteer from 'puppeteer-core';
const [, , name, lat, lng, pts] = process.argv, w = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11'] });
const nein = p => p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].find(e => /Optionale Cookies ablehnen|Decline optional/i.test(e.textContent))?.click());
try { const p = await b.newPage(); await p.setViewport({ width: 1400, height: 900 }); let i = 0;
  for (const q of pts.split(' ')) { const [x, y] = q.split(',').map(Number); let k = q.startsWith('k') ? q.slice(1) : null;
    if (!k) { await p.goto('about:blank'); await p.goto(`https://www.mapillary.com/app/?lat=${lat}&lng=${lng}&z=18.5`, { timeout: 20000, waitUntil: 'domcontentloaded' }); await w(i ? 1200 : 3000); await nein(p); await w(3800); await p.mouse.move(x, y); await w(300); await p.mouse.click(x, y); await w(1500); k = p.url().match(/pKey=(\d+)/)?.[1]; }
    if (!k) { console.log(name, i, q, 'kein Bild'); i++; continue; }
    await p.goto('about:blank'); await p.goto(`https://www.mapillary.com/app/?pKey=${k}&focus=photo`, { timeout: 20000, waitUntil: 'domcontentloaded' }); await w(1200); await nein(p); await w(4800);
    const info = await p.evaluate(() => { const t = document.body.innerText.match(/Image by \S+|\d+\. \S+ 20\d\d/g); const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0]; for (let e = c; e && e !== document.body; e = e.parentElement) for (const s of e.parentElement.children) if (s !== e) s.style.visibility = 'hidden'; return t?.join(' '); });
    await w(250); await p.screenshot({ path: `../../geodata/ref/mly_${name}_${i}.jpg`, type: 'jpeg', quality: 88 }); console.log(name, i, k, info); i++; }
} finally { await b.close(); }
