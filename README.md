# Dartwette

Kleines Partyspiel für fünf Freunde zur Darts-WM. Jeder wählt seinen Charakter und wartet in der Lobby, bis der Host (`HOST` in `inhalt.js`) die Runde startet. Dann baut jeder eine Wette mit Spielgeld (Einzel, Kombi oder System) und schreibt einen Spruch dazu. Alle Wetten werden gemeinsam vorgestellt und live mit Emojis kommentiert, danach wird abgestimmt. Kein echtes Geld.

## Ändern

Spieler, Quoten, Emojis, Lob und Roasts stehen in `inhalt.js`, die Fotos in `img/p1.jpg` bis `img/p5.jpg`, der Song ist `musik.m4a`.

Die Quoten für mehrere Tipps auf dasselbe Spiel sind geschätzt, alle anderen sind übernommen (Stand 17.12.2026).

## Technik

Statische Seite ohne Build-Schritt. Die Handys synchronisieren sich über zwei öffentliche MQTT-Broker (HiveMQ und EMQX). Was dort hineingeschrieben wird, ist nicht geheim, also keine privaten Daten in die Textfelder. Um 6 Uhr morgens beginnt ein neuer, leerer Spieltag.

Mehrere Gruppen trennt man mit `?raum=name` am Ende des Links.

Solo-Testversion mit Bots bauen: `python3 testversion/bauen.py ZIELDATEI`

Tests: `npm test`
