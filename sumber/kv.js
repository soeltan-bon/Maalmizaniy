/* ===== KV · Konversi-A (uji; dipakai juga oleh Konversi-B) — logika murni, tanpa DOM/jaringan; bisa diuji di Node =====
   - status koran per akun-bulan (lengkap / belum / dikunci) — kunci per akun-bulan, bukan per bulan
   - baris koran per dokumen + saldo berjalan (lihat ulang setelah simpan)
   - rencana hapus impor (hanya dokumen terakhir di rantai akun; yang lain lewat "timpa")
   - pindah antar-koran: tersimpan 2 baris, ditampilkan 1 baris; sisi yang belum ada korannya = "menunggu" */
const KV = {};
KV.HARI_PINDAH = ATURAN.HARI_PINDAH; KV.HARI_PINDAH_KARTU = ATURAN.HARI_PINDAH_KARTU;   // pasangan pindah: tanggal sama atau selisih paling banyak 2 hari KERJA (bank & kartu)
/* jarak hari kerja antara dua tanggal: Sabtu, Minggu, dan libur nasional bertanggal tetap tidak dihitung
   (transfer Kamis 24 Des yang baru masuk kartu Senin 28 Des = 1 hari kerja). Libur yang tanggalnya berubah (Lebaran dll.) belum masuk. */
KV.LIBUR = ATURAN.LIBUR;
KV.jarak = function (a, b) { if (!a || !b) return 99; if (a > b) [a, b] = [b, a]; if (a === b) return 0;
  let n = 0; const d = new Date(a + 'T00:00:00Z'), z = new Date(b + 'T00:00:00Z');
  for (let i = 0; i < 40 && d < z; i++) { d.setUTCDate(d.getUTCDate() + 1); const w = d.getUTCDay(), md = d.toISOString().slice(5, 10); if (w !== 0 && w !== 6 && !KV.LIBUR.includes(md)) n++; }
  return d < z ? 99 : n; };
KV.HARI_CARI = ATURAN.HARI_CARI;   // cari pasangan sendiri (manual): sampai 7 hari kalender
KV.bolehBiaya = (keluar, masuk) => keluar > masuk && keluar - masuk <= Math.max(ATURAN.BIAYA_OTOMATIS.min, Math.min(ATURAN.BIAYA_OTOMATIS.maks, masuk * ATURAN.BIAYA_OTOMATIS.persen));   // sen; sama dengan fee() v8.6

/* catatan bank untuk DITAMPILKAN: Huruf Besar Di Awal Kata, seragam untuk semua bank. Data aslinya tidak diubah (pencocokan, kata kunci, dan sheet tetap memakai teks asli).
   Singkatan tetap kapital; kode berangka dan kata yang memang campuran (GoPay) dibiarkan */
KV.SINGKAT = new Set('BCA BRI BNI BSI BTN DBS UOB OCBC HSBC BTPN CIMB BPD ATM EDC QR QRIS OVO DANA GPY KK CC VA PT CV TBK UD RS SD SMP SMA TK SPP PLN PDAM BPJS PBB PKB STNK NPWP KTP ID IDR USD SGD TGL DB CR DR BI FAST RTGS SKN FT INTL POS SPBU MRT LRT KRL KAI JKT BDG SBY TV HP AC IT TRX REF NO SMS WA BIZ'.split(' '));
KV.KECIL = new Set(['BIZ', 'NO', 'DANA', 'REF', 'FAST', 'TRX']);
KV._rapi = new Map();
KV.rapi = function (s) {
  s = String(s || ''); const m = KV._rapi.get(s); if (m != null) return m;
  const r = s.replace(/\s+/g, ' ').trim().replace(/[A-Za-z\u00C0-\u024F\d]+(?:['’][A-Za-z]+)?/g, (w) => { if (/\d/.test(w)) return w; const U = w.toUpperCase();
    if (KV.SINGKAT.has(U) && !KV.KECIL.has(U)) return U; return w === U || w === w.toLowerCase() ? U[0] + w.slice(1).toLowerCase() : w; });
  if (KV._rapi.size > 20000) KV._rapi.clear(); KV._rapi.set(s, r); return r;
};

/* ---------- bulan anggaran: tanggal 25 s.d. 24 ----------
   "Desember 2026" = 25 Nov – 24 Des 2026. Disimpan di kolom "Bulan Transaksi" (dipakai Anggaran, Tagihan, Transaksi).
   Tanggal & Bulan Rekon tidak terpengaruh: saldo, koran, kunci, dan pencocokan tetap ikut kalender bank.
   Nilai yang berbeda dari aturan = pengecualian pengguna ("Untuk bulan"), tidak pernah ditimpa diam-diam. */
KV.AWAL = ATURAN.AWAL_BULAN;
/* aturan tetap 25–24: yang disimpan di spreadsheet, dan yang dipakai tagihan & cicilan */
KV.ymTetap = (tgl) => (tgl ? MZ.ymAdd(MZ.ymOfTgl(tgl), +tgl.slice(8, 10) >= KV.AWAL ? 1 : 0) : '');
KV.GAJI = null;   // mode coba "ikut gaji": { ym: tanggal mulai }. null = tanggal 25
KV.mulai = (ym) => (KV.GAJI && KV.GAJI[ym]) || KV.rentangTetap(ym)[0];
KV.ymAng = function (tgl) { const a = KV.ymTetap(tgl); if (!a || !KV.GAJI) return a; return tgl >= KV.mulai(MZ.ymAdd(a, 1)) ? MZ.ymAdd(a, 1) : tgl < KV.mulai(a) ? MZ.ymAdd(a, -1) : a; };
KV.rentang = (ym) => (KV.GAJI ? [KV.mulai(ym), new Date(Date.parse(KV.mulai(MZ.ymAdd(ym, 1)) + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10)] : KV.rentangTetap(ym));
KV.rentangTetap = (ym) => { const l = MZ.ymAdd(ym, -1), t = (m, h) => m.slice(0, 4) + '-' + m.slice(4) + '-' + String(h).padStart(2, '0'); return [t(l, KV.AWAL), t(ym, KV.AWAL - 1)]; };
KV.rentangLabel = (ym) => KV.rentang(ym).map((t) => MZ.tglLabel(t).replace(/ \d{4}$/, '')).join('–');
/* tanggal transaksi berubah → bulan anggaran ikut aturan, kecuali sudah dikecualikan pengguna */
KV.blnBaru = (t, tgl) => (t.bln === KV.ymAng(t.tgl) ? KV.ymAng(tgl) : t.bln);
/* data lama yang masih memakai bulan kalender: tgl 25–akhir bulan, Bulan Transaksi = bulan kalendernya.
   Dinilai per bulan kalender: kalau sebagian besar baris di bulan itu sudah ikut aturan, sisanya dianggap pengecualian yang disengaja */
KV.belumPeriode = function (D) {
  const per = {}; D.trx.forEach((t) => { if (!t.tgl || +t.tgl.slice(8, 10) < KV.AWAL) return; const m = MZ.ymOfTgl(t.tgl), o = per[m] = per[m] || { kal: [], n: 0 }; o.n++; if ((t.blnS || t.bln) === m) o.kal.push(t); });
  const tot = Object.values(per).reduce((s, o) => s + o.n, 0), kal = Object.values(per).reduce((s, o) => s + o.kal.length, 0);
  return Object.keys(per).sort().filter((m) => per[m].kal.length > per[m].n / 2 && (per[m].n >= 3 || kal > tot / 2)).map((m) => ({ ym: m, L: per[m].kal }));
};
KV.rencanaPeriode = function (D) {
  const G = KV.belumPeriode(D), R = { ubah: [], tambah: [], hapusBaris: [] };
  G.forEach((o) => o.L.forEach((t) => R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Bulan Transaksi', lama: t.blnS || t.bln, baru: KV.ymTetap(t.tgl), alasan: 'bulan anggaran 25–24' })));
  return { R, G, n: R.ubah.length };
};
/* ---------- mode coba: bulan mulai saat gaji masuk ----------
   Hanya cara membaca: kolom Bulan Transaksi di spreadsheet tetap 25–24, jadi mematikan mode ini mengembalikan semuanya.
   Sejak 1 Jan 2027 SEMUA transaksi ikut (juga tagihan, cicilan, pindah): dulu tagihan yang dibayar di hari gaji tertinggal di bulan sebelumnya.
   Tagihan yang karena itu jatuh dua kali di satu bulan diusulkan pindah oleh KVA.salahBulan.
   Bulan yang dipilih pengguna sama dengan aturan 25–24 ditandai di kolom opsional "Bulan Dipilih" (Ya), supaya tidak dianggap otomatis. */
KV.K_PILIH = 'Bulan Dipilih';
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Transaksi.includes(KV.K_PILIH)) { MZ.SCHEMA.Transaksi.push(KV.K_PILIH); (MZ.KOLOM_OPSIONAL.Transaksi = MZ.KOLOM_OPSIONAL.Transaksi || []).push(KV.K_PILIH); }
KV.RE_GAJI = /\bgaji\b|\bsalary\b|\bpayroll\b/i;
/* gaji pembuka bulan ym = pemasukan gaji TERBESAR dalam ±7 hari dari tanggal 25 → { ym: { tgl, jml, subj } } */
KV.gaji = function (D) {
  const o = {}; D.trx.forEach((t) => { if (t.pos !== 'Masuk' || t.pindah || !t.tgl || !KV.RE_GAJI.test((D.angBy[t.angId] || t).subj || '')) return;
    const a = KV.ymTetap(t.tgl); [a, MZ.ymAdd(a, 1)].forEach((ym) => { if (Math.abs(MZ.hariSelisih(KV.rentangTetap(ym)[0], t.tgl)) > ATURAN.HARI_GAJI) return; const x = o[ym]; if (!x || t.bersih > x.jml || (t.bersih === x.jml && t.tgl < x.tgl)) o[ym] = { tgl: t.tgl, jml: t.bersih, subj: (D.angBy[t.angId] || t).subj }; }); });
  return o;
};
KV.petaGaji = (D) => Object.fromEntries(Object.entries(KV.gaji(D)).map(([k, v]) => [k, v.tgl]));
KV.idTetap = (D) => D._idTetap || (D._idTetap = new Set(D.ang.filter((a) => MZ.jenisAng(a) === 'tagihan').map((a) => a.id).concat(D.paket.filter((p) => p.aktif).flatMap((p) => p.komp.map((c) => c.angId)))));
KV.harian = (D, angId, pinj) => !pinj && !KV.idTetap(D).has(angId);   // belanja di luar tagihan & cicilan (hanya untuk perbandingan)
/* bulan yang dipilih sendiri ("Untuk bulan") tidak disentuh */
KV.terapGaji = function (D) { if (KV.GAJI) D.trx.forEach((t) => { if (t.blnS == null) t.blnS = t.bln; if (!t.blnPilih && t.blnS === KV.ymTetap(t.tgl)) t.bln = KV.ymAng(t.tgl); }); return D; };
KV.bacaPilih = function (D) { const T = D.T.Transaksi, by = {}; if (T.col[KV.K_PILIH] == null) return D; D.trx.forEach((t) => { by[t._r] = t; }); T.rows.forEach((r) => { if (by[r._r]) by[r._r].blnPilih = !!MZ.str(T, r, KV.K_PILIH); }); return D; };
{ const asli = MZ.bangun; MZ.bangun = (raw) => KV.terapGaji(KV.bacaPilih(asli(raw))); }
/* sebelum ditulis: bulan otomatis menurut gaji dikembalikan ke 25–24; bulan yang dipilih sendiri tetap, ditandai bila sama dengan aturan 25–24 */
KV.simpanTetap = function (D, R) {
  if (!KV.GAJI) return; const K = 'Bulan Transaksi', P = KV.K_PILIH, byR = {}, U = {}; D.trx.forEach((t) => { byR[t._r] = t; });
  const isi = (v, tgl) => { const b = String(v || ''), a = KV.ymTetap(tgl), g = KV.ymAng(tgl); return !b || !a || a === g ? { v } : b === g ? { v: a } : { v, pilih: b === a }; };
  R.tambah.forEach((x) => { const v = x.values; if (x.sheet !== 'Transaksi' || x.alasan === 'pulihkan' || x._bln) return; const o = isi(v[K], MZ.tgl(v.Tanggal) || v.Tanggal); v[K] = o.v; if (o.pilih) v[P] = 'Ya'; x._bln = 1; });
  R.ubah.forEach((u) => { if (u.sheet === 'Transaksi' && u.alasan !== 'pulihkan' && byR[u.row]) (U[u.row] = U[u.row] || {})[u.kolom] = u; });
  Object.keys(U).forEach((r) => { const t = byR[r], u = U[r], s = t.blnS || t.bln, tgl = u.Tanggal ? MZ.tgl(u.Tanggal.baru) || u.Tanggal.baru : t.tgl;
    if (u[K]) { if (u[K]._bln) return; u[K]._bln = 1; u[K].lama = s; if (/25–24/.test(u[K].alasan || '')) return; const o = isi(u[K].baru, tgl); u[K].baru = o.v;
      if (!!o.pilih !== !!t.blnPilih) R.ubah.push({ sheet: 'Transaksi', row: +r, kolom: P, lama: t.blnPilih ? 'Ya' : '', baru: o.pilih ? 'Ya' : '', alasan: 'bulan dipilih sendiri' }); }
    else if (u.Tanggal && !t.blnPilih && s === KV.ymTetap(t.tgl) && KV.ymTetap(tgl) !== s) R.ubah.push({ sheet: 'Transaksi', row: +r, kolom: K, lama: s, baru: KV.ymTetap(tgl), alasan: 'ikut tanggal', _bln: 1 }); });
};
/* perbandingan per bulan: 25–24 vs ikut gaji → [{ ym, gaji, mulai, hari, n (transaksi pindah bulan), lama, baru (pengeluaran harian) }] */
KV.bandingGaji = function (D, yms) {
  const P = KV.gaji(D), G0 = KV.GAJI, o = {}; KV.GAJI = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.tgl]));
  try {
    yms.forEach((ym) => { const [a, b] = KV.rentang(ym); o[ym] = { ym, gaji: P[ym] || null, mulai: a, akhir: b, hari: MZ.hariSelisih(a, b) + 1, n: 0, lama: 0, baru: 0 }; });
    D.trx.forEach((t) => { if (t.pindah || !t.tgl) return; const s = t.blnS || t.bln, g = !t.blnPilih && s === KV.ymTetap(t.tgl) ? KV.ymAng(t.tgl) : s, an = D.angBy[t.angId], harian = t.pos === 'Keluar' && an && MZ.jenisAng(an) !== 'diluar' && KV.harian(D, t.angId, t.idPinjaman);
      if (g !== s) { if (o[g]) o[g].n++; if (o[s]) o[s].n++; } if (harian) { if (o[s]) o[s].lama += t.bersih; if (o[g]) o[g].baru += t.bersih; } });
  } finally { KV.GAJI = G0; }
  return yms.map((m) => o[m]);
};

/* ringkasan per dokumen: hitungan dari baris Konversi + baris Dokumen yang tersimpan */
KV.tanpaSaldo = (pola) => /gopay/i.test(pola || '');
KV.dokumen = function (D) {
  const hit = MZ.ringkasDokumen(D);
  return hit.map((d) => {
    const s = D.dokBy[d.id] || null, a = D.akunBy[d.akun];
    // koran tanpa saldo (riwayat GoPay): PDF-nya tidak punya saldo berjalan, saldo di sini hanya sambungan dari bulan sebelumnya — yang diperiksa cukup jumlah barisnya
    const tanpaSaldo = KV.tanpaSaldo(d.pola || (s && s.pola));
    const cocok = !!s && (s.baris || 0) === d.baris && (tanpaSaldo || (s.saldoAkhir != null && s.saldoAkhir === d.saldoAkhir));
    const tertaut = D.trx.filter((t) => t.kvId && t.kvId.indexOf(d.id + '-') === 0).length;
    const status = !s ? 'tanpa-dok' : s.dikunci ? 'dikunci' : !cocok ? 'selisih' : /terverifikasi/i.test(s.status || '') ? 'lengkap' : 'belum-verif';
    return Object.assign({}, d, { simpan: s, cocok, tertaut, status, tanpaSaldo, jenis: a ? a.jenis : '' });
  });
};
/* baris koran kembar antar dokumen: akun, tanggal, nominal & catatan bank sama, tetapi di dua file koran berbeda
   (periode dua file tumpang tindih, atau satu periode diimpor dua kali dengan id berbeda) → saldo berantai & pasangan pindah kacau */
KV.kembar = function (D) {
  if (D._kembar) return D._kembar;
  const by = {}, pr = {}, nDok = {}; D.konv.forEach((k) => { nDok[k.doc] = (nDok[k.doc] || 0) + 1; });
  // pasangkan salinan per dokumen (baris kembar di dokumen yang sama — mis. dua transfer identik sehari — bukan kembar)
  const pasang = (g) => Object.values(g).forEach((L) => { L = L.filter((k) => !by[k.id]); const docs = [...new Set(L.map((k) => k.doc))]; if (docs.length < 2) return;
    const per = {}; L.forEach((k) => (per[k.doc] = per[k.doc] || []).push(k)); const [d0, ...lain] = docs.sort();
    lain.forEach((d1) => { const A = per[d0].filter((k) => !by[k.id]), B = per[d1].filter((k) => !by[k.id]), n = Math.min(A.length, B.length); for (let i = 0; i < n; i++) { by[A[i].id] = B[i]; by[B[i].id] = A[i]; }
      if (!n) return; const o = pr[d0 + '|' + d1] = pr[d0 + '|' + d1] || { a: d0, b: d1, n: 0, akun: L[0].akun }; o.n += n; }); });
  // 1. persis sama (catatan bank sama)
  const g1 = {}; D.konv.forEach((k) => { (g1[KV.kunciBaris(k.akun + '|' + k.tgl, k.debet, k.kredit, k.cb)] = g1[KV.kunciBaris(k.akun + '|' + k.tgl, k.debet, k.kredit, k.cb)] || []).push(k); }); pasang(g1);
  // 2. format file berbeda (CSV unduhan vs PDF koran): catatan banknya ditulis lain → cukup tanggal & nominal, asal tanggalnya di dalam periode kedua file
  const g2 = {}; D.konv.forEach((k) => { if (by[k.id]) return; (g2[[k.akun, k.tgl, k.debet, k.kredit].join('|')] = g2[[k.akun, k.tgl, k.debet, k.kredit].join('|')] || []).push(k); });
  Object.keys(g2).forEach((key) => { const L = g2[key]; if (new Set(L.map((k) => k.doc)).size < 2) return; L.forEach((k, i) => { const m = L.find((x, j) => j !== i && !by[x.id] && !by[k.id] && x.doc !== k.doc && KV.formatBeda(x, k) && KV.dalam(k.tgl, x) && KV.dalam(x.tgl, k)); if (m) { const [a, b] = [k, m].sort((p, q) => p.doc.localeCompare(q.doc)); by[a.id] = b; by[b.id] = a; const o = pr[a.doc + '|' + b.doc] = pr[a.doc + '|' + b.doc] || { a: a.doc, b: b.doc, n: 0, akun: a.akun }; o.n++; } }); });
  const dok = Object.values(pr).map((o) => Object.assign(o, { nA: nDok[o.a], nB: nDok[o.b] }));
  return (D._kembar = { by, dok, n: Object.keys(by).length / 2 });
};
KV.formatBeda = (a, b) => /csv|tabel|excel/i.test((a.pola || '') + ' ' + (a.file || '')) !== /csv|tabel|excel/i.test((b.pola || '') + ' ' + (b.file || ''));
KV.dalam = (tgl, k) => !!(k.mulai && k.akhir && tgl >= k.mulai && tgl <= k.akhir);
/* impor: file koran yang periodenya tumpang tindih dengan koran lain akun itu (mis. unduhan CSV sebagian yang ikut memuat
   baris bulan sebelumnya). Baris yang persis sama (tanggal, nominal, catatan bank) dengan baris koran yang tersimpan:
   - di koran bulan SEBELUMNYA → dilewati; saldo awal file digeser sebesar baris yang dilewati, jadi rantai saldo tetap menyambung
   - di koran bulan SESUDAHNYA (koran resmi datang setelah CSV sebagian tersimpan) → ditolak: hapus impor yang sesudahnya dulu
   Baris kembar di dokumen yang sama (impor ulang / timpa) bukan urusan fungsi ini. */
KV.kunciBaris = (tgl, debet, kredit, cb) => [tgl, debet, kredit, String(cb || '').replace(/\s+/g, ' ').trim().toUpperCase()].join('|');
KV.saringKembar = function (D, doc, akun) {
  const rekon = String(doc.bulan || ''), id = 'KV-' + String(akun || '').replace(/\s+/g, '') + '-' + rekon, info = { lewat: 0, dari: {}, blok: {}, nBlok: 0 };
  if (!akun || !/^\d{6}$/.test(rekon) || !doc.rows) return { doc, info };
  const sisa = {}, longgar = {}, ini = { pola: doc.format || '', file: doc.nama || '' }; D.konv.forEach((k) => { if (k.akun !== akun || k.doc === id) return; const key = KV.kunciBaris(k.tgl, k.debet, k.kredit, k.cb); (sisa[key] = sisa[key] || []).push(k);
    if (KV.formatBeda(k, ini)) { const k2 = [k.tgl, k.debet, k.kredit].join('|'); (longgar[k2] = longgar[k2] || []).push(k); } });
  if (!Object.keys(sisa).length) return { doc, info };
  const pakai = new Set(), ambil = (L) => { const i = (L || []).findIndex((k) => !pakai.has(k.id)); if (i < 0) return null; pakai.add(L[i].id); return L[i]; };
  let geser = 0, tglMaks = '';
  const rows = doc.rows.map((r) => {
    if (r.lewati) return r;
    const sen = Math.round(r.jml * 100), db = sen < 0 ? -sen : 0, kr = sen > 0 ? sen : 0;
    // persis sama dulu; file beda format (CSV vs PDF) cukup tanggal & nominal, asal tanggalnya di dalam periode koran yang tersimpan
    const k = ambil(sisa[KV.kunciBaris(r.tgl, db, kr, r.cb)]) || ambil((longgar[[r.tgl, db, kr].join('|')] || []).filter((x) => KV.dalam(r.tgl, x)));
    if (!k) return r;
    if (k.rekon >= rekon) { info.blok[k.doc] = (info.blok[k.doc] || 0) + 1; info.nBlok++; return r; }
    info.dari[k.doc] = (info.dari[k.doc] || 0) + 1; info.lewat++; geser += sen; if (r.tgl > tglMaks) tglMaks = r.tgl;
    return Object.assign({}, r, { lewati: true, kembar: k.doc });
  });
  if (!info.lewat) return { doc, info };
  const d2 = Object.assign({}, doc, { rows });
  if (doc.saldoAwal != null) d2.saldoAwal = (Math.round(doc.saldoAwal * 100) + geser) / 100;
  if (tglMaks && (!doc.dari || tglMaks > doc.dari)) d2.dari = tglMaks;
  return { doc: d2, info };
};
/* label singkat dokumen: "DBS 7248 Okt 2026" */
KV.namaDok = (D, id) => { const d = D.dok.find((x) => x.id === id) || D.konv.find((k) => k.doc === id) || {}; return (d.akun || '') + ' ' + MZ.ymLabel(d.rekon || String(id).slice(-6), 1); };
/* dokumen ini punya baris kembar dengan file lain? (dipakai juga saat saldonya cocok: CSV tanpa saldo disambung otomatis) */
KV.kembarDok = (D, id) => { const kb = KV.kembar(D).dok.find((x) => x.a === id || x.b === id); return kb ? { jenis: 'kembar', lain: kb.a === id ? kb.b : kb.a, n: kb.n, nIni: kb.a === id ? kb.nA : kb.nB, nLain: kb.a === id ? kb.nB : kb.nA } : null; };
/* kenapa saldo koran beda dengan sheet Dokumen: dihitung berantai dari Saldo Awal akun → cari titik awal bedanya
   awal   : koran pertama akun — Saldo Awal di sheet Akun ≠ saldo awal di koran
   celah  : saldo awal koran ini ≠ saldo akhir koran sebelumnya (ada bulan yang terlewat / salah file)
   isi    : baris koran ini di sheet Konversi tidak sama dengan dokumennya (jumlah baris / total) → impor ulang (timpa)
   turunan: koran ini sendiri benar; bedanya terbawa dari koran sebelumnya */
KV.selisihSebab = function (D, docs) {
  const out = {}, per = {}; docs.forEach((d) => (per[d.akun] = per[d.akun] || []).push(d));
  Object.values(per).forEach((L) => { L.sort((a, b) => (a.rekon + (a.mulai || '')).localeCompare(b.rekon + (b.mulai || ''))); let asal = null;
    L.forEach((d, i) => { const s = d.simpan, p = L[i - 1], a = D.akunBy[d.akun] || {}; if (!s || d.status !== 'selisih') { if (d.status !== 'selisih') asal = null; return; }
      const isi = (s.baris || 0) !== d.baris || (s.saldoAwal != null && s.saldoAkhir != null && s.saldoAkhir - s.saldoAwal !== d.kredit - d.debet);
      let o = KV.kembarDok(D, d.id);
      if (o) ;
      else if (isi) o = { jenis: 'isi', beda: (s.saldoAkhir - s.saldoAwal) - (d.kredit - d.debet), baris: [s.baris || 0, d.baris] };
      else if (!p && s.saldoAwal != null && s.saldoAwal !== (a.saldoAwal || 0)) o = { jenis: 'awal', beda: s.saldoAwal - (a.saldoAwal || 0), koran: s.saldoAwal, akun: a.saldoAwal || 0, tgl: d.mulai };
      else if (p && p.simpan && p.simpan.saldoAkhir != null && s.saldoAwal != null && s.saldoAwal !== p.simpan.saldoAkhir) o = { jenis: 'celah', beda: s.saldoAwal - p.simpan.saldoAkhir, dari: p, };
      else o = { jenis: 'turunan', asal: asal || p };
      if (o.jenis !== 'turunan') asal = d; out[d.id] = o; }); });
  return out;
};
KV.LABEL = { lengkap: ['✓ Koran lengkap', 'hijau'], dikunci: ['🔒 Dikunci', 'biru'], selisih: ['! Saldo beda dengan sheet Dokumen', 'merah'], 'tanpa-dok': ['! Belum di sheet Dokumen', 'kuning'], 'belum-verif': ['Belum diverifikasi', 'kuning'], kosong: ['Belum ada koran', 'kuning'] };

/* kisi akun × bulan untuk akun ber-koran: bulan kosong di antara koran pertama & bulan terakhir = "belum ada koran" */
KV.kisi = function (D, docs) {
  docs = docs || KV.dokumen(D);
  const akun = [...new Set(docs.map((d) => d.akun))].sort((x, y) => ((D.akunBy[x] || {}).urutan || 99) - ((D.akunBy[y] || {}).urutan || 99) || x.localeCompare(y));
  const bulan = [...new Set(docs.map((d) => d.rekon))].sort(), akhir = bulan[bulan.length - 1];
  const sel = {};
  akun.forEach((a) => {
    const L = docs.filter((d) => d.akun === a), awal = L.map((d) => d.rekon).sort()[0];
    sel[a] = {}; bulan.forEach((m) => { const d = L.find((x) => x.rekon === m); sel[a][m] = d || (m > awal && m <= akhir ? { status: 'kosong', akun: a, rekon: m } : null); });
  });
  return { akun, bulan, sel };
};

KV.terkunci = (D, akun, ym) => !!D.dok.find((d) => d.akun === akun && d.rekon === ym && d.dikunci);

/* baris satu dokumen dengan saldo berjalan */
KV.baris = function (D, docId) {
  const d = KV.dokumen(D).find((x) => x.id === docId); if (!d) return null;
  let run = d.saldoAwal;
  const rows = D.konv.filter((k) => k.doc === docId).map((k) => { run += k.kredit - k.debet; return { id: k.id, no: +(String(k.id).match(/-(\d+)$/) || [0, 0])[1], tgl: k.tgl, cb: k.cb, kredit: k.kredit, debet: k.debet, saldo: run, tertaut: D.trx.some((t) => t.kvId === k.id) }; });
  return { dok: d, rows };
};

/* hapus impor: Konversi + Dokumen dokumen itu sekaligus. Hanya dokumen TERAKHIR akun itu (rantai saldo tidak bolong). */
KV.rencanaHapus = function (D, docId) {
  const docs = KV.dokumen(D), d = docs.find((x) => x.id === docId), alasan = [];
  if (!d) return { alasan: ['Dokumen tidak ditemukan.'] };
  const sesudah = docs.filter((x) => x.akun === d.akun && x.rekon > d.rekon);
  if (d.status === 'dikunci') alasan.push('Dokumen ini dikunci — buka kuncinya dulu.');
  if (sesudah.length) alasan.push('Sudah ada koran sesudahnya (' + sesudah.map((x) => MZ.ymLabel(x.rekon, 1)).join(', ') + '). Menghapus yang di tengah memutus rantai saldo — pakai "Timpa dengan koran baru", atau hapus dari bulan terakhir.');
  // Konversi-B: transaksi dari koran ini (dan sisi lawan pindah yang masih "sementara") ikut dihapus — ditampilkan dulu di pratinjau
  const Kt = KVB.rencanaKosongkan(D, [docId]); Kt.alasan.filter((x) => /^sisi lawan/.test(x)).forEach((x) => alasan.push('Tidak bisa menghapus transaksinya: ' + x));
  const R = { ubah: [], tambah: [], hapusBaris: Kt.R.hapusBaris.slice() };
  D.konv.filter((k) => k.doc === docId).forEach((k) => R.hapusBaris.push({ sheet: 'Konversi', row: k._r, alasan: docId }));
  D.dok.filter((s) => s.id === docId).forEach((s) => R.hapusBaris.push({ sheet: 'Dokumen', row: s._r, alasan: docId }));
  return { dok: d, R, alasan, nKonv: R.hapusBaris.filter((h) => h.sheet === 'Konversi').length, nDok: R.hapusBaris.filter((h) => h.sheet === 'Dokumen').length, nTrx: Kt.nTrx, nSem: Kt.nSem };
};

/* kunci / buka kunci per akun-bulan (satu baris Dokumen) */
KV.rencanaKunci = function (D, docId, kunci, waktu) {
  const docs = KV.dokumen(D), d = docs.find((x) => x.id === docId), s = D.dokBy[docId];
  if (!d || !s) return { alasan: ['Dokumen belum ada di sheet Dokumen.'] };
  if (kunci && !d.cocok) return { alasan: ['Saldo/jumlah baris di sheet Dokumen belum sama dengan baris koran — unggah ulang PDF-nya untuk verifikasi dulu.'] };
  const st = (KVB.status(D)[docId] || {});
  if (kunci && st.belum) return { alasan: [st.belum + ' baris koran belum jadi transaksi — buat transaksinya dulu, baru dikunci.'] };
  const R = { ubah: [
    { sheet: 'Dokumen', row: s._r, kolom: 'Dikunci Pada', lama: s.dikunci, baru: kunci ? waktu : '' },
    { sheet: 'Dokumen', row: s._r, kolom: 'Status', lama: s.status, baru: kunci ? 'Dikunci' : 'Terverifikasi' }], tambah: [], hapusBaris: [] };
  return { dok: d, R, alasan: [] };
};

/* kunci / buka banyak dokumen sekaligus (mis. semua bulan satu akun). Yang belum cocok dilewati, tidak menggagalkan yang lain. */
KV.rencanaKunciBanyak = function (D, ids, kunci, waktu) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, lewat = [], kena = [];
  ids.forEach((id) => { const K = KV.rencanaKunci(D, id, kunci, waktu); if (K.alasan.length) lewat.push(id); else { R.ubah.push(...K.R.ubah); kena.push(id); } });
  return { R, kena, lewat };
};

/* ---------- pindah antar-koran ----------
   pasangan: 2 baris koran di akun berbeda, nominal sama, arah berlawanan, selisih ≤ 3 hari (≤ 7 bila ada kartu).
   menunggu: baris yang catatan banknya menyebut 4 digit akun sendiri lain, tetapi sisi lawannya belum ada. */
/* catatan bank yang menyebut nomor akun sendiri tetapi BUKAN pindah antar akun (mis. pembayaran Cashline DBS ke rekening BCA) */
KV.BUKAN_PINDAH = ATURAN.RE.BUKAN_PINDAH;
KV.petunjukAkun = function (D, k) {
  if (KV.BUKAN_PINDAH.test(String(k.cb || ''))) return [];
  // hanya nomor yang berdiri sendiri (bukan bagian kode referensi huruf+angka seperti "307LIABICLPDGIDR…"),
  // panjang 4 atau 10–16 digit (nomor rekening/kartu), dan bukan stempel tanggal/waktu (diawali 20yy).
  const angka = (String(k.cb || '').match(/(?<![A-Za-z0-9])\d{4,16}(?![A-Za-z0-9])/g) || [])
    .filter((n) => (n.length === 4 || n.length >= 10) && !(n.length >= 8 && /^20[2-3]\d(0[1-9]|1[0-2])/.test(n)));
  // nomor terkait (kolom Nomor Terkait di sheet Akun; kolom Kartu lama bila masih ada): 4 digit = 4 digit terakhir; lebih panjang = 8 digit terakhir sama
  const sama = (r, n) => (r.length <= 4 ? n.slice(-4) === r.slice(-4) : n.length >= 8 && n.slice(-8) === r.slice(-8));
  return D.akun.filter((a) => a.nama !== k.akun && a.jenis !== 'aset').filter((a) => { const d4 = a.nama.replace(/\D/g, '').slice(-4); return (d4.length === 4 && angka.some((n) => n.slice(-4) === d4)) || (a.kartu || []).concat(a.nomor || []).some((r) => angka.some((n) => sama(r, n))); }).map((a) => a.nama);
};
KV.BIAYA_GOPAY = ATURAN.BIAYA_GOPAY;   // sen = Rp1.000
/* akun GoPay: akun bernama GoPay (bukan "GoPay Coins"), yang punya koran didahulukan */
KV.akunGopay = (D) => { const L = D.akun.filter((a) => /go-?pay|\bgpy\b/i.test(a.nama) && !/coin/i.test(a.nama)); return ((L.find((a) => D.koranAkun[a.nama]) || L[0]) || {}).nama || ''; };
/* nomor GoPay sendiri = nomor top up yang paling sering (sama dengan v8.6 rencanaEwa); top up ke nomor lain = bukan pindah */
KV.TOPUP_GOPAY = ATURAN.RE.TOPUP_GOPAY;
KV.nomorGopay = (K, akun) => { const n = {}; K.forEach((k) => { const m = KV.TOPUP_GOPAY.exec(k.cb || ''); if (m && m[1] && k.debet > 0) n[m[1].slice(-8)] = (n[m[1].slice(-8)] || 0) + 1; }); const d4 = String(akun || '').replace(/\D/g, '').slice(-4), cocok = (x) => d4.length === 4 && x.slice(-4) === d4; return Object.keys(n).sort((x, y) => cocok(y) - cocok(x) || n[y] - n[x])[0] || ''; };   // nomor yang berakhiran sama dengan nama akun didahulukan
/* top up GoPay sendiri: "GOPAY/GPY TOP UP <nomor>" — tanpa nomor, atau nomornya nomor sendiri (yang paling sering) */
KV.topupGopay = (cb, nomor) => { const m = KV.TOPUP_GOPAY.exec(String(cb || '')); return !!m && (!m[1] || !nomor || m[1].slice(-8) === nomor); };
/* himpunan 2..maks baris yang jumlahnya persis = target (biaya kecil dulu); C ≤ 30 baris → paling banyak ~4.000 kombinasi */
KV.cariJumlah = function (C, target, nilai, maks, biaya) {
  const L = C.filter((c) => nilai(c) > 0 && nilai(c) < target).slice(0, 30); let best = null, bc = Infinity;
  const jalan = (i, pilih, sum, c) => { if (sum === target && pilih.length >= 2) { if (c < bc) { bc = c; best = pilih.slice(); } return; }
    if (pilih.length >= maks || sum >= target) return;
    for (let j = i; j < L.length; j++) { const v = nilai(L[j]); if (sum + v > target) continue; pilih.push(L[j]); jalan(j + 1, pilih, sum + v, c + biaya(L[j])); pilih.pop(); } };
  jalan(0, [], 0, 0); return best;
};
/* catatan bank yang membayar kartu kredit */
KV.RE_BAYAR_KARTU = ATURAN.RE.BAYAR_KARTU;
KV.pindah = function (D) {
  // keputusan yang sudah disimpan menang: baris koran yang transaksinya bukan pindah tidak ikut dipasangkan;
  // yang tersimpan sebagai pindah hanya boleh berpasangan dengan akun yang dipilih (mis. "ke SHP 1770", bukan BCA 6601)
  const sv = {}; D.trx.forEach((t) => { if (t.kvId) (sv[t.kvId] = sv[t.kvId] || []).push(t); });
  const lawanSv = (k) => { const tt = sv[k.id]; if (!tt) return undefined; const p = tt.find((t) => t.pindah); return p ? p.akunPindah || '' : null; };
  const bolehSv = (k, akun) => { const l = lawanSv(k); return l === undefined || l === akun; };
  const K = D.konv.filter((k) => k.akun && k.tgl && (k.kredit || k.debet) && lawanSv(k) !== null), pakai = {}, pas = [];
  const kartu = (n) => (D.akunBy[n] || {}).jenis === 'kartu';
  const byNom = {}; K.forEach((k) => { const v = k.kredit || k.debet; (byNom[v] = byNom[v] || []).push(k); });
  // pasangan yang sudah disimpan dengan Id Pindah yang sama menang (termasuk yang dipasangkan manual): selisihnya harus persis biaya transfer tersimpan
  const idP = {}; D.trx.forEach((t) => { if (t.pindah && t.idPindah && t.kvId) (idP[t.idPindah] = idP[t.idPindah] || []).push(t); });
  const kBy = {}; K.forEach((k) => { kBy[k.id] = k; });
  Object.values(idP).forEach((L) => { const a = L.filter((t) => t.pos === 'Keluar'), b = L.filter((t) => t.pos === 'Masuk'); if (a.length !== 1 || b.length !== 1) return; const k = kBy[a[0].kvId], m = kBy[b[0].kvId];
    // transfer yang dipecah (satu baris koran keluar → beberapa transaksi, masing-masing berpasangan): nilai sisi keluar = bagiannya
    // pembayaran gabungan (20 Des): sisi masuk juga bisa bagian dari baris koran yang dipecah → nilainya = bagiannya
    const pc = (sv[a[0].kvId] || []).length > 1, pm = (sv[b[0].kvId] || []).length > 1, kel = pc ? a[0].jml : k && k.debet, msk = pm ? b[0].jml : m && m.kredit;
    if (!k || !m || k.akun === m.akun || !(k.debet > 0) || !(m.kredit > 0) || a[0].akunPindah !== m.akun || b[0].akunPindah !== k.akun || kel - msk !== (a[0].biaya || 0)) return;
    pakai[k.id] = pakai[m.id] = 1; pas.push(Object.assign({ dari: k.akun, ke: m.akun, jml: msk, biaya: kel - msk, kKeluar: k, kMasuk: m, status: 'lengkap' }, pc || pm ? { pecah: { n: Math.max((sv[a[0].kvId] || []).length, (sv[b[0].kvId] || []).length) } } : {})); });
  // aturan top up GoPay (v4.5): "GOPAY TOP UP <nomor sendiri>" di koran bank/kartu = pindah ke akun GoPay dengan biaya tetap 1.000.
  // Sisi GoPay = nominal bersih (koran − 1.000), dipasangkan ke baris masuk GoPay yang nominalnya persis (≤ 3 hari, terdekat).
  // Belum ada koran GoPay pada tanggal itu → menunggu; sisi GoPay dicatat sementara sebesar nominal bersih.
  const G = KV.akunGopay(D), nomG = G ? KV.nomorGopay(K, G) : '';
  if (G) K.filter((k) => k.debet > KV.BIAYA_GOPAY && k.akun !== G && !pakai[k.id] && KV.topupGopay(k.cb, nomG) && bolehSv(k, G)).sort((a, b) => a.tgl.localeCompare(b.tgl)).forEach((k) => {
    const bersih = k.debet - KV.BIAYA_GOPAY;
    const calon = K.filter((m) => m.akun === G && !pakai[m.id] && bolehSv(m, k.akun) && (m.kredit === bersih || m.kredit === k.debet) && KV.jarak(k.tgl, m.tgl) <= KV.HARI_PINDAH)
      .sort((a, b) => ((a.kredit !== bersih) - (b.kredit !== bersih)) || Math.abs(MZ.hariSelisih(k.tgl, a.tgl)) - Math.abs(MZ.hariSelisih(k.tgl, b.tgl)));
    pakai[k.id] = 1;
    if (calon.length) { const m = calon[0]; pakai[m.id] = 1; pas.push({ dari: k.akun, ke: G, jml: m.kredit, biaya: k.debet - m.kredit, kKeluar: k, kMasuk: m, status: 'lengkap', aturan: 'gopay' }); return; }
    const ada = D.dok.some((d) => d.akun === G && d.mulai && d.akhir && d.mulai <= k.tgl && k.tgl <= d.akhir) || D.konv.some((x) => x.akun === G && x.tgl >= k.tgl);
    pas.push({ dari: k.akun, ke: G, jml: bersih, biaya: KV.BIAYA_GOPAY, kKeluar: k, kMasuk: null, status: ada ? 'tidak-ketemu' : 'menunggu', lawan: G, aturan: 'gopay' });
  });
  K.filter((k) => k.debet > 0).sort((a, b) => a.tgl.localeCompare(b.tgl)).forEach((k) => {
    if (pakai[k.id]) return;
    const hint = KV.petunjukAkun(D, k);
    const calon = (byNom[k.debet] || []).filter((m) => m.kredit === k.debet && m.akun !== k.akun && !pakai[m.id] && bolehSv(k, m.akun) && bolehSv(m, k.akun) && KV.jarak(k.tgl, m.tgl) <= (kartu(k.akun) || kartu(m.akun) ? KV.HARI_PINDAH_KARTU : KV.HARI_PINDAH))
      .sort((a, b) => (hint.includes(b.akun) - hint.includes(a.akun)) || Math.abs(MZ.hariSelisih(k.tgl, a.tgl)) - Math.abs(MZ.hariSelisih(k.tgl, b.tgl)));
    if (!calon.length) return;
    const m = calon[0]; pakai[k.id] = pakai[m.id] = 1;
    pas.push({ dari: k.akun, ke: m.akun, jml: k.debet, kKeluar: k, kMasuk: m, status: 'lengkap' });
  });
  // pasangan dengan biaya (sama dengan v8.6 MZ.pasangPindah): sisi masuk lebih kecil, selisih ≤ maks(2.500, min(7.500, 2%)),
  // mis. top up GoPay: BCA keluar 201.000, GoPay masuk 200.000 → biaya transfer 1.000 dicatat di sisi keluar.
  // Pengaman: diterima hanya bila catatan bank menyebut akun lawan
  // (top up bernominal bulat sering berulang — jangan sampai dua transfer yang tak berhubungan dipasangkan).
  const hari = (a, b) => (kartu(a.akun) || kartu(b.akun) ? KV.HARI_PINDAH_KARTU : KV.HARI_PINDAH);
  const cocokBiaya = (k, m) => m.kredit > 0 && bolehSv(k, m.akun) && bolehSv(m, k.akun) && m.akun !== k.akun && m.kredit < k.debet && KV.bolehBiaya(k.debet, m.kredit) && KV.jarak(k.tgl, m.tgl) <= hari(k, m);
  const sisaK = K.filter((k) => k.debet > 0 && !pakai[k.id]), sisaM = K.filter((m) => m.kredit > 0 && !pakai[m.id]);
  sisaK.sort((a, b) => a.tgl.localeCompare(b.tgl)).forEach((k) => {
    if (pakai[k.id]) return;
    const hint = KV.petunjukAkun(D, k), calon = sisaM.filter((m) => !pakai[m.id] && cocokBiaya(k, m));
    const sebut = calon.filter((m) => hint.includes(m.akun));
    let m = sebut.length === 1 ? sebut[0] : null;
    // v4.6: tanpa jalur "kandidat tunggal" — nominal beda hanya dipasangkan bila catatan bank menyebut akun lawannya
    if (!m) return;
    pakai[k.id] = pakai[m.id] = 1;
    pas.push({ dari: k.akun, ke: m.akun, jml: m.kredit, biaya: k.debet - m.kredit, kKeluar: k, kMasuk: m, status: 'lengkap' });
  });
  // satu transfer dibayarkan ke beberapa baris di koran lawan (mis. kartu utama + kartu tambahan dalam satu tagihan):
  // jumlahnya persis, ≤ 2 hari (KV.HARI_PINDAH), akun lawan disebut catatan bank (atau pembayaran kartu kredit ke kartu yang berkoran)
  K.filter((k) => k.debet > 0 && !pakai[k.id]).sort((a, b) => a.tgl.localeCompare(b.tgl)).forEach((k) => {
    const hint = KV.petunjukAkun(D, k), tuju = hint.length === 1 ? hint : !hint.length && KV.RE_BAYAR_KARTU.test(k.cb || '') ? D.akun.filter((a) => a.jenis === 'kartu' && D.koranAkun[a.nama]).map((a) => a.nama) : [];
    for (const A of tuju) {
      if (A === k.akun || !D.koranAkun[A] || !bolehSv(k, A)) continue;
      const C = K.filter((m) => m.akun === A && m.kredit > 0 && !pakai[m.id] && bolehSv(m, k.akun) && KV.jarak(k.tgl, m.tgl) <= KV.HARI_PINDAH).sort((a, b) => Math.abs(MZ.hariSelisih(k.tgl, a.tgl)) - Math.abs(MZ.hariSelisih(k.tgl, b.tgl)));
      const g = KV.cariJumlah(C, k.debet, (m) => m.kredit, 3, (m) => Math.abs(MZ.hariSelisih(k.tgl, m.tgl)));
      if (!g) continue;
      pakai[k.id] = 1; g.forEach((m, i) => { pakai[m.id] = 1; pas.push({ dari: k.akun, ke: A, jml: m.kredit, kKeluar: k, kMasuk: m, status: 'lengkap', pecah: { n: g.length, i } }); });
      break;
    }
  });
  // menunggu: sisi lawan yang disebut catatan bank belum punya koran pada tanggal itu
  const cakup = (akun, tgl) => D.dok.some((d) => d.akun === akun && d.mulai && d.akhir && d.mulai <= tgl && tgl <= d.akhir) || D.konv.some((x) => x.akun === akun && x.tgl >= tgl);
  K.forEach((k) => {
    if (pakai[k.id]) return;
    const hint = KV.petunjukAkun(D, k); if (hint.length !== 1) return;
    const lawan = hint[0], keluar = k.debet > 0; if (!bolehSv(k, lawan)) return;
    if (!D.koranAkun[lawan] && (D.akunBy[lawan] || {}).jenis === 'tampungan') return;   // tampungan tanpa koran: sisi lawan dicatat di tahap B
    pas.push({ dari: keluar ? k.akun : lawan, ke: keluar ? lawan : k.akun, jml: k.debet || k.kredit, kKeluar: keluar ? k : null, kMasuk: keluar ? null : k, status: cakup(lawan, k.tgl) ? 'tidak-ketemu' : 'menunggu', lawan });
  });
  return pas.sort((a, b) => ((a.kKeluar || a.kMasuk).tgl).localeCompare((b.kKeluar || b.kMasuk).tgl));
};

/* isu pindah per akun-bulan: pindah yang belum lengkap dihitung di akun sisi yang ada (bulan rekon dokumennya)
   dan di akun lawan (bulan tanggal barisnya) — supaya kisi & daftar dokumen bisa menunjukkan jumlahnya */
KV.bulanPindah = (p) => { const k = p.kKeluar || p.kMasuk; return { akun: k.akun, ym: String(k.doc || '').slice(-6) || MZ.ym(k.tgl), ymLawan: String(k.tgl || '').slice(0, 7).replace('-', '') }; };
KV.isuPindah = function (P) {
  const n = {};
  const tambah = (akun, ym, p) => { const k = akun + '|' + ym; (n[k] = n[k] || { isu: 0, semua: 0, tunggu: 0 }).semua++; if (p.status !== 'lengkap') n[k].isu++; if (p.status === 'menunggu') n[k].tunggu++; };
  P.forEach((p) => { const b = KV.bulanPindah(p), lawan = p.kKeluar && p.kMasuk ? null : p.lawan;
    if (p.kKeluar) tambah(p.kKeluar.akun, String(p.kKeluar.doc).slice(-6), p);
    if (p.kMasuk) tambah(p.kMasuk.akun, String(p.kMasuk.doc).slice(-6), p);
    if (lawan) tambah(lawan, b.ymLawan, p); });
  return n;
};
KV.pindahDi = (P, akun, ym) => P.filter((p) => { const b = KV.bulanPindah(p);
  return (!akun || [p.dari, p.ke].includes(akun)) && (!ym || (p.kKeluar && p.kKeluar.akun === (akun || p.kKeluar.akun) && String(p.kKeluar.doc).slice(-6) === ym) || (p.kMasuk && p.kMasuk.akun === (akun || p.kMasuk.akun) && String(p.kMasuk.doc).slice(-6) === ym) || (p.lawan && (!akun || p.lawan === akun) && b.ymLawan === ym)); });

if (typeof module !== 'undefined') module.exports = KV;
