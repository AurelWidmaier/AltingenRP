// Grafik: Einstellungen, Nachbearbeitung (Schattierung in Ecken, Leuchten, Farbkorrektur), Tageszeit und Wetter
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { UMWELT } from './world.js';
import { SPIEGEL, spiegelbild, STRAHL, FARBE } from './effekte.js';

// ---------- Einstellungen ----------
export const STUFEN = {
  niedrig: { skala: .75, kanten: 0, schatten: 1024, schattenweite: 40, ecken: false, leuchten: false, sicht: 900, gras: 0, grasweite: 50, details: .6, streu: 0, spiegel: 0, strahlen: 0 },
  mittel: { skala: 1, kanten: 2, schatten: 2048, schattenweite: 60, ecken: true, leuchten: true, sicht: 1800, gras: .5, grasweite: 80, details: 1, streu: .5, spiegel: .4, strahlen: 12 },
  hoch: { skala: 1.25, kanten: 4, schatten: 4096, schattenweite: 80, ecken: true, leuchten: true, sicht: 2600, gras: 1, grasweite: 110, details: 1.4, streu: .75, spiegel: .6, strahlen: 20 },
  ultra: { skala: 1.5, kanten: 4, schatten: 4096, schattenweite: 110, ecken: true, leuchten: true, sicht: 3600, gras: 1, grasweite: 170, details: 2.2, streu: 1, spiegel: 1, strahlen: 32 },
};
const GRUND = { stufe: 'mittel', ...STUFEN.mittel, auto: true, bildrate: 0, tageszeit: 'vormittag', wetter: 'klar', helligkeit: 1, farbe: 1, stimmung: 'kino', sichtfeld: 62, maus: 1, invertiert: false, fps: false, hud: true };
const an = [[false, 'aus'], [true, 'an']];
// Beschreibung für das Menü: [Schlüssel, Name, Erklärung, Werte] oder Regler { min, max, step, zeig }
export const FELDER = {
  Grafik: [
    ['stufe', 'Voreinstellung', 'Setzt alle Regler darunter auf einmal', [['niedrig', 'niedrig'], ['mittel', 'mittel'], ['hoch', 'hoch'], ['ultra', 'ultra'], ['eigene', 'eigene']]],
    ['skala', 'Auflösung', 'Größter Einfluss auf die Bildrate', { min: .5, max: 2, step: .05, zeig: v => Math.round(v * 100) + ' %' }],
    ['auto', 'Auflösung automatisch senken', 'Hält das Spiel flüssig, wenn viel los ist', an],
    ['kanten', 'Kantenglättung', '', [[0, 'aus'], [2, '2-fach'], [4, '4-fach']]],
    ['schatten', 'Schatten', '', [[0, 'aus'], [1024, 'niedrig'], [2048, 'mittel'], [4096, 'hoch']]],
    ['schattenweite', 'Schattenweite', '', { min: 30, max: 140, step: 10, zeig: v => v + ' m' }],
    ['ecken', 'Schattierung in Ecken', 'Mehr Tiefe an Häusern und unter Autos', an],
    ['leuchten', 'Leuchten', 'Feuer, Blaulicht und Laternen strahlen', an],
    ['sicht', 'Sichtweite', '', { min: 400, max: 4000, step: 100, zeig: v => (v / 1000).toFixed(1).replace('.', ',') + ' km' }],
    ['details', 'Details in der Ferne', 'Fensterrahmen und Läden', { min: .4, max: 2.5, step: .1, zeig: v => Math.round(v * 100) + ' %' }],
    ['gras', 'Gras', '', { min: 0, max: 1, step: .1, zeig: v => v ? Math.round(v * 100) + ' %' : 'aus' }],
    ['grasweite', 'Grasweite', '', { min: 30, max: 200, step: 10, zeig: v => v + ' m' }],
    ['streu', 'Blumen, Halme und Kiesel', 'Wachsen rund um die Kamera', { min: 0, max: 1, step: .25, zeig: v => v ? Math.round(v * 36) + ' m' : 'aus' }],
    ['spiegel', 'Spiegelungen', 'Nasse Straßen, Wasser und Fliesen', [[0, 'aus'], [.4, 'niedrig'], [.6, 'mittel'], [1, 'hoch']]],
    ['strahlen', 'Lichtstrahlen', 'Sonne, Laternen und Scheinwerfer in der Luft', [[0, 'aus'], [12, 'niedrig'], [20, 'mittel'], [32, 'hoch']]],
    ['bildrate', 'Bildrate begrenzen', 'Spart Strom und hält den Laptop leiser', [[0, 'nein'], [30, '30'], [60, '60']]],
  ],
  Bild: [
    ['tageszeit', 'Tageszeit', '', [['morgen', 'Morgen'], ['vormittag', 'Vormittag'], ['abend', 'Abend'], ['nacht', 'Nacht'], ['lauf', 'läuft mit']]],
    ['wetter', 'Wetter', '', [['klar', 'klar'], ['wolkig', 'wolkig'], ['regen', 'Regen'], ['nebel', 'Nebel'], ['wechsel', 'wechselnd']]],
    ['helligkeit', 'Helligkeit', '', { min: .5, max: 1.8, step: .05, zeig: v => Math.round(v * 100) + ' %' }],
    ['stimmung', 'Farbstimmung', '', [['natur', 'natürlich'], ['kino', 'Kino'], ['warm', 'warm'], ['kuehl', 'kühl'], ['vintage', 'alter Film']]],
    ['farbe', 'Farbkraft', '', { min: .4, max: 1.5, step: .05, zeig: v => Math.round(v * 100) + ' %' }],
    ['sichtfeld', 'Sichtfeld', '', { min: 50, max: 95, step: 1, zeig: v => v + '°' }],
  ],
  Spiel: [
    ['maus', 'Mausempfindlichkeit', '', { min: .3, max: 2.5, step: .1, zeig: v => Math.round(v * 100) + ' %' }],
    ['invertiert', 'Maus oben und unten tauschen', '', an],
    ['hud', 'Anzeigen im Bild', 'Karte, Auftrag und Geld', an],
    ['fps', 'Bildrate anzeigen', '', an],
  ],
};
export function einstellungen(vorgabe) {
  let E; try { const alt = JSON.parse(localStorage.getItem('altingen.einstellungen') || 'null'); E = { ...GRUND, ...STUFEN[alt?.stufe], ...alt }; } catch { E = { ...GRUND }; }
  if (!localStorage.getItem('altingen.einstellungen')) { const alt = localStorage.getItem('altingen.q'); if (STUFEN[alt]) Object.assign(E, STUFEN[alt], { stufe: alt }); }
  if (STUFEN[vorgabe]) Object.assign(E, STUFEN[vorgabe], { stufe: vorgabe });
  const hoerer = [];
  return { E, bei: f => hoerer.push(f), setze(k, v) { E[k] = v; if (k === 'stufe' && STUFEN[v]) Object.assign(E, STUFEN[v]); else if (k in STUFEN.mittel) E.stufe = 'eigene'; localStorage.setItem('altingen.einstellungen', JSON.stringify(E)); hoerer.forEach(f => f(k)); } };
}

// ---------- Nachbearbeitung ----------
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
function pipeline(renderer, E) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), dreieck = new THREE.BufferGeometry(); dreieck.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); dreieck.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(dreieck); quad.frustumCulled = false; const S = new THREE.Scene(); S.add(quad);
  const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms: u, depthTest: false, depthWrite: false, ...o });
  const zeichne = (m, ziel) => { quad.material = m; renderer.setRenderTarget(ziel); renderer.render(S, cam); };
  const RT = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
  let bild = null, samples = -1; const ao = RT({ type: THREE.UnsignedByteType }), kette = Array.from({ length: 5 }, () => RT()), px = new THREE.Vector2();
  const mAO = mat(`uniform sampler2D tT;uniform mat4 uP,uPi;uniform vec2 uPx;
    vec3 pos(vec2 u){float d=texture2D(tT,u).r;vec4 q=uPi*vec4(u*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
    void main(){float d=texture2D(tT,vUv).r;if(d>=.99999){gl_FragColor=vec4(1.);return;}
      vec3 p=pos(vUv);float w=-p.z;if(w>140.){gl_FragColor=vec4(1.);return;}
      vec3 a=pos(vUv+vec2(uPx.x,0.))-p,a2=p-pos(vUv-vec2(uPx.x,0.)),b=pos(vUv+vec2(0.,uPx.y))-p,b2=p-pos(vUv-vec2(0.,uPx.y));
      vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
      float r=.55,o=0.,k=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
      float s=min(.07,r*uP[1][1]*.5/w);
      for(int i=0;i<10;i++){float f=(float(i)+.5)/10.,g=k+float(i)*2.39996;vec2 q=vUv+vec2(cos(g)*uP[0][0]/uP[1][1],sin(g))*s*sqrt(f);vec3 v=pos(q)-p;float l=dot(v,v);o+=max(0.,dot(v,n)-.02-w*.0012)/(l+.05)*smoothstep(r*r*1.6,0.,l);}
      gl_FragColor=vec4(vec3(clamp(1.-o*.17,.35,1.)),1.);}`, { tT: { value: null }, uP: { value: new THREE.Matrix4() }, uPi: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2() } });
  const mAb = mat(`uniform sampler2D t;uniform vec2 uPx;uniform float uErst;vec3 q(vec2 o){vec4 s=texture2D(t,vUv+o*uPx);vec3 c=min(s.rgb,vec3(18.));if(uErst>.5){float l=max(c.r,max(c.g,c.b));c*=max(smoothstep(7.,17.,l),clamp(s.a-1.,0.,1.)*1.6);}return c;}
    void main(){gl_FragColor=vec4(q(vec2(0.))*.25+(q(vec2(-1.,-1.))+q(vec2(1.,-1.))+q(vec2(-1.,1.))+q(vec2(1.,1.)))*.125+(q(vec2(-1.8,0.))+q(vec2(1.8,0.))+q(vec2(0.,-1.8))+q(vec2(0.,1.8)))*.0625,1.);}`, { t: { value: null }, uPx: { value: new THREE.Vector2() }, uErst: { value: 0 } });
  const mAuf = mat(`uniform sampler2D t;uniform vec2 uPx;void main(){vec3 c=texture2D(t,vUv).rgb*.25;for(int i=0;i<4;i++){float a=float(i)*1.5708;c+=texture2D(t,vUv+vec2(cos(a),sin(a))*uPx*1.4).rgb*.125+texture2D(t,vUv+vec2(cos(a+.785),sin(a+.785))*uPx*1.4).rgb*.0625;}gl_FragColor=vec4(c*.85,1.);}`, { t: { value: null }, uPx: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
  // Lichtstrahlen in einem Drittel der Auflösung, danach geglättet
  const sr = [RT(), RT()], V3 = () => new THREE.Vector3(), mSt = mat(STRAHL.frag, { tT: { value: null }, tS: { value: null }, uPi: { value: null }, uCw: { value: null }, uSM: { value: new THREE.Matrix4() }, uCam: { value: V3() }, uSo: { value: V3() }, uSf: { value: V3() }, uSpP: { value: V3() }, uSpD: { value: V3() }, uL: { value: [V3(), V3(), V3()] }, uLf: { value: [V3(), V3(), V3()] }, uD: { value: .004 }, uB: { value: 0 }, uSpI: { value: 0 }, uWeit: { value: 60 } }, { defines: { N: 12 } }), mWe = mat(STRAHL.weich, { t: { value: null }, uPx: { value: new THREE.Vector2() } }), spb = spiegelbild(renderer), licht = { sun: null }, ebene = { y: null, weit: 80, vor: null, nach: null };
  const U = { ...FARBE.uniforms(), tV: { value: sr[1].texture }, uV: { value: 0 }, t: { value: null }, tA: { value: ao.texture }, tB: { value: kette[0].texture }, uAO: { value: 1 }, uB: { value: .1 }, uBel: { value: .5 }, uSat: { value: 1 }, uPxA: { value: new THREE.Vector2() }, uHitze: { value: 0 }, uZeit: { value: 0 }, uTon: { value: new THREE.Vector3(1, 1, 1) } };
  const mEnd = mat(FARBE.glsl + `uniform sampler2D t,tA,tB,tV;uniform float uV;uniform float uAO,uB,uBel,uSat,uHitze,uZeit;uniform vec2 uPxA;uniform vec3 uTon;
    vec3 aces(vec3 v){v/=.6;v=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
    void main(){vec2 u=vUv;if(uHitze>.001)u+=vec2(sin(u.y*70.+uZeit*9.),cos(u.x*60.+uZeit*7.))*.0016*uHitze;
      vec3 c=texture2D(t,u).rgb;
      if(uAO>.01){float o=0.;for(int y=0;y<4;y++)for(int x=0;x<4;x++)o+=texture2D(tA,u+(vec2(float(x),float(y))-1.5)*uPxA).r;o=mix(1.,o/16.,uAO);float l=dot(c,vec3(.3,.6,.1));c*=mix(o,1.,smoothstep(1.5,5.,l));}
      c+=texture2D(tV,u).rgb*uV+texture2D(tB,u).rgb*uB;c*=uBel*uTon;c=aces(c);
      float g=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(g),c,uSat);
      c=mix(c,c*c*(3.-2.*c),.1);vec2 q=vUv-.5;c*=1.-dot(q,q)*.22;
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
      c=farbe(c);
      c+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.;gl_FragColor=vec4(c,1.);}`, U);
  function groesse() {
    renderer.getDrawingBufferSize(px); const w = px.x, h = px.y;
    if (!bild || samples !== E.kanten) { bild?.dispose(); bild?.depthTexture?.dispose(); samples = E.kanten; bild = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); } else bild.setSize(w, h);
    for (const r of sr) r.setSize(Math.max(2, w / 3 | 0), Math.max(2, h / 3 | 0)); if (E.spiegel) spb.groesse(w * E.spiegel, h * E.spiegel);
    ao.setSize(w >> 1 || 1, h >> 1 || 1); kette.forEach((k, i) => k.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)));
  }
  function rendern(scene, camera) {
    if (E.spiegel && ebene.y != null && SPIEGEL.uSpAn.value > .001) { ebene.vor?.(); spb.malen(scene, camera, ebene.y, ebene.weit); ebene.nach?.(); } else SPIEGEL.uSpAn.value = 0;
    renderer.setRenderTarget(bild); renderer.render(scene, camera);
    const rufe = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    if (E.ecken) { mAO.uniforms.tT.value = bild.depthTexture; mAO.uniforms.uP.value.copy(camera.projectionMatrix); mAO.uniforms.uPi.value.copy(camera.projectionMatrixInverse); mAO.uniforms.uPx.value.set(1 / bild.width, 1 / bild.height); zeichne(mAO, ao); }
    const sk = licht.sun?.shadow; U.uV.value = E.strahlen && E.schatten && sk?.map?.depthTexture ? 1 : 0;
    if (U.uV.value) { const u = mSt.uniforms; if (mSt.defines.N !== E.strahlen) { mSt.defines.N = E.strahlen; mSt.needsUpdate = true; } u.tT.value = bild.depthTexture; u.tS.value = sk.map.depthTexture; u.uPi.value = camera.projectionMatrixInverse; u.uCw.value = camera.matrixWorld; u.uCam.value.setFromMatrixPosition(camera.matrixWorld); u.uSM.value.copy(sk.matrix); u.uWeit.value = E.schattenweite * 1.35; zeichne(mSt, sr[0]); mWe.uniforms.t.value = sr[0].texture; mWe.uniforms.uPx.value.set(1 / sr[0].width, 1 / sr[0].height); zeichne(mWe, sr[1]); }
    if (E.leuchten) {
      let q = bild; for (const [i, k] of kette.entries()) { mAb.uniforms.t.value = q.texture; mAb.uniforms.uErst.value = i ? 0 : 1; mAb.uniforms.uPx.value.set(1 / q.width, 1 / q.height); zeichne(mAb, k); q = k; }
      const ac = renderer.autoClear; renderer.autoClear = false; for (let i = kette.length - 1; i > 0; i--) { mAuf.uniforms.t.value = kette[i].texture; mAuf.uniforms.uPx.value.set(1 / kette[i].width, 1 / kette[i].height); zeichne(mAuf, kette[i - 1]); } renderer.autoClear = ac;
    }
    U.t.value = bild.texture; U.uAO.value = E.ecken ? U.uAO.innen ? .4 : 1 : 0; U.uB.value = E.leuchten ? .17 : 0; U.uSat.value = 1.06 * E.farbe; U.uPxA.value.set(1 / ao.width, 1 / ao.height); zeichne(mEnd, null); return rufe;
  }
  // Alle Materialien vorab übersetzen, damit beim ersten Hinsehen nichts stockt
  const vorbereiten = async (scene, camera) => { if (!bild) groesse(); renderer.setRenderTarget(bild); const w = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null); await Promise.race([w, new Promise(r => setTimeout(r, 25000))]); };
  return { rendern, groesse, U, vorbereiten, ST: mSt.uniforms, licht, ebene };
}

// ---------- Himmel, Sonne, Wetter ----------
const ZEITEN = { morgen: 6.7, vormittag: 10, abend: 19.45, nacht: 22.5 };
const WETTER = { klar: { wolken: .4, dichte: .4, sonne: 1, nebel: 1, regen: 0, wind: .8, grau: 0 }, wolkig: { wolken: .72, dichte: .75, sonne: .55, nebel: .8, regen: 0, wind: 1.6, grau: .45 }, regen: { wolken: 1, dichte: 1, sonne: .16, nebel: .32, regen: 1, wind: 2.6, grau: .95 }, nebel: { wolken: .8, dichte: .8, sonne: .3, nebel: .055, regen: 0, wind: .3, grau: .85 } };
const weich = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function grafik({ scene, camera, renderer, E, klangRegen }) {
  const P = pipeline(renderer, E), sky = new Sky(); sky.scale.setScalar(8000); scene.add(sky); const u = sky.material.uniforms; u.rayleigh.value = 1.1; u.mieDirectionalG.value = .8;
  const s2 = new THREE.Scene(), sk = new Sky(); sk.scale.setScalar(1000); s2.add(sk); const pm = new THREE.PMREMGenerator(renderer); let env = null; const v = sk.material.uniforms; v.rayleigh.value = 1.1; v.mieDirectionalG.value = .8; v.showSunDisc.value = 0;
  scene.fog = new THREE.Fog(0xbcd0e2, 260, 2600);
  const sun = new THREE.DirectionalLight(0xfff0d8, 4.2); sun.castShadow = true; sun.shadow.bias = -.0004; sun.shadow.normalBias = .06; scene.add(sun, sun.target); renderer.shadowMap.autoUpdate = false;
  P.licht.sun = sun;
  const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x8a7a60, .55); scene.add(hemi);
  // Feste Zahl an Lichtern: sie wandern dorthin, wo sie gebraucht werden (neue Lichter würden das Bild anhalten)
  const lampen = [0, 1].map(() => { const l = new THREE.PointLight(0xffc37a, 0, 26, 1.7); scene.add(l); return l; }), feuerlicht = new THREE.PointLight(0xff7a22, 0, 45, 1.6), spot = new THREE.SpotLight(0xfff2d8, 0, 60, .55, .6, 1.4); scene.add(feuerlicht, spot, spot.target);
  // Sterne und Mond
  const st = new Float32Array(1400 * 3); for (let i = 0; i < 1400; i++) { const a = i * 2.39996, y = ((i * .618034) % 1) ** .8, r = Math.sqrt(1 - y * y); st.set([Math.cos(a * 1.7 + i) * r * 7000, (y * .97 + .03) * 7000, Math.sin(a * 1.7 + i) * r * 7000], i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(st, 3)); const sterne = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); sterne.frustumCulled = false; scene.add(sterne);
  // Nachthimmel: dunkles Blau statt Schwarz, zum Horizont heller
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(6900, 24, 12), new THREE.ShaderMaterial({ uniforms: { a: { value: 0 } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying float h;void main(){gl_FragColor=vec4(mix(vec3(.05,.075,.13),vec3(.008,.016,.045),smoothstep(-.02,.55,h))*a,1.);}' })); kuppel.frustumCulled = false; kuppel.renderOrder = -1; scene.add(kuppel);
  const mond = new THREE.Mesh(new THREE.CircleGeometry(120, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 1.75, 1.9), fog: false, transparent: true })); scene.add(mond);
  // Regen: kurze Striche in einem Kasten um die Kamera
  const RN = 1500, rp = new Float32Array(RN * 6), rs = Array.from({ length: RN }, () => [Math.random() * 40, Math.random() * 18, Math.random() * 40, 15 + Math.random() * 6]), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); const regen = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xc9d8e6, transparent: true, opacity: .33, depthWrite: false })); regen.frustumCulled = false; regen.visible = false; scene.add(regen);
  const dir = new THREE.Vector3(), licht = new THREE.Vector3(), W = { ...WETTER.klar }, c1 = new THREE.Color(), c2 = new THREE.Color(); let std = ZEITEN[E.tageszeit] ?? 10, envEl = 9, envG = 9, wT = 0, wIst = 'klar', takt = 0, bel = .5, auto = 1, langsam = 0, schnell = 0;
  let zwang = null, vorher = 10; const erzwinge = h => { if (h != null && zwang == null) vorher = std; if (h == null && zwang == null) return; zwang = h; std = h ?? (E.tageszeit === 'lauf' ? vorher : ZEITEN[E.tageszeit]); himmel(0, true); }; // Aufträge, die nachts spielen
  const soll = () => E.wetter === 'wechsel' ? wIst : E.wetter;
  function anwenden() {
    if (E.tageszeit !== 'lauf') std = ZEITEN[E.tageszeit]; if (zwang != null) std = zwang; renderer.shadowMap.enabled = E.schatten > 0; sun.castShadow = E.schatten > 0;
    if (E.schatten && sun.shadow.mapSize.x !== E.schatten) { sun.shadow.mapSize.setScalar(E.schatten); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    const r = E.schattenweite; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); sun.shadow.camera.updateProjectionMatrix(); camera.fov = E.sichtfeld; if (!E.auto) auto = 1; groesse();
    const K = scene.userData; for (const g of K.gras || []) { g.count = Math.round(g.voll * E.gras); }
  }
  function groesse() { renderer.setPixelRatio(E.skala * auto); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); P.groesse(); }
  function himmel(dt, sofort) {
    if (E.tageszeit === 'lauf' && zwang == null) std = (std + dt / 60) % 24; // eine Spielstunde pro Minute
    if (E.wetter === 'wechsel') { wT -= dt; if (wT < 0) { wT = 100 + Math.random() * 140; const a = ['klar', 'klar', 'wolkig', 'regen', 'nebel'].filter(x => x !== wIst); wIst = a[Math.random() * a.length | 0]; } }
    const Z = WETTER[soll()] || WETTER.klar, k = sofort ? 1 : Math.min(1, dt * .25); for (const q in Z) W[q] += (Z[q] - W[q]) * k;
    const a = (std - 5.5) / 15 * Math.PI, hoch = std > 5 && std < 21 ? Math.sin(a) * 1.05 : -.35; dir.set(Math.cos(a), hoch, .62).normalize(); const el = dir.y, tag = weich(-.06, .22, el), nacht = 1 - weich(-.05, .1, el);
    for (const q of [u, v]) { q.sunPosition.value.copy(dir); q.mieCoefficient.value = .006 + W.grau * .012; q.cloudCoverage.value = W.wolken; q.cloudDensity.value = W.dichte; } u.showSunDisc.value = W.sonne > .5 ? 1 : 0; u.time.value += dt * (1 + W.wind);
    const tief = 1 - weich(.05, .42, el); if (el > 0) { sun.color.setRGB(1, .93 - tief * .4, .82 - tief * .6); sun.intensity = 3.7 * weich(0, .16, el) * W.sonne; licht.copy(dir); if (licht.y < .16) { licht.y = .16; licht.normalize(); } } else { sun.color.setRGB(.55, .7, 1); sun.intensity = .55 * weich(0, -.12, el) * (.4 + W.sonne * .6); licht.set(-.45, .7, .5).normalize(); }
    hemi.color.setRGB(.62 + .25 * tag, .76 + .15 * tag, 1); hemi.intensity = .62 + tag * (.62 + W.grau * .56); scene.environmentIntensity = .02 + tag * .16;
    const grau = c2.setRGB(.55, .58, .61).multiplyScalar(.09 + tag * .75); c1.setRGB(.5, .63, .76).lerp(c2.clone().setRGB(.86, .55, .36), tief * tag * .75).multiplyScalar(.02 + tag * .98); scene.fog.color.copy(c1).lerp(grau, W.grau);
    scene.fog.far = Math.max(60, E.sicht * W.nebel) * (1 + Math.min(1.8, (W.flughoehe || 0) / 130)); scene.fog.near = scene.fog.far * (W.nebel < .2 ? .02 : .1);
    bel = .5 * (1 + nacht * .75) * (1 + W.grau * .12); P.U.uBel.value = bel * E.helligkeit; P.U.uTon.value.set(1 - nacht * .1, 1, 1 + nacht * .12);
    FARBE.setze(P.U, E.stimmung, tief, nacht, W.grau); { const q = P.ST; q.uSo.value.copy(licht); q.uSf.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity); q.uD.value = .0022 + tief * .0045 * (1 - nacht) + (1 - Math.min(1, W.nebel)) * .012 + W.grau * .001; }
    UMWELT.nacht.value = Math.max(nacht, W.grau > .9 ? .25 : 0); UMWELT.wind.value = W.wind; UMWELT.nass.value += (W.regen - UMWELT.nass.value) * (sofort ? 1 : Math.min(1, dt * .12));
    sterne.material.opacity = nacht * (1 - W.grau); sterne.visible = nacht > .02; kuppel.visible = nacht > .02; kuppel.material.uniforms.a.value = nacht; mond.visible = nacht > .02; mond.material.opacity = nacht * (1 - W.grau * .9); regen.visible = W.regen > .05; regen.material.opacity = .33 * W.regen * (.35 + tag * .65);
    if (Math.abs(el - envEl) > .045 || Math.abs(W.grau - envG) > .12 || sofort) { envEl = el; envG = W.grau; const alt = env; env = pm.fromScene(s2, 0, .1, 2000); scene.environment = env.texture; alt?.dispose(); }
    return nacht;
  }
  let nachtIst = 0, klein = [], kleinT = 0;
  function tick(dt, S, ziel, w) {
    nachtIst = himmel(dt, false); UMWELT.zeit.value += dt; P.U.uZeit.value += dt; sky.position.copy(camera.position); sterne.position.copy(camera.position); kuppel.position.copy(camera.position); mond.position.copy(camera.position).addScaledVector(licht, 6500); mond.lookAt(camera.position);
    const tx = E.schattenweite * 2 / (E.schatten || 1024) * 8; sun.target.position.set(Math.round(ziel[0] / tx) * tx, ziel[1], Math.round(ziel[2] / tx) * tx); sun.position.copy(sun.target.position).addScaledVector(licht, 200); renderer.shadowMap.needsUpdate = E.stufe === 'ultra' || !(takt++ % 2);
    // Die zwei nächsten Laternen leuchten wirklich, die übrigen glühen nur
    const nah = w.lampen.map(l => [(l[0] - ziel[0]) ** 2 + (l[2] - ziel[2]) ** 2, l]).sort((a, b) => a[0] - b[0]); lampen.forEach((l, i) => { const q = nah[i]; if (q) l.position.set(q[1][0], q[1][1] + 4.1, q[1][2]); l.intensity = UMWELT.nacht.value > .3 && q ? 170 * UMWELT.nacht.value : 0; });
    if (S.auto) { const g = S.auto, x = Math.sin(g.rotation.y), z = Math.cos(g.rotation.y); spot.position.set(g.position.x + x * 1.8, g.position.y + 1, g.position.z + z * 1.8); spot.target.position.set(g.position.x + x * 14, g.position.y - .2, g.position.z + z * 14); spot.intensity = 260 * UMWELT.nacht.value; } else spot.intensity = 0;
    if (regen.visible) { const c = camera.position; for (let i = 0; i < RN; i++) { const q = rs[i]; q[1] -= q[3] * dt; if (q[1] < 0) { q[1] += 18; q[0] = Math.random() * 40; q[2] = Math.random() * 40; } const x = c.x - 20 + ((q[0] - c.x) % 40 + 40) % 40, z = c.z - 20 + ((q[2] - c.z) % 40 + 40) % 40, y = c.y - 7 + q[1]; rp.set([x, y, z, x + .06, y + .5, z], i * 6); } rg.attributes.position.needsUpdate = true; }
    klangRegen?.(W.regen);
    // Kleinteile nach Größe und Abstand ausblenden (Ebene statt visible, damit das Spiel sie weiter selbst schalten kann)
    if (kleinT-- <= 0) { kleinT = 600; klein = []; scene.traverse(m => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.frustumCulled === false || m === sky || m === mond || !m.geometry.attributes.position) return; if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const r = m.geometry.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis(); if (r < 14) klein.push([m, Math.max(70, r * 130) ** 2]); }); }
    { const c = camera.position, n = klein.length; for (let i = kleinT % 4; i < n; i += 4) { const [m, d2] = klein[i], s = m.geometry.boundingSphere?.center, e = m.matrixWorld.elements; if (!s) continue; const x = e[0] * s.x + e[4] * s.y + e[8] * s.z + e[12] - c.x, z = e[2] * s.x + e[6] * s.y + e[10] * s.z + e[14] - c.z; m.layers.mask = x * x + z * z < d2 * E.details ? 1 : 0; } }
    for (const g of w.world.grassTiles || []) g.visible = E.gras > 0 && g.boundingSphere.center.distanceTo(camera.position) < E.grasweite; for (const m of w.kacheln) { if (m.teil) continue; const d = m.boundingSphere.center.distanceTo(camera.position); m.visible = d < m.weit * E.details + (m.rand || 60) && d >= (m.ab ? m.ab * E.details + 60 : 0); if (m.teile) { const gross = d > 420 * E.details + 170; m.visible &&= gross; for (const q of m.teile) { const e = gross ? 0 : q.boundingSphere.center.distanceTo(camera.position); q.visible = !gross && e < q.weit * E.details + 60 && e >= q.ab * E.details + 60; } } }
  }
  // Werte für Lichtstrahlen und Spiegel, nachdem alle Lampen stehen. y: Höhe der Spiegelebene oder null
  let spZiel = 0; const effekte = (dt, boden, sp) => { const q = P.ST; q.uB.value = boden; [...lampen, feuerlicht].forEach((l, i) => { q.uL.value[i].copy(l.position); q.uLf.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity); }); q.uSpP.value.copy(spot.position); q.uSpD.value.copy(spot.target.position).sub(spot.position).normalize(); q.uSpI.value = spot.intensity;
    const e = P.ebene; if (sp) { if (e.y == null || Math.abs(e.y - sp.y) > 1.5) { e.y = sp.y; spZiel = 0; } else e.y += (sp.y - e.y) * Math.min(1, dt * 6); e.weit = sp.weit; SPIEGEL.uSpH.value = sp.hoch; spZiel += (sp.an - spZiel) * Math.min(1, dt * 4); } else spZiel = Math.max(0, spZiel - dt * 3); SPIEGEL.uSpAn.value = E.spiegel ? spZiel : 0; };
  // Auflösung in kleinen Stufen senken, wenn die Bildrate einbricht
  function messen(fps) { if (!E.auto) return; const z = E.bildrate === 30 ? 26 : 40; if (fps < z) { langsam++; schnell = 0; } else if (fps > z + 14) { schnell++; langsam = 0; } else langsam = schnell = 0; if (langsam >= 2 && auto > .55) { auto = Math.max(.55, auto - .12); langsam = 0; groesse(); } else if (schnell >= 8 && auto < 1) { auto = Math.min(1, auto + .08); schnell = 0; groesse(); } }
  // Zimmerlicht: im Haus übernehmen die beiden Laternenlichter, Regen fällt nur draußen
  const zimmer = (p, drin, kraft = 1) => { P.U.uAO.innen = drin; if (drin) regen.visible = false; if (p) { lampen[0].position.set(...p); lampen[0].intensity = (5 + 9 * UMWELT.nacht.value) * kraft; lampen[1].position.set(p[0], p[1] - .3, p[2]); lampen[1].intensity = 1.5 * kraft; if (kraft > 1) lampen[1].position.z += 7; } };
  return { erzwinge, ebene: P.ebene, effekte, zimmer, tick, anwenden, groesse, messen, himmel, feuerlicht, sun, get rendern() { return P.rendern; }, vorbereiten: () => P.vorbereiten(scene, camera), hitze: x => P.U.uHitze.value = x, get nacht() { return nachtIst; }, get wetter() { return W; }, get stunde() { return std; }, set stunde(v) { std = v; }, get himmelArt() { return soll(); }, get auto() { return auto; } };
}
