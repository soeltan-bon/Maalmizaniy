/* ===== KVY · Pelengkap (2 Jan 2027) — logika murni =====
   Sheet opsional "Pelengkap": satu baris = satu pesanan dari file (riwayat Gojek, GoPay lain, tabel) atau teks Shopee yang ditempel. Sama di semua perangkat.
   Pelengkap TIDAK PERNAH dihitung sebagai uang: hanya memberi isi & kategori pada transaksi yang sudah ada di koran.
   Kolom Status & Id Transaksi = cuplikan saat terakhir diproses; di aplikasi statusnya selalu dihitung ulang dari data terbaru.
   Data = sisa isian (layanan, asal, tujuan, …) supaya pencocokan di perangkat lain persis sama. */
/* baris ber-cap = tanpa akun (Excel, teks Shopee): dicocokkan lewat tanggal & nominal ke semua koran */
const KVY = { KOL: ['Id', 'Tanggal', 'Sumber', 'Isi', 'Merchant', 'Nominal', 'Dibayar', 'Status', 'Id Transaksi', 'File', 'Kunci', 'Data'] };
/* kunci pesanan → Id tetap (sama di semua perangkat) */
KVY.id = (k) => { let a = 5381, b = 52711; for (const c of String(k)) { const n = c.codePointAt(0); a = (Math.imul(a, 33) ^ n) >>> 0; b = (Math.imul(b, 31) + n) >>> 0; } return 'PL' + a.toString(36) + b.toString(36); };
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Pelengkap) {
  MZ.SCHEMA.Pelengkap = KVY.KOL.slice(); MZ.OPSIONAL.push('Pelengkap'); if (!KVO.SHEET.includes('Pelengkap')) KVO.SHEET.push('Pelengkap');
  const b5 = MZ.bangun; MZ.bangun = function () { const D = b5.apply(this, arguments), T = D.T.Pelengkap, s = (r, h) => MZ.str(T, r, h), ada = new Set(); D.pel = [];
    if (T && T.col.Id != null) T.rows.forEach((r) => { const id = s(r, 'Id'), k = s(r, 'Kunci'); if (!id || !k || ada.has(k)) return; ada.add(k); let x = {}; try { x = JSON.parse(s(r, 'Data') || '{}'); } catch (e) {}
      D.pel.push(Object.assign({}, x, { _r: r._r, s: 1, id, k, tgl: MZ.tgl(MZ.cell(T, r, 'Tanggal')) || '', sumber: s(r, 'Sumber'), ket: s(r, 'Isi'), merch: s(r, 'Merchant'), sen: Math.abs(MZ.sen(MZ.cell(T, r, 'Nominal')) || 0), bayar: s(r, 'Dibayar'), stL: s(r, 'Status'), trx: s(r, 'Id Transaksi'), f: s(r, 'File'), file: s(r, 'File') })); });
    return D; };
}
KVY.urut = (a, b) => String(a.tgl).localeCompare(String(b.tgl)) || (a.u || 0) - (b.u || 0) || a.id.localeCompare(b.id);   // u = urutan di filenya
/* sesi perangkat + isi sheet → satu daftar. Yang sudah ada di sheet selalu mengikuti sheet; pesanan yang baru ada di perangkat ini tetap */
KVY.gabung = (pel, rows) => { const K = new Set(pel.map((r) => r.k)); return pel.map((r) => Object.assign({}, r)).concat((rows || []).filter((r) => !r.s && !K.has(r.k))).sort(KVY.urut); };
/* pesanan dari teks yang ditempel (Shopee) → baris pelengkap. H = KVR.cocokTeks */
KVY.dariTeks = function (H) {
  const out = [], ada = new Set(), isi = (p, trx) => { if (!(p.jml > 0)) return; const t = MZ.norm(p.teks || p.ket).slice(0, 60), k = 'SH|' + p.jml + '|' + t + '|' + (p.tgl || ''); if (ada.has(k)) return; ada.add(k); out.push({ k, id: KVY.id(k), cap: 1, sumber: 'Shopee', f: 'Teks Shopee', file: 'Teks Shopee', tgl: p.tgl || '', sen: p.jml, ket: p.ket || '', teks: p.teks && p.teks !== p.ket ? String(p.teks).slice(0, 200) : '', merch: p.toko || '', bayar: '', trx: trx || '' }); };
  H.hasil.forEach((o) => isi(o.p, o.id)); H.ganda.concat(H.tak).forEach((p) => isi(p, '')); return out;
};
/* data tanpa transaksi yang sudah dipakai pesanan lain */
KVY.tanpa = (D, pakai) => Object.assign(Object.create(D), { trx: D.trx.filter((t) => !pakai.has(t.id)) });
KVY.pesan = (r) => ({ y: r.id, jml: r.sen, ket: r.ket, teks: r.teks || r.ket, tgl: r.tgl, toko: r.merch, kat: r.kat || '' });
/* ---------- nasib tiap pesanan ----------
   rows = semua baris; M = KVC.cocok untuk baris file; B = KVR.baris(D) → [{ r, st, g, why, t, bln, calonL, gabung }]
   g: 'ok' sudah · 'pilih' transaksinya ketemu, kategorinya belum · 'belum' · 'luar' (tidak perlu dicari pasangannya) */
KVY.KET = { ok: 'Sudah', pilih: 'Pilih kategori', belum: 'Belum', luar: 'Tidak dihitung' };
KVY.daftar = function (D, rows, M, B) {
  const by = {}, tr = {}, out = [], pakai = new Set(); (M || []).forEach((o) => { by[o.r.id] = o; if (o.t) pakai.add(o.t.id); (o.ts || []).forEach((t) => pakai.add(t.id)); }); D.trx.forEach((t) => { tr[t.id] = t; });
  const dr = (t) => !D.angBy[t.angId] || KVC.isDr(D, t.angId), nilai = (r, t) => (t.pindah ? { st: 'pindah', g: 'belum', why: 'transaksinya tercatat pindah antar akun', t } : !dr(t) ? { st: 'lengkap', g: 'ok', why: '', t } : KV.terkunci(D, t.akun, t.rekon) ? { st: 'kunci', g: 'belum', why: 'bulannya dikunci', t } : { st: 'kategori', g: 'pilih', why: '', t });
  const teks = [], isi = (r, o) => out.push(Object.assign({ r, bln: o.t ? o.t.bln : r.tgl ? KV.ymAng(r.tgl) : '' }, o));
  rows.forEach((r) => {
    if (r.cap) { const t = r.trx && tr[r.trx]; if (t) { pakai.add(t.id); isi(r, nilai(r, t)); } else teks.push(r); return; }
    if (r.saldo) return isi(r, { st: 'saldo', g: 'luar', why: 'dibayar dari saldo GoPay itu sendiri' });
    const o = by[r.id]; if (!o) return isi(r, { st: 'dobel', g: 'luar', why: 'sama dengan pesanan di riwayat Gojek' });
    if (o.st === 'abaikan') return isi(r, { st: 'abaikan', g: 'luar', why: 'dibayar saldo e-wallet atau diabaikan' });
    if (o.st === 'catat' || o.st === 'pecah') return isi(r, { st: 'lengkap', g: 'ok', why: '', t: o.t || D.trx.find((t) => t.kvId === (o.k || {}).id) });
    if (o.st === 'cocok') return isi(r, o.dariPindah ? { st: 'pindah', g: 'belum', why: 'tercatat pindah ke ' + o.t.akunPindah + ', padahal dibayar langsung', t: o.t } : Object.assign(nilai(r, o.t), o.gabung ? { gabung: o.gabung.n } : {}));
    isi(r, { st: o.st, g: 'belum', t: o.t, why: ({ 'belum-trx': 'korannya belum dikategorikan', peta: 'cara bayarnya belum dikenal', kunci: 'bulannya dikunci', pindah: 'transaksinya tercatat pindah antar akun' })[o.st] || (/belum diimpor/.test(o.why || '') ? 'koran ' + (o.akun || 'akunnya') + ' bulan itu belum diimpor' : 'nominalnya tidak ada di koran') }); });
  let H = null; const dekat = (a, b) => !b || Math.abs(MZ.hariSelisih(a, b)) <= ATURAN.HARI_COCOK, tk = {}; D.trx.forEach((t) => { if (t.kvId) tk[t.kvId] = t; });
  // tidak ada transaksi yang bisa dipakai, tetapi nominalnya ada di koran: sebutkan akunnya dan kenapa
  const dimana = (p) => { if (!p.tgl || p.calon) return ''; const k = D.konv.filter((x) => x.debet === p.jml && dekat(x.tgl, p.tgl)).sort((a, b) => Math.abs(MZ.hariSelisih(a.tgl, p.tgl)) - Math.abs(MZ.hariSelisih(b.tgl, p.tgl)))[0], t = k && tk[k.id]; return !k ? '' : !t ? 'ada di koran ' + k.akun + ' ' + MZ.tglLabel(k.tgl) + ', belum dikategorikan' : t.pindah ? 'ada di ' + k.akun + ' ' + MZ.tglLabel(k.tgl) + ', tercatat pindah ke ' + (t.akunPindah || 'akun lain') : ''; };
  if (teks.length) { const E = KVY.tanpa(D, pakai); H = KVR.cocokTeks(E, (B || KVR.baris(D)).filter((b) => !pakai.has(b.id)), teks.map(KVY.pesan)); const k = {}; H.hasil.forEach((o) => { k[o.p.y] = { st: 'siap', g: 'belum', why: 'transaksinya ketemu, tekan Proses ulang', t: tr[o.id] }; }); H.ganda.forEach((p) => { k[p.y] = { st: 'ganda', g: 'belum', why: 'beberapa transaksi bernominal sama, pilih satu', calonL: ((C) => (C.some(dr) ? C.filter(dr) : C))(E.trx.filter((t) => t.pos === 'Keluar' && !t.pindah && t.kvId && t.bersih === p.jml && dekat(t.tgl, p.tgl) && !KV.terkunci(D, t.akun, t.rekon) && !H.isi[t.id])).map((t) => t.id).slice(0, 4) }; }); H.tak.forEach((p) => { k[p.y] = { st: 'tak', g: 'belum', why: dimana(p) || p.sebab, calonL: p.calon ? [p.calon] : [] }; });
    teks.forEach((r) => isi(r, k[r.id] || { st: 'dobel', g: 'luar', why: 'pesanan yang sama sudah ada' })); }
  const U = { pilih: 0, belum: 1, ok: 2, luar: 3 }; out.sort((a, b) => U[a.g] - U[b.g] || ((b.t || b.r).tgl || '').localeCompare((a.t || a.r).tgl || '') || a.r.id.localeCompare(b.r.id)); out.H = H; return out;
};
KVY.stTeks = (o) => (o.g === 'belum' || o.g === 'luar' ? KVY.KET[o.g] + ': ' + o.why : KVY.KET[o.g]);
/* per bulan × sumber: { ym, s: { sumber: { n, ok } }, dr } · dr = belanja di koran yang masih "Belum dirinci". ym '' = pesanan tanpa tanggal */
KVY.rekap = function (L, bln) {
  const G = {}, S = {}, b = (ym) => (G[ym] = G[ym] || { ym, s: {}, dr: 0 }); L.forEach((o) => { if (o.g === 'luar') return; S[o.r.sumber] = 1; const c = b(o.bln), x = c.s[o.r.sumber] = c.s[o.r.sumber] || { n: 0, ok: 0 }; x.n++; if (o.g === 'ok') x.ok++; }); (bln || []).forEach((x) => { b(x.ym).dr = x.n; });
  return { sumber: Object.keys(S).sort(), B: Object.values(G).sort((x, y) => (y.ym || '0').localeCompare(x.ym || '0')) };
};
/* baris baru dari file → sesi: kunci sama = isinya diperbarui bila berubah (tautan transaksinya tetap). → { baru, ubah } */
KVY.masuk = function (rows, L) { const by = Object.fromEntries(rows.map((r) => [r.k, r])); let baru = 0, ubah = 0;
  L.forEach((r) => { const x = by[r.k]; if (!x) { r.u = rows.length + 1; rows.push(r); by[r.k] = r; baru++; return; } const V = ['ket', 'teks', 'merch', 'kat'].filter((h) => r[h] && r[h] !== (x[h] || '') && !(h === 'teks' && x.kat)); if (V.length) { V.forEach((h) => { x[h] = r[h]; }); x.ganti = 1; ubah++; } }); return { baru, ubah }; };
/* ---------- tulis ---------- */
KVY.LUAR = new Set(['_r', 's', 'ganti', 'id', 'k', 'tgl', 'sumber', 'ket', 'merch', 'sen', 'bayar', 'stL', 'trx', 'f', 'file']);
/* baris yang belum ada di sheet ditambah; Status & Id Transaksi yang berubah diperbarui. Tidak menyentuh sheet lain */
KVY.rencana = function (D, L) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, lama = Object.fromEntries((D.pel || []).map((r) => [r.k, r]));
  const data = (r) => { const x = {}; Object.keys(r).forEach((h) => { if (!KVY.LUAR.has(h) && r[h] !== '' && r[h] != null && r[h] !== false) x[h] = r[h]; }); return Object.keys(x).length ? JSON.stringify(x) : ''; };
  L.forEach((o) => { const r = o.r, st = KVY.stTeks(o), tx = r.cap ? r.trx || '' : (o.t || {}).id || '', a = lama[r.k];
    if (!a) { R.tambah.push({ sheet: 'Pelengkap', alasan: 'pelengkap', values: { Id: r.id, Tanggal: r.tgl, Sumber: r.sumber, Isi: r.ket, Merchant: r.merch, Nominal: r.sen / 100, Dibayar: r.bayar, Status: st, 'Id Transaksi': tx, File: r.f || r.file || '', Kunci: r.k, Data: data(r) } }); return; }
    if (r.ganti) [['Isi', a.ket, r.ket], ['Merchant', a.merch, r.merch], ['Data', data(a), data(r)]].forEach(([kolom, l, b]) => { if (l !== b) R.ubah.push({ sheet: 'Pelengkap', row: a._r, kolom, lama: l, baru: b, alasan: 'isi pelengkap' }); });
    [['Status', a.stL, st], ['Id Transaksi', a.trx, tx]].forEach(([kolom, l, b]) => { if (l !== b) R.ubah.push({ sheet: 'Pelengkap', row: a._r, kolom, lama: l, baru: b, alasan: 'status pelengkap' }); }); });
  return { R, n: R.tambah.length, nU: R.ubah.length };
};
KVY.rencanaHapus = (D, file) => ({ ubah: [], tambah: [], hapusBaris: (D.pel || []).filter((r) => r.f === file).map((r) => ({ sheet: 'Pelengkap', row: r._r, alasan: 'file pelengkap dihapus' })) });
/* nomor e-wallet yang pernah dipilih "pelengkap saja": diingat lewat baris yang tersimpan */
KVY.ingatNo = (rows, no) => !!no && (rows || []).some((r) => r.gp === no);
if (typeof module !== 'undefined') module.exports = KVY;
