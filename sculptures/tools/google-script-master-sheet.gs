/** @OnlyCurrentDoc */
/* =====================================================================
   MrNickPearsonCom Sculpture Master Sheet - WEBSITE LINK SCRIPT - v2
   (8 Dec 2026. v1 was 7 Dec 2026.)
   ---------------------------------------------------------------------
   Pasted into the sheet (Extensions > Apps Script) and deployed as a
   Web app. After that it runs on its own. It does three jobs:

   1. doGet  - hands the website the PUBLIC tabs only: SITE, Materials,
               Finishes, Open days, Quotes, Gallery, Settings, and (new in
               v2) Site text, Forms and Wishlist. The PRIVATE and
               Agreements tabs are never sent anywhere. Email addresses
               are sent as "name [at] site" so robots reading the website
               data cannot harvest them; the website turns them back into
               working links. A GitHub job asks for this and updates the site.
   2. doPost - the website sends every purchase agreement, commission,
               booking, contact message and GIFT offer here. Each one
               becomes a new row on the Agreements tab and a copy is
               emailed, with every question next to its answer and each
               ticked box on its own line with a green tick.
   3. onEdit - (new in v2) when the wording in the Text column of the
               Site text tab is changed by hand, "Checked by you" on that
               row goes back to No by itself.

   The @OnlyCurrentDoc line at the very top limits the script to THIS
   spreadsheet only. It cannot open any other file in your Google Drive.

   DEPLOY SETTINGS: Execute as = Me. Who has access = Anyone.
   To update: paste the new version over the old one, Save, then
   Deploy > Manage deployments > pencil (Edit) > Version: New version >
   Deploy. The web address stays the same.
   ===================================================================== */

var OWNER_EMAIL = Session.getEffectiveUser().getEmail();   // copies go to the Google account that owns the sheet
var LINK_KEYS = ['instagram', 'facebook', 'googlemaps', 'what3words', 'osPortfolio', 'osEntry'];
var LINK_LABELS = {
  instagram: 'Instagram @MrNickPearson', facebook: 'Facebook', googlemaps: 'Google Maps',
  what3words: '///wonderfully.solid.asking', osPortfolio: 'My Open Studios portfolio', osEntry: 'Directions and visit details'
};
var EMAIL_RE = /([A-Za-z0-9._%+-]+)@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)/g;

/* ---------- 1. WEBSITE DATA (doGet) ---------- */
function doGet() {
  // Every email address goes out as "name [at] site"
  return ContentService.createTextOutput(JSON.stringify(buildSiteData()).replace(EMAIL_RE, '$1 [at] $2'))
    .setMimeType(ContentService.MimeType.JSON);
}

function rows(tabName) {
  var sh = SpreadsheetApp.getActive().getSheetByName(tabName);
  if (!sh || sh.getLastRow() < 2) return [];
  var v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getDisplayValues();
  var head = v.shift().map(function (h) { return String(h).trim(); });
  return v.filter(function (r) { return r.join('').trim() !== ''; }).map(function (r) {
    var o = {}; head.forEach(function (h, i) { o[h] = String(r[i] || '').trim(); }); return o;
  });
}
// Reads a column by the start of its heading, so a heading can grow a note in brackets without breaking anything
function col(row, start) {
  var keys = Object.keys(row);
  for (var i = 0; i < keys.length; i++) if (keys[i].toLowerCase().indexOf(start.toLowerCase()) === 0) return row[keys[i]];
  return '';
}
function num(s) { var n = parseFloat(String(s).replace(/[£,\s]/g, '')); return isNaN(n) ? '' : n; }
function yes(s) { return /^y/i.test(String(s)); }
function list(s) { return String(s || '').split(';').map(function (x) { return x.trim(); }).filter(String); }

function buildSiteData() {
  var settings = { termsVersion: 'T1', recordUrl: ScriptApp.getService().getUrl(), links: {},
    formspree: { purchase: 'meaejvzl', commission: 'mvkzpdqd', booking: 'meaejvzl', contact: 'meaejvzl' }, email: 'Art@MrNickPearson.Com' };
  rows('Settings').forEach(function (r) {
    var k = r['Setting'];
    if (!k) return;
    if (LINK_KEYS.indexOf(k) > -1) settings.links[k] = { on: yes(r['On (Yes or No)']), label: LINK_LABELS[k] || k, url: r['Value'] };
    else settings[k] = r['Value'];
  });

  var materials = {};
  rows('Materials').forEach(function (r) {
    if (r['ID']) materials[r['ID']] = { group: r['Group'], name: r['Name'], care: r['Care'], outdoor: r['Outdoor line (shown in the Outdoor life tick)'] };
  });
  var finishes = {};
  rows('Finishes').forEach(function (r) {
    if (r['ID']) finishes[r['ID']] = { name: r['Name'], care: r['Care'], outdoor: r['Outdoor line (shown in the Outdoor life tick)'] };
  });

  var pieces = rows('SITE').filter(function (r) { return r['Code'] && !/^n/i.test(r['Show on site']); }).map(function (r) {
    var options = [];
    [1, 2].forEach(function (n) {
      var label = r['Option ' + n + ' label'];
      if (!label) return;
      var o = { label: label, price: num(r['Option ' + n + ' price £']), stripe: r['Option ' + n + ' Stripe link'] };
      if (r['Option ' + n + ' finish']) o.finish = r['Option ' + n + ' finish'];
      options.push(o);
    });
    return {
      code: r['Code'].toUpperCase(), name: r['Name'], subtitle: r['Subtitle'], status: r['Status'] || 'available',
      edition: r['Edition'],
      materials: [r['Material 1'], r['Material 2'], r['Material 3']].filter(String),
      finish: r['Finish'], options: options, lead: r['Lead time'], story: r['Story'],
      size: { h: r['Height cm'], w: r['Width cm'], d: r['Depth cm'] }, weightKg: r['Weight kg'],
      delivery: yes(r['Delivery available']), outdoor: r['Outdoors'], willRemake: yes(r['Will remake']),
      copyFrom: r['Copies from'],
      photos: String(r['Photos (comma between)'] || '').split(',').map(function (s) { return s.trim(); }).filter(String),
      video: r['Video link']
    };
  });

  // New in v2: every bit of wording (Site text), every form question (Forms) and the wish list
  var text = {};
  rows('Site text').forEach(function (r) {
    var id = col(r, 'Block ID');
    if (id) text[id] = col(r, 'Text');
  });
  var forms = rows('Forms').filter(function (r) { return col(r, 'Form') && col(r, 'ID') && !/^n/i.test(col(r, 'Show')); }).map(function (r) {
    return {
      form: col(r, 'Form').toLowerCase(), type: col(r, 'Type'), id: col(r, 'ID'), q: col(r, 'Question'),
      kind: col(r, 'Answer kind').toLowerCase(), options: list(col(r, 'Options')), req: yes(col(r, 'Required')),
      when: col(r, 'Show only when'), width: col(r, 'Width'), check: col(r, 'Check'), order: num(col(r, 'Order')) || 0
    };
  });
  var wishlist = rows('Wishlist').filter(function (r) { return col(r, 'Item') && yes(col(r, 'Show')); }).map(function (r) {
    return { item: col(r, 'Item'), why: col(r, 'Why'), where: col(r, 'Where'), link: col(r, 'Link') };
  });

  return {
    _README: 'Built automatically from the Google Sheet MrNickPearsonCom Sculpture Master Sheet. Edit the sheet, not this file.',
    updated: Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd'),
    settings: settings,
    quotes: rows('Quotes').filter(function (r) { return r['Quote']; }).map(function (r) { return { text: r['Quote'], by: r['By'] }; }),
    openDays: rows('Open days').filter(function (r) { return r['Date (YYYY-MM-DD)']; }).map(function (r) { return { date: r['Date (YYYY-MM-DD)'], tag: r['Tag'] }; }),
    materials: materials, finishes: finishes, pieces: pieces,
    gallery: rows('Gallery').filter(function (r) { return r['Image file']; }).map(function (r) { return { img: r['Image file'], caption: r['Caption'] }; }),
    text: text, forms: forms, wishlist: wishlist
  };
}

/* ---------- 2. RECORDS FROM THE WEBSITE (doPost) ---------- */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    // Spam traps: two boxes people never see. If either is filled in, it was a robot. Nothing saved.
    if (d._gotcha || d.company_website) return asJson({ ok: true });

    var cut = function (s, n) { return String(s == null ? '' : s).slice(0, n || 2000); };
    var kind = cut(d.kind || 'message', 60), ref = cut(d.ref, 80);
    var answers = (Array.isArray(d.answers) ? d.answers : (d.answers ? [d.answers] : [])).map(function (a) { return cut(a, 3000); });
    var ticks = (Array.isArray(d.ticks) ? d.ticks : (d.ticks ? [d.ticks] : [])).map(function (t) {
      t = cut(t, 6000);
      return /^✅/.test(t) ? t : '✅ ' + t;   // green tick in front of every ticked box
    }).join('\n\n');

    // Everything that is not a question-and-answer, a tick or a fixed column
    var known = ['kind', 'ref', 'code', 'piece', 'option', 'price', 'name', 'email', 'ticks', 'termsVersion', 'time', 'page',
      'answers', 'type', 'subject', 'collection', 'copyOf', '_gotcha', 'company_website', '_subject'];
    var details = [];
    if (d.type) details.push('Type: ' + cut(d.type, 200));
    if (d.copyOf) details.push('Copy of: ' + cut(d.copyOf, 300));
    if (d.collection) details.push('Collection: ' + cut(d.collection, 200));
    answers.forEach(function (a) { details.push(a); });
    Object.keys(d).forEach(function (k) { if (known.indexOf(k) < 0 && d[k] !== '' && d[k] != null) details.push(k + ': ' + cut(typeof d[k] === 'object' ? JSON.stringify(d[k]) : d[k])); });
    var detailText = details.join('\n');

    var sh = SpreadsheetApp.getActive().getSheetByName('Agreements');
    sh.appendRow([new Date(), kind, ref, cut(d.code, 80), cut(d.piece, 200), cut(d.option, 300), d.price || '',
      cut(d.name, 200), cut(d.email, 200), ticks, cut(d.termsVersion, 60), detailText, '']);

    var what = d.piece || d.copyOf || d.subject || d.type || '';
    var subject = 'WEBSITE ' + kind.toUpperCase() + (what ? ' - ' + cut(what, 120) : '') + (d.name ? ' - ' + cut(d.name, 80) : '') + ' - ' + ref;
    var body = [];
    if (d.piece) body.push('Piece: ' + cut(d.piece, 200) + ' ' + cut(d.code, 80));
    if (d.option) body.push('Option: ' + cut(d.option, 300));
    if (d.price !== '' && d.price != null) body.push('Price: £' + d.price);
    body.push('Name: ' + cut(d.name, 200), 'Email: ' + cut(d.email, 200));
    if (detailText) body.push(detailText);
    if (ticks) body.push('', 'Ticks agreed (terms ' + cut(d.termsVersion, 60) + '):', '', ticks);
    if (/^order started/i.test(kind)) body.push('', 'NOT PAID YET. It is only sold when the Stripe payment notice arrives.');
    body.push('', 'Reference: ' + ref, 'Sent from: ' + cut(d.page, 300), '', 'Saved on the Agreements tab of MrNickPearsonCom Sculpture Master Sheet.');

    var opts = {};
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email || ''))) opts.replyTo = String(d.email);
    MailApp.sendEmail(OWNER_EMAIL, subject, body.join('\n'), opts);
    return asJson({ ok: true, ref: ref });
  } catch (err) {
    return asJson({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function asJson(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- 3. "CHECKED BY YOU" GOES BACK TO NO (onEdit) ----------
   Runs by itself whenever you type in the sheet. Only looks at the Site
   text tab, and only at the Text column (column D). Edits made by Claude
   through Google's tools do not trigger it; Claude sets No itself. */
function onEdit(e) {
  if (!e || !e.range) return;
  var r = e.range, sh = r.getSheet();
  if (sh.getName() !== 'Site text') return;
  if (r.getColumn() > 4 || r.getLastColumn() < 4) return;   // the edit did not touch column D
  var first = Math.max(r.getRow(), 2), last = r.getLastRow();
  if (last < first) return;
  var n = last - first + 1, no = [];
  for (var i = 0; i < n; i++) no.push(['No']);
  sh.getRange(first, 6, n, 1).setValues(no);                  // column F = Checked by you
}
