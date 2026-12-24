/* =====================================================================
 * admin.js — Panel fotografer: login, beranda, sekolah, siswa, sesi foto,
 * periksa foto, rekap, pengaturan. Router instan + cache SWR.
 * ===================================================================== */
(function () {
  'use strict';
  var C = window.CFS, ikon = C.ikon, esc = C.esc, $ = C.$, $$ = C.$$, el = C.el, Q = C.Q, T = C.T;
  var KUNCI = 'cfs_admin', root, HST = {};

  /* ---------- sesi login */
  var Sesi = {
    muat: function () { var s = C.simpanan.get(KUNCI, null); if (s && s.token) { C.API.token = s.token; C.Data.uid = s.user || 'admin'; return s; } return null; },
    simpan: function (token, user) { C.simpanan.set(KUNCI, { token: token, user: user }); C.API.token = token; C.Data.uid = user; },
    hapus: function () { C.simpanan.del(KUNCI); C.API.token = ''; C.Data.hapusSemua(); HST = {}; },
    berakhir: function (pesan) { if (!C.API.token) return; Sesi.hapus(); layarMasuk(); C.toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'peringatan'); }
  };
  C.API.saatTokenBaru = function (t) { var s = C.simpanan.get(KUNCI, {}); Sesi.simpan(t, s.user || 'admin'); };
  C.API.saatAuthGagal = function (m) { Sesi.berakhir(m); };

  function mulai() {
    root = $('#app');
    C.Gambar.konteks = function () { return {}; };
    if (Sesi.muat()) { C.Data.pulihkanSesi(); pasangShell(); Router.tampilkan(); }
    else layarMasuk();
  }
  function linkWali(token) { return location.origin + location.pathname.replace(/index\.html$/, '') + '?s=' + token; }

  /* =====================================================================
   * LOGIN
   * ===================================================================== */
  function layarMasuk() {
    root.className = '';
    C.API.hangatkan('admin');
    root.innerHTML = '<div class="layar-masuk"><div><form class="kartu-masuk" id="f-masuk" novalidate><div class="merek">' + ikon('kamera', 'b') + 'Cek Foto Sebelah</div><div class="sub">Panel Fotografer</div>' +
      '<div class="isian"><label for="u">Username</label><input class="inp" id="u" autocomplete="username" placeholder="Masukkan username" autocapitalize="none" spellcheck="false"></div>' +
      '<div class="isian"><label for="p">Password</label><div class="isian-tombol"><input class="inp" id="p" type="password" autocomplete="current-password" placeholder="Masukkan password"><button type="button" id="lihat" aria-label="Tampilkan password">' + ikon('mata') + '</button></div></div>' +
      '<button class="tbl utama penuh" style="height:46px" type="submit" id="b-masuk">Masuk</button><div class="pesan-salah" id="m-salah" hidden></div>' +
      (C.konfigOk() ? '' : '<div class="pesan-salah">' + ikon('seru', 'k') + 'Konfigurasi belum lengkap: isi GAS_URL di js/config.js</div>') +
      '</form><div class="hak-cipta">© Cek Foto Sebelah</div></div></div>';
    $('#lihat').onclick = function () { var p = $('#p'); p.type = p.type === 'password' ? 'text' : 'password'; this.innerHTML = ikon(p.type === 'password' ? 'mata' : 'mataTutup'); };
    $('#f-masuk').onsubmit = function (e) {
      e.preventDefault();
      var u = $('#u').value.trim(), p = $('#p').value, btn = $('#b-masuk'), m = $('#m-salah');
      if (!u || !p) { m.hidden = false; m.innerHTML = ikon('seru', 'k') + 'Isi username dan password.'; return; }
      C.sibuk(btn, true); m.hidden = true;
      C.Data.hapusSemua();
      T('auth.login', { username: u, password: p }, { lengkap: true, sesudah: [['auth.boot', {}], ['inti', {}]] }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me.username);
        C.Data.setelahTulis([['auth.boot', {}], ['inti', {}]], res.sesudah);
        Object.keys(C.Data.c).forEach(function (k) { C.Data.c[k].tulis = false; C.Data.c[k].basi = false; });
        if (!location.hash || location.hash === '#/') location.hash = '#/beranda';
        pasangShell(); Router.tampilkan();
      }, function (er) { C.sibuk(btn, false); m.hidden = false; m.innerHTML = ikon('seru', 'k') + '<span></span>'; $('span', m).textContent = er.message; });
    };
    setTimeout(function () { $('#u').focus(); }, 50);
  }

  /* =====================================================================
   * SHELL
   * ===================================================================== */
  var MENU = [['beranda', 'Beranda', 'rumah'], ['sekolah', 'Sekolah', 'toga'], ['siswa', 'Siswa', 'siswa'], ['sesi', 'Sesi Foto', 'kamera'], ['periksa', 'Periksa Foto', 'periksa'], ['rekap', 'Rekap', 'rekap'], ['pengaturan', 'Pengaturan', 'gir']];
  function pasangShell() {
    root.className = 'admin';
    var s = C.simpanan.get(KUNCI, {}), u = s.user || 'admin';
    root.innerHTML = '<aside class="samping" id="samping"><div class="logo"><span class="kotak">' + ikon('kamera') + '</span><div><b>Cek Foto Sebelah</b><small>Admin Panel</small></div></div>' +
      '<nav class="nav" id="nav">' + MENU.map(function (m) { return '<a href="#/' + m[0] + '" data-m="' + m[0] + '">' + ikon(m[2]) + '<span>' + m[1] + '</span>' + (m[0] === 'periksa' ? '<span class="lencana" id="lencana" hidden></span>' : '') + '</a>'; }).join('') + '</nav>' +
      '<div class="bawah nav"><a href="#" id="keluar">' + ikon('keluar') + '<span>Keluar</span></a></div></aside>' +
      '<div class="kolom-utama"><header class="atas"><button class="burger" id="burger" type="button" aria-label="Menu">' + ikon('menu', 'b') + '</button><div class="judul" id="judul"></div>' +
      '<div class="profil"><span>Halo, ' + esc(u.charAt(0).toUpperCase() + u.slice(1)) + '</span><span class="avatar" style="display:grid">' + esc(u.charAt(0).toUpperCase()) + '</span></div></header><main id="isi"></main></div>';
    $('#burger').onclick = function (e) { e.stopPropagation(); root.classList.toggle('menu-buka'); };
    root.addEventListener('click', function (e) { if (root.classList.contains('menu-buka') && (!e.target.closest('#samping') || e.target.closest('a'))) root.classList.remove('menu-buka'); });
    $('#keluar').onclick = function (e) { e.preventDefault(); C.konfirmasi('Keluar dari panel admin?', { ya: 'Keluar', ikon: 'keluar' }).then(function (ya) { if (ya) { Sesi.hapus(); location.hash = ''; layarMasuk(); } }); };
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !C.API.token) return;
        var r = Router.urai(a.getAttribute('href')), d = Halaman[r.id];
        if (d && d.muat) C.Data.prefetch(d.muat(r), true);
      }, { passive: true });
    });
    Q('inti').then(function (d) { perbaruiLencana(d); C.Data.prefetch([['auth.boot', {}]].concat(d.sekolah.length ? [['siswa.list', { sekolahId: sekolahUtama(d).id }]] : [])); }, function () { });
  }
  function sekolahUtama(inti) { var s = inti.sesi.find(function (x) { return x.status === 'Aktif'; }); return (s && inti.sekolah.find(function (k) { return k.id === s.sekolahId; })) || inti.sekolah.slice().sort(function (a, b) { return b.jumlahSiswa - a.jumlahSiswa; })[0]; }
  function perbaruiLencana(d) { var l = $('#lencana'); if (!l || !d) return; l.hidden = !d.badgePeriksa; l.textContent = d.badgePeriksa; }

  /* =====================================================================
   * ROUTER — skeleton hanya bila > 90 ms, penjaga seq, segarkan diam
   * ===================================================================== */
  var Halaman = {};
  var Router = {
    seq: 0,
    urai: function (h) {
      h = (h || location.hash || '#/beranda').replace(/^#\/?/, '');
      var bag = h.split('?'), parts = bag[0].split('/').filter(Boolean), q = {};
      (bag[1] || '').split('&').forEach(function (kv) { if (!kv) return; var x = kv.split('='); q[decodeURIComponent(x[0])] = decodeURIComponent(x[1] || ''); });
      var id = parts[0] || 'beranda', arg = parts[1] || '';
      if (id === 'sesi' && arg === 'baru') id = 'sesiBaru'; else if (id === 'sesi' && arg) id = 'sesiDetail';
      return { id: Halaman[id] ? id : 'beranda', arg: arg, q: q };
    },
    tampilkan: function (o) {
      o = o || {};
      if (!C.API.token) return;
      var r = this.urai(), def = Halaman[r.id], my = ++this.seq, isi = $('#isi'), self = this, gulir = window.scrollY;
      if (!isi) return;
      var menu = def.menu || r.id;
      $$('#nav a').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-m') === menu); });
      var ctx = { el: el('<div class="hal"></div>'), q: r.q, arg: r.arg, basi: function () { return my !== self.seq; }, judul: function (h) { $('#judul').innerHTML = h; } };
      if (!o.diam) $('#judul').textContent = def.judul || '';
      var kerangka = setTimeout(function () { if (!ctx.basi() && !o.diam) { isi.classList.remove('memuat-ulang'); isi.innerHTML = Kerangka[def.kerangka || 'tabel'](); } }, 90);
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(kerangka); if (ctx.basi()) return;
        isi.classList.remove('memuat-ulang'); isi.replaceChildren(ctx.el);
        if (o.diam) window.scrollTo(0, gulir); else window.scrollTo(0, 0);
        if (ctx.nanti) ctx.nanti();
      }).catch(function (er) {
        clearTimeout(kerangka); if (ctx.basi()) return;
        isi.classList.remove('memuat-ulang');
        isi.innerHTML = '<div class="kartu kosong" style="margin-top:20px"><div class="lingkar" style="background:var(--merah-muda);color:var(--merah)">' + ikon('seru', 'b') + '</div><b>Gagal memuat halaman</b><div></div><button class="tbl utama" type="button" id="coba">Coba lagi</button></div>';
        $('#isi .kosong div:not(.lingkar)').textContent = er.message || String(er);
        $('#coba').onclick = function () { Router.tampilkan(); };
      });
    },
    segarkanDiam: C.debounce(function () { Router.tampilkan({ diam: true }); }, 120),
    muatUlang: function () { var i = $('#isi'); if (i) i.classList.add('memuat-ulang'); Router.tampilkan({ diam: true }); }
  };
  C.Data.saatBerubah = function (k) { if (k.indexOf('inti|') === 0) Q('inti').then(perbaruiLencana); Router.segarkanDiam(); };
  window.addEventListener('hashchange', function () { if (C.API.token && $('#isi')) Router.tampilkan(); });

  var Kerangka = {
    kartu: function () { return '<div class="hal"><div class="sk" style="width:240px;height:34px"></div><div class="statistik">' + '<div class="kartu stat"><div class="sk" style="width:100%;height:52px"></div></div>'.repeat(4) + '</div><div class="grid-sesi">' + '<div class="kartu" style="padding:22px"><div class="sk sk-baris" style="width:60%"></div><div class="sk sk-baris"></div><div class="sk sk-baris" style="width:40%"></div></div>'.repeat(2) + '</div></div>'; },
    tabel: function () { return '<div class="hal"><div class="sk" style="width:240px;height:34px"></div><div class="sk" style="width:100%;max-width:480px;height:44px"></div><div class="tabel-bungkus" style="padding:18px">' + '<div class="sk sk-baris"></div>'.repeat(7) + '</div></div>'; },
    form: function () { return '<div class="hal"><div class="kartu form-kartu">' + '<div class="sk sk-baris" style="height:42px"></div>'.repeat(5) + '</div></div>'; },
    grid: function () { return '<div class="hal"><div class="sk" style="width:240px;height:34px"></div><div class="kartu" style="padding:18px"><div class="sk" style="height:42px"></div></div><div class="grid-foto">' + '<div class="kartu-foto"><div class="gb sk"></div><div class="sk sk-baris"></div></div>'.repeat(10) + '</div></div>'; }
  };

  /* ---------- potongan tampilan */
  function kepala(judul, sub, tombol, ekstra) { return '<div class="hal-kepala"><div><h1>' + judul + (ekstra || '') + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (tombol ? '<div class="tombol">' + tombol + '</div>' : '') + '</div>'; }
  function pilStatusSesi(s) { return s === 'Aktif' ? '<span class="pil biru">Aktif</span>' : s === 'Kedaluwarsa' ? '<span class="pil kuning">Kedaluwarsa</span>' : '<span class="pil abu">' + esc(s) + '</span>'; }
  function pilFoto(r) {
    if (r.status === 'Diganti Nama') return '<span class="pil hijau">Diganti Nama</span>';
    if (r.status === 'Ditandai') return '<span class="pil biru">Ditandai</span>';
    if (r.status === 'Kartu') return '<span class="pil ungu">Kartu QR</span>';
    if (r.dilewatiSemua) return '<span class="pil kuning">Dilewati Semua</span>';
    return '<span class="pil abu">Belum Ditandai</span>';
  }
  function kosong(ik, judul, teks, tombol) { return '<div class="kartu kosong"><div class="lingkar">' + ikon(ik, 'b') + '</div><b>' + judul + '</b>' + (teks ? '<div>' + teks + '</div>' : '') + (tombol || '') + '</div>'; }
  function paginasi(total, hal, per, label) {
    var n = Math.max(1, Math.ceil(total / per)), a = (hal - 1) * per;
    var no = []; for (var i = 1; i <= n; i++) if (i === 1 || i === n || Math.abs(i - hal) <= 1) no.push(i); else if (no[no.length - 1] !== '…') no.push('…');
    return '<div class="paginasi"><span class="redup">Menampilkan ' + (total ? a + 1 : 0) + '–' + Math.min(total, a + per) + ' dari ' + total + ' ' + label + '</span>' + (n > 1 ? '<div class="hal"><button type="button" data-hal="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">' + ikon('kiri', 'k') + '</button>' +
      no.map(function (x) { return x === '…' ? '<span class="redup">…</span>' : '<button type="button" data-hal="' + x + '"' + (x === hal ? ' class="aktif"' : '') + '>' + x + '</button>'; }).join('') +
      '<button type="button" data-hal="' + (hal + 1) + '"' + (hal >= n ? ' disabled' : '') + ' aria-label="Berikutnya">' + ikon('kanan', 'k') + '</button></div>' : '') + '</div>';
  }
  function opsi(daftar, nilai, kosongLabel) { return (kosongLabel ? '<option value="">' + esc(kosongLabel) + '</option>' : '') + daftar.map(function (x) { var v = typeof x === 'object' ? x.v : x, l = typeof x === 'object' ? x.l : x; return '<option value="' + esc(v) + '"' + (String(v) === String(nilai) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join(''); }
  function hst(id, def) { return HST[id] = HST[id] || def; }
  function isiForm(f) { var o = {}; $$('[name]', f).forEach(function (i) { o[i.name] = i.type === 'checkbox' ? i.checked : i.value.trim(); }); return o; }
  function tandaiSalah(f, er) { $$('.pesan-salah[data-f]', f).forEach(function (x) { x.remove(); }); $$('.inp.salah', f).forEach(function (x) { x.classList.remove('salah'); }); Object.keys((er && er.fields) || {}).forEach(function (k) { var i = $('[name="' + k + '"]', f); if (!i) return; i.classList.add('salah'); i.closest('.isian').insertAdjacentHTML('beforeend', '<div class="pesan-salah" data-f>' + ikon('seru', 'k') + esc(er.fields[k]) + '</div>'); }); }

  /* =====================================================================
   * BERANDA
   * ===================================================================== */
  Halaman.beranda = { judul: 'Beranda', kerangka: 'kartu', muat: function () { return [['inti', {}]]; },
    render: function (ctx) {
      return Q('inti').then(function (d) {
        if (ctx.basi()) return; perbaruiLencana(d);
        var aktif = d.sesi.filter(function (s) { return s.status === 'Aktif'; }), st = d.stats;
        ctx.el.innerHTML = kepala('', '', '').replace('<h1></h1>', '<p style="margin:0">Ringkasan aktivitas penandaan foto siswa hari ini.</p>').replace('<div class="tombol"></div>', '') +
          '<div class="statistik">' + [['kamera', st.sesiAktif, 'Sesi Aktif'], ['galeri', st.totalFoto, 'Total Foto'], ['centangLingkar', st.ditandai, 'Sudah Ditandai'], ['titik', st.belum, 'Belum Ditandai']].map(function (x) {
            return '<div class="kartu stat"><span class="lingkar">' + ikon(x[0], 'b') + '</span><div><b>' + x[1] + '</b><span>' + x[2] + '</span></div></div>'; }).join('') + '</div>' +
          '<div class="hal-kepala"><h2 class="sub-judul">Sesi Aktif</h2>' + (d.sesi.length ? '<a href="#/sesi">Lihat Semua</a>' : '') + '</div>' +
          (aktif.length ? '<div class="grid-sesi">' + aktif.slice(0, 4).map(kartuSesi).join('') + '</div>'
            : kosong('kamera', 'Belum ada sesi foto aktif', 'Buat sesi baru, tempel link folder Google Drive, lalu bagikan link penandaan.', '<a class="tbl utama" href="#/sesi/baru">' + ikon('tambah') + 'Buat Sesi Pertama</a>')) +
          '<h2 class="sub-judul">Aktivitas Terbaru</h2>' +
          (d.aktivitas.length ? '<div class="kartu aktivitas">' + d.aktivitas.map(function (a) {
            return '<div class="akt-baris"><span class="lingkar">' + ikon(a.nama === 'Admin' ? 'orang' : 'tautan', 'k') + '</span><span><b style="font-weight:600">' + a.jumlah + ' foto</b> ditandai ' + (a.nama === 'Admin' ? 'oleh Admin' : 'lewat link') + ' · <span class="redup">' + esc(a.sekolah) + ' · ' + esc(a.sesi) + ' · terakhir ' + C.relatif(a.terakhir, d.sekarang) + '</span></span></div>'; }).join('') + '</div>'
            : '<div class="kartu kosong" style="padding:28px">Belum ada aktivitas penandaan.</div>');
        var kp = ctx.el.querySelector('.hal-kepala'); kp.insertAdjacentHTML('beforeend', '<div class="tombol"><a class="tbl utama" href="#/sesi/baru">' + ikon('tambah') + 'Sesi Baru</a></div>');
        ctx.el.addEventListener('click', aksiSalinLink);
        ctx.nanti = function () { var x = []; aktif.slice(0, 2).forEach(function (s, i) { x.push(['sesi.detail', { id: s.id }]); if (!i) x.push(['foto.list', { sesiId: s.id }], ['rekap', { sesiId: s.id }]); }); C.Data.prefetch(x); };
      });
    } };
  function kartuSesi(s) {
    return '<div class="kartu kartu-sesi-adm"><div class="k"><h3>' + esc(s.sekolah) + '</h3>' + pilStatusSesi(s.status) + '</div><div style="font-size:16px">' + esc(s.nama) + '</div>' +
      '<div class="redup kecil">Berlaku s.d. ' + esc(C.tgl(s.kedaluwarsa)) + ' · ' + s.total + ' foto</div><div class="progres-baris"><span>Progres Penandaan</span><b style="font-weight:600;color:var(--biru)">' + s.persen + '%</b></div>' +
      '<div class="batang tebal"><i style="width:' + s.persen + '%"></i></div><div class="aksi"><button class="tbl" type="button" data-salin="' + esc(s.token) + '">' + ikon('salin', 'k') + 'Salin Link</button><a class="tbl hantu" href="#/sesi/' + esc(s.id) + '">Buka Detail ' + ikon('panah', 'k') + '</a></div></div>';
  }
  function kartuStat(x) { return '<div class="kartu stat"><span class="lingkar">' + ikon(x[0], 'b') + '</span><div><b class="' + x[3] + '">' + x[1] + '</b><span>' + x[2] + '</span></div></div>'; }
  function aksiSalinLink(e) { var b = e.target.closest('[data-salin]'); if (b) C.salin(linkWali(b.getAttribute('data-salin')), 'Link penandaan'); }

  /* =====================================================================
   * SEKOLAH
   * ===================================================================== */
  Halaman.sekolah = { judul: 'Sekolah', muat: function () { return [['inti', {}]]; },
    render: function (ctx) {
      var h = hst('sekolah', { q: '' });
      return Q('inti').then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = kepala('Sekolah', 'Kelola daftar sekolah mitra, kontak, dan ringkasan sesi foto.', '<button class="tbl utama" type="button" id="tb-sek">' + ikon('tambah') + 'Tambah Sekolah</button>') +
          '<div class="alat"><div class="cari">' + ikon('cari') + '<input class="inp" id="q-sek" placeholder="Cari nama sekolah..." value="' + esc(h.q) + '"></div></div><div id="t-sek"></div>';
        var gambar = function () {
          var rows = d.sekolah.filter(function (s) { return !h.q || C.cocok(s.nama + ' ' + s.alamat, h.q); });
          $('#t-sek', ctx.el).innerHTML = !d.sekolah.length ? kosong('toga', 'Belum ada sekolah', 'Tambahkan sekolah klien pertama Anda.', '') :
            '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Nama Sekolah</th><th>Alamat</th><th>Kontak</th><th>Siswa</th><th>Sesi</th><th class="aksi">Aksi</th></tr></thead><tbody>' +
            (rows.length ? rows.map(function (s) { return '<tr><td class="tebal">' + esc(s.nama) + '</td><td>' + esc(s.alamat || '—') + '</td><td>' + esc(s.kontak || '—') + '</td><td>' + s.jumlahSiswa + '</td><td>' + s.jumlahSesi + '</td><td class="aksi"><a class="tbl hantu ik" href="#/siswa?sekolah=' + esc(s.id) + '" title="Lihat siswa">' + ikon('siswa') + '</a><button class="tbl hantu ik" type="button" data-ubah="' + esc(s.id) + '" title="Ubah">' + ikon('pensil') + '</button><button class="tbl hantu ik teks-merah" type="button" data-hapus="' + esc(s.id) + '" title="Hapus">' + ikon('sampah') + '</button></td></tr>'; }).join('')
              : '<tr><td colspan="6" class="redup" style="text-align:center">Tidak ada sekolah yang cocok.</td></tr>') + '</tbody></table></div>';
        };
        gambar();
        $('#q-sek', ctx.el).addEventListener('input', function () { h.q = this.value; gambar(); });
        $('#tb-sek', ctx.el).onclick = function () { formSekolah(); };
        ctx.el.addEventListener('click', function (e) {
          var u = e.target.closest('[data-ubah]'), x = e.target.closest('[data-hapus]');
          if (u) formSekolah(d.sekolah.find(function (s) { return s.id === u.getAttribute('data-ubah'); }));
          if (x) { var s = d.sekolah.find(function (y) { return y.id === x.getAttribute('data-hapus'); });
            C.konfirmasi('Hapus sekolah "' + s.nama + '" beserta ' + s.jumlahSiswa + ' data siswanya? Tindakan ini tidak bisa dibatalkan.', { ya: 'Hapus', bahaya: true }).then(function (ya) {
              if (ya) T('sekolah.hapus', { id: s.id }, { sesudah: [['inti', {}]] }).then(function () { C.toast('Sekolah dihapus', 'ok'); Router.muatUlang(); }, function (er) { C.toast(er.message, 'salah'); }); }); }
        });
      });
    } };
  function formSekolah(s) {
    s = s || {};
    var md = C.modal({ laci: true, judul: s.id ? 'Ubah Sekolah' : 'Tambah Sekolah', isi: '<form id="f-sek" class="modal-isi" style="padding:0;gap:18px" novalidate>' +
      '<div class="isian"><label>Nama Sekolah <span class="wajib">*</span></label><input class="inp" name="nama" maxlength="120" placeholder="Contoh: SMA Negeri 1 Jakarta" value="' + esc(s.nama || '') + '"></div>' +
      '<div class="isian"><label>Alamat</label><input class="inp" name="alamat" maxlength="300" placeholder="Masukkan alamat lengkap sekolah" value="' + esc(s.alamat || '') + '"></div>' +
      '<div class="isian"><label>Kontak Sekolah</label><input class="inp" name="kontak" maxlength="120" placeholder="Nomor telepon atau email sekolah" value="' + esc(s.kontak || '') + '"></div>' +
      '<div class="isian"><label>Catatan</label><textarea class="inp" name="catatan" maxlength="500" placeholder="Tambahkan catatan khusus mengenai sekolah atau jadwal sesi...">' + esc(s.catatan || '') + '</textarea></div><button type="submit" hidden></button></form>',
      kaki: '<button class="tbl" type="button" data-tutup>Batal</button><button class="tbl utama" type="button" id="smp-sek">Simpan</button>' });
    var f = $('#f-sek', md.el), simpan = function () {
      var o = isiForm(f); o.id = s.id || '';
      if (!o.nama) return tandaiSalah(f, { fields: { nama: 'Nama sekolah wajib diisi.' } });
      var b = $('#smp-sek', md.el); C.sibuk(b, true);
      T('sekolah.simpan', o, { sesudah: [['inti', {}]] }).then(function () { md.tutup(); C.toast(s.id ? 'Sekolah diperbarui' : 'Sekolah ditambahkan', 'ok'); Router.muatUlang(); },
        function (er) { C.sibuk(b, false); tandaiSalah(f, er); if (!er.fields) C.toast(er.message, 'salah'); });
    };
    $('#smp-sek', md.el).onclick = simpan; f.onsubmit = function (e) { e.preventDefault(); simpan(); };
  }

  /* =====================================================================
   * SISWA
   * ===================================================================== */
  Halaman.siswa = { judul: 'Siswa', muat: function (r) { var h = HST.siswa || {}, sk = (r && r.q && r.q.sekolah) || h.sekolah; return [['inti', {}]].concat(sk ? [['siswa.list', { sekolahId: sk }]] : []); },
    render: function (ctx) {
      var h = hst('siswa', { sekolah: '', kelas: '', q: '', hal: 1 });
      if (ctx.q.sekolah && ctx.q.sekolah !== h.sekolah) { h.sekolah = ctx.q.sekolah; h.kelas = ''; h.hal = 1; }
      ctx.judul('<span class="remah">Admin Panel ' + ikon('kanan', 'k') + ' <b>Siswa</b></span>');
      return Q('inti').then(function (inti) {
        if (ctx.basi()) return;
        if (!inti.sekolah.length) { ctx.el.innerHTML = kepala('Siswa', 'Kelola data siswa, kelas, dan status foto untuk sesi pemotretan.') + kosong('toga', 'Tambahkan sekolah dulu', 'Data siswa disimpan per sekolah.', '<a class="tbl utama" href="#/sekolah">Ke halaman Sekolah</a>'); return; }
        if (!inti.sekolah.some(function (s) { return s.id === h.sekolah; })) h.sekolah = sekolahUtama(inti).id;
        return Q('siswa.list', { sekolahId: h.sekolah }).then(function (d) {
          if (ctx.basi()) return;
          ctx.el.innerHTML = kepala('Siswa', 'Kelola data siswa, kelas, dan status foto untuk sesi pemotretan.', '<a class="tbl" href="#/kartu?sekolah=' + esc(h.sekolah) + (h.kelas ? '&kelas=' + encodeURIComponent(h.kelas) : '') + '">' + ikon('qr') + 'Kartu QR</a><button class="tbl" type="button" id="b-impor">' + ikon('unggah') + 'Impor Data</button><button class="tbl utama" type="button" id="b-tsis">' + ikon('tambah') + 'Tambah Siswa</button>') +
            '<div class="kartu kartu-filter"><div class="isian"><label>Sekolah</label><select class="inp" id="f-sk">' + opsi(inti.sekolah.map(function (s) { return { v: s.id, l: s.nama }; }), h.sekolah) + '</select></div>' +
            '<div class="isian" style="max-width:220px"><label>Kelas</label><select class="inp" id="f-kl">' + opsi(d.kelas, h.kelas, 'Semua kelas') + '</select></div>' +
            '<div class="isian" style="flex:2"><label>Cari</label><div class="cari">' + ikon('cari') + '<input class="inp" id="f-q" placeholder="Cari nama / NISN..." value="' + esc(h.q) + '"></div></div></div><div id="t-sis"></div>';
          var gambar = function () {
            var rows = d.rows.filter(function (r) { return (!h.kelas || r.kelas === h.kelas) && (!h.q || C.cocok(r.nama, h.q) || r.nisn.indexOf(h.q.trim()) > -1); }), per = 25;
            h.hal = Math.min(h.hal, Math.max(1, Math.ceil(rows.length / per)));
            var hal = rows.slice((h.hal - 1) * per, h.hal * per);
            $('#t-sis', ctx.el).innerHTML = !d.rows.length ? kosong('siswa', 'Belum ada data siswa', 'Impor dari Excel: salin tabel NISN, Nama, Kelas, lalu tempel.', '<button class="tbl utama" type="button" data-impor>' + ikon('unggah') + 'Impor Data</button>') :
              '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>NISN</th><th>Nama</th><th>Kelas</th><th>Wali Kelas</th><th>Status Foto</th><th class="aksi">Aksi</th></tr></thead><tbody>' +
              (hal.length ? hal.map(function (r) { return '<tr' + (r.aktif ? '' : ' style="opacity:.55"') + '><td class="mono">' + esc(r.nisn) + '</td><td class="tebal">' + esc(r.nama) + (r.aktif ? '' : ' <span class="pil abu">Nonaktif</span>') + '</td><td>' + esc(r.kelas) + '</td><td>' + esc(r.waliKelas || '—') + '</td><td>' + (r.foto ? '<span class="pil biru">Sudah Foto</span>' : '<span class="pil abu">Belum Foto</span>') + '</td>' +
                '<td class="aksi"><button class="tbl hantu ik" type="button" data-ubah="' + esc(r.id) + '" title="Ubah">' + ikon('pensil') + '</button><button class="tbl hantu ik" type="button" data-aktif="' + esc(r.id) + '" title="' + (r.aktif ? 'Nonaktifkan' : 'Aktifkan') + '">' + ikon(r.aktif ? 'mataTutup' : 'mata') + '</button></td></tr>'; }).join('')
                : '<tr><td colspan="6" class="redup" style="text-align:center">Tidak ada siswa yang cocok.</td></tr>') + '</tbody></table>' + paginasi(rows.length, h.hal, per, 'siswa') + '</div>';
          };
          gambar();
          $('#f-sk', ctx.el).onchange = function () { h.sekolah = this.value; h.kelas = ''; h.hal = 1; location.hash = '#/siswa?sekolah=' + h.sekolah; };
          $('#f-kl', ctx.el).onchange = function () { h.kelas = this.value; h.hal = 1; gambar(); };
          $('#f-q', ctx.el).addEventListener('input', function () { h.q = this.value; h.hal = 1; gambar(); });
          var sekolah = inti.sekolah.find(function (s) { return s.id === h.sekolah; });
          $('#b-impor', ctx.el).onclick = function () { modalImpor(sekolah); };
          $('#b-tsis', ctx.el).onclick = function () { formSiswa(sekolah, null, d.kelas); };
          ctx.el.addEventListener('click', function (e) {
            var hb = e.target.closest('[data-hal]'), u = e.target.closest('[data-ubah]'), a = e.target.closest('[data-aktif]');
            if (e.target.closest('[data-impor]')) modalImpor(sekolah);
            if (hb && !hb.disabled) { h.hal = +hb.getAttribute('data-hal'); gambar(); }
            if (u) formSiswa(sekolah, d.rows.find(function (r) { return r.id === u.getAttribute('data-ubah'); }), d.kelas);
            if (a) { var r = d.rows.find(function (x) { return x.id === a.getAttribute('data-aktif'); });
              T('siswa.status', { id: r.id, aktif: !r.aktif }, { sesudah: [['siswa.list', { sekolahId: h.sekolah }]] }).then(function () { C.toast(r.nama + (r.aktif ? ' dinonaktifkan' : ' diaktifkan'), 'ok'); Router.muatUlang(); }, function (er) { C.toast(er.message, 'salah'); }); }
          });
        });
      });
    } };
  function formSiswa(sekolah, r, kelas) {
    r = r || {};
    var md = C.modal({ judul: (r.id ? 'Ubah Siswa' : 'Tambah Siswa') + ' · ' + sekolah.nama, isi: '<form id="f-sis" style="display:grid;gap:16px" novalidate><div class="dua-kolom">' +
      '<div class="isian"><label>NISN <span class="wajib">*</span></label><input class="inp" name="nisn" inputmode="numeric" maxlength="20" value="' + esc(r.nisn || '') + '"></div>' +
      '<div class="isian"><label>Kelas <span class="wajib">*</span></label><input class="inp" name="kelas" list="dl-kelas" maxlength="30" placeholder="Contoh: 7A" value="' + esc(r.kelas || '') + '"><datalist id="dl-kelas">' + kelas.map(function (k) { return '<option value="' + esc(k) + '">'; }).join('') + '</datalist></div></div>' +
      '<div class="isian"><label>Nama Lengkap <span class="wajib">*</span></label><input class="inp" name="nama" maxlength="120" value="' + esc(r.nama || '') + '"></div>' +
      '<div class="isian"><label>Wali Kelas</label><input class="inp" name="waliKelas" maxlength="120" value="' + esc(r.waliKelas || '') + '"></div><button type="submit" hidden></button></form>',
      kaki: '<button class="tbl" type="button" data-tutup>Batal</button><button class="tbl utama" type="button" id="smp-sis">Simpan</button>' });
    var f = $('#f-sis', md.el), simpan = function () {
      var o = isiForm(f); o.id = r.id || ''; o.sekolahId = sekolah.id;
      var b = $('#smp-sis', md.el); C.sibuk(b, true);
      T('siswa.simpan', o, { sesudah: [['siswa.list', { sekolahId: sekolah.id }]] }).then(function () { md.tutup(); C.toast('Data siswa tersimpan', 'ok'); Router.muatUlang(); },
        function (er) { C.sibuk(b, false); tandaiSalah(f, er); C.toast(er.message, 'salah'); });
    };
    $('#smp-sis', md.el).onclick = simpan; f.onsubmit = function (e) { e.preventDefault(); simpan(); };
  }

  /* ---------- impor siswa: tempel dari Excel / unggah CSV → pratinjau → simpan */
  function uraiTabel(teks) {
    var baris = String(teks || '').replace(/\r/g, '').split('\n').filter(function (b) { return b.trim(); });
    if (!baris.length) return [];
    var pemisah = baris[0].indexOf('\t') > -1 ? '\t' : (baris[0].split(';').length > baris[0].split(',').length ? ';' : ',');
    var sel = function (b) {
      if (pemisah === '\t') return b.split('\t').map(function (x) { return x.trim(); });
      var out = [], cur = '', kutip = false;
      for (var i = 0; i < b.length; i++) { var ch = b[i]; if (ch === '"') { if (kutip && b[i + 1] === '"') { cur += '"'; i++; } else kutip = !kutip; } else if (ch === pemisah && !kutip) { out.push(cur.trim()); cur = ''; } else cur += ch; }
      out.push(cur.trim()); return out;
    };
    var data = baris.map(sel), head = data[0].map(function (h) { return h.toLowerCase().replace(/[^a-z]/g, ''); }), peta = { nisn: 0, nama: 1, kelas: 2, waliKelas: 3 };
    if (head.some(function (h) { return h === 'nisn' || h === 'nama' || h.indexOf('nama') === 0; })) {
      peta = { nisn: head.findIndex(function (h) { return h.indexOf('nisn') > -1 || h === 'nis'; }), nama: head.findIndex(function (h) { return h.indexOf('nama') === 0 && h.indexOf('wali') === -1; }),
        kelas: head.findIndex(function (h) { return h.indexOf('kelas') === 0 || h === 'rombel'; }), waliKelas: head.findIndex(function (h) { return h.indexOf('wali') > -1; }) };
      data = data.slice(1);
    }
    return data.map(function (r) { return { nisn: (r[peta.nisn] || '').replace(/^'/, ''), nama: r[peta.nama] || '', kelas: r[peta.kelas] || '', waliKelas: peta.waliKelas > -1 ? (r[peta.waliKelas] || '') : '' }; });
  }
  function cekBaris(rows) {
    var lihat = {};
    return rows.map(function (r) {
      var nisn = r.nisn.trim(); if (/^\d+$/.test(nisn) && nisn.length < 10) nisn = ('0000000000' + nisn).slice(-10);
      var x = { nisn: nisn, nama: r.nama.trim(), kelas: r.kelas.trim().toUpperCase().replace(/\s+/g, ' '), waliKelas: r.waliKelas.trim() };
      x.galat = !x.nisn ? 'NISN kosong' : !/^[0-9A-Za-z.-]{4,20}$/.test(x.nisn) ? 'NISN tidak valid' : !x.nama ? 'Nama kosong' : !x.kelas ? 'Kelas kosong' : lihat[x.nisn] ? 'NISN ganda' : '';
      if (!x.galat) lihat[x.nisn] = 1;
      return x;
    });
  }
  function modalImpor(sekolah) {
    var rows = [], tab = 'tempel';
    var md = C.modal({ lebar: true, judul: 'Impor Data Siswa · ' + sekolah.nama, tanpaFokus: true, isi: '<div class="langkah" style="margin:-22px -24px 0"><span class="aktif" id="lk1"><i>1</i>Tempel / Unggah</span>' + ikon('panah', 'k') + '<span id="lk2"><i>2</i>Pratinjau</span>' + ikon('panah', 'k') + '<span id="lk3"><i>3</i>Simpan</span></div>' +
      '<div class="tab"><button type="button" class="aktif" data-tab="tempel">Tempel dari Excel</button><button type="button" data-tab="csv">Unggah CSV</button></div>' +
      '<div id="area-tempel"><div class="zona-tempel"><textarea class="inp" id="tempel" placeholder="Di Excel/Google Sheets, blok kolom NISN, Nama, Kelas (dan Wali Kelas bila ada), salin (Ctrl+C), lalu tempel di sini (Ctrl+V)."></textarea></div></div>' +
      '<div id="area-csv" hidden><div class="zona-tempel" style="padding:26px;text-align:center"><input type="file" id="berkas" accept=".csv,text/csv,.txt"><div class="redup kecil" style="margin-top:8px">Kolom: NISN, Nama, Kelas, Wali Kelas (baris judul boleh ada). <a href="#" id="contoh">Unduh contoh CSV</a></div></div></div>' +
      '<div id="pratinjau"></div>',
      kaki: '<span class="kiri" id="ringkas-impor"></span><button class="tbl" type="button" data-tutup>Batal</button><button class="tbl utama" type="button" id="b-simpan-impor" disabled>Simpan</button>' });
    var m = md.el, sedang = 0;
    var proses = C.debounce(function (teks) {
      rows = cekBaris(uraiTabel(teks));
      var valid = rows.filter(function (r) { return !r.galat; }), salah = rows.length - valid.length, id = ++sedang;
      $('#lk2', m).classList.toggle('aktif', rows.length > 0);
      $('#pratinjau', m).innerHTML = !rows.length ? '' : '<div style="display:flex;justify-content:space-between;margin-bottom:10px"><b>Pratinjau Data</b><span class="redup">Menampilkan ' + Math.min(rows.length, 60) + ' dari ' + rows.length + ' baris</span></div>' +
        '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>NISN</th><th>Nama</th><th>Kelas</th><th>Wali Kelas</th><th>Status</th></tr></thead><tbody>' +
        rows.slice().sort(function (a, b) { return (b.galat ? 1 : 0) - (a.galat ? 1 : 0); }).slice(0, 60).map(function (r) { return '<tr' + (r.galat ? ' class="baris-salah"' : '') + '><td class="mono">' + esc(r.nisn) + '</td><td>' + esc(r.nama) + '</td><td>' + esc(r.kelas || '—') + '</td><td>' + esc(r.waliKelas || '—') + '</td><td>' + (r.galat ? '<span class="pil merah">' + esc(r.galat) + '</span>' : '<span class="pil biru">Valid</span>') + '</td></tr>'; }).join('') + '</tbody></table></div>';
      $('#ringkas-impor', m).innerHTML = rows.length ? '<b>' + valid.length + ' baris valid</b>' + (salah ? ' · <span style="color:var(--merah)">' + salah + ' baris bermasalah</span>' : '') : '';
      var b = $('#b-simpan-impor', m); b.disabled = !valid.length; b.textContent = 'Simpan ' + valid.length + ' Siswa';
      if (valid.length) T('siswa.impor', { sekolahId: sekolah.id, rows: valid, dryRun: true }, { diam: true, tanpaTandai: true }).then(function (r) {
        if (id !== sedang) return; $('#ringkas-impor', m).insertAdjacentHTML('beforeend', '<span class="redup"> · ' + r.baru + ' baru, ' + r.diperbarui + ' diperbarui</span>'); }, function () { });
    }, 250);
    $('#tempel', m).addEventListener('input', function () { proses(this.value); });
    $$('[data-tab]', m).forEach(function (b) { b.onclick = function () { tab = b.getAttribute('data-tab'); $$('[data-tab]', m).forEach(function (x) { x.classList.toggle('aktif', x === b); }); $('#area-tempel', m).hidden = tab !== 'tempel'; $('#area-csv', m).hidden = tab !== 'csv'; }; });
    $('#berkas', m).onchange = function () { var f = this.files[0]; if (!f) return; var rd = new FileReader(); rd.onload = function () { proses(String(rd.result)); }; rd.readAsText(f); };
    $('#contoh', m).onclick = function (e) { e.preventDefault(); var a = el('<a download="contoh-siswa.csv"></a>'); a.href = URL.createObjectURL(new Blob(['NISN,Nama,Kelas,Wali Kelas\n0012345678,Ahmad Fauzi,7A,Ibu Siti Aminah\n0012345679,Budi Santoso,7A,Ibu Siti Aminah\n'], { type: 'text/csv' })); a.click(); };
    setTimeout(function () { if (window.innerWidth > 700) $('#tempel', m).focus(); }, 60);
    $('#b-simpan-impor', m).onclick = function () {
      var b = this, valid = rows.filter(function (r) { return !r.galat; }); C.sibuk(b, true); $('#lk3', m).classList.add('aktif');
      T('siswa.impor', { sekolahId: sekolah.id, rows: valid }, { sesudah: [['siswa.list', { sekolahId: sekolah.id }], ['inti', {}]] }).then(function (r) {
        md.tutup(); C.toast('Impor selesai: ' + r.baru + ' siswa baru, ' + r.diperbarui + ' diperbarui', 'ok');
        HST.siswa = HST.siswa || {}; HST.siswa.sekolah = sekolah.id; Router.muatUlang();
      }, function (er) { C.sibuk(b, false); C.toast(er.message, 'salah'); });
    };
  }

  /* =====================================================================
   * SESI FOTO — daftar, buat baru, detail
   * ===================================================================== */
  Halaman.sesi = { judul: 'Sesi Foto', muat: function () { return [['inti', {}]]; },
    render: function (ctx) {
      var h = hst('sesi', { q: '' });
      return Q('inti').then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = kepala('Sesi Foto', 'Satu sesi = satu folder Google Drive berisi foto siswa satu sekolah.', '<a class="tbl utama" href="#/sesi/baru">' + ikon('tambah') + 'Sesi Baru</a>') +
          '<div class="alat"><div class="cari">' + ikon('cari') + '<input class="inp" id="q-ses" placeholder="Cari sesi atau sekolah..." value="' + esc(h.q) + '"></div></div><div id="t-ses"></div>';
        var gambar = function () {
          var rows = d.sesi.filter(function (s) { return !h.q || C.cocok(s.nama + ' ' + s.sekolah, h.q); });
          $('#t-ses', ctx.el).innerHTML = !d.sesi.length ? kosong('kamera', 'Belum ada sesi foto', 'Unggah foto ke satu folder Google Drive, lalu buat sesi dan tempel link foldernya.', '<a class="tbl utama" href="#/sesi/baru">' + ikon('tambah') + 'Buat Sesi</a>') :
            '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Nama Sesi</th><th>Sekolah</th><th>Tanggal Foto</th><th>Berlaku s.d.</th><th style="min-width:160px">Progres</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody>' +
            rows.map(function (s) { return '<tr><td class="tebal"><a href="#/sesi/' + esc(s.id) + '" style="color:inherit">' + esc(s.nama) + '</a></td><td>' + esc(s.sekolah) + '</td><td>' + esc(C.tgl(s.tanggalFoto)) + '</td><td>' + esc(C.tgl(s.kedaluwarsa)) + '</td>' +
              '<td><div style="display:flex;gap:10px;align-items:center"><div class="batang" style="flex:1;height:6px"><i style="width:' + s.persen + '%"></i></div><span class="kecil">' + s.ditandai + '/' + s.total + '</span></div></td><td>' + pilStatusSesi(s.status) + '</td>' +
              '<td class="aksi"><button class="tbl hantu ik" type="button" data-salin="' + esc(s.token) + '" title="Salin link penandaan">' + ikon('salin') + '</button><a class="tbl hantu ik" href="#/sesi/' + esc(s.id) + '" title="Detail">' + ikon('panah') + '</a></td></tr>'; }).join('') + '</tbody></table></div>';
        };
        gambar();
        $('#q-ses', ctx.el).addEventListener('input', function () { h.q = this.value; gambar(); });
        ctx.el.addEventListener('click', aksiSalinLink);
      });
    } };

  Halaman.sesiBaru = { judul: 'Sesi Foto Baru', menu: 'sesi', kerangka: 'form', muat: function () { return [['inti', {}]]; },
    render: function (ctx) {
      return Q('inti').then(function (d) {
        if (ctx.basi()) return;
        ctx.judul('<a href="#/sesi" class="remah">Sesi Foto ' + ikon('kanan', 'k') + '</a> <b style="font-weight:600">Sesi Baru</b>');
        var bulan = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10), hariIni = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        ctx.el.innerHTML = '<div style="max-width:950px;width:100%;margin:0 auto;display:grid;gap:8px"><a href="#/sesi" class="redup" style="display:inline-flex;gap:8px;align-items:center">' + ikon('kembali', 'k') + 'Kembali</a><h1 style="font-size:28px;font-weight:700">Sesi Foto Baru</h1></div>' +
          (!d.sekolah.length ? kosong('toga', 'Tambahkan sekolah dulu', 'Setiap sesi foto milik satu sekolah.', '<a class="tbl utama" href="#/sekolah">Ke halaman Sekolah</a>') :
          '<form class="kartu form-kartu" id="f-ses" novalidate><div class="form-bagian">Info Sesi</div><div class="dua-kolom">' +
          '<div class="isian"><label>Sekolah <span class="wajib">*</span></label><select class="inp" name="sekolahId">' + opsi(d.sekolah.map(function (s) { return { v: s.id, l: s.nama }; }), ctx.q.sekolah || '', 'Pilih sekolah...') + '</select></div>' +
          '<div class="isian"><label>Nama Sesi <span class="wajib">*</span></label><input class="inp" name="nama" maxlength="120" placeholder="Contoh: Foto Kartu Pelajar 2027"></div>' +
          '<div class="isian"><label>Tanggal Foto</label><input class="inp" type="date" name="tanggalFoto" value="' + hariIni + '"></div>' +
          '<div class="isian"><label>Link Berlaku Sampai <span class="wajib">*</span></label><input class="inp" type="date" name="kedaluwarsa" value="' + bulan + '"></div></div>' +
          '<div class="form-bagian">Folder Foto</div><div class="isian"><label>Link Folder Google Drive <span class="wajib">*</span></label><div style="display:flex;gap:10px;flex-wrap:wrap"><div class="cari" style="flex:1;min-width:240px">' + ikon('drive') + '<input class="inp" name="link" placeholder="https://drive.google.com/drive/folders/..." spellcheck="false"></div><button class="tbl" type="button" id="cek-folder" style="height:44px">Cek Folder</button></div><div id="hasil-folder"></div>' +
          '<div class="redup kecil">Folder harus ada di Google Drive akun pemilik aplikasi. Folder tidak perlu dibagikan ke publik.</div></div>' +
          '<div class="form-bagian">Catatan</div><textarea class="inp" name="catatan" maxlength="500" placeholder="Tambahkan catatan atau instruksi khusus untuk sesi foto ini (opsional)..."></textarea><button type="submit" hidden></button></form>' +
          '<div class="bar-lengket"><div class="dalam"><a class="tbl" href="#/sesi">Batal</a><button class="tbl utama" type="button" id="smp-ses">Simpan &amp; Buat Link</button></div></div>');
        var f = $('#f-ses', ctx.el); if (!f) return;
        $('#cek-folder', ctx.el).onclick = function () {
          var b = this, link = f.link.value.trim(), out = $('#hasil-folder', ctx.el);
          if (!link) return tandaiSalah(f, { fields: { link: 'Tempel link folder dulu.' } });
          C.sibuk(b, true); out.innerHTML = '';
          T('sesi.cekFolder', { link: link }, { tanpaTandai: true }).then(function (r) { C.sibuk(b, false); tandaiSalah(f, {}); out.innerHTML = '<div class="pesan-ok">' + ikon('centangLingkar', 'k') + 'Folder terbaca: <b>' + esc(r.nama) + '</b> · ' + r.jumlah + ' foto ditemukan</div>'; },
            function (er) { C.sibuk(b, false); out.innerHTML = '<div class="pesan-salah">' + ikon('seru', 'k') + esc(er.message) + '</div>'; });
        };
        var simpan = function () {
          var o = isiForm(f), b = $('#smp-ses', ctx.el), salah = {};
          if (!o.sekolahId) salah.sekolahId = 'Pilih sekolah.'; if (!o.nama) salah.nama = 'Nama sesi wajib diisi.'; if (!o.kedaluwarsa) salah.kedaluwarsa = 'Isi tanggal berlaku link.'; if (!o.link) salah.link = 'Tempel link folder Google Drive.';
          if (Object.keys(salah).length) return tandaiSalah(f, { fields: salah });
          C.sibuk(b, true);
          T('sesi.simpan', o, { sesudah: [['inti', {}]] }).then(function (r) { C.toast('Sesi dibuat · ' + r.jumlah + ' foto tercatat', 'ok'); siapkanFoto(r.id); location.hash = '#/sesi/' + r.id + '?baru=1'; },
            function (er) { C.sibuk(b, false); tandaiSalah(f, er); C.toast(er.message, 'salah'); });
        };
        $('#smp-ses', ctx.el).onclick = simpan; f.onsubmit = function (e) { e.preventDefault(); simpan(); };
      });
    } };

  Halaman.sesiDetail = { judul: 'Detail Sesi', menu: 'sesi', kerangka: 'kartu', muat: function (r) { return [['sesi.detail', { id: r.arg }]]; },
    render: function (ctx) {
      var id = ctx.arg;
      return Q('sesi.detail', { id: id }).then(function (d) {
        if (ctx.basi()) return;
        var s = d.sesi, st = d.stats, ss = d.siswa || { total: 0, punya: 0, belum: 0, ganda: 0, fotoGanda: 0, fotoLuar: 0 }, link = linkWali(s.token);
        ctx.judul('<span class="remah"><a href="#/sesi" class="redup">Sesi Foto</a> ' + ikon('kanan', 'k') + ' <b>Detail Sesi</b></span>');
        ctx.el.innerHTML = kepala(esc(s.nama), esc(s.sekolah) + (s.tanggalFoto ? ' · ' + esc(C.tgl(s.tanggalFoto)) : ''), '<button class="tbl" type="button" id="b-ubah">' + ikon('pensil', 'k') + 'Ubah Sesi</button>', ' <span style="vertical-align:middle;font-size:0">' + (s.status === 'Aktif' ? '<span class="pil hijau">Sesi Aktif</span>' : pilStatusSesi(s.status)) + '</span>') +
          '<div class="kartu-link"><div class="label"><b>' + ikon('tautan', 'k') + ' Link Penandaan</b></div><div class="baris"><input class="inp" readonly value="' + esc(link) + '" id="inp-link"><button class="tbl utama" type="button" id="b-salin">' + ikon('salin', 'k') + 'Salin Link</button>' +
          '<button class="tbl hantu" type="button" data-link="perpanjang">Perpanjang</button><button class="tbl hantu" type="button" data-link="baru">Buat Link Baru</button>' + (s.status === 'Nonaktif' ? '<button class="tbl hantu" type="button" data-link="aktif">Aktifkan</button>' : '<button class="tbl hantu teks-merah" type="button" data-link="nonaktif">Nonaktifkan</button>') + '</div>' +
          '<div class="redup kecil">Berlaku s.d. ' + esc(C.tgl(s.kedaluwarsa)) + ' · Bagikan link ini (mis. ke grup WhatsApp guru). Siapa pun yang punya link bisa melihat dan menandai foto sampai tanggal tersebut, tanpa login. Dibuka di ' + d.perangkat + ' perangkat' + (d.terakhirAktif ? ', terakhir aktif ' + esc(C.tglJam(d.terakhirAktif)) : '') + '.</div></div>' +
          '<h2 class="sub-judul">Foto</h2><div class="statistik">' + [['galeri', st.total, 'Total Foto', ''], ['centangLingkar', st.ditandai, 'Foto Ditandai', ''], ['titik', st.belum, 'Foto Belum Ditandai', ''], ['segitiga', st.dilewatiSemua, 'Dilewati Semua', st.dilewatiSemua ? 'kuning' : '']].map(kartuStat).join('') + '</div>' +
          '<h2 class="sub-judul">Siswa</h2><div class="statistik">' + [['siswa', ss.total, 'Total Siswa', ''], ['orangCek', ss.punya, 'Siswa Sudah Ada Foto', ''], ['orang', ss.belum, 'Siswa Belum Ada Foto', ss.belum ? 'merah' : ''], ['salin', ss.ganda, 'Siswa Foto Ganda', ss.ganda ? 'kuning' : '']].map(kartuStat).join('') + '</div>' +
          (st.kartu ? '<div class="redup kecil" style="margin:-4px 0 10px">' + ikon('qr', 'k') + ' ' + st.kartu + ' foto kartu QR tidak dihitung sebagai foto siswa.</div>' : '') + '<div class="cocokkan">' + ikon('info', 'k') + '<span><b>' + st.ditandai + ' foto ditandai</b> = ' + ss.punya + ' siswa (1 foto pertama tiap siswa)' + (ss.fotoGanda ? ' + ' + ss.fotoGanda + ' foto tambahan milik ' + ss.ganda + ' siswa yang fotonya lebih dari satu' : '') + (ss.fotoLuar ? ' + ' + ss.fotoLuar + ' foto milik siswa yang sudah dinonaktifkan' : '') + '.' + (ss.ganda ? ' <a href="#/rekap?sesi=' + esc(id) + '&status=ganda">Lihat foto ganda</a>' : '') + '</span></div>' +
          '<div class="bar-aksi"><button class="tbl" type="button" id="b-pindai">' + ikon('ulang', 'k') + 'Pindai Ulang Folder</button><button class="tbl" type="button" id="b-qr">' + ikon('qr', 'k') + 'Pindai Kartu QR</button><a class="tbl" href="#/periksa?sesi=' + esc(id) + '">' + ikon('periksa', 'k') + 'Periksa Foto</a>' +
          '<a class="tbl" href="#/rekap?sesi=' + esc(id) + '">' + ikon('rekap', 'k') + 'Rekap</a><button class="tbl utama" type="button" id="b-ganti">' + ikon('pensil', 'k') + 'Ganti Nama File' + (st.perluGanti ? ' (' + st.perluGanti + ')' : '') + '</button>' +
          (st.diganti ? '<button class="tbl hantu kanan" type="button" id="b-kembali">Kembalikan Nama Asli</button>' : '') + '</div>' +
          '<h2 class="sub-judul">Progres Siswa per Kelas</h2>' + (d.perKelas.length ? '<div class="tabel-bungkus"><table class="tabel tumpuk"><thead><tr><th>Kelas</th><th>Jumlah Siswa</th><th>Sudah Ada Foto</th><th>Belum Ada Foto</th><th style="min-width:200px">Progres</th><th class="aksi">Aksi</th></tr></thead><tbody>' +
            d.perKelas.map(function (k) { return '<tr><td class="tebal" data-l="Kelas">' + esc(k.kelas) + '</td><td data-l="Jumlah Siswa">' + k.siswa + '</td><td data-l="Sudah Ada Foto">' + k.punya + (k.ganda ? ' <span class="pil kuning" title="siswa dengan lebih dari 1 foto">' + k.ganda + ' ganda</span>' : '') + '</td><td data-l="Belum Ada Foto">' + k.belum + '</td><td data-l="Progres"><div style="display:flex;gap:10px;align-items:center"><div class="batang" style="flex:1;height:6px"><i style="width:' + k.persen + '%"></i></div><span class="kecil">' + k.persen + '%</span></div></td><td class="aksi"><a href="#/rekap?sesi=' + esc(id) + '&kelas=' + encodeURIComponent(k.kelas) + '">Lihat</a></td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td class="tebal" data-l="">Total</td><td data-l="Jumlah Siswa">' + ss.total + '</td><td data-l="Sudah Ada Foto">' + ss.punya + '</td><td data-l="Belum Ada Foto">' + ss.belum + '</td><td data-l="Progres"><span class="kecil">' + (ss.total ? Math.round(ss.punya / ss.total * 100) : 0) + '%</span></td><td></td></tr></tfoot></table></div>'
            : kosong('siswa', 'Belum ada data siswa untuk sekolah ini', 'Impor data siswa agar penanda bisa memilih nama.', '<a class="tbl utama" href="#/siswa?sekolah=' + esc(s.sekolahId) + '">Impor Data Siswa</a>')) +
          '';
        $('#b-salin', ctx.el).onclick = function () { C.salin(link, 'Link penandaan'); };
        $('#inp-link', ctx.el).onclick = function () { this.select(); };
        var muatUlang = function () { return [['sesi.detail', { id: id }], ['inti', {}]]; };
        $$('[data-link]', ctx.el).forEach(function (b) { b.onclick = function () { aksiLink(s, b.getAttribute('data-link'), muatUlang()); }; });
        $('#b-pindai', ctx.el).onclick = function () { var b = this; C.sibuk(b, true); T('sesi.pindai', { id: id }, { sesudah: muatUlang() }).then(function (r) { if (r.baru) siapkanFoto(id); C.toast(r.baru ? r.baru + ' foto baru ditambahkan' : 'Tidak ada foto baru di folder', r.baru ? 'ok' : 'info'); Router.muatUlang(); }, function (er) { C.sibuk(b, false); C.toast(er.message, 'salah'); }); };
        $('#b-ganti', ctx.el).onclick = function () { modalGantiNama(id); };
        $('#b-qr', ctx.el).onclick = function () { modalPindaiQR(id); };
        var bk = $('#b-kembali', ctx.el); if (bk) bk.onclick = function () { kembalikanNama(id, bk); };
        $('#b-ubah', ctx.el).onclick = function () { formUbahSesi(s); };
        if (ctx.q.baru) ctx.nanti = function () { C.toast('Salin link di atas lalu bagikan ke guru', 'info'); history.replaceState(null, '', '#/sesi/' + id); };
      });
    } };
  /* siapkan foto sesi di cache server di latar, agar link langsung cepat saat dibuka penanda */
  function siapkanFoto(sesiId) { C.API.panggil('foto.siapkan', { sesiId: sesiId }, { diam: true, tanpaTandai: true, batasMs: 60000 }).catch(function () { }); }
  function aksiLink(s, aksi, sesudah) {
    var jalan = function (extra) { T('sesi.link', Object.assign({ id: s.id, aksi: aksi }, extra || {}), { sesudah: sesudah }).then(function () { C.toast(aksi === 'baru' ? 'Link baru dibuat. Link lama tidak berlaku lagi.' : aksi === 'nonaktif' ? 'Link dinonaktifkan' : aksi === 'aktif' ? 'Link diaktifkan' : 'Masa berlaku diperpanjang', 'ok'); Router.muatUlang(); }, function (er) { C.toast(er.message, 'salah'); }); };
    if (aksi === 'baru') return C.konfirmasi('Buat link baru? Link lama langsung tidak berlaku, jadi Anda perlu membagikan link baru.', { ya: 'Buat Link Baru' }).then(function (y) { if (y) jalan(); });
    if (aksi === 'nonaktif') return C.konfirmasi('Nonaktifkan link? Link tidak bisa dibuka sampai diaktifkan lagi.', { ya: 'Nonaktifkan', bahaya: true }).then(function (y) { if (y) jalan(); });
    if (aksi === 'aktif') return jalan();
    var md = C.modal({ judul: 'Perpanjang Link', isi: '<div class="isian"><label>Berlaku sampai</label><input class="inp" type="date" id="tgl-baru" value="' + esc(String(s.kedaluwarsa).slice(0, 10)) + '"></div>', kaki: '<button class="tbl" type="button" data-tutup>Batal</button><button class="tbl utama" type="button" id="ok-tgl">Simpan</button>' });
    $('#ok-tgl', md.el).onclick = function () { var v = $('#tgl-baru', md.el).value; if (!v) return; md.tutup(); jalan({ kedaluwarsa: v }); };
  }
  function formUbahSesi(s) {
    var md = C.modal({ judul: 'Ubah Sesi', isi: '<form id="f-us" style="display:grid;gap:16px" novalidate><div class="isian"><label>Nama Sesi</label><input class="inp" name="nama" value="' + esc(s.nama) + '"></div><div class="dua-kolom">' +
      '<div class="isian"><label>Tanggal Foto</label><input class="inp" type="date" name="tanggalFoto" value="' + esc(String(s.tanggalFoto || '').slice(0, 10)) + '"></div><div class="isian"><label>Link Berlaku Sampai</label><input class="inp" type="date" name="kedaluwarsa" value="' + esc(String(s.kedaluwarsa).slice(0, 10)) + '"></div></div>' +
      '<div class="isian"><label>Catatan</label><textarea class="inp" name="catatan">' + esc(s.catatan || '') + '</textarea></div></form>', kaki: '<button class="tbl" type="button" data-tutup>Batal</button><button class="tbl utama" type="button" id="ok-us">Simpan</button>' });
    $('#ok-us', md.el).onclick = function () { var b = this, o = isiForm($('#f-us', md.el)); o.id = s.id; C.sibuk(b, true);
      T('sesi.simpan', o, { sesudah: [['sesi.detail', { id: s.id }], ['inti', {}]] }).then(function () { md.tutup(); C.toast('Sesi diperbarui', 'ok'); Router.muatUlang(); }, function (er) { C.sibuk(b, false); C.toast(er.message, 'salah'); }); };
  }
  function modalGantiNama(sesiId) {
    var md = C.modal({ judul: 'Pratinjau Ganti Nama File', lebar: true, tetap: true, isi: '<div id="gn-isi"><div class="sk sk-baris"></div><div class="sk sk-baris"></div><div class="sk sk-baris"></div></div>', kaki: '<button class="tbl hantu" type="button" data-tutup id="gn-batal">Batal</button><button class="tbl utama" type="button" id="gn-mulai" disabled>Mulai Ganti Nama</button>' });
    var m = md.el, total = 0, jalan = false;
    C.API.panggil('rename.pratinjau', { sesiId: sesiId }).then(function (r) {
      total = r.total;
      $('#gn-isi', m).innerHTML = !total ? '<div class="kosong">' + ikon('centangLingkar', 'xl') + '<b>Tidak ada file yang perlu diganti nama</b><div>Tandai foto dulu, atau semua file sudah memakai nama siswa.</div></div>' :
        '<div class="tabel-bungkus"><div class="ganti-baris" style="background:var(--permukaan);font-weight:600"><span>Nama Lama</span><span></span><span>Nama Baru</span></div><div style="max-height:46vh;overflow:auto">' +
        r.contoh.map(function (x) { return '<div class="ganti-baris"><s class="mono">' + esc(x.lama) + '</s>' + ikon('panah', 'k') + '<span class="mono" style="font-size:14px">' + esc(x.baru) + '</span></div>'; }).join('') + (total > r.contoh.length ? '<div class="ganti-baris redup">… dan ' + (total - r.contoh.length) + ' file lainnya</div>' : '') + '</div></div>' +
        '<div><div class="progres-baris" style="margin:0"><span>Progres Penamaan</span><b id="gn-prog">0 / ' + total + ' file</b></div><div class="batang tebal" style="margin-bottom:0"><i id="gn-bar" style="width:0"></i></div></div>' +
        '<div class="redup kecil">Nama file di Google Drive akan diganti. Bisa dikembalikan lewat tombol "Kembalikan Nama Asli".</div>';
      $('#gn-mulai', m).disabled = !total;
    }, function (er) { $('#gn-isi', m).innerHTML = '<div class="pesan-salah">' + esc(er.message) + '</div>'; });
    $('#gn-mulai', m).onclick = function () {
      var b = this, selesai = 0, gagal = []; jalan = true; C.sibuk(b, true); $('#gn-batal', m).disabled = true;
      var putaran = function () {
        return C.API.panggil('rename.jalan', { sesiId: sesiId }, { diam: true, batasMs: 90000 }).then(function (r) {
          selesai += r.selesai; gagal = r.gagal || [];
          var t = Math.max(total, selesai + r.sisa + gagal.length);
          $('#gn-prog', m).textContent = selesai + ' / ' + t + ' file'; $('#gn-bar', m).style.width = Math.round(selesai / Math.max(1, t) * 100) + '%';
          if (r.sisa > 0 && r.selesai > 0) return putaran();
        });
      };
      putaran().then(function () {
        C.Data.setelahTulis(); Router.muatUlang();
        if (!gagal.length) { C.toast(selesai + ' file berhasil diganti nama', 'ok'); md.tutup(); return; }
        laporGagal(m, selesai, gagal, b);                                 // modal tetap terbuka dengan alasan yang jelas
      }, function (er) {
        C.Data.setelahTulis(); C.sibuk(b, false); $('#gn-batal', m).disabled = false;
        laporGagal(m, selesai, [{ file: '(server)', alasan: er.message }], b);
      });
    };
  }
  /* tampilkan daftar file yang gagal + alasannya, dikelompokkan per alasan */
  function laporGagal(m, selesai, gagal, btn) {
    var grup = {}; gagal.forEach(function (g) { (grup[g.alasan] = grup[g.alasan] || []).push(g.file); });
    var kotak = $('#gn-gagal', m) || (function () { var d = el('<div id="gn-gagal"></div>'); $('#gn-isi', m).prepend(d); return d; })();
    kotak.innerHTML = '<div class="cocokkan" style="margin:0 0 14px;background:var(--merah-baris);border-color:#F5B5B5;color:var(--merah-tua)">' + ikon('seru', 'k') + '<div><b>' + (selesai ? selesai + ' file berhasil, ' : '') + gagal.length + ' file gagal diganti nama.</b>' +
      Object.keys(grup).map(function (al) { return '<div style="margin-top:8px">' + esc(al) + '<div class="mono" style="font-size:12.5px;margin-top:4px;color:var(--abu-tua)">' + grup[al].slice(0, 8).map(esc).join(', ') + (grup[al].length > 8 ? ' … +' + (grup[al].length - 8) : '') + '</div></div>'; }).join('') + '</div></div>';
    C.sibuk(btn, false); btn.textContent = 'Coba Lagi'; $('#gn-batal', m).disabled = false; $('#gn-batal', m).textContent = 'Tutup';
    $('#gn-isi', m).scrollTop = 0;
  }
  function kembalikanNama(sesiId, btn) {
    C.konfirmasi('Kembalikan semua file di sesi ini ke nama aslinya (mis. IMG_0231.jpg)?', { ya: 'Kembalikan' }).then(function (ya) {
      if (!ya) return; C.sibuk(btn, true); var n = 0;
      var gagal = [], putaran = function () { return C.API.panggil('rename.kembali', { sesiId: sesiId }, { batasMs: 90000 }).then(function (r) { n += r.selesai; gagal = r.gagal || []; if (r.sisa > 0 && r.selesai > 0) return putaran(); }); };
      putaran().then(function () { C.Data.setelahTulis(); if (gagal.length) C.toast(n + ' file dikembalikan, ' + gagal.length + ' gagal: ' + gagal[0].alasan, 'salah'); else C.toast(n + ' file dikembalikan ke nama asli', 'ok'); Router.muatUlang(); }, function (er) { C.Data.setelahTulis(); C.sibuk(btn, false); C.toast(er.message, 'salah'); });
    });
  }

  /* =====================================================================
   * PERIKSA FOTO
   * ===================================================================== */
  function pilihSesiAwal(inti, id) { if (id && inti.sesi.some(function (s) { return s.id === id; })) return id; var a = inti.sesi.find(function (s) { return s.status === 'Aktif'; }) || inti.sesi[0]; return a ? a.id : ''; }
  Halaman.periksa = { judul: 'Periksa Foto', kerangka: 'grid', muat: function (r) { var s = (r && r.q.sesi) || (HST.periksa || {}).sesi; return [['inti', {}]].concat(s ? [['foto.list', { sesiId: s }]] : []); },
    render: function (ctx) {
      var h = hst('periksa', { sesi: '', kelas: '', status: '', penanda: '', pilih: '' });
      return Q('inti').then(function (inti) {
        if (ctx.basi()) return;
        var awal = pilihSesiAwal(inti, ctx.q.sesi || h.sesi); if (awal !== h.sesi) { h.sesi = awal; h.kelas = ''; h.pilih = ''; }
        if (!h.sesi) { ctx.el.innerHTML = kepala('Periksa Foto') + kosong('kamera', 'Belum ada sesi foto', '', '<a class="tbl utama" href="#/sesi/baru">Buat Sesi</a>'); return; }
        return Q('foto.list', { sesiId: h.sesi }).then(function (d) {
          if (ctx.basi()) return;
          var cocokF = function (r) {
            if (h.kelas && r.kelas !== h.kelas) return false;
            if (h.penanda && r.ditandaiOleh !== h.penanda) return false;
            if (h.status === 'belum') return r.status === 'Belum';
            if (h.status === 'ditandai') return r.status === 'Ditandai';
            if (h.status === 'diganti') return r.status === 'Diganti Nama';
            if (h.status === 'dilewati') return r.dilewatiSemua;
            if (h.status === 'kartu') return r.status === 'Kartu';
            return true;
          };
          ctx.el.innerHTML = kepala('Periksa Foto', '', '', ' <span class="pil biru" style="vertical-align:middle;height:28px;font-size:13.5px;font-weight:500">' + d.rows.length + ' Foto</span>') +
            '<div class="kartu kartu-filter"><div class="isian"><label>Sesi</label><select class="inp" id="pf-sesi">' + opsi(inti.sesi.map(function (s) { return { v: s.id, l: s.nama + ' · ' + s.sekolah }; }), h.sesi) + '</select></div>' +
            '<div class="isian"><label>Kelas</label><select class="inp" id="pf-kelas">' + opsi(d.kelas.map(function (k) { return { v: k, l: 'Kelas ' + k }; }), h.kelas, 'Semua Kelas') + '</select></div>' +
            '<div class="isian"><label>Status</label><select class="inp" id="pf-status">' + opsi([{ v: 'belum', l: 'Belum Ditandai' }, { v: 'ditandai', l: 'Ditandai' }, { v: 'diganti', l: 'Diganti Nama' }, { v: 'dilewati', l: 'Dilewati Semua' }, { v: 'kartu', l: 'Foto Kartu QR' }], h.status, 'Semua Status') + '</select></div>' +
            '<button class="tbl" type="button" id="pf-reset" style="height:42px">' + ikon('ulang', 'k') + 'Reset Filter</button></div>' +
            '<div class="periksa"><div id="pf-grid"></div><div class="kartu panel-detail" id="pf-panel"></div></div>';
          var grid = $('#pf-grid', ctx.el), panel = $('#pf-panel', ctx.el);
          var gambarGrid = function () {
            var rows = d.rows.filter(cocokF);
            if (!rows.some(function (r) { return r.id === h.pilih; })) h.pilih = rows.length ? rows[0].id : '';
            grid.innerHTML = rows.length ? '<div class="grid-foto">' + rows.map(function (r) {
              return '<button class="kartu-foto' + (r.id === h.pilih ? ' pilih' : '') + '" type="button" data-f="' + esc(r.id) + '"><div class="gb"><img data-foto="' + esc(r.id) + '" alt=""></div><div class="nm">' + esc(r.nama || r.namaAsli) + '</div>' + pilFoto(r) + '</button>'; }).join('') + '</div>'
              : kosong('galeri', 'Tidak ada foto dengan filter ini', '', '');
            C.Gambar.pantau(grid, 'kecil');
            gambarPanel();
          };
          var gambarPanel = function () {
            var r = d.rows.find(function (x) { return x.id === h.pilih; });
            if (!r) { panel.innerHTML = '<div class="kosong">Pilih foto untuk melihat detail.</div>'; return; }
            var kelasPilih = r.kelas || h.kelas || '', pilihan = r.siswaId;
            panel.innerHTML = '<div class="gb-besar"><div class="sk" style="width:100%;height:100%" id="pd-sk"></div><img id="pd-img" alt="Foto siswa" hidden></div>' +
              '<div class="meta"><div>File: ' + esc(r.namaBaru || r.namaAsli) + '</div><div>Ditandai: ' + esc(r.ditandaiOleh || '—') + '</div><div>Waktu: ' + esc(r.ditandaiPada ? C.tglJam(r.ditandaiPada) : '—') + '</div><div>Catatan: ' + esc(r.catatan || '—') + '</div>' + (r.dilewati ? '<div>Dilewati di ' + r.dilewati + ' perangkat</div>' : '') + '</div>' +
              '<div class="isian"><label>Kelas</label><select class="inp" id="pd-kelas">' + opsi(d.kelas.map(function (k) { return { v: k, l: 'Kelas ' + k }; }), kelasPilih, 'Semua kelas') + '</select></div>' +
              '<div class="isian"><label>Siswa</label><div class="pilih-siswa"><div class="cari">' + ikon('cari') + '<input class="inp" id="pd-siswa" placeholder="Cari nama siswa..." autocomplete="off" value="' + esc(r.nama || '') + '"></div><div class="saran" hidden></div></div></div>' +
              '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="tbl utama" type="button" id="pd-simpan" style="height:48px">' + ikon('centang', 'k') + 'Simpan Tanda</button><button class="tbl bahaya" type="button" id="pd-batal" style="height:48px"' + (r.status === 'Belum' ? ' disabled' : '') + '>' + ikon('silang', 'k') + 'Batalkan Tanda</button></div>';
            var img = $('#pd-img', panel), tampilGb = function (src) { if (!src || !img.isConnected) return; img.src = src; img.hidden = false; var sk = $('#pd-sk', panel); if (sk) sk.remove(); };
            var ada = C.Gambar.ada(r.id, 'besar'); if (ada) tampilGb(ada); else { var kc = C.Gambar.ada(r.id, 'kecil'); if (kc) tampilGb(kc); C.Gambar.ambil([r.id], 'besar').then(function (o) { if (h.pilih === r.id) tampilGb(o[r.id]); }); }
            var inp = $('#pd-siswa', panel), saran = $('.saran', panel), kl = $('#pd-kelas', panel);
            var gambarSaran = function () {
              var q = inp.value.trim(), daftar = d.siswa.filter(function (x) { return (!kl.value || x.kelas === kl.value) && (!q || q === r.nama || C.cocok(x.nama, q) || x.nisn.indexOf(q) > -1); }).slice(0, 40);
              saran.hidden = false;
              saran.innerHTML = daftar.length ? daftar.map(function (x) { return '<button type="button" data-id="' + esc(x.id) + '"' + (x.id === pilihan ? ' class="aktif"' : '') + '><span>' + esc(x.nama) + '</span><small class="redup">' + esc(x.kelas) + ' · …' + esc(x.nisn.slice(-4)) + '</small></button>'; }).join('') : '<div class="kosong" style="padding:14px">Tidak ditemukan</div>';
            };
            inp.addEventListener('focus', function () { inp.select(); gambarSaran(); }); inp.addEventListener('input', function () { pilihan = ''; gambarSaran(); });
            inp.addEventListener('blur', function () { setTimeout(function () { saran.hidden = true; }, 180); });
            kl.onchange = function () { pilihan = ''; inp.value = ''; inp.focus(); };
            saran.addEventListener('mousedown', function (e) { e.preventDefault(); });
            saran.onclick = function (e) { var b = e.target.closest('[data-id]'); if (!b) return; pilihan = b.getAttribute('data-id'); var x = d.siswa.find(function (y) { return y.id === pilihan; }); inp.value = x.nama; kl.value = x.kelas; saran.hidden = true; };
            var setelah = function (pesan) { C.toast(pesan, 'ok'); var berikut = d.rows.filter(cocokF), i = berikut.findIndex(function (x) { return x.id === r.id; }); var n = berikut.slice(i + 1).find(function (x) { return x.status === 'Belum'; }); if (n) h.pilih = n.id; Router.muatUlang(); };
            $('#pd-simpan', panel).onclick = function () {
              if (!pilihan) { C.toast('Pilih siswa dari daftar dulu', 'peringatan'); inp.focus(); return; }
              var b = this; C.sibuk(b, true);
              T('foto.tandai', { fotoId: r.id, siswaId: pilihan }, { sesudah: [['foto.list', { sesiId: h.sesi }]] }).then(function () { setelah('Tanda disimpan'); }, function (er) { C.sibuk(b, false); C.toast(er.message, 'salah'); });
            };
            $('#pd-batal', panel).onclick = function () {
              var b = this; C.konfirmasi('Batalkan tanda foto ini? Foto kembali ke antrean penandaan.' + (r.namaBaru ? ' Nama file dikembalikan ke nama asli.' : ''), { ya: 'Batalkan Tanda', bahaya: true }).then(function (ya) {
                if (!ya) return; C.sibuk(b, true);
                T('foto.batal', { fotoId: r.id }, { sesudah: [['foto.list', { sesiId: h.sesi }]] }).then(function () { C.toast('Tanda dibatalkan', 'ok'); Router.muatUlang(); }, function (er) { C.sibuk(b, false); C.toast(er.message, 'salah'); });
              });
            };
          };
          gambarGrid();
          grid.addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; h.pilih = b.getAttribute('data-f'); $$('.kartu-foto', grid).forEach(function (x) { x.classList.toggle('pilih', x === b); }); gambarPanel(); if (window.innerWidth < 1180) panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
          $('#pf-sesi', ctx.el).onchange = function () { h.sesi = this.value; h.kelas = ''; h.penanda = ''; h.pilih = ''; location.hash = '#/periksa?sesi=' + h.sesi; };
          $('#pf-kelas', ctx.el).onchange = function () { h.kelas = this.value; gambarGrid(); };
          $('#pf-status', ctx.el).onchange = function () { h.status = this.value; gambarGrid(); };
          $('#pf-reset', ctx.el).onclick = function () { h.kelas = h.status = h.penanda = ''; Router.tampilkan({ diam: true }); };
        });
      });
    } };

  /* =====================================================================
   * REKAP
   * ===================================================================== */
  Halaman.rekap = { judul: 'Rekap', muat: function (r) { var s = (r && r.q.sesi) || (HST.rekap || {}).sesi; return [['inti', {}]].concat(s ? [['rekap', { sesiId: s }]] : []); },
    render: function (ctx) {
      var h = hst('rekap', { sekolah: '', sesi: '', kelas: '', status: '', q: '', hal: 1 });
      ctx.judul('<span class="remah">Admin Panel ' + ikon('kanan', 'k') + ' <b>Rekap</b></span>');
      return Q('inti').then(function (inti) {
        if (ctx.basi()) return;
        var awal = pilihSesiAwal(inti, ctx.q.sesi || h.sesi); if (awal !== h.sesi) { h.sesi = awal; h.hal = 1; }
        if (ctx.q.kelas) { h.kelas = ctx.q.kelas; h.hal = 1; } if (ctx.q.status) { h.status = ctx.q.status; h.hal = 1; }
        if (!h.sesi) { ctx.el.innerHTML = kepala('Rekap', 'Ringkasan kelengkapan foto siswa per sesi dan kelas.') + kosong('rekap', 'Belum ada sesi foto', '', ''); return; }
        var sesiIni = inti.sesi.find(function (s) { return s.id === h.sesi; }); h.sekolah = sesiIni.sekolahId;
        return Q('rekap', { sesiId: h.sesi }).then(function (d) {
          if (ctx.basi()) return;
          ctx.el.innerHTML = kepala('Rekap', 'Ringkasan kelengkapan foto siswa per sesi dan kelas.', '<button class="tbl" type="button" id="b-sheet">' + ikon('tabel', 'k') + 'Buka di Google Sheets ' + ikon('luar', 'k') + '</button>') +
            '<div class="kartu kartu-filter"><div class="isian"><label>Sekolah</label><select class="inp" id="rk-sek">' + opsi(inti.sekolah.filter(function (s) { return s.jumlahSesi; }).map(function (s) { return { v: s.id, l: s.nama }; }), h.sekolah) + '</select></div>' +
            '<div class="isian"><label>Sesi</label><select class="inp" id="rk-ses">' + opsi(inti.sesi.filter(function (s) { return s.sekolahId === h.sekolah; }).map(function (s) { return { v: s.id, l: s.nama }; }), h.sesi) + '</select></div>' +
            '<div class="isian" style="max-width:190px"><label>Kelas</label><select class="inp" id="rk-kel">' + opsi(d.kelas, h.kelas, 'Kelas: Semua') + '</select></div>' +
            '<div class="isian" style="max-width:210px"><label>Status</label><select class="inp" id="rk-st">' + opsi([{ v: 'Sudah Ada Foto', l: 'Sudah Ada Foto' }, { v: 'Diganti Nama', l: 'Diganti Nama' }, { v: 'Belum Ada Foto', l: 'Belum Ada Foto' }, { v: 'ganda', l: 'Foto ganda (>1 foto)' }], h.status, 'Status: Semua') + '</select></div>' +
            '<div class="isian" style="flex:2"><label>Cari</label><div class="cari">' + ikon('cari') + '<input class="inp" id="rk-q" placeholder="Cari nama / NISN..." value="' + esc(h.q) + '"></div></div></div>' +
            '<div class="ringkas"><span class="pil garis">' + ikon('siswa', 'k') + d.ringkas.siswa + ' siswa</span>·<span class="pil garis" style="color:var(--biru);border-color:#C7D7FB">' + ikon('centangLingkar', 'k') + d.ringkas.punya + ' punya foto</span>·<span class="pil garis" style="color:var(--merah);border-color:#F5B5B5;background:var(--merah-baris)">' + ikon('seru', 'k') + d.ringkas.belum + ' belum</span>' + (d.ringkas.ganda ? '·<span class="pil garis" style="color:var(--kuning-tua);border-color:#F3D28B;background:var(--kuning-muda)">' + ikon('salin', 'k') + d.ringkas.ganda + ' siswa foto ganda</span>' : '') + '<span class="kecil">· ' + (d.ringkas.foto || 0) + ' foto bertanda</span></div><div id="rk-t"></div>';
          var gambar = function () {
            var rows = d.rows.filter(function (r) { return (!h.kelas || r.kelas === h.kelas) && (!h.status || (h.status === 'ganda' ? !!r.ganda : r.status === h.status)) && (!h.q || C.cocok(r.nama, h.q) || r.nisn.indexOf(h.q.trim()) > -1); }), per = 25;
            h.hal = Math.min(h.hal, Math.max(1, Math.ceil(rows.length / per)));
            $('#rk-t', ctx.el).innerHTML = '<div class="tabel-bungkus"><table class="tabel"><thead><tr><th>Kelas</th><th>Nama</th><th>NISN</th><th>Nama File</th><th>Status</th><th>Ditandai</th><th>Catatan</th></tr></thead><tbody>' +
              (rows.length ? rows.slice((h.hal - 1) * per, h.hal * per).map(function (r) { return '<tr><td>' + esc(r.kelas) + '</td><td class="tebal">' + esc(r.nama) + '</td><td>' + esc(r.nisn) + '</td><td class="file">' + esc(r.file || '—') + '</td><td>' +
                (r.status === 'Belum Ada Foto' ? '<span class="pil merah">Belum Ada Foto</span>' : r.status === 'Diganti Nama' ? '<span class="pil hijau">Diganti Nama</span>' : '<span class="pil biru">Sudah Ada Foto</span>') + (r.ganda ? ' <span class="pil kuning">Foto ' + r.ke + ' dari ' + r.ganda + '</span>' : '') + '</td><td>' + esc(r.oleh || '—') + '</td><td>' + esc(r.catatan || '—') + '</td></tr>'; }).join('')
                : '<tr><td colspan="7" class="redup" style="text-align:center">Tidak ada data yang cocok.</td></tr>') + '</tbody></table>' + paginasi(rows.length, h.hal, per, 'baris') + '</div>';
          };
          gambar();
          $('#rk-sek', ctx.el).onchange = function () { var s = inti.sesi.find(function (x) { return x.sekolahId === this.value; }, this); if (s) location.hash = '#/rekap?sesi=' + s.id; };
          $('#rk-ses', ctx.el).onchange = function () { h.kelas = ''; location.hash = '#/rekap?sesi=' + this.value; };
          $('#rk-kel', ctx.el).onchange = function () { h.kelas = this.value; h.hal = 1; gambar(); };
          $('#rk-st', ctx.el).onchange = function () { h.status = this.value; h.hal = 1; gambar(); };
          $('#rk-q', ctx.el).addEventListener('input', function () { h.q = this.value; h.hal = 1; gambar(); });
          ctx.el.addEventListener('click', function (e) { var hb = e.target.closest('[data-hal]'); if (hb && !hb.disabled) { h.hal = +hb.getAttribute('data-hal'); gambar(); } });
          $('#b-sheet', ctx.el).onclick = function () {
            var b = this, w = window.open('', '_blank'); C.sibuk(b, true);
            T('rekap.keSheet', { sesiId: h.sesi }, { tanpaTandai: true }).then(function (r) { C.sibuk(b, false); if (w) w.location = r.url; else window.open(r.url, '_blank'); C.toast('Rekap ' + r.baris + ' baris ditulis ke tab "Rekap"', 'ok'); },
              function (er) { C.sibuk(b, false); if (w) w.close(); C.toast(er.message, 'salah'); });
          };
        });
      });
    } };

  /* =====================================================================
   * PENGATURAN
   * ===================================================================== */
  Halaman.pengaturan = { judul: 'Pengaturan', kerangka: 'form', muat: function () { return [['auth.boot', {}]]; },
    render: function (ctx) {
      return Q('auth.boot').then(function (b) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="set-wadah"><div><h1 style="font-size:28px;font-weight:700">Pengaturan</h1><p class="redup" style="margin:4px 0 0">Kelola keamanan akun, format penamaan file, dan data aplikasi.</p></div>' +
          '<form class="kartu set-kartu" id="f-akun" novalidate><div><h2>Ganti Password</h2><div class="ket" style="margin-top:4px">Password baru minimal 8 karakter, berisi huruf dan angka. Semua perangkat lain akan keluar.</div></div>' +
          '<div class="isian"><label>Username</label><input class="inp" name="username" value="' + esc(b.me.username) + '" autocomplete="username" autocapitalize="none"></div>' +
          ['lama', 'baru', 'ulang'].map(function (k, i) { return '<div class="isian"><label>' + ['Password Lama', 'Password Baru', 'Ulangi Password Baru'][i] + '</label><div class="isian-tombol"><input class="inp" type="password" name="' + k + '" autocomplete="' + (i ? 'new-password' : 'current-password') + '"><button type="button" data-lihat aria-label="Tampilkan">' + ikon('mata') + '</button></div></div>'; }).join('') +
          '<div class="kanan"><button class="tbl utama" type="submit">Simpan</button></div></form>' +
          '<div class="kartu set-kartu"><div><h2>Format Nama File</h2><div class="ket" style="margin-top:4px">Atur pola nama otomatis saat file foto diganti nama.</div></div><div class="isian"><label>Pola Nama File</label><input class="inp" id="pola" value="' + esc(b.formatNama) + '"></div>' +
          '<div><div class="label" style="font-weight:500;margin-bottom:8px">Sisipkan variabel:</div><div class="chip-var">' + ['Kelas', 'Nama', 'NISN'].map(function (v) { return '<button type="button" data-var="{' + v + '}">' + ikon('tambah', 'k') + v + '</button>'; }).join('') + '</div></div>' +
          '<div class="pratinjau-nama"><small>Pratinjau Nama File</small><div id="pv"></div></div><div class="kanan"><button class="tbl utama" type="button" id="smp-pola">Simpan</button></div></div>' +
          '<div class="kartu set-kartu"><div><h2>Data Aplikasi</h2><div class="ket" style="margin-top:4px">Database tersimpan di Google Sheets milik Anda. Versi server ' + esc(b.versi) + '.</div></div>' +
          '<div class="bar-aksi">' + (b.spreadsheetUrl ? '<a class="tbl" href="' + esc(b.spreadsheetUrl) + '" target="_blank" rel="noopener">' + ikon('tabel', 'k') + 'Buka Spreadsheet Database ' + ikon('luar', 'k') + '</a>' : '') + '<button class="tbl" type="button" id="b-segar">' + ikon('ulang', 'k') + 'Segarkan Data dari Sheets</button></div>' +
          '<div class="redup kecil">Pakai "Segarkan" setelah Anda mengedit data langsung di Google Sheets, agar aplikasi membaca data terbaru.</div></div>' +
          '<div class="kartu set-kartu" id="k-migrasi"><div><h2>Impor dari Database Lama</h2><div class="ket" style="margin-top:4px">Pindahkan data dari spreadsheet Cek Foto Sebelah lain (versi lama atau cadangan). Spreadsheet sumber hanya dibaca. Aman diulang tanpa data dobel.</div></div>' +
          '<div class="isian"><label>Link Spreadsheet Sumber</label><input class="inp" id="mg-src" placeholder="https://docs.google.com/spreadsheets/d/..." spellcheck="false"></div>' +
          '<div class="chip-var">' + ['Sekolah', 'Siswa', 'Sesi', 'Penanda', 'Foto'].map(function (t) { return '<label class="pil garis" style="cursor:pointer"><input type="checkbox" data-tb="' + t + '" checked> ' + t + '</label>'; }).join('') + '<label class="pil garis" style="cursor:pointer"><input type="checkbox" id="mg-timpa"> Timpa data yang sudah ada</label></div>' +
          '<div id="mg-hasil"></div><div class="kanan"><button class="tbl" type="button" id="mg-pindai">Pindai (Dry-run)</button><button class="tbl utama" type="button" id="mg-jalan">Jalankan Impor</button></div></div></div>';
        var el_ = ctx.el;
        $$('[data-lihat]', el_).forEach(function (bt) { bt.onclick = function () { var i = bt.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; bt.innerHTML = ikon(i.type === 'password' ? 'mata' : 'mataTutup'); }; });
        $('#f-akun', el_).onsubmit = function (e) {
          e.preventDefault(); var f = this, o = isiForm(f), btn = $('button[type=submit]', f);
          if (!o.lama) return tandaiSalah(f, { fields: { lama: 'Isi password lama.' } });
          if (o.baru.length < 8 || !/\d/.test(o.baru) || !/[A-Za-z]/.test(o.baru)) return tandaiSalah(f, { fields: { baru: 'Minimal 8 karakter, berisi huruf dan angka.' } });
          if (o.baru !== o.ulang) return tandaiSalah(f, { fields: { ulang: 'Password tidak sama' } });
          C.sibuk(btn, true);
          T('akun.ganti', o).then(function (r) { Sesi.simpan(r.token, r.me.username); C.toast('Akun diperbarui', 'ok'); pasangShell(); Router.tampilkan(); }, function (er) { C.sibuk(btn, false); tandaiSalah(f, er); C.toast(er.message, 'salah'); });
        };
        var pola = $('#pola', el_), pv = function () { $('#pv', el_).textContent = pola.value.replace(/\{Kelas\}/g, '7A').replace(/\{Nama\}/g, 'Ahmad Fauzi').replace(/\{NISN\}/g, '0123456789').replace(/[\/\\:*?"<>|]+/g, ' ') + '.jpg'; };
        pv(); pola.addEventListener('input', pv);
        $$('[data-var]', el_).forEach(function (bt) { bt.onclick = function () { var v = bt.getAttribute('data-var'), s = pola.selectionStart || pola.value.length; pola.value = pola.value.slice(0, s) + v + pola.value.slice(pola.selectionEnd || s); pola.focus(); pv(); }; });
        $('#smp-pola', el_).onclick = function () { var bt = this; C.sibuk(bt, true); T('set.format', { format: pola.value }, { sesudah: [['auth.boot', {}]] }).then(function () { C.sibuk(bt, false); C.toast('Format nama file disimpan', 'ok'); }, function (er) { C.sibuk(bt, false); C.toast(er.message, 'salah'); }); };
        $('#b-segar', el_).onclick = function () { var bt = this; C.sibuk(bt, true); T('sistem.segarkan', {}).then(function () { C.Data.hapusSemua(); C.sibuk(bt, false); C.toast('Data dimuat ulang dari Google Sheets', 'ok'); Q('inti').then(perbaruiLencana); }, function (er) { C.sibuk(bt, false); C.toast(er.message, 'salah'); }); };
        var migrasi = function (dry, bt) {
          var src = $('#mg-src', el_).value.trim(); if (!src) { C.toast('Tempel link spreadsheet sumber', 'peringatan'); return; }
          var tabel = $$('[data-tb]', el_).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-tb'); });
          var jalan = function () {
            C.sibuk(bt, true);
            T(dry ? 'migrasi.pindai' : 'migrasi.jalan', { sumber: src, tabel: tabel, timpa: $('#mg-timpa', el_).checked }, { tanpaTandai: dry, batasMs: 300000 }).then(function (r) {
              C.sibuk(bt, false);
              $('#mg-hasil', el_).innerHTML = '<div class="redup kecil" style="margin-bottom:8px">' + (r.dryRun ? 'Hasil pindai (belum ada yang ditulis)' : 'Impor selesai') + ' · sumber: <b>' + esc(r.sumber.nama) + '</b></div><div class="tabel-bungkus"><table class="tabel laporan-migrasi"><thead><tr><th>Data</th><th>Di sumber</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>' +
                Object.keys(r.laporan).map(function (t) { var x = r.laporan[t]; return '<tr><td class="tebal">' + t + '</td><td>' + x.sumber + '</td><td>' + x.ditambah + '</td><td>' + x.diperbarui + '</td><td>' + x.dilewati + '</td></tr>'; }).join('') + '</tbody></table></div>' +
                r.peringatan.map(function (p) { return '<div class="pesan-salah" style="color:var(--kuning-tua);margin-top:6px">' + ikon('segitiga', 'k') + esc(p) + '</div>'; }).join('');
              if (!r.dryRun) C.toast('Impor database selesai', 'ok');
            }, function (er) { C.sibuk(bt, false); C.toast(er.message, 'salah'); });
          };
          if (dry) jalan(); else C.konfirmasi('Jalankan impor sekarang? Data baru akan ditambahkan ke database aplikasi ini.', { ya: 'Jalankan Impor' }).then(function (y) { if (y) jalan(); });
        };
        $('#mg-pindai', el_).onclick = function () { migrasi(true, this); };
        $('#mg-jalan', el_).onclick = function () { migrasi(false, this); };
      });
    } };

  /* =====================================================================
   * KARTU QR — kartu cetak berisi QR dari NISN, untuk dipotret sebelum
   * memotret siswa. Pindai QR membaca kartu itu dari foto di browser admin.
   * Pustaka QR (qrcode-generator MIT, jsQR Apache-2.0) dimuat hanya saat dipakai.
   * ===================================================================== */
  var _skrip = {};
  function muatSkrip(src) {
    if (!_skrip[src]) _skrip[src] = new Promise(function (ok, gagal) {
      var s = document.createElement('script'); s.src = src + '?v=1.2.0'; s.onload = ok;
      s.onerror = function () { delete _skrip[src]; gagal(new Error('Pustaka QR gagal dimuat. Periksa koneksi lalu coba lagi.')); };
      document.head.appendChild(s);
    });
    return _skrip[src];
  }
  function isiQR(nisn) { return 'CFS:' + String(nisn || '').toUpperCase(); }
  function nisnDariQR(teks) {
    var t = String(teks || '').trim(), m = t.match(/^CFS:(.+)$/i), v = (m ? m[1] : t).trim();
    if (!m && !/^\d{8,12}$/.test(v)) return '';                 // QR lain (bukan kartu) diabaikan
    if (/^\d+$/.test(v) && v.length < 10) v = ('0000000000' + v).slice(-10);
    return v.toUpperCase();
  }
  function svgQR(teks) {
    var q = qrcode(0, 'M');
    q.addData(teks, /^[0-9A-Z $%*+\-.\/:]+$/.test(teks) ? 'Alphanumeric' : 'Byte'); q.make();
    var n = q.getModuleCount(), tepi = 2, d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + (c + tepi) + ' ' + (r + tepi) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + tepi * 2) + ' ' + (n + tepi * 2) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }
  function htmlKartu(x, sekolah) {
    return '<div class="kqr"><div class="kqr-qr">' + svgQR(isiQR(x.nisn)) + '</div><div class="kqr-teks"><div class="kqr-sek">' + esc(sekolah) + '</div>' +
      '<div class="kqr-nama">' + esc(x.nama) + '</div><div class="kqr-kelas">Kelas ' + esc(x.kelas) + '</div><div class="kqr-nisn">NISN ' + esc(x.nisn) + '</div>' +
      '<div class="kqr-catatan">Potret kartu ini dari dekat, lalu potret siswanya.</div></div></div>';
  }

  Halaman.kartu = { judul: 'Kartu QR', menu: 'siswa', muat: function (r) { var sk = (r && r.q && r.q.sekolah) || (HST.kartu || {}).sekolah; return [['inti', {}]].concat(sk ? [['siswa.list', { sekolahId: sk }]] : []); },
    render: function (ctx) {
      var h = hst('kartu', { sekolah: '', kelas: '', ukuran: '8' });
      if (ctx.q.sekolah && ctx.q.sekolah !== h.sekolah) { h.sekolah = ctx.q.sekolah; h.kelas = ''; }
      if (ctx.q.kelas !== undefined) h.kelas = ctx.q.kelas;
      ctx.judul('<span class="remah"><a href="#/siswa" class="redup">Siswa</a> ' + ikon('kanan', 'k') + ' <b>Kartu QR</b></span>');
      return Promise.all([Q('inti'), muatSkrip('js/lib/qrcode.js')]).then(function (a) {
        var inti = a[0];
        if (ctx.basi()) return;
        if (!inti.sekolah.length) { ctx.el.innerHTML = kepala('Kartu QR') + kosong('toga', 'Tambahkan sekolah dan data siswa dulu', '', '<a class="tbl utama" href="#/sekolah">Ke halaman Sekolah</a>'); return; }
        if (!inti.sekolah.some(function (s) { return s.id === h.sekolah; })) h.sekolah = sekolahUtama(inti).id;
        return Q('siswa.list', { sekolahId: h.sekolah }).then(function (d) {
          if (ctx.basi()) return;
          var sekolah = inti.sekolah.find(function (s) { return s.id === h.sekolah; });
          var pilihan = function () { return d.rows.filter(function (r) { return r.aktif && (!h.kelas || r.kelas === h.kelas); }); };
          ctx.el.innerHTML = kepala('Kartu QR Siswa', 'Cetak, gunting, lalu bawa saat memotret. Perlu mendesain kartu sendiri? Tekan <b>Unduh PNG</b>: satu file QR per siswa, nama file sesuai nama siswa. Potret kartu tiap siswa sebelum memotret siswanya, lalu tekan <b>Pindai Kartu QR</b> di Detail Sesi.', '<button class="tbl" type="button" id="kq-png">' + ikon('unduh') + 'Unduh PNG</button><button class="tbl utama" type="button" id="kq-cetak">' + ikon('cetak') + 'Cetak Kartu</button>') +
            '<div class="kartu kartu-filter"><div class="isian"><label>Sekolah</label><select class="inp" id="kq-sk">' + opsi(inti.sekolah.map(function (s) { return { v: s.id, l: s.nama }; }), h.sekolah) + '</select></div>' +
            '<div class="isian" style="max-width:220px"><label>Kelas</label><select class="inp" id="kq-kl">' + opsi(d.kelas, h.kelas, 'Semua kelas') + '</select></div>' +
            '<div class="isian" style="max-width:260px"><label>Ukuran</label><select class="inp" id="kq-uk">' + opsi([{ v: '8', l: '8 kartu per A4' }, { v: '4', l: '4 kartu per A4 (QR lebih besar)' }], h.ukuran) + '</select></div>' +
            '<div class="isian" style="max-width:240px"><label>Isi file PNG</label><select class="inp" id="kq-isi">' + opsi([{ v: 'qr', l: 'QR saja' }, { v: 'label', l: 'QR + nama, kelas, NISN' }], h.isiPng || 'qr') + '</select></div></div>' +
            '<div class="redup kecil" id="kq-info" style="margin:-6px 0 12px"></div><div id="kq-pratinjau"></div>';
          var gambar = function () {
            var rows = pilihan(), tanpa = rows.filter(function (r) { return !r.nisn; }).length;
            rows = rows.filter(function (r) { return r.nisn; });
            $('#kq-info', ctx.el).innerHTML = rows.length + ' kartu · ' + Math.ceil(rows.length / Number(h.ukuran)) + ' lembar A4' + (tanpa ? ' · <span style="color:var(--kuning-tua)">' + tanpa + ' siswa tanpa NISN tidak dibuatkan kartu</span>' : '');
            $('#kq-cetak', ctx.el).disabled = $('#kq-png', ctx.el).disabled = !rows.length;
            $('#kq-pratinjau', ctx.el).innerHTML = rows.length ? '<div class="kqr-pratinjau uk' + h.ukuran + '">' + rows.slice(0, 24).map(function (x) { return htmlKartu(x, sekolah.nama); }).join('') + '</div>' +
              (rows.length > 24 ? '<div class="redup kecil" style="margin-top:10px">Pratinjau menampilkan 24 kartu pertama. Semua ' + rows.length + ' kartu ikut dicetak.</div>' : '')
              : kosong('siswa', 'Tidak ada siswa aktif', 'Impor data siswa (NISN, Nama, Kelas) dulu.', '<a class="tbl utama" href="#/siswa?sekolah=' + esc(h.sekolah) + '">Ke halaman Siswa</a>');
          };
          gambar();
          $('#kq-sk', ctx.el).onchange = function () { h.sekolah = this.value; h.kelas = ''; location.hash = '#/kartu?sekolah=' + h.sekolah; };
          $('#kq-kl', ctx.el).onchange = function () { h.kelas = this.value; gambar(); };
          $('#kq-uk', ctx.el).onchange = function () { h.ukuran = this.value; gambar(); };
          $('#kq-isi', ctx.el).onchange = function () { h.isiPng = this.value; };
          $('#kq-png', ctx.el).onclick = function () { unduhPNG(pilihan().filter(function (r) { return r.nisn; }), sekolah.nama, h.kelas, (h.isiPng || 'qr') === 'label', this); };
          $('#kq-cetak', ctx.el).onclick = function () { cetakKartu(pilihan().filter(function (r) { return r.nisn; }), sekolah.nama, h.ukuran); };
        });
      });
    } };
  function cetakKartu(rows, sekolah, ukuran) {
    var per = Number(ukuran), lembar = [], area = document.getElementById('cetak-area');
    for (var i = 0; i < rows.length; i += per) lembar.push('<div class="kqr-lembar uk' + per + '">' + rows.slice(i, i + per).map(function (x) { return htmlKartu(x, sekolah); }).join('') + '</div>');
    if (!area) { area = document.createElement('div'); area.id = 'cetak-area'; document.body.appendChild(area); }
    area.innerHTML = lembar.join('');
    document.documentElement.classList.add('mencetak');
    var selesai = function () { document.documentElement.classList.remove('mencetak'); area.innerHTML = ''; window.removeEventListener('afterprint', selesai); };
    window.addEventListener('afterprint', selesai);
    setTimeout(function () { window.print(); setTimeout(function () { if (!window.matchMedia || !window.matchMedia('print').matches) selesai(); }, 1500); }, 60);
  }

  /* ---------- unduh PNG QR per siswa (dibungkus satu ZIP, nama file = nama siswa) */
  var CRC_T = null;
  function crc32(u8) {
    if (!CRC_T) { CRC_T = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; } }
    var x = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) x = CRC_T[(x ^ u8[i]) & 0xFF] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0;
  }
  function buatZip(berkas) {                                     // ZIP tanpa kompresi (PNG sudah terkompresi), nama file UTF-8
    var enc = new TextEncoder(), bagian = [], pusat = [], posisi = 0, d = new Date();
    var waktu = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), tgl = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    berkas.forEach(function (b) {
      var nm = enc.encode(b.nama), crc = crc32(b.data), n = b.data.length;
      var h = new DataView(new ArrayBuffer(30));
      [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, waktu, 2], [12, tgl, 2], [14, crc, 4], [18, n, 4], [22, n, 4], [26, nm.length, 2], [28, 0, 2]].forEach(function (f) { f[2] === 4 ? h.setUint32(f[0], f[1], true) : h.setUint16(f[0], f[1], true); });
      var c = new DataView(new ArrayBuffer(46));
      [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, waktu, 2], [14, tgl, 2], [16, crc, 4], [20, n, 4], [24, n, 4], [28, nm.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, posisi, 4]].forEach(function (f) { f[2] === 4 ? c.setUint32(f[0], f[1], true) : c.setUint16(f[0], f[1], true); });
      bagian.push(h.buffer, nm, b.data); pusat.push(c.buffer, nm); posisi += 30 + nm.length + n;
    });
    var ukPusat = pusat.reduce(function (s, x) { return s + x.byteLength; }, 0), e = new DataView(new ArrayBuffer(22));
    [[0, 0x06054b50, 4], [4, 0, 2], [6, 0, 2], [8, berkas.length, 2], [10, berkas.length, 2], [12, ukPusat, 4], [16, posisi, 4], [20, 0, 2]].forEach(function (f) { f[2] === 4 ? e.setUint32(f[0], f[1], true) : e.setUint16(f[0], f[1], true); });
    return new Blob(bagian.concat(pusat, [e.buffer]), { type: 'application/zip' });
  }
  function namaFileAman(s) { return String(s || '').replace(/[\\\/:*?"<>|#%&{}$!'`@+=~^\[\]]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Tanpa Nama'; }
  function pngQR(x, sekolah, label) {
    var q = qrcode(0, 'M'), t = isiQR(x.nisn); q.addData(t, /^[0-9A-Z $%*+\-.\/:]+$/.test(t) ? 'Alphanumeric' : 'Byte'); q.make();
    var n = q.getModuleCount(), tepi = 4, sel = Math.floor(1000 / (n + tepi * 2)), sisi = sel * (n + tepi * 2), bawah = label ? Math.round(sisi * 0.3) : 0;
    var cv = document.createElement('canvas'); cv.width = sisi; cv.height = sisi + bawah;
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) cx.fillRect((c + tepi) * sel, (r + tepi) * sel, sel, sel);
    if (label) {
      cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; var tengah = sisi / 2, y = sisi - sel;
      var tulis = function (teks, px, tebal, warna) { cx.font = (tebal ? '700 ' : '400 ') + px + 'px "Plus Jakarta Sans", Arial, sans-serif'; while (cx.measureText(teks).width > sisi * 0.92 && px > 14) { px -= 2; cx.font = (tebal ? '700 ' : '400 ') + px + 'px "Plus Jakarta Sans", Arial, sans-serif'; } cx.fillStyle = warna; y += px * 1.25; cx.fillText(teks, tengah, y); };
      tulis(x.nama, 56, true, '#000'); tulis('Kelas ' + x.kelas + ' · NISN ' + x.nisn, 34, false, '#333'); tulis(sekolah, 26, false, '#666');
    }
    return new Promise(function (ok) { cv.toBlob(function (b) { b.arrayBuffer().then(function (a) { ok(new Uint8Array(a)); }); }, 'image/png'); });
  }
  function unduhPNG(rows, sekolah, kelas, label, btn) {
    if (!rows.length) return;
    var perKelas = !kelas && rows.some(function (r) { return r.kelas !== rows[0].kelas; }), dipakai = {}, berkas = [];
    var namaUnik = function (x) {
      var dasar = namaFileAman(x.nama), folder = perKelas ? namaFileAman('Kelas ' + x.kelas) + '/' : '', nm = folder + dasar;
      if (dipakai[nm.toLowerCase()]) nm = folder + dasar + ' - ' + namaFileAman(x.nisn);        // nama kembar: tambahkan NISN
      dipakai[nm.toLowerCase()] = 1; return nm + '.png';
    };
    C.sibuk(btn, true);
    rows.reduce(function (p, x, i) {
      return p.then(function () { return pngQR(x, sekolah, label).then(function (data) { berkas.push({ nama: namaUnik(x), data: data }); if (i % 20 === 19) return C.jeda(0); }); });
    }, Promise.resolve()).then(function () {
      var a = document.createElement('a'), url = URL.createObjectURL(buatZip(berkas));
      a.href = url; a.download = namaFileAman('QR ' + sekolah + (kelas ? ' Kelas ' + kelas : '')) + '.zip';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      C.sibuk(btn, false); C.toast(berkas.length + ' file PNG diunduh dalam satu ZIP', 'ok');
    }, function (er) { C.sibuk(btn, false); C.toast('Gagal membuat PNG: ' + er.message, 'salah'); });
  }

  /* ---------- baca QR dari satu gambar (data URL) */
  function bacaQR(src) {
    return new Promise(function (ok) {
      var img = new Image();
      img.onload = function () {
        var coba = function (skala) {
          var w = Math.max(1, Math.round(img.naturalWidth * skala)), hh = Math.max(1, Math.round(img.naturalHeight * skala));
          var cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
          var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, w, hh);
          var r = jsQR(cx.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: 'attemptBoth' });
          return r && r.data ? r.data : '';
        };
        try { ok(coba(1) || (img.naturalWidth > 700 ? coba(0.5) : '')); } catch (e) { ok(''); }
      };
      img.onerror = function () { ok(''); };
      img.src = src;
    });
  }

  function modalPindaiQR(sesiId) {
    var md = C.modal({ judul: 'Pindai Kartu QR', lebar: true, tetap: true, tanpaFokus: true, isi: '<div id="pq-isi"></div>', kaki: '<div id="pq-kaki" style="display:contents"></div>', saatTutup: function () { batal = true; } });
    var m = md.el, isi = $('#pq-isi', m), kaki = $('#pq-kaki', m), batal = false, rencana = null;
    var langkahAwal = function () {
      isi.innerHTML = '<div style="display:grid;gap:14px"><div class="redup">Aplikasi membaca QR pada foto berurutan sesuai nama file, lalu menandai foto <b>yang belum ditandai</b>. Tanda yang sudah dibuat orang tidak diubah.</div>' +
        '<label class="opsi-qr"><input type="radio" name="pq-mode" value="terpisah" checked><span><b>Kartu dipotret terpisah sebelum siswa</b> (disarankan)<br><span class="redup kecil">Foto kartu tidak dihitung sebagai foto siswa. Foto-foto sesudahnya, sampai kartu berikutnya, ditandai dengan nama di kartu.</span></span></label>' +
        '<label class="opsi-qr"><input type="radio" name="pq-mode" value="langsung"><span><b>Siswa memegang kartu di fotonya</b><br><span class="redup kecil">Hanya foto yang QR-nya terbaca yang ditandai. Pakai ukuran 4 kartu per A4 dan centang pindai teliti.</span></span></label>' +
        '<label class="cek"><input type="checkbox" id="pq-teliti"> Pindai teliti untuk foto yang QR-nya belum terbaca (gambar lebih besar, lebih lambat)</label></div>';
      kaki.innerHTML = '<button class="tbl" type="button" data-tutup>Batal</button><button class="tbl utama" type="button" id="pq-mulai">' + ikon('qr', 'k') + 'Mulai Pindai</button>';
      $('#pq-mulai', kaki).onclick = function () { mulai($('input[name="pq-mode"]:checked', m).value, $('#pq-teliti', m).checked); };
    };
    var kemajuan = function (teks, n, total) {
      isi.innerHTML = '<div style="display:grid;gap:10px;padding:8px 0"><div class="progres-baris" style="margin:0"><span>' + esc(teks) + '</span><b>' + n + ' / ' + total + '</b></div><div class="batang tebal" style="margin:0"><i style="width:' + (total ? Math.round(n / total * 100) : 0) + '%"></i></div><div class="redup kecil">Jangan tutup halaman ini. Foto dibaca di perangkat ini, tidak ada yang diubah sebelum Anda menekan Terapkan.</div></div>';
    };
    var mulai = function (mode, teliti) {
      batal = false;
      kaki.innerHTML = '<button class="tbl" type="button" id="pq-henti">Hentikan</button>';
      $('#pq-henti', kaki).onclick = function () { md.tutup(); };
      kemajuan('Menyiapkan…', 0, 0);
      Promise.all([C.Data.ambil('foto.list', { sesiId: sesiId }, { paksa: true }), muatSkrip('js/lib/jsQR.js')]).then(function (a) {
        var d = a[0], baca = d.rows.filter(function (r) { return r.status !== 'Kartu'; }), hasil = {}, total = baca.length, n = 0;
        var tahap = function (ids, uk, per, label) {
          var i = 0;
          var lanjut = function () {
            if (batal || i >= ids.length) return Promise.resolve();
            var paket = ids.slice(i, i + per); i += per;
            var ambil = uk === 'qr' ? C.API.panggil('foto.gambar', { ids: paket, uk: 'qr' }, { diam: true, batasMs: 90000 }).catch(function () { return {}; }) : C.Gambar.ambil(paket, 'besar');
            return ambil.then(function (g) {
              return paket.reduce(function (p, id) { return p.then(function () { if (!g[id] || batal) return; return bacaQR(g[id]).then(function (t) { if (t) hasil[id] = t; }); }); }, Promise.resolve());
            }).then(function () { n += paket.length; if (!batal) kemajuan(label, Math.min(n, totalTahap), totalTahap); return C.jeda(0).then(lanjut); });
          };
          var totalTahap = ids.length; n = 0; kemajuan(label, 0, totalTahap);
          return lanjut();
        };
        return tahap(baca.map(function (r) { return r.id; }), 'besar', 12, 'Membaca QR pada foto').then(function () {
          if (batal || !teliti) return;
          var sisa = baca.filter(function (r) { return !hasil[r.id] && (mode === 'langsung' ? r.status === 'Belum' : true); }).map(function (r) { return r.id; });
          return tahap(sisa, 'qr', 4, 'Pindai teliti (gambar besar)');
        }).then(function () { if (!batal) tampilkanRencana(d, hasil, mode); });
      }).catch(function (er) { if (!batal) { C.toast(er.message, 'salah'); langkahAwal(); } });
    };
    var tampilkanRencana = function (d, hasil, mode) {
      var peta = {}, perId = {}; d.siswa.forEach(function (x) { peta[String(x.nisn).toUpperCase()] = x; perId[x.id] = x; });
      var baris = [], cur = null, nIkut = 0;
      d.rows.forEach(function (r) {
        var b = { r: r, jenis: '', siswa: null, pilih: false };
        if (r.status === 'Kartu') { cur = perId[r.siswaId] || null; nIkut = 0; b.jenis = 'kartuLama'; b.siswa = cur; baris.push(b); return; }
        var teks = hasil[r.id], nisn = teks ? nisnDariQR(teks) : '', s = nisn ? peta[nisn] : null;
        if (teks && !nisn) teks = '';                              // QR asing: anggap tidak ada QR
        if (nisn && !s) { b.jenis = 'asing'; b.nisn = nisn; if (mode === 'terpisah') { cur = null; nIkut = 0; } }
        else if (s) {
          if (mode === 'terpisah') { cur = s; nIkut = 0; b.jenis = r.status === 'Belum' ? 'kartu' : 'sudahKartu'; }
          else b.jenis = r.status === 'Belum' ? 'langsung' : 'sudah';
          b.siswa = s;
        } else if (r.status !== 'Belum') b.jenis = 'sudah';
        else if (mode === 'terpisah' && cur) { b.jenis = 'ikut'; b.siswa = cur; nIkut++; b.ke = nIkut; }
        else b.jenis = mode === 'terpisah' ? 'tanpaKartu' : 'tanpaQR';
        b.pilih = b.jenis === 'kartu' || b.jenis === 'langsung' || b.jenis === 'ikut';
        baris.push(b);
      });
      rencana = { baris: baris, mode: mode };
      var hitung = function (j) { return baris.filter(function (b) { return b.jenis === j; }).length; };
      var nKartu = hitung('kartu') + hitung('sudahKartu') + hitung('kartuLama'), nTanda = hitung('ikut') + hitung('langsung');
      var banyak = {}; baris.forEach(function (b) { if (b.jenis === 'ikut' && b.ke > 6) banyak[b.siswa.id] = 1; });
      var label = function (b) {
        var nm = b.siswa ? '<b>' + esc(b.siswa.nama) + '</b> <span class="redup">· ' + esc(b.siswa.kelas) + '</span>' : '';
        switch (b.jenis) {
          case 'kartu': return '<span class="pil ungu">Kartu</span> ' + nm;
          case 'kartuLama': return '<span class="pil ungu">Kartu (sudah tercatat)</span> ' + nm;
          case 'sudahKartu': return '<span class="pil kuning">Kartu, tapi foto ini sudah ditandai: ' + esc(b.r.nama || '') + '</span> ' + nm;
          case 'ikut': return ikon('panah', 'k') + ' ' + nm + (banyak[b.siswa.id] && b.ke > 6 ? ' <span class="pil kuning">foto ke-' + b.ke + ' setelah kartu, periksa</span>' : '');
          case 'langsung': return '<span class="pil biru">QR di foto</span> ' + nm;
          case 'asing': return '<span class="pil merah">NISN ' + esc(b.nisn) + ' tidak ada di data siswa</span>';
          case 'sudah': return '<span class="redup">Sudah ditandai: ' + esc(b.r.nama || '—') + ' (tidak diubah)</span>';
          case 'tanpaKartu': return '<span class="redup">Belum ada kartu sebelum foto ini</span>';
          default: return '<span class="redup">QR tidak terbaca</span>';
        }
      };
      isi.innerHTML = '<div class="ringkas-qr">' +
        '<span class="pil ungu">' + nKartu + ' kartu terbaca</span><span class="pil biru">' + nTanda + ' foto akan ditandai</span>' +
        (hitung('tanpaKartu') + hitung('tanpaQR') ? '<span class="pil abu">' + (hitung('tanpaKartu') + hitung('tanpaQR')) + ' foto tanpa QR</span>' : '') +
        (hitung('asing') ? '<span class="pil merah">' + hitung('asing') + ' NISN tidak dikenal</span>' : '') +
        (Object.keys(banyak).length ? '<span class="pil kuning">' + Object.keys(banyak).length + ' kartu diikuti lebih dari 6 foto</span>' : '') + '</div>' +
        '<div class="redup kecil" style="margin:8px 0">Hilangkan centang pada foto yang keliru. Foto tanpa centang tetap bisa ditandai lewat link atau Periksa Foto.</div>' +
        '<div class="daftar-qr" id="pq-daftar">' + baris.map(function (b, i) {
          var bisa = b.jenis === 'kartu' || b.jenis === 'ikut' || b.jenis === 'langsung';
          return '<label class="baris-qr' + (b.jenis === 'kartu' || b.jenis === 'kartuLama' ? ' kartu-awal' : '') + '"><input type="checkbox" data-i="' + i + '"' + (b.pilih ? ' checked' : '') + (bisa ? '' : ' disabled') + '>' +
            '<img data-foto="' + esc(b.r.id) + '" alt=""><span class="mono nama-file">' + esc(b.r.namaBaru || b.r.namaAsli) + '</span><span class="hasil">' + label(b) + '</span></label>';
        }).join('') + '</div>';
      C.Gambar.pantau($('#pq-daftar', m), 'kecil');
      var jumlah = function () { return baris.filter(function (b) { return b.pilih; }).length; };
      kaki.innerHTML = '<button class="tbl" type="button" id="pq-ulang">' + ikon('ulang', 'k') + 'Pindai Ulang</button><button class="tbl" type="button" data-tutup>Tutup</button><button class="tbl utama" type="button" id="pq-terapkan">' + ikon('centang', 'k') + '<span>Terapkan</span></button>';
      var tb = $('#pq-terapkan', kaki), segarTombol = function () {
        var k = baris.filter(function (b) { return b.pilih && b.jenis === 'kartu'; }).length, j = jumlah() - k;
        $('span', tb).textContent = j || k ? 'Terapkan (' + j + ' foto' + (k ? ' + ' + k + ' kartu' : '') + ')' : 'Terapkan'; tb.disabled = !(j || k);
      };
      segarTombol();
      $('#pq-daftar', m).addEventListener('change', function (e) { var c = e.target.closest('[data-i]'); if (!c) return; baris[+c.getAttribute('data-i')].pilih = c.checked; segarTombol(); });
      $('#pq-ulang', kaki).onclick = langkahAwal;
      tb.onclick = function () {
        var kartu = [], tanda = [];
        baris.forEach(function (b) {
          if (!b.pilih) return;
          if (b.jenis === 'kartu') kartu.push({ fotoId: b.r.id, siswaId: b.siswa.id });
          else tanda.push({ fotoId: b.r.id, siswaId: b.siswa.id, cara: b.jenis === 'langsung' ? 'langsung' : 'ikut' });
        });
        C.sibuk(tb, true);
        T('foto.qr', { sesiId: sesiId, kartu: kartu, tanda: tanda }, { sesudah: [['sesi.detail', { id: sesiId }], ['inti', {}]] }).then(function (r) {
          md.tutup();
          C.toast(r.ditandai + ' foto ditandai' + (r.kartu ? ', ' + r.kartu + ' foto kartu dicatat' : '') + (r.dilewati ? '. ' + r.dilewati + ' foto dilewati karena baru saja ditandai orang lain' : ''), 'ok');
          Router.muatUlang();
        }, function (er) { C.sibuk(tb, false); C.toast(er.message, 'salah'); });
      };
    };
    langkahAwal();
  }

  window.CFS.Admin = { mulai: mulai };
})();
