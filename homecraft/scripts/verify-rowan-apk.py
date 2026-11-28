"""Ensure the Android package contains the exact eighteen offline Rowan models."""
from pathlib import Path
import re
import zipfile

expected = {
    **{f'rowan-v15-lod{lod}.glb': rf'rowan-v15-lod{lod}-[A-Za-z0-9_-]+\.glb' for lod in range(3)},
    **{f'rowan-v14-lod{lod}.glb': rf'rowan-v14-lod{lod}-[A-Za-z0-9_-]+\.glb' for lod in range(3)},
    **{f'rowan-v13-lod{lod}.glb': rf'rowan-v13-lod{lod}-[A-Za-z0-9_-]+\.glb' for lod in range(3)},
    **{f'rowan-v12-lod{lod}.glb': rf'rowan-v12-lod{lod}-[A-Za-z0-9_-]+\.glb' for lod in range(3)},
    **{f'rowan-v11-lod{lod}.glb': rf'rowan-v11-lod{lod}-[A-Za-z0-9_-]+\.glb' for lod in range(3)},
    "rowan-v6.glb": r"rowan-v6-[A-Za-z0-9_-]+\.glb",
    "rowan-v5.glb": r"rowan-v5-[A-Za-z0-9_-]+\.glb",
    "rowan.glb": r"rowan-(?!v(?:[56]-|1[12345]-lod))[A-Za-z0-9_-]+\.glb",
}
with zipfile.ZipFile("HomeCraft-3D-debug.apk") as apk:
    prefix = "assets/public/assets/"
    models = [n for n in apk.namelist() if n.startswith(prefix) and n.endswith(".glb") and "/" not in n[len(prefix):]]
    assert len(models) == len(expected), f"Unexpected APK GLB count: {models}"
    for source, pattern in expected.items():
        files = [n for n in models if re.fullmatch(pattern, n[len(prefix):])]
        assert len(files) == 1, f"Missing or ambiguous APK model: {source}"
        data = apk.read(files[0])
        assert data == (Path("character-lab") / source).read_bytes(), f"APK model mismatch: {source}"
        print(f"Verified APK model {source}: {len(data)} bytes")
