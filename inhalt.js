// Alles, was man ohne Programmieren ändern möchte: Spieler, Quoten, Emojis, Lob und Roasts.

export const SPIELER = [
  { id: 'p1', name: 'Georg', titel: 'Proudest white belt' },
  { id: 'p2', name: 'Lenny', titel: 'DJ Wurstfinger' },
  { id: 'p3', name: 'Jonas', titel: 'GunSir' },
  { id: 'p4', name: 'Matteo', titel: 'former soldier' },
  { id: 'p5', name: 'Bene', titel: 'Sven' },
];

// Wer die Runde aus der Lobby startet
export const HOST = 'p3';

export const EMOJIS = ['😹', '😂', '💀', '🤡', '🔥', '🤮', '🧢', '👏'];

// Fiktives Guthaben pro Runde, in Cent
export const GUTHABEN = 10000;
export const CHIPS = [200, 500, 1000, 2000];
export const MIN_SPRUCH = 10;

// Kombi-Booster: Zufallsaufschlag auf den Nettogewinn, nach Anzahl der Spiele im Schein (Prozent)
export const BOOSTER = { 3: [0.5, 10], 4: [0.5, 20] };

// Quoten vom 17.12.2026, nachmittags.
// ergebnis: 3-0, 3-1, 3-2, 0-3, 1-3, 2-3 | handicap und saetze: [Linie, Quote, Quote] | 180er und Checkout: A, Unentschieden/Keiner, B
export const SPIELE = [
  {
    id: 'm1', zeit: '20:15',
    a: { name: 'Bradley Brooks', kurz: 'B. Brooks', flagge: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', anteil: 69 }, b: { name: 'Paul Krohne', kurz: 'P. Krohne', flagge: '🇩🇪', anteil: 31 },
    sieger: [1.45, 2.75], ergebnis: [3.8, 3.55, 4.6, 9, 6.5, 6.25], handicap: [[-1.5, 1.94, 1.78], [1.5, 1.2, 4.25]],
    saetze: [[3.5, 1.38, 2.85], [4.5, 2.85, 1.38]], satz1: [1.58, 2.25], erste180: [1.56, 25, 2.3], meiste180: [1.43, 6.5, 4], summe180: [8.5, 1.94, 1.78], checkout: [1.64, 32, 2.2],
  },
  {
    id: 'm2', zeit: '21:15',
    a: { name: 'Jermaine Wattimena', kurz: 'J. Wattimena', flagge: '🇳🇱', anteil: 96 }, b: { name: 'Jesus Salate', kurz: 'J. Salate', flagge: '🇦🇷', anteil: 4 },
    sieger: [1.06, 8.5], ergebnis: [1.58, 3.5, 10.5, 20, 25, 25], handicap: [[-1.5, 1.12, 5.5], [1.5, 1.03, 10]],
    saetze: [[3.5, 2.2, 1.6], [4.5, 8, 1.06]], satz1: [1.15, 4.9], erste180: [1.44, 25, 2.65], meiste180: [1.32, 6.25, 5.3], summe180: [5.5, 1.7, 2.05], checkout: null,
  },
  {
    id: 'm3', zeit: '22:15',
    a: { name: 'Gerwyn Price', kurz: 'G. Price', flagge: '🏴󠁧󠁢󠁷󠁬󠁳󠁿', anteil: 99 }, b: { name: 'Raymond Smith', kurz: 'R. Smith', flagge: '🇦🇺', anteil: 1 },
    sieger: [1.14, 5.6], ergebnis: [2.1, 3.1, 6.5, 16, 14, 12.5], handicap: [[-1.5, 1.28, 3.5], [1.5, 1.07, 7.5]],
    saetze: [[3.5, 1.72, 2], [4.5, 5, 1.15]], satz1: [1.28, 3.4], erste180: [1.8, 25, 1.92], meiste180: [2, 5.8, 2.3], summe180: [8.5, 1.78, 1.96], checkout: [1.34, 32, 3.25],
  },
  {
    id: 'm4', zeit: '23:15',
    a: { name: 'Ricky Evans', kurz: 'R. Evans', flagge: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', anteil: 96 }, b: { name: 'Darryl Pilgrim', kurz: 'D. Pilgrim', flagge: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', anteil: 4 },
    sieger: [1.74, 2.05], ergebnis: [5, 4.2, 4.8, 6.5, 5, 5.3], handicap: [[-1.5, 2.45, 1.5], [1.5, 1.3, 3.25]],
    saetze: [[3.5, 1.35, 3], [4.5, 2.7, 1.42]], satz1: [1.76, 1.96], erste180: [1.74, 25, 2], meiste180: [1.82, 6, 2.55], summe180: [7.5, 1.92, 1.8], checkout: [1.78, 32, 2],
  },
];

// Platzhalter: {name} {spruch} {einsatz} {gewinn}
export const LOB = [
  '{name} hat geliefert. Der Rest war Vorprogramm.',
  'Kein Glück, kein Zufall. Einfach der beste Schein am Tisch.',
  '„{spruch}“ Und alle haben es geglaubt. Stark.',
  'So sieht das aus, wenn jemand Ahnung hat. Schaut genau hin.',
  'Klare Wette, klarer Spruch, klarer Sieg. Respekt.',
  'Viele Meinungen am Tisch, aber nur auf {name} muss man hören.',
  'Macht Platz. {name} kommt durch.',
];

// Jeder Verlierer bekommt drei Zeilen: eine persönliche, eine zur Wette, einen Schluss.
export const ROAST = {
  person: {
    p1: [
      'Proudest white belt. Andere nennen das den ersten Tag, du nennst es Karriere.',
      'Ein weißer Gürtel heißt: noch nichts gelernt. Passt hier auch perfekt.',
      'Auf der Matte klopfst du nach zehn Sekunden ab. Hättest du hier auch mal machen sollen.',
      'Der Gürtel hält wenigstens die Hose oben. Dein Tipp hält gar nichts.',
    ],
    p2: [
      'DJ Wurstfinger. Nach deinen Sets ist es genauso still wie nach deiner Wette.',
      'Mit den Fingern triffst du keinen Übergang, keinen Knopf und offensichtlich auch keinen Tipp.',
      'Normalerweise brauchst du ein ganzes Set, um den Raum zu leeren. Heute reichte ein Wettschein.',
      'Du bist der DJ, bei dem sich die Leute eine Pause wünschen. Für immer.',
    ],
    p3: [
      'GunSir. Großer Name, nur Platzpatronen.',
      'Du lässt extra eine App bauen und wirst darin Letzter. Das muss man erst mal schaffen.',
      'Sir nennt dich nur, wer noch Geld von dir kriegt.',
      'Eigene App, voller Heimvorteil, trotzdem Letzter.',
    ],
    p4: [
      'Former soldier. Nach diesem Schein wissen wir, warum former.',
      'Du hast gedient. Heute als abschreckendes Beispiel.',
      'Jede Truppe hat einen, dem man lieber nichts in die Hand gibt. Hi, Matteo.',
      'Keine Deckung, kein Plan, kein Treffer. Und jetzt auch keine Ehre.',
    ],
    p5: [
      'Sven. Nicht mal dein eigener Name wollte bei dir bleiben.',
      'Schieb es ruhig auf Sven. Ach nein, das bist ja auch du.',
      'Bene verliert, Sven verliert. Zwei Namen und kein einziger Gewinner dabei.',
      'Wir nennen dich Sven, weil uns der Name Bene für so was zu schade ist.',
    ],
  },
  wette: [
    'Du hattest ein leeres Textfeld und alle Zeit der Welt. Und dann kam „{spruch}“',
    'Mit {einsatz} Spielgeld hast du es geschafft, echten Schaden an deinem Ruf anzurichten.',
    '„{spruch}“ Das hast du getippt, noch mal gelesen und dann freiwillig abgeschickt.',
    'Das war keine Wette, das war ein Hilferuf mit Quote.',
    '{gewinn} wolltest du damit holen. Geholt hast du dir den letzten Platz.',
    'Das Geld ist fiktiv, die Blamage nicht.',
    'Sogar Spielgeld ist bei dir verschwendet.',
    'Deine Wette hat keiner verstanden, und keiner hat nachgefragt. Denk da mal drüber nach.',
  ],
  schluss: [
    'Wir haben übrigens nicht nur über die Wette abgestimmt.',
    'Das war kein schlechter Tag. Das ist dein Niveau.',
    'Lösch die App. Nicht wegen der App.',
    'Andere haben Pech. Du hast dich.',
    'Keiner hier ist überrascht. Das ist das eigentlich Traurige.',
    'Du bist der Grund, warum Buchmacher Ferienhäuser haben.',
    'Wenn Ahnung wehtun würde, wärst du komplett schmerzfrei.',
    'In jeder Gruppe gibt es einen. Jetzt haben wir es schriftlich.',
  ],
};
