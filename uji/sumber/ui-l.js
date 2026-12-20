/* ===== Maalmizaniy · UJI menu Pinjaman — Hutang · Piutang · Penerima + laci isian (logika: kvl.js) =====
   Hutang/Piutang: sisa per pinjaman, klik baris = mutasi per bulan; klik bulan = kotak ringkas transaksinya.
   Penerima: aturan uang keluar/masuk per orang; "Terapkan" mengubah transaksi lama dengan pratinjau. CSS berawalan kvl-. */
const lG = () => (S.pjL = S.pjL || { tab: 'hutang', st: 'aktif', q: '', buka: {} });
const ATL = { kategori: ['▣', 'Kategori tetap', 'biru'], paket: ['✂', 'Paket dipecah', 'biru'], pinjaman: ['⇆', 'Pinjaman', 'kuning'], tampungan: ['⇄', 'Tampungan', 'abu'] };
const pilL = (at) => { const x = ATL[at]; return x ? badge(x[0], x[1], x[2], '', '', 0) : badge('?', 'Belum diatur', 'merah', '', '', 0); };
const cariL = (...L) => { const q = MZ.norm(lG().q); return !q || MZ.norm(L.join(' ')).indexOf(q) >= 0; };
const pjNama = (id) => (S.D.pinj.find((p) => p.id === id) || {}).nama || id || '';
/* akun titipan orang: tampungan yang bukan e-wallet, belanja online, atau tunai */
const akunTitip = () => S.D.akun.filter((a) => a.jenis === 'tampungan' && a.nama !== KVL.TLG && !/go-?pay|\bgpy\b|\bewa\b|ovo|\bdana\b|shopee|\bshp\b|linkaja|belanja|online|tunai|cash|wallet|e-?money|flazz/i.test(a.nama + ' ' + (a.tipe || '')));
function chipL() { const g = lG(), L = []; if (g.tab !== 'penerima' && g.st !== 'aktif') L.push(chipN('Status', g.st === 'lunas' ? 'Lunas' : 'Semua', '', 'data-a="lSt" data-v="aktif"')); if (g.q) L.push(chipN('Cari', g.q, '', 'data-a="lCariX"')); return L; }
function bilahL(hp) {
  const g = lG(), D = S.D, nH = D.pinj.filter((p) => p.jenis !== 'Piutang').length, nP = D.pinj.length - nH, nN = KVL.penerima(D).length;
  return '<span class="kv-seg kvg-tab">' + [['hutang', 'Hutang', nH], ['piutang', 'Piutang', nP], ['penerima', 'Penerima', nN]].map(([v, l, n]) => '<button class="' + (g.tab === v ? 'on' : '') + '" data-a="lTab" data-v="' + v + '">' + l + (n ? ' · ' + n : '') + '</button>').join('') + '</span>' +
    '<label class="kv-cari kvn-cari">' + IKCARI + '<input type="search" data-i="lCari" value="' + esc(g.q) + '" placeholder="' + (g.tab === 'penerima' ? 'Cari penerima…' : 'Cari pinjaman…') + '" aria-label="Cari" enterkeyhint="search"></label>';
}
const kanL = () => (lG().tab === 'penerima' ? '<button class="btn pri" data-a="lPnBaru">+ Penerima</button>' : (lG().tab === 'hutang' && S.D.pinj.some((p) => p.jenis !== 'Piutang') && !diHP2() ? '<button class="btn" data-a="xBuka" data-v="talangan" title="Impor talangan dari Excel (CSV)">⇪ Talangan CSV</button>' : '') + '<button class="btn pri" data-a="lPjBaru">+ Pinjaman</button>');

function vPinjamanL() {
  const D = S.D, g = lG(), hp = diHP2(), R = KVL.semua(D), H = R.filter((r) => r.hut), P = R.filter((r) => !r.hut), PN = KVL.penerima(D), nB = KVL.belum(D).reduce((s, x) => s + x.n, 0), y = MZ.hariIni().slice(0, 4);
  const aktif = (L) => L.filter((r) => r.st !== 'lunas'), jum = (L, f) => L.reduce((s, r) => s + f(r), 0), bayarTh = jum(H, (r) => r.M.filter((m) => m.bayar && m.t.tgl.startsWith(y)).reduce((s, m) => s + m.bayar, 0));
  const lunasDekat = aktif(H).filter((r) => r.lunas).sort((a, b) => a.lunas.localeCompare(b.lunas))[0];
  let h = '<section class="kvg-kpis">' + kpiA('Sisa hutang', rp(jum(aktif(H), (r) => Math.max(0, r.sisa))), aktif(H).length ? aktif(H).length + ' hutang aktif' + (lunasDekat ? ' · ' + esc(lunasDekat.p.nama) + ' lunas ±' + esc(MZ.ymLabel(lunasDekat.lunas, 1)) : '') : 'tidak ada hutang aktif', aktif(H).length ? 't-warn' : 'kv4-plus', 'lTab', 'hutang', g.tab === 'hutang') +
    kpiA('Piutang beredar', rp(jum(aktif(P), (r) => Math.max(0, r.sisa))), aktif(P).length ? aktif(P).length + ' piutang belum kembali' : 'tidak ada piutang aktif', '', 'lTab', 'piutang', g.tab === 'piutang') +
    kpiA('Dibayar ' + y, rp(bayarTh), 'cicilan hutang · tidak masuk anggaran', '', '', '') +
    kpiA('Aturan penerima', PN.length + ' <small>penerima</small>', nB ? nB + ' transaksi belum mengikuti' : PN.length ? 'semua transaksi sudah sesuai' : 'kenali transfer ke orang tertentu', nB ? 't-warn' : '', 'lTab', 'penerima', g.tab === 'penerima') + '</section>';
  if (g.tab === 'penerima') return h + vPenerimaL();
  h += vUsulL();
  const hut = g.tab === 'hutang', J = KVL.JENIS[hut ? 'Hutang' : 'Piutang'], L = (hut ? H : P).filter((r) => (g.st === 'semua' || (g.st === 'lunas') === (r.st === 'lunas')) && cariL(r.p.nama, r.p.akun)).sort((a, b) => (a.st === 'lunas') - (b.st === 'lunas') || b.sisa - a.sisa);
  const kosong = '<div class="empty">' + (D.pinj.length && (hut ? H : P).length ? 'Tidak ada ' + (hut ? 'hutang' : 'piutang') + ' yang cocok dengan saringan.' : hut ? 'Belum ada hutang. Contoh: pinjaman keluarga, titipan, KPR, Cashline. <button class="kvg-link" data-a="lPjBaru">+ Pinjaman</button>' + (akunTitip().length ? '<div class="sm t-muted" style="margin-top:6px">Punya akun titipan (' + esc(akunTitip().map((a) => a.nama).join(', ')) + ')? Saldo negatifnya bisa jadi pokok awal hutang.</div>' : '') : 'Belum ada piutang. Talangan untuk orang lain dicatat di sini sampai kembali. <button class="kvg-link" data-a="lPjBaru" data-v="Piutang">+ Piutang</button>') + '</div>';
  const pct = (r) => (r.cair > 0 ? Math.min(1, r.bayar / r.cair) : r.st === 'lunas' ? 1 : 0), bar = (r) => '<span class="kvg-bar"><i style="width:' + (S.mask ? 0 : pct(r) * 100).toFixed(1) + '%;background:' + (r.st === 'lunas' ? 'var(--color-success)' : 'var(--brand-primary)') + '"></i></span>';
  const sisaT = (r) => (r.st === 'lunas' ? badge('✓', 'Lunas', 'hijau', '', '', 0) + (r.sisa < 0 ? '<small class="t-muted kvl-blk">' + (r.hut ? 'lebih bayar ' : 'lebih kembali ') + rp(-r.sisa) + '</small>' : '') : '<b>' + rp(r.sisa) + '</b>');
  const lunasT = (r) => (r.st === 'lunas' ? (r.akhir ? tglPendek(r.akhir) + ' ' + r.akhir.slice(0, 4) : '—') : r.lunas ? '±' + esc(MZ.ymLabel(r.lunas, 1)) : '<span class="t-faint">' + (r.T.some((t) => t.pos !== r.J.cair) ? '—' : 'belum ada ' + r.J.lBayar.toLowerCase()) + '</span>');
  if (hp) return h + '<section class="card kv2-list">' + (L.map((r) => '<button class="kvt-hr kvg-hp" data-a="lPjUbah" data-v="' + esc(r.p.id) + '"><span class="kvt-jt"><span class="kvg-hb"><b class="ell">' + esc(r.p.nama) + '</b><b class="num">' + (r.st === 'lunas' ? 'Lunas' : rp(r.sisa)) + '</b></span>' + bar(r) + '<small>' + (r.st === 'lunas' ? r.J.lBayar.toLowerCase() + ' ' + rp(r.bayar) : 'sisa dari ' + rp(r.cair) + (r.lunas ? ' · lunas ±' + esc(MZ.ymLabel(r.lunas, 1)) : '')) + '</small></span><span class="kvt-hj t-muted">›</span></button>').join('') || kosong) + '</section>';
  return h + '<section class="card kv3-koran"><div class="ch kv-ch"><b>' + (hut ? 'Hutang' : 'Piutang') + '</b><span class="t-muted">' + (hut ? 'uang orang lain yang kita pegang · bukan pemasukan' : 'uang kita yang dipegang orang lain · bukan pengeluaran') + ' · klik untuk ringkasan per bulan</span><span class="kv-kanan"><span class="kv-seg">' + [['aktif', 'Aktif'], ['lunas', 'Lunas'], ['semua', 'Semua']].map(([v, l]) => '<button class="' + (g.st === v ? 'on' : '') + '" data-a="lSt" data-v="' + v + '">' + l + '</button>').join('') + '</span></span></div><div class="tbsc"><table class="tb kv3-ktb kvg-tb kvl-tb"><colgroup><col style="width:24%"><col><col style="width:14%"><col style="width:14%"><col style="width:15%"><col style="width:12%"><col style="width:56px"></colgroup><thead><tr><th>Pinjaman</th><th>Terbayar</th><th class="r">' + J.lCair + '</th><th class="r">' + J.lBayar + '</th><th class="r">Sisa</th><th>' + (g.st === 'lunas' ? 'Selesai' : 'Perkiraan lunas') + '</th><th></th></tr></thead><tbody>' +
    (L.map((r) => '<tr class="click kvt-r" data-a="lPjUbah" data-v="' + esc(r.p.id) + '" title="Buka ' + esc(r.p.nama) + '"><td><span class="kvt-j"><span class="kvl-nm"><b class="ell">' + esc(r.p.nama) + '</b><small class="t-muted ell">' + esc([r.p.akun, r.T.length + ' transaksi'].filter(Boolean).join(' · ')) + '</small></span></span></td><td><span class="kvg-pb">' + bar(r) + '<small>' + (S.mask ? '' : Math.round(pct(r) * 100) + '%') + '</small></span></td><td class="r num">' + rp(r.cair) + '</td><td class="r num">' + (r.bayar ? rp(r.bayar) : '<span class="t-faint">—</span>') + '</td><td class="r num">' + sisaT(r) + '</td><td>' + lunasT(r) + '</td><td class="t-muted">›</td></tr>').join('') || '<tr><td colspan="7">' + kosong + '</td></tr>') + '</tbody>' +
    (L.length > 1 ? '<tfoot><tr class="kv3-grp"><td><b>Total</b></td><td></td><td class="r num"><b>' + rp(jum(L, (r) => r.cair)) + '</b></td><td class="r num"><b>' + rp(jum(L, (r) => r.bayar)) + '</b></td><td class="r num"><b>' + rp(jum(L, (r) => Math.max(0, r.sisa))) + '</b></td><td colspan="2"></td></tr></tfoot>' : '') + '</table></div></section>';
}
/* usulan: transaksi bersubjek pinjaman yang belum bertanda */
function vUsulL() {
  const U = KVL.usulan(S.D); if (!U.length) return '';
  return '<section class="card kvl-usul"><div class="ch kv-ch"><b>Usulan dari transaksi</b><span class="t-muted">' + U.reduce((s, u) => s + u.L.length, 0) + ' transaksi bersubjek pinjaman belum ditautkan ke pinjaman mana pun</span></div>' +
    U.map((u, i) => '<div class="kvl-ur"><span class="kvl-nm"><b class="ell">' + esc(u.k) + '</b><small class="t-muted">' + u.jenis + ' · ' + u.L.length + ' transaksi sejak ' + tglPendek(u.mulai) + ' ' + u.mulai.slice(0, 4) + ' · ' + esc(u.akun) + (u.cair ? ' · ' + KVL.JENIS[u.jenis].lCair.toLowerCase() + ' ' + rp(u.cair) : '') + (u.bayar ? ' · ' + KVL.JENIS[u.jenis].lBayar.toLowerCase() + ' ' + rp(u.bayar) : '') + '</small></span><button class="kvg-link" data-a="lUsulLihat" data-v="' + i + '">lihat ›</button>' +
      (S.D.pinj.length ? '<select class="kvl-usel" data-i="lUsulPilih" data-n="' + i + '" aria-label="Pinjaman untuk ' + esc(u.k) + '">' + S.D.pinj.slice().sort((x, y) => (x.jenis !== u.jenis) - (y.jenis !== u.jenis)).map((p) => '<option value="' + esc(p.id) + '"' + (p.id === ((lG().usul || {})[i] || (u.ada || {}).id) ? ' selected' : '') + '>' + esc(p.nama) + ' · ' + p.jenis.toLowerCase() + '</option>').join('') + '</select><button class="btn pri" data-a="lUsulTaut" data-v="' + i + '">Tautkan</button>' : '') + '<button class="btn" data-a="lUsulBuat" data-v="' + i + '">Pinjaman baru…</button>' + '</div>').join('') + '</section>';
}

/* ---------- tab Penerima ---------- */
function rinciAturan(p) {
  const D = S.D;
  if (p.aturan === 'kategori') return esc(KVA.nama(D.angBy[(p.komp[0] || {}).angId]));
  if (p.aturan === 'paket') return p.komp.length + ' bagian · ' + rp(p.komp.reduce((s, c) => s + c.jml, 0)) + '<small class="t-muted kvl-blk ell" title="' + esc(p.komp.map((c) => KVA.nama(D.angBy[c.angId])).join(', ')) + '">' + esc(p.komp.map((c) => KVA.nama(D.angBy[c.angId])).join(' · ')) + '</small>';
  if (p.aturan === 'pinjaman') return ((S.D.pinj.find((q) => q.id === p.pinj) || {}).jenis === 'Piutang' ? 'dipinjamkan → ' : 'bayar → ') + esc(pjNama(p.pinj));
  if (p.aturan === 'tampungan') return 'pindah ke ' + esc(p.akun);
  return '<span class="t-faint">—</span>';
}
const masukL = (p) => { const q = S.D.pinj.find((x) => x.id === p.pinj); return q ? (q.jenis === 'Piutang' ? 'kembali → ' : 'diterima → ') + esc(q.nama) : '<span class="t-faint">dikategorikan biasa</span>'; };
function vPenerimaL() {
  const D = S.D, g = lG(), hp = diHP2(), PN = KVL.penerima(D).filter((p) => cariL(p.nama, p.kenaliTeks, p.aturan)), TT = akunTitip();
  if (!KVL.penerima(D).length) return '<section class="card pad kvl-kosong"><b>Kenali transfer ke orang tertentu</b><div class="t-muted">Misalnya transfer bulanan ke keluarga yang berisi cicilan hutang plus beberapa tagihan, atau isi GoPay ke nomor lain untuk satu kategori. Setelah aturannya dibuat, koran berikutnya langsung dikategorikan — dipecah per bagian kalau perlu — dan transaksi lama bisa disesuaikan dengan pratinjau.</div>' +
    '<ul class="kvl-ul"><li><b>Kategori tetap</b> — seluruh transfer ke satu subjek.</li><li><b>Paket dipecah</b> — dipecah ke beberapa subjek; satu bagian boleh cicilan pinjaman. Nominal mengikuti bulan lalu; bila transfernya berbeda, Anda memilih bagian yang berubah.</li><li><b>Pinjaman</b> — seluruhnya bayar hutang / memberi pinjaman.</li><li><b>Tampungan</b> — pindah ke akun tampungan, seperti selama ini.</li></ul>' +
    (TT.length ? '<div class="sm t-muted">Akun titipan yang ada: ' + esc(TT.map((a) => a.nama).join(', ')) + '. Nomor terkaitnya bisa dipakai untuk mengenali penerima.</div>' : '') + '<div><button class="btn pri" data-a="lPnBaru">+ Penerima</button></div></section>';
  const DF = {}; PN.forEach((p) => { DF[p.id] = KVL.daftar(D, p); });
  const st = (p) => { const L = DF[p.id], b = L.filter((o) => !o.ok && !o.kunci).length; return !p.aktif ? badge('○', 'Nonaktif', 'abu', '', '', 0) : b ? badge('!', b + ' belum', 'kuning', 'data-a="lTerap" data-v="' + esc(p.id) + '"', 'Terapkan aturan ke transaksi lama', 0) : L.length ? badge('✓', 'Sesuai', 'hijau', '', '', 0) : badge('◷', 'Belum ada', 'abu', '', 'Belum ada baris koran yang cocok', 0); };
  const rinci = (p) => { const L = DF[p.id], b = L.filter((o) => !o.ok && !o.kunci), Lt = L.slice(-8).reverse();
    return '<div class="kvl-rinci">' + (Lt.length ? Lt.map((o) => '<button class="kvl-gr" data-a="lTrx" data-v="' + esc(o.g.t.id) + '"><span class="t-muted">' + tglPendek(o.g.tgl) + '</span><span class="ell">' + esc(o.g.akun) + ' · ' + esc(o.sekarang) + '</span><b class="num ' + (o.g.pos === 'Masuk' ? 'in' : '') + '">' + (o.g.pos === 'Masuk' ? '+' : '−') + rp(o.g.jml) + '</b>' + (o.kunci ? badge('🔒', 'Dikunci', 'abu', '', '', 0) : o.ok ? badge('✓', 'Sesuai', 'hijau', '', '', 0) : badge('!', 'Belum', 'kuning', '', '', 0)) + '</button>').join('') : '<div class="t-muted sm">Belum ada baris koran yang cocok' + (p.mulai ? ' sejak ' + esc(MZ.tglLabel(p.mulai)) : '') + '.</div>') +
      '<div class="kvg-kf">' + (b.length ? '<button class="btn pri" data-a="lTerap" data-v="' + esc(p.id) + '">Terapkan ke ' + b.length + ' transaksi…</button>' : '') + '<button class="btn" data-a="lPnUbah" data-v="' + esc(p.id) + '">✎ Ubah aturan</button></div></div>'; };
  if (hp) return '<section class="card kv2-list">' + (PN.map((p) => { const bk = g.buka['n:' + p.id]; return '<button class="kvt-hr" data-a="lBuka" data-v="n:' + esc(p.id) + '" aria-expanded="' + !!bk + '"><span class="kvt-jt"><b class="ell">' + esc(p.nama) + '</b><small class="ell">' + esc((ATL[p.aturan] || ['', ''])[1]) + ' · ' + esc(p.kenali.map((o) => o.t).join(', ')) + '</small></span><span class="kvt-hj">' + st(p) + '</span></button>' + (bk ? '<div class="kvg-hk">' + rinci(p) + '</div>' : ''); }).join('') || '<div class="empty">Tidak ada penerima yang cocok.</div>') + '</section>';
  return '<section class="card kv3-koran"><div class="ch kv-ch"><b>Aturan per penerima</b><span class="t-muted">dikenali dari nomor atau kata di catatan bank · berlaku untuk koran berikutnya</span></div><div class="tbsc"><table class="tb kv3-ktb kvg-tb kvl-tb"><colgroup><col style="width:22%"><col style="width:150px"><col><col style="width:20%"><col style="width:130px"><col style="width:56px"></colgroup><thead><tr><th>Penerima</th><th>Uang keluar</th><th>Rincian</th><th>Uang masuk</th><th>Transaksi</th><th></th></tr></thead><tbody>' +
    (PN.map((p) => { const bk = g.buka['n:' + p.id]; return '<tr class="click kvt-r' + (bk ? ' sel' : '') + (p.aktif ? '' : ' kvl-mati') + '" data-a="lBuka" data-v="n:' + esc(p.id) + '" aria-expanded="' + !!bk + '"><td><span class="kvt-j"><span class="kvg-tw">' + (bk ? '▾' : '▸') + '</span><span class="kvl-nm"><b class="ell">' + esc(p.nama) + '</b><small class="t-muted ell" title="' + esc(p.kenaliTeks) + '">' + esc(p.kenali.map((o) => o.t).join(', ')) + (p.mulai ? ' · mulai ' + tglPendek(p.mulai) + ' ' + p.mulai.slice(0, 4) : '') + '</small></span></span></td><td>' + pilL(p.aturan) + '</td><td class="kvl-ri">' + rinciAturan(p) + '</td><td class="ell">' + masukL(p) + '</td><td>' + st(p) + '</td><td><button class="ib" data-a="lPnUbah" data-v="' + esc(p.id) + '" title="Ubah aturan ' + esc(p.nama) + '" aria-label="Ubah aturan ' + esc(p.nama) + '">✎</button></td></tr>' +
      (bk ? '<tr class="kvt-part kvl-rr"><td colspan="6">' + rinci(p) + '</td></tr>' : ''); }).join('') || '<tr><td colspan="6" class="empty">Tidak ada penerima yang cocok.</td></tr>') + '</tbody></table></div></section>';
}

/* ---------- laci ---------- */
function lLaci(j, data, N) { S.lL = Object.assign({ j, N, N0: JSON.stringify(N) }, data); S.pk = null; }
const lKotor = () => !!S.lL && JSON.stringify(S.lL.N) !== S.lL.N0;
async function lPindah(f) { if (lKotor() && !await tanya('Tutup tanpa menyimpan?', 'Perubahan di laci ini belum disimpan.', 'Tutup', true)) return; S.lL = null; S.pk = null; f(); }
const iL = (n, v, x) => '<input type="text" data-i="lN" data-n="' + n + '" value="' + esc(v == null ? '' : v) + '" ' + (x || '') + ' autocomplete="off">', nL = (n, v, ph) => nomT('data-i="lN" data-n="' + n + '"', v, ph), dL = (n, v) => '<input type="date" data-i="lN" data-n="' + n + '" value="' + esc(v || '') + '">';
const sL = (n, v, L) => '<select data-i="lN" data-n="' + n + '">' + L.map(([x, l]) => '<option value="' + esc(x) + '"' + (String(x) === String(v) ? ' selected' : '') + '>' + esc(l) + '</option>').join('') + '</select>';
const rpB = (v) => (S.mask ? '•••••' : (v < 0 ? '−' : '') + Math.round(Math.abs(v) / 100).toLocaleString('id-ID'));   // tanpa ,00 di tabel laci
const kartuL = (t, x, cls) => '<section class="kv4-kartu' + (cls ? ' ' + cls : '') + '">' + (t ? '<h3>' + t + '</h3>' : '') + x + '</section>';
function vLaciL() {
  const D = S.D, L = S.lL, N = L.N, hp = diHP2(); let judul = '', sub = '', isi = '', ki = '', simpan = 'Simpan', bisa = lKotor() || (L.j === 'pinj' && !L.id && !!String(N.nama || '').trim());
  if (L.j === 'pinj') {
    const p = L.id ? D.pinj.find((x) => x.id === L.id) : null, TT = akunTitip(), J = KVL.JENIS[N.jenis] || KVL.JENIS.Hutang;
    judul = p ? esc(p.nama) : N.jenis === 'Piutang' ? 'Piutang baru' : 'Pinjaman baru'; sub = p ? p.jenis + (p.akun ? ' · ' + esc(p.akun) : '') + (p.tgl ? ' · mulai ' + esc(MZ.tglLabel(p.tgl)) : '') : 'baris baru di sheet Pinjaman';
    const form = '<div class="kvl-form"><label class="kv4-f kvl-f2"><span>Nama</span>' + iL('nama', N.nama, 'placeholder="mis. Pinjaman keluarga"') + '</label>' +
      '<div class="kv4-f"><span>Jenis</span><span class="kv-seg kvl-segj">' + ['Hutang', 'Piutang'].map((j) => '<button class="' + (N.jenis === j ? 'on' : '') + '" data-a="lJenis" data-v="' + j + '" title="' + (j === 'Hutang' ? 'uang orang lain yang kita pegang: masuk = diterima, keluar = dibayar' : 'uang kita di orang lain: keluar = dipinjamkan, masuk = kembali') + '">' + j + '</button>').join('') + '</span></div>' +
      '<label class="kv4-f"><span>Akun utama</span>' + sL('akun', N.akun, [['', '—']].concat(D.akun.filter((a) => a.aktif !== false && a.jenis !== 'aset').map((a) => [a.nama, a.nama]))) + '</label>' +
      '<label class="kv4-f"><span>Pokok awal</span>' + nL('pokok', N.pokok, 'kosong = dari transaksi') + '</label><label class="kv4-f"><span>Tanggal mulai</span>' + dL('tgl', N.tgl) + '</label>' +
      '<label class="kv4-f kvl-f2"><span>Keterangan</span>' + iL('ket', N.ket, 'placeholder="opsional — mis. tanpa bunga, dicicil lewat kiriman bulanan"') + '</label></div>' +
      '<div class="sm t-muted kvl-ket">' + (N.jenis === 'Hutang' ? 'Hutang: masuk = diterima, keluar = dibayar.' : 'Piutang: keluar = dipinjamkan, masuk = kembali.') + ' Pokok awal = sisa pada tanggal mulai.</div>';
    if (p) { const r = KVL.hitung(D, p), Y = KVL.tahun(r), th = L.thn && L.thnDari === S.thn && Y.includes(L.thn) ? L.thn : Y.includes(S.thn) ? S.thn : (Y.filter((y) => y <= S.thn).pop() || Y[0]), B = KVL.setahun(r, th), iY = Y.indexOf(th);
      isi = '<div class="kvl-strip"><div><span>Sisa</span><b class="num ' + (r.st === 'lunas' ? 't-ok' : '') + '">' + (r.st === 'lunas' ? 'Lunas' : rp(r.sisa)) + '</b></div><div><span>' + (r.hut ? 'Bertambah' : r.J.lCair) + '</span><b class="num">' + rp(r.hut ? r.bulanan + r.baru : r.cair) + '</b></div><div><span>' + r.J.lBayar + '</span><b class="num">' + rp(r.bayar) + '</b></div><div><span>' + (r.st === 'lunas' ? 'Selesai' : 'Perkiraan lunas') + '</span><b>' + (r.st === 'lunas' ? (r.akhir ? esc(MZ.tglLabel(r.akhir)) : '—') : r.lunas ? '±' + esc(MZ.ymLabel(r.lunas, 1)) : '—') + '</b></div></div>' +
        kartuL('', form + '<div class="kvl-thn"><b>Per bulan ' + th + '</b>' + (Y.length > 1 ? '<span class="kv2-nav"><button class="ib" data-a="lThn" data-v="' + (Y[iY - 1] || '') + '"' + (iY > 0 ? '' : ' disabled') + ' aria-label="Tahun sebelumnya">‹</button><button class="ib" data-a="lThn" data-v="' + (Y[iY + 1] || '') + '"' + (iY < Y.length - 1 ? '' : ' disabled') + ' aria-label="Tahun berikutnya">›</button></span>' : '') + '<span class="t-muted sm">klik bulan untuk membuka transaksinya</span></div>' +
          (() => { const K = r.hut ? [['bulanan', 'Bulanan'], ['baru', 'Hutang baru']] : [['cair', r.J.lCair]], dash = '<span class="t-faint">—</span>', v = (x) => (x ? rpB(x) : dash);
            return '<table class="tb kvl-tbl"><colgroup><col class="kvl-cb">' + K.map(() => '<col>').join('') + '<col><col><col style="width:18px"></colgroup><thead>' +
              (r.p.pokok || r.p.tgl ? '<tr class="kvl-pkr"><td colspan="' + (K.length + 2) + '">Pokok awal' + (r.p.tgl ? ' <span class="t-muted">' + esc(MZ.tglLabel(r.p.tgl)) + '</span>' : '') + (r.sebelum ? '<small class="t-muted kvl-pkc">' + r.sebelum + ' transaksi sebelum tanggal ini tidak dihitung (sudah termasuk pokok)</small>' : '') + '</td><td class="r num"><b>' + rpB(r.p.pokok || 0) + '</b></td><td></td></tr>' : '') +
              '<tr><th>Bulan</th>' + K.map(([, l]) => '<th class="r">' + l + '</th>').join('') + '<th class="r">' + r.J.lBayar + '</th><th class="r">Sisa</th><th></th></tr></thead><tbody>' +
              B.map((m) => (m.n ? '<tr class="click' + (m.ym === S.thn + S.bln ? ' kvl-ini' : '') + '" data-a="lKeTrx" data-v="' + esc(p.id + '|' + m.ym) + '" title="' + m.n + ' transaksi ' + esc(MZ.ymLabel(m.ym)) + ' di menu Transaksi">' : '<tr class="kv2-mati' + (m.ym === S.thn + S.bln ? ' kvl-ini' : '') + '">') + '<td><b>' + esc(MZ.BLS[+m.ym.slice(4) - 1]) + '</b>' + (m.n ? '<span class="kv3-kecil t-muted">' + m.n + ' transaksi</span>' : '') + '</td>' + K.map(([k]) => '<td class="r num">' + v(m[k]) + '</td>').join('') + '<td class="r num">' + v(m.bayar) + '</td><td class="r num">' + (m.sisa == null ? dash : m.sisa === 0 ? '<b>–</b>' : '<b class="' + (m.sisa < 0 ? 't-err' : '') + '">' + rpB(m.sisa) + '</b>') + '</td><td class="t-muted">' + (m.n ? '›' : '') + '</td></tr>').join('') +
              '</tbody><tfoot><tr class="kv3-grp"><td><b>' + th + '</b></td>' + K.map(([k]) => '<td class="r num"><b>' + rpB(B.reduce((x, m) => x + m[k], 0)) + '</b></td>').join('') + '<td class="r num"><b>' + rpB(B.reduce((x, m) => x + m.bayar, 0)) + '</b></td><td></td><td></td></tr></tfoot></table>'; })(), 'kvl-rapat'); }
    else isi = kartuL('', form, 'kvl-rapat');
    if (!p && TT.length) { const tt = N.titip || TT[0].nama, s = KVL.dariTitipan(D, X.saldo, tt, N.tgl || MZ.hariIni());
      isi += kartuL('Dari akun titipan', '<div class="kvl-form">' + '<label class="kv4-f"><span>Akun</span>' + sL('titip', tt, TT.map((a) => [a.nama, a.nama])) + '</label><div class="kv4-f"><span>Saldo ' + (s.ym ? 'akhir ' + esc(MZ.ymLabel(s.ym, 1)) : 'awal') + '</span><b class="num ' + (s.saldo < 0 ? 't-err' : '') + '" style="line-height:34px">' + rp(s.saldo) + '</b></div></div><div class="sm t-muted kvl-ket">' + (s.saldo < 0 ? 'Negatif = kita berhutang ' + rp(s.pokok) + '.' : s.saldo > 0 ? 'Positif = uang kita yang dipegang (piutang) ' + rp(s.pokok) + '.' : 'Saldonya nol.') + ' Dihitung sebelum tanggal mulai.</div>' + (s.pokok ? '<button class="btn" data-a="lPakaiTitip" data-v="' + esc(tt) + '">Pakai: ' + s.jenis.toLowerCase() + ' ' + rp(s.pokok) + '</button>' : ''), 'kvl-rapat'); }
    if (p) ki = '<button class="btn kvt-bahaya" data-a="lPjHapus">Hapus</button>' + (p.jenis !== 'Piutang' ? '<button class="btn" data-a="lTalang" data-v="' + esc(p.id) + '" title="Catat biaya yang dibayar dulu oleh ' + esc(p.nama) + ' (hutang bertambah)">+ Talangan</button>' + '<span class="kvl-csv"><button class="btn" data-a="lTlgCsv" data-v="' + esc(p.id) + '" title="Unduh semua biaya talangan ' + esc(p.nama) + ' sebagai CSV (sekaligus template: ubah, tambah, hapus baris lalu impor ulang)">⇩ CSV</button><button class="btn" data-a="lTlgImpor" data-v="' + esc(p.id) + '" title="Impor CSV talangan ' + esc(p.nama) + ': isi pinjaman ini disamakan dengan file">⇪ Impor CSV</button></span>' : '');
  } else if (L.j === 'pn') {
    const p = L.id ? KVL.penerima(D).find((x) => x.id === L.id) : null, ada = KVL.token(N.kenali).map((o) => o.n || ''), TT = akunTitip().filter((a) => (a.nomor || []).some((n) => !ada.some((x) => x && x.slice(-8) === n.slice(-8)))), pjOpt = [['', '— tidak ada —']].concat(D.pinj.map((q) => [q.id, q.nama + ' · ' + q.jenis.toLowerCase()]));
    judul = p ? esc(p.nama) : 'Penerima baru'; sub = p ? 'aturan penerima · sheet Penerima' : 'baris baru di sheet Penerima';
    isi = kartuL('', '<div class="kv4-grid">' + fT('Nama', iL('nama', N.nama, 'placeholder="nama orang atau keperluan"')) + fT('Mulai berlaku', dL('mulai', N.mulai), 'kosong = semua transaksi') + fT('Dikenali dari catatan bank', iL('kenali', N.kenali, 'placeholder="nomor rekening / HP / VA, atau kata — pisahkan dengan koma"'), 'nomor: 4 digit terakhir atau nomor lengkap · kata: minimal 3 huruf', 'kv4-span') + '</div>' +
      (TT.length ? '<div class="kvl-saran">' + TT.map((a) => '<button class="kvg-link" data-a="lKenaliAkun" data-v="' + esc(a.nama) + '">+ nomor terkait ' + esc(a.nama) + '</button>').join('') + '</div>' : '') + (p ? '<label class="kv-cek" style="margin-top:10px"><input type="checkbox" data-i="lN" data-n="aktif"' + (N.aktif ? ' checked' : '') + '> aktif</label>' : ''));
    const atur = '<span class="kv-seg kvl-segat">' + Object.keys(KVL.ATURAN).map((k) => '<button class="' + (N.aturan === k ? 'on' : '') + '" data-a="lAturan" data-v="' + k + '">' + KVL.ATURAN[k] + '</button>').join('') + '</span>';
    let body = '';
    if (N.aturan === 'kategori') body = '<div class="sm t-muted kvl-ket">Seluruh transfer ke penerima ini dicatat ke satu subjek.</div>' + pemilih('lKomp', 0, 'Keluar', N.komp[0] && N.komp[0].angId ? 'A:' + N.komp[0].angId : '', '', 'full', 'pecah', '— pilih subjek —');
    else if (N.aturan === 'paket') { const tot = N.komp.reduce((s, c) => s + (c.jml || 0), 0);
      body = '<div class="sm t-muted kvl-ket">Setiap transfer dipecah ke bagian-bagian ini. Nominal mengikuti pecahan bulan lalu; jumlah di sini dipakai bila belum ada. Bila transfernya berbeda, Anda memilih bagian yang berubah.</div><div class="kvg-pk">' + N.komp.map((c, i) => { const cicil = c.angId && MZ.subjPinjaman(D.angBy[c.angId]);
        return '<div class="kvl-pr' + (cicil ? ' cicil' : '') + '">' + (cicil ? '<span class="kvl-cicil">' + badge('⇆', 'Cicilan', 'kuning', '', '', 0) + '<b class="ell">' + esc(KVA.nama(D.angBy[c.angId])) + '</b><small class="t-muted ell">' + (N.pinj ? esc(pjNama(N.pinj)) : '<span class="t-err">pilih pinjamannya di bawah</span>') + '</small></span>' : pemilih('lKomp', i, 'Keluar', c.angId ? 'A:' + c.angId : '', '', 'full', 'pecah', '— pilih subjek —')) + nL('komp.' + i + '.jml', c.jml, 'jumlah') + '<button class="ib" data-a="lKompX" data-v="' + i + '" aria-label="Hapus bagian ' + (i + 1) + '">✕</button></div>'; }).join('') + '</div>' +
        '<div class="kvt-bk2"><button class="btn" data-a="lKompT">+ Bagian</button>' + (N.komp.some((c) => c.angId && MZ.subjPinjaman(D.angBy[c.angId])) ? '' : '<button class="btn" data-a="lCicilT"' + (D.pinj.length ? '' : ' disabled title="Buat pinjamannya dulu di tab Hutang"') + '>+ Cicilan pinjaman</button>') + '<b>Total ' + rp(tot) + '</b></div>'; }
    else if (N.aturan === 'pinjaman') body = '<div class="sm t-muted kvl-ket">Seluruh transfer = bayar hutang (atau memberi pinjaman, untuk piutang). Tidak masuk anggaran.</div><div class="kv4-grid">' + fT('Pinjaman', sL('pinj', N.pinj, pjOpt)) + '</div>';
    else if (N.aturan === 'tampungan') { const T2 = D.akun.filter((a) => a.jenis === 'tampungan' && a.aktif !== false); body = '<div class="sm t-muted kvl-ket">Seperti selama ini: transfer dicatat pindah ke akun tampungan, lalu pengeluarannya dicatat dari akun itu.</div><div class="kv4-grid">' + fT('Akun tampungan', sL('akun', N.akun, [['', '— pilih —']].concat(T2.map((a) => [a.nama, a.nama])))) + '</div>'; }
    isi += kartuL('Uang keluar ke penerima ini', atur + body);
    if (N.aturan !== 'pinjaman') isi += kartuL('Pinjaman terkait', '<div class="kv4-grid">' + fT('Pinjaman', sL('pinj', N.pinj, pjOpt), D.pinj.length ? '' : 'belum ada — buat di tab Hutang') + '</div><div class="sm t-muted kvl-ket">Uang <b>masuk</b> dari penerima ini dicatat ' + (N.pinj ? (D.pinj.find((q) => q.id === N.pinj) || {}).jenis === 'Piutang' ? 'sebagai piutang kembali.' : 'sebagai pinjaman diterima.' : 'seperti biasa (kategori dipilih sendiri). Pilih pinjaman supaya masuknya ditautkan.') + (N.aturan === 'paket' ? ' Bagian cicilan paket mengurangi sisa pinjaman ini.' : '') + '</div>');
    const pv = pratinjauL(N); isi += kartuL('Cocok di koran', pv);
    if (p) ki = '<button class="btn kvt-bahaya" data-a="lPnHapus">Hapus</button>';
  } else if (L.j === 'terap') {
    const p = KVL.penerima(D).find((x) => x.id === L.id); if (!p) { S.lL = null; return ''; }
    const A = KVL.daftar(D, p), B = A.filter((o) => !o.ok && !o.kunci && o.usul), K = A.filter((o) => !o.ok && o.kunci), DB = KVL.dobelTampungan(D, p, B.filter((o) => N.pilih[o.g.kvId])), hps = (t) => N.hapus[t.id] !== false, n = B.filter((o) => N.pilih[o.g.kvId] && cukupL(o)).length, nh = DB.filter(hps).length;
    judul = 'Terapkan aturan · ' + esc(p.nama); sub = (KVL.ATURAN[p.aturan] || 'Aturan') + ' · ' + B.length + ' transaksi belum mengikuti aturan'; simpan = 'Terapkan' + (n ? ' ' + n : ''); bisa = n > 0 || nh > 0;
    isi = (B.length ? '<div class="kvl-tl">' + B.map((o) => vTerapItem(p, o)).join('') + '</div>' : '<div class="empty">Semua transaksi ' + esc(p.nama) + ' sudah mengikuti aturan.</div>') +
      (K.length ? '<div class="sm t-muted kvt-cat">' + K.length + ' transaksi di bulan terkunci tidak diubah.</div>' : '') +
      (DB.length ? kartuL('Catatan di ' + esc([...new Set(DB.map((t) => t.akun))].join(', ')) + ' yang akan dobel', '<div class="sm t-muted kvl-ket">Transfer yang dipecah langsung tidak lagi lewat akun tampungan, jadi pengeluaran yang dulu dicatat dari sana akan terhitung dua kali. Yang dicentang ikut dihapus (cadangan dibuat dulu).</div><div class="kvl-db">' +
        DB.map((t) => '<label class="kv-cek kvl-dbr"><input type="checkbox" data-i="lHapus" data-n="' + esc(t.id) + '"' + (hps(t) ? ' checked' : '') + '><span class="t-muted">' + tglPendek(t.tgl) + '</span><span class="ell">' + esc(KVA.nama(D.angBy[t.angId]) || t.ket || '—') + '</span><b class="num">' + rp(t.jml) + '</b></label>').join('') + '</div><div class="kvt-bk2"><span class="t-muted">' + nh + ' dari ' + DB.length + ' dicentang</span><b>' + rp(DB.filter(hps).reduce((s, t) => s + t.jml, 0)) + '</b></div>') : '');
  }
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="lTutup"></div><aside class="drawer kv-laci kvt-laci kvl-laci' + (L.j === 'terap' ? ' kvl-lebar' : '') + S.drAnim + '" role="dialog" aria-label="' + judul.replace(/<[^>]+>/g, '') + '"><div class="dr-h">' + (hp ? '<button class="ib" data-a="lTutup" aria-label="Kembali">‹</button>' : '<span class="ico l kvl-ik">⇆</span>') + '<div style="flex:1;min-width:0"><b class="kv-judul ell" style="display:block">' + judul + '</b><div class="t-muted ell">' + sub + '</div></div>' + (hp ? '' : '<button class="ib" data-a="lTutup" aria-label="Tutup">✕</button>') + '</div><div class="dr-s kv4-fs">' + isi + '</div><div class="catft">' + ki + '<span style="margin-right:auto"></span><button class="btn" data-a="lTutup">Batal</button><button class="btn pri" data-a="lSimpan"' + (bisa ? '' : ' disabled') + '>' + simpan + '</button></div></aside>';
}
/* pratinjau penerima yang belum disimpan: baris koran yang cocok */
function pratinjauL(N) {
  const D = S.D, tok = KVL.token(N.kenali); if (!tok.length) return '<div class="t-muted sm">Isi nomor atau kata dari catatan bank untuk melihat baris koran yang cocok.</div>';
  const L = D.konv.filter((k) => (k.kredit || k.debet) && (!N.mulai || k.tgl >= N.mulai) && tok.some((o) => KVL.cocok(o, k.cb))).sort((a, b) => b.tgl.localeCompare(a.tgl)), nK = L.filter((k) => k.debet > 0).length, nM = L.length - nK;
  if (!L.length) return '<div class="t-muted sm">Belum ada baris koran yang cocok' + (N.mulai ? ' sejak ' + esc(MZ.tglLabel(N.mulai)) : '') + '. Aturan tetap berlaku untuk koran berikutnya.</div>';
  const lain = KVL.penerima(D).filter((p) => p.id !== (S.lL || {}).id && p.kenali.some((o) => tok.some((t) => (t.n || t.w) === (o.n || o.w))));
  return '<div class="sm"><b>' + L.length + '</b> baris koran' + (N.mulai ? ' sejak ' + esc(MZ.tglLabel(N.mulai)) : '') + ': ' + nK + ' keluar · ' + nM + ' masuk</div>' + (lain.length ? '<div class="sm t-warn">Kata/nomor yang sama juga dipakai penerima ' + esc(lain.map((p) => p.nama).join(', ')) + '.</div>' : '') +
    '<div class="kvl-pv">' + L.slice(0, 5).map((k) => '<div><span class="t-muted">' + tglPendek(k.tgl) + '</span><span class="ell" title="' + esc(k.cb) + '">' + esc(k.akun) + ' · ' + esc(KV.rapi(k.cb)) + '</span><b class="num ' + (k.kredit ? 'in' : '') + '">' + (k.kredit ? '+' + rp(k.kredit) : '−' + rp(k.debet)) + '</b></div>').join('') + '</div>' + (L.length > 5 ? '<div class="sm t-muted">dan ' + (L.length - 5) + ' lainnya</div>' : '');
}
/* satu transaksi di laci Terapkan */
const bagL = (o) => (S.lL.N.bag[o.g.kvId] || []);
const cukupL = (o) => !o.usul || o.usul.jenis !== 'pecah' || bagL(o).reduce((s, v) => s + (v || 0), 0) === o.g.jml;
function vTerapItem(p, o) {
  const D = S.D, N = S.lL.N, u = o.usul, kv = o.g.kvId, on = !!N.pilih[kv], ok = cukupL(o);
  let jadi = '';
  if (u.jenis === 'pecah') { const V = bagL(o), tot = V.reduce((s, v) => s + (v || 0), 0), sel = o.g.jml - tot;
    jadi = '<div class="kvl-bag">' + u.bagian.map((b, i) => '<div class="kvl-br"><span class="ell">' + (b.pinj ? badge('⇆', 'Cicilan', 'kuning', '', '', 0) + ' ' : '') + esc(KVA.nama(D.angBy[b.angId])) + '</span>' + nomT('data-i="lBag" data-n="' + esc(kv) + '|' + i + '"', V[i], '0') + (sel ? '<button class="kvg-link" data-a="lSel" data-v="' + esc(kv) + '|' + i + '" title="Tambahkan selisihnya ke bagian ini">' + (sel > 0 ? '+' : '−') + rp(Math.abs(sel)) + ' ke sini</button>' : '<span></span>') + '</div>').join('') +
      '<div class="kvl-bt ' + (sel ? 't-err' : 't-ok') + '">' + (sel ? (sel > 0 ? 'Kurang ' : 'Lebih ') + rp(Math.abs(sel)) + ' — ubah bagian yang berubah' + (u.dari ? ' (usulan dari ' + tglPendek(u.dari) + ')' : ' (usulan dari jumlah di aturan)') : '✓ Pas ' + rp(o.g.jml)) + '</div></div>'; }
  else jadi = '<div class="kvl-jadi">' + (u.jenis === 'Pindah' ? 'pindah ke ' + esc(u.akunPindah) : esc(KVA.nama(D.angBy[u.angId])) + (u.idPinjaman ? ' · ' + esc(pjNama(u.idPinjaman)) : '')) + '</div>';
  return '<div class="kvl-ti' + (on && ok ? ' on' : '') + '"><div class="kvl-th"><label class="kv-cek"><input type="checkbox" data-i="lPilih" data-n="' + esc(kv) + '"' + (on ? ' checked' : '') + (ok ? '' : ' disabled title="Samakan totalnya dulu"') + '> <b>' + tglPendek(o.g.tgl) + ' ' + o.g.tgl.slice(0, 4) + '</b></label><span class="t-muted ell">' + esc(o.g.akun) + ' · ' + esc(KV.rapi(o.g.cb)) + '</span><b class="num ' + (o.g.pos === 'Masuk' ? 'in' : '') + '">' + (o.g.pos === 'Masuk' ? '+' : '−') + rp(o.g.jml) + '</b></div>' +
    '<div class="kvl-tb2"><span class="t-muted">sekarang</span><span>' + esc(o.sekarang) + '</span><span class="t-muted">jadi</span>' + jadi + '</div></div>';
}

/* ---------- simpan ---------- */
async function siapPenerima(R) {
  if (!R.tambah.some((t) => t.sheet === 'Penerima') || (S.raw.values.Penerima && S.raw.values.Penerima[0] && S.raw.values.Penerima[0].length)) return true;
  if (!await tanya('Buat sheet Penerima?', 'Aturan per penerima disimpan di sheet baru "Penerima" di spreadsheet UJI yang sama. Dibuat sekali saja.', 'Buat sheet')) return false;
  const kep = MZ.SCHEMA.Penerima.slice(); await pastikanLogin(); S.busy = 'Membuat sheet Penerima…'; render();
  try { if (S.meta.sheets.Penerima == null) { await G.tambahSheet(S.cfg.ssId, 'Penerima', kep); S.meta = await G.meta(S.cfg.ssId); } } finally { S.busy = ''; }
  S.raw = { values: Object.assign({}, S.raw.values, { Penerima: [kep.slice()] }), formulas: Object.assign({}, S.raw.formulas, { Penerima: [kep.slice()] }) }; hitung(); return true;
}
async function lSimpan() {
  const D = S.D, L = S.lL, N = L.N; let R, label = '';
  if (L.j === 'pinj') {
    if (N.pokok == null && !L.id && !await tanya('Pokok awal kosong', 'Sisa pinjaman dihitung hanya dari transaksi yang ditandai. Lanjutkan?', 'Lanjutkan')) return;
    if (String(N.ket || '').trim() && S.D.T.Pinjaman.col.Keterangan == null) { await pastikanLogin(); S.busy = 'Menambah kolom Keterangan di sheet Pinjaman…'; render(); try { await G.tambahKolom(S.cfg.ssId, 'Pinjaman', 'Keterangan'); } finally { S.busy = ''; } const V = S.raw.values.Pinjaman, F = (S.raw.formulas || {}).Pinjaman; S.raw = { values: Object.assign({}, S.raw.values, { Pinjaman: [V[0].concat('Keterangan')].concat(V.slice(1)) }), formulas: Object.assign({}, S.raw.formulas, F ? { Pinjaman: [F[0].concat('Keterangan')].concat(F.slice(1)) } : {}) }; hitung(); }
    R = KVL.rencanaPinjaman(S.D, L.id, N); label = (L.id ? '' : N.jenis + ' baru: ') + N.nama;
  } else if (L.j === 'pn') {
    const H = KVL.rencanaPenerima(D, L.id, N); if (!await siapPenerima(H)) return;
    R = L.id ? H : KVL.rencanaPenerima(S.D, null, N); label = 'Penerima ' + N.nama;
  } else if (L.j === 'terap') {
    const p = KVL.penerima(D).find((x) => x.id === L.id), A = KVL.daftar(D, p), B = A.filter((o) => !o.ok && !o.kunci && o.usul && N.pilih[o.g.kvId]), DB = KVL.dobelTampungan(D, p, B).filter((t) => N.hapus[t.id] !== false);
    const kurang = B.filter((o) => !cukupL(o)); if (kurang.length) throw new Error(kurang.length + ' transaksi totalnya belum pas — pilih bagian yang berubah.');
    const pil = B.map((o) => o.usul.jenis === 'pecah' ? { kvId: o.g.kvId, bagian: o.usul.bagian.map((b, i) => ({ angId: b.angId, jml: bagL(o)[i] || 0, pinj: b.pinj })).filter((b) => b.jml > 0) } : o.usul.jenis === 'Pindah' ? { kvId: o.g.kvId, akunPindah: o.usul.akunPindah } : { kvId: o.g.kvId, bagian: [{ angId: o.usul.angId, jml: o.g.jml, pinj: o.usul.idPinjaman || '' }] });
    const H = KVL.rencanaTerapkan(D, p, pil, DB.map((t) => t.id)), nT = H.R.ubah.filter((u) => u.sheet === 'Transaksi').length + H.R.tambah.filter((t) => t.sheet === 'Transaksi').length, nH = H.R.hapusBaris.length;
    if (!await tanya('Terapkan aturan ' + p.nama + '?', B.length + ' transaksi disesuaikan (' + nT + ' perubahan sel/baris).' + (nH ? '\n' + nH + ' catatan dihapus' + (DB.length ? ', termasuk ' + DB.length + ' catatan tampungan yang akan dobel' : '') + '.' : '') + (H.info.length ? '\n\n' + [...new Set(H.info)].slice(0, 6).join('\n') : '') + '\n\nCadangan dibuat dulu; bisa dikembalikan dari Pengaturan.', 'Terapkan')) return;
    if (await tulis(H.R, 'Aturan ' + p.nama + ' diterapkan', true)) { S.lL = null; S.pk = null; } return;
  }
  if (await tulis(R, label)) { S.lL = null; S.pk = null; }
}

/* ---------- aksi ---------- */
const pnN = (p) => p ? { nama: p.nama, kenali: p.kenali.map((o) => o.t).join(', '), mulai: p.mulai || '', aturan: p.aturan || 'kategori', komp: p.komp.length ? p.komp.map((c) => ({ angId: c.angId, jml: c.jml || 0 })) : [{ angId: '', jml: 0 }], pinj: p.pinj || '', akun: p.akun || '', aktif: p.aktif }
  : { nama: '', kenali: '', mulai: '', aturan: 'kategori', komp: [{ angId: '', jml: 0 }], pinj: '', akun: '', aktif: true };
function lTerapMulai(id) {
  const D = S.D, p = KVL.penerima(D).find((x) => x.id === id); if (!p) return pesan('Penerima tidak ditemukan.', true);
  const A = KVL.daftar(D, p), N = { pilih: {}, bag: {}, hapus: {} };
  A.filter((o) => !o.ok && !o.kunci && o.usul).forEach((o) => { if (o.usul.jenis === 'pecah') { N.bag[o.g.kvId] = o.usul.bagian.map((b) => b.jml); N.pilih[o.g.kvId] = !o.usul.selisih; } else N.pilih[o.g.kvId] = true; });
  lLaci('terap', { id }, N); S.lL.N0 = '';   // tombol langsung aktif (pilihan awal sudah usulan)
}
Object.assign(A, {
  lTab(el) { Object.assign(lG(), { tab: el.dataset.v || 'hutang', q: '' }); S.anim.data = true; }, lSt(el) { lG().st = el.dataset.v; }, lCariX() { lG().q = ''; }, lReset() { Object.assign(lG(), { st: 'aktif', q: '' }); },
  lBuka(el) { const b = lG().buka; b[el.dataset.v] = !b[el.dataset.v]; },
  lBln(el) { const [id, ym] = el.dataset.v.split('|'), r = KVL.hitung(S.D, S.D.pinj.find((p) => p.id === id)), L = r.T.filter((t) => (t.bln || MZ.ymOfTgl(t.tgl)) === ym); bukaIntip(el, r.p.nama, MZ.ymLabel(ym), L, { ym: '', f: { ids: L.map((t) => t.id) } }); },
  lTrx(el) { tMulai(el.dataset.v); },
  lTlgCsv(el) { const D = S.D, p = D.pinj.find((q) => q.id === el.dataset.v); if (!p) return; unduhTeks(('Talangan ' + p.nama).replace(/[^\p{L}\p{N} ._-]/gu, '') + '.csv', KVX.tulisCsv(KVX.csvTalangan(D, D.trx.filter((t) => t.akun === KVL.TLG && t.pos === 'Keluar' && t.idPinjaman === p.id), p))); },
  lTlgImpor(el) { xPilihFile('talangan', el.dataset.v); },
  lTalang(el) { cMulai({ pos: 'Ditalangi', pinj: el.dataset.v, baris: [tlBaris()] }); },
  async lSusunTlg() { await tCoba(async () => { const R = KVL.susunTalangan(S.D, { ubah: [], tambah: [], hapusBaris: [] }); if (!R.ubah.length && !R.tambah.length && !R.hapusBaris.length) return pesan('Talangan sudah rapi.'); if (await tanya('Rapikan talangan?', 'Baris Terima talangan dijadikan satu per pinjaman, kelompok, dan bulan; biayanya diberi tanda pinjaman. Sisa hutang tidak berubah. Cadangan dibuat dulu.', 'Rapikan')) await tulis(R, 'Talangan dirapikan', true); }); },
  lThn(el) { if (el.dataset.v) { S.lL.thn = el.dataset.v; S.lL.thnDari = S.thn; } },
  lKeTrx(el) { const [id, ym] = el.dataset.v.split('|'), ids = S.D.trx.filter((t) => t.idPinjaman === id && (!ym || (t.bln || MZ.ymOfTgl(t.tgl)) === ym)).map((t) => t.id); return lPindah(() => { if (ym) { S.thn = ym.slice(0, 4); S.bln = ym.slice(4); S.perPilih = true; } else S.bln = ''; keTrx({ pinjs: [id] }); }); },   // saringan Pinjaman + bulan master: geser bulan → daftar ikut
  lPjBaru(el) { return lPindah(() => lLaci('pinj', { id: '' }, { nama: '', jenis: el.dataset.v === 'Piutang' || lG().tab === 'piutang' ? 'Piutang' : 'Hutang', pokok: null, tgl: '', akun: '', ket: '', titip: '' })); },
  lPjUbah(el) { return lPindah(() => { const p = S.D.pinj.find((x) => x.id === el.dataset.v); if (!p) return; lLaci('pinj', { id: p.id }, { nama: p.nama, jenis: p.jenis, pokok: p.pokok, tgl: p.tgl || '', akun: p.akun || '', ket: p.ket || '', titip: '' }); }); },
  lJenis(el) { S.lL.N.jenis = el.dataset.v; },
  lPakaiTitip(el) { const N = S.lL.N, s = KVL.dariTitipan(S.D, X.saldo, el.dataset.v, N.tgl || MZ.hariIni()); Object.assign(N, { pokok: s.pokok, jenis: s.jenis, titip: el.dataset.v }); if (!N.tgl && s.ym) { const m = MZ.ymAdd(s.ym, 1); N.tgl = m.slice(0, 4) + '-' + m.slice(4) + '-01'; } if (!N.nama) N.nama = el.dataset.v; },
  async lPjHapus() { const D = S.D, p = D.pinj.find((x) => x.id === S.lL.id); if (!p) return; const H = KVL.rencanaHapusPinjaman(D, p.id);
    if (await tanya('Hapus ' + p.nama + '?', 'Baris di sheet Pinjaman dihapus.' + (H.nT ? ' ' + H.nT + ' transaksi tetap ada, hanya tanda pinjamannya dilepas.' : '') + ' Aturan penerima yang memakainya ikut dilepas.', 'Hapus', true) && await tulis(H.R, p.nama + ' dihapus')) S.lL = null; },
  lPnBaru() { return lPindah(() => lLaci('pn', { id: '' }, pnN(null))); },
  lPnUbah(el) { return lPindah(() => { const p = KVL.penerima(S.D).find((x) => x.id === el.dataset.v); if (p) lLaci('pn', { id: p.id }, pnN(p)); }); },
  lAturan(el) { const N = S.lL.N; N.aturan = el.dataset.v; if (N.aturan === 'paket' && N.komp.length < 2) N.komp.push({ angId: '', jml: 0 }); if (N.aturan === 'kategori') N.komp = N.komp.filter((c) => c.angId && !MZ.subjPinjaman(S.D.angBy[c.angId])).slice(0, 1).concat(N.komp.length ? [] : [{ angId: '', jml: 0 }]).slice(0, 1); if (!N.komp.length) N.komp = [{ angId: '', jml: 0 }]; },
  lKompT() { S.lL.N.komp.push({ angId: '', jml: 0 }); }, lKompX(el) { const K = S.lL.N.komp; K.splice(+el.dataset.v, 1); if (!K.length) K.push({ angId: '', jml: 0 }); },
  lCicilT() { const N = S.lL.N, q = S.D.pinj.find((x) => x.id === N.pinj) || S.D.pinj.find((x) => x.jenis === 'Hutang') || S.D.pinj[0]; if (!q) return; N.pinj = N.pinj || q.id; const a = KVL.angPinj(S.D, q.jenis, 'Keluar'); (S.angBaru = S.angBaru || []).push(a); N.komp.push({ angId: a.id, jml: 0 }); },
  lKenaliAkun(el) { const a = S.D.akunBy[el.dataset.v], N = S.lL.N, ada = KVL.token(N.kenali).map((o) => o.t), add = (a.nomorTeks || '').split(/[,;\n]+/).map((x) => x.trim()).filter((x) => x.replace(/\D/g, '').length >= 4 && !ada.includes(x)); N.kenali = ada.concat(add).join(', '); if (!N.nama) N.nama = a.nama; },
  async lPnHapus() { const p = KVL.penerima(S.D).find((x) => x.id === S.lL.id); if (p && await tanya('Hapus aturan ' + p.nama + '?', 'Transaksi yang sudah tercatat tidak berubah. Koran berikutnya dikategorikan seperti biasa.', 'Hapus', true) && await tulis(KVL.rencanaHapusPenerima(S.D, p.id), 'Penerima ' + p.nama + ' dihapus')) S.lL = null; },
  lTerap(el) { return lPindah(() => lTerapMulai(el.dataset.v)); },
  lSel(el) { const [kv, i] = el.dataset.v.split('|'), B = S.lL.N.bag[kv], p = KVL.penerima(S.D).find((x) => x.id === S.lL.id), o = KVL.daftar(S.D, p).find((x) => x.g.kvId === kv); if (!B || !o) return; const sel = o.g.jml - B.reduce((s, v) => s + (v || 0), 0); B[+i] = Math.max(0, (B[+i] || 0) + sel); S.lL.N.pilih[kv] = true; },
  lNotif(el) { const v = el.dataset.v || ''; Object.assign(lG(), { tab: v ? 'penerima' : 'hutang', q: '' }); ke('pinjaman'); if (v) lTerapMulai(v); },
  lUsulLihat(el) { const u = KVL.usulan(S.D)[+el.dataset.v]; if (u) bukaIntip(el, u.k, u.L.length + ' transaksi bersubjek pinjaman', u.L, { ym: '', f: { ids: u.L.map((t) => t.id) } }); },
  async lUsulTaut(el) { const i = +el.dataset.v, u0 = KVL.usulan(S.D)[i], id = (lG().usul || {})[i] || (u0 && u0.ada || {}).id || (S.D.pinj[0] || {}).id, u = u0 && Object.assign({}, u0, { ada: S.D.pinj.find((p) => p.id === id) }); if (u && u.ada && await tanya('Tautkan ke ' + u.ada.nama + '?', u.L.length + ' transaksi diberi tanda pinjaman ' + u.ada.nama + '. Kategorinya tidak berubah.', 'Tautkan')) await tulis(KVL.rencanaTaut(S.D, u.L, u.ada.id), u.L.length + ' transaksi ditautkan ke ' + u.ada.nama); },
  lUsulBuat(el) { const u = KVL.usulan(S.D)[+el.dataset.v]; if (!u) return; return lPindah(() => lLaci('pinj', { id: '', taut: u.L.map((t) => t.id) }, { nama: u.k === '(tanpa nama)' ? '' : u.k, jenis: u.jenis, pokok: u.cair ? 0 : null, tgl: u.mulai, akun: u.akun, ket: '', titip: '' })); },
  lTutup() { return lPindah(() => {}); },
  lSimpan() { return tCoba(async () => { const L = S.lL, taut = L && L.taut, nama = L && L.N.nama; await lSimpan(); if (taut && !S.lL) { const p = S.D.pinj.find((x) => MZ.norm(x.nama) === MZ.norm(nama)), T = S.D.trx.filter((t) => taut.includes(t.id)); if (p && T.length) await tulis(KVL.rencanaTaut(S.D, T, p.id), T.length + ' transaksi ditautkan ke ' + p.nama); } }); }
});
function lPilihKat(key, n, v) {
  if (key !== 'lKomp') return false; const L = S.lL; if (!L || !v || !v.startsWith('A:')) return true;
  const c = L.N.komp[+n]; if (c) c.angId = v.slice(2); return true;
}
function inputL(el, ketik) {
  const k = el.dataset.i;
  if (k === 'lCari') { lG().q = el.value; if (ketik) cariNanti(); return true; }
  if (k === 'lUsulPilih') { (lG().usul = lG().usul || {})[el.dataset.n] = el.value; return true; }
  const L = S.lL; if (!['lN', 'lBag', 'lPilih', 'lHapus'].includes(k)) return false; if (!L) return true;
  const sen = () => (el.value.trim() === '' ? null : NOM.sen(el.value));
  if (k === 'lPilih') L.N.pilih[el.dataset.n] = el.checked;
  else if (k === 'lHapus') L.N.hapus[el.dataset.n] = el.checked;
  else if (k === 'lBag') { const [kv, i] = el.dataset.n.split('|'); (L.N.bag[kv] = L.N.bag[kv] || [])[+i] = sen() || 0; }
  else { const P = el.dataset.n.split('.'), n = P.pop(), o = P.reduce((x, q) => x[q], L.N); o[n] = el.type === 'checkbox' ? el.checked : el.classList.contains('kvt-nom') ? sen() : el.value; }
  if (ketik) cariNanti(); else gambarNanti();
  return true;
}
{ const tulis0 = tulis; tulis = function (R, ...x) { try { KVL.susunTalangan(S.D, R); } catch (e) { console.error(e); } return tulis0(R, ...x); }; }   // talangan: kedua sisi selalu ikut
/* lonceng: penerima yang transaksinya belum mengikuti aturan · usulan pinjaman */
function notifL() {
  const D = S.D, out = []; if (!D) return out;
  KVL.belum(D).forEach((x) => out.push({ w: 'kuning', judul: x.p.nama + ': ' + x.n + ' transaksi belum mengikuti aturan', c: [{ w: 'kuning', ikon: (ATL[x.p.aturan] || ['?'])[0], teks: (KVL.ATURAN[x.p.aturan] || 'aturan') + ' · terapkan dengan pratinjau' }], a: 'lNotif', v: x.p.id, aksi: 'Terapkan' }));
  if (D.trx.some((t) => t.akun === KVL.TLG)) { let R0 = null; try { R0 = KVL.susunTalangan(D, { ubah: [], tambah: [], hapusBaris: [] }); } catch (e) { console.error(e); }
    const nU = R0 ? new Set(R0.ubah.map((u) => u.row)).size + R0.tambah.length + R0.hapusBaris.length : 0;
    if (nU) out.push({ w: 'kuning', judul: 'Talangan: baris Terima perlu disusun ulang', c: [{ w: 'kuning', ikon: '⇆', teks: nU + ' perubahan — satu baris Terima per pinjaman, kelompok, dan bulan' }], a: 'lSusunTlg', v: '', aksi: 'Rapikan' }); }
  const U = KVL.usulan(D), n = U.reduce((s, u) => s + u.L.length, 0);
  if (n) out.push({ w: 'kuning', judul: n + ' transaksi pinjaman belum ditautkan', c: [{ w: 'kuning', ikon: '⇆', teks: U.slice(0, 3).map((u) => u.k).join(', ') + (U.length > 3 ? ', …' : '') + ' — tidak terhitung di sisa pinjaman' }], a: 'lNotif', v: '', aksi: 'Lihat' });
  return out;
}
