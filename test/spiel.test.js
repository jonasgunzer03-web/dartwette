import test from 'node:test';
import assert from 'node:assert/strict';
import { berechne, pruefeWette, gesamtquote, kannStarten } from '../spiel.js';

const W = (tipps, mehr = {}) => ({ tipps, quatsch: [], menge: 5, einheit: 'e1', name: 'Test', grund: '', ...mehr });
function log() {
  let n = 0; const ev = [];
  const f = (c, t, d = {}) => { ev.push({ c, t, n: ++n, id: `${c}-${n}`, ...d }); return f; };
  f.ev = ev; return f;
}
const runde = () => { // drei Spieler, alle Wetten abgegeben, Show läuft
  const l = log();
  l('A', 'nimm', { p: 'p1' })('B', 'nimm', { p: 'p2' })('C', 'nimm', { p: 'p3' });
  l('A', 'wette', { r: 1, w: W(['m2b']) })('B', 'wette', { r: 1, w: W(['m2a']) })('C', 'wette', { r: 1, w: W(['m1a']) })('A', 'start', { r: 1 });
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

test('Quote wird multipliziert, ungültige Wetten fallen durch', () => {
  assert.equal(gesamtquote(pruefeWette(W(['m1b', 'm2b'], { quatsch: ['q4'] }))).toFixed(4), (2.75 * 8.5 * 3.5).toFixed(4));
  assert.equal(pruefeWette(W([])), null);
  assert.equal(pruefeWette(W(['m1a', 'm1b'])), null, 'beide Seiten eines Spiels');
  assert.equal(pruefeWette(W(['m1a'], { menge: 1e9 })), null);
  assert.equal(pruefeWette(W(['m1a'], { einheit: 'constructor' })), null);
  assert.equal(pruefeWette(W(['__proto__'])), null);
  assert.equal(pruefeWette(W(['m1a'], { quatsch: ['q1', 'q2', 'q3', 'q4'] })).quatsch.length, 3);
});

test('Start erst, wenn alle angemeldeten Spieler abgegeben haben', () => {
  const l = log()('A', 'nimm', { p: 'p1' })('B', 'nimm', { p: 'p2' })('A', 'wette', { r: 1, w: W(['m1a']) })('A', 'start', { r: 1 });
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
