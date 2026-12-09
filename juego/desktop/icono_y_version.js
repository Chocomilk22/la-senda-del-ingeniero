const R=require('resedit'),fs=require('fs');
const P='process.argv[2]';
const exe=R.NtExecutable.from(fs.readFileSync(P),{ignoreCert:true});
const res=R.NtExecutableResource.from(exe);
const groups=R.Resource.IconGroupEntry.fromEntries(res.entries);
console.log('grupos de icono:',groups.map(g=>g.id+'/'+g.lang));
const ico=R.Data.IconFile.from(fs.readFileSync('__dirname+"/icon.ico"'));
const g=groups[0];
R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,ico.icons.map(i=>i.data));
const vis=R.Resource.VersionInfo.fromEntries(res.entries);const vi=vis[0];
console.log('idiomas versión:',JSON.stringify(vi.getAllLanguagesForStringValues()));
const lang=vi.getAllLanguagesForStringValues()[0]||{lang:1033,codepage:1200};
vi.setStringValues(lang,{ProductName:'La Senda del Ingeniero',FileDescription:'La Senda del Ingeniero',CompanyName:'David Villacres',LegalCopyright:'© 2026 David Villacres',OriginalFilename:'La Senda del Ingeniero.exe',InternalName:'La Senda del Ingeniero',ProductVersion:'3.9.0',FileVersion:'3.9.0'});
vi.setFileVersion(3,9,0,0,lang.lang);vi.setProductVersion(3,9,0,0,lang.lang);
vi.outputToResourceEntries(res.entries);res.outputResource(exe);
fs.writeFileSync(P,Buffer.from(exe.generate()));
/* comprobación: releer */
const e2=R.NtExecutable.from(fs.readFileSync(P),{ignoreCert:true}),r2=R.NtExecutableResource.from(e2),v2=R.Resource.VersionInfo.fromEntries(r2.entries)[0];
console.log('releído:',JSON.stringify(v2.getStringValues(lang)),'iconos en grupo:',R.Resource.IconGroupEntry.fromEntries(r2.entries)[0].icons.length);
