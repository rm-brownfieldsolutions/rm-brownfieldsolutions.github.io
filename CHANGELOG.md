# Changelog

All four apps share one source and one version number. Each version starts with a one-line **In short** (the
patch notes: shown in the apps after an update and at the top of the website's What's new page), then the detail. What the numbers mean and where the apps are heading: [ROADMAP.md](ROADMAP.md).

## 1.8.8 – 18 Dec 2026
In short: The apps move: screens slide, swipes work, keys light up, and the box you're typing in glows.

- **Swipes.** Gas: swipe left or right on a hole screen to go to the next or previous step. GW: swipe sideways on
  the dips sheet for the next or previous hole (once the current one is saved), and pull the sheet down to close
  it. Installed on a phone, swipe in from the left edge to go back, like other iPhone apps. Swipes never start on
  the keypad or in a typed box, so they can't get in the way of entering a reading.
- **Movement with a meaning.** Going deeper (site → round → hole) slides in from the right, going back slides in
  from the left. Pop-ups rise in, the dips sheet slides up, messages glide in at the top and can be tapped away.
- **Tap feel.** Buttons sink slightly when pressed. Keypad keys light up in BSL blue as you press them, so you can
  see each press with gloves on. The box you're typing into has a soft glow, and a gas reading that's due now
  pulses.
- **Ambient air by keypad.** The ambient reading is now small boxes and the app's own keypad, like the hole
  screens: tap a box, type, Save. No phone keyboard and no scrolling on a normal phone. Pressure is picked first
  when it's blank; everything else starts filled in with clean air.
- **Light on the phone.** Only movement (transform and opacity) is animated, which phones draw without redoing the
  page, and a key press takes about a millisecond even on a slowed-down test phone. Phones set to **Reduce
  Motion** get no movement at all.

## 1.8.7 – 18 Dec 2026
In short: A new BSL glass look, the phone's own font, and text that follows your iPhone's text size.

- **New look** in every app, the homepage and the guides: BSL's slate and sky blues from the logo, see-through
  "glass" panels over a soft sky glow, a frosted top bar and pop-ups, and one brand blue for every main button.
  Works in light and dark mode. Only the top bar, the bottom buttons and pop-ups blur what's behind them, so
  scrolling stays smooth and the battery isn't worked harder; phones set to reduce transparency get solid panels.
- **Fonts:** the apps now use the phone's own font (San Francisco on iPhone, Roboto on Android, Segoe on Windows)
  instead of downloading one from Google. Nothing to load, the same look with no signal, and nothing sent to
  Google when an app opens.
- **Text size:** a new **Match phone** setting (now the default) follows the iPhone's Text Size, including the
  Text Size button in Control Center, and updates when you come back to the app. It goes up to 1.35x so the keypad
  still fits. Normal, Large and Extra large are still there. The guides' reading text follows it too.

## 1.8.6 – 17 Dec 2026
In short: Ambient air comes filled in, typing is smoother on iPhone, and a dry hole is now recorded as NGW.

From the first iPhone test:
- Gas, ambient air: a new start or finish reading opens filled in with normal clean air (O₂ 20.9, everything else
  0) and the latest atmospheric pressure on the round, so a normal reading is one tap on **Save**. Tapping a box
  selects its value, so typing replaces it. A note asks you to check each box against the meter (TP01: record
  what the meter shows). The keyboard no longer pops up over the boxes when it opens.
- Typing is smoother, mostly noticed on iPhone: the page no longer resizes each time the keyboard's suggestion bar
  changes (that made the screen jump about), and saving waits for a pause in typing instead of writing every few
  keys. Pop-ups on phones sit near the top of the screen so the keyboard doesn't cover them.
- Gas and GW: **Dry** is now **NGW** (no groundwater) on the screen, the keypad button, the CSV and CMR 21 exports
  and the guides. The state-of-ground choice "Dry" is unchanged.
- Roadmap: soakaway and photo items removed. The company uses Depthlogger and Evidence Collector for those, so
  they're not part of this project's plans.

## 1.8.5 – 16 Dec 2026
In short: The homepage's soakaway and photo buttons open the company's existing apps (Depthlogger, Evidence Collector).

- Homepage: **Soakaway tests** opens Depthlogger and **Site photos** opens Evidence Collector, the apps the company
  already uses. They open in a new tab and keep their own saved data.
- BSL's own Soakaway Testing and Site Photos stay built and tested on every update (at `soak/` and `photo/`) but
  aren't linked from the homepage or guides for now. Their guide pages are kept; the BRE 365 explainer stays in the
  guides as background.

## 1.8.4 – 16 Dec 2026
In short: Ambient readings are now the first and last rows of the CMR 21 Summary table.

- Gas, CMR 21 Summary: the **start ambient** is the first row of the table and the **finish ambient** the last row
  after the holes, with date, time and atmospheric pressure. As single readings, the gases go in the **Steady**
  columns (CH₄, CH₄ LEL, CO₂, O₂) plus CO, H₂S and PID, with Peak left blank; the notes say "single reading
  (TP01)" (and anything outside the normal ambient range). Replaces the separate block from 1.8.3.
- The ambient reading now has a PID box.
- GitHub: the publish step is allowed to read the website package it has just made (`actions: read` in
  `pages.yml`). Without it, publishing failed with "No artifacts named github-pages". First version checked and
  published on GitHub with all 19 checks passing.

## 1.8.3 – 16 Dec 2026
In short: Gas follows TP01 (reading times, start and finish ambient); soak back to metres with top and bottom pit sizes.

Gas Monitoring, matched to BSL's TP01 (Technical Protocol for Ground Gas Monitoring):
- **Gas readings at 0:00, 0:30, 1:00, then every minute**, and steady after **3** identical readings in a row
  (was every 30 s, and 5 in a row). Flow is still every 30 s. Settings → Gas run can switch back to a fixed interval.
- **Site ambient air at the start and finish of the visit**, at the top of the round: one reading each with its
  time (no peaks), a tag if outside TP01's normal ranges, and a reminder once every hole is done. On the CMR 21
  **Summary** sheet (moved into the table in 1.8.4).
- **Water drawn up the tubing:** a quiet option with the cover and tap condition, showing TP01's steps, and noted
  in the export.
- The gas guide follows TP01.

Soakaway Testing:
- **Back to metres** throughout (no mm).
- **Length and width at the top and at the bottom**, used as measured (no averaging): the sides are taken as
  straight slopes between them, so the volume drained and the soakage area follow the pit's real shape. Leave the
  bottom blank for vertical sides (plain BRE 365). The Excel shows the pit's size at each level and the formulas
  behind it; checked against a hand calculation and LibreOffice.
- **Stone fill is now an option**, not one of the main buttons: open pit is the normal case.
- Fixed: a finished, valid test could send the screen back to home (from 1.8.2).

## 1.8.2 – 16 Dec 2026
In short: Soakaway Testing follows TP04: the reading schedule with reminders, mm from the datum bar, top and base sizes.

Soakaway Testing, matched to BSL's TP04 (Technical Protocol for Soakaway Tests):
- **Reading schedule:** under the clock, the next reading due on the TP04 schedule (every 30 s to 5 min, every
  minute to 10 min, every 5 min to 30 min, every 15 min to 1 h, then every 30 min) and any missed. A beep and buzz
  when a reading is due; *Reminders* turns it off. Extra readings can still be taken at any time.
- Depths in mm below the datum bar (replaced by metres in 1.8.3).
- Pit size at the top and at the base, averaged (replaced in 1.8.3: used as measured).
- **Notes with the time** in one tap: Wall collapse, IBC / bowser refilled, Rain, or your own words.
- **Water used** (litres) and the clock start time for each test.
- **2-hour minimum:** a reminder while the test runs, and a question if it's finished before 2 hours without
  passing 25% full.
- With stone fill, a reminder to dip inside a standpipe in the centre of the pit.
- **Excel:** length and width at top and base (the average worked out by formula), start time, water used, and
  every reading in m and mm with the TP04 time it was taken for. Checked: it recalculates to the same f.
- The soakaway guide now follows TP04.

## 1.8.1 – 16 Dec 2026
In short: The roadmap is now on GitHub and the website: what each version number means and the road to 2.0.

- **Roadmap** (`ROADMAP.md`, and Guides → Roadmap on the website): what major, minor and patch numbers mean, the
  headstones (1.x beta, 2.0 distribution for all staff, 3.0 company-owned, 4.0 connected), and the checklists for
  1.8 preparation, the 1.9 field trial and 2.0.
- The 1.9 field trial ends when its checklist is covered, not after a set number of weeks.
- Linked from the homepage, the What's new page and the README.

## 1.8 – 16 Dec 2026
In short: Report a problem and Leave a review in every app; patch notes; guides for changing the code.

For everyone:
- Settings → **Feedback**: **Report a problem** and **Leave a review**. Each opens an email that's already written,
  with the app version, phone type and any recent errors added at the bottom, so nobody needs to know them. The text
  is also copied, in case no email app opens (paste it into Teams instead). No GitHub account needed.
- The "Something went wrong" screen has a Report a problem button too.
- **Patch notes**: every version now has a one-line summary. They're listed at the top of the What's new page, the
  app shows the latest one after updating, and Settings → About shows what's new in this version.

For whoever works on the code:
- `docs/how-the-code-fits-together.md` and `docs/how-to-make-a-change.md`, linked from the README.

## 1.7 – 15 Dec 2026
In short: Soak reading checks, undo and a drained bar; photo sets show whether they're exported; a What's new page.

Soakaway Testing:
- A depth below the pit base isn't saved (with a message to check it). A reading higher than the last one asks
  "Is that right?" first. The time is still taken the moment Save is tapped.
- **Undo last reading** button while a test runs (asks first).
- Quick porosity buttons: Open pit (1) or Gravel / stone filled (0.3).
- Bar under the clock showing how much of the pit has drained, with the 25% and 75% marks.
- The screen stays on while a test is running.

Site Photos:
- The app remembers when each set was exported. Sets show **exported**, **not exported** or **changed since
  export** (a photo added, removed or re-described after exporting), in the list and on the Export page.
- The Delete set box says when the PowerPoint and zip were made.
- Settings → **Free up space**: photo count, a warning about sets not fully exported, and a button to delete
  exported sets older than 30 days (asks first; sets not exported are never included).

For everyone:
- **What's new** page on the website (this list), linked from the homepage and every app's Settings.
- After an update, each app says once which version it's now on.
- Settings → About now describes the right app in Soakaway Testing and Site Photos (it said GW Monitoring).

Behind the scenes:
- GitHub's checks give a failed check one more try before stopping the update, as GitHub's computers are
  sometimes slow. A real fault fails both times. Time limits added so a stuck check can't run for hours.
- New automatic checks: the soak keypad guards and undo, export tracking, and clearing exported photo sets.

## 1.6 – 15 Dec 2026
In short: Photoboard: general photos first, then a new page for each hole.

Site Photos:
- Photoboard order: general photos (no hole) all together first, then each hole in name order, and every hole starts
  on a new page. Photo numbers follow that order, in the app, the PowerPoint and the photos zip alike.
- In the app, photos are shown under headings: General, then each hole.

## 1.5 – 15 Dec 2026
In short: Photoboard PowerPoint matches the company layout; optional GPS position on photos.

Site Photos:
- PowerPoint now matches the company photoboard: A4 landscape, 2 × 2 photos with "Photo N – date time" under each,
  grey panel with "Photo Descriptions" boxes, the Brownfield Solutions logo, CLIENT / JOB NO. / JOB NAME /
  PHOTOBOARD TITLE boxes and the page number. The logo is used only in the exported file, never in the apps.
- Optional GPS position with each photo (shown as British National Grid easting/northing with the accuracy in
  square brackets, plus the standard note on the slide). Tap the 📍 button to turn it off.
- Client comes from the site page; the photoboard title from the set.

## 1.4 – 15 Dec 2026
In short: Soak tests default to trial pits; Site Photos takes general photos with less structure.

- Soakaway Testing: new sites default to trial pits (TP).
- Site Photos: less structure. No "type of work" to pick; the quick descriptions now cover general photos
  (site overview, working, plant, weather and ground conditions, environment, access, welfare, hazards, services) as
  well as hole photos. Picking a hole is optional ("None / general"), and a site can mix hole types (TP, BH, WS ...).
  Optional title when starting a set.

## 1.3 – 15 Dec 2026
In short: New Soakaway Testing and Site Photos apps; storage built for years of use; guides on the website.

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
In short: Tidier on small screens; the code split into smaller, clearer files.

For people using the apps:
- Long site names in the top bar now shorten with … instead of running off the screen.
- On small phones, the long export buttons wrap onto two lines instead of being cut off.

Behind the scenes:
- The two biggest files split by job: `gas/actions.js` → `hole-screen`, `hole-sections`, `runs`, `settings`; run maths and per-hole results moved out of `core/rounds.js` into `gas/run-maths.js` and `gas/results.js`. No file is over 500 lines.
- GW Monitoring is smaller again (115 KB): it no longer carries the gas run maths or results.
- New automatic checks: every screen of a full round at 7 sizes (small phone to big PC, upright and sideways), a keyboard-only round on PC, and storage safety (two tabs, damaged data, storage full or nearly full).
- A key to the short names used in the code (S, A, v, r ...) at the top of `core/config.js`; the two most cryptic names renamed.

## 1.1 – 14 Dec 2026
In short: Initials always in capitals; a flow run ends on one zero; readable source with automatic tests.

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
In short: Gas and GW split into two apps, published on GitHub.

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
