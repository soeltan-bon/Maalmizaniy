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
  const b2 = MZ.bangun; MZ.bangun = function (raw) { const D = b2.apply(this, arguments); try { const T = D.T.Pinjaman; T.rows.forEach((r) => { const p = D.pinj.find((x) => x._r === r._r); if (p) p.ket = MZ.str(T, r, 'Keterangan'); }); } catch (e) {} return D; }; }
if (typeof KVO !== 'undefined' && KVO.SHEET && !KVO.SHEET.includes('Penerima')) KVO.SHEET.push('Penerima');
KVL.ATURAN = { kategori: 'Kategori tetap', paket: 'Paket dipecah', pinjaman: 'Pinjaman', tampungan: 'Tampungan' };
KVL.JENIS = { Hutang: { cair: 'Masuk', lCair: 'Diterima', lBayar: 'Dibayar' }, Piutang: { cair: 'Keluar', lCair: 'Dipinjamkan', lBayar: 'Kembali' } };
const kvlR = () => ({ ubah: [], tambah: [], hapusBaris: [] });
const kvlGab = (R, X1) => { R.ubah.push(...X1.ubah); R.tambah.push(...X1.tambah); X1.hapusBaris.forEach((h) => { if (!R.hapusBaris.some((x) => x.sheet === h.sheet && x.row === h.row)) R.hapusBaris.push(h); }); return R; };

/* ---------- pinjaman: angka & mutasi ---------- */
KVL.hitung = function (D, p, kini) {
  const J = KVL.JENIS[p.jenis] || KVL.JENIS.Hutang, T = D.trx.filter((t) => t.idPinjaman === p.id).sort((x, y) => x.tgl.localeCompare(y.tgl) || x._r - y._r);
  let sisa = p.pokok || 0, cair = p.pokok || 0, bayar = 0; const M = [];
  T.forEach((t) => { const c = t.pos === J.cair, v = t.bersih; if (c) { cair += v; sisa += v; } else { bayar += v; sisa -= v; } M.push({ t, cair: c ? v : 0, bayar: c ? 0 : v, sisa }); });
  // perkiraan lunas: rata-rata pembayaran per bulan sejak pembayaran pertama (v8.6)
  const tB = T.filter((t) => t.pos !== J.cair); let laju = 0, lunas = '';
  kini = kini || MZ.hariIni();
  if (tB.length && sisa > 0) { const bln = Math.max(1, MZ.hariSelisih(tB[0].tgl, kini) / 30.44); laju = tB.reduce((s, t) => s + t.bersih, 0) / bln; if (laju > 0) lunas = MZ.ymAdd(MZ.ymOfTgl(kini), Math.ceil(sisa / laju)); }
  return { p, J, hut: p.jenis !== 'Piutang', T, M, cair, bayar, sisa, laju, lunas, st: sisa <= 0 && (cair > 0 || T.length) ? 'lunas' : 'aktif', akhir: T.length ? T[T.length - 1].tgl : '' };
};
KVL.semua = (D, kini) => D.pinj.map((p) => KVL.hitung(D, p, kini));
/* tabel setahun (Jan–Des, Bulan Transaksi): diterima · dibayar · sisa akhir bulan (— sebelum pinjaman dimulai & bulan yang belum datang) · jumlah transaksi */
KVL.tahun = (r) => { const Y = new Set(r.M.map((m) => (m.t.bln || MZ.ymOfTgl(m.t.tgl)).slice(0, 4))); if (r.p.tgl) Y.add(r.p.tgl.slice(0, 4)); if (!Y.size) Y.add(MZ.hariIni().slice(0, 4)); return [...Y].sort(); };
KVL.setahun = function (r, th) {
  const bl = (m) => m.t.bln || MZ.ymOfTgl(m.t.tgl), awal = r.p.tgl ? MZ.ymOfTgl(r.p.tgl) : r.M.length ? bl(r.M[0]) : '', kini = KV.ymAng(MZ.hariIni());
  return MZ.MON.map((_, i) => { const ym = th + String(i + 1).padStart(2, '0'), L = r.M.filter((m) => bl(m) === ym), sb = r.M.filter((m) => bl(m) <= ym);
    const sisa = L.length ? sb[sb.length - 1].sisa : !awal || ym < awal || ym > kini ? null : sb.length ? sb[sb.length - 1].sisa : r.p.pokok || 0;
    return { ym, n: L.length, cair: L.reduce((s, m) => s + m.cair, 0), bayar: L.reduce((s, m) => s + m.bayar, 0), sisa }; });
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
  if (!p) R.tambah.push({ sheet: 'Pinjaman', alasan: 'pinjaman baru', values: Object.assign({ 'Id Pinjaman': KVL.idPinj(D) }, V) });
  else { const L = { Nama: p.nama, 'Jenis (Hutang/Piutang)': p.jenis, 'Pokok Awal': p.pokok == null ? '' : p.pokok / 100, 'Tgl Mulai': p.tgl || '', Akun: p.akun || '', Keterangan: p.ket || '' };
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
  P.forEach((x) => { if (x.pindah) KVT.lepasLawan(D, R, KVT.lawan(D, x), info); });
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
    ' · penerima ' + P.length + ' (' + Object.keys(KVL.ATURAN).map((k) => k + ' ' + P.filter((p) => p.aturan === k).length).join(', ') + ') · belum mengikuti aturan ' + B.reduce((s, x) => s + x.n, 0); };

/* ---------- talangan: biaya yang dibayar dulu oleh pemberi pinjaman (tanpa uang lewat bank) ----------
   Dua baris berpasangan di akun "Ditalangi" (tampungan tanpa koran, saldo 0, dibuat saat talangan pertama):
     Id TLG-…-M  Masuk  · subjek Terima pinjaman · Id Pinjaman → hutang bertambah
     Id TLG-…-K  Keluar · subjek biaya (mis. Pendidikan › SPP) → tetap masuk realisasi anggaran
   Saldo akun Ditalangi selalu 0. Mengubah tanggal/jumlah/bulan atau menghapus satu baris ikut ke pasangannya (KVL.sinkronTalangan). */
KVL.TLG = 'Ditalangi';
KVL.reTlg = /^(TLG-.+)-([MK])$/;
KVL.pasangan = (D, t) => { const m = t && KVL.reTlg.exec(t.id || ''); return m ? D.trx.find((x) => x.id === m[1] + (m[2] === 'M' ? '-K' : '-M')) || null : null; };
KVL.talangan = (t) => !!(t && KVL.reTlg.test(t.id || ''));
/* C = { tgl, pinj, bukti, bln, baris: [{ angId, jml, merch, ket, tgl?, pinj? }] }  (tanpa baris: satu baris dari angId/jml/merch/ket)
   tiap baris = satu pasangan Masuk (hutang) + Keluar (biaya); tanggal & pemberi talangan baris menimpa yang di atas */
KVL.rencanaTalangan = function (D, C) {
  const R = kvlR(), B = (C.baris && C.baris.length ? C.baris : [{ angId: C.angId, jml: C.jml, merch: C.merch, ket: C.ket }]), banyak = B.length > 1, aM = KVL.angPinj(D, 'Hutang', 'Masuk');
  B.forEach((x, i) => {
    const no = banyak ? 'Baris ' + (i + 1) + ': ' : '', tgl = x.tgl || C.tgl, pj = D.pinj.find((q) => q.id === (x.pinj || C.pinj)), a = D.angBy[x.angId], ket = String(x.ket || '').trim(), merch = KVT.namaMerch(D, x.merch);
    if (!pj) throw new Error(no + 'pilih siapa yang menalangi (pinjaman hutangnya).');
    if (pj.jenis === 'Piutang') throw new Error(no + pj.nama + ' adalah piutang. Talangan dari orang lain dicatat ke hutang.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl || '')) throw new Error(no + 'isi tanggalnya.');
    if (!(x.jml > 0)) throw new Error(no + 'isi jumlah lebih dari 0.');
    if (!a || a.pos !== 'Keluar' || MZ.isPindahKat(a.kat) || MZ.subjPinjaman(a)) throw new Error(no + 'pilih kategori pengeluarannya (mis. Pendidikan › SPP).');
    if (D.akunBy[KVL.TLG]) KVT.cekKunci(D, [{ akun: KVL.TLG, rekon: MZ.ymOfTgl(tgl) }]);
    const id = MZ.uid('TLG'), bln = (x.tgl ? '' : C.bln) || KV.ymAng(tgl);
    const m = KVT.baris(D, { tgl, akun: KVL.TLG, pos: 'Masuk', jml: x.jml, angId: aM.id, merch: pj.nama, ket: ['ditalangi ' + pj.nama + ': ' + (a.subj || KVA.nama(a)), ket].filter(Boolean).join(' · '), pinj: pj.id, bln, alasan: 'talangan' });
    const k = KVT.baris(D, { tgl, akun: KVL.TLG, pos: 'Keluar', jml: x.jml, angId: a.id, merch, ket: ket || 'ditalangi ' + pj.nama, bukti: C.bukti, bln, alasan: 'talangan' });
    m.values.Id = id + '-M'; k.values.Id = id + '-K'; m.values['Id Pinjaman'] = pj.id; k.values['Id Pinjaman'] = '';
    R.tambah.push(m, k);
  });
  if (!D.akunBy[KVL.TLG]) R.tambah.unshift({ sheet: 'Akun', alasan: 'akun talangan', values: { Akun: KVL.TLG, Tipe: 'Tampungan', 'Saldo Awal': 0, 'Tanggal Saldo Awal': '2020-01-01', Urutan: D.akun.reduce((m, x) => Math.max(m, x.urutan || 0), 0) + 1 } });
  else if (D.akunBy[KVL.TLG].jenis !== 'tampungan') throw new Error('Akun "' + KVL.TLG + '" sudah ada tetapi bukan tampungan.');
  return { R: kvlAngTulis(D, KVT.angBaru ? KVT.angBaru(D, R) : R), info: [] };
};
/* rencana apa pun: perubahan tanggal/jumlah/bulan dan penghapusan satu sisi talangan ikut ke pasangannya */
KVL.SINKRON = ['Tanggal', 'Bulan Rekon', 'Bulan Transaksi', 'Jumlah', 'Biaya Transfer', 'Jumlah Bersih'];
KVL.sinkronTalangan = function (D, R) {
  if (!R || !D || !D.trx.some((t) => KVL.talangan(t))) return R;
  const byR = {}; D.trx.forEach((t) => { byR[t._r] = t; });
  const hapus = new Set((R.hapusBaris || []).filter((h) => h.sheet === 'Transaksi').map((h) => h.row));
  (R.hapusBaris || []).filter((h) => h.sheet === 'Transaksi').forEach((h) => { const p = KVL.pasangan(D, byR[h.row]); if (p && !hapus.has(p._r)) { R.hapusBaris.push({ sheet: 'Transaksi', row: p._r, alasan: 'pasangan talangan ikut dihapus' }); hapus.add(p._r); } });
  (R.ubah || []).filter((u) => u.sheet === 'Transaksi' && KVL.SINKRON.includes(u.kolom)).forEach((u) => { const p = KVL.pasangan(D, byR[u.row]); if (!p || hapus.has(p._r) || R.ubah.some((x) => x.sheet === 'Transaksi' && x.row === p._r && x.kolom === u.kolom)) return; R.ubah.push({ sheet: 'Transaksi', row: p._r, kolom: u.kolom, lama: '', baru: u.baru, alasan: 'pasangan talangan' }); });
  R.ubah = (R.ubah || []).filter((u) => !(u.sheet === 'Transaksi' && hapus.has(u.row)));
  return R;
};
