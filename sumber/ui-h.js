/* ===== Maalmizaniy · UJI Beranda — layar (logika: kvh.js) =====
   Versi ringkas: catat cepat · sisa anggaran · tagihan yang perlu dibayar · saldo · pinjaman · perlu dicek · koran per akun.
   Ikut bulan master (25–24). Semua angka bisa diklik: membuka layar/laci yang sudah ada, tidak ada isian baru di sini. CSS berawalan kvh-. */
const hG = () => (S.hm = S.hm || { q: '' });
const hYm = () => (S.bln ? yaAktif() : KV.ymAng(MZ.hariIni()));   // "Semua bulan" tidak berlaku di Beranda: pakai bulan berjalan
const hRp = (v) => rpB(v);
const hKartu = (judul, sub, isi, kaki, cls) => '<section class="card kvh-kartu' + (cls ? ' ' + cls : '') + '"><div class="kvh-kh"><b>' + judul + '</b>' + (sub ? '<span class="t-muted">' + sub + '</span>' : '') + '</div>' + isi + (kaki ? '<div class="kvh-kaki">' + kaki + '</div>' : '') + '</section>';
const hLink = (lab, a, v, x) => '<button class="kvg-link" data-a="' + a + '"' + (v != null ? ' data-v="' + esc(v) + '"' : '') + (x || '') + '>' + lab + ' ›</button>';
const hBar = (p, w, laju) => '<span class="kvg-bar kvh-bar"><i style="width:' + (S.mask ? 0 : Math.min(1, Math.max(0, p)) * 100).toFixed(1) + '%;background:' + w + '"></i>' + (laju != null ? '<u style="left:' + (laju * 100).toFixed(1) + '%" title="hari ini"></u>' : '') + '</span>';
const hHari = (n) => (n == null ? '' : n < 0 ? 'lewat ' + -n + ' hari' : n === 0 ? 'hari ini' : n === 1 ? 'besok' : n + ' hari lagi');

function hSapa() { const j = new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }

/* ---------- catat cepat: ketik → pratinjau → Enter membuka laci Catat yang sudah terisi ---------- */
function vCepatH() {
  const q = hG().q.trim(), o = q ? KVT.cepat(S.D, q, '') : null, a = o && S.D.angBy[o.angId];
  const pr = !o ? '<span class="t-muted">contoh: <b>kopi 28rb gopay kemarin</b> · <b>gaji 12jt bca 8260</b> · <b>topup gopay 200rb dari bca</b></span>'
    : [o.pos === 'Pindah' ? pill('Pindah', 'abu') : o.pos === 'Masuk' ? pill('Masuk', 'hijau') : pill('Keluar', 'merah'), o.jml ? '<b class="num">' + hRp(o.jml) + '</b>' : '<span class="t-warn">jumlah belum terbaca</span>',
      o.pos === 'Pindah' ? esc(o.akun + ' → ' + o.akunPindah) : o.akun ? esc(o.akun) : '<span class="t-muted">akun dipilih di laci</span>', o.pos === 'Pindah' ? '' : a ? esc(KVA.nama(a)) : '<span class="t-muted">kategori dipilih di laci</span>', tglPendek(o.tgl), o.ket ? '<span class="t-muted">' + esc(o.ket) + '</span>' : ''].filter(Boolean).join('<span class="kvh-tt">·</span>');
  if (!diHP2()) return '';   // laptop/iPad: di bilah atas, sejajar bulan (vCepatBar)
  return '<div class="kvh-cepat"><label class="kv-cari kvh-cin">' + SVG('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 15) + '<input type="text" data-i="hCepat" value="' + esc(hG().q) + '" placeholder="Catat cepat: kopi 28rb gopay kemarin" autocomplete="off" enterkeyhint="done" aria-label="Catat cepat"></label><button class="ib kvh-bantu" data-a="hBantu" aria-expanded="' + !!S.hBantu + '" aria-label="Cara menulis catat cepat" title="Cara menulis">?</button><button class="btn pri" data-a="hCepat">' + (q ? 'Catat ›' : IKT.tambah + ' Catat') + '</button><div class="kvh-pr">' + pr + '</div>' + (S.hBantu ? vBantuCepat() : '') + '</div>';
}

/* laptop/iPad: kotak catat cepat di bilah atas; pratinjau tampil di bawahnya hanya saat ada ketikan */
function vCepatBar() {
  const q = hG().q.trim();
  return '<label class="kv-cari kvn-cari kvh-cin kvh-cbar">' + SVG('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 15) + '<input type="text" data-i="hCepat" value="' + esc(hG().q) + '" placeholder="Catat cepat: kopi 28rb gopay kemarin · gaji 12jt bca · topup gopay 200rb dari bca" autocomplete="off" enterkeyhint="done" aria-label="Catat cepat"></label>' +
    '<span class="kvh-bw"><button class="ib kvh-bantu" data-a="hBantu" aria-expanded="' + !!S.hBantu + '" aria-label="Cara menulis catat cepat" title="Cara menulis">?</button>' + (S.hBantu ? vBantuCepat() : '') + '</span><button class="btn pri kvh-cbtn" data-a="hCepat"' + (q ? '' : ' title="Buka laci Catat"') + '>' + (q ? 'Catat ›' : IKT.tambah + ' Catat') + '</button>';
}
/* cara menulis catat cepat (KVT.cepat): urutan bebas; yang tidak terbaca dipilih di laci Catat */
function vBantuCepat() {
  const b = (t, c) => '<div class="kvh-bb"><b>' + t + '</b><span>' + c + '</span></div>', k = (x) => '<code>' + x + '</code>';
  const ak = S.D ? S.D.akun.filter((a) => a.aktif !== false && a.jenis !== 'aset').slice(0, 3).map((a) => k(esc(MZ.norm(a.nama)))).join(' ') : '';
  return '<div class="kvh-bantuk" role="dialog" aria-label="Cara menulis catat cepat"><div class="kvh-bh"><b>Cara menulis catat cepat</b><button class="ib" data-a="hBantu" aria-label="Tutup">✕</button></div>' +
    '<p class="t-muted sm">Tulis <b>apa · berapa · dari akun mana · kapan</b>, urutan bebas. Hasil bacaannya tampil di bawah kotak sebelum dicatat; yang belum terbaca dipilih di laci Catat.</p>' +
    b('Jumlah', k('28rb') + ' ' + k('28k') + ' ' + k('1,5jt') + ' ' + k('1.500.000') + ' ' + k('rp28000')) +
    b('Akun', 'nama akun atau 4 digit nomornya' + (ak ? ' (' + ak + ')' : '') + ', atau ' + k('gopay') + ' ' + k('shopee') + ' ' + k('tunai') + ' ' + k('kartu')) +
    b('Tanggal', 'kosong = hari ini · ' + k('kemarin') + ' ' + k('kemarin lusa') + ' ' + k('tgl 5') + ' ' + k('5/12') + ' ' + k('5/12/26')) +
    b('Kategori', 'ditebak dari nama merchant atau subjek yang Anda tulis (' + k('kopi') + ', ' + k('indomaret') + '), lalu dari riwayat. Kata ' + k('gaji') + ' ' + k('terima') + ' ' + k('refund') + ' ' + k('cashback') + ' = uang masuk') +
    b('Pindah', 'kata ' + k('topup') + ' / ' + k('tf') + ' / ' + k('pindah') + ' + dua akun: akun pertama yang disebut = dari, kedua = ke') +
    '<div class="kvh-bc"><b>Contoh</b><span>' + ['kopi 28rb gopay kemarin', 'makan siang 45rb tunai', 'gaji 12jt bca 8260', 'topup bca 8260 gopay 200rb', 'indomaret 150rb kartu tgl 5'].map((x) => '<button class="kvh-bx" data-a="hContoh" data-v="' + esc(x) + '">' + esc(x) + '</button>').join('') + '</span></div></div>';
}
function vCepatPr() {
  const q = hG().q.trim(); if (!q) return ''; const o = KVT.cepat(S.D, q, ''), a = o && S.D.angBy[o.angId];
  return '<div class="kvh-prbar">' + (!o ? '<span class="t-muted">belum terbaca</span>' : [o.pos === 'Pindah' ? pill('Pindah', 'abu') : o.pos === 'Masuk' ? pill('Masuk', 'hijau') : pill('Keluar', 'merah'), o.jml ? '<b class="num">' + hRp(o.jml) + '</b>' : '<span class="t-warn">jumlah belum terbaca</span>',
    o.pos === 'Pindah' ? esc(o.akun + ' → ' + o.akunPindah) : o.akun ? esc(o.akun) : '<span class="t-muted">akun dipilih di laci</span>', o.pos === 'Pindah' ? '' : a ? esc(KVA.nama(a)) : '<span class="t-muted">kategori dipilih di laci</span>', tglPendek(o.tgl), o.ket ? '<span class="t-muted">' + esc(o.ket) + '</span>' : ''].filter(Boolean).join('<span class="kvh-tt">·</span>')) + '<span class="t-faint sm">Enter = buka laci Catat</span></div>';
}

/* dibulatkan: Beranda tidak menampilkan nominal penuh; angka lengkapnya di layar yang dibuka */
const hR = (v) => { if (S.mask) return '•••••'; const a = Math.abs(v) / 100, f = (x, d) => x.toLocaleString('id-ID', { maximumFractionDigits: d }); return (v < 0 ? '−' : '') + (a >= 999.5e6 ? f(a / 1e9, 1) + ' M' : a >= 999.5e3 ? f(a / 1e6, a >= 99.5e6 ? 0 : 1) + ' jt' : a >= 1e3 ? f(a / 1e3, 0) + ' rb' : f(a, 0)); };

/* ---------- kesimpulan + sumber & pemakaian uang bulan terpilih ---------- */
function kalimatH(o) {
  const b = (x) => '<b>' + x + '</b>', d = o.masuk - o.keluar - o.biaya, s = o.akhir - o.awal, h = o.bersihHutang, ar = (v, n, t) => (v ? b((v > 0 ? n : t) + ' ' + hR(Math.abs(v))) : 'tetap');
  if (o.nBelum) return (o.jalan ? 'Sejauh ini saldo ' : 'Saldo ') + ar(s, 'bertambah', 'berkurang') + ', hutang ' + ar(h, 'bertambah', 'berkurang') + '. Pemasukan dan belanja belum bisa dibandingkan: ' + b(o.nBelum + ' baris koran') + ' belum dikategorikan.';
  return (o.jalan ? 'Sejauh ini ' : '') + (d < 0 ? (o.jalan ? 'belanja' : 'Belanja') + ' lebih besar ' + b(hR(-d)) + ' dari pemasukan' : (o.jalan ? 'pemasukan' : 'Pemasukan') + ' lebih besar ' + b(hR(d)) + ' dari belanja') + '. Saldo ' + ar(s, 'bertambah', 'berkurang') + ', hutang ' + ar(h, 'bertambah', 'berkurang') + '.';
}
function vAlurH(o, SL, ym) {
  if (!o) return hKartu('Uang ' + esc(MZ.ymLabel(ym)), '', '<div class="empty">Belum ada transaksi di bulan ini.</div>');
  const mk = o.jalan ? KVQ.menunggu(S.D, MZ.hariIni()) : 0, bb = SL.tot - SL.hut, t = (x) => esc(MZ.tglLabel(x).replace(/ \d{4}$/, '')), M = Math.max(1, o.dari, o.ke);
  const r = (k, l, v, w, ket) => '<button class="kvw-r" data-a="' + (k ? 'hAlur' : 'hKe') + '" data-v="' + (k || 'akun') + '"><span>' + l + (ket ? '<small>' + ket + '</small>' : '') + '</span><b class="num">' + hR(v) + '</b><i style="width:' + (S.mask ? 0 : Math.max(0, v) / M * 100).toFixed(1) + '%;background:' + w + '"></i></button>';
  const A1 = 'var(--brand-primary)', H = 'var(--color-success)', K = 'var(--color-warning)', D = 'var(--color-danger)', kol = (j, L, n) => '<div class="kvw-kol"><div class="kvw-kj">' + j + '</div>' + L.filter(Boolean).join('') + '<div class="kvw-tt"><span>Total</span><b class="num">' + hR(n) + '</b></div></div>';
  const lb = (v) => (v > 0 ? '<div class="kvw-r kvw-lb"><span>Belum jelas<small>lihat catatan di bawah</small></span><b class="num">' + hR(v) + '</b></div>' : '');
  const isi = '<p class="kvw-kal">' + kalimatH(o) + '</p><div class="kvw-2">' +
    kol('Dari mana', [r('', 'Saldo awal', o.awal, A1, t(o.sb)), r('masuk', 'Masuk', o.masuk, H, 'gaji, klaim, lainnya'), o.hKartu ? r('hutang', 'Kartu kredit', o.hKartu, K, 'hutang baru') : '', o.hPribadi ? r('hutang', 'Hutang pribadi', o.hPribadi, K, 'hutang baru') : '', lb(o.ke - o.dari)], Math.max(o.dari, o.ke)) +
    kol('Ke mana', [r('keluar', 'Belanja', o.keluar + o.biaya, D, o.kKartu ? hR(o.kKartu) + ' lewat kartu' : ''), o.bKartu ? r('bayar', 'Bayar tagihan kartu', o.bKartu, K) : '', o.bPribadi ? r('bayar', 'Bayar hutang pribadi', o.bPribadi, K) : '', r('', o.jalan ? 'Saldo sekarang' : 'Saldo akhir', o.akhir, A1, t(o.b)), lb(o.dari - o.ke)], Math.max(o.dari, o.ke)) + '</div>' + alurCatatan(o, hR) +
    (o.adaKartu ? '<div class="kvw-l"><div class="kvw-bb' + (bb < 0 ? ' kurang' : '') + '"><span>Uang bebas<small>saldo − hutang kartu ' + hR(o.hAkhir) + (mk ? '. Klaim kantor ' + hR(mk) + ' belum cair, tidak dihitung' : '') + '</small></span><b class="num">' + hR(bb) + '</b></div></div>' : '');
  return hKartu('Uang ' + esc(MZ.ymLabel(ym)), KV.rentangLabel(ym), isi, hLink('Lihat transaksi', 'hKe', 'transaksi'));
}
function vUbahH(BD) {
  const L = KVH.ubahan(BD, 3), sl = BD.ini - BD.lalu;
  const isi = L.length ? '<div class="kvh-list">' + L.map((k) => '<button class="kvh-r" data-a="hKat" data-v="' + esc(k.kat) + '">' + ico(k.kat) + '<span class="kvh-rt"><b class="ell">' + esc(k.kat) + '</b><small class="t-muted">' + (k.ini ? hR(k.ini) : 'tidak ada') + (BD.adaLalu ? ' · bulan lalu ' + (k.lalu ? hR(k.lalu) : 'tidak ada') : '') + '</small></span>' + (BD.adaLalu ? '<span class="kvh-rj"><b class="num ' + (k.beda > 0 ? 't-err' : 't-ok') + '">' + (k.beda > 0 ? '▲ ' : '▼ ') + hR(Math.abs(k.beda)) + '</b></span>' : '') + '</button>').join('') + '</div>' : '<div class="kvh-ok"><b>=</b><span>Belum ada perubahan pengeluaran.</span></div>';
  return hKartu(BD.adaLalu ? 'Paling berubah' : 'Pengeluaran terbesar', BD.adaLalu ? 'dibanding bulan lalu' + (BD.jalan ? ' di hari yang sama' : '') : '', isi, '<span class="t-muted">Total ' + hR(BD.ini) + (BD.adaLalu && sl ? ', ' + hR(Math.abs(sl)) + (sl > 0 ? ' lebih banyak' : ' lebih sedikit') : '') + (BD.kerja ? ' · di luar biaya kerja ' + hR(BD.kerja) : '') + '</span>' + hLink('Semua kategori', 'hKe', 'anggaran|pos'));
}
/* tagihan + yang perlu dicek, HANYA bulan terpilih; bulan lain cukup satu baris */
function vLakuH(TG, ym) {
  const jalan = ym === KV.ymAng(MZ.hariIni()), NB = KVH.notifBulan(daftarNotif(), ym), N = NB.ini.filter((n) => !n.tagih), lain = NB.lain.length + nPeriksa(), T = TG.ingat.slice(0, 4), C = N.slice(0, 4), sisa = TG.ingat.length - T.length + N.length - C.length, lb = esc(MZ.ymLabel(ym));
  const atr = (o) => 'data-a="' + o.a + '"' + (o.v ? ' data-v="' + esc(o.v) + '"' : '') + (o.a === 'rvBuka' && (o.s || o.k) ? ' data-s="' + (o.s || o.k) + '"' : '') + (o.a === 'rvStatus' && o.k ? ' data-k="' + o.k + '"' : '');
  const tg = (o) => { const w = o.st === 'lewat' ? 't-err' : jalan && o.hari != null && o.hari <= 1 ? 't-warn' : 't-muted'; return '<button class="kvh-r" data-a="hTag" data-v="' + esc(o.k) + '"><span class="kvh-tg' + (o.st === 'lewat' ? ' lewat' : jalan && o.hari != null && o.hari <= 1 ? ' dekat' : '') + '"><b>' + (o.tempo ? esc(MZ.tglLabel(o.tempo).split(' ')[0]) : '—') + '</b><small>' + (o.tempo ? esc(MZ.tglLabel(o.tempo).split(' ')[1]) : '') + '</small></span><span class="kvh-rt"><b class="ell">' + esc(o.nama) + '</b><small class="' + w + '">' + (!jalan ? 'belum tercatat dibayar' : o.kk ? tkKet(o) : hHari(o.hari)) + (o.K.length > 1 ? ' · ' + o.nL + '/' + o.K.length + ' lunas' : '') + '</small></span><span class="kvh-rj"><b class="num">' + hR(o.sisa) + '</b></span></button>'; };
  const ck = (n) => '<button class="kvh-r kvh-cek kvh-' + n.w + '" ' + atr(n) + '>' + (n.logo ? logoAkun(n.logo, 28) : '<span class="kvh-cik">' + (n.w === 'merah' ? '!' : 'ⓘ') + '</span>') + '<span class="kvh-rt"><b class="ell">' + esc(n.judul) + '</b><small class="ell">' + esc([(n.c[0] || {}).teks].concat(n.c.length > 1 ? ['+' + (n.c.length - 1) + ' lagi'] : []).filter(Boolean).join(' · ')) + '</small></span><span class="kvh-go">' + esc(n.aksi) + ' ›</span></button>';
  const isi = (T.length + C.length ? '<div class="kvh-list">' + T.map(tg).join('') + C.map(ck).join('') + '</div>' : '<div class="kvh-ok"><b>✓</b><span>Tidak ada yang perlu dilakukan untuk ' + lb + '.</span></div>') + (sisa > 0 ? '<p class="kvw-k">+ ' + sisa + ' lainnya di ' + lb + '</p>' : '');
  const kaki = (lain ? '<button class="kvg-link kvw-lain" data-a="notifBuka">' + lain + ' hal di luar ' + lb + ' ›</button>' : '') + '<span class="t-muted">' + (TG.n ? 'tagihan ' + TG.nLunas + '/' + TG.n + ' lunas' : '') + '</span>' + hLink('Semua tagihan', 'hKe', 'anggaran|tagihan');
  return hKartu('Perlu dilakukan', lb, isi, kaki);
}
/* rincian dilipat: satu bagian terbuka pada satu waktu */
function vRinciH(BD, SL, PJ, KR, ym) {
  const P = [['kat', 'Kategori', () => vKatH(BD, ym)], ['saldo', 'Saldo per akun', () => vSaldoH(SL)], PJ.ada ? ['pinj', 'Pinjaman', () => vPinjH(PJ, ym)] : null, ['koran', 'Koran', () => vKoranH(KR)]].filter(Boolean), on = P.find((p) => p[0] === S.hBuka);
  return '<section class="kvw-rin"><span class="t-muted">Rincian</span><div class="kvw-tab">' + P.map(([k, l]) => '<button class="btn' + (on && on[0] === k ? ' on' : '') + '" data-a="hLipat" data-v="' + k + '" aria-expanded="' + !!(on && on[0] === k) + '">' + l + ' ' + (on && on[0] === k ? '▴' : '▾') + '</button>').join('') + '</div></section>' + (on ? on[2]() : '');
}

/* ---------- kartu ---------- */
function vKatH(BD, ym) {
  const L = BD.L.slice(0, 8), lain = BD.L.length - L.length, v = (x) => (x ? hRp(x) : '–');
  const isi = L.length ? '<div class="kvz-bd"><div class="kvz-bh"><span>Kategori</span><span>Bulan ini</span><span>Bulan lalu' + (BD.jalan ? '*' : '') + '</span><span>Rata-rata</span></div>' + L.map((k) => '<button class="kvz-br" data-a="hKat" data-v="' + esc(k.kat) + '"><span class="kvz-bk">' + ico(k.kat) + '<b class="ell">' + esc(k.kat) + '</b></span><b class="num">' + v(k.ini) + '</b><span class="num t-muted">' + v(k.lalu) + '</span><span class="num t-muted">' + v(k.rata) + '</span></button>').join('') +
    '<div class="kvz-br kvz-bt"><b>Total</b><b class="num">' + v(BD.ini) + '</b><b class="num">' + v(BD.lalu) + '</b><b class="num">' + v(BD.rata) + '</b></div></div><p class="sm t-muted kvz-bn">' + [BD.jalan ? '* sampai hari yang sama' : '', BD.n ? 'rata-rata ' + BD.n + ' bulan sebelumnya, sebulan penuh' : '', BD.luar ? 'kendaraan, rumah, dan investasi ' + hRp(BD.luar) + ' tidak ikut' : '', BD.kerja ? 'biaya kerja ' + hRp(BD.kerja) + ' tidak ikut' : ''].filter(Boolean).join(' · ') + '</p>' : '<div class="empty">Belum ada pengeluaran di ' + esc(MZ.ymLabel(ym)) + '.</div>';
  return hKartu('Dibanding bulan lalu', '', isi, (lain > 0 ? '<span class="t-muted">+ ' + lain + ' kategori lain</span>' : '') + hLink('Semua kategori', 'hKe', 'anggaran|pos'));
}
function vSaldoH(SL) {
  const row = (a) => '<button class="kvh-r" data-a="akunForm" data-v="' + esc(a.nama) + '">' + logoAkun(a.nama, 28) + '<span class="kvh-rt"><b class="ell">' + esc(a.nama) + '</b><small class="t-muted">' + esc(a.ket) + '</small></span><span class="kvh-rj"><b class="num' + (a.v < 0 ? ' t-err' : '') + '">' + (a.v == null ? '—' : (a.kartu && a.v < 0 ? '' : '') + hRp(a.kartu ? Math.abs(a.v) : a.v)) + '</b>' + (a.kartu ? '<small class="' + (a.v < 0 ? 't-err' : 't-ok') + '">' + (a.jalan && a.v < 0 ? 'sisa ' + hRp(a.hut) + ' sesudah dibayar' : a.v < 0 ? 'hutang' : a.v > 0 ? 'lebih bayar' : 'lunas') + '</small>' : a.sem ? '<small class="t-warn">≈ sementara</small>' : '') + '</span></button>';
  const isi = '<div class="kvh-list">' + SL.L.map(row).join('') + (SL.K.length ? '<div class="kvh-sep">Kartu kredit · terpisah dari saldo</div>' + SL.K.map(row).join('') : '') + '</div>';
  return hKartu('Saldo akun', 'per ' + esc(MZ.tglLabel(SL.per)), SL.L.length || SL.K.length ? isi : '<div class="empty">Belum ada akun.</div>', '<span><b class="num">' + hRp(SL.tot) + '</b> <span class="t-muted">bank, tunai &amp; dompet digital' + (SL.min ? ' · bisa dipakai ' + hRp(SL.tot - SL.min) : '') + '</span></span>' + hLink('Akun', 'hKe', 'akun'));
}
/* ---------- kartu kredit: hutang bertambah atau berkurang (Akun & Anggaran › Tagihan; logika kvu.js) ---------- */
const tkKet = (o) => [o.tempo ? (o.st === 'lunas' ? 'lunas' : hHari(MZ.hariSelisih(MZ.hariIni(), o.tempo))) : 'jatuh tempo belum diketahui', o.st !== 'lunas' && o.min ? (o.bayar >= o.min ? 'minimum terpenuhi' : 'minimum ' + hR(o.min)) : ''].filter(Boolean).join(' · ');
function vKartuU() {
  const D = S.D, ym = yaAktif(), m = S.bln ? ym : MZ.ymOfTgl(MZ.hariIni()), L = KVU.ringkas(D, X.saldo, X.bulan, m); if (!L.length) return '';
  const T = Object.fromEntries(KVU.tagihan(D, MZ.hariIni()).map((t) => [t.kk, t])), sel = (lab, v, t, c) => '<span class="kvu-s"><small>' + lab + '</small><b class="num' + (c ? ' ' + c : '') + '">' + (v ? (t || '') + rp(Math.abs(v)) : '–') + '</b></span>';
  const arah = (o) => o.beda > 0 ? badge('▲', 'Hutang naik ' + rp(o.beda), 'merah', '', '', 0) : o.beda < 0 ? badge('▼', 'Hutang turun ' + rp(-o.beda), 'hijau', '', '', 0) : badge('=', 'Hutang tetap', 'abu', '', '', 0);
  return '<section class="card kvu"><div class="ch kv-ch"><b>Hutang kartu kredit</b><span class="t-muted">belanja kartu sudah jadi pengeluaran saat belanja · membayar tagihan hanya mengurangi hutang</span></div>' + L.map((o) => { const t = T[o.akun], lb = o.akhir < 0;
    return '<div class="kvu-k"><div class="kvu-h">' + logoAkun(o.akun, 32) + '<span class="kvu-n"><b>' + esc(o.akun) + '</b><small class="t-muted">' + (D.koranAkun[o.akun] ? 'koran ' : '') + esc(MZ.ymLabel(o.ym)) + (o.naik > 1 ? ' · <span class="t-err">naik ' + o.naik + ' bulan berturut-turut</span>' : '') + '</small></span>' + arah(o) + '</div>' +
      '<div class="kvu-r">' + sel('Hutang awal', Math.max(0, o.awal)) + sel('Dipakai', o.pakai, '+ ') + sel('Bunga & biaya', o.biaya, '+ ', o.biaya ? 't-warn' : '') + sel('Dibayar', o.bayar, '− ', 'kv4-plus') + (o.kembali || o.awal < 0 ? sel('Pengembalian', o.kembali + Math.max(0, -o.awal), '− ') : '') + (o.lain ? sel('Penyesuaian', o.lain, o.lain > 0 ? '+ ' : '− ') : '') + sel(lb ? 'Lebih bayar' : 'Hutang akhir', o.akhir, '', !lb && o.akhir ? 't-err' : 'kv4-plus') + '</div>' +
      (t || o.jalan ? '<div class="kvu-t">' + (t ? pilA(t.st, 0) + '<span>Tagihan ' + esc(MZ.ymLabel(t.rekon, 1)) + ' <b class="num">' + rp(t.total) + '</b>' + (t.bayar && t.sisa ? ', sisa <b class="num">' + rp(t.sisa) + '</b>' : '') + (t.st === 'lunas' ? '' : t.tempo ? ' · jatuh tempo <b>' + esc(MZ.tglLabel(t.tempo)) + '</b>' : ' · jatuh tempo belum diketahui: unggah ulang PDF korannya di Impor') + (t.st !== 'lunas' && t.min ? ' · minimum ' + rp(t.min) : '') + (t.tunda ? ' · koran ' + esc(t.tunda) + ' belum sampai tanggal itu' : '') + '</span>' : '') + (o.jalan ? '<span class="t-muted">' + rp(o.jalan) + ' sudah dibayar dari bank, menunggu koran kartu</span>' : '') + '</div>' : '') + '</div>'; }).join('') + '</section>';
}
function vPinjH(PJ, ym) {
  if (!PJ.ada) return '';
  const sk = (lab, v, w) => '<span class="kvh-sk"><small>' + lab + '</small><b class="num ' + (w || '') + '">' + v + '</b></span>';
  const top = '<div class="kvh-sks">' + sk('Sisa hutang', hRp(PJ.sisaHut), PJ.sisaHut ? 't-warn' : '') + sk('Dibayar ' + esc(MZ.ymLabel(ym, 1).split(' ')[0]), hRp(PJ.bayar)) + sk('Ditalangi ' + esc(MZ.ymLabel(ym, 1).split(' ')[0]), PJ.nTalangan ? hRp(PJ.talangan) : '–') + (PJ.nPiut || PJ.kembali ? sk('Piutang beredar', hRp(PJ.sisaPiut)) : '') + '</div>';
  const L = PJ.L.slice(0, 4), bl = (r) => [r.bln.cair ? (r.hut ? '+' : '−') + hRp(r.bln.cair) : '', r.bln.bayar ? (r.hut ? '−' : '+') + hRp(r.bln.bayar) : ''].filter(Boolean).join(' ');
  const isi = top + (L.length ? '<div class="kvh-list">' + L.map((r) => '<button class="kvh-r" data-a="lPjUbah" data-v="' + esc(r.id) + '"><span class="kvh-cik kvh-pj">' + (r.hut ? '⇆' : '↗') + '</span><span class="kvh-rt"><b class="ell">' + esc(r.nama) + '</b><small class="t-muted">' + (r.hut ? 'hutang' : 'piutang') + (bl(r) ? ' · bulan ini ' + bl(r) : '') + (r.lunas ? ' · lunas ±' + esc(MZ.ymLabel(r.lunas, 1)) : '') + '</small></span><span class="kvh-rj"><b class="num">' + hRp(r.sisa) + '</b><small class="t-muted">sisa</small></span></button>').join('') + '</div>' : '<div class="kvh-ok"><b>✓</b><span>Tidak ada pinjaman aktif.</span></div>');
  return hKartu('Pinjaman', (KV.rentang(ym)[1] < MZ.hariIni() ? 'per ' + esc(MZ.tglLabel(KV.rentang(ym)[1])) + ' · ' : '') + 'tidak masuk anggaran', isi, (PJ.L.length > L.length ? '<span class="t-muted">+ ' + (PJ.L.length - L.length) + ' lainnya</span>' : '') + hLink('Pinjaman', 'hKe', 'pinjaman'));
}
function vKoranH(KR) {
  if (!KR.length) return hKartu('Koran per akun', '', '<div class="empty">Belum ada koran. Impor di laptop/iPad lewat menu Impor.</div>', '');
  const urut = ['koran', 'pindah', 'kat', 'tunggu', 'siap', 'kunci'];
  const isi = '<div class="kvh-list">' + KR.map((o) => {
    const R = statusKoran(o.akun), k = urut.find((z) => R[z] && z !== 'kunci' && z !== 'siap') || '', bk = o.buka.map((m) => MZ.ymLabel(m, 1).split(' ')[0]);
    const pl = k ? pillStatus(o.akun, k, R[k], 0) : o.buka.length ? badge('◎', 'Siap dikunci', 'biru', 'data-a="lKoranBuka" data-v="' + esc(o.akun) + '"', 'Buka koran ' + o.akun + ' untuk mengunci bulan', 0) : badge(IK.kunci, 'Dikunci', 'hijau', '', '', 0);
    return '<div class="kvh-r kvh-kor"><button class="kvh-kb" data-a="lKoranBuka" data-v="' + esc(o.akun) + '" title="Lihat koran ' + esc(o.akun) + '">' + logoAkun(o.akun, 28) + '<span class="kvh-rt"><b class="ell">' + esc(o.akun) + '</b><small class="' + (o.telat ? 't-warn' : 't-muted') + '">' + (o.sampai ? 'sampai ' + tglPendek(o.sampai) + (o.telat ? ' · ' + o.hariLalu + ' hari lalu' : '') : 'koran tanpa tanggal') + (bk.length ? ' · belum dikunci: ' + esc(bk.length > 3 ? bk.slice(0, 2).join(', ') + ' +' + (bk.length - 2) : bk.join(', ')) : '') + '</small></span></button>' + pl + '</div>';
  }).join('') + '</div>';
  const nT = KR.filter((o) => o.telat).length, nB = KR.reduce((s, o) => s + o.buka.length, 0);
  return hKartu('Koran per akun', ['keadaan hari ini', nT ? '<span class="t-warn">' + nT + ' perlu koran baru</span>' : '', nB ? nB + ' bulan belum dikunci' : 'semua dikunci'].filter(Boolean).join(' · '), isi, hLink('Akun & koran', 'hKe', 'akun'));
}

/* cukup sampai akhir bulan anggaran? — kartu sendiri selebar dua kolom */
function vCukupH(CK, ym) {
  const akhir = KV.rentang(ym)[1], h = KVH.hari(ym, MZ.hariIni()), baris = (lab, ket, v, tanda, cls) => '<div class="kvh-ck' + (cls ? ' ' + cls : '') + '"><span><b>' + lab + '</b><small class="t-muted">' + ket + '</small></span><b class="num">' + (tanda || '') + hR(Math.abs(v)) + '</b></div>';
  const isi = '<div class="kvh-cks">' + baris('Uang yang bisa dipakai', 'saldo dikurangi saldo minimum', CK.kas) +
    (CK.kartu ? baris('Hutang kartu kredit', 'sudah dibelanjakan, belum dibayar dari bank', CK.kartu, '− ', 'kvh-min') : '') +
    baris('Masih akan keluar', 'sisa anggaran per kategori, termasuk tagihan yang belum dibayar', CK.sisaKat, '− ', 'kvh-min') +
    (CK.cic ? baris('Cicilan pinjaman', 'jatuh tempo bulan ini, belum dibayar', CK.cic, '− ', 'kvh-min') : '') +
    (CK.tunggu ? baris('Pemasukan yang masih ditunggu', 'target pemasukan bulan ini yang belum masuk', CK.tunggu, '+ ', 'kvh-plus') : '') +
    '<div class="kvh-ck kvh-ckt ' + (CK.cukup ? 'ok' : 'kurang') + '"><span><b>' + (CK.cukup ? 'Cukup — lebih' : 'Kurang') + '</b><small>' + (CK.cukup ? 'setelah semua kewajiban & rencana belanja sampai ' + esc(MZ.tglLabel(akhir)) : 'perlu ditutup sebelum ' + esc(MZ.tglLabel(akhir)) + ' — kurangi belanja atau geser tagihan') + '</small></span><b class="num">' + hR(Math.abs(CK.sisa)) + '</b></div></div>';
  return hKartu(CK.cukup ? 'Cukup sampai ' + esc(MZ.tglLabel(akhir).replace(/ \d{4}$/, '')) + '?' : 'Belum cukup sampai ' + esc(MZ.tglLabel(akhir).replace(/ \d{4}$/, '')), (h ? h.lagi + ' hari lagi · ' : '') + 'kartu kredit dihitung sebagai hutang, bukan uang aman', isi, '', 'kvh-lebar');
}
/* saldo bank & kas + kartu kredit per tanggal: hari ini, atau hari terakhir bulan anggaran yang dipilih */
function saldoH(ym) {
  const D = S.D, per = MZ.hariIni() < KV.rentang(ym)[1] ? MZ.hariIni() : KV.rentang(ym)[1];
  const L = KVW.dompet(D).filter((a) => X.saldo[a.nama]).sort((x, y) => x.urutan - y.urutan);
  const K = D.akun.filter((a) => a.aktif !== false && a.jenis === 'kartu' && X.saldo[a.nama]).sort((x, y) => x.urutan - y.urutan);
  const isi = (a, kartu) => { const v = KVW.saldoTgl(D, X.saldo, a.nama, per), sd = X.saldo[a.nama] || {}; return { nama: a.nama, v, kartu, sem: !!(sd.adj && sd.adj.v && sd.adj.tgl <= per), ket: kartu ? (a.limit ? 'limit ' + hRp(a.limit) : 'kartu kredit') : a.saldoMin > 0 ? 'min ' + hRp(a.saldoMin) : a.tipe || 'bank' }; };
  const KK = K.map((a) => { const o = isi(a, true); return Object.assign(o, { jalan: KVU.jalanL(D, a.nama).filter((t) => t.tgl <= per).reduce((x, t) => x + t.bersih, 0), hut: KVW.hutangTgl(D, X.saldo, a.nama, per) }); });
  const LL = L.map((a) => isi(a, false)), tot = LL.reduce((s, a) => s + (a.v || 0), 0), min = L.reduce((s, a) => s + (a.saldoMin > 0 ? a.saldoMin : 0), 0);
  return { L: LL, K: KK, hut: KK.reduce((s, a) => s + a.hut, 0), tot, min, n: L.length, per };
}

function vBeranda() {
  const D = S.D, ym = hYm(), kini = MZ.hariIni(), hp = diHP2();
  const AG = KVH.anggaran(D, X.real, ym, kini), TG = KVH.tagihan(D, X.real, ym, kini), SL = saldoH(ym), CK = KVH.cukup(D, X.real, ym, SL.tot - SL.min, SL.hut, AG, TG), PJ = KVH.pinjaman(D, ym, kini), KR = KVH.koran(D, X.docs, kini);
  const sapa = '<section class="kvh-sapa"><div><h1>' + hSapa() + '</h1><span class="t-muted">' + esc(MZ.tglLabel(kini)) + ' · bulan anggaran <b>' + esc(MZ.ymLabel(ym)) + '</b> <span class="kvi-rtg">' + KV.rentangLabel(ym) + '</span></span></div>' + vCepatH() + '</section>';
  const BD = KVH.banding(D, X.real, ym, kini), AL = KVW.alur(D, X.saldo, [ym], kini);
  // semua kartu ikut bulan terpilih; "Cukup sampai" hanya untuk bulan berjalan
  return sapa + '<div class="kvh-grid kvw-g">' + vAlurH(AL, SL, ym) + '<div class="kvh-kol">' + vUbahH(BD) + vLakuH(TG, ym) + '</div>' + (ym === KV.ymAng(kini) ? vCukupH(CK, ym) : '') + '</div>' + vRinciH(BD, SL, PJ, KR, ym);
}

/* ---------- aksi ---------- */
Object.assign(A, { hLipat(el) { S.hBuka = S.hBuka === el.dataset.v ? '' : el.dataset.v; }, hAlur(el) { keTrx({ alur: el.dataset.v }); }, hBantu() { S.hBantu = !S.hBantu; }, hContoh(el) { hG().q = el.dataset.v; S.hBantu = false; } });
Object.assign(A, {
  hKe(el) { const [v, tab] = String(el.dataset.v || '').split('|'), k = el.dataset.k || tab; if (v === 'anggaran') { Object.assign(aG(), { tab: k || 'pos', q: '', tagF: k === 'tagihan' && el.closest('.kvh-kpis') ? 'belum' : '', posF: '' }); } ke(v); },
  hTag(el) { if (/^cic:/.test(el.dataset.v)) return A.lPjUbah({ dataset: { v: el.dataset.v.split(':')[1] } });
    if (/^kk:/.test(el.dataset.v)) return ke('akun');
    return A.hTag0(el); },
  hTag0(el) { const g = aG(); Object.assign(g, { tab: 'tagihan', q: '', tagF: '' }); g.buka['t:' + el.dataset.v] = true; ke('anggaran'); },
  hKat(el) { const ym = hYm(), k = el.dataset.v, L = S.D.trx.filter((t) => { const a = S.D.angBy[t.angId]; return a && t.bln === ym && !t.pindah && a.pos === 'Keluar' && a.kat === k && !['diluar', 'tahunan'].includes(MZ.jenisAng(a)); });
    bukaIntip(el, k, MZ.ymLabel(ym), L, { ym, f: { jenis: 'Keluar', kat: [k] }, ubah: { a: 'aPosForm', v: k, lab: 'Ubah anggaran' } }); },
  hCepat() {
    const i = document.querySelector('[data-i="hCepat"]'), q = String(i ? i.value : hG().q).trim(); hG().q = '';
    cMulai(); if (!q) return; const C = S.catat, o = KVT.cepat(S.D, q, C.akun); Object.assign(C, o, { q, jml: o.jml || C.jml, ket: o.ket || '', biaya: 0 });
    if (!o.jml) pesan('Jumlahnya belum terbaca — isi di laci.', true); else if (o.pos !== 'Pindah' && !o.angId) pesan('Kategorinya belum dikenali — pilih di laci.');
  }
});
KOTAK_CARI.add('hCepat');
function inputH(el) { hG().q = el.value; clearTimeout(hG.t); hG.t = setTimeout(render, diHP2() ? 280 : 160); return true; }   // dipanggil PENGATUR (ui.js)
