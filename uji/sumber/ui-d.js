/* ===== Maalmizaniy · UJI halaman "Catatan vs koran" — catatan (talangan, manual) yang juga ada di koran (logika: kvd.js). CSS kvd- ===== */
const dbAbai = () => (S.cfg && S.cfg.abaiDobel) || {};
const dbL = () => KVD.cari(S.D, dbAbai());
/* pilihan per pasangan: yang yakin langsung terisi saran, lainnya kosong sampai dipilih */
const dbAksi = (p) => { const o = S.dbP || {}; return p.kunci ? '' : o[p.id] != null ? o[p.id] : p.yakin ? p.saran : ''; };
const DBJ = { talangan: 'Talangan', total: 'Talangan sebulan', takada: 'Tidak di koran', tercatat: 'Catatan', sementara: 'Sementara' };
function dbKartu(p) {
  const D = S.D, t = p.n, k = p.k, pj = t.idPinjaman && D.pinj.find((q) => q.id === t.idPinjaman), aks = dbAksi(p), tlg = p.j === 'talangan' || p.j === 'total', nm = (x) => { const a = D.angBy[x.angId]; return a ? rinNama(a) : 'tanpa subjek'; };
  const seg = [p.j === 'total' ? null : ['gabung', tlg ? 'Dibayar sendiri' : 'Sama, gabungkan'], tlg ? ['bayar', 'Bayar hutangnya'] : null, ['beda', 'Memang beda']].filter(Boolean);
  const akibat = { gabung: 'Baris koran yang dipakai, catatannya dihapus.' + (tlg ? ' Sisa ' + esc(pj ? pj.nama : 'hutang') + ' turun ' + rp(p.jml) + '.' : ''), bayar: 'Baris koran jadi "Bayar hutang", talangannya tetap. Sisa hutang turun ' + rp(p.jml) + '.', beda: 'Keduanya tetap dihitung; tidak ditanyakan lagi di perangkat ini.' }[aks] || (p.kunci ? 'Bulannya dikunci. Buka kuncinya dulu.' : 'Belum dipilih.');
  const sisi = (lab, x, isi) => '<button class="kvd-s" data-a="tBuka" data-v="' + esc(x.id) + '"><small>' + lab + '</small><b class="ell">' + esc(isi) + '</b><span class="ell">' + tglPendek(x.tgl) + ' · ' + esc(x.akun) + '</span></button>';
  return '<section class="card kvd-k' + (aks ? '' : ' kosong') + '"><div class="kvd-h"><b class="num">' + rp(p.jml) + '</b><span class="t-muted">' + (p.hari ? 'selisih ' + p.hari + ' hari' : 'tanggal sama') + '</span>' + (p.yakin ? '' : badge('?', 'mungkin', 'kuning', '', '', 1)) + '</div><div class="kvd-2">' +
    sisi(DBJ[p.j] + (tlg && pj ? ' · ' + esc(pj.nama) : ''), t, p.j === 'total' ? 'Jumlah talangan ' + MZ.ymLabel(t.bln, 1) : [nm(t), t.merch].filter(Boolean).join(' · ')) + sisi('Koran', k, [nm(k), KV.rapi(k.cb || k.merch || '')].filter(Boolean).join(' · ')) + '</div>' +
    '<span class="kv-seg kvd-seg">' + seg.map(([v, l]) => '<button class="' + (aks === v ? 'on' : '') + '" data-a="dbPilih" data-k="' + esc(p.id) + '" data-v="' + v + '"' + (p.kunci ? ' disabled' : '') + ' aria-pressed="' + (aks === v) + '">' + esc(l) + '</button>').join('') + '</span><small class="t-muted">' + akibat + '</small></section>';
}
function vDobel() {
  const L = dbL(), Y = L.filter((p) => p.yakin), M = L.filter((p) => !p.yakin), n = L.filter((p) => dbAksi(p)).length;
  if (!L.length) return '<section class="card empty"><b>✓ Tidak ada catatan yang bentrok dengan koran</b><div class="t-muted">Talangan dan catatan manual yang nominalnya sama dengan baris koran akan muncul di sini.</div></section>';
  return '<div class="kvd"><div class="kvd-atas"><b class="kv-judul">Catatan yang juga ada di koran</b><p class="t-muted">Pengeluaran yang sama tercatat dua kali: sekali sebagai catatan, sekali dari koran. Pilih hubungannya.</p></div>' +
    (Y.length ? '<h2 class="kvp-j">Hampir pasti sama · ' + Y.length + '</h2>' + Y.map(dbKartu).join('') : '') + (M.length ? '<h2 class="kvp-j">Mungkin sama · ' + M.length + '</h2>' + M.map(dbKartu).join('') : '') +
    '<div class="kvd-kaki"><button class="btn pri" data-a="dbTerap"' + (n ? '' : ' disabled') + '>Terapkan ' + n + '</button></div></div>';
}
function notifD() {
  const L = dbL().filter((p) => !p.kunci), Y = L.filter((p) => p.yakin); if (!L.length) return [];
  return [{ w: Y.length ? 'merah' : 'kuning', judul: (Y.length || L.length) + (Y.length ? ' catatan terhitung dua kali' : ' catatan mungkin sama dengan koran'), c: [{ w: Y.length ? 'merah' : 'kuning', ikon: '⧉', teks: Y.length ? 'talangan/catatan manual yang juga ada di koran · ' + rp(Y.reduce((s, p) => s + p.jml, 0)) : 'nominalnya sama, perlu diputuskan' }], a: 'dbBuka', aksi: 'Cocokkan' }];
}
/* di laci transaksi: transaksi ini (catatan atau baris koran) punya kembaran */
function dbLaci(t) {
  const p = dbL().find((x) => x.n.id === t.id || x.k.id === t.id); if (!p) return ''; const x = p.n.id === t.id ? p.k : p.n;
  return '<div class="kv2-info kvt-awas"><span><b>' + (p.yakin ? 'Tercatat dua kali.' : 'Mungkin tercatat dua kali.') + '</b> ' + (x === p.k ? 'Ada di koran ' : DBJ[p.j] + ' ') + esc(x.akun) + ' ' + tglPendek(x.tgl) + ' · ' + rp(p.jml) + '</span><button class="btn" data-a="dbBuka">Cocokkan</button></div>';
}
Object.assign(A, {
  async dbBuka() { rvDraf(); if (S.tU && !await tTinggalkan()) return; ke('dobel'); },
  dbPilih(el) { const o = S.dbP = S.dbP || {}, p = dbL().find((x) => x.id === el.dataset.k); if (p) o[p.id] = dbAksi(p) === el.dataset.v ? '' : el.dataset.v; },
  async dbTerap() { await tCoba(async () => {
    const L = dbL().map((p) => ({ p, aksi: dbAksi(p) })).filter((x) => x.aksi), U = L.filter((x) => x.aksi !== 'beda'), B = L.filter((x) => x.aksi === 'beda'), H = KVD.rencana(S.D, U), n = (a) => U.filter((x) => x.aksi === a).length;
    if (H.n && !await tanya('Terapkan ' + L.length + ' keputusan?', [n('gabung') ? n('gabung') + ' catatan dihapus karena sudah ada di koran' : '', n('bayar') ? n('bayar') + ' baris koran jadi bayar hutang' : '', B.length ? B.length + ' ditandai memang beda' : '', H.lewat ? H.lewat + ' di bulan terkunci dilewati' : '', 'Kategori, merchant, keterangan, dan bukti yang kosong di baris koran diisi dari catatan. Cadangan dibuat dulu.'].filter(Boolean).join('\n'), 'Terapkan')) return;
    if (H.n && !await tulis(H.R, H.n + ' catatan dicocokkan dengan koran', true)) return;
    if (B.length) { S.cfg = Object.assign({}, S.cfg, { abaiDobel: Object.assign({}, dbAbai(), Object.fromEntries(B.map((x) => [x.p.id, 1]))) }); await SEC.simpanCfg(S.cfg).catch(() => {}); if (!H.n) pesan(B.length + ' ditandai memang beda.'); }
    S.dbP = {}; rvSegar(); }); },
  async aturDobelHapus() { S.cfg = Object.assign({}, S.cfg, { abaiDobel: {} }); await SEC.simpanCfg(S.cfg); pesan('Catatan yang mirip koran akan ditanyakan lagi.'); }
});
