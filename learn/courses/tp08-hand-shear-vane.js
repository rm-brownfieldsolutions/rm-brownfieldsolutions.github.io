// Course: TP08 Technical Protocol for Hand Shear Vanes.
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp08', code: 'TP08', colour: 'earth', title: 'Hand shear vane',
  source: 'TP08 Technical Protocol for Hand Shear Vanes',
  blurb: 'Shear strength of clays: which vane, how to turn it, reading the scale.',
  units: [
    { title: 'Using the vane', about: 'Picking the vane, the test and the readings', lessons: [
      { id: 'tp08-how', title: 'How the test works', items: [
        { type: 'teach', title: 'Peak shear strength of clay', text: [
          'The hand shear vane measures the in-situ **shear strength of fine (cohesive) soils**: best in **very soft to firm**, intact, saturated clay.',
          'Zero the dial, push the vane in with as little sideways movement as possible to **3× the vane diameter**, then turn the head **clockwise at one revolution per minute** until it shears.',
          '**Three tests** at each location and depth; the **average of the three** is one result.'] },
        { type: 'order', q: 'Put the test steps in order', ref: 'General Operating Method', steps: [
          'Check the kit for damage and in-date calibration', 'Fit the vane, finger tight', 'Zero the dial', 'Push in to 3× the vane diameter, keeping it straight',
          'Turn clockwise at one turn per minute until it shears', 'Read the strength from the scale'] },
        { type: 'choice', q: 'How fast do you turn the head?', ref: 'Method 5', options: ['One revolution per minute', 'One revolution per second', 'As fast as possible', 'A quarter turn per minute'], answer: 0 },
        { type: 'choice', q: 'How deep does the vane go in?', ref: 'Method 4', options: ['3× the vane diameter', 'Just the tip', '10 cm always', 'As far as it goes'], answer: 0 },
        { type: 'number', q: 'Three readings at one depth: 48, 52 and 50 kPa. What result do you log?', answer: 50, tol: 0.05, unit: 'kPa', ref: 'Method 7', why: '(48 + 52 + 50) ÷ 3 = 50 kPa, with the three readings too.' },
        { type: 'choice', q: 'You hit serious resistance turning the vane. What now?', ref: 'Points to be Aware of 5', options: ['Stop: don\'t risk breaking the vane', 'Use both hands and force it', 'Use the spanner on the head', 'Keep going slowly'], answer: 0 },
      ] },
      { id: 'tp08-vanes', title: 'Which vane, which scale', items: [
        { type: 'teach', title: 'Soft clay: big vane. Firm clay: small vane.', text: [
          'Firm or stronger (**over 45 kPa**): use the **smaller** vane. Very soft to soft (**under 45 kPa**): use the **larger** vane for a more accurate reading.'],
          table: { cols: ['Vane', 'Size', 'Read', 'Multiply by'], rows: [['Pilcon small', '19 mm', 'Outer scale', '1'], ['Pilcon large', '33 mm', 'Inner scale', '1'], ['Control T 16 mm', '16 mm', 'Main scale', '20'], ['Control T 19 mm', '19 mm', 'Main scale', '10'], ['Control T 25 mm', '25 mm', 'Main scale', '5']] } },
        { type: 'choice', q: 'The clay looks very soft. Which Pilcon vane?', ref: 'Use of Different Sized Vanes', options: ['33 mm (large), inner scale', '19 mm (small), outer scale', 'Either', 'Neither: use the Control vane'], answer: 0 },
        { type: 'number', q: 'Control T-vane, 25 mm. The scale reads 9. What is the shear strength?', answer: 45, unit: 'kPa', ref: 'Use of Different Sized Vanes', why: '25 mm Control vane: multiply by 5. 9 × 5 = 45 kPa.' },
        { type: 'number', q: 'Control T-vane, 19 mm. The scale reads 7.5. Shear strength?', answer: 75, unit: 'kPa', ref: 'Use of Different Sized Vanes', why: '19 mm: multiply by 10. 7.5 × 10 = 75 kPa.' },
        { type: 'tf', q: 'Shear vane readings are reliable in very sandy or gravelly clays.', answer: false, ref: 'Points to be Aware of 3', why: 'They\'re less reliable there, and in very stiff clays.' },
        { type: 'choice', q: 'Which strength descriptor wins: the one from how the clay looks, or the vane result?', ref: 'Use of Different Sized Vanes', options: ['The in-situ test result (vane, SPT, CPT)', 'How it looks and feels', 'Whichever is lower', 'The average of the two'], answer: 0 },
      ] },
    ] },
    { title: 'In the pit', about: 'A real test, start to finish', lessons: [
      { id: 'tp08-day', title: 'Testing TP03', items: [
        { type: 'scenario', title: 'Trial pit TP03', intro: ['The excavator has opened TP03. At 1.2 m there\'s a soft grey clay. You have the Control T-vane.'], steps: [
          { q: 'Where do you test?', options: [
            { t: 'A freshly exposed surface, ideally in situ, or a large block straight from the bucket', ok: true, why: 'Readings work best on fresh, undisturbed clay.' },
            { t: 'A small crumb of clay from the spoil heap', why: 'Disturbed and dried soil gives poor readings.' },
            { t: 'Clay that\'s been sitting in a bag since this morning', why: 'Use a freshly exposed surface.' }] },
          { q: 'The clay is soft. Which Control vane?', options: [
            { t: '25 mm (the largest needed), multiply the scale by 5', ok: true, why: 'Soft clay (under 45 kPa): larger vane.' },
            { t: '16 mm, multiply by 20', why: 'Only the largest and second largest Control vanes are needed, and soft clay takes the larger.' },
            { t: '19 mm, multiply by 10', why: 'That\'s for firmer clay (over 45 kPa).' }] },
          { say: 'Scale readings: 4.6, 5.0, 4.8.', q: 'What do you log?', options: [
            { t: '23, 25 and 24 kPa, average 24 kPa', ok: true, why: '× 5 each: 23, 25, 24. Average 24 kPa.' },
            { t: '4.8 kPa', why: 'That\'s the scale, not kPa. Multiply by 5.' },
            { t: '25 kPa, the highest', why: 'Log all three and the average.' }] },
          { say: 'Test done.', q: 'Taking the vane off the extension rod:', options: [
            { t: 'Use both spanners to uncouple it gently, so the spring isn\'t strained', ok: true, why: 'Protects the spring.' },
            { t: 'Twist it off by the dial head', why: 'That strains the spring. Use both spanners.' },
            { t: 'Leave it on and throw it in the bag', why: 'Clean, dry and uncouple it before putting it away.' }] },
        ] },
        { type: 'spot', q: 'A logging sheet. Tap the lines that are wrong.', ref: 'Whole protocol', lines: [
          { t: 'TP03 1.20 m: 23, 25, 24 kPa, average 24 kPa (25 mm Control vane ×5)' },
          { t: 'TP04 0.80 m: one reading, 62 kPa', bad: true, why: 'Three tests per location and depth, averaged.' },
          { t: 'TP05 1.50 m: stiff clay, 33 mm Pilcon vane used', bad: true, why: 'Firm to stiff clay (over 45 kPa) takes the smaller vane.' },
          { t: 'TP06 2.00 m: gravelly clay, readings noted as less reliable' },
          { t: 'Vane put back in the case with clay on it, cleaned next day', bad: true, why: 'Never put it away dirty or wet.' }] },
      ] },
    ] },
  ],
});
