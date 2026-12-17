/* ===== Maalmizaniy · UJI Konversi-C — rincian pelengkap =====
   Sumber: CSV Shopee ("Catatan_EWA"), PDF riwayat Gojek, dan baris koran GoPay yang dibayar kartu.
   Diambil dari v8.6 (terimaRincian, terimaGojek, terimaGopayKartu, cocokRincian, ubahRinc, ringkasBarang, akunBayar,
   merchGopay, angLayanan, tebakRincian), lalu dipersempit sesuai keputusan 15 Des:
   - hanya pembayaran kartu/bank yang punya baris di koran UJI: melengkapi SATU transaksi per baris koran
     (tidak dipecah, tidak menambah transaksi, saldo tidak berubah);
   - baris yang tersimpan sebagai pindah ke e-wallet padahal kartunya membayar Gojek langsung → jadi pengeluaran;
   - pembayaran dari saldo e-wallet (GoPay, ShopeePay, GoPay Coins) diabaikan dulu;
   - metode bayar yang tidak dikenali dipetakan sekali di perangkat (peta: label → nama akun | 'abaikan');
   - Lengkapi = subjek (bila berbeda), Keterangan (diisi / ditambahkan), Merchant (Gojek: layanan; Shopee: nama toko);
   - pasangan: nominal sama, selisih tanggal ≤ 3 hari. Uang dalam sen. Murni (tanpa DOM/jaringan). */
const KVC = {};
KVC.HARI = 3;
KVC.GOJ_RE = /go-?jek|gopay|gofood|goride|gocar|gomart|gosend/i;
KVC.EWALLET_RE = /saldo|shopee ?pay|spaylater|go-?pay|coins|\bovo\b|\bdana\b|linkaja/i;
// merchant umum yang boleh diganti merchant asli dari rincian (v8.6 GOPAY_M + platform Shopee)
KVC.UMUM_M = /^\s*(go-?pay|gopayid|go-?jek|gojek indonesia|pt gojek|shopee(pay)?|spay|shopee indonesia|pt shopee)\b/i;
KVC.LAYANAN = [['ride', 'GoRide'], ['car', 'GoCar'], ['food', 'GoFood'], ['mart', 'GoMart'], ['send', 'GoSend'], ['box', 'GoBox'], ['shop', 'GoShop'], ['tix', 'GoTix'], ['pulsa', 'GoPulsa'], ['tagihan', 'GoTagihan'], ['bills', 'GoTagihan'], ['play', 'GoPlay']];
KVC.merchGo = function (teks) {
  const t = String(teks || '').toLowerCase(), k = KVC.LAYANAN.find((x) => new RegExp('\\bgo-?\\s?' + x[0]).test(t));
  return k ? k[1] : /bluebird/.test(t) ? 'GoCar' : 'Gojek';
};
/* nama barang dipersingkat (v8.6 ringkasBarang): "A – deskripsi panjang (varian) x1; B x2" → "A, B ×2 +n barang" */
KVC.ringkasBarang = function (ket) {
  const L = String(ket || '').split(/;\s*/).map((x) => x.trim()).filter(Boolean); if (!L.length) return '';
  const G = [];
  L.forEach((x) => { const n = +((/ x(\d+)$/.exec(x) || [])[1] || 1);
    let b = x.replace(/ x\d+$/, '').replace(/^\[[^\]]*\]\s*/, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    const m = /^(.{15,}?)\s(?:[–|]|-)\s/.exec(b); if (m) b = m[1];
    if (b.length > 48) b = b.slice(0, 48).replace(/\s+\S*$/, '') + '…';
    const g = G.find((y) => y.b === b); if (g) g.n += n; else G.push({ b, n }); });
  const p = G.map((g) => g.b + (g.n > 1 ? ' ×' + g.n : ''));
  let out = '', i = 0; for (; i < p.length; i++) { const c = (out ? out + ', ' : '') + p[i]; if (c.length > 140 && out) break; out = c; }
  return out + (i < p.length ? ' +' + (p.length - i) + ' barang' : '');
};
KVC.label = (s) => String(s || '').replace(/\s+/g, ' ').trim();

/* ---------- sumber → daftar pembayaran {k, sumber, tgl, sen, ket, merch, bayar | kartuGo} ---------- */
/* dua pembayaran yang persis sama dalam SATU file (tanggal, jumlah, isi) = dua pesanan sah → kunci diberi nomor urut;
   file yang sama/bertumpuk diunggah lagi menghasilkan kunci yang sama, jadi tetap tidak dobel. */
KVC.kunciUrut = () => { const n = {}; return (k) => { n[k] = (n[k] || 0) + 1; return n[k] > 1 ? k + '#' + n[k] : k; }; };
/* CSV rekap pesanan (baris lanjutan sudah digabung oleh IMPB.dariTabel) */
KVC.dariTabel = function (d, file) {
  const out = [], ab = { ewallet: 0, masuk: 0, k: [] }, urut = KVC.kunciUrut();
  (d.rows || []).forEach((r) => {
    const sen = Math.round(Math.abs(r.jml) * 100); if (!sen) return;
    if (r.jml > 0) { ab.masuk++; ab.k.push(['masuk', urut('M|' + r.tgl + '|' + sen + '|' + KVC.label(r.cb))]); return; }   // refund / uang masuk: bukan pembayaran
    const cb = KVC.label(r.cb), bayar = KVC.label(r.isi && r.isi.bayar);
    out.push({ k: urut('SP|' + r.tgl + '|' + sen + '|' + cb), sumber: 'Shopee', file, tgl: r.tgl, sen, ket: KVC.ringkasBarang(cb), barang: cb, merch: KVC.label(r.isi && r.isi.merch), bayar });
  });
  return { rows: out, abaikan: ab };
};
/* PDF riwayat Gojek: hanya pesanan yang dibayar kartu; GoPay saldo diabaikan (IMPB sudah membuang metode lain) */
KVC.dariGojek = function (d, file) {
  const out = [], ab = { ewallet: 0, masuk: 0, k: [] }, fr = {}, urut = KVC.kunciUrut();
  const kunciG = (r, sen) => (r.ref ? 'GJ|' + r.ref : urut('GJ|' + r.tgl + '|' + sen + '|' + r.dari));
  // tujuan yang paling sering untuk makanan/belanja = rumah → tidak perlu ditulis (v8.6)
  (d.rows || []).forEach((r) => { if (/food|mart/i.test(r.layanan)) fr[r.tujuan] = (fr[r.tujuan] || 0) + 1; });
  const rumah = Object.keys(fr).sort((x, y) => fr[y] - fr[x])[0] || '';
  (d.rows || []).forEach((r) => {
    const sen = Math.round(Math.abs(r.jml) * 100); if (!sen) return;
    if (r.metode !== 'kartu') { ab.ewallet++; ab.k.push(['ewallet', kunciG(r, sen)]); return; }
    const antar = /ride|car|send|box/i.test(r.layanan);
    const ket = r.layanan + ' · ' + r.dari + (antar ? (r.tujuan ? ' → ' + r.tujuan : '') : r.tujuan && r.tujuan !== rumah ? ' (ke ' + r.tujuan + ')' : '');
    out.push({ k: kunciG(r, sen), sumber: 'Gojek', file, tgl: r.tgl, sen, ket, merch: KVC.merchGo(r.layanan), layanan: r.layanan, dari: r.dari, tujuan: r.tujuan, kartuGo: true, bayar: 'Kartu (Gojek)' });
  });
  return { rows: out, abaikan: ab };
};
/* koran GoPay: baris yang dibayar kartu (IMPB menandainya "lewati") tidak mengubah saldo GoPay, tetapi melengkapi transaksi kartunya */
KVC.dariGopayKoran = function (d, file) {
  const out = [], urut = KVC.kunciUrut();
  (d.rows || []).filter((r) => r.lewati && r.jml < 0 && !/gopay saldo/i.test(r.lewati)).forEach((r) => {
    const sen = Math.round(Math.abs(r.jml) * 100), cb = KVC.label(r.cb); if (!sen) return;
    out.push({ k: r.ref ? 'GP|' + r.ref : urut('GP|' + r.tgl + '|' + sen + '|' + cb), sumber: 'GoPay', file, tgl: r.tgl, sen, ket: cb, merch: KVC.merchGo(cb), layanan: (/(go-?\w+)/i.exec(cb) || ['', ''])[1], kartuGo: true, bayar: KVC.label(r.lewati) });
  });
  return { rows: out, abaikan: { ewallet: 0, masuk: 0 } };
};
/* gabung ke sesi tanpa dobel (kunci k) */
KVC.tambah = function (sesi, hasil, file) {
  sesi.rows = sesi.rows || []; sesi.file = sesi.file || []; sesi.abaikan = sesi.abaikan || { ewallet: 0, masuk: 0 };
  if (file && !sesi.file.includes(file)) sesi.file.push(file);
  let n = 0; hasil.rows.forEach((r) => { if (sesi.rows.some((x) => x.k === r.k)) return; r.id = 'C' + (sesi.rows.length + 1) + '_' + r.sen; sesi.rows.push(r); n++; });
  // yang diabaikan juga dihitung sekali (file yang sama diunggah ulang tidak menambah angka)
  sesi.abK = sesi.abK || {}; (hasil.abaikan.k || []).forEach(([j, k]) => { if (!sesi.abK[j + k]) { sesi.abK[j + k] = 1; sesi.abaikan[j]++; } });
  sesi.rows.sort((a, b) => a.tgl.localeCompare(b.tgl) || a.id.localeCompare(b.id));
  return n;
};

/* ---------- metode bayar → akun ----------
   peta perangkat dulu; lalu "[*nnnn]" = akun (bukan tampungan) berakhiran nnnn; saldo e-wallet = abaikan; selain itu perlu dipetakan */
KVC.akunBayar = function (D, bayar, peta) {
  const s = KVC.label(bayar), p = (peta || {})[s];
  if (p === 'abaikan') return { abaikan: 'peta' };
  if (p && D.akunBy[p]) return { akun: p };
  if (!s) return { peta: s };
  const d4 = (/\[\*?(\d{4})\]/.exec(s) || [])[1];
  if (d4) { const L = D.akun.filter((a) => a.jenis !== 'tampungan' && a.nama.replace(/\D/g, '').slice(-4) === d4); return L.length === 1 ? { akun: L[0].nama } : { peta: s }; }
  if (KVC.EWALLET_RE.test(s)) return { abaikan: 'ewallet' };
  return { peta: s };
};

/* ---------- tebak subjek (v8.6 tebakRincian + angLayanan) ---------- */
/* jenis barang → subjek Anggaran yang namanya cocok (hanya bila subjeknya memang ada); urutan = prioritas */
KVC.KAMUS = [
  [/\b(mainan|lego|boneka|puzzle|hot ?wheels|playdoh)\b/i, /mainan/i],
  [/\b(popok|pampers|diapers?|botol susu|stroller|bayi|baby)\b/i, /popok|bayi|baby/i],
  [/\b(parfum|perfume|extrait|eau de|body ?(spray|mist|lotion|wash)|skin ?care|serum|sun ?screen|sabun|sh?ampoo|sampo|deodorant|lip ?(stik|stick|tint|cream)|bedak|kosmetik|masker wajah|pomade)\b/i, /perawatan|kosmetik|skin|parfum|kecantikan|grooming|toiletr/i],
  [/\b(baju|kaos|kemeja|gamis|jubah|thobe|koko|sarung|celana|rok|dress|jaket|hoodie|hijab|jilbab|kerudung|pashmina|mukena|sepatu|sandal|kaus kaki|tas|dompet|topi|piyama|daster)\b/i, /pakaian|baju|fashion|sandang|busana|sepatu/i],
  [/\b(buku|pensil|pulpen|crayon|krayon|spidol|penggaris|alat tulis|kertas)\b/i, /buku|alat tulis|\batk\b|perlengkapan sekolah/i],
  [/\b(vitamin|suplemen|obat|madu|minyak kayu putih|plester|termometer)\b/i, /obat|vitamin|suplemen/i],
  [/\b(kabel|charger|usb|hdmi|earphone|headset|tws|mouse|keyboard|power ?bank|adaptor|baterai|casing|case hp|tempered)\b/i, /elektronik|gadget|aksesoris/i],
  [/\b(oli|ban (motor|mobil)|helm|wiper|aki|busi|spion)\b/i, /servis|bengkel|kendaraan|perawatan (mobil|motor)/i],
  [/\b(storage|box|kotak|rak|wadah|keranjang|gantungan|lampu|sprei|seprai|bantal|handuk|panci|wajan|pisau|gelas|piring|sapu|pel|ember|keset|gorden|tirai|karpet|organizer|toples)\b/i, /rumah tangga|perlengkapan rumah|perabot|peralatan|furnitur/i],
  [/\b(snack|camilan|cemilan|kopi|teh|kurma|kue|biskuit|coklat|beras|minyak goreng|bumbu|susu|sereal|mie)\b/i, /snack|camilan|sembako|bahan makanan|kebutuhan dapur|belanja (harian|bulanan)|groceries/i]
];
KVC.tebakKamus = function (D, teks) {
  const n = {}; D.trx.forEach((t) => { if (t.angId) n[t.angId] = (n[t.angId] || 0) + 1; });
  for (const [barang, subj] of KVC.KAMUS) { if (!barang.test(teks || '')) continue;
    const L = D.ang.filter((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && subj.test(a.subj)), S2 = L.length ? L : D.ang.filter((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && subj.test(a.sub || ''));
    if (S2.length) return S2.sort((x, y) => (x.obj ? 1 : 0) - (y.obj ? 1 : 0) || (n[y.id] || 0) - (n[x.id] || 0))[0].id; }
  return '';
};
KVC.indeks = function (D) {
  if (KVC._ix && KVC._ix.D === D) return KVC._ix.ix;
  const ix = {}; D.trx.forEach((t) => { if (t.pindah || !t.angId || !t.ket) return; KVC.kata(t.ket).forEach((w) => { const k = t.pos + '|' + w, o = (ix[k] = ix[k] || { n: 0, a: {} }); o.n++; o.a[t.angId] = (o.a[t.angId] || 0) + 1; }); });
  KVC._ix = { D, ix }; return ix;
};
KVC.kata = (s) => [...new Set(IMPOR.bersih(s).trim().split(' ').filter((w) => w.length >= 4 && !/\d/.test(w)))];
KVC.tebakRiwayat = function (D, ket, pos) {
  const ix = KVC.indeks(D), sk = {}, bukti = {};   // bukti: kata itu minimal 2× dipakai untuk subjek yang sama — sekali saja belum cukup
  KVC.kata(ket).forEach((w) => { const o = ix[pos + '|' + w]; if (!o) return; Object.keys(o.a).forEach((id) => { sk[id] = (sk[id] || 0) + o.a[id] / o.n; bukti[id] = Math.max(bukti[id] || 0, o.a[id]); }); });
  const b = Object.keys(sk).sort((x, y) => sk[y] - sk[x]);
  return b.length && bukti[b[0]] >= 2 && sk[b[0]] >= 0.6 && (!b[1] || sk[b[0]] >= sk[b[1]] * 1.5) && D.angBy[b[0]] ? b[0] : '';
};
KVC.angLayanan = function (D, lay, tempat) {
  const cari = (re) => { const L = D.ang.filter((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && re.test(a.subj + ' ' + (a.sub || ''))); if (!L.length) return '';
    const ids = new Set(L.map((a) => a.id)), n = {}; D.trx.forEach((t) => { if (ids.has(t.angId)) n[t.angId] = (n[t.angId] || 0) + 1; }); return L.sort((x, y) => (n[y.id] || 0) - (n[x.id] || 0))[0].id; };
  const inti = /mart/i.test(lay) ? String(tempat || '').split(/[\s,]/)[0] : String(tempat || '').split(',')[0];
  if (/food|mart|shop/i.test(lay) && inti.length >= 4) { const g = KVC.tebakRiwayat(D, inti, 'Keluar'); if (g) return g; }
  if (/ride|car|bluebird|taxi/i.test(lay)) return cari(/taksi|ojol|ojek|transport/i);
  if (/food/i.test(lay)) return cari(/kafe|resto|makan/i);
  if (/mart/i.test(lay)) return cari(/super|mini ?mar|grocer|kebutuhan|belanja harian/i);
  if (/send|box/i.test(lay)) return cari(/kurir|kirim|ongkir|ekspedisi/i);
  return '';
};
/* merchant (sheet Merchant) bersubjek tunggal → subjeknya */
KVC.angMerchant = function (D, nama) {
  const L = D.merch.filter((m) => nama && MZ.norm(m.nama) === MZ.norm(nama)), ids = [...new Set(L.map((m) => m.angId).filter((id) => id && D.angBy[id]))];
  return ids.length === 1 ? ids[0] : '';
};
KVC.tebak = function (D, r) {
  if (r.kartuGo) return KVC.angLayanan(D, r.layanan || r.merch, r.dari || r.ket);
  return KVC.angMerchant(D, r.merch) || KVC.tebakKamus(D, r.barang || r.ket) || KVC.tebakRiwayat(D, r.barang || r.ket, 'Keluar');
};

/* transaksi sudah memuat rincian ini (pernah dilengkapi): Keterangan berisi awal rinciannya */
KVC.termuat = (t, r) => { const inti = MZ.norm(KVC.ketBaru(r)).slice(0, 24); return !!t && !!inti && MZ.norm(t.ket || '').indexOf(inti) >= 0; };
/* usulan subjek satu pasangan. Yang sudah pernah dilengkapi & bersubjek: tidak diusulkan lagi — pilihan pengguna tidak ditimpa tebakan. */
KVC.usul = (D, o) => (o.t && !o.dariPindah && KVC.termuat(o.t, o.r) && D.angBy[o.t.angId] ? '' : KVC.tebak(D, o.r) || '');

/* ---------- cocokkan pembayaran ↔ baris koran ↔ transaksi ----------
   st: cocok (transaksi tunggal siap dilengkapi) · belum-trx (baris koran ada, transaksinya belum) · pecah · pindah · kunci
       · tak (baris koran tidak ditemukan) · peta (metode bayar perlu dipetakan) · abaikan (e-wallet / dipetakan "abaikan") */
/* riwayat Gojek & koran GoPay memuat pembayaran yang sama → satu baris saja (Gojek lebih lengkap; nomor kartu diambil dari GoPay) */
KVC.satukan = function (rows) {
  const GP = (rows || []).filter((r) => r.sumber === 'GoPay'), dip = new Set(), hari = (a, b) => Math.abs(MZ.hariSelisih(a, b)), pas = {};
  const mirip = (g, p) => [g.dari, g.tujuan].some((x) => x && MZ.norm(p.ket).slice(0, 10) === MZ.norm(x).slice(0, 10)) ? 0 : 1, E = [];
  (rows || []).filter((r) => r.sumber === 'Gojek').forEach((g) => GP.forEach((p) => { if (p.sen === g.sen && hari(p.tgl, g.tgl) <= 1) E.push({ g, p, c: hari(p.tgl, g.tgl) * 2 + mirip(g, p) }); }));
  E.sort((x, y) => x.c - y.c).forEach((e) => { if (pas[e.g.id] || dip.has(e.p)) return; pas[e.g.id] = e.p; dip.add(e.p); });
  return (rows || []).filter((r) => !dip.has(r)).map((r) => { const p = pas[r.id] || (r.sumber === 'GoPay' ? r : null); if (!p) return r;
    return Object.assign({}, r, { kartu: (/xx-?(\d{4})/i.exec(p.bayar) || [])[1] || '', coins: /coin/i.test(p.bayar), dua: p !== r }); });
};
/* pindah yang sebenarnya pembayaran langsung: kartu/bank → e-wallet, tanpa baris masuk di koran e-wallet-nya */
KVC.bukanPindah = (D, t, k) => t.pindah && t.pos === 'Keluar' && (D.akunBy[t.akunPindah] || {}).jenis === 'tampungan' && KVC.GOJ_RE.test(k.cb) && !KV.TOPUP_GOPAY.test(k.cb) && !KVT.lawan(D, t).some((s) => s.kvId);
/* pilK[id] = Konversi Item Id yang dipilih sendiri untuk pembayaran yang tidak ketemu */
KVC.cocok = function (D, rows0, peta, pilK) {
  const T = KVB.tertaut(D), pakai = {}, K = D.konv.filter((k) => k.debet > 0), rows = KVC.satukan(rows0), dpt = {}, AK = {}, sisih = {}, E = [];
  const jarak = (a, b) => Math.abs(MZ.hariSelisih(a, b)), nonE = (k) => (D.akunBy[k.akun] || {}).jenis !== 'tampungan';
  rows.forEach((r) => { if (r.kartuGo) return; const a = KVC.akunBayar(D, r.bayar, peta);
    if (a.abaikan) sisih[r.id] = { r, st: 'abaikan', why: a.abaikan === 'peta' ? 'metode "' + r.bayar + '" dipetakan: abaikan' : 'dibayar saldo e-wallet — diabaikan dulu' };
    else if (a.peta != null) sisih[r.id] = { r, st: 'peta', why: r.bayar ? 'metode "' + r.bayar + '" belum dikenali' : 'metode bayar kosong' };
    else AK[r.id] = a.akun; });
  const ambil = (r, k) => { dpt[r.id] = k; pakai[k.id] = 1; };
  rows.forEach((r) => { const k = pilK && pilK[r.id] && D.konvBy[pilK[r.id]]; if (k && k.debet > 0 && !sisih[r.id] && !pakai[k.id]) ambil(r, k); });
  const cocokTempat = (r, k) => r.kartuGo && [r.tujuan, r.dari].some((x) => x && MZ.norm(k.cb).indexOf(MZ.norm(x).slice(0, 14)) >= 0) ? 5 : 0;
  // semua kemungkinan dinilai dulu, yang paling dekat didahulukan (bukan urutan baris file)
  rows.forEach((r, i) => { if (sisih[r.id] || dpt[r.id]) return; K.forEach((k) => { if (k.debet === r.sen && jarak(k.tgl, r.tgl) <= KVC.HARI && (AK[r.id] ? k.akun === AK[r.id] : nonE(k) && KVC.GOJ_RE.test(k.cb))) E.push({ r, k, i, c: jarak(k.tgl, r.tgl) * 10 - cocokTempat(r, k) }); }); });
  E.sort((x, y) => x.c - y.c || x.i - y.i).forEach((e) => { if (!dpt[e.r.id] && !pakai[e.k.id]) ambil(e.r, e.k); });
  // nomor kartu di riwayat (xx-nnnn) → akun yang paling sering cocok
  const nk = {}; rows.forEach((r) => { if (r.kartu && dpt[r.id]) { const o = nk[r.kartu] = nk[r.kartu] || {}, n = dpt[r.id].akun; o[n] = (o[n] || 0) + 1; } });
  const akunKartu = (r) => { const o = nk[r.kartu] || {}; return Object.keys(o).sort((x, y) => o[y] - o[x])[0] || ''; };
  return rows.map((r) => {
    if (sisih[r.id]) return sisih[r.id];
    const k = dpt[r.id];
    if (!k) {
      const akun = AK[r.id] || (r.kartuGo ? akunKartu(r) : ''), ym = MZ.ymOfTgl(r.tgl), ada = akun && KVT.tercakup(D, akun, r.tgl);
      // calon untuk dipilih sendiri: nominal sama tanpa melihat catatan bank; atau lebih kecil bila sebagian dibayar Coins
      const calon = !r.kartuGo ? [] : K.filter((x) => !pakai[x.id] && nonE(x) && ((x.debet === r.sen && jarak(x.tgl, r.tgl) <= 5 && !KV.TOPUP_GOPAY.test(x.cb)) || (r.coins && KVC.GOJ_RE.test(x.cb) && !KV.TOPUP_GOPAY.test(x.cb) && x.debet < r.sen && x.debet >= r.sen * 0.5 && jarak(x.tgl, r.tgl) <= KVC.HARI)))
        .sort((x, y) => (y.debet === r.sen) - (x.debet === r.sen) || (y.akun === akun) - (x.akun === akun) || jarak(x.tgl, r.tgl) - jarak(y.tgl, r.tgl)).slice(0, 2);
      const kt = r.kartu ? 'kartu xx-' + r.kartu + (akun ? ' (' + akun + ')' : '') : akun;
      return { r, st: 'tak', akun, calon, why: akun && !ada ? 'koran ' + akun + ' ' + MZ.ymLabel(ym, 1) + ' belum diimpor' : r.coins ? 'sebagian dibayar GoPay Coins, jadi nominal di ' + (kt || 'kartu') + ' lebih kecil' : r.kartuGo ? 'tidak ada baris Gojek/GoPay sebesar ini dalam ±' + KVC.HARI + ' hari di koran kartu/bank' + (r.kartu ? '; dibayar ' + kt : '') : 'tidak ada baris ' + akun + ' sebesar ini dalam ±' + KVC.HARI + ' hari' };
    }
    const tt = T[k.id] || [], o = { r, k, akun: k.akun, pilih: !!(pilK && pilK[r.id] === k.id) };
    if (!tt.length) return Object.assign(o, { st: 'belum-trx', why: 'baris koran belum bertransaksi — kategorikan di review dulu' });
    if (tt.length > 1) return Object.assign(o, { st: 'pecah', why: 'transaksinya dipecah ' + tt.length + ' — dilewati' });
    if (KV.terkunci(D, k.akun, String(k.doc).slice(-6))) return Object.assign(o, { st: 'kunci', t: tt[0], why: 'bulan ini dikunci' });
    if (tt[0].pindah) {
      if (!r.kartuGo || !KVC.bukanPindah(D, tt[0], k)) return Object.assign(o, { st: 'pindah', why: 'transaksinya pindah antar akun — dilewati' });
      const s = KVT.lawan(D, tt[0]).find((x) => KV.terkunci(D, x.akun, x.rekon)); if (s) return Object.assign(o, { st: 'kunci', t: tt[0], why: s.akun + ' ' + MZ.ymLabel(s.rekon, 1) + ' dikunci' });
      o.dariPindah = true;   // dibayar langsung dengan kartu: pengeluaran, bukan isi saldo
    }
    return Object.assign(o, { st: 'cocok', t: tt[0] });
  });
};

/* ---------- yang berubah pada transaksi (v8.6 ubahRinc + merchRinc) ---------- */
KVC.ketBaru = (r) => (r.ket.length > 160 ? r.ket.slice(0, 157) + '…' : r.ket);
KVC.merchBaru = function (t, r) {
  const m = KVC.label(r.merch); if (!m || MZ.norm(t.merch || '') === MZ.norm(m)) return null;
  // kosong / merchant umum (GoPay, Gojek, Shopee) → diganti; layanan Gojek menggantikan nama resto (keputusan v8.6)
  if (!t.merch || KVC.UMUM_M.test(t.merch) || (r.kartuGo && KVC.LAYANAN.some((x) => x[1] === m))) return m;
  return null;
};
KVC.ubah = function (D, o, angId) {
  const U = {}, t = o.t, r = o.r; if (!t) return U;
  const a = angId && D.angBy[angId]; if (a && a.id !== t.angId) U.subj = a;
  const kr = KVC.ketBaru(r);
  if (kr && !t.ket) U.ket = kr; else if (MZ.norm(kr) && !KVC.termuat(t, r)) U.ket = (t.ket.trim() + ' · ' + kr).slice(0, 300);
  const m = KVC.merchBaru(t, r); if (m) U.merch = m;
  return U;
};

/* ---------- rencana tulis: hanya R.ubah pada Transaksi (Id tetap) ----------
   pil[id] = Anggaran Id pilihan (kosong = subjek tidak diganti) · aksi[id] = 'lewati' */
KVC.rencana = function (D, M, pil, aksi) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }; let n = 0, nPindah = 0;
  M.forEach((o) => {
    if (o.st !== 'cocok' || (aksi || {})[o.r.id] === 'lewati') return;
    const U = KVC.ubah(D, o, (pil || {})[o.r.id]), t = o.t; if (!Object.keys(U).length) return;
    if (o.dariPindah) { if (!U.subj) return;   // tanpa kategori tidak diubah
      const r = KVT.rencanaUbah(D, t, { v: 'A:' + U.subj.id, merch: U.merch || t.merch, ket: U.ket || t.ket, pinj: '', tgl: t.tgl, akun: t.akun, jml: t.jml, biaya: 0, bagian: null }).R;
      R.ubah.push(...r.ubah); R.hapusBaris.push(...r.hapusBaris); R.tambah.push(...r.tambah.filter((x) => x.sheet !== 'Anggaran')); n++; nPindah++; return; }
    const set = (kolom, lama, baru) => { if (String(lama == null ? '' : lama) !== String(baru == null ? '' : baru)) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom, lama, baru, alasan: 'pelengkap ' + o.r.sumber }); };
    if (U.subj) { const a = U.subj; set('Anggaran Id', t.angId, a.id); set('Kategori', t.kat, a.kat || ''); set('Subkategori', t.sub, a.sub || ''); set('Subjek', t.subj, a.subj || ''); set('Objek', t.obj, a.obj || ''); set('Kelompok', t.kel, a.kel || ''); }
    if (U.ket) set('Keterangan', t.ket, U.ket);
    if (U.merch) { const m = D.merch.find((z) => MZ.norm(z.nama) === MZ.norm(U.merch)); set('Merchant', t.merch, U.merch); set('Merchant Id', t.merchId, (m || {}).id || ''); }
    n++;
  });
  return { R, n, nPindah };
};
/* ringkasan status untuk pill */
KVC.hitung = function (D, M, pil, aksi) {
  const c = { siap: 0, lengkap: 0, lewati: 0, 'belum-trx': 0, tak: 0, peta: 0, abaikan: 0, lain: 0 };
  M.forEach((o) => { if (o.st === 'cocok') { if ((aksi || {})[o.r.id] === 'lewati') c.lewati++; else if (o.dariPindah && !(pil || {})[o.r.id]) c.lain++; else if (Object.keys(KVC.ubah(D, o, (pil || {})[o.r.id])).length) c.siap++; else c.lengkap++; }
    else if (c[o.st] != null) c[o.st]++; else c.lain++; });
  return c;
};

if (typeof module !== 'undefined') module.exports = KVC;
