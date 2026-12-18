// Course: TP11 Technical Protocol, Photoionisation Detection Testing (PID headspace).
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp11', code: 'TP11', colour: 'gw', title: 'PID headspace testing',
  source: 'TP11 Technical Protocol, Photoionisation Detection Testing (PID)',
  blurb: 'Screening soil for VOCs: bagging, the 20-minute wait, clean air, peak readings.',
  units: [
    { title: 'Headspace testing', about: 'Preparing samples and taking readings', lessons: [
      { id: 'tp11-how', title: 'The method', items: [
        { type: 'teach', title: 'Testing the air above the soil', text: [
          '"Headspace" is the air between the soil and the top of its bag or jar. The PID reads the **VOCs** that build up in it, which helps decide what goes to the lab.',
          'Bag (sealed, with air in it) or a part-filled jar sealed with **foil** under the lid. Break the soil up gently, then leave it **at least 20 minutes**, at ambient temperature, **out of direct sun**.',
          'Run the PID for about **5 minutes** first and check it reads **0 ppm in clean air**. Pierce the foil or bag, read until stable, and record the **peak**.'] },
        { type: 'order', q: 'Put the headspace test in order', ref: 'Sampling and Testing', steps: [
          'Put soil in a bag or part-filled jar, leaving air, and seal it', 'Break the soil up gently by shaking', 'Leave at least 20 minutes, out of direct sun',
          'Check the PID reads 0 ppm in clean air', 'Pierce the seal and read until stable', 'Record the peak, the depth and any visual or smell evidence'] },
        { type: 'choice', q: 'Minimum time before testing a bagged sample?', ref: 'Sampling 3', options: ['Straight away', '5 minutes', '20 minutes', '2 hours'], answer: 2 },
        { type: 'choice', q: 'Your PID reads 3 ppm in clean air. Likely cause?', ref: 'Testing 3', options: ['Needs calibrating, or a dirty filter', 'The air is contaminated', 'Normal background', 'The battery is full'], answer: 0, why: 'Replace the filter or recalibrate following the instructions in the case.' },
        { type: 'choice', q: 'What reading do you record?', ref: 'Testing 5', options: ['The peak once it\'s stable', 'The first number', 'The lowest', 'The reading after 5 seconds'], answer: 0 },
        { type: 'tf', q: 'Leaving bags in the sun speeds things up and gives a better result.', answer: false, ref: 'Watch Points',
          why: 'Moisture evaporating in the heat raises the humidity in the headspace and can give falsely high readings.' },
        { type: 'number', q: 'AGS found up to what percentage of volatiles can be lost within 30 seconds of a sample being left open? (upper figure)', answer: 50, unit: '%', ref: 'Watch Points', why: '25–50 % within 30 seconds. Seal samples quickly.' },
      ] },
      { id: 'tp11-day', title: 'Fuel smell in WS02', items: [
        { type: 'scenario', title: 'Window sample WS02', intro: ['WS02 is being drilled beside an old fuel tank. At 1.2–1.5 m the soil smells of diesel. It\'s a hot afternoon.'], steps: [
          { q: 'Taking the PID sample:', options: [
            { t: 'Get it into the bag or jar and sealed straight away, leaving some air in it', ok: true, why: 'Volatiles are lost fast once exposed: 25–50 % within 30 seconds.' },
            { t: 'Leave the core open so the smell can settle first', why: 'You\'d lose the volatiles you\'re trying to measure.' },
            { t: 'Pack the jar full to the top', why: 'Leave air: that\'s the headspace being tested.' }] },
          { q: 'Where do the bags go for 20 minutes?', options: [
            { t: 'In the shade, at ambient temperature, labelled with a permanent marker', ok: true, why: 'Out of direct sun, and labelled so you know which is which.' },
            { t: 'On the van dashboard to warm up', why: 'Heat raises humidity and can give falsely high results.' },
            { t: 'In a cool box with ice', why: 'Keep them at ambient temperature.' }] },
          { say: 'Testing time. The rig is still working nearby.', q: 'Where do you stand?', options: [
            { t: 'Somewhere safe away from traffic and plant, avoiding breathing the vapours', ok: true, why: 'TP11 watch points: a safe spot, and the samples may contain VOCs.' },
            { t: 'Right beside the rig so you can watch the next core', why: 'Get out of the way of plant first.' },
            { t: 'In the van with the windows shut', why: 'Avoid breathing in the vapours in an enclosed space.' }] },
          { say: 'The PID peaks at 245 ppm and settles.', q: 'What do you record, and what else?', options: [
            { t: 'Peak 245 ppm, depth 1.2–1.5 m, the diesel smell, and take an ES sample of the same soil for the lab', ok: true, why: 'The PID result helps choose what the lab tests, so an ES sample of tested soil is good practice.' },
            { t: 'Just 245 ppm', why: 'Add depth and any visual or smell evidence, and take an ES sample.' },
            { t: 'The settled reading, as the peak may be a spike', why: 'Record the peak.' }] },
        ] },
      ] },
    ] },
  ],
});
