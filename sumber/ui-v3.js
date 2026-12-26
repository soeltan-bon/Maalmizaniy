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
  kembali: SVG('<path d="M15 18l-6-6 6-6"/>', 16), sampah: SVG('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>', 16), kalender: SVG('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', 16)
};

/* ---------- periode (header) ---------- */
function yaAktif() { const T = tahunAktif(); if (S.bln) return T.thn + S.bln; const ada = X.bulan.filter((m) => m.slice(0, 4) === T.thn); return ada.length ? ada[ada.length - 1] : T.thn + '12'; }
/* panah periode: bulan dipilih → geser bulan (boleh lintas tahun, selama tahunnya punya koran); "Semua bulan" → geser tahun */
const ymTambah = (ym, n) => { let y = +ym.slice(0, 4), m = +ym.slice(4) + n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return y + String(m).padStart(2, '0'); };
const rvDok = () => (S.view === 'review' && S.trx ? X.docs.find((x) => x.id === S.trx.doc) : null);
const sesamaAkun = (d) => X.docs.filter((x) => x.akun === d.akun).sort((p, r) => p.rekon.localeCompare(r.rekon));
/* review dibuka → periode header ikut bulan koran itu (dan sebaliknya: periode header menggeser koran akun yang sama) */
function rvPeriode() { const d = S.trx && X.docs.find((x) => x.id === S.trx.doc); if (d && d.rekon) { S.thn = d.rekon.slice(0, 4); S.bln = d.rekon.slice(4); } }
function perGeser(T, n) {
  const d = rvDok();
  if (d) { const L = sesamaAkun(d), t = L[L.findIndex((x) => x.id === d.id) + n]; return t ? { id: t.id, thn: t.rekon.slice(0, 4), bln: t.rekon.slice(4), lab: d.akun + ' ' + MZ.ymLabel(t.rekon) } : null; }
  if (!S.bln) { const t = T.list[T.list.indexOf(T.thn) + n]; return t ? { thn: t, bln: '', lab: 'Semua bulan ' + t } : null; }
  const ym = ymTambah(T.thn + S.bln, n); return T.list.includes(ym.slice(0, 4)) ? { thn: ym.slice(0, 4), bln: ym.slice(4), lab: MZ.ymLabel(ym) } : null;
}
function periodeY() { const ya = yaAktif(); return S.bln ? [ya] : BULAN.map((_, i) => ya.slice(0, 4) + String(i + 1).padStart(2, '0')).filter((m) => m <= ya); }

/* ---------- langkah per akun-bulan (status di laci koran & tabel akun) ---------- */
function langkah(d, akun, ym) {
  if (!d || !d.id) return null;
  const st = (X.stTrx || {})[d.id] || {}, isu = (X.isu[akun + '|' + ym] || {}).isu || 0;
  if (d.status === 'dikunci') return st.belum ? { k: 'kat', n: st.belum } : { k: 'kunci' };
  if (!['lengkap', 'dikunci'].includes(d.status)) return { k: 'koran', teks: ST_KORAN[d.status][1] };
  if (st.belum) return { k: 'kat', n: st.belum };
  if (isu) return isu === (X.isu[akun + '|' + ym] || {}).tunggu ? { k: 'tunggu', n: isu } : { k: 'pindah', n: isu };
  return { k: 'siap' };
}
const LANGKAH = { koran: ['!', '', 'merah'], kat: ['✎', 'Kategorikan', 'kuning'], pindah: ['⇄', 'Pindah', 'merah'], tunggu: ['◷', 'Menunggu koran', 'kuning'], siap: ['◎', 'Siap dikunci', 'biru'], kunci: [null, 'Dikunci', 'hijau'] };
function pillLangkah(L, a, w) {
  if (!L) return '<span class="kv2-kosong">—</span>';
  const c = LANGKAH[L.k], teks = L.k === 'koran' ? L.teks : L.k === 'kat' ? 'Kategorikan ' + L.n : L.k === 'pindah' ? 'Pindah ' + L.n + ' isu' : L.k === 'tunggu' ? 'Tunggu koran ' + L.n : c[1];
  return badge(L.k === 'kunci' ? IK.kunci : c[0], teks, c[2], a || '', '', w === undefined ? 1 : w);
}

/* ---------- notifikasi (lonceng): hanya yang perlu ditindaklanjuti, tiap baris = tautan ----------
   satu baris per koran (masalah koran, pindah isu, cek uji yang gagal, belum dikategorikan dirangkum jadi satu),
   ditambah transaksi lama & sheet Merchant bila perlu dirapikan. Cek yang lolos tidak ditampilkan. */
const NOTIF_CEK = {};   // doc → [{ k, teks }] baris yang gagal cek uji (untuk saringan "Cek gagal" di review)
/* nominal di dalam teks keterangan ikut disamarkan */
const samarT = (t) => (S.mask ? String(t).replace(/(?:Rp\s?)?\d{1,3}(?:\.\d{3})+(?:,\d+)?/g, '•••••') : String(t));
const cekKunci = (e) => e.kvId || e.akun + '|' + e.tgl + '|' + MZ.norm(e.cb || '');
/* baris tersimpan yang layak diproses ulang: gagal cek uji, atau pindahnya bermasalah dan transaksinya belum sesuai mesin sekarang
   (menunggu koran lawan tetapi biaya transfernya beda, mis. top up GoPay lama tanpa biaya 1.000) */
const perluUlang = (I, x, p) => !!x.ada && bisaUbah(I, x) && (!!cekDi(I, x) || (!!p && (p.status !== 'menunggu' || (p.biaya || 0) !== (x.ada[0].biaya || 0))));
const cekDi = (I, x) => I.cekK && (I.cekK.get(x.kvId) || I.cekK.get(x.akun + '|' + x.tgl + '|' + MZ.norm(x.cb || '')));
const CEK_PENDEK = { nominal: ['≠', 'jumlah ≠ koran'], mutasi: ['≠', 'total ≠ mutasi koran'], pindah: ['⇄', 'pindah tak berpasangan'], subjek: ['?', 'subjek/akun tidak valid'], sementara: ['◷', 'sementara belum ditautkan'] };
/* dihitung sekali per keadaan data, bukan tiap layar digambar */
let NTF = null;
function daftarNotif() { const k = [S.D, X, S.cfg, S.notifMerch, MZ.hariIni()]; if (!NTF || k.some((v, i) => v !== NTF.k[i])) NTF = { k, L: hitungNotif(), C: KVB.cek(S.D) }; return NTF.L; }
function hitungNotif() {
  const D = S.D, out = [], P = KVB.pisah(D), C = KVB.cek(D), B = brs(), nB = brN();
  { const n = KV.rencanaPeriode(D).n; if (n) out.push({ w: 'kuning', judul: 'Bulan anggaran 25–24', c: [{ w: 'kuning', ikon: '◷', teks: n + ' transaksi lama masih memakai bulan kalender' }], a: 'periodeTerap', aksi: 'Sesuaikan' }); }
  if (nB) out.unshift({ w: 'merah', judul: B.kosong ? B.sisa.length + ' pindah perlu diputuskan' : S.cfg && S.cfg.susun ? 'Pindah belum tersusun' : 'Susun ulang semua pindah', c: [!B.kosong ? { w: 'merah', ikon: '⇄', teks: (B.info.pasang ? B.info.pasang + ' disambungkan' : '') + (B.info.sem ? (B.info.pasang ? ' · ' : '') + B.info.sem + ' catatan sementara dibuang' : '') || 'disusun dari koran' } : null, B.sisa.length ? { w: 'merah', ikon: '?', teks: B.sisa.length + ' perlu Anda putuskan' } : null].filter(Boolean), a: 'brBuka', aksi: B.kosong ? 'Putuskan' : 'Susun' });
  { const db = KVB.dobel(D), n = db.L.length + db.kunci.length; if (n) out.unshift({ w: 'merah', judul: n + ' baris koran tercatat dua kali', c: [{ w: 'merah', ikon: '⧉', teks: [...new Set(db.L.map((x) => x.k.akun).concat(db.kunci.map((k) => k.akun)))].join(', ') + ' — transaksinya ganda, saldo & total ikut dobel' }, db.kunci.length ? { w: 'kuning', ikon: '🔒', teks: db.kunci.length + ' di bulan terkunci — buka kuncinya dulu' } : null].filter(Boolean), a: 'dobelRapikan', aksi: db.L.length ? 'Hapus ganda' : 'Lihat' }); }
  if (KVK.siap(D) && !ANTRI.L.length) { const z = KVK.sisa(D, kkP()), yb = z.yatim.T.filter((o) => o.aksi === 'biar'); if (yb.length) out.unshift({ w: 'merah', judul: 'Tagihan kehilangan kategorinya', c: [{ w: 'merah', ikon: '?', teks: yb.map((o) => o.p.nama + ' ' + rp(o.c.jml)).slice(0, 4).join(', ') + ' — pilih ulang subjeknya' }], a: 'aNotif', v: yaAktif() + '|tagihan|', aksi: 'Lihat tagihan' }); if (z.n) out.unshift({ w: 'merah', judul: 'Kategori lama dan baru tercampur', c: [{ w: 'merah', ikon: '≠', teks: [z.lama.length ? z.lama.length + ' subjek lama' : '', z.label + z.hilang + z.nLama ? z.label + z.hilang + z.nLama + ' transaksi' : '', z.tagih ? z.tagih + ' tagihan' : '', z.merch ? z.merch + ' aturan merchant' : ''].filter(Boolean).join(' · ') || z.dobel + ' subjek dobel' }], a: 'kkBuka', aksi: 'Rapikan' }); }
  if (P.lama.length) out.push({ w: 'merah', judul: P.lama.length + ' transaksi lama di periode koran', c: [{ w: 'merah', ikon: '⧉', teks: 'akan dobel dengan transaksi dari koran UJI' }], a: 'hapusLama', aksi: 'Tinjau & hapus' });
  /* satu baris per akun (bukan per bulan), isinya pill seperti di tabel Akun: tiap pill membuka semua bulan akun itu yang terkena */
  const AK = {}, ak = (akun) => (AK[akun] = AK[akun] || { akun, c: [], merah: false }), pil = (o, w, ikon, teks, a, v, k) => { o.c.push({ w, ikon, teks, a, v, k }); if (w === 'merah') o.merah = true; };
  const blnT = (docs) => { const L = [...new Set(docs)].map((id) => (X.docs.find((d) => d.id === id) || {}).rekon).filter(Boolean).sort(); return L.length > 1 ? ' · ' + L.length + ' bulan' : L.length ? ' · ' + MZ.ymLabel(L[0], 1) : ''; };
  akunKoran().forEach((akun) => {
    const o = ak(akun), R = statusKoran(akun), dk = X.docs.filter((d) => d.akun === akun && !['lengkap', 'dikunci'].includes(d.status)), jn = {};
    dk.forEach((d) => (jn[d.status] = jn[d.status] || []).push(d.id));
    Object.keys(jn).forEach((st) => pil(o, st === 'belum-verif' ? 'kuning' : 'merah', '!', 'koran ' + ST_KORAN[st][1].toLowerCase() + blnT(jn[st]), R.koran ? 'rvStatus' : 'lKoranBuka', akun, R.koran ? 'koran' : ''));
    KV.kembar(D).dok.filter((x) => x.akun === akun).forEach((x) => pil(o, 'merah', '⧉', x.n + ' baris koran ada di dua file · ' + MZ.ymLabel((X.docs.find((d) => d.id === x.b) || {}).rekon || '', 1), 'rvBuka', x.b, ''));
    if (R.kat) pil(o, 'kuning', '✎', R.kat.n + ' baris belum dikategorikan' + blnT(R.kat.docs), 'rvStatus', akun, 'kat');
    if (R.tunggu) { const L = X.pindah.filter((p) => p.status === 'menunggu' && (p.kKeluar || p.kMasuk).akun === akun); pil(o, 'kuning', '◷', R.tunggu.n + ' pindah menunggu koran ' + [...new Set(L.map((p) => p.lawan))].join(', '), 'rvStatus', akun, 'tunggu'); }
  });
  // baris yang tercatat dua kali sudah punya notif sendiri (Hapus ganda) — tidak diulang sebagai pill nominal/mutasi
  const dbK = new Set(KVB.dobel(D).L.concat(KVB.dobel(D).kunci.map((k) => ({ k }))).map((x) => x.k.id)), dbD = new Set([...dbK].map((id) => D.konvBy[id] && D.konvBy[id].doc));
  C.filter((c) => !c.ok && CEK_PENDEK[c.id] && !(nB && ['pindah', 'sementara'].includes(c.id))).forEach((c) => {
    const by = {}; c.contoh.filter((e) => !(c.id === 'nominal' && dbK.has(e.kvId)) && !(c.id === 'mutasi' && dbD.has(e.doc))).forEach((e) => { const ym = e.tgl ? MZ.ymOfTgl(e.tgl) : '', doc = e.doc || (X.docs.find((d) => d.akun === e.akun && d.rekon === ym) || {}).id || '', z = by[e.akun] = by[e.akun] || { n: 0, docs: [] }; z.n++; if (doc) { z.docs.push(doc); (NOTIF_CEK[doc] = NOTIF_CEK[doc] || []).push({ k: cekKunci(e), teks: e.teks, cb: e.cb, tgl: e.tgl, jml: e.jml, akun: e.akun, trxId: e.trxId || '', kvId: e.kvId || '' }); } });
    Object.entries(by).forEach(([akun, z]) => { const d0 = z.docs.sort((p, q) => (X.docs.find((d) => d.id === p) || {}).rekon > (X.docs.find((d) => d.id === q) || {}).rekon ? 1 : -1)[0];
      pil(ak(akun), 'merah', CEK_PENDEK[c.id][0], z.n + (c.n > c.contoh.length ? '+' : '') + ' ' + CEK_PENDEK[c.id][1] + blnT(z.docs), d0 ? 'rvBuka' : 'lKoranBuka', d0 || akun, d0 ? 'cek' : ''); });
  });
  Object.values(AK).filter((o) => o.c.length).sort((p, q) => (q.merah - p.merah) || ((S.D.akunBy[p.akun] || {}).urutan || 99) - ((S.D.akunBy[q.akun] || {}).urutan || 99))
    .forEach((o) => { const c0 = o.c.find((x) => x.w === 'merah') || o.c[0]; out.push({ w: o.merah ? 'merah' : 'kuning', judul: o.akun, c: o.c, a: c0.a, v: c0.v, s: c0.a === 'rvBuka' ? c0.k : '', k: c0.a === 'rvStatus' ? c0.k : '', aksi: 'Lihat', logo: o.akun, pil: true }); });
  out.push(...notifA());
  out.push(...notifL());
  const g = KVB.diagMerchant(D), isuM = g.hilang + g.bentrok;
  if (!g.total || isuM) out.push({ w: 'kuning', judul: g.total ? 'Sheet Merchant perlu dirapikan' : 'Sheet Merchant UJI kosong', c: g.total ? [g.hilang ? { w: 'kuning', ikon: '?', teks: g.hilang + ' subjeknya tidak ada di Anggaran' } : null, g.bentrok ? { w: 'kuning', ikon: '⚑', teks: g.bentrok + ' kata kunci bentrok' } : null].filter(Boolean) : [{ w: 'kuning', ikon: 'ⓘ', teks: 'salin sheet Merchant asli ke UJI' }], a: 'notifMerch', aksi: S.notifMerch ? 'Tutup' : 'Rincian', merch: true });
  return out;
}
function vNotif() {
  const N = daftarNotif(), C = NTF.C, gagal = C.filter((c) => !c.ok).length, hp = diHP2(), nM = N.filter((n) => n.w === 'merah').length;
  const atr = (o) => 'data-a="' + o.a + '"' + (o.v ? ' data-v="' + esc(o.v) + '"' : '') + (o.a === 'rvBuka' && (o.s || o.k) ? ' data-s="' + (o.s || o.k) + '"' : '') + (o.a === 'rvStatus' && o.k ? ' data-k="' + o.k + '"' : '');
  const barisP = (n) => '<div class="kv5-nr kv5-np kv5-' + n.w + '">' + logoAkun(n.logo, 32) + '<span class="kv5-nt"><b class="ell">' + esc(n.judul) + '</b><span class="kv5-npl">' + n.c.map((c) => '<button class="kv5-pl kv5-' + c.w + '" ' + atr(c) + '><i>' + c.ikon + '</i>' + esc(c.teks) + ' ›</button>').join('') + '</span></span></div>';
  const baris = (n) => n.pil ? barisP(n) : '<button class="kv5-nr kv5-' + n.w + '" ' + atr(n) + '>' + (n.logo ? logoAkun(n.logo, 32) : '<span class="kv5-nik">' + (n.w === 'merah' ? '!' : 'ⓘ') + '</span>') +
    '<span class="kv5-nt"><b class="ell">' + esc(n.judul) + '</b><span class="kv5-nc">' + n.c.map((c) => '<span class="kv5-' + c.w + '"><i>' + c.ikon + '</i>' + esc(c.teks) + '</span>').join('') + '</span></span><span class="kv5-ngo">' + esc(n.aksi) + ' ›</span></button>' +
    (n.merch && S.notifMerch ? '<div class="kv5-nmerch">' + vDiagMerchant() + '</div>' : '');
  const grup = (judul, L) => L.length ? '<h3 class="kv5-nh">' + judul + ' <span>' + L.length + '</span></h3>' + L.map(baris).join('') : '';
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="notifTutup"></div><aside class="drawer kv-laci kv3-notif' + S.drAnim + '" role="dialog" aria-label="Notifikasi"><div class="dr-h kv2-lh">' + (hp ? '<button class="ib" data-a="notifTutup" aria-label="Kembali">‹</button>' : '') +
    '<div style="flex:1;min-width:0"><b class="kv-judul">Notifikasi</b><div class="t-muted">' + (N.length ? N.length + ' perlu ditindaklanjuti' + (nM ? ' · ' + nM + ' perlu diperbaiki' : '') : 'tidak ada yang perlu ditindaklanjuti') + '</div></div>' +
    (gagal ? badge('!', 'Cek uji ' + (C.length - gagal) + '/' + C.length, 'merah', '', 'Syarat lolos uji Konversi-B yang sudah terpenuhi', 1) : badge('✓', 'Cek uji lolos', 'hijau', '', '', 1)) + (hp ? '' : '<button class="ib" data-a="notifTutup" aria-label="Tutup">✕</button>') + '</div><div class="dr-s kv2-ls">' +
    (N.length ? grup('Perlu diperbaiki', N.filter((n) => n.w === 'merah')) + grup('Perlu dicek & dirapikan', N.filter((n) => n.w !== 'merah'))
      : '<div class="kv5-nkosong"><b>✓</b><div><b>Semua beres</b><div class="t-muted">Tidak ada koran bermasalah, baris yang belum dikategorikan, tagihan lewat tempo, atau anggaran yang lewat.</div></div></div>') + statusGB() + '<div class="kvi-stat"><span><b>Ringkasan untuk Claude</b><small>angka saja, tanpa nama akun dan nominal</small></span><button class="btn" data-a="brSalin">Salin</button></div></div></aside>';
}
function vDiagMerchant() {
  const g = KVB.diagMerchant(S.D); if (!g.total) return '<div class="kv2-cekrow"><div>' + badge('ⓘ', 'Merchant kosong', 'kuning', '', '', 1) + '</div><div><b>Sheet Merchant UJI kosong</b><div class="t-muted">Tanpa riwayat, kategori otomatis datang dari kata kunci/nama merchant. Salin sheet Merchant asli ke UJI.</div></div></div>';
  const isu = g.hilang + g.bentrok;
  return '<div class="kv2-cekrow"><div>' + badge('ⓘ', isu ? isu + ' perlu dirapikan' : 'Merchant ' + g.total, isu ? 'kuning' : 'abu', '', '', 1) + '</div><div><b>Sheet Merchant (bahan kategori tanpa riwayat)</b><div class="t-muted">' + g.total + ' merchant · ' + g.tanpaKata + ' tanpa kata kunci (namanya dipakai bila subjeknya satu) · ' + g.hilang + ' subjeknya tidak ada di Anggaran UJI · ' + g.bentrok + ' kata kunci bentrok' + (g.contohHilang.length ? '<br>Contoh subjek hilang: ' + esc(g.contohHilang.join(', ')) : '') + '</div></div></div>';
}

/* ---------- header & sub-bilah ---------- */
const IKCARI = SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>', 15);
const MENU = [['beranda', 'Beranda'], ['akun', 'Akun'], ['transaksi', 'Transaksi'], ['anggaran', 'Anggaran'], ['pinjaman', 'Pinjaman'], ['impor', 'Impor']];
const IKM = { beranda: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.8V20h13V9.8"/><path d="M10 20v-5.5h4V20"/>', akun: '<rect x="2.5" y="6" width="19" height="13.5" rx="2.5"/><path d="M2.5 10.5h19M6.5 15.5h4"/>', transaksi: '<path d="M4 8h15M15.5 4.5 19 8l-3.5 3.5M20 16H5M8.5 12.5 5 16l3.5 3.5"/>',
  anggaran: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M16 3.6A9 9 0 0 1 20.4 8H16z"/>', pinjaman: '<circle cx="8.5" cy="8.5" r="5.5"/><path d="M16.9 9.6a5.5 5.5 0 1 1-7.3 7.3M8.5 6v5M7 8.5h3"/>', impor: '<path d="M12 3v11.5M7.5 10.5 12 15l4.5-4.5M4 17v3.5h16V17"/>' };
/* header (pola RTM DEU Report): logo · menu dengan garis gradasi · ikon; bilah kedua: kembali · periode · saringan · cari */
function vBar() {
  const hp = diHP2(), nN = S.D ? daftarNotif().length : 0, aktif = ['beranda', 'akun', 'transaksi', 'anggaran', 'pinjaman'].includes(S.view) ? S.view : S.view === 'atur' ? '' : S.view === 'pindah' && hp ? 'akun' : S.view === 'review' && hp ? 'akun' : 'impor';
  const sink = ANTRI.jalan ? '<span class="ib kv3-ib kv3-putar" title="Mengirim ' + ANTRI.L.length + '…">' + IK3.sinkron + '</span>' : ANTRI.L.length ? '<button class="btn" data-a="' + (S.perluMasuk ? 'masuk' : 'antriCoba') + '" style="color:var(--color-danger)">' + ANTRI.L.length + (hp ? ' · ' : ' belum terkirim · ') + (S.perluMasuk ? 'masuk' : 'coba lagi') + '</button>' : '<button class="ib kv3-ib" data-a="sinkron" title="Sinkron — baca ulang spreadsheet UJI" aria-label="Sinkron">' + IK3.sinkron + '</button>';
  const gelap = document.documentElement.classList.contains('dark');
  const ikon = (hp ? '' : '<button class="btn pri kv3-catat" data-a="cBuka" title="Catat transaksi (dari tab mana pun)">' + IKT.tambah + ' Catat</button>') + sink + '<button class="ib kv3-ib kv3-bell" data-a="notifBuka" title="Notifikasi" aria-label="Notifikasi' + (nN ? ' · ' + nN : '') + '">' + IK3.lonceng + (nN ? '<i>' + (nN > 99 ? '99+' : nN) + '</i>' : '') + '</button>' +
    (hp ? '' : '<button class="ib kv3-ib" data-a="tema" title="' + (gelap ? 'Tema terang' : 'Tema gelap') + '" aria-label="Ganti tema">' + (gelap ? IK3.matahari : IK3.bulan) + '</button>') +
    '<button class="ib kv3-ib" data-a="mask" title="' + (S.mask ? 'Tampilkan nominal' : 'Samarkan nominal') + '" aria-label="Samarkan">' + (S.mask ? IK3.mataTutup : IK3.mata) + '</button>' +
    '<button class="ib kv3-ib' + (S.view === 'atur' ? ' on' : '') + '" data-a="ke" data-v="atur" title="Pengaturan" aria-label="Pengaturan"' + (S.view === 'atur' ? ' aria-current="page"' : '') + '>' + IK3.gir + '</button>' +
    '<button class="ib kv3-ib" data-a="kunci" title="Kunci aplikasi" aria-label="Kunci aplikasi">' + IK3.gembok + '</button>';
  const menu = '<nav class="kvn-menu" aria-label="Menu utama">' + MENU.filter((m) => !hp || m[0] !== 'impor').map(([v, l]) => '<button data-a="ke" data-v="' + v + '"' + (aktif === v ? ' class="on" aria-current="page"' : '') + '>' + SVG(IKM[v], hp ? 23 : 19) + '<span>' + l + '</span>' + (v === 'impor' && S.imp && S.imp.docs.length ? ' · ' + S.imp.docs.length : '') + '</button>').join('') + '</nav>';
  return '<header class="kv-hdr"><div class="kv-hrow"><img class="kvn-logo" src="../app/icon-192.png" alt="" width="34" height="34"><div class="kv-brand kvn-brand"><b><span class="kvn-nama">Maalmizaniy</span> <span class="pill p-kuning">UJI</span></b>' + (hp ? '' : '<div class="kv-sub ell">' + esc([(S.meta && S.meta.title) || '', BUILD.replace('MZUJI:', '')].filter(Boolean).join(' · ')) + '</div>') + '</div>' + (hp ? '' : menu) + '<span class="kv-kanan kv3-ikon">' + ikon + '</span></div>' + (hp ? menu + '<div class="kvn-hpper">' + (S.view === 'atur' ? '<button class="btn kvn-back" data-a="kembali"' + ((S.hist || []).length ? '' : ' disabled') + ' aria-label="Kembali">←</button><span class="kvn-sep"></span><b class="kvo-judul">Pengaturan</b>' : vKembaliPer(true)) + '</div>' : '') + '</header>' + vSubbar();
}
/* periode: ‹ bulan › (satu kontrol untuk semua halaman; di review = koran akun yang sama) */
function vPer() {
  const T = tahunAktif(), gs = (n) => perGeser(T, n), panah = (n) => { const g = gs(n), lab = rvDok() ? (n < 0 ? 'Koran bulan sebelumnya' : 'Koran bulan berikutnya') : S.bln ? (n < 0 ? 'Bulan sebelumnya' : 'Bulan berikutnya') : (n < 0 ? 'Tahun sebelumnya' : 'Tahun berikutnya');
    return '<button class="ib kv3-ib kv5-pan" data-a="perGeser" data-v="' + n + '"' + (g ? ' title="' + lab + ' · ' + esc(g.lab) + '"' : ' disabled title="' + lab + ': ' + (rvDok() ? 'belum ada koran akun ini' : 'tidak ada data') + '"') + ' aria-label="' + lab + '">' + (n < 0 ? '‹' : '›') + '</button>'; };
  return '<span class="kv4-perw kv5-pernav kvn-per">' + panah(-1) + '<button class="kv4-perb" data-a="perBuka" aria-haspopup="dialog" aria-expanded="' + !!S.perPop + '" title="' + (rvDok() ? 'Pilih bulan koran ' + esc(rvDok().akun) : 'Pilih tahun & bulan') + '">' + IK3.kalender + '<span>' + esc(S.bln ? MZ.ymLabel(T.thn + S.bln) : 'Semua bulan ' + T.thn) + (pakaiPeriode() && S.bln ? '<small class="kvi-rtg">' + KV.rentangLabel(T.thn + S.bln) + '</small>' : '') + '</span><span aria-hidden="true" class="t-muted">⌄</span></button>' + panah(1) + (S.perPop ? vPerPop(T) : '') + '</span>';
}
/* pilihan periode: tombol seperti tombol ikon, membuka kotak tahun ‹ › + 12 bulan */
function vPerPop(T) {
  // di review: hanya bulan yang punya koran akun ini; tahun di kotak boleh dijelajah tanpa mengganti koran
  const d = rvDok(), th = S.perPopThn || T.thn, i = T.list.indexOf(th), ada = new Set(X.docs.filter((x) => !d || x.akun === d.akun).map((x) => x.rekon));
  return '<div class="kv4-perpop" role="dialog" aria-label="Periode">' + (d ? '<div class="sm t-muted">Koran ' + esc(d.akun) + '</div>' : '') + '<div class="kv4-perth"><button class="ib" data-a="perThn" data-v="-1"' + (i > 0 ? '' : ' disabled') + ' aria-label="Tahun sebelumnya">‹</button><b>' + esc(th) + '</b><button class="ib" data-a="perThn" data-v="1"' + (i < T.list.length - 1 ? '' : ' disabled') + ' aria-label="Tahun berikutnya">›</button></div>' +
    '<div class="kv4-pergrid">' + BULAN.map((b, j) => { const v = String(j + 1).padStart(2, '0'), punya = ada.has(th + v) && (d || !pakaiPeriode()); return '<button class="' + (th === T.thn && S.bln === v ? 'on' : '') + (punya ? ' ada' : '') + '" data-a="perBln" data-v="' + v + '"' + (d && !punya ? ' disabled title="belum ada koran ' + esc(d.akun) + '"' : '') + '>' + esc(MZ.ymLabel(th + v, 1).split(' ')[0]) + '</button>'; }).join('') + '</div>' +
    (d ? '<div class="sm t-muted">Untuk melihat semua bulan, kembali ke Akun.</div>' : '<button class="kv4-persemua' + (!S.bln && th === T.thn ? ' on' : '') + '" data-a="perBln" data-v="">Semua bulan ' + esc(th) + '</button><div class="sm t-muted">' + (pakaiPeriode() ? 'Tiap bulan = tgl 25 bulan sebelumnya s.d. tgl 24.' : '• = ada koran') + '</div>') + '</div>';
}
/* chip saringan aktif (oranye penuh); lab = teks, a/v = aksi membuka, x = atribut tombol hapus */
const chipN = (lab, isi, buka, x) => '<span class="kvn-chip">' + (buka ? '<button ' + buka + '>' : '<span>') + lab + ': <b>' + esc(isi) + '</b>' + (buka ? '</button>' : '</span>') + '<button ' + x + ' aria-label="Hapus saringan ' + lab + '">×</button></span>';
const vKembaliPer = (hp) => '<button class="btn kvn-back" data-a="kembali"' + ((S.hist || []).length ? ' title="Ke halaman sebelumnya"' : ' disabled title="Belum ada langkah sebelumnya"') + ' aria-label="Kembali">←' + (hp ? '' : ' Kembali') + '</button><span class="kvn-sep"></span>' + (S.view === 'review' && S.trx && S.trx.doc === '*' ? '<span class="kvn-per kvi-semua">' + IK3.kalender + '<b>Semua bulan</b><small>' + S.trx.ids.length + ' koran</small></span>' : S.view === 'pindah' || S.view === 'pinjaman' ? '<span class="kvn-per kvi-semua">' + IK3.kalender + '<b>Semua bulan</b><small>' + (S.view === 'pindah' ? 'pindah antar akun' : 'sejak pinjaman dimulai') + '</small></span>' : vPer());
function vSubbar() {
  const hp = diHP2(), v = S.view, chips = v === 'akun' && S.f.cari ? [chipN('Cari', S.f.cari, '', 'data-a="fReset"')] : v === 'transaksi' ? chipT() : v === 'anggaran' ? chipA() : v === 'pinjaman' ? chipL() : [];
  const cari = (i, n, ph) => '<label class="kv-cari kvn-cari">' + IKCARI + '<input type="search" data-i="' + i + '" value="' + esc(n) + '" placeholder="' + ph + '" aria-label="' + ph + '" enterkeyhint="search"></label>';
  if (!hp && IMTAB.includes(v)) return '<div class="kv-filter"><div class="kv-frow"><button class="btn kvn-back" data-a="kembali"' + ((S.hist || []).length ? '' : ' disabled') + ' aria-label="Kembali">← Kembali</button><span class="kvn-sep"></span>' + vTabImpor() + (v === 'review' && S.trx ? '<span class="kv3-kanan">' + (S.trx.doc === '*' ? '<span class="t-muted sm">Semua bulan · ' + S.trx.ids.length + ' koran</span>' : vPer()) + '</span>' : '') + '</div></div>';
  if (v === 'atur') return hp ? '' : '<div class="kv-filter"><div class="kv-frow"><button class="btn kvn-back" data-a="kembali"' + ((S.hist || []).length ? '' : ' disabled') + ' aria-label="Kembali">← Kembali</button><span class="kvn-sep"></span><b class="kvo-judul">Pengaturan</b></div></div>';
  let isi = hp ? '' : vKembaliPer(false), kanan = '';
  if (v === 'akun' && !hp) { isi += cari('fcari', S.f.cari, 'Cari akun…'); kanan = '<button class="btn pri" data-a="akunForm">+ Akun</button>'; }
  if (v === 'transaksi') { isi += saringT(hp) + cari('tCari', tF().q, hp ? 'Cari, 28rb, #tag' : 'Cari subjek, merchant, catatan… atau 28rb, >100rb, #tag'); }
  if (v === 'beranda' && !hp) isi += vCepatBar();
  if (v === 'anggaran') { isi += bilahA(hp); kanan = hp ? '' : kanA(); }
  if (v === 'pinjaman') { isi += bilahL(hp); kanan = kanL(); }
  if (v === 'review' && S.trx && !hp) { const d = X.docs.find((x) => x.id === S.trx.doc) || {}; kanan = '<span class="t-muted sm">Review koran · ' + esc(S.trx.ids.length > 1 ? S.trx.ids.length + ' koran' : d.akun + ' ' + MZ.ymLabel(d.rekon || '', 1)) + '</span>'; }
  if (hp && !isi && !chips.length) return '';
  return '<div class="kv-filter' + (chips.length ? ' aktif' : '') + '"><div class="kv-frow">' + isi + (kanan ? '<span class="kv3-kanan">' + kanan + '</span>' : '') + '</div>' +
    (v === 'beranda' && !hp ? vCepatPr() : '') +
    (chips.length ? '<div class="kvn-aktif"><span class="kvn-badge">FILTER AKTIF · ' + chips.length + '</span>' + chips.join('') + '<button class="kvn-reset" data-a="' + ({ akun: 'fReset', anggaran: 'aReset', pinjaman: 'lReset' }[v] || 'tReset') + '">Reset semua</button></div>' : '') + '</div>';
}

/* ---------- ruang Impor: empat bagian yang bisa dibuka kapan saja; isinya tidak hilang saat berpindah atau aplikasi ditutup ---------- */
const IMTAB = ['impor', 'review', 'pelengkap', 'pindah'];
function vTabImpor() {
  const nF = S.imp ? S.imp.docs.length + S.imp.tabel.length : 0, nB = Object.values(X.stTrx || {}).reduce((s, o) => s + (o.belum || 0), 0), nD = Object.keys(S.rvD || {}).length, nP = kvcPerlu(), nI = brN();
  const tb = (v, lab, n, w, judul) => '<button role="tab" aria-selected="' + (S.view === v) + '" class="' + (S.view === v ? 'on' : '') + '" data-a="imKe" data-v="' + v + '" title="' + judul + '">' + lab + (n ? ' <i class="kvm-n' + (w ? ' kvm-' + w : '') + '">' + n + '</i>' : '') + '</button>';
  return '<span class="kvm-tab" role="tablist" aria-label="Bagian Impor">' + tb('impor', 'Unggah', nF, '', 'Unggah koran dan file pelengkap') + tb('review', 'Kategorikan', nB, 'w', nB + ' baris koran belum dikategorikan' + (nD ? ' · ' + nD + ' pilihan belum disimpan' : '')) + tb('pelengkap', 'Pelengkap', nP, kvcPerhatian() ? 'd' : 'w', (nP ? nP + ' perlu dikerjakan' + (kvcPerhatian() ? ', ' + kvcPerhatian() + ' di antaranya perlu perhatian' : '') + ' · ' : '') + 'Rincian dari PDF Gojek, koran GoPay, dan CSV Shopee') + tb('pindah', 'Pindah', nI, 'd', 'Pindah antar akun yang perlu dibereskan') + '</span>';
}
/* pilihan di Kategorikan yang belum disimpan = draf per baris koran; dipasang lagi saat korannya dibuka */
const drafT = (x) => (x.ada || []).map((t) => t.id).join(',');
function rvDraf() {
  const I = S.trx; if (!I || !I.K1 || S.view !== 'review') return; const M = S.rvD = S.rvD || {};
  I.L.forEach((x) => { const k = I.K[x.n], a = I.K1[x.n]; if (k && (k.ulang || k.jenis === 'tautkan')) return; if (tandaK(k) === tandaK(a)) delete M[x.kvId]; else M[x.kvId] = { k: k ? JSON.parse(JSON.stringify(k)) : null, t: drafT(x), b: tandaK(a) }; });   // b = keadaan transaksinya saat draf dibuat
}
function rvPasangDraf(I) {
  const M = S.rvD || {}, D = S.D; I.L.forEach((x) => { const o = M[x.kvId]; if (!o) return; const ids = !o.k ? [] : o.k.jenis === 'pecah' ? o.k.bagian.map((b) => b.angId).filter(Boolean) : [o.k.angId].filter(Boolean);
    // transaksinya sudah diubah di tempat lain sesudah draf dibuat (ubah massal, laci, perangkat lain) → draf lama dibuang, tidak menimpa
    if (o.t !== drafT(x) || o.b !== tandaK(I.K1[x.n]) || ids.some((a) => !D.angBy[a]) || !bisaUbah(I, x)) { delete M[x.kvId]; return; } if (o.k) I.K[x.n] = JSON.parse(JSON.stringify(o.k)); else delete I.K[x.n]; });
}
/* sesi pelengkap & draf disimpan terenkripsi di perangkat (tanpa tombol) */
function simpanSesi() {
  if (IMTAB.includes(S.view)) S.impTab = S.view; if (S.view === 'review') rvDraf();
  clearTimeout(simpanSesi.t); simpanSesi.t = setTimeout(() => { if (S.scr !== 'app' || !S.cfg) return; [['kvc', S.kvc], ['rvd', S.rvD]].forEach(([k, v]) => { const j = JSON.stringify(v || null); if (simpanSesi[k] === j) return; simpanSesi[k] = j; SEC.taruh(k, v || null).catch(() => { simpanSesi[k] = ''; }); }); }, 500);
}
/* buka Kategorikan kapan saja: lanjutkan koran terakhir; kalau belum ada, semua baris yang belum disimpan */
function rvLanjut() {
  const I = S.trx; if (I && I.D === S.D && I.kvcV === kvcVer()) return ke('review');
  const blm = X.docs.filter((d) => ((X.stTrx || {})[d.id] || {}).belum).map((d) => d.id), akhir = X.docs.map((d) => d.rekon).sort().pop(), lama = I && I.ids.filter((id) => X.docs.some((d) => d.id === id)), ids = lama && lama.length ? lama : blm.length ? blm : X.docs.filter((d) => d.rekon === akhir).map((d) => d.id);
  if (!ids.length) { S.trx = null; return ke('review'); }
  if (!rvMulai(ids, lama && lama.length ? I : { doc: ids.length > 1 ? '*' : ids[0] })) return; S.trx.saring = lama && lama.length ? (I.saring === 'cek' ? '' : I.saring) : blm.length ? 'trx' : ''; ke('review');
}

/* ---------- navigasi (riwayat untuk tombol Kembali) ---------- */
/* halaman yang memakai bulan anggaran (25–24); Akun & koran memakai bulan kalender */
const pakaiPeriode = (v) => ['beranda', 'transaksi', 'anggaran'].includes(v || S.view);
/* tanggal 25 ke atas: "bulan ini" di Anggaran/Transaksi sudah bulan berikutnya. Hanya bila pengguna belum memilih bulan sendiri */
function periodeIni(view) { const k = MZ.ymOfTgl(MZ.hariIni()), a = KV.ymAng(MZ.hariIni()); if (S.perPilih || k === a || ![k, a].includes(S.thn + S.bln)) return; const m = pakaiPeriode(view) ? a : k; S.thn = m.slice(0, 4); S.bln = m.slice(4); }
function ke(view, ekstra) {
  periodeIni(view);
  (S.hist = S.hist || []).push({ view: S.view, lKoran: S.lKoran, rv: S.trx && S.view === 'review' ? { ids: S.trx.ids, doc: S.trx.doc, saring: S.trx.saring === 'cek' ? '' : S.trx.saring } : null });
  if (S.hist.length > 20) S.hist.shift();
  if (view === 'atur' && S.view !== 'atur') { S.cadL = null; setTimeout(muatCad, 0); }
  S.view = view; S.anim.view = true; Object.assign(S, { lKoran: null, lKoranDari: null, form: null, agL: null, lL: null, xL: null, agE: null, tU: null, catat: null, tDim: null, notif: false, pk: null, dokLagi: false, perPop: false, intip: null }, ekstra || {});
}
function adaPerubahanRv() { const I = S.trx; return !!I && S.view === 'review' && I.L.some((x) => x.ada ? tandaK(I.K[x.n]) !== tandaK(I.K0[x.n]) : putus(I, x) && (I.U[x.n] || {}).tier === 'ragu'); }

/* ---------- halaman Akun: seperti "Akun & saldo" v8.6 ---------- */
const JNS_GRUP = [['bank', 'Bank'], ['kartu', 'Kartu kredit'], ['ewallet', 'e-Wallet'], ['tampungan', 'Tampungan'], ['aset', 'Aset']], jgA = (a) => (KVM.ewallet(a) ? 'ewallet' : a.jenis || 'bank');
/* saldo akun per akhir bulan m; bulan tanpa data (mis. bulan berjalan) memakai saldo bulan terakhir sebelumnya */
function saldoPer(nama, m) { const P = (X.saldo[nama] || {}).per || {}; if (P[m] != null) return P[m]; const k = Object.keys(P).filter((x) => x <= m).sort().pop(); return k ? P[k] : undefined; }
const sparkline = (v) => { if (S.mask || v.length < 2) return ''; const mn = Math.min(...v), mx = Math.max(...v), w = 64, hh = 20, d = mx - mn || 1; return '<svg class="spark" width="' + w + '" height="' + hh + '" viewBox="0 0 ' + w + ' ' + hh + '"><polyline fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" points="' + v.map((x, i) => (i * w / (v.length - 1)).toFixed(1) + ',' + (hh - 2 - (x - mn) / d * (hh - 4)).toFixed(1)).join(' ') + '"/></svg>'; };
function vAkun() {
  if (diHP2()) return izinGB() + vAkunHP();
  const D = S.D, ya = yaAktif(), Y = periodeY(), q = S.f.cari.trim().toLowerCase(), lbl = MZ.ymLabel(ya, 1), ms6 = [5, 4, 3, 2, 1, 0].map((n) => MZ.ymAdd(ya, -n)).filter((m) => X.bulan.includes(m)), sp = lebarLayar() < 1180;
  const ar = {}; D.akun.forEach((a) => (ar[a.nama] = { masuk: 0, keluar: 0, pindah: 0, n: 0, akhir: '' }));
  D.trx.forEach((t) => { const o = ar[t.akun]; if (!o) return; if (!o.akhir || t.tgl > o.akhir) o.akhir = t.tgl; if (!Y.includes(t.rekon)) return; o.n++;
    if (t.pindah) o.pindah += (t.pos === 'Masuk' ? 1 : -1) * t.jml; else if (t.pos === 'Masuk') o.masuk += t.jml; else o.keluar += t.jml; });
  const per = (a, m) => saldoPer(a.nama, m);
  // pill status akun: bulan yang tampil; klik = semua bulan akun ini dengan status yang sama. Sisa di bulan lain ditulis kecil
  const pillAkun = (nm, L) => { if (!L) return pillLangkah(L); const R = statusKoran(nm), k = ['kat', 'pindah', 'koran', 'tunggu'].find((z) => R[z] && z !== L.k) || '', lain = L.k === 'kat' && R.kat ? R.kat.n - L.n : 0;
    return (R[L.k] ? pillLangkah(L, 'data-a="rvStatus" data-v="' + esc(nm) + '" data-k="' + L.k + '"') : pillLangkah(L)) + (lain ? '<small class="kvi-lain">+' + lain + ' di bulan lain</small>' : (L.k === 'siap' || L.k === 'kunci') && k ? '<button class="kvg-link kvi-lain" data-a="rvStatus" data-v="' + esc(nm) + '" data-k="' + k + '">' + STK[k][1].toLowerCase() + ' ' + R[k].n + ' di bulan lain ›</button>' : ''); };
  const kol = sp ? 6 : 11, sisa = sp ? 3 : 5;   // kolom setelah "Bisa dipakai"
  let h = '<section class="card"><div class="ch kv-ch"><b>Akun &amp; saldo</b><span class="t-muted">' + D.akun.length + ' akun · ' + (S.bln ? esc(MZ.ymLabel(ya)) : 'semua bulan ' + ya.slice(0, 4)) + ' · saldo per akhir ' + esc(MZ.ymLabel(ya)) + ' · klik baris untuk mengubah akun</span></div><div class="tbsc"><table class="tb kv3-akt"><colgroup><col class="kv3-cakun">' + (sp ? '' : '<col style="width:110px"><col style="width:110px"><col style="width:110px">') + '<col style="width:130px"><col style="width:140px"><col style="width:132px">' + (sp ? '' : '<col style="width:76px">') + '<col style="width:164px">' + (sp ? '' : '<col style="width:66px">') + '<col style="width:172px"></colgroup>' +
    '<thead><tr><th>Akun</th>' + (sp ? '' : '<th class="r">Masuk</th><th class="r">Keluar</th><th class="r">Pindah bersih</th>') + '<th class="r">Saldo akhir</th><th class="r" title="bank: saldo akhir dikurangi saldo minimum · kartu kredit: limit dikurangi tagihan">Bisa dipakai / tersedia</th><th class="r">Koran ' + esc(lbl) + '</th>' + (sp ? '' : '<th>Tren 6 bln</th>') + '<th>Rekon ' + esc(lbl) + '</th>' + (sp ? '' : '<th title="transaksi terakhir">Akhir</th>') + '<th>Kunci · koran</th></tr></thead>';
  let ada = 0;
  JNS_GRUP.forEach(([j, nm]) => {
    const L = D.akun.filter((a) => (jgA(a) === j || (j === 'bank' && !JNS_GRUP.some((g) => g[0] === jgA(a)))) && (!q || a.nama.toLowerCase().includes(q))).sort((x, y) => x.urutan - y.urutan); if (!L.length) return; ada += L.length;
    const tot = L.reduce((x, a) => x + (per(a, ya) || 0), 0), totB = j === 'kartu' ? L.reduce((x, a) => x + (a.limit ? a.limit + (per(a, ya) || 0) : 0), 0) : L.reduce((x, a) => x + (per(a, ya) || 0) - (a.saldoMin > 0 ? a.saldoMin : 0), 0);
    h += '<tbody><tr class="kv3-grp"><td><b>' + nm + '</b> <span>' + L.length + ' akun' + (j === 'kartu' ? ' · terpisah dari saldo' : j === 'tampungan' || j === 'ewallet' ? ' · tidak dihitung ke total saldo' : '') + '</span></td>' + (sp ? '' : '<td colspan="3"></td>') +
      '<td class="r num"><b>' + (j === 'kartu' && tot < 0 ? 'tagihan ' + rp(-tot) : rp(tot)) + '</b></td><td class="r num"><b>' + rp(totB) + '</b></td><td colspan="' + sisa + '"></td></tr>';
    L.forEach((a) => {
      const o = ar[a.nama], v = per(a, ya), sd = X.saldo[a.nama] || {}, d = X.docs.find((x) => x.akun === a.nama && x.rekon === ya), adaKoran = X.docs.some((x) => x.akun === a.nama), sem = sd.adj && sd.adj.ym === ya && sd.adj.v ? sd.adj.v : 0;
      const kor = !adaKoran ? '<span class="t-faint">' + (a.koran ? 'belum ada' : '—') + '</span>' : !d ? '<span class="t-faint">belum ada</span>' : d.tanpaSaldo ? '<span class="t-faint" title="Riwayat GoPay tidak memuat saldo — yang dicek hanya jumlah barisnya">tanpa saldo · ' + d.baris + ' baris</span>' : v != null && d.saldoAkhir === v - sem ? '<span class="num">' + rp(d.saldoAkhir) + '</span> <span class="in" title="sama dengan hitungan">✓</span>' : '<span class="num t-err" title="selisih ' + MZ.rp((v || 0) - d.saldoAkhir) + '">' + rp(d.saldoAkhir) + '</span>';
      const rek = j === 'aset' ? '<span class="t-faint">nilai taksiran</span>' : !adaKoran && !a.koran ? '<span class="t-faint">tanpa koran</span>' : !d ? badge('○', 'Belum ada koran', 'abu', '', '', 1) : pillAkun(a.nama, langkah(d, a.nama, ya));
      const tren = ms6.map((m) => per(a, m) || 0), naik = tren.length > 1 && tren[tren.length - 1] >= tren[0];
      const bisa = j === 'kartu' ? (a.limit ? rp(a.limit + (v || 0)) + '<span class="t-muted kv3-kecil">dari limit ' + rp(a.limit) + '</span>' : '<span class="t-faint">limit kosong</span>') : a.saldoMin > 0 ? rp((v || 0) - a.saldoMin) + '<span class="t-muted kv3-kecil">min ' + rp(a.saldoMin) + '</span>' : '<span class="t-muted">' + rp(v || 0) + '</span>';
      h += '<tr class="click' + (a.aktif === false ? ' kv3-redup' : '') + '" data-a="akunForm" data-v="' + esc(a.nama) + '"><td><span class="kv-kak">' + logoAkun(a.nama, 40) + '<span style="min-width:0"><b>' + esc(a.nama) + '</b>' + (a.aktif === false ? ' ' + pill('nonaktif') : '') + '<span class="t-muted kv3-kecil">' + esc(a.tipe || nm) + ' · ' + o.n + ' transaksi</span></span></span></td>' +
        (sp ? '' : '<td class="r num in">' + (o.masuk ? rp(o.masuk) : '<span class="t-faint">—</span>') + '</td><td class="r num">' + (o.keluar ? rp(o.keluar) : '<span class="t-faint">—</span>') + '</td><td class="r num t-muted">' + (o.pindah ? (o.pindah > 0 ? '+' : '−') + rp(Math.abs(o.pindah)) : '<span class="t-faint">—</span>') + '</td>') +
        '<td class="r num"><b class="' + ((v || 0) < 0 ? 't-err' : '') + '">' + (v == null ? '—' : rp(v)) + (sem ? ' <span class="t-warn" title="termasuk saldo sementara">≈</span>' : '') + '</b></td><td class="r num">' + bisa + '</td><td class="r">' + kor + '</td>' +
        (sp ? '' : '<td class="' + (naik ? 'in' : 't-err') + '">' + sparkline(tren) + '</td>') + '<td>' + rek + '</td>' + (sp ? '' : '<td class="t-muted">' + (o.akhir ? esc(MZ.tglLabel(o.akhir).replace(/ \d{2}(\d{2})$/, ' $1')) : '—') + '</td>') +
        '<td>' + kunciAkunBtn(a.nama, ya.slice(0, 4)) + (adaKoran ? badge('≡', 'Koran', 'biru', 'data-a="lKoranBuka" data-v="' + esc(a.nama) + '"', 'Buka daftar koran ' + a.nama + ' ' + ya.slice(0, 4), 0) : KVL.bulanManual(S.D, a.nama, ya.slice(0, 4)).length ? badge('≡', 'Bulan', 'abu', 'data-a="lKoranBuka" data-v="' + esc(a.nama) + '"', 'Akun tanpa koran: kunci per bulan supaya transaksinya tidak bisa diubah atau dihapus', 0) : '<span class="t-faint">—</span>') + '</td></tr>';
    });
    h += '</tbody>';
  });
  if (!ada) h += '<tbody><tr><td colspan="' + kol + '" class="empty">' + (D.akun.length ? 'Tidak ada akun yang cocok.' : 'Sheet Akun masih kosong.') + '</td></tr></tbody>';
  const hitT = D.akun.filter((a) => a.aktif !== false && MZ.diSaldo(a) && a.jenis !== 'kartu' && X.saldo[a.nama]), totT = hitT.reduce((x, a) => x + (per(a, ya) || 0), 0), minTT = hitT.reduce((x, a) => x + (a.saldoMin > 0 ? a.saldoMin : 0), 0);
  h += '<tfoot><tr class="kv3-grp kv3-tot"><td><b>Saldo bank &amp; kas</b> <span>' + hitT.length + ' akun</span></td>' + (sp ? '' : '<td colspan="3"></td>') + '<td class="r num"><b>' + rp(totT) + '</b></td><td class="r num"><b>' + rp(totT - minTT) + '</b></td><td colspan="' + sisa + '"></td></tr></tfoot>';
  return vLama() + vStatusKoran() + h + '</table></div></section>' + vPemilik();
}
/* kunci semua bulan satu akun dalam satu klik (tahun aktif): semua dikunci → buka semua; ada yang siap → kunci yang siap */
function kunciInfo(nama, thn) {
  const L = X.docs.filter((d) => d.akun === nama && d.rekon.slice(0, 4) === thn), st = X.stTrx || {}, M = X.docs.some((d) => d.akun === nama) ? [] : KVL.bulanManual(S.D, nama, thn);
  const nK = L.filter((d) => d.status === 'dikunci').length + M.filter((x) => x.kunci).length, siap = L.filter((d) => d.status !== 'dikunci' && d.cocok && !(st[d.id] || {}).belum).length + M.filter((x) => !x.kunci).length, n = L.length + M.length;
  return { n, nK, siap };
}
function kunciAkunBtn(nama, thn) {
  const o = kunciInfo(nama, thn); if (!o.n) return '';
  if (o.siap) return '<button class="ib kvk-btn" data-a="kunciAkun" data-v="' + esc(nama) + '" data-k="1" title="Kunci ' + o.siap + ' bulan ' + esc(nama) + ' ' + thn + ' yang siap' + (o.nK ? ' (' + o.nK + ' sudah terkunci)' : '') + '" aria-label="Kunci semua bulan ' + esc(nama) + '">' + IK.buka + '<i>' + o.siap + '</i></button>';
  if (o.nK) return '<button class="ib kvk-btn' + (o.nK === o.n ? ' kvk-on' : '') + '" data-a="kunciAkun" data-v="' + esc(nama) + '" data-k="0" title="' + (o.nK === o.n ? 'Semua ' + o.n : o.nK + ' dari ' + o.n) + ' bulan ' + esc(nama) + ' ' + thn + ' terkunci — klik untuk membuka semua" aria-label="Buka kunci semua bulan ' + esc(nama) + '">' + IK.kunci + '</button>';
  return '<span class="ib kvk-btn kvk-mati" title="Belum ada bulan yang siap dikunci">' + IK.buka + '</span>';
}
function vPemilik() {
  return '<section class="card pad kv-kepala"><div><b>Nama pemilik rekening</b><div class="t-muted">Untuk mengenali transfer atas nama sendiri sebagai pindah antar akun. Disimpan terenkripsi di perangkat ini saja — tidak di kode, tidak di spreadsheet. Pisahkan beberapa nama dengan koma.</div></div>' +
    '<span class="kv-kanan"><input type="text" data-i="pemilik" value="' + esc(((S.cfg && S.cfg.pemilik) || []).join(', ')) + '" placeholder="nama seperti tertulis di catatan bank" style="width:320px;height:34px" autocomplete="off"><button class="btn" data-a="pemilikSimpan">Simpan</button></span></section>';
}
function vAkunHP() {
  const D = S.D, ya = yaAktif();
  return vLama() + vStatusKoran() + '<section class="card kv2-list">' + JNS_GRUP.map(([j, nm]) => { const L = D.akun.filter((a) => (a.jenis || 'bank') === j).sort((x, y) => x.urutan - y.urutan); if (!L.length) return '';
    return '<div class="kv3-grphp">' + nm + '</div>' + L.map((a) => { const sd = X.saldo[a.nama] ? saldoPer(a.nama, ya) : null, adaK = X.docs.some((x) => x.akun === a.nama);
      return '<div class="kv3-hprow"><button class="kv3-hpak" data-a="akunForm" data-v="' + esc(a.nama) + '">' + logoAkun(a.nama, 40) + '<span class="isi"><b>' + esc(a.nama) + '</b><small>' + esc(a.tipe || nm) + ' · ' + (sd != null ? rp(sd) : '—') + '</small></span></button>' + (adaK ? badge('≡', 'Koran', 'biru', 'data-a="lKoranBuka" data-v="' + esc(a.nama) + '"', '', 0) : KVL.bulanManual(S.D, a.nama, tahunAktif().thn).length ? badge('🔒', 'Kunci', 'abu', 'data-a="lKoranBuka" data-v="' + esc(a.nama) + '"', '', 0) : '') + '</div>'; }).join(''); }).join('') + '</section>';
}

/* ---------- laci koran Jan–Des ---------- */
function vLaciKoran() {
  const D = S.D, a = S.lKoran, T = tahunAktif(), hp = diHP2(), ak = D.akunBy[a] || {};
  const bln = BULAN.map((_, i) => T.thn + String(i + 1).padStart(2, '0')), ada = bln.map((m) => sel(a, m)).filter((d) => d && d.id);
  const man = {}; KVL.bulanManual(D, a, T.thn).forEach((x) => { man[x.ym] = x; }); const nMan = Object.values(man), nManK = nMan.filter((x) => x.kunci).length;
  const nK = ada.filter((d) => d.status === 'dikunci').length, bisaK = ada.filter((d) => { const L = langkah(d, a, d.rekon); return L && L.k === 'siap'; }).length;
  const akhirId = (X.docs.filter((x) => x.akun === a).sort((p, q) => q.rekon.localeCompare(p.rekon))[0] || {}).id;   // hanya koran terakhir yang bisa dihapus; yang lain lewat Timpa
  const sum = ada.reduce((s, d) => ({ k: s.k + d.kredit, d: s.d + d.debet, n: s.n + d.baris }), { k: 0, d: 0, n: 0 });
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="lKoranTutup"></div><aside class="drawer kv-laci kv3-lkoran' + S.drAnim + '" role="dialog" aria-label="Koran ' + esc(a) + '"><div class="dr-h kv2-lh">' + (hp ? '<button class="ib" data-a="lKoranTutup" aria-label="Kembali">‹</button>' : '') + logoAkun(a, 44) + '<div style="flex:1;min-width:0"><b class="kv-judul">Koran ' + esc(a) + ' · ' + T.thn + '</b><div class="t-muted ell">' + esc(ak.tipe || '') + ' · ' + ada.length + ' koran · ' + sum.n + ' baris</div></div>' + (hp ? '' : '<button class="ib" data-a="lKoranTutup" aria-label="Tutup">✕</button>') + '</div>' +
    '<div class="dr-s kv2-ls"><table class="tb kv3-lktb"><colgroup><col style="width:' + (hp ? 78 : 76) + 'px">' + (hp ? '' : '<col>') + '<col style="width:' + (hp ? 'auto' : '128px') + '"><col style="width:' + (hp ? 150 : 158) + 'px">' + (hp ? '' : '<col style="width:76px">') + '</colgroup><thead><tr><th>Bulan</th>' + (hp ? '' : '<th class="r">Mutasi</th>') + '<th class="r">Saldo akhir</th><th>Status</th>' + (hp ? '' : '<th></th>') + '</tr></thead><tbody>' +
    bln.map((m) => { const d = sel(a, m), nm = esc(MZ.ymLabel(m, 1).split(' ')[0]);
      if (!d || !d.id) { const M = man[m];
        if (M) return '<tr class="' + (M.kunci ? 'kvk-man' : '') + (hp ? ' click" data-a="kunciManual" data-v="' + esc(a) + '" data-k="' + m + '|' + (M.kunci ? 0 : 1) : '') + '"><td><b>' + nm + '</b><span class="kv3-kecil t-muted">' + M.n + ' transaksi</span></td>' + (hp ? '' : '<td></td>') + '<td class="r t-muted kv3-kecil">tanpa koran</td><td>' + (M.kunci ? badge('🔒', 'Dikunci', 'biru', '', 'Dikunci manual: transaksi bulan ini tidak bisa diubah atau dihapus', 0) : '<span class="kv2-kosong">sementara</span>') + '</td>' + (hp ? '' : '<td class="r"><button class="btn kvk-btn" data-a="kunciManual" data-v="' + esc(a) + '" data-k="' + m + '|' + (M.kunci ? 0 : 1) + '" title="' + (M.kunci ? 'Buka kunci ' : 'Kunci ') + esc(MZ.ymLabel(m)) + '">' + (M.kunci ? 'Buka' : '🔒 Kunci') + '</button></td>') + '</tr>';
        return '<tr class="kv2-mati"><td>' + nm + '</td>' + (hp ? '' : '<td></td>') + '<td></td><td><span class="kv2-kosong">' + (d ? 'belum diimpor' : '—') + '</span></td>' + (hp ? '' : '<td></td>') + '</tr>'; }
      const kunci = d.status === 'dikunci', L = langkah(d, a, m);
      return '<tr class="click" data-a="rvKonfirm" data-v="' + esc(d.id) + '" title="Lihat & review koran ' + esc(MZ.ymLabel(m)) + '"><td><b>' + nm + '</b><span class="kv3-kecil t-muted">' + d.baris + ' baris</span></td>' + (hp ? '' : '<td class="r num"><span class="kv4-plus">+' + rp(d.kredit) + '</span><span class="kv3-kecil kv4-min">−' + rp(d.debet) + '</span></td>') + '<td class="r num"><b>' + rp(d.saldoAkhir) + '</b></td><td>' + pillLangkah(L) + '</td>' +
        (hp ? '' : '<td class="r">' + (akhirId === d.id && !kunci ? '<button class="ib kv6-hapus" data-a="hapusImpor" data-v="' + esc(d.id) + '" title="Hapus impor koran ' + esc(MZ.ymLabel(m)) + ' (koran terakhir akun ini)" aria-label="Hapus impor">' + IK3.sampah + '</button>' : '') + '<button class="ib kv3-gembok' + (kunci ? ' on' : '') + '" data-a="kunciDok" data-v="' + esc(d.id) + '" title="' + (kunci ? 'Dikunci — klik untuk membuka' : L && L.k === 'siap' ? 'Kunci bulan ini' : 'Belum siap dikunci') + '" aria-label="' + (kunci ? 'Buka kunci' : 'Kunci') + '">' + (kunci ? IK.kunci : IK.buka) + '</button></td>') + '</tr>'; }).join('') +
    '</tbody><tfoot><tr><td><b>' + T.thn + '</b></td>' + (hp ? '' : '<td class="r num"><span class="kv4-plus">+' + rp(sum.k) + '</span><span class="kv3-kecil kv4-min">−' + rp(sum.d) + '</span></td>') + '<td></td><td colspan="' + (hp ? 1 : 2) + '" class="t-muted sm">klik bulan untuk review</td></tr></tfoot></table></div>' +
    (hp ? '' : '<div class="catft kv2-lf"><button class="btn pri" data-a="cBuka" data-v="' + esc(a) + '" title="Catat transaksi di ' + esc(a) + '" style="margin-right:auto">' + IKT.tambah + ' Catat</button>' + ((nK || nManK) && nK === ada.length && nManK === nMan.length ? '<button class="btn" data-a="kunciAkun" data-v="' + esc(a) + '" data-k="0">Buka semua kunci</button>' : '<button class="btn" data-a="kunciAkun" data-v="' + esc(a) + '" data-k="1"' + (bisaK + nMan.length - nManK ? '' : ' disabled title="belum ada bulan yang siap dikunci"') + '>Kunci semua yang siap (' + (bisaK + nMan.length - nManK) + ')</button>') + '</div>') + '</aside>';
}

/* ---------- sesi review (satu atau beberapa koran) ---------- */
function kDariTrx(tt, x) {
  const t = tt[0];
  if (tt.length > 1) return { jenis: 'pecah', pos: x.pos, merch: t.merch || '', merchId: t.merchId || '', bagian: tt.map((u) => ({ angId: u.angId, jml: u.jml })) };
  if (t.pindah) return { jenis: 'Pindah', angId: t.angId, akunPindah: t.akunPindah, idPindah: t.idPindah, merch: '' };
  if (KVM.tanpaKat(S.D, t)) return null;   // tersimpan tanpa kategori = belum dikategorikan
  return { jenis: x.pos, angId: t.angId, merch: t.merch || '', merchId: t.merchId || '' };
}
const kosK = (x) => !!x.ada && x.ada.some((t) => KVM.tanpaKat(S.D, t));
const tandaK = (k) => (!k ? '' : nilaiK(k) + (k.jenis === 'Pindah' ? '~' + (k.angId || '') : '') + '|' + MZ.norm(k.merch || '') + (k.jenis === 'pecah' ? '|' + k.bagian.map((b) => b.angId + ':' + b.jml).join(',') : '') + (k.ulang ? '|ulang' : ''));
function rvMulai(ids, opsi) {
  const D = S.D; ids = [...new Set(ids)].filter((id) => D.konv.some((k) => k.doc === id)); if (!ids.length) { pesan('Koran tidak ditemukan.', true); return false; }
  const T = KVB.tertaut(D), L = [];
  D.konv.filter((k) => ids.includes(k.doc) && (k.kredit || k.debet)).sort((p, q) => ids.indexOf(p.doc) - ids.indexOf(q.doc) || p.id.localeCompare(q.id)).forEach((k) => { const sen = MZ.kvSen(k);
    L.push({ kvId: k.id, doc: k.doc, akun: k.akun, rekon: k.rekon, tgl: k.tgl, cb: k.cb, ket: '', sen, baru: false, pos: sen > 0 ? 'Masuk' : 'Keluar', jml: Math.abs(sen) }); });
  L.forEach((x, i) => { x.n = i; });
  const K = {}, K0 = {}, U = {};
  L.forEach((x) => { const tt = T[x.kvId] || []; if (!tt.length) return; x.ada = tt; K0[x.n] = kDariTrx(tt, x); K[x.n] = JSON.parse(JSON.stringify(K0[x.n])); U[x.n] = { tier: 'ada', merch: (K0[x.n] ? K0[x.n].merch : tt[0].merch) || '' }; });
  // tersimpan tanpa kategori: usulannya langsung dipasang (belum disimpan), seperti baris baru
  const Lk = L.filter((x) => x.ada && x.ada.length === 1 && !K0[x.n] && !KV.terkunci(D, x.akun, x.rekon));
  if (Lk.length) { const Uk = KVB.klasifikasi(D, Lk.map((x) => Object.assign({}, x, { ada: undefined })), pemilikCfg()); Lk.forEach((x) => { const u = Uk[x.n]; if (!u || u.tier === 'ragu' || u.tier === 'tautkan') return; U[x.n] = u; K[x.n] = Object.assign({}, u); }); }
  L.forEach((x) => { if (x.ada && !K[x.n]) delete K[x.n]; });
  const Lb = L.filter((x) => !x.ada && !KV.terkunci(D, x.akun, x.rekon));
  if (Lb.length) { const Ub = KVB.klasifikasi(D, Lb, pemilikCfg()); Lb.forEach((x) => { U[x.n] = Ub[x.n]; if (Ub[x.n].tier !== 'ragu') K[x.n] = Object.assign({}, Ub[x.n]); }); }
  if (Lb.length && S.kvc && S.kvc.rows.length) KVC.isiReview(D, Lb, kvcM(), U, K);   // rincian Gojek/Shopee yang sudah diunggah langsung mengisi
  L.forEach((x) => { if (!U[x.n]) U[x.n] = { tier: 'kunci' }; });
  // kelompok dibekukan saat sesi dibuka: arah + merchant (atau potongan catatan bank) — urutan tidak berubah saat kategori/merchant diisi
  const G = [], gi = {};
  L.forEach((x) => { const m = (K[x.n] && K[x.n].merch) || U[x.n].merch || '', kunci = x.doc + '|' + x.pos + '|' + (MZ.norm(m) || IMPOR.potong(x.cb) || x.cb);
    if (gi[kunci] == null) { gi[kunci] = G.length; G.push({ i: G.length, doc: x.doc, pos: x.pos, nama: m || IMPOR.namaTebak(x.cb) || x.cb.slice(0, 30), rows: [] }); }
    x.g = gi[kunci]; G[x.g].rows.push(x.n); });
  G.forEach((g) => g.rows.sort((p, q) => L[p].tgl.localeCompare(L[q].tgl) || p - q));
  const o = opsi || {};
  S.trx = { L, U, K, K0, G, ids, doc: o.doc && (ids.includes(o.doc) || (o.doc === '*' && ids.length > 1)) ? o.doc : ids[0], saring: '', cari: '', sentuh: {}, kata: {}, aturanOff: {}, merchBaru: {}, D, kvcV: kvcVer(), K1: JSON.parse(JSON.stringify(K)) };
  rvPasangDraf(S.trx);
  S.dokLagi = false; S.pk = null; rvPeriode();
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
/* status koran lintas bulan: k → { n, docs } ; a = nama akun atau '' (semua akun) */
const STK = { koran: ['!', 'Koran bermasalah', 'merah', ''], kat: ['✎', 'Belum dikategorikan', 'kuning', 'trx'], pindah: ['⇄', 'Pindah isu', 'merah', 'pindah'], tunggu: ['◷', 'Menunggu koran', 'kuning', 'pindah'], siap: ['◎', 'Siap dikunci', 'biru', ''], kunci: ['✓', 'Dikunci', 'hijau', ''] };
function statusKoran(a) {
  const R = {}, tambah = (k, n, d) => { const o = R[k] = R[k] || { n: 0, docs: [] }; o.n += n; o.docs.push(d.id); };
  X.docs.filter((d) => !a || d.akun === a).sort((p, q) => ((S.D.akunBy[p.akun] || {}).urutan || 99) - ((S.D.akunBy[q.akun] || {}).urutan || 99) || p.akun.localeCompare(q.akun) || p.rekon.localeCompare(q.rekon)).forEach((d) => {
    const st = (X.stTrx || {})[d.id] || {}, i = X.isu[d.akun + '|' + d.rekon] || {}, L = langkah(d, d.akun, d.rekon); if (!L) return;
    if (L.k === 'koran') tambah('koran', 1, d); if (st.belum) tambah('kat', st.belum, d); if ((i.isu || 0) > (i.tunggu || 0)) tambah('pindah', i.isu - (i.tunggu || 0), d); if (i.tunggu) tambah('tunggu', i.tunggu, d); if (L.k === 'siap' || L.k === 'kunci') tambah(L.k, 1, d); });
  { const B = brs(), n = B.auto.concat(B.sisa).filter((z) => { const t = z.x || z.t; return !a || t.akun === a || t.akunPindah === a; }).length; if (n) R.pindah = { n, docs: (R.pindah || {}).docs || [] }; else delete R.pindah; }
  return R;
}
const pillStatus = (a, k, o, w) => badge(k === 'kunci' ? IK.kunci : STK[k][0], STK[k][1] + ' ' + o.n, STK[k][2], 'data-a="rvStatus" data-v="' + esc(a) + '" data-k="' + k + '"', 'Tampilkan ' + STK[k][1].toLowerCase() + (a ? ' di semua bulan ' + a : ' di semua akun dan bulan'), w == null ? 0 : w);
/* baris status di atas daftar akun: klik = saring lintas akun & bulan */
function vStatusKoran() { const R = statusKoran(''), K = ['kat', 'pindah', 'koran', 'tunggu', 'siap'].filter((k) => R[k]); return K.length ? '<section class="kvi-stk"><span>Semua bulan</span>' + K.map((k) => pillStatus('', k, R[k])).join('') + '</section>' : ''; }
/* kepala sesi "Semua bulan" + satu bagian per koran, seperti saat impor banyak koran */
function vReviewSemua() {
  const I = S.trx, hp = diHP2(), sah = (x) => (I.U[x.n] || {}).tier !== 'kunci', blm = (x) => (!x.ada || kosK(x)) && sah(x), isu = {}; I.ids.forEach((id) => { const d = X.docs.find((z) => z.id === id) || {}; KV.pindahDi(X.pindah, d.akun, d.rekon).filter((p) => p.status !== 'lengkap').forEach((p) => [p.kKeluar, p.kMasuk].forEach((k) => { if (k && k.doc === id) isu[k.id] = 1; })); });
  const ubah = (x) => (x.ada ? tandaK(I.K[x.n]) !== tandaK(I.K0[x.n]) : putus(I, x) && I.K[x.n].jenis !== 'lewati'), F = { '': () => true, trx: blm, belum: (x) => !putus(I, x) && sah(x), ubah, pindah: (x) => !!isu[x.kvId] }, n = (f, id) => I.L.filter((x) => (!id || x.doc === id) && F[f](x)).length, f = F[I.saring] ? I.saring : '';
  const seg = (v, lab, w) => { const c = n(v); return '<button class="' + (f === v ? 'on' : '') + (c && w ? ' kv6-' + w : '') + '" data-a="rvSaring" data-v="' + v + '"' + (!c && v && f !== v ? ' disabled' : '') + '>' + lab + ' ' + c + '</button>'; };
  let h = '<section class="kv5-rvtop"><div class="kv3-docbar">' + vTabDok(I, (id) => n(f || 'trx', id)) + '</div><div class="kv5-r2"><span class="kv-seg">' + seg('', 'Semua') + seg('trx', 'Belum dikategorikan', 'w') + seg('belum', 'Perlu dipilih', 'w') + seg('ubah', 'Baru/diubah') + seg('pindah', '⇄ Pindah isu', 'd') + '</span><label class="kv-cari">' + IKCARI + '<input type="search" data-i="rvCari" value="' + esc(I.cari || '') + '" placeholder="Cari catatan bank / merchant…" aria-label="Cari"></label></div></section>';
  // terlalu banyak baris sekaligus membuat layar berat: tanpa saringan dibatasi
  const MAKS = 400; let jml = 0, sisa = 0, isi = ''; const doc0 = I.doc;
  I.ids.forEach((id) => { const d = X.docs.find((z) => z.id === id) || {}, c = n(f, id); if (!c) return; if (jml && jml + c > MAKS) { sisa++; return; } I.doc = id; const b = vReview(true); I.doc = doc0; if (!b) return; jml += c;
    const L = langkah(d, d.akun, d.rekon); isi += '<section class="kvi-bag"><div class="kvi-bagh">' + logoAkun(d.akun, 28) + '<b>' + esc(MZ.ymLabel(d.rekon || '')) + '</b><span class="t-muted">' + esc(d.akun || '') + ' · ' + c + ' baris</span><span class="kv-kanan">' + (L && L.k === 'siap' && !hp ? '<button class="btn" data-a="kunciDok" data-v="' + esc(id) + '">' + IK.buka + ' Kunci</button>' : '') + '<button class="btn" data-a="rvDoc" data-v="' + esc(id) + '">' + (diHP2() ? 'Buka ›' : 'Buka bulan ini ›') + '</button></span></div>' + b + '</section>'; });
  h += isi || '<section class="card pad empty">' + (I.cari ? 'Tidak ada baris yang cocok.' : '✓ Tidak ada lagi yang perlu ditindaklanjuti di sini.') + '</section>';
  if (sisa) h += '<div class="sm t-muted kvt-cat">' + sisa + ' koran lain tidak ditampilkan sekaligus supaya tetap ringan. Pilih bulannya di deretan atas, atau pakai saringan.</div>';
  return h + vSimpanRv(I);
}
const vTabDok = (I, hit) => { const satu = new Set(I.ids.map((id) => (X.docs.find((z) => z.id === id) || {}).akun)).size === 1; return '<span class="kv-seg kv3-docs"><button class="' + (I.doc === '*' ? 'on' : '') + '" data-a="rvDoc" data-v="*">Semua bulan</button>' + I.ids.map((id) => { const x = X.docs.find((z) => z.id === id) || {}, nb = hit(id); return '<button class="' + (id === I.doc ? 'on' : '') + '" data-a="rvDoc" data-v="' + esc(id) + '">' + esc((satu ? '' : (x.akun || id) + ' · ') + MZ.ymLabel(x.rekon || '', 1)) + (nb ? ' <b class="t-warn">' + nb + '</b>' : '') + '</button>'; }).join('') + '</span>'; };
function vSimpanRv(I) {
  const nBaru = I.L.filter((x) => !x.ada && putus(I, x) && I.K[x.n].jenis !== 'lewati').length, nUbah = I.L.filter((x) => x.ada && tandaK(I.K[x.n]) !== tandaK(I.K0[x.n])).length, nBelum = I.L.filter((x) => (!x.ada || kosK(x)) && !putus(I, x) && I.U[x.n].tier !== 'kunci').length; if (!nBaru && !nUbah && (diHP2() || I.doc === '*')) return '';
  return '<section class="card pad kv-simpan"><span>' + (nBaru || nUbah ? '<b>' + (nBaru ? nBaru + ' baru' : '') + (nBaru && nUbah ? ' · ' : '') + (nUbah ? nUbah + ' diubah' : '') + '</b>' : '<b class="t-muted">Belum ada perubahan</b>') + '<span class="t-muted"> · ' + nBelum + ' baris perlu dipilih kategorinya' + (I.ids.length > 1 ? ' (semua koran di sesi ini)' : '') + '</span></span>' +
    '<span class="kv-kanan"><button class="btn" data-a="rvBatal"' + (nBaru || nUbah ? '' : ' disabled') + '>Batalkan perubahan</button><button class="btn pri" data-a="rvSimpan"' + (nBaru || nUbah ? '' : ' disabled') + '>✓ ' + (nBaru && nUbah ? 'Simpan & update' : nUbah ? 'Update ' + nUbah : 'Simpan ' + nBaru) + '</button></span></section>';
}
function vReview(bag) {
  const I = S.trx; if (I && I.doc === '*') return vReviewSemua(); if (!I) return '<section class="card pad empty">Tidak ada koran yang dibuka. Unggah koran dulu, atau pilih dari <b>Akun → Lihat koran</b>.</section>';
  const D = S.D, d = X.docs.find((x) => x.id === I.doc) || {}, s = d.simpan, kunci = d.status === 'dikunci', hp = diHP2(), sp = lebarLayar() < 1280, ro = kunci;
  const R = I.L.filter((x) => x.doc === I.doc), st = (X.stTrx || {})[d.id] || {}, P = KV.pindahDi(X.pindah, d.akun, d.rekon), isuL = P.filter((p) => p.status !== 'lengkap'), isu = isuL.length, kvIsu = {};
  isuL.forEach((p) => [p.kKeluar, p.kMasuk].forEach((k) => { if (k && k.doc === d.id) kvIsu[k.id] = p; }));
  const kvP = {}, nPL = P.filter((p) => p.status === 'lengkap').length; P.forEach((p) => [p.kKeluar, p.kMasuk].forEach((k) => { if (k && k.doc === d.id) kvP[k.id] = p; }));
  const ubah = (x) => x.ada && tandaK(I.K[x.n]) !== tandaK(I.K0[x.n]), belum = (x) => !putus(I, x), baruSiap = (x) => !x.ada && putus(I, x) && I.K[x.n].jenis !== 'lewati';
  const nBaru = I.L.filter(baruSiap).length, nUbah = I.L.filter(ubah).length, nBelum = I.L.filter((x) => (!x.ada || kosK(x)) && belum(x) && I.U[x.n].tier !== 'kunci').length;
  // saringan (sama dengan notifikasi): belum bertransaksi = belum ada transaksi tersimpan; perlu dipilih = kategorinya belum terisi (tidak dikenali otomatis)
  const blmTrx = (x) => (!x.ada || kosK(x)) && (I.U[x.n] || {}).tier !== 'kunci', perlu = (x) => belum(x) && (I.U[x.n] || {}).tier !== 'kunci', cekX = (x) => !!cekDi(I, x);
  const SAR = { trx: blmTrx, belum: perlu, ubah: (x) => ubah(x) || baruSiap(x), pindah: (x) => !!kvIsu[x.kvId], pindahL: (x) => (kvP[x.kvId] || {}).status === 'lengkap', cek: cekX };
  // proses ulang: baris tersimpan yang gagal cek / pindahnya bermasalah → dihitung ulang dengan mesin sekarang (mis. aturan top up GoPay)
  const bisaUlang = (x) => !ro && perluUlang(I, x, kvIsu[x.kvId]);
  const q = MZ.norm(I.cari || ''), lolos = (x) => (!q || MZ.norm(x.cb + ' ' + merchDi(I, x.n)).indexOf(q) >= 0) && (!SAR[I.saring] || SAR[I.saring](x));
  // tombol saringan: angka 0 = nonaktif (kecuali sedang dipilih, supaya bisa kembali ke Semua); warna peringatan hanya bila ada isinya & tidak sedang dipilih
  const segB = (v, lab, n, w) => '<button class="' + (I.saring === v ? 'on' : '') + (n && w ? ' kv6-' + w : '') + '" data-a="rvSaring" data-v="' + v + '"' + (!n && v && I.saring !== v ? ' disabled' : '') + '>' + lab + ' ' + n + '</button>';
  const docSel = I.ids.length > 1 ? vTabDok(I, (id) => I.L.filter((y) => y.doc === id && (!y.ada || kosK(y)) && belum(y)).length) : '';
  // kepala koran — ringkas & menempel (bersama bilah alat) supaya tabel lega dan info/saring selalu terjangkau
  // bulan koran dipilih lewat periode di header (satu kontrol): di sini hanya label
  const nK = R.filter((x) => x.sen > 0).length, nD = R.filter((x) => x.sen < 0).length;
  let h = '<section class="kv5-rvtop">' + (docSel ? '<div class="kv3-docbar">' + docSel + '</div>' : '') +
    '<div class="kv5-r1">' + logoAkun(d.akun, 34) + '<div class="kv5-id"><b class="ell">' + esc(d.akun || '') + '</b><small class="t-muted ell" title="' + esc((d.mulai ? MZ.tglLabel(d.mulai) + ' – ' + MZ.tglLabel(d.akhir) : '') + ' · ' + (d.file || '')) + '">' + esc((JENIS[(D.akunBy[d.akun] || {}).jenis] || 'Rekening') + ' · ' + (d.file || '')) + '</small></div>' +
    '<span class="kv5-bln kv6-bln" title="Bulan rekon = bulan koran bank. Transaksi & Anggaran memakai bulan anggaran 25–24. Ganti lewat periode di header">' + IK3.kalender + '<b>' + esc(MZ.ymLabel(d.rekon || '')) + '</b><small class="t-muted" style="margin-left:6px;font-weight:400">bulan rekon</small></span>' +
    '<div class="kv5-sal"><div><span>Saldo awal</span><b class="num">' + rp(d.saldoAwal) + '</b></div><div><span>Kredit · ' + nK + '</span><b class="num kv4-plus">+' + rp(d.kredit) + '</b></div><div><span>Debet · ' + nD + '</span><b class="num kv4-min">−' + rp(d.debet) + '</b></div><div><span>Saldo akhir</span><b class="num">' + rp(d.saldoAkhir) + '</b>' + (s && !d.cocok ? '<small class="t-err" title="saldo akhir di sheet Dokumen">≠ ' + rp(s.saldoAkhir) + '</small>' : '') + '</div></div>' +
    (hp ? '' : '<span class="kv3-kopaksi"><button class="btn' + (!kunci && !st.belum && !isu && d.cocok ? ' pri' : '') + '" data-a="kunciDok" data-v="' + esc(d.id) + '"' + (!kunci && (st.belum || !d.cocok) ? ' disabled title="' + (st.belum ? 'kategorikan & simpan semua baris dulu' : 'saldo belum cocok dengan sheet Dokumen') + '"' : '') + '>' + (kunci ? IK.kunci + ' Buka kunci' : IK.buka + ' Kunci') + '</button>' +
      '<span class="kv2-lagiw"><button class="btn" data-a="dokLagi" aria-expanded="' + !!S.dokLagi + '" aria-label="Aksi lain">⋯</button>' + (S.dokLagi ? vLagi(d, kunci, st) : '') + '</span></span>') + '</div>';
  if (d.status === 'selisih' || KV.kembarDok(S.D, d.id)) h += vSelisih(d);
  const nRapi = KVT.belumRapi(D, X.pindah, d.id).length;
  // baris 2: status + saring + cari (satu baris)
  h += '<div class="kv5-r2">' + (ST_KORAN[d.status] && !['lengkap', 'dikunci'].includes(d.status) ? badge(ST_KORAN[d.status][0], 'Koran ' + ST_KORAN[d.status][1].toLowerCase(), ST_KORAN[d.status][2], '', '', 1) : '') +
    '<span class="kv-seg">' + segB('', 'Semua', R.length) + segB('trx', 'Belum dikategorikan', R.filter(blmTrx).length, 'w') + segB('belum', 'Perlu dipilih', R.filter(perlu).length, 'w') + segB('ubah', 'Baru/diubah', R.filter(SAR.ubah).length) +
      (isu || I.saring === 'pindah' ? segB('pindah', '⇄ Pindah isu', isu, isuL.some((p) => p.status !== 'menunggu') ? 'd' : 'w') : '') + (I.cekK ? segB('cek', '! Cek gagal', R.filter(cekX).length, 'd') : '') + '</span>' +
    (!st.belum ? badge('✓', 'Semua tersimpan', 'hijau', '', 'Setiap baris koran sudah jadi transaksi tersimpan (kategori terisi & disimpan)', 1) : '') +
    (nPL ? badge('⇄', nPL + ' pindah lengkap', I.saring === 'pindahL' ? 'biru' : 'abu', 'data-a="rvSaring" data-v="pindahL" aria-pressed="' + (I.saring === 'pindahL') + '"', I.saring === 'pindahL' ? 'Klik lagi untuk menampilkan semua baris' : 'Tampilkan baris pindah yang sudah berpasangan', 1) : '') +
    ((I.saring === 'cek' || I.saring === 'pindah') && R.filter(bisaUlang).length ? '<button class="btn" data-a="rvUlang" data-v="semua" title="Hitung ulang baris tersimpan ini dengan aturan sekarang; transaksi lama diganti saat Update">↻ Proses ulang ' + R.filter(bisaUlang).length + '</button>' : '') + (nRapi ? '<button class="btn pri" data-a="brBuka">Susun pindah</button>' : '') + (kunci ? badge(IK.kunci, 'Dikunci', 'hijau', '', '', 1) : '') +
    '<label class="kv-cari">' + IKCARI + '<input type="search" data-i="rvCari" value="' + esc(I.cari || '') + '" placeholder="Cari catatan bank / merchant…" aria-label="Cari"></label></div></section>';
  if (bag) h = '';
  if (kunci) h += '<div class="kv2-info">' + IK.kunci + ' <span>Bulan ini dikunci — kategori hanya bisa dilihat. Buka kunci untuk mengubah.</span></div>';
  // daftar cek gagal (dari notifikasi) — termasuk yang tidak punya baris di koran ini (mis. catatan sementara tanpa pasangan)
  if (I.saring === 'cek' && I.cekL) {
    const diSini = new Set(R.map((x) => x.kvId)), luar = I.cekL.filter((c) => !c.kvId || !diSini.has(c.kvId));
    if (luar.length) h += '<section class="card kv4-isu"><div class="kv4-isuh"><b>' + luar.length + ' cek gagal tanpa baris di tabel</b><span class="t-muted">transaksi ini tidak berasal dari baris koran ' + esc(d.akun) + ' ' + esc(MZ.ymLabel(d.rekon || '', 1)) + '</span><button class="btn" data-a="rvSaring" data-v="">Tutup</button></div>' +
      luar.map((c) => '<div class="kv4-isur">' + badge('!', 'Cek gagal', 'merah', '', '', 0) + '<span class="num t-muted">' + esc(MZ.tglLabel(c.tgl || '').replace(/ \d{2}(\d{2})$/, ' $1')) + '</span><b class="ell">' + esc(KV.rapi(c.cb || '')) + '</b><span class="num">' + rp(Math.abs(c.jml || 0)) + '</span><span class="kv4-isut">' + esc(samarT(c.teks || '')) + '</span>' +
        (c.trxId && !c.kvId ? '<button class="btn" data-a="semHapus" data-v="' + esc(c.trxId) + '">Hapus catatan sementara…</button>' : '') + '</div>').join('') + '</section>';
  }
  // daftar isu pindah (dibuka dari pill "n pindah isu")
  if (I.saring === 'pindah') {
    const sini = (k) => k && k.doc === d.id;
    h += '<section class="card kv4-isu"><div class="kv4-isuh"><b>' + isu + ' pindah bermasalah</b><span class="t-muted">' + (isu ? 'baris yang ada di koran ini ditandai merah di bawah' : 'tidak ada lagi') + '</span><button class="btn" data-a="rvSaring" data-v="">Tutup</button></div>' + isuL.map((p) => {
      const k = p.kKeluar || p.kMasuk, ST = ST_PINDAH[p.status] || ['!', p.status, 'merah'];
      const apa = p.status === 'menunggu' ? 'Koran ' + esc(p.lawan) + ' yang mencakup ' + esc(MZ.tglLabel(k.tgl)) + ' belum diimpor. Sisi itu dicatat sementara dan ditautkan otomatis saat korannya masuk.'
        : sini(k) ? 'Koran ' + esc(p.lawan) + ' sudah ada, tapi baris pasangannya (' + (p.kKeluar ? 'masuk' : 'keluar') + ' ' + rp(p.jml) + ' sekitar ' + esc(MZ.tglLabel(k.tgl)) + ') tidak ditemukan. Cek nominal/tanggal di koran itu, atau ubah kategori baris ini kalau ternyata bukan pindah.'
        : 'Baris di koran ' + esc(k.akun) + ' (' + esc(MZ.tglLabel(k.tgl)) + ') menyebut akun ini, tapi baris pasangannya ' + (p.kKeluar ? 'masuk' : 'keluar') + ' ' + rp(p.jml) + ' tidak ada di koran ini. Cek koran ini, atau ubah kategori baris di koran ' + esc(k.akun) + '.';
      return '<div class="kv4-isur">' + badge(ST[0], ST[1], ST[2], '', '', 0) + '<span class="num t-muted">' + esc(MZ.tglLabel(k.tgl).replace(/ \d{2}(\d{2})$/, ' $1')) + '</span><b>' + esc(p.dari) + ' → ' + esc(p.ke) + '</b><span class="num">' + rp(p.jml) + '</span><span class="kv4-isut">' + apa + '</span>' +
        (kunci ? '' : aksiPindah(p)) + '</div>'; }).join('') + '</section>';
  }
  // tabel
  const nk = hp ? 3 : 5; I._kol = nk - 1;
  const cg = '<colgroup><col style="width:' + (hp ? 50 : 66) + 'px"><col' + (hp ? '' : ' style="width:' + (sp ? 28 : 30) + '%"') + '><col style="width:' + (hp ? 112 : 136) + 'px">' + (hp ? '' : '<col><col style="width:' + (sp ? 190 : 250) + 'px">') + '</colgroup>';
  const kepala = '<thead><tr><th>Tgl</th><th>Keterangan</th><th class="r">Jumlah</th>' + (hp ? '' : '<th>Kategori (subjek s.d. objek · pindah)</th><th>Merchant</th>') + '</tr></thead>';
  const dl = '<datalist id="kv4-dlm">' + [...new Set(D.merch.map((m) => m.nama).filter(Boolean))].sort().map((n) => '<option value="' + esc(n) + '"></option>').join('') + '</datalist><datalist id="kvt-dlrv">' + KVT.semuaTag(D).map((n) => '<option value="' + esc(n) + '"></option>').join('') + '</datalist>';
  const jml = (sen, abs) => '<td class="r num ' + (sen > 0 ? 'kv4-plus' : 'kv4-min') + '">' + (sen > 0 ? '+' : '−') + rp(abs) + '</td>';
  const tagIn = (x, k) => (x.ada || !k || k.jenis === 'lewati' || k.jenis === 'Pindah' ? '' : '<input type="text" class="kv3-merch kvt-tagrv" list="kvt-dlrv" data-i="rvTag" data-n="' + esc(x.kvId) + '" value="' + esc((S.rvTag || {})[x.kvId] || '') + '" placeholder="tag, boleh kosong" aria-label="Tag" autocapitalize="none" autocomplete="off">');
  const merchIn = (attr, v, ph) => '<input type="text" class="kv3-merch" list="kv4-dlm" ' + attr + ' value="' + esc(v) + '" placeholder="' + ph + '" autocomplete="off" aria-label="Merchant">';
  // status pindah baris yang sudah tersimpan: transaksinya tersimpan, pindahnya bisa lengkap / menunggu koran lawan / tidak ketemu
  const tagPindah = (x) => { const p = kvP[x.kvId]; if (!x.ada) return ''; const t0 = x.ada.find((t) => t.pindah);
    if (!p) return t0 ? ' · <b class="t-muted">⇄ pindah ' + (x.pos === 'Keluar' ? 'ke ' : 'dari ') + esc(t0.akunPindah || '?') + (D.koranAkun[t0.akunPindah] ? '' : ' (akun tanpa koran)') + (t0.biaya ? ' · biaya ' + rp(t0.biaya) : '') + '</b>' : ''; const lw = x.pos === 'Keluar' ? p.ke : p.dari, bi = p.biaya ? ' · biaya ' + rp(p.biaya) : '';
    return ' · ' + (p.status === 'lengkap' ? '<b class="t-ok">⇄ pindah lengkap · ' + esc(lw) + bi + '</b>' : p.status === 'menunggu' ? '<b class="t-warn">⇄ pindah menunggu koran ' + esc(lw) + bi + '</b>' : '<b class="t-err">⇄ pasangan tidak ketemu di koran ' + esc(lw) + '</b>'); };
  const baris = (x, diGrp) => {
    const k = I.K[x.n], u = I.U[x.n] || {}, ed = !ro && bisaUbah(I, x);
    const pi = kvIsu[x.kvId], cls = (pi ? ' kv4-pisu' : '') + (belum(x) && u.tier !== 'kunci' ? ' kv3-belum' : ubah(x) || baruSiap(x) ? ' kv3-ubah' : '') + (diGrp ? ' kv4-dlm' : '');
    const why = x.ada ? (ubah(x) ? (k && k.ulang ? 'diproses ulang' + (u.why ? ': ' + u.why : '') + ' — belum disimpan' : kosK(x) ? 'dulu tersimpan tanpa kategori' + (u.why ? ' · usulan: ' + u.why : '') + ' — belum disimpan' : 'diubah — belum disimpan') : kosK(x) ? 'tersimpan tanpa kategori' : 'tersimpan') : u.tier === 'kunci' ? 'dikunci' : u.tier === 'ragu' ? (k ? 'dipilih manual' : u.why || 'belum dikenal') : u.why || '';
    let kat = '';
    if (!hp) {
      if (!ed) kat = '<td>' + selTrx(x.kvId) + '</td><td class="ell">' + esc(merchDi(I, x.n)) + '</td>';
      else {
        const v = nilaiK(k), atr = I.merchBaru[x.n] && k && k.angId && k.jenis !== 'Pindah' && k.jenis !== 'pecah';
        kat = '<td>' + pemilih('rowPilih', x.n, x.pos, v, x.akun, 'full', 'bisaPecah') + '</td><td>' + (k && (k.jenis === 'Pindah' || k.jenis === 'tautkan') ? '<span class="t-muted">⇄ ' + esc(k.akunPindah || '') + '</span>' : merchIn('data-i="rvMerch" data-n="' + x.n + '"', merchDi(I, x.n), 'merchant')) + tagIn(x, k) +
          (atr ? '<label class="kv-cek kv4-atr" title="Baris baru di sheet Merchant UJI: nama tampil + kata kunci untuk impor berikutnya"><input type="checkbox" data-i="rvAturan" data-n="r' + x.n + '"' + (I.aturanOff['r' + x.n] ? '' : ' checked') + '> kata kunci <input type="text" class="kv4-kata" data-i="rvKata" data-n="r' + x.n + '" value="' + esc(I.kata['r' + x.n] != null ? I.kata['r' + x.n] : IMPOR.kataUsul(x.cb)) + '"></label>' : '') + '</td>';
      }
    }
    return '<tr class="kv3-r' + cls + '"><td class="t-muted">' + esc(MZ.tglLabel(x.tgl).replace(/ \d{2}(\d{2})$/, ' $1')) + '</td><td class="kv-cb"><span title="' + esc(x.cb) + '">' + esc(KV.rapi(x.cb)) + '</span><span class="sm t-muted">' + (cekDi(I, x) ? '<b class="t-err">! ' + esc(samarT(cekDi(I, x))) + '</b> · ' : '') + esc(samarT(why)) + tagPindah(x) + '</span>' + (bisaUlang(x) && !(k && k.ulang) ? '<button class="kv6-ulang" data-a="rvUlang" data-v="' + x.n + '" title="Hitung ulang baris ini dengan aturan sekarang">↻ Proses ulang</button>' : '') + (hp ? '<div class="kv3-hpkat">' + (ed && !(k && k.jenis === 'pecah') ? pemilih('rowPilih', x.n, x.pos, nilaiK(k), x.akun, 'full', '') : selTrx(x.kvId)) + '</div>' : '') + '</td>' + jml(x.sen, x.jml) + kat + '</tr>' +
      (k && k.jenis === 'pecah' && ed && !hp ? vPecahB(x) : '');
  };
  /* HP: tiap baris = kartu bersusunan sama dengan kartu info pindah — status · tanggal · jumlah di satu baris, lalu teks & isian selebar layar */
  const kartuHP = (x) => {
    const k = I.K[x.n], u = I.U[x.n] || {}, ed = !ro && bisaUbah(I, x), pi = kvIsu[x.kvId], ck = cekDi(I, x), ub = ubah(x), p = kvP[x.kvId], t0 = (x.ada || []).find((t) => t.pindah);
    const bd = ck ? ['!', 'Cek gagal', 'merah'] : pi ? ST_PINDAH[pi.status] : ub ? ['✎', 'Diubah', 'biru'] : x.ada ? ['✓', 'Tersimpan', 'hijau'] : u.tier === 'kunci' ? ['○', 'Dikunci', 'abu'] : putus(I, x) ? ['✎', 'Siap disimpan', 'biru'] : ['?', 'Perlu dipilih', 'kuning'];
    const lw = p ? (x.pos === 'Keluar' ? p.ke : p.dari) : t0 ? t0.akunPindah : '', judul = p || t0 ? '<b class="kvr-j">' + esc(x.pos === 'Keluar' ? x.akun + ' → ' + (lw || '?') : (lw || '?') + ' → ' + x.akun) + '</b>' : '';
    const ket = [ck ? '<span class="t-err">' + esc(samarT(ck)) + '</span>' : '', pi ? (pi.status === 'menunggu' ? 'Menunggu koran ' + esc(lw) + '; tersambung sendiri saat diimpor.' : 'Pasangannya tidak ketemu di koran ' + esc(lw) + '.') : p ? '⇄ pindah lengkap' : '', (p && p.biaya) || (t0 && t0.biaya) ? 'biaya ' + rp((p && p.biaya) || t0.biaya) : '', !x.ada && u.why && !(u.tier === 'ragu' && putus(I, x)) ? esc(samarT(u.why)) : '', ub && k && k.ulang ? 'diproses ulang, belum disimpan' : ''].filter(Boolean).join(' · ');
    return '<article class="kvr-k' + (ck || pi && pi.status !== 'menunggu' ? ' isu' : !x.ada && !putus(I, x) && u.tier !== 'kunci' ? ' perlu' : ub || baruSiap(x) ? ' ubah' : '') + '"><div class="kvr-a">' + badge(bd[0], bd[1], bd[2], '', '', 0) + '<span class="t-muted">' + tglPendek(x.tgl) + '</span><b class="num ' + (x.sen > 0 ? 'kv4-plus' : 'kv4-min') + '">' + (x.sen > 0 ? '+' : '−') + rp(x.jml) + '</b></div>' + judul + '<div class="kvr-cb">' + esc(KV.rapi(x.cb)) + '</div>' + (ket ? '<div class="kvr-ket">' + ket + '</div>' : '') +
      (ed && !(k && k.jenis === 'pecah') ? pemilih('rowPilih', x.n, x.pos, nilaiK(k), x.akun, 'full', '') + tagIn(x, k) : selTrx(x.kvId)) + (bisaUlang(x) && !(k && k.ulang) ? '<button class="btn" data-a="rvUlang" data-v="' + x.n + '">↻ Proses ulang</button>' : '') + '</article>';
  };
  const Gd = I.G.filter((g) => g.doc === I.doc), multi = Gd.filter((g) => g.rows.length > 1).sort((p, r) => r.rows.length - p.rows.length || p.nama.localeCompare(r.nama)), tunggal = Gd.filter((g) => g.rows.length === 1).map((g) => I.L[g.rows[0]]).sort((p, r) => p.tgl.localeCompare(r.tgl) || p.n - r.n);
  let isi = '';
  multi.forEach((g) => {
    const xs = g.rows.map((n) => I.L[n]), tampil = xs.filter(lolos); if (!tampil.length) return;
    if (hp) { const tot = xs.reduce((q1, x) => q1 + x.sen, 0), ed = !ro && xs.some((x) => bisaUbah(I, x)), v = grpNilai(I, g), atr = ed && I.sentuh[g.i] && v.startsWith('A:');
      isi += '<div class="kvr-g"><div class="kvr-gh"><b>' + esc(g.nama) + '</b><small>' + xs.length + ' baris</small><b class="num ' + (tot > 0 ? 'kv4-plus' : 'kv4-min') + '">' + (tot > 0 ? '+' : '−') + rp(Math.abs(tot)) + '</b></div>' + (ed ? pemilih('grpPilih', g.i, g.pos, v === '*' ? '' : v, xs[0].akun, 'full', '', v === '*' ? 'campuran · pilih untuk semua' : '— pilih untuk ' + xs.length + ' baris —') : '') +
        (atr ? '<label class="kv-cek kv4-atr"><input type="checkbox" data-i="rvAturan" data-n="g' + g.i + '"' + (I.aturanOff['g' + g.i] ? '' : ' checked') + '> jadikan aturan · kata kunci <input type="text" class="kv4-kata" data-i="rvKata" data-n="g' + g.i + '" value="' + esc(kataGrp(I, g)) + '"></label>' : '') + '</div>' + tampil.map(kartuHP).join(''); return; }
    const tot = xs.reduce((s, x) => s + x.sen, 0), ed = !ro && xs.some((x) => bisaUbah(I, x)), v = grpNilai(I, g), atr = ed && I.sentuh[g.i] && v.startsWith('A:');
    isi += '<tr class="kv4-gh"><td colspan="2"><div class="kv4-ghn"><b class="ell">' + esc(g.nama) + '</b><span class="t-muted">' + xs.length + ' baris</span>' +
      (atr ? '<label class="kv-cek kv4-atr" title="Simpan sebagai aturan di sheet Merchant UJI: impor berikutnya otomatis"><input type="checkbox" data-i="rvAturan" data-n="g' + g.i + '"' + (I.aturanOff['g' + g.i] ? '' : ' checked') + '> jadikan aturan · kata kunci <input type="text" class="kv4-kata" data-i="rvKata" data-n="g' + g.i + '" value="' + esc(kataGrp(I, g)) + '"></label>' : '') + '</div>' + (hp && ed ? '<div class="kv3-hpkat">' + pemilih('grpPilih', g.i, g.pos, v === '*' ? '' : v, xs[0].akun, 'full', '', v === '*' ? 'campuran · pilih untuk semua' : '— pilih untuk ' + xs.length + ' baris —') + '</div>' : '') + '</td>' + jml(tot, Math.abs(tot)) +
      (hp ? '' : ed ? '<td>' + pemilih('grpPilih', g.i, g.pos, v === '*' ? '' : v, xs[0].akun, 'full', '', v === '*' ? 'campuran · pilih untuk ' + xs.length + ' baris' : '— pilih untuk ' + xs.length + ' baris —') + '</td><td>' + merchIn('data-i="rvGMerch" data-n="' + g.i + '"', grpMerch(I, g), 'merchant untuk ' + xs.length + ' baris') + '</td>' : '<td></td><td></td>') + '</tr>';
    isi += tampil.map((x) => baris(x, 1)).join('');
  });
  const tt = tunggal.filter(lolos);
  if (tt.length && hp) isi += (multi.length ? '<div class="kvr-g kvr-l"><div class="kvr-gh"><b>Baris lainnya</b><small>' + tt.length + ' baris</small></div></div>' : '') + tt.map(kartuHP).join('');
  else if (tt.length) isi += '<tr class="kv4-gh kv4-ghl"><td colspan="' + nk + '"><div class="kv4-ghn"><b>Baris lainnya</b><span class="t-muted">' + tunggal.length + ' baris tanpa pasangan</span></div></td></tr>' + tt.map((x) => baris(x, 0)).join('');
  if (bag && !isi && I.saring !== 'pindah') return '';
  if (hp) h += '<section class="kvr">' + (isi || '<div class="card empty">' + (I.saring === 'pindah' || I.saring === 'cek' ? 'Tidak ada baris koran ini yang terkena. Lihat daftar di atas.' : 'Tidak ada baris yang cocok.') + '</div>') + '</section>';
  else h += '<section class="card kv3-koran">' + dl + '<div class="tbsc"><table class="tb kv3-ktb">' + cg + kepala + '<tbody class="' + (S.anim.data ? 'kv-ganti' : '') + '">' + (isi || '<tr><td colspan="' + nk + '" class="empty">' + (I.saring === 'pindah' || I.saring === 'cek' ? 'Tidak ada baris koran ini yang terkena — lihat daftar di atas (baris pasangannya ada di koran akun lain).' : 'Tidak ada baris yang cocok.') + '</td></tr>') + '</tbody></table></div></section>';
  if (bag) return h;
  if (!ro || nBaru || nUbah) h += vSimpanRv(I);
  return h;
}
/* tindakan untuk satu isu pindah: pasangkan dengan calon di koran lawan, atau ubah transaksinya */
function aksiPindah(p) {
  const D = S.D, k = p.kKeluar || p.kMasuk, t = D.trx.find((x) => x.kvId === k.id), C = p.status === 'menunggu' ? [] : KVT.calonPasangan(D, X.pindah, p), dis = (x) => (t && D.trx.some((z) => z.kvId === x.id) ? '' : ' disabled title="Simpan dulu kategori kedua barisnya"');
  return '<div class="kvi-aksi">' + (t && brs().auto.some((a) => a.x.id === t.id || (a.m && a.m.id === t.id)) ? '<button class="btn pri" data-a="brBuka">⇄ Pasangannya ada · Susun pindah</button>' : '') + C.map((o) => '<button class="btn kvi-calon" data-a="rvPasang" data-v="' + esc(k.id + '~' + o.k.id) + '"' + dis(o.k) + '><b>Pasangkan</b> ' + tglPendek(o.k.tgl) + ' · ' + esc(o.k.akun) + ' · ' + rp(o.k.kredit || o.k.debet) + (o.biaya ? ' · biaya ' + rp(o.biaya) : '') + '<small class="ell">' + esc(KV.rapi(o.k.cb || '')) + '</small></button>').join('') +
    (t ? '<button class="btn" data-a="rvTrx" data-v="' + esc(t.id) + '">✎ ' + (C.length ? 'Bukan pindah / ubah' : 'Ubah: bukan pindah atau akun lain') + '</button>' : '<span class="t-muted">Baris ini belum disimpan. Pilih kategorinya di tabel, lalu Simpan.</span>') + '</div>';
}
const rvSegar = () => { const I = S.trx; if (S.view !== 'review' || !I) return; const s = I.saring === 'cek' ? '' : I.saring, q = I.cari; if (rvMulai(I.ids, I)) Object.assign(S.trx, { saring: s, cari: q }); };
function vLagi(d, kunci, st) {
  const H = KV.rencanaHapus(S.D, d.id);
  return '<div class="kv2-lagi kv3-lagi" role="menu"><button data-a="timpa" data-v="' + esc(d.id) + '"' + (kunci ? ' disabled' : '') + '>Timpa dengan koran baru…</button><button data-a="dokKosong" data-v="' + esc(d.id) + '"' + (kunci || !st.sudah ? ' disabled' : '') + '>Kosongkan transaksi (uji ulang)…</button><button data-a="hapusImpor" data-v="' + esc(d.id) + '"' + (H.alasan.length ? ' disabled title="' + esc(H.alasan.join(' ')) + '"' : '') + ' class="bahaya">Hapus impor…</button>' + (H.alasan.length ? '<small>' + esc(H.alasan[0]) + '</small>' : '') + '</div>';
}

/* ---------- simpan (baris baru) / update (baris yang sudah bertransaksi) ---------- */
async function rvSimpan() {
  const I = S.trx, D = S.D; S.pk = null;
  // "Belum dirinci" dibuat di memori saat koran dibuka; bila data sudah dibangun ulang sejak itu, pasang lagi
  I.L.forEach((x) => { const k = I.K[x.n]; if (k && k.drJ && !D.angBy[k.angId]) k.angId = KVC.angDr(D, k.drJ).id; });
  const baru = [], Kb = {}, R0 = [], hapusKv = [];
  I.L.forEach((x) => {
    if (!putus(I, x) || KV.terkunci(D, x.akun, x.rekon)) return; const k = I.K[x.n];
    if (!x.ada) { if (k.jenis !== 'lewati') { baru.push(x); Kb[x.n] = Object.assign({}, k); const uk = (I.U[x.n] || {}).ket; if (uk && !k.ket && k.jenis !== 'Pindah' && k.jenis !== 'tautkan') Kb[x.n].ket = uk; } return; }
    if (tandaK(k) === tandaK(I.K0[x.n])) return;
    const t = x.ada[0];
    if (x.ada.length === 1 && !t.pindah && !['pecah', 'Pindah', 'lewati', 'tautkan'].includes(k.jenis)) {
      // ubah di tempat: Id transaksi tetap
      const a = D.angBy[k.angId] || {}, m = { id: KVT.idMerch(D, k.merch || '', k.angId) };
      const nilai = { 'Anggaran Id': k.angId, Kategori: a.kat || '', Subkategori: a.sub || '', Subjek: a.subj || '', Objek: a.obj || '', Kelompok: a.kel || '', Merchant: k.merch || '', 'Merchant Id': m.id || '' };
      const lama = { 'Anggaran Id': t.angId, Kategori: t.kat, Subkategori: t.sub, Subjek: t.subj, Objek: t.obj, Kelompok: t.kel, Merchant: t.merch, 'Merchant Id': t.merchId };
      Object.keys(nilai).forEach((c) => { if (String(lama[c] || '') !== String(nilai[c] || '')) R0.push({ sheet: 'Transaksi', row: t._r, kolom: c, lama: lama[c], baru: nilai[c], alasan: 'review ' + x.kvId }); });
    } else {
      // pecah / pindah / lewati: transaksi lama diganti (sisi lawan sementara ikut)
      hapusKv.push(x.kvId);
      if (k.jenis !== 'lewati') { const c = Object.assign({}, k), k0 = I.K0[x.n]; if (!k.ulang && c.jenis === 'Pindah' && k0 && k0.jenis === 'Pindah' && k0.akunPindah === c.akunPindah && k0.idPindah) c.idPindah = k0.idPindah; baru.push(x); Kb[x.n] = c; }
    }
  });
  const calon = [];
  I.G.forEach((g) => { if (g.rows.length < 2 || !I.sentuh[g.i] || I.aturanOff['g' + g.i]) return; const v = grpNilai(I, g); if (!v.startsWith('A:')) return; calon.push({ kata: kataGrp(I, g), angId: v.slice(2), pos: g.pos, merch: grpMerch(I, g) || g.nama }); });
  I.L.forEach((x) => { const k = I.K[x.n]; if (!I.merchBaru[x.n] || I.aturanOff['r' + x.n] || !k || !k.angId || k.jenis === 'Pindah' || k.jenis === 'pecah') return; calon.push({ kata: I.kata['r' + x.n] != null ? I.kata['r' + x.n] : IMPOR.kataUsul(x.cb), angId: k.angId, pos: x.pos, merch: k.merch || '' }); });
  calon.forEach((r) => { r.kata = String(r.kata || '').replace(/^\s*(keluar|masuk)-/i, ''); });   // arah ditambahkan sendiri saat disimpan
  const sdh = {}, aturan = calon.filter((r) => { if (!r || MZ.norm(r.kata).length < 3 || !r.angId) return false; const kk = r.pos + '|' + MZ.norm(r.kata); if (sdh[kk] || D.merch.some((m) => KVM.kunciKata(m) === KVM.kunciKata(KVM.pisahKata(r.kata)) && (!m.arah || m.arah === r.pos))) return false; sdh[kk] = 1; return true; });
  let R;
  try { aturan.forEach((r) => KVM.cekKata(r.kata)); R = baru.length || aturan.length ? KVB.rencana(D, baru, Kb, I.U, aturan, waktuKini()) : { ubah: [], tambah: [], hapusBaris: [] }; } catch (e) { return pesan(e.message, true); }
  R.ubah.push(...R0);
  Object.entries(S.rvTag || {}).forEach(([kv, v]) => { const tg = KVT.rapiTag(v); if (!tg) return; R.tambah.forEach((t) => { if (t.sheet === 'Transaksi' && t.values['Konversi Item Id'] === kv) t.values.Tag = tg; }); const x = baru.find((z) => z.kvId === kv), c = x && Kb[x.n]; if (c && c.jenis === 'tautkan') { const t = D.trx.find((z) => z.id === c.trxId); if (t) KVT.set(R, t, { Tag: KVT.gabungTag(t.tag, tg) }, 'tag'); } });
  if (hapusKv.length) { KVB.bawaCatatan(D, R, hapusKv); const H = KVB.trxIkut(D, hapusKv), tetap = new Set(Object.values(Kb).filter((c) => c.jenis === 'tautkan').map((c) => c.trxId));
    H.trx.concat(H.sem).filter((t) => !tetap.has(t.id)).forEach((t) => R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'review: diganti' })); }
  const dipakai = {}; R.tambah.forEach((t) => { if (t.sheet === 'Transaksi' || t.sheet === 'Merchant') dipakai[t.values['Anggaran Id']] = 1; }); R0.forEach((u) => { if (u.kolom === 'Anggaran Id') dipakai[u.baru] = 1; });
  D.ang.filter((a) => a._baru && !a._dr && dipakai[a.id]).forEach((a) => R.tambah.unshift({ sheet: 'Anggaran', alasan: 'subjek baru', values: { 'Anggaran Id': a.id, Pos: a.pos, Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj, Kelompok: a.kel } }));
  const nb = baru.filter((x) => !x.ada), otomatis = nb.filter((x) => { const u = I.U[x.n]; return u && u.tier !== 'ragu' && nilaiK(Kb[x.n]) === nilaiK(u); }).length, nU = new Set(R0.map((u) => u.row)).size + hapusKv.length;
  const stat = { lingkup: I.ids.map((id) => id.replace(/^KV-/, '')).join(', '), total: nb.length, trx: R.tambah.filter((t) => t.sheet === 'Transaksi').length, otomatis, ubah: nU, tinjau: nb.filter((x) => (I.U[x.n] || {}).tier === 'ragu').length, aturan: R.tambah.filter((t) => t.sheet === 'Merchant').length, sem: R.tambah.filter((t) => t.sheet === 'Transaksi' && !t.values['Konversi Item Id']).length };
  const sesi = { ids: I.ids, doc: I.doc };
  if (await tulis(R, 'Review ' + stat.lingkup)) { S.rvTag = {}; S.statB = stat; rvMulai(sesi.ids, sesi); pesan([stat.total ? stat.total + ' baris disimpan (' + Math.round(stat.otomatis / stat.total * 100) + '% otomatis)' : '', nU ? nU + ' diperbarui' : '', stat.aturan ? stat.aturan + ' aturan baru' : ''].filter(Boolean).join(' · ')); }
}

/* saldo koran beda dengan sheet Dokumen: sebab + langkah perbaikan */
function vSelisih(d) {
  const o = KV.selisihSebab(S.D, X.docs)[d.id] || KV.kembarDok(S.D, d.id); if (!o) return '';
  const bl = (x) => esc(MZ.ymLabel(x.rekon, 1)), btn = (a, v, t, pri) => '<button class="btn' + (pri ? ' pri' : '') + '" data-a="' + a + '" data-v="' + esc(v) + '">' + t + '</button>';
  const F = {
    kembar: () => { const dl = X.docs.find((x) => x.id === o.lain) || {}, semua = o.n === o.nIni;
      return ['Baris koran ini juga ada di file lain', o.n + ' dari ' + o.nIni + ' baris koran ini persis sama dengan baris di koran ' + esc(dl.akun || '') + ' ' + esc(MZ.ymLabel(dl.rekon || '', 1)) + (dl.file ? ' (' + esc(dl.file) + ')' : '') + '. Periode dua file ini tumpang tindih, jadi baris itu terhitung dua kali dan pasangan pindahnya ikut kacau.' + (semua ? ' Semua barisnya sudah ada di file itu, jadi impor yang ini bisa dihapus.' : d.rekon > (dl.rekon || '') ? ' Unggah ulang file yang sama lewat tombol di samping: ' + o.n + ' baris yang sudah ada di koran ' + esc(MZ.ymLabel(dl.rekon || '', 1)) + ' dilewati (transaksinya ikut dihapus, pratinjau dulu), baris lainnya dan kategorinya tetap.' : ' Bereskan di koran ' + esc(MZ.ymLabel(dl.rekon || '', 1)) + ' (file yang sesudahnya).'), btn('rvBuka', o.lain, 'Buka koran ' + esc(MZ.ymLabel(dl.rekon || '', 1))) + (semua ? btn('hapusImpor', d.id, 'Hapus impor ini…') : d.rekon > (dl.rekon || '') ? btn('timpa', d.id, 'Unggah ulang file ini (lewati baris kembar)', 1) : '')]; },
    awal: () => ['Saldo awal akun belum sama dengan koran pertama', 'Saldo Awal ' + esc(d.akun) + ' di sheet Akun ' + rp(o.akun) + ', sedangkan koran ' + bl(d) + ' dimulai dari ' + rp(o.koran) + ' (beda ' + rp(Math.abs(o.beda)) + '). Semua koran sesudahnya ikut beda.', btn('selAwal', d.id, 'Samakan Saldo Awal akun', 1)],
    celah: () => ['Saldo tidak menyambung dari ' + bl(o.dari), 'Koran ini dimulai dari saldo yang berbeda ' + rp(Math.abs(o.beda)) + ' dengan saldo akhir koran ' + bl(o.dari) + '. Biasanya ada koran yang terlewat di antaranya, atau salah satunya file yang keliru.', btn('imKe', 'impor', 'Buka Impor') + btn('timpa', d.id, 'Ganti file koran ini')],
    isi: () => ['Baris koran ini di sheet Konversi tidak lengkap', 'Sheet Dokumen mencatat ' + o.baris[0] + ' baris, di sheet Konversi ada ' + o.baris[1] + (o.beda ? ' (total beda ' + rp(Math.abs(o.beda)) + ')' : '') + '. Impor ulang file yang sama untuk menimpanya — kategori yang sudah tersimpan tetap.', btn('timpa', d.id, 'Impor ulang koran ini', 1)],
    turunan: () => ['Bedanya terbawa dari koran sebelumnya', 'Koran ini sendiri sudah benar. Saldo dihitung berantai, jadi beda di koran ' + (o.asal ? bl(o.asal) : 'sebelumnya') + ' ikut terbawa ke sini — perbaiki di sana, yang ini ikut beres.', o.asal ? btn('rvBuka', o.asal.id, 'Buka koran ' + bl(o.asal)) : '']
  }, T = F[o.jenis]();
  return '<div class="kv2-info kvt-awas kvs-sel"><span><b>' + T[0] + '</b><br>' + T[1] + '</span><span class="kvs-selb">' + T[2] + '</span></div>';
}
/* ---------- aksi v3 ---------- */
Object.assign(A, {
  async dobelRapikan() {
    const db = KVB.dobel(S.D); if (!db.L.length) return pesan(db.kunci.length ? db.kunci.length + ' baris ada di bulan terkunci (' + [...new Set(db.kunci.map((k) => k.akun + ' ' + MZ.ymLabel(k.rekon, 1)))].join(', ') + '). Buka kuncinya dulu, lalu hapus gandanya.' : 'Tidak ada yang tercatat dua kali.', !!db.kunci.length);
    const cth = db.L.slice(0, 6).map((x) => '· ' + MZ.tglLabel(x.k.tgl) + ' ' + x.k.akun + ' ' + rp(x.simpan.jml) + ' → disimpan: ' + (x.simpan.pindah ? 'pindah ' + (x.simpan.pos === 'Keluar' ? 'ke ' : 'dari ') + x.simpan.akunPindah : x.simpan.subj || 'tanpa kategori')).join('\n');
    if (!await tanya('Hapus transaksi ganda di ' + db.L.length + ' baris koran?', 'Tiap baris koran ini punya dua transaksi atau lebih, masing-masing dengan jumlah penuh. Satu disimpan (yang berkategori/berpasangan), ' + db.R.hapusBaris.length + ' lainnya dihapus.\n\n' + cth + (db.L.length > 6 ? '\n· … ' + (db.L.length - 6) + ' lagi' : '') + '\n\nCadangan dibuat dulu.', 'Rapikan', true)) return;
    if (await tulis(db.R, db.R.hapusBaris.length + ' transaksi ganda dihapus', true)) rvSegar();
  },
  async ke(el) {
    const v = el.dataset.v; if (v === 'impor' && !IMTAB.includes(S.view) && S.impTab && S.impTab !== 'impor') return A.imKe({ dataset: { v: S.impTab } }); if (v === S.view || (v === 'impor' && IMTAB.includes(S.view))) return;
    rvDraf();
    ke(v);
  },
  imKe(el) { const v = el.dataset.v; if (v === S.view) return; rvDraf(); if (v === 'review') rvLanjut(); else ke(v); window.scrollTo(0, 0); },
  async kembali() {
    const h = (S.hist || [])[S.hist.length - 1]; if (!h) return;
    rvDraf();
    S.hist.pop(); Object.assign(S, { view: h.view, lKoran: h.lKoran, form: null, tU: null, catat: null, agL: null, agE: null, tDim: null, notif: false, pk: null, dokLagi: false, intip: null }); S.anim.view = true;
    if (h.view === 'review' && h.rv && rvMulai(h.rv.ids, h.rv)) S.trx.saring = h.rv.saring || '';
  },
  notifBuka() { S.notif = true; },
  notifTutup() { S.notif = false; S.cekBuka = ''; S.notifMerch = false; },
  notifMerch() { S.notifMerch = !S.notifMerch; },
  // dari notifikasi: langsung ke halaman review (tanpa dialog "Lihat koran?"; perubahan yang belum disimpan tetap ditanyakan)
  async selAwal(el) {
    const d = X.docs.find((x) => x.id === el.dataset.v), o = d && KV.selisihSebab(S.D, X.docs)[d.id], a = d && S.D.akunBy[d.akun]; if (!o || o.jenis !== 'awal' || !a) return;
    const lama = S.D.trx.filter((t) => t.akun === a.nama && t.tgl < d.mulai).length;
    if (!await tanya('Samakan Saldo Awal ' + a.nama + '?', 'Saldo Awal di sheet Akun: ' + rp(o.akun) + (a.tglAwal ? ' per ' + MZ.tglLabel(a.tglAwal) : '') + '\nDiganti jadi: ' + rp(o.koran) + ' per ' + MZ.tglLabel(d.mulai) + ' (saldo awal koran ' + MZ.ymLabel(d.rekon, 1) + ')' + (lama ? '\n\n' + lama + ' transaksi ' + a.nama + ' bertanggal sebelum koran ini tidak lagi ikut menghitung saldo awal.' : ''), 'Samakan')) return;
    const R = { ubah: [{ sheet: 'Akun', row: a._r, kolom: 'Saldo Awal', lama: (a.saldoAwal || 0) / 100, baru: o.koran / 100, alasan: 'samakan dengan koran ' + d.rekon }], tambah: [], hapusBaris: [] };
    if (a.tglAwal !== d.mulai) R.ubah.push({ sheet: 'Akun', row: a._r, kolom: 'Tanggal Saldo Awal', lama: a.tglAwal || '', baru: d.mulai, alasan: 'samakan dengan koran ' + d.rekon });
    if (await tulis(R, 'Saldo Awal ' + a.nama)) pesan('Saldo Awal ' + a.nama + ' disamakan dengan koran ' + MZ.ymLabel(d.rekon, 1) + '.');
  },
  async rvBuka(el) {
    const d = X.docs.find((x) => x.id === el.dataset.v); if (!d) return;
    rvDraf();
    if (!rvMulai([d.id])) return;
    const s = el.dataset.s || ''; if (s === 'cek') { S.trx.cekL = NOTIF_CEK[d.id] || []; S.trx.cekK = new Map(S.trx.cekL.map((c) => [c.k, c.teks])); }
    S.trx.saring = s; ke('review'); window.scrollTo(0, 0);
  },
  lKoranBuka(el) { S.lKoranDari = S.form || null; S.form = null; S.lKoran = el.dataset.v; S.notif = false; S.notifMerch = false; },
  lKoranTutup() { S.lKoran = null; if (S.lKoranDari) { S.form = S.lKoranDari; S.lKoranDari = null; } },
  // catatan sementara yang tidak punya baris koran pasangan (mis. salah pilih pindah) — dihapus setelah konfirmasi
  async semHapus(el) {
    const t = S.D.trx.find((x) => x.id === el.dataset.v); if (!t) return;
    if (!await tanya('Hapus catatan sementara?', t.akun + ' · ' + MZ.tglLabel(t.tgl) + ' · ' + MZ.rp(t.jml) + '\n' + (t.cb || '') + '\n\nCatatan ini dibuat dari koran akun lain dan tidak punya baris di koran ' + t.akun + '. Sisi pindah di koran asalnya tetap ada — ubah kategorinya di sana bila memang bukan pindah.', 'Hapus', true)) return;
    if (await tulis({ ubah: [], tambah: [], hapusBaris: [{ sheet: 'Transaksi', row: t._r, alasan: 'sementara tanpa pasangan' }] }, 'Hapus sementara')) { const I = S.trx; if (I) rvMulai(I.ids, I); }
  },
  async periodeTerap() { if (adaPerubahanRv()) return pesan('Simpan dulu perubahan kategori di koran ini.', true); await tCoba(async () => { const H = KV.rencanaPeriode(S.D); if (!H.n) return pesan('Semua transaksi sudah memakai bulan anggaran 25–24.');
    if (!await tanya('Sesuaikan ' + H.n + ' transaksi ke bulan anggaran 25–24?', H.G.map((o) => '25–' + new Date(+o.ym.slice(0, 4), +o.ym.slice(4), 0).getDate() + ' ' + MZ.ymLabel(o.ym, 1) + ': ' + o.L.length + ' transaksi → ' + MZ.ymLabel(MZ.ymAdd(o.ym, 1))).join('\n') + '\n\nYang berubah hanya kolom Bulan Transaksi, termasuk di bulan terkunci. Tanggal, nominal, saldo, dan koran tetap. Cadangan dibuat dulu di perangkat ini.', 'Sesuaikan')) return;
    await tulis(H.R, H.n + ' transaksi disesuaikan', true); }); },
  rapikan() { return A.brBuka(); },
  rvTrx(el) { if (adaPerubahanRv()) return pesan('Simpan dulu perubahan kategori di koran ini, baru ubah transaksinya.', true); return A.tBuka(el); },
  async rvPasang(el) { if (adaPerubahanRv()) return pesan('Simpan dulu perubahan kategori di koran ini, baru pasangkan.', true); await tCoba(async () => { const [a, b] = el.dataset.v.split('~'), H = KVS.pasangkan(S.D, a, b); if (!await tanya('Pasangkan dua baris ini?', ['Keduanya menjadi satu pindah antar akun.'].concat(H.info).join('\n'), 'Pasangkan')) return; if (await tulis(H.R, 'Pindah dipasangkan')) { rvSegar(); } }); },
  async rvKonfirm(el) {
    const d = X.docs.find((x) => x.id === el.dataset.v); if (!d) return;
    rvDraf();
    const st = (X.stTrx || {})[d.id] || {};
    if (!await tanya('Lihat koran ' + d.akun + ' · ' + MZ.ymLabel(d.rekon) + '?', d.baris + ' baris · saldo akhir ' + MZ.rp(d.saldoAkhir) + '\n' + (st.belum ? st.belum + ' baris belum dikategorikan.' : 'Semua baris sudah bertransaksi — bisa direview ulang.'), 'Buka koran')) return;
    if (rvMulai([d.id])) ke('review');
  },
  async rvGeser(el) {
    const id = el.dataset.v; if (!id || !S.trx) return;
    rvDraf();
    if (rvMulai([id])) { S.dokLagi = false; S.anim.data = true; window.scrollTo(0, 0); }
  },
  async rvStatus(el) { if (el.dataset.k === 'pindah') return A.brBuka(); const a = el.dataset.v, k = el.dataset.k, o = statusKoran(a)[k]; if (!o) return; rvDraf();
    if (!rvMulai(o.docs, { doc: '*' })) return; S.trx.saring = STK[k][3]; ke('review'); window.scrollTo(0, 0); },
  rvDoc(el) { S.trx.doc = el.dataset.v; S.dokLagi = false; S.anim.data = true; rvPeriode(); },
  rvSaring(el) { const v = el.dataset.v; S.trx.saring = v && S.trx.saring === v && v === 'pindahL' ? '' : v; S.anim.data = true; },
  // proses ulang (satu baris atau semua baris tersaring yang bisa): klasifikasi ulang seolah baris baru; disimpan lewat Update
  rvUlang(el) {
    const I = S.trx, D = S.D, dUl = el.dataset.v === 'semua' ? I.doc : I.L[+el.dataset.v].doc, d = X.docs.find((z) => z.id === dUl) || {}, P = KV.pindahDi(X.pindah, d.akun, d.rekon), isu = {};
    P.filter((p) => p.status !== 'lengkap').forEach((p) => [p.kKeluar, p.kMasuk].forEach((k) => { if (k) isu[k.id] = p; }));
    const boleh = (x) => x.doc === dUl && perluUlang(I, x, isu[x.kvId]);
    const xs = el.dataset.v === 'semua' ? I.L.filter(boleh) : [I.L[+el.dataset.v]].filter((x) => x && boleh(x)); if (!xs.length) return;
    const U2 = KVB.klasifikasi(D, xs.map((x) => Object.assign({}, x, { ada: undefined })), pemilikCfg());
    let n = 0;
    xs.forEach((x) => { const u = U2[x.n]; if (!u) return; I.U[x.n] = Object.assign({}, u);
      I.K[x.n] = Object.assign({}, u.angId || u.jenis === 'tautkan' || u.jenis === 'Pindah' ? u : I.K0[x.n], { ulang: 1 }); n++; });
    pesan(n + ' baris dihitung ulang — periksa usulannya, lalu Update.');
  },
  async rvBatal() { if (await tanya('Batalkan perubahan?', 'Keputusan yang belum disimpan dikembalikan ke kondisi tersimpan.', 'Batalkan', true)) { const I = S.trx; I.L.forEach((x) => { delete (S.rvD || {})[x.kvId]; }); buangAngBaru(); rvMulai(I.ids, I); } },
  rvSimpan() { return rvSimpan(); },
  timpa(el) { S.dokLagi = false; const id = el.dataset.v; ke('impor'); S.imp = impBaru(); pesan('Pilih file koran pengganti. Gerbang validasi tetap berlaku: saldo harus menyambung ke bulan sebelum & sesudahnya.'); pilihFile(id); },
  dokLagi() { S.dokLagi = !S.dokLagi; },
  perBuka() { S.perPop = !S.perPop; S.perPopThn = ''; },
  perThn(el) { const T = tahunAktif(), i = T.list.indexOf(S.perPopThn || T.thn) + +el.dataset.v; if (!T.list[i]) return; if (rvDok()) S.perPopThn = T.list[i]; else { S.thn = T.list[i]; S.perPopThn = ''; S.anim.data = true; } },
  async perBln(el) {
    const d = rvDok();
    if (d) { const ym = (S.perPopThn || tahunAktif().thn) + el.dataset.v, t = X.docs.find((x) => x.akun === d.akun && x.rekon === ym); S.perPop = false; if (t && t.id !== d.id) await A.rvGeser({ dataset: { v: t.id } }); return; }
    S.thn = S.perPopThn || S.thn; S.perPopThn = ''; S.bln = el.dataset.v; S.perPilih = true; S.perPop = false; S.anim.data = true;
  },
  async perGeser(el) { const g = perGeser(tahunAktif(), +el.dataset.v); if (!g) return; S.perPop = false; if (g.id) return A.rvGeser({ dataset: { v: g.id } }); S.thn = g.thn; S.bln = g.bln; S.perPilih = true; S.anim.data = true; }
});
function inputRv(el, ketik) {
  const k = el.dataset.i, I = S.trx;
  if (!I) return false;
  if (k === 'rvCari') { I.cari = el.value; cariNanti(); return true; }
  if (k === 'rvKata') { I.kata[el.dataset.n] = el.value.trim(); return true; }
  if (ketik) return false;
  if (k === 'rvTag') { (S.rvTag = S.rvTag || {})[el.dataset.n] = el.value; return true; }
  if (k === 'rvMerch') { const n = +el.dataset.n, v = el.value.trim(); I.merchBaru[n] = pakaiMerch(I, [n], v); render(); return true; }
  if (k === 'rvGMerch') { const g = I.G[+el.dataset.n], v = el.value.trim(); const baru = pakaiMerch(I, g.rows, v); g.rows.forEach((n) => { I.merchBaru[n] = false; }); if (baru || v) I.sentuh[g.i] = 1; render(); return true; }
  if (k === 'rvAturan') { if (el.checked) delete I.aturanOff[el.dataset.n]; else I.aturanOff[el.dataset.n] = 1; return true; }
  return false;
}
let rzT; window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (S.scr === 'app') render(); }, 150); });
