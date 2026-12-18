# BSL Learn: how to add or change a lesson

**BSL Learn** is short, game-style lessons on the company's technical protocols: a few questions at a time, XP,
a daily goal and a streak, and wrong answers coming back until they're right. It lives in `learn/` and is
published at `https://rm-brownfieldsolutions.github.io/learn/`.

**It is unlisted.** Nothing on the homepage, the guides, What's new or the roadmap links to it, and it asks search
engines not to list it, so people only find it from the direct link. The repository is public, though, so it is
not secret. A check (`check_learn`) fails if a homepage or guide page links to it. Because the field apps don't
change, adding lessons doesn't need a new version number or a CHANGELOG entry (that would show on the public
What's new page). When it's ready to go public, link it from the homepage and add it to the changelog then.

Progress (XP, streak, finished lessons, mistakes) is saved on the phone or PC only, in that browser.

## How it fits together

```
learn/index.html               the page; one <script> line per course file
learn/learn.js                 the engine: screens, lessons, practice rounds, XP, streak, saved progress
learn/learn-items.js           the question types (how each looks, is checked and explained)
learn/learn-drills.js          the practice gym: questions made fresh with new numbers every time
learn/learn.css                how it looks (same glass look as the field apps; text follows the phone's text size)
learn/courses/tp01-gas.js      one file per technical protocol: plain data, no code
learn/courses/tp07-groundwater.js
learn/courses/tp04-soakaway.js
```

`build.py` copies `learn/` to `site/learn/` and adds a small service worker so it opens with no signal once visited.

## Adding a new protocol (a new course)

1. Copy `learn/courses/tp04-soakaway.js` to e.g. `learn/courses/tp02-something.js` and change the top part:
   `id` (short, unique, e.g. `tp02`), `code` (shown on the badge), `colour` (`gas`, `gw`, `soak` or leave out for
   the company blue), `title`, `source` (the protocol's full name, revision and date), `blurb`.
2. Add one line to `learn/index.html`, next to the others: `<script src="courses/tp02-something.js"></script>`
3. Write the units and lessons (below). Run `python3 tests/run_tests.py check_learn`: it checks every question
   is complete and plays every lesson through.

## Units, lessons and questions

A course has **units** (the coloured bands), each with **lessons** (the circles on the path). Keep a lesson to
3–7 questions: two minutes on a phone. Each lesson needs an `id` that never changes once published (progress is
saved against it), e.g. `tp02-setup`. Lessons open one after another; people can unlock the lot if they already
know it.

Every question can have `ref` (which part of the protocol it comes from, shown under the answer, so it can be
checked when the protocol is revised) and `why` (one sentence shown after answering). `**bold**` works in text.

| type | what the person does | fields |
|---|---|---|
| `teach` | reads a tip card (no score) | `title`, `text`: a list of paragraphs; start a line with `• ` for a bullet |
| `choice` | picks one answer (shown shuffled) | `q`, `options` (list), `answer`: number of the right option, **counting from 0** |
| `tf` | true or false | `q`, `answer`: `true` or `false` |
| `order` | puts steps in order | `q`, `steps`: written in the **right** order (they're shuffled on screen), 3–6 steps |
| `match` | matches pairs | `q`, `pairs`: `[['left', 'right'], ...]`, 3–5 pairs, short text |
| `number` | types a number | `q`, `answer` (a number), `unit`, `tol` (allowed difference, e.g. `0.005`), `hint` |
| `row` | taps a row of a meter screen or record sheet ("where did it become steady?") | `q`, `table`, `answer`: the row number, **counting from 0** |
| `spot` | taps every line with a mistake in it | `q`, `lines`: `[{ t: 'text' }, { t: 'text', bad: true, why: 'what is wrong' }]` |
| `scenario` | a site story, one decision at a time (best for teaching judgement) | `title`, `intro`, `steps` (below) |

Any `choice`, `tf`, `number` or `teach` can also show a **table** above it, like the meter screen:
`table: { cols: ['Time', 'CO₂ %'], rows: [['0:00', '6.2'], ['0:30', '5.4']], note: 'optional small print' }`.

### Scenarios: practising the thinking, not just the facts

A scenario walks through a real job. Each step can add to the story (`say`), show a `table`, and asks a question
with 2–4 options. **Exactly one option has `ok: true`**, and **every option has a `why`**: the why on a wrong
option is the most useful part, because it explains the thinking. A wrong answer is tried again on the spot, so
the story stays in order.

```js
{ type: 'scenario', title: 'BH09', intro: ['Flow is done at BH09 and you start the gas run.'], steps: [
  { say: 'Ten minutes in, CO₂ is still creeping up.', q: 'What now?', options: [
    { t: 'Call the PM or a senior straight away', ok: true, why: 'Over 10 minutes without settling needs the PM.' },
    { t: 'Record the last reading as steady', why: 'It isn\'t steady, so that would be wrong.' }] },
] },
```

Good scenarios come from real jobs: what went wrong, what a senior would have done, the judgement call a new
starter gets wrong. Keep each step to one decision.

### The practice gym (drills)

`learn-drills.js` holds drills that make a new question every time, with random but realistic numbers (gas runs,
ambient air, GSV, purge volumes, stabilisation readings, soakaway depths). Each drill is a `make()` function that
returns a question in the formats above. `check_learn_drills` makes thousands of them and works the answers out
again to check they're right, so add a check there for any new drill.

Example:

```js
{ type: 'choice', q: 'How often are flow readings taken?', ref: 'Flow Readings 3',
  options: ['Every 10 seconds', 'Every 30 seconds', 'Every minute', 'Once only'], answer: 1,
  why: 'Every 30 seconds until stable.' },
```

## Writing good questions

- Take every fact from the protocol itself, and put the section in `ref`. If the protocol doesn't say it, leave it out.
- Wrong options should be believable mistakes, not jokes, so the question teaches something.
- Ask what someone would actually do on site ("Your ambient O₂ reads 19.2 %. What do you do?") more than definitions.
- When a protocol is revised, update the `source` line and check each `ref`.
- Changing a question's wording is fine. Removing or reordering questions inside a published lesson only clears
  that question from people's "mistakes" list; it doesn't lose their progress.

## The two games (learn/learn-play.js)

- **Quick-fire** takes every `tf` question from the courses, plus fresh true/false drills (ambient, stable, soak).
  So any new true/false question you write turns up there too. Write a good `why`, because a miss shows it.
- **Live gas meter** simulates TP01 gas runs: a normal run (call steady at the 3rd identical reading), water up
  the tubing (stop the pump), and a run that never settles (call the PM at 10:00). The run shapes come from
  `gasRun()` in learn-drills.js.
- Effects (sparks, confetti, screen slides) live in learn-fx.js and the end of learn.css. They are switched off
  when the phone asks for reduced motion.
- **Site day** (`siteDay()` at the end of learn-drills.js) plays one whole gas visit: the pressure trend, the
  ambient air, flow then gas at BH01, the GSV from those same numbers, a twist at BH02 (water up the tubing or a
  seized cover), a dip at BH03 and the end-of-visit order. It runs as a drill round, so it uses the normal
  question types. Any item can carry `kick: '…'` to replace the small heading above the question.
- **Check the field sheet** (drill `sheet`): meter readings plus a colleague's write-up with 1 to 3 slips to find
  (peak vs steady, lowest O₂, steady too early, opening flow used as steady flow, GSV from the wrong flow,
  water level to the millimetre, ambient only at the start).
- **Mistakes come back spaced out**: a missed question is due again the same day, then after 1, 3 and 7 days
  each time it's right first go. Three in a row and it drops off the list. Stored in `P.missed` as `{ b, due }`.
