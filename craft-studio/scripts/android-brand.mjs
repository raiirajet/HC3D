import {readFile, writeFile, mkdir, copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

// The Capacitor project is generated, not checked in; apply our brand after each sync.
export async function applyAndroidBrand(root = fileURLToPath(new URL('..', import.meta.url))) {
  const main = join(root, 'android/app/src/main');
  const res = join(main, 'res');
  for (const dir of ['mipmap-nodpi','mipmap-anydpi-v26','drawable-nodpi','values'])
    await mkdir(join(res,dir),{recursive:true});
  await copyFile(join(root,'public/icon-512.png'),join(res,'mipmap-nodpi/craft_launcher.png'));
  await copyFile(join(root,'branding/android-foreground.png'),join(res,'drawable-nodpi/craft_foreground.png'));
  const adaptive = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@color/craft_brand_background"/>\n  <foreground android:drawable="@drawable/craft_foreground"/>\n</adaptive-icon>\n';
  await writeFile(join(res,'mipmap-anydpi-v26/craft_launcher.xml'),adaptive);
  await writeFile(join(res,'values/craft_brand.xml'),'<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="craft_brand_background">#17283B</color></resources>\n');
  const manifestPath = join(main,'AndroidManifest.xml');
  const manifest = await readFile(manifestPath,'utf8');
  for (const key of ['icon','roundIcon']) {
    if (!new RegExp('android:'+key+'="[^"]+"').test(manifest)) throw Error('Missing Android launcher attribute: '+key);
  }
  await writeFile(manifestPath,manifest.replace(/android:(icon|roundIcon)="[^"]+"/g,'android:$1="@mipmap/craft_launcher"'));
  const stylesPath = join(res,'values/styles.xml');
  const styles = await readFile(stylesPath,'utf8');
  const launch = /(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)([\s\S]*?)(<\/style>)/;
  if (!launch.test(styles)) throw Error('Missing Android launch theme');
  await writeFile(stylesPath,styles.replace(launch,(_,begin,body,end)=>{
    const remove = /<item name="(?:android:background|windowSplashScreenBackground|windowSplashScreenAnimatedIcon|postSplashScreenTheme)">[^<]*<\/item>/g;
    return begin+(body.replace(remove,'').trim() ? '\n        '+body.replace(remove,'').trim() : '')+'\n        <item name="android:background">@color/craft_brand_background</item>\n        <item name="windowSplashScreenBackground">@color/craft_brand_background</item>\n        <item name="windowSplashScreenAnimatedIcon">@drawable/craft_foreground</item>\n        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>\n    '+end;
  }));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await applyAndroidBrand();
