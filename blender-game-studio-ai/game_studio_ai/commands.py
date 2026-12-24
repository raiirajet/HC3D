"""Bounded JSON command protocol. No code, paths, URLs or arbitrary operators."""
import json
import math
import re

MAX_BYTES = 65536
MAX_COMMANDS = 32
PRESETS = ("character", "creature", "sword", "shield", "chest", "crystal", "tree", "tower", "village", "dungeon", "forest")
MATERIALS = ("iron", "gold", "wood", "stone", "moss", "cloth", "magic", "skin")
SHAPES = ("cube", "sphere", "cylinder", "cone")
OPS = {
    "generate": ({"preset", "id"}, {"position", "scale", "seed"}),
    "primitive": ({"shape", "id"}, {"position", "scale", "material"}),
    "transform": ({"id"}, {"position", "scale", "rotation"}),
    "material": ({"id", "material"}, set()),
    "lod": ({"id", "ratio"}, set()),
    "collision": ({"id"}, set()),
    "uv": ({"id"}, set()),
    "animate": ({"id", "motion"}, set()),
}

def number(value, lo, hi):
    if type(value) not in (int, float) or not lo <= value <= hi or not math.isfinite(value):
        raise ValueError("Zahl ausserhalb erlaubter Grenzen")
    return float(value)

def vector(value, lo, hi):
    if not isinstance(value, list) or len(value) != 3:
        raise ValueError("Drei Zahlen erwartet")
    return [number(x, lo, hi) for x in value]

def unique(pairs):
    result = {}
    for k, v in pairs:
        if k in result:
            raise ValueError("Doppelter JSON-Schlüssel")
        result[k] = v
    return result

def validate(raw):
    if not isinstance(raw, str) or len(raw.encode("utf-8")) > MAX_BYTES:
        raise ValueError("Plan zu gross")
    try:
        data = json.loads(raw, object_pairs_hook=unique)
    except (ValueError, RecursionError) as exc:
        raise ValueError("Ungültiges JSON") from exc
    if not isinstance(data, dict) or set(data) != {"version", "commands"} or type(data["version"]) is not int or data["version"] != 1:
        raise ValueError("Protokollversion 1 erwartet")
    items = data["commands"]
    if not isinstance(items, list) or not 1 <= len(items) <= MAX_COMMANDS:
        raise ValueError("1–32 Befehle erwartet")
    ids = set()
    for c in items:
        if not isinstance(c, dict) or not isinstance(c.get("op"), str) or c["op"] not in OPS:
            raise ValueError("Unbekannter Befehl")
        req, opt = OPS[c["op"]]
        keys = set(c) - {"op"}
        if not req <= keys <= req | opt:
            raise ValueError("Unzulässige Befehlsfelder")
        if not isinstance(c["id"], str) or not re.fullmatch(r"[A-Za-z][A-Za-z0-9_]{0,31}", c["id"]):
            raise ValueError("Ungültige ID")
        if c["op"] in ("generate", "primitive"):
            if c["id"] in ids: raise ValueError("Doppelte Objekt-ID")
            ids.add(c["id"])
        elif c["id"] not in ids:
            raise ValueError("Nur im selben Plan erzeugte Objekte bearbeitbar")
        for key, choices in (("preset", PRESETS), ("shape", SHAPES), ("material", MATERIALS), ("motion", ("idle", "walk", "spin"))):
            if key in c and c[key] not in choices: raise ValueError("Ungültiger Wert: " + key)
        for key, low, high in (("position", -1000, 1000), ("scale", .05, 20), ("rotation", -360, 360)):
            if key in c: vector(c[key], low, high)
        if "seed" in c and (type(c["seed"]) is not int or not 0 <= c["seed"] <= 2147483647):
            raise ValueError("Ungültiger Seed")
        if "ratio" in c: number(c["ratio"], .05, .95)
    return data

def system_prompt():
    return """You are a fantasy game asset planner. Output ONLY JSON, no markdown.
Schema: {"version":1,"commands":[{"op":"generate","id":"hero","preset":"character","position":[0,0,0],"scale":[1,1,1],"seed":42}]}.
Allowed presets: """ + ", ".join(PRESETS) + """
Allowed materials: """ + ", ".join(MATERIALS) + """
Commands: generate (id,preset, optional position,scale,seed); primitive (id,shape, optional position,scale,material), shapes cube,sphere,cylinder,cone; transform (id, optional position,scale,rotation in degrees); material (id,material); lod (id,ratio 0.05–0.95); collision (id); uv (id); animate (id,motion idle/walk/spin).
Reference only IDs created earlier in the same plan; unique IDs; max 32 commands. Units meters. Never include Python, file names, URLs, extra fields or filesystem instructions. Use multiple primitives to customize assets."""
