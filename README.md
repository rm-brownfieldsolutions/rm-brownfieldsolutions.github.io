# BSL Field Apps

Brownfield Solutions field apps (gas and groundwater monitoring, soakaway tests, site photos), published as one website:

| Address | What it is |
|---|---|
| `https://rm-brownfieldsolutions.github.io/` | Homepage: a button for each app |
| `https://rm-brownfieldsolutions.github.io/gas/` | **Gas Monitoring**: gas rounds, CMR 21 Excel export |
| `https://rm-brownfieldsolutions.github.io/gw/` | **GW Monitoring**: groundwater dips rounds, monitoring-sheet CSV |
| `https://rm-brownfieldsolutions.github.io/soak/` | **Soakaway Testing**: BRE 365 tests, Excel with formulas |
| `https://rm-brownfieldsolutions.github.io/photo/` | **Site Photos**: photos to PowerPoint, 4 per slide |
| `https://rm-brownfieldsolutions.github.io/guide/` | **Guides & help** |

## For staff: putting an app on your phone

| Device | Steps |
|---|---|
| Android (Chrome) | Open the homepage, tap **Open** on the app, then ⋮ → **Add to home screen** → **Install**. |
| PC (Chrome or Edge) | Open the app, then click the install icon at the right of the address bar. |
| iPhone | Not supported yet. |

Each app installs on its own: orange **GAS**, blue **GW**, purple **SOAK**, green **PHOTO**. They work with no signal,
and update themselves (a green "New version ready – tap to update" button). Saved rounds are kept.

Rounds are saved on the phone only. Export a backup at the end of each day.
**Never put backups or exported results in this repository – it is public.**

---

## How it fits together

```
VERSION                      the version number, e.g. 1.1
src/                         the apps' source, split into small labelled files
  page.html                  page skeleton
  styles.css                 how it looks
  theme.css                  the BSL glass look (colours, surfaces, fonts), loaded after styles.css
  core/                      shared by all four apps
    config.js                which app, defaults, and a key to the short names used in the code
    storage.js               saving on the phone, warnings, old-app data
    rounds.js                sites, holes and rounds (the data model)
    navigation.js home.js site.js settings.js export-page.js
    feedback.js              Report a problem / Leave a review
    exports.js events.js helpers.js device.js cloud.js boot.js
  gas/                       Gas Monitoring only
    run-maths.js             run timing, steady/zero checks, peaks
    results.js               per-hole summary, status, warnings, notes
    round.js                 the round and hole screens
    hole-screen.js           moving between holes and steps, keypad
    hole-sections.js         conditions, PID, dips, 'before you leave'
    runs.js                  saving readings, auto-finish, run buttons
    settings.js              gas list, pace, beep
    export-page.js csv.js excel.js ticker.js
  dips/                      GW Monitoring only
    round.js export-page.js
  soak/                      Soakaway Testing only
    calc.js                  the BRE 365 maths (read this first)
    test.js export.js export-page.js
  photo/                     Site Photos only
    store.js                 photo files: saving, resizing, previews
    set.js pptx.js settings.js export-page.js
  shared/                    used by some apps: files.js (zip, saving files), xlsx.js (Excel writer)
guide/                       the Guides & help pages (plain HTML: edit freely)
learn/                       BSL Learn: game-style lessons on the technical protocols. Unlisted (direct link only),
                             see docs/how-to-add-a-lesson.md
assets/bsl-logo.png          company logo, used only inside exported files (never shown in the apps)
templates/CMR21.xlsx         the company's CMR 21 form, as supplied
tools/cmr21_template.py      prepares the form for the Excel export (read its notes)
tools/check_refs.mjs         checks no app calls code only another app has
tests/run_tests.py           automatic tests (run before every publish)
icons/  homepage/            app icons, homepage
build.py                     joins everything into the four apps and the website
docs/                        for whoever works on the code (see below)
.github/workflows/pages.yml  GitHub: test, then publish
CHANGELOG.md                 what changed in each version
```

Every file starts with a comment saying what it's for.

**Why the apps are still one file each when installed:** a single file loads instantly,
works offline and can be opened straight from a phone's Downloads. `build.py` joins the
small source files together, so people work on readable pieces and phones get one fast file.

**How the apps share code:** `src/core/` is in every app. What differs (name, button words,
hole prefixes ...) is in `APPINFO` at the top of `core/config.js`; where code differs, it says
`if (IS_GAS)`, `IS_DIPS`, `IS_SOAK` or `IS_PHOTO`. `tools/check_refs.mjs` checks that no app
calls code only another app has.

## Where it's going

**[ROADMAP.md](ROADMAP.md)**: what each version number means, and the road to 2.0 (distribution to all staff).

## For whoever works on the code

- **[How the code fits together](docs/how-the-code-fits-together.md)**: the big picture, how a screen works, saving,
  exports, updates, tests.
- **[How to make a change](docs/how-to-make-a-change.md)**: step-by-step recipes and what to do if something breaks.

## Making a change

1. Change the source files in `src/` (or ask for the change to be made).
2. Raise the number in `VERSION` following [the roadmap's rules](ROADMAP.md) (fix: `1.8` → `1.8.1`; new feature: `1.8` → `1.9`) and add an entry to `CHANGELOG.md`.
3. Upload / commit to the `main` branch.

GitHub then, automatically:
1. **checks**: builds all four apps and runs `tests/run_tests.py` (a full gas round, a dips round,
   the Excel and CSV files, every screen at 7 phone/tablet/PC sizes, a keyboard-only round on PC,
   storage warnings, backups, old-app data, and hundreds of random taps);
2. **publishes**, only if every check passed.

If a check fails, the website stays on the last good version and the **Actions** tab shows
which check failed and why. Phones pick up a published update next time the app is opened
with signal. Every version is also kept as a plain offline file under `gas/releases/` and
`gw/releases/`.

To run it yourself on a PC (Python 3 and Chrome):
```
python3 build.py                 # makes site/ ; open site/index.html
pip install playwright           # once
python3 tests/run_tests.py       # the same checks GitHub runs
```

## One-time set-up (already done)

1. Organisation `rm-brownfieldsolutions`, owned by the `r-bsl` account.
2. Public repository named exactly `rm-brownfieldsolutions.github.io`.
3. Settings → Pages → Source: **GitHub Actions**.
