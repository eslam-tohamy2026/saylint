/* saylint page: thin UI over SayLint.scan(). No network, no storage. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var script = $('script'), spokenEl = $('spoken'), findingsEl = $('findings');
  var statsEl = $('stats'), pacingEl = $('pacing'), pacingList = $('pacinglist'), legend = $('legend');
  var wpmEl = $('wpm'), maxEl = $('maxline'), maxSentEl = $('maxsent');
  var lexEl = $('lexicon'), ssmlEl = $('ssml');
  var last = null, timer = null, filter = 'all';

  var SAMPLE = [
    'Magamarat al-Dinosaurat: an Arabic activity book for kids.',
    '',
    'It has 82 printable pages for ages 3 to 8, and costs $4.99 today, 50% off.',
    'We shipped 12,000 copies since 2024-03-01, and 3/4/2026 was our best day.',
    'Orders arrive in 5-7 days. Call 01012345678 or write to hello@example.com.',
    'Read the README.md before you print, e.g. at 9:30 every morning.',
    'Version 2.3.1 lands on Nov 22, 2026. I read the draft and will read it again.',
    'Meet Dr. Patel at 9:30am, or call 010-1234-5678.',
    '',
    'فيديو مغامرات الديناصورات فيه ٧ مقاطع، وكل مقطع ٢٥ ثانية تقريبًا.',
    'السعر ٥٠ جنيه بس، والتوصيل في ٣ أيام.'
  ].join('\n');

  function fmtTime(sec) {
    if (sec < 60) return sec.toFixed(1) + 's';
    var m = Math.floor(sec / 60), s = Math.round(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function chip(n, label, cls) {
    var d = document.createElement('div');
    d.className = 'chip' + (cls ? ' ' + cls : '');
    var a = document.createElement('div'); a.className = 'n'; a.textContent = n;
    var b = document.createElement('div'); b.className = 'l'; b.textContent = label;
    d.appendChild(a); d.appendChild(b);
    return d;
  }
  function findingNode(f) {
    var li = document.createElement('li');
    li.className = 'finding ' + f.severity;
    var main = document.createElement('div'); main.className = 'fmain';
    var head = document.createElement('div'); head.className = 'fhead';
    var tok = document.createElement('code'); tok.className = 'tok'; tok.textContent = f.raw;
    var pos = document.createElement('span'); pos.className = 'pos';
    pos.textContent = 'line ' + f.line + ':' + f.col;
    head.appendChild(tok); head.appendChild(pos);
    var msg = document.createElement('p'); msg.className = 'msg'; msg.textContent = f.message;
    main.appendChild(head); main.appendChild(msg);
    if (f.suggestion) {
      var fix = document.createElement('p'); fix.className = 'fix'; fix.textContent = f.suggestion;
      main.appendChild(fix);
    }
    li.appendChild(main);
    return li;
  }

  function parseLexicon() {
    var out = {};
    lexEl.value.split('\n').forEach(function (line) {
      var parts = line.split(/\s*[=>]\s*/);
      if (parts.length >= 2 && parts[0].trim() && parts[1].trim()) out[parts[0].trim()] = parts.slice(1).join(' ').trim();
    });
    return out;
  }

  function render() {
    var text = script.value;
    var result = SayLint.scan(text, {
      wpm: parseInt(wpmEl.value, 10) || 150,
      maxLineSeconds: parseInt(maxEl.value, 10) || 0,
      maxSentenceWords: parseInt(maxSentEl.value, 10) || 0,
      lexicon: parseLexicon()
    });
    last = result;

    statsEl.textContent = '';
    statsEl.appendChild(chip(result.stats.words, 'words'));
    statsEl.appendChild(chip(fmtTime(result.stats.seconds), 'read time'));
    statsEl.appendChild(chip(result.stats.sentences.count, 'sentences'));
    if (result.stats.language !== 'unknown') statsEl.appendChild(chip(result.stats.language, 'language'));
    statsEl.appendChild(chip(result.counts.high, 'must fix', 'high'));
    statsEl.appendChild(chip(result.counts.medium, 'likely odd', 'med'));
    statsEl.appendChild(chip(result.counts.low, 'style', 'low'));

    var counts = { all: result.findings.length, high: result.counts.high,
      medium: result.counts.medium, low: result.counts.low };
    var labels = { all: 'All', high: 'Must fix', medium: 'Likely odd', low: 'Style' };
    document.querySelectorAll('#filters .fbtn').forEach(function (b) {
      var k = b.getAttribute('data-filter');
      b.textContent = labels[k] + ' (' + counts[k] + ')';
      b.classList.toggle('on', filter === k);
    });

    findingsEl.textContent = '';
    var shown = result.findings.filter(function (f) { return filter === 'all' || f.severity === filter; });
    if (!text.trim()) {
      var empty = document.createElement('li');
      empty.className = 'empty';
      var big = document.createElement('div'); big.className = 'big'; big.textContent = '🎙';
      var p = document.createElement('div'); p.textContent = 'Paste a script to hear it checked.';
      empty.appendChild(big); empty.appendChild(p);
      findingsEl.appendChild(empty);
    } else if (!result.findings.length) {
      var clean = document.createElement('li');
      clean.className = 'empty';
      var b2 = document.createElement('div'); b2.className = 'big'; b2.textContent = '✓';
      var p2 = document.createElement('div'); p2.textContent = 'Nothing to fix. This reads clean.';
      clean.appendChild(b2); clean.appendChild(p2);
      findingsEl.appendChild(clean);
    } else if (!shown.length) {
      var none = document.createElement('li');
      none.className = 'empty';
      var p3 = document.createElement('div'); p3.textContent = 'Nothing at this level. Try another filter.';
      none.appendChild(p3);
      findingsEl.appendChild(none);
    } else {
      shown.forEach(function (f) { findingsEl.appendChild(findingNode(f)); });
    }

    spokenEl.value = text.trim() ? result.spoken : '';
    ssmlEl.value = text.trim() ? SayLint.toSSML(text, {
      wpm: parseInt(wpmEl.value, 10) || 150, lexicon: parseLexicon()
    }) : '';
    var over = result.stats.overBudget;
    pacingEl.hidden = !over.length;
    pacingList.textContent = '';
    over.forEach(function (l) {
      var li = document.createElement('li');
      li.textContent = 'line ' + l.line + ' — ' + l.seconds.toFixed(1) + 's  ' + (l.text.length > 54 ? l.text.slice(0, 51) + '…' : l.text);
      pacingList.appendChild(li);
    });

    legend.textContent = text.trim()
      ? result.findings.length + ' items · ' + (result.findings.length - result.counts.low) + ' worth changing before you record.'
      : 'Checks numbers, money, units, times, dates, symbols, abbreviations, acronyms, emoji, Arabic-Indic digits and pacing.';
  }

  function schedule() { clearTimeout(timer); timer = setTimeout(render, 180); }

  function copy(text, btn) {
    var done = function () {
      var old = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = old; }, 1200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(text, done); });
    } else fallback(text, done);
  }
  function fallback(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    document.body.removeChild(ta);
  }
  function report() {
    if (!last) return '';
    var lines = ['# saylint report', '', last.findings.length + ' items, ' + last.stats.words + ' words, about ' + fmtTime(last.stats.seconds) + ' at ' + last.stats.wpm + ' wpm.', ''];
    last.findings.forEach(function (f) {
      lines.push('- **' + f.severity + '** line ' + f.line + ':' + f.col + ' `' + f.raw + '` — ' + f.message + (f.suggestion ? ' → `' + f.suggestion + '`' : ''));
    });
    return lines.join('\n');
  }

  script.addEventListener('input', schedule);
  wpmEl.addEventListener('input', schedule);
  maxEl.addEventListener('input', schedule);
  maxSentEl.addEventListener('input', schedule);
  lexEl.addEventListener('input', schedule);
  document.querySelectorAll('#filters .fbtn').forEach(function (b) {
    b.addEventListener('click', function () { filter = b.getAttribute('data-filter'); render(); });
  });
  $('load-sample').addEventListener('click', function () { script.value = SAMPLE; render(); script.focus(); });
  $('clear').addEventListener('click', function () { script.value = ''; render(); script.focus(); });
  $('copy').addEventListener('click', function () { copy(spokenEl.value, this); });
  $('copy-ssml').addEventListener('click', function () { copy(ssmlEl.value, this); });
  $('report').addEventListener('click', function () { copy(report(), this); });
  $('report-dl').addEventListener('click', function () {
    var blob = new Blob([report()], { type: 'text/markdown;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'saylint-report.md';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); document.body.removeChild(a); }, 0);
  });
  $('download').addEventListener('click', function () {
    var blob = new Blob([spokenEl.value], { type: 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'spoken-script.txt';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); document.body.removeChild(a); }, 0);
  });
  script.addEventListener('dragover', function (e) { e.preventDefault(); });
  script.addEventListener('drop', function (e) {
    e.preventDefault();
    var f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () { script.value = String(r.result || ''); render(); };
    r.readAsText(f);
  });

  if (location.hash === '#demo' || location.hash === '#sample') script.value = SAMPLE;
  render();
  window.scrollTo(0, 0);
})();
