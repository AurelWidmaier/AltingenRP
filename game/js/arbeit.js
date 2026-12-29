// Körperliche Arbeit sichtbar machen: Axt und Motorsäge in beiden Händen, Stämme hochheben und auf der Schulter tragen
import * as THREE from 'three';
const M = {}, mat = (c, o = {}) => M[c + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }), glatt = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const teil = (g, geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; }, box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
let kette = null;
// Schwert zeigt nach +z und liegt flach, wie beim Fällschnitt
function saege() {
  const g = new THREE.Group(), or = mat('#e2571c', { roughness: .4 }), sw = mat('#1d1f21'), st = mat('#c3c8cb', { metalness: .85, roughness: .3 }); if (!kette) { const c = document.createElement('canvas'); c.width = 64; c.height = 8; const q = c.getContext('2d'); q.fillStyle = '#3a3d40'; q.fillRect(0, 0, 64, 8); q.fillStyle = '#d5d9db'; for (let i = 0; i < 4; i++) { q.fillRect(i * 16, 0, 8, 8); q.fillStyle = '#8d9396'; q.fillRect(i * 16 + 10, 2, 3, 4); q.fillStyle = '#d5d9db'; } kette = new THREE.CanvasTexture(c); kette.wrapS = THREE.RepeatWrapping; kette.repeat.set(9, 1); kette.colorSpace = THREE.SRGBColorSpace; }
  teil(g, box(.2, .17, .3), or, 0, 0, 0); teil(g, box(.17, .05, .22), sw, 0, .1, -.02); teil(g, new THREE.CylinderGeometry(.05, .05, .05, 14).rotateZ(1.57), sw, .11, .02, -.02); teil(g, box(.035, .035, .2), sw, 0, .03, -.27); teil(g, box(.035, .12, .035), sw, 0, -.02, -.36); teil(g, box(.035, .035, .22), sw, 0, -.07, -.27); // hinterer Griff
  teil(g, new THREE.TorusGeometry(.125, .014, 8, 18, Math.PI), sw, 0, .07, .08); teil(g, box(.2, .09, .015), sw, 0, .15, .17).rotation.x = .35; teil(g, box(.085, .012, .5), st, 0, -.02, .4); const k = new THREE.MeshStandardMaterial({ map: kette, metalness: .6, roughness: .4 }); for (const s of [-1, 1]) teil(g, box(.5, .02, .014).rotateY(1.57 * s), k, s * .046, -.02, .4); teil(g, new THREE.CylinderGeometry(.046, .046, .018, 16, 1, false, -1.57, 3.14), k, 0, -.02, .65); g.art = 'saege'; return g;
}
// Stiel nach +y, Schneide nach +z, Griffmitte im Ursprung
function axt() { const g = new THREE.Group(), h = mat('#a87844'), s = mat('#9aa1a5', { metalness: .8, roughness: .35 }); teil(g, new THREE.CylinderGeometry(.016, .02, .8, 10), h, 0, .18, 0); teil(g, box(.03, .1, .1), mat('#8e2a20'), 0, .53, .01); const k = teil(g, new THREE.CylinderGeometry(.05, .085, .1, 4, 1).rotateX(1.57).scale(.16, 1, 1), s, 0, .53, .1); void k; g.art = 'axt'; return g; }
const formen = { saege, axt };
// Figur hält ein Werkzeug. an: arbeitet, takt 0..1 seit dem letzten Axthieb, tiefe 0..1 Fortschritt des Schnitts
export function halte(p, art, { an = false, takt = 0, tiefe = 0, dt = .016 } = {}) {
  let g = p.werkzeug; if (g && g.art !== art) { g.removeFromParent(); g = p.werkzeug = null; } if (!art) { if (p.haelt) { p.greift = null; p.beugt = 0; p.haelt = false; } return null; } if (!g) { g = p.werkzeug = formen[art](); p.add(g); } p.haelt = true;
  if (art === 'saege') { const z = an ? .006 : .0015, w = () => (Math.random() - .5) * 2 * z; g.position.set(-.1 + w(), (an ? .8 : .72) + w(), (an ? .5 : .4) + w()); g.rotation.set(an ? 0 : .5, an ? .42 - tiefe * .84 : .1, an ? 0 : .15); p.beugt = an ? .3 : .06; if (an) kette.offset.x = (kette.offset.x - dt * 7) % 1; p.greift = { R: [g.position.y + .05, g.position.z - .27], L: [g.position.y + .17, g.position.z + .06] }; }
  else { const f = !an ? .3 : takt < .16 ? 1 : takt < .68 ? 1 - glatt((takt - .16) / .52) : glatt((takt - .68) / .3) ** 2; g.position.set(-.06, 1.5 - f * .5, .14 + f * .34); g.rotation.set(-1.5 + f * 2.95, 0, 0); if (!an) { g.position.set(-.16, .95, .32); g.rotation.set(.9, 0, .2); } p.beugt = an ? .05 + f * .32 : 0; p.greift = { R: [g.position.y + .04, g.position.z], L: [g.position.y - .12 * Math.cos(g.rotation.x), g.position.z - .12 * Math.sin(g.rotation.x)] }; }
  return g;
}
// Stamm l.g an der Figur: f 0 liegt vor den Füßen, 1 liegt auf der rechten Schulter. s: Lauftakt fürs Wippen
export function trageStamm(p, l, f, s = 0) {
  const m = l.g, r = l.r * .62; if (m.parent !== p) { m.removeFromParent(); p.add(m); m.scale.set(.62, .62, .62); } const a = glatt(f / .45), b = glatt((f - .35) / .65), y = .22 + a * .55 + b * (.72 + r), z = .62 - b * .5, w = Math.sin(s) * .018 * b;
  m.position.set(-(.15 + r) * b, y + w, z); m.rotation.set(-.07 * b + w, 1.57 * (1 - b), 0); p.beugt = (1 - b) * (.95 - a * .35) + .09 * b; p.traegt = true; p.greift = { R: [b > .5 ? 1.52 + w : y, b > .5 ? .34 : z - r * .4], L: b > .75 ? null : [y, z - r * .4] };
}
export function abgesetzt(p) { if (p.traegt) { p.traegt = false; p.greift = null; p.beugt = 0; } }
// Fliegende Stämme beim Auf- und Abladen: Bogen in den Koordinaten von ziel
const FLUG = []; export function wirf(m, ziel, pos, ry, dauer = .7, fertig, skal) { const v = new THREE.Vector3(), q = new THREE.Quaternion(), sk = new THREE.Vector3(); m.updateWorldMatrix(true, false); ziel.updateWorldMatrix(true, false); const L = ziel.matrixWorld.clone().invert().multiply(m.matrixWorld); L.decompose(v, q, sk); m.removeFromParent(); ziel.add(m); m.position.copy(v); m.quaternion.copy(q); m.scale.copy(sk); FLUG.push({ m, v, q, sk, p: new THREE.Vector3(...pos), r: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), z: skal ? new THREE.Vector3(...skal) : sk.clone(), t: 0, dauer, fertig }); }
export function flugTick(dt) { for (let i = FLUG.length - 1; i >= 0; i--) { const f = FLUG[i]; f.t += dt / f.dauer; const k = glatt(f.t); f.m.position.lerpVectors(f.v, f.p, k); f.m.position.y += Math.sin(k * Math.PI) * .9; f.m.quaternion.slerpQuaternions(f.q, f.r, k); f.m.scale.lerpVectors(f.sk, f.z, k); if (f.t >= 1) { FLUG.splice(i, 1); f.fertig?.(); } } }
