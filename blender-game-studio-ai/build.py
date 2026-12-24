"""Deterministic extension ZIP (manifest at root, no tests or pycache)."""
from pathlib import Path
import argparse
from zipfile import ZipFile,ZipInfo,ZIP_DEFLATED

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--output",default="dist/Game-Studio-AI-0.1.0.zip")
    args=parser.parse_args()
    root=Path(__file__).resolve().parent/"game_studio_ai"
    out=Path(args.output).resolve()
    out.parent.mkdir(parents=True,exist_ok=True)
    with ZipFile(out,"w",compression=ZIP_DEFLATED) as z:
        for p in sorted(root.iterdir()):
            if p.is_file() and p.suffix in (".py",".toml",".md",".txt"):
                info=ZipInfo(p.name,date_time=(2026,12,24,0,0,0))
                info.compress_type=ZIP_DEFLATED
                info.external_attr=0o644<<16
                z.writestr(info,p.read_bytes())
    print(out)

if __name__=="__main__": main()
