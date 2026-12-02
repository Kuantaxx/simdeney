#!/usr/bin/env python3
"""
A12 (Statik Kod Kalitesi, Güvenlik, Three.js Bellek Yönetimi, Çevrimdışı Paket Bütünlüğü)
ve A13 (Türkçe Bilimsel Terminoloji, TDK Yazım, SI Birim Gösterimi, Ondalık Virgül/Nokta)
Denetim Betiği — Salt Okunur Mod
"""
import json
import os
import re
from pathlib import Path

ROOT = Path('/Users/hasanbozkurt/Desktop/sim')
OUT_DIR = ROOT / 'denetim_raporu' / '08_DOGRULAMA_KAYITLARI'
OUT_DIR.mkdir(parents=True, exist_ok=True)

js_files = sorted([p for p in (ROOT / 'src').rglob('*.js')])
css_files = sorted([p for p in (ROOT / 'css').rglob('*.css')])
html_file = ROOT / 'index.html'
sw_file = ROOT / 'sw.js'
bundle_file = ROOT / 'vendor' / 'app-bundle.js'

report = {
    'file_sizes': [],
    'security_innerhtml': [],
    'threejs_dispose_check': [],
    'event_listener_balance': [],
    'external_urls': [],
    'sw_missing_files': [],
    'bundle_sync_issues': [],
    'terminology_and_units': [],
    'decimal_dot_in_turkish_text': [],
}

# 1. File size & complexity check
for f in js_files:
    text = f.read_text(encoding='utf-8')
    lines = text.splitlines()
    rel = str(f.relative_to(ROOT))
    if len(lines) > 1000:
        report['file_sizes'].append({'file': rel, 'lines': len(lines), 'bytes': len(text)})

    # Security: innerHTML assignments
    for idx, line in enumerate(lines, 1):
        if '.innerHTML' in line and '=' in line:
            report['security_innerhtml'].append({'file': rel, 'line': idx, 'code': line.strip()[:140]})

    # External CDN / HTTP URLs
    for idx, line in enumerate(lines, 1):
        for m in re.finditer(r'https?://[^\s\'"`<>]+', line):
            url = m.group(0)
            if 'w3.org' not in url and '127.0.0.1' not in url and 'localhost' not in url:
                report['external_urls'].append({'file': rel, 'line': idx, 'url': url})

    # Event listener add vs remove
    adds = len(re.findall(r'\.addEventListener\s*\(', text))
    rems = len(re.findall(r'\.removeEventListener\s*\(', text))
    if adds > 0:
        report['event_listener_balance'].append({'file': rel, 'add': adds, 'remove': rems})

    # Three.js geometry/material creation vs dispose
    if 'THREE' in text or 'rigs3d' in rel or 'engine3d' in rel or 'lab3d' in rel or 'school_lab' in rel:
        new_geom = len(re.findall(r'new\s+THREE\.\w*Geometry\b', text))
        new_mat = len(re.findall(r'new\s+THREE\.\w*Material\b', text))
        new_tex = len(re.findall(r'new\s+THREE\.\w*Texture\b|TextureLoader', text))
        disposes = len(re.findall(r'\.dispose\s*\(', text))
        report['threejs_dispose_check'].append({
            'file': rel,
            'newGeometry': new_geom,
            'newMaterial': new_mat,
            'newTexture': new_tex,
            'disposeCalls': disposes
        })

    # Turkish Physics Terminology & Misconception-prone terms (A13 + A8)
    suspect_patterns = [
        (r'\bmerkezkaç\b', 'Kavram yanılgısı riski: "merkezkaç" terimi kullanımı (bağlam kontrol edilmeli)'),
        (r'\bağırlık\s*=\s*kütle\b', 'Kavram hatası: ağırlık = kütle'),
        (r'\bisi\b|\bsicaklik\b|\bhiz\b|\bivme\b|\bkutle\b', 'ASCII Türkçe karakter eksikliği (ı/ş/ü)'),
        (r'\bsec\b(?![A-Za-z])', 'SI birim hatası: saniye için "sec" yerine "s" kullanılmalı'),
        (r'\bgr\b(?![A-Za-z])', 'SI birim hatası: gram için "gr" yerine "g" kullanılmalı'),
        (r'\bdk\b', 'Birim kontrolü: dakika kısaltması (TDK/SI "dk." veya "min/s")'),
        (r'\bVolt\b|\bAmper\b|\bWatt\b|\bJoule\b|\bNewton\b|\bPascal\b|\bKelvin\b|\bHertz\b', 'Birim adı büyük harfle yazılmış olabilir (tam ad küçük harfle: newton, joule, volt, amper; sembol büyük: N, J, V, A)'),
        (r'°K\b', 'SI birim hatası: Kelvin derecesiz yazılır ("K", "°K" değil!)'),
        (r'\bkW/saat\b|\bkWh\b', 'Birim gösterimi kontrolü (kW·h / kWh)'),
    ]
    for idx, line in enumerate(lines, 1):
        # Skip pure comments if needed, or inspect string literals
        if line.strip().startswith('//'):
            continue
        for pat, desc in suspect_patterns:
            if re.search(pat, line):
                report['terminology_and_units'].append({
                    'file': rel,
                    'line': idx,
                    'issue': desc,
                    'snippet': line.strip()[:140]
                })

# Check index.html external URLs
html_lines = html_file.read_text(encoding='utf-8').splitlines()
for idx, line in enumerate(html_lines, 1):
    for m in re.finditer(r'https?://[^\s\'"`<>]+', line):
        url = m.group(0)
        if 'w3.org' not in url:
            report['external_urls'].append({'file': 'index.html', 'line': idx, 'url': url})

# Check sw.js OFFLINE_FILES vs actual files in project
sw_text = sw_file.read_text(encoding='utf-8')
sw_listed = set(re.findall(r"'(\./[^']+)'", sw_text))
actual_public = set()
for sub in ['assets', 'css', 'src', 'vendor']:
    for p in (ROOT / sub).rglob('*'):
        if p.is_file() and not p.name.startswith('.'):
            actual_public.add('./' + str(p.relative_to(ROOT)))
for f in ['index.html', 'manifest.webmanifest']:
    actual_public.add('./' + f)

missing_from_sw = sorted(actual_public - sw_listed)
missing_on_disk = sorted([x for x in sw_listed if x != './' and not (ROOT / x[2:]).exists()])
report['sw_missing_files'] = {
    'on_disk_but_not_cached_by_sw': missing_from_sw,
    'in_sw_but_missing_on_disk': missing_on_disk
}

# Check vendor/app-bundle.js sync with src/
bundle_text = bundle_file.read_text(encoding='utf-8')
inv_raw = json.loads((OUT_DIR / 'inventory_raw.json').read_text(encoding='utf-8'))
for item in inv_raw['items']:
    code = item['code']
    if code in ('SANDBOX-LAB', 'LAB3D-HOME'):
        continue
    escaped_unicode = code.encode('unicode_escape').decode('ascii')
    # JS unicode escape uses \u0130
    js_escaped = ''.join(f'\\u{ord(ch):04x}' if ord(ch) > 127 else ch for ch in code)
    found_literal = code in bundle_text
    found_escaped = (js_escaped in bundle_text) or (js_escaped.upper() in bundle_text)
    if not (found_literal or found_escaped):
        report['bundle_sync_issues'].append({
            'code': code,
            'title': item['title'],
            'found_title_in_bundle': item['title'] in bundle_text
        })

out_path = OUT_DIR / 'static_and_lang_audit.json'
out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
print('Static & Lang Audit tamamlandı:')
print('  >1000 satır dosya sayısı:', len(report['file_sizes']))
print('  innerHTML kullanımı:', len(report['security_innerhtml']))
print('  Dış URL sayısı:', len(report['external_urls']))
print('  SW önbelleğinde eksik dosya:', report['sw_missing_files'])
print('  app-bundle.js senkronizasyon farkı:', len(report['bundle_sync_issues']), report['bundle_sync_issues'][:10])
print('  Terminoloji/Birim bulgu adayı:', len(report['terminology_and_units']))
