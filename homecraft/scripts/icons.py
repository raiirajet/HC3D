"""Generate branded PWA/Android assets deterministically from the approved image."""
import sys, pathlib, re, json, base64, hashlib, io, zipfile, shutil
root_dir=pathlib.Path(__file__).resolve().parents[1]
raw=base64.b64decode((root_dir/'branding/rc151-assets.zip.b64').read_text())
assert hashlib.sha256(raw).hexdigest()=='701306cda4f78ae99e794c4c82e948d63a7003d4bc70865384a1365e5487d16b','Brand asset package checksum mismatch'
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    assets={name:z.read(name) for name in z.namelist()}
def write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_bytes(data)
def png(path,n):
    write(path,assets[f'branding/icon-{n}.png'])
mode=sys.argv[1]
if mode=='public':
    for n in (192,512):png(root_dir/'public'/f'icon-{n}.png',n)
    for name in ('homecraft-logo.webp','homecraft-emblem.webp'):
        write(root_dir/'public'/'brand'/name,assets['public/brand/'+name])
elif mode=='android':
    root=root_dir/'android/app/src/main/res'
    for density,n in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
        for name in ('ic_launcher','ic_launcher_round'):png(root/f'mipmap-{density}'/(name+'.png'),n)
    for path in (root/'mipmap-anydpi-v26').glob('ic_launcher*.xml'):path.unlink()
    # Capacitor's generated splash is replaced at each density, preserving resource names.
    for path in root.glob('drawable*/splash.png'):
        png(path,512)
    # Android 12+ uses the launcher icon for the native splash.
    version=json.loads((root_dir/'package.json').read_text())['version'];parts=[int(x) for x in version.split('-')[0].split('.')];code=parts[0]*1000000+parts[1]*1000+parts[2]+(int(version.split('-rc.')[1]) if '-rc.' in version else 999)
    gradle=root_dir/'android/app/build.gradle';s=gradle.read_text();s=re.sub(r'versionCode\s+\d+',f'versionCode {code}',s);s=re.sub(r'versionName\s+"[^"]+"',f'versionName "{version}"',s);gradle.write_text(s)
else:raise SystemExit('Unknown mode')
