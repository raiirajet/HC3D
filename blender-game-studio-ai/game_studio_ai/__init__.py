bl_info = {
    "name": "Game Studio AI", "author": "Game Studio AI contributors",
    "version": (0, 1, 0), "blender": (4, 2, 0),
    "location": "3D View > Sidebar > Game Studio",
    "description": "Safe procedural fantasy asset planning and creation",
    "category": "3D View",
}

def register():
    from . import ui
    ui.register()

def unregister():
    from . import ui
    ui.unregister()
