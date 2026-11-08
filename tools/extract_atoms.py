# -*- coding: utf-8 -*-
"""把 231 个 xmind 拆成原子节点，输出可直接被 HTML 引用的 JS 数据。"""
import json, os, re, zipfile, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'mindmaps')
OUT = os.path.join(ROOT, 'data')

def txt(t):
    if not isinstance(t, dict):
        return ''
    v = t.get('title')
    if isinstance(v, str):
        return v.strip()
    if v:
        return str(v).strip()
    return ''

def walk(topic, path, depth, out, m):
    kids = []
    ch = topic.get('children') or {}
    kids = ch.get('attached') or []
    for k in kids:
        if not isinstance(k, dict):
            continue
        s = txt(k)
        if s:
            note = ''
            n = k.get('notes') or {}
            if isinstance(n, dict):
                note = n.get('plain') or ''
                if isinstance(note, dict):
                    note = json.dumps(note, ensure_ascii=False)
                note = str(note).strip()
            out.append({
                'm': m, 'p': path[-4:], 't': s, 'd': depth,
                **({'n': note[:400]} if note else {})
            })
        walk(k, path + [s], depth + 1, out, m)

files = sorted([f for f in os.listdir(SRC) if f.lower().endswith('.xmind')])
atoms, sources = [], []
mi = 0
for f in files:
    fp = os.path.join(SRC, f)
    try:
        z = zipfile.ZipFile(fp)
        names = z.namelist()
        if 'content.json' in names:
            raw = z.read('content.json').decode('utf-8-sig')
            sheets = json.loads(raw)
        else:
            import xml.etree.ElementTree as ET
            x = ET.fromstring(z.read('content.xml'))
            def ln(tag):
                return tag.split('}')[-1]
            topics = []
            def collect(el):
                for ch in el:
                    if ln(ch.tag) == 'topic':
                        ttl = next((c for c in ch if ln(c.tag) == 'title'), None)
                        topics.append((ch, (ttl.text or '').strip() if ttl is not None else ''))
                    collect(ch)
            collect(x)
            sheets = [{'rootTopic': {'title': '（XMind8 旧格式）'}}]
            sheets[0]['_old'] = topics[0] if topics else None
        z.close()
    except Exception as e:
        print('ERR', f, e, file=sys.stderr)
        continue
    if isinstance(sheets, dict):
        sheets = [sheets]
    for sh in sheets:
        mi += 1
        m = 'M%03d' % mi
        if '_old' in sh:
            el, r = sh['_old'] if sh['_old'] else (None, '（旧格式）')
            bvm = re.search(r'BV[0-9A-Za-z]{10}', f)
            sources.append({'m': m, 'f': f, 's': '（旧格式）', 'bv': bvm.group(0) if bvm else '',
                            't': r, 'n': 0})
            start = len(atoms)
            if el is not None:
                def walk_old(node, path, depth):
                    for ch in node:
                        tag = ln(ch.tag)
                        if tag == 'topic':
                            ttl = next((c for c in ch if ln(c.tag) == 'title'), None)
                            s = (ttl.text or '').strip() if ttl is not None else ''
                            if s:
                                atoms.append({'m': m, 'p': path[-4:], 't': s, 'd': depth})
                            walk_old(ch, path + [s], depth + 1)
                        else:
                            walk_old(ch, path, depth)
                walk_old(el, [r], 1)
            sources[-1]['n'] = len(atoms) - start
            continue
        root = sh.get('rootTopic') or {}
        r = txt(root) or sh.get('title', '')
        bvm = re.search(r'BV[0-9A-Za-z]{10}', r + ' ' + f)
        sources.append({
            'm': m, 'f': f, 's': sh.get('title', ''), 'bv': bvm.group(0) if bvm else '',
            't': r, 'n': len(atoms)
        })
        walk(root, [r], 1, atoms, m)
        sources[-1]['n'] = len(atoms) - sources[-1]['n']

with open(os.path.join(OUT, 'atoms.js'), 'w', encoding='utf-8') as fp:
    fp.write('window.MMAP_SOURCES=')
    json.dump(sources, fp, ensure_ascii=False, separators=(',', ':'))
    fp.write(';\nwindow.MMAP_ATOMS=')
    json.dump(atoms, fp, ensure_ascii=False, separators=(',', ':'))
    fp.write(';\n')

print('sources', len(sources), 'atoms', len(atoms))
print('size MB', round(os.path.getsize(os.path.join(OUT, 'atoms.js')) / 1048576, 2))
