// Geräusche: echte Aufnahmen (game/ton, Quellen im Menü) plus erzeugte Klänge (Schritte, Glocke, Martinshorn, Kasse).
export function klang(S) {
  let ac = null, aus, hall, bereit = false; const buf = {}, lauf = {}, zaehl = {};
  const DATEIEN = ['motor', 'feuer', 'brunnen', 'voegel', 'hupe', 'kies', 'platsch1', 'platsch2', 'platsch3', 'tuer'];
  const roh = Promise.all(DATEIEN.map(n => fetch(`ton/${n}.ogg`).then(r => r.ok ? r.arrayBuffer() : null).then(b => [n, b]).catch(() => [n, null])));
  const mach = (sek, f) => { const r = ac.sampleRate, b = ac.createBuffer(1, sek * r | 0, r), d = b.getChannelData(0); let z = {}; for (let i = 0; i < d.length; i++) d[i] = f(i / r, z, i); return b; };
  const rausch = (z, k, w) => (z[k] = (z[k] || 0) + ((Math.random() * 2 - 1) - (z[k] || 0)) * w);
  function erzeugen() {
    // Schritt auf Asphalt: Ferse, dann Abrollen
    for (let i = 0; i < 4; i++) buf['asphalt' + i] = mach(.2, (t, z) => { const h = Math.exp(-t * 95), a = t > .05 ? Math.exp(-(t - .05) * 60) * .45 : 0, tief = rausch(z, 'a', .16 + i * .02), hell = rausch(z, 'b', .55); return tief * h * 1.5 + (hell - tief) * a * .55 + Math.sin(t * 6.28 * (88 + i * 7)) * Math.exp(-t * 70) * .3; });
    for (let i = 0; i < 4; i++) buf['gras' + i] = mach(.28, (t, z) => { const e = Math.sin(Math.min(1, t / .28) * Math.PI) ** 1.5, r = Math.random() * 2 - 1, l = rausch(z, 'a', .35), k = Math.random() < .02 ? r : 0; return ((r - l) * .16 + k * .3 + l * .22) * e; });
    buf.wurf = mach(.28, (t, z) => rausch(z, 'a', .08 + t * 1.1) * Math.sin(Math.min(1, t / .28) * Math.PI) * 1.1);
    // Glocke mit den Teiltönen einer Kirchenglocke (Unterton, Prime, Terz, Quinte, Oktave ...)
    const G = [[.5, .5, .35], [1, .8, .5], [1.2, .75, .8], [1.5, .35, 1], [2, 1, .9], [2.51, .3, 1.7], [3.01, .25, 2.2], [4.17, .16, 3.2], [5.43, .1, 4.6]];
    buf.glocke = mach(6, t => { let s = 0; for (const [m, a, d] of G) s += Math.sin(6.283 * 311 * m * t * 1.0008) * a * Math.exp(-t * d) + Math.sin(6.283 * 311 * m * t) * a * .5 * Math.exp(-t * d * 1.1); return s * .13 * Math.min(1, t * 400); });
    buf.kasse = mach(.9, (t, z) => { const k = t < .06 ? rausch(z, 'a', .5) * Math.exp(-t * 60) : 0, u = t - .09; let s = k * .9; if (u > 0) for (const [f, a] of [[2093, .5], [4190, .3], [5587, .22], [7100, .12]]) s += Math.sin(6.283 * f * u) * a * Math.exp(-u * 6); if (t > .3) s += rausch(z, 'b', .25) * Math.exp(-(t - .3) * 14) * .5; return s * .5; });
    buf.ladenglocke = mach(1.1, t => { let s = 0; for (const [d, f] of [[0, 2637], [.11, 3136]]) if (t > d) for (const m of [1, 2.76, 5.4]) s += Math.sin(6.283 * f * m * (t - d)) * Math.exp(-(t - d) * 5 * m) / m; return s * .22; });
    buf.papier = mach(.35, (t, z) => (Math.random() * 2 - 1 - rausch(z, 'a', .5)) * .3 * (Math.sin(t * 60) ** 2) * Math.exp(-t * 6));
    buf.biss = mach(.5, (t, z) => { const p = t % .17; return (Math.random() < .25 ? Math.random() * 2 - 1 : rausch(z, 'a', .4)) * Math.exp(-p * 38) * .6; });
    buf.klirr = mach(.3, t => Math.sin(6.283 * 150 * t) * Math.exp(-t * 9) * .5 * (Math.sin(6.283 * 23 * t) > 0 ? 1 : .3));
    buf.gut = mach(1.3, t => { let s = 0; [523.3, 659.3, 784, 1046.5].forEach((f, i) => { const u = t - i * .1; if (u > 0) s += (Math.sin(6.283 * f * u) + .3 * Math.sin(6.283 * f * 2 * u)) * Math.exp(-u * 4.2) * Math.min(1, u * 200); }); return s * .16; });
    buf.bremse = mach(.6, (t, z) => (Math.sin(6.283 * (880 + 40 * Math.sin(t * 90)) * t) * .25 + rausch(z, 'a', .6) * .5) * Math.exp(-t * 3.5) * Math.min(1, t * 30));
    buf.flattern = mach(1.4, (t, z) => (Math.random() * 2 - 1 - rausch(z, 'a', .4)) * .5 * Math.max(0, Math.sin(t * 95 + Math.sin(t * 31) * 2)) ** 3 * Math.exp(-t * 2.2) * Math.min(1, t * 30));
    buf.feder = mach(.5, t => Math.sin(6.283 * (95 + 70 * Math.exp(-t * 9)) * t) * Math.exp(-t * 7) * .6 + Math.sin(6.283 * 640 * t) * Math.exp(-t * 22) * .08);
    // Tierlaute: Grundton mit Obertönen, geformt wie Lippen und Kehle
    const laut_ = (sek, f0, rau, vib, huelle) => mach(sek, (t, z) => { z.p = (z.p || 0) + f0(t) * (1 + Math.sin(t * vib) * .03) / ac.sampleRate; let s = 0; for (let k = 1; k < 14; k++) s += Math.sin(6.283 * z.p * k) / k * (1 + 1.6 * Math.exp(-(((f0(t) * k - 620) / 260) ** 2))); return (s * (1 - rau) + (Math.random() * 2 - 1) * rau) * huelle(t) * .22; });
    buf.muh = laut_(1.7, t => 105 + 45 * Math.sin(Math.min(1, t / 1.5) * Math.PI), .05, 30, t => Math.min(1, t * 6) * Math.min(1, (1.7 - t) * 3));
    buf.maeh = laut_(.9, t => 330 - t * 60, .1, 0, t => Math.min(1, t * 14) * Math.min(1, (.9 - t) * 5) * (.6 + .4 * Math.sin(t * 62)));
    buf.hahn = laut_(1.8, t => t < .22 ? 420 : t < .3 ? 380 : t < .5 ? 560 : t < .58 ? 480 : t < 1.2 ? 720 + 60 * Math.sin((t - .58) * 5) : 720 - (t - 1.2) * 520, .12, 0, t => ((t > .22 && t < .29) || (t > .5 && t < .57) ? .05 : 1) * Math.min(1, t * 20) * Math.min(1, (1.8 - t) * 3));
    buf.rumms = mach(.35, (t, z) => Math.sin(6.283 * 62 * t) * Math.exp(-t * 14) + rausch(z, 'a', .3) * Math.exp(-t * 26));
    buf.hack = mach(.3, (t, z) => (rausch(z, 'a', .5) * 1.5 + Math.sin(6.283 * 190 * t) * .5) * Math.exp(-t * 42) + Math.sin(6.283 * 420 * t) * Math.exp(-t * 60) * .4);
    buf.saege = mach(1, (t, z) => { const u = t * 96 % 1; return ((1 - 2 * u) * .3 + Math.sin(6.283 * 288 * t) * .14 + (Math.random() * 2 - 1 - rausch(z, 'a', .5)) * .16) * (.85 + .15 * Math.sin(6.283 * 12 * t)); });
    buf.knarz = mach(1.8, (t, z) => { z.k = Math.random() < .012 + t * .02 ? 1 : (z.k || 0) * .9; return (z.k * (Math.random() * 2 - 1) * .9 + Math.sin(6.283 * (70 + 60 * t) * t) * .12) * Math.min(1, t * 3); });
    buf.zisch = mach(.7, (t, z) => (Math.random() * 2 - 1 - rausch(z, 'a', .35)) * .32 * Math.min(1, t * 60) * Math.exp(-t * 5.5));
    buf.alarm = mach(2.6, t => { let s = 0; for (let k = 0; k < 4; k++) { const u = t - k * .6; if (u > 0 && u < .55) { const f = k % 2 ? 784 : 988; s += (Math.sin(6.283 * f * u) + .4 * Math.sin(6.283 * f * 3 * u) * Math.exp(-u * 6)) * Math.exp(-u * 3.2) * Math.min(1, u * 300); } } return s * .3; });
    buf.pfeife = mach(.7, (t, z) => (Math.sin(6.283 * (2750 + 130 * Math.sin(6.283 * 34 * t)) * t) * .28 + rausch(z, 'a', .7) * .06) * Math.min(1, t * 40) * (t > .5 ? Math.max(0, 1 - (t - .5) * 6) : 1));
    buf.blitz = mach(.35, (t, z) => (t < .02 ? Math.random() * 2 - 1 : 0) * .6 + Math.sin(6.283 * (3200 + t * 5200) * t) * .08 * Math.exp(-t * 7));
    buf.stern = mach(.8, t => (Math.sin(6.283 * 1318.5 * t) + .5 * Math.sin(6.283 * 2637 * t) + .25 * Math.sin(6.283 * 3951 * t)) * Math.exp(-t * 6) * Math.min(1, t * 300) * .22);
    buf.rang = mach(2.4, t => { let s = 0; [[0, 392], [.16, 523.3], [.32, 659.3], [.48, 784], [.8, 1046.5], [.8, 659.3], [.8, 784]].forEach(([d, f]) => { const u = t - d; if (u > 0) for (const [m, a] of [[1, 1], [2, .45], [3, .25], [4, .1]]) s += Math.sin(6.283 * f * m * u) * a * Math.exp(-u * (d < .8 ? 5 : 1.9)) * Math.min(1, u * 90); }); return s * .12; });
    buf.wind = mach(6, (t, z) => { rausch(z, 'a', .02); return z.a * 2.2 * (.6 + .4 * Math.sin(t / 6 * 6.283)); });
    buf.regen = mach(5, (t, z) => { const h = Math.random() * 2 - 1, l = rausch(z, 'a', .28), k = Math.random() < .004 ? h * .7 : 0; return (h - l) * .07 + l * .22 + k * .35; });
    buf.strahl = mach(3, (t, z) => { const h = Math.random() * 2 - 1, l = rausch(z, 'a', .45); return (h - l) * .16 + l * .42; });
    // Dorf-Echo für Glocke, Hupe und Martinshorn
    hall = ac.createConvolver(); const r = ac.sampleRate, ir = ac.createBuffer(2, r * 1.6, r); for (const c of [0, 1]) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / r * 4.5) * .4; } hall.buffer = ir; const hg = ac.createGain(); hg.gain.value = .22; hall.connect(hg).connect(aus);
  }
  async function start() {
    if (ac) return ac.resume();
    try { ac = new AudioContext(); } catch { return; } aus = ac.createGain(); aus.gain.value = laut; const k = ac.createDynamicsCompressor(); aus.connect(k).connect(ac.destination); erzeugen();
    for (const [n, b] of await roh) if (b) try { buf[n] = await ac.decodeAudioData(b); const d = buf[n].getChannelData(0); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m > .9) for (let i = 0; i < d.length; i++) d[i] *= .9 / m; } catch { }
    bereit = true;
  }
  let laut = +(localStorage.getItem('altingen.ton') ?? .8);
  const ort = (x, z, reich) => { const dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) - S.yaw; return [Math.max(0, 1 - d / reich) ** 2, d < 1 ? 0 : -Math.sin(a) * Math.min(.8, d / 8)]; };
  function spiel(n, { v = 1, r = 1, x, z, reich = 60, echo } = {}) {
    zaehl[n] = (zaehl[n] || 0) + 1; if (!ac || !buf[n]) return; let p = 0; if (x != null) { const [g, q] = ort(x, z, reich); v *= g; p = q; } if (v < .004) return;
    const s = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(); s.buffer = buf[n]; s.playbackRate.value = r; g.gain.value = v; pan.pan.value = p; s.connect(g).connect(pan).connect(aus); if (echo) pan.connect(hall); s.start();
  }
  // Dauergeräusch mit weich geregelter Lautstärke
  function dauer(id, n, v, r = 1, p = 0, tief) {
    if (!ac || !buf[n]) return; let l = lauf[id]; if (!l) { if (v < .003) return; const s = ac.createBufferSource(), g = ac.createGain(), pan = ac.createStereoPanner(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 16000; s.buffer = buf[n]; s.loop = true; g.gain.value = 0; s.connect(f).connect(g).connect(pan).connect(aus); s.start(0, Math.random() * s.buffer.duration); l = lauf[id] = { s, g, pan, f }; }
    const t = ac.currentTime; l.g.gain.setTargetAtTime(v, t, .09); l.s.playbackRate.setTargetAtTime(r, t, .08); l.pan.pan.setTargetAtTime(p, t, .1); if (tief) l.f.frequency.setTargetAtTime(tief, t, .1);
  }
  // Martinshorn: a' und d'' im Wechsel
  let horn = null; const martinshorn = an => { if (!ac || !!horn === an) return; if (an) { const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = .5; g.gain.value = .13; const os = [1, 1.005, 2].map(m => { const o = ac.createOscillator(); o.type = m === 2 ? 'square' : 'sawtooth'; const t0 = ac.currentTime; for (let i = 0; i < 1500; i++) o.frequency.setValueAtTime((i % 2 ? 585 : 440) * m, t0 + i * .72); o.connect(f); o.start(); return o; }); f.connect(g).connect(aus); g.connect(hall); horn = { g, os }; } else { const h = horn; horn = null; h.g.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => h.os.forEach(o => o.stop()), 400); } };
  let nr = 0, weg = 0;
  const schritt = (dt, v, boden) => { if (v < .5) { weg = .5; return; } weg += v * dt; const L = v > 4.5 ? 1.35 : .8; if (weg < L) return; weg = 0; nr = (nr + 1 + (Math.random() * 2 | 0)) % 4; const s = v > 4.5 ? 1.35 : .8, r = .9 + Math.random() * .2; if (boden === 'kies') spiel('kies', { v: .42 * s, r }); else spiel(boden + nr, { v: (boden === 'gras' ? .5 : .42) * s, r }); };
  // Tonlage je Modell: Grundton, Drehzahlanteil, Lautstärke
  const MOTOR_ = { mustang: [.5, .95, .5], mustang67: [.45, .85, .5], aventador: [.85, 1.75, .5], porsche: [.8, 1.6, .46], urus: [.6, 1.05, .42], rs6: [.62, 1.1, .42], bulli: [1.15, .8, .36], ranger: [.7, .7, .38], golf: [.85, 1.15, .36] };
  const MOTOR = { motorrad: [1.15, 1.9, .42], '45er': [1.35, 1.1, .32], pkw: [.95, .85, .3], polizei: [.9, 1.0, .33], feuerwehr: [.55, .6, .5], flieger: [.8, .55, .5], doppeldecker: [.6, .5, .55], heli: [.42, .35, .6], polheli: [.42, .35, .6] };
  const motor = (id, typ, v, gas, nah = 1, p = 0) => { const [a, b, l] = MOTOR[typ] || MOTOR_[typ] || MOTOR.pkw, gang = Math.abs(v) % 7.5 / 7.5, u = Math.abs(v) < .4 ? 0 : .3 + gang * .7; dauer(id, 'motor', nah * l * (gas ? 1 : .62), a + b * u, p, gas ? 7000 : 2600); };
  const aus_ = id => { if (lauf[id]) dauer(id, 'motor', 0); };
  return { start, spiel, dauer, schritt, motor, stille: aus_, martinshorn, ort, zaehl, get bereit() { return bereit; }, get ac() { return ac; }, lautstaerke(v) { laut = v; localStorage.setItem('altingen.ton', v); if (aus) aus.gain.value = v; }, get laut() { return laut; }, pause(an) { if (ac) an ? ac.suspend() : ac.resume(); } };
}
