// Reine Spiellogik ohne Netz und Oberfläche.
// Jedes Handy sammelt dieselben Ereignisse und berechnet daraus denselben Stand.
import { SPIELER, SPIELE, HOST, GUTHABEN, MIN_SPRUCH, BOOSTER, LOB, ROAST } from './inhalt.js';

const IDS = SPIELER.map(s => s.id);
const ERGEBNISSE = [[3, 0], [3, 1], [3, 2], [0, 3], [1, 3], [2, 3]];
const komma = x => String(x).replace('.', ',');
const vorzeichen = x => (x > 0 ? '+' : '-') + komma(Math.abs(x));

// Baut aus den Quoten alle Märkte. "passt" sagt, bei welchem Satzergebnis der Tipp gewinnt;
// Tipps ohne "passt" (180er, Checkout, 1. Satz) gelten als unabhängig vom Ergebnis.
function maerkte(m) {
  const A = m.a.kurz, B = m.b.kurz;
  const drei = (q, mitte) => q && [[A, q[0]], [mitte, q[1]], [B, q[2]]];
  const roh = [
    ['sieger', 'sieger', 'Gewinner', [[A, m.sieger[0], (x, y) => x > y], [B, m.sieger[1], (x, y) => y > x]]],
    ['ergebnis', 'ergebnis', 'Genaues Ergebnis', ERGEBNISSE.map(([g, h], i) => [`${g} - ${h}`, m.ergebnis[i], (x, y) => x === g && y === h])],
    ...m.handicap.map(([l, qa, qb], i) => [`handicap${i}`, 'handicap', 'Differenz der Sätze', [[`${A} ${vorzeichen(l)}`, qa, (x, y) => x + l > y], [`${B} ${vorzeichen(-l)}`, qb, (x, y) => y - l > x]]]),
    ...m.saetze.map(([l, qo, qu], i) => [`saetze${i}`, 'saetze', 'Anzahl Sätze', [[`Über ${komma(l)}`, qo, (x, y) => x + y > l], [`Unter ${komma(l)}`, qu, (x, y) => x + y < l]]]),
    ['satz1', 'satz1', '1. Satz', [[A, m.satz1[0]], [B, m.satz1[1]]]],
    ['summe180', '180er', 'Gesamtanzahl 180s', [[`Über ${komma(m.summe180[0])}`, m.summe180[1]], [`Unter ${komma(m.summe180[0])}`, m.summe180[2]]]],
    ['meiste180', '180er', 'Die meisten 180s', drei(m.meiste180, 'Unentschieden')],
    ['erste180', '180er', 'Wirft die erste 180', drei(m.erste180, 'Keiner')],
    ['checkout', 'checkout', 'Höchster Checkout', drei(m.checkout, 'Unentschieden')],
  ];
  return roh.filter(r => r[3]).map(([id, reiter, titel, tipps]) => ({
    id, reiter, titel, tipps: tipps.map(([label, quote, passt], i) => ({ id: `${m.id}.${id}.${i}`, spiel: m.id, markt: id, titel, label, quote, passt })),
  }));
}
export const MAERKTE = Object.fromEntries(SPIELE.map(m => [m.id, maerkte(m)]));
export const TIPPS = Object.fromEntries(Object.values(MAERKTE).flat().flatMap(m => m.tipps).map(t => [t.id, t]));

// Anteil jedes der sechs Satzergebnisse, die Marge aus den echten Quoten steckt noch drin
const CHANCEN = Object.fromEntries(SPIELE.map(m => [m.id, m.ergebnis.map(q => 1 / q)]));

// Fasst Tipps nach Spiel zusammen. Mehrere Tipps auf ein Spiel ergeben eine geschätzte gemeinsame Quote.
export function beine(tipps) {
  return SPIELE.map(m => {
    const t = tipps.map(id => TIPPS[id]).filter(x => x.spiel === m.id);
    if (!t.length) return null;
    let widerspruch = new Set(t.map(x => x.markt)).size !== t.length;
    const satz = t.filter(x => x.passt);
    let quote = t.filter(x => !x.passt).reduce((a, x) => a * x.quote, 1);
    if (satz.length === 1) quote *= satz[0].quote;
    else if (satz.length) {
      const p = ERGEBNISSE.reduce((a, [x, y], i) => a + (satz.every(s => s.passt(x, y)) ? CHANCEN[m.id][i] : 0), 0);
      if (!p) widerspruch = true;
      else quote *= Math.max(...satz.map(s => s.quote), Math.round(100 / p) / 100);
    }
    return { spiel: m.id, tipps: t, widerspruch, quote: widerspruch ? 0 : quote };
  }).filter(Boolean);
}

export function kombis(liste, k) {
  if (!k) return [[]];
  return liste.flatMap((x, i) => kombis(liste.slice(i + 1), k - 1).map(r => [x, ...r]));
}
const produkt = qs => qs.reduce((a, b) => a * b, 1);

// Rechnet einen Schein durch. Beträge in Cent.
export function rechne(w) {
  const b = beine(w.tipps), qs = b.map(x => x.quote);
  const r = { beine: b, widerspruch: w.typ !== 'einzel' && b.some(x => x.widerspruch), quote: 0, anzahl: 1, booster: w.typ === 'kombi' ? BOOSTER[b.length] : undefined };
  if (w.typ === 'einzel') {
    r.anzahl = w.tipps.length;
    r.gesamteinsatz = w.tipps.reduce((a, t) => a + (w.einzel[t] || 0), 0);
    r.gewinn = w.tipps.reduce((a, t) => a + Math.round((w.einzel[t] || 0) * TIPPS[t].quote), 0);
    if (w.tipps.length === 1) r.quote = TIPPS[w.tipps[0]].quote;
  } else if (w.typ === 'system') {
    const alle = w.groessen.flatMap(k => kombis(qs, k));
    r.anzahl = alle.length;
    r.gesamteinsatz = alle.length * w.einsatz;
    r.gewinn = Math.round(alle.reduce((a, k) => a + w.einsatz * produkt(k), 0));
  } else {
    r.quote = produkt(qs);
    r.gesamteinsatz = w.einsatz;
    r.gewinn = Math.round(w.einsatz * r.quote);
  }
  if (r.widerspruch) r.gewinn = r.quote = 0;
  r.ohneBoost = r.gewinn;
  if (w.boost && r.gewinn) r.gewinn += Math.round((r.gewinn - r.gesamteinsatz) * w.boost / 100);
  return r;
}

const text = (t, max) => (typeof t === 'string' ? t : '').replace(/\s+/g, ' ').trim().slice(0, max);
const betrag = x => Number.isInteger(x) && x >= 10 && x <= GUTHABEN;

// Prüft eine Wette und gibt sie bereinigt zurück, oder null.
export function pruefeWette(w) {
  if (!w || typeof w !== 'object' || !Array.isArray(w.tipps) || !['einzel', 'kombi', 'system'].includes(w.typ)) return null;
  const tipps = [...new Set(w.tipps)].filter(t => Object.hasOwn(TIPPS, t)).slice(0, 20);
  const spruch = text(w.spruch, 160);
  if (!tipps.length || spruch.length < MIN_SPRUCH) return null;
  const sauber = { typ: w.typ, tipps, spruch };
  if (w.typ === 'einzel') {
    sauber.einzel = Object.fromEntries(tipps.map(t => [t, w.einzel?.[t]]));
    if (!Object.values(sauber.einzel).every(betrag)) return null;
  } else {
    sauber.einsatz = w.einsatz;
    if (!betrag(w.einsatz)) return null;
  }
  if (w.typ === 'system') {
    const n = beine(tipps).length;
    sauber.groessen = [...new Set(Array.isArray(w.groessen) ? w.groessen : [])].filter(k => Number.isInteger(k) && k >= 1 && k <= n).sort();
    if (n < 3 || !sauber.groessen.length) return null;
  }
  const r = rechne(sauber);
  return r.widerspruch || r.gesamteinsatz > GUTHABEN ? null : sauber;
}

export function hash(t) {
  let h = 2166136261;
  for (const z of t) h = Math.imul(h ^ z.codePointAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}
// Der Booster wird aus der Ereignis-ID ausgelost, damit alle Handys dasselbe Ergebnis sehen.
function losung(bereich, id) {
  const stufen = (bereich[1] - bereich[0]) * 2 + 1;
  return bereich[0] + (hash(id) % stufen) / 2;
}

const neueRunde = (s, runde) => Object.assign(s, { runde, phase: 'bauen', wetten: {}, reihenfolge: [], index: 0, stimmen: {}, sieger: [], verlierer: [] });

export function zaehle(stimmen) {
  const z = {};
  for (const ziel of Object.values(stimmen)) z[ziel] = (z[ziel] || 0) + 1;
  return z;
}

function werteAus(s, erzwingen) {
  if (s.phase !== 'abstimmen') return;
  const sitze = Object.keys(s.sitze);
  const z = zaehle(s.stimmen);
  const alle = sitze.length > 0 && sitze.every(p => s.stimmen[p]);
  if (!Object.keys(z).length || !(alle || erzwingen)) return;
  const max = Math.max(...Object.values(z));
  s.sieger = IDS.filter(p => z[p] === max);
  for (const p of s.sieger) s.siege[p] = (s.siege[p] || 0) + 1;
  // Letzter Platz: alle mit den wenigsten Stimmen, außer es herrscht kompletter Gleichstand
  const min = Math.min(...s.reihenfolge.map(p => z[p] || 0));
  s.verlierer = min < max ? s.reihenfolge.filter(p => (z[p] || 0) === min) : [];
  s.texte = { lob: s.sieger.map(() => s.lobNr++), roast: s.verlierer.map(p => [s.pleiten[p] = (s.pleiten[p] || 0) + 1, s.roastNr++]) };
  s.phase = 'ergebnis';
}

export const vergleiche = (a, b) => a.n - b.n || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function berechne(ereignisse) {
  const s = { sitze: {}, siege: {}, pleiten: {}, lobNr: 0, roastNr: 0 };
  neueRunde(s, 1);
  s.phase = 'lobby';
  for (const e of [...ereignisse].sort(vergleiche)) {
    const sitz = IDS.find(p => s.sitze[p] === e.c);
    const dran = e.r === s.runde;
    switch (e.t) {
      case 'nimm':
        if (IDS.includes(e.p) && !s.sitze[e.p] && !sitz) s.sitze[e.p] = e.c;
        break;
      case 'geh':
      case 'raus': {
        const p = e.t === 'geh' ? sitz : e.p;
        // "wen" verhindert, dass ein verspätetes Rauswerfen den Nachfolger trifft
        if (!p || !s.sitze[p] || (e.t === 'raus' && s.sitze[p] !== e.wen)) break;
        delete s.sitze[p];
        delete s.stimmen[p];
        if (s.phase === 'bauen') delete s.wetten[p];
        werteAus(s);
        break;
      }
      case 'los':
        if (sitz === HOST && dran && kannLos(s)) s.phase = 'bauen';
        break;
      case 'wette': {
        const w = pruefeWette(e.w);
        if (!sitz || !dran || s.phase !== 'bauen' || !w) break;
        const { booster } = rechne(w);
        s.wetten[sitz] = booster ? { ...w, boost: losung(booster, e.id) } : w;
        break;
      }
      case 'zurueck':
        if (sitz && dran && s.phase === 'bauen') delete s.wetten[sitz];
        break;
      case 'start':
        if (sitz && dran && kannStarten(s)) {
          s.reihenfolge = IDS.filter(p => s.wetten[p]).sort((a, b) => rechne(s.wetten[a]).gewinn - rechne(s.wetten[b]).gewinn);
          s.phase = 'show';
        }
        break;
      case 'weiter':
        if (sitz && dran && s.phase === 'show' && e.von === s.index) {
          if (s.index + 1 < s.reihenfolge.length) s.index++;
          else s.phase = 'abstimmen';
        }
        break;
      case 'stimme':
        if (sitz && dran && s.phase === 'abstimmen' && !s.stimmen[sitz] && e.p !== sitz && s.reihenfolge.includes(e.p)) {
          s.stimmen[sitz] = e.p;
          werteAus(s);
        }
        break;
      case 'auszaehlen':
        if (sitz && dran) werteAus(s, true);
        break;
      case 'neu':
        if (sitz && dran && s.phase !== 'lobby') neueRunde(s, s.runde + 1);
        break;
    }
  }
  return s;
}

export const kannLos = s => s.phase === 'lobby' && Object.keys(s.sitze).length >= 2;

export function kannStarten(s) {
  const sitze = Object.keys(s.sitze);
  return s.phase === 'bauen' && sitze.length >= 2 && sitze.every(p => s.wetten[p]);
}

export const euro = cent => (cent / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });

// Lob und Roasts sind auf allen Handys gleich und wiederholen sich erst, wenn alle dran waren.
export function schlusstexte(s, tag) {
  const start = hash(tag);
  const aus = (liste, nr) => liste[(start + nr) % liste.length];
  const fuelle = (vorlage, p) => {
    const w = s.wetten[p], r = rechne(w);
    const werte = { name: SPIELER.find(x => x.id === p).name, spruch: w.spruch, einsatz: euro(r.gesamteinsatz), gewinn: euro(r.gewinn) };
    return vorlage.replace(/\{(\w+)\}/g, (_, k) => werte[k]);
  };
  return {
    lob: Object.fromEntries(s.sieger.map((p, i) => [p, fuelle(aus(LOB, s.texte.lob[i]), p)])),
    roast: Object.fromEntries(s.verlierer.map((p, i) => {
      const [pleite, nr] = s.texte.roast[i];
      return [p, [aus(ROAST.person[p], pleite), aus(ROAST.wette, nr), aus(ROAST.schluss, nr)].map(v => fuelle(v, p))];
    })),
  };
}
