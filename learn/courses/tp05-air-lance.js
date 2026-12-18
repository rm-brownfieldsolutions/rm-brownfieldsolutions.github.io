// Course: TP05 Technical Protocol, Air Lance Testing.
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp05', code: 'TP05', colour: 'gas', title: 'Air lance testing',
  source: 'TP05 Technical Protocol, Air Lance Testing',
  blurb: 'Checking gas membrane seams: kit checks, pressures, safe use of compressed air.',
  units: [
    { title: 'Before you start', about: 'What the test is for, competence and kit checks', lessons: [
      { id: 'tp05-what', title: 'What and why', items: [
        { type: 'teach', title: 'Finding unbonded seams', text: [
          'Air lancing checks the **seams of installed ground gas membranes** as part of verifying the gas protection (CIRIA C735).',
          'A jet of air at **50 psi (345 kPa)** through a **4.8 mm nozzle**, held **no more than 50 mm** from the seam edge, lifts any loose edge or makes ripples where the seam isn\'t bonded (ASTM D4437).',
          'Whether air lancing is needed is set out in the site\'s **Verification Plan**.'] },
        { type: 'choice', q: 'What does air lance testing find?', ref: 'Introduction', options: ['Unbonded areas in membrane seams', 'Gas concentrations under the slab', 'Holes in drainage pipes', 'Concrete strength'], answer: 0 },
        { type: 'match', q: 'Match the test settings', ref: 'Methodology', pairs: [['Air pressure', '50 psi (345 kPa)'], ['Nozzle', '4.8 mm'], ['Distance from the seam edge', 'No more than 50 mm'], ['Standard', 'ASTM D4437']] },
        { type: 'choice', q: 'What tells you a seam may be unbonded?', ref: 'Methodology', options: ['A loose edge or ripples in the seam', 'The membrane changes colour', 'A hissing sound from the compressor', 'The seam gets warm'], answer: 0 },
        { type: 'choice', q: 'Where is it decided that a job needs air lance testing?', ref: 'Introduction', options: ['The Verification Plan for the gas protection', 'The weather forecast', 'The compressor manual', 'Whoever is on site'], answer: 0 },
      ] },
      { id: 'tp05-ready', title: 'Competence and kit checks', items: [
        { type: 'spot', q: 'Before you can use the kit on your own, which of these are required? Tap each one.', ref: 'Training and Competence', lines: [
          { t: 'A certificate in working safely with compressed air', bad: true, why: 'Required (for example the BCAS course).' },
          { t: 'Read and understood section 4.2 of ASTM D4437', bad: true, why: 'Required.' },
          { t: 'A full driving licence' },
          { t: 'Read and understood the compressor manual and the RAMS', bad: true, why: 'Required, then a training record countersigned by a senior.' },
          { t: 'A CSCS gold card' }] },
        { type: 'order', q: 'Checks before use: put them in order', ref: 'Prior to Use', steps: [
          'Check the guards are in place and secure', 'Inspect hoses, couplings, air gun and gauges for defects', 'Push the couplings home so none are loose',
          'Make sure there\'s good ventilation for the petrol engine'] },
        { type: 'choice', q: 'You find a cracked hose. What now?', ref: 'Prior to Use', options: ['Tell a senior and don\'t use the kit until it\'s repaired', 'Tape it and carry on', 'Use it at lower pressure', 'Carry on and report it after'], answer: 0 },
        { type: 'choice', q: 'In the van, the compressor should be…', ref: 'Equipment', options: ['Strapped to anchor points with ratchet straps', 'Loose, so it\'s easy to lift out', 'On the passenger seat', 'Running, to save time'], answer: 0 },
        { type: 'spot', q: 'Which PPE is the minimum for air lancing? Tap each one.', ref: 'PPE Requirements', lines: [
          { t: 'Ear defenders', bad: true, why: 'Compressors are louder than 70 dB(A).' },
          { t: 'Safety goggles', bad: true, why: 'Required.' },
          { t: 'Manual handling gloves', bad: true, why: 'Task-specific gloves are required.' },
          { t: 'A respirator' },
          { t: 'Safety boots, hi-vis and hard hat', bad: true, why: 'BSL minimum PPE.' }] },
      ] },
    ] },
    { title: 'On site', about: 'Safe use, the small-vessel kit, and reporting', lessons: [
      { id: 'tp05-safe', title: 'Compressed air safety', items: [
        { type: 'tf', q: 'Compressed air can penetrate the skin.', answer: true, ref: 'Key rules', why: 'Never point the blow gun at yourself or anyone else, and cover all cuts.' },
        { type: 'choice', q: 'Before disconnecting hoses or moving to another site…', ref: 'Key rules',
          options: ['Turn off the air at the machine outlet and let all the pressure out', 'Disconnect quickly while it\'s running', 'Bend the hose to stop the air', 'Nothing special'], answer: 0, why: 'A loose pressurised hose can whip and hit people.' },
        { type: 'tf', q: 'The air lance is handy for blowing dust off the membrane before inspection.', answer: false, ref: 'Key rules', why: 'It isn\'t to be used for general cleaning.' },
        { type: 'number', q: 'BSL\'s receiver is 50 litres at up to 3.5 bar. Pressure × capacity in bar litres?', answer: 175, unit: 'bar litres', ref: 'Legal Requirements',
          why: '50 × 3.5 = 175. Below 250 bar litres, so no written scheme of examination is needed, but it\'s checked often and only used with no defects.' },
        { type: 'choice', q: 'With the compact compressor and small expansion vessel, the lance pressure may be trimmed to…', ref: 'Variation for smaller vessel',
          options: ['40 psi, giving about 20 minutes\' run time', '20 psi', '60 psi', 'It can\'t be changed'], answer: 0, why: 'Set with the knurled wheel by the gauge on the lance.' },
      ] },
      { id: 'tp05-day', title: 'Verification visit', items: [
        { type: 'scenario', title: 'Plot 12 membrane', intro: ['The groundworker has finished the gas membrane on plot 12. You\'re there to air lance the seams before the slab is poured.'], steps: [
          { say: 'At the van, one coupling on the hose won\'t click fully home.', q: 'What do you do?', options: [
            { t: 'Don\'t use it; tell a senior and get it fixed or swapped', ok: true, why: 'Couplings must be pushed home and not loose. With a defect, the kit isn\'t used.' },
            { t: 'Use it; it\'s nearly in', why: 'A loose coupling can blow off and the hose can whip.' },
            { t: 'Hold it in place while testing', why: 'Defective kit isn\'t used.' }] },
          { say: 'Kit swapped and working. You start on the first seam.', q: 'How do you hold the lance?', options: [
            { t: 'At the upper seam edge, no more than 50 mm away, at 50 psi', ok: true, why: 'As ASTM D4437 sets out.' },
            { t: 'About 300 mm away so you can see more', why: 'Too far: the jet won\'t lift an unbonded edge. Within 50 mm.' },
            { t: 'Pointing straight down onto the membrane', why: 'Direct it at the seam edge, where a loose edge would lift.' }] },
          { say: 'Halfway along a seam the edge lifts and ripples.', q: 'What now?', options: [
            { t: 'Mark it and tell the site manager or client so it can be fixed, then retest it', ok: true, why: 'Non-conformances are reported, put right, then retested.' },
            { t: 'Press it down by hand', why: 'That isn\'t a repair. It needs fixing by the installer and retesting.' },
            { t: 'Note it in your report next week', why: 'Tell the site manager or client on the day so it can be rectified.' }] },
          { say: 'All seams on plot 12 are done; the repair has been retested and passed.', q: 'Before you leave?', options: [
            { t: 'Report the results to the site manager or client, then make the kit safe: air off and pressure released', ok: true, why: 'Report before leaving site, and never disconnect a pressurised hose.' },
            { t: 'Just leave; the report goes by email', why: 'TP05 says report to the site manager or client before leaving.' },
            { t: 'Disconnect the hoses while the compressor cools', why: 'Turn the air off and expel the pressure first.' }] },
        ] },
      ] },
    ] },
  ],
});
