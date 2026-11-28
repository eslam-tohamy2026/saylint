# Changelog

## 2.0.0 — 2026-11-28

A major release: new outputs (SSML, lexicon), a dozen new rules, and fixes for every
real defect found auditing v1.0.0 end to end with English and Arabic scripts.

### Added

- SSML export: `SayLint.toSSML()`, CLI `--ssml FILE`, and an SSML section in the
  browser page (paragraphs, sentences, 300 ms breaks; `xml:lang` follows the
  detected language). Plain text stays the default.
- Pronunciation lexicon: `--lexicon words.json` on the CLI and a *Pronunciation
  fixes* box in the browser (`word = how to say it`). The user's respelling wins
  over every built-in rule, in findings and in the spoken version.
- Month-name dates: `Nov 22, 2026` and `22 November 2026` are written out in full.
- Times: `am`/`pm` (`9:30pm` → *nine thirty p m*), 24-hour clock (`14:00` →
  *two p m*, `0:30` → *twelve thirty a m*), and time ranges (`9:30-10:30`).
- Version numbers (`v2.3.1` → *two point three point one*), fractions (`1/2` →
  *one half*), multipliers (`1.5x` → *one point five times*).
- Phone numbers: grouped (`010-1234-5678`) and international (`+201012345678` →
  *plus two zero one zero…*).
- Honorifics and titles: `Dr.` → *Doctor*, `St. Mary` → *Saint Mary*,
  `Main St.` → *Main Street*, `no. 5` → *number 5*, dotted initials
  (`U.S.A.`, `Ph.D.` → spaced letters).
- Symbols, actually wired in this time: `&` → *and*, `@` → *at*, `=` → *equals*,
  `~10` → *about 10*, `→` → *to*, `©`/`®`/`™`/standalone `*`.
- Homograph flags (`read`, `lead`, `present`, `close` …) with a note on the two
  pronunciations; long-sentence flags (default 25 words, `--max-sentence-words`);
  repeated-word and missing-space checks; all-caps sentences reported once
  instead of once per word.
- Arabic: Arabic-Indic clock times (`٩:٣٠`), mixed Western/Arabic digits (`٥0`),
  Arabic decimal/thousands separators; language detection (english/arabic/mixed)
  in stats, CLI output and the browser.
- Units: metres, inches, seconds, minutes, hours, grams, litres, kilowatts,
  kilowatt-hours, watts, volts (and `m²`).
- 11th currency: Indian rupee (`₹`/`INR`); amounts after the number (`5€`).
- Browser: severity filter buttons with counts, sentence + language chips,
  sentence budget control, SSML section, lexicon box, Markdown report download.
- CLI: `--version`, `--ssml`, `--lexicon`, `--max-sentence-words`; `--json` now
  includes the spoken version and a `changes` list; `--fail-on` and `--wpm` values
  are validated; unwritable `--out`/`--ssml` paths exit 2 instead of crashing.
- IP addresses are flagged and protected from the version rule.

### Fixed

- Trillion-scale numbers: `$1,000,000,000,000` said "ten hundred billion dollars".
  Numbers now go to trillions, and anything above that falls back to digit words.
- Version numbers were mangled: `v2.3.1` became "v2.three point one".
- `9:30pm` was never matched (no word boundary between `0` and `p`); `14:00`
  became "fourteen o'clock".
- `5€` (amount before the symbol) was never recognised as money.
- Trailing commas were eaten: `$5, up 25%` lost its comma in the spoken version.
- A trailing period after `pm` was eaten: `9:30pm.` lost its full stop.
- `THE QUICK BROWN FOX` produced four acronym findings instead of one.
- URL/email findings included trailing punctuation (`www.example.com،`,
  `https://example.com/a?b=1.`); hashtag and path findings included a leading space.
- `2100`/`2105` as years ("twenty-one hundred", "twenty-one oh five"); `1998.5`
  was misread as the year 1998.
- The `SYMBOLS` table and the `western()` helper were dead code, never called.
- The path pattern used a regex lookbehind, which older browsers cannot parse at
  all — the whole script would fail to load there. Removed.
- The acronym skip-list had duplicate entries.
- Money messages said "dollar sign" for pounds, yen and euros.

### Changed

- Sentence splitting now understands abbreviations (`Dr.`, `J. R. R. Tolkien`),
  dotted initials and version numbers, so sentence counts and the long-sentence
  check are honest.
- Tests grow from 51 to 131 assertions, including CLI smoke tests.

## 1.0.0 — 2026-11-28

First release: offline browser tool + zero-dependency CLI that rewrites numbers,
money, dates, times, units and abbreviations into spoken words, flags ambiguous
items (emails, links, ambiguous dates, Arabic-Indic digits), and reports pacing.
