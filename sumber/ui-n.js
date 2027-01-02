/* ===== Transaksi › Pelengkap (logika: kvy.js, kvr.js, kvc.js) — daftar pesanan dari file & teks Shopee, CSS kvz-/kvy- =====
   Satu baris = satu pesanan: sudah masuk ke transaksinya atau belum, dan sebabnya; ringkasan per bulan per sumber. Disimpan di sheet Pelengkap.
   Belanja yang belum dirinci tanpa pelengkap dilihat di Daftar (tombol "Belum dirinci"). Draf kategori (S.rin.draf) diingat terenkripsi di perangkat. */
const rinS = () => (S.rin = S.rin || { draf: {}, saring: 'belum', tp: null });
let RINC = null;
/* dihitung sekali per keadaan data: semua baris perantara, pilihan cepat, usulan tagihan */
function rinD() { if (!RINC || RINC.D !== S.D) { const D = S.D, B = KVR.baris(D, null, new Set((S.rin && S.rin.plus) || [])); RINC = { D, B, by: Object.fromEntries(B.map((b) => [b.id, b])), us: KVR.usulTagihan(D, X.real, B, MZ.hariIni()), pl: { toko: KVR.pilihan(D, 'toko', B), gojek: KVR.pilihan(D, 'gojek', B) }, bln: KVR.perBulan(D) }; } return RINC; }
const rinN = () => rinD().bln.reduce((s, o) => s + o.n, 0);
/* draf yang masih berarti; baris yang sudah diubah di tempat lain atau hilang dibuang */
function rinDraf() { const R = rinS(), by = rinD().by; Object.keys(R.draf).forEach((id) => { const b = by[id], d = R.draf[id]; if (!b || b.kunci || (d.b != null && d.b !== b.t.angId) || (d.angId && !S.D.angBy[d.angId])) delete R.draf[id]; }); return R.draf; }
function rinSet(id, V) { const b = rinD().by[id], R = rinS(); if (!b || b.kunci) return; const d = Object.assign({ b: b.t.angId }, R.draf[id], V); if (!d.angId || d.angId === b.t.angId) delete d.angId; if (d.ket == null || d.ket === KVT.polos(b.t.ket)) delete d.ket; if (d.angId || d.ket != null) R.draf[id] = d; else delete R.draf[id]; }
/* pasang hasil capture; transaksi yang catatan banknya tidak menyebut perantara ditambahkan ke laporan dulu */
function rinPasang(id, o) { const R = rinS(); if (!rinD().by[id]) { R.plus = [...new Set((R.plus || []).concat(id))]; RINC = null; } rinSet(id, Object.assign({ ket: o.ket }, o.angId ? { angId: o.angId } : {})); }
/* ---------- sesi perangkat ↔ sheet Pelengkap ---------- */
function pelGabung() {
  const D = S.D; if (!D || (S._pelD === D && S._pelC === S.kvc)) return; const P = D.pel || [];
  if (S.kvc) { const m = {}; S.kvc.rows.forEach((r) => { const id = KVY.id(r.k); if (r.id !== id) { m[r.id] = id; r.id = id; } }); if (Object.keys(m).length) ['pil', 'aksi', 'kor', 'pilU', 'pilB'].forEach((n) => { if (S.kvc[n]) S.kvc[n] = Object.fromEntries(Object.entries(S.kvc[n]).map(([k, v]) => [m[k] || k, v])); }); }
  if (P.length || (S.kvc && S.kvc.rows.some((r) => r.s))) { const C = kvcSesi(); C.rows = KVY.gabung(P, C.rows); C.file = [...new Set(C.rows.map((r) => r.f).filter(Boolean))]; if (!C.rows.length) S.kvc = null; }
  S._pelD = D; S._pelC = S.kvc; PLC = null;
}
let PLC = null;
function plD() { pelGabung(); const C = S.kvc, v = C ? kvcVer() + C.rows.reduce((a, r) => a + (r.trx ? 1 : 0), 0) : ''; if (!PLC || PLC.D !== S.D || PLC.v !== v || PLC.R !== (C && C.rows)) { const L = C && C.rows.length ? KVY.daftar(S.D, C.rows, kvcM(), rinD().B) : []; PLC = { D: S.D, v, R: C && C.rows, L, n: L.filter((o) => o.g === 'belum' || o.g === 'pilih').length }; } return PLC; }
const plBaru = () => (S.kvc ? S.kvc.rows.filter((r) => !r.s).length : 0);
async function pastikanPel(R) {
  if (!R.tambah.some((t) => t.sheet === 'Pelengkap') || S.D.T.Pelengkap.col.Id != null) return; if (!await sheetDariServer('Pelengkap')) return buatSheet('Pelengkap');
  const ada = new Set(S.D.pel.map((r) => r.k)); R.tambah = R.tambah.filter((t) => t.sheet !== 'Pelengkap' || !ada.has(t.values.Kunci));
}
/* pesanan baru + status terbaru → sheet Pelengkap (tidak menyentuh transaksi) */
async function plSimpan() { PLC = null; const H = KVY.rencana(S.D, plD().L); return H.n || H.nU ? tulis(H.R, H.n ? H.n + ' pesanan masuk Pelengkap' : 'Status Pelengkap') : true; }
/* Daftar | Pelengkap | Klaim | Perlu dicek: di kepala keempat layar */
const segRin = () => '<span class="kv-seg kvz-seg" role="tablist" aria-label="Tampilan Transaksi">' + [['', 'Daftar', 0], ['1', 'Pelengkap', plD().n], ['klaim', 'Klaim', nKlaim()], ['cek', 'Perlu dicek', nCek()]].map(([v, l, j]) => [v, l + (j ? ' <i class="kvm-n kvm-w">' + j + '</i>' : ''), (['cek', 'klaim'].includes(S.tRin) ? S.tRin : S.tRin ? '1' : '') === v]).map(([v, l, on]) => '<button role="tab" aria-selected="' + on + '" class="' + (on ? 'on' : '') + '" data-a="tRin" data-v="' + v + '">' + l + '</button>').join('') + '</span>';
const rinPer = (b) => { const m = /shopee|spay|tokopedia|tkp|lazada|blibli|bukalapak|tiktok|gopay|gojek|gofood|goride|gocar|gomart|gosend/i.exec(b.t.cb || ''), k = m ? m[0].toLowerCase() : ''; return !k ? (b.jenis === 'gojek' ? 'Gojek' : 'Belanja online') : /^s/.test(k) ? 'Shopee' : /^(tk|tok)/.test(k) ? 'Tokopedia' : /^go/.test(k) ? 'Gojek' : k.charAt(0).toUpperCase() + k.slice(1); };

function vPelengkap() {
  const P = plD(), D = S.D, R = rinS(), I = rinD(), draf = rinDraf(), Y = new Set(periodeY()), hp = diHP2(), nD = Object.keys(draf).length, L0 = P.L.filter((o) => !o.bln || Y.has(o.bln)), g = (x) => L0.filter((o) => x.includes(o.g)), bl = g(['belum', 'pilih']), ok = g(['ok']), lu = g(['luar']);
  if (!['belum', 'ok', 'luar', 'draf'].includes(R.saring) || (R.saring === 'draf' && !nD)) R.saring = 'belum';
  const jml = (L) => L.reduce((a, o) => a + o.r.sen, 0), bul = S.bln ? MZ.ymLabel(yaAktif()) : 'semua bulan ' + tahunAktif().thn, L = R.saring === 'ok' ? ok : R.saring === 'luar' ? lu : bl;
  const kpi = (v, lab, n, j, c) => '<button class="kvt-kpi' + (R.saring === v ? ' on' : '') + '" data-a="rinSaring" data-v="' + v + '"><span>' + lab + ' · ' + n + '</span><b class="num ' + c + '">' + rp(j) + '</b></button>';
  let h = '<section class="kv5-rvtop kvt-top kvz-top kvy-top"><div class="kv5-r1"><div class="kv5-id kvt-id"><b>Pelengkap</b><small class="t-muted">' + esc(bul) + ' · tidak dihitung sebagai uang</small></div>' + segRin() + (P.L.length || nD ? '<div class="kvt-kpis">' + kpi('belum', 'Belum', bl.length, jml(bl), bl.length ? 't-warn' : '') + kpi('ok', 'Sudah', ok.length, jml(ok), 'kv4-plus') + (lu.length ? kpi('luar', 'Tidak dihitung', lu.length, jml(lu), '') : '') + (nD ? kpi('draf', 'Belum disimpan', nD, I.B.filter((b) => draf[b.id]).reduce((a, b) => a + b.t.bersih, 0), 'kvz-draf') : '') + '</div>' : '') + '</div></section>';
  const sp = rinSiap() + P.L.filter((o) => o.st === 'siap').length, nb = plBaru();
  h += '<section class="card kvz-alat kvy-alat"><button class="btn" data-a="pilihFile">⇪ Unggah file</button><button class="btn' + (R.tp ? ' on' : '') + '" data-a="rinTempel" aria-expanded="' + !!R.tp + '">' + IKT.salin + ' Tempel teks Shopee</button><button class="btn" data-a="rinUlang" title="Cocokkan lagi semua pelengkap dengan koran terbaru">↻ Proses ulang' + (sp ? ' <i class="kvm-n kvm-w">' + sp + '</i>' : '') + '</button>' +
    (nb ? '<span class="kvz-lain"><span class="t-warn">' + nb + ' pesanan baru ada di perangkat ini.</span><button class="kvt-tag" data-a="plKirim">Simpan ke spreadsheet</button></span>' : '') + '</section>';
  if (R.ul) h += vRinUlang(R.ul);
  if (R.tp) h += vRinTempel(R.tp);
  h += vPelRekap(P) + vPelPeta();
  if (R.saring === 'draf') h += '<section class="card kvz-l">' + I.B.filter((b) => draf[b.id]).map((b) => vRinBaris(b, draf[b.id], I)).join('') + '</section>';
  else if (L.length) { const n = R.semua ? L.length : 60, pk = new Set(); h += '<section class="card kvy-l">' + L.slice(0, n).map((o) => vPelBaris(o, I, pk)).join('') + (L.length > n ? '<div class="kvy-lagi"><button class="btn" data-a="plSemua">Tampilkan semua ' + L.length + '</button></div>' : '') + '</section>'; }
  else h += '<section class="card empty">' + (!P.L.length ? 'Belum ada pelengkap. Unggah PDF riwayat Gojek, PDF GoPay lain, atau tempel teks Shopee.' : R.saring === 'belum' ? (ok.length ? '✓ Semua pelengkap di ' + esc(bul) + ' sudah masuk ke transaksinya.' : 'Belum ada pelengkap untuk ' + esc(bul) + '.') : 'Tidak ada.') + '</section>';
  h += vGantung() + vRinFile();
  if (nD) h += '<section class="card pad kv-simpan kvz-simpan"><span><b>' + nD + ' belum disimpan</b></span><button class="btn" data-a="rinBatal">Batalkan</button><button class="btn pri" data-a="rinSimpan">✓ Simpan ' + nD + '</button></section>';
  return h;
}
/* per bulan: sudah/total tiap sumber, dan berapa belanja di koran yang masih belum dirinci */
function vPelRekap(P) {
  const K = KVY.rekap(P.L, rinD().bln), kini = S.bln ? yaAktif() : ''; if (!K.B.length) return ''; const n = diHP2() ? 4 : 6, B = rinS().rk ? K.B : K.B.slice(0, n);
  return '<section class="card kvy-rk"><div class="tbsc"><table class="tb"><thead><tr><th>Bulan</th>' + K.sumber.map((x) => '<th class="r">' + esc(x) + '</th>').join('') + '<th class="r">Belum dirinci di koran</th></tr></thead><tbody>' + B.map((b) => '<tr' + (b.ym && b.ym === kini ? ' class="sel"' : '') + '><td>' + (b.ym ? '<button class="kvg-link" data-a="rinBln" data-v="' + b.ym + '">' + esc(MZ.ymLabel(b.ym, 1)) + '</button>' : '<span class="t-muted">Tanpa tanggal</span>') + '</td>' +
    K.sumber.map((x) => { const c = b.s[x]; return '<td class="r num">' + (c ? '<span class="' + (c.ok === c.n ? 'kv4-plus' : 't-warn') + '">' + (c.ok === c.n ? '✓ ' : '') + c.ok + '/' + c.n + '</span>' : '<span class="t-faint">–</span>') + '</td>'; }).join('') + '<td class="r num">' + (b.dr ? '<button class="kvg-link" data-a="tDr" data-v="' + b.ym + '">' + b.dr + ' ›</button>' : '<span class="t-faint">–</span>') + '</td></tr>').join('') + '</tbody></table></div><p class="sm t-muted">Angka = pesanan yang sudah masuk ke transaksinya / semua pesanan.' + (K.B.length > n ? ' <button class="kvg-link" data-a="plRekap">' + (rinS().rk ? 'Ringkas' : 'Semua ' + K.B.length + ' bulan') + '</button>' : '') + '</p></section>';
}
/* satu pesanan. Transaksi yang kategorinya belum diketahui dipilih langsung di sini (sekali per transaksi) */
function vPelBaris(o, I, pk) {
  const D = S.D, r = o.r, t = o.t, b = o.g === 'pilih' && t && !pk.has(t.id) && I.by[t.id], d = b && rinS().draf[t.id], w = { ok: 'hijau', pilih: 'kuning', belum: 'kuning', luar: 'abu' }[o.g]; if (b) pk.add(t.id);
  const sumber = esc(r.sumber) + (r.gp && r.gp !== '-' ? ' ··' + esc(r.gp) : '') + (r.bayar && !r.saldo ? ' · ' + esc(KVC.label(r.bayar).replace(/^dibayar pakai /i, '')) : ''), cal = (o.calonL || []).map((id) => D.trx.find((x) => x.id === id)).filter(Boolean);
  return '<div class="kvy-r' + (d ? ' ubah' : '') + '"><span class="kvy-t">' + (r.tgl || t ? '<b>' + tglPendek(r.tgl || t.tgl) + '</b>' : '<b class="t-faint">–</b>') + '</span><span class="kvy-i"><b class="ell">' + esc(r.ket || r.merch || 'isi tidak terbaca') + '</b><small class="t-muted ell">' + sumber + '</small></span><b class="num kvy-n">' + rp(r.sen) + '</b>' +
    '<span class="kvy-s">' + badge({ ok: '✓', pilih: '?', belum: '!', luar: '–' }[o.g], KVY.KET[o.g], w, '', '', 1) + '<small class="t-muted">' + (o.g === 'ok' && t ? '<button class="kvg-link" data-a="tBuka" data-v="' + esc(t.id) + '">' + esc((D.angBy[t.angId] || {}).subj || 'Buka') + ' · ' + esc(t.akun) + ' ›</button>' : o.g === 'pilih' ? '<button class="kvg-link" data-a="tBuka" data-v="' + esc(t.id) + '">' + tglPendek(t.tgl) + ' · ' + esc(t.akun) + ' ›</button>' + (o.gabung ? ' ' + o.gabung + ' pesanan dibayar bersamaan' : '') : esc(o.why) + (cal.length ? ': ' + cal.map((x) => '<button class="kvt-tag" data-a="plPakai" data-k="' + esc(r.id) + '" data-v="' + esc(x.id) + '" title="Pakai transaksi ini">' + tglPendek(x.tgl) + ' · ' + esc(x.akun) + (x.bersih !== r.sen ? ' · ' + rp(x.bersih) : '') + '</button>').join(' ') : '')) + '</small></span>' +
    (b ? '<div class="kvz-k kvy-k">' + rinChip(b, d, I) + '</div>' : '') + '</div>';
}
function rinChip(b, d, I) {
  const D = S.D, t = b.t, id = esc(b.id), u = b.belum && !(d && d.angId) ? I.us[b.id] : null, ang = (d && d.angId) || (b.belum ? '' : t.angId), pl = [...new Set((u ? [u.angId] : []).concat(I.pl[b.jenis] || []))].slice(0, 5), dis = b.kunci ? ' disabled' : '';
  return pl.map((a) => '<button class="kvz-c' + (ang === a ? ' on' : '') + (u && u.angId === a ? ' usul' : '') + '" data-a="rinKat" data-k="' + id + '" data-v="' + esc(a) + '" aria-pressed="' + (ang === a) + '"' + dis + '>' + esc((D.angBy[a] || {}).subj) + '</button>').join('') + (b.kunci ? '<span class="t-muted sm">' + IK.kunci + ' bulan dikunci</span>' : '<span class="kvz-p">' + pemilih('rin', b.id, 'Keluar', ang && !pl.includes(ang) ? 'A:' + ang : '', t.akun, 'full', 'pecah', 'Lainnya…') + '</span>') + (u ? '<small class="t-muted">' + esc(u.why) + '</small>' : '');
}
function vRinBaris(b, d, I) {
  const t = b.t, id = esc(b.id), ket = d && d.ket != null ? d.ket : KVT.polos(t.ket);
  return '<div class="kvz-r' + (d ? ' ubah' : '') + '"><button class="kvz-t" data-a="tBuka" data-v="' + id + '" title="Buka transaksi"><b>' + hariT(t.tgl) + ', ' + tglPendek(t.tgl) + '</b><small class="t-muted">' + esc(t.akun) + '</small></button>' +
    '<div class="kvz-j"><b class="num kv4-min">−' + rp(t.bersih) + '</b>' + badge('', rinPer(b), 'abu', '', KV.rapi(t.cb), 0) + '</div>' +
    '<input type="text" class="kvz-i" data-i="rinKet" data-n="' + id + '" value="' + esc(ket) + '" placeholder="isi pesanan, boleh kosong" aria-label="Isi pesanan ' + tglPendek(t.tgl) + ' ' + rp(t.bersih) + '" autocomplete="off"' + (b.kunci ? ' disabled' : '') + '><div class="kvz-k">' + rinChip(b, d, I) + '</div></div>';
}
/* hasil ditunjukkan per pesanan: masuk ke transaksi yang mana, atau kenapa tidak */
function vRinTempel(T) {
  const H = T.h, D = S.D, by = Object.fromEntries(D.trx.map((t) => [t.id, t])), draf = rinS().draf, tr = (id) => { const t = by[id]; return t ? tglPendek(t.tgl) + ' · ' + esc(t.akun) + ' · ' + rp(t.bersih) : ''; };
  const br = (w, ik, p, ket, x) => '<li class="kvz-h ' + w + '"><i>' + ik + '</i><span><b class="ell">' + esc(p.ket || 'isi tidak terbaca') + '</b><small class="t-muted">' + (p.jml ? rp(p.jml) + ' · ' : '') + ket + '</small></span>' + (x || '') + '</li>';
  const hasil = !H ? '' : '<div aria-live="polite" class="kvz-hs"><b>' + H.cocok + ' masuk ke transaksi</b>' + (H.lama ? '<span class="t-muted">' + H.lama + ' sudah pernah ditempel</span>' : '') + (H.ganda.length + H.tak.length ? '<span class="t-muted">' + (H.ganda.length + H.tak.length) + ' tidak</span>' : '') + '</div><ul class="kvz-hl">' +
    H.hasil.map((o) => { const a = (draf[o.id] || {}).angId || (by[o.id] || {}).angId; return br('ok', '✓', o.p, tr(o.id) + ' → ' + (a && !KVC.isDr(D, a) ? esc((D.angBy[a] || {}).subj) : '<span class="t-warn">pilih kategorinya di bawah</span>')); }).join('') +
    H.ganda.map((p) => br('ragu', '?', p, 'ada beberapa transaksi bernominal ini, pilih di daftar Belum')).join('') +
    H.tak.map((p, i) => br(p.calon ? 'ragu' : 'tak', p.calon ? '?' : '✕', p, esc(p.sebab) + (p.calon ? ': ' + tr(p.calon) : ''), p.calon ? '<button class="btn" data-a="rinCalon" data-v="' + i + '">Pakai</button>' : '')).join('') + '</ul>';
  return '<section class="card pad kvz-tp"><b>Tempel teks Shopee</b><p class="t-muted sm">Tidak perlu satu per satu: salin banyak pesanan sekaligus. Yang sudah pernah ditempel tidak dihitung dua kali.</p>' +
    '<details class="kvy-c"' + (diHP2() ? '' : ' open') + '><summary><b>Dari laptop</b> · paling cepat</summary><ol class="kvz-cara"><li>Buka shopee.co.id › <b>Pesanan Saya › Selesai</b>, gulir ke bawah sampai pesanan yang diperlukan tampil.</li><li>Tekan <b>Ctrl+A</b> lalu <b>Ctrl+C</b> (Mac: <b>⌘A</b>, <b>⌘C</b>).</li><li>Kembali ke sini, tekan <b>Tempel &amp; cocokkan</b>.</li></ol></details>' +
    '<details class="kvy-c"' + (diHP2() ? ' open' : '') + '><summary><b>Dari iPhone</b> · banyak capture sekaligus</summary><ol class="kvz-cara"><li>Di aplikasi <b>Pintasan</b>, buat pintasan baru berisi empat tindakan: <b>Pilih Foto</b> (nyalakan Pilih Beberapa), <b>Ekstrak Teks dari Gambar</b>, <b>Gabungkan Teks</b>, <b>Salin ke Papan Klip</b>. Cukup dibuat sekali.</li><li>Jalankan, pilih semua capture-nya, lalu tekan <b>Tempel &amp; cocokkan</b> di sini.</li></ol></details>' +
    '<div class="kvz-tb"><button class="btn pri" data-a="rinPaste">' + IKT.salin + ' Tempel &amp; cocokkan</button><button class="btn" data-a="rinTempel">Tutup</button></div>' + hasil +
    '<details' + (T.v ? ' open' : '') + '><summary class="t-muted">Tempel atau ketik sendiri</summary><textarea data-i="rinTeks" rows="5" aria-label="Teks Shopee" placeholder="3 Des 101.500 token listrik">' + esc(T.v || '') + '</textarea><button class="btn" data-a="rinBaca">Cocokkan</button></details></section>';
}
/* kartu/metode bayar yang belum dikenal ditanyakan sekali */
function vPelPeta() {
  if (!S.kvc || !S.kvc.rows.length) return ''; const D = S.D, M = kvcM(), ak = D.akun.filter((a) => a.jenis !== 'tampungan' && a.aktif !== false), peta = {};
  M.forEach((o) => { if (o.st === 'peta') peta[o.r.bayar] = (peta[o.r.bayar] || 0) + 1; }); Object.keys(M.kartu || {}).forEach((k) => { if (!M.kartu[k].akun) peta['xx-' + k] = M.kartu[k].n; });
  return !Object.keys(peta).length ? '' : '<section class="card pad kvy-pt"><b>Dibayar pakai apa?</b><small class="t-muted">Cukup dijawab sekali.</small>' + Object.keys(peta).map((l) => '<div class="kvz-fr"><b>' + esc(l || '(kosong)') + '</b><span class="t-muted">' + peta[l] + ' pesanan</span><select data-i="kvcPeta" data-k="' + esc(l) + '" aria-label="Akun untuk ' + esc(l) + '"><option value="">— pilih akun —</option>' + ak.map((a) => '<option value="' + esc(a.nama) + '">' + esc(a.nama) + '</option>').join('') + '<option value="abaikan">abaikan</option></select></div>').join('') + '</section>';
}
function vRinFile() {
  const F = {}; plD().L.forEach((o) => { const f = o.r.f || 'file pelengkap', g = F[f] = F[f] || { f, a: '', z: '', ok: 0, bl: 0, lu: 0 }, t = o.r.tgl; if (t && (!g.a || t < g.a)) g.a = t; if (t > g.z) g.z = t; g[o.g === 'ok' ? 'ok' : o.g === 'luar' ? 'lu' : 'bl']++; }); if (!Object.keys(F).length) return '';
  return '<details class="card pad kvz-f"><summary><b>Asal pelengkap</b> <span class="t-muted">' + Object.keys(F).length + ' file</span></summary>' + Object.values(F).sort((a, b) => b.z.localeCompare(a.z)).map((g) => '<div class="kvz-fr kvy-fr"><b class="ell" title="' + esc(g.f) + '">' + esc(g.f) + '</b><span class="t-muted">' + (g.a ? tglPendek(g.a) + '–' + esc(MZ.tglLabel(g.z)) : 'tanpa tanggal') + '</span><span>' + g.ok + ' sudah' + (g.bl ? ' · ' + g.bl + ' belum' : '') + (g.lu ? ' · ' + g.lu + ' tidak dihitung' : '') + '</span><button class="btn" data-a="plHapus" data-v="' + esc(g.f) + '">Hapus</button></div>').join('') + '</details>';
}
/* isi pesanan dari file yang sudah cocok tetapi kategorinya belum diketahui → draf keterangan di barisnya */
/* cocokkan lagi semua yang sudah ada terhadap koran terbaru: file pelengkap di perangkat ini, lalu keterangan yang sudah tercatat */
const rinSiap = () => (S.kvc && S.kvc.rows.length ? KVC.hitung(S.D, kvcM(), S.kvc.pil, S.kvc.aksi).siap : 0);
async function rinUlangi() {
  const R = rinS(), awal = rinN(), ok0 = plD().L.filter((o) => o.g === 'ok').length, C = S.kvc; if (C) { const U = C.pilU || {}; C.pil = Object.fromEntries(Object.entries(C.pil || {}).filter(([k]) => U[k])); C.pilB = {}; KVCM = null; await kvcSimpan(true); rinDariFile(); }
  // teks Shopee yang dulu belum ketemu: sekarang ada transaksinya → ditautkan, isinya jadi draf
  { const H = plD().L.H; if (H && H.hasil.length) { const rw = Object.fromEntries(S.kvc.rows.map((r) => [r.id, r])); H.hasil.forEach((o) => { if (rw[o.p.y]) rw[o.p.y].trx = o.id; const t = KVT.cari(S.D, o.id); if (t && !(R.draf[o.id] || {}).angId) rinPasang(o.id, H.isi[o.id]); }); } }
  let n = 0; rinD().B.forEach((b) => { if (!b.belum || b.kunci || (R.draf[b.id] && R.draf[b.id].angId)) return; const a = KVR.tebakTrx(S.D, Object.assign({}, b.t, R.draf[b.id] && R.draf[b.id].ket ? { ket: R.draf[b.id].ket } : {})); if (a) rinSet(b.id, { angId: a }); });
  n = Object.values(R.draf).filter((d) => d.angId).length; await plSimpan(); R.ul = { awal, n, ok0 }; R.saring = n ? 'draf' : 'belum'; window.scrollTo(0, 0); render();
}
function vRinUlang(U) {
  const kini = rinN(), turun = U.awal - kini, L = plD().L, G = {}; L.forEach((o) => { if (o.g !== 'belum' && o.g !== 'pilih') return; const k = o.g === 'pilih' ? 'transaksinya ketemu, kategorinya belum dipilih' : o.why; G[k] = (G[k] || 0) + 1; });
  return '<section class="card pad kvz-ul" aria-live="polite"><div class="kvz-ulh"><b>' + (turun > 0 ? turun + ' belanja selesai dirinci' : 'Tidak ada yang berubah') + '</b><span class="t-muted">belum dirinci ' + U.awal + ' → ' + kini + ', semua bulan</span><button class="btn" data-a="rinUlTutup">Tutup</button></div>' + (U.n && Object.keys(rinS().draf).length ? '<p><b>' + U.n + ' lagi sudah ditebak kategorinya.</b> Periksa di bawah, lalu tekan Simpan.</p>' : '') +
    (Object.keys(G).length ? '<ul class="kvy-sb">' + Object.keys(G).sort((a, b) => G[b] - G[a]).map((k) => '<li><b class="num">' + G[k] + '</b><span>' + esc(k) + '</span></li>').join('') + '</ul>' : '') + '</section>';
}
function rinDariFile() { const by = Object.fromEntries(S.D.trx.filter((t) => t.kvId).map((t) => [t.kvId, t])); kvcM().forEach((o) => { const t = o.k && by[o.k.id], b = t && rinD().by[t.id]; if (b && b.belum && !KVT.polos(t.ket) && !(rinS().draf[t.id] || {}).ket) rinSet(t.id, { ket: o.gabung && !o.gabung.terpecah ? KVC.ketGabung(kvcM().filter((z) => z.gabung && z.k === o.k).map((z) => z.r)) : KVC.ketBaru(o.r) }); }); }
function keRincian(ym) { if (ym) { S.thn = ym.slice(0, 4); S.bln = ym.slice(4); S.perPilih = true; } ke('transaksi'); S.tRin = true; }

const drIds = () => S.D.ang.filter((a) => KVC.isDr(S.D, a.id)).map((a) => a.id);
/* tombol di kepala Daftar */
const drTombol = () => { const Y = new Set(periodeY()), n = rinD().bln.filter((b) => Y.has(b.ym)).reduce((a, b) => a + b.n, 0), ids = drIds(), f = tF(), on = ids.length && f.angIds.length === ids.length && f.angIds.every((x) => ids.includes(x)); return n || on ? '<button class="btn kvy-dr' + (on ? ' on' : '') + '" data-a="tDr" aria-pressed="' + !!on + '">Belum dirinci <i class="kvm-n kvm-w">' + n + '</i></button>' : ''; };
Object.assign(A, {
  tRin(el) { S.tRin = ['cek', 'klaim'].includes(el.dataset.v) ? el.dataset.v : !!el.dataset.v; S.anim.data = true; window.scrollTo(0, 0); },
  rinSaring(el) { rinS().saring = el.dataset.v; },
  rinBln(el) { keRincian(el.dataset.v); rinS().saring = 'belum'; },
  plSemua() { rinS().semua = !rinS().semua; },
  plRekap() { rinS().rk = !rinS().rk; },
  plKirim() { return plSimpan(); },
  async plPakai(el) { const r = S.kvc.rows.find((x) => x.id === el.dataset.k); if (!r) return; r.trx = el.dataset.v; rinPasang(r.trx, { ket: r.ket, angId: KVR.tebakIsi(S.D, r.teks || r.ket) }); await plSimpan(); },
  async plHapus(el) { const f = el.dataset.v, n = plD().L.filter((o) => (o.r.f || 'file pelengkap') === f).length; if (!await tanya('Hapus pelengkap ini?', n + ' pesanan dari "' + f + '" dihapus dari daftar Pelengkap di semua perangkat. Transaksi yang sudah dirinci tidak berubah.', 'Hapus', true)) return; const R = KVY.rencanaHapus(S.D, f); if (S.kvc) S.kvc = Object.assign({}, S.kvc, { rows: S.kvc.rows.filter((r) => r.s || (r.f || 'file pelengkap') !== f) }); PLC = null; if (R.hapusBaris.length) await tulis(R, 'Pelengkap ' + f + ' dihapus'); },
  /* Daftar: saring belanja yang belum dirinci (sekali lagi = lepas) */
  tDr(el) { const ids = drIds(), f = tF(), v = (el && el.dataset.v) || '', on = !S.tRin && !v && f.angIds.length === ids.length && f.angIds.every((x) => ids.includes(x)); if (on) { f.angIds = []; return; } const B = rinD().bln, Y = new Set(periodeY()), ym = v || (B.some((b) => Y.has(b.ym)) ? '' : (B[0] || {}).ym) || ''; if (ym) { S.thn = ym.slice(0, 4); S.bln = ym.slice(4); S.perPilih = true; } if (S.view !== 'transaksi') ke('transaksi'); S.tRin = false; S.tf = Object.assign(KVT.F0(), { angIds: ids }); S.tHal = 0; window.scrollTo(0, 0); },
  rinKat(el) { const id = el.dataset.k, b = rinD().by[id], d = rinS().draf[id], kini = (d && d.angId) || (b && !b.belum ? b.t.angId : ''); rinSet(id, { angId: kini === el.dataset.v ? '' : el.dataset.v }); },
  rinUlang() { return rinUlangi(); },
  rinUlTutup() { rinS().ul = null; },
  rinTempel() { const R = rinS(); R.tp = R.tp ? null : { v: '' }; },
  async rinPaste() { let v = ''; try { v = await navigator.clipboard.readText(); } catch (e) { const R = rinS(); if (R.tp) R.tp.v = R.tp.v || ' '; return pesan('Izin tempel belum diberikan. Tempel di kotak di bawah, lalu tekan Cocokkan.', true); } if (!v.trim()) return pesan('Belum ada teks yang disalin.', true); rinS().tp = Object.assign(rinS().tp || {}, { v }); A.rinBaca(); },
  async rinBaca() { const R = rinS(), T = R.tp; if (!T || !String(T.v || '').trim()) return pesan('Tempel teksnya dulu.', true); const P = KVR.bacaTeks(T.v, MZ.hariIni()); if (!P.length && !P.tanpa.length) return pesan('Belum ada nominal yang terbaca di teks itu.', true);
    // pesanan yang sama persis sudah ditempel & punya transaksi → tidak dipakai lagi
    plD(); const ada = new Set((S.kvc ? S.kvc.rows : []).filter((r) => r.cap && r.trx && KVT.cari(S.D, r.trx)).map((r) => r.k)), kn = (p) => KVY.dariTeks({ hasil: [], ganda: [p], tak: [] }).map((r) => r.k)[0], Q = P.filter((p) => !ada.has(kn(p))); Q.tanpa = P.tanpa; Q.lepas = P.lepas;
    const pk = new Set(plD().L.filter((o) => o.t && o.st !== 'siap').map((o) => o.t.id)), H = KVR.cocokTeks(KVY.tanpa(S.D, pk), rinD().B.filter((b) => !pk.has(b.id) && !(R.draf[b.id] && R.draf[b.id].angId)), Q), C = kvcSesi(); H.lama = P.length - Q.length; H.hasil.forEach((o) => rinPasang(o.id, H.isi[o.id]));
    KVY.dariTeks(H).forEach((r) => { const x = C.rows.find((z) => z.k === r.k); if (!x) C.rows.push(r); else if (r.trx) x.trx = r.trx; }); T.h = H; if (H.cocok) { T.v = ''; R.saring = 'draf'; } render(); await plSimpan(); },
  async rinCalon(el) { const T = rinS().tp, p = T && T.h && T.h.tak[+el.dataset.v]; if (!p || !p.calon) return; rinPasang(p.calon, { ket: p.ket, angId: KVR.tebakIsi(S.D, p.teks || p.ket) }); T.h.tak = T.h.tak.filter((x) => x !== p); T.h.hasil.push({ p, id: p.calon }); T.h.cocok++; rinS().saring = 'draf';
    const k = (KVY.dariTeks({ hasil: [], ganda: [p], tak: [] })[0] || {}).k, r = S.kvc && S.kvc.rows.find((x) => x.k === k); if (r) { r.trx = p.calon; await plSimpan(); } },
  async rinBatal() { if (await tanya('Batalkan semua yang belum disimpan?', Object.keys(rinS().draf).length + ' baris kembali seperti semula.', 'Batalkan', true)) rinS().draf = {}; },
  async rinSimpan() { const H = KVR.rencana(S.D, rinDraf()); if (!H.n) { rinS().draf = {}; return pesan('Tidak ada yang berubah.'); } if (await tulis(H.R, 'Rincian ' + H.n + ' belanja')) { rinS().draf = {}; if (rinS().saring === 'draf') rinS().saring = 'belum'; if (S.kvc && S.kvc.rows.length) await plSimpan(); } }
});
function inputN(el, ketik) {
  const k = el.dataset.i; if (k === 'rinTeks') { if (S.rin && S.rin.tp) S.rin.tp.v = el.value; return true; }
  if (k !== 'rinKet') return false; if (ketik) return true; const id = el.dataset.n, b = rinD().by[id], d = rinS().draf[id], v = el.value.trim(); if (!b) return true;
  rinSet(id, Object.assign({ ket: v }, b.belum && !(d && d.angId) && v ? { angId: KVR.tebakIsi(S.D, v) } : {})); gambarNanti(); return true;
}
