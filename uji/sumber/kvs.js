/* ===== KVS · susun pindah (uji) — SATU mesin untuk semua pasangan pindah =====
   Aturan:
   1. Koran = sumber. Akun yang punya koran tidak diberi catatan sementara. Bila koran lawannya belum diimpor,
      baris pindah cukup "menunggu" dan tersambung sendiri saat koran itu masuk.
   2. Catatan sementara hanya untuk akun tanpa koran sama sekali (tampungan), dan untuk tanggal sebelum koran pertama akun itu.
   3. Susun = keadaan akhir dihitung dari nol atas SEMUA koran (lintas akun & bulan), lalu hanya selisihnya yang ditulis.
      Menjalankannya dua kali tidak mengubah apa-apa; urutan impor tidak berpengaruh. */
const KVS = {};
KVS.awalKoran = (D, akun) => D.dok.filter((d) => d.akun === akun && d.mulai).map((d) => d.mulai).sort()[0] || '';
/* catatan sementara yang tidak dipakai lagi: tanpa baris koran, di akun yang punya koran, sejak koran pertamanya */
KVS.sementara = function (D) {
  const sah = new Set(D.trx.filter((t) => t.kvId && KVB.sah(D, t) && t.idPindah).map((t) => t.idPindah)), aw = {}, L = [], kunci = [];
  D.trx.forEach((t) => { if (t.kvId || !t.pindah || !D.koranAkun[t.akun]) return; const a = aw[t.akun] = aw[t.akun] != null ? aw[t.akun] : KVS.awalKoran(D, t.akun); if (!a || t.tgl < a) return;
    if (!(t.idPindah && sah.has(t.idPindah)) && !KVT.tercakup(D, t.akun, t.tgl)) return;   // catatan manual di bulan yang korannya belum ada: dibiarkan
    (KV.terkunci(D, t.akun, t.rekon) ? kunci : L).push(t); });
  return { L, kunci };
};
/* hasil: R (rencana tulis terhadap raw), auto (yang disambungkan/dilengkapi), sisa (perlu diputuskan), info */
KVS.susun = function (raw, D0) {
  const D = D0 || MZ.bangun(raw), S0 = KVS.sementara(D), hapus = S0.L.map((t) => ({ sheet: 'Transaksi', row: t._r, alasan: 'catatan sementara (koran sudah jadi sumber)' }));
  const raw2 = hapus.length ? MZ.terapkanLokal(raw, { ubah: [], tambah: [], hapusBaris: hapus }) : raw, D2 = hapus.length ? MZ.bangun(raw2) : D, B = KVP.periksa(D2, KV.pindah(D2));
  const auto = B.auto.filter((a) => a.jenis === 'pasang' || a.jenis === 'pecah' || a.jenis === 'gabung' || !D2.koranAkun[a.x.akunPindah]), R2 = auto.length ? KVP.rencana(D2, auto).R : { ubah: [], tambah: [], hapusBaris: [] };
  // nomor baris D2 → nomor baris raw (baris yang dihapus tidak ada di D2)
  const del = new Set(hapus.map((h) => h.row)), peta = [0, 1]; for (let r = 2; r <= (raw.values.Transaksi || []).length; r++) if (!del.has(r)) peta.push(r);
  const ke = (o) => (o.sheet === 'Transaksi' ? Object.assign({}, o, { row: peta[o.row] }) : o);
  const R = { ubah: R2.ubah.map(ke), tambah: R2.tambah, hapusBaris: hapus.concat(R2.hapusBaris.map(ke)) };
  const n = (j) => auto.filter((a) => a.jenis === j).length;
  return { R, auto, sisa: B.sisa, pas: B.pas, D2, info: { sem: hapus.length, semKunci: S0.kunci.length, pasang: n('pasang'), pecah: n('pecah'), gabung: n('gabung'), ganti: auto.filter((a) => a.ganti).length, sisi: n('sisi'), samakan: n('samakan'), dobel: R2.hapusBaris.length }, kosong: !R.ubah.length && !R.tambah.length && !R.hapusBaris.length };
};
/* kembalikan sheet Transaksi ke salinan sebelum susun (dicocokkan lewat kolom Id) */
KVS.balik = function (raw, lama) {
  const V = raw.values.Transaksi, H = V[0].map((h) => String(h).trim()), iId = H.indexOf('Id'), H0 = lama[0].map((h) => String(h).trim()), j0 = H0.indexOf('Id'), R = { ubah: [], tambah: [], hapusBaris: [] };
  if (iId < 0 || j0 < 0) throw new Error('Kolom Id tidak ada.');
  const kini = {}; V.slice(1).forEach((r, i) => { if (r[iId]) kini[r[iId]] = { r, row: i + 2 }; });
  const ada = new Set(); lama.slice(1).forEach((r) => { const id = r[j0]; if (!id) return; ada.add(id); const o = kini[id], v = {}; H0.forEach((h, j) => { v[h] = r[j] == null ? '' : r[j]; });
    if (!o) return R.tambah.push({ sheet: 'Transaksi', alasan: 'kembalikan', values: v });
    H0.forEach((h, j) => { const c = H.indexOf(h); if (c < 0) return; const a = o.r[c] == null ? '' : o.r[c]; if (String(a) !== String(v[h])) R.ubah.push({ sheet: 'Transaksi', row: o.row, kolom: h, lama: a, baru: v[h], alasan: 'kembalikan' }); }); });
  Object.keys(kini).forEach((id) => { if (!ada.has(id)) R.hapusBaris.push({ sheet: 'Transaksi', row: kini[id].row, alasan: 'kembalikan' }); });
  return R;
};
/* ringkasan tanpa nama akun, tanpa nominal: untuk ditempel ke percakapan saat ada masalah */
KVS.ringkas = function (D, s) {
  const PS = KVB.pisah(D), C = KVB.cek(D).filter((c) => !c.ok), P = KV.pindah(D), sb = {}, kt = {};
  s.sisa.forEach((x) => { sb[x.sebab] = (sb[x.sebab] || 0) + 1; });
  D.trx.forEach((t) => { const k = t.kvId && t.pindah && D.konvBy[t.kvId]; if (k && KVC.bukanPindah(D, t, k)) kt[KVC.TOKO_RE.test(k.cb) ? 'toko' : 'gojek'] = (kt[KVC.TOKO_RE.test(k.cb) ? 'toko' : 'gojek'] || 0) + 1; });
  const jn = {}; D.akun.forEach((a) => { if (D.koranAkun[a.nama]) jn[a.jenis] = (jn[a.jenis] || 0) + 1; });
  return ['Maalmizaniy UJI · ringkasan pindah · ' + (typeof BUILD === 'string' ? BUILD.replace('MZUJI:', '') : ''),
    'koran: ' + D.dok.length + ' dokumen · akun berkoran: ' + Object.entries(jn).map(([k, v]) => k + ' ' + v).join(', '),
    'baris koran: ' + D.konv.length + ' · belum dikategorikan: ' + KVB.antrean(D, {}).L.length + ' · transaksi uji: ' + PS.uji.size,
    'pindah dari koran: lengkap ' + P.filter((p) => p.status === 'lengkap').length + ' · menunggu ' + P.filter((p) => p.status === 'menunggu').length + ' · tidak ketemu ' + P.filter((p) => p.status === 'tidak-ketemu').length,
    'susun: sementara dibuang ' + s.info.sem + (s.info.semKunci ? ' (+' + s.info.semKunci + ' di bulan terkunci)' : '') + ' · disambungkan ' + s.info.pasang + ' (diubah jadi pindah ' + s.info.ganti + ') · sisi tampungan ' + s.info.sisi + ' · samakan ' + s.info.samakan,
    'perlu diputuskan: ' + s.sisa.length + (s.sisa.length ? ' (' + Object.entries(sb).map(([k, v]) => k + ' ' + v).join(', ') + ')' : ''),
    'kartu bayar langsung tapi tercatat pindah: gojek/gopay ' + (kt.gojek || 0) + ' · toko online ' + (kt.toko || 0),
    (() => { const q = KVB.antrean(D, {}), U = q.L.length ? KVB.klasifikasi(D, q.L, []) : {}, n = {}, al = {}; q.L.forEach((x) => { const u = U[x.n] || {}; n[u.tier || '?'] = (n[u.tier || '?'] || 0) + 1; if (u.tier === 'ragu') { const k = KVC.GOJ_RE.test(x.cb) ? 'gojek' : KVC.TOKO_RE.test(x.cb) ? 'toko' : /koran|pindah|pasangan/i.test(u.why || '') ? 'pindah' : /riwayat|baru|kata kunci/i.test(u.why || '') ? 'merchant baru' : 'lain'; al[k] = (al[k] || 0) + 1; } });
      return 'belum dikategorikan per alasan: ' + (Object.entries(n).map(([k, v]) => k + ' ' + v).join(', ') || '-') + (Object.keys(al).length ? ' · ragu: ' + Object.entries(al).map(([k, v]) => k + ' ' + v).join(', ') : '') + ' · bulan: ' + new Set(q.L.map((x) => x.rekon)).size; })(),
    'koran kembar antar file: ' + (KV.kembar(D).n ? KV.kembar(D).n + ' baris di ' + KV.kembar(D).dok.length + ' pasang file (' + [...new Set(KV.kembar(D).dok.map((x) => (D.akunBy[x.akun] || {}).jenis || '?'))].join(', ') + ')' + (KV.kembar(D).dok.some((x) => x.n === x.nA || x.n === x.nB) ? ' · ada file yang seluruhnya kembar' : '') : '-'),
    typeof KVL !== 'undefined' ? KVL.ringkas(D) : '',
    KVS.rincianCek(D),
    'cek gagal: ' + (C.length ? C.map((c) => c.id + ' ' + c.n).join(', ') : 'tidak ada'),
    KVS.rincianSisa(D, s, C)].filter(Boolean).join('\n');
};
/* rincian tiap "perlu diputuskan" & cek pindah gagal — tanpa nama akun & nominal (jenis akun + 4 digit tidak ditulis; akun ditandai A, B, …) */
KVS.rincianSisa = function (D, s, C) {
  const kode = {}, ak = (n) => { if (!n) return '-'; if (!kode[n]) kode[n] = String.fromCharCode(65 + Object.keys(kode).length); return kode[n] + '(' + ((D.akunBy[n] || {}).jenis || '?') + ')'; };
  const bl = (t) => (t.kvId ? (D.konvBy[t.kvId] ? 'koran ' + D.konvBy[t.kvId].rekon : 'tautan hilang') : 'tanpa koran') + (KV.terkunci(D, t.akun, t.rekon) ? ' terkunci' : '');
  const tr = (t) => ak(t.akun) + ' ' + t.tgl + ' ' + t.pos + (t.pindah ? ' pindah→' + ak(t.akunPindah) : ' bukan pindah') + ' · ' + bl(t) + ' · id ' + (t.idPindah ? t.idPindah.slice(-4) : 'kosong');
  const L = s.sisa.slice(0, 8).map((x, i) => {
    const lw = KVT.lawan(D, x.t), sama = (o) => o.t ? (o.t.jml === x.t.jml ? 'nominal sama' : 'beda nominal') : '';
    return '  ' + (i + 1) + '. [' + x.sebab + '] ' + tr(x.t) + (x.kunci ? ' · KUNCI' : '') +
      '\n     sisi lawan (id sama): ' + (lw.length ? lw.map(tr).join(' ; ') : 'tidak ada') +
      (x.dip.length ? '\n     calon sudah dipakai: ' + x.dip.map((o) => (o.t ? tr(o.t) + ' ' + sama(o) : o.k.tgl + ' belum bertransaksi') + ' ⇄ ' + (o.pas ? tr(o.pas) + (KV.kembar(D).by[o.pas.kvId] ? ' (kembar)' : '') : '-')).join(' ; ') : '') +
      (x.bebas.length ? '\n     calon bebas: ' + x.bebas.length : ''); });
  const cp = (C || []).find((c) => c.id === 'pindah'), Lp = cp && cp.contoh ? cp.contoh.slice(0, 8).map((r) => '  · ' + ak(r.akun) + ' ' + r.tgl + ' ' + (r.jml < 0 ? 'Keluar' : 'Masuk') + ' · ' + r.teks.replace(/sisi .+ tidak ada/, 'sisi lawan tidak ada') + (r.doc ? ' · koran ' + r.doc.slice(-6) : '')) : [];
  return (L.length ? 'rinci perlu diputuskan:\n' + L.join('\n') : '') + (Lp.length ? (L.length ? '\n' : '') + 'rinci cek pindah:\n' + Lp.join('\n') : '');
};

/* rincian cek nominal & mutasi tanpa nama/angka: jenis selisih, jenis transaksi, jenis akun */
KVS.rincianCek = function (D) {
  const T = KVB.tertaut(D), jen = (ak) => ((D.akun.find((a) => a.nama === ak) || {}).jenis || '?'), inc = (o, k) => { o[k] = (o[k] || 0) + 1; }, f = (o) => Object.entries(o).map(([k, v]) => k + ' ' + v).join(', ');
  const sb = {}, tr = {}, ak = {}, dokN = new Set();
  Object.keys(T).forEach((id) => { const k = D.konvBy[id], L = T[id]; if (!k) return;
    const tot = L.reduce((s, t) => s + t.jml, 0), pos = k.kredit > 0 ? 'Masuk' : 'Keluar', nom = Math.abs(MZ.kvSen(k)), bi = L.reduce((s, t) => s + (t.biaya || 0), 0);
    let x = '';
    if (tot !== nom) x = tot === nom * L.length && L.length > 1 ? 'tertaut ' + L.length + ' transaksi penuh' : bi && tot - nom === bi ? 'lebih sebesar biaya' : bi && nom - tot === bi ? 'kurang sebesar biaya' : tot > nom ? 'lebih' + (tot - nom <= nom * 0.02 ? ' ≤2%' : '') : 'kurang' + (nom - tot <= nom * 0.02 ? ' ≤2%' : '');
    else if (L.some((t) => t.pos !== pos)) x = 'arah'; else if (L.some((t) => t.akun !== k.akun)) x = 'akun';
    if (!x) return; inc(sb, x); dokN.add(k.doc); inc(ak, jen(k.akun));
    inc(tr, L.length > 1 ? 'pecah ' + L.length : L[0].pindah ? (L[0].idPindah ? 'pindah' : 'pindah tanpa id') : KVC.isDr(D, L[0].angId) ? 'belum dirinci' : !L[0].angId ? 'tanpa kategori' : 'kategori biasa'); });
  const st = KVB.status(D), mt = {}; let mtN = 0;
  Object.keys(st).forEach((doc) => { if (st[doc].belum) return; const mut = D.konv.filter((k) => k.doc === doc).reduce((s, k) => s + MZ.kvSen(k), 0); let n = 0; D.trx.forEach((t) => { const k = t.kvId && D.konvBy[t.kvId]; if (k && k.doc === doc) n += t.pos === 'Masuk' ? t.jml : -t.jml; });
    if (n !== mut) { mtN++; inc(mt, jen(D.konv.find((k) => k.doc === doc).akun) + (dokN.has(doc) ? ' (ada baris nominal salah)' : ' (nominal per baris benar)')); } });
  return 'cek nominal: ' + (f(sb) || '-') + (Object.keys(tr).length ? ' · transaksi: ' + f(tr) + ' · akun: ' + f(ak) : '') + ' · cek mutasi: ' + (mtN ? f(mt) : '-');
};

if (typeof module !== 'undefined') module.exports = KVS;
