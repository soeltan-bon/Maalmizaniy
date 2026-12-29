/* ===== Maalmizaniy · UJI halaman "Pindah antar akun" — satu tempat untuk membereskan semua pindah (logika: kvp.js) ===== */
/* satu mesin (kvs.js): hasil susun dihitung sekali per keadaan data */
function brs() { if (!S.raw || !S.D) return { auto: [], sisa: [], kv: new Set(), info: {}, kosong: true, R: null }; if (!brs.c || brs.c.raw !== S.raw || brs.c.D !== S.D) { const s = KVS.susun(S.raw, S.D), kv = new Set(); s.auto.forEach((a) => [a.x, a.m].forEach((t) => t && t.kvId && kv.add(t.kvId))); s.sisa.forEach((z) => kv.add(z.t.kvId)); brs.c = { raw: S.raw, D: S.D, s: Object.assign(s, { kv }) }; } return brs.c.s; }
const brN = () => { const s = brs(); return s.sisa.length + (s.kosong ? 0 : Math.max(1, s.auto.length)); };
const brId = (L) => new Set(L.filter(Boolean).map((t) => t.id));
const brTrx = (t) => S.D.trx.find((u) => u.id === t.id) || t;
/* susun diam-diam sesudah setiap simpan & transaksi ganda: lihat jalur.js (JALUR.SESUDAH) dan sesudahSimpan() di ui.js */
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
const brDok = (id) => { const d = (X.docs || []).find((x) => x.id === id); return d ? MZ.ymLabel(d.rekon, 1) + (d.file ? ' (' + d.file + ')' : '') : id; };
const brArah = (t) => esc(t.pos === 'Keluar' ? t.akun + ' → ' + (t.akunPindah || '?') : (t.akunPindah || '?') + ' → ' + t.akun);
function brSebab(s) {
  const t = s.t, L = esc(s.lawan), arah = t.pos === 'Keluar' ? 'masuk' : 'keluar', v = rp(t.pos === 'Keluar' ? t.bersih : t.jml);
  return { akun: 'Akun lawannya belum diisi atau sudah tidak ada.',
    nomor: 'Nomor top up di catatan bank (' + esc(S.mask ? '•••' + s.nomorLain.slice(-4) : s.nomorLain) + ') bukan nomor GoPay ini. Kemungkinan untuk orang lain, jadi pengeluaran.',
    kartu: 'GoPay/Gojek dibayar langsung dari ' + esc(t.akun) + ', tidak lewat saldo GoPay. Ini pengeluaran, bukan pindah.',
    kartuDr: '',
    calon: 'Tidak ada baris ' + arah + ' yang pas di koran ' + L + ', tetapi ada yang mirip. Cocokkan bila memang itu.',
    kembar: !s.kembar ? '' : 'Baris ini ada dua kali di koran ' + esc(t.akun) + ' — juga di file ' + esc(brDok(s.kembar.doc)) + ', dan salinan itulah yang sudah berpasangan. Dua file koran ' + esc(t.akun) + ' periodenya tumpang tindih; buka file yang sesudahnya lalu unggah ulang — baris kembar dilewati.',
    habis: 'Koran ' + L + ' hanya punya ' + s.dip.length + ' baris ' + arah + ' ' + v + ' di sekitar tanggal ini, dan semuanya sudah berpasangan dengan pindah lain.',
    kosong: 'Koran ' + L + ' tidak punya baris ' + arah + ' ' + v + ' di sekitar tanggal ini.' }[s.sebab];
}
/* alasan yang berlaku untuk satu kelompok ditulis sekali di kepalanya */
const brUmum = (s) => ({ kartu: 'GoPay/Gojek dibayar langsung dari ' + esc(s.t.akun) + ', tidak lewat saldo GoPay. Ini pengeluaran, bukan pindah.', nomor: brSebab(s), akun: brSebab(s), kosong: 'Koran ' + esc(s.lawan) + ' tidak punya baris ' + (s.t.pos === 'Keluar' ? 'masuk' : 'keluar') + ' yang nominalnya pas di sekitar tanggalnya.' }[s.sebab] || '');
/* cari sendiri pasangannya: baris akun lawan ±7 hari, boleh lebih dari satu (mis. kartu utama + tambahan); selisihnya = biaya transfer */
function brCariL(s) {
  const D = S.D, t = brTrx(s.t), B = brs(), keluar = t.pos === 'Keluar', T = KVB.tertaut(D), akun = s.lawan ? [s.lawan] : D.akun.filter((a) => D.koranAkun[a.nama] && a.nama !== t.akun).map((a) => a.nama);
  return D.trx.filter((m) => akun.includes(m.akun) && m.kvId && (T[m.kvId] || []).length === 1 && m.pos !== t.pos && m.akun !== t.akun && (keluar ? m.jml <= t.jml : m.jml >= t.jml) && Math.abs(MZ.hariSelisih(m.tgl, t.tgl)) <= KV.HARI_CARI && !KV.terkunci(D, m.akun, m.rekon))
    .map((m) => ({ m, pas: (B.pas || {})[m.id] || null })).sort((a, b) => !!a.pas - !!b.pas || Math.abs(MZ.hariSelisih(a.m.tgl, t.tgl)) - Math.abs(MZ.hariSelisih(b.m.tgl, t.tgl))).slice(0, 15);
}
function brCariP(s) {
  const t = brTrx(s.t), L = brCariL(s), pil = S.brPil || [], dip = L.filter((o) => pil.includes(o.m.id)), tot = dip.reduce((a, o) => a + o.m.jml, 0), keluar = t.pos === 'Keluar', sel = keluar ? t.jml - tot : tot - t.jml;
  const ok = dip.length && (keluar ? sel >= 0 : dip.length === 1 && sel <= 0) && (dip.length === 1 || keluar);
  return '<div class="kvp-cari"><div class="kvp-ch"><b>Pilih pasangannya</b> <span class="t-muted">' + (keluar ? 'baris masuk' : 'baris keluar') + ' di ' + esc(s.lawan || 'akun lain') + ', ±' + KV.HARI_CARI + ' hari' + (keluar ? ' · boleh lebih dari satu' : '') + '</span></div>' +
    (L.length ? L.map((o) => { const on = pil.includes(o.m.id); return '<button class="kvp-co' + (on ? ' on' : '') + '" data-a="brCo" data-v="' + esc(o.m.id) + '"' + (o.pas ? ' disabled' : '') + '><i class="cbx' + (on ? ' on' : '') + '"></i><span class="t-muted">' + tglPendek(o.m.tgl) + '</span><span class="ell">' + brKet(o.m) + '<small>' + (o.pas ? 'sudah berpasangan dengan ' + esc(o.pas.akun) : 'sekarang ' + esc(brKini(o.m))) + '</small></span><b class="num">' + rp(o.m.jml) + '</b></button>'; }).join('') : '<div class="t-muted kvp-ck">Tidak ada baris yang mungkin di koran ' + esc(s.lawan || '') + ' sekitar tanggal ini.</div>') +
    '<div class="kvp-cf"><span>' + (dip.length ? 'Terpilih ' + dip.length + ' · ' + rp(tot) + (sel > 0 && keluar ? ' · selisih <b>' + rp(sel) + '</b> jadi biaya transfer' : sel === 0 ? ' · <b class="t-ok">pas</b>' : !keluar ? '' : ' · lebih besar dari yang keluar') : 'Belum ada yang dipilih') + '</span><span class="kvp-cb"><button class="btn" data-a="brCari" data-v="">Batal</button><button class="btn pri" data-a="brCariOk" data-v="' + esc(t.id) + '"' + (ok ? '' : ' disabled') + '>Pasangkan' + (dip.length > 1 ? ' ' + dip.length + ' baris' : '') + '</button></span></div></div>';
}
const brKembarDok = (s) => [s.kembar.doc, String(s.t.kvId || '').replace(/-\d+$/, '')].sort().pop();   // file yang sesudahnya = yang perlu diunggah ulang
const brCariB = (s) => s.sebab === 'kembar' ? '<button class="kv4-link kvt-link kvp-cl" data-a="rvBuka" data-v="' + esc(brKembarDok(s)) + '">Buka koran ' + esc(brDok(brKembarDok(s))) + '</button>' : s.kunci || ['kartu', 'nomor', 'akun'].includes(s.sebab) ? '' : S.brCari === s.t.id ? brCariP(s) : '<button class="kv4-link kvt-link kvp-cl" data-a="brCari" data-v="' + esc(s.t.id) + '">Cari pasangannya sendiri…</button>';
const brCalon = (s) => s.kunci || s.sebab === 'kartu' || S.brCari === s.t.id ? '' : s.bebas.map((o) => '<button class="btn kvi-calon" data-a="brPasang" data-v="' + esc(s.t.kvId + '~' + o.k.id) + '"><b>Pasangkan</b> ' + tglPendek(o.k.tgl) + ' · ' + rp(o.k.kredit || o.k.debet) + (o.biaya ? ' · selisih ' + rp(o.biaya) : '') + '<small class="ell">' + esc(KV.rapi(o.k.cb || '')) + ' · sekarang ' + esc(brKini(o.t)) + '</small></button>').join('');
function brDaftar(L, umum) {
  const pilih = (s) => s.kunci ? '<span class="t-muted">' + IK.kunci + ' Bulan dikunci</span>' : pemilih('brBukan', s.t.kvId, s.t.pos, '', s.t.akun, 'full', 'pecah', 'Bukan pindah? pilih kategori…'), thn = new Set(L.map((s) => s.t.tgl.slice(0, 4))).size > 1;
  const tgl = (t) => thn ? esc(MZ.tglLabel(t.tgl)) : tglPendek(t.tgl), jml = (t) => '<b class="num ' + (t.pos === 'Masuk' ? 'kv4-plus' : 'kv4-min') + '">' + (t.pos === 'Masuk' ? '+' : '−') + rp(t.jml) + '</b>', sendiri = (s) => (s.sebab === umum ? '' : '<div class="kvr-ket">' + brSebab(s) + '</div>');
  const buka = (t) => '<button class="kv4-link kvt-link" data-a="tBuka" data-v="' + esc(t.id) + '">Rincian</button>';
  if (diHP2()) return '<div class="card kvp-hl">' + L.map((s) => '<div class="kvp-hr"><div class="kvr-a"><span class="t-muted">' + tgl(s.t) + '</span>' + jml(s.t) + '</div><div class="kvp-hc"><span class="kvr-cb">' + brKet(s.t) + '</span>' + buka(s.t) + '</div>' + sendiri(s) + brCalon(s) + brCariB(s) + pilih(s) + '</div>').join('') + '</div>';
  return '<div class="card kvp-tw"><table class="tb kvp-tb"><colgroup><col style="width:' + (thn ? 108 : 74) + 'px"><col><col style="width:130px"><col style="width:36%"><col style="width:84px"></colgroup><thead><tr><th>Tgl</th><th>Catatan bank</th><th class="r">Jumlah</th><th>Kategori</th><th></th></tr></thead><tbody>' +
    L.map((s) => '<tr><td class="t-muted">' + tgl(s.t) + '</td><td>' + brKet(s.t) + sendiri(s) + brCalon(s) + brCariB(s) + '</td><td class="r">' + jml(s.t) + '</td><td>' + pilih(s) + '</td><td class="r">' + buka(s.t) + '</td></tr>').join('') + '</tbody></table></div>';
}
function vPindah() {
  const B = brs(), G = {};
  const susun = (S.cfg && S.cfg.susun) || !B.info.sem, cad = S.susunCad ? '<section class="card pad kvp-cad"><span class="t-muted">Disusun ulang ' + esc(S.susunCad.waktu) + '.</span><button class="kv4-link kvt-link" data-a="brBalik">Kembalikan ke sebelumnya…</button></section>' : '', salin = '<button class="kv4-link kvt-link kvp-salin" data-a="brSalin">Salin ringkasan untuk Claude</button>';
  const tunggu = X.pindah.filter((p) => p.status === 'menunggu');
  if (B.kosong && !B.sisa.length) return '<div class="kvp">' + cad + '<section class="card empty kvp-ok"><b>✓ Semua pindah sudah tersusun</b><div class="t-muted">' + (tunggu.length ? tunggu.length + ' pindah menunggu koran akun lawannya (daftar di bawah). Begitu korannya diimpor, langsung tersambung.' : 'Tidak ada yang perlu dilakukan.') + '</div>' + salin + '</section>' + vTungguP(tunggu) + '</div>';
  let h = '<div class="kvp">' + cad;
  if (!B.kosong) {
    const i = B.info, ps = B.auto.filter((a) => a.jenis === 'pasang'), L = S.brSemua ? B.auto : B.auto.slice(0, 5), dua = (a) => a.jenis === 'pasang' ? tglPendek(a.x.tgl) + ' ' + rp(a.x.jml) + ' ↔ ' + tglPendek(a.m.tgl) + ' ' + rp(a.m.jml) : a.jenis === 'gabung' ? tglPendek(a.tgl) + ' · ' + a.xs.length + ' baris ' + rp(a.xs.reduce((s, t) => s + t.jml, 0)) + ' ↔ ' + a.ms.length + ' baris' : a.jenis === 'pecah' ? tglPendek(a.x.tgl) + ' ' + rp(a.x.jml) + ' ↔ ' + a.ms.length + ' baris' : tglPendek(a.x.tgl) + ' ' + rp(a.x.jml);
    h += '<section class="card pad kvp-auto"><div class="kvp-h"><div><b>' + (susun ? 'Pindah belum tersusun' : 'Susun ulang semua pindah') + '</b><div class="t-muted">' + (susun ? '' : 'Sekali saja. Semua pasangan dihitung ulang dari koran, lintas akun dan bulan. Sesudahnya tiap simpan menyusun sendiri.') + '</div></div><button class="btn pri" data-a="brSemuaBeres">Susun…</button></div>' +
      '<div class="kvp-ang">' + [[i.pasang, 'disambungkan'], [i.ganti, 'diubah jadi pindah'], [i.sem, 'catatan sementara dibuang'], [i.sisi + i.samakan, 'sisi tampungan dilengkapi'], [B.sisa.length, 'perlu diputuskan sesudahnya']].filter((x) => x[0]).map((x) => '<div><b class="num">' + x[0] + '</b><span>' + x[1] + '</span></div>').join('') + '</div>' +
      (L.length ? '<div class="kvp-l">' + L.map((a) => '<div class="kvp-r"><span><b>' + brArah(a.x) + '</b><small>' + dua(a) + '</small></span><span class="t-muted">' + (a.jenis === 'pasang' ? (a.ganti ? esc(brKini(a.m)) + ' → pindah' : 'disambungkan') : a.jenis === 'sisi' ? 'sisi ' + esc(a.x.akunPindah) + ' dicatat' : a.jenis === 'gabung' ? 'pembayaran gabungan, jumlahnya sama' : a.jenis === 'pecah' ? 'dibayarkan terpisah' : 'nominal ' + esc(a.m.akun) + ' disamakan') + '</span></div>').join('') + '</div>' : '') +
      (B.auto.length > 5 ? '<button class="kv4-link kvt-link" data-a="brLihat">' + (S.brSemua ? 'Ringkas' : 'Lihat semua ' + B.auto.length) + '</button>' : '') + '</section>';
  }
  if (B.sisa.length) {
    B.sisa.forEach((s) => { const t = s.t, k = brGk(s); (G[k] = G[k] || []).push(s); });
    h += '<h2 class="kvp-j">' + B.sisa.length + ' pindah belum ketemu pasangannya</h2><p class="kvp-p t-muted kvp-jp">Kalau memang pindah: pasangkan dengan baris di koran lawannya (boleh lebih dari satu baris). Kalau ternyata bukan pindah: pilih kategorinya.</p>';
    Object.entries(G).forEach(([k, L]) => { const t = L[0].t, bisa = L.filter((s) => !s.kunci), um = L.find((s) => brUmum(s)), umum = um ? um.sebab : '';
      h += '<section class="kvp-g"><div class="kvp-gh">' + logoAkun(t.akun, 28) + '<b>' + brArah(t) + '</b><span class="t-muted">' + L.length + ' baris' + (L[0].sebab === 'nomor' ? ' · ke ' + esc(S.mask ? '•••' : L[0].nomorLain) : L[0].sebab === 'kartu' ? ' · GoPay/Gojek dibayar langsung' : '') + '</span></div>' + (um ? '<p class="kvp-p t-muted">' + brUmum(um) + (umum === 'kartu' ? ' Kalau punya PDF riwayat Gojek, kategori dan keterangannya bisa diisi otomatis' + (diHP2() ? ' di Pelengkap (laptop/iPad).' : ': <button class="kv4-link kvt-link" data-a="ke" data-v="pelengkap">buka Pelengkap ›</button>') : '') + '</p>' : '') + (umum === 'kartu' && bisa.length ? '<div class="kvp-gp"><button class="btn pri" data-a="drSemua" data-v="' + esc(bisa.map((z) => z.t.kvId).join('|')) + '">Catat ' + bisa.length + ' sebagai Belum dirinci</button></div>' : '') + (() => { const NY = KVB.nyasar(S.D), U = bisa.filter((z) => NY.has(z.t.kvId)); return U.length ? '<p class="kvp-p t-muted">Uang keluar di kartu biasanya belanja. Kemungkinan baris ini ikut tercatat pindah karena catatan banknya mirip.</p><div class="kvp-gp"><button class="btn pri" data-a="brUlang" data-v="' + esc(k) + '">Kategorikan ulang ' + U.length + ' baris</button></div>' : ''; })() + (bisa.length > 1 ? '<div class="kvp-gp">' + pemilih('brGrup', k, t.pos, '', t.akun, 'full', 'pecah', 'Satu kategori untuk semua ' + bisa.length + ' baris') + '</div>' : '') + brDaftar(L, umum) + '</section>'; });
  }
  return h + vTungguP(tunggu) + '<div class="kvp-kaki">' + salin + '</div></div>';
}
/* di laci transaksi: keadaan sambungan ke koran akun lawan, dengan jalan keluarnya */
function brLaci(t, lw) {
  const B = brs(), ikut = brId([t].concat(lw)), a = B.auto.find((z) => ikut.has(z.x.id) || (z.m && ikut.has(z.m.id)) || (z.ms || []).concat(z.xs || []).some((t) => ikut.has(t.id))), s = B.sisa.find((z) => ikut.has(z.t.id)); if (!a && !s) return '';
  const semua = '<button class="btn" data-a="brBuka">Lihat semua ' + brN() + '</button>';
  if (a) return '<div class="kv2-info kvt-awas"><span><b>Belum tersambung, padahal pasangannya ada.</b> ' + (a.jenis === 'pasang' ? esc(a.m.akun) + ' ' + tglPendek(a.m.tgl) + ' · ' + rp(a.m.jml) + ' · ' + brKet(a.m) + (a.ganti ? ' (sekarang ' + esc(brKini(a.m)) + ')' : '') : a.jenis === 'sisi' ? 'Sisi ' + esc(a.x.akunPindah) + ' belum dicatat.' : a.jenis === 'gabung' ? 'Pembayaran gabungan ' + tglPendek(a.tgl) + ': ' + a.xs.length + ' baris ' + esc(a.xs[0].akun) + ' = ' + a.ms.length + ' baris ' + esc(a.ms[0].akun) + ' · ' + rp(a.xs.reduce((s, t) => s + t.jml, 0)) + '.' : a.jenis === 'pecah' ? 'Dibayarkan terpisah ke ' + a.ms.length + ' baris ' + esc(a.ms[0].akun) + '.' : 'Nominal sisi ' + esc(a.m.akun) + ' belum sama.') + '<span class="kvp-la">' + (S.cfg && S.cfg.susun ? '<button class="btn pri" data-a="brSatu">Sambungkan</button>' : '') + semua + '</span></span></div>';
  return '<div class="kv2-info kvt-awas"><span><b>Pasangannya belum ada.</b> ' + brSebab(s) + (s.kunci || s.sebab === 'kartu' ? '' : s.bebas.map((o) => '<button class="btn kvi-calon" data-a="brPasang" data-v="' + esc(s.t.kvId + '~' + o.k.id) + '"><b>Pasangkan</b> ' + tglPendek(o.k.tgl) + ' · ' + rp(o.k.kredit || o.k.debet) + (o.biaya ? ' · selisih ' + rp(o.biaya) : '') + '<small class="ell">' + esc(KV.rapi(o.k.cb || '')) + '</small></button>').join('')) + '<span class="kvp-la">' + semua + '</span></span></div>';
}
/* sesudah menyimpan koran: pasangan yang dua sisinya sudah sama-sama pindah langsung disambungkan, tanpa ditanya */
async function brKategori(ts, v) {
  if (!v.startsWith('A:')) return; await tCoba(async () => { const a = S.D.angBy[v.slice(2)], R = KVP.rencanaBukan(S.D, ts, a.id);
    if (!await tanya('Jadikan ' + (ts.length > 1 ? ts.length + ' baris ini' : 'baris ini') + ' "' + rinNama(a) + '"?', 'Tidak lagi dihitung sebagai pindah.' + (R.hapusBaris.length ? ' ' + R.hapusBaris.length + ' catatan sementara di akun lawannya dihapus.' : '') + ' Nominal dan tanggal dari koran tetap.', 'Jadikan ' + a.pos.toLowerCase())) return;
    await tulis(R, ts.length + ' baris diubah dari pindah'); }); render();
}
function brPilih(key, n, v) {
  if (key !== 'brBukan' && key !== 'brGrup') return false;
  const B = brs(), L = B.sisa.filter((s) => !s.kunci && (key === 'brBukan' ? s.t.kvId === n : brGk(s) === n)).map((s) => brTrx(s.t));
  if (L.length) setTimeout(() => brKategori(L, v)); return true;
}
Object.assign(A, {
  async brBuka() { rvDraf(); if (S.tU && !await tTinggalkan()) return; ke('pindah'); window.scrollTo(0, 0); },
  /* buka barisnya di Kategorikan dengan usulan kategori baru; belum ada yang tersimpan sampai Simpan */
  brUlang(el) { if (rvTahan()) return pesan('Simpan dulu perubahan kategori di koran yang terbuka.', true); const NY = KVB.nyasar(S.D), kv = new Set(brs().sisa.filter((s) => !s.kunci && brGk(s) === el.dataset.v && NY.has(s.t.kvId)).map((s) => s.t.kvId)), ids = [...new Set([...kv].map((id) => (S.D.konvBy[id] || {}).doc).filter(Boolean))].sort();
    if (!ids.length || !rvMulai(ids, { doc: ids.length > 1 ? '*' : ids[0], ulang: true })) return; const I = S.trx; I.saring = 'perlu'; I._sar = new Set(I.L.filter((x) => kv.has(x.kvId)).map((x) => x.n)); ke('review'); window.scrollTo(0, 0); const n = [...I._sar].filter((i) => I.K[i]).length; pesan(n + ' dari ' + kv.size + ' baris sudah ada usulan kategorinya. Cek, lengkapi sisanya, lalu Simpan.'); },
  brLihat() { S.brSemua = !S.brSemua; },
  brCari(el) { S.brCari = el.dataset.v || null; S.brPil = []; },
  brCo(el) { const id = el.dataset.v, p = S.brPil = S.brPil || []; const i = p.indexOf(id); if (i >= 0) p.splice(i, 1); else p.push(id); },
  async brCariOk(el) { if (rvTahan()) return pesan('Simpan dulu perubahan kategori di koran ini, baru pasangkan.', true); await tCoba(async () => {
    const D = S.D, x = KVT.cari(D, el.dataset.v), ms = (S.brPil || []).map((id) => KVT.cari(D, id)).filter(Boolean); if (!x || !ms.length) return;
    const tot = ms.reduce((a, m) => a + m.jml, 0), sel = x.pos === 'Keluar' ? x.jml - tot : 0;
    const R = ms.length === 1 ? KVS.pasangkan(D, x.kvId, ms[0].kvId).R : KVS.rencana(D, [{ jenis: 'pecah', x, ms, tgl: x.tgl }]).R;
    if (!await tanya(ms.length > 1 ? 'Pasangkan dengan ' + ms.length + ' baris?' : 'Pasangkan dua baris ini?', (ms.length > 1 ? 'Transfer ' + rp(x.jml) + ' dari ' + x.akun + ' dicatat dalam ' + ms.length + ' bagian, masing-masing berpasangan dengan satu baris ' + ms[0].akun + '.' : 'Keduanya menjadi satu pindah antar akun.') + (sel > 0 ? '\nSelisih ' + rp(sel) + ' dicatat sebagai biaya transfer.' : '') + (ms.some((m) => !m.pindah) ? '\nBaris ' + ms[0].akun + ' yang sekarang bukan pindah ikut menjadi pindah.' : ''), 'Pasangkan')) return;
    if (await tulis(R, 'Pindah dipasangkan' + (ms.length > 1 ? ' (' + ms.length + ' bagian)' : ''))) { S.brCari = null; S.brPil = []; rvSegar(); } }); },
  brSemuaBeres() { return brSusun(); },
  async drSemua(el) { await tCoba(async () => { const D = S.D, ks = el && el.dataset.v ? el.dataset.v.split('|') : null, ts = D.trx.filter((t) => { const k = t.kvId && t.pindah && D.konvBy[t.kvId]; return k && KVC.bukanPindah(D, t, k) && !KV.terkunci(D, t.akun, t.rekon) && (!ks || ks.includes(t.kvId)); });
    if (!ts.length) return pesan('Tidak ada baris yang perlu diubah.'); const R = KVC.rencanaDr(D, ts), M = KVC.manualTampung(D, ts), n = (j) => ts.filter((t) => KVC.jenisDr(t.cb) === j).length;
    if (!await tanya('Catat ' + ts.length + ' baris sebagai "Belum dirinci"?', [n('gojek') ? n('gojek') + ' Gojek/GoPay' : '', n('toko') ? n('toko') + ' belanja online' : ''].filter(Boolean).join(' · ') + ' yang dibayar langsung dari kartu/bank menjadi pengeluaran, tidak lagi pindah ke tampungan.' + (R.hapusBaris.length ? '\n' + R.hapusBaris.length + ' sisi tampungannya dihapus.' : '') + (M.length ? '\n\nPerhatian: ' + [...new Set(M.map((t) => t.akun))].join(', ') + ' punya ' + M.length + ' catatan pengeluaran manual di bulan yang sama (total ' + rp(M.reduce((s, t) => s + t.jml, 0)) + '). Kalau itu rincian belanja yang sama, hapus catatan itu supaya tidak terhitung dua kali.' : '') + '\n\nSaat Pelengkap diunggah, kategorinya otomatis dirinci. Cadangan dibuat dulu.', 'Catat')) return;
    if (await tulis(R, ts.length + ' baris Belum dirinci', true)) rvSegar(); }); },
  async brSalin() { const t = KVS.ringkas(S.D, brs()); try { await navigator.clipboard.writeText(t); pesan('Ringkasan disalin. Tempel ke percakapan dengan Claude.'); } catch (e) { await tanya('Ringkasan', t + '\n\nSalin teks ini lalu tempel ke percakapan.', 'Tutup'); } },
  async brBalik() { await tCoba(async () => { const c = await SEC.ambil('susunCad'); if (!c) { S.susunCad = null; return pesan('Salinan sebelum susun tidak ada lagi.', true); } const R = KVS.balik(S.raw, c.nilai), n = R.ubah.length + R.tambah.length + R.hapusBaris.length; if (!n) return pesan('Sudah sama dengan sebelum susun.');
    if (!await tanya('Kembalikan ke sebelum susun (' + c.waktu + ')?', 'Sheet Transaksi dikembalikan: ' + R.tambah.length + ' baris dikembalikan, ' + R.hapusBaris.length + ' baris dihapus, ' + new Set(R.ubah.map((u) => u.row)).size + ' baris diubah.\nPerubahan transaksi lain sesudah ' + c.waktu + ' ikut kembali.', 'Kembalikan', true)) return;
    if (await tulis(R, 'Kembalikan susun ulang', true)) { await SEC.hapus('susunCad').catch(() => {}); S.susunCad = null; S.cfg = Object.assign({}, S.cfg, { susun: 0 }); await SEC.simpanCfg(S.cfg).catch(() => {}); rvSegar(); } }); },
  async brSatu() { if (rvTahan()) return pesan('Simpan dulu perubahan kategori di koran ini, baru sambungkan.', true); await tCoba(async () => { if (S.tU && !await tTinggalkan()) return; const id = S.tU && S.tU.id; await sesudahSimpan(); rvSegar(); if (id) { if (KVT.cari(S.D, id)) tMulai(id); else S.tU = null; } }); },
  async brPasang(el) { if (rvTahan()) return pesan('Simpan dulu perubahan kategori di koran ini, baru pasangkan.', true); await tCoba(async () => { const [a, b] = el.dataset.v.split('~'), H = KVS.pasangkan(S.D, a, b); if (!await tanya('Pasangkan dua baris ini?', ['Keduanya menjadi satu pindah antar akun.'].concat(H.info).join('\n'), 'Pasangkan')) return; const id = S.tU && S.tU.id; if (await tulis(H.R, 'Pindah dipasangkan')) { rvSegar(); if (id) { if (KVT.cari(S.D, id)) tMulai(id); else S.tU = null; } } }); }
});

/* pindah yang menunggu koran akun lawan: daftar lengkap, catatan bank utuh, klik = buka transaksinya */
function vTungguP(L) {
  if (!L.length) return ''; const D = S.D;
  const R = L.map((p) => { const k = p.kKeluar || p.kMasuk, t = k && D.trx.find((x) => x.kvId === k.id), lawan = p.kKeluar ? p.ke : p.dari; return { p, k, t, lawan }; }).sort((a, b) => (a.k ? a.k.tgl : '').localeCompare(b.k ? b.k.tgl : ''));
  // HP: kartu bertumpuk seperti daftar di atasnya; tabel lima kolom tidak muat
  if (diHP2()) return '<section class="kvp-tunggu"><h2 class="kvp-j">' + L.length + ' pindah menunggu koran</h2><p class="kvp-p t-muted">Tersambung sendiri saat koran akun lawannya diimpor.</p><div class="card kvp-hl">' + R.map(({ p, k, t, lawan }) => '<div class="kvp-hr"' + (t ? ' data-a="tBuka" data-v="' + esc(t.id) + '" role="button" tabindex="0"' : '') + '><div class="kvr-a"><span class="t-muted">' + (k ? esc(MZ.tglLabel(k.tgl)) : '—') + '</span><b class="num">' + rp(p.jml) + '</b></div><div class="kvp-ht">' + logoAkun(p.dari, 22) + '<span>' + esc(p.dari) + '</span><i>→</i>' + logoAkun(p.ke, 22) + '<span>' + esc(p.ke) + '</span></div><div class="kvp-hb t-muted">' + esc(k ? KV.rapi(k.cb) : '') + '</div><div>' + badge('◷', 'koran ' + lawan, 'kuning', '', '', 1) + '</div></div>').join('') + '</div></section>';
  return '<section class="card kvp-tunggu"><div class="ch kv-ch"><b>Menunggu koran</b><span class="t-muted">' + L.length + ' pindah · tersambung sendiri saat koran akun lawannya diimpor</span></div><div class="tbsc"><table class="tb kv3-ktb"><colgroup><col style="width:96px"><col style="width:26%"><col style="width:150px"><col><col style="width:190px"></colgroup><thead><tr><th>Tgl</th><th>Dari → ke</th><th class="r">Jumlah</th><th>Catatan bank</th><th>Menunggu</th></tr></thead><tbody>' +
    R.map(({ p, k, t, lawan }) => '<tr class="' + (t ? 'click ' : '') + 'kvt-r"' + (t ? ' data-a="tBuka" data-v="' + esc(t.id) + '"' : '') + '><td>' + (k ? tglPendek(k.tgl) : '—') + '</td><td><span class="kvt-ak">' + logoAkun(p.dari, 22) + '<span>' + esc(p.dari) + '</span><i>→</i>' + logoAkun(p.ke, 22) + '<span>' + esc(p.ke) + '</span></span></td><td class="r num">' + rp(p.jml) + '</td><td class="kvp-cbw">' + esc(k ? KV.rapi(k.cb) : '') + '</td><td>' + badge('◷', 'koran ' + lawan, 'kuning', '', '', 1) + '</td></tr>').join('') + '</tbody></table></div></section>';
}
