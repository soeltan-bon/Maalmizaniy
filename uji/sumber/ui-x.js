/* ===== Maalmizaniy · UJI catatan dari Excel (CSV) — kartu di Pelengkap + laci pratinjau (logika: kvx.js). CSS kvx- ===== */
function unduhTeks(nama, teks, jenis) { const b = new Blob([teks], { type: jenis || 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function vCsvX() {
  const D = S.D, adaH = D.pinj.some((p) => p.jenis !== 'Piutang');
  return '<section class="card kvx-kartu"><div class="ch kv-ch"><b>Dari Excel (CSV)</b><span class="t-muted">catatan yang sudah ada di Excel — unduh template, isi, simpan sebagai CSV, lalu impor dengan pratinjau</span><span class="kv-kanan"><button class="btn" data-a="xDaftar" title="Daftar nama kategori, akun, dan pinjaman yang valid">⇩ Daftar kategori &amp; akun</button></span></div>' +
    Object.keys(KVX.T).map((j) => { const T = KVX.T[j], mati = j === 'talangan' && !adaH;
      return '<div class="kvx-r"><span class="kvl-nm"><b>' + T.nama + '</b><small class="t-muted">' + T.ket + (mati ? ' · buat hutangnya dulu di menu Pinjaman' : '') + '</small><small class="t-faint kvx-kol">' + T.kol.join(' · ') + '</small></span><button class="btn" data-a="xTemplate" data-v="' + j + '">⇩ Template</button><button class="btn pri" data-a="xBuka" data-v="' + j + '"' + (mati ? ' disabled' : '') + '>⇪ Impor CSV…</button></div>'; }).join('') + '</section>';
}
{ const v0 = vPelengkap; vPelengkap = function () { return vCsvX() + v0(); }; }

function xPilihFile(jenis) {
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.csv,text/csv,text/plain'; f.style.display = 'none';
  f.addEventListener('change', async () => { const file = f.files && f.files[0]; f.remove(); if (!file) return;
    try { const teks = await file.text(), B = KVX.baca(S.D, jenis, teks), H = KVX.periksa(S.D, jenis, B); if (!H.length) throw new Error('Tidak ada baris data di bawah baris judul.');
      const pilih = {}; H.forEach((o) => { pilih[o.no] = o.ok && !(jenis === 'manual' && o.awas && /koran \(/.test(o.awas)); });
      S.xL = { jenis, file: file.name, teks, H, pilih }; S.catat = null; render(); } catch (e) { pesan(e.message, true); } });
  document.body.appendChild(f); f.click();
}
const xGrup = (H) => { const G = []; H.forEach((o) => { const k = o.koran ? o.koran.kv : o.grup || '#' + o.no; let g = G.find((x) => x.k === k); if (!g) G.push(g = { k, L: [] }); g.L.push(o); }); return G; };
function xPilihan() { const X = S.xL; let L = X.H.filter((o) => o.ok && X.pilih[o.no]); if (X.jenis === 'rincian') { const G = xGrup(X.H); L = G.filter((g) => g.L.every((o) => o.ok) && X.pilih[g.L[0].no]).flatMap((g) => g.L); } return L; }
function vLaciX() {
  const X = S.xL, D = S.D, T = KVX.T[X.jenis], H = X.H, nOk = H.filter((o) => o.ok).length, nSudah = H.filter((o) => o.sudah).length, nE = H.filter((o) => o.e.length).length, P = xPilihan(), tot = P.reduce((s, o) => s + o.jml, 0), hp = diHP2();
  const st = (o) => (o.e.length ? '<span class="kvx-e">' + esc(o.e.join('; ')) + '</span>' : o.sudah ? badge('✓', o.sudah, 'abu', '', '', 0) : o.awas ? '<span class="kvx-w">' + esc(o.awas) + '</span>' : badge('✓', 'Siap', 'hijau', '', '', 0));
  const cek = (o, dis) => '<input type="checkbox" data-i="xPilih" data-n="' + o.no + '"' + (X.pilih[o.no] && !dis ? ' checked' : '') + (dis ? ' disabled' : '') + ' aria-label="Pilih baris ' + o.no + '">';
  const sel2 = (o) => (X.jenis === 'talangan' ? esc(o.pj ? o.pj.nama : o.r['Ditalangi oleh']) : esc(o.akun ? o.akun.nama : o.r.Akun) + (X.jenis === 'manual' ? ' · ' + (o.pos || o.r.Arah) : ''));
  const stR = (o) => (o.e.length ? '<span class="kvx-e">' + esc(o.e.join('; ')) + '</span>' : o.sudah ? badge('✓', o.sudah, 'abu', '', '', 0) : badge('✓', 'Siap', 'hijau', '', '', 0));
  const baris = (o, tanpaCek) => '<tr class="' + (o.e.length ? 'kvx-salah' : o.sudah ? 'kv2-mati' : '') + '"><td>' + (tanpaCek ? '' : cek(o, !o.ok)) + '</td><td class="t-muted">' + o.no + '</td><td>' + (o.tgl ? tglPendek(o.tgl) + ' ' + o.tgl.slice(2, 4) : esc(o.r.Tanggal)) + '</td><td class="ell">' + sel2(o) + '</td><td class="ell" title="' + esc(o.a ? KVX.jalur(o.a) : o.r.Kategori) + '">' + esc(o.a ? KVA.nama(o.a) : o.r.Kategori) + '</td><td class="r num">' + (o.jml > 0 ? rp(o.jml) : esc(o.r.Jumlah)) + '</td><td class="ell" title="' + esc([o.merch, o.ket].filter(Boolean).join(' · ')) + '">' + esc([o.merch, o.ket].filter(Boolean).join(' · ')) + '</td><td>' + (tanpaCek ? stR(o) : st(o)) + '</td></tr>';
  let body;
  if (X.jenis === 'rincian') body = xGrup(H).map((g) => { const c = g.L[0].koran, ok = g.L.every((o) => o.ok);
    return '<tr class="kvx-g"><td>' + cek(g.L[0], !ok) + '</td><td colspan="7">' + (c ? '<b>' + esc(c.rows[0].akun) + ' · ' + tglPendek(c.tgl) + ' · ' + (c.pos === 'Masuk' ? '+' : '−') + rp(c.jml) + '</b> <span class="t-muted">' + esc(KV.rapi(c.cb || '')) + ' · sekarang: ' + esc(c.rows.length > 1 ? c.rows.length + ' pecahan' : c.rows[0].pindah ? 'pindah ke ' + c.rows[0].akunPindah : KVA.nama(D.angBy[c.rows[0].angId]) || '—') + ' → ' + (g.L.length > 1 ? g.L.length + ' pecahan' : '1 kategori') + '</span>' + (g.L[0].awas && ok ? '<span class="kvx-w">' + esc(g.L[0].awas) + '</span>' : '') : '<span class="t-muted">Grup ' + esc(g.L[0].r.Grup || '—') + ' · belum ketemu transaksi korannya</span>') + '</td></tr>' + g.L.map((o) => baris(o, true)).join(''); }).join('');
  else body = H.map((o) => baris(o)).join('');
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="xTutup"></div><aside class="drawer kv-laci kvt-laci kvl-lebar kvx-laci' + S.drAnim + '" role="dialog" aria-label="Impor CSV"><div class="dr-h">' + (hp ? '<button class="ib" data-a="xTutup" aria-label="Kembali">‹</button>' : '<span class="ico l kvl-ik">⇪</span>') + '<div style="flex:1;min-width:0"><b class="kv-judul ell" style="display:block">Impor ' + T.nama.toLowerCase() + '</b><div class="t-muted ell">' + esc(X.file) + ' · ' + H.length + ' baris</div></div>' + (hp ? '' : '<button class="ib" data-a="xTutup" aria-label="Tutup">✕</button>') + '</div>' +
    '<div class="dr-s kv4-fs"><div class="kvx-ring">' + badge('✓', nOk + ' siap', nOk ? 'hijau' : 'abu', '', '', 0) + (nSudah ? badge('=', nSudah + ' sudah ada', 'abu', '', 'Dilewati supaya tidak dobel', 0) : '') + (nE ? badge('!', nE + ' bermasalah', 'merah', '', 'Perbaiki di Excel lalu impor ulang', 0) : '') + '<span class="t-muted sm">' + T.ket + '</span></div>' +
    '<div class="tbsc"><table class="tb kvx-tb"><colgroup><col style="width:30px"><col style="width:30px"><col style="width:70px"><col style="width:13%"><col style="width:18%"><col style="width:104px"><col><col style="width:21%"></colgroup><thead><tr><th></th><th>#</th><th>Tanggal</th><th>' + (X.jenis === 'talangan' ? 'Ditalangi oleh' : 'Akun') + '</th><th>Kategori</th><th class="r">Jumlah</th><th>Merchant · ket.</th><th>Status</th></tr></thead><tbody>' + body + '</tbody></table></div>' +
    (nE ? '<div class="sm t-muted kvt-cat">Baris bermasalah tidak diimpor. Nama kategori/akun yang valid ada di "Daftar kategori &amp; akun" di halaman Pelengkap.</div>' : '') + '</div>' +
    '<div class="catft"><span class="t-muted sm" style="margin-right:auto">' + P.length + ' baris dipilih · ' + rp(tot) + '</span><button class="btn" data-a="xTutup">Batal</button><button class="btn pri" data-a="xSimpan"' + (P.length ? '' : ' disabled') + '>Impor ' + P.length + '</button></div></aside>';
}
Object.assign(A, {
  xTemplate(el) { const j = el.dataset.v; unduhTeks('Maalmizaniy template ' + KVX.T[j].nama.toLowerCase() + '.csv', KVX.tulisCsv(KVX.template(S.D, j))); },
  xDaftar() { unduhTeks('Maalmizaniy daftar kategori dan akun.csv', KVX.tulisCsv(KVX.daftar(S.D))); },
  xBuka(el) { xPilihFile(el.dataset.v); },
  xTutup() { S.xL = null; },
  async xSimpan() { await tCoba(async () => {
    const X = S.xL, L = xPilihan(); if (!L.length) return;
    const H = KVX.rencana(S.D, X.jenis, L), nT = H.R.tambah.filter((t) => t.sheet === 'Transaksi').length, nU = new Set(H.R.ubah.filter((u) => u.sheet === 'Transaksi').map((u) => u.row)).size;
    if (!await tanya('Impor ' + L.length + ' baris?', (nT ? nT + ' transaksi baru' : '') + (nT && nU ? ', ' : '') + (nU ? nU + ' transaksi diubah' : '') + (H.R.hapusBaris.length ? ', ' + H.R.hapusBaris.length + ' baris dihapus (pecahan lama / sisi pindah)' : '') + '.' + (H.info.length ? '\n\n' + [...new Set(H.info)].slice(0, 5).join('\n') : '') + '\n\nCadangan dibuat dulu; bisa dikembalikan dari Pengaturan.', 'Impor')) return;
    if (await tulis(H.R, KVX.T[X.jenis].nama + ': ' + L.length + ' baris diimpor', true)) S.xL = null; }); }
});
function inputX(el) { if (el.dataset.i !== 'xPilih' || !S.xL) return false; S.xL.pilih[el.dataset.n] = el.checked; gambarNanti(); return true; }
