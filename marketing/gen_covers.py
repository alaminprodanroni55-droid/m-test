#!/usr/bin/env python3
"""Generate MAISON marketing covers: 5x 1920x1080 + 1x 1080x1080."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

W, H = 1920, 1080
S = 1080

GOLD = (197, 168, 128)
GOLD_BRIGHT = (227, 200, 149)
TEXT = (245, 241, 232)
MUTED = (150, 160, 195)
CARD = (17, 26, 62)
CARD2 = (13, 20, 50)
BORDER = (52, 63, 110)
NAVY = (10, 15, 44)
COBALT = (11, 22, 71)

FONTS = "/tmp"

def F(name, size, weight=None):
    f = ImageFont.truetype(os.path.join(FONTS, name), size)
    if weight:
        try:
            f.set_variation_by_axes([weight] if name == 'playfair.ttf' else None)
        except Exception:
            try:
                f.set_variation_by_name(weight)
            except Exception:
                pass
    return f

def serif(size):
    f = ImageFont.truetype(os.path.join(FONTS, 'playfair.ttf'), size)
    try:
        f.set_variation_by_name('Bold')
    except Exception:
        pass
    return f

def sans(size, wght=400):
    f = ImageFont.truetype(os.path.join(FONTS, 'inter.ttf'), size)
    try:
        f.set_variation_by_name({300:'Light',400:'Regular',500:'Medium',600:'SemiBold',700:'Bold',800:'ExtraBold'}.get(wght,'Regular'))
    except Exception:
        pass
    return f

def gradient_bg(w, h):
    img = Image.new('RGB', (w, h))
    top = (9, 13, 38)
    bot = (15, 25, 74)
    px = img.load()
    for y in range(h):
        t = y / (h - 1)
        r = int(top[0] + (bot[0] - top[0]) * t)
        g = int(top[1] + (bot[1] - top[1]) * t)
        b = int(top[2] + (bot[2] - top[2]) * t)
        for x in range(w):
            px[x, y] = (r, g, b)
    return img

def tracked(draw, xy, text, font, fill, tracking=6, anchor=None):
    x, y = xy
    if anchor == 'mm' or anchor == 'ma':
        widths = [draw.textlength(c, font=font) for c in text]
        total = sum(widths) + tracking * (len(text) - 1)
        x -= total / 2
        y = y - font.size / 2 if anchor == 'mm' else y
    for c in text:
        draw.text((x, y), c, font=font, fill=fill)
        x += draw.textlength(c, font=font) + tracking
    return x

def chip(draw, x, y, label, pad_x=26, pad_y=16, fsize=26):
    f = sans(fsize, 600)
    w = draw.textlength(label, font=f)
    h = fsize + pad_y * 2
    draw.rounded_rectangle([x, y, x + w + pad_x * 2, y + h], radius=h / 2, outline=GOLD, width=2, fill=(20, 30, 68))
    draw.text((x + pad_x, y + pad_y - 2), label, font=f, fill=GOLD_BRIGHT)
    return x + w + pad_x * 2

def chips_row(draw, x, y, labels, gap=18):
    for lb in labels:
        f = sans(26, 600)
        w = draw.textlength(lb, font=f)
        draw.rounded_rectangle([x, y, x + w + 52, y + 26 + 32], radius=29, outline=GOLD, width=2, fill=(20, 30, 68))
        draw.text((x + 26, y + 14), lb, font=f, fill=GOLD_BRIGHT)
        x += w + 52 + gap

def hairline(draw, x, y, w):
    for i in range(w):
        t = 1 - abs(2 * i / w - 1)
        c = (int(GOLD[0] * t), int(GOLD[1] * t), int(GOLD[2] * t))
        draw.line([(x + i, y), (x + i, y + 1)], fill=c)

def glow_dot(draw, x, y, r, color):
    draw.ellipse([x - r, y - r, x + r, y + r], fill=color)

def browser_mock(draw, box):
    x0, y0, x1, y1 = box
    draw.rounded_rectangle(box, radius=22, fill=CARD2, outline=BORDER, width=3)
    bar_h = 52
    draw.rounded_rectangle([x0, y0, x1, y0 + bar_h + 22], radius=22, fill=(22, 33, 78))
    draw.rectangle([x0, y0 + bar_h, x1, y0 + bar_h + 22], fill=(22, 33, 78))
    for i, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
        glow_dot(draw, x0 + 34 + i * 34, y0 + bar_h / 2 - 2, 8, c)
    addr_w = (x1 - x0) * 0.55
    draw.rounded_rectangle([x0 + 130, y0 + 12, x0 + 130 + addr_w, y0 + 40], radius=14, fill=(14, 21, 54))
    draw.text((x0 + 150, y0 + 15), "maison  ·  boutique", font=sans(18, 500), fill=MUTED)
    return (x0 + 28, y0 + bar_h + 28, x1 - 28, y1 - 28)

def ui_line(draw, x, y, w, h=12, color=(60, 72, 120), r=6):
    draw.rounded_rectangle([x, y, x + w, y + h], radius=r, fill=color)

def mock_storefront(draw, box):
    cx0, cy0, cx1, cy1 = browser_mock(draw, box)
    ui_line(draw, cx0, cy0, cx1 - cx0, 26, (30, 42, 90), 8)
    hairline(draw, cx0, cy0 + 44, cx1 - cx0)
    hw = (cx1 - cx0) * 0.46
    draw.rounded_rectangle([cx0, cy0 + 66, cx0 + hw, cy0 + 250], radius=14, fill=(24, 36, 84))
    draw.text((cx0 + 24, cy0 + 100), "NEW SEASON", font=sans(20, 600), fill=GOLD)
    draw.text((cx0 + 24, cy0 + 132), "The Atelier Edit", font=serif(40), fill=TEXT)
    draw.rounded_rectangle([cx0 + 24, cy0 + 196, cx0 + 174, cy0 + 234], radius=19, fill=GOLD)
    draw.text((cx0 + 52, cy0 + 202), "Shop now", font=sans(18, 600), fill=(15, 20, 45))
    gx = cx0 + hw + 24
    cw = (cx1 - gx) / 2 - 12
    for i in range(2):
        for j in range(2):
            x = gx + i * (cw + 24)
            y = cy0 + 66 + j * 190
            draw.rounded_rectangle([x, y, x + cw, y + 174], radius=14, fill=(20, 30, 70), outline=BORDER, width=2)
            draw.ellipse([x + cw/2 - 34, y + 14, x + cw/2 + 34, y + 82], fill=(38, 50, 100))
            ui_line(draw, x + 16, y + 100, cw - 90, 10)
            draw.text((x + 16, y + 126), "$ 249", font=sans(20, 700), fill=GOLD_BRIGHT)

def mock_admin(draw, box):
    cx0, cy0, cx1, cy1 = browser_mock(draw, box)
    sw = 150
    draw.rounded_rectangle([cx0, cy0, cx0 + sw, cy1], radius=12, fill=(20, 30, 70))
    for i, lb in enumerate(["Overview", "Orders", "Products", "Customers", "Coupons"]):
        if i == 0:
            draw.rounded_rectangle([cx0 + 8, cy0 + 14 + i * 40, cx0 + sw - 8, cy0 + 46 + i * 40], radius=8, fill=(34, 47, 96))
        draw.text((cx0 + 20, cy0 + 20 + i * 40), lb, font=sans(15, 500), fill=TEXT if i == 0 else MUTED)
    px = cx0 + sw + 24
    pw = (cx1 - px)
    stats = [("Revenue", "$48,220"), ("Orders", "1,284"), ("Customers", "962")]
    cw = (pw - 32) / 3
    for i, (lb, val) in enumerate(stats):
        x = px + i * (cw + 16)
        draw.rounded_rectangle([x, cy0, x + cw, cy0 + 96], radius=12, fill=(22, 33, 78), outline=BORDER, width=2)
        draw.text((x + 16, cy0 + 12), lb, font=sans(15, 500), fill=MUTED)
        draw.text((x + 16, cy0 + 38), val, font=sans(28, 700), fill=GOLD_BRIGHT)
    bx, by, bw, bh = px, cy0 + 116, pw, cy1 - cy0 - 116
    draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=12, fill=(22, 33, 78), outline=BORDER, width=2)
    draw.text((bx + 16, by + 12), "Revenue overview", font=sans(16, 600), fill=TEXT)
    import random
    random.seed(7)
    bars = [0.35, 0.55, 0.42, 0.7, 0.62, 0.85, 0.74, 0.95]
    n = len(bars)
    iw = (bw - 60) / n
    for i, v in enumerate(bars):
        x = bx + 30 + i * iw
        bh2 = (bh - 70) * v
        draw.rounded_rectangle([x + iw * 0.18, by + bh - 24 - bh2, x + iw * 0.82, by + bh - 24], radius=6, fill=GOLD if i == n - 1 else (48, 62, 116))

def mock_langs(draw, box):
    cx0, cy0, cx1, cy1 = browser_mock(draw, box)
    labels = [("English", "The Atelier Edit", 'inter.ttf'), ("বাংলা", "নতুন সংগ্রহ", 'noto_bengali.ttf'), ("العربية", "المجموعة الجديدة", 'noto_arabic.ttf')]
    cw = (cx1 - cx0 - 48) / 3
    for i, (title, sample, fname) in enumerate(labels):
        x = cx0 + i * (cw + 24)
        y = cy0 + 10
        draw.rounded_rectangle([x, y, x + cw, y + 300], radius=14, fill=(20, 30, 70), outline=GOLD if i == 2 else BORDER, width=3 if i == 2 else 2)
        f_title = ImageFont.truetype(os.path.join(FONTS, fname), 34)
        try:
            f_title.set_variation_by_name('SemiBold')
        except Exception:
            pass
        f_sample = ImageFont.truetype(os.path.join(FONTS, fname), 26)
        timg = Image.new('RGBA', (int(cw), 120), (0, 0, 0, 0))
        td = ImageDraw.Draw(timg)
        td.text((20, 10), title, font=f_title, fill=TEXT)
        td.text((20, 62), sample, font=f_sample, fill=GOLD_BRIGHT)
        img.paste(timg, (int(x), int(y + 30)), timg)
        draw.rounded_rectangle([x + 20, y + 200, x + cw - 20, y + 246], radius=23, outline=GOLD, width=2)
        draw.text((x + 44, y + 209), "Selected" if i == 2 else "Switch", font=sans(18, 600), fill=GOLD_BRIGHT)

def mock_pwa(draw, box):
    x0, y0, x1, y1 = box
    px = x0 + 50
    draw.rounded_rectangle([px, y0 + 10, px + 260, y1 - 10], radius=40, fill=CARD2, outline=GOLD, width=4)
    draw.rounded_rectangle([px + 100, y0 + 24, px + 160, y0 + 38], radius=7, fill=(30, 40, 86))
    sx, sy, sw2, sh2 = px + 16, y0 + 56, 228, 380
    draw.rounded_rectangle([sx, sy, sx + sw2, sy + sh2], radius=18, fill=(20, 30, 70))
    draw.text((sx + 16, sy + 16), "MAISON", font=serif(26), fill=GOLD_BRIGHT)
    hairline(draw, sx + 16, sy + 54, sw2 - 32)
    draw.rounded_rectangle([sx + 16, sy + 72, sx + sw2 - 16, sy + 190], radius=12, fill=(30, 42, 90))
    draw.text((sx + 30, sy + 108), "Offline ready", font=sans(20, 600), fill=TEXT)
    ui_line(draw, sx + 30, sy + 146, 120, 10, (60, 72, 120))
    for j in range(2):
        yy = sy + 210 + j * 88
        draw.rounded_rectangle([sx + 16, yy, sx + sw2 - 16, yy + 72], radius=12, fill=(24, 36, 84), outline=BORDER, width=2)
        draw.ellipse([sx + 28, yy + 14, sx + 68, yy + 54], fill=(44, 58, 110))
        ui_line(draw, sx + 84, yy + 20, sw2 - 150, 9)
        draw.text((sx + 84, yy + 40), "$ 129", font=sans(16, 700), fill=GOLD_BRIGHT)
    draw.rounded_rectangle([px + 40, y1 - 96, px + 220, y1 - 48], radius=24, fill=(20, 30, 68), outline=GOLD, width=2)
    draw.text((px + 62, y1 - 88), "Install app", font=sans(20, 600), fill=GOLD_BRIGHT)
    gx = px + 320
    gw = x1 - 40 - gx
    rows = [("Home-screen install", "One tap on any phone"),
            ("Offline shell", "Cached pages, no network"),
            ("Native-app feel", "PWA, no app store needed")]
    for i, (t, d) in enumerate(rows):
        y = y0 + 40 + i * 110
        draw.rounded_rectangle([gx, y, gx + gw, y + 90], radius=14, fill=(18, 28, 66), outline=BORDER, width=2)
        glow_dot(draw, gx + 34, y + 45, 9, GOLD)
        draw.text((gx + 60, y + 14), t, font=sans(22, 600), fill=TEXT)
        draw.text((gx + 60, y + 50), d, font=sans(16, 400), fill=MUTED)

def mock_ar(draw, box):
    cx0, cy0, cx1, cy1 = browser_mock(draw, box)
    sw = (cx1 - cx0)
    draw.rounded_rectangle([cx0, cy0, cx0 + sw * 0.56, cy1], radius=14, fill=(16, 24, 58))
    ctr = (cx0 + sw * 0.28, (cy0 + cy1) / 2)
    for i, r in enumerate([170, 130, 90]):
        draw.ellipse([ctr[0] - r * 0.55, ctr[1] - r, ctr[0] + r * 0.55, ctr[1] + r], outline=(44, 58, 110), width=3)
    draw.rounded_rectangle([ctr[0] - 70, ctr[1] - 110, ctr[0] + 70, ctr[1] + 110], radius=16, fill=(30, 42, 90), outline=GOLD, width=3)
    draw.text((ctr[0] - 44, ctr[1] - 16), "360°", font=sans(38, 800), fill=GOLD_BRIGHT)
    for i in range(10):
        a = i / 10 * 6.283
        dx = 190 * 0.55 * __import__('math').cos(a)
        dy = 190 * __import__('math').sin(a)
        glow_dot(draw, ctr[0] + dx, ctr[1] + dy, 3, GOLD)
    draw.rounded_rectangle([cx0 + 24, cy0 + 24, cx0 + 150, cy0 + 64], radius=20, fill=(20, 30, 68), outline=GOLD, width=2)
    draw.text((cx0 + 42, cy0 + 31), "View in AR", font=sans(17, 600), fill=GOLD_BRIGHT)
    gx = cx0 + sw * 0.56 + 24
    rows = [("360° spin viewer", "Drag to rotate every angle"),
            ("Web-AR try-on", "View on iOS & Android, no app"),
            ("3D assets", "GLB / USDZ auto-generated")]
    for i, (t, d) in enumerate(rows):
        y = cy0 + 10 + i * 108
        draw.rounded_rectangle([gx, y, cx1, y + 88], radius=14, fill=(18, 28, 66), outline=BORDER, width=2)
        glow_dot(draw, gx + 32, y + 44, 8, GOLD)
        draw.text((gx + 56, y + 12), t, font=sans(22, 600), fill=TEXT)
        draw.text((gx + 56, y + 48), d, font=sans(16, 400), fill=MUTED)

def wrap_text(draw, text, font, max_w):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= max_w:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines

def left_column(draw, eyebrow, headline_lines, subtitle, chips):
    x = 110
    max_w = 880
    tracked(draw, (x, 128), eyebrow, sans(24, 700), GOLD, tracking=8)
    y = 170
    for line in headline_lines:
        draw.text((x, y), line, font=serif(96), fill=TEXT)
        y += 118
    hairline(draw, x, y + 4, 360)
    f_sub = sans(28, 400)
    lines = wrap_text(draw, subtitle, f_sub, max_w)
    yy = y + 26
    for ln in lines:
        draw.text((x, yy), ln, font=f_sub, fill=MUTED)
        yy += 42
    f_chip = sans(26, 600)
    cx, cy = x, yy + 34
    for lb in chips:
        w = draw.textlength(lb, font=f_chip) + 52
        if cx + w > x + max_w:
            cx = x
            cy += 74
        draw.rounded_rectangle([cx, cy, cx + w, cy + 58], radius=29, outline=GOLD, width=2, fill=(20, 30, 68))
        draw.text((cx + 26, cy + 14), lb, font=f_chip, fill=GOLD_BRIGHT)
        cx += w + 18

def base_cover():
    img = gradient_bg(W, H)
    draw = ImageDraw.Draw(img, 'RGBA')
    return img, draw

covers = []

img, d = base_cover()
left_column(d, "LUXURY FASHION E-COMMERCE PLATFORM", ["MAISON"], "Next.js 15 · Stripe checkout · PWA · 30+ tab admin console", ["Stripe Checkout", "PWA Offline", "AR Product View", "Cashback Wallet"])
mock_storefront(d, (1040, 120, 1810, 960))
covers.append(("01-cover-main", img))

img, d = base_cover()
left_column(d, "BACK OFFICE", ["Powerful", "Admin Dashboard"], "Orders, products, customers and analytics in one place", ["30+ Admin Tabs", "Role-Gated APIs", "Realtime Orders"])
mock_admin(d, (1040, 120, 1810, 960))
covers.append(("02-cover-admin", img))

img, d = base_cover()
left_column(d, "INTERNATIONAL", ["Multilingual", "with RTL Support"], "English, Bengali and Arabic with full right-to-left layout", ["3 Languages", "Full RTL", "Locale Routing"])
mock_langs(d, (1040, 120, 1810, 960))
covers.append(("03-cover-i18n", img))

img, d = base_cover()
left_column(d, "MOBILE", ["PWA &", "Mobile-Ready"], "Installable web app with offline browsing on any phone", ["Home-Screen Install", "Offline Shell", "Fully Responsive"])
mock_pwa(d, (1040, 120, 1810, 960))
covers.append(("04-cover-pwa", img))

img, d = base_cover()
left_column(d, "IMMERSIVE COMMERCE", ["AR & 360°", "Product View"], "Show every product in immersive 3D, right from the browser", ["360° Spin", "Web-AR Try-On", "GLB / USDZ"])
mock_ar(d, (1040, 120, 1810, 960))
covers.append(("05-cover-ar", img))

img = gradient_bg(S, S)
d = ImageDraw.Draw(img, 'RGBA')
tracked(d, (S/2, 250), "LUXURY FASHION E-COMMERCE", sans(24, 700), GOLD, tracking=8, anchor='mm')
d.text((S/2, 380), "MAISON", font=serif(150), fill=TEXT, anchor='mm')
hairline(d, S/2 - 200, 510, 400)
d.text((S/2, 570), "Next.js 15  ·  Stripe  ·  PWA  ·  30+ Tab Admin", font=sans(30, 500), fill=MUTED, anchor='mm')
labels = ["Stripe Checkout", "PWA Offline", "AR View", "Cashback Wallet"]
f = sans(24, 600)
widths = [d.textlength(l, font=f) + 48 for l in labels]
total = sum(widths) + 20 * (len(labels) - 1)
x = S/2 - total/2
for l, w in zip(labels, widths):
    d.rounded_rectangle([x, 680, x + w, 744], radius=32, outline=GOLD, width=2, fill=(20, 30, 68))
    d.text((x + w/2, 712), l, font=f, fill=GOLD_BRIGHT, anchor='mm')
    x += w + 20
covers.append(("06-square-landing", img))

os.makedirs('/workspace/covers', exist_ok=True)
for name, im in covers:
    im.save(f'/workspace/covers/{name}.png', 'PNG')
    im.save(f'/workspace/covers/{name}.jpg', 'JPEG', quality=92)
    print(name, im.size)
