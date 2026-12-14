# Chrome Extension Studio Template (MV3 Workbench)

Universal live-preview simulator berbentuk jendela browser Chrome utuh untuk merancang dan men-debug Chrome/Edge Extension (**Manifest V3**) secara visual di Google AI Studio menggunakan **100% Vanilla HTML, CSS, dan JavaScript** tanpa bundler.

## Struktur Arsitektur Dua Lapis

    /
    ├── index.html          # Browser Chrome Workbench, Popover Auto-Sizing, Mini Windows & Mock MV3 API
    ├── package.json        # Minimal server config untuk preview AI Studio & GitHub import
    ├── AI_RULES.md         # Standar koding, CSP Manifest V3, dan aturan hemat token AI
    ├── CHANGELOG.md        # Catatan riwayat perubahan template
    ├── README.md           # Dokumentasi utama repository
    ├── sample-ext/         # Contoh ekstensi MV3 lengkap (Strict CSP, _locales i18n, scripting, permissions, sidePanel, mini window, file I/O)
    └── <nama-ekstensi>/    # Folder inti ekstensi target (siap Load Unpacked ke Chrome)

## Fitur Utama Workbench (v1.3.0 — Final Master Template Baseline)

1. **Tab Kosong (`+`), Browsing Web & Menu Ekstensi:** Tombol `+` membuka tab kosong (`chrome://newtab`) ala Chrome dengan pintasan cepat, sedangkan halaman Options, Side Panel, dan inspect manifest dapat diakses dari menu klik-kanan/dropdown ikon ekstensi atau `chrome.tabs.create()`. Address Bar mendukung URL web eksternal (`https://...`) lengkap dengan riwayat Back/Forward, guard cross-origin, dan fallback card **"Buka di Tab Browser Asli"** saat diblokir `X-Frame-Options` / CSP.
2. **Toolbar Chrome Ringkas & Side Panel Resizable:** Satu tombol **Reload (`↻`)** melakukan clean reload seluruh halaman dan ekstensi (`loadGeneration` + terminasi `Worker`, `setTimeout`, dan `setInterval`). Side Panel di sisi kanan dapat ditarik lebarnya (`240px`–`55vw`) tanpa lag di atas iframe.
3. **Target Web Shadow DOM, Nested Form & `chrome.scripting`:** Halaman Target Web Simulator kini menyertakan form bertingkat (`#nested-profile-section`) dan open Shadow DOM (`#shadow-host`) serta dukungan penuh `chrome.scripting.executeScript`, `insertCSS`, dan `removeCSS`.
4. **Dukungan `chrome.tabs`, `chrome.permissions`, `chrome.i18n`, Pre-Flight & Partial Reset:** Mendukung `chrome.tabs` (`query`, `get`, `create`, `update`, `reload`, `remove`, `sendMessage`), `chrome.permissions`, `chrome.i18n` (`_locales/<lang>/messages.json`), peringatan otomatis jika `fetch()` ekstensi belum terdaftar di `host_permissions`, serta tombol **Reset local** dan **Reset session** terpisah di Storage Inspector.
5. **Import/Export File Asli, Popover Auto-Sizing & Mini Windows:** `<input type="file">`, `FileReader`, `<a download>`, `chrome.downloads.download`, floating Mini Windows (`chrome.windows.create` / `window.open`), dan Pre-Flight CSP diagnostics berjalan penuh.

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
