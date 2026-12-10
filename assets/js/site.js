/* AVRASTRO theme — navigation (menu drawer, sub-menus), the article library's "more" link and the explainer films' play button. No storage, no demo logic.
   (8.8.0: the reading aids are in a11y.js, loaded on the WordPress site only.) */
(function () {
  'use strict';
  var S = (window.VERO_SITE && window.VERO_SITE.strings) || {};
  var toggle = document.querySelector('[data-menu-toggle]');
  var nav = document.querySelector('[data-nav]');
  var label = toggle && toggle.querySelector('.menu-toggle__label');

  function setMenu(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    if (label) label.textContent = open ? (S.close || 'Κλείσιμο') : (S.menu || 'Μενού');
    if (open) {
      var first = nav.querySelector('a, button');
      if (first) first.focus();
    }
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
    });
    var mq = window.matchMedia('(min-width: 1181px)');
    var onChange = function () { if (mq.matches) setMenu(false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }

  // disclosure sub-menus
  var subs = Array.prototype.slice.call(document.querySelectorAll('.nav-link--toggle'));
  function closeAll(except) {
    subs.forEach(function (b) {
      if (b === except) return;
      b.setAttribute('aria-expanded', 'false');
      var l = document.getElementById(b.getAttribute('aria-controls'));
      if (l) l.hidden = true;
    });
  }
  subs.forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('aria-expanded') !== 'true';
      closeAll(b);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      var l = document.getElementById(b.getAttribute('aria-controls'));
      if (l) l.hidden = !open;
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.has-sub')) closeAll(null);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = subs.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
    if (open) { closeAll(null); open.focus(); }
  });

  // article library: "More articles" adds the next page under the cards already shown. Without script (or if the
  // request fails) it is an ordinary link to the next page, and the numbered pages below it always work.
  var more = document.querySelector('[data-vero-more]');
  var list = document.querySelector('[data-vero-list]');
  if (more && list && window.fetch && window.DOMParser) {
    var status = document.querySelector('[data-vero-more-status]');
    more.addEventListener('click', function (e) {
      if (more.getAttribute('aria-busy') === 'true') { e.preventDefault(); return; }
      e.preventDefault();
      more.setAttribute('aria-busy', 'true');
      fetch(more.href, { credentials: 'same-origin' })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          var cards = doc.querySelectorAll('[data-vero-list] > .post-card');
          if (!cards.length) throw new Error('empty');
          var first = null;
          Array.prototype.forEach.call(cards, function (c) { var n = document.importNode(c, true); list.appendChild(n); first = first || n; });
          var next = doc.querySelector('[data-vero-more]');
          var st = doc.querySelector('[data-vero-more-status]');
          if (status && st) status.textContent = st.textContent;
          if (next) { more.href = next.href; } else { more.hidden = true; }
          var link = first && first.querySelector('a');
          if (link) link.focus({ preventScroll: true });
        })
        .catch(function () { window.location.href = more.href; })
        .then(function () { more.removeAttribute('aria-busy'); });
    });
  }

  // «Τι κάνω αν…» guides: a "Print this page" link (href="#print") opens the browser's print dialog; without script it
  // does nothing harmful (an in-page anchor) and the browser's own Print still works
  Array.prototype.forEach.call(document.querySelectorAll('a[href$="#print"]'), function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); window.print(); });
  });

  // 8.6.0 — the printed page's date (inc/print.php .print-head) is the day it is printed, also when the page itself was
  // served from a cache made on an earlier day
  // …and folded answers (questions and answers, details) print open, then fold back; the account area's «print this
  // document» (connect.js, body.printing-portal) chooses its own
  var unfolded = [];
  window.addEventListener('beforeprint', function () {
    if (document.body.classList.contains('printing-portal')) return;
    Array.prototype.forEach.call(document.querySelectorAll('main details:not([open])'), function (d) { d.open = true; unfolded.push(d); });
  });
  window.addEventListener('afterprint', function () { unfolded.forEach(function (d) { d.open = false; }); unfolded = []; });

  var printDate = document.querySelector('[data-print-date]');
  if (printDate && window.Intl) {
    window.addEventListener('beforeprint', function () {
      var l = printDate.getAttribute('data-lang');
      try { printDate.textContent = new Date().toLocaleDateString(l === 'ru' ? 'ru-RU' : l === 'en' ? 'en-GB' : 'el-GR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { /* keep the server's date */ }
    });
  }

  // 8.4.0 — lists the visitor narrows to their own situation (guides/documents, guides/life-events): the group headings
  // become checkboxes under the lead line; unticked groups are hidden on screen and in print. Without script every group
  // shows, which is still a complete list. Nothing is stored or sent.
  Array.prototype.forEach.call(document.querySelectorAll('.vero-picker'), function (root, n) {
    var lead = root.querySelector('.vero-picker__lead');
    var groups = root.querySelectorAll('.vero-picker__group:not(.is-always)');
    if (!lead || !groups.length) return;
    var set = document.createElement('fieldset');
    set.className = 'vero-picker__controls';
    var legend = document.createElement('legend');
    legend.textContent = lead.textContent;
    set.appendChild(legend);
    Array.prototype.forEach.call(groups, function (g, i) {
      var h = g.querySelector('h3');
      if (!h) return;
      var id = 'vero-pick-' + n + '-' + i;
      g.id = g.id || id + '-group';
      g.hidden = true;
      var label = document.createElement('label');
      label.className = 'vero-picker__chip';
      var box = document.createElement('input');
      box.type = 'checkbox';
      box.id = id;
      box.setAttribute('aria-controls', g.id);
      box.addEventListener('change', function () {
        g.hidden = !box.checked;
        label.classList.toggle('is-on', box.checked);
        root.classList.toggle('has-choice', !!root.querySelector('.vero-picker__controls input:checked'));
      });
      label.appendChild(box);
      label.appendChild(document.createTextNode(h.textContent));
      set.appendChild(label);
    });
    lead.replaceWith(set);
    root.classList.add('is-enhanced');
  });

  // 8.4.0 — glossary search (guides/glossary): the paragraph with the label text becomes a search box; it matches the
  // term in all three languages and the meaning, ignoring accents and case
  // 8.7.2 (301 terms in subject groups): the box and the group jump bar stay at the top while scrolling; words are matched
  // one by one, by name first (the three names of a term), by meaning only when no name matches; Greek typed in Latin
  // letters (Greeklish: «asfalistro», «apallassomeno», «8anatos», «xrimata») matches through a sound key shared by
  // both sides; groups without a match are hidden; a related-term link clears the filter so its target is visible.
  var GR = { 'α': 'a', 'β': 'v', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'ζ': 'z', 'η': 'i', 'θ': 'th', 'ι': 'i', 'κ': 'k', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's', 'τ': 't', 'υ': 'i', 'φ': 'f', 'χ': 'h', 'ψ': 'ps', 'ω': 'o' };
  var glFold = function (s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ'); };
  // folded text → a Latin sound key (Greek letters and Greeklish spellings meet; Cyrillic passes through)
  var glKey = function (s) {
    s = s.replace(/ου/g, 'u').replace(/αυ/g, 'av').replace(/ευ/g, 'ev').replace(/αι/g, 'e').replace(/[εου]ι/g, 'i').replace(/μπ/g, 'b').replace(/ντ/g, 'd').replace(/γ[γκ]/g, 'g')
      .replace(/[α-ω]/g, function (c) { return GR[c] || c; });
    return s.replace(/8/g, 'th').replace(/3/g, 'x').replace(/ch/g, 'h').replace(/ph/g, 'f').replace(/ks/g, 'x').replace(/ou/g, 'u')
      .replace(/ai/g, 'e').replace(/[eoy]i/g, 'i').replace(/y/g, 'i').replace(/w/g, 'o').replace(/mp/g, 'b').replace(/nt/g, 'd').replace(/gk/g, 'g')
      .replace(/([ae])[uvf]/g, '$1v').replace(/([a-z])\1+/g, '$1');
  };
  // the ambiguous Greeklish letters: h = η or χ, x = χ or ξ, u = ου or υ
  var glVariants = function (w) {
    var out = [glKey(w)];
    [[/h/g, 'i'], [/x/g, 'h'], [/u/g, 'i']].forEach(function (r) { out.slice().forEach(function (k) { var v = k.replace(r[0], r[1]); if (out.indexOf(v) === -1) out.push(v); }); });
    return out;
  };
  Array.prototype.forEach.call(document.querySelectorAll('.vero-glossary'), function (root, n) {
    var p = root.querySelector('.vero-glossary__search');
    var empty = root.querySelector('.vero-glossary__empty');
    var count = root.querySelector('.vero-glossary__count');
    var jump = root.querySelector('.vero-glossary__jump');
    var terms = root.querySelectorAll('.vero-term');
    var groups = root.querySelectorAll('.vero-glossary__group');
    if (!p || !terms.length) return;
    var label = document.createElement('label');
    label.className = 'vero-glossary__label';
    label.setAttribute('for', 'vero-glossary-q-' + n);
    label.textContent = p.textContent;
    var input = document.createElement('input');
    input.type = 'search';
    input.id = 'vero-glossary-q-' + n;
    input.className = 'vero-glossary__input';
    input.setAttribute('autocomplete', 'off');
    input.setAttribute('placeholder', p.textContent);
    if (empty) { empty.id = 'vero-glossary-empty-' + n; empty.setAttribute('role', 'status'); empty.hidden = true; }
    var tpl = count ? count.textContent : '';
    if (count) { count.setAttribute('role', 'status'); count.hidden = true; }
    var wrap = document.createElement('div');
    wrap.className = 'vero-glossary__search';
    wrap.appendChild(label);
    wrap.appendChild(input);
    var bar = document.createElement('div');
    bar.className = 'vero-glossary__bar';
    p.replaceWith(bar);
    bar.appendChild(wrap);
    if (jump) bar.appendChild(jump);
    root.classList.add('is-enhanced');
    var setBar = function () { root.style.setProperty('--vero-gl-bar', bar.offsetHeight + 'px'); };
    setBar();
    window.addEventListener('resize', setBar);
    var text = function (t, sel) { return Array.prototype.map.call(t.querySelectorAll(sel), function (e) { return e.textContent; }).join(' '); };
    var index = Array.prototype.map.call(terms, function (t) {
      var name = glFold(text(t, '.vero-term__name, .vero-term__alt'));
      var body = glFold(text(t, '.vero-term__text, .vero-term__why'));
      return { name: name, nameKey: glKey(name), all: name + ' ' + body, allKey: glKey(name + ' ' + body) };
    });
    var matches = function (words, plain, keyed) {
      return words.every(function (w) { return plain.indexOf(w.w) !== -1 || w.keys.some(function (k) { return keyed.indexOf(k) !== -1; }); });
    };
    var filter = function () {
      var q = glFold(input.value.trim());
      var words = q ? q.split(/[\s,.;:!?«»"()\/-]+/).filter(Boolean).map(function (w) { return { w: w, keys: glVariants(w) }; }) : [];
      var on = index.map(function (x) { return !words.length || matches(words, x.name, x.nameKey); });
      if (words.length && on.indexOf(true) === -1) on = index.map(function (x) { return matches(words, x.all, x.allKey); });
      var shown = 0;
      Array.prototype.forEach.call(terms, function (t, i) { t.hidden = !on[i]; if (on[i]) shown++; });
      Array.prototype.forEach.call(groups, function (g) {
        var any = !!g.querySelector('.vero-term:not([hidden])');
        g.hidden = !any;
        var h = g.querySelector('.vero-glossary__heading');
        var a = h && jump ? jump.querySelector('a[href="#' + h.id + '"]') : null;
        if (a) a.hidden = !any;
      });
      if (empty) empty.hidden = shown > 0;
      if (count) { count.hidden = !words.length || !shown; count.textContent = tpl.replace('{n}', String(shown)); }
      setBar();
    };
    input.addEventListener('input', filter);
    // a link to another term (related terms, the jump bar) while a filter hides it: clear the filter first
    root.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a || !input.value) return;
      var target = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
      if (target && target.closest('[hidden]')) { input.value = ''; filter(); }
    });
  });

  // explainer films ([vero_video]): a large play button for the first start, one film playing at a time
  var films = document.querySelectorAll('.vero-film');
  Array.prototype.forEach.call(films, function (f) {
    var v = f.querySelector('video');
    var b = f.querySelector('.vero-film__play');
    if (!v) return;
    v.addEventListener('play', function () {
      f.classList.add('is-started');
      if (b) b.hidden = true;
      Array.prototype.forEach.call(document.querySelectorAll('.vero-film video'), function (o) { if (o !== v && !o.paused) o.pause(); });
    });
    if (!b) return;
    // until the first start: just the poster and the big button (the player's own controls come with playback)
    b.hidden = false;
    v.controls = false;
    function start() {
      v.controls = true;
      var p = v.play();
      if (p && p.catch) p.catch(function () { b.hidden = false; });
      v.focus({ preventScroll: true });
    }
    b.addEventListener('click', start);
    v.addEventListener('click', function () { if (!f.classList.contains('is-started')) start(); });
    v.addEventListener('ended', function () { b.hidden = false; f.classList.remove('is-started'); });
  });
})();

/* 8.10.0 (owner, 17 Oct 2026): «Τι σας απασχολεί;» — the photo cards scroll sideways with arrows on both sides and a gentle
   movement from right to left that stops while the visitor hovers, touches, focuses or has asked for reduced motion. */
(function () {
  var list = document.querySelector('.vero-ask .vero-ask__list');
  if (!list || !list.querySelector('.has-photo')) return;
  var lang = (document.documentElement.lang || 'el').slice(0, 2);
  var T = { el: ['Προηγούμενα', 'Επόμενα'], en: ['Previous', 'Next'], ru: ['Назад', 'Дальше'] }[lang] || ['Previous', 'Next'];
  var rail = document.createElement('div');
  rail.className = 'vero-ask__rail';
  list.parentNode.insertBefore(rail, list);
  rail.appendChild(list);
  var svg = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
  var mk = function (cls, label, d) { var b = document.createElement('button'); b.type = 'button'; b.className = 'vero-ask__arrow ' + cls; b.setAttribute('aria-label', label); b.innerHTML = svg(d); rail.appendChild(b); return b; };
  var prev = mk('is-prev', T[0], 'M15 5l-7 7 7 7');
  var next = mk('is-next', T[1], 'M9 5l7 7-7 7');
  var step = function () { var c = list.querySelector('.has-photo'); return c ? c.getBoundingClientRect().width + 18 : list.clientWidth * 0.8; };
  var atEnd = function () { return list.scrollLeft + list.clientWidth >= list.scrollWidth - 4; };
  var update = function () { prev.disabled = list.scrollLeft <= 4; next.disabled = false; };
  var go = function (dir) {
    if (dir > 0 && atEnd()) list.scrollTo({ left: 0, behavior: 'smooth' });
    else list.scrollBy({ left: dir * step(), behavior: 'smooth' });
  };
  prev.addEventListener('click', function () { go(-1); pause(); });
  next.addEventListener('click', function () { go(1); pause(); });
  list.addEventListener('scroll', function () { window.requestAnimationFrame(update); }, { passive: true });
  update();
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var timer = null, hold = null;
  var play = function () { if (reduce || timer) return; timer = window.setInterval(function () { if (!document.hidden) go(1); }, 4500); };
  var stop = function () { if (timer) { window.clearInterval(timer); timer = null; } };
  var pause = function () { stop(); if (hold) window.clearTimeout(hold); hold = window.setTimeout(play, 9000); };
  ['mouseenter', 'focusin', 'touchstart', 'pointerdown', 'wheel'].forEach(function (e) { rail.addEventListener(e, pause, { passive: true }); });
  rail.addEventListener('mouseleave', function () { if (hold) window.clearTimeout(hold); hold = window.setTimeout(play, 2500); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) play(); else stop(); }); }, { threshold: 0.4 }).observe(rail);
  } else play();
})();
