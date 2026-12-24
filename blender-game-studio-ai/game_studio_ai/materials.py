import bpy

PALETTE = {
    "iron": ((.20,.24,.29,1), .85,.28), "gold": ((.65,.37,.075,1),.8,.3),
    "wood": ((.22,.09,.035,1),0,.76), "stone": ((.28,.32,.36,1),0,.88),
    "moss": ((.09,.30,.12,1),0,.85), "cloth": ((.23,.06,.36,1),0,.8),
    "magic": ((.04,.55,.87,1),.35,.19), "skin": ((.52,.30,.20,1),0,.65),
}
def create(name):
    color, metallic, rough = PALETTE[name]
    mat = bpy.data.materials.new("GS " + name)
    mat.diffuse_color = color
    mat.use_nodes = True
    bs = mat.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = color
    bs.inputs["Metallic"].default_value = metallic
    bs.inputs["Roughness"].default_value = rough
    if name == "magic":
        bs.inputs["Emission Color"].default_value = color
        bs.inputs["Emission Strength"].default_value = 1.5
    return mat
