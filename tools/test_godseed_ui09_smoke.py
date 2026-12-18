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

if __name__=='__main__': unittest.main()
