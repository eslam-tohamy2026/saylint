# saylint

**Hear your script before you record it.**

Paste a narration script, English or Arabic, and saylint shows what a text-to-speech
engine or a voice actor will actually say out loud. It rewrites the parts that are
unambiguous, flags the parts that are not, and tells you where the pacing drags.

[![saylint](docs/screenshot.png)](https://eslam-tohamy2026.github.io/saylint/)

- **Live demo:** https://eslam-tohamy2026.github.io/saylint/ — add `#demo` to the URL to preload the sample script
- **Offline by design:** one HTML page, no network calls (`connect-src 'none'`), no fonts, no analytics, no dependencies
- **Also a CLI:** one file, zero dependencies, works in a video pipeline or a CI check

## Why

Modern voices read beautifully and still trip over the same things:

| You write | The engine says |
|---|---|
| `$9.99` | "dollar nine point nine nine", or drops the symbol |
| `12,000` | "one two comma zero zero zero" |
| `01012345678` | one hundred and one million, two hundred thirty-four thousand, five hundred and sixty-eight |
| `3/4/2026` | March fourth, or April third, depending on the voice's locale |
| `2024-03-01` | "two zero two four dash zero three dash zero one" |
| `9:30` | "nine colon thirty" |
| `14:00` | "fourteen o'clock" |
| `3:30pm` | "three thirty p m" — or the time is skipped entirely |
| `Nov 22, 2026` | "nov twenty-two, twenty twenty-six" |
| `v2.3.1` | "vee two point three point one" |
| `25%` | "twenty five percent sign" |
| `٥٠` | skipped, or read in the wrong language |
| `README.md` | "read me dot em dee" |

You notice it after you have generated the audio, in the middle of editing.
saylint catches it while it is still text.

## What it does

**Rewrites what is unambiguous** in the spoken version:

- Money in 11 currencies, including cents and amounts after the number (`5€` → *five euros*): `$1,200.50` → *one thousand two hundred dollars and fifty cents*
- Percentages, thousands separators, decimals, large numbers up to trillions, ordinals, ranges, fractions (`1/2` → *one half*), multipliers (`1.5x` → *one point five times*)
- Years: `1998` → *nineteen ninety-eight*, `2005` → *two thousand five*, `2026` → *twenty twenty-six*, `2105` → *twenty-one oh five*
- Times, including `am`/`pm` and 24-hour clock: `9:30pm` → *nine thirty p m*, `14:00` → *two p m*, `9:30-10:30` → *nine thirty to ten thirty*
- Dates, ISO and month-name: `2026-11-28` → *November twenty-eighth, twenty twenty-six*, `Nov 22, 2026` → *November twenty-second, twenty twenty-six*, `22 November 2026` → *the twenty-second of November, twenty twenty-six*
- Versions (`v2.3.1` → *two point three point one*), units (`5km`, `200°C`, `20GB`, `5m`, `10in`, `3sec`), honorifics (`Dr.` → *Doctor*, `St. Mary` → *Saint Mary*, `Main St.` → *Main Street*, `no. 5` → *number 5*), abbreviations (`e.g.`, `etc.`, `vs.`), dotted initials (`U.S.A.` → *U S A*), symbols (`&` → *and*, `=` → *equals*, `~10` → *about 10*, `→` → *to*)
- Phone numbers, plain (`01012345678`), grouped (`010-1234-5678`) and international (`+201012345678` → *plus two zero one zero…*)

**Reports and leaves alone what is ambiguous**, so you decide:

- `3/4/2026` (day/month or month/day), all-caps acronyms and all-caps sentences, emails, links, IP addresses, file paths, code in backticks, hashtags, handles, emoji
- Homographs (`read`, `lead`, `present`, `close` …): words with two pronunciations, with a note on which two
- Arabic-Indic digits: the correct word depends on the language and on Arabic number grammar, so saylint points at them instead of guessing

**Measures pacing:** words, sentences, total read time at your speaking pace, and every
line that runs longer than the budget you set — plus every sentence longer than your
word budget (default 25 words). Useful when a 30-second reel has a 45-second script.

**Your own pronunciation list (lexicon):** names and brand words the engine always
gets wrong. In the browser, open *Pronunciation fixes* and write one per line,
`Kubernetes = koo-ber-NET-eez`. From the CLI, `--lexicon words.json` with the same
mapping as JSON. Your list wins over every built-in rule.

**SSML export:** the spoken version wrapped as SSML — paragraphs, sentences and
300 ms pauses — for Amazon Polly, Google Cloud TTS and Azure. Plain text stays the
default; use SSML only if your engine takes it. In the browser, open the *SSML
version* section; from the CLI, `--ssml out.ssml`.

## Use it

### In the browser

Open the [demo](https://eslam-tohamy2026.github.io/saylint/), paste a script, read the list. Filter it by severity (Must fix / Likely odd / Style). The spoken version is one click away: copy it, or download it as `.txt`. There is also a Markdown report you can paste into a brief for a voice actor, and the SSML version beside it.

The page is `index.html` plus two local scripts. You can also open it from disk: no server needed.

### From the command line

```bash
node cli.js script.txt
```

```
script.txt:3:12  HIGH   12,000  -> twelve thousand
        Comma-separated number: the separator may be read as a pause or dropped.
script.txt:3:37  HIGH   25%  -> twenty-five percent
        Percent sign is often read as "percent sign" or skipped.
script.txt:4:9   MEDIUM 9:30  -> nine thirty
        Clock time: the colon can be read as "colon".

Scanned 77 words, about 30.8s at 150 wpm: 10 must fix, 5 likely odd, 0 style.
10 sentences, longest 13 words, language: english.
```

Options:

```bash
node cli.js script.txt --wpm 140                  # your actual speaking pace
node cli.js script.txt --max-line-seconds 8       # flag lines that run long
node cli.js script.txt --max-sentence-words 25    # flag sentences over 25 words (0 disables)
node cli.js script.txt --out spoken.txt           # write the spoken version
node cli.js script.txt --ssml spoken.ssml        # write the SSML version
node cli.js script.txt --lexicon words.json       # your pronunciation list (JSON)
node cli.js script.txt --json                     # machine-readable (includes spoken + changes)
node cli.js script.txt --fail-on high             # exit 1 if anything must be fixed
cat script.txt | node cli.js -                    # read stdin
```

Exit codes: `0` clean or below threshold, `1` threshold reached, `2` bad usage. That makes it a usable gate in a pipeline:

```bash
node cli.js narration.txt --fail-on high || echo "fix the script before rendering audio"
```

`--json` output has `findings`, `counts`, `stats` (words, sentences, language, read
time), the full `spoken` text and a `changes` list of every rewrite with its line
and column, so a pipeline can show a diff without re-parsing anything.

## Arabic

Arabic scripts work in the same page and the same CLI. saylint catches what breaks Arabic narration in particular:

- Arabic-Indic digits (`٥٠`) mixed into text, which engines skip or read in the wrong voice — including mixed Western/Arabic digits in one number (`٥0`) and Arabic-Indic clock times (`٩:٣٠`)
- Latin letters inside an Arabic word, which make the engine switch language mid-word
- Tatweel (kashida) stretching, invisible directional marks, spaces before Arabic punctuation
- Language detection: the report says whether a script is English, Arabic or mixed

It does not rewrite Arabic numbers into words on purpose: "5 books" is خمسة كتب, but "50 pounds" needs a different form. A wrong rewrite is worse than a flag.

## How it compares

| | saylint | LoveVoice TTS Text Normalizer | tts-script-doctor (MIT) | GeraTools Podcast Script TTS Optimizer | TextArray SSML Generator |
|---|---|---|---|---|---|
| Runs offline, zero dependencies | yes | no (web tool) | yes (Python) | no (web tool) | no (web tool) |
| CLI for pipelines / CI | yes | no | yes | no | no |
| Money, dates, times, units → words | yes | yes | yes | no (flags only) | no |
| Homograph + long-sentence flags | yes | no | no | yes | no |
| Arabic-Indic digits, Arabic times | yes | no (English-only) | no | no | no |
| Your own pronunciation list | yes | no | yes (`--lexicon`) | no | yes (dictionary) |
| SSML output | yes | no | no | no (suggests SSML last) | yes (its whole job) |
| Reads the audio back to check it | no | no | yes, with a Miragea API key | no | no |

saylint is the only one of these that is a single dependency-free file you can run
offline in the browser and in a pipeline, with Arabic support. It does not generate
audio and does not verify a recording — if you need that, tts-script-doctor's
speak-and-transcribe-back flow is the honest complement.

## What it does not do

- No built-in pronunciation dictionary and no phonemes. It fixes text normalization, not voice quality. "Read" and "lead" are still yours to disambiguate — it flags them and lets you respell them in your lexicon.
- No audio output and no recording check. It works on text, before you pay for a render.
- Not a subtitle linter: it reads a script, not a timed `.srt`.
- The spoken version is a starting point, not a guarantee. Skim it before you render.

## Tests

```bash
node test.js
```

131 assertions covering every rule, the false positives that matter (`3 apples` stays, plain Arabic stays, a date is not a file path, `no.` is not "number", `twenty-one` is not a repeated word, `Ph.D.` is not a missing space) and the round trip: the spoken version rescans clean of high-severity findings. The suite also smoke-tests the CLI: `--version`, bad `--fail-on` / `--wpm` values, exit codes, `--json`, `--ssml` and `--lexicon`.

## Changelog

See [CHANGELOG.md](CHANGELOG.md). v2.0.0 adds SSML export, a pronunciation lexicon, month-name dates, am/pm and 24-hour times, versions, fractions, multipliers, grouped/international phone numbers, honorifics, symbols, homograph and long-sentence flags, Arabic-Indic times, sentence stats and language detection, and fixes the trillion bug, the mangled version numbers and the dead symbol rules from v1.

## License

MIT. No tracking, no build step, no dependencies.
