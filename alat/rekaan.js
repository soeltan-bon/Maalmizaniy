/* ===== uji/alat/rekaan.js · data rekaan untuk potret & coba klik =====
   Semua nama, nomor, dan nominal KARANGAN (bukan data pengguna). Dibangun lewat mesin aplikasi sendiri
   (IMPOR.dokumen → IMPOR.rencana → KVB.klasifikasi → KVB.rencana → KVS.susun), jadi isinya konsisten seperti hasil impor sungguhan.
   Dipakai di halaman uji (Playwright: add_script_tag lalu rekaanMZ()) atau di Node (konteks yang sudah memuat skrip logika).
   rekaanMZ(kini?) → raw { values: {sheet: [[judul…], …]}, formulas: {} }. kini = 'YYYY-MM-DD' (bawaan: hari ini). */
function rekaanMZ(kini) {
  kini = kini || MZ.hariIni();
  const H = (n) => MZ.SCHEMA[n], row = (n, o) => H(n).map((h) => (o[h] != null ? o[h] : ''));
  const rw = { values: {}, formulas: {} }; Object.keys(MZ.SCHEMA).forEach((n) => { rw.values[n] = [H(n).slice()]; });
  const ymK = kini.slice(0, 7).replace('-', ''), bln = [MZ.ymAdd(ymK, -2), MZ.ymAdd(ymK, -1), ymK];   // tiga bulan kalender sampai bulan ini
  const awalTahun = bln[0].slice(0, 4) + '-' + bln[0].slice(4) + '-01';
  [['BCA 1001', 'Bank', 12500000, 1, 500000], ['BCA 2002', 'Bank', 3000000, 2, 0], ['KK 3003', 'Kartu Kredit', -1250000, 3, 0], ['Tunai', 'Tunai', 400000, 4, 0], ['BCA 5005', 'Bank', 2000000, 6, 0], ['Dompet Rekaan', 'Tampungan', 0, 5, 0]]
    .forEach(([a, t, s, u, min]) => rw.values.Akun.push(row('Akun', { Akun: a, Tipe: t, 'Saldo Awal': s, 'Tanggal Saldo Awal': awalTahun, Urutan: u, 'Saldo Minimum': min, Aktif: 'Ya' })));
  const B = (v) => Array(12).fill(v);
  const ANG = [
    ['A01', 'Masuk', 'Pekerjaan', 'Gaji', 'Gaji', '', 'Biasa', B(15000000)],
    ['A02', 'Keluar', 'Belanja', 'Harian', 'Belanja harian', '', 'Biasa', B(3000000)],
    ['A03', 'Keluar', 'Belanja', 'Resto', 'Makan di luar', '', 'Biasa', B(1200000)],
    ['A04', 'Keluar', 'Rumah', 'Utilitas', 'Listrik', '', 'Tagihan', B(650000)],
    ['A05', 'Keluar', 'Rumah', 'Utilitas', 'Internet', '', 'Tagihan', B(400000)],
    ['A06', 'Keluar', 'Pendidikan', 'Sekolah', 'SPP', 'Anak 1', 'Tagihan', B(1750000)],
    ['A07', 'Keluar', 'Transportasi', 'Kendaraan', 'BBM', '', 'Biasa', B(900000)],
    ['A08', 'Keluar', 'Kesehatan', 'Obat', 'Apotek', '', 'Biasa', B(300000)],
    ['A09', 'Keluar', 'Keuangan', 'Bank', 'Biaya admin', '', 'Biasa', B(0)],
    ['A10', 'Keluar', 'Pinjaman', 'Hutang', 'Bayar hutang', '', 'Di luar', B(0)],
    ['A11', 'Masuk', 'Pinjaman', 'Hutang', 'Terima pinjaman', '', 'Di luar', B(0)],
    ['K01', 'Keluar', 'Belanja', '', '', '', 'Pos', B(4500000)], ['K02', 'Keluar', 'Transportasi', '', '', '', 'Pos', B(1000000)], ['K03', 'Keluar', 'Kesehatan', '', '', '', 'Pos', B(400000)],   // baris pos = anggaran per kategori
    ['P01', 'Keluar', 'Pindah Akun', 'Pindah', 'Bank ke Bank', '', 'Di luar', B(0)], ['P02', 'Masuk', 'Pindah Akun', 'Pindah', 'Bank ke Bank', '', 'Di luar', B(0)],
    ['P03', 'Keluar', 'Pindah Akun', 'Pindah', 'Kartu Kredit', '', 'Di luar', B(0)], ['P04', 'Masuk', 'Pindah Akun', 'Pindah', 'Kartu Kredit', '', 'Di luar', B(0)],
    ['P05', 'Keluar', 'Pindah Akun', 'Pindah', 'E-Wallet', '', 'Di luar', B(0)], ['P06', 'Masuk', 'Pindah Akun', 'Pindah', 'E-Wallet', '', 'Di luar', B(0)],
  ];
  const BL = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  ANG.forEach(([id, pos, kat, sub, subj, obj, kel, v]) => { const o = { 'Anggaran Id': id, Pos: pos, Kategori: kat, Subkategori: sub, Subjek: subj, Objek: obj, Kelompok: kel }; BL.forEach((b, i) => { if (v[i]) o[b] = v[i]; }); rw.values.Anggaran.push(row('Anggaran', o)); });
  [['M1', 'A02', 'Toko Sayur Rekaan', 'toko sayur'], ['M2', 'A03', 'Warung Rekaan', 'warung rekaan'], ['M3', 'A04', 'Listrik Rekaan', 'listrik'], ['M4', 'A05', 'Internet Rekaan', 'internet'], ['M5', 'A07', 'SPBU Rekaan', 'spbu'], ['M6', 'A08', 'Apotek Rekaan', 'apotek'], ['M7', 'A06', 'Sekolah Rekaan', 'sekolah'], ['M8', 'A01', 'Kantor Rekaan', 'gaji']]
    .forEach(([id, a, m, k]) => rw.values.Merchant.push(row('Merchant', { 'Merchant Id': id, 'Anggaran Id': a, Merchant: m, 'Kata Kunci': k })));
  // paket tagihan "Rumah bulanan": listrik + internet + iuran (iuran sengaja belum dibayar → lewat tempo)
  rw.values.Anggaran.push(row('Anggaran', { 'Anggaran Id': 'A12', Pos: 'Keluar', Kategori: 'Rumah', Subkategori: 'Iuran', Subjek: 'Iuran lingkungan', Kelompok: 'Tagihan', ...Object.fromEntries(BL.map((b) => [b, 150000])) }));
  [['A04', 650000, 8], ['A05', 400000, 12], ['A12', 150000, 5]].forEach(([a, j, h]) => rw.values.Tagihan.push(row('Tagihan', { 'Id Paket': 'PK1', 'Nama Paket': 'Rumah bulanan', Cara: 'pecah', 'Anggaran Id': a, Jumlah: j, Hari: h, Aktif: 'Ya' })));
  rw.values.Pinjaman.push(row('Pinjaman', { 'Id Pinjaman': 'PJ001', Nama: 'Hutang ke kerabat', Jenis: 'Hutang', 'Pokok Awal': 6000000, 'Tgl Mulai': awalTahun, Akun: 'BCA 1001' }));

  // baris koran per bulan: [hari, catatan bank, jumlah (+ masuk / − keluar)]
  const pola = {
    'BCA 1001': [['01', 'GAJI KANTOR REKAAN', 15000000], ['03', 'TRSF E-BANKING DB 2002 TABUNGAN', -2000000], ['05', 'QR 0012 TOKO SAYUR', -385000], ['08', 'BAYAR LISTRIK PASCABAYAR', -612500],
      ['10', 'PEMBAYARAN KARTU KREDIT 3003', -1250000], ['12', 'INTERNET RUMAH REKAAN', -400000], ['14', 'TRSF KE KERABAT CICILAN', -500000], ['16', 'QR 0044 WARUNG REKAAN', -142000], ['18', 'BIAYA ADM', -15000], ['19', 'TRSF E-BANKING DB 5005 TABUNGAN', -750000]],
    'BCA 5005': [['02', 'SETORAN TUNAI', 500000], ['11', 'BIAYA ADM', -10000], ['19', 'TRSF E-BANKING CR 1001 TABUNGAN', 750000]],   // koran bulan ini belum ada → pindah bulan ini menunggu
    'BCA 2002': [['03', 'TRSF E-BANKING CR 1001 TABUNGAN', 2000000], ['07', 'SEKOLAH REKAAN SPP', -1750000], ['15', 'QR 0091 APOTEK REKAAN', -96000]],
    'KK 3003': [['04', 'SPBU REKAAN 31', -450000], ['09', 'WARUNG REKAAN ONLINE', -230000], ['10', 'PAYMENT THANK YOU', 1250000], ['17', 'SPBU REKAAN 31', -380000],
      ['05', 'GOPAY-GOJEK DKI JAKARTA ID', -68700], ['06', 'GOPAY-GOJEK DKI JAKARTA ID', -21500], ['07', 'GOPAY-GOJEK DKI JAKARTA ID', -29000], ['09', 'GOPAY-GOJEK DKI JAKARTA ID', -99900]],   // Gojek dibayar kartu → Belum dirinci (untuk Pelengkap)
  };
  const doc = (ym, akun, awal, L, sampai) => { const y = ym.slice(0, 4) + '-' + ym.slice(4), rows = L.map(([d, cb, j]) => ({ tgl: y + '-' + d, cb, jml: j }));
    return { bulan: ym, saldoAwal: awal, saldoAkhir: awal + L.reduce((s, x) => s + x[2], 0), rows, dari: y + '-01', sampai: sampai || new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(4), 0)).toISOString().slice(0, 10), kunci: akun.slice(-4), bank: 'BCA', nama: akun.replace(/ /g, '') + '-' + ym + '.pdf', format: /^KK/.test(akun) ? 'BCA Kartu Kredit (PDF)' : 'BCA Tabungan (PDF)', info: /^KK/.test(akun) ? { jatuhTempo: new Date(Date.parse((sampai || new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(4), 0)).toISOString().slice(0, 10)) + 'T00:00:00Z') + 6 * 864e5).toISOString().slice(0, 10), minBayar: 50000 } : {} }; };
  let raw = rw; const saldo = {}; rw.values.Akun.slice(1).forEach((r) => { saldo[r[H('Akun').indexOf('Akun')]] = +r[H('Akun').indexOf('Saldo Awal')]; });
  bln.forEach((ym, bi) => Object.keys(pola).forEach((akun) => { if (akun === 'BCA 5005' && bi === 2) return;
    const akhirBln = bi === 2 ? kini : null, L = pola[akun].filter((x) => !akhirBln || ym.slice(0, 4) + '-' + ym.slice(4) + '-' + x[0] <= kini).map(([d, cb, j]) => [d, cb, Math.round(j * (1 + ((bi + d.length) % 3) * 0.01))]);
    if (!L.length) return; const D0 = MZ.bangun(raw), o = IMPOR.dokumen(D0, doc(ym, akun, saldo[akun], L, akhirBln), akun, null, {});
    if (o.masalah.length) throw new Error('rekaan: ' + akun + ' ' + ym + ': ' + o.masalah.join('; '));
    raw = MZ.terapkanLokal(raw, IMPOR.rencana(D0, [o], [], {}, [], kini + ' 08:00')); saldo[akun] += L.reduce((s, x) => s + x[2], 0); }));
  // kategorikan semua baris koran (bulan terakhir dibiarkan 2 baris belum dikategorikan supaya lonceng & pill terlihat)
  const pilih = (x) => { const cb = x.cb;
    if (/GAJI/.test(cb)) return { jenis: 'Masuk', angId: 'A01', merch: 'Kantor Rekaan' };
    if (/TRSF KE KERABAT/.test(cb)) return { jenis: 'Keluar', angId: 'A10', merch: 'Kerabat', pinj: 'PJ001' };
    if (/BIAYA ADM/.test(cb)) return { jenis: 'Keluar', angId: 'A09', merch: '' };
    return null; };
  { const D = MZ.bangun(raw), L = KVB.antrean(D, {}).L, U = KVB.klasifikasi(D, L, []), K = {}, sisa = L.filter((x) => x.rekon === ymK).slice(-2).map((x) => x.n);
    const pakai = L.filter((x) => !sisa.includes(x.n));
    pakai.forEach((x) => { const u = U[x.n] || {}; K[x.n] = pilih(x) || (u.jenis && (u.angId || u.jenis === 'Pindah') ? Object.assign({}, u) : { jenis: x.pos, angId: x.pos === 'Masuk' ? 'A01' : 'A02', merch: '' }); });
    raw = MZ.terapkanLokal(raw, KVB.rencana(D, pakai, K, U, [], kini + ' 08:05')); }
  { const s = KVS.susun(raw); if (!s.kosong) raw = MZ.terapkanLokal(raw, s.R); }
  // catatan manual tunai
  { const D = MZ.bangun(raw); [[-1, 'Keluar', 45000, 'A03', 'Warung Rekaan', 'kopi'], [-3, 'Keluar', 120000, 'A02', 'Pasar', 'sayur'], [-6, 'Keluar', 60000, 'A07', 'Parkir', '']].forEach(([h, pos, j, a, m, k]) => {
      const tgl = new Date(Date.parse(kini + 'T00:00:00Z') + h * 864e5).toISOString().slice(0, 10);
      raw = MZ.terapkanLokal(raw, KVT.rencanaCatat(MZ.bangun(raw), { pos, tgl, akun: 'Tunai', jml: j * 100, angId: a, merch: m, ket: k }).R); }); }
  return raw;
}
/* pelengkap rekaan: riwayat Gojek yang cocok dengan baris kartu Gojek bulan ini (dibaca seperti PDF Gojek) */
function pelengkapRekaanMZ() {
  const D = S.D, ym = D.konv.filter((k) => /GOJEK/.test(k.cb)).map((k) => k.rekon).sort().pop(), nama = ['Pisang Goreng Rekaan', 'Parkir Mal Rekaan', 'Kopi Rekaan', 'Martabak Rekaan'];
  const rows = D.konv.filter((k) => /GOJEK/.test(k.cb) && k.rekon === ym).map((k, i) => ({ tgl: k.tgl, ref: 'F-' + i, layanan: i === 1 ? 'GoRide' : 'GoFood', dari: nama[i % 4], tujuan: 'Rumah', metode: 'kartu', jml: -k.debet / 100 }));
  const C = kvcSesi(); KVC.tambah(C, KVC.dariGojek({ rows }, 'gojek-rekaan.pdf'), 'gojek-rekaan.pdf'); C.file = ['gojek-rekaan.pdf']; return rows.length;
}
/* Tahap B: Pelengkap dengan pesanan yang perlu perhatian (semua karangan).
   - 68.700 dibayar bersamaan untuk 2 pesanan (40.000 + 28.700) → dipasangkan otomatis;
   - baris ke-2 dan ke-4 (berjauhan 3 hari) TIDAK punya pesanan sendiri; satu pesanan dibayar dengan keduanya → dicari lewat "Cari di koran";
   - pesanan 55.000 & 12.000 tanpa baris koran → "Catat manual" dan "Abaikan". */
function pelengkapRekaanBMZ() {
  const D = S.D, ym = D.konv.filter((k) => /GOJEK/.test(k.cb)).map((k) => k.rekon).sort().pop(), K = D.konv.filter((k) => /GOJEK/.test(k.cb) && k.rekon === ym).sort((a, b) => a.tgl.localeCompare(b.tgl));
  const g = (tgl, ref, layanan, dari, jml) => ({ tgl, ref, layanan, dari, tujuan: 'Rumah', metode: 'kartu', jml: -jml }), y = ym.slice(0, 4) + '-' + ym.slice(4), rp = (k) => k.debet / 100;
  const a1 = Math.round(rp(K[0]) * 0.58), a2 = rp(K[0]) - a1, gab = rp(K[1]) + rp(K[3]);   // dua baris berjauhan 3 hari: tidak dipasangkan otomatis, dicari lewat Cari di koran
  const rows = [g(K[0].tgl, 'B-1', 'GoFood', 'Nasi Rekaan', a1), g(K[0].tgl, 'B-2', 'GoFood', 'Es Teh Rekaan', a2), g(K[2].tgl, 'B-3', 'GoMart', 'Toko Rekaan', gab), g(K[2].tgl, 'B-4', 'GoFood', 'Martabak Rekaan', rp(K[2])),
    g(y + '-13', 'B-5', 'GoFood', 'Sate Rekaan', 55000), g(y + '-14', 'B-6', 'GoRide', 'Parkir Rekaan', 12000)];
  S.kvc = null; const C = kvcSesi(); KVC.tambah(C, KVC.dariGojek({ rows }, 'gojek-rekaan-b.pdf'), 'gojek-rekaan-b.pdf'); C.file = ['gojek-rekaan-b.pdf'];
  return (window.rekB = { gab: Math.round(gab * 100), k1: K[1].id, k2: K[3].id });
}
if (typeof module !== 'undefined' && module.exports) module.exports = { rekaanMZ };
/* talangan ↔ koran: transfer yang masih dipecah ke 2 kategori, talangannya sendiri (a, b), satu talangan belum dibayar (c), dan tag */
function dobelRekaan() {
  S.raw = rekaanMZ(); hitung();   // boleh dipanggil berulang
  let D = S.D; const V = S.raw.values, hT = V.Transaksi[0], isi = (n, o) => V[n].push(V[n][0].map((h) => (o[h] != null ? o[h] : '')));
  if (!hT.includes('Tag')) hT.push('Tag'); const pj = D.pinj.find((p) => p.jenis !== 'Piutang' && !KVL.adaJadwal(p)) || D.pinj.find((p) => p.jenis !== 'Piutang');
  const L = D.trx.filter((t) => t.kvId && KVB.sah(D, t) && t.pos === 'Keluar' && !t.pindah && !t.idPinjaman && !t.biayaTf && t.jml > 2000000 && t.angId && !KVC.isDr(D, t.angId) && !KVT.pecahan(D, t)), a = L.find((t) => MZ.jenisAng(D.angBy[t.angId]) === 'tagihan') || L[0], b = L.find((t) => t.angId !== a.angId), c = L.find((t) => ![a.angId, b.angId].includes(t.angId));
  const catat = (g0, t, jml, x) => { const g = D.angBy[g0]; isi('Transaksi', Object.assign({ Id: 'X', Tanggal: t.tgl, 'Bulan Rekon': t.rekon, 'Bulan Transaksi': t.bln, Akun: KVL.TLG, 'Anggaran Id': g0, Pos: 'Keluar', Kategori: g.kat, Subkategori: g.sub, Subjek: g.subj, Objek: g.obj, Kelompok: g.kel, Merchant: t.merch, Jumlah: jml / 100, 'Jumlah Bersih': jml / 100 }, x)); };
  if (!D.akunBy[KVL.TLG]) isi('Akun', { Akun: KVL.TLG, Tipe: 'Tampungan', 'Saldo Awal': 0, 'Tanggal Saldo Awal': '2020-01-01', Urutan: 90 });
  const j1 = a.jml - 1500000, iJ = hT.indexOf('Jumlah'), iB = hT.indexOf('Jumlah Bersih'), iK = hT.indexOf('Keterangan'), ra = V.Transaksi.find((r) => r[0] === a.id); ra[iJ] = ra[iB] = j1 / 100; ra[iK] = '(pecahan 1/2)';
  catat(b.angId, a, 1500000, { Id: 'T-pc2', Akun: a.akun, 'Konversi Item Id': a.kvId, 'Catatan Bank': a.cb, Keterangan: '(pecahan 2/2)' });
  catat(a.angId, a, j1, { Id: 'TLG-r1-K', 'Id Pinjaman': pj.id, Bukti: 'https://contoh.id/bukti', Tag: 'sekolah' }); catat(b.angId, a, 1500000, { Id: 'TLG-r2-K', 'Id Pinjaman': pj.id });
  const bl = MZ.ymAdd(a.bln, -1), tg = bl.slice(0, 4) + '-' + bl.slice(4) + '-10'; catat(c.angId, { tgl: tg, rekon: bl, bln: bl, merch: c.merch }, 12300000, { Id: 'TLG-r3-K', 'Id Pinjaman': pj.id, Tag: 'jajan' });
  hitung(); S.raw = MZ.terapkanLokal(S.raw, KVL.susunTalangan(S.D, { ubah: [], tambah: [], hapusBaris: [] })); hitung(); return a.kvId;
}
/* data rekaan → struktur X (tanpa Subkategori/Objek; kolom turunan kosong; Tahun 2026 di Anggaran; satu kategori berganti nama) */
function keStrukturX(r) {
  const H = { Anggaran: ['Anggaran Id', 'Pos', 'Kategori', 'Subjek', 'Kelompok', 'Tahun'].concat(MZ.MON),
    Transaksi: ['Id', 'Tanggal', 'Tahun', 'Bulan Transaksi', 'Bulan Rekon', 'Akun', 'Anggaran Id', 'Pos', 'Kategori', 'Subjek', 'Kelompok', 'Tag', 'Id Pindah', 'Akun Pindah', 'Id Pinjaman', 'Nama Pinjaman', 'Kata Kunci', 'Merchant Id', 'Merchant', 'Jumlah', 'Biaya Transfer', 'Jumlah Bersih', 'Keterangan', 'Sumber', 'Status', 'Konversi Item Id', 'Catatan Bank', 'Bukti'] };
  const o = { values: Object.assign({}, r.values), formulas: {} };
  Object.keys(H).forEach((n) => { const h = r.values[n][0]; o.values[n] = [H[n].slice()].concat(r.values[n].slice(1).map((b) => H[n].map((k) => { const i = h.indexOf(k); return n === 'Anggaran' && k === 'Tahun' ? 2026 : i < 0 || b[i] == null ? '' : b[i]; }))); });
  return o;
}
/* Transaksi › Rincian: belanja Shopee rekaan (kartu) di bulan anggaran berjalan & bulan sebelumnya; sebagian sudah berkategori */
function rincianRekaan() {
  S.raw = rekaanMZ(); hitung(); const V = S.raw.values.Transaksi, K = S.raw.values.Konversi, ht = V[0], hk = K[0], t0 = S.D.trx.find((t) => t.kvId && /GOJEK/.test(t.cb)), ym = KV.ymAng(MZ.hariIni()), dr = KVC.angDr(S.D, 'toko');
  const A = S.raw.values.Anggaran; if (!A.some((r) => r[0] === dr.id)) A.push(A[0].map((h) => ({ 'Anggaran Id': dr.id, Pos: 'Keluar', Kategori: dr.kat, Subkategori: dr.sub, Subjek: dr.subj, Kelompok: 'Biasa' })[h] || ''));
  const b0 = V.find((r) => r[0] === t0.id), k0 = K.find((r) => r.includes(t0.kvId)), isi = (ang, n, h, jml, m) => { const tgl = MZ.ymAdd(m, 0), g = ang ? S.D.angBy[ang] : dr, id = 'SHP-' + n, kv = t0.kvId.replace(/-[^-]*$/, '') + '-S' + n, d = tgl.slice(0, 4) + '-' + tgl.slice(4) + '-' + String(h).padStart(2, '0');
    const o = { Id: id, Tanggal: d, 'Bulan Rekon': MZ.ymOfTgl(d), 'Bulan Transaksi': KV.ymTetap(d), 'Anggaran Id': g.id, Pos: 'Keluar', Kategori: g.kat, Subkategori: g.sub, Subjek: g.subj, Objek: g.obj || '', Kelompok: g.kel, Merchant: '', 'Merchant Id': '', Keterangan: ang ? 'sudah dirinci rekaan' : '', Jumlah: jml, 'Jumlah Bersih': jml, 'Biaya Transfer': 0, 'Konversi Item Id': kv, 'Catatan Bank': 'SHOPEE.CO.ID JAKARTA ID' };
    V.push(ht.map((x, i) => (o[x] != null ? o[x] : b0[i]))); K.push(hk.map((x, i) => (k0[i] === t0.kvId ? kv : x === 'Tanggal' ? d : x === 'Debet' ? jml : x === 'Kredit' ? 0 : x === 'Catatan Bank' ? o['Catatan Bank'] : k0[i]))); };
  [['', 1, 3, 101500], ['', 2, 7, 350000], ['A08', 3, 12, 189000], ['', 4, 15, 400000], ['', 5, 16, 75000], ['', 6, 17, 75000]].forEach((x) => isi(...x, ym)); isi('', 7, 9, 52000, MZ.ymAdd(ym, -1)); isi('A02', 8, 11, 61000, MZ.ymAdd(ym, -1));
  S.raw = Object.assign({}, S.raw); S.rin = null; hitung(); keRincian(ym); render(); return ym;
}
/* Transaksi › Pelengkap: sheet Pelengkap rekaan — GoPay lain (dibayar kartu & saldo), teks Shopee yang ketemu, belum ketemu, dan tanpa kategori */
function pelengkapTabRekaan() {
  const ym = rincianRekaan(), D0 = S.D, dok = { rows: [] }, by = (n) => D0.trx.find((t) => t.id === 'SHP-' + n); S.kvc = null;
  D0.trx.filter((t) => t.kvId && /GOJEK/.test(t.cb) && !t.pindah).slice(0, 5).forEach((t, i) => dok.rows.push({ tgl: t.tgl, cb: ['GoFood Nasi Rekaan', 'GoRide Rumah ke Kantor', 'Toko Rekaan QRIS', 'GoFood Martabak Rekaan', 'Apotek Rekaan QRIS'][i], jml: -t.jml / 100, ref: 'G' + i, lewati: 'Dibayar pakai ' + t.akun }));
  const d = by(1).tgl; dok.rows.push({ tgl: d, cb: 'Parkir Rekaan', jml: -5000, ref: 'S1' }, { tgl: d, cb: 'Warung Rekaan', jml: -87000, ref: 'S2', lewati: 'Dibayar pakai Kartu xx-3003' });
  KVC.tambah(kvcSesi(), KVC.dariGopayKoran(dok, 'gopay-lain-rekaan.pdf', '5678'), 'gopay-lain-rekaan.pdf');
  const teks = 'Toko A\nChat\nToken Listrik PLN\nTotal Pesanan: Rp101.500\nToko B\nChat\nHiasan Meja Rekaan\nTotal Pesanan: Rp350.000\nToko C\nChat\nVitamin C rekaan\nTotal Pesanan: Rp189.000\nToko D\nChat\nLampu Tidur Karakter\nTotal Pesanan: Rp999.000';
  S.kvc.rows.push(...KVY.dariTeks(KVR.cocokTeks(S.D, KVR.baris(S.D), KVR.bacaTeks(teks, MZ.hariIni())))); S.raw = Object.assign({}, S.raw, { values: Object.assign({}, S.raw.values, { Pelengkap: [KVY.KOL.slice()] }) }); hitung();
  S.raw = MZ.terapkanLokal(S.raw, KVY.rencana(S.D, plD().L).R); S.kvc = null; S.rin = null; hitung(); keRincian(ym); render(); return ym;
}
