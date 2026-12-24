"""Deterministic, original procedural low-poly fantasy assets."""
import math
import random
from .rigging import character

def build(b, root, preset, seed=42):
    rng = random.Random(seed)
    def p(name,shape,pos,size,mat,rot=(0,0,0),vertices=8):
        return b.part(root,name,shape,pos,size,mat,rot,vertices)
    def tree(x,y):
        h=rng.uniform(2.5,4)
        p("Trunk","cylinder",(x,y,h*.35),(.32,.32,h*.7),"wood")
        for i in range(3):
            w=1.8-i*.4
            p("Pine crown","cone",(x,y,h*(.55+i*.18)),(w,w,h*.48),"moss")
    def tower(x,y):
        p("Keep","cylinder",(x,y,2),(2.2,2.2,4),"stone",vertices=12)
        p("Roof","cone",(x,y,4.7),(3,3,1.6),"cloth",vertices=12)
        p("Gate","cube",(x,y-1.08,.65),(.65,.12,1.25),"wood")
        for i in range(8):
            a=i*math.tau/8
            p("Corbel","cube",(x+1.1*math.cos(a),y+1.1*math.sin(a),3.8),(.42,.42,.48),"stone")
    def house(x,y):
        p("Foundation","cube",(x,y,.15),(2.5,2.1,.3),"stone")
        p("Walls","cube",(x,y,1.15),(2.3,1.9,1.8),"wood")
        p("Roof","cone",(x,y,2.45),(3.4,3.0,1.2),"cloth",(0,0,math.pi/4),4)
        p("Door","cube",(x,y-1, .75),(.6,.12,1.2),"stone")
        for dx in (-.7,.7): p("Window","cube",(x+dx,y-1.01,1.45),(.42,.1,.5),"magic")
    if preset in ("character","creature"): character(b,root,preset=="creature")
    elif preset=="sword":
        p("Blade","cube",(0,0,1.15),(.18,.07,1.7),"iron",(0,0,math.pi/4))
        p("Tip","cone",(0,0,2.15),(.2,.2,.35),"iron",vertices=4)
        p("Guard","cube",(0,0,.27),(.75,.17,.12),"gold")
        p("Grip","cylinder",(0,0,0),(.15,.15,.45),"wood")
        p("Pommel","sphere",(0,0,-.28),(.23,.23,.23),"gold")
    elif preset=="shield":
        p("Shield","cylinder",(0,0,1),(1.25,1.25,.18),"wood",(math.pi/2,0,0),12)
        p("Boss","sphere",(0,-.13,1),(.35,.25,.35),"iron")
        for i in range(12):
            a=i*math.tau/12
            p("Rivet","sphere",(.54*math.cos(a),-.12,1+.54*math.sin(a)),(.1,.1,.1),"gold")
    elif preset=="chest":
        p("Chest","cube",(0,0,.35),(1.25,.75,.7),"wood")
        p("Lid","cube",(0,0,.77),(1.3,.8,.22),"wood")
        for x in (-.45,.45): p("Strap","cube",(x,0,.46),(.12,.8,.95),"iron")
        p("Lock","cube",(0,-.42,.58),(.24,.1,.27),"gold")
    elif preset=="crystal":
        for i in range(6):
            x,y=(rng.uniform(-.5,.5) for _ in range(2))
            z=rng.uniform(.5,1.4)
            p("Crystal","cone",(x,y,z/2),(.45,.45,z),"magic",vertices=5)
        p("Base","cylinder",(0,0,.12),(1.5,1.5,.24),"stone")
    elif preset=="tree": tree(0,0)
    elif preset=="tower": tower(0,0)
    elif preset=="forest":
        p("Ground","cube",(0,0,-.15),(16,16,.3),"moss")
        for x in range(-6,7,3):
            for y in range(-6,7,3): tree(x+rng.uniform(-.5,.5),y+rng.uniform(-.5,.5))
    elif preset=="village":
        p("Ground","cube",(0,0,-.15),(16,14,.3),"moss")
        p("Road","cube",(0,0,.01),(2.0,14,.05),"stone")
        for x in (-4,4):
            for y in (-4,0,4): house(x,y)
        tower(0,5)
    elif preset=="dungeon":
        p("Floor","cube",(0,0,-.2),(10,10,.4),"stone")
        for x in range(-5,6,2):
            for y in (-5,5):
                if (x,y)!=(1,-5): p("Wall module","cube",(x,y,1.3),(2,.6,2.6),"stone")
        for x in (-5,5):
            for y in range(-3,4,2): p("Wall module","cube",(x,y,1.3),(.6,2,2.6),"stone")
        for x in (-3,3):
            for y in (-3,3):
                p("Pillar","cylinder",(x,y,1.2),(.6,.6,2.4),"stone")
                p("Rune","sphere",(x,y,2.55),(.35,.35,.35),"magic")
    else: raise ValueError("Unknown preset")
