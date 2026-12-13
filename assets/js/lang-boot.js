// Runs in <head>, before the page is drawn (classic script, not a module).
// Bangla first for every visitor (owner 2026-12-05). The language is:
//   ?lang=bn|en in the URL  >  the visitor's saved choice  >  Bangla.
// The admin pages always stay English.
// Bangla pages are hidden for a moment until assets/js/lib/i18n.js has swapped the text, so nobody
// sees English flash first. A 2.5 s safety net always shows the page.
(function () {
  var KEY = 'freelink-lang';
  var path = location.pathname;
  var skip = path.indexOf('/admin/') === 0;
  var lang = 'bn';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    var saved = localStorage.getItem(KEY);
    if (q === 'bn' || q === 'en') { lang = q; localStorage.setItem(KEY, q); }
    else if (saved === 'bn' || saved === 'en') lang = saved;
  } catch (e) { /* storage blocked: Bangla */ }
  if (skip) lang = 'en';
  var html = document.documentElement;
  html.setAttribute('data-lang', lang);
  if (lang === 'bn') {
    html.lang = 'bn';
    html.classList.add('i18n-wait');
    var st = document.createElement('style');
    st.textContent = 'html.i18n-wait body{opacity:0}';
    document.head.appendChild(st);
    setTimeout(function () { html.classList.remove('i18n-wait'); }, 2500);
  }
  // Tell search engines both versions exist (same URL, ?lang=). Bangla is the default.
  if (!skip) {
    var base = location.origin + path;
    [['bn', base + '?lang=bn'], ['en', base + '?lang=en'], ['x-default', base]].forEach(function (a) {
      var l = document.createElement('link');
      l.rel = 'alternate'; l.hreflang = a[0]; l.href = a[1];
      document.head.appendChild(l);
    });
  }
})();
