/* ===== Maalmizaniy · UJI Beranda — logika (murni, bisa diuji di Node) =====
   Beranda ringkas: sisa anggaran, tagihan yang perlu dibayar, saldo, pinjaman, status koran per akun.
   Semua angka diambil dari mesin yang sudah ada (KVA.pos, KVA.tagihan, KVL.hitung, KV.dokumen); di sini hanya dirangkum. */
const KVH = {};
KVH.DEKAT = ATURAN.HARI_DEKAT;          // tagihan yang jatuh tempo ≤ 7 hari lagi masuk pengingat
KVH.KORAN_TELAT = ATURAN.KORAN_TELAT;   // koran terakhir lebih dari 45 hari lalu = "koran belum diunggah"

/* hari-hari bulan anggaran ym: sudah lewat berapa, sisa berapa (termasuk hari ini). null bila ym bukan bulan berjalan */
KVH.hari = function (ym, kini) {
  const [a, b] = KV.rentang(ym); if (kini < a || kini > b) return null;
  const total = MZ.hariSelisih(a, b) + 1, ke = MZ.hariSelisih(a, kini) + 1;
  return { total, ke, lagi: total - ke + 1, laju: ke / total, akhir: b };
};

/* anggaran bulan ym: total, sisa, jatah per hari, kategori yang paling perlu dilihat */
KVH.anggaran = function (D, real, ym, kini) {
  const P = KVA.pos(D, real, [ym]), h = KVH.hari(ym, kini), sisa = P.ang - P.re;
  const nilai = (k) => (k.ang > 0 ? k.re / k.ang : k.re > 0 ? 9 : 0);
  const kat = P.hidup.filter((k) => k.ang > 0 || k.re > 0).map((k) => ({ kat: k.kat, ang: k.ang, re: k.re, sisa: k.ang - k.re, p: nilai(k),
    st: k.ang > 0 && k.re > k.ang ? 'lewat' : !k.ang ? 'tanpa' : h && k.re / k.ang > h.laju + 0.15 ? 'cepat' : 'ok' }))
    .sort((x, y) => ({ lewat: 0, tanpa: 1, cepat: 2, ok: 3 }[x.st] - { lewat: 0, tanpa: 1, cepat: 2, ok: 3 }[y.st]) || y.p - x.p || y.re - x.re);
  return { ang: P.ang, re: P.re, sisa, masuk: P.masuk, sisih: P.sisih, hari: h, jatah: h && sisa > 0 ? Math.floor(sisa / h.lagi) : 0,
    p: P.ang > 0 ? P.re / P.ang : 0, lewat: kat.filter((k) => k.st === 'lewat'), kat };
};

/* tagihan: yang harus diperhatikan = lewat tempo, atau belum lunas dan jatuh tempo ≤ DEKAT hari lagi */
/* aktual bulan ini dibanding bulan lalu & rata-rata 3 bulan sebelumnya, per kategori. Bulan berjalan dibanding bulan lalu SAMPAI HARI YANG SAMA.
   Pindah, pinjaman, pembelian kendaraan/rumah, dan investasi tidak ikut (luar). Anggaran hanya dibawa sebagai acuan. */
KVH.banding = function (D, real, ym, kini) {
  const jalan = ym === KV.ymAng(kini), lalu = MZ.ymAdd(ym, -1), a0 = KV.rentang(ym)[0], b0 = KV.rentang(lalu)[0], ke = jalan ? MZ.hariSelisih(a0, kini) : 999, K = {}, adaBln = new Set(D.trx.map((t) => t.bln)), Y = [1, 2, 3].map((i) => MZ.ymAdd(ym, -i)).filter((m) => adaBln.has(m)); let luar = 0, kerja = 0;
  D.trx.forEach((t) => { if (t.pindah || t.pos !== 'Keluar' || !(t.bln === ym || Y.includes(t.bln))) return; const a = D.angBy[t.angId]; if (MZ.isPinjamanTrx(t)) return; if (t.klaim && KVQ.cari(D, t.klaim)) { if (t.bln === ym) kerja += t.bersih; return; } if (a && (MZ.jenisAng(a) === 'diluar' || KVK.LUAR.includes(a.subj))) { if (t.bln === ym) luar += t.bersih; return; }
    const kat = a ? a.kat : 'Tanpa kategori', o = K[kat] = K[kat] || { kat, ini: 0, lalu: 0, tot: 0 }; if (t.bln === ym) o.ini += t.bersih; else { o.tot += t.bersih; if (t.bln === lalu && MZ.hariSelisih(b0, t.tgl) <= ke) o.lalu += t.bersih; } });
  const L = Object.values(K).map((o) => ({ kat: o.kat, ini: o.ini, lalu: o.lalu, rata: Y.length ? Math.round(o.tot / Y.length) : 0 })).filter((o) => o.ini || o.lalu || o.rata).sort((x, y) => y.ini - x.ini || y.rata - x.rata), s = (f) => L.reduce((x, o) => x + o[f], 0);
  return { L, ini: s('ini'), lalu: s('lalu'), rata: s('rata'), n: Y.length, adaLalu: adaBln.has(lalu), jalan, luar, kerja };
};
/* kategori yang paling berubah dibanding bulan lalu (tanpa bulan lalu: yang terbesar) */
KVH.ubahan = (BD, n) => BD.L.map((k) => Object.assign({ beda: BD.adaLalu ? k.ini - k.lalu : k.ini }, k)).filter((k) => k.beda).sort((x, y) => Math.abs(y.beda) - Math.abs(x.beda)).slice(0, n || 3);
/* notifikasi dipilah: yang menyangkut bulan ym (pill yang cocok saja) dan sisanya. yms tidak ada = umum */
KVH.notifBulan = function (N, ym) {
  const ini = [], lain = []; N.forEach((n) => { const L = n.c.filter((c) => (c.yms || n.yms || []).includes(ym)); if (!L.length) return lain.push(n); if (L.length === n.c.length) return ini.push(n);
    const c0 = L.find((c) => c.w === 'merah') || L[0]; ini.push(Object.assign({}, n, { c: L, w: L.some((c) => c.w === 'merah') ? 'merah' : 'kuning' }, n.pil ? { a: c0.a, v: c0.v, s: c0.a === 'rvBuka' ? c0.k : '', k: c0.a === 'rvStatus' ? c0.k : '' } : {})); });
  return { ini, lain };
};
/* cicilan pinjaman yang jatuh tempo di bulan anggaran ym (atau sebelumnya dan belum dibayar) — ikut pengingat tagihan */
KVH.cicilan = function (D, ym, kini) {
  const [a, b] = KV.rentangTetap(ym), out = [];
  // "Bayar hutang" yang belum ditautkan ke pinjaman mana pun (mis. catatan sementara): dianggap membayar cicilan bernominal sama di sekitar temponya
  const lepas = D.trx.filter((t) => t.pos === 'Keluar' && !t.pindah && !t.idPinjaman && MZ.subjPinjaman(D.angBy[t.angId])), pakai = new Set();
  const cariL = (o) => { const L = lepas.filter((t) => !pakai.has(t.id) && Math.abs(t.bersih - o.cicilan) <= o.cicilan * 0.01 && Math.abs(MZ.hariSelisih(t.tgl, o.tempo)) <= ATURAN.HARI_CICILAN).sort((x, y) => Math.abs(MZ.hariSelisih(x.tgl, o.tempo)) - Math.abs(MZ.hariSelisih(y.tgl, o.tempo))); if (L[0]) pakai.add(L[0].id); return L[0] || null; };
  D.pinj.forEach((p) => { const jw = KVL.jadwal(D, p, kini); if (!jw) return;
    jw.L.filter((o) => o.tempo <= b && (o.tempo >= a || !o.G)).forEach((o) => { const u = o.G ? null : cariL(o), ok = !!(o.G || u), sb = ok ? 0 : o.sebagian || 0; if (u && o.tempo < a) return; out.push({ k: 'cic:' + p.id + ':' + o.ke, cic: p.id, nama: 'Cicilan ' + p.nama + ' ' + o.ke + '/' + p.tenor, total: o.cicilan, bayar: ok ? o.cicilan : sb, sisa: ok ? 0 : o.cicilan - sb, taut: u ? u.id : '', st: ok ? 'lunas' : o.st === 'lewat' ? 'lewat' : 'belum', tempo: o.tempo, K: [o], nL: ok ? 1 : 0 }); }); });
  return out;
};
KVH.tagihan = function (D, real, ym, kini) {
  const L = KVA.tagihan(D, real, ym, kini).concat(KVH.cicilan(D, ym, kini), ym === KV.ymAng(kini) ? KVU.tagihan(D, kini) : []), belum = L.filter((o) => o.st !== 'lunas');
  const sisaHari = (o) => (o.tempo ? MZ.hariSelisih(kini, o.tempo) : null);
  const ingat = belum.filter((o) => o.st === 'lewat' || (o.st !== 'tunggu' && sisaHari(o) != null && sisaHari(o) <= KVH.DEKAT)).map((o) => Object.assign({ hari: sisaHari(o) }, o))
    .sort((x, y) => (x.st === 'lewat' ? 0 : 1) - (y.st === 'lewat' ? 0 : 1) || (x.tempo || '9').localeCompare(y.tempo || '9'));
  return { L, ingat, nLunas: L.length - belum.length, n: L.length, total: L.reduce((s, o) => s + o.total, 0), bayar: L.reduce((s, o) => s + o.bayar, 0),
    belum: belum.reduce((s, o) => s + o.sisa, 0), nBelum: belum.length, lewat: belum.filter((o) => o.st === 'lewat'), tunggu: belum.filter((o) => o.st === 'tunggu').length,
    nanti: belum.length - ingat.length };
};

/* pinjaman: sisa hutang/piutang aktif, dibayar & talangan di bulan anggaran ym */
KVH.pinjaman = function (D, ym, kini) {
  const ak = KV.rentang(ym)[1];   // bulan yang sudah lewat: sisa pinjaman per akhir bulan itu, bukan hari ini
  if (ak < kini) { const D2 = {}; Object.keys(D).forEach((k) => { if (k[0] !== '_') D2[k] = D[k]; }); D2.trx = D.trx.filter((t) => t.tgl <= ak); D2.pinj = D.pinj.filter((p) => !p.tgl || p.tgl <= ak); D = D2; kini = ak; }
  const R = KVL.semua(D, kini), aktif = R.filter((r) => r.st !== 'lunas'), bl = (t) => t.bln || KV.ymAng(t.tgl);
  const H = aktif.filter((r) => r.hut), P = aktif.filter((r) => !r.hut);
  const bayar = R.filter((r) => r.hut).reduce((s, r) => s + r.M.filter((m) => m.bayar && bl(m.t) === ym).reduce((x, m) => x + m.bayar, 0), 0);
  const kembali = R.filter((r) => !r.hut).reduce((s, r) => s + r.M.filter((m) => m.bayar && bl(m.t) === ym).reduce((x, m) => x + m.bayar, 0), 0);
  const TL = D.trx.filter((t) => KVL.biayaTlg(t) && t.idPinjaman && bl(t) === ym);
  const baris = aktif.map((r) => ({ id: r.p.id, nama: r.p.nama, hut: r.hut, sisa: Math.max(0, r.sisa), lunas: r.lunas,
    bln: r.M.filter((m) => bl(m.t) === ym).reduce((o, m) => { o.cair += m.cair; o.bayar += m.bayar; return o; }, { cair: 0, bayar: 0 }) }))
    .sort((x, y) => y.hut - x.hut || y.sisa - x.sisa);
  return { ada: R.length > 0, sisaHut: H.reduce((s, r) => s + Math.max(0, r.sisa), 0), nHut: H.length, sisaPiut: P.reduce((s, r) => s + Math.max(0, r.sisa), 0), nPiut: P.length,
    bayar, kembali, talangan: TL.reduce((s, t) => s + t.bersih, 0), nTalangan: TL.length, L: baris };
};

/* status koran per akun: koran sampai tanggal berapa, bulan yang belum dikunci, apakah terlambat diunggah.
   docs = KV.dokumen(D); hanya akun yang pernah punya koran */
KVH.koran = function (D, docs, kini) {
  const G = {};
  docs.forEach((d) => { const g = G[d.akun] = G[d.akun] || { akun: d.akun, docs: [] }; g.docs.push(d); });
  return Object.values(G).map((g) => {
    const L = g.docs.slice().sort((x, y) => x.rekon.localeCompare(y.rekon)), akhir = L[L.length - 1], sampai = L.reduce((m, d) => (d.akhir && d.akhir > m ? d.akhir : m), '');
    const buka = L.filter((d) => d.status !== 'dikunci').map((d) => d.rekon), a = D.akunBy[g.akun] || {};
    const telat = sampai ? MZ.hariSelisih(sampai, kini) > KVH.KORAN_TELAT : true;
    return { akun: g.akun, jenis: a.jenis || '', urutan: a.urutan == null ? 99 : a.urutan, aktif: a.aktif !== false, sampai, rekon: akhir.rekon, buka, n: L.length, telat, hariLalu: sampai ? MZ.hariSelisih(sampai, kini) : null };
  }).filter((o) => o.aktif).sort((x, y) => x.urutan - y.urutan || x.akun.localeCompare(y.akun));
};

/* cukup sampai akhir bulan anggaran?
   uang yang bisa dipakai sekarang − tagihan kartu kredit (belanja kartu = hutang bulan depan) − pengeluaran yang masih direncanakan bulan ini
   (sisa anggaran per kategori, termasuk tagihan yang belum dibayar) − cicilan pinjaman yang belum dibayar + pemasukan yang masih ditunggu.
   kas & kartu dari saldo akun (sen); AG = KVH.anggaran; TG = KVH.tagihan */
KVH.cukup = function (D, real, ym, kas, kartu, AG, TG) {
  const sisaKat = AG.kat.reduce((s, k) => s + (k.ang > 0 ? Math.max(0, k.sisa) : 0), 0);
  const cic = (TG.L || []).filter((o) => o.cic && o.st !== 'lunas').reduce((s, o) => s + o.sisa, 0);
  const angM = D.ang.filter((a) => a.pos === 'Masuk' && !MZ.isPindahKat(a.kat) && !MZ.subjPinjaman(a)).reduce((s, a) => s + (MZ.anggaranBulan(a, ym) || 0), 0);
  const reM = D.ang.filter((a) => a.pos === 'Masuk' && !MZ.isPindahKat(a.kat) && !MZ.subjPinjaman(a)).reduce((s, a) => s + ((real[a.id] || {})[ym] || 0), 0), tunggu = Math.max(0, angM - reM);
  const sisa = kas - kartu - sisaKat - cic + tunggu;
  return { kas, kartu, sisaKat, cic, tunggu, angM, sisa, cukup: sisa >= 0 };
};

if (typeof module !== 'undefined') module.exports = KVH;
