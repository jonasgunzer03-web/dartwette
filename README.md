# Dartwette

Kleines Partyspiel für fünf Freunde zur Darts-WM. Jeder wählt seinen Charakter, baut eine Wette mit fiktivem Einsatz, alle Wetten werden gemeinsam vorgestellt, danach wird abgestimmt. Kein echtes Geld.

## Ändern

Spieler, Quoten, Einsätze und Sprüche stehen in `inhalt.js`, die Fotos in `img/p1.jpg` bis `img/p5.jpg`.

## Technik

Statische Seite ohne Build-Schritt. Die Handys synchronisieren sich über zwei öffentliche MQTT-Broker (HiveMQ und EMQX). Was dort hineingeschrieben wird, ist nicht geheim, also keine privaten Daten in die Textfelder. Um 6 Uhr morgens beginnt ein neuer, leerer Spieltag.

Mehrere Gruppen trennt man mit `?raum=name` am Ende des Links.

Tests: `npm test`
