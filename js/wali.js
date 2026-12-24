/* =====================================================================
 * wali.js — Portal wali kelas (tanpa login, lewat link ?s=KODE)
 * Simpan/Lewati bersifat optimistis: foto berikutnya tampil seketika,
 * penyimpanan berjalan di latar secara berurutan.
 * ===================================================================== */
(function () {
  'use strict';
  var C = window.CFS, ikon = C.ikon, esc = C.esc, $ = C.$, $$ = C.$$, el = C.el;

  var S = { s: '', pid: '', kelas: '', nama: '', sesi: null, siswa: [], siswaLain: [], mode: 'kelas', punya: {}, antrean: [], sisa: 0, saya: [],
    dilihat: 0, pilih: null, q: '', pending: 0, rantai: Promise.resolve(), selesai: {}, aksiSejakSegar: 0, segarTerakhir: 0, pilihSaya: null };
  var root, KUNCI;

  function mulai(s) {
    S.s = s; KUNCI = 'cfs_wali_' + s.slice(0, 12);
    root = $('#app'); root.className = 'wali';
    C.Gambar.konteks = function () { return { s: S.s }; };
    C.API.hangatkan('wali');
    var lama = C.simpanan.get(KUNCI, null);
    window.addEventListener('hashchange', tampil);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && S.pid) segarkan(); });
    setInterval(function () { if (!document.hidden && S.pid && Date.now() - S.segarTerakhir > 60000) segarkan(); }, 15000);
    if (lama && lama.pid && lama.kelas) {
      S.pid = lama.pid; S.nama = lama.nama; S.kelas = lama.kelas;
      layarMemuat();
      C.API.panggil('wali.data', { s: S.s, pid: S.pid, gambar: 2 }).then(terimaData, function (er) {
        if (er.code === 'LINK_INVALID') return layarTidakBerlaku();
        if (er.code === 'PENANDA') { S.pid = ''; return layarMasuk(); }
        layarGalat(er.message);
      });
    } else layarMasuk();
  }

  function terimaData(d) {
    Object.keys(d.gambar || {}).forEach(function (id) { if (d.gambar[id]) C.Gambar._simpan(C.Gambar.kunci(id, 'besar'), d.gambar[id]); });
    S.sesi = d.sesi; S.pid = d.pid; S.kelas = d.kelas; S.nama = d.nama; S.siswa = d.siswa; S.siswaLain = d.siswaLain || []; S.punya = d.punya || {}; S.saya = d.saya || [];
    S.antrean = d.antrean.filter(function (id) { return !S.selesai[id]; }); S.sisa = d.sisa; S.segarTerakhir = Date.now(); S.aksiSejakSegar = 0;
    C.simpanan.set(KUNCI, { pid: S.pid, kelas: S.kelas, nama: S.nama });
    tampil();
  }

  /* ---------- segarkan antrean di latar (foto yang ditandai wali lain hilang) */
  function segarkan() {
    S.segarTerakhir = Date.now(); S.aksiSejakSegar = 0;
    C.API.panggil('wali.data', { s: S.s, pid: S.pid }, { diam: true }).then(function (d) {
      var server = {}; d.antrean.forEach(function (id) { server[id] = 1; });
      var lokal = {}; S.antrean.forEach(function (id) { lokal[id] = 1; });
      var sekarang = S.antrean[0];
      S.antrean = S.antrean.filter(function (id) { return server[id]; }).concat(d.antrean.filter(function (id) { return !lokal[id] && !S.selesai[id]; }));
      S.sisa = d.sisa; S.siswa = d.siswa; S.siswaLain = d.siswaLain || [];
      if (!S.pending) { S.punya = d.punya || {}; S.saya = d.saya || []; }
      if (!location.hash) { if (S.antrean[0] !== sekarang) { if (sekarang) toastDalam('Foto tadi sudah ditandai wali kelas lain', 'info'); tampil(); } else perbaruiProgres(); }
    }, function (er) { if (er.code === 'LINK_INVALID') layarTidakBerlaku(); });
  }

  function tampil() {
    if (!S.pid || !S.sesi) return;
    var h = location.hash;
    if (h === '#saya') return layarSaya();
    if (h === '#belum') return layarBelum();
    if (h === '#kelas') return layarMasuk(true);
    if (!S.antrean.length) return layarSelesai();
    layarTandai();
  }

  /* =====================================================================
   * LAYAR: Masuk Sesi
   * ===================================================================== */
  function layarMasuk(ganti) {
    root.innerHTML = '<div class="wali-layar"><div class="merek">' + ikon('kamera') + 'Cek Foto Sebelah</div><div class="wali-isi" id="masuk-isi">' +
      '<div class="kartu-sesi"><div class="sk" style="width:52px;height:52px;border-radius:50%"></div><div class="sk" style="width:70%;height:26px"></div><div class="sk" style="width:50%;height:18px"></div></div></div></div>';
    C.Q('wali.buka', { s: S.s }).then(function (d) {
      S.sesi = S.sesi || d.sesi;
      var isi = $('#masuk-isi'); if (!isi) return;
      isi.innerHTML = '<div class="kartu-sesi"><div class="lingkar-ikon">' + ikon('toga', 'b') + '</div><h2>' + esc(d.sesi.sekolah) + '</h2><div style="font-size:16.5px">' + esc(d.sesi.nama) + '</div>' +
        (d.sesi.tanggalFoto ? '<div class="redup kecil">Tanggal foto: ' + esc(C.tgl(d.sesi.tanggalFoto)) + '</div>' : '') + '</div>' +
        '<div class="isian"><label for="pk">Pilih Kelas Anda</label><select class="inp" id="pk"><option value="">— pilih kelas —</option>' +
        d.kelas.map(function (k) { return '<option' + (k === S.kelas ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select></div>' +
        '<div class="isian"><label for="nw">Nama Wali Kelas</label><input class="inp" id="nw" placeholder="Contoh: Ibu Siti Aminah" autocomplete="name" maxlength="80" value="' + esc(S.nama) + '"></div>' +
        '<div class="petunjuk">' + ikon('info') + 'Pilihan ini akan diingat di HP Anda</div>' + (ganti ? '<button class="tautan" type="button" id="batal-ganti">← Kembali menandai</button>' : '');
      root.querySelector('.wali-layar').insertAdjacentHTML('beforeend', '<div class="kaki-lengket"><div class="dalam"><button class="tbl utama besar penuh" id="mulai" type="button">' + (ganti ? 'Simpan & Lanjut Menandai' : 'Mulai Menandai') + '</button></div></div>');
      $('#mulai').onclick = gabung;
      $('#nw').addEventListener('keydown', function (e) { if (e.key === 'Enter') gabung(); });
      var bg = $('#batal-ganti'); if (bg) bg.onclick = function () { history.back(); };
    }, function (er) { if (er.code === 'LINK_INVALID') layarTidakBerlaku(); else layarGalat(er.message); });
  }
  function gabung() {
    var kelas = $('#pk').value, nama = $('#nw').value.trim(), btn = $('#mulai');
    if (!kelas) { C.toast('Pilih kelas Anda dulu', 'peringatan'); $('#pk').focus(); return; }
    if (nama.length < 3) { C.toast('Tulis nama Anda (minimal 3 huruf)', 'peringatan'); $('#nw').focus(); return; }
    var pid = S.pid || C.acakId(20), gantiKelas = S.kelas && S.kelas !== kelas;
    C.sibuk(btn, true);
    C.T('wali.gabung', { s: S.s, pid: pid, kelas: kelas, nama: nama }, { lengkap: true, sesudah: [['wali.data', { s: S.s, pid: pid, gambar: 2 }]], tanpaTandai: true }).then(function (res) {
      var d = res.sesudah && res.sesudah[0];
      if (!d || !d.ok) throw new C.ApiError((d && d.error || {}).code, (d && d.error || {}).message || 'Gagal memuat data.');
      if (gantiKelas) S.dilihat = 0;
      S.pilih = null; S.q = '';
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      terimaData(d.data);
    }).catch(function (er) { C.sibuk(btn, false); if (er.code === 'LINK_INVALID') return layarTidakBerlaku(); C.toast(er.message, 'salah'); });
  }

  /* =====================================================================
   * LAYAR: Tandai Foto
   * ===================================================================== */
  function jumlahPunya() { return S.siswa.filter(function (x) { return S.punya[x.id]; }).length; }
  function layarTandai() {
    if (!$('#layar-tandai')) {
      root.innerHTML = '<div class="tandai" id="layar-tandai">' +
        '<div class="tandai-atas"><div class="baris"><button class="kelas" id="t-kelas" type="button"><span></span>' + ikon('bawah') + '</button>' +
        '<button class="tbl hantu ik" id="t-menu" type="button" aria-label="Menu">' + ikon('kebab', 'b') + '</button></div>' +
        '<div class="batang"><i id="t-batang"></i></div><div class="kecil" id="t-progres"></div></div>' +
        '<div class="panggung"><div class="bingkai" id="t-bingkai"><div class="sk" id="t-sk"></div><img id="t-img" alt="Foto siswa"><span class="chip" id="t-chip"></span>' +
        '<button class="zoom" id="t-zoom" type="button" aria-label="Perbesar foto">' + ikon('zoom') + '</button></div></div>' +
        '<div class="lembar"><div class="segmen" role="tablist"><button type="button" data-mode="kelas" id="t-mode-kelas"></button><button type="button" data-mode="semua">Semua kelas</button></div>' +
        '<div class="cari">' + ikon('cari') + '<input class="inp" id="t-cari" placeholder="Ketik nama siswa..." autocomplete="off" enterkeyhint="search"></div>' +
        '<div class="daftar-nama" id="t-daftar" role="listbox" aria-label="Daftar siswa"></div>' +
        '<button class="tautan" type="button" id="t-catat-btn">+ Tambah catatan</button><div class="catatan-lipat" id="t-catat"><input class="inp" id="t-catatan" placeholder="Contoh: mata tertutup, perlu foto ulang" maxlength="200"></div>' +
        '<div class="dua-tombol"><button class="tbl besar" id="t-lewati" type="button">Lewati</button><button class="tbl utama besar" id="t-simpan" type="button">Simpan</button></div></div></div>';
      $('#t-kelas').onclick = function () { location.hash = '#kelas'; };
      $('#t-menu').onclick = bukaMenu;
      $('#t-cari').addEventListener('input', function () { S.q = this.value; gambarDaftar(); $('#t-daftar').scrollTop = 0; });
      $('#t-daftar').addEventListener('click', function (e) {
        if (e.target.closest('[data-ke-semua]')) { gantiMode('semua'); return; }
        var b = e.target.closest('[data-id]'); if (!b) return; S.pilih = b.getAttribute('data-id'); gambarDaftar();
      });
      $$('.segmen [data-mode]').forEach(function (b) { b.onclick = function () { gantiMode(b.getAttribute('data-mode')); }; });
      $('#t-catat-btn').onclick = function () { $('#t-catat').classList.toggle('buka'); if ($('#t-catat').classList.contains('buka')) $('#t-catatan').focus(); };
      $('#t-lewati').onclick = lewati;
      $('#t-simpan').onclick = simpan;
      $('#t-zoom').onclick = function () { var src = $('#t-img').src; if (!src) return; var z = el('<div class="lapis-zoom"><img alt=""><button type="button" aria-label="Tutup">' + ikon('silang', 'b') + '</button></div>'); $('img', z).src = src; z.onclick = function () { z.remove(); }; document.body.appendChild(z); };
    }
    $('#t-kelas span').textContent = 'Kelas ' + S.kelas;
    $('#t-mode-kelas').textContent = 'Kelas ' + S.kelas;
    perbaruiProgres(); gambarFoto(); gambarDaftar();
  }
  function perbaruiProgres() {
    var b = $('#t-batang'); if (!b) return;
    var n = jumlahPunya(), t = S.siswa.length;
    b.style.width = (t ? Math.round(n / t * 100) : 0) + '%';
    $('#t-progres').textContent = n + ' dari ' + t + ' siswa sudah punya foto';
    $('#t-chip').textContent = (S.dilihat + 1) + ' / ' + (S.dilihat + S.antrean.length);
  }
  function gambarFoto() {
    var id = S.antrean[0], img = $('#t-img'), sk = $('#t-sk');
    if (!id) return;
    var d = C.Gambar.ada(id, 'besar');
    img.setAttribute('data-id', id);
    if (d) { img.src = d; img.classList.remove('pudar'); sk.hidden = true; }
    else {
      img.classList.add('pudar'); sk.hidden = false;
      C.Gambar.ambil([id], 'besar').then(function (o) {
        if (img.getAttribute('data-id') !== id) return;
        if (o[id]) { img.src = o[id]; img.classList.remove('pudar'); sk.hidden = true; }
        else { sk.hidden = true; img.removeAttribute('src'); toastDalam('Foto tidak bisa dimuat. Anda bisa Lewati.', 'salah'); }
      });
    }
    C.Gambar.ambil(S.antrean.slice(1, 5), 'besar');                     // ambil 4 foto berikutnya lebih dulu
    perbaruiProgres();
  }
  /* semua siswa sekolah: kelas sendiri dulu, lalu kelas lain (untuk membantu menandai) */
  function semuaSiswa() { return S.siswa.map(function (x) { return { id: x.id, nama: x.nama, nisn: x.nisn, kelas: S.kelas }; }).concat(S.siswaLain); }
  function cariSiswa(id) { return semuaSiswa().find(function (x) { return x.id === id; }); }
  function gantiMode(m) {
    S.mode = m;
    $$('.segmen [data-mode]').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-mode') === m); b.setAttribute('aria-selected', b.getAttribute('data-mode') === m); });
    $('#t-cari').placeholder = m === 'semua' ? 'Ketik nama siswa kelas mana pun...' : 'Ketik nama siswa...';
    gambarDaftar(); $('#t-daftar').scrollTop = 0;
  }
  function gambarDaftar() {
    var w = $('#t-daftar'); if (!w) return;
    $$('.segmen [data-mode]').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-mode') === S.mode); });
    var q = S.q.trim(), sumber = S.mode === 'semua' ? semuaSiswa() : semuaSiswa().slice(0, S.siswa.length);
    var daftar = sumber.filter(function (x) { return !q || C.cocok(x.nama, q) || x.nisn.indexOf(q) > -1 || (S.mode === 'semua' && C.cocok(x.kelas, q)); });
    if (S.mode === 'semua' && !q) daftar = daftar.slice(0, 200);
    if (!daftar.length) {
      w.innerHTML = '<div class="kosong" style="padding:18px">Tidak ada siswa bernama "' + esc(q) + '"' + (S.mode === 'kelas' ? ' di kelas ' + esc(S.kelas) + '.' + (S.siswaLain.length ? '<button class="tbl kecil" type="button" data-ke-semua>' + ikon('cari', 'k') + 'Cari di semua kelas</button>' : '') : '.') + '</div>';
      return;
    }
    var kelasLalu = '';
    w.innerHTML = daftar.map(function (x) {
      var n = S.punya[x.id] || 0, lain = x.kelas !== S.kelas, judul = '';
      if (S.mode === 'semua' && x.kelas !== kelasLalu) { kelasLalu = x.kelas; judul = '<div class="judul-kelas">Kelas ' + esc(x.kelas) + (lain ? '' : ' · kelas Anda') + '</div>'; }
      return judul + '<button type="button" role="option" class="nama-baris' + (S.pilih === x.id ? ' pilih' : '') + '" data-id="' + esc(x.id) + '" aria-selected="' + (S.pilih === x.id) + '"><span class="n"><b>' + esc(x.nama) + '</b><small>' + (lain ? 'Kelas ' + esc(x.kelas) + ' · ' : '') + 'NISN …' + esc(x.nisn.slice(-4)) + '</small></span>' +
        (n ? '<span class="pil">✓ sudah ada foto</span>' : '') + ikon('centangLingkar', 'cek') + '</button>';
    }).join('');
  }
  function bukaMenu(e) {
    e.stopPropagation();
    var ada = $('.menu-kebab'); if (ada) { ada.remove(); return; }
    var m = el('<div class="menu-kebab"><button type="button" data-h="#kelas">' + ikon('toga') + 'Ganti Kelas</button><button type="button" data-h="#saya">' + ikon('galeri') + 'Tanda Saya <span class="angka-pil" style="margin-left:auto">' + S.saya.length + '</span></button>' +
      '<button type="button" data-h="#belum">' + ikon('siswa') + 'Belum Ada Foto <span class="angka-pil merah" style="margin-left:auto">' + (S.siswa.length - jumlahPunya()) + '</span></button></div>');
    m.onclick = function (ev) { var b = ev.target.closest('[data-h]'); if (b) { m.remove(); location.hash = b.getAttribute('data-h'); } };
    $('#layar-tandai').appendChild(m);
    setTimeout(function () { document.addEventListener('click', function tutup() { m.remove(); document.removeEventListener('click', tutup); }); }, 0);
  }
  function toastDalam(pesan, jenis) {
    var w = $('#layar-tandai .panggung') || document.body, lama = $('.toast-dalam', w); if (lama) lama.remove();
    var t = el('<div class="toast-dalam ' + (jenis || 'info') + '">' + ikon(jenis === 'ok' ? 'centangLingkar' : jenis === 'salah' ? 'seru' : 'info') + '<span></span></div>');
    $('span', t).textContent = pesan; w.appendChild(t);
    setTimeout(function () { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 260); }, 3200);
  }

  /* ---------- tulis berurutan di latar */
  function tulis(action, payload, gagal) {
    S.pending++;
    S.rantai = S.rantai.then(function () {
      return C.T(action, Object.assign({ s: S.s, pid: S.pid }, payload), { diam: true, tanpaTandai: true });
    }).then(function () { S.pending--; }, function (er) { S.pending--; if (er.code === 'LINK_INVALID') return layarTidakBerlaku(); gagal(er); });
    if (++S.aksiSejakSegar >= 10) S.rantai.then(segarkan);
  }
  function majuKeBerikut(fotoId) {
    S.selesai[fotoId] = 1; S.antrean.shift(); S.dilihat++; S.pilih = null; S.q = '';
    var c = $('#t-cari'); if (c) c.value = '';
    var ct = $('#t-catatan'); if (ct) { ct.value = ''; $('#t-catat').classList.remove('buka'); }
    if (!S.antrean.length) return tampil();
    gambarFoto(); gambarDaftar(); var dn = $('#t-daftar'); if (dn) dn.scrollTop = 0;
  }
  function simpan() {
    var fotoId = S.antrean[0], siswaId = S.pilih;
    if (!fotoId) return;
    if (!siswaId) { toastDalam('Pilih nama siswa dulu, atau tekan Lewati', 'info'); return; }
    var x = cariSiswa(siswaId), catatan = ($('#t-catatan') || {}).value || '';
    var lanjut = function () {
      S.punya[siswaId] = (S.punya[siswaId] || 0) + 1;
      var tanda = { fotoId: fotoId, siswaId: siswaId, nama: x.nama, status: 'Ditandai', catatan: catatan };
      S.saya.unshift(tanda);
      majuKeBerikut(fotoId);
      if (x.kelas !== S.kelas) toastDalam('Ditandai untuk kelas ' + x.kelas + ' · terima kasih sudah membantu', 'ok');
      tulis('wali.tandai', { fotoId: fotoId, siswaId: siswaId, catatan: catatan }, function (er) {
        S.punya[siswaId] = Math.max(0, (S.punya[siswaId] || 1) - 1);
        S.saya = S.saya.filter(function (t) { return t !== tanda; });
        if (er.code === 'SUDAH_DITANDAI') { toastDalam('Foto ini baru saja ditandai wali kelas lain', 'info'); perbaruiProgres(); return; }
        delete S.selesai[fotoId]; S.antrean.unshift(fotoId); S.dilihat = Math.max(0, S.dilihat - 1);
        C.toast('Gagal menyimpan tanda: ' + er.message + ' Foto dikembalikan.', 'salah'); tampil();
      });
    };
    if (S.punya[siswaId]) {
      C.konfirmasi(x.nama + ' sudah punya ' + S.punya[siswaId] + ' foto. Tetap tandai?', { ya: 'Ya, Tandai' }).then(function (ya) { if (ya) lanjut(); });
    } else lanjut();
  }
  function lewati() {
    var fotoId = S.antrean[0]; if (!fotoId) return;
    majuKeBerikut(fotoId);
    tulis('wali.lewati', { fotoId: fotoId }, function (er) { if (er.code === 'JARINGAN') C.toast('Koneksi terputus. Foto yang dilewati mungkin muncul lagi.', 'peringatan'); });
  }

  /* =====================================================================
   * LAYAR: Tanda Saya
   * ===================================================================== */
  function layarSaya() {
    S.pilihSaya = null;
    root.innerHTML = '<div class="wali-layar"><div class="kepala-sub"><button class="kembali" type="button" id="kb" aria-label="Kembali">' + ikon('kembali', 'b') + '</button><h2>Tanda Saya</h2><span class="angka-pil">' + S.saya.length + '</span></div>' +
      (S.saya.length ? '<div class="grid-tanda" id="grid-saya">' + S.saya.map(function (t) {
        var kunci = t.status === 'Diganti Nama';
        return '<button class="ubin' + (kunci ? ' kunci' : '') + '" type="button" data-f="' + esc(t.fotoId) + '"><div class="gb"><img data-foto="' + esc(t.fotoId) + '" alt="">' + (kunci ? '<span class="gembok">' + ikon('gembok') + '</span>' : '') + '</div><div class="nm">' + (kunci ? 'Sudah diganti nama' : esc(t.nama)) + '</div></button>';
      }).join('') + '</div><div style="height:260px"></div>'
        : '<div class="kosong" style="margin-top:40px"><div class="lingkar">' + ikon('galeri', 'b') + '</div><b>Belum ada foto yang Anda tandai</b><button class="tbl utama" type="button" id="mulai-lagi">Mulai Menandai</button></div>') + '</div>';
    $('#kb').onclick = keTandai;
    var ml = $('#mulai-lagi'); if (ml) ml.onclick = keTandai;
    var g = $('#grid-saya'); if (!g) return;
    C.Gambar.pantau(g, 'kecil');
    g.onclick = function (e) {
      var b = e.target.closest('[data-f]'); if (!b) return;
      var t = S.saya.find(function (x) { return x.fotoId === b.getAttribute('data-f'); });
      if (t.status === 'Diganti Nama') { C.toast('Foto ini sudah diganti nama. Hubungi fotografer untuk mengubahnya.', 'info'); return; }
      $$('.ubin', g).forEach(function (u) { u.classList.toggle('pilih', u === b); });
      lembarUbah(t);
    };
  }
  function keTandai() { if (location.hash) history.replaceState(null, '', location.pathname + location.search); tampil(); }
  function lembarUbah(t) {
    var ada = $('.lembar-bawah'); if (ada) ada.remove();
    var pilihan = t.siswaId;
    var l = el('<div class="lembar-bawah"><div class="pegangan"></div><div class="info"><img alt=""><div><div class="redup kecil">Nama saat ini</div><div style="font-size:21px;font-weight:600" id="nm-ini"></div></div></div>' +
      '<div class="pilih-siswa"><div class="cari">' + ikon('cari') + '<input class="inp" id="ganti-cari" placeholder="Ganti nama siswa..." autocomplete="off"></div><div class="saran" hidden></div></div>' +
      '<div class="dua-tombol" style="grid-template-columns:1fr 1fr"><button class="tbl besar bahaya" type="button" id="btl">Batalkan Tanda</button><button class="tbl utama besar" type="button" id="smp">Simpan Perubahan</button></div></div>');
    $('#nm-ini', l).textContent = t.nama;
    var thumb = C.Gambar.ada(t.fotoId, 'kecil'); if (thumb) $('img', l).src = thumb;
    root.appendChild(l);
    var inp = $('#ganti-cari', l), saran = $('.saran', l);
    var gambarSaran = function () {
      var q = inp.value.trim(), d = semuaSiswa().filter(function (x) { return !q || C.cocok(x.nama, q) || x.nisn.indexOf(q) > -1; }).slice(0, 40);
      saran.hidden = false; saran.style.top = 'auto'; saran.style.bottom = 'calc(100% + 4px)';
      saran.innerHTML = d.length ? d.map(function (x) { return '<button type="button" data-id="' + esc(x.id) + '"' + (x.id === pilihan ? ' class="aktif"' : '') + '><span>' + esc(x.nama) + '</span><small class="redup">' + esc(x.kelas) + ' · …' + esc(x.nisn.slice(-4)) + '</small></button>'; }).join('') : '<div class="kosong" style="padding:14px">Tidak ditemukan</div>';
    };
    inp.addEventListener('focus', gambarSaran); inp.addEventListener('input', gambarSaran);
    saran.onclick = function (e) { var b = e.target.closest('[data-id]'); if (!b) return; pilihan = b.getAttribute('data-id'); var x = cariSiswa(pilihan); inp.value = x.nama; saran.hidden = true; };
    $('#smp', l).onclick = function () {
      if (pilihan === t.siswaId) { l.remove(); return; }
      var btn = this, x = cariSiswa(pilihan); C.sibuk(btn, true);
      C.T('wali.ubah', { s: S.s, pid: S.pid, fotoId: t.fotoId, siswaId: pilihan }, { tanpaTandai: true }).then(function () {
        S.punya[t.siswaId] = Math.max(0, (S.punya[t.siswaId] || 1) - 1); S.punya[pilihan] = (S.punya[pilihan] || 0) + 1;
        t.siswaId = pilihan; t.nama = x.nama; l.remove(); C.toast('Nama diganti menjadi ' + x.nama, 'ok'); layarSaya();
      }, function (er) { C.sibuk(btn, false); C.toast(er.message, 'salah'); });
    };
    $('#btl', l).onclick = function () {
      var btn = this; C.sibuk(btn, true);
      C.T('wali.batal', { s: S.s, pid: S.pid, fotoId: t.fotoId }, { tanpaTandai: true }).then(function () {
        S.punya[t.siswaId] = Math.max(0, (S.punya[t.siswaId] || 1) - 1);
        S.saya = S.saya.filter(function (x) { return x !== t; });
        delete S.selesai[t.fotoId]; S.antrean.unshift(t.fotoId);
        l.remove(); C.toast('Tanda dibatalkan. Foto kembali ke antrean.', 'ok'); layarSaya();
      }, function (er) { C.sibuk(btn, false); C.toast(er.message, 'salah'); });
    };
    setTimeout(function () { document.addEventListener('click', function luar(e) { if (!l.isConnected) return document.removeEventListener('click', luar); if (!l.contains(e.target) && !e.target.closest('.ubin')) { l.remove(); $$('.ubin.pilih').forEach(function (u) { u.classList.remove('pilih'); }); document.removeEventListener('click', luar); } }); }, 0);
  }

  /* =====================================================================
   * LAYAR: Belum Ada Foto, Selesai, Tidak Berlaku
   * ===================================================================== */
  function layarBelum() {
    var d = S.siswa.filter(function (x) { return !S.punya[x.id]; });
    root.innerHTML = '<div class="wali-layar"><div class="kepala-sub"><button class="kembali" type="button" id="kb" aria-label="Kembali">' + ikon('kembali', 'b') + '</button><h2>Belum Ada Foto</h2><span class="angka-pil merah">' + d.length + '</span></div>' +
      '<div style="padding:16px 16px 4px" class="redup">Siswa kelas ' + esc(S.kelas) + ' yang belum ditandai di foto mana pun</div>' +
      (d.length ? '<div class="daftar-polos">' + d.map(function (x) { return '<div class="siswa-baris"><span class="inisial">' + esc(C.inisial(x.nama)) + '</span><div><b>' + esc(x.nama) + '</b><small>NISN ' + esc(x.nisn) + '</small></div></div>'; }).join('') + '</div>'
        : '<div class="kosong" style="margin-top:30px"><div class="lingkar" style="background:var(--hijau-muda);color:var(--hijau)">' + ikon('centang', 'b') + '</div><b>Semua siswa kelas ' + esc(S.kelas) + ' sudah punya foto 🎉</b></div>') +
      '<div style="height:100px"></div><div class="kaki-lengket"><div class="dalam"><button class="tbl besar penuh" type="button" id="kb2">Kembali Menandai</button></div></div></div>';
    $('#kb').onclick = keTandai; $('#kb2').onclick = keTandai;
  }
  function layarSelesai() {
    var belum = S.siswa.length - jumlahPunya();
    root.innerHTML = '<div class="status-layar"><div class="kartu-status"><div class="lingkar-besar" style="background:var(--hijau-muda);color:var(--hijau)">' + ikon('centang', 'xl') + '</div><div class="redup">Selesai</div>' +
      '<h2>Semua foto sudah Anda periksa 🎉</h2><div class="redup" style="font-size:16px;margin-bottom:14px">' + (belum ? belum + ' siswa kelas ' + esc(S.kelas) + ' belum punya foto' : 'Semua siswa kelas ' + esc(S.kelas) + ' sudah punya foto') + '</div>' +
      '<button class="tbl utama besar" type="button" data-h="#belum">Lihat Daftar</button><button class="tbl besar" type="button" data-h="#saya">Tanda Saya</button>' +
      '<button class="tautan" type="button" id="cek-baru" style="justify-self:center;margin-top:6px">' + ikon('ulang', 'k') + ' Periksa foto baru</button></div></div>';
    root.onclick = function (e) { var b = e.target.closest('[data-h]'); if (b) location.hash = b.getAttribute('data-h'); };
    $('#cek-baru').onclick = function () { var b = this; C.sibuk(b, true); S.rantai.then(function () { return C.API.panggil('wali.data', { s: S.s, pid: S.pid }); }).then(function (d) { root.onclick = null; terimaData(d); if (!S.antrean.length) C.toast('Belum ada foto baru untuk diperiksa', 'info'); }, function (er) { C.sibuk(b, false); C.toast(er.message, 'salah'); }); };
  }
  function layarTidakBerlaku() {
    C.simpanan.del(KUNCI);
    root.innerHTML = '<div class="status-layar"><div class="merek" style="padding:8px 0 0">' + ikon('kamera') + 'Cek Foto Sebelah</div><div class="kartu-status"><div class="lingkar-besar" style="background:var(--abu-pil);color:var(--teks-2)">' + ikon('putus', 'xl') + '</div>' +
      '<div class="redup">Link Tidak Berlaku</div><h2>Link sudah tidak berlaku</h2><div class="redup" style="font-size:16px">Hubungi fotografer untuk mendapatkan link baru</div></div></div>';
  }
  function layarMemuat() {
    root.innerHTML = '<div class="tandai"><div class="tandai-atas"><div class="sk" style="width:120px;height:26px"></div><div class="sk" style="height:5px"></div><div class="sk" style="width:200px;height:14px"></div></div>' +
      '<div class="panggung"><div class="bingkai"><div class="sk"></div></div></div><div class="lembar"><div class="sk" style="height:48px"></div><div class="sk" style="height:150px"></div><div class="sk" style="height:52px"></div></div></div>';
  }
  function layarGalat(pesan) {
    root.innerHTML = '<div class="status-layar"><div class="kartu-status"><div class="lingkar-besar" style="background:var(--merah-muda);color:var(--merah)">' + ikon('seru', 'xl') + '</div><h2>Tidak dapat memuat</h2><div class="redup"></div>' +
      '<button class="tbl utama besar" type="button" onclick="location.reload()">Coba Lagi</button></div></div>';
    $('.kartu-status .redup').textContent = pesan;
  }

  window.CFS.Wali = { mulai: mulai };
})();
