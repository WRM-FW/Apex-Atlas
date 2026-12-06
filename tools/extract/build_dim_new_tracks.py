"""Generate the per-sector 'dim' spotlight layers for the three tracks that
were added for the 2027 season (sakhir, portimao, istanbul-park).

The original build_dim.py works from the raw F1 map PNGs in the extraction
workspace.  These three tracks only exist as finished site maps, so this
script works from assets/maps/<id>.webp instead, with the same output spec
(1600x900 RGBA, rgb 13/13/20, alpha 170 outside the sector, 0 inside):

* portimao / istanbul-park — their site maps carry the coloured centreline,
  so the sector mask is extracted by colour exactly like build_dim.py
  (style-A palette, speckle filter, dilation to road width), plus the
  sector's corner bubbles.
* sakhir — its site map is the monochrome variant with no centreline
  colours, so the track ribbon (largest opaque component) is assigned to
  lap segments between consecutive corner hotspots; a ribbon pixel takes
  the sector of the nearer endpoint corner of its nearest segment
  (mid-segment split), plus the sector's corner bubbles.

Usage:  python tools/extract/build_dim_new_tracks.py [site-root]
Needs:  pillow, numpy, scipy
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

SITE = sys.argv[1] if len(sys.argv) > 1 else '.'
PAL = {'S1': (229, 16, 115), 'S2': (255, 209, 0), 'S3': (64, 152, 217)}
ALPHA = 170
W_OUT = 1600


def bubbles_mask(t, sec, w, h):
    ov = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(ov)
    r = 32 * (W_OUT / 1920.0)
    for hs in t['hotspots']:
        if hs['sector'] != sec:
            continue
        x, y = hs['x'] / 100.0 * w, hs['y'] / 100.0 * h
        d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(ov) > 128


def save_layer(slug, sec, keep):
    h, w = keep.shape
    layer = np.zeros((h, w, 4), np.uint8)
    layer[..., 0] = 13
    layer[..., 1] = 13
    layer[..., 2] = 20
    layer[..., 3] = np.where(keep, 0, ALPHA)
    out = os.path.join(SITE, 'assets', 'dim', '%s_%s.webp' % (slug, sec))
    Image.fromarray(layer, 'RGBA').save(out, quality=82, method=6)
    print('%-14s %s keep=%d' % (slug, sec, int(keep.sum())))


def colour_track(slug):
    t = json.load(open(os.path.join(SITE, 'data', 'tracks', slug + '.json')))
    im = Image.open(os.path.join(SITE, 'assets', 'maps', slug + '.webp')).convert('RGBA')
    a = np.asarray(im)
    rgb = a[..., :3].astype(int)
    alpha = a[..., 3]
    h, w = rgb.shape[:2]
    rad = max(8, int(round(27 * (W_OUT / 1920.0))))
    yy, xx = np.mgrid[-rad:rad + 1, -rad:rad + 1]
    disk = (xx ** 2 + yy ** 2) <= rad ** 2
    for sec, col in PAL.items():
        col = np.array(col)
        m = (np.abs(rgb - col).max(axis=2) <= 45) & (alpha > 200)
        lab, n = ndimage.label(m)
        if n:
            sizes = ndimage.sum(m, lab, np.arange(1, n + 1))
            m = np.isin(lab, np.flatnonzero(sizes >= 60) + 1)
        m = ndimage.binary_dilation(m, structure=disk)
        save_layer(slug, sec, m | bubbles_mask(t, sec, w, h))


def ribbon_track(slug):
    t = json.load(open(os.path.join(SITE, 'data', 'tracks', slug + '.json')))
    im = Image.open(os.path.join(SITE, 'assets', 'maps', slug + '.webp')).convert('RGBA')
    alpha = np.asarray(im)[..., 3]
    h, w = alpha.shape
    ribbon = alpha > 128
    lab, n = ndimage.label(ribbon)
    sizes = ndimage.sum(ribbon, lab, np.arange(1, n + 1))
    ribbon = np.isin(lab, np.flatnonzero(sizes >= 1200) + 1)
    pts = {int(hs['n']): (hs['x'] / 100.0 * w, hs['y'] / 100.0 * h) for hs in t['hotspots']}
    sec_of = {int(hs['n']): hs['sector'] for hs in t['hotspots']}
    order = sorted(pts)
    segs = [(order[i], order[(i + 1) % len(order)]) for i in range(len(order))]
    ys, xs = np.nonzero(ribbon)
    P = np.stack([xs, ys], axis=1).astype(float)
    best = np.full(len(P), 1e18)
    pix_sec = np.empty(len(P), dtype=object)
    for na, nb in segs:
        A = np.array(pts[na])
        B = np.array(pts[nb])
        AB = B - A
        tt = np.clip(((P - A) @ AB) / (AB @ AB), 0, 1)
        Q = A + tt[:, None] * AB
        dist = np.hypot(P[:, 0] - Q[:, 0], P[:, 1] - Q[:, 1])
        upd = dist < best
        best[upd] = dist[upd]
        pix_sec[upd] = np.where(tt[upd] < 0.5, sec_of[na], sec_of[nb])
    for sec in ('S1', 'S2', 'S3'):
        keep = np.zeros((h, w), bool)
        m = pix_sec == sec
        keep[ys[m], xs[m]] = True
        save_layer(slug, sec, keep | bubbles_mask(t, sec, w, h))


if __name__ == '__main__':
    colour_track('portimao')
    colour_track('istanbul-park')
    ribbon_track('sakhir')
