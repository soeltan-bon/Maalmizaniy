/* ===== KVA · menu Anggaran & Tagihan (uji) — logika murni, tanpa DOM/jaringan; bisa diuji di Node =====
   Diambil dari v8.6 (MZ.posBulan, paketBulan, form pos/tagihan/paket/kategori/subjek/sederhana), dengan keputusan 17 Des:
   - S1: hanya Mode Sederhana (kelompok Biasa · Tagihan · Tahunan · Di luar; baris Pos per kategori). Kelompok lama lain dibaca "Biasa".
   - P1: satu aturan status tagihan (KVA.status) untuk subjek & komponen paket: lunas ≥ 95%;
     jatuh tempo = kolom Hari (tanpa toleransi), atau tanggal biasanya + 3 hari bila Hari kosong.
   - "tunggu": belum terlihat dibayar, tetapi koran akun yang biasa membayarnya belum mencakup tanggalnya → bukan "lewat".
   Uang dalam sen; bulan 0–11 = kolom Jan–Dec (tanpa tahun: satu set angka untuk semua tahun, sama dengan v8.6). */
const KVA = {};
KVA.LUNAS = ATURAN.LUNAS; KVA.TOLERANSI = ATURAN.TOLERANSI_TEMPO; KVA.KEL = ['Biasa', 'Tagihan', 'Tahunan', 'Di luar'];
KVA.kelDari = { biasa: 'Biasa', tagihan: 'Tagihan', tahunan: 'Tahunan', diluar: 'Di luar' };
KVA.nama = (a) => (a ? a.subj + (a.obj ? ' · ' + a.obj : '') : '(subjek hilang)');
const kvaR = () => ({ ubah: [], tambah: [], hapusBaris: [] });
KVA.idBaru = (D) => { let n = 0; const lihat = (id) => { const m = /^ANG(\d+)$/.exec(id || ''); if (m) n = Math.max(n, +m[1]); };
  // Id yang masih disebut transaksi, merchant, atau tagihan tidak dipakai ulang walau subjeknya sudah dihapus
  D.ang.concat(D.pos).forEach((x) => lihat(x.id)); D.trx.forEach((t) => lihat(t.angId)); D.merch.forEach((m) => lihat(m.angId)); D.paket.forEach((p) => p.komp.forEach((c) => lihat(c.angId)));
  return () => 'ANG' + String(++n).padStart(3, '0'); };

/* ---------- anggaran per tahun ----------
   Kolom opsional "Tahun" di sheet Anggaran. Satu subjek = satu baris dasar (Tahun kosong) + baris bertahun bila tahun itu diubah.
   Baris dasar berlaku s.d. ATURAN.TAHUN_DASAR; tahun tanpa baris sendiri memakai tahun terdekat sebelumnya. Nama, kelompok, dan paket selalu dari baris dasar. */
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Anggaran.includes('Tahun')) { MZ.SCHEMA.Anggaran.push('Tahun'); (MZ.KOLOM_OPSIONAL.Anggaran = MZ.KOLOM_OPSIONAL.Anggaran || []).push('Tahun'); }
KVA.satukanTahun = function (D) {
  ['ang', 'pos'].forEach((n) => { if (!D[n].some((a) => a._thn)) return; const G = {};
    D[n].forEach((a) => { if (a.id && (!G[a.id] || (G[a.id]._thn && (!a._thn || a._thn < G[a.id]._thn)))) G[a.id] = a; });   // baris dasar: tanpa tahun, atau tahun terkecil
    D[n] = D[n].filter((a) => { const d = G[a.id]; if (!d || d === a || !a._thn) return true; d.thn = d.thn || {}; if (!d.thn[a._thn]) d.thn[a._thn] = { _r: a._r, bulan: a.bulan }; else (d.dobelThn = d.dobelThn || []).push(a._r); return false; }); });
};
KVA.bl = function (x, y) { if (!x.thn || !y) return x.bulan; const k = Object.keys(x.thn).filter((t) => t <= String(y)).sort().pop(); return k ? x.thn[k].bulan : x.bulan; };
KVA.barisAng = (x) => [x._r].concat(Object.values(x.thn || {}).map((t) => t._r), x.dobelThn || []);
KVA.hapusAng = (R, x, alasan) => KVA.barisAng(x).forEach((row) => R.hapusBaris.push({ sheet: 'Anggaran', row, alasan }));
KVA.jumlahBl = (L, y) => MZ.MON.map((m, j) => { const S = L.map((a) => KVA.bl(a, y)[j]).filter((v) => v != null); return S.length ? S.reduce((s, v) => s + v, 0) : null; });
KVA.tahunL = (L) => [...new Set(L.flatMap((a) => Object.keys(a.thn || {})))].sort();
/* baris baru untuk subjek/pos yang belum ada: tahun sesudah TAHUN_DASAR = baris dasar kosong + baris tahun itu, supaya tahun lama tidak ikut dianggarkan */
KVA.tambahAng = function (R, V, y, alasan) {
  if (!y || +y <= ATURAN.TAHUN_DASAR || !MZ.MON.some((m) => V[m] !== '' && V[m] != null)) { R.tambah.push({ sheet: 'Anggaran', alasan, values: V }); return; }
  const k = Object.assign({}, V); MZ.MON.forEach((m) => { k[m] = ''; }); R.tambah.push({ sheet: 'Anggaran', alasan, values: k }, { sheet: 'Anggaran', alasan: alasan + ' ' + y, values: Object.assign({}, V, { Tahun: +y }) });
};
if (typeof MZ !== 'undefined') {
  MZ.anggaranBulan = (a, ym) => KVA.bl(a, ym.slice(0, 4))[+ym.slice(4) - 1];
  const ti0 = MZ.tahunanInfo; MZ.tahunanInfo = (a, y) => ti0({ bulan: KVA.bl(a, y) });
}

/* ---------- status tagihan ---------- */
KVA.akunBiasa = (D, angId) => { const T = D.trx.filter((t) => t.angId === angId && !t.pindah).sort((a, b) => a.tgl.localeCompare(b.tgl)); return T.length ? T[T.length - 1].akun : ''; };
KVA.korankurang = function (D, angId, ym, hari) { const ak = KVA.akunBiasa(D, angId); if (!ak || !D.koranAkun[ak]) return ''; return KVT.tercakup(D, ak, KVA.tempo(ym, hari) || KV.rentangTetap(ym)[1]) ? '' : ak; };
/* tanggal jatuh tempo nyata di bulan anggaran ym: tgl 25–31 jatuh di bulan kalender sebelumnya (tgl 28 di "Desember" = 28 Nov) */
KVA.tempo = function (ym, hari) { if (!hari) return ''; const m = hari >= KV.AWAL ? MZ.ymAdd(ym, -1) : ym, akhir = new Date(+m.slice(0, 4), +m.slice(4), 0).getDate(); return m.slice(0, 4) + '-' + m.slice(4) + '-' + String(Math.min(akhir, hari)).padStart(2, '0'); };
/* tanggal biasanya dibayar: nilai tengah menurut urutan di dalam periode 25–24 (26, 28, 2 → 28, bukan 26) */
KVA.hariBiasa = function (D, angId) { const L = D.trx.filter((t) => t.angId === angId && !t.pindah && t.tgl && t.bln).map((t) => ({ h: +t.tgl.slice(8, 10), u: MZ.hariSelisih(KV.rentangTetap(t.bln)[0], t.tgl) })).map((o) => (o.u < 0 ? { h: KV.AWAL, u: 0 } : o)).sort((a, b) => a.u - b.u); return L.length ? L[(L.length - 1) >> 1].h : null; };
/* asal pembayaran: dari koran, atau catatan yang belum punya koran (tetap dihitung sebagai pembayaran) */
KVA.asal = (D, t) => (KVL.biayaTlg(t) && KVT.status(D, t) !== 'koran' ? 'talangan' : { koran: 'koran', sementara: 'sementara', takada: 'takada' }[KVT.status(D, t)] || 'catatan');
KVA.ASAL = { talangan: 'talangan', sementara: 'sementara', takada: 'tidak di koran', catatan: 'catatan' };
/* pembayaran yang dicatat di subjek yang sama tanpa objek (mis. talangan "SPP" untuk tagihan "SPP · Anak 1"): diberikan ke tagihan yang
   belum lunas dan nominalnya ±5%. Hanya untuk status tagihan — kategori transaksinya tidak diubah. { angId: [t] } */
KVA.setara = function (D, real, ym) {
  const out = {}, ids = new Set(D.paket.filter((p) => p.aktif).flatMap((p) => p.komp.map((c) => c.angId)).concat(D.ang.filter((a) => MZ.jenisAng(a) === 'tagihan').map((a) => a.id)));
  const B = [...ids].map((id) => D.angBy[id]).filter((a) => a && a.pos === 'Keluar').map((a) => ({ a, sisa: (MZ.anggaranBulan(a, ym) || 0) - (((real[a.id] || {})[ym]) || 0) })).filter((o) => o.sisa > 0); if (!B.length) return out;
  D.trx.forEach((t) => { if (t.bln !== ym || t.pindah || t.pos !== 'Keluar' || ids.has(t.angId) && MZ.anggaranBulan(D.angBy[t.angId] || { bulan: [] }, ym)) return;
    const c = B.filter((o) => o.a.id !== t.angId && o.sisa > 0 && KVD.samaSubjek(D, t.angId, o.a.id) && Math.abs(t.bersih - o.sisa) <= o.sisa * ATURAN.TOLERANSI_BAYAR).sort((x, y) => Math.abs(t.bersih - x.sisa) - Math.abs(t.bersih - y.sisa))[0];
    if (c) { (out[c.a.id] = out[c.a.id] || []).push(t); c.sisa = 0; } });
  return out;
};
KVA.status = function (D, real, o, ym, kini, setara) {
  const a = D.angBy[o.angId], jml = a ? MZ.anggaranBulan(a, ym) || 0 : o.jml || 0, lain = (setara && setara[o.angId]) || [], bayar = (((real[o.angId] || {})[ym]) || 0) + lain.reduce((s, t) => s + t.bersih, 0), hari = o.hari || KVA.hariBiasa(D, o.angId), tempo = KVA.tempo(ym, hari), ymIni = KV.ymAng(kini);
  const lewat = ym < ymIni || (ym === ymIni && !!hari && MZ.hariSelisih(tempo, kini) > (o.hari ? 0 : KVA.TOLERANSI)), tunda = lewat ? KVA.korankurang(D, o.angId, ym, hari) : '';
  const st = !jml ? (bayar > 0 ? 'lunas' : 'kosong') : bayar >= jml * KVA.LUNAS ? 'lunas' : bayar > 0 ? 'kurang' : lewat ? (tunda ? 'tunggu' : 'lewat') : 'belum';
  const T = D.trx.filter((t) => t.angId === o.angId && t.bln === ym && !t.pindah).concat(lain), asal = [...new Set(T.map((t) => KVA.asal(D, t)).filter((x) => x !== 'koran'))];
  return { angId: o.angId, a, jml, bayar, hari, tempo, st, tunda, T, lain, asal, belumKoran: T.filter((t) => KVA.asal(D, t) !== 'koran').reduce((s, t) => s + t.bersih, 0), bukti: T.some((t) => t.bukti) };
};
/* daftar tagihan bulan ym: paket + subjek Tagihan tanpa paket */
KVA.tagihan = function (D, real, ym, kini) {
  const setara = KVA.setara(D, real, ym), masuk = new Set(), buat = (p, K) => {
    const st = K.every((o) => o.st === 'lunas') ? 'lunas' : K.some((o) => o.st === 'lewat') ? 'lewat' : K.some((o) => o.bayar > 0) ? 'sebagian' : K.some((o) => o.st === 'tunggu') ? 'tunggu' : 'belum', H = K.filter((o) => o.st !== 'lunas' && o.tempo).map((o) => o.tempo).sort();
    return { k: p.id || 'A:' + K[0].angId, p: p.id ? p : null, nama: p.nama, K, total: K.reduce((s, o) => s + o.jml, 0), bayar: K.reduce((s, o) => s + o.bayar, 0), sisa: K.reduce((s, o) => s + Math.max(0, o.st === 'lunas' ? 0 : o.jml - o.bayar), 0), nL: K.filter((o) => o.st === 'lunas').length, belumKoran: K.reduce((s, o) => s + (o.belumKoran || 0), 0), st, tempo: H[0] || '' };
  };
  const out = [];
  D.paket.filter((p) => p.aktif && p.komp.length).forEach((p) => { const K = p.komp.map((c) => { masuk.add(c.angId); return KVA.status(D, real, c, ym, kini, setara); }).filter((o) => o.st !== 'kosong'); if (K.length) out.push(buat(p, K)); });
  D.ang.filter((a) => a.pos === 'Keluar' && MZ.jenisAng(a) === 'tagihan' && !masuk.has(a.id)).forEach((a) => { const o = KVA.status(D, real, { angId: a.id }, ym, kini, setara); if (o.st !== 'kosong') out.push(buat({ id: '', nama: KVA.nama(a) }, [o])); });
  const U = { lewat: 0, sebagian: 1, tunggu: 2, belum: 3, lunas: 4 };
  return out.sort((x, y) => U[x.st] - U[y.st] || (x.tempo || '9').localeCompare(y.tempo || '9') || x.nama.localeCompare(y.nama, 'id'));
};
/* tagihan yang mungkin salah bulan: terbayar dua kali di satu bulan anggaran, kosong di bulan sebelah.
   Telat  → pembayaran paling awal dipindah ke bulan sebelumnya (jatuh tempo 5 Nov dibayar 26 Nov).
   Cepat  → pembayaran paling akhir dipindah ke bulan berikutnya (untuk 5 Des dibayar 22 Nov).
   Pembayarannya harus dekat batas periode (≤ 15 hari dari awal / akhir).
   Diusulkan hanya bila sesudah dipindah kedua bulan sama-sama lunas; jadi tagihan yang memang dibayar dua kali sebulan tidak ikut.
   abai = { idTransaksi: 1 } (pengguna menjawab "memang dua kali") */
KVA.salahBulan = function (D, kini, abai) {
  const ini = KV.ymAng(kini), awal = D.trx.reduce((m, t) => (t.bln && t.bln < m ? t.bln : m), '999999'), out = [], per = {}; abai = abai || {};
  D.trx.forEach((t) => { if (!t.pindah && t.pos === 'Keluar' && t.bln) { const o = per[t.angId] = per[t.angId] || {}; (o[t.bln] = o[t.bln] || []).push(t); } });
  D.ang.filter((a) => a.pos === 'Keluar' && MZ.jenisAng(a) === 'tagihan' && per[a.id]).forEach((a) => { const P = per[a.id], pakai = {};
    Object.keys(P).sort().forEach((ym) => { const T = P[ym].slice().sort((x, y) => x.tgl.localeCompare(y.tgl) || x._r - y._r), jml = MZ.anggaranBulan(a, ym) || 0; if (T.length < 2 || !jml || T.some((t) => abai[t.id])) return;
      const tot = T.reduce((s, t) => s + t.bersih, 0), coba = (t, ke, jenis) => { const j = MZ.anggaranBulan(a, ke) || 0; return !P[ke] && !pakai[ke] && j > 0 && t.bersih >= j * KVA.LUNAS && tot - t.bersih >= jml * KVA.LUNAS ? { a, t, dari: ym, ke, jenis } : null; };
      const sb = MZ.ymAdd(ym, -1), sd = MZ.ymAdd(ym, 1), [m0, m1] = KV.rentang(ym), zt = T[T.length - 1].tgl,
        telat = sb >= awal && MZ.hariSelisih(m0, T[0].tgl) <= ATURAN.HARI_SALAH_BULAN ? coba(T[0], sb, 'telat') : null, cepat = sd <= MZ.ymAdd(ini, 1) && MZ.hariSelisih(zt, m1) <= ATURAN.HARI_SALAH_BULAN ? coba(T[T.length - 1], sd, 'cepat') : null;
      // dua-duanya mungkin: bulan berikutnya masih berjalan = wajar masih kosong, jadi yang diisi bulan sebelumnya; selain itu pilih yang pembayarannya lebih dekat ke batas periodenya
      const u = telat && cepat ? (sd >= ini ? telat : MZ.hariSelisih(m0, telat.t.tgl) <= MZ.hariSelisih(cepat.t.tgl, m1) ? telat : cepat) : telat || cepat;
      if (u) { pakai[u.ke] = 1; out.push(u); } }); });
  return out.sort((x, y) => y.t.tgl.localeCompare(x.t.tgl));
};
KVA.rencanaGeser = (u) => ({ ubah: [{ sheet: 'Transaksi', row: u.t._r, kolom: 'Bulan Transaksi', lama: u.t.bln, baru: u.ke, alasan: 'tagihan ' + u.jenis }], tambah: [], hapusBaris: [] });
KVA.cocokTag = (o, f) => !f || (f === 'lunas' ? o.st === 'lunas' : f === 'lewat' ? o.st === 'lewat' : o.st !== 'lunas');

/* ---------- pos (kategori) ---------- */
KVA.pos = function (D, real, yms) {
  const K = MZ.posBulan(D, real, yms).filter((k) => k.p || k.ang || k.re).sort((a, b) => b.ang + b.re - (a.ang + a.re)), hidup = K.filter((k) => !k.diLuar), s = (f) => hidup.reduce((x, k) => x + f(k), 0);
  K.forEach((k) => { const g = {}; k.biasa.concat(k.tagihan).forEach((x) => { const sb = x.a.sub || x.a.subj, o = g[sb] = g[sb] || { sub: sb, tag: 0, re: 0, n: 0 }; o.tag += x.jml || 0; o.re += x.re; o.n++; }); k.subs = Object.values(g).filter((o) => o.re || o.tag).sort((a, b) => b.re + b.tag - (a.re + a.tag)); });
  const M = D.trx.filter((t) => yms.includes(t.bln) && t.pos === 'Masuk' && !t.pindah), pinj = M.filter(MZ.isPinjamanTrx).reduce((x, t) => x + t.bersih, 0);
  return { K, hidup, luar: K.filter((k) => k.diLuar), flex: s((k) => k.flex), tg: s((k) => k.tg), ang: s((k) => k.ang), re: s((k) => k.re), sisih: s((k) => k.sh), lewat: hidup.filter((k) => k.ang > 0 && k.re > k.ang), tanpa: hidup.filter((k) => !k.ang && k.re > 0),
    masuk: M.reduce((x, t) => x + t.bersih, 0) - pinj, pinj, reLuar: K.reduce((x, k) => x + k.reLuar + (k.diLuar ? k.re : 0), 0) };
};
KVA.tahunan = function (D, real, ym) {
  const y = ym.slice(0, 4), n = +ym.slice(4);
  return D.ang.filter((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && MZ.jenisAng(a) === 'tahunan').map((a) => { const t = MZ.tahunanInfo(a, y), dibayar = MZ.MON.reduce((s, m, i) => s + ((real[a.id] || {})[y + String(i + 1).padStart(2, '0')] || 0), 0);
    return { a, tot: t.tot, sisih: t.sisih, bln: t.bln, kumpul: t.sisih * n, dibayar, lunas: t.tot > 0 && dibayar >= t.tot * KVA.LUNAS }; }).sort((x, y2) => (x.bln[0] == null ? 99 : x.bln[0]) - (y2.bln[0] == null ? 99 : y2.bln[0]));
};
/* rata-rata realisasi n bulan terakhir sampai ym — hanya bulan yang punya transaksi apa pun */
/* rata-rata n bulan SEBELUM ym (bulan ym sendiri tidak ikut: bulan berjalan belum selesai) */
KVA.rata = function (D, real, id, ym, n) { real = KVQ.rumah(D, real); const ada = new Set(D.trx.map((t) => t.bln)), L = Array.from({ length: n }, (_, i) => MZ.ymAdd(ym, -i - 1)).filter((m) => ada.has(m)); return { n: L.length, v: L.length ? Math.round(L.reduce((s, m) => s + ((real[id] || {})[m] || 0), 0) / L.length) : 0 }; };

/* ---------- tren: pengeluaran per kategori / subjek / objek, bulan ke bulan ----------
   yms = bulan anggaran berurutan; aksi = bulan mulai perubahan (mis. mulai hemat) → rata-rata sebelum vs sejak bulan itu.
   Dampak = (rata-rata sebelum − sejak) × jumlah bulan sejak aksi; positif = hemat. Bulan sebelum ada data tidak ikut dirata-rata. */
KVA.tren = function (D, real, yms, dim, aksi) {
  real = KVQ.rumah(D, real);   // biaya kerja yang diklaim bukan belanja rumah
  const m0 = D.trx.reduce((m, t) => (t.bln && t.bln < m ? t.bln : m), '999999'), Y = yms.filter((m) => m >= m0), A0 = Y.filter((m) => m < aksi), A1 = Y.filter((m) => m >= aksi), G = {};
  D.ang.filter((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && !MZ.subjPinjaman(a) && MZ.jenisAng(a) !== 'diluar').forEach((a) => {
    if (dim === 'objek' && !a.obj) return;
    const k = dim === 'kategori' ? a.kat : dim === 'subjek' ? a.kat + '|' + (a.sub || '') + '|' + a.subj : a.kat + '|' + a.subj + '|' + a.obj;
    const g = G[k] = G[k] || { k, kat: a.kat, nama: dim === 'kategori' ? a.kat : dim === 'subjek' ? a.subj : a.obj, sub: dim === 'kategori' ? '' : dim === 'subjek' ? [a.kat, a.sub].filter(Boolean).join(' › ') : a.kat + ' › ' + a.subj, ids: [], v: {} };
    g.ids.push(a.id); yms.forEach((m) => { g.v[m] = (g.v[m] || 0) + ((real[a.id] || {})[m] || 0); }); });
  const rata = (g, L) => (L.length ? Math.round(L.reduce((s, m) => s + g.v[m], 0) / L.length) : null);
  const L = Object.values(G).filter((g) => yms.some((m) => g.v[m])).map((g) => { const r0 = A0.some((m) => g.v[m]) ? rata(g, A0) : null,   // belum pernah ada sebelum aksi = baru, tidak dibandingkan
    r1 = rata(g, A1), d = r0 != null && r1 != null ? r1 - r0 : null;
    // tidak rutin: ada pengeluaran di kurang dari TREN_RUTIN.min dari TREN_RUTIN.dari bulan terakhir (yang sudah ada datanya)
    const L6 = Y.slice(-ATURAN.TREN_RUTIN.dari), nAktif = L6.filter((m) => g.v[m] > 0).length;
    // anggaran per bulan (rata-rata sejak bulan pembanding): subjek-subjeknya + anggaran kategori (belanja sehari-hari) bila per kategori
    const bud = (m) => { return g.ids.reduce((s, id) => s + ((D.angBy[id] && MZ.anggaranBulan(D.angBy[id], m)) || 0), 0) + (dim === 'kategori' ? D.pos.filter((p) => p.pos === 'Keluar' && p.kat === g.kat && !p.diLuar).reduce((s, p) => s + (MZ.anggaranBulan(p, m) || 0), 0) : 0); };
    const ang = A1.length ? Math.round(A1.reduce((s, m) => s + bud(m), 0) / A1.length) : 0;
    return Object.assign(g, { r0, r1, d, pct: d != null && r0 ? d / r0 : null, dampak: d != null ? -d * A1.length : null, tot: yms.reduce((s, m) => s + g.v[m], 0), nAktif, nCek: L6.length, rutin: nAktif >= Math.min(ATURAN.TREN_RUTIN.min, L6.length), ang, vsAng: ang && r1 != null ? r1 - ang : null }); });
  const T = { v: {}, ids: [] }; yms.forEach((m) => { T.v[m] = L.reduce((s, g) => s + g.v[m], 0); }); const t0 = rata(T, A0), t1 = rata(T, A1);
  // ringkasan: hanya yang rutin dan bisa dibandingkan
  const R = L.filter((g) => g.rutin && g.dampak), hm = R.filter((g) => g.dampak > 0), nk = R.filter((g) => g.dampak < 0);
  const ringkas = { hemat: hm.reduce((s, g) => s + g.dampak, 0), nHemat: hm.length, naik: -nk.reduce((s, g) => s + g.dampak, 0), nNaik: nk.length, nTakRutin: L.filter((g) => !g.rutin).length };
  return { L, yms, Y, A0, A1, aksi, ringkas, total: { v: T.v, r0: t0, r1: t1, d: t0 != null && t1 != null ? t1 - t0 : null, dampak: t0 != null && t1 != null ? (t0 - t1) * A1.length : null } };
};

/* tren bertingkat: Kategori › Subjek › Objek (anak menempel di induknya; ringkasan dari tingkat kategori) */
KVA.trenTingkat = function (D, real, yms, aksi) {
  const K = KVA.tren(D, real, yms, 'kategori', aksi), Sj = KVA.tren(D, real, yms, 'subjek', aksi), O = KVA.tren(D, real, yms, 'objek', aksi);
  Sj.L.forEach((s) => { s.tingkat = 1; s.anak = O.L.filter((o) => o.kat === s.kat && o.k.split('|')[1] === s.nama).map((o) => Object.assign(o, { tingkat: 2, induk: s.k })); });
  K.L.forEach((k) => { k.tingkat = 0; k.anak = Sj.L.filter((s) => s.kat === k.kat).map((s) => Object.assign(s, { induk: k.k })); });
  K.semua = K.L.concat(Sj.L, O.L); return K;
};
/* ---------- alat rencana ---------- */
KVA.sel = (R, x, i, v, y) => { const th = y && x.thn && x.thn[y];
  if (y && (th || +y > ATURAN.TAHUN_DASAR)) {
    if (th) { if ((th.bulan[i] == null ? null : th.bulan[i]) !== v) R.ubah.push({ sheet: 'Anggaran', row: th._r, kolom: MZ.MON[i], lama: th.bulan[i], baru: v == null ? '' : v / 100, alasan: 'anggaran ' + y }); return; }
    // tahun ini belum punya baris: dibuat dari angka yang sedang berlaku, lalu selnya diubah
    let t = R.tambah.find((z) => z.sheet === 'Anggaran' && z.values['Anggaran Id'] === x.id && String(z.values.Tahun || '') === String(y)); const B = KVA.bl(x, y);
    if (!t) { if ((B[i] == null ? null : B[i]) === v) return; t = { sheet: 'Anggaran', alasan: 'anggaran ' + y, values: { 'Anggaran Id': x.id, Pos: x.pos, Kategori: x.kat, Subkategori: x.sub || '', Subjek: x.subj || '', Objek: x.obj || '', Kelompok: x.kel || '', Tahun: +y } }; MZ.MON.forEach((m, j) => { t.values[m] = B[j] == null ? '' : B[j] / 100; }); R.tambah.push(t); }
    t.values[MZ.MON[i]] = v == null ? '' : v / 100; return; }
  if ((x.bulan[i] == null ? null : x.bulan[i]) !== v) R.ubah.push({ sheet: 'Anggaran', row: x._r, kolom: MZ.MON[i], lama: x.bulan[i], baru: v == null ? '' : v / 100, alasan: 'anggaran' }); };
KVA.cekV = (v) => { if (v != null && (!isFinite(v) || v < 0)) throw new Error('Jumlahnya tidak valid.'); };
/* Kelompok berganti → salinannya di transaksi ikut (nominal tidak berubah) */
KVA.setKel = function (D, R, a, kel) { if (a.kel === kel) return; R.ubah.push({ sheet: 'Anggaran', row: a._r, kolom: 'Kelompok', lama: a.kel, baru: kel, alasan: 'kelompok' }); D.trx.forEach((t) => { if (t.angId === a.id && t.kel !== kel) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Kelompok', lama: t.kel, baru: kel, alasan: 'kelompok' }); }); };
KVA.idPaket = (D) => 'PKT' + String(D.paket.reduce((m, q) => Math.max(m, +String(q.id).replace(/\D/g, '') || 0), 0) + 1).padStart(3, '0');
KVA.barisPaket = (id, nama, c) => ({ sheet: 'Tagihan', alasan: 'paket ' + nama, values: { 'Id Paket': id, 'Nama Paket': nama, Cara: '', 'Akun Tujuan': '', 'Kata Kunci': '', 'Anggaran Id': c.angId, Jumlah: (c.jml || 0) / 100, Hari: c.hari || '', Aktif: 'Ya' } });

/* satu sel bulan (tab Per bulan); sisa = berlaku s.d. Desember */
KVA.rencanaSel = function (D, id, m, v, sisa, y) { const x = D.angBy[id] || D.pos.find((p) => p.id === id), R = kvaR(); if (!x) throw new Error('Barisnya tidak ditemukan.'); KVA.cekV(v); for (let i = m; i <= (sisa ? 11 : m); i++) KVA.sel(R, x, i, v, y); return R; };
/* pos: anggaran bebas per kategori mulai bulan m s.d. Des; baris dibuat bila belum ada */
KVA.rencanaPos = function (D, kat, N) {
  const R = kvaR(), p = D.pos.find((x) => x.pos === 'Keluar' && x.kat === kat), kel = N.luar ? 'Pos di luar' : 'Pos'; KVA.cekV(N.v);
  if (p) { const B = KVA.bl(p, N.thn); if ((B[N.bln] == null ? null : B[N.bln]) !== N.v) for (let i = N.bln; i < 12; i++) KVA.sel(R, p, i, N.v, N.thn); if (p.diLuar !== !!N.luar) R.ubah.push({ sheet: 'Anggaran', row: p._r, kolom: 'Kelompok', lama: p.kel, baru: kel }); }
  else { const v = { 'Anggaran Id': KVA.idBaru(D)(), Pos: 'Keluar', Kategori: kat, Subkategori: '', Subjek: '', Objek: '', Kelompok: kel }; MZ.MON.forEach((m, i) => { v[m] = i >= N.bln && N.v != null ? N.v / 100 : ''; }); KVA.tambahAng(R, v, N.thn, 'pos baru'); }
  return R;
};
/* subjek: jenis + jumlah + jatuh tempo + paket. N = { jenis, v (sen|null), bln, hari, paket: ''|id|'+', paketNama }
   angka bulan hanya ditulis bila jumlahnya memang diubah — mengganti tanggal/paket tidak menimpa bulan lain */
KVA.rencanaSubjek = function (D, a, N) {
  const R = kvaR(), j0 = a.pos === 'Masuk' ? 'masuk' : MZ.jenisAng(a), j = a.pos === 'Masuk' ? 'masuk' : N.jenis, v = N.v == null || !N.v ? null : N.v, y = N.thn, B = KVA.bl(a, y); KVA.cekV(v);
  if (['tagihan', 'tahunan'].includes(j) && !v) throw new Error('Isi jumlahnya.');
  if (j === 'masuk' || j === 'tagihan') { if (j !== j0 || (B[N.bln] == null ? null : B[N.bln]) !== v) for (let i = 0; i < 12; i++) KVA.sel(R, a, i, i >= N.bln ? v : j === j0 ? (B[i] == null ? null : B[i]) : null, y); }
  else if (j === 'tahunan') { const t = MZ.tahunanInfo(a, y); if (j !== j0 || t.tot !== v || t.bln[0] !== N.bln) for (let i = 0; i < 12; i++) KVA.sel(R, a, i, i === N.bln ? v : null, y); }
  else if (j !== j0) for (let i = 0; i < 12; i++) KVA.sel(R, a, i, null, y);
  if (j !== 'masuk' && (j !== j0 || !KVA.KEL.includes(a.kel))) KVA.setKel(D, R, a, KVA.kelDari[j]);
  // keanggotaan paket (sheet Tagihan)
  const lama = D.paket.flatMap((q) => q.komp.filter((c) => c.angId === a.id).map((c) => ({ q, c })));
  if (j === 'tagihan' && N.paket) {
    const q = D.paket.find((x) => x.id === N.paket), nama = N.paket === '+' ? String(N.paketNama || '').trim() : (q || {}).nama; if (!nama) throw new Error('Isi nama paket barunya.');
    const tetap = lama.length === 1 && q && lama[0].q === q ? lama[0].c : null;
    if (tetap) { [['Jumlah', tetap.jml / 100, v / 100], ['Hari', tetap.hari || '', N.hari || '']].forEach(([k, l, b]) => { if (String(l) !== String(b)) R.ubah.push({ sheet: 'Tagihan', row: tetap._r, kolom: k, lama: l, baru: b }); }); }
    else { lama.forEach((o) => R.hapusBaris.push({ sheet: 'Tagihan', row: o.c._r, alasan: 'pindah paket' })); R.tambah.push(KVA.barisPaket(q ? q.id : KVA.idPaket(D), nama, { angId: a.id, jml: v, hari: N.hari })); }
  } else if (j === 'tagihan' && N.hari && N.hari !== KVA.hariBiasa(D, a.id)) {
    // tanggal jatuh tempo hanya bisa disimpan di sheet Tagihan → subjek ini jadi paket sendiri
    lama.forEach((o) => R.hapusBaris.push({ sheet: 'Tagihan', row: o.c._r, alasan: 'paket sendiri' })); R.tambah.push(KVA.barisPaket(KVA.idPaket(D), KVA.nama(a), { angId: a.id, jml: v, hari: N.hari }));
  } else lama.forEach((o) => R.hapusBaris.push({ sheet: 'Tagihan', row: o.c._r, alasan: 'keluar paket' }));
  return R;
};
/* subjek baru. N = { pos, kat, sub, subj, obj, jenis, v, bln, hari } */
KVA.rencanaBaru = function (D, N) {
  const t = (x) => String(x || '').replace(/\s+/g, ' ').trim(), kat0 = t(N.kat), subj = t(N.subj), obj = t(N.obj), v = N.v || null; KVA.cekV(v);
  if (!kat0 || !subj) throw new Error('Isi Kategori dan Subjek.'); if (MZ.isPindahKat(kat0)) throw new Error('Kategori Pindah diatur aplikasi.');
  const kat = (D.ang.find((a) => MZ.norm(a.kat) === MZ.norm(kat0)) || {}).kat || kat0, sub = (D.ang.find((a) => a.kat === kat && MZ.norm(a.sub) === MZ.norm(t(N.sub))) || {}).sub || t(N.sub);
  if (D.ang.some((a) => a.pos === N.pos && a.kat === kat && MZ.norm(a.subj) === MZ.norm(subj) && MZ.norm(a.obj) === MZ.norm(obj))) throw new Error('Subjek itu sudah ada di ' + kat + '.');
  const j = N.pos === 'Masuk' ? 'masuk' : N.jenis; if (['tagihan', 'tahunan'].includes(j) && !v) throw new Error('Isi jumlahnya.');
  const id = KVA.idBaru(D)(), V = { 'Anggaran Id': id, Pos: N.pos, Kategori: kat, Subkategori: sub, Subjek: subj, Objek: obj, Kelompok: j === 'masuk' ? 'Biasa' : KVA.kelDari[j] }, R = kvaR();
  MZ.MON.forEach((m, i) => { V[m] = v && (j === 'tahunan' ? i === N.bln : (j === 'tagihan' || j === 'masuk') && i >= N.bln) ? v / 100 : ''; });
  KVA.tambahAng(R, V, N.thn, 'subjek baru');
  if (j === 'tagihan' && N.hari) R.tambah.push(KVA.barisPaket(KVA.idPaket(D), subj + (obj ? ' · ' + obj : ''), { angId: id, jml: v, hari: N.hari }));
  return R;
};
/* paket. N = { nama, komp: [{angId, jml, hari}] }, id = '' (baru) | id; jumlah berlaku mulai bulan m s.d. Des bila berubah.
   hasil { R, pindah: [nama subjek yang diambil dari paket lain] } */
KVA.rencanaPaket = function (D, id, N, m, y) {
  const R = kvaR(), nama = String(N.nama || '').replace(/\s+/g, ' ').trim(), K = N.komp.filter((c) => c.angId), ada = new Set(), pindah = [], q0 = D.paket.find((q) => q.id === id);
  if (!nama) throw new Error('Isi nama paketnya.'); if (!K.length) throw new Error('Paket perlu minimal satu komponen.');
  K.forEach((c) => { if (ada.has(c.angId)) throw new Error(KVA.nama(D.angBy[c.angId]) + ' tercantum dua kali.'); ada.add(c.angId); KVA.cekV(c.jml); if (!(c.jml > 0)) throw new Error('Isi jumlah ' + KVA.nama(D.angBy[c.angId]) + '.'); });
  if (q0) q0.rows.forEach((r) => R.hapusBaris.push({ sheet: 'Tagihan', row: r, alasan: 'paket ditulis ulang' }));
  D.paket.forEach((q) => { if (q !== q0) q.komp.forEach((c) => { if (ada.has(c.angId)) { R.hapusBaris.push({ sheet: 'Tagihan', row: c._r, alasan: 'pindah paket' }); pindah.push(KVA.nama(D.angBy[c.angId]) + ' (dari ' + q.nama + ')'); } }); });
  const pid = q0 ? id : KVA.idPaket(D); K.forEach((c) => { R.tambah.push(KVA.barisPaket(pid, nama, c)); const a = D.angBy[c.angId]; if (!a) return; const baru = MZ.jenisAng(a) !== 'tagihan';
    if (baru || (KVA.bl(a, y)[m] || 0) !== c.jml) for (let i = baru ? 0 : m; i < 12; i++) KVA.sel(R, a, i, i >= m ? c.jml : null, y); KVA.setKel(D, R, a, 'Tagihan'); });
  // komponen yang dikeluarkan → subjek biasa
  if (q0) q0.komp.forEach((c) => { const a = D.angBy[c.angId]; if (!a || ada.has(c.angId) || MZ.jenisAng(a) !== 'tagihan') return; KVA.setKel(D, R, a, 'Biasa'); for (let i = 0; i < 12; i++) KVA.sel(R, a, i, null, y); });
  return { R, pindah };
};
/* hapus paket: pengelompokannya saja; subjeknya tetap tagihan (tampil sendiri) */
KVA.rencanaHapusPaket = (D, id) => { const R = kvaR(), q = D.paket.find((x) => x.id === id); if (q) q.rows.forEach((r) => R.hapusBaris.push({ sheet: 'Tagihan', row: r, alasan: 'paket dihapus' })); return R; };
/* ganti nama/kelompok satu kategori. N = { kat, sub: {lama: baru}, ang: {id: {subj, obj, kel, hapus}} }.
   Salinan nama di Transaksi & Merchant ikut; nominal tidak berubah. */
KVA.rencanaKategori = function (D, pos, kat, N) {
  const R = kvaR(), t = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim(), kb = t(N.kat), rk = D.ang.filter((a) => a.pos === pos && a.kat === kat), pakai = new Set(D.trx.map((x) => x.angId)), baru = {}, pindah = {}, tambahB = {}, gabungY = {};
  if (!kb) throw new Error('Nama kategori wajib diisi.'); if (MZ.isPindahKat(kb)) throw new Error('Nama kategori tidak boleh diawali "Pindah".');
  const ada = new Set(D.ang.filter((a) => !rk.includes(a)).map((a) => [a.pos, MZ.norm(a.kat), MZ.norm(a.subj), MZ.norm(a.obj)].join('|')));
  rk.forEach((a) => { const n = N.ang[a.id] || {};
    if (n.hapus) {
      // sudah dipakai (transaksi / merchant / aturan penerima) → wajib pengganti: semuanya dipindah ke sana, anggarannya dijumlahkan (= gabung)
      const dipakai = pakai.has(a.id) || D.merch.some((m) => m.angId === a.id), g = n.ganti && D.angBy[n.ganti];
      if (dipakai && !g) throw new Error(KVA.nama(a) + ' sudah dipakai ' + (D.trx.filter((x) => x.angId === a.id).length || 'aturan merchant') + (pakai.has(a.id) ? ' transaksi' : '') + ' — pilih penggantinya.');
      if (g && (g.id === a.id || g.pos !== a.pos || (N.ang[g.id] && N.ang[g.id].hapus))) throw new Error('Pengganti ' + KVA.nama(g) + ' tidak bisa dipakai (sama, beda arah, atau ikut dihapus).');
      KVA.hapusAng(R, a, g ? 'digabung ke ' + KVA.nama(g) : 'subjek dihapus');
      D.paket.forEach((q) => q.komp.forEach((c) => { if (c.angId !== a.id) return; if (g && !q.komp.some((z) => z.angId === g.id)) R.ubah.push({ sheet: 'Tagihan', row: c._r, kolom: 'Anggaran Id', lama: a.id, baru: g.id, alasan: 'digabung' }); else R.hapusBaris.push({ sheet: 'Tagihan', row: c._r, alasan: 'subjek dihapus' }); }));
      if (g) { pindah[a.id] = g; (gabungY[g.id] = gabungY[g.id] || [g]).push(a); a.bulan.forEach((v, i) => { if (v) { tambahB[g.id] = tambahB[g.id] || Array(12).fill(0); tambahB[g.id][i] += v; } }); }
      return; }
    const b = { Kategori: kb, Subkategori: N.sub[a.sub] != null ? t(N.sub[a.sub]) : a.sub, Subjek: n.subj != null ? t(n.subj) : a.subj, Objek: n.obj != null ? t(n.obj) : a.obj }; if (!b.Subjek) throw new Error('Nama subjek tidak boleh kosong.');
    const k = [pos, MZ.norm(kb), MZ.norm(b.Subjek), MZ.norm(b.Objek)].join('|'); if (ada.has(k)) throw new Error(b.Subjek + (b.Objek ? ' · ' + b.Objek : '') + ' jadi kembar di ' + kb + '.'); ada.add(k); baru[a.id] = b;
    const l = { Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj }; Object.keys(b).forEach((c) => { if (l[c] !== b[c]) KVA.barisAng(a).forEach((row) => R.ubah.push({ sheet: 'Anggaran', row, kolom: c, lama: l[c], baru: b[c], alasan: 'nama' })); }); });
  if (kb !== kat) D.pos.filter((p) => p.pos === pos && p.kat === kat).forEach((p) => { if (D.pos.some((x) => x !== p && x.pos === pos && x.kat === kb)) throw new Error('Kategori ' + kb + ' sudah punya anggaran pos sendiri.'); KVA.barisAng(p).forEach((row) => R.ubah.push({ sheet: 'Anggaran', row, kolom: 'Kategori', lama: p.kat, baru: kb, alasan: 'nama' })); });
  // objek baru (+ objek di laci): baris Anggaran baru dengan kategori/sub/subjek induknya
  (N.objBaru || []).forEach((o) => { const a = D.angBy[o.dari], ob = t(o.obj); if (!a || !ob) return; const b = baru[a.id] || { Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj }, k = [pos, MZ.norm(b.Kategori), MZ.norm(b.Subjek), MZ.norm(ob)].join('|');
    if (ada.has(k)) throw new Error(b.Subjek + ' · ' + ob + ' sudah ada.'); ada.add(k);
    const v = { 'Anggaran Id': KVA.idBaru(D)(), Pos: pos, Kategori: b.Kategori, Subkategori: b.Subkategori || '', Subjek: b.Subjek, Objek: ob, Kelompok: a.kel || 'Biasa' }; MZ.MON.forEach((m) => { v[m] = ''; }); R.tambah.push({ sheet: 'Anggaran', alasan: 'objek baru', values: v }); });
  // anggaran subjek yang digabung dijumlahkan ke penggantinya
  Object.keys(tambahB).forEach((id) => { const g = D.angBy[id]; tambahB[id].forEach((v, i) => { if (v) KVA.sel(R, g, i, (g.bulan[i] || 0) + v); }); });
  Object.keys(gabungY).forEach((id) => KVA.tahunL(gabungY[id]).forEach((y) => KVA.jumlahBl(gabungY[id], y).forEach((v, i) => KVA.sel(R, D.angBy[id], i, v, y))));
  let nT = 0, nG = 0;
  // transaksi, merchant & aturan penerima subjek yang dihapus → penggantinya (nama baru pengganti dipakai bila ikut diganti)
  const nm = (g) => Object.assign({ Kategori: g.kat, Subkategori: g.sub, Subjek: g.subj, Objek: g.obj }, baru[g.id] || {});
  D.trx.forEach((x) => { const g = pindah[x.angId]; if (!g) return; const b = Object.assign({ 'Anggaran Id': g.id, Kelompok: g.kel }, nm(g)), l = { 'Anggaran Id': x.angId, Kategori: x.kat, Subkategori: x.sub, Subjek: x.subj, Objek: x.obj, Kelompok: x.kel }; Object.keys(b).forEach((c) => { if ((l[c] || '') !== (b[c] || '')) R.ubah.push({ sheet: 'Transaksi', row: x._r, kolom: c, lama: l[c], baru: b[c] || '', alasan: 'digabung' }); }); nG++; });
  D.merch.forEach((x) => { const g = pindah[x.angId]; if (!g) return; R.ubah.push({ sheet: 'Merchant', row: x._r, kolom: 'Anggaran Id', lama: x.angId, baru: g.id, alasan: 'digabung' }); const b = nm(g), l = { Kategori: x.kat, Subkategori: x.sub, Subjek: x.subj, Objek: x.obj }; Object.keys(b).forEach((c) => { if (l[c] && l[c] !== b[c]) R.ubah.push({ sheet: 'Merchant', row: x._r, kolom: c, lama: l[c], baru: b[c], alasan: 'digabung' }); }); });
  KVL.penerima(D).forEach((p) => p.komp.forEach((c) => { const g = pindah[c.angId]; if (g) R.ubah.push({ sheet: 'Penerima', row: c._r, kolom: 'Anggaran Id', lama: c.angId, baru: g.id, alasan: 'digabung' }); }));
  D.trx.forEach((x) => { const b = baru[x.angId]; if (!b) return; const l = { Kategori: x.kat, Subkategori: x.sub, Subjek: x.subj, Objek: x.obj }, n0 = R.ubah.length; Object.keys(b).forEach((c) => { if ((l[c] || '') !== b[c]) R.ubah.push({ sheet: 'Transaksi', row: x._r, kolom: c, lama: l[c], baru: b[c], alasan: 'nama' }); }); if (R.ubah.length > n0) nT++; });
  D.merch.forEach((x) => { const b = baru[x.angId]; if (!b) return; const l = { Kategori: x.kat, Subkategori: x.sub, Subjek: x.subj, Objek: x.obj }; Object.keys(b).forEach((c) => { if (l[c] && l[c] !== b[c]) R.ubah.push({ sheet: 'Merchant', row: x._r, kolom: c, lama: l[c], baru: b[c], alasan: 'nama' }); }); });
  return { R, nT, nG };
};
/* bahan usulan: dasar v8.6 (MZ.usulanSederhana) + dua perbaikan:
   subjek yang SUDAH Tagihan/Tahunan dan ada angkanya dipakai apa adanya (tidak dikosongkan);
   belanja berulang (rata-rata > 1,5 transaksi sebulan) bukan tagihan → masuk anggaran kategorinya */
KVA.usulan = function (D, real, ym) {
  const U = MZ.usulanSederhana(D, real, ym), ms = Array.from({ length: 6 }, (_, i) => MZ.ymAdd(ym, -i)), m = +ym.slice(4) - 1, tetap = new Set(), tagihan = [], tahunan = [];
  const n6 = (id) => ms.filter((x) => (real[id] || {})[x]).length, jmlT = (id) => D.trx.filter((t) => t.angId === id && ms.includes(t.bln) && !t.pindah).length;
  D.ang.forEach((a) => { if (a.pos !== 'Keluar' || MZ.isPindahKat(a.kat)) return; const j = MZ.jenisAng(a), B = KVA.bl(a, ym.slice(0, 4));
    if (j === 'tagihan' && B.some((v) => v)) { tetap.add(a.id); tagihan.push({ a, jml: B[m] || B.find((v) => v), n: n6(a.id), hari: KVA.hariBiasa(D, a.id), ada: true }); }
    else if (j === 'tahunan' && B.some((v) => v)) { const t = MZ.tahunanInfo(a, ym.slice(0, 4)); tetap.add(a.id); tahunan.push({ a, tot: t.tot, bln: t.bln[0], ada: true }); } });
  U.tagihan.forEach((o) => { if (!tetap.has(o.a.id) && jmlT(o.a.id) <= o.n * 1.5) tagihan.push(o); }); U.tahunan.forEach((o) => { if (!tetap.has(o.a.id)) tahunan.push(o); });
  const khusus = new Set(tagihan.concat(tahunan).map((o) => o.a.id)), nB = Math.max(1, ms.filter((x) => D.trx.some((t) => t.bln === x)).length), pos = {};
  D.ang.forEach((a) => { if (a.pos !== 'Keluar' || MZ.isPindahKat(a.kat) || MZ.jenisAng(a) === 'diluar') return; const k = pos[a.kat] = pos[a.kat] || { rata: 0 }; if (!khusus.has(a.id)) k.rata += ms.reduce((s, x) => s + ((real[a.id] || {})[x] || 0), 0) / nB; });
  Object.values(pos).forEach((k) => { k.usul = Math.ceil(k.rata / 1e7) * 1e7; });
  return { tagihan, tahunan, pos, masukRata: ms.reduce((s, x) => s + D.trx.filter((t) => t.bln === x && t.pos === 'Masuk' && !t.pindah && !MZ.isPinjamanTrx(t)).reduce((q, t) => q + t.bersih, 0), 0) / nB };
};
/* usulan awal bila belum ada baris Pos. U = KVA.usulan; N = { pos: {kat: {v, luar}}, tag: {id: {on, v}}, th: {id: {on, v, bln}} } */
KVA.rencanaAwal = function (D, N) {
  const R = kvaR(), id = KVA.idBaru(D), jadi = {}, sama = new Set();   // sama = sudah tagihan/tahunan & tidak diubah → barisnya dibiarkan
  Object.keys(N.pos).sort().forEach((k) => { if (D.pos.some((x) => x.kat === k && x.pos === 'Keluar')) return; const p = N.pos[k]; KVA.cekV(p.v); const v = { 'Anggaran Id': id(), Pos: 'Keluar', Kategori: k, Subkategori: '', Subjek: '', Objek: '', Kelompok: p.luar ? 'Pos di luar' : 'Pos' }; MZ.MON.forEach((m) => { v[m] = (p.v || 0) / 100; }); R.tambah.push({ sheet: 'Anggaran', alasan: 'pos ' + k, values: v }); });
  Object.keys(N.tag).forEach((i) => { if (N.tag[i].on && N.tag[i].v && N.tag[i].v === N.tag[i].asal) sama.add(i); else if (N.tag[i].on && N.tag[i].v) jadi[i] = { kel: 'Tagihan', b: MZ.MON.map(() => N.tag[i].v) }; });
  Object.keys(N.th).forEach((i) => { if (N.th[i].on && N.th[i].v && N.th[i].v === N.th[i].asal) sama.add(i); else if (N.th[i].on && N.th[i].v) jadi[i] = { kel: 'Tahunan', b: MZ.MON.map((m, k) => (k === +N.th[i].bln ? N.th[i].v : null)) }; });
  D.ang.forEach((a) => { if (a.pos !== 'Keluar' || MZ.isPindahKat(a.kat) || sama.has(a.id)) return; const j = jadi[a.id], luar = MZ.jenisAng(a) === 'diluar'; if (luar && !j) return; KVA.setKel(D, R, a, j ? j.kel : 'Biasa'); for (let i = 0; i < 12; i++) KVA.sel(R, a, i, j ? j.b[i] : null); });
  return R;
};
if (typeof module !== 'undefined') module.exports = KVA;
