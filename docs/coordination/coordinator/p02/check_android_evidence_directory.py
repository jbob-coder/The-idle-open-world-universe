#!/usr/bin/env python3
"""Test actual P02 main entry prefix; no ADB or Android execution.
Usage: python3 check_android_evidence_directory.py <exact tools/check_p02_android_review.py>
--self-test uses the pinned verbatim excerpt (not the full source).
"""
import hashlib
import json
import sys
import tempfile
from pathlib import Path
from types import SimpleNamespace

SOURCE_BLOB = '4b232b4ff93c97c26aa6c8df8789e3df110aee3a'
PREFIX = '''def main(out):
    out.mkdir(parents=True,exist_ok=True)
    menu.adb("shell","am","start","-W","-n",PACKAGE+"/.MainActivity")
'''

def require(ok, message):
    if not ok:
        raise AssertionError(message)

def verify_source(path):
    raw = Path(path).read_bytes()
    require(hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest() == SOURCE_BLOB, 'source blob changed')
    require(raw.decode().count(PREFIX) == 1, 'entry prefix changed')

def run(prefix):
    results = []
    with tempfile.TemporaryDirectory(prefix='gs-evidence-') as d:
        root = Path(d)
        for kind in ('fresh', 'fresh_parent', 'empty', 'old_result', 'old_denial', 'file', 'symlink', 'dangling_symlink'):
            base = root / kind
            base.mkdir()
            out = base / 'play'
            if kind == 'fresh_parent':
                out = base / 'new' / 'play'
            elif kind in ('empty', 'old_result', 'old_denial'):
                out.mkdir()
                if kind == 'old_result':
                    (out/'result.json').write_text('{"result":"passed","old":true}')
                if kind == 'old_denial':
                    (out/'00-settings-first-denied.xml').write_text('old denial')
            elif kind == 'file':
                out.write_text('preserve existing file')
            elif kind in ('symlink','dangling_symlink'):
                target = base/'target'
                if kind == 'symlink':
                    target.mkdir()
                    (target/'result.json').write_text('{"result":"passed","old":true}')
                out.symlink_to(target, target_is_directory=True)
            calls=[]
            def adb(*args):
                calls.append(args)
                raise RuntimeError('injected launch failure')
            ns={'menu': SimpleNamespace(adb=adb), 'PACKAGE':'com.godseed.p02review'}
            exec(compile(prefix,'<review-main-prefix>','exec'),ns)
            failure=None
            try:
                ns['main'](out)
            except (OSError,RuntimeError) as e:
                failure=e
            fresh=kind in ('fresh','fresh_parent')
            expected_calls=1 if fresh else 0
            preserved=True
            if kind in ('old_result','symlink'):
                preserved=(out/'result.json').read_text()=='{"result":"passed","old":true}'
            elif kind=='old_denial':
                preserved=(out/'00-settings-first-denied.xml').read_text()=='old denial'
            elif kind=='file':
                preserved=out.read_text()=='preserve existing file'
            elif kind=='dangling_symlink':
                preserved=out.is_symlink() and not out.exists()
            correct=(len(calls)==expected_calls and failure is not None and preserved and (not fresh or not (out/'result.json').exists()))
            results.append({'case':kind,'pass':correct,'launch_calls':len(calls),'failure':type(failure).__name__})
    return results

def main():
    require(len(sys.argv)==2,'provide exact source path or --self-test')
    if sys.argv[1]!='--self-test':
        verify_source(sys.argv[1])
    baseline=run(PREFIX)
    corrected=run(PREFIX.replace('exist_ok=True','exist_ok=False'))
    print(json.dumps({'baseline':baseline,'corrected':corrected},indent=2))
    b=sum(x['pass'] for x in baseline); c=sum(x['pass'] for x in corrected)
    print(f'Baseline {b}/8; proposed {c}/8')
    require(b==4 and c==8, 'unexpected characterization')

if __name__=='__main__':
    main()
