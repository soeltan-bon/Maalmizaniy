/* ===== Maalmizaniy · UJI talangan ↔ pembayarannya di koran (logika: kvd.js), di laci transaksi. Simulasi kategori. ===== */
const tlUang = (o) => tglPendek(o.tgl) + ' · ' + esc(o.akun) + ' · ' + rp(o.jml);
const tlNama = (x) => esc((S.D.pinj.find((p) => p.id === x) || {}).nama || x);
function vTlgLaci(t, kunci) {
  const D = S.D, T = KVD.tlg(D), kartu = (j, isi) => '<section class="kv4-kartu kvd-l"><h3>' + j + '</h3>' + isi + '</section>';
  if (t.akun === KVL.TLG) {
    const p = T.s[t.id]; if (p) return kartu('Sudah dibayar', '<button class="kvd-s" data-a="tBuka" data-v="' + esc(p.o.t.id) + '"><b>✓ ' + tlUang(p.o) + '</b><span>bayar hutang ' + tlNama(p.u.pinj) + (p.u.L.length > 1 ? ' untuk ' + p.u.L.length + ' biaya' : '') + ' ›</span></button>');
    const X = KVL.terima(t) ? KVL.rincianTerima(D, t) : null, id = new Set(X ? X.G.find((g) => g.k === X.kel).L.map((x) => x.id) : [t.id]), pk = new Set(), C = KVD.calon(D).filter((c) => c.u.L.some((x) => id.has(x.id)) && !pk.has(c.o.kvId) && pk.add(c.o.kvId)).slice(0, 5);
    return kartu('Belum dibayar', '<div class="sm t-muted">Terverifikasi setelah pembayarannya ada di koran, nominalnya persis, selisih paling jauh ' + ATURAN.HARI_TALANGAN + ' hari.</div>' + C.map((c) => '<div class="kvd-c"><span><b>' + tlUang(c.o) + '</b><small class="ell">' + esc(KV.rapi(c.o.cb || '')) + (c.o.rows.length > 1 ? ' · ' + c.o.rows.length + ' pecahan' : '') + (c.u.L.length > 1 ? ' · untuk ' + c.u.L.length + ' biaya' : '') + '</small></span><button class="btn" data-a="tlgPasang" data-v="' + esc(c.o.kvId + '~' + c.u.id) + '">Pasangkan</button></div>').join(''));
  }
  if (!t.kvId || t.pos !== 'Keluar' || t.pindah) return '';
  const p = T.k[t.kvId]; if (p) return kartu('Melunasi talangan ' + tlNama(p.u.pinj), p.u.L.map((x) => '<button class="kvd-s kvd-b" data-a="tBuka" data-v="' + esc(x.id) + '"><b class="ell">' + esc(KVT.katDi(D, x).subj) + (x.merch ? ' · ' + esc(x.merch) : '') + '</b><span class="num">' + rp(x.jml) + ' ›</span></button>').join(''));
  if (kunci) return ''; const c = KVD.calon(D).find((z) => z.o.kvId === t.kvId); if (!c) return '';
  return kartu('Bayar talangan?', '<div class="kvd-c"><span><b>Sama dengan talangan ' + tlNama(c.u.pinj) + '</b><small>' + c.u.L.length + ' biaya · ' + tglPendek(c.u.tgl) + ' · ' + rp(c.u.jml) + '</small></span><button class="btn" data-a="tlgPasang" data-v="' + esc(c.o.kvId + '~' + c.u.id) + '">Pasangkan</button></div>');
}
Object.assign(A, {
  async tlgPasang(el) { await tCoba(async () => { const [kv, u] = el.dataset.v.split('~'), D = S.D, c = KVD.calon(D).find((x) => x.o.kvId === kv && x.u.id === u); if (!c || !await tTinggalkan()) return;
    if (!await tanya('Jadikan bayar talangan?', tlUang(c.o).replace(/&amp;/g, '&') + '\n' + (c.o.rows.length > 1 ? c.o.rows.length + ' pecahannya digabung jadi satu' : 'Kategorinya diganti menjadi') + ' "Bayar hutang" ' + ((D.pinj.find((p) => p.id === c.u.pinj) || {}).nama || '') + '. ' + c.u.L.length + ' biaya talangannya jadi Terverifikasi.', 'Pasangkan')) return;
    await tulis(KVD.rencanaBayar(D, c.o, c.u.pinj), 'Pembayaran talangan dipasangkan'); }); },
  aturSimBuka(el) { S.simK = S.simK === el.dataset.v ? '' : el.dataset.v; }
});

/* ---------- simulasi kategori: hanya melihat, tidak ada tombol yang mengubah data ---------- */
function vAturSim() {
  const M = KVA.simKategori(S.D), panah = (a, b) => '<b class="num">' + a + '</b> <span class="t-muted">→</span> <b class="num t-ok">' + b + '</b>';
  const kpi = [['Subjek', panah(M.n0, M.n1)], ['Subkategori', panah(M.sub0, 0)], ['Tag baru', '<b class="num">' + M.tag.length + '</b>'], ['Transaksi dapat tag', '<b class="num">' + M.nT + '</b>']];
  return '<section class="card kvo-kartu"><div class="kvo-kep"><b>Simulasi kategori</b><span class="t-muted sm">dari data Anda · hanya pratinjau, tidak ada yang diubah</span></div><div class="kvd-kpi">' + kpi.map(([l, v]) => '<div><small>' + l + '</small><span>' + v + '</span></div>').join('') + '</div>' +
    '<p class="kvo-p t-muted">Kategori › Subjek saja. Objek jadi tag, kecuali yang punya anggaran tagihan atau tahunan sendiri. Total anggaran dan realisasi tetap sama.</p></section>' +
    (M.tag.length ? '<section class="card kvo-kartu"><div class="kvo-kep"><b>Tag yang terbentuk</b><span class="t-muted sm">dicari dengan #nama di Transaksi</span></div><div class="kvd-tg">' + M.tag.map((x) => '<span class="kvd-ti"><span class="kvt-tag">#' + esc(x.v) + '</span><small class="t-muted">' + x.n + ' transaksi · ' + rp(x.jml) + '</small></span>').join('') + '</div></section>' : '') +
    M.kat.map((k) => { const v = k.pos + '|' + k.kat, b = S.simK === v; return '<section class="card kvd-kt"><button class="kvd-kh" data-a="aturSimBuka" data-v="' + esc(v) + '" aria-expanded="' + b + '"><b class="ell">' + esc(k.kat) + (k.pos === 'Masuk' ? ' <small class="t-muted">masuk</small>' : '') + '</b><span>' + k.n0 + ' → <b>' + k.L.length + '</b> subjek ' + (b ? '▴' : '▾') + '</span></button>' + (b ? k.L.map((o) => '<div class="kvd-kr"><b>' + esc(o.nama) + '</b>' + (o.tag.length ? '<span>' + o.tag.map((x) => '<span class="kvt-tag">#' + esc(x) + '</span>').join('') + '</span>' : '') + '<small class="t-muted">' + (o.dari.length > 1 ? 'gabungan: ' : 'dari: ') + o.dari.map(esc).join(' + ') + ' · ' + o.n + ' transaksi</small></div>').join('') : '') + '</section>'; }).join('');
}
