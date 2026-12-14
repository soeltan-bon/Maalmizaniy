/* ===== Maalmizaniy · UJI Konversi-B v2 — satu halaman Konversi, satu alur =====
   Kepala: Konversi · Akun & saldo (tanpa sub-menu). Cek uji = chip di header (laci).
   Kisi akun × bulan: SATU pill "langkah berikutnya" per sel, lebar seragam.
   Klik sel → laci akun-bulan (langkah · baris koran · pindah · dokumen · aksi). Klik akun → laci akun (12 bulan).
   + Impor koran → wizard: Unggah → Periksa koran → Kategorikan → Simpan (di atas laci; ditutup kembali ke tempat semula).
   Ukuran: laptop ≥1700 px 12 bulan, ≥1100 px 6 bulan, iPad 4 bulan, HP (<700 px) daftar akun & laci layar penuh — HP hanya melihat. */

const lebarLayar = () => document.documentElement.clientWidth || window.innerWidth;
const diHP2 = () => lebarLayar() < 700;
const jmlBulan = () => { const w = lebarLayar(); return w >= 1700 ? 12 : w >= 1100 ? 6 : 4; };

/* ---------- langkah berikutnya per akun-bulan ---------- */
const LANGKAH = {
  kosong: ['○', 'Belum ada koran', 'abu'], koran: ['!', '', 'merah'], kat: ['✎', 'Kategorikan', 'kuning'], pindah: ['⇄', 'Pindah', 'merah'], siap: ['◎', 'Siap dikunci', 'biru'], kunci: [null, 'Dikunci', 'hijau']
};
function langkah(d, akun, ym) {
  if (!d) return null;
  if (!d.id) return { k: 'kosong' };
  const st = (X.stTrx || {})[d.id] || {}, isu = (X.isu[akun + '|' + ym] || {}).isu || 0;
  if (d.status === 'dikunci') return st.belum ? { k: 'kat', n: st.belum } : { k: 'kunci' };
  if (!['lengkap', 'dikunci'].includes(d.status)) return { k: 'koran', teks: ST_KORAN[d.status][1] };
  if (st.belum) return { k: 'kat', n: st.belum };
  if (isu) return { k: 'pindah', n: isu };
  return { k: 'siap' };
}
function pillLangkah(L, a, w) {
  if (!L) return '<span class="kv2-kosong">—</span>';
  const c = LANGKAH[L.k], teks = L.k === 'koran' ? L.teks : L.k === 'kat' ? 'Kategorikan ' + L.n : L.k === 'pindah' ? 'Pindah ' + L.n + ' isu' : c[1];
  return badge(L.k === 'kunci' ? IK.kunci : c[0], teks, c[2], a || '', '', w === undefined ? 1 : w);
}
const RING = [['kat', '✎', 'Kategorikan', 'kuning'], ['koran', '!', 'Koran bermasalah', 'merah'], ['pindah', '⇄', 'Pindah isu', 'merah'], ['siap', '◎', 'Siap dikunci', 'biru'], ['kunci', null, 'Dikunci', 'hijau'], ['kosong', '○', 'Belum ada koran', 'abu']];
function hitungLangkah(thn, akunL) {
  const n = {}; akunL.forEach((a) => BULAN.forEach((_, i) => { const ym = thn + String(i + 1).padStart(2, '0'), L = langkah(sel(a, ym), a, ym); if (L) n[L.k] = (n[L.k] || 0) + 1; }));
  return n;
}

/* ---------- header & sub-bilah ---------- */
function vBar() {
  const hp = diHP2(), tab = (v, l) => '<button class="kv-tab' + (S.view === v ? ' on' : '') + '" data-a="view" data-v="' + v + '">' + l + '</button>';
  const C = S.D ? KVB.cek(S.D) : [], gagal = C.filter((c) => !c.ok).length;
  const cek = '<button class="kv2-cek ' + (gagal ? 'p-merah' : 'p-hijau') + ' pill st" data-a="cekBuka2" title="Cek lolos uji Konversi-B">' + (gagal ? '! Cek uji · ' + gagal : '✓ Cek uji') + '</button>';
  const st = ANTRI.jalan ? pill('Mengirim ' + ANTRI.L.length + '…', 'biru') : ANTRI.L.length ? '<button class="btn" data-a="' + (S.perluMasuk ? 'masuk' : 'antriCoba') + '" style="color:var(--color-danger)">' + ANTRI.L.length + ' belum terkirim · ' + (S.perluMasuk ? 'masuk' : 'coba lagi') + '</button>' : '<button class="btn" data-a="sinkron" title="Baca ulang spreadsheet UJI">⟳ Sinkron</button>';
  const alat = st + '<button class="btn" data-a="tema" title="Ganti tema">' + (document.documentElement.classList.contains('dark') ? '☀ Terang' : '☾ Gelap') + '</button><button class="btn" data-a="mask" title="Samarkan nominal">' + (S.mask ? '◉ Tampilkan' : '◌ Samarkan') + '</button><button class="btn" data-a="kunci">Kunci</button>';
  if (hp) return '<header class="kv-hdr"><div class="kv-hrow"><div class="kv-brand"><b>Maalmizaniy</b> <span class="pill p-kuning">UJI</span></div><span class="kv-kanan">' + cek + '<button class="btn kv2-menu" data-a="menuHP" aria-label="Menu" aria-expanded="' + !!S.menuHP + '">☰</button></span></div>' +
    (S.menuHP ? '<div class="kv2-menupop">' + alat + '</div>' : '') + '</header>' + vSubbar();
  return '<header class="kv-hdr"><div class="kv-hrow"><div class="kv-brand"><b>Maalmizaniy</b>' + UJI + '<div class="kv-sub">' + esc((S.meta && S.meta.title) || '') + ' · ' + esc(BUILD) + '</div></div>' +
    '<nav class="kv-tabs">' + tab('konv', 'Konversi') + tab('akun', 'Akun &amp; saldo') + '</nav><span class="kv-kanan">' + cek + alat + '</span></div></header>' + vSubbar();
}
const filterAktif = () => !!(S.f.cari || S.f.masalah || S.f.st);
function vSubbar() {
  const hp = diHP2(), aktif = filterAktif();
  let isi = hp ? '<span class="kv-seg"><button class="' + (S.view === 'konv' ? 'on' : '') + '" data-a="view" data-v="konv">Konversi</button><button class="' + (S.view === 'akun' ? 'on' : '') + '" data-a="view" data-v="akun">Akun &amp; saldo</button></span>' : '';
  if (S.view === 'konv' && X.docs && X.docs.length) {
    const T = tahunAktif(), N = jmlBulan(), M = jendela();
    isi += '<span class="kv-seg"' + (hp ? ' style="margin-left:auto"' : '') + '>' + T.list.map((t) => '<button class="' + (t === T.thn ? 'on' : '') + '" data-a="thn" data-v="' + t + '">' + t + '</button>').join('') + '</span>';
    if (!hp) {
      if (N < 12) isi += '<span class="kv2-nav"><button class="btn" data-a="geser" data-v="-1" aria-label="Bulan sebelumnya"' + (M[0] <= 0 ? ' disabled' : '') + '>‹</button><b>' + BULAN[M[0]] + ' – ' + BULAN[M[M.length - 1]] + '</b><button class="btn" data-a="geser" data-v="1" aria-label="Bulan berikutnya"' + (M[M.length - 1] >= 11 ? ' disabled' : '') + '>›</button></span>';
      isi += '<label class="kv-cari">⌕<input type="search" data-i="fcari" value="' + esc(S.f.cari) + '" placeholder="Cari akun…" aria-label="Cari akun"></label>' +
        '<span class="kv-seg"><button class="' + (S.f.masalah ? '' : 'on') + '" data-a="fmasalah" data-v="0">Semua</button><button class="' + (S.f.masalah ? 'on' : '') + '" data-a="fmasalah" data-v="1">Perlu tindakan</button></span>' +
        (aktif ? '<span class="pill p-kuning kv-fa">FILTER AKTIF</span><button class="btn" data-a="fReset">Reset</button>' : '') + '<button class="btn pri" data-a="imporBaru" style="margin-left:auto">+ Impor koran</button>';
    }
  } else if (S.view === 'konv' && !hp) isi += '<button class="btn pri" data-a="imporBaru" style="margin-left:auto">+ Impor koran</button>';
  else if (S.view === 'akun' && !hp) isi += '<label class="kv-cari">⌕<input type="search" data-i="fcari" value="' + esc(S.f.cari) + '" placeholder="Cari akun…" aria-label="Cari akun"></label>' + (S.f.cari ? '<span class="pill p-kuning kv-fa">FILTER AKTIF</span><button class="btn" data-a="fReset">Reset</button>' : '');
  return isi ? '<div class="kv-filter' + (aktif && S.view === 'konv' ? ' aktif' : '') + '"><div class="kv-frow">' + isi + '</div></div>' : '';
}
/* jendela bulan yang tampil (indeks 0..11) */
function jendela() {
  const N = jmlBulan(), T = tahunAktif(); if (N >= 12) return BULAN.map((_, i) => i);
  if (S.mulai == null || S.mulaiThn !== T.thn) { const ada = X.docs.filter((d) => d.rekon.slice(0, 4) === T.thn).map((d) => +d.rekon.slice(4) - 1); const akhir = ada.length ? Math.max(...ada) : 11; S.mulai = Math.max(0, akhir - N + 1); S.mulaiThn = T.thn; }
  S.mulai = Math.min(Math.max(0, S.mulai), 12 - N);
  return Array.from({ length: N }, (_, i) => S.mulai + i);
}

/* ---------- halaman Konversi ---------- */
function vKonversi() {
  if (!X.docs.length) return '<section class="card pad kv-kepala"><div><b class="kv-judul">Belum ada koran di spreadsheet UJI</b><div class="t-muted">Mulai dari impor koran PDF/CSV. Setelah lolos validasi, baris koran langsung dikategorikan.</div></div>' + (diHP2() ? '' : '<span class="kv-kanan"><button class="btn pri" data-a="imporBaru">+ Impor koran</button></span>') + '</section>';
  if (diHP2()) return vKonversiHP();
  const D = S.D, T = tahunAktif(), M = jendela(), q = S.f.cari.trim().toLowerCase();
  const ymOf = (i) => T.thn + String(i + 1).padStart(2, '0');
  const cocokSt = (a, i) => { const L = langkah(sel(a, ymOf(i)), a, ymOf(i)); return !S.f.st || (L && L.k === S.f.st); };
  const perlu = (a, i) => { const L = langkah(sel(a, ymOf(i)), a, ymOf(i)); return L && ['koran', 'kat', 'pindah'].includes(L.k); };
  const semua = akunKoran(), AK = semua.filter((a) => (!q || a.toLowerCase().includes(q)) && (!S.f.masalah || BULAN.some((_, i) => perlu(a, i))) && (!S.f.st || BULAN.some((_, i) => cocokSt(a, i))));
  const n = hitungLangkah(T.thn, semua);
  let h = vLama();
  h += '<div class="kv2-ring"><span class="t-muted">Langkah berikutnya ' + T.thn + ':</span>' + RING.filter((r) => n[r[0]]).map((r) => badge(r[1] || IK.kunci, '<b>' + n[r[0]] + '</b>&nbsp;' + r[2], S.f.st && S.f.st !== r[0] ? 'abu' : r[3], 'data-a="fst" data-v="' + r[0] + '"', 'Tampilkan hanya: ' + r[2])).join('') + '</div>';
  h += '<section class="card kv2-kartu-kisi"><table class="kv2-kisi"><colgroup><col class="kv2-colakun">' + M.map(() => '<col>').join('') + '</colgroup><thead><tr><th>Akun</th>' + M.map((i) => '<th>' + BULAN[i] + ' ' + T.thn + '</th>').join('') + '</tr></thead><tbody class="' + (S.anim.data ? 'kv-ganti' : '') + '">' +
    (AK.length ? '' : '<tr><td colspan="' + (M.length + 1) + '" class="empty">Tidak ada akun yang cocok dengan filter.</td></tr>') +
    AK.map((a) => '<tr><td><button class="kv2-akunbtn" data-a="lAkunBuka" data-v="' + esc(a) + '">' + logoAkun(a, 34) + '<span><b>' + esc(a) + '</b><small>' + esc(JENIS[(D.akunBy[a] || {}).jenis] || '') + '</small></span></button></td>' +
      M.map((i) => { const ym = ymOf(i), d = sel(a, ym), L = langkah(d, a, ym), st = d && d.id ? (X.stTrx || {})[d.id] || {} : null, redup = S.f.st && !(L && L.k === S.f.st);
        if (!L) return '<td><span class="kv2-kosong">—</span></td>';
        const kecil = st ? d.baris + ' baris' + (st.belum ? ' · ' + st.belum + ' belum' : '') : 'belum diimpor';
        return '<td' + (redup ? ' class="kv2-redup"' : '') + '>' + (d.id ? '<button class="kv2-sel" data-a="dokBuka" data-v="' + esc(d.id) + '" title="' + esc(a + ' · ' + MZ.ymLabel(ym)) + '">' : '<div class="kv2-sel">') + pillLangkah(L) + '<small>' + kecil + '</small>' + (d.id ? '</button>' : '</div>') + '</td>'; }).join('') + '</tr>').join('') +
    '</tbody></table></section>';
  return h;
}
function vKonversiHP() {
  const D = S.D, T = tahunAktif(), AK = akunKoran(), n = hitungLangkah(T.thn, AK), isu = (n.koran || 0) + (n.pindah || 0);
  const terakhir = (a) => { for (let i = 11; i >= 0; i--) { const ym = T.thn + String(i + 1).padStart(2, '0'), d = sel(a, ym); if (d && d.id) return { d, ym }; } return null; };
  return vLama() + '<div class="kv2-ring">' + (n.kat ? badge('✎', '<b>' + n.kat + '</b>&nbsp;Kategorikan', 'kuning') : '') + (isu ? badge('!', '<b>' + isu + '</b>&nbsp;Isu', 'merah') : '') + (n.kunci ? badge(IK.kunci, '<b>' + n.kunci + '</b>&nbsp;Dikunci', 'hijau') : '') + '</div>' +
    '<section class="card kv2-list">' + AK.map((a) => { const t = terakhir(a); return '<button class="kv2-baris" data-a="lAkunBuka" data-v="' + esc(a) + '">' + logoAkun(a, 40) + '<span class="isi"><b>' + esc(a) + '</b><small>' + esc(JENIS[(D.akunBy[a] || {}).jenis] || '') + (t ? ' · ' + MZ.ymLabel(t.ym, 1) : '') + '</small></span>' + (t ? pillLangkah(langkah(t.d, a, t.ym)) : pillLangkah({ k: 'kosong' })) + '</button>'; }).join('') + '</section>' +
    '<div class="kv2-info">ⓘ <span>Di HP Konversi hanya untuk melihat. Impor dan kategorikan di laptop atau iPad.</span></div>';
}

/* ---------- laci akun (12 bulan tahun terpilih) ---------- */
function vLaciAkun() {
  const D = S.D, a = S.lAkun, T = tahunAktif(), hp = diHP2(), ak = D.akunBy[a] || {};
  const bln = BULAN.map((_, i) => T.thn + String(i + 1).padStart(2, '0')), ada = bln.map((m) => sel(a, m)).filter((d) => d && d.id);
  const belum = ada.filter((d) => d.status !== 'dikunci' && ((X.stTrx || {})[d.id] || {}).belum), nBelum = belum.reduce((s, d) => s + X.stTrx[d.id].belum, 0), nK = ada.filter((d) => d.status === 'dikunci').length, bisaK = ada.filter((d) => d.status !== 'dikunci' && d.cocok).length;
  const urut = hp ? bln.slice().reverse() : bln;
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="lAkunTutup"></div><aside class="drawer kv-laci kv2-laci' + S.drAnim + '" role="dialog" aria-label="' + esc(a) + '"><div class="dr-h kv2-lh">' + (hp ? '<button class="ib" data-a="lAkunTutup" aria-label="Kembali">‹</button>' : '') + logoAkun(a, 42) + '<div style="flex:1;min-width:0"><b class="kv-judul">' + esc(a) + '</b><div class="t-muted">' + esc(JENIS[ak.jenis] || '') + ' · ' + T.thn + ' · ' + ada.length + ' koran</div></div>' + (hp ? '' : '<button class="ib" data-a="lAkunTutup" aria-label="Tutup">✕</button>') + '</div>' +
    '<div class="dr-s kv2-ls"><table class="tb kv2-bulan"><colgroup><col>' + (hp ? '' : '<col class="kv2-colnum">') + '<col class="kv2-colpill"></colgroup><thead><tr><th>Bulan</th>' + (hp ? '' : '<th class="r">Saldo akhir (Rp)</th>') + '<th>Langkah berikutnya</th></tr></thead><tbody>' +
    urut.map((m) => { const d = sel(a, m), L = langkah(d, a, m); if (!L && !d) return '<tr class="kv2-mati"><td>' + esc(MZ.ymLabel(m)) + '</td>' + (hp ? '' : '<td></td>') + '<td><span class="kv2-kosong">—</span></td></tr>';
      return '<tr' + (d && d.id ? ' class="click" data-a="dokBuka" data-v="' + esc(d.id) + '"' : '') + '><td><b>' + esc(MZ.ymLabel(m)) + '</b><div class="t-muted">' + (d && d.id ? d.baris + ' baris' + (hp ? ' · ' + rp(d.saldoAkhir) : '') : 'belum diimpor') + '</div></td>' + (hp ? '' : '<td class="r num">' + (d && d.id ? rp(d.saldoAkhir) : '') + '</td>') + '<td>' + pillLangkah(L) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
    (hp ? '' : '<div class="catft kv2-lf">' + (nK === ada.length && ada.length ? '<button class="btn" data-a="kunciAkun" data-v="' + esc(a) + '" data-k="0">Buka semua kunci</button>' : '<button class="btn" data-a="kunciAkun" data-v="' + esc(a) + '" data-k="1"' + (bisaK ? '' : ' disabled title="belum ada bulan yang siap dikunci"') + '>Kunci semua yang siap (' + bisaK + ')</button>') +
      (nBelum ? '<button class="btn pri" data-a="trxMulaiW" data-docs="' + esc(belum.map((d) => d.id).join(',')) + '">✎ Kategorikan ' + nBelum + ' baris (' + belum.length + ' bulan)</button>' : '') + '</div>') + '</aside>';
}

/* ---------- laci akun-bulan ---------- */
function vLaciAB() {
  const B = KV.baris(S.D, S.dok); if (!B) { S.dok = null; return ''; }
  const d = B.dok, hp = diHP2(), kunci = d.status === 'dikunci', s = d.simpan, st = (X.stTrx || {})[d.id] || { baris: d.baris, belum: 0, sudah: 0 }, P = KV.pindahDi(X.pindah, d.akun, d.rekon), isu = P.filter((p) => p.status !== 'lengkap').length;
  const L = langkah(d, d.akun, d.rekon), tab = S.dokTab || (L.k === 'koran' ? 'dok' : L.k === 'pindah' ? 'pindah' : 'baris');
  const langkahKartu = (no, j, isi, t) => '<button class="kv2-st' + (tab === t ? ' aktif' : '') + '" data-a="dokTab" data-v="' + t + '"><span>' + no + ' · ' + j + '</span>' + isi + '</button>';
  const step = '<div class="kv2-step">' + langkahKartu(1, 'Koran', badge(ST_KORAN[d.status][0], ST_KORAN[d.status][1], ST_KORAN[d.status][2], '', '', 1), 'dok') +
    langkahKartu(2, 'Kategori', st.belum ? badge('✎', st.belum + ' dari ' + st.baris + ' belum', 'kuning', '', '', 1) : badge('✓', 'Semua ' + st.baris + ' baris', 'hijau', '', '', 1), 'baris') +
    langkahKartu(3, 'Pindah', !P.length ? badge('⇄', 'Tidak ada', 'abu', '', '', 1) : isu ? badge('⇄', isu + ' isu', 'merah', '', '', 1) : badge('⇄', P.length + ' lengkap', 'abu', '', '', 1), 'pindah') +
    '<div class="kv2-st"><span>4 · Kunci</span>' + (kunci ? badge(IK.kunci, 'Dikunci', 'hijau', '', '', 1) : badge(IK.buka, 'Terbuka', 'abu', '', '', 1)) + '</div></div>';
  const tabs = '<div class="kv2-lt" role="tablist"><button class="' + (tab === 'baris' ? 'on' : '') + '" data-a="dokTab" data-v="baris">Baris koran · ' + d.baris + '</button><button class="' + (tab === 'pindah' ? 'on' : '') + '" data-a="dokTab" data-v="pindah">Pindah · ' + P.length + '</button><button class="' + (tab === 'dok' ? 'on' : '') + '" data-a="dokTab" data-v="dok">Dokumen</button></div>';
  let isi = '';
  if (tab === 'baris' && hp) isi = '<div class="kv2-hpbaris">' + B.rows.map((r) => '<div class="kv2-hpb"><div class="kv-cb"><span>' + esc(r.cb) + '</span></div><div class="kv2-hpb2"><span class="t-muted">' + esc(MZ.tglLabel(r.tgl).replace(/ \d{4}$/, '')) + '</span>' + selTrx(r.id) + '<b class="num ' + (r.kredit ? 'in' : '') + '">' + (r.kredit ? '+' + rp(r.kredit) : '−' + rp(r.debet)) + '</b></div></div>').join('') + '</div>';
  else if (tab === 'baris') isi = '<table class="tb kv-beku kv2-tb"><colgroup><col class="kv2-coltgl"><col><col class="kv2-colnum"><col class="kv2-colsubj"></colgroup><thead><tr><th>Tgl</th><th>Catatan bank</th><th class="r">Jumlah (Rp)</th><th>Subjek</th></tr></thead><tbody>' +
    B.rows.map((r) => '<tr><td>' + esc(MZ.tglLabel(r.tgl).replace(/ \d{4}$/, '')) + '</td><td class="kv-cb"><span title="' + esc(r.cb) + '">' + esc(r.cb) + '</span></td><td class="r num ' + (r.kredit ? 'in' : '') + '">' + (r.kredit ? '+' + rp(r.kredit) : '−' + rp(r.debet)) + '</td><td>' + selTrx(r.id) + '</td></tr>').join('') + '</tbody></table>';
  else if (tab === 'pindah') isi = P.length ? '<table class="tb kv-beku kv2-tb"><colgroup><col><col class="kv2-colnum"><col class="kv2-colpill"></colgroup><thead><tr><th>Pindah</th><th class="r">Jumlah (Rp)</th><th>Status</th></tr></thead><tbody>' +
    P.map((p) => { const S2 = ST_PINDAH[p.status], ini = p.dari === d.akun ? p.kKeluar : p.kMasuk, lawanK = p.dari === d.akun ? p.kMasuk : p.kKeluar, lawan = p.dari === d.akun ? p.ke : p.dari;
      return '<tr><td><b>' + esc(p.dari) + ' → ' + esc(p.ke) + '</b><div class="t-muted kv-cb"><span>' + esc(ini ? MZ.tglLabel(ini.tgl) + ' · ' + ini.cb : '') + '</span></div>' + (lawanK ? '<button class="btn kv2-mini" data-a="dokBuka" data-v="' + esc(lawanK.doc) + '">Buka koran ' + esc(lawan) + ' ›</button>' : '<div class="t-warn" style="font-size:var(--fs-small)">' + (S.D.koranAkun[lawan] ? 'menunggu koran ' + esc(lawan) : esc(lawan) + ' tanpa koran') + '</div>') + '</td><td class="r num">' + rp(p.jml) + '</td><td>' + badge(S2[0], S2[1], S2[2], '', '', 1) + '</td></tr>'; }).join('') + '</tbody></table>'
    : '<div class="empty">Tidak ada pindah antar akun di koran ini.</div>';
  else isi = '<table class="tb kv2-tb"><thead><tr><th></th><th class="r">Saldo awal</th><th class="r">+ Kredit</th><th class="r">− Debet</th><th class="r">= Saldo akhir</th></tr></thead><tbody><tr><td>Baris koran</td><td class="r num">' + rp(d.saldoAwal) + '</td><td class="r num in">' + rp(d.kredit) + '</td><td class="r num">' + rp(d.debet) + '</td><td class="r num"><b>' + rp(d.saldoAkhir) + '</b></td></tr>' +
    (s ? '<tr><td>Sheet Dokumen</td><td class="r num">' + rp(s.saldoAwal) + '</td><td class="r num">' + rp(s.kredit) + '</td><td class="r num">' + rp(s.debet) + '</td><td class="r num ' + (d.cocok ? '' : 't-err') + '"><b>' + rp(s.saldoAkhir) + '</b></td></tr>' : '') + '</tbody></table>' +
    '<dl class="kv2-dl"><dt>File</dt><dd>' + esc(d.file) + '</dd><dt>Format</dt><dd>' + esc(d.pola) + '</dd><dt>Diimpor</dt><dd>' + esc((s && s.diimpor) || '—') + '</dd><dt>Dikunci</dt><dd>' + esc((s && s.dikunci) || '—') + '</dd><dt>Status</dt><dd>' + esc(KV.LABEL[d.status][0]) + '</dd></dl>';
  // aksi: tombol utama = langkah berikutnya; yang jarang di menu ⋯
  const H = KV.rencanaHapus(S.D, d.id), utama = kunci ? '' : st.belum ? '<button class="btn pri" data-a="dokTrx" data-v="' + esc(d.id) + '">✎ Kategorikan ' + st.belum + ' baris</button>' : isu && tab !== 'pindah' ? '<button class="btn pri" data-a="dokTab" data-v="pindah">⇄ Lihat ' + isu + ' isu pindah</button>' : '';
  const kunciBtn = '<button class="btn' + (!kunci && !st.belum && !isu && d.cocok ? ' pri' : '') + '" data-a="kunciDok" data-v="' + esc(d.id) + '"' + (!kunci && (st.belum || !d.cocok) ? ' disabled title="' + (st.belum ? 'kategorikan semua baris dulu' : 'saldo belum cocok dengan sheet Dokumen') + '"' : '') + '>' + (kunci ? 'Buka kunci' : 'Kunci') + '</button>';
  const lagi = S.dokLagi ? '<div class="kv2-lagi" role="menu"><button data-a="timpa" data-v="' + esc(d.id) + '"' + (kunci ? ' disabled' : '') + '>Timpa dengan koran baru…</button><button data-a="dokKosong" data-v="' + esc(d.id) + '"' + (kunci || !st.sudah ? ' disabled' : '') + '>Kosongkan transaksi (uji ulang)…</button><button data-a="hapusImpor" data-v="' + esc(d.id) + '"' + (H.alasan.length ? ' disabled title="' + esc(H.alasan.join(' ')) + '"' : '') + ' class="bahaya">Hapus impor…</button>' + (H.alasan.length ? '<small>' + esc(H.alasan[0]) + '</small>' : '') + '</div>' : '';
  const kembali = (S.dokStack || []).length ? 'koran sebelumnya' : S.lAkun ? S.lAkun : S.cekL ? 'Cek uji' : '';
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="dokTutup"></div><aside class="drawer kv-laci kv2-laci' + S.drAnim + '" role="dialog" aria-label="' + esc(d.akun + ' ' + MZ.ymLabel(d.rekon)) + '">' +
    '<div class="dr-h kv2-lh">' + (hp || kembali ? '<button class="ib" data-a="dokTutup" aria-label="Kembali" title="' + esc(kembali ? 'Kembali ke ' + kembali : 'Kembali') + '">‹</button>' : '') + logoAkun(d.akun, 42) + '<div style="flex:1;min-width:0"><b class="kv-judul">' + esc(d.akun) + ' · ' + esc(MZ.ymLabel(d.rekon)) + '</b><div class="t-muted ell">' + d.baris + ' baris · saldo akhir ' + rp(d.saldoAkhir) + '</div></div>' + (hp ? '' : pillLangkah(L) + '<button class="ib" data-a="dokTutupSemua" aria-label="Tutup">✕</button>') + '</div>' +
    step + tabs + '<div class="dr-s kv2-ls">' + isi + '</div>' +
    (hp ? '' : '<div class="catft kv2-lf"><span class="kv2-lagiw"><button class="btn" data-a="dokLagi" aria-expanded="' + !!S.dokLagi + '">⋯ Lainnya</button>' + lagi + '</span>' + kunciBtn + utama + '</div>') + '</aside>';
}

/* ---------- laci Cek uji ---------- */
function vCekLaci() {
  const C = KVB.cek(S.D), lolos = C.every((c) => c.ok);
  const docOf = (e) => e.doc || (X.docs.find((d) => d.akun === e.akun && e.tgl && d.rekon === MZ.ymOfTgl(e.tgl)) || {}).id || '';
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="cekTutup"></div><aside class="drawer kv-laci kv2-laci' + S.drAnim + '" role="dialog" aria-label="Cek uji"><div class="dr-h kv2-lh">' + (diHP2() ? '<button class="ib" data-a="cekTutup" aria-label="Kembali">‹</button>' : '') + '<div style="flex:1;min-width:0"><b class="kv-judul">Cek lolos uji Konversi-B</b><div class="t-muted">dihitung ulang dari sheet UJI · ' + S.D.konv.length + ' baris koran · ' + S.D.trx.length + ' transaksi</div></div>' +
    (lolos ? badge('✓', 'Lolos', 'hijau') : badge('!', C.filter((c) => !c.ok).length + ' belum', 'merah')) + (diHP2() ? '' : '<button class="ib" data-a="cekTutup" aria-label="Tutup">✕</button>') + '</div><div class="dr-s kv2-ls">' + vLama() +
    C.map((c) => { const op = S.cekBuka === c.id && !c.ok;
      return '<div class="kv2-cekrow"><div>' + (c.ok ? badge('✓', 'Lolos', 'hijau', '', '', 1) : badge('!', c.n + ' masalah', c.id === 'lengkap' ? 'kuning' : 'merah', '', '', 1)) + '</div><div><b>' + esc(c.judul) + '</b><div class="t-muted">' + c.total + ' diperiksa' + (c.info ? ' · ' + esc(c.info) : '') + '</div></div>' + (c.ok ? '' : '<button class="btn" data-a="cekBuka" data-v="' + c.id + '">' + (op ? 'Tutup' : 'Lihat') + '</button>') + '</div>' +
        (op ? '<table class="tb kv2-tb kv2-cekisi"><colgroup><col style="width:130px"><col><col class="kv2-colnum"><col style="width:28px"></colgroup><tbody>' + c.contoh.map((e) => { const id = docOf(e); return '<tr' + (id ? ' class="click" data-a="dokBuka" data-v="' + esc(id) + '"' : '') + '><td><b>' + esc(e.akun) + '</b><div class="t-muted">' + (e.tgl ? esc(MZ.tglLabel(e.tgl)) : esc(e.cb)) + '</div></td><td class="kv-cb"><span>' + esc(e.tgl ? e.cb : '') + '</span><div class="t-err" style="font-size:var(--fs-small)">' + esc(e.teks) + '</div></td><td class="r num">' + rp(e.jml) + '</td><td class="r">' + (id ? '›' : '') + '</td></tr>'; }).join('') + '</tbody></table>' + (c.n > c.contoh.length ? '<div class="t-muted" style="padding:6px 0 12px">… dan ' + (c.n - c.contoh.length) + ' lainnya</div>' : '') : ''); }).join('') +
    vDiagMerchant() + (S.statB ? vStatSesi() : '') + '</div></aside>';
}

function vDiagMerchant() {
  const g = KVB.diagMerchant(S.D); if (!g.total) return '<div class="kv2-cekrow"><div>' + badge('ⓘ', 'Merchant kosong', 'kuning', '', '', 1) + '</div><div><b>Sheet Merchant UJI kosong</b><div class="t-muted">Tanpa riwayat, kategori otomatis datang dari kata kunci/nama merchant. Salin sheet Merchant asli ke UJI.</div></div></div>';
  const isu = g.hilang + g.bentrok;
  return '<div class="kv2-cekrow"><div>' + badge('ⓘ', isu ? isu + ' perlu dirapikan' : 'Merchant ' + g.total, isu ? 'kuning' : 'abu', '', '', 1) + '</div><div><b>Sheet Merchant (bahan kategori tanpa riwayat)</b><div class="t-muted">' + g.total + ' merchant · ' + g.tanpaKata + ' tanpa kata kunci (namanya dipakai sebagai kata kunci bila subjeknya satu) · ' + g.hilang + ' subjeknya tidak ada di Anggaran UJI · ' + g.bentrok + ' kata kunci bentrok' + (g.contohHilang.length ? '<br>Contoh subjek hilang: ' + esc(g.contohHilang.join(', ')) : '') + '</div></div></div>';
}
/* ---------- wizard impor: Unggah → Periksa koran → Kategorikan → Simpan ---------- */
function langkahWiz() { return S.trx ? 3 : S.imp && (S.imp.docs.length || S.imp.tabel.length) ? 2 : 1; }
function vWizard() {
  const n = langkahWiz(), J = ['Unggah', 'Periksa koran', 'Kategorikan', 'Simpan'], hp = diHP2();
  const lk = J.map((j, i) => '<span class="' + (i + 1 < n ? 'sdh' : i + 1 === n ? 'on' : '') + '"><i>' + (i + 1 < n ? '✓' : i + 1) + '</i>' + (hp && i + 1 !== n ? '' : j) + '</span>').join('<b aria-hidden="true">—</b>');
  const judul = S.wiz && S.wiz.judul ? S.wiz.judul : n === 3 && !S.wiz.impor ? 'Kategorikan' : 'Impor koran';
  const badan = n === 3 ? vTinjauB() : vImpor();
  return '<div class="kv2-wiz' + (S.wizAnim ? ' anim' : '') + '" role="dialog" aria-label="' + esc(judul) + '"><div class="kv2-wh"><b class="kv2-wj">' + esc(judul) + '</b><div class="kv2-langkah">' + lk + '</div><button class="btn" data-a="wizTutup">✕ Tutup</button></div><div class="kv2-wb">' + badan + '</div></div>';
}

/* ---------- akun & saldo di HP: daftar ---------- */
function vAkunHP() {
  const D = S.D, ym = X.bulan[X.bulan.length - 1];
  return '<section class="card kv2-list">' + D.akun.slice().sort((x, y) => x.urutan - y.urutan).map((a) => { const sd = ym && X.saldo[a.nama] ? X.saldo[a.nama].per[ym] : null;
    return '<button class="kv2-baris" data-a="akunForm" data-v="' + esc(a.nama) + '">' + logoAkun(a.nama, 40) + '<span class="isi"><b>' + esc(a.nama) + '</b><small>' + esc(JENIS[a.jenis] || a.tipe) + (a.aktif === false ? ' · tidak aktif' : '') + '</small></span><span class="num kv2-kn"><b>' + (sd != null ? rp(sd) : '—') + '</b><small>' + (ym ? esc(MZ.ymLabel(ym, 1)) : '') + '</small></span></button>'; }).join('') + '</section>';
}

/* ---------- aksi v2 ---------- */
Object.assign(A, {
  menuHP() { S.menuHP = !S.menuHP; },
  geser(el) { S.mulai = (S.mulai || 0) + (+el.dataset.v) * jmlBulan(); S.anim.data = true; },
  fst(el) { S.f.st = S.f.st === el.dataset.v ? '' : el.dataset.v; S.anim.data = true; },
  lAkunBuka(el) { S.lAkun = el.dataset.v; S.dok = null; S.dokStack = []; },
  lAkunTutup() { S.lAkun = null; },
  cekBuka2() { S.cekL = true; S.menuHP = false; },
  cekTutup() { S.cekL = false; S.cekBuka = ''; },
  dokBuka(el) { if (S.dok && S.dok !== el.dataset.v) (S.dokStack = S.dokStack || []).push(S.dok); S.dok = el.dataset.v; S.dokTab = ''; S.dokLagi = false; },
  dokTutup() { S.dokLagi = false; S.dokTab = ''; S.dok = (S.dokStack || []).pop() || null; },
  dokTutupSemua() { S.dokLagi = false; S.dokTab = ''; S.dok = null; S.dokStack = []; },
  dokTab(el) { S.dokTab = el.dataset.v; },
  dokLagi() { S.dokLagi = !S.dokLagi; },
  imporBaru() { S.imp = S.imp || impBaru(); S.wiz = { impor: true }; S.wizAnim = true; pilihFile(null); },
  timpa(el) { S.dokLagi = false; S.imp = impBaru(); S.wiz = { impor: true, judul: 'Timpa koran ' + el.dataset.v.replace(/^KV-/, '') }; S.wizAnim = true; pesan('Pilih file koran pengganti. Gerbang validasi tetap berlaku: saldo harus menyambung ke bulan sebelum & sesudahnya.'); pilihFile(el.dataset.v); },
  dokTrx(el) { S.wiz = {}; S.wizAnim = true; trxMulai(el.dataset.v); if (!S.trx) S.wiz = null; },
  trxMulaiW(el) { S.wiz = {}; S.wizAnim = true; trxMulai(el.dataset.docs); if (!S.trx) S.wiz = null; },
  async wizTutup() {
    if (S.trx) { if (!await tanya('Tutup tanpa menyimpan?', 'Keputusan kategori yang belum disimpan akan hilang. Koran yang sudah tersimpan tetap ada; barisnya muncul sebagai "✎ Kategorikan" di kisi.', 'Tutup', true)) return; S.trx = null; S.pk = null; buangAngBaru(); }
    else if (S.imp && (S.imp.docs.length || S.imp.tabel.length)) { if (!await tanya('Batalkan impor?', 'File yang belum disimpan akan dibuang.', 'Batalkan impor', true)) return; S.imp = null; }
    else S.imp = null;
    S.wiz = null;
  }
});
let rzT; window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (S.scr === 'app') render(); }, 150); });
