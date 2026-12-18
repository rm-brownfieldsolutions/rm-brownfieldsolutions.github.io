# How the code fits together

This page is for whoever looks after the apps next. It explains how the parts connect, so the code makes sense
before you change it. For a file-by-file list, see the README. To change something step by step, see
[How to make a change](how-to-make-a-change.md).

Nothing here needs special software: the apps are plain JavaScript, HTML and CSS, and the build and tests are
Python. There are no frameworks and no npm packages inside the apps, so nothing goes out of date underneath them.

## The big picture

```
 src/  (small readable files)
   │
   │  build.py joins them, one app at a time
   ▼
 site/gas/index.html   site/gw/index.html   site/soak/index.html   site/photo/index.html
   │                     (one file per app, plus the homepage and guides)
   │
   │  GitHub Actions: tests/run_tests.py checks everything, then publishes
   ▼
 https://rm-brownfieldsolutions.github.io/   →   installed on phones, works offline
```

Four apps share one set of source files. Each app is built as **one HTML file** with everything inside it. That
makes it load instantly, work with no signal, and still open if someone saves it from their Downloads.

## 1. Which code goes into which app

`build.py` has a list called `APPS`. Each app takes:

- everything in `src/core/` (shared by all four apps);
- the files listed for it, e.g. Soakaway Testing adds `shared/files`, `shared/xlsx` and the `soak/` files;
- `src/page.html` (the page skeleton), `src/styles.css` (layout and sizes) and `src/theme.css` (the BSL glass look).

The build also writes a few constants at the top of each app: `MODE` (gas, dips, soak or photo), `APP_VERSION`
(from the `VERSION` file), `APP_SUMMARY` (that version's "In short" line from `CHANGELOG.md`), `HELP_URL` and
`FEEDBACK_TO`.

Where the apps differ, the code says so plainly:

- small differences (name, button words, hole prefixes, help page) are in `APPINFO` at the top of
  `src/core/config.js`;
- bigger ones are behind `if (IS_GAS)`, `IS_DIPS`, `IS_SOAK` or `IS_PHOTO`.

`tools/check_refs.mjs` reads the code and fails if one app would call something that only another app has. That's
how the GW app stays free of gas code.

## 2. How a screen works: tap → change → save → redraw

Every app works the same way. There are only four moving parts:

| Part | What it is | Where |
|---|---|---|
| `S` | Everything the app knows: `S.sites`, `S.visits` (rounds, tests or photo sets), `S.settings`, and `S.ui` (which screen is showing) | `core/config.js`, loaded by `core/storage.js` |
| `A` | What each button does. A button with `data-a="sstart"` runs `A.sstart` | handlers live next to the screen they belong to |
| `save()` | Writes the changes to the phone's storage, a quarter of a second later | `core/storage.js` |
| `render()` | Redraws the whole screen from `S` | `core/navigation.js` |

So every action follows the same pattern:

```js
A.spor = el => {          // the "Open pit (1)" / "Gravel (0.3)" buttons
  const v = soakV();      // the soak test on screen
  v.dims.por = el.dataset.v;   // 1. change S
  save(v.id);             // 2. save that record
  render();               // 3. redraw the screen
};
```

One listener in `core/events.js` catches every tap and sends it to the right `A` handler. Typing into a box saves
straight into `S` (the `data-` attribute on the box says where), without redrawing, so the keyboard doesn't jump.

Screens are plain functions that return HTML text: `vHome()`, `vSite()`, `vSoak()`, `vPhotos()` and so on.
`screenHtml()` in `core/navigation.js` picks which one to show from `S.ui.v`. To move to another screen, code calls
`go({ v: 'site', site: id })`.

**Safety net:** if a screen throws an error (usually odd saved data), `render()` falls back to another screen, and
at worst shows "Something went wrong" with a backup button and Report a problem. The app never sits on "Loading…".

## 3. How data is saved

All saved data stays on the phone. There is no server.

- **IndexedDB** (the browser's large storage) holds one record per round, plus one for sites and settings. Only
  records that changed are written, so saving stays fast after years of use (3 years of heavy gas use, 5.5 MB,
  saves in under 10 ms).
- **A safety copy** of the last two weeks' work is also kept in `localStorage`. On start-up the newer of the two
  wins, so a crash half-way through a save loses nothing.
- **Two tabs** of the same app stay in step (`BroadcastChannel`).
- **Warnings** appear when saving fails, storage is 80% full, or data is damaged (`storeWarn` in `storage.js`).
- **Photos** are stored apart from everything else, as image files in their own IndexedDB (`photo/store.js`). They are
  resized to 2400 px and only ticked ✓ once read back from storage.
- **Backups** are `.json` files the person downloads (Export page). Restoring one merges it in; nothing is lost.

Each app has its own storage name (`APPINFO.key`), so the apps never see each other's data.

## 4. How exports are made

Exports are built in the phone, from scratch, with no libraries:

| Export | Code | Notes |
|---|---|---|
| Gas CMR 21 Excel | `gas/excel.js` | Fills the company's real form (`templates/CMR21.xlsx`, prepared by `tools/cmr21_template.py`) |
| Soak Excel | `soak/export.js` using `shared/xlsx.js` | Every step is a live formula with a note beside it |
| Photoboard PowerPoint | `photo/pptx.js` | Matches the company photoboard; positions are in inches via `IN()` |
| CSVs, zips | `gas/csv.js`, `dips/`, `shared/files.js` | `zip()` and `saveFile()` are shared |

The maths is kept apart from the screens so it can be read and checked on its own: `soak/calc.js` (BRE 365) and
`gas/run-maths.js` (run timing, steady readings, peaks).

## 5. Updates and offline

Each app folder on the website has a small service worker (`sw.js`, written by `build.py`) that keeps the app on
the phone for offline use. When a new version is published, the app shows **New version ready – tap to update**. After
updating, it shows that version's "In short" line once.

## 6. Tests and publishing

`.github/workflows/pages.yml` runs on every upload to `main`:

1. **check**: checks the code formatting (prettier), runs `check_refs`, builds the apps and runs
   `tests/run_tests.py` in a real Chrome. The tests do full rounds and tests in every app, open every export, try 7
   screen sizes, a keyboard-only round, storage failures, 3 years of data, backups, feedback, and hundreds of random
   taps. A failed check gets one retry (GitHub's computers can be slow); a real fault fails both times.
2. **publish**: only if every check passed. Otherwise the website stays on the last good version.

Each version is also kept as a plain offline file under each app's `releases/` folder on the website.

## Where to start reading

1. `src/core/config.js`: the key to the short names, and `APPINFO`.
2. `src/core/navigation.js`: `render()` and `screenHtml()`.
3. One small app end to end: `src/soak/calc.js`, then `src/soak/test.js`.
4. `tests/run_tests.py`: each check says in plain words what it proves.
