"""Pre-publish checks for ApexAtlas (runs in CI and locally).

Adapted for the React/Vite build (FT-01):
  * Default target is the build output directory (dist/); pass --src to scan
    the source tree instead (the Vite dev entry /src/main.tsx is whitelisted
    there — it never reaches the production bundle).
  * Product-level checks: referenced files exist, data/assets copies are
    complete, no root-absolute paths in the bundle.
  * Data assertions (R-04..R-11): status enum whitelist, two-source field
    conflicts, dangling index references (both directions), per-season
    duplicate ids, archetype reference integrity, dual-season counts,
    provenance metadata, hotspot bounds/group references (kept from before).

Usage:  python tools/check_site.py [root] [--src]
        python tools/check_site.py dist          # CI / pre-publish (default)
        python tools/check_site.py . --src       # source-tree scan
"""
import json, os, re, sys, glob

args = [a for a in sys.argv[1:] if not a.startswith('--')]
SRC_MODE = '--src' in sys.argv
ROOT = os.path.abspath(args[0] if args else ('.' if SRC_MODE else 'dist'))
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEXT_EXT = ('.html', '.css', '.js', '.json')
REF = re.compile(r'''(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)["']?\s*\)''')
DEV_ENTRY_PREFIXES = ('/src/',)
# 'confirmed' is in active use across the 2027 index (the FT-01 draft
# whitelist missed it); it means "announced and confirmed", the normal state.
STATUS_WHITELIST = {None, 'confirmed', 'cancelled', 'subject-to-homologation', 'relocated'}
DEAD_ENTRY_FIELDS = ('throttle_pct', 'downforce', 'braking', 'tyre_wear')
errors, warnings, infos = [], [], []


def is_local(ref):
    ref = ref.strip()
    return not (ref.startswith(('http:', 'https:', 'data:', 'mailto:', 'tel:', '#', 'blob:'))
                or ref in ('', 'about:blank'))


if not os.path.isdir(ROOT):
    print('ERROR: root not found: %s (build first: npm run build)' % ROOT)
    sys.exit(1)

# ---- R-01/R-02: reference scan ---------------------------------------------
for dirpath, dirs, files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in ('.git', 'node_modules', '.github')]
    for fn in files:
        if not fn.endswith(TEXT_EXT):
            continue
        p = os.path.join(dirpath, fn)
        rel_dir = os.path.relpath(dirpath, ROOT)
        txt = open(p, encoding='utf-8').read()
        # JS builds most URLs at runtime from data, so there we only enforce the
        # absolute-path rule and leave existence checks to the data pass below.
        check_exists = fn.endswith(('.html', '.css'))
        for m in REF.finditer(txt):
            ref = (m.group(1) or m.group(2) or '').strip()
            if ref.startswith('/') and not ref.startswith('//'):
                if SRC_MODE and ref.startswith(DEV_ENTRY_PREFIXES):
                    continue  # Vite dev entry; rewritten by the production build
                errors.append('%s: root-absolute path "%s" breaks under a Pages sub-path' % (
                    os.path.relpath(p, ROOT), ref))
                continue
            if not is_local(ref) or not check_exists:
                continue
            target = ref.split('#')[0].split('?')[0]
            if not target:
                continue
            base = ROOT if rel_dir == '.' else os.path.join(ROOT, rel_dir)
            fp = os.path.normpath(os.path.join(base, target))
            if not os.path.exists(fp):
                errors.append('%s: missing local file "%s"' % (os.path.relpath(p, ROOT), ref))

# ---- R-03: copy completeness (dist mode only) -------------------------------
if not SRC_MODE:
    for sub in ('data', 'assets'):
        src_dir, dst_dir = os.path.join(REPO, sub), os.path.join(ROOT, sub)
        if not os.path.isdir(dst_dir):
            errors.append('dist missing copied directory: %s/' % sub)
            continue
        def listing(d):
            out = []
            for dp, _, fns in os.walk(d):
                for fn in fns:
                    out.append(os.path.relpath(os.path.join(dp, fn), d))
            return sorted(out)
        s_list, d_list = listing(src_dir), listing(dst_dir)
        missing = [x for x in s_list if x not in d_list]
        if missing:
            errors.append('%s/ copy incomplete, missing: %s' % (sub, ', '.join(missing[:5])))
        # Extras: dist/data must match exactly; dist/assets also holds the
        # Vite build output (hashed js/css), so only extras inside copied
        # subdirectories (maps/, dim/, ...) are suspicious.
        extra = [x for x in d_list if x not in s_list and (sub == 'data' or os.sep in x)]
        if extra:
            warnings.append('%s/ has extra files not in source: %s' % (sub, ', '.join(extra[:5])))
    # R-12: favicon.ico must ship in the bundle
    if not os.path.exists(os.path.join(ROOT, 'assets', 'favicon.ico')):
        errors.append('dist missing assets/favicon.ico')

# ---- runtime-built paths -----------------------------------------------------
for ref in ['assets/maps/', 'assets/dim/', 'data/tracks/', 'data/season.json', 'data/season-2027.json', 'index.html']:
    if not os.path.exists(os.path.join(ROOT, ref.rstrip('/'))):
        errors.append('expected path not found: %s' % ref)

# ---- data loading -------------------------------------------------------------
def load_json(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return json.load(f)

seasons = {}
dead_field_notes = []
for name, rel in (('2026', 'data/season.json'), ('2027', 'data/season-2027.json')):
    p = os.path.join(ROOT, rel)
    if os.path.exists(p):
        seasons[name] = load_json(rel)

track_files = {}
for path in sorted(glob.glob(os.path.join(ROOT, 'data', 'tracks', '*.json'))):
    t = load_json(os.path.relpath(path, ROOT))
    track_files[t['id']] = t

# ---- R-08/R-09 + FM-02: per-season index integrity ---------------------------
all_ids = set()
for name, season in seasons.items():
    ids = [t['id'] for t in season['tracks']]
    if len(ids) != len(set(ids)):
        errors.append('%s season has duplicate track ids within itself' % name)
    all_ids.update(ids)
    entry_ids = set(ids)
    arch_ids = {a['id'] for a in season.get('archetypes', [])}
    for a in season.get('archetypes', []):
        for tid in a.get('tracks', []):
            if tid not in entry_ids:
                errors.append('%s archetypes[%s].tracks references unknown id %s' % (name, a['id'], tid))
    for e in season['tracks']:
        if e['id'] not in track_files:
            errors.append('%s entry %s has no data/tracks/%s.json' % (name, e['id'], e['id']))
        if e.get('archetype') and e['archetype'] not in arch_ids:
            errors.append('%s entry %s references unknown archetype %s' % (name, e['id'], e['archetype']))
        # R-04: status enum whitelist
        if e.get('status') not in STATUS_WHITELIST:
            errors.append('%s entry %s has non-whitelisted status %r' % (name, e['id'], e.get('status')))
        # R-06: dead redundant fields in season entries (front end reads track files)
        dead = [f for f in DEAD_ENTRY_FIELDS if f in e]
        if dead:
            dead_field_notes.append('%s:%s(%s)' % (name, e['id'], ','.join(dead)))
    # R-09: dual-season counts must be non-empty
    for key in ('glossary', 'rules', 'archetypes'):
        if not season.get(key):
            errors.append('%s season %s is empty' % (name, key))
    # R-11: provenance metadata
    sobj = season.get('season', {})
    for f in ('source_url', 'announced_date', 'last_verified'):
        if not sobj.get(f):
            infos.append('%s season metadata missing %s (R-11)' % (name, f))

for tid in track_files:
    if tid not in all_ids:
        errors.append('%s: not listed in any season index' % tid)
    t = track_files[tid]
    if t.get('status') is not None and t.get('status') not in STATUS_WHITELIST:
        errors.append('%s: track file has non-whitelisted status %r' % (tid, t.get('status')))
    # corners file + thumbnails exist (FM-02)
    if not os.path.exists(os.path.join(ROOT, 'data', 'corners', '%s.json' % tid)):
        errors.append('%s: missing data/corners/%s.json' % (tid, tid))

# ---- R-05: two-source field conflicts -----------------------------------------
# Track files hold 2026-calibre season fields, so conflicts are ERRORS against
# the 2026 index. The 2027 index legitimately overrides them per season
# (resolveTrack); those divergences are the FD-33 open decision, hence warnings.
for name, season in seasons.items():
    for e in season['tracks']:
        t = track_files.get(e['id'])
        if not t:
            continue
        for f in ('laps', 'length_km', 'round', 'kind'):
            if e.get(f) != t.get(f):
                msg = ('%s entry %s.%s=%r conflicts with track file %r'
                       % (name, e['id'], f, e.get(f), t.get(f)))
                (errors if name == '2026' else warnings).append(msg + ('' if name == '2026' else ' (FD-33 pending)'))
        if e.get('corners_total') != t['corners']['total']:
            msg = '%s entry %s.corners_total=%r conflicts with track file %r' % (
                name, e['id'], e.get('corners_total'), t['corners']['total'])
            (errors if name == '2026' else warnings).append(msg)

# ---- R-07: hotspot / group consistency (kept) ---------------------------------
total_corners = 0
for tid, t in sorted(track_files.items()):
    codes = [h['n'] for h in t['hotspots']]
    if len(codes) != len(set(codes)):
        errors.append('%s: duplicate hotspot codes' % tid)
    total_corners += len(codes)
    group_codes = set()
    for g in t['corner_groups']:
        group_codes.update(g.get('codes', []))
    for h in t['hotspots']:
        if not (0 <= h['x'] <= 100 and 0 <= h['y'] <= 100):
            errors.append('%s: hotspot T%s outside the image (%.1f, %.1f)' % (tid, h['n'], h['x'], h['y']))
        if h['group'] is not None and not (0 <= h['group'] < len(t['corner_groups'])):
            errors.append('%s: hotspot T%s points at missing group %s' % (tid, h['n'], h['group']))
    for img in (t['map']['file'], t['map']['thumb']):
        if not os.path.exists(os.path.join(ROOT, img)):
            errors.append('%s: missing image %s' % (tid, img))
    for sec in ('S1', 'S2', 'S3'):
        dim = 'assets/dim/%s_%s.webp' % (tid, sec)
        if not os.path.exists(os.path.join(ROOT, dim)):
            warnings.append('%s: no sector layer %s (spotlight falls back)' % (tid, dim))
    nums = sorted({int(re.match(r'\d+', c).group()) for c in codes})
    if nums != list(range(1, max(nums) + 1)):
        warnings.append('%s: corner numbers are not contiguous 1..N (%s)' % (tid, nums))
    suffixed = [c for c in codes if not c.isdigit()]
    if suffixed:
        print('  note: %s has suffixed corners %s (kept as drawn on the map)' % (tid, suffixed))
    # left/right conservation
    c = t['corners']
    if c.get('left') is not None and c.get('right') is not None and c['left'] + c['right'] != c['total']:
        if not (tid == 'madring'):  # madring guide_total vs hotspots documented separately
            warnings.append('%s: corners left+right != total (%s+%s != %s)' % (tid, c['left'], c['right'], c['total']))

if dead_field_notes:
    warnings.append('%d season entries carry unused redundant fields (FD-32 pending): %s'
                    % (len(dead_field_notes), '; '.join(dead_field_notes[:6]) + (' …' if len(dead_field_notes) > 6 else '')))
counts = ' | '.join('%s glossary: %d rules: %d' % (n, len(s['glossary']), len(s['rules']))
                    for n, s in seasons.items())
print('tracks: %d | corners: %d | %s' % (len(all_ids), total_corners, counts))
for i in infos:
    print('  info:', i)
for w in warnings:
    print('  warn:', w)
if errors:
    for e in errors:
        print('  ERROR:', e)
    sys.exit(1)
print('OK: no absolute paths, all referenced files present, data consistent.')
