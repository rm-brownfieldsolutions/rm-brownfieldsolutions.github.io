// Course: TP02 Technical Protocol for Plate Load Tests (Rev 0.1, July 2019).
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp02', code: 'TP02', colour: 'earth', title: 'Plate load tests',
  source: 'TP02 Technical Protocol for Plate Load Tests, Rev 0.1 (July 2019)',
  blurb: 'Kentledge, preparing the test area, load steps, readings and CBR.',
  units: [
    { title: 'Setting up', about: 'Kit, reaction load and the test surface', lessons: [
      { id: 'tp02-kit', title: 'Kit and kentledge', items: [
        { type: 'teach', title: 'Enough weight to push against', text: [
          'The jack pushes up against **kentledge**: usually an excavator, or a box or platform of heavy material.',
          'Its total weight must be **at least 10 % more** than the biggest load you plan to apply.',
          'A 600 mm plate is **0.282 m²**, so 100 kPa needs about **2.8 tonnes**. A wheeled excavator (8–10 t) can usually put less than half its weight on the jack, so expect **about 150 kPa** at most on a 600 mm plate.'] },
        { type: 'choice', q: 'How heavy must the kentledge be?', ref: 'Equipment 1',
          options: ['The same as the maximum test load', 'At least 10 % more than the maximum test load', 'Twice the maximum test load', 'Any excavator will do'], answer: 1 },
        { type: 'number', q: 'Roughly how many tonnes are needed to put 100 kPa on a 600 mm plate?', answer: 2.8, tol: 0.1, unit: 'tonnes', ref: 'Guidance on Excavator Size',
          hint: '0.282 m² × 100 kPa = 28.2 kN, and about 10 kN is a tonne.', why: '0.282 m² × 100 kN/m² = 28.2 kN ≈ 2.8 tonnes.' },
        { type: 'choice', q: 'With a wheeled excavator as kentledge, what\'s the likely maximum pressure on a 600 mm plate?', ref: 'Guidance on Excavator Size',
          options: ['About 50 kPa', 'About 150 kPa', 'About 400 kPa', 'About 1000 kPa'], answer: 1, why: 'Less than half of an 8–10 t machine reaches the jack.' },
        { type: 'choice', q: 'Why use a larger plate where possible?', ref: 'Method 2',
          options: ['It stresses the ground to a greater depth', 'It needs less kentledge', 'It\'s quicker', 'It reads in kPa directly'], answer: 0,
          why: 'Stack smaller plates on top of a large one to stop it flexing.' },
        { type: 'choice', q: 'How many dial gauges does TP02 list?', ref: 'Equipment 6', options: ['1', '2', '3 or 4', '8'], answer: 2 },
      ] },
      { id: 'tp02-prep', title: 'Preparing the test area', items: [
        { type: 'order', q: 'Put the preparation steps in order', ref: 'Method 3–7', steps: [
          'Excavate to test level quickly, last 100 mm by hand', 'Trim off loose material and embedded fragments', 'Protect the area from moisture, sun and weather',
          'Bed the plate on 10–15 mm of clean dry sand', 'Set up the jack and gauges, with a small seating load to adjust'] },
        { type: 'choice', q: 'Digging to test level with an excavator, what does BS 1377 require?', ref: 'Method 3',
          options: ['A bucket without teeth, and the last 100 mm dug carefully by hand', 'Any bucket, as long as it\'s quick', 'Hand dig the whole pit', 'A toothed bucket to loosen the ground'], answer: 0 },
        { type: 'choice', q: 'Why dig to test level as quickly as practicable?', ref: 'Method 3',
          options: ['To limit stress relief, especially in cohesive fills', 'To save hire costs', 'So the sand stays dry', 'To keep the excavator free'], answer: 0 },
        { type: 'choice', q: 'How thick is the sand bed under the plate?', ref: 'Method 6', options: ['None', '10–15 mm', '50 mm', '100 mm'], answer: 1 },
        { type: 'choice', q: 'The seating load used while setting up must be…', ref: 'Method 7',
          options: ['Less than 5 kN/m² for one minute, not recorded', '30 kPa, recorded', 'The first full increment', 'As high as the jack allows'], answer: 0 },
        { type: 'tf', q: 'The deflection measuring system should sit inside the plate\'s zone of influence, close to the plate.', answer: false, ref: 'Method 7',
          why: 'Outside the zone of influence, so the ground moving under the plate doesn\'t move the datum.' },
        { type: 'choice', q: 'Testing below ground, how deep can the pit be?', ref: 'Points to be aware of 5', options: ['No deeper than 600 mm', 'Up to 1.2 m', 'Up to 2 m', 'Any depth'], answer: 0,
          why: 'As shallow as possible, and long and wide enough to do the test.' },
      ] },
    ] },
    { title: 'Running the test', about: 'Load steps, readings and the result', lessons: [
      { id: 'tp02-load', title: 'Load steps and readings', items: [
        { type: 'teach', title: 'Five steps up, then unload', text: [
          'Load in **five increments** of about 30 kPa: **30, 60, 90, 120, 150 kPa**.',
          'Read settlement at **1, 1.5, 2, 2.5, 3, 4 and 5 minutes** after each increment, then **every minute** until movement stops: an average settlement rate **under 0.02 mm per 5 minutes**.',
          'Keep the pressure constant (pump the jack if needed). After the last step, release the pressure and record the **recovery** at the same intervals.'] },
        { type: 'choice', q: 'What are the load increments?', ref: 'Method 8', options: ['10, 20, 30, 40, 50 kPa', '30, 60, 90, 120, 150 kPa', '50, 100, 150, 200 kPa', '150 kPa in one go'], answer: 1 },
        { type: 'choice', q: 'After applying an increment, when are the first readings taken?', ref: 'Method 8',
          options: ['1, 1.5, 2, 2.5, 3, 4 and 5 minutes', 'Every 30 seconds for 10 minutes', 'Every 5 minutes', 'Once, at 5 minutes'], answer: 0 },
        { type: 'tf', q: 'Settlement 2.315 mm at 5 min and 2.330 mm at 10 min. Movement has stopped, so the next increment can go on.', answer: true, ref: 'Method 8',
          why: '0.015 mm in 5 minutes is under 0.02 mm per 5 minutes.' },
        { type: 'tf', q: 'Settlement 3.10 mm at 5 min and 3.16 mm at 10 min. Movement has stopped.', answer: false, ref: 'Method 8',
          why: '0.06 mm in 5 minutes is more than 0.02. Keep reading every minute.' },
        { type: 'choice', q: 'The pressure gauge is dropping during an increment. What do you do?', ref: 'Method 9',
          options: ['Pump the jack to keep the pressure as constant as possible', 'Leave it; it\'s settling', 'Release and start again', 'Move to the next increment'], answer: 0 },
        { type: 'choice', q: 'After the final increment…', ref: 'Method 10',
          options: ['Release the pressure and record the recovery at the same intervals', 'Pack up straight away', 'Add a sixth increment', 'Reset the dial gauges to zero'], answer: 0 },
        { type: 'tf', q: 'Reset the dial gauges to zero at the end of each load increment.', answer: false, ref: 'Recording the Test',
          why: 'Don\'t reset unless you have to. Carry on from the readings at the end of the last increment.' },
      ] },
      { id: 'tp02-cbr', title: 'From settlement to CBR', items: [
        { type: 'teach', title: 'Reading the curve', text: [
          'The spreadsheet plots **pressure against settlement**: big settlement at first, tailing off, then the unload.',
          'The modulus of subgrade reaction **k** is the load that causes **1.25 mm** settlement. If 1.25 mm isn\'t reached, **k = load ÷ settlement**.',
          'CBR comes from k for a 762 mm plate (IAN 73/06): **CBR = 6.1 × 10⁻⁸ × k762^1.733 %**, with a factor for smaller plates.'] },
        { type: 'choice', q: 'What is k read from?', ref: 'Analysis of Results', options: ['The load that causes 1.25 mm settlement', 'The final settlement', 'The recovery', 'The seating load'], answer: 0 },
        { type: 'number', q: 'At 150 kPa the plate only settled 1.0 mm in total. What is k (kN/m² per mm)?', answer: 150, tol: 0.5, unit: 'kN/m²/mm', ref: 'Analysis of Results',
          hint: 'k = load ÷ settlement', why: '1.25 mm wasn\'t reached, so k = 150 ÷ 1.0 = 150.' },
        { type: 'choice', q: 'Which standard is the test carried out in general accordance with?', ref: 'Method 1', options: ['BS 1377: Part 9', 'BRE 365', 'BS 8485', 'BS 5930'], answer: 0 },
      ] },
      { id: 'tp02-day', title: 'Test day', items: [
        { type: 'scenario', title: 'Plate test on a formation', intro: ['You\'re testing a likely road formation at 0.4 m below ground. Reaction: an 8 t wheeled excavator. Rain is forecast this afternoon.'], steps: [
          { q: 'Where do you jack from, with the test below ground?', options: [
            { t: 'The front bucket', ok: true, why: 'Preferred at depth: less packing, and less load on the sides of the pit.' },
            { t: 'The back beam, lifting the wheels off the ground for more weight', why: 'Never lift on the back legs: if the hydraulics creep, the load on the test changes without control.' },
            { t: 'The digging arm, swung out to the side', why: 'An extended arm perpendicular to the machine can tip it while jacking.' }] },
          { say: 'Pit dug, base trimmed by hand. Clouds are building.', q: 'What about the weather?', options: [
            { t: 'Cover the test area and kit as soon as the level is exposed, and keep it covered', ok: true, why: 'Moisture changes, sun and weather all affect the result. Protect it from exposure through to the end.' },
            { t: 'Carry on; rain doesn\'t matter in a plate test', why: 'Wetting the surface changes the ground\'s response.' },
            { t: 'Wait until after the test to cover it', why: 'Protect it as soon as the test level is exposed.' }] },
          { q: 'Setting the dial gauges:', options: [
            { t: 'Equally spaced round the plate, with enough travel, reading as the plate goes down', ok: true, why: 'Spread evenly so tilt averages out, and with travel to spare.' },
            { t: 'All on one side, close together', why: 'They should be equally spaced around the plate.' },
            { t: 'Near the end of their travel, so they read big numbers', why: 'They need plenty of travel for the settlement.' }] },
          { say: 'At 90 kPa, after 5 minutes, the plate is still moving 0.05 mm per 5 minutes.', q: 'What next?', options: [
            { t: 'Keep the pressure steady and read every minute until it is under 0.02 mm per 5 minutes', ok: true, why: 'Readings carry on at 1-minute intervals until movement has stopped.' },
            { t: 'Apply 120 kPa now; 5 minutes is the limit', why: 'Five minutes isn\'t a limit. Wait until movement stops.' },
            { t: 'Reset the gauges and carry on', why: 'Don\'t reset the gauges mid-test.' }] },
          { say: 'The test is done.', q: 'Packing up the dial gauges?', options: [
            { t: 'Clean and dry them, check they move freely, then put them away', ok: true, why: 'Dirty or wet gauges get damaged.' },
            { t: 'Put them away and clean them at the office', why: 'Putting them away dirty or wet damages them.' },
            { t: 'Leave them on the datum bar in the van', why: 'They need cleaning and drying first.' }] },
        ] },
      ] },
    ] },
  ],
});
