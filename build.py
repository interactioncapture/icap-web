#!/usr/bin/env python3
"""icap web davet sitesi üreticisi.

Supabase'den yaklaşan etkinlikleri çeker; her etkinlik için WhatsApp/Instagram önizlemesi (Open Graph)
olan bir sayfa ve 1200x630 kapak görseli üretir. Henüz üretilmemiş yeni etkinlikler 404.html üzerinden
tarayıcıda yüklenir, yani link anında çalışır; önizleme kartı bir sonraki üretimde gelir (Supabase sinyaliyle
birkaç dakika, sinyal yoksa saatlik üretimde).

Kulüp (/k/<kısa-ad>/) ve kampüs (/u/<kimlik>/) sayfaları, site haritası, robots.txt ve davet sayfası (/d/) da üretilir.
Bütün iç adresler --base'den gelir: alan adına geçerken yalnızca --base / --site --cname değişir.

Kullanım:
  python3 build.py --out dist --base /icap-web/ --site https://interactioncapture.github.io/icap-web
  python3 build.py --out dist --base / --site https://icapp.net --cname icapp.net   # özel alan adı
  python3 build.py --out dist --sample --site http://127.0.0.1:8090   # ağ olmadan örnek veriyle (yerel test)
"""
import argparse, html, json, os, shutil, sys, urllib.request
from datetime import datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
SUPABASE_URL = 'https://jjbhkvkrxcqxphocvzir.supabase.co'
ANON_KEY = 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp'  # herkese açık anahtar; veriyi RLS korur
TR = timezone(timedelta(hours=3))
MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar']
GRAD = {'Teknoloji': ['#5B21B6', '#7C3AED', '#22D3EE'], 'Müzik': ['#FF3D8B', '#FF8A00'], 'Spor': ['#C6F432', '#22D3EE'],
        'Kariyer': ['#FF8A00', '#FF3D8B'], 'Sanat': ['#15111F', '#7C3AED'],
        'Doğa': ['#065F46', '#16A34A', '#22D3EE'], 'Bilim': ['#1E3A8A', '#2563EB', '#22D3EE'],
        'Gönüllülük': ['#BE123C', '#F43F5E', '#FDBA74'], 'Gezi': ['#0369A1', '#0EA5E9', '#FDE047'], 'Oyun': ['#4C1D95', '#C026D3', '#22D3EE'], 'Sahne': ['#7F1D1D', '#DC2626', '#F59E0B'], 'Söyleşi': ['#134E4A', '#0D9488', '#C6F432'], 'Maneviyat': ['#1E1B4B', '#4338CA', '#FBBF24']}
esc = lambda s: html.escape(str(s or ''), quote=True)


def fetch(path):
    req = urllib.request.Request(f'{SUPABASE_URL}/rest/v1/{path}', headers={'apikey': ANON_KEY, 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def sample():
    """Ağ olmadan örnek veri: kulüpler, bir kampüs (ODTÜ) ve haftaya yayılmış etkinlikler.
    Dönüş: (etkinlikler, katılımcı sayıları, kulüpler, kulüp üye sayıları, tarayıcıdaki örnek veri katmanı için ek tablolar)"""
    now = datetime.now(TR).replace(minute=0, second=0, microsecond=0)
    cid = lambda n: f'00000000-0000-4000-9000-0000000000{n:02d}'
    clubs = [
        {'id': cid(1), 'slug': 'yz', 'name': 'ODTÜ Yapay Zekâ Kulübü', 'short': 'YZ', 'color': '#C6F432', 'about': 'Haftalık atölyeler, hackathonlar ve sektör buluşmaları',
         'university': 'ODTÜ', 'official': True, 'verified': True, 'kind': 'club', 'instagram': 'odtuyz', 'linkedin': 'https://www.linkedin.com/company/odtuyz', 'website': 'https://example.org/yz'},
        {'id': cid(2), 'slug': 'muzik', 'name': 'ODTÜ Müzik Kulübü', 'short': 'MK', 'color': '#FF3D8B', 'about': 'Konserler, jam geceleri ve atölyeler', 'university': 'ODTÜ', 'official': True, 'verified': True, 'kind': 'club'},
        {'id': cid(3), 'slug': 'girisim', 'name': 'Girişimcilik Kulübü', 'short': 'GK', 'color': '#FF8A00', 'about': 'Kurucu söyleşileri ve fikir maratonları', 'university': 'orta-dogu-teknik', 'official': False, 'verified': True, 'kind': 'club'},
        {'id': cid(4), 'slug': 'sinema', 'name': 'Sinema Topluluğu', 'short': 'ST', 'color': '#7C3AED', 'about': 'Açık hava gösterimleri ve film tartışmaları', 'university': 'ODTÜ', 'official': False, 'verified': False, 'kind': 'club'},
        {'id': cid(5), 'slug': 'doga', 'name': 'Doğa Kulübü', 'short': 'DK', 'color': '#16A34A', 'about': 'Yürüyüşler, ağaç dikimi ve kamp', 'university': 'ODTÜ', 'official': True, 'verified': True, 'kind': 'club'},
        {'id': cid(6), 'slug': 'akil-oyunlari', 'name': 'Akıl Oyunları Kulübü', 'short': 'AO', 'color': '#22D3EE', 'about': 'Satranç, go ve zekâ oyunları', 'university': 'ODTÜ', 'official': False, 'verified': False, 'kind': 'club'},
        {'id': cid(7), 'slug': 'mimarlik', 'name': 'Mimarlık Kulübü', 'short': 'MM', 'color': '#0D9488', 'about': 'Portfolyo atölyeleri ve yapı gezileri', 'university': 'ODTÜ', 'official': False, 'verified': False, 'kind': 'club'},
        {'id': cid(8), 'slug': 'eymir-kosu', 'name': 'Eymir Koşu Ekibi', 'short': 'EK', 'color': '#22D3EE', 'about': 'Her pazar sabahı Eymir Gölü çevresinde koşu', 'university': 'ODTÜ', 'official': False, 'verified': False, 'kind': 'crew'},
        {'id': cid(9), 'slug': 'bogazici-tiyatro', 'name': 'Boğaziçi Tiyatro', 'short': 'BT', 'color': '#DC2626', 'about': 'Dönem sonu oyunları ve doğaçlama atölyeleri', 'university': 'bogazici', 'official': True, 'verified': True, 'kind': 'club'},
    ]
    for c in clubs: c['status'] = 'active'
    by = {c['id']: c for c in clubs}
    # (gün farkı, saat, başlık, kategori, kulüp no, yer, ücret, kontenjan, öne çıkan)
    rows = [(3, 10, 'Yapay Zekâ Hackathonu 2026', 'Teknoloji', 1, 'Mühendislik Fakültesi, B Amfi', 0, 186, True),
            (5, 19, 'Bahar Konseri: Kampüs Sahnesi', 'Müzik', 2, 'Vişnelik Amfi', 150, 300, True),
            (6, 8, 'Pazar Sabahı Eymir Koşusu', 'Spor', 8, 'Eymir Gölü', 0, 120, False),
            (1, 18, 'Kurucularla Kariyer Söyleşisi', 'Kariyer', 3, 'Kültür Merkezi', 0, 90, True),
            (2, 20, 'Açık Hava Sinema Gecesi', 'Sanat', 4, 'Devrim Stadı', 0, 400, False),
            (4, 14, 'Mimarlık Portfolyo Atölyesi', 'Söyleşi', 7, 'MİM Stüdyo 3', 0, 30, False),
            (5, 11, 'Satranç Turnuvası', 'Oyun', 6, 'KKM', 0, 64, False),
            (6, 10, 'Gönüllü Ağaç Dikimi', 'Doğa', 5, 'Ormanlık Alan', 0, 80, True),
            (8, 18, 'LLM ile Ürün Geliştirme Atölyesi', 'Teknoloji', 1, 'Bilgisayar Müh. Z-04', 0, 42, False),
            (0, 21, 'Doğaçlama Atölyesi', 'Sahne', 9, 'Albert Long Hall', 0, 50, False),
            (-9, 18, 'Kaggle Çalışma Grubu', 'Teknoloji', 1, 'Kütüphane Grup Odası', 0, 18, False)]
    evs, going = [], {}
    for i, (dd, hh, t, cat, cn, place, price, cap, feat) in enumerate(rows, 1):
        c = by[cid(cn)]
        st = (now + timedelta(days=dd)).replace(hour=hh)
        e = {'id': f'00000000-0000-4000-8000-0000000000{i:02d}', 'title': t, 'category': cat, 'place': place, 'price': price, 'capacity': cap,
             'starts_at': st.isoformat(), 'ends_at': (st + timedelta(hours=8 if i == 1 else 2)).isoformat(), 'featured': feat,
             'about': 'Örnek açıklama: takımını kur ya da yerinde bul. Yemek ve mentorluk kulüpten.' if i == 1 else f'{c["name"]} etkinliği.',
             'approval_required': i == 2, 'has_food': i == 1, 'off_campus': i == 3, 'online': False, 'permit_status': 'approved' if i == 1 else 'none',
             'lat': 39.8917 if i == 1 else None, 'lng': 32.7836 if i == 1 else None, 'kind': 'event', 'host_name': '', 'venue_type': 'campus', 'tz': 'Europe/Istanbul',
             'cover_url': None, 'club_id': c['id'], 'university': c['university'], 'online_platform': None,
             'clubs': {k: c[k] for k in ('id', 'slug', 'name', 'short', 'color', 'university', 'official', 'kind', 'about')}}
        evs.append(e)
        going[e['id']] = [128, 2, 34, 61, 210, 12, 40, 55, 9, 20, 15][i - 1]
    members = {cid(n): m for n, m in zip(range(1, 10), [1248, 640, 720, 410, 530, 220, 300, 310, 180])}
    extra = {
        'event_sessions': [{'event_id': evs[0]['id'], 'starts_at': evs[0]['starts_at'], 'title': 'Açılış ve takım kurma', 'speaker': ''},
                           {'event_id': evs[0]['id'], 'starts_at': (datetime.fromisoformat(evs[0]['starts_at']) + timedelta(hours=3)).isoformat(), 'title': 'Mentor turları', 'speaker': ''},
                           {'event_id': evs[0]['id'], 'starts_at': (datetime.fromisoformat(evs[0]['starts_at']) + timedelta(hours=8)).isoformat(), 'title': 'Sunumlar ve ödül töreni', 'speaker': ''}],
        'club_sponsors': [{'club_id': cid(1), 'name': 'Nova Yazılım', 'tier': 'Ana sponsor', 'url': None}],
        'club_posts': [],
    }
    return evs, going, clubs, members, extra


ABBR = {'America/New_York': 'ET', 'America/Chicago': 'CT', 'America/Denver': 'MT', 'America/Phoenix': 'MT', 'America/Los_Angeles': 'PT', 'America/Anchorage': 'AKT', 'Pacific/Honolulu': 'HT'}


def when(iso, tz=None):
    """Etkinliğin kendi saat dilimiyle (varsayılan Türkiye) tarih ve saat"""
    try:
        from zoneinfo import ZoneInfo
        zone = ZoneInfo(tz) if tz else TR
    except Exception:  # noqa: BLE001
        zone = TR
    d = datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(zone)
    return d, f'{DAYS[d.weekday()]}, {d.day} {MONTHS[d.month - 1]}', f'{d:%H:%M}' + (f' {ABBR[tz]}' if tz in ABBR else '')


MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
DAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']


def when_en(iso, tz=None):
    """when() ile aynı an, İngilizce (sayfa İngilizce açılınca data-en ile yazılır)"""
    d, _, _ = when(iso, tz)
    return f'{DAYS_EN[d.weekday()]}, {MONTHS_EN[d.month - 1]} {d.day}', f'{d.hour % 12 or 12}:{d.minute:02d} {"AM" if d.hour < 12 else "PM"}' + (f' {ABBR[tz]}' if tz in ABBR else '')


# Sabit metnin İngilizcesi: i18n.js dil İngilizceyken öğenin metnini / bağlantısını bununla değiştirir
EN = lambda s: f' data-en="{esc(s)}"'
EN_HREF = lambda s: f' data-en-href="{esc(s)}"'
# Türkçe yasal sayfa ↔ İngilizce karşılığı (mağazalar için sabit adresler)
LEGAL_EN = {'kvkk': 'en/privacy', 'kosullar': 'en/terms', 'hesap-sil': 'en/delete-account'}


# ----------------------------------------------------------------------------- Yazı tipi + logo
def font(weight, size):
    """Uygulamayla aynı yazı tipi (Plus Jakarta Sans; CI indirir). Yoksa Inter Display."""
    from PIL import ImageFont
    pj = os.path.join(HERE, 'fonts', f'PlusJakartaSans-{weight}.ttf')
    if os.path.exists(pj):
        return ImageFont.truetype(pj, size)
    return ImageFont.truetype(os.path.join(HERE, 'fonts', f'InterDisplay-{weight}.otf'), size)


def wordmark(d, x, y, size, fill, accent=None):
    """'ıcap' + noktasız ı'nın üstünde konum iğnesi (uygulamadaki logo)."""
    f = font('ExtraBold', size)
    pin_h = int(size * 0.5)
    d.text((x, y + pin_h), 'ıcap', font=f, fill=fill)
    x0, y0, x1, _ = f.getbbox('ı')
    cx = x + (x0 + x1) / 2
    tip = y + pin_h + y0 - size * 0.035
    w = size * 0.36; r = w / 2; cy = tip - pin_h + r
    col = accent or ((198, 244, 50) if fill in ((255, 255, 255), '#fff') else (124, 58, 237))
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)
    d.polygon([(cx - r * 0.93, cy + r * 0.38), (cx + r * 0.93, cy + r * 0.38), (cx, tip)], fill=col)
    hr = r * 0.41
    hole = d.im.getpixel((int(cx + r * 1.6), int(cy))) if hasattr(d, 'im') else (0, 0, 0)
    d.ellipse((cx - hr, cy - hr, cx + hr, cy + hr), fill=hole)


# ----------------------------------------------------------------------------- Kapak görseli (Open Graph)
def og_photo(ev, path):
    """Kulübün yüklediği afiş varsa önizleme kartı onunla yapılır: afiş tam, arka plan bulanık."""
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    import io
    req = urllib.request.Request(ev['cover_url'], headers={'User-Agent': 'icap-web-build'})
    with urllib.request.urlopen(req, timeout=30) as r:
        src = Image.open(io.BytesIO(r.read())).convert('RGB')
    W, H = 1200, 630
    bg = src.copy(); bg_ratio = max(W / bg.width, H / bg.height)
    bg = bg.resize((int(bg.width * bg_ratio) + 1, int(bg.height * bg_ratio) + 1)).crop((0, 0, W, H)).filter(ImageFilter.GaussianBlur(28))
    bg = Image.eval(bg, lambda v: int(v * 0.6))
    fit = min((W - 520) / src.width, (H - 60) / src.height)
    poster = src.resize((max(1, int(src.width * fit)), max(1, int(src.height * fit))))
    px = 60; py = (H - poster.height) // 2
    bg.paste(poster, (px, py))
    d = ImageDraw.Draw(bg, 'RGBA')
    F = font
    x = px + poster.width + 50; maxw = W - x - 50
    wordmark(d, x, 56, 46, (255, 255, 255))
    title = ev['title']; size = 56
    while size > 34:
        f = F('ExtraBold', size); words = title.split(); lines, cur = [], ''
        for w in words:
            t = (cur + ' ' + w).strip()
            if d.textlength(t, font=f) <= maxw: cur = t
            else: lines.append(cur); cur = w
        lines.append(cur)
        if len(lines) <= 4: break
        size -= 4
    y = 170
    for ln in lines[:4]:
        d.text((x, y), ln, font=f, fill=(255, 255, 255)); y += int(size * 1.1)
    _, date, time = when(ev['starts_at'], ev.get('tz'))
    d.text((x, y + 24), f'{date} · {time}', font=F('SemiBold', 30), fill=(198, 244, 50))
    d.text((x, y + 66), ev['place'][:40], font=F('SemiBold', 26), fill=(255, 255, 255, 220))
    bg.save(path, 'PNG', optimize=True)


def og_image(ev, path):
    if ev.get('cover_url'):
        try:
            return og_photo(ev, path)
        except Exception as er:  # afiş indirilemezse şablon kart
            print(f'uyarı: afiş önizlemesi üretilemedi ({ev["id"]}): {er}')
    from PIL import Image, ImageDraw, ImageFont
    W, H = 1200, 630
    cols = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in GRAD.get(ev['category'], GRAD['Teknoloji'])]
    img = Image.new('RGB', (W, H))
    px = img.load()
    for x in range(W):
        for y in range(0, H, 2):
            t = (x / W) * 0.75 + (y / H) * 0.25
            seg = min(int(t * (len(cols) - 1)), len(cols) - 2); lt = t * (len(cols) - 1) - seg
            c = tuple(int(cols[seg][k] + (cols[seg + 1][k] - cols[seg][k]) * lt) for k in range(3))
            px[x, y] = c
            if y + 1 < H: px[x, y + 1] = c
    d = ImageDraw.Draw(img, 'RGBA')
    d.ellipse((860, -160, 1360, 340), fill=(255, 255, 255, 38))
    d.ellipse((-90, 430, 170, 690), outline=(255, 255, 255, 40), width=34)
    dark = ev['category'] == 'Spor'
    fg = (21, 17, 31) if dark else (255, 255, 255)
    F = font
    # marka (keplı ıcap — uygulamadaki logo)
    wordmark(d, 70, 52, 54, fg)
    # başlık (en fazla 3 satır)
    title = ev['title']; size = 82
    while size > 50:
        f = F('ExtraBold', size); words = title.split(); lines, cur = [], ''
        for w in words:
            t = (cur + ' ' + w).strip()
            if d.textlength(t, font=f) <= 1040: cur = t
            else: lines.append(cur); cur = w
        lines.append(cur)
        if len(lines) <= 3: break
        size -= 6
    lines = lines[:3]
    y = 210 if len(lines) < 3 else 175
    for ln in lines:
        d.text((70, y), ln, font=f, fill=fg); y += int(size * 1.08)
    _, date, time = when(ev['starts_at'], ev.get('tz'))
    club = (ev.get('clubs') or {}).get('name', '')
    d.text((70, 488), f'{date} · {time}', font=F('SemiBold', 36), fill=fg)
    d.text((70, 540), f'{club} · {ev["place"]}'[:70], font=F('SemiBold', 30), fill=fg + (215,) if len(fg) == 3 else fg)
    # rozet
    pill = 'Ücretsiz' if not ev['price'] else f'₺{ev["price"]}'
    pf = F('ExtraBold', 34); pw = d.textlength(pill, font=pf) + 56
    d.rounded_rectangle((W - 70 - pw, 52, W - 70, 120), radius=34, fill=(21, 17, 31, 235) if not dark else (255, 255, 255, 235))
    d.text((W - 70 - pw + 28, 62), pill, font=pf, fill=(198, 244, 50) if not dark else (21, 17, 31))
    img.save(path, 'PNG', optimize=True)


# ----------------------------------------------------------------------------- Sayfalar
def head(title, desc, base, url='', image='', extra='', lang='tr', title_en=''):
    # Kanonik adres yalnızca tam adres (--site) verilmişse: alan adı değişince arama motorları yeni adresi esas alır
    canon = f'<link rel="canonical" href="{esc(url)}">' if url.startswith('http') else ''
    og = (canon + f'<meta property="og:type" content="website"><meta property="og:site_name" content="icap">'
          f'<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">'
          + (f'<meta property="og:url" content="{esc(url)}">' if url else '')
          + (f'<meta property="og:image" content="{esc(image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'
             f'<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{esc(image)}">' if image else ''))
    return f'''<!DOCTYPE html>
<html lang="{lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title{EN(title_en) if title_en else ''}>{esc(title)}</title><meta name="description" content="{esc(desc)}">{og}
<meta name="theme-color" content="#7C3AED"><link rel="icon" href="{base}favicon.png"><link rel="apple-touch-icon" href="{base}icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{base}style.css">{extra}
</head><body>'''


WORDMARK = '<b class="wm"><span class="i">ı<svg viewBox="0 0 24 32" aria-hidden="true"><path fill-rule="evenodd" d="M12 0C5.37 0 0 5.2 0 11.62 0 20.33 12 32 12 32s12-11.67 12-20.38C24 5.2 18.63 0 12 0Zm0 16.6a4.9 4.9 0 1 1 0-9.8 4.9 4.9 0 0 1 0 9.8Z"/></svg></span>cap</b>'
# Dinamik sayfalarda TR/EN düğmesini i18n.js ekler; yasal sayfalarda `lang` diğer dildeki karşılığa düz bağlantıdır
TOP = lambda base, lang='', home='': (f'<div class="top"><a class="brand" href="{home or base}" aria-label="icap"><img src="{base}icon.png" alt="">{WORDMARK}</a>'
                                      f'<span class="chip lime">Interaction Capture</span>{lang}</div>')
I18N = lambda base: f'<script src="{base}i18n.js"></script>'
_UNI_ROWS = json.load(open(os.path.join(HERE, 'universities.json'), encoding='utf-8'))['universities']
# [id, ad, kısaltma, tür, şehir] — panel sayfaları ilk dört alanı okur; şehir yalnızca kampüs/etkinlik satırında
UNIS = [[u['id'], u['name'], u['short'], u['type'], u.get('city', '')] for u in _UNI_ROWS]
UNI_BY_ID = {u['id']: u for u in _UNI_ROWS}
_FOLD = str.maketrans('çğıöşüâîûÇĞİIÖŞÜÂÎÛ', 'cgiosuaiucgiiosuaiu')
fold = lambda s: str(s or '').translate(_FOLD).lower()
_UNI_BY_FOLD = {}
for _u in _UNI_ROWS:
    _UNI_BY_FOLD.setdefault(fold(_u['short']), _u); _UNI_BY_FOLD.setdefault(fold(_u['name']), _u)


def find_uni(v):
    """Kulüp/etkinlik 'university' alanı kimlik (orta-dogu-teknik) ya da eski kayıtlarda kısaltma (ODTÜ) olabilir: app.js findUni ile aynı"""
    if not v: return None
    return UNI_BY_ID.get(v) or _UNI_BY_FOLD.get(fold(v))


LEAFLET = '<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>'
CATS = ['Teknoloji', 'Müzik', 'Spor', 'Kariyer', 'Sanat', 'Sahne', 'Söyleşi', 'Gönüllülük', 'Doğa', 'Bilim', 'Gezi', 'Oyun', 'Maneviyat']
CATS_EN = {'Teknoloji': 'Tech', 'Müzik': 'Music', 'Spor': 'Sports', 'Kariyer': 'Career', 'Sanat': 'Art', 'Sahne': 'Stage', 'Söyleşi': 'Talks', 'Gönüllülük': 'Volunteering',
           'Doğa': 'Nature', 'Bilim': 'Science', 'Gezi': 'Trips', 'Oyun': 'Games', 'Maneviyat': 'Spirituality'}


def SCRIPTS(base, cfg, consent, sample=False):
    return (I18N(base) +
            f'<script>window.ICAP={json.dumps(cfg, ensure_ascii=False)};window.ICAP_CONSENT={json.dumps(consent[0], ensure_ascii=False)};'
            f'window.ICAP_CONSENT_EN={json.dumps(consent[1], ensure_ascii=False)};</script>'
            f'<script src="{base}unis.js"></script>'  # ~3.800 üniversite: sayfaya gömülmez, tek dosya olarak önbelleğe alınır
            + (f'<script src="{base}sample.js"></script>' if sample else '')  # yalnızca --sample: tarayıcı Supabase yerine örnek veriyi okur
            + '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.58.0/dist/umd/supabase.js"></script>'
            '<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"></script>'
            f'<script src="{base}app.js"></script></body></html>')


# ----------------------------------------------------------------------------- Ortak üst ve alt bölüm (yeni sayfalar)
ICO_CAL = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="4"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>'
ICO_PIN = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'


def HEADER(base, active=''):
    """Keşfet / Kulüpler / Kampüsler, TR·EN (i18n.js .lang-slot'a ekler), Giriş yap / Hesabım (app.js)"""
    def nav(href, key, tr, en):
        cur = ' aria-current="page"' if key == active else ''
        return f'<a href="{base}{href}"{cur}{EN(en)}>{tr}</a>'
    # Logo: uygulamanın simgesi (degrade zemin, beyaz icap, lime iğne) — uygulamadakiyle birebir aynı
    return (f'<header class="hdr"><div class="hdr-in"><a class="logo" href="{base}" aria-label="icap"><img src="{base}icon.png" alt="icap" width="48" height="48"></a>'
            f'<nav class="nav" aria-label="Menü" data-en-aria-label="Menu">{nav("", "home", "Keşfet", "Discover")}{nav("k/", "clubs", "Kulüpler", "Clubs")}{nav("u/", "campus", "Kampüsler", "Campuses")}</nav>'
            # Biletlerim bağlantısı yalnızca girişliyken görünür (app.js hidden'ı kaldırır)
            f'<span class="lang-slot"></span><a class="tix" id="tix" href="{base}biletler/" hidden{" aria-current=\"page\"" if active == "tickets" else ""}{EN("My tickets")}>Biletlerim</a>'
            f'<button type="button" class="acct" id="acct"{EN("Log in")}>Giriş yap</button></div></header>')


def FOOTER(base):
    links = [('', 'icap', 'icap', ''), ('kvkk/', 'KVKK ve gizlilik', 'Privacy', 'en/privacy/'), ('kosullar/', 'Kullanım koşulları', 'Terms of Use', 'en/terms/'),
             ('hesap-sil/', 'Hesabını sil', 'Delete your account', 'en/delete-account/'), ('sks/', 'SKS paneli', 'Student Affairs panel', 'sks/')]
    return ('<footer class="ftr"><div class="site">' + ' · '.join(
        f'<a href="{base}{a}"{EN(en)}{EN_HREF(base + eh) if eh else ""}>{esc(tr)}</a>' for a, tr, en, eh in links) + '</div></footer>')


def shell(title, desc, base, url, image, body, cfg, consent, active='', extra='', title_en='', sticky=False, sample=False):
    return (head(title, desc, base, url, image, extra, title_en=title_en)
            + f'<a class="skip" href="#app"{EN("Skip to content")}>İçeriğe geç</a>' + HEADER(base, active) + body + FOOTER(base)
            + ('<div class="sticky" id="sticky"></div>' if sticky else '') + SCRIPTS(base, cfg, consent, sample))


def text_on(color):
    """Kulüp renginin üstünde okunur yazı rengi (açık renkte koyu yazı)"""
    try:
        r, g, b = (int(color[i:i + 2], 16) for i in (1, 3, 5))
        return '#15111F' if (0.299 * r + 0.587 * g + 0.114 * b) > 150 else '#fff'
    except Exception:  # noqa: BLE001
        return '#fff'


def club_grad(color):
    c = color if isinstance(color, str) and len(color) == 7 and color.startswith('#') else '#7C3AED'
    return f'linear-gradient(120deg,#15111F 0%,#5B21B6 45%,{c} 100%)'


def ev_cover(ev):
    """Önceden çizilen kapak: app.js'nin cover() çıktısıyla aynı ölçüde (yüklenince yer kayması olmaz)"""
    if ev.get('cover_url'):
        u = esc(ev['cover_url'])
        return f'<div class="poster"><div class="poster-bg" style="background-image:url(&quot;{u}&quot;)"></div><img src="{u}" alt="" width="800" height="1000"></div>'
    word = '<br>'.join(esc(w) for w in ev['title'].split(':')[0].split(' ')[:2])
    dark = ' dark' if ev['category'] == 'Spor' else ''
    return f'<div class="cover{dark}" style="background:linear-gradient(135deg,{",".join(GRAD.get(ev["category"], GRAD["Teknoloji"]))})"><div class="word">{word}</div></div>'


def skel_cards(n, h=290):
    return ''.join(f'<div class="skeleton" style="height:{h}px;border-radius:22px"></div>' for _ in range(n))


def event_page(ev, going, base, site, consent, sample=False):
    _, date, time = when(ev['starts_at'], ev.get('tz'))
    club = (ev.get('clubs') or {}).get('name', '')
    left = max(0, ev['capacity'] - going)
    desc = f'{date} · {time} · {ev["place"]} — {club}. ' + (f'{going} kişi geliyor, {left} yer kaldı.' if going >= 3 else 'Yerini ayır, QR biletin hemen gelsin.')
    url = f'{site}/e/{ev["id"]}/'
    date_en, time_en = when_en(ev['starts_at'], ev.get('tz'))
    cat = ev.get('category') or ''
    pre = (f'<div class="ev"><div class="ev-side"><div class="ev-cover">{ev_cover(ev)}</div></div><div class="ev-main"><div class="ev-head">'
           f'<div class="pills"><span class="pill"{EN(CATS_EN.get(cat, cat))}>{esc(cat)}</span></div><h1 class="ev-title">{esc(ev["title"])}</h1>'
           f'<div class="rows"><div class="irow"><span class="ic v">{ICO_CAL}</span><span><b{EN(date_en)}>{esc(date)}</b><small{EN(time_en)}>{esc(time)}</small></span></div>'
           f'<div class="irow"><span class="ic p">{ICO_PIN}</span><span><b>{esc(ev["place"])}</b><small>&nbsp;</small></span></div></div></div>'
           '<div class="ev-reg"><div class="skeleton" style="height:146px;border-radius:22px"></div></div></div></div>')
    return shell(f'{ev["title"]} · icap', desc, base, url, f'{site}/og/{ev["id"]}.png', f'<main id="app" class="site page">{pre}</main>',
                 {'root': base, 'page': 'event', 'eventId': ev['id']}, consent, extra=LEAFLET, sticky=True, sample=sample)


def campus_opts(campuses):
    """Kampüs seçicisinin ilk listesi (etkin kulübü olan üniversiteler): [id, kısaltma, ad]"""
    return [[u['id'], u['short'], u['name']] for u in sorted(campuses.values(), key=lambda u: fold(u['name']))]


def index_page(base, site, consent, campuses, sample=False):
    # Konu seçimi (niyet fiilleri + konu kareleri) app.js'te çizilir; eşleme orada (INTENTS)
    body = (f'<main id="app" class="site page"><div class="dhead"><div><h1 class="h1"{EN("This week on campus")}>Bu hafta kampüste</h1>'
            f'<p class="muted" id="sub">&nbsp;</p></div>'
            f'<label class="picker"><span{EN("Campus")}>Kampüs</span><select id="campus"><option value=""{EN("All")}>Tümü</option></select></label></div>'
            f'<label class="search"><span class="sr"{EN("Search")}>Ara</span><input id="q" type="search" autocomplete="off" placeholder="Etkinlik, kulüp veya yer ara" data-en-placeholder="Search events, clubs or places"></label>'
            f'<div class="intents" id="intents" role="group" aria-label="Ne yapmak istersin" data-en-aria-label="What do you want to do"><div class="skeleton" style="height:34px;width:70%"></div></div>'
            f'<div class="topics" id="topics" role="group" aria-label="Konu" data-en-aria-label="Topic" hidden></div>'
            f'<div class="days" id="days" role="group" aria-label="Gün" data-en-aria-label="Day">' + '<div class="skeleton day-sk"></div>' * 7 + '</div>'
            f'<section id="feat" class="hide"><h2 class="h2"{EN("Featured")}>Öne çıkanlar</h2><div class="grid4" id="featgrid"></div></section>'
            f'<section><h2 class="h2" id="alltitle"{EN("Upcoming events")}>Yaklaşan etkinlikler</h2><div class="grid4" id="all">{skel_cards(8)}</div></section></main>')
    return shell('icap · Kampüs etkinlikleri', 'Kampüslerdeki kulüp etkinlikleri: tarih, yer ve kayıt. QR bilet kayıtla gelir.', base, site + '/', f'{site}/og/site.png',
                 body, {'root': base, 'page': 'home', 'campuses': campus_opts(campuses)}, consent, active='home', title_en='icap · Campus events', sample=sample)


def club_tile(c, base, members=None, upcoming=None):
    fg = text_on(c.get('color'))
    parts = []
    if members is not None: parts.append(f'{members:,}'.replace(',', '.') + ' üye')
    if upcoming: parts.append(f'{upcoming} yaklaşan')
    if c.get('kind') == 'crew': parts.append('Ekip')
    return (f'<a class="ctile" href="{base}k/{esc(c["slug"])}/"><span class="logo-sq" style="background:{esc(c.get("color") or "#7C3AED")};color:{fg}">{esc(c.get("short") or "")}</span>'
            f'<span class="ct"><b>{esc(c["name"])}</b><small>{esc(" · ".join(parts))}</small></span></a>')


def club_page(c, uni, base, site, consent, members, sample=False):
    fg = text_on(c.get('color'))
    where = ', '.join(x for x in ((uni or {}).get('short'), (uni or {}).get('city')) if x)
    sub = ' · '.join(x for x in (c.get('about'), where) if x)
    body = (f'<main id="app" class="site page"><div class="banner" style="background:{club_grad(c.get("color"))}"></div>'
            f'<div class="chead"><span class="logo-sq xl" style="background:{esc(c.get("color") or "#7C3AED")};color:{fg}">{esc(c.get("short") or "")}</span>'
            f'<div class="chead-t"><h1 class="h1">{esc(c["name"])}'
            + (f' <span class="pill"{EN("Official club")}>Resmî kulüp</span>' if c.get('official') else '')
            + f'</h1><p class="muted">{esc(sub)}</p></div><div class="chead-a"><div class="skeleton" style="width:150px;height:52px"></div></div></div>'
            '<div class="stats">' + '<div class="skeleton" style="height:84px;border-radius:22px"></div>' * 3 + '</div>'
            f'<div class="cbody"><div><div class="grid2">{skel_cards(2)}</div></div><aside></aside></div></main>')
    desc = (c.get('about') or c['name']) + (f' · {where}' if where else '') + (f' · {members} üye' if members else '')
    return shell(f'{c["name"]} · icap', desc, base, f'{site}/k/{c["slug"]}/', f'{site}/og/site.png', body,
                 {'root': base, 'page': 'club', 'club': {k: c.get(k) for k in ('id', 'slug', 'name', 'short', 'color', 'about', 'university', 'official', 'kind')}},
                 consent, active='clubs', sample=sample)


def campus_page(u, clubs, ev_week, base, site, consent, members, upcoming, sample=False):
    tiles = ''.join(club_tile(c, base, members.get(c['id'], 0), upcoming.get(c['id'], 0)) for c in clubs)
    city = (' · ' + u['city'].upper()) if u.get('city') else ''
    body = (f'<main id="app" class="site page"><section class="uhead"><div><p class="eyebrow"{EN("CAMPUS" + city)}>KAMPÜS{esc(city)}</p>'
            f'<h1 class="h1">{esc(u["name"])}</h1><p class="muted"{EN("Events and club pages from this campus.")}>Kampüsteki kulüplerin etkinlikleri ve kulüp sayfaları.</p></div>'
            f'<div class="ustats"><div class="ustat"><b>{len(clubs)}</b><small{EN("clubs")}>kulüp</small></div><div class="ustat"><b>{ev_week}</b><small{EN("this week")}>bu hafta</small></div></div></section>'
            f'<div class="shead"><h2 class="h2"{EN("This week")}>Bu hafta</h2><a class="more" href="{base}?u={esc(u["id"])}"{EN("See all →")}>Tümünü gör →</a></div>'
            f'<div class="grid4" id="week">{skel_cards(4)}</div>'
            f'<h2 class="h2"{EN("Clubs")}>Kulüpler</h2><div class="grid4 tiles" id="uclubs">{tiles}</div>'
            f'<div class="sks"><div><p{EN("For Student Affairs")}>SKS için</p><b{EN("Club approvals, event permits and attendance reports.")}>Kulüp onayları, etkinlik izinleri ve katılım raporları.</b></div>'
            f'<a class="btn-lime" href="{base}sks/"{EN("Open the panel")}>SKS paneline git</a></div></main>')
    desc = f'{u["name"]}: {len(clubs)} kulüp, bu hafta {ev_week} etkinlik.'
    return shell(f'{u["short"]} · Kampüs · icap', desc, base, f'{site}/u/{u["id"]}/', f'{site}/og/site.png', body,
                 {'root': base, 'page': 'campus', 'uni': u['id']}, consent, active='campus', sample=sample)


def clubs_index(clubs, base, site, consent, campuses, members, upcoming, sample=False):
    tiles = ''.join(club_tile(c, base, members.get(c['id'], 0), upcoming.get(c['id'], 0)) for c in clubs)
    body = (f'<main id="app" class="site page"><div class="dhead"><div><h1 class="h1"{EN("Clubs")}>Kulüpler</h1><p class="muted" id="sub">{len(clubs)} kulüp</p></div>'
            f'<label class="picker"><span{EN("Campus")}>Kampüs</span><select id="campus"><option value=""{EN("All")}>Tümü</option></select></label></div>'
            f'<label class="search"><span class="sr"{EN("Search")}>Ara</span><input id="q" type="search" autocomplete="off" placeholder="Kulüp ara" data-en-placeholder="Search clubs"></label>'
            f'<div class="grid4 tiles" id="list">{tiles}</div></main>')
    return shell('Kulüpler · icap', 'Kampüslerdeki öğrenci kulüpleri ve yaklaşan etkinlikleri.', base, f'{site}/k/', f'{site}/og/site.png', body,
                 {'root': base, 'page': 'clubs', 'campuses': campus_opts(campuses)}, consent, active='clubs', title_en='Clubs · icap', sample=sample)


def campuses_index(campuses, nclubs, base, site, consent, sample=False):
    tiles = ''.join(f'<a class="ctile" href="{base}u/{esc(u["id"])}/" data-us="{1 if u["id"].startswith("us-") else 0}"><span class="logo-sq" style="background:var(--tint-v);color:var(--violet-text)">{esc(u["short"][:3].upper())}</span>'
                    f'<span class="ct"><b>{esc(u["name"])}</b><small>{esc(u.get("city", ""))} · {nclubs.get(u["id"], 0)} kulüp</small></span></a>'
                    for u in sorted(campuses.values(), key=lambda u: fold(u['name'])))
    body = (f'<main id="app" class="site page"><div class="dhead"><div><h1 class="h1"{EN("Campuses")}>Kampüsler</h1>'
            f'<p class="muted"{EN("Campuses with at least one club on icap.")}>icap’te kulübü olan kampüsler.</p></div></div><div class="grid4 tiles" id="list">{tiles}</div></main>')
    return shell('Kampüsler · icap', 'icap’te kulübü olan kampüsler.', base, f'{site}/u/', f'{site}/og/site.png', body,
                 {'root': base, 'page': 'campuses'}, consent, active='campus', title_en='Campuses · icap', sample=sample)


def tickets_page(base, site, consent, sample=False):
    # Biletlerim: girişli kişinin bütün biletleri (uygulamadan ya da siteden alınmış; aynı veritabanı, aynı QR kodu).
    # Kişiye özel olduğu için arama motorlarına kapalı (noindex) ve site haritasında yok.
    body = (f'<main id="app" class="site page"><div class="dhead"><div><h1 class="h1"{EN("My tickets")}>Biletlerim</h1>'
            f'<p class="muted" id="sub"{EN("Show the QR code at the door. It updates live when it is scanned.")}>Kapıda QR kodunu göster. Okutulunca burada anında güncellenir.</p></div></div>'
            f'<div id="list"><div class="skeleton" style="height:320px"></div></div></main>')
    return shell('Biletlerim · icap', 'icap biletlerin ve QR kodların.', base, f'{site}/biletler/', f'{site}/og/site.png', body,
                 {'root': base, 'page': 'tickets'}, consent, active='tickets', extra='<meta name="robots" content="noindex">',
                 title_en='My tickets · icap', sample=sample)


def notfound_page(base, consent, page='', url='', image='', sample=False):
    # Henüz üretilmemiş /e/<id>/, /k/<kısa-ad>/, /u/<kampüs>/ linkleri buraya düşer; app.js adresten okuyup yükler.
    # page='invite': /d/?k=KOD davet sayfası (gerçek dosya; bağlantı önizlemeleri 200 görür)
    cfg = {'root': base}
    if page: cfg['page'] = page
    title, desc = ('icap · Davet', 'Bir arkadaşın seni icap’te bir buluşmaya davet etti.') if page == 'invite' else ('icap', 'Kampüs etkinlikleri')
    return shell(title, desc, base, url, image, '<main id="app" class="site page"><div class="skeleton" style="height:320px;border-radius:28px"></div></main>',
                 cfg, consent, extra=LEAFLET, sticky=True, sample=sample)


def alternates(base, site, tr_slug):
    """Arama motorları için iki dilli yasal sayfa eşleşmesi"""
    if not site: return ''
    return (f'<link rel="alternate" hreflang="tr" href="{esc(site)}/{tr_slug}/">'
            f'<link rel="alternate" hreflang="en" href="{esc(site)}/{LEGAL_EN[tr_slug]}/">')


def lang_link(base, tr_slug, en):
    """Yasal sayfalarda diğer dile düz bağlantı (seçimi de saklar)"""
    if en:
        return f'<a class="lang" href="{base}{tr_slug}/" hreflang="tr" lang="tr" onclick="try{{localStorage.setItem(\'icap-web-lang\',\'tr\')}}catch(e){{}}">Türkçe</a>'
    return f'<a class="lang" href="{base}{LEGAL_EN[tr_slug]}/" hreflang="en" lang="en" onclick="try{{localStorage.setItem(\'icap-web-lang\',\'en\')}}catch(e){{}}">English</a>'


def kvkk_page(k, base, site, en=False):
    # İngilizce sayfa ABD kullanıcıları için ek bölümleri de içerir (COPPA, CCPA ve diğer eyalet hakları): #us bağlantısıyla açılabilir
    sections = (k['sections_en'] + k.get('sections_us', [])) if en else k['sections']
    secs = ''.join((f'<h2 id="us">' if en and s is k.get('sections_us', [None])[0] else '<h2>') + f'{esc(s["h"])}</h2>' + ''.join(f'<p>{esc(p)}</p>' for p in s['p']) for s in sections)
    L = k['legal']
    top = TOP(base, lang_link(base, 'kvkk', en), home=f'{base}?lang=en' if en else '')
    if en:
        return (head('Privacy Policy · icap', k['title_en'], base, f'{site}/en/privacy/', lang='en', extra=alternates(base, site, 'kvkk'))
                + f'<div class="wrap legal">{top}<h1>Privacy Policy</h1><p class="muted">{esc(k["title_en"])} · Version {esc(L["version"])} · {esc(k.get("updated_en") or L["updated"])}</p>'
                + '<div class="box">In short: we use your data only so you can sign up for events and check in at the door. We don’t sell it or share it for advertising.</div>'
                + secs + LEGAL_FOOT(base, en=True) + '</div></body></html>')
    return (head(f'KVKK Aydınlatma Metni · icap', k['title'], base, site + '/kvkk/', extra=alternates(base, site, 'kvkk'))
            + f'<div class="wrap legal">{top}<h1>KVKK ve gizlilik</h1><p class="muted">{esc(k["title"])} · Sürüm {esc(L["version"])} · {esc(L["updated"])}</p>'
            + '<div class="box">Kısaca: verilerini yalnızca etkinliklere kaydolman ve kapıda giriş yapabilmen için kullanıyoruz. Satmıyoruz, reklam için paylaşmıyoruz.</div>'
            + secs + LEGAL_FOOT(base) + '</div></body></html>')


def LEGAL_FOOT(base, en=False, dyn=False):
    """Yasal sayfa altbilgisi, sayfanın dilindeki set. dyn: dili çalışırken seçilen sayfa (i18n.js çevirir)."""
    tr = [('', 'icap'), ('kvkk/', 'KVKK ve gizlilik'), ('kosullar/', 'Kullanım koşulları'), ('hesap-sil/', 'Hesabını sil')]
    eng = [('?lang=en', 'icap'), ('en/privacy/', 'Privacy'), ('en/terms/', 'Terms of Use'), ('en/delete-account/', 'Delete your account')]
    if dyn:
        links = [f'<a href="{base}{a}"{EN(et)}{EN_HREF(base + (eh if eh != "?lang=en" else ""))}>{esc(t)}</a>' for (a, t), (eh, et) in zip(tr, eng)]
    else:
        links = [f'<a href="{base}{a}">{esc(t)}</a>' for a, t in (eng if en else tr)]
    return '<footer>' + ' · '.join(links) + '</footer>'


def legal_page(doc, slug, base, site, en=False):
    """Kullanım koşulları ve hesap silme sayfası (web/legal.json; İngilizcesi <slug>_en). Mağazalar bu adresleri ister."""
    secs = ''.join(f'<h2>{esc(s["h"])}</h2>' + ''.join(f'<p>{esc(p)}</p>' for p in s['p']) for s in doc['sections'])
    path = LEGAL_EN[slug] if en else slug
    top = TOP(base, lang_link(base, slug, en), home=f'{base}?lang=en' if en else '')
    return (head(f'{doc["title"]} · icap', doc['intro'], base, f'{site}/{path}/', lang='en' if en else 'tr', extra=alternates(base, site, slug))
            + f'<div class="wrap legal">{top}<h1>{esc(doc["title"])}</h1><p class="muted">{"Version" if en else "Sürüm"} {esc(doc["version"])} · {esc(doc["updated"])}</p>'
            + f'<div class="box">{esc(doc["intro"])}</div>' + secs + LEGAL_FOOT(base, en=en) + '</div></body></html>')


def payment_page(base, site):
    """iyzico/Stripe'tan dönüşte gösterilir: ?durum=ok|iade|hata|iptal&e=<etkinlik>. Kart bilgisi ya da kişisel veri içermez."""
    js = ('<script>(function(){var q=new URLSearchParams(location.search),d=q.get("durum")||"hata",e=(q.get("e")||"").replace(/[^0-9a-f-]/gi,"");'
          'var en=(window.ICAP_I18N||{}).lang==="en";'
          'var M=en?{ok:["Payment received","Your ticket is ready. It will appear in the Tickets tab when you return to the app.","ok"],'
          'iade:["Payment received, but no spots left","The event filled up in the meantime; your payment will be refunded to your card. You\'re on the waitlist.","bad"],'
          'hata:["Payment couldn\'t be completed","Your card wasn\'t charged. You can return to the app and try again.","bad"],'
          'iptal:["Payment cancelled","No charge was made. Your spot isn\'t reserved until you pay.","bad"]}:'
          '{ok:["Ödemen alındı","Biletin hazır. Uygulamaya dönünce Biletler sekmesinde görünecek.","ok"],'
          'iade:["Ödemen alındı ama yer kalmadı","Bu sırada etkinlik doldu; ücretin kartına iade edilecek. Bekleme listesindesin.","bad"],'
          'hata:["Ödeme tamamlanamadı","Kartından para çekilmedi. Uygulamaya dönüp tekrar deneyebilirsin.","bad"],'
          'iptal:["Ödemeden vazgeçtin","Kartından para çekilmedi. Ödeme yapana kadar yerin ayrılmaz.","bad"]};'
          'var m=M[d]||M.hata;document.getElementById("t").textContent=m[0];document.getElementById("p").textContent=m[1];'
          'document.getElementById("box").className="box "+m[2];'
          'var a=document.getElementById("app");a.href=e?"icap://event/"+e:"icap://";'
          'var w=document.getElementById("web");if(e){w.href=w.getAttribute("href")+"e/"+e+"/";}else{w.style.display="none";}'
          '})();</script>')
    return (head('Ödeme · icap', 'icap ödeme sonucu', base, f'{site}/odeme/', title_en='Payment · icap')
            + f'<div class="wrap legal">{TOP(base)}<div id="box" class="box"><h1 id="t">Ödeme</h1><p id="p"></p></div>'
            + f'<p><a id="app" class="btn" href="icap://"{EN("Back to the app")}>Uygulamaya dön</a></p>'
            + f'<p class="muted"><a id="web" href="{base}"{EN("Open the event on the web")}>Etkinliği web\'de aç</a></p>'
            + LEGAL_FOOT(base, dyn=True) + '</div>' + I18N(base) + js + '</body></html>')


def site_image(path):
    from PIL import Image, ImageDraw, ImageFont
    og_image({'title': 'Kampüste bu hafta ne var?', 'category': 'Teknoloji', 'starts_at': datetime.now(TR).isoformat(),
              'place': 'Kulüp etkinliklerine tek dokunuşla katıl', 'price': 0, 'clubs': {'name': 'Kulüp etkinlikleri'}}, path)


def fetch_in(path, col, ids, size=100):
    """in.(…) sorgusunu parçalara bölerek çeker (adres uzunluğu ve 1000 satır sınırı)"""
    rows = []
    for i in range(0, len(ids), size):
        rows += fetch(f'{path}&{col}=in.({",".join(ids[i:i + size])})')
    return rows


def parse_ts(iso):
    return datetime.fromisoformat(iso.replace('Z', '+00:00'))


def ended(ev, now):
    """app.js ended() ile aynı: bitiş saati varsa ona kadar, yoksa başlangıçtan 6 saat sonrasına kadar güncel"""
    if ev.get('ends_at'): return parse_ts(ev['ends_at']) < now
    return parse_ts(ev['starts_at']) < now - timedelta(hours=6)


SAFE_SLUG = __import__('re').compile(r'^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$')


def sitemap(site, paths):
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    urls = ''.join(f'<url><loc>{esc(site + "/" + p)}</loc><lastmod>{today}</lastmod></url>' for p in paths)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='dist'); ap.add_argument('--base', default='/')
    ap.add_argument('--site', default=''); ap.add_argument('--sample', action='store_true')
    ap.add_argument('--cname', default='', help='GitHub Pages özel alan adı (ör. icap.club): çıktıya CNAME dosyası yazılır')
    a = ap.parse_args()
    base = a.base if a.base.endswith('/') else a.base + '/'
    if not base.startswith('/'): base = '/' + base
    site = (a.site or '').rstrip('/')
    out = a.out
    if os.path.exists(out): shutil.rmtree(out)
    shutil.copytree(os.path.join(HERE, 'site'), out)
    os.makedirs(os.path.join(out, 'og'), exist_ok=True)
    k = json.load(open(os.path.join(HERE, 'kvkk.json'), encoding='utf-8'))
    consent = (k['consent'], k['consent_en'])  # kayıt formundaki açık rıza metni (TR, EN)
    now = datetime.now(timezone.utc)
    sm = a.sample

    if a.sample:
        events, going, clubs, members, extra = sample()
        # Tarayıcıdaki örnek veri katmanı (app.js sampleClient): sayfalar ağ olmadan da dolu görünür
        stats = [{'event_id': e['id'], 'going': going[e['id']]} for e in events]
        data = {'events': [{k_: v for k_, v in e.items() if k_ != 'clubs'} for e in events], 'clubs': clubs, 'event_stats': stats,
                'club_stats': [{'club_id': c, 'members': m} for c, m in members.items()], **extra}
        open(os.path.join(out, 'sample.js'), 'w', encoding='utf-8').write('window.ICAP_SAMPLE=' + json.dumps(data, ensure_ascii=False) + ';')
    else:
        # Bitiş saati olan uzun etkinlikler (en fazla 14 gün) başladıktan sonra da güncel kalır
        since = (now - timedelta(days=14)).strftime('%Y-%m-%dT%H:%M:%SZ')
        events = fetch(f'events?select=id,title,place,starts_at,ends_at,price,capacity,category,about,approval_required,cover_url,kind,host_name,venue_type,tz,university,club_id,'
                       # "!events_club_id_fkey": etkinliğin kendi kulübü. 035'teki ortak kulüp tablosu ikinci bir bağ
                       # eklediği için bağ adı yazılmazsa sunucu sorguyu "birden çok seçenek" (300) diye reddeder.
                       f'clubs!events_club_id_fkey(id,slug,name,short,color,university)&starts_at=gte.{since}&order=starts_at&limit=500')
        # Katılımcı sayıları yalnızca bu etkinlikler için (tüm görünüm 1000 satır sınırına takılıyordu)
        going = {r['event_id']: r['going'] for r in fetch_in('event_stats?select=event_id,going', 'event_id', [e['id'] for e in events])}
        # Kulübü görünmeyen (reddedilmiş) etkinliklerin sayfası üretilmez; buluşmalar açanın adıyla gösterilir
        events = [e for e in events if e.get('clubs') or e.get('kind') == 'meetup']
        for e in events:
            if not e.get('clubs'): e['clubs'] = {'name': e.get('host_name') or 'Bir öğrenci', 'short': '', 'color': '#7C3AED', 'university': ''}
        # Etkin kulüpler (RLS: anonim yalnızca 'active' olanları görür) ve üye sayıları
        clubs = fetch('clubs?select=id,slug,name,short,color,about,university,official,kind&status=eq.active&order=name&limit=5000')
        members = {r['club_id']: r['members'] for r in fetch_in('club_stats?select=club_id,members', 'club_id', [c['id'] for c in clubs])}
    clubs = [c for c in clubs if c.get('kind', 'club') in ('club', 'crew') and SAFE_SLUG.match(c.get('slug') or '')]

    # Kampüs = etkin kulübü olan üniversite. Kulübün 'university' alanı kimlik ya da kısaltma olabilir.
    campuses, by_uni = {}, {}
    for c in clubs:
        u = find_uni(c.get('university'))
        c['_uni'] = u['id'] if u else ''
        if u: campuses[u['id']] = u; by_uni.setdefault(u['id'], []).append(c)
    upcoming, week = {}, {}
    for e in events:
        if e.get('kind') == 'meetup' or ended(e, now): continue
        cid_ = (e.get('clubs') or {}).get('id') or e.get('club_id')
        if cid_: upcoming[cid_] = upcoming.get(cid_, 0) + 1
        u = find_uni(e.get('university')) or find_uni((e.get('clubs') or {}).get('university'))
        if u and parse_ts(e['starts_at']) < now + timedelta(days=7): week[u['id']] = week.get(u['id'], 0) + 1

    def page(rel, html_):
        d = os.path.join(out, *[p for p in rel.split('/') if p])
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(html_)

    for ev in events:
        page(f'e/{ev["id"]}', event_page(ev, going.get(ev['id'], 0), base, site, consent, sm))
        og_image(ev, os.path.join(out, 'og', f'{ev["id"]}.png'))
    site_image(os.path.join(out, 'og', 'site.png'))
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(index_page(base, site, consent, campuses, sm))
    open(os.path.join(out, '404.html'), 'w', encoding='utf-8').write(notfound_page(base, consent, sample=sm))
    # Davet linki /d/?k=KOD: gerçek sayfa (önizleme botları 404 yerine 200 alır); davet mantığı app.js'de
    page('d', notfound_page(base, consent, 'invite', f'{site}/d/' if site else '', f'{site}/og/site.png' if site else '', sm))
    # Biletlerim (/biletler/): uygulamayla aynı biletler ve QR kodları; girişli kişiye özel
    page('biletler', tickets_page(base, site, consent, sm))
    # Kulüp sayfaları (/k/<kısa-ad>/), kulüp listesi (/k/), kampüs sayfaları (/u/<kimlik>/) ve listesi (/u/)
    for c in clubs:
        page(f'k/{c["slug"]}', club_page(c, campuses.get(c['_uni']), base, site, consent, members.get(c['id'], 0), sm))
    page('k', clubs_index(clubs, base, site, consent, campuses, members, upcoming, sm))
    for uid, u in campuses.items():
        page(f'u/{uid}', campus_page(u, by_uni[uid], week.get(uid, 0), base, site, consent, members, upcoming, sm))
    page('u', campuses_index(campuses, {k_: len(v) for k_, v in by_uni.items()}, base, site, consent, sm))

    # Yasal sayfalar: Türkçe (/kvkk/, /kosullar/, /hesap-sil/) ve İngilizce (/en/privacy/, /en/terms/, /en/delete-account/)
    page('kvkk', kvkk_page(k, base, site))
    page(LEGAL_EN['kvkk'], kvkk_page(k, base, site, en=True))
    legal = json.load(open(os.path.join(HERE, 'legal.json'), encoding='utf-8'))
    for slug in ('kosullar', 'hesap-sil'):
        page(slug, legal_page(legal[slug], slug, base, site))
        page(LEGAL_EN[slug], legal_page(legal[slug + '_en'], slug, base, site, en=True))
    page('odeme', payment_page(base, site))
    # Üniversite listesi: site sayfaları (unis.js) ve yönetim/SKS panelleri (admin/unis.js) ortak okur
    unis_js = 'window.ICAP_UNIS=' + json.dumps(UNIS, ensure_ascii=False, separators=(',', ':')) + ';'
    for f in ('unis.js', os.path.join('admin', 'unis.js')):
        open(os.path.join(out, f), 'w', encoding='utf-8').write(unis_js)
    open(os.path.join(out, '.nojekyll'), 'w').close()

    # Alan adı hazırlığı: site haritası, robots.txt ve (verilirse) GitHub Pages CNAME dosyası
    if site:
        paths = ([''] + [f'e/{e["id"]}/' for e in events if not ended(e, now)] + ['k/'] + [f'k/{c["slug"]}/' for c in clubs]
                 + ['u/'] + [f'u/{u}/' for u in campuses] + ['kvkk/', 'kosullar/', 'hesap-sil/', 'en/privacy/', 'en/terms/', 'en/delete-account/'])
        open(os.path.join(out, 'sitemap.xml'), 'w', encoding='utf-8').write(sitemap(site, paths))
        open(os.path.join(out, 'robots.txt'), 'w', encoding='utf-8').write(
            f'User-agent: *\nDisallow: {base}admin/\nDisallow: {base}hesap/\nDisallow: {base}odeme/\n\nSitemap: {site}/sitemap.xml\n')
    else:
        print('not: --site verilmedi, sitemap.xml ve robots.txt üretilmedi')
    if a.cname:
        cname = a.cname.strip().lower().removeprefix('https://').removeprefix('http://').strip('/')
        open(os.path.join(out, 'CNAME'), 'w', encoding='utf-8').write(cname + '\n')
    print(f'{len(events)} etkinlik, {len(clubs)} kulüp, {len(campuses)} kampüs sayfası üretildi → {out}')


if __name__ == '__main__':
    sys.exit(main())
