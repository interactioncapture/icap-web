// icap · SKS paneli (web). Yetki sunucuda: sks_overview / sks_set_club / sks_decide_permit yalnızca
// kendi kampüsünün SKS yöneticisine (ya da icap yönetimine) çalışır.
(function () {
  var URL = 'https://jjbhkvkrxcqxphocvzir.supabase.co';
  var KEY = 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp';
  var sb = window.supabase.createClient(URL, KEY);
  var $app = document.getElementById('app'), $who = document.getElementById('who');
  var S = { tab: 'permits', d: null, uni: new URLSearchParams(location.search).get('u') || null, rejecting: null };
  // Dil: ../i18n.js (TR/EN). İngilizcede ABD biçimi (en-US, 12 saat); Türkçe çıktı aynen kalır.
  function isEn() { return (window.ICAP_I18N || {}).lang === 'en'; }
  function t(tr, en) { return isEn() ? en : tr; }
  function pl(x, one, many) { return Number(x || 0) === 1 ? one : many; } // İngilizce tekil/çoğul
  var PS = isEn()
    ? { none: 'No permit requested', requested: 'Permit pending', approved: 'Student Life approved', rejected: 'Declined' }
    : { none: 'İzin istenmedi', requested: 'İzin bekliyor', approved: 'SKS onaylı', rejected: 'Reddedildi' };
  var UNIS = {}; (window.ICAP_UNIS || []).forEach(function (u) { UNIS[u[0]] = { name: u[1], short: u[2] }; });

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function color(c) { return /^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : '#7C3AED'; }
  function fg(c) { return ['#C6F432', '#22D3EE'].indexOf(c) >= 0 ? '#15111F' : '#fff'; }
  function n(x) { return Number(x || 0).toLocaleString(isEn() ? 'en-US' : 'tr-TR'); }
  function pct(x) { return isEn() ? x + '%' : '%' + x; }
  function when(s) {
    var d = new Date(s);
    if (isEn()) return d.toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' }) + ' · ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'long' }) + ' · ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }
  function toast(t) { var el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2800); }
  function msgBox(h, p) { $app.innerHTML = '<div class="center"><div class="login"><h1>' + h + '</h1><p>' + p + '</p></div></div>'; }

  function loginView(err) {
    $who.innerHTML = '';
    $app.innerHTML = '<div class="center"><form class="login" id="lf"><h1>' + t('SKS paneli', 'Student Life panel') + '</h1><p>' +
      t('icap hesabınla giriş yap. Yetki, kurumsal e-postan doğrulanarak icap ekibince verilir.', 'Sign in with your icap account. Access is granted by the icap team after verifying your institutional email.') + '</p>' +
      '<input class="in" id="em" type="email" placeholder="' + t('E-posta', 'Email') + '" autocomplete="username" required>' +
      '<input class="in" id="pw" type="password" placeholder="' + t('Şifre', 'Password') + '" autocomplete="current-password" required>' +
      (err ? '<div class="err">' + esc(err) + '</div>' : '') + '<button class="btn" id="go">' + t('Giriş yap', 'Sign in') + '</button></form></div>';
    document.getElementById('lf').onsubmit = function (e) {
      e.preventDefault(); var b = document.getElementById('go'); b.disabled = true; b.textContent = t('Giriş yapılıyor…', 'Signing in…');
      sb.auth.signInWithPassword({ email: document.getElementById('em').value.trim(), password: document.getElementById('pw').value })
        .then(function (r) { if (r.error) throw r.error; return load(); })
        .catch(function (e) { loginView(/invalid login/i.test(e.message) ? t('E-posta veya şifre hatalı.', 'Incorrect email or password.') : e.message); });
    };
  }

  function load() {
    return sb.auth.getSession().then(function (r) {
      var sess = r.data.session; if (!sess) return loginView();
      $who.innerHTML = '<span>' + esc(sess.user.email) + '</span><button id="out">' + t('Çıkış', 'Sign out') + '</button>';
      document.getElementById('out').onclick = function () { sb.auth.signOut().then(function () { loginView(); }); };
      return sb.rpc('sks_overview', S.uni ? { p_university: S.uni } : {}).then(function (res) {
        if (res.error) {
          if (/yetkin yok/i.test(res.error.message)) return msgBox(t('Erişim yok', 'No access'), t('Bu hesabın SKS yetkisi yok. Yetki için icap ekibine kurumsal e-postanla yaz.', 'This account doesn\'t have Student Life access. To request access, email the icap team from your institutional email address.'));
          throw res.error;
        }
        S.d = res.data; render();
      });
    }).catch(function (e) { msgBox(t('Yüklenemedi', 'Couldn\'t load'), '<span class="err">' + esc(e.message) + '</span>'); });
  }

  function kpi(l, v, d, hot) { return '<div class="kpi' + (hot ? ' hot' : '') + '"><div class="l">' + l + '</div><div class="v">' + v + '</div>' + (d ? '<div class="d">' + d + '</div>' : '') + '</div>'; }
  function tab(k, l, c) { return '<button class="tab' + (S.tab === k ? ' on' : '') + '" data-t="' + k + '">' + l + (c ? '<em>' + c + '</em>' : '') + '</button>'; }

  function permitRow(e, actions) {
    var rej = S.rejecting === e.id;
    return '<div class="permit"><div><h3>' + esc(e.title) + '</h3>' +
      '<div class="s">' + esc(e.club) + (e.official ? ' · <b style="color:var(--ld)">' + t('Resmî kulüp', 'Official club') + '</b>' : '') + '</div>' +
      '<div class="s">' + when(e.starts_at) + ' · ' + esc(e.place) + (e.off_campus ? ' · ' + t('Kampüs dışı', 'Off campus') : '') + '</div>' +
      '<div class="s">' + n(e.going) + ' / ' + n(e.capacity) + t(' kayıt · ', ' registered · ') + n(e.checked_in) + t(' giriş', ' checked in') + ' · <span class="chip ps-' + esc(e.permit_status) + '">' + PS[e.permit_status] + '</span></div>' +
      (e.permit_note ? '<div class="note">' + esc(e.permit_note) + '</div>' : '') +
      (rej ? '<textarea class="reason" id="why" placeholder="' + t('Gerekçe (kulüp yöneticisi görür) — ör. Salon o tarihte dolu; 12 Aralık önerilir.', 'Reason (visible to the club admin) — e.g., The hall is booked that day; we suggest December 12.') + '"></textarea>' : '') +
      '</div>' + (actions ? '<div class="acts">' + (rej
        ? '<button class="a no" data-a="send-reject" data-id="' + e.id + '">' + t('Gerekçeyle reddet', 'Decline with reason') + '</button><button class="a" data-a="cancel" data-id="' + e.id + '">' + t('Vazgeç', 'Cancel') + '</button>'
        : '<button class="a ok" data-a="permit-ok" data-id="' + e.id + '">' + t('İzni onayla', 'Approve permit') + '</button><button class="a no" data-a="permit-no" data-id="' + e.id + '">' + t('Reddet', 'Decline') + '</button>') + '</div>' : '<div></div>') + '</div>';
  }

  function clubRow(c) {
    var v = c.founder_domain
      ? '<span class="chip ok">✓ ' + (isEn() ? 'Verified with ' + esc(c.founder_domain) : esc(c.founder_domain) + ' ile doğrulandı') + '</span>'
      : '<span class="chip warn">' + t('Okul e-postası doğrulanmadı', 'School email not verified') + '</span>';
    var acts = c.status === 'pending'
      ? '<button class="a ok" data-a="approve" data-id="' + c.id + '">' + t('Resmî kulüp olarak onayla', 'Approve as official club') + '</button><button class="a no" data-a="reject" data-id="' + c.id + '">' + t('Reddet', 'Decline') + '</button>'
      : c.status === 'active' ? '<button class="a tick" data-a="' + (c.official ? 'unofficial' : 'official') + '" data-id="' + c.id + '">' + (c.official ? t('Resmîliği kaldır', 'Remove official status') : t('Resmî kulüp yap', 'Make official club')) + '</button>' : '';
    return '<div class="club"><div class="logo" style="background:' + color(c.color) + ';color:' + fg(c.color) + '">' + esc(c.short) + '</div>' +
      '<div><h3>' + esc(c.name) + (c.official ? ' <span style="color:var(--ld)">🎗</span>' : '') + '</h3><p>' + esc(c.about) + '</p>' +
      '<div class="meta">' + v + (c.official ? '<span class="chip ok">' + t('SKS onaylı', 'Student Life approved') + '</span>' : '') +
      '<span class="chip">' + t('Kurucu: ', 'Founder: ') + esc(c.founder_name || '—') + '</span><span class="chip">' +
      (isEn() ? n(c.members) + pl(c.members, ' member', ' members') + ' · ' + n(c.events) + pl(c.events, ' event', ' events') : n(c.members) + ' üye · ' + n(c.events) + ' etkinlik') + '</span></div></div>' +
      '<div class="acts">' + acts + '</div></div>';
  }

  function render() {
    var d = S.d, st = d.stats || {};
    var unis = d.universities || [];
    var permits = (d.events || []).filter(function (e) { return e.permit_status === 'requested'; });
    var pending = (d.clubs || []).filter(function (c) { return c.status === 'pending'; });
    var active = (d.clubs || []).filter(function (c) { return c.status === 'active'; });
    var upcoming = (d.events || []).filter(function (e) { return new Date(e.starts_at).getTime() > Date.now() - 864e5; });
    var title = unis.map(function (u) { return (UNIS[u] || {}).name || u; }).join(' · ');
    var body = '';
    if (S.tab === 'permits') body = permits.length ? permits.map(function (e) { return permitRow(e, true); }).join('') : '<div class="empty">' + t('Bekleyen izin başvurusu yok. Kulüpler etkinliklerini SKS onayına gönderdiğinde burada görünür.', 'No pending permit requests. When clubs submit events for Student Life approval, they\'ll show up here.') + '</div>';
    else if (S.tab === 'clubs') body = (pending.length ? '<h2 style="margin:4px 0 6px">' + t('Onay bekleyenler', 'Awaiting approval') + '</h2>' + pending.map(clubRow).join('') : '') +
      '<h2 style="margin:14px 0 6px">' + t('Yayındaki kulüpler', 'Active clubs') + '</h2>' + (active.length ? active.map(clubRow).join('') : '<div class="empty">' + t('Henüz kulüp yok', 'No clubs yet') + '</div>');
    else if (S.tab === 'report') body = reportView();
    else body = upcoming.length ? upcoming.map(function (e) { return permitRow(e, false); }).join('') : '<div class="empty">' + t('Yaklaşan etkinlik yok', 'No upcoming events') + '</div>';

    $app.innerHTML = '<div class="head"><div><h1>' + t('SKS paneli', 'Student Life panel') + '</h1><div class="sub">' + esc(title) + '</div></div><button class="ghost" id="ref">↻ ' + t('Yenile', 'Refresh') + '</button></div>' +
      '<div class="kpis">' + kpi(t('İzin bekleyen', 'Pending permits'), n(st.permits_pending), st.permits_pending ? t('Değerlendirmen gerekiyor', 'Needs your review') : t('Hepsi güncel', 'All caught up'), !!st.permits_pending) +
        kpi(t('Onay bekleyen kulüp', 'Clubs awaiting approval'), n(st.clubs_pending), '', false) + kpi(t('Yayındaki kulüp', 'Active clubs'), n(st.clubs_active), n(st.clubs_official) + t(' resmî', ' official'), false) +
        kpi(t('Son 30 gün kayıt', 'Registrations (last 30 days)'), n(st.registrations_30d), '', false) + kpi(t('Son 30 gün giriş', 'Check-ins (last 30 days)'), n(st.checkins_30d), '', false) +
        kpi(t('Yaklaşan etkinlik', 'Upcoming events'), n(upcoming.length), '', false) + '</div>' +
      '<div class="card"><div class="tabs">' + tab('permits', t('Etkinlik izinleri', 'Event permits'), permits.length) + tab('clubs', t('Kulüpler', 'Clubs'), pending.length) + tab('events', t('Yaklaşan etkinlikler', 'Upcoming events'), 0) + tab('report', t('Dönem raporu', 'Term report'), 0) + '</div>' + body + '</div>';

    document.getElementById('ref').onclick = function () { this.textContent = t('Yenileniyor…', 'Refreshing…'); load(); };
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) { b.onclick = function () { S.tab = b.getAttribute('data-t'); S.rejecting = null; render(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('.a'), function (b) { b.onclick = function () { act(b); }; });
    if (S.tab === 'report') bindReport();
  }

  // ---------- Dönem raporu: tarih aralığındaki kulüp etkinlikleri, kulüp özeti ve Excel'de açılan CSV ----------
  function iso(d) { return d.toISOString().slice(0, 10); }
  function reportView() {
    if (!S.rFrom) { var d0 = new Date(); S.rTo = iso(d0); d0.setMonth(d0.getMonth() - 3); S.rFrom = iso(d0); }
    var rows = S.rRows, sum = '';
    if (rows && rows.length) {
      var by = {};
      rows.forEach(function (r) {
        var k = r.club; by[k] = by[k] || { club: k, official: r.official, events: 0, reg: 0, ins: 0 };
        by[k].events++; by[k].reg += r.registered; by[k].ins += r.checked_in;
      });
      var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.ins - a.ins || b.events - a.events; });
      var tot = list.reduce(function (a, c) { a.e += c.events; a.r += c.reg; a.i += c.ins; return a; }, { e: 0, r: 0, i: 0 });
      sum = '<div class="kpis" style="margin:12px 0">' + kpi(t('Etkinlik', 'Events'), n(tot.e), '', false) + kpi(t('Kayıt', 'Registrations'), n(tot.r), '', false) +
        kpi(t('Kapıda giriş', 'Door check-ins'), n(tot.i), tot.r ? pct(Math.round(100 * tot.i / tot.r)) + t(' katılım', ' attendance') : '', false) + kpi(t('Etkin kulüp', 'Active clubs'), n(list.length), '', false) + '</div>' +
        '<table class="rt"><thead><tr><th>' + t('Kulüp', 'Club') + '</th><th>' + t('Etkinlik', 'Events') + '</th><th>' + t('Kayıt', 'Registered') + '</th><th>' + t('Giriş', 'Checked in') + '</th><th>' + t('Katılım', 'Attendance') + '</th></tr></thead><tbody>' +
        list.map(function (c) {
          return '<tr><td>' + esc(c.club) + (c.official ? ' <small>' + t('resmî', 'official') + '</small>' : '') + '</td><td>' + n(c.events) + '</td><td>' + n(c.reg) + '</td><td>' + n(c.ins) + '</td><td>' +
            (c.reg ? pct(Math.round(100 * c.ins / c.reg)) : '–') + '</td></tr>';
        }).join('') + '</tbody></table>';
    } else if (rows) sum = '<div class="empty">' + t('Bu aralıkta kulüp etkinliği yok', 'No club events in this date range') + '</div>';
    return '<div class="rbar"><label>' + t('Başlangıç', 'From') + ' <input type="date" id="rf" value="' + esc(S.rFrom) + '"></label>' +
      '<label>' + t('Bitiş', 'To') + ' <input type="date" id="rt" value="' + esc(S.rTo) + '"></label>' +
      '<button class="ghost" id="rgo">' + t('Göster', 'Show') + '</button><button class="btn" style="padding:0 16px;height:40px" id="rcsv"' + (rows && rows.length ? '' : ' disabled') + '>' + t('CSV indir', 'Download CSV') + '</button></div>' +
      (S.rErr ? '<p class="err">' + esc(S.rErr) + '</p>' : '') + sum +
      '<p class="sub" style="margin-top:10px">' + t('CSV her etkinliği ayrı satırda verir (kulüp, tarih, yer, izin durumu, kayıt ve giriş sayısı). Kişi adı içermez.', 'The CSV lists each event on its own row (club, date, location, permit status, registrations and check-ins). It contains no personal names.') + '</p>';
  }
  function bindReport() {
    document.getElementById('rgo').onclick = function () {
      S.rFrom = document.getElementById('rf').value; S.rTo = document.getElementById('rt').value; S.rErr = null; this.textContent = t('Yükleniyor…', 'Loading…');
      var args = { p_from: S.rFrom, p_to: S.rTo }; if (S.uni) args.p_university = S.uni;
      sb.rpc('sks_report', args).then(function (r) {
        if (r.error) { S.rErr = /does not exist|could not find/i.test(r.error.message) ? t('Rapor için sunucu güncellemesi bekleniyor.', 'Reports need a server update that hasn\'t been deployed yet.') : r.error.message; S.rRows = null; }
        else S.rRows = r.data || [];
        render();
      });
    };
    document.getElementById('rcsv').onclick = function () {
      var en = isEn();
      var cols = en
        ? [['university', 'University'], ['club', 'Club'], ['official', 'Official'], ['event_title', 'Event'], ['starts_at', 'Date'], ['place', 'Location'],
          ['category', 'Category'], ['off_campus', 'Off campus'], ['permit_status', 'Student Life permit'], ['capacity', 'Capacity'], ['registered', 'Registered'], ['checked_in', 'Checked in']]
        : [['university', 'Üniversite'], ['club', 'Kulüp'], ['official', 'Resmî'], ['event_title', 'Etkinlik'], ['starts_at', 'Tarih'], ['place', 'Yer'],
          ['category', 'Kategori'], ['off_campus', 'Kampüs dışı'], ['permit_status', 'SKS izni'], ['capacity', 'Kontenjan'], ['registered', 'Kayıt'], ['checked_in', 'Giriş']];
      // ABD Excel'i virgülle ayırır (Türkçe Excel noktalı virgülle); İngilizcede virgül, tırnaklama da ona göre
      var sep = en ? ',' : ';', quote = en ? /[",;\r\n]/ : /[";\n]/;
      var cell = function (v) {
        if (v === true) v = en ? 'yes' : 'evet'; else if (v === false) v = en ? 'no' : 'hayır'; else if (v == null) v = '';
        v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; // Excel formül enjeksiyonu
        return quote.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      };
      var stamp = function (s) {
        return en ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : new Date(s).toLocaleString('tr-TR');
      };
      var lines = [cols.map(function (c) { return c[1]; }).join(sep)].concat(S.rRows.map(function (r) {
        return cols.map(function (c) { return cell(c[0] === 'starts_at' ? stamp(r.starts_at) : c[0] === 'university' ? ((UNIS[r.university] || {}).name || r.university) : r[c[0]]); }).join(sep);
      }));
      var a = document.createElement('a');
      // window.URL: bu dosyadaki "URL" değişkeni Supabase adresi (tarayıcının URL nesnesini gölgeler)
      a.href = window.URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = (en ? 'icap-student-life-report-' : 'icap-sks-rapor-') + S.rFrom + '-' + S.rTo + '.csv'; a.click();
      setTimeout(function () { window.URL.revokeObjectURL(a.href); }, 5000);
    };
  }

  function act(b) {
    var a = b.getAttribute('data-a'), id = b.getAttribute('data-id'), p;
    if (a === 'permit-no') { S.rejecting = id; render(); var w = document.getElementById('why'); if (w) w.focus(); return; }
    if (a === 'cancel') { S.rejecting = null; render(); return; }
    if (a === 'send-reject') {
      var why = (document.getElementById('why') || {}).value || '';
      if (why.trim().length < 5) { toast(t('Reddetme gerekçesi yaz', 'Please enter a reason for declining')); return; }
      p = sb.rpc('sks_decide_permit', { p_event: id, p_approve: false, p_note: why.trim() });
    } else if (a === 'permit-ok') p = sb.rpc('sks_decide_permit', { p_event: id, p_approve: true, p_note: '' });
    else { if (a === 'reject' && !confirm(t('Bu kulüp başvurusu reddedilsin mi?', 'Decline this club application?'))) return; p = sb.rpc('sks_set_club', { p_club: id, p_action: a }); }
    b.disabled = true;
    p.then(function (r) {
      if (r.error) throw r.error;
      S.rejecting = null;
      toast((isEn()
        ? { 'permit-ok': 'Event permit approved', 'send-reject': 'Permit declined; the reason was sent to the club', approve: 'Club approved as official', reject: 'Club application declined', official: 'The club is now official', unofficial: 'Official badge removed' }
        : { 'permit-ok': 'Etkinlik izni onaylandı', 'send-reject': 'İzin reddedildi, gerekçe kulübe iletildi', approve: 'Kulüp resmî olarak onaylandı', reject: 'Kulüp başvurusu reddedildi', official: 'Kulüp artık resmî', unofficial: 'Resmî rozet kaldırıldı' })[a] || t('Kaydedildi', 'Saved'));
      return load();
    }).catch(function (e) { b.disabled = false; toast(e.message); });
  }

  load();
})();
