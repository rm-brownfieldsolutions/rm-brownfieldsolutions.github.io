// Course: TP07 Technical Protocol, Groundwater Monitoring (Rev 1.0, July 2024).
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
(window.COURSES = window.COURSES || []).push({
  id: 'tp07', code: 'TP07', colour: 'gw', title: 'Groundwater monitoring & sampling',
  source: 'TP07 Technical Protocol, Groundwater Monitoring, Rev 1.0 (July 2024)',
  blurb: 'Choosing a method, purge volumes, bailers, pumps, low-flow stabilisation.',
  units: [
    { title: 'Planning the sampling', about: 'Pick the method and work out the purge', lessons: [
      { id: 'tp07-method', title: 'Pick the right method', items: [
        { type: 'teach', title: 'BSL\'s usual three', text: [
          '• **Bailer**: quick, cheap spot samples when stabilised conditions aren\'t needed',
          '• **Peristaltic pump**: low-flow sampling where water is no deeper than about **8 m bgl**',
          '• **Submersible pump**: low-flow sampling from deeper, about **12–31 m bgl** depending on model',
          'Check the scope for each site first: the method can change the sample quality.'] },
        { type: 'choice', q: 'You need a quick spot sample; stabilised conditions aren\'t required. Best choice?', ref: 'Selecting a Sampling Method',
          options: ['Bailer', 'Peristaltic pump', 'Submersible pump', 'Gas lift'], answer: 0 },
        { type: 'choice', q: 'Low-flow sample needed, water at 14 m bgl. Which BSL method?', ref: 'Selecting a Sampling Method',
          options: ['Bailer', 'Peristaltic pump', 'Submersible pump', 'Inertial tubing'], answer: 2, why: 'A peristaltic pump only works to about 8 m bgl.' },
        { type: 'choice', q: 'Roughly how deep can a peristaltic pump lift from?', ref: 'Peristaltic Pump', options: ['2 m bgl', '8 m bgl', '20 m bgl', '31 m bgl'], answer: 1 },
        { type: 'tf', q: 'Bailers are a good choice for VOC and dissolved gas samples.', answer: false, ref: 'Device table',
          why: 'Bailing aerates and agitates the sample. Avoid it for VOCs, redox-sensitive species, trace metals and dissolved gases.' },
        { type: 'choice', q: 'BSL\'s submersible pumps are usually how wide?', ref: 'Submersible Pump', options: ['19 mm', '30 mm', '46 mm (37 mm option)', '100 mm'], answer: 2,
          why: 'So they need a larger-diameter borehole.' },
      ] },
      { id: 'tp07-purge', title: 'Purge volumes', items: [
        { type: 'teach', title: 'Three well volumes', text: [
          'Purging clears stagnant water, silt and detritus. Standard is **3 well volumes**.',
          'Volume = (depth to base − depth to water) × litres per metre × 3.',
          '• 50 mm pipe: **2 l per metre**  • 100 mm: **8 l per metre**  • 25 mm: 0.5 l per metre',
          'Purge into a graduated bucket (holds about 14–15 l) so you can see the volume and the water quality.'] },
        { type: 'match', q: 'Match the pipe inside diameter to litres per metre', ref: 'Purging table',
          pairs: [['25 mm', '0.5 l/m'], ['35 mm', '1.0 l/m'], ['50 mm', '2.0 l/m'], ['100 mm', '8.0 l/m']] },
        { type: 'number', q: '50 mm well to 20 m bgl, water at 14 m bgl. How many litres to purge (3 volumes)?', answer: 36, unit: 'litres', ref: 'Example volume calculation',
          hint: '(base − water) × 2 l/m × 3', why: '(20 − 14) × 2 × 3 = 36 l.' },
        { type: 'number', q: '50 mm well to 12 m bgl, water at 9 m bgl. Litres to purge?', answer: 18, unit: 'litres', ref: 'Purging', why: '(12 − 9) × 2 × 3 = 18 l.' },
        { type: 'number', q: '100 mm well to 10 m bgl, water at 7.5 m bgl. Litres to purge?', answer: 60, unit: 'litres', ref: 'Purging', why: '(10 − 7.5) × 8 × 3 = 60 l.' },
        { type: 'choice', q: 'Why purge into a bucket?', ref: 'Purging',
          options: ['To see the volume purged and note silt or signs of contamination', 'Because the lab asks for it', 'To keep the water for the sample', 'It isn\'t needed'], answer: 0 },
      ] },
    ] },
    { title: 'Sampling kit', about: 'Bailers, inertial tubing and pumps', lessons: [
      { id: 'tp07-bailer', title: 'Bailers', items: [
        { type: 'order', q: 'Put the bailer sampling steps in order', ref: 'Bailers – Methodology', steps: [
          'Dip the depth to water and the depth to base', 'Check there is enough head of water (base − water)', 'Tie the string securely to the top of the bailer',
          'Lower it into the water and let it fill', 'Raise it and pour into the containers with the release device'] },
        { type: 'choice', q: 'Which end of the bailer is the bottom?', ref: 'Bailers – Methodology', options: ['The end with the attachment point', 'The spout end', 'Either end', 'The end with the label'], answer: 1 },
        { type: 'choice', q: 'Why make sure the string is tied securely?', ref: 'Bailers – Methodology',
          options: ['A lost bailer can block the well, which may then need re-installing', 'So the sample stays cold', 'To stop the string getting wet', 'For the lab chain of custody'], answer: 0 },
        { type: 'tf', q: 'It\'s fine to leave a bailer tied off inside a well without asking anyone.', answer: false, ref: 'Bailers – Methodology',
          why: 'Check with a senior member of staff before leaving equipment in an installation, especially if it is also gas monitored.' },
      ] },
      { id: 'tp07-inertial', title: 'Inertial tubing', items: [
        { type: 'choice', q: 'Once the tubing reaches the base of the well, you pull it up by about…', ref: 'Inertial Tubing – Methodology',
          options: ['5 cm', '0.5 m', '2 m', 'Not at all'], answer: 1, why: 'To stop the foot valve silting up.' },
        { type: 'choice', q: 'How does inertial tubing lift water?', ref: 'Inertial Tubing – Methodology',
          options: ['Lowering opens the foot valve, raising closes it, so water climbs the tube', 'A battery pump at the surface', 'Suction from the bucket', 'Gas pressure'], answer: 0 },
        { type: 'choice', q: 'Why are stainless steel foot valves usually used?', ref: 'Inertial Tubing – Methodology',
          options: ['They don\'t widen the pipe, so it\'s less likely to stick', 'They are cheaper', 'They float', 'They filter the sample'], answer: 0 },
        { type: 'choice', q: 'Deep wells or large purge volumes. What might help?', ref: 'Inertial Tubing – Methodology',
          options: ['A Waterra power pack (PP1), agreed with a senior beforehand', 'Two people pulling faster', 'A bigger bucket', 'Skipping the purge'], answer: 0 },
      ] },
      { id: 'tp07-pumps', title: 'Peristaltic and submersible pumps', items: [
        { type: 'order', q: 'Starting a 12 V pump: put the steps in order', ref: 'Peristaltic / Submersible – Methodology', steps: [
          'Connect all the tubing', 'Black clip to the battery\'s negative terminal', 'Red clip to the positive terminal', 'Turn the dial and adjust the flow'] },
        { type: 'tf', q: 'The peristaltic pump is waterproof.', answer: false, ref: 'Peristaltic Pump', why: 'Water resistant, not waterproof.' },
        { type: 'choice', q: 'Where should the peristaltic pump\'s dial be when connecting power or storing it?', ref: 'Peristaltic Pump', options: ['OFF', 'Forward', 'Reverse', 'Full speed'], answer: 0 },
        { type: 'choice', q: 'How far above the base of the well should a submersible pump sit?', ref: 'Submersible Pump', options: ['Touching the base', 'At least 0.5 m', 'At least 3 m', 'Just under the water surface'], answer: 1,
          why: 'Silt drawn through the pump quickly damages it.' },
        { type: 'tf', q: 'A submersible pump can be run dry for a short while.', answer: false, ref: 'Submersible Pump', why: 'Running it dry will likely damage it.' },
        { type: 'choice', q: 'After using a submersible pump, before the next hole…', ref: 'Submersible Pump',
          options: ['Invert it to drain, then run it in clean water to flush it', 'Wipe the outside only', 'Leave it in the bucket', 'Nothing needed'], answer: 0 },
        { type: 'choice', q: 'The pump sticks partway down the well. What do you do?', ref: 'Troubleshooting',
          options: ['Push harder', 'Don\'t force it: mark the tubing, recover it, measure the depth reached and record it', 'Cut the tubing and leave it', 'Pour water down to free it'], answer: 1 },
      ] },
    ] },
    { title: 'Low-flow sampling', about: 'Stabilisation and keeping samples clean', lessons: [
      { id: 'tp07-stable', title: 'Stabilisation', items: [
        { type: 'teach', title: 'When is the water representative?', text: [
          'Record the parameters **every 3 minutes**, and at the start and finish. You need at least **3 readings in a row** within these limits.',
          'If it hasn\'t stabilised after **30 minutes (10 readings)**, take the sample anyway. If the well runs dry, take a **grab sample** and note it.'] },
        { type: 'match', q: 'Match each parameter to its stabilisation limit', ref: 'Sampling Parameters',
          pairs: [['pH', '± 0.2 units'], ['Specific conductance', '± 3 %'], ['ORP', '± 20 mV'], ['Turbidity', '± 10 % or ± 1.0 NTU']] },
        { type: 'choice', q: 'How often are parameters recorded during low-flow purging?', ref: 'Sampling Parameters', options: ['Every 30 seconds', 'Every 3 minutes', 'Every 10 minutes', 'Only at the end'], answer: 1 },
        { type: 'choice', q: 'Readings still drifting after 30 minutes. What now?', ref: 'Sampling Parameters',
          options: ['Keep pumping until they settle', 'Take the sample; they\'re unlikely to settle in a reasonable time', 'Abandon the hole', 'Restart the meter'], answer: 1 },
        { type: 'choice', q: 'Before sampling, how do you check the probes are working?', ref: 'Multiparameter Meters',
          options: ['Run clean de-ionised water (or a sampling blank) through them', 'Shake the probe', 'Check the battery icon', 'Dip them in the well first'], answer: 0 },
      ] },
      { id: 'tp07-clean', title: 'Avoiding cross-contamination', items: [
        { type: 'choice', q: 'In what order should boreholes be sampled?', ref: 'Cross Contamination', options: ['Alphabetical', 'Clean to dirty', 'Dirty to clean', 'Nearest first'], answer: 1 },
        { type: 'choice', q: 'How is a pump decontaminated between boreholes?', ref: 'Cross Contamination',
          options: ['Run it in a bucket of de-ionised water, recirculating through a short tube', 'Wipe it with a cloth', 'Rinse with well water', 'No need'], answer: 0 },
        { type: 'tf', q: 'Where gross contamination is found, hosing should be used at that one location only, then labelled for that location if it\'s kept.', answer: true, ref: 'Cross Contamination' },
        { type: 'choice', q: 'Water is siphoning from the containers back down the hole. Fix?', ref: 'Troubleshooting',
          options: ['Fit a one-way valve, or keep more water in the containers', 'Turn the pump up', 'Switch the pump off and on', 'Ignore it'], answer: 0 },
      ] },
      { id: 'tp07-day', title: 'Sampling WS03', items: [
        { type: 'scenario', title: 'Low-flow sample at WS03', intro: ['The scope asks for a **low-flow** groundwater sample from WS03, a **50 mm** well to **9.20 m bgl**. You dip the water at **3.40 m bgl**.'], steps: [
          { q: 'Which kit do you set up?', options: [
            { t: 'Peristaltic pump with the multiparameter flow cell', ok: true, why: 'Water at 3.40 m is well within the peristaltic\'s ~8 m limit, and it gives an adjustable low flow.' },
            { t: 'Submersible pump', why: 'BSL\'s submersibles are about 46 mm wide and need a bigger well. They\'re for water deeper than a peristaltic can reach.' },
            { t: 'A bailer', why: 'Bailing is for spot samples. It can\'t give a controlled low flow.' }] },
          { q: 'How will you know the water is representative of the groundwater?', options: [
            { t: 'Watch the parameters in the flow cell until 3 readings in a row are within the stabilisation limits', ok: true, why: 'Low-flow sampling uses stabilisation parameters, read every 3 minutes.' },
            { t: 'When it runs clear', why: 'Clear water isn\'t a measure. Use pH, conductance, DO, ORP and turbidity against the limits.' },
            { t: 'After exactly 10 minutes', why: 'It\'s steady when the readings say so, up to a maximum of 30 minutes.' }] },
          { q: 'Before any groundwater goes through the probes?', options: [
            { t: 'Check the probes with clean de-ionised water (or a sampling blank)', ok: true, why: 'So you know every probe is working before relying on it.' },
            { t: 'Calibrate them with groundwater from the well', why: 'Probes are checked with clean de-ionised water, not the water you\'re testing.' },
            { t: 'Nothing; they were fine last week', why: 'Check them every time before sampling.' }] },
          { say: 'You start pumping and read every 3 minutes:', table: { cols: ['Time', 'pH', 'SpC µS/cm', 'ORP mV'], rows: [['0:00', '7.12', '812', '45'], ['0:03', '7.05', '790', '21'], ['0:06', '6.98', '784', '14'], ['0:09', '6.95', '781', '9']] },
            q: 'It\'s 9 minutes in. Can you take the sample?', options: [
            { t: 'Yes: 0:03, 0:06 and 0:09 are within the limits of each other', ok: true, why: 'pH moves ≤ 0.07, SpC under 1 %, ORP by 7 and 5 mV: all within ± 0.2, ± 3 % and ± 20 mV.' },
            { t: 'No: ORP dropped 24 mV between 0:00 and 0:03', why: 'True, but the 3 readings that count are the latest ones: 0:03, 0:06 and 0:09, and they are within limits.' },
            { t: 'No: keep going to 30 minutes regardless', why: '30 minutes is the maximum, not the target.' }] },
          { say: 'At the next well, WS04, the pump starts sucking air after 5 minutes: the well is running dry.', q: 'What do you do?', options: [
            { t: 'Take a grab sample and note that it is one', ok: true, why: 'If a location runs dry, take a grab sample and record it as such.' },
            { t: 'Leave it with no sample', why: 'Get what you can: a grab sample, noted as such.' },
            { t: 'Pump faster', why: 'That empties it faster. Take a grab sample.' }] },
          { say: 'WS05 smelled strongly of fuel on the last round. WS06 and WS07 were clean.', q: 'What order for the rest?', options: [
            { t: 'WS06, WS07, then WS05, decontaminating with de-ionised water between wells', ok: true, why: 'Clean to dirty, so you don\'t carry contamination into clean wells.' },
            { t: 'WS05 first while you remember', why: 'Dirty first risks spreading contamination. Go clean to dirty.' },
            { t: 'Any order, rinsing with well water', why: 'Clean to dirty, and decontaminate with de-ionised water.' }] },
        ] },
      ] },
      { id: 'tp07-check', title: 'Check the field sheet', items: [
        { type: 'spot', q: 'A new starter\'s field sheet. Tap the lines that are wrong.', ref: 'Whole protocol', lines: [
          { t: 'WS01 purge: 50 mm well, base 10.0 m, water 4.0 m. Purged 12 l (3 well volumes)', bad: true, why: '(10.0 − 4.0) × 2 × 3 = 36 l. 12 l is one well volume.' },
          { t: 'WS02: peristaltic pump, water at 11.5 m bgl', bad: true, why: 'A peristaltic pump only lifts from about 8 m bgl. Use a submersible.' },
          { t: 'WS03: submersible pump set 0.6 m above the base' },
          { t: 'WS04: bailer left tied off to the bung for next round, agreed with a senior' },
          { t: 'Order sampled: WS05 (fuel smell), then WS01 and WS02 (clean)', bad: true, why: 'Sample clean to dirty.' },
          { t: 'Parameters read every 3 minutes until 3 in a row were within limits' }] },
        { type: 'number', q: '75 mm well to 12.0 m bgl, water at 8.5 m bgl. Litres to purge (3 volumes)?', answer: 42, unit: 'litres', ref: 'Purging table', hint: '75 mm holds 4 l per metre.', why: '(12.0 − 8.5) × 4 × 3 = 42 l.' },
      ] },
    ] },
  ],
});
