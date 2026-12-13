/* ===== Maalmizaniy · UJI Konversi-A + B — tampilan & aksi (Konversi-B: lihat ui-b.js) =====
   Hanya: masuk + sambung spreadsheet UJI · Akun ringkas · Impor koran (gerbang saldo) · Koran tersimpan
   (lihat ulang baris, hapus/timpa impor, kunci per akun-bulan) · pindah antar-koran (1 baris) · saldo dari koran.
   Penyimpanan perangkat TERPISAH dari app/: IndexedDB "mz-uji", localStorage "mzu.*". */
'use strict';
const BUILD = 'MZUJI:konversi-b-20261214b';
const SHEETS = Object.keys(MZ.SCHEMA);
const S = { scr: 'boot', cfg: null, raw: null, meta: null, D: null, view: 'koran', imp: null, dok: null, pd: null, thn: '', buka: {}, f: { cari: '', akun: '', masalah: false }, anim: { view: true, data: false, akun: '' }, drKey: '', form: null, tanya: null, toast: null, busy: '', mask: true, err: '' };
let X = {};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = (v) => (v == null ? '—' : S.mask ? '•••••' : (v < 0 ? '−' : '') + (Math.abs(v) / 100).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const pill = (t, c) => '<span class="pill ' + (c ? 'p-' + c : '') + '">' + esc(t) + '</span>';
const diHP = () => window.matchMedia('(max-width:700px)').matches;
const lsAmbil = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
const waktuKini = () => new Date().toISOString().slice(0, 16).replace('T', ' ');
function tanya(judul, isi, ok, bahaya) { return new Promise((res) => { S.tanya = { judul, isi, ok, bahaya, res }; render(); }); }
function pesan(t, err) { S.toast = { t, err }; clearTimeout(pesan.h); pesan.h = setTimeout(() => { S.toast = null; render(); }, err ? 9000 : 5000); render(); }

function hitung() {
  const D = S.D = MZ.bangun(S.raw);
  const docs = KV.dokumen(D);
  X = { docs, pindah: KV.pindah(D), bulan: MZ.rekonList(D).slice().sort(), stTrx: KVB.status(D) }; X.isu = KV.isuPindah(X.pindah);
  X.saldo = MZ.saldo(D, X.bulan);
}

/* ---------- Google: masuk, sinkron, antrean tulis (diambil dari v8.6) ---------- */
async function pastikanLogin() {
  if (G.aktif()) return;
  S.busy = 'Menunggu login Google…'; render();
  await G.login(S.cfg.email);
  const em = await G.email();
  if (S.cfg.email && em !== S.cfg.email) { G.logout(); throw new Error('Akun ' + em + ' tidak diizinkan. Hanya ' + S.cfg.email + '.'); }
  try { await SEC.taruh('tok', G.sesi()); } catch (e) {}
}
async function sinkron(opsi) {
  if (ANTRI.L.length) { await kirimAntri(); if (ANTRI.L.length) { pesan('Masih ada ' + ANTRI.L.length + ' perubahan yang belum terkirim — dikirim dulu sebelum membaca ulang.', true); return; } }
  try {
    await pastikanLogin();
    S.busy = 'Membuka database UJI…'; render();
    S.meta = await G.meta(S.cfg.ssId);
    const ada = SHEETS.filter((n) => S.meta.sheets[n] != null);
    const raw = await G.baca(S.cfg.ssId, ada, ['Transaksi'].filter((n) => ada.includes(n)));
    SHEETS.forEach((n) => { if (!raw.values[n]) raw.values[n] = [[]]; });
    S.raw = raw; S.waktu = new Date().toISOString();
    await SEC.taruh('snap', { raw, waktu: S.waktu, title: S.meta.title, sheets: S.meta.sheets });
    hitung();
    if (!(opsi && opsi.diam)) pesan('Data terbaru dimuat · ' + S.D.konv.length + ' baris koran, ' + S.D.dok.length + ' dokumen');
  } catch (e) { pesan(e.message === 'SESI_HABIS' ? 'Sesi Google habis, klik Sinkron lagi.' : e.message, true); throw e; }
  finally { S.busy = ''; render(); }
}
const ANTRI = { L: [], jalan: false, err: '' };
function potongSebelum(raw, R) {
  const v = {}, sh = [...new Set([].concat(R.ubah, R.tambah, R.hapusBaris).map((x) => x.sheet))];
  sh.forEach((n) => { const T = raw.values[n] || [[]], o = { 0: (T[0] || []).slice() }; R.ubah.concat(R.hapusBaris).forEach((x) => { if (x.sheet === n) o[x.row - 1] = (T[x.row - 1] || []).slice(); }); v[n] = o; });
  return { values: v };
}
function rebaseJob(job, kini) {
  const sb = job.sebelum.values, R = job.R, pakai = [], baru = { ubah: [], tambah: R.tambah, hapusBaris: [] };
  const idDi = (n, r) => { const row = (sb[n] || {})[r - 1]; return row && row[0] != null && String(row[0]).trim() !== '' ? String(row[0]).trim() : null; };
  const cari = (n, id, r) => { const T = kini.values[n] || []; if (T[r - 1] && String(T[r - 1][0]).trim() === id) return r; const i = T.findIndex((x, k) => k > 0 && x && String(x[0]).trim() === id); return i > 0 ? i + 1 : 0; };
  for (const u of R.ubah) { const id = idDi(u.sheet, u.row); if (!id) return { ok: false, alasan: 'Sheet ' + u.sheet + ' berubah di tempat lain. Klik "Buang & muat ulang", lalu ulangi.' };
    const r = cari(u.sheet, id, u.row); if (!r) continue; baru.ubah.push(Object.assign({}, u, { row: r })); pakai.push([u.sheet, r]); }
  for (const x of R.hapusBaris) { const id = idDi(x.sheet, x.row); if (!id) return { ok: false, alasan: 'Sheet ' + x.sheet + ' berubah di tempat lain; baris yang akan dihapus tidak bisa dipastikan.' };
    const r = cari(x.sheet, id, x.row); if (r) { baru.hapusBaris.push(Object.assign({}, x, { row: r })); pakai.push([x.sheet, r]); } }
  const v = {}; job.sheets.forEach((n) => { const T = kini.values[n] || [[]]; v[n] = { 0: (T[0] || []).slice() }; }); pakai.forEach(([n, r]) => { v[n][r - 1] = (kini.values[n][r - 1] || []).slice(); });
  job.R = baru; job.sebelum = { values: v }; job.sheets.forEach((n) => { job.n0[n] = (kini.values[n] || []).length; });
  return { ok: true };
}
async function simpanAntri() { try { await SEC.taruh('antri', ANTRI.L); } catch (e) {} }
async function tulis(rencana, label) {
  if (!rencana.ubah.length && !rencana.tambah.length && !rencana.hapusBaris.length) { pesan('Tidak ada yang perlu diubah.'); return false; }
  try {
    const sheets = [...new Set([].concat(rencana.ubah, rencana.tambah, rencana.hapusBaris).map((x) => x.sheet))];
    const job = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), label, R: rencana, sebelum: potongSebelum(S.raw, rencana), sheets, n0: {} };
    sheets.forEach((n) => { job.n0[n] = (S.raw.values[n] || []).length; });
    S.raw = MZ.terapkanSheet(S.raw, rencana, null); S.waktu = new Date().toISOString(); hitung(); simpanSnap();
    ANTRI.L.push(job); await simpanAntri();
    pesan(label + ' · tersimpan');
    kirimAntri();
    return true;
  } catch (e) { pesan(e.message, true); return false; }
  finally { render(); }
}
async function kirimAntri() {
  if (ANTRI.jalan || !ANTRI.L.length || !S.cfg || !S.cfg.ssId) { render(); return; }
  if (!G.aktif()) { S.perluMasuk = true; render(); return; }
  ANTRI.jalan = true; ANTRI.err = ''; render();
  try {
    while (ANTRI.L.length) {
      const job = ANTRI.L[0];
      if (!cadangan.t || Date.now() - cadangan.t > 10 * 60000) { cadangan.t = Date.now(); await cadangan(job.label); }
      let h;
      try { h = await G.tulis(S.cfg.ssId, job.R, job.sebelum, S.meta.sheets); }
      catch (e) {
        if (!/berubah sejak dibaca/.test(e.message) || (job.rebase || 0) >= 2) throw e;
        const kini = await G.baca(S.cfg.ssId, job.sheets), info = rebaseJob(job, kini);
        if (!info.ok) throw new Error(info.alasan);
        job.rebase = (job.rebase || 0) + 1; await simpanAntri(); continue;
      }
      ANTRI.L.shift(); await simpanAntri();
      const geser = Object.keys(h.posisi || {}).some((n) => h.posisi[n] && h.posisi[n] !== job.n0[n] + 1);
      if (geser || job.rebase || job.R.hapusBaris.length) verifikasiLatar(job.sheets);
    }
  } catch (e) {
    if (e.message === 'SESI_HABIS') S.perluMasuk = true; else ANTRI.err = e.message;
  } finally { ANTRI.jalan = false; render(); }
}
window.addEventListener('online', () => kirimAntri());
async function perbaruiSesi() {
  try {
    await G.login(S.cfg.email);
    const em = await G.email(); if (S.cfg.email && em !== S.cfg.email) { G.logout(); throw new Error('Akun ' + em + ' tidak diizinkan. Hanya ' + S.cfg.email + '.'); }
    try { await SEC.taruh('tok', G.sesi()); } catch (e) {}
    S.perluMasuk = false; render();
    if (ANTRI.L.length) await kirimAntri(); else await sinkron({ diam: true }).catch(() => {});
  } catch (e) { pesan(e.message, true); }
}
async function cadangan(label) {
  try {
    await SEC.taruh('cad:' + Date.now(), { raw: S.raw, label, waktu: new Date().toISOString() });
    const semua = (await SEC.daftar()).filter((k) => String(k).startsWith('cad:')).sort();
    await Promise.all(semua.slice(0, Math.max(0, semua.length - 10)).map((k) => SEC.hapus(k)));
  } catch (e) { console.warn('cadangan gagal', e); }
}
function simpanSnap() { clearTimeout(simpanSnap.t); simpanSnap.t = setTimeout(simpanSnapNow, 1500); }
function simpanSnapNow() { simpanSnap.t = null; if (!S.raw || !S.meta) return Promise.resolve(); return SEC.taruh('snap', { raw: S.raw, waktu: S.waktu, title: S.meta.title, sheets: S.meta.sheets }).catch(() => {}); }
function verifikasiLatar(sheets) {
  const raw0 = S.raw; if (ANTRI.L.length) return;
  (async () => {
    try {
      const r = await G.baca(S.cfg.ssId, sheets, sheets.filter((n) => n === 'Transaksi'));
      if (S.raw !== raw0 || ANTRI.L.length) return;
      if (sheets.some((n) => JSON.stringify(r.values[n]) !== JSON.stringify(S.raw.values[n]))) { S.raw = { values: Object.assign({}, S.raw.values, r.values), formulas: Object.assign({}, S.raw.formulas, r.formulas) }; hitung(); simpanSnap(); render(); }
    } catch (e) { console.warn('verifikasi latar gagal', e); }
  })();
}

/* ---------- pembaca file (diambil dari v8.6; pdf.js dipakai bersama dari ../app/) ---------- */
const CDN = { pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs', worker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs', xlsx: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js' };
const LIB = { pdf: '../app/pdf.min.mjs', worker: '../app/pdf.worker.min.mjs' };
let PDFJS = null;
async function muatPdf() {
  if (!PDFJS) { try { PDFJS = await import(LIB.pdf); PDFJS.GlobalWorkerOptions.workerSrc = LIB.worker; } catch (e) { PDFJS = await import(CDN.pdf); PDFJS.GlobalWorkerOptions.workerSrc = CDN.worker; } }
  return PDFJS;
}
function muatXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = CDN.xlsx; s.onload = () => (window.XLSX ? res(window.XLSX) : rej(new Error('kosong'))); s.onerror = () => rej(new Error('Tidak bisa memuat pembaca Excel (cek koneksi).')); document.head.appendChild(s); });
}
function mintaSandiPdf(nama, salah) { return new Promise((res) => { if (S.sandiPdf) S.sandiPdf.res(''); S.sandiPdf = { nama, salah, res }; render(); }); }
async function bacaPdf(file, buf) {
  const lib = await muatPdf();
  const task = lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false });
  task.onPassword = (update, reason) => { mintaSandiPdf(file.name, reason === 2).then((pw) => { if (pw) update(pw); else task.destroy(); }); };
  const pdf = await task.promise, pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 1 }), tc = await pg.getTextContent();
    pages.push({ items: tc.items.filter((it) => it.str).map((it) => ({ str: it.str, x: it.transform[4], y: vp.height - it.transform[5], w: it.width, f: it.fontName })) });
  }
  return pages;
}
async function hashFile(buf) { const h = await crypto.subtle.digest('SHA-256', buf); return Array.from(new Uint8Array(h)).slice(0, 8).map((b) => b.toString(16).padStart(2, '0')).join(''); }

/* ---------- impor: unggah → gerbang → simpan Konversi + Dokumen ---------- */
function impBaru() { return { docs: [], tabel: [], dok: [], timpa: {}, lihat: '' }; }
async function unggah(files, timpaId) {
  S.imp = S.imp || impBaru(); S.view = 'impor'; S.dok = null;
  for (const file of Array.from(files || [])) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    try {
      S.busy = 'Membaca ' + file.name + '…'; render();
      const buf = await file.arrayBuffer(), hash = await hashFile(buf);
      if (S.imp.docs.some((d) => d.hash === hash)) { pesan(file.name + ' sudah ada di daftar.'); continue; }
      let d;
      if (ext === 'pdf') {
        const pages = await bacaPdf(file, buf);
        if (!pages.some((p) => p.items.length)) throw new Error(file.name + ': PDF berupa gambar (hasil scan), tidak ada teks yang bisa dibaca.');
        d = IMPB.dariPdf(pages, file.name);
        if (d.rincian === 'gojek') { pesan(file.name + ' = riwayat Gojek (rincian belanja, bukan koran) — dipakai di tahap Konversi-C.'); continue; }
        if (d.gagal) throw new Error(file.name + ': format belum dikenali. Baris awal: ' + (d.contoh || []).slice(0, 4).join(' / '));
      } else if (ext === 'csv' || ext === 'txt') d = IMPB.dariCsv(new TextDecoder().decode(buf), file.name);
      else if (ext === 'xlsx' || ext === 'xls') {
        const XL = await muatXlsx(), wb = XL.read(new Uint8Array(buf), { type: 'array', cellDates: true });
        const R = XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' }).map((r) => r.map((v) => (v instanceof Date ? v : String(v == null ? '' : v).trim()))).filter((r) => r.some((v) => v !== ''));
        d = { tabel: R, map: IMPB.tebakKolom(R), nama: file.name, jenis: 'xlsx' };
      } else throw new Error(file.name + ': hanya PDF, CSV, atau Excel.');
      if (d.tabel) { S.imp.tabel.push(Object.assign(d, { hash, akun: '' })); continue; }
      d.hash = hash; d.akun = IMPOR.akunDari(S.D, d, S.cfg.peta);
      S.imp.docs.push(d);
    } catch (e) { pesan(e.message, true); }
  }
  if (timpaId) S.imp.timpa[timpaId] = true;
  S.busy = ''; susunImpor();
}
function susunImpor() {
  const I = S.imp; if (!I) return;
  I.docs.sort((a, b) => String(a.bulan || '').localeCompare(String(b.bulan || '')));
  const akhirPer = {};
  I.dok = I.docs.map((d) => {
    const id = 'KV-' + String(d.akun || '').replace(/\s+/g, '') + '-' + String(d.bulan || '');
    const o = Object.assign(IMPOR.dokumen(S.D, d, d.akun, akhirPer[d.akun], { timpa: !!I.timpa[id] }), { hash: d.hash });
    if (d.akun) akhirPer[d.akun] = o; return o;
  });
  render();
}

/* ---------- tampilan ---------- */
const GLOGO = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const UJI = '<span class="pill p-kuning" style="margin-left:6px">UJI · Konversi-B</span>';
function vMasuk() {
  return '<div class="lock"><div class="card logc"><b style="font-size:var(--fs-title)">Maalmizaniy' + UJI + '</b><div class="mute">Database UJI di Google Drive Anda.</div>' +
    '<button class="btn glog" data-a="masuk">' + GLOGO + ' Masuk dengan Google</button>' + (S.err ? '<div class="out">' + esc(S.err) + '</div>' : '') +
    '<div class="sm">Akun selain ' + esc(S.cfg.email || 'pemilik') + ' ditolak' + (S.raw ? ' · <a href="#" data-a="lanjutLokal">Lanjut tanpa masuk (salinan terakhir)</a>' : '') + '</div></div></div>';
}
const cekSandi = (p) => (String(p).length < 8 ? 'Kata sandi minimal 8 karakter.' : !/[a-z]/i.test(p) || !/\d/.test(p) ? 'Kata sandi harus campuran huruf dan angka.' : '');
function vKunciLayar() {
  const baru = S.scr === 'buatpin';
  return '<div class="lock"><form class="card lockc" data-f="' + (baru ? 'buatpin' : 'pin') + '"><b style="font-size:var(--fs-title)">Maalmizaniy' + UJI + '</b>' +
    (baru ? '<div class="sm">Kata sandi khusus versi UJI di perangkat ini (terpisah dari aplikasi harian). Min. 8 karakter, huruf &amp; angka.</div><input type="password" name="p1" autocomplete="new-password" placeholder="Kata sandi baru" required><input type="password" name="p2" autocomplete="new-password" placeholder="Ulangi kata sandi" required>'
      : '<div class="sm">Kata sandi versi UJI</div><input type="password" name="p1" autocomplete="current-password" placeholder="Kata sandi" autofocus required>') +
    (S.err ? '<div class="out">' + esc(S.err) + '</div>' : '') + '<button class="btn pri" style="justify-content:center;height:40px">' + (baru ? 'Simpan kata sandi' : 'Buka') + '</button>' +
    (baru ? '' : '<button type="button" class="btn" data-a="lupa" style="justify-content:center">Lupa? Hapus data UJI di perangkat ini</button>') + '</form></div>';
}
function vSiap() {
  return '<div class="lock"><form class="card lockc" data-f="siap" style="text-align:left"><b style="font-size:var(--fs-title)">Hubungkan spreadsheet UJI</b>' +
    '<div class="sm">Tempel tautan spreadsheet UJI (bukan Maalmizaniy_Dbase asli). Aplikasi hanya membaca, dan menulis saat Anda menyimpan.</div>' +
    '<input type="text" name="ss" placeholder="https://docs.google.com/spreadsheets/d/…" value="' + esc(S.cfg && S.cfg.ssId || '') + '" required style="letter-spacing:0;font-size:var(--fs-body);text-align:left;height:36px">' +
    (S.err ? '<div class="out">' + esc(S.err) + '</div>' : '') + '<button class="btn pri" style="justify-content:center;height:40px">Masuk Google &amp; hubungkan</button></form></div>';
}
const SUBKONV = [['koran', 'Koran tersimpan'], ['impor', 'Impor koran'], ['trx', 'Buat transaksi'], ['cek', 'Cek uji']];
const kepala = () => (S.view === 'akun' ? 'akun' : 'konv');
function vBar() {
  const tab = (k, v, l) => '<button class="kv-tab' + (kepala() === k ? ' on' : '') + '" data-a="view" data-v="' + v + '">' + l + '</button>';
  const st = ANTRI.jalan ? pill('Mengirim ' + ANTRI.L.length + '…', 'biru') : ANTRI.L.length ? '<button class="btn" data-a="' + (S.perluMasuk ? 'masuk' : 'antriCoba') + '" style="color:var(--color-danger)">' + ANTRI.L.length + ' belum terkirim · ' + (S.perluMasuk ? 'klik untuk masuk' : 'coba lagi') + '</button>' : '<button class="btn" data-a="sinkron" title="Baca ulang spreadsheet UJI">⟳ Sinkron</button>';
  return '<header class="kv-hdr"><div class="kv-hrow"><div class="kv-brand"><b>Maalmizaniy</b>' + UJI + '<div class="kv-sub">' + esc((S.meta && S.meta.title) || '') + ' · ' + esc(BUILD) + '</div></div>' +
    '<nav class="kv-tabs">' + tab('konv', S.konvSub || 'koran', 'Konversi') + tab('akun', 'akun', 'Akun &amp; saldo') + '</nav>' +
    '<span class="kv-kanan">' + st + '<button class="btn" data-a="tema" title="Ganti tema">' + (document.documentElement.classList.contains('dark') ? '☀ Terang' : '☾ Gelap') + '</button><button class="btn" data-a="mask" title="Samarkan nominal">' + (S.mask ? '◉ Tampilkan' : '◌ Samarkan') + '</button><button class="btn" data-a="kunci">Kunci</button></span></div></header>' + vFilter();
}
const filterAktif = () => !!(S.f.cari || S.f.akun || S.f.masalah);
function vFilter() {
  const aktif = filterAktif() && (S.view === 'koran' || (S.view === 'trx' && !S.trx)) || (S.view === 'akun' && S.f.cari);
  // sub-menu Konversi (pola RTM: sub-bilah di bawah header berisi segmen sub-menu, lalu filter halaman itu)
  const jml = { impor: S.imp ? S.imp.docs.length : 0, trx: S.trx ? S.trx.L.length : 0 };
  let isi = kepala() === 'konv' ? '<span class="kv-seg kv-submenu" role="tablist">' + SUBKONV.map(([v, l]) => '<button role="tab" class="' + (S.view === v ? 'on' : '') + '" data-a="view" data-v="' + v + '">' + l + (jml[v] ? ' · ' + jml[v] : '') + '</button>').join('') + '</span>' : '';
  if (kepala() === 'konv' && (S.view === 'koran' || (S.view === 'trx' && !S.trx)) && X.docs && X.docs.length) {
    isi += '<span class="kv-pemisah"></span>';
    const T = tahunAktif();
    isi += '<span class="kv-seg">' + T.list.map((t) => '<button class="' + (t === T.thn ? 'on' : '') + '" data-a="thn" data-v="' + t + '">' + t + '</button>').join('') + '</span>' +
      '<label class="kv-cari">⌕<input type="search" data-i="fcari" value="' + esc(S.f.cari) + '" placeholder="Cari akun…" aria-label="Cari akun"></label>' +
      '<select data-i="fakun" aria-label="Akun"><option value="">Semua akun</option>' + akunKoran().map((a) => '<option ' + (S.f.akun === a ? 'selected' : '') + '>' + esc(a) + '</option>').join('') + '</select>' +
      (S.view === 'koran' ? '<span class="kv-seg"><button class="' + (S.f.masalah ? '' : 'on') + '" data-a="fmasalah" data-v="0">Semua</button><button class="' + (S.f.masalah ? 'on' : '') + '" data-a="fmasalah" data-v="1">Perlu tindakan</button></span>' : '');
  } else if (S.view === 'akun') isi += '<label class="kv-cari">⌕<input type="search" data-i="fcari" value="' + esc(S.f.cari) + '" placeholder="Cari akun…" aria-label="Cari akun"></label>';
  return '<div class="kv-filter' + (aktif ? ' aktif' : '') + '"><div class="kv-frow">' + isi + (aktif ? '<span class="kv-kanan"><span class="pill p-kuning kv-fa">FILTER AKTIF</span><button class="btn" data-a="fReset">Reset</button></span>' : '') + '</div></div>';
}


/* Koran tersimpan: kisi 12 bulan (status koran · kunci · isu pindah) + dokumen per akun (bisa dibuka) + laci pindah */
const JENIS = { bank: 'Tabungan', kartu: 'Kartu kredit', tampungan: 'Tampungan', aset: 'Aset' };
const PENDEK = { lengkap: ['✓ Lengkap', 'hijau'], dikunci: ['✓ Lengkap', 'hijau'], selisih: ['! Selisih', 'merah'], 'tanpa-dok': ['! Tanpa Dokumen', 'kuning'], 'belum-verif': ['○ Belum verifikasi', 'kuning'], kosong: ['○ Belum ada koran', 'kuning'] };
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tahunAktif() {
  const t = [...new Set(X.docs.map((d) => d.rekon.slice(0, 4)))].sort();
  if (!S.thn || !t.includes(S.thn)) S.thn = t[t.length - 1];
  return { thn: S.thn, list: t, bulan: BULAN.map((_, i) => S.thn + String(i + 1).padStart(2, '0')) };
}
function akunTampil() {
  const T = tahunAktif(), q = S.f.cari.trim().toLowerCase();
  return akunKoran().filter((a) => (!S.f.akun || a === S.f.akun) && (!q || a.toLowerCase().includes(q)) && (!S.f.masalah || T.bulan.some((m) => perluTindakan(a, m))));
}
function perluTindakan(akun, ym) {
  const d = sel(akun, ym), n = X.isu[akun + '|' + ym];
  return !!(d && !['lengkap', 'dikunci'].includes(d.status)) || !!(n && n.isu) || !!(d && d.id && ((X.stTrx || {})[d.id] || {}).belum);
}
function akunKoran() {
  return [...new Set(X.docs.map((d) => d.akun))].sort((x, y) => ((S.D.akunBy[x] || {}).urutan || 99) - ((S.D.akunBy[y] || {}).urutan || 99) || x.localeCompare(y));
}
function sel(akun, ym) {
  const L = X.docs.filter((d) => d.akun === akun), d = L.find((x) => x.rekon === ym); if (d) return d;
  const awal = L.map((x) => x.rekon).sort()[0], akhir = X.docs.map((x) => x.rekon).sort().pop();
  return awal && ym > awal && ym <= akhir ? { status: 'kosong', akun, rekon: ym } : null;
}
/* ===== penanda status — SATU kosakata & SATU komponen (badge .pill dari panduan tema) dipakai di kisi, tabel, dan laci =====
   Koran : ✓ Lengkap (hijau) · ! Selisih (merah) · ! Tanpa Dokumen (kuning) · ○ Belum verifikasi (kuning) · ○ Belum ada (kuning)
   Pindah: ⇄ n lengkap (abu, tenang) · ⇄ n isu (merah)
   Transaksi: ≡ n transaksi (abu) · ≡ n belum transaksi (kuning)
   Kunci : Dikunci (biru) · Terbuka (abu)
   Pindah per item: ✓ Lengkap · ◷ Menunggu · ! Tidak ketemu
   Yang normal tampil tenang; yang perlu tindakan (merah/kuning) menonjol. */
const IK = {
  kunci: '<svg class="kv-ik" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.6" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  buka: '<svg class="kv-ik" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.5-.8" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>'
};
const ST_KORAN = { lengkap: ['✓', 'Lengkap', 'hijau'], dikunci: ['✓', 'Lengkap', 'hijau'], selisih: ['!', 'Selisih', 'merah'], 'tanpa-dok': ['!', 'Tanpa Dokumen', 'kuning'], 'belum-verif': ['○', 'Belum verifikasi', 'kuning'], kosong: ['○', 'Belum ada', 'kuning'] };
const ST_PINDAH = { lengkap: ['✓', 'Lengkap', 'hijau'], menunggu: ['◷', 'Menunggu', 'kuning'], 'tidak-ketemu': ['!', 'Tidak ketemu', 'merah'] };
/* badge: ikon + teks; bila a diisi menjadi tombol (tetap tampak sama) */
function badge(ikon, teks, warna, a, judul, lebar) {
  const k = 'pill st p-' + warna + (lebar ? ' kv-lebar' : '') + (a ? ' kv-klik' : '');
  return (a ? '<button class="' + k + '" ' + a : '<span class="' + k + '"') + (judul ? ' title="' + esc(judul) + '"' : '') + '><i>' + ikon + '</i>' + teks + (a ? '</button>' : '</span>');
}
const kosongBadge = () => '<span class="kv-slot"></span>';
function bKoran(d, lebar) {
  if (!d) return lebar ? kosongBadge() : '';
  const c = ST_KORAN[d.status];
  return badge(c[0], c[1], c[2], d.id ? 'data-a="dokBuka" data-v="' + esc(d.id) + '"' : '', d.id ? KV.LABEL[d.status][0].replace(/^\W+/, '') + ' — buka dokumen' : 'Belum ada koran bulan ini', lebar);
}
function bPindah(akun, ym, lebar) {
  const n = X.isu[akun + '|' + (ym || '')], a = 'data-a="pdBuka" data-akun="' + esc(akun) + '" data-ym="' + (ym || '') + '"';
  if (!n) return lebar ? '<span class="pill st kv-lebar kv-nol"><i>⇄</i>tidak ada pindah</span>' : '<span class="t-faint">—</span>';
  return n.isu ? badge('⇄', n.isu + ' isu', 'merah', a, n.isu + ' dari ' + n.semua + ' pindah belum lengkap — lihat', lebar) : badge('⇄', n.semua + ' lengkap', 'abu', a, n.semua + ' pindah, semua lengkap — lihat', lebar);
}
function bKunci(d, lebar) {
  if (!d || !d.id) return lebar ? kosongBadge() : '';
  const a = 'data-a="kunciDok" data-v="' + esc(d.id) + '"';
  if (d.status === 'dikunci') return badge(IK.kunci, 'Dikunci', 'biru', a, 'Dikunci ' + ((d.simpan || {}).dikunci || '') + ' — klik untuk membuka kunci', lebar);
  return badge(IK.buka, 'Terbuka', 'abu', d.cocok ? a : '', d.cocok ? 'Terbuka — klik untuk mengunci' : 'Belum bisa dikunci: saldo belum cocok dengan sheet Dokumen', lebar);
}
const blokStatus = (d, akun, ym) => '<div class="kv-blok">' + bKoran(d, 1) + bTrx(d, 1) + bPindah(akun, ym, 1) + bKunci(d, 1) + '</div>';

function vKoran() {
  const D = S.D;
  if (!X.docs.length) return '<section class="card empty">Belum ada koran di spreadsheet UJI. <button class="btn pri" data-a="view" data-v="impor">Impor koran</button></section>';
  const T = tahunAktif(), AK = akunTampil(), animD = S.anim.data ? ' kv-ganti' : '';
  const nIsu = X.pindah.filter((p) => p.status !== 'lengkap').length;
  let h = '<section class="card"><div class="ch kv-ch"><b>Status koran per akun &amp; bulan ' + T.thn + '</b>' +
    '<span class="kv-kanan">' + (nIsu ? badge('⇄', nIsu + ' isu pindah', 'merah', 'data-a="pdBuka"', 'lihat semua pindah yang belum lengkap') : '') + '<button class="btn" data-a="pdBuka">Pindah antar akun</button></span></div>' +
    '<div class="tbsc"><table class="tb kv-kisi"><colgroup><col style="width:150px">' + T.bulan.map(() => '<col style="width:140px">').join('') + '</colgroup><thead><tr><th>Akun</th>' + T.bulan.map((m, i) => '<th>' + BULAN[i] + ' ' + T.thn + '</th>').join('') + '</tr></thead><tbody class="' + animD + '">' +
    (AK.length ? '' : '<tr><td colspan="13" class="empty">Tidak ada akun yang cocok dengan filter.</td></tr>') +
    AK.map((a) => '<tr><td><b>' + esc(a) + '</b><div class="t-muted">' + esc(JENIS[(D.akunBy[a] || {}).jenis] || '') + '</div></td>' +
      T.bulan.map((m) => { const d = sel(a, m); return '<td>' + (d || X.isu[a + '|' + m] ? blokStatus(d, a, m) : '<span class="t-faint">—</span>') + '</td>'; }).join('') + '</tr>').join('') +
    '</tbody></table></div></section>';
  // dokumen per akun, bisa dibuka Jan–Des
  const semuaBuka = AK.every((a) => S.buka[a]);
  h += '<section class="card"><div class="ch kv-ch"><b>Dokumen koran ' + T.thn + '</b><span class="kv-kanan"><button class="btn" data-a="bukaSemua">' + (semuaBuka ? 'Tutup semua' : 'Buka semua') + '</button></span></div><div class="tbsc"><table class="tb kv-dok"><colgroup><col style="width:150px"><col><col style="width:70px"><col style="width:140px"><col style="width:140px"><col style="width:140px"><col style="width:150px"><col style="width:170px"><col style="width:150px"><col style="width:140px"><col style="width:250px"></colgroup>' +
    '<thead><tr><th>Akun / bulan</th><th>Dokumen</th><th class="r">Baris</th><th class="r">Saldo awal (Rp)</th><th class="r">+ Kredit</th><th class="r">− Debet</th><th class="r">= Saldo akhir</th><th>Koran</th><th>Transaksi</th><th>Pindah</th><th>Kunci</th></tr></thead><tbody class="' + animD + '">' +
    AK.map((a) => {
      const L = T.bulan.map((m) => sel(a, m)), ada = L.filter((d) => d && d.id), last = ada[ada.length - 1];
      const nL = ada.filter((d) => d.status === 'lengkap' || d.status === 'dikunci').length, nK = ada.filter((d) => d.status === 'dikunci').length, nBel = L.filter((d) => d && d.status === 'kosong').length + ada.length - nL;
      const nTb = ada.reduce((s, d) => s + (((X.stTrx || {})[d.id] || {}).belum || 0), 0), nTt = ada.reduce((s, d) => s + (((X.stTrx || {})[d.id] || {}).trx || 0), 0);
      const isuA = T.bulan.reduce((s, m) => s + ((X.isu[a + '|' + m] || {}).isu || 0), 0), pdA = T.bulan.reduce((s, m) => s + ((X.isu[a + '|' + m] || {}).semua || 0), 0), bisaK = ada.filter((d) => d.status !== 'dikunci' && d.cocok).length;
      const kAkun = !ada.length ? '' : '<span class="kv-kak">' + (nK === ada.length ? badge(IK.kunci, nK + '/' + ada.length + ' dikunci', 'biru') + '<button class="btn" data-a="kunciAkun" data-v="' + esc(a) + '" data-k="0">Buka semua</button>'
        : badge(IK.buka, nK + '/' + ada.length + ' dikunci', 'abu') + '<button class="btn" data-a="kunciAkun" data-v="' + esc(a) + '" data-k="1"' + (bisaK ? '' : ' disabled title="belum ada bulan yang cocok untuk dikunci"') + '>Kunci semua</button>') + '</span>';
      let r = '<tr class="kv-akun" data-a="bukaAkun" data-v="' + esc(a) + '"><td><span class="kv-car">' + (S.buka[a] ? '▾' : '▸') + '</span>' + esc(a) + '</td><td class="t-muted">' + ada.length + ' koran · ' + esc(JENIS[(D.akunBy[a] || {}).jenis] || '') + '</td><td></td><td></td><td></td><td></td><td class="r num">' + (last ? rp(last.saldoAkhir) : '—') + '</td>' +
        '<td>' + (nBel ? badge('○', nBel + ' perlu dicek', 'kuning') : ada.length ? badge('✓', nL + ' lengkap', 'hijau') : '') + '</td>' +
        '<td>' + (nTb ? badge('≡', nTb + ' belum transaksi', 'kuning') : nTt ? badge('≡', nTt + ' transaksi', 'abu') : '') + '</td>' +
        '<td>' + (isuA ? badge('⇄', isuA + ' isu', 'merah', 'data-a="pdBuka" data-akun="' + esc(a) + '"', isuA + ' isu pindah tahun ini — lihat') : pdA ? badge('⇄', pdA + ' lengkap', 'abu', 'data-a="pdBuka" data-akun="' + esc(a) + '"') : '<span class="t-faint">—</span>') + '</td><td>' + kAkun + '</td></tr>';
      const muncul = S.anim.akun === a ? ' kv-muncul' : '';
      if (S.buka[a]) r += T.bulan.map((m, i) => {
        const d = L[i];
        if (S.f.masalah && !perluTindakan(a, m)) return '';
        if (!d || !d.id) return '<tr class="kv-bln' + muncul + '"><td>' + BULAN[i] + '</td><td class="t-faint">' + (d ? 'belum ada koran' : '—') + '</td><td></td><td></td><td></td><td></td><td></td><td>' + bKoran(d) + '</td><td></td><td>' + bPindah(a, m) + '</td><td></td></tr>';
        return '<tr class="kv-bln click' + muncul + '" data-a="dokBuka" data-v="' + esc(d.id) + '"><td>' + BULAN[i] + '</td><td class="ell">' + esc(d.file) + '</td><td class="r num">' + d.baris + '</td><td class="r num">' + rp(d.saldoAwal) + '</td><td class="r num in">' + rp(d.kredit) + '</td><td class="r num">' + rp(d.debet) + '</td><td class="r num"><b>' + rp(d.saldoAkhir) + '</b></td><td>' + bKoran(d) + '</td><td>' + bTrx(d) + '</td><td>' + bPindah(a, m) + '</td><td>' + bKunci(d) + '</td></tr>';
      }).join('');
      return r;
    }).join('') + '</tbody></table></div></section>';
  return h;
}

function vPindahLaci() {
  const f = S.pd, semua = !!f.semua, L0 = KV.pindahDi(X.pindah, f.akun, f.ym), L = semua ? L0 : L0.filter((p) => p.status !== 'lengkap');
  const n = { lengkap: 0, menunggu: 0, 'tidak-ketemu': 0 }; L0.forEach((p) => n[p.status]++);
  const sisi = (k, akun, arah) => '<tr class="kv-sisi"><td class="t-muted">' + arah + '</td><td><b>' + esc(akun) + '</b></td><td>' + (k ? esc(MZ.tglLabel(k.tgl)) : '') + '</td>' +
    (k ? '<td class="kv-cb"><span title="' + esc(k.cb) + '">' + esc(k.cb) + '</span></td><td class="r"><button class="btn" data-a="dokBuka" data-v="' + esc(k.doc) + '">Lihat dokumen</button></td>'
      : '<td class="t-warn">Belum ada barisnya' + (S.D.koranAkun[akun] ? ' — menunggu koran ' + esc(akun) : ' — akun tanpa koran') + '</td><td></td>') + '</tr>';
  const judul = (f.akun || 'Semua akun') + (f.ym ? ' · ' + MZ.ymLabel(f.ym) : '');
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="pdTutup"></div><aside class="drawer lebar kv-laci' + S.drAnim + '" role="dialog" aria-label="Pindah antar akun"><div class="dr-h"><div style="flex:1;min-width:0"><b class="kv-judul">Pindah antar akun</b><div class="t-muted">' + esc(judul) + '</div>' +
    '<div class="kv-baris">' + badge(ST_PINDAH.lengkap[0], n.lengkap + ' lengkap', 'hijau') + badge(ST_PINDAH.menunggu[0], n.menunggu + ' menunggu', n.menunggu ? 'kuning' : 'abu') + badge(ST_PINDAH['tidak-ketemu'][0], n['tidak-ketemu'] + ' tidak ketemu', n['tidak-ketemu'] ? 'merah' : 'abu') + '</div></div><button class="ib" data-a="pdTutup" aria-label="Tutup">✕</button></div>' +
    '<div class="kv-tetap"><div class="kv-baris" style="margin:0"><span class="kv-seg"><button class="' + (semua ? '' : 'on') + '" data-a="pdFilter" data-v="0">Hanya isu (' + (n.menunggu + n['tidak-ketemu']) + ')</button><button class="' + (semua ? 'on' : '') + '" data-a="pdFilter" data-v="1">Semua (' + L0.length + ')</button></span>' + (S.pdDari ? '<button class="btn" data-a="pdTutup" style="margin-left:auto">← Kembali ke dokumen</button>' : '') + '</div></div>' +
    '<div class="dr-s">' +
    (L.length ? '<table class="tb kv-pdt"><colgroup><col style="width:70px"><col style="width:110px"><col style="width:100px"><col><col style="width:150px"></colgroup><tbody>' +
      L.map((p) => { const s = ST_PINDAH[p.status]; return '<tr class="kv-pkep"><td colspan="3">' + esc(p.dari) + ' → ' + esc(p.ke) + '</td><td class="r num">' + rp(p.jml) + '</td><td class="r">' + badge(s[0], s[1], s[2], '', p.status === 'menunggu' ? 'menunggu koran ' + p.lawan : '') + '</td></tr>' + sisi(p.kKeluar, p.dari, 'Keluar') + sisi(p.kMasuk, p.ke, 'Masuk'); }).join('') + '</tbody></table>'
      : '<div class="empty">Tidak ada pindah' + (semua ? '' : ' yang bermasalah') + ' di sini.</div>') +
    '<p class="t-muted" style="margin-top:14px">Pindah disimpan 2 baris (satu per koran) dan ditampilkan 1 baris. Dikenali dari baris koran: nominal sama, arah berlawanan, ≤ ' + KV.HARI_PINDAH + ' hari (≤ ' + KV.HARI_PINDAH_KARTU + ' bila kartu), atau catatan bank menyebut nomor akun sendiri. Rincian GOPAYID/SHOPEE ditautkan di tahap Konversi-C.</p></div></aside>';
}

function vDok() {
  const B = KV.baris(S.D, S.dok); if (!B) { S.dok = null; return ''; }
  const d = B.dok, H = KV.rencanaHapus(S.D, d.id), kunci = d.status === 'dikunci', s = d.simpan, stT = (X.stTrx || {})[d.id] || {};
  const aksi = (stT.sudah ? '<button class="btn" data-a="dokKosong" data-v="' + esc(d.id) + '"' + (kunci ? ' disabled title="buka kunci dulu"' : '') + ' style="color:var(--color-danger);margin-right:auto">Kosongkan transaksi</button>' : '') +
    (stT.belum ? '<button class="btn pri" data-a="dokTrx" data-v="' + esc(d.id) + '"' + (kunci ? ' disabled title="buka kunci dulu"' : '') + '>Buat transaksi (' + stT.belum + ')</button>' : '') + '<button class="btn" data-a="timpa" data-v="' + esc(d.id) + '"' + (kunci ? ' disabled title="buka kunci dulu"' : '') + '>Timpa dengan koran baru</button>' +
    '<button class="btn" data-a="hapusImpor" data-v="' + esc(d.id) + '"' + (H.alasan.length ? ' disabled title="' + esc(H.alasan.join(' ')) + '"' : '') + ' style="color:var(--color-danger)">Hapus impor</button>';
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="dokTutup"></div><aside class="drawer lebar kv-laci' + S.drAnim + '" role="dialog" aria-label="Dokumen ' + esc(d.id) + '"><div class="dr-h"><div style="flex:1;min-width:0">' +
    '<div class="kv-kep"><div style="min-width:0"><b class="kv-judul">' + esc(d.akun) + ' · ' + esc(MZ.ymLabel(d.rekon)) + '</b><div class="t-muted">' + esc(JENIS[(S.D.akunBy[d.akun] || {}).jenis] || '') + ' · ' + esc(d.pola) + '</div><div class="t-muted ell">' + esc(d.file) + '</div><div class="t-muted">' + (s ? 'Diimpor ' + esc(s.diimpor || '—') + (s.dikunci ? ' · dikunci ' + esc(s.dikunci) : '') : 'Belum ada baris di sheet Dokumen') + '</div></div>' + blokStatus(d, d.akun, d.rekon) + '</div></div><button class="ib" data-a="dokTutup" aria-label="Tutup">✕</button></div>' +
    '<div class="kv-tetap"><table class="tb"><thead><tr><th></th><th class="r">Saldo awal (Rp)</th><th class="r">+ Kredit</th><th class="r">− Debet</th><th class="r">= Saldo akhir</th><th class="r">Baris</th></tr></thead><tbody>' +
    '<tr><td>Baris Konversi</td><td class="r num">' + rp(d.saldoAwal) + '</td><td class="r num in">' + rp(d.kredit) + '</td><td class="r num">' + rp(d.debet) + '</td><td class="r num"><b>' + rp(d.saldoAkhir) + '</b></td><td class="r num">' + d.baris + '</td></tr>' +
    (s ? '<tr><td>Sheet Dokumen</td><td class="r num">' + rp(s.saldoAwal) + '</td><td class="r num">' + rp(s.kredit) + '</td><td class="r num">' + rp(s.debet) + '</td><td class="r num ' + (d.cocok ? '' : 't-err') + '"><b>' + rp(s.saldoAkhir) + '</b></td><td class="r num">' + (s.baris || 0) + '</td></tr>' : '') + '</tbody></table></div>' +
    '<div class="dr-s"><table class="tb kv-beku" style="table-layout:fixed"><colgroup><col style="width:44px"><col style="width:100px"><col><col style="width:140px"><col style="width:230px"></colgroup><thead><tr><th>#</th><th>Tanggal</th><th>Catatan bank</th><th class="r">Jumlah (Rp)</th><th>Transaksi</th></tr></thead><tbody>' +
    B.rows.map((r) => '<tr><td class="t-muted">' + r.no + '</td><td>' + esc(MZ.tglLabel(r.tgl)) + '</td><td class="kv-cb"><span title="' + esc(r.cb) + '">' + esc(r.cb) + '</span></td><td class="r num ' + (r.kredit ? 'in' : '') + '">' + (r.kredit ? '+' + rp(r.kredit) : '−' + rp(r.debet)) + '</td><td>' + selTrx(r.id) + '</td></tr>').join('') +
    '</tbody></table>' + (H.alasan.length ? '<p class="t-muted" style="margin-top:12px">Hapus impor tidak tersedia: ' + esc(H.alasan.join(' ')) + '</p>' : '') + '</div><div class="catft" style="gap:8px;justify-content:flex-end">' + aksi + '</div></aside>';
}

/* Impor koran */
function vImpor() {
  const I = S.imp;
  let h = '<section class="card pad" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><div style="flex:1 1 380px"><b style="font-size:var(--fs-card-title)">Impor koran</b><div class="sm">BCA Tabungan · BCA Kartu Kredit · DBS Tabungan · DBS Kartu Kredit · GoPay (EWA) · CSV/Excel. File dibaca di browser ini saja. Menyimpan ke sheet Konversi + Dokumen; transaksinya dibuat sesudahnya di tab Buat transaksi.</div></div><button class="btn pri" data-a="pilihFile">⇪ Unggah koran</button></section>';
  if (!I || (!I.docs.length && !I.tabel.length)) return h;
  I.tabel.forEach((t, i) => { h += vPeta(t, i); });
  if (I.dok.length) h += vGerbang();
  const gagal = I.dok.filter((d) => d.status === 'gagal').length, ok = I.dok.filter((d) => d.status === 'ok'), ver = I.dok.filter((d) => d.status === 'verifikasi').length;
  const nBaris = ok.reduce((s, d) => s + d.rows.length, 0), nTimpa = ok.filter((d) => d.timpa).length;
  h += '<section class="card pad" style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;position:sticky;bottom:8px;z-index:10"><span>' +
    (gagal ? '<b class="out">' + gagal + ' dokumen gagal validasi</b> — perbaiki, timpa, atau hapus dari daftar.' : I.tabel.length ? '<b class="warn">Cocokkan kolom file tabel dulu.</b>' : '<b class="in">Siap disimpan.</b> ' + ok.length + ' dokumen · ' + nBaris + ' baris koran' + (nTimpa ? ' · ' + nTimpa + ' menimpa koran lama' : '') + (ver ? ' · ' + ver + ' verifikasi ulang' : '')) +
    '</span><button class="btn" data-a="impBatal" style="margin-left:auto">Batal</button><button class="btn pri" data-a="impSimpan" ' + (gagal || I.tabel.length || !I.dok.length ? 'disabled' : '') + '>✓ Simpan ke Konversi &amp; Dokumen</button></section>';
  return h;
}
function vGerbang() {
  const I = S.imp, D = S.D;
  return '<section class="card"><div class="ch"><b>Gerbang validasi</b><span class="sm">saldo awal + kredit − debet = saldo akhir · saldo awal = saldo akhir bulan sebelumnya · saldo akhir = saldo awal bulan sesudahnya (bila ada)</span></div><div class="tbsc"><table class="tb gbaru"><thead><tr><th>Dokumen</th><th>Akun</th><th>Bulan rekon</th><th class="r">Baris</th><th class="r">Saldo awal</th><th class="r">+ Kredit</th><th class="r">− Debet</th><th class="r">= Saldo akhir</th><th>Hasil</th><th></th></tr></thead><tbody>' +
    I.dok.map((d, i) => {
      const doc = I.docs[i];
      const hasil = d.status === 'gagal' ? pill('✕ ' + d.masalah[0], 'merah') : d.status === 'verifikasi' ? pill('✓ Cocok · verifikasi ' + d.ada + ' baris tersimpan', 'hijau') : d.timpa ? pill('✓ Cocok · menimpa ' + d.timpa + ' baris lama dengan ' + d.rows.length + ' baris', 'biru') : pill('✓ Cocok · ' + (d.tambahan ? d.tambahan + ' baris tambahan' : d.rows.length + ' baris baru'), 'hijau');
      const saldoIn = (k, v) => '<input type="text" inputmode="decimal" data-i="docSaldo" data-n="' + i + '" data-k="' + k + '" value="' + (v == null ? '' : (v / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 })) + '" placeholder="isi dari koran" style="width:130px;text-align:right">';
      return '<tr><td class="ell" style="max-width:240px;white-space:normal">' + esc(d.file) + '<span class="sm" style="display:block">' + esc(d.pola) + (doc.kunci ? ' · no. …' + esc(String(doc.kunci).slice(-4)) : '') + '</span></td>' +
        '<td><select data-i="docAkun" data-n="' + i + '" aria-label="Akun"><option value="">— pilih akun —</option>' + D.akun.filter((a) => a.aktif !== false).map((a) => '<option ' + (a.nama === d.akun ? 'selected' : '') + '>' + esc(a.nama) + '</option>').join('') + '</select></td><td>' + esc(MZ.ymLabel(d.rekon, 1) || '—') + '</td><td class="r num">' + d.rows.length + '</td>' +
        '<td class="r num">' + (doc.saldoAwal == null || doc._manual ? saldoIn('saldoAwal', d.saldoAwal) : rp(d.saldoAwal)) + '</td><td class="r num in">' + rp(d.kredit) + '</td><td class="r num klr">' + rp(d.debet) + '</td><td class="r num"><b>' + (doc.saldoAkhir == null || doc._manual ? saldoIn('saldoAkhir', d.saldoAkhir) : rp(d.saldoAkhir)) + '</b></td>' +
        '<td style="white-space:normal">' + hasil + (d.masalah.length > 1 ? '<div class="sm out">' + esc(d.masalah.slice(1).join(' · ')) + '</div>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><button class="btn" style="height:26px" data-a="docBaris" data-v="' + i + '">' + (I.lihat === d.file ? 'Tutup baris' : 'Lihat ' + d.rows.length + ' baris') + '</button>' +
        (d.bisaTimpa ? '<button class="btn" style="height:26px" data-a="impTimpa" data-v="' + esc(d.id) + '">Timpa yang tersimpan</button>' : '') + (d.timpa ? '<button class="btn" style="height:26px" data-a="impTimpa" data-v="' + esc(d.id) + '" data-off="1">Jangan timpa</button>' : '') + '</div></td>' +
        '<td><button class="ib" data-a="docHapus" data-v="' + i + '" aria-label="Hapus dari daftar" title="Hapus dari daftar">✕</button></td></tr>' + (I.lihat === d.file ? vBarisImpor(d) : '');
    }).join('') + '</tbody></table></div></section>';
}
function vBarisImpor(d) {
  const sel = d.saldoAwal != null && d.saldoAkhir != null ? d.saldoAwal + d.kredit - d.debet - d.saldoAkhir : 0;
  let run = d.saldoAwal || 0;
  const curiga = (r) => sel && (Math.abs(r.sen) * 2 === Math.abs(sel) && Math.sign(r.sen) === Math.sign(sel));
  return '<tr><td colspan="10" style="background:var(--color-surface-2);padding:10px 16px">' +
    (sel ? '<div class="sm" style="margin-bottom:6px"><b class="out">Selisih ' + rp(sel) + '.</b> Biasanya ada baris yang tidak terbaca senilai ' + rp(Math.abs(sel)) + ', atau arah terbalik pada baris bertanda ⚠.</div>' : '') +
    '<div style="overflow-x:auto"><table class="tb" style="table-layout:fixed;"><thead><tr><th style="width:44px">#</th><th style="width:88px">Tanggal</th><th>Catatan bank</th><th class="r" style="width:130px">Jumlah (Rp)</th></tr></thead><tbody>' +
    d.rows.map((r, k) => { run += r.sen; return '<tr' + (curiga(r) ? ' style="background:var(--color-warning-bg)"' : '') + '><td class="mute">' + (r.no || k + 1) + (curiga(r) ? ' ⚠' : '') + '</td><td class="mute">' + esc(MZ.tglLabel(r.tgl)) + '</td><td class="cb">' + esc(r.cb) + '</td><td class="r num ' + (r.sen > 0 ? 'in' : '') + '">' + (r.sen > 0 ? '+' + rp(r.sen) : '−' + rp(-r.sen)) + '</td></tr>'; }).join('') +
    '</tbody></table></div></td></tr>';
}
function vPeta(t, i) {
  const m = t.map || { header: 0 }, H = t.tabel[m.header] || [], D = S.D;
  const sel = (k, l) => '<label class="kv" style="gap:8px"><span>' + l + '</span><select data-i="peta" data-n="' + i + '" data-k="' + k + '"><option value="">—</option>' + H.map((c, j) => '<option value="' + j + '" ' + (m[k] === j ? 'selected' : '') + '>' + esc(c || 'kolom ' + (j + 1)) + '</option>').join('') + '</select></label>';
  return '<section class="card pad"><b style="font-size:var(--fs-card-title)">' + esc(t.nama) + '</b> <span class="sm">format tabel umum — cocokkan kolomnya sekali</span><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px;margin-top:8px">' +
    '<label class="kv"><span>Baris judul</span><input type="number" min="1" data-i="peta" data-n="' + i + '" data-k="header" value="' + ((m.header || 0) + 1) + '" style="width:70px"></label>' +
    sel('tgl', 'Tanggal') + sel('ket', 'Keterangan') + sel('debet', 'Debet / keluar') + sel('kredit', 'Kredit / masuk') + sel('jumlah', 'Jumlah (bertanda)') + sel('tanda', 'Kolom DB/CR') + sel('saldo', 'Saldo') +
    '<label class="kv"><span>Akun</span><select data-i="tabAkun" data-n="' + i + '"><option value="">— pilih —</option>' + D.akun.map((a) => '<option ' + (t.akun === a.nama ? 'selected' : '') + '>' + esc(a.nama) + '</option>').join('') + '</select></label></div>' +
    '<div class="sm" style="margin:8px 0">Contoh baris: ' + esc((t.tabel[(m.header || 0) + 1] || []).join(' | ').slice(0, 160)) + '</div><div style="display:flex;gap:8px"><button class="btn" data-a="tabHapus" data-v="' + i + '">Hapus</button><button class="btn pri" data-a="tabPakai" data-v="' + i + '">Pakai pemetaan ini</button></div></section>';
}

/* Akun ringkas: daftar + form; saldo dari koran */
/* ===== Akun & saldo: tabel → klik baris membuka laci (form rata, logo, saldo sementara, daftar transaksi) ===== */
const kunciLogo = (nama) => MZ.norm('akun ' + nama);
const logoAkun = (nama, px) => { const f = nama && (S.logo || {})[kunciLogo(nama)], z = px || 22; return f ? '<img class="kv-logo" src="' + f + '" alt="" style="width:' + z + 'px;height:' + z + 'px">' : '<span class="kv-logo kv-logo0" style="width:' + z + 'px;height:' + z + 'px;font-size:' + Math.max(8, Math.round(z * .3)) + 'px">' + esc(String(nama || '?').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || '?') + '</span>'; };
const JTIPE = ['Bank', 'Kartu Kredit', 'Tampungan', 'Aset'];
function vAkun() {
  const D = S.D, ym = X.bulan[X.bulan.length - 1], q = S.f.cari.trim().toLowerCase();
  const AK = D.akun.slice().sort((x, y) => x.urutan - y.urutan).filter((a) => !q || a.nama.toLowerCase().includes(q));
  return '<section class="card"><div class="ch kv-ch"><b>Akun &amp; saldo</b><span class="t-muted">saldo = Saldo Awal + Σ (kredit − debet) koran' + (ym ? ' s.d. ' + esc(MZ.ymLabel(ym)) : '') + ' · klik baris untuk mengubah</span><span class="kv-kanan"><button class="btn pri" data-a="akunForm">+ Akun</button></span></div><div class="tbsc"><table class="tb kv-akuntb"><colgroup><col style="width:240px"><col style="width:130px"><col style="width:150px"><col style="width:130px"><col style="width:150px"><col style="width:170px"><col style="width:200px"><col></colgroup>' +
    '<thead><tr><th>Akun</th><th>Tipe</th><th class="r">Saldo awal (Rp)</th><th>Tgl saldo awal</th><th>Koran terakhir</th><th class="r">Saldo akhir koran</th><th class="r">Saldo sementara</th><th>Status bulan itu</th></tr></thead><tbody class="' + (S.anim.data ? 'kv-ganti' : '') + '">' +
    AK.map((a) => {
      const L = X.docs.filter((d) => d.akun === a.nama), last = L[L.length - 1], sd = ym && X.saldo[a.nama] ? X.saldo[a.nama].per[ym] : null;
      return '<tr class="click" data-a="akunForm" data-v="' + esc(a.nama) + '"><td><span class="kv-kak">' + logoAkun(a.nama, 26) + '<span class="kv-trx"><b>' + esc(a.nama) + '</b>' + (a.aktif === false ? '<span class="t-faint">tidak aktif</span>' : '') + '</span></span></td><td>' + esc(JENIS[a.jenis] || a.tipe) + '</td><td class="r num">' + rp(a.saldoAwal) + '</td><td class="t-muted">' + esc(a.tglAwal ? MZ.tglLabel(a.tglAwal) : '—') + '</td>' +
        '<td>' + (last ? esc(MZ.ymLabel(last.rekon, 1)) + ' <span class="t-muted">· ' + last.baris + ' baris</span>' : '<span class="t-faint">tanpa koran</span>') + '</td><td class="r num"><b>' + (sd != null ? rp(sd) : '—') + '</b></td>' +
        '<td class="r num">' + (a.sem != null && a.tglSem ? rp(a.sem) + '<div class="t-muted">' + esc(MZ.tglLabel(a.tglSem)) + '</div>' : '<span class="t-faint">—</span>') + '</td><td><span class="kv-kak">' + (last ? bKoran(last) + bTrx(last) + bKunci(last) : '') + '</span></td></tr>';
    }).join('') + (AK.length ? '' : '<tr><td colspan="8" class="empty">' + (D.akun.length ? 'Tidak ada akun yang cocok.' : 'Sheet Akun masih kosong.') + '</td></tr>') + '</tbody></table></div></section>' +
    '<section class="card pad kv-kepala"><div><b>Nama pemilik rekening</b><div class="t-muted">Untuk mengenali transfer atas nama sendiri sebagai pindah antar akun. Disimpan terenkripsi di perangkat ini saja — tidak di kode, tidak di spreadsheet. Pisahkan beberapa nama dengan koma.</div></div>' +
    '<span class="kv-kanan"><input type="text" data-i="pemilik" value="' + esc(((S.cfg && S.cfg.pemilik) || []).join(', ')) + '" placeholder="nama seperti tertulis di catatan bank" style="width:320px;height:34px" autocomplete="off"><button class="btn" data-a="pemilikSimpan">Simpan</button></span></section>';
}
const nomIsi = (v) => (v == null || v === '' ? '' : (v / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 }));
function vForm() {
  const D = S.D, a = S.form.nama ? D.akunBy[S.form.nama] : null, adaTrx = a && (D.trx.some((t) => t.akun === a.nama || t.akunPindah === a.nama) || D.konv.some((k) => k.akun === a.nama));
  const tipe = S.form.tipe || (a ? JTIPE.find((k) => MZ.tipeAkun(k) === a.jenis) || 'Bank' : 'Bank'), kartu = MZ.tipeAkun(tipe) === 'kartu';
  const sal = a && X.saldo[a.nama], adj = sal && sal.adj, nTrx = a ? D.trx.filter((t) => t.akun === a.nama).length : 0;
  const baris = (l, isi, cat) => '<div class="kv-fr"><label>' + l + '</label><div>' + isi + (cat ? '<small>' + cat + '</small>' : '') + '</div></div>';
  const nom = (n, v, ph) => '<input type="text" inputmode="decimal" name="' + n + '" value="' + esc(nomIsi(v)) + '" placeholder="' + (ph || '0') + '" class="kv-angka">';
  const bag = (j, isi) => '<section class="kv-bag"><h3>' + j + '</h3>' + isi + '</section>';
  const logo = a ? '<div class="kv-logobar">' + logoAkun(a.nama, 48) + '<button type="button" class="btn" data-a="logoPilih">' + ((S.logo || {})[kunciLogo(a.nama)] ? 'Ganti logo' : 'Pilih logo') + '</button>' + ((S.logo || {})[kunciLogo(a.nama)] ? '<button type="button" class="btn" data-a="logoHapus" style="color:var(--color-danger)">Hapus</button>' : '') + '</div>' : '<span class="t-muted">bisa diisi setelah akun disimpan</span>';
  const isi = bag('Identitas',
      baris('Nama akun', '<input type="text" name="nama" value="' + esc(a ? a.nama : '') + '" ' + (adaTrx ? 'readonly' : 'required') + ' placeholder="mis. BCA 1234" autocomplete="off">', adaTrx ? 'terkunci: sudah dipakai koran/transaksi (relasi lewat nama)' : '4 digit terakhir dipakai mencocokkan file koran') +
      baris('Tipe', '<select name="tipe" data-i="akunTipe">' + JTIPE.map((k) => '<option ' + (k === tipe ? 'selected' : '') + '>' + k + '</option>').join('') + '</select>') +
      baris('Urutan', '<input type="number" name="urutan" min="1" value="' + esc(a ? a.urutan : D.akun.length + 1) + '" class="kv-angka" style="max-width:120px">', 'urutan tampil di semua daftar') +
      baris('Aktif', '<label class="kv-cek"><input type="checkbox" name="aktif" value="1"' + (!a || a.aktif !== false ? ' checked' : '') + '> akun masih dipakai</label>') +
      baris('Logo', logo, 'disimpan di perangkat ini (UJI); tidak menyentuh logo aplikasi harian')) +
    bag('Saldo awal',
      baris('Saldo awal (Rp)', nom('saldo', a ? a.saldoAwal : null), 'sama dengan saldo awal koran bulan pertama (termasuk saldo minimum)') +
      baris('Tanggal saldo awal', '<input type="date" name="tgl" value="' + esc(a ? a.tglAwal || '' : '') + '">', 'awal periode koran pertama') +
      baris('Saldo minimum (Rp)', nom('min', a ? a.saldoMin : null), 'ditahan bank, tidak tampil di m-banking') +
      '<div class="kv-limit"' + (kartu ? '' : ' hidden') + '>' + baris('Limit kartu (Rp)', nom('limit', a ? a.limit : null, 'kosong')) + '</div>') +
    bag('Saldo sementara',
      '<p class="t-muted kv-ket">Saldo tersedia di m-banking pada tanggal tertentu. Dipakai sampai koran yang mencakup tanggal itu diimpor, lalu hilang sendiri.</p>' +
      baris('Saldo m-banking (Rp)', nom('sem', a ? a.sem : null, 'kosong')) +
      baris('Tanggal', '<input type="date" name="tglSem" value="' + esc(a ? a.tglSem || '' : '') + '">') +
      (adj ? '<div class="kv-adj"><span>Tercatat s.d. ' + esc(MZ.tglLabel(adj.tgl)) + '</span><b class="num">' + rp(adj.tercatat) + '</b><span>m-banking + saldo minimum</span><b class="num">' + rp(adj.nyata) + '</b><span>Selisih (ikut dihitung di saldo)</span><b class="num ' + (adj.v ? 't-warn' : 't-ok') + '">' + (adj.v > 0 ? '+' : '') + rp(adj.v) + '</b></div>'
        : a && a.sem != null && a.tglSem ? '<p class="t-muted kv-ket">Koran sudah mencakup ' + esc(MZ.tglLabel(a.tglSem)) + ' — saldo sementara tidak dipakai lagi.</p>' : ''));
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="formTutup"></div><aside class="drawer lebar kv-laci kv-laci-akun' + S.drAnim + '" role="dialog" aria-label="Akun"><div class="dr-h"><div class="kv-kak" style="flex:1;min-width:0">' + (a ? logoAkun(a.nama, 40) : '') + '<div style="min-width:0"><b class="kv-judul">' + (a ? esc(a.nama) : 'Akun baru') + '</b><div class="t-muted">' + (a ? esc(JENIS[a.jenis] || a.tipe) + (sal && X.bulan.length ? ' · saldo ' + esc(MZ.ymLabel(X.bulan[X.bulan.length - 1], 1)) + ' ' + rp(sal.per[X.bulan[X.bulan.length - 1]]) : '') : 'baris baru di sheet Akun (spreadsheet UJI)') + '</div></div></div><button class="ib" data-a="formTutup" aria-label="Tutup">✕</button></div>' +
    '<form data-f="akun" data-k="' + esc(S.form.nama || '') + '" class="kv-formlaci"><div class="dr-s">' + isi + '</div><div class="catft">' + (a ? '<button type="button" class="btn" data-a="akunTrx" data-v="' + esc(a.nama) + '" style="margin-right:auto">≡ Lihat transaksi (' + nTrx + ')</button>' : '<span style="margin-right:auto"></span>') + '<button type="button" class="btn" data-a="formTutup">Batal</button><button class="btn pri">Simpan ke sheet</button></div></form></aside>';
}
/* laci daftar transaksi satu akun (per bulan, tahun terpilih); ditutup → kembali ke laci akun */
function vAkunTrx() {
  const D = S.D, nama = S.akunTrx, a = D.akunBy[nama] || { nama }, P = KVB.pisah(D);
  const semua = D.trx.filter((t) => t.akun === nama), thnL = [...new Set(semua.map((t) => (t.tgl || '').slice(0, 4)).filter(Boolean))].sort();
  if (!S.akunThn || !thnL.includes(S.akunThn)) S.akunThn = thnL[thnL.length - 1] || '';
  const L = semua.filter((t) => (t.tgl || '').slice(0, 4) === S.akunThn).sort((x, y) => y.tgl.localeCompare(x.tgl) || String(y.kvId).localeCompare(String(x.kvId)));
  const rw = new Set(P.riwayat.map((t) => t.id));
  const st = (t) => P.uji.has(t.id) ? (t.kvId ? badge('≡', 'Koran', 'abu', '', 'tertaut ke baris koran ' + t.kvId) : badge('◷', 'Sementara', 'kuning', '', 'sisi lawan pindah — menunggu koran ' + nama)) : rw.has(t.id) ? badge('↺', 'Riwayat', 'abu', '', 'salinan file lama sebelum koran pertama — dipakai sebagai riwayat') : badge('!', 'Lama', 'merah', '', 'salinan file lama di periode koran — akan dobel');
  const lab = (t) => t.pindah ? '⇄ ' + (t.pos === 'Keluar' ? 'ke ' : 'dari ') + (t.akunPindah || '?') : (t.kat ? t.kat + ' › ' : '') + (t.subj || '—') + (t.obj ? ' · ' + t.obj : '');
  const bln = [...new Set(L.map((t) => MZ.ymOfTgl(t.tgl)))];
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="akunTrxTutup"></div><aside class="drawer lebar kv-laci' + S.drAnim + '" role="dialog" aria-label="Transaksi ' + esc(nama) + '"><div class="dr-h"><div class="kv-kak" style="flex:1;min-width:0">' + logoAkun(nama, 40) + '<div style="min-width:0"><b class="kv-judul">Transaksi ' + esc(nama) + '</b><div class="t-muted">' + semua.length + ' transaksi di sheet Transaksi UJI · ' + esc(JENIS[a.jenis] || '') + '</div></div></div><button class="ib" data-a="akunTrxTutup" aria-label="Tutup">✕</button></div>' +
    '<div class="kv-tetap"><div class="kv-baris" style="margin:0">' + (thnL.length ? '<span class="kv-seg">' + thnL.map((y) => '<button class="' + (y === S.akunThn ? 'on' : '') + '" data-a="akunThn" data-v="' + y + '">' + y + '</button>').join('') + '</span>' : '') + '<button class="btn" data-a="akunTrxTutup" style="margin-left:auto">← Kembali ke akun</button></div></div>' +
    '<div class="dr-s">' + (L.length ? '<table class="tb kv-beku kv-trxtb"><colgroup><col style="width:80px"><col><col style="width:230px"><col style="width:140px"><col style="width:120px"></colgroup><thead><tr><th>Tgl</th><th>Catatan bank / keterangan</th><th>Subjek</th><th class="r">Jumlah (Rp)</th><th>Status</th></tr></thead><tbody>' +
      bln.map((m) => { const M = L.filter((t) => MZ.ymOfTgl(t.tgl) === m), masuk = M.filter((t) => t.pos === 'Masuk').reduce((x, t) => x + t.jml, 0), keluar = M.filter((t) => t.pos === 'Keluar').reduce((x, t) => x + t.jml, 0);
        return '<tr class="kv-pkep"><td colspan="3">' + esc(MZ.ymLabel(m)) + ' <span class="t-muted">· ' + M.length + ' transaksi</span></td><td class="r num">' + (masuk ? '<span class="in">+' + rp(masuk) + '</span> ' : '') + '−' + rp(keluar) + '</td><td></td></tr>' +
          M.map((t) => '<tr><td>' + esc(MZ.tglLabel(t.tgl).replace(/ \d{4}$/, '')) + '</td><td class="kv-cb"><span title="' + esc(t.cb) + '">' + esc(t.cb || t.ket || '—') + '</span>' + (t.merch || (t.ket && t.cb) ? '<span class="sm t-muted">' + esc([t.merch, t.cb ? t.ket : ''].filter(Boolean).join(' · ')) + '</span>' : '') + '</td><td class="kv-cb"><span>' + esc(lab(t)) + '</span></td><td class="r num ' + (t.pos === 'Masuk' ? 'in' : '') + '">' + (t.pos === 'Masuk' ? '+' : '−') + rp(t.jml) + '</td><td>' + st(t) + '</td></tr>').join(''); }).join('') + '</tbody></table>'
      : '<div class="empty">Belum ada transaksi untuk akun ini.</div>') + '</div></aside>';
}

function render() {
  const app = $('#app'); let h;
  try {
    if (S.scr === 'pin' || S.scr === 'buatpin') h = vKunciLayar();
    else if (S.scr === 'siap') h = vSiap();
    else if (S.scr === 'login') h = vMasuk();
    else if (S.scr === 'boot') h = '<div class="lock">Memuat…</div>';
    else if (!S.D) h = '<main><div class="card empty">Belum ada data UJI di perangkat ini. <button class="btn pri" data-a="sinkron">Masuk Google &amp; buka spreadsheet UJI</button></div></main>';
    else h = vBar() + '<main class="pg' + (S.anim.view ? ' kv-masuk' : '') + '">' + ({ koran: vKoran, impor: vImpor, trx: vTrx, akun: vAkun, cek: vCek }[S.view] || vKoran)() + '</main>';
    if (S.view !== 'akun') S.konvSub = S.view;
    const kunciLaci = S.dok ? 'd:' + S.dok : S.pd ? 'p:' + S.pd.akun + S.pd.ym : S.akunTrx ? 't:' + S.akunTrx : S.form ? 'f:' + S.form.nama : '';
    S.drAnim = kunciLaci && kunciLaci !== S.drKey ? ' anim' : ''; S.drKey = kunciLaci;
    if (S.scr === 'app' && S.D) { if (S.dok) h += vDok(); else if (S.pd) h += vPindahLaci(); if (S.akunTrx) h += vAkunTrx(); else if (S.form) h += vForm(); }
 } catch (e) { console.error(e); S.dok = null; S.pd = null; S.form = null; S.pk = null; h = '<main><div class="card pad out">Gagal menampilkan: ' + esc(e.message) + '</div></main>'; }
  if (ANTRI.err && S.scr === 'app') h += '<div class="antri-err" role="alert"><b>' + ANTRI.L.length + ' perubahan belum terkirim</b><span>' + esc(ANTRI.err) + '</span><button class="btn" data-a="antriCoba">Coba lagi</button><button class="btn" data-a="antriBuang" style="color:var(--color-danger)">Buang &amp; muat ulang</button></div>';
  if (S.busy) h += '<div class="busy">' + esc(S.busy) + '</div>';
  if (S.sandiPdf) h += '<div class="modal-bg" style="z-index:95"><form class="modal" data-f="sandiPdf" role="dialog" aria-modal="true"><b style="font-size:var(--fs-card-title)">Password PDF</b><div class="sm" style="margin:6px 0 10px">' + esc(S.sandiPdf.nama) + (S.sandiPdf.salah ? ' — <b class="out">password salah, coba lagi</b>' : ' terkunci password (biasanya dari bank).') + '</div><input type="password" name="pw" autocomplete="off" autofocus required style="width:100%;height:40px"><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button type="button" class="btn" data-a="sandiPdfBatal">Lewati file ini</button><button class="btn pri">Buka</button></div></form></div>';
  if (S.tanya) h += '<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true"><b style="font-size:var(--fs-card-title)">' + esc(S.tanya.judul) + '</b><div style="margin:8px 0 16px;color:var(--color-text-secondary);white-space:pre-line">' + esc(S.tanya.isi) + '</div><div style="display:flex;justify-content:flex-end;gap:8px"><button class="btn" data-a="tanyaJawab" data-v="0">Batal</button><button class="btn pri" data-a="tanyaJawab" data-v="1"' + (S.tanya.bahaya ? ' style="background:var(--color-danger);border-color:var(--color-danger)"' : '') + '>' + esc(S.tanya.ok || 'OK') + '</button></div></div></div>';
  if (S.toast) h += '<div class="toast ' + (S.toast.err ? 'err' : '') + '" role="status">' + esc(S.toast.t) + '</div>';
  const ae = document.activeElement, fo = ae && ae.dataset && ae.dataset.i ? '[data-i="' + ae.dataset.i + '"]' + (ae.dataset.n != null ? '[data-n="' + ae.dataset.n + '"]' : '') + (ae.dataset.k ? '[data-k="' + ae.dataset.k + '"]' : '') : null;
  // isian laci akun yang sedang diketik tidak hilang saat layar digambar ulang (pesan, logo, dll.)
  const fLama = app.querySelector('form[data-f="akun"]'), isiLama = fLama && S.form ? { k: fLama.dataset.k, v: [...fLama.elements].filter((x) => x.name).map((x) => [x.name, x.type === 'checkbox' ? x.checked : x.value]) } : null;
  app.innerHTML = h;
  const fBaru = app.querySelector('form[data-f="akun"]');
  if (isiLama && !fBaru && S.form) S.formIsi = isiLama;   // laci transaksi menutupi form akun: isian disimpan untuk saat kembali
  const pulih = isiLama || S.formIsi;
  if (fBaru && pulih && S.form && pulih.k === (S.form.nama || '')) { pulih.v.forEach(([n, v]) => { const x = fBaru.elements[n]; if (x && !x.length) { if (x.type === 'checkbox') x.checked = v; else x.value = v; } }); S.formIsi = null; const r = fBaru.querySelector('.kv-limit'), tp = fBaru.elements.tipe; if (r && tp) r.hidden = MZ.tipeAkun(tp.value) !== 'kartu'; }
  if (!S.form || (S.formIsi && S.formIsi.k !== (S.form.nama || ''))) S.formIsi = null;
  S.anim = { view: false, data: false, akun: '' };
  const hd = app.querySelector('.kv-hdr'), fb = app.querySelector('.kv-filter');
  app.style.setProperty('--kv-hh', (hd ? hd.offsetHeight : 0) + 'px'); app.style.setProperty('--kv-fh', (fb ? fb.offsetHeight : 0) + 'px');
  if (fo) { const el = app.querySelector(fo); if (el) { el.focus(); if (el.type === 'search' && el.setSelectionRange) { const n = el.value.length; el.setSelectionRange(n, n); } } }
  const af = app.querySelector('[autofocus]'); if (af && !fo) af.focus();
  posPk();
}

/* ---------- aksi ---------- */
function pilihFile(timpaId) {
  let f = document.getElementById('fileKoran');
    if (f) f.remove();
    f = document.createElement('input'); f.type = 'file'; f.id = 'fileKoran'; f.multiple = !timpaId; f.accept = '.pdf,.csv,.txt,.xlsx,.xls'; f.style.display = 'none';
    f.addEventListener('change', () => { const fs = Array.from(f.files || []); if (fs.length) unggah(fs, timpaId); });
  document.body.appendChild(f); f.click();
}
const A = {
  view(el) { if (S.view !== el.dataset.v) S.anim.view = true; S.view = el.dataset.v; if (S.view !== 'akun') S.konvSub = S.view; S.dok = null; S.pd = null; S.pdDari = null; S.dokDari = null; S.pk = null; S.form = null; S.akunTrx = null; },
  mask() { S.mask = !S.mask; },
  tema() { const g = !document.documentElement.classList.contains('dark'); try { localStorage.setItem('mzu.mode', g ? 'gelap' : 'terang'); } catch (e) {} terapkanTema(); },
  kunci() { kunci(); },
  thn(el) { if (el.dataset.v && el.dataset.v !== S.thn) { S.thn = el.dataset.v; S.anim.data = true; } },
  fmasalah(el) { S.f.masalah = el.dataset.v === '1'; S.anim.data = true; },
  fReset() { S.f = { cari: '', akun: '', masalah: false }; S.anim.data = true; },
  bukaAkun(el) { S.buka[el.dataset.v] = !S.buka[el.dataset.v]; if (S.buka[el.dataset.v]) S.anim.akun = el.dataset.v; },
  bukaSemua() { const AK = akunKoran(), semua = AK.every((a) => S.buka[a]); AK.forEach((a) => { S.buka[a] = !semua; }); },
  pdBuka(el) { S.pdDari = S.dok || null; S.dok = null; S.pd = { akun: el.dataset.akun || '', ym: el.dataset.ym || '', semua: false }; },
  pdFilter(el) { S.pd.semua = el.dataset.v === '1'; },
  pdTutup() { S.pd = null; if (S.pdDari) { S.dok = S.pdDari; S.pdDari = null; } },
  async sinkron() { try { await sinkron(); } catch (e) {} },
  async masuk() { S.err = ''; if (S.scr === 'app' && S.raw) return perbaruiSesi(); try { await pastikanLogin(); S.scr = 'app'; await sinkron({ diam: true }); } catch (e) { S.err = e.message; if (S.scr !== 'app') S.scr = 'login'; } },
  lanjutLokal() { S.scr = 'app'; },
  async antriCoba() { if (!G.aktif()) return perbaruiSesi(); ANTRI.err = ''; await kirimAntri(); },
  async antriBuang() { if (!await tanya('Buang perubahan yang belum terkirim', ANTRI.L.map((j) => j.label).join(', ') + ' dibuang, lalu data dibaca ulang dari spreadsheet UJI.', 'Buang & muat ulang', true)) return; ANTRI.L = []; ANTRI.err = ''; await simpanAntri(); await sinkron({}).catch(() => {}); },
  tanyaJawab(el) { const t = S.tanya; S.tanya = null; if (t) t.res(el.dataset.v === '1'); },
  sandiPdfBatal() { const t = S.sandiPdf; S.sandiPdf = null; if (t) t.res(''); },
  async lupa() { if (await tanya('Lupa kata sandi UJI', 'Hapus kata sandi, salinan, dan antrean versi UJI di perangkat ini? Aplikasi harian (app/) dan spreadsheet tidak terpengaruh.', 'Hapus data UJI', true)) { await SEC.lupa(); S.scr = 'buatpin'; S.err = ''; } },
  dokBuka(el) { if (S.pd) { S.dokDari = S.pd; S.pdDari = null; } else S.dokDari = null; S.pd = null; S.dok = el.dataset.v; },
  dokTutup() { S.dok = null; if (S.dokDari) { S.pd = S.dokDari; S.dokDari = null; } },
  formTutup() { S.form = null; },
  akunForm(el) { S.form = { nama: el.dataset.v || '' }; },
  akunTrx(el) { S.akunTrx = el.dataset.v; },
  akunTrxTutup() { S.akunTrx = null; },
  akunThn(el) { S.akunThn = el.dataset.v; },
  logoPilih() { pilihLogo(); },
  async logoHapus() { const a = S.D.akunBy[S.form.nama]; if (!a) return; delete S.logo[kunciLogo(a.nama)]; await SEC.taruh('logo', S.logo).catch(() => {}); pesan('Logo ' + a.nama + ' dihapus dari perangkat ini.'); },
  pilihFile() { pilihFile(null); },
  timpa(el) { pesan('Pilih file koran pengganti untuk ' + el.dataset.v + '. Gerbang validasi tetap berlaku: saldo harus menyambung ke bulan sebelum & sesudahnya.'); pilihFile(el.dataset.v); },
  impTimpa(el) { const I = S.imp; if (el.dataset.off) delete I.timpa[el.dataset.v]; else I.timpa[el.dataset.v] = true; susunImpor(); },
  docBaris(el) { const f = S.imp.dok[+el.dataset.v].file; S.imp.lihat = S.imp.lihat === f ? '' : f; },
  docHapus(el) { S.imp.docs.splice(+el.dataset.v, 1); susunImpor(); },
  tabHapus(el) { S.imp.tabel.splice(+el.dataset.v, 1); },
  tabPakai(el) {
    const t = S.imp.tabel[+el.dataset.v];
    if (!t.akun) return pesan('Pilih akun untuk ' + t.nama + '.', true);
    const d = IMPB.dariTabel(t.tabel, t.map, t.nama, t.jenis);
    if (!d.rows.length) return pesan('Tidak ada baris terbaca — cek kolom Tanggal dan Jumlah/Debet/Kredit.', true);
    S.imp.tabel.splice(+el.dataset.v, 1);
    S.imp.docs.push(Object.assign(d, { hash: t.hash, akun: t.akun, nama: d.nama || t.nama, _manual: d.saldoAwal == null }));
    susunImpor();
  },
  async impBatal() { if (await tanya('Batalkan impor?', 'Daftar file yang belum disimpan akan dibuang.', 'Batalkan impor', true)) S.imp = null; },
  async impSimpan() {
    const I = S.imp, D = S.D, timpa = I.dok.filter((d) => d.status === 'ok' && d.timpa);
    // Konversi-B: transaksi ikut koran baru — yang cocok ditautkan ulang & disesuaikan, yang barisnya hilang dihapus
    const TT = timpa.map((d) => Object.assign({ d }, KVB.rencanaTimpa(D, d.id, d.rows)));
    const teksT = (t) => { const i = t.info, n = i.tetap + i.sesuai.length + i.hapus.length; return !n ? '' : '\n   transaksi: ' + i.tetap + ' tetap' + (i.sesuai.length ? ', ' + i.sesuai.length + ' disesuaikan (' + [...new Set(i.sesuai.flatMap((x) => x.beda))].join(', ') + ')' : '') + (i.hapus.length ? ', ' + i.hapus.length + ' DIHAPUS' + (i.nSem ? ' (+' + i.nSem + ' sisi lawan sementara)' : '') + ': ' + i.hapus.slice(0, 5).map((h) => MZ.tglLabel(h.tgl) + ' ' + h.cb.slice(0, 28) + ' ' + MZ.rp(h.jml)).join('; ') + (i.hapus.length > 5 ? '; …' : '') : '') + (i.baru ? ', ' + i.baru + ' baris baru ke antrean' : ''); };
    if (timpa.length && !await tanya('Timpa koran tersimpan?', TT.map((t) => t.d.akun + ' ' + MZ.ymLabel(t.d.rekon, 1) + ': ' + t.d.timpa + ' baris lama diganti ' + t.d.rows.length + ' baris dari ' + t.d.file + teksT(t)).join('\n') + '\n\nBaris Dokumen-nya diperbarui. Cadangan dibuat otomatis.', 'Timpa', true)) return;
    const R = IMPOR.rencana(D, I.dok, [], {}, [], waktuKini());
    TT.forEach((t) => { R.ubah.push(...t.R.ubah); R.hapusBaris.push(...t.R.hapusBaris); });
    const peta = Object.assign({}, S.cfg.peta); I.docs.forEach((d) => { if (d.kunci && d.akun) peta[d.kunci] = d.akun; });
    if (JSON.stringify(peta) !== JSON.stringify(S.cfg.peta || {})) { S.cfg.peta = peta; await SEC.simpanCfg(S.cfg); }
    if (await tulis(R, 'Impor koran')) { S.imp = null; S.view = 'koran'; }
  },
  async hapusImpor(el) {
    const H = KV.rencanaHapus(S.D, el.dataset.v); if (H.alasan.length) return pesan(H.alasan.join(' '), true);
    const d = H.dok;
    if (!await tanya('Hapus impor ' + d.akun + ' ' + MZ.ymLabel(d.rekon, 1) + '?', 'Yang dihapus dari spreadsheet UJI:\n· ' + H.nKonv + ' baris di sheet Konversi (' + d.id + '-…)\n· ' + H.nDok + ' baris di sheet Dokumen' + (H.nTrx ? '\n· ' + H.nTrx + ' transaksi dari koran ini' + (H.nSem ? ' + ' + H.nSem + ' sisi lawan pindah yang masih sementara' : '') : '') + '\n\nSaldo akun kembali ke koran ' + (X.docs.filter((x) => x.akun === d.akun && x.rekon < d.rekon).map((x) => MZ.ymLabel(x.rekon, 1)).pop() || 'Saldo Awal akun') + '. Cadangan dibuat otomatis.', 'Hapus impor', true)) return;
    if (await tulis(H.R, 'Hapus impor ' + d.id)) S.dok = null;
  },
  async kunciAkun(el) {
    const T = tahunAktif(), a = el.dataset.v, kunci = el.dataset.k === '1';
    const ids = X.docs.filter((d) => d.akun === a && d.rekon.slice(0, 4) === T.thn && (kunci ? d.status !== 'dikunci' : d.status === 'dikunci')).map((d) => d.id);
    const K = KV.rencanaKunciBanyak(S.D, ids, kunci, waktuKini());
    if (!K.kena.length) return pesan('Tidak ada bulan yang bisa ' + (kunci ? 'dikunci' : 'dibuka') + '.', true);
    const bl = (L) => L.map((id) => BULAN[+id.slice(-2) - 1]).join(', ');
    if (!await tanya((kunci ? 'Kunci ' : 'Buka kunci ') + a + ' ' + T.thn, (kunci ? 'Dikunci: ' : 'Dibuka: ') + bl(K.kena) + (K.lewat.length ? '\nDilewati (saldo belum cocok): ' + bl(K.lewat) : '') + (kunci ? '\n\nKoran yang dikunci tidak bisa ditimpa atau dihapus. Akun lain tidak terpengaruh.' : ''), kunci ? 'Kunci' : 'Buka kunci')) return;
    await tulis(K.R, (kunci ? 'Kunci ' : 'Buka kunci ') + a + ' ' + T.thn + ' (' + K.kena.length + ' bulan)');
  },
  async kunciDok(el) {
    const d = X.docs.find((x) => x.id === el.dataset.v); if (!d) return;
    const kunci = d.status !== 'dikunci', K = KV.rencanaKunci(S.D, d.id, kunci, waktuKini());
    if (K.alasan.length) return pesan(K.alasan.join(' '), true);
    const isi = kunci ? 'Selama terkunci, koran ' + d.akun + ' ' + MZ.ymLabel(d.rekon, 1) + ' tidak bisa ditimpa atau dihapus' + ' (transaksinya juga tidak bisa dibuat atau dikosongkan). Akun lain & pindah yang menunggu sisi lawan tidak terpengaruh.' : 'Koran ini bisa ditimpa/dihapus lagi.';
    if (await tanya(kunci ? 'Kunci ' + d.akun + ' ' + MZ.ymLabel(d.rekon, 1) : 'Buka kunci ' + d.akun + ' ' + MZ.ymLabel(d.rekon, 1), isi, kunci ? 'Kunci' : 'Buka kunci')) await tulis(K.R, (kunci ? 'Kunci ' : 'Buka kunci ') + d.id);
  }
};
const F = {
  sandiPdf(fd) { const t = S.sandiPdf; S.sandiPdf = null; if (t) t.res(String(fd.get('pw') || '')); },
  async buatpin(fd) {
    const p1 = String(fd.get('p1') || ''), p2 = String(fd.get('p2') || ''), e = cekSandi(p1);
    if (e) return (S.err = e); if (p1 !== p2) return (S.err = 'Kata sandi tidak sama.');
    S.busy = 'Mengamankan…'; render();
    await SEC.buatPin(p1, { kunciMenit: 10, samar: true }); S.cfg = { kunciMenit: 10, samar: true }; S.err = ''; S.busy = ''; S.scr = 'siap';
  },
  async pin(fd) {
    S.busy = 'Membuka…'; render();
    try { S.cfg = await SEC.buka(String(fd.get('p1') || '')); } catch (e) { S.busy = ''; return (S.err = 'Kata sandi salah.'); }
    S.err = ''; S.mask = S.cfg.samar !== false;
    try { G.pakai(await SEC.ambil('tok')); } catch (e) {}
    try { S.logo = (await SEC.ambil('logo')) || {}; } catch (e) { S.logo = {}; }
    const snap = await SEC.ambil('snap');
    if (snap) { S.raw = snap.raw; S.waktu = snap.waktu; S.meta = { title: snap.title, sheets: snap.sheets }; hitung(); }
    try { ANTRI.L = (await SEC.ambil('antri')) || []; } catch (e) { ANTRI.L = []; }
    G.siapkan();
    S.busy = ''; S.scr = !S.cfg.ssId ? 'siap' : (G.aktif() || snap) ? 'app' : 'login'; mulaiTimer();
    if (S.scr === 'app') { if (G.aktif()) { if (ANTRI.L.length) kirimAntri(); else setTimeout(() => sinkron({ diam: true }).catch(() => {}), 50); } else S.perluMasuk = true; }
  },
  async siap(fd) {
    const v = String(fd.get('ss')).trim(), m = /\/d\/([A-Za-z0-9_-]{20,})/.exec(v), id = m ? m[1] : /^[A-Za-z0-9_-]{20,}$/.test(v) ? v : '';
    if (!id) return (S.err = 'Tautan/ID spreadsheet tidak dikenali.');
    try {
      S.busy = 'Menunggu login Google…'; render();
      G.logout(); await G.login();
      const em = await G.email();
      try { await SEC.taruh('tok', G.sesi()); } catch (e) {}
      S.busy = 'Memeriksa spreadsheet…'; render();
      const meta = await G.meta(id);
      const hilang = SHEETS.filter((n) => meta.sheets[n] == null && !MZ.OPSIONAL.includes(n));
      if (hilang.length) throw new Error('Sheet tidak ditemukan: ' + hilang.join(', '));
      if (/dbase/i.test(meta.title) && !/uji/i.test(meta.title) && !await tanya('Ini spreadsheet asli?', 'Judulnya "' + meta.title + '". Versi UJI sebaiknya memakai spreadsheet UJI, bukan database harian. Tetap hubungkan?', 'Tetap hubungkan', true)) { S.busy = ''; return; }
      S.cfg = Object.assign({}, S.cfg, { ssId: id, email: em }); await SEC.simpanCfg(S.cfg);
      S.scr = 'app'; S.err = ''; await sinkron(); mulaiTimer();
    } catch (e) { S.err = e.message; } finally { S.busy = ''; }
  },
  async akun(fd) {
    const D = S.D, a = S.form.nama ? D.akunBy[S.form.nama] : null, t = (k) => String(fd.get(k) || '').trim(), nama = a && fd.get('nama') == null ? a.nama : t('nama');
    const sen = (k) => (t(k) === '' ? null : MZ.sen(t(k)));
    const saldo = sen('saldo') || 0, min = sen('min') || 0, lim = sen('limit'), sem = sen('sem'), tglSem = t('tglSem');
    if (!nama) return pesan('Isi nama akun.', true);
    if ([saldo, min, lim, sem].some((v) => v != null && !isFinite(v))) return pesan('Ada nominal yang tidak terbaca.', true);
    if ((sem != null) !== !!tglSem) return pesan('Saldo sementara perlu nominal dan tanggalnya sekaligus (kosongkan keduanya untuk menghapus).', true);
    if ((!a || a.nama !== nama) && D.akunBy[nama]) return pesan('Nama akun sudah dipakai.', true);
    const kartu = MZ.tipeAkun(t('tipe')) === 'kartu';
    const vals = { Akun: nama, Tipe: t('tipe'), Aktif: !!fd.get('aktif'), Urutan: +t('urutan') || D.akun.length + 1, 'Saldo Awal': saldo / 100, 'Saldo Minimum': min / 100, 'Tanggal Saldo Awal': t('tgl'), 'Saldo Sementara': sem == null ? '' : sem / 100, 'Tgl Saldo Sementara': tglSem, Limit: kartu && lim != null ? lim / 100 : '' };
    let R;
    if (a) { const lama = { Akun: a.nama, Tipe: a.tipe, Aktif: a.aktif !== false, Urutan: a.urutan, 'Saldo Awal': (a.saldoAwal || 0) / 100, 'Saldo Minimum': (a.saldoMin || 0) / 100, 'Tanggal Saldo Awal': a.tglAwal || '', 'Saldo Sementara': a.sem == null ? '' : a.sem / 100, 'Tgl Saldo Sementara': a.tglSem || '', Limit: a.limit == null ? '' : a.limit / 100 };
      R = { ubah: Object.keys(vals).filter((k) => String(vals[k]) !== String(lama[k])).map((k) => ({ sheet: 'Akun', row: a._r, kolom: k, lama: lama[k], baru: vals[k] })), tambah: [], hapusBaris: [] }; }
    else R = { ubah: [], tambah: [{ sheet: 'Akun', alasan: 'akun baru', values: vals }], hapusBaris: [] };
    if (await tulis(R, 'Akun ' + nama + ' disimpan')) S.form = null;
  }
};
function inputFilter(el) {
  const k = el.dataset.i;
  if (k === 'fcari') { S.f.cari = el.value; render(); return true; }
  if (k === 'fakun') { S.f.akun = el.value; S.anim.data = true; render(); return true; }
  return false;
}
/* logo akun: gambar dikecilkan ke 128 px lalu disimpan terenkripsi di perangkat UJI */
function pilihLogo() {
  const a = S.D.akunBy[S.form && S.form.nama]; if (!a) return;
  const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.style.display = 'none';
  f.addEventListener('change', async () => { const file = f.files && f.files[0]; f.remove(); if (!file) return;
    try { const url = await kecilkanLogo(file); S.logo = Object.assign({}, S.logo, { [kunciLogo(a.nama)]: url }); await SEC.taruh('logo', S.logo); pesan('Logo ' + a.nama + ' disimpan di perangkat ini.'); }
    catch (e) { pesan('Gambar tidak bisa dibaca: ' + e.message, true); } });
  document.body.appendChild(f); f.click();
}
function kecilkanLogo(file) {
  return new Promise((res, rej) => { const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { const z = 128, c = document.createElement('canvas'), k = Math.min(1, z / Math.max(img.width, img.height)); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/png')); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bukan gambar')); }; img.src = u; });
}
function inputImpor(el) {
  if (el.dataset.i === 'akunTipe' && S.form) { S.form.tipe = el.value; const r = document.querySelector('.kv-limit'); if (r) r.hidden = MZ.tipeAkun(el.value) !== 'kartu'; return; }
  const I = S.imp, k = el.dataset.i; if (!I) return;
  if (k === 'docAkun') { I.docs[+el.dataset.n].akun = el.value; susunImpor(); }
  else if (k === 'docSaldo') { const d = I.docs[+el.dataset.n], v = el.value.trim(); d[el.dataset.k] = v === '' ? null : MZ.sen(v) / 100; d._manual = true; susunImpor(); }
  else if (k === 'peta') { const t = I.tabel[+el.dataset.n]; t.map = t.map || { header: 0 }; t.map[el.dataset.k] = el.dataset.k === 'header' ? Math.max(0, +el.value - 1) : el.value === '' ? null : +el.value; render(); }
  else if (k === 'tabAkun') { I.tabel[+el.dataset.n].akun = el.value; render(); }
}

/* ---------- kunci otomatis & pemasangan ---------- */
let timer = null;
function mulaiTimer() { clearTimeout(timer); timer = setTimeout(kunci, (S.cfg && S.cfg.kunciMenit || 10) * 60000); }
function kunci() {
  if (simpanSnap.t) { clearTimeout(simpanSnap.t); return simpanSnapNow().catch(() => {}).finally(kunci); }
  if (ANTRI.L.length && !ANTRI.jalan) { simpanAntri(); ANTRI.L = []; }
  if (S.sandiPdf) A.sandiPdfBatal(); if (S.tanya) { const t = S.tanya; S.tanya = null; t.res(false); }
  S.perluMasuk = false; SEC.kunci(); G.logout();
  Object.assign(S, { scr: 'pin', cfg: null, raw: null, meta: null, D: null, imp: null, dok: null, form: null, trx: null, pk: null, statB: null, akunTrx: null, logo: {}, err: '' }); X = {}; render();
}
function terapkanTema() {
  const m = lsAmbil('mzu.mode', 'gelap'), g = m === 'gelap' || (m === 'sistem' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', g); document.documentElement.dataset.theme = g ? 'dark' : 'light';
}
function pasang() {
  const app = $('#app');
  app.addEventListener('click', async (ev) => {
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return;
    if (el.tagName === 'A') ev.preventDefault();
    const fn = A[el.dataset.a]; if (!fn) return;
    await fn(el, ev); render();
  });
  app.addEventListener('submit', async (ev) => { ev.preventDefault(); const form = ev.target, fn = F[form.dataset.f]; if (!fn) return; await fn(new FormData(form), form); render(); });
  app.addEventListener('change', (ev) => { const el = ev.target; if (!el.dataset.i || el.dataset.i === 'pkCari' || el.dataset.i === 'tjCari') return; if (!inputB(el, false) && !inputFilter(el)) inputImpor(el); });
  app.addEventListener('input', (ev) => { const k = ev.target.dataset.i; if (k === 'fcari') inputFilter(ev.target); else if (k === 'pkCari' || k === 'tjCari' || k === 'pkBaru') inputB(ev.target, true); });
  ['click', 'keydown'].forEach((e) => document.addEventListener(e, () => { if (S.scr === 'app') mulaiTimer(); }, { passive: true }));
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && (S.dok || S.pd || S.form || S.akunTrx) && !S.tanya) { if (S.akunTrx) S.akunTrx = null; else if (S.form) S.form = null; else if (S.pd) A.pdTutup(); else A.dokTutup(); render(); } });
  window.addEventListener('pagehide', () => { if (simpanSnap.t) { clearTimeout(simpanSnap.t); simpanSnapNow(); } });
}
function boot() { terapkanTema(); pasang(); S.scr = SEC.adaPin() ? 'pin' : 'buatpin'; render(); }
