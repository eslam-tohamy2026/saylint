#!/usr/bin/env node
'use strict';
var fs = require('fs');
var path = require('path');
var SayLint = require('./saylint.js');

var args = process.argv.slice(2);
var opts = { wpm: 150, maxLineSeconds: 0, maxSentenceWords: 25, json: false, out: null,
  ssml: null, lexicon: null, failOn: null, file: null };
for (var i = 0; i < args.length; i++) {
  var a = args[i];
  if (a === '--json') opts.json = true;
  else if (a === '--wpm') opts.wpm = parseInt(args[++i], 10);
  else if (a === '--max-line-seconds') opts.maxLineSeconds = parseFloat(args[++i]);
  else if (a === '--max-sentence-words') opts.maxSentenceWords = parseInt(args[++i], 10);
  else if (a === '--out') opts.out = args[++i];
  else if (a === '--ssml') opts.ssml = args[++i];
  else if (a === '--lexicon') opts.lexicon = args[++i];
  else if (a === '--fail-on') opts.failOn = (args[++i] || '').toLowerCase();
  else if (a === '-v' || a === '--version') { console.log('saylint ' + SayLint.version); process.exit(0); }
  else if (a === '-h' || a === '--help') { usage(); process.exit(0); }
  else if (a.indexOf('-') === 0) { console.error('unknown option: ' + a); usage(); process.exit(2); }
  else if (!opts.file) opts.file = a;
  else { console.error('unexpected argument: ' + a); usage(); process.exit(2); }
}

function usage() {
  console.log([
    'saylint ' + SayLint.version + ' — check a script for how a text-to-speech engine will read it',
    '',
    'Usage: saylint [file] [options]',
    '',
    '  file                     script to check; omit or use - to read stdin',
    '  --wpm N                  speaking pace in words per minute (default 150, 30-400)',
    '  --max-line-seconds N     report lines longer than N seconds of speech',
    '  --max-sentence-words N   flag sentences longer than N words (default 25, 0 disables)',
    '  --json                   machine-readable output (includes the spoken version)',
    '  --out FILE               write the spoken version to FILE',
    '  --ssml FILE              write an SSML version to FILE (Polly, Google, Azure)',
    '  --lexicon FILE           JSON file of words to respell: {"Kubernetes": "koo-ber-NET-eez"}',
    '  --fail-on high|medium|low  exit 1 when a finding at that level exists',
    '  -v, --version            print the version',
    '',
    'Exit codes: 0 clean or below threshold, 1 threshold reached, 2 bad usage.'
  ].join('\n'));
}

function failUsage(msg) {
  console.error(msg);
  usage();
  process.exit(2);
}
if (!(opts.wpm >= 30 && opts.wpm <= 400)) failUsage('--wpm must be between 30 and 400.');
if (opts.maxLineSeconds != null && (isNaN(opts.maxLineSeconds) || opts.maxLineSeconds < 0))
  failUsage('--max-line-seconds must be 0 or more.');
if (opts.maxSentenceWords != null && (isNaN(opts.maxSentenceWords) || opts.maxSentenceWords < 0))
  failUsage('--max-sentence-words must be 0 or more.');
if (opts.failOn && ['high', 'medium', 'low'].indexOf(opts.failOn) === -1)
  failUsage('--fail-on must be high, medium or low.');

var lexicon = null;
if (opts.lexicon) {
  try {
    lexicon = JSON.parse(fs.readFileSync(opts.lexicon, 'utf8'));
    if (!lexicon || typeof lexicon !== 'object' || Array.isArray(lexicon))
      throw new Error('the lexicon must be a JSON object of word to respelling');
  } catch (e) { console.error('cannot read lexicon ' + opts.lexicon + ': ' + e.message); process.exit(2); }
}

var text;
if (!opts.file || opts.file === '-') text = fs.readFileSync(0, 'utf8');
else {
  try { text = fs.readFileSync(opts.file, 'utf8'); }
  catch (e) { console.error('cannot read ' + opts.file + ': ' + e.message); process.exit(2); }
}

var result = SayLint.scan(text, { wpm: opts.wpm, maxLineSeconds: opts.maxLineSeconds,
  maxSentenceWords: opts.maxSentenceWords || 0, lexicon: lexicon });
var name = opts.file && opts.file !== '-' ? opts.file : '<stdin>';

function writeOut(file, content, label) {
  try { fs.writeFileSync(file, content, 'utf8'); }
  catch (e) { console.error('cannot write ' + label + ' to ' + file + ': ' + e.message); process.exit(2); }
  if (!opts.json) console.log(label + ' written to ' + path.resolve(file));
}

if (opts.out) writeOut(opts.out, result.spoken, 'spoken version');
if (opts.ssml) writeOut(opts.ssml, SayLint.toSSML(text, { wpm: opts.wpm, lexicon: lexicon }), 'SSML version');

if (opts.json) {
  console.log(JSON.stringify({
    file: name, findings: result.findings, counts: result.counts, stats: result.stats,
    spoken: result.spoken, changes: result.changes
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
  console.log(result.stats.sentences.count + ' sentences, longest ' +
    result.stats.sentences.longestWords + ' words' +
    (result.stats.language !== 'unknown' ? ', language: ' + result.stats.language : '') + '.');
}

var rank = { low: 1, medium: 2, high: 3 };
if (opts.failOn && rank[opts.failOn]) {
  var limit = rank[opts.failOn];
  var hit = result.findings.some(function (f) { return rank[f.severity] >= limit; });
  process.exit(hit ? 1 : 0);
}
process.exit(0);
