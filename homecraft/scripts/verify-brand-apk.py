import zipfile,pathlib,base64,io,struct
with zipfile.ZipFile(io.BytesIO(base64.b64decode(pathlib.Path('branding/rc151-assets.zip.b64').read_text()))) as src, zipfile.ZipFile('HomeCraft-3D-debug.apk') as apk:
    for name in ('homecraft-logo.webp','homecraft-emblem.webp'):
        data=src.read('public/brand/'+name)
        assert data[:4]==b'RIFF' and data[8:12]==b'WEBP' and data[12:16]==b'VP8X' and data[20]&16,'Expected WebP with alpha'
        assert apk.read('assets/public/brand/'+name)==data
    for size in (192,512):
        data=src.read(f'branding/icon-{size}.png')
        assert struct.unpack('>II',data[16:24])==(size,size)
        assert apk.read(f'assets/public/icon-{size}.png')==data
    names=apk.namelist()
    assert any(n.startswith('res/') and 'ic_launcher' in n for n in names),'Native icon missing'
print('RC151 branding assets verified in APK')
