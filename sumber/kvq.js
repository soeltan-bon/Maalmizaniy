/* ===== Maalmizaniy · Klaim kerja (reimburse) — logika (murni, bisa diuji di Node) =====
   Satu klaim = satu kelompok: biaya (Keluar) dan uang penggantinya (Masuk) memuat Id klaim yang sama di kolom "Klaim" sheet Transaksi.
   Nominal tidak harus sama: biaya − cair = tidak diganti (batas maksimum dari kantor). Biaya tetap Keluar, tetapi di luar rata-rata belanja rumah.
   Status: belum → diajukan (Tgl Diajukan) → sebagian (ada uang masuk) → selesai (ditandai pengguna). Sheet & kolom dibuat saat pertama dipakai. */
const KVQ = { KOL: ['Klaim Id', 'Nama', 'Tgl Diajukan', 'Selesai', 'Catatan'], HARI_BELUM: 14, HARI_TUNGGU: 30 };
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Klaim) {
  MZ.SCHEMA.Klaim = KVQ.KOL.slice(); MZ.OPSIONAL.push('Klaim'); MZ.SCHEMA.Transaksi.push('Klaim'); (MZ.KOLOM_OPSIONAL.Transaksi = MZ.KOLOM_OPSIONAL.Transaksi || []).push('Klaim');
  const b4 = MZ.bangun; MZ.bangun = function (raw) { const D = b4.apply(this, arguments), T = D.T.Transaksi, K = D.T.Klaim, s = MZ.str;
    D.klaim = K.col['Klaim Id'] == null ? [] : K.rows.map((r) => ({ _r: r._r, id: s(K, r, 'Klaim Id'), nama: s(K, r, 'Nama'), ajukan: MZ.tgl(MZ.cell(K, r, 'Tgl Diajukan')) || '', selesai: /^(ya|true|1)$/i.test(s(K, r, 'Selesai')), ket: s(K, r, 'Catatan') })).filter((k) => k.id);
    if (T.col.Klaim != null) { const by = {}; D.trx.forEach((t) => { by[t._r] = t; }); T.rows.forEach((r) => { if (by[r._r]) by[r._r].klaim = s(T, r, 'Klaim'); }); } return D; };
}
KVQ.ST = { belum: ['○', 'Belum diajukan', 'kuning'], diajukan: ['◷', 'Diajukan', 'biru'], sebagian: ['◐', 'Cair sebagian', 'biru'], selesai: ['✓', 'Selesai', 'hijau'] };
KVQ.cari = (D, id) => (D.klaim || []).find((k) => k.id === id) || null;
KVQ.nama = (D, id) => (KVQ.cari(D, id) || {}).nama || id;
/* semua klaim beserta hitungannya; yang perlu dikerjakan dulu */
KVQ.semua = function (D, kini) {
  const G = {}; D.trx.forEach((t) => { if (t.klaim && !t.pindah) (G[t.klaim] = G[t.klaim] || []).push(t); });
  return (D.klaim || []).map((k) => { const T = (G[k.id] || []).sort((a, b) => a.tgl.localeCompare(b.tgl)), B = T.filter((t) => t.pos === 'Keluar'), M = T.filter((t) => t.pos === 'Masuk'), j = (L) => L.reduce((s, t) => s + t.bersih, 0), biaya = j(B), cair = j(M), tgl = B.length ? B[0].tgl : '';
    const st = k.selesai ? 'selesai' : M.length ? 'sebagian' : k.ajukan ? 'diajukan' : 'belum', hari = st === 'belum' ? (tgl ? MZ.hariSelisih(tgl, kini) : 0) : st === 'selesai' ? 0 : MZ.hariSelisih(k.ajukan || (M[0] || {}).tgl || tgl || kini, kini);
    return Object.assign({}, k, { B, M, biaya, cair, tgl, st, hari, sisa: k.selesai ? 0 : Math.max(0, biaya - cair), tak: k.selesai ? biaya - cair : 0, telat: B.length > 0 && (st === 'belum' ? hari >= KVQ.HARI_BELUM : st !== 'selesai' && hari >= KVQ.HARI_TUNGGU) }); })
    .sort((a, b) => ['belum', 'sebagian', 'diajukan', 'selesai'].indexOf(a.st) - ['belum', 'sebagian', 'diajukan', 'selesai'].indexOf(b.st) || (a.st === 'selesai' ? b.tgl.localeCompare(a.tgl) : a.tgl.localeCompare(b.tgl)));
};
KVQ.ingat = function (D, kini) { const L = KVQ.semua(D, kini).filter((k) => k.telat), b = L.filter((k) => k.st === 'belum'), t = L.filter((k) => k.st !== 'belum'), mx = (A) => A.reduce((m, k) => Math.max(m, k.hari), 0); return { n: L.length, belum: b.reduce((s, k) => s + k.B.length, 0), hBelum: mx(b), tunggu: t.length, hTunggu: mx(t) }; };
/* uang kantor yang belum kembali — informasi, tidak dihitung sebagai uang bebas */
KVQ.menunggu = (D, kini) => KVQ.semua(D, kini).reduce((s, k) => s + k.sisa, 0);
/* mungkin biaya kerja yang belum ditandai: tiket, hotel, taksi dalam 60 hari terakhir (hanya usulan, tidak jadi pengingat) */
KVQ.RE = /\b(tiket|ticket|pesawat|garuda|citilink|lion ?air|batik air|air ?asia|pelita air|kereta|whoosh|kcic|traveloka|agoda|booking\.com|hotel|penginapan|taksi|taxi|blue ?bird|go ?car|grab ?car|airport|bandara)\b/i;
KVQ.usul = (D, kini) => D.trx.filter((t) => { if (t.pindah || t.pos !== 'Keluar' || t.klaim || !t.tgl || t.tgl > kini || MZ.hariSelisih(t.tgl, kini) > 60 || KV.terkunci(D, t.akun, t.rekon)) return false; const k = KVT.katDi(D, t); return KVQ.RE.test([k.subj, k.obj, t.merch, t.cb, t.ket].join(' ')); });
/* uang masuk yang mungkin pengganti klaim k: sesudah biaya pertama, belum dipakai klaim lain; yang subjeknya klaim/benefit dulu */
KVQ.calon = function (D, k) {
  const sk = (t) => { const a = KVT.katDi(D, t); return (/klaim|benefit|reimburs/i.test([a.subj, t.ket, t.cb].join(' ')) ? 0 : 1) + (t.bersih <= k.biaya - k.cair ? 0 : 0.5); };
  return D.trx.filter((t) => !t.pindah && t.pos === 'Masuk' && !t.klaim && t.tgl >= (k.tgl || '') && !KVW.pinj(D, t) && !KV.terkunci(D, t.akun, t.rekon)).sort((a, b) => sk(a) - sk(b) || a.tgl.localeCompare(b.tgl)).slice(0, 8);
};
/* ---------- tulis ---------- */
KVQ.kosong = () => ({ ubah: [], tambah: [], hapusBaris: [] });
KVQ.idBaru = (D) => { let n = (D.klaim || []).reduce((m, k) => Math.max(m, +((/^KLM-(\d+)$/.exec(k.id) || [])[1] || 0)), 0) + 1; return 'KLM-' + String(n).padStart(3, '0'); };
KVQ.baris = function (D, nama) { nama = String(nama || '').replace(/\s+/g, ' ').trim(); if (!nama) throw new Error('Isi nama klaimnya, mis. Dinas Surabaya Maret.'); if ((D.klaim || []).some((k) => MZ.norm(k.nama) === MZ.norm(nama))) throw new Error('Klaim "' + nama + '" sudah ada. Pilih dari daftar.'); const id = KVQ.idBaru(D); return { id, t: { sheet: 'Klaim', alasan: 'klaim baru', values: { 'Klaim Id': id, Nama: nama, 'Tgl Diajukan': '', Selesai: '', Catatan: '' } } }; };
KVQ.ubah = function (D, k, V) { const R = KVQ.kosong(), l = { Nama: k.nama, 'Tgl Diajukan': k.ajukan, Selesai: k.selesai ? 'Ya' : '', Catatan: k.ket }; Object.keys(V).forEach((c) => { if (String(l[c] || '') !== String(V[c] || '')) R.ubah.push({ sheet: 'Klaim', row: k._r, kolom: c, lama: l[c] || '', baru: V[c], alasan: 'klaim' }); }); return R; };
/* pasang/lepas transaksi; bulan terkunci tidak disentuh. id '' = lepas */
KVQ.pasang = function (D, L, id, R) { R = R || KVQ.kosong(); let n = 0, kunci = 0; L.forEach((t) => { if (t.pindah || (t.klaim || '') === id) return; if (KV.terkunci(D, t.akun, t.rekon)) { kunci++; return; } n++; R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Klaim', lama: t.klaim || '', baru: id, alasan: 'klaim' }); }); return { R, n, kunci }; };
KVQ.hapus = function (D, k) { const T = D.trx.filter((t) => t.klaim === k.id), P = KVQ.pasang(D, T, ''); if (P.kunci) throw new Error(P.kunci + ' transaksinya ada di bulan terkunci. Buka kuncinya dulu.'); P.R.hapusBaris.push({ sheet: 'Klaim', row: k._r, alasan: 'klaim dihapus' }); return P.R; };
/* dari laci transaksi: N.klaim = id | '' | '+' (klaim baru bernama N.klBaru); pecahan baru ikut klaimnya */
KVQ.laci = function (D, t, N, R) {
  if (N.klaim == null || (N.v || '').startsWith('P:') || (N.klaim || '') === (t.klaim || '')) return R; let id = N.klaim; if (id === '+') { const o = KVQ.baris(D, N.klBaru); id = o.id; R.tambah.unshift(o.t); }
  const hp = new Set(R.hapusBaris.filter((h) => h.sheet === 'Transaksi').map((h) => h.row)), T = (KVT.pecahan(D, t) || [t]).filter((x) => !hp.has(x._r)), H = KVQ.pasang(D, T, id, R); if (H.kunci) throw new Error('Bulannya dikunci. Buka kuncinya dulu.');
  R.tambah.forEach((x) => { if (x.alasan === 'pecah') x.values.Klaim = id; }); return R;
};
/* realisasi tanpa biaya kerja, untuk rata-rata & tren belanja rumah */
KVQ.rumah = function (D, real) {
  if (!real || !(D.klaim || []).length) return real; if (D._kvqR && D._kvqR.real === real) return D._kvqR.o; const ada = new Set(D.klaim.map((k) => k.id)), o = Object.assign({}, real), sl = {};
  D.trx.forEach((t) => { if (!t.klaim || !ada.has(t.klaim) || t.pindah || t.biayaTf || t.pos !== 'Keluar' || !t.angId || !t.bln || !real[t.angId]) return; if (!sl[t.angId]) { o[t.angId] = Object.assign({}, real[t.angId]); sl[t.angId] = 1; } o[t.angId][t.bln] = (o[t.angId][t.bln] || 0) - t.bersih; });
  D._kvqR = { real, o }; return o;
};
if (typeof module !== 'undefined') module.exports = KVQ;
