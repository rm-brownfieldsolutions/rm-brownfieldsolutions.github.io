// Course: TP03 Technical Protocol for RPE Face Fit Testing (Rev 1.1, December 2021).
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp03', code: 'TP03', colour: 'safety', title: 'RPE face fit testing',
  source: 'TP03 Technical Protocol for RPE Face Fit Testing, Rev 1.1 (December 2021)',
  blurb: 'Qualitative fit tests: checks, sensitivity, the exercises, results and retests.',
  units: [
    { title: 'Before the test', about: 'Who tests, and getting the candidate ready', lessons: [
      { id: 'tp03-why', title: 'Why we fit test', items: [
        { type: 'teach', title: 'A mask only works if it fits', text: [
          'Tight-fitting half masks cover most BSL tasks (for example sampling soils with asbestos), but each one must suit **the person wearing it**.',
          'That is checked with a **qualitative fit test (QLFT)**: a pass/fail test where the wearer says if they can taste a bitter or sweet aerosol leaking past the seal.',
          'Only staff who have done a **Fit2Fit accredited** RPE face fit course carry out QLFT.'] },
        { type: 'choice', q: 'Who may carry out a qualitative fit test at BSL?', ref: 'Introduction',
          options: ['Anyone who has worn a mask before', 'Staff who have done a Fit2Fit accredited face fit course', 'The candidate\'s line manager', 'The mask supplier only'], answer: 1 },
        { type: 'choice', q: 'How does a QLFT detect a leak?', ref: 'Introduction',
          options: ['The wearer tastes a bitter or sweet aerosol', 'A meter counts particles', 'The mask changes colour', 'The tester listens for hissing'], answer: 0 },
        { type: 'tf', q: 'Powered hoods with loose-fitting headtops generally don\'t need fit testing.', answer: true, ref: 'Introduction',
          why: 'Confirm it in the manufacturer\'s manual. They\'re an option when tight-fitting masks don\'t suit someone.' },
      ] },
      { id: 'tp03-ready', title: 'Getting ready', items: [
        { type: 'choice', q: 'How long before the test must the candidate not smoke, eat or drink?', ref: 'Before the test', options: ['5 minutes', '15 minutes', '30 minutes', '2 hours'], answer: 2 },
        { type: 'tf', q: 'A candidate with a day\'s stubble can still be tested if the mask feels snug.', answer: false, ref: 'Before the test', why: 'The candidate must be clean shaven.' },
        { type: 'order', q: 'Put the pre-test checks in order', ref: 'Before the test', steps: [
          'Check adequate RPE has been selected for the task', 'Inspect the RPE for visual defects', 'Brief the candidate on the RPE, the procedure and the theory',
          'Confirm no smoking, eating or drinking for 30 minutes, and clean shaven', 'Prepare the kit and fill the nebulisers'] },
      ] },
    ] },
    { title: 'The test', about: 'Sensitivity, the seven exercises, and the result', lessons: [
      { id: 'tp03-sens', title: 'Sensitivity test', items: [
        { type: 'teach', title: 'Can they taste it?', text: [
          'Hood on, **no mask**. The candidate breathes **through the mouth** only. Dose the hood and count the doses until they taste it.',
          'The count sets the doses for the fit test:',
          'Above 30 they are **desensitised** to Bitrex: repeat with **saccharin**. Afterwards give water, wipe the face, and wait until the taste has completely gone.'],
          table: { cols: ['Doses to taste', 'Sensitivity level', 'Initial dose', 'Every 30 s'], rows: [['1–10', '10', '10', '5'], ['11–20', '20', '20', '10'], ['21–30', '30', '30', '15'], ['30+', 'N/A', 'N/A', 'N/A']] } },
        { type: 'row', q: 'A candidate tastes it on the **14th** dose. Tap the row to use.', ref: 'Sensitivity Test',
          table: { cols: ['Doses to taste', 'Sensitivity level', 'Initial dose', 'Every 30 s'], rows: [['1–10', '10', '10', '5'], ['11–20', '20', '20', '10'], ['21–30', '30', '30', '15'], ['30+', 'N/A', 'N/A', 'N/A']] },
          answer: 1, why: '14 falls in 11–20: initial dose 20, then 10 every 30 seconds.' },
        { type: 'number', q: 'Sensitivity level 30. How many doses go in every 30 seconds during the fit test?', answer: 15, unit: 'doses', ref: 'Fit Test', why: 'Half the initial dose: 30 ÷ 2 = 15.' },
        { type: 'choice', q: 'The candidate still can\'t taste Bitrex after 30 doses. What now?', ref: 'Sensitivity Test',
          options: ['Repeat the sensitivity test with saccharin', 'Pass them', 'Fail them', 'Use 60 doses in the fit test'], answer: 0 },
        { type: 'choice', q: 'During the sensitivity test the candidate breathes…', ref: 'Sensitivity Test', options: ['Through the mouth only', 'Through the nose only', 'Normally', 'Holding their breath'], answer: 0 },
      ] },
      { id: 'tp03-fit', title: 'The fit test', items: [
        { type: 'order', q: 'Put the fit test exercises in order', ref: 'Fit Test', steps: [
          'Normal breathing', 'Deep breathing', 'Head side to side', 'Head up and down', 'Bending over (or jogging on the spot)', 'Talking: the rainbow passage', 'Normal breathing again'] },
        { type: 'choice', q: 'How long is each exercise?', ref: 'Fit Test', options: ['15 seconds', '30 seconds', '1 minute', '3 minutes'], answer: 2 },
        { type: 'match', q: 'Match what happened to the result', ref: 'Outcome', pairs: [
          ['Tasted during the exercises', 'Fail'], ['Not tasted during the exercises', 'Pass'], ['Tasted when the seal is breached', 'Valid test'], ['Not tasted when the seal is breached', 'Invalid test']] },
        { type: 'choice', q: 'Why breach the seal at the end?', ref: 'Outcome',
          options: ['To prove the candidate can still taste the agent, so a pass means something', 'To dry the mask', 'To let them breathe', 'It\'s optional'], answer: 0,
          why: 'If they can\'t taste it when the seal is broken, the test is invalid.' },
      ] },
      { id: 'tp03-day', title: 'Testing a colleague', items: [
        { type: 'scenario', title: 'Fit test at the office', intro: ['A new graduate needs a fit test before an asbestos sampling job next week.'], steps: [
          { say: 'They arrive straight from the café with a coffee in hand, clean shaven.', q: 'Can you start?', options: [
            { t: 'Not yet: wait until 30 minutes have passed since they last ate or drank', ok: true, why: 'No smoking, eating or drinking in the 30 minutes before the test.' },
            { t: 'Yes, coffee doesn\'t affect it', why: 'Food and drink can mask the taste. Wait 30 minutes.' },
            { t: 'Yes, but use saccharin instead', why: 'The rule is the same for both agents: 30 minutes first.' }] },
          { say: 'Sensitivity test: they taste the Bitrex on the 7th dose.', q: 'The fit test doses are…', options: [
            { t: 'Initial 10, then 5 every 30 seconds', ok: true, why: '1–10 doses: sensitivity 10, initial 10, then half (5) every 30 s.' },
            { t: 'Initial 7, then 7 every 30 seconds', why: 'Use the table level (10), and half of it every 30 s.' },
            { t: 'Initial 20, then 10 every 30 seconds', why: 'That\'s for 11–20 doses.' }] },
          { say: 'Midway through "head up and down" they say they can taste something bitter.', q: 'Result?', options: [
            { t: 'Fail: this mask doesn\'t fit them. Try another size or model, or a powered hood', ok: true, why: 'Tasting it during the exercises means the seal leaks.' },
            { t: 'Carry on; it might pass by the end', why: 'Tasting it at any stage is a fail.' },
            { t: 'Pass; it was only a little', why: 'Any taste during the test is a fail.' }] },
          { say: 'With a different model they get through all seven exercises without tasting anything. You breach the seal and they taste it straight away.', q: 'So…', options: [
            { t: 'Pass, and a valid test: record it', ok: true, why: 'Not tasted during the test = pass; tasted on breach = valid.' },
            { t: 'Fail, because they tasted it', why: 'Tasting it at the breach is what makes the test valid.' },
            { t: 'Invalid, repeat it', why: 'It would be invalid if they could NOT taste it at the breach.' }] },
          { q: 'Which of these do you NOT need to record?', options: [
            { t: 'Their home address', ok: true, why: 'Record name, mask make/model/size, whose mask, the exercises, the method, the date, and who did the test.' },
            { t: 'Make, model and size of the mask', why: 'This must be recorded.' },
            { t: 'Who carried out the test', why: 'This must be recorded.' }] },
        ] },
      ] },
    ] },
    { title: 'After the test', about: 'Wear time and when to retest', lessons: [
      { id: 'tp03-after', title: 'Wear time and retests', items: [
        { type: 'choice', q: 'Recommended wear time for a disposable or half mask without a break?', ref: 'Post Testing', options: ['30 minutes', '1 hour', '4 hours', 'A full shift'], answer: 1,
          why: 'For all-day work, plan breaks or use higher protection such as a powered hood.' },
        { type: 'choice', q: 'At the latest, how often are BSL site staff fit tested again?', ref: 'Repeat Testing', options: ['Every 6 months', 'Every year', 'Every two years', 'Only once'], answer: 2 },
        { type: 'spot', q: 'Which of these mean a fit test must be redone? Tap each one.', ref: 'Repeat Testing', lines: [
          { t: 'Lost two stone since the last test', bad: true, why: 'Weight loss or gain can change the fit.' },
          { t: 'New pair of safety boots' },
          { t: 'Switched to a different model of half mask', bad: true, why: 'Any change of RPE type, size, model or material.' },
          { t: 'Major dental work', bad: true, why: 'Substantial dental work can change the seal.' },
          { t: 'Started wearing a new type of safety glasses', bad: true, why: 'New or changed head-worn PPE can affect the seal.' },
          { t: 'Moved to a different site' }] },
      ] },
    ] },
  ],
});
