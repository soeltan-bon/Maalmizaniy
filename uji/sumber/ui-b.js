/* ===== Maalmizaniy · UJI Konversi-B — tampilan & aksi "Buat transaksi" dan "Cek uji" =====
   Alur: baris koran tersimpan tanpa transaksi (antrean per akun-bulan) → klasifikasi (pindah dari KV.pindah, sisanya mesin v8.6)
   → tinjau per kelompok (pemilih subjek, pecah, aturan kata kunci) → simpan ke sheet Transaksi (+ Merchant / Anggaran baru).
   Pemilih subjek, pecah, dan tinjau kelompok diambil dari v8.6 (app/index.src.html) lalu dirapikan untuk halaman uji. */

/* ---------- ikon kategori (v8.6) ---------- */
const KAT = { Belanja: ['var(--brand-pink)', '◈'], Digital: ['var(--brand-blue)', '◎'], Donasi: ['var(--color-success-mid)', '♡'], Keuangan: ['var(--color-success)', '$'], Kesehatan: ['var(--color-info)', '✚'], Pendidikan: ['var(--brand-primary)', '✎'],
  Rumah: ['var(--color-warning)', '⌂'], Transportasi: ['var(--brand-blue)', '⇄'], Pekerjaan: ['var(--color-success)', '↙'], Pribadi: ['var(--brand-orange)', '★'], 'Pindah Akun': ['var(--color-text-muted)', '⇄'] };
const ico = (k) => { const c = KAT[k] || ['var(--color-text-faint)', (k || '?').charAt(0)]; return '<span class="ico" style="background:' + c[0] + '">' + esc(c[1]) + '</span>'; };
const ikPk = (k) => (k === 'Pindah antar akun' ? '<span class="ico" style="background:var(--color-text-muted)">⇄</span>' : ico(k));
const JENIS_AKUN = { bank: 'Bank', kartu: 'Kartu Kredit', tampungan: 'Tampungan', aset: 'Aset' };
const TIER = { tautkan: ['⛓', 'Sudah tercatat', 'catatan sementara ditautkan ke koran'], pindah: ['⇄', 'Pindah', 'dari pasangan koran antar akun'], aturan: ['⚑', 'Aturan', 'bawaan & kata kunci merchant'], riwayat: ['↺', 'Riwayat', 'keputusan lama untuk catatan bank serupa'], ragu: ['?', 'Perlu ditinjau', 'dikelompokkan per merchant'] };
const pemilikCfg = () => (S.cfg && Array.isArray(S.cfg.pemilik) ? S.cfg.pemilik : []);   // nama pemilik hanya di pengaturan perangkat (terenkripsi), tidak di kode

/* ---------- status transaksi per dokumen (badge ke-4 di kisi & tabel) ---------- */
function bTrx(d, lebar) {
  if (!d || !d.id) return lebar ? kosongBadge() : '';
  const st = (X.stTrx || {})[d.id]; if (!st) return lebar ? kosongBadge() : '';
  const a = 'data-a="dokBuka" data-v="' + esc(d.id) + '"';
  return st.belum ? badge('≡', st.belum + ' belum transaksi', 'kuning', a, st.belum + ' dari ' + st.baris + ' baris koran belum jadi transaksi — buka dokumen', lebar)
    : badge('≡', st.trx + ' transaksi', 'abu', a, 'Semua ' + st.baris + ' baris koran sudah jadi transaksi — buka dokumen', lebar);
}
/* sel transaksi untuk satu baris koran (laci dokumen) */
function selTrx(kvId) {
  const L = KVB.tertaut(S.D)[kvId] || [];
  if (!L.length) return badge('○', 'Belum', 'kuning');
  const lab = (t) => t.pindah ? '⇄ ' + (t.pos === 'Keluar' ? 'ke ' : 'dari ') + t.akunPindah : (t.subj || '—') + (t.obj ? ' · ' + t.obj : '');
  if (L.length > 1) return '<span class="kv-trx" title="' + esc(L.map((t) => lab(t) + ' ' + MZ.rp(t.jml)).join('\n')) + '"><b>✂ ' + L.length + ' pecahan</b><span class="t-muted">' + esc(L.map(lab).join(' · ')) + '</span></span>';
  const t = L[0];
  return '<span class="kv-trx"><b>' + esc(lab(t)) + '</b><span class="t-muted">' + esc(t.pindah ? (t.subj || 'Pindah') : [t.kat, t.merch].filter(Boolean).join(' · ')) + '</span></span>';
}

/* ---------- halaman Buat transaksi ---------- */
function vTrx() {
  if (S.trx) return vTinjauB();
  const D = S.D, T = tahunAktif(), st = X.stTrx || {}, q = S.f.cari.trim().toLowerCase();
  const docs = X.docs.filter((d) => d.rekon.slice(0, 4) === T.thn && (!S.f.akun || d.akun === S.f.akun) && (!q || d.akun.toLowerCase().includes(q)));
  const AK = [...new Set(docs.map((d) => d.akun))].sort((x, y) => ((D.akunBy[x] || {}).urutan || 99) - ((D.akunBy[y] || {}).urutan || 99) || x.localeCompare(y));
  const belumDok = (d) => (st[d.id] || {}).belum || 0, bisa = (d) => belumDok(d) && d.status !== 'dikunci';
  const nBelum = docs.filter(bisa).reduce((s, d) => s + belumDok(d), 0), nKunci = docs.filter((d) => belumDok(d) && d.status === 'dikunci').length;
  const lingkup = (S.f.akun ? S.f.akun : 'semua akun') + ' · ' + T.thn;
  let h = '<section class="card pad kv-kepala"><div><b class="kv-judul">Buat transaksi dari koran</b><div class="t-muted">Baris koran tersimpan yang belum jadi transaksi. Pindah antar akun dikenali dari pasangan koran; sisanya lewat aturan, riwayat, lalu ditinjau per kelompok. Proses per bulan supaya riwayat ikut belajar.</div></div>' +
    '<span class="kv-kanan">' + (nKunci ? badge(IK.kunci, nKunci + ' bulan dikunci', 'biru', '', 'bulan yang dikunci tidak diproses — buka kuncinya dulu') : '') +
    '<button class="btn pri" data-a="trxMulai" data-docs="' + esc(docs.filter(bisa).map((d) => d.id).join(',')) + '"' + (nBelum ? '' : ' disabled') + '>Proses ' + nBelum + ' baris · ' + esc(lingkup) + '</button></span></section>';
  h += '<section class="card"><div class="ch kv-ch"><b>Antrean per akun &amp; bulan ' + T.thn + '</b><span class="t-muted">klik baris bulan untuk melihat dokumennya</span></div><div class="tbsc"><table class="tb kv-dok kv-antre"><colgroup><col style="width:190px"><col><col style="width:110px"><col style="width:110px"><col style="width:110px"><col style="width:190px"><col style="width:130px"><col style="width:150px"></colgroup>' +
    '<thead><tr><th>Akun / bulan</th><th>Dokumen</th><th class="r">Baris koran</th><th class="r">Sudah</th><th class="r">Belum</th><th>Transaksi</th><th>Kunci</th><th></th></tr></thead><tbody class="' + (S.anim.data ? 'kv-ganti' : '') + '">' +
    (AK.length ? '' : '<tr><td colspan="8" class="empty">Belum ada koran tersimpan untuk ' + esc(lingkup) + '.</td></tr>') +
    AK.map((a) => {
      const L = docs.filter((d) => d.akun === a).sort((x, y) => x.rekon.localeCompare(y.rekon)), nB = L.reduce((s, d) => s + belumDok(d), 0), nS = L.reduce((s, d) => s + ((st[d.id] || {}).sudah || 0), 0), ids = L.filter(bisa).map((d) => d.id);
      return '<tr class="kv-akun"><td>' + esc(a) + '</td><td class="t-muted">' + L.length + ' koran · ' + esc(JENIS[(D.akunBy[a] || {}).jenis] || '') + '</td><td class="r num">' + (nB + nS) + '</td><td class="r num">' + nS + '</td><td class="r num">' + (nB ? '<b class="t-warn">' + nB + '</b>' : '0') + '</td>' +
        '<td>' + (nB ? badge('≡', nB + ' belum transaksi', 'kuning') : badge('≡', 'Semua sudah', 'abu')) + '</td><td></td><td class="r">' + (ids.length ? '<button class="btn" data-a="trxMulai" data-docs="' + esc(ids.join(',')) + '">Proses akun ini</button>' : '') + '</td></tr>' +
        L.map((d) => { const s = st[d.id] || { baris: d.baris, sudah: 0, belum: 0 };
          return '<tr class="kv-bln click" data-a="dokBuka" data-v="' + esc(d.id) + '"><td>' + BULAN[+d.rekon.slice(4) - 1] + ' ' + d.rekon.slice(0, 4) + '</td><td class="ell">' + esc(d.file) + '</td><td class="r num">' + s.baris + '</td><td class="r num">' + s.sudah + '</td><td class="r num">' + (s.belum ? '<b class="t-warn">' + s.belum + '</b>' : '0') + '</td><td>' + bTrx(d) + '</td><td>' + bKunci(d) + '</td>' +
            '<td class="r">' + (bisa(d) ? '<button class="btn" data-a="trxMulai" data-docs="' + esc(d.id) + '">Proses</button>' : '') + '</td></tr>'; }).join('');
    }).join('') + '</tbody></table></div></section>';
  if (S.statB) h += vStatSesi();
  return vLama() + h;
}
/* transaksi lama (salinan file lama) di periode koran: dihitung bentrok — riwayat hanya sebelum koran pertama */
function vLama() {
  const P = KVB.pisah(S.D); if (!P.lama.length && !P.riwayat.length) return '';
  if (!P.lama.length) return '<section class="card pad kv-kepala"><div>' + badge('↺', P.riwayat.length + ' transaksi riwayat', 'abu') + ' <span class="t-muted">dari file lama, sebelum koran pertama (' + esc(MZ.tglLabel(P.batas)) + ') — dipakai mengajari klasifikasi, tidak menautkan koran.</span></div></section>';
  const akun = {}; P.lama.forEach((t) => { akun[t.akun] = (akun[t.akun] || 0) + 1; });
  return '<section class="card pad kv-kepala kv-peringatan"><div>' + badge('!', P.lama.length + ' transaksi lama di periode koran', 'merah') + '<div class="t-muted" style="margin-top:6px">Salinan dari file lama bertanggal sejak ' + esc(MZ.tglLabel(P.batas)) + ' (' + esc(Object.keys(akun).map((a) => a + ' ' + akun[a]).join(', ')) + '). Konversi Item Id-nya dari impor lain, jadi tidak menautkan baris koran UJI — itu sebabnya baris koran tampil "belum transaksi". Kalau dibiarkan, transaksinya akan dobel dengan yang dibuat dari koran. ' +
    P.riwayat.length + ' transaksi sebelum tanggal itu tetap dipakai sebagai riwayat.</div></div><span class="kv-kanan"><button class="btn" data-a="hapusLama" style="color:var(--color-danger)">Hapus ' + P.lama.length + ' transaksi lama…</button></span></section>';
}
function vStatSesi() {
  const s = S.statB, pc = (n) => (s.total ? Math.round((n / s.total) * 100) : 0) + '%';
  return '<section class="card pad"><b>Simpanan terakhir · ' + esc(s.lingkup) + '</b><div class="kv-baris">' + badge('✓', s.total + ' baris koran → ' + s.trx + ' transaksi', 'hijau') + badge('⚙', pc(s.otomatis) + ' otomatis (' + s.otomatis + ')', 'abu') + badge('✎', s.ubah + ' usulan diubah', 'abu') + badge('?', s.tinjau + ' dari tinjau', 'abu') + (s.aturan ? badge('⚑', s.aturan + ' aturan baru', 'abu') : '') + (s.sem ? badge('◷', s.sem + ' sisi lawan sementara', 'kuning') : '') + '</div></section>';
}

/* mulai sesi: antrean → klasifikasi → keputusan awal (usulan non-ragu langsung diterima, ragu menunggu tinjau) */
function trxMulai(docs) {
  const D = S.D, ids = String(docs || '').split(',').filter(Boolean); if (!ids.length) return;
  const dk = ids.map((id) => D.dokBy[id] || X.docs.find((x) => x.id === id)).filter(Boolean);
  const Q = KVB.antrean(D, { akun: [...new Set(dk.map((d) => d.akun))], yms: [...new Set(dk.map((d) => d.rekon))] });
  const L = Q.L.filter((x) => ids.includes(x.doc)); L.forEach((x, i) => { x.n = i; });
  if (!L.length) return pesan('Tidak ada baris koran yang perlu diproses.', true);
  const U = KVB.klasifikasi(D, L, pemilikCfg()), K = {};
  L.forEach((x) => { if (U[x.n].tier !== 'ragu') K[x.n] = Object.assign({}, U[x.n]); });
  const akun = [...new Set(L.map((x) => x.akun))], bln = [...new Set(L.map((x) => x.rekon))].sort();
  S.trx = { L, U, K, G: KVB.kelompok(L, U), aturan: {}, buka: {}, semua: {}, cari: '', tier: '', ids,
    lingkup: (akun.length > 2 ? akun.length + ' akun' : akun.join(', ')) + ' · ' + (bln.length > 1 ? MZ.ymLabel(bln[0], 1) + ' – ' + MZ.ymLabel(bln[bln.length - 1], 1) : MZ.ymLabel(bln[0], 1)) };
  S.view = 'trx'; S.dok = null; S.pd = null; S.anim.view = true;
}

/* ---------- pemilih subjek (v8.6): tombol + popover dua panel (kategori | subjek), bisa dicari ---------- */
let PAKAI = null;
const pakaiAng = () => { if (!PAKAI || PAKAI.D !== S.D) { const c = {}; S.D.trx.forEach((t) => { if (t.angId) c[t.angId] = (c[t.angId] || 0) + 1; }); PAKAI = { D: S.D, c }; } return PAKAI.c; };
const subDari = (a) => a.sub || a.subj;
const rinNama = (a) => a.subj + (a.obj ? ' · ' + a.obj : '');
function pohonPk(pos, akunSendiri, m) {
  const D = S.D, c = pakaiAng(), K = {};
  D.ang.filter((a) => a.pos === pos && !MZ.isPindahKat(a.kat)).forEach((a) => {
    const k = K[a.kat] = K[a.kat] || {}, s = k[subDari(a)] = k[subDari(a)] || { kat: a.kat, sub: subDari(a), rin: [], n: 0 };
    s.rin.push(a); s.n += c[a.id] || 0;
  });
  const kats = Object.keys(K).map((k) => ({ kat: k, subs: Object.values(K[k]).sort((x, y) => y.n - x.n || x.sub.localeCompare(y.sub)) }));
  if (m !== 'pecah') kats.push({ kat: 'Pindah antar akun', akun: D.akun.filter((a) => a.nama !== akunSendiri && a.aktif !== false && a.jenis !== 'aset') });
  return kats;
}
function labelPk(pos, v, part) {
  if (v === 'L:') return 'Lewati dulu';
  if (v === 'S:') return '✂ <b>Dipecah</b> ke beberapa subjek';
  if (v === 'P:') return 'Pindah › <b class="t-warn">akun ' + (pos === 'Keluar' ? 'tujuan' : 'asal') + ' belum diisi</b>';
  if (v && v.startsWith('P:')) return 'Pindah › <b>' + (pos === 'Keluar' ? 'ke ' : 'dari ') + esc(v.slice(2)) + '</b>';
  const a = v && v.startsWith('A:') ? S.D.angBy[v.slice(2)] : null;
  if (a) return esc(a.kat) + ' › <b>' + esc(subDari(a)) + (rinNama(a) !== subDari(a) ? ' · ' + esc(rinNama(a)) : '') + '</b>';
  if (part) return esc(part.kat) + ' › <b>' + esc(part.sub) + '</b>';
  return '';
}
function pemilih(key, n, pos, pilih, akunSendiri, w, m) {
  const P = S.pk, buka = P && P.key === key && String(P.n) === String(n), part = !pilih || !pilih.startsWith('A:') ? (S.pkPart || {})[key + '|' + n] : null, lb = labelPk(pos, pilih, part);
  return '<span class="pkw kv-pkw" style="width:' + (w === 'full' ? '100%' : (w || 300) + 'px') + '"><button type="button" class="pkb' + (lb ? '' : ' kosong') + '" data-a="pkBuka" data-k="' + key + '" data-n="' + n + '" data-pos="' + pos + '" data-akun="' + esc(akunSendiri || '') + '" data-m="' + (m || '') + '" aria-haspopup="listbox" aria-expanded="' + !!buka + '"><span class="ell">' + (lb || '— pilih subjek —') + '</span><span aria-hidden="true">⌄</span></button>' +
    (buka ? (P.mode === 'rin' ? vPkRin(pos, pilih, m) : vPk(pos, pilih, akunSendiri, m)) : '') + '</span>';
}
function vPkRin(pos, pilih, m) {
  if (S.pk.baru) return vPkBaru(pos);
  const P = S.pk, c = pakaiAng(), q = MZ.norm(P.q || ''), rin = S.D.ang.filter((a) => a.pos === pos && a.kat === P.rinKat && subDari(a) === P.rinSub);
  const L = rin.filter((a) => !q || MZ.norm(rinNama(a)).indexOf(q) >= 0).sort((x, y) => (c[y.id] || 0) - (c[x.id] || 0));
  P.pertama = L[0] ? 'A:' + L[0].id : '';
  return '<div class="pkpop" style="width:380px" role="dialog" aria-label="Pilih subjek"><div class="pkq"><input type="text" data-i="pkCari" value="' + esc(P.q || '') + '" placeholder="Cari subjek ' + esc(P.rinSub) + '…" autofocus aria-label="Cari subjek"></div>' +
    '<div class="pkopsi" style="max-height:320px">' + L.map((a) => '<button type="button" role="option" data-a="pkPilih" data-v="A:' + esc(a.id) + '" class="' + (pilih === 'A:' + a.id ? 'on' : '') + '"><span class="pkt"><b class="ell">' + esc(rinNama(a)) + '</b><span class="sm ell">' + esc(a.kel || '') + '</span></span>' + (c[a.id] ? '<i class="pkn">' + c[a.id] + '×</i>' : '') + '</button>').join('') + (L.length ? '' : '<div class="empty">Tidak ada yang cocok.</div>') + '</div>' +
    '<div class="pkfoot"><button type="button" data-a="pkKembali">‹ Subkategori lain</button><button type="button" data-a="pkBaru" data-k="' + esc(P.rinKat + '|' + P.rinSub) + '" style="margin-left:auto">+ Subjek baru di ' + esc(P.rinSub) + '…</button></div></div>';
}
function vPk(pos, pilih, akunSendiri, m) {
  if (S.pk.baru) return vPkBaru(pos);
  const P = S.pk, T = pohonPk(pos, akunSendiri, m), c = pakaiAng(), q = MZ.norm(P.q || '');
  const a0 = pilih && pilih.startsWith('A:') ? S.D.angBy[pilih.slice(2)] : null;
  const kat = P.kat || (a0 ? a0.kat : pilih && pilih.startsWith('P:') ? 'Pindah antar akun' : (T[0] || {}).kat), K = T.find((k) => k.kat === kat) || T[0] || {};
  let isi = '';
  if (q) {
    const hasil = [];
    T.forEach((k) => (k.subs || []).forEach((s) => s.rin.forEach((a) => { if (MZ.norm(k.kat + ' ' + s.sub + ' ' + rinNama(a)).indexOf(q) >= 0) hasil.push({ v: 'A:' + a.id, j: rinNama(a), s: k.kat + ' › ' + s.sub, n: c[a.id] || 0 }); })));
    T.filter((k) => k.akun).forEach((k) => k.akun.forEach((x) => { if (MZ.norm('pindah ' + x.nama).indexOf(q) >= 0) hasil.push({ v: 'P:' + x.nama, j: (pos === 'Keluar' ? 'Ke ' : 'Dari ') + x.nama, s: 'Pindah antar akun', n: 0 }); }));
    hasil.sort((x, y) => y.n - x.n); P.pertama = hasil[0] ? hasil[0].v : '';
    isi = hasil.map((h) => '<button type="button" role="option" data-a="pkPilih" data-v="' + esc(h.v) + '" class="' + (h.v === pilih ? 'on' : '') + '"><span class="pkt"><b class="ell">' + esc(h.j) + '</b><span class="sm ell">' + esc(h.s) + '</span></span>' + (h.n ? '<i class="pkn">' + h.n + '×</i>' : '') + '</button>').join('') || '<div class="empty">Tidak ada yang cocok.</div>';
  } else if (K.akun) {
    P.pertama = '';
    isi = K.akun.map((x) => '<button type="button" role="option" data-a="pkPilih" data-v="P:' + esc(x.nama) + '" class="' + (pilih === 'P:' + x.nama ? 'on' : '') + '"><span class="ico" style="background:var(--color-text-muted)">⇄</span><span class="pkt"><b class="ell">' + (pos === 'Keluar' ? 'Ke ' : 'Dari ') + esc(x.nama) + '</b><span class="sm ell">' + esc(JENIS_AKUN[x.jenis] || x.tipe || '') + '</span></span></button>').join('');
  } else {
    P.pertama = '';
    isi = (K.subs || []).map((s) => { const on = a0 && s.kat === a0.kat && s.sub === subDari(a0); return '<button type="button" role="option" data-a="pkSub" data-v="' + esc(s.kat + '|' + s.sub) + '" class="' + (on ? 'on' : '') + '">' + ico(s.kat) + '<span class="pkt"><b class="ell">' + esc(s.sub) + '</b><span class="sm ell">' + (s.rin.length > 1 || rinNama(s.rin[0]) !== s.sub ? s.rin.length + ' subjek' : esc(s.rin[0].kel || '')) + '</span></span>' + (s.n ? '<i class="pkn">' + s.n + '×</i>' : '') + '</button>'; }).join('') || '<div class="empty">Belum ada subjek ' + esc(pos) + ' di sheet Anggaran.</div>';
  }
  return '<div class="pkpop" role="dialog" aria-label="Pilih subjek"><div class="pkq"><input type="text" data-i="pkCari" value="' + esc(P.q || '') + '" placeholder="Cari kategori, subkategori, subjek, objek, atau akun…" autofocus aria-label="Cari"></div><div class="pkbody">' +
    '<div class="pkkat">' + T.map((k) => '<button type="button" data-a="pkKat" data-v="' + esc(k.kat) + '" class="' + (!q && k.kat === K.kat ? 'on' : '') + '">' + ikPk(k.kat) + '<span class="ell">' + esc(k.kat) + '</span><i>' + (k.akun ? k.akun.length : k.subs.length) + '</i></button>').join('') + '</div>' +
    '<div class="pkopsi" role="listbox">' + isi + '</div></div>' +
    '<div class="pkfoot" style="flex-wrap:wrap"><button type="button" data-a="pkBaru" data-k="' + esc(K.kat && !K.akun ? K.kat + '|' : '') + '">+ Subjek baru…</button>' + (m === 'bisaPecah' ? '<button type="button" data-a="pkPilih" data-v="S:">✂ Pecah ke beberapa subjek…</button>' : '') + (m === 'pecah' ? '' : '<button type="button" data-a="pkPilih" data-v="L:">⤼ Lewati dulu</button>') + '<span class="sm t-faint" style="margin-left:auto">Enter = pilih teratas · Esc = tutup</span></div></div>';
}
function vPkBaru(pos) {
  const D = S.D, b = S.pk.baru, kats = [...new Set(D.ang.filter((a) => a.pos === pos && !MZ.isPindahKat(a.kat)).map((a) => a.kat))];
  const subs = [...new Set(D.ang.filter((a) => a.pos === pos && a.kat === b.kat && a.sub).map((a) => a.sub))], kels = [...new Set(D.ang.map((a) => a.kel).filter(Boolean))];
  const f = (k, lab, ph, list) => '<label class="kv-isi">' + lab + '<input type="text" data-i="pkBaru" data-n="' + k + '" value="' + esc(b[k] || '') + '" placeholder="' + ph + '"' + (list ? ' list="pkdl-' + k + '"' : '') + ' autocomplete="off"></label>' + (list ? '<datalist id="pkdl-' + k + '">' + list.map((x) => '<option value="' + esc(x) + '"></option>').join('') + '</datalist>' : '');
  const ada = D.ang.find((a) => a.pos === pos && MZ.norm(a.kat) === MZ.norm(b.kat) && MZ.norm(a.subj) === MZ.norm(b.subj) && MZ.norm(a.obj) === MZ.norm(b.obj || ''));
  return '<div class="pkpop" role="dialog" aria-label="Subjek baru"><div class="kv-pkbaru"><b style="grid-column:1/-1">Subjek baru · ' + esc(pos) + '</b>' +
    f('kat', 'Kategori', 'pilih atau ketik baru', kats) + f('sub', 'Subkategori', 'mis. Biaya Kegiatan', subs) + f('subj', 'Subjek', 'mis. Les Renang', null) + f('obj', 'Objek', 'opsional', null) +
    '<label class="kv-isi">Kelompok<select data-i="pkBaruKel">' + (kels.length ? kels : ['Rutin', 'Tidak rutin']).map((k) => '<option ' + (k === b.kel ? 'selected' : '') + '>' + esc(k) + '</option>').join('') + '</select></label>' +
    '<div class="sm" style="grid-column:1/-1">' + (ada ? '<b class="t-warn">Subjek ini sudah ada</b> — yang sudah ada yang dipilih.' : 'Baris baru ditambahkan ke sheet <b>Anggaran</b> UJI (tanpa nominal) saat transaksi disimpan.') + '</div></div>' +
    '<div class="pkfoot"><button type="button" data-a="pkBaruBatal">‹ Kembali</button><button type="button" class="btn pri" style="margin-left:auto" data-a="pkBaruSimpan">' + (ada ? 'Pilih yang sudah ada' : 'Tambah &amp; pilih') + '</button></div></div>';
}
/* posisi popover: di dalam tabel/bilah lengket → melayang (fixed) di bawah/atas tombolnya supaya tidak terpotong */
function posPk() {
  const p = document.querySelector('.pkpop'); if (!p) return;
  const b = p.parentElement.querySelector('.pkb'); if (!b) return;
  const r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight, w = Math.min(p.offsetWidth || 580, vw - 16), bawah = vh - r.bottom - 12, atas = r.top - 12;
  Object.assign(p.style, { position: 'fixed', left: Math.max(8, Math.min(r.left, vw - w - 8)) + 'px', width: w + 'px', zIndex: 130 });
  if (bawah >= Math.min(p.offsetHeight, 320) || bawah >= atas) Object.assign(p.style, { top: (r.bottom + 4) + 'px', bottom: 'auto', maxHeight: bawah + 'px', overflow: 'auto' });
  else Object.assign(p.style, { top: 'auto', bottom: (vh - r.top + 4) + 'px', maxHeight: atas + 'px', overflow: 'auto' });
}

/* ---------- keputusan (bentuk v8.6) ---------- */
const nilaiK = (k) => (!k ? '' : k.jenis === 'pecah' ? 'S:' : k.jenis === 'lewati' ? 'L:' : k.jenis === 'Pindah' ? 'P:' + (k.akunPindah || '') : k.jenis === 'tautkan' ? 'T:' : k.angId ? 'A:' + k.angId : '');
function kDari(v, x, dasar) {
  const D = S.D;
  if (!v) return null;
  if (v === 'L:') return { jenis: 'lewati' };
  if (v.startsWith('P:')) { const tj = v.slice(2); return tj ? { jenis: 'Pindah', angId: KVB.angPindah(D, x.pos, x.akun, tj), akunPindah: tj } : null; }
  return { jenis: x.pos, angId: v.slice(2), merch: (dasar && dasar.merch) || '', merchId: (dasar && dasar.merchId) || '' };
}
const pecahOk = (k, x) => k.bagian.length >= 2 && k.bagian.every((b) => b.angId && b.jml > 0) && k.bagian.reduce((s, b) => s + b.jml, 0) === x.jml;
const putus = (I, x) => { const k = I.K[x.n]; return !!k && (k.jenis !== 'pecah' || pecahOk(k, x)) && !(k.jenis === 'Pindah' && !k.akunPindah); };
const usulGrp = (g) => (g.pilih != null ? g.pilih : nilaiK(Object.assign({}, g.usul, g.usul.jenis === 'Pindah' ? {} : { jenis: g.pos })));
const cocokCari = (g, q) => (MZ.norm(g.nama) + ' ' + g.kata + ' ' + g.rows.map((x) => MZ.norm(x.cb)).join(' ')).indexOf(q) >= 0;
const grpBuka = (I) => I.G.filter((g) => g.rows.some((x) => I.U[x.n].tier === 'ragu'));
const grpBelumDenganUsul = (I) => grpBuka(I).filter((g) => !g.rows.every((x) => putus(I, x)) && /^(A:.|P:.|L:)/.test(usulGrp(g) || ''));
function grupMassal(I) {
  const q = MZ.norm(I.cari || ''), G = grpBuka(I).filter((g) => cocokCari(g, q) && !g.rows.every((x) => I.K[x.n]));
  const ikut = I.ikutUsul ? G : G.filter((g) => !/^(A:.|P:.)/.test(usulGrp(g) || ''));
  return { q, G: ikut, lewat: G.length - ikut.length };
}
function terapkanPilih(key, n, v) {
  const I = S.trx; if (!I) return;
  if (key === 'tjMassal') { I.massal = v; return; }
  if (key === 'pecahSub') { const [rn, i] = String(n).split('_'); I.K[rn].bagian[+i].angId = v && v.startsWith('A:') ? v.slice(2) : ''; return; }
  if (v === 'S:') {
    const x = key === 'rowPilih' ? I.L[+n] : I.G[+n].rows[0];
    if (key === 'grpPilih') { const g = I.G[+n]; g.pilih = 'S:'; delete I.aturan[g.kunci]; I.buka[g.kunci] = true; }
    const lama = I.K[x.n], a0 = lama && lama.angId && lama.jenis !== 'Pindah' ? lama.angId : '';
    I.K[x.n] = { jenis: 'pecah', pos: x.pos, merch: (I.U[x.n] || {}).merch || '', merchId: (I.U[x.n] || {}).merchId || '', bagian: [{ angId: a0, jml: x.jml }, { angId: '', jml: 0 }] };
    return;
  }
  if (key === 'grpPilih') {
    const g = I.G[+n]; g.pilih = v;
    g.rows.forEach((x) => { if (I.K[x.n] && I.K[x.n]._grp) delete I.K[x.n]; });
    if (v.startsWith('A:') && !I.aturan[g.kunci] && g.kata) I.aturan[g.kunci] = { kata: g.kata };
    if (!v.startsWith('A:')) delete I.aturan[g.kunci];
    return;
  }
  if (key === 'rowPilih') { const x = I.L[+n], kk = kDari(v, x, I.U[x.n]); if (kk) I.K[x.n] = kk; else delete I.K[x.n]; }
}

/* ---------- tinjau ---------- */
function vTinjauB() {
  const I = S.trx, n = { tautkan: 0, pindah: 0, aturan: 0, riwayat: 0, ragu: 0 }; I.L.forEach((x) => { n[I.U[x.n].tier]++; });
  const sudah = I.L.filter((x) => putus(I, x)), lewat = sudah.filter((x) => I.K[x.n].jenis === 'lewati').length, simpan = sudah.length - lewat, G = grpBuka(I), gSel = G.filter((g) => g.rows.every((x) => putus(I, x))).length;
  let h = '<section class="card pad kv-kepala"><div><b class="kv-judul">Buat transaksi · ' + esc(I.lingkup) + '</b><div class="t-muted">' + I.L.length + ' baris koran. Usulan otomatis sudah diterima — klik kartu untuk memeriksa atau mengubahnya. Yang belum diputuskan tetap di antrean.</div></div><span class="kv-kanan"><button class="btn" data-a="trxBatal">Batal</button></span></section>';
  h += '<div class="kv-tiers">' + Object.keys(TIER).map((k) => { const t = TIER[k], on = I.tier === k || (k === 'ragu' && !I.tier);
    return '<button class="card kv-tier' + (on ? ' on' : '') + (k === 'ragu' && G.length && gSel < G.length ? ' perlu' : '') + '" data-a="trxTier" data-v="' + k + '"><span class="t-muted"><i>' + t[0] + '</i> ' + t[1] + '</span><b class="num">' + n[k] + '</b><span class="sm t-muted">' + (k === 'ragu' ? gSel + ' dari ' + G.length + ' kelompok diputuskan' : t[2]) + '</span></button>'; }).join('') + '</div>';
  h += I.tier && I.tier !== 'ragu' ? vOtomatisB(I.tier) : vKelompokB();
  h += '<section class="card pad kv-simpan"><span>' + (simpan ? '<b>' + simpan + ' baris siap disimpan</b>' : '<b class="t-warn">Belum ada keputusan</b>') + '<span class="t-muted"> · ' + (I.L.length - sudah.length) + ' belum diputuskan' + (lewat ? ' · ' + lewat + ' dilewati' : '') + ' — tetap di antrean</span></span>' +
    '<span class="kv-kanan"><button class="btn" data-a="trxBatal">Batal</button><button class="btn pri" data-a="trxSimpan"' + (simpan ? '' : ' disabled') + '>✓ Simpan ' + simpan + ' transaksi</button></span></section>';
  return h;
}
const tglPendek = (t) => esc(MZ.tglLabel(t).replace(/ \d{4}$/, ''));
const jmlSel = (x) => '<td class="r num ' + (x.pos === 'Masuk' ? 'in' : '') + '">' + (x.pos === 'Masuk' ? '+' : '−') + rp(x.jml) + '</td>';
function vOtomatisB(tier) {
  const I = S.trx, L = I.L.filter((x) => I.U[x.n].tier === tier), semua = I.semua['o:' + tier], T = semua ? L : L.slice(0, 60);
  return '<section class="card"><div class="ch kv-ch"><b>' + TIER[tier][1] + ' · ' + L.length + ' baris</b><span class="t-muted">' + TIER[tier][2] + '. Ubah langsung di kolom Keputusan bila keliru.</span></div><div class="tbsc"><table class="tb kv-otm"><colgroup><col style="width:70px"><col style="width:120px"><col><col style="width:140px"><col style="width:330px"><col style="width:230px"></colgroup>' +
    '<thead><tr><th>Tgl</th><th>Akun</th><th>Catatan bank</th><th class="r">Jumlah (Rp)</th><th>Keputusan</th><th>Alasan</th></tr></thead><tbody>' +
    T.map((x) => { const k = I.K[x.n], u = I.U[x.n];
      const kep = k && k.jenis === 'tautkan' ? '<span class="kv-trx"><b>⛓ Ditautkan</b><span class="t-muted">' + esc(u.akunPindah ? 'pindah ' + (x.pos === 'Keluar' ? 'ke ' : 'dari ') + u.akunPindah : 'catatan yang ada') + '</span></span>'
        : pemilih('rowPilih', x.n, x.pos, nilaiK(k), x.akun, 'full', 'bisaPecah');
      return '<tr><td>' + tglPendek(x.tgl) + '</td><td>' + esc(x.akun) + '</td><td class="kv-cb"><span title="' + esc(x.cb) + '">' + esc(x.cb) + '</span></td>' + jmlSel(x) + '<td>' + kep + '</td><td class="kv-cb kv-why"><span>' + esc(u.why || '') + '</span></td></tr>' + (k && k.jenis === 'pecah' ? vPecahB(x) : ''); }).join('') +
    '</tbody></table></div>' + (L.length > T.length ? '<div class="pad"><button class="btn" data-a="trxSemua" data-v="o:' + tier + '">Tampilkan semua ' + L.length + '</button></div>' : '') + '</section>';
}
function vKelompokB() {
  const I = S.trx, G0 = grpBuka(I);
  if (!G0.length) return '<section class="card empty">Tidak ada baris yang perlu ditinjau — semua sudah punya usulan.</section>';
  const selesai = (g) => g.rows.every((x) => putus(I, x)), q = MZ.norm(I.cari || '');
  let G = G0; if (q) G = G.filter((g) => cocokCari(g, q)); if (I.sembunyi) G = G.filter((g) => !selesai(g));
  const usul = grpBelumDenganUsul(I);
  let h = '<section class="card"><div class="ch kv-ch"><b>Perlu ditinjau · ' + G0.filter((g) => !selesai(g)).length + ' dari ' + G0.length + ' kelompok belum diputuskan</b>' +
    '<span class="kv-kanan">' + (usul.length ? '<button class="btn" data-a="tjTerimaUsul" title="Menerapkan usulan riwayat/aturan yang sudah terisi">✓ Terima ' + usul.length + ' usulan</button>' : '') +
    '<label class="kv-cari">⌕<input type="search" data-i="tjCari" value="' + esc(I.cari || '') + '" placeholder="Cari merchant / catatan bank…" aria-label="Cari kelompok"></label>' +
    '<label class="kv-cek"><input type="checkbox" data-i="tjSembunyi"' + (I.sembunyi ? ' checked' : '') + '> sembunyikan yang selesai</label></span></div>';
  if (q) {
    const M = grupMassal(I), pm = [...new Set(M.G.map((g) => g.pos))], nb = M.G.reduce((s, g) => s + g.rows.length, 0), mp = I.massal || '';
    h += '<div class="kv-massal">' + (pm.length === 1 ? '<span>Terapkan sekaligus ke <b>' + M.G.length + ' kelompok</b> · ' + nb + ' baris</span>' + pemilih('tjMassal', 0, pm[0], mp, '', 320) +
      (mp.startsWith('A:') ? '<label class="kv-cek"><input type="checkbox" data-i="tjAturan"' + (I.massalAturan !== false ? ' checked' : '') + '> jadikan aturan "' + esc(q) + '"</label>' : '') + '<button class="btn pri" data-a="tjTerap" style="margin-left:auto">Terapkan ke ' + M.G.length + ' kelompok</button>'
      : '<span class="t-muted">' + (M.G.length ? 'Hasil cari berisi Keluar dan Masuk sekaligus — perjelas kata cari untuk menerapkan sekaligus.' : 'Tidak ada kelompok terbuka tanpa usulan yang cocok.') + '</span>') +
      (M.lewat || I.ikutUsul ? '<label class="kv-cek" style="flex-basis:100%"><input type="checkbox" data-i="tjIkutUsul"' + (I.ikutUsul ? ' checked' : '') + '> ikutkan juga ' + (I.ikutUsul ? 'kelompok yang sudah punya usulan' : M.lewat + ' kelompok yang sudah punya usulan') + '</label>' : '') + '</div>';
  }
  h += '<div class="tbsc"><table class="tb kv-tj"><colgroup><col style="width:36px"><col style="width:84px"><col><col style="width:130px"><col style="width:150px"><col style="width:340px"><col style="width:210px"><col style="width:150px"></colgroup>' +
    '<thead><tr><th></th><th>Arah</th><th>Merchant / kelompok</th><th>Akun</th><th class="r">Baris · Jumlah (Rp)</th><th>Keputusan</th><th>Aturan kata kunci</th><th></th></tr></thead><tbody>' +
    G.map((g) => {
      const gi = I.G.indexOf(g), ok = selesai(g), op = !!I.buka[g.kunci], tot = g.rows.reduce((s, x) => s + x.jml, 0), pilih = usulGrp(g), at = I.aturan[g.kunci];
      let r = '<tr class="kv-grp' + (ok ? ' ok' : '') + '"><td><button class="ib kv-car2" data-a="tjBuka" data-v="' + gi + '" aria-label="' + (op ? 'Tutup' : 'Buka') + ' baris">' + (op ? '▾' : '▸') + '</button></td><td>' + badge(g.pos === 'Masuk' ? '↓' : '↑', g.pos, g.pos === 'Masuk' ? 'hijau' : 'abu') + '</td>' +
        '<td class="kv-cb"><input type="text" class="kv-nama" data-i="grpMerch" data-n="' + gi + '" value="' + esc(g.nama) + '" aria-label="Nama merchant" title="Nama merchant (bisa diubah)"><span class="sm t-muted">' + esc(g.usul.why || '') + '</span></td>' +
        '<td class="ell">' + esc([...new Set(g.rows.map((x) => x.akun))].join(', ')) + '</td><td class="r num">' + g.rows.length + ' · ' + rp(tot) + '</td>' +
        '<td>' + pemilih('grpPilih', gi, g.pos, pilih, g.rows[0].akun, 'full', g.rows.length === 1 ? 'bisaPecah' : '') + '</td>' +
        '<td>' + (pilih.startsWith('A:') ? '<label class="kv-cek"><input type="checkbox" data-i="grpAturan" data-n="' + gi + '"' + (at ? ' checked' : '') + '> aturan</label>' + (at ? '<input type="text" class="kv-kata" data-i="grpKata" data-n="' + gi + '" value="' + esc(at.kata) + '" aria-label="Kata kunci">' : '') : '<span class="t-faint">—</span>') + '</td>' +
        '<td class="r">' + (ok ? badge('✓', 'Diputuskan', 'hijau') : '<button class="btn pri" data-a="tjTerapGrp" data-v="' + gi + '">Terapkan ke ' + g.rows.length + '</button>') + '</td></tr>';
      if (op) { const R = I.semua[g.kunci] ? g.rows : g.rows.slice(0, 12);
        r += R.map((x) => { const k = I.K[x.n]; return '<tr class="kv-grow kv-muncul"><td></td><td>' + tglPendek(x.tgl) + '</td><td class="kv-cb" colspan="2"><span title="' + esc(x.cb) + '">' + esc(x.cb) + '</span><span class="sm t-muted">' + esc(x.akun) + '</span></td>' + jmlSel(x) +
          '<td>' + pemilih('rowPilih', x.n, x.pos, k && !k._grp ? nilaiK(k) : '', x.akun, 'full', 'bisaPecah') + '</td><td class="t-muted sm" colspan="2">' + (k && !k._grp ? 'diputuskan per baris' : 'ikut kelompok') + '</td></tr>' + (k && k.jenis === 'pecah' ? vPecahB(x) : ''); }).join('') +
          (g.rows.length > R.length ? '<tr class="kv-grow"><td></td><td colspan="7"><button class="btn" data-a="trxSemua" data-v="' + esc(g.kunci) + '">Tampilkan semua ' + g.rows.length + ' baris</button></td></tr>' : ''); }
      else if (g.rows.length === 1 && I.K[g.rows[0].n] && I.K[g.rows[0].n].jenis === 'pecah') r += vPecahB(g.rows[0]);
      return r;
    }).join('') + (G.length ? '' : '<tr><td colspan="8" class="empty">Tidak ada kelompok yang cocok.</td></tr>') + '</tbody></table></div></section>';
  return h;
}
function vPecahB(x) {
  const I = S.trx, k = I.K[x.n], tot = k.bagian.reduce((s, b) => s + b.jml, 0), sisa = x.jml - tot;
  return '<tr class="kv-pecah"><td></td><td colspan="7"><div class="t-muted" style="margin-bottom:6px">✂ Pecah <b>' + rp(x.jml) + '</b> · ' + esc(x.cb) + ' — semua pecahan tetap tertaut ke baris koran yang sama</div>' +
    k.bagian.map((b, i) => '<div class="kv-pbar"><span class="t-muted">' + (i + 1) + '.</span>' + pemilih('pecahSub', x.n + '_' + i, x.pos, b.angId ? 'A:' + b.angId : '', x.akun, 340, 'pecah') +
      '<input type="text" inputmode="decimal" data-i="pecahJml" data-n="' + x.n + '_' + i + '" value="' + (b.jml ? (b.jml / 100).toLocaleString('id-ID') : '') + '" placeholder="jumlah" class="kv-nom" aria-label="Jumlah pecahan ' + (i + 1) + '">' +
      (k.bagian.length > 2 ? '<button class="ib" data-a="pecahHapus" data-v="' + x.n + '_' + i + '" aria-label="Hapus pecahan">✕</button>' : '') + '</div>').join('') +
    '<div class="kv-pbar"><button class="btn" data-a="pecahTambah" data-v="' + x.n + '">+ Pecahan</button>' + (sisa ? '<button class="btn" data-a="pecahSisa" data-v="' + x.n + '">Isi sisa ke pecahan terakhir</button>' : '') +
    '<b class="' + (sisa ? 't-err' : pecahOk(k, x) ? 't-ok' : 't-warn') + '">' + (sisa ? (sisa > 0 ? 'Sisa ' + rp(sisa) : 'Kelebihan ' + rp(-sisa)) : pecahOk(k, x) ? '✓ Pas' : 'Lengkapi subjek tiap pecahan') + '</b><button class="btn" data-a="pecahBatal" data-v="' + x.n + '" style="margin-left:auto">Batal pecah</button></div></td></tr>';
}

/* ---------- halaman Cek uji ---------- */
function vCek() {
  const C = KVB.cek(S.D), lolos = C.every((c) => c.ok), nKoran = S.D.konv.length;
  let h = '<section class="card pad kv-kepala"><div><b class="kv-judul">Cek lolos uji Konversi-B</b><div class="t-muted">Dihitung ulang dari isi sheet UJI (' + nKoran + ' baris koran, ' + S.D.trx.length + ' transaksi). Semua harus ✓ untuk lolos.</div></div><span class="kv-kanan">' +
    (lolos ? badge('✓', 'Lolos', 'hijau') : badge('!', C.filter((c) => !c.ok).length + ' syarat belum terpenuhi', 'merah')) + '</span></section>';
  h += '<section class="card"><div class="tbsc"><table class="tb kv-cektb"><colgroup><col style="width:170px"><col><col style="width:150px"><col style="width:120px"></colgroup><thead><tr><th>Hasil</th><th>Syarat</th><th class="r">Diperiksa</th><th></th></tr></thead><tbody>' +
    C.map((c) => { const op = S.cekBuka === c.id && !c.ok;
      return '<tr><td>' + (c.ok ? badge('✓', 'Lolos', 'hijau') : badge('!', c.n + ' masalah', c.id === 'lengkap' || c.id === 'pindah' ? 'kuning' : 'merah')) + '</td><td><b>' + esc(c.judul) + '</b>' + (c.info ? '<div class="sm t-muted">' + esc(c.info) + '</div>' : '') + '</td><td class="r num">' + c.total + '</td><td class="r">' + (c.ok ? '' : '<button class="btn" data-a="cekBuka" data-v="' + c.id + '">' + (op ? 'Tutup' : 'Lihat') + '</button>') + '</td></tr>' +
        (op ? '<tr><td colspan="4" class="kv-cekisi"><table class="tb"><colgroup><col style="width:130px"><col style="width:90px"><col><col style="width:140px"><col style="width:280px"></colgroup><tbody>' + c.contoh.map((e) => '<tr><td>' + esc(e.akun) + '</td><td>' + (e.tgl ? tglPendek(e.tgl) : '') + '</td><td class="kv-cb"><span>' + esc(e.cb) + '</span></td><td class="r num">' + rp(e.jml) + '</td><td class="t-err">' + esc(e.teks) + '</td></tr>').join('') + '</tbody></table>' + (c.n > c.contoh.length ? '<div class="sm t-muted" style="padding:8px 0">… dan ' + (c.n - c.contoh.length) + ' lainnya</div>' : '') + '</td></tr>' : ''); }).join('') +
    '</tbody></table></div></section>';
  if (S.statB) h += vStatSesi();
  return h.replace('</section>', '</section>' + vLama());
}

/* ---------- aksi ---------- */
Object.assign(A, {
  trxMulai(el) { trxMulai(el.dataset.docs); },
  async trxBatal() { if (!S.trx || await tanya('Batalkan?', 'Keputusan yang belum disimpan akan hilang. Baris koran tetap di antrean.', 'Batalkan', true)) { S.trx = null; S.pk = null; buangAngBaru(); } },
  trxTier(el) { const I = S.trx; I.tier = el.dataset.v === 'ragu' || I.tier === el.dataset.v ? '' : el.dataset.v; S.pk = null; },
  trxSemua(el) { S.trx.semua[el.dataset.v] = true; },
  tjBuka(el) { const g = S.trx.G[+el.dataset.v]; S.trx.buka[g.kunci] = !S.trx.buka[g.kunci]; },
  tjTerapGrp(el) {
    const I = S.trx, g = I.G[+el.dataset.v], v = usulGrp(g);
    if (v === 'S:') return pesan('Isi pecahan di bawah kelompok ini.', true);
    if (!v || v === 'P:') return pesan('Pilih subjek, akun pindah, atau "Lewati dulu" untuk kelompok ini.', true);
    g.rows.forEach((x) => { if (!I.K[x.n] || I.K[x.n]._grp) { const k = kDari(v, x, g.usul); if (k) I.K[x.n] = Object.assign(k, { _grp: 1 }); } });
  },
  tjTerimaUsul() {
    const I = S.trx, G = grpBelumDenganUsul(I); let n = 0;
    G.forEach((g) => { const v = usulGrp(g); g.rows.forEach((x) => { if (!I.K[x.n] || I.K[x.n]._grp) { const k = kDari(v, x, g.usul); if (k) { I.K[x.n] = Object.assign(k, { _grp: 1 }); n++; } } }); });
    pesan(n + ' baris di ' + G.length + ' kelompok diterima sesuai usulan.');
  },
  tjTerap() {
    const I = S.trx, v = I.massal, M = grupMassal(I);
    if (!v) return pesan('Pilih subjek atau akun pindah untuk diterapkan.', true);
    let n = 0;
    M.G.forEach((g, i) => { g.pilih = v; delete I.aturan[g.kunci]; if (v.startsWith('A:') && I.massalAturan !== false && i === 0) I.aturan[g.kunci] = { kata: M.q };
      g.rows.forEach((x) => { const k = kDari(v, x, g.usul); if (k) { I.K[x.n] = Object.assign(k, { _grp: 1 }); n++; } }); });
    pesan(n + ' baris di ' + M.G.length + ' kelompok diputuskan.'); I.cari = ''; I.massal = '';
  },
  pecahTambah(el) { S.trx.K[el.dataset.v].bagian.push({ angId: '', jml: 0 }); },
  pecahHapus(el) { const [rn, i] = el.dataset.v.split('_'); S.trx.K[rn].bagian.splice(+i, 1); },
  pecahSisa(el) { const I = S.trx, x = I.L[+el.dataset.v], k = I.K[x.n], b = k.bagian[k.bagian.length - 1]; b.jml += x.jml - k.bagian.reduce((s, q) => s + q.jml, 0); if (b.jml < 0) b.jml = 0; },
  pecahBatal(el) { const I = S.trx, n = +el.dataset.v; delete I.K[n]; I.G.forEach((g) => { if (g.pilih === 'S:' && g.rows.some((x) => x.n === n)) g.pilih = ''; }); },
  pkBuka(el) { const d = el.dataset; S.pk = S.pk && S.pk.key === d.k && String(S.pk.n) === d.n ? null : { key: d.k, n: d.n, pos: d.pos, akun: d.akun, m: d.m, mode: 'sub', q: '', kat: '' }; },
  pkKat(el) { S.pk.kat = el.dataset.v; S.pk.q = ''; },
  pkSub(el) {
    const P = S.pk, [kat, sub] = el.dataset.v.split('|'), rin = S.D.ang.filter((a) => a.pos === P.pos && a.kat === kat && subDari(a) === sub);
    if (rin.length === 1) { terapkanPilih(P.key, P.n, 'A:' + rin[0].id); S.pk = null; return; }
    Object.assign(P, { mode: 'rin', rinKat: kat, rinSub: sub, q: '' });
  },
  pkKembali() { Object.assign(S.pk, { mode: 'sub', q: '' }); },
  pkPilih(el) { terapkanPilih(S.pk.key, S.pk.n, el.dataset.v); S.pk = null; },
  pkBaru(el) { const P = S.pk, [k0, s0] = String(el.dataset.k || '|').split('|'), kat = k0 && !MZ.isPindahKat(k0) ? k0 : ''; P.baru = { kat, sub: kat ? s0 || '' : '', subj: P.q || '', obj: '', kel: 'Tidak rutin' }; P.q = ''; },
  pkBaruBatal() { S.pk.baru = null; },
  pkBaruSimpan() {
    const P = S.pk, b = P.baru, D = S.D, pos = P.pos, t = (v) => String(v || '').trim();
    if (!t(b.kat) || !t(b.subj)) return pesan('Isi Kategori dan Subjek.', true);
    let a = D.ang.find((x) => x.pos === pos && MZ.norm(x.kat) === MZ.norm(b.kat) && MZ.norm(x.subj) === MZ.norm(b.subj) && MZ.norm(x.obj) === MZ.norm(b.obj || ''));
    if (!a) {
      const kat = (D.ang.find((x) => MZ.norm(x.kat) === MZ.norm(b.kat)) || {}).kat || t(b.kat), ids = D.ang.map((x) => x.id).concat(D.pos.map((x) => x.id));
      const id = 'ANG' + String(ids.reduce((m, x) => Math.max(m, +(String(x).replace(/\D/g, '')) || 0), 0) + 1).padStart(3, '0');
      a = { _baru: 1, id, pos, kat, sub: t(b.sub), subj: t(b.subj), obj: t(b.obj), kel: b.kel || 'Tidak rutin', bulan: MZ.MON.map(() => null) };
      D.ang.push(a); D.angBy[a.id] = a; PAKAI = null;
    }
    terapkanPilih(P.key, P.n, 'A:' + a.id); S.pk = null;
  },
  async trxSimpan() {
    const I = S.trx, D = S.D; S.pk = null;
    const sdh = {}, aturan = Object.keys(I.aturan).map((k) => { const g = I.G.find((x) => x.kunci === k), v = g && usulGrp(g); return g && v && v.startsWith('A:') ? { kata: I.aturan[k].kata, angId: v.slice(2), pos: g.pos, merch: g.nama } : null; })
      .filter((r) => { if (!r || MZ.norm(r.kata).length < 3) return false; const kk = r.pos + '|' + MZ.norm(r.kata); if (sdh[kk] || D.merch.some((m) => m.kata === MZ.norm(r.kata) && (!m.arah || m.arah === r.pos))) return false; sdh[kk] = 1; return true; });
    const K = {}; I.L.forEach((x) => { if (putus(I, x)) K[x.n] = Object.assign({}, I.K[x.n]); });
    let R; try { R = KVB.rencana(D, I.L, K, I.U, aturan, waktuKini()); } catch (e) { return pesan(e.message, true); }
    const dipakai = {}; R.tambah.forEach((t) => { if (t.sheet === 'Transaksi' || t.sheet === 'Merchant') dipakai[t.values['Anggaran Id']] = 1; });
    D.ang.filter((a) => a._baru && dipakai[a.id]).forEach((a) => R.tambah.unshift({ sheet: 'Anggaran', alasan: 'subjek baru', values: { 'Anggaran Id': a.id, Pos: a.pos, Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj, Kelompok: a.kel } }));
    // statistik sesi: otomatis = usulan non-tinjau yang diterima apa adanya
    const sama = (x) => { const k = K[x.n], u = I.U[x.n]; return k && u.tier !== 'ragu' && nilaiK(k) === nilaiK(u) && k.jenis !== 'pecah'; };
    const dis = I.L.filter((x) => K[x.n] && K[x.n].jenis !== 'lewati');
    const stat = { lingkup: I.lingkup, total: dis.length, trx: R.tambah.filter((t) => t.sheet === 'Transaksi').length + R.ubah.filter((u) => u.sheet === 'Transaksi' && u.kolom === 'Konversi Item Id').length,
      otomatis: dis.filter(sama).length, ubah: dis.filter((x) => I.U[x.n].tier !== 'ragu' && !sama(x)).length, tinjau: dis.filter((x) => I.U[x.n].tier === 'ragu').length,
      aturan: R.tambah.filter((t) => t.sheet === 'Merchant').length, sem: R.tambah.filter((t) => t.sheet === 'Transaksi' && !t.values['Konversi Item Id']).length };
    if (await tulis(R, 'Transaksi ' + I.lingkup)) { S.trx = null; S.statB = stat; S.anim.view = true; }
  },
  async hapusLama() {
    const H = KVB.rencanaHapusLama(S.D), P = KVB.pisah(S.D); if (!H.n) return pesan('Tidak ada transaksi lama yang bisa dihapus' + (H.kunci ? ' (' + H.kunci + ' di bulan terkunci).' : '.'), true);
    if (!await tanya('Hapus ' + H.n + ' transaksi lama?', 'Dihapus dari sheet Transaksi UJI: transaksi salinan file lama bertanggal sejak ' + MZ.tglLabel(P.batas) + ' yang tidak tertaut ke koran UJI.' + (H.kunci ? '\n' + H.kunci + ' di bulan terkunci dilewati.' : '') + '\n\n' + P.riwayat.length + ' transaksi sebelum tanggal itu tetap ada sebagai riwayat. Spreadsheet asli tidak tersentuh. Cadangan dibuat otomatis.', 'Hapus', true)) return;
    await tulis(H.R, 'Hapus ' + H.n + ' transaksi lama');
  },
  cekBuka(el) { S.cekBuka = S.cekBuka === el.dataset.v ? '' : el.dataset.v; },
  dokTrx(el) { const id = el.dataset.v; S.dok = null; S.dokDari = null; trxMulai(id); },
  async dokKosong(el) {
    const id = el.dataset.v, K = KVB.rencanaKosongkan(S.D, [id]); if (K.alasan.length) return pesan(K.alasan.join(' '), true);
    const d = S.D.dokBy[id] || {};
    if (!await tanya('Kosongkan transaksi ' + (d.akun || '') + ' ' + MZ.ymLabel(d.rekon, 1) + '?', 'Dihapus dari sheet Transaksi UJI:\n· ' + K.nTrx + ' transaksi dari koran ini' + (K.nSem ? '\n· ' + K.nSem + ' sisi lawan pindah yang masih sementara' : '') + '\n\nBaris korannya kembali ke antrean Buat transaksi. Untuk mengulang uji. Cadangan dibuat otomatis.', 'Kosongkan', true)) return;
    await tulis(K.R, 'Kosongkan transaksi ' + id);
  },
  async pemilikSimpan() {
    const el = document.querySelector('[data-i="pemilik"]'), L = String(el ? el.value : '').split(',').map((s) => s.trim()).filter(Boolean);
    S.cfg = Object.assign({}, S.cfg, { pemilik: L }); await SEC.simpanCfg(S.cfg); pesan(L.length ? 'Nama pemilik disimpan di perangkat ini (terenkripsi).' : 'Nama pemilik dikosongkan.');
  }
});
function buangAngBaru() { const D = S.D; if (!D) return; D.ang.filter((a) => a._baru).forEach((a) => delete D.angBy[a.id]); D.ang = D.ang.filter((a) => !a._baru); PAKAI = null; }
function inputB(el, ketik) {
  const k = el.dataset.i, I = S.trx;
  if (k === 'pkCari' && S.pk) { S.pk.q = el.value; render(); return true; }
  if (k === 'pkBaru' && S.pk && S.pk.baru) { S.pk.baru[el.dataset.n] = el.value; if (!ketik && (el.dataset.n === 'kat' || el.dataset.n === 'subj')) render(); return true; }
  if (k === 'pkBaruKel' && S.pk && S.pk.baru) { S.pk.baru.kel = el.value; return true; }
  if (!I) return false;
  if (k === 'tjCari') { I.cari = el.value; render(); return true; }
  if (ketik) return false;
  if (k === 'tjSembunyi') { I.sembunyi = el.checked; render(); return true; }
  if (k === 'tjIkutUsul') { I.ikutUsul = el.checked; render(); return true; }
  if (k === 'tjAturan') { I.massalAturan = el.checked; return true; }
  if (k === 'grpAturan') { const g = I.G[+el.dataset.n]; if (el.checked) I.aturan[g.kunci] = { kata: g.kata }; else delete I.aturan[g.kunci]; render(); return true; }
  if (k === 'grpKata') { const g = I.G[+el.dataset.n]; I.aturan[g.kunci] = Object.assign({}, I.aturan[g.kunci], { kata: el.value }); return true; }
  if (k === 'grpMerch') { const g = I.G[+el.dataset.n], v = el.value.trim(); if (!v) return true; g.nama = v; g.rows.forEach((x) => { if (I.U[x.n]) I.U[x.n].merch = v; if (I.K[x.n] && I.K[x.n].jenis !== 'Pindah') I.K[x.n].merch = v; }); return true; }
  if (k === 'pecahJml') { const [rn, i] = el.dataset.n.split('_'); I.K[rn].bagian[+i].jml = Math.max(0, MZ.sen(el.value) || 0); render(); return true; }
  return false;
}
/* popover: tutup bila klik di luar; Enter = pilih teratas; Esc = tutup; ikut bergulir */
document.addEventListener('click', (ev) => { if (S.pk && !ev.target.closest('.pkpop,[data-a=pkBuka]')) { S.pk = null; render(); } });
document.addEventListener('keydown', (ev) => {
  if (!S.pk) return;
  if (ev.key === 'Escape') { ev.stopPropagation(); S.pk = null; render(); }
  else if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.i === 'pkBaru') { ev.preventDefault(); A.pkBaruSimpan(); render(); }
  else if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.i === 'pkCari' && S.pk.pertama) { ev.preventDefault(); terapkanPilih(S.pk.key, S.pk.n, S.pk.pertama); S.pk = null; render(); }
}, true);
document.addEventListener('scroll', () => { const p = document.querySelector('.pkpop'); if (p && p.style.position === 'fixed') posPk(); }, { capture: true, passive: true });
