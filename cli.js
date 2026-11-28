#!/usr/bin/env node
'use strict';
var fs = require('fs');
var path = require('path');
var SayLint = require('./saylint.js');

var args = process.argv.slice(2);
var opts = { wpm: 150, maxLineSeconds: 0, json: false, out: null, failOn: null, file: null };
for (var i = 0; i < args.length; i++) {
  var a = args[i];
  if (a === '--json') opts.json = true;
  else if (a === '--wpm') opts.wpm = parseInt(args[++i], 10) || 150;
  else if (a === '--max-line-seconds') opts.maxLineSeconds = parseFloat(args[++i]) || 0;
  else if (a === '--out') opts.out = args[++i];
  else if (a === '--fail-on') opts.failOn = (args[++i] || '').toLowerCase();
  else if (a === '-h' || a === '--help') { usage(); process.exit(0); }
  else if (a.indexOf('-') === 0) { console.error('unknown option: ' + a); usage(); process.exit(2); }
  else opts.file = a;
}

function usage() {
  console.log([
    'saylint — check a script for how a text-to-speech engine will read it',
    '',
    'Usage: saylint [file] [options]',
    '',
    '  file                     script to check; omit or use - to read stdin',
    '  --wpm N                  speaking pace in words per minute (default 150)',
    '  --max-line-seconds N     report lines longer than N seconds of speech',
    '  --json                   machine-readable output',
    '  --out FILE               write the spoken version to FILE',
    '  --fail-on high|medium|low  exit 1 when a finding at that level exists',
    '',
    'Exit codes: 0 clean or below threshold, 1 threshold reached, 2 bad usage.'
  ].join('\n'));
}

var text;
if (!opts.file || opts.file === '-') text = fs.readFileSync(0, 'utf8');
else {
  try { text = fs.readFileSync(opts.file, 'utf8'); }
  catch (e) { console.error('cannot read ' + opts.file + ': ' + e.message); process.exit(2); }
}

var result = SayLint.scan(text, { wpm: opts.wpm, maxLineSeconds: opts.maxLineSeconds });
var name = opts.file && opts.file !== '-' ? opts.file : '<stdin>';

if (opts.out) {
  fs.writeFileSync(opts.out, result.spoken, 'utf8');
  if (!opts.json) console.log('spoken version written to ' + path.resolve(opts.out));
}

if (opts.json) {
  console.log(JSON.stringify({
    file: name, findings: result.findings, counts: result.counts, stats: result.stats
  }, null, 2));
} else {
  result.findings.forEach(function (f) {
    var line = name + ':' + f.line + ':' + f.col + '  ' + f.severity.toUpperCase().padEnd(6) + ' ' + f.raw;
    if (f.suggestion) line += '  -> ' + f.suggestion;
    console.log(line);
    console.log('        ' + f.message);
  });
  if (result.findings.length) console.log('');
  console.log('Scanned ' + result.stats.words + ' words, about ' + result.stats.seconds.toFixed(1) +
    's at ' + result.stats.wpm + ' wpm: ' + result.counts.high + ' must fix, ' +
    result.counts.medium + ' likely odd, ' + result.counts.low + ' style.');
}

var rank = { low: 1, medium: 2, high: 3 };
if (opts.failOn && rank[opts.failOn]) {
  var limit = rank[opts.failOn];
  var hit = result.findings.some(function (f) { return rank[f.severity] >= limit; });
  process.exit(hit ? 1 : 0);
}
process.exit(0);
