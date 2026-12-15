// Start-up: load saved data, draw the first screen, start timers.

// loading is asynchronous (the large storage answers a moment later), so the rest waits for it
(async () => {
  await load();
  setAppH();
  try {
    if (location.hash === '#app') history.replaceState(null, '', location.href.split('#')[0]);
  } catch (e) {}
  if (IS_GAS) {
    // a gas run that was live when the app closed carries on where it was
    const L = liveRun();
    if (L) lastPending = runInfo(L.run).pending.length;
  }
  render();
  if (IS_GAS) setInterval(() => tick(false), 500); // gas run clock
  wake();
  setTimeout(() => {
    initCloud();
    initDownloads();
  }, 0);
})();
// used by the automatic tests in tests/ to look inside the app
window.__gas = {
  get S() {
    return S;
  },
  store,
  saveNow,
  exDips,
  exDipsSheet,
  ...(IS_GAS ? { runInfo, summary, flags, exSummary, exReadings, exSheet, buildCmr } : {}),
};
