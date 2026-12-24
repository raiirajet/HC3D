import bpy
import math
from mathutils import Vector
from .materials import create

class Builder:
    def __init__(self, collection):
        self.collection = collection
        self.materials = {}
    def move(self, obj):
        for col in list(obj.users_collection):
            col.objects.unlink(obj)
        self.collection.objects.link(obj)
        return obj
    def mat(self, name):
        if name not in self.materials: self.materials[name] = create(name)
        return self.materials[name]
    def root(self, name):
        obj = bpy.data.objects.new(name, None)
        self.collection.objects.link(obj)
        obj.empty_display_size = .3
        return obj
    def part(self, root, name, shape, pos, size, material, rotation=(0,0,0), vertices=8):
        ops = bpy.ops.mesh
        if shape == "cube": ops.primitive_cube_add(size=1)
        elif shape == "sphere": ops.primitive_uv_sphere_add(segments=12, ring_count=8, radius=.5)
        elif shape == "cylinder": ops.primitive_cylinder_add(vertices=vertices, radius=.5, depth=1)
        elif shape == "cone": ops.primitive_cone_add(vertices=vertices, radius1=.5, depth=1)
        else: raise ValueError("shape")
        obj = self.move(bpy.context.object)
        obj.name = name
        obj.parent = root
        obj.location = pos
        obj.scale = size
        obj.rotation_euler = rotation
        obj.data.materials.append(self.mat(material))
        return obj
    def link(self, root, name, a, b, width, material):
        a,b = Vector(a),Vector(b)
        d=b-a
        obj=self.part(root,name,"cylinder",(a+b)/2,(width,width,d.length),material)
        obj.rotation_euler=d.to_track_quat("Z","Y").to_euler()
        return obj

def meshes(root):
    return [x for x in root.children_recursive if x.type=="MESH" and not x.get("gs_collision") and not x.get("gs_lod")]
