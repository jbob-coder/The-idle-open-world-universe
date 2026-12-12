import unittest
import xml.etree.ElementTree as ET
from datetime import datetime
from check_godseed_ui09_smoke import identity, nodes, clock, center, Device, assert_artwork_free
from unittest.mock import patch

PKG='com.godseed.skeletonreview'
SHA='a'*64

class SmokeHelpers(unittest.TestCase):
    def test_identity(self):
        identity('emulator-5554', PKG, SHA)
        for serial, pkg, sha in [('phone',PKG,SHA),('emulator-5554','com.godseed.p02review',SHA),('emulator-5554','com.godseed.ui01review',SHA),('emulator-5554','other.app',SHA),('emulator-5554','com.godseed.randomreview',SHA),('emulator-5554',PKG,'bad')]:
            with self.assertRaises(AssertionError): identity(serial,pkg,sha)
    def test_nodes(self):
        t=ET.fromstring(f'<hierarchy><node package="{PKG}" text="Continue" class="android.widget.Button" enabled="true" clickable="true"/><node package="{PKG}" text="Continue" class="android.widget.TextView" enabled="true"/><node package="other.app" text="Continue" class="android.widget.Button" enabled="true" clickable="true"/></hierarchy>')
        self.assertEqual(len(nodes(t,PKG,'Continue','android.widget.Button',True)),1)
        self.assertEqual(nodes(t,PKG,'Continue','android.widget.Button',False),[])
        ET.SubElement(t,'node',package=PKG,text='Continue',attrib={'class':'android.widget.Button','enabled':'false','clickable':'false'})
        self.assertEqual(len(nodes(t,PKG,'Continue','android.widget.Button',False)),1)
    def test_clock(self):
        t=ET.fromstring(f'<hierarchy><node package="{PKG}" text="2010-01-01 09:00:00"/><node package="{PKG}" text="A memory from 2010-01-01 08:00:00 · Ada"/><node package="other.app" text="2011-01-01 00:00:00"/></hierarchy>')
        self.assertEqual(clock(t,PKG),datetime(2010,1,1,9))
        ET.SubElement(t,'node',package=PKG,text='2010-01-01 09:00:05')
        with self.assertRaises(AssertionError): clock(t,PKG)
        with self.assertRaises(AssertionError): clock(ET.Element('hierarchy'),PKG)
    def test_artwork_free(self):
        t=ET.fromstring(f'<hierarchy><node package="{PKG}" text="The old artwork was in the story."/><node package="other.app" text="Regional map artwork"/></hierarchy>')
        assert_artwork_free(t,PKG)
        for label in ['Location artwork — quarantined: B2','Regional map artwork — quarantined','Artwork remains disabled.','Art placeholder','Icon slot']:
            n=ET.SubElement(t,'node',package=PKG,text=label)
            with self.assertRaises(AssertionError): assert_artwork_free(t,PKG)
            t.remove(n)
    def test_bounds(self):
        self.assertEqual(center(ET.Element('node',bounds='[10,20][30,60]')),('20','40'))
        for b in ['','[10,20][10,60]','[-1,0][1,2]']:
            with self.assertRaises(AssertionError): center(ET.Element('node',bounds=b))
    def test_serial_fence(self):
        d=Device('emulator-5554',PKG,None)
        with patch('subprocess.check_output',return_value='ok') as f:
            self.assertEqual(d.adb('shell','getprop','ro.kernel.qemu'),'ok')
            self.assertEqual(f.call_args.args[0][:3],['adb','-s','emulator-5554'])
    def test_apk_identity(self):
        import hashlib
        d=Device('emulator-5554',PKG,None)
        with patch.object(d,'adb',side_effect=['1','package:/data/app/base.apk\n',b'apk']):
            d.verify_apk(hashlib.sha256(b'apk').hexdigest())
        for responses in [['0'],['1','package:/a\npackage:/b'],['1','package:/a',b'bad']]:
            with patch.object(d,'adb',side_effect=responses),self.assertRaises(AssertionError): d.verify_apk(SHA)


class ScrollSearch(unittest.TestCase):
    def simulate(self, start, target, *, duplicate=False, invalid_bounds=False, multiple=False, scroll=True):
        d=Device('emulator-5554',PKG,None)
        state={'position':start,'taps':0,'swipes':0,'captures':0}
        def capture(label):
            state['captures']+=1
            t=ET.Element('hierarchy')
            viewport=ET.SubElement(t,'node',package=PKG,attrib={'class':'android.widget.ScrollView','bounds':'invalid' if invalid_bounds else '[0,0][400,800]'})
            if multiple:
                ET.SubElement(t,'node',package=PKG,attrib={'class':'android.widget.ScrollView','bounds':'[0,0][400,800]'})
            # A foreign package with the requested label is never a candidate.
            ET.SubElement(t,'node',package='other.app',text='Target',attrib={'class':'android.widget.Button','enabled':'true','clickable':'true','bounds':'[0,0][10,10]'})
            if state['position']==target:
                for _ in range(2 if duplicate else 1):
                    ET.SubElement(viewport,'node',package=PKG,text='Target',attrib={'class':'android.widget.Button','enabled':'true','clickable':'true','bounds':'[100,100][300,200]'})
            return t
        def adb(*args):
            if args[:3]==('shell','input','swipe'):
                state['swipes']+=1
                state['position']=max(0,min(24,state['position']+(1 if int(args[4])>int(args[6]) else -1)))
            elif args==('shell','input','tap','200','150'):
                state['taps']+=1
            else:
                raise AssertionError('Unexpected gesture: '+repr(args))
        d.capture=capture; d.adb=adb
        with patch('time.sleep'):
            try:
                d.press('Target',scroll=scroll)
            except AssertionError as e:
                state['error']=str(e)
        return state
    def test_visible_target(self):
        s=self.simulate(12,12); self.assertEqual((s['taps'],s['swipes']), (1,0))
    def test_target_below(self):
        s=self.simulate(4,9); self.assertEqual((s['taps'],s['swipes']), (1,5))
    def test_target_above(self):
        s=self.simulate(12,3); self.assertEqual(s['taps'],1); self.assertNotIn('error',s)
    def test_target_at_final_reverse_boundary(self):
        s=self.simulate(12,0); self.assertEqual((s['taps'],s['swipes']), (1,36))
    def test_missing_bounded_and_foreign_ignored(self):
        s=self.simulate(12,None); self.assertEqual((s['taps'],s['swipes'],s['captures']), (0,36,38)); self.assertIn('Missing control',s['error'])
    def test_ambiguous_controls_fail_closed(self):
        s=self.simulate(12,12,duplicate=True); self.assertEqual((s['taps'],s['swipes']), (0,0)); self.assertIn('Ambiguous',s['error'])
    def test_invalid_scroll_bounds_fail_closed(self):
        s=self.simulate(12,None,invalid_bounds=True); self.assertEqual((s['taps'],s['swipes']), (0,0)); self.assertIn('Missing native bounds',s['error'])
    def test_multiple_scroll_views_fail_closed(self):
        s=self.simulate(12,None,multiple=True); self.assertEqual((s['taps'],s['swipes']), (0,0)); self.assertIn('Unique scroll viewport',s['error'])
    def test_non_scroll_keeps_twelve_polls(self):
        s=self.simulate(12,None,scroll=False); self.assertEqual((s['taps'],s['swipes'],s['captures']), (0,0,12))

if __name__=='__main__': unittest.main()
