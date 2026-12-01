/* icap web — keşfet, etkinlik, kulüp ve kampüs sayfaları. Uygulaması olmayan öğrenci de etkinliği görür, kaydolur, QR biletini alır.
   Sayfayı build.py üretir (window.ICAP: root, page, …); veriler tarayıcıda Supabase'den okunur, yetkiyi RLS korur.
   Bütün iç adresler ROOT'tan (build --base) türetilir: alan adına geçişte bu dosyada değişiklik gerekmez. */
(function () {
  'use strict';
  var CFG = window.ICAP || {};
  var ROOT = CFG.root || './';
  var URL_ = 'https://jjbhkvkrxcqxphocvzir.supabase.co';
  var KEY = 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp';
  // --sample üretiminde (sample.js) ağ yerine örnek veri okunur
  var sb = window.ICAP_SAMPLE ? sampleClient(window.ICAP_SAMPLE)
    : window.supabase && window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'icap-web-auth' } });
  var $app = document.getElementById('app');
  var $sticky = document.getElementById('sticky');

  // ------------------------------------------------------------------ Dil (i18n.js seçer: ?lang → kayıtlı seçim → tarayıcı dili)
  // Etkinlik başlığı, açıklaması, yer ve kulüp adları kullanıcı içeriğidir: çevrilmez.
  var I18N = window.ICAP_I18N || { lang: 'tr' };
  function isEn() { return I18N.lang === 'en'; }
  function LOC() { return isEn() ? 'en-US' : 'tr-TR'; }
  var D = {
    '{t} afişi': '{t} poster',
    'Bir öğrenci': 'A student',
    'Bir arkadaşın': 'A friend',
    'Bilet hazır': 'Ticket ready', 'Giriş yapıldı': 'Checked in', 'Onay bekleniyor': 'Awaiting approval', 'Bekleme listesinde': 'On the waitlist',
    'Kulüp kaydını onayladığında QR biletin burada görünecek. Bu sayfayı kaydet ya da sonra tekrar aç.': 'Your QR ticket will appear here once the club approves your sign-up. Bookmark this page or open it again later.',
    'Etkinlik dolu; bekleme listesindesin. Yer açılırsa biletin burada görünecek.': 'The event is full; you’re on the waitlist. If a spot opens up, your ticket will appear here.',
    'İCAP BİLETİ': 'ICAP TICKET',
    'Kapıda bu QR kodu göster. Ekran görüntüsü de olur.': 'Show this QR code at the door. A screenshot works too.',
    'Hesap aç, yerini ayır': 'Create an account, save your spot',
    'Giriş yap': 'Log in',
    '30 saniye sürer. Aynı hesapla icap uygulamasına da girersin.': 'Takes 30 seconds. You can use the same account in the icap app.',
    'icap hesabınla giriş yap.': 'Log in with your icap account.',
    'Yeni hesap': 'New account',
    'Ad Soyad': 'Full name',
    'Üniversiten (isteğe bağlı)': 'Your university (optional)', 'Okulun ya da kurumun (isteğe bağlı)': 'Your school or organization (optional)',
    'adıyla ekle': 'add as new', 'Listede yoksa kendi okulunu ya da kurumunu yaz': 'Not listed? Type your school or organization',
    'Bölüm (ör. Bilgisayar Müh.)': 'Department (e.g. Computer Eng.)',
    'E-posta': 'Email',
    'Şifre (en az 6 karakter)': 'Password (at least 6 characters)',
    'Şifre': 'Password',
    'Aydınlatma Metni': 'Privacy Notice',
    'Hesap aç ve katıl': 'Create account & join',
    'Giriş yap ve katıl': 'Log in & join',
    'Şifremi unuttum': 'Forgot password',
    'Devlet': 'State', 'Vakıf': 'Foundation', 'KKTC': 'TRNC', 'Meslek YO': 'Vocational school',
    '{p} · katıl': 'Join on {p}', 'Toplantıya': 'the meeting',
    'Organizatör bağlantıyı henüz eklemedi': "The organizer hasn't added the link yet",
    'Kaydın kesinleşince katılım bağlantısı burada açılır': 'The join link appears here once your sign-up is confirmed',
    'Kaydolunca katılım bağlantısı burada açılır': 'Sign up and the join link will appear here',
    'Tarih': 'Date', 'Yer': 'Location', 'Yol tarifi al': 'Get directions', 'Takvime ekle': 'Add to calendar',
    'Etkinlik sona erdi': 'This event has ended',
    '{n} kişi katıldı': '{n} people attended',
    '{n} kişi geliyor': '{n} people going',
    'Yeni açıldı, ilk gelenlerden ol': 'Just opened. Be one of the first!',
    'Dolu': 'Full', '{n} yer kaldı': '{n} spots left',
    'Kampüs dışı': 'Off campus', 'Kampüste': 'On campus', 'SKS onaylı': 'Approved by Student Affairs', 'Resmî kulüp': 'Official club', 'Ekip': 'Crew', 'Buluşma': 'Meetup',
    'Yemekte': 'Over a meal', 'İkram var': 'Free food', 'Online': 'Online', 'Kayıtlar kulüp onayıyla kesinleşir': 'Sign-ups are confirmed once the club approves',
    'Sona erdi': 'Ended', 'Arkadaşına gönder': 'Send to a friend',
    'Bekleme listesine gir': 'Join the waitlist', 'Katılım iste': 'Request to join', 'Katıl': 'Join',
    'Fiyat': 'Price', 'Ücretsiz': 'Free', 'Kayıt': 'Registration', 'Paylaş': 'Share', 'Bağlantı kopyalandı': 'Link copied',
    'Kayıt olunca QR biletin hemen gelir; kapıda okutursun.': 'Your QR ticket arrives as soon as you sign up; scan it at the door.',
    'Ücret kapıda ödenir. QR biletin kayıtla hemen gelir.': 'You pay at the door. Your QR ticket arrives as soon as you sign up.',
    'Kaydın kulüp onaylayınca kesinleşir; QR biletin o zaman gelir.': 'Your sign-up is confirmed when the club approves it; your QR ticket arrives then.',
    'Etkinlik dolu. Bekleme listesine girersen yer açılınca biletin gelir.': 'The event is full. Join the waitlist and your ticket arrives if a spot opens up.',
    'icap\'te yerini ayır 👉 ': 'Save your spot on icap 👉 ',
    'Adını ve soyadını yaz.': 'Enter your first and last name.',
    'Geçerli bir e-posta adresi gir.': 'Enter a valid email address.',
    'Şifre en az 6 karakter olmalı.': 'Password must be at least 6 characters.',
    'Devam etmek için Aydınlatma Metni onayını işaretle.': 'To continue, tick the Privacy Notice consent box.',
    'E-postanı doğrulaman gerekiyor. Gelen kutunu kontrol et.': 'You need to verify your email. Check your inbox.',
    'Önce e-posta adresini yaz, sıfırlama bağlantısını oraya gönderelim.': 'Enter your email address first so we can send the reset link there.',
    'Bu e-postayla bir hesap varsa şifre sıfırlama bağlantısı gönderdik. Gelen kutunu kontrol et.': 'If an account exists for this email, we’ve sent a password reset link. Check your inbox.',
    'Bu etkinliğin biletini icap uygulamasından alabilirsin: etkinliği uygulamada aç ve "Öde ve katıl"a dokun.': 'You can get a ticket for this event in the icap app: open the event in the app and tap “Pay & join”.',
    'E-posta veya şifre hatalı.': 'Incorrect email or password.',
    'Bu e-posta ile zaten bir hesap var. “Giriş yap” sekmesini kullan.': 'An account with this email already exists. Use the “Log in” tab.',
    'Bağlantı hatası. İnternetini kontrol et.': 'Connection error. Check your internet connection.',
    'Çok sık denedin. Bir dakika bekleyip tekrar dene.': 'Too many attempts. Wait a minute and try again.',
    // Sunucudan gelen bilinen hata metinleri (register_event)
    'Bu etkinlik sona erdi': 'This event has ended',
    'Etkinlik bulunamadı': 'Event not found',
    'Önce giriş yap': 'Please log in first',
    'Sayfa yüklenemedi. Bağlantını kontrol edip yenile.': 'The page couldn’t load. Check your connection and refresh.',
    'Etkinlik yüklenemedi. Bağlantını kontrol edip sayfayı yenile.': 'The event couldn’t load. Check your connection and refresh the page.',
    'Etkinlik kaldırılmış ya da link hatalı olabilir.': 'The event may have been removed, or the link may be wrong.',
    'Yaklaşan etkinlikler': 'Upcoming events',
    'Şu an yaklaşan etkinlik yok.': 'No upcoming events right now.',
    'Davet kodu bulunamadı ya da buluşma sona erdi.': 'Invite code not found, or the meetup has ended.',
    '{who} seni davet etti': '{who} invited you',
    'Katılmak için icap uygulamasında <b>Bildirimler → Davet kodun mu var?</b> kısmına bu kodu gir:': 'To join, enter this code in the icap app under <b>Notifications → Got an invite code?</b>:',
    // Üst bar, hesap
    'Hesabım': 'My account', 'Kapat': 'Close', 'Çıkış yap': 'Log out', 'Hesabını sil': 'Delete your account',
    'Biletlerim': 'My tickets', 'Bilet hazır': 'Ticket ready', 'Giriş yapıldı': 'Checked in', 'Onay bekleniyor': 'Awaiting approval', 'Bekleme listesinde': 'On the waitlist',
    'Biletlerini görmek için giriş yap': 'Log in to see your tickets',
    'Uygulamadan ya da siteden aldığın bütün biletler burada; aynı hesapla giriş yap.': 'Every ticket you got in the app or on the site is here; log in with the same account.',
    'Henüz biletin yok': 'No tickets yet', 'Bir etkinliğe katıldığında QR biletin burada görünür.': 'When you join an event, your QR ticket shows up here.',
    'Etkinlik keşfet': 'Discover events', 'Vazgeç': 'Keep it', 'İptal et': 'Cancel', 'Geçmiş biletler ({n})': 'Past tickets ({n})', 'Etkinliğe git': 'Open event', 'Kaydımı iptal et': 'Cancel my sign-up',
    'Kaydın iptal edilsin mi? Yerin başkasına açılır.': 'Cancel your sign-up? Your spot opens up for someone else.',
    'Kapıda okutuldu · içeridesin': 'Scanned at the door · you’re in', 'Biletler yüklenemedi. Bağlantını kontrol edip sayfayı yenile.': 'Couldn’t load tickets. Check your connection and refresh.',
    'Kapıda bu QR kodu göster. Ekran parlaklığını artırırsan daha hızlı okunur.': 'Show this QR code at the door. Turning up screen brightness makes it scan faster.',
    'Bu tarayıcıda icap hesabınla giriş yaptın.': 'You’re logged in to your icap account in this browser.',
    'Giriş yap, üye ol': 'Log in to join the club', 'Hesap aç, üye ol': 'Create an account to join the club', 'Hesap aç ve üye ol': 'Create account & join club', 'Giriş yap ve üye ol': 'Log in & join club',
    'Kulübe üye olmak için icap hesabınla giriş yap ya da hesap aç.': 'Log in with your icap account or create one to join the club.',
    'Hesap aç': 'Create account', 'Hesap aç ve giriş yap': 'Create account',
    // Düzenleyen, ekip, katılımcılar
    'Düzenleyen': 'Organizer', 'Düzenleyenler': 'Hosts', 'Destekleyenler': 'Supporters', 'Ortak düzenleyen': 'Co-host', 'Etkinlik ekibi': 'Event team',
    '{n} üye': '{n} members', '{a} ve {b} geliyor': '{a} and {b} are going', '{a} geliyor': '{a} is going', '{a}, {b} ve {n} kişi daha geliyor': '{a}, {b} and {n} more are going',
    '{a} ve {n} kişi daha geliyor': '{a} and {n} more are going', '{n} kişi geliyor ': '{n} people going',
    'Üye ol': 'Join club', 'Üyesin': 'Member', 'Yöneticisin': 'You’re an admin', 'Kulüp üyeliğinden ayrılmak istiyor musun?': 'Leave this club?',
    'Hakkında': 'About', 'Program': 'Schedule', 'Harita': 'Map', 'Kulüp sayfası': 'Club page',
    // Keşfet
    'Tümü': 'All', 'Hepsi': 'All', '{n} etkinlik': '{n} events', '{n} yaklaşan etkinlik': '{n} upcoming events', '{n} kulüp': '{n} clubs',
    'Öne çıkanlar': 'Featured', 'Bu filtrede etkinlik yok.': 'No events match these filters.', 'Tüm kampüsler': 'All campuses',
    '{d} etkinlikleri': 'Events on {d}', 'Aramaya uyan etkinlik yok.': 'No events match your search.',
    // Kulüp
    'üye': 'members', 'yaklaşan etkinlik': 'upcoming events', 'geçmiş etkinlik': 'past events', 'sponsor': 'sponsors',
    'Yaklaşan': 'Upcoming', 'Geçmiş': 'Past', 'Duyurular': 'Announcements', 'Sponsorlar': 'Sponsors',
    'Yaklaşan etkinlik yok.': 'No upcoming events.', 'Geçmiş etkinlik yok.': 'No past events.', 'Kulüp bulunamadı': 'Club not found',
    'Kulüp kaldırılmış ya da link hatalı olabilir.': 'The club may have been removed, or the link may be wrong.',
    '{n} kişi': '{n} people', 'Instagram': 'Instagram', 'LinkedIn': 'LinkedIn', 'Web sitesi': 'Website',
    // Kampüs
    'Bu hafta etkinlik yok.': 'No events this week.', 'Kampüs bulunamadı': 'Campus not found', 'yaklaşan': 'upcoming', 'Kulüp ara': 'Search clubs',
    'Bu kampüste henüz kulüp yok.': 'No clubs on this campus yet.', 'Aramaya uyan kulüp yok.': 'No clubs match your search.',
    'KAMPÜS': 'CAMPUS', 'Kampüsteki kulüplerin etkinlikleri ve kulüp sayfaları.': 'Events and club pages from this campus.', 'kulüp': 'clubs', 'bu hafta': 'this week',
    'Bu hafta': 'This week', 'Tümünü gör →': 'See all →', 'Kulüpler': 'Clubs', 'SKS için': 'For Student Affairs',
    'Kulüp onayları, etkinlik izinleri ve katılım raporları.': 'Club approvals, event permits and attendance reports.', 'SKS paneline git': 'Open the panel',
    'Sayfa bulunamadı': 'Page not found', 'Şu an listelenecek kampüs yok.': 'No campuses to list right now.',
  };
  // T('Türkçe metin', {n: 3}) → dil İngilizceyse karşılığı; {ad} yer tutucuları düz metinle doldurulur (HTML'e giderken esc gerekir)
  function T(s, v) {
    var r = (isEn() && D[s]) || s;
    return v ? r.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? String(v[k]) : m; }) : r;
  }
  function N(n) { return Number(n || 0).toLocaleString(LOC()); }

  var GRAD = {
    Teknoloji: ['#4338CA', '#06B6D4'], 'Müzik': ['#DB2777', '#A855F7'], Spor: ['#A3E635', '#FACC15'], Kariyer: ['#C2410C', '#F59E0B'], Sanat: ['#A21CAF', '#FB7185'], 'Doğa': ['#15803D', '#84CC16'], Bilim: ['#1D4ED8', '#38BDF8'], 'Gönüllülük': ['#E11D48', '#F472B6'], 'Gezi': ['#0891B2', '#2DD4BF'], 'Oyun': ['#7C3AED', '#D946EF'], 'Sahne': ['#DC2626', '#F97316'], 'Söyleşi': ['#0F766E', '#10B981'], 'Maneviyat': ['#3730A3', '#FBBF24'], Sinema: ['#1F2937', '#F59E0B']
  };
  var CAT_EN = { Teknoloji: 'Tech', 'Müzik': 'Music', Spor: 'Sports', Kariyer: 'Career', Sanat: 'Art', Sahne: 'Stage', 'Söyleşi': 'Talks', 'Gönüllülük': 'Volunteering', 'Doğa': 'Nature', Bilim: 'Science', Gezi: 'Trips', Oyun: 'Games', Maneviyat: 'Spirituality', Sinema: 'Film' };
  function catName(c) { return isEn() ? (CAT_EN[c] || c) : c; }
  // Konu sırası (eşit sayıda etkinlikte): uygulamadaki src/data/topics.ts ile aynı (tests/topics.test.ts denetler)
  var INTENTS = [
    {k: 'learn', t: 'Öğren', cats: ['Teknoloji', 'Bilim', 'Söyleşi', 'Kariyer']},
    {k: 'watch', t: 'Dinle, izle', cats: ['Müzik', 'Sinema', 'Sahne', 'Sanat']},
    {k: 'move', t: 'Hareket et', cats: ['Spor', 'Doğa', 'Gezi']},
    {k: 'give', t: 'Katkı ver', cats: ['Gönüllülük']},
    {k: 'play', t: 'Oyna', cats: ['Oyun']},
    {k: 'calm', t: 'Sakinleş', cats: ['Maneviyat']}
  ];
  var TOPICS = INTENTS.reduce(function (a, i) { return a.concat(i.cats); }, []);
  // Konu fotoğraflarının dosya adları (img/konu/*.jpg; uygulamadaki assets/konu ile aynı) ve sitenin kök adresi (app.js'in yanı)
  var SLUG = { Teknoloji: 'teknoloji', Bilim: 'bilim', 'Söyleşi': 'soylesi', Kariyer: 'kariyer', 'Müzik': 'muzik', Sahne: 'sahne', Sanat: 'sanat', Spor: 'spor', 'Doğa': 'doga', Gezi: 'gezi', 'Gönüllülük': 'gonulluluk', Oyun: 'oyun', Maneviyat: 'maneviyat', Sinema: 'sinema' };
  var ASSET = ((document.currentScript && document.currentScript.src) || '').replace(/app\.js(\?.*)?$/, '');
  var DARK = { Spor: true };
  // Online platform adları (030; bağlantının kendisi yalnızca kaydı kesinleşene ayrı tablodan gelir)
  var PLAT = { zoom: 'Zoom', meet: 'Google Meet', teams: 'Microsoft Teams', youtube: 'YouTube', twitch: 'Twitch', discord: 'Discord', webex: 'Webex', other: 'Online' };
  var SV = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var ICON = {
    video: SV + '<rect x="2" y="6" width="14" height="12" rx="3"/><path d="M16 10l6-3v10l-6-3z"/></svg>',
    cal: SV + '<rect x="3" y="4" width="18" height="18" rx="4"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    pin: SV + '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    user: SV + '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    school: SV + '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/></svg>',
    mail: SV + '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/></svg>',
    lock: SV + '<rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    share: SV + '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    check: SV + '<path d="M5 12l5 5 9-10"/></svg>',
    ig: SV + '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>',
    li: SV + '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/></svg>',
    web: SV + '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>',
    x: SV + '<path d="M6 6l12 12M18 6L6 18"/></svg>',
    search: SV + '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
    wa: '<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
  };

  // CSS içine giden değerler: yalnızca https görsel adresi ve hex renk (stil enjeksiyonuna kapalı)
  function cssUrl(u) { u = String(u || ''); if (!/^https:\/\//.test(u)) return ''; try { u = encodeURI(decodeURI(u)); } catch (e) { return ''; } return u.replace(/['"()\\\s]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }); }
  function cssColor(c, d) { return /^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : d; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function grad(cat) { var g = GRAD[cat] || GRAD.Teknoloji; return 'linear-gradient(135deg,' + g.join(',') + ')'; }
  function clubGrad(color) { return 'linear-gradient(120deg,#15111F 0%,#5B21B6 45%,' + cssColor(color, '#7C3AED') + ' 100%)'; }
  // Kulüp renginin üstünde okunur yazı (açık renkte koyu yazı) — build.py text_on ile aynı
  function textOn(c) {
    c = cssColor(c, '#7C3AED'); if (c.length !== 7) return '#fff';
    var r = parseInt(c.substr(1, 2), 16), g = parseInt(c.substr(3, 2), 16), b = parseInt(c.substr(5, 2), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#15111F' : '#fff';
  }
  function initials(name) { return String(name || '').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toLocaleUpperCase('tr-TR'); }
  function safeHttps(u) { return /^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) ? String(u) : ''; }
  // Etkinlik saati kendi kampüsünün saat dilimiyle (ABD'de eyaletin saati) gösterilir
  var ABBR = { 'America/New_York': 'ET', 'America/Chicago': 'CT', 'America/Denver': 'MT', 'America/Phoenix': 'MT', 'America/Los_Angeles': 'PT', 'America/Anchorage': 'AKT', 'Pacific/Honolulu': 'HT' };
  function TZo(tz) { return { timeZone: tz || 'Europe/Istanbul' }; }
  function fmtDate(iso, tz) {
    var d = new Date(iso);
    var wd = d.toLocaleDateString(LOC(), Object.assign({ weekday: 'long' }, TZo(tz)));
    var dm = d.toLocaleDateString(LOC(), Object.assign({ day: 'numeric', month: 'long' }, TZo(tz)));
    return wd + ', ' + dm;
  }
  function clock(iso, tz) { return new Date(iso).toLocaleTimeString(LOC(), Object.assign(isEn() ? { hour: 'numeric', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit' }, TZo(tz))); }
  function fmtTime(iso, tz) { return clock(iso, tz) + (ABBR[tz] ? ' ' + ABBR[tz] : ''); }
  function dayKey(iso, tz) { return new Date(iso).toLocaleDateString('en-CA', TZo(tz)); } // YYYY-MM-DD
  // "Per, 4 Ara · 10:00" (kartlar)
  function shortWhen(iso, tz) {
    var d = new Date(iso), o = TZo(tz);
    var wd = d.toLocaleDateString(LOC(), Object.assign({ weekday: 'short' }, o)).replace('.', '');
    var dm = d.toLocaleDateString(LOC(), Object.assign({ day: 'numeric', month: 'short' }, o)).replace('.', '');
    return wd + ', ' + dm + ' · ' + fmtTime(iso, tz);
  }
  // "10:00 – 18:00" (aynı gün biterse)
  function timeRange(ev) {
    var s = fmtTime(ev.starts_at, ev.tz);
    if (ev.ends_at && dayKey(ev.ends_at, ev.tz) === dayKey(ev.starts_at, ev.tz)) s = clock(ev.starts_at, ev.tz) + ' – ' + fmtTime(ev.ends_at, ev.tz);
    return s;
  }
  function price(p, tz) { return p > 0 ? (/^(America|Pacific)\//.test(tz || '') ? '$' : '₺') + p : T('Ücretsiz'); } // ABD kampüsü: dolar
  function trErr(m) {
    m = String(m || ''); var l = m.toLowerCase();
    if (l.indexOf('invalid login') >= 0) return T('E-posta veya şifre hatalı.');
    if (l.indexOf('already registered') >= 0) return T('Bu e-posta ile zaten bir hesap var. “Giriş yap” sekmesini kullan.');
    if (l.indexOf('password should') >= 0) return T('Şifre en az 6 karakter olmalı.');
    if (l.indexOf('invalid email') >= 0 || l.indexOf('validate email') >= 0) return T('Geçerli bir e-posta adresi gir.');
    if (l.indexOf('fetch') >= 0 || l.indexOf('network') >= 0) return T('Bağlantı hatası. İnternetini kontrol et.');
    if (l.indexOf('email not confirmed') >= 0 || l.indexOf('e-postanı doğrulaman') >= 0) return T('E-postanı doğrulaman gerekiyor. Gelen kutunu kontrol et.');
    if (l.indexOf('rate limit') >= 0 || l.indexOf('for security purposes') >= 0) return T('Çok sık denedin. Bir dakika bekleyip tekrar dene.');
    return T(m);
  }
  // Supabase sorgusu: hata ya da eksik tablo/sütun/işlev (ör. 035 henüz kurulmadı) sessizce boş sonuç olur
  function soft(p, empty) {
    return Promise.resolve(p).then(function (r) { return r && !r.error && r.data != null ? r.data : empty; }, function () { return empty; });
  }

  // Üniversiteler (YÖK + ABD listesi; unis.js): [id, ad, kısaltma, tür, şehir]
  var UNIS = window.ICAP_UNIS || [];
  function fold(s) { return String(s || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû]/g, function (c) { return { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' }[c]; }); }
  var UNI_IX = null;
  function findUni(v) {
    if (!v) return null;
    if (!UNI_IX) { UNI_IX = { id: {}, f: {} }; for (var i = 0; i < UNIS.length; i++) { var u = UNIS[i]; UNI_IX.id[u[0]] = u; var a = fold(u[2]), b = fold(u[1]); if (!UNI_IX.f[a]) UNI_IX.f[a] = u; if (!UNI_IX.f[b]) UNI_IX.f[b] = u; } }
    return UNI_IX.id[v] || UNI_IX.f[fold(v)] || null;
  }
  function uniId(v) { var u = findUni(v); return u ? u[0] : ''; }
  function isUsUni(id) { return /^us-/.test(id || ''); }
  // "ODTÜ · ODTÜ Yapay Zekâ Kulübü" tekrarını önle: kulüp adı zaten kampüsle başlıyorsa kampüsü yazma
  function campusClub(c) {
    c = c || {};
    var short = (findUni(c.university) || [])[2] || '', name = c.name || '';
    if (!short || name.toLocaleLowerCase('tr').indexOf(short.toLocaleLowerCase('tr')) === 0) return name;
    return short + ' · ' + name;
  }
  function evUni(e) { return uniId(e.university) || uniId((e.clubs || {}).university); }
  // Yazdıkça tahmin (zorunlu değil)
  function searchUnis(q) {
    var f = fold(q.trim()); if (f.length < 2) return [];
    var scored = [];
    for (var i = 0; i < UNIS.length; i++) {
      var u = UNIS[i], sh = fold(u[2]), n = fold(u[1]), sc = 9;
      if (sh === f) sc = 0; else if (sh.indexOf(f) === 0 || n.indexOf(f) === 0) sc = 1;
      else if (n.split(/[\s-]/).some(function (w) { return w.indexOf(f) === 0; })) sc = 2; else if (n.indexOf(f) >= 0) sc = 3;
      if (sc < 9) scored.push([sc, u]);
    }
    return scored.sort(function (a, b) { return a[0] - b[0] || a[1][1].localeCompare(b[1][1], 'tr'); }).slice(0, 5).map(function (x) { return x[1]; });
  }
  var TYPE = { devlet: 'Devlet', vakif: 'Vakıf', kktc: 'KKTC', myo: 'Meslek YO' };
  function source() { var k = new URLSearchParams(location.search).get('k'); return k === 'wa' ? 'whatsapp' : k === 'qr' ? 'poster' : 'web'; }

  // ABD'deki ziyaretçi (saat dilimi America/*, Pacific/*) yalnızca ABD kampüslerini ve etkinliklerini görür (uygulamayla aynı kural).
  // Türkiye'de değişiklik yok. Denemek için: ?region=us | ?region=tr
  var US_TZ = /^(America|Pacific)\//;
  function visitorUS() {
    var q = (location.search.match(/[?&]region=(us|tr)\b/) || [])[1];
    if (q) return q === 'us';
    try { return US_TZ.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { return false; }
  }
  var US = visitorUS();
  function regionOk(e) { return !US || US_TZ.test(e.tz || ''); }
  // Gün şeridinin saat dilimi: ABD'de ziyaretçinin kendi saati, aksi halde Türkiye
  var DAY_TZ = (function () { if (!US) return 'Europe/Istanbul'; try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York'; } catch (e) { return 'America/New_York'; } })();

  // Sunucudaki kuralla aynı (028): bitiş saati varsa ona kadar, yoksa başlangıçtan 6 saat sonrasına kadar güncel
  function ended(ev) { return ev.ends_at ? Date.parse(ev.ends_at) < Date.now() : Date.parse(ev.starts_at) < Date.now() - 6 * 3600e3; }

  // ------------------------------------------------------------------ Oturum ve üst bar (Giriş yap / Hesabım)
  var SESSION = null;
  var sessionP = sb ? soft(sb.auth.getSession(), null).then(function (d) { SESSION = (d && d.session) || null; return SESSION; }) : Promise.resolve(null);

  function hydrateHeader() {
    var b = document.getElementById('acct'); if (!b) return;
    sessionP.then(function () {
      if (SESSION) { b.removeAttribute('data-en'); b.removeAttribute('data-tr'); b.textContent = T('Hesabım'); var tx = document.getElementById('tix'); if (tx) tx.hidden = false; }
      b.onclick = function () { if (SESSION) openAccount(); else openAuth({ onAuthed: function () { location.reload(); } }); };
    });
  }

  // ------------------------------------------------------------------ Kayıt / giriş formu (etkinlik sayfasında satır içi, diğer sayfalarda pencere)
  var A = { tab: 'signup', busy: false, err: null, info: null, uni: null, uniText: '', custom: null };

  function uniField() {
    var u = A.uni ? findUni(A.uni) : null;
    return '<label class="field">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/></svg>' +
      '<input id="uniq" type="text" placeholder="' + esc(T('Okulun ya da kurumun (isteğe bağlı)')) + '" aria-label="' + esc(T('Okulun ya da kurumun (isteğe bağlı)')) + '" autocomplete="off" value="' + esc(u ? u[1] : (A.custom || A.uniText || '')) + '">' +
      (u || A.custom ? '<span class="ok" aria-hidden="true">✓</span>' : '') + '</label><div id="unisug" class="sug"></div>';
  }
  // Arama sonucunda yazılan harfler vurgulanır (Türkçe karakter duyarsız; fold harf sayısını değiştirmez)
  function hl(text, q) {
    var t = fold(text), f = fold(String(q || '').trim()), rs = [];
    if (!f) return esc(text);
    var w = t.indexOf(f);
    if (w >= 0) rs.push([w, w + f.length]);
    else f.split(/\s+/).forEach(function (x) { var i = x && t.indexOf(x); if (x && i >= 0) rs.push([i, i + x.length]); });
    rs.sort(function (a, b) { return a[0] - b[0]; });
    var out = '', at = 0;
    rs.forEach(function (r) { if (r[0] < at) return; out += esc(text.slice(at, r[0])) + '<mark>' + esc(text.slice(r[0], r[1])) + '</mark>'; at = r[1]; });
    return out + esc(text.slice(at));
  }
  function bindUni() {
    var inp = document.getElementById('uniq'), box = document.getElementById('unisug');
    if (!inp) return;
    var done = function () { box.innerHTML = ''; inp.insertAdjacentHTML('afterend', '<span class="ok" aria-hidden="true">✓</span>'); };
    inp.oninput = function () {
      A.uni = null; A.custom = null; A.uniText = inp.value;
      var ok = inp.parentNode.querySelector('.ok'); if (ok) ok.remove();
      var q = inp.value.trim(), list = searchUnis(inp.value);
      var exact = list.some(function (u) { return fold(u[1]) === fold(q); });
      box.innerHTML = list.map(function (u) {
        return '<button type="button" data-u="' + esc(u[0]) + '"><b>' + hl(u[1], q) + '</b><small>' + esc(TYPE[u[3]] ? T(TYPE[u[3]]) : '') + '</small></button>';
      }).join('') +
        // Listede olmayan okul/kurum: yazılan adla eklenir (kampüs seçimi zorunlu değil)
        (q.length >= 2 && !exact ? '<button type="button" data-custom><b>“' + esc(q) + '” ' + esc(T('adıyla ekle')) + '</b><small>' + esc(T('Listede yoksa kendi okulunu ya da kurumunu yaz')) + '</small></button>' : '');
      var bs = box.querySelectorAll('button[data-u]');
      for (var i = 0; i < bs.length; i++) bs[i].onclick = function (e) { A.uni = e.currentTarget.getAttribute('data-u'); A.custom = null; A.uniText = ''; inp.value = findUni(A.uni)[1]; done(); };
      var cb = box.querySelector('button[data-custom]');
      if (cb) cb.onclick = function () { A.custom = q.replace(/\s+/g, ' ').slice(0, 80); A.uni = null; A.uniText = A.custom; inp.value = A.custom; done(); };
    };
  }
  // Kayıt formundaki açık rıza: "Aydınlatma Metni" / "Privacy Notice" ifadesi gizlilik sayfasına bağlantı olur
  function consentHtml() {
    var en = isEn(), name = T('Aydınlatma Metni');
    var text = (en ? (window.ICAP_CONSENT_EN || window.ICAP_CONSENT) : window.ICAP_CONSENT) || '';
    return '<a href="' + ROOT + (en ? 'en/privacy/' : 'kvkk/') + '" target="_blank" rel="noopener">' + esc(name) + '</a>' + esc(text.replace(name, ''));
  }
  function field(id, icon, ph, type, ac) {
    var v = (document.getElementById(id) || {}).value || '';
    return '<label class="field">' + icon + '<input id="' + id + '" type="' + type + '" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '" autocomplete="' + ac + '" value="' + esc(v) + '"></label>';
  }
  // o: { title, titleIn, sub, ctaSu, ctaIn, busy }
  function authHtml(o) {
    var su = A.tab === 'signup', busy = A.busy || o.busy;
    return '<div class="card form" id="form"><h2 id="form-t">' + esc(su ? o.title : (o.titleIn || T('Giriş yap'))) + '</h2>' +
      '<p class="sub">' + esc(su ? (o.sub || T('30 saniye sürer. Aynı hesapla icap uygulamasına da girersin.')) : T('icap hesabınla giriş yap.')) + '</p>' +
      '<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="' + su + '" data-tab="signup" class="' + (su ? 'on' : '') + '">' + esc(T('Yeni hesap')) + '</button><button type="button" role="tab" aria-selected="' + !su + '" data-tab="login" class="' + (su ? '' : 'on') + '">' + esc(T('Giriş yap')) + '</button></div>' +
      (su ? field('name', ICON.user, T('Ad Soyad'), 'text', 'name') + uniField() + field('dept', ICON.school, T('Bölüm (ör. Bilgisayar Müh.)'), 'text', 'organization-title') : '') +
      field('email', ICON.mail, T('E-posta'), 'email', 'email') +
      field('pw', ICON.lock, su ? T('Şifre (en az 6 karakter)') : T('Şifre'), 'password', su ? 'new-password' : 'current-password') +
      (su ? '<label class="consent"><input type="checkbox" id="kvkk"><span>' + consentHtml() + '</span></label>' : '') +
      (A.err ? '<div class="err" role="alert">' + esc(A.err) + '</div>' : '') +
      (A.info ? '<div class="info-box" role="status">' + esc(A.info) + '</div>' : '') +
      '<button type="button" class="btn" id="go"' + (busy ? ' disabled' : '') + '>' + (busy ? '<span class="spin" aria-hidden="true"></span>' : esc(su ? o.ctaSu : o.ctaIn)) + '</button>' +
      (su ? '' : '<p class="note"><button type="button" class="link" id="forgot">' + esc(T('Şifremi unuttum')) + '</button></p>') + '</div>';
  }
  function bindAuth(rerender, onAuthed) {
    var tabs = document.querySelectorAll('#form [data-tab]');
    for (var i = 0; i < tabs.length; i++) tabs[i].onclick = function (e) { A.tab = e.currentTarget.getAttribute('data-tab'); A.err = null; A.info = null; rerender(); };
    var fg = document.getElementById('forgot'); if (fg) fg.onclick = function () { forgotPw(rerender); };
    var go = document.getElementById('go'); if (go) go.onclick = function () { submitAuth(rerender, onAuthed); };
    bindUni();
    var pw = document.getElementById('pw'); if (pw) pw.onkeydown = function (e) { if (e.key === 'Enter') submitAuth(rerender, onAuthed); };
  }
  function submitAuth(rerender, onAuthed) {
    if (A.busy) return;
    var su = A.tab === 'signup';
    var email = (document.getElementById('email').value || '').trim();
    var pw = document.getElementById('pw').value || '';
    var name = su ? (document.getElementById('name').value || '').trim() : '';
    var dept = su ? (document.getElementById('dept').value || '').trim() : '';
    var uni = su ? (A.uni || A.custom || '') : '';
    A.info = null;
    if (su && name.length < 3) { A.err = T('Adını ve soyadını yaz.'); return rerender(); }
    if (!/\S+@\S+\.\S+/.test(email)) { A.err = T('Geçerli bir e-posta adresi gir.'); return rerender(); }
    if (pw.length < 6) { A.err = T('Şifre en az 6 karakter olmalı.'); return rerender(); }
    if (su && !document.getElementById('kvkk').checked) { A.err = T('Devam etmek için Aydınlatma Metni onayını işaretle.'); return rerender(); }
    A.busy = true; A.err = null; rerender();
    var p = su
      // Doğrulama bağlantısı bu sayfaya döner: kişi girişli olarak geri gelir ve kaldığı yerden devam eder
      ? sb.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: location.origin + location.pathname, data: { full_name: name, department: dept, university: uni || undefined, kvkk_accepted_at: new Date().toISOString() } } })
      : sb.auth.signInWithPassword({ email: email, password: pw });
    p.then(function (res) {
      if (res.error) throw res.error;
      if (!res.data.session) throw new Error('E-postanı doğrulaman gerekiyor. Gelen kutunu kontrol et.');
      SESSION = res.data.session; A.busy = false;
      return onAuthed(res.data.session);
    }).catch(function (e) { A.busy = false; A.err = trErr(e && e.message); rerender(); });
  }
  // Şifre sıfırlama bağlantısı /hesap/ sayfasını açar; yeni şifre orada belirlenir
  function forgotPw(rerender) {
    var email = ((document.getElementById('email') || {}).value || '').trim();
    A.err = null; A.info = null;
    if (!/\S+@\S+\.\S+/.test(email)) { A.err = T('Önce e-posta adresini yaz, sıfırlama bağlantısını oraya gönderelim.'); return rerender(); }
    A.busy = true; rerender();
    sb.auth.resetPasswordForEmail(email, { redirectTo: new URL(ROOT + 'hesap/', location.href).href }).then(function (r) {
      if (r.error) throw r.error;
      A.busy = false; A.info = T('Bu e-postayla bir hesap varsa şifre sıfırlama bağlantısı gönderdik. Gelen kutunu kontrol et.'); rerender();
    }).catch(function (e) { A.busy = false; A.err = trErr(e && e.message); rerender(); });
  }

  // Pencere (dialog): giriş/kayıt ve hesap
  function dialog() {
    var d = document.getElementById('dlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'dlg'; d.className = 'dlg'; d.setAttribute('aria-labelledby', 'form-t');
      d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); // arka plana tıklayınca kapanır
      document.body.appendChild(d);
    }
    return d;
  }
  function showDialog(d) { if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); } }
  function openAuth(o) {
    if (!sb) return;
    if (S.showForm) { S.showForm = false; renderEvent(); } // aynı alan kimlikleri iki yerde olmasın
    var d = dialog();
    o = Object.assign({ title: T('Hesap aç'), ctaSu: T('Hesap aç ve giriş yap'), ctaIn: T('Giriş yap') }, o);
    A.err = null; A.info = null;
    function render() {
      d.innerHTML = '<button type="button" class="x" id="dlgx" aria-label="' + esc(T('Kapat')) + '">' + ICON.x + '</button>' + authHtml(o);
      document.getElementById('dlgx').onclick = function () { d.close(); };
      bindAuth(render, function (s) { return Promise.resolve(o.onAuthed(s)).then(function () { if (d.open) d.close(); }); });
    }
    render(); showDialog(d);
    var f = d.querySelector('input'); if (f) f.focus();
  }
  function openAccount() {
    var d = dialog(), u = (SESSION && SESSION.user) || {}, m = u.user_metadata || {};
    d.innerHTML = '<button type="button" class="x" id="dlgx" aria-label="' + esc(T('Kapat')) + '">' + ICON.x + '</button>' +
      '<div class="card form"><h2 id="form-t">' + esc(m.full_name || T('Hesabım')) + '</h2><p class="sub">' + esc(u.email || '') + '</p>' +
      '<p class="sub">' + esc(T('Bu tarayıcıda icap hesabınla giriş yaptın.')) + '</p>' +
      '<a class="btn" style="text-decoration:none;margin-bottom:10px" href="' + ROOT + 'biletler/">' + esc(T('Biletlerim')) + '</a>' +
      '<button type="button" class="btn ink" id="logout">' + esc(T('Çıkış yap')) + '</button>' +
      '<p class="note"><a href="' + ROOT + (isEn() ? 'en/delete-account/' : 'hesap-sil/') + '">' + esc(T('Hesabını sil')) + '</a></p></div>';
    document.getElementById('dlgx').onclick = function () { d.close(); };
    document.getElementById('logout').onclick = function () { soft(sb.auth.signOut(), null).then(function () { location.reload(); }); };
    showDialog(d);
  }

  // ------------------------------------------------------------------ Kulüp üyeliği (uygulamadaki toggleMember ile aynı: role 'member')
  function memberRole(clubId) {
    if (!SESSION || !clubId) return Promise.resolve('none');
    return soft(sb.from('club_members').select('role').eq('club_id', clubId).eq('user_id', SESSION.user.id).maybeSingle(), null)
      .then(function (r) { return r ? r.role : 'none'; });
  }
  function joinClub(clubId) {
    return sb.from('club_members').upsert({ club_id: clubId, user_id: SESSION.user.id, role: 'member' }, { onConflict: 'club_id,user_id', ignoreDuplicates: true })
      .then(function (r) { if (r.error) throw r.error; });
  }
  function leaveClub(clubId) {
    return sb.from('club_members').delete().match({ club_id: clubId, user_id: SESSION.user.id }).then(function (r) { if (r.error) throw r.error; });
  }
  // role: 'none' | 'member' | 'admin' | 'busy'; cls: düğme stili
  function memberBtn(role, cls) {
    if (role === 'admin') return '<span class="pill">' + esc(T('Yöneticisin')) + '</span>';
    if (role === 'busy') return '<button type="button" class="' + cls + '" disabled><span class="spin dark" aria-hidden="true"></span></button>';
    if (role === 'member') return '<button type="button" class="' + cls + ' on" data-member="leave" aria-pressed="true">' + ICON.check + ' ' + esc(T('Üyesin')) + '</button>';
    return '<button type="button" class="' + cls + '" data-member="join" aria-pressed="false">' + esc(T('Üye ol')) + '</button>';
  }
  // Düğmeyi bağlar; durum değişince rerender(yeniRol, hata) çağrılır
  function bindMember(root, clubId, rerender) {
    var b = root.querySelector('[data-member]'); if (!b) return;
    b.onclick = function () {
      var act = b.getAttribute('data-member');
      function run() {
        rerender('busy');
        (act === 'join' ? joinClub(clubId) : leaveClub(clubId))
          .then(function () { return memberRole(clubId); })
          .then(function (r) { rerender(r); }, function (e) { memberRole(clubId).then(function (r) { rerender(r, trErr(e && e.message)); }); });
      }
      if (act === 'leave') { if (window.confirm(T('Kulüp üyeliğinden ayrılmak istiyor musun?'))) run(); return; }
      if (!SESSION) {
        return openAuth({ title: T('Hesap aç, üye ol'), titleIn: T('Giriş yap, üye ol'), sub: T('Kulübe üye olmak için icap hesabınla giriş yap ya da hesap aç.'), ctaSu: T('Hesap aç ve üye ol'), ctaIn: T('Giriş yap ve üye ol'),
          onAuthed: function () { return joinClub(clubId).catch(function () {}).then(function () { location.reload(); }); } });
      }
      run();
    };
  }

  // ------------------------------------------------------------------ Ortak parçalar: etkinlik kartı, kulüp kutusu
  function evCard(e, meta) {
    var cu = cssUrl(e.cover_url);
    var cv = cu ? '<img src="' + esc(cu) + '" alt="" loading="lazy" decoding="async" width="640" height="360">' : '';
    return '<a class="ecard" href="' + ROOT + 'e/' + esc(e.id) + '/"><div class="cv" style="background:' + grad(e.category) + '">' + cv + '</div>' +
      '<div class="bd"><p class="when">' + esc(shortWhen(e.starts_at, e.tz)) + '</p><h3>' + esc(e.title) + '</h3><p class="meta">' + esc(meta != null ? meta : [((e.clubs || {}).name || ''), e.place].filter(Boolean).join(' · ')) + '</p></div></a>';
  }
  function clubTile(c, members, upcoming) {
    var parts = [];
    if (members != null) parts.push(T('{n} üye', { n: N(members) }));
    if (upcoming) parts.push(upcoming + ' ' + T('yaklaşan'));
    if (c.kind === 'crew') parts.push(T('Ekip'));
    return '<a class="ctile" href="' + ROOT + 'k/' + encodeURIComponent(c.slug) + '/"><span class="logo-sq" style="background:' + cssColor(c.color, '#7C3AED') + ';color:' + textOn(c.color) + '">' + esc(c.short || initials(c.name)) + '</span>' +
      '<span class="ct"><b>' + esc(c.name) + '</b><small>' + esc(parts.join(' · ')) + '</small></span></a>';
  }
  function empty(msg) { return '<div class="empty">' + esc(msg) + '</div>'; }
  function skel(n, h) { var s = ''; for (var i = 0; i < n; i++) s += '<div class="skeleton" style="height:' + (h || 290) + 'px;border-radius:22px"></div>'; return s; }

  // Herkese açık veriler (bütün sayfalarda aynı biçim)
  var EV_COLS = 'id,title,place,starts_at,ends_at,price,category,cover_url,tz,featured,university,kind,club_id,clubs!events_club_id_fkey(id,slug,name,short,color,university)';
  function loadUpcoming() {
    // Uzun etkinlikler (bitiş saati olan) başlangıçtan günler sonra da sürebilir: son 14 gün çekilir, bitmemişler gösterilir
    return soft(sb.from('events').select(EV_COLS).gte('starts_at', new Date(Date.now() - 14 * 864e5).toISOString()).order('starts_at').limit(500), [])
      .then(function (rows) { return rows.filter(function (e) { return e.clubs && !ended(e) && regionOk(e); }); }); // kulübü görünmeyen ve bitmiş etkinlikleri gösterme
  }
  function loadClubs() {
    return soft(sb.from('clubs').select('id,slug,name,short,color,university,kind,official').eq('status', 'active').order('name').limit(5000), [])
      .then(function (rows) { return rows.filter(function (c) { return c.slug && /^(club|crew)$/.test(c.kind || 'club') && (!US || isUsUni(uniId(c.university))); }); });
  }
  function loadMembers(ids) {
    if (!ids.length) return Promise.resolve({});
    var parts = [];
    for (var i = 0; i < ids.length; i += 150) parts.push(soft(sb.from('club_stats').select('club_id,members').in('club_id', ids.slice(i, i + 150)), []));
    return Promise.all(parts).then(function (rs) { var m = {}; rs.forEach(function (r) { r.forEach(function (x) { m[x.club_id] = x.members; }); }); return m; });
  }

  // Kampüs seçimi: ?u= → bu tarayıcıda kayıtlı seçim → filtre yok (ABD ziyaretçisinde yalnızca ABD kampüsleri)
  var CAMPUS_KEY = 'icap-web-campus';
  function initialCampus() {
    var q = new URLSearchParams(location.search).get('u');
    var v = q != null ? q : (function () { try { return localStorage.getItem(CAMPUS_KEY) || ''; } catch (e) { return ''; } })();
    var id = uniId(v);
    if (id && US && !isUsUni(id)) id = '';
    return id;
  }
  function saveCampus(id) { try { if (id) localStorage.setItem(CAMPUS_KEY, id); else localStorage.removeItem(CAMPUS_KEY); } catch (e) { /* gizli sekme */ } }
  // Seçici: derleme anındaki kampüsler + canlı kulüplerin kampüsleri
  function fillCampusSelect(sel, clubs, current) {
    var seen = {}, list = [];
    (CFG.campuses || []).forEach(function (c) { if (!seen[c[0]]) { seen[c[0]] = 1; list.push([c[0], c[1], c[2]]); } });
    clubs.forEach(function (c) { var u = findUni(c.university); if (u && !seen[u[0]]) { seen[u[0]] = 1; list.push([u[0], u[2], u[1]]); } });
    if (current && !seen[current]) { var cu = findUni(current); if (cu) list.push([cu[0], cu[2], cu[1]]); }
    list = list.filter(function (x) { return !US || isUsUni(x[0]); }).sort(function (a, b) { return a[2].localeCompare(b[2], 'tr'); });
    sel.innerHTML = '<option value="">' + esc(T('Tüm kampüsler')) + '</option>' + list.map(function (x) {
      return '<option value="' + esc(x[0]) + '"' + (x[0] === current ? ' selected' : '') + '>' + esc(x[1]) + '</option>';
    }).join('');
    // Seçilecek kampüs yoksa (ör. ABD'den bakan biri, henüz ABD kampüsü yok) yalnızca "Tüm kampüsler"li boş bir kutu kalmasın
    var box = sel.closest('.picker'); if (box) box.hidden = !list.length;
  }

  // ------------------------------------------------------------------ Etkinlik sayfası
  var S = { ev: null, going: 0, session: null, reg: null, busy: false, err: null, showForm: false, x: {} };

  function cover(ev) {
    if (ev.cover_url) {
      var u = cssUrl(ev.cover_url);
      return '<div class="poster"><div class="poster-bg" style="background-image:url(&quot;' + u + '&quot;)"></div><img src="' + esc(u) + '" alt="' + esc(T('{t} afişi', { t: ev.title })) + '" width="800" height="1000"></div>';
    }
    var word = ev.title.split(':')[0].split(' ').slice(0, 2);
    return '<div class="cover' + (DARK[ev.category] ? ' dark' : '') + '" style="background:' + grad(ev.category) + '"><div class="word">' + word.map(esc).join('<br>') + '</div></div>';
  }

  function ticketHtml() {
    var ev = S.ev, r = S.reg, ok = r.status === 'approved' || r.status === 'checked_in';
    var label = { approved: ['Bilet hazır', 'green'], checked_in: ['Giriş yapıldı', 'green'], pending: ['Onay bekleniyor', 'orange'], waitlist: ['Bekleme listesinde', 'pink'] }[r.status] || ['', ''];
    var body = ok
      ? '<div class="qr" id="qr" role="img" aria-label="QR ' + esc(r.ticket_code) + '"></div><div class="code">' + esc(r.ticket_code) + '</div>'
      : '<div class="wait">' + esc(r.status === 'pending'
        ? T('Kulüp kaydını onayladığında QR biletin burada görünecek. Bu sayfayı kaydet ya da sonra tekrar aç.')
        : T('Etkinlik dolu; bekleme listesindesin. Yer açılırsa biletin burada görünecek.')) + '</div>';
    return '<div class="ticket"><div class="head" style="background:' + grad(ev.category) + (DARK[ev.category] ? ';color:#15111F' : '') + '">' +
      '<small>' + esc(T('İCAP BİLETİ')) + '</small><b>' + esc(ev.title) + '</b></div>' + body +
      '<div class="foot"><span>' + esc(fmtDate(ev.starts_at, ev.tz)) + ' · ' + esc(fmtTime(ev.starts_at, ev.tz)) + '</span><span class="chip ' + label[1] + '">' + esc(label[0] ? T(label[0]) : '') + '</span></div></div>' +
      (ok ? '<p class="note">' + esc(T('Kapıda bu QR kodu göster. Ekran görüntüsü de olur.')) + '</p>' : '');
  }

  // Online katılım: bağlantı yalnızca kaydı kesinleşmiş (onaylı/içeride) kişiye sunucudan gelir (RLS)
  function joinHtml(ev) {
    var ok = S.reg && (S.reg.status === 'approved' || S.reg.status === 'checked_in');
    if (ok && S.joinUrl === undefined) { loadJoin(ev.id); return ''; }
    if (ok && S.joinUrl && /^https:\/\/\S+$/i.test(S.joinUrl)) {
      return '<a class="btn" style="margin:0 0 12px;text-decoration:none" href="' + esc(S.joinUrl) + '" target="_blank" rel="noopener">' +
        esc(T('{p} · katıl', { p: ev.online_platform && ev.online_platform !== 'other' ? PLAT[ev.online_platform] : T('Toplantıya') })) + '</a>';
    }
    var msg = ok ? T('Organizatör bağlantıyı henüz eklemedi')
      : S.reg ? T('Kaydın kesinleşince katılım bağlantısı burada açılır')
      : T('Kaydolunca katılım bağlantısı burada açılır');
    return '<p class="muted" style="margin:0 0 12px">' + esc(msg) + '</p>';
  }
  function loadJoin(id) {
    S.joinUrl = null; // tekrar istenmesin
    sb.from('event_online_links').select('url').eq('event_id', id).maybeSingle()
      .then(function (r) { S.joinUrl = (r.data && r.data.url) || null; renderEvent(); }, function () {});
  }

  function pill(text) { return '<span class="pill">' + esc(text) + '</span>'; }
  function pillsHtml(ev) {
    var c = ev.clubs || {}, p = [];
    if (ev.category) p.push(pill(catName(ev.category)));
    if (ev.has_food) p.push(pill(T('İkram var')));
    if (ev.venue_type === 'food') p.push(pill(T('Yemekte')));
    if (ev.off_campus) p.push(pill(T('Kampüs dışı')));
    else if (!ev.online && ev.kind !== 'meetup') p.push(pill(T('Kampüste')));
    if (ev.online) p.push(pill(T('Online')));
    if (ev.permit_status === 'approved') p.push(pill(T('SKS onaylı')));
    if (c.official) p.push(pill(T('Resmî kulüp')));
    if (c.kind === 'crew') p.push(pill(T('Ekip')));
    if (ev.kind === 'meetup') p.push(pill(T('Buluşma')));
    return '<div class="pills">' + p.join('') + '</div>';
  }
  function mapsUrl(ev) {
    return ev.lat != null ? 'https://www.google.com/maps/dir/?api=1&destination=' + ev.lat + ',' + ev.lng
      : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(ev.place || '');
  }
  function placeSub(ev) {
    var u = findUni(ev.university) || findUni((ev.clubs || {}).university);
    return u ? [u[2], u[4]].filter(Boolean).join(', ') : '';
  }
  // "Selin, Mert ve 126 kişi daha geliyor" (035, yalnızca girişli; yoksa düz sayı)
  function goingLine(n, names) {
    names = names || [];
    var a = names[0], b = names[1], rest = n - names.length;
    if (a && b) return rest > 0 ? T('{a}, {b} ve {n} kişi daha geliyor', { a: a, b: b, n: N(rest) }) : T('{a} ve {b} geliyor', { a: a, b: b });
    if (a) return rest > 0 ? T('{a} ve {n} kişi daha geliyor', { a: a, n: N(rest) }) : T('{a} geliyor', { a: a });
    return n >= 3 ? T('{n} kişi geliyor', { n: N(n) }) : T('Yeni açıldı, ilk gelenlerden ol');
  }
  function avatars(names, n) {
    var h = (names || []).map(function (x) { return '<span class="av" aria-hidden="true">' + esc(initials(x)) + '</span>'; }).join('');
    var rest = n - (names || []).length;
    if (rest > 0 && names && names.length) h += '<span class="av more" aria-hidden="true">+' + (rest > 99 ? '99' : rest) + '</span>';
    return h ? '<span class="avs">' + h + '</span>' : '';
  }

  function regCard(ev, over, full, left, pct) {
    var status = over ? T('Sona erdi') : full ? T('Dolu') : T('{n} yer kaldı', { n: N(left) });
    var note = over ? T('Etkinlik sona erdi')
      : full ? T('Etkinlik dolu. Bekleme listesine girersen yer açılınca biletin gelir.')
      : ev.approval_required ? T('Kaydın kulüp onaylayınca kesinleşir; QR biletin o zaman gelir.')
      : ev.price > 0 ? T('Ücret kapıda ödenir. QR biletin kayıtla hemen gelir.')
      : T('Kayıt olunca QR biletin hemen gelir; kapıda okutursun.');
    return '<section class="card reg" aria-label="' + esc(T('Kayıt')) + '"><div class="reg-top"><div class="reg-t"><small>' + esc(T('Kayıt')) + '</small><b>' + esc(price(ev.price, ev.tz)) + ' · ' + esc(status) + '</b></div>' +
      '<div class="reg-act"><button type="button" class="ibtn" data-share aria-label="' + esc(T('Paylaş')) + '">' + ICON.share + '</button>' + ctaHtml(over, full, ev) + '</div></div>' +
      (over ? '' : '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="' + esc(T('{n} kişi geliyor', { n: S.going })) + '"><i style="width:' + pct + '%"></i></div>') +
      '<p class="reg-note">' + (over ? '' : ICON.check) + '<span>' + esc(note) + '</span></p></section>';
  }
  function ctaHtml(over, full, ev) {
    if (over) return '<button type="button" class="btn sm" disabled>' + esc(T('Sona erdi')) + '</button>';
    if (S.reg) return '<button type="button" class="btn sm wa" data-wa>' + ICON.wa + ' ' + esc(T('Arkadaşına gönder')) + '</button>';
    if (S.busy) return '<button type="button" class="btn sm" disabled><span class="spin" aria-hidden="true"></span></button>';
    return '<button type="button" class="btn sm" data-join>' + esc(full ? T('Bekleme listesine gir') : ev.approval_required ? T('Katılım iste') : T('Katıl')) + '</button>';
  }

  function orgHtml(ev) {
    var c = ev.clubs || {}, x = S.x;
    if (ev.kind === 'meetup' || !c.slug) return '';
    var links = x.links || {}, L = [];
    if (links.instagram && /^[A-Za-z0-9._]{1,30}$/.test(links.instagram)) L.push('<a class="ibtn sm" href="https://www.instagram.com/' + esc(links.instagram) + '/" target="_blank" rel="noopener" aria-label="Instagram">' + ICON.ig + '</a>');
    if (safeHttps(links.linkedin)) L.push('<a class="ibtn sm" href="' + esc(links.linkedin) + '" target="_blank" rel="noopener" aria-label="LinkedIn">' + ICON.li + '</a>');
    if (safeHttps(links.website)) L.push('<a class="ibtn sm" href="' + esc(links.website) + '" target="_blank" rel="noopener" aria-label="' + esc(T('Web sitesi')) + '">' + ICON.web + '</a>');
    var meta = [];
    if (x.members) meta.push(T('{n} üye', { n: N(x.members) }));
    if (c.official) meta.push(T('Resmî kulüp'));
    var sp = (x.sponsors || []).map(function (s) { var u = safeHttps(s.url); return u ? '<a class="pill" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(s.name) + '</a>' : pill(s.name); }).join('');
    return '<section class="ev-org" aria-labelledby="org-h"><h2 class="eyebrow" id="org-h">' + esc(T('Düzenleyen')) + '</h2>' +
      '<div class="org"><a class="org-c" href="' + ROOT + 'k/' + encodeURIComponent(c.slug) + '/"><span class="logo-sq" style="background:' + cssColor(c.color, '#7C3AED') + ';color:' + textOn(c.color) + '">' + esc(c.short || initials(c.name)) + '</span>' +
      '<span class="ct"><b>' + esc(c.name) + '</b><small>' + esc(meta.join(' · ')) + '</small></span></a><span id="mbtn">' + memberBtn(x.role || 'none', 'btn2 sec') + '</span></div>' +
      (x.memberErr ? '<div class="err" role="alert">' + esc(x.memberErr) + '</div>' : '') +
      (c.about ? '<p class="org-about">' + esc(c.about) + '</p>' : '') +
      (L.length ? '<div class="org-links">' + L.join('') + '</div>' : '') +
      (sp ? '<div class="org-sp"><span>' + esc(T('Destekleyenler')) + ':</span>' + sp + '</div>' : '') + '</section>';
  }
  function hostsHtml() {
    var x = S.x, rows = [];
    (x.cohosts || []).forEach(function (c) {
      var inner = '<span class="av" style="background:' + cssColor(c.color, '#7C3AED') + ';color:' + textOn(c.color) + '">' + esc(c.short || initials(c.name)) + '</span><span class="ct"><b>' + esc(c.name) + '</b><small>' + esc(T('Ortak düzenleyen')) + '</small></span>';
      rows.push(c.slug ? '<a class="person" href="' + ROOT + 'k/' + encodeURIComponent(c.slug) + '/">' + inner + '</a>' : '<div class="person">' + inner + '</div>');
    });
    (x.hosts || []).forEach(function (h) {
      rows.push('<div class="person"><span class="av">' + esc(initials(h.full_name)) + '</span><span class="ct"><b>' + esc(h.full_name || '') + '</b><small>' + esc(T('Etkinlik ekibi')) + '</small></span></div>');
    });
    if (!rows.length) return '';
    return '<section class="ev-hosts" aria-labelledby="hosts-h"><h2 class="eyebrow" id="hosts-h">' + esc(T('Düzenleyenler')) + '</h2><div class="people">' + rows.join('') + '</div></section>';
  }
  function programHtml(ev) {
    var p = S.x.program || [];
    if (!p.length) return '';
    return '<section class="card prog" aria-label="' + esc(T('Program')) + '">' + p.map(function (s) {
      return '<div class="prow"><b>' + esc(clock(s.starts_at, ev.tz)) + '</b><span>' + esc(s.title) + (s.speaker ? ' <small>· ' + esc(s.speaker) + '</small>' : '') + '</span></div>';
    }).join('') + '</section>';
  }

  function renderEvent() {
    var ev = S.ev;
    if (!ev) return;
    var cap = ev.capacity || 0, left = Math.max(0, cap - S.going), pct = cap ? Math.min(100, Math.round(S.going / cap * 100)) : 0;
    var full = left <= 0, over = ended(ev), x = S.x;
    var sub = placeSub(ev);
    var head = '<div class="ev-head">' + pillsHtml(ev) + '<h1 class="ev-title">' + esc(ev.title) + '</h1><div class="rows">' +
      '<div class="irow"><span class="ic v">' + ICON.cal + '</span><span><b>' + esc(fmtDate(ev.starts_at, ev.tz)) + '</b><small>' + esc(timeRange(ev)) +
      (over ? '' : ' · <button type="button" class="link" data-ics>' + esc(T('Takvime ekle')) + '</button>') + '</small></span></div>' +
      // Online etkinlikte konum yerine platform (hibritte ikisi birden)
      (ev.online ? '<div class="irow"><span class="ic v">' + ICON.video + '</span><span><b>' + esc(PLAT[ev.online_platform] || 'Online') + '</b><small>' + esc(T('Online')) + '</small></span></div>' : '') +
      (!ev.online || ev.lat != null ? '<div class="irow"><span class="ic p">' + ICON.pin + '</span><span><b>' + esc(ev.place) + '</b><small>' + (sub ? esc(sub) + ' · ' : '') +
        '<a href="' + esc(mapsUrl(ev)) + '" target="_blank" rel="noopener">' + esc(T('Yol tarifi al')) + '</a></small></span></div>' : '') +
      '</div>' + (ev.online && !over ? joinHtml(ev) : '') + '</div>';
    // Az kişi varken sayı yazılmaz (uygulamayla aynı: 3 altı "ilk gelenlerden ol"); bitmiş ve boş etkinlikte bölüm yok
    var going = over && S.going < 3 ? '' : '<div class="ev-going">' + (S.going >= 3 ? '<h2 class="eyebrow">' + esc(over ? T('{n} kişi katıldı', { n: N(S.going) }) : T('{n} kişi geliyor', { n: N(S.going) })) + '</h2>' : '') +
      '<p class="going">' + avatars(x.names, S.going) + '<span>' + esc(over ? T('{n} kişi katıldı', { n: N(S.going) }) : goingLine(S.going, x.names)) + '</span></p></div>';
    var reg = '<div class="ev-reg">' + (S.reg ? ticketHtml() + (over ? '' : '<div class="desk-only reg-after">' + ctaHtml(over, full, ev) + '</div>') : regCard(ev, over, full, left, pct)) +
      (S.showForm && !S.session && !over ? authHtml({ title: T('Hesap aç, yerini ayır'), ctaSu: T('Hesap aç ve katıl'), ctaIn: T('Giriş yap ve katıl'), busy: S.busy }) : '') +
      (S.err ? '<div class="err" role="alert">' + esc(S.err) + '</div>' : '') + '</div>';
    var body = '<div class="ev-body">' + (ev.about ? '<h2 class="h3">' + esc(T('Hakkında')) + '</h2><p class="about">' + esc(ev.about) + '</p>' : '') + programHtml(ev) +
      (ev.lat != null ? '<a class="map" href="' + esc(mapsUrl(ev)) + '" target="_blank" rel="noopener" aria-label="' + esc(T('Harita') + ' · ' + ev.place) + '"><div id="evmap"></div><span>' + esc(T('Harita') + ' · ' + ev.place) + '</span></a>' : '') + '</div>';
    $app.innerHTML = '<div class="ev"><div class="ev-side"><div class="ev-cover">' + cover(ev) + '</div>' + orgHtml(ev) + hostsHtml() + going + '</div>' +
      '<div class="ev-main">' + head + reg + body + '</div></div>';

    // Mini harita (OpenStreetMap)
    var mapEl = document.getElementById('evmap');
    if (mapEl && window.L && ev.lat != null) {
      var mm = window.L.map(mapEl, { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false, boxZoom: false, keyboard: false, attributionControl: true }).setView([ev.lat, ev.lng], 16);
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(mm);
      var g = GRAD[ev.category] || GRAD.Teknoloji;
      window.L.marker([ev.lat, ev.lng], { icon: window.L.divIcon({ className: '', iconSize: [0, 0], html: '<svg style="width:30px;height:40px;transform:translate(-15px,-40px)" viewBox="0 0 24 32"><path fill="' + g[1] + '" fill-rule="evenodd" d="M12 0C5.37 0 0 5.2 0 11.62 0 20.33 12 32 12 32s12-11.67 12-20.38C24 5.2 18.63 0 12 0Zm0 16.6a4.9 4.9 0 1 1 0-9.8 4.9 4.9 0 0 1 0 9.8Z"/><circle cx="12" cy="11.7" r="4.9" fill="#fff"/></svg>' }) }).addTo(mm);
    }
    // QR
    if (S.reg && (S.reg.status === 'approved' || S.reg.status === 'checked_in') && window.qrcode) {
      var q = window.qrcode(0, 'M'); q.addData(S.reg.ticket_code); q.make();
      document.getElementById('qr').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    }
    if (S.showForm && !S.session) bindAuth(renderEvent, function (s) { S.session = s; S.showForm = false; return register(); });
    var org = $app.querySelector('.ev-org');
    if (org) bindMember(org, (ev.clubs || {}).id, function (role, err) { S.x.role = role; S.x.memberErr = err || null; renderEvent(); });

    // Alt bar (telefonda): fiyat + paylaş + katıl
    if ($sticky) {
      $sticky.innerHTML = '<div class="in"><div class="price"><small>' + esc(T('Kayıt')) + '</small><b>' + esc(price(ev.price, ev.tz)) + '</b></div>' +
        '<button type="button" class="ibtn" data-share aria-label="' + esc(T('Paylaş')) + '">' + ICON.share + '</button>' + ctaHtml(over, full, ev) + '</div>';
      $sticky.classList.toggle('hide', !!(S.showForm && !S.session && !S.reg && !over));
    }
    bindAll('[data-join]', join);
    bindAll('[data-wa]', share);
    bindAll('[data-share]', shareNative);
    bindAll('[data-ics]', ics);
  }
  function bindAll(sel, fn) { var a = document.querySelectorAll(sel); for (var i = 0; i < a.length; i++) a[i].onclick = fn; }

  function share() {
    var link = location.origin + location.pathname + '?k=wa';
    var text = S.ev.title + '\n' + fmtDate(S.ev.starts_at, S.ev.tz) + ' · ' + fmtTime(S.ev.starts_at, S.ev.tz) + '\n' + S.ev.place + '\n' + T('icap\'te yerini ayır 👉 ') + link;
    location.href = 'https://wa.me/?text=' + encodeURIComponent(text);
  }
  // Paylaş: telefonda sistem paylaşımı; yoksa bağlantı kopyalanır, o da olmazsa WhatsApp
  function shareNative() {
    var url = location.origin + location.pathname;
    if (navigator.share) { navigator.share({ title: S.ev.title, url: url }).catch(function () {}); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(function () { toast(T('Bağlantı kopyalandı')); }, share); return; }
    share();
  }
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  // Takvime ekle: tarayıcıda .ics dosyası (iPhone/Android/Outlook takvimi açar)
  function ics() {
    var ev = S.ev;
    function st(iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    function tx(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1'); }
    var end = ev.ends_at || new Date(Date.parse(ev.starts_at) + 2 * 3600e3).toISOString();
    var body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//icap//web//TR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + ev.id + '@icap', 'DTSTAMP:' + st(new Date().toISOString()),
      'DTSTART:' + st(ev.starts_at), 'DTEND:' + st(end), 'SUMMARY:' + tx(ev.title), 'LOCATION:' + tx(ev.place),
      'DESCRIPTION:' + tx(((ev.clubs || {}).name || '') + '\n' + location.origin + location.pathname), 'URL:' + location.origin + location.pathname, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar;charset=utf-8' }));
    a.download = (ev.title || 'icap').replace(/[^\wçğıöşüÇĞİÖŞÜ -]/g, '').slice(0, 60) + '.ics';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  function join() {
    if (ended(S.ev)) return;
    S.err = null;
    if (!S.session) { S.showForm = true; A.err = null; renderEvent(); var f = document.getElementById('form'); if (f) { f.scrollIntoView({ behavior: 'smooth', block: 'start' }); var i = f.querySelector('input'); if (i) i.focus({ preventScroll: true }); } return; }
    register();
  }

  function register() {
    S.busy = true; renderEvent();
    // Uygulamayla aynı tek kapı: yeni kayıt ya da iptal edilmiş kaydı yeniden açar
    return sb.rpc('register_event', { p_event: S.ev.id, p_source: source() })
      .then(function (res) {
        if (res.error) throw res.error;
        var row = Array.isArray(res.data) ? res.data[0] : res.data;
        S.reg = row ? { status: row.status, ticket_code: row.ticket_code } : null; S.busy = false; return refreshGoing();
      })
      .then(function () { return loadExtras(); })
      .then(renderEvent)
      .catch(function (e) {
        S.busy = false;
        // Çevrimiçi ödeme açıkken ücretli bilet yalnızca uygulamadan alınır (kart sayfası uygulamadan açılır)
        S.err = /ücretli/i.test((e && e.message) || '') ? T('Bu etkinliğin biletini icap uygulamasından alabilirsin: etkinliği uygulamada aç ve "Öde ve katıl"a dokun.') : trErr(e && e.message);
        renderEvent();
      });
  }

  function refreshGoing() {
    return sb.from('event_stats').select('going').eq('event_id', S.ev.id).maybeSingle().then(function (r) { S.going = (r.data && r.data.going) || 0; });
  }

  // Ölçüm: etkinlik sayfası görüntülenmesi (tarayıcı oturumu başına etkinlik başına bir kez).
  // Fire-and-forget: sunucu işlevi yoksa ya da hata verirse sayfa etkilenmez.
  var viewed = {};
  function trackView(evId) {
    var k = 'icap-viewed-' + evId;
    if (viewed[k]) return;
    viewed[k] = true;
    try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* gizli sekme: yalnızca bu sayfa için say */ }
    try { sb.rpc('track_view', { p_event: evId, p_source: source() }).then(function () {}, function () {}); } catch (e) { /* yok say */ }
  }

  // Ek bölümler: kulüp kartı, bağlantılar, sponsorlar, program, üyelik, ekip/ortak kulüpler/gelenlerin adları.
  // Her biri ayrı ve hataya dayanıklı: sütun/işlev yoksa (035 kurulmadıysa) ya da ziyaretçi girişsizse bölüm gizlenir.
  function loadExtras() {
    var ev = S.ev, c = ev.clubs || {}, auth = !!S.session, id = ev.id;
    var club = c.id && ev.kind !== 'meetup';
    var jobs = [
      club ? soft(sb.from('club_stats').select('members').eq('club_id', c.id).maybeSingle(), null).then(function (r) { S.x.members = r ? r.members : null; }) : 0,
      // 035: clubs.instagram/linkedin/website — ayrı sorgu; sütun yoksa yalnızca bu bölüm boş kalır
      club ? soft(sb.from('clubs').select('instagram,linkedin,website').eq('id', c.id).maybeSingle(), null).then(function (r) { S.x.links = r || {}; }) : 0,
      club && auth ? soft(sb.from('club_sponsors').select('name,url').eq('club_id', c.id).order('created_at').limit(12), []).then(function (r) { S.x.sponsors = r; }) : 0,
      soft(sb.from('event_sessions').select('starts_at,title,speaker').eq('event_id', id).order('starts_at').limit(60), []).then(function (r) { S.x.program = r; }),
      club && auth ? memberRole(c.id).then(function (r) { S.x.role = r; }) : 0,
      // 035 işlevleri yalnızca girişli kullanıcıya açık; anonimde hiç çağrılmaz
      auth ? soft(sb.rpc('event_hosts_public', { p_event: id }), []).then(function (r) { S.x.hosts = Array.isArray(r) ? r : []; }) : 0,
      auth ? soft(sb.rpc('event_going_names', { p_event: id }), []).then(function (r) { S.x.names = (Array.isArray(r) ? r : []).map(function (x) { return x.first_name; }).filter(Boolean).slice(0, 2); }) : 0,
      auth ? soft(sb.rpc('event_cohosts_public', { p_event: id }), []).then(function (r) {
        var acc = (Array.isArray(r) ? r : []).filter(function (x) { return x.status === 'accepted'; });
        if (!acc.length) { S.x.cohosts = []; return; }
        // Kulüp sayfasına bağlantı için kısa adlar (aktif kulüpler herkese açık)
        return soft(sb.from('clubs').select('id,slug').in('id', acc.map(function (x) { return x.club_id; })), []).then(function (sl) {
          var m = {}; sl.forEach(function (s) { m[s.id] = s.slug; });
          S.x.cohosts = acc.map(function (x) { return { name: x.name, short: x.short, color: x.color, slug: m[x.club_id] || '' }; });
        });
      }) : 0,
    ];
    return Promise.all(jobs.map(function (j) { return Promise.resolve(j).catch(function () {}); }));
  }

  function loadEvent(id) {
    if (!sb) { $app.innerHTML = '<div class="err">' + esc(T('Sayfa yüklenemedi. Bağlantını kontrol edip yenile.')) + '</div>'; return; }
    Promise.all([
      sb.from('events').select('id,title,place,starts_at,price,capacity,category,about,approval_required,cover_url,off_campus,has_food,online,permit_status,lat,lng,university,clubs!events_club_id_fkey(id,slug,name,short,color,university,official,kind,about),kind,host_name,venue_type,tz,ends_at,online_platform').eq('id', id).maybeSingle(),
      sb.from('event_stats').select('going').eq('event_id', id).maybeSingle(),
      sessionP,
    ]).then(function (r) {
      // Kulübü görünmeyen (reddedilmiş/onay bekleyen) etkinlik: bulunamadı say
      if (r[0].data && !r[0].data.clubs && r[0].data.kind === 'meetup') r[0].data.clubs = { name: r[0].data.host_name || T('Bir öğrenci'), short: '', color: '#7C3AED', university: '' };
      if (!r[0].data || !r[0].data.clubs) { $app.innerHTML = notFound(); if ($sticky) $sticky.classList.add('hide'); return; }
      S.ev = r[0].data; S.going = (r[1].data && r[1].data.going) || 0; S.session = r[2];
      document.title = S.ev.title + ' · icap';
      trackView(S.ev.id);
      var regP = S.session
        ? sb.from('registrations').select('status,ticket_code').eq('event_id', id).eq('user_id', S.session.user.id).neq('status', 'cancelled').maybeSingle().then(function (x) { S.reg = x.data; })
        : Promise.resolve();
      return regP.then(function () { renderEvent(); return loadExtras(); }).then(renderEvent);
    }).catch(function () { $app.innerHTML = '<div class="err">' + esc(T('Etkinlik yüklenemedi. Bağlantını kontrol edip sayfayı yenile.')) + '</div>'; });
  }

  function notFound(title, sub) {
    return '<div class="card center nf"><h1 class="h2">' + esc(title || T('Etkinlik bulunamadı')) + '</h1><p class="sub">' + esc(sub || T('Etkinlik kaldırılmış ya da link hatalı olabilir.')) + '</p><a class="btn" href="' + ROOT + '" style="text-decoration:none">' + esc(T('Yaklaşan etkinlikler')) + '</a></div>';
  }

  // ------------------------------------------------------------------ Keşfet (ana sayfa)
  function pageHome() {
    var H = { evs: null, clubs: [], campus: initialCampus(), cat: '', day: '', q: '', topicKey: '' };
    var sel = document.getElementById('campus'), qi = document.getElementById('q');
    fillCampusSelect(sel, [], H.campus);
    sel.onchange = function () { H.campus = sel.value; H.day = ''; saveCampus(H.campus); syncUrl(); render(); };
    var t; qi.oninput = function () { clearTimeout(t); t = setTimeout(function () { H.q = qi.value; render(); }, 120); };
    // Konu kareleri yerinde güncellenir (kaydırma yeri korunsun); tıklama kapsayıcıda yakalanır
    var tp = document.getElementById('topics');
    tp.onclick = function (e) {
      var b = e.target.closest('[data-cat]'); if (!b) return;
      var c = b.getAttribute('data-cat'); H.cat = H.cat === c ? '' : c; render();
    };
    function syncUrl() { try { var u = new URL(location.href); if (H.campus) u.searchParams.set('u', H.campus); else u.searchParams.delete('u'); history.replaceState(null, '', u.href); } catch (e) { /* yok say */ } }
    function base(skipDay, skipTopic) {
      var f = fold(H.q.trim());
      return (H.evs || []).filter(function (e) {
        if (H.campus && evUni(e) !== H.campus) return false;
        if (!skipTopic && H.cat && e.category !== H.cat) return false;
        if (!skipDay && H.day && dayKey(e.starts_at, DAY_TZ) !== H.day) return false;
        if (f && fold([e.title, e.place, (e.clubs || {}).name].join(' ')).indexOf(f) < 0) return false;
        return true;
      });
    }
    // Konu kareleri iki satırda, birlikte elle yana kaydırılır (ızgara sütun sütun dolar: çok etkinliği olan önde, satırlar sırayla paylaşır).
    // Sıra kampüsteki etkinlik sayısına göre; kareler yalnızca kampüs ya da dil değişince yeniden kurulur. Sayılar konu seçimi hariç diğer filtrelerle.
    function renderTopics() {
      var tot = {}, n = {}, cov = {};
      H.evs.forEach(function (e) { if (!H.campus || evUni(e) === H.campus) tot[e.category] = (tot[e.category] || 0) + 1; });
      base(false, true).slice().sort(function (a, b) { return a.starts_at < b.starts_at ? -1 : 1; })
        .forEach(function (e) { if (e.cover_url && !cov[e.category] && cssUrl(e.cover_url)) cov[e.category] = e.cover_url; });
      base(false, true).forEach(function (e) { n[e.category] = (n[e.category] || 0) + 1; });
      var order = TOPICS.map(function (c, i) { return [c, i]; }).sort(function (a, b) { return (tot[b[0]] || 0) - (tot[a[0]] || 0) || a[1] - b[1]; }).map(function (x) { return x[0]; });
      var key = order.join() + (isEn() ? '|en' : '|tr');
      if (key !== H.topicKey) {
        H.topicKey = key;
        // --glow: vurgu parıltısı kartın kendi koyu renginde (style.css)
        tp.innerHTML = order.map(function (c) { return '<button type="button" class="topic" data-cat="' + esc(c) + '" style="--glow:' + (GRAD[c] || GRAD.Teknoloji)[0] + 'B3"></button>'; }).join('');
      }
      Array.prototype.forEach.call(tp.querySelectorAll('[data-cat]'), function (b) {
        var c = b.getAttribute('data-cat'), cnt = n[c] || 0;
        b.setAttribute('aria-pressed', String(H.cat === c));
        b.setAttribute('aria-label', catName(c) + ', ' + T('{n} etkinlik', { n: N(cnt) }));
        // Fotoğraf: o konuda kapağı olan en yakın etkinlik, yoksa konunun kendi fotoğrafı (img/konu, Unsplash)
        var ph = cov[c] ? cssUrl(cov[c]) : ASSET + 'img/konu/' + SLUG[c] + '.jpg';
        var h = '<span class="sq' + (DARK[c] ? ' dark' : '') + '" style="background:' + grad(c) + '"><img class="ph" alt="" loading="lazy" src="' + esc(ph) + '">' +
          '<b>' + esc(catName(c)) + '</b>' + (cnt ? '<small>' + esc(T('{n} etkinlik', { n: N(cnt) })) + '</small>' : '') + '</span>';
        if (b.getAttribute('data-h') !== h) { b.innerHTML = h; b.setAttribute('data-h', h); } // aynıysa fotoğraf yeniden yüklenmesin
      });
    }
    function render() {
      if (!H.evs) return;
      renderTopics();
      var u = findUni(H.campus), nClubs = H.clubs.filter(function (c) { return !H.campus || uniId(c.university) === H.campus; }).length;
      var inCampus = H.evs.filter(function (e) { return !H.campus || evUni(e) === H.campus; });
      document.getElementById('sub').textContent = [u ? u[2] : T('Tüm kampüsler'), T('{n} yaklaşan etkinlik', { n: N(inCampus.length) }), T('{n} kulüp', { n: N(nClubs) })].join(' · ');
      // 7 günlük şerit (bugünden itibaren); sayılar diğer filtrelerle
      var nd = base(true), counts = {};
      nd.forEach(function (e) { var k = dayKey(e.starts_at, DAY_TZ); counts[k] = (counts[k] || 0) + 1; });
      var days = '', now = Date.now();
      for (var d = 0; d < 7; d++) {
        var iso = new Date(now + d * 864e5).toISOString(), k = dayKey(iso, DAY_TZ), on = H.day === k;
        var wd = new Date(iso).toLocaleDateString(LOC(), { weekday: 'short', timeZone: DAY_TZ }).replace('.', '').toLocaleUpperCase(LOC());
        var dn = new Date(iso).toLocaleDateString(LOC(), { day: 'numeric', timeZone: DAY_TZ });
        days += '<button type="button" class="day" data-day="' + k + '" aria-pressed="' + on + '"><small>' + esc(wd) + '</small><b>' + esc(dn) + '</b><span>' + esc(T('{n} etkinlik', { n: counts[k] || 0 })) + '</span></button>';
      }
      var $d = document.getElementById('days'); $d.innerHTML = days;
      bindAll('[data-day]', function (e) { var k = e.currentTarget.getAttribute('data-day'); H.day = H.day === k ? '' : k; render(); });
      var list = base(false);
      var feat = H.day || H.q ? [] : list.filter(function (e) { return e.featured; }).slice(0, 4);
      document.getElementById('feat').classList.toggle('hide', !feat.length);
      document.getElementById('featgrid').innerHTML = feat.map(function (e) { return evCard(e); }).join('');
      var title = document.getElementById('alltitle');
      title.textContent = H.day ? T('{d} etkinlikleri', { d: new Date(H.day + 'T12:00:00Z').toLocaleDateString(LOC(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) }) : T('Yaklaşan etkinlikler');
      document.getElementById('all').innerHTML = list.length ? list.slice(0, 120).map(function (e) { return evCard(e); }).join('') : empty(H.q ? T('Aramaya uyan etkinlik yok.') : H.evs.length ? T('Bu filtrede etkinlik yok.') : T('Şu an yaklaşan etkinlik yok.'));
    }
    render();
    if (!sb) { document.getElementById('all').innerHTML = empty(T('Sayfa yüklenemedi. Bağlantını kontrol edip yenile.')); return; }
    Promise.all([loadUpcoming(), loadClubs()]).then(function (r) {
      H.evs = r[0]; H.clubs = r[1];
      fillCampusSelect(sel, H.clubs, H.campus);
      render();
    });
  }

  // ------------------------------------------------------------------ Kulüp sayfası /k/<kısa-ad>/
  function pageClub(slug) {
    var C = { club: CFG.club && CFG.club.slug === slug ? CFG.club : null, members: null, up: null, past: null, links: {}, sponsors: [], posts: [], role: 'none', tab: 'up', err: null };
    function render() {
      var c = C.club, u = findUni(c.university);
      var where = u ? [u[2], u[4]].filter(Boolean).join(', ') : '';
      var L = [];
      if (C.links.instagram && /^[A-Za-z0-9._]{1,30}$/.test(C.links.instagram)) L.push('<a class="ibtn" href="https://www.instagram.com/' + esc(C.links.instagram) + '/" target="_blank" rel="noopener" aria-label="Instagram">' + ICON.ig + '</a>');
      if (safeHttps(C.links.linkedin)) L.push('<a class="ibtn" href="' + esc(C.links.linkedin) + '" target="_blank" rel="noopener" aria-label="LinkedIn">' + ICON.li + '</a>');
      if (safeHttps(C.links.website)) L.push('<a class="ibtn" href="' + esc(C.links.website) + '" target="_blank" rel="noopener" aria-label="' + esc(T('Web sitesi')) + '">' + ICON.web + '</a>');
      var stats = [];
      if (C.members != null) stats.push([N(C.members), T('üye')]);
      if (C.up) stats.push([N(C.up.length), T('yaklaşan etkinlik')]);
      if (C.past) stats.push([N(C.past.length), T('geçmiş etkinlik')]);
      if (C.sponsors.length) stats.push([N(C.sponsors.length), T('sponsor')]);
      var tabs = [['up', T('Yaklaşan')], ['past', T('Geçmiş')]];
      if (C.posts.length) tabs.push(['posts', T('Duyurular')]);
      if (C.sponsors.length) tabs.push(['sp', T('Sponsorlar')]);
      if (!tabs.some(function (t) { return t[0] === C.tab; })) C.tab = 'up';
      var main;
      if (!C.up) main = '<div class="grid2">' + skel(2) + '</div>';
      else if (C.tab === 'up') main = C.up.length ? '<div class="grid2">' + C.up.map(function (e) { return evCard(e, e.place); }).join('') + '</div>' : empty(T('Yaklaşan etkinlik yok.'));
      else if (C.tab === 'past') main = C.past.length ? '<div class="grid2">' + C.past.slice(0, 24).map(function (e) { return evCard(e, e.place); }).join('') + '</div>' : empty(T('Geçmiş etkinlik yok.'));
      else if (C.tab === 'posts') main = '<div class="posts">' + C.posts.map(function (p) { return '<article class="card post"><small>' + esc(new Date(p.created_at).toLocaleDateString(LOC(), { day: 'numeric', month: 'long', year: 'numeric' })) + '</small><h3>' + esc(p.title) + '</h3>' + (p.body ? '<p>' + esc(p.body) + '</p>' : '') + '</article>'; }).join('') + '</div>';
      else main = '<div class="card"><div class="pills">' + spPills() + '</div></div>';
      function spPills() { return C.sponsors.map(function (s) { var su = safeHttps(s.url); return su ? '<a class="pill" href="' + esc(su) + '" target="_blank" rel="noopener">' + esc(s.name) + '</a>' : pill(s.name); }).join(''); }
      $app.innerHTML = '<div class="banner" style="background:' + clubGrad(c.color) + '"></div>' +
        '<div class="chead"><span class="logo-sq xl" style="background:' + cssColor(c.color, '#7C3AED') + ';color:' + textOn(c.color) + '">' + esc(c.short || initials(c.name)) + '</span>' +
        '<div class="chead-t"><h1 class="h1">' + esc(c.name) + (c.official ? ' <span class="pill">' + esc(T('Resmî kulüp')) + '</span>' : '') + '</h1><p class="muted">' + esc([c.about, where].filter(Boolean).join(' · ')) + '</p></div>' +
        '<div class="chead-a">' + L.join('') + memberBtn(C.role, 'btn sm') + '</div></div>' +
        (C.err ? '<div class="err" role="alert">' + esc(C.err) + '</div>' : '') +
        '<div class="stats">' + (stats.length ? stats.map(function (s) { return '<div class="stat"><b>' + esc(s[0]) + '</b><small>' + esc(s[1]) + '</small></div>'; }).join('') : skel(3, 84)) + '</div>' +
        '<div class="tabs2" role="tablist">' + tabs.map(function (t) { return '<button type="button" role="tab" class="chip2" aria-selected="' + (C.tab === t[0]) + '" aria-pressed="' + (C.tab === t[0]) + '" data-tab2="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>' +
        '<div class="cbody"><div role="tabpanel">' + main + '</div>' +
        (C.sponsors.length ? '<aside><section class="card side"><h2 class="h3">' + esc(T('Destekleyenler')) + '</h2><div class="pills">' + spPills() + '</div></section></aside>' : '<aside></aside>') + '</div>';
      bindAll('[data-tab2]', function (e) { C.tab = e.currentTarget.getAttribute('data-tab2'); render(); });
      bindMember($app, c.id, function (role, err) { C.role = role; C.err = err || null; render(); });
    }
    if (!sb) return;
    var clubP = C.club ? Promise.resolve(C.club)
      : soft(sb.from('clubs').select('id,slug,name,short,color,about,university,official,kind').eq('slug', slug).maybeSingle(), null);
    Promise.all([clubP, sessionP]).then(function (r) {
      // Derlemedeki bilgi eski olabilir: güncelini oku (kulüp kapandıysa bulunamadı)
      return (C.club ? soft(sb.from('clubs').select('id,slug,name,short,color,about,university,official,kind').eq('id', C.club.id).maybeSingle(), null) : Promise.resolve(r[0])).then(function (fresh) {
        if (!fresh) { $app.innerHTML = notFound(T('Kulüp bulunamadı'), T('Kulüp kaldırılmış ya da link hatalı olabilir.')); return; }
        C.club = fresh; document.title = fresh.name + ' · icap';
        render();
        var id = fresh.id, auth = !!SESSION;
        return Promise.all([
          soft(sb.from('club_stats').select('members').eq('club_id', id).maybeSingle(), null).then(function (x) { C.members = x ? x.members : null; }),
          soft(sb.from('events').select(EV_COLS).eq('club_id', id).gte('starts_at', new Date(Date.now() - 365 * 864e5).toISOString()).order('starts_at').limit(300), []).then(function (rows) {
            rows = rows.filter(function (e) { return e.clubs; });
            C.up = rows.filter(function (e) { return !ended(e); });
            C.past = rows.filter(ended).reverse();
          }),
          soft(sb.from('clubs').select('instagram,linkedin,website').eq('id', id).maybeSingle(), null).then(function (x) { C.links = x || {}; }), // 035; yoksa boş
          auth ? soft(sb.from('club_sponsors').select('name,url').eq('club_id', id).order('created_at').limit(24), []).then(function (x) { C.sponsors = x; }) : 0,
          auth ? soft(sb.from('club_posts').select('id,title,body,created_at').eq('club_id', id).order('created_at', { ascending: false }).limit(20), []).then(function (x) { C.posts = x; }) : 0,
          auth ? memberRole(id).then(function (x) { C.role = x; }) : 0,
        ].map(function (j) { return Promise.resolve(j).catch(function () {}); })).then(render);
      });
    });
  }

  // ------------------------------------------------------------------ Kampüs sayfası /u/<kimlik>/
  function pageCampus(uid) {
    var u = findUni(uid);
    if (!u) { $app.innerHTML = notFound(T('Kampüs bulunamadı'), ''); return; }
    // 404.html üzerinden gelindiyse (sayfa henüz üretilmemiş) iskelet burada çizilir; build.py campus_page ile aynı yapı
    if (!document.getElementById('week')) {
      document.title = u[2] + ' · icap';
      $app.innerHTML = '<section class="uhead"><div><p class="eyebrow">' + esc(T('KAMPÜS') + (u[4] ? ' · ' + u[4].toLocaleUpperCase(LOC()) : '')) + '</p><h1 class="h1">' + esc(u[1]) + '</h1>' +
        '<p class="muted">' + esc(T('Kampüsteki kulüplerin etkinlikleri ve kulüp sayfaları.')) + '</p></div>' +
        '<div class="ustats"><div class="ustat"><b>–</b><small>' + esc(T('kulüp')) + '</small></div><div class="ustat"><b>–</b><small>' + esc(T('bu hafta')) + '</small></div></div></section>' +
        '<div class="shead"><h2 class="h2">' + esc(T('Bu hafta')) + '</h2><a class="more" href="' + ROOT + '?u=' + encodeURIComponent(u[0]) + '">' + esc(T('Tümünü gör →')) + '</a></div>' +
        '<div class="grid4" id="week">' + skel(4) + '</div><h2 class="h2">' + esc(T('Kulüpler')) + '</h2><div class="grid4 tiles" id="uclubs"></div>' +
        '<div class="sks"><div><p>' + esc(T('SKS için')) + '</p><b>' + esc(T('Kulüp onayları, etkinlik izinleri ve katılım raporları.')) + '</b></div><a class="btn-lime" href="' + ROOT + 'sks/">' + esc(T('SKS paneline git')) + '</a></div>';
    }
    if (!sb) return;
    Promise.all([loadUpcoming(), soft(sb.from('clubs').select('id,slug,name,short,color,university,kind').eq('status', 'active').order('name').limit(5000), [])]).then(function (r) {
      var evs = r[0].filter(function (e) { return evUni(e) === u[0]; });
      var clubs = r[1].filter(function (c) { return c.slug && uniId(c.university) === u[0]; });
      var weekEnd = Date.now() + 7 * 864e5, week = evs.filter(function (e) { return Date.parse(e.starts_at) < weekEnd; });
      var up = {}; evs.forEach(function (e) { var k = (e.clubs || {}).id; if (k) up[k] = (up[k] || 0) + 1; });
      var st = document.querySelectorAll('.ustat b');
      if (st[0]) st[0].textContent = N(clubs.length);
      if (st[1]) st[1].textContent = N(week.length);
      document.getElementById('week').innerHTML = week.length ? week.slice(0, 8).map(function (e) { return evCard(e, (e.clubs || {}).name); }).join('') : empty(T('Bu hafta etkinlik yok.'));
      return loadMembers(clubs.map(function (c) { return c.id; })).then(function (m) {
        document.getElementById('uclubs').innerHTML = clubs.length ? clubs.map(function (c) { return clubTile(c, m[c.id] || 0, up[c.id] || 0); }).join('') : empty(T('Bu kampüste henüz kulüp yok.'));
      });
    });
  }

  // ------------------------------------------------------------------ Kulüpler /k/ ve kampüsler /u/
  function pageClubs() {
    var sel = document.getElementById('campus'), qi = document.getElementById('q'), $l = document.getElementById('list');
    var K = { clubs: null, m: {}, up: {}, campus: initialCampus(), q: '' };
    fillCampusSelect(sel, [], K.campus);
    sel.onchange = function () { K.campus = sel.value; saveCampus(K.campus); render(); };
    qi.oninput = function () { K.q = qi.value; render(); };
    function render() {
      if (!K.clubs) return;
      var f = fold(K.q.trim());
      var list = K.clubs.filter(function (c) { return (!K.campus || uniId(c.university) === K.campus) && (!f || fold(c.name + ' ' + (c.short || '')).indexOf(f) >= 0); });
      document.getElementById('sub').textContent = T('{n} kulüp', { n: N(list.length) });
      $l.innerHTML = list.length ? list.map(function (c) { return clubTile(c, K.m[c.id] || 0, K.up[c.id] || 0); }).join('') : empty(T('Aramaya uyan kulüp yok.'));
    }
    if (!sb) return;
    Promise.all([loadClubs(), loadUpcoming()]).then(function (r) {
      K.clubs = r[0];
      r[1].forEach(function (e) { var k = (e.clubs || {}).id; if (k) K.up[k] = (K.up[k] || 0) + 1; });
      fillCampusSelect(sel, K.clubs, K.campus);
      return loadMembers(K.clubs.map(function (c) { return c.id; })).then(function (m) { K.m = m; render(); });
    });
  }
  function pageCampuses() {
    // Liste derlemede üretilir; ABD ziyaretçisinde yalnızca ABD kampüsleri, aksi halde yalnızca diğerleri
    var a = document.querySelectorAll('#list [data-us]');
    var shown = 0;
    for (var i = 0; i < a.length; i++) { if ((a[i].getAttribute('data-us') === '1') !== US) a[i].classList.add('hide'); else shown++; }
    if (!shown) document.getElementById('list').insertAdjacentHTML('beforeend', empty(T('Şu an listelenecek kampüs yok.')));
  }

  // ------------------------------------------------------------------ Davet linki /d/?k=KOD
  function pageInvite(code) {
    if (!code || !sb) { $app.innerHTML = '<div class="err">' + esc(T('Davet kodu bulunamadı ya da buluşma sona erdi.')) + '</div>'; return; }
    sessionP.then(function () {
      return sb.rpc('open_invite', { p_code: code }).then(function (x) {
        if (x.error || !x.data) { $app.innerHTML = '<div class="err">' + esc(T('Davet kodu bulunamadı ya da buluşma sona erdi.')) + '</div>'; return; }
        // Girişliyse davet kaydedilir ve buluşma açılır; girişsizse özet ve kod gösterilir
        if (SESSION) return loadEvent(x.data.id);
        var d = x.data;
        if ($sticky) $sticky.classList.add('hide');
        $app.innerHTML = '<div class="card invite"><p class="muted">' + esc(T('{who} seni davet etti', { who: d.host_name || T('Bir arkadaşın') })) + '</p>' +
          '<h1 class="h2" style="margin:6px 0">' + esc(d.title) + '</h1><p>' + esc(fmtDate(d.starts_at, d.tz)) + ' · ' + esc(fmtTime(d.starts_at, d.tz)) + ' · ' + esc(d.place) + (d.venue_type === 'food' ? ' · ' + esc(T('Yemekte')) : '') + '</p>' +
          // Sabit (güvenilir) metin: içinde yalnızca <b> var, kullanıcı içeriği yok
          '<p style="margin-top:14px">' + T('Katılmak için icap uygulamasında <b>Bildirimler → Davet kodun mu var?</b> kısmına bu kodu gir:') + '</p>' +
          '<p class="code-big">' + esc(code) + '</p></div>';
      });
    }).catch(function () { $app.innerHTML = '<div class="err">' + esc(T('Bağlantı hatası. İnternetini kontrol et.')) + '</div>'; });
  }

  // ------------------------------------------------------------------ Örnek veri katmanı (yalnızca build --sample)
  function sampleClient(DB) {
    function val(v) { return typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? Date.parse(v) : v; }
    function q(table) {
      var rows = (DB[table] || []).slice(), single = false, cols = '', lim = null;
      var api = {
        select: function (c) { cols = c || ''; return api; },
        eq: function (k, v) { rows = rows.filter(function (r) { return String(r[k]) === String(v); }); return api; },
        neq: function (k, v) { rows = rows.filter(function (r) { return String(r[k]) !== String(v); }); return api; },
        gte: function (k, v) { rows = rows.filter(function (r) { return val(r[k]) >= val(v); }); return api; },
        in: function (k, a) { rows = rows.filter(function (r) { return a.indexOf(r[k]) >= 0; }); return api; },
        order: function (k, o) { var d = o && o.ascending === false ? -1 : 1; rows.sort(function (a, b) { return val(a[k]) > val(b[k]) ? d : val(a[k]) < val(b[k]) ? -d : 0; }); return api; },
        limit: function (n) { lim = n; return api; },
        maybeSingle: function () { single = true; return api; },
        upsert: function () { return Promise.resolve({ error: { message: 'Örnek veri: değişiklik kaydedilmez' } }); },
        delete: function () { return { match: function () { return Promise.resolve({ error: { message: 'Örnek veri: değişiklik kaydedilmez' } }); } }; },
        then: function (ok, bad) {
          var out = (lim != null ? rows.slice(0, lim) : rows).map(function (r) {
            var o = Object.assign({}, r);
            if (table === 'events' && /clubs\(/.test(cols)) o.clubs = (DB.clubs || []).filter(function (c) { return c.id === r.club_id; })[0] || null;
            return o;
          });
          return Promise.resolve({ data: single ? out[0] || null : out, error: null }).then(ok, bad);
        },
      };
      return api;
    }
    var no = function () { return Promise.resolve({ data: {}, error: { message: 'Örnek veri: giriş kapalı' } }); };
    return { from: q, rpc: function () { return Promise.resolve({ data: null, error: { message: 'sample' } }); },
      auth: { getSession: function () { return Promise.resolve({ data: { session: null }, error: null }); }, signUp: no, signInWithPassword: no, resetPasswordForEmail: no, signOut: no } };
  }

  // ------------------------------------------------------------------ Yönlendirme
  // Sayfa türü derlemeden (CFG.page) ya da 404.html üzerinden gelen adresten: e/<id>, k/<kısa-ad>, u/<kimlik>, d/
  function route() {
    var path = location.pathname, rp = ROOT;
    try { rp = new URL(ROOT, location.href).pathname; } catch (e) { /* yok say */ }
    var rel = path.indexOf(rp) === 0 ? path.slice(rp.length) : path.replace(/^\//, '');
    var m;
    if ((m = rel.match(/^e\/([0-9a-f-]{36})/i))) return ['event', m[1]];
    if ((m = rel.match(/^k\/([^/]+)\/?$/))) return ['club', decodeURIComponent(m[1])];
    if (/^k\/?$/.test(rel)) return ['clubs'];
    if ((m = rel.match(/^u\/([^/]+)\/?$/))) return ['campus', decodeURIComponent(m[1])];
    if (/^u\/?$/.test(rel)) return ['campuses'];
    if (/^d\/?$/.test(rel)) return ['invite'];
    if (/^biletler\/?$/.test(rel)) return ['tickets'];
    return ['home'];
  }

  // ------------------------------------------------------------------ Biletlerim
  // Uygulamayla aynı veritabanı: biletin kodu da QR'ı da aynı; uygulamadaki kapı tarayıcısı bunu okutur.
  // Kapıda okutulunca (registrations güncellenir) bu sayfa canlı olarak "Giriş yapıldı"ya döner.
  function pageTickets() {
    var $list = document.getElementById('list'); if (!$list) return;
    var TK = { rows: null, err: null, ask: null, busy: null };
    var COLS = 'id,status,ticket_code,event_id,events(id,title,place,starts_at,ends_at,tz,category,cover_url,online,clubs!events_club_id_fkey(name),host_name,kind)';
    function load() {
      return sb.from('registrations').select(COLS).eq('user_id', SESSION.user.id).neq('status', 'cancelled').then(function (r) {
        if (r.error) throw r.error;
        TK.rows = (r.data || []).filter(function (x) { return x.events; }); TK.err = null; render();
      }).catch(function () { TK.err = T('Biletler yüklenemedi. Bağlantını kontrol edip sayfayı yenile.'); render(); });
    }
    function card(x) {
      var ev = x.events, ok = x.status === 'approved' || x.status === 'checked_in', inside = x.status === 'checked_in';
      var label = { approved: ['Bilet hazır', 'green'], checked_in: ['Giriş yapıldı', 'green'], pending: ['Onay bekleniyor', 'orange'], waitlist: ['Bekleme listesinde', 'pink'] }[x.status] || ['', ''];
      var host = (ev.clubs && ev.clubs.name) || ev.host_name || '';
      var body = ok
        ? (inside ? '<div class="in-ok" role="status">✓ ' + esc(T('Kapıda okutuldu · içeridesin')) + '</div>' : '') +
          '<div class="qr" data-qr="' + esc(x.ticket_code) + '" role="img" aria-label="QR ' + esc(x.ticket_code) + '"></div><div class="code">' + esc(x.ticket_code) + '</div>'
        : '<div class="wait">' + esc(x.status === 'pending'
          ? T('Kulüp kaydını onayladığında QR biletin burada görünecek. Bu sayfayı kaydet ya da sonra tekrar aç.')
          : T('Etkinlik dolu; bekleme listesindesin. Yer açılırsa biletin burada görünecek.')) + '</div>';
      var asking = TK.ask === x.id;
      var acts = '<div class="acts"><a href="' + ROOT + 'e/' + esc(ev.id) + '/">' + esc(T('Etkinliğe git')) + '</a>' +
        (!inside ? (asking
          ? '<span style="display:flex;gap:16px"><button type="button" data-no="' + esc(x.id) + '">' + esc(T('Vazgeç')) + '</button><button type="button" class="danger" data-yes="' + esc(x.id) + '"' + (TK.busy ? ' disabled' : '') + '>' + esc(T('İptal et')) + '</button></span>'
          : '<button type="button" class="danger" data-ask="' + esc(x.id) + '">' + esc(T('Kaydımı iptal et')) + '</button>') : '') + '</div>' +
        (asking ? '<p class="note" style="padding:0 18px 14px;margin:0">' + esc(T('Kaydın iptal edilsin mi? Yerin başkasına açılır.')) + '</p>' : '');
      return '<article class="ticket' + (inside ? ' in' : '') + '"><div class="head" style="background:' + grad(ev.category) + (DARK[ev.category] ? ';color:#15111F' : '') + '">' +
        '<small>' + esc(T('İCAP BİLETİ')) + (host ? ' · ' + esc(host) : '') + '</small><b>' + esc(ev.title) + '</b></div>' + body +
        '<div class="foot"><span>' + esc(fmtDate(ev.starts_at, ev.tz)) + ' · ' + esc(fmtTime(ev.starts_at, ev.tz)) + (ev.place ? ' · ' + esc(ev.place) : '') + '</span><span class="chip ' + label[1] + '">' + esc(label[0] ? T(label[0]) : '') + '</span></div>' + acts + '</article>';
    }
    function render() {
      if (TK.err) { $list.innerHTML = '<div class="card center muted" role="alert">' + esc(TK.err) + '</div>'; return; }
      if (!TK.rows) return;
      var up = TK.rows.filter(function (x) { return !ended(x.events); }).sort(function (a, b) { return a.events.starts_at.localeCompare(b.events.starts_at); });
      var past = TK.rows.filter(function (x) { return ended(x.events); }).sort(function (a, b) { return b.events.starts_at.localeCompare(a.events.starts_at); });
      if (!up.length && !past.length) {
        $list.innerHTML = '<div class="card center" style="padding:32px"><h2 style="margin:0 0 6px">' + esc(T('Henüz biletin yok')) + '</h2><p class="muted">' + esc(T('Bir etkinliğe katıldığında QR biletin burada görünür.')) + '</p>' +
          '<a class="btn" style="text-decoration:none;max-width:280px;margin:12px auto 0" href="' + ROOT + '">' + esc(T('Etkinlik keşfet')) + '</a></div>';
        return;
      }
      $list.innerHTML = (up.length ? '<div class="tickets">' + up.map(card).join('') + '</div><p class="note">' + esc(T('Kapıda bu QR kodu göster. Ekran parlaklığını artırırsan daha hızlı okunur.')) + '</p>' : '') +
        (past.length ? '<details class="past"' + (up.length ? '' : ' open') + '><summary>' + esc(T('Geçmiş biletler ({n})', { n: past.length })) + '</summary><ul>' +
          past.map(function (x) { return '<li><a href="' + ROOT + 'e/' + esc(x.events.id) + '/"><span>' + esc(x.events.title) + '</span><small>' + esc(fmtDate(x.events.starts_at, x.events.tz)) + ' · ' + esc(T({ checked_in: 'Giriş yapıldı', approved: 'Bilet hazır', pending: 'Onay bekleniyor', waitlist: 'Bekleme listesinde' }[x.status] || '')) + '</small></a></li>'; }).join('') + '</ul></details>' : '');
      var qs = $list.querySelectorAll('[data-qr]');
      for (var i = 0; i < qs.length; i++) if (window.qrcode) { var q = window.qrcode(0, 'M'); q.addData(qs[i].getAttribute('data-qr')); q.make(); qs[i].innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }
      $list.querySelectorAll('[data-ask]').forEach(function (b) { b.onclick = function () { TK.ask = b.getAttribute('data-ask'); render(); }; });
      $list.querySelectorAll('[data-no]').forEach(function (b) { b.onclick = function () { TK.ask = null; render(); }; });
      $list.querySelectorAll('[data-yes]').forEach(function (b) { b.onclick = function () { cancel(b.getAttribute('data-yes')); }; });
    }
    // Uygulamadaki "Kaydımı iptal et" ile aynı: durum cancelled olur, yer bekleme listesine açılır (sunucu, 033)
    function cancel(id) {
      if (TK.busy) return;
      TK.busy = id; render();
      sb.from('registrations').update({ status: 'cancelled' }).eq('id', id).eq('user_id', SESSION.user.id).then(function (r) {
        TK.busy = null; TK.ask = null;
        if (r.error) { TK.err = trErr(r.error.message); render(); return; }
        TK.rows = TK.rows.filter(function (x) { return x.id !== id; }); render();
      });
    }
    sessionP.then(function () {
      if (!SESSION || !sb) {
        $list.innerHTML = '<div class="card center" style="padding:32px"><h2 style="margin:0 0 6px">' + esc(T('Biletlerini görmek için giriş yap')) + '</h2><p class="muted">' + esc(T('Uygulamadan ya da siteden aldığın bütün biletler burada; aynı hesapla giriş yap.')) + '</p>' +
          '<button type="button" class="btn" id="tklogin" style="max-width:280px;margin:12px auto 0">' + esc(T('Giriş yap')) + '</button></div>';
        var b = document.getElementById('tklogin'); if (b) b.onclick = function () { openAuth({ onAuthed: function () { location.reload(); } }); };
        return;
      }
      load();
      // Canlı: kapıda okutulunca, kulüp onaylayınca ya da bekleme listesinden yer açılınca bilet anında güncellenir
      try {
        sb.channel('my-tickets-' + SESSION.user.id)
          .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations', filter: 'user_id=eq.' + SESSION.user.id }, function () { load(); })
          .subscribe();
      } catch (e) { /* canlı güncelleme yoksa sayfa yenilenince güncellenir */ }
      // Sekmeye dönünce tazele (telefon kilitlenip açıldığında)
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') load(); });
    });
  }
  hydrateHeader();
  var R = route(), page = CFG.page || R[0];
  if (page === 'event' && CFG.eventId) R = ['event', CFG.eventId];
  var invite = page === 'invite' ? (new URLSearchParams(location.search).get('k') || '').toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
  if (!$app) return;
  if (page === 'event' && R[1]) loadEvent(R[1]);
  else if (page === 'invite') pageInvite(invite);
  else if (page === 'tickets') pageTickets();
  else if (page === 'club') pageClub(R[1] || (CFG.club || {}).slug);
  else if (page === 'campus') pageCampus(CFG.uni || R[1]);
  else if (page === 'clubs' && document.getElementById('list')) pageClubs();
  else if (page === 'campuses' && document.getElementById('list')) pageCampuses();
  else if (page === 'home' && document.getElementById('days')) pageHome();
  else if (page === 'home') $app.innerHTML = notFound(T('Sayfa bulunamadı'), ''); // 404 üzerinden bilinmeyen adres
  else $app.innerHTML = notFound();
  if ($sticky && page !== 'event' && page !== 'invite') $sticky.classList.add('hide');
})();
