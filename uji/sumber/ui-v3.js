/* ===== Maalmizaniy · UJI Konversi-B v3/v4 — menu Akun & Impor =====
   Header: tombol periode (tahun ‹ › + 12 bulan) · ikon: sinkron, lonceng (cek uji + perlu tindakan), gelap/terang, samarkan, kunci.
   Sub-bilah: ‹ Kembali · [Akun | Impor] · (cari + "+ Akun" sejajar di halaman Akun).
   Akun: tabel seperti "Akun & saldo" v8.6, dikelompokkan per tipe; kolom "Lihat koran" → laci Jan–Des → konfirmasi → halaman review.
   Impor: unggah + periksa koran → halaman review.
   Review (v4): baris koran dikelompokkan per merchant (kelompok dibekukan saat dibuka) lalu tanggal; baris kelompok berisi kategori + merchant
   yang mengisi semua barisnya (+ jadikan aturan · kata kunci); Jumlah ± merah/hijau; merchant bisa dicari dari sheet Merchant;
   pecah terbuka di bawah baris; Simpan (baris baru) / Update (baris yang sudah bertransaksi). */

const lebarLayar = () => document.documentElement.clientWidth || window.innerWidth;
const diHP2 = () => lebarLayar() < 700;
const SVG = (d, w) => '<svg class="kv3-ik" width="' + (w || 18) + '" height="' + (w || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
const IK3 = {
  lonceng: SVG('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>'),
  bulan: SVG('<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>'), matahari: SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  mata: SVG('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>'), mataTutup: SVG('<path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.2 3.2M6.6 6.6C3.9 8.4 2 12 2 12s3.5 8 10 8c1.9 0 3.6-.6 5-1.5M2 2l20 20M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  gembok: SVG('<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'), sinkron: SVG('<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5"/>'),
  kembali: SVG('<path d="M15 18l-6-6 6-6"/>', 16), kalender: SVG('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', 16)
};

/* ---------- periode (header) ---------- */
function yaAktif() { const T = tahunAktif(); if (S.bln) return T.thn + S.bln; const ada = X.bulan.filter((m) => m.slice(0, 4) === T.thn); return ada.length ? ada[ada.length - 1] : T.thn + '12'; }
function periodeY() { const ya = yaAktif(); return S.bln ? [ya] : BULAN.map((_, i) => ya.slice(0, 4) + String(i + 1).padStart(2, '0')).filter((m) => m <= ya); }

/* ---------- langkah per akun-bulan (status di laci koran & tabel akun) ---------- */
function langkah(d, akun, ym) {
  if (!d || !d.id) return null;
  const st = (X.stTrx || {})[d.id] || {}, isu = (X.isu[akun + '|' + ym] || {}).isu || 0;
  if (d.status === 'dikunci') return st.belum ? { k: 'kat', n: st.belum } : { k: 'kunci' };
  if (!['lengkap', 'dikunci'].includes(d.status)) return { k: 'koran', teks: ST_KORAN[d.status][1] };
  if (st.belum) return { k: 'kat', n: st.belum };
  if (isu) return { k: 'pindah', n: isu };
  return { k: 'siap' };
}
const LANGKAH = { koran: ['!', '', 'merah'], kat: ['✎', 'Kategorikan', 'kuning'], pindah: ['⇄', 'Pindah', 'merah'], siap: ['◎', 'Siap dikunci', 'biru'], kunci: [null, 'Dikunci', 'hijau'] };
function pillLangkah(L, a, w) {
  if (!L) return '<span class="kv2-kosong">—</span>';
  const c = LANGKAH[L.k], teks = L.k === 'koran' ? L.teks : L.k === 'kat' ? 'Kategorikan ' + L.n : L.k === 'pindah' ? 'Pindah ' + L.n + ' isu' : c[1];
  return badge(L.k === 'kunci' ? IK.kunci : c[0], teks, c[2], a || '', '', w === undefined ? 1 : w);
}

/* ---------- notifikasi (lonceng): perlu tindakan + cek uji ---------- */
function daftarNotif() {
  const N = [], P = KVB.pisah(S.D);
  if (P.lama.length) N.push({ w: 'merah', t: P.lama.length + ' transaksi lama di periode koran' });
  X.docs.forEach((d) => { const L = langkah(d, d.akun, d.rekon); if (L && (L.k === 'kat' || L.k === 'koran' || L.k === 'pindah')) N.push({ w: L.k === 'kat' ? 'kuning' : 'merah', t: d.akun + ' · ' + MZ.ymLabel(d.rekon, 1), s: L.k === 'kat' ? L.n + ' belum dikategorikan' : L.k === 'pindah' ? L.n + ' pindah isu' : 'Koran ' + L.teks.toLowerCase(), doc: d.id }); });
  return N;
}
function vNotif() {
  const C = KVB.cek(S.D), lolos = C.every((c) => c.ok), N = daftarNotif().filter((n) => n.doc), hp = diHP2();
  const docOf = (e) => e.doc || (X.docs.find((d) => d.akun === e.akun && e.tgl && d.rekon === MZ.ymOfTgl(e.tgl)) || {}).id || '';
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="notifTutup"></div><aside class="drawer kv-laci kv3-notif' + S.drAnim + '" role="dialog" aria-label="Notifikasi"><div class="dr-h kv2-lh">' + (hp ? '<button class="ib" data-a="notifTutup" aria-label="Kembali">‹</button>' : '') + '<div style="flex:1;min-width:0"><b class="kv-judul">Notifikasi</b><div class="t-muted">perlu tindakan &amp; cek lolos uji Konversi-B</div></div>' + (lolos ? badge('✓', 'Uji lolos', 'hijau') : badge('!', C.filter((c) => !c.ok).length + ' syarat belum', 'merah')) + (hp ? '' : '<button class="ib" data-a="notifTutup" aria-label="Tutup">✕</button>') + '</div><div class="dr-s kv2-ls">' + vLama() +
    (N.length ? '<h3 class="kv3-h3">Perlu tindakan · ' + N.length + '</h3>' + N.map((n) => '<button class="kv3-nrow" data-a="rvKonfirm" data-v="' + esc(n.doc) + '">' + badge(n.w === 'kuning' ? '✎' : '!', n.s, n.w, '', '', 1) + '<b class="ell">' + esc(n.t) + '</b><span class="t-muted">review ›</span></button>').join('') : '') +
    '<h3 class="kv3-h3">Cek lolos uji</h3>' +
    C.map((c) => { const op = S.cekBuka === c.id && !c.ok;
      return '<div class="kv2-cekrow"><div>' + (c.ok ? badge('✓', 'Lolos', 'hijau', '', '', 1) : badge('!', c.n + ' masalah', c.id === 'lengkap' ? 'kuning' : 'merah', '', '', 1)) + '</div><div><b>' + esc(c.judul) + '</b><div class="t-muted">' + c.total + ' diperiksa' + (c.info ? ' · ' + esc(c.info) : '') + '</div></div>' + (c.ok ? '' : '<button class="btn" data-a="cekBuka" data-v="' + c.id + '">' + (op ? 'Tutup' : 'Lihat') + '</button>') + '</div>' +
        (op ? '<table class="tb kv2-tb kv2-cekisi"><colgroup><col style="width:130px"><col><col class="kv2-colnum"><col style="width:28px"></colgroup><tbody>' + c.contoh.map((e) => { const id = docOf(e); return '<tr' + (id ? ' class="click" data-a="rvKonfirm" data-v="' + esc(id) + '"' : '') + '><td><b>' + esc(e.akun) + '</b><div class="t-muted">' + (e.tgl ? esc(MZ.tglLabel(e.tgl)) : esc(e.cb)) + '</div></td><td class="kv-cb"><span>' + esc(e.tgl ? e.cb : '') + '</span><div class="t-err" style="font-size:var(--fs-small)">' + esc(e.teks) + '</div></td><td class="r num">' + rp(e.jml) + '</td><td class="r">' + (id ? '›' : '') + '</td></tr>'; }).join('') + '</tbody></table>' + (c.n > c.contoh.length ? '<div class="t-muted" style="padding:6px 0 12px">… dan ' + (c.n - c.contoh.length) + ' lainnya</div>' : '') : ''); }).join('') +
    vDiagMerchant() + (S.statB ? vStatSesi() : '') + '</div></aside>';
}
function vDiagMerchant() {
  const g = KVB.diagMerchant(S.D); if (!g.total) return '<div class="kv2-cekrow"><div>' + badge('ⓘ', 'Merchant kosong', 'kuning', '', '', 1) + '</div><div><b>Sheet Merchant UJI kosong</b><div class="t-muted">Tanpa riwayat, kategori otomatis datang dari kata kunci/nama merchant. Salin sheet Merchant asli ke UJI.</div></div></div>';
  const isu = g.hilang + g.bentrok;
  return '<div class="kv2-cekrow"><div>' + badge('ⓘ', isu ? isu + ' perlu dirapikan' : 'Merchant ' + g.total, isu ? 'kuning' : 'abu', '', '', 1) + '</div><div><b>Sheet Merchant (bahan kategori tanpa riwayat)</b><div class="t-muted">' + g.total + ' merchant · ' + g.tanpaKata + ' tanpa kata kunci (namanya dipakai bila subjeknya satu) · ' + g.hilang + ' subjeknya tidak ada di Anggaran UJI · ' + g.bentrok + ' kata kunci bentrok' + (g.contohHilang.length ? '<br>Contoh subjek hilang: ' + esc(g.contohHilang.join(', ')) : '') + '</div></div></div>';
}

/* ---------- header & sub-bilah ---------- */
function vBar() {
  const hp = diHP2(), T = tahunAktif(), nN = S.D ? daftarNotif().length + KVB.cek(S.D).filter((c) => !c.ok && c.id !== 'lengkap' && c.id !== 'lama').length : 0;
  const per = '<span class="kv4-perw"><button class="kv4-perb" data-a="perBuka" aria-haspopup="dialog" aria-expanded="' + !!S.perPop + '" title="Pilih tahun & bulan">' + IK3.kalender + '<span>' + esc(S.bln ? MZ.ymLabel(T.thn + S.bln) : 'Semua bulan ' + T.thn) + '</span><span aria-hidden="true" class="t-muted">⌄</span></button>' + (S.perPop ? vPerPop(T) : '') + '</span>';
  const sink = ANTRI.jalan ? '<span class="ib kv3-ib kv3-putar" title="Mengirim ' + ANTRI.L.length + '…">' + IK3.sinkron + '</span>' : ANTRI.L.length ? '<button class="btn" data-a="' + (S.perluMasuk ? 'masuk' : 'antriCoba') + '" style="color:var(--color-danger)">' + ANTRI.L.length + ' belum terkirim · ' + (S.perluMasuk ? 'masuk' : 'coba lagi') + '</button>' : '<button class="ib kv3-ib" data-a="sinkron" title="Sinkron — baca ulang spreadsheet UJI" aria-label="Sinkron">' + IK3.sinkron + '</button>';
  const gelap = document.documentElement.classList.contains('dark');
  const ikon = sink + '<button class="ib kv3-ib kv3-bell" data-a="notifBuka" title="Notifikasi" aria-label="Notifikasi' + (nN ? ' · ' + nN : '') + '">' + IK3.lonceng + (nN ? '<i>' + (nN > 99 ? '99+' : nN) + '</i>' : '') + '</button>' +
    '<button class="ib kv3-ib" data-a="tema" title="' + (gelap ? 'Tema terang' : 'Tema gelap') + '" aria-label="Ganti tema">' + (gelap ? IK3.matahari : IK3.bulan) + '</button>' +
    '<button class="ib kv3-ib" data-a="mask" title="' + (S.mask ? 'Tampilkan nominal' : 'Samarkan nominal') + '" aria-label="Samarkan">' + (S.mask ? IK3.mataTutup : IK3.mata) + '</button>' +
    '<button class="ib kv3-ib" data-a="kunci" title="Kunci aplikasi" aria-label="Kunci aplikasi">' + IK3.gembok + '</button>';
  return '<header class="kv-hdr"><div class="kv-hrow"><div class="kv-brand"><b>Maalmizaniy</b>' + (hp ? ' <span class="pill p-kuning">UJI</span>' : UJI + '<div class="kv-sub">' + esc((S.meta && S.meta.title) || '') + ' · ' + esc(BUILD) + '</div>') + '</div>' + (hp ? '' : per) + '<span class="kv-kanan kv3-ikon">' + ikon + '</span></div>' + (hp ? '<div class="kv3-perhp">' + per + '</div>' : '') + '</header>' + vSubbar();
}
/* pilihan periode: tombol seperti tombol ikon, membuka kotak tahun ‹ › + 12 bulan */
function vPerPop(T) {
  const i = T.list.indexOf(T.thn), ada = new Set(X.docs.map((d) => d.rekon));
  return '<div class="kv4-perpop" role="dialog" aria-label="Periode"><div class="kv4-perth"><button class="ib" data-a="perThn" data-v="-1"' + (i > 0 ? '' : ' disabled') + ' aria-label="Tahun sebelumnya">‹</button><b>' + esc(T.thn) + '</b><button class="ib" data-a="perThn" data-v="1"' + (i < T.list.length - 1 ? '' : ' disabled') + ' aria-label="Tahun berikutnya">›</button></div>' +
    '<div class="kv4-pergrid">' + BULAN.map((b, j) => { const v = String(j + 1).padStart(2, '0'); return '<button class="' + (S.bln === v ? 'on' : '') + (ada.has(T.thn + v) ? ' ada' : '') + '" data-a="perBln" data-v="' + v + '">' + esc(MZ.ymLabel(T.thn + v, 1).split(' ')[0]) + '</button>'; }).join('') + '</div>' +
    '<button class="kv4-persemua' + (!S.bln ? ' on' : '') + '" data-a="perBln" data-v="">Semua bulan ' + esc(T.thn) + '</button><div class="sm t-muted">• = ada koran</div></div>';
}
function vSubbar() {
  const hp = diHP2(), aktifCari = S.view === 'akun' && S.f.cari;
  let isi = '<button class="btn kv3-kembali" data-a="kembali"' + ((S.hist || []).length ? '' : ' disabled') + ' aria-label="Kembali">' + IK3.kembali + (hp ? '' : ' Kembali') + '</button>' +
    '<span class="kv-seg kv3-menu"><button class="' + (S.view === 'akun' ? 'on' : '') + '" data-a="ke" data-v="akun">Akun</button>' + (hp ? '' : '<button class="' + (S.view !== 'akun' ? 'on' : '') + '" data-a="ke" data-v="impor">Impor' + (S.imp && S.imp.docs.length ? ' · ' + S.imp.docs.length : '') + '</button>') + '</span>';
  if (S.view === 'akun' && !hp) isi += '<span class="kv3-kanan"><label class="kv-cari">⌕<input type="search" data-i="fcari" value="' + esc(S.f.cari) + '" placeholder="Cari akun…" aria-label="Cari akun"></label>' + (aktifCari ? '<button class="btn" data-a="fReset">Reset</button>' : '') + '<button class="btn pri" data-a="akunForm">+ Akun</button></span>';
  if (S.view === 'review' && S.trx && !hp) isi += '<span class="kv3-kanan t-muted">Review koran · ' + esc(S.trx.ids.length > 1 ? S.trx.ids.length + ' koran' : (X.docs.find((d) => d.id === S.trx.doc) || {}).akun + ' ' + MZ.ymLabel((X.docs.find((d) => d.id === S.trx.doc) || {}).rekon || '', 1)) + '</span>';
  return '<div class="kv-filter' + (aktifCari ? ' aktif' : '') + '"><div class="kv-frow">' + isi + '</div></div>';
}

/* ---------- navigasi (riwayat untuk tombol Kembali) ---------- */
function ke(view, ekstra) {
  (S.hist = S.hist || []).push({ view: S.view, lKoran: S.lKoran, rv: S.trx && S.view === 'review' ? { ids: S.trx.ids, doc: S.trx.doc } : null });
  if (S.hist.length > 20) S.hist.shift();
  S.view = view; S.anim.view = true; Object.assign(S, { lKoran: null, form: null, akunTrx: null, notif: false, pk: null, dokLagi: false, perPop: false }, ekstra || {});
}
function adaPerubahanRv() { const I = S.trx; return !!I && S.view === 'review' && I.L.some((x) => x.ada ? tandaK(I.K[x.n]) !== tandaK(I.K0[x.n]) : putus(I, x) && (I.U[x.n] || {}).tier === 'ragu'); }

/* ---------- halaman Akun: seperti "Akun & saldo" v8.6 ---------- */
const JNS_GRUP = [['bank', 'Bank'], ['kartu', 'Kartu kredit'], ['tampungan', 'Tampungan'], ['aset', 'Aset']];
const sparkline = (v) => { if (S.mask || v.length < 2) return ''; const mn = Math.min(...v), mx = Math.max(...v), w = 64, hh = 20, d = mx - mn || 1; return '<svg class="spark" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '"><polyline fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" points="' + v.map((x, i) => (i * w / (v.length - 1)).toFixed(1) + ',' + (hh - 2 - (x - mn) / d * (hh - 4)).toFixed(1)).join(' ') + '"/></svg>'; };
function vAkun() {
  if (diHP2()) return vAkunHP();
  const D = S.D, ya = yaAktif(), Y = periodeY(), q = S.f.cari.trim().toLowerCase(), lbl = MZ.ymLabel(ya, 1), ms6 = [5, 4, 3, 2, 1, 0].map((n) => MZ.ymAdd(ya, -n)).filter((m) => X.bulan.includes(m)), sp = lebarLayar() < 1180;
  const ar = {}; D.akun.forEach((a) => (ar[a.nama] = { masuk: 0, keluar: 0, pindah: 0, n: 0, akhir: '' }));
  D.trx.forEach((t) => { const o = ar[t.akun]; if (!o) return; if (!o.akhir || t.tgl > o.akhir) o.akhir = t.tgl; if (!Y.includes(t.rekon)) return; o.n++;
    if (t.pindah) o.pindah += (t.pos === 'Masuk' ? 1 : -1) * t.jml; else if (t.pos === 'Masuk') o.masuk += t.jml; else o.keluar += t.jml; });
  const per = (a, m) => ((X.saldo[a.nama] || {}).per || {})[m];
  const kol = sp ? 6 : 11, sisa = sp ? 3 : 5;   // kolom setelah "Bisa dipakai"
  let h = '<section class="card"><div class="ch kv-ch"><b>Akun &amp; saldo</b><span class="t-muted">' + D.akun.length + ' akun · ' + (S.bln ? esc(MZ.ymLabel(ya)) : 'semua bulan ' + ya.slice(0, 4)) + ' · saldo per akhir ' + esc(MZ.ymLabel(ya)) + ' · klik baris untuk mengubah akun</span></div><div class="tbsc"><table class="tb kv3-akt"><colgroup><col class="kv3-cakun">' + (sp ? '' : '<col style="width:110px"><col style="width:110px"><col style="width:110px">') + '<col style="width:130px"><col style="width:140px"><col style="width:132px">' + (sp ? '' : '<col style="width:76px">') + '<col style="width:164px">' + (sp ? '' : '<col style="width:66px">') + '<col style="width:128px"></colgroup>' +
    '<thead><tr><th>Akun</th>' + (sp ? '' : '<th class="r">Masuk</th><th class="r">Keluar</th><th class="r">Pindah bersih</th>') + '<th class="r">Saldo akhir</th><th class="r" title="bank: saldo akhir dikurangi saldo minimum · kartu kredit: limit dikurangi tagihan">Bisa dipakai / tersedia</th><th class="r">Koran ' + esc(lbl) + '</th>' + (sp ? '' : '<th>Tren 6 bln</th>') + '<th>Rekon ' + esc(lbl) + '</th>' + (sp ? '' : '<th title="transaksi terakhir">Akhir</th>') + '<th>Koran</th></tr></thead>';
  let ada = 0;
  JNS_GRUP.forEach(([j, nm]) => {
    const L = D.akun.filter((a) => ((a.jenis || 'bank') === j || (j === 'bank' && !JNS_GRUP.some((g) => g[0] === a.jenis))) && (!q || a.nama.toLowerCase().includes(q))).sort((x, y) => x.urutan - y.urutan); if (!L.length) return; ada += L.length;
    const tot = L.reduce((x, a) => x + (per(a, ya) || 0), 0), totB = j === 'kartu' ? L.reduce((x, a) => x + (a.limit ? a.limit + (per(a, ya) || 0) : 0), 0) : L.reduce((x, a) => x + (per(a, ya) || 0) - (a.saldoMin > 0 ? a.saldoMin : 0), 0);
    h += '<tbody><tr class="kv3-grp"><td><b>' + nm + '</b> <span>' + L.length + ' akun' + (j === 'kartu' ? ' · terpisah dari saldo' : j === 'tampungan' ? ' · tidak dihitung ke total saldo' : '') + '</span></td>' + (sp ? '' : '<td colspan="3"></td>') +
      '<td class="r num"><b>' + (j === 'kartu' && tot < 0 ? 'tagihan ' + rp(-tot) : rp(tot)) + '</b></td><td class="r num"><b>' + rp(totB) + '</b></td><td colspan="' + sisa + '"></td></tr>';
    L.forEach((a) => {
      const o = ar[a.nama], v = per(a, ya), sd = X.saldo[a.nama] || {}, d = X.docs.find((x) => x.akun === a.nama && x.rekon === ya), adaKoran = X.docs.some((x) => x.akun === a.nama), sem = sd.adj && sd.adj.ym === ya && sd.adj.v ? sd.adj.v : 0;
      const kor = !adaKoran ? '<span class="t-faint">—</span>' : !d ? '<span class="t-faint">belum ada</span>' : v != null && d.saldoAkhir === v - sem ? '<span class="num">' + rp(d.saldoAkhir) + '</span> <span class="in" title="sama dengan hitungan">✓</span>' : '<span class="num t-err" title="selisih ' + MZ.rp((v || 0) - d.saldoAkhir) + '">' + rp(d.saldoAkhir) + '</span>';
      const rek = j === 'aset' ? '<span class="t-faint">nilai taksiran</span>' : !adaKoran ? '<span class="t-faint">tanpa koran</span>' : !d ? badge('○', 'Belum ada koran', 'abu', '', '', 1) : pillLangkah(langkah(d, a.nama, ya));
      const tren = ms6.map((m) => per(a, m) || 0), naik = tren.length > 1 && tren[tren.length - 1] >= tren[0];
      const bisa = j === 'kartu' ? (a.limit ? rp(a.limit + (v || 0)) + '<span class="t-muted kv3-kecil">dari limit ' + rp(a.limit) + '</span>' : '<span class="t-faint">limit kosong</span>') : a.saldoMin > 0 ? rp((v || 0) - a.saldoMin) + '<span class="t-muted kv3-kecil">min ' + rp(a.saldoMin) + '</span>' : '<span class="t-muted">' + rp(v || 0) + '</span>';
      h += '<tr class="click' + (a.aktif === false ? ' kv3-redup' : '') + '" data-a="akunForm" data-v="' + esc(a.nama) + '"><td><span class="kv-kak">' + logoAkun(a.nama, 40) + '<span style="min-width:0"><b>' + esc(a.nama) + '</b>' + (a.aktif === false ? ' ' + pill('nonaktif') : '') + '<span class="t-muted kv3-kecil">' + esc(a.tipe || nm) + ' · ' + o.n + ' transaksi</span></span></span></td>' +
        (sp ? '' : '<td class="r num in">' + (o.masuk ? rp(o.masuk) : '<span class="t-faint">—</span>') + '</td><td class="r num">' + (o.keluar ? rp(o.keluar) : '<span class="t-faint">—</span>') + '</td><td class="r num t-muted">' + (o.pindah ? (o.pindah > 0 ? '+' : '−') + rp(Math.abs(o.pindah)) : '<span class="t-faint">—</span>') + '</td>') +
        '<td class="r num"><b class="' + ((v || 0) < 0 ? 't-err' : '') + '">' + (v == null ? '—' : rp(v)) + (sem ? ' <span class="t-warn" title="termasuk saldo sementara">≈</span>' : '') + '</b></td><td class="r num">' + bisa + '</td><td class="r">' + kor + '</td>' +
        (sp ? '' : '<td class="' + (naik ? 'in' : 't-err') + '">' + sparkline(tren) + '</td>') + '<td>' + rek + '</td>' + (sp ? '' : '<td class="t-muted">' + (o.akhir ? esc(MZ.tglLabel(o.akhir).replace(/ \d{4}$/, '')) : '—') + '</td>') +
        '<td>' + (adaKoran ? badge('≡', 'Lihat koran', 'biru', 'data-a="lKoranBuka" data-v="' + esc(a.nama) + '"', 'Buka daftar koran ' + a.nama + ' ' + ya.slice(0, 4), 0) : '<span class="t-faint">—</span>') + '</td></tr>';
    });
    h += '</tbody>';
  });
  if (!ada) h += '<tbody><tr><td colspan="' + kol + '" class="empty">' + (D.akun.length ? 'Tidak ada akun yang cocok.' : 'Sheet Akun masih kosong.') + '</td></tr></tbody>';
  const hitT = D.akun.filter((a) => a.aktif !== false && MZ.diSaldo(a) && a.jenis !== 'kartu' && X.saldo[a.nama]), totT = hitT.reduce((x, a) => x + (per(a, ya) || 0), 0), minTT = hitT.reduce((x, a) => x + (a.saldoMin > 0 ? a.saldoMin : 0), 0);
  h += '<tfoot><tr class="kv3-grp kv3-tot"><td><b>Saldo bank &amp; kas</b> <span>' + hitT.length + ' akun</span></td>' + (sp ? '' : '<td colspan="3"></td>') + '<td class="r num"><b>' + rp(totT) + '</b></td><td class="r num"><b>' + rp(totT - minTT) + '</b></td><td colspan="' + sisa + '"></td></tr></tfoot>';
  return vLama() + h + '</table></div></section>' + vPemilik();
}
function vPemilik() {
  return '<section class="card pad kv-kepala"><div><b>Nama pemilik rekening</b><div class="t-muted">Untuk mengenali transfer atas nama sendiri sebagai pindah antar akun. Disimpan terenkripsi di perangkat ini saja — tidak di kode, tidak di spreadsheet. Pisahkan beberapa nama dengan koma.</div></div>' +
    '<span class="kv-kanan"><input type="text" data-i="pemilik" value="' + esc(((S.cfg && S.cfg.pemilik) || []).join(', ')) + '" placeholder="nama seperti tertulis di catatan bank" style="width:320px;height:34px" autocomplete="off"><button class="btn" data-a="pemilikSimpan">Simpan</button></span></section>';
}
function vAkunHP() {
  const D = S.D, ya = yaAktif();
  return vLama() + '<section class="card kv2-list">' + JNS_GRUP.map(([j, nm]) => { const L = D.akun.filter((a) => (a.jenis || 'bank') === j).sort((x, y) => x.urutan - y.urutan); if (!L.length) return '';
    return '<div class="kv3-grphp">' + nm + '</div>' + L.map((a) => { const sd = X.saldo[a.nama] ? X.saldo[a.nama].per[ya] : null, adaK = X.docs.some((x) => x.akun === a.nama);
      return '<div class="kv3-hprow"><button class="kv3-hpak" data-a="akunForm" data-v="' + esc(a.nama) + '">' + logoAkun(a.nama, 40) + '<span class="isi"><b>' + esc(a.nama) + '</b><small>' + esc(a.tipe || nm) + ' · ' + (sd != null ? rp(sd) : '—') + '</small></span></button>' + (adaK ? badge('≡', 'Koran', 'biru', 'data-a="lKoranBuka" data-v="' + esc(a.nama) + '"', '', 0) : '') + '</div>'; }).join(''); }).join('') + '</section>';
}

/* ---------- laci koran Jan–Des ---------- */
function vLaciKoran() {
  const D = S.D, a = S.lKoran, T = tahunAktif(), hp = diHP2(), ak = D.akunBy[a] || {};
  const bln = BULAN.map((_, i) => T.thn + String(i + 1).padStart(2, '0')), ada = bln.map((m) => sel(a, m)).filter((d) => d && d.id);
  const nK = ada.filter((d) => d.status === 'dikunci').length, bisaK = ada.filter((d) => { const L = langkah(d, a, d.rekon); return L && L.k === 'siap'; }).length;
  const sum = ada.reduce((s, d) => ({ k: s.k + d.kredit, d: s.d + d.debet, n: s.n + d.baris }), { k: 0, d: 0, n: 0 });
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="lKoranTutup"></div><aside class="drawer kv-laci kv3-lkoran' + S.drAnim + '" role="dialog" aria-label="Koran ' + esc(a) + '"><div class="dr-h kv2-lh">' + (hp ? '<button class="ib" data-a="lKoranTutup" aria-label="Kembali">‹</button>' : '') + logoAkun(a, 44) + '<div style="flex:1;min-width:0"><b class="kv-judul">Koran ' + esc(a) + ' · ' + T.thn + '</b><div class="t-muted ell">' + esc(ak.tipe || '') + ' · ' + ada.length + ' koran · ' + sum.n + ' baris</div></div>' + (hp ? '' : '<button class="ib" data-a="lKoranTutup" aria-label="Tutup">✕</button>') + '</div>' +
    '<div class="dr-s kv2-ls"><table class="tb kv3-lktb"><colgroup><col style="width:' + (hp ? 92 : 112) + 'px">' + (hp ? '' : '<col style="width:150px">') + '<col style="width:132px"><col style="width:' + (hp ? 140 : 164) + 'px">' + (hp ? '' : '<col style="width:44px">') + '</colgroup><thead><tr><th>Bulan</th>' + (hp ? '' : '<th class="r">Mutasi</th>') + '<th class="r">Saldo akhir</th><th>Status</th>' + (hp ? '' : '<th></th>') + '</tr></thead><tbody>' +
    bln.map((m) => { const d = sel(a, m), nm = esc(MZ.ymLabel(m, 1).split(' ')[0]);
      if (!d || !d.id) return '<tr class="kv2-mati"><td>' + nm + '</td>' + (hp ? '' : '<td></td>') + '<td></td><td><span class="kv2-kosong">' + (d ? 'belum diimpor' : '—') + '</span></td>' + (hp ? '' : '<td></td>') + '</tr>';
      const kunci = d.status === 'dikunci', L = langkah(d, a, m);
      return '<tr class="click" data-a="rvKonfirm" data-v="' + esc(d.id) + '" title="Lihat & review koran ' + esc(MZ.ymLabel(m)) + '"><td><b>' + nm + '</b><span class="kv3-kecil t-muted">' + d.baris + ' baris</span></td>' + (hp ? '' : '<td class="r num"><span class="kv4-plus">+' + rp(d.kredit) + '</span><span class="kv3-kecil kv4-min">−' + rp(d.debet) + '</span></td>') + '<td class="r num"><b>' + rp(d.saldoAkhir) + '</b></td><td>' + pillLangkah(L) + '</td>' +
        (hp ? '' : '<td class="r"><button class="ib kv3-gembok' + (kunci ? ' on' : '') + '" data-a="kunciDok" data-v="' + esc(d.id) + '" title="' + (kunci ? 'Dikunci — klik untuk membuka' : L && L.k === 'siap' ? 'Kunci bulan ini' : 'Belum siap dikunci') + '" aria-label="' + (kunci ? 'Buka kunci' : 'Kunci') + '">' + (kunci ? IK.kunci : IK.buka) + '</button></td>') + '</tr>'; }).join('') +
    '</tbody><tfoot><tr><td><b>' + T.thn + '</b></td>' + (hp ? '' : '<td class="r num"><span class="kv4-plus">+' + rp(sum.k) + '</span><span class="kv3-kecil kv4-min">−' + rp(sum.d) + '</span></td>') + '<td></td><td colspan="' + (hp ? 1 : 2) + '" class="t-muted sm">klik bulan untuk review</td></tr></tfoot></table></div>' +
    (hp ? '' : '<div class="catft kv2-lf">' + (nK && nK === ada.length ? '<button class="btn" data-a="kunciAkun" data-v="' + esc(a) + '" data-k="0">Buka semua kunci</button>' : '<button class="btn" data-a="kunciAkun" data-v="' + esc(a) + '" data-k="1"' + (bisaK ? '' : ' disabled title="belum ada bulan yang siap dikunci"') + '>Kunci semua yang siap (' + bisaK + ')</button>') + '</div>') + '</aside>';
}

/* ---------- sesi review (satu atau beberapa koran) ---------- */
function kDariTrx(tt, x) {
  const t = tt[0];
  if (tt.length > 1) return { jenis: 'pecah', pos: x.pos, merch: t.merch || '', merchId: t.merchId || '', bagian: tt.map((u) => ({ angId: u.angId, jml: u.jml })) };
  if (t.pindah) return { jenis: 'Pindah', angId: t.angId, akunPindah: t.akunPindah, idPindah: t.idPindah, merch: '' };
  return { jenis: x.pos, angId: t.angId, merch: t.merch || '', merchId: t.merchId || '' };
}
const tandaK = (k) => (!k ? '' : nilaiK(k) + '|' + MZ.norm(k.merch || '') + (k.jenis === 'pecah' ? '|' + k.bagian.map((b) => b.angId + ':' + b.jml).join(',') : ''));
function rvMulai(ids, opsi) {
  const D = S.D; ids = [...new Set(ids)].filter((id) => D.konv.some((k) => k.doc === id)); if (!ids.length) { pesan('Koran tidak ditemukan.', true); return false; }
  const T = KVB.tertaut(D), L = [];
  D.konv.filter((k) => ids.includes(k.doc) && (k.kredit || k.debet)).sort((p, q) => ids.indexOf(p.doc) - ids.indexOf(q.doc) || p.id.localeCompare(q.id)).forEach((k) => { const sen = MZ.kvSen(k);
    L.push({ kvId: k.id, doc: k.doc, akun: k.akun, rekon: k.rekon, tgl: k.tgl, cb: k.cb, ket: '', sen, baru: false, pos: sen > 0 ? 'Masuk' : 'Keluar', jml: Math.abs(sen) }); });
  L.forEach((x, i) => { x.n = i; });
  const K = {}, K0 = {}, U = {};
  L.forEach((x) => { const tt = T[x.kvId] || []; if (!tt.length) return; x.ada = tt; K0[x.n] = kDariTrx(tt, x); K[x.n] = JSON.parse(JSON.stringify(K0[x.n])); U[x.n] = { tier: 'ada', merch: K0[x.n].merch || '' }; });
  const Lb = L.filter((x) => !x.ada && !KV.terkunci(D, x.akun, x.rekon));
  if (Lb.length) { const Ub = KVB.klasifikasi(D, Lb, pemilikCfg()); Lb.forEach((x) => { U[x.n] = Ub[x.n]; if (Ub[x.n].tier !== 'ragu') K[x.n] = Object.assign({}, Ub[x.n]); }); }
  L.forEach((x) => { if (!U[x.n]) U[x.n] = { tier: 'kunci' }; });
  // kelompok dibekukan saat sesi dibuka: arah + merchant (atau potongan catatan bank) — urutan tidak berubah saat kategori/merchant diisi
  const G = [], gi = {};
  L.forEach((x) => { const m = (K[x.n] && K[x.n].merch) || U[x.n].merch || '', kunci = x.doc + '|' + x.pos + '|' + (MZ.norm(m) || IMPOR.potong(x.cb) || x.cb);
    if (gi[kunci] == null) { gi[kunci] = G.length; G.push({ i: G.length, doc: x.doc, pos: x.pos, nama: m || IMPOR.namaTebak(x.cb) || x.cb.slice(0, 30), rows: [] }); }
    x.g = gi[kunci]; G[x.g].rows.push(x.n); });
  G.forEach((g) => g.rows.sort((p, q) => L[p].tgl.localeCompare(L[q].tgl) || p - q));
  const o = opsi || {};
  S.trx = { L, U, K, K0, G, ids, doc: o.doc && ids.includes(o.doc) ? o.doc : ids[0], saring: '', cari: '', sentuh: {}, kata: {}, aturanOff: {}, merchBaru: {} };
  S.dokLagi = false; S.pk = null;
  return true;
}
/* nilai bersama satu kelompok (kosong bila campuran) */
const bisaUbah = (I, x) => !KV.terkunci(S.D, x.akun, x.rekon) && (I.U[x.n] || {}).tier !== 'kunci';
const merchDi = (I, n) => { const k = I.K[n]; return (k && k.merch != null ? k.merch : (I.U[n] || {}).merch) || ''; };
function grpNilai(I, g) { const v = g.rows.map((n) => nilaiK(I.K[n])); return v.every((z) => z === v[0]) ? v[0] : '*'; }
function grpMerch(I, g) { const v = g.rows.map((n) => merchDi(I, n)); return v.every((z) => MZ.norm(z) === MZ.norm(v[0])) ? v[0] : ''; }
const kataGrp = (I, g) => I.kata['g' + g.i] != null ? I.kata['g' + g.i] : IMPOR.kataUsul(I.L[g.rows[0]].cb) || MZ.norm(grpMerch(I, g));
const merchAda = (nama) => S.D.merch.find((m) => MZ.norm(m.nama) === MZ.norm(nama));
function setMerch(I, n, v) { const k = I.K[n]; if (k && k.jenis !== 'Pindah') { k.merch = v; k.merchId = (merchAda(v) || {}).id || ''; } else if (!k) I.U[n].merch = v; }
function grpTerap(I, g, v) {
  g.rows.forEach((n) => { const x = I.L[n]; if (!bisaUbah(I, x) || (I.K[n] && I.K[n].jenis === 'pecah')) return; const m = merchDi(I, n), c = kDari(v, x, { merch: m, merchId: (merchAda(m) || {}).id || '' }); if (c) I.K[n] = c; else delete I.K[n]; });
  I.sentuh[g.i] = 1;
}
/* merchant dipilih/ditulis: yang sudah ada di sheet Merchant ikut mengisi kategori baris yang masih kosong */
function pakaiMerch(I, rows, v) {
  const m = merchAda(v), a = m && S.D.angBy[m.angId];
  rows.forEach((n) => { const x = I.L[n]; if (!bisaUbah(I, x)) return; setMerch(I, n, v); if (a && a.pos === x.pos && !I.K[n]) { I.K[n] = kDari('A:' + a.id, x, { merch: v, merchId: m.id }); } });
  return !m && !!v;
}

/* ---------- halaman Impor ---------- */
function vImporHal() { return diHP2() ? '<section class="card pad">Impor dilakukan di laptop atau iPad.</section>' : vImpor(); }

/* ---------- halaman review berbentuk koran: kelompok (merchant) lalu tanggal ---------- */
function vReview() {
  const I = S.trx; if (!I) return '<section class="card pad empty">Tidak ada koran yang dibuka. Pilih dari <b>Akun → Lihat koran</b>, atau impor koran baru.</section>';
  const D = S.D, d = X.docs.find((x) => x.id === I.doc) || {}, s = d.simpan, kunci = d.status === 'dikunci', hp = diHP2(), sp = lebarLayar() < 1280, ro = kunci || hp;
  const R = I.L.filter((x) => x.doc === I.doc), st = (X.stTrx || {})[d.id] || {}, P = KV.pindahDi(X.pindah, d.akun, d.rekon), isuL = P.filter((p) => p.status !== 'lengkap'), isu = isuL.length, kvIsu = {};
  isuL.forEach((p) => [p.kKeluar, p.kMasuk].forEach((k) => { if (k && k.doc === d.id) kvIsu[k.id] = p; }));
  const ubah = (x) => x.ada && tandaK(I.K[x.n]) !== tandaK(I.K0[x.n]), belum = (x) => !putus(I, x), baruSiap = (x) => !x.ada && putus(I, x) && I.K[x.n].jenis !== 'lewati';
  const nBaru = I.L.filter(baruSiap).length, nUbah = I.L.filter(ubah).length, nBelum = I.L.filter((x) => !x.ada && belum(x) && I.U[x.n].tier !== 'kunci').length;
  const q = MZ.norm(I.cari || ''), lolos = (x) => (!q || MZ.norm(x.cb + ' ' + merchDi(I, x.n)).indexOf(q) >= 0) && (I.saring !== 'belum' || belum(x)) && (I.saring !== 'ubah' || ubah(x) || baruSiap(x)) && (I.saring !== 'pindah' || !!kvIsu[x.kvId]);
  const docSel = I.ids.length > 1 ? '<span class="kv-seg kv3-docs">' + I.ids.map((id) => { const x = X.docs.find((z) => z.id === id) || {}, nb = I.L.filter((y) => y.doc === id && !y.ada && belum(y)).length; return '<button class="' + (id === I.doc ? 'on' : '') + '" data-a="rvDoc" data-v="' + esc(id) + '">' + esc((x.akun || id) + ' · ' + MZ.ymLabel(x.rekon || '', 1)) + (nb ? ' <b class="t-warn">' + nb + '</b>' : '') + '</button>'; }).join('') + '</span>' : '';
  // kepala koran
  let h = docSel ? '<div class="kv3-docbar">' + docSel + '</div>' : '';
  h += '<section class="card kv3-kop"><div class="kv3-kop1">' + logoAkun(d.akun, 52) + '<div style="flex:1;min-width:0"><div class="kv3-kopj">Rekening koran · ' + esc(d.akun || '') + '</div><div class="t-muted ell">' + esc((JENIS[(D.akunBy[d.akun] || {}).jenis] || '') + ' · periode ' + (d.mulai ? MZ.tglLabel(d.mulai) + ' – ' + MZ.tglLabel(d.akhir) : MZ.ymLabel(d.rekon || ''))) + ' · ' + esc(d.file || '') + '</div></div>' +
    (hp ? '' : '<span class="kv3-kopaksi"><button class="btn' + (!kunci && !st.belum && !isu && d.cocok ? ' pri' : '') + '" data-a="kunciDok" data-v="' + esc(d.id) + '"' + (!kunci && (st.belum || !d.cocok) ? ' disabled title="' + (st.belum ? 'kategorikan & simpan semua baris dulu' : 'saldo belum cocok dengan sheet Dokumen') + '"' : '') + '>' + (kunci ? IK.kunci + ' Buka kunci' : IK.buka + ' Kunci') + '</button>' +
      '<span class="kv2-lagiw"><button class="btn" data-a="dokLagi" aria-expanded="' + !!S.dokLagi + '" aria-label="Aksi lain">⋯</button>' + (S.dokLagi ? vLagi(d, kunci, st) : '') + '</span></span>') + '</div>' +
    '<div class="kv3-ring"><div><span>Saldo awal</span><b class="num">' + rp(d.saldoAwal) + '</b></div><div><span>Mutasi kredit · ' + R.filter((x) => x.sen > 0).length + '</span><b class="num kv4-plus">+' + rp(d.kredit) + '</b></div><div><span>Mutasi debet · ' + R.filter((x) => x.sen < 0).length + '</span><b class="num kv4-min">−' + rp(d.debet) + '</b></div><div><span>Saldo akhir</span><b class="num">' + rp(d.saldoAkhir) + '</b>' + (s && !d.cocok ? '<small class="t-err">sheet Dokumen ' + rp(s.saldoAkhir) + '</small>' : '') + '</div></div>' +
    '<div class="kv3-st">' + badge(ST_KORAN[d.status][0], 'Koran ' + ST_KORAN[d.status][1].toLowerCase(), ST_KORAN[d.status][2], '', '', 1) + (st.belum ? badge('✎', st.belum + ' belum transaksi', 'kuning', 'data-a="rvSaring" data-v="' + (I.saring === 'belum' ? '' : 'belum') + '"', 'Tampilkan baris yang belum bertransaksi', 1) : badge('✓', 'Semua bertransaksi', 'hijau', '', '', 1)) + (P.length ? badge('⇄', isu ? isu + ' pindah isu' : P.length + ' pindah lengkap', isu ? 'merah' : 'abu', isu ? 'data-a="rvSaring" data-v="' + (I.saring === 'pindah' ? '' : 'pindah') + '"' : '', isu ? 'Tampilkan pindah yang bermasalah' : '', 1) : '') + (kunci ? badge(IK.kunci, 'Dikunci', 'hijau', '', '', 1) : badge(IK.buka, 'Terbuka', 'abu', '', '', 1)) + '</div></section>';
  if (kunci) h += '<div class="kv2-info">' + IK.kunci + ' <span>Bulan ini dikunci — kategori hanya bisa dilihat. Buka kunci untuk mengubah.</span></div>';
  // daftar isu pindah (dibuka dari pill "n pindah isu")
  if (I.saring === 'pindah') {
    const sini = (k) => k && k.doc === d.id;
    h += '<section class="card kv4-isu"><div class="kv4-isuh"><b>' + isu + ' pindah bermasalah</b><span class="t-muted">' + (isu ? 'baris yang ada di koran ini ditandai merah di tabel' : 'tidak ada lagi') + '</span><button class="btn" data-a="rvSaring" data-v="">Tutup</button></div>' + isuL.map((p) => {
      const k = p.kKeluar || p.kMasuk, ST = ST_PINDAH[p.status] || ['!', p.status, 'merah'];
      const apa = p.status === 'menunggu' ? 'Koran ' + esc(p.lawan) + ' yang mencakup ' + esc(MZ.tglLabel(k.tgl)) + ' belum diimpor. Sisi itu dicatat sementara dan ditautkan otomatis saat korannya masuk.'
        : sini(k) ? 'Koran ' + esc(p.lawan) + ' sudah ada, tapi baris pasangannya (' + (p.kKeluar ? 'masuk' : 'keluar') + ' ' + rp(p.jml) + ' sekitar ' + esc(MZ.tglLabel(k.tgl)) + ') tidak ditemukan. Cek nominal/tanggal di koran itu, atau ubah kategori baris ini kalau ternyata bukan pindah.'
        : 'Baris di koran ' + esc(k.akun) + ' (' + esc(MZ.tglLabel(k.tgl)) + ') menyebut akun ini, tapi baris pasangannya ' + (p.kKeluar ? 'masuk' : 'keluar') + ' ' + rp(p.jml) + ' tidak ada di koran ini. Cek koran ini, atau ubah kategori baris di koran ' + esc(k.akun) + '.';
      return '<div class="kv4-isur">' + badge(ST[0], ST[1], ST[2], '', '', 0) + '<span class="num t-muted">' + esc(MZ.tglLabel(k.tgl).replace(/ \d{4}$/, '')) + '</span><b>' + esc(p.dari) + ' → ' + esc(p.ke) + '</b><span class="num">' + rp(p.jml) + '</span><span class="kv4-isut">' + apa + '</span>' +
        (!sini(k) && X.docs.some((x) => x.id === k.doc) ? '<button class="btn" data-a="rvKonfirm" data-v="' + esc(k.doc) + '">Buka koran ' + esc(k.akun) + '</button>' : '') + '</div>'; }).join('') + '</section>';
  }
  // bilah alat
  h += '<div class="kv3-alat"><span class="kv-seg"><button class="' + (!I.saring ? 'on' : '') + '" data-a="rvSaring" data-v="">Semua ' + R.length + '</button><button class="' + (I.saring === 'belum' ? 'on' : '') + '" data-a="rvSaring" data-v="belum">Belum ' + R.filter(belum).length + '</button><button class="' + (I.saring === 'ubah' ? 'on' : '') + '" data-a="rvSaring" data-v="ubah">Baru/diubah ' + R.filter((x) => ubah(x) || baruSiap(x)).length + '</button>' + (isu ? '<button class="' + (I.saring === 'pindah' ? 'on' : '') + '" data-a="rvSaring" data-v="pindah">Pindah isu ' + isu + '</button>' : '') + '</span>' +
    '<span class="t-muted sm">Dikelompokkan per merchant · ubah baris kelompok untuk mengisi semua barisnya</span>' +
    '<label class="kv-cari">⌕<input type="search" data-i="rvCari" value="' + esc(I.cari || '') + '" placeholder="Cari catatan bank / merchant…" aria-label="Cari"></label></div>';
  // tabel
  const nk = hp ? 3 : 5; I._kol = nk - 1;
  const cg = '<colgroup><col style="width:' + (hp ? 50 : 66) + 'px"><col' + (hp ? '' : ' style="width:' + (sp ? 28 : 30) + '%"') + '><col style="width:' + (hp ? 112 : 136) + 'px">' + (hp ? '' : '<col><col style="width:' + (sp ? 190 : 250) + 'px">') + '</colgroup>';
  const kepala = '<thead><tr><th>Tgl</th><th>Keterangan</th><th class="r">Jumlah</th>' + (hp ? '' : '<th>Kategori (subjek s.d. objek · pindah)</th><th>Merchant</th>') + '</tr></thead>';
  const dl = '<datalist id="kv4-dlm">' + [...new Set(D.merch.map((m) => m.nama).filter(Boolean))].sort().map((n) => '<option value="' + esc(n) + '"></option>').join('') + '</datalist>';
  const jml = (sen, abs) => '<td class="r num ' + (sen > 0 ? 'kv4-plus' : 'kv4-min') + '">' + (sen > 0 ? '+' : '−') + rp(abs) + '</td>';
  const merchIn = (attr, v, ph) => '<input type="text" class="kv3-merch" list="kv4-dlm" ' + attr + ' value="' + esc(v) + '" placeholder="' + ph + '" autocomplete="off" aria-label="Merchant">';
  const baris = (x, diGrp) => {
    const k = I.K[x.n], u = I.U[x.n] || {}, ed = !ro && bisaUbah(I, x);
    const pi = kvIsu[x.kvId], cls = (pi ? ' kv4-pisu' : '') + (belum(x) && u.tier !== 'kunci' ? ' kv3-belum' : ubah(x) || baruSiap(x) ? ' kv3-ubah' : '') + (diGrp ? ' kv4-dlm' : '');
    const why = x.ada ? (ubah(x) ? 'diubah — belum disimpan' : 'tersimpan') : u.tier === 'kunci' ? 'dikunci' : u.tier === 'ragu' ? (k ? 'dipilih manual' : u.why || 'belum dikenal') : u.why || '';
    let kat = '';
    if (!hp) {
      if (!ed) kat = '<td>' + selTrx(x.kvId) + '</td><td class="ell">' + esc(merchDi(I, x.n)) + '</td>';
      else {
        const v = nilaiK(k), atr = I.merchBaru[x.n] && k && k.angId && k.jenis !== 'Pindah' && k.jenis !== 'pecah';
        kat = '<td>' + pemilih('rowPilih', x.n, x.pos, v, x.akun, 'full', 'bisaPecah') + '</td><td>' + (k && k.jenis === 'Pindah' ? '<span class="t-muted">⇄ ' + esc(k.akunPindah || '') + '</span>' : merchIn('data-i="rvMerch" data-n="' + x.n + '"', merchDi(I, x.n), 'merchant')) +
          (atr ? '<label class="kv-cek kv4-atr" title="Baris baru di sheet Merchant UJI: nama tampil + kata kunci untuk impor berikutnya"><input type="checkbox" data-i="rvAturan" data-n="r' + x.n + '"' + (I.aturanOff['r' + x.n] ? '' : ' checked') + '> kata kunci <input type="text" class="kv4-kata" data-i="rvKata" data-n="r' + x.n + '" value="' + esc(I.kata['r' + x.n] != null ? I.kata['r' + x.n] : IMPOR.kataUsul(x.cb)) + '"></label>' : '') + '</td>';
      }
    }
    return '<tr class="kv3-r' + cls + '"><td class="t-muted">' + esc(MZ.tglLabel(x.tgl).replace(/ \d{4}$/, '')) + '</td><td class="kv-cb"><span title="' + esc(x.cb) + '">' + esc(x.cb) + '</span><span class="sm t-muted">' + (pi ? '<b class="t-err">⇄ pindah ' + esc((ST_PINDAH[pi.status] || [, pi.status])[1].toLowerCase()) + '</b> · ' : '') + esc(why) + '</span>' + (hp ? '<div class="kv3-hpkat">' + selTrx(x.kvId) + '</div>' : '') + '</td>' + jml(x.sen, x.jml) + kat + '</tr>' +
      (k && k.jenis === 'pecah' && ed ? vPecahB(x) : '');
  };
  const Gd = I.G.filter((g) => g.doc === I.doc), multi = Gd.filter((g) => g.rows.length > 1).sort((p, r) => r.rows.length - p.rows.length || p.nama.localeCompare(r.nama)), tunggal = Gd.filter((g) => g.rows.length === 1).map((g) => I.L[g.rows[0]]).sort((p, r) => p.tgl.localeCompare(r.tgl) || p.n - r.n);
  let isi = '';
  multi.forEach((g) => {
    const xs = g.rows.map((n) => I.L[n]), tampil = xs.filter(lolos); if (!tampil.length) return;
    const tot = xs.reduce((s, x) => s + x.sen, 0), ed = !ro && xs.some((x) => bisaUbah(I, x)), v = grpNilai(I, g), atr = ed && I.sentuh[g.i] && v.startsWith('A:');
    isi += '<tr class="kv4-gh"><td colspan="2"><div class="kv4-ghn"><b class="ell">' + esc(g.nama) + '</b><span class="t-muted">' + xs.length + ' baris</span>' +
      (atr ? '<label class="kv-cek kv4-atr" title="Simpan sebagai aturan di sheet Merchant UJI: impor berikutnya otomatis"><input type="checkbox" data-i="rvAturan" data-n="g' + g.i + '"' + (I.aturanOff['g' + g.i] ? '' : ' checked') + '> jadikan aturan · kata kunci <input type="text" class="kv4-kata" data-i="rvKata" data-n="g' + g.i + '" value="' + esc(kataGrp(I, g)) + '"></label>' : '') + '</div></td>' + jml(tot, Math.abs(tot)) +
      (hp ? '' : ed ? '<td>' + pemilih('grpPilih', g.i, g.pos, v === '*' ? '' : v, xs[0].akun, 'full', '', v === '*' ? 'campuran · pilih untuk ' + xs.length + ' baris' : '— pilih untuk ' + xs.length + ' baris —') + '</td><td>' + merchIn('data-i="rvGMerch" data-n="' + g.i + '"', grpMerch(I, g), 'merchant untuk ' + xs.length + ' baris') + '</td>' : '<td></td><td></td>') + '</tr>';
    isi += tampil.map((x) => baris(x, 1)).join('');
  });
  const tt = tunggal.filter(lolos);
  if (tt.length) isi += '<tr class="kv4-gh kv4-ghl"><td colspan="' + nk + '"><div class="kv4-ghn"><b>Baris lainnya</b><span class="t-muted">' + tunggal.length + ' baris tanpa pasangan</span></div></td></tr>' + tt.map((x) => baris(x, 0)).join('');
  h += '<section class="card kv3-koran">' + dl + '<div class="tbsc"><table class="tb kv3-ktb">' + cg + kepala + '<tbody class="' + (S.anim.data ? 'kv-ganti' : '') + '">' + (isi || '<tr><td colspan="' + nk + '" class="empty">Tidak ada baris yang cocok.</td></tr>') + '</tbody></table></div></section>';
  if (!ro) h += '<section class="card pad kv-simpan"><span>' + (nBaru || nUbah ? '<b>' + (nBaru ? nBaru + ' baru' : '') + (nBaru && nUbah ? ' · ' : '') + (nUbah ? nUbah + ' diubah' : '') + '</b>' : '<b class="t-muted">Belum ada perubahan</b>') + '<span class="t-muted"> · ' + nBelum + ' baris belum dikategorikan' + (I.ids.length > 1 ? ' (semua koran di sesi ini)' : '') + '</span></span>' +
    '<span class="kv-kanan"><button class="btn" data-a="rvBatal"' + (nBaru || nUbah ? '' : ' disabled') + '>Batalkan perubahan</button><button class="btn pri" data-a="rvSimpan"' + (nBaru || nUbah ? '' : ' disabled') + '>✓ ' + (nBaru && nUbah ? 'Simpan & update' : nUbah ? 'Update ' + nUbah : 'Simpan ' + nBaru) + '</button></span></section>';
  return h;
}
function vLagi(d, kunci, st) {
  const H = KV.rencanaHapus(S.D, d.id);
  return '<div class="kv2-lagi kv3-lagi" role="menu"><button data-a="timpa" data-v="' + esc(d.id) + '"' + (kunci ? ' disabled' : '') + '>Timpa dengan koran baru…</button><button data-a="dokKosong" data-v="' + esc(d.id) + '"' + (kunci || !st.sudah ? ' disabled' : '') + '>Kosongkan transaksi (uji ulang)…</button><button data-a="hapusImpor" data-v="' + esc(d.id) + '"' + (H.alasan.length ? ' disabled title="' + esc(H.alasan.join(' ')) + '"' : '') + ' class="bahaya">Hapus impor…</button>' + (H.alasan.length ? '<small>' + esc(H.alasan[0]) + '</small>' : '') + '</div>';
}

/* ---------- simpan (baris baru) / update (baris yang sudah bertransaksi) ---------- */
async function rvSimpan() {
  const I = S.trx, D = S.D; S.pk = null;
  const baru = [], Kb = {}, R0 = [], hapusKv = [];
  I.L.forEach((x) => {
    if (!putus(I, x) || KV.terkunci(D, x.akun, x.rekon)) return; const k = I.K[x.n];
    if (!x.ada) { if (k.jenis !== 'lewati') { baru.push(x); Kb[x.n] = Object.assign({}, k); } return; }
    if (tandaK(k) === tandaK(I.K0[x.n])) return;
    const t = x.ada[0];
    if (x.ada.length === 1 && !t.pindah && k.jenis !== 'pecah' && k.jenis !== 'Pindah' && k.jenis !== 'lewati') {
      // ubah di tempat: Id transaksi tetap
      const a = D.angBy[k.angId] || {}, m = D.merch.find((z) => MZ.norm(z.nama) === MZ.norm(k.merch || '')) || {};
      const nilai = { 'Anggaran Id': k.angId, Kategori: a.kat || '', Subkategori: a.sub || '', Subjek: a.subj || '', Objek: a.obj || '', Kelompok: a.kel || '', Merchant: k.merch || '', 'Merchant Id': m.id || '' };
      const lama = { 'Anggaran Id': t.angId, Kategori: t.kat, Subkategori: t.sub, Subjek: t.subj, Objek: t.obj, Kelompok: t.kel, Merchant: t.merch, 'Merchant Id': t.merchId };
      Object.keys(nilai).forEach((c) => { if (String(lama[c] || '') !== String(nilai[c] || '')) R0.push({ sheet: 'Transaksi', row: t._r, kolom: c, lama: lama[c], baru: nilai[c], alasan: 'review ' + x.kvId }); });
    } else {
      // pecah / pindah / lewati: transaksi lama diganti (sisi lawan sementara ikut)
      hapusKv.push(x.kvId);
      if (k.jenis !== 'lewati') { const c = Object.assign({}, k), k0 = I.K0[x.n]; if (c.jenis === 'Pindah' && k0.jenis === 'Pindah' && k0.akunPindah === c.akunPindah && k0.idPindah) c.idPindah = k0.idPindah; baru.push(x); Kb[x.n] = c; }
    }
  });
  const calon = [];
  I.G.forEach((g) => { if (g.rows.length < 2 || !I.sentuh[g.i] || I.aturanOff['g' + g.i]) return; const v = grpNilai(I, g); if (!v.startsWith('A:')) return; calon.push({ kata: kataGrp(I, g), angId: v.slice(2), pos: g.pos, merch: grpMerch(I, g) || g.nama }); });
  I.L.forEach((x) => { const k = I.K[x.n]; if (!I.merchBaru[x.n] || I.aturanOff['r' + x.n] || !k || !k.angId || k.jenis === 'Pindah' || k.jenis === 'pecah') return; calon.push({ kata: I.kata['r' + x.n] != null ? I.kata['r' + x.n] : IMPOR.kataUsul(x.cb), angId: k.angId, pos: x.pos, merch: k.merch || '' }); });
  const sdh = {}, aturan = calon.filter((r) => { if (!r || MZ.norm(r.kata).length < 3 || !r.angId) return false; const kk = r.pos + '|' + MZ.norm(r.kata); if (sdh[kk] || D.merch.some((m) => m.kata === MZ.norm(r.kata) && (!m.arah || m.arah === r.pos))) return false; sdh[kk] = 1; return true; });
  let R;
  try { R = baru.length || aturan.length ? KVB.rencana(D, baru, Kb, I.U, aturan, waktuKini()) : { ubah: [], tambah: [], hapusBaris: [] }; } catch (e) { return pesan(e.message, true); }
  R.ubah.push(...R0);
  if (hapusKv.length) { const H = KVB.trxIkut(D, hapusKv); H.trx.concat(H.sem).forEach((t) => R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'review: diganti' })); }
  const dipakai = {}; R.tambah.forEach((t) => { if (t.sheet === 'Transaksi' || t.sheet === 'Merchant') dipakai[t.values['Anggaran Id']] = 1; }); R0.forEach((u) => { if (u.kolom === 'Anggaran Id') dipakai[u.baru] = 1; });
  D.ang.filter((a) => a._baru && dipakai[a.id]).forEach((a) => R.tambah.unshift({ sheet: 'Anggaran', alasan: 'subjek baru', values: { 'Anggaran Id': a.id, Pos: a.pos, Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj, Kelompok: a.kel } }));
  const nb = baru.filter((x) => !x.ada), otomatis = nb.filter((x) => { const u = I.U[x.n]; return u && u.tier !== 'ragu' && nilaiK(Kb[x.n]) === nilaiK(u); }).length, nU = new Set(R0.map((u) => u.row)).size + hapusKv.length;
  const stat = { lingkup: I.ids.map((id) => id.replace(/^KV-/, '')).join(', '), total: nb.length, trx: R.tambah.filter((t) => t.sheet === 'Transaksi').length, otomatis, ubah: nU, tinjau: nb.filter((x) => (I.U[x.n] || {}).tier === 'ragu').length, aturan: R.tambah.filter((t) => t.sheet === 'Merchant').length, sem: R.tambah.filter((t) => t.sheet === 'Transaksi' && !t.values['Konversi Item Id']).length };
  const sesi = { ids: I.ids, doc: I.doc };
  if (await tulis(R, 'Review ' + stat.lingkup)) { S.statB = stat; rvMulai(sesi.ids, sesi); pesan([stat.total ? stat.total + ' baris disimpan (' + Math.round(stat.otomatis / stat.total * 100) + '% otomatis)' : '', nU ? nU + ' diperbarui' : '', stat.aturan ? stat.aturan + ' aturan baru' : ''].filter(Boolean).join(' · ')); }
}

/* ---------- aksi v3 ---------- */
Object.assign(A, {
  async ke(el) {
    const v = el.dataset.v; if (v === S.view || (v === 'impor' && S.view === 'review')) return;
    if (adaPerubahanRv() && !await tanya('Tinggalkan review?', 'Perubahan kategori yang belum disimpan akan hilang.', 'Tinggalkan', true)) return;
    ke(v);
  },
  async kembali() {
    const h = (S.hist || [])[S.hist.length - 1]; if (!h) return;
    if (adaPerubahanRv() && !await tanya('Tinggalkan review?', 'Perubahan kategori yang belum disimpan akan hilang.', 'Tinggalkan', true)) return;
    S.hist.pop(); Object.assign(S, { view: h.view, lKoran: h.lKoran, form: null, akunTrx: null, notif: false, pk: null, dokLagi: false }); S.anim.view = true;
    if (h.view === 'review' && h.rv) rvMulai(h.rv.ids, h.rv);
  },
  notifBuka() { S.notif = true; },
  notifTutup() { S.notif = false; S.cekBuka = ''; },
  lKoranBuka(el) { S.lKoran = el.dataset.v; },
  lKoranTutup() { S.lKoran = null; },
  async rvKonfirm(el) {
    const d = X.docs.find((x) => x.id === el.dataset.v); if (!d) return;
    if (adaPerubahanRv() && !await tanya('Tinggalkan review sekarang?', 'Perubahan yang belum disimpan akan hilang.', 'Tinggalkan', true)) return;
    const st = (X.stTrx || {})[d.id] || {};
    if (!await tanya('Lihat koran ' + d.akun + ' · ' + MZ.ymLabel(d.rekon) + '?', d.baris + ' baris · saldo akhir ' + MZ.rp(d.saldoAkhir) + '\n' + (st.belum ? st.belum + ' baris belum dikategorikan.' : 'Semua baris sudah bertransaksi — bisa direview ulang.'), 'Buka koran')) return;
    if (rvMulai([d.id])) ke('review');
  },
  rvDoc(el) { S.trx.doc = el.dataset.v; S.dokLagi = false; S.anim.data = true; },
  rvSaring(el) { S.trx.saring = el.dataset.v; S.anim.data = true; },
  async rvBatal() { if (await tanya('Batalkan perubahan?', 'Keputusan yang belum disimpan dikembalikan ke kondisi tersimpan.', 'Batalkan', true)) { const I = S.trx; buangAngBaru(); rvMulai(I.ids, I); } },
  rvSimpan() { return rvSimpan(); },
  timpa(el) { S.dokLagi = false; const id = el.dataset.v; ke('impor'); S.imp = impBaru(); pesan('Pilih file koran pengganti. Gerbang validasi tetap berlaku: saldo harus menyambung ke bulan sebelum & sesudahnya.'); pilihFile(id); },
  dokLagi() { S.dokLagi = !S.dokLagi; },
  perBuka() { S.perPop = !S.perPop; },
  perThn(el) { const T = tahunAktif(), i = T.list.indexOf(T.thn) + +el.dataset.v; if (T.list[i]) { S.thn = T.list[i]; S.anim.data = true; } },
  perBln(el) { S.bln = el.dataset.v; S.perPop = false; S.anim.data = true; }
});
document.addEventListener('click', (ev) => { if (S.perPop && !ev.target.closest('.kv4-perw')) { S.perPop = false; render(); } });
document.addEventListener('keydown', (ev) => { if (S.perPop && ev.key === 'Escape') { ev.stopPropagation(); S.perPop = false; render(); } }, true);
function inputRv(el, ketik) {
  const k = el.dataset.i, I = S.trx;
  if (!I) return false;
  if (k === 'rvCari') { I.cari = el.value; render(); return true; }
  if (k === 'rvKata') { I.kata[el.dataset.n] = el.value.trim(); return true; }
  if (ketik) return false;
  if (k === 'rvMerch') { const n = +el.dataset.n, v = el.value.trim(); I.merchBaru[n] = pakaiMerch(I, [n], v); render(); return true; }
  if (k === 'rvGMerch') { const g = I.G[+el.dataset.n], v = el.value.trim(); const baru = pakaiMerch(I, g.rows, v); g.rows.forEach((n) => { I.merchBaru[n] = false; }); if (baru || v) I.sentuh[g.i] = 1; render(); return true; }
  if (k === 'rvAturan') { if (el.checked) delete I.aturanOff[el.dataset.n]; else I.aturanOff[el.dataset.n] = 1; return true; }
  return false;
}
let rzT; window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (S.scr === 'app') render(); }, 150); });
