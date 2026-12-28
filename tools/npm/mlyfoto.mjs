// node mlyfoto.mjs pKey ... -> Vollbild-Screenshots (nur Ansichtsvorlage)
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11'] });
const w = ms => new Promise(r => setTimeout(r, ms));
try { const p = await b.newPage(); await p.setViewport({ width: 1200, height: 800 }); let i = 0;
  for (const k of process.argv.slice(2)) { await p.goto('about:blank'); await p.goto(`https://www.mapillary.com/app/?pKey=${k}&focus=photo`, { timeout: 20000, waitUntil: 'domcontentloaded' }); await w(i++ ? 1000 : 3000);
    await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].find(e => /Optionale Cookies ablehnen|Decline optional/i.test(e.textContent))?.click()); await w(6000);
    await p.screenshot({ path: `../../geodata/sheets/mf_${k}.jpg`, type: 'jpeg', quality: 82 }); }
} finally { await b.close(); }
