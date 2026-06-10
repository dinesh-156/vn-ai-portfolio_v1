"""Slideshow video generation using PIL + ffmpeg."""
import os, subprocess
from pathlib import Path
from typing import List, Optional
from PIL import Image, ImageDraw, ImageFont

FONT_GURMUKHI = '/usr/share/fonts/truetype/noto/NotoSansGurmukhi-Regular.ttf'
FONT_GURMUKHI_BOLD = '/usr/share/fonts/truetype/noto/NotoSerifGurmukhi-Bold.ttf'

# Themes: each is a (background_color, accent_color, text_color)
THEMES = {
    'paper':    ((252, 244, 226), (166, 90, 30),   (40, 25, 15)),
    'sunset':   ((255, 228, 181), (210, 105, 30),  (60, 30, 10)),
    'sufi':     ((24, 26, 36),    (212, 152, 80),  (240, 226, 200)),
    'festival': ((250, 235, 215), (200, 30, 60),   (40, 20, 10)),
}

RATIOS = {
    '9:16': (1080, 1920),
    '16:9': (1920, 1080),
    '1:1':  (1080, 1080),
}


def _wrap_lines(text: str, font: ImageFont.FreeTypeFont, max_width: int) -> List[str]:
    out = []
    for raw in text.split('\n'):
        if not raw.strip():
            out.append('')
            continue
        words = raw.split(' ')
        cur = ''
        for w in words:
            cand = (cur + ' ' + w).strip()
            bbox = font.getbbox(cand)
            if bbox[2] - bbox[0] <= max_width:
                cur = cand
            else:
                if cur:
                    out.append(cur)
                cur = w
        if cur:
            out.append(cur)
    return out


def make_card_image(text: str, title: str, author: Optional[str], out_image: Path, theme: str = 'paper', ratio: str = '9:16') -> None:
    W, H = RATIOS.get(ratio, RATIOS['9:16'])
    bg, accent, ink = THEMES.get(theme, THEMES['paper'])
    img = Image.new('RGB', (W, H), bg)
    draw = ImageDraw.Draw(img)

    # decorative double border
    pad = max(40, min(W, H) // 30)
    draw.rectangle([pad, pad, W-pad, H-pad], outline=accent, width=4)
    draw.rectangle([pad+18, pad+18, W-pad-18, H-pad-18], outline=accent, width=2)

    # title
    title_size = int(H * 0.04) if ratio == '16:9' else int(H * 0.038)
    body_size  = int(H * 0.028) if ratio == '16:9' else int(H * 0.026)
    title_font = ImageFont.truetype(FONT_GURMUKHI_BOLD, title_size)
    body_font  = ImageFont.truetype(FONT_GURMUKHI, body_size)
    auth_font  = ImageFont.truetype(FONT_GURMUKHI, max(20, body_size - 8))

    tb = draw.textbbox((0, 0), title, font=title_font)
    top_margin = pad + 80
    draw.text(((W - (tb[2]-tb[0])) // 2, top_margin), title, fill=accent, font=title_font)

    # underline accent
    underline_y = top_margin + (tb[3] - tb[1]) + 24
    draw.rectangle([W//2 - 80, underline_y, W//2 + 80, underline_y + 3], fill=accent)

    # body
    wrapped = _wrap_lines(text, body_font, W - 2*pad - 80)
    # cap to fit
    max_visible = (H - top_margin - 240) // (body_size + 18)
    if len(wrapped) > max_visible:
        wrapped = wrapped[:max_visible-1] + ['...']
    line_h = body_size + 18
    total_h = len(wrapped) * line_h
    y = max(underline_y + 60, (H - total_h) // 2 + 30)
    for ln in wrapped:
        bbox = draw.textbbox((0, 0), ln, font=body_font)
        x = (W - (bbox[2]-bbox[0])) // 2
        draw.text((x, y), ln, fill=ink, font=body_font)
        y += line_h

    if author:
        ab = draw.textbbox((0, 0), f'\u2014 {author}', font=auth_font)
        ax = (W - (ab[2]-ab[0])) // 2
        ay = H - pad - 100
        draw.text((ax, ay), f'\u2014 {author}', fill=accent, font=auth_font)

    # small dhvani stamp bottom
    stamp_font = ImageFont.truetype(FONT_GURMUKHI_BOLD, max(20, body_size - 10))
    stamp = 'ਧੁਨੀ'
    sb = draw.textbbox((0, 0), stamp, font=stamp_font)
    draw.text(((W - (sb[2]-sb[0])) // 2, H - pad - 50), stamp, fill=accent, font=stamp_font)

    img.save(out_image, quality=92)


def make_slideshow_video(card_image: Path, audio_path: Path, out_video: Path) -> bool:
    cmd = [
        'ffmpeg', '-y',
        '-loop', '1', '-i', str(card_image),
        '-i', str(audio_path),
        '-c:v', 'libx264', '-tune', 'stillimage', '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '192k',
        '-shortest',
        str(out_video),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    return proc.returncode == 0
