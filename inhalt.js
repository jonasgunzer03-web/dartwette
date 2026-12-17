// Alles, was man ohne Programmieren ändern möchte: Spieler, Quoten, Sprüche.

export const SPIELER = [
  { id: 'p1', name: 'Georg', titel: 'Der Pizzakarton-Prophet', spruch: 'Tippt grundsätzlich erst nach der zweiten Pizza.' },
  { id: 'p2', name: 'Lenny', titel: 'Der Wildnis-Wetter', spruch: 'Hat die Quote drei Tage lang zu Fuß gesucht.' },
  { id: 'p3', name: 'Jonas', titel: 'Der Wohnzimmer-Weltmeister', spruch: 'Eigenes Board an der Wand. Die Wand weiß davon.' },
  { id: 'p4', name: 'Matze', titel: 'Der Bart der Wahrheit', spruch: 'Bart aus der App, Tipps aus dem Bauch.' },
  { id: 'p5', name: 'Bene', titel: 'Die Tischtennis-Leihgabe', spruch: 'Fragt, wann beim Darts der Aufschlag wechselt.' },
];

// Quoten aus den Screenshots vom 17.12.2026, 16:09 Uhr
export const SPIELE = [
  { id: 'm1', zeit: '20:15', a: { id: 'm1a', name: 'Bradley Brooks', flagge: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', quote: 1.45 }, b: { id: 'm1b', name: 'Paul Krohne', flagge: '🇩🇪', quote: 2.75 } },
  { id: 'm2', zeit: '21:15', a: { id: 'm2a', name: 'Jermaine Wattimena', flagge: '🇳🇱', quote: 1.06 }, b: { id: 'm2b', name: 'Jesus Salate', flagge: '🇦🇷', quote: 8.5 } },
  { id: 'm3', zeit: '22:15', a: { id: 'm3a', name: 'Gerwyn Price', flagge: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', quote: 1.14 }, b: { id: 'm3b', name: 'Raymond Smith', flagge: '🇦🇺', quote: 5.6 } },
  { id: 'm4', zeit: '23:15', a: { id: 'm4a', name: 'Ricky Evans', flagge: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', quote: 1.74 }, b: { id: 'm4b', name: 'Darryl Pilgrim', flagge: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', quote: 2.05 } },
];

// Frei erfundene Zusatzwetten
export const QUATSCH = [
  { id: 'q1', text: 'Im Publikum sitzt eine Banane', quote: 1.01 },
  { id: 'q2', text: 'Einer von uns sagt: „Den hätte ich auch getroffen“', quote: 1.02 },
  { id: 'q3', text: 'Ein Bier kippt um, bevor der erste Pfeil fliegt', quote: 1.8 },
  { id: 'q4', text: 'Mama ruft genau beim Matchdart an', quote: 3.5 },
  { id: 'q5', text: 'Ein Pfeil landet in einer Currywurst', quote: 26 },
  { id: 'q6', text: 'Die Dartscheibe bittet um eine Pause', quote: 44 },
  { id: 'q7', text: 'Eine Taube gewinnt den dritten Satz', quote: 180 },
];
export const MAX_QUATSCH = 3;

export const EINSAETZE = [
  { id: 'e1', eins: 'Döner', viele: 'Döner', icon: '🥙' },
  { id: 'e2', eins: 'Kasten Bier', viele: 'Kästen Bier', icon: '🍻' },
  { id: 'e3', eins: 'Stunde Abwasch', viele: 'Stunden Abwasch', icon: '🧽' },
  { id: 'e4', eins: 'Pfandflasche', viele: 'Pfandflaschen', icon: '♻️' },
  { id: 'e5', eins: 'Rolle Klopapier', viele: 'Rollen Klopapier', icon: '🧻' },
  { id: 'e6', eins: 'Schüssel Kartoffelsalat', viele: 'Schüsseln Kartoffelsalat', icon: '🥔' },
  { id: 'e7', eins: 'ungenutzter Monat Fitnessstudio', viele: 'ungenutzte Monate Fitnessstudio', icon: '🏋️' },
  { id: 'e8', eins: 'einzelne Socke', viele: 'einzelne Socken', icon: '🧦' },
];

export const NAMEN = [
  'Operation Kontoauszug', 'Kombi des Grauens', 'Doppel 16 und Schwamm drüber', 'Der Dispo lebt',
  'Triple-Pech', 'Oma hat Nein gesagt', 'Bulls Eier', 'Der heilige Wettschein', 'Ein Pfeil für Mutti',
  'Das wird teuer', 'Checkout ins Elend', 'Vertrau mir, Bruder', 'Codename Currywurst',
  'Letzter Bus nach Ally Pally', 'Schein oder nicht sein',
];

export const ORAKEL = {
  quelle: [
    'Mein Horoskop sagt:', 'Der Mann vom Dönerladen schwört:', 'Aus einer Studie, die ich geträumt habe:',
    'Meine Oma hat es ausgependelt:', 'Ein Typ an der Tankstelle meinte:', 'Steht so im Kaffeesatz:',
    'Mein Navi hat plötzlich gesagt:', 'Quelle: Vertrauen Sie mir.',
  ],
  befund: [
    'Der Mond steht heute im Doppel 16.', 'Wer links wirft, hat rechts noch Platz.',
    'Das Board hängt drei Millimeter zu optimistisch.', 'Statistisch gesehen trifft immer irgendwer irgendwas.',
    'Der Außenseiter hat die schöneren Schuhe.', 'Bei Vollmond zählt die 20 doppelt.',
    'Der Favorit hat mittags nur Salat gegessen.', 'Die Triple 20 fühlt sich heute einsam.',
  ],
  fazit: [
    'Da kann gar nichts schiefgehen.', 'Ich habe den Gewinn schon ausgegeben.', 'Rückfragen bitte an meinen Anwalt.',
    'Das ist kein Tipp, das ist ein Naturgesetz.', 'Wer dagegen wettet, zahlt den Nachtisch.',
    'Ich würde mein Fahrrad drauf setzen, aber das ist weg.', 'Mathe ist auch nur eine Meinung.',
  ],
};

export const RISIKO = [
  { bis: 1.5, text: 'Rentnerwette: aufregend wie Filterkaffee' },
  { bis: 4, text: 'Solide: passt noch ins Haushaltsbuch' },
  { bis: 15, text: 'Mutig: die Bankberaterin runzelt die Stirn' },
  { bis: 80, text: 'Wahnsinn: der Dispo hat gekündigt' },
  { bis: 1000, text: 'Größenwahn: Notar ist informiert' },
  { bis: Infinity, text: 'Physikalisch fragwürdig: NASA rechnet nach' },
];
