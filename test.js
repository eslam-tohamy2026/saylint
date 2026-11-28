'use strict';
var S = require('./saylint.js');
var pass = 0, fail = 0;

function ok(name, cond, extra) {
  if (cond) { pass++; console.log('ok   ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? '  <- ' + JSON.stringify(extra) : '')); }
}
function rules(text) { return S.scan(text).findings.map(function (f) { return f.rule; }); }
function spoken(text) { return S.scan(text).spoken; }
function find(text, rule) {
  return S.scan(text).findings.filter(function (f) { return f.rule === rule; })[0];
}

// --- no false positives on plain prose
ok('plain text is clean', rules('Nothing to fix here, just a plain sentence.').length === 0, rules('Nothing to fix here, just a plain sentence.'));
ok('small counts are left alone', rules('I have 3 apples and 2 pears.').length === 0, rules('I have 3 apples and 2 pears.'));
ok('plain Arabic is clean', rules('ده كتاب عربي للأطفال.').length === 0, rules('ده كتاب عربي للأطفال.'));

// --- numbers
ok('thousands become words', spoken('We shipped 12,000 units.') === 'We shipped twelve thousand units.', spoken('We shipped 12,000 units.'));
ok('long number becomes words', spoken('Order 481516.') === 'Order four hundred eighty-one thousand five hundred sixteen.', spoken('Order 481516.'));
ok('decimal becomes words', spoken('It grew 3.5 times.') === 'It grew three point five times.', spoken('It grew 3.5 times.'));
ok('year 1998', spoken('Back in 1998 we started.') === 'Back in nineteen ninety-eight we started.', spoken('Back in 1998 we started.'));
ok('year 2005', spoken('Since 2005 it worked.') === 'Since two thousand five it worked.', spoken('Since 2005 it worked.'));
ok('year 2026', spoken('In 2026 we ship.') === 'In twenty twenty-six we ship.', spoken('In 2026 we ship.'));
ok('ordinal 3rd', spoken('The 3rd try.') === 'The third try.', spoken('The 3rd try.'));
ok('ordinal 22nd', spoken('On the 22nd day.') === 'On the twenty-second day.', spoken('On the 22nd day.'));
ok('range becomes to', spoken('Take 10-20 minutes.') === 'Take ten to twenty minutes.', spoken('Take 10-20 minutes.'));

// --- money, percent, units, time
ok('money prefix', spoken('It costs $5.') === 'It costs five dollars.', spoken('It costs $5.'));
ok('money with cents', spoken('Only $9.99 today.') === 'Only nine dollars and ninety-nine cents today.', spoken('Only $9.99 today.'));
ok('money suffix EGP', spoken('That is 50 EGP.') === 'That is fifty Egyptian pounds.', spoken('That is 50 EGP.'));
ok('percent', spoken('Up 25% this year.') === 'Up twenty-five percent this year.', spoken('Up 25% this year.'));
ok('unit km', spoken('Run 5km today.') === 'Run five kilometres today.', spoken('Run 5km today.'));
ok('unit temperature', spoken('Heat to 200°C.') === 'Heat to two hundred degrees Celsius.', spoken('Heat to 200°C.'));
ok('time with minutes', spoken('Meet at 9:30.') === 'Meet at nine thirty.', spoken('Meet at 9:30.'));
ok('time on the hour', spoken('Starts at 9:00.') === 'Starts at nine o\'clock.', spoken('Starts at 9:00.'));
ok('time with leading zero minutes', spoken('Call at 7:05.') === 'Call at seven oh five.', spoken('Call at 7:05.'));

// --- dates
ok('iso date written out', spoken('Due 2026-11-28.') === 'Due November twenty-eighth, twenty twenty-six.', spoken('Due 2026-11-28.'));
var amb = find('Due 3/4/2026 sharp.', 'ambiguous-date');
ok('ambiguous date is flagged', !!amb && amb.severity === 'high', amb);
ok('ambiguous date is not rewritten', spoken('Due 3/4/2026 sharp.') === 'Due 3/4/2026 sharp.', spoken('Due 3/4/2026 sharp.'));
ok('date is not mistaken for a path', rules('Due 3/4/2026 sharp.').indexOf('path') === -1, rules('Due 3/4/2026 sharp.'));

// --- things only reported, never rewritten
var mail = find('Write to a.b@example.com now.', 'email');
ok('email is flagged', !!mail && mail.severity === 'high', mail);
ok('email is left intact', spoken('Write to a.b@example.com now.') === 'Write to a.b@example.com now.', spoken('Write to a.b@example.com now.'));
ok('url is flagged', rules('See https://example.com/a?b=1 for more.').indexOf('url') > -1, rules('See https://example.com/a?b=1 for more.'));
ok('code span is flagged', rules('Run `npm i -g x` first.').indexOf('code') > -1);
ok('path is flagged', rules('Open /usr/local/bin today.').indexOf('path') > -1);
ok('filename is flagged', rules('Edit package.json now.').indexOf('path') > -1);

// --- phone and digit runs
ok('long digit run is spelled out', spoken('Call 01012345678 today.') === 'Call zero one zero one two three four five six seven eight today.', spoken('Call 01012345678 today.'));

// --- abbreviations and symbols
ok('abbreviation expands', spoken('Bring pens, paper, etc. today.') === 'Bring pens, paper, et cetera today.', spoken('Bring pens, paper, etc. today.'));
ok('and/or is fixed', spoken('Yes and/or no.') === 'Yes and or no.', spoken('Yes and/or no.'));

// --- acronyms
ok('known acronym is not flagged', rules('Export a PDF file.').indexOf('acronym') === -1, rules('Export a PDF file.'));
ok('unknown acronym is flagged low', (find('The QXZ team met.', 'acronym') || {}).severity === 'low');

// --- social text
ok('hashtag is flagged', rules('Follow #ArabicKids today.').indexOf('hashtag') > -1);
ok('mention is flagged', rules('Ask @dija171 about it.').indexOf('mention') > -1);
ok('emoji is flagged', rules('Great job \uD83C\uDF89 done.').indexOf('emoji') > -1);

// --- Arabic
ok('arabic-indic digits are reported, not rewritten', spoken('عندي ٥ كتب.') === 'عندي ٥ كتب.', spoken('عندي ٥ كتب.'));
ok('arabic digit finding is high', (find('عندي ٥ كتب.', 'arabic-indic-digits') || {}).severity === 'high');
ok('tatweel is removed', spoken('جميـل جدا') === 'جميل جدا', spoken('جميـل جدا'));
ok('invisible character is removed', spoken('abc\u200Bdef') === 'abcdef', spoken('abc\u200Bdef'));
ok('latin inside arabic word is flagged', rules('افتح الbook دلوقتي').indexOf('arabic-latin-mix') > -1, rules('افتح الbook دلوقتي'));

// --- formatting
ok('double space collapses', spoken('one  two') === 'one two', spoken('one  two'));
ok('space before comma removed', spoken('yes , no') === 'yes, no', spoken('yes , no'));

// --- positions, stats, pacing
var pos = find('Line one is fine.\nPay $5 now.', 'money-prefix');
ok('line and column are reported', pos && pos.line === 2 && pos.col === 5, pos);
var st = S.scan('one two three four five', { wpm: 60 }).stats;
ok('words are counted', st.words === 5, st);
ok('seconds follow wpm', st.seconds === 5, st);
var paced = S.scan('word '.repeat(30) + '\nshort line', { wpm: 120, maxLineSeconds: 5 });
ok('over-budget line is reported', paced.stats.overBudget.length === 1 && paced.stats.overBudget[0].line === 1, paced.stats.overBudget);

// --- round trip: the spoken version should not leave high-severity number problems behind
var round = S.scan(spoken('It costs $1,200.50, up 25% since 1998-05-02 at 9:30.'));
var leftHigh = round.findings.filter(function (f) { return f.severity === 'high' && f.rule !== 'ambiguous-date'; });
ok('spoken version rescans clean of high findings', leftHigh.length === 0, leftHigh);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
