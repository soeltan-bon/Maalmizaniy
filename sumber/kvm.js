/* ===== KVM · struktur "X" (26 Des 2026) — logika murni =====
   Struktur X = sheet Anggaran & Transaksi tanpa kolom Subkategori/Objek, daftar kategori milik sheet Anggaran sendiri, dan kolom turunan di
   Transaksi yang DIISI APLIKASI: Tahun, Nama Pinjaman, Kata Kunci, Sumber, Status. Struktur lama tetap terbaca; yang menentukan hanya baris judulnya.
   - KVM.lengkapi  : satu gerbang sebelum ditulis (tulisSatu): kolom yang dibuang dilewati, kolom turunan ikut diisi, kolom wajib yang hilang = galat
   - KVM.beda      : baris yang kolom turunannya kosong/basi (Periksa data)
   - KVM.banding   : pemeriksaan sebelum ganti spreadsheet */
const KVM = {};
/* Pos "Pindah" (atau "Pindah Keluar"/"Pindah Masuk") di sheet → arah Keluar/Masuk yang dipakai perhitungan. Hanya salinan di memori; sheet tidak diubah.
   Arah dibaca dari Pos, lalu Kategori, lalu Subjek; transaksi: juga dari baris korannya. Baris Anggaran tanpa arah berlaku untuk dua arah (_dua). */
KVM.katPindah = new Set();
KVM.bacaPos = function (raw) {
  KVM.katPindah = new Set(); const V = (raw && raw.values) || {}, dua = {}, posS = {}, out = {}, re = /^pindah/i, hd = (n) => (V[n] && V[n][0] ? V[n][0].map((x) => String(x == null ? '' : x).trim()) : []), st = (r, i) => (i < 0 || r[i] == null ? '' : String(r[i]).trim());
  const arah = (L) => { for (const s of L) { if (/masuk/i.test(s)) return 'Masuk'; if (/keluar/i.test(s)) return 'Keluar'; } return ''; };
  const A = hd('Anggaran'), ap = A.indexOf('Pos'), ak = A.indexOf('Kategori'), as = A.indexOf('Subjek'), ai = A.indexOf('Anggaran Id');
  if (ap >= 0 && V.Anggaran.some((r, i) => i && re.test(st(r, ap)))) out.Anggaran = V.Anggaran.map((r, i) => { const p = st(r, ap); if (!i || !re.test(p)) return r; if (st(r, ak)) KVM.katPindah.add(MZ.norm(st(r, ak))); const a = arah([p, st(r, ak), st(r, as)]), b = r.slice(); b[ap] = a || 'Keluar'; if (!a) dua[st(r, ai)] = 1; posS[st(r, ai)] = p; return b; });
  const T = hd('Transaksi'), tp = T.indexOf('Pos'), tk = T.indexOf('Kategori'), ts = T.indexOf('Subjek'), tv = T.indexOf('Konversi Item Id');
  if (tp >= 0 && V.Transaksi.some((r, i) => i && re.test(st(r, tp)))) { const K = hd('Konversi'), ki = K.indexOf('Konversi Item Id'), kr = K.indexOf('Kredit'), kv = {}; if (ki >= 0) V.Konversi.slice(1).forEach((r) => { kv[st(r, ki)] = MZ.sen(r[kr]) > 0 ? 'Masuk' : 'Keluar'; });
    out.Transaksi = V.Transaksi.map((r, i) => { const p = st(r, tp); if (!i || !re.test(p)) return r; const b = r.slice(); b[tp] = kv[st(r, tv)] || arah([p, st(r, tk), st(r, ts)]) || 'Keluar'; return b; }); }
  return { posT: KVM._pos(V, out, 'Transaksi'), posA: KVM._pos(V, out, 'Anggaran'), raw: Object.keys(out).length ? Object.assign({}, raw, { values: Object.assign({}, V, out) }) : raw, dua, posS };
};
/* Pos asli di sheet untuk baris Transaksi yang salinannya diganti arah (nomor baris → isi sel) */
KVM._pos = function (V, out, n0) { if (!out[n0]) return null; const i = V[n0][0].map((x) => String(x == null ? '' : x).trim()).indexOf('Pos'), o = {}; V[n0].forEach((r, n) => { if (n && out[n0][n] !== r) o[n + 1] = String(r[i]).trim(); }); return o; };
KVM.BUANG = ['Subkategori', 'Objek'];
KVM.TURUNAN = ['Tahun', 'Nama Pinjaman', 'Kata Kunci', 'Sumber', 'Status'];
if (typeof MZ !== 'undefined' && MZ.SCHEMA) {
  ['Anggaran', 'Transaksi'].forEach((n) => { const o = MZ.KOLOM_OPSIONAL[n] = MZ.KOLOM_OPSIONAL[n] || []; KVM.BUANG.forEach((h) => { if (!o.includes(h)) o.push(h); }); });
  const b0 = MZ.bangun; MZ.bangun = function (raw) { const P = KVM.bacaPos(raw), D = b0.call(this, P.raw); D._posT = P.posT; D._posA = P.posA; D.ang.forEach((a) => { if (P.posS[a.id]) a.posS = P.posS[a.id]; if (P.dua[a.id]) a._dua = 1; }); D.merch.forEach(KVM.pasangBatas); KVM.pasangKoran(D); if (KVM.x(D)) { D.ang.forEach((a) => { a._x = 1; }); KVM.angPindah(D); } return D; };
}
KVM.x = (D) => { const t = D && D.T && D.T.Anggaran; return !!t && t.col['Anggaran Id'] != null && t.col.Subkategori == null; };

/* ---------- kategori pindah ----------
   Sheet Anggaran tanpa baris pindah (atau kurang salah satunya): disediakan di memori, lalu ditulis ke Anggaran saat pertama kali dipakai (KVM.lengkapi).
   Dulu pindah tersimpan tanpa kategori, lalu tampil kosong lagi. */
KVM.JENIS_PINDAH = [['Bank ke Bank', 'bank'], ['Kartu Kredit', 'kartu'], ['E-Wallet', 'ewallet']];
/* jenis subjek pindah dibaca dari namanya; '' = subjek bebas (berlaku untuk akun apa saja) */
KVM.jenisSubjek = (s) => (/wallet|top ?-?up/i.test(s || '') ? 'ewallet' : /kartu/i.test(s || '') ? 'kartu' : /tunai|\batm\b|cash/i.test(s || '') ? 'tunai' : /bank ke bank|(antar|sesama) ?-?(bank|rekening)/i.test(s || '') ? 'bank' : '');
KVM.ewallet = (a) => /wallet|dompet digital/i.test((a || {}).tipe || '');
KVM.tipe = (a) => (!a ? '' : a.jenis === 'aset' ? 'aset' : KVM.ewallet(a) ? 'ewallet' : a.jenis === 'kartu' ? 'kartu' : /tunai|cash/i.test(a.tipe + ' ' + a.nama) ? 'tunai' : a.jenis === 'tampungan' ? 'tampung' : 'bank');
/* bolehkah subjek jenis j dipakai untuk pindah antara akun x dan y (x boleh belum diketahui) */
KVM.cocokPindah = function (j, x, y) { const L = [KVM.tipe(x), KVM.tipe(y)], a = L.includes('ewallet'); if (L.includes('aset')) return false;
  return j === 'ewallet' ? a : j === 'kartu' ? L.includes('kartu') && !a : j === 'tunai' ? L.includes('tunai') : j === 'bank' ? L.every((t) => t === 'bank' || t === '') : true; };
KVM.barisPindah = (D, pos) => D.ang.filter((a) => (!pos || a.pos === pos || a._dua) && MZ.isPindahKat(a.kat) && a.subj);
/* subjek yang sama di arah sebaliknya (sisi lawan) */
KVM.padanan = (D, a, pos) => (a.pos === pos || a._dua ? a : KVM.barisPindah(D, pos).find((b) => MZ.norm(b.subj) === MZ.norm(a.subj)) || null);
KVM.angPindah = function (D) {
  const no = (x) => +((/^ANG(\d+)$/.exec(String(x || '')) || [])[1] || 0); let n = 0; const P = D.ang.filter((a) => MZ.isPindahKat(a.kat));
  D.ang.concat(D.pos).forEach((a) => { n = Math.max(n, no(a.id)); }); D.trx.forEach((t) => { n = Math.max(n, no(t.angId)); }); D.merch.forEach((m) => { n = Math.max(n, no(m.angId)); }); D.paket.forEach((p) => p.komp.forEach((c) => { n = Math.max(n, no(c.angId)); }));
  ['Keluar', 'Masuk'].forEach((pos) => { const L = P.filter((a) => a.pos === pos || a._dua), c = L[0] || P[0];
    KVM.JENIS_PINDAH.forEach(([subj, j]) => { if (L.some((a) => KVM.jenisSubjek(a.subj) === j)) return;
      const a = { _x: 1, _baru: 1, _dr: 1, _pd: 1, id: 'ANG' + String(++n).padStart(3, '0'), pos, posS: c && /^pindah$/i.test(c.posS || '') ? c.posS : pos, kat: L[0] && !L[0]._dua ? L[0].kat : 'Pindah ' + pos, sub: '', subj, obj: '', kel: c ? c.kel : 'Di luar', bulan: MZ.MON.map(() => null) }; D.ang.push(a); D.angBy[a.id] = a; }); });
};
/* langkah pemilih: Pindah → kategori → subjek → akun lawan yang cocok. Semua subjek pindah di Anggaran ikut tampil, termasuk yang baru ditambah.
   lain = akun yang tidak tercakup subjek mana pun (titipan, talangan), ditaruh di subjek e-Wallet */
KVM.pilihanPindah = function (D, pos, sendiri) {
  const A = D.akun.filter((a) => a.nama !== sendiri && a.aktif !== false && a.jenis !== 'aset'), x = D.akunBy[sendiri], kena = new Set(), u = { bank: 0, kartu: 1, ewallet: 2, tunai: 3 };
  const G = KVM.barisPindah(D, pos).map((a) => { const j = KVM.jenisSubjek(a.subj), L = A.filter((y) => KVM.cocokPindah(j, x, y)); if (j) L.forEach((y) => kena.add(y.nama)); return { id: a.id, kat: a.kat, subj: a.subj, j, akun: L, lain: [] }; });
  const sisa = A.filter((y) => !kena.has(y.nama)), w = G.find((g) => g.j === 'ewallet') || G[0]; if (w) w.lain = sisa.filter((y) => !w.akun.includes(y));
  return G.filter((g) => g.akun.length || g.lain.length).sort((p, q) => (u[p.j] == null ? 9 : u[p.j]) - (u[q.j] == null ? 9 : u[q.j]) || p.subj.localeCompare(q.subj, 'id'));
};
/* subjek yang dipilih pengguna dipasang ke rencana pindah: sisi yang searah memakai a, sisi lawan memakai padanannya. T = baris lama yang ikut jadi sisi pindah ini */
KVM.pakaiSubjek = function (D, R, a, T) {
  if (!a) return R; const dh = new Set(R.hapusBaris.filter((h) => h.sheet === 'Transaksi').map((h) => h.row));
  R.tambah.forEach((t) => { if (t.sheet !== 'Transaksi' || !t.values['Akun Pindah']) return; const b = KVM.padanan(D, a, t.values.Pos); if (b) Object.assign(t.values, KVT.isiAng(b)); });
  (T || []).forEach((t) => { const b = t && !dh.has(t._r) && KVM.padanan(D, a, t.pos); if (!b) return; const V = KVT.isiAng(b), L = R.ubah.filter((u) => u.sheet === 'Transaksi' && u.row === t._r && u.kolom in V); R.ubah = R.ubah.filter((u) => !L.includes(u)); KVT.set(R, t, V, 'subjek pindah'); });
  const pk = new Set(R.tambah.filter((t) => t.sheet === 'Transaksi').map((t) => t.values['Anggaran Id']).concat(R.ubah.filter((u) => u.kolom === 'Anggaran Id').map((u) => u.baru)));
  R.tambah = R.tambah.filter((t) => t.sheet !== 'Anggaran' || pk.has(t.values['Anggaran Id'])); const ada = new Set(R.tambah.filter((t) => t.sheet === 'Anggaran').map((t) => t.values['Anggaran Id']));
  const R2 = KVT.angBaru(D, { ubah: R.ubah, tambah: R.tambah.filter((t) => t.sheet === 'Transaksi'), hapusBaris: [] }); R2.tambah.forEach((t) => { if (t.sheet === 'Anggaran' && !ada.has(t.values['Anggaran Id'])) R.tambah.unshift(t); });
  return R;
};
/* subjek pindah baru: satu baris untuk Pindah Keluar dan satu untuk Pindah Masuk (satu saja bila sheet memakai kategori tanpa arah) */
KVM.rencanaSubjek = function (D, nama) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, subj = String(nama || '').replace(/\s+/g, ' ').trim(), id = KVA.idBaru(D); if (!subj) throw new Error('Isi nama subjeknya.');
  const dua = D.ang.find((a) => a._dua && MZ.isPindahKat(a.kat)); (dua ? ['Keluar'] : ['Keluar', 'Masuk']).forEach((pos) => { const L = KVM.barisPindah(D, pos); if (L.some((a) => !a._pd && MZ.norm(a.subj) === MZ.norm(subj))) return; const c = L[0] || {};
    R.tambah.push({ sheet: 'Anggaran', alasan: 'subjek pindah', values: { 'Anggaran Id': id(), Pos: c.posS || pos, Kategori: c.kat || 'Pindah ' + pos, Subjek: subj, Kelompok: c.kel || 'Di luar' } }); });
  if (!R.tambah.length) throw new Error('Subjek pindah "' + subj + '" sudah ada.'); return R;
};
/* laci Catat › Pindah: pilihan Kategori › Subjek › Dari › Ke. C.pdKat, C.pdId, C.akun, C.akunPindah */
KVM.formPindah = function (D, C) {
  const B = KVM.barisPindah(D), kats = [...new Set(B.map((a) => a.kat))].sort((p, q) => (/masuk/i.test(p) ? 1 : 0) - (/masuk/i.test(q) ? 1 : 0)), kat = kats.includes(C.pdKat) ? C.pdKat : kats[0] || '', subs = B.filter((a) => a.kat === kat), a = subs.find((x) => x.id === C.pdId) || null, j = a ? KVM.jenisSubjek(a.subj) : '';
  const A = D.akun.filter((x) => x.jenis !== 'aset' && x.aktif !== false).sort((x, y) => x.urutan - y.urutan), ke = (x) => A.filter((y) => y !== x && KVM.cocokPindah(j, x, y)), dari = A.filter((x) => ke(x).length);
  return { kats, kat, subs, a, dari, ke: ke(D.akunBy[C.akun] || {}).filter((y) => y.nama !== C.akun) };
};
KVM.sesuaikanPindah = function (D, C, ubah) {
  const F = KVM.formPindah(D, C); C.pdKat = F.kat; if (!F.a) C.pdId = ''; 
  if (F.a && ubah !== 'akunPindah' && !F.dari.some((x) => x.nama === C.akun)) C.akun = (F.dari[0] || {}).nama || C.akun;
  const K = KVM.formPindah(D, C).ke; if (C.akunPindah && !K.some((x) => x.nama === C.akunPindah)) C.akunPindah = ''; if (F.a && !C.akunPindah && K.length === 1) C.akunPindah = K[0].nama;
  if (!C.pdId && C.akun && C.akunPindah) { const pos = /masuk/i.test(F.kat) ? 'Masuk' : 'Keluar', d = D.angBy[KVB.angPindah(D, pos, C.akun, C.akunPindah)]; if (d && F.subs.includes(d)) C.pdId = d.id; }
  return C;
};

/* ---------- akun: pakai koran atau tidak ----------
   Kolom opsional "Pakai Koran" (Ya/Tidak) di sheet Akun. Kosong = menurut tipe: Bank, Kartu Kredit, e-Wallet memakai koran; Tampungan, tunai, Aset tidak.
   Akun yang korannya sudah pernah diimpor selalu memakai koran. */
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Akun.includes('Pakai Koran')) { MZ.SCHEMA.Akun.push('Pakai Koran'); (MZ.KOLOM_OPSIONAL.Akun = MZ.KOLOM_OPSIONAL.Akun || []).push('Pakai Koran'); }
KVM.koranBawaan = (tipe, nama) => ['bank', 'kartu', 'ewallet'].includes(KVM.tipe({ tipe: tipe || '', nama: nama || '', jenis: MZ.tipeAkun(tipe || '') }));
KVM.pasangKoran = function (D) { const t = D.T.Akun, by = {}; t.rows.forEach((r) => { by[r._r] = r; });
  D.akun.forEach((a) => { const v = a._r && by[a._r] ? MZ.str(t, by[a._r], 'Pakai Koran') : ''; a.koranTeks = v; a.koran = !!D.koranAkun[a.nama] || (/^(tidak|false|0|no)$/i.test(v) ? false : /^(ya|true|1|yes)$/i.test(v) ? true : KVM.koranBawaan(a.tipe, a.nama)); }); };
/* keterangan pindah di daftar transaksi: "Pindah Keluar · Top Up e-Wallet". Nama dari Anggaran; subjek "E-Wallet" polos ditulis Top Up bila uangnya menuju e-wallet */
KVM.remarkPindah = function (D, t) {
  const a = D.angBy[t.angId] || D.angBy[KVB.angPindah(D, t.pos, t.akun, t.akunPindah)] || {}, kat = a.kat || t.kat || '', subj = a.subj || t.subj || '', ke = D.akunBy[t.pos === 'Keluar' ? t.akunPindah : t.akun] || {};
  return [/keluar|masuk/i.test(kat) || (kat && !/^pindah/i.test(kat)) ? kat : 'Pindah ' + t.pos, /^e-?wallet$/i.test(subj) && ke.jenis === 'tampungan' ? 'Top Up e-Wallet' : subj].filter(Boolean).join(' · ');
};
/* ---------- kategori dari NAMA merchant ----------
   Riwayat di mesin lama dicari lewat catatan bank, jadi merchant yang sama dengan catatan bank berbeda ditanyakan lagi.
   1) keputusan terdahulu untuk nama merchant itu · 2) nama yang sama dengan salah satu kata subjek · 3) jenis usaha (kamus). 2 & 3 = tier 'tebak': diisi, tapi ditandai untuk dicek. */
KVM.nmKey = (s) => MZ.norm(s).replace(/[^a-z0-9&]+/g, ' ').trim();
KVM.merchSuara = function (D) {
  if (D._kvmM) return D._kvmM; const by = {}; D.trx.forEach((t) => { if (t.pindah || !t.merch || !D.angBy[t.angId] || KVB.LOKAPASAR.test(t.merch) || KVB.LOKAPASAR.test(t.cb || '')) return; const k = KVM.nmKey(t.merch); if (k.length < 3 || /belum dirinci/i.test(t.kat)) return;
    const o = by[t.pos + '|' + k] = by[t.pos + '|' + k] || { k, pos: t.pos, nama: t.merch, merchId: t.merchId, n: {}, tot: 0, akhir: '' }; o.n[t.angId] = (o.n[t.angId] || 0) + 1; o.tot++; if (t.tgl >= o.akhir) { o.akhir = t.tgl; o.nama = t.merch; o.vAkhir = t.angId; } });
  Object.values(by).forEach((o) => { const L = Object.keys(o.n).sort((p, q) => o.n[q] - o.n[p] || (q === o.vAkhir ? 1 : 0) - (p === o.vAkhir ? 1 : 0)); o.angId = L[0]; o.kuat = o.n[L[0]] / o.tot >= 2 / 3; });
  return (D._kvmM = by);
};
/* hasil { angId, nama, merchId, n, tot, kuat } atau null; cb = juga cari nama merchant lama di dalam catatan bank */
KVM.dariMerchant = function (D, nama, pos, cb) {
  const by = KVM.merchSuara(D), o = nama && by[pos + '|' + KVM.nmKey(nama)]; if (o) return Object.assign({}, o, { n: o.n[o.angId] });
  if (!cb) return null; const c = ' ' + KVM.nmKey(cb) + ' ', L = Object.values(by).filter((q) => q.pos === pos && q.k.length >= 5 && !KVM.UMUM_N.test(q.k) && c.includes(' ' + q.k + ' ')).sort((p, q) => q.k.length - p.k.length)[0];
  return L ? Object.assign({}, L, { n: L.n[L.angId] }) : null;
};
KVM.UMUM_N = /^(bank|biaya|transfer|kartu|debit|kredit|payment|pembayaran|jakarta|indonesia|bandung|surabaya|medan|semarang|bekasi|depok|bogor|tangerang|cirebon|makassar|online|store|merchant)$/;
/* jenis usaha → kata yang dicari di nama subjek (urutan = prioritas). Umum, tanpa data pribadi */
KVM.USAHA = [
  [/\b(finance charges?|bea m[ae]terai|biaya adm\w*|admin fee|stamp duty|annual fee|late charge|interest charge)\b/, ['biaya bank', 'admin', 'bank']],
  [/\b(spbu|pertamina|mypertamina|shell|vivo energy|bensin|pertamax)\b/, ['bensin', 'bbm']], [/\b(parkir|parking|tol|toll|jasa ?marga|e ?toll)\b/, ['tol', 'parkir']],
  [/\b(bengkel|auto ?care|auto ?2000|service (mobil|motor)|servis|car ?wash|cuci mobil|shop ?and ?drive|planet ban)\b/, ['servis', 'bengkel']],
  [/\b(taksi|taxi|blue ?bird|mrt|krl|transjakarta|commuter|damri)\b/, ['taksi', 'ojek', 'transport umum', 'angkutan']],
  [/\b(apotek|apotik|kimia farma|guardian|watsons?|century healthcare|k 24|pharmacy|optik|optic)\b/, ['apotek', 'obat', 'optik']],
  [/\b(rs|rsu|rsia|rsud|rumah sakit|hospital|klinik|clinic|siloam|hermina|mayapada|dokter|dental|prodia|laboratorium)\b/, ['dokter', 'rumah sakit', 'rs', 'klinik', 'berobat']],
  [/\b(gramedia|periplus|toko buku|books?)\b/, ['buku']], [/\b(cinema|cinepolis|xxi|cgv|bioskop|netflix|spotify|youtube|disney|steam ?games?|playstation|nintendo|google play)\b/, ['film', 'bioskop', 'streaming', 'langganan', 'game']],
  [/\b(uniqlo|zara|matahari|shoes|sepatu|fashion|batik|busana)\b/, ['pakaian', 'baju', 'sepatu']], [/\b(barber\w*|pangkas|salon|sociolla|kosmetik|parfum|perfume|skincare)\b/, ['barber', 'kosmetik', 'salon', 'parfum']],
  [/\b(hotel|resort|villa|airbnb|agoda)\b/, ['hotel', 'penginapan']], [/\b(garuda indonesia|citilink|lion air|batik air|airasia|airlines?|kai access|kereta api)\b/, ['tiket', 'pesawat', 'kereta']],
  [/\b(pln|listrik)\b/, ['listrik', 'pln']], [/\b(pdam|palyja|aetra)\b/, ['air', 'pdam']], [/\b(indihome|first ?media|biznet|myrepublic|wifi|internet)\b/, ['internet', 'wifi']], [/\b(telkomsel|indosat|smartfren|pulsa|paket data)\b/, ['pulsa', 'telepon', 'internet']],
  [/\b(erafone|ibox|digimap|electronic|elektronik)\b/, ['elektronik', 'gawai']], [/\b(ace hardware|azko|ikea|informa|mitra ?10|krisbow)\b/, ['perabot', 'perlengkapan rumah']], [/\b(zakat|infaq|infak|sedekah|masjid|donasi|baznas|kitabisa)\b/, ['sedekah', 'zakat', 'infaq', 'infak', 'donasi']],
  [/\b(indomaret|indomart|klikindomaret|alfamart|alfamidi|lawson|family ?mart|circle k|super ?indo|hypermart|transmart|carrefour|hero|lotte ?mart|ranch market|farmers market|aeon|\w*mart|minimarket|supermarket|swalayan)\b/, ['minimarket', 'supermarket', 'swalayan', 'spm', 'belanja bulanan']],
  [/\b(resto\w*|restaurant|cafe|kafe|coffee|kopi|sushi|ramen|bakso|bakmi|mie|noodles?|soto|sate|ayam|bebek|pizza|burger|steak|grill|bbq|kitchen|dapur|warung|warteg|kantin|bakery|bread\w*|roti|donuts?|donat|\w*dough\w*|dimsum|seafood|chatime|kfc|mcd|mcdonalds?|starbucks|solaria|hokben|yoshinoya|wingstop|gelato|mixue|eatery|bistro|martabak|nasi|food ?court)\b/, ['kafe', 'resto', 'restoran', 'kantin', 'makan']]
];
KVM.tebakNama = function (D, nama, cb, pos) {
  const A = D._kvmA = D._kvmA || D.ang.filter((a) => !MZ.isPindahKat(a.kat) && a.subj && !/belum dirinci/i.test(a.kat)).map((a) => ({ a, s: ' ' + KVM.nmKey(a.subj) + ' ' })), L = A.filter((o) => o.a.pos === pos), teks = KVM.nmKey(nama + ' ' + IMPOR.bersih(cb || '')), W = new Set(teks.split(' '));
  if (pos === 'Keluar') { const t2 = KVM.nmKey(nama + ' ' + (cb || '')); for (const [re, kata] of KVM.USAHA) { if (!re.test(t2)) continue; for (const k of kata) { const H = L.filter((o) => o.s.includes(' ' + k + ' ')); if (H.length === 1) return { angId: H[0].a.id, kata: (re.exec(t2) || [''])[0] }; if (H.length) break; } } }
  // kata merchant = kata di nama subjek (≥ 5 huruf, hanya ada di satu subjek)
  const n = {}; L.forEach((o) => new Set(o.s.trim().split(' ')).forEach((w) => { if (w.length >= 5 && !KVM.UMUM_N.test(w) && !/^(belanja|bulanan|lainnya|perawatan|pinjaman|bayar|terima|tambahan)$/.test(w)) (n[w] = n[w] || []).push(o.a); }));
  const w = [...W].find((x) => n[x] && n[x].length === 1); return w ? { angId: n[w][0].id, kata: w } : null;
};
/* baris yang masih ragu sesudah semua aturan: nama merchant, lalu tebakan. x.nm = merchant yang sudah tersimpan di baris itu */
KVM.lengkapiUsul = function (D, L, U, pre) {
  L.forEach((x) => { const u = U[x.n]; if (!u || u.tier !== 'ragu' || pre[x.n] || u.jenis === 'Pindah' || u.jenis === 'tautkan' || KVB.LOKAPASAR.test(x.cb) || KVC.TOKO_RE.test(x.cb) || KVC.GOJ_RE.test(x.cb) || KV.TOPUP_GOPAY.test(x.cb) || /nominalnya di luar batas/.test(u.why || '')) { if (u && x.nm && !u.merch) u.merch = x.nm; return; }
    const nm = x.nm || u.merch || '', us = KVM.tebakNama(D, nm, x.cb, x.pos); if (us && !u.angId) { Object.assign(u, { tier: 'tebak', jenis: x.pos, angId: us.angId, merch: nm, merchId: KVT.idMerch(D, nm, us.angId), why: 'tebakan dari "' + us.kata + '"' }); return; }   // jenis usahanya sendiri dulu, baru kebiasaan
    const o = KVM.dariMerchant(D, nm, x.pos, x.cb);
    if (o && (o.kuat || !u.angId)) { const dulu = 'merchant ' + o.nama + ' sebelumnya ' + (D.angBy[o.angId] || {}).subj + ' ' + o.n + (o.n === o.tot ? '×' : ' dari ' + o.tot + '×'); if (o.kuat && o.n === o.tot) Object.assign(u, { tier: 'riwayat', jenis: x.pos, angId: o.angId, merch: x.nm || o.nama, merchId: o.merchId || '', why: dulu }); else Object.assign(u, { angId: o.angId, merch: nm || o.nama, why: dulu + ' — pilih kategorinya' }); return; }
    if (x.nm) u.merch = x.nm; });
};
/* transaksi tersimpan yang kategorinya kosong atau kodenya tidak ada di Anggaran (bukan pindah) */
KVM.tanpaKat = (D, t) => !t.pindah && !D.angBy[t.angId];

/* ---------- kata kunci merchant: angka & batas nominal ----------
   "keluar-ke 461 nama orang-<=20rb" → arah keluar · kata "ke 461 nama orang" · hanya bila nominalnya ≤ Rp20.000. Tanda: <= < >= > = ; angka: 20rb, 20.000, 1,5jt */
KVM.RE_BATAS = /\s*-\s*(<=|>=|<|>|=)\s*(\d[\d.,]*)\s*(rb|ribu|k|jt|juta)?\s*$/i;
KVM.pisahKata = function (kk) {
  const m = KVM.RE_BATAS.exec(String(kk || '')); if (!m) return { kata: MZ.norm(kk), batas: null };
  const s = (m[3] || '').toLowerCase(), kali = /^(rb|ribu|k)$/.test(s) ? 1e3 : s ? 1e6 : 1, n = kali > 1 ? +m[2].replace(',', '.') : +m[2].replace(/[.,]/g, '');
  return { kata: MZ.norm(String(kk).slice(0, m.index)), batas: isFinite(n) && n > 0 ? { op: m[1], sen: Math.round(n * kali * 100) } : null };
};
/* ";" = ATAU: tiap pilihan berdiri sendiri, boleh punya arah & batas nominal sendiri. "+" = DAN: semua bagiannya harus ada di catatan bank, urutan bebas.
   "keluar-ke 461 nama-<=20rb; toko nama + cirebon" → dua aturan untuk merchant yang sama. m.alt hanya ada bila pilihannya lebih dari satu */
KVM.atau = (s) => String(s || '').split(';').map((x) => x.trim()).filter(Boolean);
KVM.dan = (s) => String(s || '').split('+').map((x) => x.trim()).filter(Boolean);
KVM.pasangBatas = function (m) {
  const L = KVM.atau(m.kata), satu = (s) => { const a = /^(keluar|masuk)-(.*)$/.exec(s), o = KVM.pisahKata(a ? a[2] : s); return { kata: o.kata, batas: o.batas || undefined, arah: a ? (a[1] === 'keluar' ? 'Keluar' : 'Masuk') : m.arah }; };
  if (L.length > 1) { m.alt = L.map((s) => Object.assign({}, m, satu(s))); m.batas = (m.alt.find((z) => z.batas) || {}).batas; return; }
  if (L.length === 1 && L[0] !== m.kata) m.kata = L[0]; const o = KVM.pisahKata(m.kata); if (o.batas) { m.kata = o.kata; m.batas = o.batas; }
};
/* semua aturan kata kunci, satu baris per pilihan */
KVM.aturan = (D) => D.merch.flatMap((m) => m.alt || [m]);
KVM.cocokAturan = (m, pos, jml, cb) => !!m.kata && m.kata.length >= 3 && (!m.arah || m.arah === pos) && KVM.dalamBatas(m, jml) && IMPOR.cocokKata(m.kata, cb);
/* merchant dari kata kunci untuk satu baris. t = { cb, pos, jml, angId, pindah }. Beberapa merchant cocok → yang kategorinya sama, lalu kata kunci terpanjang; seri = tidak diisi */
KVM.merchantDari = function (D, t) {
  if (!t.cb || KVB.LOKAPASAR.test(t.cb) || KVC.TOKO_RE.test(t.cb) || KVC.GOJ_RE.test(t.cb)) return null; D._kvmK = D._kvmK || KVM.aturan(D).filter((m) => m.kata && m.nama).map((m) => Object.assign({}, m, { _w: m.kata.split(/[^a-z0-9]+/).filter((w) => w.length > 1) }));
  const c0 = MZ.norm(t.cb), c1 = c0 + ' ' + c0.replace(/[^a-z0-9 ]+/g, ''), ada = (m) => !m._w.length || m._w.some((w) => c1.includes(w));   // saringan murah sebelum pencocokan penuh
  const pd = (m) => { const a = D.angBy[m.angId]; return !!a && MZ.isPindahKat(a.kat); }, L = D._kvmK.filter((m) => ada(m) && (t.pindah ? pd(m) || !m.angId : !pd(m)) && KVM.cocokAturan(m, t.pos, t.jml, t.cb)); if (!L.length) return null;
  const S = L.filter((m) => t.angId && m.angId === t.angId), K = (S.length ? S : L).sort((p, q) => q.kata.length - p.kata.length || (q.batas ? 1 : 0) - (p.batas ? 1 : 0)), n = K.filter((m) => m.kata.length === K[0].kata.length && !!m.batas === !!K[0].batas);
  return new Set(n.map((m) => MZ.norm(m.nama))).size > 1 ? null : K[0];
};
/* nilai Merchant & Merchant Id yang seharusnya ikut kata kunci; {} = sudah sesuai. Merchant yang sudah diisi tidak pernah diganti, hanya kodenya yang dilengkapi */
KVM.isiMerchant = function (D, t) {
  if (t.merch) { if (t.merchId) return {}; const id = KVT.idMerch(D, t.merch, t.angId); return id ? { 'Merchant Id': id } : {}; }
  const m = !t.merchId && !/belum dirinci/i.test(t.kat || '') && KVM.merchantDari(D, t); return m ? { Merchant: m.nama, 'Merchant Id': m.id } : {};
};
KVM.merchKosong = (D) => (D._kvmMK = D._kvmMK || D.trx.filter((t) => t.cb && !KV.terkunci(D, t.akun, t.rekon) && Object.keys(KVM.isiMerchant(D, t)).length));
/* saat menyimpan: transaksi yang ditulis di rencana ini ikut mendapat merchant & kodenya, termasuk dari aturan yang baru dibuat di rencana yang sama */
KVM.tautMerchant = function (raw, R) {
  const D1 = MZ.bangun(MZ.terapkanSheet(raw, R, null)), dh = new Set(R.hapusBaris.filter((h) => h.sheet === 'Transaksi').map((h) => h.row)), by = {}, tb = {}; D1.trx.forEach((t) => { by[t.id] = t; }); R.tambah.forEach((t) => { if (t.sheet === 'Transaksi') tb[t.values.Id] = t; });
  Object.keys(tb).forEach((id) => { if (by[id]) Object.assign(tb[id].values, KVM.isiMerchant(D1, by[id])); });
  const T = MZ.tabel('Transaksi', raw.values.Transaksi, null), row = new Set(R.ubah.filter((u) => u.sheet === 'Transaksi' && !dh.has(u.row)).map((u) => u.row));
  T.rows.forEach((r) => { if (!row.has(r._r)) return; const t = by[MZ.str(T, r, 'Id')]; if (!t || R.ubah.some((u) => u.sheet === 'Transaksi' && u.row === r._r && u.kolom === 'Merchant' && !u.baru)) return; const V = KVM.isiMerchant(D1, t); Object.keys(V).forEach((k) => { R.ubah = R.ubah.filter((u) => !(u.sheet === 'Transaksi' && u.row === r._r && u.kolom === k)); R.ubah.push({ sheet: 'Transaksi', row: r._r, kolom: k, lama: MZ.str(T, r, k), baru: V[k], alasan: 'dari kata kunci' }); }); });
  return R;
};
/* ---------- Pos "Pindah" di sheet ----------
   Saklarnya = sheet Anggaran sendiri: begitu baris pindahnya ber-Pos "Pindah", transaksi pindah juga ditulis "Pindah". Arah tetap harus terbaca:
   dari Kategori/Subjek (Pindah Keluar/Masuk); kalau nama itu tidak memuat arah, arahnya ditulis di Pos. */
KVM.posPakai = (D) => D.ang.some((a) => !a._pd && /^pindah/i.test(a.posS || ''));
KVM.posTulis = (pos, kat, subj) => { for (const s of [kat, subj]) { const m = /masuk|keluar/i.exec(s || ''); if (m) return m[0].toLowerCase() === String(pos).toLowerCase() ? 'Pindah' : 'Pindah ' + pos; } return 'Pindah ' + pos; };
/* semua baris pindah lama → Pos "Pindah", di Anggaran dan Transaksi sekaligus */
KVM.rencanaPos = function (D) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, A = D.T.Anggaran, u = (sheet, row, lama, baru) => { if (lama !== baru) R.ubah.push({ sheet, row, kolom: 'Pos', lama, baru, alasan: 'Pos pindah' }); };
  A.rows.forEach((r) => { const p = MZ.str(A, r, 'Pos'), k = MZ.str(A, r, 'Kategori'), s = MZ.str(A, r, 'Subjek'); if (/^(keluar|masuk)$/i.test(p) && s && MZ.isPindahKat(k) && !(D._posA && D._posA[r._r])) u('Anggaran', r._r, p, KVM.posTulis(p, k, s)); });
  D.trx.forEach((t) => { if (!t.pindah || !/^(Keluar|Masuk)$/.test(t.pos)) return; const n = kvmNilai(D, t)('Pos'); if (/^(keluar|masuk)$/i.test(KVM.posAsli(D, t, n))) u('Transaksi', t._r, t.pos, KVM.posTulis(t.pos, t.kat, t.subj)); }); return R;
};
KVM.posAsli = (D, t, n) => (D._posT && D._posT[t._r]) || n;
KVM.dalamBatas = (m, sen) => { const b = m.batas; if (!b) return true; if (sen == null) return false; return b.op === '<=' ? sen <= b.sen : b.op === '<' ? sen < b.sen : b.op === '>=' ? sen >= b.sen : b.op === '>' ? sen > b.sen : sen === b.sen; };
KVM.kunciKata = (m) => m.kata + (m.batas ? '|' + m.batas.op + m.batas.sen : '');
KVM.cekKata = function (kk) { const L = KVM.atau(kk); L.forEach((s, i) => { KVM.cekSatu(s); const k = KVM.pisahKata(i ? s.replace(/^\s*(keluar|masuk)-/i, '') : s.replace(/^\s*(keluar|masuk)-/i, '')).kata, P = KVM.dan(k); if (!P.length || P.some((p) => p.length < 3)) throw new Error('"' + s + '" terlalu pendek. Tiap kata di antara ; dan + minimal 3 huruf atau angka.'); }); return L.join('; '); };
KVM.cekSatu = function (kk) { const s = String(kk || '').trim(); if (/[<>=]/.test(s) && !KVM.pisahKata(s).batas) throw new Error('Batas nominalnya tidak terbaca. Tulis di ujung, misalnya: nama orang-<=20rb'); if (/[<>=]/.test(KVM.pisahKata(s).kata)) throw new Error('Hanya satu batas nominal per kata kunci.'); return s; };
/* tiap angka di kata kunci wajib ada di catatan bank sebagai angka utuh (≥ 7 digit: cukup ujungnya); kata-katanya dicocokkan seperti biasa */
KVM.cocokAngka = function (k, cb) {
  const c = MZ.norm(cb).split(/[^a-z0-9]+/), w = k.split(/[^a-z0-9]+/).filter((x) => /\d/.test(x)); if (!w.every((x) => c.some((y) => y === x || (/^\d{7,}$/.test(x) && /^\d+$/.test(y) && y.endsWith(x))))) return false;
  const kb = IMPOR.bersih(k).trim(); return !kb || IMPOR.bersih(cb).indexOf(' ' + kb + ' ') >= 0;
};

/* subjek yang dicari aplikasi dari nama bawaan ("Kafe · Resto") → subjek di sheet yang namanya paling mirip ("Kafe · Resto · Kantin").
   Seri = tidak ditebak, kecuali salah satunya di kategori yang sama. */
KVM.cari = function (D, k) {
  const p = KVK.ang(D, k); if (p || !KVM.x(D)) return p; const [pos, kat, subj] = k.split('|'), kata = (s) => String(s || '').split(/\s*·\s*/).map(MZ.norm).filter(Boolean), W = kata(subj);
  const L = D.ang.filter((a) => a.pos === pos && !MZ.isPindahKat(a.kat)).map((a) => { const A = kata(a.subj); return { a, n: W.filter((w) => A.includes(w)).length, s: MZ.norm(a.kat) === MZ.norm(kat) ? 1 : 0 }; }).filter((o) => o.n).sort((x, y) => y.n - x.n || y.s - x.s);
  return L.length && (L.length === 1 || L[0].n > L[1].n || L[0].s > L[1].s) ? L[0].a : null;
};

/* isi kolom turunan satu transaksi. Tahun = tahun bulan anggarannya (28 Des 2026 → Januari 2027 → 2027). undefined = tidak diketahui, dibiarkan */
KVM.turunan = function (D, t) {
  const st = KVT.status(D, t), L = t.merchId ? D.merch.filter((m) => m.id === t.merchId) : [], m = L.find((x) => (x.alt || [x]).some((z) => z.kata && KVM.dalamBatas(z, t.jml) && IMPOR.cocokKata(z.kata, t.cb))) || L[0], p = t.idPinjaman && D.pinj.find((x) => x.id === t.idPinjaman);
  return { Tahun: /^\d{6}$/.test(t.bln) ? +t.bln.slice(0, 4) : '', 'Nama Pinjaman': !t.idPinjaman ? '' : p ? p.nama : undefined, 'Kata Kunci': !t.merchId ? '' : m ? m.kk : undefined,
    Sumber: t.kvId ? 'Koran' : t.akun === KVL.TLG ? 'Talangan' : 'Manual', Status: (KVT.STATUS[st] || [])[1] || '' };
};
KVM.kolom = (D) => { const c = D.T.Transaksi.col; return KVM.TURUNAN.filter((h) => c[h] != null); };
const kvmNilai = (D, t) => { const T = D.T.Transaksi, v = (D._kvmV = D._kvmV || Object.fromEntries(T.rows.map((r) => [r._r, r])))[t._r]; return (h) => (v ? String(MZ.cell(T, v, h)).trim() : ''); };
KVM.beda = function (D) {
  const K = KVM.kolom(D), out = []; if (!K.length) return out;
  D.trx.forEach((t) => { const v = KVM.turunan(D, t), n = kvmNilai(D, t), B = K.filter((h) => v[h] !== undefined && String(v[h]) !== n(h)); if (B.length) out.push({ t, B, v, n }); }); return out;
};
KVM.rencana = (D) => ({ ubah: KVM.beda(D).flatMap(({ t, B, v, n }) => B.map((h) => ({ sheet: 'Transaksi', row: t._r, kolom: h, lama: n(h), baru: v[h], alasan: 'kolom turunan' }))), tambah: [], hapusBaris: [] });

/* R diubah di tempat. raw = keadaan sebelum R */
KVM.lengkapi = function (raw, R) {
  const H = {}, ada = (s, k) => { const h = H[s] = H[s] || new Set((((raw.values || {})[s] || [[]])[0] || []).map((x) => String(x).trim())); return h.has(k); }, isi = (v) => v !== '' && v != null;
  const opsi = (s, k) => ((MZ.KOLOM_OPSIONAL || {})[s] || []).includes(k), hilang = (s, k) => { throw new Error('Kolom "' + k + '" tidak ada di sheet ' + s + '. Tidak ada yang disimpan; tambahkan kolomnya dulu, lalu Sinkron.'); };
  const buang = (s, k) => (s === 'Anggaran' || s === 'Transaksi' || s === 'Merchant') && KVM.BUANG.includes(k) && !ada(s, k);
  R.ubah = R.ubah.filter((u) => { if (ada(u.sheet, u.kolom)) return true; if (buang(u.sheet, u.kolom)) return false; return hilang(u.sheet, u.kolom); });
  R.tambah.forEach((t) => { Object.keys(t.values).forEach((k) => { if (isi(t.values[k]) && !ada(t.sheet, k) && !buang(t.sheet, k) && (MZ.SCHEMA[t.sheet] || []).includes(k) && !opsi(t.sheet, k)) hilang(t.sheet, k); }); });
  // kategori pindah yang baru disediakan di memori: barisnya ikut ditulis saat dipakai
  if (KVM.x({ T: { Anggaran: MZ.tabel('Anggaran', raw.values.Anggaran || [[]], null) } })) { const pk = new Set(R.tambah.map((t) => t.values['Anggaran Id']).concat(R.ubah.filter((u) => u.kolom === 'Anggaran Id').map((u) => u.baru)).filter(Boolean)), sdh = new Set(R.tambah.filter((t) => t.sheet === 'Anggaran').map((t) => t.values['Anggaran Id']));
    if (pk.size) MZ.bangun(raw).ang.filter((a) => a._pd && pk.has(a.id) && !sdh.has(a.id)).forEach((a) => R.tambah.unshift({ sheet: 'Anggaran', alasan: 'kategori pindah', values: { 'Anggaran Id': a.id, Pos: a.posS || a.pos, Kategori: a.kat, Subjek: a.subj, Kelompok: a.kel } })); }
  // Anggaran bertahun semua: baris baru tanpa tahun ikut tahun dasar
  const A = R.tambah.filter((t) => t.sheet === 'Anggaran' && !isi(t.values.Tahun));
  if (A.length && ada('Anggaran', 'Tahun')) { const V = raw.values.Anggaran, i = V[0].map((x) => String(x).trim()).indexOf('Tahun'), L = V.slice(1).filter((r) => isi(r[0])); if (L.length && L.every((r) => isi(r[i]))) A.forEach((t) => { t.values = Object.assign({}, t.values, { Tahun: ATURAN.TAHUN_DASAR }); }); }
  // kolom turunan: transaksi yang ditambah/diubah, dan transaksi milik pinjaman atau merchant yang barisnya diubah
  if (!KVM.TURUNAN.some((h) => ada('Transaksi', h))) return R;
  const barT = new Set(R.ubah.filter((u) => u.sheet === 'Transaksi').map((u) => u.row)), hap = new Set(R.hapusBaris.filter((x) => x.sheet === 'Transaksi').map((x) => x.row)), tb = R.tambah.filter((t) => t.sheet === 'Transaksi');
  const idUbah = (s) => new Set(R.ubah.filter((u) => u.sheet === s).map((u) => String((raw.values[s][u.row - 1] || [])[raw.values[s][0].indexOf(s === 'Merchant' ? 'Merchant Id' : 'Id Pinjaman')] || '').trim()).filter(Boolean)), mU = idUbah('Merchant'), pU = idUbah('Pinjaman');
  if (!barT.size && !tb.length && !mU.size && !pU.size) return KVM.lengkapiPos(raw, R, null);
  const D1 = MZ.bangun(MZ.terapkanSheet(raw, R, null)), T0 = MZ.tabel('Transaksi', raw.values.Transaksi, null), barId = {}, dobel = new Set(); T0.rows.forEach((r) => { const id = MZ.str(T0, r, 'Id'); if (barId[id]) dobel.add(id); barId[id] = r._r; });
  const tbId = {}; tb.forEach((t) => { tbId[t.values.Id] = t; }); const K = KVM.kolom(D1), sudah = new Set(R.ubah.filter((u) => u.sheet === 'Transaksi').map((u) => u.row + '|' + u.kolom));
  D1.trx.forEach((t) => {
    if (!t.id || dobel.has(t.id)) return; const baru = tbId[t.id], row = barId[t.id];
    if (!baru && !(row && !hap.has(row) && (barT.has(row) || mU.has(t.merchId) || pU.has(t.idPinjaman)))) return;
    const v = KVM.turunan(D1, t); if (baru) { baru.values = Object.assign({}, baru.values, Object.fromEntries(K.filter((h) => v[h] !== undefined).map((h) => [h, v[h]]))); return; }
    const n = kvmNilai(D1, t); K.forEach((h) => { if (v[h] === undefined || String(v[h]) === n(h) || sudah.has(row + '|' + h)) return; R.ubah.push({ sheet: 'Transaksi', row, kolom: h, lama: n(h), baru: v[h], alasan: 'kolom turunan' }); });
  });
  return KVM.lengkapiPos(raw, R, D1);
};
/* Pos di baris yang ditulis: "Pindah" bila sheet Anggaran memakainya; baris yang berhenti jadi pindah kembali ke Keluar/Masuk */
KVM.lengkapiPos = function (raw, R, D1) {
  const D0 = MZ.bangun(raw), pk = KVM.posPakai(D0), V = raw.values.Transaksi || [[]], ip = V[0].map((x) => String(x).trim()).indexOf('Pos'); if (ip < 0 || (!pk && !D0._posT)) return R;
  if (pk) R.tambah.forEach((t) => { if (t.sheet === 'Anggaran' && /^(Keluar|Masuk)$/.test(t.values.Pos || '') && t.values.Subjek && MZ.isPindahKat(t.values.Kategori)) t.values = Object.assign({}, t.values, { Pos: KVM.posTulis(t.values.Pos, t.values.Kategori, t.values.Subjek) }); });
  if (!D1) return R; const by = {}, dh = new Set(R.hapusBaris.filter((h) => h.sheet === 'Transaksi').map((h) => h.row)); D1.trx.forEach((t) => { by[t.id] = t; });
  if (pk) R.tambah.forEach((t) => { const z = t.sheet === 'Transaksi' && by[t.values.Id]; if (z && z.pindah && /^(Keluar|Masuk)$/.test(t.values.Pos)) t.values = Object.assign({}, t.values, { Pos: KVM.posTulis(t.values.Pos, z.kat, z.subj) }); });
  const bar = new Set(R.ubah.filter((u) => u.sheet === 'Transaksi' && !dh.has(u.row)).map((u) => u.row));
  D0.trx.forEach((t0) => { if (!bar.has(t0._r)) return; const t = by[t0.id], asli = String((V[t0._r - 1] || [])[ip] || '').trim(), i = R.ubah.findIndex((u) => u.sheet === 'Transaksi' && u.row === t0._r && u.kolom === 'Pos'); if (!t) return;
    if (i >= 0 && /^pindah/i.test(R.ubah[i].baru)) return; const pos = i >= 0 ? R.ubah[i].baru : t0.pos, mau = t.pindah ? (pk || /^pindah/i.test(asli) ? KVM.posTulis(pos, t.kat, t.subj) : pos) : pos;
    if (i >= 0) { if (mau === asli) R.ubah.splice(i, 1); else R.ubah[i] = Object.assign({}, R.ubah[i], { lama: asli, baru: mau }); } else if (mau !== asli) R.ubah.push({ sheet: 'Transaksi', row: t0._r, kolom: 'Pos', lama: asli, baru: mau, alasan: 'Pos pindah' }); });
  return R;
};

/* ---------- ganti spreadsheet: tujuan (B) diperiksa sendiri dan dibandingkan dengan yang sedang dipakai (A, boleh kosong) ----------
   stop = tidak bisa dipakai; awas = bisa, tetapi perlu diketahui */
KVM.banding = function (A, B) {
  const stop = [], awas = [], n = (x) => x.toLocaleString('id-ID');
  Object.keys(B.T).forEach((s) => { if (B.T[s].missing.length) stop.push('Kolom hilang di sheet ' + s + ': ' + B.T[s].missing.join(', ')); });
  if (!B.akun.length) stop.push('Sheet Akun kosong'); if (!B.ang.length) stop.push('Sheet Anggaran kosong');
  const w = (L, t) => { if (L.length) awas.push(n(L.length) + ' ' + t); }, idA = {}, idT = {}; B.ang.concat(B.pos).forEach((a) => { idA[a.id] = (idA[a.id] || 0) + 1; }); B.trx.forEach((t) => { idT[t.id] = (idT[t.id] || 0) + 1; });
  w(B.trx.filter((t) => !t.pindah && t.angId && !B.angBy[t.angId]), 'transaksi memakai kode kategori yang tidak ada di Anggaran');
  w(B.trx.filter((t) => { const a = !t.pindah && B.angBy[t.angId]; return a && (a.kat !== t.kat || a.subj !== t.subj); }), 'transaksi yang nama kategorinya beda dengan Anggaran');
  w(B.merch.filter((m) => m.angId && !B.angBy[m.angId]), 'aturan merchant memakai kode kategori yang tidak ada');
  w(B.paket.flatMap((p) => p.komp).filter((c) => !B.angBy[c.angId]), 'baris tagihan memakai kode kategori yang tidak ada');
  const mb = new Set(B.merch.map((m) => m.id)), pb = new Set(B.pinj.map((p) => p.id)), kb = new Set(B.konv.map((k) => k.id));
  w(B.trx.filter((t) => t.merchId && !mb.has(t.merchId)), 'transaksi memakai kode merchant yang tidak ada'); w(B.trx.filter((t) => t.idPinjaman && !pb.has(t.idPinjaman)), 'transaksi memakai kode pinjaman yang tidak ada');
  w(B.trx.filter((t) => t.kvId && !kb.has(t.kvId)), 'transaksi yang baris korannya tidak ada'); w(B.trx.filter((t) => t.akun && !B.akunBy[t.akun]), 'transaksi memakai nama akun yang tidak ada'); w(Object.keys(idA).filter((i) => idA[i] > 1), 'kode kategori tercatat dua kali'); w(Object.keys(idT).filter((i) => i && idT[i] > 1), 'Id transaksi tercatat dua kali');
  if (A) {
    const by = Object.fromEntries(B.trx.map((t) => [t.id, t])), beda = (f) => A.trx.filter((t) => by[t.id] && f(t, by[t.id])), ia = new Set(A.trx.map((t) => t.id));
    w(A.trx.filter((t) => !by[t.id]), 'transaksi di spreadsheet sekarang tidak ada di tujuan'); const tb = B.trx.filter((t) => !ia.has(t.id)).length; if (tb && tb < B.trx.length) awas.push(n(tb) + ' transaksi hanya ada di tujuan');
    w(beda((x, y) => x.jml !== y.jml || x.bersih !== y.bersih || x.biaya !== y.biaya), 'transaksi nominalnya beda'); w(beda((x, y) => x.tgl !== y.tgl || x.bln !== y.bln || x.akun !== y.akun || x.pos !== y.pos), 'transaksi tanggal, bulan, akun, atau arahnya beda'); w(beda((x, y) => !!x.pindah !== !!y.pindah), 'transaksi yang status pindahnya beda');
    w(A.konv.filter((k) => !kb.has(k.id)), 'baris koran tidak ada di tujuan'); w(A.akun.filter((a) => { const b = B.akunBy[a.nama]; return !b || b.saldoAwal !== a.saldoAwal || b.tglAwal !== a.tglAwal; }), 'akun hilang atau saldo awalnya beda'); w(A.pinj.filter((p) => !pb.has(p.id)), 'pinjaman tidak ada di tujuan');
  }
  return { stop, awas, n: { trx: B.trx.length, konv: B.konv.length, ang: B.ang.length, merch: B.merch.length }, n0: A ? { trx: A.trx.length, konv: A.konv.length, ang: A.ang.length, merch: A.merch.length } : null };
};
/* subjek pilihan pengguna (N.pd / C.pdId) menang atas subjek yang diturunkan dari jenis akun */
if (typeof KVT !== 'undefined') {
  const u0 = KVT.rencanaUbah; KVT.rencanaUbah = function (D, t, N) { const H = u0.apply(this, arguments), a = N && N.v && N.v.startsWith('P:') && N.pd && D.angBy[N.pd]; if (a && MZ.isPindahKat(a.kat)) KVM.pakaiSubjek(D, H.R, a, [t].concat(t.akunPindah === N.v.slice(2) ? KVT.lawan(D, t) : [])); return H; };
  const c0 = KVT.rencanaCatat; KVT.rencanaCatat = function (D, C) { const H = c0.apply(this, arguments); if (C.pos === 'Pindah' && C.pdId && D.angBy[C.pdId]) KVM.pakaiSubjek(D, H.R, D.angBy[C.pdId], H.ada);
    if (C.pos === 'Pindah' && (C.merch || C.tag)) { const m = KVT.namaMerch(D, C.merch), V = Object.assign({}, m ? { Merchant: m, 'Merchant Id': KVT.idMerch(D, m, '') } : {}, C.tag ? { Tag: KVT.rapiTag(C.tag) } : {}); H.R.tambah.forEach((t) => { if (t.sheet === 'Transaksi') Object.assign(t.values, V); }); (H.ada || []).forEach((t) => KVT.set(H.R, t, Object.assign({}, V, C.tag ? { Tag: KVT.gabungTag(t.tag, C.tag) } : {}), 'catat pindah')); }
    return H; };
}
if (typeof KVA !== 'undefined') { const b2 = KVA.rencanaBaru; KVA.rencanaBaru = function (D, N) { return N.pos === 'Pindah' ? KVM.rencanaSubjek(D, N.subj) : b2.apply(this, arguments); }; }
if (typeof module !== 'undefined') module.exports = KVM;
