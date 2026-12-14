/* MV3 Demo Helper - Popup Script v1.3.0 (Strict MV3 CSP) */
(function () {
  'use strict';

  var extNameEl = document.getElementById('ext-name');
  var extVersionEl = document.getElementById('ext-version');
  var activeTabEl = document.getElementById('active-tab-url');
  var noteInput = document.getElementById('note-input');
  var statusBox = document.getElementById('status-box');

  var saveBtn = document.getElementById('save-note-btn');
  var readBtn = document.getElementById('read-note-btn');
  var pingBtn = document.getElementById('send-ping-btn');
  var autofillBtn = document.getElementById('send-autofill-btn');
  var testScriptingBtn = document.getElementById('test-scripting-btn');
  var pingBgBtn = document.getElementById('ping-bg-btn');
  var openMiniBtn = document.getElementById('open-mini-btn');
  var openSidepanelBtn = document.getElementById('open-sidepanel-btn');
  var notifBtn = document.getElementById('notif-btn');
  var exportBtn = document.getElementById('export-json-btn');
  var importInput = document.getElementById('import-json-input');
  var importLabel = document.getElementById('import-json-label');
  var openOptionsBtn = document.getElementById('open-options-btn');

  if (window.ExtIcons) {
    saveBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('save', 13));
    readBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('refresh', 13));
    autofillBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('send', 13));
    testScriptingBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('bolt', 13));
    pingBgBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('bolt', 13));
    openMiniBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('window', 13));
    openSidepanelBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('panel', 13));
    notifBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('bell', 13));
    exportBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('download', 13));
    importLabel.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('upload', 13));
    openOptionsBtn.insertAdjacentHTML('afterbegin', window.ExtIcons.renderIcon('settings', 13));
  }

  var manifest = chrome.runtime.getManifest();
  extNameEl.textContent = manifest.name || 'MV3 Demo Helper';
  extVersionEl.textContent = 'v' + (manifest.version || '1.3.0');

  var activeTabId = 1;
  var customCssApplied = false;

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
  }

  function renderStatus(prefixText, codeText) {
    statusBox.textContent = '';
    statusBox.appendChild(document.createTextNode(prefixText));
    if (codeText !== undefined && codeText !== null) {
      var codeEl = document.createElement('code');
      codeEl.textContent = String(codeText);
      statusBox.appendChild(codeEl);
    }
  }

  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (tabs && tabs.length > 0) {
      activeTabId = tabs[0].id;
      activeTabEl.textContent = '#' + tabs[0].id + ' · ' + tabs[0].url;
    }
  });

  function loadStoredNote() {
    chrome.storage.local.get(
      { demoNote: 'Entri dari Popup', defaultCategory: 'Ekstensi MV3', theme: 'light' },
      function (data) {
        applyTheme(data.theme);
        noteInput.value = data.demoNote || '';
        var lang = chrome.i18n && chrome.i18n.getUILanguage ? chrome.i18n.getUILanguage() : 'id';
        var greeting = chrome.i18n && chrome.i18n.getMessage ? chrome.i18n.getMessage('popupGreeting', [lang]) : '';
        renderStatus((greeting ? greeting + ' · ' : 'Storage dimuat: '), data.demoNote || '(kosong)');
      }
    );
  }

  loadStoredNote();

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === 'local') {
      if (changes.demoNote) {
        noteInput.value = changes.demoNote.newValue || '';
        renderStatus('Sinkronisasi local onChanged: ', changes.demoNote.newValue || '(kosong)');
      }
      if (changes.theme) {
        applyTheme(changes.theme.newValue);
      }
    }
    if (area === 'session' && changes.pingCount) {
      renderStatus('Session pingCount diperbarui: ', changes.pingCount.newValue);
    }
  });

  saveBtn.addEventListener('click', function () {
    var val = noteInput.value.trim();
    chrome.storage.local.set({ demoNote: val, updatedAt: new Date().toLocaleTimeString() }, function () {
      if (chrome.runtime.lastError) {
        renderStatus('Gagal simpan: ', chrome.runtime.lastError.message);
        return;
      }
      renderStatus('Tersimpan ke ', 'chrome.storage.local');
    });
  });

  readBtn.addEventListener('click', loadStoredNote);

  pingBtn.addEventListener('click', function () {
    var payload = {
      action: 'PING_TARGET',
      note: noteInput.value.trim() || 'Halo dari Popup',
      sentAt: new Date().toISOString()
    };
    chrome.tabs.sendMessage(activeTabId, payload, function (response) {
      if (chrome.runtime.lastError) {
        renderStatus('Error: ', chrome.runtime.lastError.message);
        return;
      }
      renderStatus('Respons content: ', JSON.stringify(response));
    });
  });

  autofillBtn.addEventListener('click', function () {
    chrome.storage.local.get({ defaultCategory: 'Ekstensi MV3' }, function (cfg) {
      var itemTitle = noteInput.value.trim() || 'Item Otomatis Popup';
      chrome.tabs.sendMessage(
        activeTabId,
        {
          action: 'AUTOFILL_SAMPLE',
          data: {
            nama: itemTitle,
            kategori: cfg.defaultCategory,
            status: 'Terisi'
          }
        },
        function (response) {
          if (chrome.runtime.lastError) {
            renderStatus('Error: ', chrome.runtime.lastError.message);
            return;
          }
          renderStatus('Baris dikirim (' + (response && response.handledBy ? response.handledBy : 'target') + ') ID: ', response && response.insertedRowId);
        }
      );
    });
  });

  testScriptingBtn.addEventListener('click', function () {
    if (!chrome.scripting) {
      renderStatus('API tidak tersedia: ', 'chrome.scripting');
      return;
    }
    var demoCss = '#nested-profile-section { border-color: #3b82f6 !important; box-shadow: 0 0 0 1px rgba(59,130,246,0.45); }';
    var cssOp = customCssApplied
      ? chrome.scripting.removeCSS({ target: { tabId: activeTabId }, css: demoCss })
      : chrome.scripting.insertCSS({ target: { tabId: activeTabId }, css: demoCss });

    Promise.resolve(cssOp).then(function () {
      customCssApplied = !customCssApplied;
      return chrome.scripting.executeScript({
        target: { tabId: activeTabId },
        args: [noteInput.value.trim() || 'Scripting MV3'],
        func: function (label) {
          var host = document.getElementById('shadow-host');
          var sr = host && host.shadowRoot;
          var shadowVal = sr && sr.getElementById('shadow-input') ? sr.getElementById('shadow-input').value : '(no shadow)';
          var comp = document.getElementById('nested-company') ? document.getElementById('nested-company').value : '';
          var st = document.getElementById('nested-status');
          if (st) st.textContent = 'Injected: ' + label;
          return { shadowValue: shadowVal, nestedCompany: comp, title: document.title };
        }
      });
    }).then(function (results) {
      if (chrome.runtime.lastError) {
        renderStatus('Scripting Error: ', chrome.runtime.lastError.message);
        return;
      }
      var res = results && results[0] ? results[0].result : null;
      renderStatus('Scripting OK (CSS ' + (customCssApplied ? 'ON' : 'OFF') + '): ', JSON.stringify(res));
    }).catch(function (err) {
      renderStatus('Scripting Gagal: ', err.message);
    });
  });

  pingBgBtn.addEventListener('click', function () {
    renderStatus('Mengirim pesan async ke ', 'background.js...');
    chrome.runtime.sendMessage({ action: 'PING_BG' }, function (res) {
      renderStatus('Respons Worker: ', JSON.stringify(res));
    });
  });

  openMiniBtn.addEventListener('click', function () {
    chrome.windows.create({
      type: 'popup',
      url: chrome.runtime.getURL('mini.html'),
      width: 340,
      height: 360
    }, function (win) {
      renderStatus('Mini Window dibuka ID: ', win && win.id);
    });
  });

  openSidepanelBtn.addEventListener('click', function () {
    chrome.sidePanel.open({}, function () {
      renderStatus('Side Panel dibuka: ', 'sidepanel.html');
    });
  });

  notifBtn.addEventListener('click', function () {
    chrome.notifications.create({
      type: 'basic',
      title: 'MV3 Demo Helper',
      message: 'Catatan aktif: ' + (noteInput.value.trim() || '(kosong)')
    }, function (id) {
      renderStatus('Notifikasi terkirim: ', id);
    });
  });

  // Real Export JSON via Blob + chrome.downloads.download
  exportBtn.addEventListener('click', function () {
    chrome.storage.local.get(null, function (allData) {
      var jsonStr = JSON.stringify({ exportedAt: new Date().toISOString(), storage: allData }, null, 2);
      var blob = new Blob([jsonStr], { type: 'application/json' });
      var blobUrl = URL.createObjectURL(blob);
      chrome.downloads.download({
        url: blobUrl,
        filename: 'mv3-demo-export.json'
      }, function (dlId) {
        URL.revokeObjectURL(blobUrl);
        renderStatus('Export JSON selesai (ID #' + dlId + '): ', 'mv3-demo-export.json');
      });
    });
  });

  // Real Import JSON via FileReader / file.text() without closing popup
  importInput.addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    file.text().then(function (txt) {
      var parsed = JSON.parse(txt);
      var importedNote = (parsed && parsed.storage && parsed.storage.demoNote) || parsed.demoNote || file.name;
      chrome.storage.local.set({ demoNote: String(importedNote) }, function () {
        noteInput.value = String(importedNote);
        renderStatus('Import "' + file.name + '" (' + file.size + ' B): ', importedNote);
      });
    }).catch(function (err) {
      renderStatus('Gagal baca JSON: ', err.message);
    }).finally(function () {
      importInput.value = '';
    });
  });

  openOptionsBtn.addEventListener('click', function () {
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
  });
})();
