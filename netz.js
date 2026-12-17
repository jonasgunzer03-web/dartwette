// Live-Verbindung über zwei öffentliche MQTT-Broker gleichzeitig.
// Jedes Handy legt dort sein eigenes Protokoll ab; alle Protokolle zusammen ergeben den Spielstand.
/* global mqtt */
const BROKER = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'];

// Ein Spieltag geht bis 6 Uhr morgens, danach beginnt alles leer.
export function spieltag(d = new Date()) {
  const t = new Date(d.getTime() - 6 * 3600e3);
  return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`;
}

const zufall = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');

export function verbinde({ raum, profil = '', broker = BROKER, beiAenderung, beiReaktion }) {
  const tag = spieltag();
  const basis = `${raum}/${tag}/`;
  const speicher = `dartwette:${raum}:${tag}:${profil}`;
  let ich;
  try { ich = JSON.parse(localStorage.getItem(speicher)); } catch { /* neu anfangen */ }
  if (!ich?.c || !Array.isArray(ich.log)) ich = { c: zufall(), log: [] };
  const sichern = () => { try { localStorage.setItem(speicher, JSON.stringify(ich)); } catch { /* privater Modus */ } };
  sichern();

  const alle = new Map(ich.log.map(e => [e.id, e]));
  let hoch = Math.max(0, ...ich.log.map(e => e.n));
  const leitungen = broker.map(url => ({ url, bereit: false, timer: 0, client: null }));
  const melde = () => beiAenderung();

  // Emojis sind flüchtig: nicht gespeichert, nur wer gerade zuschaut sieht sie
  const gesehen = new Set();
  let reaktionNr = 0;
  function reaktion(roh) {
    let r;
    try { r = JSON.parse(roh); } catch { return; }
    if (!r || typeof r.id !== 'string' || gesehen.has(r.id)) return; // kommt über beide Broker an
    if (gesehen.size > 2000) gesehen.clear();
    gesehen.add(r.id);
    beiReaktion(r);
  }

  function nimmAuf(topic, roh) {
    const c = topic.slice(basis.length);
    let log;
    try { log = JSON.parse(roh); } catch { return; }
    if (!Array.isArray(log)) return;
    let neu = false;
    for (const e of log.slice(0, 500)) {
      // Ein Handy darf nur in eigenem Namen sprechen
      if (!e || e.c !== c || typeof e.id !== 'string' || !e.id.startsWith(c) || !Number.isFinite(e.n) || alle.has(e.id)) continue;
      alle.set(e.id, e);
      hoch = Math.max(hoch, e.n);
      neu = true;
    }
    return neu;
  }

  const veroeffentliche = l => l.client?.connected && ich.log.length &&
    l.client.publish(basis + ich.c, JSON.stringify(ich.log), { qos: 1, retain: true, properties: { messageExpiryInterval: 86400 } });

  function starte(l) {
    clearTimeout(l.timer);
    l.client?.end(true);
    l.bereit = false;
    const client = l.client = mqtt.connect(l.url, { protocolVersion: 5, connectTimeout: 12000, reconnectPeriod: 2500, keepalive: 25, resubscribe: false });
    const aktuell = () => l.client === client;
    const bald = () => { // erst freigeben, wenn der Verlauf angekommen ist
      clearTimeout(l.timer);
      l.timer = setTimeout(() => { if (aktuell() && client.connected) { l.bereit = true; melde(); } }, 1200);
    };
    client.on('connect', () => client.subscribe([basis + '+', basis + 'r/+'], { qos: 1 }, err => {
      if (err || !aktuell()) return;
      veroeffentliche(l);
      bald();
    }));
    client.on('message', (topic, roh) => {
      if (!aktuell()) return;
      if (topic.startsWith(basis + 'r/')) return reaktion(roh.toString());
      const neu = nimmAuf(topic, roh.toString());
      if (!l.bereit) bald();
      if (neu) melde();
    });
    client.on('close', () => { if (aktuell()) { clearTimeout(l.timer); l.bereit = false; melde(); } });
    client.on('error', () => { /* mqtt.js verbindet selbst neu */ });
  }

  const neustart = () => { leitungen.forEach(starte); melde(); };
  neustart();

  // Handys frieren Seiten im Hintergrund ein: beim Zurückkommen frisch abgleichen.
  let weg = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { weg = Date.now(); return; }
    if (spieltag() !== tag) return location.reload();
    if (weg && Date.now() - weg > 4000) neustart();
  });
  addEventListener('online', neustart);

  return {
    ich: ich.c,
    bereit: () => leitungen.some(l => l.bereit),
    ereignisse: () => [...alle.values()],
    tag,
    reagiere(daten) {
      const roh = JSON.stringify({ ...daten, id: `${ich.c}-${Date.now()}-${reaktionNr++}` });
      for (const l of leitungen) if (l.client?.connected) l.client.publish(`${basis}r/${ich.c}`, roh, { qos: 0 });
      reaktion(roh);
    },
    sende(t, daten = {}) {
      if (!leitungen.some(l => l.bereit)) return false;
      hoch = Math.max(hoch + 1, Date.now());
      const e = { ...daten, t, c: ich.c, n: hoch, id: `${ich.c}-${ich.log.length}` };
      ich.log.push(e);
      alle.set(e.id, e);
      sichern();
      leitungen.forEach(veroeffentliche);
      melde();
      return true;
    },
  };
}
