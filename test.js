'use strict';
var S = require('./saylint.js');
var pass = 0, fail = 0;

function ok(name, cond, extra) {
  if (cond) { pass++; console.log('ok   ' + name); }
  else { fail++; console.log('FAIL ' + name + (extra ? '  <- ' + JSON.stringify(extra) : '')); }
}
function rules(text, opts) { return S.scan(text, opts).findings.map(function (f) { return f.rule; }); }
function spoken(text, opts) { return S.scan(text, opts).spoken; }
function find(text, rule, opts) {
  return S.scan(text, opts).findings.filter(function (f) { return f.rule === rule; })[0];
}

// --- no false positives on plain prose
ok('plain text is clean', rules('Nothing to fix here, just a plain sentence.').length === 0, rules('Nothing to fix here, just a plain sentence.'));
ok('small counts are left alone', rules('I have 3 apples and 2 pears.').length === 0, rules('I have 3 apples and 2 pears.'));
ok('plain Arabic is clean', rules('ده كتاب عربي للأطفال.').length === 0, rules('ده كتاب عربي للأطفال.'));
ok('twenty-one is not a repeated word', rules('twenty twenty-one twenty-two.').indexOf('repeated-word') === -1);

// --- numbers
ok('thousands become words', spoken('We shipped 12,000 units.') === 'We shipped twelve thousand units.', spoken('We shipped 12,000 units.'));
ok('trillion works', spoken('It costs $1,000,000,000,000.') === 'It costs one trillion dollars.', spoken('It costs $1,000,000,000,000.'));
ok('long number becomes words', spoken('Order 481516.') === 'Order four hundred eighty-one thousand five hundred sixteen.', spoken('Order 481516.'));
ok('decimal becomes words', spoken('It grew 3.5 times.') === 'It grew three point five times.', spoken('It grew 3.5 times.'));
ok('year 1998', spoken('Back in 1998 we started.') === 'Back in nineteen ninety-eight we started.', spoken('Back in 1998 we started.'));
ok('year 2005', spoken('Since 2005 it worked.') === 'Since two thousand five it worked.', spoken('Since 2005 it worked.'));
ok('year 2026', spoken('In 2026 we ship.') === 'In twenty twenty-six we ship.', spoken('In 2026 we ship.'));
ok('year 2100', spoken('In 2100 we land.') === 'In twenty-one hundred we land.', spoken('In 2100 we land.'));
ok('year 2105', spoken('In 2105 we land.') === 'In twenty-one oh five we land.', spoken('In 2105 we land.'));
ok('decimal that looks like a year', spoken('The value is 1998.5.') === 'The value is one thousand nine hundred ninety-eight point five.', spoken('The value is 1998.5.'));
ok('ordinal 3rd', spoken('The 3rd try.') === 'The third try.', spoken('The 3rd try.'));
ok('ordinal 22nd', spoken('On the 22nd day.') === 'On the twenty-second day.', spoken('On the 22nd day.'));
ok('range becomes to', spoken('Take 10-20 minutes.') === 'Take ten to twenty minutes.', spoken('Take 10-20 minutes.'));
ok('fraction one half', spoken('Add 1/2 cup.') === 'Add one half cup.', spoken('Add 1/2 cup.'));
ok('fraction three quarters', spoken('Fill it 3/4 full.') === 'Fill it three quarters full.', spoken('Fill it 3/4 full.'));
ok('fraction two thirds', spoken('Use 2/3 of it.') === 'Use two thirds of it.', spoken('Use 2/3 of it.'));
ok('multiplier', spoken('It grew 1.5x this year.') === 'It grew one point five times this year.', spoken('It grew 1.5x this year.'));
ok('version number', spoken('Version v2.3.1 is out.') === 'Version two point three point one is out.', spoken('Version v2.3.1 is out.'));
ok('IP address is not a version', spoken('See 192.168.1.1 now.') === 'See 192.168.1.1 now.', spoken('See 192.168.1.1 now.'));
ok('IP address is flagged', rules('See 192.168.1.1 now.').indexOf('ip-address') > -1);

// --- money, percent, units, time
ok('money prefix', spoken('It costs $5.') === 'It costs five dollars.', spoken('It costs $5.'));
ok('money with cents', spoken('Only $9.99 today.') === 'Only nine dollars and ninety-nine cents today.', spoken('Only $9.99 today.'));
ok('money suffix EGP', spoken('That is 50 EGP.') === 'That is fifty Egyptian pounds.', spoken('That is 50 EGP.'));
ok('money suffix symbol', spoken('That is 5€ today.') === 'That is five euros today.', spoken('That is 5€ today.'));
ok('money rupee symbol', spoken('That is 10 ₹ today.') === 'That is ten rupees today.', spoken('That is 10 ₹ today.'));
ok('percent', spoken('Up 25% this year.') === 'Up twenty-five percent this year.', spoken('Up 25% this year.'));
ok('unit km', spoken('Run 5km today.') === 'Run five kilometres today.', spoken('Run 5km today.'));
ok('unit temperature', spoken('Heat to 200°C.') === 'Heat to two hundred degrees Celsius.', spoken('Heat to 200°C.'));
ok('unit metres and inches', spoken('It is 5m long and 10in wide.') === 'It is five metres long and ten inches wide.', spoken('It is 5m long and 10in wide.'));
ok('unit seconds and kilowatts', spoken('Wait 3sec at 2kW.') === 'Wait three seconds at two kilowatts.', spoken('Wait 3sec at 2kW.'));
ok('unit square metres', spoken('A 5m² room.') === 'A five square metres room.', spoken('A 5m² room.'));
ok('time with minutes', spoken('Meet at 9:30.') === 'Meet at nine thirty.', spoken('Meet at 9:30.'));
ok('time on the hour', spoken('Starts at 9:00.') === 'Starts at nine o\'clock.', spoken('Starts at 9:00.'));
ok('time with leading zero minutes', spoken('Call at 7:05.') === 'Call at seven oh five.', spoken('Call at 7:05.'));
ok('time with pm', spoken('Call at 9:30pm.') === 'Call at nine thirty p m.', spoken('Call at 9:30pm.'));
ok('time with spaced AM', spoken('Meet at 9:30 AM.') === 'Meet at nine thirty a m.', spoken('Meet at 9:30 AM.'));
ok('24-hour time becomes 12-hour', spoken('Meet at 14:00.') === 'Meet at two p m.', spoken('Meet at 14:00.'));
ok('midnight time', spoken('Meet at 0:30.') === 'Meet at twelve thirty a m.', spoken('Meet at 0:30.'));
ok('time range', spoken('Open 9:30-10:30 daily.') === 'Open nine thirty to ten thirty daily.', spoken('Open 9:30-10:30 daily.'));
ok('time range with am', spoken('Open 9:30-10:30am daily.') === 'Open nine thirty a m to ten thirty a m daily.', spoken('Open 9:30-10:30am daily.'));
ok('invalid time is left alone', spoken('At 24:00 sharp.') === 'At 24:00 sharp.', spoken('At 24:00 sharp.'));

// --- dates
ok('iso date written out', spoken('Due 2026-11-28.') === 'Due November twenty-eighth, twenty twenty-six.', spoken('Due 2026-11-28.'));
ok('month-name date US', spoken('Due Nov 22, 2026.') === 'Due November twenty-second, twenty twenty-six.', spoken('Due Nov 22, 2026.'));
ok('month-name date EU', spoken('Due 22 November 2026.') === 'Due the twenty-second of November, twenty twenty-six.', spoken('Due 22 November 2026.'));
ok('month-name date without year', spoken('Due 5 May.') === 'Due the fifth of May.', spoken('Due 5 May.'));
var amb = find('Due 3/4/2026 sharp.', 'ambiguous-date');
ok('ambiguous date is flagged', !!amb && amb.severity === 'high', amb);
ok('ambiguous date is not rewritten', spoken('Due 3/4/2026 sharp.') === 'Due 3/4/2026 sharp.', spoken('Due 3/4/2026 sharp.'));
ok('date is not mistaken for a path', rules('Due 3/4/2026 sharp.').indexOf('path') === -1, rules('Due 3/4/2026 sharp.'));
ok('fraction is not mistaken for a date', rules('Add 1/2 cup.').indexOf('ambiguous-date') === -1);

// --- things only reported, never rewritten
var mail = find('Write to a.b@example.com now.', 'email');
ok('email is flagged', !!mail && mail.severity === 'high', mail);
ok('email is left intact', spoken('Write to a.b@example.com now.') === 'Write to a.b@example.com now.', spoken('Write to a.b@example.com now.'));
ok('url raw has no trailing period', (find('See https://example.com/a?b=1.', 'url') || {}).raw === 'https://example.com/a?b=1');
ok('url is flagged', rules('See https://example.com/a?b=1 for more.').indexOf('url') > -1, rules('See https://example.com/a?b=1 for more.'));
ok('code span is flagged', rules('Run `npm i -g x` first.').indexOf('code') > -1);
ok('path is flagged', rules('Open /usr/local/bin today.').indexOf('path') > -1);
ok('filename is flagged', rules('Edit package.json now.').indexOf('path') > -1);
ok('path raw has no leading space', (find('Open /usr/local/bin today.', 'path') || {}).raw === '/usr/local/bin');

// --- phone and digit runs
ok('long digit run is spelled out', spoken('Call 01012345678 today.') === 'Call zero one zero one two three four five six seven eight today.', spoken('Call 01012345678 today.'));
ok('grouped phone is spelled out', spoken('Call 010-1234-5678 today.') === 'Call zero one zero one two three four five six seven eight today.', spoken('Call 010-1234-5678 today.'));
ok('international phone keeps plus', spoken('Call +201012345678 today.') === 'Call plus two zero one zero one two three four five six seven eight today.', spoken('Call +201012345678 today.'));

// --- abbreviations, honorifics, symbols
ok('abbreviation expands', spoken('Bring pens, paper, etc. today.') === 'Bring pens, paper, et cetera today.', spoken('Bring pens, paper, etc. today.'));
ok('and/or is fixed', spoken('Yes and/or no.') === 'Yes and or no.', spoken('Yes and/or no.'));
ok('honorific Dr expands', spoken('Dr. Smith is here.') === 'Doctor Smith is here.', spoken('Dr. Smith is here.'));
ok('honorific Prof expands', spoken('Prof. Lee is here.') === 'Professor Lee is here.', spoken('Prof. Lee is here.'));
ok('saint before a name', spoken('Visit St. Mary today.') === 'Visit Saint Mary today.', spoken('Visit St. Mary today.'));
ok('street after a name', spoken('Visit Main St. today.') === 'Visit Main Street today.', spoken('Visit Main St. today.'));
ok('no. becomes number', spoken('See no. 5 today.') === 'See number 5 today.', spoken('See no. 5 today.'));
ok('dotted acronym spaced', spoken('From the U.S.A. today.') === 'From the U S A today.', spoken('From the U.S.A. today.'));
ok('PhD initials spaced', spoken('Meet Ph.D. Lee today.') === 'Meet P h D Lee today.', spoken('Meet Ph.D. Lee today.'));
ok('ampersand becomes and', spoken('Fish & chips today.') === 'Fish and chips today.', spoken('Fish & chips today.'));
ok('at sign becomes at', spoken('Meet @ noon today.') === 'Meet at noon today.', spoken('Meet @ noon today.'));
ok('equals becomes equals', spoken('Five = five today.') === 'Five equals five today.', spoken('Five = five today.'));
ok('tilde becomes about', spoken('About ~10 items.') === 'About about 10 items.', spoken('About ~10 items.'));
ok('arrow becomes to', spoken('Go home → sleep.') === 'Go home to sleep.', spoken('Go home → sleep.'));

// --- homographs, style, sentences
ok('homograph read is flagged low', (find('I read the book.', 'homograph') || {}).severity === 'low');
ok('homograph is not rewritten', spoken('I read the book.') === 'I read the book.', spoken('I read the book.'));
ok('repeated word is flagged', rules('The the cat sat.').indexOf('repeated-word') > -1);
ok('missing space is flagged', rules('Hello.World, no space.').indexOf('missing-space') > -1);
ok('PhD is not a missing space', rules('Meet Ph.D. Lee today.').indexOf('missing-space') === -1);
ok('shouting sentence is one finding', rules('THE QUICK BROWN FOX JUMPS.').join(',') === 'shouting', rules('THE QUICK BROWN FOX JUMPS.'));
var longSen = S.scan('One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one twenty-two twenty-three twenty-four twenty-five twenty-six.');
ok('long sentence is flagged', longSen.findings.some(function (f) { return f.rule === 'long-sentence'; }), longSen.findings.map(function (f) { return f.rule; }));
ok('long sentence threshold is configurable', S.scan('One two three four five six.', { maxSentenceWords: 5 }).findings.some(function (f) { return f.rule === 'long-sentence'; }));
ok('sentence count ignores Dr.', S.scan('Dr. Smith will read. He left.').stats.sentences.count === 2);
ok('sentence count ignores version dots', S.scan('Version v2.3.1 is out.').stats.sentences.count === 1);
ok('sentence count keeps emails whole', S.scan('Write to hi@example.com now.').stats.sentences.count === 1);
ok('sentence count keeps urls whole', S.scan('Visit https://example.com/a?b=1 now.').stats.sentences.count === 1);
ok('ssml keeps emails whole', S.toSSML('Write to hi@example.com now.').indexOf('hi@example.com') > -1);
ok('ssml keeps urls whole', S.toSSML('Visit https://example.com/a?b=1 now.').indexOf('https://example.com/a?b=1') > -1);

// --- acronyms
ok('known acronym is not flagged', rules('Export a PDF file.').indexOf('acronym') === -1, rules('Export a PDF file.'));
ok('unknown acronym is flagged low', (find('The QXZ team met.', 'acronym') || {}).severity === 'low');

// --- social text
ok('hashtag is flagged', rules('Follow #ArabicKids today.').indexOf('hashtag') > -1);
ok('hashtag raw has no leading space', (find('Follow #ArabicKids today.', 'hashtag') || {}).raw === '#ArabicKids');
ok('mention is flagged', rules('Ask @dija171 about it.').indexOf('mention') > -1);
ok('emoji is flagged', rules('Great job \uD83C\uDF89 done.').indexOf('emoji') > -1);

// --- Arabic
ok('arabic-indic digits are reported, not rewritten', spoken('عندي ٥ كتب.') === 'عندي ٥ كتب.', spoken('عندي ٥ كتب.'));
ok('arabic digit finding is high', (find('عندي ٥ كتب.', 'arabic-indic-digits') || {}).severity === 'high');
ok('arabic time is one finding', rules('الساعة ٩:٣٠ مساءً.').join(',') === 'arabic-time', rules('الساعة ٩:٣٠ مساءً.'));
ok('mixed digits are flagged', rules('العدد ٥0 هنا.').indexOf('mixed-digits') > -1);
ok('tatweel is removed', spoken('جميـل جدا') === 'جميل جدا', spoken('جميـل جدا'));
ok('invisible character is removed', spoken('abc\u200Bdef') === 'abcdef', spoken('abc\u200Bdef'));
ok('latin inside arabic word is flagged', rules('افتح الbook دلوقتي').indexOf('arabic-latin-mix') > -1, rules('افتح الbook دلوقتي'));
ok('language detection arabic', S.scan('ده كتاب عربي للأطفال.').stats.language === 'arabic');
ok('language detection mixed', S.scan('Hello مرحبا.').stats.language === 'mixed');
ok('language detection english', S.scan('Hello world.').stats.language === 'english');

// --- formatting
ok('double space collapses', spoken('one  two') === 'one two', spoken('one  two'));
ok('space before comma removed', spoken('yes , no') === 'yes, no', spoken('yes , no'));

// --- positions, stats, pacing, changes
var pos = find('Line one is fine.\nPay $5 now.', 'money-prefix');
ok('line and column are reported', pos && pos.line === 2 && pos.col === 5, pos);
var st = S.scan('one two three four five', { wpm: 60 }).stats;
ok('words are counted', st.words === 5, st);
ok('seconds follow wpm', st.seconds === 5, st);
var paced = S.scan('word '.repeat(30) + '\nshort line', { wpm: 120, maxLineSeconds: 5 });
ok('over-budget line is reported', paced.stats.overBudget.length === 1 && paced.stats.overBudget[0].line === 1, paced.stats.overBudget);
var ch = S.scan('It costs $5, up 25%.');
ok('changes list the rewrites', ch.changes.length === 2 && ch.changes[0].raw === '$5' && ch.changes[0].suggestion === 'five dollars', ch.changes);

// --- lexicon
var lex = S.scan('Kubernetes and Redis run here.', { lexicon: { Kubernetes: 'koo-ber-NET-eez', Redis: 'RED-iss' } });
ok('lexicon finding is raised', lex.findings.some(function (f) { return f.rule === 'lexicon'; }), lex.findings.map(function (f) { return f.rule; }));
ok('lexicon respelling is applied', lex.spoken === 'koo-ber-NET-eez and RED-iss run here.', lex.spoken);

// --- SSML
var ssml = S.toSSML('Hello world. It costs $5 today.');
ok('ssml has a speak root', ssml.indexOf('<speak version="1.1"') === 0, ssml);
ok('ssml wraps sentences', ssml.indexOf('<s>Hello world.</s>') > -1 && ssml.indexOf('<s>It costs five dollars today.</s>') > -1, ssml);
ok('ssml has breaks between sentences', ssml.indexOf('<break time="300ms"/>') > -1, ssml);
ok('ssml closes the root', ssml.trim().slice(-8) === '</speak>', ssml);
ok('ssml escapes markup', S.toSSML('R&D <b>now</b>.').indexOf('&amp;') > -1 && S.toSSML('R&D <b>now</b>.').indexOf('&lt;b&gt;') > -1);
ok('ssml uses arabic lang for arabic text', S.toSSML('مرحبا بالعالم.').indexOf('xml:lang="ar-EG"') > -1);

// --- round trip: the spoken version should not leave high-severity number problems behind
var round = S.scan(spoken('It costs $1,200.50, up 25% since 1998-05-02 at 9:30.'));
var leftHigh = round.findings.filter(function (f) { return f.severity === 'high' && f.rule !== 'ambiguous-date'; });
ok('spoken version rescans clean of high findings', leftHigh.length === 0, leftHigh);

// --- CLI smoke tests
var cp = require('child_process');
var fs = require('fs');
function cli(args, file) {
  try {
    return { out: cp.execSync('node cli.js ' + args, { cwd: __dirname, encoding: 'utf8' }), code: 0 };
  } catch (e) { return { out: String((e.stdout || '') + (e.stderr || '')), code: e.status }; }
}
fs.writeFileSync('/tmp/saylint-test-script.txt', 'It costs $5, up 25%.\nCall 01012345678.\n');
var v = cli('--version');
ok('cli --version', v.code === 0 && v.out.trim() === 'saylint 2.0.0', v);
var bad = cli('--fail-on banana /tmp/saylint-test-script.txt');
ok('cli rejects a bad --fail-on value', bad.code === 2, bad);
var badWpm = cli('--wpm 5 /tmp/saylint-test-script.txt');
ok('cli rejects wpm out of range', badWpm.code === 2, badWpm);
var failOn = cli('--fail-on high /tmp/saylint-test-script.txt');
ok('cli --fail-on high exits 1', failOn.code === 1, failOn);
var clean = cli('--fail-on low /tmp/saylint-test-script.txt');
ok('cli --fail-on low also exits 1 when findings exist', clean.code === 1, clean);
var json = JSON.parse(cp.execSync('node cli.js /tmp/saylint-test-script.txt --json', { cwd: __dirname, encoding: 'utf8' }));
ok('cli --json includes the spoken version', typeof json.spoken === 'string' && json.spoken.indexOf('five dollars') > -1, Object.keys(json));
ok('cli --json includes changes', Array.isArray(json.changes) && json.changes.length > 0, json.changes);
cli('--ssml /tmp/saylint-test-out.ssml /tmp/saylint-test-script.txt');
var ssmlFile = fs.readFileSync('/tmp/saylint-test-out.ssml', 'utf8');
ok('cli --ssml writes valid-looking SSML', ssmlFile.indexOf('<speak') === 0 && ssmlFile.indexOf('</speak>') > -1, ssmlFile.slice(0, 80));
fs.writeFileSync('/tmp/saylint-test-lexicon.json', JSON.stringify({ Kubernetes: 'koo-ber-NET-eez' }));
fs.writeFileSync('/tmp/saylint-test-lex.txt', 'Kubernetes runs here.\n');
var lexOut = cp.execSync('node cli.js /tmp/saylint-test-lex.txt --lexicon /tmp/saylint-test-lexicon.json --out /tmp/saylint-test-lex-out.txt', { cwd: __dirname, encoding: 'utf8' });
ok('cli --lexicon respells in the spoken output', fs.readFileSync('/tmp/saylint-test-lex-out.txt', 'utf8') === 'koo-ber-NET-eez runs here.\n', lexOut);
var missing = cli('/tmp/does-not-exist-saylint.txt');
ok('cli exits 2 on a missing file', missing.code === 2, missing);
var badOut = cli('--out /tmp/no-such-dir-xyz/out.txt /tmp/saylint-test-script.txt');
ok('cli exits 2 on an unwritable --out path', badOut.code === 2, badOut);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
