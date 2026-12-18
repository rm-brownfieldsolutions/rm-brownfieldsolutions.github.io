// Course: TP01 Technical Protocol for Ground Gas Monitoring (Rev 2.0, June 2025).
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
// "ref" on each question points at the part of TP01 it comes from, so it can be checked when TP01 is revised.
(window.COURSES = window.COURSES || []).push({
  id: 'tp01', code: 'TP01', colour: 'gas', title: 'Ground gas monitoring',
  source: 'TP01 Technical Protocol for Ground Gas Monitoring, Rev 2.0 (June 2025)',
  blurb: 'Kit, ambient air, flow and gas readings, dips, flooded wells.',
  units: [
    { title: 'Before you go', about: 'Why we monitor the way we do, and the kit check', lessons: [
      { id: 'tp01-why', title: 'Why peak and steady', items: [
        { type: 'teach', title: 'The idea behind TP01', text: [
          'A standpipe is an **accumulation point**: gas collects in it, so the first reading can be higher than the ground really is.',
          'So we record a **peak** and a **steady** reading. Flow is measured **before** the gases, and the **steady flow** is used for the gas screening value (GSV), as BS8485 recommends.'] },
        { type: 'choice', q: 'Why do we record both peak and steady readings?', ref: 'Philosophy',
          options: ['Standpipes collect gas, so the first reading may not be representative', 'The client always asks for two numbers', 'The meter needs two readings to calibrate', 'To check the battery is holding up'], answer: 0,
          why: 'Gas accumulates in the standpipe, giving a higher, non-representative first concentration. The assessment needs representative values.' },
        { type: 'tf', q: 'Gas concentrations are measured before flow.', answer: false, ref: 'Philosophy', why: 'Flow first, then gas concentrations.' },
        { type: 'choice', q: 'Which flow is used to work out the gas screening value (GSV)?', ref: 'Philosophy',
          options: ['Peak flow', 'Steady flow', 'The first flow reading', 'The average of all readings'], answer: 1,
          why: 'Steady flow, per BS8485:2015+A1:2019, so the flow represents gas being generated rather than pressure differences.' },
        { type: 'choice', q: 'For how long before a visit should you check atmospheric pressure, temperature and weather?', ref: 'Philosophy',
          options: ['The morning of the visit', '12 hours', '48 to 72 hours', 'Two weeks'], answer: 2, why: 'Look at the 48–72 hours before (Met Office WOW) to see the pressure trend.' },
        { type: 'choice', q: 'At least how many rounds should be in worst-case conditions (after falling pressure), or as close as possible?', ref: 'Philosophy',
          options: ['1', '2', '3', 'Every round'], answer: 1, why: 'At least 2 rounds, or a clear attempt to catch them after a period of falling pressure.' },
      ] },
      { id: 'tp01-kit', title: 'Kit check', items: [
        { type: 'teach', title: 'Before leaving the office', text: [
          'Check everything is **charged and working**: gas meter, PID (in-date calibration), dip meter.',
          '• Gas meter filters: look for moisture or discolouration, replace if needed',
          '• Dip meter: it should beep when placed in water (check sensitivity and batteries if not)',
          '• Spares: tubing, in-line filters, bungs; Allen keys (6 mm is the norm), bailers, covers, postcrete',
          'Any defect: tell senior staff and get it sorted **before** going to site.'] },
        { type: 'choice', q: 'How do you check the dip meter before leaving the office?', ref: 'Prior to Monitoring',
          options: ['Check it beeps when placed in water', 'Check the tape is clean', 'Switch it on and off', 'No check needed'], answer: 0 },
        { type: 'choice', q: 'What do you look for on the gas meter filters?', ref: 'Prior to Monitoring',
          options: ['Moisture or discolouration', 'The serial number', 'The calibration sticker', 'Dust on the outside'], answer: 0, why: 'Replace any filter that is damp or discoloured.' },
        { type: 'tf', q: 'If a piece of kit has a fault, take it anyway and note it on the record sheet.', answer: false, ref: 'Prior to Monitoring',
          why: 'Report defects to senior staff and get them put right before continuing to site.' },
        { type: 'choice', q: 'Which Allen (hex) key size is the norm for borehole covers?', ref: 'Equipment', options: ['3 mm', '5 mm', '6 mm', '10 mm'], answer: 2 },
        { type: 'tf', q: 'Before a monitoring trip, talk through which sites you plan to visit with a senior member of staff.', answer: true, ref: 'Introduction',
          why: 'To confirm routes and requirements. Risk assessments must also be in place, understood and signed.' },
      ] },
      { id: 'tp01-plan', title: 'Planning tomorrow', items: [
        { type: 'scenario', title: 'Planning a round', intro: ['Your PM asks you to do **round 3 of 6** on a housing site tomorrow. You have the afternoon to get ready.'], steps: [
          { say: 'You check the Met Office WOW site. Pressure has been **falling for the last 48 hours** and is forecast to keep falling overnight.', q: 'What does that mean for tomorrow?', options: [
            { t: 'Good timing: falling pressure is close to worst case. Note the trend.', ok: true, why: 'At least 2 rounds should be in or near worst-case conditions, after a period of falling pressure. This could be one.' },
            { t: 'Postpone until the pressure settles', why: 'Steady pressure is the opposite of what we want. Worst case (falling pressure) is what we try to catch.' },
            { t: 'It makes no difference to gas', why: 'Falling pressure can draw more gas out of the ground, which is why worst-case rounds matter.' }] },
          { say: 'Back at the office, an in-line filter on the gas meter looks **discoloured**, and the dip meter **stays silent** when you put it in water.', q: 'What do you do?', options: [
            { t: 'Replace the filter, check the dip meter\'s sensitivity and batteries, and tell a senior if it still won\'t work', ok: true, why: 'Defects get reported and put right before you go to site.' },
            { t: 'Take them both; it\'ll probably be fine', why: 'A damp filter can let water into the meter, and with a dead dip meter you can\'t record water and base levels.' },
            { t: 'Go anyway and borrow a dip meter on site', why: 'Kit is checked and fixed before leaving the office, not on site.' }] },
          { say: 'Everything works and is charging.', q: 'Anything else before you set off tomorrow?', options: [
            { t: 'Talk the site visit through with a senior and make sure the risk assessment is in place and signed', ok: true, why: 'TP01 asks for both: confirm routes and requirements with a senior, and have the H&S risk assessment understood and signed.' },
            { t: 'No, just go', why: 'Health and safety risk assessments must be in place, understood and signed first.' },
            { t: 'Email the client to say you\'re coming', why: 'That may be part of the job, but TP01 asks you to talk to a senior and have the risk assessment in place.' }] },
        ] },
      ] },
    ] },
    { title: 'Arriving on site', about: 'Ambient air, weather, and moving between holes', lessons: [
      { id: 'tp01-ambient', title: 'Ambient air', items: [
        { type: 'teach', title: 'Start with clean air', text: [
          'Switch on, attach the tubing and pump **clean ambient air** through, well away from vehicles and the monitoring wells.',
          'Record ambient gases and atmospheric pressure at the **start and end** of the visit (or after every 20 measurements on big sites), plus the weather and ground conditions.'] },
        { type: 'match', q: 'Match each to its typical ambient value', ref: 'Before starting the monitoring',
          pairs: [['O₂', '20.0–21.5 %'], ['CO₂', '< 1.0 %'], ['CH₄', 'Below detection'], ['Flow (no wind)', '< 0.1 l/hr']] },
        { type: 'choice', q: 'Where should you pump the "clean" ambient air through the meter?', ref: 'Before starting the monitoring',
          options: ['Next to the first borehole', 'Well away from vehicles and monitoring locations', 'Inside the van with the engine running', 'Anywhere on site'], answer: 1 },
        { type: 'choice', q: 'On a big site, how often should ambient be re-recorded?', ref: 'Before starting the monitoring',
          options: ['After every 5 holes', 'After every 20 individual measurements', 'Only at the start', 'Every hour, always'], answer: 1, why: 'Start and end of the visit, or after 20 individual measurements on large sites.' },
        { type: 'choice', q: 'Your ambient O₂ reads 19.2 %. What do you do?', ref: 'Before starting the monitoring',
          options: ['Write 20.9 % as it is probably a meter error', 'Record what the meter shows and discuss with senior staff before sending data to the server', 'Leave the ambient blank', 'Re-zero until it reads normal'], answer: 1,
          why: 'Never alter field readings. Record as shown and talk to senior staff first.' },
        { type: 'choice', q: 'Which of these is NOT one of TP01\'s weather descriptors?', ref: 'Weather observations',
          options: ['Wind', 'Cloud cover', 'Humidity', 'Ground conditions'], answer: 2, why: 'The five are temperature, wind, cloud cover, precipitation and ground conditions.' },
        { type: 'choice', q: 'What do you use to record the ambient temperature?', ref: 'Weather observations',
          options: ['The gas meter', 'The vehicle thermometer', 'A weather app', 'Your best guess'], answer: 1 },
      ] },
      { id: 'tp01-between', title: 'Between holes', items: [
        { type: 'tf', q: 'Switch the gas meter off between boreholes to save the battery.', answer: false, ref: 'Monitoring Methodology',
          why: 'Keep it on, so you don\'t have to zero the methane and flow each time it starts.' },
        { type: 'choice', q: 'How do you zero the flow?', ref: 'Monitoring Methodology',
          options: ['Put a finger or thumb over the end of the pipe and set the meter to zero', 'Hold the tube in the air for a minute', 'Switch the meter off and on', 'Open the borehole valve fully'], answer: 0,
          why: 'This simulates zero flow. You may need to repeat it during the visit to avoid false flow readings.' },
        { type: 'choice', q: 'Why purge the meter between holes?', ref: 'Monitoring Methodology',
          options: ['To clear gas from the last hole, so methane is zero and other gases normal', 'To charge the battery', 'To dry the filter', 'It is not needed'], answer: 0 },
        { type: 'choice', q: 'An installation is damaged and could be a trip hazard. What do you do?', ref: 'Monitoring Methodology',
          options: ['Leave it for the next visit', 'Repair it on site where feasible, photo before and after, and report to the PM', 'Remove the cover completely', 'Just mention it in the email'], answer: 1 },
      ] },
      { id: 'tp01-arrive', title: 'First minutes on site', items: [
        { type: 'scenario', title: 'Arriving on site', intro: ['You arrive at 08:50. Twenty-six monitoring wells, cool and breezy, ground soft after rain.'], steps: [
          { say: 'You park the van next to BH01.', q: 'Where do you switch on and pump clean ambient air through the meter?', options: [
            { t: 'Well away from the van and from any monitoring well', ok: true, why: 'Vehicles and wells are sources of gases and vapours that would spoil the "clean air" reading.' },
            { t: 'Next to BH01, to save time', why: 'Gas from the well could be drawn in. Clean air must be well away from wells.' },
            { t: 'Inside the van with the window open', why: 'Exhaust and fuel vapour can affect the reading. Go well away from vehicles.' }] },
          { say: 'The meter shows:', table: { cols: ['O₂', 'CO₂', 'CH₄', 'Flow', 'Pressure'], rows: [['20.8 %', '0.1 %', '0.0 %', '0.0 l/hr', '1004 mb']] }, q: 'What do you record?', options: [
            { t: 'These readings with the time, plus temperature, wind, cloud, rain and ground conditions, and the van thermometer temperature', ok: true, why: 'Ambient gases and pressure, the weather descriptors and the temperature all help interpret the results.' },
            { t: 'Just the O₂', why: 'Record all the ambient gases and the atmospheric pressure, plus the weather.' },
            { t: 'Nothing: it\'s normal, so it doesn\'t need recording', why: 'Ambient is always recorded at the start and end, normal or not.' }] },
          { say: 'There are 26 wells on this site.', q: 'When else do you record ambient air today?', options: [
            { t: 'After the 20th measurement, and at the end of the visit', ok: true, why: 'Start and end, or after 20 individual measurements on large sites.' },
            { t: 'Only at the end', why: 'With more than 20 measurements, ambient is repeated after 20 as well.' },
            { t: 'Before every hole', why: 'Not needed. The meter is purged between holes; ambient is start, end and every 20 measurements.' }] },
          { say: 'Forty minutes in, it starts to rain heavily.', q: 'What do you do about the weather?', options: [
            { t: 'Record the change and the time', ok: true, why: 'Any change in the weather during the visit is recorded. It can affect how the results are read.' },
            { t: 'Nothing; the weather was recorded at the start', why: 'Changes during the visit are recorded too.' },
            { t: 'Stop and go home', why: 'Rain alone isn\'t a reason to stop. If you can\'t use the tablet, use the paper record sheet.' }] },
        ] },
      ] },
    ] },
    { title: 'Taking readings', about: 'Flow, gas, PID, and water in the tubing', lessons: [
      { id: 'tp01-flow', title: 'Flow readings', items: [
        { type: 'order', q: 'Put the flow reading steps in order', ref: 'Flow Readings 1–4', steps: [
          'Connect the tubing to the flow-in port, gas valve closed', 'Connect to the standpipe valve and zero the flow', 'Open the valve and read on opening',
          'Read every 30 seconds until stable', 'Close the valve'] },
        { type: 'choice', q: 'How often are flow readings taken?', ref: 'Flow Readings 3', options: ['Every 10 seconds', 'Every 30 seconds', 'Every minute', 'Once only'], answer: 1 },
        { type: 'choice', q: 'Flow typically stabilises within…', ref: 'Flow Readings 3', options: ['10–20 seconds', '60–90 seconds', '5 minutes', '10 minutes'], answer: 1 },
        { type: 'tf', q: 'Stop taking flow readings at 90 seconds, even if the flow is still rising.', answer: false, ref: 'Flow Readings 3',
          why: 'If flow keeps rising or falling, carry on until it is stable.' },
      ] },
      { id: 'tp01-gas', title: 'Gas readings', items: [
        { type: 'teach', title: 'Reading times', text: [
          'Read **as soon as the screen shows new data** (0:00), then at **0:30** and **1:00**, then **every minute** until stable.',
          'Stable = the **same for 3 readings in a row**. Peak = **lowest O₂** and **highest** of the other gases.',
          'Not stable after **10 minutes**? Call the PM or a senior straight away.'] },
        { type: 'choice', q: 'After the first reading, when are gas readings taken?', ref: 'Gas Readings 7',
          options: ['Every 30 s for 1 minute, then every minute', 'Every minute from the start', 'Every 30 s until stable', 'Every 2 minutes'], answer: 0 },
        { type: 'choice', q: 'When are gas readings "steady"?', ref: 'Gas Readings 7',
          options: ['After 2 minutes', 'When the same for 3 readings in a row', 'When the same for 5 readings in a row', 'When O₂ reaches zero'], answer: 1 },
        { type: 'choice', q: 'For oxygen, the "peak" recorded is…', ref: 'Gas Readings 7',
          options: ['The highest O₂ reading', 'The lowest O₂ reading', 'The first O₂ reading', 'The steady O₂ reading'], answer: 1, why: 'Minimum O₂, and maximum for the other gases.' },
        { type: 'choice', q: 'Readings still haven\'t settled after 10 minutes. What now?', ref: 'Gas Readings 7',
          options: ['Record the last reading as steady and move on', 'Talk to the project manager or a senior straight away', 'Restart the meter', 'Keep going for as long as it takes'], answer: 1 },
        { type: 'choice', q: 'You get very high readings. What could cause artificially high values?', ref: 'Gas Readings 7',
          options: ['Cold weather', 'Other compounds such as petroleum hydrocarbons', 'A full battery', 'Low groundwater'], answer: 1, why: 'Seek advice from senior staff immediately; it can also put the meter out of calibration.' },
        { type: 'choice', q: 'How long do you watch the PID for its peak reading?', ref: 'Gas Readings 8', options: ['2–5 seconds', '10–30 seconds', '2 minutes', 'Until steady for 3 readings'], answer: 1 },
      ] },
      { id: 'tp01-water', title: 'Water up the tubing', items: [
        { type: 'choice', q: 'While gas monitoring, the pump\'s pitch rises. What might be happening?', ref: 'Gas Readings 7',
          options: ['The battery is low', 'Water is being sucked up the pipe', 'Gas flow has stopped', 'Nothing, this is normal'], answer: 1,
          why: 'Watch the clear tubing. Gas readings may also jump suddenly just before.' },
        { type: 'order', q: 'Water has been drawn up the tubing. Put the steps in order', ref: 'Operational Notes', steps: [
          'Turn the pump off and disconnect immediately', 'Record the gas readings and note water was sucked up', 'Check the filter and replace it if wet',
          'Clear or replace the tubing', 'Check the meter works and call a senior before the next site'] },
        { type: 'tf', q: 'After water got into the tubing, you can go to the next site as long as the meter switches on.', answer: false, ref: 'Operational Notes',
          why: 'Check it works correctly and contact a senior first. Water in the meter or PID means long, costly repairs.' },
      ] },
      { id: 'tp01-read', title: 'Reading the meter', items: [
        { type: 'row', q: 'BH04 gas run. Tap the reading where it became **steady**.', ref: 'Gas Readings 7',
          table: { cols: ['Time', 'CH₄ %', 'CO₂ %', 'O₂ %'], rows: [['0:00', '0.0', '6.2', '12.1'], ['0:30', '0.0', '5.4', '13.6'], ['1:00', '0.0', '4.9', '14.4'], ['2:00', '0.0', '4.6', '14.9'], ['3:00', '0.0', '4.6', '14.9'], ['4:00', '0.0', '4.6', '14.9'], ['5:00', '0.0', '4.6', '14.9']] },
          answer: 5, why: 'The same for 3 readings in a row: 2:00, 3:00 and 4:00. Steady at 4:00, so the 5:00 reading wasn\'t needed.' },
        { type: 'number', q: 'Same run. What is the **peak CO₂** to record?', ref: 'Gas Readings 7', answer: 6.2, tol: 0.01, unit: '%',
          table: { cols: ['Time', 'CH₄ %', 'CO₂ %', 'O₂ %'], rows: [['0:00', '0.0', '6.2', '12.1'], ['0:30', '0.0', '5.4', '13.6'], ['1:00', '0.0', '4.9', '14.4'], ['2:00', '0.0', '4.6', '14.9'], ['3:00', '0.0', '4.6', '14.9'], ['4:00', '0.0', '4.6', '14.9']] },
          why: 'The highest CO₂, 6.2 %, came first: gas that had built up in the standpipe. That\'s why both peak and steady are recorded.' },
        { type: 'number', q: 'And the **peak O₂**?', ref: 'Gas Readings 7', answer: 12.1, tol: 0.01, unit: '%',
          table: { cols: ['Time', 'CH₄ %', 'CO₂ %', 'O₂ %'], rows: [['0:00', '0.0', '6.2', '12.1'], ['0:30', '0.0', '5.4', '13.6'], ['1:00', '0.0', '4.9', '14.4'], ['2:00', '0.0', '4.6', '14.9'], ['3:00', '0.0', '4.6', '14.9'], ['4:00', '0.0', '4.6', '14.9']] },
          why: 'For O₂ the peak is the **lowest** reading: 12.1 %.' },
        { type: 'tf', q: 'Two identical readings in a row means the run is steady.', answer: false, ref: 'Gas Readings 7', why: 'It takes **3** the same in a row.' },
      ] },
      { id: 'tp01-hard', title: 'A run that won\'t settle', items: [
        { type: 'scenario', title: 'BH09', intro: ['Flow is done at BH09 and you start the gas run.'], steps: [
          { say: 'Ten minutes in, CO₂ is still creeping up.', table: { cols: ['Time', 'CO₂ %', 'O₂ %'], rows: [['6:00', '8.9', '9.8'], ['7:00', '9.2', '9.5'], ['8:00', '9.4', '9.3'], ['9:00', '9.7', '9.0'], ['10:00', '9.9', '8.8']] },
            q: 'What now?', options: [
            { t: 'Call the PM or a senior straight away, and keep reading while you do', ok: true, why: 'Over 10 minutes without settling needs a conversation with the PM or a senior immediately.' },
            { t: 'Record 9.9 % as steady and move on', why: 'It isn\'t steady. Recording it as steady would be wrong.' },
            { t: 'Stop and restart the run', why: 'Restarting loses the record and doesn\'t fix anything. Talk to the PM or a senior.' }] },
          { say: 'While you\'re on the phone, the pump\'s note **rises** and the readings jump. You see water in the clear tubing.', q: 'Your first move?', options: [
            { t: 'Pump off and disconnect the tubing immediately', ok: true, why: 'Water in the meter means long, costly repairs. Stop it getting there first.' },
            { t: 'Let it run to finish the reading', why: 'The water would reach the meter. Stop the pump and disconnect straight away.' },
            { t: 'Lift the tubing higher', why: 'That won\'t stop the pump drawing water. Turn it off and disconnect.' }] },
          { say: 'The pump is off and the tubing is off.', q: 'Then what?', options: [
            { t: 'Record the readings and note water was drawn up, check the filter (replace if wet) and clear or replace the tubing', ok: true, why: 'That\'s the TP01 order: record, note it, filter, tubing.' },
            { t: 'Carry on at BH10 as normal', why: 'Check and dry the filter and tubing first, or water can work its way into the meter.' },
            { t: 'Delete the run, as it\'s spoilt', why: 'Never delete readings. Record them and note that water was sucked up.' }] },
          { say: 'BH09 was the last hole here. Your next site is 20 minutes away.', q: 'Before you drive there?', options: [
            { t: 'Check the meter works correctly and call a senior to confirm', ok: true, why: 'TP01: don\'t go to another site without checking the instrument and contacting a senior.' },
            { t: 'Just go; it switched on fine', why: 'Switching on isn\'t enough. Check it works correctly and call a senior.' },
            { t: 'Go, and mention it in the weekly report', why: 'It needs a check and a call before the next site, not a note later.' }] },
        ] },
      ] },
      { id: 'tp01-gsv', title: 'What the numbers are for', items: [
        { type: 'teach', title: 'Gas screening value (GSV)', text: [
          'Concentration alone doesn\'t say how much gas could reach a building, so it is combined with flow:',
          '**GSV (l/hr) = concentration (%) × flow (l/hr) ÷ 100**, for CH₄ and for CO₂, using the **steady flow**.',
          'The GSV gives the Characteristic Situation: CS1 below 0.07, CS2 0.07–0.7, CS3 0.7–3.5, CS4 3.5–15, CS5 15–70, CS6 above 70 l/hr.',
          'This is why good peak readings and a true steady flow matter: they feed the building\'s gas protection.'] },
        { type: 'number', q: 'Peak CO₂ 4.0 %, steady flow 0.5 l/hr. CO₂ GSV?', answer: 0.02, tol: 0.0005, unit: 'l/hr', ref: 'Gas guide: GSV', hint: 'concentration × flow ÷ 100', why: '4.0 × 0.5 ÷ 100 = 0.02 l/hr.' },
        { type: 'choice', q: 'A GSV of 0.02 l/hr is…', ref: 'Gas guide: GSV', options: ['CS1', 'CS2', 'CS3', 'CS4'], answer: 0, why: 'Below 0.07 l/hr is CS1.' },
        { type: 'number', q: 'Peak CH₄ 12 %, steady flow 2.5 l/hr. CH₄ GSV?', answer: 0.3, tol: 0.001, unit: 'l/hr', ref: 'Gas guide: GSV', why: '12 × 2.5 ÷ 100 = 0.3 l/hr: CS2.' },
        { type: 'choice', q: 'Which flow goes into the GSV?', ref: 'Philosophy', options: ['Peak flow', 'Steady flow', 'Initial flow', 'Ambient flow'], answer: 1 },
      ] },
    ] },
    { title: 'Dips, flooding and finishing', about: 'Water and base levels, flooded wells, leaving site', lessons: [
      { id: 'tp01-dips', title: 'Water and base level', items: [
        { type: 'choice', q: 'Record the depth to water to the nearest…', ref: 'Water / Base Level 11', options: ['Millimetre', 'Centimetre', '10 cm', 'Metre'], answer: 1 },
        { type: 'choice', q: 'Unless the PM says otherwise, depths are measured from…', ref: 'Water / Base Level 11', options: ['Cover level', 'Ground level', 'Top of the pipe', 'Ordnance datum'], answer: 1 },
        { type: 'choice', q: 'The dip meter beeps high up a dry-looking pipe. Likely cause?', ref: 'Water / Base Level 10',
          options: ['Moisture on the pipe with the sensitivity too high', 'Flat battery', 'Gas in the pipe', 'The pipe is blocked'], answer: 0, why: 'Move it up and down to find where it starts to beep, and adjust the sensitivity.' },
        { type: 'tf', q: 'Where hydrocarbons are found, wash the equipment down between boreholes.', answer: true, ref: 'Water / Base Level 13', why: 'Good practice to prevent cross-contamination.' },
      ] },
      { id: 'tp01-flooded', title: 'Flooded wells', items: [
        { type: 'choice', q: 'A hole is slightly flooded with surface water, and it drains down when you take the bung out. What do you do?', ref: 'Flooded Monitoring Wells',
          options: ['Monitor gas straight away', 'Replace the valve, record the water level noting surface water got in, and monitor gas next visit', 'Fill it in', 'Skip it without a note'], answer: 1 },
        { type: 'choice', q: 'The surface water does not drain away. The borehole is…', ref: 'Flooded Monitoring Wells',
          options: ['Fine to monitor', 'Considered flooded: don\'t try to monitor; try bailing it out', 'Abandoned for good', 'Dipped only, no note needed'], answer: 1 },
        { type: 'tf', q: 'If a hole keeps refilling with groundwater, that is representative of the ground: record it, no further action for now.', answer: true, ref: 'Flooded Monitoring Wells' },
      ] },
      { id: 'tp01-flood2', title: 'Flooded well on the day', items: [
        { type: 'scenario', title: 'BH07', intro: ['You lift the cover at BH07. The chamber is full of surface water, over the top of the standpipe. No sheen, no smell.'], steps: [
          { q: 'First?', options: [
            { t: 'Record it, then take the bung out to see whether the water drains down', ok: true, why: 'Slightly flooded with no obvious contamination: record it and remove the bung.' },
            { t: 'Connect the meter and start the flow reading', why: 'Water over the pipe would be sucked into the meter.' },
            { t: 'Put the cover back and skip it without a note', why: 'Always record it. The PM needs to know.' }] },
          { say: 'The water **drains away** down the borehole.', q: 'Can you monitor gas now?', options: [
            { t: 'No: replace the valve, record the water level noting surface water got in, and monitor gas on the next visit', ok: true, why: 'Surface water has just gone down the hole, so gas readings now wouldn\'t be representative.' },
            { t: 'Yes, straight away', why: 'Surface water has just entered the well. Record it and monitor on a return visit.' },
            { t: 'Wait 5 minutes and then monitor', why: 'TP01 says monitor on a return visit.' }] },
          { say: 'Next visit: the hole is full of water again to the same level, and bailing doesn\'t lower it. It\'s groundwater.', q: 'What now?', options: [
            { t: 'Record it: it\'s representative of the ground. The PM decides if gas monitoring there is still useful', ok: true, why: 'A hole that keeps filling with groundwater reflects site conditions. No further action at this stage.' },
            { t: 'Keep bailing until it\'s empty', why: 'Groundwater will keep coming back. Record it.' },
            { t: 'Monitor gas through the water', why: 'Flooded above the response zone, readings won\'t be usable.' }] },
        ] },
      ] },
      { id: 'tp01-leave', title: 'Before leaving site', items: [
        { type: 'order', q: 'Put the end-of-visit steps in order', ref: 'Prior to leaving site 14–17', steps: [
          'Record the ambient gases and atmospheric conditions', 'Note the pressure trend before and during the visit', 'Clean the kit, purge the meter and switch everything off',
          'If any hole couldn\'t be fully monitored, call the PM before leaving'] },
        { type: 'spot', q: 'A colleague\'s notes from yesterday\'s round. Tap the lines that break TP01.', ref: 'Whole protocol', lines: [
          { t: 'Ambient 08:55: O₂ 20.9 %, CO₂ 0.1 %, CH₄ 0.0 %, 1009 mb' },
          { t: 'Ambient O₂ read 19.4 % at the end; changed it to 20.9 % as the meter looked off', bad: true, why: 'Never alter readings. Record what the meter shows and talk to a senior.' },
          { t: 'Weather: cool, light breeze, overcast, dry, ground firm. Van thermometer 7 °C' },
          { t: 'BH02 depth to water 2.437 m', bad: true, why: 'Record to the nearest centimetre: 2.44 m.' },
          { t: 'Meter left on between holes; purged and flow zeroed each time' },
          { t: 'BH05 cover seized, not monitored. Will mention it in the report', bad: true, why: 'Gaps in the data: call the PM before leaving site.' },
          { t: 'Water up the tubing at BH08; changed filter, went straight on to the next site', bad: true, why: 'Check the meter works and call a senior before going to another site.' }] },
        { type: 'choice', q: 'One borehole couldn\'t be monitored. When do you tell the PM?', ref: 'Prior to leaving site 17',
          options: ['Before leaving site', 'In the weekly report', 'Back at the office', 'Only if asked'], answer: 0 },
      ] },
    ] },
  ],
});
