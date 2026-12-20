"""Device mockups for case-study images (iPhone with iOS status bar + Safari bar,
macOS Safari window). Usage:
    from mockups import phone, browser, cover, trio
    cover(desk_png, phone_png, 'out.webp', domain='example.vercel.app')
"""
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter


def font(sz, bold=True):
    try:
        f = ImageFont.truetype('/System/Library/Fonts/SFNS.ttf', sz)
        try:
            f.set_variation_by_name('Semibold' if bold else 'Regular')
        except Exception:
            pass
        return f
    except Exception:
        return ImageFont.load_default()


def rr_mask(size, r):
    m = Image.new('L', size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size[0] - 1, size[1] - 1), r, fill=255)
    return m


def _mix(c, top, k=.45):
    return tuple(int(c[i] * k + top[i] * (1 - k)) for i in range(3))


def ios_statusbar(dr, sw, u, top_col, txt):
    f = font(round(17 * u)); cy = 31 * u
    tw = dr.textlength('9:41', font=f)
    dr.text((67 * u - tw / 2, cy), '9:41', font=f, fill=txt, anchor='lm')
    iw, ih = 125 * u, 37 * u
    dr.rounded_rectangle((sw / 2 - iw / 2, 11 * u, sw / 2 + iw / 2, 11 * u + ih), ih / 2, fill=(0, 0, 0))
    dim = _mix(txt, top_col)
    bw, bh = 25 * u, 12 * u; bx1 = sw - 22 * u; bx0 = bx1 - bw; by0 = cy - bh / 2
    dr.rounded_rectangle((bx0, by0, bx1, by0 + bh), 4 * u, outline=dim, width=max(1, round(u)))
    dr.rounded_rectangle((bx0 + 2 * u, by0 + 2 * u, bx0 + 2 * u + (bw - 4 * u) * .82, by0 + bh - 2 * u), 2.3 * u, fill=txt)
    dr.rounded_rectangle((bx1 + 1.3 * u, cy - 2.2 * u, bx1 + 2.6 * u, cy + 2.2 * u), u, fill=dim)
    wx = bx0 - 15 * u; wy = cy + 5.5 * u
    for r in (11 * u, 7 * u):
        dr.arc((wx - r, wy - r, wx + r, wy + r), 225, 315, fill=txt, width=round(2.6 * u))
    dr.pieslice((wx - 3.3 * u, wy - 3.3 * u, wx + 3.3 * u, wy + 3.3 * u), 225, 315, fill=txt)
    w_, g = 3 * u, 1.7 * u; x = wx - 15 * u - (4 * w_ + 3 * g)
    for h_ in (4.2, 6.6, 9, 11.4):
        dr.rounded_rectangle((x, cy + 5.7 * u - h_ * u, x + w_, cy + 5.7 * u), .9 * u, fill=txt); x += w_ + g


def safari_bottom(img, sw, u, y0, domain):
    h = img.height
    bar = img.crop((0, int(y0), sw, h)).filter(ImageFilter.GaussianBlur(14 * u))
    bar = Image.blend(bar, Image.new('RGB', bar.size, (28, 28, 30)), .78); img.paste(bar, (0, int(y0)))
    dr = ImageDraw.Draw(img); fg = (235, 235, 240)
    dr.line((0, y0, sw, y0), fill=(60, 60, 62), width=max(1, round(.5 * u)))
    px0, px1 = 14 * u, sw - 14 * u; py0 = y0 + 8 * u; ph = 46 * u; cy = py0 + ph / 2
    dr.rounded_rectangle((px0, py0, px1, py0 + ph), ph / 2, fill=(58, 58, 60))
    dr.text((px0 + 18 * u, cy), 'AA', font=font(round(15 * u)), fill=fg, anchor='lm')
    f = font(round(16 * u), False); tw = dr.textlength(domain, font=f); lx = sw / 2 - tw / 2 + 7 * u
    dr.rounded_rectangle((lx - 15 * u, cy - 2 * u, lx - 6 * u, cy + 6 * u), 1.5 * u, fill=fg)
    dr.arc((lx - 13.4 * u, cy - 8.5 * u, lx - 7.6 * u, cy + 2 * u), 180, 360, fill=fg, width=round(1.6 * u))
    dr.text((lx, cy), domain, font=f, fill=fg, anchor='lm')
    rx = px1 - 22 * u; r = 7 * u
    dr.arc((rx - r, cy - r, rx + r, cy + r), -60, 250, fill=fg, width=round(1.8 * u))
    hw = 134 * u
    dr.rounded_rectangle((sw / 2 - hw / 2, h - 13 * u, sw / 2 + hw / 2, h - 8 * u), 2.5 * u, fill=(240, 240, 245))


def phone(shot, w, domain):
    b = w * 0.032; sw = int(w - 2 * b); u = sw / 393; sh_ = int(852 * u); h = int(sh_ + 2 * b); R = w * 0.165
    screen = Image.new('RGB', (sw, sh_), (0, 0, 0)); sbh = int(54 * u)
    s = shot.resize((sw, int(sw * shot.height / shot.width)), Image.LANCZOS)
    top = s.getpixel((sw // 2, 2))
    screen.paste(Image.new('RGB', (sw, sbh), top), (0, 0)); screen.paste(s.crop((0, 0, sw, sh_ - sbh)), (0, sbh))
    txt = (255, 255, 255) if sum(top) / 3 < 140 else (0, 0, 0)
    ios_statusbar(ImageDraw.Draw(screen), sw, u, top, txt)
    safari_bottom(screen, sw, u, sh_ - int(80 * u), domain)
    fr = Image.new('RGBA', (w, h), (0, 0, 0, 0)); fd = ImageDraw.Draw(fr); bc = (58, 56, 54, 255)
    fd.rounded_rectangle((0, h * .20, b * .5, h * .245), 2, fill=bc)
    fd.rounded_rectangle((0, h * .28, b * .5, h * .345), 2, fill=bc)
    fd.rounded_rectangle((0, h * .36, b * .5, h * .425), 2, fill=bc)
    fd.rounded_rectangle((w - b * .5, h * .30, w, h * .40), 2, fill=bc)
    ins = b * .35; e = w * .004
    fd.rounded_rectangle((ins, 0, w - 1 - ins, h - 1), R, fill=(92, 90, 86, 255))
    fd.rounded_rectangle((ins + e, e, w - 1 - ins - e, h - 1 - e), R - e, fill=(16, 16, 16, 255))
    fr.paste(screen.convert('RGBA'), (int(b), int(b)), rr_mask((sw, sh_), int(R - b * .95)))
    return fr


def browser(shot, w, domain):
    s = w / 1440; bar = int(52 * s); r = int(12 * s); bh = int(w * shot.height / shot.width); h = bar + bh
    fr = Image.new('RGB', (w, h), (40, 40, 39)); dr = ImageDraw.Draw(fr); cy = bar / 2
    dr.line((0, bar - 1, w, bar - 1), fill=(22, 22, 22), width=max(1, round(s)))
    for i, c in enumerate([(255, 95, 87), (254, 188, 46), (40, 200, 64)]):
        cx = 22 * s + i * 20 * s; rr = 6 * s; dr.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=c)
    ic = (150, 150, 148); lw = max(1, round(1.6 * s)); bgc = (40, 40, 39)
    x = 96 * s
    dr.rounded_rectangle((x, cy - 7 * s, x + 20 * s, cy + 7 * s), 3 * s, outline=ic, width=lw)
    dr.line((x + 7 * s, cy - 7 * s, x + 7 * s, cy + 7 * s), fill=ic, width=lw)
    for k, xx in enumerate([142 * s, 170 * s]):
        d_ = 1 if k == 0 else -1; col = ic if k == 0 else (90, 90, 88)
        dr.line((xx + 4 * s * d_, cy - 6 * s, xx - 2 * s * d_, cy), fill=col, width=round(2 * s))
        dr.line((xx - 2 * s * d_, cy, xx + 4 * s * d_, cy + 6 * s), fill=col, width=round(2 * s))
    uw = 520 * s; ux = w / 2 - uw / 2
    dr.rounded_rectangle((ux, cy - 15 * s, ux + uw, cy + 15 * s), 9 * s, fill=(58, 58, 56))
    f = font(round(14 * s), False); tw = dr.textlength(domain, font=f); tx = w / 2 - tw / 2 + 8 * s; lc = (200, 200, 198)
    dr.rounded_rectangle((tx - 17 * s, cy - 2 * s, tx - 8 * s, cy + 5 * s), 1.5 * s, fill=lc)
    dr.arc((tx - 15.8 * s, cy - 7.5 * s, tx - 9.2 * s, cy + s), 180, 360, fill=lc, width=round(1.5 * s))
    dr.text((tx, cy), domain, font=f, fill=(225, 225, 222), anchor='lm')
    rx = ux + uw - 18 * s; rr = 6 * s; dr.arc((rx - rr, cy - rr, rx + rr, cy + rr), -50, 250, fill=ic, width=lw)
    x = w - 110 * s
    dr.rounded_rectangle((x - 7 * s, cy - 3 * s, x + 7 * s, cy + 9 * s), 2 * s, outline=ic, width=lw)
    dr.rectangle((x - 3 * s, cy - 4 * s, x + 3 * s, cy - 2 * s), fill=bgc)
    dr.line((x, cy - 10 * s, x, cy + 3 * s), fill=ic, width=lw)
    dr.line((x - 4 * s, cy - 6 * s, x, cy - 10 * s), fill=ic, width=lw); dr.line((x + 4 * s, cy - 6 * s, x, cy - 10 * s), fill=ic, width=lw)
    x = w - 72 * s; dr.line((x - 7 * s, cy, x + 7 * s, cy), fill=ic, width=lw); dr.line((x, cy - 7 * s, x, cy + 7 * s), fill=ic, width=lw)
    x = w - 34 * s
    dr.rounded_rectangle((x - 7 * s, cy - 4 * s, x + 5 * s, cy + 8 * s), 2 * s, outline=ic, width=lw)
    dr.line((x - 3 * s, cy - 8 * s, x + 9 * s, cy - 8 * s), fill=ic, width=lw); dr.line((x + 9 * s, cy - 8 * s, x + 9 * s, cy + 4 * s), fill=ic, width=lw)
    fr.paste(shot.resize((w, bh), Image.LANCZOS), (0, bar))
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0)); out.paste(fr, (0, 0), rr_mask((w, h), r))
    ImageDraw.Draw(out).rounded_rectangle((0, 0, w - 1, h - 1), r, outline=(80, 80, 78, 255), width=max(1, round(s)))
    return out


def shadow(base, box, r, blur=40, op=150, off=(0, 24)):
    sh = Image.new('RGBA', base.size, (0, 0, 0, 0)); x0, y0, x1, y1 = box
    ImageDraw.Draw(sh).rounded_rectangle((x0 + off[0], y0 + off[1], x1 + off[0], y1 + off[1]), r, fill=(0, 0, 0, op))
    base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)))


def backdrop(W, H, c1, c2):
    im = Image.new('RGBA', (W, H), c2 + (255,)); g = Image.new('L', (W, H), 0)
    ImageDraw.Draw(g).ellipse((-W * .2, -H * .5, W * .9, H * .9), fill=255); g = g.filter(ImageFilter.GaussianBlur(W // 6))
    im.paste(Image.new('RGBA', (W, H), c1 + (255,)), (0, 0), g); return im


def cover(desk, mob, out, domain, W=2400, H=1350, pwf=.175, c1=(26, 25, 23), c2=(10, 10, 10)):
    im = backdrop(W, H, c1, c2)
    bw = int(W * .80); b = browser(desk, bw, domain); bx = int(W * .06); by = int(H * .12)
    shadow(im, (bx, by, bx + bw, by + b.height), 20, blur=W // 40, op=170); im.alpha_composite(b, (bx, by))
    pw = int(W * pwf); p = phone(mob, pw, domain); px = W - pw - int(W * .055); py = int((H - p.height) * .62)
    shadow(im, (px, py, px + pw, py + p.height), pw // 6, blur=W // 35, op=210); im.alpha_composite(p, (px, py))
    im.convert('RGB').save(out, quality=88, method=6); return im


def trio(mobs, out, domain, W=2400, H=1500, c1=(30, 29, 27), c2=(14, 14, 13)):
    im = backdrop(W, H, c1, c2); pw = int(W * .21); gap = int(W * .055); x = (W - (3 * pw + 2 * gap)) // 2
    for i, m in enumerate(mobs):
        p = phone(m, pw, domain); y = int(H * .08) + (0 if i == 1 else int(H * .07))
        shadow(im, (x, y, x + pw, y + p.height), pw // 6, blur=W // 45, op=210); im.alpha_composite(p, (x, y)); x += pw + gap
    im.convert('RGB').save(out, quality=88, method=6); return im
