/*!
 * saylint - see what your script will sound like when it is read aloud.
 * Finds the numbers, symbols, dates and abbreviations a text-to-speech engine
 * will mispronounce, suggests the spoken form, and reports narration pacing.
 * Zero dependencies. Runs in the browser or on Node.
 * MIT License.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SayLint = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
    'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen',
    'eighteen', 'nineteen'];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December'];
  var MONTH_MAP = { jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
    may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8,
    oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11 };

  function under100(n) {
    if (n < 20) return ONES[n];
    var t = TENS[Math.floor(n / 10)], o = n % 10;
    return o ? t + '-' + ONES[o] : t;
  }
  function under1000(n) {
    var h = Math.floor(n / 100), r = n % 100, s = '';
    if (h) s += ONES[h] + ' hundred';
    if (r) s += (h ? ' ' : '') + under100(r);
    return s;
  }
  function digitWords(s) {
    return String(s).split('').map(function (c) { return ONES[+c]; }).join(' ');
  }
  function intWords(n) {
    if (!isFinite(n) || n < 0) return String(n);
    if (n === 0) return 'zero';
    if (n >= 1e15) return digitWords(String(Math.floor(n)));
    var scales = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']], out = [], rem = n;
    for (var i = 0; i < scales.length; i++) {
      var q = Math.floor(rem / scales[i][0]);
      if (q) { out.push(under1000(q) + ' ' + scales[i][1]); rem %= scales[i][0]; }
    }
    if (rem) out.push(under1000(rem));
    return out.join(' ');
  }
  function decimalWords(s) {
    var p = String(s).split('.');
    return intWords(parseInt(p[0], 10)) + ' point ' + digitWords(p[1] || '');
  }
  function yearWords(n) {
    if (n === 2000) return 'two thousand';
    if (n > 2000 && n < 2010) return 'two thousand ' + ONES[n - 2000];
    var c = Math.floor(n / 100), y = n % 100;
    if (y === 0) return under100(c) + ' hundred';
    if (y < 10) return under100(c) + ' oh ' + ONES[y];
    return under100(c) + ' ' + under100(y);
  }
  function ordinalWords(n) {
    var words = intWords(n);
    var map = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth',
      nine: 'ninth', twelve: 'twelfth' };
    var parts = words.split(' ');
    var last = parts[parts.length - 1];
    var swapped;
    if (last.indexOf('-') > -1) {
      var sub = last.split('-');
      swapped = sub[0] + '-' + (map[sub[1]] || sub[1] + 'th');
      parts[parts.length - 1] = swapped;
      return parts.join(' ');
    }
    if (map[last]) swapped = map[last];
    else if (/y$/.test(last)) swapped = last.slice(0, -1) + 'ieth';
    else swapped = last + 'th';
    parts[parts.length - 1] = swapped;
    return parts.join(' ');
  }
  // Clock time in words. ap is 'a' or 'p' when the script says am/pm, else null.
  // Returns null when the time is not a real clock time (hour 24+, minute 60+).
  function timeWords(h, mi, ap) {
    if (h > 23 || mi > 59) return null;
    var suffix = '', h12;
    if (ap) {
      if (h < 1 || h > 12) return null;
      suffix = ap.toLowerCase() === 'a' ? ' a m' : ' p m';
      h12 = h % 12; if (h12 === 0) h12 = 12;
    } else if (h > 12) { suffix = ' p m'; h12 = h - 12; }
    else if (h === 0) { suffix = ' a m'; h12 = 12; }
    else if (h === 12) { suffix = ' p m'; h12 = 12; }
    else h12 = h;
    if (mi === 0) return intWords(h12) + (suffix ? suffix : " o'clock");
    if (mi < 10) return intWords(h12) + ' oh ' + ONES[mi] + suffix;
    return intWords(h12) + ' ' + under100(mi) + suffix;
  }

  var CUR = { '$': ['dollars', 'cents'], '£': ['pounds', 'pence'], '€': ['euros', 'cents'],
    '¥': ['yen', 'sen'], '₹': ['rupees', 'paise'], 'USD': ['dollars', 'cents'],
    'EGP': ['Egyptian pounds', 'piastres'], 'SAR': ['Saudi riyals', 'halalas'],
    'AED': ['dirhams', 'fils'], 'GBP': ['pounds', 'pence'], 'EUR': ['euros', 'cents'],
    'INR': ['rupees', 'paise'] };

  function moneyWords(num, code) {
    var pair = CUR[code] || ['units', 'cents'];
    var clean = num.replace(/,/g, ''), p = clean.split('.');
    var out = intWords(parseInt(p[0], 10) || 0) + ' ' + pair[0];
    if (p[1]) {
      var cents = parseInt((p[1] + '00').slice(0, 2), 10);
      if (cents) out += ' and ' + intWords(cents) + ' ' + pair[1];
    }
    return out;
  }

  var UNITS = {
    'km': 'kilometres', 'kg': 'kilograms', 'cm': 'centimetres', 'mm': 'millimetres',
    'mph': 'miles per hour', 'km/h': 'kilometres per hour', 'm2': 'square metres',
    'm²': 'square metres', 'gb': 'gigabytes', 'mb': 'megabytes', 'tb': 'terabytes',
    'kb': 'kilobytes', 'ms': 'milliseconds', 'hz': 'hertz', 'khz': 'kilohertz',
    'mhz': 'megahertz', 'ghz': 'gigahertz', '°c': 'degrees Celsius', '°f': 'degrees Fahrenheit',
    'ml': 'millilitres', 'lb': 'pounds', 'oz': 'ounces', 'ft': 'feet', 'in': 'inches',
    'm': 'metres', 'sec': 'seconds', 'secs': 'seconds', 'min': 'minutes', 'mins': 'minutes',
    'hr': 'hours', 'hrs': 'hours', 'g': 'grams', 'l': 'litres', 'kw': 'kilowatts',
    'kwh': 'kilowatt-hours', 'w': 'watts', 'v': 'volts'
  };

  var ABBREV = {
    'e.g.': 'for example', 'i.e.': 'that is', 'etc.': 'et cetera', 'vs.': 'versus',
    'approx.': 'approximately', 'fig.': 'figure', 'cf.': 'compare',
    'incl.': 'including', 'dept.': 'department'
  };
  var HONORIFIC = { 'dr.': 'Doctor', 'mr.': 'Mister', 'mrs.': 'Missus', 'ms.': 'Miss', 'prof.': 'Professor' };

  var HOMO = {
    read: 'past tense "red" or present "reed"', lead: '"led" (the metal) or "leed" (to guide)',
    tear: '"tair" (to rip) or "teer" (a drop from the eye)', bow: '"bau" (to bend) or "boh" (a knot)',
    live: '"liv" (to be alive) or "lyve" (happening now)', wind: '"wind" (to coil) or "wined" (moving air)',
    close: '"kloze" (to shut) or "klose" (nearby)', present: '"prez-ent" (a gift) or "pre-zent" (to show)',
    record: '"rek-ord" (a disc) or "re-kord" (to capture)', produce: '"prod-yuce" (fruit) or "pro-dyuce" (to make)',
    refuse: '"ref-yuce" (rubbish) or "re-fyuze" (to say no)', desert: '"dez-ert" (dry land) or "de-zert" (to leave)',
    content: '"kon-tent" (happy) or "kon-tent" (what is inside)', object: '"ob-jekt" (a thing) or "ob-jekt" (to protest)',
    subject: '"sub-jekt" (a topic) or "sub-jekt" (to expose)', permit: '"per-mit" (a licence) or "per-mit" (to allow)',
    bass: '"base" (the fish) or "bass" (low sound)', row: '"roh" (a line) or "rau" (a fight)',
    sow: '"soh" (to plant) or "sau" (a female pig)', wound: '"woond" (an injury) or "wound" (coiled)'
  };

  var MONTH_ALT = 'January|February|March|April|May|June|July|August|September|October|November|December' +
    '|Jan\\.?|Feb\\.?|Mar\\.?|Apr\\.?|Jun\\.?|Jul\\.?|Aug\\.?|Sep\\.?|Sept\\.?|Oct\\.?|Nov\\.?|Dec\\.?';

  function monthIndex(name) {
    return MONTH_MAP[name.replace(/\./g, '').toLowerCase()];
  }
  function monthDateFix(monthName, day, year) {
    var d = parseInt(day, 10);
    if (d < 1 || d > 31) return null;
    var out = MONTHS[monthIndex(monthName)] + ' ' + ordinalWords(d);
    if (year) out += ', ' + yearWords(parseInt(year, 10));
    return out;
  }

  // Spans left untouched by the rewrite pass: rewriting inside them would corrupt
  // addresses, links and ambiguous dates the tool only reports.
  var PROTECT = [
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    /\b(?:https?:\/\/|www\.)[^\s)>\]]+/gi,
    /`[^`\n]+`/g,
    /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
    /\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})\b/g
  ];
  // The path pattern needs its leading separator kept, so it is guarded separately.
  var PROTECT_PATH = /(^|[\s("'])((?:[A-Za-z]:\\[^\s]+|\/(?:[A-Za-z_][\w.-]*\/)+[\w.-]*))/g;

  // rule: id, sev, cat, re, fix(match, groups) -> replacement string, or null for
  // report-only. `group` names the capture group that holds the real token when the
  // regex also matches a leading space or a neighbouring word; `check` can veto a
  // match; `msg` may be a function of the token.
  var RULES = [
    { id: 'email', sev: 'high', cat: 'spoken', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
      msg: 'Email address: engines read these letter by letter or skip them.', fix: null },
    { id: 'url', sev: 'high', cat: 'spoken', re: /\b(?:https?:\/\/|www\.)[^\s)>\]]+/gi,
      msg: 'Link: TTS reads "h t t p s colon slash slash". Say the domain instead or cut it.', fix: null },
    { id: 'ip-address', sev: 'medium', cat: 'spoken', re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
      msg: 'IP address: the dots get read out one by one. Say it digit by digit or cut it.', fix: null },
    { id: 'code', sev: 'medium', cat: 'spoken', re: /`[^`\n]+`/g,
      msg: 'Code in backticks: symbols and identifiers will be spelled out literally.', fix: null },
    { id: 'path', sev: 'medium', cat: 'spoken', group: 2,
      re: /(^|[\s("'])((?:[A-Za-z]:\\[^\s]+|\/(?:[A-Za-z_][\w.-]*\/)+[\w.-]*)|\b[\w-]+\.(?:js|ts|py|json|md|txt|pdf|csv|zip|png|jpg|html|css|sh|yml|yaml)\b)/g,
      msg: 'File path or filename: slashes, dots and extensions get read aloud.', fix: null },
    { id: 'money-prefix', sev: 'high', cat: 'spoken',
      re: /([$£€¥₹]|USD|EGP|SAR|AED|GBP|EUR|INR)\s?((?:\d[\d,]*\d|\d)(?:\.\d+)?)/g,
      msg: 'Currency amount: the symbol or code may be read aloud as a word, or dropped.',
      fix: function (m, g) { return moneyWords(g[2], g[1]); } },
    { id: 'money-suffix', sev: 'high', cat: 'spoken',
      re: /((?:\d[\d,]*\d|\d)(?:\.\d+)?)\s?(?:(USD|EGP|SAR|AED|GBP|EUR|INR)\b|([$£€¥₹])(?![\w]))/g,
      msg: 'Currency amount: the symbol or code may be read aloud as a word, or dropped.',
      fix: function (m, g) { return moneyWords(g[1], g[2] || g[3]); } },
    { id: 'percent', sev: 'high', cat: 'spoken', re: /((?:\d[\d,]*\d|\d)(?:\.\d+)?)\s?%/g,
      msg: 'Percent sign is often read as "percent sign" or skipped.',
      fix: function (m, g) { return numberish(g[1]) + ' percent'; } },
    { id: 'time-range', sev: 'medium', cat: 'spoken',
      re: /\b(\d{1,2}):(\d{2})\s?[-–]\s?(\d{1,2}):(\d{2})(?:\s*([aApP])\.?[mM])?/g,
      msg: 'Time range: the dash and the colon can both be misread.',
      fix: function (m, g) {
        var a = timeWords(+g[1], +g[2], g[5] || null), b = timeWords(+g[3], +g[4], g[5] || null);
        return (a && b) ? a + ' to ' + b : m;
      } },
    { id: 'time', sev: 'medium', cat: 'spoken',
      re: /\b(\d{1,2}):(\d{2})(?:\s*([aApP])\.?[mM])?(?![0-9A-Za-z:])/g,
      msg: 'Clock time: the colon can be read as "colon".',
      fix: function (m, g) { return timeWords(+g[1], +g[2], g[3] || null) || m; } },
    { id: 'month-date-us', sev: 'medium', cat: 'spoken',
      re: new RegExp('\\b(' + MONTH_ALT + ') (\\d{1,2})(?:st|nd|rd|th)?(?:,? (\\d{4}))?\\b', 'gi'),
      msg: 'Month-name date: written out, every engine reads it the same way.',
      fix: function (m, g) { return monthDateFix(g[1], g[2], g[3]) || m; } },
    { id: 'month-date-eu', sev: 'medium', cat: 'spoken',
      re: new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)? (of )?(' + MONTH_ALT + ')(?:,? (\\d{4}))?\\b', 'gi'),
      msg: 'Month-name date: written out, every engine reads it the same way.',
      fix: function (m, g) {
        var d = parseInt(g[1], 10);
        if (d < 1 || d > 31) return m;
        var out = 'the ' + ordinalWords(d) + ' of ' + MONTHS[monthIndex(g[3])];
        if (g[4]) out += ', ' + yearWords(parseInt(g[4], 10));
        return out;
      } },
    { id: 'iso-date', sev: 'medium', cat: 'spoken', re: /\b(\d{4})-(\d{2})-(\d{2})\b/g,
      msg: 'ISO date: read as digits unless written out.',
      fix: function (m, g) {
        var mo = +g[2], d = +g[3];
        if (mo < 1 || mo > 12 || d < 1 || d > 31) return m;
        return MONTHS[mo - 1] + ' ' + ordinalWords(d) + ', ' + yearWords(+g[1]);
      } },
    { id: 'ambiguous-date', sev: 'high', cat: 'spoken', re: /\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})\b/g,
      msg: 'Ambiguous date: day/month and month/day read differently. Write the month name.',
      fix: null },
    { id: 'fraction', sev: 'medium', cat: 'spoken', re: /\b(\d+)\/(\d+)\b/g,
      msg: 'Fraction: the slash can be read as "slash" or as a date.',
      fix: function (m, g) {
        var n = +g[1], d = +g[2];
        if (d === 0 || d > 100 || n > 100) return m;
        if (n === 1 && d === 2) return 'one half';
        if (n === 1 && d === 4) return 'one quarter';
        if (n === 3 && d === 4) return 'three quarters';
        var den = ordinalWords(d);
        return intWords(n) + ' ' + den + (n > 1 ? 's' : '');
      } },
    { id: 'version', sev: 'medium', cat: 'spoken', re: /\bv?(\d+)\.(\d+)\.(\d+)\b(?!\.\d)/gi,
      msg: 'Version number: the dots get read as "dot" or dropped.',
      fix: function (m) {
        var parts = m.replace(/^v/i, '').split('.');
        return parts.map(function (p) { return intWords(+p); }).join(' point ');
      } },
    { id: 'multiplier', sev: 'medium', cat: 'spoken', re: /\b(\d+(?:\.\d+)?)[x×]\b/g,
      msg: '"1.5x" is read as "one point five x". Write "times" out.',
      fix: function (m, g) { return numberish(g[1]) + ' times'; } },
    { id: 'phone-grouped', sev: 'high', cat: 'spoken', re: /\b\+?\d[\d\s-]{4,}\d\b/g,
      msg: 'Grouped phone number: read it digit by digit, or the groups get joined into one number.',
      check: function (m) {
        var digits = m[0].replace(/\D/g, '');
        return digits.length >= 7 && digits.length <= 15 && /[\s-]/.test(m[0]);
      },
      fix: function (m) {
        var digits = m.replace(/\D/g, '');
        return (m.charAt(0) === '+' ? 'plus ' : '') + digitWords(digits);
      } },
    { id: 'phone', sev: 'high', cat: 'spoken', re: /\+?\d{7,}\b/g,
      msg: 'Long digit run: read as one huge number instead of digit by digit.',
      fix: function (m) {
        return (m.charAt(0) === '+' ? 'plus ' : '') + digitWords(m.replace(/\D/g, ''));
      } },
    { id: 'range', sev: 'medium', cat: 'spoken', re: /\b(\d+)\s?[-–]\s?(\d+)\b/g,
      msg: 'Number range: the dash may be skipped, joining the two numbers.',
      fix: function (m, g) { return intWords(+g[1]) + ' to ' + intWords(+g[2]); } },
    { id: 'thousands', sev: 'high', cat: 'spoken', re: /\b\d{1,3}(?:,\d{3})+(?:\.\d+)?\b/g,
      msg: 'Comma-separated number: the separator may be read as a pause or dropped.',
      fix: function (m) { return numberish(m); } },
    { id: 'ordinal', sev: 'medium', cat: 'spoken', re: /\b(\d+)(st|nd|rd|th)\b/gi,
      msg: 'Ordinal: the suffix is read as letters.',
      fix: function (m, g) { return ordinalWords(+g[1]); } },
    { id: 'unit', sev: 'medium', cat: 'spoken',
      re: /\b((?:\d[\d,]*\d|\d)(?:\.\d+)?)\s?(km\/h|mph|kHz|MHz|GHz|km|kg|cm|mm|ms|ml|m²|m2|GB|MB|TB|KB|Hz|sec|secs|min|mins|hr|hrs|kW|kWh|ft|in|lb|oz|g|L|W|V|m|°C|°F)(?![A-Za-z0-9])/g,
      msg: 'Unit abbreviation: engines read "km" as letters.',
      fix: function (m, g) {
        var u = UNITS[g[2].toLowerCase()];
        return numberish(g[1]) + (u ? ' ' + u : ' ' + g[2]);
      } },
    { id: 'year', sev: 'medium', cat: 'spoken', re: /\b(1[89]\d{2}|2[01]\d{2})\b(?!\.\d)/g,
      msg: 'Year: engines vary between "two thousand twenty six" and "twenty twenty six".',
      fix: function (m) { return yearWords(+m); } },
    { id: 'decimal', sev: 'medium', cat: 'spoken', re: /\b\d+\.\d+\b/g,
      msg: 'Decimal: the point may be dropped or read as "dot".',
      fix: function (m) { return decimalWords(m); } },
    { id: 'longint', sev: 'medium', cat: 'spoken', re: /\b\d{4,}\b/g,
      msg: 'Large number: read as digits or with the wrong grouping.',
      fix: function (m) { return intWords(+m); } },
    { id: 'honorific', sev: 'medium', cat: 'spoken', re: /\b(Dr|Mr|Mrs|Ms|Prof)\./g,
      msg: 'Honorific: the period makes the engine pause or spell the letters.',
      fix: function (m) { return HONORIFIC[m.toLowerCase()] || m; } },
    { id: 'st-saint', sev: 'medium', cat: 'spoken', group: 1, re: /\b(St\.) (?=[A-Z])/g,
      msg: '"St." before a name means Saint; engines often read it as "street" or "s t".',
      fix: function () { return 'Saint'; } },
    { id: 'st-street', sev: 'medium', cat: 'spoken', group: 2, re: /\b([A-Z][a-z]+) (St\.)/g,
      msg: '"St." after a street name means Street; engines often read it as "saint" or "s t".',
      fix: function () { return 'Street'; } },
    { id: 'no-number', sev: 'medium', cat: 'spoken', group: 1, re: /\b([Nn]o\.) (\d)/g,
      msg: '"no." is read as the word "no". Write "number" out.',
      fix: function (m) { return m.charAt(0) === 'N' ? 'Number' : 'number'; } },
    { id: 'abbrev', sev: 'medium', cat: 'spoken',
      re: /\b(?:e\.g\.|i\.e\.|etc\.|vs\.|approx\.|fig\.|cf\.|incl\.|dept\.)/gi,
      msg: 'Abbreviation: the period can cause a pause or the letters get spelled out.',
      fix: function (m) { return ABBREV[m.toLowerCase()] || m; } },
    { id: 'dotted-acronym', sev: 'medium', cat: 'spoken', re: /\b(?:[A-Za-z]{1,2}\.){2,}/g,
      msg: 'Dotted initials: read letter by letter. Space them out so the engine does.',
      fix: function (m) { return m.replace(/\./g, '').split('').join(' '); } },
    { id: 'ampersand', sev: 'medium', cat: 'spoken', group: 2, re: /(^|\s)(&)(?=\s|$)/g,
      msg: 'Standalone "&": read as "and" by some engines, skipped by others.',
      fix: function () { return 'and'; } },
    { id: 'at-sign', sev: 'medium', cat: 'spoken', group: 2, re: /(^|\s)(@)(?=\s|$)/g,
      msg: 'Standalone "@": read as "at" by some engines, skipped by others.',
      fix: function () { return 'at'; } },
    { id: 'equals', sev: 'low', cat: 'spoken', re: /\s?=\s?/g,
      msg: 'Equals sign: read as "equals" by some engines, skipped by others.',
      fix: function () { return ' equals '; } },
    { id: 'tilde', sev: 'low', cat: 'spoken', group: 2, re: /(^|\s)(~)\s?/g,
      msg: '"~" before a number means "about". Write the word.',
      fix: function () { return 'about '; } },
    { id: 'arrow', sev: 'low', cat: 'spoken', re: /\s?→\s?/g,
      msg: 'Arrow: read as "to" by some engines, skipped by others.',
      fix: function () { return ' to '; } },
    { id: 'copyright', sev: 'low', cat: 'spoken', re: /\s?©\s?/g,
      msg: 'Copyright sign: read out loud by some engines.',
      fix: function () { return ' copyright '; } },
    { id: 'trademark', sev: 'low', cat: 'spoken', re: /\s?[®™]\s?/g,
      msg: 'Registered/trademark sign: read out loud by some engines.',
      fix: function () { return ' '; } },
    { id: 'asterisk', sev: 'low', cat: 'spoken', group: 2, re: /(^|\s)(\*)(?=\s|$)/g,
      msg: 'Standalone asterisk: can be read as "star".',
      fix: function () { return ''; } },
    { id: 'homograph', sev: 'low', cat: 'review',
      re: /\b(read|lead|tear|bow|live|wind|close|present|record|produce|refuse|desert|content|object|subject|permit|bass|row|sow|wound)\b/gi,
      msg: function (raw) {
        return 'Homograph: "' + raw.toLowerCase() + '" has two pronunciations (' +
          HOMO[raw.toLowerCase()] + '). Respell it or the engine guesses.';
      },
      fix: null },
    { id: 'repeated-word', sev: 'low', cat: 'format',
      re: /\b([A-Za-z\u0600-\u06FF]+)\s+\1\b(?![-\w])/gi,
      msg: 'Repeated word: a slip that the voice will read out twice.',
      fix: null },
    { id: 'acronym', sev: 'low', cat: 'review',
      re: /\b[A-Z]{3,}\b/g,
      msg: 'All-caps word: some engines spell it out, some read it as a word. Check it once.',
      fix: null,
      skip: function (m) {
        return ['OK', 'USA', 'UK', 'EU', 'AI', 'PDF', 'CSV', 'URL', 'API', 'ID', 'TV', 'GPS',
          'CEO', 'DNA', 'HTML', 'CSS', 'SQL', 'HTTP', 'HTTPS', 'NASA', 'FAQ', 'SMS', 'USB',
          'RAM', 'CPU', 'GPU', 'DIY', 'ASAP', 'VIP', 'ATM', 'PIN', 'VPN', 'SEO', 'CRM', 'HR',
          'IT', 'PR', 'FYI', 'ETA', 'RSVP', 'UFO', 'DVD', 'BBC', 'CNN', 'NATO', 'UNICEF'].indexOf(m) > -1;
      } },
    { id: 'emoji', sev: 'medium', cat: 'spoken',
      re: /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu,
      msg: 'Emoji: many engines say the emoji name out loud, others pause.',
      fix: null },
    { id: 'hashtag', sev: 'medium', cat: 'spoken', group: 2, re: /(^|\s)(#[\w\u0600-\u06FF]+)/g,
      msg: 'Hashtag: read as "hash" plus the tag, and underscores are spoken.',
      fix: null },
    { id: 'mention', sev: 'medium', cat: 'spoken', group: 2, re: /(^|\s)(@[A-Za-z0-9_.]+)/g,
      msg: 'Handle or mention: read as "at" plus the name.',
      fix: null },
    { id: 'arabic-time', sev: 'medium', cat: 'spoken',
      re: /[\u0660-\u0669\u06F0-\u06F9]{1,2}:[\u0660-\u0669\u06F0-\u06F9]{2}/g,
      msg: 'Arabic-Indic clock time: engines often skip it or read the digits in the wrong language. Write the time in words.',
      fix: null },
    { id: 'mixed-digits', sev: 'medium', cat: 'spoken',
      re: /[\u0660-\u0669\u06F0-\u06F9]+[0-9]+|[0-9]+[\u0660-\u0669\u06F0-\u06F9]+/g,
      msg: 'Mixed Arabic-Indic and Western digits in one number: engines read them inconsistently. Use one digit style.',
      fix: null },
    { id: 'arabic-indic-digits', sev: 'high', cat: 'spoken',
      re: /[\u0660-\u0669\u06F0-\u06F9]+(?:[.,\u066B\u066C][\u0660-\u0669\u06F0-\u06F9]+)?/g,
      msg: 'Arabic-Indic digits: engines often skip them or read them in the wrong language. Write the number as a word in the same language.',
      fix: null },
    { id: 'arabic-latin-mix', sev: 'medium', cat: 'spoken',
      re: /(?:[\u0600-\u06FF]+[A-Za-z]+|[A-Za-z]+[\u0600-\u06FF]+)+/g,
      msg: 'Latin letters inside Arabic text: the engine may switch language mid-word.',
      fix: null },
    { id: 'tatweel', sev: 'low', cat: 'spoken', re: /\u0640+/g,
      msg: 'Tatweel (kashida) stretches the word and can confuse pronunciation.',
      fix: function () { return ''; } },
    { id: 'invisible', sev: 'medium', cat: 'spoken',
      re: /[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g,
      msg: 'Invisible character: adds a pause or breaks the word for the engine.',
      fix: function () { return ''; } },
    { id: 'space-before-punct', sev: 'low', cat: 'format', re: /\s+([،,.!?؛:])/g,
      msg: 'Space before punctuation: some engines pause on it.',
      fix: function (m, g) { return g[1]; } },
    { id: 'double-space', sev: 'low', cat: 'format', re: /[ \t]{2,}/g,
      msg: 'Double space: can add an unintended pause.',
      fix: function () { return ' '; } },
    { id: 'slash-alt', sev: 'low', cat: 'spoken', re: /\band\/or\b/gi,
      msg: 'Slash between words: read as "slash".',
      fix: function () { return 'and or'; } }
  ];

  function numberish(s) {
    var clean = s.replace(/,/g, '');
    if (/\.\d/.test(clean)) return decimalWords(clean);
    return intWords(parseInt(clean, 10));
  }

  function lineStarts(text) {
    var starts = [0];
    for (var i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
    return starts;
  }
  function position(starts, index) {
    var lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid; else hi = mid - 1;
    }
    return { line: lo + 1, col: index - starts[lo] + 1 };
  }
  // Plain sentence split (same honest heuristic the SSML builders use). Fragments
  // cut after an abbreviation or an initial ("Dr.", "J.") are merged back, so the
  // sentence count and the long-sentence check stay honest.
  function splitSentences(text) {
    var out = [], re = /[^.!?\n]+(?:[.!?]+["')\]]?|$)/g, m;
    while ((m = re.exec(text)) !== null) {
      if (m[0].trim()) out.push({ text: m[0], start: m.index });
    }
    var merged = [];
    for (var i = 0; i < out.length; i++) {
      var cur = out[i];
      var trim = cur.text.replace(/\s+$/, '');
      if (i + 1 < out.length &&
          (/(?:\b(?:Dr|Mr|Mrs|Ms|Prof|St|Fig|No|Vs|Sr|Jr|Ph|Mt|Capt|Lt|Col|Gen|Sgt|Rev|Hon|dr|mr|mrs|ms|prof|st|fig|no|vs|sr|jr|ph|mt|e\.g|i\.e|etc|E\.g|I\.e|Etc)|[A-Z])\.$/.test(trim) ||
           (/\d\.$/.test(trim) && /^\s*\d/.test(out[i + 1].text)) ||
           (/[A-Za-z0-9][.!?]["')\]]?$/.test(trim) && /^[a-z0-9]/.test(out[i + 1].text)))) {
        out[i + 1].text = cur.text + out[i + 1].text;
        out[i + 1].start = cur.start;
        continue;
      }
      merged.push(cur);
    }
    return merged;
  }
  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  function escapeXml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  function detectLanguage(text) {
    var arabic = (text.match(/[\u0600-\u06FF]/g) || []).length;
    var latin = (text.match(/[A-Za-z]/g) || []).length;
    if (!arabic && !latin) return 'unknown';
    if (!arabic) return 'english';
    if (!latin) return 'arabic';
    return 'mixed';
  }

  function scan(text, opts) {
    opts = opts || {};
    var wpm = opts.wpm || 150;
    var maxLine = opts.maxLineSeconds || 0;
    var maxSentence = opts.maxSentenceWords == null ? 25 : opts.maxSentenceWords;
    text = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
    var starts = lineStarts(text);
    var findings = [], claimed = [];

    function overlaps(s, e) {
      for (var i = 0; i < claimed.length; i++) {
        if (s < claimed[i][1] && e > claimed[i][0]) return true;
      }
      return false;
    }
    function addFinding(rule, raw, start, end, suggestion) {
      var pos = position(starts, start);
      findings.push({
        rule: rule.id, severity: rule.sev, category: rule.cat,
        message: typeof rule.msg === 'function' ? rule.msg(raw) : rule.msg,
        line: pos.line, col: pos.col, start: start, end: end,
        raw: raw.length > 60 ? raw.slice(0, 57) + '...' : raw,
        suggestion: suggestion && suggestion !== raw ? suggestion : null
      });
    }

    // Pronunciation lexicon first: the user's own respelling wins over every rule.
    var lexicon = opts.lexicon || null;
    if (lexicon) {
      Object.keys(lexicon).forEach(function (word) {
        var say = String(lexicon[word] || '').trim();
        if (!say || !word.trim()) return;
        var re = new RegExp('\\b' + escapeRegExp(word.trim()) + '\\b', 'gi'), m;
        while ((m = re.exec(text)) !== null) {
          var s = m.index, e = m.index + m[0].length;
          if (overlaps(s, e)) continue;
          claimed.push([s, e]);
          addFinding({ id: 'lexicon', sev: 'medium', cat: 'spoken',
            msg: 'In your pronunciation list: say "' + say + '" for this word.' },
            m[0], s, e, say);
        }
      });
    }

    RULES.forEach(function (rule) {
      var re = new RegExp(rule.re.source, rule.re.flags.indexOf('g') > -1 ? rule.re.flags : rule.re.flags + 'g');
      var m;
      while ((m = re.exec(text)) !== null) {
        if (m[0] === '') { re.lastIndex++; continue; }
        if (rule.check && !rule.check(m)) continue;
        var raw = rule.group ? m[rule.group] : m[0];
        if (!raw) continue;
        if (rule.skip && rule.skip(raw)) continue;
        var start = m.index + m[0].indexOf(raw), end = start + raw.length;
        if (overlaps(start, end)) continue;
        // Trailing sentence punctuation is not part of a link or an address.
        if ((rule.id === 'url' || rule.id === 'email') && /[.,;:!?،؛)\]}]$/.test(raw)) {
          raw = raw.replace(/[.,;:!?،؛)\]}]+$/, '');
          end = start + raw.length;
        }
        claimed.push([start, end]);
        var suggestion = null;
        if (rule.fix) {
          try {
            suggestion = String(rule.fix(raw, m) || '').replace(/\s+/g, ' ').trim();
          } catch (e) { suggestion = null; }
        }
        addFinding(rule, raw, start, end, suggestion);
      }
    });

    // Missing space after sentence punctuation, as a post-pass so it respects
    // spans other rules already claimed (dotted initials like "Ph.D." are not it).
    var msRe = /[a-z][.!?][A-Z]/g, mm;
    while ((mm = msRe.exec(text)) !== null) {
      var s = mm.index, e = mm.index + mm[0].length;
      if (overlaps(s, e)) continue;
      claimed.push([s, e]);
      addFinding({ id: 'missing-space', sev: 'low', cat: 'format',
        msg: 'Missing space after sentence punctuation: the two sentences can run together.' },
        mm[0], s, e, null);
    }

    // Sentence-level checks: long sentences and all-caps sentences.
    var sentences = splitSentences(text);
    sentences.forEach(function (sen) {
      var words = (sen.text.match(/[^\s]+/g) || []).length;
      if (maxSentence > 0 && words > maxSentence) {
        var pos = position(starts, sen.start);
        findings.push({
          rule: 'long-sentence', severity: 'low', category: 'pacing',
          message: 'Long sentence: ' + words + ' words, about ' +
            (words / wpm * 60).toFixed(1) + 's at ' + wpm + ' wpm. Split it so the voice can breathe.',
          line: pos.line, col: pos.col, start: sen.start, end: sen.start + sen.text.length,
          raw: sen.text.trim().length > 60 ? sen.text.trim().slice(0, 57) + '...' : sen.text.trim(),
          suggestion: null
        });
      }
      var alpha = (sen.text.match(/[A-Za-z]+/g) || []);
      var caps = alpha.filter(function (w) { return /^[A-Z]{2,}$/.test(w); }).length;
      if (alpha.length >= 4 && caps / alpha.length >= 0.8) {
        var p2 = position(starts, sen.start);
        findings.push({
          rule: 'shouting', severity: 'medium', category: 'review',
          message: 'All-caps sentence: engines often spell these out letter by letter, or read them flat. Use normal case.',
          line: p2.line, col: p2.col, start: sen.start, end: sen.start + sen.text.length,
          raw: sen.text.trim().length > 60 ? sen.text.trim().slice(0, 57) + '...' : sen.text.trim(),
          suggestion: null
        });
        findings = findings.filter(function (f) {
          return !(f.rule === 'acronym' && f.start >= sen.start && f.end <= sen.start + sen.text.length);
        });
      }
    });

    findings.sort(function (a, b) { return a.start - b.start; });

    var spoken = text, guards = [];
    function guard(m) { guards.push(m); return '\u0001' + String.fromCharCode(0xE000 + guards.length - 1) + '\u0001'; }
    PROTECT.forEach(function (re) { spoken = spoken.replace(re, guard); });
    spoken = spoken.replace(PROTECT_PATH, function (m, pre, pth) { return pre + guard(pth); });
    if (lexicon) {
      Object.keys(lexicon).forEach(function (word) {
        var say = String(lexicon[word] || '').trim();
        if (!say || !word.trim()) return;
        var re = new RegExp('\\b' + escapeRegExp(word.trim()) + '\\b', 'gi');
        spoken = spoken.replace(re, say);
      });
    }
    RULES.forEach(function (rule) {
      if (!rule.fix) return;
      var re = new RegExp(rule.re.source, rule.re.flags.indexOf('g') > -1 ? rule.re.flags : rule.re.flags + 'g');
      spoken = spoken.replace(re, function () {
        var args = Array.prototype.slice.call(arguments);
        var match = args.slice(0, -2);
        if (rule.check && !rule.check(match)) return match[0];
        var tok = rule.group ? match[rule.group] : match[0];
        if (!tok) return match[0];
        try {
          var out = rule.fix(tok, match);
          if (out == null) return match[0];
          out = String(out);
          if (rule.group) {
            var idx = match[0].indexOf(tok);
            return match[0].slice(0, idx) + out + match[0].slice(idx + tok.length);
          }
          return out;
        } catch (e) { return match[0]; }
      });
    });
    spoken = spoken.replace(/\u0001([\uE000-\uF8FF])\u0001/g, function (m, ch) {
      return guards[ch.charCodeAt(0) - 0xE000];
    });
    spoken = spoken.replace(/[ \t]{2,}/g, ' ').replace(/ +\n/g, '\n').replace(/\n{3,}/g, '\n\n');

    var lines = text.split('\n');
    var perLine = lines.map(function (ln, i) {
      var words = (ln.trim().match(/[^\s]+/g) || []).length;
      var seconds = +(words / wpm * 60).toFixed(1);
      return { line: i + 1, words: words, seconds: seconds,
        over: maxLine > 0 && seconds > maxLine, text: ln.trim() };
    });
    var totalWords = perLine.reduce(function (a, l) { return a + l.words; }, 0);
    var counts = { high: 0, medium: 0, low: 0 };
    findings.forEach(function (f) { counts[f.severity]++; });
    var senWords = sentences.map(function (s) { return (s.text.match(/[^\s]+/g) || []).length; });
    var longestSen = senWords.length ? Math.max.apply(null, senWords) : 0;

    return {
      findings: findings,
      spoken: spoken,
      changes: findings.filter(function (f) { return f.suggestion; }).map(function (f) {
        return { rule: f.rule, line: f.line, col: f.col, raw: f.raw, suggestion: f.suggestion };
      }),
      counts: counts,
      stats: {
        words: totalWords,
        characters: text.length,
        lines: lines.length,
        seconds: +(totalWords / wpm * 60).toFixed(1),
        wpm: wpm,
        language: detectLanguage(text),
        sentences: {
          count: sentences.length,
          avgWords: sentences.length ? +(totalWords / sentences.length).toFixed(1) : 0,
          longestWords: longestSen,
          longestSeconds: +(longestSen / wpm * 60).toFixed(1)
        },
        overBudget: perLine.filter(function (l) { return l.over; })
      },
      perLine: perLine
    };
  }

  // SSML for engines that take it (Polly, Google Cloud TTS, Azure). Built from the
  // spoken version, so numbers are already words: paragraphs become <p>, sentences
  // become <s>, with a short break between sentences. Plain text stays the default.
  function toSSML(text, opts) {
    var result = scan(text, opts);
    var lang = result.stats.language === 'arabic' ? 'ar-EG' : 'en-US';
    var paras = result.spoken.split(/\n\s*\n/);
    var out = ['<speak version="1.1" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="' + lang + '">'];
    paras.forEach(function (para, pi) {
      var clean = para.replace(/\s*\n\s*/g, ' ').trim();
      if (!clean) return;
      var sens = splitSentences(clean);
      if (!sens.length) { out.push('  <p>' + escapeXml(clean) + '</p>'); return; }
      var inner = sens.map(function (s, i) {
        var t = escapeXml(s.text.trim());
        return (i > 0 ? '<break time="300ms"/> ' : '') + '<s>' + t + '</s>';
      }).join(' ');
      out.push('  <p>' + inner + '</p>');
    });
    out.push('</speak>');
    return out.join('\n');
  }

  return { scan: scan, toSSML: toSSML, version: '2.0.0',
    _words: { intWords: intWords, yearWords: yearWords, ordinalWords: ordinalWords,
      decimalWords: decimalWords, moneyWords: moneyWords, digitWords: digitWords,
      timeWords: timeWords } };
});
