/* ===== Maalmizaniy · UJI talangan ↔ pembayarannya di koran (logika: kvd.js), di laci transaksi. Peta kategori baru. ===== */
const tlUang = (o) => tglPendek(o.tgl) + ' · ' + esc(o.akun) + ' · ' + rp(o.jml);
const tlNama = (x) => esc((S.D.pinj.find((p) => p.id === x) || {}).nama || x);
function vTlgLaci(t, kunci) {
  const D = S.D, T = KVD.tlg(D), kartu = (j, isi) => '<section class="kv4-kartu kvd-l"><h3>' + j + '</h3>' + isi + '</section>';
  if (t.akun === KVL.TLG) {
    const p = T.s[t.id]; if (p) return kartu('Sudah dibayar', '<button class="kvd-s" data-a="tBuka" data-v="' + esc(p.o.t.id) + '"><b>✓ ' + tlUang(p.o) + '</b><span>bayar hutang ' + tlNama(p.u.pinj) + (p.u.L.length > 1 ? ' untuk ' + p.u.L.length + ' biaya' : '') + ' ›</span></button>');
    const X = KVL.terima(t) ? KVL.rincianTerima(D, t) : null, id = new Set(X ? X.G.find((g) => g.k === X.kel).L.map((x) => x.id) : [t.id]), pk = new Set(), C = KVD.calon(D).filter((c) => c.u.L.some((x) => id.has(x.id)) && !pk.has(c.o.kvId) && pk.add(c.o.kvId)).slice(0, 5);
    return kartu('Belum dibayar', '<div class="sm t-muted">Terverifikasi setelah pembayarannya ada di koran, nominalnya persis, selisih paling jauh ' + ATURAN.HARI_TALANGAN + ' hari.</div>' + C.map((c) => '<div class="kvd-c"><span><b>' + tlUang(c.o) + '</b><small class="ell">' + esc(KV.rapi(c.o.cb || '')) + (c.o.rows.length > 1 ? ' · ' + c.o.rows.length + ' pecahan' : '') + (c.u.L.length > 1 ? ' · untuk ' + c.u.L.length + ' biaya' : '') + '</small></span><button class="btn" data-a="tlgPasang" data-v="' + esc(c.o.kvId + '~' + c.u.id) + '">Pasangkan</button></div>').join(''));
  }
  if (!t.kvId || t.pos !== 'Keluar' || t.pindah) return '';
  const p = T.k[t.kvId]; if (p) return kartu('Melunasi talangan ' + tlNama(p.u.pinj), p.u.L.map((x) => '<button class="kvd-s kvd-b" data-a="tBuka" data-v="' + esc(x.id) + '"><b class="ell">' + esc(KVT.katDi(D, x).subj) + (x.merch ? ' · ' + esc(x.merch) : '') + '</b><span class="num">' + rp(x.jml) + ' ›</span></button>').join(''));
  if (kunci) return ''; const c = KVD.calon(D).find((z) => z.o.kvId === t.kvId); if (!c) return '';
  return kartu('Bayar talangan?', '<div class="kvd-c"><span><b>Sama dengan talangan ' + tlNama(c.u.pinj) + '</b><small>' + c.u.L.length + ' biaya · ' + tglPendek(c.u.tgl) + ' · ' + rp(c.u.jml) + '</small></span><button class="btn" data-a="tlgPasang" data-v="' + esc(c.o.kvId + '~' + c.u.id) + '">Pasangkan</button></div>');
}
Object.assign(A, {
  async tlgPasang(el) { await tCoba(async () => { const [kv, u] = el.dataset.v.split('~'), D = S.D, c = KVD.calon(D).find((x) => x.o.kvId === kv && x.u.id === u); if (!c || !await tTinggalkan()) return;
    if (!await tanya('Jadikan bayar talangan?', tlUang(c.o).replace(/&amp;/g, '&') + '\n' + (c.o.rows.length > 1 ? c.o.rows.length + ' pecahannya digabung jadi satu' : 'Kategorinya diganti menjadi') + ' "Bayar hutang" ' + ((D.pinj.find((p) => p.id === c.u.pinj) || {}).nama || '') + '. ' + c.u.L.length + ' biaya talangannya jadi Terverifikasi.', 'Pasangkan')) return;
    await tulis(KVD.rencanaBayar(D, c.o, c.u.pinj), 'Pembayaran talangan dipasangkan'); }); },
  pkSaring(el) { S.kkS = el.dataset.v; S.kkN = 0; },
  pkLagi() { S.kkN = (S.kkN || 0) + 40; },
  pkRinci(el) { S.kkR = S.kkR === el.dataset.v ? '' : el.dataset.v; },
  async pkTag(el) { const o = KVK.pratinjau(S.D, kkP()).L.find((x) => x.a.id === el.dataset.v); if (o) await kkSimpan('tag', o.a.id, o.pakaiTag ? 0 : 1); },
  async pkReset() { if (await tanya('Hapus semua pilihan peta?', 'Kembali ke usulan otomatis. Data transaksi tidak tersentuh.', 'Hapus pilihan', true)) { S.cfg = Object.assign({}, S.cfg, { petaKat: null }); await SEC.simpanCfg(S.cfg); } }
});

/* ---------- peta kategori lama → baru: pilihan disimpan terenkripsi di perangkat ini (cfg.petaKat); tidak ada yang ditulis ke spreadsheet ---------- */
const kkP = () => (S.cfg && S.cfg.petaKat) || {};
async function kkSimpan(j, k, v) { const p = kkP(), o = Object.assign({}, p[j]); if (v === '') delete o[k]; else o[k] = v; S.cfg = Object.assign({}, S.cfg, { petaKat: Object.assign({}, p, { [j]: o }) }); await SEC.simpanCfg(S.cfg).catch(() => {}); render(); }
function kkInput(el, ketik) { const k = el.dataset.i; if (k !== 'kkAng' && k !== 'kkMerch') return false; if (!ketik) kkSimpan(k === 'kkAng' ? 'ang' : 'merch', el.dataset.n, el.value); return true; }
function kkPilih(key, n, pos, now, bagi) {
  const K = {}; KVK.BARU.filter((b) => b.pos === pos).forEach((b) => { (K[b.kat] = K[b.kat] || []).push(b); });
  return '<select data-i="' + key + '" data-n="' + esc(n) + '" aria-label="Subjek baru" class="' + (now ? '' : 'kosong') + '"><option value="">— pilih subjek baru —</option>' + (bagi ? '<option value="*"' + (now === '*' ? ' selected' : '') + '>Bagi per merchant…</option>' : '') + Object.keys(K).map((k) => '<optgroup label="' + esc(k) + '">' + K[k].map((b) => '<option value="' + esc(b.k) + '"' + (now === b.k ? ' selected' : '') + '>' + esc(b.subj) + '</option>').join('') + '</optgroup>').join('') + '</select>';
}
/* menerapkan peta: dihitung & diperiksa seluruhnya di memori dulu; baru sesudah itu diantrekan ke spreadsheet bagian demi bagian */
async function kkTerapkan() {
  if (ANTRI.L.length) throw new Error('Masih ada ' + ANTRI.L.length + ' perubahan yang belum terkirim. Tunggu terkirim dulu.');
  const adaTag = KVK.rencana(S.D, kkP()).P.some((p) => p.R.ubah.some((u) => u.kolom === 'Tag')); if (adaTag) await pastikanTag({ ubah: [{ sheet: 'Transaksi', kolom: 'Tag' }], tambah: [], hapusBaris: [] });
  const H = KVK.rencana(S.D, kkP()), raw0 = S.raw; let raw = raw0; const J = [];
  H.P.forEach((p, i) => { const sheets = [...new Set([].concat(p.R.ubah, p.R.tambah, p.R.hapusBaris).map((x) => x.sheet))], job = { id: Date.now() + '-kk' + i, label: 'Kategori baru ' + (i + 1) + '/' + H.P.length, R: p.R, sebelum: potongSebelum(raw, p.R), sheets, n0: {} }; sheets.forEach((n) => { job.n0[n] = (raw.values[n] || []).length; }); raw = MZ.terapkanSheet(raw, p.R, null); J.push(job); });
  const e = KVK.periksa(S.D, MZ.bangun(raw)); if (e.length) throw new Error('Dibatalkan, tidak ada yang ditulis: ' + e.join('; ') + '.');
  // cadangan dibaca ulang & dicocokkan; tanpa cadangan yang benar-benar tersimpan, tidak ada yang ditulis
  const kc = await cadangan('sebelum Kategori baru', raw0), cb = kc && await SEC.ambil(kc).catch(() => null);
  if (!cb || JSON.stringify(cb.raw.values) !== JSON.stringify(raw0.values)) throw new Error('Cadangan gagal dibuat, jadi perubahan dibatalkan. Tidak ada yang ditulis.');
  S.cfg = Object.assign({}, S.cfg, { cadTetap: kc, petaKat: null, petaLama: kkP() }); await SEC.simpanCfg(S.cfg);
  S.raw = raw; S.waktu = new Date().toISOString(); S.tf = null; hitung(); simpanSnap(); ANTRI.L.push(...J); await simpanAntri(); S.kkS = 'hasil';
  pesan('Kategori baru dipakai · ' + H.info.nT + ' transaksi. Biarkan aplikasi terbuka sampai semuanya terkirim.'); render(); kirimAntri(); return H;
}
A.kkTerap = async () => { await tCoba(async () => { const H = KVK.rencana(S.D, kkP());
  if (!await tanya('Pakai kategori baru?', H.info.n0 + ' subjek lama jadi ' + H.info.n1 + ' subjek baru.\n' + H.info.nT + ' transaksi dan ' + H.info.merch + ' aturan merchant disesuaikan, termasuk di bulan yang dikunci.\n\nTanggal, nominal, akun, dan pasangan koran tidak berubah. Spreadsheet yang berubah: ' + ((S.meta && S.meta.title) || 'yang sedang dibuka') + '. Cadangan dibuat dulu dan disimpan di perangkat ini.', 'Pakai kategori baru')) return;
  await kkTerapkan(); }); };
function vAturSim() {
  if (KVK.siap(S.D)) { const c = (S.cfg || {}).cadTetap; return '<section class="card kvo-kartu"><div class="kvo-kep"><b>Kategori baru sudah dipakai</b><span class="t-muted sm">' + S.D.ang.filter((a) => KVK.by[KVK.kunci(a)]).length + ' subjek' + (ANTRI.L.length ? ' · ' + ANTRI.L.length + ' bagian masih dikirim' : '') + '</span></div><p class="kvo-p t-muted">Ubah nama atau tambah subjek di menu Anggaran.' + (c ? ' Untuk kembali ke kategori lama: tab Cadangan & pemulihan, pilih cadangan ' + esc(waktuCad(c)) + '. Perubahan sesudahnya ikut hilang.' : '') + '</p></section>'; }
  const M = KVK.pratinjau(S.D, kkP()), s = S.kkS || (M.nPerlu ? 'perlu' : 'hasil'), n = 40 + (S.kkN || 0), L = s === 'perlu' ? M.L.filter((o) => o.perlu) : s === 'cek' ? M.L.filter((o) => !o.perlu && o.asal === 'cek') : M.L, pct = M.nT ? Math.floor((M.nT - M.belum) / M.nT * 100) : 100, ada = Object.values(kkP()).some((o) => o && Object.keys(o).length);
  const kpi = [['Subjek', '<b class="num">' + M.L.length + '</b> <span class="t-muted">→</span> <b class="num t-ok">' + M.nPakai + '</b>'], ['Transaksi terpetakan', '<b class="num">' + pct + '%</b>'], ['Perlu dipilih', '<b class="num' + (M.nPerlu ? ' t-warn' : '') + '">' + M.nPerlu + '</b>'], ['Tag dari objek', '<b class="num">' + M.tag.length + '</b>']];
  const seg = [['perlu', 'Perlu dipilih', M.nPerlu], ['cek', 'Cek usulan', M.nCek], ['semua', 'Semua', M.L.length], ['hasil', 'Hasil', '']].map(([v, l, c]) => '<button class="' + (s === v ? 'on' : '') + '" data-a="pkSaring" data-v="' + v + '">' + l + (c !== '' ? ' ' + c : '') + '</button>').join('');
  const lama = (o) => '<div class="kvk-r' + (o.perlu ? ' perlu' : '') + '"><div class="kvk-l"><b>' + esc([o.a.subj, o.a.obj].filter(Boolean).join(' · ')) + '</b><small class="t-muted">' + esc([o.a.kat, o.a.sub].filter(Boolean).join(' › ')) + (o.a.pos === 'Masuk' ? ' · masuk' : '') + ' · ' + o.n + ' transaksi' + (o.n ? ' · ' + rp(o.jml) : '') + '</small></div><div class="kvk-k">' + kkPilih('kkAng', o.a.id, o.a.pos, o.k, o.n > 1) +
    '<span class="kvk-b">' + (o.asal === 'usul' || o.asal === 'cek' ? '<small class="t-muted">' + (o.asal === 'cek' ? 'usulan dari kategorinya, tolong dicek' : 'usulan') + '</small>' : '') + (o.tag ? '<button class="kvk-t' + (o.pakaiTag ? ' on' : '') + '" data-a="pkTag" data-v="' + esc(o.a.id) + '" aria-pressed="' + o.pakaiTag + '" title="Objek lama dijadikan tag">' + (o.pakaiTag ? '✓ ' : '') + '#' + esc(o.tag) + '</button>' : '') + '</span></div>' +
    (o.M ? '<div class="kvk-m">' + o.M.map((x) => '<div><span class="ell">' + esc(x.m || 'tanpa merchant') + ' <small class="t-muted">' + x.n + '×</small></span>' + kkPilih('kkMerch', o.a.id + '|' + x.m, o.a.pos, x.k) + '</div>').join('') + '</div>' : '') + '</div>';
  const kats = [...new Set(M.H.map((h) => h.pos + '|' + h.kat))];
  const hasil = kats.map((kk) => { const H = M.H.filter((h) => h.pos + '|' + h.kat === kk), r = H.reduce((x, h) => x + h.r3, 0); return '<section class="card kvd-kt"><div class="kvd-kh"><b>' + esc(H[0].kat) + (H[0].pos === 'Masuk' ? ' <small class="t-muted">masuk</small>' : '') + '</b><span class="num">' + rp(Math.round(r)) + '<small>/bln</small></span></div>' + H.map((h) => '<button class="kvd-kr kvk-h" data-a="pkRinci" data-v="' + esc(h.k) + '" aria-expanded="' + (S.kkR === h.k) + '"><span><b>' + esc(h.subj) + '</b><b class="num' + (h.r3 ? '' : ' t-faint') + '">' + (h.r3 ? rp(Math.round(h.r3)) : '—') + '</b></span><small class="t-muted">' + (h.n ? h.n + ' transaksi · dari ' + h.dari.length + ' subjek lama ' + (S.kkR === h.k ? '▴' : '▾') : 'belum ada isinya') + '</small>' + (S.kkR === h.k && h.dari.length ? '<small class="kvk-d">' + h.dari.map(esc).join('<br>') + '</small>' : '') + '</button>').join('') + '</section>'; }).join('');
  return '<section class="card kvo-kartu"><div class="kvo-kep"><b>Peta kategori baru</b><span class="t-muted sm">belum ada yang diubah</span></div><div class="kvd-kpi">' + kpi.map(([l, v]) => '<div><small>' + l + '</small><span>' + v + '</span></div>').join('') + '</div><p class="kvo-p t-muted">Pilihan disimpan di perangkat ini saja, jadi kerjakan di satu perangkat.' + (ada ? ' <button class="kv4-link" data-a="pkReset">Hapus semua pilihan</button>' : '') + '</p></section>' +
    '<section class="card kvk-pakai"><span>' + (M.nPerlu ? 'Selesaikan <b>' + M.nPerlu + ' subjek</b> yang perlu dipilih, lalu kategori baru bisa dipakai.' : 'Semua subjek sudah punya tempat. Periksa tab <b>Hasil</b>, lalu pakai.') + '</span><button class="btn pri" data-a="kkTerap"' + (M.nPerlu ? ' disabled' : '') + '>Pakai kategori baru…</button></section>' +
    '<span class="kv-seg kvk-seg">' + seg + '</span>' + (s === 'hasil' ? '<p class="t-muted sm kvk-n">Rata-rata aktual per bulan, 3 bulan terakhir yang sudah lengkap.' + (M.belum ? ' ' + M.belum + ' transaksi belum terpetakan, jadi belum dihitung.' : '') + '</p>' + hasil : L.length ? '<section class="card kvk-c">' + L.slice(0, n).map(lama).join('') + '</section>' + (L.length > n ? '<button class="btn" data-a="pkLagi">Tampilkan ' + Math.min(40, L.length - n) + ' lagi</button>' : '') : '<section class="card empty">' + (s === 'perlu' ? '✓ Semua subjek sudah punya tempat.' : 'Tidak ada.') + '</section>');
}
