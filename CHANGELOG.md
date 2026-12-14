# Changelog

Semua perubahan penting pada **Chrome Extension Studio Template** dicatat dalam file ini.

## [1.4.0] - 2026-12-14

### Added
- **Modularisasi Simulator Workbench (Classic Scripts):** Memecah file monolitik `/index.html` menjadi HTML shell ringan ditambah `/workbench.css`, `/workbench-simulators.js` (`window.__WORKBENCH_SIMS__`), dan `/workbench-app.js` (`window.__CHROME_WORKBENCH__`) yang dimuat sebagai classic `<script src="...">` tanpa ESM CORS.
- **Deterministic `srcdoc` Asset Resolver & Rewriter:** Menambahkan `resolveExtAssetUrl()` dan `rewriteExtensionAssetHtml()` untuk menulis ulang referensi `./...`, `/...`, `<folder>/...`, dan `chrome-extension://<id>/...` pada tag aset (`script`, `link`, `img`, `source`, `video`, `audio`, `embed`) dan CSS `url(...)` di `<style>` tanpa menggandakan prefix folder maupun menyentuh isi inline `<script>` dan tag `<a>`.
- **Sandbox Safety & Diagnostics:** Guard aman `history.replaceState`/`pushState` di dalam `srcdoc`, capture-phase listener untuk melaporkan aset `<script>`/`<link>`/`<img>` yang gagal dimuat ke Console Log, unified `wrappedFetch` dengan deadline guard `AbortController`, serta pelacakan readiness + safe click replay untuk tombol popup.
- **Copy Payload & Copy All Log:** Menambahkan utilitas `copyTextSafe()`, tombol `Copy` pada setiap `.log-payload`, serta tombol `Copy All Log` di sebelah `Bersihkan Log`.

### Changed
- **UI Chrome Native & Responsif:** Mengunci lebar tab browser di `200px` agar konsisten, menghapus `#ext-menu-trigger` dan dropdown/context menu pada ikon ekstensi toolbar agar identik dengan perilaku klik Chrome native, serta menyempurnakan layout `.devtools-header` dan `.log-entry` pada viewport sempit (`<= 900px` dan `<= 720px`).
- **Ketahanan Dispatch Chrome API & Guard Popover:** Memperbaiki race condition `dispatchMessageToListeners` ketika beberapa listener sync/async terdaftar bersamaan, menampilkan error listener di Console Log (tidak lagi ditelan diam-diam), serta mengganti guard dismiss popup dengan timestamp (`filePickerGuardUntil`, `popupOpenGuardUntil`) dan log alasan penutupan eksplisit.
- Memperbarui `package.json`, `AI_RULES.md`, `README.md`, dan `CHANGELOG.md` ke `v1.4.0`.

## [1.3.0] - 2026-12-13

### Added
- **New Tab Kosong (`chrome://newtab`) & Menu Konteks Ikon Ekstensi:** Tombol `+` di Tab Strip kini membuka tab kosong bersih dengan pintasan cepat, sedangkan menu klik-kanan / dropdown pada ikon ekstensi menyediakan akses langsung ke **Options**, **Side Panel**, **Tab Baru**, dan **Manifest Inspector**.
- **Browsing Web di Address Bar & Anti-X-Frame-Options Fallback:** Address Bar kini mendukung URL eksternal (`https://...` / `http://...`, auto-prefix `https://`) dengan pemisahan iframe `srcdoc` vs eksternal, riwayat Back/Forward per tab, guard anti-`SecurityError` lintas origin, serta fallback card dengan tombol **"Buka di Tab Browser Asli"**.
- **Target Web Nested Form + Open Shadow DOM & `chrome.scripting`:** Menambahkan form bersarang (`#nested-profile-section`) dan host Shadow DOM terbuka (`#shadow-host`) di Target Web Simulator, dilengkapi `chrome.scripting.executeScript` (`func`/`args`/`files`), `insertCSS`, dan `removeCSS`.
- **Resizable Side Panel (`240px`–`55vw`):** Handle geser (`#sidepanel-resizer`) di sisi kiri Side Panel lengkap dengan drag-shield overlay agar drag tetap mulus di atas iframe.
- **Perluasan API MV3 (`tabs`, `permissions`, `i18n`):** Penuh `chrome.tabs` (`query` filter, `get`, `create`, `update`, `reload`, `remove`, `sendMessage`), `chrome.permissions` (`getAll`, `contains`, `request`, `remove`), dan `chrome.i18n` (`getMessage` dengan placeholder + `_locales/<lang>/messages.json`, `getUILanguage`).
- **Pre-Flight `host_permissions` Interceptor & Partial Storage Reset:** Mengintersep `fetch()` ekstensi untuk memberi peringatan Console Log apabila origin belum tercantum di `manifest.host_permissions`, serta menambahkan tombol terpisah **Reset local** dan **Reset session** di Storage Inspector.
- **Resource Teardown Lengkap (`Worker` & Timer):** Melacak `Worker` (termasuk Blob Worker), `setTimeout`, dan `setInterval` per konteks/generasi dan membersihkan semuanya secara otomatis saat reload atau penutupan tab/jendela.
- Pembaruan `/sample-ext/` ke `1.3.0` dengan `_locales/id/messages.json`, `_locales/en/messages.json`, demo `chrome.scripting` + Shadow DOM di Popup, serta demo `chrome.permissions` + `chrome.tabs.create` di Options.

### Changed
- Memperbarui `package.json`, `AI_RULES.md`, `README.md`, `CHANGELOG.md`, dan `/sample-ext/` ke baseline final `1.3.0`.

## [1.2.0] - 2026-12-13

### Added
- Tombol ekstensi **Icon-Only** di sebelah kiri Address Bar yang memuat ikon asli dari `manifest.icons` / `action.default_icon` (fallback puzzle SVG), lengkap dengan badge, active highlight, dan tooltip nama + versi.
- Dukungan penuh **Import File Asli** (`<input type="file">`, `showPicker()`, `FileReader`, `file.text()`) dengan guard `isFilePickerOpen` agar popover popup tidak tertutup saat dialog file picker OS terbuka.
- Dukungan **Export / Download File Asli** (`<a download>` dengan `URL.revokeObjectURL` tertunda + `chrome.downloads.download`) yang mencatat nama file dan ukuran byte ke Console Log.
- Simulasi **Floating Mini Windows** (`chrome.windows.create`, `remove`, `get`, `getCurrent`, `getAll`, `onRemoved`, dan intercept `window.open`) di layer independen dengan header draggable yang ter-clamp ke batas viewport.
- Dukungan API MV3 tambahan: `chrome.sidePanel` (`manifest.side_panel.default_path`, `open`, `setOptions`, `getOptions`, dock panel kanan), `chrome.alarms` (`create`, `get`, `getAll`, `clear`, `clearAll`, `onAlarm` dengan cleanup otomatis saat reload), dan `chrome.notifications` (`create`, `clear`, `getAll`, toast bergaya Chrome).
- **Address Bar URL Matcher** untuk `content_scripts[].matches` / `exclude_matches` dan urutan `run_at` (`document_start`, `document_end`, `document_idle`).
- **Pre-Flight CSP & Manifest Diagnostics** di tab Manifest & Workers + Console Log untuk mendeteksi inline `<script>`, atribut `on*`, `javascript:` URI, `importScripts()`, serta aset yang hilang.
- Aset ikon PNG (`icons/icon16.png`–`icon128.png`), `sidepanel.html/js`, `mini.html/js`, dan demo Export/Import JSON di `/sample-ext/`.

### Changed
- Menyatukan aksi muat ulang ke satu tombol **Reload (`↻`)** di Navigation Bar dengan **generation token** (`loadGeneration`) untuk mencegah race condition dan double listener.
- Memperhalus auto-sizing popup dengan debounce `60ms` dan reset circuit breaker setelah stabil (`500ms`).
- Memperbarui `package.json`, `AI_RULES.md`, `README.md`, dan `/sample-ext/` ke versi `1.2.0`.

## [1.1.0] - 2026-12-13

### Added
- Antarmuka jendela browser Chrome utuh di `index.html`: Tab Strip dengan tombol New Tab (`+`) & tombol tutup (`×`), Navigation & Address Bar (Back/Forward/Reload + Omnibox), tombol ikon Extension di sisi kiri Address Bar dengan badge & tooltip, serta DevTools Inspector Drawer bawah yang dapat dibuka/tutup.
- Popover Popup berpresisi tinggi (`Ctrl+Shift+E` / klik ikon, tutup via backdrop / `Esc`) dengan **Auto-Sizing** berbasis `ResizeObserver` & `MutationObserver` (rentang aman `260×120` hingga `800×600` px tanpa infinite resize loop).
- Pembacaan dinamis entry point `manifest.json` (`action.default_popup`, `options_page` / `options_ui.page`, `background.service_worker`, `content_scripts`).
- Simulasi **Content Scripts** di halaman Target Web serta **Background Service Worker** (`chrome.runtime.onInstalled`, `runtime.onMessage` dengan dukungan asinkron `return true`).
- Dukungan API MV3 tambahan: `chrome.storage.session`, `chrome.action` (`setBadgeText`, `setBadgeBackgroundColor`, `setTitle`), `chrome.contextMenus` (klik kanan pada Target Web), serta pengisian `chrome.runtime.lastError` dan proteksi validasi folder terhadap path traversal (`..`).
- Footer credit `© 2026 — Developed by FIKRI` di `index.html`, `sample-ext/popup.html`, dan `sample-ext/options.html`.

### Changed
- Persistensi tab browser (iframe disembunyikan via CSS saat berpindah tab sehingga listener `storage.onChanged` dan `runtime.onMessage` tetap aktif real-time) dan persistensi folder aktif ke `localStorage`.
- Refactor penuh `/sample-ext/` ke **Strict MV3 CSP** dengan file skrip eksternal (`popup.js`, `options.js`, `background.js`, `content.js`, `icons.js`), escaping teks DOM aman, dukungan Light/Dark theme via CSS variables, dan versi `1.1.0`.
- Memperbarui `AI_RULES.md`, `README.md`, dan `package.json` ke versi `1.1.0`.

## [1.0.0] - 2026-11-17

### Added
- Universal Chrome Extension MV3 Workbench di `index.html` dengan tema dark developer studio menggunakan 100% Vanilla HTML, CSS, dan JavaScript.
- Injeksi otomatis Mock Chrome API Shim (`chrome.storage.local`, `chrome.storage.onChanged` lintas iframe, `chrome.runtime.getURL`, `chrome.runtime.getManifest`, `chrome.tabs.query`, `chrome.tabs.sendMessage`, dan `chrome.tabs.create`).
- Panel Simulasi Halaman Web Target interaktif, Console Log real-time, Mock Storage Inspector, dan Reset Mock Storage ber-prefix per folder ekstensi.
- Ekstensi demo Manifest V3 di `sample-ext/` (`manifest.json`, `popup.html`, `options.html`).
- Dokumen tata kelola repository (`AI_RULES.md`, `README.md`, dan `CHANGELOG.md`).

### Changed
- Konfigurasi `package.json` minimalis (`chrome-ext-studio-template`) agar kompatibel dengan server preview AI Studio dan import GitHub tanpa dependensi eksternal.
