# icap · web sitesi

Uygulaması olmayan öğrencinin kampüs etkinliklerini görüp **kaydolabildiği ve QR biletini alabildiği** sayfalar.

- `/` — Keşfet: kampüs seçimi, arama, kategori, 7 günlük şerit, öne çıkanlar ve etkinlik ızgarası
- `/e/<etkinlik-id>/` — etkinlik sayfası (Open Graph önizleme + 1200×630 kapak görseli)
- `/k/` ve `/k/<kısa-ad>/` — kulüp listesi ve kulüp sayfaları
- `/u/` ve `/u/<üniversite-id>/` — kampüs listesi ve kampüs sayfaları (etkin kulübü olan üniversiteler)
- `/d/?k=KOD` — buluşma davet linki
- `/kvkk/`, `/kosullar/`, `/hesap-sil/` (+ `/en/...`), `/odeme/`, `/hesap/`, `/sks/`, `/rozet/`, `/sertifika/`, `/admin/`

Statik site; veriler tarayıcıda Supabase'den okunur, yetkiyi RLS kuralları korur.
`build.py` sayfaları, önizleme görsellerini, `sitemap.xml` ve `robots.txt`'yi üretir.
Henüz üretilmemiş etkinlik/kulüp/kampüs adresleri `404.html` üzerinden tarayıcıda yüklenir.

Bütün iç adresler `--base`'den gelir; alan adına geçerken yalnızca komut değişir:

    python3 build.py --out dist --base /icap-web/ --site https://interactioncapture.github.io/icap-web
    python3 build.py --out dist --base / --site https://icap.club --cname icap.club

Yerel deneme (ağ olmadan, örnek veriyle): `python3 -B build.py --out dist --sample --site http://127.0.0.1:8090`
ve `python3 -B -m http.server 8090 --directory dist`. Türkiye dışı saat diliminde Türk etkinlikleri için adrese `?region=tr` ekle.

Yazı tipi: Plus Jakarta Sans (Google Fonts; önizleme görselleri için Inter Display yedeği, SIL Open Font License 1.1).
