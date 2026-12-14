/* ===== Maalmizaniy · UJI Konversi-B — komponen kategori: pemilih subjek s.d. objek, pecah, keputusan (dari v8.6), transaksi lama =====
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
function terapkanPilih(key, n, v) {
  const I = S.trx; if (!I) return;
  if (key === 'pecahSub') { const [rn, i] = String(n).split('_'); I.K[rn].bagian[+i].angId = v && v.startsWith('A:') ? v.slice(2) : ''; return; }
  if (key !== 'rowPilih') return;
  const x = I.L[+n], lama = I.K[x.n], merch = lama && lama.merch != null ? lama.merch : (I.U[x.n] || {}).merch || '';
  if (v === 'S:') { const a0 = lama && lama.angId && lama.jenis !== 'Pindah' ? lama.angId : ''; I.K[x.n] = { jenis: 'pecah', pos: x.pos, merch, merchId: (lama || {}).merchId || '', bagian: [{ angId: a0, jml: x.jml }, { angId: '', jml: 0 }] }; return; }
  const kk = kDari(v, x, { merch, merchId: (lama || {}).merchId || '' }); if (kk) I.K[x.n] = kk; else delete I.K[x.n];
}

/* ---------- tinjau ---------- */
const tglPendek = (t) => esc(MZ.tglLabel(t).replace(/ \d{4}$/, ''));
const jmlSel = (x) => '<td class="r num ' + (x.pos === 'Masuk' ? 'in' : '') + '">' + (x.pos === 'Masuk' ? '+' : '−') + rp(x.jml) + '</td>';
function vPecahB(x) {
  const I = S.trx, k = I.K[x.n], tot = k.bagian.reduce((s, b) => s + b.jml, 0), sisa = x.jml - tot;
  return '<tr class="kv-pecah"><td></td><td colspan="' + (I._kol || 7) + '"><div class="t-muted" style="margin-bottom:6px">✂ Pecah <b>' + rp(x.jml) + '</b> · ' + esc(x.cb) + ' — semua pecahan tetap tertaut ke baris koran yang sama</div>' +
    k.bagian.map((b, i) => '<div class="kv-pbar"><span class="t-muted">' + (i + 1) + '.</span>' + pemilih('pecahSub', x.n + '_' + i, x.pos, b.angId ? 'A:' + b.angId : '', x.akun, 340, 'pecah') +
      '<input type="text" inputmode="decimal" data-i="pecahJml" data-n="' + x.n + '_' + i + '" value="' + (b.jml ? (b.jml / 100).toLocaleString('id-ID') : '') + '" placeholder="jumlah" class="kv-nom" aria-label="Jumlah pecahan ' + (i + 1) + '">' +
      (k.bagian.length > 2 ? '<button class="ib" data-a="pecahHapus" data-v="' + x.n + '_' + i + '" aria-label="Hapus pecahan">✕</button>' : '') + '</div>').join('') +
    '<div class="kv-pbar"><button class="btn" data-a="pecahTambah" data-v="' + x.n + '">+ Pecahan</button>' + (sisa ? '<button class="btn" data-a="pecahSisa" data-v="' + x.n + '">Isi sisa ke pecahan terakhir</button>' : '') +
    '<b class="' + (sisa ? 't-err' : pecahOk(k, x) ? 't-ok' : 't-warn') + '">' + (sisa ? (sisa > 0 ? 'Sisa ' + rp(sisa) : 'Kelebihan ' + rp(-sisa)) : pecahOk(k, x) ? '✓ Pas' : 'Lengkapi subjek tiap pecahan') + '</b><button class="btn" data-a="pecahBatal" data-v="' + x.n + '" style="margin-left:auto">Batal pecah</button></div></td></tr>';
}

/* ---------- halaman Cek uji ---------- */

/* ---------- aksi ---------- */
Object.assign(A, {
  pecahTambah(el) { S.trx.K[el.dataset.v].bagian.push({ angId: '', jml: 0 }); },
  pecahHapus(el) { const [rn, i] = el.dataset.v.split('_'); S.trx.K[rn].bagian.splice(+i, 1); },
  pecahSisa(el) { const I = S.trx, x = I.L[+el.dataset.v], k = I.K[x.n], b = k.bagian[k.bagian.length - 1]; b.jml += x.jml - k.bagian.reduce((s, q) => s + q.jml, 0); if (b.jml < 0) b.jml = 0; },
  pecahBatal(el) { const I = S.trx, n = +el.dataset.v; delete I.K[n]; },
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
function buangAngBaru() { const D = S.D; if (!D) return; D.ang.filter((a) => a._baru).forEach((a) => delete D.angBy[a.id]); D.ang = D.ang.filter((a) => !a._baru); PAKAI = null; }
function inputB(el, ketik) {
  const k = el.dataset.i, I = S.trx;
  if (k === 'pkCari' && S.pk) { S.pk.q = el.value; render(); return true; }
  if (k === 'pkBaru' && S.pk && S.pk.baru) { S.pk.baru[el.dataset.n] = el.value; if (!ketik && (el.dataset.n === 'kat' || el.dataset.n === 'subj')) render(); return true; }
  if (k === 'pkBaruKel' && S.pk && S.pk.baru) { S.pk.baru.kel = el.value; return true; }
  if (!I || ketik) return false;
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
