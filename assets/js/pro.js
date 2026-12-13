/* AVRASTRO Pro — static site (pro.avrastro.com). Gives the theme script (site.js: menu drawer, film play button) its
   texts from the page's own <html data-*> attributes, and switches the plans between monthly and yearly prices exactly
   as the website's plugin does. No cookies, no storage, no tracking. Loaded before site.js (both defer).
   7 Dec 2026 (owner): the founding-members counter — ONE request without credentials to the platform's public
   <platform>/v1/public/founding (counts only): «Απομένουν Χ από 50 θέσεις ιδρυτικού μέλους», at 0 «Οι θέσεις ιδρυτικών
   μελών καλύφθηκαν» and the founding prices go; when the platform says payments are live, «Οι πληρωμές online
   ενεργοποιούνται σύντομα» goes too. Without an answer the page keeps its built-in texts (no number). */
(function () {
  'use strict';
  var root = document.documentElement;
  var d = root.dataset || {};
  window.VERO_SITE = { lang: root.lang, strings: { menu: d.menu, close: d.close, submenu: d.submenu } };
  var each = function (sel, scope, fn) { Array.prototype.forEach.call((scope || document).querySelectorAll(sel), fn); };

  each('[data-vc-pricing]', document, function (box) {
    var radios = box.querySelectorAll('input[name="vc-interval"]');
    var apply = function () {
      var year = Array.prototype.some.call(radios, function (r) { return r.checked && r.value === 'year'; });
      var full = !!box.querySelector('.vc-founding.is-full');
      each('[data-vc-price-month]', box, function (e) { e.hidden = year; });
      each('[data-vc-price-year]', box, function (e) { e.hidden = !year; });
      each('[data-vc-founding-price]', box, function (e) { e.hidden = full || e.getAttribute('data-vc-founding-price') !== (year ? 'year' : 'month'); });
      each('[data-vc-plan-link]', box, function (a) {
        var h = year ? a.getAttribute('data-href-year') : a.getAttribute('data-href-month');
        if (h) a.href = h;
      });
    };
    Array.prototype.forEach.call(radios, function (r) { r.addEventListener('change', apply); });
    box.addEventListener('vc-founding', apply);
    apply();
  });

  var banners = document.querySelectorAll('[data-vc-founding][data-vc-founding-url]');
  if (!banners.length || typeof fetch !== 'function') return;
  var url = banners[0].getAttribute('data-vc-founding-url');
  fetch(url, { credentials: 'omit', headers: { Accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return;
    var total = Number(j.total), remaining = Number(j.remaining);
    if (j.billing === 'live') each('[data-vc-not-live]', document, function (e) { e.hidden = true; });
    if (!(total > 0) || !(remaining >= 0) || remaining > total || Math.floor(remaining) !== remaining) return;
    var full = remaining === 0;
    Array.prototype.forEach.call(banners, function (b) {
      b.classList.toggle('is-full', full);
      var count = b.querySelector('[data-vc-founding-count]');
      // numbers only once 10 places are really taken (owner 10 Dec 2026; the same rule as the website's connect.ts)
      var shows = full || total - remaining >= 10;
      if (count && shows) count.textContent = full ? (b.getAttribute('data-full') || '') : (b.getAttribute('data-left') || '').replace('%1$d', String(remaining)).replace('%2$d', String(total));
      var bar = b.querySelector('[data-vc-founding-bar]');
      if (bar) { bar.hidden = full || !shows; if (bar.firstElementChild) bar.firstElementChild.style.width = Math.round(((total - remaining) / total) * 100) + '%'; }
      var box = b.closest('[data-vc-pricing]');
      if (box) box.dispatchEvent(new Event('vc-founding'));
    });
  }).catch(function () { /* keep the built-in texts */ });
})();
