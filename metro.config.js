const {getDefaultConfig}=require('expo/metro-config');
const config=getDefaultConfig(__dirname);
if(!config.resolver.sourceExts.includes('mjs'))config.resolver.sourceExts.push('mjs');
// Quarantined original artwork must not be resolved into the active game bundle.
const prior=config.resolver.blockList;
config.resolver.blockList=[...(Array.isArray(prior)?prior:prior?[prior]:[]),/[/\\]quarantine[/\\]godseed-artwork[/\\]/];
module.exports=config;
