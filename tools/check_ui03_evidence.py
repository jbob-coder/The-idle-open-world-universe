import copy, hashlib, json, tempfile, unittest
from pathlib import Path
from verify_ui03_evidence import combine, verify, DEVICE, HOME, GROUPS
C='a'*40; H='b'*64
 # Both reports and APK are synthetic fixtures for the verifier only.
MENU={"result":"pass","device":DEVICE}
STATUS={"result":"structural-interactions-passed","device":DEVICE,"home_entries":sorted(HOME),"attributes":{g:[v+', attribute unavailable' for v in names.split('|')] for g,names in GROUPS.items()},"home_density":{"heading_to_first_target_dp":165,"complete_visible_entries":sorted(HOME)[:6]},"allocation":"disabled: authoritative state unavailable","category_retention":"passed","story_anchor_and_state":"passed","phone_caller_return":"passed","age_free_creation":"passed","v4_clean_reopen":"passed","v4_committed_practice":"passed","reference_visual_acceptance":"pending independent comparison","release":"not approved"}
class Checks(unittest.TestCase):
    def test_complete(self):
        v=combine(MENU,STATUS,C,H); self.assertEqual(v['release'],'not approved'); self.assertEqual(v['reference_visual_acceptance'],'pending'); self.assertEqual(v['tested_apk_sha256'],H)
    def test_bad_menu(self):
        with self.assertRaises(ValueError): combine(dict(MENU,result='fail'),STATUS,C,H)
    def test_bad_status(self):
        with self.assertRaises(ValueError): combine(MENU,{},C,H)
    def test_missing_home(self):
        with self.assertRaises(ValueError): combine(MENU,dict(STATUS,home_entries=sorted(HOME)[:-1]),C,H)
    def test_duplicate_attribute(self):
        s=copy.deepcopy(STATUS);s['attributes']['Mental'][-1]=s['attributes']['Mental'][0]
        with self.assertRaises(ValueError):combine(MENU,s,C,H)
    def test_bad_density(self):
        for gap in [264, 181.0909090909091, -1, float('nan'), True]:
            s=copy.deepcopy(STATUS);s['home_density']['heading_to_first_target_dp']=gap
            with self.assertRaises(ValueError):combine(MENU,s,C,H)
    def test_duplicate_visible(self):
        s=copy.deepcopy(STATUS);s['home_density']['complete_visible_entries']=['Character']*6
        with self.assertRaises(ValueError):combine(MENU,s,C,H)
    def test_missing_remount(self):
        s=dict(STATUS);s.pop('category_retention')
        with self.assertRaises(ValueError):combine(MENU,s,C,H)
    def test_missing_caller_and_anchor(self):
        for key in ["story_anchor_and_state","phone_caller_return"]:
            s=dict(STATUS);s.pop(key)
            with self.assertRaises(ValueError):combine(MENU,s,C,H)
    def test_missing_v4_native_evidence(self):
        for key in ("age_free_creation","v4_clean_reopen","v4_committed_practice"):
            s=dict(STATUS);s.pop(key)
            with self.assertRaises(ValueError):combine(MENU,s,C,H)
    def test_release_claim(self):
        with self.assertRaises(ValueError):combine(MENU,dict(STATUS,release='approved'),C,H)
    def test_bad_commit(self):
        with self.assertRaises(ValueError):combine(MENU,STATUS,'other',H)
    def test_exact_file_binding_and_missing_status(self):
        with tempfile.TemporaryDirectory() as tmp:
            r=Path(tmp);(r/'status').mkdir();a=r/'fixture.apk';a.write_bytes(b'synthetic apk bytes');h=hashlib.sha256(a.read_bytes()).hexdigest();(r/'source-commit.txt').write_text(C+'\n');(r/'tested-apk.sha256').write_text(h+'  fixture.apk\n');(r/'result.json').write_text(json.dumps(MENU))
            with self.assertRaises(FileNotFoundError):verify(r,a,C)
            (r/'status/result.json').write_text(json.dumps(STATUS));self.assertEqual(verify(r,a,C)['tested_apk_sha256'],h)
            with self.assertRaises(ValueError):verify(r,a,'c'*40)
            a.write_bytes(b'altered')
            with self.assertRaises(ValueError):verify(r,a,C)
if __name__=='__main__': unittest.main(verbosity=2)
