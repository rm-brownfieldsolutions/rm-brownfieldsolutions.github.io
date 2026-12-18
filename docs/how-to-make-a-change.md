# How to make a change

Step-by-step recipes for the changes that come up most. (Lessons in BSL Learn: see
[How to add a lesson](how-to-add-a-lesson.md).) Read
[How the code fits together](how-the-code-fits-together.md) first: it explains `S`, `A`, `save()` and `render()`,
which every recipe below uses.

## Every change, every time

1. **Make the change** in `src/` (or `guide/`, `homepage/`).
2. **Run the build and tests on a PC** if you can (Python 3 and Chrome):
   ```
   python3 build.py              # makes site/ ; open site/index.html to try it
   python3 tests/run_tests.py    # the same checks GitHub runs (about 15 minutes)
   python3 tests/run_tests.py check_soak_test     # or just one check by name
   ```
3. **Raise the version** in `VERSION`, following the rules in [ROADMAP.md](../ROADMAP.md): fixes only → patch
   (`1.8` → `1.8.1`), something new → minor (`1.8.1` → `1.9`), a headstone → major (`2.0`).
4. **Add an entry at the top of `CHANGELOG.md`**, under the "Road to 2.0" list:
   ```
   ## 1.9 – 20 Jan 2027
   In short: one line a field engineer would understand.

   - The detail, in plain words: what's different for the person using the app.
   ```
   The "In short" line is the patch note: the apps show it after updating, and it heads the What's new page.
5. **Upload to `main`.** Watch the **Actions** tab: *check* then *publish*. A red cross means a check failed: open it,
   and the failed step says which check and why. The live website stays on the last good version until it's fixed.

**Never put real site data, backups or client names in the repository.** It is public.

## Recipes

### Change some wording on a screen
Search `src/` for the words (most editors: Ctrl+Shift+F). They're in the screen function that draws it, e.g.
`vSoak()` in `soak/test.js`. Change the text, build, look.

### Change a default (hole prefixes, app name, button words)
`APPINFO` at the top of `src/core/config.js`. Example: the soak app's hole prefixes are `pfx: ['TP', 'SA', 'SK']`,
and the first one is the default.

### Add a quick description to Site Photos
`PHOTO_TAGS` at the top of `src/photo/set.js`. Add the words to the `General` or `At a hole` list. (People can also
add their own in Settings → My quick descriptions, with no code change.)

### Add a button that does something
1. In the screen's HTML, add `<button class="btn" data-a="myaction">Do it</button>`.
2. Next to that screen's other handlers, add:
   ```js
   A.myaction = el => {
     const v = visit(S.ui.visit);   // the round on screen
     // ... change v ...
     save(v.id);
     render();
   };
   ```
3. If only one app has the button, keep the handler in that app's folder (e.g. `src/soak/`).
4. Add a line to a check in `tests/run_tests.py` that taps it and checks the result.

### Ask a question before doing something
Use `ask()`: it shows a dialog and waits for the answer.
```js
const r = await ask('Delete this?', '<p>This can\'t be undone.</p>', [
  { l: 'Keep it' },
  { l: 'Delete', v: 1, c: 'warn' },
]);
if (!r) return;   // they tapped Keep it, or closed the dialog
```
Inputs inside the dialog with `data-m="name"` come back in `r.vals.name`.

### Change a calculation
Soak maths is all in `src/soak/calc.js`; gas run maths in `src/gas/run-maths.js`. Change it there, then check the
worked example still comes out right (`check_soak_test` checks f = 7.46 × 10⁻⁵ m/s). If the Excel export
repeats the calculation as formulas (`soak/export.js`), change the formula too, so the file and the app agree.

### Change an export layout
- Photoboard: `src/photo/pptx.js`. Positions and sizes are in inches through `IN()`; the comments name each box.
- Soak Excel: `src/soak/export.js` (cells, formulas and the notes beside them).
- Gas CMR 21: the form itself is `templates/CMR21.xlsx`. Edit it in Excel, keep cell positions, and read the notes
  at the top of `tools/cmr21_template.py`.

Open the new file in the real program (PowerPoint, Excel) before publishing.

### Add or change a guide page
`guide/` is plain HTML: copy an existing page, keep the `<link rel="stylesheet" href="guide.css">` line, and link
it from `guide/index.html`. The build checks that every link works.

### Change where feedback emails go
`FEEDBACK_TO` near the top of `build.py`.

### Add a new app
The biggest change, but the pattern is set: copy what Soakaway Testing did.
1. Add an entry to `APPINFO` in `src/core/config.js` and a `MODE` flag (`IS_X`).
2. Add the app to `APPS` in `build.py` (folder, colour, icon, files).
3. Make `src/x/` with its screen (`vX()`), and add it to `screenHtml()` in `core/navigation.js`.
4. Add an icon in `icons/`, a card on `homepage/index.html` and a guide page.
5. Add it to `check_refs.mjs` (which shared files it takes) and to the tests.

## If something goes wrong

- **Red cross on GitHub:** nothing went live. Open the failed run → the red step → the last lines say which check
  failed. Fix and upload again.
- **Something already live is broken:** put the previous version's files back (the previous upload is in the
  repository's history: *Commits*), raise the version number and upload. Phones update on their next open.
- **Someone's data looks wrong:** ask them to export a backup first (Export → Backup file). Nothing in the apps
  deletes data without asking.
