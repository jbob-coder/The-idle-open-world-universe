// Android-facing review adapter; never imports default expo-sqlite/kv-store.
import * as SQLite from 'expo-sqlite';
import {File,Directory,Paths} from 'expo-file-system';
import {createUiPreferencesBootstrap} from './ui_preferences_bootstrap_candidate.mjs';
const uri=path=>'file://'+path.split('/').map(encodeURIComponent).join('/');
export function createAndroidUiPreferences({assertExclusive,assertSourceAbsent,documentUri=Paths.document.uri}){
 return createUiPreferencesBootstrap({sqlite:SQLite,documentUri,
  fileFor:path=>new File(uri(path)),directoryFor:path=>new Directory(uri(path)),
  assertExclusive,assertSourceAbsent});
}
