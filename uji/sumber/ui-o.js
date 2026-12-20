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
  const kartu = (judul, sub, isi) => '<section class="card kvo-kartu"><div class="kvo-kep"><b>' + judul + '</b>' + (sub ? '<span class="t-muted sm">' + sub + '</span>' : '') + '</div>' + isi + '</section>';
  const cfg = S.cfg || {}, mode = lsAmbil('mzu.mode', 'gelap'), n = (o) => (o.Transaksi != null ? o.Transaksi + ' transaksi · ' : '') + (o.Konversi != null ? o.Konversi + ' baris koran' : '');
  // 1. cadangan
  const L = S.cadL;
  const cad = L == null ? '<div class="pad t-muted">Memuat…</div>' : !L.length ? '<div class="pad t-muted">Belum ada cadangan di perangkat ini. Cadangan dibuat otomatis sebelum perubahan (paling sering 10 menit sekali, dan selalu sebelum perubahan besar).</div>' :
    '<div class="kvo-cad">' + L.map((c, i) => '<div class="kvo-cr"><div class="kvo-cw"><b>' + esc(waktuCad(c.k)) + (i === 0 ? ' <span class="pill p-biru">terbaru</span>' : '') + '</b><small class="ell">' + esc(c.label.replace(/^sebelum /, 'sebelum: ')) + '</small><small class="t-muted">' + esc(n(c.n)) + '</small></div>' +
      '<div class="kvo-ca"><button class="btn" data-a="cadPulih" data-v="' + esc(c.k) + '"' + (ANTRI.L.length ? ' disabled title="Tunggu perubahan terkirim dulu"' : '') + '>Pulihkan…</button>' + (hp ? '' : '<button class="btn" data-a="cadUnduh" data-v="' + esc(c.k) + '">Unduh</button>') + '</div></div>').join('') + '</div>';
  let h = kartu('Cadangan & pemulihan', 'Salinan spreadsheet UJI yang disimpan terenkripsi di perangkat ini · 10 terakhir',
    '<p class="kvo-p t-muted">Tiap cadangan = keadaan <b>sebelum</b> perubahan yang tertulis di bawahnya. Memulihkan mengembalikan semua sheet ke keadaan itu (baris dicocokkan lewat Id), dengan pratinjau dulu. Keadaan sekarang dicadangkan lebih dulu, jadi pemulihan juga bisa dibatalkan.</p>' +
    cad + '<div class="kvo-kaki"><button class="btn" data-a="cadBuat"' + (S.raw ? '' : ' disabled') + '>Buat cadangan sekarang</button>' + (ANTRI.L.length ? '<span class="t-muted sm">' + ANTRI.L.length + ' perubahan belum terkirim — pemulihan menunggu sampai terkirim.</span>' : '') + '</div>');
  // 2. perangkat
  h += kartu('Perangkat ini', 'Berlaku di perangkat ini saja',
    baris('Kunci otomatis', seg('aturKunci', [[5, '5 menit'], [10, '10 menit'], [30, '30 menit']], cfg.kunciMenit || 10), 'setelah tidak dipakai') +
    baris('Nominal saat dibuka', seg('aturSamar', [['1', 'Disamarkan'], ['0', 'Terlihat']], cfg.samar === false ? '0' : '1'), 'tombol mata di header tetap bisa dipakai') +
    baris('Tema', seg('aturTema', [['gelap', 'Gelap'], ['terang', 'Terang'], ['sistem', 'Ikuti sistem']], mode)) +
    baris('Nama pemilik rekening', '<span class="kvo-in"><input type="text" data-i="pemilik" value="' + esc((cfg.pemilik || []).join(', ')) + '" placeholder="nama seperti di catatan bank" autocomplete="off"><button class="btn" data-a="pemilikSimpan">Simpan</button></span>', 'transfer atas nama sendiri = pindah · terenkripsi, tidak di spreadsheet'));
  // 3. ingatan perangkat
  const peta = Object.entries(cfg.peta || {}), bayar = Object.entries(cfg.petaBayar || {}), abai = Object.keys(cfg.abaiGeser || {}).length;
  const daftar = (L, a, lab) => !L.length ? '<span class="t-muted">—</span>' : '<span class="kvo-chips">' + L.map(([k, v]) => '<span class="kvo-chip">' + esc(lab(k)) + ' → <b>' + esc(v) + '</b><button class="ib" data-a="' + a + '" data-v="' + esc(k) + '" aria-label="Lupakan ' + esc(lab(k)) + '" title="Lupakan">×</button></span>').join('') + '</span>';
  h += kartu('Yang diingat perangkat ini', 'Pilihan Anda sebelumnya, supaya tidak ditanya lagi',
    baris('File koran → akun', daftar(peta, 'aturPetaHapus', (k) => 'nomor …' + String(k).slice(-4)), 'dipakai saat impor bila nomor rekening di file tidak cocok dengan nama akun') +
    baris('Metode bayar → akun', daftar(bayar, 'aturBayarHapus', (k) => k), 'pelengkap Gojek & Shopee') +
    baris('Pelengkap diabaikan', Object.keys(cfg.kvcAbai || {}).length ? '<span>' + Object.keys(cfg.kvcAbai).length + ' pesanan <button class="btn" data-a="aturKvcAbaiHapus" style="margin-left:8px">Tanyakan lagi</button></span>' : '<span class="t-muted">—</span>', 'pesanan Gojek/Shopee yang tidak perlu dilengkapi') +
    baris('Tagihan "memang dua kali"', abai ? '<span>' + abai + ' jawaban <button class="btn" data-a="aturAbaiHapus" style="margin-left:8px">Tanyakan lagi</button></span>' : '<span class="t-muted">—</span>'));
  // 4. spreadsheet & versi
  h += kartu('Spreadsheet & versi', '',
    baris('Spreadsheet UJI', '<span>' + esc((S.meta && S.meta.title) || '—') + (S.cfg && S.cfg.ssId ? ' <a class="kvo-link" href="https://docs.google.com/spreadsheets/d/' + encodeURIComponent(S.cfg.ssId) + '" target="_blank" rel="noopener">Buka ↗</a>' : '') + '</span>') +
    baris('Akun Google', esc(cfg.email || '—'), 'akun lain ditolak') +
    baris('Terakhir dibaca', '<span>' + esc(S.waktu ? new Date(S.waktu).toLocaleString('id-ID') : '—') + ' <button class="btn" data-a="sinkron" style="margin-left:8px">Sinkron</button></span>') +
    baris('Versi', '<code>' + esc(BUILD.replace('MZUJI:', '')) + '</code>') +
    '<p class="kvo-p t-muted sm">Merchant &amp; aturan, Foto &amp; logo, dan Periksa data menyusul di tahap berikutnya.</p>');
  return '<div class="kvo">' + h + '</div>';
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
