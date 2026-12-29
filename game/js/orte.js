// Weitere Orte nach freien Fotos (Mapillary, Wikimedia Commons): Rosenstraße 13 und Umgebung,
// Autohaus Asch, Evangelische Kirche, Café Leopold, Pizzeria, Bahnhofsvorplatz, Ladenschilder.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

export function orte({ als, scene, rng, groundH, buildingAt, addSeg, world, gib, text, kiste, wand, block, stange, kugel, haus, aussen, flaeche }) {
  const r = rng(77), I = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
  const dreh = (p, ry) => new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, ry), V(1, 1, 1));
  const strasse = (name, a, b) => world.roads.find(q => q.name === name && Math.hypot(q.p[0][0] - a[0], q.p[0][2] - a[1]) < 3 && Math.hypot(q.p.at(-1)[0] - b[0], q.p.at(-1)[2] - b[1]) < 3).p.map(p => [p[0], p[2]]);
  // Abstand zum Fahrbahnrand (negativ = auf der Straße)
  const rand = (x, z) => { let m = 99; for (const q of world.roads) { if (['footway', 'path', 'steps', 'track'].includes(q.kind)) continue; for (let i = 1; i < q.p.length; i++) { const a = q.p[i - 1], b = q.p[i], dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t) - q.w / 2); } } return m; };
  // Punkte entlang einer Straße von Meter d0 bis d1, seitlich versetzt (rechts positiv)
  const entlang = (P, d0, d1, s) => { const o = []; let d = 0, z = d0; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L; while (z <= d + L && z <= d1) { const t = z - d; o.push([a[0] + dx * t - dz * s, a[1] + dz * t + dx * s]); z += 1.6; } d += L; } return o; };
  const reihe = (P, f, hoch = 0) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (buildingAt(...m) || buildingAt(...a) || buildingAt(...b) || rand(...m) < .35) continue; const bau = () => { f(a, b, m, Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(-(b[1] - a[1]), b[0] - a[0])); addSeg(a, b); }; if (hoch) als({ art: 'hecke', x: m[0], z: m[1], h: hoch }, bau); else bau(); } };
  const hecke = (P, h, w, c, palisade) => reihe(P, (a, b, m, L, ry) => {
    const g = new THREE.BoxGeometry(L + .25, h, w, 5, Math.ceil(h / .35), 3), p = g.attributes.position; const wert = (x, y, z) => { const n = Math.sin(x * 12.9 + y * 78.2 + z * 37.7 + m[0] * 3.1) * 43758.5; return (n - Math.floor(n) - .5) * .16; };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x, y + wert(z, x, y) * (y > 0 ? 1 : 0), z * (1 - .12 * (y / h + .5)) + wert(x, y, z)); } g.computeVertexNormals();
    const y = groundH(...m); gib(g, dreh(V(m[0], y + h / 2 + (palisade ? .4 : -.08), m[1]), ry), 'hecke', c);
    if (palisade) for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; gib(new THREE.CylinderGeometry(.135, .135, .8, 7), I(x + Math.sin(ry) * palisade, groundH(x, z) + .16 + r() * .05, z + Math.cos(ry) * palisade), 'putz', 0xa9714f); } }, h);
  const mauer = (P, h, d, mat, c) => reihe(P, (a, b, m, L, ry) => { gib(kiste(L + .05, h + .6, d), dreh(V(m[0], groundH(...m) + h / 2 - .3, m[1]), ry), mat, c); gib(kiste(L + .05, .07, d + .1), dreh(V(m[0], groundH(...m) + h, m[1]), ry), 'putz', 0xd9d6ce); });
  const strauch = (x, z, h, br, c, stamm = .8) => { if (buildingAt(x, z) || rand(x, z) < .5) return; const y = groundH(x, z); als({ art: 'hecke', x, z, h: h + stamm }, () => { stange(V(x, y - .2, z), V(x, y + stamm + h * .4, z), .1, 'bretter', 0x5a4534); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? br * .52 : 0, k = br * (.42 + r() * .2); gib(new THREE.IcosahedronGeometry(k, 2), I(x + Math.cos(a) * q, y + stamm + h * (.35 + .5 * r()), z + Math.sin(a) * q), 'hecke', c); } addSeg([x - .2, z], [x + .2, z]); }); };
  const spitz = (f, u, v, w, h, mat, c, o, d = .05) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w * .85); s.quadraticCurveTo(w * .46, h - w * .3, 0, h); s.quadraticCurveTo(-w * .46, h - w * .3, -w / 2, h - w * .85); f.geo(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }), mat, c, u, v, o); };
  const boden = (f, u = f.L / 2) => { const p = f.pos(u, 0, .6); return groundH(p.x, p.z) - f.y; };
  // Bauteil auf einer Dachfläche: Punkt zwischen First a-b (Anteil s) und Traufe (Anteil t)
  const aufDach = (a, b, c, d, s, t, w, h) => { const o = a.clone().lerp(b, s), q = c.clone().lerp(d, s), p = o.clone().lerp(q, t), sl = o.clone().sub(q).normalize(), e = b.clone().sub(a).normalize(), n = V().crossVectors(e, sl).normalize(); if (n.y < 0) { n.negate(); e.negate(); } const B = new THREE.Matrix4().makeBasis(e, sl, n); B.setPosition(p.clone().addScaledVector(n, .08)); gib(kiste(w, h, .14), B, 'glatt', 0x3b3f42); B.setPosition(p.clone().addScaledVector(n, .16)); gib(kiste(w - .16, h - .16, .02), B, 'glas', 0x8fa6b8); return p; };

  // ---------- Rosenstraße 13 (Straßenfotos von 2019: Kreuzung Rosenstraße/Nelkenstraße) ----------
  {
    // Das Haus selbst mit Garten und Innenräumen steht in rosen13.js
    // Kreuzung, Mauern und Hecken
    const J = [140.36, -234.93], NU = strasse('Nelkenstraße', J, [100.45, -143.77]), NO = strasse('Nelkenstraße', J, [205.56, -319.33]), RO = strasse('Rosenstraße', [217, -196.36], [57.08, -335.79]), k = RO.findIndex(p => Math.hypot(p[0] - J[0], p[1] - J[1]) < .1), RW = RO.slice(k), RV = RO.slice(0, k + 1).reverse();
    hecke(entlang(RV, 23, 40, 4), 1.5, .9, 0x4d6b38);
    // Nr. 15: Mauer aus hellem Kalkstein mit Pfeilern und dunklem Stabgitter
    for (const P of [entlang(RW, 6, 34, -4), entlang(NU, 6.5, 30, 4)]) { mauer(P, .5, .32, 'stein', 0xe6d8b8); for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if ([a, b].some(q => buildingAt(...q) || rand(...q) < .35)) continue; const A = V(a[0], groundH(...a), a[1]), B = V(b[0], groundH(...b), b[1]); if (i % 3 === 1) { gib(kiste(.5, 1.7, .5), dreh(V(A.x, A.y + .45, A.z), Math.atan2(-(b[1] - a[1]), b[0] - a[0])), 'stein', 0xe6d8b8); gib(kiste(.58, .07, .58), dreh(V(A.x, A.y + 1.33, A.z), Math.atan2(-(b[1] - a[1]), b[0] - a[0])), 'putz', 0xd9d6ce); } for (const h of [.62, 1.12]) stange(A.clone().add(V(0, h, 0)), B.clone().add(V(0, h, 0)), .022, 'blech', 0x25292c); for (let k = 0; k < 11; k++) { const q = A.clone().lerp(B, (k + .5) / 11); stange(q.clone().add(V(0, .55, 0)), q.clone().add(V(0, 1.15, 0)), .011, 'blech', 0x25292c); } } }
    hecke(entlang(RW, 8, 34, 4.1), 3.1, 1.15, 0x4a6a35, -.62); hecke(entlang(NO, 8, 23, -4.1), 3.0, 1.15, 0x4a6a35, .62); hecke(entlang(NO, 9, 40, 4), 2.1, 1.1, 0x46663a);
    // Garten von Nr. 15: rote Ahorne, Ginkgo, Säulenzypressen
    for (const [d, s, h, br, c] of [[7.5, -6.6, 3.0, 1.7, 0x7a3040], [12, -6.4, 3.4, 1.8, 0x6e2c3e], [25, -6.4, 3.2, 1.8, 0x7e3a46]]) { const p = [s, s + .6, s + 1].map(v => entlang(RW, d, d, v)[0]).find(v => !buildingAt(...v)); if (!p) continue; strauch(p[0], p[1], h, br, c, 1.2); } { const p = entlang(NU, 14, 14, 6.6)[0]; strauch(p[0], p[1], 4.4, 1.7, 0xb8a83a, 1.8); const q = entlang(NU, 9.5, 9.5, 6.4)[0], y = groundH(...q); for (const e of [0, .9]) if (!buildingAt(q[0] + e, q[1])) gib(new THREE.ConeGeometry(.55, 3.4 - e, 9, 5), I(q[0] + e, y + 1.6, q[1]), 'hecke', 0x35502c); }
    // Straßenlaterne an der Ecke
    { const p = entlang(NU, 5.5, 5.5, 3.6)[0], y = groundH(...p); stange(V(p[0], y, p[1]), V(p[0], y + 5.6, p[1]), .06, 'blech', 0x9aa0a2); gib(kiste(.85, .14, .32), dreh(V(p[0] + .3, y + 5.65, p[1] - .15), .4), 'glatt', 0xc9cdce); addSeg([p[0] - .1, p[1]], [p[0] + .1, p[1]]); }
    { const p = entlang(RV, 5, 5, -3.7)[0], y = groundH(...p); stange(V(p[0], y, p[1]), V(p[0], y + 2.6, p[1]), .035, 'blech', 0x9aa0a2); for (const [t, ry, v, P] of [['Rosenstraße', -Math.atan2(RV[1][1] - RV[0][1], RV[1][0] - RV[0][0]), 2.5, 0], ['Nelkenstraße', -Math.atan2(NO[1][1] - NO[0][1], NO[1][0] - NO[0][0]), 2.25, 0]]) for (const f of [0, Math.PI]) { const m = text(t, 1.05, .2, '#ffffff', { bg: '#1c4f9e', px: 512 }); m.position.set(p[0] + Math.sin(ry + f) * .05, y + v, p[1] + Math.cos(ry + f) * .05); m.rotation.y = ry + f; scene.add(m); } }
    // Rosenstraße 15: Anbau mit Bogenfenster zur Kreuzung
    for (const [a, b, bogen] of [[[122.99, -234.61], [126.02, -232.5], 0], [[126.02, -232.5], [122.4, -227.28], 1], [[119.21, -241.75], [125.12, -237.62], 0], [[125.12, -237.62], [122.99, -234.61], 0]]) { const f = wand(a, b, 8.03), g = boden(f), w = { c: 0xf7f6f2, bank: 0xb9b2a6 }; if (bogen) { f.fenster(f.L / 2 - 1.3, g + 1.6, 1.1, 1.3, 1, w); f.fenster(f.L / 2 + 1.3, g + 1.6, 1.1, 1.3, 1, w); f.bogen(f.L / 2, g + 3.3, 1.7, 1.9, 'glatt', 0xf7f6f2, .01, .05); f.bogen(f.L / 2, g + 3.4, 1.5, 1.7, 'glas', 0x55626c, .05, .03); f.box('glatt', 0xf7f6f2, f.L / 2, g + 4.2, .1, .07, 1.6, .05); f.box('glatt', 0xf7f6f2, f.L / 2, g + 4.2, .1, 1.5, .07, .05); } else { f.fenster(f.L / 2, g + 1.7, Math.min(1.3, f.L - 1.2), 1.25, f.L > 4 ? 2 : 1, w); if (f.L > 5) f.fenster(f.L / 2, g + 4.5, 1.1, 1.2, 2, w); } }
    // Garagen am Haus Nelkenstraße 7
    { const G = wand([148.26, -262.2], [143.65, -256.22], 10.57), g = boden(G); for (const [u, c] of [[2, 0xe9ebec], [5.3, 0x7d858c]]) { G.box('rippen', c, u, g + 1.1, .06, 2.6, 2.2, .06); G.box('putz', 0xb5573a, u + 1.5, g + 1.2, .08, .25, 2.5, .2); } G.box('blech', 0xc4cacc, G.L / 2, g + 2.75, .5, G.L, .12, 1.1); }
  }

  // ---------- Evangelische Kirche, Hechinger Straße 3 (Fotos: Wikimedia Commons) ----------
  {
    const Y = 7.26, SA = 0xe0c994, SD = 0xc9b07c, SCH = 0x4c545c, ry = -.0455, LICHT = 0x3a4650;
    const S = wand([-176.5, 317.8], [-160.4, 318.55], Y, [-168, 330]), N = wand([-176.55, 308.01], [-160.03, 308.51], Y, [-168, 295]);
    for (const [f, U] of [[S, [2.7, 8.1, 13.6]], [N, [2.8, 8.3, 13.7]]]) { for (const u of U) for (const q of [-.68, .68]) { spitz(f, u + q, 2.1, 1.12, 3.3, 'quader', SD, .0, .07); spitz(f, u + q, 2.25, .86, 3.0, 'glas', LICHT, .05, .04); f.box('quader', SD, u + q, 3.3, .11, .08, 2.1, .06); f.box('quader', SD, u + q, 4.25, .11, .8, .08, .06); } f.box('quader', SD, f.L / 2, 1.5, .06, f.L, .14, .16); f.box('quader', SD, f.L / 2, 6.25, .08, f.L, .22, .2); }
    const O = wand([-156.57, 311.28], [-156.23, 315.77], Y, [-140, 313]); spitz(O, O.L / 2, 2.2, 1.5, 3.7, 'quader', SD, 0, .07); spitz(O, O.L / 2, 2.4, 1.15, 3.3, 'glas', LICHT, .05, .04);
    // Westturm mit Staffelgiebeln und Schieferhelm
    const c = [-177.5, 312.72], h = 2.6, HT = 16, dx = Math.cos(ry), dz = -Math.sin(ry), T = (a, y, d) => V(c[0] + dx * a - dz * d, Y + y, c[1] + dz * a + dx * d), tb = (mat, col, a, y, d, w, hh, t) => gib(kiste(w, hh, t), dreh(T(a, y, d), ry), mat, col);
    tb('quader', SA, 0, HT / 2 - 1, 0, h * 2, HT + 2, h * 2); for (const y of [.5, 9.3, 14.9]) tb('quader', SD, 0, y, 0, h * 2 + .3, .28, h * 2 + .3);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, s = Math.sin(a), k = Math.cos(a); const p = (u, y, o) => T(s * o + k * u, y, k * o - s * u); const F = wand([p(-h, 0, h).x, p(-h, 0, h).z], [p(h, 0, h).x, p(h, 0, h).z], Y, [p(0, 0, 9).x, p(0, 0, 9).z]);
      // Staffelgiebel: Mitte hoch, zu den Ecken abgetreppt, Ecktürmchen
      for (const [u, w, v] of [[0, 1.3, 3.2], [-1.0, .75, 2.3], [1.0, .75, 2.3], [-1.75, .8, 1.4], [1.75, .8, 1.4]]) { F.box('quader', SA, F.L / 2 + u, HT + v / 2, -.2, w, v, .5); F.box('quader', SD, F.L / 2 + u, HT + v + .06, -.2, w + .14, .14, .64); }
      F.box('quader', SA, .25, HT - .1, 0, .8, 2.3, .8); F.box('quader', SD, .25, HT + 1.1, 0, .95, .16, .95);
      spitz(F, F.L / 2, 10.4, 1.65, 4.0, 'quader', SD, 0, .08); spitz(F, F.L / 2, 10.6, 1.3, 3.6, 'lamellen', 0x5b4638, .05, .06); if (i !== 1) { spitz(F, F.L / 2, 5.6, .9, 2.2, 'quader', SD, 0, .07); spitz(F, F.L / 2, 5.75, .6, 1.85, 'glas', LICHT, .05, .04); } }
    { const g = new THREE.ConeGeometry(2.35, 9.6, 8, 1).toNonIndexed(); g.computeVertexNormals(); gib(g, dreh(T(0, HT + 4.6, 0), ry), 'dach', SCH); } kugel(T(0, HT + 9.6, 0), .24, 'blech', 0xd9a93a); stange(T(0, HT + 9.6, 0), T(0, HT + 11.3, 0), .04, 'blech', 0xd9a93a); stange(T(-.4, HT + 10.8, 0), T(.4, HT + 10.8, 0), .04, 'blech', 0xd9a93a);
    // Hauptportal im Turm
    const p1 = T(-h, 0, -h), p2 = T(-h, 0, h), W = wand([p1.x, p1.z], [p2.x, p2.z], Y, [-200, 312]), g = Math.max(0, boden(W)); spitz(W, W.L / 2, g, 2.3, 3.9, 'quader', SD, .0, .12); spitz(W, W.L / 2, g, 1.75, 3.45, 'bretter', 0x7a5236, .1, .05); W.box('blech', 0x2c2723, W.L / 2, g + 1.4, .17, .05, 2.8, .03); for (let i = 0; i < 2; i++) W.box('stein', 0xbdb39d, W.L / 2, g + .02 - i * .16, .6 + i * .35, 3, .17, 1.2);
    addSeg([p1.x, p1.z], [p2.x, p2.z]);
    // Hecke zur Straße wie auf dem Foto
    const HE = strasse('Hechinger Straße', [-199.14, 308.42], [-127.05, 381.79]); hecke(entlang(HE, 22, 44, -5.6), 1.4, .9, 0x5f6b38);
  }

  // ---------- Café Leopold, Tailfinger Straße 4 (Straßenfotos von 2015) ----------
  {
    const f = wand([-263.6, 294.8], [-273.75, 300.69], 5.65), g = boden(f), RT = 0x7c2b2e, GR = 0x2f4b3c, L = f.L;
    f.box('putz', 0xf3f0e8, L / 2, g + 1.4, .1, L - .1, 3.0, .16); f.box('stein', 0xa9a49a, L / 2, g + .2, .16, L, .9, .16);
    for (const v of [.72, 2.86]) f.box('bretter', RT, L / 2, g + v, .2, L - .1, .2, .1); for (let i = 0; i <= 8; i++) f.box('bretter', RT, .15 + (L - .3) * i / 8, g + 1.8, .2, .18, 2.1, .1); for (const [i, s] of [[0, 1], [7, -1]]) f.box('bretter', RT, .15 + (L - .3) * (i + .5) / 8, g + 1.78, .2, .15, 2.3, .09, [0, 0, s * .52]);
    for (const i of [1, 2, 5, 6]) { const u = .15 + (L - .3) * (i + .5) / 8; f.fenster(u, g + 1.9, 1.0, 1.35, 2, { tief: .19, quer: .68 }); f.box('bretter', 0x3f5a35, u, g + 1.08, .42, 1.05, .24, .28); for (let k = 0; k < 4; k++) f.geo(new THREE.IcosahedronGeometry(.13, 0), 'hecke', [0xc23a4a, 0xe06a7a][k % 2], u - .36 + k * .24, g + 1.27, .45); }
    { const u = .15 + (L - .3) * 4 / 8 - .65; f.box('bretter', 0x5a3524, u, g + 1.25, .24, 1.05, 2.3, .06); f.box('glas', 0x55626c, u, g + 1.7, .28, .6, 1.0, .02); f.box('stein', 0xb0aba2, u, g + .06, .5, 1.6, .2, .7); }
    f.box('blech', GR, L / 2, g + 3.12, .5, L, .1, 1.0, [.25, 0, 0]); f.schild(text('Café Leopold', 3.6, .55, '#5b2022', { font: 'bold 60px Georgia' }), L / 2 + 1.6, g + 3.62, .1);
    for (const [v, us, laden] of [[5.25, [-4.1, -2.05, 0, 2.05, 4.1], 1], [8.0, [-2.1, 0, 2.1], 1], [10.6, [-.65, .65], 0]]) for (const u of us) { f.fenster(L / 2 + u, g + v, .85, 1.25, 2, { quer: .68 }); if (laden) for (const q of [-.66, .66]) f.box('bretter', GR, L / 2 + u + q, g + v, .06, .4, 1.3, .05); }
    // Wirtshausschild: goldener Hirsch am Ausleger
    const w = f.pos(L - .5, g + 5.3, 0), e = f.pos(L - .5, g + 5.3, 2.4), G = 0xc79a3c, q = (t, y) => w.clone().lerp(e, t).add(V(0, y, 0)); stange(w, e, .04, 'blech', 0x2a2a2a); stange(q(0, .9), q(.8, .02), .03, 'blech', 0x2a2a2a); stange(q(.45, .55), q(.8, .6), .13, 'blech', G); for (const t of [.47, .52, .74, .79]) stange(q(t, .02), q(t, .5), .03, 'blech', G); stange(q(.79, .6), q(.88, 1.0), .07, 'blech', G); stange(q(.87, 1.02), q(.97, .97), .06, 'blech', G); for (const s of [-.08, .1]) { stange(q(.87, 1.05), q(.87 + s, 1.45), .018, 'blech', G); stange(q(.87 + s * .6, 1.28), q(.87 + s * 1.7, 1.38), .014, 'blech', G); }
  }

  // ---------- Pizzeria Mediterranea, Hechinger Straße 2 (Straßenfotos von 2022) ----------
  {
    const f = wand([-243.42, 301.85], [-228.69, 298.02], 6.03), g = boden(f), BR = 0x3f2a20, L = f.L;
    f.box('putz', 0xd3b48e, L / 2, g + 1.35, .1, L - .1, 3.1, .14); f.fenster(3.6, g + 1.45, 5.2, 2.0, 4, { c: BR, tief: .18 }); f.fenster(11.6, g + 1.45, 5.0, 2.0, 4, { c: BR, tief: .18 }); f.box('bretter', 0x5a3a28, 7.6, g + 1.15, .2, 1.2, 2.3, .06); f.box('glas', 0x55626c, 7.6, g + 1.5, .24, .75, 1.2, .02); f.box('stein', 0xb0aba2, 7.6, g + .04, .6, 1.9, .2, 1);
    f.box('bretter', BR, L / 2, g + 3.0, .75, L, .14, 1.5); f.box('bretter', BR, L / 2, g + 3.45, 1.45, L, .95, .1); for (const u of [.05, L - .05]) f.box('bretter', BR, u, g + 3.45, .75, .1, .95, 1.4);
    f.schild(text('Pizzeria Mediterranea', 6.2, .7, '#f3e6c8', { bg: '#7a1f1c', font: 'bold 60px Georgia' }), L / 2, g + 3.45, 1.53); for (const [i, c] of [0x1f7a3f, 0xf4f4f0, 0xc0282d].entries()) f.box('glatt', c, L / 2 - 3.9 + i * .22, g + 3.45, 1.52, .22, .6, .03);
    for (const u of [2, 5, 10, 13]) { f.box('bretter', 0x7a5a3a, u, g + .74, 2.6, .9, .05, .9); f.box('blech', 0x44484a, u, g + .36, 2.6, .07, .72, .07); }
  }
  // Gelber Wegweiser an der Hauptkreuzung
  {
    const p = [[-222.5, 296.5], [-221, 299], [-224, 295], [-219, 303], [-227, 294]].find(q => rand(...q) > .5 && !buildingAt(...q)); if (p) { const y = groundH(...p), ry = -2.2; for (const s of [-.75, .75]) stange(V(p[0] + Math.cos(ry) * s, y, p[1] - Math.sin(ry) * s), V(p[0] + Math.cos(ry) * s, y + 3.6, p[1] - Math.sin(ry) * s), .045, 'blech', 0x9aa0a2); gib(kiste(2.1, 1.9, .06), dreh(V(p[0], y + 2.9, p[1]), ry), 'glatt', 0xf0b400); [['↑ Kayh', 3.5], ['↑ Rathaus', 3.1], ['Tübingen →', 2.7], ['Reusten →', 2.3]].forEach(([t, v]) => { const m = text(t, 1.8, .36, '#14181a', { px: 512 }); m.position.set(p[0] + Math.sin(ry) * .05, y + v, p[1] + Math.cos(ry) * .05); m.rotation.y = ry; scene.add(m); }); addSeg([p[0] - .8, p[1]], [p[0] + .8, p[1]]); }
  }

  // ---------- Bahnhofsvorplatz: rote Fahrradständer und Stationsschilder (Straßenfoto von 2022) ----------
  {
    const RT = 0xc4272b, d = [.79, .613], n = [-.613, .79], ry = Math.atan2(-d[1], d[0]), c = [[272, -293], [276, -291], [280, -289], [284, -286]].find(p => [-5, 0, 5].every(t => !buildingAt(p[0] + d[0] * t, p[1] + d[1] * t) && rand(p[0] + d[0] * t, p[1] + d[1] * t) > 1.8));
    if (c) { const P = (u, y, w) => { const x = c[0] + d[0] * u + n[0] * w, z = c[1] + d[1] * u + n[1] * w; return V(x, groundH(...c) + y, z); };
      for (let i = 0; i <= 5; i++) { const u = -5 + i * 2; stange(P(u, 0, -1), P(u, 2.4, -1), .045, 'glatt', RT); stange(P(u, 0, 1), P(u, 2.1, 1), .045, 'glatt', RT); stange(P(u, 2.4, -1), P(u, 2.62, 0), .04, 'glatt', RT); stange(P(u, 2.62, 0), P(u, 2.1, 1.1), .04, 'glatt', RT); } for (const [y, w] of [[2.4, -1], [2.62, 0], [2.1, 1.1], [1.2, -1]]) stange(P(-5, y, w), P(5, y, w), .035, 'glatt', RT); flaeche([P(-5.1, 2.42, -1.1), P(5.1, 2.42, -1.1), P(5.1, 2.66, 0), P(-5.1, 2.66, 0)], 'glas', 0x9fb1ba, .03); flaeche([P(-5.1, 2.66, 0), P(5.1, 2.66, 0), P(5.1, 2.12, 1.15), P(-5.1, 2.12, 1.15)], 'glas', 0x9fb1ba, .03);
      for (let i = 0; i < 8; i++) { if (i === 3) continue; const u = -4.3 + i * 1.2, F = [0x2b4f86, 0x1b1d20, 0xb01c22, 0x3f6b4a, 0xd0d3d5][i % 5]; for (const w of [-.55, .5]) gib(new THREE.TorusGeometry(.32, .025, 5, 16), dreh(P(u, .34, w), ry + Math.PI / 2), 'glatt', 0x1a1c1e); stange(P(u, .34, -.55), P(u, .82, -.2), .022, 'blech', F); stange(P(u, .82, -.2), P(u, .85, .4), .022, 'blech', F); stange(P(u, .85, .4), P(u, .34, .5), .022, 'blech', F); stange(P(u, .82, -.2), P(u, .3, .02), .022, 'blech', F); stange(P(u, .3, .02), P(u, .85, .38), .022, 'blech', F); gib(kiste(.12, .05, .26), dreh(P(u, .95, -.22), ry), 'glatt', 0x15171a); stange(P(u - .26, 1.02, .4), P(u + .26, 1.02, .4), .018, 'blech', 0x222222); }
      const e = [-5, 5].map(u => { const v = P(u, 0, -1); return [v.x, v.z]; }); addSeg(...e);
      for (const u of [-8, 9]) { const v = P(u, 0, -1.5); if (buildingAt(v.x, v.z) || rand(v.x, v.z) < .4) continue; stange(v, v.clone().add(V(0, 3.1, 0)), .05, 'blech', 0x9aa0a2); for (const f of [0, Math.PI]) { const m = text('Altingen (Württ)', 2.1, .4, '#ffffff', { bg: '#c4272b', px: 512 }); m.position.set(v.x + Math.sin(ry + f) * .06, v.y + 2.95, v.z + Math.cos(ry + f) * .06); m.rotation.y = ry + f; scene.add(m); } } }
  }

  // Kindergarten: Fensterbänder rundum (geschätzt, kein Foto gefunden)
  { const b = haus('Am Alten Ämmerle 11'); if (b) for (const [p, q] of aussen(b)) { const f = wand(p, q, b.y0); if (f.L < 3) continue; const g = boden(f), n = Math.max(1, Math.floor(f.L / 3.6)); if (g > 1.6) continue; for (let i = 0; i < n; i++) f.fenster(f.L * (i + .5) / n, g + 1.45, Math.min(2.4, f.L / n - .8), 1.5, 2, { c: [0xd8482f, 0xf0b52c, 0x2f7ab0][i % 3], quer: .7 }); } }
  // ---------- Schilder an Läden (Lage nach OpenStreetMap, Gestaltung frei) ----------
  for (const [a, t, w, fg, bg] of [["Römerstraße 2", "s' Bahnhöfle", 3.4, '#f6e7c1', '#5a2d1c'], ['Schwedenstraße 36', 'Halali Burger', 3.6, '#ffffff', '#2f4a2c'], ['Bachstraße 10', 'Bühler Einrichtungen', 5, '#ffffff', '#3b4650'], ['Am Alten Ämmerle 11', 'Kindergarten Am Alten Ämmerle', 5.2, '#ffffff', '#2f7a4a']]) {
    const b = haus(a); if (!b) continue; const K = aussen(b).filter(([p, q]) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < w + .4) return false; const F = wand(p, q, 0); return [2, 4, 6, 8, 10].every(o => { const v = F.pos(L / 2, 0, o); return !buildingAt(v.x, v.z); }); }).map(([p, q]) => [rand((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), p, q]).sort((x, y) => x[0] - y[0])[0]; if (!K) continue;
    const f = wand(K[1], K[2], b.y0), g = boden(f); f.box('glatt', 0x2b2b2b, f.L / 2, g + 3.0, .1, w + .1, .68, .08); f.schild(text(t, w, .58, fg, { bg, font: 'bold 60px Georgia' }), f.L / 2, g + 3.0, .16); const k = f.pos(f.L / 2, g + 2.6, 9), z = f.pos(f.L / 2, g + 2.6, 0); (world.schilder ||= []).push([k.x, k.y, k.z, z.x, z.y, z.z]);
  }
}
