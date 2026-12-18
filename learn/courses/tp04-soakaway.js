// Course: TP04 Technical Protocol for Soakaway Tests (work in progress draft).
// TP04 is still a draft, so check these lessons again when it is issued. How to change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp04', code: 'TP04', colour: 'soak', title: 'Soakaway tests (BRE 365)',
  source: 'TP04 Technical Protocol for Soakaway Tests (draft, work in progress)',
  blurb: 'Pit size, filling, three tests, and the on-site 75% / 25% check.',
  units: [
    { title: 'Setting up', about: 'Kit, pit size and measuring', lessons: [
      { id: 'tp04-pit', title: 'Kit and pit size', items: [
        { type: 'teach', title: 'Keep the pit small', text: [
          'Dig to the depth of the proposed soakaway (often **1.5–2.5 m bgl**). Pits **0.30–1.00 m wide** and **1.0–3.0 m long**.',
          'Smaller pits need less water, but are harder to trim. Aim for straight, near-vertical sides and a square, clean base.',
          'Measure **length and width at the top and the base**, and depth from the **datum bar** to the base, always at the same spot on the bar.'] },
        { type: 'choice', q: 'How wide should a soakaway trial pit be?', ref: 'Guidance on Excavation Size', options: ['0.10–0.30 m', '0.30–1.00 m', '1.0–2.0 m', 'As wide as the bucket allows'], answer: 1 },
        { type: 'choice', q: 'And how long?', ref: 'Guidance on Excavation Size', options: ['0.5–1.0 m', '1.0–3.0 m', '3.0–5.0 m', 'Any length'], answer: 1 },
        { type: 'choice', q: 'Which excavator bucket is generally used?', ref: 'Guidance on Excavation Size',
          options: ['300 mm', '450 mm (600 mm for deeper pits)', '900 mm', 'A ditching bucket'], answer: 1 },
        { type: 'choice', q: 'Which measurements are taken before the test?', ref: 'Guidance on Excavation Size',
          options: ['Length and width at top and base, and depth from the datum bar', 'Length at the top only', 'Depth only', 'Width at the base only'], answer: 0,
          why: 'And remeasure before any re-test.' },
        { type: 'choice', q: 'Which of these is NOT on the TP04 kit list?', ref: 'Equipment',
          options: ['IBC or bowser', 'Datum bar', 'Gas meter', 'Dip meter'], answer: 2 },
        { type: 'choice', q: 'What training is needed to use an Aquam water standpipe?', ref: 'Method 5',
          options: ['None', 'The Aquam Water Services Calm Networks course', 'A CSCS card', 'Plant operator ticket'], answer: 1 },
      ] },
      { id: 'tp04-stable', title: 'Unstable pits', items: [
        { type: 'choice', q: 'The pit walls look like they won\'t hold. What does TP04 say?', ref: 'Method 3',
          options: ['Fill the pit with single-size granular fill around a central standpipe', 'Carry on and hope', 'Move to another location without noting it', 'Line it with plastic'], answer: 0 },
        { type: 'tf', q: 'With granular fill, the standpipe goes to the base in the centre of the pit and is kept vertical while filling.', answer: true, ref: 'Method 3',
          why: 'It must be wide enough for a dip meter to pass all the way down.' },
        { type: 'tf', q: 'If tests carry on and the site isn\'t secure, open pits can be left as they are between tests.', answer: false, ref: 'Method 8',
          why: 'Cover and fence them off to prevent falls or drowning.' },
      ] },
    ] },
    { title: 'Running the test', about: 'Filling, readings and repeat tests', lessons: [
      { id: 'tp04-run', title: 'Filling and timing', items: [
        { type: 'order', q: 'Put the test steps in order', ref: 'Method 2–7', steps: [
          'Excavate, then trim and clean the walls and base', 'Place the datum bar and measure the pit', 'Site the IBC or bowser near the pit',
          'Fill the pit quickly without collapsing the walls', 'At the target depth, start the stopwatch and take the first reading'] },
        { type: 'choice', q: 'How should the pit be filled?', ref: 'Method 6',
          options: ['Slowly, over an hour', 'Rapidly (a pump if possible), without collapsing the walls', 'Half-filled only', 'From a hose at mains pressure only'], answer: 1 },
        { type: 'choice', q: 'How many times is the test run in total?', ref: 'Method 9', options: ['Once', 'Twice', 'Three times', 'Five times'], answer: 2,
          why: 'The first test, then repeated twice more, if time and infiltration allow.' },
        { type: 'choice', q: 'Minimum length of a test?', ref: 'Method 9', options: ['30 minutes', '1 hour', '2 hours', '24 hours'], answer: 2,
          why: 'Where possible, run it until the water passes 25 % of the initial depth.' },
        { type: 'choice', q: 'How often are readings taken in the first 5 minutes?', ref: 'Recording the Test', options: ['Every 30 seconds', 'Every minute', 'Every 5 minutes', 'Once'], answer: 0,
          why: 'Then every minute to 10, then 15, 20, 25, 30, 45, 60, 90 minutes and every 30 minutes after.' },
        { type: 'choice', q: 'When is the best time to refill the IBC or bowser?', ref: 'Points to be aware of 2',
          options: ['Straight after starting the test', 'Past the 30-minute mark, when readings are further apart', 'Never during a test', 'In the first 5 minutes'], answer: 1 },
        { type: 'choice', q: 'Part of the pit wall collapses during the test. What do you do?', ref: 'Points to be aware of 1',
          options: ['Note the time', 'Restart the stopwatch', 'Ignore it', 'Add more water'], answer: 0, why: 'A collapse can change the water level.' },
      ] },
    ] },
    { title: 'Checking the result on site', about: 'The 75 % and 25 % effective depths', lessons: [
      { id: 'tp04-calc', title: 'Is it BRE compliant?', items: [
        { type: 'teach', title: 'Three quick sums', text: [
          '• Thickness of water = depth dry − depth to water at time 0',
          '• 75 % effective depth = depth dry − (thickness × 0.75)',
          '• 25 % effective depth = depth dry − (thickness × 0.25)',
          'If the water level drops past the **25 % effective depth** within the test time, the test is BRE compliant.'] },
        { type: 'number', q: 'Depth dry 2.00 m. Depth to water at time 0 is 0.80 m. What is the thickness of water?', answer: 1.2, tol: 0.005, unit: 'm', ref: 'Recording the Test',
          why: '2.00 − 0.80 = 1.20 m.' },
        { type: 'number', q: 'Same pit (depth dry 2.00 m, thickness 1.20 m). What is the 75 % effective depth?', answer: 1.1, tol: 0.005, unit: 'm bgl', ref: 'Recording the Test',
          why: '2.00 − (1.20 × 0.75) = 2.00 − 0.90 = 1.10 m.' },
        { type: 'number', q: 'And the 25 % effective depth?', answer: 1.7, tol: 0.005, unit: 'm bgl', ref: 'Recording the Test',
          why: '2.00 − (1.20 × 0.25) = 2.00 − 0.30 = 1.70 m.' },
        { type: 'choice', q: 'When is the test considered BRE compliant?', ref: 'Recording the Test',
          options: ['When the depth to water passes the 25 % effective depth within the test time', 'When it passes the 75 % effective depth', 'When the pit is empty', 'After 2 hours whatever happens'], answer: 0 },
      ] },
      { id: 'tp04-day', title: 'Soakaway day', items: [
        { type: 'scenario', title: 'SA1', intro: ['The client wants a soakaway test at **2.0 m bgl**. Ground: firm clay over sand and gravel. The excavator has a 450 mm and a 600 mm bucket.'], steps: [
          { q: 'Which bucket?', options: [
            { t: '450 mm', ok: true, why: 'Narrow pits use less water. 600 mm is only for when the depth needs it.' },
            { t: '600 mm, to dig faster', why: 'A wider pit needs more water to fill. Use 450 mm where you can.' },
            { t: 'Whichever is on the machine', why: 'Pick the 450 mm: smaller pits use less water.' }] },
          { say: 'At 1.6 m the sides start to run in the sand and gravel.', q: 'What do you do?', options: [
            { t: 'Finish the pit, then fill it with single-size granular fill around a vertical standpipe in the centre, and note the fill', ok: true, why: 'TP04 for pits that won\'t stay stable. The standpipe must let a dip meter reach the base.' },
            { t: 'Carry on and test the open pit anyway', why: 'A collapsing pit changes the water level and isn\'t safe.' },
            { t: 'Stop at 1.6 m', why: 'The test should be at the depth the client asked for, where it\'s possible.' }] },
          { say: 'Pit finished. Datum bar across the middle.', q: 'What do you measure before filling?', options: [
            { t: 'Length and width at the top and the base, and depth from the datum bar to the base, at one spot on the bar', ok: true, why: 'All of these, always from the same spot on the bar for precision.' },
            { t: 'Depth only', why: 'You need the top and base sizes too for the volume and area.' },
            { t: 'Length and width at the top only', why: 'Top and base, plus the depth from the datum bar.' }] },
          { q: 'How do you fill it?', options: [
            { t: 'Fast, by pump if possible, without washing the walls in', ok: true, why: 'Fill rapidly to the effective depth, but don\'t collapse the sides.' },
            { t: 'Slowly with a hose so the walls stay put', why: 'The inflow should be rapid, so the pit fills in a short time.' },
            { t: 'Half full is enough', why: 'Fill to the target depth.' }] },
          { say: 'Water at target. Stopwatch running. At **35 minutes** the bowser needs refilling for test 2.', q: 'When do you go?', options: [
            { t: 'Now: past 30 minutes the readings are further apart', ok: true, why: 'Refill when the gaps between readings are wider; early readings come first.' },
            { t: 'Straight after the test starts', why: 'The first readings are every 30 s. Those matter most.' },
            { t: 'Only after all three tests', why: 'You need water for the next fills. Go when the readings are spread out.' }] },
          { say: 'At 1 h 10 min part of a wall slumps into the water.', q: 'What do you do?', options: [
            { t: 'Note the time of the collapse and carry on reading', ok: true, why: 'A collapse can change the water level, so the time is noted.' },
            { t: 'Restart the stopwatch', why: 'Keep the test going; note the time instead.' },
            { t: 'Nothing', why: 'Note the time: it may explain a jump in the readings.' }] },
          { say: 'Two hours in, the water still hasn\'t dropped past the 25 % effective depth.', q: 'Stop?', options: [
            { t: 'If you can, keep going until it passes 25 %', ok: true, why: '2 hours is the minimum. Where possible, run until it passes 25 % of the initial water depth.' },
            { t: 'Yes, 2 hours is the test length', why: '2 hours is the minimum, not the target.' },
            { t: 'Add more water', why: 'That would restart the test.' }] },
          { say: 'Test 1 is done. Test 2 is tomorrow and the site isn\'t fenced.', q: 'Before you leave?', options: [
            { t: 'Cover the pit and fence it off', ok: true, why: 'Open pits are a falling and drowning risk to the public and others on site.' },
            { t: 'Leave it open; it\'s in a field', why: 'Unsecured open pits must be covered and fenced.' },
            { t: 'Put a cone next to it', why: 'Not enough. Cover and fence it.' }] },
        ] },
      ] },
      { id: 'tp04-check', title: 'Check the notebook', items: [
        { type: 'spot', q: 'Notes from a soakaway test. Tap the lines that are wrong.', ref: 'Whole protocol', lines: [
          { t: 'Pit 0.45 m wide, 1.8 m long, at the top and at the base' },
          { t: 'Pit 1.2 m wide, 3.5 m long', bad: true, why: 'Pits should be 0.30–1.00 m wide and 1.0–3.0 m long.' },
          { t: 'Depth dry measured at the bar\'s left end; readings taken at the middle', bad: true, why: 'Use the same spot on the datum bar for every measurement.' },
          { t: 'Readings every 30 s to 5 min, every minute to 10, then 15, 20, 25, 30, 45, 60, 90 min' },
          { t: 'Test 1 stopped at 1 h 30, water still high', bad: true, why: 'Tests run for at least 2 hours.' },
          { t: 'Wall collapse at 0:52, time noted' }] },
      ] },
    ] },
  ],
});
