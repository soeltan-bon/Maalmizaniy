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
  const auto = B.auto.filter((a) => a.jenis === 'pasang' || a.jenis === 'pecah' || a.jenis === 'gabung' || !D2.koranAkun[a.x.akunPindah]), R2 = auto.length ? KVS.rencana(D2, auto).R : { ubah: [], tambah: [], hapusBaris: [] };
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
    'susun: sementara dibuang ' + s.info.sem + (s.info.semKunci ? ' (+' + s.info.semKunci + ' di bulan terkunci)' : '') + ' · disambungkan ' + s.info.pasang + ' (diubah jadi pindah ' + s.info.ganti + ') · dibayar terpisah ' + (s.info.pecah || 0) + ' · gabungan ' + (s.info.gabung || 0) + ' · sisi tampungan ' + s.info.sisi + ' · samakan ' + s.info.samakan,
    'perlu diputuskan: ' + s.sisa.length + (s.sisa.length ? ' (' + Object.entries(sb).map(([k, v]) => k + ' ' + v).join(', ') + ')' : ''),
    'belanja kartu tercatat pindah (tanpa pasangan): ' + KVB.nyasar(D).size,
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

/* ===================== penulis pasangan =====================
   SATU-SATUNYA tempat kolom Id Pindah diisi atau dikosongkan untuk pasangan.
   - Mesin: KVS.susun → KVS.rencana (pasang · pecah · gabung · sisi · samakan).
   - Aksi manual (Pasangkan, Cari pasangan) memakai KVS.pasangkan / KVS.rencana — keputusan pengguna = pasangan yang ditulis,
     dan Susun mempertahankannya (pasangan tersimpan yang sah menang).
   - "Jadikan pindah ke X" pada baris koran, bila X punya koran: KVS.tandai — hanya keputusan (Akun Pindah + subjek pindah);
     pasangannya ditulis Susun di jalur sesudah simpan (jalur.js). Koran X belum mencakup tanggalnya = menunggu.
   Baris baru (KVT.baris, KVB.rencana impor) hanya membawa Id yang diberikan penulis di sini atau di mesin. */
KVS.cukupTandai = (D, t, lawan) => !!(t && t.kvId && lawan && D.koranAkun[lawan]);
KVS.PESAN_TANDAI = (lawan) => 'Pasangannya di koran ' + lawan + ' disambungkan otomatis sesudah disimpan. Kalau koran ' + lawan + ' belum mencakup tanggalnya: menunggu, lalu tersambung sendiri.';
KVS.tandai = function (D, R, t, lawan) {
  KVT.cekKunci(D, [t]); const V = { 'Akun Pindah': lawan, 'Id Pindah': t.pindah && t.akunPindah === lawan ? t.idPindah || '' : '' };
  if (!t.pindah || t.akunPindah !== lawan) Object.assign(V, KVT.isiAng(D.angBy[KVB.angPindah(D, t.pos, t.akun, lawan)] || {}), { 'Id Pinjaman': '' });
  if (t.pindah && t.akunPindah !== lawan) KVS.lepas(D, R, KVT.lawan(D, t), []);
  KVT.set(R, t, V, 'ditandai pindah');
};
/* jadikan baris yang ada satu sisi pindah (Id Pindah = id) */
KVS.sisi = function (D, R, t, lawan, id) {
  KVT.cekKunci(D, [t]); const V = { 'Akun Pindah': lawan, 'Id Pindah': id };
  if (!t.pindah) Object.assign(V, KVT.isiAng(D.angBy[KVB.angPindah(D, t.pos, t.akun, lawan)] || {}), { 'Id Pinjaman': '' });
  KVT.set(R, t, V, 'pasangan pindah');
};

/* pasangkan dua baris koran yang sudah bertransaksi jadi satu pindah; selisihnya = biaya transfer di sisi keluar */
KVS.pasangkan = function (D, kv1, kv2) {
  const R = kvtR(), info = [], satu = (id) => { const L = D.trx.filter((t) => t.kvId === id); if (!L.length) throw new Error('Simpan dulu kategori kedua baris koran itu, lalu pasangkan.'); if (L.length > 1) throw new Error('Baris yang dipecah tidak bisa dijadikan pindah. Gabungkan dulu pecahannya.'); return L[0]; };
  const a = satu(kv1), b = satu(kv2), x = a.pos === 'Keluar' ? a : b, m = x === a ? b : a; if (x.pos === m.pos || x.akun === m.akun) throw new Error('Pindah harus satu keluar dan satu masuk, dari dua akun berbeda.');
  const biaya = x.jml - m.jml; if (biaya < 0) throw new Error('Yang masuk lebih besar dari yang keluar.'); KVT.cekKunci(D, [x, m]);
  KVS.lepas(D, R, KVT.lawan(D, x).filter((s) => s !== m), info); KVS.lepas(D, R, KVT.lawan(D, m).filter((s) => s !== x), info); const id = MZ.uid('P');
  KVS.sisi(D, R, x, m.akun, id); KVS.sisi(D, R, m, x.akun, id); KVT.set(R, x, { 'Biaya Transfer': biaya / 100, 'Jumlah Bersih': m.jml / 100 }, 'biaya transfer'); if (m.biaya) KVT.set(R, m, { 'Biaya Transfer': 0, 'Jumlah Bersih': m.jml / 100 }, 'biaya transfer');
  if (biaya) info.unshift('Selisih ' + KVB.angka(biaya) + ' dicatat sebagai biaya transfer.');
  [x, m].forEach((t) => { if (!t.pindah) info.push(t.akun + ' ' + MZ.tglLabel(t.tgl) + ' yang sekarang "' + (t.subj || 'tanpa subjek') + '" ikut menjadi pindah.'); });
  const dh = new Set(R.hapusBaris.map((h) => h.row)); R.ubah = R.ubah.filter((u) => !dh.has(u.row)); return { R: KVT.angBaru(D, R), info };
};

/* pindah dibatalkan / ganti tujuan: sisi lawan manual dihapus, sisi lawan dari koran tetap (perlu dikategorikan ulang) */
KVS.lepas = function (D, R, lw, info) {
  lw.forEach((s) => { KVT.cekKunci(D, [s]);
    if (s.kvId) { KVT.set(R, s, { 'Id Pindah': '' }, 'pasangan dilepas'); info.push('Sisi ' + s.akun + ' ' + MZ.tglLabel(s.tgl) + ' dari koran tetap tercatat pindah tanpa pasangan — ubah kategorinya juga.'); }
    else { R.hapusBaris.push({ sheet: 'Transaksi', row: s._r, alasan: 'sisi lawan pindah' }); info.push('Sisi ' + s.akun + ' ' + MZ.tglLabel(s.tgl) + ' dihapus.'); } });
};
/* satu rencana tulis untuk semuanya; nilai akhir menang atas pengosongan Id Pindah dari pasangan yang ditukar */
KVS.rencana = function (D, L) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, u = {}, dh = {};
  const gabung = (r) => { r.ubah.forEach((o) => { const k = o.row + '|' + o.kolom; if (!u[k] || o.baru !== '') u[k] = o; }); r.hapusBaris.forEach((h) => { dh[h.row] = h; }); R.tambah.push(...r.tambah); };
  L.forEach((a) => {
    if (a.jenis === 'pasang') return gabung(KVS.pasangkan(D, a.x.kvId, a.m.kvId).R);
    if (a.jenis === 'pecah') {   // sisi keluar dipecah sesuai baris masuk; tiap bagian berpasangan sendiri (Id Pindah sendiri)
      const r = { ubah: [], tambah: [], hapusBaris: [] }, x = a.x, info = []; KVT.cekKunci(D, [x].concat(a.ms));
      KVS.lepas(D, r, KVT.lawan(D, x).filter((s) => !a.ms.includes(s)), info); a.ms.forEach((m) => KVS.lepas(D, r, KVT.lawan(D, m).filter((s) => s !== x), info));
      const biaya = x.jml - a.ms.reduce((s, m) => s + m.jml, 0); if (biaya < 0) throw new Error('Yang masuk lebih besar dari yang keluar.');
      a.ms.forEach((m, i) => { const id = MZ.uid('P');
        if (!i) KVT.set(r, x, { Jumlah: (m.jml + biaya) / 100, 'Biaya Transfer': biaya / 100, 'Jumlah Bersih': m.jml / 100, 'Id Pindah': id, 'Akun Pindah': m.akun }, 'pindah dibayarkan terpisah');
        else r.tambah.push(KVT.baris(D, { tgl: x.tgl, rekon: x.rekon, bln: x.bln, akun: x.akun, pos: 'Keluar', jml: m.jml, angId: x.angId, akunPindah: m.akun, idPindah: id, cb: x.cb, ket: x.ket, kvId: x.kvId, alasan: 'pindah dibayarkan terpisah' }));
        KVS.sisi(D, r, m, x.akun, id); if (m.biaya) KVT.set(r, m, { 'Biaya Transfer': 0, 'Jumlah Bersih': m.jml / 100 }, 'biaya transfer'); });
      return gabung(r);
    }
    if (a.jenis === 'gabung') {   // beberapa ↔ beberapa di tanggal yang sama, jumlah sama: dibagi berurutan; tiap potongan = satu pasangan (Id Pindah sendiri)
      const r = { ubah: [], tambah: [], hapusBaris: [] }, info = [], X = a.xs.slice().sort((p, q) => q.jml - p.jml), M = a.ms.slice().sort((p, q) => q.jml - p.jml), semua = X.concat(M); KVT.cekKunci(D, semua);
      if (X.reduce((s, t) => s + t.jml, 0) !== M.reduce((s, t) => s + t.jml, 0)) throw new Error('Jumlah kedua sisi tidak sama.');
      semua.forEach((t) => KVS.lepas(D, r, KVT.lawan(D, t).filter((s) => !semua.includes(s)), info));
      // potongan: cocokkan nominal yang persis sama dulu, sisanya dibagi berurutan
      const sisaX = new Map(X.map((t) => [t, t.jml])), sisaM = new Map(M.map((t) => [t, t.jml])), P = [];
      X.forEach((x) => { const m = M.find((y) => sisaM.get(y) === y.jml && y.jml === x.jml && sisaX.get(x) === x.jml); if (m) { P.push([x, m, x.jml]); sisaX.set(x, 0); sisaM.set(m, 0); } });
      let i = 0, j = 0; const XL = X.filter((t) => sisaX.get(t)), ML = M.filter((t) => sisaM.get(t));
      while (i < XL.length && j < ML.length) { const v = Math.min(sisaX.get(XL[i]), sisaM.get(ML[j])); P.push([XL[i], ML[j], v]); sisaX.set(XL[i], sisaX.get(XL[i]) - v); sisaM.set(ML[j], sisaM.get(ML[j]) - v); if (!sisaX.get(XL[i])) i++; if (!sisaM.get(ML[j])) j++; }
      const pertama = new Set();
      const tulis1 = (t, lawan, v, id) => { const V = { Jumlah: v / 100, 'Biaya Transfer': 0, 'Jumlah Bersih': v / 100, 'Akun Pindah': lawan, 'Id Pindah': id };
        const ang = t.pindah ? t.angId : KVB.angPindah(D, t.pos, t.akun, lawan);
        if (!pertama.has(t)) { pertama.add(t); KVT.set(r, t, Object.assign(V, t.pindah ? {} : Object.assign(KVT.isiAng(D.angBy[ang] || {}), { 'Id Pinjaman': '' })), 'pindah dibayar gabungan'); }
        else r.tambah.push(KVT.baris(D, { tgl: t.tgl, rekon: t.rekon, bln: t.bln, akun: t.akun, pos: t.pos, jml: v, angId: ang, akunPindah: lawan, idPindah: id, cb: t.cb, ket: t.ket, kvId: t.kvId, alasan: 'pindah dibayar gabungan' })); };
      P.forEach(([x, m, v]) => { const id = MZ.uid('P'); tulis1(x, m.akun, v, id); tulis1(m, x.akun, v, id); });
      return gabung(r);
    }
    const r = { ubah: [], tambah: [], hapusBaris: [] }, t = a.x, keluar = t.pos === 'Keluar', jml = keluar ? t.bersih : t.jml;
    if (a.jenis === 'samakan') { KVT.set(r, a.m, { Jumlah: jml / 100, 'Biaya Transfer': 0, 'Jumlah Bersih': jml / 100 }, 'samakan sisi lawan'); return gabung(r); }
    const id = t.idPindah || MZ.uid('P'), pos = keluar ? 'Masuk' : 'Keluar'; KVT.cekKunci(D, [t, { akun: t.akunPindah, rekon: MZ.ymOfTgl(t.tgl) }]); KVT.set(r, t, { 'Id Pindah': id }, 'pasangan pindah');
    r.tambah.push(KVT.baris(D, { tgl: t.tgl, akun: t.akunPindah, pos, jml, angId: KVB.angPindah(D, pos, t.akunPindah, t.akun), akunPindah: t.akun, idPindah: id, cb: t.cb, alasan: 'sisi lawan pindah' })); gabung(r);
  });
  R.hapusBaris = Object.values(dh); R.ubah = Object.values(u).filter((o) => !dh[o.row]); return { R: KVT.angBaru(D, R), dobel: R.hapusBaris.length };
};

/* "jadikan pindah ke m1" dari laci transaksi (bukan pindah ke akun yang sama). V = nilai baris t yang sedang disusun.
   Hasil objek {R, info, tandai} bila selesai di sini (keputusan saja), atau undefined (V sudah berisi Id Pindah; pemanggil menulis t). */
KVS.pindahKe = function (D, R, t, V, o, info) {
  const { akun, m1, tgl, bersih, lw } = o;
  if (t.pindah) KVS.lepas(D, R, lw, info);
  // baris lawan yang persis cocok (nominal sama, ≤ 3 hari): pilihan pengguna = konfirmasi, langsung dipasangkan
  const s = KVT.sisiAda(D, { akun: m1, lawan: akun, pos: t.pos === 'Keluar' ? 'Masuk' : 'Keluar', jml: bersih, tgl, kecuali: t });
  if (!s && KVS.cukupTandai(D, t, m1)) {   // tidak ada pasangan & akun lawan berkoran: keputusan saja (tanpa catatan sementara); Susun menyambungkan
    Object.assign(V, KVT.isiAng(D.angBy[KVB.angPindah(D, t.pos, akun, m1)] || {}), { 'Akun Pindah': m1, 'Id Pindah': '', 'Id Pinjaman': '' });
    info.push(KVS.PESAN_TANDAI(m1)); KVT.set(R, t, V); const dh0 = new Set(R.hapusBaris.map((h) => h.row)); R.ubah = R.ubah.filter((u) => !dh0.has(u.row));
    return { R: KVT.angBaru(D, R), info, tandai: [t.id] };
  }
  const id = (s && s.idPindah) || MZ.uid('P');
  Object.assign(V, KVT.isiAng(D.angBy[KVB.angPindah(D, t.pos, akun, m1)] || {}), { 'Akun Pindah': m1, 'Id Pindah': id, 'Id Pinjaman': '' });
  if (s) { KVS.sisi(D, R, s, akun, id); info.push('Dipasangkan dengan ' + s.akun + ' ' + MZ.tglLabel(s.tgl) + (s.pindah ? '' : ' (sekarang "' + (s.subj || 'tanpa subjek') + '", ikut menjadi pindah)') + '.'); }
  else { const b = KVT.baris(D, { tgl, akun: m1, pos: t.pos === 'Keluar' ? 'Masuk' : 'Keluar', jml: bersih, angId: KVB.angPindah(D, t.pos === 'Keluar' ? 'Masuk' : 'Keluar', akun, m1), akunPindah: akun, idPindah: id, cb: t.cb, alasan: 'sisi lawan pindah' });
    KVT.cekKunci(D, [{ akun: m1, rekon: b.values['Bulan Rekon'] }]); R.tambah.push(b); info.push('Sisi ' + (t.pos === 'Keluar' ? 'masuk' : 'keluar') + ' di ' + m1 + ' dicatat' + (D.koranAkun[m1] ? ' sementara sampai korannya diimpor' : '') + '.'); }
};
/* catat manual Pindah: sisi yang sudah ada (mis. dari koran) dipakai, tidak dibuat dobel. Sisi keluar dari koran + akun tujuan berkoran = keputusan saja. */
KVS.catatPindah = function (D, R, C, o, info) {
  const { ke, biaya, ket } = o;
  // sisi yang sudah ada (mis. dari koran) dipasangkan, tidak dibuat dobel
  const eK = KVT.sisiAda(D, { akun: C.akun, lawan: ke, pos: 'Keluar', jml: C.jml, tgl: C.tgl }), eM = KVT.sisiAda(D, { akun: ke, lawan: C.akun, pos: 'Masuk', jml: C.jml - biaya, tgl: C.tgl });
  if (eK && !eM && KVS.cukupTandai(D, eK, ke)) {   // keputusan saja; Susun memasangkan
    KVS.tandai(D, R, eK, ke); KVT.set(R, eK, Object.assign({ 'Biaya Transfer': biaya / 100, 'Jumlah Bersih': (eK.jml - biaya) / 100 }, C.bukti ? { Bukti: [eK.bukti, C.bukti].filter(Boolean).join('\n') } : {}, ket && !eK.ket ? { Keterangan: ket } : {}), 'pasangan pindah');
    info.push('Sisi ' + C.akun + ' sudah ada dari koran — ditandai pindah, tidak dibuat dobel.', KVS.PESAN_TANDAI(ke));
    return { R: KVT.angBaru(D, R), info, ada: [eK], tandai: [eK.id] };
  }
  const id = (eK && eK.idPindah) || (eM && eM.idPindah) || MZ.uid('P');
  if (eK) { KVS.sisi(D, R, eK, ke, id); KVT.set(R, eK, Object.assign({ 'Biaya Transfer': biaya / 100, 'Jumlah Bersih': (eK.jml - biaya) / 100 }, C.bukti ? { Bukti: [eK.bukti, C.bukti].filter(Boolean).join('\n') } : {}, ket && !eK.ket ? { Keterangan: ket } : {}), 'pasangan pindah'); }
  else R.tambah.push(KVT.baris(D, { tgl: C.tgl, akun: C.akun, pos: 'Keluar', jml: C.jml, biaya, angId: KVB.angPindah(D, 'Keluar', C.akun, ke), akunPindah: ke, idPindah: id, ket, bukti: C.bukti }));
  if (eM) KVS.sisi(D, R, eM, C.akun, id);
  else R.tambah.push(KVT.baris(D, { tgl: C.tgl, akun: ke, pos: 'Masuk', jml: C.jml - biaya, angId: KVB.angPindah(D, 'Masuk', C.akun, ke), akunPindah: C.akun, idPindah: id, ket }));
  if (eK || eM) info.push((eK && eM ? 'Kedua sisi sudah ada' : 'Sisi ' + (eK ? C.akun : ke) + ' sudah ada' + ((eK || eM).kvId ? ' dari koran' : '')) + ' — dipasangkan, tidak dibuat dobel.');
  return { R: KVT.angBaru(D, R), info, ada: [eK, eM].filter(Boolean) };
};
/* impor (KVB.rencana): baris koran yang dipilih Pindah → satukan Id dengan sisi lawan yang sudah jadi transaksi dari koran,
   atau catat sisi lawan di akun TANPA koran. Akun lawan berkoran: menunggu (Susun yang menyambungkan). T = baris Transaksi baru. */
KVS.sisiImpor = function (D, R, T, x, k, sudah) {
  // sisi lawan "sementara" (tanpa Konversi Item Id) — dihitung di saldo akun lawan sampai korannya datang lalu ditautkan
  const baris = T.find((t) => t.values['Konversi Item Id'] === x.kvId), id = baris && baris.values['Id Pindah'];
  if (!id || sudah[id + '|' + k.akunPindah] || !D.akunBy[k.akunPindah]) return;
  const posL = x.pos === 'Keluar' ? 'Masuk' : 'Keluar', rekonL = MZ.ymOfTgl(x.tgl);
  if (KV.terkunci(D, k.akunPindah, rekonL)) throw new Error(k.akunPindah + ' ' + MZ.ymLabel(rekonL, 1) + ' dikunci — sisi lawan pindah tidak bisa dicatat.');
  // sisi lawannya sudah jadi transaksi dari koran → satukan Id Pindah, jangan buat catatan sementara (dulu: tercatat dobel)
  { const n = x.jml - (x.pos === 'Keluar' && k.biaya ? k.biaya : 0), s = D.trx.filter((t) => t.kvId && t.pindah && t.akun === k.akunPindah && t.akunPindah === x.akun && t.pos === posL && t.jml === n && !sudah['T|' + t.id] && Math.abs(MZ.hariSelisih(t.tgl, x.tgl)) <= KVT.hariPindah(D, x.akun, k.akunPindah) && !D.trx.some((l) => l !== t && l.kvId && l.kvId !== x.kvId && l.idPindah && l.idPindah === t.idPindah))
    .sort((a, b) => Math.abs(MZ.hariSelisih(a.tgl, x.tgl)) - Math.abs(MZ.hariSelisih(b.tgl, x.tgl)))[0];
    if (s) { sudah['T|' + s.id] = 1; if (s.idPindah) baris.values['Id Pindah'] = s.idPindah; else kvbUbah(R, s, 'Id Pindah', id, 'pasangan pindah'); return; } }
  if (D.koranAkun[k.akunPindah]) return;   // akun lawan punya koran: menunggu korannya, tidak dibuat catatan sementara
  const ang = D.angBy[KVB.angPindah(D, posL, x.akun, k.akunPindah)] || {}, jL = x.jml - (x.pos === 'Keluar' && k.biaya ? k.biaya : 0);   // sisi lawan = nominal bersih (biaya di sisi keluar)
  R.tambah.push({ sheet: 'Transaksi', alasan: 'sementara ' + x.kvId, values: { Id: MZ.uid('T'), Tanggal: x.tgl, 'Bulan Rekon': rekonL, 'Bulan Transaksi': KV.ymAng(x.tgl), Akun: k.akunPindah, 'Anggaran Id': ang.id || '',
    Pos: posL, Kategori: ang.kat || '', Subkategori: ang.sub || '', Subjek: ang.subj || '', Objek: ang.obj || '', Kelompok: ang.kel || '', 'Merchant Id': '', Merchant: '',
    Jumlah: jL / 100, 'Biaya Transfer': 0, 'Jumlah Bersih': jL / 100, Keterangan: '', 'Catatan Bank': x.cb, 'Akun Pindah': x.akun, Bukti: '', 'Id Pindah': id, 'Id Pinjaman': '', 'Konversi Item Id': '' } });
  sudah[id + '|' + k.akunPindah] = 1;
};
/* ubah massal "Jadikan pindah ke <ke>": tiap baris koran ditandai (keputusan); Susun menyambungkan, menunggu, atau mencatat sisi akun tanpa koran.
   Catatan manual, pecahan, bulan terkunci, dan akun yang sama dilewati. */
KVS.massalPindah = function (D, L, ke) {
  const R = kvtR(), ids = [], LW = { kunci: new Set(), manual: new Set(), pecahan: new Set(), sama: new Set(), sudah: new Set() }, it = (t) => KVT.item(D, t);
  if (!D.akunBy[ke]) throw new Error('Akun tujuan tidak dikenal.');
  L.forEach((t) => {
    if (KV.terkunci(D, t.akun, t.rekon)) return LW.kunci.add(it(t));
    if (t.akun === ke) return LW.sama.add(it(t));
    if (t.pindah && t.akunPindah === ke) return LW.sudah.add(it(t));
    if (!t.kvId) return LW.manual.add(it(t));
    if (KVT.pecahan(D, t)) return LW.pecahan.add(it(t));
    if (ids.includes(t.id)) return; KVS.tandai(D, R, t, ke); ids.push(t.id);
  });
  const lewat = {}; Object.keys(LW).forEach((x) => { lewat[x] = LW[x].size; });
  return { R: KVT.angBaru(D, R), n: ids.length, tandai: ids, lewat };
};
/* pratinjau untuk konfirmasi: apa yang dilakukan Susun pada baris yang ditandai, sesudah R diterapkan */
KVS.pratinjau = function (raw, R, ids, cfg) {
  const raw2 = MZ.terapkanLokal(raw, R), D2 = MZ.bangun(raw2), s = KVS.susun(raw2, D2), out = [], semua = (a) => [a.x, a.m].concat(a.ms || [], a.xs || []).filter(Boolean);
  if (!(cfg && cfg.susun) && s.info.sem) out.push('Pindah belum pernah disusun di perangkat ini — buka halaman Pindah lalu Susun agar tersambung.');
  (ids || []).forEach((id) => { const t = s.D2.trx.find((x) => x.id === id); if (!t) return; const a = s.auto.find((a) => semua(a).some((u) => u.id === id)), z = s.sisa.find((z) => z.t.id === id);
    if (a) { const L = semua(a).filter((u) => u.id !== id && u.akun !== t.akun); out.push(L.length ? 'Dipasangkan dengan ' + L.map((u) => u.akun + ' ' + MZ.tglLabel(u.tgl) + (u.pindah ? '' : ' (sekarang "' + (u.subj || 'tanpa subjek') + '", ikut menjadi pindah)')).join(', ') + '.' : 'Sisi di ' + t.akunPindah + ' dicatat.'); }
    else if (z) out.push('Pasangannya belum ketemu di koran ' + (z.lawan || '?') + ' — muncul di halaman Pindah untuk diputuskan.');
    else if (t.akunPindah && !KVT.tercakup(s.D2, t.akunPindah, t.tgl)) out.push('Koran ' + t.akunPindah + ' belum mencakup ' + MZ.tglLabel(t.tgl) + ': menunggu, tersambung sendiri saat korannya diimpor.'); });
  return out;
};
/* keadaan baris yang ditandai, sesudah disimpan (Susun sudah berjalan di jalur sesudah simpan) */
KVS.statusTandai = function (D, ids) {
  return (ids || []).map((id) => { const t = D.trx.find((x) => x.id === id); if (!t || !t.pindah) return '';
    const L = KVT.lawan(D, t).filter((s) => s.akun === t.akunPindah);
    if (L.length) return 'Tersambung dengan ' + L.map((s) => s.akun + ' ' + MZ.tglLabel(s.tgl)).join(', ') + '.';
    return KVT.tercakup(D, t.akunPindah, t.tgl) ? 'Pasangannya belum ketemu di koran ' + t.akunPindah + ' — lihat halaman Pindah.' : 'Menunggu koran ' + t.akunPindah + '; tersambung sendiri saat korannya diimpor.'; }).filter(Boolean);
};
