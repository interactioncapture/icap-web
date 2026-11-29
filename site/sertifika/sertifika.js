/* icap · Katılım sertifikası doğrulama (girişsiz). /sertifika/?c=C-XXXXXXXXXX
   Sunucu: verify_certificate (migration 024). Ad yalnızca sertifika sahibi paylaştıysa döner.
   Dil: ../i18n.js seçer (TR/EN); etkinlik, kulüp ve kişi adları çevrilmez. */
(function () {
  'use strict';
  var sb = window.supabase && window.supabase.createClient('https://jjbhkvkrxcqxphocvzir.supabase.co', 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp', { auth: { persistSession: false } });
  var $app = document.getElementById('app');
  var MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var UNIS = {}; (window.ICAP_UNIS || []).forEach(function (u) { UNIS[u[0]] = u[1]; });

  var I18N = window.ICAP_I18N || { lang: 'tr' };
  function isEn() { return I18N.lang === 'en'; }
  var D = {
    'Sertifika doğrula': 'Verify a certificate',
    'Sertifikanın altındaki kodu yaz (ör. C-1A2B3C4D5E).': 'Enter the code at the bottom of the certificate (e.g. C-1A2B3C4D5E).',
    'Doğrula': 'Verify',
    'Kod biçimi geçersiz. Sertifikadaki kodu olduğu gibi yaz.': 'Invalid code format. Enter the code exactly as it appears on the certificate.',
    'Sayfa yüklenemedi. Bağlantını kontrol edip yenile.': 'The page couldn’t load. Check your connection and refresh.',
    'Bu kodla geçerli bir sertifika bulunamadı.': 'No valid certificate was found for this code.',
    'Sertifika': 'Certificate',
    'Bu sertifikanın sahibi': 'The holder of this certificate',
    'Geçerli sertifika · {code}': 'Valid certificate · {code}',
    'KATILIM SERTİFİKASI': 'CERTIFICATE OF ATTENDANCE',
    // {date}, {club}, {title} önceden kaçırılmış değerlerle doldurulur
    '{date} tarihinde {club} tarafından düzenlenen “{title}” etkinliğine katılmıştır.': 'attended “{title}”, organized by {club} on {date}.',
    'icap ile kapıda doğrulandı': 'verified at the door with icap',
    'Sertifika sahibi adının bu sayfada görünmesini seçmedi.': 'The certificate holder chose not to show their name on this page.',
    'Doğrulama şu an yapılamadı. Biraz sonra tekrar dene.': 'Verification isn’t available right now. Try again in a little while.',
  };
  function T(s, v) {
    var r = (isEn() && D[s]) || s;
    return v ? r.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? String(v[k]) : m; }) : r;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function date(iso, tz) {
    try { return new Date(iso).toLocaleDateString(isEn() ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz || 'Europe/Istanbul' }); }
    catch (e) { var d = new Date(iso); return isEn() ? MONTHS_EN[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  }
  function card(h) { $app.innerHTML = h + '<footer><a href="../">icap</a> · Invite · Connect · Attend · Post · <a href="../' + (isEn() ? 'en/privacy/">Privacy' : 'kvkk/">KVKK') + '</a></footer>'; }
  function form(msg) {
    card((msg ? '<div class="ok bad">' + esc(T(msg)) + '</div>' : '') +
      '<div class="card"><h2>' + esc(T('Sertifika doğrula')) + '</h2><p class="sub">' + esc(T('Sertifikanın altındaki kodu yaz (ör. C-1A2B3C4D5E).')) + '</p>' +
      '<label class="field"><input id="code" placeholder="C-XXXXXXXXXX" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase;letter-spacing:2px"></label>' +
      '<button class="btn" id="go">' + esc(T('Doğrula')) + '</button></div>');
    var go = function () { var v = (document.getElementById('code').value || '').trim(); if (v) location.search = '?c=' + encodeURIComponent(v.toUpperCase()); };
    document.getElementById('go').onclick = go;
    document.getElementById('code').onkeydown = function (e) { if (e.key === 'Enter') go(); };
  }

  var code = (new URLSearchParams(location.search).get('c') || '').trim().toUpperCase();
  if (!code) return form();
  if (!/^C-[0-9A-F]{10}$/.test(code)) return form('Kod biçimi geçersiz. Sertifikadaki kodu olduğu gibi yaz.');
  if (!sb) return card('<div class="err">' + esc(T('Sayfa yüklenemedi. Bağlantını kontrol edip yenile.')) + '</div>');

  sb.rpc('verify_certificate', { p_code: code }).then(function (r) {
    if (r.error) throw r.error;
    var c = Array.isArray(r.data) ? r.data[0] : r.data;
    if (!c) return form('Bu kodla geçerli bir sertifika bulunamadı.');
    document.title = T('Sertifika') + ' · ' + c.title + ' · icap';
    var who = c.shared && c.full_name ? esc(c.full_name) : esc(T('Bu sertifikanın sahibi'));
    card('<div class="ok"><span>✓</span><span>' + esc(T('Geçerli sertifika · {code}', { code: code })) + '</span></div>' +
      '<div class="cert"><div class="kind">' + esc(T('KATILIM SERTİFİKASI')) + '</div>' +
      '<div><h2>' + who + '</h2><p>' + T('{date} tarihinde {club} tarafından düzenlenen “{title}” etkinliğine katılmıştır.', { date: esc(date(c.starts_at, c.tz)), club: esc(c.club), title: esc(c.title) }) + '</p></div>' +
      '<small>' + esc(UNIS[c.university] || 'Interaction Capture') + ' · ' + esc(T('icap ile kapıda doğrulandı')) + '</small></div>' +
      (c.shared ? '' : '<p class="note">' + esc(T('Sertifika sahibi adının bu sayfada görünmesini seçmedi.')) + '</p>'));
  }).catch(function () { card('<div class="err">' + esc(T('Doğrulama şu an yapılamadı. Biraz sonra tekrar dene.')) + '</div>'); });
})();
