# Nimmt die Stimme eines Posts in zwei Hälften gleichzeitig auf (halbe Wartezeit, je 2 Kerne, ca. 5 GB Speicher pro Hälfte).
# Aufruf vor szene.js: python3 stimme/parallel.py posts/<datei>.json   (szene.js übernimmt danach die fertige Aufnahme)
import sys, os, json, subprocess
post = json.load(open(sys.argv[1])); lines = post['video']['voice']
d = os.path.join('out', post['id']); os.makedirs(d, exist_ok=True)
py = os.environ.get('STIMME_PY', '/tmp/cb/bin/python'); here = os.path.dirname(os.path.abspath(__file__))
half = (len(lines) + 1) // 2; jobs = []
for n, part in enumerate((lines[:half], lines[half:])):
    t = f'{d}/teil{n}.txt'; open(t, 'w', encoding='utf-8').write('\n'.join(part))
    jobs.append(subprocess.Popen([py, os.path.join(here, 'sprechen.py'), t, f'{d}/teil{n}.wav'], env={**os.environ, 'OMP_NUM_THREADS': '2'}))
if any([j.wait() for j in jobs]): sys.exit('Aufnahme fehlgeschlagen')
sub = lambda n, e: f'{d}/teil{n}.{e}'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', sub(0, 'wav'), '-i', sub(1, 'wav'), '-filter_complex', '[0][1]concat=n=2:v=0:a=1', '-c:a', 'pcm_s16le', f'{d}/voice.wav'], check=True)
a, b = json.load(open(sub(0, 'json'))), json.load(open(sub(1, 'json')))
off = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', sub(0, 'wav')]))
for t in b: t['start'] = round(t['start'] + off, 2); t['end'] = round(t['end'] + off, 2)
json.dump(a + b, open(f'{d}/voice.json', 'w'), ensure_ascii=False, indent=1)
open(f'{d}/voice.txt', 'w', encoding='utf-8').write('\n'.join(lines))
for n in (0, 1):
    for e in ('txt', 'wav', 'json'): os.remove(sub(n, e))
