/* MV3 Demo Helper - Content Script (Target Web DOM) */
(function () {
  'use strict';

  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (!message || typeof message !== 'object') return false;

    if (message.action === 'PING_TARGET') {
      var rowsCount = document.querySelectorAll('#target-tbody tr').length;
      sendResponse({
        ok: true,
        handledBy: 'content.js',
        url: window.location.href,
        domRowsCount: rowsCount,
        note: message.note || ''
      });
      return false;
    }

    if (message.action === 'AUTOFILL_SAMPLE' || message.action === 'AUTOFILL_FORM') {
      var payload = message.data || message.payload || {};
      var nama = String(payload.nama || payload.name || 'Entri Content Script');
      var kategori = String(payload.kategori || payload.category || 'Ekstensi MV3');
      var status = String(payload.status || 'Terisi');

      if (typeof window.__TARGET_WEB_INSERT__ === 'function') {
        var insertedId = window.__TARGET_WEB_INSERT__(nama, kategori, status);
        sendResponse({
          ok: true,
          handledBy: 'content.js',
          insertedRowId: insertedId
        });
        return false;
      }
    }

    if (message.action === 'GET_PAGE_DATA') {
      var cells = Array.prototype.slice.call(document.querySelectorAll('#target-tbody tr')).length;
      sendResponse({
        ok: true,
        handledBy: 'content.js',
        rowCount: cells
      });
      return false;
    }

    return false;
  });
})();
