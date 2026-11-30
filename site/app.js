/* icap web davet sayfası — uygulaması olmayan öğrenci de etkinliği görür, kaydolur, QR biletini alır. */
(function () {
  'use strict';
  var CFG = window.ICAP || {};
  var ROOT = CFG.root || './';
  var URL_ = 'https://jjbhkvkrxcqxphocvzir.supabase.co';
  var KEY = 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp';
  var sb = window.supabase && window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'icap-web-auth' } });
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
    'Üniversiten (isteğe bağlı)': 'Your university (optional)',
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
    'Tarih': 'Date', 'Yer': 'Location', 'Yol tarifi al →': 'Get directions →',
    'Etkinlik sona erdi': 'This event has ended',
    '{n} kişi katıldı': '{n} people attended',
    '{n} kişi geliyor': '{n} people going',
    'Yeni açıldı, ilk gelenlerden ol': 'Just opened. Be one of the first!',
    'Dolu': 'Full', '{n} yer': '{n} spots left',
    'Kampüs dışı': 'Off campus', 'SKS onaylı': 'Approved by Student Affairs', 'Resmî kulüp': 'Official club', 'Ekip': 'Crew', 'Buluşma': 'Meetup',
    'Yemekte': 'Over a meal', 'İkram var': 'Free food', 'Online': 'Online', 'Kayıtlar kulüp onayıyla kesinleşir': 'Sign-ups are confirmed once the club approves',
    'Sona erdi': 'Ended', 'Arkadaşına gönder': 'Send to a friend',
    'Bekleme listesine gir': 'Join the waitlist', 'Katılım iste': 'Request to join', 'Katıl': 'Join',
    'Fiyat': 'Price', 'Ücretsiz': 'Free',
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
  };
  // T('Türkçe metin', {n: 3}) → dil İngilizceyse karşılığı; {ad} yer tutucuları düz metinle doldurulur (HTML'e giderken esc gerekir)
  function T(s, v) {
    var r = (isEn() && D[s]) || s;
    return v ? r.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? String(v[k]) : m; }) : r;
  }

  var GRAD = {
    Teknoloji: ['#5B21B6', '#7C3AED', '#22D3EE'], 'Müzik': ['#FF3D8B', '#FF8A00'], Spor: ['#C6F432', '#22D3EE'],
    Kariyer: ['#FF8A00', '#FF3D8B'], Sanat: ['#15111F', '#7C3AED'],
    'Doğa': ['#065F46', '#16A34A', '#22D3EE'], Bilim: ['#1E3A8A', '#2563EB', '#22D3EE'],
    'Gönüllülük': ['#BE123C', '#F43F5E', '#FDBA74'], 'Gezi': ['#0369A1', '#0EA5E9', '#FDE047'], 'Oyun': ['#4C1D95', '#C026D3', '#22D3EE'], 'Sahne': ['#7F1D1D', '#DC2626', '#F59E0B'], 'Söyleşi': ['#134E4A', '#0D9488', '#C6F432'], 'Maneviyat': ['#1E1B4B', '#4338CA', '#FBBF24'],
  };
  var DARK = { Spor: true };
  // Online platform adları (030; bağlantının kendisi yalnızca kaydı kesinleşene ayrı tablodan gelir)
  var PLAT = { zoom: 'Zoom', meet: 'Google Meet', teams: 'Microsoft Teams', youtube: 'YouTube', twitch: 'Twitch', discord: 'Discord', webex: 'Webex', other: 'Online' };
  var ICON = {
    video: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="14" height="12" rx="3"/><path d="M16 10l6-3v10l-6-3z"/></svg>',
    cal:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="4"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    pin: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7C3AED" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    user: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    school: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5"/></svg>',
    mail: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/></svg>',
    lock: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    wa: '<svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
  };

  // CSS içine giden değerler: yalnızca https görsel adresi ve hex renk (stil enjeksiyonuna kapalı)
  function cssUrl(u) { u = String(u || ''); if (!/^https:\/\//.test(u)) return ''; try { u = encodeURI(decodeURI(u)); } catch (e) { return ''; } return u.replace(/['"()\\\s]/g, function (c) { return '%' + c.charCodeAt(0).toString(16).toUpperCase(); }); }
  function cssColor(c, d) { return /^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : d; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function grad(cat) { var g = GRAD[cat] || GRAD.Teknoloji; return 'linear-gradient(135deg,' + g.join(',') + ')'; }
  // Etkinlik saati kendi kampüsünün saat dilimiyle (ABD'de eyaletin saati) gösterilir
  var ABBR = { 'America/New_York': 'ET', 'America/Chicago': 'CT', 'America/Denver': 'MT', 'America/Phoenix': 'MT', 'America/Los_Angeles': 'PT', 'America/Anchorage': 'AKT', 'Pacific/Honolulu': 'HT' };
  function TZo(tz) { return { timeZone: tz || 'Europe/Istanbul' }; }
  function fmtDate(iso, tz) {
    var d = new Date(iso);
    var wd = d.toLocaleDateString(LOC(), Object.assign({ weekday: 'long' }, TZo(tz)));
    var dm = d.toLocaleDateString(LOC(), Object.assign({ day: 'numeric', month: 'long' }, TZo(tz)));
    return wd + ', ' + dm;
  }
  function fmtTime(iso, tz) { return new Date(iso).toLocaleTimeString(LOC(), Object.assign(isEn() ? { hour: 'numeric', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit' }, TZo(tz))) + (ABBR[tz] ? ' ' + ABBR[tz] : ''); }
  var TZ = TZo();
  function mon(iso) { return new Date(iso).toLocaleDateString(LOC(), Object.assign({ month: 'short' }, TZ)).toLocaleUpperCase(LOC()).replace('.', ''); }
  function day(iso) { return new Date(iso).toLocaleDateString(LOC(), Object.assign({ day: 'numeric' }, TZ)); }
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
  // Davet kaynağı (Interaction Capture · Invite): WhatsApp linki, afişteki QR ya da doğrudan web
  // Üniversiteler (YÖK listesi; build.py sayfaya gömer): [id, ad, kısaltma, tür]
  var UNIS = window.ICAP_UNIS || [];
  function fold(s) { return String(s || '').toLocaleLowerCase('tr-TR').replace(/[çğıöşüâîû]/g, function (c) { return { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' }[c]; }); }
  // "ODTÜ · ODTÜ Yapay Zekâ Kulübü" tekrarını önle: kulüp adı zaten kampüsle başlıyorsa kampüsü yazma
  function campusClub(c) {
    c = c || {};
    var short = (findUni(c.university) || [])[2] || '', name = c.name || '';
    if (!short || name.toLocaleLowerCase('tr').indexOf(short.toLocaleLowerCase('tr')) === 0) return name;
    return short + ' · ' + name;
  }
  function findUni(v) {
    if (!v) return null;
    for (var i = 0; i < UNIS.length; i++) if (UNIS[i][0] === v) return UNIS[i];
    var f = fold(v);
    for (var j = 0; j < UNIS.length; j++) if (fold(UNIS[j][2]) === f || fold(UNIS[j][1]) === f) return UNIS[j];
    return null;
  }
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
  function uniField() {
    var u = S.uni ? findUni(S.uni) : null;
    return '<label class="field">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/></svg>' +
      '<input id="uniq" type="text" placeholder="' + esc(T('Üniversiten (isteğe bağlı)')) + '" autocomplete="off" value="' + esc(u ? u[1] : (S.uniText || '')) + '">' +
      (u ? '<span class="ok">✓</span>' : '') + '</label><div id="unisug" class="sug"></div>';
  }
  function bindUni() {
    var inp = document.getElementById('uniq'), box = document.getElementById('unisug');
    if (!inp) return;
    inp.oninput = function () {
      S.uni = null; S.uniText = inp.value;
      var ok = inp.parentNode.querySelector('.ok'); if (ok) ok.remove();
      var list = searchUnis(inp.value);
      box.innerHTML = list.map(function (u) {
        return '<button type="button" data-u="' + u[0] + '"><b>' + esc(u[1]) + '</b><small>' + esc(TYPE[u[3]] ? T(TYPE[u[3]]) : '') + '</small></button>';
      }).join('');
      var bs = box.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) bs[i].onclick = function (e) { S.uni = e.currentTarget.getAttribute('data-u'); S.uniText = ''; box.innerHTML = ''; inp.value = findUni(S.uni)[1]; inp.insertAdjacentHTML('afterend', '<span class="ok">✓</span>'); };
    };
  }
  function source() { var k = new URLSearchParams(location.search).get('k'); return k === 'wa' ? 'whatsapp' : k === 'qr' ? 'poster' : 'web'; }

  // ------------------------------------------------------------------ Etkinlik sayfası
  var S = { ev: null, going: 0, session: null, reg: null, tab: 'signup', busy: false, err: null, showForm: false };

  function cover(ev) {
    if (ev.cover_url) {
      var u = cssUrl(ev.cover_url);
      return '<div class="poster"><div class="poster-bg" style="background-image:url(&quot;' + u + '&quot;)"></div><img src="' + esc(u) + '" alt="' + esc(T('{t} afişi', { t: ev.title })) + '"></div>';
    }
    var word = ev.title.split(':')[0].split(' ').slice(0, 2).join('<br>');
    var c = ev.clubs || (ev.kind === 'meetup' ? { name: ev.host_name || T('Bir öğrenci'), short: '', color: '#7C3AED' } : {});
    return '<div class="cover' + (DARK[ev.category] ? ' dark' : '') + '" style="background:' + grad(ev.category) + '">' +
      '<div class="word">' + word.split('<br>').map(esc).join('<br>') + '</div>' +
      '<div class="club"><i style="background:' + cssColor(c.color, '#C6F432') + '">' + esc(c.short || '') + '</i>' + esc(c.name || '') + '</div></div>';
  }

  function ticketHtml() {
    var ev = S.ev, r = S.reg, ok = r.status === 'approved' || r.status === 'checked_in';
    var label = { approved: ['Bilet hazır', 'green'], checked_in: ['Giriş yapıldı', 'green'], pending: ['Onay bekleniyor', 'orange'], waitlist: ['Bekleme listesinde', 'pink'] }[r.status] || ['', ''];
    var body = ok
      ? '<div class="qr" id="qr"></div><div class="code">' + esc(r.ticket_code) + '</div>'
      : '<div class="wait">' + esc(r.status === 'pending'
        ? T('Kulüp kaydını onayladığında QR biletin burada görünecek. Bu sayfayı kaydet ya da sonra tekrar aç.')
        : T('Etkinlik dolu; bekleme listesindesin. Yer açılırsa biletin burada görünecek.')) + '</div>';
    return '<div class="ticket"><div class="head" style="background:' + grad(ev.category) + (DARK[ev.category] ? ';color:#15111F' : '') + '">' +
      '<small>' + esc(T('İCAP BİLETİ')) + '</small><b>' + esc(ev.title) + '</b></div>' + body +
      '<div class="foot"><span>' + esc(fmtDate(ev.starts_at, ev.tz)) + ' · ' + esc(fmtTime(ev.starts_at, ev.tz)) + '</span><span class="chip ' + label[1] + '">' + esc(label[0] ? T(label[0]) : '') + '</span></div></div>' +
      (ok ? '<p class="note">' + esc(T('Kapıda bu QR kodu göster. Ekran görüntüsü de olur.')) + '</p>' : '');
  }

  // Kayıt formundaki açık rıza: "Aydınlatma Metni" / "Privacy Notice" ifadesi gizlilik sayfasına bağlantı olur
  function consentHtml() {
    var en = isEn(), name = T('Aydınlatma Metni');
    var text = (en ? (window.ICAP_CONSENT_EN || window.ICAP_CONSENT) : window.ICAP_CONSENT) || '';
    return '<a href="' + ROOT + (en ? 'en/privacy/' : 'kvkk/') + '" target="_blank" rel="noopener">' + esc(name) + '</a>' + esc(text.replace(name, ''));
  }

  function formHtml() {
    var su = S.tab === 'signup';
    return '<div class="card" id="form"><h2>' + esc(su ? T('Hesap aç, yerini ayır') : T('Giriş yap')) + '</h2>' +
      '<p class="sub">' + esc(su ? T('30 saniye sürer. Aynı hesapla icap uygulamasına da girersin.') : T('icap hesabınla giriş yap.')) + '</p>' +
      '<div class="tabs"><button data-tab="signup" class="' + (su ? 'on' : '') + '">' + esc(T('Yeni hesap')) + '</button><button data-tab="login" class="' + (su ? '' : 'on') + '">' + esc(T('Giriş yap')) + '</button></div>' +
      (su ? field('name', ICON.user, T('Ad Soyad'), 'text', 'name') + uniField() + field('dept', ICON.school, T('Bölüm (ör. Bilgisayar Müh.)'), 'text', 'organization-title') : '') +
      field('email', ICON.mail, T('E-posta'), 'email', 'email') +
      field('pw', ICON.lock, su ? T('Şifre (en az 6 karakter)') : T('Şifre'), 'password', su ? 'new-password' : 'current-password') +
      (su ? '<label class="consent"><input type="checkbox" id="kvkk"><span>' + consentHtml() + '</span></label>' : '') +
      (S.err ? '<div class="err">' + esc(S.err) + '</div>' : '') +
      (S.info ? '<div class="err" style="background:var(--tint-l);color:var(--lime-d)">' + esc(S.info) + '</div>' : '') +
      '<button class="btn" id="go"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? '<span class="spin"></span>' : esc(su ? T('Hesap aç ve katıl') : T('Giriş yap ve katıl'))) + '</button>' +
      (su ? '' : '<p class="note"><a href="#" id="forgot" style="color:var(--violet);font-weight:700">' + esc(T('Şifremi unuttum')) + '</a></p>') + '</div>';
  }
  function field(id, icon, ph, type, ac) {
    var v = (document.getElementById(id) || {}).value || '';
    return '<label class="field">' + icon + '<input id="' + id + '" type="' + type + '" placeholder="' + esc(ph) + '" autocomplete="' + ac + '" value="' + esc(v) + '"></label>';
  }

  function chip(text, cls) { return '<span class="chip' + (cls ? ' ' + cls : '') + '">' + esc(T(text)) + '</span>'; }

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

  function renderEvent() {
    var ev = S.ev;
    if (!ev) return;
    var cap = ev.capacity || 0, left = Math.max(0, cap - S.going), pct = cap ? Math.min(100, Math.round(S.going / cap * 100)) : 0;
    var full = left <= 0;
    var over = ended(ev);
    var h = cover(ev) +
      '<h1 class="title">' + esc(ev.title) + '</h1>' +
      '<div class="info">' +
      '<div><span class="ic">' + ICON.cal + '</span><span><small>' + esc(T('Tarih')) + '</small><strong>' + esc(fmtDate(ev.starts_at, ev.tz)) + ' · ' + esc(fmtTime(ev.starts_at, ev.tz)) + '</strong></span></div>' +
      // Online etkinlikte konum yerine platform (hibritte ikisi birden)
      (ev.online ? '<div><span class="ic">' + ICON.video + '</span><span><small>' + esc(T('Online')) + '</small><strong>' + esc(PLAT[ev.online_platform] || 'Online') + '</strong></span></div>' : '') +
      (!ev.online || ev.lat != null ? '<div><span class="ic">' + ICON.pin + '</span><span><small>' + esc(T('Yer')) + '</small><strong>' + esc(ev.place) + '</strong></span></div>' : '') + '</div>' +
      (ev.online && !over ? joinHtml(ev) : '') +
      (ev.lat != null ? '<a class="map" href="https://www.google.com/maps/search/?api=1&query=' + ev.lat + ',' + ev.lng + '" target="_blank" rel="noopener"><div id="evmap"></div><span>' + esc(T('Yol tarifi al →')) + '</span></a>' : '') +
      (over
        ? '<div class="social"><span>' + esc(T('Etkinlik sona erdi')) + '</span>' + (S.going >= 3 ? '<span class="muted">' + esc(T('{n} kişi katıldı', { n: S.going })) + '</span>' : '') + '</div>'
        : '<div class="social"><span>' + esc(S.going >= 3 ? T('{n} kişi geliyor', { n: S.going }) : T('Yeni açıldı, ilk gelenlerden ol')) + '</span><div class="bar"><i style="width:' + pct + '%"></i></div><span class="muted">' + esc(full ? T('Dolu') : T('{n} yer', { n: left })) + '</span></div>') +
      ((ev.approval_required || ev.off_campus || ev.has_food || ev.online || ev.permit_status === 'approved' || (ev.clubs && (ev.clubs.official || ev.clubs.kind === 'crew')) || ev.kind === 'meetup' || ev.venue_type === 'food') ? '<p style="margin-bottom:12px;display:flex;gap:6px;flex-wrap:wrap">' + (ev.off_campus ? chip('Kampüs dışı', 'orange') : '') + (ev.permit_status === 'approved' ? chip('SKS onaylı') : '') + (ev.clubs && ev.clubs.official ? chip('Resmî kulüp') : '') + (ev.clubs && ev.clubs.kind === 'crew' ? chip('Ekip') : '') + (ev.kind === 'meetup' ? chip('Buluşma') : '') + (ev.venue_type === 'food' ? chip('Yemekte', 'orange') : '') + (ev.has_food ? chip('İkram var', 'orange') : '') + (ev.online ? chip('Online') : '') + (ev.approval_required ? chip('Kayıtlar kulüp onayıyla kesinleşir') : '') + '</p>' : '') +
      (ev.about ? '<p class="about">' + esc(ev.about) + '</p>' : '');
    if (S.reg) h += ticketHtml();
    else if (S.showForm && !S.session && !over) h += formHtml();
    else if (S.err) h += '<div class="err">' + esc(S.err) + '</div>';
    h += '<footer><a href="' + ROOT + '">icap</a> · Invite · Connect · Attend · Post · <a href="' + ROOT + (isEn() ? 'en/privacy/">Privacy' : 'kvkk/">KVKK') + '</a></footer>';
    $app.innerHTML = h;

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
    // Form olayları
    var tabs = $app.querySelectorAll('[data-tab]');
    for (var i = 0; i < tabs.length; i++) tabs[i].onclick = function (e) { S.tab = e.currentTarget.getAttribute('data-tab'); S.err = null; S.info = null; renderEvent(); };
    var fg = document.getElementById('forgot'); if (fg) fg.onclick = function (e) { e.preventDefault(); forgot(); };
    var go = document.getElementById('go'); if (go) go.onclick = submit;
    bindUni();
    var pw = document.getElementById('pw'); if (pw) pw.onkeydown = function (e) { if (e.key === 'Enter') submit(); };

    // Alt bar
    var cta;
    if (over) cta = '<button class="btn" disabled>' + esc(T('Sona erdi')) + '</button>';
    else if (S.reg) cta = '<button class="btn wa" id="share">' + ICON.wa + ' ' + esc(T('Arkadaşına gönder')) + '</button>';
    else if (S.busy) cta = '<button class="btn" disabled><span class="spin"></span></button>';
    else cta = '<button class="btn" id="join">' + esc(full ? T('Bekleme listesine gir') : ev.approval_required ? T('Katılım iste') : T('Katıl')) + '</button>';
    $sticky.innerHTML = '<div class="in"><div class="price"><small>' + esc(T('Fiyat')) + '</small><b>' + esc(price(ev.price, ev.tz)) + '</b></div>' + cta + '</div>';
    $sticky.classList.toggle('hide', !!(S.showForm && !S.session && !S.reg && !over));
    var j = document.getElementById('join'); if (j) j.onclick = join;
    var sh = document.getElementById('share'); if (sh) sh.onclick = share;
  }

  function share() {
    var link = location.origin + location.pathname + '?k=wa';
    var text = S.ev.title + '\n' + fmtDate(S.ev.starts_at, S.ev.tz) + ' · ' + fmtTime(S.ev.starts_at, S.ev.tz) + '\n' + S.ev.place + '\n' + T('icap\'te yerini ayır 👉 ') + link;
    location.href = 'https://wa.me/?text=' + encodeURIComponent(text);
  }

  // Sunucudaki kuralla aynı: başlangıçtan 6 saat sonra kayıt kapanır (register_event "Bu etkinlik sona erdi")
  // Uygulama ve sunucuyla aynı kural (028): bitiş saati varsa ona kadar, yoksa başlangıçtan 6 saat sonrasına kadar güncel
  function ended(ev) { return ev.ends_at ? Date.parse(ev.ends_at) < Date.now() : Date.parse(ev.starts_at) < Date.now() - 6 * 3600e3; }

  function join() {
    if (ended(S.ev)) return;
    S.err = null;
    if (!S.session) { S.showForm = true; renderEvent(); var f = document.getElementById('form'); if (f) f.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    register();
  }

  function submit() {
    var su = S.tab === 'signup';
    var email = (document.getElementById('email').value || '').trim();
    var pw = document.getElementById('pw').value || '';
    var name = su ? (document.getElementById('name').value || '').trim() : '';
    var dept = su ? (document.getElementById('dept').value || '').trim() : '';
    var uni = su ? (S.uni || '') : '';
    if (su && name.length < 3) { S.err = T('Adını ve soyadını yaz.'); return renderEvent(); }
    if (!/\S+@\S+\.\S+/.test(email)) { S.err = T('Geçerli bir e-posta adresi gir.'); return renderEvent(); }
    if (pw.length < 6) { S.err = T('Şifre en az 6 karakter olmalı.'); return renderEvent(); }
    if (su && !document.getElementById('kvkk').checked) { S.err = T('Devam etmek için Aydınlatma Metni onayını işaretle.'); return renderEvent(); }
    S.busy = true; S.err = null; S.info = null; renderEvent();
    var p = su
      // Doğrulama bağlantısı bu etkinlik sayfasına döner: kişi girişli olarak geri gelir ve kaydını tamamlar
      ? sb.auth.signUp({ email: email, password: pw, options: { emailRedirectTo: location.origin + location.pathname, data: { full_name: name, department: dept, university: uni || undefined, kvkk_accepted_at: new Date().toISOString() } } })
      : sb.auth.signInWithPassword({ email: email, password: pw });
    p.then(function (res) {
      if (res.error) throw res.error;
      if (!res.data.session) throw new Error('E-postanı doğrulaman gerekiyor. Gelen kutunu kontrol et.');
      S.session = res.data.session; S.showForm = false;
      return register();
    }).catch(function (e) { S.busy = false; S.err = trErr(e.message); renderEvent(); });
  }

  // Şifre sıfırlama bağlantısı /hesap/ sayfasını açar; yeni şifre orada belirlenir
  function forgot() {
    var email = ((document.getElementById('email') || {}).value || '').trim();
    S.err = null; S.info = null;
    if (!/\S+@\S+\.\S+/.test(email)) { S.err = T('Önce e-posta adresini yaz, sıfırlama bağlantısını oraya gönderelim.'); return renderEvent(); }
    S.busy = true; renderEvent();
    sb.auth.resetPasswordForEmail(email, { redirectTo: new URL(ROOT + 'hesap/', location.href).href }).then(function (r) {
      if (r.error) throw r.error;
      S.busy = false; S.info = T('Bu e-postayla bir hesap varsa şifre sıfırlama bağlantısı gönderdik. Gelen kutunu kontrol et.'); renderEvent();
    }).catch(function (e) { S.busy = false; S.err = trErr(e.message); renderEvent(); });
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
      .then(renderEvent)
      .catch(function (e) {
        S.busy = false;
        // Çevrimiçi ödeme açıkken ücretli bilet yalnızca uygulamadan alınır (kart sayfası uygulamadan açılır)
        S.err = /ücretli/i.test(e.message || '') ? T('Bu etkinliğin biletini icap uygulamasından alabilirsin: etkinliği uygulamada aç ve "Öde ve katıl"a dokun.') : trErr(e.message);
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

  function loadEvent(id) {
    if (!sb) { $app.innerHTML = '<div class="err">' + esc(T('Sayfa yüklenemedi. Bağlantını kontrol edip yenile.')) + '</div>'; return; }
    Promise.all([
      sb.from('events').select('id,title,place,starts_at,price,capacity,category,about,approval_required,cover_url,off_campus,has_food,online,permit_status,lat,lng,clubs(name,short,color,university,official,kind),kind,host_name,venue_type,tz,ends_at,online_platform').eq('id', id).maybeSingle(),
      sb.from('event_stats').select('going').eq('event_id', id).maybeSingle(),
      sb.auth.getSession(),
    ]).then(function (r) {
      // Kulübü görünmeyen (reddedilmiş/onay bekleyen) etkinlik: bulunamadı say
      if (r[0].data && !r[0].data.clubs && r[0].data.kind === 'meetup') r[0].data.clubs = { name: r[0].data.host_name || T('Bir öğrenci'), short: '', color: '#7C3AED', university: '' };
      if (!r[0].data || !r[0].data.clubs) { $app.innerHTML = notFound(); $sticky.classList.add('hide'); return; }
      S.ev = r[0].data; S.going = (r[1].data && r[1].data.going) || 0; S.session = r[2].data.session;
      document.title = S.ev.title + ' · icap';
      trackView(S.ev.id);
      if (!S.session) return renderEvent();
      return sb.from('registrations').select('status,ticket_code').eq('event_id', id).eq('user_id', S.session.user.id).neq('status', 'cancelled').maybeSingle()
        .then(function (x) { S.reg = x.data; renderEvent(); });
    }).catch(function () { $app.innerHTML = '<div class="err">' + esc(T('Etkinlik yüklenemedi. Bağlantını kontrol edip sayfayı yenile.')) + '</div>'; });
  }

  function notFound() {
    return '<div class="card center" style="margin-top:30px"><h2>' + esc(T('Etkinlik bulunamadı')) + '</h2><p class="sub">' + esc(T('Etkinlik kaldırılmış ya da link hatalı olabilir.')) + '</p><a class="btn" href="' + ROOT + '" style="text-decoration:none">' + esc(T('Yaklaşan etkinlikler')) + '</a></div>';
  }

  // ------------------------------------------------------------------ Ana sayfa: yaklaşan etkinlikler
  // ABD'deki ziyaretçi (saat dilimi America/*, Pacific/*) yalnızca ABD kampüslerinin etkinliklerini görür (uygulamayla aynı kural).
  // Türkiye'de değişiklik yok. Denemek için: ?region=us | ?region=tr
  var US_TZ = /^(America|Pacific)\//;
  function visitorUS() {
    var q = (location.search.match(/[?&]region=(us|tr)\b/) || [])[1];
    if (q) return q === 'us';
    try { return US_TZ.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { return false; }
  }
  function loadList() {
    var $list = document.getElementById('list'); if (!$list || !sb) return;
    var us = visitorUS();
    // Uzun etkinlikler (bitiş saati olan) başlangıçtan günler sonra da sürebilir: son 14 gün çekilir, bitmemişler gösterilir
    sb.from('events').select('id,title,place,starts_at,ends_at,price,category,cover_url,tz,clubs(name,university)').gte('starts_at', new Date(Date.now() - 14 * 864e5).toISOString()).order('starts_at').limit(80)
      .then(function (r) {
        var evs = (r.data || []).filter(function (e) { return e.clubs && !ended(e) && (!us || US_TZ.test(e.tz || '')); }).slice(0, 40); // kulübü görünmeyen, bitmiş ve (ABD'de) Türk kampüsü etkinliklerini gösterme
        if (!evs.length) { $list.innerHTML = '<div class="card center muted">' + esc(T('Şu an yaklaşan etkinlik yok.')) + '</div>'; return; }
        $list.innerHTML = evs.map(function (e) {
          var cu = cssUrl(e.cover_url);
          var bg = cu ? 'url(&quot;' + cu + '&quot;) center/cover' : grad(e.category);
          return '<a class="row" href="' + ROOT + 'e/' + e.id + '/"><div class="thumb' + (e.cover_url ? ' img' : '') + '" style="background:' + bg + (DARK[e.category] ? ';color:#15111F' : '') + '"><small>' + esc(mon(e.starts_at)) + '</small><b>' + esc(day(e.starts_at)) + '</b></div>' +
            '<div style="flex:1;min-width:0"><h3>' + esc(e.title) + '</h3><p>' + esc(campusClub(e.clubs)) + ' · ' + esc(fmtTime(e.starts_at, e.tz)) + ' · ' + esc(price(e.price, e.tz)) + '</p></div></a>';
        }).join('');
      });
  }

  // Yönlendirme: /e/<id>/ (oluşturulmuş sayfa) ya da 404 üzerinden gelen bilinmeyen id
  var id = CFG.eventId;
  if (!id) { var m = location.pathname.match(/\/e\/([0-9a-f-]{36})/i); if (m) id = m[1]; }
  // Davet linki: /d/?k=KOD — girişliyse davet kaydedilir ve buluşma açılır; girişsizse özet ve kod gösterilir
  var invite = /\/d\/?$/.test(location.pathname) ? (new URLSearchParams(location.search).get('k') || '').toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
  if (invite && sb) {
    sb.auth.getSession().then(function (r) {
      return sb.rpc('open_invite', { p_code: invite }).then(function (x) {
        if (x.error || !x.data) { $app.innerHTML = '<div class="err">' + esc(T('Davet kodu bulunamadı ya da buluşma sona erdi.')) + '</div>'; return; }
        if (r.data.session) return loadEvent(x.data.id);
        var d = x.data;
        $app.innerHTML = '<div class="card" style="padding:20px"><p class="muted">' + esc(T('{who} seni davet etti', { who: d.host_name || T('Bir arkadaşın') })) + '</p>' +
          '<h1 style="margin:6px 0">' + esc(d.title) + '</h1><p>' + esc(fmtDate(d.starts_at, d.tz)) + ' · ' + esc(fmtTime(d.starts_at, d.tz)) + ' · ' + esc(d.place) + (d.venue_type === 'food' ? ' · ' + esc(T('Yemekte')) : '') + '</p>' +
          // Sabit (güvenilir) metin: içinde yalnızca <b> var, kullanıcı içeriği yok
          '<p style="margin-top:14px">' + T('Katılmak için icap uygulamasında <b>Bildirimler → Davet kodun mu var?</b> kısmına bu kodu gir:') + '</p>' +
          '<p style="font-size:28px;font-weight:800;letter-spacing:4px;margin:8px 0">' + esc(invite) + '</p></div>';
      });
    });
  } else if (id) loadEvent(id); else loadList();
})();
