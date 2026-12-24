# Panduan Instalasi — Cek Foto Sebelah v1.2.0

Aplikasi untuk fotografer sekolah: guru atau siapa pun yang mengenal siswa menandai nama siswa pada foto yang tersimpan di Google Drive, lalu fotografer mendapat rekap di Google Sheets dan nama file foto diganti otomatis.

Aplikasi terdiri dari dua bagian:

| Bagian | Isi | Dipasang di |
|---|---|---|
| **Backend** | 11 berkas (`appsscript.json` + 10 berkas `.gs`) | Google Apps Script, di akun Google pemilik folder foto |
| **Frontend** | `cek-foto-sebelah-frontend.zip` (`index.html`, `css/`, `js/`) | GitHub Pages (gratis) |

Perkiraan waktu: 40–50 menit untuk pemasangan pertama.

> **Penting:** pasang backend dengan **akun Google yang sama** dengan pemilik folder foto di Drive. Aplikasi membaca dan mengganti nama foto memakai izin akun ini, sehingga folder foto **tidak perlu** dibagikan ke publik.

---

## A. Backend (Google Apps Script)

1. Buka <https://script.google.com/home/projects/create>. Ganti judul proyek menjadi **Cek Foto Sebelah Backend**.
2. **⚙ Setelan proyek** → centang **Tampilkan file manifes "appsscript.json" di editor**.
3. Tempel 11 berkas dengan urutan ini (urutan sebenarnya bebas):
   - `appsscript.json`: berkas ini sudah ada, cukup ganti seluruh isinya.
   - `Config.gs`: ganti nama `Kode.gs` bawaan menjadi `Config`, lalu ganti isinya.
   - `Core.gs`, `Auth.gs`, `Admin.gs`, `Penanda.gs`, `Foto.gs`, `Rename.gs`, `Rekap.gs`, `Migrasi.gs`, `Sistem.gs`: masing-masing lewat **+** → **Skrip**, beri nama tanpa `.gs`, lalu tempel isinya. Simpan dengan **Ctrl+S**.
4. Buka `Sistem.gs`, pilih fungsi **setupAppEnvironment**, lalu klik **▷ Jalankan**. Izinkan akses (Tinjau izin → pilih akun → Lanjutan → Buka … (tidak aman) → Izinkan).
5. Di **Log eksekusi** muncul:
   ```
   🔐 AKUN ADMIN DIBUAT (catat sekarang — hanya tampil sekali)
      Username : admin
      Password : XXXXXXXXXXXXXX
   ```
   **Catat password ini.** Password hanya tampil sekali. Bila hilang, jalankan fungsi `resetAksesAdmin`.
6. **Deploy** → **Deployment baru** → jenis **Aplikasi web**:
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
   
   Klik **Deploy**, lalu salin **URL Aplikasi web** yang berakhiran `/exec`.
7. Uji dengan membuka URL `/exec` di browser. Berhasil bila tampil teks yang diawali `{"success":true`.

Yang dibuat otomatis oleh `setupAppEnvironment`:

- folder **📁 Cek Foto Sebelah** di Drive,
- spreadsheet **🗃️ Database — Cek Foto Sebelah** dengan tab `Sekolah`, `Siswa`, `Sesi`, `Foto`, `Penanda`, `Log`, dan `AppConfig`,
- akun admin, kunci sesi, dan pemicu tiap 10 menit yang memanaskan cache dan **menyiapkan foto sesi aktif lebih dulu**.

---

## B. Frontend (GitHub Pages)

1. Ekstrak `cek-foto-sebelah-frontend.zip`. Folder hasil ekstraksi **langsung** berisi `index.html`, `css/`, dan `js/`.
   **Folder inilah yang dijalankan `git init`.** Jangan masuk lebih dalam, dan jangan naik satu tingkat.
2. Buka `js/config.js` dengan Notepad, lalu ganti alamatnya dengan URL `/exec` dari langkah A6:
   ```js
   window.APP_CONFIG = {
     GAS_URL: 'https://script.google.com/macros/s/AKfycb.../exec'
   };
   ```
3. Buat repository **Public** baru di <https://github.com/new> (misalnya `cek-foto-sebelah`). Jangan centang README.
4. Buka PowerShell di folder frontend (klik kolom alamat File Explorer, ketik `powershell`, tekan Enter). Pastikan perintah `dir` menampilkan `index.html` di daftar teratas, lalu jalankan satu per satu:
   ```bash
   git init
   git add .
   git commit -m "Cek Foto Sebelah v1.1.0"
   git branch -M main
   git remote add origin https://github.com/USERNAME/cek-foto-sebelah.git
   git push -u origin main
   ```
   Bila diminta password, gunakan **Personal Access Token** (<https://github.com/settings/tokens>, centang `repo`), bukan password akun GitHub.
5. Di repository: **Settings** → **Pages** → Source **Deploy from a branch**, Branch **main**, folder **/ (root)** → **Save**. Tunggu 1–2 menit sampai muncul *Your site is live at …*. Centang **Enforce HTTPS**.

Alamat aplikasi akan berbentuk `https://USERNAME.github.io/cek-foto-sebelah/`.

- **Panel admin**: buka alamat itu, lalu masuk dengan username `admin` dan password dari langkah A5.
- **Link penandaan**: dibuat otomatis per sesi, bentuknya `https://USERNAME.github.io/cek-foto-sebelah/?s=KODE`.

Setiap kali ada perubahan berkas frontend, jalankan `git add .` → `git commit -m "…"` → `git push`.

---

## Peran pengguna

| | **Admin (Fotografer)** | **Penanda (siapa pun yang punya link)** |
|---|---|---|
| Masuk | Username + password | Buka link sesi, tanpa login, tanpa nama, tanpa pilih kelas |
| Cakupan | Semua sekolah & sesi | Satu sesi, selama link berlaku |
| Data siswa yang terlihat | Lengkap | Nama, kelas, 4 digit akhir NISN |
| Menandai | Foto mana pun | Foto yang belum ditandai, siswa kelas mana pun |
| Ubah / batalkan tanda | Tanda siapa pun | Hanya dari HP sendiri, sebelum nama file diganti |
| Kelola sekolah, siswa, sesi, rekap, ganti nama file | ✅ | ❌ |

Wali kelas, guru lain, atau operator sekolah semuanya termasuk **Penanda**. Tanda mereka tercatat sebagai *Lewat link*.

## C. Pertama kali masuk

1. **Pengaturan → Ganti Password.** Ganti password awal. Username juga boleh diganti.
2. **Sekolah → Tambah Sekolah.**
3. **Siswa → Impor Data.** Salin kolom NISN, Nama, Kelas (dan Wali Kelas bila ada) dari Excel, lalu tempel. Baris bermasalah ditandai merah dan tidak ikut disimpan. NISN berawalan 0 tetap utuh. Impor ulang tidak membuat data dobel.
4. **Sesi Foto → Sesi Baru.**
   - Unggah semua foto satu sekolah ke satu folder Drive.
   - Tempel link folder, lalu klik **Cek Folder** → **Simpan & Buat Link**.
5. **Salin Link** di halaman detail sesi, lalu bagikan, misalnya ke grup WhatsApp guru.

## D. Alur sehari-hari

| Siapa | Langkah |
|---|---|
| Penanda (HP, siapa pun yang punya link) | Buka link → langsung tampil satu foto besar → ketik/pilih nama siswa dari **semua kelas** (satu daftar abjad, tiap nama berketerangan kelas) → **Simpan**. Tidak perlu login, memilih kelas, atau mengisi nama. Foto yang tidak dikenali cukup di-**Lewati**. Foto yang sudah ditandai hilang otomatis dari layar orang lain. Menu **⋮** berisi *Tanda Saya* (ubah/batalkan tanda dari HP ini) dan *Belum Ada Foto*. |
| Fotografer | **Detail Sesi**: pantau progres per kelas. **Periksa Foto**: perbaiki tanda dan tandai foto *Dilewati Semua*. **Ganti Nama File**: file Drive menjadi `{Kelas}_{Nama}_{NISN}.jpg`, dan foto kedua milik siswa yang sama diberi akhiran `_2`. **Rekap → Buka di Google Sheets**: tabel lengkap di tab `Rekap`. |

Catatan pemakaian:

- Pola nama file bisa diubah di **Pengaturan → Format Nama File**.
- **Kembalikan Nama Asli** di detail sesi mengembalikan semua file ke nama semula.
- Foto yang ditambahkan ke folder belakangan: klik **Pindai Ulang Folder**. Foto lama tidak akan dobel.
- Link berhenti bekerja setelah tanggal **Berlaku Sampai**. Gunakan **Perpanjang**, **Nonaktifkan**, atau **Buat Link Baru** (link lama langsung mati).

## D2. Kartu QR (opsional, agar penandaan hampir otomatis)

1. **Siswa → Kartu QR**: pilih sekolah, kelas, dan ukuran (8 kartu per A4, atau 4 kartu per A4 dengan QR lebih besar) → **Cetak Kartu**, lalu gunting. Isi QR adalah NISN siswa (`CFS:0012345678`).
   - Ingin mendesain kartu sendiri (Canva, Photoshop, CorelDRAW)? Tekan **Unduh PNG**: satu file ZIP berisi PNG QR ±1000 px per siswa, nama file = nama siswa (mis. `Ahmad Fauzi.png`). Bila memilih *Semua kelas*, file dikelompokkan per folder kelas; nama kembar diberi akhiran NISN. Pilih **Isi file PNG**: *QR saja* atau *QR + nama, kelas, NISN*.
   - Saat mendesain ulang, jangan mengubah bentuk/warna QR, sisakan tepi putih di sekelilingnya, dan cetak QR minimal 4 cm.
2. Saat memotret: **potret kartu siswa dari dekat** (QR kira-kira sepertiga foto, tidak silau), lalu potret siswanya. Ulangi untuk siswa berikutnya. Foto harus berurutan sesuai nama file kamera (`IMG_0001`, `IMG_0002`, …).
3. Unggah ke folder Drive seperti biasa, buat sesi, lalu di **Detail Sesi** klik **Pindai Kartu QR** → pilih cara memotret → **Mulai Pindai**.
4. Periksa daftar hasil. Foto kartu ditandai *Kartu*, foto-foto sesudahnya ditandai dengan nama di kartu sampai kartu berikutnya. Hilangkan centang pada yang keliru, lalu **Terapkan**.

Catatan:
- Pembacaan berjalan di browser laptop/HP admin. Tidak ada yang berubah sebelum **Terapkan**.
- Hanya foto yang masih *Belum Ditandai* yang diubah. Tanda dari penanda atau admin tidak tertimpa, jadi pindai bisa diulang kapan saja.
- Foto kartu tidak dihitung sebagai foto siswa, tidak masuk antrean penanda, rekap, maupun ganti nama. Di **Periksa Foto** pilih status **Foto Kartu QR** untuk melihatnya; bila keliru, tandai sebagai siswa atau batalkan.
- Bila satu kartu terlewat terbaca, foto siswa berikutnya akan ikut nama siswa sebelumnya. Peringatan kuning *"foto ke-7 setelah kartu, periksa"* membantu menemukannya. Centang **Pindai teliti** untuk membaca ulang foto yang QR-nya belum terbaca dengan gambar lebih besar.
- Kartu dengan NISN yang tidak ada di data siswa ditandai merah dan foto sesudahnya tidak ditandai.
- Penanda lewat link tetap bisa melengkapi foto yang belum ditandai.

## E. Impor dari database lama (opsional)

Gunakan **Pengaturan → Impor dari Database Lama** bila Anda punya spreadsheet database Cek Foto Sebelah lain, misalnya cadangan atau versi sebelumnya:

1. Tempel link spreadsheet sumber. Spreadsheet sumber hanya **dibaca**, tidak pernah diubah.
2. Klik **Pindai (Dry-run)**. Akan tampil tabel berapa data yang akan *ditambah / diperbarui / dilewati*, tanpa menulis apa pun.
3. Klik **Jalankan Impor**. Impor aman diulang: data dengan ID yang sama tidak dobel.
4. Pindah versi: jalankan impor sekali lagi tepat sebelum pindah (*delta sync*), agar tanda yang baru masuk di versi lama ikut terbawa. Foto yang masih *Belum* di aplikasi baru diperbarui dengan tanda dari sumber.

Spreadsheet sumber harus milik akun Google yang sama agar ID file foto tetap terbaca.

## F. Keamanan & data

- **Rahasia** (hash password admin, kunci sesi, ID spreadsheet) disimpan di **Script Properties** (Apps Script → ⚙ Setelan proyek → Properti skrip), bukan di kode, Sheets, atau GitHub. Satu-satunya isi `js/config.js` adalah URL `/exec`, yang bukan rahasia.
- **Password admin** disimpan sebagai hash + salt. Lima kali salah berturut-turut mengunci login selama 15 menit. Mengganti password mengeluarkan semua perangkat lain.
- **Link penandaan** memakai kode acak 24 karakter dan berlaku sampai tanggal yang Anda tentukan. Siapa pun yang memegang link bisa melihat foto dan daftar nama siswa (nama, kelas, 4 digit akhir NISN) lalu menandai, tanpa login dan tanpa dicatat namanya. Tanda tercatat sebagai *Lewat link*. Bila link tersebar ke orang yang salah, klik **Buat Link Baru**.
- Jangan menambah editor proyek Apps Script sembarangan: siapa pun yang bisa mengedit proyek bisa melihat Script Properties.

## G. Kecepatan

- Data dibaca dari cache dua lapis, sehingga kembali ke menu yang pernah dibuka tampil kurang dari 0,1 detik tanpa menunggu server.
- Login langsung memuat beranda dalam satu panggilan.
- **Foto tanpa menunggu:** server menyiapkan pratinjau foto sesi aktif lebih dulu (setelah sesi dibuat dan tiap 10 menit). HP penanda menampilkan versi kecil dulu lalu berganti tajam, mengambil 8 foto berikutnya lebih dulu, dan menyimpan foto yang pernah tampil (±700 foto, otomatis dihapus setelah 7 hari). Membuka ulang link di HP yang sama tampil seketika.
- **Edit langsung di Google Sheets** baru terbaca setelah paling lama 1 jam, atau segera setelah Anda klik **Pengaturan → Segarkan Data dari Sheets**.
- **Kuota akun Google gratis:** pemicu tiap 10 menit memakai sebagian kuota harian (±90 menit waktu pemicu per hari; menyiapkan foto memakai lebih banyak saat ada sesi baru). Bila perlu, matikan dengan menambah Script Property `KEEP_WARM` = `off`.

## H. Jika ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| "Konfigurasi belum lengkap" | `js/config.js` masih berisi alamat contoh. Isi URL `/exec`, lalu push ulang. |
| "Server membalas tidak valid" | URL harus berakhiran `/exec` dan akses deployment harus **Siapa saja**. |
| Error "… is not defined" saat Jalankan | Ada berkas `.gs` yang belum ditempel atau belum disimpan. |
| Foto tidak muncul | Folder harus di Drive akun pemilik proyek. Foto yang baru diunggah perlu beberapa menit sampai pratinjau Drive siap. |
| "Folder tidak bisa dibaca" | Tempel link **folder** (berisi `/folders/`) milik akun pemilik aplikasi. |
| Ganti Nama File gagal | Lihat alasan di jendela Ganti Nama. Biasanya foto milik akun Google lain atau folder hanya dibagikan sebagai Pelihat. Salin/pindahkan foto ke Drive akun pemilik aplikasi, atau bagikan sebagai **Editor**, lalu **Coba Lagi**. |
| Kode backend diubah tetapi tidak berefek | **Deploy → Kelola deployment → ✏ → Versi: Versi baru → Deploy**. URL tetap sama. |
| Pindai Kartu QR tidak membaca kartu | Potret kartu lebih dekat, tidak silau, tidak buram. Untuk kartu yang dipegang siswa, cetak 4 kartu per A4 dan centang **Pindai teliti**. |
| Lupa password admin | Jalankan `resetAksesAdmin` di Apps Script. |
| Situs GitHub 404 | `index.html` harus berada di root repository. Ulangi push dari folder hasil ekstraksi ZIP. |

## Batasan v1.0

- Satu foto berisi satu siswa (foto bersama belum didukung).
- Tidak ada notifikasi otomatis: link dikirim manual.
- Rekap disediakan di Google Sheets (bukan Excel atau PDF).
- Sesi login admin berlaku 12 jam dan diperpanjang otomatis selama aplikasi dipakai.

## Memperbarui dari v1.0 ke v1.1

1. Apps Script: hapus berkas `Wali.gs`, buat berkas baru `Penanda` dan tempel isi `Penanda.gs`. Ganti juga isi `Config.gs`, `Core.gs`, `Admin.gs`, `Foto.gs`, dan `Sistem.gs`.
2. **Deploy → Kelola deployment → ✏ → Versi baru → Deploy** (URL `/exec` tetap sama).
3. Jalankan `setupAppEnvironment` sekali lagi. Aman: data dan password tidak berubah.
4. Frontend: hapus `js/wali.js`, salin semua berkas dari ZIP baru, lalu `git add .` → `git commit -m "v1.1.0"` → `git push`.
5. Link sesi lama tetap berlaku.

## Memperbarui dari v1.1 ke v1.2 (Kartu QR)

1. Apps Script: ganti isi `Config.gs`, `Admin.gs`, `Penanda.gs`, dan `Foto.gs`.
2. **Deploy → Kelola deployment → ✏ → Versi baru → Deploy** (URL `/exec` tetap sama).
3. Frontend: salin semua berkas dari ZIP baru (termasuk folder baru `js/lib/`) **kecuali `js/config.js`** agar URL `/exec` Anda tidak tertimpa, lalu `git add .` → `git commit -m "v1.2.0"` → `git push`.
4. Data dan link sesi tidak berubah. Tidak perlu menjalankan `setupAppEnvironment` lagi.
