// icap · web yönetim paneli. Veriye yalnızca icap yöneticisi (platform_admins) erişir:
// admin_overview / admin_clubs fonksiyonları yetkiyi sunucuda kontrol eder.
(function () {
  var URL = 'https://jjbhkvkrxcqxphocvzir.supabase.co';
  var KEY = 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp';
  var sb = window.supabase.createClient(URL, KEY);
  var $app = document.getElementById('app'), $who = document.getElementById('who');
  var S = { tab: 'pending', ov: null, clubs: [], busy: null, unis: null };
  var SRC = { app: ['Uygulama', '#7C3AED'], web: ['Web', '#22D3EE'], whatsapp: ['WhatsApp', '#16A34A'], poster: ['Afiş (QR)', '#FF8A00'] };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function color(c) { return /^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : '#7C3AED'; }
  function n(x) { return Number(x || 0).toLocaleString('tr-TR'); }
  function date(s, withTime) {
    if (!s) return '';
    var d = new Date(s);
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + (withTime ? ' · ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '');
  }
  function ago(s) {
    var m = (Date.now() - new Date(s).getTime()) / 60000;
    if (m < 1) return 'az önce'; if (m < 60) return Math.floor(m) + ' dk önce';
    if (m < 1440) return Math.floor(m / 60) + ' sa önce'; return date(s);
  }
  function uniName(id) {
    if (!S.unis) { try { S.unis = {}; (window.ICAP_UNIS || []).forEach(function (u) { S.unis[u[0]] = u[2]; }); } catch (e) { S.unis = {}; } }
    return S.unis[id] || id || '';
  }
  function toast(t) {
    var el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  }

  // ---------- Giriş ----------
  function loginView(err) {
    $who.innerHTML = '';
    $app.innerHTML = '<div class="center"><form class="login" id="lf">' +
      '<h1>Yönetim paneli</h1><p>icap yönetici hesabınla giriş yap.</p>' +
      '<input class="in" id="em" type="email" placeholder="E-posta" autocomplete="username" required>' +
      '<input class="in" id="pw" type="password" placeholder="Şifre" autocomplete="current-password" required>' +
      (err ? '<div class="err">' + esc(err) + '</div>' : '') +
      '<button class="btn" id="go">Giriş yap</button></form></div>';
    document.getElementById('lf').onsubmit = function (e) {
      e.preventDefault();
      var b = document.getElementById('go'); b.disabled = true; b.textContent = 'Giriş yapılıyor…';
      sb.auth.signInWithPassword({ email: document.getElementById('em').value.trim(), password: document.getElementById('pw').value })
        .then(function (r) { if (r.error) throw r.error; return load(); })
        .catch(function (e) { loginView(/invalid login/i.test(e.message) ? 'E-posta veya şifre hatalı.' : e.message); });
    };
  }

  // ---------- Veri ----------
  function load() {
    return sb.auth.getSession().then(function (r) {
      var sess = r.data.session;
      if (!sess) return loginView();
      S.me = sess.user.id;
      $who.innerHTML = '<span>' + esc(sess.user.email) + '</span><button id="out">Çıkış</button>';
      document.getElementById('out').onclick = function () { sb.auth.signOut().then(function () { loginView(); }); };
      return Promise.all([sb.rpc('admin_overview'), sb.rpc('admin_clubs'), sb.rpc('list_campus_admins'), sb.rpc('admin_client_errors', { p_days: 7 }), sb.rpc('admin_payments'), sb.rpc('admin_metrics', { p_days: 30 })]).then(function (res) {
        var bad = res.slice(0, 2).find(function (x) { return x.error; });
        if (bad) {
          var m = bad.error.message || '';
          if (/yönetici/i.test(m)) { $app.innerHTML = '<div class="center"><div class="login"><h1>Erişim yok</h1><p>Bu hesap icap yöneticisi değil.</p></div></div>'; return; }
          if (/could not find|does not exist/i.test(m)) { $app.innerHTML = '<div class="center"><div class="login"><h1>Güncelleme gerekli</h1><p>Veritabanına 010_admin_panel.sql uygulanmamış.</p></div></div>'; return; }
          throw bad.error;
        }
        S.ov = res[0].data; S.clubs = res[1].data || []; S.sks = (res[2] && !res[2].error && res[2].data) || [];
        // 026 kurulu değilse bu iki kart gizlenir (null)
        S.errs = res[3].error ? null : res[3].data || []; S.pays = res[4].error ? null : res[4].data || [];
        S.met = res[5] && !res[5].error ? res[5].data : null; // 029 ölçüm
        render();
      });
    }).catch(function (e) { $app.innerHTML = '<div class="center"><div class="login"><h1>Yüklenemedi</h1><p class="err">' + esc(e.message) + '</p><button class="btn" onclick="location.reload()">Tekrar dene</button></div></div>'; });
  }

  // ---------- Görünüm ----------
  function kpi(l, v, d, hot) { return '<div class="kpi' + (hot ? ' hot' : '') + '"><div class="l">' + l + '</div><div class="v">' + v + '</div>' + (d ? '<div class="d">' + d + '</div>' : '') + '</div>'; }

  function chart(daily) {
    var max = 1; daily.forEach(function (d) { max = Math.max(max, d.registrations, d.users); });
    return '<div class="bars">' + daily.map(function (d) {
      var day = new Date(d.day + 'T12:00:00');
      return '<div class="bar" title="' + esc(date(d.day + 'T12:00:00') + ': ' + d.registrations + ' kayıt, ' + d.users + ' yeni kullanıcı') + '"><div class="pair">' +
        '<i style="height:' + (d.registrations / max * 100) + '%"></i><i class="u" style="height:' + (d.users / max * 100) + '%"></i></div>' +
        '<span>' + day.getDate() + '</span></div>';
    }).join('') + '</div><div class="legend"><span><b style="background:var(--violet)"></b>Etkinlik kaydı</span><span><b style="background:var(--lime)"></b>Yeni kullanıcı</span></div>';
  }

  function sources(by) {
    var total = 0; Object.keys(by || {}).forEach(function (k) { total += by[k]; });
    if (!total) return '<div class="empty">Henüz kayıt yok</div>';
    return '<div class="src">' + Object.keys(SRC).map(function (k) {
      var v = (by || {})[k] || 0, p = Math.round(v / total * 100);
      return '<div class="row"><span>' + SRC[k][0] + '</span><div class="track"><div class="fill" style="width:' + p + '%;background:' + SRC[k][1] + '"></div></div><span class="n">%' + p + '</span></div>';
    }).join('') + '</div><p class="legend" style="margin-top:12px">Toplam ' + n(total) + ' kayıt · davetin hangi kanaldan geldiği (Interaction Capture)</p>';
  }

  function clubRow(c) {
    var fg = ['#C6F432', '#22D3EE'].indexOf(c.color) >= 0 ? '#15111F' : '#fff';
    var v = c.founder_domain
      ? '<span class="chip ok">✓ ' + esc(c.founder_domain) + ' ile doğrulandı</span>'
      : c.kind === 'crew' ? '<span class="chip">Ekip · okul e-postası gerekmez</span>'
      : '<span class="chip warn">Okul e-postası doğrulanmadı</span>';
    if (c.kind === 'crew') v = '<span class="chip">Ekip' + (c.university ? '' : ' · kampüsler arası') + '</span>' + (c.founder_domain ? v : '');
    var acts = '';
    if (c.status === 'pending') acts = '<button class="a ok" data-a="active" data-id="' + c.id + '">Onayla</button><button class="a no" data-a="rejected" data-id="' + c.id + '">Reddet</button>';
    else if (c.status === 'active') acts = '<button class="a tick" data-a="tick" data-id="' + c.id + '">' + (c.verified ? 'Tiki kaldır' : 'Mavi tik ver') + '</button>';
    else acts = '<button class="a ok" data-a="active" data-id="' + c.id + '">Yeniden onayla</button>';
    return '<div class="club"><div class="logo" style="background:' + color(c.color) + ';color:' + fg + '">' + esc(c.short) + '</div>' +
      '<div><h3>' + esc(c.name) + (c.verified ? ' <span style="color:var(--violet)">✓</span>' : '') + '</h3><p>' + esc(c.about) + '</p>' +
      '<div class="meta">' + v + '<span class="chip v">' + esc(uniName(c.university)) + '</span>' +
      '<span class="chip">Kurucu: ' + esc(c.founder_name || '—') + (c.founder_email ? ' · ' + esc(c.founder_email) : '') + '</span>' +
      '<span class="chip">' + n(c.members) + ' üye · ' + n(c.events) + ' etkinlik</span><span class="chip">' + date(c.created_at) + '</span></div></div>' +
      '<div class="acts">' + acts + '</div></div>';
  }

  // ---------- Bölümler (üst sekmeler) ----------
  var SECS = [['ov', 'Genel bakış'], ['users', 'Kullanıcılar'], ['clubs', 'Kulüpler'], ['events', 'Etkinlikler'], ['admins', 'Yöneticiler'], ['audit', 'İşlem kaydı']];
  S.sec = (function () { var h = location.hash.slice(1); return SECS.some(function (s) { return s[0] === h; }) ? h : 'ov'; })();

  function render(focusNav) {
    var pend = S.clubs.filter(function (c) { return c.status === 'pending'; }).length;
    $app.innerHTML = '<nav class="secs" aria-label="Yönetim bölümleri">' + SECS.map(function (s) {
      var on = S.sec === s[0];
      return '<button type="button" class="sec' + (on ? ' on' : '') + '" data-s="' + s[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + s[1] +
        (s[0] === 'clubs' && pend ? '<em><span class="sr">, onay bekleyen: </span>' + pend + '</em>' : '') + '</button>';
    }).join('') + '</nav><div id="sec"></div>';
    Array.prototype.forEach.call($app.querySelectorAll('.sec'), function (b) {
      b.onclick = function () {
        S.sec = b.getAttribute('data-s');
        try { history.replaceState(null, '', '#' + S.sec); } catch (e) { /* önemsiz */ }
        render(true);
      };
    });
    ({ ov: secOverview, users: secUsers, clubs: secClubs, events: secEvents, admins: secAdmins, audit: secAudit }[S.sec] || secOverview)();
    if (focusNav) { var f = $app.querySelector('.sec.on'); if (f) f.focus(); }
  }

  function secOverview() {
    var o = S.ov || {}, cl = o.clubs || {};
    var groups = { pending: [], active: [], rejected: [] };
    S.clubs.forEach(function (c) { (groups[c.status] || groups.pending).push(c); });
    var list = groups[S.tab];
    var top = (o.top_events || []).map(function (e) {
      var p = e.capacity ? Math.min(100, Math.round(e.going / e.capacity * 100)) : 0;
      return '<tr><td><b>' + esc(e.title) + '</b><div class="s">' + esc(e.club) + ' · ' + date(e.starts_at, true) + '</div><div class="prog"><i style="width:' + p + '%"></i></div></td>' +
        '<td class="num">' + n(e.going) + '<div class="s">/ ' + n(e.capacity) + '</div></td><td class="num">' + n(e.checked_in) + '</td></tr>';
    }).join('');
    var regs = (o.recent_registrations || []).map(function (r) {
      return '<tr><td><b>' + esc(r.full_name || 'İsimsiz') + '</b><div class="s">' + esc(r.title) + '</div></td><td><span class="pill ' + esc(r.source) + '">' + esc((SRC[r.source] || [r.source])[0]) + '</span></td><td class="num s">' + ago(r.created_at) + '</td></tr>';
    }).join('');
    var users = (o.recent_users || []).map(function (u) {
      return '<tr><td><b>' + esc(u.full_name || 'İsimsiz') + '</b><div class="s">' + esc([uniName(u.university), u.department].filter(Boolean).join(' · ')) + '</div></td><td>' +
        (u.edu_domain ? '<span class="pill app">✓ ' + esc(u.edu_domain) + '</span>' : '') + '</td><td class="num s">' + ago(u.created_at) + '</td></tr>';
    }).join('');
    var conv = o.registrations ? Math.round(o.checkins / o.registrations * 100) : 0;

    document.getElementById('sec').innerHTML =
      '<div class="head"><div><h1>Genel bakış</h1><div class="sub">Son güncelleme ' + date(o.generated_at, true) + '</div></div>' +
      '<button class="ghost" id="ref">↻ Yenile</button></div>' +
      '<div class="kpis">' +
        kpi('Onay bekleyen kulüp', n(cl.pending), cl.pending ? 'İncelemen gerekiyor' : 'Hepsi güncel', !!cl.pending) +
        kpi('Kullanıcı', n(o.users), '+' + n(o.users_7d) + ' son 7 gün') +
        kpi('Yayındaki kulüp', n(cl.active), n(o.verified_founders) + ' doğrulanmış kurucu') +
        kpi('Yaklaşan etkinlik', n(o.events_upcoming), n(o.events_total) + ' toplam') +
        kpi('Etkinlik kaydı', n(o.registrations), '+' + n(o.registrations_7d) + ' son 7 gün') +
        kpi('Kapıda giriş', n(o.checkins), 'kayıtların %' + conv + '\'i') +
      '</div>' +
      '<div class="grid"><div class="card"><h2>Son 14 gün <small>günlük</small></h2>' + chart(o.daily || []) + '</div>' +
      '<div class="card"><h2>Kayıt kaynağı</h2>' + sources(o.by_source) + '</div></div>' +
      '<div class="card" style="margin-bottom:16px"><h2>Kulüpler</h2><div class="tabs">' +
        tab('pending', 'Onay bekleyen', groups.pending.length) + tab('active', 'Yayında', groups.active.length) + tab('rejected', 'Reddedilen', groups.rejected.length) +
      '</div>' + (list.length ? list.map(clubRow).join('') : '<div class="empty">Bu listede kulüp yok</div>') + '</div>' +
      '<div class="grid"><div class="card"><h2>Öne çıkan etkinlikler <small>son 30 gün ve yaklaşan</small></h2>' +
        (top ? '<table><tr><th>Etkinlik</th><th style="text-align:right">Kayıt</th><th style="text-align:right">Giriş</th></tr>' + top + '</table>' : '<div class="empty">Etkinlik yok</div>') + '</div>' +
      '<div class="card"><h2>Son kayıtlar</h2>' + (regs ? '<table>' + regs + '</table>' : '<div class="empty">Henüz kayıt yok</div>') + '</div></div>' +
      '<div class="card" style="margin-bottom:16px"><h2>Yeni kullanıcılar</h2>' + (users ? '<table>' + users + '</table>' : '<div class="empty">Henüz kullanıcı yok</div>') + '</div>' + metricsCard() + sksCard() + errorsCard() + paymentsCard();

    document.getElementById('ref').onclick = function () { this.textContent = 'Yenileniyor…'; load(); };
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) { b.onclick = function () { S.tab = b.getAttribute('data-t'); render(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('.a'), function (b) { b.onclick = function () { act(b); }; });
    bindSks(); // SKS düğmeleri kendi işleyicilerini alır (yukarıdaki genel .a işleyicisinin üzerine yazar)
  }
  // ---------- Büyüme: son 30 gün (yatırımcı/ekip raporu için gerçek sayılar, 029) ----------
  function metricsCard() {
    var m = S.met; if (!m) return '';
    var SRC = { whatsapp: 'WhatsApp', web: 'Web', poster: 'Afiş QR', invite: 'Davet linki', app: 'Uygulama', story: 'Hikâye', link: 'Link' };
    var conv = m.views ? Math.round(m.registrations / m.views * 100) : 0, att = m.registrations ? Math.round(m.checkins / m.registrations * 100) : 0;
    var src = Object.keys(m.views_by_source || {}).sort(function (a, b) { return m.views_by_source[b] - m.views_by_source[a]; })
      .map(function (k) { return '<span class="pill">' + esc(SRC[k] || k) + ' · ' + n(m.views_by_source[k]) + '</span>'; }).join(' ');
    return '<div class="card" style="margin-top:16px"><h2>Son ' + n(m.days) + ' gün <small>gerçek kullanım · ekip ve yatırımcı raporu için</small></h2>' +
      '<div class="kpis">' +
        kpi('Aktif kullanıcı', n(m.active_users), n(m.users) + ' toplam · +' + n(m.new_users) + ' yeni') +
        kpi('Davet görüntülenme', n(m.views), 'web davet sayfası') +
        kpi('Kayıt', n(m.registrations), 'görüntülenmeye oranı: %' + conv) +
        kpi('Kapıda giriş', n(m.checkins), 'kayıtlara oranı: %' + att) +
        kpi('Paylaşım', n(m.shares), 'uygulamadan') +
        kpi('Kampüs · kulüp', n(m.campuses) + ' · ' + n(m.clubs), n(m.events) + ' etkinlik') +
      '</div>' + (src ? '<p class="legend" style="margin:10px 0 0">Görüntülenme kaynağı: ' + src + '</p>' : '') + '</div>';
  }
  // ---------- Uygulama hataları (son 7 gün, aynı mesaj gruplanmış) ----------
  function errorsCard() {
    if (S.errs === null || S.errs === undefined) return '';
    var rows = S.errs.slice(0, 50).map(function (r) {
      return '<tr><td><b>' + esc(r.message) + '</b><div class="s">' + esc([r.screen, r.platform, r.app_version].filter(Boolean).join(' · ')) + '</div>' +
        (r.stack ? '<details><summary class="s">Ayrıntı</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:200px;overflow:auto">' + esc(r.stack) + '</pre></details>' : '') +
        '</td><td class="num">' + n(r.n) + '<div class="s">' + n(r.users) + ' kişi</div></td><td class="num s">' + ago(r.last_at) + '</td></tr>';
    }).join('');
    return '<div class="card" style="margin-top:16px"><h2>Uygulama hataları <small>son 7 gün · 30 gün saklanır</small></h2>' +
      (rows ? '<table><tr><th>Hata</th><th style="text-align:right">Sayı</th><th style="text-align:right">Son</th></tr>' + rows + '</table>' : '<div class="empty">Son 7 günde hata yok</div>') + '</div>';
  }
  // ---------- Ödemeler (iade bekleyenler üstte) ----------
  function paymentsCard() {
    if (S.pays === null || S.pays === undefined) return '';
    var ST = { paid: ['Ödendi', 'app'], pending: ['Bekliyor', 'web'], failed: ['Başarısız', 'poster'], refunded: ['İade edildi', 'invite'] };
    var list = S.pays.slice().sort(function (a, b) { return (b.note.indexOf('iade') >= 0) - (a.note.indexOf('iade') >= 0); });
    var refund = list.filter(function (p) { return p.status === 'paid' && p.note.indexOf('iade') >= 0; }).length;
    var rows = list.slice(0, 60).map(function (p) {
      var st = ST[p.status] || [p.status, ''];
      return '<tr><td><b>' + esc(p.event_title) + '</b><div class="s">' + esc(p.user_name || 'Silinmiş hesap') + (p.provider_payment_id ? ' · iyzico #' + esc(p.provider_payment_id) : '') + '</div>' +
        (p.note ? '<div class="s" style="color:#C2185B">' + esc(p.note) + '</div>' : '') + '</td>' +
        '<td><span class="pill ' + st[1] + '">' + st[0] + '</span></td><td class="num">' + n(p.amount) + ' ₺<div class="s">' + ago(p.created_at) + '</div></td></tr>';
    }).join('');
    return '<div class="card" style="margin-top:16px"><h2>Ödemeler <small>' + (refund ? refund + ' iade bekliyor · iade iyzico panelinden yapılır' : 'iyzico') + '</small></h2>' +
      (rows ? '<table>' + rows + '</table>' : '<div class="empty">Henüz ödeme yok</div>') + '</div>';
  }
  // ---------- SKS yöneticileri ----------
  function sksCard() {
    var opts = (window.ICAP_UNIS || []).map(function (u) { return '<option value="' + esc(u[0]) + '">' + esc(u[1]) + '</option>'; }).join('');
    var rows = (S.sks || []).map(function (r) {
      return '<tr><td><b>' + esc(r.full_name || r.email) + '</b><div class="s">' + esc(r.email) + '</div></td><td>' + esc(uniName(r.university)) + '<div class="s">' + esc(r.title) + '</div></td>' +
        '<td class="num"><button class="a no" data-rv="' + esc(r.user_id) + '" data-u="' + esc(r.university) + '">Kaldır</button></td></tr>';
    }).join('');
    return '<div class="card"><h2>SKS yöneticileri <small>kampüs kulüplerini ve etkinlik izinlerini yönetir</small></h2>' +
      '<p class="legend" style="margin:0 0 12px">Kişi önce uygulamada hesap açar. Kurumsal personel e-postasını kontrol edip yetkiyi buradan ver. SKS paneli: <a href="../sks/" target="_blank">/sks/</a></p>' +
      '<div class="sksf">' +
      '<input class="in" id="sksEm" type="email" placeholder="personel@universite.edu.tr" aria-label="Personel e-postası">' +
      '<select class="in" id="sksUni" aria-label="Üniversite"><option value="">Üniversite seç</option>' + opts + '</select>' +
      '<input class="in" id="sksTi" value="SKS Daire Başkanlığı" maxlength="60" aria-label="Unvan">' +
      '<button class="btn" id="sksGo" style="padding:0 16px">Yetki ver</button></div>' +
      (rows ? '<table>' + rows + '</table>' : '<div class="empty">Henüz SKS yöneticisi yok</div>') + '</div>';
  }
  function bindSks() {
    var go = document.getElementById('sksGo'); if (!go) return;
    go.onclick = function () {
      var em = document.getElementById('sksEm').value.trim(), u = document.getElementById('sksUni').value, ti = document.getElementById('sksTi').value.trim();
      if (!em || !u) { toast('E-posta ve üniversite gir'); return; }
      var dom = em.split('@')[1] || '';
      if (!/\.edu\.tr$/.test(dom) || /^(ogr|std|stu|student|ug)\./.test(dom)) { if (!confirm(dom + ' kurumsal personel adresi gibi görünmüyor. Yine de yetki verilsin mi?')) return; }
      go.disabled = true;
      sb.rpc('grant_campus_admin', { p_email: em, p_university: u, p_title: ti }).then(function (r) { if (r.error) throw r.error; toast(em + ' artık ' + uniName(u) + ' SKS yöneticisi'); return load(); })
        .catch(function (e) { go.disabled = false; toast(e.message); });
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-rv]'), function (b) {
      b.onclick = function () {
        if (!confirm('SKS yetkisi kaldırılsın mı?')) return;
        sb.rpc('revoke_campus_admin', { p_user: b.getAttribute('data-rv'), p_university: b.getAttribute('data-u') }).then(function (r) { if (r.error) throw r.error; toast('Yetki kaldırıldı'); return load(); })
          .catch(function (e) { toast(e.message); });
      };
    });
  }

  function tab(k, l, c) { return '<button class="tab' + (S.tab === k ? ' on' : '') + '" data-t="' + k + '">' + l + (k === 'pending' && c ? '<em>' + c + '</em>' : ' · ' + c) + '</button>'; }

  function act(b) {
    var id = b.getAttribute('data-id'), a = b.getAttribute('data-a');
    var c = S.clubs.find(function (x) { return x.id === id; }); if (!c) return;
    if (a === 'rejected' && !confirm(c.name + ' reddedilsin mi?')) return;
    b.disabled = true;
    var p = a === 'tick' ? { p_club: id, p_status: 'active', p_verified: !c.verified } : { p_club: id, p_status: a };
    sb.rpc('set_club_status', p).then(function (r) {
      if (r.error) throw r.error;
      toast(a === 'tick' ? (c.verified ? 'Tik kaldırıldı' : 'Mavi tik verildi') : a === 'active' ? c.name + ' onaylandı' : c.name + ' reddedildi');
      return load();
    }).catch(function (e) { b.disabled = false; toast(e.message); });
  }

  // =====================================================================================
  // Tam yetkili yönetim (036): Kullanıcılar, Kulüpler, Etkinlikler, Yöneticiler, İşlem kaydı.
  // Yetki ve korumalar sunucuda (yöneticiler birbirini banlayamaz/silemez, son yönetici çıkarılamaz).
  // =====================================================================================
  var AUDIT_LABEL = {
    ban: 'Banladı', unban: 'Banı kaldırdı', delete_user: 'Hesabı sildi', invite_user: 'Hesap daveti gönderdi',
    admin_add: 'Yönetici yaptı', admin_remove: 'Yöneticilikten çıkardı', club_create: 'Kulüp açtı', club_update: 'Kulübü düzenledi',
    club_delete: 'Kulübü sildi', club_member: 'Kulüp üyeliğini değiştirdi', event_update: 'Etkinliği düzenledi', event_delete: 'Etkinliği sildi'
  };
  var ROLE_TR = { admin: 'yönetici', member: 'üye', none: 'çıkarıldı' };
  var COLORS = [['#7C3AED', 'Mor'], ['#FF3D8B', 'Pembe'], ['#FF8A00', 'Turuncu'], ['#C6F432', 'Yeşil'], ['#22D3EE', 'Turkuaz'], ['#15111F', 'Siyah']];
  var EMAIL_RE = /^\S+@\S+\.\S{2,}$/;

  function $(id) { return document.getElementById(id); }
  var FOLD = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u', 'Ç': 'c', 'Ğ': 'g', 'İ': 'i', 'I': 'i', 'Ö': 'o', 'Ş': 's', 'Ü': 'u', 'Â': 'a', 'Î': 'i', 'Û': 'u' };
  function fold(s) { return String(s || '').replace(/[çğıöşüâîûÇĞİIÖŞÜÂÎÛ]/g, function (c) { return FOLD[c]; }).toLowerCase(); }
  function fmt(iso) {
    if (!iso) return '—';
    var d = new Date(iso), o = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' };
    if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    return d.toLocaleString('tr-TR', o);
  }
  function errMsg(e) {
    var m = (e && e.message) || String(e || 'Bir şeyler ters gitti');
    if (/could not find the function|schema cache|function .* does not exist/i.test(m)) return 'Veritabanına 036_platform_admin.sql uygulanmamış.';
    return m;
  }
  function call(name, args) { return sb.rpc(name, args || {}).then(function (r) { if (r.error) throw r.error; return r.data; }); }
  // Ortak işlem: düğme meşgulken kapalı, hata toast olarak, başarıda mesaj + yenileme
  function run(btn, fn, okText, after) {
    if (btn) btn.disabled = true;
    return fn().then(function (v) { if (okText) toast(okText); if (after) after(v); return true; })
      .catch(function (e) { if (btn && document.body.contains(btn)) btn.disabled = false; toast(errMsg(e)); return false; });
  }
  function fld(label, input) { return '<label class="fl"><span>' + label + '</span>' + input + '</label>'; }
  function badge(t, tone) { return '<span class="badge ' + tone + '">' + t + '</span>'; }
  function pressed(on) { return ' aria-pressed="' + (on ? 'true' : 'false') + '"'; }
  // Listeyi yeniden çizerken klavye odağını aynı düğmede/alanda tutar
  var FKEYS = ['data-open', 'data-act', 'data-id', 'data-st', 'data-m', 'data-tg', 'data-ed', 'data-f', 'data-more', 'data-i'];
  function paint(el, html, fallback) {
    var a = document.activeElement, sel = null;
    if (a && a !== el && el.contains(a)) {
      if (a.id) sel = '#' + a.id;
      else {
        sel = FKEYS.filter(function (k) { return a.hasAttribute(k); }).map(function (k) { return '[' + k + '="' + String(a.getAttribute(k)).replace(/"/g, '') + '"]'; }).join('') || null;
      }
    }
    el.innerHTML = html;
    if (sel) { var f = el.querySelector(sel) || (fallback && el.querySelector(fallback)); if (f) f.focus(); }
  }
  function uniList() {
    if ($('uniList')) return;
    var dl = document.createElement('datalist'); dl.id = 'uniList';
    dl.innerHTML = (window.ICAP_UNIS || []).map(function (u) { return '<option value="' + esc(u[1]) + '">' + esc(u[2] + (u[4] ? ' · ' + u[4] : '')) + '</option>'; }).join('');
    document.body.appendChild(dl);
  }
  // Ad, kısaltma ya da kimlikten üniversite kimliği; boşsa '', bulunamazsa null
  function uniId(v) {
    v = String(v || '').trim(); if (!v) return '';
    var f = fold(v), L = window.ICAP_UNIS || [], i;
    for (i = 0; i < L.length; i++) if (L[i][0] === v || fold(L[i][1]) === f) return L[i][0];
    for (i = 0; i < L.length; i++) if (fold(L[i][2]) === f) return L[i][0];
    return null;
  }
  function closest(t, sel, root) { var x = t && t.closest ? t.closest(sel) : null; return x && root.contains(x) ? x : null; }
  function toggleBox(btnId, boxId, focusId) {
    var b = $(btnId), box = $(boxId);
    b.onclick = function () {
      var open = box.hidden; box.hidden = !open; b.setAttribute('aria-expanded', String(open));
      if (open && focusId) $(focusId).focus();
    };
  }
  function filterGroup(id, attr, onPick) {
    var g = $(id);
    g.onclick = function (e) {
      var b = closest(e.target, '[' + attr + ']', g); if (!b) return;
      Array.prototype.forEach.call(g.querySelectorAll('[' + attr + ']'), function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); });
      onPick(b.getAttribute(attr));
    };
  }
  function debounce(fn) { var h; return function () { var a = arguments; clearTimeout(h); h = setTimeout(function () { fn.apply(null, a); }, 300); }; }

  // ------------------------------------------------------------------ Kullanıcılar
  S.U = { q: '', f: 'all', rows: [], total: 0, loading: false, err: null, open: null, detail: null, dErr: null, reason: '', seq: 0 };
  function secUsers() {
    var U = S.U; uniList();
    $('sec').innerHTML =
      '<div class="head"><div><h1>Kullanıcılar</h1><div class="sub">Ara, ayrıntıya bak, banla ya da hesap aç</div></div>' +
      '<button type="button" class="ghost" id="invT" aria-expanded="false" aria-controls="invBox">+ Hesap aç</button></div>' +
      '<form class="card frm" id="invBox" hidden novalidate><h2>Hesap aç</h2>' +
        '<p class="hint">Kişiye davet e-postası gider; bağlantıya dokunup şifresini kendisi belirler. Şifreyi kimse görmez.</p>' +
        '<div class="g3">' + fld('E-posta', '<input class="in" id="invEm" type="email" autocomplete="off" placeholder="ad@ornek.edu.tr" required>') +
        fld('Ad soyad <i>(isteğe bağlı)</i>', '<input class="in" id="invNm" maxlength="80" autocomplete="off">') +
        fld('Üniversite <i>(isteğe bağlı)</i>', '<input class="in" id="invUni" list="uniList" autocomplete="off" placeholder="Listeden seç">') + '</div>' +
        '<div class="fend"><button type="submit" class="btn sm" id="invGo">Davet gönder</button></div></form>' +
      '<div class="card"><div class="ctl"><label class="sr" for="uQ">Ad ya da e-posta ara</label>' +
        '<input class="in grow" id="uQ" type="search" placeholder="Ad ya da e-posta" autocomplete="off" value="' + esc(U.q) + '">' +
        '<div class="tabs" id="uF" role="group" aria-label="Filtre">' +
          [['all', 'Tümü'], ['banned', 'Banlı'], ['admins', 'Yöneticiler']].map(function (x) { return '<button type="button" class="tab' + (U.f === x[0] ? ' on' : '') + '" data-f="' + x[0] + '"' + pressed(U.f === x[0]) + '>' + x[1] + '</button>'; }).join('') +
        '</div></div><p class="cnt" id="uCnt" role="status"></p><div id="uList"></div></div>';

    toggleBox('invT', 'invBox', 'invEm');
    $('invBox').onsubmit = function (e) {
      e.preventDefault();
      var em = $('invEm').value.trim(), nm = $('invNm').value.trim(), uv = $('invUni').value, uid = uniId(uv), go = $('invGo');
      if (!EMAIL_RE.test(em)) { toast('Geçerli bir e-posta gir'); $('invEm').focus(); return; }
      if (uid === null) { toast('Üniversiteyi listeden seç ya da boş bırak'); $('invUni').focus(); return; }
      go.disabled = true; go.textContent = 'Gönderiliyor…';
      sb.functions.invoke('admin-user', { body: { action: 'invite', email: em, full_name: nm, university: uid } }).then(function (r) {
        if (!r.error) return;
        var ctx = r.error.context;
        var body = ctx && typeof ctx.json === 'function' ? ctx.json().catch(function () { return null; }) : Promise.resolve(null);
        return body.then(function (b) { throw new Error(b && b.error ? String(b.error) : 'Davet gönderilemedi'); });
      }).then(function () {
        toast(em + ' adresine davet gitti; şifresini bağlantıdan kendisi belirler');
        if ($('invBox')) { $('invBox').reset(); $('invBox').hidden = true; $('invT').setAttribute('aria-expanded', 'false'); $('invT').focus(); }
        if (S.sec === 'users') loadUsers('reset');
      }).catch(function (e2) { toast(errMsg(e2)); }).then(function () { if ($('invGo')) { go.disabled = false; go.textContent = 'Davet gönder'; } });
    };
    $('uQ').oninput = debounce(function () { U.q = $('uQ') ? $('uQ').value : U.q; loadUsers('reset'); });
    filterGroup('uF', 'data-f', function (k) { U.f = k; loadUsers('reset'); });
    var L = $('uList');
    L.onclick = function (e) {
      var b;
      if ((b = closest(e.target, '[data-open]', L))) return toggleUser(b.getAttribute('data-open'));
      if ((b = closest(e.target, '[data-act]', L))) return userAct(b);
      if ((b = closest(e.target, '[data-more]', L))) return loadUsers('more');
    };
    L.oninput = function (e) {
      if (e.target.id !== 'banR') return;
      U.reason = e.target.value;
      var bb = L.querySelector('[data-act="ban"]'); if (bb) bb.disabled = U.reason.trim().length < 3;
    };
    drawUsers(); loadUsers('refresh');
  }
  function loadUsers(mode) {
    var U = S.U, seq = ++U.seq, more = mode === 'more', prev = U.rows.length;
    U.loading = true; drawUsers();
    call('admin_users', { p_q: U.q.trim(), p_filter: U.f, p_limit: mode === 'refresh' ? Math.min(200, Math.max(50, prev)) : 50, p_offset: more ? prev : 0 }).then(function (d) {
      if (seq !== U.seq) return;
      d = d || {}; U.loading = false; U.err = null; U.total = d.total || 0;
      U.rows = more ? U.rows.concat(d.rows || []) : (d.rows || []);
      drawUsers();
      if (more) { var f = $('uList') && $('uList').querySelectorAll('[data-open]')[prev]; if (f) f.focus(); }
    }).catch(function (e) { if (seq !== U.seq) return; U.loading = false; U.err = errMsg(e); drawUsers(); });
  }
  function drawUsers() {
    var U = S.U, el = $('uList'); if (!el) return;
    $('uCnt').textContent = U.loading && !U.rows.length ? 'Yükleniyor…' : n(U.total) + ' kişi' + (U.loading ? ' · yükleniyor…' : '');
    var h = U.err ? '<p class="err pad">' + esc(U.err) + '</p>' : '';
    if (!U.rows.length && !U.loading && !U.err) h += '<div class="empty">Kimse bulunamadı</div>';
    h += U.rows.map(userRow).join('');
    if (U.rows.length < U.total) h += '<button type="button" class="ghost wide" data-more="1"' + (U.loading ? ' disabled' : '') + '>' + (U.loading ? 'Yükleniyor…' : 'Daha fazla göster') + '</button>';
    paint(el, h, U.open ? '[data-open="' + U.open + '"]' : null);
  }
  function userRow(u) {
    var on = S.U.open === u.id;
    return '<div class="li"><button type="button" class="rowb" data-open="' + esc(u.id) + '" aria-expanded="' + on + '"' + (on ? ' aria-controls="ud"' : '') + '>' +
      '<span class="lt"><b>' + esc(u.full_name || 'İsimsiz') + (u.id === S.me ? ' (sen)' : '') + '</b><span class="s">' + esc([u.email, uniName(u.university)].filter(Boolean).join(' · ')) + '</span></span>' +
      (u.is_admin ? badge('Yönetici', 'v') : '') + (u.banned_at ? badge('Banlı', 'r') : '') +
      '<span class="chev" aria-hidden="true">' + (on ? '▴' : '▾') + '</span></button>' +
      (on ? '<div class="det" id="ud">' + userDetail(u) + '</div>' : '') + '</div>';
  }
  function userDetail(u) {
    var U = S.U, d = U.detail;
    if (U.dErr) return '<p class="err">' + esc(U.dErr) + '</p>';
    if (!d || d.id !== u.id) return '<p class="s">Yükleniyor…</p>';
    var clubs = d.clubs || [], meet = d.meetups || [], regs = d.registrations || [], aud = d.audit || [];
    var h = '<p class="s">' + esc((d.department ? d.department + ' · ' : '') + 'Katıldı ' + fmt(d.created_at) + ' · Son giriş ' + fmt(d.last_sign_in_at) + ' · ' + n(u.registrations) + ' kayıt') + '</p>';
    if (clubs.length) h += '<p><b>Kulüpler:</b> ' + esc(clubs.map(function (c) { return c.name + (c.role === 'admin' ? ' (yönetici)' : ''); }).join(', ')) + '</p>';
    if (meet.length) h += '<p><b>Buluşmalar:</b> ' + esc(meet.map(function (m) { return m.title + (m.hidden ? ' (gizli)' : ''); }).join(', ')) + '</p>';
    if (regs.length) h += '<p><b>Son kayıtlar:</b> ' + esc(regs.slice(0, 5).map(function (r) { return r.title; }).join(', ')) + (regs.length > 5 ? ' …' : '') + '</p>';
    if (d.banned_at) h += '<p class="warnt">Banlandı ' + esc(fmt(d.banned_at)) + (d.banned_by_name ? ' · ' + esc(d.banned_by_name) : '') + (d.banned_reason ? ' · Gerekçe: ' + esc(d.banned_reason) : '') + '</p>';
    if (aud.length) h += '<details class="aud"><summary>Bu hesapla ilgili yönetici işlemleri (' + aud.length + ')</summary><ul>' + aud.map(function (a) {
      return '<li>' + esc((AUDIT_LABEL[a.action] || a.action) + ' · ' + (a.actor_name || 'Bir yönetici') + ' · ' + fmt(a.created_at)) + '</li>';
    }).join('') + '</ul></details>';
    if (u.id === S.me) return h + '<p class="s">Bu senin hesabın.</p>';
    if (!u.is_admin && !u.banned_at) h += fld('Ban gerekçesi <i>(kayda geçer, en az 3 harf)</i>', '<input class="in" id="banR" maxlength="300" autocomplete="off" value="' + esc(U.reason) + '">');
    var b = '', id = esc(u.id);
    if (!u.is_admin) b += u.banned_at ? '<button type="button" class="a ok" data-act="unban" data-id="' + id + '">Banı kaldır</button>'
      : '<button type="button" class="a ink" data-act="ban" data-id="' + id + '"' + (U.reason.trim().length < 3 ? ' disabled' : '') + '>Banla</button>';
    if (!u.banned_at) b += '<button type="button" class="a tick" data-act="' + (u.is_admin ? 'unadm' : 'adm') + '" data-id="' + id + '">' + (u.is_admin ? 'Yöneticilikten çıkar' : 'Yönetici yap') + '</button>';
    if (!u.is_admin) b += '<button type="button" class="a no" data-act="del" data-id="' + id + '">Hesabı sil</button>';
    h += '<div class="acts wrap">' + b + '</div>';
    if (u.is_admin) h += '<p class="s">Yöneticiler banlanamaz ve silinemez; önce yöneticilikten çıkar.</p>';
    return h;
  }
  function toggleUser(id) {
    var U = S.U;
    if (U.open === id) { U.open = null; drawUsers(); return; }
    U.open = id; U.detail = null; U.dErr = null; U.reason = ''; drawUsers(); loadDetail(id);
  }
  function loadDetail(id) {
    call('admin_user_detail', { p_user: id }).then(function (d) {
      if (S.U.open !== id) return;
      if (!d) { S.U.dErr = 'Kullanıcı bulunamadı'; } else { S.U.detail = d; S.U.dErr = null; }
      drawUsers();
    }).catch(function (e) { if (S.U.open === id) { S.U.dErr = errMsg(e); drawUsers(); } });
  }
  function refreshUser() { S.U.reason = ''; loadUsers('refresh'); if (S.U.open) loadDetail(S.U.open); }
  function userAct(b) {
    var a = b.getAttribute('data-act'), id = b.getAttribute('data-id');
    var u = S.U.rows.find(function (x) { return x.id === id; }); if (!u) return;
    var nm = u.full_name || u.email;
    if (a === 'ban') {
      var r = S.U.reason.trim();
      if (r.length < 3) { toast('Ban gerekçesi en az 3 harf olmalı'); return; }
      if (!confirm(nm + ' banlansın mı?\n\nHesabın girişi hemen kapanır, açık oturumları düşer, buluşmaları gizlenir. Ban kaldırılınca hepsi geri gelir.')) return;
      run(b, function () { return call('admin_set_ban', { p_user: id, p_ban: true, p_reason: r }); }, 'Kullanıcı banlandı', refreshUser);
    } else if (a === 'unban') {
      run(b, function () { return call('admin_set_ban', { p_user: id, p_ban: false, p_reason: '' }); }, 'Ban kaldırıldı', refreshUser);
    } else if (a === 'del') {
      if (!confirm(nm + ' silinsin mi?\n\nHesap, profil, üyelikler, kayıtlar ve buluşmalar kalıcı olarak silinir. Geri alınamaz.')) return;
      run(b, function () { return call('admin_delete_user', { p_user: id }); }, 'Hesap silindi', function () { S.U.open = null; loadUsers('refresh'); var q = $('uQ'); if (q) q.focus(); });
    } else if (a === 'adm' || a === 'unadm') {
      var on = a === 'adm';
      if (!confirm(on ? nm + ' icap yöneticisi olsun mu?\n\nUygulamadaki her şeyi düzenleyebilir: kullanıcıları banlar, hesap ve kulüp siler.' : nm + ' yöneticilikten çıkarılsın mı?\n\nYönetim paneline erişimi kapanır.')) return;
      run(b, function () { return call('admin_set_platform_admin', { p_email: u.email, p_on: on }); }, on ? 'Yönetici yapıldı' : 'Yöneticilikten çıkarıldı', refreshUser);
    }
  }

  // ------------------------------------------------------------------ Kulüpler
  S.C = { q: '', open: null, members: null, mErr: null, ed: null };
  function secClubs() {
    uniList();
    $('sec').innerHTML =
      '<div class="head"><div><h1>Kulüpler</h1><div class="sub">Kulüp aç, düzenle, üyeleri ve yöneticileri yönet</div></div>' +
      '<button type="button" class="ghost" id="mkT" aria-expanded="false" aria-controls="mkBox">+ Kulüp aç</button></div>' +
      '<form class="card frm" id="mkBox" hidden novalidate><h2>Kulüp aç</h2>' +
        '<p class="hint">Onay beklemeden yayına girer. Yönetici e-postası yazarsan o kişi kulübün yöneticisi olur; boş bırakırsan sen.</p>' +
        '<div class="g3">' + fld('Kulüp adı', '<input class="in" id="mkNm" maxlength="80" required autocomplete="off">') +
        fld('Kısaltma <i>(2–4 harf)</i>', '<input class="in" id="mkSh" maxlength="4" autocomplete="off" style="text-transform:uppercase">') +
        fld('Üniversite', '<input class="in" id="mkUni" list="uniList" autocomplete="off" placeholder="Listeden seç" required>') + '</div>' +
        '<div class="g2"><fieldset class="fs"><legend>Tür</legend><label class="chk"><input type="radio" name="mkKind" value="club" checked> Kulüp</label>' +
          '<label class="chk"><input type="radio" name="mkKind" value="crew"> Ekip</label></fieldset>' +
        '<fieldset class="fs"><legend>Renk</legend>' + COLORS.map(function (c, i) {
          return '<label class="sw"><input type="radio" name="mkCol" value="' + c[0] + '"' + (i ? '' : ' checked') + '><span style="background:' + c[0] + '"></span><span class="sr">' + c[1] + '</span></label>';
        }).join('') + '</fieldset></div>' +
        fld('Tanıtım <i>(isteğe bağlı)</i>', '<textarea class="in ta" id="mkAb" maxlength="600" rows="3"></textarea>') +
        fld('Yöneticinin e-postası <i>(isteğe bağlı)</i>', '<input class="in" id="mkAd" type="email" autocomplete="off">') +
        '<div class="fend"><button type="submit" class="btn sm" id="mkGo">Kulübü aç</button></div></form>' +
      '<div class="card"><div class="ctl"><label class="sr" for="cQ">Kulüp ara</label>' +
        '<input class="in grow" id="cQ" type="search" placeholder="Kulüp ara" autocomplete="off" value="' + esc(S.C.q) + '"></div>' +
        '<p class="cnt" id="cCnt" role="status"></p><div id="cList"></div></div>';

    toggleBox('mkT', 'mkBox', 'mkNm');
    $('mkBox').onsubmit = function (e) {
      e.preventDefault();
      var f = $('mkBox'), nm = $('mkNm').value.trim(), sh = $('mkSh').value.trim().toUpperCase(), uid = uniId($('mkUni').value), ad = $('mkAd').value.trim();
      var kind = (f.querySelector('[name="mkKind"]:checked') || {}).value || 'club', col = (f.querySelector('[name="mkCol"]:checked') || {}).value || COLORS[0][0];
      if (nm.length < 2) { toast('Kulüp adı en az 2 harf olmalı'); $('mkNm').focus(); return; }
      if (!uid) { toast('Üniversiteyi listeden seç'); $('mkUni').focus(); return; }
      if (ad && !EMAIL_RE.test(ad)) { toast('Yönetici e-postası geçersiz'); $('mkAd').focus(); return; }
      run($('mkGo'), function () { return call('admin_create_club', { p_name: nm, p_short: sh, p_university: uid, p_kind: kind, p_about: $('mkAb').value.trim(), p_color: col, p_admin_email: ad || null }); },
        nm + ' açıldı', function (id) {
          f.reset(); f.hidden = true; if ($('mkT')) { $('mkT').setAttribute('aria-expanded', 'false'); $('mkGo').disabled = false; }
          if (id) { S.C.open = id; S.C.ed = null; S.C.members = null; loadMembers(id); }
          reloadClubs();
        });
    };
    $('cQ').oninput = debounce(function () { S.C.q = $('cQ') ? $('cQ').value : S.C.q; drawClubs(); });
    var L = $('cList');
    L.onclick = function (e) {
      var b;
      if ((b = closest(e.target, '[data-open]', L))) return toggleClub(b.getAttribute('data-open'));
      if ((b = closest(e.target, '[data-st]', L))) return clubStatus(b);
      if ((b = closest(e.target, '[data-m]', L))) return memberAct(b);
      if ((b = closest(e.target, '[data-act="del"]', L))) return clubDelete(b);
    };
    L.oninput = function (e) { var k = e.target.getAttribute('data-ed'); if (k && S.C.ed) S.C.ed[k] = e.target.value; };
    L.onchange = function (e) { if (e.target.hasAttribute('data-tg')) clubToggle(e.target); };
    L.onsubmit = function (e) {
      e.preventDefault();
      var k = e.target.getAttribute('data-form');
      if (k === 'edit') clubSave(e.target); else if (k === 'add') memberAdd(e.target);
    };
    drawClubs();
    if (S.C.open) loadMembers(S.C.open);
  }
  function curClub() { var id = S.C.open; return S.clubs.find(function (c) { return c.id === id; }); }
  function reloadClubs() {
    return call('admin_clubs').then(function (d) { S.clubs = d || []; if (S.sec === 'clubs') drawClubs(); }).catch(function (e) { toast(errMsg(e)); });
  }
  function drawClubs() {
    var el = $('cList'); if (!el) return;
    var f = fold(S.C.q.trim());
    var list = S.clubs.filter(function (c) { return String(c.id).indexOf('host:') !== 0 && (!f || fold(c.name + ' ' + c.short).indexOf(f) >= 0); })
      .sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'tr'); });
    $('cCnt').textContent = n(S.clubs.length) + ' kulüp ve ekip' + (f ? ' · ' + n(list.length) + ' eşleşme' : '');
    var h = list.length ? list.slice(0, 100).map(clubItem).join('') : '<div class="empty">Kulüp bulunamadı</div>';
    if (list.length > 100) h += '<p class="s pad">İlk 100 gösteriliyor; aramayı daralt.</p>';
    paint(el, h, S.C.open ? '[data-open="' + S.C.open + '"]' : null);
  }
  function clubItem(c) {
    var on = S.C.open === c.id, fg = ['#C6F432', '#22D3EE'].indexOf(c.color) >= 0 ? '#15111F' : '#fff';
    return '<div class="li"><button type="button" class="rowb" data-open="' + esc(c.id) + '" aria-expanded="' + on + '"' + (on ? ' aria-controls="cd"' : '') + '>' +
      '<span class="logo sm" aria-hidden="true" style="background:' + color(c.color) + ';color:' + fg + '">' + esc(c.short) + '</span>' +
      '<span class="lt"><b>' + esc(c.name) + (c.verified ? ' <span class="vt" title="Mavi tik">✓</span><span class="sr"> (mavi tikli)</span>' : '') + '</b>' +
      '<span class="s">' + esc((c.kind === 'crew' ? 'Ekip' : 'Kulüp') + ' · ' + (c.university ? uniName(c.university) : 'kampüsler arası') + ' · ' + n(c.members) + ' üye · ' + n(c.events) + ' etkinlik') + '</span></span>' +
      (c.status === 'pending' ? badge('Bekliyor', 'v') : c.status === 'rejected' ? badge('Reddedildi', 'g') : '') + (c.official ? badge('Resmî', 'l') : '') +
      '<span class="chev" aria-hidden="true">' + (on ? '▴' : '▾') + '</span></button>' +
      (on ? '<div class="det" id="cd">' + clubDetail(c) + '</div>' : '') + '</div>';
  }
  function clubDetail(c) {
    if (!S.C.ed) S.C.ed = { name: c.name || '', short: c.short || '', about: c.about || '' };
    var e = S.C.ed, st = c.status || 'active', M = S.C.members;
    var h = '<form class="frm" data-form="edit" novalidate><div class="g3">' +
      fld('Ad', '<input class="in" data-ed="name" maxlength="80" value="' + esc(e.name) + '">') +
      fld('Kısaltma', '<input class="in" data-ed="short" maxlength="4" style="text-transform:uppercase" value="' + esc(e.short) + '">') + '</div>' +
      fld('Tanıtım', '<textarea class="in ta" data-ed="about" maxlength="600" rows="3">' + esc(e.about) + '</textarea>') +
      '<div class="fend"><button type="submit" class="a tick" data-id="save">Kaydet</button></div></form>';
    h += '<div class="grp"><span class="lbl" id="stl">Durum</span><div class="tabs" role="group" aria-labelledby="stl">' +
      [['active', 'Yayında'], ['pending', 'Bekliyor'], ['rejected', 'Reddedildi']].map(function (x) {
        return '<button type="button" class="tab' + (st === x[0] ? ' on' : '') + '" data-st="' + x[0] + '"' + pressed(st === x[0]) + '>' + x[1] + '</button>';
      }).join('') + '</div></div>';
    h += '<label class="chk"><input type="checkbox" data-tg="verified"' + (c.verified ? ' checked' : '') + '> Mavi tik</label>' +
      '<label class="chk"><input type="checkbox" data-tg="official"' + (c.official ? ' checked' : '') + '> Resmî kulüp (SKS onaylı)</label>';
    h += '<h3 class="h3">Üyeler ve yöneticiler' + (M ? ' (' + M.length + ')' : '') + '</h3>';
    if (S.C.mErr) h += '<p class="err">' + esc(S.C.mErr) + '</p>';
    else if (!M) h += '<p class="s">Yükleniyor…</p>';
    else if (!M.length) h += '<p class="s">Henüz üye yok</p>';
    else h += '<ul class="mem">' + M.map(function (m) {
      var nm = m.full_name || m.email || 'İsimsiz', adm = m.role === 'admin';
      return '<li><span class="lt"><b>' + esc(m.full_name || 'İsimsiz') + (m.banned_at ? ' · banlı' : '') + '</b><span class="s">' + esc(m.email) + '</span></span>' +
        '<button type="button" class="tab' + (adm ? ' on' : '') + '" data-m="role" data-id="' + esc(m.id) + '"' + pressed(adm) + ' aria-label="' + esc(nm) + ': kulüp yöneticisi">' + (adm ? 'Yönetici' : 'Üye') + '</button>' +
        '<button type="button" class="a no" data-m="rm" data-id="' + esc(m.id) + '" aria-label="' + esc(nm) + ' kulüpten çıkar">Çıkar</button></li>';
    }).join('') + '</ul>';
    h += '<form class="ctl" data-form="add" novalidate><label class="sr" for="cAdd">E-postayla yönetici ekle</label>' +
      '<input class="in grow" id="cAdd" type="email" placeholder="E-postayla yönetici ekle" autocomplete="off"><button type="submit" class="a ok">Ekle</button></form>';
    h += '<div class="acts wrap"><button type="button" class="a ink" data-act="del">Kulübü sil</button></div>';
    return h;
  }
  function toggleClub(id) {
    if (S.C.open === id) { S.C.open = null; drawClubs(); return; }
    S.C.open = id; S.C.ed = null; S.C.members = null; S.C.mErr = null; drawClubs(); loadMembers(id);
  }
  function loadMembers(id) {
    call('admin_club_members', { p_club: id }).then(function (d) {
      if (S.C.open !== id) return; S.C.members = d || []; S.C.mErr = null; drawClubs();
    }).catch(function (e) { if (S.C.open === id) { S.C.mErr = errMsg(e); drawClubs(); } });
  }
  function clubSave(form) {
    var c = curClub(); if (!c) return;
    var e = S.C.ed, p = {}, nm = e.name.trim(), sh = e.short.trim().toUpperCase();
    if (nm.length < 2) { toast('Kulüp adı en az 2 harf olmalı'); return; }
    if (nm !== c.name) p.name = nm;
    if (sh !== (c.short || '')) p.short = sh;
    if (e.about !== (c.about || '')) p.about = e.about;
    if (!Object.keys(p).length) { toast('Değişiklik yok'); return; }
    run(form.querySelector('[type="submit"]'), function () { return call('admin_update_club', { p_club: c.id, p_patch: p }); }, 'Kulüp güncellendi', function () { S.C.ed = null; reloadClubs(); });
  }
  function clubStatus(b) {
    var c = curClub(), st = b.getAttribute('data-st'); if (!c || (c.status || 'active') === st) return;
    if (st === 'rejected' && !confirm(c.name + ' reddedilsin mi?')) return;
    run(b, function () { return call('admin_update_club', { p_club: c.id, p_patch: { status: st } }); }, 'Durum değişti', reloadClubs);
  }
  function clubToggle(cb) {
    var c = curClub(), k = cb.getAttribute('data-tg'), v = cb.checked, p = {}; if (!c) return;
    p[k] = v;
    run(cb, function () { return call('admin_update_club', { p_club: c.id, p_patch: p }); },
      k === 'verified' ? (v ? 'Mavi tik verildi' : 'Mavi tik kaldırıldı') : 'Güncellendi', reloadClubs)
      .then(function (ok) { if (!ok) cb.checked = !v; });
  }
  function memberAct(b) {
    var c = curClub(), id = b.getAttribute('data-id'), k = b.getAttribute('data-m'); if (!c) return;
    var m = (S.C.members || []).find(function (x) { return x.id === id; }); if (!m) return;
    if (k === 'role') {
      run(b, function () { return call('admin_set_club_member', { p_club: c.id, p_user: id, p_email: null, p_role: m.role === 'admin' ? 'member' : 'admin' }); }, 'Rol değişti', function () { loadMembers(c.id); });
    } else if (k === 'rm') {
      if (!confirm((m.full_name || m.email) + ' kulüpten çıkarılsın mı?')) return;
      run(b, function () { return call('admin_set_club_member', { p_club: c.id, p_user: id, p_email: null, p_role: 'none' }); }, 'Üyelikten çıkarıldı', function () { loadMembers(c.id); reloadClubs(); });
    }
  }
  function memberAdd(form) {
    var c = curClub(), inp = form.querySelector('input'), em = inp.value.trim(); if (!c) return;
    if (!EMAIL_RE.test(em)) { toast('Geçerli bir e-posta gir'); inp.focus(); return; }
    run(form.querySelector('[type="submit"]'), function () { return call('admin_set_club_member', { p_club: c.id, p_user: null, p_email: em, p_role: 'admin' }); }, 'Yönetici eklendi', function () { loadMembers(c.id); reloadClubs(); });
  }
  function clubDelete(b) {
    var c = curClub(); if (!c) return;
    if (!confirm(c.name + ' silinsin mi?\n\nKulüp, etkinlikleri, üyelikleri ve duyuruları kalıcı olarak silinir. Ücretli kayıtlar iade listesine düşer. Geri alınamaz.')) return;
    run(b, function () { return call('admin_delete_club', { p_club: c.id }); }, c.name + ' silindi', function () { S.C.open = null; reloadClubs(); var q = $('cQ'); if (q) q.focus(); });
  }

  // ------------------------------------------------------------------ Etkinlikler
  S.E = { q: '', scope: 'upcoming', rows: [], total: 0, loading: false, err: null, open: null, ed: null, seq: 0 };
  function pad2(x) { return (x < 10 ? '0' : '') + x; }
  function toLocalInput(iso) { if (!iso) return ''; var d = new Date(iso); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fromLocalInput(v) {
    var m = String(v || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/); if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]); return isNaN(+d) ? null : d.toISOString();
  }
  function secEvents() {
    var E = S.E;
    $('sec').innerHTML =
      '<div class="head"><div><h1>Etkinlikler</h1><div class="sub">Düzenle, öne çıkar, gizle ya da sil</div></div></div>' +
      '<div class="card"><div class="ctl"><label class="sr" for="eQ">Etkinlik, kulüp ya da düzenleyen ara</label>' +
        '<input class="in grow" id="eQ" type="search" placeholder="Etkinlik, kulüp ya da düzenleyen ara" autocomplete="off" value="' + esc(E.q) + '">' +
        '<div class="tabs" id="eF" role="group" aria-label="Kapsam">' +
          [['upcoming', 'Yaklaşan'], ['past', 'Geçmiş'], ['hidden', 'Gizli'], ['all', 'Tümü']].map(function (x) { return '<button type="button" class="tab' + (E.scope === x[0] ? ' on' : '') + '" data-f="' + x[0] + '"' + pressed(E.scope === x[0]) + '>' + x[1] + '</button>'; }).join('') +
        '</div></div><p class="cnt" id="eCnt" role="status"></p><div id="eList"></div></div>';
    $('eQ').oninput = debounce(function () { E.q = $('eQ') ? $('eQ').value : E.q; loadEvents('reset'); });
    filterGroup('eF', 'data-f', function (k) { E.scope = k; loadEvents('reset'); });
    var L = $('eList');
    L.onclick = function (e) {
      var b;
      if ((b = closest(e.target, '[data-open]', L))) return toggleEvent(b.getAttribute('data-open'));
      if ((b = closest(e.target, '[data-act="del"]', L))) return eventDelete(b);
      if ((b = closest(e.target, '[data-more]', L))) return loadEvents('more');
    };
    L.oninput = function (e) { var k = e.target.getAttribute('data-ed'); if (k && E.ed) E.ed[k] = e.target.value; };
    L.onchange = function (e) { if (e.target.hasAttribute('data-tg')) eventToggle(e.target); };
    L.onsubmit = function (e) { e.preventDefault(); eventSave(e.target); };
    drawEvents(); loadEvents('refresh');
  }
  function loadEvents(mode) {
    var E = S.E, seq = ++E.seq, more = mode === 'more', prev = E.rows.length;
    E.loading = true; drawEvents();
    call('admin_events', { p_q: E.q.trim(), p_scope: E.scope, p_limit: mode === 'refresh' ? Math.min(200, Math.max(50, prev)) : 50, p_offset: more ? prev : 0 }).then(function (d) {
      if (seq !== E.seq) return;
      d = d || {}; E.loading = false; E.err = null; E.total = d.total || 0;
      E.rows = more ? E.rows.concat(d.rows || []) : (d.rows || []);
      drawEvents();
      if (more) { var f = $('eList') && $('eList').querySelectorAll('[data-open]')[prev]; if (f) f.focus(); }
    }).catch(function (e) { if (seq !== E.seq) return; E.loading = false; E.err = errMsg(e); drawEvents(); });
  }
  function drawEvents() {
    var E = S.E, el = $('eList'); if (!el) return;
    $('eCnt').textContent = E.loading && !E.rows.length ? 'Yükleniyor…' : n(E.total) + ' etkinlik' + (E.loading ? ' · yükleniyor…' : '');
    var h = E.err ? '<p class="err pad">' + esc(E.err) + '</p>' : '';
    if (!E.rows.length && !E.loading && !E.err) h += '<div class="empty">Etkinlik yok</div>';
    h += E.rows.map(eventItem).join('');
    if (E.rows.length < E.total) h += '<button type="button" class="ghost wide" data-more="1"' + (E.loading ? ' disabled' : '') + '>' + (E.loading ? 'Yükleniyor…' : 'Daha fazla göster') + '</button>';
    paint(el, h, E.open ? '[data-open="' + E.open + '"]' : null);
  }
  function eventItem(e) {
    var on = S.E.open === e.id;
    return '<div class="li"><button type="button" class="rowb" data-open="' + esc(e.id) + '" aria-expanded="' + on + '"' + (on ? ' aria-controls="ed"' : '') + '>' +
      '<span class="lt"><b>' + esc(e.title) + '</b><span class="s">' + esc([fmt(e.starts_at), e.club || e.host_name || '', e.kind === 'meetup' ? 'buluşma' : '', n(e.going) + '/' + n(e.capacity), Number(e.price) > 0 ? n(e.price) + ' ₺' : ''].filter(Boolean).join(' · ')) + '</span></span>' +
      (e.featured ? badge('Öne çıkan', 'l') : '') + (e.hidden ? badge('Gizli', 'g') : '') +
      '<span class="chev" aria-hidden="true">' + (on ? '▴' : '▾') + '</span></button>' +
      (on ? '<div class="det" id="ed">' + eventDetail(e) + '</div>' : '') + '</div>';
  }
  function eventDetail(e) {
    if (!S.E.ed) S.E.ed = { title: e.title || '', place: e.place || '', capacity: String(e.capacity == null ? '' : e.capacity), when: toLocalInput(e.starts_at) };
    var d = S.E.ed;
    return '<form class="frm" novalidate><div class="g2">' +
        fld('Başlık', '<input class="in" data-ed="title" maxlength="120" value="' + esc(d.title) + '">') +
        fld('Yer', '<input class="in" data-ed="place" maxlength="120" value="' + esc(d.place) + '">') + '</div><div class="g2">' +
        fld('Kontenjan', '<input class="in" data-ed="capacity" type="number" min="1" step="1" inputmode="numeric" value="' + esc(d.capacity) + '">') +
        fld('Başlangıç', '<input class="in" data-ed="when" type="datetime-local" value="' + esc(d.when) + '">') + '</div>' +
        '<div class="fend"><button type="submit" class="a tick">Kaydet</button></div></form>' +
      '<label class="chk"><input type="checkbox" data-tg="featured"' + (e.featured ? ' checked' : '') + '> Öne çıkan</label>' +
      '<label class="chk"><input type="checkbox" data-tg="hidden"' + (e.hidden ? ' checked' : '') + '> Gizli (listelerde görünmez)</label>' +
      '<div class="acts wrap"><button type="button" class="a ink" data-act="del">Etkinliği sil</button></div>';
  }
  function curEvent() { var id = S.E.open; return S.E.rows.find(function (x) { return x.id === id; }); }
  function toggleEvent(id) {
    if (S.E.open === id) { S.E.open = null; drawEvents(); return; }
    S.E.open = id; S.E.ed = null; drawEvents();
  }
  function afterEvent() { S.E.ed = null; loadEvents('refresh'); }
  function eventSave(form) {
    var e = curEvent(); if (!e) return;
    var d = S.E.ed, p = {}, cap = Number(d.capacity), iso = fromLocalInput(d.when);
    if (d.title.trim().length < 3) { toast('Başlık en az 3 harf olmalı'); return; }
    if (!iso) { toast('Başlangıç tarihini ve saatini gir'); return; }
    if (!(cap > 0) || Math.round(cap) !== cap) { toast('Kontenjan pozitif bir tam sayı olmalı'); return; }
    if (d.title.trim() !== e.title) p.title = d.title.trim();
    if (d.place.trim() !== (e.place || '')) p.place = d.place.trim();
    if (cap !== Number(e.capacity)) p.capacity = cap;
    if (iso !== fromLocalInput(toLocalInput(e.starts_at))) p.starts_at = iso;
    if (!Object.keys(p).length) { toast('Değişiklik yok'); return; }
    run(form.querySelector('[type="submit"]'), function () { return call('admin_update_event', { p_event: e.id, p_patch: p }); }, 'Etkinlik güncellendi', afterEvent);
  }
  function eventToggle(cb) {
    var e = curEvent(), k = cb.getAttribute('data-tg'), v = cb.checked, p = {}; if (!e) return;
    p[k] = v;
    var msg = k === 'featured' ? (v ? 'Öne çıkarıldı' : 'Öne çıkarma kaldırıldı') : (v ? 'Gizlendi' : 'Yeniden görünür');
    run(cb, function () { return call('admin_update_event', { p_event: e.id, p_patch: p }); }, msg, afterEvent).then(function (ok) { if (!ok) cb.checked = !v; });
  }
  function eventDelete(b) {
    var e = curEvent(); if (!e) return;
    if (!confirm(e.title + ' silinsin mi?\n\nKayıtlar ve biletler de silinir; ücretli kayıtlar iade listesine düşer. Geri alınamaz.')) return;
    run(b, function () { return call('admin_delete_event', { p_event: e.id }); }, 'Etkinlik silindi', function () { S.E.open = null; afterEvent(); var q = $('eQ'); if (q) q.focus(); });
  }

  // ------------------------------------------------------------------ Yöneticiler
  S.AD = { list: null, err: null };
  function secAdmins() {
    $('sec').innerHTML =
      '<div class="head"><div><h1>Yöneticiler</h1><div class="sub">icap yöneticileri</div></div></div>' +
      '<p class="hint">icap yöneticileri uygulamadaki her şeyi düzenleyebilir. Yöneticiler birbirini banlayamaz ya da silemez; son yönetici çıkarılamaz. Her işlem İşlem kaydı sekmesine yazılır.</p>' +
      '<div class="card" style="margin-bottom:16px"><div id="adList"></div></div>' +
      '<form class="card frm" id="adForm" novalidate><h2>Yönetici ekle</h2><p class="hint">Kişinin icap hesabı olmalı. Yoksa önce Kullanıcılar sekmesinden hesap aç.</p>' +
        '<div class="ctl"><label class="sr" for="adEm">E-posta</label><input class="in grow" id="adEm" type="email" placeholder="E-posta" autocomplete="off">' +
        '<button type="submit" class="btn sm" id="adGo">Yönetici yap</button></div></form>';
    $('adForm').onsubmit = function (e) {
      e.preventDefault();
      var em = $('adEm').value.trim();
      if (!EMAIL_RE.test(em)) { toast('Geçerli bir e-posta gir'); $('adEm').focus(); return; }
      if (!confirm(em + ' icap yöneticisi olsun mu?\n\nUygulamadaki her şeyi düzenleyebilir: kullanıcıları banlar, hesap ve kulüp siler.')) return;
      run($('adGo'), function () { return call('admin_set_platform_admin', { p_email: em, p_on: true }); }, 'Yönetici eklendi', function () { if ($('adEm')) { $('adEm').value = ''; $('adGo').disabled = false; } loadAdmins(); });
    };
    $('adList').onclick = function (e) {
      var b = closest(e.target, '[data-i]', $('adList')); if (!b) return;
      var a = (S.AD.list || [])[+b.getAttribute('data-i')]; if (!a) return;
      var self = a.id === S.me;
      if (!confirm((a.full_name || a.email) + ' yöneticilikten çıkarılsın mı?\n\n' + (self ? 'Kendi yetkini kaldırıyorsun; panele erişimin kapanır.' : 'Yönetim paneline erişimi kapanır.'))) return;
      run(b, function () { return call('admin_set_platform_admin', { p_email: a.email, p_on: false }); }, 'Yöneticilikten çıkarıldı', function () { if (self) load(); else loadAdmins(); });
    };
    drawAdmins(); loadAdmins();
  }
  function loadAdmins() {
    call('admin_list_admins').then(function (d) { S.AD.list = d || []; S.AD.err = null; drawAdmins(); })
      .catch(function (e) { S.AD.err = errMsg(e); drawAdmins(); });
  }
  function drawAdmins() {
    var el = $('adList'); if (!el) return;
    var L = S.AD.list;
    var h = S.AD.err ? '<p class="err pad">' + esc(S.AD.err) + '</p>' : !L ? '<div class="empty">Yükleniyor…</div>' : !L.length ? '<div class="empty">Yönetici yok</div>' :
      '<ul class="mem">' + L.map(function (a, i) {
        var nm = a.full_name || 'İsimsiz';
        return '<li><span class="lt"><b>' + esc(nm) + (a.id === S.me ? ' (sen)' : '') + '</b><span class="s">' + esc(a.email + ' · ' + fmt(a.created_at)) + '</span></span>' +
          (L.length > 1 ? '<button type="button" class="a no" data-i="' + i + '" aria-label="' + esc(a.full_name || a.email) + ' yöneticilikten çıkar">Çıkar</button>' : '') + '</li>';
      }).join('') + '</ul>';
    paint(el, h);
  }

  // ------------------------------------------------------------------ İşlem kaydı
  S.AU = { list: null, err: null };
  function secAudit() {
    $('sec').innerHTML =
      '<div class="head"><div><h1>İşlem kaydı</h1><div class="sub">Son 200 yönetici işlemi</div></div>' +
      '<button type="button" class="ghost" id="auRef">↻ Yenile</button></div><div class="card"><div id="auList" aria-live="polite"></div></div>';
    $('auRef').onclick = function () { loadAudit(); };
    drawAudit(); loadAudit();
  }
  function loadAudit() {
    call('admin_audit_list', { p_limit: 200 }).then(function (d) { S.AU.list = d || []; S.AU.err = null; drawAudit(); })
      .catch(function (e) { S.AU.err = errMsg(e); drawAudit(); });
  }
  function auditExtra(a) {
    var d = a.detail || {};
    if (a.action === 'ban' && d.reason) return 'Gerekçe: ' + d.reason;
    if (a.action === 'club_member') return String(d.user || '') + ' → ' + (ROLE_TR[d.role] || '');
    if (a.action === 'club_update' || a.action === 'event_update') return Object.keys(d).join(', ');
    if (a.action === 'club_delete' && d.events) return d.events + ' etkinlik';
    if (a.action === 'invite_user' && d.name) return String(d.name);
    return '';
  }
  function drawAudit() {
    var el = $('auList'); if (!el) return;
    var L = S.AU.list;
    el.innerHTML = S.AU.err ? '<p class="err pad">' + esc(S.AU.err) + '</p>' : !L ? '<div class="empty">Yükleniyor…</div>' : !L.length ? '<div class="empty">Henüz işlem yok</div>' :
      '<ul class="aul">' + L.map(function (a) {
        var x = auditExtra(a);
        return '<li><div><b>' + esc(a.actor_name || 'Bir yönetici') + '</b> · ' + esc(AUDIT_LABEL[a.action] || a.action) + (a.target_label ? ': ' + esc(a.target_label) : '') + '</div>' +
          '<div class="s">' + esc(fmt(a.created_at) + (x ? ' · ' + x : '')) + '</div></li>';
      }).join('') + '</ul>';
  }

  load();
})();
