/* MV3 Demo Helper - Mini Window Script v1.3.0 (Strict MV3 CSP) */
(function () {
  'use strict';

  var noteInput = document.getElementById('mini-note');
  var saveBtn = document.getElementById('mini-save-btn');
  var closeBtn = document.getElementById('mini-close-btn');

  chrome.storage.local.get({ demoNote: '', theme: 'light' }, function (data) {
    document.documentElement.setAttribute('data-theme', data.theme === 'dark' ? 'dark' : 'light');
    noteInput.value = data.demoNote || '';
  });

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'local') return;
    if (changes.demoNote) noteInput.value = changes.demoNote.newValue || '';
    if (changes.theme) document.documentElement.setAttribute('data-theme', changes.theme.newValue === 'dark' ? 'dark' : 'light');
  });

  saveBtn.addEventListener('click', function () {
    chrome.storage.local.set({ demoNote: noteInput.value.trim() });
  });

  closeBtn.addEventListener('click', function () {
    chrome.windows.getCurrent(function (win) {
      if (win && win.id && win.id !== 1) {
        chrome.windows.remove(win.id);
      }
    });
  });
})();
