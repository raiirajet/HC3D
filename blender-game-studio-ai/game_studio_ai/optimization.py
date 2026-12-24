import bpy
import math
from mathutils import Vector
from .geometry import meshes

def lod(b,root,ratio):
    for obj in meshes(root):
        duplicate=obj.copy()
        duplicate.data=obj.data.copy()
        b.collection.objects.link(duplicate)
        duplicate.name=obj.name+"_LOD1"
        duplicate["gs_lod"]=True
        modifier=duplicate.modifiers.new("GS LOD","DECIMATE")
        modifier.ratio=ratio
        duplicate.hide_set(True)
        duplicate.hide_render=True

def collision(b,root):
    bpy.context.view_layer.update()
    inv=root.matrix_world.inverted()
    points=[inv @ obj.matrix_world @ Vector(v) for obj in meshes(root) for v in obj.bound_box]
    if not points: raise ValueError("Keine Meshes")
    low=Vector([min(p[i] for p in points) for i in range(3)])
    high=Vector([max(p[i] for p in points) for i in range(3)])
    c=b.part(root,root.name+"_COL","cube",(low+high)/2,high-low,"iron")
    c["gs_collision"]=True
    c.display_type="WIRE"
    c.hide_render=True
    c.hide_set(True)
    return c

def uv(root):
    for obj in meshes(root):
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.mode_set(mode="EDIT")
        try:
            bpy.ops.mesh.select_all(action="SELECT")
            bpy.ops.uv.smart_project(island_margin=.025)
        finally:
            bpy.ops.object.mode_set(mode="OBJECT")

def quality(objects):
    result={"meshes":0,"triangles":0,"vertices":0,"missing_uv":0,"missing_material":0,"degenerate_faces":0,"nonfinite_vertices":0,"lod_meshes":0,"colliders":0}
    for obj in objects:
        if obj.type!="MESH": continue
        if obj.get("gs_lod"): result["lod_meshes"]+=1; continue
        if obj.get("gs_collision"): result["colliders"]+=1; continue
        m=obj.data
        m.calc_loop_triangles()
        result["meshes"]+=1; result["triangles"]+=len(m.loop_triangles)
        result["vertices"]+=len(m.vertices)
        result["missing_uv"]+=int(not m.uv_layers)
        result["missing_material"]+=int(not m.materials)
        result["degenerate_faces"]+=sum(p.area<1e-10 for p in m.polygons)
        result["nonfinite_vertices"]+=sum(not all(math.isfinite(x) for x in v.co) for v in m.vertices)
    return result
