/* ===== Maalmizaniy · UJI catatan dari Excel (CSV) — tampilan: ui-x.js =====
   Tiga template, diisi di Excel lalu disimpan sebagai CSV (pemisah ; , atau tab; baris berawalan # diabaikan):
     talangan : Tanggal · Ditalangi oleh · Kategori · Jumlah · Merchant · Keterangan  → pasangan di akun Ditalangi (KVL.rencanaTalangan)
     manual   : Tanggal · Akun · Arah · Kategori · Jumlah · Merchant · Keterangan     → catatan manual (ditautkan saat korannya diimpor)
     rincian  : Grup · Tanggal · Akun · Kategori · Jumlah · Merchant · Keterangan      → melengkapi transaksi koran yang sudah ada
                (Grup sama = pecahan satu transaksi; totalnya = nominal koran; dicari di akun itu, ±3 hari)
   Kategori ditulis "Kategori › Subkategori › Subjek" (> | · juga boleh; / bagian dari nama), cukup bagian belakangnya bila tidak ambigu, atau Anggaran Id.
   Impor hanya menambah/melengkapi; baris yang sudah ada dilewati.
   Talangan (20 Des): SATU file = SATU pinjaman. Impor ulang menyamakan isi pinjaman itu dengan file:
     baris sama = dilewati · berbeda (tanggal sama, jumlah atau kategori sama) = diubah · baru = ditambah ·
     biaya talangan pinjaman itu yang tidak ada di file (termasuk duplikat) = diusulkan dihapus. */
const KVX = {};
KVX.T = {
  talangan: { nama: 'Talangan', kol: ['Tanggal', 'Bulan', 'Ditalangi oleh', 'Kategori', 'Keterangan', 'Jumlah', 'Merchant', 'Kelompok'], alias: { Kelompok: ['Grup'], Bulan: ['Bulan Anggaran', 'Untuk Bulan', 'Periode'] }, wajib: ['Tanggal', 'Ditalangi oleh', 'Kategori', 'Jumlah'], ket: 'biaya yang dibayar dulu oleh pemberi pinjaman → hutang bertambah, biaya tetap di kategorinya' },
  manual: { nama: 'Catatan manual', kol: ['Tanggal', 'Akun', 'Arah', 'Kategori', 'Jumlah', 'Merchant', 'Keterangan'], wajib: ['Tanggal', 'Akun', 'Kategori', 'Jumlah'], ket: 'transaksi yang belum ada di koran (mis. kartu kredit sementara) → ditautkan otomatis saat korannya diimpor' },
  /* pelengkap: cukup Tanggal + Nominal; akunnya dicari sendiri di semua koran (KVR.cocokTeks) */
  pelengkap: { nama: 'Pelengkap', kol: ['Tanggal', 'Nominal', 'Isi', 'Merchant', 'Kategori'], alias: { Nominal: ['Jumlah', 'Total', 'Total (Rp)', 'Harga'], Isi: ['Produk', 'Nama Barang', 'Barang', 'Keterangan'] }, wajib: ['Tanggal', 'Nominal'], ket: 'memberi isi pada belanja yang sudah ada di koran' },
  rincian: { nama: 'Rincian transaksi koran', kol: ['Grup', 'Tanggal', 'Akun', 'Kategori', 'Jumlah', 'Merchant', 'Keterangan'], wajib: ['Tanggal', 'Akun', 'Kategori', 'Jumlah'], ket: 'melengkapi transaksi koran yang sudah ada: kategori, merchant, keterangan; Grup sama = dipecah' }
};
KVX.HARI = ATURAN.HARI_COCOK;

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
/* kolom Bulan → bulan anggaran 'yyyymm'; kosong = dari tanggal (''); 'Jan' tanpa tahun = tahun terdekat dari tanggal; tak terbaca = null */
KVX.bulan = function (v, tgl) {
  const s = String(v == null ? '' : v).trim(); if (!s) return ''; let m;
  if ((m = /^(\d{4})(\d{2})$/.exec(s)) && +m[2] >= 1 && +m[2] <= 12) return s;
  if ((m = /^([A-Za-z]+)\.?$/.exec(s)) && KVX.bln(m[1])) { if (!/^\d{4}-/.test(tgl || '')) return null; const y = +tgl.slice(0, 4), mo = KVX.bln(m[1]), t = +tgl.slice(5, 7), yy = mo - t > 6 ? y - 1 : t - mo > 6 ? y + 1 : y; return yy + String(mo).padStart(2, '0'); }
  const i = KVX.tglInfo(s); return i.tgl ? i.tgl.slice(0, 4) + i.tgl.slice(5, 7) : null;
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
KVX.BLN = { jan: 1, januari: 1, january: 1, feb: 2, februari: 2, february: 2, mar: 3, maret: 3, march: 3, apr: 4, april: 4, mei: 5, may: 5, jun: 6, juni: 6, june: 6, jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, agustus: 8, aug: 8, august: 8, sep: 9, sept: 9, september: 9, okt: 10, oktober: 10, oct: 10, october: 10, nov: 11, nopember: 11, november: 11, des: 12, desember: 12, dec: 12, december: 12 };
KVX.bln = (w) => KVX.BLN[String(w || '').toLowerCase().replace(/\.$/, '')] || 0;
/* tanggal lengkap → 'yyyy-mm-dd'; KVX.tglInfo juga mengenali bulan saja ("Jan 2026", "2026-01") → tanggal 1, ditandai kira */
KVX.tgl = (v) => KVX.tglInfo(v).tgl && !KVX.tglInfo(v).kira ? KVX.tglInfo(v).tgl : '';
KVX.tglInfo = function (v) {
  let s = String(v == null ? '' : v).trim().replace(/^[A-Za-z]+,\s*/, '').replace(/\s+/g, ' '), m;   // "Saturday, 24 January 2026" / "Sabtu, 24 Januari 2026"
  const ok = (y, mo, d) => { y = +y; if (y < 100) y += 2000; const dt = new Date(Date.UTC(y, mo - 1, d)); return mo >= 1 && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === +d ? y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0') : ''; };
  const r = (t, kira) => ({ tgl: t || '', kira: !!(t && kira) });
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return r(ok(m[1], +m[2], +m[3]));
  if ((m = /^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{2,4})$/.exec(s))) return r(ok(m[3], +m[2], +m[1]));
  if ((m = /^(\d{1,2})[\s\-]+([A-Za-z]+)\.?[\s\-,]+(\d{2,4})$/.exec(s)) && KVX.bln(m[2])) return r(ok(m[3], KVX.bln(m[2]), +m[1]));
  if ((m = /^([A-Za-z]+)\.? (\d{1,2}),? (\d{4})$/.exec(s)) && KVX.bln(m[1])) return r(ok(m[3], KVX.bln(m[1]), +m[2]));   // January 24, 2026
  if (/^\d{5}(\.\d+)?$/.test(s)) { const dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(+s) * 864e5); return r(dt.toISOString().slice(0, 10)); }   // nomor seri Excel
  if ((m = /^([A-Za-z]+)\.?[\s\-]+(\d{2,4})$/.exec(s)) && KVX.bln(m[1])) return r(ok(m[2], KVX.bln(m[1]), 1), true);   // bulan saja
  if ((m = /^(\d{4})-(\d{1,2})$/.exec(s)) || (m = /^(\d{1,2})[/\-](\d{4})$/.exec(s))) { const y = m[1].length === 4 ? m[1] : m[2], mo = m[1].length === 4 ? m[2] : m[1]; return r(ok(y, +mo, 1), true); }
  return r('');
};
/* ---------- nama → data ---------- */
KVX.jalur = (a) => [a.kat, a.sub, a.subj, a.obj].filter(Boolean).join(' › ');
KVX.lev = function (x, y) { if (x === y) return 0; const m = x.length, n = y.length; if (Math.abs(m - n) > 3) return 9; let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = c; } return p[n]; };
KVX.mirip = (x, y) => x === y || (Math.min(x.length, y.length) >= 4 && (x.startsWith(y) || y.startsWith(x))) || KVX.lev(x, y) <= Math.max(1, Math.floor(Math.max(x.length, y.length) / 7));
KVX.kategori = function (D, teks, pos) {
  const s = String(teks || '').trim(); if (!s) return { e: 'kategori kosong', kosong: true };
  if (D.angBy[s]) { const a = D.angBy[s]; return pos && a.pos !== pos ? { e: s + ' adalah kategori uang ' + a.pos.toLowerCase() } : { a }; }
  const p = s.split(/\s*(?:›|>|\||·)\s*/).map(MZ.norm).filter(Boolean);
  const L = D.ang.filter((a) => (!pos || a.pos === pos) && !MZ.isPindahKat(a.kat)), pc = (x) => String(x || '').split(/\s*·\s*/).map(MZ.norm).filter(Boolean), A = (a) => [a.kat, a.sub, a.subj, a.obj].flatMap(pc);   // subkategori kosong dilewati; nama ber-"·" dipecah seperti teksnya
  const cari = (q, sama) => { const n = q.length; return L.filter((a) => { const X = A(a), B = a.obj ? X.slice(0, -pc(a.obj).length) : X, akhir = (Y) => Y.length >= n && Y.slice(-n).every((x, i) => sama(x, q[i])); return akhir(X) || (a.obj && akhir(B)); }); };
  const pilih = (C, q) => { if (C.length === 1) return C[0]; const pas = C.filter((a) => !a.obj || MZ.norm(a.obj) === q[q.length - 1]); return pas.length === 1 ? pas[0] : (C.filter((a) => !a.obj).length === 1 ? C.find((a) => !a.obj) : null); };
  let C = cari(p, (x, y) => x === y), a = pilih(C, p); if (a) return { a };
  if (C.length > 1) return { e: 'kategori "' + s + '" ambigu: ' + C.slice(0, 3).map(KVX.jalur).join(' / ') + (C.length > 3 ? ' …' : '') };
  // objek yang belum ada → subjeknya
  if (p.length >= 2) { const q = p.slice(0, -1), C2 = cari(q, (x, y) => x === y).filter((x) => !x.obj); if (C2.length === 1) return { a: C2[0], catatan: 'objek "' + s.split(/\s*(?:›|>|\||·)\s*/).pop() + '" belum ada — dicatat ke subjeknya' }; }
  // salah ketik kecil / terpotong
  C = cari(p, KVX.mirip); a = pilih(C, p); if (!a && p.length >= 2) { const C3 = cari(p.slice(0, -1), KVX.mirip).filter((x) => !x.obj); if (C3.length === 1) a = C3[0]; }
  if (a) return { a, catatan: 'dibaca sebagai ' + KVX.jalur(a) };
  return { e: 'kategori "' + s + '" tidak ditemukan' + (pos ? ' (uang ' + pos.toLowerCase() + ')' : '') };
};
/* kategori kosong: ditebak dari merchant / keterangan (aturan Merchant, lalu riwayat transaksi) */
KVX.tebak = function (D, merch, ket, pos) {
  const ok = (a) => a && a.pos === pos && !MZ.isPindahKat(a.kat) && !MZ.subjPinjaman(a), m = MZ.norm(merch), k = MZ.norm(ket);
  if (m) { const r = D.merch.find((x) => MZ.norm(x.nama) === m && ok(D.angBy[x.angId])); if (r) return D.angBy[r.angId];
    const n = {}; D.trx.forEach((t) => { if (MZ.norm(t.merch) === m && ok(D.angBy[t.angId])) n[t.angId] = (n[t.angId] || 0) + 1; }); const b = Object.entries(n).sort((x, y) => y[1] - x[1])[0]; if (b) return D.angBy[b[0]]; }
  const teks = [merch, ket].filter(Boolean).join(' '); if (teks) { const h = KVM.aturan(D).filter((x) => x.kata && !x.batas && x.kata.length >= 3 && ok(D.angBy[x.angId]) && IMPOR.cocokKata(x.kata, teks)).sort((x, y) => y.kata.length - x.kata.length)[0]; if (h) return D.angBy[h.angId]; }
  if (k) { const n = {}; D.trx.forEach((t) => { if (t.ket && MZ.norm(KVT.polos(t.ket)) === k && ok(D.angBy[t.angId])) n[t.angId] = (n[t.angId] || 0) + 1; }); const b = Object.entries(n).sort((x, y) => y[1] - x[1])[0]; if (b) return D.angBy[b[0]]; }
  return null;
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
KVX.baca = function (D, jenis, teks, opsi) {
  const T = KVX.T[jenis], L = KVX.csv(teks); if (!L.length) throw new Error('File kosong.');
  const h = L[0].sel.map((x) => MZ.norm(x)), idx = {}; T.kol.forEach((k) => { idx[k] = h.indexOf(MZ.norm(k)); ((T.alias || {})[k] || []).forEach((x) => { if (idx[k] < 0) idx[k] = h.indexOf(MZ.norm(x)); }); });
  const kurang = T.wajib.filter((k) => idx[k] < 0 && !(opsi && opsi.pinj && k === 'Ditalangi oleh')); if (kurang.length) throw new Error('Kolom ' + kurang.join(', ') + ' tidak ada di baris judul. Pakai template ' + T.nama + '.');
  const ambil = (r, k) => (idx[k] >= 0 ? String(r.sel[idx[k]] == null ? '' : r.sel[idx[k]]).trim() : '');
  return L.slice(1).map((r) => { const o = { no: r.no }; T.kol.forEach((k) => { o[k] = ambil(r, k); }); return o; });
};
/* periksa: tiap baris → { no, ok, e, ...nilai terbaca, sudah } */
KVX.periksa = function (D, jenis, B, U, opsi) {
  U = U || {}; opsi = opsi || {}; const pjF = opsi.pinj ? D.pinj.find((q) => q.id === opsi.pinj) : null; let kelAkhir = 'H';   // Kelompok kosong = sama dengan baris di atasnya (seperti kelompok di Excel)
  const H = B.map((r) => {
    const o = { no: r.no, r, e: [], cat: [], merch: r.Merchant || '', ket: r.Keterangan || '' }, err = (x) => { if (x) o.e.push(x); }, u = U[r.no] || {};
    if (u.tgl) o.tgl = u.tgl; else { const ti = KVX.tglInfo(r.Tanggal); o.tgl = ti.tgl; if (ti.kira) o.cat.push('hanya bulan — dipakai tanggal ' + MZ.tglLabel(ti.tgl)); }
    if (!o.tgl) { err('tanggal "' + r.Tanggal + '" tidak terbaca'); o.perluTgl = true; }
    o.jml = KVX.angka(r.Jumlah); if (!(o.jml > 0)) err('jumlah "' + r.Jumlah + '" tidak valid');
    const kat = (pos, posT) => { if (u.angId && D.angBy[u.angId]) { o.a = D.angBy[u.angId]; return; } const k = KVX.kategori(D, r.Kategori, pos);
      if (k.kosong && (pos || posT)) { const t = KVX.tebak(D, o.merch, o.ket, pos || posT); if (t) { o.a = t; o.cat.push('kategori ditebak: ' + KVX.jalur(t)); return; } }
      o.a = k.a; if (k.catatan) o.cat.push(k.catatan); if (k.e) { err(k.e); o.perluKat = true; } };
    if (jenis === 'talangan') { o.kel = String(r.Kelompok || '').trim() ? (kelAkhir = KVL.kelompokTeks(r.Kelompok)) : kelAkhir; o.bln = KVX.bulan(r.Bulan, o.tgl); if (o.bln === null) err('Bulan "' + r.Bulan + '" tidak terbaca (contoh: Jan 2026 atau 2026-01)'); const p = pjF && !String(r['Ditalangi oleh'] || '').trim() ? { p: pjF } : KVX.pinjaman(D, u.pinj || r['Ditalangi oleh']); o.pj = p.p; err(p.e); if (pjF && o.pj && o.pj.id !== pjF.id) err('baris untuk ' + o.pj.nama + ' — file ini untuk ' + pjF.nama + ' (satu file satu pinjaman)'); kat('Keluar'); if (o.a && MZ.subjPinjaman(o.a)) { err('kategori talangan harus biaya, bukan subjek pinjaman'); o.perluKat = true; } }
    else {
      const ak = KVX.akun(D, r.Akun); o.akun = ak.a; err(ak.e);
      o.pos = jenis === 'manual' ? (/^m/i.test(r.Arah || '') ? 'Masuk' : /^k/i.test(r.Arah || '') || !r.Arah ? 'Keluar' : '') : '';
      if (jenis === 'manual' && !o.pos) err('arah "' + r.Arah + '" harus Keluar atau Masuk');
      kat(o.pos || null, 'Keluar');
      if (o.akun && o.tgl && KV.terkunci(D, o.akun.nama, MZ.ymOfTgl(o.tgl))) err('bulan ' + MZ.ymLabel(MZ.ymOfTgl(o.tgl)) + ' ' + o.akun.nama + ' terkunci');
      if (jenis === 'rincian') o.grup = r.Grup ? r.Grup : '#' + r.no;
    }
    return o;
  });
  // talangan yang sudah ada: dilewati — kecuali kolom Kelompok/Grup diisi dan kelompoknya berbeda (mis. diimpor sebelum ada kolom Kelompok) → dipindah kelompoknya
  if (jenis === 'talangan' && pjF) { KVX.samakan(D, H, pjF, B.some((r) => String(r.Kelompok || '').trim())); H.forEach((o) => { o.ok = !o.e.length && !o.sudah; }); return H; }
  if (jenis === 'talangan') { const kelAda = B.some((r) => String(r.Kelompok || '').trim()), pakai = new Set();
    H.forEach((o) => { if (o.e.length) return; const t = D.trx.find((x) => !pakai.has(x) && x.akun === KVL.TLG && x.pos === 'Keluar' && x.tgl === o.tgl && x.jml === o.jml && x.angId === o.a.id); if (!t) return; pakai.add(t);
      const bedaK = kelAda && KVL.kelompokK(t.id) !== o.kel, bedaP = kelAda && t.idPinjaman !== o.pj.id, bedaB = !!o.bln && o.bln !== t.bln;
      if (KVL.reK.test(t.id || '') && (bedaK || bedaP || bedaB)) { o.ganti = t; o.awas = 'sudah ada — ' + [bedaK && 'dipindah ke ' + KVL.KEL[o.kel], bedaB && 'bulan ' + MZ.ymLabel(o.bln), bedaP && 'ditautkan ke ' + o.pj.nama].filter(Boolean).join(', '); }
      else o.sudah = 'sudah ada di ' + KVL.TLG; }); }
  if (jenis === 'manual') H.forEach((o) => { if (o.e.length) return;
    const t = D.trx.find((x) => x.akun === o.akun.nama && x.pos === o.pos && x.jml === o.jml && x.tgl === o.tgl && x.angId === o.a.id); if (t) { o.sudah = 'sudah tercatat'; return; }
    const k = D.trx.find((x) => x.akun === o.akun.nama && x.kvId && x.pos === o.pos && x.jml === o.jml && Math.abs(MZ.hariSelisih(x.tgl, o.tgl)) <= KVX.HARI);
    if (k) o.awas = 'mungkin sudah ada di koran (' + MZ.tglLabel(k.tgl) + ')' + (KVT.tercakup(D, o.akun.nama, o.tgl) ? '' : ''); else if (KVT.tercakup(D, o.akun.nama, o.tgl)) o.awas = 'koran ' + o.akun.nama + ' sudah mencakup tanggal ini — tidak dihitung di saldo'; });
  if (jenis === 'rincian') KVX.cocokRincian(D, H);
  H.forEach((o) => { o.ok = !o.e.length && !o.sudah; });
  return H;
};
/* talangan satu pinjaman: cocokkan baris file dengan biaya talangan pinjaman itu, satu-satu.
   1) tanggal + jumlah + kategori sama → sama (atau diubah bila kelompok/bulan/keterangan/merchant beda)
   2) sisa: tanggal sama dan (jumlah ATAU kategori sama) → diubah
   3) biaya pinjaman itu yang tidak terpakai → H.hapus (duplikat ikut di sini). Bila ada baris bermasalah, tidak ada yang diusulkan dihapus. */
KVX.ketT = (t) => KVT.polos(t.ket).replace(/^ditalangi .*/i, '').trim();
KVX.samakan = function (D, H, pj, kelAda) {
  const E = D.trx.filter((t) => KVL.biayaTlg(t) && t.idPinjaman === pj.id).sort((a, b) => a.tgl.localeCompare(b.tgl) || a._r - b._r), pakai = new Set();
  const beda = (o, t) => { const L = [];
    if (t.jml !== o.jml) L.push('jumlah ' + KVB.angka(t.jml) + ' → ' + KVB.angka(o.jml)); if (t.angId !== o.a.id) L.push('kategori → ' + KVA.nama(o.a));
    if (kelAda && KVL.kelompokK(t.id) !== o.kel) L.push('kelompok → ' + KVL.KEL[o.kel]); if (o.bln && o.bln !== t.bln) L.push('bulan → ' + MZ.ymLabel(o.bln));
    if (MZ.norm(KVX.ketT(t)) !== MZ.norm(o.ket)) L.push('keterangan'); if (MZ.norm(t.merch || '') !== MZ.norm(o.merch || '')) L.push('merchant'); return L; };
  const pasang = (o, t) => { pakai.add(t); o.t = t; if (!kelAda) o.kel = KVL.kelompokK(t.id); const L = beda(o, t); if (KV.terkunci(D, t.akun, t.rekon) && L.length) o.e.push('bulan ' + MZ.ymLabel(t.rekon) + ' ' + KVL.TLG + ' terkunci'); else if (L.length) { o.ubah = L; o.awas = 'diubah: ' + L.join(', '); } else o.sudah = 'sama'; };
  const siap = H.filter((o) => !o.e.length);
  siap.forEach((o) => { const t = E.find((x) => !pakai.has(x) && x.tgl === o.tgl && x.jml === o.jml && x.angId === o.a.id); if (t) pasang(o, t); });
  siap.filter((o) => !o.t).forEach((o) => { const t = E.find((x) => !pakai.has(x) && x.tgl === o.tgl && (x.jml === o.jml || x.angId === o.a.id)); if (t) pasang(o, t); });
  siap.filter((o) => !o.t && !o.e.length).forEach((o) => { o.baru = true; });
  // baris bermasalah yang tanggal & jumlahnya terbaca tetap "memegang" pasangannya supaya tidak ikut diusulkan dihapus
  H.filter((o) => o.e.length && o.tgl && o.jml > 0).forEach((o) => { const t = E.find((x) => !pakai.has(x) && x.tgl === o.tgl && x.jml === o.jml); if (t) pakai.add(t); });
  siap.forEach((o) => { const n = siap.filter((x) => x.tgl === o.tgl && x.jml === o.jml && x.a.id === o.a.id).length; if (n > 1) o.cat.push('ada ' + n + ' baris kembar di file ini — hapus di Excel bila memang dobel'); });
  const sisa = E.filter((t) => !pakai.has(t)), salah = H.some((o) => o.e.length);
  H.pj = pj; H.ada = E.length; H.cocok = E.length - sisa.length;
  H.hapus = salah ? [] : sisa.map((t) => ({ t, kunci: KV.terkunci(D, t.akun, t.rekon), dobel: E.some((x) => x !== t && pakai.has(x) && x.tgl === t.tgl && x.jml === t.jml && x.angId === t.angId) }));
  H.hapusTunda = salah ? sisa.length : 0;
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
KVX.rencana = function (D, jenis, H, opsi) {
  if (jenis === 'talangan' && opsi && opsi.pinj) {
    const pj = D.pinj.find((q) => q.id === opsi.pinj), N = H.filter((o) => o.baru), G = H.filter((o) => o.ubah), X = (opsi.hapus || []).filter((t) => !KV.terkunci(D, t.akun, t.rekon));
    const R = N.length ? KVL.rencanaTalangan(D, { baris: N.map((o) => ({ tgl: o.tgl, bln: o.bln, pinj: pj.id, kel: o.kel, angId: o.a.id, jml: o.jml, merch: o.merch, ket: o.ket })) }).R : kvlR();
    G.forEach((o) => { const t = o.t; kvlGab(R, KVT.rencanaUbah(D, t, { v: 'A:' + o.a.id, merch: o.merch, ket: o.ket || 'ditalangi ' + pj.nama, tgl: o.tgl, akun: KVL.TLG, jml: o.jml, biaya: 0, pinj: pj.id, bln: o.bln || t.bln }).R);
      const id = KVL.reK.test(t.id || '') ? (o.kel === 'B' ? 'TLB' : 'TLG') + t.id.slice(3) : t.id; if (id !== t.id) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id', lama: t.id, baru: id, alasan: 'talangan: kelompok dari CSV' }); });
    if (X.length) kvlGab(R, KVT.rencanaHapus(D, X).R);
    KVL.susunTalangan(D, R);
    return { R: KVT.angBaru(D, R), info: [] }; }
  if (jenis === 'talangan') { const G = H.filter((o) => o.ganti), N = H.filter((o) => !o.ganti), R = N.length ? KVL.rencanaTalangan(D, { baris: N.map((o) => ({ tgl: o.tgl, bln: o.bln, pinj: o.pj.id, kel: o.kel, angId: o.a.id, jml: o.jml, merch: o.merch, ket: o.ket })) }).R : { ubah: [], tambah: [], hapusBaris: [] };
    G.forEach((o) => { const t = o.ganti, id = (o.kel === 'B' ? 'TLB' : 'TLG') + t.id.slice(3); KVT.cekKunci(D, [t]); if (id !== t.id) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id', lama: t.id, baru: id, alasan: 'talangan: kelompok dari CSV' }); if (t.idPinjaman !== o.pj.id) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id Pinjaman', lama: t.idPinjaman || '', baru: o.pj.id, alasan: 'talangan: pinjaman dari CSV' }); if (o.bln && o.bln !== t.bln) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Bulan Transaksi', lama: t.bln, baru: o.bln, alasan: 'talangan: bulan dari CSV' }); });
    if (G.length) KVL.susunTalangan(D, R);
    return { R, info: [] }; }
  if (jenis === 'talangan') return KVL.rencanaTalangan(D, { baris: H.map((o) => ({ tgl: o.tgl, pinj: o.pj.id, kel: o.kel, angId: o.a.id, jml: o.jml, merch: o.merch, ket: o.ket })) });
  const R = kvlR(), info = [];
  if (jenis === 'manual') { H.forEach((o) => { const x = KVT.rencanaCatat(D, { pos: o.pos, tgl: o.tgl, akun: o.akun.nama, jml: o.jml, angId: o.a.id, merch: o.merch, ket: o.ket }); kvlGab(R, x.R); info.push(...x.info); }); return { R: KVT.angBaru(D, R), info }; }
  const G = {}; H.forEach((o) => { (G[o.koran.kv] = G[o.koran.kv] || []).push(o); });
  Object.values(G).forEach((L) => { const c = L[0].koran; info.push(...KVL.pecahDari(D, R, c.rows, L.map((o) => ({ angId: o.a.id, jml: o.jml, merch: o.merch, ket: o.ket, pinj: KVT.pinjPecahan(D, { angId: o.a.id }, null, o.merch, c.cb) })), { alasan: 'rincian dari CSV' })); });
  return { R: KVT.angBaru(D, R), info };
};
/* ---------- template & daftar ---------- */
const kvxSel = (v) => { const s = String(v == null ? '' : v); return /[;"\n,]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
KVX.tulisCsv = (L) => '\uFEFF' + L.map((r) => r.map(kvxSel).join(',')).join('\r\n') + '\r\n';   // pemisah koma (Excel langsung memecah kolom); baris catatan # dikutip bila perlu
KVX.tglCsv = (t) => (/^\d{4}-\d{2}-\d{2}$/.test(t || '') ? t.slice(8, 10) + '/' + t.slice(5, 7) + '/' + t.slice(0, 4) : t || '');   // seperti di Excel: 24/01/2026
KVX.blnCsv = (ym) => (/^\d{6}$/.test(ym || '') ? ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][+ym.slice(4) - 1] + ' ' + ym.slice(0, 4) : '');
KVX.jmlCsv = (sen) => String(sen / 100);
KVX.template = function (D, jenis) {
  const T = KVX.T[jenis], kel = D.ang.filter((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && !MZ.subjPinjaman(a)), k1 = kel[0] ? KVX.jalur(kel[0]) : 'Kategori › Subkategori › Subjek', k2 = kel[1] ? KVX.jalur(kel[1]) : k1;
  const akun = (D.akun.find((a) => a.jenis === 'kartu') || D.akun.find((a) => a.jenis !== 'aset') || { nama: 'BCA 1234' }).nama, h = D.pinj.find((p) => p.jenis !== 'Piutang'), kini = KVX.tglCsv(MZ.hariIni()), blnKini = KVX.blnCsv(KV.ymAng(MZ.hariIni()));
  const catatan = ['# ' + T.nama + ': ' + T.ket + '.', '# Baris berawalan # diabaikan — boleh dihapus. Tanggal: 05/12/2026 atau 2026-12-05. Jumlah: 1500000 atau 1.500.000.', '# Kategori: Kategori › Subkategori › Subjek (lihat file daftar), cukup bagian belakangnya bila tidak ambigu, atau Anggaran Id.'];
  if (jenis === 'talangan') catatan.push('# Bulan: bulan tabel pinjaman yang dituju (Jan 2026, Jan, atau 2026-01); kosong = dari tanggal (bulan anggaran 25–24).', '# Kelompok: Hutang baru atau Bulanan (kosong = sama dengan baris di atasnya; baris pertama kosong = Hutang baru). Jadi kolom terpisah di tabel pinjaman; Terima dijumlahkan otomatis per bulan & kelompok.');
  if (jenis === 'rincian') catatan.push('# Grup: baris dengan Grup sama = pecahan satu transaksi koran (totalnya harus sama dengan nominal koran). Kosong = satu baris satu transaksi.');
  const ex = jenis === 'talangan' ? [[kini, blnKini, h ? h.nama : 'Nama hutang', k1, 'contoh: SPP Desember', '1500000', '', 'Hutang baru'], [kini, blnKini, h ? h.nama : 'Nama hutang', k2, '', '250000', '', 'Bulanan']]
    : jenis === 'manual' ? [[kini, akun, 'Keluar', k1, '125000', 'Toko contoh', 'contoh'], [kini, akun, 'Keluar', k2, '80000', '', '']]
    : [['1', kini, akun, k1, '300000', 'Toko A', 'barang 1'], ['1', kini, akun, k2, '200000', 'Toko A', 'barang 2'], ['', kini, akun, k1, '75000', '', '']];
  return catatan.map((c) => [c]).concat([T.kol]).concat(ex);
};
/* biaya talangan → CSV berformat template Talangan (bisa diimpor ulang; yang sudah ada dikenali) */
KVX.csvTalangan = function (D, L, pj) {
  const T = KVX.T.talangan, cat = pj ? [['# Talangan ' + pj.nama + ' — satu file untuk satu pinjaman. Ubah, tambah, atau hapus barisnya di sini lalu impor ulang dari laci pinjaman: isi pinjaman ini disamakan dengan file (yang tidak ada di file diusulkan dihapus).'], ['# Tanggal 05/12/2026 · Bulan = bulan tabel pinjaman (kosong = dari tanggal) · Kategori: Kategori › Subkategori › Subjek · Kelompok: Hutang baru / Bulanan. Baris berawalan # diabaikan.']] : [], rows = L.slice().sort((x, y) => KVL.kelompokK(y.id).localeCompare(KVL.kelompokK(x.id)) || x.tgl.localeCompare(y.tgl) || x._r - y._r);
  return cat.concat([T.kol]).concat(rows.map((t) => { const a = D.angBy[t.angId], p = D.pinj.find((q) => q.id === t.idPinjaman); return [KVX.tglCsv(t.tgl), KVX.blnCsv(t.bln), p ? p.nama : t.idPinjaman || '', a ? KVX.jalur(a) : t.subj || '', KVT.polos(t.ket).replace(/^ditalangi .*/i, ''), KVX.jmlCsv(t.jml), t.merch || '', KVL.KEL[KVL.kelompokK(t.id)]]; }));
};
KVX.daftar = function (D) {
  const L = [['Jenis', 'Nama', 'Pos', 'Kelompok', 'Anggaran Id']];
  D.ang.filter((a) => !MZ.isPindahKat(a.kat)).slice().sort((x, y) => x.pos.localeCompare(y.pos) || KVX.jalur(x).localeCompare(KVX.jalur(y))).forEach((a) => L.push(['Kategori', KVX.jalur(a), a.pos, a.kel || '', a.id]));
  D.akun.filter((a) => a.aktif !== false && a.jenis !== 'aset').forEach((a) => L.push(['Akun', a.nama, a.tipe || a.jenis || '', '', '']));
  D.pinj.forEach((p) => L.push(['Pinjaman', p.nama, p.jenis, '', p.id]));
  return L;
};

/* ===================== Excel (.xlsx) — Tahap B =====================
   SATU file berisi lembar Petunjuk · Pelengkap · Catatan manual · Talangan (+ Daftar tersembunyi untuk pilihan).
   Kategori ditulis bertingkat: Kategori → Subkategori → Subjek (pilihan Subkategori & Subjek mengikuti kolom kirinya).
   Kolom Id tersembunyi (Catatan manual & Talangan): unggah ulang baris yang sama = dilewati · berubah = diperbarui ·
   baru = ditambah · yang tidak ada di file TIDAK dihapus. Baris kosong sudah diberi Id; baris tanpa Id diberi Id dari isinya. */
KVX.KOSONG_SUB = '–';   // Subkategori kosong di daftar pilihan
KVX.BUKU = {
  pelengkap: { lembar: 'Pelengkap', kol: ['Tanggal', 'Nominal', 'Isi', 'Kategori', 'Subjek'] },
  manual: { lembar: 'Catatan manual', kol: ['Id', 'Tanggal', 'Akun', 'Arah', 'Kategori', 'Subkategori', 'Subjek', 'Jumlah', 'Merchant', 'Keterangan'] },
  talangan: { lembar: 'Talangan', kol: ['Id', 'Tanggal', 'Bulan', 'Ditalangi oleh', 'Kategori', 'Subkategori', 'Subjek', 'Jumlah', 'Merchant', 'Keterangan', 'Kelompok'] },
  // lembar lama (template sebelum 2 Jan 2027): tanpa Grup dibaca sebagai pelengkap (kolom Akun diabaikan), ber-Grup tetap memecah transaksi
  rincian: { lembar: 'Rincian koran', kol: ['Grup', 'Tanggal', 'Akun', 'Kategori', 'Subkategori', 'Subjek', 'Jumlah', 'Merchant', 'Keterangan'] },
};
KVX.ISI_KOSONG = 300;   // baris isian kosong (ber-Id & bervalidasi) per lembar
KVX.subjLabel = (a) => a.subj + (a.obj ? ' · ' + a.obj : '');
/* daftar pilihan: kategori (tanpa Pindah), pasangan Kategori|Subkategori, Kategori|Subkategori → Subjek, akun, arah, hutang, kelompok */
KVX.daftarBuku = function (D) {
  const A = D.ang.filter((a) => a.subj && !MZ.isPindahKat(a.kat) && a.kat !== KVC.DR.kat), u = (L) => [...new Set(L)];
  const kat = u(A.map((a) => a.kat)).sort((x, y) => x.localeCompare(y, 'id'));
  const sub = u(A.map((a) => a.kat + '\u0001' + (a.sub || KVX.KOSONG_SUB))).sort((x, y) => x.localeCompare(y, 'id')).map((x) => x.split('\u0001'));
  const subj = u(A.map((a) => a.kat + '|' + (a.sub || KVX.KOSONG_SUB) + '\u0001' + KVX.subjLabel(a))).sort((x, y) => x.localeCompare(y, 'id')).map((x) => x.split('\u0001'));
  const akun = D.akun.filter((a) => a.aktif !== false && a.jenis !== 'aset' && a.nama !== KVL.TLG).map((a) => a.nama), pinj = D.pinj.filter((p) => p.jenis !== 'Piutang').map((p) => p.nama);
  // kategori baru tidak punya Subkategori: kolomnya hanya ada bila memang dipakai. Subjek lalu dicari dari Kategori saja
  const adaSub = A.some((a) => a.sub && !KVK.tetap(a)); if (!adaSub) { const S1 = new Set(); subj.forEach((x) => { x[0] = x[0].split('|')[0]; }); for (let i = subj.length - 1; i >= 0; i--) { const k = subj[i].join('\u0001'); if (S1.has(k)) subj.splice(i, 1); S1.add(k); } }
  return { adaSub, kat, sub, subj, akun, arah: ['Keluar', 'Masuk'], pinj, kel: ['Hutang baru', 'Bulanan'] };
};
KVX.isiKat = (a, adaSub) => { const L = a ? [a.kat, a.sub || KVX.KOSONG_SUB, KVX.subjLabel(a)] : ['', '', '']; return adaSub === false ? [L[0], L[2]] : L; };
/* data yang sudah ada (bisa diubah di Excel lalu diimpor ulang): catatan manual & biaya talangan tahun itu */
KVX.manualAda = (D, thn) => D.trx.filter((t) => !t.kvId && !t.pindah && !KVL.talangan(t) && t.akun !== KVL.TLG && (t.pos === 'Keluar' || t.pos === 'Masuk') && D.angBy[t.angId] && (!thn || t.tgl.slice(0, 4) === String(thn)) && !KVT.pecahan(D, t)).sort((a, b) => a.tgl.localeCompare(b.tgl) || a._r - b._r);
KVX.talanganAda = (D, thn) => D.trx.filter((t) => KVL.biayaTlg(t) && (!thn || t.tgl.slice(0, 4) === String(thn))).sort((a, b) => a.tgl.localeCompare(b.tgl) || a._r - b._r);
KVX.bukuSpek = function (D, opsi) {
  opsi = opsi || {}; const L = KVX.daftarBuku(D), uid = opsi.uid || (() => MZ.uid('T')), n = opsi.kosong == null ? KVX.ISI_KOSONG : opsi.kosong, H = XLS.huruf;
  const nKat = Math.max(1, L.kat.length), nSub = Math.max(1, L.sub.length), nSj = Math.max(1, L.subj.length), nAk = Math.max(1, L.akun.length), nPj = Math.max(1, L.pinj.length);
  // pilihan bertingkat: Subkategori menurut Kategori (kolom kiri), Subjek menurut Kategori|Subkategori
  const pilKat = 'Daftar!$G$2:$G$' + (nKat + 1), pilSub = (k) => 'OFFSET(Daftar!$B$1,MATCH($' + k + '2,Daftar!$A:$A,0)-1,0,COUNTIF(Daftar!$A:$A,$' + k + '2),1)',
    pilSj = (k, s) => !L.adaSub ? 'OFFSET(Daftar!$E$1,MATCH($' + k + '2,Daftar!$D:$D,0)-1,0,COUNTIF(Daftar!$D:$D,$' + k + '2),1)' : 'OFFSET(Daftar!$E$1,MATCH($' + k + '2&"|"&$' + s + '2,Daftar!$D:$D,0)-1,0,COUNTIF(Daftar!$D:$D,$' + k + '2&"|"&$' + s + '2),1)';
  const kolKat = (iK) => !L.adaSub ? [{ judul: 'Kategori', lebar: 20, pilihan: pilKat, catatan: 'Pilih kategori; Subjek di kanannya mengikuti.' }, { judul: 'Subjek', lebar: 28, pilihan: pilSj(H(iK)) }] : [{ judul: 'Kategori', lebar: 20, pilihan: pilKat, catatan: 'Pilih kategori; Subkategori dan Subjek di kanannya mengikuti.' }, { judul: 'Subkategori', lebar: 20, pilihan: pilSub(H(iK)), catatan: '– = tanpa subkategori' }, { judul: 'Subjek', lebar: 26, pilihan: pilSj(H(iK), H(iK + 1)), catatan: 'Subjek · Objek bila ada objeknya' }];
  const idK = { judul: 'Id', lebar: 14, sembunyi: true }, tglK = { judul: 'Tanggal', lebar: 12, jenis: 'tgl', catatan: 'Tanggal transaksi, mis. 05/12/2026' }, jmlK = { judul: 'Jumlah', lebar: 14, jenis: 'uang' };
  const kosongId = (lebar) => Array.from({ length: n }, () => [uid()].concat(Array(lebar - 1).fill(null)));
  // Catatan manual
  const M = opsi.isi ? KVX.manualAda(D, opsi.thn) : [], kM = [idK, tglK, { judul: 'Akun', lebar: 16, pilihan: 'Daftar!$H$2:$H$' + (nAk + 1) }, { judul: 'Arah', lebar: 9, pilihan: 'Daftar!$I$2:$I$3' }].concat(kolKat(4), [jmlK, { judul: 'Merchant', lebar: 18 }, { judul: 'Keterangan', lebar: 34 }]);
  const bM = M.map((t) => [t.id, t.tgl, t.akun, t.pos].concat(KVX.isiKat(D.angBy[t.angId], L.adaSub), [t.jml / 100, t.merch || '', KVT.polos(t.ket)])).concat(kosongId(kM.length));
  // Talangan
  const T = opsi.isi ? KVX.talanganAda(D, opsi.thn) : [], kT = [idK, tglK, { judul: 'Bulan', lebar: 10, catatan: 'Bulan tabel pinjaman (Jan 2026); kosong = dari tanggal' }, { judul: 'Ditalangi oleh', lebar: 18, pilihan: 'Daftar!$J$2:$J$' + (nPj + 1) }].concat(kolKat(4), [jmlK, { judul: 'Merchant', lebar: 16 }, { judul: 'Keterangan', lebar: 28 }, { judul: 'Kelompok', lebar: 13, pilihan: 'Daftar!$K$2:$K$3', catatan: 'Hutang baru / Bulanan; kosong = sama dengan baris di atasnya' }]);
  const bT = T.map((t) => { const p = D.pinj.find((q) => q.id === t.idPinjaman); return [t.id, t.tgl, KVX.blnCsv(t.bln), p ? p.nama : ''].concat(KVX.isiKat(D.angBy[t.angId], L.adaSub), [t.jml / 100, t.merch || '', KVX.ketT(t), KVL.KEL[KVL.kelompokK(t.id)]]); }).concat(Array.from({ length: n }, () => Array(kT.length).fill(null)));
  // Pelengkap: cukup tanggal & nominal; tanpa akun, tanpa Id
  const kR = [Object.assign({}, tglK, { catatan: 'Tanggal belanja atau email tagihannya. Selisih sampai ' + KVX.HARI + ' hari dengan koran tetap ketemu.' }), { judul: 'Nominal', lebar: 14, jenis: 'uang', catatan: 'Persis yang dibayar, termasuk biaya layanan' }, { judul: 'Isi', lebar: 40, catatan: 'Boleh kosong, mis. Token listrik. Dipakai menebak kategorinya.' }].concat(kolKat(3).map((k) => Object.assign({}, k, { catatan: 'Boleh kosong. ' + (k.catatan || '') })));
  const petunjuk = ['Maalmizaniy · isian dari Excel', '',
    'Isi lembar yang diperlukan saja, simpan (tetap .xlsx), lalu unggah di Impor atau di Transaksi › Pelengkap. Judul kolom jangan diubah.',
    'PELENGKAP: memberi isi pada belanja yang sudah ada di koran. Wajib hanya Tanggal dan Nominal, misalnya 05/12/2026 dan 503000. Akunnya dicari sendiri di semua koran. Isi dan Kategori boleh kosong.',
    'Pelengkap tidak pernah menambah transaksi atau mengubah saldo. Yang belum ketemu tetap tersimpan dan dicocokkan lagi saat korannya masuk.',
    'CATATAN MANUAL: transaksi yang tidak ada di koran mana pun (tunai), atau korannya belum terbit. Baris di sini MENAMBAH transaksi, jadi jangan diisi dengan belanja yang sudah ada di koran.',
    'TALANGAN: biaya yang dibayar dulu oleh pemberi pinjaman. Hutangnya bertambah, biayanya tetap di kategorinya.',
    'Kategori: pilih Kategori dulu, lalu ' + (L.adaSub ? 'Subkategori dan ' : '') + 'Subjek. Pilihannya mengikuti kolom kirinya.' + (L.adaSub ? ' "–" = tanpa subkategori.' : ''),
    'Tanggal: 05/12/2026. Nominal dan Jumlah: angka saja (1500000), titik ribuan muncul sendiri.',
    'Mengunggah ulang file yang sama boleh: yang sama dilewati, yang berubah diperbarui, yang baru ditambah. Baris yang dihapus di Excel tidak menghapus transaksinya.',
    'Catatan manual dan Talangan: pakai baris kosong untuk isian baru, jangan menyalin baris lama (tiap baris punya Id tersembunyi). Untuk mengubah talangan yang baru diimpor, unduh file ini lagi.',
    opsi.isi ? 'File ini sudah berisi catatan manual dan talangan ' + (opsi.thn || '') + ', jadi bisa langsung diubah.' : ''].filter((x, i) => i < 2 || x);
  return { judul: 'Maalmizaniy · isian Excel', lembar: [
    { nama: 'Petunjuk', judul: false, beku: false, kolom: [{ judul: '', lebar: 110, jenis: 'catatan' }], baris: petunjuk.map((x, i) => [i === 0 ? x : x]) },
    { nama: KVX.BUKU.pelengkap.lembar, kolom: kR, baris: [], kosong: n },
    { nama: KVX.BUKU.manual.lembar, kolom: kM, baris: bM },
    { nama: KVX.BUKU.talangan.lembar, kolom: kT, baris: bT },
    { nama: 'Daftar', sembunyi: true, kolom: ['Kategori', 'Subkategori', '', 'Kategori|Subkategori', 'Subjek', '', 'Kategori', 'Akun', 'Arah', 'Ditalangi oleh', 'Kelompok'].map((j) => ({ judul: j, lebar: 18 })),
      baris: Array.from({ length: Math.max(nSub, nSj, nKat, nAk, nPj, 2) }, (_, i) => [(L.sub[i] || [])[0], (L.sub[i] || [])[1], null, (L.subj[i] || [])[0], (L.subj[i] || [])[1], null, L.kat[i], L.akun[i], L.arah[i], L.pinj[i], L.kel[i]].map((v) => (v == null ? null : v))) },
  ] };
};
/* ---------- membaca buku (hasil SheetJS: { namaLembar: [[sel…]] }) ---------- */
/* daftar pesanan/tagihan dari tempat lain (mis. catatan tagihan Shopee): ada tanggal, nominal, dan nama produk / nomor pesanan, tanpa akun & saldo */
KVX.judulPelengkap = (h) => { const ada = (...L) => L.some((x) => h.includes(MZ.norm(x))); return ada('Tanggal') && ada('Nominal', ...KVX.T.pelengkap.alias.Nominal) && ada('Produk', 'Nama Barang', 'No. Pesanan', 'No Pesanan', 'Nomor Pesanan') && !ada('Akun', 'Saldo', 'Debet', 'Debit', 'Kredit', 'Mutasi'); };
KVX.jenisLembar = function (nama, judul) {
  const n = MZ.norm(nama), h = (judul || []).map((x) => MZ.norm(x));
  if (n === 'daftar' || n === 'petunjuk') return '';   // lembar bantu di file unduhan, bukan isian
  const j = Object.keys(KVX.BUKU).find((k) => MZ.norm(KVX.BUKU[k].lembar) === n); if (j) return j;
  if (h.includes('ditalangi oleh')) return 'talangan'; if (KVX.judulPelengkap(h)) return 'pelengkap'; if (h.includes('grup') && h.includes('akun')) return 'rincian'; if (h.includes('arah') && h.includes('akun')) return 'manual'; return '';
};
KVX.selTeks = (v) => (v == null ? '' : v instanceof Date ? v.toISOString().slice(0, 10) : String(v)).trim();
KVX.dariBuku = function (D, sheets) {
  const out = [];
  Object.keys(sheets || {}).forEach((nama) => {
    const R = sheets[nama] || []; let j = KVX.jenisLembar(nama, R[0]); if (!j || !R.length) return;
    const h = R[0].map((x) => MZ.norm(KVX.selTeks(x))); if (j === 'rincian' && !R.slice(1).some((r) => h.indexOf('grup') >= 0 && KVX.selTeks(r[h.indexOf('grup')]))) j = 'pelengkap';
    const T = KVX.T[j], ix = (k) => h.indexOf(MZ.norm(k));
    const kurang = T.wajib.filter((k) => ix(k) < 0 && !(k === 'Kategori' && ix('Subjek') >= 0) && !((T.alias || {})[k] || []).some((a) => ix(a) >= 0)); if (kurang.length) { out.push({ jenis: j, lembar: nama, e: 'kolom ' + kurang.join(', ') + ' tidak ada' }); return; }
    const B = []; R.slice(1).forEach((r, i) => {
      const ambil = (k) => (ix(k) >= 0 ? KVX.selTeks(r[ix(k)]) : ''), o = { no: i + 2, Id: ambil('Id') };
      T.kol.forEach((k) => { o[k] = ambil(k); }); (T.alias ? Object.keys(T.alias) : []).forEach((k) => { if (!o[k]) T.alias[k].some((a) => (o[k] = ambil(a))); });
      // kategori bertingkat → jalur "Kategori › Sub › Subjek · Objek"
      if (ix('Subjek') >= 0 || ix('Subkategori') >= 0) { const sb = ambil('Subkategori'); o.Kategori = [ambil('Kategori'), sb === KVX.KOSONG_SUB ? '' : sb, ambil('Subjek')].filter(Boolean).join(' › '); }
      const isi = T.kol.filter((k) => k !== 'Grup' && k !== 'Kelompok').some((k) => o[k]); if (isi) B.push(o);
    });
    out.push({ jenis: j, lembar: nama, B });
  });
  return out;
};
/* baris lembar pelengkap → pesanan (KVY). Kunci = tanggal + nominal + urutan: file lain yang memuat pesanan yang sama, atau isinya dilengkapi belakangan, tidak jadi dobel */
KVX.pelengkap = function (D, B, file) {
  const n = {}, out = [], salah = [], sumber = /shopee/i.test(file) ? 'Shopee' : 'Excel';
  B.forEach((r) => { const tgl = KVX.tgl(r.Tanggal), sen = Math.abs(KVX.angka(r.Nominal)); if (!tgl || !(sen > 0)) { salah.push({ no: r.no, e: !tgl ? 'tanggal "' + r.Tanggal + '" tidak terbaca' : 'nominal "' + r.Nominal + '" tidak terbaca' }); return; }
    const a = r.Kategori && /›/.test(r.Kategori) ? KVX.kategori(D, r.Kategori, 'Keluar').a : null, isi = r.Isi || '', teks = [a || /›/.test(r.Kategori) ? '' : r.Kategori, r.Merchant, isi].filter(Boolean).join(' '), g = tgl + '|' + sen; n[g] = (n[g] || 0) + 1; const k = 'XL|' + g + '|' + n[g];
    out.push({ k, id: KVY.id(k), cap: 1, sumber, f: file, file, tgl, sen, ket: isi || r.Merchant || '', teks: teks !== isi ? teks.slice(0, 200) : '', merch: r.Merchant || '', bayar: '', kat: a && !KVC.isDr(D, a.id) ? a.id : '', trx: '' }); });
  return { rows: out, salah };
};
/* Id dari isi baris (baris tanpa Id): unggah ulang baris yang sama → Id sama → dilewati */
KVX.idIsi = (o, urut) => { const s = [o.tgl, o.akun && o.akun.nama, o.pos, o.jml, o.a && o.a.id, MZ.norm(o.merch), MZ.norm(o.ket), urut].join('|'); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 'T-x' + h.toString(36) + s.length.toString(36); };
/* periksa buku: aturan Id di atas aturan biasa (KVX.periksa) */
KVX.periksaBuku = function (D, jenis, B, U) {
  const H = KVX.periksa(D, jenis, B, U); if (jenis === 'rincian') return H;
  const n = {}; B.forEach((r) => { if (r.Id) n[r.Id] = (n[r.Id] || 0) + 1; }); const urut = {};
  H.forEach((o) => { const id = o.r.Id; o.id = ''; if (o.e.length) return;
    if (id && n[id] > 1) o.cat.push('Id kembar di file (baris disalin?) — dibaca sebagai baris baru');
    const t = id && n[id] === 1 ? D.trx.find((x) => x.id === id) : null;
    if (!t) { const sudah0 = jenis === 'manual' && !(id && n[id] === 1) ? o.sudah : ''; delete o.sudah; delete o.ganti; delete o.awas;   // baris baru: cek "mungkin sudah ada" seperti biasa, tetapi kembar isinya tetap dikenali lewat Id isi
      if (sudah0) { o.sudah = sudah0; return; }   // tanpa Id dan isinya sama persis dengan catatan yang ada (mis. dari CSV dulu)
      const ki = KVX.idIsi(o, 0); urut[ki] = (urut[ki] || 0) + 1; o.id = id && n[id] === 1 && /^T-[0-9a-z]{4,}$/i.test(id) ? id : KVX.idIsi(o, urut[ki]);
      if (D.trx.some((x) => x.id === o.id)) { o.sudah = 'sama'; return; }
      if (jenis === 'manual') { const k = D.trx.find((x) => x.akun === o.akun.nama && x.kvId && x.pos === o.pos && x.jml === o.jml && Math.abs(MZ.hariSelisih(x.tgl, o.tgl)) <= KVX.HARI); if (k) o.awas = 'mungkin sudah ada di koran (' + MZ.tglLabel(k.tgl) + ')'; else if (KVT.tercakup(D, o.akun.nama, o.tgl)) o.awas = 'koran ' + o.akun.nama + ' sudah mencakup tanggal ini — tidak dihitung di saldo'; }
      if (jenis === 'talangan') { const s = D.trx.find((x) => KVL.biayaTlg(x) && x.tgl === o.tgl && x.jml === o.jml && x.angId === o.a.id && x.idPinjaman === o.pj.id); if (s) o.sudah = 'sudah ada di ' + KVL.TLG; }
      o.baru = !o.sudah; return; }
    o.t = t; const L = [];
    if (jenis === 'manual') {
      if (t.pindah || KVL.talangan(t) || t.akun === KVL.TLG) { o.e.push('Id ini milik transaksi ' + (t.pindah ? 'pindah' : 'talangan') + ' — kosongkan kolom Id'); return; }
      if (t.tgl !== o.tgl) L.push('tanggal ' + MZ.tglLabel(t.tgl) + ' → ' + MZ.tglLabel(o.tgl)); if (t.akun !== o.akun.nama) L.push('akun → ' + o.akun.nama); if (t.pos !== o.pos) L.push('arah → ' + o.pos); if (t.jml !== o.jml) L.push('jumlah ' + KVB.angka(t.jml) + ' → ' + KVB.angka(o.jml));
      if (t.kvId && L.length) { o.e.push('sudah tertaut ke koran ' + t.akun + ' — ' + L.join(', ') + ' tidak bisa diubah'); return; }
      if (t.pos !== o.pos) { o.e.push('arah tidak bisa diubah lewat Excel — ubah di menu Transaksi'); return; }
    } else {
      if (!KVL.biayaTlg(t)) { o.e.push('Id ini bukan biaya talangan — kosongkan kolom Id'); return; }
      if (t.tgl !== o.tgl) L.push('tanggal ' + MZ.tglLabel(t.tgl) + ' → ' + MZ.tglLabel(o.tgl)); if (t.jml !== o.jml) L.push('jumlah ' + KVB.angka(t.jml) + ' → ' + KVB.angka(o.jml)); if (t.idPinjaman !== o.pj.id) L.push('pinjaman → ' + o.pj.nama);
      if (KVL.kelompokK(t.id) !== o.kel && String(o.r.Kelompok || '').trim()) L.push('kelompok → ' + KVL.KEL[o.kel]); if (o.bln && o.bln !== t.bln) L.push('bulan → ' + MZ.ymLabel(o.bln));
    }
    if (t.angId !== o.a.id) L.push('kategori → ' + KVA.nama(o.a)); if (MZ.norm(t.merch || '') !== MZ.norm(o.merch || '')) L.push('merchant'); if (MZ.norm(jenis === 'talangan' ? KVX.ketT(t) : KVT.polos(t.ket)) !== MZ.norm(o.ket)) L.push('keterangan');
    delete o.awas; delete o.ganti;
    if (!L.length) { o.sudah = 'sama'; return; } delete o.sudah;
    if (KV.terkunci(D, t.akun, t.rekon) || KV.terkunci(D, t.akun, MZ.ymOfTgl(o.tgl))) { o.e.push('bulan ' + MZ.ymLabel(t.rekon) + ' ' + t.akun + ' terkunci'); return; }
    o.ubah = L; o.awas = 'diubah: ' + L.join(', ');
  });
  H.forEach((o) => { o.ok = !o.e.length && !o.sudah; });
  return H;
};
KVX.rencanaBuku = function (D, jenis, H) {
  if (jenis === 'rincian') return KVX.rencana(D, 'rincian', H);
  const R = kvlR(), info = [], N = H.filter((o) => o.ok && !o.t), G = H.filter((o) => o.ok && o.t);
  if (jenis === 'manual') {
    N.forEach((o) => { const x = KVT.rencanaCatat(D, { pos: o.pos, tgl: o.tgl, akun: o.akun.nama, jml: o.jml, angId: o.a.id, merch: o.merch, ket: o.ket }); const b = x.R.tambah.find((z) => z.sheet === 'Transaksi'); if (b && o.id) b.values.Id = o.id; kvlGab(R, x.R); info.push(...x.info); });
    G.forEach((o) => { const t = o.t, x = KVT.rencanaUbah(D, t, { v: 'A:' + o.a.id, merch: o.merch, ket: o.ket, pinj: t.idPinjaman || '', tgl: o.tgl, akun: o.akun.nama, jml: o.jml, biaya: 0 }); kvlGab(R, x.R); info.push(...x.info); });
    return { R: KVT.angBaru(D, R), info };
  }
  if (N.length) kvlGab(R, KVL.rencanaTalangan(D, { baris: N.map((o) => ({ tgl: o.tgl, bln: o.bln, pinj: o.pj.id, kel: o.kel, angId: o.a.id, jml: o.jml, merch: o.merch, ket: o.ket })) }).R);
  G.forEach((o) => { const t = o.t; kvlGab(R, KVT.rencanaUbah(D, t, { v: 'A:' + o.a.id, merch: o.merch, ket: o.ket || 'ditalangi ' + o.pj.nama, tgl: o.tgl, akun: KVL.TLG, jml: o.jml, biaya: 0, pinj: o.pj.id, bln: o.bln || t.bln }).R);
    const id = String(o.r.Kelompok || '').trim() && KVL.reK.test(t.id || '') ? (o.kel === 'B' ? 'TLB' : 'TLG') + t.id.slice(3) : t.id; if (id !== t.id) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom: 'Id', lama: t.id, baru: id, alasan: 'talangan: kelompok dari Excel' }); });
  KVL.susunTalangan(D, R);
  return { R: KVT.angBaru(D, R), info };
};
