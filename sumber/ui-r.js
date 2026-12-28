/* ===== Maalmizaniy · Kategorikan (review koran) = tampilan menu Transaksi — SATU daftar =====
   27 Des: kolom, saringan (Saring), Kelompok, pilih banyak & laci sama dengan Transaksi. Baris koran disamarkan jadi "transaksi" (rvPalsu)
   lalu memakai KVT.saring / KVT.nilaiDim / judulT yang sama. Yang perlu dikerjakan (belum berkategori, isu pindah, cek gagal) tidak lagi
   punya tab sendiri: statusnya di baris itu, tindakannya tepat di bawahnya, dan satu tombol "Perlu dicek" mengumpulkan semuanya.
   Perubahan tetap keputusan di I.K (draf) sampai Simpan. */
Object.assign(KVT.STATUS, {
  rvPerlu: ['?', 'Pilih kategori', 'kuning', 'Kategorinya belum dikenali. Pilih di baris ini.'], rvSiap: ['✎', 'Siap disimpan', 'biru', 'Kategori sudah terisi, tinggal Simpan.'], rvUbah: ['✎', 'Diubah', 'biru', 'Diubah, belum disimpan.'],
  rvTebak: ['≈', 'Tebakan', 'kuning', 'Kategorinya ditebak dari nama merchant. Cek dulu; ikut disimpan saat Simpan.'],
  rvLengkap: ['✚', 'Dilengkapi', 'biru', 'Rincian dari Gojek/Shopee ikut disimpan saat Simpan.'],
  rvTunggu: ['◷', 'Menunggu koran', 'abu', 'Tersambung sendiri saat koran akun lawannya diimpor. Tidak perlu dikerjakan.'], rvIsu: ['!', 'Pindah isu', 'merah', 'Pasangan pindahnya belum ketemu. Pilihannya ada di bawah baris ini.'],
  rvCek: ['!', 'Cek gagal', 'merah', ''], rvKunci: ['○', 'Dikunci', 'abu', 'Bulan ini dikunci.'], rvLewat: ['⤼', 'Dilewati', 'abu', 'Dilewati dulu, tidak disimpan.'] });

/* keadaan saringan, pilihan, dan kelompok sendiri (tidak mengubah menu Transaksi) */
const rvHal = () => S.view === 'review' && !!S.trx;
const rvUbahK = (I, x) => !!x.ada && tandaK(I.K[x.n]) !== tandaK(I.K0[x.n]);
/* ---------- isian lain per baris koran: tag, keterangan, pinjaman, merchant pindah ----------
   Disimpan di S.rvM[kvId] sampai Simpan; hanya yang berbeda dari transaksi tersimpan. Berlaku untuk baris baru dan yang sudah tersimpan. */
const rvAsal = (x, f) => { const t = (x.ada || [])[0], u = ((S.trx || {}).U || {})[x.n] || {}, k = ((S.trx || {}).K || {})[x.n] || {}; return t ? (f === 'ket' ? KVT.polos(t.ket) : f === 'tag' ? t.tag : f === 'pinj' ? t.idPinjaman : t.merch) || '' : f === 'ket' ? k.ket || u.ket || '' : f === 'merch' ? k.merch || '' : ''; };
const rvIsi = (x, f) => { const v = ((S.rvM || {})[x.kvId] || {})[f]; return v !== undefined ? v : rvAsal(x, f); };
function rvSetIsi(x, f, v) { const M = S.rvM = S.rvM || {}, o = M[x.kvId] = M[x.kvId] || {}, w = f === 'tag' ? KVT.rapiTag(v) : String(v || ''); if (w === rvAsal(x, f)) delete o[f]; else o[f] = w; if (!Object.keys(o).length) delete M[x.kvId]; }
const rvUbahM = (x) => !!x.ada && !!(S.rvM || {})[x.kvId];
/* pinjaman dipilih: subjek yang bukan subjek pinjaman ikut diganti (Terima/Bayar sesuai arah), sama dengan menu Transaksi */
function rvPinj(I, x, id) {
  rvSetIsi(x, 'pinj', id); const D = S.D, p = D.pinj.find((q) => q.id === id), k = I.K[x.n], a = k && D.angBy[k.angId]; if (!p || (k && k.jenis === 'pecah') || (a && MZ.subjPinjaman(a) && MZ.jenisPinjaman(a) === p.jenis)) return;
  const b = KVL.angPinj(D, p.jenis, x.pos); if (b) { const m = merchDi(I, x.n); I.K[x.n] = kDari('A:' + b.id, x, { merch: m, merchId: (merchAda(m) || {}).id || '' }); }
}
/* bagian Simpan: isian ditempel ke baris yang akan ditulis, atau diubah di tempat. hasil { n, kv } */
function rvTulisIsi(I, R, hapus, Kb) {
  const D = S.D, kv = []; let n = 0; const ubahR = new Set(R.ubah.filter((u) => u.sheet === 'Transaksi').map((u) => u.row));
  I.L.forEach((x) => { const o = (S.rvM || {})[x.kvId]; if (!o || KV.terkunci(D, x.akun, x.rekon)) return; const pd = ((I.K[x.n] || {}).jenis === 'Pindah'), V = {};
    if (o.tag !== undefined) V.Tag = o.tag; if (o.pinj !== undefined && !pd) V['Id Pinjaman'] = o.pinj; if (o.merch !== undefined && (pd || (I.K[x.n] || {}).jenis === 'tautkan')) Object.assign(V, { Merchant: o.merch, 'Merchant Id': KVT.idMerch(D, o.merch, '') });
    const ket = (lama) => [o.ket, (KVT.RE_PECAH.exec(lama || '') || [''])[0].trim()].filter(Boolean).join(' '), B = R.tambah.filter((t) => t.sheet === 'Transaksi' && t.values['Konversi Item Id'] === x.kvId);
    const pasang = (t) => { const W = Object.assign({}, V, o.ket !== undefined ? { Keterangan: ket(t.ket) } : {}); R.ubah = R.ubah.filter((u) => !(u.sheet === 'Transaksi' && u.row === t._r && u.kolom in W)); KVT.set(R, t, W, 'isian review'); };
    if (B.length) { B.forEach((t) => Object.assign(t.values, V, o.ket !== undefined ? { Keterangan: ket(t.values.Keterangan) } : {})); kv.push(x.kvId); return; }
    const c = Kb[x.n]; if (c && c.jenis === 'tautkan') { const t = D.trx.find((z) => z.id === c.trxId); if (t) { if (V.Tag !== undefined) V.Tag = KVT.gabungTag(t.tag, V.Tag); pasang(t); kv.push(x.kvId); } return; }
    if (x.ada && !hapus.has(x.kvId)) { x.ada.forEach(pasang); if (!x.ada.some((t) => ubahR.has(t._r))) n++; kv.push(x.kvId); } });
  return { n, kv };
}
/* pindah yang bermasalah: kvId → pasangan (KV.pindahDi) / hasil Susun (brs) */
function rvIsu(I) {
  if (I._isu && I._isu.P === X.pindah && I._isu.B === brs()) return I._isu;
  const B = brs(), kv = {}, luar = [], ids = new Set(I.ids);
  X.pindah.filter((p) => p.status !== 'lengkap').forEach((p) => { const L = [p.kKeluar, p.kMasuk].filter(Boolean); L.forEach((k) => { kv[k.id] = p; });
    if (p.status !== 'menunggu' && L.length && !L.some((k) => ids.has(k.doc))) { const d = X.docs.find((z) => I.ids.includes(z.id) && z.akun === p.lawan && z.mulai && z.mulai <= L[0].tgl && L[0].tgl <= z.akhir); if (d) luar.push({ p, k: L[0], doc: d.id }); } });
  return (I._isu = { P: X.pindah, B, kv, luar });
}
const rvAdaIsu = (I, x) => { const q = rvIsu(I), p = q.kv[x.kvId]; return !!x.ada && !rvUbahK(I, x) && (q.B.kv.has(x.kvId) || (!!p && p.status !== 'menunggu')); };
/* ---------- Pelengkap di baris yang sama ----------
   Rincian Gojek/GoPay/Shopee yang sudah ketemu baris korannya ditempelkan ke baris itu dan ikut ditulis oleh Simpan (KVC.rencana yang sama).
   Baris baru: sudah diisi KVC.isiReview. Baris tersimpan: "Belum dirinci" / pindah ke tampungan mendapat kategori; yang sudah berkategori hanya
   ditambah keterangan & merchant (kategori pilihan sendiri tidak ditimpa tebakan). Pesanan tanpa baris koran: di bawah daftar (rvBawah). */
function rvPel(I) {
  if (I._pel) return I._pel; const by = {}, luar = [], peta = {}, M = kvcM(), D = S.D, docs = I.ids.map((id) => X.docs.find((z) => z.id === id)).filter(Boolean);
  M.forEach((o) => { if (o.k) (o.ks || [o.k]).forEach((k) => { (by[k.id] = by[k.id] || []).push(o); });
    else if (kvcStatus(o) === 'peta') peta[o.r.bayar] = (peta[o.r.bayar] || 0) + 1;
    else if (kvcStatus(o) === 'tak') { const d = docs.find((z) => z.mulai && z.mulai <= o.r.tgl && o.r.tgl <= z.akhir && (o.akun ? z.akun === o.akun : (D.akunBy[z.akun] || {}).jenis !== 'tampungan')); if (d) luar.push({ o, doc: d.id }); } });
  Object.keys(M.kartu || {}).forEach((k) => { if (!M.kartu[k].akun) peta['xx-' + k] = M.kartu[k].n; });
  return (I._pel = { by, luar, peta });
}
const rvPil = (o) => (o.dariPindah || o.dirinci || (S.kvc.pilU || {})[o.r.id] ? S.kvc.pil[o.r.id] || '' : '');
function rvPelSt(o) { const s = kvcStatus(o), p = o.st === 'cocok' ? rvPil(o) : ''; if (s === 'pilih' || !['cocok', 'lengkap'].includes(s)) return s; return Object.keys(KVC.ubahO(S.D, o, p)).length ? 'cocok' : 'lengkap'; }
/* pesanan yang masih akan melengkapi baris ini */
const rvPelL = (I, x) => (!S.kvc || !x.ada || rvUbahK(I, x) || !bisaUbah(I, x) ? [] : (rvPel(I).by[x.kvId] || []).filter((o) => ['cocok', 'pilih'].includes(rvPelSt(o))));
/* keputusan yang tampil di baris: draf, atau hasil Pelengkap */
function rvKat(I, x) {
  const L = rvPelL(I, x), k = I.K[x.n]; if (!L.length) return k; const v = L.map((o) => rvPil(o)); if (L.some((o) => rvPelSt(o) === 'pilih')) return null;
  const U = KVC.ubah(S.D, Object.assign({}, L[0], { t: x.ada[0] }), v[0]), merch = U.merch || merchDi(I, x.n);
  if (v.every((z) => z === v[0])) return v[0] ? { jenis: x.pos, angId: v[0], merch, _pel: 1 } : Object.assign({}, k, { merch });
  return { jenis: 'pecah', pos: x.pos, merch: '', _pel: 1, bagian: L.map((o, i) => ({ angId: v[i], jml: o.r.sen })) };
}
/* kategori dipilih di baris yang punya pelengkap = pilihan untuk pesanannya, supaya keterangannya tetap ikut */
function rvSetKat(I, x, v) { const L = String(v || '').startsWith('A:') ? rvPelL(I, x) : []; if (!L.length) return false; L.forEach((o) => rvPilO(o.r.id, v)); return true; }
function rvPilO(id, v) { const C = S.kvc; C.pil[id] = v.slice(2); (C.pilU = C.pilU || {})[id] = 1; if (S.trx) S.trx._pel = null; }
/* bagian Pelengkap dari Simpan: hanya pesanan yang semua barisnya ada di sesi ini dan tidak sedang diubah */
function rvPelRencana(I) {
  if (!S.kvc) return null; const by = {}, pil = {}; I.L.forEach((x) => { by[x.kvId] = x; });
  const M = kvcM().filter((o) => o.st === 'cocok' && rvPelSt(o) !== 'pilih' && (o.ks || [o.k]).every((k) => { const x = by[k.id]; return x && x.ada && bisaUbah(I, x) && !rvUbahK(I, x); })); M.forEach((o) => { pil[o.r.id] = rvPil(o); });
  const H = M.length ? KVC.rencana(S.D, M, pil, S.kvc.aksi) : null; return H && H.n ? Object.assign(H, { ids: M.map((o) => o.r.id) }) : null;
}
const rvPelN = (I) => (S.kvc ? I.L.filter((x) => rvStatus(I, x) === 'rvLengkap').length : 0);
const rvBadgeP = (r) => badge('', r.sumber, KVC_SUMBER[r.sumber] || 'abu', '', '', 0);
function rvPelBaris(L) { return L.map((o) => '<div class="kvq-o">' + rvBadgeP(o.r) + '<span>' + esc(o.r.ket) + '</span><b class="num">' + rp(o.r.sen) + '</b>' + pemilih('kvcPilih', o.r.id, 'Keluar', rvPil(o) ? 'A:' + rvPil(o) : o.t.angId && !o.dariPindah && !o.dirinci ? 'A:' + o.t.angId : '', o.akun, 'full', 'pecah', '— pilih kategori —') + '</div>').join(''); }
/* yang tidak punya baris di koran ini: pindah dari koran lain, kartu/metode bayar yang belum dikenal, pesanan yang tidak ketemu */
function rvBawah(I, idD) {
  const G = [], q = rvPel(I), lu = rvIsu(I).luar.filter((o) => !idD || o.doc === idD), tk = q.luar.filter((o) => !idD || o.doc === idD), ak = S.D.akun.filter((a) => a.jenis !== 'tampungan' && a.aktif !== false);
  if (lu.length) G.push(['Pindah dari koran lain', lu.map(rvLuarIsi)]);
  if (Object.keys(q.peta).length) G.push(['Dibayar pakai apa?', Object.keys(q.peta).map((l) => '<span><b>' + esc(l || '(kosong)') + '</b> · ' + q.peta[l] + ' pesanan. Pilih akunnya sekali saja, diingat seterusnya.</span><select data-i="kvcPeta" data-k="' + esc(l) + '" aria-label="Akun untuk ' + esc(l) + '"><option value="">— pilih akun —</option>' + ak.map((a) => '<option value="' + esc(a.nama) + '">' + esc(a.nama) + '</option>').join('') + '<option value="abaikan">abaikan</option></select>')]);
  if (tk.length) G.push(['Pesanan yang belum ketemu di koran', tk.map(({ o }) => { const id = esc(o.r.id), b = (a, t, v) => '<button class="btn" data-a="' + a + '" data-k="' + id + '"' + (v ? ' data-v="' + v + '"' : '') + '>' + t + '</button>';
    return '<span>' + rvBadgeP(o.r) + ' <b>' + esc(o.r.ket) + '</b> · ' + tglPendek(o.r.tgl) + ' · ' + rp(o.r.sen) + '<br><span class="t-muted">' + esc(samarT(o.why || '')) + '</span></span>' + (o.calon || []).map((k) => '<button class="btn kvi-calon" data-a="kvcKoran" data-k="' + id + '" data-v="' + esc(k.id) + '"><b>Pakai ini?</b> ' + tglPendek(k.tgl) + ' · ' + esc(k.akun) + ' · ' + rp(k.debet) + '</button>').join('') + b('kvcCari', '⌕ Cari di koran') + b('kvcCatat', 'Catat manual') + b('kvcAbai', 'Abaikan', '1'); })]);
  return G;
}
/* file pelengkap baru diunggah: langsung buka koran yang dilengkapinya */
function rvDariPelengkap() {
  const ids = [...new Set(kvcM().filter((o) => o.k && (o.st === 'belum-trx' || (o.st === 'cocok' && rvPelSt(o) !== 'lengkap'))).map((o) => o.k.doc))].filter((id) => X.docs.some((d) => d.id === id)); if (!ids.length) return false;
  rvDraf(); if (!rvMulai(ids, { doc: ids.length > 1 ? '*' : ids[0] })) return false; ke('review'); pesan('Rincian sudah ditempelkan ke baris korannya. Cek, lalu Simpan.'); return true;
}
function rvStatus(I, x) {
  const k = I.K[x.n], u = I.U[x.n] || {}, ub = rvUbahK(I, x), p = rvIsu(I).kv[x.kvId];
  if (!ub && cekDi(I, x) && !rvPelL(I, x).length) return 'rvCek'; if (!putus(I, x)) return u.tier === 'kunci' && !x.ada ? 'rvKunci' : bisaUbah(I, x) ? 'rvPerlu' : 'rvKunci';
  { const P = rvPelL(I, x); if (P.length) return P.some((o) => rvPelSt(o) === 'pilih') ? 'rvPerlu' : 'rvLengkap'; }
  if (rvAdaIsu(I, x)) return 'rvIsu'; if (u.tier === 'tebak' && nilaiK(k) === 'A:' + u.angId && (ub || !x.ada)) return 'rvTebak'; if (ub || rvUbahM(x)) return 'rvUbah'; if (!x.ada) return k.jenis === 'lewati' ? 'rvLewat' : 'rvSiap';
  return p && p.status === 'menunggu' ? 'rvTunggu' : 'koran';
}
const RV_PERLU = new Set(['rvPerlu', 'rvIsu', 'rvCek']), rvPerluN = (I, id) => I.L.filter((x) => (!id || x.doc === id) && RV_PERLU.has(rvStatus(I, x))).length + rvIsu(I).luar.concat(rvPel(I).luar).filter((o) => !id || o.doc === id).length + (id && I.doc !== id ? 0 : Object.keys(rvPel(I).peta).length);
/* baris koran → bentuk transaksi */
function rvItem(I, x) {
  const D = S.D, k = rvKat(I, x), t0 = (x.ada || [])[0] || {}, pd = !!k && (k.jenis === 'Pindah' || k.jenis === 'tautkan'), t = { id: 'rv' + x.n, kvId: x.kvId, _x: x, tgl: x.tgl, akun: x.akun, rekon: x.rekon, pos: x.pos, jml: x.jml, bersih: x.jml, cb: x.cb, ket: rvIsi(x, 'ket'), bln: t0.bln || '', bukti: t0.bukti || '', biaya: pd && !rvUbahK(I, x) ? t0.biaya || 0 : 0,
    angId: k && k.jenis !== 'pecah' ? k.angId || '' : '', merch: pd ? rvIsi(x, 'merch') : k && k._pel ? k.merch : merchDi(I, x.n), pindah: pd, akunPindah: pd ? k.akunPindah || t0.akunPindah || '' : '', idPinjaman: rvIsi(x, 'pinj'), tag: rvIsi(x, 'tag') };
  const parts = k && k.jenis === 'pecah' ? k.bagian.map((b, i) => Object.assign({}, t, { id: t.id + '_' + i, angId: b.angId, jml: b.jml, bersih: b.jml })) : null;
  return { t: parts ? parts[0] : t, x, parts, rows: parts || [t], tgl: x.tgl, jml: x.jml, jenis: pd ? 'Pindah' : x.pos, st: rvStatus(I, x), tanda: [] };
}
/* data tiruan untuk KVT.saring & KVT.nilaiDim: hanya baris koran yang dibuka */
function rvD(I) { const D = Object.create(S.D); D._kvtL = I.L.filter((x) => (I.doc === '*' || x.doc === I.doc) && (!I.saring || rvSar(I).has(x.n))).map((x) => rvItem(I, x)); return D; }
/* "Perlu dicek" dibekukan saat dinyalakan: baris yang baru dipilih kategorinya tidak menghilang dari bawah jari */
function rvSar(I) { if (!I._sar) I._sar = new Set(I.L.filter((x) => RV_PERLU.has(rvStatus(I, x))).map((x) => x.n)); return I._sar; }
const rvSaringT = (o, kec) => KVT.saring(rvD(S.trx), Object.assign({}, tF(), { yms: null }, o), kec);
const rvN = (id) => +String(id).replace(/^rv/, '').split('_')[0];
const rvPilihan = (I) => [...new Set([...tSel()].map(rvN))].map((n) => I.L[n]).filter(Boolean);

/* ---------- kelompok: kunci dibekukan supaya baris tidak meloncat saat kategorinya dipilih ---------- */
function rvKunciG(I, o) {
  const g = tG(); if (!I._gk || I._gk.g !== g) I._gk = { g, M: {} }; const M = I._gk.M, n = o.x.n; if (M[n]) return M[n];
  if (g === 'koran') return (M[n] = o.x.doc);
  if (g !== 'merch') return (M[n] = gKey(o.t));
  const G = I.G[o.x.g]; return (M[n] = G.rows.length > 1 && !G.pd ? 'g' + G.i : G.pd ? '~ Pindah antar akun' : '~~ Merchant lainnya');
}
const rvNamaG = (I, k) => (/^g\d+$/.test(k) && tG() === 'merch' ? I.G[+k.slice(1)].nama : tG() === 'koran' ? ((d) => d.akun + ' ' + d.rekon)(X.docs.find((z) => z.id === k) || {}) : k);
/* ganti kategori satu kelompok sekaligus (Kategori · Subjek · Orang): hanya baris yang tampil, searah, dan tidak terkunci; kelompok '~' (campuran) lewat centang */
function rvKelMassal(I, k, L) {
  if (!['kat', 'subj', 'orang'].includes(tG()) || k[0] === '~') return null; const xs = L.map((o) => o.x).filter((x) => bisaUbah(I, x) && !(I.K[x.n] && ['pecah', 'Pindah', 'tautkan'].includes(I.K[x.n].jenis)));
  if (!xs.length || xs.some((x) => x.pos !== xs[0].pos)) return null; const N = I._gk.ids = I._gk.ids || []; let i = N.findIndex((z) => z.k === k); if (i < 0) i = N.push({ k }) - 1; N[i].xs = xs;
  const v = xs.map((x) => nilaiK(I.K[x.n])); return { i, xs, pos: xs[0].pos, v: v.every((z) => z === v[0]) ? v[0] : '' };
}
function rvKelTerap(n, v) { const I = S.trx, G = I._gk && I._gk.ids && I._gk.ids[+n]; if (!G || !v.startsWith('A:')) return; const j = rvMassal(I, G.xs, { aksi: 'subjek', v }, ''); pesan(j + ' baris diganti ke ' + rinNama(S.D.angBy[v.slice(2)]) + '. Tinggal Simpan.'); }
function rvKepalaG(I, k, L, kol, hp) {
  const nm0 = rvNamaG(I, k), nm = tG() === 'tgl' ? hariT(k) + ', ' + MZ.tglLabel(k) : tG() === 'koran' ? ((d) => d.akun + ' · ' + MZ.ymLabel(d.rekon || ''))(X.docs.find((z) => z.id === k) || {}) : nm0.replace(/^~+ /, ''), ids = L.flatMap((o) => o.rows.map((t) => t.id)), pil = ids.every((i) => tSel().has(i));
  const jm = (j) => L.reduce((s, o) => s + (o.jenis === j ? o.jml : 0), 0), g = /^g\d+$/.test(k) && tG() === 'merch' ? I.G[+k.slice(1)] : null, ed = g && g.rows.length > 1 && g.rows.some((n) => bisaUbah(I, I.L[n])), v = ed ? grpNilai(I, g) : '', atr = ed && I.sentuh[g.i] && v.startsWith('A:');
  const cb = '<button class="cbx' + (pil ? ' on' : '') + '" data-a="tPilihGrup" data-v="' + esc(ids.join(',')) + '" aria-label="Pilih semua di kelompok ' + esc(nm) + '" aria-pressed="' + pil + '"></button>', ik = g ? ikLogo({ merch: g.m }, 22) : tG() === 'akun' ? logoAkun(k, 22) : '';
  const km = !g ? rvKelMassal(I, k, L) : null;
  const d = tG() === 'koran' ? X.docs.find((z) => z.id === k) || {} : null, lk = d && langkah(d, d.akun, d.rekon);
  const isi = ik + '<b>' + esc(nm) + '</b><span class="t-muted">' + L.length + ' baris</span>' + (jm('Keluar') ? '<b class="num kv4-min">−' + rp(jm('Keluar')) + '</b>' : '') + (jm('Masuk') ? '<b class="num kv4-plus">+' + rp(jm('Masuk')) + '</b>' : '') +
    (ed ? '<span class="kvq-gp">' + pemilih('grpPilih', g.i, g.pos, v === '*' ? '' : v, I.L[g.rows[0]].akun, 'full', '', v === '*' ? 'campuran · pilih untuk ' + g.rows.length + ' baris' : 'pilih untuk ' + g.rows.length + ' baris') + (hp ? '' : '<input type="text" class="kv3-merch" list="kv4-dlm" data-i="rvGMerch" data-n="' + g.i + '" value="' + esc(grpMerch(I, g)) + '" placeholder="merchant untuk semua" autocomplete="off" aria-label="Merchant kelompok">') + '</span>' : '') +
    (km ? '<span class="kvq-gp">' + pemilih('rvKel', km.i, km.pos, km.v, '', 'full', 'pecah', km.v ? '' : 'ganti kategori ' + km.xs.length + ' baris', '') + '</span>' : '') +
    (atr ? '<label class="kv-cek kv4-atr" title="Impor berikutnya otomatis"><input type="checkbox" data-i="rvAturan" data-n="g' + g.i + '"' + (I.aturanOff['g' + g.i] ? '' : ' checked') + '> jadikan aturan · kata kunci <input type="text" class="kv4-kata" title="; = atau · + = dan · batas nominal di ujung, mis. -&lt;=20rb" data-i="rvKata" data-n="g' + g.i + '" value="' + esc(kataGrp(I, g)) + '"></label>' : '') +
    (d ? '<span class="kvq-gp">' + (lk && lk.k === 'siap' && !hp ? '<button class="btn" data-a="kunciDok" data-v="' + esc(k) + '">' + IK.buka + ' Kunci</button>' : '') + '<button class="btn" data-a="rvDoc" data-v="' + esc(k) + '">Buka bulan ini ›</button></span>' : '');
  return hp ? '<div class="kvt-hh kvq-hh">' + cb + isi + '</div>' : '<tr class="kvt-mg"><td>' + cb + '</td><td colspan="' + (kol - 1) + '"><span class="kvt-mgi">' + isi + '</span></td></tr>';
}

/* ---------- isu di bawah barisnya: alasan + tindakan, tanpa pindah halaman ---------- */
function rvTindak(I, x) {
  { const P = rvPelL(I, x); if (P.length > 1) return rvPelBaris(P); }
  const st = rvStatus(I, x); if (!RV_PERLU.has(st) || st === 'rvPerlu') return ''; const q = rvIsu(I), s = q.B.sisa.find((z) => z.t.kvId === x.kvId), p = q.kv[x.kvId], ul = perluUlang(I, x, p) ? '<button class="btn" data-a="rvUlang" data-v="' + x.n + '" title="Hitung ulang baris ini dengan aturan sekarang">↻ Hitung ulang</button>' : '';
  if (st === 'rvCek') return '<b class="t-err">' + esc(samarT(cekDi(I, x))) + '</b>' + ul;
  if (s) return '<span>' + (brSebab(s) || 'Pasangannya belum ketemu.') + ' Kalau bukan pindah, ganti kategorinya di baris ini.</span>' + brCalon(s) + brCariB(s);
  if (q.B.kv.has(x.kvId)) return '<span>Pasangannya sudah ada, tinggal disambungkan.</span>' + (S.cfg && S.cfg.susun ? '<button class="btn pri" data-a="brSatu">Sambungkan</button>' : '<button class="btn pri" data-a="brSemuaBeres">Susun pindah…</button>');
  return '<span>Pasangannya tidak ketemu di koran ' + esc(p.lawan) + '. Kalau bukan pindah, ganti kategorinya di baris ini.</span>' + rvCalonP(p) + ul;
}
const rvCalonP = (p) => { const k = p.kKeluar || p.kMasuk; return KVT.calonPasangan(S.D, X.pindah, p).filter((o) => S.D.trx.some((z) => z.kvId === o.k.id)).map((o) => '<button class="btn kvi-calon" data-a="rvPasang" data-v="' + esc(k.id + '~' + o.k.id) + '"><b>Pasangkan</b> ' + tglPendek(o.k.tgl) + ' · ' + esc(o.k.akun) + ' · ' + rp(o.k.kredit || o.k.debet) + '<small class="ell">' + esc(KV.rapi(o.k.cb || '')) + '</small></button>').join(''); };
/* baris di koran akun lain yang menunjuk koran ini */
const rvLuarIsi = (o) => { const s = rvIsu(S.trx).B.sisa.find((z) => z.t.kvId === o.k.id), t = S.D.trx.find((z) => z.kvId === o.k.id); return '<span><b>' + esc(o.k.akun) + '</b> ' + tglPendek(o.k.tgl) + ' · ' + rp(o.p.jml) + ' · ' + esc(KV.rapi(o.k.cb || '')) + '<br><span class="t-muted">Tercatat pindah dengan akun ini, tapi barisnya tidak ada di koran ini.</span></span>' + (s ? brCalon(s) + brCariB(s) : rvCalonP(o.p)) + (t ? '<button class="btn" data-a="rvTrx" data-v="' + esc(t.id) + '">Ubah</button>' : ''); };

/* judul baris = tombol pilih kategori (bentuknya sama dengan judul di Transaksi) */
function rvJudul(I, o) {
  const x = o.x, k = rvKat(I, x), ed = bisaUbah(I, x), kos = !k, t = o.t, J = kos ? { ik: '<span class="ico l kvq-q">?</span>', j: 'Pilih kategori', s: '' } : k.jenis === 'lewati' ? { ik: '<span class="ico l kvq-q">⤼</span>', j: 'Dilewati dulu', s: '' } : judulT(o);
  const kecil = [J.s, t.merch ? esc(t.merch) : '', diHP2() || lebarLayar() < 1180 ? (t.pindah ? '' : esc(x.akun)) : '', tagBln(t), tagT(t)].filter(Boolean).join(' · '), isi = '<span class="kvt-jt"><b class="ell">' + J.j + '</b><small class="ell">' + (kecil || esc(KV.rapi(x.cb))) + '</small></span>';
  return J.ik + (ed && S.rU !== x.n ? pemilih('rowPilih', x.n, x.pos, nilaiK(k), x.akun, 'full', 'bisaPecah', '', isi) : isi);
}
function rvPeriksaDL() { const D = S.D, o = (n) => '<option value="' + esc(n) + '"></option>'; return '<datalist id="kv4-dlm">' + tMerchL().map(o).join('') + '</datalist><datalist id="kvt-dlrv">' + KVT.semuaTag(D).map(o).join('') + '</datalist>'; }

/* ---------- halaman ---------- */
const RV_MAKS = 400;
function vReview() {
  const I = S.trx; if (!I) return '<section class="card pad empty">Tidak ada koran yang dibuka. Unggah koran dulu, atau pilih dari <b>Akun → Lihat koran</b>.</section>';
  if (I.kvcV !== kvcVer()) { rvDraf(); const sr = I.saring; if (rvMulai(I.ids, I)) S.trx.saring = sr; return vReview(); }   // pelengkap berubah (file baru, baris koran dipilih): isian baris baru dihitung ulang, draf dipasang lagi
  I._pel = null; if (I.saring && !rvSar(I).size && !rvPerluN(I, '')) I.saring = '';
  const D = S.D, semuaD = I.doc === '*', d = semuaD ? {} : X.docs.find((x) => x.id === I.doc) || {}, hp = diHP2(), sp = lebarLayar() < 1180, kunci = d.status === 'dikunci', st = (X.stTrx || {})[d.id] || {}, sel = tSel(), idD = semuaD ? '' : I.doc;

  const L0 = rvSaringT({}), nPerlu = rvPerluN(I, idD), R = I.L.filter((x) => semuaD || x.doc === I.doc), ch = chipT(), luar = tF().jenis === 'Semua' && !ch.length ? rvBawah(I, idD) : [];
  // kepala
  let h = izinGB() + '<section class="kv5-rvtop kvq-top">' + (I.ids.length > 1 ? '<div class="kv3-docbar">' + vTabDok(I, (id) => rvPerluN(I, id)) + '</div>' : '');
  if (semuaD) { const n = (j) => L0.filter((o) => o.jenis === j), kpi = (j, c) => '<div class="kvt-kpi kvt-mati"><span>' + j + ' · ' + n(j).length + '</span><b class="num ' + c + '">' + rp(n(j).reduce((s, o) => s + o.jml, 0)) + '</b></div>';
    h += '<div class="kv5-r1"><div class="kv5-id kvt-id"><b>Semua bulan</b><small class="t-muted">' + I.ids.length + ' koran · ' + R.length + ' baris</small></div><div class="kvt-kpis">' + kpi('Masuk', 'kv4-plus') + kpi('Keluar', 'kv4-min') + kpi('Pindah', '') + '</div></div>'; }
  else { const s = d.simpan, nK = R.filter((x) => x.sen > 0).length;
    h += '<div class="kv5-r1">' + logoAkun(d.akun, 34) + '<div class="kv5-id"><b class="ell">' + esc(d.akun || '') + '</b><small class="t-muted ell" title="' + esc((d.mulai ? MZ.tglLabel(d.mulai) + ' – ' + MZ.tglLabel(d.akhir) : '') + ' · ' + (d.file || '')) + '">' + esc(MZ.ymLabel(d.rekon || '') + ' · ' + R.length + ' baris · ' + (d.file || '')) + '</small></div>' +
      '<div class="kv5-sal"><div><span>Saldo awal</span><b class="num">' + rp(d.saldoAwal) + '</b></div><div><span>Kredit · ' + nK + '</span><b class="num kv4-plus">+' + rp(d.kredit) + '</b></div><div><span>Debet · ' + (R.length - nK) + '</span><b class="num kv4-min">−' + rp(d.debet) + '</b></div><div><span>Saldo akhir</span><b class="num">' + rp(d.saldoAkhir) + '</b>' + (s && !d.cocok ? '<small class="t-err" title="saldo akhir di sheet Dokumen">≠ ' + rp(s.saldoAkhir) + '</small>' : '') + '</div></div>' +
      (hp ? '' : '<span class="kv3-kopaksi"><button class="btn' + (!kunci && !st.belum && !nPerlu && d.cocok ? ' pri' : '') + '" data-a="kunciDok" data-v="' + esc(d.id) + '"' + (!kunci && (st.belum || !d.cocok) ? ' disabled title="' + (st.belum ? 'kategorikan & simpan semua baris dulu' : 'saldo belum cocok dengan sheet Dokumen') + '"' : '') + '>' + (kunci ? IK.kunci + ' Buka kunci' : IK.buka + ' Kunci') + '</button>' +
        '<span class="kv2-lagiw"><button class="btn" data-a="dokLagi" aria-expanded="' + !!S.dokLagi + '" aria-label="Aksi lain">⋯</button>' + (S.dokLagi ? vLagi(d, kunci, st) : '') + '</span></span>') + '</div>';
    if (d.status === 'selisih' || KV.kembarDok(D, d.id)) h += vSelisih(d); }
  h += '<div class="kv5-r2">' + (nPerlu || I.saring ? '<button class="btn kvq-perlu' + (I.saring ? ' on' : '') + '" data-a="rvSaring" data-v="' + (I.saring ? '' : 'perlu') + '" aria-pressed="' + !!I.saring + '" title="Belum berkategori, isu pindah, dan cek gagal jadi satu">' + (nPerlu ? 'Perlu dicek ' + nPerlu : '✓ Beres') + (I.saring ? ' ×' : '') + '</button>' : hp ? '' : badge('✓', 'Tidak ada yang perlu dicek', 'hijau', '', '', 1)) + saringT(false) +
    '<label class="kv-cari">' + IKCARI + '<input type="search" data-i="tCari" value="' + esc(tF().q) + '" placeholder="' + (hp ? 'Cari, 28rb, #tag' : 'Cari subjek, merchant, catatan… atau 28rb') + '" aria-label="Cari"></label></div>' +
    (ch.length ? '<div class="kvn-aktif"><span class="kvn-badge">FILTER AKTIF · ' + ch.length + '</span>' + ch.join('') + '<button class="kvn-reset" data-a="tReset">Reset semua</button></div>' : '') + '</section>';
  if (kunci) h += '<div class="kv2-info">' + IK.kunci + ' <span>Bulan ini dikunci — kategori hanya bisa dilihat. Buka kunci untuk mengubah.</span></div>';
  // cek gagal yang tidak punya baris di koran ini
  if (I.cekL) { const ada = new Set(R.map((x) => x.kvId)), C = I.cekL.filter((c) => !c.kvId || !ada.has(c.kvId));
    if (C.length) h += '<section class="card kv4-isu"><div class="kv4-isuh"><b>' + C.length + ' cek gagal tanpa baris di tabel</b></div>' + C.map((c) => '<div class="kv4-isur">' + badge('!', 'Cek gagal', 'merah', '', '', 0) + '<span class="num t-muted">' + tglPendek(c.tgl || '') + '</span><b class="ell">' + esc(KV.rapi(c.cb || '')) + '</b><span class="num">' + rp(Math.abs(c.jml || 0)) + '</span><span class="kv4-isut">' + esc(samarT(c.teks || '')) + '</span>' + (c.trxId && !c.kvId ? '<button class="btn" data-a="semHapus" data-v="' + esc(c.trxId) + '">Hapus catatan sementara…</button>' : '') + '</div>').join('') + '</section>'; }
  // kelompok A–Z, '~' di akhir
  const g = tG(), L1 = g ? L0.map((o, i) => ({ o, i, k: rvKunciG(I, o) })).sort((a, b) => (g === 'tgl' ? (tF().urut === 'tgl+' ? 1 : -1) * a.k.localeCompare(b.k) : (a.k[0] === '~') - (b.k[0] === '~') || a.k.startsWith('~~') - b.k.startsWith('~~') || rvNamaG(I, a.k).localeCompare(rvNamaG(I, b.k), 'id', { sensitivity: 'base' }) || a.k.localeCompare(b.k)) || a.i - b.i).map((z) => z.o) : L0;
  const L = I.penuh ? L1 : L1.slice(0, RV_MAKS), GR = {}; if (g) L1.forEach((o) => { const k = rvKunciG(I, o); (GR[k] = GR[k] || []).push(o); });
  S.rNav = L.map((o) => o.x.n); const kol = sp ? 6 : 7; I._kol = kol - 1;
  const lagi = L1.length > L.length ? '<div class="kvt-pager"><span class="t-muted">' + L.length + ' dari ' + L1.length + ' baris</span><button class="btn" data-a="rvPenuh">Tampilkan semua ' + L1.length + '</button></div>' : '';
  const kosong = '<div class="empty">' + (I.saring && !ch.length ? '✓ Tidak ada yang perlu dicek di sini.' : 'Tidak ada baris yang cocok.') + (I.saring ? ' <button class="btn" data-a="rvSaring" data-v="">Lihat semua baris</button>' : ch.length ? ' <button class="btn" data-a="tReset">Hapus saringan</button>' : '') + '</div>';
  const kepG = (o, i) => (g && (!i || rvKunciG(I, L[i - 1]) !== rvKunciG(I, o)) ? rvKunciG(I, o) : null), ket = (o) => { const k = I.K[o.x.n], u = I.U[o.x.n] || {}, y = KVT.polos(o.t.ket), P = rvPelL(I, o.x); if (P.length) return P.length > 1 ? P.length + ' pesanan, dibayar sekali' : P[0].r.ket; return y || ((!o.x.ada || kosK(o.x)) && u.why && u.tier !== 'ragu' ? samarT(u.why) : ''); };
  const dipilih = (o) => o.rows.every((t) => sel.has(t.id)), ids = (o) => o.rows.map((t) => t.id).join(',');
  if (hp) {
    let b = false, isi = ''; L.forEach((o, i) => { const k = kepG(o, i), x = o.x, T = rvTindak(I, x), W = KVT.STATUS[o.st]; if (k != null || !i) { if (b) isi += '</section>'; if (k != null) isi += rvKepalaG(I, k, GR[k], 0, true); isi += '<section class="card kv2-list">'; b = true; }
      isi += '<div class="kvt-hr kvq-hr' + (dipilih(o) ? ' pilih' : '') + '" role="button" tabindex="0" data-a="rvLaci" data-v="' + x.n + '">' + rvJudul(I, o) + '<span class="kvt-hj">' + jmlT(o) + '<small class="' + (W[2] === 'merah' ? 't-err' : W[2] === 'kuning' ? 't-warn' : 't-muted') + '">' + tglPendek(x.tgl).replace(/ \d\d$/, '') + ' · ' + W[1] + '</small></span></div>' + (T ? '<div class="kvq-t">' + T + '</div>' : ''); });
    h += (L.length ? isi + '</section>' : luar.length ? '' : '<section class="card">' + kosong + '</section>') + luar.map(([j, L2]) => '<div class="kvt-hh">' + j + ' · ' + L2.length + '</div><section class="card kv2-list">' + L2.map((z) => '<div class="kvq-t">' + z + '</div>').join('') + '</section>').join('') + lagi;
  } else {
    const semua = L.length && L.every(dipilih), th = (k, lab, c) => { const u = tF().urut, on = u.startsWith(k); return '<th class="' + (c || '') + (on ? ' kvt-on' : '') + '" aria-sort="' + (on ? (/-$/.test(u) ? 'descending' : 'ascending') : 'none') + '"><button class="kvt-th" data-a="tUrut" data-v="' + k + '">' + lab + ' <i>' + (on ? (/-$/.test(u) ? '↓' : '↑') : '↕') + '</i></button></th>'; };
    const baris = (o) => { const x = o.x, k = I.K[x.n], T = rvTindak(I, x), kt = ket(o), p = dipilih(o);
      return '<tr class="click kvt-r' + (p ? ' pilih' : '') + (S.rU === x.n ? ' sel' : '') + (T && !rvPelL(I, x).length ? ' kvq-ada' : '') + '" data-a="rvLaci" data-v="' + x.n + '"><td><button class="cbx' + (p ? ' on' : '') + '" data-a="tPilih" data-v="' + esc(ids(o)) + '" aria-label="Pilih baris" aria-pressed="' + p + '"></button></td><td class="kvt-tgl"><b>' + tglPendek(x.tgl) + '</b><small>' + hariT(x.tgl) + '</small></td><td><span class="kvt-j">' + rvJudul(I, o) + '</span></td>' +
        '<td class="kv-cb"><span title="' + esc(x.cb) + '">' + esc(KV.rapi(x.cb)) + '</span>' + (kt ? '<span class="sm t-muted">' + (rvPelL(I, x).length ? rvBadgeP(rvPelL(I, x)[0].r) + ' ' : '') + esc(kt) + '</span>' : '') + '</td>' + (sp ? '' : '<td><span class="kvt-ak">' + (o.t.pindah ? pindahDua(o).map((a) => logoAkun(a, 26)).join('<i>→</i>') : logoAkun(x.akun, 26) + '<span class="ell">' + esc(x.akun) + '</span>') + '</span></td>') + '<td class="r">' + jmlT(o) + '</td><td class="kvt-st">' + pillSt(o.st) + '</td></tr>' +
        (k && k.jenis === 'pecah' && bisaUbah(I, x) && (!x.ada || rvUbahK(I, x)) ? vPecahB(x) : '') + (T ? '<tr class="kvt-part kvq-tr' + (rvPelL(I, x).length ? ' kvq-pl' : '') + '"><td colspan="2"></td><td colspan="' + (kol - 2) + '"><div class="kvq-t">' + T + '</div></td></tr>' : ''); };
    h += '<section class="card kv3-koran"><div class="tbsc"><table class="tb kv3-ktb kvt-tb kvq-tb"><colgroup><col style="width:40px"><col style="width:92px"><col style="width:' + (sp ? 38 : 32) + '%"><col>' + (sp ? '' : '<col style="width:150px">') + '<col style="width:' + (sp ? 130 : 142) + 'px"><col style="width:' + (sp ? 158 : 172) + 'px"></colgroup><thead><tr><th><button class="cbx' + (semua ? ' on' : '') + '" data-a="tPilih" data-v="' + esc(L.map(ids).join(',')) + '"' + (L.length ? '' : ' disabled') + ' aria-label="Pilih semua baris"></button></th>' + th('tgl', 'Tgl') + th('kat', 'Transaksi') + '<th>Catatan bank · keterangan</th>' + (sp ? '' : th('akun', 'Akun')) + th('jml', 'Jumlah', 'r') + '<th>Status</th></tr></thead><tbody class="' + (S.anim.data ? 'kv-ganti' : '') + '">' +
      L.map((o, i) => { const k = kepG(o, i); return (k != null ? rvKepalaG(I, k, GR[k], kol, false) : '') + baris(o); }).join('') + luar.map(([j, L2]) => '<tr class="kvt-mg"><td></td><td colspan="' + (kol - 1) + '"><b>' + j + '</b> <span class="t-muted">' + L2.length + '</span></td></tr>' + L2.map((z) => '<tr class="kvt-part kvq-tr kvq-pl"><td></td><td colspan="' + (kol - 1) + '"><div class="kvq-t">' + z + '</div></td></tr>').join('')).join('') + '</tbody></table>' + (L.length || luar.length ? '' : kosong) + '</div>' + lagi + '</section>';
  }
  return h + rvPeriksaDL() + (sel.size ? vMassalR(I) : kunci && !semuaD ? '' : vSimpanRv(I));
}

/* ---------- pilih banyak ---------- */
function vMassalR(I) {
  const T = rvPilihan(I), M = S.tM || (S.tM = { aksi: '' }), j = (p) => T.filter((x) => x.pos === p).reduce((s, x) => s + x.jml, 0), pos = j('Keluar') && j('Masuk') ? '' : j('Masuk') ? 'Masuk' : 'Keluar', nS = rvSaringT({}).length, b = (a, lab) => '<button class="btn' + (M.aksi === a ? ' pri' : '') + '" data-a="tmAksi" data-v="' + a + '">' + lab + '</button>', ok = (dis) => '<button class="btn pri" data-a="rmJalan"' + (dis ? ' disabled' : '') + '>Terapkan</button>';
  const isi = M.aksi === 'subjek' ? (pos ? pemilih('tMass', 0, pos, M.v || '', '', diHP2() ? 'full' : 340, 'pecah', '— pilih kategori —') + ok(!M.v) : '<span class="t-warn">Pilihan berisi uang masuk dan keluar sekaligus. Pilih yang searah, atau saring dulu Keluar/Masuk.</span>')
    : M.aksi === 'merch' ? '<input type="text" data-i="tmTeks" list="kv4-dlm" value="' + esc(M.teks || '') + '" placeholder="Merchant (kosong = hapus merchant)" aria-label="Merchant">' + ok()
    : M.aksi === 'tag' ? '<input type="text" data-i="tmTeks" list="kvt-dlrv" value="' + esc(M.teks || '') + '" placeholder="Tag, dipisah spasi" aria-label="Tag" autocapitalize="none">' + ok()
    : M.aksi === 'ket' ? '<input type="text" data-i="tmTeks" value="' + esc(M.teks || '') + '" placeholder="Keterangan (kosong = hapus)" aria-label="Keterangan">' + ok()
    : M.aksi === 'pinj' ? '<select data-i="tmPinj" aria-label="Pinjaman"><option value="">— lepas dari pinjaman —</option>' + S.D.pinj.map((p) => '<option value="' + esc(p.id) + '"' + (M.pinj === p.id ? ' selected' : '') + '>' + esc(p.nama) + ' · ' + p.jenis.toLowerCase() + '</option>').join('') + '</select><span class="t-muted kvt-mket">subjek yang bukan subjek pinjaman ikut diganti</span>' + ok()
    : M.aksi === 'pindah' ? '<select data-i="tmAkun" aria-label="Akun tujuan"><option value="">— pindah ke akun… —</option>' + optAkun(M.akun || '') + '</select>' + ok(!M.akun) : '';
  return '<section class="card pad kv-simpan kvt-massal"><span><b>' + T.length + ' dipilih</b>' + (j('Keluar') ? ' <span class="num kv4-min">−' + rp(j('Keluar')) + '</span>' : '') + (j('Masuk') ? ' <span class="num kv4-plus">+' + rp(j('Masuk')) + '</span>' : '') + (T.length < nS ? ' <button class="kv4-link kvt-link" data-a="tPilihSemua">pilih semua ' + nS + '</button>' : '') + '</span><span class="kv-kanan">' + b('subjek', 'Kategori') + b('merch', 'Merchant') + b('ket', 'Keterangan') + b('tag', 'Tag') + (S.D.pinj.length ? b('pinj', 'Pinjaman') : '') + b('pindah', 'Pindah ke akun') + '<button class="btn" data-a="tBatalPilih">Batal</button></span>' + (isi ? '<div class="kvt-missi">' + isi + '</div>' : '') + '</section>';
}
/* terapkan ke draf (I.K); dilewati: bulan terkunci, arah beda, dipecah */
function rvMassal(I, xs, M, teks) {
  let n = 0; const v = M.aksi === 'subjek' ? M.v : M.aksi === 'pindah' ? 'P:' + M.akun : '', a = v.startsWith('A:') ? S.D.angBy[v.slice(2)] : null;
  xs.forEach((x) => { if (!bisaUbah(I, x)) return; const k = I.K[x.n];
    if (a && a.pos === x.pos && rvSetKat(I, x, v)) { n++; return; }
    if (v) { if ((a && a.pos !== x.pos) || (M.aksi === 'pindah' && M.akun === x.akun) || (k && k.jenis === 'pecah')) return; const m = merchDi(I, x.n), c = kDari(v, x, { merch: m, merchId: (merchAda(m) || {}).id || '' }); if (!c) return; I.K[x.n] = c; }
    else if (M.aksi === 'merch') { pakaiMerch(I, [x.n], teks); I.merchBaru[x.n] = false; }
    else if (M.aksi === 'tag') rvSetIsi(x, 'tag', KVT.gabungTag(rvIsi(x, 'tag'), teks));
    else if (M.aksi === 'ket') rvSetIsi(x, 'ket', teks);
    else if (M.aksi === 'pinj') { if (k && (k.jenis === 'Pindah' || k.jenis === 'tautkan')) return; rvPinj(I, x, M.pinj || ''); } else return;
    n++; });
  return n;
}

/* ---------- laci satu baris ---------- */
function vLaciR() {
  const I = S.trx, x = I && I.L[S.rU]; if (!x) { S.rU = null; return ''; }
  const PL = rvPelL(I, x), o = rvItem(I, x), k = rvKat(I, x), ed = bisaUbah(I, x), hp = diHP2(), i = (S.rNav || []).indexOf(x.n), J = k && k.jenis !== 'lewati' ? judulT(o) : { ik: '<span class="ico l kvq-q">?</span>', j: k ? 'Dilewati dulu' : 'Pilih kategori' }, T = rvTindak(I, x), pd = o.t.pindah, atr = I.merchBaru[x.n] && k && k.angId && !pd && k.jenis !== 'pecah', kv = D0(x.kvId), info = (l, v) => '<div><span>' + l + '</span><b>' + v + '</b></div>';
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="rvLaciTutup"></div><aside class="drawer kv-laci kvt-laci' + S.drAnim + '" role="dialog" aria-label="Baris koran"><div class="dr-h">' + (hp ? '<button class="ib" data-a="rvLaciTutup" aria-label="Kembali">‹</button>' : J.ik) + '<div style="flex:1;min-width:0"><b class="kv-judul ell" style="display:block">' + J.j + '</b><div class="t-muted ell">' + esc(MZ.tglLabel(x.tgl)) + (pd ? '' : ' · ' + esc(x.akun)) + '</div></div>' +
    '<button class="ib" data-a="rvLaciGeser" data-v="-1"' + (i > 0 ? '' : ' disabled') + ' aria-label="Baris sebelumnya">↑</button><button class="ib" data-a="rvLaciGeser" data-v="1"' + (i >= 0 && i < S.rNav.length - 1 ? '' : ' disabled') + ' aria-label="Baris berikutnya">↓</button>' + (hp ? '' : '<button class="ib" data-a="rvLaciTutup" aria-label="Tutup">✕</button>') + '</div>' +
    '<div class="dr-s kv4-fs"><div class="kvt-besar">' + jmlT(o) + '<span>' + pillSt(o.st, 0) + '</span></div>' + (T && PL.length < 2 ? '<div class="kv2-info kvt-awas"><div class="kvq-t">' + T + '</div></div>' : '') + '<div class="kvt-cb"><span>Catatan bank</span>' + esc(KV.rapi(x.cb)) + '</div>' +
    '<section class="kv4-kartu"><h3>' + (o.parts ? 'Pecahan' : 'Kategori') + '</h3>' + (!ed ? '<b>' + J.j + '</b>' : PL.length > 1 ? rvPelBaris(PL) : o.parts ? '<div class="kvq-pc">' + isiPecahB(x) + '</div>' : pemilih('rowPilih', x.n, x.pos, nilaiK(k), x.akun, 'full', 'bisaPecah')) +
    (PL.length ? '<div class="kvt-cb" style="margin-top:10px"><span>Dari ' + esc(PL[0].r.sumber) + ' · ikut disimpan</span>' + PL.map((z) => esc([z.r.ket, z.r.merch].filter(Boolean).join(' · '))).join('<br>') + '</div><button class="btn" style="margin-top:10px" data-a="kvcAksi" data-k="' + esc(PL[0].r.id) + '" data-v="lewati">Jangan pakai rincian ini</button>' : '') +
    (ed ? '<div class="kv4-grid" style="margin-top:10px">' + (PL.length ? '' : fT('Merchant', '<input type="text" list="kv4-dlm" data-i="rvMerch" data-n="' + x.n + '" value="' + esc(pd ? rvIsi(x, 'merch') : merchDi(I, x.n)) + '" placeholder="opsional" autocomplete="off">', '', pd || o.parts || !S.D.pinj.length ? 'kv4-span' : '')) +
      (!pd && !o.parts && S.D.pinj.length ? fT('Pinjaman', '<select data-i="rvIsi" data-k="pinj" data-n="' + esc(x.kvId) + '"><option value="">—</option>' + S.D.pinj.map((p) => '<option value="' + esc(p.id) + '"' + (rvIsi(x, 'pinj') === p.id ? ' selected' : '') + '>' + esc(p.nama || p.id) + '</option>').join('') + '</select>', '', PL.length ? 'kv4-span' : '') : '') +
      (PL.length ? '' : fT('Keterangan', '<input type="text" data-i="rvIsi" data-k="ket" data-n="' + esc(x.kvId) + '" value="' + esc(rvIsi(x, 'ket')) + '" placeholder="catatan sendiri, mis. untuk siapa" autocomplete="off">', '', 'kv4-span')) +
      fT('Tag', '<input type="text" list="kvt-dlrv" data-i="rvIsi" data-k="tag" data-n="' + esc(x.kvId) + '" value="' + esc(rvIsi(x, 'tag')) + '" placeholder="mis. mudik2026 kantor" autocapitalize="none" autocomplete="off">', '', 'kv4-span') + '</div>' : '') +
    (atr && ed ? '<label class="kv-cek kv4-atr"><input type="checkbox" data-i="rvAturan" data-n="r' + x.n + '"' + (I.aturanOff['r' + x.n] ? '' : ' checked') + '> ingat untuk impor berikutnya · kata kunci <input type="text" class="kv4-kata" title="; = atau · + = dan · batas nominal di ujung, mis. -&lt;=20rb" data-i="rvKata" data-n="r' + x.n + '" value="' + esc(I.kata['r' + x.n] != null ? I.kata['r' + x.n] : IMPOR.kataUsul(x.cb)) + '"></label>' : '') + '</section>' +
    '<section class="kv4-kartu"><h3>Dari koran <small>· terkunci</small></h3><div class="kvt-info">' + info('Tanggal', esc(MZ.tglLabel(x.tgl))) + info(pd ? 'Dari → ke' : 'Akun', pd ? J.j : esc(x.akun)) + info('Jumlah', rp(x.jml)) + info('Baris koran', esc(kv.file || x.doc)) + '</div></section></div>' +
    '<div class="catft">' + (x.ada ? '<button class="btn" data-a="rvTrx" data-v="' + esc(x.ada[0].id) + '" style="margin-right:auto">Bukti &amp; lainnya…</button>' : '<span class="t-muted sm" style="margin-right:auto">Disimpan lewat tombol Simpan</span>') + '<button class="btn pri" data-a="rvLaciTutup">Selesai</button></div></aside>';
}
const D0 = (kvId) => S.D.konvBy[kvId] || {};

/* pilihan yang belum disimpan jadi draf dulu, jadi memasangkan pindah tidak perlu menunggu Simpan; hanya yang tidak bisa jadi draf yang menahan */
function rvTahan() {
  const I = S.trx; if (S.view !== 'review' || !I) return false; rvDraf();
  return I.L.some((x) => { const k = I.K[x.n]; if (!k || tandaK(k) === tandaK(I.K1[x.n])) return false; return k.ulang || k.jenis === 'tautkan' || (k.bagian || [k]).some((b) => b.angId && (S.D.angBy[b.angId] || {})._baru); });
}
Object.assign(A, {
  rvSaring(el) { const I = S.trx; I.saring = el.dataset.v; I._sar = null; S.tSelR = new Set(); S.anim.data = true; },
  rvPenuh() { S.trx.penuh = true; },
  rvLaci(el, ev) { if (ev && ev.target && ev.target.closest('.pkpop,input,select,label')) return; S.rU = +el.dataset.v; S.pk = null; },
  rvLaciTutup() { S.rU = null; S.pk = null; },
  rvLaciGeser(el) { const n = S.rNav[S.rNav.indexOf(S.rU) + +el.dataset.v]; if (n != null) S.rU = n; S.pk = null; },
  rmJalan() { const I = S.trx, M = S.tM, i = document.querySelector('[data-i="tmTeks"]'), xs = rvPilihan(I), n = rvMassal(I, xs, M, i ? i.value.trim() : ''); if (!n) return pesan('Tidak ada baris yang bisa diubah (bulannya terkunci, atau arah uangnya beda dengan pilihan itu).', true); S.tM = null; S.tSelR = new Set(); pesan(n + ' baris diisi' + (n < xs.length ? ', ' + (xs.length - n) + ' dilewati' : '') + '. Tinggal Simpan.'); }
});
