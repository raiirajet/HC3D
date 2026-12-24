import bpy
import math

def character(b, root, creature=False):
    """Rigid low-poly limbs with real armature modifiers and vertex groups."""
    arm=bpy.data.armatures.new("GS Skeleton")
    rig=bpy.data.objects.new("GS Rig",arm)
    b.collection.objects.link(rig)
    rig.parent=root
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode="EDIT")
    bones={}
    def bone(name,head,tail,parent=None):
        x=arm.edit_bones.new(name); x.head=head; x.tail=tail
        if parent: x.parent=bones[parent]
        bones[name]=x
    bone("pelvis",(0,0,.9),(0,0,1.15))
    bone("spine",(0,0,1.15),(0,0,1.65),"pelvis")
    bone("head",(0,0,1.65),(0,0,2.1),"spine")
    for s,side in ((-1,"L"),(1,"R")):
        bone("arm."+side,(s*.32,0,1.55),(s*.65,0,1.12),"spine")
        bone("leg."+side,(s*.20,0,.95),(s*.20,0,.15),"pelvis")
    bpy.ops.object.mode_set(mode="OBJECT")
    def part(name,shape,pos,size,mat,joint,rot=(0,0,0)):
        o=b.part(root,name,shape,pos,size,mat,rot)
        group=o.vertex_groups.new(name=joint)
        group.add(list(range(len(o.data.vertices))),1,"REPLACE")
        mod=o.modifiers.new("GS Skin","ARMATURE"); mod.object=rig
        return o
    part("Torso","cube",(0,0,1.36),(.61,.36,.58),"moss" if creature else "cloth","spine")
    part("Belt","cube",(0,0,1.02),(.66,.40,.13),"gold","pelvis")
    part("Head","sphere",(0,0,1.87),(.55,.46,.56),"moss" if creature else "skin","head")
    for s,side in ((-1,"L"),(1,"R")):
        part("Leg "+side,"cylinder",(s*.2,0,.55),(.25,.25,.85),"iron","leg."+side)
        part("Boot "+side,"cube",(s*.2,-.08,.12),(.29,.42,.24),"wood","leg."+side)
        part("Arm "+side,"cylinder",(s*.48,0,1.34),(.23,.23,.53),"iron","arm."+side,(0,-s*.6,0))
        part("Hand "+side,"sphere",(s*.66,0,1.12),(.24,.24,.24),"skin","arm."+side)
        part("Eye "+side,"sphere",(s*.11,-.21,1.9),(.075,.045,.075),"magic","head")
        if creature:
            part("Horn "+side,"cone",(s*.23,0,2.16),(.2,.2,.55),"gold","head",(0,s*.2,0))
        else:
            part("Shoulder "+side,"sphere",(s*.32,0,1.56),(.36,.37,.26),"gold","arm."+side)
    if not creature: part("Hood","sphere",(0,.06,1.98),(.62,.53,.41),"cloth","head")
    return rig

def animate(root,motion):
    rig=next((o for o in root.children_recursive if o.type=="ARMATURE"),None)
    if rig and motion in ("idle","walk"):
        for frame,mult in ((1,0),(9,1),(17,0),(25,-1),(33,0)):
            for bone in rig.pose.bones:
                bone.rotation_mode="XYZ"
                a=0
                if motion=="walk":
                    if bone.name.startswith("leg."): a=.45*mult*(1 if bone.name.endswith("L") else -1)
                    if bone.name.startswith("arm."): a=-.32*mult*(1 if bone.name.endswith("L") else -1)
                elif bone.name=="spine": a=.035*mult
                bone.rotation_euler=(a,0,0)
                bone.keyframe_insert("rotation_euler",frame=frame)
        rig.animation_data.action.name="GS "+motion.title()
    else:
        for frame,a in ((1,0),(17,math.pi),(33,math.tau)):
            root.rotation_euler.z=a if motion=="spin" else 0
            root.keyframe_insert("rotation_euler",frame=frame)
            if motion!="spin":
                orig=root.location.z
                root.location.z=orig+(.07 if frame==17 else (-.07 if frame==33 else 0))
                root.keyframe_insert("location",frame=frame)
