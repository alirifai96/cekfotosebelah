# Cek Foto Sebelah — Frontend

Frontend statis (HTML/CSS/JS murni) untuk GitHub Pages. Backend: Google Apps Script (REST API).

- `index.html`: panel admin (`/`) dan halaman penandaan lewat link (`/?s=KODE`)
- `js/config.js`: **satu-satunya** yang perlu diisi, yaitu URL Web App `/exec`
- `js/inti.js`: klien API, cache, dan alat tampilan
- `js/penanda.js`: halaman Penanda (siapa pun yang punya link)
- `js/admin.js`: panel fotografer

Panduan lengkap ada di `PANDUAN-INSTALASI.md`.
