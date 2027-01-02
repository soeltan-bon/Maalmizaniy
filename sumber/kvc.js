/* kolom opsional Kartu di sheet Akun (4 digit terakhir, dipisah koma): pilihan akun kartu tersimpan di spreadsheet, sama di semua perangkat */
/* kolom opsional "Nomor Terkait" di sheet Akun: nomor kartu (utama & tambahan), virtual account, nomor HP e-wallet, rekening lain milik akun itu
   (dipisah koma). Dipakai mengenali akun lawan pindah dari catatan bank. Nomornya hanya ada di spreadsheet, tidak di kode. */
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Akun.includes('Nomor Terkait')) { MZ.SCHEMA.Akun.push('Nomor Terkait'); (MZ.KOLOM_OPSIONAL.Akun = MZ.KOLOM_OPSIONAL.Akun || []).push('Nomor Terkait');
  const b1 = MZ.bangun; MZ.bangun = function (raw) { const D = b1.apply(this, arguments); try { const V = raw.values.Akun, H = V[0].map((h) => String(h).trim()), i = H.indexOf('Nomor Terkait'), j = H.indexOf('Akun'); if (i >= 0) V.slice(1).forEach((r) => { const a = D.akunBy[String(r[j] || '').trim()]; if (a) a.nomorTeks = String(r[i] || '').trim(), a.nomor = String(r[i] || '').split(/[,;\n]+/).map((x) => x.replace(/\D/g, '')).filter((x) => x.length >= 4); }); } catch (e) {} return D; }; }
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Akun.includes('Kartu')) { MZ.SCHEMA.Akun.push('Kartu'); (MZ.KOLOM_OPSIONAL.Akun = MZ.KOLOM_OPSIONAL.Akun || []).push('Kartu');
  const b0 = MZ.bangun; MZ.bangun = function (raw) { const D = b0.apply(this, arguments); try { const V = raw.values.Akun, H = V[0].map((h) => String(h).trim()), i = H.indexOf('Kartu'), j = H.indexOf('Akun'); if (i >= 0) V.slice(1).forEach((r) => { const a = D.akunBy[String(r[j] || '').trim()]; if (a) a.kartu = String(r[i] || '').match(/\d{4}/g) || []; }); } catch (e) {} return D; }; }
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
KVC.HARI = ATURAN.HARI_COCOK;
KVC.GOJ_RE = ATURAN.RE.GOJEK;
/* ---------- "Belum dirinci": belanja Gojek/GoPay & toko online yang dibayar kartu/bank, menunggu rincian dari Pelengkap ----------
   Tercatat sebagai pengeluaran (saldo & total benar, tanpa pindah, tanpa pasangan); Pelengkap menggantinya dengan kategori aslinya. */
KVC.DR = ATURAN.BELUM_DIRINCI;
KVC.isDr = (D, id) => ((D.angBy[id] || {}).kat === KVC.DR.kat);
KVC.jenisDr = (cb) => (KVC.TOKO_RE.test(cb || '') ? 'toko' : 'gojek');
KVC.angDr = function (D, j) {
  const subj = KVC.DR.subj[j]; let a = D.ang.find((x) => x.pos === 'Keluar' && x.kat === KVC.DR.kat && x.subj === subj); if (a) return a;
  const ids = D.ang.map((x) => x.id).concat((D.pos || []).map((x) => x.id));
  a = { _baru: 1, id: 'ANG' + String(ids.reduce((m, x) => Math.max(m, +(String(x).replace(/\D/g, '')) || 0), 0) + 1).padStart(3, '0'), pos: 'Keluar', kat: KVC.DR.kat, sub: KVC.DR.sub, subj, obj: '', kel: 'Biasa', bulan: MZ.MON.map(() => null), _dr: 1 };
  D.ang.push(a); D.angBy[a.id] = a; return a;
};
/* baris kartu/bank yang tercatat pindah ke tampungan padahal bayar langsung → "Belum dirinci" (sisi tampungannya dihapus) */
KVC.rencanaDr = function (D, ts) {
  const G = {}; ts.forEach((t) => { const j = KVC.jenisDr(t.cb); (G[j] = G[j] || []).push(t); });
  const R = { ubah: [], tambah: [], hapusBaris: [] }; Object.keys(G).forEach((j) => { const r = KVP.rencanaBukan(D, G[j], KVC.angDr(D, j).id); R.ubah.push(...r.ubah); R.tambah.push(...r.tambah); r.hapusBaris.forEach((h) => { if (!R.hapusBaris.some((z) => z.row === h.row)) R.hapusBaris.push(h); }); });
  const dh = new Set(R.hapusBaris.map((h) => h.row)); R.ubah = R.ubah.filter((u) => !dh.has(u.row)); return R;
};
/* catatan pengeluaran manual di tampungan pada bulan yang sama: kalau itu rincian belanja yang sama, akan terhitung dua kali */
KVC.manualTampung = (D, ts) => { const ak = new Set(ts.map((t) => t.akunPindah)), bl = new Set(ts.map((t) => MZ.ymOfTgl(t.tgl))); return D.trx.filter((t) => !t.kvId && !t.pindah && t.pos === 'Keluar' && ak.has(t.akun) && bl.has(MZ.ymOfTgl(t.tgl))); };
/* kartu yang dicatat di sheet Akun: kolom Nomor Terkait (4 digit, atau nomor kartu lengkap); kolom Kartu lama masih dibaca bila ada */
KVC.rencanaKartu = function (D, d4, akun) {   // 4 digit kartu pindah ke Nomor Terkait akun yang dipilih; dilepas dari akun lain (juga dari kolom Kartu lama)
  const R = { ubah: [], tambah: [], hapusBaris: [] }, kol = D.T.Akun.col, u = (a, kolom, lama, baru) => { if (lama !== baru) R.ubah.push({ sheet: 'Akun', row: a._r, kolom, lama, baru, alasan: 'kartu xx-' + d4 }); }, pecah = (a) => (a.nomorTeks || '').split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);
  D.akun.forEach((a) => { const L = pecah(a), ada = L.some((x) => x.replace(/\D/g, '') === d4), K = a.kartu || [];
    if (a.nama === akun) { if (!ada) u(a, 'Nomor Terkait', a.nomorTeks || '', L.concat([d4]).join(', ')); } else if (ada) u(a, 'Nomor Terkait', a.nomorTeks || '', L.filter((x) => x.replace(/\D/g, '') !== d4).join(', '));
    if (kol.Kartu != null && K.includes(d4) && a.nama !== akun) u(a, 'Kartu', K.join(', '), K.filter((x) => x !== d4).join(', ')); });
  return R;
};
KVC.akunKartu = (D, d4) => (D.akun.find((a) => (a.kartu || []).concat(a.nomor || []).includes(d4)) || D.akun.find((a) => a.jenis !== 'tampungan' && (a.nomor || []).some((n) => n.length >= 12 && n.slice(-4) === d4)) || {}).nama || '';
KVC.TOKO_RE = ATURAN.RE.TOKO;
/* baris kartu/bank yang masih tercatat pindah ke tampungan padahal membayar langsung → per akun tampungan: jumlah & bulan yang perlu dilengkapi */
KVC.menggantung = function (D, sudah) {   // sudah = Set Konversi Item Id yang rinciannya sudah ada di Pelengkap
  const G = {}; D.trx.forEach((t) => { const k = t.kvId && t.pindah && D.konvBy[t.kvId]; if (!k || (sudah && sudah.has(k.id)) || !KVC.bukanPindah(D, t, k) || KV.terkunci(D, k.akun, t.rekon)) return; const o = G[t.akunPindah] = G[t.akunPindah] || { akun: t.akunPindah, n: 0, jml: 0, bln: {} }; o.n++; o.jml += t.jml; const m = MZ.ymOfTgl(t.tgl); o.bln[m] = (o.bln[m] || 0) + 1; });
  return Object.values(G);
};
KVC.EWALLET_RE = ATURAN.RE.EWALLET;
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
    // dibayar saldo GoPay / GoPay Coins: dicocokkan dengan koran GoPay bila ada (KVC.cocok), kalau tidak diabaikan
    if (r.metode === 'gopay' || r.metode === 'coins') { const antar0 = /ride|car|send|box/i.test(r.layanan);
      out.push({ k: kunciG(r, sen), sumber: 'Gojek', file, tgl: r.tgl, sen, ket: r.layanan + ' · ' + r.dari + (antar0 ? (r.tujuan ? ' → ' + r.tujuan : '') : r.tujuan && r.tujuan !== rumah ? ' (ke ' + r.tujuan + ')' : ''), merch: KVC.merchGo(r.layanan), layanan: r.layanan, dari: r.dari, tujuan: r.tujuan, kartuGo: false, bayar: r.metode === 'coins' ? 'GoPay Coins' : 'GoPay' }); return; }
    if (r.metode !== 'kartu') { ab.ewallet++; ab.k.push(['ewallet', kunciG(r, sen)]); return; }
    const antar = /ride|car|send|box/i.test(r.layanan);
    const ket = r.layanan + ' · ' + r.dari + (antar ? (r.tujuan ? ' → ' + r.tujuan : '') : r.tujuan && r.tujuan !== rumah ? ' (ke ' + r.tujuan + ')' : '');
    out.push({ k: kunciG(r, sen), sumber: 'Gojek', file, tgl: r.tgl, sen, ket, merch: KVC.merchGo(r.layanan), layanan: r.layanan, dari: r.dari, tujuan: r.tujuan, kartuGo: true, bayar: 'Kartu (Gojek)', coins: /coin/i.test(r.metodeTeks || '') });
  });
  return { rows: out, abaikan: ab };
};
/* koran GoPay: baris yang dibayar kartu (IMPB menandainya "lewati") tidak mengubah saldo GoPay, tetapi melengkapi transaksi kartunya */
KVC.dariGopayKoran = function (d, file, no) {
  // no = 4 digit nomor GoPay yang dipakai sebagai pelengkap saja: belanja dari saldonya ikut dicatat bertanda saldo (tidak punya pasangan di koran kartu)
  const out = [], urut = KVC.kunciUrut();
  (d.rows || []).filter((r) => r.jml < 0 && (no != null ? true : r.lewati && !/gopay saldo/i.test(r.lewati))).forEach((r) => {
    const sen = Math.round(Math.abs(r.jml) * 100), cb = KVC.label(r.cb), saldo = !r.lewati || /gopay saldo/i.test(r.lewati); if (!sen) return;
    out.push(Object.assign({ k: r.ref ? 'GP|' + r.ref : urut('GP|' + r.tgl + '|' + sen + '|' + cb), sumber: 'GoPay', file, tgl: r.tgl, sen, ket: cb, merch: KVC.merchGo(cb), layanan: (/(go-?\w+)/i.exec(cb) || ['', ''])[1], kartuGo: true, bayar: saldo ? 'Saldo GoPay' : KVC.label(r.lewati) }, no != null ? { gp: no || '-' } : {}, saldo ? { saldo: 1 } : {}));
  });
  return { rows: out, abaikan: { ewallet: 0, masuk: 0 } };
};
/* gabung ke sesi tanpa dobel (kunci k) */
KVC.tambah = function (sesi, hasil, file) {
  sesi.rows = sesi.rows || []; sesi.file = sesi.file || []; sesi.abaikan = sesi.abaikan || { ewallet: 0, masuk: 0 };
  if (file && !sesi.file.includes(file)) sesi.file.push(file);
  let n = 0; hasil.rows.forEach((r) => { if (sesi.rows.some((x) => x.k === r.k)) return; r.id = KVY.id(r.k); r.u = sesi.rows.length + 1; r.f = file || ''; sesi.rows.push(r); n++; });
  // yang diabaikan juga dihitung sekali (file yang sama diunggah ulang tidak menambah angka)
  sesi.abK = sesi.abK || {}; (hasil.abaikan.k || []).forEach(([j, k]) => { if (!sesi.abK[j + k]) { sesi.abK[j + k] = 1; sesi.abaikan[j]++; } });
  sesi.rows.sort(KVY.urut);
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
  if (d4) { const pk = (peta || {})['xx-' + d4], sh = KVC.akunKartu(D, d4); if (pk === 'abaikan') return { abaikan: 'peta' }; if (sh) return { akun: sh }; if (pk && D.akunBy[pk]) return { akun: pk };
    const L = D.akun.filter((a) => a.jenis !== 'tampungan' && a.nama.replace(/\D/g, '').slice(-4) === d4); return L.length === 1 ? { akun: L[0].nama } : { peta: s }; }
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
/* kategori baru: jenis barang → subjek baru (nama gabungan seperti "Servis · Perawatan" terlalu umum untuk dicari dengan kata) */
KVC.KAMUS_BARU = ['Belanja|Buku · Aksesori · Mainan', 'Rumah|Belanja Bulanan', 'Belanja|Parfum · Kosmetik · Barber', 'Belanja|Pakaian · Tas · Sepatu', 'Belanja|Buku · Aksesori · Mainan', 'Kesehatan|Obat · Apotek · Optik', 'Belanja|Gawai · Elektronik', 'Transportasi|Servis · Perawatan', 'Rumah|Perabot · Perawatan', 'Rumah|Belanja Bulanan'];
KVC.tebakKamus = function (D, teks) {
  if (KVK.siap(D)) { if (/\b(snack|camilan|cemilan|biskuit|coklat|kue)\b/i.test(teks || '')) return (KVM.cari(D, 'Keluar|Belanja|Toko · Minimarket') || {}).id || ''; const i = KVC.KAMUS.findIndex(([b]) => b.test(teks || '')), a = i >= 0 && KVM.cari(D, 'Keluar|' + KVC.KAMUS_BARU[i]); return a ? a.id : ''; }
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
  return KVR.tebakIsi(D, r.barang || r.ket) || (KVR.perantara(r.merch) ? '' : KVC.angMerchant(D, r.merch));   // isi pesanan dulu; nama perantara tidak pernah menentukan kategori
};

/* transaksi sudah memuat rincian ini (pernah dilengkapi): Keterangan berisi awal rinciannya */
KVC.termuat = (t, r) => { const inti = MZ.norm(KVC.ketBaru(r)).slice(0, 24); return !!t && !!inti && MZ.norm(t.ket || '').indexOf(inti) >= 0; };
/* usulan subjek satu pasangan. Yang sudah pernah dilengkapi & bersubjek: tidak diusulkan lagi — pilihan pengguna tidak ditimpa tebakan. */
KVC.usul = (D, o, M) => (o.gabung && !o.gabung.terpecah && M && KVC.tebakBeda(D, M, o) ? KVC.tebak(D, o.r) || '' : KVC.usul1(D, o));
/* pesanan yang dibayar bersamaan dan tebakan kategorinya berbeda → tiap pesanan diusulkan sendiri (lalu transaksinya dipecah) */
KVC.tebakBeda = (D, M, o) => new Set(M.filter((x) => x.gabung && x.k === o.k).map((x) => KVC.tebak(D, x.r)).filter(Boolean)).size > 1;
KVC.usul1 = (D, o) => (o.dobel && D.angBy[o.dobel.angId] ? o.dobel.angId : o.t && !o.dariPindah && !KVC.isDr(D, o.t.angId) && KVC.termuat(o.t, o.r) && D.angBy[o.t.angId] ? '' : KVC.tebak(D, o.r) || '');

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
/* nomor kartu di koran GoPay (xx-nnnn) → akun. Urutan: peta perangkat ("xx-nnnn") · nama akun berakhiran nnnn · bukti (≥ 2 pembayaran bernominal sama di satu akun saja) */
KVC.kartu = function (D, rows, peta) {
  const out = {}, nonE = D.akun.filter((a) => a.jenis !== 'tampungan'), byJ = {}; let siap = 0;
  rows.forEach((r) => { if (r.kartu) (out[r.kartu] = out[r.kartu] || { L: [], akun: '', dari: '', n: 0 }).L.push(r); });
  Object.keys(out).forEach((d4) => {
    const o = out[d4], p = (peta || {})['xx-' + d4]; o.n = o.L.length;
    const sh = KVC.akunKartu(D, d4); if (p === 'abaikan') { o.akun = p; o.dari = 'peta'; return; } if (sh) { o.akun = sh; o.dari = 'peta'; return; } if (p && D.akunBy[p]) { o.akun = p; o.dari = 'peta'; return; }
    const nm = nonE.filter((a) => a.nama.replace(/\D/g, '').slice(-4) === d4); if (nm.length === 1) { o.akun = nm[0].nama; o.dari = 'nama'; return; }
    if (!siap) { siap = 1; D.konv.forEach((k) => { if (k.debet > 0 && (D.akunBy[k.akun] || {}).jenis !== 'tampungan' && !KV.TOPUP_GOPAY.test(k.cb)) (byJ[k.debet] = byJ[k.debet] || []).push(k); }); }
    const sk = {}; o.L.forEach((r) => new Set((byJ[r.sen] || []).filter((k) => Math.abs(MZ.hariSelisih(k.tgl, r.tgl)) <= KVC.HARI).map((k) => k.akun)).forEach((a) => { (sk[a] = sk[a] || new Set()).add(r.sen); }));
    const u = Object.keys(sk).sort((a, b) => sk[b].size - sk[a].size); if (u.length && sk[u[0]].size >= 2 && (!u[1] || sk[u[0]].size >= 2 * sk[u[1]].size)) { o.akun = u[0]; o.dari = 'cocok'; }
  });
  return out;
};
/* pindah yang sebenarnya pembayaran langsung: kartu/bank → e-wallet, tanpa baris masuk di koran e-wallet-nya */
KVC.bukanPindah = (D, t, k, r) => t.pindah && t.pos === 'Keluar' && (D.akunBy[t.akunPindah] || {}).jenis === 'tampungan' && (KVC.GOJ_RE.test(k.cb) || KVC.TOKO_RE.test(k.cb) || !!(r && !r.kartuGo) || !!(r && r.kartu)) && !KVP.RE_MASUK.test(k.cb) && !KVT.lawan(D, t).some((s) => s.kvId);
/* pilK[id] = Konversi Item Id yang dipilih sendiri untuk pembayaran yang tidak ketemu */
KVC.cocok = function (D, rows0, peta, pilK) {
  const T = KVB.tertaut(D), pakai = {}, K = D.konv.filter((k) => k.debet > 0), rows = KVC.satukan(rows0), dpt = {}, AK = {}, sisih = {}, E = [], KT = KVC.kartu(D, rows, peta), byJ = {}; K.forEach((k) => (byJ[k.debet] = byJ[k.debet] || []).push(k));
  const pasti = (r) => { const o = r.kartu && KT[r.kartu]; return o && (o.dari === 'peta' || o.dari === 'nama') ? o.akun : ''; }, goj = (k) => KVC.GOJ_RE.test(k.cb) && !KV.TOPUP_GOPAY.test(k.cb);
  const jarak = (a, b) => Math.abs(MZ.hariSelisih(a, b)), nonE = (k) => (D.akunBy[k.akun] || {}).jenis !== 'tampungan';
  rows.forEach((r) => { if (r.kartuGo) { if (pasti(r) === 'abaikan') sisih[r.id] = { r, st: 'abaikan', why: 'kartu xx-' + r.kartu + ' dipetakan: abaikan' }; return; } const a = KVC.akunBayar(D, r.bayar, peta);
    // dibayar saldo GoPay / GoPay Coins dan akun GoPay punya koran: cocokkan dengan baris koran GoPay (Coins penuh juga tercatat keluar di sana)
    const gp = a.abaikan === 'ewallet' && /go-?pay|coin/i.test(r.bayar || '') ? KV.akunGopay(D) : '';
    if (gp && D.koranAkun[gp]) AK[r.id] = gp;
    else if (a.abaikan) sisih[r.id] = { r, st: 'abaikan', why: a.abaikan === 'peta' ? 'metode "' + r.bayar + '" dipetakan: abaikan' : 'dibayar saldo e-wallet — diabaikan dulu' };
    else if (a.peta != null) sisih[r.id] = { r, st: 'peta', why: r.bayar ? 'metode "' + r.bayar + '" belum dikenali' : 'metode bayar kosong' };
    else AK[r.id] = a.akun; });
  const ambil = (r, k) => { dpt[r.id] = k; pakai[k.id] = 1; };
  /* pilihan sendiri (Cari di koran): satu Konversi Item Id — boleh sama untuk beberapa pesanan (dibayar bersamaan) —
     atau daftar Id (satu pesanan dibayar dengan beberapa baris koran) */
  const ganda = {}, manual = {}, pilL = (r) => { const v = pilK && pilK[r.id]; if (!v || sisih[r.id]) return null; const ids = Array.isArray(v) ? v : [v], L = ids.map((id) => D.konvBy[id]).filter((k) => k && k.debet > 0); return L.length === ids.length ? L : null; };
  rows.forEach((r) => { const L = pilL(r); if (!L || L.length < 2 || L.some((k) => pakai[k.id])) return; L.forEach((k) => { pakai[k.id] = 1; }); dpt[r.id] = L[0]; ganda[r.id] = L; manual[r.id] = 1; });
  rows.forEach((r) => { const L = pilL(r); if (!L || L.length !== 1 || dpt[r.id] || Object.values(ganda).some((G) => G.includes(L[0]))) return; ambil(r, L[0]); manual[r.id] = 1; });
  const cocokTempat = (r, k) => r.kartuGo && [r.tujuan, r.dari].some((x) => x && MZ.norm(k.cb).indexOf(MZ.norm(x).slice(0, 14)) >= 0) ? 5 : 0;
  // semua kemungkinan dinilai dulu, yang paling dekat didahulukan (bukan urutan baris file)
  rows.forEach((r, i) => { if (sisih[r.id] || dpt[r.id]) return; const ak = pasti(r), dekat = (byJ[r.sen] || []).filter((k) => jarak(k.tgl, r.tgl) <= KVC.HARI && (AK[r.id] ? k.akun === AK[r.id] : ak ? k.akun === ak : nonE(k)));
    // akun kartunya diketahui pasti, tetapi catatan banknya tidak menyebut Gojek/GoPay: diterima hanya bila satu-satunya yang mungkin
    const tunggal = ak && dekat.length === 1 && jarak(dekat[0].tgl, r.tgl) <= 1 && !KVP.RE_MASUK.test(dekat[0].cb) && rows.filter((z) => z.sen === r.sen && pasti(z) === ak && jarak(z.tgl, r.tgl) <= KVC.HARI).length === 1;
    dekat.forEach((k) => { if (AK[r.id] || goj(k) || tunggal) E.push({ r, k, i, c: jarak(k.tgl, r.tgl) * 10 - cocokTempat(r, k) - (AK[r.id] && KVC.TOKO_RE.test(k.cb) ? 5 : 0) + (!ak && r.kartu && KT[r.kartu].akun && KT[r.kartu].akun !== k.akun ? 15 : 0) }); }); });
  E.sort((x, y) => x.c - y.c || x.i - y.i).forEach((e) => { if (!dpt[e.r.id] && !pakai[e.k.id]) ambil(e.r, e.k); });
  // nomor kartu di riwayat (xx-nnnn) → akun yang paling sering cocok
  const nk = {}; rows.forEach((r) => { if (r.kartu && dpt[r.id]) { const o = nk[r.kartu] = nk[r.kartu] || {}, n = dpt[r.id].akun; o[n] = (o[n] || 0) + 1; } });
  const akunKartu = (r) => { const o = nk[r.kartu] || {}; return pasti(r) || (r.kartu && KT[r.kartu].akun) || Object.keys(o).sort((x, y) => o[y] - o[x])[0] || ''; };
  // sebagian dibayar GoPay Coins: baris kartu lebih kecil dari total pesanan → diterima bila hanya ada satu baris Gojek/GoPay yang mungkin (≤ 1 hari, ≥ 50%)
  const coinsP = {};
  rows.forEach((r) => { if (sisih[r.id] || dpt[r.id] || !r.coins || !r.kartuGo) return; const ak = akunKartu(r);
    const C = K.filter((x) => !pakai[x.id] && goj(x) && x.debet < r.sen && x.debet >= r.sen * 0.5 && jarak(x.tgl, r.tgl) <= 1 && (ak ? x.akun === ak : nonE(x)));
    if (C.length === 1 && !rows.some((z) => z !== r && !dpt[z.id] && z.coins && z.kartuGo && C[0].debet < z.sen && C[0].debet >= z.sen * 0.5 && jarak(C[0].tgl, z.tgl) <= 1)) { ambil(r, C[0]); coinsP[r.id] = r.sen - C[0].debet; } });
  /* dibayar bersamaan: 2–3 pesanan yang belum ketemu = SATU baris koran (jumlahnya pas). Diterima hanya bila susunan itu satu-satunya
     untuk baris koran tersebut DAN tiap pesanannya tidak muncul di susunan lain; catatan banknya harus menyebut Gojek/GoPay atau toko online. */
  const bebas = rows.filter((r) => !sisih[r.id] && !dpt[r.id]), sol = [];
  const akunOk = (r, k) => (AK[r.id] ? k.akun === AK[r.id] : pasti(r) ? k.akun === pasti(r) : nonE(k)), teksOk = (r, k) => (AK[r.id] && !nonE(k) ? true : r.kartuGo ? goj(k) : KVC.TOKO_RE.test(k.cb));
  K.forEach((k) => { if (pakai[k.id]) return;
    const C = bebas.filter((r) => r.sen < k.debet && jarak(k.tgl, r.tgl) <= KVC.HARI && akunOk(r, k) && teksOk(r, k)).slice(0, 14); if (C.length < 2) return;
    const coba = (mulai, pilih, jml) => { if (pilih.length >= 2 && jml === k.debet) { const t = pilih.map((r) => r.tgl).sort(); if (jarak(t[0], t[t.length - 1]) <= ATURAN.HARI_GABUNG && pilih.every((r) => r.sumber === pilih[0].sumber)) sol.push({ k, L: pilih.slice() }); return; }
      if (pilih.length >= ATURAN.GABUNG_PESANAN) return; for (let i = mulai; i < C.length; i++) if (jml + C[i].sen <= k.debet) coba(i + 1, pilih.concat([C[i]]), jml + C[i].sen); };
    coba(0, [], 0); });
  const nK = {}, nR = {}; sol.forEach((s) => { nK[s.k.id] = (nK[s.k.id] || 0) + 1; s.L.forEach((r) => { nR[r.id] = (nR[r.id] || 0) + 1; }); });
  sol.forEach((s) => { if (nK[s.k.id] === 1 && s.L.every((r) => nR[r.id] === 1)) s.L.forEach((r) => ambil(r, s.k)); });
  /* dibayar terpisah: SATU pesanan = 2–3 baris koran di akun yang sama, tanggalnya berdekatan (mis. koran GoPay: belanja + tip driver).
     Sama ketatnya: susunan itu satu-satunya untuk pesanan tersebut dan baris korannya tidak dipakai susunan lain. */
  const sol2 = [];
  rows.filter((r) => !sisih[r.id] && !dpt[r.id]).forEach((r) => {
    const C = K.filter((k) => !pakai[k.id] && k.debet < r.sen && jarak(k.tgl, r.tgl) <= KVC.HARI && akunOk(r, k) && teksOk(r, k)).slice(0, 14); if (C.length < 2) return;
    const coba = (mulai, pilih, jml) => { if (pilih.length >= 2 && jml === r.sen) { const t = pilih.map((k) => k.tgl).sort(); if (jarak(t[0], t[t.length - 1]) <= ATURAN.HARI_GABUNG && pilih.every((k) => k.akun === pilih[0].akun)) sol2.push({ r, L: pilih.slice() }); return; }
      if (pilih.length >= ATURAN.GABUNG_PESANAN) return; for (let i = mulai; i < C.length; i++) if (jml + C[i].debet <= r.sen) coba(i + 1, pilih.concat([C[i]]), jml + C[i].debet); };
    coba(0, [], 0); });
  const nP2 = {}, nK2 = {}; sol2.forEach((s) => { nP2[s.r.id] = (nP2[s.r.id] || 0) + 1; s.L.forEach((k) => { nK2[k.id] = (nK2[k.id] || 0) + 1; }); });
  sol2.forEach((s) => { if (nP2[s.r.id] === 1 && s.L.every((k) => nK2[k.id] === 1 && !pakai[k.id])) { s.L.forEach((k) => { pakai[k.id] = 1; }); dpt[s.r.id] = s.L[0]; ganda[s.r.id] = s.L; } });
  // pesanan yang berbagi satu baris koran (otomatis atau dipilih sendiri)
  const grp = {}; rows.forEach((r) => { const k = dpt[r.id]; if (k && !ganda[r.id]) (grp[k.id] = grp[k.id] || []).push(r); });
  const dobelP = {}, manP = {};
  /* satu pesanan ↔ satu baris koran → status. tt0 = transaksi yang dipakai (bagian pecahan untuk pesanan yang dibayar bersamaan) */
  const nilai = (r, k, tt0) => {
    const tt = tt0 || T[k.id] || [], o = { r, k, akun: k.akun, pilih: !!manual[r.id] }; if (coinsP[r.id]) o.coins = coinsP[r.id]; if (r.kartuGo && !o.pilih && !KVC.GOJ_RE.test(k.cb)) o.lemah = true;
    if (!tt.length) return Object.assign(o, { st: 'belum-trx', why: 'korannya belum dikategorikan — rincian ini otomatis terisi di Kategorikan' });
    if (tt.length > 1) return Object.assign(o, { st: 'pecah', why: 'transaksinya dipecah ' + tt.length + ' — dilewati' });
    if (KV.terkunci(D, k.akun, String(k.doc).slice(-6))) return Object.assign(o, { st: 'kunci', t: tt[0], why: 'bulan ini dikunci' });
    if (tt[0].pindah) {
      if (!KVC.bukanPindah(D, tt[0], k, r)) return Object.assign(o, { st: 'pindah', why: 'transaksinya pindah antar akun — dilewati' });
      const s = KVT.lawan(D, tt[0]).find((x) => KV.terkunci(D, x.akun, x.rekon)); if (s) return Object.assign(o, { st: 'kunci', t: tt[0], why: s.akun + ' ' + MZ.ymLabel(s.rekon, 1) + ' dikunci' });
      o.dariPindah = true;   // dibayar langsung dengan kartu: pengeluaran, bukan isi saldo
      // belanja yang sama sudah dicatat manual di akun tampungannya → subjeknya dipakai, catatan itu diganti (supaya tidak terhitung dua kali)
      const db = D.trx.filter((t) => !t.kvId && !t.pindah && t.pos === 'Keluar' && t.akun === tt[0].akunPindah && t.jml === r.sen && jarak(t.tgl, r.tgl) <= KVC.HARI && !dobelP[t.id] && !KV.terkunci(D, t.akun, t.rekon)).sort((a, b) => jarak(a.tgl, r.tgl) - jarak(b.tgl, r.tgl))[0]; if (db) { dobelP[db.id] = 1; o.dobel = db; }
    }
    if (KVC.isDr(D, tt[0].angId)) o.dirinci = true;
    return Object.assign(o, { st: 'cocok', t: tt[0] });
  };
  /* pesanan yang dibayar bersamaan & transaksinya sudah dipecah: tiap pesanan memakai pecahan bernominal sama (yang memuat rinciannya didahulukan) */
  const bagianG = {}; Object.keys(grp).forEach((kid) => { const G = grp[kid], tt = T[kid] || []; if (G.length < 2 || tt.length < 2) return; const pk = new Set(), m = {};
    G.forEach((r) => { const x = tt.find((t) => !pk.has(t) && t.jml === r.sen && KVC.termuat(t, r)) || tt.find((t) => !pk.has(t) && t.jml === r.sen); if (x) { pk.add(x); m[r.id] = x; } });
    if (Object.keys(m).length === G.length && pk.size === tt.length) bagianG[kid] = m; });
  const M = rows.map((r) => {
    if (sisih[r.id]) return sisih[r.id];
    const k = dpt[r.id];
    // satu pesanan dibayar beberapa baris koran: tiap baris dinilai; semuanya harus siap
    if (k && ganda[r.id]) { const S = ganda[r.id].map((x) => nilai(r, x)), bad = S.find((s) => s.st !== 'cocok');
      if (bad) return Object.assign(bad, { ks: ganda[r.id], why: (bad.why || bad.st) + ' (salah satu dari ' + S.length + ' baris koran)' });
      return Object.assign({}, S[0], { ks: ganda[r.id], subs: S, ts: S.map((s) => s.t), dariPindah: S.some((s) => s.dariPindah), dirinci: S.some((s) => s.dirinci) }); }
    if (k && grp[k.id] && grp[k.id].length > 1) { const G = grp[k.id], b = bagianG[k.id], o = nilai(r, k, b ? [b[r.id]] : null);
      const mL = [...new Set(G.map((x) => KVC.label(x.merch)).filter(Boolean))];
      o.gabung = { n: G.length, ids: G.map((x) => x.id), jml: k.debet, sisa: G.filter((x) => x !== r).map((x) => x.ket), terpecah: !!b, merch: mL.length === 1 ? mL[0] : '' }; return o; }
    if (!k) {
      // sudah dicatat manual (Catat dari Pelengkap, atau catatan lama): nominal sama, ≤ 3 hari, keterangannya memuat rincian ini
      const man = D.trx.find((t) => !t.kvId && !t.pindah && t.pos === 'Keluar' && t.jml === r.sen && jarak(t.tgl, r.tgl) <= KVC.HARI && !manP[t.id] && (KVC.termuat(t, r) || (r.merch && t.tgl === r.tgl && MZ.norm(t.merch || '') === MZ.norm(r.merch))));
      if (man) { manP[man.id] = 1; return { r, st: 'catat', t: man, akun: man.akun, why: 'dicatat manual di ' + man.akun + ' (' + MZ.tglLabel(man.tgl) + ')' }; }
      const akun = AK[r.id] || (r.kartuGo ? akunKartu(r) : ''), ym = MZ.ymOfTgl(r.tgl), ada = akun && KVT.tercakup(D, akun, r.tgl);
      // calon untuk dipilih sendiri: nominal sama tanpa melihat catatan bank; atau lebih kecil bila sebagian dibayar Coins
      const akunC = (x) => (AK[r.id] ? x.akun === AK[r.id] : nonE(x) && (!pasti(r) || x.akun === pasti(r))), sel = (x) => KVC.selisihGojek(r, x.debet);
      const calon = !r.kartuGo && !AK[r.id] ? [] : K.filter((x) => !pakai[x.id] && akunC(x) && !KV.TOPUP_GOPAY.test(x.cb) && ((x.debet === r.sen && jarak(x.tgl, r.tgl) <= 5) || (r.coins && KVC.GOJ_RE.test(x.cb) && x.debet < r.sen && x.debet >= r.sen * 0.5 && jarak(x.tgl, r.tgl) <= KVC.HARI) || (sel(x) && jarak(x.tgl, r.tgl) <= 1 && (KVC.GOJ_RE.test(x.cb) || AK[r.id]))))
        .sort((x, y) => KVC.GOJ_RE.test(y.cb) - KVC.GOJ_RE.test(x.cb) || (y.debet === r.sen) - (x.debet === r.sen) || (y.akun === akun) - (x.akun === akun) || jarak(x.tgl, r.tgl) - jarak(y.tgl, r.tgl)).slice(0, 2).map((x) => Object.assign(Object.create(Object.getPrototypeOf(x)), x, { alasan: x.debet === r.sen ? '' : KVC.alasanBeda(r, x.debet - r.sen) }));
      const kt = r.kartu ? 'kartu xx-' + r.kartu + (akun ? ' (' + akun + ')' : '') : akun;
      const cs = calon.find((x) => x.alasan); return { r, st: 'tak', akun, calon, why: (cs ? 'ada ' + KVB.angka(cs.debet) + ' di ' + cs.akun + ' ' + MZ.tglLabel(cs.tgl) + ' — ' + cs.alasan + '. ' : '') + (akun && !ada ? 'koran ' + akun + ' ' + MZ.ymLabel(ym, 1) + ' belum diimpor' : r.coins ? 'sebagian dibayar GoPay Coins, jadi nominal di ' + (kt || 'kartu') + ' lebih kecil' : r.kartuGo ? 'tidak ada baris Gojek/GoPay sebesar ini dalam ±' + KVC.HARI + ' hari di koran kartu/bank' + (r.kartu ? '; dibayar ' + kt + (akun ? '' : ', pilih akunnya di atas') : '') : 'tidak ada baris ' + akun + ' sebesar ini dalam ±' + KVC.HARI + ' hari') };
    }
    return nilai(r, k);
  });
  M.kartu = KT; return M;
};
/* ---------- Cari di koran (±7 hari, pilih lebih dari satu) ----------
   Calon untuk satu pesanan: baris keluar di koran kartu/bank ±ATURAN.HARI_CARI hari, nominal paling dekat dulu.
   Juga pesanan lain yang belum ketemu di rentang itu (untuk "dibayar bersamaan"). Murni. */
KVC.cari = function (D, M, id, opsi) {
  opsi = opsi || {}; const o = M.find((x) => x.r.id === id); if (!o) return { K: [], P: [] };
  const r = o.r, hari = ATURAN.HARI_CARI, jarak = (a, b) => Math.abs(MZ.hariSelisih(a, b)), q = MZ.norm(opsi.teks || ''), oleh = {};
  M.forEach((x) => { if (x.r.id === id) return; (x.ks || (x.k ? [x.k] : [])).forEach((k) => { (oleh[k.id] = oleh[k.id] || []).push(x.r); }); });
  const akunO = o.akun || '', bisa = (a) => (D.akunBy[a] || {}).jenis !== 'tampungan' || !!D.koranAkun[a];   // e-wallet ber-koran (mis. GoPay) ikut dicari
  const K0 = D.konv.filter((k) => k.debet > 0 && bisa(k.akun) && jarak(k.tgl, r.tgl) <= hari && !KV.TOPUP_GOPAY.test(k.cb) && (!opsi.akun || k.akun === opsi.akun) && (!q || MZ.norm(k.cb + ' ' + k.akun).indexOf(q) >= 0 || String(k.debet / 100).indexOf(q.replace(/\D/g, '') || '¤') >= 0))
    .map((k) => ({ k, beda: k.debet - r.sen, oleh: oleh[k.id] || [], kunci: KV.terkunci(D, k.akun, String(k.doc).slice(-6)), terkait: KVC.terkait(r, k, akunO), alasan: k.debet === r.sen ? '' : KVC.alasanBeda(r, k.debet - r.sen) }));
  const nTerkait = K0.filter((x) => x.terkait).length, U = opsi.urut || 'cocok', arah = /-$/.test(U) ? -1 : 1;
  const K = K0.filter((x) => opsi.semua || x.terkait || !nTerkait).sort(U.startsWith('tgl') ? (a, b) => arah * a.k.tgl.localeCompare(b.k.tgl) || a.k.debet - b.k.debet : U.startsWith('jml') ? (a, b) => arah * (a.k.debet - b.k.debet) || a.k.tgl.localeCompare(b.k.tgl) : U.startsWith('beda') ? (a, b) => arah * (Math.abs(a.beda) - Math.abs(b.beda)) || a.k.tgl.localeCompare(b.k.tgl)
    : (a, b) => (a.beda !== 0) - (b.beda !== 0) || (b.k.akun === akunO) - (a.k.akun === akunO) || (!!b.alasan) - (!!a.alasan) || Math.abs(a.beda) - Math.abs(b.beda) || jarak(a.k.tgl, r.tgl) - jarak(b.k.tgl, r.tgl)).slice(0, 60);
  const P = M.filter((x) => x.r.id !== id && ['tak', 'peta'].includes(x.st) && jarak(x.r.tgl, r.tgl) <= hari).map((x) => x.r).sort((a, b) => jarak(a.tgl, r.tgl) - jarak(b.tgl, r.tgl)).slice(0, 20);
  return { r, K, P, nTerkait, nSemua: K0.length, akun: akunO, akunL: [...new Set(D.konv.filter((k) => k.debet > 0 && bisa(k.akun)).map((k) => k.akun))] };
};
/* pilihan di Cari: satu baris koran untuk beberapa pesanan (jumlahnya harus pas), atau beberapa baris koran untuk satu pesanan (pas),
   atau satu-satu (boleh beda, mis. sebagian dibayar Coins/diskon) */
/* baris koran yang terkait dengan pesanan: akun bayarnya sendiri, catatan bank menyebut Gojek/GoPay (pesanan Gojek) atau toko online (Shopee),
   atau memuat kata dari nama toko/merchant pesanan */
KVC.terkait = function (r, k, akun) {
  if (akun && k.akun === akun) return true;
  if ((r.sumber === 'Gojek' || r.sumber === 'GoPay') && KVC.GOJ_RE.test(k.cb)) return true;
  if (r.sumber === 'Shopee' && KVC.TOKO_RE.test(k.cb)) return true;
  const cb = ' ' + MZ.norm(k.cb) + ' '; return KVC.kata([r.merch, r.dari].filter(Boolean).join(' ')).some((w) => cb.indexOf(' ' + w + ' ') >= 0);
};
/* kenapa nominal koran beda dari pesanan (beda = koran − pesanan, sen) */
KVC.selisihGojek = (r, debet) => { const L = ATURAN.SELISIH_GOJEK, d = r.sen - debet; return (r.sumber === 'Gojek' || r.sumber === 'GoPay') && d > 0 && (d <= L.tipMaks || (d <= L.maks && d <= r.sen * L.persen)); };
KVC.alasanBeda = function (r, beda) {
  if (!beda) return ''; const d = Math.abs(beda), n = KVB.angka(d), L = ATURAN.SELISIH_GOJEK, gj = r.sumber === 'Gojek' || r.sumber === 'GoPay', antar = /ride|car|bluebird/i.test(r.layanan || r.ket || '');
  if (beda < 0 && gj && r.coins) return 'kurang ' + n + ': sebagian dibayar GoPay Coins';
  if (beda < 0 && gj && d <= L.tipMaks) return 'kurang ' + n + ': kemungkinan tip driver dibayar terpisah (GoPay / akun lain)';
  if (beda < 0 && gj && antar && d <= L.maks) return 'kurang ' + n + ': kemungkinan tol/parkir dibayar dengan cara lain';
  if (beda < 0 && gj && d <= L.maks && d <= r.sen * L.persen) return 'kurang ' + n + ': sebagian dibayar dengan cara lain (tip, tol, voucher)';
  if (beda < 0) return 'kurang ' + n + ': mungkin dibayar dengan beberapa baris — pilih juga baris lainnya';
  return 'lebih ' + n + ': mungkin ada pesanan lain yang dibayar bersamaan';
};
KVC.cekPilih = function (P, K) {
  const sp = P.reduce((s, r) => s + r.sen, 0), sk = K.reduce((s, k) => s + k.debet, 0);
  if (!P.length || !K.length) return { ok: false, why: 'pilih baris korannya' };
  if (P.length > 1 && K.length > 1) return { ok: false, why: 'pilih SATU baris koran untuk beberapa pesanan, atau beberapa baris koran untuk SATU pesanan' };
  if (P.length === 1 && K.length === 1) return { ok: true, beda: sk - sp };
  return sp === sk ? { ok: true, beda: 0 } : { ok: false, why: 'total pesanan ' + KVB.angka(sp) + ' ≠ total koran ' + KVB.angka(sk) + ' (beda ' + (sk > sp ? '+' : '−') + KVB.angka(Math.abs(sk - sp)) + ')' };
};
/* pilihan Cari → peta pilK (dipakai KVC.cocok): satu pesanan → Id atau [Id…]; beberapa pesanan → Id yang sama */
KVC.terapPilih = function (pilK, P, K) {
  const out = Object.assign({}, pilK || {});
  // pesanan lain yang tadinya memakai baris koran ini dilepas dulu, supaya tidak berebut
  const ids = new Set(K.map((k) => k.id)); Object.keys(out).forEach((x) => { const v = out[x], L = Array.isArray(v) ? v : [v]; if (L.some((y) => ids.has(y))) delete out[x]; });
  if (P.length === 1) out[P[0].id] = K.length === 1 ? K[0].id : K.map((k) => k.id); else P.forEach((r) => { out[r.id] = K[0].id; });
  return out;
};
/* lepas pilihan sendiri: seluruh kelompok yang berbagi baris koran ikut dilepas */
KVC.lepasPilih = function (pilK, id) {
  const out = Object.assign({}, pilK || {}), v = out[id]; if (v == null) return out; const L = new Set(Array.isArray(v) ? v : [v]);
  Object.keys(out).forEach((x) => { const w = out[x]; if ((Array.isArray(w) ? w : [w]).some((y) => L.has(y))) delete out[x]; });
  return out;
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
  // dibayar bersamaan & belum dipecah: merchant hanya diganti bila semua pesanannya dari toko yang sama
  const m = KVC.merchBaru(t, o.gabung && !o.gabung.terpecah ? Object.assign({}, r, { merch: o.gabung.merch }) : r); if (m) U.merch = m;
  return U;
};

/* ---------- rencana tulis: hanya R.ubah pada Transaksi (Id tetap) ----------
   pil[id] = Anggaran Id pilihan (kosong = subjek tidak diganti) · aksi[id] = 'lewati' */
/* yang berubah untuk satu baris Pelengkap (pesanan di beberapa baris koran: gabungan semua bagiannya) */
KVC.ubahO = (D, o, angId) => (o.subs ? Object.assign({}, ...o.subs.map((s) => KVC.ubah(D, s, angId))) : KVC.ubah(D, o, angId));
/* keterangan untuk beberapa pesanan dalam satu transaksi: tiap pesanan dipendekkan supaya semuanya muat (≤ 300) */
KVC.ketGabung = (L) => { const w = Math.max(40, Math.floor(290 / L.length) - 3); return L.map((r) => (r.ket.length > w ? r.ket.slice(0, w - 1) + '…' : r.ket)).join(' · '); };
KVC.rencana = function (D, M, pil, aksi) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, gagal = []; let n = 0, nPindah = 0, nDobel = 0, nPecah = 0; pil = pil || {}; aksi = aksi || {};
  const hapusDobel = (o) => { if (o.dobel && !R.hapusBaris.some((h) => h.row === o.dobel._r)) { R.hapusBaris.push({ sheet: 'Transaksi', row: o.dobel._r, alasan: 'sudah tercatat di ' + o.dobel.akun }); nDobel++; } };
  const gab = (r) => { R.ubah.push(...r.ubah); R.hapusBaris.push(...r.hapusBaris.filter((h) => !R.hapusBaris.some((z) => z.row === h.row))); R.tambah.push(...r.tambah.filter((x) => x.sheet !== 'Anggaran')); };
  // satu transaksi dilengkapi dari satu pesanan (o.r); kembali true bila ada yang ditulis
  const satu = (o, angId) => {
    const U = KVC.ubah(D, o, angId), t = o.t; if (!Object.keys(U).length) return false;
    if (o.dariPindah) { if (!U.subj) return false;   // tanpa kategori tidak diubah
      gab(KVT.rencanaUbah(D, t, { v: 'A:' + U.subj.id, merch: U.merch || t.merch, ket: U.ket || t.ket, pinj: '', tgl: t.tgl, akun: t.akun, jml: t.jml, biaya: 0, bagian: null }).R); hapusDobel(o); return true; }
    const set = (kolom, lama, baru) => { if (String(lama == null ? '' : lama) !== String(baru == null ? '' : baru)) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom, lama, baru, alasan: 'pelengkap ' + o.r.sumber }); };
    if (U.subj) { const a = U.subj; set('Anggaran Id', t.angId, a.id); set('Kategori', t.kat, a.kat || ''); set('Subkategori', t.sub, a.sub || ''); set('Subjek', t.subj, a.subj || ''); set('Objek', t.obj, a.obj || ''); set('Kelompok', t.kel, a.kel || ''); }
    if (U.ket) set('Keterangan', t.ket, U.ket);
    if (U.merch) { const m = D.merch.find((z) => MZ.norm(z.nama) === MZ.norm(U.merch)); set('Merchant', t.merch, U.merch); set('Merchant Id', t.merchId, (m || {}).id || ''); }
    return true;
  };
  const sudahG = new Set();
  M.forEach((o) => {
    if (o.st !== 'cocok' || aksi[o.r.id] === 'lewati') return;
    // dibayar bersamaan, transaksinya belum dipecah: diproses sekali per kelompok
    if (o.gabung && !o.gabung.terpecah) { if (sudahG.has(o.k.id)) return; sudahG.add(o.k.id);
      const G = M.filter((x) => x.gabung && x.k === o.k), t = o.t;
      if (G.length !== o.gabung.n || G.some((x) => x.st !== 'cocok' || aksi[x.r.id] === 'lewati')) return;   // satu kelompok bergerak bersama
      const ang = G.map((x) => pil[x.r.id] || (!x.dariPindah && !KVC.isDr(D, t.angId) ? t.angId : '')); if (ang.some((a) => !a || !D.angBy[a])) return;
      const rs = G.map((x) => x.r), mL = [...new Set(rs.map((r) => KVC.label(r.merch)).filter(Boolean))];
      try {
        if (new Set(ang).size === 1) {   // satu kategori: satu transaksi, keterangan semua pesanan
          const semu = Object.assign({}, o, { r: Object.assign({}, o.r, { ket: KVC.ketGabung(rs), merch: mL.length === 1 ? mL[0] : '' }) });
          const R0 = R.ubah.length + R.hapusBaris.length; if (!satu(semu, ang[0]) && R.ubah.length + R.hapusBaris.length === R0) return; G.forEach(hapusDobel);
        } else {   // beda kategori: transaksinya dipecah per pesanan (jumlah, kategori, merchant, keterangan sendiri)
          const R1 = { ubah: [], tambah: [], hapusBaris: [] }; KVL.pecahDari(D, R1, [t], G.map((x, i) => ({ angId: ang[i], jml: x.r.sen, merch: KVC.label(x.r.merch), ket: KVC.ketBaru(x.r) })), { alasan: 'pelengkap: dibayar bersamaan' });
          gab(R1); G.forEach(hapusDobel); nPecah++;
        }
        n += G.length; if (o.dariPindah) nPindah += G.length;
      } catch (e) { gagal.push(MZ.tglLabel(t.tgl) + ' ' + t.akun + ': ' + e.message); }
      return; }
    const S = o.subs || [o]; let ada = false; S.forEach((s) => { if (satu(s, pil[o.r.id])) ada = true; });
    if (ada) { n++; if (o.dariPindah) nPindah++; }
  });
  const dh = new Set(R.hapusBaris.map((h) => h.row)); R.ubah = R.ubah.filter((u) => !dh.has(u.row));
  return { R, n, nPindah, nDobel, nPecah, gagal };
};
/* koran yang belum dikategorikan: kategori, keterangan, dan merchant langsung dari pelengkap (dipakai saat membuka Kategorikan). L = baris review */
KVC.isiReview = function (D, L, M, U, K) {
  const by = {}, sudah = new Set(); let n = 0; L.forEach((x) => { by[x.kvId] = x; });
  M.forEach((o) => { if (o.st !== 'belum-trx' || sudah.has(o.k.id)) return; const x = by[o.k.id], u = x && U[x.n]; if (!u || x.ada || (u.jenis === 'Pindah' && u.tier === 'pindah' && !u.sementara) || u.jenis === 'tautkan') return;
    // beberapa pesanan dibayar bersamaan dengan baris koran ini: satu kategori bila tebakannya sama; kalau beda, dipilih di sini dan Pelengkap memecahnya sesudah disimpan
    const G = o.gabung ? M.filter((z) => z.gabung && z.k === o.k) : [o]; sudah.add(o.k.id);
    const tb = G.map((z) => KVC.tebak(D, z.r)), satuK = new Set(tb).size === 1, rs = G.map((z) => z.r), mL = [...new Set(rs.map((r) => KVC.label(r.merch)).filter(Boolean))];
    const a = (satuK ? tb[0] : '') || (G.length === 1 && u.jenis !== 'Pindah' && u.tier !== 'ragu' && !KVC.UMUM_M.test(u.merch || '') ? u.angId : '') || '', merch = (mL.length === 1 ? mL[0] : '') || u.merch || '', m = D.merch.find((z) => MZ.norm(z.nama) === MZ.norm(merch)) || {};
    const ket = G.length > 1 ? KVC.ketGabung(rs) : KVC.ketBaru(o.r);
    U[x.n] = { tier: a ? 'pelengkap' : 'ragu', jenis: x.pos, angId: a, merch, merchId: m.id || '', ket, why: o.r.sumber + (G.length > 1 ? ' · ' + G.length + ' pesanan dibayar bersamaan' : '') + ': ' + ket + (o.lemah ? ' (catatan bank tidak menyebut Gojek — cek)' : '') + (a ? '' : G.length > 1 ? ' — kategorinya beda; pilih satu di sini, atau pecah transaksinya' : ' — pilih kategorinya') };
    if (a) K[x.n] = Object.assign({}, U[x.n]); else delete K[x.n]; n++; });
  return n;
};
/* ringkasan status untuk pill */
KVC.hitung = function (D, M, pil, aksi) {
  const c = { siap: 0, lengkap: 0, lewati: 0, 'belum-trx': 0, tak: 0, peta: 0, abaikan: 0, lain: 0 };
  M.forEach((o) => { if (o.st === 'cocok') { if ((aksi || {})[o.r.id] === 'lewati') c.lewati++; else if (o.dariPindah && !(pil || {})[o.r.id]) c.lain++; else if (Object.keys(KVC.ubahO(D, o, (pil || {})[o.r.id])).length) c.siap++; else c.lengkap++; }
    else if (o.st === 'catat') c.lengkap++; else if (c[o.st] != null) c[o.st]++; else c.lain++; });
  return c;
};

if (typeof module !== 'undefined') module.exports = KVC;
