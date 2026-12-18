// Course: TP09 Technical Protocol for Pocket Penetrometers.
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp09', code: 'TP09', colour: 'earth', title: 'Pocket penetrometer',
  source: 'TP09 Technical Protocol for Pocket Penetrometers',
  blurb: 'A quick strength check on clay: method, kg/cm² to kPa, strength terms.',
  units: [
    { title: 'Using it', about: 'Method, reading and strength terms', lessons: [
      { id: 'tp09-how', title: 'Method and reading', items: [
        { type: 'teach', title: 'Quick and indicative', text: [
          'A quick indication of the **undrained shear strength** of soft to stiff clay. Not for sandy, gravelly, organic or very dry soil.',
          'Zero the scale bar, press in **straight** and steadily until the **groove (6.4 mm)** is level with the surface, and read the top of the scale bar.',
          'The scale is in **kg/cm²**. **× 50 = kPa**. Do it **three times** at each location (not the same spot) and average.'] },
        { type: 'number', q: 'The scale reads 1.6 kg/cm². What is that in kPa?', answer: 80, unit: 'kPa', ref: 'Reading of Penetrometer Scale', why: '1.6 × 50 = 80 kPa.' },
        { type: 'number', q: 'Three readings: 1.0, 1.2 and 1.1 kg/cm². Average in kPa?', answer: 55, tol: 0.05, unit: 'kPa', ref: 'Method 9', why: 'Average 1.1 kg/cm² × 50 = 55 kPa.' },
        { type: 'choice', q: 'How far do you push it in?', ref: 'Method 5', options: ['Until the groove line (6.4 mm) is level with the surface', 'Until it stops', '25 mm', 'Just touching'], answer: 0 },
        { type: 'tf', q: 'You can test the same spot again to check a reading.', answer: false, ref: 'Points to be Aware of 6', why: 'Disturbed soil skews results. Use a fresh spot.' },
        { type: 'choice', q: 'It won\'t reach the groove without forcing it. What do you do?', ref: 'Points to be Aware of 7', options: ['Don\'t force it: record refusal or use another test', 'Lean on it', 'Use a hammer', 'Record the reading anyway'], answer: 0 },
      ] },
      { id: 'tp09-terms', title: 'Strength terms', items: [
        { type: 'teach', title: 'From kPa to words (BS EN ISO 14688-2)', text: ['Use the in-situ result to describe the strength:'],
          table: { cols: ['Strength', 'Undrained shear strength'], rows: [['Extremely low', 'under 10 kPa'], ['Very low', '10–20 kPa'], ['Low', '20–40 kPa'], ['Medium', '40–75 kPa'], ['High', '75–150 kPa'], ['Very high', '150–300 kPa']] } },
        { type: 'match', q: 'Match the strength to the description', ref: 'Analysis of Results', pairs: [['15 kPa', 'Very low'], ['30 kPa', 'Low'], ['60 kPa', 'Medium'], ['120 kPa', 'High']] },
        { type: 'choice', q: 'The average reading is 2.0 kg/cm². How is the strength described?', ref: 'Analysis of Results', options: ['Medium', 'High', 'Very high', 'Low'], answer: 1, why: '2.0 × 50 = 100 kPa: high (75–150).' },
        { type: 'tf', q: 'A pocket penetrometer result is enough on its own to describe the soil\'s strength.', answer: false, ref: 'Points to be Aware of 3', why: 'It\'s indicative. Consider it alongside SPT, shear vane or CPT data.' },
      ] },
      { id: 'tp09-day', title: 'On the job', items: [
        { type: 'scenario', title: 'Testing in a trial pit', intro: ['The excavator has opened a trial pit to 1.8 m in brown clay. You want pocket penetrometer readings at 1.0 m and 1.5 m.'], steps: [
          { q: 'How do you get to the clay at 1.5 m?', options: [
            { t: 'From the bucket: test a large fresh block the excavator brings up, without going into the pit', ok: true, why: 'Do not enter trial pits to take readings.' },
            { t: 'Climb in quickly while the driver waits', why: 'Never enter a trial pit for readings.' },
            { t: 'Lie on the edge and reach down', why: 'Stay out and away from the edge. Test from the bucket.' }] },
          { say: 'The first push goes in at an angle and the barrel bends slightly sideways.', q: 'What do you do?', options: [
            { t: 'Discard it and redo it on a fresh spot, pressing straight in', ok: true, why: 'Press perpendicular to avoid side-loading the barrel, and never reuse a spot.' },
            { t: 'Keep the reading', why: 'Side-loading gives a bad reading and can damage it.' },
            { t: 'Redo it in the same hole', why: 'Disturbed soil skews results. Use a fresh spot.' }] },
          { say: 'Readings at 1.5 m: 2.2, 2.4, 2.3 kg/cm². The clay is moist.', q: 'What do you log?', options: [
            { t: '2.2, 2.4, 2.3 kg/cm², average 115 kPa (high), with depth, location and "moist"', ok: true, why: 'Three values, the average (2.3 × 50), and the soil condition.' },
            { t: '2.3', why: 'Log the three values, the average in kPa, and the conditions.' },
            { t: '230 kPa', why: '× 50, not × 100: 115 kPa.' }] },
        ] },
      ] },
    ] },
  ],
});
