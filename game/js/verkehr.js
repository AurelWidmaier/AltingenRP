// Autos, die von selbst auf der Schwedenstraße fahren. Sie halten für Menschen und Fahrzeuge an.
import { auto, AUTOS } from './figuren.js';
export function verkehr({ scene, W, S, TON }) {
  const P = W.path, len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); const L = len.at(-1);
  const ort = s => { s = Math.max(0, Math.min(L - .01, s)); let a = 0, b = len.length - 1; while (b - a > 1) { const m = a + b >> 1; len[m] <= s ? a = m : b = m; } const f = (s - len[a]) / (len[b] - len[a] || 1), dx = P[b][0] - P[a][0], dz = P[b][2] - P[a][2], l = Math.hypot(dx, dz) || 1; return [P[a][0] + dx * f, P[a][2] + dz * f, dx / l, dz / l]; };
  const wagen = ['#7d1f24', '#d8dadc', '#24466e', '#3c4a3a', '#1c1e21'].map((c, i) => { const g = auto('pkw', c); g.s = L * (i + .5) / 5; g.r = i % 2 ? 1 : -1; g.v = 0; g.ziel = 8 + i * .5; g.hupt = 0; scene.add(g); return g; });
  const setz = (g, dt) => { const [x, z, dx, dz] = ort(g.s), o = 1.6, ry = Math.atan2(dx * g.r, dz * g.r), X = x - dz * g.r * o, Z = z + dx * g.r * o; g.position.set(X, W.groundH(X, Z), Z); if (dt == null) g.rotation.y = ry; else { let d = ry - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.steer = Math.max(-1, Math.min(1, d * 4)); g.rotation.y += d * Math.min(1, dt * 7); } }; wagen.forEach(g => setz(g));
  // Für die Tempokontrolle: manche rasen, und weit entfernte Wagen kommen näher
  let rasen = false; const tempo = g => { g.gemessen = false; g.ziel = rasen ? Math.random() < .55 ? 16.2 + Math.random() * 3.5 : 9 + Math.random() * 4 : 8 + Math.random() * 2.4; }; const raser = an => { rasen = an; wagen.forEach(tempo); };
  const stelle = (x, z) => { let b = 0, bd = 1e9; for (let i = 0; i < P.length; i++) { const d = Math.hypot(P[i][0] - x, P[i][2] - z); if (d < bd) { bd = d; b = i; } } return len[b]; };
  const heran = (x, z) => { const s = stelle(x, z); for (const g of wagen) if (Math.abs(g.s - s) > 190 || g.gemessen && Math.abs(g.s - s) > 90) { const seite = s < 170 ? 1 : s > L - 170 ? -1 : Math.random() < .5 ? 1 : -1, n = s + seite * (150 + Math.random() * 30); if (wagen.some(o => o !== g && Math.abs(o.s - n) < 26)) continue; g.s = Math.max(7, Math.min(L - 7, n)); g.r = -seite; tempo(g); g.v = g.ziel; setz(g); } };
  function tick(dt, leute) {
    if (api.aus) { for (const g of wagen) { g.visible = false; g.position.set(9e3, -90, 9e3); } TON.stille('verkehr'); return; }
    for (const g of wagen) {
      const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y); let frei = 99; const pruef = (x, z, br = 1.5) => { const a = (x - g.position.x) * s + (z - g.position.z) * c, q = Math.abs((x - g.position.x) * c - (z - g.position.z) * s); if (a > 0 && a < (g.v > 12 ? 40 : 22) && q < br) frei = Math.min(frei, a - 3.4); };
      pruef(S.x, S.z, S.auto ? 2 : 1.7); const steht = frei; for (const w of leute) pruef(w.g.position.x, w.g.position.z, 1.2); for (const o of wagen) if (o !== g && o.r === g.r) pruef(o.position.x, o.position.z);
      const soll = Math.min(g.ziel, Math.max(0, frei * .9)); g.v += Math.max(-9 * dt, Math.min(2.6 * dt, soll - g.v)); if (g.v < .05 && soll < .1) g.v = 0;
      g.hupt -= dt; if (steht < 3 && g.v < .5) { g.wart = (g.wart || 0) + dt; if (g.wart > 3 && g.hupt < 0) { g.hupt = 7; TON.spiel('hupe', { v: .5, x: g.position.x, z: g.position.z, reich: 80, echo: true }); } } else g.wart = 0;
      g.s += g.v * g.r * dt; if (g.s < 6 || g.s > L - 6) { g.r *= -1; g.s = Math.max(6, Math.min(L - 6, g.s)); setz(g); } else setz(g, dt); const d = Math.hypot(g.position.x - S.x, g.position.z - S.z); g.visible = d < 320; if (g.visible) g.drehen(dt, false); g.d = d;
    }
    const n = wagen.reduce((a, b) => a.d < b.d ? a : b), [v, p] = TON.ort(n.position.x, n.position.z, 55); if (n.d < 70) TON.motor('verkehr', 'pkw', n.v, n.v > 2, v, p); else TON.stille('verkehr');
  }
  const api = { tick, wagen, raser, heran, aus: false }; return api;
}
