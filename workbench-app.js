/* Universal Extension Workbench - Runtime Engine & MV3 Chrome API Simulator (Classic Script) */
(function () {
  'use strict';

  var SIMS = window.__WORKBENCH_SIMS__;
  if (!SIMS) {
    throw new Error('workbench-simulators.js harus dimuat sebelum workbench-app.js');
  }

  var ACTIVE_FOLDER_KEY = 'chrome_ext_sim::__active_folder__';
  var DEFAULT_TARGET_URL = 'https://localhost/target-web';
  var DEFAULT_NEWTAB_URL = 'chrome://newtab';
  var INITIAL_TARGET_ROWS = [
    { id: 1, name: 'Formulir Pendaftaran Mitra', category: 'Onboarding', status: 'Aktif' },
    { id: 2, name: 'Data Katalog Produk Q4', category: 'Inventaris', status: 'Draft' },
    { id: 3, name: 'Konfigurasi Webhook API', category: 'Integrasi', status: 'Aktif' }
  ];

  var state = {
    folder: 'sample-ext',
    loadGeneration: 0,
    manifest: null,
    entryPoints: {
      popup: 'popup.html',
      options: 'options.html',
      sidePanel: null,
      serviceWorker: null,
      serviceWorkerType: 'classic',
      contentScripts: [],
      iconPath: null,
      hostPermissions: []
    },
    tabs: [],
    activeTabId: 1,
    nextTabId: 1,
    targetRows: INITIAL_TARGET_ROWS.map(function (r) { return Object.assign({}, r); }),
    nextRowId: 4,
    popupOpen: false,
    popupOpenGuardUntil: 0,
    filePickerGuardUntil: 0,
    sidePanelOpen: false,
    sidePanelWidth: 340,
    sidePanelOptions: { enabled: true, path: '' },
    devtoolsOpen: true,
    activeDevtoolsTab: 'console',
    logs: [],
    preflightFindings: [],
    reportedHostWarnings: new Set(),
    reportedAssetErrors: new Set(),
    sessionStorageByFolder: Object.create(null),
    grantedPermissionsByFolder: Object.create(null),
    i18nMessages: Object.create(null),
    i18nLocale: (navigator.language || 'id').split('-')[0].toLowerCase() || 'id',
    actionState: {
      badgeText: '',
      badgeColor: '#ef4444',
      title: ''
    },
    contextMenus: [],
    contextMenuListeners: new Set(),
    storageListeners: new Set(),
    runtimeMessageListeners: new Set(),
    onInstalledListeners: new Set(),
    alarmListeners: new Set(),
    notificationClickListeners: new Set(),
    notificationCloseListeners: new Set(),
    windowRemovedListeners: new Set(),
    trackedWorkers: new Set(),
    trackedTimers: new Set(),
    alarms: Object.create(null),
    notifications: Object.create(null),
    miniWindows: [],
    nextWindowId: 10,
    nextDownloadId: 1,
    popupObserversCleanup: null,
    hasInstalledFired: Object.create(null),
    optionsLoadedOnce: false,
    sidePanelLoadedOnce: false
  };

  // DOM Elements
  var elTabsList = document.getElementById('tabs-list');
  var elNewTabBtn = document.getElementById('new-tab-btn');
  var elNavBackBtn = document.getElementById('nav-back-btn');
  var elNavForwardBtn = document.getElementById('nav-forward-btn');
  var elNavReloadBtn = document.getElementById('nav-reload-btn');
  var elExtActionBtn = document.getElementById('ext-action-btn');
  var elExtIconImg = document.getElementById('ext-icon-img');
  var elExtIconFallback = document.getElementById('ext-icon-fallback');
  var elExtBadge = document.getElementById('ext-badge');
  var elAddressForm = document.getElementById('address-form');
  var elAddressInput = document.getElementById('address-input');
  var elManifestMeta = document.getElementById('manifest-meta');
  var elFolderForm = document.getElementById('folder-form');
  var elFolderInput = document.getElementById('folder-input');
  var elResetStorageBtn = document.getElementById('reset-storage-btn');
  var elResetLocalStorageBtn = document.getElementById('reset-local-storage-btn');
  var elResetSessionStorageBtn = document.getElementById('reset-session-storage-btn');
  var elSidepanelToggleBtn = document.getElementById('sidepanel-toggle-btn');
  var elDevtoolsToggleBtn = document.getElementById('devtools-toggle-btn');
  var elDevtoolsCount = document.getElementById('devtools-count');

  var elBrowserViewport = document.querySelector('.browser-viewport');
  var elTabPanels = document.getElementById('tab-panels');
  var elOptionsFrame = document.getElementById('options-frame');
  var elOptionsError = document.getElementById('options-error');
  var elOptionsErrorText = document.getElementById('options-error-text');
  var elOptionsRetryBtn = document.getElementById('options-retry-btn');
  var elBgWorkerFrame = document.getElementById('bg-worker-frame');

  var elSidepanelContainer = document.getElementById('sidepanel-container');
  var elSidepanelResizer = document.getElementById('sidepanel-resizer');
  var elSidepanelTitle = document.getElementById('sidepanel-title');
  var elSidepanelCloseBtn = document.getElementById('sidepanel-close-btn');
  var elSidepanelFrame = document.getElementById('sidepanel-frame');
  var elSidepanelError = document.getElementById('sidepanel-error');
  var elSidepanelErrorText = document.getElementById('sidepanel-error-text');
  var elDragShield = document.getElementById('drag-shield');

  var elPopupBackdrop = document.getElementById('popup-backdrop');
  var elPopupPopover = document.getElementById('popup-popover');
  var elPopupWinTitle = document.getElementById('popup-win-title');
  var elPopupSizeLabel = document.getElementById('popup-size-label');
  var elPopupCloseBtn = document.getElementById('popup-close-btn');
  var elPopupFrame = document.getElementById('popup-frame');
  var elPopupError = document.getElementById('popup-error');
  var elPopupErrorText = document.getElementById('popup-error-text');
  var elPopupRetryBtn = document.getElementById('popup-retry-btn');

  var elMiniWindowsLayer = document.getElementById('mini-windows-layer');
  var elNotificationsLayer = document.getElementById('notifications-layer');
  var elContextMenu = document.getElementById('context-menu');

  var elDevtoolsDrawer = document.getElementById('devtools-drawer');
  var elDevtoolsCloseBtn = document.getElementById('devtools-close-btn');
  var elCopyAllLogsBtn = document.getElementById('copy-all-logs-btn');
  var elClearConsoleBtn = document.getElementById('clear-console-btn');
  var elDtTabConsole = document.getElementById('dt-tab-console');
  var elDtTabStorage = document.getElementById('dt-tab-storage');
  var elDtTabManifest = document.getElementById('dt-tab-manifest');
  var elDtPanelConsole = document.getElementById('dt-panel-console');
  var elDtPanelStorage = document.getElementById('dt-panel-storage');
  var elDtPanelManifest = document.getElementById('dt-panel-manifest');
  var elLogEmpty = document.getElementById('log-empty');
  var elLogList = document.getElementById('log-list');
  var elLocalStoragePrefix = document.getElementById('local-storage-prefix');
  var elLocalStorageContent = document.getElementById('local-storage-content');
  var elSessionStorageContent = document.getElementById('session-storage-content');
  var elPreflightWarnBadge = document.getElementById('preflight-warn-badge');
  var elPreflightSummaryMeta = document.getElementById('preflight-summary-meta');
  var elPreflightListContent = document.getElementById('preflight-list-content');
  var elWorkersSummaryMeta = document.getElementById('workers-summary-meta');
  var elWorkersInfoContent = document.getElementById('workers-info-content');
  var elManifestJsonContent = document.getElementById('manifest-json-content');

  // --- Utilities & Security ---
  function validateFolder(raw) {
    var cleaned = String(raw || '')
      .trim()
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '');

    if (!cleaned) {
      return { ok: true, folder: 'sample-ext' };
    }
    if (cleaned.includes('..') || cleaned.includes(':') || cleaned.startsWith('.')) {
      return { ok: false, error: 'Nama folder tidak valid (path traversal ditolak): ' + cleaned };
    }
    if (!/^[a-zA-Z0-9._-]+(?:\/[a-zA-Z0-9._-]+)*$/.test(cleaned)) {
      return { ok: false, error: 'Nama folder mengandung karakter terlarang: ' + cleaned };
    }
    return { ok: true, folder: cleaned };
  }

  function normalizeRelPath(p, fallback) {
    var val = String(p || fallback || '').trim().replace(/^\/+/, '');
    if (!val || val.includes('..')) return fallback || '';
    return val;
  }

  function normalizeAddressInput(rawInput) {
    var raw = String(rawInput || '').trim();
    if (!raw) return DEFAULT_NEWTAB_URL;
    if (/^(chrome|chrome-extension):\/\//i.test(raw)) return raw;
    if (/^(javascript|data|vbscript|file):/i.test(raw)) return DEFAULT_NEWTAB_URL;
    if (/^(https?:\/\/)?localhost\/target-web\/?$/i.test(raw)) return DEFAULT_TARGET_URL;
    if (/^https?:\/\//i.test(raw)) return raw;
    return 'https://' + raw;
  }

  function classifyTabUrl(url) {
    var str = String(url || '').trim();
    if (!str || str === DEFAULT_NEWTAB_URL || str.startsWith('chrome://newtab')) {
      return 'newtab';
    }
    if (str === DEFAULT_TARGET_URL || /^https?:\/\/localhost(\/target-web)?\/?$/i.test(str)) {
      return 'target';
    }
    return 'web';
  }

  function getExtId(folder) {
    return 'sim' + String(folder || '').replace(/[^a-zA-Z0-9_-]/g, '').toLowerCase() + 'mv3';
  }

  function getExtensionUrl(folder, relPath) {
    var clean = String(relPath || '').replace(/^\/+/, '');
    return 'chrome-extension://' + getExtId(folder) + '/' + clean;
  }

  function getRealAssetUrl(folder, relPath) {
    return SIMS.resolveExtAssetUrl(folder, relPath, window.location.href, getExtId(folder));
  }

  function getLocalStorageKey(folder) {
    return 'chrome_ext_sim::' + folder + '::local';
  }

  function readLocalMap(folder) {
    try {
      var raw = window.localStorage.getItem(getLocalStorageKey(folder));
      if (!raw) return {};
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (err) {
      return {};
    }
  }

  function writeLocalMap(folder, mapObj) {
    window.localStorage.setItem(getLocalStorageKey(folder), JSON.stringify(mapObj));
    renderStorageInspector();
  }

  function getSessionMap(folder) {
    if (!state.sessionStorageByFolder[folder]) {
      state.sessionStorageByFolder[folder] = Object.create(null);
    }
    return state.sessionStorageByFolder[folder];
  }

  function getGrantedPermissions(folder) {
    if (!state.grantedPermissionsByFolder[folder]) {
      state.grantedPermissionsByFolder[folder] = {
        permissions: new Set(),
        origins: new Set()
      };
    }
    return state.grantedPermissionsByFolder[folder];
  }

  function syncGrantedPermissionsFromManifest(folder, manifest) {
    var bucket = getGrantedPermissions(folder);
    bucket.permissions.clear();
    bucket.origins.clear();
    if (!manifest || typeof manifest !== 'object') return;
    if (Array.isArray(manifest.permissions)) {
      manifest.permissions.forEach(function (p) { bucket.permissions.add(String(p)); });
    }
    if (Array.isArray(manifest.host_permissions)) {
      manifest.host_permissions.forEach(function (o) { bucket.origins.add(String(o)); });
    }
  }

  function isHostOriginPermitted(folder, targetUrl) {
    var bucket = getGrantedPermissions(folder);
    var patterns = Array.from(bucket.origins);
    if (state.manifest && Array.isArray(state.manifest.host_permissions)) {
      state.manifest.host_permissions.forEach(function (p) {
        if (!patterns.includes(p)) patterns.push(p);
      });
    }
    return matchesUrlPattern(patterns, targetUrl);
  }

  function reportMissingHostPermission(folder, contextType, url, origin) {
    var warnKey = folder + '|' + contextType + '|' + origin;
    if (state.reportedHostWarnings.has(warnKey)) return;
    state.reportedHostWarnings.add(warnKey);
    addPreflightFinding(
      'warn',
      contextType,
      'Fetch eksternal ke "' + origin + '" belum dideklarasikan di manifest.host_permissions (URL: ' + url + ').'
    );
    renderPreflightDiagnostics();
  }

  function escapeHtml(str) {
    return SIMS.escapeHtml(str);
  }

  function safeJson(val) {
    try {
      return JSON.stringify(val, null, 2);
    } catch (err) {
      return String(val);
    }
  }

  function cloneVal(val) {
    if (val === undefined) return undefined;
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (err) {
      return val;
    }
  }

  function formatTime(d) {
    return [
      String(d.getHours()).padStart(2, '0'),
      String(d.getMinutes()).padStart(2, '0'),
      String(d.getSeconds()).padStart(2, '0')
    ].join(':');
  }

  async function copyTextSafe(text) {
    var value = String(text === undefined || text === null ? '' : text);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(value);
        return true;
      } catch (err) {
        // Fallback to textarea execCommand below
      }
    }
    try {
      var ta = document.createElement('textarea');
      ta.value = value;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (err) {
      return false;
    }
  }

  function flashCopyFeedback(btn, ok) {
    if (!btn) return;
    var orig = btn.getAttribute('data-orig-label') || btn.textContent;
    btn.setAttribute('data-orig-label', orig);
    btn.textContent = ok ? 'Copied!' : 'Gagal';
    if (ok) btn.classList.add('is-copied');
    if (btn._copyTimer) window.clearTimeout(btn._copyTimer);
    btn._copyTimer = window.setTimeout(function () {
      btn.textContent = orig;
      btn.classList.remove('is-copied');
    }, 1200);
  }

  function resolveManifestIconPath(manifest) {
    if (!manifest || typeof manifest !== 'object') return null;
    var actionIcon = manifest.action && manifest.action.default_icon;
    if (typeof actionIcon === 'string' && actionIcon.trim()) {
      return normalizeRelPath(actionIcon, '');
    }
    if (actionIcon && typeof actionIcon === 'object') {
      var pref = ['32', '48', '16', '128'];
      for (var i = 0; i < pref.length; i++) {
        if (actionIcon[pref[i]]) return normalizeRelPath(actionIcon[pref[i]], '');
      }
      var first = Object.values(actionIcon)[0];
      if (first) return normalizeRelPath(first, '');
    }
    if (manifest.icons && typeof manifest.icons === 'object') {
      var iconPref = ['32', '48', '16', '128'];
      for (var j = 0; j < iconPref.length; j++) {
        if (manifest.icons[iconPref[j]]) return normalizeRelPath(manifest.icons[iconPref[j]], '');
      }
      var firstIcon = Object.values(manifest.icons)[0];
      if (firstIcon) return normalizeRelPath(firstIcon, '');
    }
    return null;
  }

  // --- Tracked Workers & Timers Clean Teardown ---
  function teardownTrackedResources(targetWin) {
    for (var wEntry of Array.from(state.trackedWorkers)) {
      if (!targetWin || wEntry.win === targetWin) {
        try {
          if (wEntry.worker && typeof wEntry.worker.terminate === 'function') {
            wEntry.worker.terminate();
          }
        } catch (err) {
          // ignore
        }
        state.trackedWorkers.delete(wEntry);
      }
    }
    for (var tEntry of Array.from(state.trackedTimers)) {
      if (!targetWin || tEntry.win === targetWin) {
        try {
          if (tEntry.kind === 'interval') window.clearInterval(tEntry.id);
          else window.clearTimeout(tEntry.id);
          if (tEntry.win && !tEntry.win.closed) {
            if (tEntry.kind === 'interval' && tEntry.origClearInterval) tEntry.origClearInterval(tEntry.id);
            if (tEntry.kind === 'timeout' && tEntry.origClearTimeout) tEntry.origClearTimeout(tEntry.id);
          }
        } catch (err) {
          // ignore
        }
        state.trackedTimers.delete(tEntry);
      }
    }
  }

  function wrapContextWindow(iframeWin, folder, contextType, bootGen) {
    if (!iframeWin || iframeWin.__WB_WRAPPED__) return;
    iframeWin.__WB_WRAPPED__ = true;

    var origSetTimeout = iframeWin.setTimeout.bind(iframeWin);
    var origClearTimeout = iframeWin.clearTimeout.bind(iframeWin);
    var origSetInterval = iframeWin.setInterval.bind(iframeWin);
    var origClearInterval = iframeWin.clearInterval.bind(iframeWin);
    var timerMap = new Map();

    iframeWin.setTimeout = function (fn, delay) {
      var args = Array.prototype.slice.call(arguments, 2);
      var entry = null;
      var wrapped = function () {
        if (entry) state.trackedTimers.delete(entry);
        if (bootGen !== state.loadGeneration) return;
        if (typeof fn === 'function') return fn.apply(iframeWin, args);
      };
      var id = origSetTimeout(wrapped, delay);
      entry = { id: id, kind: 'timeout', win: iframeWin, gen: bootGen, origClearTimeout: origClearTimeout };
      timerMap.set('t:' + id, entry);
      state.trackedTimers.add(entry);
      return id;
    };

    iframeWin.clearTimeout = function (id) {
      var entry = timerMap.get('t:' + id);
      if (entry) {
        state.trackedTimers.delete(entry);
        timerMap.delete('t:' + id);
      }
      return origClearTimeout(id);
    };

    iframeWin.setInterval = function (fn, delay) {
      var args = Array.prototype.slice.call(arguments, 2);
      var wrapped = function () {
        if (bootGen !== state.loadGeneration) return;
        if (typeof fn === 'function') return fn.apply(iframeWin, args);
      };
      var id = origSetInterval(wrapped, delay);
      var entry = { id: id, kind: 'interval', win: iframeWin, gen: bootGen, origClearInterval: origClearInterval };
      timerMap.set('i:' + id, entry);
      state.trackedTimers.add(entry);
      return id;
    };

    iframeWin.clearInterval = function (id) {
      var entry = timerMap.get('i:' + id);
      if (entry) {
        state.trackedTimers.delete(entry);
        timerMap.delete('i:' + id);
      }
      return origClearInterval(id);
    };

    if (typeof iframeWin.Worker === 'function') {
      var OrigWorker = iframeWin.Worker;
      iframeWin.Worker = function (scriptURL, options) {
        var resolvedWorkerUrl = typeof scriptURL === 'string'
          ? SIMS.resolveExtAssetUrl(folder, scriptURL, window.location.href, getExtId(folder))
          : scriptURL;
        var instance = new OrigWorker(resolvedWorkerUrl, options);
        var wEntry = { worker: instance, win: iframeWin, gen: bootGen, ctx: contextType };
        state.trackedWorkers.add(wEntry);
        var origTerminate = instance.terminate.bind(instance);
        instance.terminate = function () {
          state.trackedWorkers.delete(wEntry);
          return origTerminate();
        };
        return instance;
      };
      iframeWin.Worker.prototype = OrigWorker.prototype;
    }

    var origFetch = iframeWin.fetch;
    if (typeof origFetch === 'function') {
      var extId = getExtId(folder);
      iframeWin.fetch = function (input, init) {
        var resolvedInput = input;
        var rawUrl = '';

        if (typeof input === 'string') {
          resolvedInput = SIMS.resolveExtAssetUrl(folder, input, window.location.href, extId);
          rawUrl = resolvedInput;
        } else if (input && typeof input.url === 'string') {
          rawUrl = input.url;
          var normalizedReqUrl = SIMS.resolveExtAssetUrl(folder, rawUrl, window.location.href, extId);
          if (normalizedReqUrl !== rawUrl && typeof iframeWin.Request === 'function') {
            try {
              resolvedInput = new iframeWin.Request(normalizedReqUrl, input);
              rawUrl = normalizedReqUrl;
            } catch (err) {
              // keep original Request if cloning fails (e.g. used body)
            }
          }
        }

        try {
          var parsed = new URL(rawUrl, window.location.href);
          if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.origin !== window.location.origin) {
            if (!isHostOriginPermitted(folder, parsed.href)) {
              reportMissingHostPermission(folder, contextType, parsed.href, parsed.origin);
            }
          }
        } catch (err) {
          // ignore invalid URL
        }

        // Fetch deadline guard (15s) if caller didn't pass an AbortSignal
        var hasCustomSignal = init && init.signal;
        var AbortCtrl = iframeWin.AbortController || window.AbortController;
        if (!hasCustomSignal && typeof AbortCtrl === 'function') {
          var controller = new AbortCtrl();
          var nextInit = Object.assign({}, init || {}, { signal: controller.signal });
          var deadlineTimer = window.setTimeout(function () {
            try {
              controller.abort();
            } catch (err) {
              // ignore
            }
          }, 15000);
          return origFetch.call(this, resolvedInput, nextInit).finally(function () {
            window.clearTimeout(deadlineTimer);
          });
        }

        return origFetch.call(this, resolvedInput, init);
      };
    }
  }

  // --- Logging & DevTools Inspectors ---
  function addLog(level, tag, summary, payload) {
    state.logs.unshift({
      time: formatTime(new Date()),
      level: level,
      tag: tag,
      summary: summary,
      payload: payload
    });
    if (state.logs.length > 180) {
      state.logs.length = 180;
    }
    renderLogs();
  }

  function formatLogEntryText(item) {
    var head = '[' + item.time + '] [' + item.tag + '] ' + item.summary;
    if (item.payload !== undefined) {
      return head + '\n' + safeJson(item.payload);
    }
    return head;
  }

  function renderLogs() {
    elDevtoolsCount.textContent = String(state.logs.length);
    if (elCopyAllLogsBtn) {
      elCopyAllLogsBtn.disabled = state.logs.length === 0;
    }
    if (state.logs.length === 0) {
      elLogEmpty.style.display = 'block';
      elLogList.innerHTML = '';
      return;
    }
    elLogEmpty.style.display = 'none';
    elLogList.innerHTML = state.logs.map(function (item, idx) {
      var payloadHtml = item.payload !== undefined
        ? (
          '<div class="log-payload-wrap">' +
            '<div class="log-payload-header">' +
              '<span class="log-payload-label">Payload</span>' +
              '<button type="button" class="btn btn-xs btn-copy" data-copy-log-idx="' + idx + '" aria-label="Copy payload log">Copy</button>' +
            '</div>' +
            '<pre class="log-payload">' + escapeHtml(safeJson(item.payload)) + '</pre>' +
          '</div>'
        )
        : '';
      return (
        '<div class="log-entry">' +
          '<span class="log-time">' + escapeHtml(item.time) + '</span>' +
          '<span class="log-level level-' + escapeHtml(item.level) + '">' + escapeHtml(item.tag) + '</span>' +
          '<div class="log-content">' +
            '<div class="log-summary">' + escapeHtml(item.summary) + '</div>' +
            payloadHtml +
          '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderStorageBlock(containerEl, mapObj, emptyLabel) {
    var keys = Object.keys(mapObj || {});
    if (keys.length === 0) {
      containerEl.innerHTML = '<div style="font-size:12px; color:var(--text-muted);">' + escapeHtml(emptyLabel) + '</div>';
      return;
    }
    containerEl.innerHTML = keys.map(function (k) {
      return (
        '<div class="storage-row">' +
          '<div class="storage-key">' + escapeHtml(k) + '</div>' +
          '<div class="storage-val">' + escapeHtml(safeJson(mapObj[k])) + '</div>' +
        '</div>'
      );
    }).join('');
  }

  function renderStorageInspector() {
    elLocalStoragePrefix.textContent = getLocalStorageKey(state.folder);
    renderStorageBlock(elLocalStorageContent, readLocalMap(state.folder), 'Belum ada data di storage.local');
    renderStorageBlock(elSessionStorageContent, getSessionMap(state.folder), 'Belum ada data di storage.session');
  }

  function renderPreflightDiagnostics() {
    var issues = state.preflightFindings.filter(function (f) { return f.severity !== 'ok'; });
    elPreflightWarnBadge.textContent = issues.length > 0 ? '(' + issues.length + ')' : '';
    elPreflightSummaryMeta.textContent = issues.length > 0 ? issues.length + ' peringatan' : 'bersih';

    if (state.preflightFindings.length === 0) {
      elPreflightListContent.innerHTML = '<div class="preflight-item"><span class="preflight-sev-ok">OK</span> Semua pemeriksaan CSP, host_permissions & entry point lolos tanpa peringatan.</div>';
      return;
    }

    elPreflightListContent.innerHTML = state.preflightFindings.map(function (item) {
      var cls = item.severity === 'error'
        ? 'preflight-sev-error'
        : (item.severity === 'warn' ? 'preflight-sev-warn' : 'preflight-sev-ok');
      return (
        '<div class="preflight-item">' +
          '<span class="' + cls + '">' + escapeHtml(item.severity.toUpperCase()) + '</span> · ' +
          '<code>' + escapeHtml(item.file) + '</code> — ' +
          escapeHtml(item.message) +
        '</div>'
      );
    }).join('');
  }

  function renderManifestInspector() {
    var ep = state.entryPoints;
    var alarmNames = Object.keys(state.alarms);
    var csLabel = ep.contentScripts.length > 0
      ? ep.contentScripts.map(function (c) {
          return (c.matchesTarget ? '[MATCH] ' : '[SKIP] ') + c.js.join(', ') + ' (' + c.runAt + ')';
        }).join(' | ')
      : '(tidak ada)';

    var rows = [
      ['Popup Entry', ep.popup || '(tidak didefinisikan)'],
      ['Options Entry', ep.options || '(tidak didefinisikan)'],
      ['Side Panel', ep.sidePanel || '(tidak didefinisikan)'],
      ['Service Worker', ep.serviceWorker ? ep.serviceWorker + ' (' + ep.serviceWorkerType + ')' : '(tidak ada)'],
      ['Content Scripts', csLabel],
      ['Host Permissions', ep.hostPermissions.length > 0 ? ep.hostPermissions.join(', ') : '(tidak ada)'],
      ['Active State', 'storage:' + state.storageListeners.size + ' · msg:' + state.runtimeMessageListeners.size + ' · alarms:' + alarmNames.length + ' · workers:' + state.trackedWorkers.size + ' · timers:' + state.trackedTimers.size + ' · windows:' + state.miniWindows.length]
    ];

    elWorkersSummaryMeta.textContent = state.manifest ? 'MV' + (state.manifest.manifest_version || 3) : 'No Manifest';
    elWorkersInfoContent.innerHTML = rows.map(function (pair) {
      return (
        '<div class="storage-row">' +
          '<div class="storage-key">' + escapeHtml(pair[0]) + '</div>' +
          '<div class="storage-val">' + escapeHtml(pair[1]) + '</div>' +
        '</div>'
      );
    }).join('');
    elManifestJsonContent.textContent = state.manifest ? safeJson(state.manifest) : 'manifest.json tidak ditemukan.';
    renderPreflightDiagnostics();
  }

  function addPreflightFinding(severity, file, message) {
    state.preflightFindings.push({ severity: severity, file: file, message: message });
    if (severity === 'warn' || severity === 'error') {
      addLog(severity === 'error' ? 'error' : 'warn', 'preflight', '[' + file + '] ' + message);
    }
  }

  function scanHtmlForCspViolations(fileLabel, htmlText) {
    var inlineScriptRe = new RegExp('<script(?![^>]*\\bsrc\\s*=)[^>]*>([\\s\\S]*?)<\\/script>', 'gi');
    var inlineScripts = [];
    var m;
    while ((m = inlineScriptRe.exec(htmlText)) !== null) {
      if (m[1] && m[1].trim().length > 0) inlineScripts.push(m[0]);
    }
    if (inlineScripts.length > 0) {
      addPreflightFinding('warn', fileLabel, 'Ditemukan ' + inlineScripts.length + ' inline <script> — melanggar Strict MV3 CSP.');
    }

    var inlineAttrRe = /\s(on[a-z]+)\s*=\s*(['"])/gi;
    var foundAttrs = new Set();
    while ((m = inlineAttrRe.exec(htmlText)) !== null) {
      foundAttrs.add(m[1].toLowerCase());
    }
    if (foundAttrs.size > 0) {
      addPreflightFinding('warn', fileLabel, 'Atribut inline handler (' + Array.from(foundAttrs).join(', ') + ') melanggar Strict MV3 CSP.');
    }

    if (/href\s*=\s*['"]\s*javascript:/i.test(htmlText)) {
      addPreflightFinding('warn', fileLabel, 'Tautan javascript: URI melanggar Strict MV3 CSP.');
    }
  }

  function setDevtoolsOpen(isOpen) {
    state.devtoolsOpen = Boolean(isOpen);
    elDevtoolsDrawer.classList.toggle('is-open', state.devtoolsOpen);
    elDevtoolsToggleBtn.setAttribute('aria-expanded', String(state.devtoolsOpen));
    elDevtoolsToggleBtn.classList.toggle('is-active', state.devtoolsOpen);
    if (state.popupOpen) {
      window.requestAnimationFrame(positionPopupPopover);
    }
  }

  function setDevtoolsTab(tabName) {
    state.activeDevtoolsTab = tabName;
    var map = {
      console: [elDtTabConsole, elDtPanelConsole],
      storage: [elDtTabStorage, elDtPanelStorage],
      manifest: [elDtTabManifest, elDtPanelManifest]
    };
    Object.keys(map).forEach(function (key) {
      var active = key === tabName;
      map[key][0].classList.toggle('is-active', active);
      map[key][0].setAttribute('aria-selected', String(active));
      map[key][1].classList.toggle('is-active', active);
    });
    if (tabName === 'storage') renderStorageInspector();
    if (tabName === 'manifest') renderManifestInspector();
  }

  // --- Extension Action Button (Standalone Icon-Only + Badge + Tooltip) ---
  function renderActionButton() {
    var name = (state.manifest && state.manifest.name) || state.folder;
    var ver = (state.manifest && state.manifest.version) ? 'v' + state.manifest.version : 'MV3';
    var defaultTitle = (state.manifest && state.manifest.action && state.manifest.action.default_title) || name;
    var baseTooltip = state.actionState.title || (defaultTitle + ' · ' + ver);

    elExtActionBtn.title = baseTooltip + ' (Ctrl+Shift+E)';
    elExtActionBtn.setAttribute('aria-label', baseTooltip);

    var iconPath = state.entryPoints.iconPath;
    if (iconPath) {
      var iconUrl = getRealAssetUrl(state.folder, iconPath);
      if (elExtIconImg.getAttribute('data-loaded-src') !== iconUrl) {
        elExtIconImg.setAttribute('data-loaded-src', iconUrl);
        elExtIconImg.onload = function () {
          elExtIconImg.classList.add('is-visible');
          elExtIconFallback.classList.add('is-hidden');
        };
        elExtIconImg.onerror = function () {
          elExtIconImg.classList.remove('is-visible');
          elExtIconFallback.classList.remove('is-hidden');
          addPreflightFinding('warn', iconPath, 'File ikon ekstensi tidak ditemukan atau gagal dimuat.');
          renderPreflightDiagnostics();
        };
        elExtIconImg.src = iconUrl;
      }
    } else {
      elExtIconImg.removeAttribute('data-loaded-src');
      elExtIconImg.removeAttribute('src');
      elExtIconImg.classList.remove('is-visible');
      elExtIconFallback.classList.remove('is-hidden');
    }

    if (state.actionState.badgeText) {
      elExtBadge.textContent = state.actionState.badgeText;
      elExtBadge.style.backgroundColor = state.actionState.badgeColor || '#ef4444';
      elExtBadge.classList.add('is-visible');
    } else {
      elExtBadge.textContent = '';
      elExtBadge.classList.remove('is-visible');
    }
  }

  function normalizeColor(color) {
    if (Array.isArray(color) && color.length >= 3) {
      var r = Number(color[0]) || 0;
      var g = Number(color[1]) || 0;
      var b = Number(color[2]) || 0;
      var a = color.length >= 4 ? (Number(color[3]) > 1 ? Number(color[3]) / 255 : Number(color[3])) : 1;
      return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
    }
    return String(color || '#ef4444');
  }

  // --- Browser Tabs & Persistent Viewport Management ---
  function getActiveTab() {
    return state.tabs.find(function (t) { return t.id === state.activeTabId; }) || state.tabs[0] || null;
  }

  function getTabById(tabId) {
    return state.tabs.find(function (t) { return t.id === Number(tabId); }) || null;
  }

  function getCurrentTargetTab() {
    var active = getActiveTab();
    if (active && active.type === 'browser' && active.frameMode === 'target') return active;
    var firstTarget = state.tabs.find(function (t) { return t.type === 'browser' && t.frameMode === 'target'; });
    return firstTarget || state.tabs[0];
  }

  function getTabInternalFrame(tab) {
    if (!tab || tab.type !== 'browser' || tab.frameMode !== 'target') return null;
    return tab.internalFrameEl || null;
  }

  function formatTabTitleFromUrl(url) {
    var mode = classifyTabUrl(url);
    if (mode === 'newtab') return 'New Tab';
    if (mode === 'target') return 'Target Web Simulator';
    try {
      var u = new URL(url);
      return u.hostname || url;
    } catch (err) {
      return url;
    }
  }

  function createBrowserTabObject(initialUrl, closable) {
    var tabId = state.nextTabId++;
    var panelId = 'tab-panel-browser-' + tabId;
    var normUrl = normalizeAddressInput(initialUrl);
    var mode = classifyTabUrl(normUrl);

    var panel = document.createElement('section');
    panel.id = panelId;
    panel.className = 'tab-panel';
    panel.setAttribute('aria-label', 'Tab Browser #' + tabId);

    var internalFrame = document.createElement('iframe');
    internalFrame.className = 'page-iframe';
    if (tabId === 1) internalFrame.id = 'target-frame';
    internalFrame.title = 'Target Web Simulation';

    var newtabView = document.createElement('div');
    newtabView.className = 'newtab-view';
    newtabView.innerHTML = SIMS.createNewTabMarkup();

    var webWrap = document.createElement('div');
    webWrap.className = 'web-frame-wrap';
    webWrap.innerHTML =
      '<div class="web-origin-bar">' +
        '<span class="web-origin-status">Memuat situs eksternal (cross-origin)...</span>' +
        '<div class="web-origin-bar-actions">' +
          '<button type="button" class="btn btn-sm web-open-external-btn">Buka di Tab Browser Asli</button>' +
          '<button type="button" class="btn btn-sm web-back-target-btn">Target Web</button>' +
        '</div>' +
      '</div>' +
      '<iframe class="page-iframe external-iframe" title="External Web Preview" referrerpolicy="no-referrer"></iframe>' +
      '<div class="web-blocked-card">' +
        '<div class="web-blocked-inner">' +
          '<h3 class="web-blocked-title">Halaman Diblokir oleh X-Frame-Options / CSP</h3>' +
          '<p class="web-blocked-desc">Situs <code class="web-blocked-url"></code> menolak ditampilkan di dalam iframe atau waktu muat habis.</p>' +
          '<div class="web-blocked-actions">' +
            '<button type="button" class="btn web-open-external-btn">Buka di Tab Browser Asli</button>' +
            '<button type="button" class="btn web-back-target-btn">Kembali ke Target Web</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var externalFrame = webWrap.querySelector('.external-iframe');
    var webOriginStatus = webWrap.querySelector('.web-origin-status');
    var webBlockedCard = webWrap.querySelector('.web-blocked-card');
    var webBlockedUrlEl = webWrap.querySelector('.web-blocked-url');

    panel.appendChild(internalFrame);
    panel.appendChild(newtabView);
    panel.appendChild(webWrap);
    elTabPanels.insertBefore(panel, document.getElementById('tab-panel-options'));

    var tabObj = {
      id: tabId,
      type: 'browser',
      frameMode: mode,
      title: formatTabTitleFromUrl(normUrl),
      url: normUrl,
      history: [normUrl],
      historyIndex: 0,
      closable: Boolean(closable),
      panelId: panelId,
      internalFrameEl: internalFrame,
      newtabViewEl: newtabView,
      webWrapEl: webWrap,
      externalFrameEl: externalFrame,
      webOriginStatusEl: webOriginStatus,
      webBlockedCardEl: webBlockedCard,
      webBlockedUrlEl: webBlockedUrlEl,
      externalTimeoutId: null
    };

    var ntForm = newtabView.querySelector('.newtab-search-form');
    var ntInput = newtabView.querySelector('.newtab-search-input');
    ntForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = ntInput.value.trim();
      if (!val) return;
      navigateBrowserTab(tabObj.id, val, true);
    });

    newtabView.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-nt-action]');
      if (!btn) return;
      var act = btn.getAttribute('data-nt-action');
      if (act === 'target') {
        navigateBrowserTab(tabObj.id, DEFAULT_TARGET_URL, true);
      } else if (act === 'options') {
        openOrFocusOptionsTab();
      } else if (act === 'sidepanel') {
        setSidePanelOpen(true);
      } else if (act === 'web') {
        navigateBrowserTab(tabObj.id, btn.getAttribute('data-nt-url') || 'https://example.com', true);
      }
    });

    webWrap.querySelectorAll('.web-open-external-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        window.open(tabObj.url, '_blank', 'noopener,noreferrer');
      });
    });

    webWrap.querySelectorAll('.web-back-target-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigateBrowserTab(tabObj.id, DEFAULT_TARGET_URL, true);
      });
    });

    return tabObj;
  }

  function renderBrowserTabContent(tab) {
    if (!tab || tab.type !== 'browser') return;
    var mode = classifyTabUrl(tab.url);
    tab.frameMode = mode;
    tab.title = formatTabTitleFromUrl(tab.url);

    if (tab.externalTimeoutId) {
      window.clearTimeout(tab.externalTimeoutId);
      tab.externalTimeoutId = null;
    }

    try {
      if (tab.internalFrameEl && tab.internalFrameEl.contentWindow) {
        pruneWindowListeners(tab.internalFrameEl.contentWindow);
      }
    } catch (err) {
      // ignore
    }

    tab.internalFrameEl.classList.add('is-hidden');
    tab.newtabViewEl.classList.remove('is-visible');
    tab.webWrapEl.classList.remove('is-visible');
    tab.webBlockedCardEl.classList.remove('is-visible');

    if (mode === 'newtab') {
      tab.internalFrameEl.srcdoc = '';
      tab.externalFrameEl.removeAttribute('src');
      tab.newtabViewEl.classList.add('is-visible');
      var ntInput = tab.newtabViewEl.querySelector('.newtab-search-input');
      if (ntInput) ntInput.value = '';
    } else if (mode === 'target') {
      tab.externalFrameEl.removeAttribute('src');
      tab.internalFrameEl.classList.remove('is-hidden');
      refreshContentScriptMatches(tab.url);
      var matched = state.entryPoints.contentScripts.filter(function (cs) { return cs.matchesTarget; });
      tab.internalFrameEl.srcdoc = SIMS.buildTargetWebSrcdoc({
        folder: state.folder,
        targetUrl: tab.url,
        matchedScripts: matched,
        bootGen: state.loadGeneration,
        originHref: window.location.href,
        extId: getExtId(state.folder)
      });
      if (matched.length > 0) {
        addLog('worker', 'content_scripts', 'Content script aktif di Tab #' + tab.id + ' (' + tab.url + ')', matched.map(function (m) {
          return { js: m.js, run_at: m.runAt };
        }));
      } else if (state.entryPoints.contentScripts.length > 0) {
        addLog('tabs', 'url_matcher', 'Tidak ada content_scripts yang cocok dengan URL: ' + tab.url);
      }
    } else {
      tab.internalFrameEl.srcdoc = '';
      tab.webWrapEl.classList.add('is-visible');
      tab.webOriginStatusEl.textContent = 'Menampilkan origin eksternal (' + tab.url + '). Jika kosong karena X-Frame-Options, gunakan tombol di kanan.';
      tab.webBlockedUrlEl.textContent = tab.url;

      var settled = false;
      tab.externalTimeoutId = window.setTimeout(function () {
        if (settled) return;
        settled = true;
        tab.webBlockedCardEl.classList.add('is-visible');
        tab.webOriginStatusEl.textContent = 'Koneksi iframe timeout atau diblokir oleh X-Frame-Options.';
        addLog('warn', 'navigation', 'Iframe eksternal diblokir/timeout: ' + tab.url);
      }, 5500);

      tab.externalFrameEl.onload = function () {
        if (tab.externalTimeoutId) {
          window.clearTimeout(tab.externalTimeoutId);
          tab.externalTimeoutId = null;
        }
        settled = true;
        try {
          var extDoc = tab.externalFrameEl.contentDocument;
          if (extDoc && (!extDoc.body || extDoc.body.innerHTML.trim() === '' || extDoc.URL === 'about:blank')) {
            tab.webBlockedCardEl.classList.add('is-visible');
            tab.webOriginStatusEl.textContent = 'Halaman gagal dirender di iframe (X-Frame-Options / CSP).';
            addLog('warn', 'navigation', 'Iframe eksternal kosong/diblokir: ' + tab.url);
            return;
          }
        } catch (secErr) {
          addLog('tabs', 'cross-origin', 'Tab #' + tab.id + ' berada di origin eksternal cross-origin: ' + tab.url);
        }
        tab.webOriginStatusEl.textContent = 'Origin eksternal aktif: ' + tab.url + ' (akses DOM content_scripts dibatasi Same-Origin Policy)';
      };

      tab.externalFrameEl.onerror = function () {
        if (tab.externalTimeoutId) {
          window.clearTimeout(tab.externalTimeoutId);
          tab.externalTimeoutId = null;
        }
        settled = true;
        tab.webBlockedCardEl.classList.add('is-visible');
        addLog('warn', 'navigation', 'Iframe eksternal gagal dimuat: ' + tab.url);
      };

      tab.externalFrameEl.src = tab.url;
    }

    renderTabs();
    renderManifestInspector();
  }

  function navigateBrowserTab(tabId, rawUrl, pushHistory) {
    var tab = getTabById(tabId);
    if (!tab) return null;

    var normUrl = normalizeAddressInput(rawUrl);

    if (/^chrome-extension:\/\//i.test(normUrl)) {
      var rel = resolveTargetRelativePath(normUrl);
      if (rel) {
        return openCustomExtensionTab(rel, normUrl);
      }
    }

    if (tab.type !== 'browser') {
      tab = openNewBrowserTab(normUrl);
      return tab;
    }

    if (pushHistory !== false) {
      tab.history = tab.history.slice(0, tab.historyIndex + 1);
      if (tab.history[tab.history.length - 1] !== normUrl) {
        tab.history.push(normUrl);
        tab.historyIndex = tab.history.length - 1;
      }
    }
    tab.url = normUrl;
    renderBrowserTabContent(tab);
    addLog('tabs', 'navigation', 'Tab #' + tab.id + ' navigasi ke ' + normUrl);
    return tab;
  }

  function openNewBrowserTab(initialUrl, makeActive) {
    var tab = createBrowserTabObject(initialUrl || DEFAULT_NEWTAB_URL, true);
    state.tabs.push(tab);
    if (makeActive !== false) {
      state.activeTabId = tab.id;
    }
    renderBrowserTabContent(tab);
    return tab;
  }

  function openEmptyNewTab() {
    return openNewBrowserTab(DEFAULT_NEWTAB_URL, true);
  }

  function renderTabs() {
    elTabsList.innerHTML = state.tabs.map(function (tab) {
      var active = tab.id === state.activeTabId;
      var iconSvg = '';
      if (tab.type === 'browser') {
        if (tab.frameMode === 'newtab') {
          iconSvg = '<svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"></rect><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>';
        } else {
          iconSvg = '<svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path></svg>';
        }
      } else {
        iconSvg = '<svg class="tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>';
      }
      var closeBtn = tab.closable
        ? '<button type="button" class="tab-close-btn" data-close-tab="' + tab.id + '" title="Tutup tab" aria-label="Tutup tab">×</button>'
        : '';
      return (
        '<div class="browser-tab' + (active ? ' is-active' : '') + '" role="tab" aria-selected="' + active + '" data-tab-id="' + tab.id + '" title="' + escapeHtml(tab.title) + '" tabindex="0">' +
          iconSvg +
          '<span class="tab-title">' + escapeHtml(tab.title) + '</span>' +
          closeBtn +
        '</div>'
      );
    }).join('');

    var allPanels = elTabPanels.querySelectorAll('.tab-panel');
    allPanels.forEach(function (p) { p.classList.remove('is-active'); });

    var activeTab = getActiveTab();
    if (activeTab) {
      var panel = document.getElementById(activeTab.panelId);
      if (panel) panel.classList.add('is-active');
      elAddressInput.value = activeTab.url;
      elAddressInput.readOnly = activeTab.type !== 'browser';
    }

    if (activeTab && activeTab.type === 'browser') {
      elNavBackBtn.disabled = activeTab.historyIndex <= 0;
      elNavForwardBtn.disabled = activeTab.historyIndex >= activeTab.history.length - 1;
    } else {
      elNavBackBtn.disabled = state.tabs.length <= 1;
      elNavForwardBtn.disabled = true;
    }
  }

  function activateTab(tabId) {
    var found = getTabById(tabId);
    if (!found) return;
    state.activeTabId = found.id;
    renderTabs();
  }

  function openOrFocusOptionsTab() {
    var optionsPath = state.entryPoints.options;
    var optionsExtUrl = getExtensionUrl(state.folder, optionsPath || 'options.html');
    var existing = state.tabs.find(function (t) { return t.type === 'options'; });
    if (!existing) {
      var tabId = state.nextTabId++;
      existing = {
        id: tabId,
        type: 'options',
        title: ((state.manifest && state.manifest.name) || state.folder) + ' — Options',
        url: optionsExtUrl,
        closable: true,
        panelId: 'tab-panel-options'
      };
      state.tabs.push(existing);
    } else {
      existing.url = optionsExtUrl;
      existing.title = ((state.manifest && state.manifest.name) || state.folder) + ' — Options';
    }
    state.activeTabId = existing.id;
    renderTabs();
    if (!state.optionsLoadedOnce && optionsPath) {
      loadOptionsFrame(state.loadGeneration);
    }
    return existing;
  }

  function openCustomExtensionTab(relPath, displayUrl) {
    var cleanPath = normalizeRelPath(relPath, '');
    if (!cleanPath) return null;
    if (cleanPath === state.entryPoints.options) {
      return openOrFocusOptionsTab();
    }
    var existing = state.tabs.find(function (t) { return t.type === 'custom' && t.relPath === cleanPath; });
    if (existing) {
      state.activeTabId = existing.id;
      renderTabs();
      return existing;
    }
    var tabId = state.nextTabId++;
    var panelId = 'tab-panel-custom-' + tabId;
    var panel = document.createElement('section');
    panel.id = panelId;
    panel.className = 'tab-panel';
    var frame = document.createElement('iframe');
    frame.className = 'page-iframe options-iframe';
    frame.title = cleanPath;
    var errBox = document.createElement('div');
    errBox.className = 'frame-error-box is-hidden';
    errBox.innerHTML = '<div class="frame-error-title">Gagal memuat ' + escapeHtml(cleanPath) + '</div><div class="frame-error-desc"></div>';
    panel.appendChild(frame);
    panel.appendChild(errBox);
    elTabPanels.appendChild(panel);

    var newTab = {
      id: tabId,
      type: 'custom',
      relPath: cleanPath,
      title: cleanPath,
      url: displayUrl || getExtensionUrl(state.folder, cleanPath),
      closable: true,
      panelId: panelId,
      frameEl: frame,
      errBoxEl: errBox
    };
    state.tabs.push(newTab);
    state.activeTabId = tabId;
    renderTabs();
    loadHtmlIntoIframe(frame, errBox, errBox.querySelector('.frame-error-desc'), state.folder, cleanPath, 'options', state.loadGeneration);
    return newTab;
  }

  function closeTab(tabId) {
    var idx = state.tabs.findIndex(function (t) { return t.id === tabId; });
    if (idx === -1) return;
    var tab = state.tabs[idx];
    if (!tab.closable) return;

    if (tab.externalTimeoutId) {
      window.clearTimeout(tab.externalTimeoutId);
      tab.externalTimeoutId = null;
    }

    if (tab.type === 'custom' || tab.type === 'browser') {
      var panel = document.getElementById(tab.panelId);
      var f = tab.frameEl || tab.internalFrameEl;
      try {
        if (f && f.contentWindow) pruneWindowListeners(f.contentWindow);
      } catch (err) {
        // ignore
      }
      if (panel && panel.parentNode) {
        panel.parentNode.removeChild(panel);
      }
    }

    state.tabs.splice(idx, 1);
    if (state.activeTabId === tabId) {
      var fallbackTab = state.tabs[Math.max(0, idx - 1)] || state.tabs[0];
      state.activeTabId = fallbackTab ? fallbackTab.id : 1;
    }
    renderTabs();
  }

  // --- Side Panel Management ---
  function setSidePanelOpen(isOpen) {
    state.sidePanelOpen = Boolean(isOpen);
    elSidepanelContainer.classList.toggle('is-open', state.sidePanelOpen);
    elSidepanelToggleBtn.classList.toggle('is-active', state.sidePanelOpen);
    elSidepanelToggleBtn.setAttribute('aria-expanded', String(state.sidePanelOpen));
    if (state.sidePanelOpen && !state.sidePanelLoadedOnce) {
      loadSidePanelFrame(state.loadGeneration);
    }
  }

  function loadSidePanelFrame(gen) {
    var spPath = state.sidePanelOptions.path || state.entryPoints.sidePanel;
    var extName = (state.manifest && state.manifest.name) || state.folder;
    elSidepanelTitle.textContent = extName + ' · Side Panel';
    state.sidePanelLoadedOnce = true;

    if (!spPath) {
      elSidepanelFrame.srcdoc = '';
      elSidepanelErrorText.innerHTML = 'Properti <code>side_panel.default_path</code> tidak didefinisikan di <code>manifest.json</code>.';
      elSidepanelError.classList.remove('is-hidden');
      return Promise.resolve();
    }
    return loadHtmlIntoIframe(elSidepanelFrame, elSidepanelError, elSidepanelErrorText, state.folder, spPath, 'sidePanel', gen);
  }

  // --- Floating Mini Windows ---
  function parseWindowFeatures(featuresStr) {
    var out = {};
    if (!featuresStr) return out;
    String(featuresStr).split(',').forEach(function (part) {
      var pieces = part.split('=').map(function (s) { return s && s.trim().toLowerCase(); });
      if (pieces[0] && pieces[1] !== undefined && /^\d+$/.test(pieces[1])) {
        out[pieces[0]] = Number(pieces[1]);
      }
    });
    return out;
  }

  function resolveTargetRelativePath(rawUrl) {
    var str = String(rawUrl || '').trim();
    if (!str) return '';
    var marker = '/' + state.folder + '/';
    if (str.includes(marker)) {
      return normalizeRelPath(str.split(marker).pop().split('?')[0].split('#')[0], '');
    }
    var extPrefix = 'chrome-extension://' + getExtId(state.folder) + '/';
    if (str.startsWith(extPrefix)) {
      return normalizeRelPath(str.slice(extPrefix.length).split('?')[0].split('#')[0], '');
    }
    if (!/^https?:\/\//i.test(str) && !/^blob:/i.test(str) && !/^data:/i.test(str)) {
      return normalizeRelPath(str.replace(/^\.\//, '').split('?')[0].split('#')[0], '');
    }
    return '';
  }

  function createMiniWindow(options) {
    var winId = state.nextWindowId++;
    var maxW = Math.max(260, window.innerWidth - 24);
    var maxH = Math.max(200, window.innerHeight - 24);
    var width = Math.max(240, Math.min(maxW, Number(options.width) || 380));
    var height = Math.max(180, Math.min(maxH, Number(options.height) || 460));

    var cascadeOffset = (state.miniWindows.length % 6) * 26;
    var rawLeft = options.left !== undefined ? Number(options.left) : (80 + cascadeOffset);
    var rawTop = options.top !== undefined ? Number(options.top) : (96 + cascadeOffset);
    var left = Math.max(8, Math.min(window.innerWidth - width - 8, rawLeft));
    var top = Math.max(8, Math.min(window.innerHeight - height - 8, rawTop));

    var relPath = resolveTargetRelativePath(options.url);
    var title = options.title || relPath || 'Mini Window #' + winId;

    var winEl = document.createElement('div');
    winEl.className = 'mini-window';
    winEl.style.width = width + 'px';
    winEl.style.height = height + 'px';
    winEl.style.left = left + 'px';
    winEl.style.top = top + 'px';
    winEl.setAttribute('data-window-id', String(winId));

    winEl.innerHTML =
      '<div class="mini-window-header">' +
        '<span class="mini-window-title">' + escapeHtml(title) + '</span>' +
        '<button type="button" class="tab-close-btn" title="Tutup jendela" aria-label="Tutup mini window">×</button>' +
      '</div>' +
      '<div class="mini-window-body">' +
        '<iframe class="mini-window-iframe" title="' + escapeHtml(title) + '"></iframe>' +
        '<div class="frame-error-box is-hidden"><div class="frame-error-title">Gagal memuat Mini Window</div><div class="frame-error-desc"></div></div>' +
      '</div>';

    var headerEl = winEl.querySelector('.mini-window-header');
    var closeBtn = winEl.querySelector('.tab-close-btn');
    var frameEl = winEl.querySelector('.mini-window-iframe');
    var errBox = winEl.querySelector('.frame-error-box');
    var errDesc = winEl.querySelector('.frame-error-desc');

    var winRecord = {
      id: winId,
      type: options.type || 'popup',
      width: width,
      height: height,
      left: left,
      top: top,
      url: options.url || '',
      relPath: relPath,
      el: winEl,
      frameEl: frameEl
    };

    function bringToFront() {
      var maxZ = 1251;
      state.miniWindows.forEach(function (w) {
        var z = Number(w.el.style.zIndex) || 1250;
        if (z >= maxZ) maxZ = z + 1;
      });
      winEl.style.zIndex = String(maxZ);
    }
    bringToFront();

    winEl.addEventListener('pointerdown', bringToFront);

    headerEl.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      e.preventDefault();
      bringToFront();
      var startX = e.clientX;
      var startY = e.clientY;
      var startLeft = parseFloat(winEl.style.left) || 0;
      var startTop = parseFloat(winEl.style.top) || 0;
      frameEl.style.pointerEvents = 'none';

      function onMove(ev) {
        var dx = ev.clientX - startX;
        var dy = ev.clientY - startY;
        var clampedLeft = Math.max(8, Math.min(window.innerWidth - winEl.offsetWidth - 8, startLeft + dx));
        var clampedTop = Math.max(8, Math.min(window.innerHeight - winEl.offsetHeight - 8, startTop + dy));
        winEl.style.left = clampedLeft + 'px';
        winEl.style.top = clampedTop + 'px';
        winRecord.left = clampedLeft;
        winRecord.top = clampedTop;
      }

      function onUp() {
        frameEl.style.pointerEvents = '';
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
      }

      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    });

    closeBtn.addEventListener('click', function () {
      closeMiniWindow(winId);
    });

    elMiniWindowsLayer.appendChild(winEl);
    state.miniWindows.push(winRecord);

    if (relPath) {
      loadHtmlIntoIframe(frameEl, errBox, errDesc, state.folder, relPath, 'window', state.loadGeneration, function () {
        try {
          var titleInDoc = frameEl.contentDocument && frameEl.contentDocument.title;
          if (titleInDoc) {
            winEl.querySelector('.mini-window-title').textContent = titleInDoc;
          }
        } catch (err) {
          // ignore
        }
      });
    } else {
      errDesc.innerHTML = 'URL mini window harus menunjuk ke file HTML di dalam folder ekstensi (<code>' + escapeHtml(state.folder) + '</code>).';
      errBox.classList.remove('is-hidden');
    }

    renderManifestInspector();
    return winRecord;
  }

  function closeMiniWindow(winId) {
    var idx = state.miniWindows.findIndex(function (w) { return w.id === winId; });
    if (idx === -1) return;
    var winRecord = state.miniWindows[idx];
    try {
      if (winRecord.frameEl && winRecord.frameEl.contentWindow) {
        pruneWindowListeners(winRecord.frameEl.contentWindow);
      }
    } catch (err) {
      // ignore
    }
    if (winRecord.el && winRecord.el.parentNode) {
      winRecord.el.parentNode.removeChild(winRecord.el);
    }
    state.miniWindows.splice(idx, 1);

    for (var entry of Array.from(state.windowRemovedListeners)) {
      try {
        if (!entry.win || entry.win.closed || !entry.win.document) {
          state.windowRemovedListeners.delete(entry);
          continue;
        }
        if (entry.folder === state.folder) entry.fn(winId);
      } catch (err) {
        addLog('error', 'windows.onRemoved', 'Error pada listener: ' + (err && err.message ? err.message : String(err)));
      }
    }
    renderManifestInspector();
  }

  function closeAllMiniWindows() {
    state.miniWindows.map(function (w) { return w.id; }).forEach(closeMiniWindow);
  }

  // --- Popover & Auto-Sizing Logic + Dismiss Guards ---
  function isPopupDismissGuarded() {
    var now = Date.now();
    return now < state.filePickerGuardUntil || now < state.popupOpenGuardUntil;
  }

  function positionPopupPopover() {
    if (!state.popupOpen) return;
    var btnRect = elExtActionBtn.getBoundingClientRect();
    var top = Math.round(btnRect.bottom + 8);
    var maxLeft = Math.max(12, window.innerWidth - elPopupPopover.offsetWidth - 12);
    var left = Math.min(Math.max(12, Math.round(btnRect.left)), maxLeft);

    var availHeight = Math.max(200, window.innerHeight - top - 34);
    elPopupPopover.style.top = top + 'px';
    elPopupPopover.style.left = left + 'px';
    elPopupPopover.style.maxHeight = Math.min(640, availHeight) + 'px';
  }

  function cleanupPopupObservers() {
    if (typeof state.popupObserversCleanup === 'function') {
      state.popupObserversCleanup();
      state.popupObserversCleanup = null;
    }
  }

  function attachPopupAutoSizer() {
    cleanupPopupObservers();

    var doc;
    try {
      doc = elPopupFrame.contentDocument;
    } catch (err) {
      return;
    }
    if (!doc || !doc.documentElement || !doc.body) return;

    var sizeStyle = doc.getElementById('__wb_autosize_style__');
    if (!sizeStyle) {
      sizeStyle = doc.createElement('style');
      sizeStyle.id = '__wb_autosize_style__';
      sizeStyle.textContent =
        'html{display:inline-block !important;min-width:260px !important;max-width:800px !important;height:auto !important;vertical-align:top !important;box-sizing:border-box !important;}' +
        'body{min-width:260px;max-width:800px;box-sizing:border-box;}';
      (doc.head || doc.documentElement).appendChild(sizeStyle);
    }

    var lastW = 0;
    var lastH = 0;
    var debounceTimer = null;
    var stabilityTimer = null;
    var resizeBurstCount = 0;
    var paused = false;

    function resetBreakerAfterStability() {
      if (stabilityTimer) window.clearTimeout(stabilityTimer);
      stabilityTimer = window.setTimeout(function () {
        resizeBurstCount = 0;
        paused = false;
      }, 500);
    }

    function measureAndApply() {
      if (paused) return;
      try {
        var htmlEl = doc.documentElement;
        var bodyEl = doc.body;
        if (!htmlEl || !bodyEl) return;

        var rect = htmlEl.getBoundingClientRect();
        var rawW = Math.max(rect.width, bodyEl.scrollWidth);
        var rawH = Math.max(rect.height, bodyEl.scrollHeight);

        var maxW = Math.min(800, Math.max(280, window.innerWidth - 36));
        var availViewportH = Math.max(200, window.innerHeight - 140);
        var maxH = Math.min(600, availViewportH);

        var targetW = Math.max(260, Math.min(maxW, Math.ceil(rawW)));
        var targetH = Math.max(120, Math.min(maxH, Math.ceil(rawH)));

        if (Math.abs(targetW - lastW) <= 2 && Math.abs(targetH - lastH) <= 2) {
          resetBreakerAfterStability();
          return;
        }

        resizeBurstCount++;
        if (resizeBurstCount > 12) {
          paused = true;
          window.setTimeout(function () {
            paused = false;
            resizeBurstCount = 0;
          }, 350);
          return;
        }

        lastW = targetW;
        lastH = targetH;
        elPopupFrame.style.width = targetW + 'px';
        elPopupFrame.style.height = targetH + 'px';
        elPopupSizeLabel.textContent = targetW + ' × ' + targetH + ' px';
        positionPopupPopover();
        resetBreakerAfterStability();
      } catch (err) {
        // ignore detached frame
      }
    }

    function scheduleMeasure() {
      if (debounceTimer) window.clearTimeout(debounceTimer);
      debounceTimer = window.setTimeout(function () {
        window.requestAnimationFrame(measureAndApply);
      }, 60);
    }

    var ro = new ResizeObserver(scheduleMeasure);
    ro.observe(doc.documentElement);
    ro.observe(doc.body);

    var mo = new MutationObserver(scheduleMeasure);
    mo.observe(doc.body, { childList: true, subtree: true, attributes: true, characterData: true });

    measureAndApply();
    window.setTimeout(measureAndApply, 160);

    state.popupObserversCleanup = function () {
      if (debounceTimer) window.clearTimeout(debounceTimer);
      if (stabilityTimer) window.clearTimeout(stabilityTimer);
      ro.disconnect();
      mo.disconnect();
    };
  }

  function openPopupPopover() {
    hideContextMenu();
    state.popupOpen = true;
    state.popupOpenGuardUntil = Date.now() + 260;
    elPopupBackdrop.classList.add('is-open');
    elPopupPopover.classList.add('is-open');
    elExtActionBtn.classList.add('is-active');
    elExtActionBtn.setAttribute('aria-expanded', 'true');
    positionPopupPopover();
    window.requestAnimationFrame(function () {
      attachPopupAutoSizer();
    });
  }

  function closePopupPopover(reason) {
    if (!state.popupOpen) return;
    var closeReason = reason || 'manual';
    var forceReasons = ['close-button', 'toolbar-toggle', 'tabs.create', 'navigate-relative'];
    if (forceReasons.indexOf(closeReason) === -1 && isPopupDismissGuarded()) {
      return;
    }
    if (closeReason === 'close-button' || closeReason === 'toolbar-toggle') {
      state.filePickerGuardUntil = 0;
    }
    state.popupOpen = false;
    elPopupBackdrop.classList.remove('is-open');
    elPopupPopover.classList.remove('is-open');
    elExtActionBtn.classList.remove('is-active');
    elExtActionBtn.setAttribute('aria-expanded', 'false');
    addLog('action', 'popup', 'Popup ditutup (' + closeReason + ')');
  }

  function togglePopupPopover() {
    if (state.popupOpen) {
      closePopupPopover('toolbar-toggle');
    } else {
      openPopupPopover();
    }
  }

  // --- Alarms & Notifications Management ---
  function clearAllAlarms() {
    Object.keys(state.alarms).forEach(function (name) {
      var al = state.alarms[name];
      if (al && al.timeoutId) window.clearTimeout(al.timeoutId);
      if (al && al.intervalId) window.clearInterval(al.intervalId);
    });
    state.alarms = Object.create(null);
  }

  function fireAlarm(folder, gen, alarmObj) {
    if (gen !== state.loadGeneration || folder !== state.folder) return;
    addLog('worker', 'alarms.onAlarm', 'Alarm "' + alarmObj.name + '" terpicu', {
      name: alarmObj.name,
      scheduledTime: alarmObj.scheduledTime
    });
    var payload = { name: alarmObj.name, scheduledTime: alarmObj.scheduledTime, periodInMinutes: alarmObj.periodInMinutes };
    for (var entry of Array.from(state.alarmListeners)) {
      try {
        if (!entry.win || entry.win.closed || !entry.win.document) {
          state.alarmListeners.delete(entry);
          continue;
        }
        if (entry.folder === folder) entry.fn(cloneVal(payload));
      } catch (err) {
        addLog('error', 'alarms.onAlarm', 'Error pada listener: ' + (err && err.message ? err.message : String(err)));
      }
    }
  }

  function renderNotificationToast(id, opts) {
    var existing = elNotificationsLayer.querySelector('[data-notif-id="' + CSS.escape(id) + '"]');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    var iconSrc = opts.iconUrl || (state.entryPoints.iconPath ? getRealAssetUrl(state.folder, state.entryPoints.iconPath) : '');
    var toast = document.createElement('div');
    toast.className = 'chrome-toast';
    toast.setAttribute('data-notif-id', id);

    toast.innerHTML =
      (iconSrc ? '<img class="chrome-toast-icon" src="' + escapeHtml(iconSrc) + '" alt="">' : '') +
      '<div class="chrome-toast-body">' +
        '<div class="chrome-toast-title">' + escapeHtml(opts.title || 'Notifikasi Ekstensi') + '</div>' +
        '<div class="chrome-toast-msg">' + escapeHtml(opts.message || '') + '</div>' +
      '</div>' +
      '<button type="button" class="tab-close-btn" aria-label="Tutup notifikasi">×</button>';

    var closeBtn = toast.querySelector('.tab-close-btn');
    function dismiss(byUser) {
      if (toast._timer) window.clearTimeout(toast._timer);
      if (toast.parentNode) toast.parentNode.removeChild(toast);
      delete state.notifications[id];
      for (var entry of Array.from(state.notificationCloseListeners)) {
        try {
          if (!entry.win || entry.win.closed || !entry.win.document) {
            state.notificationCloseListeners.delete(entry);
            continue;
          }
          if (entry.folder === state.folder) entry.fn(id, byUser);
        } catch (err) {
          addLog('error', 'notifications.onClosed', 'Error pada listener: ' + (err && err.message ? err.message : String(err)));
        }
      }
    }

    closeBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      dismiss(true);
    });

    toast.addEventListener('click', function () {
      for (var entry of Array.from(state.notificationClickListeners)) {
        try {
          if (!entry.win || entry.win.closed || !entry.win.document) {
            state.notificationClickListeners.delete(entry);
            continue;
          }
          if (entry.folder === state.folder) entry.fn(id);
        } catch (err) {
          addLog('error', 'notifications.onClicked', 'Error pada listener: ' + (err && err.message ? err.message : String(err)));
        }
      }
      dismiss(true);
    });

    toast._timer = window.setTimeout(function () { dismiss(false); }, 6000);
    elNotificationsLayer.appendChild(toast);
  }

  // --- Target Web Right-Click Context Menu ---
  function hideContextMenu() {
    elContextMenu.classList.remove('is-open');
  }

  function showContextMenuAt(clientX, clientY, contextInfo) {
    var items = state.contextMenus.filter(function (item) {
      var ctxs = Array.isArray(item.contexts) && item.contexts.length > 0 ? item.contexts : ['page'];
      if (ctxs.includes('all')) return true;
      if (contextInfo.editable && ctxs.includes('editable')) return true;
      if (contextInfo.selectionText && ctxs.includes('selection')) return true;
      return ctxs.includes('page');
    });

    var extName = (state.manifest && state.manifest.name) || state.folder;
    var html = '<div class="context-menu-header">' + escapeHtml(extName) + ' · Context Menu</div>';

    if (items.length === 0) {
      html += '<div class="context-menu-empty">Tidak ada item chrome.contextMenus terdaftar.</div>';
    } else {
      html += items.map(function (item) {
        return (
          '<button type="button" class="context-menu-item" data-menu-id="' + escapeHtml(item.id) + '">' +
            '<span>' + escapeHtml(item.title || item.id) + '</span>' +
          '</button>'
        );
      }).join('');
    }

    elContextMenu.innerHTML = html;
    elContextMenu.classList.add('is-open');

    var menuW = Math.max(210, elContextMenu.offsetWidth);
    var menuH = elContextMenu.offsetHeight;
    var left = Math.min(Math.max(8, clientX), window.innerWidth - menuW - 8);
    var top = Math.min(Math.max(8, clientY), window.innerHeight - menuH - 8);
    elContextMenu.style.left = left + 'px';
    elContextMenu.style.top = top + 'px';

    elContextMenu._pendingContextInfo = contextInfo;
  }

  // --- Cross-Context Message & Event Dispatchers ---
  function pruneWindowListeners(targetWin) {
    if (!targetWin) return;
    teardownTrackedResources(targetWin);
    [
      state.storageListeners,
      state.runtimeMessageListeners,
      state.contextMenuListeners,
      state.onInstalledListeners,
      state.alarmListeners,
      state.notificationClickListeners,
      state.notificationCloseListeners,
      state.windowRemovedListeners
    ].forEach(function (setObj) {
      for (var entry of Array.from(setObj)) {
        if (entry.win === targetWin) setObj.delete(entry);
      }
    });
  }

  function clearAllExtensionListeners() {
    [
      state.storageListeners,
      state.runtimeMessageListeners,
      state.contextMenuListeners,
      state.onInstalledListeners,
      state.alarmListeners,
      state.notificationClickListeners,
      state.notificationCloseListeners,
      state.windowRemovedListeners
    ].forEach(function (setObj) { setObj.clear(); });
  }

  function broadcastStorageChange(folder, changes, areaName) {
    if (!changes || Object.keys(changes).length === 0) return;
    for (var entry of Array.from(state.storageListeners)) {
      try {
        if (!entry.win || entry.win.closed || !entry.win.document) {
          state.storageListeners.delete(entry);
          continue;
        }
        if (entry.folder === folder) {
          entry.fn(cloneVal(changes), areaName);
        }
      } catch (err) {
        addLog('error', 'storage.onChanged', 'Error pada listener storage (' + areaName + '): ' + (err && err.message ? err.message : String(err)));
      }
    }
  }

  function dispatchMessageToListeners(folder, targetContextFilter, senderWin, message, sender) {
    return new Promise(function (resolve) {
      var settled = false;
      var anyAsync = false;
      var timeoutId = null;

      function finish(hasResp, val) {
        if (settled) return;
        settled = true;
        if (timeoutId) window.clearTimeout(timeoutId);
        resolve({ responded: hasResp, response: val });
      }

      for (var entry of Array.from(state.runtimeMessageListeners)) {
        if (settled) break;
        try {
          if (!entry.win || entry.win.closed || !entry.win.document) {
            state.runtimeMessageListeners.delete(entry);
            continue;
          }
          if (entry.folder !== folder) continue;
          if (entry.win === senderWin) continue;
          if (targetContextFilter && !targetContextFilter(entry.contextType)) continue;

          var syncResponded = false;
          var ret = entry.fn(cloneVal(message), cloneVal(sender), function sendResponse(res) {
            syncResponded = true;
            finish(true, res);
          });

          if (syncResponded && settled) return;
          if (ret === true) anyAsync = true;
        } catch (err) {
          addLog('error', 'runtime.onMessage', 'Error pada listener (' + entry.contextType + '): ' + (err && err.message ? err.message : String(err)));
        }
      }

      if (!settled) {
        if (!anyAsync) {
          finish(false, undefined);
        } else {
          timeoutId = window.setTimeout(function () {
            addLog('warn', 'runtime.onMessage', 'Timeout 5000ms menunggu sendResponse() asinkron.');
            finish(false, undefined);
          }, 5000);
        }
      }
    });
  }

  function runBuiltInTargetWebHandler(tab, message, senderContext) {
    var frame = getTabInternalFrame(tab);
    var targetWin = frame && frame.contentWindow;
    if (targetWin && typeof targetWin.__TARGET_WEB_HANDLE__ === 'function') {
      return targetWin.__TARGET_WEB_HANDLE__(message, senderContext);
    }
    return {
      ok: true,
      receivedFrom: senderContext,
      targetUrl: (tab && tab.url) || DEFAULT_TARGET_URL,
      echo: message
    };
  }

  function notifyTargetHighlight(tab) {
    var frame = getTabInternalFrame(tab);
    var targetWin = frame && frame.contentWindow;
    if (targetWin && typeof targetWin.__TARGET_WEB_HIGHLIGHT__ === 'function') {
      targetWin.__TARGET_WEB_HIGHLIGHT__();
    }
  }

  function computeCssHashId(str) {
    var h = 5381;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      h = ((h << 5) + h) ^ s.charCodeAt(i);
    }
    return 'css_' + (h >>> 0).toString(36);
  }

  // --- Chrome MV3 API Shim Factory ---
  window.__CHROME_WORKBENCH__ = {
    wrapContextWindow: function (iframeWin, folder, contextType, bootGen) {
      wrapContextWindow(iframeWin, folder, contextType, bootGen);
    },

    setFilePickerOpen: function (isOpen) {
      if (isOpen) {
        state.filePickerGuardUntil = Date.now() + 60000;
      } else {
        state.filePickerGuardUntil = Date.now() + 350;
      }
    },

    logAssetError: function (contextType, tagName, rawAttr, resolvedUrl) {
      var dedupeKey = state.loadGeneration + '|' + contextType + '|' + tagName + '|' + resolvedUrl;
      if (state.reportedAssetErrors.has(dedupeKey)) return;
      state.reportedAssetErrors.add(dedupeKey);
      addLog(
        'error',
        'asset:' + contextType,
        'Gagal memuat <' + String(tagName || '').toLowerCase() + '>: ' + (rawAttr || resolvedUrl),
        { context: contextType, tag: tagName, raw: rawAttr, resolvedUrl: resolvedUrl }
      );
      addPreflightFinding('error', rawAttr || resolvedUrl, 'Aset <' + String(tagName || '').toLowerCase() + '> gagal dimuat di ' + contextType + ' (' + resolvedUrl + ').');
      renderPreflightDiagnostics();
    },

    logDownloadAnchor: function (filename, href) {
      var name = filename || 'download';
      if (href && href.startsWith('blob:')) {
        fetch(href).then(function (r) { return r.blob(); }).then(function (b) {
          addLog('downloads', 'export.blob', 'File diekspor: ' + name + ' (' + b.size + ' bytes)', { filename: name, sizeBytes: b.size, type: b.type || 'application/octet-stream' });
        }).catch(function () {
          addLog('downloads', 'export.blob', 'File diekspor: ' + name, { filename: name });
        });
      } else {
        addLog('downloads', 'export.link', 'File diunduh: ' + name, { filename: name, href: href });
      }
    },

    createChromeApi: function (folder, contextType, iframeWin) {
      var extId = getExtId(folder);
      var bootGen = state.loadGeneration;

      var runtimeObj = {
        id: extId,
        lastError: null
      };

      function runWithCallback(promiseFactory, callback) {
        return new Promise(function (resolve, reject) {
          Promise.resolve()
            .then(promiseFactory)
            .then(function (res) {
              runtimeObj.lastError = null;
              if (typeof callback === 'function') {
                try {
                  callback(res);
                } catch (cbErr) {
                  addLog('error', contextType, 'Callback error: ' + (cbErr && cbErr.message ? cbErr.message : String(cbErr)));
                }
              }
              resolve(res);
            })
            .catch(function (err) {
              var errMsg = err && err.message ? err.message : String(err);
              runtimeObj.lastError = { message: errMsg };
              addLog('error', contextType, 'chrome.runtime.lastError: ' + errMsg);
              if (typeof callback === 'function') {
                try {
                  callback(undefined);
                } catch (cbErr) {
                  addLog('error', contextType, 'Error callback handler: ' + (cbErr && cbErr.message ? cbErr.message : String(cbErr)));
                } finally {
                  runtimeObj.lastError = null;
                }
                resolve(undefined);
              } else {
                reject(err);
              }
            });
        });
      }

      function createStorageArea(areaName) {
        function readArea() {
          return areaName === 'session' ? getSessionMap(folder) : readLocalMap(folder);
        }
        function writeArea(mapObj) {
          if (areaName === 'session') {
            state.sessionStorageByFolder[folder] = mapObj;
            renderStorageInspector();
          } else {
            writeLocalMap(folder, mapObj);
          }
        }

        return {
          get: function (keys, callback) {
            if (typeof keys === 'function') {
              callback = keys;
              keys = null;
            }
            return runWithCallback(function () {
              var store = readArea();
              var result = {};
              if (keys === null || keys === undefined) {
                for (var k of Object.keys(store)) result[k] = cloneVal(store[k]);
              } else if (typeof keys === 'string') {
                if (Object.prototype.hasOwnProperty.call(store, keys)) result[keys] = cloneVal(store[keys]);
              } else if (Array.isArray(keys)) {
                for (var idx = 0; idx < keys.length; idx++) {
                  var keyName = keys[idx];
                  if (Object.prototype.hasOwnProperty.call(store, keyName)) result[keyName] = cloneVal(store[keyName]);
                }
              } else if (typeof keys === 'object') {
                for (var objKey of Object.keys(keys)) {
                  result[objKey] = Object.prototype.hasOwnProperty.call(store, objKey)
                    ? cloneVal(store[objKey])
                    : cloneVal(keys[objKey]);
                }
              }
              return result;
            }, callback);
          },

          set: function (items, callback) {
            return runWithCallback(function () {
              var store = readArea();
              var changes = {};
              if (items && typeof items === 'object') {
                for (var k of Object.keys(items)) {
                  var oldVal = Object.prototype.hasOwnProperty.call(store, k) ? cloneVal(store[k]) : undefined;
                  var newVal = cloneVal(items[k]);
                  store[k] = newVal;
                  changes[k] = { oldValue: oldVal, newValue: newVal };
                }
              }
              writeArea(store);
              addLog('storage', 'storage.' + areaName + '.set', 'Menyimpan ke ' + areaName + ' dari ' + contextType, items);
              broadcastStorageChange(folder, changes, areaName);
            }, callback);
          },

          remove: function (keys, callback) {
            return runWithCallback(function () {
              var store = readArea();
              var keyList = Array.isArray(keys) ? keys : [keys];
              var changes = {};
              for (var i = 0; i < keyList.length; i++) {
                var k = keyList[i];
                if (Object.prototype.hasOwnProperty.call(store, k)) {
                  changes[k] = { oldValue: cloneVal(store[k]) };
                  delete store[k];
                }
              }
              writeArea(store);
              addLog('storage', 'storage.' + areaName + '.remove', 'Menghapus key ' + areaName + ' dari ' + contextType, keyList);
              broadcastStorageChange(folder, changes, areaName);
            }, callback);
          },

          clear: function (callback) {
            return runWithCallback(function () {
              var store = readArea();
              var changes = {};
              for (var k of Object.keys(store)) {
                changes[k] = { oldValue: cloneVal(store[k]) };
              }
              writeArea(areaName === 'session' ? Object.create(null) : {});
              addLog('storage', 'storage.' + areaName + '.clear', 'Membersihkan storage.' + areaName + ' dari ' + contextType);
              broadcastStorageChange(folder, changes, areaName);
            }, callback);
          }
        };
      }

      var storageLocal = createStorageArea('local');
      var storageSession = createStorageArea('session');

      runtimeObj.getURL = function (path) {
        return getRealAssetUrl(folder, path);
      };

      runtimeObj.getManifest = function () {
        return state.manifest ? cloneVal(state.manifest) : {
          manifest_version: 3,
          name: folder,
          version: '1.0.0'
        };
      };

      runtimeObj.openOptionsPage = function (callback) {
        return runWithCallback(function () {
          addLog('tabs', 'openOptionsPage', 'Membuka halaman options dari ' + contextType);
          openOrFocusOptionsTab();
        }, callback);
      };

      runtimeObj.sendMessage = function (message, responseCallback) {
        return runWithCallback(async function () {
          var targetTab = getCurrentTargetTab();
          var sender = {
            id: extId,
            origin: contextType,
            url: contextType === 'content' ? targetTab.url : getExtensionUrl(folder, contextType + '.html'),
            tab: contextType === 'content' ? Object.assign({}, targetTab) : undefined
          };
          addLog('message', 'runtime.sendMessage', 'Pesan runtime dari ' + contextType, message);

          var result = await dispatchMessageToListeners(
            folder,
            function (ctx) { return ctx !== 'content'; },
            iframeWin,
            message,
            sender
          );

          if (!result.responded) {
            return { ok: true, deliveredTo: 'extension-runtime', echo: message };
          }
          return result.response;
        }, responseCallback);
      };

      runtimeObj.onMessage = {
        addListener: function (fn) {
          if (typeof fn !== 'function') return;
          state.runtimeMessageListeners.add({ win: iframeWin, folder: folder, contextType: contextType, fn: fn });
        },
        removeListener: function (fn) {
          for (var entry of Array.from(state.runtimeMessageListeners)) {
            if (entry.win === iframeWin && entry.fn === fn) state.runtimeMessageListeners.delete(entry);
          }
        },
        hasListener: function (fn) {
          for (var entry of state.runtimeMessageListeners) {
            if (entry.win === iframeWin && entry.fn === fn) return true;
          }
          return false;
        }
      };

      runtimeObj.onInstalled = {
        addListener: function (fn) {
          if (typeof fn !== 'function') return;
          state.onInstalledListeners.add({ win: iframeWin, folder: folder, fn: fn });
        },
        removeListener: function (fn) {
          for (var entry of Array.from(state.onInstalledListeners)) {
            if (entry.win === iframeWin && entry.fn === fn) state.onInstalledListeners.delete(entry);
          }
        },
        hasListener: function (fn) {
          for (var entry of state.onInstalledListeners) {
            if (entry.win === iframeWin && entry.fn === fn) return true;
          }
          return false;
        }
      };

      return {
        runtime: runtimeObj,

        storage: {
          local: storageLocal,
          sync: storageLocal,
          session: storageSession,
          onChanged: {
            addListener: function (fn) {
              if (typeof fn !== 'function') return;
              state.storageListeners.add({ win: iframeWin, folder: folder, fn: fn });
            },
            removeListener: function (fn) {
              for (var entry of Array.from(state.storageListeners)) {
                if (entry.win === iframeWin && entry.fn === fn) state.storageListeners.delete(entry);
              }
            },
            hasListener: function (fn) {
              for (var entry of state.storageListeners) {
                if (entry.win === iframeWin && entry.fn === fn) return true;
              }
              return false;
            }
          }
        },

        action: {
          setBadgeText: function (details, callback) {
            return runWithCallback(function () {
              var text = details && details.text !== undefined ? String(details.text) : '';
              state.actionState.badgeText = text;
              renderActionButton();
              addLog('action', 'action.setBadgeText', 'Badge diperbarui dari ' + contextType, { text: text });
            }, callback);
          },
          setBadgeBackgroundColor: function (details, callback) {
            return runWithCallback(function () {
              var color = normalizeColor(details && details.color);
              state.actionState.badgeColor = color;
              renderActionButton();
              addLog('action', 'action.setBadgeBackgroundColor', 'Warna badge diubah dari ' + contextType, { color: color });
            }, callback);
          },
          setTitle: function (details, callback) {
            return runWithCallback(function () {
              var title = details && details.title !== undefined ? String(details.title) : '';
              state.actionState.title = title;
              renderActionButton();
              addLog('action', 'action.setTitle', 'Tooltip ekstensi diubah dari ' + contextType, { title: title });
            }, callback);
          },
          getBadgeText: function (details, callback) {
            if (typeof details === 'function') callback = details;
            return runWithCallback(function () { return state.actionState.badgeText; }, callback);
          },
          getBadgeBackgroundColor: function (details, callback) {
            if (typeof details === 'function') callback = details;
            return runWithCallback(function () { return state.actionState.badgeColor; }, callback);
          },
          getTitle: function (details, callback) {
            if (typeof details === 'function') callback = details;
            return runWithCallback(function () { return elExtActionBtn.title; }, callback);
          }
        },

        contextMenus: {
          create: function (createProperties, callback) {
            var props = createProperties && typeof createProperties === 'object' ? createProperties : {};
            var id = String(props.id || 'menu_' + Date.now());
            var item = {
              id: id,
              title: String(props.title || id),
              contexts: Array.isArray(props.contexts) ? props.contexts.slice() : ['page']
            };
            var existingIdx = state.contextMenus.findIndex(function (m) { return m.id === id; });
            if (existingIdx >= 0) {
              state.contextMenus[existingIdx] = item;
            } else {
              state.contextMenus.push(item);
            }
            addLog('action', 'contextMenus.create', 'Menu klik kanan didaftarkan oleh ' + contextType, item);
            if (typeof callback === 'function') {
              runtimeObj.lastError = null;
              try {
                callback();
              } catch (cbErr) {
                addLog('error', contextType, 'Callback contextMenus.create error: ' + cbErr.message);
              }
            }
            return id;
          },
          update: function (id, updateProperties, callback) {
            return runWithCallback(function () {
              var item = state.contextMenus.find(function (m) { return m.id === String(id); });
              if (!item) throw new Error('Context menu item "' + id + '" tidak ditemukan.');
              Object.assign(item, updateProperties || {});
            }, callback);
          },
          remove: function (menuItemId, callback) {
            return runWithCallback(function () {
              state.contextMenus = state.contextMenus.filter(function (m) { return m.id !== String(menuItemId); });
            }, callback);
          },
          removeAll: function (callback) {
            return runWithCallback(function () {
              state.contextMenus = [];
            }, callback);
          },
          onClicked: {
            addListener: function (fn) {
              if (typeof fn !== 'function') return;
              state.contextMenuListeners.add({ win: iframeWin, folder: folder, fn: fn });
            },
            removeListener: function (fn) {
              for (var entry of Array.from(state.contextMenuListeners)) {
                if (entry.win === iframeWin && entry.fn === fn) state.contextMenuListeners.delete(entry);
              }
            },
            hasListener: function (fn) {
              for (var entry of state.contextMenuListeners) {
                if (entry.win === iframeWin && entry.fn === fn) return true;
              }
              return false;
            }
          }
        },

        tabs: {
          query: function (queryInfo, callback) {
            if (typeof queryInfo === 'function') {
              callback = queryInfo;
              queryInfo = {};
            }
            var q = queryInfo && typeof queryInfo === 'object' ? queryInfo : {};
            return runWithCallback(function () {
              return state.tabs
                .map(function (tab, idx) {
                  return {
                    id: tab.id,
                    index: idx,
                    windowId: 1,
                    active: state.activeTabId === tab.id,
                    highlighted: state.activeTabId === tab.id,
                    status: 'complete',
                    title: tab.title,
                    url: tab.url
                  };
                })
                .filter(function (item) {
                  if (q.active !== undefined && item.active !== Boolean(q.active)) return false;
                  if (q.windowId !== undefined && Number(q.windowId) !== item.windowId) return false;
                  if (q.index !== undefined && Number(q.index) !== item.index) return false;
                  if (q.status !== undefined && q.status !== item.status) return false;
                  if (q.url !== undefined) {
                    var patterns = Array.isArray(q.url) ? q.url : [q.url];
                    if (!matchesUrlPattern(patterns, item.url)) return false;
                  }
                  return true;
                });
            }, callback);
          },

          get: function (tabId, callback) {
            return runWithCallback(function () {
              var idx = state.tabs.findIndex(function (t) { return t.id === Number(tabId); });
              if (idx === -1) throw new Error('No tab with id: ' + tabId);
              var tab = state.tabs[idx];
              return {
                id: tab.id,
                index: idx,
                windowId: 1,
                active: state.activeTabId === tab.id,
                highlighted: state.activeTabId === tab.id,
                status: 'complete',
                title: tab.title,
                url: tab.url
              };
            }, callback);
          },

          sendMessage: function (tabId, message, options, responseCallback) {
            if (typeof options === 'function') {
              responseCallback = options;
              options = undefined;
            }
            return runWithCallback(async function () {
              var tab = getTabById(tabId);
              if (!tab) {
                throw new Error('Could not establish connection. Tab #' + tabId + ' tidak ditemukan.');
              }
              if (tab.type !== 'browser' || tab.frameMode !== 'target') {
                throw new Error('Could not establish connection. Tab #' + tab.id + ' (' + tab.url + ') tidak dapat diakses oleh content script (cross-origin / internal browser page).');
              }

              addLog(
                'message',
                'tabs.sendMessage',
                'Mengirim pesan ke Tab #' + tab.id + ' dari ' + contextType,
                message
              );
              notifyTargetHighlight(tab);

              var sender = {
                id: extId,
                origin: contextType,
                url: getExtensionUrl(folder, contextType + '.html')
              };

              var contentResult = await dispatchMessageToListeners(
                folder,
                function (ctx) { return ctx === 'content'; },
                iframeWin,
                message,
                sender
              );

              if (contentResult.responded) return contentResult.response;
              return runBuiltInTargetWebHandler(tab, message, contextType);
            }, responseCallback);
          },

          create: function (createProperties, callback) {
            return runWithCallback(function () {
              var opts = createProperties && typeof createProperties === 'object' ? createProperties : {};
              var rawUrl = opts.url ? String(opts.url) : DEFAULT_NEWTAB_URL;
              var makeActive = opts.active !== false;
              addLog('tabs', 'tabs.create', 'Membuka tab baru dari ' + contextType, { url: rawUrl, active: makeActive });

              var optPath = state.entryPoints.options || 'options.html';
              var popPath = state.entryPoints.popup || 'popup.html';

              if (rawUrl.includes(optPath) || rawUrl.includes('options.html')) {
                var tab = openOrFocusOptionsTab();
                if (makeActive) closePopupPopover('tabs.create');
                return { id: tab.id, index: state.tabs.indexOf(tab), windowId: 1, active: state.activeTabId === tab.id, url: tab.url, title: tab.title };
              }

              if (rawUrl.includes(popPath) || rawUrl.includes('popup.html')) {
                openPopupPopover();
                return { id: state.activeTabId, index: 0, windowId: 1, active: true, url: rawUrl };
              }

              var rel = resolveTargetRelativePath(rawUrl);
              if (rel && rel.endsWith('.html')) {
                var customTab = openCustomExtensionTab(rel, rawUrl);
                if (makeActive) closePopupPopover('tabs.create');
                return { id: customTab.id, index: state.tabs.indexOf(customTab), windowId: 1, active: state.activeTabId === customTab.id, url: customTab.url, title: customTab.title };
              }

              var newTab = openNewBrowserTab(rawUrl, makeActive);
              if (makeActive) closePopupPopover('tabs.create');
              return {
                id: newTab.id,
                index: state.tabs.indexOf(newTab),
                windowId: 1,
                active: state.activeTabId === newTab.id,
                status: 'complete',
                title: newTab.title,
                url: newTab.url
              };
            }, callback);
          },

          update: function (tabId, updateProperties, callback) {
            if (typeof tabId === 'object' && tabId !== null) {
              callback = updateProperties;
              updateProperties = tabId;
              tabId = state.activeTabId;
            }
            return runWithCallback(function () {
              var targetId = tabId !== undefined && tabId !== null ? Number(tabId) : state.activeTabId;
              var tab = getTabById(targetId);
              if (!tab) throw new Error('No tab with id: ' + targetId);

              var props = updateProperties && typeof updateProperties === 'object' ? updateProperties : {};
              if (props.active === true) {
                state.activeTabId = tab.id;
              }
              if (props.url !== undefined) {
                var updated = navigateBrowserTab(tab.id, String(props.url), true);
                if (updated) tab = updated;
              } else {
                renderTabs();
              }
              addLog('tabs', 'tabs.update', 'Tab #' + tab.id + ' diperbarui dari ' + contextType, props);
              return {
                id: tab.id,
                index: state.tabs.indexOf(tab),
                windowId: 1,
                active: state.activeTabId === tab.id,
                status: 'complete',
                title: tab.title,
                url: tab.url
              };
            }, callback);
          },

          reload: function (tabId, reloadProperties, callback) {
            if (typeof tabId === 'function') {
              callback = tabId;
              tabId = state.activeTabId;
            } else if (typeof reloadProperties === 'function') {
              callback = reloadProperties;
            }
            return runWithCallback(function () {
              var targetId = tabId !== undefined && tabId !== null ? Number(tabId) : state.activeTabId;
              var tab = getTabById(targetId);
              if (!tab) throw new Error('No tab with id: ' + targetId);
              if (tab.type === 'browser') {
                renderBrowserTabContent(tab);
              } else if (tab.type === 'options') {
                loadOptionsFrame(state.loadGeneration);
              } else if (tab.type === 'custom' && tab.frameEl) {
                loadHtmlIntoIframe(tab.frameEl, tab.errBoxEl, tab.errBoxEl.querySelector('.frame-error-desc'), state.folder, tab.relPath, 'options', state.loadGeneration);
              }
              addLog('tabs', 'tabs.reload', 'Tab #' + tab.id + ' dimuat ulang dari ' + contextType);
            }, callback);
          },

          remove: function (tabIds, callback) {
            return runWithCallback(function () {
              var ids = Array.isArray(tabIds) ? tabIds : [tabIds];
              ids.forEach(function (id) { closeTab(Number(id)); });
              addLog('tabs', 'tabs.remove', 'Menutup tab ' + ids.join(', '));
            }, callback);
          }
        },

        scripting: {
          executeScript: function (injection, callback) {
            return runWithCallback(async function () {
              var opts = injection && typeof injection === 'object' ? injection : {};
              var tabId = opts.target && opts.target.tabId !== undefined ? Number(opts.target.tabId) : state.activeTabId;
              var tab = getTabById(tabId);
              if (!tab) throw new Error('Tab #' + tabId + ' tidak ditemukan.');

              var granted = getGrantedPermissions(folder);
              if (state.manifest && !granted.permissions.has('scripting')) {
                addLog('warn', 'scripting', 'Permission "scripting" belum dideklarasikan di manifest.json.');
              }

              if (tab.type !== 'browser' || tab.frameMode !== 'target') {
                throw new Error('Cannot access contents of url "' + tab.url + '". Skrip tidak dapat diinjeksikan ke tab cross-origin / internal browser.');
              }

              var frame = getTabInternalFrame(tab);
              var targetWin = frame && frame.contentWindow;
              var targetDoc = frame && frame.contentDocument;
              if (!targetWin || !targetDoc) {
                throw new Error('Target frame belum siap untuk eksekusi skrip.');
              }

              if (targetDoc.readyState === 'loading') {
                await new Promise(function (res) {
                  targetDoc.addEventListener('DOMContentLoaded', res, { once: true });
                  window.setTimeout(res, 1500);
                });
              }

              var results = [];
              if (typeof opts.func === 'function') {
                var fnSrc = opts.func.toString();
                var argsJson = JSON.stringify(Array.isArray(opts.args) ? opts.args : []);
                var runner = targetWin.eval('(function(args){ var fn = (' + fnSrc + '); return fn.apply(window, args); })');
                var rawRes = await Promise.resolve(runner(JSON.parse(argsJson)));
                results.push({ frameId: 0, result: cloneVal(rawRes) });
                addLog('worker', 'scripting.executeScript', 'Menjalankan func() di Tab #' + tab.id + ' dari ' + contextType, { result: rawRes });
              } else if (Array.isArray(opts.files) && opts.files.length > 0) {
                for (var i = 0; i < opts.files.length; i++) {
                  var cleanFile = normalizeRelPath(opts.files[i], '');
                  var fileUrl = SIMS.resolveExtAssetUrl(folder, cleanFile, window.location.href, extId);
                  var res = await fetch(fileUrl + '?_ts=' + Date.now(), { cache: 'no-store' });
                  if (!res.ok) throw new Error('Gagal memuat script file "' + cleanFile + '" (HTTP ' + res.status + ').');
                  var code = await res.text();
                  targetWin.eval(code);
                }
                results.push({ frameId: 0, result: undefined });
                addLog('worker', 'scripting.executeScript', 'Menjalankan file [' + opts.files.join(', ') + '] di Tab #' + tab.id);
              } else {
                throw new Error('chrome.scripting.executeScript memerlukan properti func atau files.');
              }
              return results;
            }, callback);
          },

          insertCSS: function (injection, callback) {
            return runWithCallback(async function () {
              var opts = injection && typeof injection === 'object' ? injection : {};
              var tabId = opts.target && opts.target.tabId !== undefined ? Number(opts.target.tabId) : state.activeTabId;
              var tab = getTabById(tabId);
              if (!tab) throw new Error('Tab #' + tabId + ' tidak ditemukan.');
              if (tab.type !== 'browser' || tab.frameMode !== 'target') {
                throw new Error('Cannot access contents of url "' + tab.url + '". CSS tidak dapat disuntikkan ke origin eksternal.');
              }

              var frame = getTabInternalFrame(tab);
              var targetDoc = frame && frame.contentDocument;
              if (!targetDoc) throw new Error('Target document tidak tersedia.');

              var cssText = '';
              if (typeof opts.css === 'string') {
                cssText = opts.css;
              } else if (Array.isArray(opts.files) && opts.files.length > 0) {
                var chunks = [];
                for (var i = 0; i < opts.files.length; i++) {
                  var cleanFile = normalizeRelPath(opts.files[i], '');
                  var fileUrl = SIMS.resolveExtAssetUrl(folder, cleanFile, window.location.href, extId);
                  var res = await fetch(fileUrl + '?_ts=' + Date.now(), { cache: 'no-store' });
                  if (!res.ok) throw new Error('Gagal memuat CSS "' + cleanFile + '" (HTTP ' + res.status + ').');
                  chunks.push(await res.text());
                }
                cssText = chunks.join('\n');
              } else {
                throw new Error('chrome.scripting.insertCSS memerlukan properti css atau files.');
              }

              var keySeed = opts.css ? ('css:' + opts.css) : ('files:' + opts.files.join('|'));
              var cssId = computeCssHashId(extId + ':' + keySeed);
              var styleEl = targetDoc.querySelector('style[data-injected-css-id="' + cssId + '"]');
              if (!styleEl) {
                styleEl = targetDoc.createElement('style');
                styleEl.setAttribute('data-injected-css-id', cssId);
                styleEl.setAttribute('data-ext-id', extId);
                (targetDoc.head || targetDoc.documentElement).appendChild(styleEl);
              }
              styleEl.textContent = cssText;
              addLog('worker', 'scripting.insertCSS', 'CSS disuntikkan ke Tab #' + tab.id + ' (' + cssId + ')');
            }, callback);
          },

          removeCSS: function (injection, callback) {
            return runWithCallback(function () {
              var opts = injection && typeof injection === 'object' ? injection : {};
              var tabId = opts.target && opts.target.tabId !== undefined ? Number(opts.target.tabId) : state.activeTabId;
              var tab = getTabById(tabId);
              if (!tab) throw new Error('Tab #' + tabId + ' tidak ditemukan.');
              if (tab.type !== 'browser' || tab.frameMode !== 'target') {
                throw new Error('Cannot access contents of url "' + tab.url + '".');
              }
              var frame = getTabInternalFrame(tab);
              var targetDoc = frame && frame.contentDocument;
              if (!targetDoc) return;

              var keySeed = opts.css ? ('css:' + opts.css) : (Array.isArray(opts.files) ? ('files:' + opts.files.join('|')) : '');
              if (keySeed) {
                var cssId = computeCssHashId(extId + ':' + keySeed);
                var matches = targetDoc.querySelectorAll('style[data-injected-css-id="' + cssId + '"]');
                matches.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
                addLog('worker', 'scripting.removeCSS', 'CSS dihapus dari Tab #' + tab.id + ' (' + matches.length + ' node)');
              } else {
                var allExtStyles = targetDoc.querySelectorAll('style[data-ext-id="' + extId + '"]');
                allExtStyles.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });
                addLog('worker', 'scripting.removeCSS', 'Seluruh CSS ekstensi dihapus dari Tab #' + tab.id);
              }
            }, callback);
          }
        },

        permissions: {
          getAll: function (callback) {
            return runWithCallback(function () {
              var bucket = getGrantedPermissions(folder);
              return {
                permissions: Array.from(bucket.permissions),
                origins: Array.from(bucket.origins)
              };
            }, callback);
          },
          contains: function (permissionsObj, callback) {
            return runWithCallback(function () {
              var bucket = getGrantedPermissions(folder);
              var reqPerms = Array.isArray(permissionsObj && permissionsObj.permissions) ? permissionsObj.permissions : [];
              var reqOrigins = Array.isArray(permissionsObj && permissionsObj.origins) ? permissionsObj.origins : [];
              var okPerms = reqPerms.every(function (p) { return bucket.permissions.has(p); });
              var okOrigins = reqOrigins.every(function (o) { return bucket.origins.has(o) || isHostOriginPermitted(folder, o); });
              return okPerms && okOrigins;
            }, callback);
          },
          request: function (permissionsObj, callback) {
            return runWithCallback(function () {
              var bucket = getGrantedPermissions(folder);
              var reqPerms = Array.isArray(permissionsObj && permissionsObj.permissions) ? permissionsObj.permissions : [];
              var reqOrigins = Array.isArray(permissionsObj && permissionsObj.origins) ? permissionsObj.origins : [];
              reqPerms.forEach(function (p) { bucket.permissions.add(String(p)); });
              reqOrigins.forEach(function (o) { bucket.origins.add(String(o)); });
              addLog('action', 'permissions.request', 'Izin diberikan untuk ' + folder, { permissions: reqPerms, origins: reqOrigins });
              return true;
            }, callback);
          },
          remove: function (permissionsObj, callback) {
            return runWithCallback(function () {
              var bucket = getGrantedPermissions(folder);
              var remPerms = Array.isArray(permissionsObj && permissionsObj.permissions) ? permissionsObj.permissions : [];
              var remOrigins = Array.isArray(permissionsObj && permissionsObj.origins) ? permissionsObj.origins : [];
              remPerms.forEach(function (p) { bucket.permissions.delete(String(p)); });
              remOrigins.forEach(function (o) { bucket.origins.delete(String(o)); });
              addLog('action', 'permissions.remove', 'Izin dicabut untuk ' + folder, { permissions: remPerms, origins: remOrigins });
              return true;
            }, callback);
          }
        },

        i18n: {
          getUILanguage: function () {
            return state.i18nLocale || 'id';
          },
          getMessage: function (messageName, substitutions) {
            var key = String(messageName || '');
            if (!key) return '';
            var dict = state.i18nMessages || {};
            var entry = dict[key];
            if (!entry) {
              var lowerKey = key.toLowerCase();
              var foundKey = Object.keys(dict).find(function (k) { return k.toLowerCase() === lowerKey; });
              if (foundKey) entry = dict[foundKey];
            }
            if (!entry || typeof entry.message !== 'string') {
              return key;
            }
            var text = entry.message;
            var subs = substitutions === undefined ? [] : (Array.isArray(substitutions) ? substitutions : [substitutions]);
            if (entry.placeholders && typeof entry.placeholders === 'object') {
              Object.keys(entry.placeholders).forEach(function (phName) {
                var phDef = entry.placeholders[phName];
                var val = phDef && phDef.content ? String(phDef.content) : '';
                val = val.replace(/\$(\d+)/g, function (_, idx) {
                  var i = Number(idx) - 1;
                  return subs[i] !== undefined ? String(subs[i]) : '';
                });
                text = text.replace(new RegExp('\\$' + phName + '\\$', 'gi'), val);
              });
            }
            text = text.replace(/\$(\d+)/g, function (_, idx) {
              var i = Number(idx) - 1;
              return subs[i] !== undefined ? String(subs[i]) : '';
            });
            return text;
          }
        },

        windows: {
          create: function (createData, callback) {
            return runWithCallback(function () {
              var opts = createData && typeof createData === 'object' ? createData : {};
              var urlVal = Array.isArray(opts.url) ? opts.url[0] : opts.url;
              var win = createMiniWindow({
                type: opts.type || 'popup',
                url: urlVal || '',
                width: opts.width,
                height: opts.height,
                left: opts.left,
                top: opts.top
              });
              addLog('tabs', 'windows.create', 'Membuka Mini Window #' + win.id + ' dari ' + contextType, {
                id: win.id,
                type: win.type,
                url: win.url,
                width: win.width,
                height: win.height
              });
              return {
                id: win.id,
                focused: true,
                type: win.type,
                state: 'normal',
                width: win.width,
                height: win.height,
                left: win.left,
                top: win.top
              };
            }, callback);
          },

          remove: function (windowId, callback) {
            return runWithCallback(function () {
              var numId = Number(windowId);
              if (numId === 1) throw new Error('Jendela browser utama tidak dapat ditutup dari simulator.');
              closeMiniWindow(numId);
              addLog('tabs', 'windows.remove', 'Menutup Mini Window #' + numId);
            }, callback);
          },

          getCurrent: function (getInfo, callback) {
            if (typeof getInfo === 'function') callback = getInfo;
            return runWithCallback(function () {
              var found = state.miniWindows.find(function (w) { return w.frameEl && w.frameEl.contentWindow === iframeWin; });
              if (found) {
                return {
                  id: found.id,
                  focused: true,
                  type: found.type,
                  state: 'normal',
                  width: found.width,
                  height: found.height,
                  left: found.left,
                  top: found.top
                };
              }
              return { id: 1, focused: true, type: 'normal', state: 'normal', width: window.innerWidth, height: window.innerHeight };
            }, callback);
          },

          get: function (windowId, getInfo, callback) {
            if (typeof getInfo === 'function') callback = getInfo;
            return runWithCallback(function () {
              var numId = Number(windowId);
              if (numId === 1) return { id: 1, focused: true, type: 'normal', state: 'normal' };
              var found = state.miniWindows.find(function (w) { return w.id === numId; });
              if (!found) throw new Error('Window #' + windowId + ' tidak ditemukan.');
              return { id: found.id, focused: true, type: found.type, state: 'normal', width: found.width, height: found.height };
            }, callback);
          },

          getAll: function (getInfo, callback) {
            if (typeof getInfo === 'function') callback = getInfo;
            return runWithCallback(function () {
              var list = [{ id: 1, focused: true, type: 'normal', state: 'normal' }];
              state.miniWindows.forEach(function (w) {
                list.push({ id: w.id, focused: false, type: w.type, state: 'normal', width: w.width, height: w.height });
              });
              return list;
            }, callback);
          },

          onRemoved: {
            addListener: function (fn) {
              if (typeof fn === 'function') state.windowRemovedListeners.add({ win: iframeWin, folder: folder, fn: fn });
            },
            removeListener: function (fn) {
              for (var entry of Array.from(state.windowRemovedListeners)) {
                if (entry.win === iframeWin && entry.fn === fn) state.windowRemovedListeners.delete(entry);
              }
            },
            hasListener: function (fn) {
              for (var entry of state.windowRemovedListeners) {
                if (entry.win === iframeWin && entry.fn === fn) return true;
              }
              return false;
            }
          }
        },

        downloads: {
          download: function (options, callback) {
            return runWithCallback(async function () {
              var opts = options && typeof options === 'object' ? options : {};
              var url = String(opts.url || '').trim();
              if (!url) throw new Error('chrome.downloads.download memerlukan parameter url.');
              var filename = String(opts.filename || '').trim() || ('export-' + Date.now() + '.json');

              var byteSize = null;
              try {
                var res = await fetch(url);
                if (res.ok) {
                  var blob = await res.blob();
                  byteSize = blob.size;
                }
              } catch (err) {
                // ignore fetch measurement errors for cross-origin URLs
              }

              var targetDoc = (iframeWin && iframeWin.document && iframeWin.document.body) ? iframeWin.document : document;
              var a = targetDoc.createElement('a');
              a.href = url;
              a.download = filename;
              a.style.display = 'none';
              targetDoc.body.appendChild(a);
              a.click();
              window.setTimeout(function () {
                if (a.parentNode) a.parentNode.removeChild(a);
              }, 1200);

              var dlId = state.nextDownloadId++;
              addLog(
                'downloads',
                'downloads.download',
                'Download dipicu: ' + filename + (byteSize !== null ? ' (' + byteSize + ' bytes)' : ''),
                { id: dlId, filename: filename, sizeBytes: byteSize, from: contextType }
              );
              return dlId;
            }, callback);
          }
        },

        sidePanel: {
          open: function (options, callback) {
            if (typeof options === 'function') {
              callback = options;
              options = {};
            }
            return runWithCallback(function () {
              setSidePanelOpen(true);
              addLog('tabs', 'sidePanel.open', 'Side Panel dibuka dari ' + contextType);
            }, callback);
          },
          setOptions: function (options, callback) {
            return runWithCallback(function () {
              var opts = options && typeof options === 'object' ? options : {};
              if (opts.path !== undefined) {
                state.sidePanelOptions.path = normalizeRelPath(opts.path, state.entryPoints.sidePanel || '');
                state.sidePanelLoadedOnce = false;
              }
              if (opts.enabled !== undefined) {
                state.sidePanelOptions.enabled = Boolean(opts.enabled);
                if (!state.sidePanelOptions.enabled) setSidePanelOpen(false);
              }
              if (state.sidePanelOpen && !state.sidePanelLoadedOnce) {
                loadSidePanelFrame(state.loadGeneration);
              }
              addLog('tabs', 'sidePanel.setOptions', 'Opsi Side Panel diperbarui', opts);
            }, callback);
          },
          getOptions: function (options, callback) {
            if (typeof options === 'function') callback = options;
            return runWithCallback(function () {
              return {
                enabled: state.sidePanelOptions.enabled,
                path: state.sidePanelOptions.path || state.entryPoints.sidePanel || ''
              };
            }, callback);
          }
        },

        alarms: {
          create: function (name, alarmInfo, callback) {
            if (typeof name === 'object') {
              callback = alarmInfo;
              alarmInfo = name;
              name = '';
            }
            var alarmName = String(name || '');
            var info = alarmInfo && typeof alarmInfo === 'object' ? alarmInfo : {};

            if (state.alarms[alarmName]) {
              if (state.alarms[alarmName].timeoutId) window.clearTimeout(state.alarms[alarmName].timeoutId);
              if (state.alarms[alarmName].intervalId) window.clearInterval(state.alarms[alarmName].intervalId);
            }

            var delayMs = 60000;
            if (typeof info.when === 'number') {
              delayMs = Math.max(50, info.when - Date.now());
            } else if (typeof info.delayInMinutes === 'number') {
              delayMs = Math.max(50, Math.round(info.delayInMinutes * 60000));
            } else if (typeof info.periodInMinutes === 'number') {
              delayMs = Math.max(50, Math.round(info.periodInMinutes * 60000));
            }

            var periodMs = typeof info.periodInMinutes === 'number'
              ? Math.max(100, Math.round(info.periodInMinutes * 60000))
              : null;

            var alarmObj = {
              name: alarmName,
              scheduledTime: Date.now() + delayMs,
              periodInMinutes: info.periodInMinutes,
              timeoutId: null,
              intervalId: null
            };

            alarmObj.timeoutId = window.setTimeout(function () {
              fireAlarm(folder, bootGen, alarmObj);
              if (periodMs && bootGen === state.loadGeneration) {
                alarmObj.intervalId = window.setInterval(function () {
                  alarmObj.scheduledTime = Date.now() + periodMs;
                  fireAlarm(folder, bootGen, alarmObj);
                }, periodMs);
              } else {
                delete state.alarms[alarmName];
                renderManifestInspector();
              }
            }, delayMs);

            state.alarms[alarmName] = alarmObj;
            addLog('worker', 'alarms.create', 'Alarm "' + (alarmName || '(default)') + '" dijadwalkan (' + Math.round(delayMs) + 'ms)', info);
            renderManifestInspector();
            if (typeof callback === 'function') callback();
          },
          get: function (name, callback) {
            if (typeof name === 'function') {
              callback = name;
              name = '';
            }
            return runWithCallback(function () {
              var al = state.alarms[String(name || '')];
              return al ? { name: al.name, scheduledTime: al.scheduledTime, periodInMinutes: al.periodInMinutes } : undefined;
            }, callback);
          },
          getAll: function (callback) {
            return runWithCallback(function () {
              return Object.keys(state.alarms).map(function (k) {
                return {
                  name: state.alarms[k].name,
                  scheduledTime: state.alarms[k].scheduledTime,
                  periodInMinutes: state.alarms[k].periodInMinutes
                };
              });
            }, callback);
          },
          clear: function (name, callback) {
            if (typeof name === 'function') {
              callback = name;
              name = '';
            }
            return runWithCallback(function () {
              var key = String(name || '');
              var al = state.alarms[key];
              if (!al) return false;
              if (al.timeoutId) window.clearTimeout(al.timeoutId);
              if (al.intervalId) window.clearInterval(al.intervalId);
              delete state.alarms[key];
              renderManifestInspector();
              return true;
            }, callback);
          },
          clearAll: function (callback) {
            return runWithCallback(function () {
              clearAllAlarms();
              renderManifestInspector();
              return true;
            }, callback);
          },
          onAlarm: {
            addListener: function (fn) {
              if (typeof fn === 'function') state.alarmListeners.add({ win: iframeWin, folder: folder, fn: fn });
            },
            removeListener: function (fn) {
              for (var entry of Array.from(state.alarmListeners)) {
                if (entry.win === iframeWin && entry.fn === fn) state.alarmListeners.delete(entry);
              }
            },
            hasListener: function (fn) {
              for (var entry of state.alarmListeners) {
                if (entry.win === iframeWin && entry.fn === fn) return true;
              }
              return false;
            }
          }
        },

        notifications: {
          create: function (notificationId, options, callback) {
            if (typeof notificationId === 'object') {
              callback = options;
              options = notificationId;
              notificationId = 'notif_' + Date.now();
            }
            var id = String(notificationId || 'notif_' + Date.now());
            var opts = options && typeof options === 'object' ? options : {};
            return runWithCallback(function () {
              state.notifications[id] = opts;
              renderNotificationToast(id, opts);
              addLog('action', 'notifications.create', 'Notifikasi ditampilkan: ' + (opts.title || id), opts);
              return id;
            }, callback);
          },
          clear: function (notificationId, callback) {
            return runWithCallback(function () {
              var id = String(notificationId || '');
              var el = elNotificationsLayer.querySelector('[data-notif-id="' + CSS.escape(id) + '"]');
              if (el && el.parentNode) el.parentNode.removeChild(el);
              var existed = Boolean(state.notifications[id]);
              delete state.notifications[id];
              return existed;
            }, callback);
          },
          getAll: function (callback) {
            return runWithCallback(function () { return cloneVal(state.notifications); }, callback);
          },
          onClicked: {
            addListener: function (fn) {
              if (typeof fn === 'function') state.notificationClickListeners.add({ win: iframeWin, folder: folder, fn: fn });
            },
            removeListener: function (fn) {
              for (var entry of Array.from(state.notificationClickListeners)) {
                if (entry.win === iframeWin && entry.fn === fn) state.notificationClickListeners.delete(entry);
              }
            },
            hasListener: function (fn) {
              for (var entry of state.notificationClickListeners) {
                if (entry.win === iframeWin && entry.fn === fn) return true;
              }
              return false;
            }
          },
          onClosed: {
            addListener: function (fn) {
              if (typeof fn === 'function') state.notificationCloseListeners.add({ win: iframeWin, folder: folder, fn: fn });
            },
            removeListener: function (fn) {
              for (var entry of Array.from(state.notificationCloseListeners)) {
                if (entry.win === iframeWin && entry.fn === fn) state.notificationCloseListeners.delete(entry);
              }
            },
            hasListener: function (fn) {
              for (var entry of state.notificationCloseListeners) {
                if (entry.win === iframeWin && entry.fn === fn) return true;
              }
              return false;
            }
          }
        }
      };
    },

    openWindowFromIframe: function (url, featuresStr) {
      var parsed = parseWindowFeatures(featuresStr);
      var win = createMiniWindow({
        type: 'popup',
        url: url || '',
        width: parsed.width,
        height: parsed.height,
        left: parsed.left,
        top: parsed.top
      });
      addLog('tabs', 'window.open', 'window.open() dialihkan ke Mini Window #' + win.id, { url: url, features: parsed });
      return win.frameEl ? win.frameEl.contentWindow : null;
    },

    navigateRelative: function (href) {
      var clean = String(href || '');
      var optPath = state.entryPoints.options || 'options.html';
      if (clean.includes(optPath) || clean.includes('options.html')) {
        openOrFocusOptionsTab();
        closePopupPopover('navigate-relative');
        return true;
      }
      if (clean.includes(state.entryPoints.popup || 'popup.html')) {
        openPopupPopover();
        return true;
      }
      return false;
    },

    onTargetRowsChanged: function (rows, nextId) {
      state.targetRows = Array.isArray(rows) ? rows : [];
      if (typeof nextId === 'number') state.nextRowId = nextId;
    },

    getTargetRows: function () {
      return {
        rows: state.targetRows.map(function (r) { return Object.assign({}, r); }),
        nextRowId: state.nextRowId,
        url: getCurrentTargetTab().url
      };
    },

    handleTargetContextMenu: function (offsetX, offsetY, info) {
      var active = getActiveTab();
      var frame = getTabInternalFrame(active) || document.getElementById('target-frame') || elTabPanels;
      var frameRect = frame.getBoundingClientRect();
      showContextMenuAt(frameRect.left + offsetX, frameRect.top + offsetY, info);
    },

    dismissOverlays: function () {
      hideContextMenu();
    },

    logFromTarget: function (level, tag, summary, payload) {
      addLog(level, tag, summary, payload);
    }
  };

  // --- Background Service Worker Runner + Pre-Flight Check ---
  async function loadBackgroundWorker(folder, gen) {
    try {
      if (elBgWorkerFrame.contentWindow) {
        pruneWindowListeners(elBgWorkerFrame.contentWindow);
      }
    } catch (err) {
      // ignore
    }

    var swPath = state.entryPoints.serviceWorker;
    if (!swPath) {
      elBgWorkerFrame.srcdoc = '';
      return;
    }

    var isModule = state.entryPoints.serviceWorkerType === 'module';
    var swUrl = './' + folder + '/' + swPath;

    try {
      var check = await fetch(swUrl + '?_ts=' + Date.now(), { cache: 'no-store' });
      if (gen !== state.loadGeneration) return;
      if (!check.ok) throw new Error('HTTP ' + check.status);

      var swCode = await check.text();
      var importMatches = swCode.match(/importScripts\s*\(([^)]*)\)/g);
      if (importMatches) {
        var hasMulti = importMatches.some(function (call) { return call.includes(','); });
        if (hasMulti) {
          addPreflightFinding('warn', swPath, 'Terdeteksi importScripts() multi-file di service worker. Simulator men-stub importScripts(); gunakan ES module atau bundel ke file tunggal.');
        } else {
          addPreflightFinding('warn', swPath, 'Terdeteksi pemanggilan importScripts() di service worker (di-stub di lingkungan simulator).');
        }
      }

      elBgWorkerFrame.onload = function () {
        elBgWorkerFrame.onload = null;
        if (gen !== state.loadGeneration) return;
        var bgWin = elBgWorkerFrame.contentWindow;
        var reason = state.hasInstalledFired[folder] ? 'update' : 'install';
        state.hasInstalledFired[folder] = true;
        for (var entry of Array.from(state.onInstalledListeners)) {
          if (entry.win === bgWin && entry.folder === folder) {
            try {
              entry.fn({ reason: reason });
            } catch (err) {
              addLog('error', 'worker', 'Error pada runtime.onInstalled: ' + (err && err.message ? err.message : String(err)));
            }
          }
        }
        renderManifestInspector();
      };

      elBgWorkerFrame.srcdoc = SIMS.buildBackgroundWorkerSrcdoc({
        folder: folder,
        swPath: swPath,
        isModule: isModule,
        cacheBust: Date.now(),
        bootGen: gen,
        originHref: window.location.href,
        extId: getExtId(folder)
      });

      addLog('worker', 'service_worker', 'Service worker dimuat: ' + swPath);
    } catch (err) {
      if (gen !== state.loadGeneration) return;
      elBgWorkerFrame.srcdoc = '';
      addPreflightFinding('error', swPath, 'File service worker gagal dimuat (' + err.message + ').');
      renderManifestInspector();
    }
  }

  // --- Target Web URL Matcher & Browser Tab Reloader ---
  function matchesUrlPattern(patterns, url) {
    if (!Array.isArray(patterns) || patterns.length === 0) return false;
    return patterns.some(function (pat) {
      if (pat === '<all_urls>' || pat === '*://*/*') return true;
      try {
        var escaped = String(pat).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
        return new RegExp('^' + escaped + '$').test(url);
      } catch (err) {
        return false;
      }
    });
  }

  function refreshContentScriptMatches(targetUrl) {
    state.entryPoints.contentScripts.forEach(function (cs) {
      var inc = matchesUrlPattern(cs.matches, targetUrl);
      var exc = matchesUrlPattern(cs.excludeMatches, targetUrl);
      cs.matchesTarget = inc && !exc;
    });
  }

  function reloadAllBrowserTabs() {
    state.tabs.forEach(function (tab) {
      if (tab.type === 'browser') {
        renderBrowserTabContent(tab);
      } else if (tab.type === 'custom') {
        loadHtmlIntoIframe(
          tab.frameEl,
          tab.errBoxEl,
          tab.errBoxEl.querySelector('.frame-error-desc'),
          state.folder,
          tab.relPath,
          'options',
          state.loadGeneration
        );
      }
    });
  }

  // --- Generic Extension HTML Loader ---
  async function loadHtmlIntoIframe(iframeEl, errorBoxEl, errorTextEl, folder, relPath, contextType, gen, onLoadDone) {
    errorBoxEl.classList.add('is-hidden');
    try {
      if (iframeEl.contentWindow) {
        pruneWindowListeners(iframeEl.contentWindow);
      }
    } catch (err) {
      // ignore
    }

    if (!relPath) {
      iframeEl.srcdoc = '';
      errorTextEl.innerHTML = 'Entry point untuk <code>' + escapeHtml(contextType) + '</code> tidak didefinisikan di <code>manifest.json</code>.';
      errorBoxEl.classList.remove('is-hidden');
      return;
    }

    var targetUrl = './' + folder + '/' + relPath;
    try {
      var res = await fetch(targetUrl + '?_ts=' + Date.now(), { cache: 'no-store' });
      if (gen !== state.loadGeneration) return;
      if (!res.ok) throw new Error('HTTP ' + res.status + ' — file tidak ditemukan');
      var html = await res.text();
      if (gen !== state.loadGeneration) return;

      scanHtmlForCspViolations(relPath, html);
      renderManifestInspector();

      iframeEl.onload = function () {
        iframeEl.onload = null;
        if (gen !== state.loadGeneration) return;
        if (typeof onLoadDone === 'function') onLoadDone();
      };
      iframeEl.srcdoc = SIMS.buildInjectedExtensionHtml({
        rawHtml: html,
        folder: folder,
        contextType: contextType,
        bootGen: gen,
        originHref: window.location.href,
        extId: getExtId(folder)
      });
    } catch (err) {
      if (gen !== state.loadGeneration) return;
      iframeEl.srcdoc = '';
      errorTextEl.innerHTML =
        'Pastikan file <code>' + escapeHtml(targetUrl) + '</code> tersedia di server lokal. Detail: ' +
        escapeHtml(err.message);
      errorBoxEl.classList.remove('is-hidden');
      addPreflightFinding('error', relPath, 'Entry file tidak ditemukan / gagal dimuat (' + err.message + ').');
      renderManifestInspector();
    }
  }

  function loadPopupFrame(gen) {
    cleanupPopupObservers();
    return loadHtmlIntoIframe(
      elPopupFrame,
      elPopupError,
      elPopupErrorText,
      state.folder,
      state.entryPoints.popup,
      'popup',
      gen,
      function () {
        if (state.popupOpen) attachPopupAutoSizer();
      }
    );
  }

  function loadOptionsFrame(gen) {
    state.optionsLoadedOnce = true;
    return loadHtmlIntoIframe(
      elOptionsFrame,
      elOptionsError,
      elOptionsErrorText,
      state.folder,
      state.entryPoints.options,
      'options',
      gen
    );
  }

  // --- Manifest Parsing, Pre-Flight Content Checks & Clean Reload ---
  async function verifyContentScriptAssets(folder, gen) {
    for (var i = 0; i < state.entryPoints.contentScripts.length; i++) {
      var cs = state.entryPoints.contentScripts[i];
      var assets = cs.js.concat(cs.css);
      for (var j = 0; j < assets.length; j++) {
        var asset = assets[j];
        try {
          var res = await fetch('./' + folder + '/' + asset + '?_ts=' + Date.now(), { cache: 'no-store' });
          if (gen !== state.loadGeneration) return;
          if (!res.ok) {
            addPreflightFinding('error', asset, 'Asset content_scripts hilang (HTTP ' + res.status + ').');
          }
        } catch (err) {
          if (gen !== state.loadGeneration) return;
          addPreflightFinding('error', asset, 'Asset content_scripts gagal diperiksa (' + err.message + ').');
        }
      }
    }
  }

  async function loadI18nLocales(folder, manifest, gen) {
    state.i18nMessages = Object.create(null);
    var candidates = [];
    var rawOrder = [
      state.i18nLocale,
      manifest && manifest.default_locale ? String(manifest.default_locale) : '',
      'en',
      'id'
    ];
    rawOrder.forEach(function (loc) {
      var clean = String(loc || '').trim();
      if (clean && !candidates.includes(clean)) candidates.push(clean);
    });

    for (var i = 0; i < candidates.length; i++) {
      var loc = candidates[i];
      try {
        var res = await fetch('./' + folder + '/_locales/' + encodeURIComponent(loc) + '/messages.json?_ts=' + Date.now(), { cache: 'no-store' });
        if (gen !== state.loadGeneration) return;
        if (!res.ok) continue;
        var json = await res.json();
        if (gen !== state.loadGeneration) return;
        if (json && typeof json === 'object') {
          state.i18nMessages = json;
          state.i18nLocale = loc;
          addLog('worker', 'i18n', 'Kamus _locales/' + loc + '/messages.json dimuat (' + Object.keys(json).length + ' entri)');
          return;
        }
      } catch (err) {
        // try next candidate locale
      }
    }
  }

  async function loadManifest(folder, gen) {
    var manifestPath = './' + folder + '/manifest.json';
    var targetTab = getCurrentTargetTab();
    var targetUrl = (targetTab && targetTab.url) || DEFAULT_TARGET_URL;

    try {
      var res = await fetch(manifestPath + '?_ts=' + Date.now(), { cache: 'no-store' });
      if (gen !== state.loadGeneration) return false;
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var json = await res.json();
      if (gen !== state.loadGeneration) return false;
      state.manifest = json;

      if (json.manifest_version !== 3) {
        addPreflightFinding('warn', 'manifest.json', 'manifest_version bukan 3 (terdeteksi: ' + json.manifest_version + ').');
      }

      var popupEntry = normalizeRelPath(
        (json.action && json.action.default_popup) || (json.browser_action && json.browser_action.default_popup),
        ''
      );
      var optionsEntry = normalizeRelPath(
        json.options_page || (json.options_ui && json.options_ui.page),
        ''
      );
      var sidePanelEntry = normalizeRelPath(
        json.side_panel && json.side_panel.default_path,
        ''
      );
      var swEntry = normalizeRelPath(json.background && json.background.service_worker, '');
      var swType = (json.background && json.background.type) === 'module' ? 'module' : 'classic';
      var iconPath = resolveManifestIconPath(json);
      var hostPermissions = Array.isArray(json.host_permissions)
        ? json.host_permissions.map(function (p) { return String(p); })
        : [];

      var contentScripts = Array.isArray(json.content_scripts)
        ? json.content_scripts.map(function (cs) {
            var matches = Array.isArray(cs.matches) ? cs.matches : [];
            var excludeMatches = Array.isArray(cs.exclude_matches) ? cs.exclude_matches : [];
            return {
              matches: matches,
              excludeMatches: excludeMatches,
              runAt: cs.run_at || 'document_idle',
              js: Array.isArray(cs.js) ? cs.js.map(function (p) { return normalizeRelPath(p, ''); }).filter(Boolean) : [],
              css: Array.isArray(cs.css) ? cs.css.map(function (p) { return normalizeRelPath(p, ''); }).filter(Boolean) : [],
              matchesTarget: matchesUrlPattern(matches, targetUrl) && !matchesUrlPattern(excludeMatches, targetUrl)
            };
          })
        : [];

      state.entryPoints = {
        popup: popupEntry,
        options: optionsEntry,
        sidePanel: sidePanelEntry || null,
        serviceWorker: swEntry || null,
        serviceWorkerType: swType,
        contentScripts: contentScripts,
        iconPath: iconPath,
        hostPermissions: hostPermissions
      };

      state.sidePanelOptions = {
        enabled: Boolean(sidePanelEntry),
        path: sidePanelEntry || ''
      };

      syncGrantedPermissionsFromManifest(folder, json);

      var name = json.name || folder;
      var ver = json.version ? 'v' + json.version : 'MV' + (json.manifest_version || 3);
      elManifestMeta.textContent = name + ' · ' + ver;
      elManifestMeta.classList.remove('is-error', 'is-warn');
      elPopupWinTitle.textContent = (json.action && json.action.default_title) || name;

      await loadI18nLocales(folder, json, gen);
      if (gen !== state.loadGeneration) return false;
    } catch (err) {
      if (gen !== state.loadGeneration) return false;
      state.manifest = null;
      state.entryPoints = {
        popup: 'popup.html',
        options: 'options.html',
        sidePanel: null,
        serviceWorker: null,
        serviceWorkerType: 'classic',
        contentScripts: [],
        iconPath: null,
        hostPermissions: []
      };
      syncGrantedPermissionsFromManifest(folder, null);
      state.i18nMessages = Object.create(null);
      elManifestMeta.textContent = 'manifest.json tidak ditemukan di ./' + folder;
      elManifestMeta.classList.add('is-error');
      elPopupWinTitle.textContent = folder;
      addPreflightFinding('error', 'manifest.json', 'Gagal memuat/mem-parse manifest.json (' + err.message + ').');
    }

    var optTab = state.tabs.find(function (t) { return t.type === 'options'; });
    if (optTab) {
      optTab.url = getExtensionUrl(folder, state.entryPoints.options || 'options.html');
      optTab.title = ((state.manifest && state.manifest.name) || folder) + ' — Options';
    }

    renderActionButton();
    renderTabs();
    renderManifestInspector();
    return true;
  }

  async function loadExtension(rawFolder) {
    var check = validateFolder(rawFolder);
    if (!check.ok) {
      elManifestMeta.textContent = check.error;
      elManifestMeta.classList.add('is-error');
      addLog('error', 'security', check.error);
      elFolderInput.value = state.folder;
      return;
    }

    var gen = ++state.loadGeneration;
    var folder = check.folder;
    state.folder = folder;
    elFolderInput.value = folder;
    window.localStorage.setItem(ACTIVE_FOLDER_KEY, folder);

    if (state.tabs.length === 0) {
      var initialTab = createBrowserTabObject(DEFAULT_TARGET_URL, false);
      state.tabs.push(initialTab);
      state.activeTabId = initialTab.id;
    }

    clearAllAlarms();
    teardownTrackedResources();
    clearAllExtensionListeners();
    closeAllMiniWindows();
    cleanupPopupObservers();
    state.preflightFindings = [];
    state.reportedHostWarnings.clear();
    state.reportedAssetErrors.clear();
    state.actionState = { badgeText: '', badgeColor: '#ef4444', title: '' };
    state.contextMenus = [];
    state.notifications = Object.create(null);
    elNotificationsLayer.innerHTML = '';
    state.optionsLoadedOnce = false;
    state.sidePanelLoadedOnce = false;

    await loadManifest(folder, gen);
    if (gen !== state.loadGeneration) return;

    renderStorageInspector();
    await verifyContentScriptAssets(folder, gen);
    if (gen !== state.loadGeneration) return;

    await loadBackgroundWorker(folder, gen);
    if (gen !== state.loadGeneration) return;

    reloadAllBrowserTabs();

    var loads = [loadPopupFrame(gen), loadOptionsFrame(gen)];
    if (state.sidePanelOpen || state.entryPoints.sidePanel) {
      loads.push(loadSidePanelFrame(gen));
    }
    await Promise.all(loads);
    if (gen !== state.loadGeneration) return;

    var hasIssues = state.preflightFindings.some(function (f) { return f.severity !== 'ok'; });
    if (hasIssues) {
      elManifestMeta.classList.add('is-warn');
    }
    renderManifestInspector();
  }

  // --- Event Bindings ---
  elFolderForm.addEventListener('submit', function (e) {
    e.preventDefault();
    addLog('tabs', 'workbench', 'Memuat ekstensi dari ./' + elFolderInput.value.trim());
    loadExtension(elFolderInput.value);
  });

  elResetStorageBtn.addEventListener('click', function () {
    var oldLocal = readLocalMap(state.folder);
    var oldSession = getSessionMap(state.folder);
    window.localStorage.removeItem(getLocalStorageKey(state.folder));
    state.sessionStorageByFolder[state.folder] = Object.create(null);

    var localChanges = {};
    Object.keys(oldLocal).forEach(function (k) { localChanges[k] = { oldValue: oldLocal[k] }; });
    var sessionChanges = {};
    Object.keys(oldSession).forEach(function (k) { sessionChanges[k] = { oldValue: oldSession[k] }; });

    renderStorageInspector();
    if (Object.keys(localChanges).length > 0) broadcastStorageChange(state.folder, localChanges, 'local');
    if (Object.keys(sessionChanges).length > 0) broadcastStorageChange(state.folder, sessionChanges, 'session');

    addLog('storage', 'reset', 'Mock storage (local & session) untuk "' + state.folder + '" dihapus dan pratinjau dimuat ulang.');
    loadExtension(state.folder);
  });

  elResetLocalStorageBtn.addEventListener('click', function () {
    var oldLocal = readLocalMap(state.folder);
    window.localStorage.removeItem(getLocalStorageKey(state.folder));
    var changes = {};
    Object.keys(oldLocal).forEach(function (k) { changes[k] = { oldValue: oldLocal[k] }; });
    renderStorageInspector();
    if (Object.keys(changes).length > 0) broadcastStorageChange(state.folder, changes, 'local');
    addLog('storage', 'reset.local', 'chrome.storage.local untuk "' + state.folder + '" dibersihkan (session dipertahankan).');
  });

  elResetSessionStorageBtn.addEventListener('click', function () {
    var oldSession = getSessionMap(state.folder);
    state.sessionStorageByFolder[state.folder] = Object.create(null);
    var changes = {};
    Object.keys(oldSession).forEach(function (k) { changes[k] = { oldValue: oldSession[k] }; });
    renderStorageInspector();
    if (Object.keys(changes).length > 0) broadcastStorageChange(state.folder, changes, 'session');
    addLog('storage', 'reset.session', 'chrome.storage.session untuk "' + state.folder + '" dibersihkan (local dipertahankan).');
  });

  // Standalone Extension Icon (Native Chrome behavior: click toggles popup directly)
  elExtActionBtn.addEventListener('click', function () {
    togglePopupPopover();
  });

  elPopupBackdrop.addEventListener('click', function () {
    closePopupPopover('backdrop-click');
  });

  elPopupCloseBtn.addEventListener('click', function () {
    closePopupPopover('close-button');
  });

  elPopupRetryBtn.addEventListener('click', function () {
    loadPopupFrame(state.loadGeneration);
  });

  elOptionsRetryBtn.addEventListener('click', function () {
    loadOptionsFrame(state.loadGeneration);
  });

  elSidepanelToggleBtn.addEventListener('click', function () {
    setSidePanelOpen(!state.sidePanelOpen);
  });

  elSidepanelCloseBtn.addEventListener('click', function () {
    setSidePanelOpen(false);
  });

  elSidepanelResizer.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    var startX = e.clientX;
    var startWidth = elSidepanelContainer.offsetWidth || state.sidePanelWidth || 340;
    var maxWidth = Math.max(260, Math.floor((elBrowserViewport.clientWidth || window.innerWidth) * 0.55));

    document.body.classList.add('is-resizing-sidepanel');
    elSidepanelResizer.classList.add('is-dragging');
    elDragShield.classList.add('is-active');

    function onMove(ev) {
      var deltaX = startX - ev.clientX;
      var nextW = Math.max(240, Math.min(maxWidth, Math.round(startWidth + deltaX)));
      state.sidePanelWidth = nextW;
      elSidepanelContainer.style.width = nextW + 'px';
    }

    function onUp() {
      document.body.classList.remove('is-resizing-sidepanel');
      elSidepanelResizer.classList.remove('is-dragging');
      elDragShield.classList.remove('is-active');
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    }

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  });

  elTabsList.addEventListener('click', function (e) {
    var closeBtn = e.target.closest('button[data-close-tab]');
    if (closeBtn) {
      e.stopPropagation();
      closeTab(Number(closeBtn.getAttribute('data-close-tab')));
      return;
    }
    var tabEl = e.target.closest('.browser-tab[data-tab-id]');
    if (tabEl) {
      activateTab(Number(tabEl.getAttribute('data-tab-id')));
    }
  });

  elTabsList.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      var tabEl = e.target.closest('.browser-tab[data-tab-id]');
      if (tabEl) {
        e.preventDefault();
        activateTab(Number(tabEl.getAttribute('data-tab-id')));
      }
    }
  });

  elNewTabBtn.addEventListener('click', function () {
    openEmptyNewTab();
  });

  elAddressForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var activeTab = getActiveTab();
    if (!activeTab) return;
    var raw = elAddressInput.value.trim();
    if (!raw) return;
    navigateBrowserTab(activeTab.id, raw, true);
  });

  elNavBackBtn.addEventListener('click', function () {
    var activeTab = getActiveTab();
    if (activeTab && activeTab.type === 'browser' && Array.isArray(activeTab.history) && activeTab.historyIndex > 0) {
      activeTab.historyIndex--;
      navigateBrowserTab(activeTab.id, activeTab.history[activeTab.historyIndex], false);
    } else {
      var firstTab = state.tabs[0];
      if (firstTab) activateTab(firstTab.id);
    }
  });

  elNavForwardBtn.addEventListener('click', function () {
    var activeTab = getActiveTab();
    if (activeTab && activeTab.type === 'browser' && Array.isArray(activeTab.history) && activeTab.historyIndex < activeTab.history.length - 1) {
      activeTab.historyIndex++;
      navigateBrowserTab(activeTab.id, activeTab.history[activeTab.historyIndex], false);
    }
  });

  elNavReloadBtn.addEventListener('click', function () {
    var targetFolder = elFolderInput.value.trim() || state.folder;
    addLog('tabs', 'reload', 'Clean reload ekstensi & semua tab aktif (./' + targetFolder + ')');
    loadExtension(targetFolder);
  });

  // Target Web Context Menu Dispatch
  elContextMenu.addEventListener('click', function (e) {
    var itemBtn = e.target.closest('button[data-menu-id]');
    if (!itemBtn) return;
    var menuItemId = itemBtn.getAttribute('data-menu-id');
    var info = Object.assign({ menuItemId: menuItemId }, elContextMenu._pendingContextInfo || {});
    var targetTab = getCurrentTargetTab() || getActiveTab();
    var tabArg = targetTab
      ? { id: targetTab.id, url: targetTab.url, title: targetTab.title, active: true }
      : { id: 1, url: DEFAULT_TARGET_URL, active: true };

    hideContextMenu();
    addLog('action', 'contextMenus.onClicked', 'Item menu "' + menuItemId + '" diklik', info);

    for (var entry of Array.from(state.contextMenuListeners)) {
      try {
        if (!entry.win || entry.win.closed || !entry.win.document) {
          state.contextMenuListeners.delete(entry);
          continue;
        }
        if (entry.folder === state.folder) {
          entry.fn(cloneVal(info), cloneVal(tabArg));
        }
      } catch (err) {
        addLog('error', 'contextMenus.onClicked', 'Error pada listener: ' + (err && err.message ? err.message : String(err)));
      }
    }
  });

  // DevTools Drawer Controls & Copy Logs
  elDevtoolsToggleBtn.addEventListener('click', function () {
    setDevtoolsOpen(!state.devtoolsOpen);
  });

  elDevtoolsCloseBtn.addEventListener('click', function () {
    setDevtoolsOpen(false);
  });

  elDtTabConsole.addEventListener('click', function () { setDevtoolsTab('console'); });
  elDtTabStorage.addEventListener('click', function () { setDevtoolsTab('storage'); });
  elDtTabManifest.addEventListener('click', function () { setDevtoolsTab('manifest'); });

  elClearConsoleBtn.addEventListener('click', function () {
    state.logs = [];
    renderLogs();
  });

  if (elCopyAllLogsBtn) {
    elCopyAllLogsBtn.addEventListener('click', function () {
      if (state.logs.length === 0) return;
      var text = state.logs.map(formatLogEntryText).join('\n\n---\n\n');
      copyTextSafe(text).then(function (ok) {
        flashCopyFeedback(elCopyAllLogsBtn, ok);
      });
    });
  }

  elLogList.addEventListener('click', function (e) {
    var copyBtn = e.target.closest('button[data-copy-log-idx]');
    if (!copyBtn) return;
    var idx = Number(copyBtn.getAttribute('data-copy-log-idx'));
    var item = state.logs[idx];
    if (!item) return;
    var payloadStr = item.payload !== undefined ? safeJson(item.payload) : item.summary;
    copyTextSafe(payloadStr).then(function (ok) {
      flashCopyFeedback(copyBtn, ok);
    });
  });

  // Global Shortcuts, File Picker Recovery & Outside Click / Focus Loss Dismissal
  window.addEventListener('focus', function () {
    if (Date.now() < state.filePickerGuardUntil) {
      state.filePickerGuardUntil = Date.now() + 350;
    }
  });

  window.addEventListener('blur', function () {
    if (!state.popupOpen || isPopupDismissGuarded()) return;
    window.setTimeout(function () {
      if (!state.popupOpen || isPopupDismissGuarded()) return;
      var active = document.activeElement;
      if (active === elPopupFrame || (active && elPopupPopover.contains(active))) {
        return;
      }
      // If user clicked into another workbench iframe (e.g. Target Web), close popup cleanly
      if (active && active.tagName === 'IFRAME' && active !== elPopupFrame) {
        closePopupPopover('outside-iframe-focus');
      }
    }, 80);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (state.popupOpen) closePopupPopover('escape-key');
      hideContextMenu();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'e') {
      e.preventDefault();
      togglePopupPopover();
    }
  });

  document.addEventListener('click', function (e) {
    if (!elContextMenu.contains(e.target)) {
      hideContextMenu();
    }
  });

  window.addEventListener('resize', function () {
    if (state.popupOpen) positionPopupPopover();
    hideContextMenu();
    if (state.sidePanelWidth) {
      var maxWidth = Math.max(260, Math.floor((elBrowserViewport.clientWidth || window.innerWidth) * 0.55));
      if (state.sidePanelWidth > maxWidth) {
        state.sidePanelWidth = maxWidth;
        elSidepanelContainer.style.width = maxWidth + 'px';
      }
    }
    state.miniWindows.forEach(function (w) {
      var clampedLeft = Math.max(8, Math.min(window.innerWidth - w.el.offsetWidth - 8, parseFloat(w.el.style.left) || 8));
      var clampedTop = Math.max(8, Math.min(window.innerHeight - w.el.offsetHeight - 8, parseFloat(w.el.style.top) || 8));
      w.el.style.left = clampedLeft + 'px';
      w.el.style.top = clampedTop + 'px';
    });
  });

  // Boot Workbench
  var savedFolder = window.localStorage.getItem(ACTIVE_FOLDER_KEY);
  var initialCheck = validateFolder(savedFolder || 'sample-ext');
  var startFolder = initialCheck.ok ? initialCheck.folder : 'sample-ext';
  elFolderInput.value = startFolder;

  var initialTargetTab = createBrowserTabObject(DEFAULT_TARGET_URL, false);
  state.tabs.push(initialTargetTab);
  state.activeTabId = initialTargetTab.id;

  renderTabs();
  renderLogs();
  setDevtoolsOpen(true);
  loadExtension(startFolder);
})();
