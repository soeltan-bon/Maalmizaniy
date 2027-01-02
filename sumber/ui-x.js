/* ===== Maalmizaniy · UJI catatan dari Excel (CSV) — kartu di Pelengkap + laci pratinjau (logika: kvx.js). CSS kvx- ===== */
function unduhTeks(nama, teks, jenis) { const b = new Blob([teks], { type: jenis || 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
/* "Dari Excel" = satu tombol menu di Pelengkap (Tahap B): unduh file Excel (template + catatan yang ada) · impor .xlsx / .csv */
function xTombol() {
  const thn = S.thn || MZ.hariIni().slice(0, 4);
  return '<span class="kvx-mw"><button class="btn" data-a="xMenu" aria-haspopup="menu" aria-expanded="' + (S.xMenu ? 'true' : 'false') + '">▦ Dari Excel ▾</button>' + (S.xMenu ? '<div class="kvx-menu" role="menu">' +
    '<button role="menuitem" data-a="xUnduh"><b>⇩ Unduh file Excel</b><small>Pelengkap (cukup tanggal dan nominal) · Catatan manual · Talangan. Berisi catatan ' + esc(thn) + ' yang sudah ada.</small></button>' +
    '<button role="menuitem" data-a="xBukaFile"><b>⇪ Impor file Excel atau CSV…</b><small>Pratinjau dulu. Baris sama dilewati, yang berubah diperbarui, yang baru ditambah; yang dihapus di Excel tidak menghapus apa pun.</small></button>' +
    '<div class="kvx-mk t-muted sm">Template CSV lama tetap bisa diimpor. Talangan satu pinjaman: lewat laci pinjamannya (⇩/⇪ CSV).</div></div>' : '') + '</span>';
}


/* talangan: satu file = satu pinjaman. Dari laci pinjaman → pinjamannya sudah tahu; dari tempat lain → dibaca dari kolom "Ditalangi oleh" */
function xBacaTalangan(teks, pinj) {
  const D = S.D;
  if (!pinj) { const B0 = KVX.baca(D, 'talangan', teks), ids = [...new Set(B0.map((r) => { const x = KVX.pinjaman(D, r['Ditalangi oleh']); return x.p ? x.p.id : ''; }).filter(Boolean))];
    if (ids.length > 1) throw new Error('Satu file untuk satu pinjaman. File ini berisi ' + ids.map((i) => D.pinj.find((q) => q.id === i).nama).join(', ') + ' — pisahkan per pinjaman (unduh CSV dari laci masing-masing pinjaman).');
    pinj = ids[0] || ''; }
  const B = KVX.baca(D, 'talangan', teks, { pinj }), H = KVX.periksa(D, 'talangan', B, {}, { pinj }); return { B, H, pinj };
}
const xHapusAwal = (H) => { const h = {}; (H.hapus || []).forEach((x) => { h[x.t.id] = !x.kunci && (H.cocok > 0 || x.dobel); }); return h; };   // dicentang bila file ini memang versi isi pinjaman itu (ada yang cocok), atau barisnya duplikat
/* file .xlsx: semua lembar yang dikenali (Pelengkap · Catatan manual · Talangan) */
async function xBacaBuku(file, buf) {
  const X = await muatXlsx(), wb = X.read(new Uint8Array(buf || await file.arrayBuffer()), { type: 'array' }), sh = {};
  wb.SheetNames.forEach((n) => { sh[n] = X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }); }); return xTerima(sh, file.name);
}
/* isi buku: pelengkap langsung masuk daftar Pelengkap; catatan manual & talangan lewat pratinjau. → null bila bukan isian kita */
function xTerima(sh, nama) {
  const L = KVX.dariBuku(S.D, sh), salah = L.filter((x) => x.e), isi = L.filter((x) => !x.e && x.B.length), PL = isi.filter((x) => x.jenis === 'pelengkap'), lain = isi.filter((x) => x.jenis !== 'pelengkap'); if (!L.length) return null;
  if (!isi.length) throw new Error(salah.length ? salah.map((x) => x.lembar + ': ' + x.e).join(' · ') : nama + ': belum ada baris yang diisi.');
  const o = { n: 0, baru: 0, ubah: 0, buku: lain.length }; PL.forEach((x) => { const m = plMasuk(x.B, nama); o.n += m.n; o.baru += m.baru; o.ubah += m.ubah; });
  if (lain.length) { const daftar = lain.map((x) => { const H = KVX.periksaBuku(S.D, x.jenis, x.B, {}), pilih = {}; H.forEach((o) => { pilih[o.no] = o.ok && !(x.jenis === 'manual' && o.awas && /koran \(/.test(o.awas)); }); return { jenis: x.jenis, lembar: x.lembar, B: x.B, U: {}, H, pilih }; });
    if (!PL.length || daftar.some((d) => d.H.some((h) => h.ok || h.e.length))) S.xL = Object.assign({ buku: true, file: nama, daftar, i: 0, pinj: '', hapus: {} }, daftar[0]); else o.buku = 0; }
  if (salah.length) pesan(salah.map((x) => x.lembar + ': ' + x.e).join(' · '), true); return o;
}
function xPilihFile(jenis, pinj) {
  const f = document.createElement('input'); f.type = 'file'; f.accept = jenis ? '.csv,text/csv,text/plain' : '.xlsx,.csv,text/csv'; f.style.display = 'none';
  f.addEventListener('change', async () => { const file = f.files && f.files[0]; f.remove(); if (!file) return;
    try { if (/\.xlsx$/i.test(file.name)) { S.catat = null; S.xMenu = false; await unggah([file]); return; }
      if (!jenis) { const t0 = await file.text(), b1 = KVX.csv(t0)[0]; jenis = KVX.jenisLembar('', b1 ? b1.sel : []); if (!jenis) throw new Error('Judul kolom CSV tidak dikenali. Pakai file Excel dari menu Dari Excel.'); }
      const teks = await file.text(), T = jenis === 'talangan' ? xBacaTalangan(teks, pinj) : null, B = T ? T.B : KVX.baca(S.D, jenis, teks), H = T ? T.H : KVX.periksa(S.D, jenis, B); if (!H.length) throw new Error('Tidak ada baris data di bawah baris judul.');
      const pilih = {}; H.forEach((o) => { pilih[o.no] = o.ok && !(jenis === 'manual' && o.awas && /koran \(/.test(o.awas)); });
      S.xL = { jenis, file: file.name, teks, B, U: {}, H, pilih, pinj: T ? T.pinj : '', hapus: xHapusAwal(H) }; S.catat = null; render(); } catch (e) { pesan(e.message, true); } });
  document.body.appendChild(f); f.click();
}
const xGrup = (H) => { const G = []; H.forEach((o) => { const k = o.koran ? o.koran.kv : o.grup || '#' + o.no; let g = G.find((x) => x.k === k); if (!g) G.push(g = { k, L: [] }); g.L.push(o); }); return G; };
/* biaya talangan pinjaman ini yang tidak ada di file: dicentang = dihapus */
function vXHapus(X, XH) {
  const H = X.H; if (!XH.length) return H.hapusTunda ? '<div class="kv2-info kvt-awas"><span>' + H.hapusTunda + ' biaya talangan tidak ada di file, tetapi belum diusulkan dihapus karena ada baris bermasalah. Perbaiki dulu barisnya.</span></div>' : '';
  return '<section class="kvx-hapus"><div class="kvx-hh"><b>Tidak ada di file · ' + XH.length + '</b><span class="t-muted sm">' + (H.cocok ? 'dicentang = dihapus dari pinjaman ini' : 'file ini tidak memuat satu pun baris lama — mungkin hanya baris baru; centang sendiri yang memang mau dihapus') + '</span></div><div class="tbsc"><table class="tb kvx-tb"><colgroup><col style="width:30px"><col style="width:30px"><col style="width:132px"><col style="width:12%"><col style="width:22%"><col style="width:104px"><col><col style="width:21%"></colgroup><tbody>' +
    XH.map((x) => { const t = x.t; return '<tr class="' + (X.hapus[t.id] && !x.kunci ? 'kvx-del' : '') + '"><td><input type="checkbox" data-i="xHapus" data-n="' + esc(t.id) + '"' + (X.hapus[t.id] && !x.kunci ? ' checked' : '') + (x.kunci ? ' disabled' : '') + ' aria-label="Hapus ' + esc(t.id) + '"></td><td></td><td>' + tglPendek(t.tgl) + '</td><td class="ell">' + esc(H.pj.nama) + '</td><td class="ell">' + esc(KVA.nama(S.D.angBy[t.angId]) || t.subj || '') + '</td><td class="r num">' + rp(t.jml) + '</td><td class="ell">' + esc([t.merch, KVX.ketT(t)].filter(Boolean).join(' · ')) + '</td><td>' + (x.kunci ? badge('🔒', 'bulan terkunci', 'abu', '', '', 0) : x.dobel ? badge('⧉', 'duplikat', 'merah', '', 'Tanggal, jumlah, dan kategori sama dengan baris lain', 0) : badge('−', 'tidak ada di file', 'kuning', '', '', 0)) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
}
function xPilihan() { const X = S.xL; let L = X.H.filter((o) => o.ok && X.pilih[o.no]); if (X.jenis === 'rincian') { const G = xGrup(X.H); L = G.filter((g) => g.L.every((o) => o.ok) && X.pilih[g.L[0].no]).flatMap((g) => g.L); } return L; }
function vLaciX() {
  const X = S.xL, D = S.D, T = KVX.T[X.jenis], H = X.H, pj = X.pinj ? H.pj : null, bk = !!X.buku, XH = (pj && H.hapus) || [], nHapus = XH.filter((x) => X.hapus[x.t.id] && !x.kunci).length, nBaru = H.filter((o) => o.ok && o.baru).length, nUbah = H.filter((o) => o.ok && o.ubah).length, nOk = H.filter((o) => o.ok).length, nSudah = H.filter((o) => o.sudah).length, nE = H.filter((o) => o.e.length).length, P = xPilihan(), tot = P.reduce((s, o) => s + o.jml, 0), hp = diHP2();
  const cat = (o) => (o.cat && o.cat.length ? '<span class="kvx-w">' + esc(o.cat.join('; ')) + '</span>' : '');
  const st = (o) => (o.e.length ? '<span class="kvx-e">' + esc(o.e.join('; ')) + '</span>' : o.sudah === 'sama' ? badge('=', 'Sama', 'abu', '', '', 0) + cat(o) : o.ubah ? badge('✎', 'Diubah', 'kuning', '', '', 0) + '<span class="kvx-w">' + esc(o.ubah.join(', ')) + '</span>' : o.baru && (X.pinj || bk) ? badge('+', 'Baru', 'hijau', '', '', 0) + cat(o) : o.sudah ? badge('✓', o.sudah, 'abu', '', '', 0) : o.awas ? '<span class="kvx-w">' + esc(o.awas) + '</span>' + cat(o) : badge('✓', 'Siap', 'hijau', '', '', 0) + cat(o));
  const cek = (o, dis) => '<input type="checkbox" data-i="xPilih" data-n="' + o.no + '"' + (X.pilih[o.no] && !dis ? ' checked' : '') + (dis ? ' disabled' : '') + ' aria-label="Pilih baris ' + o.no + '">';
  const sel2 = (o) => (X.jenis === 'talangan' ? esc(o.pj ? o.pj.nama : o.r['Ditalangi oleh']) : esc(o.akun ? o.akun.nama : o.r.Akun) + (X.jenis === 'manual' ? ' · ' + (o.pos || o.r.Arah) : ''));
  const stR = (o) => (o.e.length ? '<span class="kvx-e">' + esc(o.e.join('; ')) + '</span>' : o.sudah ? badge('✓', o.sudah, 'abu', '', '', 0) : badge('✓', 'Siap', 'hijau', '', '', 0) + cat(o));
  const posK = (o) => (X.jenis === 'talangan' ? 'Keluar' : o.pos || 'Keluar'), ubahK = (o) => o.perluKat || (o.cat || []).some((c) => /ditebak|dibaca|objek/.test(c)) || (X.U[o.no] || {}).angId, ubahT = (o) => o.perluTgl || (o.cat || []).some((c) => /hanya bulan/.test(c)) || (X.U[o.no] || {}).tgl;
  const selK = (o) => (ubahK(o) && !o.sudah ? pemilih('xKat', o.no, posK(o), o.a ? 'A:' + o.a.id : '', '', 'full', 'pecah', '— pilih kategori —') : '<span class="ell" title="' + esc(o.a ? KVX.jalur(o.a) : o.r.Kategori) + '">' + esc(o.a ? KVA.nama(o.a) : o.r.Kategori) + '</span>');
  const selT = (o) => (ubahT(o) && !o.sudah ? '<input type="date" class="kvx-tgl" data-i="xTgl" data-n="' + o.no + '" value="' + esc(o.tgl || '') + '" title="' + esc(o.r.Tanggal) + '">' : o.tgl ? tglPendek(o.tgl) + (o.bln && o.bln !== KV.ymAng(o.tgl) ? '<small class="t-muted" style="display:block">untuk ' + esc(MZ.ymLabel(o.bln)) + '</small>' : '') : esc(o.r.Tanggal));
  const baris = (o, tanpaCek) => '<tr class="' + (o.e.length ? 'kvx-salah' : o.sudah ? 'kv2-mati' : '') + '"><td>' + (tanpaCek ? '' : cek(o, !o.ok)) + '</td><td class="t-muted">' + o.no + '</td><td>' + selT(o) + '</td><td class="ell">' + sel2(o) + '</td><td class="kvx-kat">' + selK(o) + '</td><td class="r num">' + (o.jml > 0 ? rp(o.jml) : esc(o.r.Jumlah)) + '</td><td class="ell" title="' + esc([o.merch, o.ket].filter(Boolean).join(' · ')) + '">' + esc([o.merch, o.ket].filter(Boolean).join(' · ')) + '</td><td>' + (tanpaCek ? stR(o) : st(o)) + '</td></tr>';
  let body;
  if (X.jenis === 'rincian') body = xGrup(H).map((g) => { const c = g.L[0].koran, ok = g.L.every((o) => o.ok);
    return '<tr class="kvx-g"><td>' + cek(g.L[0], !ok) + '</td><td colspan="7">' + (c ? '<b>' + esc(c.rows[0].akun) + ' · ' + tglPendek(c.tgl) + ' · ' + (c.pos === 'Masuk' ? '+' : '−') + rp(c.jml) + '</b> <span class="t-muted">' + esc(KV.rapi(c.cb || '')) + ' · sekarang: ' + esc(c.rows.length > 1 ? c.rows.length + ' pecahan' : c.rows[0].pindah ? 'pindah ke ' + c.rows[0].akunPindah : KVA.nama(D.angBy[c.rows[0].angId]) || '—') + ' → ' + (g.L.length > 1 ? g.L.length + ' pecahan' : '1 kategori') + '</span>' + (g.L[0].awas && ok ? '<span class="kvx-w">' + esc(g.L[0].awas) + '</span>' : '') : '<span class="t-muted">Grup ' + esc(g.L[0].r.Grup || '—') + ' · belum ketemu transaksi korannya</span>') + '</td></tr>' + g.L.map((o) => baris(o, true)).join(''); }).join('');
  else body = H.map((o) => baris(o)).join('');
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="xTutup"></div><aside class="drawer kv-laci kvt-laci kvl-lebar kvx-laci' + S.drAnim + '" role="dialog" aria-label="Impor CSV"><div class="dr-h">' + (hp ? '<button class="ib" data-a="xTutup" aria-label="Kembali">‹</button>' : '<span class="ico l kvl-ik">⇪</span>') + '<div style="flex:1;min-width:0"><b class="kv-judul ell" style="display:block">' + (bk ? 'Impor dari Excel · ' + esc(X.lembar) : 'Impor ' + T.nama.toLowerCase() + (pj ? ' · ' + esc(pj.nama) : '')) + '</b><div class="t-muted ell">' + esc(X.file) + ' · ' + H.length + ' baris</div></div>' + (hp ? '' : '<button class="ib" data-a="xTutup" aria-label="Tutup">✕</button>') + '</div>' +
    (bk && X.daftar.length > 1 ? '<div class="kvx-tabw"><span class="kv-seg kvx-tab">' + X.daftar.map((d, i) => '<button class="' + (i === X.i ? 'on' : '') + '" data-a="xLembar" data-v="' + i + '">' + esc(d.lembar) + ' <small>' + d.H.length + '</small></button>').join('') + '</span></div>' : '') +
    '<div class="dr-s kv4-fs"><div class="kvx-ring">' + (pj || bk ? badge('+', nBaru + ' baru', nBaru ? 'hijau' : 'abu', '', '', 0) + (nUbah ? badge('✎', nUbah + ' diubah', 'kuning', '', '', 0) : '') + (nSudah ? badge('=', nSudah + ' sama', 'abu', '', 'Tidak berubah', 0) : '') + (XH.length ? badge('−', nHapus + ' dari ' + XH.length + ' dihapus', nHapus ? 'merah' : 'abu', '', 'Ada di pinjaman ini tetapi tidak ada di file', 0) : '') : badge('✓', nOk + ' siap', nOk ? 'hijau' : 'abu', '', '', 0) + (nSudah ? badge('=', nSudah + ' sudah ada', 'abu', '', 'Dilewati supaya tidak dobel', 0) : '')) + (nE ? badge('!', nE + ' bermasalah', 'merah', '', 'Perbaiki di Excel lalu impor ulang', 0) : '') + '<span class="t-muted sm">' + (pj ? 'Isi talangan ' + esc(pj.nama) + ' disamakan dengan file ini.' : bk && X.jenis !== 'rincian' ? 'Baris sama dilewati, yang berubah diperbarui, yang baru ditambah. Baris yang tidak ada di file tidak dihapus.' : T.ket) + '</span></div>' +
    '<div class="tbsc"><table class="tb kvx-tb"><colgroup><col style="width:30px"><col style="width:30px"><col style="width:132px"><col style="width:12%"><col style="width:22%"><col style="width:104px"><col><col style="width:21%"></colgroup><thead><tr><th></th><th>#</th><th>Tanggal</th><th>' + (X.jenis === 'talangan' ? 'Ditalangi oleh' : 'Akun') + '</th><th>Kategori</th><th class="r">Jumlah</th><th>Merchant · ket.</th><th>Status</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
    (pj ? vXHapus(X, XH) : '') +
    (nE ? '<div class="sm t-muted kvt-cat">Kategori dan tanggal yang belum terbaca bisa dipilih langsung di tabel ini; baris yang masih bermasalah tidak diimpor. Nama kategori/akun yang valid ada di "Daftar kategori &amp; akun".</div>' : '') + '</div>' +
    '<div class="catft"><span class="t-muted sm" style="margin-right:auto">' + (pj || (bk && X.jenis !== 'rincian') ? [nBaru && nBaru + ' ditambah', nUbah && nUbah + ' diubah', nHapus && nHapus + ' dihapus'].filter(Boolean).join(' · ') || 'tidak ada perubahan' : P.length + ' baris dipilih · ' + rp(tot)) + '</span><button class="btn" data-a="xTutup">Batal</button><button class="btn pri" data-a="xSimpan"' + (P.length || nHapus ? '' : ' disabled') + '>' + (pj || bk ? 'Terapkan' + (bk && P.length ? ' ' + P.length : '') : 'Impor ' + P.length) + '</button></div></aside>';
}
Object.assign(A, {
  xMenu() { S.xMenu = !S.xMenu; },
  xUnduh() { S.xMenu = false; const thn = S.thn || MZ.hariIni().slice(0, 4); unduhTeks('Maalmizaniy isian Excel ' + thn + '.xlsx', XLS.buku(KVX.bukuSpek(S.D, { isi: true, thn })), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); pesan('File Excel diunduh. Isi, simpan, lalu impor lewat menu yang sama.'); },
  xBukaFile() { S.xMenu = false; xPilihFile(''); },
  xLembar(el) { const X = S.xL, j = +el.dataset.v; if (!X.buku || j === X.i) return; xSimpanLembar(); Object.assign(X, X.daftar[j], { i: j }); },
  xTemplate(el) { const j = el.dataset.v; unduhTeks('Maalmizaniy template ' + KVX.T[j].nama.toLowerCase() + '.csv', KVX.tulisCsv(KVX.template(S.D, j))); },
  xDaftar() { unduhTeks('Maalmizaniy daftar kategori dan akun.csv', KVX.tulisCsv(KVX.daftar(S.D))); },
  xBuka(el) { xPilihFile(el.dataset.v); },
  xTutup() { S.xL = null; S.xMenu = false; },
  async xSimpan() { await tCoba(async () => {
    const X = S.xL, L = xPilihan(), HX = X.pinj ? (X.H.hapus || []).filter((x) => X.hapus[x.t.id] && !x.kunci).map((x) => x.t) : []; if (!L.length && !HX.length) return;
    if (X.pinj) { const H = KVX.rencana(S.D, 'talangan', L, { pinj: X.pinj, hapus: HX }), nb = L.filter((o) => o.baru).length, nu = L.filter((o) => o.ubah).length;
      if (!await tanya('Samakan talangan ' + X.H.pj.nama + '?', [nb && nb + ' biaya baru', nu && nu + ' diubah', HX.length && HX.length + ' dihapus'].filter(Boolean).join(', ') + '. Baris Terima per bulan disusun ulang otomatis.\n\nCadangan dibuat dulu; bisa dikembalikan dari Pengaturan.', 'Terapkan')) return;
      if (await tulis(H.R, 'Talangan ' + X.H.pj.nama + ' disamakan dengan CSV', true)) S.xL = null; return; }
    if (X.buku) { const H = KVX.rencanaBuku(S.D, X.jenis, L), nT = H.R.tambah.filter((t) => t.sheet === 'Transaksi' && !/^TLM-/.test(t.values.Id || '')).length, nU = new Set(H.R.ubah.filter((u) => u.sheet === 'Transaksi').map((u) => u.row)).size;
      if (!await tanya('Terapkan ' + X.lembar + '?', [nT && nT + ' transaksi baru', nU && nU + ' transaksi diperbarui', H.R.hapusBaris.length && H.R.hapusBaris.length + ' baris dihapus (pecahan lama / sisi pindah)'].filter(Boolean).join(', ') + '.' + (H.info.length ? '\n\n' + [...new Set(H.info)].slice(0, 5).join('\n') : '') + '\n\nCadangan dibuat dulu; bisa dikembalikan dari Pengaturan.', 'Terapkan')) return;
      if (!await tulis(H.R, 'Excel · ' + X.lembar + ': ' + L.length + ' baris', true)) return;
      X.daftar.splice(X.i, 1); if (!X.daftar.length) { S.xL = null; return; } Object.assign(X, X.daftar[0], { i: 0 }); xUlang(); return; }
    const H = KVX.rencana(S.D, X.jenis, L), nT = H.R.tambah.filter((t) => t.sheet === 'Transaksi').length, nU = new Set(H.R.ubah.filter((u) => u.sheet === 'Transaksi').map((u) => u.row)).size;
    if (!await tanya('Impor ' + L.length + ' baris?', (nT ? nT + ' transaksi baru' : '') + (nT && nU ? ', ' : '') + (nU ? nU + ' transaksi diubah' : '') + (H.R.hapusBaris.length ? ', ' + H.R.hapusBaris.length + ' baris dihapus (pecahan lama / sisi pindah)' : '') + '.' + (H.info.length ? '\n\n' + [...new Set(H.info)].slice(0, 5).join('\n') : '') + '\n\nCadangan dibuat dulu; bisa dikembalikan dari Pengaturan.', 'Impor')) return;
    if (await tulis(H.R, KVX.T[X.jenis].nama + ': ' + L.length + ' baris diimpor', true)) S.xL = null; }); }
});
/* buku: isian lembar yang sedang tampil disimpan kembali ke daftarnya sebelum pindah tab */
function xSimpanLembar() { const X = S.xL; if (X && X.buku) X.daftar[X.i] = { jenis: X.jenis, lembar: X.lembar, B: X.B, U: X.U, H: X.H, pilih: X.pilih }; }
function xUlang() { const X = S.xL, lama = {}; X.H.forEach((o) => { lama[o.no] = o.ok; }); X.H = X.buku ? KVX.periksaBuku(S.D, X.jenis, X.B, X.U) : KVX.periksa(S.D, X.jenis, X.B, X.U, X.pinj ? { pinj: X.pinj } : null); if (X.pinj) { const h0 = X.hapus || {}; X.hapus = xHapusAwal(X.H); Object.keys(X.hapus).forEach((k) => { if (k in h0) X.hapus[k] = X.hapus[k] && h0[k]; }); } X.H.forEach((o) => { if (o.ok && !lama[o.no]) X.pilih[o.no] = true; if (!o.ok) X.pilih[o.no] = false; }); }
function xPilihKat(key, n, v) { if (key !== 'xKat') return false; if (S.xL && v && v.startsWith('A:')) { (S.xL.U[n] = S.xL.U[n] || {}).angId = v.slice(2); xUlang(); } return true; }
function inputX(el) { if (!S.xL) return false; const k = el.dataset.i;
  if (k === 'xHapus') { S.xL.hapus[el.dataset.n] = el.checked; gambarNanti(); return true; }
  if (k === 'xPilih') { S.xL.pilih[el.dataset.n] = el.checked; gambarNanti(); return true; }
  if (k === 'xTgl') { if (/^\d{4}-\d{2}-\d{2}$/.test(el.value)) { (S.xL.U[el.dataset.n] = S.xL.U[el.dataset.n] || {}).tgl = el.value; xUlang(); gambarNanti(); } return true; }
  return false; }
