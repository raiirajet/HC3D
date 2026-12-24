import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, mkdir, mkdtemp, writeFile, cp, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {applyAndroidBrand} from '../scripts/android-brand.mjs';
test('brand manifest has correctly sized raster icons and maskable coverage',async()=>{
  const manifest=JSON.parse(await readFile('public/manifest.webmanifest','utf8'));
  for(const icon of manifest.icons.filter(i=>i.type==='image/png')){
    const data=await readFile(join('public',icon.src));
    assert.equal(data.subarray(1,4).toString(),'PNG');
    assert.equal(icon.sizes,`${data.readUInt32BE(16)}x${data.readUInt32BE(20)}`);
  }
  assert.ok(manifest.icons.some(i=>i.purpose==='maskable'&&i.sizes==='512x512'));
  assert.match(await readFile('index.html','utf8'),/apple-touch-icon/);
});
test('native brand survives repeat sync without changing app identity',async()=>{
  const root=await mkdtemp(join(tmpdir(),'craft-brand-'));
  try{
    const main=join(root,'android/app/src/main');
    await mkdir(join(main,'res/values'),{recursive:true});
    await cp('public',join(root,'public'),{recursive:true});
    await cp('branding',join(root,'branding'),{recursive:true});
    const mp=join(main,'AndroidManifest.xml'),sp=join(main,'res/values/styles.xml');
    await writeFile(mp,'<manifest package="ch.craftstudio.modeler"><application android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher_round"/></manifest>');
    await writeFile(sp,'<resources><style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen"><item name="android:background">@drawable/splash</item></style></resources>');
    await applyAndroidBrand(root);
    const m=await readFile(mp,'utf8'),s=await readFile(sp,'utf8');
    assert.match(m,/ch\.craftstudio\.modeler/);
    assert.match(m,/android:icon="@mipmap\/craft_launcher"/);
    assert.match(m,/android:roundIcon="@mipmap\/craft_launcher"/);
    assert.match(s,/windowSplashScreenAnimatedIcon/);
    assert.match(await readFile(join(main,'res/mipmap-anydpi-v26/craft_launcher.xml'),'utf8'),/craft_foreground/);
    assert.deepEqual(await readFile(join(main,'res/mipmap-nodpi/craft_launcher.png')),await readFile('public/icon-512.png'));
    await applyAndroidBrand(root);
    assert.equal(await readFile(mp,'utf8'),m);assert.equal(await readFile(sp,'utf8'),s);
  }finally{await rm(root,{recursive:true,force:true})}
});
