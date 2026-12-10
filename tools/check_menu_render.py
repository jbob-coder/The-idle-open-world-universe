#!/usr/bin/env python3
"""Compare the installed APK's live Android screenshot and accessibility tree to reference 10."""
import argparse
import json
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

LABELS = ('NEW GAME', 'CONTINUE', 'SETTINGS', 'EXIT')
ROWS = (801, 936, 1073, 1210)
PACKAGE = 'com.godseed.ui01review'


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def bounds(node):
    values = re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', node.attrib.get('bounds', ''))
    require(values is not None, 'Invalid native bounds')
    x, y, r, b = map(int, values.groups())
    require(r > x and b > y, 'Empty native bounds')
    return x, y, r, b


def contains(outer, inner):
    return outer[0] <= inner[0] < inner[2] <= outer[2] and outer[1] <= inner[1] < inner[3] <= outer[3]


def find(root, label):
    nodes = [n for n in root.iter('node') if n.get('content-desc') == label or n.get('text') == label]
    require(len(nodes) == 1, f'Expected exactly one native {label}, got {len(nodes)}')
    return nodes[0]


def find_button(root, label):
    nodes = [n for n in root.iter('node') if (n.get('content-desc') == label or n.get('text') == label) and n.get('package') == PACKAGE and n.get('class') == 'android.widget.Button' and n.get('clickable') == 'true' and n.get('enabled') == 'true']
    require(len(nodes) == 1, f'Expected exactly one enabled native button {label}, got {len(nodes)}')
    return nodes[0]


def verify(reference, screenshot, root, density):
    require(reference.size == (1024, 1536), 'Wrong reference dimensions')
    require(screenshot.size == (1080, 2340), 'Wrong device profile')
    art_node = find(root, 'GODSEED')
    require(art_node.get('package') == PACKAGE, 'Wrong foreground application')
    rect = bounds(art_node)
    screen = (0, 0, *screenshot.size)
    require(contains(screen, rect), 'Image extends outside screenshot')
    scrolls = [bounds(n) for n in root.iter('node') if n.get('class') == 'android.widget.ScrollView' and contains(bounds(n), rect)]
    require(len(scrolls) == 1, 'Cannot identify unique visible menu viewport')
    viewport = scrolls[0]
    require(contains(screen, viewport), 'Viewport outside screenshot')
    x, y, r, b = viewport
    w, h = r-x, b-y
    require(w >= 0.85*screenshot.width and h >= 0.75*screenshot.height, 'Unexpectedly small viewport')
    expected_width = min(w, h*2/3, 600*density)
    expected_height = expected_width*1.5
    expected = (x+(w-expected_width)/2, y+(h-expected_height)/2, r-(w-expected_width)/2, b-(h-expected_height)/2)
    require(max(abs(a-b) for a,b in zip(rect, expected)) <= 5, f'Wrong image bounds: {rect}, expected {expected}')
    ax, ay, ar, ab = rect
    scale = (ar-ax)/1024
    controls = {}
    previous = None
    for label, cy in zip(LABELS, ROWS):
        node = find(root, label)
        box = bounds(node)
        require(node.get('package') == PACKAGE and contains(rect, box), f'{label}: wrong package or out-of-art target')
        require(box[2]-box[0] >= 48*density-2 and box[3]-box[1] >= 48*density-2, f'{label}: undersized target')
        require(abs((box[0]+box[2])/2-(ax+512*scale)) <= 5 and abs((box[1]+box[3])/2-(ay+cy*scale)) <= 5, f'{label}: misaligned target')
        require(previous is None or box[1] >= previous[3]-1, f'{label}: overlapping target')
        require(node.get('enabled') == ('false' if label == 'CONTINUE' else 'true'), f'{label}: wrong fresh-install enabled state')
        if label != 'CONTINUE':
            require(node.get('clickable') == 'true', f'{label}: not clickable')
        controls[label] = box
        previous = box
    # Test enabled buttons independently; global tile averages can hide stale shadows.
    for label, cy in zip(LABELS, ROWS):
        box = (round(ax+280*scale), round(ay+(cy-35)*scale), round(ax+744*scale), round(ay+(cy+35)*scale))
        actual_button = screenshot.crop(box).convert('RGB').resize((116, 18), Image.Resampling.LANCZOS)
        expected_button = reference.crop((280, cy-35, 744, cy+35)).convert('RGB')
        if label == 'CONTINUE':
            expected_button = Image.blend(expected_button, Image.new('RGB', expected_button.size, '#100b18'), 153/255)
        expected_button = expected_button.resize((116, 18), Image.Resampling.LANCZOS)
        delta = ImageChops.difference(expected_button, actual_button)
        mean = sum(sum(pixel)/3 for pixel in delta.getdata())/(116*18)
        require(mean <= 7, f'{label}: unexpected resting shadow/disabled shade (MAE {mean:.2f})')
    # Downsample both actual and expected, allowing platform interpolation differences.
    # Exclude only the known disabled Continue overlay, never the top/bottom/side edges.
    size = (128, 192)
    expected_image = reference.convert('RGB').resize(size, Image.Resampling.LANCZOS)
    actual_image = screenshot.crop(rect).convert('RGB').resize(size, Image.Resampling.LANCZOS)
    differences = ImageChops.difference(expected_image, actual_image)
    tiles = []
    for ty in range(6):
        for tx in range(4):
            samples = []
            for yy in range(ty*32, (ty+1)*32):
                for xx in range(tx*32, (tx+1)*32):
                    if 26 <= xx <= 102 and 106 <= yy <= 128:
                        continue
                    samples.append(sum(differences.getpixel((xx, yy)))/3)
            require(len(samples) >= 200, 'Too much of reference excluded')
            mean = sum(samples)/len(samples)
            high = sum(v > 35 for v in samples)/len(samples)
            require(mean <= 12 and high <= 0.10, f'Image tile {tx},{ty} mismatch: MAE={mean:.2f}, high={high:.3f}')
            tiles.append({'x': tx, 'y': ty, 'mean': round(mean, 3), 'high_fraction': round(high, 4)})
    return {'art_bounds': rect, 'viewport': viewport, 'controls': controls, 'tiles': tiles}


def synthetic(reference):
    # Independent synthetic harness: complete reference in a known 1080px-wide frame.
    viewport = (0, 90, 1080, 2250)
    rect = (0, 360, 1080, 1980)
    density = 2.75
    screenshot = Image.new('RGB', (1080, 2340), '#100b18')
    art = reference.convert('RGB').resize((1080, 1620), Image.Resampling.BILINEAR)
    screenshot.paste(art, rect[:2])
    # Same native target coordinates as the synthetic Continue node below.
    center = round(360+936*1080/1024)
    disabled_rect = (234, center-66, 846, center+66)
    screenshot.paste(Image.blend(screenshot.crop(disabled_rect), Image.new('RGB',(612,132),'#100b18'),153/255), disabled_rect[:2])
    root = ET.Element('hierarchy')
    def node(parent, label, box, **attrs):
        x,y,r,b = box
        return ET.SubElement(parent, 'node', {'content-desc':label, 'bounds':f'[{x},{y}][{r},{b}]', 'package':PACKAGE, **attrs})
    scroll = node(root, '', viewport, **{'class':'android.widget.ScrollView'})
    node(scroll, 'GODSEED', rect)
    for label, cy in zip(LABELS, ROWS):
        center = round(360+cy*1080/1024)
        node(scroll, label, (234,center-66,846,center+66), enabled='false' if label=='CONTINUE' else 'true', clickable='true')
    verify(reference, screenshot, root, density)
    cases = []
    cropped = screenshot.copy(); cropped.paste(art.crop((0,0,540,810)).resize(art.size), rect[:2]); cases.append(('upper-left zoom',cropped,root))
    missing = screenshot.copy(); ImageDraw.Draw(missing).rectangle((0,1600,1079,1979),fill='#100b18'); cases.append(('missing bottom',missing,root))
    shifted = screenshot.copy(); shifted.paste(art,(0,280)); cases.append(('shifted image',shifted,root))
    stretched = screenshot.copy(); stretched.paste(art.resize((1080,1300)),rect[:2]); cases.append(('incorrect proportions',stretched,root))
    broken = ET.fromstring(ET.tostring(root)); find(broken,'SETTINGS').set('bounds','[0,100][150,250]'); cases.append(('misaligned button',screenshot,broken))
    broken = ET.fromstring(ET.tostring(root)); find(broken,'CONTINUE').set('enabled','true'); cases.append(('wrong disabled state',screenshot,broken))
    broken = ET.fromstring(ET.tostring(root)); find(broken,'GODSEED').set('bounds','[0,360][1080,1200]'); cases.append(('clipped native bounds',screenshot,broken))
    shadow = screenshot.copy()
    box = bounds(find(root,'NEW GAME'))
    shadow.paste(Image.blend(shadow.crop(box),Image.new('RGB',(box[2]-box[0],box[3]-box[1]),'#100b18'),89/255),box[:2])
    cases.append(('stale pressed shadow',shadow,root))
    clear = screenshot.copy()
    dx,dy,dr,db = disabled_rect
    clear.paste(art.crop((dx,dy-360,dr,db-360)),(dx,dy))
    cases.append(('missing disabled shadow',clear,root))
    for name, image, tree in cases:
        try:
            verify(reference,image,tree,density)
        except AssertionError:
            continue
        raise AssertionError('Validator accepted '+name)
    # Reproduce the actual Android Settings accessibility hierarchy from run 47760103156:
    # the enabled native button and its non-clickable text child share one label.
    route_tree = ET.Element('hierarchy')
    back = node(route_tree, 'Back', (66,1910,1014,2042), **{'class':'android.widget.Button','enabled':'true','clickable':'true'})
    ET.SubElement(back,'node', {'text':'Back','class':'android.widget.TextView','package':PACKAGE,'enabled':'true','clickable':'false','bounds':'[491,1946][589,2005]'})
    require(find_button(route_tree,'Back') is back,'Wrong actionable Back node')
    for mutation in ('duplicate','disabled','foreign'):
        fixture = ET.fromstring(ET.tostring(route_tree))
        button = find_button(fixture,'Back')
        if mutation == 'duplicate':
            fixture.append(ET.fromstring(ET.tostring(button)))
        elif mutation == 'disabled':
            button.set('enabled','false')
        else:
            button.set('package','other.app')
        try:
            find_button(fixture,'Back')
        except AssertionError:
            continue
        raise AssertionError('Button selector accepted '+mutation)
    print(json.dumps({'positive':1,'negative_rejected':len(cases),'cases':[c[0] for c in cases],'route_selector_cases':4}))


def adb(*args, binary=False):
    return subprocess.check_output(['adb',*args], text=not binary)


def capture(out, name):
    adb('shell','rm','-f','/sdcard/godseed-review.xml')
    adb('shell','uiautomator','dump','/sdcard/godseed-review.xml')
    xml = adb('exec-out','cat','/sdcard/godseed-review.xml',binary=True)
    png = adb('exec-out','screencap','-p',binary=True)
    (out/(name+'.xml')).write_bytes(xml)
    (out/(name+'.png')).write_bytes(png)
    return ET.fromstring(xml), Image.open(out/(name+'.png')).convert('RGB')


def retain_first_denial(out, name, tree):
    # Capture first observable denial independently of subsequent retry results.
    # Do not treat the retained evidence as a passed menu predicate.
    if not any(n.get('package') == PACKAGE and
               n.get('text') == 'Saved world unavailable'
               for n in tree.iter('node')):
        return
    target = out / (name + '-first-denied.xml')
    image = out / (name + '-first-denied.png')
    if target.exists() or image.exists():
        require(target.is_file() and image.is_file(), 'Incomplete first-denial evidence')
        return
    image.write_bytes((out / (name + '.png')).read_bytes())
    target.write_bytes((out / (name + '.xml')).read_bytes())


def wait_for(out, name, predicate):
    last = None
    for _ in range(12):
        try:
            tree, image = capture(out,name)
            retain_first_denial(out, name, tree)
            return predicate(tree,image)
        except (AssertionError, ET.ParseError, subprocess.CalledProcessError, OSError) as exc:
            last = exc
            time.sleep(2)
    raise AssertionError(f'{name}: {last}')


def tap(box):
    adb('shell','input','tap',str((box[0]+box[2])//2),str((box[1]+box[3])//2))


def live(reference, out):
    out.mkdir(parents=True,exist_ok=True)
    def menu(name):
        return wait_for(out,name,lambda tree,image:verify(reference,image,tree,2.75))
    def locate(name,label):
        return wait_for(out,name,lambda tree,image:bounds(find(tree,label)))
    def locate_button(name,label):
        return wait_for(out,name,lambda tree,image:bounds(find_button(tree,label)))
    first = menu('01-main-menu')
    # A native touch-down must darken only the selected control; cancel outside the
    # hit target and require the identical resting appearance before testing routes.
    box = first['controls']['SETTINGS']
    x, y = (box[0]+box[2])//2, (box[1]+box[3])//2
    baseline = Image.open(out/'01-main-menu.png').convert('RGB')
    def save_screen(name):
        data = adb('exec-out','screencap','-p',binary=True)
        (out/(name+'.png')).write_bytes(data)
        return Image.open(out/(name+'.png')).convert('RGB')
    def channel_error(a,b):
        diff = ImageChops.difference(a,b)
        return sum(sum(p)/3 for p in diff.getdata())/(a.width*a.height)
    # Hold touch at Settings, then move outside its retention region and release.
    adb('shell','input','motionevent','DOWN',str(x),str(y))
    try:
        time.sleep(0.5)
        pressed = save_screen('01a-settings-pressed')
        inside = (x-80,y-28,x+80,y+28)
        normal = baseline.crop(inside)
        target = Image.blend(normal,Image.new('RGB',normal.size,'#100b18'),89/255)
        require(channel_error(pressed.crop(inside),target)<=7, 'Pressed shadow does not match expected shade')
        require(channel_error(pressed.crop(inside),normal)>=5, 'Pressed shadow not visible')
        for other in ('NEW GAME','CONTINUE','EXIT'):
            ox,oy,rx,by=first['controls'][other]
            region=((ox+rx)//2-80,(oy+by)//2-28,(ox+rx)//2+80,(oy+by)//2+28)
            require(channel_error(pressed.crop(region),baseline.crop(region))<=3, f'Pressed shadow altered {other}')
    finally:
        adb('shell','input','motionevent','MOVE','8',str(y))
        adb('shell','input','motionevent','UP','8',str(y))
    menu('01b-settings-released')
    tap(first['controls']['CONTINUE']); menu('02-disabled-continue')
    tap(first['controls']['SETTINGS']); locate('03-settings','Story text size')
    tap(locate_button('03-settings-back','Back')); menu('04-return-menu')
    tap(first['controls']['NEW GAME']); locate_button('05-new-game','Back')
    # Require a creation-specific marker, not just a generic Back button.
    locate('05-new-game-name','Name')
    tap(locate_button('05-new-game-back','Back')); menu('06-return-menu')
    tap(first['controls']['EXIT'])
    for _ in range(10):
        resumed = adb('shell','dumpsys','activity','activities')
        lines = [l for l in resumed.splitlines() if 'mResumedActivity' in l or 'topResumedActivity' in l]
        if lines and all(PACKAGE not in l for l in lines):
            break
        time.sleep(1)
    else:
        raise AssertionError('Exit did not leave game')
    (out/'result.json').write_text(json.dumps({'result':'pass','device':'Android emulator 1080x2340 @440dpi','initial':first,'routes':['pressed Settings and canceled/released shadow','disabled Continue','Settings','New Game','Exit']},indent=2))
    print('Actual Android menu screenshot and native interaction checks passed')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('reference',type=Path)
    p.add_argument('--self-test',action='store_true')
    p.add_argument('--output',type=Path)
    args = p.parse_args()
    reference = Image.open(args.reference).convert('RGB')
    if args.self_test:
        synthetic(reference)
    else:
        require(args.output is not None,'Evidence directory required')
        live(reference,args.output)
