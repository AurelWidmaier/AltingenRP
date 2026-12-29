// Wahrzeichen von Altingen, von Hand nach öffentlichen Fotos nachgebaut:
// Bäckerei Gehr (alter Bahnhof), Grundschule, Volksbank, Kreissparkasse, Rettungszentrum.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { orte } from './orte.js';
import { vorlagen } from './vorlagen.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

export function wahrzeichen({ scene, T, canvasTex, rng, groundH, buildingAt, addSeg: segNeu, platte, world }) {
  // Umfahrbare Stücke (Hecken, Sträucher, Tannen): alles, was in als() gebaut wird, verschwindet zusammen mit seiner Kollision
  let stueck = null; const als = (f, fn) => { stueck = { teile: [], netz: [], ...f }; stueck.k = 'o' + f.x + ':' + f.z; fn(); stueck = null; }, addSeg = (...a) => { const s = segNeu(...a); if (stueck) s[5] = stueck; return s; };
  // ---------- Werkzeuge ----------
  T.klinker = canvasTex(512, (g, s) => { const r = rng(91); g.fillStyle = '#b9b6b0'; g.fillRect(0, 0, s, s); const h = s / 24; for (let y = 0; y < 24; y++) { let x = -r() * 60; while (x < s) { const w = 46 + r() * 46, v = 196 + r() * 52 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 9})`; g.fillRect(x + 1, y * h + 1.5, w - 2, h - 3); x += w; } } });
  T.rippen = canvasTex(256, (g, s) => { for (let i = 0; i < 16; i++) { const q = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); q.addColorStop(0, '#9a9a9a'); q.addColorStop(.25, '#ffffff'); q.addColorStop(.8, '#efefef'); q.addColorStop(1, '#8a8a8a'); g.fillStyle = q; g.fillRect(i * 16, 0, 16, s); } });
  T.latten = canvasTex(512, (g, s) => { const r = rng(17); for (let i = 0; i < 32; i++) { const v = 165 + r() * 75; g.fillStyle = `rgb(${v | 0},${v * .93 | 0},${v * .84 | 0})`; g.fillRect(i * 16, 0, 16, s); g.fillStyle = 'rgba(30,18,8,.75)'; g.fillRect(i * 16, 0, 4, s); g.fillStyle = 'rgba(60,35,15,.13)'; for (let k = 0; k < 6; k++) g.fillRect(i * 16 + 5 + r() * 10, r() * s, 1, 80 + r() * 160); } });
  T.lamellen = canvasTex(128, (g, s) => { for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(0, i * 16, 0, i * 16 + 16); q.addColorStop(0, '#fff'); q.addColorStop(.7, '#ccc'); q.addColorStop(1, '#444'); g.fillStyle = q; g.fillRect(0, i * 16, s, 16); } });
  T.hecke = canvasTex(256, (g, s) => { const r = rng(23); g.fillStyle = '#5d6a55'; g.fillRect(0, 0, s, s); for (let i = 0; i < 1500; i++) { const v = 90 + r() * 165 | 0; g.fillStyle = `rgb(${v},${v},${v * .86 | 0})`; g.save(); g.translate(r() * s, r() * s); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, 5, 2.4, 0, 0, 7); g.fill(); g.restore(); } });
  T.schalung = canvasTex(512, (g, s) => { const r = rng(18); for (let i = 0; i < 16; i++) { const v = 226 + r() * 26; g.fillStyle = `rgb(${v | 0},${v * .985 | 0},${v * .96 | 0})`; g.fillRect(i * 32, 0, 32, s); g.fillStyle = 'rgba(70,62,52,.42)'; g.fillRect(i * 32, 0, 2, s); g.fillStyle = 'rgba(120,100,76,.10)'; for (let k = 0; k < 14; k++) g.fillRect(i * 32 + 4 + r() * 25, r() * s, 1, 60 + r() * 200); for (let k = 0; k < 2; k++) { g.beginPath(); g.ellipse(i * 32 + 8 + r() * 16, r() * s, 1.6, 3.4, 0, 0, 7); g.fill(); } } });
  T.platten = canvasTex(1024, (g, s) => { const r = rng(44); g.fillStyle = '#8b8a86'; g.fillRect(0, 0, s, s); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const v = 186 + r() * 22 | 0, b = 58, k = (s - b) / 3; g.fillStyle = `rgb(${v},${v - 2},${v - 8})`; g.fillRect(b + i * k + 3, b + j * k + 3, k - 6, k - 6); } for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < .5 ? '40,38,34' : '255,255,250'},${r() * .1})`; g.fillRect(r() * s, r() * s, 3, 3); } });
  const M = (o, s) => ({ s, m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: 2, ...o }) });
  const MAT = {
    putz: M({ map: T.plaster, bumpMap: T.plasterB, bumpScale: .7 }, .4), klinker: M({ map: T.klinker, bumpMap: T.klinker, bumpScale: 1.2 }, .5), dach: M({ map: T.roof, bumpMap: T.roofB, bumpScale: 2.4, roughness: .8 }, .5),
    rippen: M({ map: T.rippen, bumpMap: T.rippen, bumpScale: 1.5, roughness: .55, metalness: .2 }, .6), latten: M({ map: T.latten, bumpMap: T.latten, bumpScale: 2 }, .3), bretter: M({ map: T.boards, bumpMap: T.boards, bumpScale: 1.5 }, .55), stein: M({ map: T.stone, bumpMap: T.stoneB, bumpScale: 2 }, .4),
    hecke: M({ map: T.hecke, bumpMap: T.hecke, bumpScale: 3 }, .7), quader: M({ map: T.quader, bumpMap: T.quader, bumpScale: .8 }, .4),
    lamellen: M({ map: T.lamellen, bumpMap: T.lamellen, bumpScale: 1, roughness: .5 }, 1.6), glatt: M({ roughness: .6 }, 1), blech: M({ roughness: .35, metalness: .6 }, 1), glas: M({ roughness: .05, metalness: .55, envMapIntensity: 1.4 }, 1), pflaster: M({ map: T.pave, bumpMap: T.paveB, bumpScale: .8 }, .6), schalung: M({ map: T.schalung, bumpMap: T.schalung, bumpScale: 1 }, .5), platten: M({ map: T.platten, bumpMap: T.platten, bumpScale: .5, roughness: .8 }, 1 / 4.4),
  };
  const sack = {}, col = new THREE.Color();
  // Geometrie in Metern texturieren, einfärben und je Material sammeln (wenige Zeichenaufrufe)
  const gib = (geo, mtx, mat, c) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), p = g.attributes.position, n = g.attributes.normal, k = MAT[mat].s, uv = new Float32Array(p.count * 2), cc = new Float32Array(p.count * 3); col.set(c);
    for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); uv.set(ay > ax && ay > az ? [p.getX(i) * k, p.getZ(i) * k] : ax > az ? [p.getZ(i) * k, p.getY(i) * k] : [p.getX(i) * k, p.getY(i) * k], i * 2); cc.set([col.r, col.g, col.b], i * 3); }
    for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); g.applyMatrix4(mtx); g.stueck = stueck; (sack[mat] ||= []).push(g);
  };
  const text = (t, w, h, fg, { bg, font = 'bold 200px Arial', px = 1024 } = {}) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.max(8, Math.round(px * h / w)); const g = c.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, px, c.height); } g.fillStyle = fg; g.font = font.replace(/\d+px/, Math.round(c.height * .82) + 'px'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, px / 2, c.height * .54, px * .98); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: x, roughness: .6, transparent: !bg, alphaTest: bg ? 0 : .3 })); };
  const kiste = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // Ansicht einer Wand: u läuft von links nach rechts (von außen gesehen), v ist Höhe über y, o Abstand nach außen
  const wand = (a, b, y, aussen) => {
    let dx = b[0] - a[0], dz = b[1] - a[1]; const L = Math.hypot(dx, dz); dx /= L; dz /= L; let n = [-dz, dx];
    const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (aussen ? (aussen[0] - mx) * n[0] + (aussen[1] - mz) * n[1] < 0 : buildingAt(mx + n[0] * .4, mz + n[1] * .4)) n = [-n[0], -n[1]];
    const ry = Math.atan2(n[0], n[1]), ux = Math.cos(ry), uz = -Math.sin(ry), s = ux * dx + uz * dz > 0 ? a : b;
    const pos = (u, v, o) => V(s[0] + ux * u + n[0] * o, y + v, s[1] + uz * u + n[1] * o), dreh = new THREE.Quaternion().setFromAxisAngle(UP, ry);
    const F = {
      L, y, n, ry, pos, geo: (g, mat, c, u, v, o = 0, rot) => { const q = dreh.clone(); if (rot) q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))); gib(g, new THREE.Matrix4().compose(pos(u, v, o), q, V(1, 1, 1)), mat, c); },
      box: (mat, c, u, v, o, w, h, d, rot) => F.geo(kiste(w, h, d), mat, c, u, v, o, rot),
      schild: (m, u, v, o = .06) => { m.position.copy(pos(u, v, o)); m.rotation.y = ry; scene.add(m); return m; },
      // Fensterband mit n Scheiben; u, v = Mitte
      fenster: (u, v, w, h, n = 1, { c = 0xf4f2ec, bank, quer, tief = .02, glas = 0x55626c, st = .07 } = {}) => {
        if (glas != null) F.box('glas', glas, u, v, tief, w, h, .02); F.box('glatt', c, u, v + h / 2, tief + .03, w + st, st, .1); F.box('glatt', c, u, v - h / 2, tief + .03, w + st, st, .1);
        for (let i = 0; i <= n; i++) F.box('glatt', c, u - w / 2 + w * i / n, v, tief + .03, i && i < n ? st * .8 : st, h, .09); if (quer) F.box('glatt', c, u, v - h / 2 + h * quer, tief + .03, w, st * .7, .07);
        if (bank) F.box('putz', bank, u, v - h / 2 - .1, tief + .1, w + .25, .13, .26);
      },
      bogen: (u, v, w, h, mat, c, o = .02, d = .05) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); F.geo(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 14 }), mat, c, u, v, o); },
    }; return F;
  };
  // Senkrechter Baukörper über einem Grundriss, oben flach mit Dachkante
  const block = (P, y0, y1, mat, c, { kante = 0x8d9298, dach = 0x77756f, hoehe = .12, vor = .06 } = {}) => {
    const sh = new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1]))), I = new THREE.Matrix4();
    P.forEach((a, i) => { const b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) return; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); const q = new THREE.Matrix4().compose(V(m[0], (y0 + y1) / 2, m[1]), new THREE.Quaternion().setFromAxisAngle(UP, ry), V(1, 1, 1)); gib(new THREE.PlaneGeometry(L, y1 - y0), q, mat, c); if (kante != null) { q.setPosition(m[0], y1, m[1]); gib(kiste(L + vor, hoehe, .34 + vor), q, 'blech', kante); } });
    const g = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2); gib(g, I.makeTranslation(0, y1 - .02, 0), 'putz', dach); gib(g, I.makeTranslation(0, y0, 0), 'putz', 0xd9d6cf);
  };
  // Dachfläche aus Eckpunkten, mit Unterseite
  const flaeche = (P, mat, c, dicke = .12) => { const n = V(); P.forEach((a, i) => { const b = P[(i + 1) % P.length]; n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y); }); n.normalize(); if (n.y < 0) n.negate(); const h = V().crossVectors(UP, n).normalize(), s = V().crossVectors(n, h), B = new THREE.Matrix4().makeBasis(h, s, n), o = P[0], sh = new THREE.Shape(P.map(p => { const d = p.clone().sub(o); return new THREE.Vector2(d.dot(h), d.dot(s)); })); B.setPosition(o.clone().addScaledVector(n, -dicke)); gib(new THREE.ExtrudeGeometry(sh, { depth: dicke, bevelEnabled: false }), B, mat, c); };
  const stange = (a, b, r, mat, c) => { const d = b.clone().sub(a), L = d.length(); gib(new THREE.CylinderGeometry(r, r, L, 8), new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), V(1, 1, 1)), mat, c); };
  const kugel = (p, r, mat, c) => gib(new THREE.SphereGeometry(r, 14, 10), new THREE.Matrix4().makeTranslation(p.x, p.y, p.z), mat, c);
  const haus = a => world.buildings.find(b => b.a === a);
  // Alle Außenkanten eines Hauses (ohne Kanten zwischen Hausteilen)
  const aussen = b => b.g.flatMap(g => g.map((p, i) => [p, g[(i + 1) % g.length]])).filter(([p, q]) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < .6) return false; const n = [-(q[1] - p[1]) / L * .25, (q[0] - p[0]) / L * .25], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return !buildingAt(m[0] + n[0], m[1] + n[1]) !== !buildingAt(m[0] - n[0], m[1] - n[1]); });

  // ---------- Bäckerei Gehr im alten Bahnhof (Fotos: Giftzwerg 88, Martin Hahn; Pläne Staatsarchiv Ludwigsburg) ----------
  {
    const B0 = [248.05, -313.71], d = [.8216, .5700], n = [-.5700, .8216], Y = 11.42, PUTZ = 0xecdcab, SIMS = 0xf1e4bd, ROT = 0xa81d26, ZI = 0xa5482e, ZIW = 0x8a4a38, RINNE = 0x7f868b, STEIN = 0xb7a988;
    const P2 = (u, w) => [B0[0] + d[0] * u + n[0] * w, B0[1] + d[1] * u + n[1] * w], P = (u, y, w) => { const p = P2(u, w); return V(p[0], Y + y, p[1]); };
    const F = (u0, w0, u1, w1, ou, ow) => wand(P2(u0, w0), P2(u1, w1), Y, P2(ou, ow));
    const vieleck = (pts, c = PUTZ, loch = []) => { const o = pts[0], e = pts[1].clone().sub(o).setY(0).normalize(), nn = V().crossVectors(e, UP), sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p.clone().sub(o).dot(e), p.y - o.y))); sh.holes.push(...loch); const m = new THREE.Matrix4().makeBasis(e, UP, nn); m.setPosition(o); gib(new THREE.ShapeGeometry(sh), m, 'putz', c); };
    // Hauptbau: zweigeschossig, First quer zur Straße, Krüppelwalm auf beiden Seiten
    const l = -6.52, r = 0, vo = .3, hi = -8.76, eY = 5.2, fY = 8.9, m = (l + r) / 2, kY = 7.1, U = .38, st = (fY - eY) / (m - l), kh = (fY - kY) / st, eU = eY - U * st;
    for (const w of [vo, hi]) vieleck([P(l, -2, w), P(r, -2, w), P(r, eY, w), P(m + kh, kY, w), P(m - kh, kY, w), P(l, eY, w)]);
    for (const u of [l, r]) vieleck([P(u, -2, vo), P(u, -2, hi), P(u, eY, hi), P(u, eY, vo)]);
    for (const [e, s] of [[l - U, -1], [r + U, 1]]) flaeche([P(e, eU, vo + .3), P(m + s * kh, kY, vo + .3), P(m, fY, vo - 1.2), P(m, fY, hi + 1.2), P(m + s * kh, kY, hi - .3), P(e, eU, hi - .3)], 'dach', ZI);
    for (const [w, s] of [[vo, 1], [hi, -1]]) { flaeche([P(m - kh - .1, kY - .1, w + s * .36), P(m + kh + .1, kY - .1, w + s * .36), P(m, fY, w - s * 1.2)], 'dach', ZI); stange(P(m - kh, kY - .12, w + s * .4), P(m + kh, kY - .12, w + s * .4), .06, 'blech', RINNE); kugel(P(m, fY + .22, w - s * 1.2), .17, 'putz', 0x7a3b28); stange(P(m, fY - .1, w - s * 1.2), P(m, fY + .2, w - s * 1.2), .06, 'putz', 0x7a3b28); for (const q of [-1, 1]) { stange(P(m + q * kh, kY + .02, w + s * .32), P(m, fY + .05, w - s * 1.2), .09, 'dach', ZI); stange(P(m + q * kh, kY + .02, w + s * .3), P(q < 0 ? l - U : r + U, eU + .05, w + s * .3), .08, 'dach', ZI); } }
    stange(P(m, fY + .03, vo - 1.2), P(m, fY + .03, hi + 1.2), .1, 'dach', ZI); for (const u of [l - U, r + U]) stange(P(u, eU - .04, vo + .2), P(u, eU - .04, hi - .2), .07, 'blech', RINNE);
    // Windfang und Treppenhaus links
    { const a = -8.52, v = -1.44, k = -4.4; for (const [u0, w0, u1, w1, h] of [[a, v, l, v, 2.85], [a, v, a, k, 2.85], [a, k, a, hi, 5.0], [a, k, l, k, 5.0], [a, hi, l, hi, 5.0]]) vieleck([P(u0, -2, w0), P(u1, -2, w1), P(u1, h, w1), P(u0, h, w0)]);
      flaeche([P(a - .3, 2.7, v + .3), P(l, 2.7, v + .3), P(l, 4.3, k), P(a + 1, 4.3, k)], 'dach', ZI); flaeche([P(a - .3, 2.7, v + .3), P(a - .3, 2.7, k), P(a + 1, 4.3, k)], 'dach', ZI);
      const c = (k + hi) / 2; flaeche([P(a - .3, 4.8, k + .3), P(l, 4.8, k + .3), P(m, 7.4, c), P(a + 1.4, 7.4, c)], 'dach', ZI); flaeche([P(a - .3, 4.8, hi - .3), P(l, 4.8, hi - .3), P(m, 7.4, c), P(a + 1.4, 7.4, c)], 'dach', ZI); flaeche([P(a - .3, 4.8, k + .3), P(a - .3, 4.8, hi - .3), P(a + 1.4, 7.4, c)], 'dach', ZI); kugel(P(a + 1.4, 7.6, c), .15, 'putz', 0x7a3b28);
      const f = F(a, v, l, v, a + 1, 5); f.box('bretter', 0x3a1f18, 1, 1.15, .03, 1.25, 2.3, .08); f.box('glas', 0x55626c, 1.15, 1.35, .08, .5, 1.3, .03); f.box('glatt', 0xe8e4d8, 1, 2.36, .05, 1.45, .1, .1); for (let i = 0; i < 3; i++) f.box('putz', 0xa9a398, 1, .02 - i * .16, .5 + i * .3, 1.9, .17, 1 + i * .1);
      const s = F(a, k, a, hi, a - 5, c); s.fenster(1.4, 3.9, .8, 1.15, 2, { bank: STEIN }); s.fenster(3.1, 3.9, .8, 1.15, 2, { bank: STEIN }); s.fenster(2.2, 1.5, .9, 1.2, 2, { bank: STEIN }); }
    // Fassaden des Hauptbaus
    const doppel = (f, u, v) => { for (const q of [-.42, .42]) f.fenster(u + q, v, .68, 1.2, 1, {}); f.box('putz', STEIN, u, v - .72, .12, 1.75, .15, .28); };
    const S = F(l, vo, r, vo, m, 9), G = F(l, hi, r, hi, m, -20);
    S.box('putz', 0xc3bca9, 3.26, -.55, .04, 6.56, 2.3, .1); doppel(S, 3.3, 5.2); doppel(S, 1.35, 3.15); S.fenster(4.1, 2.1, .95, 1.4, 2, { bank: STEIN, quer: .62 }); for (const u of [1.5, 4.1]) S.box('glatt', 0x34302b, u, .22, .1, .75, .32, .03);
    G.box('putz', 0xc3bca9, 3.26, -.75, .04, 6.56, 2.1, .1); doppel(G, 3.2, 5.0); doppel(G, 1.6, 2.0); G.fenster(4.7, 2.0, .7, 1.35, 1, { bank: STEIN }); G.schild(text('ALTINGEN', 1.7, .36, '#6f86a8'), 2.4, 3.55, .03);
    for (const f of [S, G]) stange(f.pos(6.4, 0, .1), f.pos(6.4, 5, .1), .05, 'blech', RINNE);
    // Seitenflügel mit der Bäckerei
    const R = 7.9, W0 = 0, W1 = -8.53, a = -1.95, b = -6.45, c = (a + b) / 2, h0 = 3.85, h1 = 4.95, hf = 6.55, uA = 5.6;
    // Öffnungen, durch die man in die Bäckerei sieht (js/baecker.js)
    const torbogen = (S, x, y, w, h) => { S.moveTo(x - w / 2, y); S.lineTo(x + w / 2, y); S.lineTo(x + w / 2, y + h - w / 2); S.absarc(x, y + h - w / 2, w / 2, 0, Math.PI, false); S.lineTo(x - w / 2, y); return S; }, recht = (x0, y0, x1, y1) => { const q = new THREE.Path(); q.moveTo(x0, y0); q.lineTo(x1, y0); q.lineTo(x1, y1); q.lineTo(x0, y1); q.closePath(); return q; };
    const rahmen = (f, mat, c, form, loch, o, d) => { form.holes.push(loch); f.geo(new THREE.ExtrudeGeometry(form, { depth: d, bevelEnabled: false, curveSegments: 14 }), mat, c, 0, 0, o); };
    vieleck([P(0, -2, W0), P(R, -2, W0), P(R, h0, W0), P(0, h0, W0)], PUTZ, [recht(4.65, 1.9, 5.75, 4.5), recht(.55, 3.15, 1.45, 4.85), recht(1.9, 3.15, 2.8, 4.85)]); vieleck([P(0, -2, W1), P(R, -2, W1), P(R, h0, W1), P(0, h0, W1)]); vieleck([P(R, -2, W0), P(R, -2, W1), P(R, h0, W1), P(R, h0, b), P(R, h1, b), P(R, h1, a), P(R, h0, a), P(R, h0, W0)], PUTZ, [torbogen(new THREE.Path(), 3.0, 3, 1.16, 2.14), torbogen(new THREE.Path(), 4.65, 3, 1.16, 2.14)]); for (const w of [a, b]) vieleck([P(R, h0 - .3, w), P(4.5, h0 - .3, w), P(4.5, h1, w), P(R, h1, w)]);
    for (const [w, i, s] of [[W0, a, 1], [W1, b, -1]]) { flaeche([P(0, h0 - .1, w + s * .35), P(R + .35, h0 - .1, w + s * .35), P(6.3, 5.02, i), P(uA, hf, c), P(0, hf, c)], 'dach', ZIW); flaeche([P(R + .35, h0 - .1, w + s * .35), P(R + .35, h0 - .1, i), P(6.3, 5.02, i)], 'dach', ZIW); stange(P(R + .35, h0 - .02, w + s * .35), P(6.3, 5.08, i), .09, 'dach', ZI); stange(P(0, h0 - .16, w + s * .4), P(R + .4, h0 - .16, w + s * .4), .07, 'blech', RINNE); stange(P(R + .4, h0 - .16, w + s * .4), P(R + .4, h0 - .16, i), .07, 'blech', RINNE); flaeche([P(R + .35, h1 - .05, i + s * .35), P(uA, hf + .03, c), P(5.2, h1 - .05, i + s * .35)], 'dach', ZIW); stange(P(R + .35, h1 + .02, i + s * .35), P(uA, hf + .08, c), .09, 'dach', ZI); stange(P(R + .4, h1 - .1, i + s * .38), P(5, h1 - .1, i + s * .38), .06, 'blech', RINNE); }
    flaeche([P(R + .35, h1 - .05, a + .35), P(R + .35, h1 - .05, b - .35), P(uA, hf + .03, c)], 'dach', ZIW); stange(P(R + .4, h1 - .1, a + .38), P(R + .4, h1 - .1, b - .38), .07, 'blech', RINNE); stange(P(0, hf + .05, c), P(uA, hf + .05, c), .09, 'dach', ZI); kugel(P(uA, hf + .3, c), .17, 'putz', 0x7a3b28);
    // Gesimse
    const E = F(R, W0, R, W1, 20, c), Z = F(0, W0, R, W0, 4, 9), H = F(0, W1, R, W1, 4, -20);
    for (const f of [Z, H]) for (const [y, o] of [[h0 - .35, .12], [h0 - .5, .07]]) f.box('putz', SIMS, 3.95, y, o / 2, 7.9, .16, o); E.box('putz', SIMS, 4.2, h1 - .3, .07, 4.7, .18, .14); E.box('putz', SIMS, 4.2, h1 - .46, .04, 4.7, .14, .08); E.box('putz', SIMS, .98, h0 - .35, .06, 1.95, .16, .12); E.box('putz', SIMS, 7.5, h0 - .35, .06, 2.0, .16, .12);
    // Giebelseite: zwei rote Rundbogenfenster, Quadratfenster, Schriftzug
    const rotBogen = (f, u) => { rahmen(f, 'glatt', 0xf6f3ec, torbogen(new THREE.Shape(), u, .92, 1.42, 2.36), torbogen(new THREE.Path(), u, 1.0, 1.16, 2.14), .0, .05); for (const q of [-.54, 0, .54]) f.box('glatt', ROT, u + q, 1.72, .09, q ? .1 : .12, 1.5, .08); for (const v of [1.02, 2.12, 2.5]) f.box('glatt', ROT, u, v, .09, v > 2.4 ? .95 : 1.12, .1, .08); const g = new THREE.TorusGeometry(.53, .055, 6, 18, Math.PI); f.geo(g, 'glatt', ROT, u, 2.53, .09); for (const q of [-.27, .27]) f.box('glatt', ROT, u + q, 2.1, .08, .04, 1.4, .05); f.box('putz', STEIN, u, .86, .1, 1.5, .13, .26); };
    rotBogen(E, 3.0); rotBogen(E, 4.65); for (const u of [2.45, 5.75]) { E.fenster(u, 4.15, .42, .42, 1, { st: .13 }); E.box('putz', STEIN, u, 3.8, .08, .62, .2, .16); } E.box('putz', 0xf0e4be, 4.0, 3.55, .01, 2.6, .55, .02); E.schild(text('ALTINGEN', 2, .4, '#7f93b4'), 3.85, 3.56, .04);
    E.bogen(7.25, 0, 1.75, 2.85, 'glatt', 0x5a4c3c, .0, .03); E.bogen(7.25, 0, 1.6, 2.75, 'bretter', 0xa08260, .03, .05); E.box('glatt', ROT, 7.25, 1.75, .11, .78, 1.08, .03); E.schild(text('Dinkel Baguette', .7, 1, '#f5e9c8', { bg: '#2f5b3a', font: 'bold 60px Georgia', px: 256 }), 7.25, 1.75, .14);
    E.geo(new THREE.CylinderGeometry(.28, .62, 3.4, 4).rotateY(Math.PI / 4), 'putz', PUTZ, 8.45, 1.4, .05); for (const u of [.15, 6.35]) stange(E.pos(u, 0, .12), E.pos(u, 3.6, .12), .05, 'blech', RINNE);
    // Gleisseite: zwei weite Bögen
    H.bogen(1.75, 0, 2.3, 2.95, 'glatt', 0x5a4c3c, .0, .03); H.bogen(1.75, .25, 2.15, 2.6, 'bretter', 0xa08260, .03, .05); H.box('glatt', 0xf3ead2, 1.7, 1.7, .11, .7, 1.1, .03); H.bogen(5.1, 0, 2.5, 3.0, 'glatt', 0xd8c897, .0, .03); H.bogen(4.85, 0, 1.05, 2.4, 'glatt', 0xa9bcc8, .04, .06); H.bogen(4.85, .95, .7, 1.3, 'glas', 0x55626c, .1, .02); H.fenster(5.85, 1.75, .6, 1.3, 1, { c: ROT, quer: .6 }); H.fenster(3.98, 1.75, .42, 1.3, 1, { c: ROT, quer: .6 }); kugel(H.pos(6.7, 2.85, .3), .13, 'glatt', 0xf4f0e2);
    // Straßenseite: rote Fenster, Steinbogen, Stufen, Terrasse mit Gehr-Banner
    for (const u of [1.0, 2.35]) { for (const q of [-.51, .51]) Z.box('glatt', 0xf6f3ec, u + q, 2.0, .01, .12, 1.95, .04); for (const q of [-.91, .91]) Z.box('glatt', 0xf6f3ec, u, 2.0 + q, .01, 1.15, .12, .04); Z.fenster(u, 2.0, .9, 1.7, 2, { c: ROT, quer: .66, tief: .04, st: .1, glas: null }); Z.box('putz', STEIN, u, .98, .12, 1.25, .13, .28); }
    rahmen(Z, 'putz', 0xc2ae84, torbogen(new THREE.Shape(), 5.2, 0, 2.15, 3.15), torbogen(new THREE.Path(), 5.2, .001, 1.6, 2.849), .0, .08); rahmen(Z, 'putz', 0x9b8a62, torbogen(new THREE.Shape(), 5.2, 0, 1.6, 2.85), recht(4.66, .001, 5.74, 2.49), .01, .04); for (const q of [4.62, 5.78]) Z.box('glatt', 0x5a2a20, q, 1.25, .06, .08, 2.5, .08); Z.box('glatt', 0x5a2a20, 5.2, 2.53, .06, 1.24, .08, .08); Z.box('putz', 0xc2ae84, 5.2, 3.14, .1, .34, .42, .16); kugel(Z.pos(6.9, 2.75, .22), .11, 'glatt', 0xf4e2b0);
    Z.fenster(2.6, 5.05, .01, .01); for (let i = 0; i < 3; i++) Z.box('putz', 0xa9a398, 5.9, .12 - i * .13, .7 + i * .33, 3.6, .15, 1.3);
    const banner = canvasTex(512, (g, s) => { g.fillStyle = '#a9c27a'; g.fillRect(0, 0, s, s); for (const y of [0, s * .8]) for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f0d9a0' : '#c23a3e'; g.fillRect(i * 32, y, 32, s * .2); } g.fillStyle = '#e7a0a0'; g.beginPath(); g.moveTo(s / 2, s * .74); g.lineTo(s * .36, s * .42); g.arc(s / 2, s * .42, s * .14, Math.PI, 0); g.closePath(); g.fill(); g.fillStyle = '#c23a3e'; g.font = 'bold 62px Georgia'; g.textAlign = 'center'; g.fillText('Gehr', s / 2, s * .44); });
    const bn = (f, u, v, o, w, dreh = 0) => { const g = new THREE.PlaneGeometry(w, .85), q = g.attributes.uv; for (let i = 0; i < 4; i++) q.setX(i, q.getX(i) * Math.max(1, Math.round(w / 1.1))); const x = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: banner, side: 2, roughness: .8 })); f.schild(x, u, v, o); x.rotation.y += dreh; x.castShadow = true; };
    // Blumenkästen unter den roten Fenstern, die Theke steht drinnen (js/baecker.js)
    for (const u of [1.0, 2.35]) { Z.box('bretter', 0x8a6a48, u, .82, .27, 1.1, .2, .22); for (let i = 0; i < 9; i++) Z.geo(new THREE.IcosahedronGeometry(.075, 1), 'putz', [0xc4303a, 0x4a7a35, 0xe88aa8][i % 3], u - .46 + i * .115, .95 + (i % 2) * .05, .27); }
    const schirm = p => { stange(p, p.clone().add(V(0, 2.75, 0)), .035, 'blech', 0xdddddd); const g = new THREE.ConeGeometry(1.75, .62, 8, 1, true).toNonIndexed(); g.computeVertexNormals(); gib(g, new THREE.Matrix4().makeTranslation(p.x, p.y + 2.6, p.z), 'glatt', 0xf0e2c0); }; schirm(Z.pos(3.5, 0, 1.5)); Z.schild(text('Bäckerei Gehr', 2.7, .4, '#a81d26', { font: 'bold 60px Georgia' }), 1.7, 3.17, .16);
    { const T0 = 1.2, T1 = 5.9, o = 3.1; E.box('bretter', 0x8b7f70, (T0 + T1) / 2, .02, o / 2, T1 - T0, .42, o); bn(E, (T0 + T1) / 2, .75, o + .02, T1 - T0); bn(E, T0, .75, o / 2, o, -Math.PI / 2); schirm(E.pos(2.6, .2, 1.8)); schirm(E.pos(5.0, .2, 2.0)); for (const u of [2.6, 5]) { E.box('bretter', 0xa57d52, u, .92, 1.6, 1.0, .06, .8); E.box('blech', 0x55585a, u, .55, 1.6, .08, .7, .08); for (const q of [-.8, .8]) E.box('bretter', 0x8a6340, u + q, .65, 1.6, .38, .06, .42); } const q = [[T0, 0], [T0, o], [T1, o], [T1, 0]].map(([u, w]) => { const v = E.pos(u, 0, w); return [v.x, v.z]; }); for (let i = 0; i < 3; i++) addSeg(q[i], q[i + 1]); }
    // Schornsteine, Dachfenster
    const kam = (u, w, h, rund) => { const p = P(u, h - 1.6, w), q = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(n[0], n[1])), V(1, 1, 1)); gib(kiste(.54, 3.2, .54), q, 'putz', 0xcfcabc); const t = q.clone(); t.setPosition(P(u, h, w)); if (rund) gib(new THREE.CylinderGeometry(.27, .27, .54, 14).rotateX(Math.PI / 2), t, 'putz', 0xcfcabc); else { gib(kiste(.5, .7, .5), t, 'putz', 0x9a7a68); t.setPosition(P(u, h + .4, w)); gib(kiste(.66, .1, .66), t, 'putz', 0x8c8478); } }; kam(5.6, -6.7, 6.9, true); kam(.75, -4.3, 7.7, false);
    const luke = (u, y, w, eu, ey, ew) => { const p = P(u, y, w), nrm = P(eu, ey, ew).sub(P(0, 0, 0)).normalize(), h = V().crossVectors(UP, nrm).normalize(), B = new THREE.Matrix4().makeBasis(h, V().crossVectors(nrm, h), nrm); B.setPosition(p); gib(kiste(.95, 1.25, .12), B, 'glatt', 0x3b3f42); B.setPosition(p.clone().addScaledVector(nrm, .07)); gib(kiste(.78, 1.05, .02), B, 'glas', 0x8fa6b8); }; luke(-1.35, fY - (1.91) * st + .08, -4.6, st, 1, 0); luke(3.1, h0 + 1.45, -1.95, 0, 1, .6);
  }

  // ---------- Grundschule Altingen (dasch zürn + partner, 2022; nach Architekturfotos) ----------
  {
    const b = haus('Schulstraße 14'), K = 0xe9e6e0, D = 0xc9ccce, [g0, g1, g2, g3, g4, g5, g6] = b.g, HW = 14.97, HO = 13.6, o = { kante: D };
    for (const g of [g0, g1, g2, g6]) block(g, 3, HW, 'klinker', K, o); for (const g of [g3, g4, g5]) block(g, 9.35, HO, 'klinker', K, o);
    block(g4, 4, 9.4, 'klinker', K, { kante: null }); block([[-49.9, 346.8], [-24.6, 345.4], [-23.4, 370.1], [-49.1, 366]], 4, 9.4, 'putz', 0xe8dcc6, { kante: null }); block([[-31.6, 342.4], [-25.3, 342.0], [-24.6, 354], [-31, 354]], 4, 9.4, 'klinker', K, { kante: null });
    const band = (f, y, L, opt) => L.forEach(([u, w, n]) => f.fenster(u, y, w, 1.65, n, { c: 0xe6e8ea, tief: .02, ...opt }));
    // Straßenseite Nord, hoher Westteil: oben Bänder, unten einzelne Fenster
    const N = wand(g6[1], g6[2], 5.75); band(N, 7.0, [[4.6, 6.2, 6], [13, 2.1, 2], [20, 5.4, 4]]); band(N, 2.75, [[2.4, 2, 2], [6.8, 1.8, 2], [11, 1.8, 2], [14.4, 1.6, 2], [17.6, 1.6, 2], [22, 1.5, 1]]);
    // Eingang: zurückgesetzt unter dem Obergeschoss
    const O = wand(g3[1], g3[2], 5.5), uL = O.L; band(O, 5.9, [[4.2, 6.6, 5], [12.4, 3, 3], [18.6, 5, 5]]);
    const X = wand([-49.9, 346.8], [-24.6, 345.4], 5.5, [-37, 330]); X.fenster(15.6, 1.85, 17, 3.3, 11, { c: 0xe4dccb, glas: 0xa08a64, quer: .72 }); X.box('glatt', 0x39332c, 13.6, 1.3, .1, 2.2, 2.5, .05); X.fenster(13.6, 1.3, 2.0, 2.4, 2, { c: 0xd9dcde, tief: .12, glas: 0x9b8354 });
    const Q = wand([-31.6, 342.4], [-25.3, 342.0], 5.5, [-28, 330]); Q.schild(text('GRUNDSCHULE', 3.1, .38, '#4b4740'), 2.6, 2.75, .06); Q.schild(text('ALTINGEN', 2.2, .38, '#4b4740'), 3.7, 2.35, .06);
    for (let i = 0; i < 3; i++) O.box('putz', 0xc7c3ba, uL / 2 + 1.5, .1 - i * .15, -1.2 + i * .42, uL - 3, .16, 5.4);
    // Pausenhofseite Süd
    const S = wand(g2[1], g2[2], 6.35); band(S, 6.6, [[5.2, 7.4, 6], [12.2, 2.6, 2], [18.4, 7.4, 6], [25.8, 2.8, 2]]); S.fenster(15.5, 1.55, 28.5, 2.7, 16, { c: 0xe6e8ea }); for (const u of [6.3, 14.2, 22.4]) S.box('blech', 0xf2f2f0, u, 1.55, .1, 1.4, 2.7, .08);
    const A = wand([-49.74, 364.6], [-48.45, 386.92], 7.0); A.fenster(A.L - 7.6, 1.5, 12, 2.7, 7, { c: 0xe6e8ea }); A.box('blech', 0xf4f4f2, 5.6, 1.45, .06, 3.3, 2.9, .08); A.box('glatt', 0xbfc2c4, 5.6, 1.45, .11, .04, 2.8, .02); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; A.geo(new THREE.CylinderGeometry(.045, .045, .03, 8).rotateX(Math.PI / 2), 'glatt', 0x33302c, 8.6 + Math.sin(a) * .62, 4.9 + Math.cos(a) * .62, .05); } A.box('glatt', 0x33302c, 8.72, 5.06, .06, .07, .5, .03, [0, 0, -.65]); A.box('glatt', 0x33302c, 8.72, 4.82, .06, .06, .42, .03, [0, 0, .95]);
    const We = wand(g0[5], g0[6], 6.3); band(We, 6.6, [[5, 5, 4], [13, 5, 4], [20.5, 4, 3]]); band(We, 2.2, [[5, 5, 4], [13, 5, 4]]);
    const Os = wand([-25.04, 370.23], [-24.16, 385.51], 7.0); band(Os, 4.9, [[4, 5, 4], [11, 4, 3]]);
  }

  // ---------- Kreissparkasse (nach dem Filialfoto) ----------
  {
    const b = haus('Schwedenstraße 52'), [gH, gM, , gO] = b.g, gV = [[116.7, 130.04], [112.21, 137.9], [111.53, 139.09], [99.6, 132.31], [104.67, 123.24]], BL = 0xc3ccd6, KN = 0x6d7780, RT = '#d3141c', W = 0xaab4c0;
    block(gV, 5.55, 7.15, 'rippen', BL, { kante: KN, vor: .5 }); block(gM, 2.5, 7.15, 'rippen', BL, { kante: KN }); block(gH, 5.95, 9.25, 'rippen', BL, { kante: KN, vor: .2 }); block(gH.map(p => [p[0] + (123 - p[0]) * .08, p[1] + (136 - p[1]) * .08]), 2.5, 6, 'putz', W, { kante: null }); block(gO, 2.5, 6.49, 'putz', W, { kante: KN });
    const mi = [108.4, 131.3], ein = gV.map(p => [p[0] + (mi[0] - p[0]) * .1, p[1] + (mi[1] - p[1]) * .1]); block(ein, 2.5, 5.6, 'putz', W, { kante: null });
    const F = wand(gV[3], gV[4], 3.62, [92, 120]), I = wand(ein[3], ein[4], 3.62, [92, 120]);
    F.schild(text('Kreissparkasse', 4.4, .74, RT), 3.6, 2.72, .32);
    I.fenster(2.2, 1.05, 4.0, 2.05, 4, { c: 0xb9bec2, tief: .06 }); I.box('glatt', 0xc4161c, .5, 1.05, .16, .75, 1.95, .04); I.schild(text('S', .4, .5, '#ffffff', { px: 128 }), .5, 1.6, .2); I.box('putz', 0x9ba6b6, 5.6, 1, .25, 2.5, 2.15, .5); I.box('blech', 0xe9ecee, 5.7, 1.15, .53, 1.3, .8, .06); I.box('glas', 0x39444a, 5.55, 1.2, .57, .6, .45, .03); I.box('glatt', 0x1f2428, 6.05, 1.05, .57, .28, .3, .04); I.fenster(7.7, 1.15, 1.5, 1.5, 2, { c: 0xe8e8e4, tief: .06 });
    for (let i = 0; i < 3; i++) I.box('stein', 0xb0aba2, 4.6, -.04 - i * .16, 1.1 + i * .34, 7.4, .17, 1.6);
    // Bruchraue Betonmauer mit rotem Schriftzug davor
    F.box('putz', 0x77736a, 1.2, .25, 5.2, 8.4, 1.5, .35); F.schild(text('Kreissparkasse', 7.2, 1.05, '#a5222a'), 1.2, .32, 5.4); const p = F.pos(-3, 0, 5.2), q = F.pos(5.4, 0, 5.2); addSeg([p.x, p.z], [q.x, q.z]);
    const r = rng(3); for (let i = 0; i < 16; i++) F.geo(new THREE.IcosahedronGeometry(.25 + r() * .25, 1), 'putz', [0x7a8f3a, 0x9a5a3a, 0x5e7f3c][i % 3], -2.6 + i * .5, -.3, 6 + r() * .9);
    // Schmale Fenster an der Seitengasse, Kunst- und Lüftungsaufbau
    const L = wand([104.94, 123.39], [116.7, 130.04], 3.5); L.fenster(L.L - 2.4, 1.1, 3.4, 1.9, 4, { c: 0xb9bec2 }); L.fenster(L.L - 8, 1.3, 3.2, 1.3, 4, { c: 0xb9bec2 }); const Hh = wand([121.58, 127.27], [130.94, 132.58], 3.4); Hh.fenster(2.6, 4.0, 2.6, 1.3, 3, {}); Hh.fenster(7, 4.0, 2.2, 1.3, 2, {}); Hh.box('bretter', 0x8a8f94, 4.4, 1.15, -.5, 3, 2.3, .1); const Sd = wand([114.77, 139.36], [124.15, 144.68], 3.4); for (const u of [2, 5.4, 8.6]) Sd.fenster(u, 4.1, 1.7, 1.35, 2, {});
    gib(kiste(1.6, 1, 1.6), new THREE.Matrix4().makeTranslation(118.5, 9.6, 133.5), 'rippen', BL);
  }

  // ---------- Volksbank (nach freien Straßenfotos: Mapillary, CC BY-SA 4.0) ----------
  {
    const b = haus('Schwedenstraße 59'), Y = 3.8, GR = 0x50565c;
    for (const [p, q] of aussen(b)) { const f = wand(p, q, Y); f.box('blech', GR, f.L / 2, 4.42, .22, f.L + .46, .92, .5); f.box('blech', 0x8d949a, f.L / 2, 4.9, .24, f.L + .5, .07, .56); f.box('putz', 0x8f8b84, f.L / 2, -.3, .03, f.L, 1.1, .06); }
    // Eckbau an der Straße mit blau-orangem Band
    const E = wand([123.33, 9.26], [119.33, 16.64], Y), N2 = wand([121.14, 8.07], [123.33, 9.26], Y), M1 = wand([122.32, 5.9], [121.14, 8.07], Y);
    for (const [f, u, w] of [[E, E.L - 1.8, 4.1], [N2, N2.L / 2, N2.L + .9]]) { f.box('glatt', 0x1c4f9e, u, 4.58, .3, w, .62, .52); f.box('glatt', 0xe8762b, u, 4.13, .3, w, .3, .52); }
    E.box('lamellen', 0xd6d8da, E.L / 2 - .3, 1.95, .05, E.L - 1.1, 3.2, .08); E.schild(text('Volksbank', 2.5, .6, '#1c4f9e', { font: 'bold italic 100px Arial' }), 1.7, 3.55, .14);
    M1.fenster(M1.L / 2, 1.5, M1.L - .3, 2.8, 2, { c: 0x3a4046 }); for (let i = 0; i < 4; i++) E.box('stein', 0xb9b5ad, E.L - 1.3, .32 - i * .16, .8 + i * .34, 2.6, .17, 1.5); stange(E.pos(E.L - 2.6, .3, 1.3), E.pos(E.L - 2.6, 1.3, 1.3), .025, 'blech', 0xd0d4d6); stange(E.pos(E.L - 2.6, -.2, 2.5), E.pos(E.L - 2.6, .8, 2.5), .025, 'blech', 0xd0d4d6); stange(E.pos(E.L - 2.6, 1.3, 1.3), E.pos(E.L - 2.6, .8, 2.5), .03, 'blech', 0xd0d4d6);
    // Weißer Bau nach Norden: Schriftzug und große Sprossenfenster
    const O = wand([127.65, -1.26], [124.73, 4.1], Y), N = wand([122.01, -4.35], [127.65, -1.26], Y); O.schild(text('Volksbank', 3.4, .78, '#1c4f9e', { font: 'bold italic 100px Arial' }), 2.6, 3.0, .08); O.fenster(4.9, 1.6, 1.3, 1.5, 1, {}); O.box('blech', 0x9aa0a5, 3, .4, .1, 5.8, .12, .08);
    N.fenster(N.L / 2, 1.95, 4.8, 2.3, 3, { st: .15, quer: .5 });
    for (const [p, q, k] of [[[110.16, -8.89], [118.98, -4.06], 3], [[101.33, 6.17], [105.71, -1.81], 3], [[105.77, 8.56], [101.33, 6.17], 1], [[118.12, 18.86], [110.57, 14.73], 3], [[119.33, 16.64], [118.12, 18.86], 1]]) { const f = wand(p, q, Y); for (let i = 0; i < k; i++) f.fenster(f.L * (i + .5) / k, 1.95, Math.min(2, f.L / k - .8), 1.7, 2, { st: .12 }); }
    const S = wand([118.12, 18.86], [110.57, 14.73], Y); S.schild(text('Volksbank', 2.4, .5, '#1c4f9e', { font: 'bold italic 100px Arial' }), S.L - 1.6, 3.35, .08);
    // Stele an der Straße
    const p = E.pos(E.L - 5.4, 0, 3.6), g = groundH(p.x, p.z), s = new THREE.Matrix4().compose(V(p.x, g + 1.25, p.z), new THREE.Quaternion().setFromAxisAngle(UP, E.ry + Math.PI / 2), V(1, 1, 1)); gib(kiste(.95, 2.5, .28), s, 'blech', 0x8b9197);
    for (const q of [0, Math.PI]) { const c = new THREE.Group(); c.position.set(p.x, g, p.z); c.rotation.y = E.ry + Math.PI / 2 + q; const bl = new THREE.Mesh(new THREE.PlaneGeometry(.95, .7), new THREE.MeshStandardMaterial({ color: 0x1c4f9e, roughness: .5 })); bl.position.set(0, 2.15, .15); const t = text('Volksbank', .85, .2, '#ffffff', { px: 512 }); t.position.set(0, 2.2, .16); const o = text('Geldautomat', .8, .15, '#22303a', { px: 512, bg: '#e9ecee' }); o.position.set(0, 1.55, .15); c.add(bl, t, o); scene.add(c); } addSeg([p.x - .4, p.z], [p.x + .4, p.z]);
    const r = rng(8); for (let i = 0; i < 12; i++) { const v = E.pos(-.2 + i * .48, 0, 1.4 + r() * 1.2); gib(new THREE.IcosahedronGeometry(.3 + r() * .4, 1), new THREE.Matrix4().makeTranslation(v.x, groundH(v.x, v.z) + .25, v.z), 'putz', [0x3f5a2e, 0x5a7436, 0x8b3f63][i % 3]); }
  }

  orte({ als, scene, rng, groundH, buildingAt, addSeg, world, gib, text, kiste, wand, block, stange, kugel, haus, aussen, flaeche });
  vorlagen({ als, scene, rng, groundH, addSeg, platte, world, gib, text, kiste, wand, block, stange, kugel, haus, flaeche });

  for (const k in sack) { const m = new THREE.Mesh(mergeGeometries(sack[k]), MAT[k].m); m.castShadow = m.receiveShadow = true; scene.add(m); let ab = 0; for (const g of sack[k]) { const n = g.attributes.position.count; g.stueck?.netz.push([m, ab, n]); ab += n; } }
}
export const EIGENBAU = new Set(['Schulstraße 14', 'Schwedenstraße 52', 'Römerstraße 1', 'Römerstraße 21', 'Talstraße 19', 'Hartstraße 41']);
