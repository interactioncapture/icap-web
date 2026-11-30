# icap · web sitesi

Uygulaması olmayan öğrencinin kampüs etkinliklerini görüp **kaydolabildiği ve QR biletini alabildiği** sayfalar.

- `/` — Keşfet: kampüs seçimi, arama, kategori, 7 günlük şerit, öne çıkanlar ve etkinlik ızgarası
- `/e/<etkinlik-id>/` — etkinlik sayfası (Open Graph önizleme + 1200×630 kapak görseli)
- `/k/` ve `/k/<kısa-ad>/` — kulüp listesi ve kulüp sayfaları
- `/u/` ve `/u/<üniversite-id>/` — kampüs listesi ve kampüs sayfaları (etkin kulübü olan üniversiteler)
- `/d/?k=KOD` — buluşma davet linki
- `/kvkk/`, `/kosullar/`, `/hesap-sil/` (+ `/en/...`), `/odeme/`, `/hesap/`, `/sks/`, `/rozet/`, `/sertifika/`, `/admin/`

## Siteyi nereden düzenliyorum

**Etkinlik, kulüp, kampüs içeriğini sitede düzenlemiyorsun.** Uygulamada etkinliği açıp düzenliyorsun, site kendini
yeniden üretiyor: Supabase bir sinyal gönderiyor (migration 022), sayfalar birkaç dakika içinde güncelleniyor.
Geçmiş etkinlikler listeden kendiliğinden düşüyor.

**Sitenin kendisini** (tasarım, metinler, sayfa yapısı) bu depodaki `web/` klasöründen düzenliyorsun:

| Ne değiştirmek istiyorsun | Dosya |
|---|---|
| Renk, yazı boyutu, yerleşim | `web/site/style.css` |
| Sayfadaki davranış (arama, filtre, kayıt akışı) | `web/site/app.js` |
| Sayfa yapısı, başlıklar, önizleme görselinin çizimi | `web/build.py` |
| KVKK ve kullanım koşulları metinleri (uygulamayla ortak) | `web/kvkk.json`, `web/legal.json` |
| Üniversite listesi | `web/universities.json` |
| Önbellek ve `noindex` kuralları (yalnızca Cloudflare) | `web/site/_headers` |

main'e gönderdiğin an `web-sync.yml` bu klasörü `icap-web` deposuna kopyalıyor, oradaki iş akışı da siteyi üretip
yayınlıyor. Yani tek yapman gereken bu depoda değişiklik yapmak.

> **`icap-web` deposunda elle değişiklik yapma.** Orası bir ayna: her eşitlemede `rsync --delete` ile buradaki
> `web/` klasörünün birebir kopyası haline geliyor, oraya elle eklediğin dosya bir sonraki gönderimde siliniyor.

Statik site; veriler tarayıcıda Supabase'den okunur, yetkiyi RLS kuralları korur.
`build.py` sayfaları, önizleme görsellerini, `sitemap.xml` ve `robots.txt`'yi üretir.
Henüz üretilmemiş etkinlik/kulüp/kampüs adresleri `404.html` üzerinden tarayıcıda yüklenir.

Bütün iç adresler `--base`'den gelir; alan adına geçerken yalnızca komut değişir:

    python3 build.py --out dist --base /icap-web/ --site https://interactioncapture.github.io/icap-web
    python3 build.py --out dist --base / --site https://icapp.net            # Cloudflare Pages (özel alan adı panelden)
    python3 build.py --out dist --base / --site https://icapp.net --cname icapp.net   # GitHub Pages özel alan adı

Yerel deneme (ağ olmadan, örnek veriyle): `python3 -B build.py --out dist --sample --site http://127.0.0.1:8090`
ve `python3 -B -m http.server 8090 --directory dist`. Türkiye dışı saat diliminde Türk etkinlikleri için adrese `?region=tr` ekle.

Yazı tipi: Plus Jakarta Sans (Google Fonts; önizleme görselleri için Inter Display yedeği, SIL Open Font License 1.1).
