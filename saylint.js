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
  function intWords(n) {
    if (!isFinite(n) || n < 0) return String(n);
    if (n === 0) return 'zero';
    var scales = [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']], out = [], rem = n;
    for (var i = 0; i < scales.length; i++) {
      var q = Math.floor(rem / scales[i][0]);
      if (q) { out.push(under1000(q) + ' ' + scales[i][1]); rem %= scales[i][0]; }
    }
    if (rem) out.push(under1000(rem));
    return out.join(' ');
  }
  function digitWords(s) {
    return String(s).split('').map(function (c) { return ONES[+c]; }).join(' ');
  }
  function decimalWords(s) {
    var p = String(s).split('.');
    return intWords(parseInt(p[0], 10)) + ' point ' + digitWords(p[1] || '');
  }
  function yearWords(n) {
    if (n === 2000) return 'two thousand';
    if (n < 2000) {
      var c = Math.floor(n / 100), y = n % 100;
      if (y === 0) return under100(c) + ' hundred';
      if (y < 10) return under100(c) + ' oh ' + ONES[y];
      return under100(c) + ' ' + under100(y);
    }
    if (n < 2010) return 'two thousand ' + ONES[n - 2000];
    var c2 = Math.floor(n / 100), y2 = n % 100;
    if (y2 === 0) return under100(c2) + ' hundred';
    return under100(c2) + ' ' + under100(y2);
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

  var CUR = { '$': ['dollars', 'cents'], '£': ['pounds', 'pence'], '€': ['euros', 'cents'],
    '¥': ['yen', 'sen'], 'USD': ['dollars', 'cents'], 'EGP': ['Egyptian pounds', 'piastres'],
    'SAR': ['Saudi riyals', 'halalas'], 'AED': ['dirhams', 'fils'], 'GBP': ['pounds', 'pence'],
    'EUR': ['euros', 'cents'] };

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
    'ml': 'millilitres', 'lb': 'pounds', 'oz': 'ounces', 'ft': 'feet', 'in': 'inches'
  };

  var ABBREV = {
    'e.g.': 'for example', 'i.e.': 'that is', 'etc.': 'et cetera', 'vs.': 'versus',
    'approx.': 'approximately', 'fig.': 'figure', 'cf.': 'compare',
    'incl.': 'including', 'dept.': 'department'
  };

  var SYMBOLS = [
    [/(^|\s)&(?=\s|$)/g, 'and', 'ampersand is read as "and"'],
    [/(^|\s)@(?=\s|$)/g, 'at', 'at sign is read as "at"'],
    [/\s?=\s?/g, ' equals ', 'equals sign'],
    [/(^|\s)~\s?/g, 'about ', 'tilde reads as "about"'],
    [/(^|\s)\*\s?/g, '', 'asterisk can be read as "star"'],
    [/\s?→\s?/g, ' to ', 'arrow'],
    [/\s?©\s?/g, ' copyright ', 'copyright sign'],
    [/\s?®\s?/g, ' ', 'registered sign'],
    [/\s?™\s?/g, ' ', 'trademark sign']
  ];

  // Spans left untouched by the rewrite pass: rewriting inside them would corrupt
  // addresses, links and ambiguous dates the tool only reports.
  var PROTECT = [
    /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    /\b(?:https?:\/\/|www\.)[^\s)>\]]+/gi,
    /`[^`\n]+`/g,
    /\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})\b/g,
    /(?<=^|[\s("'])(?:[A-Za-z]:\\[^\s]+|\/(?:[A-Za-z_][\w.-]*\/)+[\w.-]*)/g
  ];

  // rule: id, sev, cat, re, fix(match, groups) -> replacement string, or null for report-only
  var RULES = [
    { id: 'email', sev: 'high', cat: 'spoken', re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
      msg: 'Email address: engines read these letter by letter or skip them.', fix: null },
    { id: 'url', sev: 'high', cat: 'spoken', re: /\b(?:https?:\/\/|www\.)[^\s)>\]]+/gi,
      msg: 'Link: TTS reads "h t t p s colon slash slash". Say the domain instead or cut it.', fix: null },
    { id: 'code', sev: 'medium', cat: 'spoken', re: /`[^`\n]+`/g,
      msg: 'Code in backticks: symbols and identifiers will be spelled out literally.', fix: null },
    { id: 'path', sev: 'medium', cat: 'spoken',
      re: /(?<=^|[\s("'])(?:[A-Za-z]:\\[^\s]+|\/(?:[A-Za-z_][\w.-]*\/)+[\w.-]*)|\b[\w-]+\.(?:js|ts|py|json|md|txt|pdf|csv|zip|png|jpg|html|css|sh|yml|yaml)\b/g,
      msg: 'File path or filename: slashes, dots and extensions get read aloud.', fix: null },
    { id: 'money-prefix', sev: 'high', cat: 'spoken',
      re: /([$£€¥]|USD|EGP|SAR|AED|GBP|EUR)\s?(\d[\d,]*(?:\.\d+)?)/g,
      msg: 'Currency amount: the symbol may be read as "dollar sign" or dropped.',
      fix: function (m, g) { return moneyWords(g[2], g[1]); } },
    { id: 'money-suffix', sev: 'high', cat: 'spoken',
      re: /(\d[\d,]*(?:\.\d+)?)\s?(USD|EGP|SAR|AED|GBP|EUR)\b/g,
      msg: 'Currency amount: the code is read as letters.',
      fix: function (m, g) { return moneyWords(g[1], g[2]); } },
    { id: 'percent', sev: 'high', cat: 'spoken', re: /(\d[\d,]*(?:\.\d+)?)\s?%/g,
      msg: 'Percent sign is often read as "percent sign" or skipped.',
      fix: function (m, g) { return numberish(g[1]) + ' percent'; } },
    { id: 'time', sev: 'medium', cat: 'spoken', re: /\b(\d{1,2}):(\d{2})\b(?!\s?[-–]\s?\d)/g,
      msg: 'Clock time: the colon can be read as "colon".',
      fix: function (m, g) {
        var h = +g[1], mi = +g[2];
        var head = intWords(h);
        if (mi === 0) return head + ' o\'clock';
        if (mi < 10) return head + ' oh ' + ONES[mi];
        return head + ' ' + under100(mi);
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
      re: /\b(\d[\d,]*(?:\.\d+)?)\s?(km\/h|mph|km|kg|cm|mm|m²|m2|GB|MB|TB|KB|ms|kHz|MHz|GHz|Hz|ml|lb|oz|ft|°C|°F)\b/g,
      msg: 'Unit abbreviation: engines read "km" as letters.',
      fix: function (m, g) {
        var u = UNITS[g[2].toLowerCase()];
        return numberish(g[1]) + (u ? ' ' + u : ' ' + g[2]);
      } },
    { id: 'phone', sev: 'high', cat: 'spoken', re: /\b\d{7,}\b/g,
      msg: 'Long digit run: read as one huge number instead of digit by digit.',
      fix: function (m) { return digitWords(m); } },
    { id: 'year', sev: 'medium', cat: 'spoken', re: /\b(1[89]\d{2}|20\d{2})\b/g,
      msg: 'Year: engines vary between "two thousand twenty six" and "twenty twenty six".',
      fix: function (m) { return yearWords(+m); } },
    { id: 'decimal', sev: 'medium', cat: 'spoken', re: /\b\d+\.\d+\b/g,
      msg: 'Decimal: the point may be dropped or read as "dot".',
      fix: function (m) { return decimalWords(m); } },
    { id: 'longint', sev: 'medium', cat: 'spoken', re: /\b\d{4,}\b/g,
      msg: 'Large number: read as digits or with the wrong grouping.',
      fix: function (m) { return intWords(+m); } },
    { id: 'abbrev', sev: 'medium', cat: 'spoken',
      re: /\b(?:e\.g\.|i\.e\.|etc\.|vs\.|approx\.|fig\.|cf\.|incl\.|dept\.)/gi,
      msg: 'Abbreviation: the period can cause a pause or the letters get spelled out.',
      fix: function (m) { return ABBREV[m.toLowerCase()] || m; } },
    { id: 'acronym', sev: 'low', cat: 'review',
      re: /\b[A-Z]{3,}\b/g,
      msg: 'All-caps word: some engines spell it out, some read it as a word. Check it once.',
      fix: null,
      skip: function (m) {
        return ['OK', 'USA', 'UK', 'EU', 'AI', 'PDF', 'CSV', 'URL', 'API', 'ID', 'TV', 'GPS',
          'CEO', 'DNA', 'HTML', 'CSS', 'SQL', 'HTTP', 'HTTPS', 'NASA', 'FAQ', 'SMS', 'USB',
          'RAM', 'CPU', 'GPU', 'FAQ', 'DIY', 'ASAP', 'PDF'].indexOf(m) > -1;
      } },
    { id: 'emoji', sev: 'medium', cat: 'spoken',
      re: /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu,
      msg: 'Emoji: many engines say the emoji name out loud, others pause.',
      fix: null },
    { id: 'hashtag', sev: 'medium', cat: 'spoken', re: /(^|\s)#[\w\u0600-\u06FF]+/g,
      msg: 'Hashtag: read as "hash" plus the tag, and underscores are spoken.',
      fix: null },
    { id: 'mention', sev: 'medium', cat: 'spoken', re: /(^|\s)@[A-Za-z0-9_.]+/g,
      msg: 'Handle or mention: read as "at" plus the name.',
      fix: null },
    { id: 'arabic-indic-digits', sev: 'high', cat: 'spoken',
      re: /[\u0660-\u0669\u06F0-\u06F9]+(?:[.,][\u0660-\u0669\u06F0-\u06F9]+)?/g,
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

  function western(s) {
    return s.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); });
  }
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

  function scan(text, opts) {
    opts = opts || {};
    var wpm = opts.wpm || 150;
    var maxLine = opts.maxLineSeconds || 0;
    text = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
    var starts = lineStarts(text);
    var findings = [], claimed = [];

    function overlaps(s, e) {
      for (var i = 0; i < claimed.length; i++) {
        if (s < claimed[i][1] && e > claimed[i][0]) return true;
      }
      return false;
    }

    RULES.forEach(function (rule) {
      var re = new RegExp(rule.re.source, rule.re.flags.indexOf('g') > -1 ? rule.re.flags : rule.re.flags + 'g');
      var m;
      while ((m = re.exec(text)) !== null) {
        if (m[0] === '') { re.lastIndex++; continue; }
        var raw = m[0];
        if (rule.skip && rule.skip(raw)) continue;
        var start = m.index, end = m.index + raw.length;
        if (overlaps(start, end)) continue;
        claimed.push([start, end]);
        var pos = position(starts, start);
        var suggestion = null;
        if (rule.fix) {
          try {
            suggestion = String(rule.fix(raw, m) || '').replace(/\s+/g, ' ').trim();
          } catch (e) { suggestion = null; }
        }
        findings.push({
          rule: rule.id, severity: rule.sev, category: rule.cat, message: rule.msg,
          line: pos.line, col: pos.col, start: start, end: end,
          raw: raw.length > 60 ? raw.slice(0, 57) + '...' : raw,
          suggestion: suggestion && suggestion !== raw ? suggestion : null
        });
      }
    });

    findings.sort(function (a, b) { return a.start - b.start; });

    var spoken = text, guards = [];
    PROTECT.forEach(function (re) {
      spoken = spoken.replace(re, function (m) {
        guards.push(m);
        return '\u0001' + String.fromCharCode(0xE000 + guards.length - 1) + '\u0001';
      });
    });
    RULES.forEach(function (rule) {
      if (!rule.fix) return;
      var re = new RegExp(rule.re.source, rule.re.flags.indexOf('g') > -1 ? rule.re.flags : rule.re.flags + 'g');
      spoken = spoken.replace(re, function () {
        var args = Array.prototype.slice.call(arguments);
        var match = args.slice(0, -2);
        try {
          return rule.fix(match[0], match);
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

    return {
      findings: findings,
      spoken: spoken,
      counts: counts,
      stats: {
        words: totalWords,
        characters: text.length,
        lines: lines.length,
        seconds: +(totalWords / wpm * 60).toFixed(1),
        wpm: wpm,
        overBudget: perLine.filter(function (l) { return l.over; })
      },
      perLine: perLine
    };
  }

  return { scan: scan, version: '1.0.0',
    _words: { intWords: intWords, yearWords: yearWords, ordinalWords: ordinalWords,
      decimalWords: decimalWords, moneyWords: moneyWords, digitWords: digitWords } };
});
