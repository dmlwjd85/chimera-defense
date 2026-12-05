#!/usr/bin/env python3
"""도감 미발견 칸용 검은 실루엣 그림을 만든다.

카드 배경이 불투명이라, noplate 원본에서 rembg(isnet-general-use)로 캐릭터를
가려 내고, 금 고리·구름·작은 보석/반짝임은 지운 뒤 단색 검은 실루엣(알파 유지)으로
저장한다. 반투명 날개처럼 몸만 남으면 날개 쪽을 조심히 보탠다.

사용:
  /workspace/rembg-venv/bin/python tools/build_codex_sils.py \\
    --v3 /path/to/cards-v3/noplate --v4 /path/to/cards-v4/noplate \\
    --out public/assets/codex/sil
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

V3_MAP = {
    'c1_cheese_thief': ('chimera', 'cheese_thief'),
    'c2_bear_tiger': ('chimera', 'bear_tiger'),
    'c3_wolf_in_sheep': ('chimera', 'wolf_in_sheep'),
    'c4_jackalope': ('chimera', 'jackalope'),
    'c5_thunderbird': ('chimera', 'thunderbird'),
    'c6_bonghwang': ('chimera', 'phoenix'),
    's01_ungnyeo': ('spirit', 'bear'),
    's02_sangun': ('spirit', 'tiger'),
    's03_gumiho': ('spirit', 'fox'),
    's04_oktokki': ('spirit', 'rabbit'),
    's05_geumgye': ('spirit', 'rooster'),
    's06_samjogo': ('spirit', 'crow'),
    's07_babe_blue_ox': ('spirit', 'bison'),
    's08_fenrir': ('spirit', 'wolf'),
    's09_aquila': ('spirit', 'eagle'),
    's10_golden_ram': ('spirit', 'bighorn'),
    's11_tithonus': ('spirit', 'grasshopper'),
    's12_myrmidon': ('spirit', 'ant'),
    's13_cerberus': ('spirit', 'dog'),
    's14_sun_wukong': ('spirit', 'monkey'),
}


def disk(r: int) -> np.ndarray:
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r


def sources(v3: Path, v4: Path) -> list[tuple[Path, str, str]]:
    out = []
    for p in sorted(v3.glob('*.png')):
        if p.stem not in V3_MAP:
            raise SystemExit(f'알 수 없는 v3 파일: {p.name}')
        kind, id_ = V3_MAP[p.stem]
        out.append((p, kind, id_))
    for p in sorted(v4.glob('*.png')):
        if p.stem == 's15_frog':
            out.append((p, 'spirit', 'frog'))
        elif p.stem == 'bullfrog':
            out.append((p, 'chimera', 'bullfrog'))
        elif p.stem.startswith('auto_'):
            out.append((p, 'chimera', p.stem))
        else:
            raise SystemExit(f'알 수 없는 v4 파일: {p.name}')
    return out


def bg_and_fg(rgb: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    border = np.concatenate([
        rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3),
        rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3),
    ])
    bg = np.median(border, axis=0)
    dist = np.linalg.norm(rgb.astype(float) - bg, axis=2)
    return bg, dist > 18


def gold_ring(rgb: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    """얇은 금 오라 고리만 고른다(캐릭터가 고리와 겹친 두꺼운 부분은 남김)."""
    h, w = alpha.shape
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    gold = (r > 150) & (g > 110) & (r > b + 15) & (alpha < 100)
    cy, cx = h / 2, w / 2
    Y, X = np.ogrid[:h, :w]
    R = np.sqrt((Y - cy) ** 2 + (X - cx) ** 2)
    best_r, best_s = None, 0.0
    angs = np.linspace(0, 2 * np.pi, 240, endpoint=False)
    for rad in range(int(min(h, w) * 0.34), int(min(h, w) * 0.50)):
        hits = 0
        for a in angs:
            yy, xx = int(cy + rad * np.sin(a)), int(cx + rad * np.cos(a))
            if 0 <= yy < h and 0 <= xx < w and gold[yy, xx]:
                hits += 1
        score = hits / 240
        if score > best_s:
            best_s, best_r = score, rad
    if not best_r or best_s < 0.28:
        return np.zeros_like(alpha, dtype=bool)
    annulus = (R >= best_r - 6) & (R <= best_r + 6) & gold
    return annulus


def bottom_cloud(rgb: np.ndarray, alpha: np.ndarray, foot: float, thr: int) -> np.ndarray:
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    s, v = hsv[:, :, 1], hsv[:, :, 2]
    h = alpha.shape[0]
    return (v >= 155) & (s <= 80) & (np.arange(h)[:, None] >= foot - 6) & (alpha < max(thr, 140))


def keep_main(mask: np.ndarray, bridge: int = 14, min_near: int = 60) -> np.ndarray:
    lab, n = ndimage.label(mask)
    if not n:
        return mask
    sizes = ndimage.sum(mask, lab, range(1, n + 1))
    main = int(np.argmax(sizes)) + 1
    keep = lab == main
    dil = ndimage.binary_dilation(keep, disk(bridge))
    for i, s in enumerate(sizes, start=1):
        if i == main:
            continue
        if s >= min_near and np.any((lab == i) & dil):
            keep |= lab == i
    return keep


def fill_small_holes(mask: np.ndarray, max_hole: int = 700) -> np.ndarray:
    filled = ndimage.binary_fill_holes(mask)
    holes = filled & ~mask
    lab, n = ndimage.label(holes)
    if not n:
        return mask
    sizes = ndimage.sum(holes, lab, range(1, n + 1))
    out = mask.copy()
    for i, s in enumerate(sizes, start=1):
        if s <= max_hole:
            out[lab == i] = True
    return out


def edge_barrier_char(rgb: np.ndarray) -> np.ndarray:
    """원 테두리에서 배경을 먹어 캐릭터만 남긴다(풍경 배경·반투명 날개 보조용)."""
    import cv2
    h, w = rgb.shape[:2]
    img = rgb[:, :, ::-1].copy()
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    blur = cv2.bilateralFilter(gray, 7, 50, 50)
    edges = cv2.Canny(blur, 40, 120)
    edges = cv2.dilate(edges, np.ones((2, 2), np.uint8))
    ffmask = np.zeros((h + 2, w + 2), np.uint8)
    ffmask[1:-1, 1:-1][edges > 0] = 1
    cy, cx = h // 2, w // 2
    r_frac, lo, n = 0.47, 18, 48
    for a in np.linspace(0, 2 * np.pi, n, endpoint=False):
        yy = int(cy + r_frac * min(h, w) * np.sin(a))
        xx = int(cx + r_frac * min(h, w) * np.cos(a))
        if not (2 <= yy < h - 2 and 2 <= xx < w - 2):
            continue
        if edges[yy, xx]:
            found = False
            for shrink in np.linspace(0.02, 0.12, 6):
                yy2 = int(cy + (r_frac - shrink) * min(h, w) * np.sin(a))
                xx2 = int(cx + (r_frac - shrink) * min(h, w) * np.cos(a))
                if 2 <= yy2 < h - 2 and 2 <= xx2 < w - 2 and not edges[yy2, xx2]:
                    yy, xx = yy2, xx2
                    found = True
                    break
            if not found:
                continue
        cv2.floodFill(img, ffmask, (xx, yy), (0, 0, 0), loDiff=(lo, lo, lo), upDiff=(lo, lo, lo),
                      flags=4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    for p in [(2, 2), (2, w - 3), (h - 3, 2), (h - 3, w - 3)]:
        cv2.floodFill(img, ffmask, (p[1], p[0]), (0, 0, 0), loDiff=(25, 25, 25), upDiff=(25, 25, 25),
                      flags=4 | cv2.FLOODFILL_MASK_ONLY | (255 << 8))
    eaten = ffmask[1:-1, 1:-1] == 255
    _, color_fg = bg_and_fg(rgb)
    return (~eaten) & color_fg


def silhouette_mask(rgb: np.ndarray, alpha: np.ndarray) -> tuple[np.ndarray, dict]:
    _, color_fg = bg_and_fg(rgb)
    h, w = alpha.shape
    thr = 155
    # 어두운 캐릭터(검둥 원숭이 등)는 배경 남색과 색이 비슷해 color_fg에서 빠질 수 있음. rembg 알파만 씀.
    raw = alpha >= thr
    # 가느다란 팔·꼬리는 열림(opening)에 잘리므로, 많이 줄어들면 열림을 생략
    opened = ndimage.binary_opening(raw, disk(2))
    if raw.any() and opened.mean() < raw.mean() * 0.55:
        base = raw
        opened_used = False
    else:
        base = opened
        opened_used = True
    ring = gold_ring(rgb, alpha)
    base &= ~ring
    core = alpha >= 180
    if core.any():
        foot = float(np.percentile(np.nonzero(core)[0], 93))
    else:
        ys = np.nonzero(base)[0]
        foot = float(np.percentile(ys, 93)) if len(ys) else h * 0.78
    cloud = bottom_cloud(rgb, alpha, foot, thr)
    base &= ~cloud
    base = keep_main(base)
    info = {'thr': thr, 'foot': foot, 'frac0': float(base.mean()), 'wings': False, 'open': opened_used, 'mode': 'rembg'}

    # 몸이 너무 작으면(반투명 날개 등) 날개 쪽을 보탠다
    if base.mean() < 0.20:
        struct = (alpha >= 22) & (alpha < 170) & color_fg & ~ring & ~cloud
        wing = ndimage.binary_dilation(struct, disk(10)) & color_fg & ~ring & ~cloud
        wing = ndimage.binary_closing(wing, disk(4))
        bodydil = ndimage.binary_dilation(base, disk(10))
        lab, n = ndimage.label(wing & ~base)
        add = np.zeros_like(base)
        if n:
            sizes = ndimage.sum(wing & ~base, lab, range(1, n + 1))
            for i, s in enumerate(sizes, start=1):
                if s >= 250 and np.any((lab == i) & bodydil):
                    add |= lab == i
        if add.any() and add.mean() <= 0.40:
            base = base | add
            info['wings'] = True
        # 그래도 너무 작거나 날개가 안 붙으면 가장자리 채우기 결과를 보탬
        if base.mean() < 0.16:
            alt = edge_barrier_char(rgb) & ~ring & ~cloud
            alt = fill_small_holes(alt, max_hole=2000)
            alt = keep_main(alt)
            if 0.16 <= alt.mean() <= 0.45:
                base = base | alt
                info['mode'] = 'rembg+edge'
                info['wings'] = True

    # 풍경 배경을 통째로 가져 너무 커지면 가장자리 채우기로 다시(조각이 되면 쓰지 않음)
    if base.mean() > 0.42:
        alt = edge_barrier_char(rgb) & ~ring
        if core.any():
            alt &= ~bottom_cloud(rgb, alpha, foot, thr)
        alt = fill_small_holes(alt, max_hole=2500)
        alt = ndimage.binary_closing(alt, disk(2))
        alt = keep_main(alt)
        ys, xs = np.nonzero(alt)
        if len(ys) > 0:
            bbox = (ys.max() - ys.min()) * (xs.max() - xs.min())
            fill = alt.mean() * alt.size / max(bbox, 1)
        else:
            fill = 0
        if 0.16 <= alt.mean() < base.mean() * 0.85 and fill >= 0.35:
            base = alt
            info['mode'] = 'edge-fallback'

    base = fill_small_holes(base)
    base = ndimage.binary_closing(base, disk(2))
    # 아주 약한 열림만 (점 제거). 다시 크게 줄이면 생략
    o2 = ndimage.binary_opening(base, disk(1))
    if o2.mean() >= base.mean() * 0.7:
        base = o2
    base = keep_main(base, bridge=12, min_near=40)
    info['frac'] = float(base.mean())
    return base, info


def mask_to_sil(mask: np.ndarray, size: int) -> Image.Image:
    h, w = mask.shape
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[mask] = (0, 0, 0, 255)
    im = Image.fromarray(rgba, 'RGBA')
    if (w, h) != (size, size):
        im = im.resize((size, size), Image.Resampling.NEAREST)
        # NEAREST 후 알파를 다시 0/255로
        a = np.array(im.split()[-1])
        a = np.where(a >= 128, 255, 0).astype(np.uint8)
        out = np.zeros((size, size, 4), np.uint8)
        out[a == 255] = (0, 0, 0, 255)
        im = Image.fromarray(out, 'RGBA')
    return im


def write_sheet(pairs: list[tuple[Image.Image, Image.Image, str]], path: Path, cell: int = 160) -> None:
    cols = 8
    n = len(pairs)
    rows = (n + cols - 1) // cols
    # each entry: orig | sil  →  2 cells
    sheet_w = cols * (cell * 2 + 8) + 16
    sheet_h = rows * (cell + 22) + 16
    sheet = Image.new('RGB', (sheet_w, sheet_h), (28, 28, 34))
    d = ImageDraw.Draw(sheet)
    for i, (orig, sil, name) in enumerate(pairs):
        r, c = divmod(i, cols)
        x = 8 + c * (cell * 2 + 8)
        y = 8 + r * (cell + 22)
        o = orig.convert('RGB').resize((cell, cell), Image.Resampling.LANCZOS)
        bg = Image.new('RGB', (cell, cell), (220, 50, 160))
        s = sil.resize((cell, cell), Image.Resampling.NEAREST)
        bg.paste(s, mask=s.split()[-1])
        sheet.paste(o, (x, y + 16))
        sheet.paste(bg, (x + cell + 4, y + 16))
        d.text((x, y), name[-28:], fill=(230, 230, 230))
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path, 'PNG')


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--v3', type=Path, required=True)
    ap.add_argument('--v4', type=Path, required=True)
    ap.add_argument('--out', type=Path, required=True)
    ap.add_argument('--size', type=int, default=160)
    ap.add_argument('--work', type=int, default=640)
    ap.add_argument('--sheet', type=Path, default=None)
    args = ap.parse_args()
    try:
        from rembg import new_session, remove
    except ImportError:
        print('rembg가 필요합니다', file=sys.stderr)
        return 2
    items = sources(args.v3, args.v4)
    if len(items) != 120:
        print(f'원본이 120장이 아닙니다: {len(items)}', file=sys.stderr)
        return 2
    session = new_session('isnet-general-use')
    args.out.mkdir(parents=True, exist_ok=True)
    qa = []
    meta = []
    for i, (src, kind, id_) in enumerate(items, 1):
        im = Image.open(src).convert('RGB')
        work = im.resize((args.work, args.work), Image.Resampling.LANCZOS)
        cut = remove(work, session=session)
        mask, info = silhouette_mask(np.asarray(work), np.asarray(cut.split()[-1]))
        sil = mask_to_sil(mask, args.size)
        name = f'{kind}-{id_}.webp'
        dest = args.out / name
        sil.save(dest, 'WEBP', lossless=True, exact=True)
        qa.append((work, sil, f'{kind}-{id_}'))
        info.update(kind=kind, id=id_, file=name, bytes=dest.stat().st_size)
        meta.append(info)
        print(f'[{i:3}/120] {name:40} frac={info["frac"]:.3f} wings={info["wings"]} {dest.stat().st_size}b', flush=True)
    if args.sheet:
        write_sheet(qa, args.sheet)
        print('sheet', args.sheet)
    (args.out / '_meta.json').write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding='utf-8')
    total = sum(m['bytes'] for m in meta)
    print(f'완료 {len(meta)}장, 합계 {total}바이트')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
