(function () {
  var API = null;
  var initialized = false;

  // Find SCORM 1.2 API object in parent frames
  function findAPI(win) {
    var attempts = 0;
    while (!win.API && win.parent && win.parent !== win && attempts < 10) {
      win = win.parent;
      attempts++;
    }
    return win.API || null;
  }

  function init() {
    API = findAPI(window);
    if (!API) { console.warn('[SCORM] API not found'); return; }
    var result = API.LMSInitialize('');
    if (result === 'true' || result === true) {
      initialized = true;
      API.LMSSetValue('cmi.core.lesson_status', 'incomplete');
      API.LMSCommit('');
      console.log('[SCORM] Initialized');
    }
  }

  function setStatus(status, score) {
    if (!API || !initialized) return;
    API.LMSSetValue('cmi.core.lesson_status', status);
    if (score !== undefined) {
      API.LMSSetValue('cmi.core.score.raw', String(score));
      API.LMSSetValue('cmi.core.score.min', '0');
      API.LMSSetValue('cmi.core.score.max', '100');
    }
    API.LMSCommit('');
    console.log('[SCORM] Status set to', status, '| Score:', score);
  }

  function finish() {
    if (!API || !initialized) return;
    API.LMSFinish('');
    initialized = false;
    console.log('[SCORM] Finished');
  }

  // Listen for postMessage events from the LearnTurn iframe
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.type !== 'LEARNTURN_COMPLETE') return;
    console.log('[SCORM] Received LEARNTURN_COMPLETE', data);
    setStatus('completed', data.score !== undefined ? data.score : 100);
    finish();
  });

  // Also handle partial progress events
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.type !== 'LEARNTURN_PROGRESS') return;
    if (data.status === 'started' && initialized) {
      setStatus('incomplete');
    } else if (data.status === 'in_progress' && initialized) {
      setStatus('incomplete');
      if (data.score !== undefined) {
        API.LMSSetValue('cmi.core.score.raw', String(data.score));
        API.LMSCommit('');
      }
    }
  });

  // Initialise on load
  init();
})();