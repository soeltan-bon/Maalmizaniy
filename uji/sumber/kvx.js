/* ===== Maalmizaniy · UJI catatan dari Excel (CSV) — tampilan: ui-x.js =====
   Tiga template, diisi di Excel lalu disimpan sebagai CSV (pemisah ; , atau tab; baris berawalan # diabaikan):
     talangan : Tanggal · Ditalangi oleh · Kategori · Jumlah · Merchant · Keterangan  → pasangan di akun Ditalangi (KVL.rencanaTalangan)
     manual   : Tanggal · Akun · Arah · Kategori · Jumlah · Merchant · Keterangan     → catatan manual (ditautkan saat korannya diimpor)
     rincian  : Grup · Tanggal · Akun · Kategori · Jumlah · Merchant · Keterangan      → melengkapi transaksi koran yang sudah ada
                (Grup sama = pecahan satu transaksi; totalnya = nominal koran; dicari di akun itu, ±3 hari)
   Kategori ditulis "Kategori › Subkategori › Subjek" (› > / | juga boleh), cukup bagian belakangnya bila tidak ambigu, atau Anggaran Id.
   Impor hanya menambah/melengkapi; baris yang sudah ada dilewati. */
const KVX = {};
KVX.T = {
  talangan: { nama: 'Talangan', kol: ['Tanggal', 'Ditalangi oleh', 'Kategori', 'Jumlah', 'Merchant', 'Keterangan'], wajib: ['Tanggal', 'Ditalangi oleh', 'Kategori', 'Jumlah'], ket: 'biaya yang dibayar dulu oleh pemberi pinjaman → hutang bertambah, biaya tetap di kategorinya' },
  manual: { nama: 'Catatan manual', kol: ['Tanggal', 'Akun', 'Arah', 'Kategori', 'Jumlah', 'Merchant', 'Keterangan'], wajib: ['Tanggal', 'Akun', 'Kategori', 'Jumlah'], ket: 'transaksi yang belum ada di koran (mis. kartu kredit sementara) → ditautkan otomatis saat korannya diimpor' },
  rincian: { nama: 'Rincian transaksi koran', kol: ['Grup', 'Tanggal', 'Akun', 'Kategori', 'Jumlah', 'Merchant', 'Keterangan'], wajib: ['Tanggal', 'Akun', 'Kategori', 'Jumlah'], ket: 'melengkapi transaksi koran yang sudah ada: kategori, merchant, keterangan; Grup sama = dipecah' }
};
KVX.HARI = 3;

/* ---------- membaca CSV ---------- */
KVX.csv = function (teks) {
  const s = String(teks || '').replace(/^\uFEFF/, ''), baris1 = (s.split(/\r?\n/).find((l) => l.trim() && !/^\s*"?#/.test(l)) || '');
  const sep = [';', '\t', ','].map((c) => [c, baris1.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const out = []; let row = [], f = '', q = false, no = 1, mulai = 1;
  for (let i = 0; i <= s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else if (c === undefined) { row.push(f); out.push({ no: mulai, sel: row }); } else { if (c === '\n') no++; f += c; } continue; }
    if (c === '"' && f === '') { q = true; continue; }
    if (c === sep) { row.push(f); f = ''; continue; }
    if (c === '\n' || c === undefined) { row.push(f.replace(/\r$/, '')); out.push({ no: mulai, sel: row }); row = []; f = ''; no++; mulai = no; continue; }
    f += c;
  }
  return out.filter((r) => r.sel.some((x) => String(x).trim()) && !/^\s*#/.test(r.sel[0] || ''));
};
KVX.angka = function (v) {
  let s = String(v == null ? '' : v).replace(/rp\.?/i, '').replace(/\s/g, ''); if (!s) return NaN;
  const neg = /^[-−(]/.test(s) || /\)$/.test(s); s = s.replace(/[-−()]/g, '');
  const dot = s.lastIndexOf('.'), com = s.lastIndexOf(',');
  if (dot >= 0 && com >= 0) s = dot > com ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  else if (com >= 0) s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (dot >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s); return isFinite(n) ? Math.round((neg ? -n : n) * 100) : NaN;
};
KVX.BLN = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, agt: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 };
KVX.tgl = function (v) {
  const s = String(v == null ? '' : v).trim(); let m;
  const ok = (y, mo, d) => { y = +y; if (y < 100) y += 2000; const dt = new Date(Date.UTC(y, mo - 1, d)); return dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === +d ? y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0') : ''; };
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return ok(m[1], +m[2], +m[3]);
  if ((m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})$/.exec(s))) return ok(m[3], +m[2], +m[1]);
  if ((m = /^(\d{1,2})[\s\-]+([A-Za-z]{3})[a-z]*[\s\-]+(\d{2,4})$/.exec(s)) && KVX.BLN[m[2].toLowerCase()]) return ok(m[3], KVX.BLN[m[2].toLowerCase()], +m[1]);
  if (/^\d{5}$/.test(s)) { const dt = new Date(Date.UTC(1899, 11, 30) + +s * 864e5); return dt.toISOString().slice(0, 10); }   // nomor seri tanggal Excel
  return '';
};
/* ---------- nama → data ---------- */
KVX.jalur = (a) => [a.kat, a.sub, a.subj, a.obj].filter(Boolean).join(' › ');
KVX.kategori = function (D, teks, pos) {
  const s = String(teks || '').trim(); if (!s) return { e: 'kategori kosong' };
  if (D.angBy[s]) { const a = D.angBy[s]; return pos && a.pos !== pos ? { e: s + ' adalah kategori uang ' + a.pos.toLowerCase() } : { a }; }
  const p = s.split(/\s*(?:›|>|\/|\|)\s*/).map(MZ.norm).filter(Boolean), n = p.length;
  const C = D.ang.filter((a) => (!pos || a.pos === pos) && !MZ.isPindahKat(a.kat)).filter((a) => { const A = [a.kat, a.sub, a.subj].concat(a.obj ? [a.obj] : []).map(MZ.norm), B = A.slice(0, 3);
    const akhir = (X) => X.length >= n && X.slice(-n).every((x, i) => x === p[i]); return akhir(A) || (a.obj && akhir(B)); });
  if (C.length === 1) return { a: C[0] };
  if (!C.length) return { e: 'kategori "' + s + '" tidak ditemukan' + (pos ? ' (uang ' + pos.toLowerCase() + ')' : '') };
  const pas = C.filter((a) => !a.obj || MZ.norm(a.obj) === p[n - 1]); if (pas.length === 1) return { a: pas[0] };
  return { e: 'kategori "' + s + '" ambigu: ' + C.slice(0, 3).map(KVX.jalur).join(' / ') + (C.length > 3 ? ' …' : '') };
};
KVX.akun = function (D, teks) {
  const s = MZ.norm(teks); if (!s) return { e: 'akun kosong' };
  const a = D.akun.find((x) => MZ.norm(x.nama) === s); if (a) return { a };
  const d = String(teks).replace(/\D/g, ''); const L = d.length >= 4 ? D.akun.filter((x) => x.nama.replace(/\D/g, '').endsWith(d.slice(-4))) : [];
  return L.length === 1 ? { a: L[0] } : { e: 'akun "' + teks + '" tidak ditemukan' };
};
KVX.pinjaman = function (D, teks) {
  const s = MZ.norm(teks); if (!s) return { e: 'pemberi talangan kosong' };
  const H = D.pinj.filter((p) => p.jenis !== 'Piutang'), p = H.find((x) => x.id === String(teks).trim() || MZ.norm(x.nama) === s) || (H.filter((x) => MZ.norm(x.nama).indexOf(s) >= 0).length === 1 ? H.find((x) => MZ.norm(x.nama).indexOf(s) >= 0) : null);
  return p ? { p } : { e: 'hutang "' + teks + '" tidak ditemukan (buat dulu di menu Pinjaman)' };
};

/* ---------- baca file → baris siap periksa ---------- */
KVX.baca = function (D, jenis, teks) {
  const T = KVX.T[jenis], L = KVX.csv(teks); if (!L.length) throw new Error('File kosong.');
  const h = L[0].sel.map((x) => MZ.norm(x)), idx = {}; T.kol.forEach((k) => { idx[k] = h.indexOf(MZ.norm(k)); });
  const kurang = T.wajib.filter((k) => idx[k] < 0); if (kurang.length) throw new Error('Kolom ' + kurang.join(', ') + ' tidak ada di baris judul. Pakai template ' + T.nama + '.');
  const ambil = (r, k) => (idx[k] >= 0 ? String(r.sel[idx[k]] == null ? '' : r.sel[idx[k]]).trim() : '');
  return L.slice(1).map((r) => { const o = { no: r.no }; T.kol.forEach((k) => { o[k] = ambil(r, k); }); return o; });
};
/* periksa: tiap baris → { no, ok, e, ...nilai terbaca, sudah } */
KVX.periksa = function (D, jenis, B) {
  const H = B.map((r) => {
    const o = { no: r.no, r, e: [] }, err = (x) => { if (x) o.e.push(x); };
    o.tgl = KVX.tgl(r.Tanggal); if (!o.tgl) err('tanggal "' + r.Tanggal + '" tidak terbaca');
    o.jml = KVX.angka(r.Jumlah); if (!(o.jml > 0)) err('jumlah "' + r.Jumlah + '" tidak valid');
    o.merch = r.Merchant || ''; o.ket = r.Keterangan || '';
    if (jenis === 'talangan') { const p = KVX.pinjaman(D, r['Ditalangi oleh']); o.pj = p.p; err(p.e); const k = KVX.kategori(D, r.Kategori, 'Keluar'); o.a = k.a; err(k.e); if (o.a && MZ.subjPinjaman(o.a)) err('kategori talangan harus biaya, bukan subjek pinjaman'); }
    else {
      const ak = KVX.akun(D, r.Akun); o.akun = ak.a; err(ak.e);
      o.pos = jenis === 'manual' ? (/^m/i.test(r.Arah || '') ? 'Masuk' : /^k/i.test(r.Arah || '') || !r.Arah ? 'Keluar' : '') : '';
      if (jenis === 'manual' && !o.pos) err('arah "' + r.Arah + '" harus Keluar atau Masuk');
      const k = KVX.kategori(D, r.Kategori, o.pos || null); o.a = k.a; err(k.e);
      if (o.akun && o.tgl && KV.terkunci(D, o.akun.nama, MZ.ymOfTgl(o.tgl))) err('bulan ' + MZ.ymLabel(MZ.ymOfTgl(o.tgl)) + ' ' + o.akun.nama + ' terkunci');
      if (jenis === 'rincian') o.grup = r.Grup ? r.Grup : '#' + r.no;
    }
    return o;
  });
  if (jenis === 'talangan') H.forEach((o) => { if (o.e.length) return; const t = D.trx.find((x) => x.akun === KVL.TLG && x.pos === 'Keluar' && x.tgl === o.tgl && x.jml === o.jml && x.angId === o.a.id); if (t) o.sudah = 'sudah ada di ' + KVL.TLG; });
  if (jenis === 'manual') H.forEach((o) => { if (o.e.length) return;
    const t = D.trx.find((x) => x.akun === o.akun.nama && x.pos === o.pos && x.jml === o.jml && x.tgl === o.tgl && x.angId === o.a.id); if (t) { o.sudah = 'sudah tercatat'; return; }
    const k = D.trx.find((x) => x.akun === o.akun.nama && x.kvId && x.pos === o.pos && x.jml === o.jml && Math.abs(MZ.hariSelisih(x.tgl, o.tgl)) <= KVX.HARI);
    if (k) o.awas = 'mungkin sudah ada di koran (' + MZ.tglLabel(k.tgl) + ')' + (KVT.tercakup(D, o.akun.nama, o.tgl) ? '' : ''); else if (KVT.tercakup(D, o.akun.nama, o.tgl)) o.awas = 'koran ' + o.akun.nama + ' sudah mencakup tanggal ini — tidak dihitung di saldo'; });
  if (jenis === 'rincian') KVX.cocokRincian(D, H);
  H.forEach((o) => { o.ok = !o.e.length && !o.sudah; });
  return H;
};
/* rincian: kelompok (Grup) → satu transaksi koran: akun sama, total = nominal koran, ±3 hari, terdekat dulu; satu transaksi hanya untuk satu kelompok */
KVX.cocokRincian = function (D, H) {
  const G = {}; H.forEach((o) => { (G[o.grup] = G[o.grup] || []).push(o); }); const pakai = new Set();
  Object.values(G).forEach((L) => {
    if (L.some((o) => o.e.length)) { L.forEach((o) => { if (!o.e.length) o.e.push('baris lain di grup ini bermasalah'); }); return; }
    const akun = L[0].akun.nama, tgl = L.map((o) => o.tgl).sort()[0];
    if (L.some((o) => o.akun.nama !== akun)) { L.forEach((o) => o.e.push('satu grup harus satu akun')); return; }
    if (L.some((o) => Math.abs(MZ.hariSelisih(o.tgl, tgl)) > KVX.HARI)) { L.forEach((o) => o.e.push('tanggal dalam satu grup berjauhan')); return; }
    const tot = L.reduce((s, o) => s + o.jml, 0), pos = L[0].a.pos;
    if (L.some((o) => o.a.pos !== pos)) { L.forEach((o) => o.e.push('satu grup harus semua keluar atau semua masuk')); return; }
    const by = {}; D.trx.forEach((t) => { if (t.kvId && t.akun === akun) (by[t.kvId] = by[t.kvId] || []).push(t); });
    const C = Object.keys(by).map((kv) => { const k = D.konvBy[kv]; if (!k) return null; const p = k.kredit > 0 ? 'Masuk' : 'Keluar', j = k.kredit > 0 ? k.kredit : k.debet; return { kv, rows: by[kv].sort((a, b) => a._r - b._r), pos: p, jml: j, tgl: k.tgl || by[kv][0].tgl, cb: k.cb }; })
      .filter((c) => c && c.pos === pos && c.jml === tot && !pakai.has(c.kv) && Math.abs(MZ.hariSelisih(c.tgl, tgl)) <= KVX.HARI).sort((a, b) => Math.abs(MZ.hariSelisih(a.tgl, tgl)) - Math.abs(MZ.hariSelisih(b.tgl, tgl)));
    if (!C.length) { L.forEach((o) => o.e.push('tidak ada transaksi koran ' + akun + ' sebesar ' + KVB.angka(tot) + ' (±' + KVX.HARI + ' hari)')); return; }
    const c = C[0]; pakai.add(c.kv);
    const kunci = c.rows.some((t) => KV.terkunci(D, t.akun, t.rekon));
    const sama = c.rows.length === L.length && L.every((o, i) => c.rows[i] && c.rows[i].angId === o.a.id && c.rows[i].jml === o.jml && (o.merch === '' || MZ.norm(c.rows[i].merch) === MZ.norm(o.merch)));
    L.forEach((o) => { o.koran = c; o.grupN = L.length; if (kunci) o.e.push('bulan transaksi korannya terkunci'); else if (sama) o.sudah = 'sudah sesuai'; });
    if (!kunci && !sama && c.rows.some((t) => t.pindah)) L.forEach((o) => { o.awas = 'sekarang pindah ke ' + c.rows.find((t) => t.pindah).akunPindah + ' — pindahnya dilepas; catatan pengeluaran di ' + c.rows.find((t) => t.pindah).akunPindah + ' untuk transfer ini bisa jadi dobel'; });
  });
};
/* rencana tulis untuk baris yang dipilih (o.ok, dan untuk rincian: seluruh grupnya dipilih) */
KVX.rencana = function (D, jenis, H) {
  if (jenis === 'talangan') return KVL.rencanaTalangan(D, { baris: H.map((o) => ({ tgl: o.tgl, pinj: o.pj.id, angId: o.a.id, jml: o.jml, merch: o.merch, ket: o.ket })) });
  const R = kvlR(), info = [];
  if (jenis === 'manual') { H.forEach((o) => { const x = KVT.rencanaCatat(D, { pos: o.pos, tgl: o.tgl, akun: o.akun.nama, jml: o.jml, angId: o.a.id, merch: o.merch, ket: o.ket }); kvlGab(R, x.R); info.push(...x.info); }); return { R: KVT.angBaru(D, R), info }; }
  const G = {}; H.forEach((o) => { (G[o.koran.kv] = G[o.koran.kv] || []).push(o); });
  Object.values(G).forEach((L) => { const c = L[0].koran; info.push(...KVL.pecahDari(D, R, c.rows, L.map((o) => ({ angId: o.a.id, jml: o.jml, merch: o.merch, ket: o.ket, pinj: KVT.pinjPecahan(D, { angId: o.a.id }, null, o.merch, c.cb) })), { alasan: 'rincian dari CSV' })); });
  return { R: KVT.angBaru(D, R), info };
};
/* ---------- template & daftar ---------- */
const kvxSel = (v) => { const s = String(v == null ? '' : v); return /[;"\n,]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
KVX.tulisCsv = (L) => '\uFEFF' + L.map((r) => (r.length === 1 && /^#/.test(r[0]) ? r[0].replace(/[;\r\n]/g, ',') : r.map(kvxSel).join(';'))).join('\r\n') + '\r\n';   // baris catatan (#) ditulis apa adanya
KVX.template = function (D, jenis) {
  const T = KVX.T[jenis], kel = D.ang.filter((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && !MZ.subjPinjaman(a)), k1 = kel[0] ? KVX.jalur(kel[0]) : 'Kategori › Subkategori › Subjek', k2 = kel[1] ? KVX.jalur(kel[1]) : k1;
  const akun = (D.akun.find((a) => a.jenis === 'kartu') || D.akun.find((a) => a.jenis !== 'aset') || { nama: 'BCA 1234' }).nama, h = D.pinj.find((p) => p.jenis !== 'Piutang'), kini = MZ.hariIni();
  const catatan = ['# ' + T.nama + ': ' + T.ket + '.', '# Baris berawalan # diabaikan — boleh dihapus. Tanggal: 2026-12-05 atau 05/12/2026. Jumlah: 1.500.000 atau 1500000.', '# Kategori: Kategori › Subkategori › Subjek (lihat file daftar), cukup bagian belakangnya bila tidak ambigu, atau Anggaran Id.'];
  if (jenis === 'rincian') catatan.push('# Grup: baris dengan Grup sama = pecahan satu transaksi koran (totalnya harus sama dengan nominal koran). Kosong = satu baris satu transaksi.');
  const ex = jenis === 'talangan' ? [[kini, h ? h.nama : 'Nama hutang', k1, '1.500.000', '', 'contoh: SPP Desember'], [kini, h ? h.nama : 'Nama hutang', k2, '250.000', '', '']]
    : jenis === 'manual' ? [[kini, akun, 'Keluar', k1, '125.000', 'Toko contoh', 'contoh'], [kini, akun, 'Keluar', k2, '80.000', '', '']]
    : [['1', kini, akun, k1, '300.000', 'Toko A', 'barang 1'], ['1', kini, akun, k2, '200.000', 'Toko A', 'barang 2'], ['', kini, akun, k1, '75.000', '', '']];
  return catatan.map((c) => [c]).concat([T.kol]).concat(ex);
};
KVX.daftar = function (D) {
  const L = [['Jenis', 'Nama', 'Pos', 'Kelompok', 'Anggaran Id']];
  D.ang.filter((a) => !MZ.isPindahKat(a.kat)).slice().sort((x, y) => x.pos.localeCompare(y.pos) || KVX.jalur(x).localeCompare(KVX.jalur(y))).forEach((a) => L.push(['Kategori', KVX.jalur(a), a.pos, a.kel || '', a.id]));
  D.akun.filter((a) => a.aktif !== false && a.jenis !== 'aset').forEach((a) => L.push(['Akun', a.nama, a.tipe || a.jenis || '', '', '']));
  D.pinj.forEach((p) => L.push(['Pinjaman', p.nama, p.jenis, '', p.id]));
  return L;
};
