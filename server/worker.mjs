// Vermittlung für den Mehrspieler-Modus: jeder Raum ist ein eigenes Durable Object und reicht Nachrichten zwischen den Mitspielern weiter.
// Räume speichern nichts: Ist der letzte Spieler weg, gibt es den Raum nicht mehr.
// Wer will, legt seinen Spielstand unter einem geheimen Code ab. Gespeichert wird nur der Spielstand, kein Name und keine Adresse. Nach einem Jahr ohne Nutzung wird er gelöscht.
import { DurableObject } from 'cloudflare:workers';
const VERSION = 1, MAX_SPIELER = 16, MAX_LAENGE = 8192, PRO_SEKUNDE = 40;
const CODE = /^[A-HJKMNP-Z2-9]{5}$/, NUR_LEITER = new Set(['spiel', 'welt', 'autos']), EIGENE = new Set(['da', 'neu', 'weg', 'leiter', 'fehler']);
const erlaubt = o => { if (o === 'altingen://spiel') return true; try { return ['localhost', '127.0.0.1'].includes(new URL(o).hostname); } catch { return false; } };
const saeubern = n => String(n || '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Gast';

// Namen kommen als Base64url, sonst blockt Cloudflare Zeichen wie < schon in der Adresse
const lesen = n => { try { return new TextDecoder().decode(Uint8Array.from(atob(String(n || '').slice(0, 200).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch { return ''; } };

export default {
  async fetch(q, env) {
    const u = new URL(q.url), code = u.pathname.match(/^\/raum\/([^/]+)$/)?.[1];
    if (u.pathname === '/') return Response.json({ spiel: 'Altingen', version: VERSION });
    if (u.pathname === '/stand') return standAnfrage(q, env);
    if (!code || !CODE.test(code)) return new Response('Nicht gefunden', { status: 404 });
    if (q.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
    if (!erlaubt(q.headers.get('Origin'))) return new Response('Nicht erlaubt', { status: 403 });
    const { success } = await env.BREMSE.limit({ key: q.headers.get('CF-Connecting-IP') || 'lokal' });
    if (!success) return new Response('Zu viele Versuche', { status: 429 });
    return env.RAUM.getByName(code, { locationHint: 'weur' }).fetch(q);
  },
};

// ---------- Spielstand ----------
const MAX_STAND = 65536, JAHR = 365 * 864e5, GEHEIM = /^[A-HJKMNP-Z2-9]{20}$/;
async function standAnfrage(q, env) {
  const o = q.headers.get('Origin'); if (!erlaubt(o)) return new Response('Nicht erlaubt', { status: 403 });
  const K = { 'Access-Control-Allow-Origin': o, Vary: 'Origin', 'Access-Control-Allow-Methods': 'GET, PUT, DELETE', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400', 'Cache-Control': 'no-store' }, sag = (status, m) => Response.json(m, { status, headers: K });
  if (q.method === 'OPTIONS') return new Response(null, { status: 204, headers: K });
  // Der Code steht im Kopf der Anfrage und nie in der Adresse, damit er in keinem Protokoll landet
  const code = q.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1] || ''; if (!GEHEIM.test(code)) return sag(401, { fehler: 'code' });
  const { success } = await env.BREMSE.limit({ key: 'stand ' + (q.headers.get('CF-Connecting-IP') || 'lokal') }); if (!success) return sag(429, { fehler: 'bremse' });
  const name = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('altingen ' + code)))].map(b => b.toString(16).padStart(2, '0')).join(''), s = env.STAND.getByName(name, { locationHint: 'weur' });
  if (q.method === 'GET') { const e = await s.lesen(); return e ? sag(200, e) : sag(404, { fehler: 'unbekannt' }); }
  if (q.method === 'DELETE') { await s.loeschen(); return sag(200, { ok: true }); }
  if (q.method !== 'PUT') return sag(405, { fehler: 'methode' });
  if (+q.headers.get('Content-Length') > MAX_STAND) return sag(413, { fehler: 'gross' }); const t = await q.text(); if (t.length > MAX_STAND) return sag(413, { fehler: 'gross' });
  let m; try { m = JSON.parse(t); } catch { return sag(400, { fehler: 'inhalt' }); } if (!m || !Number.isInteger(m.basis) || !m.stand || typeof m.stand !== 'object' || Array.isArray(m.stand)) return sag(400, { fehler: 'inhalt' });
  const e = await s.schreiben(m.basis, JSON.stringify(m.stand)); return sag(e.ok ? 200 : 409, e);
}
export class Stand extends DurableObject {
  async lesen() { const e = await this.ctx.storage.get('stand'); return e ? { nr: e.nr, zeit: e.zeit, stand: JSON.parse(e.stand) } : null; }
  // Nur wer den neuesten Stand kennt, darf ihn ersetzen. So überschreibt kein PC den anderen
  async schreiben(basis, stand) { const e = await this.ctx.storage.get('stand'), nr = e?.nr || 0; if (basis !== nr) return { ok: false, nr, zeit: e?.zeit || 0 }; const zeit = Date.now(); await this.ctx.storage.put('stand', { nr: nr + 1, zeit, stand }); await this.ctx.storage.setAlarm(zeit + JAHR); return { ok: true, nr: nr + 1, zeit }; }
  async loeschen() { await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll(); }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

export class Raum extends DurableObject {
  takt = new Map();
  spieler() { return this.ctx.getWebSockets().filter(w => w.readyState === WebSocket.OPEN).map(ws => ({ ws, ...ws.deserializeAttachment() })).filter(s => s.id).sort((a, b) => a.id - b.id); }
  sende(ws, m) { try { ws.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch { /* Verbindung ist schon zu */ } }

  async fetch(q) {
    const u = new URL(q.url), [client, ws] = Object.values(new WebSocketPair()), da = this.spieler(), neu = u.searchParams.get('neu') === '1';
    const grund = +u.searchParams.get('v') !== VERSION ? 'version' : neu && da.length ? 'belegt' : !neu && !da.length ? 'unbekannt' : da.length >= MAX_SPIELER ? 'voll' : null;
    // Der Browser kann eine abgelehnte Verbindung nicht lesen, darum annehmen, Grund nennen und schließen
    if (grund) { ws.accept(); this.sende(ws, { t: 'fehler', grund }); ws.close(4000, grund); return new Response(null, { status: 101, webSocket: client }); }
    this.ctx.acceptWebSocket(ws);
    // Nummern steigen immer und werden nie doppelt vergeben. Die kleinste leitet den Raum.
    const id = Math.max(Math.floor(Date.now() / 100) % 1e9, (da.at(-1)?.id || 0) + 1), name = saeubern(lesen(u.searchParams.get('name'))); ws.serializeAttachment({ id, name });
    this.sende(ws, { t: 'da', id, leiter: da[0]?.id ?? id, alle: da.map(s => ({ id: s.id, name: s.name })) });
    for (const s of da) this.sende(s.ws, { t: 'neu', id, name });
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, text) {
    const ich = ws.deserializeAttachment(); if (!ich) return;
    if (typeof text !== 'string' || text.length > MAX_LAENGE) return ws.close(4001, 'zu gross');
    // Kurze Stöße sind in Ordnung, Dauerfeuer nicht
    const jetzt = Date.now(), T = this.takt.get(ws) || { n: PRO_SEKUNDE * 2, t: jetzt }; T.n = Math.min(PRO_SEKUNDE * 2, T.n + (jetzt - T.t) / 1000 * PRO_SEKUNDE); T.t = jetzt; this.takt.set(ws, T); if (T.n < 1) return; T.n--;
    let m; try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.t !== 'string' || EIGENE.has(m.t)) return;
    const alle = this.spieler(); if (NUR_LEITER.has(m.t) && alle[0]?.id !== ich.id) return;
    const an = m.an; delete m.an; m.von = ich.id; const s = JSON.stringify(m);
    for (const z of alle) if (z.id !== ich.id && (an == null || z.id === an)) this.sende(z.ws, s);
  }

  gegangen(ws) {
    const ich = ws.deserializeAttachment(); this.takt.delete(ws); if (!ich?.id) return; ws.serializeAttachment(null);
    const rest = this.spieler(); for (const s of rest) { this.sende(s.ws, { t: 'weg', id: ich.id }); if (rest[0].id > ich.id) this.sende(s.ws, { t: 'leiter', id: rest[0].id }); }
  }
  webSocketClose(ws) { this.gegangen(ws); try { ws.close(); } catch { /* schon zu */ } }
  webSocketError(ws) { this.gegangen(ws); }
}
