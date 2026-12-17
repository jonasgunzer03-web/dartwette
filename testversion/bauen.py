"""Baut die Testversion mit Bots: python3 testversion/bauen.py ZIELORDNER"""
import pathlib, shutil, sys
quelle = pathlib.Path(__file__).resolve().parent.parent
ziel = pathlib.Path(sys.argv[1])
(ziel / 'img').mkdir(parents=True, exist_ok=True)
for name in ['app.js', 'inhalt.js', 'spiel.js', 'stil.css', 'musik.m4a']:
    shutil.copy(quelle / name, ziel / name)
for bild in (quelle / 'img').iterdir():
    shutil.copy(bild, ziel / 'img' / bild.name)
shutil.copy(quelle / 'testversion' / 'netz.js', ziel / 'netz.js')

def ersetze(text, alt, neu):
    assert text.count(alt) == 1, alt
    return text.replace(alt, neu)

h = (quelle / 'index.html').read_text()
h = ersetze(h, '<title>Dartwette</title>', '<title>Dartwette Test</title>\n<meta name="claude:search" content="Testversion eines Partyspiels zur Darts-WM für das Handy. Man wählt einen Charakter, baut eine Wette mit Spielgeld und stimmt ab, die vier anderen Mitspieler sind Bots.">')
h = ersetze(h, '<script src="vendor/mqtt.min.js"></script>\n', '')
h = ersetze(h, '</header>\n', '''</header>
<label class="testleiste">Test mit Bots. Abstimmung:
  <select id="botwahl"><option value="zufall">Zufall</option><option value="sieg">Ich gewinne</option><option value="pleite">Ich verliere</option></select></label>
''')
h = ersetze(h, '</head>', '''<style>
.testleiste{display:flex;align-items:center;justify-content:center;gap:10px;padding:6px 16px;background:#ffc93c;color:#1b1712;font-size:15px}
.testleiste select{font:inherit;font-size:16px;min-height:40px;padding:4px 8px;border-radius:8px;border:1px solid #1b1712;background:#fff;color:#1b1712}
[data-tu=teilen]{display:none}
</style>
</head>''')
(ziel / 'index.html').write_text(h)
print('fertig:', ziel)
