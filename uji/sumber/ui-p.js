/* ===== Maalmizaniy · UJI halaman "Pindah antar akun" — satu tempat untuk membereskan semua pindah (logika: kvp.js) ===== */
const brs = () => KVP.periksa(S.D, X.pindah);
const brN = () => { const B = brs(); return B.auto.length + B.sisa.length; };
const brKet = (t) => esc(KV.rapi(t.cb || '')) || '—';
const brKini = (t) => (t.pindah ? 'pindah ' + (t.pos === 'Keluar' ? 'ke ' : 'dari ') + (t.akunPindah || '?') : '"' + (KVT.katDi(S.D, t).subj || 'tanpa subjek') + '"');
const brArah = (t) => esc(t.pos === 'Keluar' ? t.akun + ' → ' + (t.akunPindah || '?') : (t.akunPindah || '?') + ' → ' + t.akun);
function brSebab(s) {
  const t = s.t, L = esc(s.lawan), arah = t.pos === 'Keluar' ? 'masuk' : 'keluar', v = rp(t.pos === 'Keluar' ? t.bersih : t.jml);
  return { akun: 'Akun lawannya belum diisi atau sudah tidak ada.',
    nomor: 'Nomor top up di catatan bank (' + esc(S.mask ? '•••' + s.nomorLain.slice(-4) : s.nomorLain) + ') bukan nomor GoPay ini. Kemungkinan untuk orang lain, jadi pengeluaran.',
    calon: 'Tidak ada baris ' + arah + ' yang pas di koran ' + L + ', tetapi ada yang mirip. Cocokkan bila memang itu.',
    habis: 'Koran ' + L + ' hanya punya ' + s.dip.length + ' baris ' + arah + ' ' + v + ' di sekitar tanggal ini, dan semuanya sudah berpasangan dengan pindah lain.',
    kosong: 'Koran ' + L + ' tidak punya baris ' + arah + ' ' + v + ' di sekitar tanggal ini.' }[s.sebab];
}
function brKartu(s) {
  const t = s.t, kv = t.kvId;
  return '<article class="kvr-k kvp-k isu"><div class="kvr-a">' + badge('⇄', tglPendek(t.tgl), 'merah', '', '', 0) + '<b class="num ' + (t.pos === 'Masuk' ? 'kv4-plus' : 'kv4-min') + '">' + (t.pos === 'Masuk' ? '+' : '−') + rp(t.jml) + '</b></div><b class="kvr-j">' + brArah(t) + '</b><div class="kvr-cb">' + brKet(t) + '</div><div class="kvr-ket">' + brSebab(s) + '</div>' +
    (s.kunci ? '<div class="kvr-ket">' + IK.kunci + ' Bulannya dikunci. Buka kuncinya dulu di Akun → Lihat koran.</div>'
      : s.bebas.map((o) => '<button class="btn kvi-calon" data-a="brPasang" data-v="' + esc(kv + '~' + o.k.id) + '"><b>Pasangkan</b> ' + tglPendek(o.k.tgl) + ' · ' + esc(o.k.akun) + ' · ' + rp(o.k.kredit || o.k.debet) + (o.biaya ? ' · selisih ' + rp(o.biaya) : '') + '<small class="ell">' + esc(KV.rapi(o.k.cb || '')) + ' · sekarang ' + esc(brKini(o.t)) + '</small></button>').join('') +
        pemilih('brBukan', kv, t.pos, '', t.akun, 'full', 'pecah', 'Bukan pindah? Pilih kategorinya') + '<button class="kv4-link kvt-link" data-a="tBuka" data-v="' + esc(t.id) + '">Ganti akun atau lihat rinciannya</button>') + '</article>';
}
function vPindah() {
  const B = brs(), G = {};
  if (!B.auto.length && !B.sisa.length) { const n = X.pindah.filter((p) => p.status === 'menunggu').length; return '<section class="card empty kvp-ok"><b>✓ Semua pindah sudah beres</b><div class="t-muted">' + (n ? n + ' pindah masih menunggu koran akun lawannya diimpor, lalu tersambung sendiri.' : 'Tidak ada yang perlu dilakukan.') + '</div><button class="btn" data-a="ke" data-v="akun">Ke Akun</button></section>'; }
  let h = '<div class="kvp">';
  if (B.auto.length) {
    const ps = B.auto.filter((a) => a.jenis === 'pasang'), ln = B.auto.length - ps.length, gt = ps.filter((a) => a.ganti).length, L = S.brSemua ? B.auto : B.auto.slice(0, 5), dua = (a) => a.jenis === 'pasang' ? tglPendek(a.x.tgl) + ' ' + rp(a.x.jml) + ' ↔ ' + tglPendek(a.m.tgl) + ' ' + rp(a.m.jml) : tglPendek(a.x.tgl) + ' ' + rp(a.x.jml);
    h += '<section class="card pad kvp-auto"><div class="kvp-h"><div><b>' + B.auto.length + ' bisa dibereskan sekaligus</b><div class="t-muted">' + [ps.length ? ps.length + ' pasangannya ada di koran' : '', ln ? ln + ' sisi lawannya dilengkapi' : ''].filter(Boolean).join(' · ') + '. Baris koran tidak berubah.</div></div><button class="btn pri" data-a="brSemuaBeres">Bereskan ' + B.auto.length + '</button></div>' +
      (gt ? '<div class="kv2-info">' + gt + ' baris di akun tujuan sekarang tercatat bukan pindah (mis. ' + esc(brKini(ps.find((a) => a.ganti).m)) + '). Baris itu ikut diubah menjadi pindah.</div>' : '') +
      '<div class="kvp-l">' + L.map((a) => '<div class="kvp-r"><span><b>' + brArah(a.x) + '</b><small>' + dua(a) + '</small></span><span class="t-muted">' + (a.jenis === 'pasang' ? (a.ganti ? esc(brKini(a.m)) + ' → pindah' : 'disambungkan') : a.jenis === 'sisi' ? 'sisi ' + esc(a.x.akunPindah) + ' dicatat' : 'nominal ' + esc(a.m.akun) + ' disamakan') + '</span></div>').join('') + '</div>' +
      (B.auto.length > 5 ? '<button class="kv4-link kvt-link" data-a="brLihat">' + (S.brSemua ? 'Ringkas' : 'Lihat semua ' + B.auto.length) + '</button>' : '') + '</section>';
  }
  if (B.sisa.length) {
    B.sisa.forEach((s) => { const t = s.t, k = t.akun + '|' + s.lawan + '|' + t.pos + '|' + (s.sebab === 'nomor' ? s.nomorLain : ''); (G[k] = G[k] || []).push(s); });
    h += '<h2 class="kvp-j">' + B.sisa.length + ' perlu Anda putuskan</h2><p class="t-muted kvp-p">Korannya sudah ada, tetapi pasangannya memang tidak ada di sana. Pasangkan dengan yang mirip, atau beri kategori kalau ternyata bukan pindah.</p>';
    Object.entries(G).forEach(([k, L]) => { const t = L[0].t, bisa = L.filter((s) => !s.kunci);
      h += '<section class="kvp-g"><div class="kvp-gh">' + logoAkun(t.akun, 28) + '<b>' + brArah(t) + '</b><span class="t-muted">' + L.length + ' baris' + (L[0].sebab === 'nomor' ? ' · ke ' + esc(S.mask ? '•••' : L[0].nomorLain) : '') + '</span></div>' + (bisa.length > 1 ? '<div class="kvp-gp">' + pemilih('brGrup', k, t.pos, '', t.akun, 'full', 'pecah', 'Semua ' + bisa.length + ' ini bukan pindah? Pilih satu kategori') + '</div>' : '') + '<div class="kvp-grid">' + L.map(brKartu).join('') + '</div></section>'; });
  }
  return h + '</div>';
}
/* di laci transaksi: keadaan sambungan ke koran akun lawan, dengan jalan keluarnya */
function brLaci(t, lw) {
  const B = brs(), ikut = [t].concat(lw), a = B.auto.find((z) => ikut.includes(z.x) || ikut.includes(z.m)), s = B.sisa.find((z) => ikut.includes(z.t)); if (!a && !s) return '';
  const semua = '<button class="btn" data-a="brBuka">Lihat semua ' + brN() + '</button>';
  if (a) return '<div class="kv2-info kvt-awas"><span><b>Belum tersambung, padahal pasangannya ada.</b> ' + (a.jenis === 'pasang' ? esc(a.m.akun) + ' ' + tglPendek(a.m.tgl) + ' · ' + rp(a.m.jml) + ' · ' + brKet(a.m) + (a.ganti ? ' (sekarang ' + esc(brKini(a.m)) + ')' : '') : a.jenis === 'sisi' ? 'Sisi ' + esc(a.x.akunPindah) + ' belum dicatat.' : 'Nominal sisi ' + esc(a.m.akun) + ' belum sama.') + '<span class="kvp-la">' + '<button class="btn pri" data-a="brSatu" data-v="' + esc(a.x.id) + '">Sambungkan</button>' + semua + '</span></span></div>';
  return '<div class="kv2-info kvt-awas"><span><b>Pasangannya belum ada.</b> ' + brSebab(s) + (s.kunci ? '' : s.bebas.map((o) => '<button class="btn kvi-calon" data-a="brPasang" data-v="' + esc(s.t.kvId + '~' + o.k.id) + '"><b>Pasangkan</b> ' + tglPendek(o.k.tgl) + ' · ' + rp(o.k.kredit || o.k.debet) + (o.biaya ? ' · selisih ' + rp(o.biaya) : '') + '<small class="ell">' + esc(KV.rapi(o.k.cb || '')) + '</small></button>').join('')) + '<span class="kvp-la">' + semua + '</span></span></div>';
}
async function brJalan(L, label) { const n = L.length, H = KVP.rencana(S.D, L); if (!await tulis(H.R, label || n + ' pindah dibereskan', n > 3)) return false; rvSegar(); return true; }
/* sesudah menyimpan koran: pasangan yang dua sisinya sudah sama-sama pindah langsung disambungkan, tanpa ditanya */
async function brDiam() { const L = brs().auto.filter((a) => !a.ganti); if (L.length) await brJalan(L, L.length + ' pindah disambungkan otomatis'); }
async function brKategori(ts, v) {
  if (!v.startsWith('A:')) return; await tCoba(async () => { const a = S.D.angBy[v.slice(2)], R = KVP.rencanaBukan(S.D, ts, a.id);
    if (!await tanya('Jadikan ' + (ts.length > 1 ? ts.length + ' baris ini' : 'baris ini') + ' "' + rinNama(a) + '"?', 'Tidak lagi dihitung sebagai pindah.' + (R.hapusBaris.length ? ' ' + R.hapusBaris.length + ' catatan sementara di akun lawannya dihapus.' : '') + ' Nominal dan tanggal dari koran tetap.', 'Jadikan ' + a.pos.toLowerCase())) return;
    await tulis(R, ts.length + ' baris diubah dari pindah'); }); render();
}
function brPilih(key, n, v) {
  if (key !== 'brBukan' && key !== 'brGrup') return false;
  const B = brs(), L = B.sisa.filter((s) => !s.kunci && (key === 'brBukan' ? s.t.kvId === n : s.t.akun + '|' + s.lawan + '|' + s.t.pos + '|' + (s.sebab === 'nomor' ? s.nomorLain : '') === n)).map((s) => s.t);
  if (L.length) setTimeout(() => brKategori(L, v)); return true;
}
Object.assign(A, {
  async brBuka() { if (adaPerubahanRv() && !await tanya('Tinggalkan review?', 'Perubahan kategori yang belum disimpan akan hilang.', 'Tinggalkan', true)) return; if (S.tU && !await tTinggalkan()) return; ke('pindah'); window.scrollTo(0, 0); },
  brLihat() { S.brSemua = !S.brSemua; },
  async brSemuaBeres() { await tCoba(async () => { const L = brs().auto, H = KVP.rencana(S.D, L), gt = L.filter((a) => a.ganti).length; if (!L.length) return;
    if (!await tanya('Bereskan ' + L.length + ' pindah?', ['Kedua sisi disambungkan jadi satu pindah.', gt ? gt + ' baris yang tercatat bukan pindah ikut diubah menjadi pindah.' : '', H.dobel ? H.dobel + ' catatan sementara yang sudah ada di koran dihapus.' : '', L.some((a) => a.jenis !== 'pasang') ? L.filter((a) => a.jenis !== 'pasang').length + ' sisi lawan dilengkapi di akun yang korannya belum ada; saldo akun itu ikut menyesuaikan.' : '', 'Baris koran dan nominalnya tidak berubah. Cadangan dibuat dulu di perangkat ini.'].filter(Boolean).join('\n'), 'Bereskan')) return;
    await brJalan(L); }); },
  async brSatu(el) { if (adaPerubahanRv()) return pesan('Simpan dulu perubahan kategori di koran ini, baru sambungkan.', true); await tCoba(async () => { const a = brs().auto.find((z) => z.x.id === el.dataset.v); if (a) { if (S.tU && !await tTinggalkan()) return; const id = S.tU && S.tU.id; if (await brJalan([a], 'Pindah disambungkan') && id) { if (KVT.cari(S.D, id)) tMulai(id); else S.tU = null; } } }); },
  async brPasang(el) { if (adaPerubahanRv()) return pesan('Simpan dulu perubahan kategori di koran ini, baru pasangkan.', true); await tCoba(async () => { const [a, b] = el.dataset.v.split('~'), H = KVT.rencanaPasang(S.D, a, b); if (!await tanya('Pasangkan dua baris ini?', ['Keduanya menjadi satu pindah antar akun.'].concat(H.info).join('\n'), 'Pasangkan')) return; const id = S.tU && S.tU.id; if (await tulis(H.R, 'Pindah dipasangkan')) { rvSegar(); if (id) { if (KVT.cari(S.D, id)) tMulai(id); else S.tU = null; } } }); }
});
