"""Run using Blender --background --factory-startup --python-exit-code 1."""
import sys
from pathlib import Path
import tempfile
import json
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import game_studio_ai
from game_studio_ai.commands import PRESETS
from game_studio_ai.executor import execute
from game_studio_ai.optimization import quality
from game_studio_ai.exporting import export_collection,backup
from game_studio_ai import ui

def plan(*commands):
    return json.dumps({"version":1,"commands":list(commands)})

game_studio_ai.register()
existing=bpy.data.objects.get("Cube")
before=existing.matrix_world.copy()
for preset in PRESETS:
    col=execute(plan({"op":"generate","id":preset,"preset":preset,"seed":42}))
    stats=quality(col.all_objects)
    assert stats["triangles"]>0 and stats["missing_material"]==0 and stats["missing_uv"]==0, (preset,stats)
    print("PRESET",preset,stats)
col=execute(plan({"op":"generate","id":"hero","preset":"character"},
    {"op":"animate","id":"hero","motion":"walk"},
    {"op":"uv","id":"hero"},{"op":"lod","id":"hero","ratio":.5},{"op":"collision","id":"hero"}))
q=quality(col.all_objects)
assert q["lod_meshes"]>0 and q["colliders"]==1 and q["missing_uv"]==0
rig=next(o for o in col.all_objects if o.type=="ARMATURE")
assert rig.animation_data.action and len(rig.data.bones)==7
assert any(o.type=="MESH" and any(m.type=="ARMATURE" for m in o.modifiers) for o in col.all_objects)
assert existing.matrix_world==before and existing.name=="Cube"
with tempfile.TemporaryDirectory() as d:
    d=Path(d)
    for fmt in ("GLB","GLTF","FBX","OBJ","STL"):
        ext=fmt.lower()
        output=export_collection(col,d/("asset."+ext),fmt)
        assert output.stat().st_size>0
        print("EXPORT",fmt,output.stat().st_size)
    assert backup(d).stat().st_size>0
    try: export_collection(col,d/"asset.glb","GLB")
    except FileExistsError: pass
    else: raise AssertionError("overwrote file")
    bpy.ops.import_scene.gltf(filepath=str(d/"asset.glb"))
    assert any(o.type=="ARMATURE" for o in bpy.context.selected_objects)
# Actual registered UI operators and plan editor.
assert bpy.ops.gs.preset()=={"FINISHED"}
assert bpy.ops.gs.validate()=={"FINISHED"}
assert ui.plan_text().as_string()
# Standalone unapproved apply must refuse.
try: bpy.ops.gs.apply("EXEC_DEFAULT")
except RuntimeError: pass
else: raise AssertionError("unapproved execution")
game_studio_ai.unregister()
print("BLENDER SMOKE PASSED",bpy.app.version_string)
