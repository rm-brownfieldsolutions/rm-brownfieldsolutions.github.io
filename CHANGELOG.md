# Changelog

Both apps share one source and one version number.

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
