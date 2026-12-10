
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os, math

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(BASE, "assets")
os.makedirs(ASSETS, exist_ok=True)

def load_rgb(path):
    return Image.open(path).convert("RGB")

def corner_bg(img):
    a = np.asarray(img).astype(np.float32)
    h, w, _ = a.shape
    s = 12
    corners = np.concatenate([a[:s,:s].reshape(-1,3), a[:s,-s:].reshape(-1,3), a[-s:,:s].reshape(-1,3), a[-s:,-s:].reshape(-1,3)])
    return np.median(corners, axis=0)

def matte(img, soft=190.0, floor=6.0):
    a = np.asarray(img).astype(np.float32)
    bg = corner_bg(img)
    d = np.abs(a - bg).max(axis=2)
    # keep the original colour, only derive a soft alpha: pairs with the matching
    # light / dark page backgrounds, so no halo is visible.
    alpha = np.clip((d - floor) / soft, 0.0, 1.0)
    rgba = np.dstack([a, alpha * 255]).astype(np.uint8)
    im = Image.fromarray(rgba, "RGBA")
    bbox = im.getchannel("A").point(lambda v: 255 if v > 90 else 0).getbbox()
    im = im.crop(bbox)
    # pad
    pad = 12
    canvas = Image.new("RGBA", (im.width + pad*2, im.height + pad*2), (0,0,0,0))
    canvas.alpha_composite(im, (pad, pad))
    return canvas

def fit_width(im, width):
    h = round(im.height * width / im.width)
    return im.resize((width, h), Image.LANCZOS)

# the day logo already ships with a real alpha channel; matte() would read the
# transparent background as black, so crop it directly instead.
light_src = Image.open(os.path.join(BASE, "design", "logo-light-src.webp")).convert("RGBA")
bbox = light_src.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
light = light_src.crop(bbox)
_pad = 14
_c = Image.new("RGBA", (light.width + _pad*2, light.height + _pad*2), (0,0,0,0))
_c.alpha_composite(light, (_pad, _pad))
light = _c
dark  = matte(load_rgb(os.path.join(BASE, "design", "logo-dark-src.jpg")), soft=200.0, floor=12.0)
fit_width(light, 1200).save(os.path.join(ASSETS, "logo-light.png"))
fit_width(dark, 1200).save(os.path.join(ASSETS, "logo-dark.png"))
# mark: the leading 'Echo' + X, used for loading states / about
fit_width(light, 560).save(os.path.join(ASSETS, "logo-light-sm.png"))
fit_width(dark, 560).save(os.path.join(ASSETS, "logo-dark-sm.png"))

def radial_glow(size, inner=(46, 124, 255, 90), outer=(6, 10, 18, 0)):
    w, h = size
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = w * 0.5, h * 0.46
    dist = np.sqrt(((x - cx) / (w * 0.62)) ** 2 + ((y - cy) / (h * 0.62)) ** 2)
    t = np.clip(1 - dist, 0, 1) ** 2.2
    arr = np.zeros((h, w, 4), np.float32)
    for i in range(4):
        arr[:,:,i] = outer[i] + (inner[i] - outer[i]) * t
    return Image.fromarray(arr.astype(np.uint8), "RGBA")

def compose_icon(size=1024, logo_w=780, glow=0.9):
    bg = Image.new("RGBA", (size, size), (7, 11, 18, 255))
    g = radial_glow((size, size), inner=(40, 122, 255, int(110 * glow)), outer=(7, 11, 18, 0))
    bg.alpha_composite(g)
    im = fit_width(dark, logo_w)
    bg.alpha_composite(im, ((size - im.width)//2, (size - im.height)//2))
    return bg

icon = compose_icon()
icon.convert("RGB").save(os.path.join(ASSETS, "icon.png"))
icon.convert("RGB").resize((128,128), Image.LANCZOS).save(os.path.join(ASSETS, "favicon.png"))

# adaptive icon foreground: transparent with logo inside the 66% safe circle
fg = Image.new("RGBA", (1024,1024), (0,0,0,0))
im = fit_width(dark, 640)
fg.alpha_composite(im, ((1024-im.width)//2, (1024-im.height)//2))
fg.save(os.path.join(ASSETS, "adaptive-icon.png"))

# monochrome: silhouette from dark logo's white wordmark
sil = Image.new("RGBA", (1024,1024), (0,0,0,0))
w = fit_width(dark, 640)
white = Image.new("RGBA", w.size, (255,255,255,255))
white.putalpha(w.getchannel("A"))
sil.alpha_composite(white, ((1024-white.width)//2, (1024-white.height)//2))
sil.save(os.path.join(ASSETS, "monochrome-icon.png"))

splash = Image.new("RGBA", (1024,1024), (7,11,18,255))
sp = radial_glow((1024,1024), inner=(30, 95, 220, 80), outer=(7,11,18,0))
splash.alpha_composite(sp)
sl = fit_width(dark, 700)
splash.alpha_composite(sl, ((1024-sl.width)//2, (1024-sl.height)//2))
splash.convert("RGB").save(os.path.join(ASSETS, "splash-icon.png"))

# ---------- banners ----------
def vgrad(size, top, bottom):
    w, h = size
    y = np.linspace(0, 1, h)[:, None, None]
    top = np.array(top, np.float32); bottom = np.array(bottom, np.float32)
    arr = top * (1 - y) + bottom * y
    return Image.fromarray(np.repeat(arr, w, axis=1).astype(np.uint8), "RGB")

def rings(img, center, radii, color, width=2, alpha=80, squash=1.0):
    layer = Image.new("RGBA", img.size, (0,0,0,0))
    d = ImageDraw.Draw(layer)
    cx, cy = center
    for r in radii:
        d.ellipse([cx - r, cy - r*squash, cx + r, cy + r*squash], outline=color + (alpha,), width=width)
    img.alpha_composite(layer)

def grain(img, amount=4):
    a = np.asarray(img).astype(np.int16)
    noise = np.random.default_rng(7).integers(-amount, amount+1, a.shape[:2])[:,:,None]
    a[:,:,:3] = np.clip(a[:,:,:3] + noise, 0, 255)
    return Image.fromarray(a.astype(np.uint8), img.mode)

# banner 1 - electric blue
b1 = vgrad((1200, 640), (10, 33, 73), (18, 98, 230)).convert("RGBA")
rings(b1, (980, 330), [120, 210, 310, 420], (255,255,255), 2, 46, 1.0)
rings(b1, (980, 330), [70, 160, 260, 370], (120, 190, 255), 1, 60, 1.0)
d = ImageDraw.Draw(b1)
for i in range(3):
    y = 130 + i * 74
    d.line([(620, y), (1200, y - 150)], fill=(255,255,255,12), width=1)
b1 = b1.filter(ImageFilter.GaussianBlur(0.4))
grain(b1, 3).convert("RGB").save(os.path.join(ASSETS, "banner-1.png"))

# banner 2 - deep space waveform
b2 = vgrad((1200, 640), (5, 9, 16), (12, 24, 44)).convert("RGBA")
d = ImageDraw.Draw(b2)
for k in range(4):
    pts = []
    for x in range(0, 1201, 8):
        y = 340 + 70 * math.sin(x / 95 + k * 1.7) * math.exp(-((x-760)**2) / 520000) + k * 12
        pts.append((x, y))
    d.line(pts, fill=(60, 150, 255, 40 + k * 18), width=2 if k else 3)
rings(b2, (900, 330), [180, 260, 340], (64, 156, 255), 1, 36, 1.0)
grain(b2, 3).convert("RGB").save(os.path.join(ASSETS, "banner-2.png"))

# banner 3 - paper light
b3 = vgrad((1200, 640), (232, 240, 253), (247, 251, 255)).convert("RGBA")
d = ImageDraw.Draw(b3)
d.ellipse([720, -220, 1420, 480], fill=(46, 139, 255, 30))
d.ellipse([840, -90, 1300, 370], fill=(46, 139, 255, 26))
rings(b3, (1000, 300), [110, 180, 250, 320], (46, 139, 255), 2, 42, 1.0)
for i in range(18):
    x = 60 + i * 22
    d.line([(x, 0), (x + 180, 640)], fill=(15, 60, 130, 8), width=1)
b3.convert("RGB").save(os.path.join(ASSETS, "banner-3.png"))

# ---------- source covers ----------
def grid(img, step=56, color=(255,255,255), alpha=14):
    d = ImageDraw.Draw(img)
    w, h = img.size
    for x in range(0, w, step): d.line([(x,0),(x,h)], fill=color+(alpha,), width=1)
    for y in range(0, h, step): d.line([(0,y),(w,y)], fill=color+(alpha,), width=1)

def cover(name, size, top, bottom, kind):
    img = vgrad(size, top, bottom).convert("RGBA")
    w, h = size
    d = ImageDraw.Draw(img)
    if kind == "grid":
        grid(img, 64, (160, 205, 255), 18)
        d.rounded_rectangle([w*0.12, h*0.18, w*0.88, h*0.52], radius=22, outline=(140,195,255,120), width=2)
        for i in range(5):
            d.line([(w*0.17, h*0.27 + i*34), (w*0.17 + (w*0.42 if i%2 else w*0.58), h*0.27 + i*34)], fill=(255,255,255,55 if i%2 else 95), width=8)
        rings(img, (w*0.76, h*0.78), [90, 150, 220], (80, 170, 255), 1, 55, 0.62)
    elif kind == "waves":
        for k in range(9):
            pts = [(x, h*0.62 + 90*math.sin(x/130 + k*0.8) + k*22) for x in range(0, w+1, 10)]
            d.line(pts, fill=(255,255,255, 16 + k*5), width=2)
        d.ellipse([w*0.55, -h*0.12, w*1.2, h*0.5], fill=(255,255,255,20))
    elif kind == "rings":
        rings(img, (w*0.52, h*0.44), [60, 120, 190, 270, 360], (255,255,255), 2, 36, 1.0)
        d.ellipse([w*0.32, h*0.26, w*0.72, h*0.66], fill=(255,255,255,30))
    elif kind == "paper":
        d.polygon([(0,h), (w*0.55,h*0.15), (w,h*0.4), (w,h)], fill=(46,139,255,26))
        rings(img, (w*0.78, h*0.7), [80, 140, 200], (46,139,255), 2, 60, 1.0)
        grid(img, 70, (16, 60, 130), 10)
    elif kind == "terminal":
        d.rounded_rectangle([w*0.1, h*0.16, w*0.9, h*0.6], radius=26, fill=(255,255,255,18), outline=(160,210,255,90), width=2)
        d.ellipse([w*0.14, h*0.2, w*0.17, h*0.23], fill=(255,120,120,180))
        d.ellipse([w*0.19, h*0.2, w*0.22, h*0.23], fill=(255,205,100,180))
        d.ellipse([w*0.24, h*0.2, w*0.27, h*0.23], fill=(110,230,160,180))
        for i in range(7):
            yy = h*0.28 + i*30
            d.line([(w*0.15, yy), (w*0.15 + w*(0.2 + 0.4*((i*37)%7)/7), yy)], fill=(150,205,255,90), width=6)
    elif kind == "echo":
        rings(img, (w*0.5, h*0.42), [70, 130, 200, 280], (255,255,255), 3, 70, 1.0)
        d.line([(w*0.3, h*0.2), (w*0.7, h*0.62)], fill=(255,255,255,150), width=6)
        d.line([(w*0.7, h*0.2), (w*0.3, h*0.62)], fill=(255,255,255,150), width=6)
        d.ellipse([w*0.44, h*0.36, w*0.56, h*0.48], fill=(255,255,255,40))
    grain(img, 2).convert("RGB").save(os.path.join(ASSETS, name))

cover("cover-1.png", (900, 1180), (6, 18, 40), (12, 62, 140), "grid")
cover("cover-2.png", (900, 980), (30, 16, 70), (66, 36, 150), "waves")
cover("cover-3.png", (900, 1240), (5, 40, 46), (10, 100, 110), "rings")
cover("cover-4.png", (900, 1000), (232, 242, 255), (200, 224, 255), "paper")
cover("cover-5.png", (900, 1150), (7, 12, 22), (18, 38, 66), "terminal")
cover("cover-6.png", (900, 1040), (10, 42, 96), (28, 120, 240), "echo")

print("assets done")
