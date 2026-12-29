// Beutezüge: Raffkes Leute klauen etwas und fahren wirklich damit weg. Man kann sie unterwegs stellen oder das Diebesgut am Versteck zurückerobern, dann gibt es Sterne.
// Arten melden sich mit BE.ART[name] = daten => ({ g, titel, was, heim, gut, zurueck })
import { person, AUTOS } from './figuren.js';
import { geht, spaeter, rolle, platzVor, abfangen } from './abgang.js';
const ORTE = [['Altes Gipswerk', [560, -1290]], ['Obstwiese am Mähdelweg', [1727, -2357]], ['Bahnhof Altingen', [262, -312]], ['Holzplatz Kayher Sattel', [2478, -2348]]], WER = ['Business_Male_04', 'Male_Adult_16', 'Business_Male_01'];
export function beute({ scene, W, S, klang, toast, KA, IM, FA, WG, VK, autos, hud }) {
  const ART = {}, d2 = (x, z) => Math.hypot(S.x - x, S.z - z), raus = g => { const i = autos.indexOf(g); if (i >= 0) autos.splice(i, 1); }; let F = null; const REIHE = [];
  const merke = () => { IM.Z.beute = [F, ...REIHE].filter(f => f && f.art !== 'laster' && f.ph !== 3).map(f => ({ art: f.art, daten: f.daten })); KA.sichern(); };
  function fahrer(g, an) { if (g.dieb) { g.dieb.removeFromParent(); g.dieb = null; } if (!an || AUTOS[g.typ].offen) return; const e = AUTOS[g.typ].ego; if (!e) return; const p = g.dieb = person({ wer: WER[0] }); p.sit = p.lenkt = true; p.position.set(e[0], e[1] - 1.32, e[2] - .1); g.add(p); p.animate(.1, 0); }
  function raub(art, daten = {}, sofort) {
    if (F) { if (art === 'laster' || art === 'auto' || REIHE.length > 2) return false; REIHE.push({ art, daten }); merke(); return true; } const f = ART[art]?.(daten); if (!f || !f.g) return false; const g = f.g, p = g.position; F = Object.assign(f, { art, daten, wer: [], zeit: 0, fang: 0, wach: true });
    const L = ORTE.map(o => [o, Math.hypot(o[1][0] - p.x, o[1][1] - p.z)]).filter(o => o[1] > 260 && (!sofort || d2(...o[0][1]) > 160)).sort((a, b) => a[1] - b[1]), [n, z] = (L[Math.random() * Math.min(3, L.length) | 0] || [ORTE[0]])[0]; F.name = n; F.zielort = z; g.besetzt = false; g.v = 0;
    if (sofort) { const q = WG.nah(...z), B = WG.bahn(WG.route(p.x, p.z, q[0], q[1])); rolle(g, B, { s: B.L - 6, v: 0, o: 2.2 }, .01, 0, 2.2); const [x, zz] = [B.ort(B.L - 6)[0], B.ort(B.L - 6)[1]]; g.position.set(x, W.groundH(x, zz), zz); stehe(); } else los(); klang.spiel('alarm', { v: .4 }); toast(`Raffkes Leute klauen ${F.was}!${sofort ? ' Versteck: ' + n : ' Schnapp sie dir, bevor sie im Versteck sind.'}`); merke(); hud(); return true;
  }
  function los() { const g = F.g, p = g.position; raus(g); fahrer(g, true); F.ph = 0; F.fang = 0; F.B = WG.bahn(WG.route(p.x, p.z, ...F.zielort)); F.st = { s: Math.min(F.B.stelle(p.x, p.z)[0], F.B.L - 8), v: 0, o: 0 }; F.steht = 0; F.vorbei = 0; }
  function stehe() { const g = F.g; F.ph = 1; F.zeit = 0; fahrer(g, false); g.v = 0; g.visible = true; g.home = [g.position.x, g.position.z, g.rotation.y]; F.pos = [g.position.x, g.position.z]; if (!autos.includes(g)) autos.push(g); hud(); }
  const waechterWeg = v => { F.wer.forEach(p => geht(p, { v })); F.wer = []; };
  // Verfolger haben gewonnen: Sie fahren mit der Beute wieder los
  function verloren() { if (!F || F.ph !== 2) return false; const g = F.g; if (S.auto === g) { g.besetzt = false; S.auto = null; const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); [S.x, S.z] = W.freeNear(g.position.x + c * 2.6, g.position.z - s * 2.6, .4); S.y = W.groundH(S.x, S.z); S.vy = 0; g.wagen?.ego?.(false); klang.stille('ich'); } F.wach = true; los(); toast('Sie haben sich die Beute zurückgeholt und fahren weg. Hinterher!'); hud(); return true; }
  function fertig() { const f = F; f.ph = 3; if (FA.stern && FA.wer === 'raffke') FA.ende(); KA.zaehle('verteidigt'); f.gut?.(); merke(); hud(); }
  function tick(dt) {
    if (!F) { if (!S.playing) return; if (REIHE.length) { const n = REIHE.shift(); raub(n.art, n.daten, n.sofort); } return; } const g = F.g, p = g.position, d = d2(p.x, p.z);
    if (F.ph === 0) {
      let f = platzVor(g, [...VK.alle(), ...autos]); if (f < 1) { F.steht += dt; if (F.steht > 7 && d > 12) F.vorbei = 5; } else F.steht = 0; if ((F.vorbei -= dt) > 0) f = 99; const rest = F.B.L - 6 - F.st.s; if (S.playing) rolle(g, F.B, F.st, dt, Math.min(rest < 25 ? 2 + rest * .35 : 13.5, F.B.kurve(F.st.s), Math.max(0, f * .8)), rest < 30 ? 2.4 : 1.3); if (g.dieb) g.dieb.visible = d < 90;
      F.fang = S.y > -2 && !S.fliegt && (S.auto ? d < 9.5 : d < 5.5 && f < 2.5) ? F.fang + dt : Math.max(0, F.fang - dt * .5); if (F.fang > 3) { F.wach = false; stehe(); const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); for (const k of [-1, 1]) { const q = person({ wer: WER[k + 1] }), [x, z] = W.freeNear(p.x + c * k * 1.9, p.z - s * k * 1.9, .4); q.position.set(x, W.groundH(x, z), z); scene.add(q); geht(q, { v: 5.5 }); } klang.spiel('tuer', { v: .7 }); toast('Gestellt! Die Diebe hauen ab. Hol dir dein Eigentum (F).'); }
      else if (rest <= .3) { stehe(); toast(`Die Diebe sind im Versteck: ${F.name}`); }
    } else if (F.ph === 1) {
      F.zeit += dt; if (F.wach) { if (d < 130 && !F.wer.length) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, [x, z] = W.freeNear(p.x + Math.cos(a) * 4.6, p.z + Math.sin(a) * 4.6, .4), q = person({ wer: WER[i % 3] }); q.position.set(x, W.groundH(x, z), z); q.rotation.y = a; q.art = i % 3 ? null : 'red'; scene.add(q); F.wer.push(q); } if (d > 170 && F.wer.length) { F.wer.forEach(q => scene.remove(q)); F.wer = []; } for (const q of F.wer) { if (d < 22) q.rotation.y = Math.atan2(S.x - q.position.x, S.z - q.position.z); q.animate(dt, 0); } }
      if (S.auto === g) { F.ph = 2; F.flucht = 7; F.seit = 0; FA.setze(F.wach ? 3 : 1, `Du hast ${F.was} zurück! Jetzt jagen dich Raffkes Leute.`, 'raffke'); hud(); }
    } else if (F.ph === 2) {
      F.seit += dt; if (F.flucht > 0 && F.wer.length) { F.flucht -= dt; for (const q of F.wer) { const a = Math.atan2(S.x - q.position.x, S.z - q.position.z), n = { x: q.position.x + Math.sin(a) * 6 * dt, z: q.position.z + Math.cos(a) * 6 * dt }; if (d2(q.position.x, q.position.z) > 3.6) { W.collide(n, .3, true); q.position.set(n.x, W.groundH(n.x, n.z), n.z); } q.rotation.y = a; q.animate(dt, 6); } if (F.flucht <= 0) waechterWeg(2.2); }
      const h = F.heim?.(); if (S.auto === g && (h ? d2(...h.pos) < 16 && Math.abs(g.v) < 3 : F.seit > 3 && !FA.stern)) fertig();
    } else if (S.auto !== g || !F.zurueck) { const f = F; f.wer.forEach(q => geht(q)); F = null; if (f.zurueck) { raus(g); f.zurueck(g); } else if (!g.besitz) { spaeter(g, () => { raus(g); scene.remove(g); }, 150); } merke(); hud(); }
  }
  // Nach dem Neuladen liegt die Beute schon im Versteck
  function laden() { for (const b of IM.Z.beute || []) REIHE.push({ ...b, sofort: true }); }
  const an = () => F && (F.ph === 0 || F.ph === 2 || F.ph === 1 && F.zeit < 300);
  return { ART, raub, tick, verloren, laden, get F() { return F; }, REIHE, get extra() { return F?.ph === 0 && F.g.visible ? [F.g] : []; }, erinnern: () => { if (F) F.zeit = 0; },
    titel: () => an() ? F.titel : '', text: () => !an() ? '' : F.ph === 0 ? F.fang > .1 ? `Bleib dran! ${'▮'.repeat(F.fang * 4 | 0)}${'▯'.repeat(12 - (F.fang * 4 | 0))}` : `Verfolg die Diebe und bleib dicht an ihnen dran` : F.ph === 1 ? F.wach ? `Hol dir ${F.was} zurück. Das gibt Sterne!` : `Steig ein und hol dir ${F.was}` : S.auto !== F.g ? 'Steig wieder ein' : F.heim ? `Bring ${F.was} zu: ${F.heim().name}` : 'Häng Raffkes Leute ab',
    ziel: () => { if (!an()) return null; const p = F.g.position; return F.ph === 2 && S.auto === F.g ? F.heim?.() || null : { name: F.titel, pos: [p.x, p.z] }; } };
}
// Was geklaut werden kann, außer dem Holzlaster (der steht in trupp.js)
export function beuteArten(BE, { scene, W, S, KA, IM, WG, FA, autos, auto, toast, klang, hud, euro }) {
  const wagen = p => { const nah = abfangen('eklasse'); if (nah) return nah; const n = WG.nah(...p), g = auto('bulli', '#1b1d20'); g.position.set(n ? n[0] : p[0], 0, n ? n[1] : p[1]); g.position.y = W.groundH(g.position.x, g.position.z); if (n) { const A = WG.N[n[2]], B = WG.N[n[3]]; g.rotation.y = Math.atan2(B[0] - A[0], B[1] - A[1]); } scene.add(g); return g; };
  const biz = id => { const o = IM.ORT.find(o => o.q.id === id), q = IM.GESCHAEFTE.find(q => q.id === id); return { q, heim: () => ({ name: q.name, pos: o.tuer || q.pos }) }; };
  BE.ART.kasse = d => { const { q, heim } = biz(d.id); return { g: wagen(heim().pos), titel: 'Geklaute Kasse', was: `die Kasse (${euro(d.n)})`, heim, gut: () => IM.lohn(d.n + 200, `Kasse zurück: ${q.name}. Mit Finderlohn ${euro(d.n + 200)}`) }; };
  BE.ART.ware = d => { const { q, heim } = biz(d.id); return { g: wagen([S.x, S.z]), titel: 'Geklaute Ware', was: q.ware, heim, gut: () => { const b = IM.Z.b[d.id]; if (b) b.lager = 1; KA.zaehle('lieferungen'); IM.lohn(Math.round(150 + IM.rate(q)), `${q.ware} doch noch geliefert. Das Lager ist voll.`); } }; };
  BE.ART.geld = d => ({ g: wagen([S.x, S.z]), titel: 'Geklautes Geld', was: `dein Geld (${euro(d.n)})`, gut: () => { S.geld += d.n; klang.spiel('kasse', { v: .8 }); toast(`Du hast deine ${euro(d.n)} zurück!`); KA.sichern(); } });
  BE.ART.auto = d => { const e = (KA.Z.autos || [])[d.i], g = e && autos.find(a => a.besitz === e); return g && { g, titel: 'Geklautes Auto', was: 'dein Auto ' + (AUTOS[g.typ].name || ''), gut: () => toast('Abgehängt! Dein Auto gehört wieder dir.') }; };
  let t = 540; return dt => { if (!S.playing || BE.F || (t -= dt) > 0) return; t = 540 + Math.random() * 480; if (IM.beschaeftigt() || IM.LI || IM.UE || FA.stern) return; const A = (KA.Z.autos || []).map((e, i) => [i, autos.find(a => a.besitz === e)]).filter(([, g]) => g && g !== S.auto && !AUTOS[g.typ].flug && !AUTOS[g.typ].offen && !AUTOS[g.typ].fest && g.typ !== 'traktor' && Math.hypot(g.position.x - S.x, g.position.z - S.z) > 45); if (A.length) BE.raub('auto', { i: A[Math.random() * A.length | 0][0] }); };
}
