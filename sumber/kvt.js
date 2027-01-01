/* ===== KVT · menu Transaksi (uji) — logika murni, tanpa DOM/jaringan; bisa diuji di Node =====
   Diambil dari v8.6 (trxFilter, cariNominal, gabungPecah, catatSimpan, trxPecahSimpan, form trx, aksi massal, parseCepat) lalu dirapikan:
   - status dihitung dari tautan SAH ke koran (KVB.sah), bukan dari isi kolom Konversi Item Id saja
   - pindah = 2 baris di sheet, tampil 1 baris "A → B"; pecahan = beberapa baris, tampil 1 baris
   - semua perubahan = rencana tulis R {ubah, tambah, hapusBaris}; bulan yang dikunci menolak perubahan apa pun
   - baris dari koran: tanggal, akun, nominal tidak bisa diubah & tidak bisa dihapus */
const KVT = {};
KVT.RE_PECAH = / ?\(pecahan (\d+)\/(\d+)\)\s*$/;
KVT.polos = (s) => String(s || '').replace(KVT.RE_PECAH, '').trim();
/* ---------- tag: kata bebas di kolom opsional "Tag" sheet Transaksi (dipisah koma) — HANYA untuk mencari & menyaring,
   tidak dipakai anggaran, tagihan, atau laporan mana pun. Huruf kecil, tanpa spasi: "#mudik2026, kantor". */
if (typeof MZ !== 'undefined' && MZ.SCHEMA && !MZ.SCHEMA.Transaksi.includes('Tag')) { MZ.SCHEMA.Transaksi.push('Tag'); (MZ.KOLOM_OPSIONAL.Transaksi = MZ.KOLOM_OPSIONAL.Transaksi || []).push('Tag');
  const b3 = MZ.bangun; MZ.bangun = function (raw) { const D = b3.apply(this, arguments), T = D.T.Transaksi, by = {}; if (T.col.Tag == null) return D; D.trx.forEach((t) => { by[t._r] = t; }); T.rows.forEach((r) => { if (by[r._r]) by[r._r].tag = KVT.rapiTag(MZ.str(T, r, 'Tag')); }); return D; }; }
KVT.tagL = (s) => [...new Set(String(s || '').toLowerCase().split(/[\s,;#]+/).map((x) => x.replace(/[^\p{L}\p{N}_-]/gu, '')).filter(Boolean))];
KVT.rapiTag = (s) => KVT.tagL(s).join(', ');
KVT.gabungTag = (a, b) => KVT.rapiTag((a || '') + ',' + (b || ''));
KVT.semuaTag = (D) => { const c = {}; D.trx.forEach((t) => KVT.tagL(t.tag).forEach((x) => { c[x] = (c[x] || 0) + 1; })); return Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b)); };
KVT.STATUS = {
  koran: ['✓✓', 'Terverifikasi', 'hijau', 'Tertaut ke baris rekening koran. Tanggal, akun, dan nominalnya terkunci.'],
  sementara: ['⟳', 'Sementara', 'kuning', 'Belum ada koran yang mencakup tanggalnya. Sudah dihitung di saldo, lalu ditautkan saat koran diimpor.'],
  takada: ['!', 'Tidak di koran', 'merah', 'Koran akun ini sudah mencakup tanggalnya, tetapi catatan ini tidak punya baris di sana — tidak dihitung di saldo.'],
  talangan: ['⇆', 'Ditalangi', 'biru', 'Dibayar dulu oleh orang lain. Jadi Terverifikasi setelah pembayaran hutangnya ada di koran.'],
  tercatat: ['✓', 'Tercatat', 'abu', 'Akun tanpa koran (tunai/tampungan). Catatan manual ini sudah final.'],
  riwayat: ['↺', 'Riwayat', 'abu', 'Sebelum koran pertama — dipakai mengajari kategori otomatis.'],
  lama: ['!', 'Transaksi lama', 'merah', 'Salinan file lama dengan tautan koran yang tidak dikenal — akan dobel.']
};
KVT.TANDA = { subjek: 'Tanpa subjek', pasangan: 'Tanpa pasangan', bukti: 'Ada bukti' };
KVT.URUT_ST = ['lama', 'takada', 'sementara', 'riwayat', 'talangan', 'tercatat', 'koran'];

/* ---------- status & daftar tampil ---------- */
KVT.tercakup = (D, akun, tgl) => D.dok.some((d) => d.akun === akun && d.mulai && d.akhir && d.mulai <= tgl && tgl <= d.akhir);
KVT.status = function (D, t) {
  const b = KVB.pisah(D).batas, dulu = !!b && !!t.tgl && t.tgl < b;
  if (t.kvId) return KVB.sah(D, t) ? 'koran' : dulu ? 'riwayat' : 'lama';
  if (t.akun === KVL.TLG) return KVD.tlg(D).s[t.id] ? 'koran' : 'talangan';   // ditalangi: terverifikasi bila pembayarannya ada di koran
  if (!D.koranAkun[t.akun]) return 'tercatat';
  return dulu ? 'riwayat' : KVT.tercakup(D, t.akun, t.tgl) ? 'takada' : 'sementara';
};
/* sisi lawan pindah: Id Pindah sama, arah berlawanan */
KVT.lawan = (D, t) => {
  if (!D._kvtP) { const m = D._kvtP = {}; D.trx.forEach((x) => { if (x.pindah && x.idPindah) (m[x.idPindah] = m[x.idPindah] || []).push(x); }); }
  return t.pindah && t.idPindah ? (D._kvtP[t.idPindah] || []).filter((x) => x !== t && x.pos !== t.pos) : [];
};
KVT.kunciPecah = (t) => (t.kvId ? 'K:' + t.kvId : KVT.RE_PECAH.test(t.ket || '') ? 'M:' + t.tgl + '|' + t.akun + '|' + t.pos + '|' + t.merch + '|' + t.cb + '|' + KVT.polos(t.ket) : '');
KVT.pecahan = function (D, t) {
  if (!D._kvtG) { const g = D._kvtG = {}; D.trx.forEach((x) => { const k = KVT.kunciPecah(x); if (k) (g[k] = g[k] || []).push(x); });
    const no = (x) => +(KVT.RE_PECAH.exec(x.ket || '') || [0, 1])[1];
    Object.keys(g).forEach((k) => { if (g[k].length < 2) delete g[k]; else g[k].sort((x, y) => no(x) - no(y) || x._r - y._r); }); }
  return D._kvtG[KVT.kunciPecah(t)] || null;
};
/* satu baris tampil = satu transaksi; o = { t, rows, parts?, lawan?, tgl, jml, jenis } */
KVT.daftar = function (D) {
  if (D._kvtL) return D._kvtL;
  const out = [], ada = new Set();
  D.trx.forEach((t) => {
    if (ada.has(t)) return;
    const P = KVT.pecahan(D, t);
    if (P) { P.forEach((x) => ada.add(x)); out.push({ t: P[0], parts: P, rows: P, jml: P.reduce((s, x) => s + x.jml, 0) }); return; }
    const L = KVT.lawan(D, t).filter((x) => !ada.has(x) && x.akun === t.akunPindah);
    if (L.length === 1) { const k = t.pos === 'Keluar' ? t : L[0], m = k === t ? L[0] : t; ada.add(k); ada.add(m); out.push({ t: k, lawan: m, rows: [k, m], jml: k.jml }); return; }
    ada.add(t); out.push({ t, rows: [t], jml: t.jml });
  });
  out.forEach((o) => {
    o.tgl = o.t.tgl; o.jenis = o.t.pindah ? 'Pindah' : o.t.pos; o.st = [...new Set(o.rows.map((x) => KVT.status(D, x)))].sort((a, b) => KVT.URUT_ST.indexOf(a) - KVT.URUT_ST.indexOf(b))[0];
    o.tanda = []; if (o.rows.some((x) => !x.angId || !D.angBy[x.angId])) o.tanda.push('subjek');
    if (o.t.pindah && !o.lawan && !KVT.lawan(D, o.t).length) o.tanda.push('pasangan'); if (o.rows.some((x) => x.bukti)) o.tanda.push('bukti');
  });
  return (D._kvtL = out);
};
KVT.cari = (D, id) => D.trx.find((t) => t.id === id);
KVT.item = (D, t) => KVT.daftar(D).find((o) => o.rows.includes(t));

/* ---------- cari nominal: ">100rb" "<=2jt" "100rb-500rb", atau persis "28rb" / "28.000" (sen) ---------- */
KVT.angkaCari = function (x) {
  const m = String(x).toLowerCase().replace(/^rp\.?/, '').match(/^(\d+(?:[.,]\d+)*)(rb|ribu|k|jt|juta)?$/); if (!m) return null;
  let a = m[1]; const suf = m[2] || ''; if (suf) a = a.replace(',', '.').replace(/\.(?=\d{3}(\D|$))/g, ''); else a = a.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  const v = parseFloat(a) * (/^(rb|ribu|k)$/.test(suf) ? 1e3 : /^(jt|juta)$/.test(suf) ? 1e6 : 1); return isFinite(v) ? Math.round(v * 100) : null;
};
KVT.cariNominal = function (qs) {
  const o = { min: null, max: null, pas: [], alt: [], sisa: '' }, lain = [], N = KVT.angkaCari;
  String(qs || '').trim().split(/\s+/).filter(Boolean).forEach((w) => { let m;
    if ((m = w.match(/^(>=?|<=?|≥|≤)(.+)$/)) && N(m[2]) != null) { const v = N(m[2]); if (/^[>≥]/.test(m[1])) o.min = v + (m[1] === '>' ? 1 : 0); else o.max = v - (m[1] === '<' ? 1 : 0); }
    else if ((m = w.match(/^(.+?)(?:-|–|\.\.)(.+)$/)) && N(m[1]) != null && N(m[2]) != null) { o.min = N(m[1]); o.max = N(m[2]); }
    else if (/^\d{4,}$/.test(w)) o.alt.push({ v: N(w), w });   // angka polos 4+ digit: nominal ATAU bagian teks (nomor akun/HP: "top up 0822233")
    else if (/^(rp\.?)?\d/i.test(w) && /(rb|ribu|k|jt|juta)$|^\d{1,3}([.,]\d{3})+$/i.test(w) && N(w) != null) o.pas.push(N(w));
    else lain.push(w); });
  o.sisa = lain.join(' '); return o;
};

/* ---------- saringan ----------
   f = { yms, jenis, akun[], kat[], sub[], angIds[], merchs[], status[], ids[], min, max, q, urut } */
KVT.F0 = () => ({ jenis: 'Semua', akun: [], kat: [], sub: [], angIds: [], merchs: [], pinjs: [], status: [], tags: [], ids: [], alur: '', min: '', max: '', q: '', urut: 'tgl-' });
KVT.katDi = (D, t) => { const a = D.angBy[t.angId] || {}; return { kat: a.kat || t.kat || '', sub: a.sub || t.sub || '', subj: a.subj || t.subj || '', obj: a.obj || t.obj || '' }; };
KVT.saring = function (D, f, kecuali) {
  const on = (k) => k !== kecuali && f[k] && f[k].length, N = KVT.cariNominal(f.q);
  let min = f.min !== '' && f.min != null ? MZ.sen(f.min) : null, max = f.max !== '' && f.max != null ? MZ.sen(f.max) : null;
  if (N.min != null) min = Math.max(min == null ? -Infinity : min, N.min); if (N.max != null) max = Math.min(max == null ? Infinity : max, N.max);
  const W0 = MZ.norm(N.sisa).split(/\s+/).filter(Boolean), W = W0.filter((w) => w[0] !== '#'), TG = W0.filter((w) => w[0] === '#').flatMap((w) => KVT.tagL(w)), PJ = {};   // #tag = hanya mencari di tag (awal katanya)
  (D.pinj || []).forEach((p) => { PJ[p.id] = p.nama + ' ' + p.jenis; });
  const teks = (t) => { const k = KVT.katDi(D, t); return MZ.norm([k.subj, k.obj, t.merch, t.cb, t.ket, t.akun, t.akunPindah, k.kat, k.sub, PJ[t.idPinjaman] || '', t.tag || ''].join(' ')); };
  const L = [];
  KVT.daftar(D).forEach((o) => {
    if (on('ids') ? !o.rows.some((t) => f.ids.includes(t.id)) : f.yms && !o.rows.some((t) => f.yms.includes(t.bln))) return;
    if (kecuali !== 'jenis' && f.jenis && f.jenis !== 'Semua' && o.jenis !== f.jenis) return;
    if (on('status') && !f.status.some((s) => o.st === s || o.tanda.includes(s))) return;
    const cocok = o.rows.filter((t) => { const k = KVT.katDi(D, t);
      return (!on('akun') || f.akun.includes(t.akun)) && (!on('kat') || f.kat.includes(k.kat)) && (!on('sub') || f.sub.includes(k.kat + '|' + (k.sub || k.subj))) && (!on('angIds') || f.angIds.includes(t.angId)) && (!on('merchs') || f.merchs.includes(t.merch)) && (!on('tags') || KVT.tagL(t.tag).some((x) => f.tags.includes(x))) && (!TG.length || TG.every((g) => KVT.tagL(t.tag).some((x) => x.startsWith(g)))) && (!on('pinjs') || f.pinjs.includes(t.idPinjaman)) && (!f.alur || KVW.kel(D, t).includes(f.alur)); });
    if (!cocok.length) return;
    const nom = [o.jml].concat(o.rows.map((t) => t.jml), o.rows.map((t) => t.bersih));
    if ((min != null || max != null) && !nom.some((v) => (min == null || v >= min) && (max == null || v <= max))) return;
    if (N.pas.length && !N.pas.some((v) => nom.includes(v))) return;
    if (W.length || N.alt.length) { const s = o.rows.map(teks).join(' '), s0 = s.replace(/[\s.\-]/g, '');
      if (W.some((z) => s.indexOf(z) < 0)) return;   // tiap kata harus ada, urutan bebas
      if (N.alt.some((a) => !nom.includes(a.v) && s0.indexOf(a.w) < 0)) return; }
    L.push(Object.assign({}, o, { cocok }));
  });
  const u = f.urut || 'tgl-', kk = u.replace(/[+-]$/, ''), arah = /-$/.test(u) ? -1 : 1;
  const nm = (o) => { const k = KVT.katDi(D, o.t); return { akun: o.t.akun, kat: k.kat + ' ' + k.sub + ' ' + k.subj, merch: o.t.merch || '~' }[kk] || ''; };
  const baru = (x, y) => y.tgl.localeCompare(x.tgl) || String(y.t.kvId || y.t.id).localeCompare(String(x.t.kvId || x.t.id));
  return L.sort((x, y) => (kk === 'tgl' ? -arah * baru(x, y) : kk === 'jml' ? arah * (x.jml - y.jml) || baru(x, y) : arah * nm(x).localeCompare(nm(y), 'id') || baru(x, y)));
};
/* uang keluar/masuk/pindah dari baris yang lolos (refund & pinjaman sesuai v8.6: MZ.arus) */
KVT.arus = function (D, L) { const s = new Set(); L.forEach((o) => (o.jenis === 'Pindah' ? [o.t] : o.cocok || o.rows).forEach((t) => s.add(t))); const A = MZ.arus(D, (t) => s.has(t));
  A.pindah = L.filter((o) => o.jenis === 'Pindah').reduce((x, o) => x + o.jml, 0); return A; };
/* nilai satu dimensi saringan + jumlah barisnya */
KVT.nilaiDim = function (D, f, dim) {
  const c = {}, add = (v) => { if (v !== '' && v != null) c[v] = (c[v] || 0) + 1; };
  KVT.saring(D, f, dim).forEach((o) => { const s = new Set(); if (dim === 'status') [o.st].concat(o.tanda).forEach((x) => s.add(x));
    else if (dim === 'tags') o.cocok.forEach((t) => KVT.tagL(t.tag).forEach((x) => s.add(x)));
    else o.cocok.forEach((t) => { const k = KVT.katDi(D, t); s.add({ akun: t.akun, kat: k.kat, sub: k.kat + '|' + (k.sub || k.subj), angIds: t.angId, merchs: t.merch, pinjs: t.idPinjaman }[dim]); }); s.forEach(add); });
  const lab = (v) => (dim === 'sub' ? [v.split('|')[1] || '(tanpa subkategori)', v.split('|')[0]] : dim === 'angIds' ? (D.angBy[v] ? [D.angBy[v].subj + (D.angBy[v].obj ? ' · ' + D.angBy[v].obj : ''), [D.angBy[v].kat, D.angBy[v].sub].filter(Boolean).join(' › ')] : [v, '']) : dim === 'status' ? [(KVT.STATUS[v] || [])[1] || KVT.TANDA[v] || v, ''] : dim === 'tags' ? ['#' + v, ''] : dim === 'akun' ? [v, (D.akunBy[v] || {}).tipe || ''] : dim === 'pinjs' ? (() => { const p = (D.pinj || []).find((q) => q.id === v); return p ? [p.nama, p.jenis] : [v, '']; })() : [v, '']);
  return [...new Set(Object.keys(c).concat(f[dim] || []))].map((v) => ({ v, n: c[v] || 0, l: lab(v) })).sort((x, y) => ((f[dim] || []).includes(y.v) - (f[dim] || []).includes(x.v)) || y.n - x.n || x.l[0].localeCompare(y.l[0], 'id'));
};
/* rincian: keluar per kategori · masuk per subkategori · pindah per tujuan */
KVT.rincian = function (D, L) {
  const g = (f, kunci) => { const G = {}; L.filter(f).forEach((o) => (o.jenis === 'Pindah' ? [o.t] : o.cocok).forEach((t) => { if (t.biayaTf) return; const [k, nm] = kunci(t), z = G[k] = G[k] || { k, nm, v: 0, n: 0 }; z.v += o.jenis === 'Pindah' ? t.jml : t.bersih; z.n++; })); return Object.values(G).sort((x, y) => y.v - x.v); };
  return { Keluar: g((o) => o.jenis === 'Keluar', (t) => { const k = KVT.katDi(D, t).kat; return [k, k || '(tanpa kategori)']; }),
    Masuk: g((o) => o.jenis === 'Masuk', (t) => { const k = KVT.katDi(D, t); return [k.kat + '|' + k.sub, k.sub || k.subj || '(tanpa subjek)']; }),
    Pindah: g((o) => o.jenis === 'Pindah', (t) => { const a = t.pos === 'Keluar' ? t.akun : t.akunPindah, b = t.pos === 'Keluar' ? t.akunPindah : t.akun; return [a + '|' + b, (a || '?') + ' → ' + (b || '?')]; }) };
};

/* ---------- alat rencana tulis ---------- */
const kvtR = () => ({ ubah: [], tambah: [], hapusBaris: [] });
const KVT_KOL = (t) => ({ Tanggal: t.tgl, 'Bulan Rekon': t.rekon, 'Bulan Transaksi': t.bln, Akun: t.akun, 'Anggaran Id': t.angId, Pos: t.pos, Kategori: t.kat, Subkategori: t.sub, Subjek: t.subj, Objek: t.obj, Kelompok: t.kel, 'Merchant Id': t.merchId, Merchant: t.merch,
  Jumlah: t.jml / 100, 'Biaya Transfer': (t.biaya || 0) / 100, 'Jumlah Bersih': t.bersih / 100, Keterangan: t.ket, 'Catatan Bank': t.cb, 'Akun Pindah': t.akunPindah, Bukti: t.bukti, 'Id Pindah': t.idPindah, 'Id Pinjaman': t.idPinjaman, Tag: t.tag || '', Klaim: t.klaim || '' });
KVT.set = function (R, t, V, alasan) { const l = KVT_KOL(t); Object.keys(V).forEach((k) => { if (String(l[k] == null ? '' : l[k]) !== String(V[k] == null ? '' : V[k])) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: k, lama: l[k], baru: V[k], alasan: alasan || 'transaksi' }); }); };
KVT.isiAng = (a) => ({ 'Anggaran Id': a.id, Kategori: a.kat || '', Subkategori: a.sub || '', Subjek: a.subj || '', Objek: a.obj || '', Kelompok: a.kel || '' });
KVT.cekKunci = function (D, L) { const t = L.find((x) => KV.terkunci(D, x.akun, x.rekon)); if (t) throw new Error(t.akun + ' ' + MZ.ymLabel(t.rekon, 1) + ' dikunci — buka kuncinya dulu (tombol Buka kunci di laci transaksi, atau gembok di kolom Kunci tabel Akun).'); };
KVT.idMerch = (D, nama, angId) => { const L = D.merch.filter((m) => nama && MZ.norm(m.nama) === MZ.norm(nama)); return (L.find((m) => m.angId === angId) || L.find((m) => !m.angId) || L[0] || {}).id || ''; };
/* ejaan merchant disamakan dengan yang sudah ada */
KVT.namaMerch = (D, v) => { const s = String(v || '').replace(/\s+/g, ' ').trim(), n = MZ.norm(s); return !s ? '' : (D.merch.find((m) => MZ.norm(m.nama) === n) || {}).nama || (D.trx.find((t) => t.merch && MZ.norm(t.merch) === n) || {}).merch || s; };
/* subjek baru dari pemilih (_baru) yang dipakai rencana ini → baris Anggaran */
KVT.angBaru = function (D, R) {
  const pakai = new Set(R.ubah.filter((u) => u.kolom === 'Anggaran Id').map((u) => u.baru).concat(R.tambah.filter((t) => t.sheet === 'Transaksi').map((t) => t.values['Anggaran Id'])));
  D.ang.filter((a) => a._baru && pakai.has(a.id)).forEach((a) => R.tambah.unshift({ sheet: 'Anggaran', alasan: 'subjek baru', values: { 'Anggaran Id': a.id, Pos: a.pos, Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj, Kelompok: a.kel } }));
  return R;
};
KVT.baris = function (D, o) {
  const a = D.angBy[o.angId] || {}, ym = MZ.ymOfTgl(o.tgl), b = o.biaya || 0;
  return { sheet: 'Transaksi', alasan: o.alasan || 'catat manual', values: Object.assign({ Id: MZ.uid('T'), Tanggal: o.tgl, 'Bulan Rekon': o.rekon || ym, 'Bulan Transaksi': o.bln || KV.ymAng(o.tgl), Akun: o.akun, Pos: o.pos, 'Merchant Id': KVT.idMerch(D, o.merch, o.angId), Merchant: o.merch || '',
    Jumlah: o.jml / 100, 'Biaya Transfer': b / 100, 'Jumlah Bersih': (o.jml - b) / 100, Keterangan: o.ket || '', 'Catatan Bank': o.cb || '', 'Akun Pindah': o.akunPindah || '', Bukti: o.bukti || '', 'Id Pindah': o.idPindah || '', 'Id Pinjaman': o.pinj || (o.cb && !o.akunPindah ? MZ.tebakPinjaman(D, o.angId, o.merch, o.cb) : '') || '', 'Konversi Item Id': o.kvId || '' }, o.tag ? { Tag: KVT.rapiTag(o.tag) } : {}, KVT.isiAng(a), { 'Anggaran Id': o.angId || '' }) };
};
KVT.hariPindah = (D, a, b) => ([a, b].some((n) => (D.akunBy[n] || {}).jenis === 'kartu') ? KV.HARI_PINDAH_KARTU : KV.HARI_PINDAH);
/* baris yang sudah ada dan cocok menjadi satu sisi pindah: akun, arah, nominal sama; belum berpasangan; baris koran didahulukan */
KVT.sisiAda = function (D, o) {
  const hari = KVT.hariPindah(D, o.akun, o.lawan);
  return D.trx.filter((t) => t !== o.kecuali && t.akun === o.akun && t.pos === o.pos && (t.jml === o.jml || t.bersih === o.jml) && Math.abs(MZ.hariSelisih(t.tgl, o.tgl)) <= hari && !KVT.pecahan(D, t) && KVT.status(D, t) !== 'lama' &&
    (!t.pindah || (!KVT.lawan(D, t).filter((x) => x !== o.kecuali).length && (!t.akunPindah || t.akunPindah === o.lawan))))
    .sort((x, y) => (y.kvId ? 1 : 0) - (x.kvId ? 1 : 0) || (y.pindah ? 1 : 0) - (x.pindah ? 1 : 0) || Math.abs(MZ.hariSelisih(x.tgl, o.tgl)) - Math.abs(MZ.hariSelisih(y.tgl, o.tgl)))[0] || null;
};
/* isu pindah "pasangan tidak ketemu": baris koran akun lawan yang mungkin pasangannya (arah berlawanan, ≤ 10 hari,
   yang keluar ≥ yang masuk, selisih ≤ maks(25.000, 5%) = biaya transfer), belum dipakai pasangan lain. P = hasil KV.pindah */
KVT.calonPasangan = function (D, P, p) {
  const k = p.kKeluar || p.kMasuk, keluar = !!p.kKeluar, n = keluar ? k.debet : k.kredit, dip = new Set(); P.forEach((x) => { if (x.status === 'lengkap') [x.kKeluar, x.kMasuk].forEach((y) => y && dip.add(y.id)); });
  return D.konv.filter((x) => x.akun === p.lawan && !dip.has(x.id) && (keluar ? x.kredit : x.debet) > 0 && KV.jarak(x.tgl, k.tgl) <= KV.HARI_PINDAH)
    .map((x) => ({ k: x, biaya: keluar ? n - x.kredit : x.debet - n, hari: Math.abs(MZ.hariSelisih(x.tgl, k.tgl)) })).filter((o) => o.biaya >= 0 && o.biaya <= ATURAN.biayaCalon(n))
    .sort((a, b) => a.biaya - b.biaya || a.hari - b.hari).slice(0, 3);
};
/* rapikan: pasangan koran sudah lengkap dan kedua sisinya sudah tersimpan sebagai pindah, tetapi catatannya belum menyatu
   (Id Pindah beda, biaya beda, atau catatan sementara lama masih tertinggal = dihitung dobel). doc = batasi ke satu koran */
KVT.belumRapi = function (D, P, doc) {
  const T = {}; D.trx.forEach((t) => { if (t.kvId) (T[t.kvId] = T[t.kvId] || []).push(t); });
  return P.filter((p) => { if (p.status !== 'lengkap' || (doc && p.kKeluar.doc !== doc && p.kMasuk.doc !== doc)) return false; const a = T[p.kKeluar.id], b = T[p.kMasuk.id]; if (!a || !b || a.length !== 1 || b.length !== 1) return false;
    const x = a[0], m = b[0]; if (!x.pindah || !m.pindah || x.akunPindah !== m.akun || m.akunPindah !== x.akun || [x, m].some((t) => KV.terkunci(D, t.akun, t.rekon))) return false;
    const sisa = KVT.lawan(D, x).concat(KVT.lawan(D, m)).filter((t) => t !== x && t !== m); if (sisa.some((t) => KV.terkunci(D, t.akun, t.rekon))) return false;
    return x.idPindah !== m.idPindah || !x.idPindah || sisa.length > 0 || (x.biaya || 0) !== x.jml - m.jml; });
};
/* ---------- foto bukti yang terlepas dari transaksinya ----------
   File = { id, name, appProperties.mzTrx }. Bukti: Id transaksi di tanda file (nominal di nama harus masih cocok bila terbaca), lalu nama file
   "tanggal merchant nominal": nominal persis, tanggal ≤ 3 hari. Lebih dari satu calon → dipilih pengguna. Tautan yang sudah ada tidak disentuh. */
KVT.namaBukti = (n) => { const m = /^(\d{4}-\d{2}-\d{2})(?: (.*?))??(?: (\d+))?\.(?:jpe?g|png|webp|heic|gif|pdf)$/i.exec(String(n || '').trim()); return m ? { tgl: m[1], teks: m[2] || '', jml: +(m[3] || 0) * 100 } : null; };
KVT.cariBukti = function (D, F, ids) {
  const pakai = new Set(D.trx.flatMap((t) => ids(t.bukti))), out = { pasang: [], ragu: [], tak: [], sudah: 0, hilang: 0 }, ada = new Set(F.map((f) => f.id)), by = Object.fromEntries(D.trx.map((t) => [t.id, t])), kunci = (t) => KV.terkunci(D, t.akun, t.rekon);
  pakai.forEach((i) => { if (!ada.has(i)) out.hilang++; });
  const nil = (t) => { const P = KVT.pecahan(D, t); return P ? P.reduce((s, x) => s + x.jml, 0) : t.jml; }, utuh = (v) => Math.round(v / 100) * 100;
  F.forEach((f) => { if (pakai.has(f.id)) { out.sudah++; return; }
    const n = KVT.namaBukti(f.name), t0 = by[(f.appProperties || {}).mzTrx], cocok = (t) => !n || !n.jml || utuh(t.jml) === n.jml || utuh(nil(t)) === n.jml;
    let C = t0 && cocok(t0) ? [t0] : [];
    if (!C.length && n && n.jml) { const lihat = new Set(); C = D.trx.filter((t) => t.tgl && cocok(t) && Math.abs(MZ.hariSelisih(n.tgl, t.tgl)) <= ATURAN.HARI_COCOK).filter((t) => { const k = t.kvId || t.id; if (lihat.has(k)) return false; lihat.add(k); return true; });
      const q = MZ.norm(n.teks), nm = (t) => q && [t.merch, t.subj, (D.angBy[t.angId] || {}).subj, t.akun].some((x) => x && MZ.norm(x) === q); for (const f2 of [(t) => nm(t) && t.tgl === n.tgl, nm, (t) => t.tgl === n.tgl]) { const S = C.filter(f2); if (C.length > 1 && S.length) C = S; }
      if (C.length === 2 && C[0].idPindah && C[0].idPindah === C[1].idPindah) C = C.filter((t) => t.pos === 'Keluar'); }
    if (C.length === 1 && kunci(C[0])) out.tak.push({ f, n, sebab: 'bulannya dikunci', t: C[0] }); else if (C.length === 1) out.pasang.push({ f, n, t: C[0] }); else if (C.length) out.ragu.push({ f, n, C: C.filter((t) => !kunci(t)).slice(0, 5) }); else out.tak.push({ f, n, sebab: n && n.jml ? 'tidak ada transaksi yang cocok' : 'nama filenya tidak memuat tanggal dan nominal' }); });
  return out;
};
KVT.rencanaBukti = function (D, L, gabung) { const R = kvtR(), by = {}; L.forEach((o) => { (by[o.t.id] = by[o.t.id] || { t: o.t, ids: [] }).ids.push(o.f.id); }); Object.values(by).forEach((o) => R.ubah.push({ sheet: 'Transaksi', row: o.t._r, kolom: 'Bukti', lama: o.t.bukti || '', baru: gabung(o.t.bukti, o.ids), alasan: 'foto bukti' })); return R; };
/* ---------- ubah satu transaksi ----------
   N = { v: 'A:<id>' | 'P:<akun>' , merch, ket, pinj, tgl, akun, jml, biaya (sen), bagian: [{angId, jml}] | null }
   hasil { R, info[] } — info = akibat pada baris lain, untuk dikonfirmasi */
KVT.rencanaUbah = function (D, t, N) {
  const R = kvtR(), info = [], P = KVT.pecahan(D, t), koran = !!t.kvId, lw = KVT.lawan(D, t), V = {};
  KVT.cekKunci(D, P || [t]);
  const merch = KVT.namaMerch(D, N.merch), ket = KVT.polos(N.ket);
  // N.bln: undefined = tidak disentuh · '' = ikut aturan tanggal · 'YYYYMM' = pengecualian
  if (N.bagian) return KVT.rencanaPecah(D, t, N.bagian, { merch, ket, tag: N.tag, bln: N.bln == null ? null : N.bln || KV.ymAng(t.tgl) });
  const m1 = N.v && N.v.startsWith('P:') ? N.v.slice(2) : '', a = N.v && N.v.startsWith('A:') ? D.angBy[N.v.slice(2)] : null;
  if (!m1 && !a) throw new Error('Pilih kategorinya dulu.');
  if (P && m1) throw new Error('Transaksi yang dipecah tidak bisa dijadikan pindah — gabungkan dulu pecahannya.');
  // tanggal, akun, jumlah: hanya catatan manual
  const tgl = koran ? t.tgl : N.tgl, akun = koran || t.pindah ? t.akun : N.akun, jml = koran ? t.jml : N.jml, biaya = m1 && t.pos === 'Keluar' ? N.biaya || 0 : 0;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tgl || '')) throw new Error('Isi tanggalnya.');
  if (!D.akunBy[akun]) throw new Error('Pilih akunnya.');
  if (!(jml > 0)) throw new Error('Jumlah harus lebih dari 0.');
  if (biaya < 0 || biaya >= jml) throw new Error('Biaya transfer harus lebih kecil dari jumlah.');
  if (m1 && m1 === akun) throw new Error('Akun pindah tidak boleh sama dengan akunnya sendiri.');
  if (!koran) { const ym = MZ.ymOfTgl(tgl); if (tgl !== t.tgl) Object.assign(V, { Tanggal: tgl, 'Bulan Rekon': ym, 'Bulan Transaksi': KV.blnBaru(t, tgl) }); V.Akun = akun; KVT.cekKunci(D, [{ akun, rekon: ym }]); }
  Object.assign(V, { Jumlah: jml / 100, 'Biaya Transfer': biaya / 100, 'Jumlah Bersih': (jml - biaya) / 100, Keterangan: P ? (ket + ' ' + (KVT.RE_PECAH.exec(t.ket) || [''])[0].trim()).trim() : ket, Merchant: merch, 'Merchant Id': KVT.idMerch(D, merch, a ? a.id : '') });
  if (N.tag != null) V.Tag = KVT.rapiTag(N.tag);
  if (a && N.bln != null) V['Bulan Transaksi'] = N.bln || KV.ymAng(tgl);
  const bersih = jml - biaya;   // nominal sisi lawan
  if (a) {
    Object.assign(V, KVT.isiAng(a), { 'Akun Pindah': '', 'Id Pindah': '', 'Id Pinjaman': N.pinj || '' });
    if (t.pindah) KVS.lepas(D, R, lw, info);
  } else if (t.pindah && t.akunPindah === m1 && lw.length) {
    // tetap pindah ke akun yang sama: sisi lawan ikut tanggal & nominal (kalau manual)
    V['Id Pinjaman'] = '';
    lw.forEach((s) => {
      if (s.kvId) { if (lw.length === 1 && s.jml !== bersih) throw new Error('Sisi ' + s.akun + ' dari koran sebesar ' + KVB.angka(s.jml) + ' — jumlah dikurangi biaya transfer harus sama dengan itu.'); return; }
      if (lw.length > 1) return;
      KVT.cekKunci(D, [s]); const W = { Jumlah: (t.pos === 'Keluar' ? bersih : jml + (s.biaya || 0)) / 100, 'Jumlah Bersih': (t.pos === 'Keluar' ? bersih : jml) / 100 };
      if (tgl !== t.tgl && s.tgl === t.tgl) { const ym = MZ.ymOfTgl(tgl); Object.assign(W, { Tanggal: tgl, 'Bulan Rekon': ym, 'Bulan Transaksi': KV.blnBaru(s, tgl) }); KVT.cekKunci(D, [{ akun: s.akun, rekon: ym }]); }
      const n0 = R.ubah.length; KVT.set(R, s, W, 'sisi lawan pindah'); if (R.ubah.length > n0) info.push('Sisi ' + s.akun + ' ikut disesuaikan.');
    });
  } else {
    const H = KVS.pindahKe(D, R, t, V, { akun, m1, tgl, bersih, lw }, info); if (H) return H;
  }
  KVT.set(R, t, V); const dh = new Set(R.hapusBaris.map((h) => h.row)); R.ubah = R.ubah.filter((u) => !dh.has(u.row));
  return { R: KVT.angBaru(D, R), info };
};
/* pecah / ubah pecahan / gabungkan lagi (satu bagian): total wajib sama; baris yang ada dipakai dulu, Id transaksi pertama tetap */
/* Id Pinjaman satu pecahan: pilihan pengguna (b.pinj, '' = tidak ditautkan) menang; kalau tidak dipilih dan subjeknya subjek pinjaman,
   tanda lama baris itu dipertahankan, atau ditebak (penerima di catatan bank, lawan yang sama, atau satu-satunya pinjaman sejenis). Subjek lain = kosong. */
KVT.pinjPecahan = function (D, b, x, merch, cb) {
  if (!MZ.subjPinjaman(D.angBy[b.angId])) return '';
  if (b.pinj !== undefined && b.pinj !== null) return b.pinj || '';
  return (x && x.angId === b.angId && x.idPinjaman) || MZ.tebakPinjaman(D, b.angId, merch, cb) || '';
};
KVT.rencanaPecah = function (D, t, bagian, o) {
  const P = KVT.pecahan(D, t) || [t], tot = P.reduce((s, x) => s + x.jml, 0), R = kvtR(), n = bagian.length, info = [];
  KVT.cekKunci(D, P);
  if (P[0].pindah) throw new Error('Transaksi pindah tidak bisa dipecah.');
  if (!n || bagian.some((b) => !D.angBy[b.angId] || !(b.jml > 0))) throw new Error('Lengkapi subjek dan jumlah tiap pecahan.');
  if (bagian.reduce((s, b) => s + b.jml, 0) !== tot) throw new Error('Total pecahan harus ' + KVB.angka(tot) + '.');
  if (bagian.some((b) => D.angBy[b.angId].pos !== P[0].pos || MZ.isPindahKat(D.angBy[b.angId].kat))) throw new Error('Semua pecahan harus ' + P[0].pos.toLowerCase() + ', bukan pindah.');
  const merch = o && o.merch != null ? o.merch : P[0].merch, ket0 = o && o.ket != null ? o.ket : KVT.polos(P[0].ket), tag = KVT.rapiTag(o && o.tag != null ? o.tag : P[0].tag);
  bagian.forEach((b, i) => {
    const ket = [ket0, n > 1 ? '(pecahan ' + (i + 1) + '/' + n + ')' : ''].filter(Boolean).join(' '), x = P[i], pj = KVT.pinjPecahan(D, b, x, merch, P[0].cb);
    if (pj && !D.pinj.some((q) => q.id === pj)) throw new Error('Pinjaman ' + pj + ' tidak ada.');
    if (x) KVT.set(R, x, Object.assign({ Jumlah: b.jml / 100, 'Biaya Transfer': 0, 'Jumlah Bersih': b.jml / 100, Keterangan: ket, Merchant: merch, 'Merchant Id': KVT.idMerch(D, merch, b.angId), 'Id Pinjaman': pj }, KVT.isiAng(D.angBy[b.angId]), o && o.bln ? { 'Bulan Transaksi': o.bln } : {}, o && o.tag != null ? { Tag: tag } : {}), 'pecah');
    else { const r = KVT.baris(D, { tgl: P[0].tgl, rekon: P[0].rekon, akun: P[0].akun, pos: P[0].pos, jml: b.jml, angId: b.angId, merch, ket, cb: P[0].cb, kvId: P[0].kvId, tag, alasan: 'pecah' }); r.values['Bulan Transaksi'] = (o && o.bln) || P[0].bln; r.values['Id Pinjaman'] = pj; if (P[0].klaim) r.values.Klaim = P[0].klaim; R.tambah.push(r); }
  });
  P.slice(n).forEach((x) => R.hapusBaris.push({ sheet: 'Transaksi', row: x._r, alasan: 'pecahan digabung' }));
  return { R: KVT.angBaru(D, R), info };
};

/* ---------- catat manual ----------
   C = { pos: 'Keluar'|'Masuk'|'Pindah', tgl, akun, akunPindah, jml, biaya, angId, merch, ket, pinj, bukti } */
KVT.rencanaCatat = function (D, C) {
  const R = kvtR(), info = [], ym = MZ.ymOfTgl(C.tgl || ''), merch = KVT.namaMerch(D, C.merch), ket = String(C.ket || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(C.tgl || '')) throw new Error('Isi tanggalnya.');
  if (!(C.jml > 0)) throw new Error('Isi jumlah lebih dari 0.');
  if (!D.akunBy[C.akun]) throw new Error('Pilih akunnya.');
  KVT.cekKunci(D, [{ akun: C.akun, rekon: ym }]);
  if (C.pos !== 'Pindah') {
    const a = D.angBy[C.angId]; if (!a) throw new Error('Pilih kategorinya.');
    if (a.pos !== C.pos) throw new Error('Kategori itu untuk uang ' + a.pos.toLowerCase() + '.');
    R.tambah.push(KVT.baris(D, { tgl: C.tgl, akun: C.akun, pos: C.pos, jml: C.jml, angId: a.id, merch, ket, pinj: C.pinj, bukti: C.bukti, bln: C.bln, tag: C.tag }));
    return { R: KVT.angBaru(D, R), info };
  }
  const ke = C.akunPindah, biaya = C.biaya || 0; if (!D.akunBy[ke]) throw new Error('Pilih akun tujuannya.');
  if (ke === C.akun) throw new Error('Akun tujuan harus berbeda dari akun asal.');
  if (biaya < 0 || biaya >= C.jml) throw new Error('Biaya transfer harus lebih kecil dari jumlah.');
  KVT.cekKunci(D, [{ akun: ke, rekon: ym }]);
  return KVS.catatPindah(D, R, C, { ke, biaya, ket }, info);
};
/* catatan baru di akun yang korannya sudah mencakup tanggal itu: kemungkinan besar sudah ada → peringatkan dulu */
KVT.sudahAda = function (D, C) {
  const cek = (akun, pos, jml) => (KVT.tercakup(D, akun, C.tgl) ? { akun, L: D.trx.filter((t) => t.akun === akun && t.pos === pos && t.jml === jml && Math.abs(MZ.hariSelisih(t.tgl, C.tgl)) <= ATURAN.HARI_COCOK) } : null);
  return C.pos === 'Pindah' ? null : cek(C.akun, C.pos, C.jml);
};

/* ---------- hapus: hanya catatan manual; sisi pindah manualnya ikut ---------- */
KVT.rencanaHapus = function (D, L) {
  const R = kvtR(), kena = new Set(), lewat = { koran: 0, pasangan: 0, kunci: 0 };
  L.forEach((t) => {
    if (kena.has(t)) return; if (t.kvId && KVB.sah(D, t)) { lewat.koran++; return; }
    const lw = KVT.lawan(D, t); if (lw.some((s) => s.kvId)) { lewat.pasangan++; return; }
    const P = KVT.pecahan(D, t) || [t], semua = P.concat(lw); if (semua.some((x) => KV.terkunci(D, x.akun, x.rekon))) { lewat.kunci++; return; }
    semua.forEach((x) => kena.add(x));
  });
  kena.forEach((t) => R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'catatan manual dihapus' }));
  return { R, kena: [...kena], lewat };
};

/* ---------- ubah massal ----------
   aksi: subjek {angId, obj?} · objek {obj} · merch {nama} · ket {teks, tambah} */
KVT.varianObj = function (D, b, obj) {
  const n = MZ.norm(obj || ''); let a = D.ang.find((x) => x.pos === b.pos && x.kat === b.kat && (x.sub || '') === (b.sub || '') && x.subj === b.subj && MZ.norm(x.obj || '') === n);
  if (a) return a;
  const nama = (D.ang.find((x) => x.obj && MZ.norm(x.obj) === n) || {}).obj || String(obj || '').replace(/\s+/g, ' ').trim(), ids = D.ang.map((x) => x.id).concat((D.pos || []).map((x) => x.id));
  a = { _baru: 1, id: 'ANG' + String(ids.reduce((m, x) => Math.max(m, +(String(x).replace(/\D/g, '')) || 0), 0) + 1).padStart(3, '0'), pos: b.pos, kat: b.kat, sub: b.sub || '', subj: b.subj, obj: nama, kel: b.kel, bulan: MZ.MON.map(() => null) };
  D.ang.push(a); D.angBy[a.id] = a; return a;
};
KVT.rencanaMassal = function (D, L, aksi, v) {
  const R = kvtR(), kena = new Set(), LW = { kunci: new Set(), pindah: new Set(), arah: new Set(), subjek: new Set() }, it = (t) => KVT.item(D, t);   // dihitung per transaksi tampil (pindah 2 baris = 1)
  const merch = aksi === 'merch' ? KVT.namaMerch(D, v.nama) : '';
  L.forEach((t) => {
    if (KV.terkunci(D, t.akun, t.rekon)) { LW.kunci.add(it(t)); return; }
    const V = {};
    if (aksi === 'ket') { const teks = String(v.teks || '').trim(), k0 = KVT.polos(t.ket), ak = (KVT.RE_PECAH.exec(t.ket || '') || [''])[0].trim(), k = v.tambah ? (!k0 ? teks : k0.indexOf(teks) >= 0 ? k0 : k0 + ' · ' + teks) : teks; V.Keterangan = [k, ak].filter(Boolean).join(' '); }
    else if (aksi === 'tag') V.Tag = v.tambah ? KVT.gabungTag(t.tag, v.teks) : KVT.rapiTag(v.teks);
    else {
      if (t.pindah && aksi !== 'merch') { LW.pindah.add(it(t)); return; }
      if (aksi === 'klaim') V.Klaim = v.id || '';
      else if (aksi === 'merch') Object.assign(V, { Merchant: merch, 'Merchant Id': KVT.idMerch(D, merch, t.angId) });
      else if (aksi === 'pinj') {   // tautkan ke pinjaman: subjek ikut jadi subjek pinjaman (Terima/Bayar sesuai arah); '' = lepas tautan
        if (typeof KVL !== 'undefined' && t.akun === KVL.TLG) { LW.subjek.add(it(t)); return; }   // biaya talangan diatur dari laci Terima/pinjaman
        if (!v.pinj) V['Id Pinjaman'] = '';
        else { const p = D.pinj.find((q) => q.id === v.pinj); if (!p) return; const a = D.angBy[t.angId];
          V['Id Pinjaman'] = p.id; if (!(a && MZ.subjPinjaman(a) && MZ.jenisPinjaman(a) === p.jenis)) Object.assign(V, KVT.isiAng(KVL.angPinj(D, p.jenis, t.pos))); } }
      else { const b = aksi === 'subjek' ? D.angBy[v.angId] : D.angBy[t.angId]; if (!b) { LW.subjek.add(it(t)); return; } if (b.pos !== t.pos) { LW.arah.add(it(t)); return; }
        Object.assign(V, KVT.isiAng(aksi === 'subjek' ? (v.obj == null ? b : KVT.varianObj(D, b, v.obj)) : KVT.varianObj(D, b, v.obj)));
        if (aksi === 'subjek' && !(typeof KVL !== 'undefined' && t.akun === KVL.TLG)) V['Id Pinjaman'] = MZ.subjPinjaman(b) ? (v.pinj === '' || (v.pinj && (D.pinj.find((q) => q.id === v.pinj) || {}).jenis === MZ.jenisPinjaman(b)) ? v.pinj : (t.idPinjaman && (D.pinj.find((q) => q.id === t.idPinjaman) || {}).jenis === MZ.jenisPinjaman(b) ? t.idPinjaman : MZ.tebakPinjaman(D, b.id, t.merch, t.cb) || '')) : ''; }
    }
    const n0 = R.ubah.length; KVT.set(R, t, V, 'massal'); if (R.ubah.length > n0) kena.add(it(t));
  });
  const lewat = {}; Object.keys(LW).forEach((k) => { lewat[k] = LW[k].size; });
  if (aksi === 'pinj' && typeof kvlAngTulis === 'function') kvlAngTulis(D, R);
  return { R: KVT.angBaru(D, R), n: kena.size, lewat };
};

/* ---------- ketik cepat: "kopi 28rb gopay kemarin" → isian Catat (v8.6 parseCepat) ---------- */
KVT.cepat = function (D, q0, akunAwal) {
  const tag = KVT.rapiTag((String(q0).match(/#[\p{L}\p{N}_-]+/gu) || []).join(' ')), q = String(q0).replace(/#[\p{L}\p{N}_-]*/gu, ' ');   // #tag boleh di mana saja
  const kini = MZ.hariIni(), o = { pos: 'Keluar', jml: 0, akun: '', akunPindah: '', angId: '', tgl: kini, merch: '', tag };
  let sisa = ' ' + MZ.norm(q).replace(/[,;]+(?=\s|$)/g, ' ') + ' '; const s = sisa, aktif = D.akun.filter((a) => a.aktif !== false && a.jenis !== 'aset');
  const tg = /\s(?:tgl|tanggal)\s*(\d{1,2})(?:[/-](\d{1,2})(?:[/-](\d{2,4}))?)?(?=\s)/.exec(sisa) || /\s(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?(?=\s)/.exec(sisa);
  if (tg) { const y = tg[3] ? (tg[3].length === 2 ? '20' + tg[3] : tg[3]) : kini.slice(0, 4), t = y + '-' + String(tg[2] || kini.slice(5, 7)).padStart(2, '0') + '-' + String(tg[1]).padStart(2, '0'); if (/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(t)) { o.tgl = !tg[3] && MZ.hariSelisih(kini, t) > 180 ? (+y - 1) + t.slice(4) : t; if (!tg[2] && t > kini) { const l = MZ.ymAdd(kini.slice(0, 4) + kini.slice(5, 7), -1), q = l.slice(0, 4) + '-' + l.slice(4) + '-' + t.slice(8), dt = new Date(q + 'T00:00:00Z'); if (!isNaN(dt) && dt.toISOString().slice(0, 10) === q) o.tgl = q; } sisa = sisa.replace(tg[0], ' '); } }
  const hari = (d) => new Date(Date.parse(kini + 'T00:00:00Z') - d * 864e5).toISOString().slice(0, 10);
  if (/\skemarin\s/.test(sisa)) { o.tgl = hari(/\skemarin\s+lusa\s/.test(sisa) ? 2 : 1); sisa = sisa.replace(/\skemarin(\s+lusa)?\s/, ' '); }
  // akun dulu (nomor 4 digit bukan jumlah)
  const SEBUT = [[/\s(gopay|gojek|gpy)\s/, (a) => /go-?pay|\bgpy\b|^ewa/i.test(a.nama)], [/\s(shopee|shopeepay|spay)\s/, (a) => /shopee|\bshp\b|belanja online/i.test(a.nama)], [/\s(tunai|cash)\s/, (a) => /tunai|cash/i.test(a.nama + ' ' + a.tipe)], [/\s(kartu|cc|kredit)\s/, (a) => a.jenis === 'kartu']], ketemu = [];
  aktif.forEach((a) => { const n = MZ.norm(a.nama), dg = (n.match(/\d{4}/) || [])[0], w = n.split(' ')[0], tunggal = aktif.filter((x) => MZ.norm(x.nama).split(' ')[0] === w).length === 1;
    const k = [n, dg, w.length >= 3 && tunggal ? w : ''].filter(Boolean).find((x) => sisa.indexOf(' ' + x + ' ') >= 0); if (k) ketemu.push({ a, i: sisa.indexOf(' ' + k + ' '), k }); });
  SEBUT.forEach(([re, f]) => { const m = re.exec(sisa); if (m && !ketemu.some((x) => f(x.a))) { const a = aktif.find(f); if (a) ketemu.push({ a, i: m.index, k: m[1] }); } });
  ketemu.sort((x, y) => x.i - y.i).forEach((x) => { sisa = sisa.replace(' ' + x.k + ' ', ' '); });
  const m = /\s(?:rp\.?)?(\d+(?:[.,]\d+)*)\s*(rb|ribu|k|jt|juta)?(?=\s)/.exec(sisa);
  if (m) { const v = KVT.angkaCari(m[1] + (m[2] || '')); if (v) { o.jml = v; sisa = sisa.replace(m[0], ' '); } }
  if (/\s(pindah|top ?up|topup|isi|tf|transfer)\s/.test(s) && ketemu.length >= 2) return Object.assign(o, { pos: 'Pindah', akun: ketemu[0].a.nama, akunPindah: ketemu[1].a.nama });
  if (ketemu.length) o.akun = ketemu[0].a.nama;
  const masuk = /\s(gaji|terima|diterima|masuk|refund|cashback|bonus|thr)\s/.test(s); let best = null;
  const nilai = (len, angId, merch) => { if (D.angBy[angId] && (!best || len > best.len)) best = { len, angId, merch }; };
  KVM.aturan(D).filter((mc) => !mc.batas).forEach((mc) => [mc.kata, MZ.norm(mc.nama)].filter((k) => k && k.length >= 3).forEach((k) => { if (sisa.indexOf(' ' + k + ' ') >= 0) nilai(k.length + 1, mc.angId, mc.nama); }));
  D.ang.filter((a) => !MZ.isPindahKat(a.kat)).forEach((a) => [a.subj, a.obj ? a.subj + ' ' + a.obj : ''].filter((k) => k && k.length >= 3).forEach((k) => { const n = MZ.norm(k); if (sisa.indexOf(' ' + n + ' ') >= 0) nilai(n.length + (a.pos === (masuk ? 'Masuk' : 'Keluar') ? 0.5 : 0), a.id, ''); }));
  if (!best) { const p = masuk ? 'Masuk' : 'Keluar', id = KVK.tebakAng(D, p, sisa); if (id) nilai(1, id, ''); }   // kategori baru: "bensin" → BBM · Charging
  const kata = sisa.trim().split(' ').filter((w) => w.length >= 3);
  if (!best && kata.length) { const hit = {}; D.trx.forEach((t) => { if (!t.angId || t.pindah) return; const h = ' ' + MZ.norm((t.merch || '') + ' ' + KVT.polos(t.ket)) + ' '; if (kata.some((w) => h.indexOf(' ' + w + ' ') >= 0)) { const k = t.angId; hit[k] = (hit[k] || 0) + 1; } }); const top = Object.keys(hit).sort((x, y) => hit[y] - hit[x])[0]; if (top) nilai(1, top, ''); }
  if (best) { o.angId = best.angId; o.pos = D.angBy[best.angId].pos; o.merch = best.merch || ''; } else if (masuk) o.pos = 'Masuk';
  const a = D.angBy[o.angId], hub = new Set(['di', 'ke', 'dari', 'untuk', 'buat', 'beli', 'bayar', 'pakai', 'via', 'yg', 'yang', 'dan', 'lusa']);
  const ket = sisa.trim().split(' ').filter((x) => x && !hub.has(x) && !/^\d+$/.test(x)).join(' '); if (ket && MZ.norm(ket) !== MZ.norm(o.merch) && !(a && MZ.norm(a.subj) === MZ.norm(ket))) o.ket = ket.charAt(0).toUpperCase() + ket.slice(1);
  if (!o.akun) o.akun = akunAwal || '';
  return o;
};

if (typeof module !== 'undefined') module.exports = KVT;
