// icap · Yaka kartı paneli (web). Organizatör, katılımcılar için yaka kartı yazıcısına uygun kart basar.
// Yetki sunucuda: kayıtları ve profilleri yalnızca etkinliğin yöneticisi (kulüp yöneticisi ya da buluşma sahibi) görür,
// tasarımı (events.badge) yalnızca o kaydeder. QR, uygulamadaki biletle aynı kodu taşır; kapıda "QR okut" ile okunur.
(function () {
  var URL_ = 'https://jjbhkvkrxcqxphocvzir.supabase.co';
  var KEY = 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp';
  var sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'icap-web-auth' } });
  var $app = document.getElementById('app'), $who = document.getElementById('who'), $print = document.getElementById('print');
  var UNIS = {}; (window.ICAP_UNIS || []).forEach(function (u) { UNIS[u[0]] = { name: u[1], short: u[2] }; });
  // Dil: ../i18n.js (TR/EN). İngilizcede ABD biçimi (en-US, 12 saat); Türkçe çıktı aynen kalır.
  function isEn() { return (window.ICAP_I18N || {}).lang === 'en'; }
  function t(tr, en) { return isEn() ? en : tr; }
  var LC = isEn() ? 'en' : 'tr'; // isim sıralama / arama küçük harfi (Türkçede I→ı)

  // Yaka kartı yazıcılarının yaygın ölçüleri (mm)
  var SIZES = {
    p34: { w: 76.2, h: 101.6, l: t('3×4 inç dikey · Zebra, Brother, Epson, Dymo', '3×4 in portrait · Zebra, Brother, Epson, Dymo') },
    l43: { w: 101.6, h: 76.2, l: t('4×3 inç yatay', '4×3 in landscape') },
    ql62: { w: 62, h: 100, l: t('Brother QL · 62 mm rulo', 'Brother QL · 62 mm roll') },
    cr80: { w: 53.98, h: 85.6, l: t('PVC kart CR80 · kart yazıcı', 'CR80 PVC card · card printer') },
    a6: { w: 105, h: 148, l: t('A6 dikey', 'A6 portrait') },
    a4x8: { w: 90, h: 65, l: t('A4 kâğıda 8 kart · ofis yazıcısı (kesme çizgili)', '8 cards on A4 paper · office printer (with cut lines)'), sheet: true },
  };
  var COLORS = ['#7C3AED', '#15111F', '#FF3D8B', '#FF8A00', '#0EA5E9', '#16A34A', '#B91C1C', '#FFFFFF'];
  var STATUS = isEn()
    ? { approved: 'Approved', checked_in: 'Checked in', pending: 'Pending approval', waitlist: 'Waitlist', walkin: 'Walk-in' }
    : { approved: 'Onaylı', checked_in: 'İçeride', pending: 'Onay bekliyor', waitlist: 'Bekleme listesi', walkin: 'Kapıda kayıt' };
  // Kişiye özel rol seçenekleri (boş = tasarımdaki varsayılan rol). Kartta basılan metin; seçilen değer olduğu gibi kaydedilir.
  var ROLES = isEn()
    ? ['Attendee', 'Speaker', 'Judge', 'Mentor', 'Volunteer', 'Organizer', 'Press', 'Guest', 'Sponsor']
    : ['Katılımcı', 'Konuşmacı', 'Jüri', 'Mentor', 'Gönüllü', 'Organizatör', 'Basın', 'Misafir', 'Sponsor'];
  var DEF = { size: 'p34', mode: 'text', title: '', sub: '', color: '#7C3AED', image: '', fit: 'contain', head: 30, mono: false, role: t('Katılımcı', 'Attendee'), dept: true, qr: true, hole: false };
  var S = { uid: null, events: [], ev: null, people: [], sel: {}, q: '', f: 'ok', D: null, dirty: false, busy: false, walk: false };
  function hm(iso) { try { return isEn() ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function light(c) { return ['#FFFFFF', '#C6F432', '#22D3EE'].indexOf(String(c).toUpperCase()) >= 0; }
  function toast(t) { var el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2800); }
  function msgBox(h, p) { $app.innerHTML = '<div class="center"><div class="login"><h1>' + h + '</h1><p>' + p + '</p></div></div>'; }
  function when(e) {
    if (isEn()) {
      try { return new Date(e.starts_at).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: e.tz || 'Europe/Istanbul' }); }
      catch (_) { return new Date(e.starts_at).toLocaleString('en-US', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    }
    try { return new Date(e.starts_at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: e.tz || 'Europe/Istanbul' }); }
    catch (_) { return new Date(e.starts_at).toLocaleString('tr-TR'); }
  }
  function owner(e) { return e.kind === 'meetup' ? (e.host_name || t('Buluşma', 'Meetup')) : ((e.clubs && e.clubs.name) || t('Kulüp', 'Club')); }
  function param(k) { return new URLSearchParams(location.search).get(k); }

  // ---------- Giriş ----------
  function loginView(err) {
    $who.innerHTML = '';
    $app.innerHTML = '<div class="center"><form class="login" id="lf"><h1>' + t('Yaka kartı bas', 'Print name badges') + '</h1><p>' +
      t('icap hesabınla giriş yap. Yalnızca yönettiğin etkinliklerin katılımcılarını görürsün.', 'Sign in with your icap account. You\'ll only see attendees of events you manage.') + '</p>' +
      '<input class="in" id="em" type="email" placeholder="' + t('E-posta', 'Email') + '" autocomplete="username" required>' +
      '<input class="in" id="pw" type="password" placeholder="' + t('Şifre', 'Password') + '" autocomplete="current-password" required>' +
      (err ? '<div class="err">' + esc(err) + '</div>' : '') + '<button class="btn" id="go">' + t('Giriş yap', 'Sign in') + '</button></form></div>';
    document.getElementById('lf').onsubmit = function (e) {
      e.preventDefault(); var b = document.getElementById('go'); b.disabled = true; b.textContent = t('Giriş yapılıyor…', 'Signing in…');
      sb.auth.signInWithPassword({ email: document.getElementById('em').value.trim(), password: document.getElementById('pw').value })
        .then(function (r) { if (r.error) throw r.error; return start(); })
        .catch(function (e) { loginView(/invalid login/i.test(e.message) ? t('E-posta veya şifre hatalı.', 'Incorrect email or password.') : e.message); });
    };
  }

  function start() {
    return sb.auth.getSession().then(function (r) {
      var sess = r.data.session; if (!sess) return loginView();
      S.uid = sess.user.id;
      $who.innerHTML = '<span>' + esc(sess.user.email) + '</span><button id="out">' + t('Çıkış', 'Sign out') + '</button>';
      document.getElementById('out').onclick = function () { sb.auth.signOut().then(function () { loginView(); }); };
      return loadEvents();
    }).catch(function (e) { msgBox(t('Yüklenemedi', 'Couldn\'t load'),'<span class="err">' + esc(e.message) + '</span>'); });
  }

  // ---------- Etkinlikler ----------
  // icap yönetimi (platform_admins) bütün etkinlikleri görür; diğerleri yönettiği kulüplerin etkinliklerini ve kendi buluşmalarını
  function loadEvents() {
    return Promise.all([
      sb.from('club_members').select('club_id').eq('user_id', S.uid).eq('role', 'admin'),
      sb.from('platform_admins').select('user_id').eq('user_id', S.uid).maybeSingle(),
    ]).then(function (res) {
      var m = res[0];
      if (m.error) throw m.error;
      S.platform = !!(res[1] && res[1].data);
      var ids = (m.data || []).map(function (x) { return x.club_id; });
      var qy = sb.from('events').select('id,title,starts_at,place,tz,club_id,kind,host_id,host_name,badge,clubs!events_club_id_fkey(name,short,color)')
        .gte('starts_at', new Date(Date.now() - 7 * 864e5).toISOString()).order('starts_at').limit(S.platform ? 300 : 100);
      if (!S.platform) qy = qy.or('host_id.eq.' + S.uid + (ids.length ? ',club_id.in.(' + ids.join(',') + ')' : ''));
      return qy;
    }).then(function (r) {
      if (r.error) throw r.error;
      S.events = r.data || [];
      var want = param('e');
      var ev = want && S.events.filter(function (e) { return e.id === want; })[0];
      if (ev) return openEvent(ev);
      if (want && !ev) toast(t('Bu etkinliği yönetmiyorsun ya da etkinlik bulunamadı', 'You don\'t manage this event, or it couldn\'t be found'));
      renderEvents();
    }).catch(function (e) { msgBox(t('Yüklenemedi', 'Couldn\'t load'),'<span class="err">' + esc(e.message) + '</span>'); });
  }

  function renderEvents() {
    $app.innerHTML = '<div class="head"><div><h1>' + t('Yaka kartı bas', 'Print name badges') + '</h1><div class="sub">' + (S.platform ? t('icap yönetimi · tüm yaklaşan etkinlikler', 'icap admin · all upcoming events') : t('Yönettiğin yaklaşan etkinlikler', 'Upcoming events you manage')) + '</div></div></div>' +
      (S.events.length ? '<div class="events">' + S.events.map(function (e) {
        return '<button class="ev" data-id="' + e.id + '"><h3>' + esc(e.title) + '</h3><p>' + esc(owner(e)) + '</p><p>' + esc(when(e)) + ' · ' + esc(e.place) + '</p></button>';
      }).join('') + '</div>' : '<div class="empty">' + t('Yönettiğin yaklaşan bir etkinlik yok. Kulübünün yöneticisiysen ya da bir buluşma açtıysan burada görünür.', 'You don\'t manage any upcoming events. If you\'re a club admin or have created a meetup, your events will show up here.') + '</div>');
    Array.prototype.forEach.call(document.querySelectorAll('.ev[data-id]'), function (b) {
      b.onclick = function () { openEvent(S.events.filter(function (e) { return e.id === b.getAttribute('data-id'); })[0]); };
    });
  }

  function openEvent(ev) {
    S.ev = ev; S.sel = {}; S.q = '';
    var saved = ev.badge && typeof ev.badge === 'object' ? ev.badge : {};
    S.D = Object.assign({}, DEF, { title: owner(ev) }, saved);
    if (!SIZES[S.D.size]) S.D.size = 'p34';
    // Kayıtlı tasarım serbest JSON: stil içine yazılan alanlar yalnızca izinli değerleri alır (XSS'e karşı)
    if (!/^#[0-9a-f]{6}$/i.test(String(S.D.color || ''))) S.D.color = DEF.color;
    S.D.head = Math.max(20, Math.min(50, Math.round(+S.D.head) || DEF.head));
    if (S.D.fit !== 'cover') S.D.fit = 'contain';
    S.dirty = !Object.keys(saved).length;
    history.replaceState(null, '', '?e=' + ev.id);
    $app.innerHTML = '<div class="center"><div class="spin"></div></div>';
    // Rol ve basıldı alanları (025) yoksa eski sorguyla devam: panel hiçbir durumda kapıda durmaz
    var full = 'id,user_id,status,ticket_code,badge_role,badge_printed_at';
    var regs = function (cols) { return sb.from('registrations').select(cols).eq('event_id', ev.id).neq('status', 'cancelled').order('created_at'); };
    return regs(full).then(function (r) { S.v25 = !r.error; return r.error ? regs('id,user_id,status,ticket_code') : r; }).then(function (r) {
      if (r.error) throw r.error;
      var rows = r.data || [];
      var ids = rows.map(function (x) { return x.user_id; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
      return Promise.all([
        ids.length ? sb.from('profiles').select('id,full_name,department,university').in('id', ids) : Promise.resolve({ data: [] }),
        S.v25 ? sb.from('badge_walkins').select('id,name,dept,role,printed_at').eq('event_id', ev.id).order('created_at') : Promise.resolve({ data: [] }),
      ]).then(function (res) {
        var by = {}; (res[0].data || []).forEach(function (x) { by[x.id] = x; });
        var list = rows.map(function (x) {
          var pr = by[x.user_id] || {};
          var uni = UNIS[pr.university] || null;
          return { id: x.id, kind: 'reg', name: pr.full_name || t('İsimsiz katılımcı', 'Unnamed attendee'), dept: [pr.department, uni ? uni.short : ''].filter(Boolean).join(' · '), code: x.ticket_code, status: x.status, role: x.badge_role || '', printedAt: x.badge_printed_at || null };
        });
        (res[1].data || []).forEach(function (w) { list.push({ id: w.id, kind: 'walk', name: w.name, dept: w.dept || '', code: '', status: 'walkin', role: w.role || '', printedAt: w.printed_at || null }); });
        S.people = list.sort(function (a, b) { return a.name.localeCompare(b.name, LC); });
        render();
      });
    }).catch(function (e) { msgBox(t('Yüklenemedi', 'Couldn\'t load'),'<span class="err">' + esc(e.message) + '</span>'); });
  }

  // ---------- Kart ----------
  function qrSvg(code) {
    try { return window.icapQr(code, 'Q', 3); } catch (_) { return ''; }
  }

  function badgeHTML(p, D) {
    var z = SIZES[D.size], w = z.w, h = z.h, land = w > h, base = Math.min(w, h);
    var hdH = Math.max(20, Math.min(50, +D.head || 30)) / 100 * h * (land ? 1.12 : 1), ftH = D.qr ? Math.min(base * 0.42, h * 0.32) : base * 0.12;
    var mono = !!D.mono, img = D.mode === 'image' && D.image;
    var fg = mono ? '#000000' : light(D.color) ? '#15111F' : '#FFFFFF';
    var head = D.mode === 'image' && D.image
      ? '<img src="' + esc(D.image) + '" alt="" style="' + (D.fit === 'cover' ? 'width:100%;height:100%;max-width:none;max-height:none;object-fit:cover' : '') + '">'
      : '<div class="t" style="font-size:' + (base * 0.105).toFixed(2) + 'mm">' + esc(D.title || '') + '</div>' + (D.sub ? '<div class="s" style="font-size:' + (base * 0.06).toFixed(2) + 'mm">' + esc(D.sub) + '</div>' : '');
    var hdBg = mono || img ? '#FFFFFF' : D.color;
    var name = p ? p.name : '';
    var role = (p && p.role) || D.role; // kişiye özel rol tasarımdaki varsayılanı ezer
    return '<div class="badge' + (mono ? ' mono' : '') + '" style="width:' + w + 'mm;height:' + h + 'mm">' +
      (D.hole ? '<div class="hole"></div>' : '') +
      '<div class="hd' + (D.mode === 'image' && D.image && D.fit === 'cover' ? ' bleed' : '') + '" style="height:' + hdH.toFixed(2) + 'mm;background:' + hdBg + ';color:' + fg + (D.hole ? ';padding-top:6mm' : '') + '">' + head + '</div>' +
      '<div class="bd">' +
        '<div class="nm" data-fit="' + (base * 0.16).toFixed(2) + '" style="height:' + (base * 0.36).toFixed(2) + 'mm">' + (name ? esc(name) : '&nbsp;') + '</div>' +
        (D.dept && p && p.dept ? '<div class="dp" style="font-size:' + (base * 0.058).toFixed(2) + 'mm">' + esc(p.dept) + '</div>' : '') +
        (role ? '<div class="role" style="font-size:' + (base * 0.05).toFixed(2) + 'mm;' + (mono ? 'background:#fff;color:#000;border:.45mm solid #000' : 'background:' + (light(D.color) ? '#15111F' : D.color) + ';color:#fff') + '">' + esc(role) + '</div>' : '') +
      '</div>' +
      '<div class="ft" style="height:' + ftH.toFixed(2) + 'mm">' +
        (D.qr && p && p.code ? '<div class="qr" style="width:' + (ftH - 3).toFixed(2) + 'mm;height:' + (ftH - 3).toFixed(2) + 'mm">' + qrSvg(p.code) + '</div>' : '') +
        '<div class="ev" style="font-size:' + (base * 0.042).toFixed(2) + 'mm">' + esc(S.ev.title) + '<br>' + esc(when(S.ev)) +
          (D.qr && p && p.code ? '<br><span class="code">' + esc(p.code) + '</span>' : '') + '</div>' +
        '<div class="ic" style="font-size:' + (base * 0.07).toFixed(2) + 'mm">icap</div>' +
      '</div></div>';
  }

  // İsmi kutuya sığdır: 2 satırı geçmeyecek, kelime bölünmeyecek şekilde küçült
  function fit(root) {
    Array.prototype.forEach.call(root.querySelectorAll('.nm[data-fit]'), function (el) {
      var fs = parseFloat(el.getAttribute('data-fit')), min = fs * 0.35;
      el.style.fontSize = fs + 'mm';
      el.style.display = 'flex'; el.style.alignItems = 'center'; el.style.justifyContent = 'center';
      var inner = el.firstChild && el.firstChild.nodeType === 1 ? el.firstChild : null;
      for (var i = 0; i < 40 && fs > min && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1); i++) {
        fs *= 0.93; el.style.fontSize = fs.toFixed(2) + 'mm';
      }
      return inner;
    });
  }

  // ---------- Panel ----------
  function people() {
    var q = S.q.trim().toLocaleLowerCase(LC);
    return S.people.filter(function (p) {
      var okF = S.f === 'all' ? true
        : S.f === 'ok' ? (p.status === 'approved' || p.status === 'checked_in' || p.status === 'walkin')
        : S.f === 'unprinted' ? (!p.printedAt && (p.status === 'approved' || p.status === 'checked_in' || p.status === 'walkin'))
        : p.status === S.f;
      return okF && (!q || p.name.toLocaleLowerCase(LC).indexOf(q) >= 0 || (p.code || '').toLowerCase().indexOf(q) >= 0);
    });
  }

  // Önizleme için örnek kişi (listede kimse yoksa)
  function sampleP() {
    return people()[0] || S.people[0] || (isEn()
      ? { name: 'Alex Johnson', dept: 'Computer Science · State University', code: 'ICAP-SAMPLE1' }
      : { name: 'Ayşe Yılmaz', dept: 'Bilgisayar Mühendisliği · ODTÜ', code: 'ICAP-ORNEK1' });
  }

  function render() {
    var D = S.D, list = people(), nsel = Object.keys(S.sel).length;
    var sample = sampleP();
    $app.innerHTML =
      '<div class="head"><div><h1>' + esc(S.ev.title) + '</h1><div class="sub">' + esc(owner(S.ev)) + ' · ' + esc(when(S.ev)) + ' · ' +
        (isEn() ? S.people.length.toLocaleString('en-US') + (S.people.length === 1 ? ' registration' : ' registrations') : S.people.length + ' kayıt') + '</div></div>' +
      '<button class="ghost" id="back">← ' + t('Etkinlikler', 'Events') + '</button></div>' +
      '<div class="layout"><div class="panel">' +
        '<h2>' + t('Kart tasarımı', 'Badge design') + '</h2>' +
        '<div class="lbl">' + t('Yazıcı / kart ölçüsü', 'Printer / badge size') + '</div><select class="in" id="size">' + Object.keys(SIZES).map(function (k) { return '<option value="' + k + '"' + (k === D.size ? ' selected' : '') + '>' + SIZES[k].l + '</option>'; }).join('') + '</select>' +
        '<div class="hint">' + t('Yazdırma penceresinde kâğıt boyutunu aynı ölçüye, kenar boşluğunu "Yok", ölçeği %100 seç.', 'In the print dialog, set the paper size to match, margins to "None", and scale to 100%.') + '</div>' +
        '<label class="check mono-row"><input type="checkbox" id="mono"' + (D.mono ? ' checked' : '') + '> <span><b>' + t('Siyah-beyaz yazıcı', 'Black-and-white printer') + '</b><br><span class="hint">' +
          t('Termal yazıcılar (Zebra, Brother QL, Dymo) için: renkler siyaha, görsel yüksek kontrastlı griye çevrilir', 'For thermal printers (Zebra, Brother QL, Dymo): colors become black and images are converted to high-contrast grayscale') + '</span></span></label>' +
        '<div class="lbl">' + t('Üst bölüm', 'Header') + '</div><div class="seg"><button data-m="text" class="' + (D.mode === 'text' ? 'on' : '') + '">' + t('Yazı', 'Text') + '</button><button data-m="image" class="' + (D.mode === 'image' ? 'on' : '') + '">' + t('Kurumsal görsel', 'Logo / image') + '</button></div>' +
        (D.mode === 'text'
          ? '<input class="in" id="title" maxlength="60" placeholder="' + t('Başlık (ör. ODTÜ Fotoğrafçılık Kulübü)', 'Title (e.g., Photography Club)') + '" value="' + esc(D.title) + '">' +
            '<input class="in" id="sub" maxlength="60" placeholder="' + t('Alt satır (ör. Bahar Şenliği 2026)', 'Subtitle (e.g., Spring Fest 2026)') + '" value="' + esc(D.sub) + '">' +
            '<button class="pbtn" id="toImg">＋ ' + t('Bunun yerine logo / afiş yükle', 'Upload a logo / poster instead') + '</button>' +
            (D.mono ? '' : '<div class="lbl">' + t('Renk', 'Color') + '</div>') + '<div class="swatches"' + (D.mono ? ' hidden' : '') + '>' + COLORS.map(function (c) { return '<button class="sw' + (c === D.color ? ' on' : '') + '" data-c="' + c + '" style="background:' + c + (c === '#FFFFFF' ? ';border-color:#ddd' : '') + '" title="' + c + '"></button>'; }).join('') + '</div>'
          : '<label class="drop" id="drop">' + (D.image ? '<img src="' + esc(D.image) + '" alt="">' + t('Değiştirmek için tıkla ya da sürükle', 'Click or drag to replace') : '<b>' + t('Logo ya da afiş yükle', 'Upload a logo or poster') + '</b><br>' + t('Tıkla ya da dosyayı buraya sürükle', 'Click, or drag a file here') + '<br><span class="hint">' + t('PNG, JPG ya da WEBP · en fazla 3 MB', 'PNG, JPG, or WEBP · up to 3 MB') + '</span>') +
            '<input type="file" id="file" accept="image/png,image/jpeg,image/webp" hidden></label>' +
            (D.image ? '<div class="seg"><button data-fit="contain" class="' + (D.fit !== 'cover' ? 'on' : '') + '">' + t('Logo · sığdır', 'Logo · fit') + '</button><button data-fit="cover" class="' + (D.fit === 'cover' ? 'on' : '') + '">' + t('Afiş · alanı kapla', 'Poster · fill area') + '</button></div>' +
              '<button class="pbtn" id="rmImg">' + t('Görseli kaldır', 'Remove image') + '</button>' : '')) +
        '<div class="lbl">' + headLbl(D.head) + '</div><input type="range" id="head" min="20" max="50" step="1" value="' + D.head + '">' +
        '<div class="lbl">' + t('Kartta', 'On the badge') + '</div>' +
        '<input class="in" id="role" maxlength="24" placeholder="' + t('Rol yazısı (boş bırakılabilir)', 'Role text (optional)') + '" value="' + esc(D.role) + '">' +
        '<label class="check"><input type="checkbox" id="dept"' + (D.dept ? ' checked' : '') + '> ' + t('Bölüm ve üniversite', 'Department and university') + '</label>' +
        '<label class="check"><input type="checkbox" id="qr"' + (D.qr ? ' checked' : '') + '> ' + t('Bilet QR kodu (kapıda okutulur)', 'Ticket QR code (scanned at the door)') + '</label>' +
        '<label class="check"><input type="checkbox" id="hole"' + (D.hole ? ' checked' : '') + '> ' + t('Askı deliği payı bırak', 'Leave room for a lanyard hole') + '</label>' +
        '<button class="btn" id="save"' + (S.busy ? ' disabled' : '') + '>' + (S.dirty ? t('Tasarımı kaydet', 'Save design') : t('Tasarım kayıtlı ✓', 'Design saved ✓')) + '</button>' +
        '<div class="hint">' + t('Kaydedilen tasarımı etkinliğin diğer yöneticileri de kullanır.', 'The saved design is shared with the event\'s other admins.') + '</div>' +
      '</div><div>' +
        '<div class="preview" id="pv">' + badgeHTML(sample, D) + '</div>' +
        '<div class="list"><div class="tools">' +
          '<input class="in" id="q" placeholder="' + t('İsim ya da bilet kodu ara', 'Search by name or ticket code') + '" value="' + esc(S.q) + '">' +
          '<select class="in" id="f" style="flex:none;width:auto"><option value="ok"' + (S.f === 'ok' ? ' selected' : '') + '>' + t('Onaylı ve içeride', 'Approved and checked in') + '</option>' +
            (S.v25 ? '<option value="unprinted"' + (S.f === 'unprinted' ? ' selected' : '') + '>' + t('Henüz basılmamış', 'Not printed yet') + '</option><option value="walkin"' + (S.f === 'walkin' ? ' selected' : '') + '>' + t('Kapıda kayıt', 'Walk-ins') + '</option>' : '') +
            '<option value="all"' + (S.f === 'all' ? ' selected' : '') + '>' + t('Herkes', 'Everyone') + '</option><option value="pending"' + (S.f === 'pending' ? ' selected' : '') + '>' + t('Onay bekleyen', 'Pending approval') + '</option><option value="waitlist"' + (S.f === 'waitlist' ? ' selected' : '') + '>' + t('Bekleme listesi', 'Waitlist') + '</option></select>' +
          '<button class="btn sm" id="pSel"' + (nsel ? '' : ' disabled') + '>' + t('Seçilileri bas', 'Print selected') + ' (' + nsel + ')</button>' +
          '<button class="ghost" id="pAll"' + (list.length ? '' : ' disabled') + '>' + t('Listedekileri bas', 'Print all in list') + ' (' + list.length + ')</button>' +
          (S.v25 ? '<button class="ghost" id="walkBtn" title="' + t('Hesabı olmayan ya da biletini açamayan kişi için', 'For someone without an account or who can\'t open their ticket') + '">＋ ' + t('Kapıda kayıt', 'Walk-in') + '</button>' : '') +
          '<button class="ghost" id="pBlank" title="' + t('Kapıda elle yazmak için', 'To fill in by hand at the door') + '">' + t('Boş kart', 'Blank badge') + '</button>' +
        '</div>' +
        (S.walk ? '<div class="walk"><b>' + t('Kapıda kayıt', 'Walk-in registration') + '</b><span class="hint">' + t('Adı yaz, kartı hemen bas. Kayıt bu etkinliğe bağlı tutulur; etkinlik silinince silinir.', 'Enter the name and print the badge right away. The entry is tied to this event and is deleted when the event is deleted.') + '</span>' +
          '<input class="in" id="wName" maxlength="80" placeholder="' + t('Ad Soyad', 'Full name') + '" autocomplete="off">' +
          '<input class="in" id="wDept" maxlength="80" placeholder="' + t('Bölüm / kurum (isteğe bağlı)', 'Department / organization (optional)') + '" autocomplete="off">' +
          '<select class="in" id="wRole"><option value="">' + t('Rol: tasarımdaki varsayılan', 'Role: design default') + '</option>' + ROLES.map(function (r) { return '<option>' + r + '</option>'; }).join('') + '</select>' +
          '<div class="tools"><button class="btn sm" id="wGo">' + t('Kaydet ve bas', 'Save and print') + '</button><button class="ghost" id="wX">' + t('Vazgeç', 'Cancel') + '</button></div></div>' : '') +
        (S.v25 ? '<div class="hint" style="margin:2px 0 6px">' + S.people.filter(function (p) { return p.printedAt; }).length + ' / ' + S.people.filter(function (p) { return p.status === 'approved' || p.status === 'checked_in' || p.status === 'walkin'; }).length + t(' kart basıldı', ' badges printed') + '</div>' : '') +
        '<label class="check" style="margin:4px 0 6px"><input type="checkbox" id="all"' + (list.length && list.every(function (p) { return S.sel[p.id]; }) ? ' checked' : '') + '> ' + t('Listedekilerin hepsini seç', 'Select everyone in the list') + '</label>' +
        (list.length ? list.map(function (p) {
          var roleSel = S.v25 ? '<select class="rsel" data-r="' + p.id + '" title="' + t('Bu kişinin kartındaki rol', 'Role on this person\'s badge') + '"><option value="">' + esc(S.D.role ? t('Rol: ', 'Role: ') + S.D.role : t('Rol yok', 'No role')) + '</option>' +
            ROLES.concat(p.role && ROLES.indexOf(p.role) < 0 ? [p.role] : []).map(function (r) { return '<option' + (r === p.role ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select>' : '';
          return '<div class="person"><input type="checkbox" data-s="' + p.id + '"' + (S.sel[p.id] ? ' checked' : '') + '>' +
            '<div><div class="nm">' + esc(p.name) + '</div><div class="dt">' + esc(p.dept || '—') + (p.code ? ' · ' + esc(p.code) : '') +
              (p.printedAt ? ' · <span class="printed">' + t('Basıldı ✓ ', 'Printed ✓ ') + esc(hm(p.printedAt)) + '</span>' : '') + '</div></div>' +
            roleSel +
            '<span class="st' + (p.status === 'checked_in' ? ' inside' : p.status === 'walkin' ? ' walkin' : '') + '">' + (STATUS[p.status] || p.status) + '</span>' +
            '<button class="pbtn" data-p="' + p.id + '">' + (p.printedAt ? t('Yeniden bas', 'Reprint') : t('Bas', 'Print')) + '</button></div>';
        }).join('') : '<div class="empty">' + t('Bu listede kimse yok', 'No one in this list') + '</div>') +
      '</div></div></div>';
    fit(document.getElementById('pv'));
    bind();
  }

  function headLbl(v) { return isEn() ? 'Header height · ' + v + '%' : 'Üst bölüm yüksekliği · %' + v; }
  function setD(patch) { Object.assign(S.D, patch); S.dirty = true; render(); }

  function bind() {
    var $ = function (id) { return document.getElementById(id); };
    $('back').onclick = function () { history.replaceState(null, '', location.pathname); S.ev = null; renderEvents(); };
    $('size').onchange = function () { setD({ size: this.value }); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-m]'), function (b) { b.onclick = function () { setD({ mode: b.getAttribute('data-m') }); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-c]'), function (b) { b.onclick = function () { setD({ color: b.getAttribute('data-c') }); }; });
    // Yazarken odak kaybolmasın: yalnızca önizlemeyi tazele
    ['title', 'sub', 'role'].forEach(function (k) {
      var el = $(k); if (!el) return;
      el.oninput = function () { S.D[k] = el.value; S.dirty = true; $('pv').innerHTML = badgeHTML(sampleP(), S.D); fit($('pv')); $('save').textContent = t('Tasarımı kaydet', 'Save design'); };
    });
    ['dept', 'qr', 'hole', 'mono'].forEach(function (k) { $(k).onchange = function () { var o = {}; o[k] = this.checked; setD(o); }; });
    if ($('file')) $('file').onchange = function () { if (this.files && this.files[0]) upload(this.files[0]); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-fit]'), function (b) { b.onclick = function () { setD({ fit: b.getAttribute('data-fit') }); }; });
    if ($('toImg')) $('toImg').onclick = function () { setD({ mode: 'image' }); };
    if ($('rmImg')) $('rmImg').onclick = function () { setD({ image: '', mode: 'text' }); };
    $('head').oninput = function () { S.D.head = +this.value; S.dirty = true; $('pv').innerHTML = badgeHTML(sampleP(), S.D); fit($('pv')); $('save').textContent = t('Tasarımı kaydet', 'Save design'); this.previousElementSibling.textContent = headLbl(this.value); };
    $('head').onchange = function () { render(); };
    var drop = $('drop');
    if (drop) {
      drop.ondragover = function (e) { e.preventDefault(); drop.classList.add('over'); };
      drop.ondragleave = function () { drop.classList.remove('over'); };
      drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove('over'); var f = e.dataTransfer.files && e.dataTransfer.files[0]; if (f) upload(f); };
    }
    // Önizlemedeki üst bölüme tıklayınca da görsel seçilir
    var hd = document.querySelector('#pv .hd'), pick = document.createElement('input');
    pick.type = 'file'; pick.accept = 'image/png,image/jpeg,image/webp';
    pick.onchange = function () { if (pick.files && pick.files[0]) upload(pick.files[0]); };
    if (hd) { hd.title = t('Logo ya da afiş yüklemek için tıkla', 'Click to upload a logo or poster'); hd.classList.add('pickable'); hd.onclick = function () { pick.click(); }; }
    $('save').onclick = save;
    $('q').oninput = function () { S.q = this.value; var pos = this.selectionStart; render(); var q = $('q'); q.focus(); q.setSelectionRange(pos, pos); };
    $('f').onchange = function () { S.f = this.value; render(); };
    $('all').onchange = function () { var on = this.checked; people().forEach(function (p) { if (on) S.sel[p.id] = true; else delete S.sel[p.id]; }); render(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-s]'), function (c) { c.onchange = function () { var id = c.getAttribute('data-s'); if (c.checked) S.sel[id] = true; else delete S.sel[id]; render(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-p]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-p'); printCards(S.people.filter(function (p) { return p.id === id; })); }; });
    $('pSel').onclick = function () { printCards(S.people.filter(function (p) { return S.sel[p.id]; })); };
    $('pAll').onclick = function () { printCards(people()); };
    $('pBlank').onclick = function () { var n = parseInt(prompt(t('Kaç boş kart?', 'How many blank badges?'), '4') || '0', 10); if (n > 0 && n <= 100) printCards(Array.apply(null, Array(n)).map(function () { return null; })); };
    // Kişiye özel rol
    Array.prototype.forEach.call(document.querySelectorAll('[data-r]'), function (sel) {
      sel.onchange = function () {
        var id = sel.getAttribute('data-r'), p = S.people.filter(function (x) { return x.id === id; })[0]; if (!p) return;
        var role = sel.value, prev = p.role; p.role = role; render();
        var req = p.kind === 'walk' ? sb.from('badge_walkins').update({ role: role || null }).eq('id', id).select('id') : sb.rpc('set_badge_role', { p_reg: id, p_role: role });
        req.then(function (r) { if (r.error) { p.role = prev; render(); toast(t('Rol kaydedilemedi: ', 'Couldn\'t save role: ') + r.error.message); } });
      };
    });
    // Kapıda kayıt
    if ($('walkBtn')) $('walkBtn').onclick = function () { S.walk = true; render(); var n = $('wName'); if (n) n.focus(); };
    if ($('wX')) $('wX').onclick = function () { S.walk = false; render(); };
    if ($('wGo')) {
      var go = function () {
        var name = ($('wName').value || '').trim(), dept = ($('wDept').value || '').trim(), role = $('wRole').value;
        if (name.length < 2) { toast(t('Adı yaz', 'Enter a name')); $('wName').focus(); return; }
        $('wGo').disabled = true;
        sb.from('badge_walkins').insert({ event_id: S.ev.id, name: name, dept: dept, role: role || null }).select('id,name,dept,role,printed_at').single().then(function (r) {
          if (r.error) throw r.error;
          var p = { id: r.data.id, kind: 'walk', name: r.data.name, dept: r.data.dept || '', code: '', status: 'walkin', role: r.data.role || '', printedAt: null };
          S.people.push(p); S.people.sort(function (a, b) { return a.name.localeCompare(b.name, LC); });
          S.walk = false; render(); printCards([p]);
        }).catch(function (e) { $('wGo').disabled = false; toast(t('Kaydedilemedi: ', 'Couldn\'t save: ') + e.message); });
      };
      $('wGo').onclick = go;
      ['wName', 'wDept'].forEach(function (k) { $(k).onkeydown = function (e) { if (e.key === 'Enter') go(); }; });
    }
  }

  // Basıldı işareti: yazdırma penceresi açıldığında (gerçekten basılıp basılmadığını tarayıcı bildirmez; yeniden basmak her zaman serbest)
  function markPrinted(list) {
    if (!S.v25) return;
    var regs = [], walks = [];
    list.forEach(function (p) { if (!p) return; (p.kind === 'walk' ? walks : regs).push(p.id); });
    if (!regs.length && !walks.length) return;
    var now = new Date().toISOString();
    sb.rpc('mark_badges_printed', { p_event: S.ev.id, p_regs: regs, p_walkins: walks }).then(function (r) {
      if (r.error) return toast(t('Basıldı işareti kaydedilemedi: ', 'Couldn\'t mark as printed: ') + r.error.message);
      list.forEach(function (p) { if (p) p.printedAt = now; });
      render();
    });
  }

  function upload(file) {
    if (file.size > 3 * 1024 * 1024) return toast(t('Görsel en fazla 3 MB olabilir', 'Images can be up to 3 MB'));
    if (['image/png', 'image/jpeg', 'image/webp'].indexOf(file.type) < 0) return toast(t('PNG, JPG ya da WEBP yükle', 'Upload a PNG, JPG, or WEBP file'));
    var ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    // Görsel etkinliğin klasörüne: kulüp etkinliğinde kulübün, buluşmada sahibinin (yönetim de bu klasöre yükler)
    var folder = S.ev.club_id || S.ev.host_id || S.uid;
    var path = folder + '/badge-' + S.ev.id + '-' + Date.now() + '.' + ext;
    toast(t('Yükleniyor…', 'Uploading…'));
    sb.storage.from('event-covers').upload(path, file, { contentType: file.type, upsert: false }).then(function (r) {
      if (r.error) throw r.error;
      setD({ image: sb.storage.from('event-covers').getPublicUrl(path).data.publicUrl, mode: 'image' });
      toast(t('Görsel eklendi · kaydetmeyi unutma', 'Image added · don\'t forget to save'));
    }).catch(function (e) { toast(t('Yüklenemedi: ', 'Upload failed: ') + e.message); });
  }

  function save() {
    if (S.busy) return;
    S.busy = true; render();
    var D = {}; Object.keys(DEF).forEach(function (k) { D[k] = S.D[k]; });
    sb.from('events').update({ badge: D }).eq('id', S.ev.id).select('id').then(function (r) {
      S.busy = false;
      if (r.error) { toast(t('Kaydedilemedi: ', 'Couldn\'t save: ') + r.error.message); return render(); }
      if (!r.data || !r.data.length) { toast(t('Bu etkinliğin tasarımını değiştirme yetkin yok', 'You don\'t have permission to change this event\'s design')); return render(); }
      S.ev.badge = D; S.dirty = false; toast(t('Tasarım kaydedildi', 'Design saved')); render();
    });
  }

  // ---------- Baskı ----------
  function printCards(list) {
    if (!list.length) return toast(t('Basılacak kart yok', 'No badges to print'));
    var D = S.D, z = SIZES[D.size];
    var css = z.sheet ? '@page{size:A4 portrait;margin:8mm}' : '@page{size:' + z.w + 'mm ' + z.h + 'mm;margin:0}';
    var html = '<style>' + css + '</style>';
    if (z.sheet) {
      for (var i = 0; i < list.length; i += 8) {
        html += '<div class="pg sheet" style="grid-template-columns:repeat(2,' + z.w + 'mm);grid-auto-rows:' + z.h + 'mm;gap:0">' +
          list.slice(i, i + 8).map(function (p) { return badgeHTML(p, D); }).join('') + '</div>';
      }
    } else {
      html += list.map(function (p) { return '<div class="pg" style="width:' + z.w + 'mm;height:' + z.h + 'mm">' + badgeHTML(p, D) + '</div>'; }).join('');
    }
    $print.innerHTML = html;
    // Ölçüm için ekranda görünmeden yerleştir, isimleri sığdır, sonra yazdır
    $print.style.cssText = 'display:block;position:fixed;left:-10000px;top:0';
    var imgs = Array.prototype.slice.call($print.querySelectorAll('img'));
    Promise.all(imgs.map(function (im) { return im.complete ? 0 : new Promise(function (res) { im.onload = im.onerror = res; }); }))
      .then(function () { return document.fonts && document.fonts.ready; })
      .then(function () {
        fit($print);
        $print.style.cssText = '';
        setTimeout(function () { window.print(); markPrinted(list); }, 50);
      });
  }

  start();
})();
