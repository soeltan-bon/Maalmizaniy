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
KVR.KATA = [[/\b(token|listrik|pln)\b/i, [/listrik/i, /\bpln\b/i]], [/\bbpjs\b/i, [/bpjs/i, /asuransi kesehatan/i, /asuransi/i]], [/\be-?money\b|\b(tap ?cash|flazz|brizzi|e-?toll)\b/i, [/\btol\b|parkir/i]], [/\b(kartu ?halo|telepon|pascabayar)\b/i, [/telekomunikasi|pulsa|telepon/i]], [/\binternet *(&|dan) *tv\b|\b(indi ?home|biznet|first ?media|myrepublic|wi-?fi|internet rumah)\b/i, [/internet|wi-?fi/i]],
  [/\b(pulsa|paket data|telkomsel|indosat|im3|xl axiata|smartfren|by\.?u|kuota)\b/i, [/telekomunikasi|pulsa|telepon/i, /internet/i]], [/\b(pdam|air minum daerah)\b/i, [/\bair\b/i, /pdam/i]], [/\b(pbb|samsat|stnk)\b/i, [/pajak/i]],
  [/\b(netflix|spotify|youtube premium|disney\+?|google play|voucher game|diamonds?|steam)\b/i, [/langganan|aplikasi/i, /film|game/i]], [/\b(tiket (pesawat|kereta|bus)|kereta api|kai access)\b/i, [/tiket/i]], [/\b(zakat|infa[qk]|sedekah|donasi)\b/i, [/sedekah|zakat|donasi/i]]];
KVR.cari = (D, L) => { const A = D.ang.filter((a) => a.pos === 'Keluar' && a.subj && !MZ.isPindahKat(a.kat) && !KVC.isDr(D, a.id) && !MZ.subjPinjaman(a)); for (const re of L) { const a = A.filter((x) => re.test(x.subj)).sort((x, y) => (x.obj ? 1 : 0) - (y.obj ? 1 : 0))[0]; if (a) return a.id; } return ''; };
KVR.tebakIsi = (D, teks) => { const k = KVR.KATA.find(([re]) => re.test(teks || '')); return (k && KVR.cari(D, k[1])) || KVC.tebakKamus(D, teks) || ''; };

/* ---------- baris laporan ---------- */
/* transaksi belanja lewat perantara di bulan-bulan yms (kosong = semua), terbaru dulu. Yang masih tercatat "Belum dirinci" ikut walau catatannya tidak menyebut perantara */
KVR.baris = function (D, yms, plus) {
  const S = yms && yms.length ? new Set(yms) : null;
  return D.trx.filter((t) => t.pos === 'Keluar' && !t.pindah && !t.biayaTf && (!S || S.has(t.bln)) && ((plus && plus.has(t.id)) || KVC.isDr(D, t.angId) || (t.kvId && KVR.jenis(t.cb) && (D.akunBy[t.akun] || {}).jenis !== 'tampungan')))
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
KVR.BISING = /^(selesai|dikirim|dikemas|belum bayar|dibatalkan|pengembalian( barang)?( *\/ *dana)?|beli lagi|nilai|lihat (penilaian|semua|detail|rincian).*|hubungi penjual|ajukan.*|pesanan (saya|selesai|diterima|telah|tiba|sampai|sedang).*|notifikasi|bantuan|akun saya|voucher saya|koin shopee saya|penilaian|menunggu.*|produk telah.*|semua|star\+?|star seller|mall|shopee ?mall|official store|cod|chat|kunjungi toko|rincian pesanan|batalkan.*|x ?[\dli]{1,3}|\d+ produk|cari|\d{1,2}[:.]\d{2}|[<>‹›•·|\-–—\s]+)$|^(variasi|sub ?total|diskon|potongan|biaya (layanan|penanganan|pengiriman|admin)|voucher|koin|ongkos|ongkir|gratis ongkir|metode|no\.? ?pesanan|nomor pesanan|waktu|pengiriman|alamat|info|jasa kirim|dibayar|salin|prabayar|pascabayar|garansi|estimasi)\b/i;
KVR.tglTeks = function (s, kini) {
  let m = /\b(20\d{2})-(\d{2})-(\d{2})\b/.exec(s); if (m) return m[1] + '-' + m[2] + '-' + m[3];
  const jadi = (h, b, y) => { b = +b; h = +h; if (!(b >= 1 && b <= 12 && h >= 1 && h <= 31)) return ''; let th = y ? (String(y).length === 2 ? 2000 + +y : +y) : +kini.slice(0, 4); const f = (q) => q + '-' + String(b).padStart(2, '0') + '-' + String(h).padStart(2, '0'); if (!y && f(th) > kini) th--; return f(th); };
  m = /\b(\d{1,2})[\/-](\d{1,2})(?:[\/-](20\d{2}|\d{2}))?\b/.exec(s); if (m) return jadi(m[1], m[2], m[3]);
  m = /\b(\d{1,2})[ -]([a-z]{3,9})\.?(?:[ -](20\d{2}))?\b/i.exec(s); return m && KVX.bln(m[2]) ? jadi(m[1], KVX.bln(m[2]), m[3]) : '';
};
/* → larik pesanan; .tanpa = pesanan yang totalnya tidak berada di dekat namanya (teks tersalin per kolom), .lepas = semua nominal menurut urutan teks */
KVR.bacaTeks = function (teks, kini) {
  kini = kini || MZ.hariIni(); const L = String(teks || '').split(/\r?\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean), RT = /(?<!sub ?)\btotal\b(?! *(diskon|hemat))/i, adaTotal = L.some((x) => RT.test(x)), out = [], tanpa = [], lepas = [];
  const buangTgl = (x) => x.replace(/\b20\d{2}-\d{2}-\d{2}\b|\b\d{1,2}[\/-]\d{1,2}(?:[\/-]\d{2,4})?\b/g, ' ').replace(/\b\d{1,2}[ -](?:jan|feb|mar|apr|mei|may|jun|jul|agu|agt|aug|sep|okt|oct|nov|des|dec)[a-z]*\.?(?:[ -]20\d{2})?\b/ig, ' ').replace(/\b\d{1,2}[:.]\d{2}(?::\d{2})?\b(?!\.?\d)/g, ' ');
  const angka = (x) => { const R = []; let m; KVR.RE_RP.lastIndex = 0; const s = buangTgl(x); while ((m = KVR.RE_RP.exec(s))) { const v = Math.abs(+m[1].replace(/[.,]/g, '')); if (v >= 500 && v < 1e9 && (/rp/i.test(m[0]) || /[.,]/.test(m[1]) || !adaTotal)) R.push(v); } return R; };
  const bersih = (x) => buangTgl(x).replace(KVR.RE_RP, ' ').replace(/\b(rp|total( pesanan| pembayaran)?)\b\.?:?/ig, ' ').replace(/\(?\d+ produk\)?:?/ig, ' ').replace(/\s[x×] ?[\dlI]{1,2}$/i, ' ').replace(/[;|]+/g, ' ').replace(/(\.{2,}|…)\s*$/, '').replace(/\s+/g, ' ').replace(/^[\s:·,.\-–]+|[\s:·,.\-–]+$/g, '').trim();
  const RTOKO = /\s*(selesai|dikirim|dikemas|kunjungi toko|chat|star\+?)$/i;
  let kat = [], tgl = '', tunggu = false;
  const pesanan = () => { let N = kat.filter((o) => o.x.length >= 3 && !KVR.BISING.test(o.x)); const toko = N.find((o) => o.toko) || (N.length > 1 && adaTotal ? N[0] : null); N = N.filter((o) => o !== toko && !o.toko).map((o) => o.x); const o = { ket: (N[0] || (toko && toko.x) || '').slice(0, 80), teks: N.join(' · ') || (toko && toko.x) || '', tgl, toko: toko ? toko.x : '' }; kat = []; tgl = ''; tunggu = false; return o; };
  const tutup = (v) => out.push(Object.assign({ jml: v * 100 }, pesanan()));
  L.forEach((x) => {
    // halaman web: nama toko tepat di atas "Chat" / "Kunjungi Toko"; tulisan menu di atasnya dibuang
    if (adaTotal && !tunggu && kat.length && /^(chat|kunjungi toko)$/i.test(x)) { kat = [Object.assign(kat[kat.length - 1], { toko: true })]; return; }
    const t = KVR.tglTeks(x, kini), A = angka(x), total = RT.test(x); if (!/^(diskon|potongan|voucher|koin)/i.test(x)) lepas.push(...A.map((v) => v * 100));
    // halaman rincian pesanan: tanggalnya di bawah total → milik pesanan yang baru ditutup; waktu pembayaran menang
    if (t && /waktu|tanggal|pembayaran|pemesanan/i.test(x) && adaTotal && out.length && !kat.some((o) => !KVR.BISING.test(o.x))) { const o = out[out.length - 1]; if (/kirim|selesai/i.test(x)) return; if (!o.tgl || /pembayaran/i.test(x)) o.tgl = t; return; }
    if (t) tgl = t;
    const toko = RTOKO.test(x) && x.replace(RTOKO, '').trim().length > 2, b = bersih(x.replace(RTOKO, ' '));
    if (adaTotal) { if (total) { if (tunggu && kat.length) tanpa.push(pesanan()); if (A.length) tutup(A[A.length - 1]); else tunggu = true; } else if (tunggu && A.length && !b) tutup(A[A.length - 1]); else { if (tunggu) tanpa.push(pesanan()); if (b && !KVR.BISING.test(x) && !KVR.BISING.test(b)) kat.push({ x: b, toko }); } }
    else { if (b && !KVR.BISING.test(b)) kat.push({ x: b, toko }); if (A.length) tutup(A[A.length - 1]); } });
  if (tunggu && kat.length) tanpa.push(pesanan());
  // rekap tanpa "total" yang menaruh keterangan sesudah angkanya
  if (!adaTotal && kat.length && out.length && !out[out.length - 1].ket) { const o = pesanan(); Object.assign(out[out.length - 1], { ket: o.ket, teks: o.teks }); }
  out.tanpa = tanpa.filter((o) => o.ket); out.lepas = lepas; return out;
};
/* pesanan ↔ transaksi koran lewat nominal persis; tanggal (bila ada) ≤ HARI_COCOK. Urutan: belum dirinci → sudah berkategori → belanja lain di koran (hanya bila tanggalnya terbaca).
   Beberapa pesanan dibayar bersamaan: 2–3 pesanan berurutan = satu baris.
   → { isi: {idTrx: {ket, angId}}, hasil: [{ p, id }], cocok, ganda: [pesanan], tak: [pesanan + { sebab, calon }] }. calon = id transaksi yang mungkin, tidak dipasang sendiri */
KVR.SELISIH = 500000;   // biaya layanan / koin: selisih ≤ Rp5.000 hanya ditawarkan
KVR.cocokTeks = function (D, B, P) {
  const isi = {}, hasil = [], pakai = new Set(), ganda = [], tak = [], H = ATURAN.HARI_COCOK, ada = new Set(B.map((b) => b.id)), dekat = (b, p) => !p.tgl || Math.abs(MZ.hariSelisih(p.tgl, b.t.tgl)) <= H;
  const lain = D.trx.filter((t) => t.pos === 'Keluar' && !t.pindah && t.kvId && !ada.has(t.id)).map((t) => ({ t, id: t.id, lain: 1, kunci: KV.terkunci(D, t.akun, t.rekon) })), semua = B.concat(lain), bebas = semua.filter((b) => !b.kunci);
  const taruh = (b, L) => { pakai.add(b.id); const a = [...new Set(L.map((p) => p.kat || KVR.tebakIsi(D, p.teks || p.ket)))]; isi[b.id] = { ket: L.map((p) => p.ket).filter(Boolean).join(' + '), angId: a.length === 1 ? a[0] : '' }; L.forEach((p) => hasil.push({ p, id: b.id })); };
  const calon = (j, p) => { const C = bebas.filter((b) => !pakai.has(b.id) && b.t.bersih === j && dekat(b, p)), A = C.filter((b) => b.belum), S = C.filter((b) => !b.belum && !b.lain); return A.length ? A : S.length ? S : p.tgl ? C : []; };
  const unik = []; P.forEach((p) => { if (!unik.some((q) => q.jml === p.jml && q.teks === p.teks && q.tgl === p.tgl)) unik.push(p); });   // capture yang bertumpuk memuat pesanan yang sama
  // teks per kolom: nominal yang ada di koran, menurut urutan, dipasangkan ke nama barang menurut urutan
  const T = P.tanpa || []; if (T.length) { const punya = new Set(unik.map((p) => p.jml)), N = []; (P.lepas || []).forEach((v) => { if (!punya.has(v) && N[N.length - 1] !== v && bebas.some((b) => !b.lain && b.t.bersih === v)) N.push(v); }); if (N.length === T.length) T.forEach((p, i) => unik.push(Object.assign({}, p, { jml: N[i] }))); else T.forEach((p) => tak.push(Object.assign({}, p, { jml: 0, sebab: 'nominalnya tidak terbaca' }))); }
  const sisa = [], per = {}; unik.forEach((p) => { (per[p.jml + '|' + p.tgl] = per[p.jml + '|' + p.tgl] || []).push(p); });
  Object.values(per).forEach((L) => { const C = calon(L[0].jml, L[0]); if (!C.length) { sisa.push(...L); return; }
    if (C.length === 1 && L.length === 1) return taruh(C[0], L);
    if (L.length === 1 && L[0].tgl) { const d = C.map((b) => [Math.abs(MZ.hariSelisih(L[0].tgl, b.t.tgl)), b]).sort((x, y) => x[0] - y[0]); if (d[0][0] < d[1][0]) return taruh(d[0][1], L); }
    const a = new Set(L.map((p) => p.kat || KVR.tebakIsi(D, p.teks || p.ket))), satu = a.size === 1 && [...a][0];
    if (C.length === L.length && satu) C.slice().reverse().forEach((b, i) => taruh(b, [L[i]])); else ganda.push(...L); });
  const urut = unik.filter((p) => sisa.includes(p)), hab = new Set();
  for (const n of [2, 3]) for (let i = 0; i + n <= urut.length; i++) { const G = urut.slice(i, i + n); if (G.some((p) => hab.has(p))) continue; const j = G.reduce((s, p) => s + p.jml, 0), C = calon(j, G[0]).filter((b) => !b.lain && G.every((p) => dekat(b, p))); if (C.length === 1) { taruh(C[0], G); G.forEach((p) => hab.add(p)); } }
  urut.forEach((p) => { if (hab.has(p)) return; const E = semua.filter((b) => b.t.bersih === p.jml), kc = E.find((b) => b.kunci && dekat(b, p)), sama = E.filter((b) => !b.kunci && !pakai.has(b.id)), mirip = bebas.filter((b) => !b.lain && !pakai.has(b.id) && Math.abs(b.t.bersih - p.jml) <= KVR.SELISIH && dekat(b, p));
    const c = sama.length === 1 ? sama[0] : !sama.length && mirip.length === 1 ? mirip[0] : null;
    tak.push(Object.assign({}, p, kc ? { sebab: 'bulannya dikunci' } : c ? { sebab: c.t.bersih === p.jml ? (p.tgl && !dekat(c, p) ? 'nominal sama, tanggalnya beda' : 'nominal sama, catatan banknya bukan Shopee') : 'nominalnya hampir sama', calon: c.id } : E.length && E.every((b) => pakai.has(b.id)) ? { sebab: 'transaksinya sudah dipakai pesanan lain' } : { sebab: 'tidak ada di koran' })); });
  return { isi, hasil, cocok: Object.keys(isi).length, ganda, tak };
};
/* ---------- proses ulang ---------- */
/* kategori dari yang SUDAH tercatat di transaksinya (keterangan, layanan Gojek, merchant usaha jelas). Hanya jadi draf, pengguna yang menyimpan */
KVR.tebakTrx = function (D, t) {
  const ket = KVT.polos(t.ket), s = ket + ' ' + (KVR.perantara(t.merch) || /^go[a-z]+$/i.test(t.merch || '') ? t.merch : ''), ly = KVC.LAYANAN.find((x) => new RegExp('\\b' + x[1] + '\\b', 'i').test(s));
  const a = (ket && KVR.tebakIsi(D, ket)) || (ly && KVC.angLayanan(D, ly[1], '')) || (t.merch && !KVR.perantara(t.merch) && !KVC.UMUM_M.test(t.merch) ? KVC.angMerchant(D, t.merch) : '') || '';
  return a && D.angBy[a] && D.angBy[a].pos === 'Keluar' && !KVC.isDr(D, a) ? a : '';
};
/* nasib tiap pesanan dari file pelengkap → kelompok bersebab. M = KVC.cocok */
KVR.laporFile = function (D, M) {
  const G = {}, J = { lengkap: 'sudah masuk ke transaksinya', kategori: 'transaksinya ketemu, kategorinya belum diketahui', korbelum: 'korannya belum dikategorikan', koran: 'koran akunnya belum diimpor', tak: 'nominalnya tidak ada di koran', peta: 'cara bayarnya belum dikenal', kunci: 'bulannya dikunci', abaikan: 'dibayar dari saldo e-wallet atau diabaikan', lain: 'transaksinya pindah atau sudah dipecah' };
  M.forEach((o) => { const k = o.st === 'catat' ? 'lengkap' : o.st === 'cocok' ? (o.dirinci || o.dariPindah ? 'kategori' : 'lengkap') : o.st === 'belum-trx' ? 'korbelum' : o.st === 'tak' ? (/belum diimpor/.test(o.why || '') ? 'koran' : 'tak') : J[o.st] ? o.st : 'lain'; const g = G[k] = G[k] || { k, ket: J[k], L: [] }; g.L.push(o); });
  return Object.keys(J).filter((k) => G[k]).map((k) => G[k]);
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

/* ---------- transaksi lama: pindah ↔ biaya bank yang tertukar ----------
   Hanya yang punya bukti: catatan banknya sendiri menyebut biaya, atau pasangannya ada di koran akun lain (nominal cocok, tanggal dekat, satu-satunya calon dari kedua arah).
   → { biaya: [{ t, angId }], pindah: [{ t, m }] } */
KVR.RE_BIAYA = /\bbiaya\s*(adm|admin|administrasi|txn|trx|transaksi|transfer|bulanan)\b|\b(monthly|admin) fee\b/i;
KVR.RE_SUBJ_BIAYA = /^biaya (bank|admin|administrasi|transfer)/i;
KVR.tertukar = function (D) {
  if (D._kvrT) return D._kvrT;
  const n = {}; D.trx.forEach((t) => { if (t.kvId) n[t.kvId] = (n[t.kvId] || 0) + 1; });
  const ok = (t) => t.kvId && n[t.kvId] === 1 && !t.idPinjaman && !KV.terkunci(D, t.akun, t.rekon), fee = (t) => KVR.RE_SUBJ_BIAYA.test((D.angBy[t.angId] || {}).subj || ''), A = D.ang.filter((a) => a.pos === 'Keluar' && KVR.RE_SUBJ_BIAYA.test(a.subj || '')), ab = A.find((a) => /bank/i.test(a.subj)) || A[0];
  const biaya = !ab ? [] : D.trx.filter((t) => ok(t) && t.pos === 'Keluar' && t.jml <= 5000000 && KVR.RE_BIAYA.test(t.cb || '') && !fee(t) && !(t.pindah && KVT.lawan(D, t).some((s) => s.kvId))).map((t) => ({ t, angId: ab.id }));
  const K = D.trx.filter((t) => ok(t) && t.pos === 'Keluar' && !t.pindah && fee(t) && !KVR.RE_BIAYA.test(t.cb || '')), M = D.trx.filter((m) => ok(m) && m.pos === 'Masuk' && (!m.pindah || !KVT.lawan(D, m).some((s) => s.kvId)));
  const E = []; K.forEach((t) => M.forEach((m) => { if (m.akun !== t.akun && (m.jml === t.jml || (m.jml < t.jml && KV.bolehBiaya(t.jml, m.jml) && KV.petunjukAkun(D, D.konvBy[t.kvId] || t).includes(m.akun))) && KV.jarak(t.tgl, m.tgl) <= KV.HARI_PINDAH && (!m.pindah || m.akunPindah === t.akun)) E.push({ t, m }); }));
  const pindah = E.filter((e) => E.filter((x) => x.t === e.t).length === 1 && E.filter((x) => x.m === e.m).length === 1);
  return (D._kvrT = { biaya, pindah });
};
/* beberapa perubahan KVT.rencanaUbah jadi satu rencana. L = [{ t, N }] */
KVR.gabungUbah = function (D, L) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, gagal = []; let n = 0;
  const satu = (t, N) => { try { const r = KVT.rencanaUbah(D, t, Object.assign({ merch: t.merch, ket: t.ket, tgl: t.tgl, akun: t.akun, jml: t.jml }, N)).R; r.ubah.forEach((u) => { const i = R.ubah.findIndex((x) => x.sheet === u.sheet && x.row === u.row && x.kolom === u.kolom); if (i < 0) R.ubah.push(u); else R.ubah[i] = u; }); R.tambah.push(...r.tambah); r.hapusBaris.forEach((h) => { if (!R.hapusBaris.some((x) => x.sheet === h.sheet && x.row === h.row)) R.hapusBaris.push(h); }); n++; } catch (e) { gagal.push({ t, e: e.message }); } };
  L.forEach((o) => satu(o.t, o.N));
  const dh = new Set(R.hapusBaris.map((h) => h.row)); R.ubah = R.ubah.filter((u) => u.sheet !== 'Transaksi' || !dh.has(u.row)); return { R, n, gagal };
};
KVR.rencanaTertukar = function (D) { const H = KVR.tertukar(D); return KVR.gabungUbah(D, H.biaya.map((o) => ({ t: o.t, N: { v: 'A:' + o.angId } })).concat(H.pindah.map((o) => ({ t: o.t, N: { v: 'P:' + o.m.akun, biaya: o.t.jml - o.m.jml } })))); };
if (typeof module !== 'undefined') module.exports = KVR;
