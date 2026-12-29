// Beendet einen Testbrowser samt allen Unterprozessen. process().kill() allein lässt unter Windows Grafik- und Seitenprozesse übrig, die den Speicher füllen.
import { spawnSync } from 'child_process';
export function schluss(b) { const p = b.process(); if (!p?.pid) return; if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(p.pid), '/T', '/F'], { stdio: 'ignore' }); try { p.kill(); } catch {} }
