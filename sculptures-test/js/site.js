/* =====================================================================
   MrNickPearson.com - SCULPTURE TEST SITE - SCRIPT (js/site.js)
   ---------------------------------------------------------------------
   Plain JavaScript, no libraries, so it keeps working without updates.
   PARTS OF THIS FILE (search for the capital headings):
     1. TICK WORDING       - the exact text buyers agree to (legal)
     2. LOAD DATA          - reads data/site-data.json
     3. SMALL HELPERS
     4. THEME AND MENU
     5. QUOTE, LINKS, OPEN DAYS, GALLERY
     6. SHOP TILES AND FILTERS
     7. DETAIL SHEET       - opens on tap or ?id=CODE (QR codes)
     8. RECORDING          - saves every agreement and enquiry
     9. FORMS              - commission, booking, contact
   If you change tick wording in part 1, raise "termsVersion" in the
   data file so old and new agreements can be told apart.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- 1. TICK WORDING ----------
     Group 2 (Outdoor life) is built per piece from the materials and
     finish in the data file, so only the lines that apply are shown. */
  var TICKS = {
    handmade: { title: 'Handmade and reclaimed', text: 'One-off and handmade. Marks from reclaimed materials are part of it. Sizes give or take 2cm. Colours on screen can differ.' },
    safety:   { title: 'Safety and setting up', text: 'Sharp points, not a toy. Keep away from children and pets. Fixing it down is my job as the buyer.' },
    handover: { title: 'Payment, collection and handover', text: 'Payment clears first. Collect within 14 days. Bring a vehicle and help for heavy pieces. A condition video is filmed at handover. Chips, scratches or paint damage after that are mine, with repair or respray available at cost.' },
    delivery: { title: 'Delivery', text: 'If delivered: photograph any transit damage and report it within 48 hours, and film the unboxing.' }
  };
  var COMMISSION_TICKS = [
    { title: 'Not identical', text: 'Every piece is handmade, so a commission or copy will not be identical to any piece shown.' },
    { title: 'Deposit', text: 'A 50% deposit is taken and is non-refundable once cutting starts.' },
    { title: 'Lead time', text: 'The lead time given is an estimate.' }
  ];

  /* ---------- 2. LOAD DATA ---------- */
  var DATA = null;
  var bust = '?v=' + Date.now();
  Promise.all([
    fetch('data/site-data.json' + bust).then(function (r) { return r.json(); }),
    // photos.json is written by the ADD SCULPTURE tool: { "CODE": ["img/CODE-1.webp", ...] }
    fetch('data/photos.json' + bust).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
  ])
    .then(function (res) {
      DATA = res[0];
      var map = res[1] || {};
      (DATA.pieces || []).forEach(function (p) {
        if ((!p.photos || !p.photos.length) && map[p.code]) p.photos = map[p.code]; // sheet photos win, tool photos fill gaps
      });
      start();
    })
    .catch(function () {
      document.getElementById('grid').innerHTML = '<p class="empty-note">The sculptures could not load. Please refresh the page.</p>';
    });

  /* ---------- 3. SMALL HELPERS ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { return '£' + Number(n).toLocaleString('en-GB'); }
  function show(el, on) { el.classList.toggle('hidden', !on); }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
  function makeRef(code) {
    var d = new Date(), p = function (n) { return ('0' + n).slice(-2); };
    return (code || 'ENQ') + '-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }
  var STATUS_LABEL = { 'available': 'Available', 'made-to-order': 'Made to order', 'pre-order': 'Pre-order', 'sold': 'Sold' };

  function start() {
    setupThemeAndMenu();
    setupQuote();
    setupLinks();
    setupDays();
    setupGallery();
    setupFilters();
    drawTiles('all');
    setupForms();
    openFromUrl();
  }

  /* ---------- 4. THEME AND MENU ---------- */
  function setupThemeAndMenu() {
    var html = document.documentElement;
    $('themeBtn').addEventListener('click', function () {
      var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      html.setAttribute('data-theme', next);
      try { localStorage.setItem('np-theme', next); } catch (e) {}
    });
    var mm = $('mobileMenu');
    $('menuBtn').addEventListener('click', function () { show(mm, true); document.body.classList.add('locked'); });
    function closeMenu() { show(mm, false); document.body.classList.remove('locked'); }
    $('menuClose').addEventListener('click', closeMenu);
    mm.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    if (DATA.settings.banner) $('bannerText').textContent = DATA.settings.banner;
    if (DATA.settings.hoursDay) $('hoursDay').textContent = DATA.settings.hoursDay;
    if (DATA.settings.hoursNight) $('hoursNight').textContent = DATA.settings.hoursNight;
  }

  /* ---------- 5. QUOTE, LINKS, OPEN DAYS, GALLERY ---------- */
  function setupQuote() {
    var q = DATA.quotes || [];
    if (!q.length) { show($('quoteBox'), false); return; }
    var pick = q[Math.floor(Math.random() * q.length)];
    $('quoteText').textContent = pick.text;
    $('quoteBy').textContent = '- ' + pick.by;
  }

  function setupLinks() {
    var L = DATA.settings.links || {};
    // Any element with data-link="name" gets that link, or is hidden if the link is switched off
    document.querySelectorAll('[data-link]').forEach(function (a) {
      var l = L[a.getAttribute('data-link')];
      if (l && l.on && l.url) a.href = l.url; else show(a, false);
    });
    // Footer socials and the "Follow the work" box
    var foot = '', follow = '';
    ['instagram', 'facebook', 'googlemaps', 'what3words'].forEach(function (k) {
      var l = L[k];
      if (!l || !l.on) return;
      foot += '<a class="soc' + (k === 'what3words' ? ' w3wsoc' : '') + '" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
      if (k === 'instagram' || k === 'facebook') follow += '<a class="btn" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
    });
    $('footSocials').innerHTML = foot;
    $('followBtns').innerHTML = follow;
    show($('followBox'), !!follow);
  }

  function setupDays() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var html = '';
    (DATA.openDays || []).forEach(function (d) {
      var dt = new Date(d.date + 'T12:00:00');
      if (isNaN(dt) || dt < today) return; // past dates hide themselves
      var label = dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      html += '<div class="day"><b>' + esc(label) + '</b><span class="tag">' + esc(d.tag || 'Open') + '</span></div>';
    });
    $('dayList').innerHTML = html || '<p class="lede">New open days coming soon. Private bookings are always welcome.</p>';
  }

  function setupGallery() {
    $('aboutRail').innerHTML = (DATA.gallery || []).map(function (g) {
      return '<div class="card"><img src="' + esc(g.img) + '" alt="' + esc(g.caption) + '" loading="lazy"><p>' + esc(g.caption) + '</p></div>';
    }).join('');
  }

  /* ---------- 6. SHOP TILES AND FILTERS ---------- */
  function groupsOf(p) {
    return (p.materials || []).map(function (m) { return (DATA.materials[m] || {}).group; });
  }
  function isUV(p) {
    return p.finish === 'uvstack' || (p.options || []).some(function (o) { return o.finish === 'uvstack'; });
  }
  var FILTERS = [
    { id: 'all', label: 'All', test: function () { return true; } },
    { id: 'available', label: 'Available', test: function (p) { return p.status !== 'sold'; } },
    { id: 'sold', label: 'Sold', test: function (p) { return p.status === 'sold'; } },
    { id: 'MET', label: 'Metal', test: function (p) { return groupsOf(p).indexOf('MET') > -1 || p.code.indexOf('MET-') === 0; } },
    { id: 'WOO', label: 'Wood', test: function (p) { return groupsOf(p).indexOf('WOO') > -1 || p.code.indexOf('WOO-') === 0; } },
    { id: 'ROP', label: 'Rope', test: function (p) { return groupsOf(p).indexOf('ROP') > -1 || p.code.indexOf('ROP-') === 0; } },
    { id: 'UV', label: 'UV', test: isUV }
  ];
  function setupFilters() {
    var pieces = DATA.pieces || [];
    $('pills').innerHTML = FILTERS.filter(function (f) {
      return f.id === 'all' || pieces.some(f.test); // only show a pill if something matches
    }).map(function (f) {
      return '<button class="pill' + (f.id === 'all' ? ' on' : '') + '" data-f="' + f.id + '">' + f.label + '</button>';
    }).join('');
    $('pills').addEventListener('click', function (e) {
      var b = e.target.closest('.pill'); if (!b) return;
      $('pills').querySelectorAll('.pill').forEach(function (x) { x.classList.toggle('on', x === b); });
      drawTiles(b.getAttribute('data-f'));
    });
  }

  function priceLine(p) {
    if (p.status === 'sold') return p.willRemake && p.copyFrom ? 'Copies from ' + p.copyFrom : 'Sold';
    var prices = (p.options || []).map(function (o) { return o.price; }).filter(Boolean);
    if (!prices.length) return 'Price on request';
    var min = Math.min.apply(null, prices);
    return (prices.length > 1 && Math.max.apply(null, prices) > min ? 'From ' : '') + money(min);
  }

  function photoHTML(src, alt) {
    return '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" onerror="this.parentNode.classList.add(\'empty\');this.parentNode.insertAdjacentHTML(\'beforeend\',\'Photo coming soon\');this.remove()">';
  }

  function drawTiles(filterId) {
    var f = FILTERS.filter(function (x) { return x.id === filterId; })[0] || FILTERS[0];
    var list = (DATA.pieces || []).filter(f.test);
    var html = list.map(function (p) {
      return '<button class="tile" data-code="' + esc(p.code) + '">' +
        '<div class="ph">' + photoHTML((p.photos || [])[0] || '', p.name) +
        '<span class="badge b-' + esc(p.status) + '">' + esc(STATUS_LABEL[p.status] || p.status) + '</span></div>' +
        '<div class="meta"><h3>' + esc(p.name) + '</h3><div class="sub">' + esc(p.subtitle || '') + '</div>' +
        '<div class="price' + (p.status === 'sold' ? ' s' : '') + '">' + esc(priceLine(p)) + '</div></div></button>';
    }).join('');
    // Explainer tile for commissioning a copy of a sold piece
    html += '<button class="copytile" data-commission=""><h3>Want one like a sold piece?</h3><p>Every piece is handmade, so a copy is never identical. Pick your colour, see the price and lead time, and ask.</p><span class="lnk">Commission a copy &rarr;</span></button>';
    if (!list.length) html = '<p class="empty-note">Nothing here right now.</p>' + html;
    $('grid').innerHTML = html;
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('.tile');
    if (t) { openSheet(t.getAttribute('data-code')); return; }
    var c = e.target.closest('[data-commission]');
    if (c) { openCommission(c.getAttribute('data-commission')); }
  });

  /* ---------- 7. DETAIL SHEET ---------- */
  var scrollY = 0, current = null;

  function outdoorLines(p, opt) {
    var lines = [];
    (p.materials || []).forEach(function (m) { var x = DATA.materials[m]; if (x && x.outdoor && lines.indexOf(x.outdoor) < 0) lines.push(x.outdoor); });
    var fin = (opt && opt.finish) || p.finish;
    var f = DATA.finishes[fin];
    if (f && f.outdoor && lines.indexOf(f.outdoor) < 0) lines.push(f.outdoor);
    return lines;
  }
  function careLine(p, opt) {
    var parts = [];
    (p.materials || []).forEach(function (m) { var x = DATA.materials[m]; if (x && x.care) parts.push(x.care); });
    var f = DATA.finishes[(opt && opt.finish) || p.finish];
    if (f && f.care) parts.push(f.care);
    return parts.join(' ');
  }
  function tickHTML(name, title, text) {
    return '<label class="tick"><input type="checkbox" name="' + name + '" data-title="' + esc(title) + '" data-text="' + esc(text) + '"><span class="box"></span><span><b>' + esc(title) + '</b><p>' + esc(text) + '</p></span></label>';
  }

  function openSheet(code, fromUrl) {
    var p = (DATA.pieces || []).filter(function (x) { return x.code === code; })[0];
    if (!p) return;
    current = p;
    scrollY = window.scrollY;
    renderSheet(p, 0);
    var bg = $('sheetBg');
    show(bg, true); bg.setAttribute('aria-hidden', 'false');
    document.body.classList.add('locked');
    requestAnimationFrame(function () { bg.classList.add('open'); });
    if (!fromUrl) history.replaceState(null, '', '?id=' + encodeURIComponent(code));
  }

  function renderSheet(p, optIndex) {
    var opts = p.options || [], opt = opts[optIndex] || null;
    var photos = (p.photos || []).map(function (s) { return '<img src="' + esc(s) + '" alt="' + esc(p.name) + '" onerror="this.remove()">'; }).join('');
    // Video only loads when the sheet opens, so the grid stays fast on garden mobile data
    if (p.video) photos += '<div class="vid"><iframe src="' + esc(p.video) + '" title="' + esc(p.name) + ' video" loading="lazy" allowfullscreen></iframe></div>';
    var count = (p.photos || []).length + (p.video ? 1 : 0);

    var specs = '';
    var sz = p.size || {};
    if (sz.h || sz.w || sz.d) specs += spec('Size', 'H ' + (sz.h || '?') + ' x W ' + (sz.w || '?') + ' x D ' + (sz.d || '?') + ' cm');
    if (p.weightKg) specs += spec('Weight', p.weightKg + ' kg');
    var mats = (p.materials || []).map(function (m) { return (DATA.materials[m] || {}).name; }).filter(Boolean).join(', ');
    if (mats) specs += spec('Material', mats);
    var fin = DATA.finishes[(opt && opt.finish) || p.finish];
    if (fin) specs += spec('Finish', fin.name);
    specs += spec('Handover', p.delivery ? 'Collection, or delivery quoted' : 'Collection, Newbury');
    if (p.outdoor) specs += spec('Outdoors', p.outdoor);

    var care = careLine(p, opt);
    var price = p.status === 'sold' ? (p.willRemake && p.copyFrom ? 'Copies from ' + p.copyFrom : '') : (opt ? money(opt.price) : priceLine(p));

    var buyArea = '';
    if (p.status === 'sold') {
      buyArea = '<div class="soldbox"><p>This one has gone.' + (p.willRemake ? ' A copy can be made to order' + (p.copyFrom ? ', from ' + esc(p.copyFrom) : '') + '. Each one is a little different.' : '') + '</p>' +
        (p.willRemake ? '<button class="btn solid" data-commission="' + esc(p.name + ' (' + p.code + ')') + '">Ask for one like this</button>' : '') + '</div>';
    } else {
      var optBtns = opts.length > 1 ? '<div class="opts">' + opts.map(function (o, i) {
        return '<button class="opt' + (i === optIndex ? ' on' : '') + '" data-opt="' + i + '">' + esc(o.label) + ' &middot; ' + money(o.price) + '</button>';
      }).join('') + '</div>' : '';
      var outdoor = outdoorLines(p, opt);
      var ticks = tickHTML('t1', TICKS.handmade.title, TICKS.handmade.text) +
        (outdoor.length ? tickHTML('t2', 'Outdoor life', outdoor.join(' ')) : '') +
        tickHTML('t3', TICKS.safety.title, TICKS.safety.text) +
        tickHTML('t4', TICKS.handover.title, TICKS.handover.text);
      var n = 3 + (outdoor.length ? 1 : 0);
      buyArea = optBtns + '<form class="ticks" id="buyForm" novalidate><h4>Tick all ' + (n === 4 ? 'four' : 'three') + ' to buy</h4>' + ticks +
        '<div class="fields"><input class="field" name="name" placeholder="Your name" autocomplete="name"><input class="field" name="email" type="email" placeholder="Your email" autocomplete="email"></div>' +
        '<button class="buy" type="submit" id="buyBtn" disabled>Buy now &middot; ' + esc(price) + '</button>' +
        '<p class="note">Unlocks when every box is ticked. Card, Google Pay or Pay by Bank through Stripe.</p><div class="msg hidden" id="buyMsg"></div></form>';
    }

    $('sheet').innerHTML =
      '<div class="handle"></div><div class="sheet-top"><small>Swipe down to close</small><button class="x" id="sheetClose" aria-label="Close">&#10005;</button></div>' +
      '<div class="gal"><div class="gal-track" id="galTrack">' + (photos || '<div class="ph empty" style="width:100%">Photo coming soon</div>') + '</div>' +
      (count > 1 ? '<span class="count" id="galCount">1 / ' + count + '</span>' : '') + '</div>' +
      '<div class="sb"><div class="row"><div><h2 id="sheetTitle">' + esc(p.name) + '</h2><div class="code">' + esc(p.code) + '</div></div>' +
      '<div><div class="bigprice">' + esc(price) + '</div><div class="lead">' + esc(STATUS_LABEL[p.status] || '') + (p.lead ? '<br>' + esc(p.lead) : '') + '</div></div></div>' +
      (p.story ? '<p class="story">' + esc(p.story) + '</p>' : '') +
      '<div class="specs">' + specs + '</div>' +
      (care ? '<div class="care"><b>Care:</b> ' + esc(care) + '</div>' : '') +
      buyArea + '<a class="btn" href="#shop" id="viewAll" style="margin-top:14px">View all sculptures</a></div>';

    wireSheet(p, optIndex);
  }
  function spec(k, v) { return '<div class="spec"><small>' + esc(k) + '</small><span>' + esc(v) + '</span></div>'; }

  function wireSheet(p, optIndex) {
    $('sheetClose').onclick = closeSheet;
    $('viewAll').onclick = function (e) { e.preventDefault(); closeSheet(); };
    var track = $('galTrack'), cnt = $('galCount');
    if (track && cnt) track.addEventListener('scroll', function () {
      cnt.textContent = (Math.round(track.scrollLeft / track.clientWidth) + 1) + ' / ' + track.children.length;
    });
    $('sheet').querySelectorAll('[data-opt]').forEach(function (b) {
      b.onclick = function () { renderSheet(p, Number(b.getAttribute('data-opt'))); };
    });
    var form = $('buyForm');
    if (!form) return;
    function check() {
      var allTicked = Array.prototype.every.call(form.querySelectorAll('input[type=checkbox]'), function (c) { return c.checked; });
      $('buyBtn').disabled = !(allTicked && form.name.value.trim() && validEmail(form.email.value.trim()));
    }
    form.addEventListener('change', check); form.addEventListener('input', check);
    form.addEventListener('submit', function (e) { e.preventDefault(); buy(p, (p.options || [])[optIndex], form); });
  }

  function closeSheet() {
    var bg = $('sheetBg');
    bg.classList.remove('open');
    setTimeout(function () { show(bg, false); bg.setAttribute('aria-hidden', 'true'); }, 250);
    document.body.classList.remove('locked');
    history.replaceState(null, '', location.pathname);
    window.scrollTo(0, scrollY); // back to the exact spot in the grid
  }
  $('sheetBg').addEventListener('click', function (e) { if (e.target === this) closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('sheetBg').classList.contains('hidden')) closeSheet(); });
  // Swipe down on the top of the sheet to close (phones)
  (function () {
    var y0 = null;
    $('sheet').addEventListener('touchstart', function (e) { y0 = $('sheet').scrollTop === 0 ? e.touches[0].clientY : null; }, { passive: true });
    $('sheet').addEventListener('touchend', function (e) { if (y0 !== null && e.changedTouches[0].clientY - y0 > 90) closeSheet(); y0 = null; });
  })();

  function openFromUrl() {
    var id = new URLSearchParams(location.search).get('id');
    if (id) openSheet(id.toUpperCase(), true);
  }

  /* ---------- 8. RECORDING ----------
     Every purchase agreement, commission, booking and contact message is
     sent to the Google script in the master sheet (settings.recordUrl),
     which saves it to the Agreements tab and emails Nicholas a copy.
     Until recordUrl is filled in, it goes to Formspree by email instead. */
  function record(kind, payload) {
    payload.kind = kind;
    payload.termsVersion = DATA.settings.termsVersion;
    payload.page = location.href;
    payload.time = new Date().toISOString();
    var url = DATA.settings.recordUrl;
    if (url) {
      return fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
        .then(function () { return true; });
    }
    var id = (DATA.settings.formspree || {})[kind] || (DATA.settings.formspree || {}).contact;
    payload._subject = kind.toUpperCase() + ' - ' + (payload.code || payload.copyOf || payload.type || 'MrNickPearson.com');
    return fetch('https://formspree.io/f/' + id, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.ok; });
  }
  function tickTexts(form) {
    return Array.prototype.map.call(form.querySelectorAll('input[type=checkbox]'), function (c) {
      return c.getAttribute('data-title') + ': ' + c.getAttribute('data-text');
    });
  }

  function buy(p, opt, form) {
    var btn = $('buyBtn'), msg = $('buyMsg');
    btn.disabled = true; btn.textContent = 'Saving your agreement...';
    var ref = makeRef(p.code);
    var payload = { ref: ref, code: p.code, piece: p.name, option: opt ? opt.label : '', price: opt ? opt.price : '',
      name: form.name.value.trim(), email: form.email.value.trim(), ticks: tickTexts(form) };
    record('purchase', payload).then(function () {
      if (opt && opt.stripe) {
        location.href = opt.stripe + (opt.stripe.indexOf('?') > -1 ? '&' : '?') +
          'client_reference_id=' + encodeURIComponent(ref) + '&prefilled_email=' + encodeURIComponent(payload.email);
      } else {
        msg.textContent = 'Thank you. Online payment for this piece is being switched on. Your details and agreement have been sent, and Nicholas will email you a payment link. Your reference: ' + ref;
        show(msg, true); btn.textContent = 'Sent';
      }
    }).catch(function () {
      msg.textContent = 'Something went wrong sending that. Please email art@mrnickpearson.com with the piece name.';
      show(msg, true); btn.disabled = false; btn.textContent = 'Try again';
    });
  }

  /* ---------- 9. FORMS ---------- */
  function openCommission(copyOf) {
    $('commCopyOf').value = copyOf || '';
    $('commTitle').textContent = copyOf ? 'Ask for one like this' : 'Start a commission';
    $('commIntro').textContent = copyOf ? 'A copy of ' + copyOf + '. Tell me the colour and anything you would change.' : 'Tell me the idea. A reply comes by email, usually within 24 hours.';
    $('commTicks').innerHTML = '<h4>Tick all three to send</h4>' + COMMISSION_TICKS.map(function (t, i) { return tickHTML('c' + i, t.title, t.text); }).join('');
    $('commSend').disabled = true;
    show($('commMsgBox'), false);
    show($('commBg'), true); document.body.classList.add('locked');
  }

  function setupForms() {
    // Commission
    var cf = $('commForm');
    function cCheck() {
      var all = Array.prototype.every.call(cf.querySelectorAll('input[type=checkbox]'), function (c) { return c.checked; });
      $('commSend').disabled = !(all && cf.name.value.trim() && validEmail(cf.email.value.trim()) && cf.message.value.trim());
    }
    cf.addEventListener('change', cCheck); cf.addEventListener('input', cCheck);
    $('commClose').onclick = function () { show($('commBg'), false); if ($('sheetBg').classList.contains('hidden')) document.body.classList.remove('locked'); };
    cf.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = $('commSend'); b.disabled = true; b.textContent = 'Sending...';
      record('commission', { ref: makeRef('COM'), copyOf: cf.copyOf.value, name: cf.name.value.trim(), email: cf.email.value.trim(),
        where: cf.where.value, budget: cf.budget.value, message: cf.message.value.trim(), ticks: tickTexts(cf) })
        .then(function () { $('commMsgBox').textContent = 'Received. A reply comes by email, usually within 24 hours.'; show($('commMsgBox'), true); b.textContent = 'Sent'; cf.reset(); })
        .catch(function () { $('commMsgBox').textContent = 'That did not send. Please email art@mrnickpearson.com.'; show($('commMsgBox'), true); b.disabled = false; b.textContent = 'Try again'; });
    });

    // Private booking
    var bf = $('bookingForm'), chosen = 'Private viewing';
    $('bookChips').addEventListener('click', function (e) {
      var c = e.target.closest('.chip'); if (!c) return;
      chosen = c.getAttribute('data-v');
      $('bookChips').querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); });
    });
    bf.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = $('bookingMsg');
      if (!bf.name.value.trim() || !validEmail(bf.email.value.trim()) || !bf.date.value.trim()) { m.textContent = 'Please add a date, your name and a working email.'; show(m, true); return; }
      record('booking', { ref: makeRef('BOOK'), type: chosen, date: bf.date.value, group: bf.group.value, purpose: bf.purpose.value, name: bf.name.value.trim(), email: bf.email.value.trim() })
        .then(function () { m.textContent = 'Received. Nicholas will reply by email.'; show(m, true); bf.reset(); })
        .catch(function () { m.textContent = 'That did not send. Please email art@mrnickpearson.com.'; show(m, true); });
    });

    // Contact
    var kf = $('contactForm');
    kf.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = $('contactMsg');
      if (!kf.name.value.trim() || !validEmail(kf.email.value.trim()) || !kf.message.value.trim()) { m.textContent = 'Please add your name, a working email and a message.'; show(m, true); return; }
      record('contact', { ref: makeRef('MSG'), name: kf.name.value.trim(), email: kf.email.value.trim(), about: kf.about.value, message: kf.message.value.trim() })
        .then(function () { m.textContent = 'Message received. A reply will be with you within 24 hours.'; show(m, true); kf.reset(); })
        .catch(function () { m.textContent = 'That did not send. Please email art@mrnickpearson.com.'; show(m, true); });
    });
  }
})();
