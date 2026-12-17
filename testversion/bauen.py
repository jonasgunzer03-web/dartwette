"""Baut die Testversion mit Bots als eine einzige HTML-Datei.

python3 testversion/bauen.py ZIELDATEI [PFAD_ZU_ESBUILD]
"""
import base64, pathlib, subprocess, sys, tempfile
quelle = pathlib.Path(__file__).resolve().parent.parent
ziel = pathlib.Path(sys.argv[1])
esbuild = sys.argv[2:3] or ['npx', '--yes', 'esbuild']

def ersetze(text, alt, neu, anzahl=1):
    assert text.count(alt) == anzahl, (alt, text.count(alt))
    return text.replace(alt, neu)

def daten(typ, pfad):
    return f'data:{typ};base64,' + base64.b64encode(pathlib.Path(pfad).read_bytes()).decode()

with tempfile.TemporaryDirectory() as t:
    t = pathlib.Path(t)
    for name, von in [('app.js', 'app.js'), ('inhalt.js', 'inhalt.js'), ('spiel.js', 'spiel.js'), ('netz.js', 'testversion/netz.js')]:
        (t / name).write_text((quelle / von).read_text())
    js = ersetze((t / 'app.js').read_text(), 'src="img/${p}.jpg"', 'src="${BILDER[p]}"')
    js = ersetze(js, 'src="img/${p.id}.jpg"', 'src="${BILDER[p.id]}"')
    bilder = {p: daten('image/jpeg', quelle / 'img' / f'{p}.jpg') for p in ['p1', 'p2', 'p3', 'p4', 'p5']}
    (t / 'app.js').write_text(js)
    subprocess.run([*esbuild, t / 'app.js', '--bundle', '--format=iife', '--charset=utf8', '--target=safari15', f'--outfile={t / "fertig.js"}', '--log-level=warning'], check=True)
    js = f'const BILDER = {bilder!r};\n' + (t / 'fertig.js').read_text()
    subprocess.run(['afconvert', '-f', 'mp4f', '-d', 'aac', '-b', '96000', quelle / 'musik.m4a', t / 'musik.mp4'], check=True)
    musik = daten('audio/mp4', t / 'musik.mp4')
assert '</script' not in js.lower()

h = (quelle / 'index.html').read_text()
h = ersetze(h, '<title>Dartwette</title>', '<title>Dartwette Test</title>\n<meta name="claude:search" content="Testversion eines Partyspiels zur Darts-WM für das Handy. Man wählt einen Charakter, baut eine Wette mit Spielgeld und stimmt ab, die vier anderen Mitspieler sind Bots.">')
h = ersetze(h, 'img/icon.svg', daten('image/svg+xml', quelle / 'img/icon.svg'))
h = ersetze(h, '<link rel="stylesheet" href="stil.css">', '<style>\n' + (quelle / 'stil.css').read_text() + '''
.testleiste{display:flex;align-items:center;justify-content:center;gap:10px;padding:6px 16px;background:#ffc93c;color:#1b1712;font-size:15px}
.testleiste select{font:inherit;font-size:16px;min-height:40px;padding:4px 8px;border-radius:8px;border:1px solid #1b1712;background:#fff;color:#1b1712}
[data-tu=teilen]{display:none}
</style>''')
h = ersetze(h, '</header>\n', '''</header>
<label class="testleiste">Test mit Bots. Abstimmung:
  <select id="botwahl"><option value="zufall">Zufall</option><option value="sieg">Ich gewinne</option><option value="pleite">Ich verliere</option></select></label>
''')
h = ersetze(h, 'musik.m4a', musik)
h = ersetze(h, '<script src="vendor/mqtt.min.js"></script>\n', '')
h = ersetze(h, '<script type="module" src="app.js"></script>', '<script>\n' + js + '</script>')
ziel.write_text(h)
print('fertig:', ziel, len(h) // 1024, 'KB')
