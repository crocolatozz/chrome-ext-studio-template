/* MV3 Demo Helper - Side Panel Script v1.3.0 (Strict MV3 CSP) */
(function () {
  'use strict';

  var stateEl = document.getElementById('sp-state');
  var alarmBtn = document.getElementById('sp-alarm-btn');
  var miniBtn = document.getElementById('sp-mini-btn');

  function refresh() {
    chrome.storage.local.get(null, function (localData) {
      document.documentElement.setAttribute('data-theme', localData.theme === 'dark' ? 'dark' : 'light');
      chrome.storage.session.get(null, function (sessionData) {
        stateEl.textContent = JSON.stringify({ local: localData, session: sessionData }, null, 2);
      });
    });
  }

  refresh();
  chrome.storage.onChanged.addListener(refresh);

  alarmBtn.addEventListener('click', function () {
    chrome.runtime.sendMessage({ action: 'SCHEDULE_DEMO_ALARM' });
  });

  miniBtn.addEventListener('click', function () {
    chrome.windows.create({
      type: 'popup',
      url: chrome.runtime.getURL('mini.html'),
      width: 340,
      height: 360
    });
  });
})();
