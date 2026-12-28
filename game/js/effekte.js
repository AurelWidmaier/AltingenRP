// Effekte: PBR-Karten, ebene Spiegelungen, Lichtstrahlen, Farbkorrektur und prozedural gestreute Kleinteile (Instanzen)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- Leuchtmaske: Alpha über 1 heißt „leuchtet selbst“, nur das bekommt Bloom ----------
THREE.ShaderChunk.opaque_fragment += '\n#if defined(OPAQUE) && defined(STANDARD)\n gl_FragColor.a = 1. + clamp(dot(totalEmissiveRadiance, vec3(.3333)) * 1.1 - .3, 0., 1.);\n#endif';

// ---------- PBR: Normalen, Rauheit und Verschattung aus dem Höhenbild ----------
const KARTEN = new Map();
export function pbrVon(tex) {
  if (KARTEN.has(tex)) return KARTEN.get(tex); const q = tex.image; if (!q?.getContext) return null;
  const w = q.width, h = q.height, d = q.getContext('2d').getImageData(0, 0, w, h).data, n = w * h, H = new Float32Array(n), hist = new Uint32Array(256); for (let i = 0; i < n; i++) { const v = d[i * 4] * .3 + d[i * 4 + 1] * .6 + d[i * 4 + 2] * .1; H[i] = v / 255; hist[v | 0]++; }
  let hoch = 255; for (let s = 0; hoch > 1 && (s += hist[hoch]) < n * .15; hoch--); hoch = Math.max(.2, hoch / 255);
  const N = new Uint8Array(n * 4), R = new Uint8Array(n * 4), k = 2.2 * Math.max(1, w / 512); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, l = H[y * w + (x + w - 1) % w], r = H[y * w + (x + 1) % w], o = H[((y + h - 1) % h) * w + x], u = H[((y + 1) % h) * w + x], a = (l - r) * k, b = (u - o) * k, m = 1 / Math.hypot(a, b, 1), j = i * 4, t = Math.min(1, H[i] / hoch); N[j] = (a * m * .5 + .5) * 255; N[j + 1] = (b * m * .5 + .5) * 255; N[j + 2] = (m * .5 + .5) * 255; N[j + 3] = 255; R[j] = (.5 + .5 * t) * 255; R[j + 1] = (1 - .26 * t * t) * 255; R[j + 2] = 0; R[j + 3] = 255; }
  const mach = a => { const t = new THREE.DataTexture(a, w, h); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.repeat.copy(tex.repeat); t.offset.copy(tex.offset); t.needsUpdate = true; return t; };
  // Canvas-Texturen liegen gespiegelt im Speicher, deshalb Zeilen umdrehen
  const dreh = a => { const z = w * 4, b = new Uint8Array(a.length); for (let y = 0; y < h; y++) b.set(a.subarray(y * z, y * z + z), (h - 1 - y) * z); return b; };
  const e = { normal: mach(dreh(N)), orm: mach(dreh(R)) }; KARTEN.set(tex, e); return e;
}
export function pbrAlle(scene) { const da = new Set(); let z = 0; scene.traverse(o => { for (const m of [o.material].flat()) { if (!m?.isMeshStandardMaterial || da.has(m)) continue; da.add(m); if (!m.bumpMap || m.normalMap) continue; const p = pbrVon(m.bumpMap); if (!p) continue; m.normalMap = p.normal; m.normalScale.setScalar(Math.min(1.5, .35 + m.bumpScale * .42)); m.bumpMap = null; m.roughnessMap ||= p.orm; m.aoMap ||= p.orm; m.needsUpdate = true; z++; } }); return z; }

// ---------- Ebene Spiegelung ----------
const LEER = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); LEER.needsUpdate = true;
export const SPIEGEL = { tSp: { value: LEER }, uSpM: { value: new THREE.Matrix4() }, uSpY: { value: 0 }, uSpH: { value: .1 }, uSpAn: { value: 0 } };
export function spiegelt(m, kraft = 1, wellen = null) {
  const alt = m.onBeforeCompile, key = 'spiegel' + kraft + (wellen ? 'w' : '') + m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) { alt.call(this, s, r); Object.assign(s.uniforms, SPIEGEL); if (wellen) s.uniforms.uWz = wellen;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpW;').replace('#include <project_vertex>', '#include <project_vertex>\n vSpW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSpW;uniform sampler2D tSp;uniform mat4 uSpM;uniform float uSpY,uSpH,uSpAn;' + (wellen ? 'uniform float uWz;' : ''));
    if (wellen) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 w=vSpW.xz; vec2 g=vec2(cos(w.x*3.1+w.y*1.7+uWz*2.1)+.6*cos(w.x*7.3-w.y*5.1+uWz*3.4),cos(w.y*3.7-w.x*1.3+uWz*1.8)+.6*cos(w.y*8.1+w.x*4.3-uWz*2.9))*.055; normal=normalize(normal+(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `if(uSpAn>.001){
      vec3 nw=(vec4(normal,0.)*viewMatrix).xyz; float hh=1.-smoothstep(uSpH*.4,uSpH,abs(vSpW.y-uSpY)), gl=1.-smoothstep(.12,.62,roughnessFactor);
      if(hh*gl>.004&&nw.y>.6){ vec4 q=uSpM*vec4(vSpW,1.); vec2 u=q.xy/q.w+nw.xz*.09; float r=.0015+roughnessFactor*.012;
        vec3 c=texture2D(tSp,u).rgb*.4+(texture2D(tSp,u+vec2(r,r*.6)).rgb+texture2D(tSp,u+vec2(-r,r)).rgb+texture2D(tSp,u+vec2(r*.5,-r*1.4)).rgb+texture2D(tSp,u+vec2(-r*.8,-r)).rgb)*.15;
        float f=.05+.95*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.); vec2 k=smoothstep(vec2(0.),vec2(.04),u)*smoothstep(vec2(0.),vec2(.04),1.-u);
        outgoingLight=mix(outgoingLight,min(c,vec3(12.)),clamp(uSpAn*hh*gl*f*${kraft.toFixed(2)}*k.x*k.y,0.,.92)); } }
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => key; m.needsUpdate = true; return m;
}
export function spiegelbild(renderer) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera(), n = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), rot = new THREE.Matrix4(), ziel = new THREE.Vector3(), eb = new THREE.Plane(), v4 = new THREE.Vector4(), q = new THREE.Vector4(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  return { rt, groesse: (w, h) => rt.setSize(Math.max(2, w | 0), Math.max(2, h | 0)),
    malen(scene, camera, y, weit) { camera.updateMatrixWorld(); p.setFromMatrixPosition(camera.matrixWorld); if (p.y - y < .05) { SPIEGEL.uSpAn.value = 0; return; }
      rot.extractRotation(camera.matrixWorld); ziel.set(0, 0, -1).applyMatrix4(rot).add(p); cam.position.set(p.x, 2 * y - p.y, p.z); cam.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); cam.lookAt(ziel.x, 2 * y - ziel.y, ziel.z); cam.near = camera.near; cam.far = weit; cam.fov = camera.fov; cam.aspect = camera.aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      SPIEGEL.uSpM.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // Schräge Schnittebene: nichts unter dem Spiegel malen
      eb.setFromNormalAndCoplanarPoint(n, p.set(0, y - .02, 0)).applyMatrix4(cam.matrixWorldInverse); v4.set(eb.normal.x, eb.normal.y, eb.normal.z, eb.constant); const e = cam.projectionMatrix.elements; q.set((Math.sign(v4.x) + e[8]) / e[0], (Math.sign(v4.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v4.multiplyScalar(2 / v4.dot(q)); e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1; e[14] = v4.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const s = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false; SPIEGEL.tSp.value = LEER; const an = SPIEGEL.uSpAn.value; SPIEGEL.uSpAn.value = 0; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.shadowMap.needsUpdate = s; SPIEGEL.uSpAn.value = an; SPIEGEL.tSp.value = rt.texture; SPIEGEL.uSpY.value = y; } };
}

// ---------- Lichtstrahlen: Schattenkarte der Sonne entlang des Sehstrahls abtasten, Laternen und Scheinwerfer dazu ----------
export const STRAHL = { frag: `uniform sampler2D tT;uniform highp sampler2DShadow tS;uniform mat4 uPi,uCw,uSM;uniform vec3 uCam,uSo,uSf,uSpP,uSpD,uL[3],uLf[3];uniform float uD,uB,uSpI,uWeit;
    void main(){ float d=texture2D(tT,vUv).r; vec4 v=uPi*vec4(vUv*2.-1.,d*2.-1.,1.); v.xyz/=v.w; vec3 r=(uCw*vec4(v.xyz,1.)).xyz-uCam; float L=length(r); r/=L; float lang=min(L,uWeit);
      float k=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), st=lang/float(N), s=0.; vec3 sp=vec3(0.);
      for(int i=0;i<N;i++){ vec3 p=uCam+r*st*(float(i)+k); vec4 q=uSM*vec4(p,1.); q.xyz/=q.w; float a=1.; if(all(greaterThan(q.xyz,vec3(0.)))&&all(lessThan(q.xyz,vec3(1.)))) a=textureLod(tS,vec3(q.xy,q.z-.0015),0.); s+=a*exp(-max(0.,p.y-uB)*.035);
        if(uSpI>0.){ vec3 e=p-uSpP; float l=length(e); sp+=smoothstep(.86,.97,dot(e/l,uSpD))/(1.+l*l)*uSpI; } }
      float c=dot(r,uSo), g=.7, ph=(1.-g*g)/(12.566*pow(1.+g*g-2.*g*c,1.5))+.02; vec3 o=uSf*ph*s*st*uD+vec3(1.,.93,.8)*sp*st*.012*(.4+uD*60.);
      for(int i=0;i<3;i++){ vec3 q=uCam-uL[i]; float b=dot(r,q), h=1./sqrt(max(dot(q,q)-b*b,.09)); o+=uLf[i]*h*(atan((L+b)*h)-atan(b*h))*.0011*(.5+uD*70.); }
      gl_FragColor=vec4(min(o,vec3(6.)),1.); }`,
  weich: `uniform sampler2D t;uniform vec2 uPx;void main(){vec3 c=vec3(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++)c+=texture2D(t,vUv+(vec2(float(x),float(y))-1.5)*uPx).rgb;gl_FragColor=vec4(c/16.,1.);}` };

// ---------- Farbkorrektur: Schatten, Mitten, Lichter, Kontrast, Teiltonung und Farbkraft je Tageszeit und Stimmung ----------
export const STIMMUNGEN = { natur: { kon: 1.02, vib: .06, sch: [0, 0, 0], li: [0, 0, 0], hub: 0 }, kino: { kon: 1.05, vib: .1, sch: [-.004, .002, .006], li: [.02, .008, -.016], hub: .004 }, warm: { kon: 1.04, vib: .12, sch: [.012, .002, -.012], li: [.035, .014, -.03], hub: 0 }, kuehl: { kon: 1.06, vib: 0, sch: [-.008, .002, .016], li: [-.014, .004, .02], hub: 0 }, vintage: { kon: .93, vib: -.16, sch: [.028, .014, .004], li: [.02, .01, -.035], hub: .035 } };
export const FARBE = { glsl: `uniform vec3 uSch,uLi;uniform float uKon,uVib,uHub;
    vec3 farbe(vec3 c){ c=c*(1.-uHub)+uHub; float l=dot(c,vec3(.2126,.7152,.0722)); c=(c-.44)*uKon+.44; c+=mix(uSch,uLi,smoothstep(.12,.82,l))*smoothstep(0.,.08,l); float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); return clamp(mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.+uVib*(1.-s)),0.,1.); }`,
  uniforms: () => ({ uSch: { value: new THREE.Vector3() }, uLi: { value: new THREE.Vector3() }, uKon: { value: 1 }, uVib: { value: 0 }, uHub: { value: 0 } }),
  // tief: Sonne steht niedrig, nacht und grau je 0 bis 1
  setze(U, name, tief, nacht, grau) { const S = STIMMUNGEN[name] || STIMMUNGEN.kino, t = tief * (1 - nacht) * (1 - grau); U.uSch.value.set(S.sch[0] - nacht * .008 + t * .006, S.sch[1] + nacht * .002, S.sch[2] + nacht * .012 + grau * .004); U.uLi.value.set(S.li[0] + t * .03 - grau * .008, S.li[1] + t * .006, S.li[2] - t * .026 + nacht * .012 + grau * .008); U.uKon.value = S.kon + t * .03 - grau * .05; U.uVib.value = S.vib - grau * .1 - nacht * .06; U.uHub.value = S.hub; } };

// ---------- Gestreute Kleinteile: Halme, Blumen, Klee, Kiesel und Laub entstehen zellenweise um die Kamera ----------
export function streuung({ scene, W, E, UMWELT, wiegen }) {
  const Z = 9, R = 4, N = R * 2 + 1, frei = [], zellen = new Map(), warten = []; let cx = 1e9, cz = 1e9, bild = null, bw = 0, bh = 0;
  const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); bw = c.width = Math.round(W.ortho.w); bh = c.height = Math.round(W.ortho.h); const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, bw, bh); bild = g.getImageData(0, 0, bw, bh).data; }; im.src = 'data/ortho.jpg';
  const farbe = (x, z) => { const i = (Math.floor(z - W.ortho.z0) * bw + Math.floor(x - W.ortho.x0)) * 4; return i < 0 || i >= bild.length ? null : [bild[i], bild[i + 1], bild[i + 2]]; };
  const geo = teile => { const g = mergeGeometries(teile.map(([q, c]) => { q = q.index ? q.toNonIndexed() : q; q.deleteAttribute('uv'); const n = q.attributes.position.count, f = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) f.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(f, 3)); return q; })); return g; };
  const halm = (h, b, a, neig, x = 0, z = 0) => { const g = new THREE.BufferGeometry(), y = h * .55, n = neig; g.setAttribute('position', new THREE.Float32BufferAttribute([-b, 0, 0, b, 0, 0, b * .7, y, n * .35, -b, 0, 0, b * .7, y, n * .35, -b * .7, y, n * .35, -b * .7, y, n * .35, b * .7, y, n * .35, 0, h, n], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array(9).fill([0, 1, .15]).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(18), 2)); return g.rotateY(a).translate(x, 0, z); };
  const oben = g => { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; };
  const bluete = (n, r, c, kern, h) => geo([[halm(h, .003, 0, .01), 0x5d8a3a], ...Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return [oben(new THREE.CircleGeometry(r * .5, 5).scale(.62, 1, 1).translate(0, r * .55, 0).rotateX(-1.25).rotateY(a).translate(0, h, .008)), c]; }), [oben(new THREE.CircleGeometry(r * .3, 7).rotateX(-Math.PI / 2).translate(0, h + .004, .008)), kern]]);
  const stein = (() => { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 1.2, p.getY(i) * .55, p.getZ(i)); g.computeVertexNormals(); return geo([[g, 0xffffff]]); })();
  const ART = [ // Name, Form, Anzahl je Zelle, Untergrund, Grundgröße, Schatten der Bewegung, Farben
    ['halme', geo(Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = .07 * Math.sqrt(i); return [halm(.11 + (i % 3) * .035, .0055, a, .03 + (i % 4) * .014, Math.cos(a) * r, Math.sin(a) * r), 0xffffff]; })), 260, 'gruen', 1, 1, [0x6f9a3c, 0x5c8a34, 0x86a84a, 0x4e7a30]],
    ['klee', geo(Array.from({ length: 9 }, (_, i) => { const a = i * 2.1, r = .02 + (i / 3 | 0) * .035; return [oben(new THREE.CircleGeometry(.016, 6).rotateX(-Math.PI / 2 + .2).translate(Math.cos(a) * r, .035 + (i % 3) * .008, Math.sin(a) * r)), 0xffffff]; })), 16, 'gruen', 1, .3, [0x4c8a3a, 0x5a9a44]],
    ['gaense', bluete(9, .017, 0xffffff, 0xf2c21c, .075), 13, 'gruen', 1, .8, [0xffffff, 0xfff4f6]],
    ['loewenzahn', bluete(11, .022, 0xf6c514, 0xf0a90c, .1), 7, 'gruen', 1, .8, [0xffffff, 0xffe9b0]],
    ['mohn', bluete(5, .042, 0xd3281e, 0x1d1b1a, .3), 2, 'gruen', 1, 1.4, [0xffffff, 0xffd8c8]],
    ['kiesel', stein, 26, 'rand', .022, 0, [0xa8a29a, 0x8d8780, 0xc2bbb0, 0x77736e]],
    ['laub', geo([[oben(new THREE.CircleGeometry(.035, 6).scale(.6, 1, 1).rotateX(-Math.PI / 2 + .12).translate(0, .008, 0)), 0xffffff]]), 12, 'alles', 1, 0, [0x8a5a26, 0xa8752c, 0x6f4a22, 0x7f8a34]],
  ];
  const mat = weg => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: 2 }); if (weg) { m.onBeforeCompile = s => { wiegen(s, `max(0.,position.y)*.28*${weg.toFixed(1)}`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);'); }; m.customProgramCacheKey = () => 'streu' + weg; } return m; };
  const M = ART.map(([name, g, n, , , w]) => { const m = new THREE.InstancedMesh(g, mat(w), n * N * N); m.name = 'streu_' + name; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * N * N * 3).fill(1), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.array.fill(0); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.count = 0; scene.add(m); return m; }); for (let i = N * N; i--;) frei.push(i); let hoechst = 0;
  const zufall = (a, b) => { let s = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0) / 4294967296); }, MX = new THREE.Matrix4(), Q = new THREE.Quaternion(), PO = new THREE.Vector3(), SK = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color(), TH = W.bauteile.terrainH;
  // Einmaliges Raster aller festen Flächen knapp über dem Gelände (Plätze, Höfe, Stufen): dort wächst nichts
  const RS = .4, rb = Math.ceil(W.ortho.w / RS), rh = Math.ceil(W.ortho.h / RS); let belegt = null; const raster = () => { belegt = new Uint8Array(rb * rh); const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), x0 = W.ortho.x0, z0 = W.ortho.z0; scene.updateMatrixWorld();
    scene.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry.attributes.position || o.material.isShaderMaterial) return; for (let q = o; q; q = q.parent) if (q.userData.streuFrei) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, M4 = o.matrixWorld;
      for (let i = 0; i + 2 < n; i += 3) { a.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(M4); b.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(M4); c.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(M4); const D = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z); if (Math.abs(D) < .02) continue; const lx = Math.min(a.x, b.x, c.x), hx = Math.max(a.x, b.x, c.x), lz = Math.min(a.z, b.z, c.z), hz = Math.max(a.z, b.z, c.z); if (hx - lx > 200 || !W.drinMain((lx + hx) / 2, (lz + hz) / 2)) continue; const my = Math.min(a.y, b.y, c.y); if (my > TH((lx + hx) / 2, (lz + hz) / 2) + 2) continue;
        for (let j = Math.max(0, Math.floor((lz - z0) / RS)); j <= Math.min(rh - 1, Math.floor((hz - z0) / RS)); j++) for (let k = Math.max(0, Math.floor((lx - x0) / RS)); k <= Math.min(rb - 1, Math.floor((hx - x0) / RS)); k++) { const px = x0 + (k + .5) * RS - a.x, pz = z0 + (j + .5) * RS - a.z, u = (px * (c.z - a.z) - (c.x - a.x) * pz) / D, v = ((b.x - a.x) * pz - px * (b.z - a.z)) / D; if (u < 0 || v < 0 || u + v > 1) continue; const h = a.y + u * (b.y - a.y) + v * (c.y - a.y) - TH(px + a.x, pz + a.z); if (h > .02 && h < 1) belegt[j * rb + k] = 1; } } }); };
  const fest = (x, z) => { const k = Math.floor((x - W.ortho.x0) / RS), j = Math.floor((z - W.ortho.z0) / RS); for (let q = -1; q < 2; q++) for (let w = -1; w < 2; w++) if (belegt[(j + q) * rb + k + w]) return true; return false; };
  const lage = (x, z) => { if (!W.drinMain(x, z) || W.buildingAt(x, z)) return null; const f = farbe(x, z); if (!f) return null; let rand = 9; for (const s of W.roadsAt(x, z)) rand = Math.min(rand, W.segD(x, z, s)[0] - s.r.w / 2 - (s.r.sidewalk && s.r.sidewalk !== 'no' ? 1.6 : .05)); if (rand < 0 || fest(x, z)) return null; const y = TH(x, z); if (W.groundH(x, z) - y > .08) return null; return { y, rand, gruen: f[1] - Math.max(f[0], f[2]) * .98 > 1 && f[1] < 175 }; };
  const fuelle = (zx, zz, platz) => { const r = zufall(zx, zz); ART.forEach(([, , n, wo, g, , F], a) => { const m = M[a], o = platz * n, hell = .8 + r() * .4; for (let i = 0; i < n; i++) { const x = (zx + r()) * Z, z = (zz + r()) * Z, d = r(), s = r(), c = r(), L = lage(x, z), ja = L && (wo === 'gruen' ? L.gruen && L.rand > .55 : wo === 'rand' ? L.rand < 1.1 || !L.gruen && d < .35 : d < .5); const k = ja ? g * (wo === 'rand' ? .4 + s * s * 1.5 : .75 + s * .6) : 0; if (ja) { MX.compose(PO.set(x, L.y + (wo === 'rand' ? .004 : 0), z), Q.setFromAxisAngle(UP, d * 40), SK.set(k, k * (.8 + c * .5), k)); C.set(F[c * F.length | 0]).multiplyScalar(hell); m.setColorAt(o + i, C); } else MX.makeScale(0, 0, 0); m.setMatrixAt(o + i, MX); } for (const b of [m.instanceMatrix, m.instanceColor]) { const w = b.itemSize; b.addUpdateRange(o * w, n * w); b.needsUpdate = true; } }); };
  function tick(cam) { const an = E.streu > 0 && bild && cam.y - TH(cam.x, cam.z) < 26; ART.forEach((a, i) => M[i].visible = an); if (!an) return; if (!belegt) { const t = performance.now(); raster(); tick.raster = performance.now() - t; } const x = Math.floor(cam.x / Z), z = Math.floor(cam.z / Z), weit = Math.max(1, Math.round(R * E.streu));
    if (x !== cx || z !== cz || tick.weit !== weit) { cx = x; cz = z; tick.weit = weit; for (const [k, q] of zellen) if (Math.abs(q[0] - x) > weit || Math.abs(q[1] - z) > weit) { zellen.delete(k); frei.push(q[2]); leeren(q[2]); } warten.length = 0; for (let i = -weit; i <= weit; i++) for (let j = -weit; j <= weit; j++) if (!zellen.has((x + i) + ':' + (z + j))) warten.push([x + i, z + j, i * i + j * j]); warten.sort((a, b) => b[2] - a[2]); }
    for (let i = 0; i < 2 && warten.length && frei.length; i++) { const q = warten.pop(), p = frei.pop(); if (p >= hoechst) { hoechst = p + 1; ART.forEach((a, i) => M[i].count = hoechst * a[2]); } fuelle(q[0], q[1], p); zellen.set(q[0] + ':' + q[1], [q[0], q[1], p]); } }
  const leeren = p => ART.forEach(([, , n], a) => { const m = M[a], b = m.instanceMatrix; b.array.fill(0, p * n * 16, (p + 1) * n * 16); b.addUpdateRange(p * n * 16, n * 16); b.needsUpdate = true; });
  const gruen = (x, z) => { if (!bild) return null; const f = farbe(x, z); if (!belegt) raster(); return !!f && f[1] - Math.max(f[0], f[2]) * .98 > 1 && f[1] < 175 && !fest(x, z); };
  return { tick, fest, gruen, vorab: () => { if (E.streu > 0 && !belegt) raster(); }, M, zellen, warten };
}
