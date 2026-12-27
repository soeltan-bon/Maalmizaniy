/* ===== Maalmizaniy · UJI Konversi-B — komponen kategori: pemilih subjek s.d. objek, pecah, keputusan (dari v8.6), transaksi lama =====
   Alur: baris koran tersimpan tanpa transaksi (antrean per akun-bulan) → klasifikasi (pindah dari KV.pindah, sisanya mesin v8.6)
   → tinjau per kelompok (pemilih subjek, pecah, aturan kata kunci) → simpan ke sheet Transaksi (+ Merchant / Anggaran baru).
   Pemilih subjek, pecah, dan tinjau kelompok diambil dari v8.6 (app/index.src.html) lalu dirapikan untuk halaman uji. */

/* ---------- ikon kategori (v8.6) ---------- */
const KAT = { Belanja: ['var(--brand-pink)', '◈'], Digital: ['var(--brand-blue)', '◎'], Donasi: ['var(--color-success-mid)', '♡'], Keuangan: ['var(--color-success)', '$'], Kesehatan: ['var(--color-info)', '✚'], Pendidikan: ['var(--brand-primary)', '✎'],
  Rumah: ['var(--color-warning)', '⌂'], Transportasi: ['var(--brand-blue)', '⇄'], Pekerjaan: ['var(--color-success)', '↙'], Pribadi: ['var(--brand-orange)', '★'], 'Pindah Akun': ['var(--color-text-muted)', '⇄'] };
const ico = (k) => { const c = KAT[k] || ['var(--color-text-faint)', (k || '?').charAt(0)]; return '<span class="ico" style="background:' + c[0] + '">' + esc(c[1]) + '</span>'; };
const ikPk = (k) => (k === 'Pindah antar akun' ? '<span class="ico" style="background:var(--color-text-muted)">⇄</span>' : ico(k));
const IKPD = '<span class="ico" style="background:var(--color-text-muted)">⇄</span>';
const JENIS_AKUN = { bank: 'Bank', kartu: 'Kartu Kredit', tampungan: 'Tampungan', aset: 'Aset' };
const TIER = { tautkan: ['⛓', 'Sudah tercatat', 'catatan sementara ditautkan ke koran'], pindah: ['⇄', 'Pindah', 'dari pasangan koran antar akun'], aturan: ['⚑', 'Aturan', 'bawaan & kata kunci merchant'], riwayat: ['↺', 'Riwayat', 'keputusan lama untuk catatan bank serupa'], dirinci: ['…', 'Belum dirinci', 'menunggu rincian dari Pelengkap'], pelengkap: ['✚', 'Pelengkap', 'dari PDF Gojek / CSV Shopee'], ragu: ['?', 'Perlu ditinjau', 'dikelompokkan per merchant'] };
const pemilikCfg = () => (S.cfg && Array.isArray(S.cfg.pemilik) ? S.cfg.pemilik : []);   // nama pemilik hanya di pengaturan perangkat (terenkripsi), tidak di kode

/* ---------- status transaksi per dokumen (badge ke-4 di kisi & tabel) ---------- */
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
  if (m !== 'pecah') kats.push({ kat: 'Pindah antar akun', pd: KVM.pilihanPindah(D, pos, akunSendiri), akun: D.akun.filter((a) => a.nama !== akunSendiri && a.aktif !== false && a.jenis !== 'aset') });
  return kats;
}
const KAT_PD = 'Pindah antar akun', katPk = (k) => (k === KAT_PD ? 'Pindah' : k), pdJalur = (kat, subj) => (/^pindah/i.test(kat) ? '' : 'Pindah › ') + kat + ' › ' + subj;
/* subjek pindah yang sudah dipilih untuk isian ini (bukan turunan jenis akun) */
function pdDari(key, n) { const I = S.trx, k = key === 'rowPilih' && I ? I.K[n] : key === 'grpPilih' && I && I.G[+n] ? I.K[I.G[+n].rows[0]] : null; return key === 'tUbah' && S.tU ? S.tU.N.pd || '' : k && k.jenis === 'Pindah' ? k.angId || '' : ''; }
function labelPk(pos, v, part, sendiri, pd) {
  if (v === 'L:') return 'Lewati dulu';
  if (v === 'S:') return '✂ <b>Dipecah</b> ke beberapa subjek';
  if (v === 'P:') return 'Pindah › <b class="t-warn">akun ' + (pos === 'Keluar' ? 'tujuan' : 'asal') + ' belum diisi</b>';
  if (v === 'T:') return 'Pindah › <b>tautkan catatan sementara</b>';
  if (v && v.startsWith('P:')) { const s = pd && S.D.angBy[pd] ? S.D.angBy[pd] : sendiri && S.D.akunBy[sendiri] ? S.D.angBy[KVB.angPindah(S.D, pos, sendiri, v.slice(2))] : null; return (s ? esc(pdJalur(s.kat, s.subj)) : 'Pindah') + ' › <b>' + (pos === 'Keluar' ? 'ke ' : 'dari ') + esc(v.slice(2)) + '</b>'; }
  const a = v && v.startsWith('A:') ? S.D.angBy[v.slice(2)] : null;
  if (a) return esc(a.kat) + ' › <b>' + esc(subDari(a)) + (rinNama(a) !== subDari(a) ? ' · ' + esc(rinNama(a)) : '') + '</b>';
  if (part) return esc(part.kat) + ' › <b>' + esc(part.sub) + '</b>';
  return '';
}
/* judul (opsional) = isi tombol sendiri, dipakai baris Kategorikan yang judulnya sekaligus tombol */
function pemilih(key, n, pos, pilih, akunSendiri, w, m, ph, judul) {
  const P = S.pk, buka = P && P.key === key && String(P.n) === String(n), part = !pilih || !pilih.startsWith('A:') ? (S.pkPart || {})[key + '|' + n] : null, lb = labelPk(pos, pilih, part, akunSendiri, pdDari(key, n));
  return '<span class="pkw kv-pkw" style="width:' + (w === 'full' ? '100%' : (w || 300) + 'px') + '"><button type="button" class="' + (judul ? 'pkb kvq-j' : 'pkb') + (lb ? '' : ' kosong') + '" data-a="pkBuka" data-k="' + key + '" data-n="' + n + '" data-pos="' + pos + '" data-akun="' + esc(akunSendiri || '') + '" data-m="' + (m || '') + '" aria-haspopup="dialog" aria-expanded="' + !!buka + '">' + (judul || '<span class="ell">' + (lb || esc(ph || '— pilih kategori —')) + '</span>') + '<span aria-hidden="true">⌄</span></button>' +
    (buka ? (diHP2() ? (POP_HP = vPk(pos, pilih, akunSendiri, m), '') : vPk(pos, pilih, akunSendiri, m)) : '') + '</span>';
}
/* pemilih bertahap (callout): Kategori → Subkategori → Subjek → Objek, tiap langkah ubin tanpa gulir, ‹ kembali */
const subjDi = (pos, kat, sub) => S.D.ang.filter((a) => a.pos === pos && a.kat === kat && subDari(a) === sub);
function objekLain(pos, kat, punya) {
  const c = {}; S.D.ang.forEach((a) => { if (a.pos !== pos || !a.obj || punya.has(MZ.norm(a.obj))) return; c[a.obj] = (c[a.obj] || 0) + (a.kat === kat ? 10 : 1); });
  return Object.keys(c).sort((x, y) => c[y] - c[x] || x.localeCompare(y)).slice(0, 9);
}
function angBuat(pos, b) {
  const D = S.D, t = (v) => String(v || '').trim();
  let a = D.ang.find((x) => x.pos === pos && MZ.norm(x.kat) === MZ.norm(b.kat) && (!b.sub || MZ.norm(subDari(x)) === MZ.norm(b.sub)) && MZ.norm(x.subj) === MZ.norm(b.subj) && MZ.norm(x.obj) === MZ.norm(b.obj || ''));
  if (a) return a;
  const kat = (D.ang.find((x) => MZ.norm(x.kat) === MZ.norm(b.kat)) || {}).kat || t(b.kat), ids = D.ang.map((x) => x.id).concat(D.pos.map((x) => x.id));
  const id = 'ANG' + String(ids.reduce((m, x) => Math.max(m, +(String(x).replace(/\D/g, '')) || 0), 0) + 1).padStart(3, '0');
  a = { _baru: 1, id, pos, kat, sub: t(b.sub), subj: t(b.subj), obj: t(b.obj), kel: b.kel || 'Biasa', bulan: MZ.MON.map(() => null) };
  D.ang.push(a); D.angBy[a.id] = a; (S.angBaru = S.angBaru || []).push(a); PAKAI = null; return a;
}
const ubin = (aksi, v, judul, sub, n, on, ikon) => '<button type="button" class="kv4-tile' + (on ? ' on' : '') + '" data-a="' + aksi + '" data-v="' + esc(v) + '">' + (ikon || '') + '<span class="kv4-tt"><b>' + judul + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (n ? '<i class="pkn">' + n + '×</i>' : '') + '</button>';
function vPk(pos, pilih, akunSendiri, m) {
  const P = S.pk; if (P.baru) return vPkBaru(pos);
  const D = S.D, T = pohonPk(pos, akunSendiri, m), c = pakaiAng(), q = MZ.norm(P.q || ''), a0 = pilih && pilih.startsWith('A:') ? D.angBy[pilih.slice(2)] : null;
  let jalur = [], isi = '', kol = 3; P.pertama = '';
  if (q) {
    const hasil = [];
    T.forEach((k) => (k.subs || []).forEach((s) => s.rin.forEach((a) => { if (MZ.norm(k.kat + ' ' + s.sub + ' ' + rinNama(a)).indexOf(q) >= 0) hasil.push({ v: 'A:' + a.id, j: rinNama(a), s: k.kat + ' › ' + s.sub, n: c[a.id] || 0 }); })));
    T.filter((k) => k.akun).forEach((k) => k.akun.forEach((x) => { if (MZ.norm('pindah ' + x.nama).indexOf(q) >= 0) hasil.push({ v: 'P:' + x.nama, j: (pos === 'Keluar' ? 'Ke ' : 'Dari ') + x.nama, s: ((g) => (g ? esc(pdJalur(g.kat, g.subj)) : 'Pindah'))(k.pd.find((g) => g.akun.concat(g.lain).includes(x))), n: 0 }); }));
    hasil.sort((x, y) => y.n - x.n); P.pertama = hasil[0] ? hasil[0].v : ''; kol = 2;
    jalur = ['Hasil cari (' + hasil.length + ')'];
    isi = hasil.slice(0, 12).map((h) => ubin('pkPilih', h.v, esc(h.j), esc(h.s), h.n, h.v === pilih)).join('') || '<div class="empty">Tidak ada yang cocok.</div>';
  } else if (P.mode === 'kat') {
    isi = T.map((k) => ubin('pkKat', k.kat, esc(katPk(k.kat)), k.akun ? [...new Set(k.pd.map((g) => g.kat))].length + ' kategori' : k.subs.length + (k.subs.some((s) => s.rin.some((a) => a.sub)) ? ' subkategori' : ' subjek'), 0, a0 ? a0.kat === k.kat : pilih && pilih.startsWith('P:') && !!k.akun, ikPk(k.kat))).join('');
  } else if (P.mode === 'sub') {
    const K = T.find((k) => k.kat === P.kat) || {}; jalur = K.akun ? ['Pindah', P.katPd] : [P.kat]; kol = 2;
    isi = K.akun ? K.pd.filter((g) => g.kat === P.katPd).map((g) => ubin('pkPd', g.subj, esc(g.subj), g.akun.length + g.lain.length + ' akun', 0, g.akun.concat(g.lain).some((x) => pilih === 'P:' + x.nama), IKPD)).join('')
      : (K.subs || []).map((s) => s.rin.length === 1 && !s.rin[0].sub && !s.rin[0].obj ? ubin('pkPilih', 'A:' + s.rin[0].id, esc(s.rin[0].subj), '', s.n, a0 && a0.id === s.rin[0].id) : ubin('pkSub', s.sub, esc(s.sub), [...new Set(s.rin.map((a) => a.subj))].length + ' subjek', s.n, a0 && a0.kat === s.kat && subDari(a0) === s.sub)).join('');
  } else if (P.mode === 'pdkat') {
    const pd = (T.find((k) => k.akun) || {}).pd || []; jalur = ['Pindah']; kol = 2;
    isi = [...new Set(pd.map((g) => g.kat))].map((k) => { const G = pd.filter((g) => g.kat === k); return ubin('pkPdKat', k, esc(k), G.length + ' subjek', 0, G.some((g) => g.akun.concat(g.lain).some((x) => pilih === 'P:' + x.nama)), IKPD); }).join('');
  } else if (P.mode === 'akun') {
    const g = ((T.find((k) => k.akun) || {}).pd || []).find((x) => x.kat === P.katPd && x.subj === P.sub) || { akun: [], lain: [] }, t = (x) => ubin('pkPilih', 'P:' + x.nama, (pos === 'Keluar' ? 'Ke ' : 'Dari ') + esc(x.nama), esc(x.tipe || JENIS_AKUN[x.jenis] || ''), 0, pilih === 'P:' + x.nama, IKPD);
    jalur = ['Pindah', P.katPd, P.sub]; kol = 2; isi = g.akun.map(t).join('') + (g.lain.length ? (P.lain || !g.akun.length ? g.lain.map(t).join('') : ubin('pkLain', '', 'Akun lain', 'tunai, titipan · ' + g.lain.length + ' akun', 0, false)) : '');
  } else if (P.mode === 'subj') {
    const rin = subjDi(pos, P.kat, P.sub), sj = {}; rin.forEach((a) => { const z = sj[a.subj] = sj[a.subj] || { n: 0, obj: 0, kel: a.kel }; z.n += c[a.id] || 0; if (a.obj) z.obj++; });
    jalur = [P.kat, P.sub]; kol = 2;
    isi = Object.keys(sj).sort((x, y) => sj[y].n - sj[x].n || x.localeCompare(y)).map((s) => ubin('pkSubj', s, esc(s), sj[s].obj ? sj[s].obj + ' objek' : esc(sj[s].kel || ''), sj[s].n, a0 && a0.subj === s && subDari(a0) === P.sub)).join('');
  } else {
    const rin = subjDi(pos, P.kat, P.sub).filter((a) => a.subj === P.subj).sort((x, y) => (x.obj ? 1 : 0) - (y.obj ? 1 : 0) || (c[y.id] || 0) - (c[x.id] || 0)), punya = new Set(rin.map((a) => MZ.norm(a.obj || '')));
    jalur = [P.kat, P.sub, P.subj].filter(Boolean); kol = 3; P.pertama = rin[0] ? 'A:' + rin[0].id : '';
    isi = rin.map((a) => ubin('pkPilih', 'A:' + a.id, a.obj ? esc(a.obj) : '<span class="t-muted">Tanpa objek</span>', esc(a.kel || ''), c[a.id] || 0, pilih === 'A:' + a.id)).join('') +
      (punya.has('') ? '' : ubin('pkObj', '', '<span class="t-muted">Tanpa objek</span>', 'baris baru', 0, false)) +
      // hanya objek yang memang ada di Anggaran untuk subjek ini; objek lain lewat "Tambah objek" (membuat baris Anggaran baru), nama lama jadi saran ketik
      '<div class="kv4-objbaru"><datalist id="kv4-dlobj">' + objekLain(pos, P.kat, punya).map((o) => '<option value="' + esc(o) + '"></option>').join('') + '</datalist><input type="text" data-i="pkObjBaru" list="kv4-dlobj" placeholder="Objek lain, mis. Anak 3" aria-label="Tambah objek"><button type="button" class="btn" data-a="pkObj">+ Tambah objek</button></div>';
  }
  const lng = { kat: 'Kategori', pdkat: 'Kategori', akun: 'Akun ' + (pos === 'Keluar' ? 'tujuan' : 'asal'), sub: KVK.siap(D) || P.kat === KAT_PD ? 'Subjek' : 'Subkategori', subj: 'Subjek', obj: 'Objek' }[P.mode];
  return '<div class="pkpop kv4-pk" role="dialog" aria-label="Pilih kategori"><div class="kv4-pkh">' + (P.mode !== 'kat' && !q ? '<button type="button" class="ib" data-a="pkKembali" aria-label="Kembali">‹</button>' : '') +
    '<div class="kv4-jalur">' + (q ? esc(jalur[0]) : '<b>' + lng + '</b>' + (jalur.length ? '<span>' + jalur.map(esc).join(' › ') + '</span>' : '')) + '</div>' +
    '<input type="text" data-i="pkCari" value="' + esc(P.q || '') + '" placeholder="' + (diHP2() ? 'Cari subjek / akun…' : 'Cari subjek, objek, akun…') + '" ' + (diHP2() ? '' : 'autofocus ') + 'enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Cari"></div>' +
    '<div class="kv4-tiles" style="grid-template-columns:repeat(' + kol + ',minmax(0,1fr))">' + isi + '</div>' +
    '<div class="pkfoot" style="flex-wrap:wrap"><button type="button" data-a="pkBaru" data-k="' + esc(P.kat && P.mode !== 'kat' && !MZ.isPindahKat(P.kat) && P.kat !== 'Pindah antar akun' ? P.kat + '|' + (P.sub || '') : '') + '">+ Subjek baru…</button>' + (m === 'bisaPecah' || m === 'trxPecah' ? '<button type="button" data-a="pkPilih" data-v="S:">✂ Pecah…</button>' : '') + (m === 'pecah' || m === 'trx' || m === 'trxPecah' ? '' : '<button type="button" data-a="pkPilih" data-v="L:">⤼ Lewati dulu</button>') + '<span class="sm t-faint" style="margin-left:auto">Enter = pilih teratas · Esc = tutup</span></div></div>';
}
function vPkBaru(pos) {
  if (S.pk.baru.pd) return '<div class="pkpop" role="dialog" aria-label="Subjek pindah baru"><div class="kv-pkbaru"><b style="grid-column:1/-1">Subjek baru · ' + esc(S.pk.katPd || 'Pindah ' + pos) + '</b><label class="kv-isi" style="grid-column:1/-1">Subjek<input type="text" data-i="pkBaru" data-n="subj" value="' + esc(S.pk.baru.subj || '') + '" placeholder="mis. Tarik Tunai" autocomplete="off"></label><div class="sm" style="grid-column:1/-1">Ditambahkan ke sheet <b>Anggaran</b> saat transaksinya disimpan. Berikutnya pilih akunnya.</div></div><div class="pkfoot"><button type="button" data-a="pkBaruBatal">‹ Kembali</button><button type="button" class="btn pri" style="margin-left:auto" data-a="pkBaruSimpan">Lanjut pilih akun</button></div></div>';
  const D = S.D, b = S.pk.baru, kats = [...new Set(D.ang.filter((a) => a.pos === pos && !MZ.isPindahKat(a.kat)).map((a) => a.kat))];
  const subs = [...new Set(D.ang.filter((a) => a.pos === pos && a.kat === b.kat && a.sub).map((a) => a.sub))];
  const f = (k, lab, ph, list) => '<label class="kv-isi">' + lab + '<input type="text" data-i="pkBaru" data-n="' + k + '" value="' + esc(b[k] || '') + '" placeholder="' + ph + '"' + (list ? ' list="pkdl-' + k + '"' : '') + ' autocomplete="off"></label>' + (list ? '<datalist id="pkdl-' + k + '">' + list.map((x) => '<option value="' + esc(x) + '"></option>').join('') + '</datalist>' : '');
  const ada = D.ang.find((a) => a.pos === pos && MZ.norm(a.kat) === MZ.norm(b.kat) && MZ.norm(a.subj) === MZ.norm(b.subj) && MZ.norm(a.obj) === MZ.norm(b.obj || ''));
  return '<div class="pkpop" role="dialog" aria-label="Subjek baru"><div class="kv-pkbaru"><b style="grid-column:1/-1">Subjek baru · ' + esc(pos) + '</b>' +
    f('kat', 'Kategori', 'pilih atau ketik baru', kats) + (KVK.siap(D) ? '' : f('sub', 'Subkategori', 'mis. Biaya Kegiatan', subs)) + f('subj', 'Subjek', 'mis. Les Renang', null) + (KVK.siap(D) ? '' : f('obj', 'Objek', 'opsional', null)) +
    '<label class="kv-isi">Kelompok<select data-i="pkBaruKel">' + KVA.KEL.map((k) => '<option ' + (k === b.kel ? 'selected' : '') + '>' + esc(k) + '</option>').join('') + '</select></label>' +
    '<div class="sm" style="grid-column:1/-1">' + (ada ? '<b class="t-warn">Subjek ini sudah ada</b> — yang sudah ada yang dipilih.' : 'Baris baru ditambahkan ke sheet <b>Anggaran</b> UJI (tanpa nominal) saat transaksi disimpan.') + '</div></div>' +
    '<div class="pkfoot"><button type="button" data-a="pkBaruBatal">‹ Kembali</button><button type="button" class="btn pri" style="margin-left:auto" data-a="pkBaruSimpan">' + (ada ? 'Pilih yang sudah ada' : 'Tambah &amp; pilih') + '</button></div></div>';
}
/* posisi popover: di dalam tabel/bilah lengket → melayang (fixed) di bawah/atas tombolnya supaya tidak terpotong */
function posPk() {
  const p = document.querySelector('.pkpop'); if (!p) return;
  if (diHP2()) { const vv = window.visualViewport, t = vv ? vv.offsetTop : 0, hh = vv ? vv.height : innerHeight; Object.assign(p.style, { position: 'fixed', left: '0px', right: '0px', width: '100%', top: 'auto', bottom: Math.max(0, innerHeight - t - hh) + 'px', maxHeight: Math.round(hh * 0.9) + 'px', overflow: 'auto', zIndex: 131 }); return; }   // lembar dari bawah, selalu di atas keyboard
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
  if (v.startsWith('P:')) { const tj = v.slice(2); return tj ? { jenis: 'Pindah', angId: (S.pkPd && D.angBy[S.pkPd] && D.angBy[S.pkPd].id) || KVB.angPindah(D, x.pos, x.akun, tj), akunPindah: tj } : null; }
  return { jenis: x.pos, angId: v.slice(2), merch: (dasar && dasar.merch) || '', merchId: (dasar && dasar.merchId) || '' };
}
const pecahOk = (k, x) => k.bagian.length >= 2 && k.bagian.every((b) => b.angId && b.jml > 0) && k.bagian.reduce((s, b) => s + b.jml, 0) === x.jml;
const putus = (I, x) => { const k = I.K[x.n]; return !!k && (k.jenis !== 'pecah' || pecahOk(k, x)) && !(k.jenis === 'Pindah' && !k.akunPindah); };
function terapkanPilih(key, n, v) {
  if (key === 'kvcPilih') { kvcPilih(n, v); return; }
  if (key === 'kvcMassal') { if (v && v.startsWith('A:')) { const C = S.kvc; Object.keys(C.cek || {}).forEach((id) => { C.pil[id] = v.slice(2); delete C.aksi[id]; }); pesan(Object.keys(C.cek).length + ' baris diberi kategori ' + ((S.D.angBy[v.slice(2)] || {}).subj || '') + ' — klik Lengkapi untuk menyimpan.'); C.cek = {}; } return; }
  if (key === 'kvcSemua') { if (v && v.startsWith('A:')) kvcM().forEach((o) => { if (kvcStatus(o) === 'pilih') S.kvc.pil[o.r.id] = v.slice(2); }); return; }
  if (tPilihKat(key, n, v)) return;
  if (lPilihKat(key, n, v)) return;
  if (xPilihKat(key, n, v)) return;
  if (brPilih(key, n, v)) return;
  const I = S.trx; if (!I) return;
  if (key === 'pecahSub') { const [rn, i] = String(n).split('_'), b = I.K[rn].bagian[+i], a = v && v.startsWith('A:') ? v.slice(2) : ''; if (b.angId !== a) delete b.pinj; b.angId = a; return; }
  if (key === 'rvKel') { rvKelTerap(n, v); return; }
  if (key === 'grpPilih') { grpTerap(I, I.G[+n], v); return; }
  if (key !== 'rowPilih') return;
  if (rvSetKat(I, I.L[+n], v)) return;
  const x = I.L[+n], lama = I.K[x.n], merch = lama && lama.merch != null ? lama.merch : (I.U[x.n] || {}).merch || '';
  if (v === 'S:') { const a0 = lama && lama.angId && lama.jenis !== 'Pindah' ? lama.angId : ''; I.K[x.n] = { jenis: 'pecah', pos: x.pos, merch, merchId: (lama || {}).merchId || '', bagian: [{ angId: a0, jml: x.jml }, { angId: '', jml: 0 }] }; if (diHP2()) S.rU = x.n; return; }
  const kk = kDari(v, x, { merch, merchId: (lama || {}).merchId || '' }); if (kk) I.K[x.n] = kk; else delete I.K[x.n];
}

/* ---------- tinjau ---------- */
const tglPendek = (t) => esc(MZ.tglLabel(t).replace(/ \d{2}(\d{2})$/, ' $1'));   // 24 Jan 26: tahun 2 digit di semua baris
const jmlSel = (x) => '<td class="r num ' + (x.pos === 'Masuk' ? 'in' : '') + '">' + (x.pos === 'Masuk' ? '+' : '−') + rp(x.jml) + '</td>';
const vPecahB = (x) => '<tr class="kv-pecah"><td></td><td colspan="' + (S.trx._kol || 7) + '">' + isiPecahB(x) + '</td></tr>';
function isiPecahB(x) {
  const I = S.trx, k = I.K[x.n], tot = k.bagian.reduce((s, b) => s + b.jml, 0), sisa = x.jml - tot;
  return '<div class="t-muted" style="margin-bottom:6px">✂ Pecah <b>' + rp(x.jml) + '</b> · ' + esc(KV.rapi(x.cb)) + ' — semua pecahan tetap tertaut ke baris koran yang sama</div>' +
    k.bagian.map((b, i) => '<div class="kv-pbar"><span class="t-muted">' + (i + 1) + '.</span>' + pemilih('pecahSub', x.n + '_' + i, x.pos, b.angId ? 'A:' + b.angId : '', x.akun, diHP2() ? 'full' : 340, 'pecah') +
      '<input type="text" inputmode="decimal" data-i="pecahJml" data-n="' + x.n + '_' + i + '" value="' + (b.jml ? (b.jml / 100).toLocaleString('id-ID') : '') + '" placeholder="jumlah" class="kv-nom kvt-nom" aria-label="Jumlah pecahan ' + (i + 1) + '">' +
      (k.bagian.length > 2 ? '<button class="ib" data-a="pecahHapus" data-v="' + x.n + '_' + i + '" aria-label="Hapus pecahan">✕</button>' : '') + pilihPinjB(b, 'pecahPj', x.n + '_' + i, KVT.pinjPecahan(S.D, b, null, k.merch, x.cb)) + '</div>').join('') +
    '<div class="kv-pbar"><button class="btn" data-a="pecahTambah" data-v="' + x.n + '">+ Pecahan</button>' + (sisa ? '<button class="btn" data-a="pecahSisa" data-v="' + x.n + '">Isi sisa ke pecahan terakhir</button>' : '') +
    '<b class="' + (sisa ? 't-err' : pecahOk(k, x) ? 't-ok' : 't-warn') + '">' + (sisa ? (sisa > 0 ? 'Sisa ' + rp(sisa) : 'Kelebihan ' + rp(-sisa)) : pecahOk(k, x) ? '✓ Pas' : 'Lengkapi subjek tiap pecahan') + '</b><button class="btn" data-a="pecahBatal" data-v="' + x.n + '" style="margin-left:auto">Batal pecah</button></div>';
}

/* ---------- halaman Cek uji ---------- */

/* ---------- aksi ---------- */
Object.assign(A, {
  pkTutup() { S.pk = null; },
  pecahTambah(el) { S.trx.K[el.dataset.v].bagian.push({ angId: '', jml: 0 }); },
  pecahHapus(el) { const [rn, i] = el.dataset.v.split('_'); S.trx.K[rn].bagian.splice(+i, 1); },
  pecahSisa(el) { const I = S.trx, x = I.L[+el.dataset.v], k = I.K[x.n], b = k.bagian[k.bagian.length - 1]; b.jml += x.jml - k.bagian.reduce((s, q) => s + q.jml, 0); if (b.jml < 0) b.jml = 0; },
  pecahBatal(el) { const I = S.trx, n = +el.dataset.v; delete I.K[n]; },
  pkBuka(el) { const d = el.dataset; S.pk = S.pk && S.pk.key === d.k && String(S.pk.n) === d.n ? null : { key: d.k, n: d.n, pos: d.pos, akun: d.akun, m: d.m, mode: 'kat', q: '', kat: '', sub: '', subj: '' }; },
  pkKat(el) {
    const P = S.pk, K = pohonPk(P.pos, P.akun, P.m).find((k) => k.kat === el.dataset.v) || {}; Object.assign(P, { kat: el.dataset.v, q: '', mode: K.akun ? 'pdkat' : 'sub' });
    if (!K.akun && K.subs && K.subs.length === 1 && (K.subs[0].rin.length > 1 || K.subs[0].rin[0].sub || K.subs[0].rin[0].obj)) A.pkSub({ dataset: { v: K.subs[0].sub } });
  },
  pkPdKat(el) { Object.assign(S.pk, { katPd: el.dataset.v, q: '', mode: 'sub' }); },
  pkPd(el) { const P = S.pk, g = ((pohonPk(P.pos, P.akun, P.m).find((k) => k.akun) || {}).pd || []).find((x) => x.kat === P.katPd && x.subj === el.dataset.v) || {}; Object.assign(P, { pdId: g.id || '', sub: el.dataset.v, q: '', mode: 'akun', lain: false }); },
  pkLain() { S.pk.lain = true; },
  pkSub(el) {
    const P = S.pk; Object.assign(P, { sub: el.dataset.v, q: '', mode: 'subj' });
    // v4.5: langkah Subjek selalu tampil (dulu dilompati bila subjeknya satu → terasa langsung ke Objek, terutama di Masuk)
  },
  pkSubj(el) { Object.assign(S.pk, { subj: el.dataset.v, q: '', mode: 'obj' }); },
  pkObj(el) {
    const P = S.pk, inp = document.querySelector('[data-i="pkObjBaru"]'), obj = el.dataset.v != null ? el.dataset.v : String(inp ? inp.value : '').trim();
    if (el.dataset.v == null && !obj) return pesan('Isi nama objek.', true);
    const r0 = subjDi(P.pos, P.kat, P.sub).find((a) => a.subj === P.subj) || {};
    const a = angBuat(P.pos, { kat: P.kat, sub: r0.sub || '', subj: P.subj, obj, kel: r0.kel }); terapkanPilih(P.key, P.n, 'A:' + a.id); S.pk = null;
  },
  pkKembali() {
    const P = S.pk, K = pohonPk(P.pos, P.akun, P.m).find((k) => k.kat === P.kat) || {}, satuSub = !K.akun && (K.subs || []).length === 1;
    P.q = ''; if (P.mode === 'akun') { P.mode = 'sub'; return; } if (P.mode === 'sub' && P.kat === KAT_PD) { P.mode = 'pdkat'; return; }
    if (P.mode === 'obj') P.mode = [...new Set(subjDi(P.pos, P.kat, P.sub).map((a) => a.subj))].length > 1 ? 'subj' : satuSub ? 'kat' : 'sub';
    else if (P.mode === 'subj') P.mode = satuSub ? 'kat' : 'sub';
    else P.mode = 'kat';
  },
  pkPilih(el) { const P = S.pk; S.pkPd = P.mode === 'akun' && !P.q && P.pdId ? P.pdId : ''; try { terapkanPilih(P.key, P.n, el.dataset.v); } finally { S.pkPd = ''; } S.pk = null; },
  pkBaru(el) { if (S.pk.kat === KAT_PD && S.pk.mode !== 'kat') { S.pk.baru = { pd: 1, kat: S.pk.katPd || '', subj: S.pk.q || '', kel: 'Di luar' }; S.pk.q = ''; return; } const P = S.pk, [k0, s0] = String(el.dataset.k || '|').split('|'), kat = k0 && !MZ.isPindahKat(k0) ? k0 : ''; P.baru = { kat, sub: kat ? s0 || '' : '', subj: P.q || '', obj: '', kel: 'Biasa' }; P.q = ''; },
  pkBaruBatal() { S.pk.baru = null; },
  pkBaruSimpan() {
    const P = S.pk, b = P.baru;
    if (b.pd) { const nm = String(b.subj || '').replace(/\s+/g, ' ').trim(); if (!nm) return pesan('Isi nama subjeknya.', true); const B = KVM.barisPindah(S.D, P.pos), c = B.find((a) => a.kat === P.katPd) || B[0] || {}, a = B.find((x) => MZ.norm(x.subj) === MZ.norm(nm)) || angBuat(P.pos, { kat: c.kat || 'Pindah ' + P.pos, subj: nm, kel: c.kel }); Object.assign(P, { baru: null, katPd: a.kat, sub: a.subj, pdId: a.id, mode: 'akun', lain: false, q: '' }); return; }
    if (!String(b.kat || '').trim() || !String(b.subj || '').trim()) return pesan('Isi Kategori dan Subjek.', true);
    const a = angBuat(P.pos, { kat: b.kat, subj: b.subj, sub: b.sub, obj: b.obj, kel: b.kel }); terapkanPilih(P.key, P.n, 'A:' + a.id); S.pk = null;
  },
  async hapusLama() {
    const H = KVB.rencanaHapusLama(S.D), P = KVB.pisah(S.D); if (!H.n) return pesan('Tidak ada transaksi lama yang bisa dihapus' + (H.kunci ? ' (' + H.kunci + ' di bulan terkunci).' : '.'), true);
    if (!await tanya('Hapus ' + H.n + ' transaksi lama?', 'Dihapus dari sheet Transaksi UJI: transaksi salinan file lama bertanggal sejak ' + MZ.tglLabel(P.batas) + ' yang tidak tertaut ke koran UJI.' + (H.kunci ? '\n' + H.kunci + ' di bulan terkunci dilewati.' : '') + '\n\n' + P.riwayat.length + ' transaksi sebelum tanggal itu tetap ada sebagai riwayat. Spreadsheet asli tidak tersentuh. Cadangan dibuat otomatis.', 'Hapus', true)) return;
    await tulis(H.R, 'Hapus ' + H.n + ' transaksi lama');
  },
  cekBuka(el) { S.cekBuka = S.cekBuka === el.dataset.v ? '' : el.dataset.v; },
  async dokKosong(el) {
    const id = el.dataset.v, K = KVB.rencanaKosongkan(S.D, [id]); if (K.alasan.length) return pesan(K.alasan.join(' '), true);
    const d = S.D.dokBy[id] || {};
    if (!await tanya('Kosongkan transaksi ' + (d.akun || '') + ' ' + MZ.ymLabel(d.rekon, 1) + '?', 'Dihapus dari sheet Transaksi UJI:\n· ' + K.nTrx + ' transaksi dari koran ini' + (K.nSem ? '\n· ' + K.nSem + ' sisi lawan pindah yang masih sementara' : '') + '\n\nBaris korannya kembali ke antrean Buat transaksi. Untuk mengulang uji. Cadangan dibuat otomatis.', 'Kosongkan', true)) return;
    if (await tulis(K.R, 'Kosongkan transaksi ' + id) && S.trx && S.trx.ids.includes(id)) rvMulai(S.trx.ids, S.trx);
  },
  async pemilikSimpan() {
    const el = document.querySelector('[data-i="pemilik"]'), L = String(el ? el.value : '').split(',').map((s) => s.trim()).filter(Boolean);
    S.cfg = Object.assign({}, S.cfg, { pemilik: L }); await SEC.simpanCfg(S.cfg); pesan(L.length ? 'Nama pemilik disimpan di perangkat ini (terenkripsi).' : 'Nama pemilik dikosongkan.');
  }
});
function buangAngBaru() { S.angBaru = []; const D = S.D; if (!D) return; D.ang.filter((a) => a._baru && !a._dr).forEach((a) => delete D.angBy[a.id]); D.ang = D.ang.filter((a) => !a._baru || a._dr); PAKAI = null; }   // "Belum dirinci" (otomatis) tidak ikut dibuang
function inputB(el, ketik) {
  const k = el.dataset.i, I = S.trx;
  if (k === 'pkCari' && S.pk) { S.pk.q = el.value; cariNanti(); return true; }
  if (k === 'pkBaru' && S.pk && S.pk.baru) { S.pk.baru[el.dataset.n] = el.value; if (!ketik && (el.dataset.n === 'kat' || el.dataset.n === 'subj')) render(); return true; }
  if (k === 'pkBaruKel' && S.pk && S.pk.baru) { S.pk.baru.kel = el.value; return true; }
  if (!I || ketik) return false;
  if (k === 'pecahPj') { const [rn, i] = el.dataset.n.split('_'); I.K[rn].bagian[+i].pinj = el.value; render(); return true; }
  if (k === 'pecahJml') { const [rn, i] = el.dataset.n.split('_'); I.K[rn].bagian[+i].jml = Math.max(0, NOM.sen(el.value) || 0); render(); return true; }
  return false;
}
/* popover: tutup bila klik di luar; Enter = pilih teratas; Esc = tutup; ikut bergulir */
/* klik di luar, Esc, Enter: PENGATUR di ui.js */
if (typeof window !== 'undefined' && window.visualViewport) ['resize', 'scroll'].forEach((e) => window.visualViewport.addEventListener(e, () => { if (S.pk && diHP2()) posPk(); }));
document.addEventListener('scroll', () => { const p = document.querySelector('.pkpop'); if (p && p.style.position === 'fixed') posPk(); }, { capture: true, passive: true });
