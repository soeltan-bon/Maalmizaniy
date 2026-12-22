/* ===== KVK · kategori baru (23 Des) — peta subjek lama → subjek baru, HANYA pratinjau (uji) =====
   Daftar dari pengguna: Kategori › Subjek, satu jenis pengeluaran = satu tempat; konteks (anak, perjalanan) = tag & keterangan.
   KVK.BARU: [arah, kategori, subjek, kata pengenal]. Usulan = kata terpanjang yang cocok di Subjek + Objek lama; kalau tidak ada,
   dicoba dengan Kategori & Subkategori-nya ("cek"). Pilihan pengguna P = { ang: { id: kunci | '*' }, merch: { 'id|merchant': kunci }, tag: { id: 0 } }
   ('*' = dibagi per merchant). Tidak ada fungsi di sini yang menulis ke sheet. */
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
  ['Keluar', 'Transportasi', 'Pajak · Dokumen · Asuransi', /\bstnk\b|\bsim\b|(pajak|asuransi) (mobil|motor|kendaraan)/i],
  ['Keluar', 'Transportasi', 'BBM · Charging', /\bbbm\b|bensin|charging|spklu|pertamax|pertalite/i],
  ['Keluar', 'Transportasi', 'Servis · Perawatan', /servis|service|bengkel|\boli\b|\bban\b|cuci (mobil|motor)|perawatan (mobil|motor|kendaraan)/i],
  ['Keluar', 'Transportasi', 'Tol · Parkir', /\btol\b|parkir|e-?toll/i],
  ['Keluar', 'Transportasi', 'Taksi · Transum', /taksi|taxi|ojek|ojol|gojek|goride|gocar|\bgrab\b|transum|transportasi (umum|online)|\bkrl\b|\bmrt\b|shuttle|angkot|transjakarta/i],
  ['Keluar', 'Perjalanan', 'Tiket', /tiket|pesawat|kereta/i],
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
  ['Keluar', 'Keuangan', 'Biaya Bank', /biaya (admin|bank|transfer|kredit)|\badmin\b|bunga( & biaya( kredit)?)?|materai|\bdenda\b/i],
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
  P = Object.assign({ ang: {}, merch: {}, tag: {} }, P); const TX = {}, H = {}, TG = {}, ym1 = MZ.ymAdd(KV.ymAng(kini || MZ.hariIni()), -1), ym3 = [ym1, MZ.ymAdd(ym1, -1), MZ.ymAdd(ym1, -2)];
  KVK.BARU.forEach((b) => { H[b.k] = Object.assign({ n: 0, jml: 0, r3: 0, dari: [] }, b); });
  D.trx.forEach((t) => { if (!t.pindah) (TX[t.angId] = TX[t.angId] || []).push(t); });
  const jum = (L) => L.reduce((s, t) => s + t.jml, 0), masuk = (k, L, nm) => { const h = H[k]; if (!h) return; h.n += L.length; h.jml += jum(L); h.r3 += L.filter((t) => ym3.includes(t.bln)).reduce((s, t) => s + t.bersih, 0) / 3; if (!h.dari.includes(nm)) h.dari.push(nm); };
  const L = D.ang.filter((a) => !a._baru && !MZ.isPindahKat(a.kat) && a.kat !== KVC.DR.kat).map((a) => {
    const T = TX[a.id] || [], nama = [a.kat, a.sub, a.subj, a.obj].filter(Boolean).join(' › '), p = P.ang[a.id], u = KVK.usul(a), sah = p === '*' || (p && H[p] && H[p].pos === a.pos), k = sah ? p : u.k, o = { a, nama, T, n: T.length, jml: jum(T), k, asal: sah ? 'pilih' : u.k ? (u.cek ? 'cek' : 'usul') : '', tag: KVK.tagObj(a.obj), pakaiTag: false, M: null, belum: 0 };
    if (k === '*') { const G = {}; T.forEach((t) => { const m = (t.merch || '').trim(); (G[m] = G[m] || []).push(t); });
      o.M = Object.keys(G).map((m) => { const km = P.merch[a.id + '|' + m], ok = km && H[km] && H[km].pos === a.pos, us = ok ? km : KVK.tebak(a.pos, m) || u.k; return { m, n: G[m].length, jml: jum(G[m]), T: G[m], k: us, asal: ok ? 'pilih' : us ? 'usul' : '' }; }).sort((x, y) => y.n - x.n || x.m.localeCompare(y.m, 'id'));
      o.M.forEach((x) => { if (x.k) masuk(x.k, x.T, nama); else o.belum += x.n; }); }
    else if (k) masuk(k, T, nama); else o.belum = T.length;
    if (o.tag) { o.pakaiTag = P.tag[a.id] != null ? !!P.tag[a.id] : !(H[k] && MZ.norm(H[k].subj).split(' · ').includes(MZ.norm(a.obj))); if (o.pakaiTag) { const g = TG[o.tag] = TG[o.tag] || { v: o.tag, n: 0, jml: 0 }; g.n += T.length; g.jml += o.jml; } }
    o.perlu = !k || o.belum > 0; return o; });
  const urut = (o) => (o.perlu ? 0 : o.asal === 'cek' ? 1 : 2); L.sort((x, y) => urut(x) - urut(y) || y.n - x.n || x.nama.localeCompare(y.nama, 'id'));
  const nT = L.reduce((s, o) => s + o.n, 0), belum = L.reduce((s, o) => s + o.belum, 0);
  return { L, H: KVK.BARU.map((b) => H[b.k]), nT, belum, jml: L.reduce((s, o) => s + o.jml, 0), nPerlu: L.filter((o) => o.perlu).length, nCek: L.filter((o) => !o.perlu && o.asal === 'cek').length, nPakai: KVK.BARU.filter((b) => H[b.k].n).length, tag: Object.values(TG).sort((x, y) => y.n - x.n || x.v.localeCompare(y.v)) };
};
