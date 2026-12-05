"""Build embedded GLBs from the CC0 Standard source, not third-party executable code.
The pinned mirror blobs match the user-supplied original ZIP entries by Git object hash.
"""
import copy, hashlib, json, pathlib, struct, urllib.parse, urllib.request, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
CACHE=ROOT/'.quaternius-source'
OUT=ROOT/'public/quaternius'
REV='5821923af517ac5fdc82505faa92a0d575fc1b1a'
BASE='Universal Base Characters[Standard]/Universal Base Characters[Standard]/'
BODY=BASE+'Base Characters/Godot - UE/'
HAIR=BASE+'Hairstyles/Origin at 0/glTF (Godot)/'
ANIM='Universal Animation Library[Standard]/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb'
FILES={
'Superhero_Female_FullBody.bin':'6e6507c85a4993e97d31f187b4d0715af300400d',
'Superhero_Female_FullBody.gltf':'804aa3d3bbbd1977d31ec25c7dbf9a00705be49d',
'Superhero_Male_FullBody.bin':'54309de6c6ccad823a8ced11056f4013b197b1c6',
'Superhero_Male_FullBody.gltf':'7e4b5b57dca66cced9127b25a6f111a91da00a',
'T_Eye_Brown.png':'0d037febc2789c86fdb40d7ccd4c0a1d0591cfbe',
'T_Eye_Normal.png':'2da59128bac4b6d4a87fc0ee1d1835cd52e21028',
'T_Hair_1_BaseColor.png':'c398ca7d10a12d0a1c3fb19d459280bde868594b',
'T_Hair_1_Normal.png':'5aa652eded3befcd3cab03950309c715de42c297',
'T_Hair_2_BaseColor.png':'bda8d959b61fc57184bfc287ce2e62143c6faff6',
'T_Hair_2_Normal.png':'2d77b1dd52d5e2954b953364e2cf3555305971ed',
'T_Superhero_Female_Dark_BaseColor.png':'06d49a50a69873d30f687f59e74e94d34e69ad9a',
'T_Superhero_Female_Normal.png':'20af328bc43a49a54b2b0fab62e5267b9a5993fa',
'T_Superhero_Female_Roughness.png':'d496b5331598258460a00aaedda2b9bc96ab9c8f',
'T_Superhero_Male_Dark.png':'6391f45275f6c904edbde5daa500bab26b103366',
'T_Superhero_Male_Normal.png':'88303e2ad3f435853cd10d509adbbae960af4279',
'T_Superhero_Male_Roughness.png':'2bbc618d20047d14fd51faf5be5bc272f5a8bf6d',
'Hair_Long.bin':'a58435fdf81b820364a4087a1475516b44d11f5a',
'Hair_Long.gltf':'d3a541635e38ade34e592fa61df0c930a1450f97',
'Hair_SimpleParted.bin':'503505e0b70478318b633f5550434fd5bf01bac8',
'Hair_SimpleParted.gltf':'117642cc6da2ceaa31034a7170e189fb75058853',
'UAL1_Standard.glb':'473e59080288428d0b6da826ba19324d07b191f0'}
# Correct full object hash for the original male source.
FILES['Superhero_Male_FullBody.gltf']='7e4b5b57dca66cced9127b25a6f111a0919da00a'
CLIPS=set('Crouch_Fwd_Loop Crouch_Idle_Loop Dance_Loop Driving_Loop Fixing_Kneeling Idle_Loop Idle_Talking_Loop Interact Jog_Fwd_Loop Jump_Land Jump_Loop Jump_Start PickUp_Table Sitting_Enter Sitting_Exit Sitting_Idle_Loop Sitting_Talking_Loop Sprint_Loop Swim_Fwd_Loop Swim_Idle_Loop Walk_Formal_Loop Walk_Loop'.split())
def git_hash(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def fetch(name):
    name=name.replace('_Normal_png.png','_Normal.png').replace('_BaseColor_png.png','_BaseColor.png')
    expected=FILES[name]; path=CACHE/name
    if path.exists() and git_hash(path.read_bytes())==expected:return path.read_bytes()
    remote=ANIM if name=='UAL1_Standard.glb' else (HAIR if name.startswith('Hair_') else BODY)+name
    url='https://raw.githubusercontent.com/NafisRayan/Animate-Rigged-Humanoid-No-Blender/'+REV+'/'+urllib.parse.quote(remote,safe='/')
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url,timeout=90) as response:b=response.read(30*1024*1024+1)
            if git_hash(b)!=expected:raise ValueError('Source checksum mismatch: '+name)
            path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(b);return b
        except Exception:
            if attempt==2:raise
            time.sleep(attempt+1)
def parse_glb(b):
    magic,version,total,n,kind=struct.unpack_from('<5I',b)
    assert (magic,version,total,kind)==(0x46546c67,2,len(b),0x4e4f534a)
    j=json.loads(b[20:20+n]);size,kind=struct.unpack_from('<2I',b,20+n);assert kind==0x004e4942
    return j,b[28+n:28+n+size]
def pad(b,byte=b'\0'):return b+byte*((-len(b))%4)
def build(sex,aj,ab):
    stem='Superhero_'+sex+'_FullBody';j=json.loads(fetch(stem+'.gltf'));data=bytearray(fetch(stem+'.bin'))
    def append(b):
        data.extend(b'\0'*((-len(data))%4));o=len(data);data.extend(b);return o
    def view(b):
        o=append(b);i=len(j['bufferViews']);j['bufferViews'].append(dict(buffer=0,byteOffset=o,byteLength=len(b)));return i
    for im in j['images']:
        raw=fetch(im.pop('uri'));assert raw[:8]==b'\x89PNG\r\n\x1a\n';im['bufferView']=view(raw)
    # Copy selected accessors only; animations use identical named bones.
    def copier(src,blob):
        views={};accessors={}
        def v(i):
            if i not in views:
                old=copy.deepcopy(src['bufferViews'][i]);start=old.get('byteOffset',0);length=old['byteLength'];old['byteOffset']=append(blob[start:start+length]);old['buffer']=0
                views[i]=len(j['bufferViews']);j['bufferViews'].append(old)
            return views[i]
        def a(i):
            if i not in accessors:
                old=copy.deepcopy(src['accessors'][i])
                if 'bufferView' in old:old['bufferView']=v(old['bufferView'])
                if 'sparse' in old:
                    for key in ('indices','values'):old['sparse'][key]['bufferView']=v(old['sparse'][key]['bufferView'])
                accessors[i]=len(j['accessors']);j['accessors'].append(old)
            return accessors[i]
        return a
    hair='Hair_SimpleParted' if sex=='Male' else 'Hair_Long'
    hj=json.loads(fetch(hair+'.gltf'));ha=copier(hj,fetch(hair+'.bin'));mesh=copy.deepcopy(hj['meshes'][0])
    for primitive in mesh['primitives']:
        primitive['attributes']={k:ha(v) for k,v in primitive['attributes'].items()};primitive['indices']=ha(primitive['indices']);primitive['material']=0
    mi=len(j['meshes']);j['meshes'].append(mesh)
    matrices={'Male':[1,0,0,0,0,.9995803942251241,-.02896610917514277,0,0,.02896610917514275,.999580394225124,0,0,-1.59862468565081,.06373275393255695,1],
    'Female':[1,0,0,0,0,.999836713260528,-.018083877929472667,0,0,.0180839140389144,.9998366500052446,0,0,-1.549149887185799,.03892084907234349,1]}
    bone={n['name']:i for i,n in enumerate(j['nodes'])};j['nodes'][bone['Head']].setdefault('children',[]).append(len(j['nodes']));j['nodes'].append(dict(name=hair,mesh=mi,matrix=matrices[sex]))
    aa=copier(aj,ab);j['animations']=[]
    for clip in aj['animations']:
        if clip['name'] not in CLIPS:continue
        c=copy.deepcopy(clip)
        for sampler in c['samplers']:
            sampler['input']=aa(sampler['input']);sampler['output']=aa(sampler['output'])
        for channel in c['channels']:
            t=channel['target'];name=aj['nodes'][t['node']]['name']
            assert name in bone,name;t['node']=bone[name]
        j['animations'].append(c)
    assert len(j['animations'])==22 and len(j['skins'][0]['joints'])==65
    j['asset']['generator']='HomeCraft CC0 Quaternius packer';j['asset']['copyright']='Original models, hairstyles and animations: Quaternius, CC0 1.0'
    data=pad(bytes(data));j['buffers']=[{'byteLength':len(data)}];js=pad(json.dumps(j,separators=(',',':')).encode(),b' ')
    out=struct.pack('<5I',0x46546c67,2,28+len(js)+len(data),len(js),0x4e4f534a)+js+struct.pack('<2I',len(data),0x004e4942)+data
    assert len(out)<25*1024*1024
    name='quaternius-'+sex.lower()+'.glb';(OUT/name).write_bytes(out)
    return dict(path=name,bytes=len(out),sha256=hashlib.sha256(out).hexdigest(),clips=sorted(CLIPS),joints=65)
def main():
    OUT.mkdir(parents=True,exist_ok=True);aj,ab=parse_glb(fetch('UAL1_Standard.glb'))
    files=[build(sex,aj,ab) for sex in ('Male','Female')]
    (OUT/'manifest.json').write_text(json.dumps(dict(license='CC0-1.0',author='Quaternius',sourceRevision=REV,files=files),indent=2))
    (OUT/'LICENSE.txt').write_text('Original Universal Base Characters Standard and Universal Animation Library Standard by Quaternius. CC0 1.0 Universal: https://creativecommons.org/publicdomain/zero/1.0/\nhttps://quaternius.com/\n')
    print('Bundled original Quaternius GLBs:',[(f['path'],f['bytes']) for f in files])
if __name__=='__main__':main()
