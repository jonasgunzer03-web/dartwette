import test from 'node:test';
import assert from 'node:assert/strict';
import { berechne, pruefeWette, rechne, beine, kannStarten, schlusstexte, TIPPS } from '../spiel.js';
import { ROAST, SPIELER } from '../inhalt.js';

const KURZ = { m1a: 'm1.sieger.0', m1b: 'm1.sieger.1', m2a: 'm2.sieger.0', m2b: 'm2.sieger.1' };
const W = (tipps, mehr = {}) => ({ typ: 'kombi', tipps: tipps.map(t => KURZ[t] || t), einsatz: 500, spruch: 'Das gewinnt ganz sicher', ...mehr });
function log() {
  let n = 0; const ev = [];
  const f = (c, t, d = {}) => { ev.push({ c, t, n: ++n, id: `${c}-${n}`, ...d }); return f; };
  f.ev = ev; return f;
}
const runde = () => { // drei Spieler, alle Wetten abgegeben, Show läuft
  const l = log();
  l('A', 'nimm', { p: 'p1' })('B', 'nimm', { p: 'p2' })('C', 'nimm', { p: 'p3' });
  l('C', 'los', { r: 1 })('A', 'wette', { r: 1, w: W(['m2b']) })('B', 'wette', { r: 1, w: W(['m2a']) })('C', 'wette', { r: 1, w: W(['m1a']) })('A', 'start', { r: 1 });
  return l;
};
const zurAbstimmung = () => runde()('A', 'weiter', { r: 1, von: 0 })('B', 'weiter', { r: 1, von: 1 })('C', 'weiter', { r: 1, von: 2 });

test('jeder Charakter wird nur einmal vergeben, pro Handy nur einer', () => {
  const s = berechne(log()('A', 'nimm', { p: 'p1' })('B', 'nimm', { p: 'p1' })('A', 'nimm', { p: 'p2' }).ev);
  assert.deepEqual(s.sitze, { p1: 'A' });
});

test('gleichzeitige Auswahl ergibt überall dasselbe, egal in welcher Reihenfolge sie ankommt', () => {
  const x = { c: 'A', t: 'nimm', p: 'p1', n: 7, id: 'A-0' }, y = { c: 'B', t: 'nimm', p: 'p1', n: 7, id: 'B-0' };
  assert.deepEqual(berechne([x, y]), berechne([y, x]));
  assert.equal(berechne([y, x]).sitze.p1, 'A');
});

test('Kombi rechnet wie das Vorbild: 5 € auf Brooks, R. Smith und Evans', () => {
  const r = rechne(W(['m1.sieger.0', 'm3.sieger.1', 'm4.sieger.0']));
  assert.equal(r.quote.toFixed(2), '14.13');
  assert.equal(r.gewinn, 7064);
  assert.deepEqual(r.booster, [0.5, 10]);
});

test('Einzel und System rechnen richtig', () => {
  const tipps = ['m1.sieger.0', 'm3.sieger.1', 'm4.sieger.0'];
  const e = rechne({ typ: 'einzel', tipps, einzel: Object.fromEntries(tipps.map(t => [t, 500])) });
  assert.equal(e.gesamteinsatz, 1500); assert.equal(e.gewinn, 4395);
  const s = rechne(W(tipps, { typ: 'system', groessen: [2, 3] }));
  assert.equal(s.anzahl, 4); assert.equal(s.gesamteinsatz, 2000);
  assert.equal(s.gewinn, Math.round(500 * (1.45 * 5.6 + 1.45 * 1.74 + 5.6 * 1.74 + 1.45 * 5.6 * 1.74)));
});

test('mehrere Tipps auf ein Spiel: gemeinsame Quote und Widersprüche', () => {
  const q = (...t) => beine(t)[0];
  assert.ok(q('m1.sieger.0', 'm1.sieger.1').widerspruch);
  assert.ok(q('m1.sieger.1', 'm1.ergebnis.0').widerspruch, 'Krohne gewinnt und 3-0 Brooks');
  assert.ok(q('m1.ergebnis.0', 'm1.saetze0.0').widerspruch, '3-0 und über 3,5 Sätze');
  assert.equal(q('m1.sieger.0', 'm1.ergebnis.0').quote, 3.8, 'Sieger steckt schon im Ergebnis');
  const mix = q('m1.sieger.0', 'm1.saetze1.0').quote;
  assert.ok(mix >= 2.85 && mix < 1.45 * 2.85 * 1.5);
  assert.equal(q('m1.sieger.0', 'm1.checkout.0').quote.toFixed(3), (1.45 * 1.64).toFixed(3));
  assert.ok(pruefeWette({ typ: 'einzel', tipps: ['m1.sieger.0', 'm1.sieger.1'], einzel: { 'm1.sieger.0': 500, 'm1.sieger.1': 500 }, spruch: 'Ich nehme beide' }), 'als Einzel erlaubt');
});

test('ungültige Wetten fallen durch', () => {
  assert.ok(pruefeWette(W(['m1a'])));
  assert.equal(pruefeWette(W([])), null);
  assert.equal(pruefeWette(W(['m1a'], { spruch: '  kurz   ' })), null, 'ohne Spruch keine Wette');
  assert.equal(pruefeWette(W(['m1a', 'm1b'])), null);
  for (const einsatz of [0, -5, 1.5, 10001, NaN, '500']) assert.equal(pruefeWette(W(['m1a'], { einsatz })), null);
  assert.equal(pruefeWette(W(['m1a', 'm2a', 'm3.sieger.0'], { typ: 'system', groessen: [2, 3], einsatz: 5000 })), null, 'über Guthaben');
  assert.equal(pruefeWette(W(['__proto__'])), null);
});

test('Booster wird ausgelost, ist überall gleich und lässt sich nicht selbst setzen', () => {
  const l = log()('A', 'nimm', { p: 'p1' })('B', 'nimm', { p: 'p3' })('B', 'los', { r: 1 })('A', 'wette', { r: 1, w: W(['m1a', 'm2b', 'm3.sieger.1'], { boost: 999 }) });
  const w = berechne(l.ev).wetten.p1;
  assert.ok(w.boost >= 0.5 && w.boost <= 10);
  assert.equal(berechne([...l.ev].reverse()).wetten.p1.boost, w.boost);
  assert.ok(rechne(w).gewinn > rechne(w).ohneBoost);
});

test('alle Quoten sind plausibel, alle IDs eindeutig', () => {
  assert.ok(Object.keys(TIPPS).length > 80);
  for (const t of Object.values(TIPPS)) assert.ok(t.quote > 1 && t.quote <= 32, t.id);
});

test('Start erst, wenn alle angemeldeten Spieler abgegeben haben', () => {
  const l = log()('A', 'nimm', { p: 'p1' })('B', 'nimm', { p: 'p3' })('B', 'los', { r: 1 })('A', 'wette', { r: 1, w: W(['m1a']) })('A', 'start', { r: 1 });
  assert.equal(berechne(l.ev).phase, 'bauen');
  l('B', 'wette', { r: 1, w: W(['m1b']) });
  assert.ok(kannStarten(berechne(l.ev)));
  assert.equal(berechne(l('B', 'start', { r: 1 }).ev).phase, 'show');
});

test('Show läuft von kleiner zu großer Quote, Doppeltippen überspringt nichts', () => {
  const l = runde();
  assert.deepEqual(berechne(l.ev).reihenfolge, ['p2', 'p3', 'p1']);
  l('A', 'weiter', { r: 1, von: 0 })('B', 'weiter', { r: 1, von: 0 });
  assert.equal(berechne(l.ev).index, 1);
});

test('keine Stimme für sich selbst, Auswertung nach der letzten Stimme', () => {
  const l = zurAbstimmung();
  assert.equal(berechne(l.ev).phase, 'abstimmen');
  l('A', 'stimme', { r: 1, p: 'p1' })('A', 'stimme', { r: 1, p: 'p2' })('B', 'stimme', { r: 1, p: 'p3' });
  assert.deepEqual(berechne(l.ev).stimmen, { p1: 'p2', p2: 'p3' });
  const s = berechne(l('C', 'stimme', { r: 1, p: 'p2' }).ev);
  assert.equal(s.phase, 'ergebnis');
  assert.deepEqual(s.sieger, ['p2']);
  assert.deepEqual(s.siege, { p2: 1 });
});

test('Gleichstand kürt mehrere Sieger', () => {
  const s = berechne(zurAbstimmung()('A', 'stimme', { r: 1, p: 'p2' })('B', 'stimme', { r: 1, p: 'p3' })('C', 'stimme', { r: 1, p: 'p1' }).ev);
  assert.deepEqual(s.sieger, ['p1', 'p2', 'p3']);
});

test('verschwundener Spieler blockiert weder Abstimmung noch Platz', () => {
  const l = zurAbstimmung()('A', 'stimme', { r: 1, p: 'p2' })('B', 'stimme', { r: 1, p: 'p1' })('A', 'raus', { p: 'p3', wen: 'C' });
  assert.equal(berechne(l.ev).phase, 'ergebnis');
  const s = berechne(l('D', 'nimm', { p: 'p3' })('B', 'raus', { p: 'p3', wen: 'C' }).ev);
  assert.equal(s.sitze.p3, 'D', 'verspäteter Rauswurf trifft den Nachfolger nicht');
});

test('neue Runde behält Plätze und Siege, Doppeltippen zählt einmal', () => {
  const l = zurAbstimmung()('A', 'stimme', { r: 1, p: 'p2' })('A', 'auszaehlen', { r: 1 })('A', 'neu', { r: 1 })('B', 'neu', { r: 1 });
  const s = berechne(l.ev);
  assert.equal(s.runde, 2); assert.equal(s.phase, 'bauen');
  assert.deepEqual(s.wetten, {}); assert.equal(Object.keys(s.sitze).length, 3); assert.deepEqual(s.siege, { p2: 1 });
});

test('Lob für Sieger, drei Zeilen Roast für alle Letzten, ohne offene Platzhalter', () => {
  const s = berechne(zurAbstimmung()('A', 'stimme', { r: 1, p: 'p2' })('B', 'stimme', { r: 1, p: 'p3' })('C', 'stimme', { r: 1, p: 'p2' }).ev);
  assert.deepEqual(s.verlierer, ['p1']);
  const t = schlusstexte(s, '2026-12-17');
  assert.deepEqual(Object.keys(t.lob), ['p2']);
  assert.equal(t.roast.p1.length, 3);
  assert.ok(![...t.roast.p1, t.lob.p2].some(x => /[{}]|undefined/.test(x)));
  for (const p of SPIELER) assert.ok(ROAST.person[p.id].length >= 4);
});

test('bei komplettem Gleichstand wird niemand geroastet', () => {
  const s = berechne(zurAbstimmung()('A', 'stimme', { r: 1, p: 'p2' })('B', 'stimme', { r: 1, p: 'p3' })('C', 'stimme', { r: 1, p: 'p1' }).ev);
  assert.deepEqual(s.verlierer, []);
});

test('Lobby: nur der Host startet, erst ab zwei Spielern', () => {
  const l = log()('A', 'nimm', { p: 'p3' })('A', 'los', { r: 1 });
  assert.equal(berechne(l.ev).phase, 'lobby', 'allein geht es nicht');
  l('B', 'nimm', { p: 'p1' })('B', 'los', { r: 1 })('B', 'wette', { r: 1, w: W(['m1a']) })('B', 'neu', { r: 1 });
  assert.equal(berechne(l.ev).phase, 'lobby', 'Mitspieler können nicht starten');
  assert.deepEqual(berechne(l.ev).wetten, {});
  assert.equal(berechne(l('A', 'los', { r: 1 }).ev).phase, 'bauen');
});
