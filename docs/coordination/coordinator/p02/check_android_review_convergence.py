#!/usr/bin/env python3
"""Offline combined Android harness regression. No device or ADB access.
Run with exact original P02 and common source files; run() also accepts excerpts.
"""
import ast
import hashlib
import re
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path
from types import SimpleNamespace

P02_BLOB = '4b232b4ff93c97c26aa6c8df8789e3df110aee3a'
COMMON_BLOB = 'e730d1b7a678f45b0f5d31d74e75202b89118c8a'
PACKAGE = 'com.godseed.p02review'
EDITS = (
    ('        try:\n            tree, screen = capture(out, name)\n', '        tree, screen = capture(out, name)\n        try:\n'),
    ('            return menu.bounds(node)', '            box = menu.bounds(node)'),
    ('    raise AssertionError(name+": "+str(last))', '        else:\n            menu.require(menu.contains((0, 0, *screen.size), box), "Target outside verified display")\n            return box\n    raise AssertionError(name+": "+str(last))'),
    ('    out.mkdir(parents=True,exist_ok=True)', '    out.mkdir(parents=True,exist_ok=False)'),
    ('            if scrolling and attempt >= 1:', '            if scrolling and 1 <= attempt < 11:'),
)


def require(ok, message):
    if not ok:
        raise AssertionError(message)


def blob(raw):
    return hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()


def transform(source):
    for old, new in EDITS:
        require(source.count(old) == 1, 'source drift: '+old)
        source = source.replace(old, new)
    return source


def extract(source, names):
    return '\n\n'.join(ast.get_source_segment(source, n) for n in ast.parse(source).body if isinstance(n, ast.FunctionDef) and n.name in names)


def run(p02, common):
    ns = {'PACKAGE': PACKAGE, 're': re}
    exec(extract(common, {'require','bounds','contains','find_button'}), ns)
    cases = [
        ('foreign', ['foreign'], 'button', False, 0),
        ('geometry', ['geometry'], 'button', False, 0),
        ('foreign after miss', ['missing','foreign'], 'button', False, 0),
        ('geometry after miss', ['missing','geometry'], 'button', False, 0),
        ('overflow after miss', ['missing','overflow'], 'button', False, 0),
        ('overflow edit', ['overflow'], 'edit', False, 0),
        ('valid button', ['valid'], 'button', True, 0),
        ('edge button', ['edge'], 'button', True, 0),
        ('valid edit', ['valid'], 'edit', True, 0),
        ('valid scroll', ['missing','missing','valid'], 'button', True, 1),
        ('bounded missing', ['missing'], 'button', False, 10),
    ]
    counts = []
    for name, source in [('original',p02), ('combined',transform(p02))]:
        body = extract(source, {'matching','button','capture','swipe','locate','press','enter'})
        passed = 0
        for label, frames, kind, allowed, expected_swipes in cases:
            calls=[]; taps=[]; captures=[]
            def capture(*args):
                state=frames[min(len(captures),len(frames)-1)]; captures.append(state)
                root=ET.Element('hierarchy')
                rect={'overflow':'[1070,10][1200,80]','edge':'[1000,2300][1080,2340]'}.get(state,'[10,10][80,80]')
                ET.SubElement(root,'node',package='foreign.app' if state=='foreign' else PACKAGE, text='Other' if state=='missing' else 'Target', **{'class':'android.widget.Button' if kind=='button' else 'android.widget.EditText','clickable':'true','enabled':'true','bounds':rect})
                return root,SimpleNamespace(size=(720,1280) if state=='geometry' else (1080,2340))
            menu=SimpleNamespace(**{k:ns[k] for k in ('require','bounds','contains','find_button')},capture=capture,tap=taps.append,adb=lambda *a:calls.append(a))
            scope={'PACKAGE':PACKAGE,'menu':menu,'time':SimpleNamespace(sleep=lambda _:None)}
            exec(body,scope)
            try:
                if kind=='button': scope['press'](None,'test','Target',True)
                else: scope['enter'](None,'test','Target','fixture')
                accepted=True
            except AssertionError:
                accepted=False
            swipes=sum(a[:3]==('shell','input','swipe') for a in calls)
            edits=sum(a[:3] in [('shell','input','text'),('shell','input','keyevent')] for a in calls)
            ok=(accepted==allowed and len(taps)==int(allowed) and swipes==expected_swipes and edits==(2 if allowed and kind=='edit' else 0))
            if label=='bounded missing': ok=ok and len(captures)==12
            passed+=ok
            print(name,label,'PASS' if ok else 'FAIL',f'taps={len(taps)} swipes={swipes} edits={edits}')
        # Execute only the exact first two statements from main, stopping at injected launch.
        main=next(n for n in ast.parse(source).body if isinstance(n,ast.FunctionDef) and n.name=='main')
        main.body=main.body[:2]
        program=compile(ast.fix_missing_locations(ast.Module(body=[main],type_ignores=[])),'<entry>','exec')
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            for label in ('fresh','existing-result','symlink'):
                out=root/label; launches=[]
                if label=='existing-result': out.mkdir(); (out/'result.json').write_text('old pass')
                if label=='symlink': out.symlink_to(root/'existing-result',target_is_directory=True)
                def launch(*args): launches.append(args); raise RuntimeError('injected launch failure')
                scope={'menu':SimpleNamespace(adb=launch),'PACKAGE':PACKAGE}
                exec(program,scope)
                try: scope['main'](out)
                except (OSError,RuntimeError): pass
                expected=label=='fresh'
                ok=len(launches)==int(expected) and (not (out/'result.json').exists() if expected else (out/'result.json').read_text()=='old pass')
                passed+=ok
                print(name,label,'PASS' if ok else 'FAIL',f'launches={len(launches)}')
        counts.append(passed)
        print(name,f'{passed}/14')
    require(counts==[5,14],f'unexpected results {counts}')


if __name__=='__main__':
    require(len(sys.argv)==3,'provide original P02 and common source paths')
    p,c=[Path(p).read_bytes() for p in sys.argv[1:]]
    require(blob(p)==P02_BLOB and blob(c)==COMMON_BLOB,'source hash mismatch')
    run(p.decode(),c.decode())
