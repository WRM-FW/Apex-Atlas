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
# D-07: season facts live in the season index only. A track file that
# grows any of these back is an architecture regression, not a warning.
TRACK_SEASON_FIELDS = ('round', 'dates', 'laps', 'sprint', 'kind', 'status')
# D-02: metric labels are a fixed 1-5 whitelist per metric; the number is
# the calibrated value and the label must be the whitelist word for it.
METRIC_LABELS = {
    'downforce': {1: '最低', 2: '低', 3: '中等', 4: '高', 5: '极高'},
    'braking': {1: '极轻', 2: '轻', 3: '中等', 4: '重度', 5: '极重'},
    'tyre_wear': {1: '极低', 2: '低', 3: '中等', 4: '高', 5: '极高'},
}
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
            # assets/favicon.ico is generated into dist/ by scripts/make-ico.mjs
            # at build time; it intentionally does not exist in the source tree.
            if SRC_MODE and os.path.relpath(fp, ROOT) == os.path.join('assets', 'favicon.ico'):
                continue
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
        # R-06 (D-07/FD-32): season entries must not carry the redundant
        # metric fields again — metrics live in the track files only.
        dead = [f for f in DEAD_ENTRY_FIELDS if f in e]
        if dead:
            errors.append('%s entry %s carries removed redundant fields %s (D-07)'
                          % (name, e['id'], ','.join(dead)))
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
    # D-07: track files must stay season-free (see TRACK_SEASON_FIELDS).
    leaked = [f for f in TRACK_SEASON_FIELDS if f in t]
    if leaked:
        errors.append('%s: track file carries season fields %s (D-07)' % (tid, ','.join(leaked)))
    if 'guide_total' in t.get('corners', {}):
        errors.append('%s: corners.guide_total was removed by D-07/FD-34' % tid)
    # D-02: metric labels must be the whitelist word for their number.
    m = t.get('metrics')
    if m:
        for key, table in METRIC_LABELS.items():
            if key in m:
                label, num = m[key]
                if table.get(num) != label:
                    errors.append('%s: metrics.%s label %r does not match whitelist %r for %s (D-02)'
                                  % (tid, key, label, table.get(num), num))
        tp = m.get('throttle_pct')
        if not (isinstance(tp, (int, float)) and 0 <= tp <= 100):
            errors.append('%s: metrics.throttle_pct %r out of range (D-02)' % (tid, tp))
    # corners file + thumbnails exist (FM-02)
    if not os.path.exists(os.path.join(ROOT, 'data', 'corners', '%s.json' % tid)):
        errors.append('%s: missing data/corners/%s.json' % (tid, tid))

# ---- R-05: two-source field conflicts -----------------------------------------
# After D-07 the only fields stored in both places are the physical specs
# length_km and corners.total; both seasons must agree with the track
# file exactly (a per-season layout change updates all three together).
for name, season in seasons.items():
    for e in season['tracks']:
        t = track_files.get(e['id'])
        if not t:
            continue
        if e.get('length_km') != t.get('length_km'):
            errors.append('%s entry %s.length_km=%r conflicts with track file %r'
                          % (name, e['id'], e.get('length_km'), t.get('length_km')))
        if e.get('corners_total') != t['corners']['total']:
            errors.append('%s entry %s.corners_total=%r conflicts with track file %r'
                          % (name, e['id'], e.get('corners_total'), t['corners']['total']))

# ---- R-13 (D-09): prose throttle percentages must match metrics ---------------
# intro / intro_short sentences that talk about 全油门 and quote a
# percentage are making a throttle claim; it must equal the structured
# metrics.throttle_pct so prose and data can never drift apart.
def throttle_claims(text):
    out = []
    for clause in re.split(r'[。；]', text or ''):
        if '全油门' in clause:
            out += [int(x) for x in re.findall(r'(\d+)\s*%', clause)]
    return out

for tid, t in track_files.items():
    m = t.get('metrics')
    if not m:
        continue
    for src, text in (('intro', t.get('intro', '')),):
        for pct in throttle_claims(text):
            if pct != m['throttle_pct']:
                errors.append('%s: %s claims %d%% full throttle but metrics say %s (D-09)'
                              % (tid, src, pct, m['throttle_pct']))
for name, season in seasons.items():
    for e in season['tracks']:
        t = track_files.get(e['id'])
        if not t or not t.get('metrics'):
            continue
        for pct in throttle_claims(e.get('intro_short', '')):
            if pct != t['metrics']['throttle_pct']:
                errors.append('%s entry %s: intro_short claims %d%% full throttle but metrics say %s (D-09)'
                              % (name, e['id'], pct, t['metrics']['throttle_pct']))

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
        if not (tid == 'madring'):  # madring: total counts map hotspots (incl. 5A/20A); official L/R sum to 22, see season notes
            warnings.append('%s: corners left+right != total (%s+%s != %s)' % (tid, c['left'], c['right'], c['total']))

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
