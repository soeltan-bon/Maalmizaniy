/* ===== Maalmizaniy · Hutang kartu kredit — logika (murni, bisa diuji di Node) =====
   Aturan: belanja kartu = pengeluaran saat belanja; bayar tagihan = Pindah (bukan pengeluaran). Di sini hutangnya dibuat kelihatan:
   - KVU.jalan    : pembayaran dari bank yang koran kartunya belum masuk → sudah mengurangi saldo bank, jadi harus mengurangi hutang juga
   - KVU.ringkas  : hutang awal + dipakai + bunga & biaya − dibayar − kembali = hutang akhir, per bulan koran (sama dengan saldo akun)
   - KVU.tagihan  : tagihan koran terakhir + jatuh tempo & minimum (kolom opsional di sheet Dokumen, dibaca dari PDF)
   - KVU.salahBayar: pembayaran kartu yang tercatat sebagai pengeluaran */
const KVU = {};
KVU.KOL = ['Jatuh Tempo', 'Pembayaran Minimum'];
if (typeof MZ !== 'undefined' && MZ.SCHEMA) KVU.KOL.forEach((k) => { if (!MZ.SCHEMA.Dokumen.includes(k)) { MZ.SCHEMA.Dokumen.push(k); (MZ.KOLOM_OPSIONAL.Dokumen = MZ.KOLOM_OPSIONAL.Dokumen || []).push(k); } });
/* isi dua kolom itu dari koran (d.info hasil baca PDF); kosong = tidak ditulis supaya isian lama tidak terhapus */
KVU.isiDok = (d) => { const i = d.info || {}, o = {}; if (/^\d{4}-\d{2}-\d{2}$/.test(i.jatuhTempo || '')) o[KVU.KOL[0]] = i.jatuhTempo; if (i.minBayar > 0) o[KVU.KOL[1]] = i.minBayar; return o; };
KVU.kartu = (D) => D.akun.filter((a) => a.jenis === 'kartu' && a.aktif !== false).sort((x, y) => x.urutan - y.urutan);
KVU.sampai = (D, akun) => D.konv.reduce((m, k) => { if (k.akun !== akun) return m; const x = k.akhir || k.tgl || ''; return x > m ? x : m; }, '');
KVU.RE_BIAYA = /\b(bunga|interest|late charge|finance charge|denda|keterlambatan|iuran|annual fee|bea m[ae]terai|stamp duty|biaya)\b/i;
KVU.RE_BAYAR = /\bpembayaran\b|\bpayment\b/i;
KVU.RE_BAYAR_BANK = /kartu kredit|credit card|pembayaran kartu|pemb(?:ayaran)?\.? ?cc\b|cc payment/i;

/* pembayaran dari akun lain ke kartu ini yang sisi kartunya belum ada di aplikasi (menunggu koran kartu) */
KVU.jalanL = (D, akun) => D.trx.filter((t) => t.pindah && t.pos === 'Keluar' && t.akunPindah === akun && D.koranAkun[akun] && !KVT.lawan(D, t).length && t.tgl > KVU.sampai(D, akun));
KVU.jalan = (D, akun) => KVU.jalanL(D, akun).reduce((s, t) => s + t.bersih, 0);
/* hutang yang dipakai untuk "uang bebas": saldo kartu dikurangi pembayaran yang masih di jalan. v = saldo kartu (sen, minus = hutang) */
KVU.hutang = (D, akun, v) => Math.max(0, -(v || 0) - KVU.jalan(D, akun));

/* satu bulan koran satu kartu. SD = MZ.saldo()[akun]; null bila bulan itu tidak ada geraknya */
KVU.bulan = function (D, akun, SD, ym) {
  const o = { akun, ym, awal: 0, pakai: 0, biaya: 0, bayar: 0, kembali: 0, lain: 0, akhir: 0, n: 0 }, by = KVU._by(D), fee = (t) => { const a = D.angBy[t.angId] || {}; return KVR.RE_SUBJ_BIAYA.test(a.subj || '') || /bunga/i.test(a.subj || '') || (!t.angId && KVU.RE_BIAYA.test(t.cb || '')); };
  const masuk = (jml, t) => { if (t ? t.pindah || (!t.angId && KVU.RE_BAYAR.test(t.cb || '')) : false) o.bayar += jml; else o.kembali += jml; };
  D.konv.forEach((k) => { if (k.akun !== akun || k.rekon !== ym) return; o.n++; const L = by[k.id] || [];
    if (k.kredit > 0) masuk(k.kredit, L[0] || { cb: k.cb });
    if (k.debet > 0) { const f = L.length ? L.filter((t) => !t.pindah && fee(t)).reduce((s, t) => s + t.jml, 0) : KVU.RE_BIAYA.test(k.cb || '') ? k.debet : 0, g = Math.min(f, k.debet); o.biaya += g; o.pakai += k.debet - g; } });
  // catatan manual di kartu yang belum tercakup koran (aturan sama dengan MZ.saldo)
  const a = D.akunBy[akun] || {}, sm = D.konv.reduce((m, k) => { if (k.akun !== akun || k.rekon !== ym) return m; const x = k.akhir || k.tgl || ''; return x > m ? x : m; }, '');
  D.trx.forEach((t) => { if (t.akun !== akun || t.rekon !== ym || (t.kvId && D.koranAkun[akun]) || (sm && t.tgl <= sm) || (a.tglAwal && t.tgl < a.tglAwal && D.koranAkun[akun])) return; o.n++; if (t.pos === 'Masuk') masuk(t.jml, t); else if (!t.pindah && fee(t)) o.biaya += t.jml; else o.pakai += t.jml; });
  if (!o.n) return null;
  o.akhir = -((SD.per || {})[ym] || 0); const lalu = Object.keys(SD.per || {}).filter((m) => m < ym).sort().pop(); o.awal = -(lalu ? SD.per[lalu] : a.saldoAwal || 0);
  o.lain = o.akhir - (o.awal + o.pakai + o.biaya - o.bayar - o.kembali);   // penyesuaian saldo m-banking, atau saldo koran yang tidak menyambung
  return o;
};
KVU._by = (D) => { if (!D._kvuBy) { const m = D._kvuBy = {}; D.trx.forEach((t) => { if (t.kvId) (m[t.kvId] = m[t.kvId] || []).push(t); }); } return D._kvuBy; };
/* per kartu: bulan koran terakhir ≤ ym yang ada geraknya + arah hutangnya. naik = berapa bulan berturut-turut hutang akhir bertambah */
KVU.ringkas = function (D, saldo, bulan, ym) {
  return KVU.kartu(D).filter((a) => saldo[a.nama]).map((a) => { const B = bulan.filter((m) => m <= ym).sort().slice(-12).map((m) => KVU.bulan(D, a.nama, saldo[a.nama], m)).filter(Boolean), o = B[B.length - 1]; if (!o) return null;
    let naik = 0; for (let i = B.length - 1; i >= 0 && B[i].akhir > Math.max(0, B[i].awal); i--) naik++;
    return Object.assign({}, o, { beda: Math.max(0, o.akhir) - Math.max(0, o.awal), naik, jalan: KVU.jalan(D, a.nama), limit: a.limit > 0 ? a.limit : 0 }); }).filter(Boolean);
};

/* tagihan kartu = saldo koran terakhir. Dibayar = uang masuk ke kartu sesudah tanggal koran + pembayaran dari bank yang masih di jalan.
   lunas · sebagian (minimum terpenuhi, sisanya kena bunga) · lewat · tunggu (koran bank yang biasa membayar belum mencakup jatuh tempo) · belum */
KVU.tagihan = function (D, kini) {
  return KVU.kartu(D).map((a) => {
    const d = D.dok.filter((x) => x.akun === a.nama && x.saldoAkhir != null && x.akhir).sort((x, y) => x.rekon.localeCompare(y.rekon)).pop(); if (!d || d.saldoAkhir >= 0) return null;
    const total = -d.saldoAkhir, M = D.trx.filter((t) => t.akun === a.nama && t.pos === 'Masuk' && t.tgl > d.akhir && t.tgl <= kini), J = KVU.jalanL(D, a.nama).filter((t) => t.tgl <= kini), bayar = Math.min(total, M.reduce((s, t) => s + t.jml, 0) + J.reduce((s, t) => s + t.bersih, 0)), sisa = total - bayar, tempo = d.tempo || '', min = d.minBayar || 0;
    const lalu = D.trx.filter((t) => t.pindah && t.pos === 'Keluar' && t.akunPindah === a.nama).sort((x, y) => x.tgl.localeCompare(y.tgl)).pop(), dari = lalu ? lalu.akun : '', lewat = !!tempo && tempo < kini, tunda = lewat && dari && D.koranAkun[dari] && KVU.sampai(D, dari) < tempo ? dari : '';
    const st = sisa <= 0 ? 'lunas' : bayar > 0 && (!lewat || (min && bayar >= min)) ? 'sebagian' : lewat ? (tunda ? 'tunggu' : 'lewat') : 'belum';
    return { k: 'kk:' + a.nama, kk: a.nama, nama: 'Kartu ' + a.nama, total, bayar, sisa, st, tempo, min, tunda, rekon: d.rekon, K: [{ st, jml: total }], nL: sisa <= 0 ? 1 : 0 };
  }).filter(Boolean);
};

/* ---------- pembayaran kartu yang tercatat sebagai pengeluaran ----------
   otomatis (yakin): uang masuknya ada di kartu dengan nominal sama, atau catatan bank menyebut bayar kartu dan kartunya jelas.
   ragu: catatan bank menyebut bayar kartu tetapi kartunya lebih dari satu → dipilih sendiri. Biaya/iuran kartu bukan pembayaran. */
KVU.salahBayar = function (D) {
  if (D._kvuS) return D._kvuS; const kartu = KVU.kartu(D).map((a) => a.nama), isK = (n) => kartu.includes(n), out = { pas: [], ragu: [] }; if (!kartu.length) return (D._kvuS = out);
  const by = KVU._by(D), ok = (t) => !(t.kvId && by[t.kvId].length > 1) && !KVT.RE_PECAH.test(t.ket || '') && !t.idPinjaman && !KV.terkunci(D, t.akun, t.rekon), sdh = new Set(KVR.tertukar(D).pindah.map((x) => x.t));
  const K = D.trx.filter((t) => t.pos === 'Keluar' && !t.pindah && !isK(t.akun) && t.tgl && ok(t) && !sdh.has(t) && !KVU.RE_BIAYA.test(t.cb || '')), M = D.trx.filter((m) => m.pos === 'Masuk' && isK(m.akun) && ok(m) && (m.pindah || KVU.RE_BAYAR.test(m.cb || '')) && !KVT.lawan(D, m).length);
  const E = []; K.forEach((t) => M.forEach((m) => { if (m.jml === t.jml && KV.jarak(t.tgl, m.tgl) <= KV.HARI_PINDAH_KARTU && (!m.akunPindah || m.akunPindah === t.akun)) E.push({ t, m }); }));
  K.forEach((t) => { const e = E.filter((x) => x.t === t), sebut = KVU.RE_BAYAR_BANK.test(t.cb || '');
    if (e.length === 1 && E.filter((x) => x.m === e[0].m).length === 1) return out.pas.push({ t, ke: e[0].m.akun, m: e[0].m });
    if (!sebut) return; const h = KV.petunjukAkun(D, t).filter(isK), C = h.length ? h : kartu;
    if (C.length === 1 && !e.length) out.pas.push({ t, ke: C[0] }); else out.ragu.push({ t }); });
  return (D._kvuS = out);
};
KVU.rencanaBayar = (D) => KVR.gabungUbah(D, KVU.salahBayar(D).pas.map((o) => ({ t: o.t, N: { v: 'P:' + o.ke, biaya: 0 } })));
if (typeof module !== 'undefined') module.exports = KVU;
