"""Generate launcher resources from the approved pencil-and-plan artwork.
The checked-in 192px WebP is a resized copy of the generated image."""
from pathlib import Path
from PIL import Image
import sys
root=Path(__file__).resolve().parents[1]
public=root/'public'
source=Image.open(public/'brand-icon.webp').convert('RGB')
assert source.size==(192,192)
R=Image.Resampling.LANCZOS
blue=(27,72,122)
def square(n):
    return source.resize((n,n),R)
def padded(n,fraction):
    bg=Image.new('RGB',(n,n),blue)
    k=round(n*fraction)
    bg.paste(square(k),((n-k)//2,(n-k)//2))
    return bg
if sys.argv[1]=='web':
    for n in (192,512):
        square(n).save(public/f'icon-{n}.png')
    padded(512,.66).save(public/'icon-maskable.png')
elif sys.argv[1]=='android':
    res=root/'android/app/src/main/res'
    for density,legacy,adaptive in [('mdpi',48,108),('hdpi',72,162),('xhdpi',96,216),('xxhdpi',144,324),('xxxhdpi',192,432)]:
        p=res/f'mipmap-{density}'
        p.mkdir(parents=True,exist_ok=True)
        for name in ('ic_launcher','ic_launcher_round'):
            square(legacy).save(p/f'{name}.png')
        padded(adaptive,.62).save(p/'ic_launcher_foreground.png')
    drawable=res/'drawable'
    drawable.mkdir(exist_ok=True)
    (drawable/'hc_icon_background.xml').write_text('<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="#1B487A"/></shape>')
    p=res/'mipmap-anydpi-v26'
    p.mkdir(exist_ok=True)
    for name in ('ic_launcher','ic_launcher_round'):
        (p/f'{name}.xml').write_text('<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@drawable/hc_icon_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>')
else:
    raise ValueError('expected web or android')
