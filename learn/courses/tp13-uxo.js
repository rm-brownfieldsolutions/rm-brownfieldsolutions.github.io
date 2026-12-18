// Course: TP13 Preliminary UXO Hazard Screening Procedure (Stage 1A).
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp13', code: 'TP13', colour: 'safety', title: 'UXO hazard screening',
  source: 'TP13 Preliminary UXO Hazard Screening Procedure',
  blurb: 'The Stage 1A desk screen: what to check, distances, the outcome, and how to word it.',
  units: [
    { title: 'Stage 1A screening', about: 'Why, what to look at, and what to decide', lessons: [
      { id: 'tp13-why', title: 'Why and who', items: [
        { type: 'teach', title: 'A quick, defensible first look', text: [
          'Under **CDM 2015** clients must give designers and contractors the information to identify hazards. UXO can be a significant one, so it\'s looked at early.',
          '**Stage 1A** is BSL\'s own non-specialist screen: 10–15 minutes looking at freely available information. Only **trained** staff do it.',
          '**1B** is a specialist preliminary assessment; **Stage 2** a specialist detailed one. **If in doubt, go to 1B.**'] },
        { type: 'match', q: 'Match the stage to who does it', ref: 'Risk assessment stages', pairs: [
          ['Stage 1A', 'BSL, non-specialist internal screen'], ['Stage 1B', 'UXO specialist, preliminary'], ['Stage 2', 'UXO specialist, detailed']] },
        { type: 'choice', q: 'How long should a Stage 1A screen take?', ref: 'Stage 1A', options: ['10–15 minutes', 'Half a day', 'A week', 'As long as it takes'], answer: 0, why: 'If it\'s contentious or marginal, go to 1B.' },
        { type: 'tf', q: 'UXO risk only comes from enemy (axis) bombing.', answer: false, ref: 'Stage 1A', why: 'It can come from allied sources too, for example training areas and ranges.' },
      ] },
      { id: 'tp13-sources', title: 'What to check', items: [
        { type: 'spot', q: 'Which of these point towards needing further consideration? Tap each one.', ref: 'Information table', lines: [
          { t: 'City-centre docklands site', bad: true, why: 'Urban, industrial and docklands settings are more likely to need more.' },
          { t: 'Rural farmland, redeveloped heavily since the war' },
          { t: 'Historical maps show "ruins" after WWII', bad: true, why: 'Possible bomb damage.' },
          { t: 'Former RAF airfield on the site', bad: true, why: 'Former military use.' },
          { t: 'Zetica map shows low bombing density, no recorded strikes nearby' },
          { t: 'Anywhere in London', bad: true, why: 'All London bomb density mapping areas count.' }] },
        { type: 'match', q: 'Match the risk source to its consideration distance', ref: 'Strategic targets', pairs: [
          ['Heavy anti-aircraft (HAA) site', '15 km'], ['Military installation', '5 km'], ['Bombing decoy site', '5 km'], ['Firing range', '1 km']] },
        { type: 'choice', q: 'How close is "in proximity" for a recorded bomb strike?', ref: 'Information table note 1',
          options: ['No fixed distance: weigh record reliability, location error, ordnance size and the works. If in doubt, go to 1B', 'Always 500 m', 'Always 5 km', 'Only on the site itself'], answer: 0 },
        { type: 'choice', q: 'Which free source shows WWII bombing density?', ref: 'Information table', options: ['Zetica risk maps', 'The BGS borehole viewer', 'Google Street View', 'The Environment Agency flood map'], answer: 0 },
      ] },
      { id: 'tp13-outcome', title: 'Deciding and reporting', items: [
        { type: 'scenario', title: 'Three proposals on your desk', intro: ['You\'re doing the Stage 1A screen for three new proposals.'], steps: [
          { say: '**Site A**: semi-rural field. Zetica low density, no recorded strikes, no military use nearby, nothing on historical maps.', q: 'Outcome?', options: [
            { t: 'No further assessment', ok: true, why: 'Low density with no military, historical or other credible indicators.' },
            { t: 'Stage 1B specialist assessment', why: 'Nothing here points to a risk.' },
            { t: 'Stage 2 detailed assessment', why: 'Nothing here points to a risk.' }] },
          { say: '**Site B**: suburban. Zetica low density, but a decoy site is recorded 3 km away.', q: 'Outcome?', options: [
            { t: 'Stage 1B specialist preliminary assessment (or, if no time and the client agrees, specialist supervision on site)', ok: true, why: 'Low density but a relevant target within its 5 km distance needs specialist consideration.' },
            { t: 'No further assessment, as density is low', why: 'The decoy is within 5 km, so a specialist should look.' },
            { t: 'Stop the job', why: 'The next step is a specialist assessment, not stopping.' }] },
          { say: '**Site C**: former ammunition depot, in Greater London. Tight programme.', q: 'Outcome?', options: [
            { t: 'Can go straight to a Stage 2 specialist detailed assessment, or specialist supervision of intrusive works if the client agrees', ok: true, why: 'Former ordnance use, and London: a commercial decision can go straight to Stage 2.' },
            { t: 'No further assessment', why: 'Former ammunition storage is a clear indicator.' },
            { t: 'Stage 1A is enough if you look harder', why: 'This needs specialist input.' }] },
          { say: 'Writing up Site A in the proposal.', q: 'Which wording?', options: [
            { t: '"The preliminary non-specialist assessment concluded that no further action is required."', ok: true, why: 'Stage 1A isn\'t a formal UXO risk assessment, and must not say "low risk".' },
            { t: '"The site is at low risk from UXO."', why: 'Avoid "low risk" when the assessment ended at Stage 1A.' },
            { t: '"A UXO risk assessment has been carried out."', why: 'Stage 1A must not be described as a formal UXO risk assessment.' }] },
        ] },
      ] },
    ] },
  ],
});
