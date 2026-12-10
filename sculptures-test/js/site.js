/* =====================================================================
   MrNickPearson.com - SCULPTURE TEST SITE - SCRIPT (js/site.js)
   Build 2, 8 Dec 2026.
   ---------------------------------------------------------------------
   Plain JavaScript, no libraries, so it keeps working without updates.
   PARTS OF THIS FILE (search for the capital headings):
     1. LOAD DATA           - site-data.json, photos, form and gallery back-ups
     2. WORDING             - Site text tab, email and web links in text
     3. SMALL HELPERS       - dates, times, money
     4. COLOURS AND MENU    - Charcoal / White / Black, seasonal colours
     5. QUOTE, LINKS, OPEN DAYS, FACTS, GALLERY
     6. SHOP TILES AND FILTERS
     7. DETAIL SHEET AND BUYING - ticks, collection times, Buy now
     8. RECORDING           - saves every agreement and enquiry
     9. SMART FORMS         - built from the Forms tab
    10. COMMISSION POP-UP
    11. GIFT SECTION
   Tick wording lives on the Site text tab (ticks-01 to ticks-13). When it
   changes, raise termsVersion on the Settings tab.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- 1. LOAD DATA ---------- */
  var DATA = null, FORMS = [], GALLERY_EXTRA = [], DEF = {};
  var bust = '?v=' + Date.now();
  function getJSON(url, fallback) {
    return fetch(url + bust).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); })
      .catch(function (e) { if (fallback !== undefined) return fallback; throw e; });
  }

  // Runs at the very end of this file, once every part below is defined
  function boot() {
    captureDefaults();
    setupThemeAndMenu();
    setupOutsideLinks();

    Promise.all([
      getJSON('data/site-data.json'),
      getJSON('data/photos.json', {}),          // written by the ADD SCULPTURE tool
      getJSON('data/forms-default.json', []),   // back-up copy of the Forms tab
      getJSON('data/gallery-extra.json', [])    // written by ADD SCULPTURE from _ Portfolio Gallery
    ]).then(function (res) {
      DATA = res[0];
      DATA.settings = DATA.settings || {};
      var map = res[1] || {};
      (DATA.pieces || []).forEach(function (p) {
        if ((!p.photos || !p.photos.length) && map[p.code]) p.photos = map[p.code]; // sheet photos win, tool photos fill gaps
      });
      FORMS = (DATA.forms && DATA.forms.length) ? DATA.forms : (res[2] || []);
      GALLERY_EXTRA = Array.isArray(res[3]) ? res[3] : [];
      start();
    }).catch(function () {
      applyText();
      $('grid').innerHTML = '<p class="empty-note">' + esc(T('shop-11')) + '</p>';
    });
  }

  function start() {
    applyText();
    applySettingsText();
    setupSeason();
    setupQuote();
    setupLinks();
    setupDays();
    setupFacts();
    setupGallery();
    buildFilters();
    drawTiles('all');
    setupSmartForms();
    setupCommission();
    setupGift();
    openFromUrl();
  }

  /* ---------- 2. WORDING ----------
     Every element with data-t="block-id" shows that row of the Site text
     tab. Until script v2 sends the tab, the words already in index.html
     are used (DEF). Email addresses, web addresses, MrNickPearson.com,
     the ICO number and what3words addresses become clickable. */
  function captureDefaults() {
    document.querySelectorAll('#strings [data-t]').forEach(function (el) { DEF[el.getAttribute('data-t')] = el.textContent.trim(); });
    document.querySelectorAll('[data-t]').forEach(function (el) {
      var id = el.getAttribute('data-t');
      if (DEF[id] !== undefined || el.hasAttribute('data-part')) return;
      if (el.hasAttribute('data-lines')) {
        DEF[id] = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; })
          .map(function (n) { return n.textContent.trim(); }).join(' / ');
        return;
      }
      DEF[id] = el.textContent.replace(/\s+/g, ' ').trim();
    });
  }
  function T(id) {
    var t = DATA && DATA.text;
    var v = (t && t[id] != null) ? t[id] : DEF[id];
    return v == null ? '' : String(v);
  }
  function parts(id) { return T(id).split(/\s+\/\s+/); }

  var LINK_RE = new RegExp(
    '([A-Za-z0-9._%+-]+)(?:@|\\s?\\[at\\]\\s?)([A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+)' +   // 1,2 email
    '|(https?:\\/\\/[^\\s<>"]*[^\\s<>".,;:!?)])' +                                     // 3 web address
    '|(\\/\\/\\/[a-z]+\\.[a-z]+\\.[a-z]+)' +                                            // 4 what3words
    '|(ICO ZC095232|ZC095232)' +                                                        // 5 ICO register
    '|\\b(MrNickPearson\\.com)\\b', 'gi');                                              // 6 own site
  function outLink(href, text) { return '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + esc(text) + '</a>'; }
  function linkify(s) {
    s = String(s == null ? '' : s);
    var out = '', last = 0, m;
    LINK_RE.lastIndex = 0;
    while ((m = LINK_RE.exec(s))) {
      out += esc(s.slice(last, m.index));
      if (m[1]) {
        // The address is put together here, in the visitor's browser, never written in the page file
        var addr = m[1] + '@' + m[2];
        out += '<a href="mailto:' + esc(addr.toLowerCase()) + '">' + esc(addr) + '</a>';
      } else if (m[3]) out += outLink(m[3], m[3]);
      else if (m[4]) out += outLink('https://what3words.com/' + m[4].slice(3), m[4]);
      else if (m[5]) out += outLink('https://ico.org.uk/ESDWebPages/Entry/ZC095232', m[5]);
      else if (m[6]) out += '<a href="https://mrnickpearson.com/">' + esc(m[6]) + '</a>';
      last = LINK_RE.lastIndex;
    }
    return out + esc(s.slice(last));
  }
  function footerHTML(txt) {
    var i = txt.indexOf(' © '), a = i > -1 ? txt.slice(0, i) : txt, b = i > -1 ? txt.slice(i + 1) : '';
    var k = a.indexOf('Message');
    var first = k < 0 ? linkify(a) : linkify(a.slice(0, k)) + '<a href="#contact">Message</a>' + linkify(a.slice(k + 7));
    return first + (b ? '<br>' + linkify(b) : '');
  }
  var PLAIN_TAGS = /^(A|BUTTON|OPTION|SUMMARY|H1|H2|H3|H4|H5|B|SMALL)$/;
  function applyText() {
    document.querySelectorAll('[data-t]').forEach(function (el) {
      if (el.closest('#strings')) return;
      var id = el.getAttribute('data-t'), txt = T(id);
      if (el.hasAttribute('data-part')) txt = parts(id)[Number(el.getAttribute('data-part'))] || '';
      if (el.hasAttribute('data-lines')) { el.innerHTML = parts(id).map(linkify).join('<br>'); return; }
      if (id === 'top-13') { el.innerHTML = footerHTML(txt); return; }
      if (!txt) { el.classList.add('hidden'); return; }
      if (PLAIN_TAGS.test(el.tagName) || el.closest('a,button,nav,summary')) el.textContent = txt;
      else if (el.hasAttribute('data-bold1')) {
        var m = txt.match(/^(.*?[.!?])\s+([\s\S]*)$/);
        el.innerHTML = m ? '<b>' + linkify(m[1]) + '</b> ' + linkify(m[2]) : linkify(txt);
      } else el.innerHTML = linkify(txt);
    });
    // "Tap any piece" reads "Click any piece" on computers with a mouse
    if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
      var l = $('shopLede'); if (l) l.textContent = l.textContent.replace(/\bTap any\b/, 'Click any');
    }
  }
  // The Settings tab wins over the Site text tab for the banner and opening hours
  function applySettingsText() {
    var s = DATA.settings;
    if (s.banner) $('bannerText').textContent = s.banner;
    if (s.hoursDay) $('hoursDay').textContent = s.hoursDay;
    if (s.hoursNight) $('hoursNight').textContent = s.hoursNight;
  }
  // Links to other websites always open in a new tab
  function setupOutsideLinks() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || !/^https?:/i.test(a.getAttribute('href'))) return;
      if (a.hostname.replace(/^www\./, '') !== 'mrnickpearson.com') { a.target = '_blank'; a.rel = 'noopener'; }
    }, true);
  }

  /* ---------- 3. SMALL HELPERS ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { return '£' + Number(n).toLocaleString('en-GB'); }
  function moneyText(v) { return /^\s*£/.test(String(v)) ? String(v).trim() : (isNaN(parseFloat(v)) ? String(v) : money(parseFloat(v))); }
  function show(el, on) { if (el) el.classList.toggle('hidden', !on); }
  function yes(v) { return /^\s*(y|yes|true|on)\s*$/i.test(String(v == null ? '' : v)); }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
  function pad(n) { return ('0' + n).slice(-2); }
  var DAY_L = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MON_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayISO() { return isoDate(new Date()); }
  function longDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    return isNaN(d) ? iso : DAY_L[d.getDay()] + ' ' + d.getDate() + ' ' + MON_L[d.getMonth()] + ' ' + d.getFullYear();
  }
  function niceTime(hm) {
    var m = /^(\d{1,2}):(\d{2})/.exec(hm || '');
    if (!m) return hm;
    var h = Number(m[1]);
    return (h % 12 || 12) + (m[2] === '00' ? '' : ':' + m[2]) + (h >= 12 ? 'pm' : 'am');
  }
  function makeRef(code) {
    var d = new Date();
    return (code || 'ENQ') + '-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + pad(d.getHours()) + pad(d.getMinutes()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  }
  // Spam traps: two boxes people never see. Robots fill them in.
  var TRAPS = '<div class="hp" aria-hidden="true"><label>Leave this empty <input name="_gotcha" tabindex="-1" autocomplete="off"></label>' +
    '<label>Company website <input name="company_website" tabindex="-1" autocomplete="off"></label></div>';
  function trapped(form, shownAt) {
    var filled = Array.prototype.some.call(form.querySelectorAll('.hp input'), function (i) { return i.value; });
    return filled || (Date.now() - shownAt < 3000); // sent less than 3 seconds after the form appeared = a robot
  }

  /* ---------- 4. COLOURS AND MENU ---------- */
  var THEMES = ['dark', 'light', 'black'];
  var THEME_ICON = { dark: '☾', light: '☀', black: '●' };
  var THEME_NAME = { dark: 'Charcoal', light: 'White', black: 'Black' };
  var THEME_BAR = { dark: '#141414', light: '#ffffff', black: '#000000' };
  function setupThemeAndMenu() {
    var html = document.documentElement, btn = $('themeBtn');
    function paint() {
      var t = html.getAttribute('data-theme');
      btn.textContent = THEME_ICON[t];
      btn.title = THEME_NAME[t];
      btn.setAttribute('aria-label', 'Colours: ' + THEME_NAME[t] + '. Tap to change.');
      $('themeColor').setAttribute('content', THEME_BAR[t]);
    }
    btn.addEventListener('click', function () {
      var next = THEMES[(THEMES.indexOf(html.getAttribute('data-theme')) + 1) % THEMES.length];
      html.setAttribute('data-theme', next);
      try { localStorage.setItem('np-theme', next); } catch (e) {}
      paint();
    });
    // Until a colour is picked, follow the phone or computer if it switches between dark and light
    if (window.matchMedia) {
      var mq = matchMedia('(prefers-color-scheme: light)');
      var follow = function () {
        var stored = null; try { stored = localStorage.getItem('np-theme'); } catch (e) {}
        if (!stored) { html.setAttribute('data-theme', mq.matches ? 'light' : 'dark'); paint(); }
      };
      if (mq.addEventListener) mq.addEventListener('change', follow); else if (mq.addListener) mq.addListener(follow);
    }
    paint();
    var mm = $('mobileMenu');
    $('menuBtn').addEventListener('click', function () { show(mm, true); document.body.classList.add('locked'); });
    function closeMenu() { show(mm, false); document.body.classList.remove('locked'); }
    $('menuClose').addEventListener('click', closeMenu);
    mm.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', closeMenu); });
  }
  function setupSeason() {
    var s = String(DATA.settings.seasonalTheme || '').trim().toLowerCase();
    if (s && s !== 'off' && s !== 'no') document.documentElement.setAttribute('data-season', s);
  }

  /* ---------- 5. QUOTE, LINKS, OPEN DAYS, FACTS, GALLERY ---------- */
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
      if (l && l.on && l.url) { a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; } else show(a, false);
    });
    var foot = '', follow = '';
    ['instagram', 'facebook', 'googlemaps', 'what3words'].forEach(function (k) {
      var l = L[k];
      if (!l || !l.on || !l.url) return;
      foot += '<a class="soc' + (k === 'what3words' ? ' w3wsoc' : '') + '" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
      if (k === 'instagram' || k === 'facebook') follow += '<a class="btn" href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>';
    });
    $('footSocials').innerHTML = foot;
    $('followBtns').innerHTML = follow;
    show($('followBox'), !!follow);
  }

  function upcomingDays() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    return (DATA.openDays || []).map(function (d) { return { iso: d.date, d: new Date(d.date + 'T12:00:00'), tag: d.tag || '' }; })
      .filter(function (x) { return !isNaN(x.d) && x.d >= today; })
      .sort(function (a, b) { return a.d - b.d; });
  }
  function setupDays() {
    var html = upcomingDays().map(function (x) {
      var label = DAY_L[x.d.getDay()].slice(0, 3) + ' ' + x.d.getDate() + ' ' + MON_L[x.d.getMonth()].slice(0, 3) + ' ' + x.d.getFullYear();
      return '<div class="day"><b>' + esc(label) + '</b><span class="tag">' + esc(x.tag || 'Open') + '</span></div>';
    }).join('');
    $('dayList').innerHTML = html || '<p class="lede">' + linkify(T('visit-22')) + '</p>';
  }

  // Open Studios fact box: dates worked out from the Open days tab
  function setupFacts() {
    var os = upcomingDays().filter(function (x) { return /open studios/i.test(x.tag); });
    if (!os.length) return; // keeps about-18 from the Site text tab
    var a = os[0].d, b = os[os.length - 1].d, txt;
    if (isoDate(a) === isoDate(b)) txt = a.getDate() + ' ' + MON_L[a.getMonth()] + ' ' + a.getFullYear();
    else if (a.getFullYear() !== b.getFullYear()) txt = a.getDate() + ' ' + MON_L[a.getMonth()] + ' ' + a.getFullYear() + ' to ' + b.getDate() + ' ' + MON_L[b.getMonth()] + ' ' + b.getFullYear();
    else if (a.getMonth() !== b.getMonth()) txt = a.getDate() + ' ' + MON_L[a.getMonth()] + ' to ' + b.getDate() + ' ' + MON_L[b.getMonth()] + ' ' + b.getFullYear();
    else txt = a.getDate() + ' to ' + b.getDate() + ' ' + MON_L[b.getMonth()] + ' ' + b.getFullYear();
    $('factOS').textContent = txt;
    show($('factOS'), true);
  }

  function setupGallery() {
    $('aboutRail').innerHTML = (DATA.gallery || []).concat(GALLERY_EXTRA).map(function (g) {
      return '<div class="card"><img src="' + esc(g.img) + '" alt="' + esc(g.caption) + '" loading="lazy"><p>' + esc(g.caption) + '</p></div>';
    }).join('');
  }

  /* ---------- 6. SHOP TILES AND FILTERS ----------
     Filter buttons: All, Available, Sold, one per material group (names from
     groupNames on the Settings tab), then UV. A button only shows when a
     piece matches it. */
  var FILTERS = [];
  function groupsOf(p) { return (p.materials || []).map(function (m) { return ((DATA.materials || {})[m] || {}).group; }); }
  function isUV(p) { return p.finish === 'uvstack' || (p.options || []).some(function (o) { return o.finish === 'uvstack'; }); }
  function buildFilters() {
    var lab = T('shop-03').split(/\s*·\s*/);
    var groups = String(DATA.settings.groupNames || 'MET Metal; WOO Wood; PLA Plastic; ROP Rope').split(';').map(function (s) {
      var m = s.trim().match(/^(\S+)\s+(.+)$/); return m ? { id: m[1].toUpperCase(), label: m[2].trim() } : null;
    }).filter(Boolean);
    // Any group on the Materials tab that groupNames does not name still gets a button, under its code
    Object.keys(DATA.materials || {}).forEach(function (k) {
      var g = String(DATA.materials[k].group || '').toUpperCase();
      if (g && !groups.some(function (x) { return x.id === g; })) groups.push({ id: g, label: g });
    });
    FILTERS = [
      { id: 'all', label: lab[0] || 'All', test: function () { return true; } },
      { id: 'available', label: lab[1] || 'Available', test: function (p) { return p.status !== 'sold'; } },
      { id: 'sold', label: lab[2] || 'Sold', test: function (p) { return p.status === 'sold'; } }
    ].concat(groups.map(function (g) {
      return { id: g.id, label: g.label, test: function (p) { return groupsOf(p).indexOf(g.id) > -1 || p.code.indexOf(g.id + '-') === 0; } };
    })).concat([{ id: 'UV', label: lab.length > 3 ? lab[lab.length - 1] : 'UV', test: isUV }]);

    var pieces = DATA.pieces || [];
    $('pills').innerHTML = FILTERS.filter(function (f) { return f.id === 'all' || pieces.some(f.test); }).map(function (f) {
      return '<button class="pill' + (f.id === 'all' ? ' on' : '') + '" data-f="' + esc(f.id) + '">' + esc(f.label) + '</button>';
    }).join('');
    $('pills').addEventListener('click', function (e) {
      var b = e.target.closest('.pill'); if (!b) return;
      $('pills').querySelectorAll('.pill').forEach(function (x) { x.classList.toggle('on', x === b); });
      drawTiles(b.getAttribute('data-f'));
    });
  }

  function statusLabel(s) {
    var l = T('shop-05').split(/\s*·\s*/);
    return { 'available': l[0], 'made-to-order': l[1], 'pre-order': l[2], 'sold': l[3] }[s] || s;
  }
  function priceLine(p) {
    var pl = parts('shop-04');
    if (p.status === 'sold') return p.willRemake && p.copyFrom ? (pl[2] || 'Copies from £X').replace('£X', moneyText(p.copyFrom)) : (pl[3] || 'Sold');
    var prices = (p.options || []).map(function (o) { return o.price; }).filter(Boolean);
    if (!prices.length) return pl[1] || 'Price on request';
    var min = Math.min.apply(null, prices);
    return prices.length > 1 && Math.max.apply(null, prices) > min ? (pl[0] || 'From £X').replace('£X', money(min)) : money(min);
  }
  function photoHTML(src, alt) {
    return '<img src="' + esc(src) + '" alt="' + esc(alt) + '" loading="lazy" onerror="this.parentNode.classList.add(\'empty\');this.parentNode.insertAdjacentText(\'beforeend\',' + esc(JSON.stringify(T('shop-10'))) + ');this.remove()">';
  }
  function drawTiles(filterId) {
    var f = FILTERS.filter(function (x) { return x.id === filterId; })[0] || FILTERS[0];
    var list = (DATA.pieces || []).filter(f.test);
    var html = list.map(function (p) {
      return '<button class="tile" data-code="' + esc(p.code) + '">' +
        '<div class="ph">' + photoHTML((p.photos || [])[0] || '', p.name) +
        '<span class="badge b-' + esc(p.status) + '">' + esc(statusLabel(p.status)) + '</span></div>' +
        '<div class="meta"><h3>' + esc(p.name) + '</h3><div class="sub">' + esc(p.subtitle || '') + '</div>' +
        '<div class="price' + (p.status === 'sold' ? ' s' : '') + '">' + esc(priceLine(p)) + '</div></div></button>';
    }).join('');
    // Explainer tile for commissioning a copy of a sold piece
    html += '<button class="copytile" data-commission=""><h3>' + esc(T('shop-06')) + '</h3><p>' + esc(T('shop-07')) + '</p><span class="lnk">' + esc(T('shop-08')) + '</span></button>';
    if (!list.length) html = '<p class="empty-note">' + esc(T('shop-09')) + '</p>' + html;
    $('grid').innerHTML = html;
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('.tile');
    if (t) { openSheet(t.getAttribute('data-code')); return; }
    var c = e.target.closest('[data-commission]');
    if (c) openCommission(c.getAttribute('data-commission'));
  });

  /* ---------- 7. DETAIL SHEET AND BUYING ---------- */
  var scrollY = 0, current = null, sheetShownAt = 0;

  function outdoorLines(p, opt) {
    var lines = [];
    (p.materials || []).forEach(function (m) { var x = (DATA.materials || {})[m]; if (x && x.outdoor && lines.indexOf(x.outdoor) < 0) lines.push(x.outdoor); });
    var f = (DATA.finishes || {})[(opt && opt.finish) || p.finish];
    if (f && f.outdoor && lines.indexOf(f.outdoor) < 0) lines.push(f.outdoor);
    return lines;
  }
  function careLine(p, opt) {
    var out = [];
    (p.materials || []).forEach(function (m) { var x = (DATA.materials || {})[m]; if (x && x.care) out.push(x.care); });
    var f = (DATA.finishes || {})[(opt && opt.finish) || p.finish];
    if (f && f.care) out.push(f.care);
    return out.join(' ');
  }
  function tickHTML(name, title, text) {
    return '<label class="tick"><input type="checkbox" name="' + name + '" data-title="' + esc(title) + '" data-text="' + esc(text) + '"><span class="box"></span><span><b>' + esc(title) + '</b><p>' + esc(text) + '</p></span></label>';
  }
  // The ticks as they appear in the email and the Agreements tab: ✅ with a blank line between each
  function tickBlock(form) {
    return [Array.prototype.map.call(form.querySelectorAll('.tick input[type=checkbox]'), function (c) {
      return '✅ ' + c.getAttribute('data-title') + ': ' + c.getAttribute('data-text');
    }).join('\n\n')];
  }
  // Cash pieces: the Stripe link cell on the SITE tab says cash
  function isCash(opt) { return !!opt && /^\s*cash\s*$/i.test(String(opt.stripe || '')); }
  function spec(k, v) { return '<div class="spec"><small>' + esc(k) + '</small><span>' + esc(v) + '</span></div>'; }

  // Collection times for the next two weeks, from collectionTimes on the Settings tab
  // e.g. "Wednesday 3pm to 8pm; Sunday 3pm to 8pm"
  function collectionSlots() {
    var idx = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    var rules = String(DATA.settings.collectionTimes || '').split(';').map(function (s) {
      var m = s.trim().match(/^([A-Za-z]+)\s+(.+)$/);
      if (!m || idx[m[1].slice(0, 3).toLowerCase()] == null) return null;
      return { day: idx[m[1].slice(0, 3).toLowerCase()], time: m[2].trim() };
    }).filter(Boolean);
    var out = [], base = new Date(); base.setHours(12, 0, 0, 0);
    for (var i = 1; i <= 14; i++) {
      var d = new Date(base); d.setDate(base.getDate() + i);
      rules.forEach(function (r) {
        if (d.getDay() !== r.day) return;
        out.push({
          label: DAY_L[d.getDay()].slice(0, 3) + ' ' + d.getDate() + ' ' + MON_L[d.getMonth()].slice(0, 3) + '<br>' + esc(r.time),
          value: DAY_L[d.getDay()] + ' ' + d.getDate() + ' ' + MON_L[d.getMonth()] + ', ' + r.time
        });
      });
    }
    return out;
  }
  function formQuestion(form, id, fallback) {
    var r = FORMS.filter(function (x) { return x.form === form && x.id === id && !x.type; })[0];
    return r ? r.q : fallback;
  }

  function openSheet(code, fromUrl) {
    var p = (DATA.pieces || []).filter(function (x) { return x.code === code; })[0];
    if (!p) return;
    current = p;
    scrollY = window.scrollY;
    renderSheet(p, 0);
    sheetShownAt = Date.now();
    var bg = $('sheetBg');
    show(bg, true); bg.setAttribute('aria-hidden', 'false');
    document.body.classList.add('locked');
    requestAnimationFrame(function () { bg.classList.add('open'); });
    if (!fromUrl) history.replaceState(null, '', '?id=' + encodeURIComponent(code));
  }

  function renderSheet(p, optIndex, keep) {
    var opts = p.options || [], opt = opts[optIndex] || null;
    var photos = (p.photos || []).map(function (s) { return '<img src="' + esc(s) + '" alt="' + esc(p.name) + '" onerror="this.remove()">'; }).join('');
    // Video only loads when the sheet opens, so the grid stays fast on garden mobile data
    if (p.video) photos += '<div class="vid"><iframe src="' + esc(p.video) + '" title="' + esc(p.name) + ' video" loading="lazy" allowfullscreen></iframe></div>';
    var count = (p.photos || []).length + (p.video ? 1 : 0);

    var SL = T('sheet-02').split(/\s*·\s*/), HO = parts('sheet-03');
    var specs = '', sz = p.size || {};
    if (sz.h || sz.w || sz.d) specs += spec(SL[0] || 'Size', 'H ' + (sz.h || '?') + ' x W ' + (sz.w || '?') + ' x D ' + (sz.d || '?') + ' cm');
    if (p.weightKg) specs += spec(SL[1] || 'Weight', p.weightKg + ' kg');
    var mats = (p.materials || []).map(function (m) { return ((DATA.materials || {})[m] || {}).name; }).filter(Boolean).join(', ');
    if (mats) specs += spec(SL[2] || 'Material', mats);
    var fin = (DATA.finishes || {})[(opt && opt.finish) || p.finish];
    if (fin) specs += spec(SL[3] || 'Finish', fin.name);
    specs += spec(SL[4] || 'Handover', p.delivery ? (HO[1] || '') : (HO[0] || ''));
    if (p.outdoor) specs += spec(SL[5] || 'Outdoors', p.outdoor);

    var care = careLine(p, opt), careLabel = T('sheet-04').split('(')[0].trim() || 'Care:';
    var price = p.status === 'sold' ? (p.willRemake && p.copyFrom ? priceLine(p) : '') : (opt && opt.price ? money(opt.price) : priceLine(p));

    var buyArea = '';
    if (p.status === 'sold') {
      var sentences = T('sheet-05').match(/[^.!?]+[.!?]+/g) || [T('sheet-05')];
      var soldTxt = p.willRemake ? T('sheet-05').replace(/,?\s*from £X/, p.copyFrom ? ', from ' + moneyText(p.copyFrom) : '') : sentences[0].trim();
      buyArea = '<div class="soldbox"><p>' + esc(soldTxt) + '</p>' +
        (p.willRemake ? '<button class="btn solid" data-commission="' + esc(p.name + ' (' + p.code + ')') + '">' + esc(T('sheet-06')) + '</button>' : '') + '</div>';
    } else {
      var optBtns = opts.length > 1 ? '<div class="opts">' + opts.map(function (o, i) {
        return '<button class="opt' + (i === optIndex ? ' on' : '') + '" data-opt="' + i + '">' + esc(o.label) + ' &middot; ' + money(o.price) + '</button>';
      }).join('') + '</div>' : '';
      var outdoor = outdoorLines(p, opt);
      var ticks = tickHTML('t1', T('ticks-01'), T('ticks-02')) +
        (outdoor.length ? tickHTML('t2', T('ticks-03'), outdoor.join(' ')) : '') +
        tickHTML('t3', T('ticks-05'), T('ticks-06')) +
        tickHTML('t4', T('ticks-07'), isCash(opt) ? T('ticks-14') : T('ticks-08')) +
        (p.delivery ? tickHTML('t5', T('ticks-09'), T('ticks-10')) : '');
      var n = 3 + (outdoor.length ? 1 : 0) + (p.delivery ? 1 : 0);
      var heads = parts('sheet-07'), head = n === 3 ? (heads[1] || heads[0]) : (heads[0] || '').replace(/\bfour\b/, ['', '', '', 'three', 'four', 'five'][n]);
      var slots = p.status === 'available' ? collectionSlots() : [];
      var collect = p.status === 'available'
        ? (slots.length ? '<div class="collect"><h4 class="qlabel">' + esc(T('sheet-14')) + ' <span class="req">*</span></h4><div class="choices" id="slotBox">' +
            slots.map(function (s) { return '<button type="button" class="slot" data-v="' + esc(s.value) + '">' + s.label + '</button>'; }).join('') +
            '<button type="button" class="slot wide" data-v="' + esc(T('sheet-15')) + '">' + esc(T('sheet-15')) + '</button></div></div>' : '')
        : '<p class="collect-note">' + linkify(T('sheet-16')) + '</p>';
      buyArea = optBtns + '<form class="ticks" id="buyForm" novalidate><h4>' + esc(head) + '</h4>' + ticks + collect +
        '<div class="fields"><input class="field" name="name" placeholder="' + esc(formQuestion('contact', 'name', 'Your name')) + '" autocomplete="name">' +
        '<input class="field" name="email" type="email" placeholder="' + esc(formQuestion('contact', 'email', 'Your email')) + '" autocomplete="email"></div>' + TRAPS +
        '<button class="buy" type="submit" id="buyBtn" disabled>' + esc(T(isCash(opt) ? 'sheet-19' : 'sheet-08').replace('£X', price)) + '</button>' +
        '<p class="note">' + esc(T(isCash(opt) ? 'sheet-18' : 'sheet-09')) + '</p><div class="msg hidden" id="buyMsg" role="status"></div></form>';
    }

    $('sheet').innerHTML =
      '<div class="handle"></div><div class="sheet-top"><small>' + esc(T('sheet-01')) + '</small><button class="x" id="sheetClose" aria-label="Close">&#10005;</button></div>' +
      '<div class="gal"><div class="gal-track" id="galTrack">' + (photos || '<div class="ph empty" style="width:100%">' + esc(T('shop-10')) + '</div>') + '</div>' +
      (count > 1 ? '<span class="count" id="galCount">1 / ' + count + '</span>' : '') + '</div>' +
      '<div class="sb"><div class="row"><div><h2 id="sheetTitle">' + esc(p.name) + '</h2><div class="code">' + esc(p.code) + '</div></div>' +
      '<div><div class="bigprice">' + esc(price) + '</div><div class="lead">' + esc(statusLabel(p.status)) + (p.lead ? '<br>' + esc(p.lead) : '') + '</div></div></div>' +
      (p.story ? '<p class="story">' + esc(p.story) + '</p>' : '') +
      '<div class="specs">' + specs + '</div>' +
      (care ? '<div class="care"><b>' + esc(careLabel) + '</b> ' + esc(care) + '</div>' : '') +
      buyArea + '<a class="btn" href="#shop" id="viewAll" style="margin-top:14px">' + esc(T('sheet-13')) + '</a></div>';

    wireSheet(p, optIndex, keep);
  }

  function wireSheet(p, optIndex, keep) {
    $('sheetClose').onclick = closeSheet;
    $('viewAll').onclick = function (e) { e.preventDefault(); closeSheet(); };
    var track = $('galTrack'), cnt = $('galCount');
    if (track && cnt) track.addEventListener('scroll', function () {
      cnt.textContent = (Math.round(track.scrollLeft / track.clientWidth) + 1) + ' / ' + track.children.length;
    });
    var form = $('buyForm');
    $('sheet').querySelectorAll('[data-opt]').forEach(function (b) {
      b.onclick = function () {
        // Keep what they already ticked and typed when they switch option
        var k = form ? { name: form.name.value, email: form.email.value, slot: chosenSlot(),
          ticks: Array.prototype.filter.call(form.querySelectorAll('.tick input'), function (c) { return c.checked; }).map(function (c) { return c.name; }) } : null;
        renderSheet(p, Number(b.getAttribute('data-opt')), k);
      };
    });
    if (!form) return;
    var box = $('slotBox');
    function chosenSlot() { var on = box && box.querySelector('.slot.on'); return on ? on.getAttribute('data-v') : ''; }
    function check() {
      var allTicked = Array.prototype.every.call(form.querySelectorAll('.tick input'), function (c) { return c.checked; });
      $('buyBtn').disabled = !(allTicked && (!box || chosenSlot()) && form.name.value.trim() && validEmail(form.email.value.trim()));
    }
    if (box) box.addEventListener('click', function (e) {
      var s = e.target.closest('.slot'); if (!s) return;
      box.querySelectorAll('.slot').forEach(function (x) { x.classList.toggle('on', x === s); });
      check();
    });
    if (keep) {
      form.name.value = keep.name || ''; form.email.value = keep.email || '';
      (keep.ticks || []).forEach(function (n) { var c = form.querySelector('input[name="' + n + '"]'); if (c) c.checked = true; });
      if (box && keep.slot) box.querySelectorAll('.slot').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === keep.slot); });
      check();
    }
    form.addEventListener('change', check); form.addEventListener('input', check);
    form.addEventListener('submit', function (e) { e.preventDefault(); buy(p, (p.options || [])[optIndex], form, chosenSlot()); });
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
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (!$('commBg').classList.contains('hidden')) closeCommission();
    else if (!$('sheetBg').classList.contains('hidden')) closeSheet();
  });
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

  function buy(p, opt, form, slot) {
    var btn = $('buyBtn'), msg = $('buyMsg'), label = btn.textContent;
    var ref = makeRef(p.code);
    if (trapped(form, sheetShownAt)) { msg.innerHTML = linkify(T('sheet-11').replace('(reference)', ref)); show(msg, true); return; }
    btn.disabled = true; btn.textContent = T('sheet-10');
    var payload = { ref: ref, code: p.code, piece: p.name, option: opt ? opt.label : '', price: opt ? opt.price : '',
      name: form.name.value.trim(), email: form.email.value.trim(), ticks: tickBlock(form) };
    if (slot) payload.collection = slot;
    var cash = isCash(opt);
    record(cash ? 'reserved - pay cash on collection' : 'order started - not paid yet', payload).then(function (ok) {
      if (ok === false) throw new Error('not sent');
      if (cash) {
        msg.innerHTML = linkify(T('sheet-17').replace('(reference)', ref));
        show(msg, true); btn.textContent = label;
      } else if (opt && opt.stripe) {
        location.href = opt.stripe + (opt.stripe.indexOf('?') > -1 ? '&' : '?') +
          'client_reference_id=' + encodeURIComponent(ref) + '&prefilled_email=' + encodeURIComponent(payload.email);
      } else {
        msg.innerHTML = linkify(T('sheet-11').replace('(reference)', ref));
        show(msg, true); btn.textContent = label;
      }
    }).catch(function () {
      msg.innerHTML = linkify(T('sheet-12'));
      show(msg, true); btn.disabled = false; btn.textContent = label;
    });
  }

  /* ---------- 8. RECORDING ----------
     Every purchase agreement, commission, booking, contact message and
     GIFT offer goes to the Google script in the Master Sheet
     (settings.recordUrl), which adds a row to the Agreements tab and
     emails a copy. If recordUrl is ever empty, Formspree emails it instead. */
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
    var fs = DATA.settings.formspree || {};
    payload._subject = 'WEBSITE ' + kind.toUpperCase() + ' - ' + (payload.piece || payload.copyOf || payload.type || 'MrNickPearson.com');
    return fetch('https://formspree.io/f/' + (fs[kind] || fs.contact), { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { return r.ok; });
  }

  /* ---------- 9. SMART FORMS ----------
     Built from the Forms tab: one row per question. See the READ ME tab
     for the answer kinds. Dates open the calendar, times open the clock,
     what3words boxes get a "Find yours" link. */
  var KIND = { booking: 'booking', contact: 'contact', commission: 'commission', gift: 'gift materials' };
  var PREFIX = { booking: 'BOOK', contact: 'MSG', commission: 'COM', gift: 'GIFT' };
  var NO_ANSWER = { note: 1, goto: 1, heading: 1, types: 1 };
  var DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var CONTROLLERS = {};

  function formMessages(name) {
    var m1 = parts('msg-01');
    return {
      booking: [parts('msg-02')[1], parts('msg-02')[2]],
      contact: [parts('msg-03')[1], parts('msg-03')[2]],
      commission: [m1[1], m1[2]],
      gift: [T('gift-14'), T('gift-15')]
    }[name] || [m1[1], m1[2]];
  }

  function setupSmartForms() {
    document.querySelectorAll('form.sf').forEach(function (f) { CONTROLLERS[f.getAttribute('data-form')] = smartForm(f); });
  }

  function smartForm(f) {
    var name = f.getAttribute('data-form');
    var rows = FORMS.filter(function (r) { return r.form === name; }).sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); });
    var typeRow = rows.filter(function (r) { return r.kind === 'types'; })[0];
    var st = { type: '', shown: Date.now() };
    var typesBox = f.querySelector('.sf-types'), body = f.querySelector('.sf-body');
    var btn = f.querySelector('button[type=submit]'), msg = f.querySelector('.msg');
    var btnLabel = btn.textContent;
    f.insertAdjacentHTML('beforeend', TRAPS);

    // Type picker: buttons for up to 6 types, a dropdown for more
    if (typeRow && typesBox) {
      var types = typeRow.options || [];
      if (types.length <= 6) {
        st.type = types[0] || '';
        typesBox.innerHTML = '<div class="chips" role="group" aria-label="' + esc(typeRow.q) + '">' + types.map(function (t, i) {
          return '<button type="button" class="chip' + (i === 0 ? ' on' : '') + '" data-v="' + esc(t) + '">' + esc(t) + '</button>';
        }).join('') + '</div>';
        typesBox.addEventListener('click', function (e) {
          var c = e.target.closest('.chip'); if (!c) return;
          typesBox.querySelectorAll('.chip').forEach(function (x) { x.classList.toggle('on', x === c); });
          setType(c.getAttribute('data-v'));
        });
      } else {
        typesBox.innerHTML = '<select class="field empty" aria-label="' + esc(typeRow.q) + '"><option value="">' + esc(typeRow.q) + (typeRow.req ? ' *' : '') + '</option>' +
          types.map(function (t) { return '<option>' + esc(t) + '</option>'; }).join('') + '</select>';
        var sel = typesBox.querySelector('select');
        sel.addEventListener('change', function () { sel.classList.toggle('empty', !sel.value); setType(sel.value); });
      }
    }

    function setType(t) {
      st.type = t; show(msg, false); render();
      var go = rowsFor(t).filter(function (r) { return r.kind === 'goto'; })[0];
      if (go) doGoto((go.options || [])[0]);
    }
    function rowsFor(t) {
      if (typeRow && !t) return [];
      var typed = rows.filter(function (r) { return r.type && r.type === t && r.kind !== 'types'; });
      var ids = typed.map(function (r) { return r.id; });
      // A type that sends people to another form (goto) shows only its own button
      if (typed.some(function (r) { return r.kind === 'goto'; })) return typed;
      var common = rows.filter(function (r) { return !r.type && r.kind !== 'types' && ids.indexOf(r.id) < 0; });
      return common.concat(typed).sort(function (a, b) { return (Number(a.order) || 0) - (Number(b.order) || 0); });
    }

    function render() {
      var list = rowsFor(st.type), lastGroup = '';
      body.innerHTML = list.map(function (r) {
        var sp = String(r.q).split(' | '), group = sp.length > 1 ? sp[0] : '', html = '';
        if (group && group !== lastGroup) html += '<div class="qlabel q-head"' + (r.when ? ' data-when="' + esc(r.when) + '"' : '') + '>' + esc(group) + (r.req ? ' <span class="req">*</span>' : '') + '</div>';
        lastGroup = group;
        return html + fieldHTML(r);
      }).join('');
      var hasInputs = list.some(function (r) { return !NO_ANSWER[r.kind]; });
      show(btn, hasInputs);
      f.querySelectorAll('.note:not(.left)').forEach(function (n) { show(n, hasInputs && !!n.textContent.trim()); });
      btn.disabled = name === 'commission';
      btn.textContent = btnLabel;
      st.shown = Date.now();
      refresh();
      if (name === 'commission') commCheck();
    }

    function fieldHTML(r) {
      var sp = String(r.q).split(' | '), group = sp.length > 1 ? sp[0] : '', box = sp.length > 1 ? sp.slice(1).join(' | ') : String(r.q);
      var star = r.req ? ' *' : '', w = String(r.width || '').toLowerCase();
      var cls = 'q' + (w === 'half' ? ' half' : (/desktop/.test(w) ? ' dhalf' : ''));
      var label = group ? group + ', ' + box.charAt(0).toLowerCase() + box.slice(1) : box;
      var a = ' class="' + cls + '" data-id="' + esc(r.id) + '" data-kind="' + esc(r.kind) + '" data-label="' + esc(label) + '" data-box="' + esc(box) + '"' +
        (r.req ? ' data-req="1"' : '') + (r.check ? ' data-check="' + esc(r.check) + '"' : '') + (r.when ? ' data-when="' + esc(r.when) + '"' : '');
      var ph = ' placeholder="' + esc(box + star) + '" aria-label="' + esc(label) + '"';
      var opts = r.options || [];
      switch (r.kind) {
        case 'long text':
          return '<div' + a + '><textarea class="field"' + ph + '></textarea></div>';
        case 'date':
        case 'time':
          return '<div' + a + '><label class="field pick empty"><span class="pk">' + (r.kind === 'date' ? '📅 ' : '🕒 ') + esc(box + star) + '</span>' +
            '<input type="' + r.kind + '"' + (r.kind === 'date' ? ' min="' + todayISO() + '"' : '') + ' aria-label="' + esc(label) + '"></label></div>';
        case 'what3words':
          return '<div' + a + '><input class="field" type="text"' + ph + ' autocapitalize="none" autocorrect="off" spellcheck="false">' +
            '<a class="w3wfind" href="https://what3words.com/" target="_blank" rel="noopener">Find yours ↗</a></div>';
        case 'choice':
          return '<div' + a + '><div class="qlabel">' + esc(box) + (r.req ? ' <span class="req">*</span>' : '') + '</div><div class="choices" role="group" aria-label="' + esc(label) + '">' +
            opts.map(function (o) { return '<button type="button" class="slot" data-v="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div></div>';
        case 'days':
          return '<div' + a + '><div class="qlabel">' + esc(box) + (r.req ? ' <span class="req">*</span>' : '') + '</div><div class="daypick" role="group" aria-label="' + esc(label) + '">' +
            DAYS_SHORT.map(function (d) { return '<button type="button" class="pill" data-v="' + d + '">' + d + '</button>'; }).join('') + '</div></div>';
        case 'dropdown':
        case 'pieces':
        case 'open days':
          var list = opts;
          if (r.kind === 'pieces') list = (DATA.pieces || []).map(function (p) { return p.name + ' (' + p.code + ')'; }).concat(opts.length ? opts : ['Not listed here']);
          if (r.kind === 'open days') list = upcomingDays().map(function (x) { return longDate(x.iso) + (x.tag ? ' (' + x.tag + ')' : ''); }).concat(opts.length ? opts : ['Not sure yet']);
          return '<div' + a + '><select class="field empty" aria-label="' + esc(label) + '"><option value="">' + esc(box + star) + '</option>' +
            list.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select></div>';
        case 'note':
          return '<div class="' + cls + ' sfnote"' + (r.when ? ' data-when="' + esc(r.when) + '"' : '') + '>' + linkify(r.q) + '</div>';
        case 'heading':
          return '<div class="' + cls + ' qlabel"' + (r.when ? ' data-when="' + esc(r.when) + '"' : '') + '>' + esc(r.q) + '</div>';
        case 'goto':
          return '<div' + a + '><button type="button" class="btn solid goto" data-goto="' + esc(opts[0] || '') + '">' + esc(box) + '</button></div>';
        default: // text, number, name, email, phone, url
          var type = { email: 'email', phone: 'tel', url: 'url' }[r.kind] || 'text';
          var ac = { name: 'name', email: 'email', phone: 'tel', url: 'url' }[r.kind];
          return '<div' + a + '><input class="field" type="' + type + '"' + ph + (ac ? ' autocomplete="' + ac + '"' : '') + (r.kind === 'number' ? ' inputmode="numeric"' : '') + '></div>';
      }
    }

    function rawValue(q) {
      var kind = q.getAttribute('data-kind');
      if (kind === 'choice') { var on = q.querySelector('.slot.on'); return on ? on.getAttribute('data-v') : ''; }
      if (kind === 'days') return Array.prototype.map.call(q.querySelectorAll('.pill.on'), function (p) { return p.getAttribute('data-v'); }).join(', ');
      var c = q.querySelector('input,textarea,select');
      return c ? c.value.trim() : '';
    }
    function shownValue(kind, v) { return kind === 'date' ? longDate(v) : kind === 'time' ? niceTime(v) : v; }
    function isShown(el) { return !el.classList.contains('hidden'); }

    // Show or hide questions that depend on another answer ("Show only when" column)
    function refresh() {
      body.querySelectorAll('[data-when]').forEach(function (el) {
        var m = String(el.getAttribute('data-when')).match(/^\s*([\w-]+)\s*=\s*(.+?)\s*$/);
        if (!m) return;
        var src = body.querySelector('.q[data-id="' + m[1] + '"]');
        var v = src ? rawValue(src) : '';
        show(el, /^any$/i.test(m[2]) ? !!v : v === m[2]);
      });
    }

    function mark(q) { var c = q.querySelector('.pick,.field,.choices,.daypick'); if (c) c.classList.add('bad'); }

    body.addEventListener('click', function (e) {
      var s = e.target.closest('.choices .slot');
      if (s) { s.parentNode.querySelectorAll('.slot').forEach(function (x) { x.classList.toggle('on', x === s); }); s.parentNode.classList.remove('bad'); refresh(); return; }
      var d = e.target.closest('.daypick .pill');
      if (d) { d.classList.toggle('on'); d.parentNode.classList.remove('bad'); return; }
      var g = e.target.closest('.goto');
      if (g) { doGoto(g.getAttribute('data-goto')); return; }
    });
    function onEdit(e) {
      var t = e.target;
      if (t.closest('.pick')) t.closest('.pick').classList.toggle('empty', !t.value);
      if (t.tagName === 'SELECT') t.classList.toggle('empty', !t.value);
      var bad = t.closest('.bad'); if (bad) bad.classList.remove('bad');
      refresh();
    }
    body.addEventListener('input', onEdit);
    body.addEventListener('change', onEdit);

    function commCheck() {
      var ticks = f.querySelectorAll('.tick input');
      btn.disabled = !(ticks.length && Array.prototype.every.call(ticks, function (c) { return c.checked; }));
    }
    if (name === 'commission') f.addEventListener('change', function (e) { if (e.target.closest('.tick')) commCheck(); });

    function check() {
      var res = { answers: [], missing: [], past: [], order: [], badEmail: false, raw: {}, labels: {}, name: '', email: '', subject: '' };
      f.querySelectorAll('.bad').forEach(function (x) { x.classList.remove('bad'); });
      body.querySelectorAll('.q[data-id]').forEach(function (q) {
        var kind = q.getAttribute('data-kind');
        if (!isShown(q) || NO_ANSWER[kind]) return;
        var id = q.getAttribute('data-id'), label = q.getAttribute('data-label'), v = rawValue(q);
        res.raw[id] = v; res.labels[id] = q.getAttribute('data-box') || label;
        if (!v) { if (q.getAttribute('data-req')) { res.missing.push(label); mark(q); } return; }
        if (kind === 'date' && v < todayISO()) { res.past.push(label); mark(q); }
        if (kind === 'email' && !validEmail(v)) { res.badEmail = true; mark(q); }
        if (kind === 'phone' && v.replace(/\D/g, '').length < 7) { res.missing.push(label); mark(q); }
        if (id === 'name') { res.name = v; return; }
        if (id === 'email') { res.email = v; return; }
        if (id === 'subject') res.subject = v;
        res.answers.push(label + ': ' + shownValue(kind, v));
      });
      // "Check" column: after:ID means this answer can't be before that one
      body.querySelectorAll('.q[data-check]').forEach(function (q) {
        if (!isShown(q)) return;
        var c = q.getAttribute('data-check').split(':'), id = q.getAttribute('data-id');
        if (c[0] !== 'after' || !res.raw[c[1]] || !res.raw[id]) return;
        if (c[2] === 'sameday' && res.raw.start_date && res.raw.end_date && res.raw.start_date !== res.raw.end_date) return;
        var a = res.raw[c[1]], b = res.raw[id], time = q.getAttribute('data-kind') === 'time';
        if (time ? b <= a : b < a) { res.order.push({ first: res.labels[c[1]], second: res.labels[id] }); mark(q); }
      });
      return res;
    }

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var M = formMessages(name);
      function say(t) { msg.innerHTML = linkify(t); show(msg, true); }
      if (name === 'commission') { commCheck(); if (btn.disabled) return; }
      if (trapped(f, st.shown)) { say(M[0]); render(); return; }
      var r = check();
      if (r.missing.length) return say(T('msg-04').replace('(list)', r.missing.join(', ')));
      if (r.past.length) return say(T('msg-05').replace('(list)', r.past.join(', ')));
      if (r.order.length) return say(T('msg-06').replace('(second)', r.order[0].second).replace('(first)', r.order[0].first));
      if (r.badEmail) return say(T('msg-07'));
      var payload = { ref: makeRef(PREFIX[name]), name: r.name, email: r.email, answers: r.answers };
      if (st.type) payload.type = st.type;
      if (r.subject) payload.subject = r.subject;
      if (name === 'commission') { payload.copyOf = COPY_OF; payload.ticks = tickBlock(f); }
      btn.disabled = true; btn.textContent = parts('msg-01')[0] || 'Sending...';
      show(msg, false);
      record(KIND[name] || name, payload).then(function (ok) {
        if (ok === false) throw new Error('not sent');
        render(); say(M[0]);
        if (name === 'commission') { f.querySelectorAll('.tick input').forEach(function (c) { c.checked = false; }); commCheck(); }
      }).catch(function () {
        say(M[1]); btn.disabled = false; btn.textContent = btnLabel;
      });
    });

    render();
    return { render: render, form: f };
  }

  function doGoto(target) {
    if (target === 'commission') openCommission('');
    else if (target === 'gift') {
      var g = $('gift-materials');
      if (g) { g.scrollIntoView({ behavior: 'smooth', block: 'start' }); var i = g.querySelector('input.field'); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 600); }
    }
  }

  /* ---------- 10. COMMISSION POP-UP ---------- */
  var COPY_OF = '';
  function commissionTicks() {
    return ['ticks-11', 'ticks-12', 'ticks-13'].map(function (id) {
      var t = T(id), i = t.indexOf(': ');
      return i > -1 ? { title: t.slice(0, i), text: t.slice(i + 2) } : { title: t, text: '' };
    }).filter(function (t) { return t.title; });
  }
  function setupCommission() {
    $('commClose').onclick = closeCommission;
    $('commBg').addEventListener('click', function (e) { if (e.target === this) closeCommission(); });
  }
  function openCommission(copyOf) {
    COPY_OF = copyOf || '';
    $('commTitle').textContent = copyOf ? T('pop-15') : T('pop-01');
    $('commIntro').innerHTML = linkify(copyOf ? T('pop-16').replace('(piece name)', copyOf) : T('pop-02'));
    var ticks = commissionTicks();
    $('commTicks').innerHTML = '<h4>' + esc(T('pop-17')) + '</h4>' + ticks.map(function (t, i) { return tickHTML('c' + i, t.title, t.text); }).join('');
    var c = CONTROLLERS.commission; if (c) c.render();
    show($('commForm').querySelector('.msg'), false);
    show($('commBg'), true); document.body.classList.add('locked');
  }
  function closeCommission() {
    show($('commBg'), false);
    if ($('sheetBg').classList.contains('hidden')) document.body.classList.remove('locked');
  }

  /* ---------- 11. GIFT SECTION ----------
     giftMoneyOn and kofiUrl (Settings tab) switch on the Ko-fi button.
     wishlistsOn (Settings tab) switches on the Wishlist tab items. */
  function setupGift() {
    var s = DATA.settings;
    var moneyOn = yes(s.giftMoneyOn) && /^https:\/\//i.test(String(s.kofiUrl || ''));
    show($('giftMoney'), moneyOn);
    show($('giftIntroOn'), moneyOn && !!T('gift-02'));
    show($('giftIntroOff'), !moneyOn && !!T('gift-03'));
    if (moneyOn) { var k = $('kofiBtn'); k.href = s.kofiUrl; k.target = '_blank'; k.rel = 'noopener'; }
    var wish = (DATA.wishlist || []).filter(function (w) { return w.item; });
    var wishOn = yes(s.wishlistsOn) && wish.length > 0;
    show($('giftWish'), wishOn);
    if (wishOn) $('wishList').innerHTML = wish.map(function (w) {
      var name = w.link ? '<a href="' + esc(w.link) + '" target="_blank" rel="noopener">' + esc(w.item) + ' ↗</a>' : esc(w.item);
      return '<div class="wish"><b>' + name + '</b>' + (w.why ? '<p>' + linkify(w.why) + '</p>' : '') + (w.where ? '<p>' + linkify(w.where) + '</p>' : '') + '</div>';
    }).join('');
  }

  boot();
})();
