// Aufruf: node mly.mjs name x z  (Spielkoordinaten) -> Screenshots der Mapillary-Fotos rund um den Punkt
import puppeteer from 'puppeteer-core';
const [name, X, Z] = [process.argv[2], +process.argv[3], +process.argv[4]];
const inv = (E, N) => { const a = 6378137, f = 1 / 298.257222101, k = .9996, e2 = f * (2 - f), ep = e2 / (1 - e2), M = N / k, mu = M / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64)), e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const p = mu + (1.5 * e1 - 27 * e1 ** 3 / 32) * Math.sin(2 * mu) + (21 * e1 ** 2 / 16) * Math.sin(4 * mu) + (151 * e1 ** 3 / 96) * Math.sin(6 * mu), c = Math.cos(p), s = Math.sin(p), t = Math.tan(p), n = a / Math.sqrt(1 - e2 * s * s), r = a * (1 - e2) / (1 - e2 * s * s) ** 1.5, D = (E - 5e5) / (n * k);
  return [(p - n * t / r * (D * D / 2 - (5 + 3 * t * t + 10 * ep * c * c) * D ** 4 / 24)) * 180 / Math.PI, 9 + (D - (1 + 2 * t * t + ep * c * c) * D ** 3 / 6) / c * 180 / Math.PI]; };
const [lat, lng] = inv(493000 + X, 5378450 - Z); console.log(name, lat.toFixed(6), lng.toFixed(6));
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--window-size=1400,900'] });
const w = ms => new Promise(r => setTimeout(r, ms));
try { const p = await b.newPage(); await p.setViewport({ width: 1400, height: 900 });
  await p.goto(`https://www.mapillary.com/app/?lat=${lat}&lng=${lng}&z=18.5`, { timeout: 20000, waitUntil: 'domcontentloaded' }); await w(4000);
  await p.evaluate(() => [...document.querySelectorAll('button,[role=button]')].find(e => /Optionale Cookies ablehnen|Decline optional/i.test(e.textContent))?.click()); await w(6000);
  await p.screenshot({ path: `../../geodata/sheets/mly_${name}_karte.jpg`, type: 'jpeg', quality: 75 });
} finally { await b.close(); }
