import bpy
from pathlib import Path
import datetime

FORMATS={"GLB":".glb","GLTF":".gltf","FBX":".fbx","OBJ":".obj","STL":".stl"}

def export_collection(col, filename, fmt, engine="ALL", extras=False):
    # Caller chooses destination; never supplied by AI commands.
    path=Path(filename).expanduser()
    if fmt not in FORMATS or path.suffix.lower()!=FORMATS[fmt]: raise ValueError("Falsche Dateiendung")
    if path.exists(): raise FileExistsError("Datei existiert bereits")
    if fmt=="GLTF" and path.with_suffix(".bin").exists():
        raise FileExistsError("GLTF-Nebendatei existiert bereits")
    if fmt=="OBJ" and path.with_suffix(".mtl").exists():
        raise FileExistsError("OBJ-Nebendatei existiert bereits")
    if not col.get("gs_generated"): raise ValueError("Keine Game Studio Collection")
    layer=bpy.context.view_layer
    active=layer.objects.active
    selected=list(bpy.context.selected_objects)
    hidden={}
    try:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in col.all_objects:
            if obj.get("gs_collision") or obj.get("gs_lod"):
                if not extras: continue
            hidden[obj]=obj.hide_get()
            obj.hide_set(False); obj.select_set(True)
        if fmt in ("GLB","GLTF"):
            result=bpy.ops.export_scene.gltf(filepath=str(path),export_format="GLB" if fmt=="GLB" else "GLTF_SEPARATE",use_selection=True,export_animations=True)
        elif fmt=="FBX":
            axes={"UNREAL":("-Y","Z"),"UNITY":("-Z","Y")}.get(engine,("-Z","Y"))
            result=bpy.ops.export_scene.fbx(filepath=str(path),use_selection=True,axis_forward=axes[0],axis_up=axes[1],add_leaf_bones=False)
        elif fmt=="OBJ": result=bpy.ops.wm.obj_export(filepath=str(path),export_selected_objects=True)
        else: result=bpy.ops.wm.stl_export(filepath=str(path),export_selected_objects=True)
        if "FINISHED" not in result or not path.is_file(): raise RuntimeError("Export nicht abgeschlossen")
        return path
    finally:
        bpy.ops.object.select_all(action="DESELECT")
        for obj,state in hidden.items(): obj.hide_set(state)
        for obj in selected: obj.select_set(True)
        layer.objects.active=active

def backup(directory):
    directory=Path(directory).expanduser()
    if not directory.is_dir(): raise ValueError("Backup-Ordner existiert nicht")
    stamp=datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    path=directory / ("GameStudio-"+stamp+".blend")
    if path.exists(): raise FileExistsError(path)
    result=bpy.ops.wm.save_as_mainfile(filepath=str(path),copy=True)
    if "FINISHED" not in result or not path.is_file(): raise RuntimeError("Backup fehlgeschlagen")
    return path
