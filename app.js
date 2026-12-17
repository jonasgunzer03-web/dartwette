import { SPIELER, SPIELE, QUATSCH, MAX_QUATSCH, EINSAETZE, NAMEN, ORAKEL, RISIKO } from './inhalt.js';
import { berechne, gesamtquote, kannStarten, pruefeWette, zaehle, TIPPS, QUATSCH_NACH_ID, EINSATZ_NACH_ID, MAX_MENGE } from './spiel.js';
import { verbinde } from './netz.js';

const $ = id => document.getElementById(id);
const app = $('app'), menue = $('menue');
const wer = Object.fromEntries(SPIELER.map(s => [s.id, s]));
const esc = t => String(t).replace(/[&<>"']/g, z => `&#${z.charCodeAt(0)};`);
const zahl = (x, n = 2) => x.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });
const eins = liste => liste[Math.floor(Math.random() * liste.length)];
const foto = (p, alt = '') => `<img class="foto" src="img/${p}.jpg" alt="${alt}" width="400" height="400">`;
const und = namen => new Intl.ListFormat('de').format(namen);
const menge = (n, einheit) => { const e = EINSATZ_NACH_ID[einheit]; return `${n.toLocaleString('de-DE')} ${n === 1 ? e.eins : e.viele}`; };
const gewinn = w => menge(Math.floor(w.menge * gesamtquote(w)), w.einheit);
const risiko = q => RISIKO.find(r => q < r.bis).text;

// ?raum=xyz trennt mehrere Gruppen. ?broker und ?ich gibt es nur zum Testen auf dem eigenen Rechner.
const url = new URLSearchParams(location.search);
const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
const raum = 'dartwette-7f3a9c41d2/' + ((url.get('raum') || 'stammtisch').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30) || 'stammtisch');
const profil = lokal ? url.get('ich') || '' : '';
const entwurfOrt = `dartwette:entwurf:${profil}`;

const leer = () => ({ tipps: [], quatsch: [], menge: 5, einheit: 'e1', name: '', grund: '' });
let entwurf = leer();
try { entwurf = { ...leer(), ...JSON.parse(localStorage.getItem(entwurfOrt)) }; } catch { /* leer lassen */ }
const merken = () => { try { localStorage.setItem(entwurfOrt, JSON.stringify(entwurf)); } catch { /* egal */ } };

let s, ich, letzteRunde = 0, letzteAnsicht = '', letztesHtml = '', warSitz = null, gehtFreiwillig = false, warSchonDa = false, meldeUhr;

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
});
const sende = (t, daten) => netz.sende(t, daten) || melde('Gerade keine Verbindung. Versuch es gleich noch mal.');

/* ---------- Ansichten ---------- */

const laden = () => `<div class="laden"><div class="scheibe"></div><div><h1>Pfeile werden gespitzt</h1><p class="vor">Verbinde mit den anderen Handys …</p></div></div>`;

function auswahl() {
  return `<div><h1>Wer bist du?</h1><p class="vor">${s.phase === 'bauen' ? 'Jeden gibt es nur einmal. Wer zuerst tippt, hat ihn.' : 'Die Runde läuft schon. Du kannst einsteigen und mitstimmen.'}</p></div>
  <div class="kaempfer">${SPIELER.map(p => {
    const weg = s.sitze[p.id];
    return `<button data-tu="nimm" data-p="${p.id}" class="${weg ? 'weg' : ''}" ${weg ? 'disabled' : ''}>
      <img src="img/${p.id}.jpg" alt="" width="400" height="400">${weg ? '<span class="stempel">Vergeben</span>' : ''}
      <div><span class="gross">${p.name}</span><small><b>${p.titel}</b></small><small>${p.spruch}</small></div></button>`;
  }).join('')}</div>
  <p class="fuss">Dein Charakter ist blockiert, obwohl du es bist? <button data-tu="menue" style="text-decoration:underline;padding:8px">Platz freigeben</button></p>
  <p class="fuss">Nur Spaß, kein echtes Geld.</p>`;
}

function tippKnopf(t) {
  return `<button class="tipp" data-tu="tipp" data-id="${t.id}" aria-pressed="${entwurf.tipps.includes(t.id)}"><span>${t.flagge} ${t.name}</span><span class="quote">${zahl(t.quote)}</span></button>`;
}

function bauen() {
  return `<div><h1>${wer[ich].name}, bau deine Wette</h1><p class="vor">${warteText()}</p></div>
  <section class="zettel"><h2>Wer gewinnt?</h2><p>Echte Quoten von heute, 16:09 Uhr. Mindestens ein Tipp, mehrere werden multipliziert.</p>
    ${SPIELE.map(m => `<div class="spiel"><span class="zeit">${m.zeit} Uhr</span>${tippKnopf(m.a)}${tippKnopf(m.b)}</div>`).join('')}</section>
  <section class="zettel"><h2>Quatsch obendrauf</h2><p>Frei erfunden, zählt trotzdem. Höchstens ${MAX_QUATSCH}.</p>
    ${QUATSCH.map(q => `<button class="quatsch" data-tu="quatsch" data-id="${q.id}" aria-pressed="${entwurf.quatsch.includes(q.id)}"><span>${q.text}</span><span class="quote">${zahl(q.quote)}</span></button>`).join('')}</section>
  <section class="zettel"><h2>Was setzt du?</h2>
    <div class="einheiten">${EINSAETZE.map(e => `<button data-tu="einheit" data-id="${e.id}" aria-pressed="${entwurf.einheit === e.id}" aria-label="${e.viele}">${e.icon}</button>`).join('')}</div>
    <div class="menge" id="mengeText">${menge(entwurf.menge, entwurf.einheit)}</div>
    <input type="range" min="1" max="${MAX_MENGE}" value="${entwurf.menge}" data-feld="menge" aria-label="Menge"></section>
  <section class="zettel"><h2>Verkauf uns den Schein</h2>
    <label>Name der Wette<input type="text" maxlength="40" data-feld="name" value="${esc(entwurf.name)}" placeholder="z. B. Kombi des Grauens" autocomplete="off"></label>
    <button class="klein" data-tu="wuerfleName">🎲 Namen würfeln</button>
    <label>Warum gewinnt das sicher?<textarea rows="4" maxlength="220" data-feld="grund" placeholder="Deine Expertenmeinung">${esc(entwurf.grund)}</textarea></label>
    <button class="klein" data-tu="orakel">🔮 Orakel befragen</button></section>
  <div class="schein"><div id="schein">${schein()}</div></div>`;
}

function schein() {
  if (!entwurf.tipps.length) return `<p>Noch kein Tipp auf dem Schein.</p><button class="knopf" disabled>Wette abgeben</button>`;
  const q = gesamtquote(entwurf);
  return `<div class="zeile"><span>Quote</span><span class="quote">${zahl(q)}</span></div>
    <div class="risiko">${risiko(q)}. Bringt ${gewinn(entwurf)}.</div>
    <button class="knopf" data-tu="abgeben">Wette abgeben</button>`;
}

function warteText() {
  const da = Object.keys(s.sitze), fehlt = da.filter(p => !s.wetten[p] && p !== ich).map(p => wer[p].name);
  if (da.length < 2) return 'Du bist noch allein. Schick den anderen den Link.';
  return fehlt.length ? `${und(fehlt)} ${fehlt.length > 1 ? 'basteln' : 'bastelt'} noch.` : 'Die anderen warten nur noch auf dich.';
}

function warten() {
  const bereit = kannStarten(s), da = Object.keys(s.sitze);
  const fehlt = da.filter(p => !s.wetten[p]).map(p => wer[p].name);
  return `<div><h1>${bereit ? 'Alle Scheine sind da' : 'Dein Schein liegt im Tresor'}</h1>
    <p class="vor">${bereit ? (da.length < SPIELER.length ? `${da.length} von ${SPIELER.length} sind dabei. Fehlt noch jemand? Dann wartet kurz.` : 'Alle fünf sind dabei. Bühne frei!') : fehlt.length ? `Es fehlt noch: ${und(fehlt)}.` : 'Es braucht mindestens zwei Spieler. Schick den anderen den Link.'}</p></div>
  <ul class="liste">${SPIELER.map(({ id, name }) => {
    const sitz = s.sitze[id], w = s.wetten[id];
    return `<li class="person">${foto(id)}<span><b>${name}${id === ich ? ' (du)' : ''}</b><small>${siege(id)}</small></span><span class="haken">${w ? '✅ Fertig' : sitz ? '✏️ Bastelt' : 'Nicht da'}</span></li>`;
  }).join('')}</ul>
  <button class="knopf" data-tu="start" ${bereit ? '' : 'disabled'}>Show starten</button>
  <button class="knopf zwei" data-tu="zurueck">Meine Wette ändern</button>
  ${da.length < SPIELER.length ? '<button class="knopf zwei" data-tu="teilen">Link teilen</button>' : ''}`;
}

const siege = p => { const n = s.siege[p] || 0; return n ? `${n} ${n === 1 ? 'Sieg' : 'Siege'} heute` : 'Noch sieglos'; };

function wettzettel(w) {
  const zeilen = [...w.tipps.map(t => [`${TIPPS[t].flagge} ${TIPPS[t].name} gewinnt`, TIPPS[t].quote]), ...w.quatsch.map(q => [QUATSCH_NACH_ID[q].text, QUATSCH_NACH_ID[q].quote])];
  return `<section class="zettel">
    ${w.grund ? `<p class="zitat">„${esc(w.grund)}“</p>` : ''}
    <ul class="tippliste">${zeilen.map(([t, q], i) => `<li style="--i:${i}"><span>${t}</span><span class="quote">${zahl(q)}</span></li>`).join('')}</ul>
    <div class="summe"><div class="zeile"><span>Gesamtquote</span><span class="quote">${zahl(gesamtquote(w))}</span></div>
      <div class="zeile"><span>Einsatz</span><span>${menge(w.menge, w.einheit)}</span></div>
      <div class="zeile"><span>Gewinn</span><span class="gewinn">${gewinn(w)}</span></div></div>
    <p style="margin:0">${risiko(gesamtquote(w))}</p></section>`;
}

function show() {
  const p = s.reihenfolge[s.index], w = s.wetten[p], letzte = s.index === s.reihenfolge.length - 1;
  return `<div class="buehne"><p>Wette ${s.index + 1} von ${s.reihenfolge.length}</p><div class="scheibe">${foto(p)}</div>
    <h1 style="overflow-wrap:anywhere">${esc(w.name)}</h1><p>von ${wer[p].name}, ${wer[p].titel}</p></div>
  ${wettzettel(w)}
  <button class="knopf zwei" data-tu="vorlesen">🔊 Dramatisch vorlesen</button>
  ${ich ? `<button class="knopf" data-tu="weiter">${letzte ? 'Zur Abstimmung' : 'Nächste Wette'}</button><p class="fuss">Blättert bei allen gleichzeitig weiter.</p>` : ''}`;
}

function abstimmen() {
  const meine = s.stimmen[ich], da = Object.keys(s.sitze), fehlt = da.filter(p => !s.stimmen[p]).map(p => wer[p].name);
  return `<div><h1>${meine ? 'Stimme ist drin' : 'Welche Wette gewinnt?'}</h1><p class="vor">${meine ? `Es fehlt noch: ${und(fehlt)}.` : 'Eine Stimme, und nicht für dich selbst. Wer was gewählt hat, seht ihr erst am Ende.'}</p></div>
  <div class="liste">${s.reihenfolge.map(p => {
    const w = s.wetten[p];
    return `<button class="person" data-tu="stimme" data-p="${p}" ${p === ich || meine ? 'disabled' : ''}>${foto(p)}<span><b>${esc(w.name)}</b><small>${wer[p].name}, Quote ${zahl(gesamtquote(w))}</small></span>${meine === p ? '<span class="haken">Deine Stimme</span>' : p === ich ? '<span class="haken">Deine eigene</span>' : ''}</button>`;
  }).join('')}</div>
  ${meine ? '<button class="knopf zwei" data-tu="auszaehlen">Nicht länger warten, auszählen</button>' : ''}`;
}

function ergebnis() {
  const z = zaehle(s.stimmen), viele = s.sieger.length > 1, w = s.wetten[s.sieger[0]];
  return `<div class="buehne"><div class="sieger ${viele ? 'viele' : ''}">${s.sieger.map(p => `<div class="scheibe">${foto(p)}</div>`).join('')}</div>
    <h1>${viele ? 'Gleichstand!' : `${wer[s.sieger[0]].name} gewinnt!`}</h1>
    <p style="overflow-wrap:anywhere">${viele ? `${und(s.sieger.map(p => wer[p].name))} teilen sich den Ruhm.` : `„${esc(w.name)}“ bringt theoretisch ${gewinn(w)}.`}</p></div>
  <ul class="liste">${[...s.reihenfolge].sort((a, b) => (z[b] || 0) - (z[a] || 0)).map(p => {
    const von = Object.keys(s.stimmen).filter(q => s.stimmen[q] === p).map(q => wer[q].name);
    return `<li class="person">${foto(p)}<span><b>${wer[p].name}</b><small>${von.length ? `Gewählt von ${und(von)}` : 'Niemand hat es verstanden'}</small><small>${siege(p)}</small></span><span class="quote">${z[p] || 0}</span></li>`;
  }).join('')}</ul>
  ${ich ? '<button class="knopf" data-tu="neu">Neue Runde</button>' : ''}`;
}

function menueInhalt() {
  const da = Object.keys(s.sitze);
  return `<div><h2>Menü</h2>
    ${da.length ? `<p>Wenn jemand weg ist oder das Handy gewechselt hat, gib den Platz frei:</p><ul class="liste">${da.map(p => `<li class="person">${foto(p)}<span><b>${wer[p].name}</b></span><button class="raus" data-tu="${p === ich ? 'geh' : 'raus'}" data-p="${p}">${p === ich ? 'Abmelden' : 'Freigeben'}</button></li>`).join('')}</ul>` : '<p>Noch niemand angemeldet.</p>'}
    ${ich && s.phase !== 'bauen' ? '<button class="knopf zwei" data-tu="neu">Runde abbrechen, neu anfangen</button>' : ''}
    <button class="knopf zwei" data-tu="teilen">Link teilen</button>
    <button class="knopf" data-tu="zu">Schließen</button></div>`;
}

/* ---------- Zeichnen ---------- */

function zeichne(eigene = false) {
  s = berechne(netz.ereignisse());
  ich = SPIELER.map(p => p.id).find(p => s.sitze[p] === netz.ich);
  if (letzteRunde && s.runde > letzteRunde && warSchonDa) { entwurf = leer(); merken(); }
  letzteRunde = s.runde;
  const online = netz.bereit();
  warSchonDa ||= online;
  $('netz').textContent = online ? 'Live' : 'Verbinde …';
  $('netz').classList.toggle('weg', !online);
  $('menueKnopf').hidden = !warSchonDa;

  if (warSitz && !ich && !gehtFreiwillig) melde(s.sitze[warSitz] ? `Zu langsam! ${wer[warSitz].name} hat sich gerade jemand anders geschnappt.` : 'Dein Platz wurde freigegeben. Such dir wieder einen aus.');
  warSitz = ich; gehtFreiwillig = false;

  const name = !warSchonDa ? 'laden' : s.phase === 'bauen' ? (!ich ? 'auswahl' : s.wetten[ich] ? 'warten' : 'bauen') : !ich ? 'auswahl' : s.phase;
  const ansicht = `${name}:${s.runde}:${s.index}`;
  const html = { laden, auswahl, bauen, warten, show, abstimmen, ergebnis }[name]();
  if (menue.open) menue.innerHTML = menueInhalt();
  if (html === letztesHtml) return;
  const neu = ansicht !== letzteAnsicht;

  if (!eigene && !neu && name === 'bauen' && app.contains(document.activeElement) && document.activeElement.matches('input,textarea')) {
    app.querySelector('.vor').textContent = warteText(); // Tippen nicht unterbrechen
    return;
  }
  const fokus = !neu && document.activeElement?.dataset?.tu ? { ...document.activeElement.dataset } : null;
  letztesHtml = html; letzteAnsicht = ansicht;
  app.innerHTML = html;
  app.className = name === 'bauen' ? 'mitSchein' : neu ? 'auftritt' : '';
  if (fokus) [...app.querySelectorAll(`[data-tu="${fokus.tu}"]`)].find(k => k.dataset.id === fokus.id && k.dataset.p === fokus.p)?.focus({ preventScroll: true });
  if (neu) {
    window.speechSynthesis?.cancel();
    document.querySelector('.regen')?.remove();
    scrollTo(0, 0);
    if (name === 'ergebnis') regen();
  }
}

function regen() {
  const icons = s.sieger.map(p => EINSATZ_NACH_ID[s.wetten[p].einheit].icon);
  const r = document.createElement('div');
  r.className = 'regen';
  r.setAttribute('aria-hidden', 'true');
  r.innerHTML = Array.from({ length: 36 }, () => `<i style="left:${Math.random() * 96}%;animation-delay:${(Math.random() * 2.5).toFixed(2)}s">${eins(icons)}</i>`).join('');
  document.body.append(r);
  setTimeout(() => r.remove(), 6500);
}

function vorlesen() {
  const p = s.reihenfolge[s.index], w = s.wetten[p];
  if (!window.speechSynthesis) return melde('Dieses Handy kann leider nicht vorlesen.');
  const satz = new SpeechSynthesisUtterance([
    `Meine Damen und Herren! ${wer[p].name}, ${wer[p].titel}, präsentiert: ${w.name}!`,
    w.grund,
    `Auf dem Schein: ${[...w.tipps.map(t => `${TIPPS[t].name} gewinnt`), ...w.quatsch.map(q => QUATSCH_NACH_ID[q].text)].join('. ')}.`,
    `Einsatz: ${menge(w.menge, w.einheit)}. Möglicher Gewinn: ${gewinn(w)}!`,
  ].filter(Boolean).join(' '));
  satz.lang = 'de-DE'; satz.rate = .95; satz.pitch = .7;
  speechSynthesis.cancel();
  speechSynthesis.speak(satz);
}

async function teilen() {
  const link = location.href;
  try {
    if (navigator.share) return await navigator.share({ title: 'Dartwette', text: 'Bau deine Wette, wir stimmen ab!', url: link });
    await navigator.clipboard.writeText(link);
    melde('Link kopiert.');
  } catch (e) { if (e.name !== 'AbortError') melde(`Link: ${link}`); }
}

/* ---------- Bedienung ---------- */

const tu = {
  nimm: d => sende('nimm', { p: d.p }),
  tipp(d) {
    const an = entwurf.tipps.includes(d.id);
    entwurf.tipps = entwurf.tipps.filter(t => TIPPS[t]?.spiel !== TIPPS[d.id].spiel);
    if (!an) entwurf.tipps.push(d.id);
    merken(); zeichne(true);
  },
  quatsch(d) {
    if (entwurf.quatsch.includes(d.id)) entwurf.quatsch = entwurf.quatsch.filter(q => q !== d.id);
    else if (entwurf.quatsch.length >= MAX_QUATSCH) return melde(`Mehr als ${MAX_QUATSCH} Mal Quatsch geht nicht.`);
    else entwurf.quatsch.push(d.id);
    merken(); zeichne(true);
  },
  einheit(d) { entwurf.einheit = d.id; merken(); zeichne(true); },
  wuerfleName() { entwurf.name = eins(NAMEN.filter(n => n !== entwurf.name)); merken(); zeichne(true); },
  orakel() { entwurf.grund = [ORAKEL.quelle, ORAKEL.befund, ORAKEL.fazit].map(eins).join(' '); merken(); zeichne(true); },
  abgeben() {
    const w = pruefeWette({ ...entwurf, name: entwurf.name.trim() || eins(NAMEN) });
    if (!w) return melde('Wähle mindestens einen Sieger aus.');
    sende('wette', { r: s.runde, w });
  },
  zurueck: () => sende('zurueck', { r: s.runde }),
  start: () => sende('start', { r: s.runde }),
  weiter: () => sende('weiter', { r: s.runde, von: s.index }),
  stimme: d => sende('stimme', { r: s.runde, p: d.p }),
  auszaehlen: () => sende('auszaehlen', { r: s.runde }),
  neu() { sende('neu', { r: s.runde }); menue.close(); },
  geh() { gehtFreiwillig = true; sende('geh'); menue.close(); },
  raus(d) { if (confirm(`${wer[d.p].name} wirklich freigeben?`) && s.sitze[d.p]) sende('raus', { p: d.p, wen: s.sitze[d.p] }); },
  menue() { menue.innerHTML = menueInhalt(); menue.showModal(); },
  zu: () => menue.close(),
  vorlesen, teilen,
};

document.addEventListener('click', e => {
  const k = e.target.closest('[data-tu]');
  if (k && !k.disabled) tu[k.dataset.tu]?.(k.dataset);
});
app.addEventListener('input', e => {
  const feld = e.target.dataset.feld;
  if (!feld) return;
  entwurf[feld] = feld === 'menge' ? Number(e.target.value) : e.target.value;
  merken();
  if (feld === 'menge') { $('mengeText').textContent = menge(entwurf.menge, entwurf.einheit); $('schein').innerHTML = schein(); }
});

zeichne();
