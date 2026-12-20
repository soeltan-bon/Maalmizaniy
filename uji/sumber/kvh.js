/* ===== Maalmizaniy · UJI Beranda — logika (murni, bisa diuji di Node) =====
   Beranda ringkas: sisa anggaran, tagihan yang perlu dibayar, saldo, pinjaman, status koran per akun.
   Semua angka diambil dari mesin yang sudah ada (KVA.pos, KVA.tagihan, KVL.hitung, KV.dokumen); di sini hanya dirangkum. */
const KVH = {};
KVH.DEKAT = 7;          // tagihan yang jatuh tempo ≤ 7 hari lagi masuk pengingat
KVH.KORAN_TELAT = 45;   // koran terakhir lebih dari 45 hari lalu = "koran belum diunggah"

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
KVH.tagihan = function (D, real, ym, kini) {
  const L = KVA.tagihan(D, real, ym, kini), belum = L.filter((o) => o.st !== 'lunas');
  const sisaHari = (o) => (o.tempo ? MZ.hariSelisih(kini, o.tempo) : null);
  const ingat = belum.filter((o) => o.st === 'lewat' || (o.st !== 'tunggu' && sisaHari(o) != null && sisaHari(o) <= KVH.DEKAT)).map((o) => Object.assign({ hari: sisaHari(o) }, o))
    .sort((x, y) => (x.st === 'lewat' ? 0 : 1) - (y.st === 'lewat' ? 0 : 1) || (x.tempo || '9').localeCompare(y.tempo || '9'));
  return { L, ingat, nLunas: L.length - belum.length, n: L.length, total: L.reduce((s, o) => s + o.total, 0), bayar: L.reduce((s, o) => s + o.bayar, 0),
    belum: belum.reduce((s, o) => s + o.sisa, 0), nBelum: belum.length, lewat: belum.filter((o) => o.st === 'lewat'), tunggu: belum.filter((o) => o.st === 'tunggu').length,
    nanti: belum.length - ingat.length };
};

/* pinjaman: sisa hutang/piutang aktif, dibayar & talangan di bulan anggaran ym */
KVH.pinjaman = function (D, ym, kini) {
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

if (typeof module !== 'undefined') module.exports = KVH;
