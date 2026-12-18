// Course: TP10 Technical Protocol for the Lightweight Deflectometer (Terratest 4000).
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp10', code: 'TP10', colour: 'earth', title: 'Lightweight deflectometer (LWD)',
  source: 'TP10 Technical Protocol for Lightweight Deflectometer',
  blurb: 'Evd stiffness tests: preparing the spot, the blows, and checking the result on site.',
  units: [
    { title: 'Running the test', about: 'What it measures and how it\'s done', lessons: [
      { id: 'tp10-how', title: 'Setting up and testing', items: [
        { type: 'teach', title: 'Stiffness in a few drops', text: [
          'The LWD gives the **dynamic modulus (Evd)** of subgrade and sub-base layers, to about **600 mm** below the plate, for soils up to **63 mm** grain size.',
          'Dig to the test level (usually below hardstanding and topsoil, check with the PM), make a **smooth, level** surface, with a thin layer of **kiln-dried sand** if needed.',
          'Keep the guide rod **vertical**. Usually **2–3 seating blows**, then **3–5 testing blows**, as the computer says.'] },
        { type: 'order', q: 'Put the steps in order', ref: 'General Operating Method', steps: [
          'Check the kit, battery and calibration', 'Dig to test level and make a smooth, level surface', 'Check the weight slides freely on the guide rod',
          'Connect the computer and fit the guide rod to the plate', 'Switch on, zero and follow the blows', 'Fill in the printout straight away'] },
        { type: 'choice', q: 'The drop weight sticks on the guide rod. What do you do?', ref: 'Method 4', options: ['Lubricate the rod with silicone lubricant on a clean cloth', 'Drop it harder', 'Carry on', 'Use grease from the excavator'], answer: 0 },
        { type: 'choice', q: 'Which surface should you NOT test on?', ref: 'Points to be Aware of 6', options: ['Standing water, loose fill or hardstanding', 'A trimmed level clay surface', 'Compacted sub-base', 'Sand-bedded subgrade'], answer: 0 },
        { type: 'choice', q: 'What goes on the bottom of the printout?', ref: 'Recording the Test',
          options: ['Test name, weather, project number, depth and the layer tested', 'Only the date', 'Nothing, it prints everything', 'Your signature only'], answer: 0, why: 'And mark the location on the exploratory hole plan.' },
        { type: 'choice', q: 'The printer roll runs out mid-test.', ref: 'Points to be Aware of 4', options: ['Write the results from the screen, note to extract the data later, refill the roll', 'Repeat the whole test later', 'Skip that location', 'Estimate it'], answer: 0 },
        { type: 'tf', q: 'To unplug the measuring cable, pull on the cable.', answer: false, ref: 'Points to be Aware of 3', why: 'Never pull the cable, and don\'t trap it in the lid.' },
      ] },
    ] },
    { title: 'Is it a good test?', about: 'Checking Evd and the graph before you leave', lessons: [
      { id: 'tp10-check', title: 'Evd and the graph', items: [
        { type: 'teach', title: 'Two checks in the field', text: [
          '**1. Evd.** Below these (about 2 % CBR), you may still be on topsoil or subsoil: think about testing deeper, and ask the PM or a senior if unsure.',
          '**2. The graph.** Three separate curves with big gaps = the test is still compacting the ground. Do more seating blows. One single curve (three on top of each other) = conclusive. Still separate after lots of compaction = the ground is just weak: consider going deeper.'],
          table: { cols: ['Soil', 'Evd threshold'], rows: [['Sand/gravel (coarse)', '19'], ['Sand (fine)', '18'], ['Crushed stone (6F2, MOT)', '19'], ['Clay', '21']] } },
        { type: 'choice', q: 'Clay subgrade, Evd 14. What should you think?', ref: 'Evd Value Check', options: ['It\'s under 21: am I still on topsoil or subsoil? Consider testing deeper and ask if unsure', 'Fine, write it down', 'Repeat in the same spot until it\'s over 21', 'The kit is broken'], answer: 0 },
        { type: 'tf', q: 'Fine sand, Evd 22: above the threshold.', answer: true, ref: 'Evd Value Check', why: 'Fine sand threshold is 18.' },
        { type: 'choice', q: 'The printout shows three separate curves with clear gaps. Most likely?', ref: 'Graph Interpretation', options: ['The test is still compacting the ground: do more seating blows and retest', 'Perfect result', 'The plate is broken', 'It\'s raining'], answer: 0 },
        { type: 'choice', q: 'After 15 seating blows the curves still don\'t come together. So…', ref: 'Graph Interpretation', options: ['The ground itself is weak: consider testing deeper', 'Do 50 more blows', 'Average them', 'Ignore the graph'], answer: 0 },
        { type: 'match', q: 'Poisson\'s ratio for the spreadsheet', ref: 'Analysis of Results', pairs: [['Crushed stone (6F2, MOT)', '0.15'], ['Clay', '0.40'], ['Sand (fine)', '0.25']] },
      ] },
      { id: 'tp10-day', title: 'Road formation tests', items: [
        { type: 'scenario', title: 'LWD on a new estate road', intro: ['Five LWD tests along a new estate road formation. Soil: clay under 300 mm of topsoil.'], steps: [
          { say: 'At LWD1 the topsoil has been stripped by the machine. Small clods are left on the surface.', q: 'Before placing the plate?', options: [
            { t: 'Remove the loose material and make a smooth level surface, using a thin layer of kiln-dried sand for any unevenness', ok: true, why: 'The plate needs full, even contact.' },
            { t: 'Drop the plate on; the seating blows will flatten it', why: 'Prepare the surface first; loose material gives a false result.' },
            { t: 'Add a thick layer of sand to level it', why: 'Only a thin layer, to fill small irregularities.' }] },
          { say: 'Rain starts while you\'re running the test.', q: 'What about the computer?', options: [
            { t: 'Cover and protect it', ok: true, why: 'TP10: if it rains, protect the testing computer.' },
            { t: 'Carry on; it\'s rugged', why: 'Cover it.' },
            { t: 'Shut the lid on the cable', why: 'Never trap the cable in the lid.' }] },
          { say: 'LWD1 result: Evd 16. The graph shows three separate curves.', q: 'Next?', options: [
            { t: 'More seating blows and retest. If it stays low, consider testing deeper, and ask the PM if unsure', ok: true, why: 'Below the clay threshold (21) and still compacting: both say look again.' },
            { t: 'Record 16 and move to LWD2', why: 'Check it in the field first: both checks point to a problem.' },
            { t: 'Move the plate 2 m and try again on the same layer straight away', why: 'First see whether more seating blows bring the curves together.' }] },
          { say: 'After more blows the curves sit on top of each other. Evd 27.', q: 'Finishing up at LWD1?', options: [
            { t: 'Fill in the printout now, mark the location on the plan, remove the kit and backfill the hole', ok: true, why: 'Fill in the printout straight away, then reinstate.' },
            { t: 'Fill in the printouts at the end of the day', why: 'Do it immediately, so nothing gets mixed up.' },
            { t: 'Leave the hole open for the next person', why: 'Backfill and reinstate as required.' }] },
        ] },
      ] },
    ] },
  ],
});
