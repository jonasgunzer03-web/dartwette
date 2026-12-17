// Ersatz für ../netz.js in der Testversion: keine Verbindung, die anderen vier spielen als Bots.
import { SPIELER, SPIELE, HOST, EMOJIS, CHIPS } from './inhalt.js';
import { berechne, pruefeWette, MAERKTE } from './spiel.js';

const SPRUECHE = [
  'Sicherer wird es heute nicht mehr', 'Könnt ihr direkt alle mitspielen', 'Vertraut mir einfach dieses eine Mal',
  'Ich habe alle Spiele gesehen, das passt', 'Wer das nicht wählt, hat keine Ahnung von Darts', 'Das Geld ist quasi schon überwiesen',
  'Genau so gewinnt man so einen Abend', 'Schaut euch die Quote an, mehr muss ich nicht sagen',
];
const eins = l => l[Math.floor(Math.random() * l.length)];
const misch = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

let vorrat = [];
function botWette() {
  if (!vorrat.length) vorrat = misch(SPRUECHE);
  const spruch = vorrat.pop();
  for (;;) {
    const n = eins([1, 2, 3, 3, 4]);
    const tipps = misch(SPIELE).slice(0, n).map(m => eins(eins(MAERKTE[m.id]).tipps).id);
    const typ = n === 1 ? 'einzel' : n >= 3 ? eins(['kombi', 'kombi', 'system']) : eins(['kombi', 'einzel']);
    const w = pruefeWette({ typ, tipps, einsatz: eins(CHIPS), einzel: Object.fromEntries(tipps.map(t => [t, eins(CHIPS)])), groessen: [n - 1, n], spruch });
    if (w) return w;
  }
}

export function verbinde({ beiAenderung, beiReaktion }) {
  const ICH = 'ich', log = [], faellig = new Map(), rausgeworfen = new Map();
  let hoch = 0, bereit = false, nr = 0;
  window.confirm = () => true; // Rückfragen sind in der Vorschau gesperrt

  const eintrag = (c, t, daten = {}) => {
    hoch = Math.max(hoch + 1, Date.now());
    log.push({ ...daten, t, c, n: hoch, id: `${c}-${nr++}` });
    beiAenderung();
  };
  // true, sobald die zufällige Wartezeit für diese Aktion abgelaufen ist
  const soweit = (was, von, bis) => {
    if (!faellig.has(was)) faellig.set(was, Date.now() + von + Math.random() * (bis - von));
    return Date.now() >= faellig.get(was);
  };

  function schritt() {
    if (!bereit) return;
    const s = berechne(log), ich = SPIELER.map(p => p.id).find(p => s.sitze[p] === ICH);
    for (const { id: p } of SPIELER) {
      const bot = `bot-${p}`, sitzt = s.sitze[p] === bot;
      if (!ich) { // du hast dich abgemeldet: alle Plätze wieder frei
        if (sitzt) eintrag(bot, 'geh');
        faellig.clear(); rausgeworfen.clear();
        continue;
      }
      if (p === ich) continue;
      const r = s.runde;
      if (!s.sitze[p]) {
        if (rausgeworfen.get(p) !== r && soweit(`sitz${p}${r}`, 700, 4000)) eintrag(bot, 'nimm', { p });
      } else if (s.phase === 'lobby') {
        if (p === HOST && Object.keys(s.sitze).length === SPIELER.length && soweit('los', 1500, 3000)) eintrag(bot, 'los', { r });
      } else if (s.phase === 'bauen') {
        if (!s.wetten[p] && soweit(`wette${p}${r}`, 5000, 14000)) eintrag(bot, 'wette', { r, w: botWette() });
      } else if (s.phase === 'show') {
        if (p !== s.reihenfolge[s.index] && Math.random() < .07) beiReaktion({ p, e: Math.floor(Math.random() * EMOJIS.length), r, i: s.index });
      } else if (s.phase === 'abstimmen' && !s.stimmen[p] && soweit(`stimme${p}${r}`, 1500, 6000)) {
        const wunsch = document.getElementById('botwahl')?.value;
        const andere = s.reihenfolge.filter(x => x !== p);
        const ohneDich = andere.filter(x => x !== ich);
        eintrag(bot, 'stimme', { r, p: wunsch === 'sieg' && andere.includes(ich) ? ich : eins(wunsch === 'pleite' && ohneDich.length ? ohneDich : andere) });
      }
    }
  }
  setTimeout(() => { bereit = true; beiAenderung(); }, 600);
  setInterval(schritt, 400);

  return {
    ich: ICH,
    tag: new Date().toDateString(),
    bereit: () => bereit,
    ereignisse: () => [...log],
    reagiere: beiReaktion,
    sende(t, daten = {}) {
      if (t === 'raus') rausgeworfen.set(daten.p, berechne(log).runde);
      eintrag(ICH, t, daten);
      return true;
    },
  };
}
