/* ===== Maalmizaniy · UJI Konversi-A + B — tampilan & aksi (Konversi-B: lihat ui-b.js) =====
   Hanya: masuk + sambung spreadsheet UJI · Akun ringkas · Impor koran (gerbang saldo) · Koran tersimpan
   (lihat ulang baris, hapus/timpa impor, kunci per akun-bulan) · pindah antar-koran (1 baris) · saldo dari koran.
   Penyimpanan perangkat TERPISAH dari app/: IndexedDB "mz-uji", localStorage "mzu.*". */
'use strict';
const BUILD = 'MZUJI:tahapD-20270102e';
const SHEETS = Object.keys(MZ.SCHEMA);
const S = { scr: 'boot', cfg: null, raw: null, meta: null, D: null, view: 'beranda', bln: String(new Date().getMonth() + 1).padStart(2, '0'), hist: [], imp: null, dok: null, pd: null, thn: String(new Date().getFullYear()), buka: {}, f: { cari: '', akun: '', masalah: false, st: '' }, anim: { view: true, data: false, akun: '' }, drKey: '', form: null, tanya: null, toast: null, busy: '', mask: true, err: '' };
let X = {};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = (v) => (v == null ? '—' : S.mask ? '•••••' : (v < 0 ? '−' : '') + (Math.abs(v) / 100).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const pill = (t, c) => '<span class="pill ' + (c ? 'p-' + c : '') + '">' + esc(t) + '</span>';
const diHP = () => window.matchMedia('(max-width:700px)').matches;
const lsAmbil = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
const waktuKini = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' '); };   // jam perangkat, bukan UTC
function tanya(judul, isi, ok, bahaya, lain) { return new Promise((res) => { S.tanya = { judul, isi, ok, bahaya, lain, res }; render(); }); }   // lain = tombol ketiga (hasil 2)
function pesan(t, err) { S.toast = { t, err }; clearTimeout(pesan.h); pesan.h = setTimeout(() => { S.toast = null; render(); }, err ? 9000 : 5000); render(); }

function hitung() {
  KV.GAJI = null; const D = S.D = MZ.bangun(S.raw); if ((S.cfg || {}).awalGaji) { KV.GAJI = KV.petaGaji(D); KV.terapGaji(D); }   // mode coba: bulan mulai saat gaji masuk
  // baris Anggaran baru yang baru dipilih (belum tersimpan) tetap ada walau data dihitung ulang (simpan lain, muat ulang otomatis)
  if (S.angBaru && S.angBaru.length) { S.angBaru = S.angBaru.filter((a) => !D.angBy[a.id]); S.angBaru.forEach((a) => { D.ang.push(a); D.angBy[a.id] = a; }); }
  const docs = KV.dokumen(D);
  X = { docs, pindah: KV.pindah(D), bulan: MZ.rekonList(D).slice().sort(), stTrx: KVB.status(D) }; X.isu = KV.isuPindah(X.pindah);
  X.saldo = MZ.saldo(D, X.bulan); X.real = MZ.realisasi(D);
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
    await SEC.taruh('snap', { ss: S.cfg.ssId, raw, waktu: S.waktu, title: S.meta.title, sheets: S.meta.sheets });
    hitung(); syncGB().catch(() => {});
    setTimeout(() => sesudahSimpan().catch(() => {}), 0);   // jalur sesudah simpan juga dijalankan sesudah membaca ulang (transaksi ganda dari perangkat lain)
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
/* satu jalur simpan (jalur.js): SEBELUM → terapkan + antrean → SESUDAH. Semua aksi cukup memanggil tulis(). */
async function tulis(rencana, label, paksaCad) {
  const ok = await tulisSatu(rencana, label, paksaCad);
  if (ok) await sesudahSimpan();
  return ok;
}
/* kolom opsional di sheet Transaksi (Tag, Bulan Dipilih): dibuat saat pertama kali dipakai */
async function pastikanTag(R) {
  for (const K of ['Tag', KV.K_PILIH, 'Klaim']) {
    if (S.D.T.Transaksi.col[K] != null || !(R.ubah.some((u) => u.sheet === 'Transaksi' && u.kolom === K) || R.tambah.some((t) => t.sheet === 'Transaksi' && t.values[K]))) continue;
    await pastikanLogin(); S.busy = 'Menambah kolom ' + K + ' di sheet Transaksi…'; render(); try { await G.tambahKolom(S.cfg.ssId, 'Transaksi', K); } finally { S.busy = ''; }
    const V = S.raw.values.Transaksi, F = (S.raw.formulas || {}).Transaksi; S.raw = { values: Object.assign({}, S.raw.values, { Transaksi: [V[0].concat(K)].concat(V.slice(1)) }), formulas: Object.assign({}, S.raw.formulas, F ? { Transaksi: [F[0].concat(K)].concat(F.slice(1)) } : {}) }; hitung();
  }
}
/* sheet opsional (Klaim, Tagihan, Penerima) bisa sudah dibuat di perangkat lain sesudah data di sini dibaca: lihat dulu ke Google.
   true = ada di sana dan isinya sudah dimuat ke sini; false = memang belum ada */
async function sheetDariServer(nama) {
  await pastikanLogin(); S.busy = 'Memeriksa sheet ' + nama + '…'; render();
  try {
    S.meta = await G.meta(S.cfg.ssId); if (S.meta.sheets[nama] == null) return false;
    let V = (await G.baca(S.cfg.ssId, [nama])).values[nama]; const ada = (V[0] || []).map((x) => String(x).trim()), kr = MZ.SCHEMA[nama].filter((k) => !ada.includes(k));
    if (kr.length) { for (const k of kr) await G.tambahKolom(S.cfg.ssId, nama, k); V = (await G.baca(S.cfg.ssId, [nama])).values[nama]; }   // sheet ada, judulnya belum lengkap (pembuatan terputus)
    S.raw = { values: Object.assign({}, S.raw.values, { [nama]: V }), formulas: Object.assign({}, S.raw.formulas, { [nama]: V }) }; hitung(); return true;
  } finally { S.busy = ''; }
}
async function buatSheet(nama) {
  const kep = MZ.SCHEMA[nama].slice(); S.busy = 'Membuat sheet ' + nama + '…'; render(); try { await G.tambahSheet(S.cfg.ssId, nama, kep); S.meta = await G.meta(S.cfg.ssId); } finally { S.busy = ''; }
  S.raw = { values: Object.assign({}, S.raw.values, { [nama]: [kep.slice()] }), formulas: Object.assign({}, S.raw.formulas, { [nama]: [kep.slice()] }) }; hitung();
}
async function pastikanKlaim(R) {
  if (!R.tambah.some((t) => t.sheet === 'Klaim') || S.D.T.Klaim.col['Klaim Id'] != null) return; if (!await sheetDariServer('Klaim')) return buatSheet('Klaim');
  const k = R.tambah.filter((t) => t.sheet === 'Klaim').map((t) => t.values.Nama).find((n) => S.D.klaim.some((x) => MZ.norm(x.nama) === MZ.norm(n))); if (k) throw new Error('Klaim "' + k + '" sudah dibuat di perangkat lain dan baru saja dimuat. Pilih dari daftar.');
}
/* kolom opsional di sheet Dokumen (jatuh tempo & minimum kartu kredit): dibuat saat koran kartu pertama yang memuatnya disimpan */
async function pastikanDok(R) {
  for (const K of KVU.KOL) {
    if (S.D.T.Dokumen.col[K] != null || !(R.ubah.some((u) => u.sheet === 'Dokumen' && u.kolom === K) || R.tambah.some((t) => t.sheet === 'Dokumen' && t.values[K]))) continue;
    await pastikanLogin(); S.busy = 'Menambah kolom ' + K + ' di sheet Dokumen…'; render(); try { await G.tambahKolom(S.cfg.ssId, 'Dokumen', K); } finally { S.busy = ''; }
    const V = S.raw.values.Dokumen, F = (S.raw.formulas || {}).Dokumen; S.raw = { values: Object.assign({}, S.raw.values, { Dokumen: [V[0].concat(K)].concat(V.slice(1)) }), formulas: Object.assign({}, S.raw.formulas, F ? { Dokumen: [F[0].concat(K)].concat(F.slice(1)) } : {}) }; hitung();
  }
}
/* kolom opsional Tahun di sheet Anggaran: dibuat saat anggaran tahun sesudah TAHUN_DASAR pertama kali diubah */
async function pastikanTahun(R) {
  if (S.D.T.Anggaran.col.Tahun != null || !R.tambah.some((t) => t.sheet === 'Anggaran' && t.values.Tahun)) return;
  await pastikanLogin(); S.busy = 'Menambah kolom Tahun di sheet Anggaran…'; render(); try { await G.tambahKolom(S.cfg.ssId, 'Anggaran', 'Tahun'); } finally { S.busy = ''; }
  const V = S.raw.values.Anggaran, F = (S.raw.formulas || {}).Anggaran; S.raw = { values: Object.assign({}, S.raw.values, { Anggaran: [V[0].concat('Tahun')].concat(V.slice(1)) }), formulas: Object.assign({}, S.raw.formulas, F ? { Anggaran: [F[0].concat('Tahun')].concat(F.slice(1)) } : {}) }; hitung();
}
async function tulisSatu(rencana, label, paksaCad) {
  try {
    KV.simpanTetap(S.D, rencana); const pra = JALUR.sebelum(S.D, rencana); KV.simpanTetap(S.D, rencana); if (pra.kosong) { pesan(pra.kosong); return false; }
    const nJaga = pra.info.jagaDobel; if (nJaga) setTimeout(() => pesan(nJaga + ' baris koran sudah punya transaksi (mungkin disimpan di perangkat lain) — tidak dicatat dua kali.'), 5200);
    await pastikanTag(rencana); await pastikanTahun(rencana); await pastikanDok(rencana); await pastikanKlaim(rencana); await pastikanPel(rencana); KVM.lengkapi(S.raw, rencana); if (JALUR.kosong(rencana)) { pesan('Tidak ada yang perlu diubah.'); return false; }
    const sheets = [...new Set([].concat(rencana.ubah, rencana.tambah, rencana.hapusBaris).map((x) => x.sheet))];
    const job = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 6), label, R: rencana, sebelum: potongSebelum(S.raw, rencana), sheets, n0: {} };
    sheets.forEach((n) => { job.n0[n] = (S.raw.values[n] || []).length; });
    // cadangan = keadaan SEBELUM perubahan (dulu dibuat sesudahnya, jadi tidak bisa dipakai kembali)
    if (paksaCad || !cadangan.t || Date.now() - cadangan.t > 10 * 60000) { cadangan.t = Date.now(); const ok = await cadangan('sebelum ' + label, S.raw); if (paksaCad && !ok) throw new Error('Cadangan gagal dibuat, jadi perubahan dibatalkan.'); }
    S.raw = MZ.terapkanSheet(S.raw, rencana, null); S.waktu = new Date().toISOString(); hitung(); simpanSnap();
    ANTRI.L.push(job); await simpanAntri();
    pesan(label + ' · tersimpan');
    kirimAntri();
    return true;
  } catch (e) { pesan(e.message, true); return false; }
  finally { render(); }
}
/* langkah SESUDAH (JALUR.SESUDAH) dijalankan berurutan sampai tidak ada yang berubah. Satu putaran sekaligus;
   simpan lain yang datang saat putaran berjalan cukup menandai "lagi". */
async function sesudahSimpan() {
  if (sesudahSimpan.p) { sesudahSimpan.lagi = true; return; }
  const p = (async () => {
    await null;   // tanda "sedang berjalan" dipasang dulu; tanpa ini, putaran yang tidak menulis apa-apa selesai sebelum tandanya terpasang dan tanda itu tertinggal
    let n = 0, segar = false;
    try {
      do { sesudahSimpan.lagi = false; let L;
        while (n < JALUR.MAKS && S.D && S.raw && (L = JALUR.berikut({ D: S.D, raw: S.raw, cfg: S.cfg || {}, antri: ANTRI.L.length > 0, susun: brs, waktu: waktuKini() }))) {
          n++; if (!await tulisSatu(L.R, L.label, L.cad)) break;
          if (L.ingat) { S.cfg = Object.assign({}, S.cfg, { tlgSudah: Object.assign({}, (S.cfg || {}).tlgSudah, Object.fromEntries(L.ingat.map((k) => [k, 1]))) }); SEC.simpanCfg(S.cfg).catch(() => {}); }
          if (L.pesan) setTimeout(() => pesan(L.pesan), 300); if (L.segar) segar = true;
        }
      } while (sesudahSimpan.lagi && n < JALUR.MAKS);
    } catch (e) { console.error(e); }
    finally { if (sesudahSimpan.p === p) sesudahSimpan.p = null; }
    if (segar && typeof rvSegar === 'function') rvSegar();
  })();
  sesudahSimpan.p = p;
  return p;
}
async function kirimAntri() {
  if (ANTRI.jalan || !ANTRI.L.length || !S.cfg || !S.cfg.ssId) { render(); return; }
  if (!G.aktif()) { S.perluMasuk = true; render(); return; }
  ANTRI.jalan = true; ANTRI.err = ''; render();
  try {
    while (ANTRI.L.length) {
      const job = ANTRI.L[0];
      let h;
      // sebelum mengirim: perangkat lain mungkin sudah mencatat baris koran yang sama → jangan ditambahkan lagi
      if (!job.cekDobel && typeof KVB !== 'undefined' && job.R.tambah.some((x) => x.sheet === 'Transaksi' && x.values['Konversi Item Id'])) {
        const kini = await G.baca(S.cfg.ssId, ['Transaksi', 'Konversi', 'Anggaran', 'Akun']), sb = (job.sebelum.values.Transaksi || {});
        const hid = new Set(job.R.hapusBaris.filter((x) => x.sheet === 'Transaksi').map((x) => sb[x.row - 1] && String(sb[x.row - 1][0]).trim()).filter(Boolean));
        const jid = {}; job.R.ubah.forEach((x) => { const r = x.sheet === 'Transaksi' && x.kolom === 'Jumlah' && sb[x.row - 1]; if (r) jid[String(r[0]).trim()] = Math.round((+x.baru || 0) * 100); });
        const n = KVB.jagaDobel(MZ.bangun(Object.assign({}, S.raw, { values: Object.assign({}, S.raw.values, kini.values) })), job.R, hid, jid);
        job.cekDobel = 1; await simpanAntri();
        if (n) { ANTRI.dobel = (ANTRI.dobel || 0) + n; pesan(n + ' baris sudah dicatat dari perangkat lain — tidak ditambahkan lagi.'); verifikasiLatar(job.sheets); }
        if (!job.R.ubah.length && !job.R.tambah.length && !job.R.hapusBaris.length) { ANTRI.L.shift(); await simpanAntri(); continue; }
      }
      try { h = await G.tulis(S.cfg.ssId, job.R, job.sebelum, S.meta.sheets); }
      catch (e) {
        if (!/berubah sejak dibaca/.test(e.message) || (job.rebase || 0) >= 2) throw e;
        const kini = await G.baca(S.cfg.ssId, job.sheets), info = rebaseJob(job, kini); job.cekDobel = 0;
        if (!info.ok) throw new Error(info.alasan);
        job.rebase = (job.rebase || 0) + 1; await simpanAntri(); continue;
      }
      ANTRI.L.shift(); ANTRI.coba = 0; await simpanAntri();
      const geser = Object.keys(h.posisi || {}).some((n) => h.posisi[n] && h.posisi[n] !== job.n0[n] + 1);
      if (geser || job.rebase || job.R.hapusBaris.length) verifikasiLatar(job.sheets);
    }
  } catch (e) {
    if (e.message === 'SESI_HABIS') S.perluMasuk = true; else { ANTRI.err = e.message;
      // batas permintaan Google / jaringan putus: dicoba lagi sendiri (paling banyak 8 kali), supaya penerapan yang dibagi beberapa bagian tidak berhenti di tengah
      if (/quota|rate limit|\(429\)|\(5\d\d\)|failed to fetch|network|load failed|unavailable|internal error|timed? ?out/i.test(e.message) && (ANTRI.coba = (ANTRI.coba || 0) + 1) <= 8) { clearTimeout(ANTRI.tu); ANTRI.tu = setTimeout(() => kirimAntri(), 30000); } }
  } finally { ANTRI.jalan = false; render(); }
}
window.addEventListener('online', () => kirimAntri());
/* perangkat lain (PC/laptop) mungkin sudah menyimpan: saat tab aktif lagi / tiap 5 menit, cek sheet; kalau berubah, muat ulang */
async function cekSegar(paksa) {
  if (document.hidden || S.scr !== 'app' || !S.cfg || !S.cfg.ssId || !G.aktif() || ANTRI.L.length || ANTRI.jalan || S.busy || S.tanya || cekSegar.jalan) return;
  if (!paksa && cekSegar.t && Date.now() - cekSegar.t < 20000) return; cekSegar.jalan = true; cekSegar.t = Date.now();
  try {
    const meta = await G.meta(S.cfg.ssId), n = SHEETS.filter((x) => meta.sheets[x] != null), r = await G.baca(S.cfg.ssId, n), sm = (T) => { const L = (T || []).map((b) => { const c = (b || []).map((x) => (x == null ? '' : x)); while (c.length && c[c.length - 1] === '') c.pop(); return c; }); while (L.length && !L[L.length - 1].length) L.pop(); return JSON.stringify(L); };   // semua sheet, termasuk yang baru dibuat di perangkat lain
    if (S.busy || S.tanya || ANTRI.L.length || !n.some((x) => sm(r.values[x]) !== sm(S.raw.values[x]))) return;
    if (typeof rvDraf === 'function') rvDraf();
    await sinkron({ diam: true }); if (typeof rvSegar === 'function') rvSegar();
    pesan('Data diperbarui — ada perubahan dari perangkat lain.');
  } catch (e) { console.warn('cek segar gagal', e); } finally { cekSegar.jalan = false; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) cekSegar(); });
window.addEventListener('focus', () => cekSegar());
setInterval(() => cekSegar(true), 5 * 60000);
async function perbaruiSesi() {
  try {
    await G.login(S.cfg.email);
    const em = await G.email(); if (S.cfg.email && em !== S.cfg.email) { G.logout(); throw new Error('Akun ' + em + ' tidak diizinkan. Hanya ' + S.cfg.email + '.'); }
    try { await SEC.taruh('tok', G.sesi()); } catch (e) {}
    S.perluMasuk = false; render();
    syncGB().catch(() => {}); if (ANTRI.L.length) await kirimAntri(); else await sinkron({ diam: true }).catch(() => {});
  } catch (e) { pesan(e.message, true); }
}
async function cadangan(label, raw) {
  try {
    const kc = 'cad:' + Date.now(); await SEC.taruh(kc, { raw, label, waktu: new Date().toISOString() });
    const semua = (await SEC.daftar()).filter((k) => String(k).startsWith('cad:') && k !== (S.cfg || {}).cadTetap).sort();   // cadangan sebelum kategori baru tidak ikut terbuang
    await Promise.all(semua.slice(0, Math.max(0, semua.length - 10)).map((k) => SEC.hapus(k))); return kc;
  } catch (e) { console.warn('cadangan gagal', e); return false; }
}
function simpanSnap() { clearTimeout(simpanSnap.t); simpanSnap.t = setTimeout(simpanSnapNow, 1500); }
function simpanSnapNow() { simpanSnap.t = null; if (!S.raw || !S.meta) return Promise.resolve(); return SEC.taruh('snap', { ss: (S.cfg || {}).ssId, raw: S.raw, waktu: S.waktu, title: S.meta.title, sheets: S.meta.sheets }).catch(() => {}); }
function verifikasiLatar(sheets) {
  const raw0 = S.raw, ss0 = S.cfg.ssId; if (ANTRI.L.length) return;
  (async () => {
    try {
      const r = await G.baca(S.cfg.ssId, sheets, sheets.filter((n) => n === 'Transaksi'));
      if (S.raw !== raw0 || ANTRI.L.length || !S.cfg || S.cfg.ssId !== ss0) return;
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
const jenisCsvPel = (T) => T.length > 1 && KVX.jenisLembar('', T[0]) === 'pelengkap';
async function unggah(files, timpaId) {
  const dari = S.view; S.imp = S.imp || impBaru(); if (S.view !== 'impor') ke('impor'); let nC = 0, nU = 0; const nDok0 = S.imp.docs.length, nTab0 = S.imp.tabel.length;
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
        if (d.rincian === 'gojek') { const n = kvcTerima(d, file.name); nC += Math.max(0, n); if (!n) { if (S.kvc && S.kvc.rows.length) nU++; else pesan(file.name + ': tidak ada pesanan baru yang dibayar kartu.'); } continue; }
        if (d.gagal) throw new Error(file.name + ': format belum dikenali. Baris awal: ' + (d.contoh || []).slice(0, 4).join(' / '));
      } else if (ext === 'csv' || ext === 'txt') d = IMPB.dariCsv(new TextDecoder().decode(buf), file.name);
      else if (ext === 'xlsx' || ext === 'xls') {
        // file isian kita, atau daftar pesanan ber-tanggal & nominal (mis. catatan tagihan Shopee)
        const o = await xBacaBuku(file, buf); if (o) { nC += o.baru; nU += o.ubah || (o.n && !o.baru) ? 1 : 0; continue; }
        const XL = await muatXlsx(), wb = XL.read(new Uint8Array(buf), { type: 'array', cellDates: true });
        const R = XL.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' }).map((r) => r.map((v) => (v instanceof Date ? v : String(v == null ? '' : v).trim()))).filter((r) => r.some((v) => v !== ''));
        d = { tabel: R, map: IMPB.tebakKolom(R), nama: file.name, jenis: 'xlsx' };
      } else throw new Error(file.name + ': hanya PDF, CSV, atau Excel.');
      if (d.tabel && jenisCsvPel(d.tabel)) { const o = xTerima({ [file.name]: d.tabel }, file.name); if (o) { nC += o.baru; nU += o.baru ? 0 : 1; continue; } }
      if (d.tabel) {
        // tanpa kolom saldo: bisa rincian belanja (pelengkap) atau koran e-wallet. Dulu selalu dianggap pelengkap
        const W = kvcKenal(d) ? S.D.akun.filter((a) => KVM.ewallet(a) && a.koran && a.aktif !== false) : []; let kor = false;
        if (W.length) { S.busy = ''; const j = await tanya('File ini koran atau pelengkap?', file.name + '\n\nKoran e-Wallet: tiap barisnya jadi transaksi di akun ' + W.map((a) => a.nama).join(' / ') + '.\nPelengkap: hanya melengkapi belanja yang sudah ada di koran kartu atau bank.', 'Koran e-Wallet', false, 'Pelengkap'); S.busy = 'Membaca ' + file.name + '…'; if (!j) continue; kor = j !== 2 && j !== '2'; }
        if (kor) { S.imp.tabel.push(Object.assign(d, { hash, akun: W.length === 1 ? W[0].nama : (W.find((a) => /shopee|shp|spay/i.test(a.nama) && /shopee|ewa/i.test(file.name)) || W.find((a) => /go-?pay|gpy/i.test(a.nama) && /go-?pay/i.test(file.name)) || {}).nama || '' })); continue; }
        const n = kvcTerima(d, file.name); if (n >= 0) { nC += n; if (!n) { if (S.kvc && S.kvc.rows.length) nU++; else pesan(file.name + ': tidak ada pembayaran baru.'); } continue; } S.imp.tabel.push(Object.assign(d, { hash, akun: '' })); continue; }
      d.hash = hash; d.akun = IMPOR.akunDari(S.D, d, S.cfg.peta) || (() => { const g = d.bank === 'GoPay' && S.D.akunBy[KV.akunGopay(S.D)], k = String(d.kunci || '').replace(/\D/g, '').slice(-4); return g && (!k || g.nama.replace(/\D/g, '').slice(-4) === k || (g.nomor || []).some((n) => n.slice(-4) === k)) ? g.nama : ''; })();   // akun GoPay boleh bernama singkat (GPY 1770)
      if (d.bank === 'GoPay') {
        // nomor GoPay yang bukan akun sendiri: koran baru, atau pelengkap saja (baris yang dibayar kartu memberi isi pada koran kartu). Jawabannya diingat lewat baris tersimpan
        const no = String(d.kunci || '').replace(/\D/g, '').slice(-4); let pl = false; pelGabung();
        if (!d.akun) { pl = KVY.ingatNo(S.kvc && S.kvc.rows, no); if (!pl) { S.busy = ''; const j = await tanya('GoPay ini dipakai sebagai apa?', file.name + (no ? ' · nomor berakhiran ' + no : '') + '\n\nPelengkap saja: belanja yang dibayar kartu kredit memberi isi pada koran kartunya. Tidak ada transaksi atau saldo baru.\nKoran: semua barisnya jadi transaksi di akun GoPay tersendiri.', 'Pelengkap saja', false, 'Koran'); S.busy = 'Membaca ' + file.name + '…'; if (!j) continue; pl = j !== 2 && j !== '2'; } }
        const n = KVC.tambah(kvcSesi(), KVC.dariGopayKoran(d, file.name, pl ? no : null), file.name); nC += n; if (pl) { if (!n) nU++; continue; }
      }
      S.imp.docs.push(d);
    } catch (e) { pesan(e.message, true); }
  }
  if (timpaId) S.imp.timpa[timpaId] = true;
  S.busy = ''; susunImpor();
  // hanya file rincian (tanpa koran baru): yang isinya dikenali ditulis sekali konfirmasi, sisanya ditunjukkan di Transaksi › Pelengkap
  const korBaru = S.imp.docs.length > nDok0 || S.imp.tabel.length > nTab0;
  if (!korBaru && (nC || nU)) { const xl = S.xL; keRincian(); await rinUlangi(); const L = kvcM().filter((o) => o.k).map((o) => KV.ymAng(o.r.tgl)).sort().pop(); if (L) keRincian(L); S.xL = xl; render(); }
  else if (nC) { await plSimpan(); pesan(nC + ' pesanan masuk Pelengkap. Simpan korannya, kategorinya ikut terisi.'); }
}
function susunImpor() {
  const I = S.imp; if (!I) return;
  I.docs.sort((a, b) => String(a.bulan || '').localeCompare(String(b.bulan || '')));
  const akhirPer = {};
  I.dok = I.docs.map((d) => {
    const id = 'KV-' + String(d.akun || '').replace(/\s+/g, '') + '-' + String(d.bulan || '');
    const K = KV.saringKembar(S.D, d, d.akun), kb = K.info;   // baris yang sudah ada di koran lain akun ini dilewati / ditolak
    const o = Object.assign(IMPOR.dokumen(S.D, K.doc, d.akun, akhirPer[d.akun], { timpa: !!I.timpa[id] }), { hash: d.hash, kembar: kb.lewat || kb.nBlok ? kb : null });
    if (kb.lewat && !o.rows.length) { o.masalah = ['semua ' + kb.lewat + ' baris sudah ada di koran ' + Object.keys(kb.dari).map((x) => KV.namaDok(S.D, x)).join(', ') + ' — tidak ada yang perlu diimpor']; o.status = 'gagal'; }
    if (kb.nBlok) { o.masalah.unshift(kb.nBlok + ' baris file ini sudah tersimpan di koran ' + Object.keys(kb.blok).map((x) => KV.namaDok(S.D, x)).join(', ') + ' (sesudahnya). Bila file ini koran resminya, hapus impor itu dulu, lalu unggah lagi'); o.status = 'gagal'; }
    if (d.akun) akhirPer[d.akun] = o; return o;
  });
  render();
}

/* ---------- tampilan ---------- */
const GLOGO = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const UJI = '<span class="pill p-kuning" style="margin-left:6px">UJI</span>';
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


/* Koran tersimpan: kisi 12 bulan (status koran · kunci · isu pindah) + dokumen per akun (bisa dibuka) + laci pindah */
const JENIS = { bank: 'Tabungan', kartu: 'Kartu kredit', tampungan: 'Tampungan', aset: 'Aset' };
const PENDEK = { lengkap: ['✓ Lengkap', 'hijau'], dikunci: ['✓ Lengkap', 'hijau'], selisih: ['! Selisih', 'merah'], 'tanpa-dok': ['! Tanpa Dokumen', 'kuning'], 'belum-verif': ['○ Belum verifikasi', 'kuning'], kosong: ['○ Belum ada koran', 'kuning'] };
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
function tahunAktif() {
  const t = [...new Set(X.docs.map((d) => d.rekon.slice(0, 4)).concat(S.D.trx.map((x) => x.bln.slice(0, 4)), String(new Date().getFullYear()), KV.ymAng(MZ.hariIni()).slice(0, 4)).filter(Boolean))].sort();
  if (!S.thn || !t.includes(S.thn)) S.thn = t[t.length - 1];
  return { thn: S.thn, list: t, bulan: BULAN.map((_, i) => S.thn + String(i + 1).padStart(2, '0')) };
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
/* Impor koran */
function vImpor() {
  const I = S.imp;
  let h = '<section class="card pad" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center"><div style="flex:1 1 380px"><b style="font-size:var(--fs-card-title)">Impor koran</b><div class="sm">BCA Tabungan · BCA Kartu Kredit · DBS Tabungan · DBS Kartu Kredit · GoPay (EWA) · CSV/Excel. Pelengkap: PDF riwayat Gojek, PDF GoPay lain, atau template Excel. File hanya dibaca di browser ini.</div><div class="sm">Isi belanja Shopee, Gojek, dan GoPay lain ada di Transaksi › Pelengkap.</div></div><button class="btn' + (S.imp && (S.imp.docs.length || S.imp.tabel.length) ? '' : ' pri') + '" data-a="pilihFile">⇪ ' + (S.imp && S.imp.docs.length ? 'Tambah file' : 'Pilih file koran') + '</button>' + xTombol() + '</section>';
  if (!I || (!I.docs.length && !I.tabel.length)) return h;
  I.tabel.forEach((t, i) => { h += vPeta(t, i); });
  if (I.dok.length) h += vGerbang();
  const gagal = I.dok.filter((d) => d.status === 'gagal').length, ok = I.dok.filter((d) => d.status === 'ok'), ver = I.dok.filter((d) => d.status === 'verifikasi').length;
  const nBaris = ok.reduce((s, d) => s + d.rows.length, 0), nTimpa = ok.filter((d) => d.timpa).length;
  h += '<section class="card pad" style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;position:sticky;bottom:8px;z-index:10"><span>' +
    (gagal ? '<b class="out">' + gagal + ' dokumen gagal validasi</b> — perbaiki, timpa, atau hapus dari daftar.' : I.tabel.length ? '<b class="warn">Cocokkan kolom file tabel dulu.</b>' : '<b class="in">Lolos validasi.</b> ' + ok.length + ' dokumen · ' + nBaris + ' baris koran' + (nTimpa ? ' · ' + nTimpa + ' menimpa koran lama' : '') + (ver ? ' · ' + ver + ' verifikasi ulang' : '')) +
    '</span><button class="btn" data-a="impBatal" style="margin-left:auto">Batal</button><button class="btn pri" data-a="impSimpan" ' + (gagal || I.tabel.length || !I.dok.length ? 'disabled' : '') + '>Simpan koran &amp; kategorikan ›</button></section>';
  return h;
}
function vGerbang() {
  const I = S.imp, D = S.D;
  return '<section class="card"><div class="ch"><b>Gerbang validasi</b><span class="sm">saldo awal + kredit − debet = saldo akhir · saldo awal = saldo akhir bulan sebelumnya · saldo akhir = saldo awal bulan sesudahnya (bila ada)</span></div><div class="tbsc"><table class="tb gbaru"><thead><tr><th>Dokumen</th><th>Akun</th><th>Bulan rekon</th><th class="r">Baris</th><th class="r">Saldo awal</th><th class="r">+ Kredit</th><th class="r">− Debet</th><th class="r">= Saldo akhir</th><th>Hasil</th><th></th></tr></thead><tbody>' +
    I.dok.map((d, i) => {
      const doc = I.docs[i];
      const hasil = d.status === 'gagal' ? pill('✕ ' + d.masalah[0], 'merah') : d.status === 'verifikasi' ? pill('✓ Cocok · verifikasi ' + d.ada + ' baris tersimpan', 'hijau') : d.timpa ? pill('✓ Cocok · menimpa ' + d.timpa + ' baris lama dengan ' + d.rows.length + ' baris', 'biru') : pill('✓ Cocok · ' + (d.tambahan ? d.tambahan + ' baris tambahan' : d.rows.length + ' baris baru'), 'hijau');
      const saldoIn = (k, v) => '<input type="text" inputmode="decimal" class="kvt-nom" data-i="docSaldo" data-n="' + i + '" data-k="' + k + '" value="' + (v == null ? '' : (v / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 })) + '" placeholder="isi dari koran" style="width:130px;text-align:right">';
      return '<tr><td class="ell" style="max-width:240px;white-space:normal">' + esc(d.file) + '<span class="sm" style="display:block">' + esc(d.pola) + (doc.kunci ? ' · no. …' + esc(String(doc.kunci).slice(-4)) : '') + '</span></td>' +
        '<td><select data-i="docAkun" data-n="' + i + '" aria-label="Akun"><option value="">— pilih akun —</option>' + D.akun.filter((a) => (a.aktif !== false && a.koran) || a.nama === d.akun).map((a) => '<option ' + (a.nama === d.akun ? 'selected' : '') + '>' + esc(a.nama) + '</option>').join('') + '</select></td><td>' + selBulanImp(i, d.rekon, doc) + '</td><td class="r num">' + d.rows.length + '</td>' +
        '<td class="r num">' + (doc.saldoAwal == null || doc._manual ? saldoIn('saldoAwal', d.saldoAwal) : rp(d.saldoAwal)) + '</td><td class="r num in">' + rp(d.kredit) + '</td><td class="r num klr">' + rp(d.debet) + '</td><td class="r num"><b>' + (doc.saldoAkhir == null || doc._manual ? saldoIn('saldoAkhir', d.saldoAkhir) : rp(d.saldoAkhir)) + '</b></td>' +
        '<td style="white-space:normal">' + hasil + (d.kembar && d.kembar.lewat && d.status !== 'gagal' ? '<div class="sm">⧉ ' + d.kembar.lewat + ' baris dilewati — sudah ada di koran ' + esc(Object.keys(d.kembar.dari).map((x) => KV.namaDok(D, x)).join(', ')) + '. Saldo awal digeser ke sesudah baris itu.</div>' : '') + (d.masalah.length > 1 ? '<div class="sm out">' + esc(d.masalah.slice(1).join(' · ')) + '</div>' : '') +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><button class="btn" style="height:26px" data-a="docBaris" data-v="' + i + '">' + (I.lihat === d.file ? 'Tutup baris' : 'Lihat ' + d.rows.length + ' baris') + '</button>' +
        (d.bisaTimpa ? '<button class="btn" style="height:26px" data-a="impTimpa" data-v="' + esc(d.id) + '">Timpa yang tersimpan</button>' : '') + (d.timpa ? '<button class="btn" style="height:26px" data-a="impTimpa" data-v="' + esc(d.id) + '" data-off="1">Jangan timpa</button>' : '') + '</div></td>' +
        '<td><button class="ib" data-a="docHapus" data-v="' + i + '" aria-label="Hapus dari daftar" title="Hapus dari daftar">✕</button></td></tr>' + (d.status === 'gagal' && d.akun && d.masalah.some((m) => /saldo/.test(m)) ? vRantaiImpor(d) : '') + (I.lihat === d.file ? vBarisImpor(d) : '');
    }).join('') + '</tbody></table></div></section>';
}
/* bulan rekon bisa dibetulkan di gerbang (koran kartu kredit yang periodenya melewati akhir bulan, file tanpa tahun, dll.) */
function selBulanImp(i, rekon, doc) {
  const dasar = rekon || MZ.ymOfTgl(doc.dari || MZ.hariIni()), L = []; for (let k = -14; k <= 3; k++) L.push(MZ.ymAdd(dasar, k));
  return '<select data-i="docBulan" data-n="' + i + '" aria-label="Bulan rekon"' + (doc._bulanManual ? ' class="kvm-ubah"' : '') + '>' + L.map((m) => '<option value="' + m + '"' + (m === rekon ? ' selected' : '') + '>' + esc(MZ.ymLabel(m, 1)) + '</option>').join('') + '</select>' +
    (doc.dari ? '<span class="sm" style="display:block">' + esc(tglPendek(doc.dari) + (doc.sampai ? ' – ' + tglPendek(doc.sampai) : '')) + '</span>' : '') +
    (doc.dari && rekon && ![MZ.ymOfTgl(doc.dari), MZ.ymOfTgl(doc.sampai || doc.dari)].includes(rekon) ? '<span class="sm t-warn" style="display:block">periode file bukan ' + esc(MZ.ymLabel(rekon, 1)) + '</span>' : '');
}
/* rantai saldo akun ini: koran tersimpan + file ini, supaya kelihatan sambungan mana yang putus dan koran mana yang dibandingkan */
function vRantaiImpor(d) {
  const D = S.D, L = D.dok.filter((x) => x.akun === d.akun && x.id !== d.id).map((x) => ({ rekon: x.rekon, file: x.file, mulai: x.mulai, akhir: x.akhir, awal: x.saldoAwal, akh: x.saldoAkhir, ini: false }))
    .concat([{ rekon: d.rekon, file: d.file, mulai: d.mulai, akhir: d.akhir, awal: d.saldoAwal, akh: d.saldoAkhir, ini: true }]).sort((a, b) => a.rekon.localeCompare(b.rekon) || a.ini - b.ini);
  const a = D.akunBy[d.akun] || {}, i0 = L.findIndex((x) => x.ini), dekat = L.slice(Math.max(0, i0 - 3), i0 + 4);
  // belum ada koran sebelum file ini → pembandingnya Saldo Awal di Akun (bila tanggalnya ≤ awal periode file)
  if (i0 === 0 && a.tglAwal && d.mulai && a.tglAwal <= d.mulai) dekat.unshift({ rekon: '', label: 'Saldo Awal di Akun', mulai: a.tglAwal, akhir: '', file: 'sheet Akun', awal: null, akh: a.saldoAwal, ini: false });
  const rpN = (v) => (v == null ? '—' : rp(v));
  return '<tr class="kvi-rantai"><td colspan="10"><div class="kvi-rt"><b>Rantai saldo ' + esc(d.akun) + '</b><span class="sm t-muted">File ini dibandingkan dengan koran tersimpan tepat sebelum dan sesudah bulan rekonnya. Saldo Awal di Akun (' + rpN(a.saldoAwal) + (a.tglAwal ? ' per ' + esc(MZ.tglLabel(a.tglAwal)) : '') + ') hanya dipakai bila belum ada koran sebelumnya — untuk koran pertama isi dengan saldo awal koran itu dan tanggal mulai periodenya.</span>' +
    '<table class="tb"><thead><tr><th>Bulan</th><th>Periode</th><th>File</th><th class="r">Saldo awal</th><th class="r">Saldo akhir</th><th></th></tr></thead><tbody>' +
    dekat.map((x, k) => { const prev = dekat[k - 1], putus = prev && prev.akh != null && x.awal != null && prev.akh !== x.awal;
      return '<tr class="' + (x.ini ? 'kvi-ini' : '') + '"><td>' + esc(x.label || MZ.ymLabel(x.rekon, 1)) + (x.ini ? ' <b class="t-warn">· file ini</b>' : '') + '</td><td class="sm">' + esc(x.label ? 'per ' + tglPendek(x.mulai) : (x.mulai ? tglPendek(x.mulai) : '?') + ' – ' + (x.akhir ? tglPendek(x.akhir) : '?')) + '</td><td class="sm ell" style="max-width:220px">' + esc(x.file || '') + '</td><td class="r num' + (putus ? ' out' : '') + '">' + (putus ? '✕ ' : '') + rpN(x.awal) + '</td><td class="r num">' + rpN(x.akh) + '</td><td class="sm out">' + (putus ? 'tidak menyambung (' + rp(x.awal - prev.akh) + ')' : '') + '</td></tr>'; }).join('') + '</tbody></table>' +
    '<div class="sm">Yang bisa dicek: <b>bulan rekon</b> file ini (bisa diganti di kolom Bulan rekon), <b>akun</b>-nya (kartu lain / rekening lain?), atau koran tersimpan yang keliru — buka lalu hapus/timpa impornya. ' + '<button class="btn" style="height:26px" data-a="lKoranBuka" data-v="' + esc(d.akun) + '">Buka koran ' + esc(d.akun) + '</button></div></div></td></tr>';
}
function vBarisImpor(d) {
  const sel = d.saldoAwal != null && d.saldoAkhir != null ? d.saldoAwal + d.kredit - d.debet - d.saldoAkhir : 0;
  let run = d.saldoAwal || 0;
  const curiga = (r) => sel && (Math.abs(r.sen) * 2 === Math.abs(sel) && Math.sign(r.sen) === Math.sign(sel));
  return '<tr><td colspan="10" style="background:var(--color-surface-2);padding:10px 16px">' +
    (sel ? '<div class="sm" style="margin-bottom:6px"><b class="out">Selisih ' + rp(sel) + '.</b> Biasanya ada baris yang tidak terbaca senilai ' + rp(Math.abs(sel)) + ', atau arah terbalik pada baris bertanda ⚠.</div>' : '') +
    '<div style="overflow-x:auto"><table class="tb" style="table-layout:fixed;"><thead><tr><th style="width:44px">#</th><th style="width:88px">Tanggal</th><th>Catatan bank</th><th class="r" style="width:130px">Jumlah (Rp)</th></tr></thead><tbody>' +
    d.rows.map((r, k) => { run += r.sen; return '<tr' + (curiga(r) ? ' style="background:var(--color-warning-bg)"' : '') + '><td class="mute">' + (r.no || k + 1) + (curiga(r) ? ' ⚠' : '') + '</td><td class="mute">' + tglPendek(r.tgl) + '</td><td class="cb">' + esc(r.cb) + '</td><td class="r num ' + (r.sen > 0 ? 'in' : '') + '">' + (r.sen > 0 ? '+' + rp(r.sen) : '−' + rp(-r.sen)) + '</td></tr>'; }).join('') +
    '</tbody></table></div></td></tr>';
}
function vPeta(t, i) {
  const m = t.map || { header: 0 }, H = t.tabel[m.header] || [], D = S.D;
  const sel = (k, l) => '<label class="kv" style="gap:8px"><span>' + l + '</span><select data-i="peta" data-n="' + i + '" data-k="' + k + '"><option value="">—</option>' + H.map((c, j) => '<option value="' + j + '" ' + (m[k] === j ? 'selected' : '') + '>' + esc(c || 'kolom ' + (j + 1)) + '</option>').join('') + '</select></label>';
  return '<section class="card pad"><b style="font-size:var(--fs-card-title)">' + esc(t.nama) + '</b> <span class="sm">format tabel umum — cocokkan kolomnya sekali</span><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 20px;margin-top:8px">' +
    '<label class="kv"><span>Baris judul</span><input type="number" min="1" data-i="peta" data-n="' + i + '" data-k="header" value="' + ((m.header || 0) + 1) + '" style="width:70px"></label>' +
    sel('tgl', 'Tanggal') + sel('ket', 'Keterangan') + sel('debet', 'Debet / keluar') + sel('kredit', 'Kredit / masuk') + sel('jumlah', 'Jumlah (bertanda)') + sel('tanda', 'Kolom DB/CR') + sel('saldo', 'Saldo') +
    '<label class="kv"><span>Akun</span><select data-i="tabAkun" data-n="' + i + '"><option value="">— pilih —</option>' + D.akun.filter((a) => a.koran || a.nama === t.akun).map((a) => '<option ' + (t.akun === a.nama ? 'selected' : '') + '>' + esc(a.nama) + '</option>').join('') + '</select></label></div>' +
    '<div class="sm" style="margin:8px 0">Contoh baris: ' + esc((t.tabel[(m.header || 0) + 1] || []).join(' | ').slice(0, 160)) + '</div><div style="display:flex;gap:8px"><button class="btn" data-a="tabHapus" data-v="' + i + '">Hapus</button><button class="btn pri" data-a="tabPakai" data-v="' + i + '">Pakai pemetaan ini</button></div></section>';
}

/* Akun ringkas: daftar + form; saldo dari koran */
/* ===== Akun & saldo: tabel → klik baris membuka laci (form rata, logo, saldo sementara, daftar transaksi) ===== */
const kunciLogo = (nama) => MZ.norm(nama);   // sama persis dengan v8.6: merchant = "goride", akun = "akun bca 1234"
const logoAkun = (nama, px) => { const f = nama && gbr('logo', 'akun ' + nama), z = px || 22; return f ? '<img class="kv-logo" src="' + f + '" alt="" style="width:' + z + 'px;height:' + z + 'px">' : '<span class="kv-logo kv-logo0" style="width:' + z + 'px;height:' + z + 'px;font-size:' + Math.max(8, Math.round(z * .3)) + 'px">' + esc(String(nama || '?').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || '?') + '</span>'; };
const JTIPE = ['Bank', 'Kartu Kredit', 'e-Wallet', 'Tampungan', 'Aset'];
const tipeForm = (a) => (!a ? 'Bank' : JTIPE.find((k) => MZ.norm(k) === MZ.norm(a.tipe)) || (KVM.ewallet(a) ? 'e-Wallet' : a.tipe || JTIPE.find((k) => MZ.tipeAkun(k) === a.jenis) || 'Bank'));
const nomIsi = (v) => (v == null || v === '' ? '' : (v / 100).toLocaleString('id-ID', { minimumFractionDigits: v % 100 ? 2 : 0, maximumFractionDigits: 2 }));
function vForm() {
  const D = S.D, a = S.form.nama ? D.akunBy[S.form.nama] : null, adaTrx = a && (D.trx.some((t) => t.akun === a.nama || t.akunPindah === a.nama) || D.konv.some((k) => k.akun === a.nama));
  const tipe = S.form.tipe || tipeForm(a), adaKor = !!a && !!D.koranAkun[a.nama], kor = adaKor || (a && !S.form.tipe ? a.koran : KVM.koranBawaan(tipe, a ? a.nama : '')), kartu = MZ.tipeAkun(tipe) === 'kartu';
  const sal = a && X.saldo[a.nama], adj = sal && sal.adj, nTrx = a ? D.trx.filter((t) => t.akun === a.nama).length : 0, adaLogo = a && gbr('logo', 'akun ' + a.nama);
  const f = (l, isi, cat, cls) => '<label class="kv4-f' + (cls ? ' ' + cls : '') + '"><span>' + l + (cat ? ' <i class="kv4-i" title="' + esc(cat) + '">ⓘ</i>' : '') + '</span>' + isi + '</label>';
  const nom = (n, v, ph) => '<input type="text" inputmode="decimal" name="' + n + '" value="' + esc(nomIsi(v)) + '" placeholder="' + (ph || '0') + '" class="kv-angka kvt-nom">';
  const kartuF = (j, isi) => '<section class="kv4-kartu"><h3>' + j + '</h3><div class="kv4-grid">' + isi + '</div></section>';
  const isi = kartuF('Identitas',
      f('Nama akun', '<input type="text" name="nama" value="' + esc(a ? a.nama : '') + '" ' + (adaTrx ? 'readonly' : 'required') + ' placeholder="mis. BCA 1234" autocomplete="off">', adaTrx ? 'Terkunci: sudah dipakai koran/transaksi (relasi lewat nama).' : '4 digit terakhir dipakai mencocokkan file koran.') +
      f('Tipe', '<select name="tipe" data-i="akunTipe">' + JTIPE.concat(JTIPE.includes(tipe) ? [] : [tipe]).map((k) => '<option ' + (k === tipe ? 'selected' : '') + '>' + k + '</option>').join('') + '</select>') +
      f('Pakai koran', '<select name="koran"' + (adaKor ? ' disabled title="Korannya sudah pernah diimpor"' : '') + '><option value="Ya"' + (kor ? ' selected' : '') + '>Ya, korannya diimpor</option><option value="Tidak"' + (kor ? '' : ' selected') + '>Tidak, dicatat manual</option></select>', 'Ya: korannya bisa diimpor dan dikategorikan seperti rekening bank. Tidak: isinya hanya dari catatan. Akun yang korannya sudah diimpor selalu Ya.') +
      f('Urutan', '<input type="number" name="urutan" min="1" value="' + esc(a ? a.urutan : D.akun.length + 1) + '" class="kv-angka">', 'Urutan tampil di semua daftar.') +
      f('Status', '<span class="kv4-sw"><input type="checkbox" name="aktif" value="1"' + (!a || a.aktif !== false ? ' checked' : '') + '><span>Aktif</span></span>') +
      f('Nomor terkait', '<input type="text" name="nomor" value="' + esc(a ? a.nomorTeks || '' : '') + '" placeholder="mis. kartu tambahan, virtual account, nomor HP">', 'Pisahkan dengan koma. Dipakai mengenali pindah dari/ke akun ini di catatan bank. Hanya tersimpan di spreadsheet.')) +
    kartuF('Saldo awal',
      f('Saldo awal (Rp)', nom('saldo', a ? a.saldoAwal : null), 'Sama dengan saldo awal koran bulan pertama (termasuk saldo minimum).') +
      f('Tanggal', '<input type="date" name="tgl" value="' + esc(a ? a.tglAwal || '' : '') + '">', 'Awal periode koran pertama.') +
      f('Saldo minimum (Rp)', nom('min', a ? a.saldoMin : null), 'Ditahan bank, tidak tampil di m-banking.') +
      '<div class="kv-limit"' + (kartu ? '' : ' hidden') + '>' + f('Limit kartu (Rp)', nom('limit', a ? a.limit : null, 'kosong')) + '</div>') +
    kartuF('Saldo sementara <small>m-banking</small>',
      f('Saldo m-banking (Rp)', nom('sem', a ? a.sem : null, 'kosong'), 'Saldo tersedia di m-banking pada tanggal tertentu. Dipakai sampai koran yang mencakup tanggal itu diimpor, lalu hilang sendiri.') +
      f('Per tanggal', '<input type="date" name="tglSem" value="' + esc(a ? a.tglSem || '' : '') + '">') +
      (adj ? '<div class="kv4-adj"><div><span>Tercatat s.d. ' + esc(MZ.tglLabel(adj.tgl)) + '</span><b class="num">' + rp(adj.tercatat) + '</b></div><div><span>m-banking + minimum</span><b class="num">' + rp(adj.nyata) + '</b></div><div><span>Selisih</span><b class="num ' + (adj.v ? 't-warn' : 't-ok') + '">' + (adj.v > 0 ? '+' : '') + rp(adj.v) + '</b></div></div>'
        : a && a.sem != null && a.tglSem ? '<p class="t-muted sm kv4-span">Koran sudah mencakup ' + esc(MZ.tglLabel(a.tglSem)) + ' — saldo sementara tidak dipakai lagi.</p>' : ''));
  const logo = a ? '<button type="button" class="kv4-logo" data-a="gbPilih" data-j="logo" data-v="' + esc('akun ' + a.nama) + '" title="' + (adaLogo ? 'Ganti logo' : 'Pilih logo') + '">' + logoAkun(a.nama, 56) + '<span class="kv4-lg">' + (adaLogo ? 'Ganti' : '+ Logo') + '</span></button>' : '';
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="formTutup"></div><aside class="drawer lebar kv-laci kv-laci-akun' + S.drAnim + '" role="dialog" aria-label="Akun"><div class="dr-h kv4-fh">' + logo + '<div style="flex:1;min-width:0"><b class="kv-judul">' + (a ? esc(a.nama) : 'Akun baru') + '</b><div class="t-muted ell">' + (a ? esc(KVM.ewallet(a) ? 'e-Wallet' : JENIS[a.jenis] || a.tipe) + (sal && X.bulan.length ? ' · saldo ' + esc(MZ.ymLabel(X.bulan[X.bulan.length - 1], 1)) + ' ' + rp(sal.per[X.bulan[X.bulan.length - 1]]) : '') : 'baris baru di sheet Akun (spreadsheet UJI)') + '</div>' + '</div><button class="ib" data-a="formTutup" aria-label="Tutup">✕</button></div>' +
    '<form data-f="akun" data-k="' + esc(S.form.nama || '') + '" class="kv-formlaci"><div class="dr-s kv4-fs">' + isi + '</div><div class="catft">' + (a ? '<button type="button" class="btn pri" data-a="cBuka" data-v="' + esc(a.nama) + '" title="Catat transaksi di ' + esc(a.nama) + '">' + IKT.tambah + ' Catat</button><button type="button" class="btn" data-a="keTrxAkun" data-v="' + esc(a.nama) + '">≡ Transaksi (' + nTrx + ')</button>' + (X.docs.some((x) => x.akun === a.nama) ? '<button type="button" class="btn" data-a="lKoranBuka" data-v="' + esc(a.nama) + '" style="margin-right:auto">≡ Koran ' + esc(tahunAktif().thn) + '</button>' : '<span style="margin-right:auto"></span>') : '<span style="margin-right:auto"></span>') + '<button type="button" class="btn" data-a="formTutup">Batal</button><button class="btn pri">Simpan ke sheet</button></div></form></aside>';
}

/* kotak cari: saat diketik layar diperbarui di sekelilingnya, kotaknya sendiri tidak pernah diganti.
   (Dulu seluruh layar ditulis ulang tiap huruf: di HP keyboard kehilangan huruf dan terasa tersendat.) */
const KOTAK_CARI = new Set(['fcari', 'tCari', 'aCari', 'pkCari', 'tDimCari', 'lCari', 'lN', 'lBag']);
function cariNanti() { clearTimeout(cariNanti.h); cariNanti.h = setTimeout(() => { if (S.scr === 'app') render(); }, diHP2() ? 280 : 160); }
function tambal(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  const ae = document.activeElement, pas = a === ae;
  [...a.attributes].forEach((x) => { if (!b.hasAttribute(x.name) && !(pas && x.name === 'value') && x.name !== 'style') a.removeAttribute(x.name); });
  [...b.attributes].forEach((x) => { if (!(pas && x.name === 'value') && a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); });
  // pilihan (select) yang sedang aktif: daftar opsinya diperbarui dan nilainya mengikuti opsi terpilih — dulu nilainya dikosongkan
  // (diperlakukan seperti kotak ketik), sehingga di HP pilihan akun terasa harus dipilih dua kali dan daftar opsinya muncul lagi
  if (pas && a.tagName === 'SELECT') { if (a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; const v = b.value; if (a.value !== v) a.value = v; return; }
  if (pas && (a.type === 'checkbox' || a.type === 'radio')) { a.checked = b.hasAttribute('checked'); return; }
  if (pas) { const v = b.getAttribute('value') || ''; if (a.value !== v && !a.classList.contains('kvt-nom')) a.value = v; return; }   // isian nominal yang sedang diketik (mis. 3x45.000) tidak ditimpa angka hasil
  const A1 = [...a.childNodes], B1 = [...b.childNodes], i = A1.findIndex((x) => x.contains(ae)), sel = '[data-i="' + ae.dataset.i + '"]' + (ae.dataset.n != null ? '[data-n="' + CSS.escape(ae.dataset.n) + '"]' : ''), j = i < 0 ? -1 : B1.findIndex((x) => x.nodeType === 1 && (x.matches(sel) || x.querySelector(sel)));
  if (i < 0 || j < 0) { a.replaceChildren(...B1); return; }
  const urus = (L, M, akhir) => { const n = Math.min(L.length, M.length); for (let k = 0; k < n; k++) if (!L[k].isEqualNode(M[k])) L[k].replaceWith(M[k]); L.slice(n).forEach((x) => x.remove()); M.slice(n).forEach((x) => a.insertBefore(x, akhir)); };
  urus(A1.slice(0, i), B1.slice(0, j), A1[i]); urus(A1.slice(i + 1), B1.slice(j + 1), null); tambal(A1[i], B1[j]);
}
let POP_HP = '';   // pemilih kategori di HP digambar di lapisan paling atas, bukan di dalam tabel (di iPhone tertindih baris lain)
function gulirLaci(app, P) {
  const L = [...app.querySelectorAll('.drawer, .drawer *')].filter((e) => e.scrollHeight > e.clientHeight + 2 || (P && 0));
  if (!P) return L.map((e, i) => [e.className + '#' + i, e.scrollTop, e.scrollLeft]).filter((x) => x[1] || x[2]);
  P.forEach(([k, t, l]) => { const i = +k.split('#').pop(), e = L[i]; if (e && e.className + '#' + i === k) { e.scrollTop = t; e.scrollLeft = l; } });
}
/* ---------- posisi gulir halaman: SATU tempat ----------
   Tiap layar punya kunci (menu + sub-menu). Kunci berganti → mulai dari paling atas; kunci sama → posisi tidak disentuh.
   iPhone: gerakan gulir yang masih meluncur menimpa satu kali scrollTo, jadi luncurannya dihentikan dulu dan posisinya
   dipastikan lagi beberapa saat, kecuali pengguna sudah menyentuh layar. */
if (typeof history !== 'undefined' && 'scrollRestoration' in history) history.scrollRestoration = 'manual';
const kunciLayar = () => (S.scr !== 'app' ? S.scr : [S.view, S.view === 'anggaran' ? aG().tab : S.view === 'pinjaman' ? lG().tab : S.view === 'atur' ? S.aturTab || 'umum' : S.view === 'review' && S.trx ? S.trx.doc : ''].join('|'));
function keAtas() {
  const h = document.documentElement, nol = () => { if (window.scrollY || h.scrollTop || document.body.scrollTop) { window.scrollTo(0, 0); h.scrollTop = 0; document.body.scrollTop = 0; } };
  keAtas.n = (keAtas.n || 0) + 1; const n = keAtas.n; S.tWin = null;
  if (diHP2()) { h.style.overflow = 'hidden'; nol(); void h.offsetHeight; h.style.overflow = ''; }
  nol(); requestAnimationFrame(() => { if (n === keAtas.n) nol(); }); [60, 180, 360].forEach((ms) => setTimeout(() => { if (n === keAtas.n) nol(); }, ms));
}
/* baris tab yang bisa digeser: posisi gesernya dipertahankan; saat tab berganti, tab aktif dibawa ke tengah */
const TAB_GESER = '.kvo-tabw,.kvn-menu';
const geserTab = (app) => [...app.querySelectorAll(TAB_GESER)].map((e) => [e.className, e.scrollLeft]);
function pulihTab(app, P, baru) {
  [...app.querySelectorAll(TAB_GESER)].forEach((e) => { const p = P.find((x) => x[0] === e.className); if (p) e.scrollLeft = p[1]; if (p && !baru) return; const on = e.querySelector('.on'); if (!on || e.scrollWidth <= e.clientWidth) return;
    const a = on.getBoundingClientRect(), b = e.getBoundingClientRect(); e.scrollLeft += a.left - b.left - (b.width - a.width) / 2; });
}
function render() {
  clearTimeout(cariNanti.h); POP_HP = ''; if (S.scr === 'app') simpanSesi();
  /* tombol samarkan nominal juga di kepala laci (data-a=mask, sama dengan ikon mata di header) */
  const app = $('#app'); let h;
  try {
    if (S.scr === 'pin' || S.scr === 'buatpin') h = vKunciLayar();
    else if (S.scr === 'siap') h = vSiap();
    else if (S.scr === 'login') h = vMasuk();
    else if (S.scr === 'boot') h = '<div class="lock">Memuat…</div>';
    else if (!S.D) h = '<main><div class="card empty">Belum ada data UJI di perangkat ini. <button class="btn pri" data-a="sinkron">Masuk Google &amp; buka spreadsheet UJI</button></div></main>';
    else h = vBar() + '<main class="pg' + (S.anim.view ? ' kv-masuk' : '') + (diHP2() ? ' kv2-hp' : '') + '">' + ({ beranda: vBeranda, akun: vAkun, impor: vImporHal, review: vReview, transaksi: vTransaksi, anggaran: vAnggaran, pinjaman: vPinjamanL, pindah: vPindah, atur: vAtur }[S.view] || vBeranda)() + '</main>';
    // laci: satu yang tampil (paling atas); menutupnya memperlihatkan yang di bawahnya → kembali ke tempat semula
    const kunciLaci = S.notif ? 'n' : S.catat ? 'c' : S.tU ? 'u' : S.rU != null ? 'r' : S.agL ? 'a:' + S.agL.j + (S.agL.id || S.agL.kat || '') : S.lL ? 'l:' + S.lL.j + (S.lL.id || '') : S.xL ? 'x:' + S.xL.file : S.form ? 'f:' + S.form.nama : S.lKoran ? 'k:' + S.lKoran : '';
    S.drAnim = kunciLaci && kunciLaci !== S.drKey ? ' anim' : ''; S.drSama = !!kunciLaci && kunciLaci === S.drKey; S.drKey = kunciLaci;
    if (S.scr === 'app' && S.D) {
      if (S.xL) h += vLaciX(); else if (S.catat) h += vLaciCatat(); else if (S.tU) h += vLaciT(); else if (S.rU != null) h += vLaciR(); else if (S.agL) h += vLaciA(); else if (S.lL) h += vLaciL(); else if (S.form) h += vForm(); else if (S.lKoran) h += vLaciKoran();
      if (S.intip && !S.notif && !S.catat && (!S.tU || S.intip.atas)) h += vIntip();
      if (S.bkL) h += vBuktiLihat();
      if (diHP2() && !S.notif && !S.catat && !S.tU && !S.agL && !S.lL && !S.xL && !S.tDim && !(S.tSel && S.tSel.size) && S.view !== 'review') h += '<button class="kvt-fab" data-a="cBuka"' + (S.form && S.form.nama ? ' data-v="' + esc(S.form.nama) + '"' : S.lKoran ? ' data-v="' + esc(S.lKoran) + '"' : '') + ' aria-label="Catat transaksi">' + SVG('<path d="M12 5v14M5 12h14"/>', 24) + '</button>';
    }
 } catch (e) { console.error(e); S.notif = false; S.lKoran = null; S.form = null; S.tU = null; S.rU = null; S.catat = null; S.agL = null; S.lL = null; S.xL = null; S.agE = null; S.pk = null; h = '<main><div class="card pad out">Gagal menampilkan: ' + esc(e.message) + '</div></main>'; }
  if (ANTRI.err && S.scr === 'app') h += '<div class="antri-err" role="alert"><b>' + ANTRI.L.length + ' perubahan belum terkirim</b><span>' + esc(ANTRI.err) + '</span><button class="btn" data-a="antriCoba">Coba lagi</button><button class="btn" data-a="antriBuang" style="color:var(--color-danger)">Buang &amp; muat ulang</button></div>';
  if (S.busy && !S.tanya) h += '<div class="busy">' + esc(S.busy) + '</div>';
  if (S.scr === 'app' && h.indexOf('<div class="dr-h">') >= 0) { const mt = S.mask ? 'Tampilkan nominal' : 'Samarkan nominal';
    h = h.split('<div class="dr-h">').join('<div class="dr-h kv-drh"><button class="ib kv-mata' + (S.mask ? ' on' : '') + '" data-a="mask" title="' + mt + '" aria-label="' + mt + '" aria-pressed="' + !!S.mask + '">' + SVG(S.mask ? '<path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a12 12 0 0 1-2.4 3.4M6.6 6.6A12 12 0 0 0 2 12c1 2.5 5 7 10 7a9.7 9.7 0 0 0 4.5-1.1"/>' : '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', 17) + '</button>'); }
  if (S.sandiPdf) h += '<div class="modal-bg" style="z-index:95"><form class="modal" data-f="sandiPdf" role="dialog" aria-modal="true"><b style="font-size:var(--fs-card-title)">Password PDF</b><div class="sm" style="margin:6px 0 10px">' + esc(S.sandiPdf.nama) + (S.sandiPdf.salah ? ' — <b class="out">password salah, coba lagi</b>' : ' terkunci password (biasanya dari bank).') + '</div><input type="password" name="pw" autocomplete="off" autofocus required style="width:100%;height:40px"><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button type="button" class="btn" data-a="sandiPdfBatal">Lewati file ini</button><button class="btn pri">Buka</button></div></form></div>';
  if (S.tanya) h += '<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true"><b style="font-size:var(--fs-card-title)">' + esc(S.tanya.judul) + '</b><div style="margin:8px 0 16px;color:var(--color-text-secondary);white-space:pre-line">' + (S.tanya.isi && S.tanya.isi.html != null ? S.tanya.isi.html : esc(S.tanya.isi)) + '</div><div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap"><button class="btn" data-a="tanyaJawab" data-v="0">Batal</button>' + [].concat(S.tanya.lain || []).map((l, i) => '<button class="btn' + (Array.isArray(S.tanya.lain) ? '' : ' kvt-bahaya') + '" data-a="tanyaJawab" data-v="' + (2 + i) + '">' + esc(l) + '</button>').join('') + '<button class="btn pri" data-a="tanyaJawab" data-v="1"' + (S.tanya.bahaya ? ' style="background:var(--color-danger);border-color:var(--color-danger)"' : '') + '>' + esc(S.tanya.ok || 'OK') + '</button></div></div></div>';
  if (S.toast) h += '<div class="toast ' + (S.toast.err ? 'err' : '') + '" role="status">' + esc(S.toast.t) + '</div>';
  if (POP_HP) h += '<div class="kvi-pkbg" data-a="pkTutup"></div>' + POP_HP;
  const ae = document.activeElement, halus = ae && ae.dataset && KOTAK_CARI.has(ae.dataset.i) && app.contains(ae), fo = ae && ae.dataset && ae.dataset.i ? '[data-i="' + ae.dataset.i + '"]' + (ae.dataset.n != null ? '[data-n="' + ae.dataset.n + '"]' : '') + (ae.dataset.k ? '[data-k="' + ae.dataset.k + '"]' : '') : null;
  // isian laci akun yang sedang diketik tidak hilang saat layar digambar ulang (pesan, logo, dll.)
  const gulir = S.drSama ? gulirLaci(app) : null;   // posisi gulir di laci yang sama tidak kembali ke atas
  const tabG = geserTab(app), layar = kunciLayar(), pindahLayar = render.layar !== layar; render.layar = layar;
  const fLama = app.querySelector('form[data-f="akun"]'), isiLama = fLama && S.form ? { k: fLama.dataset.k, v: [...fLama.elements].filter((x) => x.name).map((x) => [x.name, x.type === 'checkbox' ? x.checked : x.value]) } : null;
  if (halus) { const t = document.createElement('div'); t.innerHTML = h; if (t.querySelector('[data-i="' + ae.dataset.i + '"]' + (ae.dataset.n != null ? '[data-n="' + CSS.escape(ae.dataset.n) + '"]' : ''))) { const b = app.cloneNode(false); b.replaceChildren(...t.childNodes); tambal(app, b); } else app.innerHTML = h; } else app.innerHTML = h;
  if (gulir) gulirLaci(app, gulir);
  pulihTab(app, tabG, pindahLayar); if (pindahLayar) keAtas();
  const fBaru = app.querySelector('form[data-f="akun"]');
  if (isiLama && !fBaru && S.form) S.formIsi = isiLama;   // laci transaksi menutupi form akun: isian disimpan untuk saat kembali
  const pulih = isiLama || S.formIsi;
  if (fBaru && pulih && S.form && pulih.k === (S.form.nama || '')) { pulih.v.forEach(([n, v]) => { const x = fBaru.elements[n]; if (x && !x.length) { if (x.type === 'checkbox') x.checked = v; else x.value = v; } }); S.formIsi = null; const r = fBaru.querySelector('.kv-limit'), tp = fBaru.elements.tipe; if (r && tp) r.hidden = MZ.tipeAkun(tp.value) !== 'kartu'; }
  if (!S.form || (S.formIsi && S.formIsi.k !== (S.form.nama || ''))) S.formIsi = null;
  S.anim = { view: false, data: false, akun: '' };
  { const f = document.activeElement; if (f && f.classList && f.classList.contains('kvt-nom') && app.contains(f) && typeof NOM !== 'undefined') NOM.tip(f); }   // petunjuk/hasil kalkulator tetap tampil walau layar digambar ulang
  const hd = app.querySelector('.kv-hdr'), fb = app.querySelector('.kv-filter'); app.classList.toggle('kv2-hpmode', diHP2());
  app.style.setProperty('--kv-hh', (hd ? hd.offsetHeight : 0) + 'px'); app.style.setProperty('--kv-fh', (fb ? fb.offsetHeight : 0) + 'px');
  const rt = app.querySelector('.kv5-rvtop'); app.style.setProperty('--kv-rh', (rt && getComputedStyle(rt).position === 'sticky' ? rt.offsetHeight : 0) + 'px');
  if (fo && document.activeElement !== ae) { const el = app.querySelector(fo); if (el) { el.focus(); if (el.type === 'search' && el.setSelectionRange) { const n = el.value.length; el.setSelectionRange(n, n); } } }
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
  view(el) { if (S.view !== el.dataset.v) S.anim.view = true; S.view = el.dataset.v; S.dok = null; S.dokStack = []; S.lAkun = null; S.cekL = false; S.pk = null; S.form = null; S.menuHP = false; },
  mask() { S.mask = !S.mask; },
  tema() { const g = !document.documentElement.classList.contains('dark'); try { localStorage.setItem('mzu.mode', g ? 'gelap' : 'terang'); } catch (e) {} terapkanTema(); },
  kunci() { kunci(); },
  thn(el) { if (el.dataset.v && el.dataset.v !== S.thn) { S.thn = el.dataset.v; S.anim.data = true; } },
  fmasalah(el) { S.f.masalah = el.dataset.v === '1'; S.anim.data = true; },
  fReset() { S.f = { cari: '', akun: '', masalah: false, st: '' }; S.anim.data = true; },
  async sinkron() { try { await sinkron(); } catch (e) {} },
  async masuk() { S.err = ''; if (S.scr === 'app' && S.raw) return perbaruiSesi(); try { await pastikanLogin(); S.scr = 'app'; await sinkron({ diam: true }); } catch (e) { S.err = e.message; if (S.scr !== 'app') S.scr = 'login'; } },
  lanjutLokal() { S.scr = 'app'; },
  async antriCoba() { if (!G.aktif()) return perbaruiSesi(); ANTRI.err = ''; await kirimAntri(); },
  async antriBuang() { if (ANTRI.L.some((j) => /^Kategori baru/.test(j.label)) && !await tanya('Penerapan kategori belum tuntas', 'Kalau dibuang, kategori lama dan baru tercampur sampai dirapikan lewat Pengaturan › Kategori baru. Lebih baik tekan Coba lagi.', 'Tetap buang', true)) return; if (!await tanya('Buang perubahan yang belum terkirim', ANTRI.L.map((j) => j.label).join(', ') + ' dibuang, lalu data dibaca ulang dari spreadsheet UJI.', 'Buang & muat ulang', true)) return; ANTRI.L = []; ANTRI.err = ''; await simpanAntri(); await sinkron({}).catch(() => {}); },
  tanyaBuka(el) { const t = S.tanya; S.tanya = null; if (t) t.res('T:' + el.dataset.v); },   // baris yang bisa diklik di dalam dialog → buka transaksinya
  tanyaJawab(el) { const t = S.tanya, v = +el.dataset.v; S.tanya = null; if (t) t.res(v >= 2 ? v : v === 1); },
  sandiPdfBatal() { const t = S.sandiPdf; S.sandiPdf = null; if (t) t.res(''); },
  async lupa() { if (await tanya('Lupa kata sandi UJI', 'Hapus kata sandi, salinan, dan antrean versi UJI di perangkat ini? Aplikasi harian (app/) dan spreadsheet tidak terpengaruh.', 'Hapus data UJI', true)) { await SEC.lupa(); S.scr = 'buatpin'; S.err = ''; } },
  formTutup() { S.form = null; },
  akunForm(el) { S.form = { nama: el.dataset.v || '' }; },
  pilihFile() { pilihFile(null); },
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
    const ids = I.dok.filter((d) => d.status === 'ok' || d.status === 'verifikasi').map((d) => d.id);
    if (await tulis(R, 'Impor koran')) { S.imp = null; if (rvMulai(ids)) { ke('review'); S.anim.view = true; } else pesan('Koran tersimpan.'); }
  },
  async hapusImpor(el) {
    const H = KV.rencanaHapus(S.D, el.dataset.v); if (H.alasan.length) return pesan(H.alasan.join(' '), true);
    const d = H.dok;
    if (!await tanya('Hapus impor ' + d.akun + ' ' + MZ.ymLabel(d.rekon, 1) + '?', 'Yang dihapus dari spreadsheet UJI:\n· ' + H.nKonv + ' baris di sheet Konversi (' + d.id + '-…)\n· ' + H.nDok + ' baris di sheet Dokumen' + (H.nTrx ? '\n· ' + H.nTrx + ' transaksi dari koran ini' + (H.nSem ? ' + ' + H.nSem + ' sisi lawan pindah yang masih sementara' : '') : '') + '\n\nSaldo akun kembali ke koran ' + (X.docs.filter((x) => x.akun === d.akun && x.rekon < d.rekon).map((x) => MZ.ymLabel(x.rekon, 1)).pop() || 'Saldo Awal akun') + '. Cadangan dibuat otomatis.', 'Hapus impor', true)) return;
    if (await tulis(H.R, 'Hapus impor ' + d.id)) { S.dokLagi = false; if (S.trx && S.trx.ids.includes(d.id)) { const sisa = S.trx.ids.filter((x) => x !== d.id); if (!(sisa.length && rvMulai(sisa, S.trx))) { S.trx = null; if (S.view === 'review') { S.view = 'beranda'; S.hist = []; } } } }
  },
  async kunciAkun(el) {
    const T = tahunAktif(), a = el.dataset.v, kunci = el.dataset.k === '1';
    const ids = X.docs.filter((d) => d.akun === a && d.rekon.slice(0, 4) === T.thn && (kunci ? d.status !== 'dikunci' : d.status === 'dikunci')).map((d) => d.id);
    const K = KV.rencanaKunciBanyak(S.D, ids, kunci, waktuKini()), M = KVL.rencanaKunciManual(S.D, a, KVL.bulanManual(S.D, a, T.thn).filter((x) => x.kunci !== kunci).map((x) => x.ym), kunci, waktuKini());
    K.R.ubah = K.R.ubah || []; K.R.tambah = (K.R.tambah || []).concat(M.R.tambah); K.R.hapusBaris = (K.R.hapusBaris || []).concat(M.R.hapusBaris); K.kena = K.kena.concat(M.kena);
    if (!K.kena.length) return pesan('Tidak ada bulan yang bisa ' + (kunci ? 'dikunci' : 'dibuka') + '.', true);
    const bl = (L) => L.map((id) => BULAN[+String(id).slice(-2) - 1]).join(', ');
    if (!await tanya((kunci ? 'Kunci ' : 'Buka kunci ') + a + ' ' + T.thn, (kunci ? 'Dikunci: ' : 'Dibuka: ') + bl(K.kena) + (K.lewat.length ? '\nDilewati (saldo belum cocok): ' + bl(K.lewat) : '') + (kunci ? '\n\nKoran yang dikunci tidak bisa ditimpa atau dihapus. Akun lain tidak terpengaruh.' : ''), kunci ? 'Kunci' : 'Buka kunci')) return;
    await tulis(K.R, (kunci ? 'Kunci ' : 'Buka kunci ') + a + ' ' + T.thn + ' (' + K.kena.length + ' bulan)');
  },
  async kunciManual(el) {
    const a = el.dataset.v, [ym, k] = el.dataset.k.split('|'), kunci = k === '1', M = KVL.rencanaKunciManual(S.D, a, [ym], kunci, waktuKini());
    if (!M.kena.length) return pesan(M.lewat.length ? 'Bulan ini punya koran — pakai kunci koran.' : 'Tidak ada yang berubah.', true);
    if (!await tanya((kunci ? 'Kunci ' : 'Buka kunci ') + a + ' ' + MZ.ymLabel(ym), kunci ? 'Transaksi ' + a + ' di bulan rekon ini (walau sementara, tanpa koran) tidak bisa diubah, dihapus, atau ditambah sampai kuncinya dibuka.' : 'Transaksi bulan ini bisa diubah lagi.', kunci ? 'Kunci' : 'Buka kunci')) return;
    await tulis(M.R, (kunci ? 'Kunci ' : 'Buka kunci ') + a + ' ' + MZ.ymLabel(ym));
  },
  /* buka kunci langsung dari tempat transaksinya (laci transaksi): akun|bulan rekon, beberapa dipisah ~ */
  async kunciBuka(el) {
    const L = String(el.dataset.v || '').split('~').filter(Boolean).map((k) => k.split('|')), R = { ubah: [], tambah: [], hapusBaris: [] };
    L.forEach(([a, ym]) => { const d = X.docs.find((x) => x.akun === a && x.rekon === ym && x.status === 'dikunci');
      if (d) { const K = KV.rencanaKunci(S.D, d.id, false, waktuKini()); R.ubah.push(...K.R.ubah); } else { const M = KVL.rencanaKunciManual(S.D, a, [ym], false, waktuKini()); R.ubah.push(...M.R.ubah); R.tambah.push(...M.R.tambah); R.hapusBaris.push(...M.R.hapusBaris); } });
    if (!R.ubah.length && !R.hapusBaris.length && !R.tambah.length) return;
    const lab = L.map(([a, ym]) => a + ' ' + MZ.ymLabel(ym, 1)).join(', ');
    if (!await tanya('Buka kunci ' + lab + '?', 'Transaksi bulan ini bisa diubah lagi. Kunci kembali dari tabel Akun (ikon gembok) setelah selesai.', 'Buka kunci')) return;
    await tulis(R, 'Buka kunci ' + lab);
  },
  async kunciDok(el) {
    const d = X.docs.find((x) => x.id === el.dataset.v); if (!d) return;
    const kunci = d.status !== 'dikunci', K = KV.rencanaKunci(S.D, d.id, kunci, waktuKini());
    if (K.alasan.length) return pesan(K.alasan.join(' '), true);
    const isi = kunci ? 'Selama terkunci, koran ' + d.akun + ' ' + MZ.ymLabel(d.rekon, 1) + ' tidak bisa ditimpa atau dihapus' + ' (transaksinya juga tidak bisa dibuat atau dikosongkan). Akun lain & pindah yang menunggu sisi lawan tidak terpengaruh.' : 'Koran ini bisa ditimpa/dihapus lagi.';
    if (await tanya(kunci ? 'Kunci ' + d.akun + ' ' + MZ.ymLabel(d.rekon, 1) : 'Buka kunci ' + d.akun + ' ' + MZ.ymLabel(d.rekon, 1), isi, kunci ? 'Kunci' : 'Buka kunci')) await tulis(K.R, (kunci ? 'Kunci ' : 'Buka kunci ') + d.id);
  }
};
/* sesudah kata sandi benar: isi perangkat (sesi Google, gambar, salinan data, antrean, draf) */
async function bukaIsi() {
    S.mask = S.cfg.samar !== false;
    try { G.pakai(await SEC.ambil('tok')); } catch (e) {}
    try { S.logo = (await SEC.ambil('logo')) || {}; } catch (e) { S.logo = {}; }
    try { S.gbr = await SEC.ambil('gbr'); } catch (e) { S.gbr = null; } GB.t = 0; await pindahLogoLama();
    let snap = await SEC.ambil('snap'); if (snap && snap.ss && snap.ss !== S.cfg.ssId) snap = null;   // salinan milik spreadsheet sebelumnya
    if (snap) { S.raw = snap.raw; S.waktu = snap.waktu; S.meta = { title: snap.title, sheets: snap.sheets };
      // mode coba tidak boleh menghalangi membuka aplikasi: bila gagal dihitung, dibuka dengan bulan mulai tanggal 25
      try { hitung(); } catch (e) { console.error(e); const g = S.cfg.awalGaji; if (g) S.cfg = Object.assign({}, S.cfg, { awalGaji: false });
        try { if (!g) throw e; hitung(); } catch (e2) { S.raw = null; S.D = null; setTimeout(() => pesan('Salinan data di perangkat ini gagal dibuka (' + e2.message + '). Tekan Sinkron untuk membaca ulang.', true), 400); }   // antrean tetap dimuat di bawah
        if (S.D) setTimeout(() => pesan('Mode "saat gaji masuk" gagal dihitung, jadi dimatikan dulu.', true), 400); } }
    try { ANTRI.L = (await SEC.ambil('antri')) || []; } catch (e) { ANTRI.L = []; }
    try { S.kvc = (await SEC.ambil('kvc')) || null; } catch (e) { S.kvc = null; } try { S.rin = (await SEC.ambil('rin')) || null; } catch (e) { S.rin = null; } try { S.rvD = (await SEC.ambil('rvd')) || {}; } catch (e) { S.rvD = {}; } try { const c = await SEC.ambil('susunCad'); S.susunCad = c ? { waktu: c.waktu } : null; } catch (e) { S.susunCad = null; }
    G.siapkan();
    S.busy = ''; S.scr = !S.cfg.ssId ? 'siap' : (G.aktif() || snap) ? 'app' : 'login'; mulaiTimer();
    if (S.scr === 'app') { if (G.aktif()) { if (ANTRI.L.length) kirimAntri(); else setTimeout(() => sinkron({ diam: true }).catch(() => {}), 50); } else S.perluMasuk = true; }
}
const F = {
  sandiPdf(fd) { const t = S.sandiPdf; S.sandiPdf = null; if (t) t.res(String(fd.get('pw') || '')); },
  async buatpin(fd) {
    const p1 = String(fd.get('p1') || ''), p2 = String(fd.get('p2') || ''), e = cekSandi(p1);
    if (e) return (S.err = e); if (p1 !== p2) return (S.err = 'Kata sandi tidak sama.');
    S.busy = 'Mengamankan…'; render();
    await SEC.buatPin(p1, { kunciMenit: 10, samar: true }); S.cfg = { kunciMenit: 10, samar: true }; S.err = ''; S.busy = ''; S.scr = 'siap';
  },
  async pin(fd) {
    S.busy = 'Membuka…'; S.err = ''; render();
    try { S.cfg = await SEC.buka(String(fd.get('p1') || '')); } catch (e) { S.busy = ''; return (S.err = 'Kata sandi salah. Cek juga isian otomatis browser: sandinya mungkin dari alamat lain.'); }
    try { await bukaIsi(); } catch (e) { console.error(e); pesan('Sebagian data di perangkat ini gagal dibuka: ' + e.message, true); S.scr = S.cfg.ssId ? 'app' : 'siap'; } finally { S.busy = ''; }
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
      S.cfg = Object.assign({}, S.cfg, { ssId: id, email: em }); await SEC.simpanCfg(S.cfg);
      S.scr = 'app'; S.err = ''; await sinkron(); mulaiTimer();
    } catch (e) { S.err = e.message; } finally { S.busy = ''; }
  },
  async akun(fd) {
    const D = S.D, a = S.form.nama ? D.akunBy[S.form.nama] : null, t = (k) => String(fd.get(k) || '').trim(), nama = a && fd.get('nama') == null ? a.nama : t('nama');
    const sen = (k) => (t(k) === '' ? null : NOM.sen(t(k)));
    const saldo = sen('saldo') || 0, min = sen('min') || 0, lim = sen('limit'), sem = sen('sem'), tglSem = t('tglSem');
    if (!nama) return pesan('Isi nama akun.', true);
    if ([saldo, min, lim, sem].some((v) => v != null && !isFinite(v))) return pesan('Ada nominal yang tidak terbaca.', true);
    if ((sem != null) !== !!tglSem) return pesan('Saldo sementara perlu nominal dan tanggalnya sekaligus (kosongkan keduanya untuk menghapus).', true);
    if ((!a || a.nama !== nama) && D.akunBy[nama]) return pesan('Nama akun sudah dipakai.', true);
    const kartu = MZ.tipeAkun(t('tipe')) === 'kartu';
    const vals = { Akun: nama, Tipe: t('tipe'), Aktif: !!fd.get('aktif'), Urutan: +t('urutan') || D.akun.length + 1, 'Saldo Awal': saldo / 100, 'Saldo Minimum': min / 100, 'Tanggal Saldo Awal': t('tgl'), 'Saldo Sementara': sem == null ? '' : sem / 100, 'Tgl Saldo Sementara': tglSem, Limit: kartu && lim != null ? lim / 100 : '', 'Nomor Terkait': t('nomor') };
    const pk = t('koran') || (a && a.koranTeks) || '', bw = KVM.koranBawaan(t('tipe'), nama) ? 'Ya' : 'Tidak';   // kolom Pakai Koran dibuat hanya bila pilihannya beda dengan bawaan tipenya
    if (D.T.Akun.col['Pakai Koran'] != null) vals['Pakai Koran'] = pk; else if (pk && pk !== bw) { await pastikanLogin(); S.busy = 'Menambah kolom Pakai Koran di sheet Akun…'; render(); try { await G.tambahKolom(S.cfg.ssId, 'Akun', 'Pakai Koran'); } finally { S.busy = ''; }
      const tk = (V) => (V && V[0] ? [V[0].concat('Pakai Koran')].concat(V.slice(1)) : V), F0 = S.raw.formulas || {}; S.raw = { values: Object.assign({}, S.raw.values, { Akun: tk(S.raw.values.Akun) }), formulas: Object.assign({}, F0, F0.Akun ? { Akun: tk(F0.Akun) } : {}) }; hitung(); vals['Pakai Koran'] = pk; }
    let R;
    if (a) { const lama = { Akun: a.nama, Tipe: a.tipe, Aktif: a.aktif !== false, Urutan: a.urutan, 'Saldo Awal': (a.saldoAwal || 0) / 100, 'Saldo Minimum': (a.saldoMin || 0) / 100, 'Tanggal Saldo Awal': a.tglAwal || '', 'Saldo Sementara': a.sem == null ? '' : a.sem / 100, 'Tgl Saldo Sementara': a.tglSem || '', Limit: a.limit == null ? '' : a.limit / 100, 'Nomor Terkait': a.nomorTeks || '', 'Pakai Koran': a.koranTeks || '' };
      R = { ubah: Object.keys(vals).filter((k) => String(vals[k]) !== String(lama[k])).map((k) => ({ sheet: 'Akun', row: a._r, kolom: k, lama: lama[k], baru: vals[k] })), tambah: [], hapusBaris: [] }; }
    else R = { ubah: [], tambah: [{ sheet: 'Akun', alasan: 'akun baru', values: vals }], hapusBaris: [] };
    if (!R.ubah.length && !R.tambah.length) { S.form = null; return pesan('Tidak ada perubahan di sheet Akun' + '.'); }
    if (await tulis(R, 'Akun ' + nama + ' disimpan')) S.form = null;
  }
};
function inputFilter(el) {
  const k = el.dataset.i;
  if (k === 'fcari') { S.f.cari = el.value; cariNanti(); return true; }
  if (k === 'fakun') { S.f.akun = el.value; S.anim.data = true; render(); return true; }
  return false;
}
/* logo: buang tepi putih/transparan di sekeliling, jadikan persegi, kecilkan bertahap (halus), 192 px (cukup untuk 56 px di layar retina) */
function logoHalus(img) {
  const c0 = document.createElement('canvas'); c0.width = img.naturalWidth || img.width; c0.height = img.naturalHeight || img.height;
  const g0 = c0.getContext('2d', { willReadFrequently: true }); g0.drawImage(img, 0, 0);
  const W = c0.width, Hh = c0.height, px = g0.getImageData(0, 0, W, Hh).data, polos = (x, y) => { const i = (y * W + x) * 4; return px[i + 3] < 16 || (px[i] > 238 && px[i + 1] > 238 && px[i + 2] > 238); };
  let t = 0, b = Hh - 1, l = 0, r = W - 1; const baris = (y) => { for (let x = l; x <= r; x++) if (!polos(x, y)) return false; return true; }, kolom = (x) => { for (let y = t; y <= b; y++) if (!polos(x, y)) return false; return true; };
  while (t < b && baris(t)) t++; while (b > t && baris(b)) b--; while (l < r && kolom(l)) l++; while (r > l && kolom(r)) r--;
  const w = r - l + 1, h = b - t + 1, sisi = Math.max(w, h); let src = document.createElement('canvas'); src.width = src.height = sisi;
  src.getContext('2d').drawImage(c0, l, t, w, h, (sisi - w) / 2, (sisi - h) / 2, w, h);
  let z = sisi; while (z / 2 >= 192) { const c = document.createElement('canvas'); c.width = c.height = Math.round(z / 2); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, c.width, c.height); src = c; z = c.width; }
  const c = document.createElement('canvas'), Z = Math.min(192, z); c.width = c.height = Z; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, Z, Z); return c.toDataURL('image/png');
}
function kecilkanLogo(file) {
  return new Promise((res, rej) => { const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => { URL.revokeObjectURL(u); res(logoHalus(img)); };
    img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bukan gambar')); }; img.src = u; });
}
function inputImpor(el) {
  if (el.dataset.i === 'akunTipe' && S.form) { S.form.tipe = el.value; const r = document.querySelector('.kv-limit'); if (r) r.hidden = MZ.tipeAkun(el.value) !== 'kartu'; const k = document.querySelector('[name=koran]'); if (k && !k.disabled) k.value = KVM.koranBawaan(el.value, S.form.nama || '') ? 'Ya' : 'Tidak'; return; }
  const I = S.imp, k = el.dataset.i; if (!I) return;
  if (k === 'docAkun') { I.docs[+el.dataset.n].akun = el.value; susunImpor(); }
  else if (k === 'docBulan') { const d = I.docs[+el.dataset.n]; d.bulan = el.value; d._bulanManual = true; susunImpor(); }
  else if (k === 'docSaldo') { const d = I.docs[+el.dataset.n], v = el.value.trim(); d[el.dataset.k] = v === '' ? null : NOM.sen(v) / 100; d._manual = true; susunImpor(); }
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
  Object.assign(S, { scr: 'pin', cfg: null, raw: null, meta: null, D: null, imp: null, view: 'beranda', hist: [], lKoran: null, notif: false, form: null, trx: null, kvc: null, rin: null, bkC: null, kq: null, rvD: null, susunCad: null, impTab: '', pk: null, statB: null, logo: {}, gbr: null, err: '', tU: null, catat: null, tf: null, tSel: null, tM: null, tDim: null, tNav: null, bkL: null, ag: null, intip: null, agL: null, agE: null }); lupaBukti();
}
function terapkanTema() {
  const m = lsAmbil('mzu.mode', 'gelap'), g = m === 'gelap' || (m === 'sistem' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', g); document.documentElement.dataset.theme = g ? 'dark' : 'light';
}
/* ===== PENGATUR · satu tempat untuk isian, Enter, Esc, dan klik di luar (Rapikan 21 Des) =====
   Isian memakai data-i. Fitur TIDAK memasang document.addEventListener sendiri: cukup menulis fungsi inputX(el, ketik)
   lalu mendaftarkannya di sini (urutan = siapa yang ditanya dulu), atau menambah baris di ENTER / LAPIS. */
const PENGATUR = {
  tekan: false, tunda: false,
  GULIR: [],   // dipanggil saat halaman digulir (pasif): mis. jendela "Tampilkan semua" di Transaksi
  // input (ketik = true) dan change (ketik = false) di #app
  isian(el, ketik) {
    const k = el.dataset && el.dataset.i;
    if (ketik && el.classList && el.classList.contains('kvt-nom')) NOM.ketik(el);   // titik ribuan & kalkulator dulu, baru nilainya dibaca
    if (!k || (!ketik && k === 'pkCari')) return;
    if (inputQ(el) || inputT(el, ketik) || inputA(el, ketik) || inputL(el, ketik) || inputN(el, ketik) || inputO(el, ketik) || kkInput(el, ketik)) return;
    if (ketik) { if (k === 'hCepat') inputH(el); else if (k === 'fcari') inputFilter(el); else if (k === 'pkCari' || k === 'pkBaru') inputB(el, true); return; }
    if (k === 'aTrAksi') { aG().trAksi = el.value; render(); return; }
    if (inputX(el)) return;
    if (k === 'kvcPeta') { kvcPeta(el).then(render); return; }
    if (!inputRv(el, false) && !inputB(el, false) && !inputFilter(el)) inputImpor(el);
  },
  // Enter pada isian tertentu (data-i → aksi). Hasil janji = digambar ulang sesudah selesai.
  ENTER: {
    cCepat: () => A.cCepat(),
    hCepat: () => A.hCepat(),
    aE: (el) => { if (!S.agE) return false; inputA(el, true); return A.aSelOk(); },
    pkObjBaru: () => S.pk ? A.pkObj({ dataset: {} }) : false,
    pkBaru: () => S.pk ? A.pkBaruSimpan() : false,
    pkCari: (el) => { if (!S.pk) return false; S.pk.q = el.value; render(); if (!S.pk.pertama) return false; terapkanPilih(S.pk.key, S.pk.n, S.pk.pertama); S.pk = null; },
  },
  enter(ev) {
    const el = ev.target; if (!el || !el.dataset) return;
    if (el.classList.contains('kvt-nom')) NOM.selesai(el);
    const f = PENGATUR.ENTER[el.dataset.i]; if (!f) return;
    const r = f(el); if (r === false) return; ev.preventDefault();
    if (r && typeof r.then === 'function') r.then(render); else render();
  },
  // lapisan kecil yang tertutup oleh klik di luar dan Esc (dari yang paling atas)
  LAPIS: [
    { buka: () => S.pk, di: '.pkpop,[data-a=pkBuka]', tutup: () => { S.pk = null; } },
    { buka: () => S.agE, di: '.kvg-pop,.kvg-s.bisa', tutup: () => { S.agE = null; } },
    { buka: () => S.perPop, di: '.kv4-perw', tutup: () => { S.perPop = false; } },
    { buka: () => S.xMenu, di: '.kvx-mw', tutup: () => { S.xMenu = false; } },
    { buka: () => S.hBantu, di: '.kvh-bantuk,.kvh-bantu', tutup: () => { S.hBantu = false; } },
    { buka: () => S.tGrupPop, di: '.kvt-grw', tutup: () => { S.tGrupPop = false; } },
    { buka: () => S.tDim, di: '.kvt-sw,.kvn-chip', tutup: () => { S.tDim = null; }, escRantai: true },
  ],
  luar(ev) { let n = 0; PENGATUR.LAPIS.forEach((l) => { if (l.buka() && !ev.target.closest(l.di)) { l.tutup(); n++; } }); if (n) render(); },
  // Esc: lapisan kecil dulu, lalu laci/dialog dari yang paling atas
  esc(ev) {
    const l = PENGATUR.LAPIS.find((x) => !x.escRantai && x.buka()); if (l) { ev.stopPropagation(); l.tutup(); render(); return; }
    if (S.tanya) return;
    if (S.dokLagi) S.dokLagi = false; else if (S.intip && !S.notif && !S.catat && (!S.tU || S.intip.atas)) S.intip = null; else if (S.notif) A.notifTutup(); else if (S.bkL) S.bkL = null; else if (S.tDim) S.tDim = null; else if (S.catat) { A.cTutup().then(render); return; } else if (S.tU) { A.tTutup().then(render); return; } else if (S.rU != null) S.rU = null; else if (S.agL) { A.aTutup().then(render); return; } else if (S.lL) { A.lTutup().then(render); return; } else if (S.xL) { S.xL = null; render(); return; } else if (S.kvc && S.kvc.cari) S.kvc.cari = null; else if (S.form) S.form = null; else if (S.lKoran) S.lKoran = null; else return; render();
  },
};
/* gambar ulang setelah isian selesai — ditunda sampai klik yang sedang berlangsung selesai, supaya tombol yang diklik tidak terganti di tengah klik;
   tanggal: menunggu kotaknya ditinggalkan (tiap angka yang diketik sudah memicu "change") */
function gambarNanti() { if (PENGATUR.tekan) { PENGATUR.tunda = true; return; } setTimeout(() => { if (S.scr === 'app') render(); }, 0); }
function pasang() {
  const app = $('#app');
  app.addEventListener('click', async (ev) => {
    const el = ev.target.closest('[data-a]'); if (!el || el.disabled) return; const pop = ev.target.closest('.kvg-pop'); if (pop && !pop.contains(el)) return;
    if (el.tagName === 'A') ev.preventDefault();
    const fn = A[el.dataset.a]; if (!fn) return;
    await fn(el, ev); render();
  });
  app.addEventListener('submit', async (ev) => { ev.preventDefault(); const form = ev.target, fn = F[form.dataset.f]; if (!fn) return; await fn(new FormData(form), form); render(); });
  app.addEventListener('change', (ev) => PENGATUR.isian(ev.target, false));
  app.addEventListener('input', (ev) => PENGATUR.isian(ev.target, true));
  document.addEventListener('keydown', (ev) => { if (S.scr === 'app') mulaiTimer(); if (ev.key === 'Escape') PENGATUR.esc(ev); else if (ev.key === 'Enter') PENGATUR.enter(ev); }, true);
  document.addEventListener('click', (ev) => { if (S.scr === 'app') mulaiTimer(); PENGATUR.luar(ev); });
  document.addEventListener('focusin', (ev) => { if (ev.target.classList && ev.target.classList.contains('kvt-nom')) NOM.tip(ev.target); }, true);
  document.addEventListener('focusout', (ev) => { const el = ev.target; if (el.classList && el.classList.contains('kvt-nom')) NOM.selesai(el); if (inputT.tgl && el.type === 'date' && el.isConnected) { inputT.tgl = false; gambarNanti(); } }, true);
  document.addEventListener('pointerdown', () => { PENGATUR.tekan = true; }, true);
  ['pointerup', 'pointercancel'].forEach((e) => document.addEventListener(e, () => setTimeout(() => { PENGATUR.tekan = false; if (PENGATUR.tunda) { PENGATUR.tunda = false; render(); } }, 40), true));
  window.addEventListener('touchstart', () => { keAtas.n = (keAtas.n || 0) + 1; }, { passive: true });   // pengguna menyentuh lagi: jangan ditarik ke atas
  window.addEventListener('scroll', () => PENGATUR.GULIR.forEach((f) => f()), { passive: true });
  window.addEventListener('pagehide', () => { if (simpanSnap.t) { clearTimeout(simpanSnap.t); simpanSnapNow(); } });
}
function boot() { terapkanTema(); pasang(); S.scr = SEC.adaPin() ? 'pin' : 'buatpin'; render(); }
