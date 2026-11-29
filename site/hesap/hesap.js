/* icap · Hesap bağlantıları: e-posta doğrulama ve şifre sıfırlama.
   Uygulama ve web, Supabase'e bu sayfayı yönlendirme adresi olarak verir (emailRedirectTo / redirectTo).
   Bağlantı #access_token=…&type=signup|recovery ya da #error=… taşır; supabase-js oturumu adresten kendisi kurar.
   Dil: ../i18n.js seçer (TR/EN). Dil değişince sayfa yenilenmez (tek seferlik bağlantı kaybolmasın), son ekran yeniden çizilir. */
(function () {
  'use strict';
  var URL_ = 'https://jjbhkvkrxcqxphocvzir.supabase.co';
  var KEY = 'sb_publishable_3AHz9Bo5DKvn04tE7dX9vQ_SEBPumcp';
  var $app = document.getElementById('app');

  var I18N = window.ICAP_I18N || { lang: 'tr' };
  function isEn() { return I18N.lang === 'en'; }
  var D = {
    'Sayfa yüklenemedi': 'The page couldn’t load',
    'Bağlantını kontrol edip sayfayı yenile.': 'Check your connection and refresh the page.',
    'icap uygulamasını aç': 'Open the icap app',
    'Yaklaşan etkinlikler': 'Upcoming events',
    'Bağlantının süresi dolmuş': 'This link has expired',
    'Bağlantı açılamadı': 'The link couldn’t be opened',
    'Bu bağlantı daha önce kullanılmış ya da süresi geçmiş. Uygulamada giriş ekranından yenisini iste (şifre için "Şifremi unuttum").': 'This link has already been used or has expired. Request a new one from the login screen in the app (for your password, use “Forgot password”).',
    'Bağlantı geçersiz görünüyor. Uygulamada giriş ekranından yeni bir bağlantı iste.': 'This link looks invalid. Request a new link from the login screen in the app.',
    'Uygulamada "Şifremi unuttum" ile yeni bir bağlantı iste.': 'Request a new link in the app with “Forgot password”.',
    'E-postan doğrulandı 🎉': 'Your email is verified 🎉',
    'Hesabın hazır. icap uygulamasına dönüp e-posta ve şifrenle giriş yapabilirsin.': 'Your account is ready. Go back to the icap app and log in with your email and password.',
    'E-posta adresin güncellendi': 'Your email address has been updated',
    'Bundan sonra yeni adresinle giriş yap.': 'From now on, log in with your new address.',
    'icap hesabı': 'icap account',
    'Bu sayfa doğrulama ve şifre sıfırlama e-postalarındaki bağlantılarla açılır.': 'This page opens from the links in verification and password reset emails.',
    'Bir sorun oluştu': 'Something went wrong',
    'Yeni şifre belirle': 'Set a new password',
    '{email} hesabı için yeni bir şifre yaz.': 'Enter a new password for {email}.',
    'Hesabın için yeni bir şifre yaz.': 'Enter a new password for your account.',
    'Yeni şifre (en az 6 karakter)': 'New password (at least 6 characters)',
    'Yeni şifre (tekrar)': 'New password (again)',
    'Şifreyi kaydet': 'Save password',
    'Şifre en az 6 karakter olmalı.': 'Password must be at least 6 characters.',
    'İki şifre aynı değil.': 'The two passwords don’t match.',
    'Şifren güncellendi': 'Your password has been updated',
    'icap uygulamasına dönüp yeni şifrenle giriş yapabilirsin.': 'Go back to the icap app and log in with your new password.',
    'Yeni şifre eskisinden farklı olmalı.': 'Your new password must be different from the old one.',
    'Bu şifre çok zayıf. Daha uzun ya da karmaşık bir şifre dene.': 'This password is too weak. Try a longer or more complex one.',
    'Bağlantının süresi doldu. Uygulamadan yeni bağlantı iste.': 'The link has expired. Request a new link from the app.',
    'Şifre kaydedilemedi. Bağlantını kontrol edip tekrar dene.': 'Couldn’t save your password. Check your connection and try again.',
  };
  function T(s, v) {
    var r = (isEn() && D[s]) || s;
    return v ? r.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? String(v[k]) : m; }) : r;
  }

  function params(s) { var p = {}; new URLSearchParams(String(s || '').replace(/^[#?]/, '')).forEach(function (v, k) { p[k] = v; }); return p; }
  var hash = params(window.ICAP_AUTH_HASH), query = params(window.ICAP_AUTH_QUERY);
  var type = hash.type || query.type || '';
  // Sayfa yenilenince adres temizlenmiş olur: şifre sıfırlama adımı oturum boyunca hatırlanır
  try {
    if (type === 'recovery') sessionStorage.setItem('icap-recovery', '1');
    else if (!type && sessionStorage.getItem('icap-recovery') === '1') type = 'recovery';
  } catch (_) { /* gizli sekme: yok say */ }
  var errCode = hash.error_code || query.error_code || '';
  var hasError = !!(hash.error || query.error || errCode);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function card(title, body, extra) {
    $app.innerHTML = '<div class="card" style="margin-top:12px"><h2>' + esc(T(title)) + '</h2><p class="sub">' + esc(T(body)) + '</p>' + (extra ? extra() : '') + '</div>' +
      '<footer><a href="../">icap</a> · <a href="../' + (isEn() ? 'en/privacy/">Privacy' : 'kvkk/">KVKK') + '</a></footer>';
  }
  // Son çizilen ekran: dil değişince aynı ekran yeni dilde yeniden çizilir
  var last = null;
  function view(fn) { last = fn; fn(); }
  I18N.onChange = function () { if (last) last(); };

  function APP_BTN() {
    return '<a class="btn" href="icap://" style="text-decoration:none">' + esc(T('icap uygulamasını aç')) + '</a>' +
      '<a class="btn white" href="../" style="text-decoration:none;margin-top:10px">' + esc(T('Yaklaşan etkinlikler')) + '</a>';
  }

  if (!window.supabase) { view(function () { card('Sayfa yüklenemedi', 'Bağlantını kontrol edip sayfayı yenile.'); }); return; }

  if (hasError) {
    var expired = errCode === 'otp_expired' || /expired|invalid/i.test(hash.error_description || query.error_description || '');
    view(function () {
      card(expired ? 'Bağlantının süresi dolmuş' : 'Bağlantı açılamadı',
        expired
          ? 'Bu bağlantı daha önce kullanılmış ya da süresi geçmiş. Uygulamada giriş ekranından yenisini iste (şifre için "Şifremi unuttum").'
          : 'Bağlantı geçersiz görünüyor. Uygulamada giriş ekranından yeni bir bağlantı iste.', APP_BTN);
    });
    return;
  }

  var sb = window.supabase.createClient(URL_, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'icap-web-auth' } });

  sb.auth.getSession().then(function (r) {
    var session = r.data && r.data.session;
    if (type === 'recovery') {
      if (!session) { view(function () { card('Bağlantının süresi dolmuş', 'Uygulamada "Şifremi unuttum" ile yeni bir bağlantı iste.', APP_BTN); }); return; }
      return view(function () { recoveryForm(session); });
    }
    if (type === 'signup' || type === 'email' || type === 'invite' || type === 'magiclink') {
      view(function () { card('E-postan doğrulandı 🎉', 'Hesabın hazır. icap uygulamasına dönüp e-posta ve şifrenle giriş yapabilirsin.', APP_BTN); });
      return;
    }
    if (type === 'email_change') { view(function () { card('E-posta adresin güncellendi', 'Bundan sonra yeni adresinle giriş yap.', APP_BTN); }); return; }
    view(function () { card('icap hesabı', 'Bu sayfa doğrulama ve şifre sıfırlama e-postalarındaki bağlantılarla açılır.', APP_BTN); });
  }).catch(function () { view(function () { card('Bir sorun oluştu', 'Bağlantını kontrol edip sayfayı yenile.', APP_BTN); }); });

  function recoveryForm(session) {
    var lock = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="3"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    var email = session.user && session.user.email;
    // card() çevirir ve kaçırır; e-posta adresi kullanıcı verisidir, metne yerleştirilip bütün olarak kaçırılır
    card('Yeni şifre belirle', email ? T('{email} hesabı için yeni bir şifre yaz.', { email: email }) : 'Hesabın için yeni bir şifre yaz.', function () {
      return '<label class="field">' + lock + '<input id="pw1" type="password" placeholder="' + esc(T('Yeni şifre (en az 6 karakter)')) + '" autocomplete="new-password"></label>' +
        '<label class="field">' + lock + '<input id="pw2" type="password" placeholder="' + esc(T('Yeni şifre (tekrar)')) + '" autocomplete="new-password"></label>' +
        '<div id="msg"></div><button class="btn" id="save">' + esc(T('Şifreyi kaydet')) + '</button>';
    });
    var $save = document.getElementById('save'), $msg = document.getElementById('msg');
    function fail(t) { $msg.innerHTML = '<div class="err">' + esc(T(t)) + '</div>'; }
    function save() {
      var a = document.getElementById('pw1').value || '', b = document.getElementById('pw2').value || '';
      if (a.length < 6) return fail('Şifre en az 6 karakter olmalı.');
      if (a !== b) return fail('İki şifre aynı değil.');
      $save.disabled = true; $save.innerHTML = '<span class="spin"></span>'; $msg.innerHTML = '';
      sb.auth.updateUser({ password: a }).then(function (r) {
        if (r.error) throw r.error;
        try { sessionStorage.removeItem('icap-recovery'); } catch (_) { /* yok say */ }
        // Sıfırlama oturumu bu tarayıcıda açık kalmasın (ortak bilgisayar)
        sb.auth.signOut().catch(function () {});
        view(function () { card('Şifren güncellendi', 'icap uygulamasına dönüp yeni şifrenle giriş yapabilirsin.', APP_BTN); });
      }).catch(function (e) {
        var m = String((e && e.message) || '').toLowerCase();
        $save.disabled = false; $save.textContent = T('Şifreyi kaydet');
        if (m.indexOf('different from the old') >= 0 || m.indexOf('same') >= 0) return fail('Yeni şifre eskisinden farklı olmalı.');
        if (m.indexOf('weak') >= 0 || m.indexOf('at least') >= 0) return fail('Bu şifre çok zayıf. Daha uzun ya da karmaşık bir şifre dene.');
        if (m.indexOf('session') >= 0 || m.indexOf('jwt') >= 0 || m.indexOf('expired') >= 0) return fail('Bağlantının süresi doldu. Uygulamadan yeni bağlantı iste.');
        fail('Şifre kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
      });
    }
    $save.onclick = save;
    document.getElementById('pw2').onkeydown = function (e) { if (e.key === 'Enter') save(); };
  }
})();
