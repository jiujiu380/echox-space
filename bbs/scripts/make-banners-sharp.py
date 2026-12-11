
from PIL import Image, ImageDraw
import numpy as np, math, os
OUT = r"E:\College\bbscx\bbs\assets"
GLY = r"E:\College\bbscx\gly\assets\banners"
os.makedirs(OUT, exist_ok=True); os.makedirs(GLY, exist_ok=True)

def vgrad(size, top, bottom):
    w,h = size
    y = np.linspace(0,1,h)[:,None,None]
    arr = np.array(top,np.float32)*(1-y) + np.array(bottom,np.float32)*y
    return Image.fromarray(np.repeat(arr,w,axis=1).astype(np.uint8), "RGB").convert("RGBA")

def layer(base, painter):
    ov = Image.new("RGBA", base.size, (0,0,0,0))
    painter(ImageDraw.Draw(ov))
    return Image.alpha_composite(base, ov)

def grain(img, amount=2):
    a = np.asarray(img).astype(np.int16)
    n = np.random.default_rng(11).integers(-amount, amount+1, a.shape[:2])[:,:,None]
    a[:,:,:3] = np.clip(a[:,:,:3]+n,0,255)
    return Image.fromarray(a.astype(np.uint8), img.mode)

# 01 navy -> blue, vertical rules + light beam
b1 = vgrad((1200,640),(6,16,34),(14,88,200))
def p1(d):
    for x in range(0,1200,48):
        d.line([(x,0),(x,640)], fill=(190,220,255,14), width=1)
    for y in range(0,640,48):
        d.line([(0,y),(1200,y)], fill=(190,220,255,10), width=1)
    d.polygon([(760,640),(1200,80),(1200,640)], fill=(120,180,255,26))
    d.line([(640,640),(1200,40)], fill=(180,220,255,70), width=1)
    d.line([(700,640),(1200,120)], fill=(180,220,255,40), width=1)
    for i in range(3):
        d.line([(0,530+i*26),(1200,530+i*26)], fill=(6,16,34,90), width=1)
b1 = layer(b1, p1)
grain(b1).convert("RGB").save(os.path.join(OUT,"banner-1.png"))

# 02 near black with electric bars
b2 = vgrad((1200,640),(5,7,10),(10,16,24))
def p2(d):
    for i in range(28):
        x = 600 + i*21
        h = int(90 + 240 * abs(math.sin(i*0.7)))
        d.rectangle([x, 470-h, x+7, 470], fill=(46,139,255, 40 + (i%7)*10))
    d.line([(0,470),(1200,470)], fill=(120,190,255,90), width=1)
    d.line([(0,472),(1200,472)], fill=(255,255,255,16), width=1)
    d.polygon([(0,640),(350,320),(700,640)], fill=(20,45,80,42))
b2 = layer(b2, p2)
grain(b2).convert("RGB").save(os.path.join(OUT,"banner-2.png"))

# 03 paper with blue blocks
b3 = vgrad((1200,640),(238,238,232),(250,250,246))
def p3(d):
    for x in range(0,1200,60):
        d.line([(x,0),(x,640)], fill=(10,22,36,12), width=1)
    for y in range(0,640,60):
        d.line([(0,y),(1200,y)], fill=(10,22,36,12), width=1)
    d.rectangle([760,0,1200,640], fill=(46,139,255,26))
    d.rectangle([820,120,1080,410], fill=(46,139,255,235))
    d.rectangle([860,160,1040,370], fill=(248,250,252,255))
    d.rectangle([900,200,1000,330], fill=(10,22,36,255))
    d.rectangle([60,520,420,560], fill=(10,22,36,235))
b3 = layer(b3, p3)
grain(b3).convert("RGB").save(os.path.join(OUT,"banner-3.png"))

for i in (1,2,3):
    Image.open(os.path.join(OUT,f"banner-{i}.png")).save(os.path.join(GLY,f"banner-{i}.png"))
print("banners regenerated with overlays")
