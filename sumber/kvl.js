/* ===== Maalmizaniy · UJI modul Pinjaman — hutang/piutang + aturan per penerima (tampilan: ui-l.js) =====
   Pinjaman (sheet v8.6: Id Pinjaman · Nama · Jenis · Pokok Awal · Tgl Mulai · Akun) dihitung dari transaksi bertanda Id Pinjaman.
   Uangnya bukan pemasukan/pengeluaran: masuk & keluar ditautkan ke pinjamannya sampai sisa 0.
     Hutang (titipan, pinjam dari orang): masuk = diterima, keluar = dibayar.  Piutang (talangan): keluar = dipinjamkan, masuk = kembali.
   Aturan per penerima (sheet opsional "Penerima", dibuat saat aturan pertama disimpan; satu baris per bagian, kolom Id unik per baris):
     Kenali  = nomor rekening / HP / VA atau kata dari catatan bank, dipisah koma. Nama & nomor hanya ada di spreadsheet, tidak di kode.
     Aturan  = kategori (satu subjek tetap) · paket (dipecah ke beberapa subjek; satu bagian boleh cicilan pinjaman)
               · pinjaman (seluruhnya bayar hutang / memberi pinjaman) · tampungan (pindah ke akun tampungan, seperti dulu)
     Id Pinjaman di penerima: bagian cicilan paket memakainya, dan uang MASUK dari penerima itu = diterima / kembali.
     Mulai   = transaksi sebelum tanggal ini tidak disentuh (kosong = semua).
   Usulan nominal paket = pecahan bulan lalu (kalau belum ada: jumlah di sheet). Bila transfernya berbeda, selisihnya ditandai
   dan pengguna memilih bagian yang berubah. */
const KVL = {};
KVL.KOL = ['Id', 'Id Penerima', 'Nama', 'Kenali', 'Aturan', 'Anggaran Id', 'Jumlah', 'Id Pinjaman', 'Akun', 'Mulai', 'Aktif'];
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Penerima) { MZ.SCHEMA.Penerima = KVL.KOL.slice(); if (!MZ.OPSIONAL.includes('Penerima')) MZ.OPSIONAL.push('Penerima'); }
/* kolom opsional Keterangan di sheet Pinjaman (dibuat saat pertama diisi) */
if (typeof MZ !== 'undefined' && MZ.SCHEMA && MZ.SCHEMA.Pinjaman && !MZ.SCHEMA.Pinjaman.includes('Keterangan')) { MZ.SCHEMA.Pinjaman.push('Keterangan'); (MZ.KOLOM_OPSIONAL.Pinjaman = MZ.KOLOM_OPSIONAL.Pinjaman || []).push('Keterangan');
  const b2 = MZ.bangun; MZ.bangun = function (raw) { const D = b2.apply(this, arguments); try { const T = D.T.Pinjaman; T.rows.forEach((r) => { const p = D.pinj.find((x) => x._r === r._r); if (p) { p.ket = MZ.str(T, r, 'Keterangan'); p.cicilan = T.col.Cicilan != null ? MZ.senOrNull(MZ.cell(T, r, 'Cicilan')) : null; p.tenor = T.col.Tenor != null ? +MZ.str(T, r, 'Tenor') || 0 : 0; p.hariT = T.col['Jatuh Tempo'] != null ? +MZ.str(T, r, 'Jatuh Tempo') || 0 : 0; p.penyedia = T.col.Penyedia != null ? MZ.str(T, r, 'Penyedia') : ''; } }); } catch (e) {} return D; }; }
if (typeof KVO !== 'undefined' && KVO.SHEET && !KVO.SHEET.includes('Penerima')) KVO.SHEET.push('Penerima');
KVL.ATURAN = { kategori: 'Kategori tetap', paket: 'Paket dipecah', pinjaman: 'Pinjaman', tampungan: 'Tampungan' };
KVL.JENIS = { Hutang: { cair: 'Masuk', lCair: 'Diterima', lBayar: 'Dibayar' }, Piutang: { cair: 'Keluar', lCair: 'Dipinjamkan', lBayar: 'Kembali' } };
const kvlR = () => ({ ubah: [], tambah: [], hapusBaris: [] });
const kvlGab = (R, X1) => { R.ubah.push(...X1.ubah); R.tambah.push(...X1.tambah); X1.hapusBaris.forEach((h) => { if (!R.hapusBaris.some((x) => x.sheet === h.sheet && x.row === h.row)) R.hapusBaris.push(h); }); return R; };

/* ---------- pinjaman: angka & mutasi ---------- */
/* sisa dihitung mulai tanggal pokok awal: transaksi sebelum Tgl Mulai sudah termasuk di pokok, jadi tidak dihitung lagi.
   Biaya talangan (Keluar di akun Ditalangi) bukan pembayaran — yang menambah hutang adalah baris Terima-nya. */
KVL.biayaTlg = (t) => t.akun === KVL.TLG && t.pos === 'Keluar';
KVL.bulanan = (t) => /^TLM-.*-B$/.test(t.id || '');
KVL.hitung = function (D, p, kini) {
  const J = KVL.JENIS[p.jenis] || KVL.JENIS.Hutang, semua = D.trx.filter((t) => t.idPinjaman === p.id && !KVL.biayaTlg(t)).sort((x, y) => x.tgl.localeCompare(y.tgl) || x._r - y._r);
  const jd = KVL.adaJadwal(p), cairAwal = (t) => jd && t.pos === J.cair;   // pinjaman bercicilan: besar hutang = pokok; uang masuk bertanda pinjaman ini = pencairannya, tidak menambah hutang (pinjaman baru = pinjaman lain)
  const biayaK = (t) => t.pos !== J.cair && D.angBy[t.angId] && !MZ.subjPinjaman(D.angBy[t.angId]);   // bunga/biaya kredit yang ikut ditandai pinjaman: bukan pembayaran pokok
  const T0 = semua.filter((t) => !p.tgl || t.tgl >= p.tgl), T = T0.filter((t) => !cairAwal(t) && !biayaK(t)), sebelum = semua.length - T0.length, biaya = T0.filter(biayaK).reduce((s, t) => s + t.bersih, 0), cairL = semua.filter(cairAwal);
  let sisa = p.pokok || 0, cair = p.pokok || 0, bayar = 0, bulanan = 0, baru = 0; const M = [];
  T.forEach((t) => { const c = t.pos === J.cair, v = t.bersih, bl = c && KVL.bulanan(t); if (c) { cair += v; sisa += v; if (bl) bulanan += v; else baru += v; } else { bayar += v; sisa -= v; } M.push({ t, cair: c ? v : 0, bayar: c ? 0 : v, bulanan: bl ? v : 0, baru: c && !bl ? v : 0, sisa }); });
  // perkiraan lunas: rata-rata pembayaran per bulan sejak pembayaran pertama (v8.6)
  const tB = T.filter((t) => t.pos !== J.cair); let laju = 0, lunas = '';
  kini = kini || MZ.hariIni();
  if (tB.length && sisa > 0) { const bln = Math.max(1, MZ.hariSelisih(tB[0].tgl, kini) / 30.44); laju = tB.reduce((s, t) => s + t.bersih, 0) / bln; if (laju > 0) lunas = MZ.ymAdd(MZ.ymOfTgl(kini), Math.ceil(sisa / laju)); }
  // pinjaman bercicilan (21 Des): sisa = pokok cicilan yang belum dibayar menurut jadwal (pembayaran berisi bunga tidak membuat sisa minus)
  let jw = null; if (jd) { jw = KVL.jadwal(D, p, kini); if (jw) { sisa = jw.sisaPokok; lunas = jw.berikut ? jw.L[jw.L.length - 1].tempo.slice(0, 7).replace('-', '') : ''; } }
  return { p, J, hut: p.jenis !== 'Piutang', T, M, cair, bayar: jw ? jw.dibayar : bayar, bulanan, baru, sisa, sebelum, laju, lunas, biaya, cairL, jw, st: jw ? (jw.berikut ? 'aktif' : 'lunas') : sisa <= 0 && (cair > 0 || T.length) ? 'lunas' : 'aktif', akhir: jw ? jw.akhirBayar : T.length ? T[T.length - 1].tgl : '' };
};
/* ---------- cicilan: pinjaman bertenor — cukup isi Pokok awal, Cicilan per bulan, berapa kali (Tenor), tanggal jatuh tempo ----------
   Tiap cicilan = pokok (pokok ÷ tenor) + bunga & biaya (sisanya). Pokok mengurangi hutang; bunga & biaya masuk anggaran (Keuangan › Bunga & biaya).
   Pembayaran yang masih utuh (seluruhnya "Bayar hutang") dipecah sekali klik dari laci pinjaman. */
/* dua sistem pinjaman (20 Des): "cicilan" = Cicilan & Tenor terisi (berbunga, per penyedia); selain itu "tanpa bunga" */
KVL.sistem = (p) => (p && p.jenis !== 'Piutang' && p.cicilan > 0 && p.tenor > 0 ? 'cicilan' : 'biasa');
KVL.namaPenyedia = (p) => String(p.penyedia || '').trim() || String(p.nama || '').replace(/\s*\d+\s*$/, '').trim() || p.nama;
/* calon transaksi pencairan: uang masuk yang belum bertanda pinjaman (bukan pindah), terbaru dulu */
KVL.calonCair = (D, sekarang) => D.trx.filter((t) => t.pos === 'Masuk' && !t.pindah && (!t.idPinjaman || t.idPinjaman === sekarang) && !KVL.talangan(t) && t.jml > 0).sort((a, b) => b.tgl.localeCompare(a.tgl) || b.jml - a.jml).slice(0, 80);
/* ringkasan cicilan per penyedia: total cicilan/bulan (yang masih berjalan), sisa cicilan, jatuh tempo terdekat */
KVL.penyediaL = function (D, R, kini) {
  const G = {}; R.filter((r) => KVL.sistem(r.p) === 'cicilan').forEach((r) => { const k = KVL.namaPenyedia(r.p), g = G[k] = G[k] || { nama: k, L: [], cicilan: 0, sisa: 0, berikut: null };
    const jw = KVL.jadwal(D, r.p, kini); g.L.push({ r, jw }); if (jw && jw.berikut) { g.cicilan += r.p.cicilan; g.sisa += jw.sisaCicilan; if (!g.berikut || jw.berikut.tempo < g.berikut.tempo) g.berikut = Object.assign({ p: r.p }, jw.berikut); } });
  return Object.values(G).sort((a, b) => b.sisa - a.sisa || a.nama.localeCompare(b.nama));
};
/* pencairan dipilih: tandai transaksinya ke pinjaman ini; subjeknya jadi "Terima pinjaman" bila belum subjek pinjaman (supaya tidak terhitung pemasukan) */
KVL.rencanaCair = function (D, t, id) {
  const R = kvlR(); KVT.cekKunci(D, [t]); const a = D.angBy[t.angId];
  if ((t.idPinjaman || '') !== id) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id Pinjaman', lama: t.idPinjaman || '', baru: id, alasan: 'pencairan pinjaman' });
  if (!a || !MZ.subjPinjaman(a)) { const b = KVL.angPinj(D, 'Hutang', 'Masuk'); if (b._baru) R.tambah.push(kvlAngBaris(b)); KVT.set(R, t, KVT.isiAng(b), 'pencairan pinjaman'); }
  return R;
};
KVL.adaJadwal = (p) => !!(p && p.jenis !== 'Piutang' && p.cicilan > 0 && p.tenor > 0 && p.pokok > 0 && p.tgl);
KVL.BIAYA = ATURAN.BIAYA_KREDIT;
KVL.angBiaya = function (D, buat) {
  const a = (KVK.siap(D) && KVM.cari(D, 'Keluar|Keuangan|Biaya Bank')) || D.ang.find((x) => x.pos === 'Keluar' && MZ.norm(x.subj) === MZ.norm(KVL.BIAYA.subj) && !x.obj) || D.ang.find((x) => x.pos === 'Keluar' && /bunga/i.test(x.subj) && !MZ.subjPinjaman(x) && !MZ.isPindahKat(x.kat));
  if (a || buat === false) return a || null;
  const ids = D.ang.map((x) => x.id).concat((D.pos || []).map((x) => x.id)), k = D.ang.find((x) => x.pos === 'Keluar' && /keuangan/i.test(x.kat));
  const b = { _baru: 1, id: 'ANG' + String(ids.reduce((m, x) => Math.max(m, +(String(x).replace(/\D/g, '')) || 0), 0) + 1).padStart(3, '0'), pos: 'Keluar', kat: k ? k.kat : KVL.BIAYA.kat, sub: KVL.BIAYA.sub, subj: KVL.BIAYA.subj, obj: '', kel: 'Biasa', bulan: MZ.MON.map(() => null) };
  D.ang.push(b); D.angBy[b.id] = b; return b;
};
KVL.tempoKe = (p, i) => { const y0 = +p.tgl.slice(0, 4), m0 = +p.tgl.slice(5, 7) - 1 + i, y = y0 + Math.floor(m0 / 12), m = (m0 % 12) + 1, hr = p.hariT || +p.tgl.slice(8, 10), max = new Date(Date.UTC(y, m, 0)).getUTCDate(); return y + '-' + String(m).padStart(2, '0') + '-' + String(Math.min(hr, max)).padStart(2, '0'); };
KVL.jadwal = function (D, p, kini) {
  if (!KVL.adaJadwal(p)) return null; kini = kini || MZ.hariIni();
  const n = p.tenor, pk = Math.floor(p.pokok / n), L = [];
  for (let i = 1; i <= n; i++) { const pokok = i < n ? pk : p.pokok - pk * (n - 1); L.push({ ke: i, tempo: KVL.tempoKe(p, i), cicilan: p.cicilan, pokok, biaya: p.cicilan - pokok, G: null }); }
  // pembayaran = transaksi keluar bertanda pinjaman ini (pecahan satu transaksi dihitung satu), diurutkan tanggal → cicilan ke-1, ke-2, …
  const seen = new Set(), G = [];
  D.trx.filter((t) => t.idPinjaman === p.id && t.pos === 'Keluar' && !KVL.biayaTlg(t) && t.tgl >= p.tgl).sort((a, b) => a.tgl.localeCompare(b.tgl) || a._r - b._r).forEach((t) => {
    if (seen.has(t.id)) return; const P = KVT.pecahan(D, t) || [t]; P.forEach((x) => seen.add(x.id)); const rows = P.filter((x) => x.idPinjaman === p.id);
    const pokok = rows.filter((x) => MZ.subjPinjaman(D.angBy[x.angId])).reduce((s, x) => s + x.bersih, 0), biaya = rows.reduce((s, x) => s + x.bersih, 0) - pokok;
    G.push({ rows: P, tgl: t.tgl, akun: t.akun, jml: rows.reduce((s, x) => s + x.bersih, 0), pokok, biaya }); });
  // catatan manual yang dipecah tidak berbagi baris koran: bagian bunga & biaya digabung ke pembayaran pokok di tanggal & akun yang sama
  const B0 = G.filter((g) => !g.pokok && g.biaya); B0.forEach((b) => { const g = G.find((x) => x !== b && x.pokok && !x.biaya && x.tgl === b.tgl && x.akun === b.akun); if (g) { g.rows = g.rows.concat(b.rows); g.biaya += b.biaya; g.jml += b.jml; b.gabung = 1; } });
  for (let i = G.length - 1; i >= 0; i--) if (G[i].gabung) G.splice(i, 1);
  // dialokasikan menurut JUMLAH yang sudah dibayar (21 Des): satu transaksi boleh melunasi 2 cicilan sekaligus, dua transaksi boleh membayar satu cicilan
  const TOL = 100; let cum = 0, ke = 0;
  G.forEach((g) => { g.kes = []; cum += g.jml; while (ke < n && cum + TOL >= (ke + 1) * p.cicilan) { L[ke].G = g; L[ke].tglBayar = g.tgl; g.kes.push(ke + 1); ke++; } g.ke = g.kes[0] || 0;
    const tot = g.kes.reduce((s, k) => s + L[k - 1].cicilan, 0), ut = g.kes.length > 0 && !g.biaya && L[g.kes[0] - 1].biaya > 0 && Math.abs(g.jml - tot) <= TOL && g.rows.every((x) => x.idPinjaman === p.id && MZ.subjPinjaman(D.angBy[x.angId]));
    g.kunci = ut && g.rows.some((x) => KV.terkunci(D, x.akun, x.rekon)); g.utuh = ut && !g.kunci; });
  const sebagian = ke < n ? Math.max(0, cum - ke * p.cicilan) : 0; if (sebagian > TOL) L[ke].sebagian = sebagian;
  let sisaJ = n * p.cicilan; L.forEach((o, i) => { o.st = o.G ? 'dibayar' : o.tempo < kini ? 'lewat' : 'belum'; sisaJ -= o.cicilan; o.sisaSetelah = sisaJ; });
  const nB = ke, sisa = L.filter((o) => !o.G), dib = L.filter((o) => o.G);
  return { p, L, nBayar: nB, dibayar: cum, sisaCicilan: Math.max(0, n * p.cicilan - cum), sisaPokok: sisa.reduce((s, o) => s + o.pokok, 0), berikut: sisa[0] || null, utuh: G.filter((g) => g.utuh), utuhKunci: G.filter((g) => g.kunci), lebih: Math.max(0, cum - n * p.cicilan) > TOL ? cum - n * p.cicilan : 0, totBiaya: L.reduce((s, o) => s + o.biaya, 0), biayaDibayar: dib.reduce((s, o) => s + o.biaya, 0), akhirBayar: G.length ? G[G.length - 1].tgl : '' };
};
/* pecah pembayaran cicilan yang masih utuh: pokok tetap "Bayar hutang", sisanya Bunga & biaya kredit — keduanya bertanda pinjaman */
KVL.rencanaPecahCicilan = function (D, p, kini) {
  const jw = KVL.jadwal(D, p, kini), R = kvlR(); if (!jw || !jw.utuh.length) return { R, n: 0 };
  const b = KVL.angBiaya(D);
  jw.utuh.forEach((g) => { const O = g.kes.map((k) => jw.L[k - 1]), t0 = g.rows[0], ke = g.kes.length > 1 ? g.kes[0] + '–' + g.kes[g.kes.length - 1] : g.kes[0], pk = O.reduce((s, o) => s + o.pokok, 0), sel = g.jml - O.reduce((s, o) => s + o.cicilan, 0);
    KVL.pecahDari(D, R, g.rows, [{ angId: t0.angId, jml: pk, pinj: p.id, ket: 'Cicilan ' + ke + '/' + p.tenor + ' · pokok' }, { angId: b.id, jml: g.jml - pk, pinj: p.id, ket: 'Cicilan ' + ke + '/' + p.tenor + ' · bunga & biaya' }], { alasan: 'cicilan ' + p.nama }); });
  if (b._baru) R.tambah.unshift({ sheet: 'Anggaran', alasan: 'bunga & biaya kredit', values: { 'Anggaran Id': b.id, Pos: b.pos, Kategori: b.kat, Subkategori: b.sub, Subjek: b.subj, Objek: '', Kelompok: b.kel } });
  return { R, n: jw.utuh.length };
};
KVL.semua = (D, kini) => D.pinj.map((p) => KVL.hitung(D, p, kini));
/* tabel setahun (Jan–Des, Bulan Transaksi): diterima · dibayar · sisa akhir bulan (— sebelum pinjaman dimulai & bulan yang belum datang) · jumlah transaksi */
KVL.tahun = (r) => { const Y = new Set(r.M.map((m) => (m.t.bln || KV.ymAng(m.t.tgl)).slice(0, 4))); if (r.p.tgl) Y.add(KV.ymAng(r.p.tgl).slice(0, 4)); if (!Y.size) Y.add(MZ.hariIni().slice(0, 4)); return [...Y].sort(); };
KVL.setahun = function (r, th) {
  const bl = (m) => m.t.bln || KV.ymAng(m.t.tgl), G = {}; r.M.forEach((m) => { const g = G[bl(m)] = G[bl(m)] || { n: 0, cair: 0, bayar: 0, bulanan: 0, baru: 0 }; g.n++; g.cair += m.cair; g.bayar += m.bayar; g.bulanan += m.bulanan; g.baru += m.baru; });
  const awal = r.p.tgl ? KV.ymAng(r.p.tgl) : Object.keys(G).sort()[0] || '', kini = KV.ymAng(MZ.hariIni()), akhir = Object.keys(G).sort().pop() || '';
  let sisa = r.p.pokok || 0, ym = awal; const S1 = {};
  if (awal) { const batas = [kini, akhir].sort().pop(); let guard = 0; while (ym <= batas && guard++ < 600) { const g = G[ym]; if (g) sisa += g.cair - g.bayar; S1[ym] = sisa; ym = MZ.ymAdd(ym, 1); } }
  return MZ.MON.map((_, i) => { const y = th + String(i + 1).padStart(2, '0'), g = G[y] || { n: 0, cair: 0, bayar: 0, bulanan: 0, baru: 0 };
    return Object.assign({ ym: y, sisa: S1[y] == null || (y > kini && !g.n) ? null : S1[y] }, g); });
};
/* per bulan (Bulan Transaksi): diterima · dibayar · sisa di akhir bulan */
KVL.perBulan = function (r) {
  const G = [];
  r.M.forEach((m) => { const ym = m.t.bln || MZ.ymOfTgl(m.t.tgl); let g = G[G.length - 1]; if (!g || g.ym !== ym) G.push(g = { ym, L: [], cair: 0, bayar: 0, sisa: 0 }); g.L.push(m); g.cair += m.cair; g.bayar += m.bayar; g.sisa = m.sisa; });
  return G;
};

/* ---------- subjek pinjaman: dipakai yang sudah ada; kalau belum ada, dibuat (Kelompok "Di luar": tidak masuk anggaran) ---------- */
KVL.SUBJ = { 'Hutang|Masuk': 'Terima pinjaman', 'Hutang|Keluar': 'Bayar hutang', 'Piutang|Keluar': 'Memberi pinjaman', 'Piutang|Masuk': 'Piutang kembali' };
KVL.PILIH = { 'Hutang|Masuk': [/terima|diterima/i, /memberi|piutang/i], 'Hutang|Keluar': [/cicil|bayar|hutang|cashline/i, /memberi|piutang/i], 'Piutang|Keluar': [/memberi|piutang|pinjamkan|talang/i, /cicil|terima/i], 'Piutang|Masuk': [/piutang|kembali/i, /terima pinjaman|cicil/i] };
KVL.angPinj = function (D, jenis, pos, buat) {
  const k = (jenis === 'Piutang' ? 'Piutang' : 'Hutang') + '|' + pos, [mau, tolak] = KVL.PILIH[k], L = D.ang.filter((a) => a.pos === pos && MZ.subjPinjaman(a));
  const a = L.find((x) => mau.test(x.subj + ' ' + x.obj) && !tolak.test(x.subj)) || L.find((x) => x.subj === KVL.SUBJ[k]);
  if (a || buat === false) return a || null;
  const ids = D.ang.map((x) => x.id).concat((D.pos || []).map((x) => x.id)), contoh = L[0] || {};
  const b = { _baru: 1, _dr: 1, _pj: 1, id: 'ANG' + String(ids.reduce((m, x) => Math.max(m, +(String(x).replace(/\D/g, '')) || 0), 0) + 1).padStart(3, '0'), pos, kat: contoh.kat || 'Pinjaman', sub: contoh.sub || 'Pinjaman', subj: KVL.SUBJ[k], obj: '', kel: 'Di luar', bulan: MZ.MON.map(() => null) };
  D.ang.push(b); D.angBy[b.id] = b; return b;
};
const kvlAngBaris = (a) => ({ sheet: 'Anggaran', alasan: 'subjek pinjaman', values: { 'Anggaran Id': a.id, Pos: a.pos, Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj, Kelompok: a.kel } });
const kvlAngTulis = (D, R) => { const pakai = new Set(R.ubah.filter((u) => u.kolom === 'Anggaran Id').map((u) => u.baru).concat(R.tambah.filter((t) => t.sheet === 'Transaksi').map((t) => t.values['Anggaran Id'])).concat(R.tambah.filter((t) => t.sheet === 'Penerima').map((t) => t.values['Anggaran Id'])).concat(R.ubah.filter((u) => u.sheet === 'Penerima' && u.kolom === 'Anggaran Id').map((u) => u.baru)));
  D.ang.filter((a) => a._baru && pakai.has(a.id) && !R.tambah.some((t) => t.sheet === 'Anggaran' && t.values['Anggaran Id'] === a.id)).forEach((a) => R.tambah.unshift(kvlAngBaris(a))); return R; };

/* ---------- pinjaman: tambah / ubah / hapus ---------- */
KVL.idPinj = (D) => 'PJ' + String(D.pinj.reduce((m, p) => Math.max(m, +(String(p.id).replace(/\D/g, '')) || 0), 0) + 1).padStart(3, '0');
/* N = { nama, jenis, pokok (sen | null), tgl, akun } */
KVL.rencanaPinjaman = function (D, id, N) {
  const R = kvlR(), p = id ? D.pinj.find((x) => x.id === id) : null, nama = String(N.nama || '').replace(/\s+/g, ' ').trim(), jenis = N.jenis === 'Piutang' ? 'Piutang' : 'Hutang';
  if (!nama) throw new Error('Isi nama pinjamannya.');
  if (D.pinj.some((x) => x !== p && MZ.norm(x.nama) === MZ.norm(nama))) throw new Error('Sudah ada pinjaman bernama ' + nama + '.');
  if (N.pokok != null && (!isFinite(N.pokok) || N.pokok < 0)) throw new Error('Pokok awal tidak valid.');
  if (N.tgl && !/^\d{4}-\d{2}-\d{2}$/.test(N.tgl)) throw new Error('Tanggal mulai tidak valid.');
  if (N.akun && !D.akunBy[N.akun]) throw new Error('Akun ' + N.akun + ' tidak ada.');
  const V = { Nama: nama, 'Jenis (Hutang/Piutang)': jenis, 'Pokok Awal': N.pokok == null ? '' : N.pokok / 100, 'Tgl Mulai': N.tgl || '', Akun: N.akun || '' }, adaKet = !!(D.T && D.T.Pinjaman && D.T.Pinjaman.col.Keterangan != null);
  if (adaKet) V.Keterangan = String(N.ket || '').trim(); else if (String(N.ket || '').trim()) throw new Error('Kolom Keterangan belum ada di sheet Pinjaman.');
  const col = (D.T && D.T.Pinjaman && D.T.Pinjaman.col) || {}, adaC = col.Cicilan != null;
  if (N.sistem === 'biasa' || jenis === 'Piutang') { N.cicilan = null; N.tenor = 0; N.hariT = 0; N.penyedia = ''; }
  if (N.sistem === 'cicilan' && !(N.cicilan > 0)) throw new Error('Pinjaman cicilan: isi cicilan per bulan dan berapa kali.');
  if (N.cicilan || N.tenor) { if (!(N.cicilan > 0) || !(N.tenor >= 1)) throw new Error('Isi cicilan per bulan dan berapa kali.'); if (!(N.pokok > 0) || !N.tgl) throw new Error('Pinjaman bercicilan butuh pokok awal dan tanggal mulai (tanggal pencairan).'); if (N.cicilan * N.tenor < N.pokok) throw new Error('Cicilan × ' + N.tenor + ' lebih kecil dari pokok — periksa angkanya.'); if (!adaC) throw new Error('Kolom Cicilan belum ada di sheet Pinjaman.'); }
  if (adaC) Object.assign(V, { Cicilan: N.cicilan ? N.cicilan / 100 : '', Tenor: N.tenor || '', 'Jatuh Tempo': N.hariT || '' });
  if (col.Penyedia != null) V.Penyedia = String(N.penyedia || '').trim(); else if (String(N.penyedia || '').trim()) throw new Error('Kolom Penyedia belum ada di sheet Pinjaman.');
  if (!p) R.tambah.push({ sheet: 'Pinjaman', alasan: 'pinjaman baru', values: Object.assign({ 'Id Pinjaman': KVL.idPinj(D) }, V) });
  else { const L = { Nama: p.nama, 'Jenis (Hutang/Piutang)': p.jenis, 'Pokok Awal': p.pokok == null ? '' : p.pokok / 100, 'Tgl Mulai': p.tgl || '', Akun: p.akun || '', Keterangan: p.ket || '', Cicilan: p.cicilan ? p.cicilan / 100 : '', Tenor: p.tenor || '', 'Jatuh Tempo': p.hariT || '', Penyedia: p.penyedia || '' };
    Object.keys(V).forEach((k) => { if (String(L[k]) !== String(V[k])) R.ubah.push({ sheet: 'Pinjaman', row: p._r, kolom: k, lama: L[k], baru: V[k], alasan: 'pinjaman' }); }); }
  // subjek masuk & keluar untuk jenis ini disiapkan sekali (dipakai aturan penerima & usulan)
  ['Masuk', 'Keluar'].forEach((pos) => { const a = KVL.angPinj(D, jenis, pos); if (a._baru && !R.tambah.some((t) => t.sheet === 'Anggaran' && t.values['Anggaran Id'] === a.id)) R.tambah.push(kvlAngBaris(a)); });
  return R;
};
KVL.rencanaHapusPinjaman = function (D, id) {
  const R = kvlR(), p = D.pinj.find((x) => x.id === id); if (!p) throw new Error('Pinjaman tidak ditemukan.');
  const T = D.trx.filter((t) => t.idPinjaman === id); KVT.cekKunci(D, T);
  R.hapusBaris.push({ sheet: 'Pinjaman', row: p._r, alasan: 'pinjaman dihapus' });
  T.forEach((t) => R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id Pinjaman', lama: id, baru: '', alasan: 'tanda pinjaman dilepas' }));
  KVL.penerima(D).forEach((q) => q.rows.forEach((r) => { if (r.pinj === id) R.ubah.push({ sheet: 'Penerima', row: r._r, kolom: 'Id Pinjaman', lama: id, baru: '', alasan: 'pinjaman dihapus' }); }));
  return { R, nT: T.length };
};
/* saldo akun titipan sebelum tanggal mulai → usulan pokok awal (negatif = kita berhutang ke orang itu) */
KVL.dariTitipan = function (D, saldo, akun, tgl) {
  const ym = MZ.ymAdd(MZ.ymOfTgl(tgl || MZ.hariIni()), -1), per = ((saldo || {})[akun] || {}).per || {}, ks = Object.keys(per).filter((m) => m <= ym).sort(), a = D.akunBy[akun];
  const v = ks.length ? per[ks[ks.length - 1]] : a ? a.saldoAwal || 0 : 0;
  return { ym: ks.length ? ks[ks.length - 1] : '', saldo: v, jenis: v > 0 ? 'Piutang' : 'Hutang', pokok: Math.abs(v) };
};
/* usulan dari transaksi bersubjek pinjaman yang belum bertanda Id Pinjaman (v8.6), dikelompokkan per lawan */
KVL.usulan = function (D) {
  const G = {};
  D.trx.filter((t) => !t.idPinjaman && !t.pindah && MZ.subjPinjaman(D.angBy[t.angId])).forEach((t) => { const m = KVL.kenal(D, t.cb), k = m ? m.p.nama : MZ.lawanPinjaman(t) || IMPOR.namaTebak(t.cb || '') || '(tanpa nama)'; (G[k] = G[k] || []).push(t); });
  return Object.keys(G).map((k) => { const L = G[k].sort((x, y) => x.tgl.localeCompare(y.tgl)), jenis = MZ.jenisPinjaman(D.angBy[L[0].angId]), J = KVL.JENIS[jenis];
    const sejenis = D.pinj.filter((p) => p.jenis === jenis), ada = D.pinj.find((p) => MZ.norm(p.nama) === MZ.norm(k) || (KVL.kenal(D, L[0].cb) || { p: {} }).p.pinj === p.id) || (sejenis.length === 1 ? sejenis[0] : null);
    const akun = Object.entries(L.reduce((m, t) => (m[t.akun] = (m[t.akun] || 0) + 1, m), {})).sort((x, y) => y[1] - x[1])[0][0];
    return { k, L, jenis, ada, akun, mulai: L[0].tgl, cair: L.filter((t) => t.pos === J.cair).reduce((s, t) => s + t.bersih, 0), bayar: L.filter((t) => t.pos !== J.cair).reduce((s, t) => s + t.bersih, 0) }; });
};
KVL.rencanaTaut = function (D, L, id) { const R = kvlR(); KVT.cekKunci(D, L); L.forEach((t) => R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id Pinjaman', lama: t.idPinjaman || '', baru: id, alasan: 'ditautkan ke pinjaman' })); return R; };

/* ---------- penerima ---------- */
KVL.token = (s) => String(s || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean).map((x) => { const d = x.replace(/[\s.\-+()]/g, ''); return /^\d{4,}$/.test(d) ? { n: d, t: x } : { w: MZ.norm(x), t: x }; }).filter((o) => o.n || o.w.length >= 3);
KVL.angka = (cb) => (String(cb || '').match(/(?<![A-Za-z0-9])\d{4,16}(?![A-Za-z0-9])/g) || []).filter((n) => (n.length === 4 || n.length >= 9) && !(n.length >= 8 && /^20[2-3]\d(0[1-9]|1[0-2])/.test(n)));
// 4 digit = 4 digit terakhir nomor yang berdiri sendiri; nomor panjang = 8 digit terakhir sama (0812… dan 62812… dianggap sama)
KVL.cocok = (o, cb, A) => (o.n ? (A || KVL.angka(cb)).some((n) => (o.n.length <= 4 ? n.slice(-4) === o.n : n.length >= 8 && n.slice(-8) === o.n.slice(-8))) : IMPOR.cocokKata(o.w, cb));
KVL.penerima = function (D) {
  if (D._kvlPn) return D._kvlPn;
  const T = D.T && D.T.Penerima, s = MZ.str, c = MZ.cell, G = {}, L = [];
  (T && T.rows ? T.rows : []).forEach((r) => {
    const id = s(T, r, 'Id Penerima'); if (!id) return;
    let p = G[id]; if (!p) { p = G[id] = { id, nama: '', kenaliTeks: '', kenali: [], aturan: '', komp: [], pinj: '', akun: '', mulai: '', aktif: true, rows: [] }; L.push(p); }
    const pinj = s(T, r, 'Id Pinjaman'); p.rows.push({ _r: r._r, id: s(T, r, 'Id'), pinj });
    const isi = (k, v) => { if (v && !p[k]) p[k] = v; };
    isi('nama', s(T, r, 'Nama')); isi('kenaliTeks', s(T, r, 'Kenali')); isi('aturan', s(T, r, 'Aturan').toLowerCase()); isi('pinj', pinj); isi('akun', s(T, r, 'Akun')); isi('mulai', MZ.tgl(c(T, r, 'Mulai')));
    if (/^(false|0|tidak|no|n)$/i.test(s(T, r, 'Aktif'))) p.aktif = false;
    const ang = s(T, r, 'Anggaran Id'); if (ang) p.komp.push({ _r: r._r, angId: ang, jml: MZ.senOrNull(c(T, r, 'Jumlah')) || 0, pinj });
  });
  L.forEach((p) => { p.kenali = KVL.token(p.kenaliTeks); if (!KVL.ATURAN[p.aturan]) p.aturan = p.komp.length > 1 ? 'paket' : p.komp.length ? 'kategori' : p.akun ? 'tampungan' : p.pinj ? 'pinjaman' : ''; p.nama = p.nama || p.id; });
  return (D._kvlPn = L);
};
/* penerima yang disebut catatan bank (yang aktif; tgl diberikan → hanya bila sudah berlaku) — kata kunci terpanjang menang */
KVL.kenal = function (D, cb, tgl) {
  const P = KVL.penerima(D); if (!P.length || !cb) return null; const A = KVL.angka(cb); let best = null;
  P.forEach((p) => { if (!p.aktif || (tgl && p.mulai && tgl < p.mulai)) return; p.kenali.forEach((o) => { const panjang = (o.n || o.w).length + (o.n ? 100 : 0); if ((!best || panjang > best.panjang) && KVL.cocok(o, cb, A)) best = { p, o, panjang }; }); });
  return best;
};
const kvlKoran = (D, kvId) => { const k = D.konvBy[kvId]; return k ? { pos: k.kredit > 0 ? 'Masuk' : 'Keluar', jml: k.kredit > 0 ? k.kredit : k.debet } : null; };
/* kelompok transaksi (per baris koran) milik penerima p, urut tanggal */
KVL.kelompok = function (D, p) {
  if (!D._kvlG) { const G = D._kvlG = {}, by = {}; D.trx.forEach((t) => { if (t.kvId) (by[t.kvId] = by[t.kvId] || []).push(t); });
    Object.keys(by).forEach((kv) => { const rows = by[kv].sort((a, b) => a._r - b._r), t = rows[0], k = kvlKoran(D, kv); if (!k) return; const m = KVL.kenal(D, D.konvBy[kv].cb || t.cb); if (!m) return;
      (G[m.p.id] = G[m.p.id] || []).push({ kvId: kv, rows, t, tgl: D.konvBy[kv].tgl || t.tgl, akun: t.akun, pos: k.pos, jml: k.jml, cb: D.konvBy[kv].cb || t.cb, rekon: t.rekon, bln: t.bln }); });
    Object.values(G).forEach((L) => L.sort((a, b) => a.tgl.localeCompare(b.tgl) || a.kvId.localeCompare(b.kvId))); }
  return (D._kvlG[p.id] || []).filter((g) => !p.mulai || g.tgl >= p.mulai);
};
/* bagian paket: angId + pinj (bagian cicilan memakai Id Pinjaman penerima) */
KVL.pinjBagian = (D, p, angId) => { if (!MZ.subjPinjaman(D.angBy[angId])) return ''; const k = p.komp.find((c) => c.angId === angId && c.pinj); return (k && k.pinj) || p.pinj || ''; };
/* usulan pecahan: pecahan terakhir yang sudah mengikuti paket ini (bulan lalu); kalau belum ada, jumlah di sheet */
KVL.usulPaket = function (D, p, x) {
  const ids = p.komp.map((c) => c.angId), set = new Set(ids), G = KVL.kelompok(D, p).filter((g) => g.pos === 'Keluar' && g.tgl < x.tgl && g.kvId !== x.kvId && g.rows.every((t) => !t.pindah && set.has(t.angId)) && g.rows.length >= 2);
  const lalu = G[G.length - 1], dasar = {};
  if (lalu) lalu.rows.forEach((t) => { dasar[t.angId] = (dasar[t.angId] || 0) + t.jml; });
  const bagian = p.komp.map((c) => ({ angId: c.angId, jml: lalu ? dasar[c.angId] || 0 : c.jml || 0, pinj: KVL.pinjBagian(D, p, c.angId) }));
  const selisih = x.jml - bagian.reduce((s, b) => s + b.jml, 0);
  return { bagian, selisih, dari: lalu ? lalu.tgl : '' };
};
/* keputusan aturan untuk satu baris koran x = { pos, jml, tgl, cb, akun, kvId? } */
KVL.usul = function (D, p, x) {
  const pj = p.pinj && D.pinj.find((q) => q.id === p.pinj);
  if (x.pos === 'Masuk') { if (!pj) return null; const a = KVL.angPinj(D, pj.jenis, 'Masuk'); return { jenis: 'Masuk', angId: a.id, idPinjaman: pj.id, ket: pj.jenis === 'Hutang' ? 'diterima' : 'kembali' }; }
  if (p.aturan === 'kategori') { const k = p.komp[0]; if (!k || !D.angBy[k.angId]) return null; return { jenis: 'Keluar', angId: k.angId, idPinjaman: KVL.pinjBagian(D, p, k.angId) }; }
  if (p.aturan === 'pinjaman') { if (!pj) return null; const a = KVL.angPinj(D, pj.jenis, 'Keluar'); return { jenis: 'Keluar', angId: a.id, idPinjaman: pj.id }; }
  if (p.aturan === 'tampungan') { if (!D.akunBy[p.akun] || p.akun === x.akun) return null; return { jenis: 'Pindah', akunPindah: p.akun, angId: KVB.angPindah(D, 'Keluar', x.akun, p.akun) }; }
  if (p.aturan === 'paket') { if (p.komp.length < 2 || p.komp.some((c) => !D.angBy[c.angId])) return null; const u = KVL.usulPaket(D, p, x); return { jenis: 'pecah', bagian: u.bagian, selisih: u.selisih, dari: u.dari }; }
  return null;
};
/* impor: aturan penerima dipakai setelah klasifikasi biasa. Pasangan pindah dengan koran akun sendiri dan catatan manual yang ditautkan tetap menang. */
KVL.isiKlasifikasi = function (D, L, U) {
  if (!KVL.penerima(D).length) return;
  L.forEach((x) => {
    const u = U[x.n]; if (u && (u.jenis === 'tautkan' || (u.jenis === 'Pindah' && D.koranAkun[u.akunPindah]))) return;
    const m = KVL.kenal(D, x.cb, x.tgl); if (!m) return; const o = KVL.usul(D, m.p, x); if (!o) return; const nm = m.p.nama;
    if (o.jenis === 'pecah') U[x.n] = { tier: 'aturan', jenis: 'pecah', pos: x.pos, merch: nm, merchId: '', penerima: m.p.id, bagian: o.bagian.map((b) => ({ angId: b.angId, jml: b.jml })),
      why: 'paket ' + nm + (o.selisih ? ': beda ' + (o.selisih > 0 ? '+' : '−') + KVB.angka(Math.abs(o.selisih)) + ' dari ' + (o.dari ? 'pecahan ' + MZ.tglLabel(o.dari) : 'jumlah di aturan') + ' — ubah bagian yang berubah' : ' · ' + o.bagian.length + ' bagian ' + (o.dari ? 'seperti ' + MZ.tglLabel(o.dari) : 'sesuai aturan')) };
    else U[x.n] = Object.assign({ tier: 'aturan', merch: nm, merchId: '', penerima: m.p.id }, o, { why: o.jenis === 'Pindah' ? 'aturan penerima ' + nm + ' → tampungan ' + o.akunPindah : o.idPinjaman ? 'pinjaman ' + ((D.pinj.find((q) => q.id === o.idPinjaman) || {}).nama || '') + ' · ' + (x.pos === 'Masuk' ? (o.ket || 'masuk') : 'bayar') : 'aturan penerima ' + nm });
  });
};
if (typeof KVB !== 'undefined' && !KVB._kvl) { const k0 = KVB.klasifikasi; KVB._kvl = 1; KVB.klasifikasi = function (D, L) { const U = k0.apply(this, arguments); try { KVL.isiKlasifikasi(D, L, U); } catch (e) { console.error(e); } return U; }; }
/* Id Pinjaman bagian cicilan / pinjaman: dari penerima yang disebut catatan bank (dipakai IMPOR.rencana, KVT.baris, KVT.rencanaPecah) */
if (typeof MZ !== 'undefined' && MZ.tebakPinjaman && !MZ._kvl) { const t0 = MZ.tebakPinjaman; MZ._kvl = 1; MZ.tebakPinjaman = function (D, angId, merch, cb) {
  try { if (cb && MZ.subjPinjaman(D.angBy[angId])) { const m = KVL.kenal(D, cb); const id = m && KVL.pinjBagian(D, m.p, angId); if (id && D.pinj.some((q) => q.id === id)) return id; } } catch (e) {}
  const h = t0.apply(this, arguments); if (h) return h;
  try { const a = D.angBy[angId]; if (MZ.subjPinjaman(a)) { const C = D.pinj.filter((q) => q.jenis === MZ.jenisPinjaman(a)); if (C.length === 1) return C[0].id; } } catch (e) {}
  return ''; }; }

/* ---------- penerima: tambah / ubah / hapus ----------
   N = { nama, kenali (teks), aturan, komp: [{ angId, jml }], pinj, akun, mulai, aktif } */
KVL.idPenerima = (D) => 'PNR' + String(KVL.penerima(D).reduce((m, p) => Math.max(m, +(String(p.id).replace(/\D/g, '')) || 0), 0) + 1).padStart(3, '0');
KVL.periksa = function (D, N, id) {
  const nama = String(N.nama || '').replace(/\s+/g, ' ').trim(), tok = KVL.token(N.kenali);
  if (!nama) throw new Error('Isi nama penerimanya.');
  if (KVL.penerima(D).some((p) => p.id !== id && MZ.norm(p.nama) === MZ.norm(nama))) throw new Error('Sudah ada penerima bernama ' + nama + '.');
  if (!tok.length) throw new Error('Isi nomor atau kata dari catatan bank untuk mengenali ' + nama + ' (minimal 4 digit, atau kata 3 huruf).');
  if (N.mulai && !/^\d{4}-\d{2}-\d{2}$/.test(N.mulai)) throw new Error('Tanggal mulai tidak valid.');
  const pj = N.pinj && D.pinj.find((q) => q.id === N.pinj); if (N.pinj && !pj) throw new Error('Pinjaman ' + N.pinj + ' tidak ada.');
  const keluar = (a) => a && a.pos === 'Keluar' && !MZ.isPindahKat(a.kat);
  if (N.aturan === 'kategori' && !keluar(D.angBy[(N.komp[0] || {}).angId])) throw new Error('Pilih kategori pengeluarannya.');
  if (N.aturan === 'pinjaman' && !pj) throw new Error('Pilih pinjamannya.');
  if (N.aturan === 'tampungan' && !(D.akunBy[N.akun] && D.akunBy[N.akun].jenis === 'tampungan')) throw new Error('Pilih akun tampungannya.');
  if (N.aturan === 'paket') {
    const K = N.komp.filter((c) => c.angId);
    if (K.length < 2) throw new Error('Paket butuh minimal 2 bagian.');
    if (K.some((c) => !keluar(D.angBy[c.angId]))) throw new Error('Setiap bagian paket harus subjek pengeluaran.');
    if (new Set(K.map((c) => c.angId)).size !== K.length) throw new Error('Ada subjek yang dipilih dua kali di paket.');
    if (K.some((c) => !(c.jml >= 0))) throw new Error('Jumlah bagian tidak valid.');
    if (K.some((c) => MZ.subjPinjaman(D.angBy[c.angId])) && !pj) throw new Error('Pilih pinjaman untuk bagian cicilannya.');
  }
  if (!KVL.ATURAN[N.aturan]) throw new Error('Pilih aturan uang keluarnya.');
  return { nama, tok };
};
KVL.rencanaPenerima = function (D, id, N) {
  const R = kvlR(), p = id ? KVL.penerima(D).find((x) => x.id === id) : null; if (id && !p) throw new Error('Penerima tidak ditemukan.');
  const { nama } = KVL.periksa(D, N, id), pid = p ? p.id : KVL.idPenerima(D), K = N.aturan === 'paket' ? N.komp.filter((c) => c.angId) : N.aturan === 'kategori' ? [N.komp[0]] : [{ angId: '', jml: null }];
  const umum = { 'Id Penerima': pid, Nama: nama, Kenali: KVL.token(N.kenali).map((o) => o.t).join(', '), Aturan: N.aturan, 'Id Pinjaman': N.pinj || '', Akun: N.aturan === 'tampungan' ? N.akun : '', Mulai: N.mulai || '', Aktif: N.aktif === false ? 'Tidak' : '' };
  const baris = K.map((c) => Object.assign({}, umum, { 'Anggaran Id': c.angId || '', Jumlah: N.aturan === 'paket' ? (c.jml || 0) / 100 : '' }));
  const T = D.T.Penerima, lama = p ? p.rows : [];
  baris.forEach((v, i) => { const r = lama[i];
    if (!r) { R.tambah.push({ sheet: 'Penerima', alasan: 'penerima ' + nama, values: Object.assign({ Id: MZ.uid('PN') }, v) }); return; }
    const row = T.rows.find((x) => x._r === r._r); Object.keys(v).forEach((k) => { const l = row ? MZ.cell(T, row, k) : ''; const ln = k === 'Jumlah' && l !== '' ? MZ.sen(l) / 100 : k === 'Mulai' ? MZ.tgl(l) || '' : String(l == null ? '' : l).trim();
      if (String(ln) !== String(v[k])) R.ubah.push({ sheet: 'Penerima', row: r._r, kolom: k, lama: l, baru: v[k], alasan: 'penerima ' + nama }); }); });
  lama.slice(baris.length).forEach((r) => R.hapusBaris.push({ sheet: 'Penerima', row: r._r, alasan: 'bagian paket dihapus' }));
  return kvlAngTulis(D, R);
};
KVL.rencanaHapusPenerima = (D, id) => { const R = kvlR(), p = KVL.penerima(D).find((x) => x.id === id); if (p) p.rows.forEach((r) => R.hapusBaris.push({ sheet: 'Penerima', row: r._r, alasan: 'penerima dihapus' })); return R; };

/* ---------- terapkan aturan ke transaksi yang sudah ada ---------- */
/* apakah transaksi (satu baris koran) sudah mengikuti aturan p */
KVL.sesuai = function (D, p, g) {
  const R = g.rows, J = (a) => a && a.pos;
  if (g.pos === 'Masuk') return !p.pinj || R.every((t) => t.idPinjaman === p.pinj);
  if (p.aturan === 'tampungan') return R.length === 1 && R[0].pindah && R[0].akunPindah === p.akun;
  if (R.some((t) => t.pindah)) return false;
  if (p.aturan === 'kategori') return R.length === 1 && R[0].angId === (p.komp[0] || {}).angId && R[0].idPinjaman === KVL.pinjBagian(D, p, R[0].angId);
  if (p.aturan === 'pinjaman') return R.every((t) => t.idPinjaman === p.pinj && J(D.angBy[t.angId]) === 'Keluar');
  if (p.aturan === 'paket') { const set = new Set(p.komp.map((c) => c.angId)); return R.length >= 1 && R.every((t) => set.has(t.angId) && (t.idPinjaman || '') === KVL.pinjBagian(D, p, t.angId)); }
  return true;
};
/* daftar transaksi penerima p: { g, ok, kunci, usul, sekarang } — g = kelompok satu baris koran */
KVL.daftar = function (D, p) {
  return KVL.kelompok(D, p).filter((g) => g.pos === 'Keluar' || p.pinj).map((g) => {
    const kunci = g.rows.some((t) => KV.terkunci(D, t.akun, t.rekon)), ok = KVL.sesuai(D, p, g), t = g.rows[0];
    const sekarang = t.pindah ? 'pindah ' + (t.pos === 'Keluar' ? 'ke ' : 'dari ') + t.akunPindah : g.rows.length > 1 ? g.rows.length + ' pecahan' : KVA.nama(D.angBy[t.angId]) + (t.idPinjaman ? ' · pinjaman' : '');
    return { g, ok, kunci, sekarang, usul: ok ? null : KVL.usul(D, p, { pos: g.pos, jml: g.jml, tgl: g.tgl, cb: g.cb, akun: g.akun, kvId: g.kvId }) };
  });
};
/* kenapa baris yang memuat nomor/kata penerima p ikut atau tidak (tombol "Terapkan ke transaksi lama" selalu menjelaskan hasilnya).
   → { cocok, siap, ok, kunci, mulai, lain: {nama: n}, belumTrx, masuk, aturan, manual } */
KVL.sebab = function (D, p) {
  const o = { cocok: 0, siap: 0, ok: 0, kunci: 0, mulai: 0, lain: {}, belumTrx: 0, masuk: 0, aturan: 0, manual: 0 }, ada = new Set(D.trx.map((t) => t.kvId).filter(Boolean)), nm = MZ.norm(p.nama);
  const A = Object.fromEntries(KVL.daftar(D, p).map((x) => [x.g.kvId, x]));
  D.konv.forEach((k) => { if (!(k.debet || k.kredit) || !p.kenali.some((t) => KVL.cocok(t, k.cb))) return; o.cocok++;
    if (p.mulai && k.tgl < p.mulai) { o.mulai++; return; } const m = KVL.kenal(D, k.cb); if (m && m.p.id !== p.id) { o.lain[m.p.nama] = (o.lain[m.p.nama] || 0) + 1; return; }
    if (k.kredit && !p.pinj) { o.masuk++; return; } if (!ada.has(k.id)) { o.belumTrx++; return; }
    const x = A[k.id]; if (!x) return; if (x.ok) o.ok++; else if (x.kunci) o.kunci++; else if (x.usul) o.siap++; else o.aturan++; });
  o.manual = D.trx.filter((t) => !t.kvId && !t.pindah && nm.length >= 3 && (!p.mulai || t.tgl >= p.mulai) && (MZ.norm(t.merch || '') === nm || MZ.norm(t.ket || '').indexOf(nm) >= 0)).length;
  return o;
};
/* catatan manual di akun tampungan yang selama ini menerima transfer ke penerima ini — kemungkinan dobel setelah dipecah langsung */
KVL.dobelTampungan = function (D, p, L) {
  if (p.aturan === 'tampungan') return [];
  const akun = [...new Set(L.filter((o) => !o.ok && o.g.t.pindah && o.g.pos === 'Keluar').map((o) => o.g.t.akunPindah))].filter((a) => (D.akunBy[a] || {}).jenis === 'tampungan' && !D.koranAkun[a]);
  if (!akun.length) return [];
  // hanya bulan (anggaran) yang transfernya ikut diterapkan: catatan bulan lain tetap, karena transfernya masih lewat tampungan
  const bln = new Set(L.filter((o) => !o.ok && o.g.t.pindah && akun.includes(o.g.t.akunPindah)).map((o) => KV.ymAng(o.g.tgl)));
  return D.trx.filter((t) => akun.includes(t.akun) && !t.kvId && !t.pindah && t.pos === 'Keluar' && bln.has(KV.ymAng(t.tgl)) && (!p.mulai || t.tgl >= KV.rentang(KV.ymAng(p.mulai))[0])).sort((a, b) => a.tgl.localeCompare(b.tgl));
};
/* satu baris koran (rows) → bagian [{ angId, jml, pinj }]; pindah dilepas dulu (sisi tampungan tanpa koran dihapus) */
KVL.pecahDari = function (D, R, rows, bagian, o) {
  const P = rows.slice().sort((a, b) => a._r - b._r), t0 = P[0], n = bagian.length, tot = (kvlKoran(D, t0.kvId) || { jml: P.reduce((s, x) => s + x.jml, 0) }).jml, info = [];
  KVT.cekKunci(D, P);
  if (!n || bagian.some((b) => !D.angBy[b.angId] || !(b.jml > 0))) throw new Error('Lengkapi subjek dan jumlah tiap bagian.');
  if (bagian.reduce((s, b) => s + b.jml, 0) !== tot) throw new Error('Total bagian ' + MZ.tglLabel(t0.tgl) + ' harus ' + KVB.angka(tot) + '.');
  if (bagian.some((b) => D.angBy[b.angId].pos !== t0.pos || MZ.isPindahKat(D.angBy[b.angId].kat))) throw new Error('Semua bagian harus ' + t0.pos.toLowerCase() + ', bukan pindah.');
  P.forEach((x) => { if (x.pindah) KVS.lepas(D, R, KVT.lawan(D, x), info); });
  const merch = (o && o.merch) || t0.merch || '', ket0 = KVT.polos(t0.ket);
  bagian.forEach((b, i) => {
    const mB = b.merch != null && b.merch !== '' ? KVT.namaMerch(D, b.merch) : merch, ket = [b.ket != null && b.ket !== '' ? String(b.ket).trim() : ket0, n > 1 ? '(pecahan ' + (i + 1) + '/' + n + ')' : ''].filter(Boolean).join(' '), x = P[i];
    const V = Object.assign({ Jumlah: b.jml / 100, 'Biaya Transfer': 0, 'Jumlah Bersih': b.jml / 100, Keterangan: ket, Merchant: mB, 'Merchant Id': KVT.idMerch(D, mB, b.angId), 'Akun Pindah': '', 'Id Pindah': '', 'Id Pinjaman': b.pinj || '' }, KVT.isiAng(D.angBy[b.angId]));
    if (x) KVT.set(R, x, V, (o && o.alasan) || 'aturan penerima');
    else { const r = KVT.baris(D, { tgl: t0.tgl, rekon: t0.rekon, akun: t0.akun, pos: t0.pos, jml: b.jml, angId: b.angId, merch: mB, ket, cb: t0.cb, kvId: t0.kvId, pinj: b.pinj || '', alasan: (o && o.alasan) || 'aturan penerima' }); r.values['Bulan Transaksi'] = t0.bln; r.values['Id Pinjaman'] = b.pinj || ''; R.tambah.push(r); }
  });
  P.slice(n).forEach((x) => R.hapusBaris.push({ sheet: 'Transaksi', row: x._r, alasan: 'pecahan digabung' }));
  return info;
};
/* pilihan = [{ kvId, bagian?: [{angId, jml, pinj}], akunPindah? }] · hapus = Id transaksi tampungan yang dobel */
KVL.rencanaTerapkan = function (D, p, pilihan, hapus) {
  const R = kvlR(), info = [];
  pilihan.forEach((c) => {
    const rows = D.trx.filter((t) => t.kvId === c.kvId); if (!rows.length) throw new Error('Transaksi baris koran ' + c.kvId + ' tidak ditemukan.');
    if (c.akunPindah) {
      if (rows.length > 1) throw new Error(MZ.tglLabel(rows[0].tgl) + ': transaksi yang dipecah tidak bisa dijadikan pindah — gabungkan dulu di Transaksi.');
      const t = rows[0], H = KVT.rencanaUbah(D, t, { v: 'P:' + c.akunPindah, merch: t.merch, ket: KVT.polos(t.ket), tgl: t.tgl, akun: t.akun, jml: t.jml, biaya: 0 }); kvlGab(R, H.R); info.push(...H.info); return;
    }
    info.push(...KVL.pecahDari(D, R, rows, c.bagian, { merch: p.nama }));
  });
  const dh = new Set(R.hapusBaris.map((h) => h.row));
  (hapus || []).forEach((id) => { const t = D.trx.find((x) => x.id === id); if (!t || dh.has(t._r)) return; KVT.cekKunci(D, [t]); R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'catatan tampungan diganti paket' }); dh.add(t._r); });
  R.ubah = R.ubah.filter((u) => !(u.sheet === 'Transaksi' && dh.has(u.row)));
  return { R: kvlAngTulis(D, R), info };
};
/* lonceng & ringkasan: per penerima, berapa transaksi yang belum mengikuti aturannya */
KVL.belum = (D) => KVL.penerima(D).filter((p) => p.aktif).map((p) => { const L = KVL.daftar(D, p).filter((o) => !o.ok && !o.kunci); return { p, n: L.length }; }).filter((x) => x.n);
KVL.ringkas = (D) => { const P = KVL.penerima(D), S1 = KVL.semua(D), B = KVL.belum(D);
  return 'pinjaman: hutang ' + S1.filter((r) => r.hut).length + ' · piutang ' + S1.filter((r) => !r.hut).length + ' · lunas ' + S1.filter((r) => r.st === 'lunas').length + ' · transaksi bertanda ' + D.trx.filter((t) => t.idPinjaman).length + ' · usulan belum ditautkan ' + KVL.usulan(D).reduce((s, u) => s + u.L.length, 0) +
    ' · penerima ' + P.length + ' (' + Object.keys(KVL.ATURAN).map((k) => k + ' ' + P.filter((p) => p.aturan === k).length).join(', ') + ') · belum mengikuti aturan ' + B.reduce((s, x) => s + x.n, 0) +
    (() => { const J = S1.filter((r) => r.hut && KVL.sistem(r.p) === 'cicilan').map((r) => KVL.jadwal(D, r.p)).filter(Boolean); if (!J.length) return '';
      const n = (k) => J.reduce((s, j) => s + j.L.filter((o) => o.st === k).length, 0);
      return '\ncicilan berbunga: ' + J.length + ' pinjaman · ' + new Set(J.map((j) => KVL.namaPenyedia(j.p))).size + ' penyedia · cicilan dibayar ' + n('dibayar') + ' · lewat ' + n('lewat') + ' · belum ' + n('belum') + ' · utuh (belum dipecah) ' + J.reduce((s, j) => s + j.utuh.length, 0) + ' · lebih dari tenor ' + J.filter((j) => j.lebih).length; })(); };

/* ---------- talangan: biaya yang dibayar dulu oleh pemberi pinjaman (tanpa uang lewat bank) ----------
   Akun "Ditalangi" (tampungan tanpa koran, saldo 0, dibuat saat talangan pertama).
     Biaya: Keluar · subjek biaya · Id Pinjaman · Id TLG-…-K (Hutang baru) atau TLB-…-K (Bulanan) → tetap masuk anggaran, bukan pembayaran.
     Terima: SATU baris Masuk per pinjaman × kelompok × bulan anggaran × bulan rekon, Id TLM-<pinjaman>-<bln>-<rekon>-<B|H>,
             jumlah = total biayanya. Disusun otomatis (KVL.susunTalangan) setiap kali ada yang ditulis — ubah/hapus biaya ikut menyesuaikan. */
KVL.TLG = ATURAN.AKUN_TALANGAN;
KVL.reK = /^(TL[GB])-(.+)-K\d*$/;
KVL.talangan = (t) => !!(t && /^TL[GBM]-/.test(t.id || ''));
KVL.KEL = { H: 'Hutang baru', B: 'Bulanan' };
KVL.kelompokK = (id) => (/^TLB-/.test(id || '') ? 'B' : 'H');
KVL.kelompokTeks = (v) => (/^bul/i.test(String(v || '').trim()) ? 'B' : 'H');
/* C = { tgl, pinj, kel ('B'|'H'), bukti, bln, baris: [{ angId, jml, merch, ket, tgl?, pinj?, kel? }] } */
KVL.rencanaTalangan = function (D, C) {
  const R = kvlR(), B = (C.baris && C.baris.length ? C.baris : [{ angId: C.angId, jml: C.jml, merch: C.merch, ket: C.ket }]), banyak = B.length > 1;
  B.forEach((x, i) => {
    const no = banyak ? 'Baris ' + (i + 1) + ': ' : '', tgl = x.tgl || C.tgl, pj = D.pinj.find((q) => q.id === (x.pinj || C.pinj)), a = D.angBy[x.angId], ket = String(x.ket || '').trim(), merch = KVT.namaMerch(D, x.merch), kel = x.kel || C.kel || 'H';
    if (!pj) throw new Error(no + 'pilih siapa yang menalangi (pinjaman hutangnya).');
    if (pj.jenis === 'Piutang') throw new Error(no + pj.nama + ' adalah piutang. Talangan dari orang lain dicatat ke hutang.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl || '')) throw new Error(no + 'isi tanggalnya.');
    if (!(x.jml > 0)) throw new Error(no + 'isi jumlah lebih dari 0.');
    if (!a || a.pos !== 'Keluar' || MZ.isPindahKat(a.kat) || MZ.subjPinjaman(a)) throw new Error(no + 'pilih kategori pengeluarannya (mis. Pendidikan › SPP).');
    if (D.akunBy[KVL.TLG]) KVT.cekKunci(D, [{ akun: KVL.TLG, rekon: MZ.ymOfTgl(tgl) }]);
    const k = KVT.baris(D, { tgl, akun: KVL.TLG, pos: 'Keluar', jml: x.jml, angId: a.id, merch, ket: ket || 'ditalangi ' + pj.nama, bukti: C.bukti, bln: x.bln || (x.tgl ? '' : C.bln) || KV.ymAng(tgl), alasan: 'talangan' });
    k.values.Id = MZ.uid(kel === 'B' ? 'TLB' : 'TLG') + '-K'; k.values['Id Pinjaman'] = pj.id;
    R.tambah.push(k);
  });
  if (!D.akunBy[KVL.TLG]) R.tambah.unshift({ sheet: 'Akun', alasan: 'akun talangan', values: { Akun: KVL.TLG, Tipe: 'Tampungan', 'Saldo Awal': 0, 'Tanggal Saldo Awal': '2020-01-01', Urutan: D.akun.reduce((m, x) => Math.max(m, x.urutan || 0), 0) + 1 } });
  else if (D.akunBy[KVL.TLG].jenis !== 'tampungan') throw new Error('Akun "' + KVL.TLG + '" sudah ada tetapi bukan tampungan.');
  KVL.susunTalangan(D, R);
  return { R: kvlAngTulis(D, KVT.angBaru ? KVT.angBaru(D, R) : R), info: [] };
};
/* rincian satu baris Terima (TLM-…): biaya pinjaman yang sama di bulan anggaran & rekon yang sama, kedua kelompok */
KVL.terima = (t) => !!(t && /^TLM-/.test(t.id || ''));
KVL.rincianTerima = function (D, m) {
  const x = /^TLM-(.+)-(\d{6})-(\d{6})-([BH])$/.exec(m.id || ''); if (!x) return null;
  const L = D.trx.filter((t) => t.akun === KVL.TLG && t.pos === 'Keluar' && t.idPinjaman === x[1] && (t.bln || KV.ymAng(t.tgl)) === x[2] && (t.rekon || MZ.ymOfTgl(t.tgl)) === x[3]).sort((a, b) => a.tgl.localeCompare(b.tgl) || a._r - b._r);
  const G = ['B', 'H'].map((k) => { const I = L.filter((t) => KVL.kelompokK(t.id) === k); return { k, nama: KVL.KEL[k], L: I, jml: I.reduce((s, t) => s + t.jml, 0) }; });
  return { pinj: x[1], bln: x[2], rekon: x[3], kel: x[4], L, G, jml: L.reduce((s, t) => s + t.jml, 0) };
};
/* pindahkan biaya talangan ke kelompok lain (ganti awalan Id TLG ↔ TLB); Terima disusun ulang oleh susunTalangan */
KVL.rencanaKelompok = function (D, L, kel) {
  const R = kvlR(); L.forEach((t) => { const m = KVL.reK.exec(t.id || ''); if (!m || KVL.kelompokK(t.id) === kel) return; KVT.cekKunci(D, [t]); R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id', lama: t.id, baru: (kel === 'B' ? 'TLB' : 'TLG') + t.id.slice(3), alasan: 'talangan: kelompok ' + KVL.KEL[kel] }); });
  return KVL.susunTalangan(D, R);
};
/* susun baris Terima talangan dari keadaan SESUDAH rencana R (disimulasikan di memori), lalu tambahkan selisihnya ke R. Idempoten.
   Juga merapikan data model lama: Terima per biaya (TLG-x-M) dihapus, biaya lamanya diberi Id Pinjaman. */
KVL.susunTalangan = function (D, R) {
  if (!R) return R;
  const sentuh = (R.tambah || []).some((t) => t.sheet === 'Transaksi' && t.values.Akun === KVL.TLG) || D.trx.some((t) => t.akun === KVL.TLG);
  if (!sentuh) return R;
  const hapus = new Set((R.hapusBaris || []).filter((h) => h.sheet === 'Transaksi').map((h) => h.row)), K = {};
  const ubahan = {}; (R.ubah || []).filter((u) => u.sheet === 'Transaksi').forEach((u) => { (ubahan[u.row] = ubahan[u.row] || {})[u.kolom] = u.baru; });
  const sen = (v) => Math.round(+v * 100);
  // keadaan sesudah: baris lama (dengan ubahan) + baris baru
  const L = D.trx.filter((t) => !hapus.has(t._r)).map((t) => { const u = ubahan[t._r] || {}; return { _r: t._r, id: u.Id != null ? u.Id : t.id, akun: u.Akun != null ? u.Akun : t.akun, pos: u.Pos != null ? u.Pos : t.pos, tgl: u.Tanggal != null ? MZ.tgl(u.Tanggal) || t.tgl : t.tgl, bln: u['Bulan Transaksi'] != null ? String(u['Bulan Transaksi']) : t.bln, rekon: u['Bulan Rekon'] != null ? String(u['Bulan Rekon']) : t.rekon, jml: u['Jumlah Bersih'] != null ? sen(u['Jumlah Bersih']) : u.Jumlah != null ? sen(u.Jumlah) : t.bersih, pinj: u['Id Pinjaman'] != null ? u['Id Pinjaman'] : t.idPinjaman || '' }; })
    .concat((R.tambah || []).filter((t) => t.sheet === 'Transaksi').map((t) => { const v = t.values; return { baru: t, id: v.Id, akun: v.Akun, pos: v.Pos, tgl: MZ.tgl(v.Tanggal) || v.Tanggal, bln: String(v['Bulan Transaksi'] || ''), rekon: String(v['Bulan Rekon'] || ''), jml: sen(v['Jumlah Bersih'] != null && v['Jumlah Bersih'] !== '' ? v['Jumlah Bersih'] : v.Jumlah), pinj: v['Id Pinjaman'] || '' }; }));
  const tl = L.filter((t) => t.akun === KVL.TLG);
  // model lama: biaya TLG-x-K tanpa Id Pinjaman → ambil dari pasangannya TLG-x-M
  tl.forEach((t) => { if (t.pos !== 'Keluar' || t.pinj) return; const m = /^(TLG-.+)-K$/.exec(t.id || ''); const M = m && D.trx.find((x) => x.id === m[1] + '-M'); if (M && M.idPinjaman) { t.pinj = M.idPinjaman; if (t._r != null) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id Pinjaman', lama: '', baru: M.idPinjaman, alasan: 'talangan: biaya ditandai pinjaman' }); else t.baru.values['Id Pinjaman'] = M.idPinjaman; } });
  tl.filter((t) => t.pos === 'Keluar' && t.pinj && D.pinj.some((q) => q.id === t.pinj)).forEach((t) => { const kel = KVL.kelompokK(t.id), bln = t.bln || KV.ymAng(t.tgl), rk = t.rekon || MZ.ymOfTgl(t.tgl), id = 'TLM-' + t.pinj + '-' + bln + '-' + rk + '-' + kel;
    const g = K[id] = K[id] || { id, pinj: t.pinj, kel, bln, rk, jml: 0, n: 0, tgl: '' }; g.jml += t.jml; g.n++; if (t.tgl > g.tgl) g.tgl = t.tgl; });
  const ada = tl.filter((t) => t.pos === 'Masuk' && /^TL[GM]-/.test(t.id || ''));
  const aM = Object.keys(K).length ? KVL.angPinj(D, 'Hutang', 'Masuk') : null;
  const beku = (rk) => KV.terkunci(D, KVL.TLG, rk);   // bulan rekon Ditalangi yang dikunci tidak disentuh
  ada.forEach((t) => { if (K[t.id] || (t._r != null && beku(t.rekon))) return; if (t._r != null) { R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'talangan: baris terima disusun ulang' }); hapus.add(t._r); } else R.tambah.splice(R.tambah.indexOf(t.baru), 1); });
  Object.values(K).forEach((g) => {
    const pj = D.pinj.find((q) => q.id === g.pinj), ket = KVL.KEL[g.kel] + ' · ' + g.n + ' biaya ditalangi', t = ada.find((x) => x.id === g.id);
    if ((t && t._r != null) || !t ? beku(g.rk) : false) return;
    if (!t) { const r = KVT.baris(D, { tgl: g.tgl, akun: KVL.TLG, pos: 'Masuk', jml: g.jml, angId: aM.id, merch: pj.nama, ket, pinj: pj.id, bln: g.bln, alasan: 'talangan' }); r.values.Id = g.id; r.values['Id Pinjaman'] = pj.id; r.values['Bulan Rekon'] = g.rk; r.values['Bulan Transaksi'] = g.bln; R.tambah.push(r); return; }
    if (t.baru) { Object.assign(t.baru.values, { Jumlah: g.jml / 100, 'Jumlah Bersih': g.jml / 100, Tanggal: g.tgl, Keterangan: ket }); return; }
    const x = D.trx.find((y) => y._r === t._r), set = (kolom, lama, baru) => { if (String(lama) !== String(baru) && !R.ubah.some((u) => u.sheet === 'Transaksi' && u.row === t._r && u.kolom === kolom && String(u.baru) === String(baru))) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom, lama, baru, alasan: 'talangan: total terima' }); };
    if (t.jml !== g.jml) { set('Jumlah', x.jml / 100, g.jml / 100); set('Jumlah Bersih', x.bersih / 100, g.jml / 100); }
    if (t.tgl !== g.tgl) set('Tanggal', x.tgl, g.tgl);
    if (KVT.polos(x.ket) !== ket) set('Keterangan', x.ket, ket);
    if (t.pinj !== g.pinj) set('Id Pinjaman', x.idPinjaman, g.pinj);
  });
  R.ubah = (R.ubah || []).filter((u) => !(u.sheet === 'Transaksi' && hapus.has(u.row)));
  if (aM && aM._baru) kvlAngTulis(D, R);
  return R;
};

/* ---------- kunci manual: bulan akun TANPA koran (Ditalangi, Tunai, bulan sementara) ----------
   Disimpan sebagai satu baris Dokumen berpola 'Kunci manual' (tanpa baris Konversi, tanpa Tgl Mulai/Akhir) → KV.terkunci & cekKunci
   langsung berlaku: transaksinya tidak bisa diubah, dihapus, atau ditambah di bulan itu sampai kuncinya dibuka. */
KVL.POLA_KUNCI = ATURAN.POLA_KUNCI_MANUAL;
KVL.adaKoran = (D, akun, ym) => D.konv.some((k) => k.akun === akun && k.rekon === ym);
KVL.kunciManual = (D, akun, ym) => D.dok.find((d) => d.akun === akun && d.rekon === ym && d.pola === KVL.POLA_KUNCI) || null;
KVL.bulanManual = function (D, akun, thn) {
  const n = {}; D.trx.forEach((t) => { if (t.akun === akun && String(t.rekon).slice(0, 4) === thn) n[t.rekon] = (n[t.rekon] || 0) + 1; });
  D.dok.forEach((d) => { if (d.akun === akun && d.pola === KVL.POLA_KUNCI && String(d.rekon).slice(0, 4) === thn && !n[d.rekon]) n[d.rekon] = 0; });
  return Object.keys(n).sort().filter((ym) => !KVL.adaKoran(D, akun, ym)).map((ym) => ({ ym, n: n[ym], kunci: !!KVL.kunciManual(D, akun, ym) }));
};
KVL.rencanaKunciManual = function (D, akun, yms, kunci, waktu) {
  const R = kvlR(), kena = [], lewat = [];
  yms.forEach((ym) => { const d = KVL.kunciManual(D, akun, ym);
    if (KVL.adaKoran(D, akun, ym)) { lewat.push(ym); return; }   // bulan berkoran: pakai kunci koran
    if (kunci && !d) { R.tambah.push({ sheet: 'Dokumen', alasan: 'kunci manual', values: { 'Id Dokumen': 'KUNCI-' + akun.replace(/\s+/g, '_') + '-' + ym, Akun: akun, 'Pola Konversi': KVL.POLA_KUNCI, 'Bulan Rekon': ym, Status: 'Dikunci', 'Dikunci Pada': waktu } }); kena.push(ym); }
    else if (!kunci && d) { R.hapusBaris.push({ sheet: 'Dokumen', row: d._r, alasan: 'buka kunci manual' }); kena.push(ym); } });
  return { R, kena, lewat };
};
