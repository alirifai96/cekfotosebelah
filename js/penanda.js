/* =====================================================================
 * penanda.js — Peran PENANDA (lewat link ?s=KODE). Siapa pun yang punya
 * link bisa menandai: tanpa login, tanpa pilih kelas, tanpa isi nama.
 * Simpan/Lewati bersifat optimistis: foto berikutnya tampil seketika,
 * penyimpanan berjalan di latar secara berurutan.
 * ===================================================================== */
(function () {
  'use strict';
  var C = window.CFS, ikon = C.ikon, esc = C.esc, $ = C.$, $$ = C.$$, el = C.el;
  var MAKS_DAFTAR = 120;

  var S = { s: '', pid: '', sesi: null, siswa: [], punya: {}, antrean: [], sisa: 0, saya: [],
    dilihat: 0, pilih: null, q: '', pending: 0, rantai: Promise.resolve(), selesai: {}, aksiSejakSegar: 0, segarTerakhir: 0 };
  var root, KUNCI;

  function mulai(s) {
    S.s = s; KUNCI = 'cfs_penanda_' + s.slice(0, 12);
    root = $('#app'); root.className = 'penanda';
    C.Gambar.konteks = function () { return { s: S.s }; };
    window.addEventListener('hashchange', tampil);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && S.sesi) segarkan(); });
    setInterval(function () { if (!document.hidden && S.sesi && Date.now() - S.segarTerakhir > 60000) segarkan(); }, 15000);
    layarMemuat();
    var lama = C.simpanan.get(KUNCI, null);
    var cuplikan = C.simpanan.get(KUNCI + '_data', null);
    if (lama && lama.pid && cuplikan && cuplikan.pid === lama.pid) {
      terimaData(cuplikan);                                    // tampil seketika dari data terakhir di HP, lalu disegarkan di latar
      segarkan();
    } else if (lama && lama.pid) {
      S.pid = lama.pid;
      C.API.panggil('penanda.data', { s: S.s, pid: S.pid, gambar: 2 }).then(terimaData, function (er) {
        if (er.code === 'PENANDA') return gabung();
        tanganiGalat(er);
      });
    } else gabung();
  }

  /* kode acak perangkat → "Tanda Saya" & foto yang dilewati tetap per HP */
  function gabung() {
    S.pid = C.acakId(20);
    C.T('penanda.gabung', { s: S.s, pid: S.pid }, { lengkap: true, sesudah: [['penanda.data', { s: S.s, pid: S.pid, gambar: 2 }]], tanpaTandai: true }).then(function (res) {
      var d = res.sesudah && res.sesudah[0];
      if (!d || !d.ok) throw new C.ApiError((d && d.error || {}).code, (d && d.error || {}).message || 'Gagal memuat data.');
      terimaData(d.data);
    }).catch(tanganiGalat);
  }
  function tanganiGalat(er) { if (er.code === 'LINK_INVALID') layarTidakBerlaku(); else layarGalat(er.message); }

  function terimaData(d) {
    Object.keys(d.gambar || {}).forEach(function (id) { if (d.gambar[id]) C.Gambar._simpan(C.Gambar.kunci(id, 'besar'), d.gambar[id]); });
    S.sesi = d.sesi; S.pid = d.pid; S.siswa = d.siswa; S.punya = d.punya || {}; S.saya = d.saya || [];
    S.antrean = d.antrean.filter(function (id) { return !S.selesai[id]; }); S.sisa = d.sisa; S.segarTerakhir = Date.now(); S.aksiSejakSegar = 0;
    C.simpanan.set(KUNCI, { pid: S.pid });
    simpanCuplikan();
    tampil();
  }

  var simpanCuplikan = C.debounce(function () {
    C.simpanan.set(KUNCI + '_data', { sesi: S.sesi, pid: S.pid, siswa: S.siswa, punya: S.punya, saya: S.saya.slice(0, 200), antrean: S.antrean, sisa: S.sisa });
  }, 800);

  /* segarkan antrean di latar (foto yang sudah ditandai orang lain hilang) */
  function segarkan() {
    S.segarTerakhir = Date.now(); S.aksiSejakSegar = 0;
    C.API.panggil('penanda.data', { s: S.s, pid: S.pid }, { diam: true }).then(function (d) {
      var server = {}; d.antrean.forEach(function (id) { server[id] = 1; });
      var lokal = {}; S.antrean.forEach(function (id) { lokal[id] = 1; });
      var sekarang = S.antrean[0];
      S.antrean = S.antrean.filter(function (id) { return server[id]; }).concat(d.antrean.filter(function (id) { return !lokal[id] && !S.selesai[id]; }));
      S.siswa = d.siswa;
      if (!S.pending) { S.sisa = d.sisa; S.punya = d.punya || {}; S.saya = d.saya || []; }
      simpanCuplikan();
      if (!location.hash) { if (S.antrean[0] !== sekarang) { if (sekarang) toastDalam('Foto tadi sudah ditandai orang lain', 'info'); tampil(); } else perbaruiProgres(); }
    }, function (er) { if (er.code === 'LINK_INVALID') layarTidakBerlaku(); else if (er.code === 'PENANDA') gabung(); });
  }

  function tampil() {
    if (!S.sesi) return;
    root.onclick = null;
    var h = location.hash;
    if (h === '#saya') return layarSaya();
    if (h === '#belum') return layarBelum();
    if (!S.antrean.length) return layarSelesai();
    layarTandai();
  }
  function keTandai() { if (location.hash) history.replaceState(null, '', location.pathname + location.search); tampil(); }
  function jumlahPunya() { return S.siswa.filter(function (x) { return S.punya[x.id]; }).length; }
  function cariSiswa(id) { return S.siswa.find(function (x) { return x.id === id; }); }
  function saring(q) { q = (q || '').trim(); return S.siswa.filter(function (x) { return !q || C.cocok(x.nama, q) || x.nisn.indexOf(q) > -1 || C.cocok(x.kelas, q); }); }

  /* =====================================================================
   * LAYAR: Tandai Foto
   * ===================================================================== */
  function layarTandai() {
    if (!$('#layar-tandai')) {
      root.innerHTML = '<div class="tandai" id="layar-tandai">' +
        '<div class="tandai-atas"><div class="baris"><div class="judul-sesi"><b id="t-sekolah"></b><small id="t-sesi"></small></div>' +
        '<button class="tbl hantu ik" id="t-menu" type="button" aria-label="Menu">' + ikon('kebab', 'b') + '</button></div>' +
        '<div class="batang"><i id="t-batang"></i></div><div class="kecil" id="t-progres"></div></div>' +
        '<div class="panggung"><div class="bingkai" id="t-bingkai"><div class="sk" id="t-sk"></div><img id="t-img" alt="Foto siswa"><span class="chip" id="t-chip"></span>' +
        '<button class="zoom" id="t-zoom" type="button" aria-label="Perbesar foto">' + ikon('zoom') + '</button></div></div>' +
        '<div class="lembar"><div class="cari">' + ikon('cari') + '<input class="inp" id="t-cari" placeholder="Ketik nama siswa..." autocomplete="off" enterkeyhint="search"></div>' +
        '<div class="daftar-nama" id="t-daftar" role="listbox" aria-label="Daftar siswa"></div>' +
        '<button class="tautan" type="button" id="t-catat-btn">+ Tambah catatan</button><div class="catatan-lipat" id="t-catat"><input class="inp" id="t-catatan" placeholder="Contoh: mata tertutup, perlu foto ulang" maxlength="200"></div>' +
        '<div class="dua-tombol"><button class="tbl besar" id="t-lewati" type="button">Lewati</button><button class="tbl utama besar" id="t-simpan" type="button">Simpan</button></div></div></div>';
      $('#t-menu').onclick = bukaMenu;
      $('#t-cari').addEventListener('input', function () { S.q = this.value; gambarDaftar(); $('#t-daftar').scrollTop = 0; });
      $('#t-daftar').addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (!b) return; S.pilih = b.getAttribute('data-id'); gambarDaftar(); });
      $('#t-catat-btn').onclick = function () { $('#t-catat').classList.toggle('buka'); if ($('#t-catat').classList.contains('buka')) $('#t-catatan').focus(); };
      $('#t-lewati').onclick = lewati;
      $('#t-simpan').onclick = simpan;
      $('#t-zoom').onclick = function () { var src = $('#t-img').src; if (!src) return; var z = el('<div class="lapis-zoom"><img alt=""><button type="button" aria-label="Tutup">' + ikon('silang', 'b') + '</button></div>'); $('img', z).src = src; z.onclick = function () { z.remove(); }; document.body.appendChild(z); };
    }
    $('#t-sekolah').textContent = S.sesi.sekolah;
    $('#t-sesi').textContent = S.sesi.nama;
    perbaruiProgres(); gambarFoto(); gambarDaftar();
  }
  function perbaruiProgres() {
    var b = $('#t-batang'); if (!b) return;
    var n = jumlahPunya(), t = S.siswa.length;
    b.style.width = (t ? Math.round(n / t * 100) : 0) + '%';
    $('#t-progres').textContent = n + ' dari ' + t + ' siswa sudah punya foto';
    $('#t-chip').textContent = (S.dilihat + 1) + ' / ' + (S.dilihat + S.antrean.length);
  }
  /* Foto tampil bertahap: versi kecil (buram) seketika → versi tajam begitu tiba. Tidak ada lingkaran loading. */
  var JENDELA_BESAR = 8, JENDELA_KECIL = 40;
  function siapkanBerikut() {
    C.Gambar.ambil(S.antrean.slice(0, JENDELA_KECIL), 'kecil');
    C.Gambar.ambil(S.antrean.slice(0, JENDELA_BESAR), 'besar');
  }
  function gambarFoto() {
    var id = S.antrean[0], img = $('#t-img'), sk = $('#t-sk');
    if (!id) return;
    img.setAttribute('data-id', id);
    var tajam = function (src) { img.src = src; img.classList.remove('pudar', 'buram'); sk.hidden = true; };
    var besar = C.Gambar.ada(id, 'besar'), kecil = C.Gambar.ada(id, 'kecil');
    if (besar) tajam(besar);
    else {
      if (kecil) { img.src = kecil; img.classList.add('buram'); img.classList.remove('pudar'); sk.hidden = true; }
      else {
        img.classList.add('pudar'); sk.hidden = false;
        C.Gambar.ambil([id], 'kecil').then(function (o) { if (img.getAttribute('data-id') === id && o[id] && !C.Gambar.ada(id, 'besar')) { img.src = o[id]; img.classList.add('buram'); img.classList.remove('pudar'); sk.hidden = true; } });
      }
      C.Gambar.ambil([id], 'besar').then(function (o) {
        if (img.getAttribute('data-id') !== id) return;
        if (o[id]) tajam(o[id]);
        else if (!C.Gambar.ada(id, 'kecil')) { sk.hidden = true; img.removeAttribute('src'); toastDalam('Foto tidak bisa dimuat. Anda bisa Lewati.', 'salah'); }
      });
    }
    siapkanBerikut();
    perbaruiProgres();
  }
  function barisNama(x, pilih) {
    var n = S.punya[x.id] || 0;
    return '<button type="button" role="option" class="nama-baris' + (pilih ? ' pilih' : '') + '" data-id="' + esc(x.id) + '" aria-selected="' + !!pilih + '"><span class="n"><b>' + esc(x.nama) + '</b><small>Kelas ' + esc(x.kelas) + ' · NISN …' + esc(x.nisn) + '</small></span>' +
      (n ? '<span class="pil">✓ sudah ada foto</span>' : '') + ikon('centangLingkar', 'cek') + '</button>';
  }
  function gambarDaftar() {
    var w = $('#t-daftar'); if (!w) return;
    var daftar = saring(S.q);
    if (!daftar.length) { w.innerHTML = '<div class="kosong" style="padding:18px">Tidak ada siswa bernama "' + esc(S.q.trim()) + '".</div>'; return; }
    var tampilkan = daftar.slice(0, MAKS_DAFTAR);
    if (S.pilih && !tampilkan.some(function (x) { return x.id === S.pilih; })) { var p = cariSiswa(S.pilih); if (p) tampilkan.unshift(p); }
    w.innerHTML = tampilkan.map(function (x) { return barisNama(x, S.pilih === x.id); }).join('') +
      (daftar.length > MAKS_DAFTAR ? '<div class="kosong" style="padding:12px">… ' + (daftar.length - MAKS_DAFTAR) + ' nama lagi. Ketik nama untuk mempersempit.</div>' : '');
  }
  function bukaMenu(e) {
    e.stopPropagation();
    var ada = $('.menu-kebab'); if (ada) { ada.remove(); return; }
    var m = el('<div class="menu-kebab"><button type="button" data-h="#saya">' + ikon('galeri') + 'Tanda Saya <span class="angka-pil" style="margin-left:auto">' + S.saya.length + '</span></button>' +
      '<button type="button" data-h="#belum">' + ikon('siswa') + 'Belum Ada Foto <span class="angka-pil merah" style="margin-left:auto">' + (S.siswa.length - jumlahPunya()) + '</span></button>' +
      (jumlahDilewati() ? '<button type="button" data-ulang>' + ikon('ulang') + 'Tinjau Foto Dilewati <span class="angka-pil" style="margin-left:auto">' + jumlahDilewati() + '</span></button>' : '') + '</div>');
    m.onclick = function (ev) { var b = ev.target.closest('[data-h]'); if (b) { m.remove(); location.hash = b.getAttribute('data-h'); } var u = ev.target.closest('[data-ulang]'); if (u) { m.remove(); ulangLewati(u); } };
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
    S.selesai[fotoId] = 1; S.antrean.shift(); S.dilihat++; S.pilih = null; S.q = ''; simpanCuplikan();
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
      var tanda = { fotoId: fotoId, siswaId: siswaId, nama: x.nama, kelas: x.kelas, status: 'Ditandai', catatan: catatan };
      S.saya.unshift(tanda); S.sisa = Math.max(0, (S.sisa || 0) - 1);
      majuKeBerikut(fotoId);
      tulis('penanda.tandai', { fotoId: fotoId, siswaId: siswaId, catatan: catatan }, function (er) {
        S.punya[siswaId] = Math.max(0, (S.punya[siswaId] || 1) - 1);
        S.saya = S.saya.filter(function (t) { return t !== tanda; });
        if (er.code === 'SUDAH_DITANDAI') { toastDalam('Foto ini baru saja ditandai orang lain', 'info'); perbaruiProgres(); return; }
        delete S.selesai[fotoId]; S.antrean.unshift(fotoId); S.dilihat = Math.max(0, S.dilihat - 1); S.sisa++;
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
    tulis('penanda.lewati', { fotoId: fotoId }, function (er) { if (er.code === 'JARINGAN') C.toast('Koneksi terputus. Foto yang dilewati mungkin muncul lagi.', 'peringatan'); });
  }

  /* =====================================================================
   * LAYAR: Tanda Saya (tanda yang dibuat dari HP ini)
   * ===================================================================== */
  function layarSaya() {
    root.innerHTML = '<div class="layar-hp"><div class="kepala-sub"><button class="kembali" type="button" id="kb" aria-label="Kembali">' + ikon('kembali', 'b') + '</button><h2>Tanda Saya</h2><span class="angka-pil">' + S.saya.length + '</span></div>' +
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
      var d = saring(inp.value).slice(0, 40);
      saran.hidden = false; saran.style.top = 'auto'; saran.style.bottom = 'calc(100% + 4px)';
      saran.innerHTML = d.length ? d.map(function (x) { return '<button type="button" data-id="' + esc(x.id) + '"' + (x.id === pilihan ? ' class="aktif"' : '') + '><span>' + esc(x.nama) + '</span><small class="redup">' + esc(x.kelas) + ' · …' + esc(x.nisn) + '</small></button>'; }).join('') : '<div class="kosong" style="padding:14px">Tidak ditemukan</div>';
    };
    inp.addEventListener('focus', gambarSaran); inp.addEventListener('input', gambarSaran);
    saran.onclick = function (e) { var b = e.target.closest('[data-id]'); if (!b) return; pilihan = b.getAttribute('data-id'); inp.value = cariSiswa(pilihan).nama; saran.hidden = true; };
    $('#smp', l).onclick = function () {
      if (pilihan === t.siswaId) { l.remove(); return; }
      var btn = this, x = cariSiswa(pilihan); C.sibuk(btn, true);
      C.T('penanda.ubah', { s: S.s, pid: S.pid, fotoId: t.fotoId, siswaId: pilihan }, { tanpaTandai: true }).then(function () {
        S.punya[t.siswaId] = Math.max(0, (S.punya[t.siswaId] || 1) - 1); S.punya[pilihan] = (S.punya[pilihan] || 0) + 1;
        t.siswaId = pilihan; t.nama = x.nama; t.kelas = x.kelas; l.remove(); C.toast('Nama diganti menjadi ' + x.nama, 'ok'); layarSaya();
      }, function (er) { C.sibuk(btn, false); C.toast(er.message, 'salah'); });
    };
    $('#btl', l).onclick = function () {
      var btn = this; C.sibuk(btn, true);
      C.T('penanda.batal', { s: S.s, pid: S.pid, fotoId: t.fotoId }, { tanpaTandai: true }).then(function () {
        S.punya[t.siswaId] = Math.max(0, (S.punya[t.siswaId] || 1) - 1);
        S.saya = S.saya.filter(function (x) { return x !== t; });
        delete S.selesai[t.fotoId]; S.antrean.unshift(t.fotoId); S.sisa++;
        l.remove(); C.toast('Tanda dibatalkan. Foto kembali ke antrean.', 'ok'); layarSaya();
      }, function (er) { C.sibuk(btn, false); C.toast(er.message, 'salah'); });
    };
    setTimeout(function () { document.addEventListener('click', function luar(e) { if (!l.isConnected) return document.removeEventListener('click', luar); if (!l.contains(e.target) && !e.target.closest('.ubin')) { l.remove(); $$('.ubin.pilih').forEach(function (u) { u.classList.remove('pilih'); }); document.removeEventListener('click', luar); } }); }, 0);
  }

  /* =====================================================================
   * LAYAR: Belum Ada Foto, Selesai, Tidak Berlaku
   * ===================================================================== */
  function layarBelum() {
    var semua = S.siswa.filter(function (x) { return !S.punya[x.id]; });
    root.innerHTML = '<div class="layar-hp"><div class="kepala-sub"><button class="kembali" type="button" id="kb" aria-label="Kembali">' + ikon('kembali', 'b') + '</button><h2>Belum Ada Foto</h2><span class="angka-pil merah">' + semua.length + '</span></div>' +
      '<div style="padding:14px 16px 4px;display:grid;gap:10px"><div class="redup">Siswa yang belum ditandai di foto mana pun</div>' + (semua.length > 8 ? '<div class="cari">' + ikon('cari') + '<input class="inp" id="b-cari" placeholder="Cari nama atau kelas..." autocomplete="off"></div>' : '') + '</div>' +
      '<div id="b-daftar"></div><div style="height:100px"></div><div class="kaki-lengket"><div class="dalam"><button class="tbl besar penuh" type="button" id="kb2">Kembali Menandai</button></div></div></div>';
    var gambar = function (q) {
      q = (q || '').trim();
      var d = semua.filter(function (x) { return !q || C.cocok(x.nama, q) || C.cocok(x.kelas, q); });
      $('#b-daftar').innerHTML = !semua.length ? '<div class="kosong" style="margin-top:30px"><div class="lingkar" style="background:var(--hijau-muda);color:var(--hijau)">' + ikon('centang', 'b') + '</div><b>Semua siswa sudah punya foto 🎉</b></div>'
        : d.length ? '<div class="daftar-polos">' + d.map(function (x) { return '<div class="siswa-baris"><span class="inisial">' + esc(C.inisial(x.nama)) + '</span><div><b>' + esc(x.nama) + '</b><small>Kelas ' + esc(x.kelas) + ' · NISN …' + esc(x.nisn) + '</small></div></div>'; }).join('') + '</div>'
        : '<div class="kosong">Tidak ditemukan</div>';
    };
    gambar('');
    var bc = $('#b-cari'); if (bc) bc.addEventListener('input', function () { gambar(this.value); });
    $('#kb').onclick = keTandai; $('#kb2').onclick = keTandai;
  }
  /* foto yang masih belum ditandai tetapi tersembunyi karena pernah dilewati di HP ini */
  function jumlahDilewati() { return Math.max(0, (S.sisa || 0) - S.antrean.length); }
  function ulangLewati(btn) {
    C.sibuk(btn, true);
    S.rantai.then(function () {
      return C.T('penanda.ulangLewati', { s: S.s, pid: S.pid }, { lengkap: true, tanpaTandai: true, sesudah: [['penanda.data', { s: S.s, pid: S.pid, gambar: 2 }]] });
    }).then(function (res) {
      var d = res.sesudah && res.sesudah[0];
      if (!d || !d.ok) throw new C.ApiError((d && d.error || {}).code, (d && d.error || {}).message || 'Gagal memuat ulang.');
      S.selesai = {}; S.dilihat = 0;
      if (location.hash) history.replaceState(null, '', location.pathname + location.search);
      terimaData(d.data);
      C.toast(res.data.kembali ? res.data.kembali + ' foto yang dilewati ditampilkan lagi' : 'Tidak ada foto yang perlu ditinjau lagi', res.data.kembali ? 'ok' : 'info');
    }).catch(function (er) { C.sibuk(btn, false); C.toast(er.message, 'salah'); });
  }
  function layarSelesai() {
    var belum = S.siswa.length - jumlahPunya(), lewat = jumlahDilewati();
    root.innerHTML = '<div class="status-layar"><div class="kartu-status"><div class="lingkar-besar" style="background:var(--hijau-muda);color:var(--hijau)">' + ikon('centang', 'xl') + '</div><div class="redup">Selesai</div>' +
      '<h2>Semua foto sudah Anda periksa 🎉</h2><div class="redup" style="font-size:16px">' + (belum ? belum + ' siswa belum punya foto' : 'Semua siswa sudah punya foto') + '</div>' +
      '<div id="info-lewat" style="width:100%;margin:6px 0 8px">' + infoLewat(lewat) + '</div>' +
      '<button class="tbl ' + (lewat ? '' : 'utama ') + 'besar" type="button" data-h="#belum">Lihat Daftar</button><button class="tbl besar" type="button" data-h="#saya">Tanda Saya</button>' +
      '<button class="tautan" type="button" id="cek-baru" style="justify-self:center;margin-top:6px">' + ikon('ulang', 'k') + ' Periksa foto baru</button></div></div>';
    root.onclick = function (e) {
      var b = e.target.closest('[data-h]'); if (b) location.hash = b.getAttribute('data-h');
      var u = e.target.closest('#ulang-lewat'); if (u) ulangLewati(u);
    };
    $('#cek-baru').onclick = function () { var b = this; C.sibuk(b, true); S.rantai.then(function () { return C.API.panggil('penanda.data', { s: S.s, pid: S.pid, gambar: 2 }); }).then(function (d) { terimaData(d); if (!S.antrean.length) C.toast('Belum ada foto baru untuk diperiksa', 'info'); }, function (er) { C.sibuk(b, false); C.toast(er.message, 'salah'); }); };
    /* pastikan angkanya terbaru dari server (setelah semua simpanan selesai) */
    S.rantai.then(function () { return C.API.panggil('penanda.data', { s: S.s, pid: S.pid }, { diam: true }); }).then(function (d) {
      if (!S.pending) { S.sisa = d.sisa; S.punya = d.punya || {}; S.saya = d.saya || []; }
      var baru = d.antrean.filter(function (id) { return !S.selesai[id]; });
      if (location.hash || !$('#info-lewat')) return;
      if (baru.length) { S.antrean = baru; return tampil(); }
      $('#info-lewat').innerHTML = infoLewat(jumlahDilewati());
    }, function () { });
  }
  function infoLewat(n) {
    if (!n) return '';
    return '<div class="toast-dalam" style="position:static;animation:none;text-align:left">' + ikon('info') + '<span><b>' + n + ' foto belum ditandai</b> karena pernah Anda lewati di HP ini. Foto itu tidak muncul lagi sampai ditinjau ulang.</span></div>' +
      '<button class="tbl utama besar penuh" type="button" id="ulang-lewat" style="margin-top:10px">' + ikon('ulang', 'k') + 'Tinjau Lagi ' + n + ' Foto yang Dilewati</button>';
  }
  function layarTidakBerlaku() {
    C.simpanan.del(KUNCI); C.simpanan.del(KUNCI + '_data');
    root.innerHTML = '<div class="status-layar"><div class="merek" style="padding:8px 0 0">' + ikon('kamera') + 'Cek Foto Sebelah</div><div class="kartu-status"><div class="lingkar-besar" style="background:var(--abu-pil);color:var(--teks-2)">' + ikon('putus', 'xl') + '</div>' +
      '<div class="redup">Link Tidak Berlaku</div><h2>Link sudah tidak berlaku</h2><div class="redup" style="font-size:16px">Hubungi fotografer untuk mendapatkan link baru</div></div></div>';
  }
  function layarMemuat() {
    root.innerHTML = '<div class="tandai"><div class="tandai-atas"><div class="sk" style="width:200px;height:24px"></div><div class="sk" style="height:5px"></div><div class="sk" style="width:200px;height:14px"></div></div>' +
      '<div class="panggung"><div class="bingkai"><div class="sk"></div></div></div><div class="lembar"><div class="sk" style="height:48px"></div><div class="sk" style="height:150px"></div><div class="sk" style="height:52px"></div></div></div>';
  }
  function layarGalat(pesan) {
    root.innerHTML = '<div class="status-layar"><div class="kartu-status"><div class="lingkar-besar" style="background:var(--merah-muda);color:var(--merah)">' + ikon('seru', 'xl') + '</div><h2>Tidak dapat memuat</h2><div class="redup"></div>' +
      '<button class="tbl utama besar" type="button" onclick="location.reload()">Coba Lagi</button></div></div>';
    $('.kartu-status .redup').textContent = pesan;
  }

  window.CFS.Penanda = { mulai: mulai };
})();
