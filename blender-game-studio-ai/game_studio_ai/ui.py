import bpy
import json
import hashlib
from bpy.props import (StringProperty, BoolProperty, IntProperty, EnumProperty, PointerProperty)
from bpy_extras.io_utils import ExportHelper
from .commands import PRESETS, validate
from .providers import request_plan
from .executor import execute
from .optimization import quality
from .exporting import export_collection,backup,FORMATS
from .agent import INBOX

PLAN_NAME="Game Studio Plan"
def plan_text():
    return bpy.data.texts.get(PLAN_NAME) or bpy.data.texts.new(PLAN_NAME)
def put_plan(raw):
    validate(raw)
    t=plan_text(); t.clear(); t.write(raw)

def chosen(context):
    name=context.scene.gs_settings.collection
    col=bpy.data.collections.get(name)
    if not col or not col.get("gs_generated") or col not in context.scene.collection.children.values():
        raise ValueError("Erzeuge zuerst ein Asset oder wähle seine Collection")
    return col

def fail(op,exc):
    op.report({"ERROR"},str(exc)[:200]); return {"CANCELLED"}

class Settings(bpy.types.PropertyGroup):
    preset: EnumProperty(items=[(p,p.title(),"") for p in PRESETS],name="Fantasy-Asset")
    seed: IntProperty(name="Seed", default=42,min=0,max=2147483647)
    prompt: StringProperty(name="Anforderung",description="Nur Text; keine Geheimnisse eingeben")
    provider: EnumProperty(name="Anbieter",items=[(p,p.title(),"") for p in ("OPENAI","CLAUDE","GEMINI","OLLAMA","CUSTOM")])
    model: StringProperty(name="Modell")
    endpoint: StringProperty(name="HTTPS-Endpunkt")
    collection: StringProperty(name="Asset-Collection")
    engine: EnumProperty(name="Engine",items=[(x,x.title(),"") for x in ("ALL","UNITY","UNREAL","GODOT")])
    extras: BoolProperty(name="LOD / Collider exportieren",default=False)
    make_lod: BoolProperty(name="LOD1 erzeugen",default=False)
    make_collision: BoolProperty(name="Kollisionsbox erzeugen",default=False)
    make_uv: BoolProperty(name="UV neu auslegen",default=False)
    motion: EnumProperty(name="Animation",items=[(x,x.title(),"") for x in ("none","idle","walk","spin")])

class GS_OT_preset(bpy.types.Operator):
    bl_idname="gs.preset"; bl_label="Offline-Plan erstellen"
    def execute(self,context):
        s=context.scene.gs_settings
        commands=[{"op":"generate","id":s.preset,"preset":s.preset,"seed":s.seed}]
        if s.make_uv: commands.append({"op":"uv","id":s.preset})
        if s.motion!="none": commands.append({"op":"animate","id":s.preset,"motion":s.motion})
        if s.make_lod: commands.append({"op":"lod","id":s.preset,"ratio":.5})
        if s.make_collision: commands.append({"op":"collision","id":s.preset})
        put_plan(json.dumps({"version":1,"commands":commands},indent=2))
        return {"FINISHED"}

class GS_OT_text_ai(bpy.types.Operator):
    bl_idname="gs.text_ai"; bl_label="Text-KI anfragen (Netzwerk)"
    def invoke(self,context,event): return context.window_manager.invoke_confirm(self,event)
    def execute(self,context):
        s=context.scene.gs_settings
        try:
            if not bpy.app.online_access: raise ValueError("Blender-Onlinezugriff ist deaktiviert")
            put_plan(request_plan(s.provider,s.model,s.prompt,s.endpoint))
        except Exception as exc: return fail(self,exc)
        self.report({"INFO"},"Plan erstellt – vor Anwendung prüfen")
        return {"FINISHED"}

class GS_OT_edit_plan(bpy.types.Operator):
    bl_idname="gs.edit_plan"; bl_label="Plan im Texteditor öffnen"
    def execute(self,context):
        if not context.area: return {"CANCELLED"}
        context.area.type="TEXT_EDITOR"
        context.area.spaces.active.text=plan_text()
        return {"FINISHED"}

class GS_OT_validate(bpy.types.Operator):
    bl_idname="gs.validate"; bl_label="Plan prüfen"
    def execute(self,context):
        try: data=validate(plan_text().as_string())
        except Exception as exc: return fail(self,exc)
        self.report({"INFO"},f"{len(data['commands'])} gültige Befehle")
        return {"FINISHED"}

class GS_OT_apply(bpy.types.Operator):
    bl_idname="gs.apply"; bl_label="Plan anwenden"; bl_options={"REGISTER","UNDO"}
    def invoke(self,context,event):
        try:
            raw=plan_text().as_string()
            validate(raw)
            self._approved=hashlib.sha256(raw.encode()).hexdigest()
        except Exception as exc: return fail(self,exc)
        return context.window_manager.invoke_confirm(self,event)
    def execute(self,context):
        try:
            raw=plan_text().as_string()
            if getattr(self,"_approved",None)!=hashlib.sha256(raw.encode()).hexdigest():
                raise ValueError("Bitte Plan über Bestätigungsdialog freigeben")
            self._approved=None
            col=execute(raw)
            context.scene.gs_settings.collection=col.name
        except Exception as exc: return fail(self,exc)
        self.report({"INFO"},f"Erstellt: {col.name}")
        return {"FINISHED"}

class GS_OT_quality(bpy.types.Operator):
    bl_idname="gs.quality"; bl_label="Qualitätsbericht"
    def execute(self,context):
        try: result=quality(chosen(context).all_objects)
        except Exception as exc: return fail(self,exc)
        t=bpy.data.texts.new("GS Qualitätsbericht")
        t.write(json.dumps(result,indent=2))
        self.report({"INFO"},f"{result['triangles']} Dreiecke · Bericht im Texteditor")
        return {"FINISHED"}

class GS_OT_export(bpy.types.Operator,ExportHelper):
    bl_idname="gs.export"; bl_label="Asset exportieren"
    filename_ext=".glb"
    fmt: EnumProperty(name="Format",items=[(f,f,"") for f in FORMATS])
    def execute(self,context):
        try:
            s=context.scene.gs_settings
            export_collection(chosen(context),bpy.path.abspath(self.filepath),self.fmt,s.engine,s.extras)
        except Exception as exc: return fail(self,exc)
        self.report({"INFO"},"Export gespeichert"); return {"FINISHED"}
    def check(self,context):
        path=bpy.path.ensure_ext(self.filepath,FORMATS[self.fmt])
        if path!=self.filepath:
            self.filepath=path; return True
        return False

class GS_OT_backup(bpy.types.Operator):
    bl_idname="gs.backup"; bl_label="BLEND-Sicherung erstellen"
    directory: StringProperty(subtype="DIR_PATH")
    def invoke(self,context,event):
        context.window_manager.fileselect_add(self); return {"RUNNING_MODAL"}
    def execute(self,context):
        try: backup(bpy.path.abspath(self.directory))
        except Exception as exc: return fail(self,exc)
        self.report({"INFO"},"Sicherung erstellt"); return {"FINISHED"}

class GS_OT_agent_enable(bpy.types.Operator):
    bl_idname="gs.agent_enable"; bl_label="Lokalen Agenten aktivieren"
    def invoke(self,context,event): return context.window_manager.invoke_confirm(self,event)
    def execute(self,context):
        context.window_manager.gs_agent_token=INBOX.enable(); return {"FINISHED"}

class GS_OT_agent_disable(bpy.types.Operator):
    bl_idname="gs.agent_disable"; bl_label="Agent deaktivieren"
    def execute(self,context):
        INBOX.disable(); context.window_manager.gs_agent_token=""; return {"FINISHED"}

class GS_OT_agent_read(bpy.types.Operator):
    bl_idname="gs.agent_read"; bl_label="Agenten-Plan übernehmen"
    def execute(self,context):
        try:
            raw=INBOX.take()
            if raw is None: raise ValueError("Kein Plan vorhanden")
            put_plan(raw)
        except Exception as exc: return fail(self,exc)
        return {"FINISHED"}

class GS_PT_main(bpy.types.Panel):
    bl_label="Game Studio AI"; bl_idname="GS_PT_main"
    bl_space_type="VIEW_3D"; bl_region_type="UI"; bl_category="Game Studio"
    def draw(self,context):
        l=self.layout; s=context.scene.gs_settings
        box=l.box(); box.label(text="Fantasy · Offline",icon="MESH_CUBE")
        box.prop(s,"preset"); box.prop(s,"seed")
        box.prop(s,"make_uv"); box.prop(s,"make_lod"); box.prop(s,"make_collision"); box.prop(s,"motion"); box.operator("gs.preset")
        box=l.box(); box.label(text="Text-KI",icon="WORLD")
        box.prop(s,"provider"); box.prop(s,"model"); box.prop(s,"prompt")
        if s.provider=="CUSTOM": box.prop(s,"endpoint")
        box.operator("gs.text_ai")
        box=l.box(); box.label(text="Plan im Texteditor",icon="TEXT")
        box.operator("gs.edit_plan")
        box.operator("gs.validate"); box.operator("gs.apply")
        box=l.box(); box.label(text="Game-ready",icon="PACKAGE")
        box.prop_search(s,"collection",bpy.data,"collections")
        box.operator("gs.quality"); box.prop(s,"engine"); box.prop(s,"extras")
        box.operator("gs.export"); box.operator("gs.backup")
        box=l.box(); box.label(text="Lokale Agenten-Inbox")
        box.operator("gs.agent_enable"); box.prop(context.window_manager,"gs_agent_token")
        box.operator("gs.agent_read"); box.operator("gs.agent_disable")

CLASSES=(Settings,GS_OT_preset,GS_OT_text_ai,GS_OT_edit_plan,GS_OT_validate,GS_OT_apply,GS_OT_quality,GS_OT_export,GS_OT_backup,GS_OT_agent_enable,GS_OT_agent_disable,GS_OT_agent_read,GS_PT_main)
def register():
    for c in CLASSES: bpy.utils.register_class(c)
    bpy.types.Scene.gs_settings=PointerProperty(type=Settings)
    bpy.types.WindowManager.gs_agent_token=StringProperty(name="Sitzungstoken",subtype="PASSWORD",options={"SKIP_SAVE"})
def unregister():
    INBOX.disable()
    del bpy.types.WindowManager.gs_agent_token
    del bpy.types.Scene.gs_settings
    for c in reversed(CLASSES): bpy.utils.unregister_class(c)
