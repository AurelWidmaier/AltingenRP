// Figuren mit Outfits und fahrbare Fahrzeuge
import * as THREE from 'three';
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .8, ...o });
const mk = (g, m, x = 0, y = 0, z = 0, p) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; q.receiveShadow = true; p?.add(q); return q; };
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), S = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b), C = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);

export function person({ skin = '#e2b08d', top = '#2f5d8a', legs = '#2b3240', hair = '#3a2618', apron, hut, krawatte, zopf, helm = '#e6efb0' } = {}) {
  const G = new THREE.Group(), cap = (r, l, c, x, y, z, p = G) => mk(new THREE.CapsuleGeometry(r, l, 4, 12), mat(c), x, y, z, p);
  cap(.19, .34, top, 0, 1.2, 0).scale.set(1.08, 1, .72); cap(.16, .08, legs, 0, .92, 0).scale.set(1.1, 1, .8); cap(.055, .06, skin, 0, 1.5, 0);
  mk(S(.125, 20, 16), mat(skin, { roughness: .65 }), 0, 1.67, .01, G).scale.set(.92, 1.15, 1);
  if (hut !== 'maske') { const h = mk(new THREE.SphereGeometry(.136, 20, 12, 0, 6.3, 0, 1.75), mat(hair), 0, 1.695, -.015, G); h.scale.set(.96, 1.1, 1.03); h.rotation.x = -.35; }
  for (const s of [-1, 1]) { mk(S(.016, 8, 6), mat('#1a1a1a', { roughness: .3 }), s * .045, 1.69, .127, G); mk(S(.026, 8, 6), mat(skin), s * .118, 1.67, 0, G); }
  mk(S(.02, 8, 6), mat(skin), 0, 1.655, .138, G);
  if (apron) mk(B(.34, .7, .03), mat('#f6f3ec'), 0, 1.04, .155, G);
  if (zopf) { mk(S(.07), mat(hair), 0, 1.8, -.1, G); }
  if (krawatte) { mk(B(.1, .2, .02), mat('#ffffff'), 0, 1.36, .13, G); mk(B(.045, .3, .02), mat(krawatte), 0, 1.3, .145, G); }
  if (hut === 'schieber') { const h = mk(S(.15), mat('#5b5346'), 0, 1.79, .01, G); h.scale.set(1, .42, 1.1); mk(B(.18, .02, .1), mat('#5b5346'), 0, 1.77, .16, G); for (const s of [-1, 1]) mk(new THREE.TorusGeometry(.032, .005, 6, 14), mat('#222222'), s * .045, 1.69, .137, G); const b = mk(S(.05), mat(hair), 0, 1.622, .128, G); b.scale.set(1.3, .35, .5); }
  if (hut === 'polizei') { mk(C(.17, .135, .08), mat('#162642'), 0, 1.84, 0, G); mk(C(.135, .135, .05), mat('#e8e8e8'), 0, 1.79, 0, G); mk(B(.2, .015, .1), mat('#111111'), 0, 1.77, .15, G); mk(S(.025), mat('#d9b43a', { metalness: .8 }), 0, 1.84, .155, G); mk(B(.42, .06, .3), mat('#e9f03a'), 0, 1.12, 0, G); }
  if (hut === 'helm') { mk(new THREE.SphereGeometry(.165, 20, 12, 0, 6.3, 0, 1.6), mat(helm, { roughness: .3, emissive: helm, emissiveIntensity: .08 }), 0, 1.72, 0, G); mk(C(.19, .19, .015), mat(helm), 0, 1.725, 0, G); for (const y of [1.05, 1.28]) mk(B(.43, .045, .3), mat('#e9f03a', { emissive: '#3a3c0a' }), 0, y, 0, G); }
  if (hut === 'maske') { mk(new THREE.SphereGeometry(.14, 20, 12, 0, 6.3, 0, 1.45), mat('#1b1b1d'), 0, 1.7, -.005, G).scale.set(.96, 1.12, 1.02); const m = mk(B(.2, .05, .06), mat('#111111'), 0, 1.69, .095, G); m.scale.z = .8; for (const y of [1.08, 1.2, 1.32]) mk(C(.212, .212, .045), mat('#e9e6df'), 0, y, 0, G).scale.set(1.02, 1, .74); }
  const limb = (x, y, r, a, b, c1, c2, foot) => { const j = new THREE.Group(); j.position.set(x, y, 0); G.add(j); cap(r, a - r, c1, 0, -a / 2, 0, j); const k = new THREE.Group(); k.position.y = -a; j.add(k); cap(r * .88, b - r, c2, 0, -b / 2, 0, k); foot ? mk(B(.1, .08, .26), mat(foot), 0, -b - .02, .05, k) : mk(S(.05, 10, 8), mat(skin), 0, -b - .02, 0, k); return [j, k]; };
  const L = [-1, 1].map(s => limb(s * .1, .88, .078, .42, .4, legs, legs, '#2a2522')), A = [-1, 1].map(s => limb(s * .25, 1.4, .053, .29, .25, top, hut ? top : skin));
  // Nase, Mund und Schuhe geben den Figuren mehr Gesicht
  mk(B(.05, .008, .01), mat('#8a4a3c'), 0, 1.612, .118, G); for (const s of [-1, 1]) mk(B(.034, .008, .01), mat(hair), s * .045, 1.722, .122, G);
  let ph = 0, amp = 0; G.throwT = 0; G.sit = false; G.halten = false;
  G.animate = (dt, v) => {
    ph += dt * (v > 3.4 ? 2.1 + v * 1.35 : v * 4.1); amp += ((v > .1 ? Math.min(1, .38 + v * .1) : 0) - amp) * Math.min(1, dt * 9); G.throwT = Math.max(0, G.throwT - dt * 3);
    G.children[0].rotation.x = G.sit ? 0 : amp * .12;
    [0, 1].forEach(i => { const s = Math.sin(ph + i * Math.PI); L[i][0].rotation.x = G.sit ? -1.45 : -s * amp; L[i][1].rotation.x = G.sit ? 1.35 : Math.max(0, Math.cos(ph + i * Math.PI)) * amp * 1.5; A[i][0].rotation.x = G.sit ? -1.0 : s * amp * .85 - (i ? Math.sin(G.throwT * Math.PI) * 2.6 : 0); A[i][1].rotation.x = G.sit ? -.5 : -.15 - amp * (v > 3.4 ? 1.3 : .35); A[i][0].rotation.z = 0; if (G.halten) { A[i][0].rotation.x = i ? -.75 : -.95; A[i][1].rotation.x = i ? -.75 : -.5; A[i][0].rotation.z = i ? -.25 : .45; } });
  };
  return G;
}

// Fahrzeuge: Front zeigt nach +z. vmax in m/s
export const AUTOS = {
  '45er': { name: '45er', vmax: 12.5, acc: 3.2, L: 1.15, R: .72, sitz: [.0, .02, -.1], sicht: 5.2 },
  pkw: { name: 'Auto', vmax: 22, acc: 6, L: 1.8, R: .88, sicht: 6.6 },
  polizei: { name: 'Streifenwagen', vmax: 24, acc: 7, L: 1.9, R: .9, sicht: 6.8 },
  feuerwehr: { name: 'Löschfahrzeug', vmax: 19, acc: 4.2, L: 2.7, R: 1.15, sicht: 10 },
};
function text(t, w, h, bg, fg) { const c = document.createElement('canvas'); c.width = 512; c.height = 512 * h / w | 0; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `bold ${c.height * .74 | 0}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, c.height / 2, 490); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: x, roughness: .5 })); }
export function auto(typ, farbe = '#33373b') {
  const G = new THREE.Group(), A = AUTOS[typ], lack = c => mat(c, { roughness: .22, metalness: .35 }), glas = mat('#141b20', { roughness: .05, metalness: .6 }), wheels = [];
  // Seitenprofil (z, y) quer extrudiert
  const prof = (P, w, m) => { const s = new THREE.Shape(P.map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: w - .12, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 3 }); g.translate(0, 0, -(w - .12) / 2); g.rotateY(-Math.PI / 2); return mk(g, m, 0, 0, 0, G); };
  const rad = (x, z, r) => { const p = new THREE.Group(); p.position.set(x, r, z); G.add(p); mk(C(r, r, .2).rotateZ(Math.PI / 2), mat('#17181a'), 0, 0, 0, p); mk(C(r * .6, r * .6, .215, 8).rotateZ(Math.PI / 2), mat('#b9bdc0', { metalness: .8, roughness: .3 }), 0, 0, 0, p); wheels.push([p, r, z > 0]); };
  const licht = (x, y, z, c, w = .24, h = .14) => mk(B(w, h, .06), mat(c, { emissive: c, emissiveIntensity: .35 }), x, y, z, G);
  G.blau = [];
  const blau = (x, y, z, w = .3) => { const m = mk(B(w, .13, .2), mat('#1c58ff', { emissive: '#1c58ff', emissiveIntensity: .2 }), x, y, z, G); G.blau.push(m); };
  if (typ === '45er') {
    prof([[-1.15, .3], [1.15, .3], [1.24, .55], [1.12, .82], [.72, .95], [-1.2, .95], [-1.24, .5]], 1.36, lack('#b8d8d2'));
    prof([[-1.12, .96], [.7, .95], [.22, 1.5], [-1.0, 1.52]], 1.24, glas); mk(B(1.2, .07, 1.3), lack('#f3f1ea'), 0, 1.6, -.4, G);
    for (const s of [-1, 1]) { for (const z of [-.78, .78]) rad(s * .62, z, .26); licht(s * .44, .7, 1.27, '#fff6d8', .22, .2); licht(s * .5, .72, -1.29, '#c01818', .14, .2); mk(B(.05, .4, .06), lack('#f3f1ea'), s * .62, 1.25, -.35, G); mk(B(.14, .1, .06), lack('#b8d8d2'), s * .78, 1.02, .5, G); }
    const k = text('45', .34, .34, '#ffffff', '#c01818'); k.position.set(0, .8, -1.32); k.rotation.y = Math.PI; G.add(k); const n = text('TÜ OPA 45', .5, .12, '#ffffff', '#111111'); n.position.set(-.05, .48, -1.32); n.rotation.y = Math.PI; G.add(n);
  } else if (typ === 'pkw') {
    prof([[-2.0, .3], [2.0, .3], [2.1, .58], [1.95, .8], [1.0, .97], [-1.95, 1.02], [-2.08, .7]], 1.76, lack(farbe)); prof([[-1.85, 1.0], [1.0, .96], [.3, 1.44], [-1.45, 1.47]], 1.52, glas); mk(B(1.42, .06, 1.75), lack(farbe), 0, 1.5, -.6, G);
    for (const s of [-1, 1]) { for (const z of [-1.28, 1.28]) rad(s * .79, z, .32); licht(s * .62, .72, 2.1, '#fff6d8', .34); for (const [z, y, l, r] of [[.66, 1.22, .84, -.98], [-1.66, 1.24, .58, .7], [-1.0, 1.22, .48, .1]]) mk(B(.05, l, .08), lack(farbe), s * .765, y, z, G).rotation.x = r; mk(new THREE.TorusGeometry(.36, .045, 6, 16, Math.PI).rotateY(Math.PI / 2), mat('#15181a'), s * .87, .33, 1.28, G); mk(new THREE.TorusGeometry(.36, .045, 6, 16, Math.PI).rotateY(Math.PI / 2), mat('#15181a'), s * .87, .33, -1.28, G); licht(s * .68, .8, -2.1, '#c01818', .28); mk(B(.07, .46, .09), lack(farbe), s * .74, 1.22, -.3, G); mk(B(.16, .12, .09), lack(farbe), s * .97, 1.02, .72, G); mk(B(.02, .02, 3.2), mat('#15181a'), s * .885, .62, 0, G); mk(B(.03, .03, .16), mat('#c9ccce', { metalness: .8 }), s * .89, .84, -.25, G); }
    mk(B(1.0, .16, .04), mat('#15181a'), 0, .52, 2.13, G); const n = text('TÜ AL ' + (100 + Math.random() * 899 | 0), .52, .12, '#ffffff', '#111111'); n.position.set(0, .5, -2.16); n.rotation.y = Math.PI; G.add(n); const n2 = n.clone(); n2.rotation.y = 0; n2.position.set(0, .38, 2.16); G.add(n2);
  } else if (typ === 'polizei') {
    prof([[-2.2, .32], [2.2, .32], [2.28, .62], [2.1, .84], [1.05, 1.0], [-2.15, 1.04], [-2.28, .7]], 1.82, lack('#dfe3e6')); prof([[-2.05, 1.03], [1.05, 1.0], [.35, 1.48], [-1.7, 1.5]], 1.6, glas); mk(B(1.5, .06, 2), lack('#dfe3e6'), 0, 1.57, -.7, G);
    for (const s of [-1, 1]) { for (const z of [-1.4, 1.4]) rad(s * .82, z, .33); licht(s * .65, .74, 2.3, '#fff6d8', .34); licht(s * .7, .82, -2.32, '#c01818', .3); mk(B(.02, .26, 3.7), mat('#1450b4'), s * .925, .72, -.1, G); const t = text('POLIZEI', 1.3, .24, '#1450b4', '#ffffff'); t.position.set(s * .945, .72, -.1); t.rotation.y = s * Math.PI / 2; G.add(t); blau(s * .45, 1.67, -.45, .5); }
  } else {
    // Löschgruppenfahrzeug: Fahrerhaus, Aufbau mit Rollläden, Pumpe hinten, Leiter auf dem Dach
    const rot = lack('#b81217'), weiss = mat('#f1f1ec', { roughness: .35 }), schwarz = mat('#15181a'), alu = mat('#b4b9bd', { metalness: .75, roughness: .38 });
    mk(B(2.3, .3, 6.9), schwarz, 0, .72, 0, G); prof([[1.35, .75], [3.35, .75], [3.5, 1.1], [3.46, 1.75], [3.22, 2.85], [3.0, 2.98], [1.35, 2.98]], 2.42, rot); mk(B(2.44, 2.18, 4.72), rot, 0, 1.95, -1.08, G);
    const fs = mk(B(2.1, 1.0, .05), glas, 0, 2.3, 3.38, G); fs.rotation.x = -.21; for (const s of [-1, 1]) { mk(B(.03, .78, .78), glas, s * 1.215, 2.3, 2.72, G); mk(B(.03, .78, .7), glas, s * 1.215, 2.3, 1.82, G); mk(B(.035, 1.9, .03), schwarz, s * 1.215, 1.85, 2.26, G); mk(B(.05, .05, .2), alu, s * 1.23, 1.7, 2.45, G); mk(B(.1, .5, .22), schwarz, s * 1.42, 2.35, 3.25, G); mk(B(.3, .04, .04), schwarz, s * 1.3, 2.55, 3.2, G); mk(B(.12, .06, .7), alu, s * 1.16, .5, 2.72, G); }
    mk(B(2.2, .5, .1), schwarz, 0, 1.42, 3.5, G); for (let i = 0; i < 4; i++) mk(B(2.0, .03, .03), alu, 0, 1.26 + i * .11, 3.56, G); mk(B(2.46, .36, .3), weiss, 0, .82, 3.48, G); const v112 = text('FEUERWEHR', 1.7, .26, '#b81217', '#ffffff'); v112.position.set(0, 1.86, 3.5); v112.rotation.x = -.1; G.add(v112);
    for (const s of [-1, 1]) {
      for (const z of [-2.0, 2.35]) { rad(s * 1.02, z, .52); mk(new THREE.TorusGeometry(.6, .07, 8, 20, Math.PI).rotateY(Math.PI / 2), schwarz, s * 1.2, .53, z, G); }
      licht(s * .92, 1.08, 3.56, '#fff6d8', .3, .22); licht(s * .92, .82, 3.65, '#ffb03a', .2, .1); licht(s * 1.02, 1.0, -3.46, '#d01818', .2, .4); licht(s * 1.02, 1.42, -3.46, '#ff9a2a', .2, .16); blau(s * .82, 3.1, 2.75, .5); blau(s * .95, 3.12, -3.2, .3);
      for (const z of [-2.75, -1.35, .05, .95]) { const w = z > .5 ? .42 : 1.2; if (z > .5) continue; mk(B(.03, 1.45, w), alu, s * 1.225, 2.15, z, G); for (let i = 0; i < 9; i++) mk(B(.012, .02, w), schwarz, s * 1.243, 1.52 + i * .16, z, G); mk(B(.03, .05, w * .5), schwarz, s * 1.25, 1.46, z, G); }
      mk(B(.02, .16, 6.4), mat('#f3f43a', { emissive: '#f3f43a', emissiveIntensity: .12 }), s * 1.232, 1.28, 0, G); mk(B(.02, .07, 6.4), weiss, s * 1.232, 1.13, 0, G); const t = text('FEUERWEHR 112', 2.3, .3, '#b81217', '#ffffff'); t.position.set(s * 1.24, .98, -.05); t.rotation.y = s * Math.PI / 2; G.add(t); mk(B(.05, .05, 4.4), alu, s * .28, 3.2, -1.1, G);
    }
    for (let i = 0; i < 13; i++) mk(B(.56, .035, .045), alu, 0, 3.2, -3.2 + i * .35, G); mk(B(.5, .22, 2.2), alu, .85, 3.16, -1.4, G); mk(C(.09, .09, 2.6).rotateX(Math.PI / 2), schwarz, -.9, 3.15, -1.4, G);
    // Heck: Pumpe mit Abgängen und aufgerolltem Schlauch
    mk(B(1.5, 1.35, .04), schwarz, 0, 1.75, -3.46, G); mk(B(1.3, .5, .05), alu, 0, 1.35, -3.48, G); for (const x of [-.45, -.15, .15, .45]) mk(C(.07, .07, .14).rotateX(Math.PI / 2), mat('#c9a13a', { metalness: .8, roughness: .3 }), x, 1.3, -3.55, G); for (const x of [-.38, 0, .38]) { mk(new THREE.TorusGeometry(.13, .055, 8, 20), mat('#d8d2bf'), x, 2.1, -3.5, G); } for (let i = 0; i < 6; i++) { const q = mk(B(.42, .1, .03), i % 2 ? mat('#f3f43a') : mat('#c4201d'), -1.0 + i * .4, .78, -3.47, G); q.rotation.z = .5; }
  }
  G.typ = typ; G.v = 0; G.steer = 0; G.t = 0; G.horn = false;
  G.drehen = (dt, sig) => { G.t += dt; for (const [p, r, f] of wheels) { p.children.forEach(c => c.rotation.x += G.v * dt / r); if (f) p.rotation.y = G.steer * .5; } G.blau.forEach((m, i) => m.material.emissiveIntensity = sig && Math.sin(G.t * 16 + i * Math.PI) > 0 ? 5 : .2); };
  return G;
}
