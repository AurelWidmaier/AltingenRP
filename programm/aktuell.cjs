// Hält das Spiel aktuell: vergleicht beim Start mit dem öffentlichen GitHub-Stand und lädt nur geänderte Dateien.
// Jede Datei liegt unter ihrer Git-Prüfsumme. Umgeschaltet wird erst, wenn alles vollständig und geprüft ist.
const fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const REPO = 'AurelWidmaier/AltingenRP', ZWEIG = 'main', KOPF = { 'User-Agent': 'altingen-spiel', Accept: 'application/vnd.github+json' };
const pruefsumme = b => createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
const lies = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
module.exports = { pruefsumme, aktuell({ spiel, stand, ordner, hole }) {
  const merk = path.join(ordner, 'stand.json'), lager = path.join(ordner, 'dateien'), fest = lies(stand) || { commit: '', zeit: 0, dateien: {} };
  const imLager = (p, sha) => path.join(lager, sha + path.extname(p).toLowerCase()), da = (p, sha) => fest.dateien[p] === sha || fs.existsSync(imLager(p, sha));
  // Der mitgelieferte Stand gilt, solange nichts Neueres vollständig geladen ist
  let S = lies(merk); if (!S?.dateien || S.zeit <= fest.zeit || !Object.entries(S.dateien).every(([p, s]) => da(p, s))) S = fest;
  const datei = p => { const s = S.dateien[p]; if (S !== fest) { if (!s) return null; if (fest.dateien[p] !== s) return imLager(p, s); } const f = path.normalize(path.join(spiel, p)); return f.startsWith(spiel + path.sep) && fs.existsSync(f) ? f : null; };
  const json = async (u, ms) => { const r = await hole(u, { headers: KOPF, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw new Error('GitHub antwortet mit ' + r.status); return r.json(); };
  async function laden(p, sha, commit) {
    for (let v = 0; ; v++) try {
      const r = await hole(`https://raw.githubusercontent.com/${REPO}/${commit}/game/${p.split('/').map(encodeURIComponent).join('/')}`, { headers: { 'User-Agent': KOPF['User-Agent'] }, signal: AbortSignal.timeout(120000) });
      if (!r.ok) throw new Error(`${p}: ${r.status}`); const b = Buffer.from(await r.arrayBuffer()); if (pruefsumme(b) !== sha) throw new Error(p + ': Prüfsumme falsch');
      const f = imLager(p, sha); fs.writeFileSync(f + '.teil', b); fs.renameSync(f + '.teil', f); return b.length;
    } catch (e) { if (v >= 2) throw e; }
  }
  async function pruefen(melde = () => { }) {
    const k = await json(`https://api.github.com/repos/${REPO}/commits/${ZWEIG}`, 6000), zeit = Date.parse(k.commit.committer.date);
    if (!/^[0-9a-f]{40}$/.test(k.sha) || k.sha === S.commit || !(zeit > S.zeit)) return false;
    const b = await json(`https://api.github.com/repos/${REPO}/git/trees/${k.commit.tree.sha}?recursive=1`, 15000); if (b.truncated) throw new Error('Dateiliste unvollständig');
    const D = {}, fehlt = new Map(); let gesamt = 0, fertig = 0;
    for (const t of b.tree) if (t.type === 'blob' && t.path.startsWith('game/') && /^[0-9a-f]{40}$/.test(t.sha)) { const p = t.path.slice(5); D[p] = t.sha; const f = imLager(p, t.sha); if (!da(p, t.sha) && !fehlt.has(f)) { fehlt.set(f, [p, t.sha]); gesamt += t.size; } }
    if (!D['index.html']) throw new Error('Spiel nicht gefunden');
    fs.mkdirSync(lager, { recursive: true }); const L = [...fehlt.values()]; melde(0, gesamt);
    await Promise.all(Array.from({ length: 6 }, async () => { for (let q; q = L.shift();) { fertig += await laden(q[0], q[1], k.sha); melde(fertig, gesamt); } }));
    const neu = { commit: k.sha, zeit, dateien: D }; fs.writeFileSync(merk + '.teil', JSON.stringify(neu)); fs.renameSync(merk + '.teil', merk); S = neu;
    const noetig = new Set(Object.entries(D).map(([p, s]) => path.basename(imLager(p, s)))); for (const f of fs.readdirSync(lager)) if (!noetig.has(f)) fs.rmSync(path.join(lager, f), { force: true });
    return true;
  }
  return { datei, pruefen, get commit() { return S.commit; } };
} };
