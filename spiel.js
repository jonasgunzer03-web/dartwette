// Reine Spiellogik ohne Netz und Oberfläche.
// Jedes Handy sammelt dieselben Ereignisse und berechnet daraus denselben Stand.
import { SPIELER, SPIELE, QUATSCH, EINSAETZE, MAX_QUATSCH } from './inhalt.js';

const IDS = SPIELER.map(s => s.id);
export const TIPPS = Object.fromEntries(SPIELE.flatMap(m => [m.a, m.b].map(t => [t.id, { ...t, spiel: m.id, zeit: m.zeit }])));
export const QUATSCH_NACH_ID = Object.fromEntries(QUATSCH.map(q => [q.id, q]));
export const EINSATZ_NACH_ID = Object.fromEntries(EINSAETZE.map(e => [e.id, e]));
export const MAX_MENGE = 100;

const text = (t, max) => (typeof t === 'string' ? t : '').replace(/\s+/g, ' ').trim().slice(0, max);

// Prüft eine Wette und gibt sie bereinigt zurück, oder null.
export function pruefeWette(w) {
  if (!w || typeof w !== 'object' || !Array.isArray(w.tipps)) return null;
  const tipps = [...new Set(w.tipps)].filter(t => Object.hasOwn(TIPPS, t));
  if (!tipps.length || new Set(tipps.map(t => TIPPS[t].spiel)).size !== tipps.length) return null;
  const quatsch = [...new Set(Array.isArray(w.quatsch) ? w.quatsch : [])].filter(q => Object.hasOwn(QUATSCH_NACH_ID, q)).slice(0, MAX_QUATSCH);
  const menge = Math.round(Number(w.menge));
  if (!(menge >= 1 && menge <= MAX_MENGE) || !Object.hasOwn(EINSATZ_NACH_ID, w.einheit)) return null;
  return { tipps: tipps.sort(), quatsch: quatsch.sort(), menge, einheit: w.einheit, name: text(w.name, 40) || 'Wette ohne Namen', grund: text(w.grund, 220) };
}

export const gesamtquote = w => [...w.tipps.map(t => TIPPS[t].quote), ...w.quatsch.map(q => QUATSCH_NACH_ID[q].quote)].reduce((a, b) => a * b, 1);

const neueRunde = (s, runde) => Object.assign(s, { runde, phase: 'bauen', wetten: {}, reihenfolge: [], index: 0, stimmen: {}, sieger: [] });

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
  s.phase = 'ergebnis';
}

export const vergleiche = (a, b) => a.n - b.n || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

export function berechne(ereignisse) {
  const s = { sitze: {}, siege: {} };
  neueRunde(s, 1);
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
      case 'wette': {
        const w = pruefeWette(e.w);
        if (sitz && dran && s.phase === 'bauen' && w) s.wetten[sitz] = w;
        break;
      }
      case 'zurueck':
        if (sitz && dran && s.phase === 'bauen') delete s.wetten[sitz];
        break;
      case 'start':
        if (sitz && dran && kannStarten(s)) {
          s.reihenfolge = IDS.filter(p => s.wetten[p]).sort((a, b) => gesamtquote(s.wetten[a]) - gesamtquote(s.wetten[b]));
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
        if (sitz && dran) neueRunde(s, s.runde + 1);
        break;
    }
  }
  return s;
}

export function kannStarten(s) {
  const sitze = Object.keys(s.sitze);
  return s.phase === 'bauen' && sitze.length >= 2 && sitze.every(p => s.wetten[p]);
}
