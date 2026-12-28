// Vermittlung für den Mehrspieler-Modus: jeder Raum ist ein eigenes Durable Object und reicht Nachrichten zwischen den Mitspielern weiter.
// Der Server speichert nichts. Ist der letzte Spieler weg, gibt es den Raum nicht mehr.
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
    if (!code || !CODE.test(code)) return new Response('Nicht gefunden', { status: 404 });
    if (q.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket erwartet', { status: 426 });
    if (!erlaubt(q.headers.get('Origin'))) return new Response('Nicht erlaubt', { status: 403 });
    const { success } = await env.BREMSE.limit({ key: q.headers.get('CF-Connecting-IP') || 'lokal' });
    if (!success) return new Response('Zu viele Versuche', { status: 429 });
    return env.RAUM.getByName(code, { locationHint: 'weur' }).fetch(q);
  },
};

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
