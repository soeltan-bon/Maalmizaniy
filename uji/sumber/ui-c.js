/* ===== Maalmizaniy · UJI Konversi-C — halaman Pelengkap (Shopee CSV · riwayat Gojek PDF · koran GoPay yang dibayar kartu) =====
   Diambil dari v8.6 vRincian lalu disesuaikan: tiap pembayaran dipasangkan ke baris koran → transaksinya dilengkapi
   (subjek bila berbeda, Keterangan, Merchant). Tidak menambah transaksi. Peta metode bayar disimpan terenkripsi di perangkat. */
const kvcSesi = () => (S.kvc = S.kvc || { rows: [], file: [], abaikan: { ewallet: 0, masuk: 0 }, pil: {}, aksi: {}, saring: '' });
const petaBayar = () => (S.cfg && S.cfg.petaBayar) || {};
const KVC_ST = { cocok: ['✓', 'Cocok', 'hijau'], lengkap: ['✓', 'Sudah lengkap', 'abu'], lewati: ['–', 'Dilewati', 'abu'], 'belum-trx': ['✎', 'Terisi di Kategorikan', 'biru'], tak: ['!', 'Tidak ketemu', 'merah'],
  peta: ['?', 'Petakan metode', 'kuning'], abaikan: ['○', 'Diabaikan', 'abu'], abai: ['○', 'Diabaikan (pilihan Anda)', 'abu'], catat: ['✓', 'Dicatat manual', 'abu'], pecah: ['✂', 'Dipecah', 'abu'], pindah: ['⇄', 'Pindah', 'abu'], pilih: ['?', 'Pilih kategori', 'kuning'], kunci: [null, 'Dikunci', 'abu'] };
const KVC_SUMBER = { Shopee: 'kuning', Gojek: 'hijau', GoPay: 'biru' };
/* pencocokan dihitung sekali per keadaan data; kvcVer = penanda isi file, peta, dan pilihan baris */
const kvcVer = () => (S.kvc ? S.kvc.rows.length + '|' + JSON.stringify(S.kvc.kor || {}) + JSON.stringify(petaBayar()) : '');
let KVCM = null;
function kvcM() { if (!S.kvc || !S.kvc.rows.length) return []; const v = kvcVer(); if (!KVCM || KVCM.D !== S.D || KVCM.v !== v || KVCM.R !== S.kvc.rows) KVCM = { D: S.D, v, R: S.kvc.rows, M: KVC.cocok(S.D, S.kvc.rows, petaBayar(), S.kvc.kor) };
  // pilihan kategori diingat bersama kategori transaksinya saat itu; kalau transaksinya sudah diubah di tempat lain (ubah massal, laci, perangkat lain), pilihan lama dibuang supaya Lengkapi tidak mengembalikannya
  const B = S.kvc.pilB = S.kvc.pilB || {};
  KVCM.M.forEach((o) => { if (o.st !== 'cocok' || !o.t) return; const id = o.r.id, a = o.t.angId || ''; if (id in B && B[id] !== a) delete S.kvc.pil[id]; if (S.kvc.pil[id] === undefined) S.kvc.pil[id] = KVC.usul(S.D, o, KVCM.M); B[id] = a; }); return KVCM.M; }
/* angka di tab: yang bisa dikerjakan sekarang (siap dilengkapi + perlu dipilih kategorinya) */
const kvcPerlu = () => kvcM().filter((o) => ['cocok', 'pilih', 'tak', 'peta'].includes(kvcStatus(o))).length;
const kvcPerhatian = () => kvcM().filter((o) => KVC_PERHATIAN.has(kvcStatus(o))).length;
/* pesanan "Perlu perhatian" yang Anda abaikan: diingat di perangkat (kunci pesanan), bisa ditanyakan lagi di Pengaturan */
const kvcAbai = () => (S.cfg && S.cfg.kvcAbai) || {};
function kvcStatus(o) { if (o.st !== 'cocok') return KVC_PERHATIAN.has(o.st) && kvcAbai()[o.r.k] ? 'abai' : o.st; if (S.kvc.aksi[o.r.id] === 'lewati') return 'lewati'; if ((o.dariPindah || o.dirinci) && !S.kvc.pil[o.r.id]) return 'pilih'; if (kvcAbai()[o.r.k] && (o.dariPindah || o.dirinci) && !S.kvc.pil[o.r.id]) return 'abai'; return Object.keys(KVC.ubahO(S.D, o, S.kvc.pil[o.r.id])).length ? 'cocok' : 'lengkap'; }
const KVC_PERHATIAN = new Set(['tak', 'peta', 'pilih']);

/* apa yang masih menunggu dilengkapi: baris kartu/bank yang tercatat pindah ke tampungan */
function vGantung() {
  const G = KVC.menggantung(S.D, new Set(kvcM().filter((o) => o.k).map((o) => o.k.id))); if (!G.length) return '';
  return '<section class="card pad kvm-gt"><b>Belum ada rinciannya: tercatat pindah ke tampungan, padahal dibayar langsung</b>' + G.map((o) => '<div>' + logoAkun(o.akun, 22) + '<span><b>' + esc(o.akun) + '</b> · ' + o.n + ' baris · ' + rp(o.jml) + '<span class="t-muted"> · ' + Object.keys(o.bln).sort().map((m) => esc(MZ.ymLabel(m, 1)) + ' (' + o.bln[m] + ')').join(', ') + '</span></span></div>').join('') + '<div class="t-muted sm">Unggah ' + (G.some((o) => /go-?pay|\bgpy\b/i.test(o.akun)) ? 'PDF riwayat Gojek / koran GoPay' : '') + (G.length > 1 ? ' dan ' : '') + (G.some((o) => !/go-?pay|\bgpy\b/i.test(o.akun)) ? 'CSV Shopee' : '') + ' bulan itu. Yang cocok berubah menjadi pengeluaran berikut kategorinya. Atau catat dulu sebagai <b>Belum dirinci</b>; Pelengkap merincinya kapan saja.</div><div><button class="btn" data-a="drSemua">Jadikan Belum dirinci</button></div></section>';
}
function vPelengkap() {
  const C = S.kvc, D = S.D;
  const info = '<div class="sm t-muted">CSV Shopee (Catatan_EWA), PDF riwayat Gojek, atau koran GoPay. Tiap pembayaran kartu/bank dicari baris korannya (nominal sama, ≤ ' + KVC.HARI + ' hari), lalu transaksinya dilengkapi: subjek, Keterangan (daftar barang / layanan + tempat), dan Merchant. Pembayaran dari saldo e-wallet diabaikan dulu.</div>';
  if (!C || !C.rows.length) return '<section class="card pad kvc-kosong"><div style="flex:1"><b style="font-size:var(--fs-card-title)">Pelengkap belum ada</b>' + info + '</div><span class="kvx-kosong">' + xTombol() + '<button class="btn pri" data-a="pilihFile">⇪ Pilih file</button></span></section>' + vGantung();
  const peta = petaBayar(), M = kvcM(), nDua = M.filter((o) => o.r.dua).length;
  const st = M.map(kvcStatus), n = {}; st.forEach((s) => { n[s] = (n[s] || 0) + 1; });
  const nPerlu = st.filter((s) => KVC_PERHATIAN.has(s)).length, nAbai = (n.abaikan || 0) + (n.abai || 0) + (n.pecah || 0) + (n.pindah || 0) + (n.kunci || 0) + (n.lewati || 0), nLengkap = (n.lengkap || 0) + (n.catat || 0);
  const lolos = (s) => !C.saring || (C.saring === 'siap' ? s === 'cocok' : C.saring === 'perlu' ? KVC_PERHATIAN.has(s) : C.saring === 'lengkap' ? s === 'lengkap' || s === 'catat' : C.saring === 'kat' ? s === 'belum-trx' : s !== 'belum-trx' && !KVC_PERHATIAN.has(s) && s !== 'cocok' && s !== 'lengkap' && s !== 'catat');
  const siap = n.cocok || 0;
  // saringan: angka 0 = nonaktif kecuali sedang dipilih (sama dengan review)
  const segC = (v, lab, nn, w) => '<button class="' + (C.saring === v ? 'on' : '') + (nn && w ? ' kv6-' + w : '') + '" data-a="kvcSaring" data-v="' + v + '"' + (!nn && v && C.saring !== v ? ' disabled' : '') + '>' + lab + ' ' + nn + '</button>';
  // kepala (menempel, pola review)
  let h = '<section class="kv5-rvtop kvc-top"><div class="kv5-r1"><div class="kv5-id" style="flex:1 1 auto"><b>Pelengkap transaksi</b><small class="t-muted ell" title="' + esc(C.file.join(', ')) + '">' + esc(C.file.join(' · ')) + '</small></div>' +
    '<div class="kv5-sal kvc-sal">' + [['siap', 'Siap dilengkapi', siap, 'kv4-plus'], ['lengkap', 'Sudah lengkap', nLengkap, ''], ['perlu', 'Perlu perhatian', nPerlu, nPerlu ? 't-warn' : ''], ['lain', 'Dilewati/diabaikan', nAbai + C.abaikan.ewallet, 't-muted']].map(([v, lab, nn, c]) => '<button type="button" data-a="kvcSaring" data-v="' + (C.saring === v ? '' : v) + '" class="' + (C.saring === v ? 'on' : '') + '"' + (nn ? '' : ' disabled') + ' title="' + (C.saring === v ? 'Tampilkan semua' : 'Tampilkan yang ' + lab.toLowerCase()) + '"><span>' + lab + '</span><b class="num ' + c + '">' + nn + '</b></button>').join('') + '</div>' +
    '<span class="kv3-kopaksi">' + xTombol() + '<button class="btn" data-a="pilihFile">+ File lain</button><button class="btn" data-a="kvcBuang">Buang</button><button class="btn pri" data-a="kvcSimpan"' + (siap ? '' : ' disabled') + '>✓ Lengkapi ' + siap + '</button></span></div>' +
    '<div class="kv5-r2"><span class="kv-seg">' + segC('', 'Semua', M.length) + segC('siap', 'Siap', siap) + segC('perlu', 'Perlu perhatian', nPerlu, 'w') + segC('lengkap', 'Sudah lengkap', nLengkap) + (n['belum-trx'] ? segC('kat', 'Terisi di Kategorikan', n['belum-trx']) : '') + segC('lain', 'Dilewati/diabaikan', nAbai) + '</span>' +
    '<span class="sm t-muted">' + [C.abaikan.ewallet && C.abaikan.ewallet + ' pesanan Gojek dibayar GoPay tidak dibaca', nDua && nDua + ' pembayaran ada di Gojek dan GoPay, disatukan', C.abaikan.masuk && C.abaikan.masuk + ' baris uang masuk (refund) dilewati'].filter(Boolean).join(' · ') + '</span></div></section>';
  h += vGantung();
  // nomor kartu di riwayat GoPay → akun
  const KT = M.kartu || {}, kt = Object.keys(KT).sort((x, y) => !!KT[x].akun - !!KT[y].akun || KT[y].n - KT[x].n), belumK = kt.filter((k) => !KT[k].akun), akK = D.akun.filter((a) => a.jenis !== 'tampungan' && a.aktif !== false), DR = { peta: 'pilihan Anda', nama: 'dari nama akun', cocok: 'dari nominal yang cocok' };
  if (kt.length) h += '<details class="card pad kvc-peta kvc-ptk"' + (belumK.length || C.kartuBuka ? ' open' : '') + '><summary data-a="kvcKartuBuka"><b>' + (belumK.length ? belumK.length + ' kartu belum dikenali' : 'Kartu') + '</b> <span class="sm t-muted">' + kt.map((k) => 'xx-' + k + ' → ' + esc(KT[k].akun || '?')).join(' · ') + '</span></summary>' +
    '<div class="sm t-muted">Cukup dipilih sekali. Disimpan di sheet Akun (kolom Kartu), jadi berlaku di laptop dan HP.</div>' + kt.map((k) => '<div class="kvc-prow"><b>xx-' + k + '</b><span class="t-muted">' + KT[k].n + ' pembayaran' + (KT[k].dari ? ' · ' + DR[KT[k].dari] : '') + '</span><select data-i="kvcPeta" data-k="xx-' + k + '" aria-label="Akun kartu xx-' + k + '"' + (KT[k].akun ? '' : ' class="kvm-kosong"') + '><option value="">— pilih akun —</option>' + akK.map((a) => '<option value="' + esc(a.nama) + '"' + (a.nama === KT[k].akun ? ' selected' : '') + '>' + esc(a.nama) + '</option>').join('') + '<option value="abaikan"' + (KT[k].akun === 'abaikan' ? ' selected' : '') + '>abaikan</option></select></div>').join('') + '</details>';
  if ((n.pilih || 0) > 1) h += '<section class="card pad kvm-semua"><span><b>' + n.pilih + ' belum ada kategorinya</b> <span class="t-muted">isi satu per satu di tabel, atau sekaligus:</span></span><span class="kvm-pil">' + pemilih('kvcSemua', '*', 'Keluar', '', '', 'full', '', 'Satu kategori untuk ' + n.pilih + ' baris') + '</span></section>';
  // peta metode bayar yang belum dikenali (sekali per perangkat)
  const lab = {}; M.forEach((o) => { if (o.st === 'peta') lab[o.r.bayar] = (lab[o.r.bayar] || 0) + 1; });
  const ak = D.akun.filter((a) => a.jenis !== 'tampungan' && a.aktif !== false);
  if (Object.keys(lab).length) h += '<section class="card pad kvc-peta"><b>Metode bayar yang belum dikenali</b><div class="sm t-muted">Pilih akunnya sekali — disimpan terenkripsi di perangkat ini dan dipakai untuk file berikutnya. Pilih "abaikan" untuk kartu lama yang tidak punya koran.</div>' +
    Object.keys(lab).map((l) => '<div class="kvc-prow"><b>' + esc(l || '(kosong)') + '</b><span class="t-muted">' + lab[l] + ' pembayaran</span><select data-i="kvcPeta" data-k="' + esc(l) + '"><option value="">— pilih akun —</option>' + ak.map((a) => '<option value="' + esc(a.nama) + '">' + esc(a.nama) + '</option>').join('') + '<option value="abaikan">abaikan</option></select></div>').join('') + '</section>';
  // peta yang sudah tersimpan untuk metode di file ini — salah pilih bisa dibetulkan
  const ptk = {}; C.rows.forEach((r) => { if (!r.kartuGo && peta[r.bayar]) ptk[r.bayar] = (ptk[r.bayar] || 0) + 1; });
  if (Object.keys(ptk).length) h += '<details class="card pad kvc-peta kvc-ptk"' + (C.petaBuka ? ' open' : '') + '><summary data-a="kvcPetaBuka"><b>Peta metode bayar</b> <span class="sm t-muted">' + Object.keys(ptk).map((l) => esc((l || '(kosong)') + ' → ' + peta[l])).join(' · ') + ' · klik untuk mengubah</span></summary>' +
    Object.keys(ptk).map((l) => '<div class="kvc-prow"><b>' + esc(l || '(kosong)') + '</b><span class="t-muted">' + ptk[l] + ' pembayaran</span><select data-i="kvcPeta" data-k="' + esc(l) + '" aria-label="Akun untuk ' + esc(l) + '">' + [...new Set(ak.map((a) => a.nama).concat(peta[l] !== 'abaikan' ? [peta[l]] : []))].map((a) => '<option value="' + esc(a) + '"' + (a === peta[l] ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '<option value="abaikan"' + (peta[l] === 'abaikan' ? ' selected' : '') + '>abaikan</option></select></div>').join('') + '</details>';
  // tabel pasangan
  const nk = 7, rows = M.map((o, i) => ({ o, s: st[i] })).filter((x) => lolos(x.s));
  C.cek = C.cek || {}; const bisaCek = rows.filter((x) => x.o.st === 'cocok').map((x) => x.o.r.id); C.urut = bisaCek;
  Object.keys(C.cek).forEach((id) => { if (!bisaCek.includes(id)) delete C.cek[id]; });   // yang tidak tampil (saringan) tidak ikut
  const nCek = Object.keys(C.cek).length, semuaCek = bisaCek.length && nCek === bisaCek.length;
  if (nCek) { const jm = M.filter((o) => C.cek[o.r.id]).reduce((a, o) => a + o.r.sen, 0);
    h += '<section class="card pad kv-simpan kvt-massal kvc-massal"><span><b>' + nCek + ' dipilih</b> <span class="num kv4-min">−' + rp(jm) + '</span></span>' +
      '<span class="kvc-mpil">' + pemilih('kvcMassal', '*', 'Keluar', '', '', 'full', '', 'Kategori untuk ' + nCek + ' baris…') + '</span>' +
      '<button class="btn" data-a="kvcMAksi" data-v="">Lengkapi</button><button class="btn" data-a="kvcMAksi" data-v="lewati">Lewati</button><button class="btn" data-a="kvcCekBatal">Batal pilih</button></section>'; }
  const body = rows.map(({ o, s }) => {
    const r = o.r, T = KVC_ST[s] || ['!', s, 'merah'], U = o.st === 'cocok' ? KVC.ubah(D, o, C.pil[r.id]) : null, lw = C.aksi[r.id] === 'lewati';
    const tk = o.k && D.trx.find((t) => t.kvId === o.k.id);   // klik = buka transaksi baris koran itu
    const koran = o.k ? (tk ? '<button type="button" class="kvc-kor" data-a="tBuka" data-v="' + esc(tk.id) + '" title="Buka transaksi baris koran ini">' : '<span>') + '<b>' + esc(o.k.akun) + '</b> <span class="t-muted">· ' + esc(MZ.tglLabel(o.k.tgl).replace(/ \d{2}(\d{2})$/, ' $1')) + '</span><div class="sm t-muted ell" title="' + esc(o.k.cb) + '">' + esc(KV.rapi(o.k.cb)) + '</div>' + (tk ? '</button>' : '</span>') : '';
    const ubahL = U ? [U.subj && 'subjek', U.ket && 'keterangan', U.merch && 'merchant ' + U.merch].filter(Boolean) : [];
    const subjek = o.st === 'cocok' && !lw ? pemilih('kvcPilih', r.id, 'Keluar', C.pil[r.id] ? 'A:' + C.pil[r.id] : (o.t.angId && !o.dariPindah ? 'A:' + o.t.angId : ''), o.akun, 'full', '', o.dariPindah ? '— pilih kategori —' : 'subjek tetap') : o.t ? '<span class="t-muted ell">' + esc([o.t.subj, o.t.obj].filter(Boolean).join(' · ') || '—') + '</span>' : '';
    const aksi = o.st === 'cocok' ? '<span class="kv-seg kvc-aksi"><button class="' + (!lw ? 'on' : '') + '" data-a="kvcAksi" data-k="' + r.id + '" data-v="">Lengkapi</button><button class="' + (lw ? 'on' : '') + '" data-a="kvcAksi" data-k="' + r.id + '" data-v="lewati">Lewati</button></span>'
      : o.st === 'belum-trx' ? '<button class="btn" data-a="rvBuka" data-v="' + esc(o.k.doc) + '">Kategorikan ›</button>'
      : s === 'abai' ? '<button class="btn kvc-ab" data-a="kvcAbai" data-k="' + esc(r.id) + '" data-v="">Batal abaikan</button>'
      : ['tak', 'peta'].includes(o.st) ? '<span class="kvc-perlu">' + (o.st === 'tak' ? '<button class="btn" data-a="kvcCari" data-k="' + esc(r.id) + '" title="Cari baris koran ±' + ATURAN.HARI_CARI + ' hari; boleh pilih lebih dari satu">⌕ Cari di koran</button><button class="btn" data-a="kvcCatat" data-k="' + esc(r.id) + '" title="Belum ada di koran mana pun (mis. tunai atau kartu tanpa koran): catat sebagai transaksi manual">✎ Catat manual</button>' : '') + '<button class="btn kvc-ab" data-a="kvcAbai" data-k="' + esc(r.id) + '" data-v="1" title="Tidak perlu dilengkapi; diingat di perangkat ini">Abaikan</button></span>'
      : s === 'pilih' ? '<span class="kvc-perlu"><button class="btn kvc-ab" data-a="kvcAbai" data-k="' + esc(r.id) + '" data-v="1" title="Tidak perlu dilengkapi; diingat di perangkat ini">Abaikan</button></span>' : '';
    const lebar = !subjek && !aksi;   // tanpa pilihan: keterangannya memakai sisa lebar baris
    const cb = o.st === 'cocok' ? '<input type="checkbox" data-a="kvcCek" data-k="' + esc(r.id) + '"' + (C.cek[r.id] ? ' checked' : '') + ' aria-label="pilih baris ini" title="Shift+klik = pilih satu rentang">' : '';
    return '<tr class="kv3-r' + (lw || ['abaikan', 'abai', 'catat', 'lengkap', 'pecah', 'pindah', 'kunci'].includes(s) ? ' kvc-redup' : '') + (C.cek[r.id] ? ' kvc-dicek' : '') + '"><td class="kvc-cek">' + cb + '</td><td class="t-muted">' + esc(MZ.tglLabel(r.tgl).replace(/ \d{2}(\d{2})$/, ' $1')) + '</td>' +
      '<td class="kv-cb"><span title="' + esc(r.barang || r.ket) + '">' + badge('', r.sumber, KVC_SUMBER[r.sumber] || 'abu', '', '', 0) + (r.dua ? ' ' + badge('', 'GoPay', 'biru', '', '', 0) : '') + ' ' + esc(r.ket) + '</span><span class="sm t-muted">' + esc([r.merch, r.kartu ? (M.kartu[r.kartu].akun && M.kartu[r.kartu].akun !== 'abaikan' ? M.kartu[r.kartu].akun + ' · ' : '') + 'kartu xx-' + r.kartu + (r.coins ? ' + Coins' : '') : r.bayar].filter(Boolean).join(' · ')) + '</span></td>' +
      '<td class="r num kv4-min">−' + rp(r.sen) + '</td><td' + (lebar ? ' colspan="3"' : '') + '>' + badge(T[0] || IK.kunci, T[1], T[2], '', '', 0) + (o.why && !['cocok', 'lengkap'].includes(s) ? '<div class="sm t-muted kvc-why">' + esc(o.why) + '</div>' : '') + '<div class="kvc-kor">' + koran + (o.lemah && o.st === 'cocok' ? '<div class="sm t-warn">catatan bank tidak menyebut Gojek, cek</div>' : '') + (o.gabung ? '<div class="sm kvc-gab" title="Dibayar bersamaan dengan: ' + esc(o.gabung.sisa.join(' · ')) + '">⧉ ' + o.gabung.n + ' pesanan dibayar bersamaan</div>' + (o.gabung.terpecah || o.st !== 'cocok' ? '' : '<div class="sm t-muted">' + (new Set(o.gabung.ids.map((x) => C.pil[x] || o.t.angId)).size > 1 ? 'kategori beda → dipecah per pesanan' : 'kategori sama → satu transaksi') + '</div>') : '') + (o.ks ? '<div class="sm kvc-gab">⧉ dibayar dengan ' + o.ks.length + ' baris koran: ' + o.ks.map((k) => esc(tglPendek(k.tgl)) + ' ' + rp(k.debet)).join(' + ') + '</div>' : '') + (o.pilih && !o.ks && o.k && o.k.debet !== r.sen ? '<div class="sm kvc-alasan">' + esc(KVC.alasanBeda(r, o.k.debet - r.sen)) + '</div>' : '') + (o.pilih ? '<button class="kv4-link kvt-link" data-a="kvcKoran" data-k="' + r.id + '" data-v="">Lepas pilihan</button>' : '') + (o.calon || []).map((k) => '<button class="btn kvi-calon" data-a="kvcKoran" data-k="' + r.id + '" data-v="' + esc(k.id) + '"><b>Pakai ini?</b> ' + tglPendek(k.tgl) + ' · ' + esc(k.akun) + ' · ' + rp(k.debet) + '<small class="ell">' + esc(KV.rapi(k.cb)) + '</small>' + (k.alasan ? '<small class="kvc-alasan">' + esc(k.alasan) + '</small>' : '') + '</button>').join('') + '</div></td>' +
      (lebar ? '' : '<td>') + subjek + (o.st === 'cocok' && !lw && !o.dariPindah && !C.pil[r.id] && !KVC.termuat(o.t, r) ? '<div class="sm t-warn kvc-ubah" title="Subjek ini berasal dari transaksi yang sudah tersimpan; isi barangnya tidak dikenali.">? subjek dari koran — cek</div>' : U && U.subj && !lw && !o.dariPindah ? '<div class="sm t-muted kvc-ubah">sebelumnya ' + esc(o.t.subj || 'kosong') + '</div>' : '') + (U && !lw && s !== 'pilih' ? '<div class="sm ' + (ubahL.length ? 'kv4-plus' : 't-muted') + ' kvc-ubah">' + (ubahL.length ? '+ ' + esc(ubahL.join(', ')) : 'sudah lengkap') + '</div>' : '') + (o.dariPindah && !lw ? '<div class="sm t-warn kvc-ubah">⇄ pindah ke ' + esc(o.t.akunPindah) + ' → jadi pengeluaran' + (o.dobel ? '; catatan belanja yang sama di sana (' + tglPendek(o.dobel.tgl) + ') diganti' : '') + '</div>' : '') + (lebar ? '' : '</td><td class="r">' + aksi + '</td>') + '</tr>';
  }).join('');
  h += '<section class="card kv3-koran"><div class="tbsc"><table class="tb kv3-ktb kvc-tb"><colgroup><col class="kvc-c0"><col class="kvc-c1"><col class="kvc-c2"><col class="kvc-c3"><col><col class="kvc-c5"><col class="kvc-c6"></colgroup>' +
    '<thead><tr><th class="kvc-cek">' + (bisaCek.length ? '<input type="checkbox" data-a="kvcCekSemua"' + (semuaCek ? ' checked' : '') + ' aria-label="pilih semua yang tampil" title="Pilih semua baris yang tampil (ikut saringan)">' : '') + '</th><th>Tgl</th><th>Rincian</th><th class="r">Jumlah</th><th>Baris koran &amp; transaksi</th><th>Subjek</th><th class="r">Aksi</th></tr></thead><tbody>' + (body || '<tr><td colspan="' + nk + '" class="empty">Tidak ada baris yang cocok dengan saringan.</td></tr>') + '</tbody></table></div></section>';
  return h;
}

async function kvcSimpan() {
  const C = S.kvc, D = S.D, M = kvcM(), { R, n, nPindah, nDobel, nPecah, gagal } = KVC.rencana(D, M, C.pil, C.aksi);
  if (gagal.length) pesan('Dilewati: ' + gagal.slice(0, 3).join(' · '), true);
  if (!n) return gagal.length ? null : pesan('Tidak ada transaksi yang perlu dilengkapi.');
  // subjek baru dari pemilih (objek baru) ikut ditulis ke Anggaran bila dipakai
  const dipakai = new Set(R.ubah.filter((u) => u.kolom === 'Anggaran Id').map((u) => u.baru));
  D.ang.filter((a) => a._baru && dipakai.has(a.id)).forEach((a) => R.tambah.push({ sheet: 'Anggaran', alasan: 'subjek baru', values: { 'Anggaran Id': a.id, Pos: a.pos, Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj, Kelompok: a.kel } }));
  const nS = R.ubah.filter((u) => u.kolom === 'Anggaran Id').length, nK = R.ubah.filter((u) => u.kolom === 'Keterangan').length, nM = R.ubah.filter((u) => u.kolom === 'Merchant').length;
  if (!await tanya('Lengkapi ' + n + ' transaksi?', 'Subjek diganti: ' + nS + ' · Keterangan diisi: ' + nK + ' · Merchant diisi: ' + nM + (nPindah ? '\n' + nPindah + ' baris yang tercatat pindah menjadi pengeluaran' + (R.hapusBaris.length - nDobel ? '; ' + (R.hapusBaris.length - nDobel) + ' sisi lawannya dihapus.' : '.') + (nDobel ? '\n' + nDobel + ' belanja yang sudah dicatat manual di tampungan diganti, supaya tidak terhitung dua kali.' : '') : '') + (nPecah ? '\n' + nPecah + ' transaksi dipecah per pesanan (dibayar bersamaan, kategorinya beda).' : '') + '\nBaris koran dan saldonya tidak berubah.', 'Lengkapi')) return;
  if (await tulis(R, 'Pelengkap ' + n + ' transaksi', nPindah > 3)) { C.pil = {}; render(); }   // usulan dihitung ulang dari isi tersimpan
}

Object.assign(A, {
  kvcSaring(el) { S.kvc.saring = el.dataset.v; S.anim.data = true; },
  // pilih banyak baris: centang, Shift+klik = rentang (urutan yang tampil), centang di kepala = semua yang tampil
  kvcCek(el, ev) { const C = S.kvc, id = el.dataset.k, on = !C.cek[id], L = C.urut || [];
    if (ev && ev.shiftKey && C.cekAkhir && L.includes(C.cekAkhir)) { const [a, b] = [L.indexOf(C.cekAkhir), L.indexOf(id)].sort((x, y) => x - y); L.slice(a, b + 1).forEach((x) => { if (on) C.cek[x] = 1; else delete C.cek[x]; }); }
    else if (on) C.cek[id] = 1; else delete C.cek[id];
    C.cekAkhir = id; },
  kvcCekSemua() { const C = S.kvc, L = C.urut || []; if (L.length && L.every((x) => C.cek[x])) C.cek = {}; else L.forEach((x) => { C.cek[x] = 1; }); },
  kvcCekBatal() { S.kvc.cek = {}; },
  kvcMAksi(el) { const C = S.kvc; Object.keys(C.cek || {}).forEach((id) => A.kvcAksi({ dataset: { k: id, v: el.dataset.v } })); },
  kvcAksi(el) { const id = el.dataset.k, o = kvcM().find((x) => x.r.id === id), ids = o && o.gabung && !o.gabung.terpecah ? o.gabung.ids : [id]; ids.forEach((x) => { if (el.dataset.v) S.kvc.aksi[x] = el.dataset.v; else delete S.kvc.aksi[x]; }); },
  kvcKoran(el) { const C = S.kvc, id = el.dataset.k; C.kor = C.kor || {}; if (el.dataset.v) C.kor[id] = el.dataset.v; else { const L = Object.keys(C.kor).filter((x) => !KVC.lepasPilih(C.kor, id)[x]); C.kor = KVC.lepasPilih(C.kor, id); L.forEach((x) => { delete C.pil[x]; }); } },
  kvcSimpan() { return kvcSimpan(); },
  kvcKartuBuka() { S.kvc.kartuBuka = !S.kvc.kartuBuka; },
  kvcPetaBuka() { S.kvc.petaBuka = !S.kvc.petaBuka; },
  async kvcBuang() { if (await tanya('Buang pelengkap?', 'Daftar pembayaran dari file pelengkap dikosongkan. Transaksi yang sudah dilengkapi tidak berubah.', 'Buang', true)) { S.kvc = null; buangAngBaru(); ke('impor'); } }
});
/* pilihan subjek dari pemilih bertahap */
function kvcPilih(n, v) { if (S.kvc && v && v.startsWith('A:')) S.kvc.pil[n] = v.slice(2); }
async function kvcPeta(el) {
  const l = el.dataset.k, v = el.value; if (!v) return;
  const d4 = (/^xx-(\d{4})$/.exec(l) || [])[1];
  if (d4 && v !== 'abaikan') {   // kartu → kolom Kartu di sheet Akun (sama di semua perangkat)
    const D = S.D, R = { ubah: [], tambah: [], hapusBaris: [] }, tulisK = (a, L) => R.ubah.push({ sheet: 'Akun', row: a._r, kolom: 'Kartu', lama: (a.kartu || []).join(', '), baru: L.join(', '), alasan: 'kartu xx-' + d4 });
    D.akun.forEach((a) => { const L = a.kartu || []; if (a.nama === v && !L.includes(d4)) tulisK(a, L.concat([d4])); else if (a.nama !== v && L.includes(d4)) tulisK(a, L.filter((x) => x !== d4)); });
    const p = Object.assign({}, petaBayar()); delete p[l]; S.cfg = Object.assign({}, S.cfg, { petaBayar: p }); await SEC.simpanCfg(S.cfg);
    if (R.ubah.length && await tulis(R, 'Kartu xx-' + d4 + ' → ' + v)) pesan('Kartu xx-' + d4 + ' → ' + v + ' · disimpan di sheet Akun (kolom Kartu).'); return;
  }
  S.cfg = Object.assign({}, S.cfg, { petaBayar: Object.assign({}, petaBayar(), { [l]: v }) }); await SEC.simpanCfg(S.cfg);
  pesan('"' + l + '" → ' + v + ' · disimpan di perangkat ini (terenkripsi).');
}
/* dari unggah(): file pelengkap masuk ke sesi Konversi-C. Mengembalikan jumlah pembayaran baru, atau -1 bila bukan pelengkap. */
function kvcTerima(d, nama) {
  if (d.rincian === 'gojek') return KVC.tambah(kvcSesi(), KVC.dariGojek(d, nama), nama);
  const m = d.map; if (d.tabel && m && m.saldo == null && m.tgl != null && m.jumlah != null && (m.bayar != null || m.merch != null)) return KVC.tambah(kvcSesi(), KVC.dariTabel(IMPB.dariTabel(d.tabel, m, nama, d.jenis), nama), nama);
  return -1;
}

/* ===== Perlu perhatian: Cari di koran (±7 hari, pilih lebih dari satu) · Catat manual · Abaikan ===== */
function kvcCariBuka(id) { const o = kvcM().find((x) => x.r.id === id); if (!o) return; S.kvc.cari = { id, P: { [id]: 1 }, K: {}, akun: !o.r.kartuGo && o.akun && S.D.koranAkun[o.akun] ? o.akun : '', teks: '' };
  // baris koran yang sudah dipilih untuk pesanan ini ikut tercentang
  const v = (S.kvc.kor || {})[id]; (Array.isArray(v) ? v : v ? [v] : []).forEach((k) => { S.kvc.cari.K[k] = 1; }); if (v && !Array.isArray(v)) Object.keys(S.kvc.kor).forEach((x) => { if (S.kvc.kor[x] === v) S.kvc.cari.P[x] = 1; }); }
function vLaciCari() {
  const C = S.kvc, X = C.cari, D = S.D, M = kvcM(), F = KVC.cari(D, M, X.id, { akun: X.akun, teks: X.teks, urut: X.urut, semua: X.semua }), r = F.r; if (!r) { C.cari = null; return ''; }
  const semuaR = [r].concat(F.P), P = semuaR.filter((x) => X.P[x.id]), K = Object.keys(X.K).map((id) => D.konvBy[id]).filter(Boolean), cek = KVC.cekPilih(P, K), hp = diHP2();
  const sp = P.reduce((a, x) => a + x.sen, 0), sk = K.reduce((a, k) => a + k.debet, 0), akunK = F.akunL;
  const bedaT = (b) => (b === 0 ? '<span class="kv4-plus">sama</span>' : '<span class="t-muted">' + (b > 0 ? '+' : '−') + rp(Math.abs(b)) + '</span>');
  const thU = (k, lab, c) => { const u = X.urut || 'cocok', on = u.startsWith(k); return '<th class="' + (c || '') + (on ? ' kvt-on' : '') + '"><button class="kvt-th" data-a="kvcCariUrut" data-v="' + k + '">' + lab + ' <i>' + (on ? (/-$/.test(u) ? '↓' : '↑') : '↕') + '</i></button></th>'; };
  const barisK = F.K.map((x) => { const k = x.k, on = !!X.K[k.id], o = x.oleh.filter((z) => !X.P[z.id]);
    return '<tr class="' + (on ? 'kvc-dicek' : '') + (x.kunci ? ' kv2-mati' : '') + '"><td><input type="checkbox" data-i="kvcCariK" data-n="' + esc(k.id) + '"' + (on ? ' checked' : '') + (x.kunci ? ' disabled' : '') + ' aria-label="Pilih baris koran ' + esc(tglPendek(k.tgl)) + ' ' + rp(k.debet) + '"></td><td class="t-muted">' + tglPendek(k.tgl) + '</td><td class="ell">' + logoAkun(k.akun, 16) + ' ' + esc(k.akun) + '</td><td class="kv-cb"><span class="ell" title="' + esc(k.cb) + '">' + esc(KV.rapi(k.cb)) + '</span>' + (x.alasan && ((x.beda < 0 && -x.beda <= r.sen * 0.5) || (x.beda > 0 && x.beda <= 5000000)) ? '<span class="sm kvc-alasan">' + esc(x.alasan) + '</span>' : '') + (o.length ? '<span class="sm t-warn">dipakai: ' + esc(o.map((z) => z.ket).join(' · ')) + ' — pesanan itu dicari ulang</span>' : '') + (x.kunci ? '<span class="sm t-muted">bulan dikunci</span>' : '') + '</td><td class="r num kv4-min">−' + rp(k.debet) + '</td><td class="r sm">' + bedaT(x.beda) + '</td></tr>'; }).join('');
  const barisP = semuaR.map((x) => { const on = !!X.P[x.id], utama = x.id === r.id;
    return '<tr class="' + (on ? 'kvc-dicek' : '') + '"><td><input type="checkbox" data-i="kvcCariP" data-n="' + esc(x.id) + '"' + (on ? ' checked' : '') + (utama ? ' disabled' : '') + ' aria-label="Pilih pesanan ' + esc(x.ket) + '"></td><td class="t-muted">' + tglPendek(x.tgl) + '</td><td class="kv-cb"><span>' + badge('', x.sumber, KVC_SUMBER[x.sumber] || 'abu', '', '', 0) + ' ' + esc(x.ket) + (utama ? ' <small class="t-muted">· pesanan ini</small>' : '') + '</span><span class="sm t-muted">' + esc([x.merch, x.bayar].filter(Boolean).join(' · ')) + '</span></td><td class="r num kv4-min">−' + rp(x.sen) + '</td></tr>'; }).join('');
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="kvcCariTutup"></div><aside class="drawer kv-laci kvt-laci kvl-lebar kvc-laci' + S.drAnim + '" role="dialog" aria-label="Cari di koran"><div class="dr-h">' + (hp ? '<button class="ib" data-a="kvcCariTutup" aria-label="Kembali">‹</button>' : '<span class="ico l kvl-ik">⌕</span>') + '<div style="flex:1;min-width:0"><b class="kv-judul ell" style="display:block">Cari di koran · ' + esc(r.ket) + '</b><div class="t-muted ell">' + esc(MZ.tglLabel(r.tgl)) + ' · ' + rp(r.sen) + ' · ' + esc([r.merch, r.bayar].filter(Boolean).join(' · ')) + '</div></div>' + (hp ? '' : '<button class="ib" data-a="kvcCariTutup" aria-label="Tutup">✕</button>') + '</div>' +
    '<div class="dr-s kv4-fs"><div class="sm t-muted kvc-cinfo">' + (F.akun ? 'Dibayar dari <b>' + esc(F.akun) + '</b>: barisnya ditaruh paling atas. ' : '') + 'Baris keluar di koran kartu, bank, dan e-wallet ±' + ATURAN.HARI_CARI + ' hari dari tanggal pesanan, nominal paling dekat di atas. Boleh pilih lebih dari satu: <b>beberapa baris koran</b> untuk pesanan ini (dibayar terpisah), atau <b>beberapa pesanan</b> untuk satu baris koran (dibayar bersamaan). Jumlahnya harus pas, kecuali satu pesanan dengan satu baris (mis. sebagian dibayar Coins).</div>' +
    '<div class="kvc-cbar"><select data-i="kvcCariAkun" aria-label="Akun"><option value="">Semua akun</option>' + akunK.map((a) => '<option value="' + esc(a) + '"' + (X.akun === a ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select><label class="kv-cari">' + SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 15) + '<input type="text" data-i="kvcCariTeks" value="' + esc(X.teks) + '" placeholder="catatan bank atau nominal" autocomplete="off" aria-label="Cari catatan bank"></label></div>' +
    '<h3 class="kvc-ch">Baris koran <small class="t-muted">· ' + F.K.length + (F.K.length >= 60 ? '+ (persempit dengan akun / cari)' : '') + '</small>' + (F.nTerkait && F.nTerkait < F.nSemua ? '<span class="kv-seg kvc-tkt"><button class="' + (X.semua ? '' : 'on') + '" data-a="kvcCariSemua" data-v="">Terkait ' + F.nTerkait + '</button><button class="' + (X.semua ? 'on' : '') + '" data-a="kvcCariSemua" data-v="1">Semua ±' + ATURAN.HARI_CARI + ' hari ' + F.nSemua + '</button></span>' : '') + '</h3><div class="tbsc"><table class="tb kvc-ctb"><colgroup><col style="width:30px"><col style="width:76px"><col style="width:20%"><col><col style="width:112px"><col style="width:112px"></colgroup><thead><tr><th></th>' + thU('tgl', 'Tgl') + '<th>Akun</th><th>Catatan bank</th>' + thU('jml', 'Jumlah', 'r') + thU('beda', 'Beda', 'r') + '</tr></thead><tbody>' + (barisK || '<tr><td colspan="6" class="empty">Tidak ada baris keluar ±' + ATURAN.HARI_CARI + ' hari' + (X.akun || X.teks ? ' yang cocok dengan saringan' : '') + '.</td></tr>') + '</tbody></table></div>' +
    '<h3 class="kvc-ch">Pesanan <small class="t-muted">· pesanan ini + yang belum ketemu ±' + ATURAN.HARI_CARI + ' hari, untuk pembayaran bersamaan</small></h3><div class="tbsc"><table class="tb kvc-ctb"><colgroup><col style="width:30px"><col style="width:76px"><col><col style="width:104px"></colgroup><tbody>' + barisP + '</tbody></table></div></div>' +
    '<div class="catft"><span class="sm kvc-csum" style="margin-right:auto">' + P.length + ' pesanan ' + rp(sp) + ' · ' + K.length + ' baris koran ' + rp(sk) + ' · ' + (cek.ok ? (cek.beda ? '<span class="t-warn">' + esc(KVC.alasanBeda(r, cek.beda)) + '</span>' : '<span class="kv4-plus">pas</span>') : '<span class="t-muted">' + esc(cek.why) + '</span>') + '</span><button class="btn" data-a="kvcCariTutup">Batal</button><button class="btn pri" data-a="kvcCariPakai"' + (cek.ok ? '' : ' disabled') + '>Pakai</button></div></aside>';
}
function inputC(el, ketik) {
  const X = S.kvc && S.kvc.cari, k = el.dataset.i; if (!X || !/^kvcCari/.test(k)) return false;
  if (k === 'kvcCariTeks') { if (ketik) { X.teks = el.value; cariNanti(); } return true; }
  if (ketik) return true;
  if (k === 'kvcCariAkun') X.akun = el.value; else if (k === 'kvcCariK') { if (el.checked) X.K[el.dataset.n] = 1; else delete X.K[el.dataset.n]; } else if (k === 'kvcCariP') { if (el.checked) X.P[el.dataset.n] = 1; else delete X.P[el.dataset.n]; }
  gambarNanti(); return true;
}
KOTAK_CARI.add('kvcCariTeks');
Object.assign(A, {
  kvcCari(el) { kvcCariBuka(el.dataset.k); },
  kvcCariTutup() { S.kvc.cari = null; },
  kvcCariUrut(el) { const X = S.kvc.cari, k = el.dataset.v, u = X.urut || 'cocok'; X.urut = u.startsWith(k) ? (/-$/.test(u) ? 'cocok' : k + '-') : k + '+'; },
  kvcCariSemua(el) { S.kvc.cari.semua = !!el.dataset.v; },
  kvcCariPakai() { const C = S.kvc, X = C.cari, D = S.D, M = kvcM(), F = KVC.cari(D, M, X.id), semua = [F.r].concat(F.P), P = semua.filter((x) => X.P[x.id]), K = Object.keys(X.K).map((id) => D.konvBy[id]).filter(Boolean), c = KVC.cekPilih(P, K);
    if (!c.ok) return pesan(c.why, true);
    C.kor = KVC.terapPilih(C.kor, P, K); P.forEach((x) => { delete C.pil[x.id]; delete C.aksi[x.id]; }); C.cari = null;
    pesan(P.length > 1 ? P.length + ' pesanan dibayar bersamaan dengan satu baris koran.' : K.length > 1 ? 'Pesanan ini dibayar dengan ' + K.length + ' baris koran.' : 'Baris koran dipilih.'); },
  kvcCatat(el) { const o = kvcM().find((x) => x.r.id === el.dataset.k); if (!o) return; const r = o.r, D = S.D;
    cMulai({ pos: 'Keluar', tgl: r.tgl, jml: r.sen, merch: KVC.label(r.merch) || '', ket: KVC.ketBaru(r), angId: KVC.tebak(D, r) || '' });
    if (o.akun && D.akunBy[o.akun]) S.catat.akun = o.akun;
    pesan('Pilih akunnya (mis. tunai, atau kartu yang belum punya koran). Sesudah disimpan, baris ini berstatus "Dicatat manual".'); },
  async kvcAbai(el) { const o = kvcM().find((x) => x.r.id === el.dataset.k); if (!o) return; const a = Object.assign({}, kvcAbai()); if (el.dataset.v) a[o.r.k] = 1; else delete a[o.r.k];
    S.cfg = Object.assign({}, S.cfg, { kvcAbai: a }); await SEC.simpanCfg(S.cfg).catch(() => {}); if (el.dataset.v) pesan('Diabaikan · diingat di perangkat ini (bisa ditanyakan lagi di Pengaturan).'); },
});
