import bpy
import math
import uuid
from .commands import validate
from .geometry import Builder, meshes
from .generators import build
from .optimization import lod,collision,uv
from .rigging import animate

def execute(raw):
    data=validate(raw)
    if bpy.context.mode!="OBJECT": raise ValueError("Bitte zuerst in den Objektmodus wechseln")
    # Isolated collection; never edit or delete existing objects.
    tag="GS_"+uuid.uuid4().hex[:8]
    col=bpy.data.collections.new(tag)
    col["gs_generated"]=True
    bpy.context.scene.collection.children.link(col)
    b=Builder(col)
    roots={}
    selection=list(bpy.context.selected_objects)
    active=bpy.context.view_layer.objects.active
    tracked=(bpy.data.meshes,bpy.data.armatures,bpy.data.materials,bpy.data.actions)
    before=[set(block.as_pointer() for block in kind) for kind in tracked]
    try:
        for cmd in data["commands"]:
            op, ident=cmd["op"],cmd["id"]
            if op in ("generate","primitive"):
                root=b.root(ident)
                roots[ident]=root
                if op=="generate": build(b,root,cmd["preset"],cmd.get("seed",42))
                else: b.part(root,ident+" mesh",cmd["shape"],(0,0,0),(1,1,1),cmd.get("material","stone"))
            else: root=roots[ident]
            if op in ("generate","primitive","transform"):
                if "position" in cmd: root.location=cmd["position"]
                if "scale" in cmd: root.scale=cmd["scale"]
                if "rotation" in cmd: root.rotation_euler=[math.radians(x) for x in cmd["rotation"]]
            elif op=="material":
                for obj in meshes(root):
                    obj.data.materials.clear(); obj.data.materials.append(b.mat(cmd["material"]))
            elif op=="lod": lod(b,root,cmd["ratio"])
            elif op=="collision": collision(b,root)
            elif op=="uv": uv(root)
            elif op=="animate": animate(root,cmd["motion"])
        return col
    except Exception:
        if bpy.context.mode!="OBJECT": bpy.ops.object.mode_set(mode="OBJECT")
        for obj in list(col.objects): bpy.data.objects.remove(obj,do_unlink=True)
        bpy.data.collections.remove(col)
        for kind, old in zip(tracked,before):
            for block in list(kind):
                if block.as_pointer() not in old and block.users==0: kind.remove(block)
        raise
    finally:
        bpy.ops.object.select_all(action="DESELECT")
        for obj in selection:
            if obj.name in bpy.context.view_layer.objects: obj.select_set(True)
        bpy.context.view_layer.objects.active=active
