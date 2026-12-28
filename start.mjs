// Startet Altingen und öffnet den Browser: node start.mjs [Port]
import { spawn } from 'child_process'; import net from 'net';
const frei = p => new Promise(r => { const s = net.createServer().once('error', () => r(false)).once('listening', () => s.close(() => r(true))).listen(p, '127.0.0.1'); });
let port = +process.argv[2] || 8420; while (!await frei(port)) port++;
process.argv[2] = String(port); await import('./game/server.mjs');
const url = `http://localhost:${port}`; console.log(`\nAltingen läuft: ${url}\nFenster offen lassen. Beenden mit Strg+C.`);
if (!process.env.KEIN_BROWSER) { const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => { }).unref(); }
