// icap · SKS paneli (web). Yetki sunucuda: sks_overview / sks_set_club / sks_decide_permit yalnızca
// kendi kampüsünün SKS yöneticisine (ya da icap yönetimine) çalışır.
(function () {
  var URL = 'https://jjbhkvkrxcqxphocvzir.supabase.co';
  var KEY = 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp';
  var sb = window.supabase.createClient(URL, KEY);
  var $app = document.getElementById('app'), $who = document.getElementById('who');
  var S = { tab: 'permits', d: null, uni: new URLSearchParams(location.search).get('u') || null, rejecting: null };
  var PS = { none: 'İzin istenmedi', requested: 'İzin bekliyor', approved: 'SKS onaylı', rejected: 'Reddedildi' };
  var UNIS = {}; (window.ICAP_UNIS || []).forEach(function (u) { UNIS[u[0]] = { name: u[1], short: u[2] }; });

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function color(c) { return /^#[0-9a-f]{3,8}$/i.test(String(c || '')) ? c : '#7C3AED'; }
  function fg(c) { return ['#C6F432', '#22D3EE'].indexOf(c) >= 0 ? '#15111F' : '#fff'; }
  function n(x) { return Number(x || 0).toLocaleString('tr-TR'); }
  function when(s) { var d = new Date(s); return d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'long' }) + ' · ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }
  function toast(t) { var el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2800); }
  function msgBox(h, p) { $app.innerHTML = '<div class="center"><div class="login"><h1>' + h + '</h1><p>' + p + '</p></div></div>'; }

  function loginView(err) {
    $who.innerHTML = '';
    $app.innerHTML = '<div class="center"><form class="login" id="lf"><h1>SKS paneli</h1><p>icap hesabınla giriş yap. Yetki, kurumsal e-postan doğrulanarak icap ekibince verilir.</p>' +
      '<input class="in" id="em" type="email" placeholder="E-posta" autocomplete="username" required>' +
      '<input class="in" id="pw" type="password" placeholder="Şifre" autocomplete="current-password" required>' +
      (err ? '<div class="err">' + esc(err) + '</div>' : '') + '<button class="btn" id="go">Giriş yap</button></form></div>';
    document.getElementById('lf').onsubmit = function (e) {
      e.preventDefault(); var b = document.getElementById('go'); b.disabled = true; b.textContent = 'Giriş yapılıyor…';
      sb.auth.signInWithPassword({ email: document.getElementById('em').value.trim(), password: document.getElementById('pw').value })
        .then(function (r) { if (r.error) throw r.error; return load(); })
        .catch(function (e) { loginView(/invalid login/i.test(e.message) ? 'E-posta veya şifre hatalı.' : e.message); });
    };
  }

  function load() {
    return sb.auth.getSession().then(function (r) {
      var sess = r.data.session; if (!sess) return loginView();
      $who.innerHTML = '<span>' + esc(sess.user.email) + '</span><button id="out">Çıkış</button>';
      document.getElementById('out').onclick = function () { sb.auth.signOut().then(function () { loginView(); }); };
      return sb.rpc('sks_overview', S.uni ? { p_university: S.uni } : {}).then(function (res) {
        if (res.error) {
          if (/yetkin yok/i.test(res.error.message)) return msgBox('Erişim yok', 'Bu hesabın SKS yetkisi yok. Yetki için icap ekibine kurumsal e-postanla yaz.');
          throw res.error;
        }
        S.d = res.data; render();
      });
    }).catch(function (e) { msgBox('Yüklenemedi', '<span class="err">' + esc(e.message) + '</span>'); });
  }

  function kpi(l, v, d, hot) { return '<div class="kpi' + (hot ? ' hot' : '') + '"><div class="l">' + l + '</div><div class="v">' + v + '</div>' + (d ? '<div class="d">' + d + '</div>' : '') + '</div>'; }
  function tab(k, l, c) { return '<button class="tab' + (S.tab === k ? ' on' : '') + '" data-t="' + k + '">' + l + (c ? '<em>' + c + '</em>' : '') + '</button>'; }

  function permitRow(e, actions) {
    var rej = S.rejecting === e.id;
    return '<div class="permit"><div><h3>' + esc(e.title) + '</h3>' +
      '<div class="s">' + esc(e.club) + (e.official ? ' · <b style="color:var(--ld)">Resmî kulüp</b>' : '') + '</div>' +
      '<div class="s">' + when(e.starts_at) + ' · ' + esc(e.place) + (e.off_campus ? ' · Kampüs dışı' : '') + '</div>' +
      '<div class="s">' + n(e.going) + ' / ' + n(e.capacity) + ' kayıt · ' + n(e.checked_in) + ' giriş · <span class="chip ps-' + esc(e.permit_status) + '">' + PS[e.permit_status] + '</span></div>' +
      (e.permit_note ? '<div class="note">' + esc(e.permit_note) + '</div>' : '') +
      (rej ? '<textarea class="reason" id="why" placeholder="Gerekçe (kulüp yöneticisi görür) — ör. Salon o tarihte dolu; 12 Aralık önerilir."></textarea>' : '') +
      '</div>' + (actions ? '<div class="acts">' + (rej
        ? '<button class="a no" data-a="send-reject" data-id="' + e.id + '">Gerekçeyle reddet</button><button class="a" data-a="cancel" data-id="' + e.id + '">Vazgeç</button>'
        : '<button class="a ok" data-a="permit-ok" data-id="' + e.id + '">İzni onayla</button><button class="a no" data-a="permit-no" data-id="' + e.id + '">Reddet</button>') + '</div>' : '<div></div>') + '</div>';
  }

  function clubRow(c) {
    var v = c.founder_domain ? '<span class="chip ok">✓ ' + esc(c.founder_domain) + ' ile doğrulandı</span>' : '<span class="chip warn">Okul e-postası doğrulanmadı</span>';
    var acts = c.status === 'pending'
      ? '<button class="a ok" data-a="approve" data-id="' + c.id + '">Resmî kulüp olarak onayla</button><button class="a no" data-a="reject" data-id="' + c.id + '">Reddet</button>'
      : c.status === 'active' ? '<button class="a tick" data-a="' + (c.official ? 'unofficial' : 'official') + '" data-id="' + c.id + '">' + (c.official ? 'Resmîliği kaldır' : 'Resmî kulüp yap') + '</button>' : '';
    return '<div class="club"><div class="logo" style="background:' + color(c.color) + ';color:' + fg(c.color) + '">' + esc(c.short) + '</div>' +
      '<div><h3>' + esc(c.name) + (c.official ? ' <span style="color:var(--ld)">🎗</span>' : '') + '</h3><p>' + esc(c.about) + '</p>' +
      '<div class="meta">' + v + (c.official ? '<span class="chip ok">SKS onaylı</span>' : '') +
      '<span class="chip">Kurucu: ' + esc(c.founder_name || '—') + '</span><span class="chip">' + n(c.members) + ' üye · ' + n(c.events) + ' etkinlik</span></div></div>' +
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
    if (S.tab === 'permits') body = permits.length ? permits.map(function (e) { return permitRow(e, true); }).join('') : '<div class="empty">Bekleyen izin başvurusu yok. Kulüpler etkinliklerini SKS onayına gönderdiğinde burada görünür.</div>';
    else if (S.tab === 'clubs') body = (pending.length ? '<h2 style="margin:4px 0 6px">Onay bekleyenler</h2>' + pending.map(clubRow).join('') : '') +
      '<h2 style="margin:14px 0 6px">Yayındaki kulüpler</h2>' + (active.length ? active.map(clubRow).join('') : '<div class="empty">Henüz kulüp yok</div>');
    else if (S.tab === 'report') body = reportView();
    else body = upcoming.length ? upcoming.map(function (e) { return permitRow(e, false); }).join('') : '<div class="empty">Yaklaşan etkinlik yok</div>';

    $app.innerHTML = '<div class="head"><div><h1>SKS paneli</h1><div class="sub">' + esc(title) + '</div></div><button class="ghost" id="ref">↻ Yenile</button></div>' +
      '<div class="kpis">' + kpi('İzin bekleyen', n(st.permits_pending), st.permits_pending ? 'Değerlendirmen gerekiyor' : 'Hepsi güncel', !!st.permits_pending) +
        kpi('Onay bekleyen kulüp', n(st.clubs_pending), '', false) + kpi('Yayındaki kulüp', n(st.clubs_active), n(st.clubs_official) + ' resmî', false) +
        kpi('Son 30 gün kayıt', n(st.registrations_30d), '', false) + kpi('Son 30 gün giriş', n(st.checkins_30d), '', false) +
        kpi('Yaklaşan etkinlik', n(upcoming.length), '', false) + '</div>' +
      '<div class="card"><div class="tabs">' + tab('permits', 'Etkinlik izinleri', permits.length) + tab('clubs', 'Kulüpler', pending.length) + tab('events', 'Yaklaşan etkinlikler', 0) + tab('report', 'Dönem raporu', 0) + '</div>' + body + '</div>';

    document.getElementById('ref').onclick = function () { this.textContent = 'Yenileniyor…'; load(); };
    Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (b) { b.onclick = function () { S.tab = b.getAttribute('data-t'); S.rejecting = null; render(); }; });
    Array.prototype.forEach.call(document.querySelectorAll('.a'), function (b) { b.onclick = function () { act(b); }; });
    if (S.tab === 'report') bindReport();
  }

  // ---------- Dönem raporu: tarih aralığındaki kulüp etkinlikleri, kulüp özeti ve Excel'de açılan CSV ----------
  function iso(d) { return d.toISOString().slice(0, 10); }
  function reportView() {
    if (!S.rFrom) { var t = new Date(); S.rTo = iso(t); t.setMonth(t.getMonth() - 3); S.rFrom = iso(t); }
    var rows = S.rRows, sum = '';
    if (rows && rows.length) {
      var by = {};
      rows.forEach(function (r) {
        var k = r.club; by[k] = by[k] || { club: k, official: r.official, events: 0, reg: 0, ins: 0 };
        by[k].events++; by[k].reg += r.registered; by[k].ins += r.checked_in;
      });
      var list = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.ins - a.ins || b.events - a.events; });
      var tot = list.reduce(function (a, c) { a.e += c.events; a.r += c.reg; a.i += c.ins; return a; }, { e: 0, r: 0, i: 0 });
      sum = '<div class="kpis" style="margin:12px 0">' + kpi('Etkinlik', n(tot.e), '', false) + kpi('Kayıt', n(tot.r), '', false) +
        kpi('Kapıda giriş', n(tot.i), tot.r ? '%' + Math.round(100 * tot.i / tot.r) + ' katılım' : '', false) + kpi('Etkin kulüp', n(list.length), '', false) + '</div>' +
        '<table class="rt"><thead><tr><th>Kulüp</th><th>Etkinlik</th><th>Kayıt</th><th>Giriş</th><th>Katılım</th></tr></thead><tbody>' +
        list.map(function (c) {
          return '<tr><td>' + esc(c.club) + (c.official ? ' <small>resmî</small>' : '') + '</td><td>' + n(c.events) + '</td><td>' + n(c.reg) + '</td><td>' + n(c.ins) + '</td><td>' +
            (c.reg ? '%' + Math.round(100 * c.ins / c.reg) : '–') + '</td></tr>';
        }).join('') + '</tbody></table>';
    } else if (rows) sum = '<div class="empty">Bu aralıkta kulüp etkinliği yok</div>';
    return '<div class="rbar"><label>Başlangıç <input type="date" id="rf" value="' + esc(S.rFrom) + '"></label>' +
      '<label>Bitiş <input type="date" id="rt" value="' + esc(S.rTo) + '"></label>' +
      '<button class="ghost" id="rgo">Göster</button><button class="btn" style="padding:0 16px;height:40px" id="rcsv"' + (rows && rows.length ? '' : ' disabled') + '>CSV indir</button></div>' +
      (S.rErr ? '<p class="err">' + esc(S.rErr) + '</p>' : '') + sum +
      '<p class="sub" style="margin-top:10px">CSV her etkinliği ayrı satırda verir (kulüp, tarih, yer, izin durumu, kayıt ve giriş sayısı). Kişi adı içermez.</p>';
  }
  function bindReport() {
    document.getElementById('rgo').onclick = function () {
      S.rFrom = document.getElementById('rf').value; S.rTo = document.getElementById('rt').value; S.rErr = null; this.textContent = 'Yükleniyor…';
      var args = { p_from: S.rFrom, p_to: S.rTo }; if (S.uni) args.p_university = S.uni;
      sb.rpc('sks_report', args).then(function (r) {
        if (r.error) { S.rErr = /does not exist|could not find/i.test(r.error.message) ? 'Rapor için sunucu güncellemesi bekleniyor.' : r.error.message; S.rRows = null; }
        else S.rRows = r.data || [];
        render();
      });
    };
    document.getElementById('rcsv').onclick = function () {
      var cols = [['university', 'Üniversite'], ['club', 'Kulüp'], ['official', 'Resmî'], ['event_title', 'Etkinlik'], ['starts_at', 'Tarih'], ['place', 'Yer'],
        ['category', 'Kategori'], ['off_campus', 'Kampüs dışı'], ['permit_status', 'SKS izni'], ['capacity', 'Kontenjan'], ['registered', 'Kayıt'], ['checked_in', 'Giriş']];
      var cell = function (v) {
        if (v === true) v = 'evet'; else if (v === false) v = 'hayır'; else if (v == null) v = '';
        v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; // Excel formül enjeksiyonu
        return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      };
      var lines = [cols.map(function (c) { return c[1]; }).join(';')].concat(S.rRows.map(function (r) {
        return cols.map(function (c) { return cell(c[0] === 'starts_at' ? new Date(r.starts_at).toLocaleString('tr-TR') : c[0] === 'university' ? ((UNIS[r.university] || {}).name || r.university) : r[c[0]]); }).join(';');
      }));
      var a = document.createElement('a');
      // window.URL: bu dosyadaki "URL" değişkeni Supabase adresi (tarayıcının URL nesnesini gölgeler)
      a.href = window.URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = 'icap-sks-rapor-' + S.rFrom + '-' + S.rTo + '.csv'; a.click();
      setTimeout(function () { window.URL.revokeObjectURL(a.href); }, 5000);
    };
  }

  function act(b) {
    var a = b.getAttribute('data-a'), id = b.getAttribute('data-id'), p;
    if (a === 'permit-no') { S.rejecting = id; render(); var w = document.getElementById('why'); if (w) w.focus(); return; }
    if (a === 'cancel') { S.rejecting = null; render(); return; }
    if (a === 'send-reject') {
      var why = (document.getElementById('why') || {}).value || '';
      if (why.trim().length < 5) { toast('Reddetme gerekçesi yaz'); return; }
      p = sb.rpc('sks_decide_permit', { p_event: id, p_approve: false, p_note: why.trim() });
    } else if (a === 'permit-ok') p = sb.rpc('sks_decide_permit', { p_event: id, p_approve: true, p_note: '' });
    else { if (a === 'reject' && !confirm('Bu kulüp başvurusu reddedilsin mi?')) return; p = sb.rpc('sks_set_club', { p_club: id, p_action: a }); }
    b.disabled = true;
    p.then(function (r) {
      if (r.error) throw r.error;
      S.rejecting = null;
      toast({ 'permit-ok': 'Etkinlik izni onaylandı', 'send-reject': 'İzin reddedildi, gerekçe kulübe iletildi', approve: 'Kulüp resmî olarak onaylandı', reject: 'Kulüp başvurusu reddedildi', official: 'Kulüp artık resmî', unofficial: 'Resmî rozet kaldırıldı' }[a] || 'Kaydedildi');
      return load();
    }).catch(function (e) { b.disabled = false; toast(e.message); });
  }

  load();
})();
