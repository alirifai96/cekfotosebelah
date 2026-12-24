/* =====================================================================
 * inti.js — Klien API (POST text/plain), lapisan data SWR + batch +
 * dedupe, cache gambar, dan alat tampilan (ikon, toast, modal)
 * Pola: gas-scale-turbo2
 * ===================================================================== */
(function () {
  'use strict';
  var CFG = window.APP_CONFIG || {};

  /* ---------- ikon garis (SVG inline) */
  var P = {
    kamera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3.2"/>',
    rumah: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
    toga: '<path d="M22 9 12 4 2 9l10 5 10-5z"/><path d="M6 11.2V16c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.8"/><path d="M22 9v6"/>',
    siswa: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16 14.3c2.6-.4 4.6 1.2 5 4.2"/>',
    galeri: '<rect x="7" y="3" width="14" height="14" rx="2"/><path d="M3 7v12a2 2 0 0 0 2 2h12"/><path d="m7 14 4-4 3 3 2-2 5 5"/>',
    periksa: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h4M7 13h3"/><path d="m13 13 2 2 4-4"/>',
    rekap: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M8 13h8M8 17h5"/>',
    gir: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    keluar: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    tambah: '<path d="M12 5v14M5 12h14"/>', salin: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    cari: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', bawah: '<path d="m6 9 6 6 6-6"/>', kanan: '<path d="m9 6 6 6-6 6"/>', kiri: '<path d="m15 6-6 6 6 6"/>',
    kebab: '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>', kembali: '<path d="M19 12H5"/><path d="m12 19-7-7 7-7"/>',
    centang: '<path d="M20 6 9 17l-5-5"/>', centangLingkar: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>', silang: '<path d="M18 6 6 18M6 6l12 12"/>',
    gembok: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    segitiga: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    seru: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>', tautan: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    putus: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 0 1 4 8"/><path d="M8 12h4"/><path d="m2 2 20 20"/>', zoom: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', luar: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    ulang: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>', unggah: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
    panah: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', orang: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/>', orangCek: '<circle cx="10" cy="8" r="4"/><path d="M2 21c.8-4 4-6 8-6 1.4 0 2.7.2 3.8.7"/><path d="m16 18 2 2 4-4"/>',
    titik: '<circle cx="12" cy="12" r="9"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>', sampah: '<path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    pensil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', mata: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    mataTutup: '<path d="M17.9 17.9A10 10 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 4.1-5.1M9.9 5.2A9 9 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2M14.1 14.2a3 3 0 1 1-4.2-4.2"/><path d="m2 2 20 20"/>',
    drive: '<path d="M8 3h8l6 10.5-4 7H6l-4-7z"/><path d="M8 3l6 10.5H2M16 3 10 13.5M22 13.5H10l-4 7"/>', tabel: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    pesta: '<path d="M5.8 11.3 2 22l10.7-3.8"/><path d="M4 3h.01M22 8h.01M15 2h.01M22 20h.01"/><path d="m22 2-2.2.8a3 3 0 0 0-1.9 3.6v0a3 3 0 0 1-2 3.7L15 10.5"/><path d="M11 13a8.2 8.2 0 0 0-5.2-1.7"/><path d="M13 11c1.5 1.8 2 3.6 1.7 5.2"/>',
    kalender: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
    unduh: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    cetak: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>'
  };
  function ikon(nama, kelas) { return '<svg class="ikon' + (kelas ? ' ' + kelas : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[nama] || '') + '</svg>'; }

  /* ---------- alat umum */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function tgl(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[3]) + ' ' + BULAN[+m[2] - 1] + ' ' + m[1] : (s || '—'); }
  function tglJam(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}:\d{2})/); return m ? tgl(s) + ' ' + m[4] : tgl(s); }
  function relatif(s, sekarang) {
    var a = parseWaktu(s), b = sekarang ? parseWaktu(sekarang) : Date.now(); if (!a) return '';
    var d = Math.max(0, Math.round((b - a) / 60000));
    if (d < 1) return 'baru saja'; if (d < 60) return d + ' menit lalu';
    var j = Math.round(d / 60); if (j < 24) return j + ' jam lalu';
    var h = Math.round(j / 24); return h < 30 ? h + ' hari lalu' : tgl(s);
  }
  function parseWaktu(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?/); return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)).getTime() : 0; }
  function inisial(nama) { var p = String(nama || '').trim().split(/\s+/); return ((p[0] || '')[0] || '').toUpperCase() + ((p[1] || '')[0] || '').toUpperCase(); }
  function acakId(n) { var h = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', a = new Uint8Array(n || 20), s = ''; (window.crypto || window.msCrypto).getRandomValues(a); for (var i = 0; i < a.length; i++) s += h[a[i] % h.length]; return s; }
  function cocok(teks, q) { return String(teks || '').toLowerCase().indexOf(String(q || '').toLowerCase().trim()) > -1; }
  var simpanan = {
    get: function (k, def) { try { var v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { } }
  };

  /* ---------- notifikasi, modal, konfirmasi */
  function toast(pesan, jenis) {
    var w = $('#toast-wadah'); if (!w) { w = el('<div id="toast-wadah" role="status" aria-live="polite"></div>'); document.body.appendChild(w); }
    jenis = jenis || 'ok';
    var t = el('<div class="toast ' + jenis + '">' + ikon(jenis === 'ok' ? 'centangLingkar' : jenis === 'salah' ? 'seru' : jenis === 'peringatan' ? 'segitiga' : 'info') + '<span></span></div>');
    $('span', t).textContent = pesan; w.appendChild(t);
    setTimeout(function () { t.style.transition = 'opacity .25s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 260); }, jenis === 'salah' ? 5000 : 2800);
  }
  function modal(o) {
    var lapis = el('<div class="lapis"></div>'), kelas = o.laci ? 'laci' : 'modal' + (o.lebar ? ' lebar' : '') + (o.kelas ? ' ' + o.kelas : '');
    var m = el('<div class="' + kelas + '" role="dialog" aria-modal="true"><div class="modal-kepala"><h3></h3><button class="tbl hantu ik" type="button" data-tutup aria-label="Tutup">' + ikon('silang') + '</button></div><div class="modal-isi"></div><div class="modal-kaki"></div></div>');
    $('h3', m).textContent = o.judul || ''; if (!o.judul) $('.modal-kepala', m).remove();
    if (typeof o.isi === 'string') $('.modal-isi', m).innerHTML = o.isi; else if (o.isi) $('.modal-isi', m).appendChild(o.isi);
    if (o.kaki) $('.modal-kaki', m).innerHTML = o.kaki; else $('.modal-kaki', m).remove();
    var tutup = function () { if (o.saatTutup && o.saatTutup() === false) return; lapis.remove(); if (o.laci) m.remove(); document.removeEventListener('keydown', esc_); };
    var esc_ = function (e) { if (e.key === 'Escape') tutup(); };
    document.addEventListener('keydown', esc_);
    lapis.addEventListener('click', function (e) { if (e.target === lapis && !o.tetap) tutup(); });
    m.addEventListener('click', function (e) { if (e.target.closest('[data-tutup]')) tutup(); });
    if (o.laci) { document.body.appendChild(lapis); document.body.appendChild(m); } else { lapis.appendChild(m); document.body.appendChild(lapis); }
    var f = $('input:not([type=hidden]), textarea, select', $('.modal-isi', m)); if (f && !o.tanpaFokus && window.innerWidth > 700) setTimeout(function () { f.focus(); }, 60);
    return { el: m, tutup: function () { o.saatTutup = null; tutup(); } };
  }
  function konfirmasi(pesan, o) {
    o = o || {};
    return new Promise(function (ok) {
      var md = modal({ kelas: 'konfirmasi', isi: ikon(o.ikon || 'segitiga') + '<div></div>', kaki: '<button class="tbl" type="button" data-batal>' + esc(o.batal || 'Batal') + '</button><button class="tbl ' + (o.bahaya ? 'bahaya' : 'utama') + '" type="button" data-ya>' + esc(o.ya || 'Ya') + '</button>', saatTutup: function () { ok(false); } });
      $('.modal-isi div', md.el).textContent = pesan;
      $('[data-batal]', md.el).onclick = function () { md.tutup(); ok(false); };
      $('[data-ya]', md.el).onclick = function () { md.tutup(); ok(true); };
      setTimeout(function () { $('[data-ya]', md.el).focus(); }, 50);
    });
  }
  function salin(teks, label) {
    var ok = function () { toast((label || 'Teks') + ' tersalin', 'ok'); };
    var cadangan = function () {
      var ta = el('<textarea style="position:fixed;opacity:0;left:-999px"></textarea>'); ta.value = teks; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { window.prompt('Salin teks ini:', teks); } ta.remove();
    };
    try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(teks).then(ok, cadangan); else cadangan(); } catch (e) { cadangan(); }
  }
  function sibuk(btn, ya) { if (!btn) return; btn.classList.toggle('sibuk', !!ya); btn.disabled = !!ya; }

  /* ---------- bilah progres atas */
  var Muat = { n: 0, bar: null,
    mulai: function () { if (!this.bar) { this.bar = el('<div id="muat-bar"></div>'); document.body.appendChild(this.bar); } this.n++; var b = this.bar; b.style.opacity = '1'; b.style.width = '30%'; clearTimeout(this.t2); this.t1 = setTimeout(function () { b.style.width = '75%'; }, 400); },
    selesai: function () { var b = this.bar; this.n = Math.max(0, this.n - 1); if (this.n || !b) return; clearTimeout(this.t1); b.style.width = '100%'; this.t2 = setTimeout(function () { b.style.opacity = '0'; setTimeout(function () { b.style.width = '0'; }, 250); }, 150); }
  };

  /* =====================================================================
   * KLIEN API
   * ===================================================================== */
  var BACA = {};
  'auth.boot inti siswa.list sesi.detail foto.list rekap rename.pratinjau penanda.data foto.gambar'.split(' ').forEach(function (a) { BACA[a] = 1; });
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);

  function konfigOk() { return CFG.GAS_URL && !/GANTI|XXXX/.test(CFG.GAS_URL); }
  var API = {
    token: '', putus: false, lastMs: 0, saatAuthGagal: null,
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!konfigOk()) return Promise.reject(new ApiError('KONFIG', 'Konfigurasi belum lengkap: isi GAS_URL di js/config.js.'));
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; if (self.saatTokenBaru) self.saatTokenBaru(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login' && self.saatAuthGagal) self.saatAuthGagal(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch' && !o.tanpaTandai) Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new ApiError('RESPON', 'Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          self.putus = false;
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 3) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (err instanceof ApiError) throw err;
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true;
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Periksa koneksi lalu coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
        });
    },
    hangatkan: function (lingkup) {
      if (!konfigOk()) return;
      try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };

  /* =====================================================================
   * LAPISAN DATA — SWR 30 dtk, dedupe, epoch tulis, batch per tik
   * ===================================================================== */
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000, uid: 'anon', saatBerubah: null,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return !!(e && !e.tulis); },
    _jaringan: function (a, p, k, latar, segarkan) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, segarkan ? Object.assign({ _fresh: true }, p || {}) : p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && self.saatBerubah) self.saatBerubah(k);
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
            .then(function (hasil) {
              paket.forEach(function (j, i) {
                var r = hasil[i] || {};
                if (r.tokenBaru) { API.token = r.tokenBaru; if (API.saatTokenBaru) API.saatTokenBaru(r.tokenBaru); }
                if (r.ok) j.ok(r.data);
                else { if (r.error && r.error.code === 'AUTH_REQUIRED' && API.saatAuthGagal) API.saatAuthGagal(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
              });
            }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      this.simpanSesi();
    },
    isi: function (a, p, d) { this.c[this.kunci(a, p)] = { d: d, t: Date.now(), h: hashData(d) }; },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + this.uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Data.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + this.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; o[k].tulis = false; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  /* =====================================================================
   * SIMPANAN FOTO DI HP (IndexedDB) — foto yang pernah tampil tidak
   * diunduh lagi saat halaman dimuat ulang. Dihapus otomatis setelah 7 hari.
   * ===================================================================== */
  var Tetap = {
    db: null, buka_: null, MAKS: 700, UMUR: 7 * 864e5, antre: {}, t: null,
    buka: function () {
      var self = this;
      if (this.buka_) return this.buka_;
      this.buka_ = new Promise(function (ok) {
        try {
          var r = indexedDB.open('cfs-foto', 1);
          r.onupgradeneeded = function () { var st = r.result.createObjectStore('g', { keyPath: 'k' }); st.createIndex('t', 't'); };
          r.onsuccess = function () { self.db = r.result; ok(self.db); setTimeout(function () { self.rapikan(); }, 4000); };
          r.onerror = r.onblocked = function () { ok(null); };
        } catch (e) { ok(null); }
      });
      return this.buka_;
    },
    ambil: function (kunci) {
      return this.buka().then(function (db) {
        if (!db || !kunci.length) return {};
        return new Promise(function (ok) {
          var out = {}, tx; try { tx = db.transaction('g', 'readonly'); } catch (e) { return ok(out); }
          var st = tx.objectStore('g'), batas = Date.now() - Tetap.UMUR;
          kunci.forEach(function (k) { var r = st.get(k); r.onsuccess = function () { var v = r.result; if (v && v.t > batas) out[k] = v.d; }; });
          tx.oncomplete = function () { ok(out); }; tx.onerror = tx.onabort = function () { ok(out); };
        });
      });
    },
    simpan: function (k, d) {
      var self = this; this.antre[k] = d;
      if (this.t) return;
      this.t = setTimeout(function () {
        var q = self.antre; self.antre = {}; self.t = null;
        self.buka().then(function (db) {
          if (!db) return;
          try { var st = db.transaction('g', 'readwrite').objectStore('g'), now = Date.now(); Object.keys(q).forEach(function (k) { st.put({ k: k, d: q[k], t: now }); }); } catch (e) { }
        });
      }, 400);
    },
    rapikan: function () {                                    // buang yang kedaluwarsa & yang terlama bila terlalu banyak
      var db = this.db, self = this; if (!db) return;
      try {
        var st = db.transaction('g', 'readwrite').objectStore('g'), r = st.count();
        r.onsuccess = function () {
          var lebih = Math.max(0, r.result - self.MAKS), batas = Date.now() - self.UMUR;
          st.index('t').openCursor().onsuccess = function (e) { var c = e.target.result; if (!c) return; if (lebih > 0 || c.value.t < batas) { c.delete(); lebih--; c.continue(); } };
        };
      } catch (e) { }
    }
  };

  /* =====================================================================
   * CACHE GAMBAR — memori → simpanan HP → server (beberapa foto sekaligus)
   * ===================================================================== */
  var Gambar = {
    c: {}, urutan: [], tunggu: {}, antre: {}, MAKS: 220, konteks: function () { return {}; },
    kunci: function (id, uk) { return uk + ':' + id; },
    ada: function (id, uk) { return this.c[this.kunci(id, uk || 'besar')] || null; },
    ambil: function (ids, uk) {
      uk = uk || 'besar'; var self = this, janji = [];
      ids.forEach(function (id) {
        var k = self.kunci(id, uk);
        if (self.c[k]) return;
        if (!self.tunggu[k]) {
          self.tunggu[k] = new Promise(function (ok) { (self.antre[uk] = self.antre[uk] || []).push({ id: id, ok: ok }); });
          if (!self['_t' + uk]) self['_t' + uk] = setTimeout(function () { self._kirim(uk); }, 0);
        }
        janji.push(self.tunggu[k]);
      });
      return Promise.all(janji).then(function () { var o = {}; ids.forEach(function (id) { o[id] = self.c[self.kunci(id, uk)] || ''; }); return o; });
    },
    _kirim: function (uk) {
      var self = this, q = this.antre[uk] || []; this.antre[uk] = []; this['_t' + uk] = null;
      var selesai = function (x) { delete self.tunggu[self.kunci(x.id, uk)]; x.ok(); };
      Tetap.ambil(q.map(function (x) { return self.kunci(x.id, uk); })).then(function (hp) {
        var sisa = [];
        q.forEach(function (x) { var d = hp[self.kunci(x.id, uk)]; if (d) { self._simpan(self.kunci(x.id, uk), d, true); selesai(x); } else sisa.push(x); });
        var per = uk === 'kecil' ? 12 : 3;                      // 3 foto besar per panggilan → beberapa panggilan berjalan paralel
        for (var i = 0; i < sisa.length; i += per) (function (paket) {
          API.panggil('foto.gambar', Object.assign({ ids: paket.map(function (x) { return x.id; }), uk: uk }, self.konteks()), { diam: true })
            .then(function (g) { paket.forEach(function (x) { if (g[x.id]) self._simpan(self.kunci(x.id, uk), g[x.id]); selesai(x); }); },
              function () { paket.forEach(selesai); });
        })(sisa.slice(i, i + per));
      });
    },
    _simpan: function (k, data, dariHp) {
      if (!this.c[k]) this.urutan.push(k);
      this.c[k] = data;
      if (!dariHp) Tetap.simpan(k, data);
      while (this.urutan.length > this.MAKS) { var buang = this.urutan.shift(); delete this.c[buang]; }
    },
    lupakan: function (id) { delete this.c[this.kunci(id, 'besar')]; delete this.c[this.kunci(id, 'kecil')]; },
    /* isi <img data-foto="id"> yang terlihat di layar, bertahap */
    pantau: function (wadah, uk) {
      var self = this, imgs = $$('img[data-foto]', wadah);
      var isi = function (img) { var id = img.getAttribute('data-foto'), d = self.ada(id, uk); if (d) { img.src = d; return; } self.ambil([id], uk).then(function (o) { if (o[id] && img.isConnected) img.src = o[id]; }); };
      if (!('IntersectionObserver' in window)) { imgs.forEach(isi); return; }
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); isi(e.target); } }); }, { rootMargin: '400px' });
      imgs.forEach(function (img) { var d = self.ada(img.getAttribute('data-foto'), uk); if (d) img.src = d; else io.observe(img); });
    }
  };

  window.CFS = { CFG: CFG, ikon: ikon, esc: esc, $: $, $$: $$, el: el, debounce: debounce, jeda: jeda, tgl: tgl, tglJam: tglJam, relatif: relatif, inisial: inisial,
    acakId: acakId, cocok: cocok, simpanan: simpanan, toast: toast, modal: modal, konfirmasi: konfirmasi, salin: salin, sibuk: sibuk, Muat: Muat,
    API: API, ApiError: ApiError, Data: Data, Q: Q, T: T, Gambar: Gambar, hashData: hashData, konfigOk: konfigOk, BACA: BACA };
})();
