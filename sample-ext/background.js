/* MV3 Demo Helper - Background Service Worker (v1.3.0) */
(function () {
  'use strict';

  chrome.runtime.onInstalled.addListener(function (details) {
    chrome.action.setBadgeBackgroundColor({ color: '#2563eb' });
    chrome.action.setBadgeText({ text: '1' });

    chrome.contextMenus.create({
      id: 'mv3-demo-autofill',
      title: 'Kirim Entri Cepat ke Tabel Target',
      contexts: ['page', 'selection', 'editable']
    });

    chrome.storage.session.set({
      workerBootedAt: new Date().toLocaleTimeString(),
      installReason: details && details.reason ? details.reason : 'install',
      pingCount: 0
    });
  });

  chrome.contextMenus.onClicked.addListener(function (info, tab) {
    if (info.menuItemId !== 'mv3-demo-autofill') return;

    var label = (info.selectionText && info.selectionText.trim()) || 'Entri Context Menu';
    chrome.storage.local.get({ defaultCategory: 'Ekstensi MV3' }, function (cfg) {
      if (tab && tab.id) {
        chrome.tabs.sendMessage(tab.id, {
          action: 'AUTOFILL_SAMPLE',
          data: {
            nama: label,
            kategori: cfg.defaultCategory || 'Ekstensi MV3',
            status: 'Aktif'
          }
        });
      }
    });
  });

  chrome.alarms.onAlarm.addListener(function (alarm) {
    if (!alarm) return;
    chrome.notifications.create('notif-' + alarm.name, {
      type: 'basic',
      title: 'Alarm MV3 Terpicu',
      message: 'Alarm "' + alarm.name + '" selesai dijalankan oleh background.js.'
    });
  });

  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (!message || typeof message !== 'object') return false;

    if (message.action === 'PING_BG') {
      chrome.storage.session.get({ pingCount: 0 }, function (sessionData) {
        var nextCount = Number(sessionData.pingCount || 0) + 1;
        chrome.storage.session.set({ pingCount: nextCount }, function () {
          chrome.action.setBadgeText({ text: String(nextCount) });
          setTimeout(function () {
            sendResponse({
              ok: true,
              from: 'background.js',
              pingCount: nextCount,
              senderOrigin: sender && sender.origin ? sender.origin : 'unknown'
            });
          }, 80);
        });
      });
      return true;
    }

    if (message.action === 'SCHEDULE_DEMO_ALARM') {
      chrome.alarms.create('demo-alarm', { delayInMinutes: 0.03 });
      sendResponse({ ok: true, scheduled: 'demo-alarm (~2s)' });
      return false;
    }

    return false;
  });
})();
