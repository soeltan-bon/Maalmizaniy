/* ===== Transaksi › Rincian (logika: kvr.js) — laporan belanja lewat perantara, CSS kvz- =====
   Satu layar per bulan: tanggal, nominal, akun, isi pesanan, kategori; kategori & isi diubah langsung di barisnya, disimpan sekali.
   Draf (S.rin.draf) diingat terenkripsi di perangkat. Menggantikan halaman Pelengkap. */
const rinS = () => (S.rin = S.rin || { draf: {}, saring: 'belum', tp: null });
let RINC = null;
/* dihitung sekali per keadaan data: semua baris perantara, pilihan cepat, usulan tagihan */
function rinD() { if (!RINC || RINC.D !== S.D) { const D = S.D, B = KVR.baris(D); RINC = { D, B, by: Object.fromEntries(B.map((b) => [b.id, b])), us: KVR.usulTagihan(D, X.real, B, MZ.hariIni()), pl: { toko: KVR.pilihan(D, 'toko', B), gojek: KVR.pilihan(D, 'gojek', B) }, bln: KVR.perBulan(D) }; } return RINC; }
const rinN = () => rinD().bln.reduce((s, o) => s + o.n, 0);
/* draf yang masih berarti; baris yang sudah diubah di tempat lain atau hilang dibuang */
function rinDraf() { const R = rinS(), by = rinD().by; Object.keys(R.draf).forEach((id) => { const b = by[id], d = R.draf[id]; if (!b || b.kunci || (d.b != null && d.b !== b.t.angId) || (d.angId && !S.D.angBy[d.angId])) delete R.draf[id]; }); return R.draf; }
function rinSet(id, V) { const b = rinD().by[id], R = rinS(); if (!b || b.kunci) return; const d = Object.assign({ b: b.t.angId }, R.draf[id], V); if (!d.angId || d.angId === b.t.angId) delete d.angId; if (d.ket == null || d.ket === KVT.polos(b.t.ket)) delete d.ket; if (d.angId || d.ket != null) R.draf[id] = d; else delete R.draf[id]; }
/* Daftar | Rincian: di kepala kedua layar */
const segRin = () => { const n = rinN(); return '<span class="kv-seg kvz-seg" role="tablist" aria-label="Tampilan Transaksi">' + [['', 'Daftar'], ['1', 'Rincian' + (n ? ' <i class="kvm-n kvm-w">' + n + '</i>' : '')]].map(([v, l]) => '<button role="tab" aria-selected="' + (!!S.tRin === !!v) + '" class="' + (!!S.tRin === !!v ? 'on' : '') + '" data-a="tRin" data-v="' + v + '">' + l + '</button>').join('') + '</span>'; };
const rinPer = (b) => { const m = /shopee|spay|tokopedia|tkp|lazada|blibli|bukalapak|tiktok|gopay|gojek|gofood|goride|gocar|gomart|gosend/i.exec(b.t.cb || ''), k = m ? m[0].toLowerCase() : ''; return !k ? (b.jenis === 'gojek' ? 'Gojek' : 'Belanja online') : /^s/.test(k) ? 'Shopee' : /^(tk|tok)/.test(k) ? 'Tokopedia' : /^go/.test(k) ? 'Gojek' : k.charAt(0).toUpperCase() + k.slice(1); };

function vRincian() {
  const D = S.D, R = rinS(), I = rinD(), draf = rinDraf(), Y = new Set(periodeY()), hp = diHP2(), B = I.B.filter((b) => Y.has(b.t.bln)), bl = B.filter((b) => b.belum), nD = Object.keys(draf).length;
  if (R.saring === 'draf' && !nD) R.saring = 'belum';
  const jml = (L) => L.reduce((s, b) => s + b.t.bersih, 0), bul = S.bln ? MZ.ymLabel(yaAktif()) : 'semua bulan ' + tahunAktif().thn, L = R.saring === 'draf' ? I.B.filter((b) => draf[b.id]) : R.saring === 'belum' ? B.filter((b) => b.belum || draf[b.id]) : B;
  const kpi = (v, lab, n, j, c) => '<button class="kvt-kpi' + (R.saring === v ? ' on' : '') + '" data-a="rinSaring" data-v="' + v + '"><span>' + lab + ' · ' + n + '</span><b class="num ' + c + '">' + rp(j) + '</b></button>';
  let h = '<section class="kv5-rvtop kvt-top kvz-top"><div class="kv5-r1"><div class="kv5-id kvt-id"><b>Rincian belanja</b><small class="t-muted">' + esc(bul) + ' · lewat Shopee, Gojek, dan sejenisnya</small></div>' + segRin() + '<div class="kvt-kpis">' + kpi('belum', 'Belum dirinci', bl.length, jml(bl), bl.length ? 't-warn' : 'kv4-plus') + kpi('semua', 'Semua', B.length, jml(B), '') + (nD ? kpi('draf', 'Belum disimpan', nD, jml(I.B.filter((b) => draf[b.id])), 'kvz-draf') : '') + '</div></div></section>';
  const G = KVR.ringkas(D, B), lain = I.bln.filter((o) => !Y.has(o.ym));
  h += '<section class="card kvz-alat"><button class="btn' + (R.tp ? ' on' : '') + '" data-a="rinTempel" aria-expanded="' + !!R.tp + '">' + IKT.salin + ' Tempel teks capture</button>' + (lain.length ? '<span class="kvz-lain"><span class="t-muted">Belum dirinci di bulan lain:</span>' + lain.slice(0, hp ? 4 : 8).map((o) => '<button class="kvt-tag" data-a="rinBln" data-v="' + o.ym + '" title="' + rp(o.jml) + '">' + esc(MZ.ymLabel(o.ym, 1)) + ' · ' + o.n + '</button>').join('') + '</span>' : '') +
    (G.length ? '<div class="kvz-ring"><span class="t-muted">Sudah dirinci:</span>' + G.slice(0, hp ? 6 : 10).map((g) => '<span>' + esc((D.angBy[g.angId] || {}).subj || '—') + ' <b class="num">' + rp(g.jml) + '</b></span>').join('') + '</div>' : '') + '</section>';
  if (R.tp) h += vRinTempel(R.tp);
  h += vGantung();
  h += L.length ? '<section class="card kvz-l">' + L.map((b) => vRinBaris(b, draf[b.id], I)).join('') + '</section>' : '<section class="card empty">' + (B.length ? '✓ Semua belanja di ' + esc(bul) + ' sudah dirinci.' : 'Belum ada belanja lewat Shopee, Gojek, dan sejenisnya di ' + esc(bul) + '.') + '</section>';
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
function vRinTempel(T) {
  const H = T.h, df = (L) => '<ul class="kvz-tak">' + L.slice(0, 12).map((p) => '<li><b class="num">' + rp(p.jml) + '</b> ' + esc(p.ket || 'tanpa keterangan') + '</li>').join('') + '</ul>';
  return '<section class="card pad kvz-tp"><b>Tempel teks capture</b><span class="sm t-muted">Di iPhone: buka gambarnya, tahan pada teksnya, Pilih Semua, Salin, lalu tempel di sini. Dibaca di perangkat ini saja dan dicocokkan lewat nominal.</span><textarea data-i="rinTeks" rows="6" aria-label="Teks capture" placeholder="Token Listrik PLN 100.000&#10;Total Pesanan: Rp101.500">' + esc(T.v || '') + '</textarea>' +
    '<div class="kvz-tb"><button class="btn pri" data-a="rinBaca">Cocokkan</button><button class="btn" data-a="rinTempel">Tutup</button>' + (H ? '<span aria-live="polite"><b class="kv4-plus">' + H.cocok + ' cocok</b>' + (H.cocok - H.kat > 0 ? ' · ' + (H.cocok - H.kat) + ' pilih kategorinya' : '') + (H.ganda.length ? ' · ' + H.ganda.length + ' nominalnya kembar' : '') + (H.tak.length ? ' · ' + H.tak.length + ' tidak ada di koran' : '') + '</span>' : '') + '</div>' +
    (H && H.ganda.length ? '<details open><summary>Nominal kembar: pilih sendiri di barisnya</summary>' + df(H.ganda) + '</details>' : '') + (H && H.tak.length ? '<details><summary>Tidak ada di koran, mungkin dibayar saldo ShopeePay atau korannya belum diimpor</summary>' + df(H.tak) + '</details>' : '') + '</section>';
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
function rinDariFile() { const by = Object.fromEntries(S.D.trx.filter((t) => t.kvId).map((t) => [t.kvId, t])); kvcM().forEach((o) => { const t = o.k && by[o.k.id], b = t && rinD().by[t.id]; if (b && b.belum && !KVT.polos(t.ket)) rinSet(t.id, { ket: KVC.ketBaru(o.r) }); }); }
function keRincian(ym) { if (ym) { S.thn = ym.slice(0, 4); S.bln = ym.slice(4); S.perPilih = true; } ke('transaksi'); S.tRin = true; }

Object.assign(A, {
  tRin(el) { S.tRin = !!el.dataset.v; S.anim.data = true; window.scrollTo(0, 0); },
  rinSaring(el) { rinS().saring = el.dataset.v; },
  rinBln(el) { keRincian(el.dataset.v); rinS().saring = 'belum'; },
  rinKat(el) { const id = el.dataset.k, b = rinD().by[id], d = rinS().draf[id], kini = (d && d.angId) || (b && !b.belum ? b.t.angId : ''); rinSet(id, { angId: kini === el.dataset.v ? '' : el.dataset.v }); },
  rinTempel() { const R = rinS(); R.tp = R.tp ? null : { v: '' }; },
  rinBaca() { const R = rinS(), T = R.tp; if (!T || !String(T.v || '').trim()) return pesan('Tempel teksnya dulu.', true); const P = KVR.bacaTeks(T.v, MZ.hariIni()); if (!P.length) return pesan('Belum ada nominal yang terbaca di teks itu.', true);
    const H = KVR.cocokTeks(S.D, rinD().B.filter((b) => !(R.draf[b.id] && R.draf[b.id].angId)), P); let kat = 0; Object.keys(H.isi).forEach((id) => { const o = H.isi[id]; if (o.angId) kat++; rinSet(id, Object.assign({ ket: o.ket }, o.angId ? { angId: o.angId } : {})); });
    T.h = Object.assign(H, { kat }); if (H.cocok) { T.v = ''; R.saring = 'draf'; } },
  async rinBatal() { if (await tanya('Batalkan semua yang belum disimpan?', Object.keys(rinS().draf).length + ' baris kembali seperti semula.', 'Batalkan', true)) rinS().draf = {}; },
  async rinSimpan() { const H = KVR.rencana(S.D, rinDraf()); if (!H.n) { rinS().draf = {}; return pesan('Tidak ada yang berubah.'); } if (await tulis(H.R, 'Rincian ' + H.n + ' belanja')) { rinS().draf = {}; if (rinS().saring === 'draf') rinS().saring = 'belum'; } }
});
function inputN(el, ketik) {
  const k = el.dataset.i; if (k === 'rinTeks') { if (S.rin && S.rin.tp) S.rin.tp.v = el.value; return true; }
  if (k !== 'rinKet') return false; if (ketik) return true; const id = el.dataset.n, b = rinD().by[id], d = rinS().draf[id], v = el.value.trim(); if (!b) return true;
  rinSet(id, Object.assign({ ket: v }, b.belum && !(d && d.angId) && v ? { angId: KVR.tebakIsi(S.D, v) } : {})); gambarNanti(); return true;
}
