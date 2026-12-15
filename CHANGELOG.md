# Changelog

Both apps share one source and one version number.

## Road to 2.0
The goal for 2.0: easy to read, easy to change, hard to break.
- [x] Source split into small, labelled files (1.1)
- [x] Excel template kept as the real CMR 21 file, prepared at build time (1.1)
- [x] Automatic tests run before every publish (1.1)
- [x] GW app carries no gas code (1.1)
- [x] Break the biggest files into smaller pieces (1.2)
- [x] More automatic tests: every screen size, PC keyboard, storage warnings (1.2)
- [~] Clearer names inside the code: key to short names added, worst ones renamed (1.2); more as files are touched
- [x] Storage built for years of use (1.3)
- [x] Guides on the website (1.3)
- [~] Shared kit for every app: Soakaway Testing and Site Photos built on it (1.3, first versions to trial)
- [ ] Your next big feature

## 1.4 – 15 Dec 2026
- Soakaway Testing: new sites default to trial pits (TP).
- Site Photos: less structure. No "type of work" to pick; the quick descriptions now cover general photos
  (site overview, working, plant, weather and ground conditions, environment, access, welfare, hazards, services) as
  well as hole photos. Picking a hole is optional ("None / general"), and a site can mix hole types (TP, BH, WS ...).
  Optional title when starting a set.

## 1.3 – 15 Dec 2026
New apps, built on the same shared code so they look and work the same (first versions, to trial):
- **Soakaway Testing** (purple SOAK): pit size, a running clock, depth-to-water readings on the big keypad, live graph,
  the BRE 365 infiltration rate worked out as you go, clear reasons when a test isn't valid, lowest of the fills as the
  design value. Excel export with every step as a formula with a note beside it; CSV of time against depth.
- **Site Photos** (green PHOTO): photos saved the moment they're taken (✓ only once safely stored), never cropped,
  described in two taps (what it shows + which hole, quick lists per type of work, your own additions), reorder or
  delete. PowerPoint export: 4 per slide, photo number/date/time under each, company-colour column with descriptions,
  logo, title, site, job no., date and Page x of y. Zip of the photo files too.

For everyone:
- **Storage built for years of use.** Data now lives in the phone browser's large storage (IndexedDB), one record per
  round, with an instant safety copy of recent work. Tested with 3 years of heavy use (5.5 MB): opens in about a third
  of a second, a save takes a few milliseconds. Old 1.x data moves across by itself on first start.
- Settings → Storage shows how much is used, whether the phone protects the data, and can **clear rounds older than
  12 months** after saving a backup of them (they restore from that file).
- Clear warnings with what to do: NOT SAVING (red), space 80% full (amber), damaged data (amber).
- If the app is closed in the middle of a save, the last entries come back next time.
- **Guides & help** on the website: how to use each app, saving and backups, gas monitoring and groundwater background,
  soakaway tests (BRE 365) explained simply with a worked example, glossary. They open offline too.
  Help & guides links in every app's Settings.
- If something in saved data can't be shown, the app now shows a recovery screen with a backup button instead of
  getting stuck on "Loading…".

## 1.2 – 14 Dec 2026
For people using the apps:
- Long site names in the top bar now shorten with … instead of running off the screen.
- On small phones, the long export buttons wrap onto two lines instead of being cut off.

Behind the scenes:
- The two biggest files split by job: `gas/actions.js` → `hole-screen`, `hole-sections`, `runs`, `settings`; run maths and per-hole results moved out of `core/rounds.js` into `gas/run-maths.js` and `gas/results.js`. No file is over 500 lines.
- GW Monitoring is smaller again (115 KB): it no longer carries the gas run maths or results.
- New automatic checks: every screen of a full round at 7 sizes (small phone to big PC, upright and sideways), a keyboard-only round on PC, and storage safety (two tabs, damaged data, storage full or nearly full).
- A key to the short names used in the code (S, A, v, r ...) at the top of `core/config.js`; the two most cryptic names renamed.

## 1.1 – 14 Dec 2026
For people using the apps:
- Engineer initials are always typed in capitals.
- Flow run finishes as soon as flow reads 0 once (was: first reading 0, or 0 twice in a row).

Behind the scenes (nothing else looks or works differently):
- Source split from one 270 KB file into small labelled files under `src/`, each explaining what it does.
- The CMR 21 form is kept as the real Excel file (`templates/CMR21.xlsx`) and prepared by `tools/cmr21_template.py` when the apps are built.
- Version number lives in one place: `VERSION`.
- GitHub now runs automatic tests before publishing; a failed test stops the update going live.
- GW Monitoring no longer contains any gas-round code (125 KB instead of 162 KB).

## 1.0 – 14 Dec 2026 (first GitHub release)
Gas Monitoring and GW Monitoring, split out of the old Borehole Monitor app.
- Two apps with their own icons (orange GAS, blue GW), names, saved data and backup files.
- First start on a device that had Borehole Monitor brings across that app's rounds. The old data is left untouched.
- Old Borehole Monitor backups restore into either app; each takes only its own rounds.
- GW Monitoring: export page lists every round with its monitoring-sheet CSV.
- Exporting a dips round with nothing dipped yet shows a message instead of an empty file.
- Installable on Android and PC, works offline, updates itself.

---
Below: the history of Borehole Monitor, the combined app these came from.

## 1.3 – 14 Dec 2026 (Borehole Monitor)
- Safer data: if the app is open in two tabs or windows, each picks up the other's changes, so neither overwrites the other.
- Clear red "NOT SAVING" banner on every screen (including phones) if the browser stops storing data, and an early warning when storage passes 70%.
- If saved data on a device can't be read, a copy is kept and the app says so, instead of silently starting fresh.
- Paced clock: ambient reading is always at 0 s, and unused time rows are left blank in the Excel sheet.

## 1.2 – 14 Dec 2026 (Borehole Monitor)
- One pressure input on the flow run: relative pressure in Pa. The record sheet shows the Pa value and calculates mb with a formula; the Summary uses the mb value.
- Ambient readings go in the time 0 row of the record sheet instead of the notes.
- Removed two stray line shapes from the record sheets.

## 1.1 – 14 Dec 2026 (Borehole Monitor)
- Differential pressure recorded in Pa, mb calculated on the Summary (superseded by 1.2).

## 1.0 – 14 Dec 2026 (Borehole Monitor)
- Gas rounds and dips rounds in one app.
- CMR 21 Excel export (Summary + one sheet per hole, print-ready, zeroes shown as 0.1 on the Summary).
- Dips CSV for the monitoring sheet.
- Hole builder (WS/CP/BH/RC/YGM, numbering 01/001/101/201), holes listed alphabetically.
- PID stopwatch, "before you leave" checklist, display size setting, key-press buzz.
