/* icap web · dil seçimi (Türkçe / English).
   Sıra: ?lang=en|tr → localStorage 'icap-web-lang' → tarayıcı dili 'tr' ile başlıyorsa tr, değilse en.
   Sayfadaki sabit metinler data-en="…" (ve bağlantılar data-en-href="…") taşır; İngilizcede bunlar yazılır.
   Üst bara küçük bir TR/EN düğmesi eklenir; seçim saklanır. Sayfa betikleri window.ICAP_I18N.lang'e bakar. */
(function () {
  'use strict';
  var KEY = 'icap-web-lang';
  function norm(v) { v = String(v || '').toLowerCase(); return v === 'en' || v === 'tr' ? v : ''; }
  function store(v) { try { localStorage.setItem(KEY, v); return true; } catch (e) { return false; } }
  function pick() {
    var q = '';
    try { q = norm(new URLSearchParams(location.search).get('lang')); } catch (e) { /* yok say */ }
    if (q) { store(q); return q; }
    var s = '';
    try { s = norm(localStorage.getItem(KEY)); } catch (e) { /* gizli sekme */ }
    if (s) return s;
    var n = String(navigator.language || (navigator.languages && navigator.languages[0]) || '').toLowerCase();
    return n.indexOf('tr') === 0 ? 'tr' : 'en';
  }

  var I = { lang: pick(), onChange: null };

  function swap(el, attr, prop) {
    var keep = 'data-tr' + (attr ? '-' + attr : '');
    var cur = attr ? el.getAttribute(attr) : el.textContent;
    if (!el.hasAttribute(keep)) el.setAttribute(keep, cur == null ? '' : cur);
    var v = I.lang === 'en' ? el.getAttribute('data-en' + (attr ? '-' + attr : '')) : el.getAttribute(keep);
    if (attr) el.setAttribute(attr, v); else el.textContent = v;
  }

  function toggle() {
    // Yeni üst bar (.hdr) düğme için yer ayırır (.lang-slot); eski sayfalarda .top'un sonuna eklenir
    var top = document.querySelector('.lang-slot') || document.querySelector('.top');
    if (!top) return;
    var b = top.querySelector('button.lang');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.className = 'lang';
      b.onclick = function () { I.set(I.lang === 'en' ? 'tr' : 'en'); };
      top.appendChild(b);
    }
    b.innerHTML = '<span' + (I.lang === 'tr' ? ' class="on"' : '') + '>TR</span><span' + (I.lang === 'en' ? ' class="on"' : '') + '>EN</span>';
    b.setAttribute('aria-label', I.lang === 'en' ? 'Türkçe\'ye geç' : 'Switch to English');
  }

  I.apply = function () {
    document.documentElement.lang = I.lang;
    var a = document.querySelectorAll('[data-en]'), i;
    for (i = 0; i < a.length; i++) swap(a[i]);
    var h = document.querySelectorAll('[data-en-href]');
    for (i = 0; i < h.length; i++) swap(h[i], 'href');
    var p = document.querySelectorAll('[data-en-placeholder]');
    for (i = 0; i < p.length; i++) swap(p[i], 'placeholder');
    var al = document.querySelectorAll('[data-en-aria-label]');
    for (i = 0; i < al.length; i++) swap(al[i], 'aria-label');
    toggle();
  };

  I.set = function (l) {
    l = norm(l);
    if (!l || l === I.lang) return;
    var saved = store(l), u;
    try {
      u = new URL(location.href);
      if (saved) u.searchParams.delete('lang'); else u.searchParams.set('lang', l);
    } catch (e) { u = null; }
    // Sayfa kendini yeniden çizebiliyorsa (ör. /hesap/: adresteki tek seferlik bağlantı kaybolmasın) yenileme yok
    if (typeof I.onChange === 'function') {
      I.lang = l;
      try { if (u) history.replaceState(history.state, '', u.href); } catch (e) { /* yok say */ }
      I.apply(); I.onChange(l);
      return;
    }
    if (u && u.href !== location.href) location.replace(u.href); else location.reload();
  };

  window.ICAP_I18N = I;
  I.apply();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', I.apply);
})();
