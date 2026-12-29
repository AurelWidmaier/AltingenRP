// Navi: Straßennetz von Altingen bis in den Schönbuch (data/netz.json). Kürzeste Wege für Navi, Flüchtende und Rennen.
export async function wegeLaden() {
  const D = await fetch('data/netz.json').then(r => r.json()), N = D.k, G = N.map(() => []), Z = 100, R = new Map(), key = (x, z) => Math.floor(x / Z) * 1e4 + Math.floor(z / Z);
  for (const [a, b, w] of D.e) { const l = Math.hypot(N[a][0] - N[b][0], N[a][1] - N[b][1]); G[a].push([b, l * w]); G[b].push([a, l * w]); }
  N.forEach((p, i) => { const k = key(...p); R.has(k) ? R.get(k).push(i) : R.set(k, [i]); });
  // Nächste Stelle auf einer Straße: [x, z, Knoten a, Knoten b, Abstand]
  function nah(x, z) {
    let b = null, bd = 1e9; for (let r = 1; r < 14; r++) { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (r > 1 && Math.max(Math.abs(i), Math.abs(j)) < r) continue; for (const a of R.get(key(x + i * Z, z + j * Z)) || []) for (const [c] of G[a]) { const A = N[a], B = N[c], dx = B[0] - A[0], dz = B[1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz || 1))), X = A[0] + dx * t, Y = A[1] + dz * t, d = Math.hypot(X - x, Y - z); if (d < bd) { bd = d; b = [X, Y, a, c, d]; } } } if (b && bd < r * Z) break; }
    return b;
  }
  // A* mit einfachem Haufen
  function route(x0, z0, x1, z1) {
    const s = nah(x0, z0), e = nah(x1, z1); if (!s || !e) return [[x0, z0], [x1, z1]]; const g = new Map(), v = new Map(), H = [], zu = new Set(), h = i => Math.hypot(N[i][0] - e[0], N[i][1] - e[1]);
    const rein = (f, i) => { H.push([f, i]); let c = H.length - 1; while (c) { const p = c - 1 >> 1; if (H[p][0] <= H[c][0]) break; [H[p], H[c]] = [H[c], H[p]]; c = p; } }, raus = () => { const o = H[0], l = H.pop(); if (H.length) { H[0] = l; let c = 0; for (;;) { let k = c * 2 + 1; if (k >= H.length) break; if (k + 1 < H.length && H[k + 1][0] < H[k][0]) k++; if (H[c][0] <= H[k][0]) break; [H[c], H[k]] = [H[k], H[c]]; c = k; } } return o; };
    for (const i of [s[2], s[3]]) { const d = Math.hypot(N[i][0] - s[0], N[i][1] - s[1]); g.set(i, d); rein(d + h(i), i); } let ziel = null;
    while (H.length) { const [, i] = raus(); if (zu.has(i)) continue; zu.add(i); if (i === e[2] || i === e[3]) { ziel = i; break; } for (const [n, w] of G[i]) { const d = g.get(i) + w; if (d < (g.get(n) ?? 1e9)) { g.set(n, d); v.set(n, i); rein(d + h(n), n); } } }
    if (ziel == null) return [[x0, z0], [x1, z1]]; const P = [[e[0], e[1]]]; for (let i = ziel; i != null; i = v.get(i)) P.push(N[i]); P.push([s[0], s[1]]); P.reverse(); return P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > .3);
  }
  // Weg mit Bogenlänge, damit etwas daran entlangfahren kann
  function bahn(P) {
    const l = [0]; for (let i = 1; i < P.length; i++) l.push(l[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = l.at(-1);
    const ort = s => { s = Math.max(0, Math.min(L - .01, s)); let a = 0, b = l.length - 1; while (b - a > 1) { const m = a + b >> 1; l[m] <= s ? a = m : b = m; } const f = (s - l[a]) / (l[b] - l[a] || 1), dx = P[b][0] - P[a][0], dz = P[b][1] - P[a][1], q = Math.hypot(dx, dz) || 1; return [P[a][0] + dx * f, P[a][1] + dz * f, dx / q, dz / q]; };
    const kurve = s => { const [, , a, b] = ort(s - 3), [, , c, d] = ort(s + 13), w = Math.acos(Math.max(-1, Math.min(1, a * c + b * d))); return Math.sqrt(8 / Math.max(.004, w / 16)); };
    const stelle = (x, z) => { let bd = 1e9, bs = 0; for (let i = 1; i < P.length; i++) { const A = P[i - 1], dx = P[i][0] - A[0], dz = P[i][1] - A[1], t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(A[0] + dx * t - x, A[1] + dz * t - z); if (d < bd) { bd = d; bs = l[i - 1] + t * (l[i] - l[i - 1]); } } return [bs, bd]; };
    return { P, L, ort, kurve, stelle };
  }
  return { nah, route, bahn, N, G };
}
