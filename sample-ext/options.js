/* MV3 Demo Helper - Options Script v1.3.0 (Strict MV3 CSP) */
(function () {
  'use strict';

  var titleEl = document.getElementById('options-title');
  var urlEl = document.getElementById('options-url');
  var versionEl = document.getElementById('options-version');
  var noteEl = document.getElementById('opt-note');
  var catEl = document.getElementById('opt-category');
  var themeEl = document.getElementById('opt-theme');
  var logEl = document.getElementById('options-log');

  var saveBtn = document.getElementById('save-btn');
  var clearBtn = document.getElementById('clear-btn');
  var sendMsgBtn = document.getElementById('send-msg-btn');
  var pingBgBtn = document.getElementById('ping-bg-btn');
  var permCheckBtn = document.getElementById('perm-check-btn');
  var openWebTabBtn = document.getElementById('open-web-tab-btn');

  if (window.ExtIcons) {
    saveBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('save', 14));
    clearBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('trash', 14));
    sendMsgBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('send', 14));
    pingBgBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('bolt', 14));
    permCheckBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('settings', 14));
    openWebTabBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('window', 14));
  }

  var manifest = chrome.runtime.getManifest();
  titleEl.textContent = 'Pengaturan ' + (manifest.name || 'Ekstensi');
  urlEl.textContent = chrome.runtime.getURL('options.html');
  versionEl.textContent = 'v' + (manifest.version || '1.3.0');

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
  }

  function writeLog(label, data) {
    var time = new Date().toLocaleTimeString();
    logEl.textContent = '[' + time + '] ' + label + '\n' + JSON.stringify(data, null, 2);
  }

  function loadSettings() {
    chrome.storage.local.get(
      { demoNote: 'Entri dari Popup', defaultCategory: 'Ekstensi MV3', theme: 'light' },
      function (items) {
        noteEl.value = items.demoNote || '';
        catEl.value = items.defaultCategory || 'Ekstensi MV3';
        themeEl.value = items.theme === 'dark' ? 'dark' : 'light';
        applyTheme(themeEl.value);
        writeLog('Konfigurasi dimuat dari chrome.storage.local', items);
      }
    );
  }

  loadSettings();

  chrome.storage.onChanged.addListener(function (changes, areaName) {
    if (areaName !== 'local') return;
    if (changes.demoNote) {
      noteEl.value = changes.demoNote.newValue || '';
    }
    if (changes.defaultCategory && changes.defaultCategory.newValue) {
      catEl.value = changes.defaultCategory.newValue;
    }
    if (changes.theme && changes.theme.newValue) {
      themeEl.value = changes.theme.newValue;
      applyTheme(changes.theme.newValue);
    }
    writeLog('Event chrome.storage.onChanged diterima', changes);
  });

  document.getElementById('options-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var payload = {
      demoNote: noteEl.value.trim(),
      defaultCategory: catEl.value,
      theme: themeEl.value,
      updatedAt: new Date().toLocaleTimeString()
    };
    applyTheme(payload.theme);
    chrome.storage.local.set(payload, function () {
      writeLog('Pengaturan berhasil disimpan', payload);
    });
  });

  clearBtn.addEventListener('click', function () {
    chrome.storage.local.clear(function () {
      noteEl.value = '';
      catEl.value = 'Ekstensi MV3';
      themeEl.value = 'light';
      applyTheme('light');
      writeLog('chrome.storage.local.clear() dijalankan', {});
    });
  });

  sendMsgBtn.addEventListener('click', function () {
    chrome.tabs.sendMessage(
      1,
      {
        action: 'AUTOFILL_SAMPLE',
        data: {
          nama: noteEl.value.trim() || 'Entri dari Options',
          kategori: catEl.value,
          status: 'Aktif'
        }
      },
      function (res) {
        writeLog('Respons dari Target Web via chrome.tabs.sendMessage', res);
      }
    );
  });

  pingBgBtn.addEventListener('click', function () {
    chrome.runtime.sendMessage({ action: 'PING_BG' }, function (res) {
      writeLog('Respons async dari background.js', res);
    });
  });

  permCheckBtn.addEventListener('click', function () {
    chrome.permissions.request({
      permissions: ['unlimitedStorage'],
      origins: ['https://example.com/*']
    }, function (granted) {
      chrome.permissions.getAll(function (allPerms) {
        writeLog('chrome.permissions.request() -> ' + granted, allPerms);
      });
    });
  });

  openWebTabBtn.addEventListener('click', function () {
    chrome.tabs.create({ url: 'https://example.com', active: true }, function (tab) {
      writeLog('Tab eksternal baru dibuat via chrome.tabs.create()', tab);
    });
  });
})();
