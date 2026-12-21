/* ===== Pengaturan (uji): cadangan & pemulihan · perangkat · ingatan perangkat · spreadsheet ===== */
IK3.gir = SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>');
const waktuCad = (k) => { const d = new Date(+String(k).slice(4)); return isNaN(d) ? k : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }); };
async function muatCad() {
  try { const ks = (await SEC.daftar()).filter((k) => String(k).startsWith('cad:')).sort().reverse(), L = [];
    for (const k of ks) { const c = await SEC.ambil(k); if (c) L.push({ k, label: c.label || '', n: KVO.ringkas(c.raw) }); }
    S.cadL = L; } catch (e) { S.cadL = []; pesan('Daftar cadangan tidak bisa dibaca: ' + e.message, true); }
  render();
}
function vAtur() {
  const hp = diHP2(), seg = (a, pil, now) => '<span class="kv-seg kvo-seg">' + pil.map(([v, l]) => '<button data-a="' + a + '" data-v="' + v + '"' + (String(now) === String(v) ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + l + '</button>').join('') + '</span>';
  const baris = (lab, isi, cat) => '<div class="kvo-br"><div class="kvo-lab">' + lab + (cat ? '<small>' + cat + '</small>' : '') + '</div><div class="kvo-isi">' + isi + '</div></div>';
  return vAturIsi(hp, seg);
}
function vAturIsi(hp, seg) {
  const baris = (lab, isi, cat) => '<div class="kvo-br"><div class="kvo-lab">' + lab + (cat ? '<small>' + cat + '</small>' : '') + '</div><div class="kvo-isi">' + isi + '</div></div>';
  const kartu = (judul, sub, isi) => '<section class="card kvo-kartu"><div class="kvo-kep"><b>' + judul + '</b>' + (sub ? '<span class="t-muted sm">' + sub + '</span>' : '') + '</div>' + isi + '</section>';
  const cfg = S.cfg || {}, mode = lsAmbil('mzu.mode', 'gelap'), n = (o) => (o.Transaksi != null ? o.Transaksi + ' transaksi · ' : '') + (o.Konversi != null ? o.Konversi + ' baris koran' : '');
  // 1. cadangan
  const L = S.cadL;
  const cad = L == null ? '<div class="pad t-muted">Memuat…</div>' : !L.length ? '<div class="pad t-muted">Belum ada cadangan di perangkat ini. Cadangan dibuat otomatis sebelum perubahan (paling sering 10 menit sekali, dan selalu sebelum perubahan besar).</div>' :
    '<div class="kvo-cad">' + (S.cadSemua ? L : L.slice(0, 3)).map((c, i) => '<div class="kvo-cr"><div class="kvo-cw"><b>' + esc(waktuCad(c.k)) + (i === 0 ? ' <span class="pill p-biru">terbaru</span>' : '') + '</b><small class="ell">' + esc(c.label.replace(/^sebelum /, 'sebelum: ')) + '</small><small class="t-muted">' + esc(n(c.n)) + '</small></div>' +
      '<div class="kvo-ca"><button class="btn" data-a="cadPulih" data-v="' + esc(c.k) + '"' + (ANTRI.L.length ? ' disabled title="Tunggu perubahan terkirim dulu"' : '') + '>Pulihkan…</button>' + (hp ? '' : '<button class="btn" data-a="cadUnduh" data-v="' + esc(c.k) + '">Unduh</button>') + '</div></div>').join('') + '</div>';
  const sek = {}; let h = '';
  sek.cad = kartu('Cadangan & pemulihan', 'Salinan spreadsheet UJI yang disimpan terenkripsi di perangkat ini · ' + (L && L.length > 3 && !S.cadSemua ? '3 terbaru dari ' + L.length : '10 terakhir'),
    '<p class="kvo-p t-muted">Tiap cadangan = keadaan <b>sebelum</b> perubahan yang tertulis di bawahnya. Memulihkan mengembalikan semua sheet ke keadaan itu (baris dicocokkan lewat Id), dengan pratinjau dulu. Keadaan sekarang dicadangkan lebih dulu, jadi pemulihan juga bisa dibatalkan.</p>' +
    cad + (L && L.length > 3 ? '<button class="kv4-link kvo-semua" data-a="cadSemua">' + (S.cadSemua ? 'Tampilkan 3 terbaru' : 'Semua cadangan (' + L.length + ')') + '</button>' : '') + '<div class="kvo-kaki"><button class="btn" data-a="cadBuat"' + (S.raw ? '' : ' disabled') + '>Buat cadangan sekarang</button>' + (ANTRI.L.length ? '<span class="t-muted sm">' + ANTRI.L.length + ' perubahan belum terkirim — pemulihan menunggu sampai terkirim.</span>' : '') + '</div>');
  // 2. perangkat
  sek.perangkat = kartu('Perangkat ini', 'Berlaku di perangkat ini saja',
    baris('Kunci otomatis', seg('aturKunci', [[5, '5 menit'], [10, '10 menit'], [30, '30 menit']], cfg.kunciMenit || 10), 'setelah tidak dipakai') +
    baris('Nominal saat dibuka', seg('aturSamar', [['1', 'Disamarkan'], ['0', 'Terlihat']], cfg.samar === false ? '0' : '1'), 'tombol mata di header tetap bisa dipakai') +
    baris('Tema', seg('aturTema', [['gelap', 'Gelap'], ['terang', 'Terang'], ['sistem', 'Ikuti sistem']], mode)) +
    baris('Nama pemilik rekening', '<span class="kvo-in"><input type="text" data-i="pemilik" value="' + esc((cfg.pemilik || []).join(', ')) + '" placeholder="nama seperti di catatan bank" autocomplete="off"><button class="btn" data-a="pemilikSimpan">Simpan</button></span>', 'transfer atas nama sendiri = pindah · terenkripsi, tidak di spreadsheet'));
  // 3. ingatan perangkat
  const peta = Object.entries(cfg.peta || {}), bayar = Object.entries(cfg.petaBayar || {}), abai = Object.keys(cfg.abaiGeser || {}).length;
  const daftar = (L, a, lab) => !L.length ? '<span class="t-muted">—</span>' : '<span class="kvo-chips">' + L.map(([k, v]) => '<span class="kvo-chip">' + esc(lab(k)) + ' → <b>' + esc(v) + '</b><button class="ib" data-a="' + a + '" data-v="' + esc(k) + '" aria-label="Lupakan ' + esc(lab(k)) + '" title="Lupakan">×</button></span>').join('') + '</span>';
  sek.ingat = kartu('Yang diingat perangkat ini', 'Pilihan Anda sebelumnya, supaya tidak ditanya lagi',
    baris('File koran → akun', daftar(peta, 'aturPetaHapus', (k) => 'nomor …' + String(k).slice(-4)), 'dipakai saat impor bila nomor rekening di file tidak cocok dengan nama akun') +
    baris('Metode bayar → akun', daftar(bayar, 'aturBayarHapus', (k) => k), 'pelengkap Gojek & Shopee') +
    baris('Pelengkap diabaikan', Object.keys(cfg.kvcAbai || {}).length ? '<span>' + Object.keys(cfg.kvcAbai).length + ' pesanan <button class="btn" data-a="aturKvcAbaiHapus" style="margin-left:8px">Tanyakan lagi</button></span>' : '<span class="t-muted">—</span>', 'pesanan Gojek/Shopee yang tidak perlu dilengkapi') +
    baris('Tagihan "memang dua kali"', abai ? '<span>' + abai + ' jawaban <button class="btn" data-a="aturAbaiHapus" style="margin-left:8px">Tanyakan lagi</button></span>' : '<span class="t-muted">—</span>'));
  // 4. spreadsheet & versi
  sek.versi = kartu('Spreadsheet & versi', '',
    baris('Spreadsheet UJI', '<span>' + esc((S.meta && S.meta.title) || '—') + (S.cfg && S.cfg.ssId ? ' <a class="kvo-link" href="https://docs.google.com/spreadsheets/d/' + encodeURIComponent(S.cfg.ssId) + '" target="_blank" rel="noopener">Buka ↗</a>' : '') + '</span>') +
    baris('Akun Google', esc(cfg.email || '—'), 'akun lain ditolak') +
    baris('Terakhir dibaca', '<span>' + esc(S.waktu ? new Date(S.waktu).toLocaleString('id-ID') : '—') + ' <button class="btn" data-a="sinkron" style="margin-left:8px">Sinkron</button></span>') +
    baris('Versi', '<code>' + esc(BUILD.replace(/^MZ[A-Z]*:/, '')) + '</code>') +
    baris('Versi lama (v8.6)', '<a class="kvo-link" href="../app/v86/index.html" target="_blank" rel="noopener">Buka v8.6 ↗</a>', 'spreadsheet asli & kata sandi lama; hanya untuk melihat'));
  sek.merch = vAturMerch(); sek.gambar = vAturGambar(); sek.periksa = vAturPeriksa();
  // menu samping (laptop/iPad) · baris pilihan (HP)
  const tab = S.aturTab && sek[S.aturTab] ? S.aturTab : 'cad', nPr = KVO.periksa(S.D || { trx: [], merch: [], angBy: {}, akunBy: {}, koranAkun: {} }).length;
  const MENU = [['cad', 'Cadangan & pemulihan'], ['perangkat', 'Perangkat ini'], ['ingat', 'Yang diingat'], ['merch', 'Merchant & aturan'], ['gambar', 'Foto & logo'], ['periksa', 'Periksa data' + (nPr ? ' <i class="kvm-n kvm-w">' + nPr + '</i>' : '')], ['versi', 'Spreadsheet & versi']];
  return '<div class="kvo kvo-2"><nav class="kvo-nav' + (hp ? ' kvo-navh' : '') + '" aria-label="Bagian Pengaturan">' + MENU.map(([k, l]) => '<button class="' + (tab === k ? 'on' : '') + '" data-a="aturTab" data-v="' + k + '"' + (tab === k ? ' aria-current="page"' : '') + '>' + l + '</button>').join('') + '</nav><div class="kvo-isi2">' + sek[tab] + '</div></div>';
}
Object.assign(A, {
  async cadBuat() { if (await cadangan('dibuat manual', S.raw)) { pesan('Cadangan dibuat.'); muatCad(); } else pesan('Cadangan gagal dibuat.', true); },
  async cadUnduh(el) { const c = await SEC.ambil(el.dataset.v); if (!c) return pesan('Cadangan tidak ditemukan.', true); const b = new Blob([JSON.stringify(c)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'maalmizaniy-uji-cadangan-' + el.dataset.v.slice(4) + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); },
  async cadPulih(el) {
    if (ANTRI.L.length) return pesan('Masih ada ' + ANTRI.L.length + ' perubahan yang belum terkirim. Tunggu terkirim dulu.', true);
    const c = await SEC.ambil(el.dataset.v); if (!c || !c.raw) return pesan('Cadangan tidak ditemukan.', true);
    const P = KVO.rencanaPulih(S.raw, c.raw); if (P.kosong) return pesan('Isi cadangan ini sama dengan keadaan sekarang.');
    const baris = Object.entries(P.info).map(([n, o]) => '· ' + n + ': ' + [o.ubah ? o.ubah + ' baris diubah' : '', o.tambah ? o.tambah + ' baris dikembalikan' : '', o.hapus ? o.hapus + ' baris dihapus' : '', o.tanpaId ? o.tanpaId + ' baris tanpa Id dibiarkan' : ''].filter(Boolean).join(', '));
    if (!await tanya('Pulihkan cadangan ' + waktuCad(el.dataset.v) + '?', 'Spreadsheet UJI dikembalikan ke keadaan ' + (c.label ? '"' + c.label + '"' : 'saat itu') + ':\n' + baris.join('\n') + '\n\nSemua perubahan sesudah waktu itu (termasuk dari perangkat lain) hilang. Keadaan sekarang dicadangkan dulu, jadi langkah ini bisa dibatalkan dengan memulihkan cadangan "sebelum Pulihkan…".', 'Pulihkan', true)) return;
    if (await tulis(P.R, 'Pulihkan ' + waktuCad(el.dataset.v), true)) muatCad();
  },
  async aturKunci(el) { S.cfg = Object.assign({}, S.cfg, { kunciMenit: +el.dataset.v }); await SEC.simpanCfg(S.cfg); mulaiTimer(); pesan('Kunci otomatis ' + el.dataset.v + ' menit.'); },
  async aturSamar(el) { S.cfg = Object.assign({}, S.cfg, { samar: el.dataset.v === '1' }); await SEC.simpanCfg(S.cfg); },
  aturTema(el) { try { localStorage.setItem('mzu.mode', el.dataset.v); } catch (e) {} terapkanTema(); },
  async aturPetaHapus(el) { const p = Object.assign({}, S.cfg.peta); delete p[el.dataset.v]; S.cfg = Object.assign({}, S.cfg, { peta: p }); await SEC.simpanCfg(S.cfg); },
  async aturBayarHapus(el) { const p = Object.assign({}, S.cfg.petaBayar); delete p[el.dataset.v]; S.cfg = Object.assign({}, S.cfg, { petaBayar: p }); await SEC.simpanCfg(S.cfg); },
  async aturKvcAbaiHapus() { S.cfg = Object.assign({}, S.cfg, { kvcAbai: {} }); await SEC.simpanCfg(S.cfg); pesan('Pesanan yang diabaikan akan tampil lagi di Pelengkap.'); },
  async aturAbaiHapus() { S.cfg = Object.assign({}, S.cfg, { abaiGeser: {} }); await SEC.simpanCfg(S.cfg); pesan('Tagihan dua kali akan ditanyakan lagi.'); }
});

/* ---------- Merchant & aturan ---------- */
const iniM = (n) => '<span class="kvo-ini">' + esc(String(n || '?').trim().charAt(0).toUpperCase()) + '</span>';
const kartuO = (judul, sub, isi) => '<section class="card kvo-kartu"><div class="kvo-kep"><b>' + judul + '</b>' + (sub ? '<span class="t-muted sm">' + sub + '</span>' : '') + '</div>' + isi + '</section>';
function vAturMerch() {
  const D = S.D; if (!D) return kartuO('Merchant & aturan', '', '<div class="pad t-muted">Memuat…</div>');
  const q = MZ.norm(S.aturMq || ''), n = {}; D.trx.forEach((t) => { if (t.merchId) n[t.merchId] = (n[t.merchId] || 0) + 1; });
  const L = D.merch.filter((m) => !q || MZ.norm(m.nama + ' ' + m.kk + ' ' + KVA.nama(D.angBy[m.angId])).indexOf(q) >= 0 || (S.aturMf && S.aturMf.includes(m.id))).sort((a, b) => a.nama.localeCompare(b.nama, 'id')), E = S.aturME;
  const opsi = (v) => '<option value="">— tanpa kategori —</option>' + D.ang.filter((a) => !MZ.isPindahKat(a.kat)).sort((a, b) => (a.pos + a.kat + a.subj + a.obj).localeCompare(b.pos + b.kat + b.subj + b.obj, 'id')).map((a) => '<option value="' + esc(a.id) + '"' + (a.id === v ? ' selected' : '') + '>' + esc((a.pos === 'Masuk' ? '↓ ' : '') + a.kat + ' › ' + KVA.nama(a)) + '</option>').join('');
  const brs = L.slice(0, S.aturMsemua ? 5000 : 200).map((m) => { const a = D.angBy[m.angId], ed = E && E.id === m.id;
    if (ed) return '<tr class="kvo-med"><td>' + tblLogo(E.nama || m.nama, iniM(E.nama || m.nama), 28) + '</td><td><input type="text" data-i="aturM" data-n="nama" value="' + esc(E.nama) + '" aria-label="Nama merchant"></td><td><input type="text" data-i="aturM" data-n="kk" value="' + esc(E.kk) + '" placeholder="kata kunci catatan bank" aria-label="Kata kunci"></td><td><select data-i="aturM" data-n="angId" aria-label="Kategori">' + opsi(E.angId) + '</select>' + (E.nama !== m.nama && KVO.pakaiMerch(D, m).length ? '<label class="kv-cek sm"><input type="checkbox" data-i="aturM" data-n="trx"' + (E.trx ? ' checked' : '') + '> ganti juga di ' + KVO.pakaiMerch(D, m).length + ' transaksi</label>' : '') + '</td><td class="r num">' + (n[m.id] || 0) + '</td><td class="r"><span class="kvo-ma"><button class="btn kvt-bahaya" data-a="aturMHapus">Hapus</button><button class="btn" data-a="aturMBatal">Batal</button><button class="btn pri" data-a="aturMSimpan">Simpan</button></span></td></tr>';
    return '<tr class="click kvt-r" data-a="aturMUbah" data-v="' + esc(m.id || m._r) + '"><td>' + tblLogo(m.nama, iniM(m.nama), 28) + '</td><td><b class="ell">' + esc(m.nama) + '</b></td><td class="t-muted ell">' + esc(m.kk || '—') + '</td><td class="ell">' + (a ? esc(a.kat + ' › ' + KVA.nama(a)) : m.angId ? '<span class="t-err">kategori hilang</span>' : '<span class="t-faint">—</span>') + '</td><td class="r num">' + (n[m.id] || 0) + '</td><td class="r"><span class="t-faint sm">Ubah ›</span></td></tr>'; }).join('');
  return kartuO('Merchant & aturan', D.merch.length + ' merchant · kata kunci catatan bank → merchant & kategori saat Kategorikan',
    '<div class="kvo-mbar"><label class="kv-cari">' + SVG('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 15) + '<input type="text" data-i="aturMq" value="' + esc(S.aturMq || '') + '" placeholder="cari merchant, kata kunci, kategori" autocomplete="off" aria-label="Cari merchant"></label><span class="t-muted sm">Klik logo untuk mengganti. Logo mengikuti nama merchant.</span></div>' +
    '<div class="tbsc"><table class="tb kvo-mtb"><colgroup><col style="width:44px"><col style="width:22%"><col style="width:22%"><col><col style="width:70px"><col style="width:220px"></colgroup><thead><tr><th></th><th>Merchant</th><th>Kata kunci</th><th>Kategori</th><th class="r">Transaksi</th><th></th></tr></thead><tbody>' + (brs || '<tr><td colspan="6" class="empty">Tidak ada merchant' + (q ? ' yang cocok' : '') + '.</td></tr>') + '</tbody></table></div>' + (L.length > 200 && !S.aturMsemua ? '<button class="kv4-link kvo-semua" data-a="aturMsemua">Tampilkan semua ' + L.length + '</button>' : ''));
}
/* ---------- Foto & logo ---------- */
function vAturGambar() {
  const D = S.D; if (!D) return '';
  const ak = D.akun.filter((a) => a.aktif !== false), P = petaGB(), nU = Object.values(P.uji).filter((x) => !x.hapus).length, nA = Object.keys(P.app).length;
  const mT = [...new Set(D.trx.filter((t) => t.merch && !t.pindah).map((t) => t.merch))], tanpa = mT.filter((m) => !gbr('logo', m)), obj = [...new Set(D.ang.filter((a) => a.obj).map((a) => a.obj))];
  const kot = (nama, el, lab) => '<span class="kvo-g">' + el + '<small class="ell" title="' + esc(lab) + '">' + esc(lab) + '</small></span>';
  return kartuO('Foto & logo', 'Gambar disimpan di Google Drive (folder "' + esc(typeof FOLDER_GB !== 'undefined' ? FOLDER_GB : 'Maalmizaniy · Gambar') + '"); gambar dari v8.6 hanya dibaca',
    '<div class="kvo-gs t-muted sm">' + nU + ' gambar dipasang dari sini · ' + nA + ' dari v8.6 · ' + (G.driveOk() ? 'Drive terhubung' : '<button class="btn" data-a="gbIzin">Izinkan Google Drive</button>') + '</div>' +
    '<h4 class="kvo-h4">Akun</h4><div class="kvo-gg">' + ak.map((a) => kot(a.nama, '<button type="button" class="kv4-logo kvi-b" data-a="gbPilih" data-j="logo" data-v="' + esc('akun ' + a.nama) + '" title="Logo ' + esc(a.nama) + '">' + logoAkun(a.nama, 36) + '</button>', a.nama)).join('') + '</div>' +
    '<h4 class="kvo-h4">Merchant tanpa logo <small class="t-muted">' + tanpa.length + ' dari ' + mT.length + '</small></h4><div class="kvo-gg">' + (tanpa.slice(0, S.aturGsemua ? 999 : 30).map((m) => kot(m, tblLogo(m, iniM(m), 36), m)).join('') || '<span class="t-muted sm">Semua merchant sudah punya logo.</span>') + (tanpa.length > 30 && !S.aturGsemua ? '<button class="kv4-link" data-a="aturGsemua">+' + (tanpa.length - 30) + ' lagi</button>' : '') + '</div>' +
    (obj.length ? '<h4 class="kvo-h4">Foto objek <small class="t-muted">' + obj.filter((o) => gbr('foto', o)).length + ' dari ' + obj.length + '</small></h4><div class="kvo-gg">' + obj.map((o) => kot(o, tblFoto(o, 36), o)).join('') + '</div>' : ''));
}
/* ---------- Periksa data ---------- */
function vAturPeriksa() {
  const D = S.D; if (!D) return ''; const L = KVO.periksa(D);
  return kartuO('Periksa data', 'Pemeriksaan isi spreadsheet ' + (BUILD.indexOf('UJI') >= 0 ? 'UJI' : '') + ' · tidak mengubah apa pun sampai Anda menekan Perbaiki',
    !L.length ? '<div class="pad kvo-ok"><b class="t-ok">✓ Tidak ada masalah.</b> <span class="t-muted">Kategori, nama, bulan, Id, akun, jumlah, pasangan pindah, dan aturan merchant konsisten.</span></div>' :
    '<div class="kvo-pr">' + L.map((o) => '<div class="kvo-prr"><div><b>' + esc(o.judul) + ' <span class="pill p-kuning">' + o.n + '</span></b><small class="t-muted">' + esc(o.ket) + '</small></div><span class="kvo-ma">' + (o.ids && o.ids.length && o.k !== 'pindah' ? '<button class="btn" data-a="aturPLihat" data-v="' + o.k + '">Lihat</button>' : '') + (o.k === 'pindah' ? '<button class="btn" data-a="aturPPindah">Buka Pindah</button>' : '') + (o.k === 'merch' ? '<button class="btn" data-a="aturPMerch">Buka merchant</button>' : '') + (o.perbaiki ? '<button class="btn pri" data-a="aturPerbaiki" data-v="' + o.k + '">Perbaiki ' + o.n + '</button>' : '') + '</span></div>').join('') + '</div>');
}
function inputO(el, ketik) {
  const k = el.dataset.i; if (!/^aturM/.test(k)) return false;
  if (k === 'aturMq') { S.aturMq = el.value; S.aturMf = null; if (ketik) cariNanti(); return true; }
  const E = S.aturME; if (!E) return true; E[el.dataset.n] = el.type === 'checkbox' ? el.checked : el.value; if (!ketik) gambarNanti(); return true;
}
KOTAK_CARI.add('aturMq');
Object.assign(A, {
  aturTab(el) { S.aturTab = el.dataset.v; S.aturME = null; window.scrollTo(0, 0); },
  cadSemua() { S.cadSemua = !S.cadSemua; },
  aturMsemua() { S.aturMsemua = true; }, aturGsemua() { S.aturGsemua = true; },
  aturMUbah(el) { const m = S.D.merch.find((x) => String(x.id || x._r) === el.dataset.v); if (m) S.aturME = { id: m.id, _r: m._r, nama: m.nama, kk: m.kk, angId: m.angId, trx: true }; },
  aturMBatal() { S.aturME = null; },
  async aturMSimpan() { const E = S.aturME, m = S.D.merch.find((x) => x._r === E._r); if (!m) return; await tCoba(async () => { const H = KVO.rencanaMerchant(S.D, m, E); if (H.nT && !await tanya('Ganti nama merchant?', m.nama + ' → ' + E.nama + '. Nama di ' + H.nT + ' transaksi ikut diganti (bulan terkunci dilewati). Logo mengikuti nama baru.', 'Simpan')) return; if (await tulis(H.R, 'Merchant ' + E.nama)) S.aturME = null; }); },
  async aturMHapus() { const E = S.aturME, m = S.D.merch.find((x) => x._r === E._r); if (!m || !await tanya('Hapus aturan ' + m.nama + '?', 'Transaksinya tetap; hanya aturan pengenal (kata kunci → merchant & kategori) yang dihapus.', 'Hapus', true)) return; if (await tulis(KVO.rencanaHapusMerchant(S.D, m), 'Hapus merchant ' + m.nama)) S.aturME = null; },
  aturPLihat(el) { const o = KVO.periksa(S.D).find((x) => x.k === el.dataset.v); if (!o) return; const L = S.D.trx.filter((t) => o.ids.includes(t.id)); bukaIntip(el, o.judul, o.n + ' transaksi', L, { f: { ids: o.ids } }); },
  aturPPindah() { ke('pindah'); },
  aturPMerch() { const o = KVO.periksa(S.D).find((x) => x.k === 'merch'); S.aturTab = 'merch'; S.aturMq = ''; S.aturMf = o ? o.merch : null; },
  async aturPerbaiki(el) { const R = KVO.rencanaPerbaiki(S.D, el.dataset.v), n = new Set(R.ubah.map((u) => u.row)).size; if (!n) return pesan('Tidak ada yang perlu diperbaiki.'); if (await tanya('Perbaiki ' + n + ' transaksi?', 'Cadangan dibuat dulu; bisa dikembalikan dari Pengaturan › Cadangan.', 'Perbaiki')) await tulis(R, 'Periksa data: ' + el.dataset.v, true); },
});
