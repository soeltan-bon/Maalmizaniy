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
  return { raw: Object.keys(out).length ? Object.assign({}, raw, { values: Object.assign({}, V, out) }) : raw, dua, posS };
};
KVM.BUANG = ['Subkategori', 'Objek'];
KVM.TURUNAN = ['Tahun', 'Nama Pinjaman', 'Kata Kunci', 'Sumber', 'Status'];
if (typeof MZ !== 'undefined' && MZ.SCHEMA) {
  ['Anggaran', 'Transaksi'].forEach((n) => { const o = MZ.KOLOM_OPSIONAL[n] = MZ.KOLOM_OPSIONAL[n] || []; KVM.BUANG.forEach((h) => { if (!o.includes(h)) o.push(h); }); });
  const b0 = MZ.bangun; MZ.bangun = function (raw) { const P = KVM.bacaPos(raw), D = b0.call(this, P.raw); D.ang.forEach((a) => { if (P.posS[a.id]) a.posS = P.posS[a.id]; if (P.dua[a.id]) a._dua = 1; }); D.merch.forEach(KVM.pasangBatas); if (KVM.x(D)) { D.ang.forEach((a) => { a._x = 1; }); KVM.angPindah(D); } return D; };
}
KVM.x = (D) => { const t = D && D.T && D.T.Anggaran; return !!t && t.col['Anggaran Id'] != null && t.col.Subkategori == null; };

/* ---------- kategori pindah ----------
   Sheet Anggaran tanpa baris pindah (atau kurang salah satunya): disediakan di memori, lalu ditulis ke Anggaran saat pertama kali dipakai (KVM.lengkapi).
   Dulu pindah tersimpan tanpa kategori, lalu tampil kosong lagi. */
KVM.JENIS_PINDAH = [['Bank ke Bank', /bank ke bank/i], ['Kartu Kredit', /kartu kredit/i], ['E-Wallet', /e-?wallet/i]];
KVM.angPindah = function (D) {
  const no = (x) => +((/^ANG(\d+)$/.exec(String(x || '')) || [])[1] || 0); let n = 0; const P = D.ang.filter((a) => MZ.isPindahKat(a.kat));
  D.ang.concat(D.pos).forEach((a) => { n = Math.max(n, no(a.id)); }); D.trx.forEach((t) => { n = Math.max(n, no(t.angId)); }); D.merch.forEach((m) => { n = Math.max(n, no(m.angId)); }); D.paket.forEach((p) => p.komp.forEach((c) => { n = Math.max(n, no(c.angId)); }));
  ['Keluar', 'Masuk'].forEach((pos) => { const L = P.filter((a) => a.pos === pos || a._dua), c = L[0] || P[0];
    KVM.JENIS_PINDAH.forEach(([subj, re]) => { if (L.some((a) => re.test(a.subj))) return;
      const a = { _x: 1, _baru: 1, _dr: 1, _pd: 1, id: 'ANG' + String(++n).padStart(3, '0'), pos, posS: c && /^pindah$/i.test(c.posS || '') ? c.posS : pos, kat: L[0] && !L[0]._dua ? L[0].kat : 'Pindah ' + pos, sub: '', subj, obj: '', kel: c ? c.kel : 'Di luar', bulan: MZ.MON.map(() => null) }; D.ang.push(a); D.angBy[a.id] = a; }); });
};
/* langkah pemilih: Pindah → kategori → subjek → akun lawan yang cocok jenisnya. lain = akun tampungan yang bukan e-wallet (tunai, titipan) */
KVM.pilihanPindah = function (D, pos, sendiri) {
  const G = [], by = {}, wl = (a) => /wallet|dompet digital/i.test(a.tipe || ''), adaW = D.akun.some(wl), tp = (D.akunBy[sendiri] || {}).jenis === 'tampungan';
  D.akun.filter((a) => a.nama !== sendiri && a.aktif !== false && a.jenis !== 'aset').forEach((a) => { const s = D.angBy[KVB.angPindah(D, pos, sendiri, a.nama)], kat = s ? s.kat : 'Pindah ' + pos, k = s ? s.subj : 'Pindah', g = by[kat + '|' + k] = by[kat + '|' + k] || { kat, subj: k, akun: [], lain: [] }; if (!G.includes(g)) G.push(g); (a.jenis === 'tampungan' && adaW && !wl(a) && !tp ? g.lain : g.akun).push(a); });
  const u = (g) => { const i = KVM.JENIS_PINDAH.findIndex(([, re]) => re.test(g.subj)); return i < 0 ? 9 : i; }; return G.sort((x, y) => u(x) - u(y));
};
/* keterangan pindah di daftar transaksi: "Pindah Keluar · Top Up e-Wallet". Nama dari Anggaran; subjek "E-Wallet" polos ditulis Top Up bila uangnya menuju e-wallet */
KVM.remarkPindah = function (D, t) {
  const a = D.angBy[t.angId] || D.angBy[KVB.angPindah(D, t.pos, t.akun, t.akunPindah)] || {}, kat = a.kat || t.kat || '', subj = a.subj || t.subj || '', ke = D.akunBy[t.pos === 'Keluar' ? t.akunPindah : t.akun] || {};
  return [/keluar|masuk/i.test(kat) || (kat && !/^pindah/i.test(kat)) ? kat : 'Pindah ' + t.pos, /^e-?wallet$/i.test(subj) && ke.jenis === 'tampungan' ? 'Top Up e-Wallet' : subj].filter(Boolean).join(' · ');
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
KVM.pasangBatas = (m) => { const o = KVM.pisahKata(m.kata); if (o.batas) { m.kata = o.kata; m.batas = o.batas; } };
KVM.dalamBatas = (m, sen) => { const b = m.batas; if (!b) return true; if (sen == null) return false; return b.op === '<=' ? sen <= b.sen : b.op === '<' ? sen < b.sen : b.op === '>=' ? sen >= b.sen : b.op === '>' ? sen > b.sen : sen === b.sen; };
KVM.kunciKata = (m) => m.kata + (m.batas ? '|' + m.batas.op + m.batas.sen : '');
KVM.cekKata = function (kk) { const s = String(kk || '').trim(); if (/[<>=]/.test(s) && !KVM.pisahKata(s).batas) throw new Error('Batas nominalnya tidak terbaca. Tulis di ujung, misalnya: nama orang-<=20rb'); if (/[<>=]/.test(KVM.pisahKata(s).kata)) throw new Error('Hanya satu batas nominal per kata kunci.'); return s; };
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
  const st = KVT.status(D, t), L = t.merchId ? D.merch.filter((m) => m.id === t.merchId) : [], m = L.find((x) => x.kata && KVM.dalamBatas(x, t.jml) && IMPOR.cocokKata(x.kata, t.cb)) || L[0], p = t.idPinjaman && D.pinj.find((x) => x.id === t.idPinjaman);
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
  if (!barT.size && !tb.length && !mU.size && !pU.size) return R;
  const D1 = MZ.bangun(MZ.terapkanSheet(raw, R, null)), T0 = MZ.tabel('Transaksi', raw.values.Transaksi, null), barId = {}, dobel = new Set(); T0.rows.forEach((r) => { const id = MZ.str(T0, r, 'Id'); if (barId[id]) dobel.add(id); barId[id] = r._r; });
  const tbId = {}; tb.forEach((t) => { tbId[t.values.Id] = t; }); const K = KVM.kolom(D1), sudah = new Set(R.ubah.filter((u) => u.sheet === 'Transaksi').map((u) => u.row + '|' + u.kolom));
  D1.trx.forEach((t) => {
    if (!t.id || dobel.has(t.id)) return; const baru = tbId[t.id], row = barId[t.id];
    if (!baru && !(row && !hap.has(row) && (barT.has(row) || mU.has(t.merchId) || pU.has(t.idPinjaman)))) return;
    const v = KVM.turunan(D1, t); if (baru) { baru.values = Object.assign({}, baru.values, Object.fromEntries(K.filter((h) => v[h] !== undefined).map((h) => [h, v[h]]))); return; }
    const n = kvmNilai(D1, t); K.forEach((h) => { if (v[h] === undefined || String(v[h]) === n(h) || sudah.has(row + '|' + h)) return; R.ubah.push({ sheet: 'Transaksi', row, kolom: h, lama: n(h), baru: v[h], alasan: 'kolom turunan' }); });
  });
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
if (typeof module !== 'undefined') module.exports = KVM;
