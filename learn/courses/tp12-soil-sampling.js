// Course: TP12 Technical Protocol, Soil Sampling.
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp12', code: 'TP12', colour: 'earth', title: 'Soil sampling',
  source: 'TP12 Technical Protocol, Soil Sampling',
  blurb: 'Representative, labelled, uncontaminated samples: ES, D and B.',
  units: [
    { title: 'Getting it right', about: 'Principles, sample types and cross-contamination', lessons: [
      { id: 'tp12-rules', title: 'Key principles', items: [
        { type: 'teach', title: 'A sample has to represent the layer', text: [
          '**Label** every container: job number, sample name, depth, date.',
          'Record depths as a **range** (0.5–1.0 m, not 0.75 m), so a result can be said to apply to the whole layer.',
          'Make it **composite**: small amounts from several places through the layer, combined. Keep to **one stratum**: never straddle a boundary.'] },
        { type: 'choice', q: 'How do you write the depth of a sample from a made ground layer between 0.5 and 1.0 m?', ref: 'Key Sampling Principles', options: ['0.5–1.0 m', '0.75 m', '1.0 m', 'Made ground'], answer: 0 },
        { type: 'tf', q: 'A sample that takes half sand and half clay across a boundary gives a good average.', answer: false, ref: 'Key Sampling Principles', why: 'Mixing strata makes results unrepresentative and hard to interpret. Sample one stratum.' },
        { type: 'spot', q: 'Labels on today\'s tubs. Tap the ones that are missing something.', ref: 'Key Sampling Principles', lines: [
          { t: 'C6588 · TP01 ES1 · 0.2–0.5 m · 17/12/26' },
          { t: 'TP02 ES1 · 0.3–0.6 m · 17/12/26', bad: true, why: 'No job number.' },
          { t: 'C6588 · TP03 D1 · 17/12/26', bad: true, why: 'No depth.' },
          { t: 'C6588 · TP04 B1 · 1.0–1.5 m · 17/12/26' },
          { t: 'C6588 · 0.5–1.0 m · 17/12/26', bad: true, why: 'No sample name.' }] },
      ] },
      { id: 'tp12-types', title: 'ES, D and B', items: [
        { type: 'match', q: 'Match the sample to what it\'s made of', ref: 'Sample Types', pairs: [
          ['ES (environmental)', 'A 500 g tub, a jar and a vial'], ['D (disturbed)', 'One 500 g tub'], ['B (bulk)', 'A mostly full bulk bag (or more)']] },
        { type: 'match', q: 'Match the sample to what it\'s for', ref: 'Sample Types', pairs: [
          ['ES (environmental)', 'Chemical testing'], ['D (disturbed)', 'Geotechnical testing'], ['B (bulk)', 'Earthworks testing']] },
        { type: 'choice', q: 'Which sample should include the large gravel?', ref: 'Sample Types', options: ['Bulk (B)', 'Environmental (ES)', 'Disturbed (D)', 'None of them'], answer: 0, why: 'Bulks include gravel to be representative. Avoid large gravel in ES and D tubs.' },
        { type: 'choice', q: 'For an ES sample, what are you protecting against?', ref: 'Sample Types', options: ['Cross-contamination and loss of volatiles: fill the tubs as much as possible', 'Breakage only', 'Drying out', 'Mould'], answer: 0 },
        { type: 'choice', q: 'Sampling a stockpile, where do you take the sample from?', ref: 'Stockpile sampling', options: ['Hand dig at least 0.5 m below the surface', 'Scrape the surface', 'The toe of the heap', 'Anywhere it looks typical'], answer: 0, why: 'Avoids dust, debris and wind-blown material such as asbestos.' },
        { type: 'choice', q: 'Unless the PM says otherwise, how often are samples taken in a trial pit?', ref: 'Trial Pits', options: ['At each change in strata, or every metre', 'Only at the base', 'Every 0.25 m', 'Once per pit'], answer: 0 },
      ] },
      { id: 'tp12-day', title: 'Sampling a trial pit', items: [
        { type: 'scenario', title: 'TP05', intro: ['TP05: 0–0.4 m topsoil, 0.4–1.3 m made ground with ash and a hydrocarbon smell, then natural clay to 2.5 m.'], steps: [
          { q: 'Before digging, where do the arisings go?', options: [
            { t: 'On visqueen or a tarp beside the pit', ok: true, why: 'Keeps the spoil off the ground and stops cross-contamination.' },
            { t: 'Straight on the grass', why: 'Use visqueen or a tarp to avoid cross-contamination.' },
            { t: 'Into the skip', why: 'You need them beside the pit to sample and reinstate.' }] },
          { q: 'Sampling the made ground:', options: [
            { t: 'An ES sample from 0.4–1.3 m, combining small amounts from across the layer', ok: true, why: 'One stratum, a depth range, and a composite.' },
            { t: 'One scoop from 0.8 m, recorded as 0.8 m', why: 'Use a range and a composite from across the layer.' },
            { t: 'One sample from 1.0–1.6 m to catch both layers', why: 'That straddles the made ground and the clay.' }] },
          { say: 'Next you want an ES sample of the natural clay at 1.3–1.8 m.', q: 'Your scoop is covered in the smelly made ground. What first?', options: [
            { t: 'Clean the scoop and change gloves', ok: true, why: 'Otherwise contamination would look like it\'s in the clean natural.' },
            { t: 'Carry on; it\'s only a bit', why: 'That\'s exactly how contamination looks more widespread than it is.' },
            { t: 'Wipe it on the grass', why: 'Clean it properly, and change gloves.' }] },
          { say: 'The earthworks engineer also wants a bulk sample of the clay.', q: 'How?', options: [
            { t: 'A mostly full bulk bag (or two), with a white label, cable-tied shut', ok: true, why: 'The weight needed depends on the material and test (QRG 06).' },
            { t: 'A 500 g tub', why: 'That\'s a D sample. Bulks need a bulk bag.' },
            { t: 'A bulk bag with the gravel picked out', why: 'Include the gravel so it\'s representative.' }] },
        ] },
      ] },
    ] },
  ],
});
