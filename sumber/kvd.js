/* ===== KVD · sementara & talangan bertemu koran (uji) — logika murni, tanpa DOM/jaringan =====
   Dua hal yang berbeda:
   SEMENTARA — catatan sendiri di akun yang korannya belum ada. Selalu menunggu koran: begitu ada baris koran dengan akun & nominal sama,
     selisih ≤ HARI_COCOK (dan kategori sama bila baris koran itu sudah berkategori) → jadi satu, Terverifikasi (KVD.rencanaSementara, JALUR).
   DITALANGI — biaya yang dibayar orang lain; tidak pernah punya baris koran sendiri. Yang ada di koran adalah PEMBAYARANNYA:
     satu baris koran bulat "Bayar hutang" bertanda pinjaman ↔ total Terima (TLM, satu kelompok atau keduanya) atau satu biaya, nominal persis.
     Begitu berpasangan, biaya talangannya berstatus Terverifikasi. Hubungannya DIHITUNG (KVD.tlg), tidak disimpan: baris koran diubah → status ikut kembali. */
const KVD = {};
KVD.samaSubjek = function (D, x, y) {
  if (!x || !y) return false; if (x === y) return true; const a = D.angBy[x], b = D.angBy[y]; if (!a || !b) return false;
  return a.pos === b.pos && MZ.norm(a.kat) === MZ.norm(b.kat) && MZ.norm(a.subj) === MZ.norm(b.subj) && (!a.obj || !b.obj);
};
/* catatan bank / merchant menyebut pemberi talangan (aturan penerima, atau nama pinjamannya) */
KVD.kePemberi = function (D, k, pinj) {
  const p = D.pinj.find((q) => q.id === pinj); if (!p) return false; const kn = k.cb && KVL.kenal(D, k.cb, k.tgl), n = MZ.norm(p.nama); if (kn && (kn.p.pinj === pinj || MZ.norm(kn.p.nama) === n)) return true;
  const rapi = (s) => ' ' + MZ.norm(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '; return n.length >= 4 && rapi((k.cb || '') + ' ' + (k.merch || '')).indexOf(rapi(n)) >= 0;
};
/* baris koran Keluar yang sudah bertransaksi, pecahan dihitung satu */
KVD.item = function (D) {
  if (D._kvdI) return D._kvdI; const G = {};
  D.trx.forEach((t) => { if (t.kvId && t.pos === 'Keluar' && KVB.sah(D, t)) (G[t.kvId] = G[t.kvId] || []).push(t); });
  return (D._kvdI = Object.keys(G).filter((k) => !G[k].some((t) => t.pindah || t.biayaTf)).map((k) => ({ kvId: k, t: G[k][0], rows: G[k], tgl: G[k][0].tgl, cb: G[k][0].cb, merch: G[k][0].merch, akun: G[k][0].akun, jml: G[k].reduce((s, t) => s + t.jml, 0) })));
};
/* satuan talangan yang bisa dibayar: semua biaya sebulan · satu kelompok (Terima) · satu biaya */
KVD.satuan = function (D) {
  if (D._kvdS) return D._kvdS; const G = {}, out = [];
  D.trx.forEach((t) => { if (KVL.biayaTlg(t) && t.idPinjaman && t.jml > 0) { const k = t.idPinjaman + '|' + (t.bln || KV.ymAng(t.tgl)) + '|' + (t.rekon || MZ.ymOfTgl(t.tgl)); (G[k] = G[k] || []).push(t); } });
  const buat = (k, L, tk) => { const m = k.split('|'); out.push({ id: k + '|' + tk, pinj: m[0], bln: m[1], L, jml: L.reduce((s, t) => s + t.jml, 0), tgl: L.reduce((s, t) => (t.tgl > s ? t.tgl : s), ''), awal: L.reduce((s, t) => (t.tgl < s ? t.tgl : s), L[0].tgl) }); };
  Object.keys(G).forEach((k) => { const L = G[k], K = ['B', 'H'].map((x) => [x, L.filter((t) => KVL.kelompokK(t.id) === x)]).filter((x) => x[1].length); buat(k, L, 'semua'); if (K.length > 1) K.forEach(([x, l]) => { if (l.length) buat(k, l, x); }); if (L.length > 1) L.forEach((t) => { if (!K.some((x) => x[1].length === 1 && x[1][0] === t && K.length > 1)) buat(k, [t], t.id); }); });
  return (D._kvdS = out);
};
/* selisih hari ke rentang tanggal biayanya (0 bila di dalamnya) */
KVD.hari = (u, tgl) => (tgl >= u.awal && tgl <= u.tgl ? 0 : Math.min(Math.abs(MZ.hariSelisih(u.tgl, tgl)), Math.abs(MZ.hariSelisih(u.awal, tgl))));
/* pasangkan satu-satu: selisih hari terkecil dulu, lalu satuan yang lebih besar; satu biaya hanya sekali */
KVD.pilih = function (P) {
  const pk = new Set(), out = []; P.sort((a, b) => a.hari - b.hari || b.u.L.length - a.u.L.length || a.o.tgl.localeCompare(b.o.tgl)).forEach((p) => { if (pk.has(p.o.kvId) || p.u.L.some((t) => pk.has(t.id))) return; pk.add(p.o.kvId); p.u.L.forEach((t) => pk.add(t.id)); out.push(p); }); return out;
};
KVD.bayar = (D, o, pinj) => o.rows.every((t) => t.idPinjaman === pinj && MZ.subjPinjaman(D.angBy[t.angId]));
/* yang sudah berpasangan → { s: { idBiaya|idTerima: pasangan }, k: { kvId: pasangan } } */
KVD.tlg = function (D) {
  if (D._kvdT) return D._kvdT; const s = {}, k = {}, P = [], I = KVD.item(D).filter((o) => o.rows[0].idPinjaman);
  KVD.satuan(D).forEach((u) => I.forEach((o) => { if (o.jml !== u.jml || !KVD.bayar(D, o, u.pinj)) return; const hari = KVD.hari(u, o.tgl); if (hari <= ATURAN.HARI_TALANGAN) P.push({ u, o, hari }); }));
  KVD.pilih(P).forEach((p) => { p.u.L.forEach((t) => { s[t.id] = p; }); k[p.o.kvId] = p; });
  // baris Terima: terverifikasi bila semua biayanya sudah
  D.trx.forEach((t) => { if (!KVL.terima(t)) return; const X = KVL.rincianTerima(D, t), L = X ? X.G.find((g) => g.k === X.kel).L : []; if (L.length && L.every((x) => s[x.id])) s[t.id] = s[L[0].id]; });
  return (D._kvdT = { s, k });
};
/* yang belum: calon baris koran per satuan. yakin = boleh otomatis: nominal persis dan
   (≤ 7 hari & koran menyebut pemberinya / sudah "Bayar hutang" tanpa pinjaman) atau (≤ 3 hari & kategori/pecahannya sama dengan talangannya) */
KVD.calon = function (D) {
  if (D._kvdC) return D._kvdC; const T = KVD.tlg(D), C = [];
  const U = KVD.satuan(D).filter((u) => !u.L.some((t) => T.s[t.id])), I = KVD.item(D).filter((o) => !T.k[o.kvId]);
  U.forEach((u) => I.forEach((o) => { if (o.jml !== u.jml) return; const hari = KVD.hari(u, o.tgl); if (hari > ATURAN.HARI_TALANGAN || o.rows.some((t) => t.idPinjaman && t.idPinjaman !== u.pinj)) return;
    const beri = KVD.kePemberi(D, o, u.pinj), hut = o.rows.every((t) => MZ.subjPinjaman(D.angBy[t.angId])), sisa = u.L.slice(), sama = o.rows.every((t) => { const i = sisa.findIndex((x) => KVD.samaSubjek(D, x.angId, t.angId) && (o.rows.length === 1 || u.L.length === 1 || x.jml === t.jml)); if (i < 0) return false; if (o.rows.length > 1) sisa.splice(i, 1); return true; });
    C.push({ u, o, hari, beri, sama, yakin: ((beri || hut) && hari <= ATURAN.HARI_COCOK_TLG) || (sama && hari <= ATURAN.HARI_COCOK) }); }));
  return (D._kvdC = C.sort((a, b) => (b.yakin ? 1 : 0) - (a.yakin ? 1 : 0) || a.hari - b.hari));
};
/* baris koran (utuh atau pecahan) → satu "Bayar hutang" bulat bertanda pinjaman */
KVD.rencanaBayar = function (D, o, pinj, R) {
  R = R || { ubah: [], tambah: [], hapusBaris: [] }; const pj = D.pinj.find((p) => p.id === pinj); if (!pj) throw new Error('Pinjamannya tidak ditemukan.'); KVT.cekKunci(D, o.rows);
  const t = o.rows[0], gab = (f) => [...new Set(o.rows.flatMap((x) => String(x[f] || '').split('\n')).filter(Boolean))].join('\n');
  KVT.set(R, t, Object.assign(KVT.isiAng(KVL.angPinj(D, pj.jenis, 'Keluar')), { 'Id Pinjaman': pj.id, Jumlah: o.jml / 100, 'Jumlah Bersih': o.jml / 100, Keterangan: KVT.polos(t.ket), Bukti: gab('bukti') }, o.rows.some((x) => x.tag) ? { Tag: o.rows.reduce((s, x) => KVT.gabungTag(s, x.tag), '') } : {}), 'bayar talangan');
  o.rows.slice(1).forEach((x) => R.hapusBaris.push({ sheet: 'Transaksi', row: x._r, alasan: 'bayar talangan: pecahan digabung' }));
  return KVT.angBaru(D, R);
};
/* otomatis: hanya yang yakin dan satu-satunya; sudah = { kvId: 1 } yang pernah dipasangkan otomatis (kalau diubah lagi oleh pengguna, tidak dipaksa) */
KVD.otomatis = function (D, sudah) {
  const Y = KVD.calon(D).filter((c) => c.yakin && !(sudah && sudah[c.o.kvId]) && !c.o.rows.some((t) => KV.terkunci(D, t.akun, t.rekon))), n = {};
  Y.forEach((c) => { n[c.o.kvId] = n[c.o.kvId] || new Set(); n[c.o.kvId].add(c.u.pinj); });
  const L = KVD.pilih(Y.filter((c) => n[c.o.kvId].size === 1)); if (!L.length) return null;
  const R = { ubah: [], tambah: [], hapusBaris: [] }; L.forEach((c) => KVD.rencanaBayar(D, c.o, c.u.pinj, R)); return { R, L };
};

/* ---------- sementara ---------- */
KVD.rencanaSementara = function (D, waktu) {
  const M = KVB.pisah(D).manual.filter((t) => !t.pindah && t.jml > 0 && t.akun !== KVL.TLG && D.koranAkun[t.akun] && !KV.terkunci(D, t.akun, t.rekon) && D.angBy[t.angId]); if (!M.length) return null;
  const pk = new Set(), hari = (a, b) => Math.abs(MZ.hariSelisih(a.tgl, b.tgl)), R = { ubah: [], tambah: [], hapusBaris: [] }; let n = 0;
  // 1. baris koran yang belum bertransaksi: catatannya ditautkan (jalur yang sama dengan Kategorikan)
  const X = [], K = {}, Q = KVB.antrean(D, {}).L;
  Q.forEach((x) => { const pos = x.pos || (x.sen > 0 ? 'Masuk' : 'Keluar'), jml = x.jml || Math.abs(x.sen), m = M.filter((t) => !pk.has(t.id) && t.akun === x.akun && t.pos === pos && t.jml === jml && hari(t, x) <= ATURAN.HARI_COCOK).sort((a, b) => hari(a, x) - hari(b, x))[0]; if (!m) return;
    pk.add(m.id); X.push(x); K[x.n] = { tier: 'tautkan', jenis: 'tautkan', trxId: m.id, r: m._r, angId: m.angId, akunPindah: '', merch: m.merch || '', jmlLama: null }; });
  if (X.length) { const r = KVB.rencana(D, X, K, null, [], waktu || ''); R.ubah.push(...r.ubah); R.tambah.push(...r.tambah); R.hapusBaris.push(...r.hapusBaris); n += X.length; }
  // 2. baris koran yang sudah dikategorikan sendiri: kategori juga harus sama; catatannya dilebur ke baris koran.
  //    Hanya bila koran sudah mencakup tanggal catatan — kalau belum, barisnya sendiri mungkin masih akan datang.
  const by = {}; D.trx.forEach((t) => { if (t.kvId && !t.pindah && KVB.sah(D, t) && !KVT.pecahan(D, t)) (by[t.akun + '|' + t.pos + '|' + t.jml] = by[t.akun + '|' + t.pos + '|' + t.jml] || []).push(t); });
  M.forEach((t) => { if (pk.has(t.id) || !KVT.tercakup(D, t.akun, t.tgl)) return;
    const k = (by[t.akun + '|' + t.pos + '|' + t.jml] || []).filter((x) => !pk.has(x.id) && hari(x, t) <= ATURAN.HARI_COCOK && KVD.samaSubjek(D, t.angId, x.angId) && (t.idPinjaman || '') === (x.idPinjaman || '') && !KV.terkunci(D, x.akun, x.rekon)).sort((a, b) => hari(a, t) - hari(b, t))[0]; if (!k) return;
    pk.add(t.id); pk.add(k.id); KVD.lebur(D, R, t, k); n++; });
  return n ? { R: KVT.angBaru(D, R), n } : null;
};
/* catatan t dilebur ke baris koran k: isian yang kosong di baris koran diambil dari catatan */
KVD.lebur = function (D, R, t, k) {
  const V = {}, a = D.angBy[t.angId], b = D.angBy[k.angId], kt = KVT.polos(t.ket);
  if (a && b && a.obj && !b.obj) Object.assign(V, KVT.isiAng(a));
  if (t.merch && !k.merch) Object.assign(V, { Merchant: t.merch, 'Merchant Id': t.merchId || '' });
  if (kt && !k.ket) V.Keterangan = kt;
  if (t.bukti) V.Bukti = [...new Set((k.bukti || '').split('\n').concat(t.bukti.split('\n')).filter(Boolean))].join('\n');
  if (t.tag) V.Tag = KVT.gabungTag(k.tag, t.tag);
  if (t.bln && t.bln !== KV.ymAng(t.tgl) && k.bln === KV.ymAng(k.tgl)) V['Bulan Transaksi'] = t.bln;
  KVT.set(R, k, V, 'catatan sementara dilebur'); R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'sudah ada di koran ' + k.akun });
};

/* Kategorikan: baris koran yang nominalnya persis talangan yang belum dibayar → usul "Bayar hutang" bulat (menang atas pecahan aturan penerima).
   Menyebut pemberinya ≤ 7 hari = langsung; selain itu (≤ 3 hari) hanya diusulkan, tetap ditinjau. */
if (typeof KVB !== 'undefined' && !KVB._kvd) { const k0 = KVB.klasifikasi; KVB._kvd = 1; KVB.klasifikasi = function (D, L) { const U = k0.apply(this, arguments); try { KVD.usulKlasifikasi(D, L, U); } catch (e) { console.error(e); } return U; }; }
KVD.usulKlasifikasi = function (D, L, U) {
  const T = KVD.tlg(D), S = KVD.satuan(D).filter((u) => !u.L.some((t) => T.s[t.id])); if (!S.length) return; const P = [];
  L.forEach((x) => { const u = U[x.n]; if (x.pos !== 'Keluar' || (u && (u.jenis === 'tautkan' || (u.jenis === 'Pindah' && D.koranAkun[u.akunPindah])))) return;
    S.forEach((s) => { if (s.jml !== x.jml) return; const hari = KVD.hari(s, x.tgl), beri = KVD.kePemberi(D, x, s.pinj); if (hari <= (beri ? ATURAN.HARI_COCOK_TLG : ATURAN.HARI_COCOK) && (beri || !u || u.tier === 'ragu')) P.push({ u: s, o: { kvId: x.n, tgl: x.tgl }, hari, beri, x }); }); });
  KVD.pilih(P).forEach((p) => { const pj = D.pinj.find((q) => q.id === p.u.pinj), a = pj && KVL.angPinj(D, pj.jenis, 'Keluar'); if (!a) return;
    U[p.x.n] = { tier: p.beri ? 'aturan' : 'ragu', jenis: 'Keluar', angId: a.id, idPinjaman: pj.id, merch: pj.nama, merchId: '', why: 'nominalnya sama dengan talangan ' + pj.nama + ' ' + MZ.ymLabel(p.u.bln, 1) + ' (' + p.u.L.length + ' biaya) → bayar hutang' + (p.beri ? '' : ' — cek') }; });
};
