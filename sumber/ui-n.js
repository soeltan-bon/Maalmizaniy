/* ===== Transaksi › Rincian (logika: kvr.js) — laporan belanja lewat perantara, CSS kvz- =====
   Satu layar per bulan: tanggal, nominal, akun, isi pesanan, kategori; kategori & isi diubah langsung di barisnya, disimpan sekali.
   Draf (S.rin.draf) diingat terenkripsi di perangkat. Menggantikan halaman Pelengkap. */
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
/* Daftar | Rincian | Perlu dicek: di kepala ketiga layar */
const segRin = () => { const n = rinN(); return '<span class="kv-seg kvz-seg" role="tablist" aria-label="Tampilan Transaksi">' + [['', 'Daftar', 0], ['1', 'Rincian', n], ['klaim', 'Klaim', nKlaim()], ['cek', 'Perlu dicek', nCek()]].map(([v, l, j]) => [v, l + (j ? ' <i class="kvm-n kvm-w">' + j + '</i>' : ''), (['cek', 'klaim'].includes(S.tRin) ? S.tRin : S.tRin ? '1' : '') === v]).map(([v, l, on]) => '<button role="tab" aria-selected="' + on + '" class="' + (on ? 'on' : '') + '" data-a="tRin" data-v="' + v + '">' + l + '</button>').join('') + '</span>'; };
const rinPer = (b) => { const m = /shopee|spay|tokopedia|tkp|lazada|blibli|bukalapak|tiktok|gopay|gojek|gofood|goride|gocar|gomart|gosend/i.exec(b.t.cb || ''), k = m ? m[0].toLowerCase() : ''; return !k ? (b.jenis === 'gojek' ? 'Gojek' : 'Belanja online') : /^s/.test(k) ? 'Shopee' : /^(tk|tok)/.test(k) ? 'Tokopedia' : /^go/.test(k) ? 'Gojek' : k.charAt(0).toUpperCase() + k.slice(1); };

function vRincian() {
  const D = S.D, R = rinS(), I = rinD(), draf = rinDraf(), Y = new Set(periodeY()), hp = diHP2(), B = I.B.filter((b) => Y.has(b.t.bln)), bl = B.filter((b) => b.belum), nD = Object.keys(draf).length;
  if (R.saring === 'draf' && !nD) R.saring = 'belum';
  const jml = (L) => L.reduce((s, b) => s + b.t.bersih, 0), bul = S.bln ? MZ.ymLabel(yaAktif()) : 'semua bulan ' + tahunAktif().thn, L = R.saring === 'draf' ? I.B.filter((b) => draf[b.id]) : R.saring === 'belum' ? B.filter((b) => b.belum || draf[b.id]) : B;
  const kpi = (v, lab, n, j, c) => '<button class="kvt-kpi' + (R.saring === v ? ' on' : '') + '" data-a="rinSaring" data-v="' + v + '"><span>' + lab + ' · ' + n + '</span><b class="num ' + c + '">' + rp(j) + '</b></button>';
  let h = '<section class="kv5-rvtop kvt-top kvz-top"><div class="kv5-r1"><div class="kv5-id kvt-id"><b>Rincian belanja</b><small class="t-muted">' + esc(bul) + ' · lewat Shopee, Gojek, dan sejenisnya</small></div>' + segRin() + '<div class="kvt-kpis">' + kpi('belum', 'Belum dirinci', bl.length, jml(bl), bl.length ? 't-warn' : 'kv4-plus') + kpi('semua', 'Semua', B.length, jml(B), '') + (nD ? kpi('draf', 'Belum disimpan', nD, jml(I.B.filter((b) => draf[b.id])), 'kvz-draf') : '') + '</div></div></section>';
  const G = KVR.ringkas(D, B), lain = I.bln.filter((o) => !Y.has(o.ym)), sp = rinSiap();
  h += '<section class="card kvz-alat"><button class="btn' + (R.tp ? ' on' : '') + '" data-a="rinTempel" aria-expanded="' + !!R.tp + '">' + IKT.salin + ' Isi dari capture</button><button class="btn" data-a="rinUlang" title="Cocokkan lagi file dan keterangan yang sudah ada dengan koran terbaru">↻ Proses ulang' + (sp ? ' <i class="kvm-n kvm-w">' + sp + '</i>' : '') + '</button>' + (lain.length ? '<span class="kvz-lain"><span class="t-muted">Belum dirinci di bulan lain:</span>' + lain.slice(0, hp ? 4 : 8).map((o) => '<button class="kvt-tag" data-a="rinBln" data-v="' + o.ym + '" title="' + rp(o.jml) + '">' + esc(MZ.ymLabel(o.ym, 1)) + ' · ' + o.n + '</button>').join('') + '</span>' : '') +
    (G.length ? '<div class="kvz-ring"><span class="t-muted">Sudah dirinci:</span>' + G.slice(0, hp ? 6 : 10).map((g) => '<span>' + esc((D.angBy[g.angId] || {}).subj || '—') + ' <b class="num">' + rp(g.jml) + '</b></span>').join('') + '</div>' : '') + '</section>';
  if (R.ul) h += vRinUlang(R.ul);
  if (R.tp) h += vRinTempel(R.tp);
  h += vGantung();
  h += L.length ? '<section class="card kvz-l">' + L.map((b) => vRinBaris(b, draf[b.id], I)).join('') + '</section>' : '<section class="card empty">' + (B.length ? '✓ Semua belanja di ' + esc(bul) + ' sudah berkategori. <button class="kv4-link" data-a="rinSaring" data-v="semua">Lihat ' + B.length + ' belanja ›</button>' : 'Belum ada belanja lewat Shopee, Gojek, dan sejenisnya di ' + esc(bul) + '.') + '</section>';
  h += vRinFile();
  if (nD) h += '<section class="card pad kv-simpan kvz-simpan"><span><b>' + nD + ' belum disimpan</b></span><button class="btn" data-a="rinBatal">Batalkan</button><button class="btn pri" data-a="rinSimpan">✓ Simpan ' + nD + '</button></section>';
  return h;
}
function vRinBaris(b, d, I) {
  const D = S.D, t = b.t, id = esc(b.id), u = b.belum && !(d && d.angId) ? I.us[b.id] : null, ang = (d && d.angId) || (b.belum ? '' : t.angId), pl = [...new Set((u ? [u.angId] : []).concat(I.pl[b.jenis] || []))].slice(0, 5), ket = d && d.ket != null ? d.ket : KVT.polos(t.ket), dis = b.kunci ? ' disabled' : '';
  const chip = pl.map((a) => '<button class="kvz-c' + (ang === a ? ' on' : '') + (u && u.angId === a ? ' usul' : '') + '" data-a="rinKat" data-k="' + id + '" data-v="' + esc(a) + '" aria-pressed="' + (ang === a) + '"' + dis + '>' + esc((D.angBy[a] || {}).subj) + '</button>').join('');
  return '<div class="kvz-r' + (d ? ' ubah' : '') + '"><button class="kvz-t" data-a="tBuka" data-v="' + id + '" title="Buka transaksi"><b>' + hariT(t.tgl) + ', ' + tglPendek(t.tgl) + '</b><small class="t-muted">' + esc(t.akun) + '</small></button>' +
    '<div class="kvz-j"><b class="num kv4-min">−' + rp(t.bersih) + '</b>' + badge('', rinPer(b), 'abu', '', KV.rapi(t.cb), 0) + '</div>' +
    '<input type="text" class="kvz-i" data-i="rinKet" data-n="' + id + '" value="' + esc(ket) + '" placeholder="isi pesanan, boleh kosong" aria-label="Isi pesanan ' + tglPendek(t.tgl) + ' ' + rp(t.bersih) + '" autocomplete="off"' + dis + '>' +
    '<div class="kvz-k">' + chip + (b.kunci ? '<span class="t-muted sm">' + IK.kunci + ' bulan dikunci</span>' : '<span class="kvz-p">' + pemilih('rin', b.id, 'Keluar', ang && !pl.includes(ang) ? 'A:' + ang : '', t.akun, 'full', 'pecah', 'Lainnya…') + '</span>') + (u ? '<small class="t-muted">' + esc(u.why) + '</small>' : '') + '</div></div>';
}
/* hasil ditunjukkan per pesanan: masuk ke transaksi yang mana, atau kenapa tidak */
function vRinTempel(T) {
  const H = T.h, D = S.D, by = Object.fromEntries(D.trx.map((t) => [t.id, t])), draf = rinS().draf, tr = (id) => { const t = by[id]; return t ? tglPendek(t.tgl) + ' · ' + esc(t.akun) + ' · ' + rp(t.bersih) : ''; };
  const br = (w, ik, p, ket, x) => '<li class="kvz-h ' + w + '"><i>' + ik + '</i><span><b class="ell">' + esc(p.ket || 'isi tidak terbaca') + '</b><small class="t-muted">' + (p.jml ? rp(p.jml) + ' · ' : '') + ket + '</small></span>' + (x || '') + '</li>';
  const hasil = !H ? '' : '<div aria-live="polite" class="kvz-hs"><b>' + H.cocok + ' masuk ke transaksi</b>' + (H.ganda.length + H.tak.length ? '<span class="t-muted">' + (H.ganda.length + H.tak.length) + ' tidak</span>' : '') + '</div><ul class="kvz-hl">' +
    H.hasil.map((o) => { const a = (draf[o.id] || {}).angId || (by[o.id] || {}).angId; return br('ok', '✓', o.p, tr(o.id) + ' → ' + (a && !KVC.isDr(D, a) ? esc((D.angBy[a] || {}).subj) : '<span class="t-warn">pilih kategorinya di bawah</span>')); }).join('') +
    H.ganda.map((p) => br('ragu', '?', p, 'ada beberapa transaksi bernominal ini, pilih sendiri di bawah')).join('') +
    H.tak.map((p, i) => br(p.calon ? 'ragu' : 'tak', p.calon ? '?' : '✕', p, esc(p.sebab) + (p.calon ? ': ' + tr(p.calon) : ''), p.calon ? '<button class="btn" data-a="rinCalon" data-v="' + i + '">Pakai</button>' : '')).join('') + '</ul>';
  return '<section class="card pad kvz-tp"><b>Isi dari capture Shopee</b><ol class="kvz-cara"><li>Buka capture di Foto, tahan pada tulisannya, <b>Pilih Semua</b>, lalu <b>Salin</b>.</li><li>Kembali ke sini, tekan <b>Tempel &amp; cocokkan</b>.</li><li>Periksa hasilnya, lalu <b>Simpan</b>.</li></ol>' +
    '<div class="kvz-tb"><button class="btn pri" data-a="rinPaste">' + IKT.salin + ' Tempel &amp; cocokkan</button><button class="btn" data-a="rinTempel">Tutup</button></div>' + hasil +
    '<details' + (T.v ? ' open' : '') + '><summary class="t-muted">Tempel atau ketik sendiri</summary><textarea data-i="rinTeks" rows="5" aria-label="Teks capture" placeholder="3 Des 101.500 token listrik">' + esc(T.v || '') + '</textarea><button class="btn" data-a="rinBaca">Cocokkan</button></details><p class="sm t-muted">Yang dicocokkan nominalnya. Teks dibaca di perangkat ini saja.</p></section>';
}
/* file rincian yang pernah diunggah di perangkat ini: nama, periode, cocok, tidak ada di koran; kartu/metode bayar yang belum dikenal ditanyakan di sini */
function vRinFile() {
  const C = S.kvc; if (!C || !C.rows.length) return ''; const D = S.D, M = kvcM(), F = {}, ak = D.akun.filter((a) => a.jenis !== 'tampungan' && a.aktif !== false), peta = {};
  M.forEach((o) => { const f = o.r.f || C.file[0] || 'file rincian', g = F[f] = F[f] || { f, a: o.r.tgl, z: o.r.tgl, ok: 0, tak: 0, lain: 0 }; if (o.r.tgl < g.a) g.a = o.r.tgl; if (o.r.tgl > g.z) g.z = o.r.tgl; if (o.k || o.st === 'catat') g.ok++; else if (o.st === 'tak') g.tak++; else g.lain++; if (o.st === 'peta') peta[o.r.bayar] = (peta[o.r.bayar] || 0) + 1; });
  Object.keys(M.kartu || {}).forEach((k) => { if (!M.kartu[k].akun) peta['xx-' + k] = M.kartu[k].n; });
  const np = Object.keys(peta).length;
  return '<details class="card pad kvz-f"' + (np ? ' open' : '') + '><summary><b>File rincian di perangkat ini</b> <span class="t-muted">' + Object.keys(F).length + ' file</span></summary>' + Object.values(F).map((g) => '<div class="kvz-fr"><b class="ell">' + esc(g.f) + '</b><span class="t-muted">' + tglPendek(g.a) + '–' + esc(MZ.tglLabel(g.z)) + '</span><span>' + g.ok + ' cocok' + (g.tak ? ' · ' + g.tak + ' tidak ada di koran' : '') + (g.lain ? ' · ' + g.lain + ' tidak dipakai' : '') + '</span></div>').join('') +
    Object.keys(peta).map((l) => '<div class="kvz-fr"><b>' + esc(l || '(kosong)') + '</b><span class="t-muted">' + peta[l] + ' pesanan dibayar pakai apa?</span><select data-i="kvcPeta" data-k="' + esc(l) + '" aria-label="Akun untuk ' + esc(l) + '"><option value="">— pilih akun —</option>' + ak.map((a) => '<option value="' + esc(a.nama) + '">' + esc(a.nama) + '</option>').join('') + '<option value="abaikan">abaikan</option></select></div>').join('') + '<div><button class="btn" data-a="kvcBuang">Lupakan file ini</button></div></details>';
}
/* isi pesanan dari file yang sudah cocok tetapi kategorinya belum diketahui → draf keterangan di barisnya */
/* cocokkan lagi semua yang sudah ada terhadap koran terbaru: file pelengkap di perangkat ini, lalu keterangan yang sudah tercatat */
const rinSiap = () => (S.kvc && S.kvc.rows.length ? KVC.hitung(S.D, kvcM(), S.kvc.pil, S.kvc.aksi).siap : 0);
async function rinUlangi() {
  const C = S.kvc, R = rinS(), awal = rinN(); if (C) { const U = C.pilU || {}; C.pil = Object.fromEntries(Object.entries(C.pil || {}).filter(([k]) => U[k])); C.pilB = {}; KVCM = null; await kvcSimpan(true); rinDariFile(); }
  let n = 0; rinD().B.forEach((b) => { if (!b.belum || b.kunci || (R.draf[b.id] && R.draf[b.id].angId)) return; const a = KVR.tebakTrx(S.D, Object.assign({}, b.t, R.draf[b.id] && R.draf[b.id].ket ? { ket: R.draf[b.id].ket } : {})); if (a) { rinSet(b.id, { angId: a }); n++; } });
  R.ul = { awal, n }; R.saring = n ? 'draf' : 'belum'; window.scrollTo(0, 0); render();
}
function vRinUlang(U) {
  const kini = rinN(), turun = U.awal - kini, ada = S.kvc && S.kvc.rows.length, G = ada ? KVR.laporFile(S.D, kvcM()) : [];
  return '<section class="card pad kvz-ul" aria-live="polite"><div class="kvz-ulh"><b>' + (turun > 0 ? turun + ' belanja selesai dirinci' : 'Belum ada yang bisa diisi langsung') + '</b><span class="t-muted">belum dirinci ' + U.awal + ' → ' + kini + ', semua bulan</span><button class="btn" data-a="rinUlTutup">Tutup</button></div>' + (U.n ? '<p><b>' + U.n + ' lagi sudah ditebak kategorinya</b> dari isi yang tercatat. Periksa di bawah, lalu tekan Simpan.</p>' : '') +
    (ada ? G.map((g) => '<details><summary><b class="num">' + g.L.length + '</b> ' + g.ket + '</summary><ul>' + g.L.slice(0, 40).map((o) => '<li><span>' + tglPendek(o.r.tgl) + '</span><span class="ell">' + esc(o.r.ket || o.r.merch || '—') + '</span><b class="num">' + rp(o.r.sen) + '</b></li>').join('') + (g.L.length > 40 ? '<li class="t-muted">+ ' + (g.L.length - 40) + ' lagi</li>' : '') + '</ul></details>').join('') : '<p class="t-muted">Tidak ada file pelengkap tersimpan di perangkat ini. File hanya diingat di perangkat tempat mengunggahnya; unggah lagi di Impor, file yang sama boleh.</p>') + '</section>';
}
function rinDariFile() { const by = Object.fromEntries(S.D.trx.filter((t) => t.kvId).map((t) => [t.kvId, t])); kvcM().forEach((o) => { const t = o.k && by[o.k.id], b = t && rinD().by[t.id]; if (b && b.belum && !KVT.polos(t.ket) && !(rinS().draf[t.id] || {}).ket) rinSet(t.id, { ket: o.gabung && !o.gabung.terpecah ? KVC.ketGabung(kvcM().filter((z) => z.gabung && z.k === o.k).map((z) => z.r)) : KVC.ketBaru(o.r) }); }); }
function keRincian(ym) { if (ym) { S.thn = ym.slice(0, 4); S.bln = ym.slice(4); S.perPilih = true; } ke('transaksi'); S.tRin = true; }

Object.assign(A, {
  tRin(el) { S.tRin = ['cek', 'klaim'].includes(el.dataset.v) ? el.dataset.v : !!el.dataset.v; S.anim.data = true; window.scrollTo(0, 0); },
  rinSaring(el) { rinS().saring = el.dataset.v; },
  rinBln(el) { keRincian(el.dataset.v); rinS().saring = 'belum'; },
  rinKat(el) { const id = el.dataset.k, b = rinD().by[id], d = rinS().draf[id], kini = (d && d.angId) || (b && !b.belum ? b.t.angId : ''); rinSet(id, { angId: kini === el.dataset.v ? '' : el.dataset.v }); },
  rinUlang() { return rinUlangi(); },
  rinUlTutup() { rinS().ul = null; },
  rinTempel() { const R = rinS(); R.tp = R.tp ? null : { v: '' }; },
  async rinPaste() { let v = ''; try { v = await navigator.clipboard.readText(); } catch (e) { const R = rinS(); if (R.tp) R.tp.v = R.tp.v || ' '; return pesan('Izin tempel belum diberikan. Tempel di kotak di bawah, lalu tekan Cocokkan.', true); } if (!v.trim()) return pesan('Belum ada teks yang disalin.', true); rinS().tp = Object.assign(rinS().tp || {}, { v }); A.rinBaca(); },
  rinBaca() { const R = rinS(), T = R.tp; if (!T || !String(T.v || '').trim()) return pesan('Tempel teksnya dulu.', true); const P = KVR.bacaTeks(T.v, MZ.hariIni()); if (!P.length && !P.tanpa.length) return pesan('Belum ada nominal yang terbaca di teks itu.', true);
    const H = KVR.cocokTeks(S.D, rinD().B.filter((b) => !(R.draf[b.id] && R.draf[b.id].angId)), P); H.hasil.forEach((o) => rinPasang(o.id, H.isi[o.id])); T.h = H; if (H.cocok) { T.v = ''; R.saring = 'draf'; } },
  rinCalon(el) { const T = rinS().tp, p = T && T.h && T.h.tak[+el.dataset.v]; if (!p || !p.calon) return; rinPasang(p.calon, { ket: p.ket, angId: KVR.tebakIsi(S.D, p.teks || p.ket) }); T.h.tak = T.h.tak.filter((x) => x !== p); T.h.hasil.push({ p, id: p.calon }); T.h.cocok++; rinS().saring = 'draf'; },
  async rinBatal() { if (await tanya('Batalkan semua yang belum disimpan?', Object.keys(rinS().draf).length + ' baris kembali seperti semula.', 'Batalkan', true)) rinS().draf = {}; },
  async rinSimpan() { const H = KVR.rencana(S.D, rinDraf()); if (!H.n) { rinS().draf = {}; return pesan('Tidak ada yang berubah.'); } if (await tulis(H.R, 'Rincian ' + H.n + ' belanja')) { rinS().draf = {}; if (rinS().saring === 'draf') rinS().saring = 'belum'; } }
});
function inputN(el, ketik) {
  const k = el.dataset.i; if (k === 'rinTeks') { if (S.rin && S.rin.tp) S.rin.tp.v = el.value; return true; }
  if (k !== 'rinKet') return false; if (ketik) return true; const id = el.dataset.n, b = rinD().by[id], d = rinS().draf[id], v = el.value.trim(); if (!b) return true;
  rinSet(id, Object.assign({ ket: v }, b.belum && !(d && d.angId) && v ? { angId: KVR.tebakIsi(S.D, v) } : {})); gambarNanti(); return true;
}
