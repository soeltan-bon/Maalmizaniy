/* ===== KVB · Konversi-B (uji) — baris koran → Transaksi; logika murni, tanpa DOM/jaringan; bisa diuji di Node =====
   - antrean: baris Konversi yang belum punya transaksi (tautan = kolom Konversi Item Id), per akun-bulan
   - klasifikasi: IMPOR.klasifikasi v8.6 (aturan bawaan · merchant · riwayat · tinjau), tetapi PINDAH diputuskan oleh KV.pindah
     (satu mesin untuk tampilan Konversi-A dan untuk transaksi yang ditulis)
   - rencana: IMPOR.rencana v8.6 + sisi lawan "sementara" untuk pindah yang menunggu koran lawan + kunci per akun-bulan
   - timpa: transaksi ikut koran baru (tautan, tanggal, catatan bank, nominal diperbarui); baris yang hilang → transaksinya dihapus
   - hapus/kosongkan: transaksi dari koran itu + sisi lawan sementara ikut dihapus
   - cek: syarat lolos uji (dihitung ulang dari sheet, bukan dari ingatan aplikasi) */
const KVB = {};

/* tautan SAH: Konversi Item Id ada di sheet Konversi UJI, akun & arah sama, tanggal selisih ≤ 3 hari.
   Transaksi yang disalin dari file lama (id dari impor lain) tidak dihitung tertaut walau kolomnya terisi. */
KVB.sah = (D, t) => { const k = t.kvId && D.konvBy[t.kvId]; return !!k && k.akun === t.akun && t.pos === (k.kredit > 0 ? 'Masuk' : 'Keluar') && !!t.tgl && Math.abs(MZ.hariSelisih(k.tgl, t.tgl)) <= ATURAN.HARI_COCOK; };
/* transaksi per Konversi Item Id (hanya tautan sah) */
KVB.tertaut = function (D) {
  if (D._kvbT) return D._kvbT;
  const m = {}; D.trx.forEach((t) => { if (KVB.sah(D, t)) (m[t.kvId] = m[t.kvId] || []).push(t); });
  return (D._kvbT = m);
};
/* tanggal koran pertama di UJI: transaksi sebelum tanggal ini = RIWAYAT (dipakai mengajari klasifikasi) */
KVB.batas = (D) => D.konv.reduce((m, k) => (k.tgl && (!m || k.tgl < m) ? k.tgl : m), '');
/* pisahkan transaksi: buatan uji (tautan sah + sisi lawan sementaranya) · riwayat (sebelum koran pertama) · manual (dicatat di menu Transaksi,
   tanpa Konversi Item Id → nanti ditautkan ke koran) · LAMA di periode koran (Konversi Item Id dari impor lain → bentrok) */
KVB.pisah = function (D) {
  if (D._kvbP) return D._kvbP;
  const T = KVB.tertaut(D), sah = new Set(), idP = new Set();
  Object.values(T).forEach((L) => L.forEach((t) => { sah.add(t.id); if (t.pindah && t.idPindah) idP.add(t.idPindah); }));
  const uji = new Set(sah); D.trx.forEach((t) => { if (!sah.has(t.id) && !KVB.sah(D, t) && t.pindah && t.idPindah && idP.has(t.idPindah) && !t.kvId) uji.add(t.id); });
  const b = KVB.batas(D), riwayat = [], lama = [], manual = [];
  D.trx.forEach((t) => { if (uji.has(t.id)) return; if (b && t.tgl && t.tgl < b) riwayat.push(t); else if (t.kvId) lama.push(t); else manual.push(t); });
  return (D._kvbP = { uji, riwayat, lama, manual, batas: b });
};
/* hapus transaksi LAMA di periode koran (salinan file lama yang akan bentrok/dobel dengan transaksi dari koran UJI) */
KVB.rencanaHapusLama = function (D) {
  const P = KVB.pisah(D), kunci = P.lama.filter((t) => KV.terkunci(D, t.akun, t.rekon));
  return { R: { ubah: [], tambah: [], hapusBaris: P.lama.filter((t) => !kunci.includes(t)).map((t) => ({ sheet: 'Transaksi', row: t._r, alasan: 'transaksi lama di periode koran UJI' })) }, n: P.lama.length - kunci.length, kunci: kunci.length };
};
/* per dokumen: jumlah baris koran, yang sudah bertransaksi, yang belum */
KVB.status = function (D) {
  const T = KVB.tertaut(D), o = {};
  D.konv.forEach((k) => { const s = o[k.doc] = o[k.doc] || { baris: 0, sudah: 0, belum: 0, trx: 0 }; s.baris++; const n = (T[k.id] || []).length; if (n) { s.sudah++; s.trx += n; if (T[k.id].some((t) => KVM.tanpaKat(D, t)) && !KV.terkunci(D, k.akun, k.rekon)) s.belum++; } else s.belum++; });
  return o;
};

/* antrean baris koran tanpa transaksi; f = { akun: [..] | '', yms: [..] | '' }. Akun-bulan terkunci tidak ikut. */
KVB.antrean = function (D, f) {
  f = f || {}; const T = KVB.tertaut(D), L = [], kunci = {};
  D.konv.forEach((k) => {
    if (T[k.id] || !k.akun || !(k.kredit || k.debet)) return;
    if (f.akun && f.akun.length && !f.akun.includes(k.akun)) return;
    if (f.yms && f.yms.length && !f.yms.includes(k.rekon)) return;
    if (KV.terkunci(D, k.akun, k.rekon)) { kunci[k.doc] = (kunci[k.doc] || 0) + 1; return; }
    const sen = k.kredit > 0 ? k.kredit : -k.debet;
    L.push({ kvId: k.id, doc: k.doc, akun: k.akun, rekon: k.rekon, tgl: k.tgl, cb: k.cb, ket: '', sen, baru: false });
  });
  L.sort((a, b) => a.tgl.localeCompare(b.tgl) || a.kvId.localeCompare(b.kvId));
  L.forEach((x, i) => { x.n = i; x.pos = x.sen > 0 ? 'Masuk' : 'Keluar'; x.jml = Math.abs(x.sen); });
  return { L, terkunci: kunci };
};

/* subjek pindah sesuai jenis akun (sama dengan v8.6): e-wallet bila ada tampungan, kartu kredit bila ada kartu, selain itu bank ke bank */
/* angka tanpa "Rp" untuk teks alasan (keputusan tampilan Konversi-A) */
KVB.angka = (sen) => MZ.rp(sen).replace(/^-?Rp\s?/, (m) => (m[0] === '-' ? '−' : ''));
KVB.angPindah = function (D, pos, a1, a2) {
  const T = [a1, a2].map((n) => KVM.tipe(D.akunBy[n])), L = D.ang.filter((a) => (a.pos === pos || a._dua) && MZ.isPindahKat(a.kat)), cari = (j) => L.find((a) => KVM.jenisSubjek(a.subj) === j);
  return ((T.includes('ewallet') && cari('ewallet')) || (T.includes('tunai') && cari('tunai')) || (T.some((t) => ['tunai', 'tampung', 'ewallet'].includes(t)) && cari('ewallet')) || (T.includes('kartu') && cari('kartu')) || (!T.some((t) => ['kartu', 'tunai', 'tampung', 'ewallet'].includes(t)) && cari('bank')) || L[0] || {}).id || '';
};

/* peta Konversi Item Id → pasangan pindah dari KV.pindah */
KVB.petaPindah = function (D) {
  const m = {}; KV.pindah(D).forEach((p) => { if (p.kKeluar) m[p.kKeluar.id] = p; if (p.kMasuk) m[p.kMasuk.id] = p; });
  return m;
};

/* lokapasar: satu catatan bank ("SHOPEE …") dipakai untuk barang apa saja → keputusan lama TIDAK boleh menular ke belanja berikutnya.
   Aturan kata kunci di sheet Merchant (dibuat sadar oleh pengguna) tetap berlaku. */
KVB.LOKAPASAR = ATURAN.RE.LOKAPASAR;
/* belanja kartu yang tercatat pindah ke rekening bank/kartu, padahal koran rekening itu sudah mencakup tanggalnya dan tidak punya baris masuk yang pas.
   Biasanya menular dari riwayat catatan bank yang mirip. Hasil: Set kvId. Tidak dipakai mengajari klasifikasi. */
KVB.lawanLengkap = (D, akun, tgl) => { const a = D.akunBy[akun], s = new Date(Date.parse(tgl + 'T00:00:00Z') + 4 * 864e5).toISOString().slice(0, 10); return !!a && ['bank', 'kartu'].includes(a.jenis) && KVT.tercakup(D, akun, tgl) && KVT.tercakup(D, akun, s); };
KVB.nyasar = function (D) {
  if (D._kvbNy) return D._kvbNy; const PP = KVB.petaPindah(D), T = KVB.tertaut(D), S = new Set();
  D.trx.forEach((t) => { if (!t.pindah || !t.kvId || t.pos !== 'Keluar' || (D.akunBy[t.akun] || {}).jenis !== 'kartu' || (T[t.kvId] || []).length !== 1) return; const p = PP[t.kvId]; if ((!p || p.status === 'tidak-ketemu') && KVB.lawanLengkap(D, t.akunPindah, t.tgl)) S.add(t.kvId); });
  return (D._kvbNy = S);
};
/* klasifikasi: keputusan pindah dari KV.pindah dipasang lebih dulu, sisanya oleh mesin v8.6 */
KVB.klasifikasi = function (D, L, pemilik) {
  IMPOR.pemilik = pemilik || [];
  // riwayat = transaksi sebelum koran pertama + transaksi buatan uji; salinan lama di periode koran tidak ikut (ujinya jujur, tidak "menyontek")
  const P0 = KVB.pisah(D), NY = KVB.nyasar(D), Dk = Object.assign({}, D, { trx: D.trx.filter((t) => !(t.kvId && NY.has(t.kvId)) && (P0.uji.has(t.id) || (P0.batas && t.tgl && t.tgl < P0.batas)) && (t.pindah || !KVB.LOKAPASAR.test(t.cb || '')) && !KVM.tanpaKat(D, t)) });
  const PP = KVB.petaPindah(D), T = KVB.tertaut(D), diL = {}, pre = {}, pakaiT = {};
  L.forEach((x) => { diL[x.kvId] = x; });
  // sudah dicatat manual (menu Transaksi): akun, arah, nominal sama, ≤ 3 hari → ditautkan; kategori & keterangan pengguna tetap
  const manBy = {};
  L.forEach((x) => {
    const m = P0.manual.filter((t) => !pakaiT[t.id] && t.akun === x.akun && t.pos === x.pos && t.jml === x.jml && Math.abs(MZ.hariSelisih(t.tgl, x.tgl)) <= ATURAN.HARI_COCOK).sort((a, b) => Math.abs(MZ.hariSelisih(a.tgl, x.tgl)) - Math.abs(MZ.hariSelisih(b.tgl, x.tgl)))[0];
    if (!m) return; pakaiT[m.id] = 1; manBy[x.n] = m;
    pre[x.n] = { tier: 'tautkan', jenis: 'tautkan', trxId: m.id, r: m._r, angId: m.angId, akunPindah: m.akunPindah, merch: m.merch || '', jmlLama: null, why: 'sudah dicatat manual ' + MZ.tglLabel(m.tgl) + ': ' + (m.pindah ? 'pindah ' + (m.pos === 'Keluar' ? 'ke ' : 'dari ') + m.akunPindah : m.subj || 'transaksi') };
  });
  L.forEach((x) => {
    const p = PP[x.kvId]; if (!p || pre[x.n]) return;
    const keluar = x.pos === 'Keluar', lawanK = keluar ? p.kMasuk : p.kKeluar, lawan = keluar ? p.ke : p.dari;
    const dasar = { jenis: 'Pindah', angId: KVB.angPindah(D, x.pos, x.akun, lawan), akunPindah: lawan, merch: '' };
    if (p.biaya) dasar.biaya = p.biaya;   // selisih pasangan = Biaya Transfer di sisi keluar (v8.6)
    // dibayarkan terpisah (kartu utama + tambahan): disimpan sebagai pindah tanpa sisi sementara, lalu Susun memecah sisi keluarnya
    if (p.pecah && p.pecah.i != null) { delete dasar.biaya; pre[x.n] = Object.assign(dasar, { tier: 'pindah', tanpaSementara: true, why: keluar ? 'dibayarkan ' + p.pecah.n + ' kali di koran ' + lawan + ' (jumlahnya pas) — dipecah otomatis' : 'bagian dari transfer ' + p.dari + ' ' + KVB.angka(p.kKeluar.debet) + ' (dibayarkan ' + p.pecah.n + ' kali)' }); return; }
    if (p.status === 'lengkap') {
      const y = diL[lawanK.id], my = y && manBy[y.n]; if (my && !my.pindah) return;   // sisi lawannya dicatat manual sebagai bukan pindah
      if (my) { pre[x.n] = Object.assign(dasar, { tier: 'ragu', why: 'sisi ' + lawan + ' dicatat manual sebagai pindah, nominalnya berbeda — cek' }); return; }
      const tl = T[lawanK.id] || [], tp = tl.find((t) => t.pindah);
      const tg = ' ' + MZ.tglLabel(lawanK.tgl) + (p.biaya ? ' · biaya transfer ' + KVB.angka(p.biaya) : '');
      if (y) pre[x.n] = Object.assign(dasar, { tier: 'pindah', pas: y.n, why: 'pasangan koran ' + lawan + tg });
      else if (tp) {
        // sisi ini dulu dicatat "sementara" dari koran lawan → cukup ditautkan & disesuaikan dengan koran
        const sem = D.trx.find((t) => !t.kvId && P0.uji.has(t.id) && !pakaiT[t.id] && t.akun === x.akun && t.pindah && t.idPindah && t.idPindah === tp.idPindah);
        if (sem) { pakaiT[sem.id] = 1; pre[x.n] = { tier: 'tautkan', jenis: 'tautkan', trxId: sem.id, r: sem._r, angId: sem.angId, akunPindah: sem.akunPindah, jmlLama: sem.jml !== x.jml ? sem.jml : null, biaya: p.biaya || 0, lawanId: tp.id, why: 'menggantikan catatan sementara dari koran ' + lawan + (p.biaya ? ' · biaya transfer ' + KVB.angka(p.biaya) : '') }; }
        else pre[x.n] = Object.assign(dasar, { tier: 'pindah', idPindah: tp.idPindah, why: 'pasangan transaksi ' + lawan + tg });
      } else if (tl.length) pre[x.n] = Object.assign(dasar, { tier: 'ragu', why: 'baris pasangannya di ' + lawan + ' sudah dicatat bukan sebagai pindah — cek' });
      else pre[x.n] = Object.assign(dasar, { tier: 'pindah', tanpaSementara: true, why: 'pasangan koran ' + lawan + tg + ' (sisi itu dibuat saat korannya diproses)' });
    } else if (p.status === 'menunggu') pre[x.n] = Object.assign(dasar, { tier: 'pindah', sementara: true, why: 'menunggu koran ' + lawan + ' — tersambung sendiri saat korannya diimpor' + (p.biaya ? ' ' + KVB.angka(x.jml - p.biaya) + ' · biaya transfer ' + KVB.angka(p.biaya) : '') });
    else pre[x.n] = Object.assign(dasar, { tier: 'ragu', why: 'catatan bank menyebut ' + lawan + ', tetapi barisnya tidak ada di koran ' + lawan });
  });
  const U = IMPOR.klasifikasi(Dk, L, pre);
  // riwayat berkata "pindah ke X", tetapi koran X sudah lengkap di tanggal itu dan pasangannya tidak ada: jangan diputuskan sendiri. Baris keluar di kartu = belanja, kategorinya dipilih
  L.forEach((x) => { const u = U[x.n]; if (!u || pre[x.n] || u.jenis !== 'Pindah' || !['riwayat', 'ragu'].includes(u.tier) || !u.akunPindah || PP[x.kvId] || !KVB.lawanLengkap(D, u.akunPindah, x.tgl)) return;
    const why = 'catatan bank yang mirip pernah dicatat pindah ' + (x.pos === 'Keluar' ? 'ke ' : 'dari ') + u.akunPindah + ', tetapi di koran ' + u.akunPindah + ' tidak ada baris yang pas';
    if (x.pos === 'Keluar' && (D.akunBy[x.akun] || {}).jenis === 'kartu') U[x.n] = { tier: 'ragu', jenis: x.pos, angId: '', merch: MZ.kanonMerchant(D, IMPOR.namaTebak(x.cb)), why }; else Object.assign(u, { tier: 'ragu', why }); });
  L.forEach((x) => { const u = U[x.n]; if (u && u.tier === 'ragu' && !u.angId && u.jenis !== 'Pindah' && KVB.LOKAPASAR.test(x.cb)) u.why = 'belanja online: isinya berbeda-beda — pilih subjeknya, lalu lengkapi dari CSV'; });
  // top up GoPay ke nomor orang lain = pengeluaran, bukan pindah ke GoPay sendiri (v8.6: "keluarga")
  const G = KV.akunGopay(D), nomG = G ? KV.nomorGopay(D.konv, G) : '';
  if (G) L.forEach((x) => { const u = U[x.n]; if (u && !pre[x.n] && u.jenis === 'Pindah' && u.akunPindah === G && KV.TOPUP_GOPAY.test(x.cb) && !KV.topupGopay(x.cb, nomG))
    U[x.n] = { tier: 'ragu', why: 'top up GoPay ke nomor lain — bukan pindah, pilih subjek pengeluarannya' }; });
  // kartu/bank membayar Gojek langsung (bukan TOP UP) dan tidak ada baris masuknya di koran GoPay = pengeluaran, walau riwayat lama bilang pindah
  if (G && D.koranAkun[G]) L.forEach((x) => { const u = U[x.n]; if (u && !pre[x.n] && x.pos === 'Keluar' && u.jenis === 'Pindah' && u.akunPindah === G && KVC.GOJ_RE.test(x.cb) && !KV.TOPUP_GOPAY.test(x.cb) && KVT.tercakup(D, G, x.tgl))
    U[x.n] = KVB.dr(D, x); });
  // belanja Shopee/Tokopedia dari kartu/bank: langsung pengeluaran, tidak lagi lewat akun tampungan tanpa koran (dulu: rinciannya tidak terbaca Pelengkap)
  L.forEach((x) => { const u = U[x.n]; if (u && !pre[x.n] && x.pos === 'Keluar' && u.jenis === 'Pindah' && KVC.TOKO_RE.test(x.cb) && !KVP.RE_MASUK.test(x.cb) && (D.akunBy[u.akunPindah] || {}).jenis === 'tampungan' && !D.koranAkun[u.akunPindah])
    U[x.n] = KVB.dr(D, x); });
  // aturan berbatas nominal (mis. "ke 461 nama-<=20rb"): di dalam batas = menang atas riwayat & tebakan pindah yang belum punya pasangan; di luar batas = riwayat dari aturan itu tidak dipakai
  const B = KVM.aturan(D).filter((m) => m.batas && m.kata.length >= 3 && KVR.jelas(m) && D.angBy[m.angId] && !MZ.isPindahKat(D.angBy[m.angId].kat)).sort((p, q) => q.kata.length - p.kata.length);
  if (B.length) L.forEach((x) => { const u = U[x.n]; if (!u || u.tier === 'tautkan' || u.pas != null || u.idPindah || /^aturan bawaan/.test(u.why || '')) return; const C = B.filter((m) => (!m.arah || m.arah === x.pos) && IMPOR.cocokKata(m.kata, x.cb)); if (!C.length) return;
    const m = C.find((z) => KVM.dalamBatas(z, x.jml)); if (m) U[x.n] = { tier: 'aturan', jenis: x.pos, angId: m.angId, merch: m.nama, merchId: m.id, why: 'aturan "' + m.kk + '"' };
    else if (u.tier === 'riwayat' && C.some((z) => z.angId === u.angId)) U[x.n] = { tier: 'ragu', why: 'nominalnya di luar batas aturan "' + C[0].kk + '" — pilih kategorinya' }; });
  // tanpa riwayat & tanpa kata kunci: NAMA merchant sebagai kata kunci (kata utuh, ≥ 4 huruf), hanya bila merchant itu punya satu subjek yang ada
  const N = KVB.namaMerchant(D);
  L.forEach((x) => { const u = U[x.n]; if (!u || u.tier !== 'ragu' || u.angId || u.jenis === 'Pindah') return;
    const hit = N.filter((m) => (!m.arah || m.arah === x.pos) && IMPOR.cocokKata(m.kata, x.cb)).sort((p, q) => q.kata.length - p.kata.length)[0];
    if (hit) Object.assign(u, { tier: 'aturan', jenis: x.pos, angId: hit.angId, merch: hit.nama, merchId: hit.id, why: 'nama merchant "' + hit.nama + '"' }); });
  // perantara (Gojek/GoPay, toko online) dibayar dari kartu/bank: isinya tidak diketahui dari koran → Belum dirinci, dirinci di Transaksi › Rincian. Riwayat & merchant tidak dipakai
  L.forEach((x) => { const u = U[x.n]; if (u && ['ragu', 'riwayat', 'tebak', 'aturan'].includes(u.tier) && !/^aturan "/.test(u.why || '') && !pre[x.n] && x.pos === 'Keluar' && (D.akunBy[x.akun] || {}).jenis !== 'tampungan' && (KVC.GOJ_RE.test(x.cb) || KVC.TOKO_RE.test(x.cb)) && !KV.TOPUP_GOPAY.test(x.cb) && !KVP.RE_MASUK.test(x.cb)) U[x.n] = KVB.dr(D, x); });
  // merchant ikut diisi dari kata kunci, walau kategorinya datang dari riwayat
  L.forEach((x) => { const u = U[x.n]; if (!u || pre[x.n] || u.merch || x.nm || !['ragu', 'riwayat', 'aturan', 'tebak'].includes(u.tier)) return; const m = KVM.merchantDari(D, { cb: x.cb, pos: x.pos, jml: x.jml, angId: u.angId, pindah: u.jenis === 'Pindah' }); if (m) { u.merch = m.nama; u.merchId = m.id; } });
  KVM.lengkapiUsul(D, L, U, pre);
  return U;
};
/* nama merchant yang aman dipakai sebagai kata kunci: ≥ 4 huruf, satu subjek, subjeknya ada di Anggaran */
KVB.namaMerchant = function (D) {
  const by = {}; D.merch.forEach((m) => { const k = MZ.norm(m.nama || ''); if (k.length < 4 || m.batas || /\d/.test(m.kata || '') || KVR.umum(k) || KVR.perantara(k)) return; (by[k] = by[k] || []).push(m); });
  return Object.keys(by).map((k) => { const L = by[k], ids = [...new Set(L.map((m) => m.angId).filter(Boolean))];
    return ids.length === 1 && D.angBy[ids[0]] ? { kata: k, angId: ids[0], nama: L[0].nama, id: L[0].id, arah: L.every((m) => m.arah && m.arah === L[0].arah) ? L[0].arah : '' } : null; }).filter(Boolean);
};
/* diagnosis sheet Merchant: kenapa kata kunci tidak terpakai */
KVB.diagMerchant = function (D) {
  const M = D.merch, kw = MZ.bentrokKata(D);
  return { total: M.length, tanpaKata: M.filter((m) => !m.kata).length, hilang: M.filter((m) => m.angId && !D.angBy[m.angId]).length, tanpaSubjek: M.filter((m) => !m.angId).length,
    bentrok: M.filter((m) => (m.alt || [m]).some((z) => z.kata && MZ.bentrokArah(kw, z, z.arah))).length, contohHilang: [...new Set(M.filter((m) => m.angId && !D.angBy[m.angId]).map((m) => m.nama + ' → ' + m.angId))].slice(0, 8) };
};

/* kelompok tinjau (v8.6) */
KVB.kelompok = (L, U) => IMPOR.kelompok(L, U);

const kvbKolom = (t) => ({ Tanggal: t.tgl, 'Bulan Rekon': t.rekonRaw === '' || t.rekonRaw == null ? '' : t.rekon, 'Bulan Transaksi': t.bln, 'Catatan Bank': t.cb, Jumlah: t.jml / 100, 'Biaya Transfer': (t.biaya || 0) / 100, 'Jumlah Bersih': t.bersih / 100, 'Konversi Item Id': t.kvId });
/* tetapkan nilai akhir satu sel: ganti usulan ubah yang sudah ada untuk baris+kolom itu, atau tambahkan bila nilainya memang berubah */
const kvbTetap = (R, t, kolom, baru, alasan) => { const e = R.ubah.find((u) => u.sheet === 'Transaksi' && u.row === t._r && u.kolom === kolom); if (e) { e.baru = baru; e.alasan = alasan; } else kvbUbah(R, t, kolom, baru, alasan); };
/* biaya transfer pindah: sisi keluar Jumlah = koran, Biaya Transfer = selisih, Jumlah Bersih = yang diterima sisi lawan */
const kvbBiaya = (R, t, jml, biaya) => { kvbTetap(R, t, 'Biaya Transfer', biaya / 100, 'biaya transfer pindah'); kvbTetap(R, t, 'Jumlah Bersih', (jml - biaya) / 100, 'biaya transfer pindah'); };
const kvbUbah = (R, t, kolom, baru, alasan) => { const lama = kvbKolom(t)[kolom]; if (String(lama == null ? '' : lama) !== String(baru)) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom, lama, baru, alasan }); };

/* rencana tulis Transaksi. K = keputusan per x.n (bentuk v8.6), U = usulan klasifikasi (untuk pasangan pindah di L) */
/* belanja Gojek/toko online dari kartu/bank: "Belum dirinci" (bukan pindah ke tampungan, bukan antrean review) */
KVB.dr = (D, x) => { const j = KVC.jenisDr(x.cb), a = KVC.angDr(D, j); return { tier: 'dirinci', jenis: 'Keluar', angId: a.id, drJ: j, merch: j === 'toko' ? '' : 'Gojek', why: (j === 'toko' ? 'belanja online' : 'Gojek/GoPay') + ' dibayar langsung — dirinci di Transaksi › Rincian' }; };
KVB.rencana = function (D, L, K, U, aturanBaru, waktu) {
  const K2 = {};
  L.forEach((x) => {
    const k = K[x.n]; if (!k) return; const c = K2[x.n] = Object.assign({}, k), u = U && U[x.n];
    // pasangan dalam antrean yang sama: tetap satu Id Pindah bila kedua sisi masih pindah ke arah masing-masing
    if (c.jenis === 'Pindah' && u && u.pas != null && c.akunPindah === u.akunPindah) c.pas = u.pas; else delete c.pas;
    if (c.jenis === 'Pindah' && u && u.idPindah && c.akunPindah === u.akunPindah) c.idPindah = u.idPindah;
    if (c.jenis === 'Pindah' && u && c.akunPindah === u.akunPindah) { if (u.sementara) c.sementara = true; if (u.tanpaSementara) c.tanpaSementara = true; if (u.biaya) c.biaya = u.biaya; } else if (c.jenis === 'Pindah') delete c.biaya;
  });
  L.forEach((x) => { const c = K2[x.n]; if (c && c.pas != null) { const cy = K2[c.pas]; if (!cy || cy.jenis !== 'Pindah' || cy.akunPindah !== x.akun) delete c.pas; } });
  // kunci: tidak boleh menulis transaksi pada akun-bulan yang terkunci
  const kunci = L.filter((x) => K2[x.n] && K2[x.n].jenis !== 'lewati' && KV.terkunci(D, x.akun, x.rekon));
  if (kunci.length) throw new Error(kunci[0].akun + ' ' + MZ.ymLabel(kunci[0].rekon, 1) + ' dikunci — buka kuncinya dulu.');
  const R = IMPOR.rencana(D, [], L, K2, aturanBaru, waktu);
  const T = R.tambah.filter((t) => t.sheet === 'Transaksi'), sudah = {};
  T.forEach((t) => { if (!t.values['Konversi Item Id']) sudah[t.values['Id Pindah'] + '|' + t.values.Akun] = 1; });
  const byId = {}; D.trx.forEach((t) => { byId[t.id] = t; });
  L.forEach((x) => {
    const k = K2[x.n]; if (!k) return;
    if (k.jenis === 'tautkan') {
      // catatan sementara → ikut koran: tanggal, bulan rekon, catatan bank (Konversi Item Id & Jumlah sudah oleh v8.6)
      const t = byId[k.trxId]; if (!t) return;
      if (t.tgl !== x.tgl) { kvbUbah(R, t, 'Tanggal', x.tgl, 'ikut koran'); kvbUbah(R, t, 'Bulan Transaksi', KV.blnBaru(t, x.tgl), 'ikut koran'); }
      kvbUbah(R, t, 'Bulan Rekon', x.rekon, 'ikut koran'); kvbUbah(R, t, 'Catatan Bank', x.cb, 'ikut koran');
      // pindah dengan biaya: sisi keluar memikul biayanya, sisi masuk = nominal bersih
      if (k.biaya) {
        const lw = byId[k.lawanId];
        if (x.pos === 'Keluar') kvbBiaya(R, t, x.jml, k.biaya);
        else if (lw && lw.pos === 'Keluar') kvbBiaya(R, lw, lw.jml, lw.jml - x.jml);
      }
      return;
    }
    // baris baru sisi keluar dari pasangan berbiaya
    if (k.jenis === 'Pindah' && k.biaya && x.pos === 'Keluar') {
      const b = R.tambah.find((t) => t.sheet === 'Transaksi' && t.values['Konversi Item Id'] === x.kvId);
      if (b) { b.values['Biaya Transfer'] = k.biaya / 100; b.values['Jumlah Bersih'] = (x.jml - k.biaya) / 100; }
    }
    // sisi masuk berbiaya yang lawan keluarnya sudah tercatat (tanpa biaya) → perbaiki sisi keluar itu
    if (k.jenis === 'Pindah' && k.biaya && x.pos === 'Masuk' && k.idPindah) {
      const lw = D.trx.find((t) => t.idPindah === k.idPindah && t.pos === 'Keluar' && t.akun === k.akunPindah);
      if (lw && lw.bersih !== x.jml) kvbBiaya(R, lw, lw.jml, lw.jml - x.jml);
    }
    if (k.jenis !== 'Pindah' || k.pas != null || k.idPindah || k.tanpaSementara) return;
    KVS.sisiImpor(D, R, T, x, k, sudah);   // pasangan/sisi lawan: kvs.js
  });
  // pinjaman yang dipilih sendiri di pecahan (Kategorikan) menang atas tebakan IMPOR.rencana
  L.forEach((x) => { const k = K2[x.n]; if (!k || k.jenis !== 'pecah' || !x.kvId) return; const pakai = new Set();
    k.bagian.forEach((b) => { const r = R.tambah.find((t) => t.sheet === 'Transaksi' && !pakai.has(t) && t.values['Konversi Item Id'] === x.kvId && t.values['Anggaran Id'] === b.angId); if (!r) return; pakai.add(r); r.values['Id Pinjaman'] = KVT.pinjPecahan(D, b, null, k.merch, x.cb); }); });
  // "Belum dirinci" yang baru dibuat ikut ditulis ke Anggaran, dari jalur simpan mana pun
  const pk = new Set(R.tambah.filter((t) => t.sheet === 'Transaksi').map((t) => t.values['Anggaran Id'])); D.ang.filter((a) => a._dr && a._baru && pk.has(a.id) && !R.tambah.some((t) => t.sheet === 'Anggaran' && t.values['Anggaran Id'] === a.id)).forEach((a) => R.tambah.unshift({ sheet: 'Anggaran', alasan: 'Belum dirinci', values: { 'Anggaran Id': a.id, Pos: a.pos, Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj, Kelompok: a.kel } }));
  return R;
};

/* transaksi yang ikut terhapus bila baris koran (ids) dihapus: transaksinya + sisi lawan sementara (tanpa koran) dengan Id Pindah sama */
KVB.trxIkut = function (D, kvIds) {
  const T = KVB.tertaut(D), L = [].concat(...kvIds.map((id) => T[id] || [])), ids = new Set(L.map((t) => t.id)), sem = [], U = KVB.pisah(D).uji;
  L.forEach((t) => { if (!t.pindah || !t.idPindah) return; D.trx.forEach((s) => { if (!s.kvId && U.has(s.id) && s.idPindah === t.idPindah && !ids.has(s.id)) { ids.add(s.id); sem.push(s); } }); });
  return { trx: L, sem };
};
/* transaksi tersimpan yang diganti (dipecah / jadi pindah / diproses ulang): Keterangan & Bukti ikut ke transaksi penggantinya;
   Id Pinjaman ikut hanya bila subjeknya tetap. R = rencana yang sudah berisi transaksi pengganti (tambah). */
KVB.bawaCatatan = function (D, R, kvIds) {
  const T = KVB.tertaut(D), polos = (s) => String(s || '').replace(/\s*\(pecahan \d+\/\d+\)\s*$/, '').trim();
  kvIds.forEach((id) => {
    const L = T[id] || []; if (!L.length) return;
    const B = R.tambah.filter((t) => t.sheet === 'Transaksi' && t.values['Konversi Item Id'] === id), bukti = [...new Set(L.map((t) => t.bukti).filter(Boolean))].join('\n');
    B.forEach((b, i) => {
      const v = b.values, t = L[i] || L[0], ket = polos(t.ket), akhiran = (/\(pecahan \d+\/\d+\)\s*$/.exec(v.Keterangan || '') || [''])[0];
      if (ket && !polos(v.Keterangan)) v.Keterangan = [ket, akhiran].filter(Boolean).join(' ');
      if (bukti && !v.Bukti && i === 0) v.Bukti = bukti;
      if (t.bln && t.tgl === v.Tanggal && !MZ.isPindahKat(v.Kategori)) v['Bulan Transaksi'] = t.bln;   // pengecualian "Untuk bulan" ikut
      if (t.tag && !v.Tag) v.Tag = t.tag;
      if (t.klaim && !v.Klaim && !MZ.isPindahKat(v.Kategori)) v.Klaim = t.klaim;
      if (t.idPinjaman && !v['Id Pinjaman'] && t.angId === v['Anggaran Id']) v['Id Pinjaman'] = t.idPinjaman;
    });
  });
  return R;
};
/* kosongkan transaksi satu/lebih dokumen (uji ulang). Ditolak bila ada yang terkunci, termasuk sisi lawan sementara. */
KVB.rencanaKosongkan = function (D, docIds) {
  const alasan = [], kv = D.konv.filter((k) => docIds.includes(k.doc)).map((k) => k.id), I = KVB.trxIkut(D, kv);
  docIds.forEach((id) => { const d = D.dokBy[id]; if (d && d.dikunci) alasan.push(d.akun + ' ' + MZ.ymLabel(d.rekon, 1) + ' dikunci.'); });
  I.sem.forEach((s) => { if (KV.terkunci(D, s.akun, s.rekon)) alasan.push('sisi lawan ' + s.akun + ' ' + MZ.ymLabel(s.rekon, 1) + ' dikunci.'); });
  const R = { ubah: [], tambah: [], hapusBaris: I.trx.concat(I.sem).map((t) => ({ sheet: 'Transaksi', row: t._r, alasan: t.kvId || 'sementara' })) };
  return { R, alasan: [...new Set(alasan)], nTrx: I.trx.length, nSem: I.sem.length };
};

/* timpa: baris koran lama ↔ baris koran baru. Yang cocok: transaksinya ditautkan ulang dan disesuaikan;
   yang hilang: transaksinya (+ sisi lawan sementara) dihapus; baris baru tanpa pasangan: masuk antrean. */
KVB.rencanaTimpa = function (D, docId, rows) {
  const T = KVB.tertaut(D), lama = D.konv.filter((k) => k.doc === docId), cb = (s) => MZ.norm(s).replace(/\s+/g, ' ');
  const baru = rows.map((r, n) => ({ id: docId + '-' + String(r.no || n + 1).padStart(3, '0'), tgl: r.tgl, cb: r.cb, sen: r.sen }));
  const pas = {}, pakai = {};
  const tingkat = [
    (k, r) => r.sen === MZ.kvSen(k) && cb(r.cb) === cb(k.cb) && r.tgl === k.tgl,
    (k, r) => r.sen === MZ.kvSen(k) && cb(r.cb) === cb(k.cb) && Math.abs(MZ.hariSelisih(k.tgl, r.tgl)) <= ATURAN.HARI_COCOK,
    (k, r) => r.sen === MZ.kvSen(k) && r.tgl === k.tgl,
    (k, r) => cb(r.cb) === cb(k.cb) && r.tgl === k.tgl && Math.sign(r.sen) === Math.sign(MZ.kvSen(k)) && (T[k.id] || []).length <= 1
  ];
  tingkat.forEach((f) => lama.forEach((k) => { if (pas[k.id]) return; const r = baru.find((b) => !pakai[b.id] && f(k, b)); if (r) { pas[k.id] = r; pakai[r.id] = 1; } }));
  const R = { ubah: [], tambah: [], hapusBaris: [] }, info = { tetap: 0, sesuai: [], hapus: [], baru: baru.filter((b) => !pakai[b.id]).length };
  const hilang = [];
  lama.forEach((k) => {
    const L = T[k.id] || []; if (!L.length) return;
    const r = pas[k.id]; if (!r) { hilang.push(k.id); return; }
    const beda = [];
    if (r.tgl !== k.tgl) beda.push('tanggal'); if (cb(r.cb) !== cb(k.cb)) beda.push('catatan bank'); if (r.sen !== MZ.kvSen(k)) beda.push('nominal');
    L.forEach((t) => {
      kvbUbah(R, t, 'Konversi Item Id', r.id, 'timpa');
      if (r.tgl !== k.tgl) { kvbUbah(R, t, 'Tanggal', r.tgl, 'timpa'); kvbUbah(R, t, 'Bulan Transaksi', KV.blnBaru(t, r.tgl), 'timpa'); }
      if (r.cb !== t.cb && cb(r.cb) !== cb(k.cb)) kvbUbah(R, t, 'Catatan Bank', r.cb, 'timpa');
      if (r.sen !== MZ.kvSen(k)) { const j = Math.abs(r.sen); kvbUbah(R, t, 'Jumlah', j / 100, 'timpa'); kvbUbah(R, t, 'Jumlah Bersih', (j - (t.biaya || 0)) / 100, 'timpa'); }
      // sisi lawan sementara ikut menyesuaikan
      if (t.pindah && t.idPindah && beda.length) D.trx.filter((s) => !s.kvId && KVB.pisah(D).uji.has(s.id) && s.idPindah === t.idPindah && s.id !== t.id).forEach((s) => {
        if (r.tgl !== k.tgl) { kvbUbah(R, s, 'Tanggal', r.tgl, 'timpa (sementara)'); kvbUbah(R, s, 'Bulan Transaksi', KV.blnBaru(s, r.tgl), 'timpa (sementara)'); kvbUbah(R, s, 'Bulan Rekon', MZ.ymOfTgl(r.tgl), 'timpa (sementara)'); }
        // biaya transfer dipikul sisi keluar: sisi masuk = koran − biaya; sisi keluar = koran + biaya (bersih = koran)
        if (r.sen !== MZ.kvSen(k)) { const j = Math.abs(r.sen), keluar = s.pos === 'Keluar', js = keluar ? j + (s.biaya || 0) : j - (t.biaya || 0); kvbUbah(R, s, 'Jumlah', js / 100, 'timpa (sementara)'); kvbUbah(R, s, 'Jumlah Bersih', (keluar ? j : js) / 100, 'timpa (sementara)'); }
      });
    });
    if (beda.length) info.sesuai.push({ kvId: k.id, ke: r.id, tgl: r.tgl, cb: r.cb, beda }); else info.tetap++;
  });
  const I = KVB.trxIkut(D, hilang);
  I.trx.concat(I.sem).forEach((t) => R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'baris koran hilang saat timpa' }));
  info.hapus = I.trx.map((t) => ({ tgl: t.tgl, cb: t.cb, jml: t.jml, pos: t.pos, subj: t.pindah ? 'Pindah ' + (t.pos === 'Keluar' ? '→ ' : '← ') + t.akunPindah : t.subj })); info.nSem = I.sem.length;
  // ubah pada baris yang juga dihapus tidak perlu
  const dh = new Set(R.hapusBaris.map((h) => h.row)); R.ubah = R.ubah.filter((u) => !dh.has(u.row));
  return { R, info };
};
MZ.kvSen = (k) => (k.kredit > 0 ? k.kredit : -k.debet);

/* ---------- baris koran yang tercatat dua kali (transaksi penuh ganda, mis. disimpan dari dua perangkat) ----------
   satu disimpan (yang berkategori/berpasangan), sisanya dihapus; sisi sementara yatim dibereskan Susun */
KVB.dobel = function (D) {
  const T = KVB.tertaut(D), L = [], kunci = [], R = { ubah: [], tambah: [], hapusBaris: [] };
  const nilai = (t) => (t.angId && !KVC.isDr(D, t.angId) ? 8 : 0) + (t.pindah && t.idPindah && D.trx.some((s) => s !== t && s.idPindah === t.idPindah) ? 4 : 0) + (t.ket ? 2 : 0) + (t.merch ? 1 : 0);
  Object.keys(T).forEach((id) => { const k = D.konvBy[id], ts = T[id]; if (!k || ts.length < 2) return;
    const nom = Math.abs(MZ.kvSen(k)), pos = k.kredit > 0 ? 'Masuk' : 'Keluar';
    if (!ts.every((t) => t.jml === nom && t.pos === pos && t.akun === k.akun)) return;
    if (ts.some((t) => KV.terkunci(D, t.akun, t.rekon))) { kunci.push(k); return; }
    const urut = ts.slice().sort((a, b) => nilai(b) - nilai(a) || a._r - b._r);
    L.push({ k, simpan: urut[0], hapus: urut.slice(1) });
    urut.slice(1).forEach((t) => R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'baris koran ' + id + ' tercatat dua kali' })); });
  return { L, R, kunci };
};
/* penjaga sebelum menulis: transaksi baru untuk baris koran yang sudah punya transaksi (yang tidak ikut dihapus) dibuang */
KVB.jagaDobel = function (D, R, hapusId, jmlId) {   // hapusId / jmlId (Id → Jumlah baru, sen): bila nomor barisnya dari data lain
  const T = KVB.tertaut(D), hapus = new Set(R.hapusBaris.filter((h) => h.sheet === 'Transaksi').map((h) => h.row)), baru = {}; let n = 0;
  const jmlR = {}; R.ubah.forEach((u) => { if (u.sheet === 'Transaksi' && u.kolom === 'Jumlah') jmlR[u.row] = Math.round((+u.baru || 0) * 100); });
  const nilai = (t) => (jmlId && jmlId[t.id] != null ? jmlId[t.id] : !jmlId && jmlR[t._r] != null ? jmlR[t._r] : t.jml);
  R.tambah = R.tambah.filter((x) => { const id = x.sheet === 'Transaksi' && x.values['Konversi Item Id']; if (!id) return true;
    const ada = (T[id] || []).filter((t) => (hapusId ? !hapusId.has(t.id) : !hapus.has(t._r))), nom = D.konvBy[id] ? Math.abs(MZ.kvSen(D.konvBy[id])) : 0;
    // pecahan (transaksi lama yang diperkecil + bagian baru) boleh, asal totalnya tidak melebihi nominal koran; transaksi ganda selalu melebihi
    const sdh = ada.reduce((s, t) => s + nilai(t), 0) + (baru[id] || 0), v = Math.round((+x.values.Jumlah || 0) * 100);
    if (nom ? sdh + v > nom : ada.length) { n++; return false; } baru[id] = (baru[id] || 0) + v; return true; });
  return n;
};

/* ---------- cek lolos uji: dihitung dari isi sheet ---------- */
KVB.cek = function (D) {
  const T = KVB.tertaut(D), st = KVB.status(D), out = [];
  const item = (id, judul, gagal, total, contoh, info) => out.push({ id, judul, ok: !gagal.length, n: gagal.length, total, contoh: gagal.slice(0, 500), info: info || '' });
  // 1. semua baris koran punya transaksi
  const belum = D.konv.filter((k) => !T[k.id] && (k.kredit || k.debet));
  item('lengkap', 'Setiap baris koran punya transaksi', belum.map((k) => ({ doc: k.doc, akun: k.akun, tgl: k.tgl, cb: k.cb, jml: MZ.kvSen(k), teks: 'belum ada transaksi' })), D.konv.length);
  // 2. jumlah transaksi per baris koran = nominal koran (pecahan dijumlahkan), arah & akun sama
  const salah = [];
  Object.keys(T).forEach((id) => {
    const k = D.konvBy[id], L = T[id]; if (!k) return;
    const tot = L.reduce((s, t) => s + t.jml, 0), pos = k.kredit > 0 ? 'Masuk' : 'Keluar', nom = Math.abs(MZ.kvSen(k));
    const sebab = tot !== nom ? 'jumlah ' + MZ.rp(tot) + ' ≠ koran ' + MZ.rp(nom) : L.some((t) => t.pos !== pos) ? 'arah bukan ' + pos : L.some((t) => t.akun !== k.akun) ? 'akun bukan ' + k.akun : '';
    if (sebab) salah.push({ doc: k.doc, kvId: k.id, akun: k.akun, tgl: k.tgl, cb: k.cb, jml: MZ.kvSen(k), teks: sebab });
  });
  item('nominal', 'Jumlah transaksi = nominal baris koran (pecahan dijumlahkan)', salah, Object.keys(T).length);
  // 3. tidak ada transaksi lama (salinan file lama) di periode koran — akan dobel dengan transaksi dari koran UJI
  const PS = KVB.pisah(D);
  item('lama', 'Tidak ada transaksi lama di periode koran UJI (sejak ' + (PS.batas ? MZ.tglLabel(PS.batas) : '—') + ')', PS.lama.map((t) => ({ akun: t.akun, tgl: t.tgl, cb: t.cb || t.ket, jml: t.pos === 'Masuk' ? t.jml : -t.jml, teks: t.kvId ? 'tautan ' + t.kvId + ' tidak cocok dengan koran UJI' : 'tanpa tautan koran' })), D.trx.length,
    PS.riwayat.length + ' transaksi sebelum koran pertama dipakai sebagai riwayat');
  // 4. total per akun-bulan = mutasi koran
  const perDok = {}; D.trx.forEach((t) => { const k = t.kvId && D.konvBy[t.kvId]; if (!k) return; perDok[k.doc] = (perDok[k.doc] || 0) + (t.pos === 'Masuk' ? t.jml : -t.jml); });
  const dokSalah = [];
  Object.keys(st).forEach((doc) => { if (st[doc].belum) return; const mut = D.konv.filter((k) => k.doc === doc).reduce((s, k) => s + MZ.kvSen(k), 0), k0 = D.konv.find((k) => k.doc === doc);
    if ((perDok[doc] || 0) !== mut) dokSalah.push({ doc: doc, akun: k0.akun, tgl: '', cb: MZ.ymLabel(k0.rekon, 1), jml: mut, teks: 'transaksi ' + MZ.rp(perDok[doc] || 0) + ' ≠ mutasi koran ' + MZ.rp(mut) }); });
  item('mutasi', 'Total transaksi per akun-bulan = mutasi koran (kredit − debet)', dokSalah, Object.keys(st).filter((d) => !st[d].belum).length, 'hanya akun-bulan yang semua barisnya sudah bertransaksi');
  // 5. pindah berpasangan
  const P = D.trx.filter((t) => t.pindah && PS.uji.has(t.id)), byId = {}; P.forEach((t) => { if (t.idPindah) (byId[t.idPindah] = byId[t.idPindah] || []).push(t); });
  const pSalah = [];
  P.forEach((t) => {
    const lawan = (byId[t.idPindah] || []).filter((s) => s !== t && s.akun === t.akunPindah && s.pos !== t.pos);
    const sebab = !t.idPindah ? 'tanpa Id Pindah' : !t.akunPindah ? 'akun pindah kosong' : !lawan.length ? (D.koranAkun[t.akunPindah] && !KVT.tercakup(D, t.akunPindah, t.tgl) ? '' : 'sisi ' + t.akunPindah + ' tidak ada') : t.pos === 'Keluar' && lawan.reduce((s, x) => s + x.jml, 0) !== t.bersih ? 'nominal sisi lawan beda' : '';
    if (sebab) pSalah.push({ akun: t.akun, tgl: t.tgl, cb: t.cb, kvId: t.kvId || '', doc: t.kvId && D.konvBy[t.kvId] ? D.konvBy[t.kvId].doc : '', jml: t.pos === 'Masuk' ? t.jml : -t.jml, teks: sebab });
  });
  item('pindah', 'Pindah tercatat 2 baris berpasangan (Id Pindah sama, nominal sama)', pSalah, P.length, 'sisi yang korannya belum diproses dihitung belum berpasangan');
  // 6. subjek & akun valid
  const sSalah = D.trx.filter((t) => PS.uji.has(t.id)).filter((t) => !t.angId || !D.angBy[t.angId] || (t.pindah && !D.akunBy[t.akunPindah]) || !D.akunBy[t.akun])
    .map((t) => ({ akun: t.akun, tgl: t.tgl, cb: t.cb, kvId: t.kvId || '', doc: t.kvId && D.konvBy[t.kvId] ? D.konvBy[t.kvId].doc : '', jml: t.pos === 'Masuk' ? t.jml : -t.jml, teks: !t.angId ? 'subjek kosong' : !D.angBy[t.angId] ? 'subjek ' + t.angId + ' tidak ada di Anggaran' : !D.akunBy[t.akun] ? 'akun tidak ada' : 'akun pindah tidak ada' }));
  item('subjek', 'Setiap transaksi punya subjek (Anggaran Id) dan akun yang ada', sSalah, PS.uji.size);
  // 7. sementara yang mestinya sudah ditautkan: koran akunnya sudah meliputi tanggal itu
  // baris koran yang semestinya menggantikan catatan sementara: pasangan pindah dari sisi bank yang ber-Id Pindah sama
  const PP = KV.pindah(D), bersama = (t) => { const s = D.trx.find((u) => u !== t && u.kvId && u.idPindah && u.idPindah === t.idPindah), p = s && PP.find((q) => q.kKeluar && q.kMasuk && [q.kKeluar.id, q.kMasuk.id].includes(s.kvId));
    const k = p ? (p.kKeluar.akun === t.akun ? p.kKeluar : p.kMasuk) : null; return k && k.akun === t.akun ? k : null; };
  const sem = D.trx.filter((t) => !t.kvId && PS.uji.has(t.id) && D.koranAkun[t.akun]), SS = KVS.sementara(D), sSem = SS.L.concat(SS.kunci)
    .map((t) => { const k = bersama(t); return { akun: t.akun, tgl: t.tgl, cb: t.cb, jml: t.pos === 'Masuk' ? t.jml : -t.jml, kvId: k ? k.id : '', doc: k ? k.doc : '', trxId: t.id, teks: k ? 'catatan sementara lama ' + KVB.angka(t.jml) + ' — dibuang lewat Susun ulang pindah' + (k.kredit && k.kredit !== t.jml ? ' (' + KVB.angka(k.kredit) + ')' : '') : 'koran ' + t.akun + ' sudah ada, tapi baris pasangannya tidak ketemu' }; });
  item('sementara', 'Catatan sementara sudah diganti baris koran bila korannya ada', sSem, sem.length);
  return out;
};

if (typeof module !== 'undefined') module.exports = KVB;
