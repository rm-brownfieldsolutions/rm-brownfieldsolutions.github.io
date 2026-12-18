// Course: TP06 Technical Protocol, GPS Surveying (Emlid Reach RS2+).
// Plain data. How to write or change a lesson: docs/how-to-add-a-lesson.md
// The protocol's network login details are deliberately NOT included here: this repository is public.
(window.COURSES = window.COURSES || []).push({
  id: 'tp06', code: 'TP06', colour: 'survey', title: 'GPS surveying',
  source: 'TP06 Technical Protocol, GPS Surveying (Emlid Reach RS2+)',
  blurb: 'Setting up the receiver, FIX vs FLOAT, storing and staking out points.',
  units: [
    { title: 'Setting up', about: 'Kit, connecting and starting a project', lessons: [
      { id: 'tp06-kit', title: 'Kit and connecting', items: [
        { type: 'teach', title: 'Before site', text: [
          'Charge the **receiver** and the **power bank** fully before you go. Keep the receiver, antenna and cable in the case, and secure the case in the vehicle.',
          'On site: build the pole, fit the phone holder, screw the receiver on top, and **note the pole height** to the base of the receiver.',
          'Power on (hold 5 seconds), wait about 30 seconds for the network light to go **solid white**, join the receiver\'s Wi-Fi (reach:xx:xx), then open Emlid Flow.',
          'The NTRIP login is in the protocol itself. Ask a senior if your phone isn\'t set up.'] },
        { type: 'choice', q: 'Why note the pole height?', ref: 'Prior to Use', options: ['It\'s needed for the heights to be right', 'For the asset register', 'To set the Wi-Fi password', 'It isn\'t important'], answer: 0 },
        { type: 'order', q: 'Put the start-up steps in order', ref: 'Connecting Receiver', steps: [
          'Hold the power button for 5 seconds', 'Wait about 30 s for the network light to stay solid white', 'Join the receiver\'s Wi-Fi network on your phone', 'Open Emlid Flow and connect to the receiver'] },
        { type: 'tf', q: 'The extra antenna is needed for normal surveying.', answer: false, ref: 'Prior to Use', why: 'It\'s for using another unit as a base station. Not usually needed.' },
      ] },
      { id: 'tp06-project', title: 'Coordinates and the project', items: [
        { type: 'match', q: 'Match the project settings', ref: 'Starting a New Project', pairs: [
          ['Coordinate system', 'OSGB 1936 / British National Grid'], ['Vertical datum', 'ODN height (OSGM15)'], ['Export file type', 'CSV'], ['Setting-out data', 'BSL setting-out template, saved as CSV']] },
        { type: 'tf', q: 'You can change a project\'s coordinate system later if you pick the wrong one.', answer: false, ref: 'Starting a New Project', why: 'It can\'t be changed. You\'d have to start a new project, so check it at the start.' },
        { type: 'choice', q: 'You\'ve been emailed a CSV of borehole positions to set out. Best way in?', ref: 'Importing/Exporting Data',
          options: ['Save it to the phone and import it straight into Emlid Flow', 'Open it in Excel on the phone first to check it, then import', 'Type the points in by hand', 'Take a screenshot'], answer: 0,
          why: 'Opening it locally first can cause file compatibility errors.' },
      ] },
    ] },
    { title: 'Surveying', about: 'Storing points, staking out and poor signal', lessons: [
      { id: 'tp06-points', title: 'Storing points', items: [
        { type: 'teach', title: 'FIX is what you want', text: [
          'Wait for a fix before saving (a red **Waiting for Fix** banner shows until then).',
          '• **FIX** (green): the better one',
          '• **FLOAT** (amber): not as good',
          'Check the **H** and **V** accuracy: typically about **0.010–0.020 m**. Point names count up (BH01 → BH02), so check each name before saving.'] },
        { type: 'choice', q: 'Which status do you want before storing a point?', ref: 'Storing Positions', options: ['FIX (green)', 'FLOAT (amber)', 'Waiting for Fix (red)', 'Any of them'], answer: 0 },
        { type: 'row', q: 'Five attempts at BH04. Tap the best one to store.', ref: 'Storing Positions',
          table: { cols: ['Try', 'Status', 'H acc.', 'V acc.'], rows: [['1', 'FLOAT', '0.180 m', '0.260 m'], ['2', 'FLOAT', '0.064 m', '0.090 m'], ['3', 'FIX', '0.014 m', '0.019 m'], ['4', 'FIX', '0.041 m', '0.062 m'], ['5', 'Waiting', '–', '–']] },
          answer: 2, why: 'FIX, with accuracy in the usual 0.010–0.020 m range.' },
        { type: 'choice', q: 'You just stored BH03. You walk to TP01 and tap +. What\'s the risk?', ref: 'Storing Positions',
          options: ['The name will say BH04, so you must change it to TP01', 'None, it renames itself', 'It deletes BH03', 'It switches to FLOAT'], answer: 0 },
      ] },
      { id: 'tp06-day', title: 'Survey under the trees', items: [
        { type: 'scenario', title: 'Surveying a wooded site', intro: ['You\'re surveying nine exploratory holes. Three are beside a tall tree line and a two-storey building.'], steps: [
          { say: 'At WS07, under the trees, the app has been on FLOAT for two minutes, with H accuracy 0.25 m.', q: 'What do you do?', options: [
            { t: 'Think about where you\'re standing: can you move a little, or go to open ground to get a fix and come back?', ok: true, why: 'The receiver needs clear sky 30° above the horizon. Moving can help it get a fix.' },
            { t: 'Store it anyway; it\'s close enough', why: '0.25 m isn\'t the accuracy we want. Try to improve it first.' },
            { t: 'Restart the phone', why: 'The problem is the sky view, not the phone.' }] },
          { q: 'The receiver needs a clear view of the sky above…', options: [
            { t: '30° above the horizon', ok: true, why: 'Buildings, trees and vehicles block it.' },
            { t: '5° above the horizon', why: 'TP06 says 30°.' },
            { t: 'Only straight up', why: 'It needs the sky from 30° above the horizon upward.' }] },
          { say: 'Back at WS07 you get a FIX at 0.015 m.', q: 'Before saving?', options: [
            { t: 'Check the point name says WS07', ok: true, why: 'The name counts up automatically, so it may say something else.' },
            { t: 'Change the coordinate system', why: 'That can\'t be changed in a project, and shouldn\'t need to be.' },
            { t: 'Nothing, save it', why: 'Always check the point name.' }] },
          { say: 'Survey done.', q: 'How do you get the data to the office?', options: [
            { t: 'Export the job as CSV and email it', ok: true, why: 'CSV is the format to use; email is the usual route.' },
            { t: 'Screenshot the map', why: 'That loses the coordinates. Export CSV.' },
            { t: 'Read the points out over the phone', why: 'Export the CSV.' }] },
        ] },
      ] },
      { id: 'tp06-stake', title: 'Staking out', items: [
        { type: 'choice', q: 'Staking out, why face north?', ref: 'Staking Out Positions', options: ['The distances are given north/south and east/west, so it\'s easier to know which way to move', 'The receiver only works facing north', 'For a better fix', 'It doesn\'t matter'], answer: 0 },
        { type: 'choice', q: 'You\'re on the point when…', ref: 'Staking Out Positions', options: ['The R is in the centre of the screen and turns green', 'The distance reads under 1 m', 'The app beeps once', 'FLOAT shows'], answer: 0 },
        { type: 'order', q: 'Put the stake-out steps in order', ref: 'Staking Out Positions', steps: [
          'Put the positions in the setting-out template and save as CSV', 'Import the CSV into the job', 'Tap the point and then Stake out', 'Walk towards it until the R is centred and green'] },
      ] },
    ] },
  ],
});
