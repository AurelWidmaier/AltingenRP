// node mlyzurueck.mjs pKey schritte -> geht in der Fotoserie zurück und speichert jedes Bild
import puppeteer from 'puppeteer-core';
const [, , k, n] = process.argv; const w = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11'] });
try { const p = await b.newPage(); await p.setViewport({ width: 1200, height: 800 }); await p.goto(`https://www.mapillary.com/app/?pKey=${k}&focus=photo`, { timeout: 20000, waitUntil: 'domcontentloaded' }); await w(3500);
  await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].find(e => /Optionale Cookies ablehnen|Decline optional/i.test(e.textContent))?.click()); await w(5000);
  await p.mouse.click(29, 480); await w(400);
  for (let i = 1; i <= +n; i++) { await p.mouse.click(566, 27); await w(3500); await p.screenshot({ path: `../../geodata/sheets/mz_${k.slice(0, 4)}_${i}.jpg`, type: 'jpeg', quality: 85 }); console.log(k.slice(0, 4), i, p.url().match(/pKey=\d+/)?.[0]); }
} finally { await b.close(); }
