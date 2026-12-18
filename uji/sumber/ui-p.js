/* ===== Maalmizaniy · UJI halaman "Pindah antar akun" — satu tempat untuk membereskan semua pindah (logika: kvp.js) ===== */
/* satu mesin (kvs.js): hasil susun dihitung sekali per keadaan data */
function brs() { if (!S.raw || !S.D) return { auto: [], sisa: [], kv: new Set(), info: {}, kosong: true, R: null }; if (!brs.c || brs.c.raw !== S.raw || brs.c.D !== S.D) { const s = KVS.susun(S.raw, S.D), kv = new Set(); s.auto.forEach((a) => [a.x, a.m].forEach((t) => t && t.kvId && kv.add(t.kvId))); s.sisa.forEach((z) => kv.add(z.t.kvId)); brs.c = { raw: S.raw, D: S.D, s: Object.assign(s, { kv }) }; } return brs.c.s; }
const brN = () => { const s = brs(); return s.sisa.length + (s.kosong ? 0 : Math.max(1, s.auto.length)); };
const brId = (L) => new Set(L.filter(Boolean).map((t) => t.id));
const brTrx = (t) => S.D.trx.find((u) => u.id === t.id) || t;
/* sesudah menyimpan apa pun: susun ulang diam-diam (setelah pengguna pernah menjalankannya sekali dengan pratinjau) */
/* transaksi ganda (jumlah penuh, satu baris koran) tidak pernah benar → dihapus otomatis, cadangan dulu */
async function dobelDiam() { if (!S.D || ANTRI.L.length || dobelDiam.jalan) return 0; const db = KVB.dobel(S.D); if (!db.L.length) return 0;
  dobelDiam.jalan = true; try { if (await tulis(db.R, db.R.hapusBaris.length + ' transaksi ganda dihapus', true)) { setTimeout(() => pesan(db.R.hapusBaris.length + ' transaksi ganda dihapus otomatis (baris koran yang tercatat dua kali) · cadangan dibuat'), 300); return db.L.length; } } finally { dobelDiam.jalan = false; } return 0; }
async function brDiam() { await dobelDiam(); const s = brs(); if (s.kosong || ((!S.cfg || !S.cfg.susun) && s.info.sem)) return; /* otomatis bila tidak ada catatan sementara lama */ await tulis(s.R, (s.info.pasang ? s.info.pasang + ' pindah tersambung otomatis' : 'Pindah disusun'), false); rvSegar(); }
async function brSusun() {
  const s = brs(), i = s.info; if (s.kosong) return pesan('Pindah sudah tersusun. Tidak ada yang berubah.');
  const L = [i.sem ? i.sem + ' catatan sementara dibuang. Akun-akun itu sudah punya koran, jadi barisnya diambil dari koran.' : '', i.pasang ? i.pasang + ' pindah disambungkan ke pasangannya di koran' + (i.ganti ? ' (' + i.ganti + ' di antaranya tercatat bukan pindah, mis. "GoPay top up" sebagai pemasukan, dan diubah menjadi pindah)' : '') + '.' : '', i.sisi ? i.sisi + ' sisi dicatat di akun tanpa koran.' : '', i.samakan ? i.samakan + ' nominal sisi tampungan disamakan.' : '', i.semKunci ? i.semKunci + ' catatan sementara di bulan terkunci tidak disentuh.' : '', s.sisa.length ? 'Sesudahnya ' + s.sisa.length + ' masih perlu Anda putuskan.' : 'Sesudahnya tidak ada yang perlu diputuskan.', '', 'Baris koran, nominal, dan kategori yang sudah dipilih tidak berubah. Sesudahnya setiap simpan menyusun pindah sendiri. Bisa dikembalikan dari halaman ini.'];
  if (!await tanya(S.cfg.susun ? 'Susun pindah?' : 'Susun ulang semua pindah?', L.filter((x, j) => x || j === 6).join('\n'), 'Susun')) return;
  const lama = JSON.parse(JSON.stringify(S.raw.values.Transaksi)), w = waktuKini();
  if (!await tulis(s.R, 'Susun ulang pindah', true)) return;
  try { await SEC.taruh('susunCad', { waktu: w, nilai: lama }); S.susunCad = { waktu: w }; } catch (e) {}
  if (!S.cfg.susun) { S.cfg = Object.assign({}, S.cfg, { susun: 1 }); await SEC.simpanCfg(S.cfg).catch(() => {}); }
  rvSegar(); pesan('Pindah tersusun' + (i.pasang ? ' · ' + i.pasang + ' tersambung' : '') + (i.sem ? ' · ' + i.sem + ' catatan sementara dibuang' : '') + (brs().sisa.length ? ' · ' + brs().sisa.length + ' perlu diputuskan' : ''));
}
const brGk = (s) => s.t.akun + '|' + s.lawan + '|' + s.t.pos + '|' + (s.sebab === 'nomor' ? s.nomorLain : s.sebab === 'kartu' ? 'kartu' : '');   // kunci kelompok
const brKet = (t) => esc(KV.rapi(t.cb || '')) || '—';
const brKini = (t) => (t.pindah ? 'pindah ' + (t.pos === 'Keluar' ? 'ke ' : 'dari ') + (t.akunPindah || '?') : '"' + (KVT.katDi(S.D, t).subj || 'tanpa subjek') + '"');
const brArah = (t) => esc(t.pos === 'Keluar' ? t.akun + ' → ' + (t.akunPindah || '?') : (t.akunPindah || '?') + ' → ' + t.akun);
function brSebab(s) {
  const t = s.t, L = esc(s.lawan), arah = t.pos === 'Keluar' ? 'masuk' : 'keluar', v = rp(t.pos === 'Keluar' ? t.bersih : t.jml);
  return { akun: 'Akun lawannya belum diisi atau sudah tidak ada.',
    nomor: 'Nomor top up di catatan bank (' + esc(S.mask ? '•••' + s.nomorLain.slice(-4) : s.nomorLain) + ') bukan nomor GoPay ini. Kemungkinan untuk orang lain, jadi pengeluaran.',
    kartu: 'GoPay/Gojek dibayar langsung dari ' + esc(t.akun) + ', tidak lewat saldo GoPay. Ini pengeluaran, bukan pindah.',
    kartuDr: '',
    calon: 'Tidak ada baris ' + arah + ' yang pas di koran ' + L + ', tetapi ada yang mirip. Cocokkan bila memang itu.',
    habis: 'Koran ' + L + ' hanya punya ' + s.dip.length + ' baris ' + arah + ' ' + v + ' di sekitar tanggal ini, dan semuanya sudah berpasangan dengan pindah lain.',
    kosong: 'Koran ' + L + ' tidak punya baris ' + arah + ' ' + v + ' di sekitar tanggal ini.' }[s.sebab];
}
/* alasan yang berlaku untuk satu kelompok ditulis sekali di kepalanya */
const brUmum = (s) => ({ kartu: 'GoPay/Gojek dibayar langsung dari ' + esc(s.t.akun) + ', tidak lewat saldo GoPay. Ini pengeluaran, bukan pindah.', nomor: brSebab(s), akun: brSebab(s), kosong: 'Koran ' + esc(s.lawan) + ' tidak punya baris ' + (s.t.pos === 'Keluar' ? 'masuk' : 'keluar') + ' yang nominalnya pas di sekitar tanggalnya.' }[s.sebab] || '');
const brCalon = (s) => s.kunci || s.sebab === 'kartu' ? '' : s.bebas.map((o) => '<button class="btn kvi-calon" data-a="brPasang" data-v="' + esc(s.t.kvId + '~' + o.k.id) + '"><b>Pasangkan</b> ' + tglPendek(o.k.tgl) + ' · ' + rp(o.k.kredit || o.k.debet) + (o.biaya ? ' · selisih ' + rp(o.biaya) : '') + '<small class="ell">' + esc(KV.rapi(o.k.cb || '')) + ' · sekarang ' + esc(brKini(o.t)) + '</small></button>').join('');
function brDaftar(L, umum) {
  const pilih = (s) => s.kunci ? '<span class="t-muted">' + IK.kunci + ' Bulan dikunci</span>' : pemilih('brBukan', s.t.kvId, s.t.pos, '', s.t.akun, 'full', 'pecah', '— pilih kategori —'), thn = new Set(L.map((s) => s.t.tgl.slice(0, 4))).size > 1;
  const tgl = (t) => thn ? esc(MZ.tglLabel(t.tgl)) : tglPendek(t.tgl), jml = (t) => '<b class="num ' + (t.pos === 'Masuk' ? 'kv4-plus' : 'kv4-min') + '">' + (t.pos === 'Masuk' ? '+' : '−') + rp(t.jml) + '</b>', sendiri = (s) => (s.sebab === umum ? '' : '<div class="kvr-ket">' + brSebab(s) + '</div>');
  const buka = (t) => '<button class="kv4-link kvt-link" data-a="tBuka" data-v="' + esc(t.id) + '">Rincian</button>';
  if (diHP2()) return '<div class="card kvp-hl">' + L.map((s) => '<div class="kvp-hr"><div class="kvr-a"><span class="t-muted">' + tgl(s.t) + '</span>' + jml(s.t) + '</div><div class="kvp-hc"><span class="kvr-cb">' + brKet(s.t) + '</span>' + buka(s.t) + '</div>' + sendiri(s) + brCalon(s) + pilih(s) + '</div>').join('') + '</div>';
  return '<div class="card kvp-tw"><table class="tb kvp-tb"><colgroup><col style="width:' + (thn ? 108 : 74) + 'px"><col><col style="width:130px"><col style="width:36%"><col style="width:84px"></colgroup><thead><tr><th>Tgl</th><th>Catatan bank</th><th class="r">Jumlah</th><th>Kategori</th><th></th></tr></thead><tbody>' +
    L.map((s) => '<tr><td class="t-muted">' + tgl(s.t) + '</td><td>' + brKet(s.t) + sendiri(s) + brCalon(s) + '</td><td class="r">' + jml(s.t) + '</td><td>' + pilih(s) + '</td><td class="r">' + buka(s.t) + '</td></tr>').join('') + '</tbody></table></div>';
}
function vPindah() {
  const B = brs(), G = {};
  const susun = (S.cfg && S.cfg.susun) || !B.info.sem, cad = S.susunCad ? '<section class="card pad kvp-cad"><span class="t-muted">Disusun ulang ' + esc(S.susunCad.waktu) + '.</span><button class="kv4-link kvt-link" data-a="brBalik">Kembalikan ke sebelumnya…</button></section>' : '', salin = '<button class="kv4-link kvt-link kvp-salin" data-a="brSalin">Salin ringkasan untuk Claude</button>';
  if (B.kosong && !B.sisa.length) { const n = X.pindah.filter((p) => p.status === 'menunggu').length; return '<div class="kvp">' + cad + '<section class="card empty kvp-ok"><b>✓ Semua pindah sudah tersusun</b><div class="t-muted">' + (n ? n + ' pindah menunggu koran akun lawannya. Begitu korannya diimpor, langsung tersambung.' : 'Tidak ada yang perlu dilakukan.') + '</div>' + salin + '</section></div>'; }
  let h = '<div class="kvp">' + cad;
  if (!B.kosong) {
    const i = B.info, ps = B.auto.filter((a) => a.jenis === 'pasang'), L = S.brSemua ? B.auto : B.auto.slice(0, 5), dua = (a) => a.jenis === 'pasang' ? tglPendek(a.x.tgl) + ' ' + rp(a.x.jml) + ' ↔ ' + tglPendek(a.m.tgl) + ' ' + rp(a.m.jml) : tglPendek(a.x.tgl) + ' ' + rp(a.x.jml);
    h += '<section class="card pad kvp-auto"><div class="kvp-h"><div><b>' + (susun ? 'Pindah belum tersusun' : 'Susun ulang semua pindah') + '</b><div class="t-muted">' + (susun ? '' : 'Sekali saja. Semua pasangan dihitung ulang dari koran, lintas akun dan bulan. Sesudahnya tiap simpan menyusun sendiri.') + '</div></div><button class="btn pri" data-a="brSemuaBeres">Susun…</button></div>' +
      '<div class="kvp-ang">' + [[i.pasang, 'disambungkan'], [i.ganti, 'diubah jadi pindah'], [i.sem, 'catatan sementara dibuang'], [i.sisi + i.samakan, 'sisi tampungan dilengkapi'], [B.sisa.length, 'perlu diputuskan sesudahnya']].filter((x) => x[0]).map((x) => '<div><b class="num">' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') + '</div>' +
      (L.length ? '<div class="kvp-l">' + L.map((a) => '<div class="kvp-r"><span><b>' + brArah(a.x) + '</b><small>' + dua(a) + '</small></span><span class="t-muted">' + (a.jenis === 'pasang' ? (a.ganti ? esc(brKini(a.m)) + ' → pindah' : 'disambungkan') : a.jenis === 'sisi' ? 'sisi ' + esc(a.x.akunPindah) + ' dicatat' : 'nominal ' + esc(a.m.akun) + ' disamakan') + '</span></div>').join('') + '</div>' : '') +
      (B.auto.length > 5 ? '<button class="kv4-link kvt-link" data-a="brLihat">' + (S.brSemua ? 'Ringkas' : 'Lihat semua ' + B.auto.length) + '</button>' : '') + '</section>';
  }
  if (B.sisa.length) {
    B.sisa.forEach((s) => { const t = s.t, k = brGk(s); (G[k] = G[k] || []).push(s); });
    h += '<h2 class="kvp-j">' + B.sisa.length + ' perlu Anda putuskan</h2>';
    Object.entries(G).forEach(([k, L]) => { const t = L[0].t, bisa = L.filter((s) => !s.kunci), um = L.find((s) => brUmum(s)), umum = um ? um.sebab : '';
      h += '<section class="kvp-g"><div class="kvp-gh">' + logoAkun(t.akun, 28) + '<b>' + brArah(t) + '</b><span class="t-muted">' + L.length + ' baris' + (L[0].sebab === 'nomor' ? ' · ke ' + esc(S.mask ? '•••' : L[0].nomorLain) : L[0].sebab === 'kartu' ? ' · GoPay/Gojek dibayar langsung' : '') + '</span></div>' + (um ? '<p class="kvp-p t-muted">' + brUmum(um) + (umum === 'kartu' ? ' Kalau punya PDF riwayat Gojek, kategori dan keterangannya bisa diisi otomatis' + (diHP2() ? ' di Pelengkap (laptop/iPad).' : ': <button class="kv4-link kvt-link" data-a="ke" data-v="pelengkap">buka Pelengkap ›</button>') : '') + '</p>' : '') + (umum === 'kartu' && bisa.length ? '<div class="kvp-gp"><button class="btn pri" data-a="drSemua" data-v="' + esc(bisa.map((z) => z.t.kvId).join('|')) + '">Catat ' + bisa.length + ' sebagai Belum dirinci</button></div>' : '') + (bisa.length > 1 ? '<div class="kvp-gp">' + pemilih('brGrup', k, t.pos, '', t.akun, 'full', 'pecah', 'Satu kategori untuk semua ' + bisa.length + ' baris') + '</div>' : '') + brDaftar(L, umum) + '</section>'; });
  }
  return h + '<div class="kvp-kaki">' + salin + '</div></div>';
}
/* di laci transaksi: keadaan sambungan ke koran akun lawan, dengan jalan keluarnya */
function brLaci(t, lw) {
  const B = brs(), ikut = brId([t].concat(lw)), a = B.auto.find((z) => ikut.has(z.x.id) || (z.m && ikut.has(z.m.id))), s = B.sisa.find((z) => ikut.has(z.t.id)); if (!a && !s) return '';
  const semua = '<button class="btn" data-a="brBuka">Lihat semua ' + brN() + '</button>';
  if (a) return '<div class="kv2-info kvt-awas"><span><b>Belum tersambung, padahal pasangannya ada.</b> ' + (a.jenis === 'pasang' ? esc(a.m.akun) + ' ' + tglPendek(a.m.tgl) + ' · ' + rp(a.m.jml) + ' · ' + brKet(a.m) + (a.ganti ? ' (sekarang ' + esc(brKini(a.m)) + ')' : '') : a.jenis === 'sisi' ? 'Sisi ' + esc(a.x.akunPindah) + ' belum dicatat.' : 'Nominal sisi ' + esc(a.m.akun) + ' belum sama.') + '<span class="kvp-la">' + (S.cfg && S.cfg.susun ? '<button class="btn pri" data-a="brSatu">Sambungkan</button>' : '') + semua + '</span></span></div>';
  return '<div class="kv2-info kvt-awas"><span><b>Pasangannya belum ada.</b> ' + brSebab(s) + (s.kunci || s.sebab === 'kartu' ? '' : s.bebas.map((o) => '<button class="btn kvi-calon" data-a="brPasang" data-v="' + esc(s.t.kvId + '~' + o.k.id) + '"><b>Pasangkan</b> ' + tglPendek(o.k.tgl) + ' · ' + rp(o.k.kredit || o.k.debet) + (o.biaya ? ' · selisih ' + rp(o.biaya) : '') + '<small class="ell">' + esc(KV.rapi(o.k.cb || '')) + '</small></button>').join('')) + '<span class="kvp-la">' + semua + '</span></span></div>';
}
/* sesudah menyimpan koran: pasangan yang dua sisinya sudah sama-sama pindah langsung disambungkan, tanpa ditanya */
async function brKategori(ts, v) {
  if (!v.startsWith('A:')) return; await tCoba(async () => { const a = S.D.angBy[v.slice(2)], R = KVP.rencanaBukan(S.D, ts, a.id);
    if (!await tanya('Jadikan ' + (ts.length > 1 ? ts.length + ' baris ini' : 'baris ini') + ' "' + rinNama(a) + '"?', 'Tidak lagi dihitung sebagai pindah.' + (R.hapusBaris.length ? ' ' + R.hapusBaris.length + ' catatan sementara di akun lawannya dihapus.' : '') + ' Nominal dan tanggal dari koran tetap.', 'Jadikan ' + a.pos.toLowerCase())) return;
    if (await tulis(R, ts.length + ' baris diubah dari pindah')) await brDiam(); }); render();
}
function brPilih(key, n, v) {
  if (key !== 'brBukan' && key !== 'brGrup') return false;
  const B = brs(), L = B.sisa.filter((s) => !s.kunci && (key === 'brBukan' ? s.t.kvId === n : brGk(s) === n)).map((s) => brTrx(s.t));
  if (L.length) setTimeout(() => brKategori(L, v)); return true;
}
Object.assign(A, {
  async brBuka() { rvDraf(); if (S.tU && !await tTinggalkan()) return; ke('pindah'); window.scrollTo(0, 0); },
  brLihat() { S.brSemua = !S.brSemua; },
  brSemuaBeres() { return brSusun(); },
  async drSemua(el) { await tCoba(async () => { const D = S.D, ks = el && el.dataset.v ? el.dataset.v.split('|') : null, ts = D.trx.filter((t) => { const k = t.kvId && t.pindah && D.konvBy[t.kvId]; return k && KVC.bukanPindah(D, t, k) && !KV.terkunci(D, t.akun, t.rekon) && (!ks || ks.includes(t.kvId)); });
    if (!ts.length) return pesan('Tidak ada baris yang perlu diubah.'); const R = KVC.rencanaDr(D, ts), M = KVC.manualTampung(D, ts), n = (j) => ts.filter((t) => KVC.jenisDr(t.cb) === j).length;
    if (!await tanya('Catat ' + ts.length + ' baris sebagai "Belum dirinci"?', [n('gojek') ? n('gojek') + ' Gojek/GoPay' : '', n('toko') ? n('toko') + ' belanja online' : ''].filter(Boolean).join(' · ') + ' yang dibayar langsung dari kartu/bank menjadi pengeluaran, tidak lagi pindah ke tampungan.' + (R.hapusBaris.length ? '\n' + R.hapusBaris.length + ' sisi tampungannya dihapus.' : '') + (M.length ? '\n\nPerhatian: ' + [...new Set(M.map((t) => t.akun))].join(', ') + ' punya ' + M.length + ' catatan pengeluaran manual di bulan yang sama (total ' + rp(M.reduce((s, t) => s + t.jml, 0)) + '). Kalau itu rincian belanja yang sama, hapus catatan itu supaya tidak terhitung dua kali.' : '') + '\n\nSaat Pelengkap diunggah, kategorinya otomatis dirinci. Cadangan dibuat dulu.', 'Catat')) return;
    if (await tulis(R, ts.length + ' baris Belum dirinci', true)) { await brDiam(); rvSegar(); } }); },
  async brSalin() { const t = KVS.ringkas(S.D, brs()); try { await navigator.clipboard.writeText(t); pesan('Ringkasan disalin. Tempel ke percakapan dengan Claude.'); } catch (e) { await tanya('Ringkasan', t + '\n\nSalin teks ini lalu tempel ke percakapan.', 'Tutup'); } },
  async brBalik() { await tCoba(async () => { const c = await SEC.ambil('susunCad'); if (!c) { S.susunCad = null; return pesan('Salinan sebelum susun tidak ada lagi.', true); } const R = KVS.balik(S.raw, c.nilai), n = R.ubah.length + R.tambah.length + R.hapusBaris.length; if (!n) return pesan('Sudah sama dengan sebelum susun.');
    if (!await tanya('Kembalikan ke sebelum susun (' + c.waktu + ')?', 'Sheet Transaksi dikembalikan: ' + R.tambah.length + ' baris dikembalikan, ' + R.hapusBaris.length + ' baris dihapus, ' + new Set(R.ubah.map((u) => u.row)).size + ' baris diubah.\nPerubahan transaksi lain sesudah ' + c.waktu + ' ikut kembali.', 'Kembalikan', true)) return;
    if (await tulis(R, 'Kembalikan susun ulang', true)) { await SEC.hapus('susunCad').catch(() => {}); S.susunCad = null; S.cfg = Object.assign({}, S.cfg, { susun: 0 }); await SEC.simpanCfg(S.cfg).catch(() => {}); rvSegar(); } }); },
  async brSatu() { if (adaPerubahanRv()) return pesan('Simpan dulu perubahan kategori di koran ini, baru sambungkan.', true); await tCoba(async () => { if (S.tU && !await tTinggalkan()) return; const id = S.tU && S.tU.id; await brDiam(); if (id) { if (KVT.cari(S.D, id)) tMulai(id); else S.tU = null; } }); },
  async brPasang(el) { if (adaPerubahanRv()) return pesan('Simpan dulu perubahan kategori di koran ini, baru pasangkan.', true); await tCoba(async () => { const [a, b] = el.dataset.v.split('~'), H = KVT.rencanaPasang(S.D, a, b); if (!await tanya('Pasangkan dua baris ini?', ['Keduanya menjadi satu pindah antar akun.'].concat(H.info).join('\n'), 'Pasangkan')) return; const id = S.tU && S.tU.id; if (await tulis(H.R, 'Pindah dipasangkan')) { await brDiam(); rvSegar(); if (id) { if (KVT.cari(S.D, id)) tMulai(id); else S.tU = null; } } }); }
});
