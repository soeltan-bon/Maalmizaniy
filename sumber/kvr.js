/* ===== KVR · Rincian (1 Jan 2027) — logika murni =====
   Belanja lewat PERANTARA (Shopee, Tokopedia, Gojek/GoPay, …): catatan bank hanya menyebut perantaranya, bukan isinya. Korannya yang menentukan
   apa yang belum dirinci: tiap baris perantara tanpa kategori asli = belum. Kategorinya berasal dari klik pengguna, teks capture yang ditempel,
   file riwayat Gojek, atau nominal tagihan yang persis sama — tidak pernah dari nama perantara.
   Urutan bukti kategori (KVB.klasifikasi): pasangan koran → pola bank → isi pesanan → usaha yang jelas (KVR.jelas) → Belum dirinci. */
const KVR = {};
/* perantara di catatan bank: 'toko' | 'gojek' | ''. Isi saldo bukan belanja */
KVR.jenis = (cb) => { const s = String(cb || ''); return ATURAN.RE.ISI_SALDO.test(s) || ATURAN.RE.TOPUP_GOPAY.test(s) ? '' : ATURAN.RE.TOKO.test(s) ? 'toko' : ATURAN.RE.GOJEK.test(s) ? 'gojek' : ''; };
/* kata kunci yang seluruhnya kata bank/umum ("bif transfer") cocok dengan hampir semua transfer: bukan penanda usaha */
KVR.UMUM = new Set('bi bif fast bifast if trsf trf tf transfer transaksi debit kredit kartu qr qris qrc edc db cr dr dari ke bank bca dbs bni bri mandiri banking ebanking e m mbanking mybca klikbca bayar pembayaran payment pymt pos online switching otomatis id idn indonesia jakarta pt cv toko store merchant tgl ws via dan di the'.split(' '));
KVR.umum = (kata) => { const W = MZ.norm(kata || '').split(/[^a-z0-9]+/).filter(Boolean); return !!W.length && W.every((w) => KVR.UMUM.has(w) || /^\d{1,3}$/.test(w)); };
KVR.perantara = (s) => ATURAN.RE.TOKO.test(s || '') || ATURAN.RE.GOJEK.test(s || '');
/* aturan merchant boleh menentukan kategori hanya bila kata kuncinya menunjuk usaha tertentu */
KVR.jelas = (m) => !!m && !KVR.umum(m.kata) && !KVR.perantara(m.kata) && !KVR.perantara(m.nama);

/* ---------- isi pesanan → subjek ---------- */
KVR.KATA = [[/\b(token|listrik|pln)\b/i, [/listrik/i, /\bpln\b/i]], [/\bbpjs\b/i, [/bpjs/i, /asuransi kesehatan/i, /asuransi/i]], [/\b(indi ?home|biznet|first ?media|myrepublic|wi-?fi|internet rumah)\b/i, [/internet|wi-?fi/i]],
  [/\b(pulsa|paket data|telkomsel|indosat|im3|xl axiata|smartfren|by\.?u|kuota)\b/i, [/telekomunikasi|pulsa|telepon/i, /internet/i]], [/\b(pdam|air minum daerah)\b/i, [/\bair\b/i, /pdam/i]], [/\b(pbb|samsat|stnk)\b/i, [/pajak/i]],
  [/\b(netflix|spotify|youtube premium|disney\+?|google play|voucher game|diamonds?|steam)\b/i, [/langganan|aplikasi/i, /film|game/i]], [/\b(tiket (pesawat|kereta|bus)|kereta api|kai access)\b/i, [/tiket/i]], [/\b(zakat|infa[qk]|sedekah|donasi)\b/i, [/sedekah|zakat|donasi/i]]];
KVR.cari = (D, L) => { const A = D.ang.filter((a) => a.pos === 'Keluar' && a.subj && !MZ.isPindahKat(a.kat) && !KVC.isDr(D, a.id) && !MZ.subjPinjaman(a)); for (const re of L) { const a = A.filter((x) => re.test(x.subj)).sort((x, y) => (x.obj ? 1 : 0) - (y.obj ? 1 : 0))[0]; if (a) return a.id; } return ''; };
KVR.tebakIsi = (D, teks) => { const k = KVR.KATA.find(([re]) => re.test(teks || '')); return (k && KVR.cari(D, k[1])) || KVC.tebakKamus(D, teks) || ''; };

/* ---------- baris laporan ---------- */
/* transaksi belanja lewat perantara di bulan-bulan yms (kosong = semua), terbaru dulu. Yang masih tercatat "Belum dirinci" ikut walau catatannya tidak menyebut perantara */
KVR.baris = function (D, yms) {
  const S = yms && yms.length ? new Set(yms) : null;
  return D.trx.filter((t) => t.pos === 'Keluar' && !t.pindah && !t.biayaTf && (!S || S.has(t.bln)) && (KVC.isDr(D, t.angId) || (t.kvId && KVR.jenis(t.cb) && (D.akunBy[t.akun] || {}).jenis !== 'tampungan')))
    .map((t) => ({ t, id: t.id, jenis: KVR.jenis(t.cb) || (KVC.jenisDr(t.cb)), belum: !D.angBy[t.angId] || KVC.isDr(D, t.angId), kunci: KV.terkunci(D, t.akun, t.rekon) }))
    .sort((a, b) => b.t.tgl.localeCompare(a.t.tgl) || b.t._r - a.t._r);
};
/* jumlah yang belum per bulan → [{ ym, n, jml }], terbaru dulu */
KVR.perBulan = function (D) { const o = {}; KVR.baris(D).filter((b) => b.belum && !b.kunci).forEach((b) => { const g = o[b.t.bln] = o[b.t.bln] || { ym: b.t.bln, n: 0, jml: 0 }; g.n++; g.jml += b.t.bersih; }); return Object.values(o).sort((a, b) => b.ym.localeCompare(a.ym)); };
/* ringkasan laporan: per subjek */
KVR.ringkas = function (D, B) { const o = {}; B.filter((b) => !b.belum).forEach((b) => { const g = o[b.t.angId] = o[b.t.angId] || { angId: b.t.angId, n: 0, jml: 0 }; g.n++; g.jml += b.t.bersih; }); return Object.values(o).sort((a, b) => b.jml - a.jml); };
/* nominal persis sama dengan SATU tagihan yang belum terbayar di bulan itu → usulan { angId, why } */
KVR.usulTagihan = function (D, real, B, kini) {
  const out = {}, per = {}; B.filter((b) => b.belum).forEach((b) => { (per[b.t.bln] = per[b.t.bln] || []).push(b); });
  Object.keys(per).forEach((ym) => { const K = KVA.tagihan(D, real, ym, kini).flatMap((o) => o.K).filter((o) => o.a && o.bayar === 0 && o.jml > 0 && !MZ.subjPinjaman(o.a)).map((o) => ({ id: o.angId, jml: o.jml, lalu: (real[o.angId] || {})[MZ.ymAdd(ym, -1)] || 0 }));
    per[ym].forEach((b) => { const H = K.filter((o) => o.jml === b.t.bersih || o.lalu === b.t.bersih); if (H.length === 1 && per[ym].filter((z) => z.t.bersih === b.t.bersih).length === 1) out[b.id] = { angId: H[0].id, why: 'sama dengan tagihan bulan ini' }; }); });
  return out;
};
/* tombol cepat di tiap baris: yang paling sering dipakai untuk perantara itu, lalu yang umum. Hanya urutan tombol, bukan pilihan otomatis */
KVR.pilihan = function (D, jenis, B, n) {
  const c = {}; B.forEach((b) => { if (!b.belum && b.jenis === jenis) c[b.t.angId] = (c[b.t.angId] || 0) + 1; });
  const um = jenis === 'gojek' ? [/kafe|resto|makan/i, /taksi|ojek|transum/i, /belanja (bulanan|harian)|minimarket/i] : [/online/i, /listrik/i, /bpjs|asuransi kesehatan/i, /internet/i, /telekomunikasi|pulsa/i, /pakaian/i, /belanja (bulanan|harian)/i, /minimarket/i];
  return [...new Set(Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 3).concat(um.map((re) => KVR.cari(D, [re]))).filter((id) => id && D.angBy[id]))].slice(0, n || 5);
};

/* ---------- teks capture (Salin teks dari gambar) → pesanan [{ jml, ket, tgl }] ----------
   Layar daftar pesanan: nama toko · status · nama barang · varian · x1 · Rp… · "Total Pesanan: Rp…". Juga rekap satu baris ("3 Des 101.500 token listrik"). */
KVR.RE_RP = /(?:rp\.?\s*)?(-?\d{1,3}(?:[.,]\d{3})+|\d{4,})(?:[.,]\d{2})?(?!\d)/ig;
KVR.BISING = /^(selesai|dikirim|dikemas|belum bayar|dibatalkan|pengembalian( barang)?( *\/ *dana)?|beli lagi|nilai|lihat (penilaian|semua|detail|rincian).*|hubungi penjual|ajukan.*|pesanan (saya|selesai|diterima|telah).*|semua|star\+?|star seller|mall|shopee ?mall|official store|cod|chat|kunjungi toko|rincian pesanan|batalkan.*|variasi:?.*|x ?\d+|\d+ produk|gratis ongkir.*|cari|\d{1,2}[:.]\d{2}|[<>‹›•·|\-–—\s]+)$/i;
KVR.tglTeks = function (s, kini) {
  let m = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(s); if (m) return m[1] + '-' + m[2] + '-' + m[3];
  const jadi = (h, b, y) => { b = +b; h = +h; if (!(b >= 1 && b <= 12 && h >= 1 && h <= 31)) return ''; let th = y ? (String(y).length === 2 ? 2000 + +y : +y) : +kini.slice(0, 4); const f = (q) => q + '-' + String(b).padStart(2, '0') + '-' + String(h).padStart(2, '0'); if (!y && f(th) > kini) th--; return f(th); };
  m = /\b(\d{1,2})[\/-](\d{1,2})(?:[\/-](20\d{2}|\d{2}))?\b/.exec(s); if (m) return jadi(m[1], m[2], m[3]);
  m = /\b(\d{1,2})[ -]([a-z]{3,9})\.?(?:[ -](20\d{2}))?\b/i.exec(s); return m && KVX.bln(m[2]) ? jadi(m[1], KVX.bln(m[2]), m[3]) : '';
};
KVR.bacaTeks = function (teks, kini) {
  kini = kini || MZ.hariIni(); const L = String(teks || '').split(/\r?\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean), adaTotal = L.some((x) => /\btotal\b/i.test(x)), out = [];
  const buangTgl = (x) => x.replace(/\b20\d{2}-\d{2}-\d{2}\b|\b\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?\b/g, ' ').replace(/\b\d{1,2}[ -](?:jan|feb|mar|apr|mei|may|jun|jul|agu|agt|aug|sep|okt|oct|nov|des|dec)[a-z]*\.?(?:[ -]20\d{2})?\b/ig, ' ').replace(/\b\d{1,2}[:.]\d{2}(?::\d{2})?\b(?!\.?\d)/g, ' ');
  const angka = (x) => { const R = []; let m; KVR.RE_RP.lastIndex = 0; const s = buangTgl(x); while ((m = KVR.RE_RP.exec(s))) { const v = Math.abs(+m[1].replace(/[.,]/g, '')); if (v >= 500 && v < 1e9 && (/rp/i.test(m[0]) || /[.,]/.test(m[1]) || !adaTotal)) R.push(v); } return R; };
  const bersih = (x) => buangTgl(x).replace(KVR.RE_RP, ' ').replace(/\b(rp|total( pesanan| pembayaran)?|x ?\d+)\b\.?:?/ig, ' ').replace(/\(?\d+ produk\)?:?/ig, ' ').replace(/[;|]+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s:·,.\-–]+|[\s:·,.\-–]+$/g, '').trim();
  let kat = [], tgl = '', tunggu = false; const tutup = (v) => { const N = kat.filter((x) => x.length >= 3 && !KVR.BISING.test(x)), brg = N.slice().sort((a, b) => b.length - a.length)[0] || ''; out.push({ jml: v * 100, ket: brg.slice(0, 80), teks: N.join(' · '), tgl }); kat = []; tgl = ''; tunggu = false; };
  L.forEach((x) => { const t = KVR.tglTeks(x, kini), A = angka(x), b = bersih(x); if (t) tgl = t;
    if (adaTotal) { if (/\btotal\b/i.test(x)) { if (A.length) tutup(A[A.length - 1]); else tunggu = true; } else if (tunggu && A.length) tutup(A[A.length - 1]); else if (b && !KVR.BISING.test(x)) kat.push(b); }
    else { if (b && !KVR.BISING.test(b)) kat.push(b); if (A.length) tutup(A[A.length - 1]); } });
  // rekap tanpa "total" yang menaruh keterangan sesudah angkanya
  if (!adaTotal && kat.length && out.length && !out[out.length - 1].ket) Object.assign(out[out.length - 1], { ket: kat.join(' ').slice(0, 80), teks: kat.join(' · ') });
  return out;
};
/* pesanan ↔ baris yang belum dirinci. Nominal persis; tanggal (bila ada) ≤ HARI_COCOK. Beberapa pesanan dibayar bersamaan: 2–3 pesanan berurutan = satu baris.
   → { isi: {idTrx: {ket, angId}}, cocok, ganda: [pesanan], tak: [pesanan] }. Dua baris bernominal sama tanpa tanggal = ganda (dipilih sendiri), kecuali jumlah pesanannya pas dan isinya sekategori */
KVR.cocokTeks = function (D, B, P) {
  const isi = {}, pakai = new Set(), ganda = [], tak = [], H = ATURAN.HARI_COCOK, bebas = B.filter((b) => b.belum && !b.kunci), dekat = (b, p) => !p.tgl || Math.abs(MZ.hariSelisih(p.tgl, b.t.tgl)) <= H;
  const taruh = (b, L) => { pakai.add(b.id); const a = [...new Set(L.map((p) => KVR.tebakIsi(D, p.teks || p.ket)))]; isi[b.id] = { ket: L.map((p) => p.ket).filter(Boolean).join(' + '), angId: a.length === 1 ? a[0] : '' }; };
  const unik = []; P.forEach((p) => { if (!unik.some((q) => q.jml === p.jml && q.teks === p.teks && q.tgl === p.tgl)) unik.push(p); });   // capture yang bertumpuk memuat pesanan yang sama
  const sisa = [], per = {}; unik.forEach((p) => { (per[p.jml + '|' + p.tgl] = per[p.jml + '|' + p.tgl] || []).push(p); });
  Object.values(per).forEach((L) => { const C = bebas.filter((b) => !pakai.has(b.id) && b.t.bersih === L[0].jml && dekat(b, L[0])); if (!C.length) { sisa.push(...L); return; }
    if (C.length === 1 && L.length === 1) return taruh(C[0], L); const a = new Set(L.map((p) => KVR.tebakIsi(D, p.teks || p.ket))), satu = a.size === 1 && [...a][0];
    if (C.length === L.length && satu) C.slice().reverse().forEach((b, i) => taruh(b, [L[i]])); else ganda.push(...L); });
  const urut = unik.filter((p) => sisa.includes(p)), hab = new Set();
  for (const n of [2, 3]) for (let i = 0; i + n <= urut.length; i++) { const G = urut.slice(i, i + n); if (G.some((p) => hab.has(p))) continue; const j = G.reduce((s, p) => s + p.jml, 0), C = bebas.filter((b) => !pakai.has(b.id) && b.t.bersih === j && G.every((p) => dekat(b, p))); if (C.length === 1) { taruh(C[0], G); G.forEach((p) => hab.add(p)); } }
  urut.forEach((p) => { if (!hab.has(p)) tak.push(p); });
  return { isi, cocok: Object.keys(isi).length, ganda, tak };
};
/* draf { id: {angId, ket} } → rencana tulis. Hanya kategori & keterangan; tanggal, nominal, akun, dan pasangan tidak berubah */
KVR.rencana = function (D, draf) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, by = Object.fromEntries(D.trx.map((t) => [t.id, t])), lewat = []; let n = 0;
  Object.keys(draf || {}).forEach((id) => { const t = by[id], d = draf[id]; if (!t || t.pindah) return; if (KV.terkunci(D, t.akun, t.rekon)) { lewat.push(t); return; }
    const a = d.angId && D.angBy[d.angId], V = {}; if (a && a.pos === 'Keluar' && a.id !== t.angId) Object.assign(V, KVT.isiAng(a));
    if (d.ket != null) { const p = (KVT.RE_PECAH.exec(t.ket || '') || [''])[0].trim(), k = [String(d.ket).trim(), p].filter(Boolean).join(' '); if (k !== (t.ket || '')) V.Keterangan = k; }
    const n0 = R.ubah.length; KVT.set(R, t, V, 'rincian'); if (R.ubah.length > n0) n++; });
  return { R: KVT.angBaru(D, R), n, lewat };
};
if (typeof module !== 'undefined') module.exports = KVR;
