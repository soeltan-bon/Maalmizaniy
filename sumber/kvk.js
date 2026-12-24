/* ===== KVK · kategori baru (23 Des) — peta subjek lama → subjek baru, pratinjau & penerapan (uji) =====
   Daftar dari pengguna: Kategori › Subjek, satu jenis pengeluaran = satu tempat; konteks (anak, perjalanan) = tag & keterangan.
   KVK.BARU: [arah, kategori, subjek, kata pengenal]. Usulan = kata terpanjang yang cocok di Subjek + Objek lama; kalau tidak ada,
   dicoba dengan Kategori & Subkategori-nya ("cek"). Pilihan pengguna P = { ang: { id: kunci | '*' }, merch: { 'id|merchant': kunci }, tag: { id: 0 } }
   ('*' = dibagi per merchant). Fungsi di sini hanya menghitung; yang menulis: A.kkTerap di ui-d.js. */
const KVK = {};   // "Titipan · Talangan" (masuk) = uang orang lain yang dititipkan untuk membayar sesuatu: bayarnya transaksi biasa, tidak menyentuh hutang
KVK.BARU = [
  ['Keluar', 'Belanja', 'Pakaian · Tas · Sepatu', /pakaian|baju|\btas\b|sepatu|sandal|fashion|busana/i],
  ['Keluar', 'Belanja', 'Parfum · Kosmetik · Barber', /parfum|kosmetik|barber|cukur|salon|perawatan (diri|tubuh)|skin ?care|toiletr\w*/i],
  ['Keluar', 'Belanja', 'Buku · Aksesori · Mainan', /buku|aksesori(s|es)?|mainan|alat tulis|\batk\b/i],
  ['Keluar', 'Belanja', 'Film · Game', /film|bioskop|\bgames?\b|hiburan/i],
  ['Keluar', 'Belanja', 'Gawai · Elektronik', /gawai|gadget|elektronik|laptop|komputer|\bhp\b/i],
  ['Keluar', 'Belanja', 'Olahraga · Wahana', /olah ?raga|\bgym\b|wahana|renang|futsal|badminton|rekreasi/i],
  ['Keluar', 'Belanja', 'Kafe · Resto', /kafe|cafe|rest(o|oran)\b|makan( di luar)?|\bkopi\b|kuliner|gofood|grabfood/i],
  ['Keluar', 'Belanja', 'Toko · Minimarket', /mini ?market|jajan|rokok|snack|\btoko\b|warung/i],
  ['Keluar', 'Pendidikan', 'Sekolah · Les', /\bspp\b|sekolah|\bles\b|kursus|ujian|seragam|daftar ulang|uang pangkal/i],
  ['Keluar', 'Pendidikan', 'Uang Saku', /uang (saku|jajan)|\bsaku\b/i],
  ['Keluar', 'Pendidikan', 'Kegiatan', /kegiatan|rihlah|ekskul|study tour|outing/i],
  ['Keluar', 'Transportasi', 'Pajak · Asuransi', /\bstnk\b|\bsim\b|(pajak|asuransi) (mobil|motor|kendaraan)/i],
  ['Keluar', 'Transportasi', 'BBM · Charging', /\bbbm\b|bensin|charging|spklu|pertamax|pertalite/i],
  ['Keluar', 'Transportasi', 'Servis · Perawatan', /servis|service|bengkel|\boli\b|\bban\b|cuci (mobil|motor)|perawatan (mobil|motor|kendaraan)/i],
  ['Keluar', 'Transportasi', 'Tol · Parkir', /\btol\b|parkir|e-?toll/i],
  ['Keluar', 'Transportasi', 'Taksi · Transum', /taksi|taxi|ojek|ojol|gojek|goride|gocar|\bgrab\b|transum|transportasi (umum|online)|\bkrl\b|\bmrt\b|shuttle|angkot|transjakarta/i],
  ['Keluar', 'Perjalanan', 'Tiket · Dokumen', /tiket|pesawat|kereta|paspor|\bvisa\b|dokumen( perjalanan)?/i],
  ['Keluar', 'Perjalanan', 'Penginapan', /hotel|penginapan|villa/i],
  ['Keluar', 'Perjalanan', 'Wisata · Oleh-oleh', /wisata|oleh ?-? ?oleh|liburan/i],
  ['Keluar', 'Utilitas', 'Listrik · Air', /listrik|\bair\b|pdam|\bpln\b/i],
  ['Keluar', 'Utilitas', 'Internet', /internet|wi-?fi|indihome/i],
  ['Keluar', 'Utilitas', 'Digital Langganan · Aplikasi', /langganan( digital)?|aplikasi|streaming|netflix|youtube|spotify|\bcloud\b/i],
  ['Keluar', 'Utilitas', 'Telekomunikasi', /pulsa|telepon|telekomunikasi|paket data|kuota/i],
  ['Keluar', 'Rumah', 'Perabot · Perawatan', /perabot(an)?|furnitur|renovasi|tukang|(perawatan|perlengkapan|peralatan) rumah( tangga)?/i],
  ['Keluar', 'Rumah', 'Iuran Warga · Pajak', /iuran( warga| lingkungan)?|\bpbb\b|\bipl\b|keamanan|sampah/i],
  ['Keluar', 'Rumah', 'Sewa · Asuransi', /\bsewa\b|kontrak(an)?|asuransi rumah/i],
  ['Keluar', 'Rumah', 'Belanja Bulanan', /belanja (harian|bulanan|dapur)|kebutuhan dapur|dapur|sayur|\bgas\b|grocer\w*|sembako|bumbu|galon|\bpasar\b/i],
  ['Keluar', 'Kesehatan', 'Asuransi Kesehatan', /bpjs|asuransi( kesehatan| jiwa)?/i],
  ['Keluar', 'Kesehatan', 'Obat · Apotek · Optik', /\bobat\b|apotek|optik|vitamin|suplemen|kacamata/i],
  ['Keluar', 'Kesehatan', 'Rumah Sakit · Klinik', /rumah sakit|klinik|dokter|rawat (inap|jalan)|laboratorium/i],
  ['Keluar', 'Kesehatan', 'Terapi · Refleksi', /terapi|refleksi|pijat|bekam/i],
  ['Keluar', 'Keuangan', 'Biaya Bank', /biaya (admin|bank|transfer|kredit)|\badmin\b|bunga( & biaya( kredit)?)?|materai|\bdenda\b|annual fee|iuran (tahunan|kartu)( kartu)?|keterlambatan/i],
  ['Keluar', 'Keuangan', 'Pembelian Kendaraan · Rumah', /(beli|pembelian|\bdp\b|uang muka)( (mobil|motor|kendaraan|rumah|unit))?|\bunit\b/i],
  ['Keluar', 'Keuangan', 'Investasi', /((pem)?beli(an)? )?(investasi|obligasi|sukuk|\bsbn\b|\bemas\b|logam mulia|reksa ?dana|saham|deposito)/i],
  ['Keluar', 'Keuangan', 'Cicilan Hutang', /cicilan|\bkpr\b|(bayar )?hutang|cashline/i],
  ['Keluar', 'Keuangan', 'Memberi Pinjaman', /memberi pinjaman|pinjamkan|piutang/i],
  ['Keluar', 'Sosial', 'Donasi Keluarga', /(donasi|kiriman|bantuan) keluarga|orang ?tua|mertua/i],
  ['Keluar', 'Sosial', 'Sedekah · Zakat · THR', /sedekah|zakat|\bthr\b|infa[qk]|donasi|sumbangan|qurban/i],
  ['Keluar', 'Sosial', 'Kado · Hadiah', /kado|hadiah|bingkisan|parsel|hampers/i],
  ['Masuk', 'Pekerjaan', 'Gaji Pokok', /gaji( pokok)?|payroll/i],
  ['Masuk', 'Pekerjaan', 'Benefit · Klaim · Bonus', /bonus|klaim|benefit|reimburs\w*|tunjangan|\bthr\b/i],
  ['Masuk', 'Pribadi', 'Penjualan · Sewa · Investasi', /penjualan|\bjual\b|\bsewa\b|investasi|dividen/i],
  ['Masuk', 'Pribadi', 'Titipan · Talangan', /titipan|talangan/i],
  ['Masuk', 'Pribadi', 'Pembatalan · Sisa Deposit', /batal|pembatalan|refund|deposit|pengembalian/i],
  ['Masuk', 'Pribadi', 'Reward · Bunga · Cashback', /reward|bunga|cashback|promo/i],
  ['Masuk', 'Pribadi', 'Piutang di Bayar', /piutang/i],
  ['Masuk', 'Pribadi', 'Terima Hutang', /terima (pinjaman|hutang)|hutang|pinjaman/i]
].map(([pos, kat, subj, re]) => ({ k: pos + '|' + kat + '|' + subj, pos, kat, subj, re }));
/* nama yang pernah dipakai di peta (pilihan tersimpan di perangkat tetap berlaku) */
KVK.GANTI = { 'Keluar|Transportasi|Pajak · Dokumen · Asuransi': 'Keluar|Transportasi|Pajak · Asuransi', 'Keluar|Perjalanan|Tiket': 'Keluar|Perjalanan|Tiket · Dokumen', 'Keluar|Keuangan|Unit · Pembelian': 'Keluar|Keuangan|Pembelian Kendaraan · Rumah' };
KVK.by = Object.fromEntries(KVK.BARU.map((b) => [b.k, b]));
KVK.tebak = function (pos, teks) {
  let best = null; KVK.BARU.forEach((b) => { if (b.pos !== pos) return; const m = b.re.exec(teks || ''); if (m && (!best || m[0].length > best.n)) best = { k: b.k, n: m[0].length }; }); return best ? best.k : '';
};
KVK.usul = function (a) {
  if (MZ.subjPinjaman(a)) { const pt = MZ.jenisPinjaman(a) === 'Piutang', s = a.pos === 'Keluar' ? (pt ? 'Keuangan|Memberi Pinjaman' : 'Keuangan|Cicilan Hutang') : (pt ? 'Pribadi|Piutang di Bayar' : 'Pribadi|Terima Hutang'); return { k: a.pos + '|' + s, cek: false }; }
  const k = KVK.tebak(a.pos, a.subj) || KVK.tebak(a.pos, a.obj); if (k) return { k, cek: false };
  const l = KVK.tebak(a.pos, [a.kat, a.sub, a.subj].join(' ')); return { k: l, cek: !!l };
};
KVK.tagObj = (s) => KVT.tagL(String(s || '').trim().replace(/\s+/g, '-')).join('-');
KVK.pratinjau = function (D, P, kini) {
  P = Object.assign({ ang: {}, merch: {}, tag: {} }, P); const gt = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, KVK.GANTI[v] || v])); P.ang = gt(P.ang); P.merch = gt(P.merch); P.tag = P.tag || {}; const TX = {}, H = {}, TG = {}, ym1 = MZ.ymAdd(KV.ymAng(kini || MZ.hariIni()), -1), ym3 = [ym1, MZ.ymAdd(ym1, -1), MZ.ymAdd(ym1, -2)];
  KVK.BARU.forEach((b) => { H[b.k] = Object.assign({ n: 0, jml: 0, r3: 0, dari: [] }, b); });
  D.trx.forEach((t) => { if (!t.pindah) (TX[t.angId] = TX[t.angId] || []).push(t); });
  const jum = (L) => L.reduce((s, t) => s + t.jml, 0), masuk = (k, L, nm) => { const h = H[k]; if (!h) return; h.n += L.length; h.jml += jum(L); h.r3 += L.filter((t) => ym3.includes(t.bln)).reduce((s, t) => s + t.bersih, 0) / 3; if (!h.dari.includes(nm)) h.dari.push(nm); };
  const L = D.ang.filter((a) => !a._baru && !KVK.tetap(a)).map((a) => {
    const T = TX[a.id] || [], nama = [a.kat, a.sub, a.subj, a.obj].filter(Boolean).join(' › '), p = P.ang[a.id], u = KVK.usul(a), diri = KVK.baruKah(a), biar = p === '=', sah = !diri && (biar || p === '*' || (p && H[p] && H[p].pos === a.pos)), k = diri ? KVK.kunci(a) : sah ? p : u.k, o = { a, nama, T, n: T.length, jml: jum(T), k, asal: diri ? 'baru' : sah ? 'pilih' : u.k ? (u.cek ? 'cek' : 'usul') : '', tag: KVK.tagObj(a.obj), pakaiTag: false, M: null, belum: 0 };
    if (k === '*') { const G = {}; T.forEach((t) => { const m = (t.merch || '').trim(); (G[m] = G[m] || []).push(t); });
      o.M = Object.keys(G).map((m) => { const km = P.merch[a.id + '|' + m], ok = km && H[km] && H[km].pos === a.pos, us = ok ? km : KVK.tebak(a.pos, m) || u.k; return { m, n: G[m].length, jml: jum(G[m]), T: G[m], k: us, asal: ok ? 'pilih' : us ? 'usul' : '' }; }).sort((x, y) => y.n - x.n || x.m.localeCompare(y.m, 'id'));
      o.M.forEach((x) => { if (x.k) masuk(x.k, x.T, nama); else o.belum += x.n; }); }
    else if (k === '=') { /* dibiarkan apa adanya */ } else if (k) masuk(k, T, nama); else o.belum = T.length;
    if (o.tag && k !== '=') { o.pakaiTag = P.tag[a.id] != null ? !!P.tag[a.id] : !(H[k] && MZ.norm(H[k].subj).split(' · ').includes(MZ.norm(a.obj))); if (o.pakaiTag) { const g = TG[o.tag] = TG[o.tag] || { v: o.tag, n: 0, jml: 0 }; g.n += T.length; g.jml += o.jml; } }
    o.perlu = !k || o.belum > 0; return o; });
  const urut = (o) => (o.perlu ? 0 : o.asal === 'cek' ? 1 : 2); L.sort((x, y) => urut(x) - urut(y) || y.n - x.n || x.nama.localeCompare(y.nama, 'id'));
  const nT = L.reduce((s, o) => s + o.n, 0), belum = L.reduce((s, o) => s + o.belum, 0);
  return { L, H: KVK.BARU.map((b) => H[b.k]), nT, belum, jml: L.reduce((s, o) => s + o.jml, 0), nPerlu: L.filter((o) => o.perlu).length, nCek: L.filter((o) => !o.perlu && o.asal === 'cek').length, nPakai: KVK.BARU.filter((b) => H[b.k].n).length, tag: Object.values(TG).sort((x, y) => y.n - x.n || x.v.localeCompare(y.v)) };
};

/* ---------- penerapan (23 Des) ----------
   Yang tetap: Pindah, "Belum dirinci", dan "Biaya transfer" (dikenali aplikasi dari namanya: memotong saldo, bukan pengeluaran). */
KVK.tetap = (a) => MZ.isPindahKat(a.kat) || a.kat === KVC.DR.kat || /biaya transfer/i.test(a.subj);
KVK.kunci = (a) => [a.pos, a.kat, a.subj].join('|');
KVK.baruKah = (a) => !!KVK.by[KVK.kunci(a)] && !a.sub && !a.obj;   // sudah salah satu dari 47 subjek baru
/* sisa yang belum rapi SESUDAH kategori baru dipakai (mis. pengiriman putus di tengah, atau perangkat lain masih menulis kategori lama) */
KVK.sisa = function (D, P) {
  const M = KVK.pratinjau(D, P), lama = M.L.filter((o) => o.asal !== 'baru' && o.k !== '='), c = {}; let label = 0, hilang = 0;
  D.ang.forEach((a) => { if (KVK.baruKah(a)) c[KVK.kunci(a)] = (c[KVK.kunci(a)] || 0) + 1; });
  D.trx.forEach((t) => { if (t.pindah || !t.angId) return; const a = D.angBy[t.angId]; if (!a) hilang++; else if (KVK.baruKah(a) && (t.kat !== a.kat || t.subj !== a.subj || t.sub || t.obj)) label++; });
  const dobel = Object.values(c).reduce((s, n) => s + n - 1, 0); return { lama, label, hilang, dobel, nLama: lama.reduce((s, o) => s + o.n, 0), n: lama.length + label + hilang + dobel };
};
/* kategori baru sudah dipakai: semua subjek (selain yang tetap) ada di daftar, tanpa Subkategori & Objek */
KVK.siap = function (D) {
  if (D._kvkS != null) return D._kvkS; const L = D.ang.filter((a) => !a._baru && !KVK.tetap(a)), k = L.filter(KVK.baruKah).length;
  // setengah terkirim (47 subjek baru sudah ada, yang lama belum terhapus) juga dihitung "sudah dipakai": yang kurang diselesaikan lewat KVK.sisa
  return (D._kvkS = k >= 40 || (L.length > 0 && k >= L.length * 0.8 && k >= 5));
};
KVK.ang = (D, k) => D.ang.find((a) => KVK.kunci(a) === k && !a.sub && !a.obj) || null;
KVK.tebakAng = (D, pos, teks) => { const k = KVK.siap(D) && KVK.tebak(pos, teks), a = k && KVK.ang(D, k); return a ? a.id : ''; };
KVK.LUAR = ['Pembelian Kendaraan · Rumah', 'Investasi', 'Cicilan Hutang', 'Memberi Pinjaman', 'Titipan · Talangan', 'Piutang di Bayar', 'Terima Hutang'];   // Kelompok "Di luar": tidak ikut biaya hidup bulanan
/* → { P: [{ nama, R }], info } — bagian dikirim berurutan (kvk tidak menggeser baris Transaksi):
   1 Anggaran (ubah nama + baris baru) · 2… Transaksi per KVK.POTONG baris · terakhir Merchant, Tagihan, Penerima, lalu baris Anggaran lama dihapus */
KVK.POTONG = 700;
KVK.rencana = function (D, P0, kini) {
  const M = KVK.pratinjau(D, P0, kini), kv = () => ({ ubah: [], tambah: [], hapusBaris: [] }), RA = kv(), RZ = kv(), T = [], baru = KVA.idBaru(D);
  const ulang = KVK.siap(D);   // melanjutkan / merapikan: subjek & anggaran yang sudah baru dipertahankan
  if (M.nPerlu) throw new Error(M.nPerlu + ' subjek belum dipilih tempatnya.');
  const kol = (t, v, R, x, sheet, al) => { const l = { 'Anggaran Id': x.id2 != null ? x.id2 : x.angId, Kategori: x.kat, Subkategori: x.sub, Subjek: x.subj, Objek: x.obj, Kelompok: x.kel, Tag: x.tag }; Object.keys(v).forEach((c) => { if (String(l[c] || '') !== String(v[c] || '')) R.ubah.push({ sheet, row: t, kolom: c, lama: l[c] || '', baru: v[c], alasan: al }); }); };
  // tujuan tiap subjek lama & tiap transaksinya
  const G = {}, ke = {}, tj = {}, tagA = {};
  M.L.forEach((o) => { if (o.k === '=') return; const h = {}; if (o.k !== '*') { o.T.forEach((t) => { tj[t.id] = o.k; }); ke[o.a.id] = o.k; } else { o.M.forEach((m) => { m.T.forEach((t) => { tj[t.id] = m.k; }); h[m.k] = (h[m.k] || 0) + m.jml; }); if (!o.M.length) { const pm = Object.keys((P0 || {}).merch || {}).filter((x) => x.indexOf(o.a.id + '|') === 0).map((x) => P0.merch[x]), k = pm.map((x) => KVK.GANTI[x] || x).find((x) => KVK.by[x] && KVK.by[x].pos === o.a.pos) || KVK.usul(o.a).k || KVK.BARU.find((b) => b.pos === o.a.pos).k; h[k] = 0; }   // dibagi per merchant, transaksinya sudah pindah semua
    ke[o.a.id] = Object.keys(h).sort((x, y) => h[y] - h[x])[0]; Object.keys(h).forEach((k) => { G[k] = G[k] || []; }); } (G[ke[o.a.id]] = G[ke[o.a.id]] || []).push(o); if (o.pakaiTag) tagA[o.a.id] = o.tag; });
  // transaksi yang subjeknya sudah tidak ada di Anggaran: dari tulisan kategorinya, lalu dari pilihan untuk Id lamanya, lalu tebakan
  let hilang = 0; const PA = (P0 || {}).ang || {}, PM = (P0 || {}).merch || {}, sahK = (k, pos) => { k = KVK.GANTI[k] || k; return KVK.by[k] && KVK.by[k].pos === pos ? k : ''; };
  D.trx.forEach((t) => { if (t.pindah || !t.angId || D.angBy[t.angId] || MZ.isPindahKat(t.kat)) return; const p = PA[t.angId], k = sahK([t.pos, t.kat, t.subj].join('|'), t.pos) || sahK(p === '*' ? PM[t.angId + '|' + (t.merch || '').trim()] : p, t.pos) || KVK.tebak(t.pos, t.subj) || KVK.tebak(t.pos, t.obj); if (k) { tj[t.id] = k; G[k] = G[k] || []; } else hilang++; });
  const N = {}, jumB = (a) => a.bulan.reduce((s, v) => s + (v || 0), 0), kelB = (k) => { const b = KVK.by[k]; if (KVK.LUAR.includes(b.subj)) return 'Di luar'; const d = ulang && G[k].find((o) => o.asal === 'baru'); if (d && d.a.kel) return d.a.kel; const c = {}; G[k].forEach((o) => { const j = MZ.jenisAng(o.a), n = { tagihan: 'Tagihan', tahunan: 'Tahunan', diluar: 'Di luar' }[j] || 'Biasa'; c[n] = (c[n] || 0) + jumB(o.a) + 1; }); return Object.keys(c).sort((x, y) => c[y] - c[x])[0] || 'Biasa'; };
  Object.keys(G).forEach((k) => { const b = KVK.by[k], L = G[k].slice().sort((x, y) => (ulang ? (y.asal === 'baru') - (x.asal === 'baru') : 0) || y.n - x.n || x.a._r - y.a._r), i = L.find((o) => o.k !== '*'), kel = kelB(k), v = { Kategori: b.kat, Subkategori: '', Subjek: b.subj, Objek: '', Kelompok: kel }, bl = MZ.MON.map((m, j) => { const S = L.map((o) => o.a.bulan[j]).filter((x) => x != null); return !S.length ? null : ulang && i && i.asal === 'baru' ? (i.a.bulan[j] != null ? i.a.bulan[j] : null) : S.reduce((s, x) => s + x, 0); });
    if (i) { N[k] = { id: i.a.id, kel }; kol(i.a._r, v, RA, i.a, 'Anggaran', 'kategori baru'); bl.forEach((x, j) => KVA.sel(RA, i.a, j, x)); }
    else { const id = baru(), w = Object.assign({ 'Anggaran Id': id, Pos: b.pos }, v); MZ.MON.forEach((m, j) => { w[m] = bl[j] == null ? '' : bl[j] / 100; }); RA.tambah.push({ sheet: 'Anggaran', alasan: 'kategori baru', values: w }); N[k] = { id, kel }; } });
  const dipakai = new Set(Object.values(N).map((x) => x.id)); M.L.forEach((o) => { if (o.k !== '=' && !dipakai.has(o.a.id)) RZ.hapusBaris.push({ sheet: 'Anggaran', row: o.a._r, alasan: 'digabung ke kategori baru' }); });
  // subjek baru yang belum punya isi tetap dibuat, supaya muncul di pilihan
  if (!ulang) KVK.BARU.forEach((b) => { if (N[b.k]) return; const id = baru(), w = { 'Anggaran Id': id, Pos: b.pos, Kategori: b.kat, Subkategori: '', Subjek: b.subj, Objek: '', Kelompok: KVK.LUAR.includes(b.subj) ? 'Di luar' : 'Biasa' }; MZ.MON.forEach((m) => { w[m] = ''; }); RA.tambah.push({ sheet: 'Anggaran', alasan: 'kategori baru', values: w }); });
  // anggaran per kategori (baris Pos): ikut kategori baru yang menampung nominal terbanyak; dijumlahkan bila bertemu
  const PG = {}; D.pos.filter((p) => !MZ.isPindahKat(p.kat) && p.kat !== KVC.DR.kat).forEach((p) => { const h = {}, baruK = KVK.BARU.some((b) => b.pos === p.pos && b.kat === p.kat); if (ulang && baruK) { (PG[p.pos + '|' + p.kat] = PG[p.pos + '|' + p.kat] || []).unshift(p); return; } M.L.filter((o) => o.k !== '=' && o.a.pos === p.pos && o.a.kat === p.kat).forEach((o) => { const kt = KVK.by[ke[o.a.id]].kat; h[kt] = (h[kt] || 0) + o.jml + 1; }); const tb = KVK.tebak(p.pos, p.kat), kt = Object.keys(h).sort((x, y) => h[y] - h[x])[0] || (baruK ? p.kat : tb ? KVK.by[tb].kat : ''); if (kt) (PG[p.pos + '|' + kt] = PG[p.pos + '|' + kt] || []).push(p); else if (!M.L.some((o) => o.k === '=' && o.a.pos === p.pos && o.a.kat === p.kat) && !p.bulan.some((x) => x)) RZ.hapusBaris.push({ sheet: 'Anggaran', row: p._r, alasan: 'kategori lama tanpa subjek' }); });
  Object.keys(PG).forEach((k) => { const L = PG[k], a = L[0], kt = k.split('|')[1]; if (a.kat !== kt) RA.ubah.push({ sheet: 'Anggaran', row: a._r, kolom: 'Kategori', lama: a.kat, baru: kt, alasan: 'kategori baru' }); MZ.MON.forEach((m, j) => { const S = L.map((p) => p.bulan[j]).filter((x) => x != null); KVA.sel(RA, a, j, !S.length ? null : ulang && a.kat === kt ? a.bulan[j] : S.reduce((s, x) => s + x, 0)); }); L.slice(1).forEach((p) => RZ.hapusBaris.push({ sheet: 'Anggaran', row: p._r, alasan: 'anggaran kategori digabung' })); });
  // transaksi: hanya kolom kategori & Tag
  let nT = 0; D.trx.forEach((t) => { const k = tj[t.id]; if (!k || t.pindah) return; const b = KVK.by[k], v = { 'Anggaran Id': N[k].id, Kategori: b.kat, Subkategori: '', Subjek: b.subj, Objek: '', Kelompok: N[k].kel }; const tl = ulang && !tagA[t.angId] && t.obj && !((P0 || {}).tag && P0.tag[t.angId] === 0) && !MZ.norm(b.subj).split(' · ').includes(MZ.norm(t.obj)) ? KVK.tagObj(t.obj) : tagA[t.angId]; if (tl) v.Tag = KVT.gabungTag(t.tag, tl); const R = kv(); kol(t._r, v, R, t, 'Transaksi', 'kategori baru'); if (R.ubah.length) { T.push(R.ubah); nT++; } });
  // aturan merchant, paket tagihan, aturan penerima
  const nm = (k) => { const b = KVK.by[k]; return { Kategori: b.kat, Subkategori: '', Subjek: b.subj, Objek: '' }; };
  D.merch.forEach((m) => { if (!ke[m.angId]) return; const o = M.L.find((x) => x.a.id === m.angId), mm = o.M && o.M.find((x) => MZ.norm(x.m) === MZ.norm(m.nama)), pm = o.M && Object.keys((P0 || {}).merch || {}).find((x) => MZ.norm(x) === MZ.norm(m.angId + '|' + m.nama)), kp = pm && (KVK.GANTI[P0.merch[pm]] || P0.merch[pm]), k = (mm && mm.k) || (KVK.by[kp] && N[kp] ? kp : '') || ke[m.angId], v = nm(k), l = { Kategori: m.kat, Subkategori: m.sub, Subjek: m.subj, Objek: m.obj }; if (m.angId !== N[k].id) RZ.ubah.push({ sheet: 'Merchant', row: m._r, kolom: 'Anggaran Id', lama: m.angId, baru: N[k].id, alasan: 'kategori baru' }); Object.keys(v).forEach((c) => { if (l[c] && l[c] !== v[c]) RZ.ubah.push({ sheet: 'Merchant', row: m._r, kolom: c, lama: l[c], baru: v[c], alasan: 'kategori baru' }); }); });
  const satukan = (sheet, L) => { const G2 = {}; L.forEach((c) => { const k = ke[c.angId]; if (k) (G2[N[k].id] = G2[N[k].id] || []).push(c); }); Object.keys(G2).forEach((id) => { const [a, ...s] = G2[id], j = G2[id].reduce((x, c) => x + (c.jml || 0), 0); if (a.angId !== id) RZ.ubah.push({ sheet, row: a._r, kolom: 'Anggaran Id', lama: a.angId, baru: id, alasan: 'kategori baru' }); if (s.length && j !== (a.jml || 0)) RZ.ubah.push({ sheet, row: a._r, kolom: 'Jumlah', lama: (a.jml || 0) / 100, baru: j / 100, alasan: 'digabung' }); s.forEach((c) => RZ.hapusBaris.push({ sheet, row: c._r, alasan: 'digabung ke kategori baru' })); }); return Object.keys(G2).length; };
  satukan('Tagihan', D.paket.flatMap((p) => p.komp));
  KVL.penerima(D).forEach((p) => { if (!p.komp.length) return; const n = satukan('Penerima', p.komp); if (p.aturan === 'paket' && n === 1 && p.komp.length > 1) p.rows.filter((r) => !RZ.hapusBaris.some((h) => h.sheet === 'Penerima' && h.row === r._r)).forEach((r) => RZ.ubah.push({ sheet: 'Penerima', row: r._r, kolom: 'Aturan', lama: 'paket', baru: 'kategori', alasan: 'paketnya jadi satu subjek' })); });
  const out = [{ nama: 'Anggaran', R: RA }]; for (let i = 0; i < T.length; i += KVK.POTONG) out.push({ nama: 'Transaksi', R: { ubah: T.slice(i, i + KVK.POTONG).flat(), tambah: [], hapusBaris: [] } }); out.push({ nama: 'Aturan & tagihan', R: RZ });
  const PP = out.filter((p) => p.R.ubah.length || p.R.tambah.length || p.R.hapusBaris.length); if (ulang && !PP.length) throw new Error('Kategori baru sudah dipakai dan sudah rapi.');
  return { P: PP, info: { ulang, hilang, nA: RZ.hapusBaris.filter((x) => x.sheet === 'Anggaran').length, nT, n0: M.L.length, n1: KVK.BARU.length, tag: M.tag.length, merch: new Set(RZ.ubah.filter((u) => u.sheet === 'Merchant').map((u) => u.row)).size } };
};
/* pemeriksaan sebelum ditulis: selain kategori, kelompok & tag, tidak ada yang boleh berubah. → [] bila benar, atau daftar masalah */
KVK.periksa = function (D0, D1, ulang) {
  const e = [], by = Object.fromEntries(D1.trx.map((t) => [t.id, t])), F = ['tgl', 'rekon', 'bln', 'akun', 'pos', 'jml', 'bersih', 'biaya', 'merch', 'ket', 'cb', 'akunPindah', 'bukti', 'idPindah', 'idPinjaman', 'kvId', 'pindah', 'biayaTf'];
  if (D0.trx.length !== D1.trx.length) e.push('jumlah transaksi ' + D0.trx.length + ' → ' + D1.trx.length);
  let beda = 0, tanpa = 0; D0.trx.forEach((t) => { const x = by[t.id]; if (!x || F.some((f) => String(t[f] == null ? '' : t[f]) !== String(x[f] == null ? '' : x[f]))) beda++; if (D0.angBy[t.angId] && !(x && D1.angBy[x.angId])) tanpa++; });
  if (beda) e.push(beda + ' transaksi berubah di luar kategori'); if (tanpa) e.push(tanpa + ' transaksi kehilangan subjek');
  const tot = (D) => { const r = MZ.realisasi(D), o = {}; Object.keys(r).forEach((id) => { const p = (D.angBy[id] || {}).pos; Object.keys(r[id]).forEach((ym) => { o[p + ym] = (o[p + ym] || 0) + r[id][ym]; }); }); return JSON.stringify(Object.keys(o).filter((k) => o[k]).sort().map((k) => [k, o[k]])); };
  if (!(ulang && D0.trx.some((t) => !t.pindah && t.angId && !D0.angBy[t.angId])) && tot(D0) !== tot(D1)) e.push('total aktual per bulan berubah');
  const ag = (D) => D.ang.concat(D.pos).reduce((s, a) => s + a.bulan.reduce((x, v) => x + (v || 0), 0), 0); if (!ulang && ag(D0) !== ag(D1)) e.push('jumlah anggaran berubah');
  D0.pinj.forEach((p) => { const q = D1.pinj.find((x) => x.id === p.id); if (!q || KVL.hitung(D0, p, '2030-01-01').sisa !== KVL.hitung(D1, q, '2030-01-01').sisa) e.push('sisa pinjaman ' + p.nama + ' berubah'); });
  if (!KVK.siap(D1)) e.push('subjek baru belum lengkap'); return e;
};
