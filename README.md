# Chrome Extension Studio Template (MV3 Workbench)

Universal live-preview simulator berbentuk jendela browser Chrome utuh untuk merancang dan men-debug Chrome/Edge Extension (**Manifest V3**) secara visual di Google AI Studio menggunakan **100% Vanilla HTML, CSS, dan JavaScript** tanpa bundler.

## Struktur Arsitektur Dua Lapis

    /
    ├── index.html                 # HTML shell browser workbench yang ringan (classic script loader)
    ├── workbench.css              # Seluruh styling Chrome workbench, fixed 200px tab, DevTools & responsive layout
    ├── workbench-simulators.js    # Engine srcdoc sandbox, resolver/rewriter path aset ekstensi & generator Target Web
    ├── workbench-app.js           # Runtime state workbench, navigation engine, MV3 API mock & Console logger
    ├── package.json               # Minimal server config untuk preview AI Studio & GitHub import
    ├── AI_RULES.md                # Standar koding, CSP Manifest V3, dan aturan arsitektur simulator
    ├── CHANGELOG.md               # Catatan riwayat perubahan template
    ├── README.md                  # Dokumentasi utama repository
    ├── sample-ext/                # Contoh ekstensi MV3 lengkap (Strict CSP, _locales i18n, scripting, permissions, sidePanel, mini window, file I/O)
    └── <nama-ekstensi>/           # Folder inti ekstensi target (siap Load Unpacked ke Chrome)

## Fitur Utama Workbench (v1.4.0)

1. **Resolusi Aset `srcdoc` Deterministik & Proteksi Sandbox:** `resolveExtAssetUrl()` dan `rewriteExtensionAssetHtml()` menormalisasi path `./...`, `/...`, `./<folder>/...`, maupun `chrome-extension://<id>/...` tanpa menggandakan prefix folder dan tanpa merusak isi inline `<script>` atau tag `<a>`. Dilengkapi `history.replaceState`/`pushState` safe guard, unified `wrappedFetch` dengan `AbortController` deadline guard, deteksi error aset di Console Log, serta click listener readiness + safe replay untuk tombol popup.
2. **Komunikasi Chrome API & Broadcast Tangguh:** Perbaikan dispatch `chrome.tabs.sendMessage` / `runtime.onMessage` untuk multi-listener sync + async tanpa short-circuit prematur, serta error logging eksplisit pada listener `storage.onChanged`, `alarms`, `contextMenus`, dan callback tanpa membuang listener secara diam-diam.
3. **Antarmuka Chrome Native & Tab Konsisten:** Tab browser berukuran tetap `200px`, ikon ekstensi standalone ala Chrome native (klik langsung membuka/menutup popup tanpa dropdown trigger), tombol `+` tab kosong (`chrome://newtab`), Address Bar dengan browsing web eksternal + anti-XFO fallback, serta Side Panel resizable (`240px`–`55vw`).
4. **DevTools Inspector + Copy Log:** Setiap payload log memiliki tombol **Copy**, tersedia tombol **Copy All Log** di sebelah **Bersihkan Log**, layout `.log-entry` dan `.devtools-header` responsif bebas tumpang-tindih (`<=900px` dan `<=720px`), Storage Inspector (`local` & `session` dengan reset parsial), dan Pre-Flight CSP/Manifest Diagnostics.
5. **Target Web Shadow DOM, Nested Form & MV3 API Lengkap:** Mendukung `chrome.storage`, `tabs`, `scripting` (`executeScript`, `insertCSS`, `removeCSS`), `permissions`, `i18n`, `action`, `contextMenus`, `downloads`, `windows` (Mini Windows), `sidePanel`, `alarms`, dan `notifications`.

## Alur Kerja Multi-Project (1 Repo, Beda Branch)

1. **Jaga Branch `main` Tetap Bersih:** Gunakan `main` khusus sebagai master template.
2. **Buat Branch Baru per Project:** Saat mulai ekstensi baru, buat branch baru dari `main` (misal: `pmr-web-runner`), lalu hubungkan ke workspace baru di AI Studio.
3. **Isolasi File Ekstensi:** Simpan seluruh file ekstensi (`manifest.json`, `popup.html`, `options.html`, skrip eksternal `.js`, dan aset ikon) di dalam satu subfolder khusus `/<nama-ekstensi>/` dengan kepatuhan **Strict MV3 CSP** (tanpa inline `<script>` / `on*`).
4. **Live Preview:** Masukkan nama subfolder pada input **Folder** di toolbar browser (tersimpan otomatis di `localStorage`) lalu tekan **Enter** atau klik tombol **Reload (`↻`)**.

## Cara Pasang ke Browser (Load Unpacked)

1. Unduh file ZIP project dari AI Studio lalu ekstrak.
2. Buka `chrome://extensions` atau `edge://extensions` dan aktifkan **Developer mode**.
3. Klik **Load unpacked** dan pilih **hanya subfolder `/<nama-ekstensi>/`** (jangan pilih folder root `/`).

---

© 2026 — Developed by FIKRI
