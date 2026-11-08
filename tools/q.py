# -*- coding: utf-8 -*-
import json, os, re, sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'atoms.js')
raw = open(path, encoding='utf-8').read()
srcs = json.loads(raw.split('window.MMAP_SOURCES=')[1].split(';\nwindow.MMAP_ATOMS=')[0])
atoms = json.loads(raw.split('window.MMAP_ATOMS=')[1].rstrip(';\n'))

mode = sys.argv[1]
if mode == 'find':
    kw = sys.argv[2]
    pat = re.compile(kw)
    for s in srcs:
        if pat.search(s['t'] + ' ' + s['f']):
            print(f"{s['m']}\t{s['n']:>4}\t{s['bv']}\t{s['t'][:70]}")
elif mode == 'show':
    for m in sys.argv[2:]:
        s = next(x for x in srcs if x['m'] == m)
        print(f"\n=== {m} | {s['bv']} | {s['t'][:80]}")
        for a in atoms:
            if a['m'] == m and a['d'] == 1:
                print('  •', a['t'][:90])
