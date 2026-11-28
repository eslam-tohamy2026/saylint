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
| `25%` | "twenty five percent sign" |
| `٥٠` | skipped, or read in the wrong language |
| `README.md` | "read me dot em dee" |

You notice it after you have generated the audio, in the middle of editing.
saylint catches it while it is still text.

## What it does

**Rewrites what is unambiguous** in the spoken version:

- Money in 10 currencies, including cents: `$1,200.50` → *one thousand two hundred dollars and fifty cents*
- Percentages, thousands separators, decimals, large numbers, ordinals, ranges
- Years: `1998` → *nineteen ninety-eight*, `2005` → *two thousand five*, `2026` → *twenty twenty-six*
- Times, ISO dates, units (`5km`, `200°C`, `20GB`), abbreviations (`e.g.`, `etc.`, `vs.`)

**Reports and leaves alone what is ambiguous**, so you decide:

- `3/4/2026` (day/month or month/day), all-caps acronyms, emails, links, file paths, code in backticks, hashtags, handles, emoji
- Arabic-Indic digits: the correct word depends on the language and on Arabic number grammar, so saylint points at them instead of guessing

**Measures pacing:** words, total read time at your speaking pace, and every line that runs longer than the budget you set. Useful when a 30-second reel has a 45-second script.

## Use it

### In the browser

Open the [demo](https://eslam-tohamy2026.github.io/saylint/), paste a script, read the list. The spoken version is one click away: copy it, or download it as `.txt`. There is also a Markdown report you can paste into a brief for a voice actor.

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
```

Options:

```bash
node cli.js script.txt --wpm 140                  # your actual speaking pace
node cli.js script.txt --max-line-seconds 8       # flag lines that run long
node cli.js script.txt --out spoken.txt           # write the spoken version
node cli.js script.txt --json                     # machine-readable
node cli.js script.txt --fail-on high             # exit 1 if anything must be fixed
cat script.txt | node cli.js -                    # read stdin
```

Exit codes: `0` clean or below threshold, `1` threshold reached, `2` bad usage. That makes it a usable gate in a pipeline:

```bash
node cli.js narration.txt --fail-on high || echo "fix the script before rendering audio"
```

## Arabic

Arabic scripts work in the same page and the same CLI. saylint catches what breaks Arabic narration in particular:

- Arabic-Indic digits (`٥٠`) mixed into text, which engines skip or read in the wrong voice
- Latin letters inside an Arabic word, which make the engine switch language mid-word
- Tatweel (kashida) stretching, invisible directional marks, spaces before Arabic punctuation

It does not rewrite Arabic numbers into words on purpose: "5 books" is خمسة كتب, but "50 pounds" needs a different form. A wrong rewrite is worse than a flag.

## What it does not do

- No pronunciation dictionary and no phonemes. It fixes text normalization, not voice quality. "Read" and "lead" are still yours to disambiguate.
- No SSML output. Engines disagree on it, and a portable script beats a vendor lock.
- Not a subtitle linter: it reads a script, not a timed `.srt`.
- The spoken version is a starting point, not a guarantee. Skim it before you render.

## Tests

```bash
node test.js
```

51 assertions covering every rule, the false positives that matter (`3 apples` stays, plain Arabic stays, a date is not a file path, `no.` is not "number") and the round trip: the spoken version rescans clean of high-severity findings.

## License

MIT. No tracking, no build step, no dependencies.
