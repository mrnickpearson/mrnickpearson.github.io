/** @OnlyCurrentDoc */
/* =====================================================================
   MrNickPearsonCom Sculpture Master Sheet - WEBSITE LINK SCRIPT - v1
   ---------------------------------------------------------------------
   Pasted once into the sheet (Extensions > Apps Script) and deployed as
   a Web app. After that it runs on its own. It does two jobs:

   1. doGet  - hands the website the PUBLIC tabs only (SITE, Materials,
               Finishes, Open days, Quotes, Gallery, Settings). The PRIVATE
               and Agreements tabs are never sent anywhere.
               A GitHub job asks for this every hour and updates the site.
   2. doPost - the website sends every purchase agreement, commission,
               private booking and contact message here. Each one becomes
               a new row on the Agreements tab and a copy is emailed.

   The @OnlyCurrentDoc line at the very top limits the script to THIS
   spreadsheet only. It cannot open any other file in your Google Drive.

   DEPLOY SETTINGS: Execute as = Me. Who has access = Anyone.
   If you edit this script, use Deploy > Manage deployments > Edit >
   New version, so the web address stays the same.
   ===================================================================== */

var OWNER_EMAIL = Session.getEffectiveUser().getEmail();   // copies go to the Google account that owns the sheet
var LINK_KEYS = ['instagram', 'facebook', 'googlemaps', 'what3words', 'osPortfolio', 'osEntry'];
var LINK_LABELS = {
  instagram: 'Instagram @MrNickPearson', facebook: 'Facebook', googlemaps: 'Google Maps',
  what3words: '///wonderfully.solid.asking', osPortfolio: 'My Open Studios portfolio', osEntry: 'Directions and visit details'
};

/* ---------- 1. WEBSITE DATA (doGet) ---------- */
function doGet() {
  return asJson(buildSiteData());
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
function num(s) { var n = parseFloat(String(s).replace(/[£,\s]/g, '')); return isNaN(n) ? '' : n; }
function yes(s) { return /^y/i.test(String(s)); }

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

  return {
    _README: 'Built automatically from the Google Sheet MrNickPearsonCom Sculpture Master Sheet. Edit the sheet, not this file.',
    updated: Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd'),
    settings: settings,
    quotes: rows('Quotes').filter(function (r) { return r['Quote']; }).map(function (r) { return { text: r['Quote'], by: r['By'] }; }),
    openDays: rows('Open days').filter(function (r) { return r['Date (YYYY-MM-DD)']; }).map(function (r) { return { date: r['Date (YYYY-MM-DD)'], tag: r['Tag'] }; }),
    materials: materials, finishes: finishes, pieces: pieces,
    gallery: rows('Gallery').filter(function (r) { return r['Image file']; }).map(function (r) { return { img: r['Image file'], caption: r['Caption'] }; })
  };
}

/* ---------- 2. RECORDS FROM THE WEBSITE (doPost) ---------- */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents || '{}');
    var known = ['kind', 'ref', 'code', 'piece', 'option', 'price', 'name', 'email', 'ticks', 'termsVersion', 'time'];
    var other = {};
    Object.keys(d).forEach(function (k) { if (known.indexOf(k) < 0) other[k] = String(d[k]).slice(0, 2000); });
    var ticks = (d.ticks || []).join('\n');
    var sh = SpreadsheetApp.getActive().getSheetByName('Agreements');
    sh.appendRow([new Date(), d.kind, d.ref, d.code || '', d.piece || '', d.option || '', d.price || '',
      String(d.name || '').slice(0, 200), String(d.email || '').slice(0, 200), ticks, d.termsVersion || '',
      JSON.stringify(other), '']);

    var subject = 'WEBSITE ' + String(d.kind || 'message').toUpperCase() + ' - ' + (d.piece || other.copyOf || other.type || '') + ' - ' + (d.ref || '');
    var body = [
      'Kind: ' + d.kind, 'Reference: ' + d.ref, 'Piece: ' + (d.piece || '') + ' ' + (d.code || ''),
      'Option: ' + (d.option || ''), 'Price: ' + (d.price || ''), 'Name: ' + d.name, 'Email: ' + d.email, '',
      'Ticks agreed (terms ' + (d.termsVersion || '') + '):', ticks || '(none)', '', 'Other details:', JSON.stringify(other, null, 2), '',
      'Saved on the Agreements tab of MrNickPearsonCom Sculpture Master Sheet.'
    ].join('\n');
    var opts = {};
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(d.email || ''))) opts.replyTo = d.email;
    MailApp.sendEmail(OWNER_EMAIL, subject, body, opts);
    return asJson({ ok: true, ref: d.ref });
  } catch (err) {
    return asJson({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function asJson(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
