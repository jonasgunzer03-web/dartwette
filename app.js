import { SPIELER, SPIELE, HOST, EMOJIS, GUTHABEN, CHIPS, MIN_SPRUCH } from './inhalt.js';
import { berechne, rechne, beine, kombis, kannLos, kannStarten, pruefeWette, schlusstexte, euro, zaehle, TIPPS, MAERKTE } from './spiel.js';
import { verbinde } from './netz.js';

const $ = id => document.getElementById(id);
const app = $('app'), menue = $('menue'), bogen = $('bogen');
const wer = Object.fromEntries(SPIELER.map(s => [s.id, s]));
const spiel = Object.fromEntries(SPIELE.map(m => [m.id, m]));
const esc = t => String(t).replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
const zahl = (x, n = 2) => x.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });
const prozent = x => `${x.toLocaleString('de-DE')} %`;
const foto = (p, alt = '') => `<img class="foto" src="img/${p}.jpg" alt="${alt}" width="400" height="400">`;
const und = namen => new Intl.ListFormat('de').format(namen);
const voll = p => `${wer[p].name} (${wer[p].titel})`;

// ?raum=xyz trennt mehrere Gruppen. ?broker und ?ich gibt es nur zum Testen auf dem eigenen Rechner.
const url = new URLSearchParams(location.search);
const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
const raum = 'dartwette-7f3a9c41d2-v3/' + ((url.get('raum') || 'stammtisch').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'stammtisch');
const profil = lokal ? url.get('ich') || '' : '';
const entwurfOrt = `dartwette:entwurf2:${profil}`;

// groessen: null heißt Standardsystem. Beträge in Cent.
const leer = () => ({ tipps: [], typ: 'kombi', einsatz: 500, einzel: {}, groessen: null, spruch: '' });
let entwurf = leer();
try { entwurf = { ...leer(), ...JSON.parse(localStorage.getItem(entwurfOrt)) }; } catch { /* leer lassen */ }
entwurf.tipps = entwurf.tipps.filter(t => TIPPS[t]);
const merken = () => { try { localStorage.setItem(entwurfOrt, JSON.stringify(entwurf)); } catch { /* egal */ } };

let s, ich, reiter = 'sieger', letzteRunde = 0, letzteAnsicht = '', letztesHtml = '', warSitz = null, gehtFreiwillig = false, warSchonDa = false, meldeUhr;

function melde(text) {
  $('meldung').textContent = text;
  $('meldung').classList.add('da');
  clearTimeout(meldeUhr);
  meldeUhr = setTimeout(() => $('meldung').classList.remove('da'), 3500);
}

const netz = verbinde({
  raum, profil,
  ...(lokal && url.get('broker') ? { broker: url.get('broker').split(',') } : {}),
  beiAenderung: () => queueMicrotask(() => zeichne()),
  beiReaktion: r => fliege(r),
});
const sende = (t, daten) => netz.sende(t, daten) || melde('Gerade keine Verbindung. Versuch es gleich noch mal.');

/* ---------- Ansichten ---------- */

const laden = () => `<div class="laden"><div class="scheibe"></div><h1>Verbinde …</h1></div>`;

function auswahl() {
  return `<div><h1>Wer bist du?</h1>${s.phase === 'lobby' ? `<p class="vor">${anzahl()}</p>` : `<p class="vor">${anzahl()} ${s.phase === 'bauen' ? 'Die Runde läuft schon, du kannst noch mitwetten.' : 'Die Runde läuft schon. Du kannst einsteigen und mitstimmen.'}</p>`}</div>
  <div class="kaempfer">${SPIELER.map(p => {
    const weg = s.sitze[p.id];
    return `<button data-tu="nimm" data-p="${p.id}" class="${weg ? 'weg' : ''}" ${weg ? 'disabled' : ''}>
      <img src="img/${p.id}.jpg" alt="" width="400" height="400">${weg ? '<span class="stempel">Vergeben</span>' : ''}
      <div><span class="gross">${p.name}</span><small>(${p.titel})</small></div></button>`;
  }).join('')}</div>
  <p class="fuss">Dein Platz ist belegt, obwohl du es bist? <button data-tu="menue" class="textlink">Platz freigeben</button></p>
  <p class="fuss">Spielgeld, keine echten Wetten.</p>`;
}

const anzahl = () => { const n = Object.keys(s.sitze).length; return s.phase === 'lobby' ? `${n} von ${SPIELER.length} in der Lobby.` : `${n} von ${SPIELER.length} sind dabei.`; };

function lobby() {
  const n = Object.keys(s.sitze).length, host = wer[HOST].name;
  return `<div class="lobbykopf"><span class="lobbyzahl">${n}<small>/${SPIELER.length}</small></span><h1>in der Lobby</h1></div>
  <ul class="liste">${SPIELER.map(({ id, name, titel }) => `<li class="person ${s.sitze[id] ? '' : 'fehlt'}">${foto(id)}<span><b>${name}${id === ich ? ' – du' : ''}</b><small>(${titel})</small></span><span class="haken">${s.sitze[id] ? '✅ Da' : 'Fehlt noch'}${id === HOST ? '<br>Host' : ''}</span></li>`).join('')}</ul>
  ${ich === HOST ? `<button class="knopf" data-tu="los" ${kannLos(s) ? '' : 'disabled'}>Runde starten</button>${n < 2 ? '<p class="fuss">Es braucht mindestens zwei Spieler.</p>' : ''}`
    : `<p class="fuss lobbytext">${s.sitze[HOST] ? `${host} startet die Runde.` : `${host} muss noch kommen und die Runde starten.`}</p>`}
  ${n < SPIELER.length ? '<button class="knopf zwei" data-tu="teilen">Link teilen</button>' : ''}`;
}

/* Wettangebot */
const REITER = [['sieger', 'Sieger'], ['ergebnis', 'Genaues Ergebnis'], ['handicap', 'Sätze-Handicap'], ['saetze', 'Anzahl Sätze'], ['180er', '180er'], ['satz1', '1. Satz'], ['checkout', 'Höchster Checkout']];

function quotenKnopf(t, anteil) {
  return `<div class="feld"><button class="odd" data-tu="tipp" data-id="${t.id}" aria-pressed="${entwurf.tipps.includes(t.id)}"><span>${t.label}</span><span class="quote">${zahl(t.quote)}</span></button>
    ${anteil === undefined ? '' : `<span class="anteil"><small>${anteil} %</small><i style="--w:${anteil}%"></i></span>`}</div>`;
}

function bauen() {
  return `<p class="vor status">${warteText()}</p>
  <nav class="reiter" aria-label="Wettarten">${REITER.map(([id, name]) => `<button data-tu="reiter" data-id="${id}" aria-pressed="${reiter === id}">${name}</button>`).join('')}</nav>
  ${SPIELE.map(m => {
    const markt = MAERKTE[m.id].filter(x => x.reiter === reiter);
    if (!markt.length) return '';
    return `<section class="karte"><div class="paarung"><span><b class="flagge">${m.a.flagge}</b>${m.a.name}</span><time>${m.zeit}</time><span><b class="flagge">${m.b.flagge}</b>${m.b.name}</span></div>
      ${markt.map(k => `<div>${markt.length > 1 && reiter === '180er' ? `<h3>${k.titel}</h3>` : ''}<div class="odds n${k.tipps.length}">${k.tipps.map((t, i) => quotenKnopf(t, reiter === 'sieger' ? (i ? m.b : m.a).anteil : undefined)).join('')}</div></div>`).join('')}</section>`;
  }).join('')}
  ${leiste()}`;
}

function leiste() {
  const n = entwurf.tipps.length;
  if (!n) return '';
  const w = schein(), r = rechne(w);
  const rechts = r.widerspruch ? 'Widerspruch' : r.quote ? zahl(r.quote) : euro(r.gewinn);
  return `<div class="leiste"><button data-tu="bogen"><b class="zaehler">${n}</b><span>${n === 1 ? 'Wette' : 'Wetten'}${n > 1 ? ` · ${{ einzel: 'Einzel', kombi: 'Kombi', system: 'System' }[w.typ]}` : ''}</span><span class="quote">${rechts}</span></button></div>`;
}

/* Wettschein */
// Macht aus dem Entwurf einen rechenbaren Schein: ein Tipp ist immer Einzel, System braucht drei Spiele.
function schein() {
  const n = beine(entwurf.tipps).length;
  const typ = entwurf.tipps.length === 1 ? 'einzel' : entwurf.typ === 'system' && n < 3 ? 'kombi' : entwurf.typ;
  const einzel = Object.fromEntries(entwurf.tipps.map(t => [t, entwurf.einzel[t] ?? 500]));
  const groessen = (entwurf.groessen || [n - 1, n]).filter(k => k <= n);
  return { typ, tipps: entwurf.tipps, einsatz: entwurf.einsatz, einzel, groessen, spruch: entwurf.spruch };
}

const eingabe = cent => (cent / 100).toLocaleString('de-DE', { useGrouping: false, maximumFractionDigits: 2 });

function einsatzFeld(cent, id = '') {
  const faktor = id ? 1 : faktorSystem();
  const frei = id ? GUTHABEN - Object.entries(schein().einzel).reduce((a, [t, c]) => a + (t === id ? 0 : c), 0) : GUTHABEN;
  const alles = Math.max(0, Math.floor(frei / faktor));
  return `<label class="einsatz"><span class="vh">Einsatz in Euro</span><input inputmode="decimal" autocomplete="off" data-feld="einsatz" data-id="${id}" value="${eingabe(cent)}"><span>€</span></label>
    <div class="chips">${CHIPS.map(c => `<button data-tu="chip" data-id="${id}" data-c="${c}" aria-pressed="${cent === c}">${c / 100} €</button>`).join('')}<button data-tu="chip" data-id="${id}" data-c="${alles}" aria-pressed="${cent === alles}">ALL-IN</button></div>`;
}
const faktorSystem = () => { const w = schein(); return w.typ === 'system' ? Math.max(1, rechne(w).anzahl) : 1; };

function bogenInhalt() {
  const w = schein(), r = rechne(w), n = w.tipps.length, b = r.beine;
  const typen = [['einzel', 'Einzel'], ['kombi', 'Kombi'], ['system', 'System']];
  return `<div class="bogenkopf"><h2>${n} ${n === 1 ? 'Wette' : 'Wetten'}</h2><button data-tu="leeren">Alle löschen</button><button data-tu="bogenZu" aria-label="Wettschein schließen">✕</button></div>
  ${n > 1 ? `<div class="typen">${typen.map(([id, name]) => `<button data-tu="typ" data-id="${id}" aria-pressed="${w.typ === id}" ${id === 'system' && b.length < 3 ? 'disabled' : ''}>${name}${w.typ === id ? ` (${n})` : ''}</button>`).join('')}</div>` : ''}
  ${w.typ === 'kombi' ? boosterZeile(b.length) : ''}
  ${r.widerspruch ? '<p class="fehler">Widersprüchliche Auswahlen.</p>' : ''}
  ${w.typ === 'einzel'
    ? w.tipps.map(t => `<div class="posten">${posten(TIPPS[t], true)}${n > 1 ? `${einsatzFeld(w.einzel[t], t)}<div class="zeile"><span>Möglicher Gewinn</span><b data-gewinn="${t}">${euro(w.einzel[t] * TIPPS[t].quote)}</b></div>` : ''}</div>`).join('')
    : b.map(x => `<div class="posten ${x.widerspruch ? 'streit' : ''}">${x.tipps.length > 1 ? mehrere(x, true) : posten(x.tipps[0], true)}</div>`).join('')}
  ${w.typ === 'system' ? `<div><h3>Systeme</h3><div class="systeme">${b.map((_, i) => i + 1).map(k => `<button data-tu="groesse" data-id="${k}" aria-pressed="${w.groessen.includes(k)}">${k === 1 ? 'Einzel' : k === b.length ? `Kombi ${k}` : `System ${k}/${b.length}`} <small>×${kombis(b, k).length}</small></button>`).join('')}</div></div>` : ''}
  <div class="kasse">
    ${w.typ === 'einzel' && n > 1 ? '' : `<div class="einsatzreihe">${einsatzFeld(w.typ === 'einzel' ? w.einzel[w.tipps[0]] : w.einsatz, w.typ === 'einzel' ? w.tipps[0] : '')}</div>`}
    <div id="summen">${summen()}</div>
    <label class="spruch">Überzeug die anderen von deiner Wette<textarea rows="2" maxlength="160" data-feld="spruch" placeholder="Dein Spruch">${esc(entwurf.spruch)}</textarea></label>
    <div id="absenden">${absenden()}</div></div>`;
}

const posten = (t, loeschbar) => `<div class="kopfzeile"><small>${spiel[t.spiel].a.name} - ${spiel[t.spiel].b.name}</small>${loeschbar ? weg(t.id) : ''}</div><div class="zeile"><span>${t.titel}: <b>${t.label}</b></span><span class="quote">${zahl(t.quote)}</span></div>`;
const weg = id => `<button class="entf" data-tu="tipp" data-id="${id}" aria-label="Tipp entfernen">✕</button>`;
const mehrere = (x, loeschbar) => `<div class="kopfzeile"><small>${spiel[x.spiel].a.name} - ${spiel[x.spiel].b.name}</small>${x.widerspruch ? '' : `<span class="quote">${zahl(x.quote)}</span>`}</div>
  <ul class="strang">${x.tipps.map(t => `<li><span>${t.titel}: <b>${t.label}</b></span>${loeschbar ? weg(t.id) : ''}</li>`).join('')}</ul>`;

function boosterZeile(n) {
  if (n < 3) return `<p class="booster aus">Noch ${3 - n} ${n === 2 ? 'Spiel' : 'Spiele'} bis zum Kombi-Booster</p>`;
  return `<p class="booster"><b>KOMBI-BOOSTER</b><span>${n === 3 ? '0,5 bis 10 %. Mit noch einem Spiel bis zu 20 %' : '0,5 bis 20 %'}</span></p>`;
}

function summen() {
  const w = schein(), r = rechne(w);
  return `${w.typ === 'system' ? `<div class="zeile"><span>Gesamteinsatz</span><span>${r.anzahl} × ${euro(w.einsatz)} = ${euro(r.gesamteinsatz)}</span></div>` : w.typ === 'einzel' && r.anzahl > 1 ? `<div class="zeile"><span>Gesamteinsatz</span><span>${euro(r.gesamteinsatz)}</span></div>` : r.quote ? `<div class="zeile"><span>Gesamtquote</span><span class="quote">${zahl(r.quote)}</span></div>` : ''}
    <div class="zeile"><span>Möglicher Gewinn</span><span class="gewinn">${euro(r.gewinn)}</span></div>`;
}

function absenden() {
  const w = schein(), r = rechne(w), fehlt = MIN_SPRUCH - w.spruch.replace(/\s+/g, ' ').trim().length;
  const grund = r.widerspruch ? 'Zwei Auswahlen schließen sich aus. Entferne eine oder wechsle zu Einzel.'
    : w.typ === 'system' && !w.groessen.length ? 'Wähle mindestens ein System.'
    : r.gesamteinsatz > GUTHABEN ? `Du hast pro Runde ${euro(GUTHABEN)}.`
    : (w.typ === 'einzel' ? Object.values(w.einzel) : [w.einsatz]).some(c => !(c >= 10)) ? 'Mindesteinsatz 0,10 €.'
    : fehlt > 0 ? `Ohne Spruch keine Wette. Noch ${fehlt} Zeichen.` : '';
  return `<button class="knopf" data-tu="abgeben" ${grund ? 'disabled' : ''}>Wetten</button><p class="hinweis">${grund}</p>`;
}

/* Warten, Show, Abstimmung, Ergebnis */
function warteText() {
  const da = Object.keys(s.sitze), fehlt = da.filter(p => !s.wetten[p] && p !== ich).map(p => wer[p].name);
  if (da.length < 2) return 'Noch ist niemand sonst da.';
  return fehlt.length ? `${und(fehlt)} ${fehlt.length > 1 ? 'sind' : 'ist'} noch dran.` : 'Alle anderen sind fertig.';
}

function warten() {
  const bereit = kannStarten(s), da = Object.keys(s.sitze);
  const fehlt = da.filter(p => !s.wetten[p]).map(p => wer[p].name);
  return `<div><h1>${bereit ? 'Alle Wetten sind da' : 'Wette abgegeben'}</h1>
    <p class="vor">${bereit ? `${da.length} von ${SPIELER.length} spielen mit.` : fehlt.length ? `Es fehlt noch: ${und(fehlt)}.` : 'Es braucht mindestens zwei Spieler.'}</p></div>
  <ul class="liste">${SPIELER.map(({ id }) => {
    const sitz = s.sitze[id], w = s.wetten[id];
    return `<li class="person">${foto(id)}<span><b>${wer[id].name}${id === ich ? ' – du' : ''}</b><small>(${wer[id].titel})${siege(id)}</small></span><span class="haken">${w ? '✅ Fertig' : sitz ? 'Wählt noch' : 'Nicht da'}</span></li>`;
  }).join('')}</ul>
  <button class="knopf" data-tu="start" ${bereit ? '' : 'disabled'}>Show starten</button>
  <button class="knopf zwei" data-tu="zurueck">Meine Wette ändern</button>
  ${da.length < SPIELER.length ? '<button class="knopf zwei" data-tu="teilen">Link teilen</button>' : ''}`;
}

const siege = p => { const n = s.siege[p] || 0; return n ? `, ${n} ${n === 1 ? 'Sieg' : 'Siege'}` : ''; };
const typName = (w, r) => w.typ === 'einzel' ? (w.tipps.length > 1 ? `${w.tipps.length} Einzelwetten` : 'Einzelwette') : w.typ === 'kombi' ? `Kombi (${w.tipps.length})` : `System, ${r.anzahl} Wetten`;

function wettzettel(w) {
  const r = rechne(w);
  const zeilen = w.typ === 'einzel' ? w.tipps.map(t => `${posten(TIPPS[t])}${w.tipps.length > 1 ? `<small>Einsatz ${euro(w.einzel[t])}</small>` : ''}`) : r.beine.map(x => x.tipps.length > 1 ? mehrere(x) : posten(x.tipps[0]));
  return `<section class="karte zettel"><h2>${typName(w, r)}</h2>
    ${zeilen.map((z, i) => `<div class="posten" style="--i:${i}">${z}</div>`).join('')}
    ${r.quote ? `<div class="zeile"><span>Gesamtquote</span><span class="quote">${zahl(r.quote)}</span></div>` : ''}
    <div class="zeile"><span>Einsatz</span><span>${euro(r.gesamteinsatz)}</span></div>
    ${w.boost ? `<div class="zeile boost"><span>Kombi-Booster</span><b>+${prozent(w.boost)}</b></div>` : ''}
    <div class="zeile"><span>Möglicher Gewinn</span><span class="gewinn">${euro(r.gewinn)}</span></div></section>`;
}

function show() {
  const p = s.reihenfolge[s.index], w = s.wetten[p], letzte = s.index === s.reihenfolge.length - 1;
  return `<div class="buehne"><p>Wette ${s.index + 1} von ${s.reihenfolge.length}</p><div class="scheibe">${foto(p)}</div>
    <p><b>${voll(p)}</b></p><h1 class="zitat ${w.spruch.length > 60 ? 'lang' : ''}">„${esc(w.spruch)}“</h1></div>
  ${wettzettel(w)}
  <button class="knopf zwei" data-tu="vorlesen">🔊 Vorlesen</button>
  ${ich ? `<button class="knopf" data-tu="weiter">${letzte ? 'Zur Abstimmung' : 'Nächste Wette'}</button>
  <div class="emojis" role="group" aria-label="Wette kommentieren">${EMOJIS.map((e, i) => `<button data-tu="emoji" data-id="${i}" aria-label="Mit ${e} reagieren">${e}</button>`).join('')}</div>` : ''}`;
}

function abstimmen() {
  const meine = s.stimmen[ich], da = Object.keys(s.sitze), fehlt = da.filter(p => !s.stimmen[p]).map(p => wer[p].name);
  return `<div><h1>${meine ? 'Stimme abgegeben' : 'Welche Wette gewinnt?'}</h1><p class="vor">${meine ? `Es fehlt noch: ${und(fehlt)}.` : 'Eine Stimme, nicht für dich selbst.'}</p></div>
  <div class="liste">${s.reihenfolge.map(p => {
    const w = s.wetten[p];
    return `<button class="person" data-tu="stimme" data-p="${p}" ${p === ich || meine ? 'disabled' : ''}>${foto(p)}<span><b>${wer[p].name}</b><small>„${esc(w.spruch)}“</small><small>Möglicher Gewinn ${euro(rechne(w).gewinn)}</small></span>${meine === p ? '<span class="haken">Deine Stimme</span>' : p === ich ? '<span class="haken">Du</span>' : ''}</button>`;
  }).join('')}</div>
  ${meine ? '<button class="knopf zwei" data-tu="auszaehlen">Nicht länger warten, auszählen</button>' : ''}`;
}

function ergebnis() {
  const z = zaehle(s.stimmen), viele = s.sieger.length > 1, t = schlusstexte(s, netz.tag);
  return `<div class="buehne"><div class="sieger ${viele ? 'viele' : ''}">${s.sieger.map(p => `<div class="scheibe">${foto(p)}</div>`).join('')}</div>
    <h1>${viele ? `${und(s.sieger.map(p => wer[p].name))} gewinnen!` : `${wer[s.sieger[0]].name} gewinnt!`}</h1>
    ${s.sieger.map(p => `<p class="lob">${esc(t.lob[p])}</p><p>Möglicher Gewinn: <b>${euro(rechne(s.wetten[p]).gewinn)}</b></p>`).join('')}</div>
  ${s.verlierer.map(p => `<section class="roast"><div class="roastkopf">${foto(p)}<h2>Letzter Platz: ${voll(p)}</h2></div>${t.roast[p].map((x, i) => `<p style="--i:${i}">${esc(x)}</p>`).join('')}</section>`).join('')}
  <div><h2>Stimmen</h2></div>
  <ul class="liste">${[...s.reihenfolge].sort((a, b) => (z[b] || 0) - (z[a] || 0)).map(p => {
    const von = Object.keys(s.stimmen).filter(q => s.stimmen[q] === p).map(q => wer[q].name);
    return `<li class="person">${foto(p)}<span><b>${wer[p].name}</b><small>${von.length ? `Von ${und(von)}` : 'Keine Stimme'}</small></span><span class="quote">${z[p] || 0}</span></li>`;
  }).join('')}</ul>
  ${ich ? '<button class="knopf" data-tu="neu">Neue Runde</button>' : ''}`;
}

function menueInhalt() {
  const da = Object.keys(s.sitze);
  return `<div><h2>Menü</h2>
    ${da.length ? `<p>Ist jemand weg oder hat das Handy gewechselt? Dann gib den Platz frei.</p><ul class="liste">${da.map(p => `<li class="person">${foto(p)}<span><b>${wer[p].name}</b></span><button class="raus" data-tu="${p === ich ? 'geh' : 'raus'}" data-p="${p}">${p === ich ? 'Abmelden' : 'Freigeben'}</button></li>`).join('')}</ul>` : '<p>Noch niemand angemeldet.</p>'}
    ${ich && !['lobby', 'bauen'].includes(s.phase) ? '<button class="knopf zwei" data-tu="neu">Runde abbrechen, neu anfangen</button>' : ''}
    <button class="knopf zwei" data-tu="teilen">Link teilen</button>
    <button class="knopf" data-tu="zu">Schließen</button></div>`;
}

/* ---------- Zeichnen ---------- */

function zeichne() {
  s = berechne(netz.ereignisse());
  ich = SPIELER.map(p => p.id).find(p => s.sitze[p] === netz.ich);
  if (letzteRunde && s.runde > letzteRunde && warSchonDa) { entwurf = leer(); merken(); }
  letzteRunde = s.runde;
  const online = netz.bereit();
  warSchonDa ||= online;
  $('netz').textContent = online ? 'Live' : 'Verbinde …';
  $('netz').classList.toggle('weg', !online);
  $('menueKnopf').hidden = !warSchonDa;

  if (warSitz && !ich && !gehtFreiwillig) melde(s.sitze[warSitz] ? `Zu langsam, ${wer[warSitz].name} ist schon vergeben.` : 'Dein Platz wurde freigegeben.');
  warSitz = ich; gehtFreiwillig = false;

  const name = !warSchonDa ? 'laden' : s.phase === 'lobby' ? (ich ? 'lobby' : 'auswahl') : s.phase === 'bauen' ? (!ich ? 'auswahl' : s.wetten[ich] ? 'warten' : 'bauen') : !ich ? 'auswahl' : s.phase;
  const ansicht = `${name}:${s.runde}:${s.index}`;
  const html = { laden, auswahl, lobby, bauen, warten, show, abstimmen, ergebnis }[name]();
  if (menue.open) menue.innerHTML = menueInhalt();
  if (bogen.open && name !== 'bauen') bogen.close();
  if (html === letztesHtml) return;
  const neu = ansicht !== letzteAnsicht;

  const fokus = !neu && app.contains(document.activeElement) && document.activeElement.dataset?.tu ? { ...document.activeElement.dataset } : null;
  const roll = app.querySelector('.reiter')?.scrollLeft;
  letztesHtml = html; letzteAnsicht = ansicht;
  app.innerHTML = html;
  app.className = [name === 'bauen' && entwurf.tipps.length && 'mitLeiste', name === 'show' && 'mitEmojis', neu && 'auftritt'].filter(Boolean).join(' ');
  if (roll) app.querySelector('.reiter')?.scrollTo(roll, 0);
  if (fokus) finde(app, fokus)?.focus({ preventScroll: true });
  if (neu) {
    window.speechSynthesis?.cancel();
    document.querySelectorAll('.regen,.flug').forEach(x => x.remove());
    scrollTo(0, 0);
    if (name === 'ergebnis') regen();
  }
}
const finde = (wo, d) => [...wo.querySelectorAll(`[data-tu="${d.tu}"]`)].find(k => k.dataset.id === d.id && k.dataset.p === d.p && k.dataset.c === d.c);

// Entwurf geändert: Angebot und Schein neu zeichnen, Scrollposition und Fokus behalten
function geaendert() {
  merken();
  zeichne();
  if (!bogen.open) return;
  if (!entwurf.tipps.length) return bogen.close();
  const oben = bogen.scrollTop, fokus = bogen.contains(document.activeElement) && document.activeElement.dataset.tu ? { ...document.activeElement.dataset } : null;
  bogen.innerHTML = bogenInhalt();
  bogen.scrollTop = oben;
  if (fokus) finde(bogen, fokus)?.focus({ preventScroll: true });
}

function regen() {
  const r = document.createElement('div');
  r.className = 'regen';
  r.setAttribute('aria-hidden', 'true');
  r.innerHTML = Array.from({ length: 30 }, () => `<i style="left:${Math.random() * 96}%;animation-delay:${(Math.random() * 2).toFixed(2)}s">💶</i>`).join('');
  document.body.append(r);
  setTimeout(() => r.remove(), 6000);
}

// Ein Emoji steigt auf, mit dem Gesicht dessen, der es geschickt hat
function fliege(r) {
  if (s?.phase !== 'show' || !ich || r.r !== s.runde || r.i !== s.index || !EMOJIS[r.e] || !wer[r.p]) return;
  if (document.querySelectorAll('.flug').length > 50) return;
  const f = document.createElement('div');
  f.className = 'flug';
  f.setAttribute('aria-hidden', 'true');
  f.style.left = `${6 + Math.random() * 74}%`;
  f.style.setProperty('--x', `${Math.random() * 60 - 30}px`);
  f.innerHTML = `${EMOJIS[r.e]}${foto(r.p)}`;
  document.body.append(f);
  setTimeout(() => f.remove(), 2800);
}

function booster() {
  const b = document.createElement('div');
  b.className = 'boosterbild';
  b.setAttribute('aria-hidden', 'true');
  b.innerHTML = '<b>KOMBI<br>BOOSTER</b><span>AKTIVIERT</span>';
  document.body.append(b);
  setTimeout(() => b.remove(), 1500);
}

function vorlesen() {
  const p = s.reihenfolge[s.index], w = s.wetten[p], r = rechne(w);
  if (!window.speechSynthesis) return melde('Dieses Handy kann nicht vorlesen.');
  const satz = new SpeechSynthesisUtterance(`${wer[p].name}, ${wer[p].titel}. ${w.spruch}. ${w.tipps.map(t => `${TIPPS[t].titel}: ${TIPPS[t].label}`).join('. ')}. Einsatz ${euro(r.gesamteinsatz)}. Möglicher Gewinn ${euro(r.gewinn)}.`);
  satz.lang = 'de-DE';
  satz.onstart = () => { $('musik').volume = .2; }; // Musik leiser, solange vorgelesen wird
  satz.onend = satz.onerror = () => { $('musik').volume = 1; };
  speechSynthesis.cancel();
  speechSynthesis.speak(satz);
}

async function teilen() {
  menue.close();
  const link = location.href;
  try {
    if (navigator.share) return await navigator.share({ title: 'Dartwette', url: link });
    await navigator.clipboard.writeText(link);
    melde('Link kopiert.');
  } catch (e) { if (e.name !== 'AbortError') melde(`Link: ${link}`); }
}

/* ---------- Bedienung ---------- */

// Musik: läuft in Dauerschleife. Browser erlauben Ton erst nach dem ersten Tippen, deshalb startet sie spätestens dann.
const musik = $('musik');
let musikAn = true;
try { musikAn = localStorage.getItem('dartwette:musik') !== 'aus'; } catch { /* Standard: an */ }
function spieleMusik() {
  $('tonKnopf').textContent = musikAn ? '🔊' : '🔇';
  $('tonKnopf').setAttribute('aria-pressed', musikAn);
  if (!musikAn || document.hidden) musik.pause();
  else if (musik.paused) musik.play().catch(() => { /* wartet auf das erste Tippen */ });
}
document.addEventListener('visibilitychange', spieleMusik);

let letztesEmoji = 0;
const setzeEinsatz = (id, cent) => { if (id) entwurf.einzel[id] = cent; else entwurf.einsatz = cent; };

const tu = {
  nimm: d => sende('nimm', { p: d.p }),
  los: () => sende('los', { r: s.runde }),
  reiter(d) { reiter = d.id; zeichne(); },
  tipp(d) {
    const vorher = beine(entwurf.tipps).length;
    if (entwurf.tipps.includes(d.id)) { entwurf.tipps = entwurf.tipps.filter(t => t !== d.id); delete entwurf.einzel[d.id]; }
    else if (entwurf.tipps.length >= 20) return melde('Mehr als 20 Tipps passen nicht auf den Schein.');
    else {
      entwurf.tipps.push(d.id);
      if (entwurf.tipps.length === 2 && entwurf.typ === 'einzel') entwurf.typ = 'kombi';
    }
    const n = beine(entwurf.tipps).length;
    if (n !== vorher) entwurf.groessen = null;
    if (n === 3 && vorher === 2 && schein().typ === 'kombi' && !rechne(schein()).widerspruch) booster();
    geaendert();
  },
  bogen() { bogen.innerHTML = bogenInhalt(); bogen.showModal(); bogen.scrollTop = 0; },
  bogenZu: () => bogen.close(),
  leeren() { entwurf = { ...leer(), spruch: entwurf.spruch }; geaendert(); },
  typ(d) { entwurf.typ = d.id; geaendert(); },
  groesse(d) {
    const k = Number(d.id), jetzt = schein().groessen;
    entwurf.groessen = jetzt.includes(k) ? jetzt.filter(x => x !== k) : [...jetzt, k].sort();
    geaendert();
  },
  chip(d) { setzeEinsatz(d.id, Number(d.c)); geaendert(); },
  abgeben() {
    const w = pruefeWette(schein());
    if (w && sende('wette', { r: s.runde, w }) === true) bogen.close();
  },
  zurueck: () => sende('zurueck', { r: s.runde }),
  start: () => sende('start', { r: s.runde }),
  weiter: () => sende('weiter', { r: s.runde, von: s.index }),
  emoji(d) {
    if (Date.now() - letztesEmoji < 120) return;
    letztesEmoji = Date.now();
    netz.reagiere({ p: ich, e: Number(d.id), r: s.runde, i: s.index });
  },
  stimme: d => sende('stimme', { r: s.runde, p: d.p }),
  auszaehlen: () => sende('auszaehlen', { r: s.runde }),
  neu() { sende('neu', { r: s.runde }); menue.close(); },
  geh() { gehtFreiwillig = true; sende('geh'); menue.close(); },
  raus(d) { if (confirm(`${wer[d.p].name} wirklich freigeben?`) && s.sitze[d.p]) sende('raus', { p: d.p, wen: s.sitze[d.p] }); },
  menue() { menue.innerHTML = menueInhalt(); menue.showModal(); },
  zu: () => menue.close(),
  ton() {
    musikAn = !musikAn;
    try { localStorage.setItem('dartwette:musik', musikAn ? 'an' : 'aus'); } catch { /* egal */ }
  },
  vorlesen, teilen,
};

document.addEventListener('click', e => {
  if (e.target === bogen) bogen.close(); // Tippen neben den Schein
  const k = e.target.closest('[data-tu]');
  if (k && !k.disabled) tu[k.dataset.tu]?.(k.dataset);
  spieleMusik();
});
bogen.addEventListener('input', e => {
  const { feld, id } = e.target.dataset;
  if (feld === 'spruch') entwurf.spruch = e.target.value;
  else if (feld === 'einsatz') {
    const roh = e.target.value.trim().replace(',', '.');
    setzeEinsatz(id, /^\d+(\.\d{0,2})?$/.test(roh) ? Math.round(Number(roh) * 100) : 0);
    const g = bogen.querySelector(`[data-gewinn="${id}"]`);
    if (g) g.textContent = euro(entwurf.einzel[id] * TIPPS[id].quote);
    e.target.closest('.posten,.einsatzreihe').querySelectorAll('[data-tu=chip]').forEach(k => k.setAttribute('aria-pressed', Number(k.dataset.c) === (id ? entwurf.einzel[id] : entwurf.einsatz)));
  } else return;
  merken();
  $('summen').innerHTML = summen();
  $('absenden').innerHTML = absenden();
});
bogen.addEventListener('close', () => zeichne());

zeichne();
spieleMusik();
