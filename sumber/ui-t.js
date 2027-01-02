/* ===== Maalmizaniy · UJI menu Transaksi — daftar, saringan, laci ubah, Catat manual, ubah massal, bukti (logika: kvt.js) =====
   Klik baris = langsung laci ubah (keputusan 16 Des). Pindah & pecahan tampil satu baris. Satu kontrol bulan: periode di header. */

/* ---------- isian nominal: titik ribuan + kalkulator (v8.6 NOM): 50.000+25.000 · 3x45.000 · 1.500.000/3 ---------- */
const NOM = {
  angka: (t) => { let s = String(t).trim().replace(/\s/g, ''); const neg = /^[-−]/.test(s); s = s.replace(/^[-−]/, ''); if (!s) return NaN; if (neg) return -NOM.angka(s); const k = s.lastIndexOf(','), d = s.lastIndexOf('.');
    if (k > d) return parseFloat(s.replace(/\./g, '').replace(',', '.'));
    if (d >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) return parseFloat(s.replace(/\./g, ''));
    return parseFloat(s.replace(/,/g, '')); },
  hitung(ekspr) {
    const tk = String(ekspr).replace(/[x×]/gi, '*').replace(/[:÷]/g, '/').replace(/−/g, '-').match(/\d[\d.,]*|[-+*/()]/g); if (!tk) return NaN;
    let i = 0; const nilai = () => { const t = tk[i++]; if (t === '(') { const v = jumlah(); i++; return v; } if (t === '-') return -nilai(); return NOM.angka(t); };
    const kali = () => { let v = nilai(); while (tk[i] === '*' || tk[i] === '/') { const o = tk[i++], w = nilai(); v = o === '*' ? v * w : v / w; } return v; };
    const jumlah = () => { let v = kali(); while (tk[i] === '+' || tk[i] === '-') { const o = tk[i++], w = kali(); v = o === '+' ? v + w : v - w; } return v; };
    const v = jumlah(); return i === tk.length && isFinite(v) ? Math.round(v * 100) / 100 : NaN; },
  ekspresi: (s) => /\d\s*[-+*/x×÷:]\s*[\d(]/i.test(s) || /[-+*/x×÷:]\s*$/i.test(String(s).trim()) && /\d/.test(s),
  fmt: (v) => v.toLocaleString('id-ID', { maximumFractionDigits: 2 }),
  /* isi kotak → sen (ekspresi dihitung dulu); kosong = 0 */
  sen: (s) => { const v = NOM.ekspresi(s) ? NOM.hitung(s) : NOM.angka(s); return isFinite(v) ? Math.round(v * 100) : 0; },
  ketik(el) {
    const v = el.value; if (NOM.ekspresi(v) || /[a-z]/i.test(v.replace(/x/gi, ''))) return NOM.tip(el);
    const pos = el.selectionStart, nSeb = v.slice(0, pos).replace(/[^\d,]/g, '').length, raw = v.replace(/[^\d,]/g, ''); if (!raw) return NOM.tip(el);
    const neg = /^\s*[-−]/.test(v), [bulat, des] = raw.split(','), baru = (neg ? '-' : '') + (bulat ? (+bulat).toLocaleString('id-ID') : '0') + (des != null ? ',' + des.slice(0, 2) : '');
    if (baru !== v) { el.value = baru; let n = 0, p = 0; while (p < baru.length && n < nSeb) { if (/[\d,]/.test(baru[p])) n++; p++; } try { el.setSelectionRange(p, p); } catch (e) {} }
    NOM.tip(el); },
  tip(el) { let t = el.parentElement.querySelector('.kvt-tip'); if (!NOM.ekspresi(el.value)) { if (document.activeElement === el && !el.value.trim()) { if (!t) { t = document.createElement('small'); t.className = 'kvt-tip kvt-tip0'; el.insertAdjacentElement('afterend', t); } t.textContent = 'bisa dihitung: 50.000+25.000 · 3x45.000'; } else if (t) t.remove(); return; } const v = NOM.hitung(el.value); if (t) t.classList.remove('kvt-tip0');
    if (!t) { t = document.createElement('small'); t.className = 'kvt-tip'; el.insertAdjacentElement('afterend', t); } t.textContent = isNaN(v) ? '…' : '= ' + NOM.fmt(v); },
  selesai(el) { const t0 = el.parentElement && el.parentElement.querySelector('.kvt-tip0'); if (t0) t0.remove(); if (!NOM.ekspresi(el.value)) return; const v = NOM.hitung(el.value); if (isNaN(v)) return; el.value = NOM.fmt(v); NOM.tip(el); }
};
const nomT = (attr, sen, ph) => '<input type="text" inputmode="decimal" class="kv-angka kvt-nom" title="Bisa dihitung, mis. 50.000+25.000 atau 3x45.000" ' + attr + ' value="' + esc(sen ? nomIsi(sen) : '') + '" placeholder="' + (ph || '0') + '" autocomplete="off">';

/* ---------- keadaan layar ---------- */
/* di Kategorikan (ui-r.js) saringan, pilihan, dan kelompoknya sendiri; tombol & kotaknya sama */
const tF = () => rvHal() ? (S.rf = S.rf || KVT.F0()) : (S.tf = S.tf ? (S.tf.pinjs && S.tf.tags ? S.tf : Object.assign(KVT.F0(), S.tf)) : KVT.F0()), tSel = () => (rvHal() ? (S.tSelR = S.tSelR || new Set()) : (S.tSel = S.tSel || new Set())), tG = () => (rvHal() ? (S.rGrup == null ? 'merch' : S.rGrup) : S.tGrup);
const tSaring = (o, kec) => rvHal() ? rvSaringT(o, kec) : KVT.saring(S.D, Object.assign({}, tF(), { yms: periodeY() }, o), kec);
const HAL_T = 100;
const IKT = { bukti: SVG('<path d="M21 12.5 12.6 21a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.7 3.7 0 0 1 5.2 5.2l-8.5 8.5a1.8 1.8 0 0 1-2.6-2.6l7.8-7.8"/>', 15), tambah: SVG('<path d="M12 5v14M5 12h14"/>', 16), saring: SVG('<path d="M3 5h18l-7 9v5l-4 2v-7z"/>', 14), salin: SVG('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>', 14) };
const HARI_T = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], hariT = (t) => HARI_T[new Date(t + 'T00:00:00').getDay()];
const DIM_T = [['akun', 'Akun'], ['kat', 'Kategori'], ['sub', 'Subkategori'], ['angIds', 'Subjek'], ['merchs', 'Merchant'], ['pinjs', 'Pinjaman'], ['tags', 'Tag'], ['status', 'Status'], ['nominal', 'Nominal']];
const pillSt = (st, w) => { const x = KVT.STATUS[st]; return badge(x[0], x[1], x[2], '', x[3], w == null ? 1 : w); };
/* belanja lewat perantara yang isinya belum diketahui: cocok dengan koran, tetapi kategorinya belum benar → jangan berlabel Terverifikasi */
const stT = (o, w) => (o.st === 'koran' && !rvHal() && o.rows.some((t) => KVC.isDr(S.D, t.angId)) ? badge('…', 'Belum dirinci', 'kuning', '', 'Nominalnya cocok dengan koran; isinya belum diketahui; pilih kategorinya, atau tambahkan Pelengkap', w == null ? 1 : w) : pillSt(o.st, w));
const pindahDua = (o) => { const t = o.t, k = t.pos === 'Keluar'; return [k ? t.akun : t.akunPindah || '?', k ? t.akunPindah || '?' : t.akun]; };
function judulT(o) {
  const D = S.D, t = o.t, k = KVT.katDi(D, t);
  if (t.pindah) { const [a, b] = pindahDua(o); return { ik: '<span class="ico l" style="background:var(--color-text-muted)">⇄</span>', j: esc(a) + ' → ' + esc(b), s: esc(KVM.remarkPindah(D, t)) + (t.biaya ? ' · biaya ' + rp(t.biaya) : ''), ik2: '' }; }
  if (o.parts) { const kats = [...new Set(o.parts.map((x) => KVT.katDi(D, x).kat))]; return { ik: ikLogo(t, 36) || ico(kats.length === 1 ? kats[0] : '').replace('class="ico"', 'class="ico l"'), j: kats.length === 1 ? esc(kats[0]) : 'Beberapa kategori', s: 'dipecah ' + o.parts.length + ' · ' + esc([...new Set(o.parts.map((x) => KVT.katDi(D, x).subj))].join(', ')) }; }
  return { ik: ikLogo(t, 36) || ico(k.kat).replace('class="ico"', 'class="ico l"'), j: k.subj ? esc(k.subj + (k.obj ? ' · ' + k.obj : '')) : '<span class="t-err">Tanpa subjek</span>', s: esc([k.kat, k.sub && k.sub !== k.subj ? k.sub : ''].filter(Boolean).join(' › ')) };
}
const jmlT = (o) => '<b class="num ' + (o.jenis === 'Pindah' ? 't-muted' : o.jenis === 'Masuk' ? 'kv4-plus' : 'kv4-min') + '">' + (o.jenis === 'Pindah' ? '' : o.jenis === 'Masuk' ? '+' : '−') + rp(o.jml) + '</b>';

/* ---------- saringan di bilah kedua ---------- */
const nmV = (k, v) => (k === 'pinjs' ? ((S.D.pinj.find((p) => p.id === v) || {}).nama || v) : k === 'angIds' ? (S.D.angBy[v] ? rinNama(S.D.angBy[v]) : v) : k === 'sub' ? v.split('|')[1] || v.split('|')[0] : k === 'tags' ? '#' + v : k === 'status' ? (KVT.STATUS[v] || [])[1] || KVT.TANDA[v] : v);
const tagT = (t) => tagKl(t) + KVT.tagL(t.tag).map((x) => '<span class="kvt-tag">#' + esc(x) + '</span>').join('');
/* isian Tag: kata dipisah spasi/koma, dengan tag yang pernah dipakai sebagai tombol */
const fTag = (key, v, dis) => { const ada = new Set(KVT.tagL(v)), L = KVT.semuaTag(S.D).filter((x) => !ada.has(x)).slice(0, 6); return fTd('Tag', '<input type="text" data-i="' + key + '" data-n="tag" value="' + esc(v || '') + '" placeholder="mis. mudik2026 kantor" aria-label="Tag" autocomplete="off" autocapitalize="none"' + (dis || '') + '>' + (L.length && !dis ? '<span class="kvt-tagp">' + L.map((x) => '<button class="kvt-tag" data-a="tagIsi" data-k="' + key + '" data-v="' + esc(x) + '">#' + esc(x) + '</button>').join('') + '</span>' : '') + '<small class="t-muted">hanya untuk pencarian, tidak masuk anggaran</small>', 'kv4-span'); };
function chipT() {
  const f = tF(), L = [], x = (k) => 'data-a="tLepas" data-v="' + k + '"', b = (k) => 'data-a="tDim" data-v="' + k + '"';
  if (f.alur) L.push(chipN('Alur', KVW.LABEL[f.alur], '', x('alur')));
  if (f.ids.length) L.push(chipN('Notifikasi', f.ids.length + ' transaksi', '', x('ids'))); if (f.jenis !== 'Semua') L.push(chipN('Jenis', f.jenis, '', 'data-a="tJenis" data-v="Semua"'));
  DIM_T.forEach(([k, lab]) => { if (k === 'nominal') { if (f.min || f.max) L.push(chipN(lab, [f.min && '≥ ' + f.min, f.max && '≤ ' + f.max].filter(Boolean).join(' · '), b(k), x(k))); } else if (f[k].length) L.push(chipN(lab, f[k].length > 2 ? f[k].length + ' dipilih' : f[k].map((v) => nmV(k, v)).join(', '), b(k), x(k))); });
  if (f.q) L.push(chipN('Cari', f.q, '', x('q'))); return L;
}
const dimT = () => (S.D.ang.some((a) => a.sub && !KVK.tetap(a)) ? DIM_T : DIM_T.filter((d) => d[0] !== 'sub'));   // kategori baru tidak punya Subkategori
const saringT = (hp) => { const f = tF(), n = DIM_T.filter(([k]) => (k === 'nominal' ? f.min || f.max : f[k].length)).length;
  return (hp ? '' : '<span class="kv-seg">' + ['Semua', 'Keluar', 'Masuk', 'Pindah'].map((j) => '<button class="' + (f.jenis === j ? 'on' : '') + '" data-a="tJenis" data-v="' + j + '">' + j + '</button>').join('') + '</span>') +
    '<span class="kvt-sw"><button class="btn kvt-tambah' + (n ? ' kvn-fon' : '') + '" data-a="tDim" data-v="" aria-haspopup="dialog" aria-expanded="' + !!S.tDim + '">' + IKT.saring + ' Saring ▾</button>' + (S.tDim ? vDimT() : '') + '</span>' +
    '<span class="kvt-sw kvt-grw"><button class="btn kvt-tambah' + (tG() && !(rvHal() && tG() === 'merch') ? ' kvn-fon' : '') + '" data-a="tGrupPop" aria-haspopup="menu" aria-expanded="' + !!S.tGrupPop + '">' + SVG('<path d="M4 6h16M4 12h10M4 18h6"/>', 15) + ' Kelompok' + (tG() ? ': ' + (GRUP_T.concat([GRUP_K]).find((g) => g[0] === tG()) || ['', ''])[1] : '') + ' ▾</button>' + (S.tGrupPop ? vGrupPop() : '') + '</span>'; }
/* Kelompok: popover berbentuk sama dengan Saring */
function vGrupPop() {
  return '<div class="kvt-pop kvt-grpop" role="menu" aria-label="Kelompokkan per"><div class="kvt-poph"><b>Kelompokkan per</b><button class="btn pri" data-a="tGrupPop">Selesai</button></div><div class="kvt-dims">' +
    GRUP_T.concat(rvHal() && S.trx.doc === '*' ? [GRUP_K] : []).map(([k, lab]) => { const on = (tG() || '') === k; return '<button role="menuitemradio" aria-checked="' + on + '" class="' + (on ? 'on' : '') + '" data-a="tGrupPilih" data-v="' + k + '"><span>' + lab + '</span>' + (on ? '<b class="kvt-grok">✓</b>' : '') + '</button>'; }).join('') + '</div></div>';
};

/* ---------- alur uang, satu baris (logika kvw.js): angkanya selalu sebulan penuh, klik = saring ---------- */
const alurKurang = (o) => (o.kurang.length ? 'Koran belum lengkap: ' + o.kurang.map((k) => esc(k.akun) + ' baru sampai ' + tglPendek(k.sampai)).join(', ') + '. Saldonya masih perkiraan.' : '');
/* yang tidak masuk baris utama, hanya ditulis bila ada. f = format angka */
function alurCatatan(o, f) {
  const td = (v) => (v > 0 ? '+' : '−') + f(Math.abs(v)), L = [];
  if (o.belum || o.nBelum) L.push('<button class="kvg-link" data-a="notifBuka">' + (o.nBelum || '') + ' baris koran belum dikategorikan ' + td(o.belum) + ' ›</button>');
  if (o.pindah) L.push('<span>pindah ke akun di luar saldo ' + td(-o.pindah) + '</span>'); if (o.adj) L.push('<span>penyesuaian saldo m-banking ' + td(o.adj) + '</span>');
  if (o.geser) L.push(o.geserL.length ? '<button class="kvg-link" data-a="alurGeser" title="Tanggalnya di luar bulan ini tetapi dihitung di sini, atau sebaliknya">selisih ' + td(o.geser) + ' dari ' + o.geserL.length + ' transaksi yang dihitung di bulan lain ›</button>' : '<span>selisih ' + td(o.geser) + ' dari talangan atau akun di luar saldo</span>');
  const k = alurKurang(o); if (k) L.push('<span>' + k + '</span>'); return L.length ? '<p class="kvw-k">' + L.join('') + '</p>' : '';
}
const alurBulan = () => { const D = S.D, Th = tahunAktif().thn; return S.bln ? [yaAktif()] : [...new Set(D.trx.map((t) => t.bln))].filter((m) => m && m.slice(0, 4) === Th && m <= KV.ymAng(MZ.hariIni())).sort(); };
function vAlurT() {
  const Y = alurBulan(), o = Y.length ? KVW.alur(S.D, X.saldo, Y, MZ.hariIni()) : null; if (!o) return ''; const f = tF(), t = (x) => esc(MZ.tglLabel(x).replace(/ \d{4}$/, ''));
  const dua = (...L) => L.filter((x) => x[1]).map((x) => x[0] + ' ' + rpB(x[1])).join(' · ');
  const sel = (k, lab, v, c, ket) => { const on = !!k && f.alur === k; return '<button class="kvw-s' + (on ? ' on' : '') + (k ? '' : ' kvw-u') + '" ' + (k ? 'data-a="tAlur" data-v="' + k + '" aria-pressed="' + on + '" title="' + (on ? 'Tampilkan semua' : 'Saring: ' + lab.toLowerCase()) + '"' : 'data-a="hKe" data-v="akun" title="Lihat saldo per akun"') + '><span>' + lab + '</span><b class="num ' + c + '">' + rpB(v) + '</b><small>' + (ket || '&nbsp;') + '</small></button>'; };
  return '<div class="kvw-b">' + sel('', 'Saldo awal', o.awal, '', t(o.sb)) + '<i>+</i>' + sel('masuk', 'Masuk', o.masuk, 'kv4-plus', 'gaji, klaim, lainnya') + '<i>+</i>' + sel('hutang', 'Hutang baru', o.hutang, 't-warn', dua(['kartu', o.hKartu], ['pribadi', o.hPribadi])) +
    '<i>−</i>' + sel('keluar', 'Keluar', o.keluar + o.biaya, 'kv4-min', dua(['dari saldo', o.kDompet], ['kartu', o.kKartu], ['ditalangi', o.kLain], ['biaya transfer', o.biaya])) + '<i>−</i>' + sel('bayar', 'Bayar hutang', o.bayar, '', dua(['kartu', o.bKartu], ['pribadi', o.bPribadi])) + '<i>=</i>' + sel('', o.jalan ? 'Saldo sekarang' : 'Saldo akhir', o.akhir, '', t(o.b)) + '</div>' + alurCatatan(o, rpB);
}

/* ---------- halaman ---------- */
function vTransaksi() {
  if (S.tRin === 'cek') return vPerluCek();
  if (S.tRin === 'klaim') return vKlaim();
  if (S.tRin) return vPelengkap();
  const D = S.D, f = tF(), hp = diHP2(), sp = lebarLayar() < 1180, L0 = tSaring({}, 'jenis'), L1 = f.jenis === 'Semua' ? L0 : L0.filter((o) => o.jenis === f.jenis), A0 = KVT.arus(D, L1);
  // kelompok (merchant / akun / kategori / subjek / orang) A–Z, '~' di akhir; di dalamnya tetap urutan kolom yang dipilih
  if (S.tGrup === true) S.tGrup = 'merch';   // simpanan lama (Per merchant)
  const tAsc = f.urut === 'tgl+' ? 1 : -1;   // kelompok Tanggal: terbaru dulu, kecuali kolom tanggal diurut naik
  const L = S.tGrup ? L1.map((o, i) => ({ o, i, k: gKey(o.t) })).sort((a, b) => (S.tGrup === 'tgl' ? tAsc * a.k.localeCompare(b.k) : (a.k[0] === '~') - (b.k[0] === '~') || a.k.localeCompare(b.k, 'id', { sensitivity: 'base' })) || a.i - b.i).map((x) => x.o) : L1;
  const bul = S.bln ? MZ.ymLabel(yaAktif()) : 'semua bulan ' + tahunAktif().thn;
  const aktif = chipT().length > 0;
  let h = izinGB() + '<section class="kv5-rvtop kvt-top"><div class="kv5-r1"><div class="kv5-id kvt-id"><b>Transaksi</b><small class="t-muted">' + esc(bul) + ' · ' + L.length + ' transaksi' + (aktif ? ' tersaring' + [A0.masuk ? ' · masuk ' + rpB(A0.masuk) : '', A0.keluar ? ' · keluar ' + rpB(A0.keluar) : '', A0.pindah ? ' · pindah ' + rpB(A0.pindah) : ''].join('') : '') + '</small></div>' + segRin() +
    drTombol() + (hp ? '' : '<button class="btn kvt-rinci' + (S.tRinci ? ' on' : '') + '" data-a="tRinci" aria-expanded="' + !!S.tRinci + '">Ringkasan ' + (S.tRinci ? '▴' : '▾') + '</button>') + '</div>' + vAlurT() +
    (hp ? '<span class="kv-seg kvw-jn">' + ['Semua', 'Keluar', 'Masuk', 'Pindah'].map((j) => '<button class="' + (f.jenis === j ? 'on' : '') + '" data-a="tJenis" data-v="' + j + '">' + j + '</button>').join('') + '</span>' : '') + '</section>';
  if (S.tRinci && !hp) h += vRinciT(L0);
  const nH = Math.max(1, Math.ceil(L.length / HAL_T)), semuaH = S.tHal === -1 && nH > 1; if (!semuaH) S.tHal = Math.min(Math.max(0, S.tHal || 0), nH - 1); const tampil = semuaH ? L : L.slice(S.tHal * HAL_T, (S.tHal + 1) * HAL_T);
  S.tNav = L.map((o) => o.t.id);
  const pager = nH > 1 ? '<div class="kvt-pager">' + (semuaH ? '<span class="t-muted">Semua ' + L.length + ' transaksi</span><button class="btn" data-a="tSemua" data-v="0">Per ' + HAL_T + '</button>' : '<span class="t-muted">' + (S.tHal * HAL_T + 1) + '–' + (S.tHal * HAL_T + tampil.length) + ' dari ' + L.length + '</span><button class="ib" data-a="tHal" data-v="-1"' + (S.tHal ? '' : ' disabled') + ' aria-label="Halaman sebelumnya">‹</button><button class="ib" data-a="tHal" data-v="1"' + (S.tHal < nH - 1 ? '' : ' disabled') + ' aria-label="Halaman berikutnya">›</button><button class="btn" data-a="tSemua" data-v="1">Tampilkan semua ' + L.length + '</button>') + '</div>' : '';
  const kosong = '<div class="empty">' + (aktif ? 'Tidak ada transaksi yang cocok dengan saringan.' : 'Belum ada transaksi di ' + esc(bul) + '.') + (aktif ? ' <button class="btn" data-a="tReset">Hapus saringan</button>' : ' <button class="btn pri" data-a="cBuka">' + IKT.tambah + ' Catat transaksi</button>') + '</div>';
  const grup = S.tGrup ? mGrup(L) : null;   // ringkasan & id per kelompok dihitung dari SEMUA baris (bukan hanya halaman ini)
  // "Tampilkan semua": hanya baris di sekitar posisi gulir yang dibuat (jendela), sisanya ruang kosong setinggi barisnya
  const W = semuaH ? tJendela(tampil.length) : { a: 0, b: tampil.length, H: 0 }, isi = tampil.slice(W.a, W.b), ruang = (n, tr) => (n > 0 ? (tr ? '<tr class="kvt-ruang" aria-hidden="true"><td colspan="' + (sp ? 7 : 8) + '" style="height:' + Math.round(n * W.H) + 'px"></td></tr>' : '<div class="kvt-ruang" aria-hidden="true" style="height:' + Math.round(n * W.H) + 'px"></div>') : '');
  if (hp) return h + (L.length ? ruang(W.a) + vTrxHP(isi, grup) + ruang(tampil.length - W.b) : '<section class="card">' + kosong + '</section>') + pager;
  const sel = tSel(), ada = new Set(D.trx.map((t) => t.id)); [...sel].forEach((id) => { if (!ada.has(id)) sel.delete(id); });
  const semua = tampil.length && tampil.every((o) => o.rows.every((t) => sel.has(t.id)));
  const th = (k, lab, c) => { const u = f.urut, on = u.startsWith(k); return '<th class="' + (c || '') + (on ? ' kvt-on' : '') + '" aria-sort="' + (on ? (/-$/.test(u) ? 'descending' : 'ascending') : 'none') + '"><button class="kvt-th" data-a="tUrut" data-v="' + k + '">' + lab + ' <i>' + (on ? (/-$/.test(u) ? '↓' : '↑') : '↕') + '</i></button></th>'; };
  const baris = (o) => {
    const t = o.t, J = judulT(o), p = o.rows.every((x) => sel.has(x.id)), ids = o.rows.map((x) => x.id).join(','), buka = o.parts && (S.tPx || {})[t.id], sebagian = o.parts && o.cocok.length < o.parts.length;
    const tanda = o.tanda.filter((x) => x !== 'bukti').map((x) => badge('!', KVT.TANDA[x], 'merah', '', '', 1)).join('');
    const nb = o.rows.reduce((s, x) => s + daftarBukti(x.bukti).length, 0), tb = o.rows.find((x) => x.bukti);
    const foto = fotoT(o, 34); let r = '<tr class="click kvt-r' + (p ? ' pilih' : '') + (S.tU && o.rows.some((x) => x.id === S.tU.id) ? ' sel' : '') + '" data-a="tBuka" data-v="' + esc(t.id) + '"><td><button class="cbx' + (p ? ' on' : '') + '" data-a="tPilih" data-v="' + esc(ids) + '" aria-label="Pilih transaksi" aria-pressed="' + p + '"></button></td>' +
      '<td class="kvt-tgl"><b>' + tglPendek(t.tgl) + '</b><small>' + hariT(t.tgl) + '</small></td>' +
      '<td><span class="kvt-j">' + J.ik + '<span class="kvt-jt"><b class="ell">' + J.j + '</b><small class="ell">' + [J.s, t.merch ? esc(t.merch) : '', sp && !t.pindah ? esc(t.akun) : '', tagBln(t), tagT(t)].filter(Boolean).join(' · ') + '</small></span>' + (o.parts ? '<button class="kvt-px" data-a="tPx" data-v="' + esc(t.id) + '" aria-expanded="' + !!buka + '" title="Lihat pecahan">' + (sebagian ? o.cocok.length + '/' : '') + o.parts.length + ' ' + (buka ? '▴' : '▾') + '</button>' : '') + (foto ? '<span class="kvi-kanan">' + foto + '</span>' : '') + '</span></td>' +
      '<td class="kv-cb"><span title="' + esc(t.cb) + '">' + (t.cb ? esc(KV.rapi(t.cb)) : '<span class="t-faint">catatan manual</span>') + '</span>' + (KVT.polos(t.ket) ? '<span class="sm t-muted">' + esc(KVT.polos(t.ket)) + '</span>' : '') + '</td>' +
      (sp ? '' : '<td><span class="kvt-ak">' + (t.pindah ? pindahDua(o).map((a) => logoAkun(a, 26)).join('<i>→</i>') : logoAkun(t.akun, 26) + '<span class="ell">' + esc(t.akun) + '</span>') + '</span></td>') +
      '<td class="r">' + jmlT(o) + '</td><td class="kvt-st">' + stT(o) + tanda + '</td><td>' + (nb ? '<button class="ib kvt-bk" data-a="bkLihat" data-v="' + esc(tb.id) + '|0" title="Lihat bukti' + (nb > 1 ? ' (' + nb + ')' : '') + '" aria-label="Lihat bukti">' + IKT.bukti + '</button>' : '') + '</td></tr>';
    if (buka) r += o.parts.map((x, i) => { const k = KVT.katDi(D, x); return '<tr class="click kvt-part' + (sebagian && o.cocok.includes(x) ? ' hit' : '') + '" data-a="tBuka" data-v="' + esc(x.id) + '"><td></td><td class="r t-muted">' + (i + 1) + '/' + o.parts.length + '</td><td><b>' + esc(k.subj + (k.obj ? ' · ' + k.obj : '')) + '</b> <small class="t-muted">' + esc(k.kat) + '</small>' + (fotoO(k.obj, 22) ? '<span class="kvi-kanan" style="float:right">' + fotoO(k.obj, 22) + '</span>' : '') + '</td><td></td>' + (sp ? '' : '<td></td>') + '<td class="r num">' + rp(x.jml) + '</td><td colspan="2"></td></tr>'; }).join('');
    return r;
  };
  h += '<section class="card kv3-koran"><div class="tbsc"><table class="tb kv3-ktb kvt-tb"><colgroup><col style="width:40px"><col style="width:86px"><col style="width:' + (sp ? 36 : 30) + '%"><col>' + (sp ? '' : '<col style="width:150px">') + '<col style="width:' + (sp ? 130 : 142) + 'px"><col style="width:' + (sp ? 148 : 168) + 'px"><col style="width:42px"></colgroup>' +
    '<thead><tr><th><button class="cbx' + (semua ? ' on' : '') + '" data-a="tPilihHal" aria-label="Pilih semua di halaman ini"></button></th>' + th('tgl', 'Tgl') + th('kat', 'Transaksi') + '<th>Catatan bank · keterangan</th>' + (sp ? '' : th('akun', 'Akun')) + th('jml', 'Jumlah', 'r') + '<th>Status</th><th></th></tr></thead><tbody class="' + (S.anim.data ? 'kv-ganti' : '') + '">' +
    ruang(W.a, 1) + isi.map((o, j) => { const i = W.a + j; return (grup && (j === 0 || gKey(tampil[i - 1].t) !== gKey(o.t)) ? mKepala(grup[gKey(o.t)], sp ? 7 : 8, sel) : '') + baris(o); }).join('') + ruang(tampil.length - W.b, 1) + '</tbody></table>' + (L.length ? '' : kosong) + '</div>' + pager + '</section>';
  if (sel.size) h += vMassalT();
  return h;
}
/* kelompok: Merchant · Akun · Kategori · Subjek · Orang. Kunci diawali '~' = di akhir (pindah, tanpa merchant, dst.) */
const GRUP_T = [['', 'Tanpa kelompok'], ['tgl', 'Tanggal'], ['merch', 'Merchant'], ['akun', 'Akun'], ['kat', 'Kategori'], ['subj', 'Subjek'], ['orang', 'Orang / penerima']];
const GRUP_K = ['koran', 'Bulan koran'];
const orangT = (t) => { const D = S.D, p = t.idPinjaman && D.pinj.find((x) => x.id === t.idPinjaman); if (p) return p.nama; const k = t.cb && KVL.kenal(D, t.cb, t.tgl); if (k) return k.p.nama;
  return t.merch && ATURAN.RE.TRANSFER.test(t.cb || '') && !t.pindah ? t.merch.trim() : ''; };
const gKey = (t) => { const D = S.D, g = tG(), a = D.angBy[t.angId] || {};
  if (g === 'akun') return t.akun;
  if (g === 'tgl') return t.tgl;
  if (t.pindah) return '~ Pindah antar akun';
  if (g === 'kat') return a.kat || '~ (tanpa kategori)';
  if (g === 'subj') return a.subj ? a.kat + ' › ' + a.subj : '~ (tanpa subjek)';
  if (g === 'orang') return orangT(t) || '~ (bukan transfer ke orang)';
  return t.merch ? t.merch.trim() : '~ (tanpa merchant)'; };
const mKey = gKey;
function mGrup(L) { const G = {}; L.forEach((o) => { const t = o.t, k = gKey(t), a = S.D.angBy[t.angId] || {}, g = G[k] = G[k] || { k, n: 0, masuk: 0, keluar: 0, ids: [], merch: S.tGrup === 'merch' && !t.pindah ? t.merch || '' : '', akun: S.tGrup === 'akun' ? t.akun : '', kat: S.tGrup === 'kat' && !t.pindah ? a.kat || '' : '', angId: S.tGrup === 'subj' && !t.pindah ? t.angId || '' : '' };
  g.n++; o.rows.forEach((x) => g.ids.push(x.id)); if (o.jenis === 'Masuk') g.masuk += t.jml; else if (o.jenis === 'Keluar') g.keluar += o.rows.reduce((s, x) => s + x.bersih, 0); }); return G; }
function mKepala(g, kol, sel) {
  const f = tF(), nm = S.tGrup === 'tgl' ? hariT(g.k) + ', ' + MZ.tglLabel(g.k) : g.k.replace(/^~ /, ''), pil = sel && g.ids.length && g.ids.every((i) => sel.has(i));
  const sar = g.merch ? ['merchs', g.merch] : g.akun ? ['akun', g.akun] : g.kat ? ['kat', g.kat] : g.angId ? ['angIds', g.angId] : null, on = sar && f[sar[0]].length === 1 && f[sar[0]][0] === sar[1];
  const ik = g.merch ? ikLogo({ merch: g.merch }, 22) : g.akun ? logoAkun(g.akun, 22) : '';
  return '<tr class="kvt-mg"><td>' + (sel ? '<button class="cbx' + (pil ? ' on' : '') + '" data-a="tPilihGrup" data-v="' + esc(g.ids.join(',')) + '" aria-label="Pilih semua di kelompok ' + esc(nm) + '" aria-pressed="' + !!pil + '" title="Pilih semua ' + g.n + ' transaksi di kelompok ini"></button>' : '') + '</td><td colspan="' + (kol - 1) + '"><span class="kvt-mgi">' + ik + '<b>' + esc(nm) + '</b><span class="t-muted">' + g.n + ' transaksi</span>' + (g.keluar ? '<b class="num kv4-min">−' + rp(g.keluar) + '</b>' : '') + (g.masuk ? '<b class="num kv4-plus">+' + rp(g.masuk) + '</b>' : '') +
    (sar ? '<button class="kv4-link kvt-link" data-a="tGrupSaring" data-k="' + sar[0] + '" data-v="' + esc(sar[1]) + '">' + (on ? 'lepas saringan' : 'saring ini') + '</button>' : '') + '</span></td></tr>';
}
function vTrxHP(L, grup) {
  let h = '', tgl = '';
  L.forEach((o) => { const t = o.t, J = judulT(o), kk = grup ? gKey(t) : t.tgl;
    if (kk !== tgl) { const g = grup && grup[kk]; h += (tgl ? '</section>' : '') + '<div class="kvt-hh">' + (g && S.tGrup !== 'tgl' ? esc(kk.replace(/^~ /, '')) + ' · ' + g.n + (g.keluar ? ' · −' + rp(g.keluar) : '') : hariT(t.tgl) + ', ' + esc(MZ.tglLabel(t.tgl))) + '</div><section class="card kv2-list">'; tgl = kk; }
    const w = KVT.STATUS[o.st][2], ket = KVT.polos(t.ket) || KV.rapi(t.cb);
    const foto = fotoT({ t, parts: null }, 22); h += '<button class="kvt-hr" data-a="tBuka" data-v="' + esc(t.id) + '"><span class="kvi-hp">' + J.ik + (foto ? '<span class="kvi-kanan">' + foto + '</span>' : '') + '</span><span class="kvt-jt"><b class="ell">' + J.j + '</b><small class="ell">' + [tagBln(t), t.merch ? esc(t.merch) : '', t.pindah ? esc(J.s) : esc(t.akun), tagT(t), ket ? esc(ket) : ''].filter(Boolean).join(' · ') + '</small></span><span class="kvt-hj">' + jmlT(o) + '<small class="' + (w === 'merah' || o.tanda.some((x) => x !== 'bukti') ? 't-err' : w === 'kuning' ? 't-warn' : 't-muted') + '">' + (o.tanda.includes('bukti') ? IKT.bukti : '') + esc(o.tanda.filter((x) => x !== 'bukti').map((x) => KVT.TANDA[x])[0] || KVT.STATUS[o.st][1]) + '</small></span></button>'; });
  return h + (tgl ? '</section>' : '');
}
/* rincian: keluar per kategori · masuk per subkategori · pindah per tujuan; klik = saring */
function vRinciT(L0) {
  const R = KVT.rincian(S.D, L0), f = tF(), NR = 7;
  const kol = (j, judul, dim, w) => { const X1 = R[j], tot = X1.reduce((s, o) => s + o.v, 0), mx = Math.max(1, ...X1.map((o) => o.v)), T = X1.slice(0, NR), sisa = X1.slice(NR);
    return '<div><h3>' + judul + '</h3>' + (X1.length ? T.map((o) => { const on = dim && f[dim].length === 1 && f[dim][0] === o.k; return '<' + (dim ? 'button data-a="tRinciKlik" data-k="' + dim + '" data-j="' + j + '" data-v="' + esc(o.k) + '"' : 'div') + ' class="kvt-rr' + (on ? ' on' : '') + '"><span class="ell">' + esc(o.nm) + ' <small>' + o.n + '×</small></span><b class="num">' + rp(o.v) + '</b><em class="num">' + (S.mask || !tot ? '' : Math.round(o.v / tot * 100) + '%') + '</em><i><u style="width:' + (S.mask ? 0 : o.v / mx * 100).toFixed(1) + '%;background:' + w + '"></u></i></' + (dim ? 'button' : 'div') + '>'; }).join('') +
      (sisa.length ? '<div class="kvt-rr"><span class="t-muted">+ ' + sisa.length + ' lainnya</span><b class="num">' + rp(sisa.reduce((s, o) => s + o.v, 0)) + '</b><em></em></div>' : '') : '<div class="t-faint sm">tidak ada</div>') + '</div>'; };
  const TG = {}; L0.forEach((o) => o.rows.forEach((t) => { if (t.pindah || t.pos !== 'Keluar') return; KVT.tagL(t.tag).forEach((k) => { const z = TG[k] = TG[k] || { k, nm: '#' + k, n: 0, v: 0 }; z.n++; z.v += t.bersih; }); })); R.Tag = Object.values(TG).sort((a, b) => b.v - a.v);
  return '<section class="card pad kvt-rinci-k' + (R.Tag.length ? ' kvz-4' : '') + '">' + (R.Tag.length ? kol('Tag', 'Keluar per tag', 'tags', 'var(--brand-primary)') : '') + kol('Keluar', 'Keluar per kategori', 'kat', 'var(--color-danger)') + kol('Masuk', 'Masuk per subkategori', 'sub', 'var(--color-success)') + kol('Pindah', 'Pindah per tujuan', '', 'var(--color-text-muted)') + '</section>';
}
/* kotak saringan: pilih dimensi → nilai (dengan jumlah barisnya) */
function vDimT() {
  const M = S.tDim, f = tF(); let isi;
  if (!M.dim) isi = '<div class="kvt-dims">' + dimT().map(([k, lab]) => '<button data-a="tDim" data-v="' + k + '"><span>' + lab + '</span>' + ((k === 'nominal' ? f.min || f.max : f[k].length) ? '<b class="pill p-biru">' + (k === 'nominal' ? 'aktif' : f[k].length) + '</b>' : '<span class="t-faint">›</span>') + '</button>').join('') + '</div>';
  else if (M.dim === 'nominal') isi = '<div class="kvt-nomf"><label>Dari<input type="text" inputmode="decimal" class="kv-angka kvt-nom" data-i="tMin" value="' + esc(f.min) + '" placeholder="0"></label><label>Sampai<input type="text" inputmode="decimal" class="kv-angka kvt-nom" data-i="tMax" value="' + esc(f.max) + '" placeholder="tanpa batas"></label></div>';
  else { const q = MZ.norm(M.q || ''), V = KVT.nilaiDim(rvHal() ? rvD(S.trx) : S.D, Object.assign({}, f, { yms: rvHal() ? null : periodeY() }), M.dim).filter((x) => !q || MZ.norm(x.l.join(' ')).indexOf(q) >= 0);
    isi = '<input type="search" class="kvt-dimq" data-i="tDimCari" value="' + esc(M.q || '') + '" placeholder="Cari…" aria-label="Cari nilai saringan">' + '<div class="kvt-vals">' + (V.map((x) => { const on = f[M.dim].includes(x.v); return '<button class="' + (on ? 'on' : '') + '" data-a="tNilai" data-v="' + esc(x.v) + '" aria-pressed="' + on + '"><span class="cbx' + (on ? ' on' : '') + '"></span><span class="kvt-jt"><b class="ell">' + esc(x.l[0]) + '</b>' + (x.l[1] ? '<small class="ell">' + esc(x.l[1]) + '</small>' : '') + '</span><i>' + x.n + '</i></button>'; }).join('') || '<div class="empty">Tidak ada.</div>') + '</div>'; }
  return '<div class="kvt-pop" role="dialog" aria-label="Saringan"><div class="kvt-poph">' + (M.dim ? '<button class="ib" data-a="tDim" data-v="" data-b="1" aria-label="Kembali">‹</button>' : '') + '<b>' + (M.dim ? DIM_T.find((d) => d[0] === M.dim)[1] : 'Saring menurut') + '</b><button class="btn pri" data-a="tDimTutup">Selesai</button></div>' + isi + '</div>';
}

/* ---------- ubah massal ---------- */
const tTerpilih = () => S.D.trx.filter((t) => tSel().has(t.id));
function vMassalT() {
  const D = S.D, T = tTerpilih(), M = S.tM || (S.tM = { aksi: '' }), k = T.filter((t) => !t.pindah && t.pos === 'Keluar'), m = T.filter((t) => !t.pindah && t.pos === 'Masuk'), man = new Set(T.filter((t) => !t.kvId).map((t) => KVT.item(D, t))).size, j = (L) => L.reduce((s, t) => s + t.jml, 0);
  const nSemua = tSaring({}).length, nP = KVT.daftar(D).filter((o) => o.rows.some((t) => tSel().has(t.id))).length, pos = k.length && m.length ? '' : m.length ? 'Masuk' : k.length ? 'Keluar' : '';
  const b = (a, lab) => '<button class="btn' + (M.aksi === a ? ' pri' : '') + '" data-a="tmAksi" data-v="' + a + '">' + lab + '</button>', sjT = new Set(T.map((t) => (D.angBy[t.angId] || {}).subj).filter(Boolean)), objs = [...new Set(D.ang.filter((a) => sjT.has(a.subj)).map((a) => a.obj).filter(Boolean))].sort();   // hanya objek subjek terpilih; nama baru = baris Anggaran baru
  const dl = (id, L) => '<datalist id="' + id + '">' + L.map((x) => '<option value="' + esc(x) + '"></option>').join('') + '</datalist>';
  let isi = '';
  if (M.aksi === 'subjek') isi = pos ? pemilih('tMass', 0, pos, M.v || '', '', 340, 'pecah', '— pilih kategori —') + '<button class="btn pri" data-a="tmJalan"' + (M.v ? '' : ' disabled') + '>Terapkan</button>' : '<span class="t-warn">Pilihan berisi uang masuk dan keluar sekaligus. Pilih yang searah, atau saring dulu Keluar/Masuk.</span>';
  if (M.aksi === 'subjek' && pos && M.v && MZ.subjPinjaman(D.angBy[M.v.slice(2)] || {})) { const jn = MZ.jenisPinjaman(D.angBy[M.v.slice(2)]); isi += '<label class="kvt-mpj">Pinjaman <select data-i="tmPinj"><option value="">' + (M.pinj == null ? '— tebak dari merchant —' : '— tidak ditautkan —') + '</option>' + D.pinj.filter((p) => p.jenis === jn).map((p) => '<option value="' + esc(p.id) + '"' + (M.pinj === p.id ? ' selected' : '') + '>' + esc(p.nama) + '</option>').join('') + '</select></label>'; }
  if (M.aksi === 'pinj') isi = '<select data-i="tmPinj" aria-label="Pinjaman"><option value="">— lepas dari pinjaman —</option>' + ['Hutang', 'Piutang'].map((j) => { const L = D.pinj.filter((p) => p.jenis === j); return L.length ? '<optgroup label="' + j + '">' + L.map((p) => '<option value="' + esc(p.id) + '"' + (M.pinj === p.id ? ' selected' : '') + '>' + esc(p.nama) + '</option>').join('') + '</optgroup>' : ''; }).join('') + '</select><span class="t-muted kvt-mket">' + (M.pinj ? 'subjek yang bukan subjek pinjaman ikut diganti (Terima/Bayar sesuai arah)' : 'tautan pinjaman dihapus, kategori tetap') + '</span><button class="btn pri" data-a="tmJalan">Terapkan</button>';
  if (M.aksi === 'pindah') isi = '<select data-i="tmAkun" aria-label="Akun tujuan"><option value="">— pindah ke akun… —</option>' + optAkun(M.akun || '') + '</select><span class="t-muted kvt-mket">baris koran ditandai pindah; pasangannya disambungkan otomatis (kalau koran akun tujuan belum ada: menunggu)</span><button class="btn pri" data-a="tmJalan"' + (M.akun ? '' : ' disabled') + '>Terapkan</button>';
  if (M.aksi === 'objek') isi = dl('kvt-dlo', objs) + '<input type="text" data-i="tmTeks" list="kvt-dlo" value="' + esc(M.teks || '') + '" placeholder="Objek (kosong = tanpa objek · nama baru = baris Anggaran baru)" aria-label="Objek"><button class="btn pri" data-a="tmJalan">Terapkan</button>';
  if (M.aksi === 'merch') isi = dl('kvt-dlm', tMerchL()) + '<input type="text" data-i="tmTeks" list="kvt-dlm" value="' + esc(M.teks || '') + '" placeholder="Merchant (kosong = hapus merchant)" aria-label="Merchant"><button class="btn pri" data-a="tmJalan">Terapkan</button>';
  if (M.aksi === 'tag') isi = dl('kvt-dltg', KVT.semuaTag(D)) + '<input type="text" data-i="tmTeks" list="kvt-dltg" value="' + esc(M.teks || '') + '" placeholder="Tag, dipisah spasi" aria-label="Tag" autocapitalize="none"><span class="kv-seg"><button class="' + (M.tambah ? 'on' : '') + '" data-a="tmTambah" data-v="1">Tambahkan</button><button class="' + (M.tambah ? '' : 'on') + '" data-a="tmTambah" data-v="">Ganti</button></span><button class="btn pri" data-a="tmJalan">Terapkan</button>';
  if (M.aksi === 'klaim') isi = '<select data-i="tmKlaim" aria-label="Klaim">' + optKl(M.klaim || '', '— lepas dari klaim —') + '</select>' + (M.klaim === '+' ? '<input type="text" data-i="tmTeks" value="' + esc(M.teks || '') + '" placeholder="Nama klaim, mis. Dinas Surabaya Maret" aria-label="Nama klaim baru">' : '') + '<button class="btn pri" data-a="tmJalan">Terapkan</button>';
  if (M.aksi === 'ket') isi = '<input type="text" data-i="tmTeks" value="' + esc(M.teks || '') + '" placeholder="Keterangan" aria-label="Keterangan"><span class="kv-seg"><button class="' + (M.tambah ? '' : 'on') + '" data-a="tmTambah" data-v="">Ganti</button><button class="' + (M.tambah ? 'on' : '') + '" data-a="tmTambah" data-v="1">Tambahkan</button></span><button class="btn pri" data-a="tmJalan">Terapkan</button>';
  return '<section class="card pad kv-simpan kvt-massal"><span><b>' + nP + ' dipilih</b>' + (k.length ? ' <span class="num kv4-min">−' + rp(j(k)) + '</span>' : '') + (m.length ? ' <span class="num kv4-plus">+' + rp(j(m)) + '</span>' : '') + (nP < nSemua ? ' <button class="kv4-link kvt-link" data-a="tPilihSemua">pilih semua ' + nSemua + '</button>' : '') + '</span>' +
    '<span class="kv-kanan">' + b('subjek', 'Kategori') + b('objek', 'Objek') + b('merch', 'Merchant') + b('ket', 'Keterangan') + b('tag', 'Tag') + b('klaim', 'Klaim') + (D.pinj.length ? b('pinj', 'Pinjaman') : '') + b('pindah', 'Pindah ke akun') + '<button class="btn kvt-bahaya" data-a="tmHapus"' + (man ? '' : ' disabled title="Baris dari koran tidak bisa dihapus"') + '>Hapus' + (man ? ' ' + man + ' manual' : '') + '</button><button class="btn" data-a="tBatalPilih">Batal</button></span>' + (isi ? '<div class="kvt-missi">' + isi + '</div>' : '') + '</section>';
}
const tMerchL = () => [...new Set(S.D.merch.map((m) => m.nama).concat(S.D.trx.map((t) => t.merch)).filter(Boolean))].sort((x, y) => x.localeCompare(y, 'id'));
const lewatT = (w) => [w.kunci && w.kunci + ' di bulan terkunci', w.pindah && w.pindah + ' pindah', w.arah && w.arah + ' arahnya beda', w.subjek && w.subjek + ' tanpa subjek', w.koran && w.koran + ' dari koran', w.pasangan && w.pasangan + ' sisi lawan dari koran', w.manual && w.manual + ' catatan manual (ubah satu per satu)', w.pecahan && w.pecahan + ' dipecah', w.sama && w.sama + ' sudah di akun itu', w.sudah && w.sudah + ' sudah pindah ke akun itu'].filter(Boolean).join(', ');

/* ---------- laci ubah ---------- */
function tMulai(id) {
  const D = S.D, t = KVT.cari(D, id); if (!t) return null; const P = KVT.pecahan(D, t);
  const N = { pd: t.pindah ? t.angId || '' : '', v: t.pindah ? 'P:' + t.akunPindah : t.angId && D.angBy[t.angId] ? 'A:' + t.angId : '', merch: t.merch || '', ket: KVT.polos(t.ket), tag: t.tag || '', klaim: t.klaim || '', klBaru: '', pinj: t.idPinjaman || '', tgl: t.tgl, akun: t.akun, jml: t.jml, biaya: t.biaya || 0, bln: t.bln === KV.ymAng(t.tgl) ? '' : t.bln, bagian: P ? P.map((x) => ({ angId: x.angId, jml: x.jml, pinj: x.idPinjaman || '' })) : null };
  // laci transaksi harus kelihatan walau dibuka dari panel lonceng (mis. "Salah kategori? Buka")
  S.tU = { id: P ? P[0].id : id, N, N0: JSON.stringify(N) }; S.pk = null; S.notif = false; return S.tU;
}
const tKotor = () => !!S.tU && JSON.stringify(S.tU.N) !== S.tU.N0;
async function tTinggalkan() { return !tKotor() || await tanya('Tutup tanpa menyimpan?', 'Perubahan di laci ini belum disimpan.', 'Tutup', true); }
const fT = (l, isi, cat, cls) => '<label class="kv4-f' + (cls ? ' ' + cls : '') + '"><span>' + l + '</span>' + isi + (cat ? '<small class="t-muted">' + cat + '</small>' : '') + '</label>';
/* "Untuk bulan": bulan anggaran; otomatis dari tanggal, bisa dikecualikan (SPP Desember dibayar 20 Nov, gaji masuk tgl 24) */
const selBln = (attr, tgl, v, dis) => { const a = KV.ymAng(tgl) || KV.ymAng(MZ.hariIni()), L = [-3, -2, -1, 0, 1, 2, 3].map((n) => MZ.ymAdd(a, n)); if (v && !L.includes(v)) L.push(v); L.sort(); return '<select ' + attr + (dis || '') + '><option value=""' + (v ? '' : ' selected') + '>' + MZ.ymLabel(a) + ' · otomatis</option>' + L.filter((m) => m !== a).map((m) => '<option value="' + m + '"' + (v === m ? ' selected' : '') + '>' + MZ.ymLabel(m) + '</option>').join('') + '</select>'; };
const fBln = (key, tgl, v, dis) => fT('Untuk bulan', selBln('data-i="' + key + '" data-n="bln"', tgl, v, dis), (v ? 'dipilih sendiri' : KV.rentangLabel(KV.ymAng(tgl) || KV.ymAng(MZ.hariIni()))), 'kv4-span');
const tagBln = (t) => (!t.pindah && t.bln && t.bln !== KV.ymAng(t.tgl) ? '<span class="kvi-bln" title="Dihitung di anggaran ' + esc(MZ.ymLabel(t.bln)) + '">untuk ' + esc(MZ.ymLabel(t.bln, 1)) + '</span>' : '');
const fTd = (l, isi, cls) => '<div class="kv4-f' + (cls ? ' ' + cls : '') + '"><span>' + l + '</span>' + isi + '</div>';   // berisi tombol: bukan <label>
const optAkun = (pilih, kec) => S.D.akun.filter((a) => a.jenis !== 'aset' && (a.aktif !== false || a.nama === pilih) && a.nama !== kec).sort((x, y) => x.urutan - y.urutan).map((a) => '<option value="' + esc(a.nama) + '"' + (a.nama === pilih ? ' selected' : '') + '>' + esc(a.nama) + '</option>').join('');
/* pilihan pinjaman untuk satu pecahan yang subjeknya subjek pinjaman (laci transaksi & Kategorikan) */
function pilihPinjB(b, key, n, nilai) {
  const D = S.D, a = D.angBy[b.angId]; if (!a || !MZ.subjPinjaman(a) || !D.pinj.length) return '';
  const j = MZ.jenisPinjaman(a), L = D.pinj.slice().sort((x, y) => (x.jenis !== j) - (y.jenis !== j));
  return '<label class="kvt-bpj"><span>' + (j === 'Piutang' ? 'Piutang' : 'Pinjaman') + '</span><select data-i="' + key + '" data-n="' + n + '" class="' + (nilai ? '' : 'kvt-bpj0') + '"><option value="">— tidak ditautkan —</option>' + L.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === nilai ? ' selected' : '') + '>' + esc(p.nama) + ' · ' + p.jenis.toLowerCase() + '</option>').join('') + '</select></label>';
}
function vBagianT(N, t, tot) {
  const jum = N.bagian.reduce((s, b) => s + (b.jml || 0), 0), sisa = tot - jum;
  return '<div class="kvt-bagian"><div class="t-muted sm">Total harus ' + rp(tot) + (t.kvId ? ' — sama dengan baris korannya' : '') + '</div>' + N.bagian.map((b, i) => '<div class="kvt-bb">' + pemilih('tPecah', i, t.pos, b.angId ? 'A:' + b.angId : '', t.akun, 'full', 'pecah') + nomT('data-i="tBagian" data-n="' + i + '" aria-label="Jumlah pecahan ' + (i + 1) + '"', b.jml) + '<button class="ib" data-a="tBagHapus" data-v="' + i + '" aria-label="Hapus pecahan ' + (i + 1) + '">✕</button>' + pilihPinjB(b, 'tPinjB', i, KVT.pinjPecahan(S.D, b, (KVT.pecahan(S.D, t) || [])[i], N.merch, t.cb)) + '</div>').join('') +
    '<div class="kvt-bk2"><button class="btn" data-a="tBagTambah">+ Pecahan</button>' + (sisa > 0 ? '<button class="btn" data-a="tBagSisa">Isi sisa ke pecahan terakhir</button>' : '') + '<b class="' + (sisa ? 't-err' : 't-ok') + '">' + (sisa ? (sisa > 0 ? 'Sisa ' + rp(sisa) : 'Kelebihan ' + rp(-sisa)) : '✓ Pas') + '</b></div></div>';
}
function vLaciT() {
  const D = S.D, U = S.tU, t = KVT.cari(D, U.id); if (!t) { S.tU = null; return ''; }
  const N = U.N, o = KVT.item(D, t), koran = !!t.kvId && KVB.sah(D, t), k = D.konvBy[t.kvId], kunci = o.rows.some((x) => KV.terkunci(D, x.akun, x.rekon)), J = judulT(o), tot = o.parts ? o.jml : t.jml, P = N.v.startsWith('P:'), hp = diHP2();
  const i = (S.tNav || []).indexOf(U.id), lw = KVT.lawan(D, t), dis = kunci ? ' disabled' : '', a = N.v.startsWith('A:') ? D.angBy[N.v.slice(2)] : null;
  const info = (l, v) => '<div><span>' + l + '</span><b>' + v + '</b></div>';
  const bl = t.pindah ? brLaci(t, lw) : '';
  let h = '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="tTutup"></div><aside class="drawer kv-laci kvt-laci' + S.drAnim + '" role="dialog" aria-label="Ubah transaksi"><div class="dr-h">' + (hp ? '<button class="ib" data-a="tTutup" aria-label="Kembali">‹</button>' : '') + (t.merch && !t.pindah ? tblLogo(t.merch, J.ik, 44) : hp ? '' : J.ik) + '<div style="flex:1;min-width:0"><b class="kv-judul ell" style="display:block">' + J.j + '</b><div class="t-muted ell">' + [esc(MZ.tglLabel(t.tgl)), t.pindah ? '' : esc(t.akun)].filter(Boolean).join(' · ') + '</div></div>' + (!t.pindah && !o.parts && KVT.katDi(D, t).obj ? tblFoto(KVT.katDi(D, t).obj, 44) : '') +
    (hp ? '' : '<button class="ib" data-a="tGeser" data-v="-1"' + (i > 0 ? '' : ' disabled') + ' title="Transaksi sebelumnya" aria-label="Transaksi sebelumnya">↑</button><button class="ib" data-a="tGeser" data-v="1"' + (i >= 0 && i < S.tNav.length - 1 ? '' : ' disabled') + ' title="Transaksi berikutnya" aria-label="Transaksi berikutnya">↓</button><button class="ib" data-a="tTutup" aria-label="Tutup">✕</button>') + '</div>' +
    '<div class="dr-s kv4-fs"><div class="kvt-besar">' + jmlT(o) + '<span>' + (bl && o.st === 'takada' ? badge('⇄', 'Belum tersambung', 'merah', '', '', 0) : stT(o, 0)) + o.tanda.filter((x) => x !== 'bukti').map((x) => badge('!', KVT.TANDA[x], 'merah', '', '', 0)).join('') + '</span></div>';
  if (kunci) { const B = [...new Set(o.rows.filter((x) => KV.terkunci(D, x.akun, x.rekon)).map((x) => x.akun + '|' + x.rekon))];
    h += '<div class="kv2-info kvk-info">' + IK.kunci + ' <span>' + esc(B.map((k) => k.split('|')[0] + ' ' + MZ.ymLabel(k.split('|')[1], 1)).join(', ')) + ' dikunci — transaksi ini hanya bisa dilihat.</span><button class="btn" data-a="kunciBuka" data-v="' + esc(B.join('~')) + '">' + IK.buka + ' Buka kunci</button></div>'; }
  if (bl) h += bl; else if (o.st === 'takada' && !t.kvId && !lw.some((s) => s.kvId)) { const C = D.trx.filter((x) => x !== t && x.kvId && x.akun === t.akun && x.pos === t.pos && Math.abs(MZ.hariSelisih(x.tgl, t.tgl)) <= 4).sort((x, y) => Math.abs(x.jml - t.jml) - Math.abs(y.jml - t.jml)).slice(0, 3);
    h += '<div class="kv2-info kvt-awas"><span><b>Tidak ditemukan di koran ' + esc(t.akun) + '.</b> Cek tanggal, jumlah, atau akunnya. Kalau memang tidak terjadi, atau sudah ada di bawah ini, hapus catatan ini.' + C.map((x) => '<br>' + tglPendek(x.tgl) + ' · ' + rp(x.jml) + ' · ' + esc(KV.rapi(x.cb || x.subj))).join('') + '</span></div>'; }
  if (t.cb) { const kw = t.merchId ? KVM.turunan(D, t)['Kata Kunci'] : ''; h += '<div class="kvt-cb"><span>Catatan bank</span>' + esc(KV.rapi(t.cb)) + (kw ? '<br><small class="t-muted">kata kunci: ' + esc(kw) + '</small>' : '') + '</div>'; }
  h += vTlgLaci(t, kunci);
  // kategori
  h += '<section class="kv4-kartu"><h3>' + (N.bagian ? 'Pecahan' : 'Kategori') + '</h3>' + (kunci ? '<b>' + (o.parts ? o.parts.map((x) => esc(KVT.katDi(D, x).subj) + ' ' + rp(x.jml)).join('<br>') : J.j) + '</b>' : N.bagian ? vBagianT(N, t, tot) : pemilih('tUbah', 0, t.pos, N.v, t.akun, 'full', t.pindah || P ? 'trx' : 'trxPecah')) +
    '<div class="kv4-grid" style="margin-top:10px">' + (P ? (t.pos === 'Keluar' ? fT('Biaya transfer (Rp)', nomT('data-i="tN" data-n="biaya"' + dis, N.biaya), 'sisi ' + esc(N.v.slice(2)) + ' menerima ' + rp(Math.max(0, N.jml - N.biaya))) : '') : '') + fT('Merchant', '<input type="text" data-i="tN" data-n="merch" list="kvt-dlm2" value="' + esc(N.merch) + '" placeholder="opsional" autocomplete="off"' + dis + '><datalist id="kvt-dlm2">' + tMerchL().map((x) => '<option value="' + esc(x) + '"></option>').join('') + '</datalist>', '', (P ? t.pos === 'Keluar' : D.pinj.length && !N.bagian) ? '' : 'kv4-span') +
    (!P && !N.bagian && D.pinj.length ? fT('Pinjaman', '<select data-i="tN" data-n="pinj"' + dis + '><option value="">—</option>' + D.pinj.map((p) => '<option value="' + esc(p.id) + '"' + (N.pinj === p.id ? ' selected' : '') + '>' + esc(p.nama || p.id) + '</option>').join('') + '</select>') : '') +
    (P ? '' : fBln('tN', koran ? t.tgl : N.tgl, N.bln, dis) + fT('Klaim kerja', '<select data-i="tN" data-n="klaim"' + dis + '>' + optKl(N.klaim, '— bukan klaim —') + '</select>' + (N.klaim === '+' ? '<input type="text" data-i="tN" data-n="klBaru" value="' + esc(N.klBaru) + '" placeholder="nama, mis. Dinas Surabaya Maret" aria-label="Nama klaim baru" class="kvq-in">' : ''), t.pos === 'Masuk' ? 'uang pengganti dari kantor' : 'biaya kerja yang akan diganti kantor', 'kv4-span')) + fT('Keterangan', '<input type="text" data-i="tN" data-n="ket" value="' + esc(N.ket) + '" placeholder="catatan sendiri, mis. untuk siapa"' + dis + '>', '', 'kv4-span') + fTag('tN', N.tag, dis) + '</div></section>';
  // asal
  if (!KVL.terima(t)) h += '<section class="kv4-kartu"><h3>' + (koran ? 'Dari koran <small>· terkunci</small>' : 'Catatan manual') + '</h3>';
  if (KVL.terima(t)) h += vRincianTlg(t, kunci);
  else if (koran || o.parts || kunci) h += '<div class="kvt-info">' + info('Tanggal', esc(MZ.tglLabel(t.tgl))) + info(t.pindah ? 'Dari → ke' : 'Akun', t.pindah ? J.j : esc(t.akun)) + info('Jumlah', rp(tot)) + (k ? info('Baris koran', esc(k.file || k.doc) + ' · ' + esc(k.id.split('-').pop())) : '') + '</div>' + (k && X.docs.some((d) => d.id === k.doc) && !hp ? '<button class="btn" style="margin-top:10px" data-a="tKeKoran" data-v="' + esc(k.doc) + '">≡ Buka koran ' + esc(t.akun + ' ' + MZ.ymLabel(k.rekon, 1)) + '</button>' : '');
  else h += '<div class="kv4-grid">' + fT('Tanggal', '<input type="date" data-i="tN" data-n="tgl" value="' + esc(N.tgl) + '">') + (t.pindah ? fTd('Dari → ke', '<b class="kvt-tetap">' + J.j + '</b>') : fT('Akun', '<select data-i="tN" data-n="akun">' + optAkun(N.akun) + '</select>')) + fT('Jumlah (Rp)', nomT('data-i="tN" data-n="jml"', N.jml)) + '</div>';
  if (lw.length) h += '<div class="kvt-lawan">⇄ Sisi lawan: ' + lw.map((s) => '<b>' + esc(s.akun) + '</b> ' + tglPendek(s.tgl) + ' ' + rp(s.jml) + ' ' + (bl && KVT.status(D, s) === 'takada' ? badge('◷', 'Catatan sementara', 'kuning', '', '', 0) : pillSt(KVT.status(D, s), 0))).join(' ') + '</div>';
  h += (KVL.terima(t) ? '' : '</section>') + vBuktiT(t, kunci);
  // konteks: sekali klik ke transaksi lain yang sejenis
  if (a && !o.parts) { const sama = D.trx.filter((x) => x.angId === a.id && x.bln === t.bln), v = sama.reduce((s, x) => s + (x.pos === a.pos ? 1 : -1) * x.bersih, 0), mm = t.merch ? D.trx.filter((x) => x.merch === t.merch) : [];
    h += '<div class="kvt-kon"><button data-a="tIntip" data-k="angIds" data-v="' + esc(a.id) + '"><span>' + esc(rinNama(a)) + ' · ' + esc(MZ.ymLabel(t.bln, 1)) + '</span><b class="num">' + rp(v) + '</b><small>' + sama.length + ' transaksi ›</small></button>' + (mm.length > 1 ? '<button data-a="tIntip" data-k="merchs" data-v="' + esc(t.merch) + '"><span>' + esc(t.merch) + ' · semua waktu</span><b class="num">' + rp(mm.reduce((s, x) => s + x.bersih, 0)) + '</b><small>' + mm.length + ' transaksi ›</small></button>' : '') + '</div>'; }
  h += '</div><div class="catft">' + (koran ? '' : '<button class="btn kvt-bahaya" data-a="tHapus"' + dis + '>Hapus</button>') + '<button class="btn" data-a="tDuplikat" style="margin-right:auto">' + IKT.salin + ' Duplikat</button>' +
    (N.bagian && o.parts && !kunci ? '<button class="btn" data-a="tGabung">Gabung lagi</button>' : N.bagian && !o.parts ? '<button class="btn" data-a="tBatalPecah">Batal pecah</button>' : '') + '<button class="btn pri" data-a="tSimpan"' + (kunci ? ' disabled' : '') + '>' + (tKotor() ? 'Simpan' : 'Selesai') + '</button></div></aside>';
  return h;
}
async function tJalankan(H, label, konfirmasi) {
  // baris yang hanya ditandai pindah: konfirmasi menyebut apa yang akan dilakukan Susun (dihitung dengan mesinnya sendiri)
  if (H.tandai && H.tandai.length && S.raw) { try { const pv = KVS.pratinjau(S.raw, H.R, H.tandai, S.cfg); if (pv.length) H.info = H.info.filter((x) => !/^Pasangannya di koran /.test(x)).concat(pv); } catch (e) { console.error(e); } }
  if (konfirmasi && H.info.length && !await tanya('Simpan perubahan?', H.info.join('\n'), 'Simpan')) return false;
  return tulis(H.R, label);
}

/* ---------- laci Catat ---------- */
function cMulai(awal) {
  const D = S.D, kini = MZ.hariIni(), y = periodeY(), ym = KV.ymAng(kini), tgl = !S.bln || !pakaiPeriode() || y.includes(ym) ? kini : KV.rentang(S.thn + S.bln)[1];
  const akunAwal = S.cfg && S.cfg.akunCatat && D.akunBy[S.cfg.akunCatat] ? S.cfg.akunCatat : (D.akun.find((a) => /tunai|cash/i.test(a.nama + a.tipe) && a.aktif !== false) || D.akun.find((a) => a.jenis === 'tampungan' && a.aktif !== false) || D.akun[0] || {}).nama || '';
  S.catat = Object.assign({ pos: 'Keluar', tgl, akun: akunAwal, akunPindah: '', jml: 0, biaya: 0, angId: '', merch: '', ket: '', tag: '', pinj: '', bln: '', bukti: [], q: '' }, awal || {}); S.pk = null; S.tU = null;
}
const cKotor = () => { const C = S.catat; return !!C && !!(C.jml || C.angId || C.merch || C.ket || C.bukti.length || C.akunPindah || (C.pos === 'Ditalangi' && (C.baris || []).some((b) => b.jml || b.angId || b.merch || b.ket))); };
const tlBaris = () => ({ angId: '', jml: 0, merch: '', ket: '', tgl: '' });
/* Catat › Ditalangi: pemberi talangan + tanggal di atas, lalu beberapa baris (kategori, jumlah, merchant, keterangan, tanggal sendiri bila beda) */
function vTlBaris(C) {
  const D = S.D, tot = C.baris.reduce((s, b) => s + (b.jml || 0), 0);
  return '<section class="kv4-kartu"><div class="kv4-grid">' + fT('Ditalangi oleh', '<select data-i="cN" data-n="pinj"><option value="">— pilih —</option>' + D.pinj.filter((p) => p.jenis !== 'Piutang').map((p) => '<option value="' + esc(p.id) + '"' + (C.pinj === p.id ? ' selected' : '') + '>' + esc(p.nama) + '</option>').join('') + '</select>', 'hutangnya bertambah') + fT('Tanggal', '<input type="date" data-i="cN" data-n="tgl" value="' + esc(C.tgl) + '">', 'bawaan semua baris') + fBln('cN', C.tgl, C.bln) + fT('Kelompok', '<span class="kv-seg kvl-segj">' + [['H', 'Hutang baru'], ['B', 'Bulanan']].map(([v, l]) => '<button class="' + ((C.kel || 'H') === v ? 'on' : '') + '" data-a="cKel" data-v="' + v + '">' + l + '</button>').join('') + '</span>', 'kolom di tabel pinjaman') + '</div></section>' +
    '<section class="kv4-kartu"><h3>Rincian <small>· ' + C.baris.length + ' baris · total ' + rp(tot) + '</small></h3><div class="kvt-tlb">' + C.baris.map((b, i) => '<div class="kvt-tl"><div class="kvt-tl1"><span class="kvt-tlno">' + (i + 1) + '</span>' + pemilih('cTl', i, 'Keluar', b.angId ? 'A:' + b.angId : '', KVL.TLG, 'full', 'pecah', '— kategori biaya —') + nomT('data-i="cTl" data-n="' + i + '.jml" aria-label="Jumlah baris ' + (i + 1) + '"', b.jml, 'jumlah') + '<button class="ib" data-a="cTlHapus" data-v="' + i + '" aria-label="Hapus baris ' + (i + 1) + '">✕</button></div>' +
      '<div class="kvt-tl2"><input type="text" data-i="cTl" data-n="' + i + '.merch" value="' + esc(b.merch || '') + '" placeholder="merchant" list="kvt-dlm3" autocomplete="off"><input type="text" data-i="cTl" data-n="' + i + '.ket" value="' + esc(b.ket || '') + '" placeholder="keterangan" autocomplete="off"><input type="date" data-i="cTl" data-n="' + i + '.tgl" value="' + esc(b.tgl || '') + '" title="Kosong = tanggal di atas" aria-label="Tanggal baris ' + (i + 1) + '"></div></div>').join('') +
    '</div><datalist id="kvt-dlm3">' + tMerchL().map((x) => '<option value="' + esc(x) + '"></option>').join('') + '</datalist><div class="kvt-bk2"><button class="btn" data-a="cTlTambah">+ Baris</button><button class="btn" data-a="xBuka" data-v="talangan" title="Isi banyak baris dari Excel">⇪ Dari Excel (CSV)</button><b>Total ' + rp(tot) + '</b></div></section>';
}
const optPd = (L, v) => L.map((a) => '<option value="' + esc(a.nama) + '"' + (a.nama === v ? ' selected' : '') + '>' + esc(a.nama) + '</option>').join('') + (v && !L.some((a) => a.nama === v) ? '<option selected>' + esc(v) + '</option>' : '');
/* Catat › Pindah: Kategori › Subjek dari sheet Anggaran; akun di bawahnya mengikuti subjeknya */
function vCatatPd(C, F) {
  return fT('Kategori', '<select data-i="cN" data-n="pdKat">' + F.kats.map((k) => '<option' + (k === F.kat ? ' selected' : '') + '>' + esc(k) + '</option>').join('') + '</select>') +
    fT('Subjek', '<select data-i="cN" data-n="pdId"><option value="">— pilih —</option>' + F.subs.map((a) => '<option value="' + esc(a.id) + '"' + (F.a === a ? ' selected' : '') + '>' + esc(a.subj) + '</option>').join('') + '<option value="+"' + (C.pdBaru != null ? ' selected' : '') + '>+ Subjek baru…</option></select>') +
    (C.pdBaru != null ? '<div class="kv4-f kv4-span"><span>Nama subjek baru</span><span class="kvo-in"><input type="text" data-i="cN" data-n="pdBaru" value="' + esc(C.pdBaru) + '" placeholder="mis. Tarik Tunai" autocomplete="off"><button class="btn" data-a="cPdBatal">Batal</button><button class="btn pri" data-a="cPdBaru">Tambah</button></span></div>' : '');
}
function vLaciCatat() {
  const D = S.D, C = S.catat, TL = C.pos === 'Ditalangi', P = C.pos === 'Pindah', FP = P ? KVM.formPindah(D, C) : null, hp = diHP2(), ak = D.akunBy[C.akun] || {}, ada = C.tgl && C.akun && C.jml > 0 ? KVT.sudahAda(D, C) : null, cakup = !P && C.tgl && C.akun && D.koranAkun[C.akun] && KVT.tercakup(D, C.akun, C.tgl);
  return '<div class="drawer-bg kv-bg' + S.drAnim + '" data-a="cTutup"></div><aside class="drawer kv-laci kvt-laci' + S.drAnim + '" role="dialog" aria-label="Catat transaksi"><div class="dr-h">' + (hp ? '<button class="ib" data-a="cTutup" aria-label="Kembali">‹</button>' : '') + '<div style="flex:1;min-width:0"><b class="kv-judul">' + (C.dari ? 'Duplikat transaksi' : 'Catat transaksi') + '</b><div class="t-muted ell">' + (C.dari ? 'salinan ' + esc(C.dari) : TL ? 'biaya yang dibayar dulu oleh orang lain — jadi hutang' : 'ditautkan otomatis saat korannya diimpor') + '</div></div>' + (hp ? '' : '<button class="ib" data-a="cTutup" aria-label="Tutup">✕</button>') + '</div>' +
    '<div class="dr-s kv4-fs">' + (C.dari || TL ? '' : '<label class="kvt-cepat"><input type="text" data-i="cCepat" value="' + esc(C.q) + '" placeholder="Ketik cepat: kopi 28rb gopay kemarin" autocomplete="off" enterkeyhint="done" aria-label="Ketik cepat"><button class="btn" data-a="cCepat">Isi</button></label>') +
    '<span class="kv-seg kvt-segp">' + [['Keluar', 'Keluar'], ['Masuk', 'Masuk'], ['Pindah', 'Pindah']].concat(D.pinj.some((p) => p.jenis !== 'Piutang') || TL ? [['Ditalangi', 'Ditalangi']] : []).map(([v, l]) => '<button class="' + (C.pos === v ? 'on' : '') + '" data-a="cPos" data-v="' + v + '">' + l + '</button>').join('') + '</span>' +
    (TL ? vTlBaris(C) : '<section class="kv4-kartu"><div class="kv4-grid">' + fT('Jumlah (Rp)', nomT('data-i="cN" data-n="jml"', C.jml, 'mis. 28.000'), '', 'kv4-span kvt-jml') + (P ? vCatatPd(C, FP) : '') + fT('Tanggal', '<input type="date" data-i="cN" data-n="tgl" value="' + esc(C.tgl) + '">') + (TL ? fT('Ditalangi oleh', '<select data-i="cN" data-n="pinj"><option value="">— pilih —</option>' + D.pinj.filter((p) => p.jenis !== 'Piutang').map((p) => '<option value="' + esc(p.id) + '"' + (C.pinj === p.id ? ' selected' : '') + '>' + esc(p.nama) + '</option>').join('') + '</select>', 'hutangnya bertambah') : fT(P ? 'Dari akun' : 'Akun', '<select data-i="cN" data-n="akun">' + (P ? optPd(FP.dari, C.akun) : optAkun(C.akun)) + '</select>')) +
      (P ? fT('Ke akun', '<select data-i="cN" data-n="akunPindah"><option value="">— pilih —</option>' + optPd(FP.ke, C.akunPindah) + '</select>') + fT('Biaya transfer (Rp)', nomT('data-i="cN" data-n="biaya"', C.biaya), C.akunPindah ? esc(C.akunPindah) + ' menerima ' + rp(Math.max(0, C.jml - C.biaya)) : '') : fTd(TL ? 'Kategori biayanya' : 'Kategori', pemilih('cAng', 0, TL ? 'Keluar' : C.pos, C.angId ? 'A:' + C.angId : '', TL ? KVL.TLG : C.akun, 'full', 'pecah'), 'kv4-span') + fBln('cN', C.tgl, C.bln)) +
    '</div></section>') +
    (TL ? '<div class="sm t-muted kvt-cat">Tanpa uang lewat bank: biayanya dicatat di akun <b>' + KVL.TLG + '</b> (saldo tetap 0) dan hutang ke ' + esc((D.pinj.find((p) => p.id === C.pinj) || {}).nama || '…') + ' bertambah ' + rp((C.baris || []).reduce((x, b) => x + (b.jml || 0), 0)) + '. Tiap baris tetap tercatat di kategorinya; bayarnya nanti dicatat sebagai bayar hutang.</div>' : '') +
    (!TL && ada && ada.L.length ? '<div class="kv2-info kvt-awas"><span><b>Mungkin sudah ada.</b> ' + ada.L.slice(0, 3).map((x) => tglPendek(x.tgl) + ' · ' + esc(KV.rapi(x.cb || x.subj)) + ' · ' + rp(x.jml)).join('<br>') + '</span></div>' : !TL && cakup ? '<div class="kv2-info kvt-awas"><span>Koran ' + esc(C.akun) + ' sudah mencakup tanggal ini. Catatan baru tidak akan punya baris koran dan tidak dihitung di saldo.</span></div>' : D.koranAkun[C.akun] && !P && !TL ? '<div class="sm t-muted kvt-cat">' + esc(C.akun) + ' ber-koran: statusnya Sementara sampai korannya diimpor.</div>' : '') +
    (TL ? '' : '<section class="kv4-kartu"><div class="kv4-grid">' + (TL ? '' : fT('Merchant', '<input type="text" data-i="cN" data-n="merch" list="kvt-dlm3" value="' + esc(C.merch) + '" placeholder="opsional" autocomplete="off"><datalist id="kvt-dlm3">' + tMerchL().map((x) => '<option value="' + esc(x) + '"></option>').join('') + '</datalist>')) +
      (!P && !TL && D.pinj.length ? fT('Pinjaman', '<select data-i="cN" data-n="pinj"><option value="">—</option>' + D.pinj.map((p) => '<option value="' + esc(p.id) + '"' + (C.pinj === p.id ? ' selected' : '') + '>' + esc(p.nama || p.id) + '</option>').join('') + '</select>') : '') + fT('Keterangan', '<input type="text" data-i="cN" data-n="ket" value="' + esc(C.ket) + '" placeholder="opsional">', '', TL || (!P && D.pinj.length) ? 'kv4-span' : '') + fTag('cN', C.tag) + '</div></section>') +
    '<section class="kv4-kartu"><h3>Bukti <small>· opsional</small></h3>' + (C.bukti.length ? vBuktiThumbs(C.bukti, 'catat', 'bkCatatHapus') : '') + '<button class="btn" data-a="bkCatat">' + IKT.bukti + (G.driveOk() ? ' Lampirkan foto / PDF' : ' Izinkan Google Drive') + '</button></section></div>' +
    '<div class="catft"><button class="btn" data-a="cTutup" style="margin-right:auto">Batal</button><button class="btn" data-a="cSimpan" data-v="lagi" title="Simpan, lalu catat lagi dengan tanggal & akun yang sama">Simpan &amp; baru</button><button class="btn pri" data-a="cSimpan">Simpan</button></div></aside>';
}

/* ---------- bukti pembayaran: link Google Drive di kolom Bukti, satu baris per file (v8.6) ---------- */
const BK = { url: {}, mime: {}, nama: {}, err: {}, muat: {}, uji: {} };
function daftarBukti(v) {
  return String(v || '').split(/[\s,]+/).filter(Boolean).map((x) => { const m = x.match(/\/d\/([\w-]{20,})/) || x.match(/[?&]id=([\w-]{20,})/) || (/^[\w-]{25,}$/.test(x) ? [0, x] : null);
    return m ? { id: m[1], url: 'https://drive.google.com/file/d/' + m[1] + '/view' } : { id: '', url: /^https?:\/\//.test(x) ? x : '', label: x }; });
}
const teksBukti = (L) => L.map((b) => b.url || b.label).join('\n');
function muatBukti(id) {
  if (!id || BK.url[id] || BK.err[id] || BK.muat[id] || !G.driveOk()) return; BK.muat[id] = 1;
  Promise.all([G.unduhBukti(id), G.infoBukti(id).catch(() => ({}))]).then(([b, inf]) => { BK.url[id] = URL.createObjectURL(b); BK.mime[id] = b.type || inf.mimeType || ''; BK.nama[id] = inf.name || ''; })
    .catch((e) => { BK.err[id] = e.message === 'TIDAK_ADA' ? 'File ini tidak bisa dibuka dari aplikasi (diunggah dari tempat lain, atau sudah dihapus).' : e.message === 'SESI_HABIS' ? 'Sesi Google habis — masuk lagi.' : e.message; })
    .finally(() => { delete BK.muat[id]; render(); });
}
function lupaBukti() { Object.values(BK.url).forEach((u) => { try { URL.revokeObjectURL(u); } catch (e) {} }); ['url', 'mime', 'nama', 'err', 'muat', 'uji'].forEach((k) => { BK[k] = {}; }); }
/* buang file HANYA bila diunggah dari uji (tanda mzUji) — link salinan dari data asli tidak pernah dibuang */
async function buangBuktiUji(id) { if (!id || !G.driveOk()) return; try { const i = BK.uji[id] ? null : await G.infoBukti(id); if (BK.uji[id] || (i.appProperties || {}).mzUji === '1') await G.buangBukti(id); } catch (e) {} }
function kecilkanBukti(file) {
  if (!/^image\//.test(file.type) || /gif|svg/.test(file.type)) return Promise.resolve(file);
  return new Promise((res) => { const u = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const z = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * z); c.height = Math.round(img.height * z);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob((b) => res(b && b.size < file.size ? b : file), 'image/jpeg', 0.82); };
    img.onerror = () => { URL.revokeObjectURL(u); res(file); }; img.src = u; });
}
async function unggahFileBukti(file, o) {
  if (file.size > 25 * 1024 * 1024) throw new Error('File terlalu besar (maks. 25 MB).');
  if (!/^image\/|pdf/.test(file.type)) throw new Error('Bukti harus berupa foto/gambar atau PDF.');
  const b = await kecilkanBukti(file), nama = [o.tgl, o.merch || o.subj || o.akun, Math.round((o.jml || 0) / 100)].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]/g, '').slice(0, 80) + (/pdf/.test(file.type) ? '.pdf' : '.jpg'), j = await G.unggahBukti(b, nama, o.id ? { mzTrx: o.id } : {});
  BK.url[j.id] = URL.createObjectURL(b); BK.mime[j.id] = b.type; BK.nama[j.id] = j.name; BK.uji[j.id] = 1; return { id: j.id, url: 'https://drive.google.com/file/d/' + j.id + '/view' };
}
function pilihFileBukti(cb) { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*,application/pdf'; f.multiple = true; f.style.display = 'none'; f.addEventListener('change', () => { const L = Array.from(f.files || []); f.remove(); if (L.length) cb(L); }); document.body.appendChild(f); f.click(); }
function vBuktiThumbs(L, r, hapusA) {
  return '<div class="bkth">' + L.map((b, i) => { if (b.id) muatBukti(b.id); const u = b.id && BK.url[b.id], pdf = b.id && /pdf/.test(BK.mime[b.id] || ''), err = b.id && BK.err[b.id];
    return '<span class="bkt"><button type="button" class="bkb" data-a="bkLihat" data-v="' + esc(r) + '|' + i + '" title="Lihat bukti ' + (i + 1) + '">' + (u && !pdf ? '<img src="' + u + '" alt="bukti ' + (i + 1) + '">' : '<span class="bkph">' + (pdf ? 'PDF' : err || !b.id ? '!' : G.driveOk() ? '…' : IKT.bukti) + '</span>') + '</button>' +
      (hapusA ? '<button type="button" class="bkx" data-a="' + hapusA + '" data-v="' + esc(r) + '|' + i + '" aria-label="Hapus bukti ' + (i + 1) + '">✕</button>' : '') + '</span>'; }).join('') + '</div>';
}
/* rincian baris Terima talangan (TLM-…): tabel seperti di Excel — Total, Bulanan, Hutang baru beserta biayanya */
function vRincianTlg(t, kunci) {
  const D = S.D, X = KVL.rincianTerima(D, t); if (!X) return '';
  const pj = D.pinj.find((q) => q.id === X.pinj), lain = { B: 'H', H: 'B' };
  const lab = (x) => { const k = KVT.polos(x.ket); return esc(k && !/^ditalangi /i.test(k) ? k : x.merch || KVT.katDi(D, x).subj || '—'); };
  const baris = (x, g) => '<tr class="click" data-a="tBuka" data-v="' + esc(x.id) + '" title="Buka biaya ini"><td><span class="kvl-rl">' + lab(x) + '</span><small class="t-muted">' + esc(KVT.katDi(D, x).subj) + ' · ' + esc(tglPendek(x.tgl)) + '</small></td><td class="r num">' + rpB(x.jml) + '</td><td class="r">' + (kunci ? '' : '<button class="ib kvl-kel" data-a="tlgKel" data-v="' + esc(x.id) + '|' + lain[g.k] + '" title="Pindah ke ' + KVL.KEL[lain[g.k]] + '" aria-label="Pindah ke ' + KVL.KEL[lain[g.k]] + '">⇅</button>') + '</td></tr>';
  return '<section class="kv4-kartu kvl-rtl"><h3>Rincian talangan <small>· ' + esc(pj ? pj.nama : X.pinj) + ' · ' + esc(MZ.ymLabel(X.bln)) + '</small></h3>' +
    '<div class="sm t-muted" style="margin-bottom:8px">Baris Terima ini = jumlah biaya ' + esc(KVL.KEL[X.kel].toLowerCase()) + ' di bawah, dihitung otomatis. Klik biaya untuk mengubahnya; ⇅ memindahkannya ke ' + esc(KVL.KEL[X.kel === 'B' ? 'H' : 'B'].toLowerCase()) + '.</div>' +
    (() => { const g = X.G.find((z) => z.k === X.kel), o = X.G.find((z) => z.k !== X.kel), mo = o.L.length && D.trx.find((z) => z.id === t.id.slice(0, -1) + o.k);
      return '<table class="tb kvl-tbl kvl-rt"><colgroup><col><col style="width:130px"><col style="width:40px"></colgroup><tbody><tr class="kvl-rg ini"><td><b>' + g.nama + '</b> <small class="t-muted">' + g.L.length + ' biaya</small></td><td class="r num"><b>' + rpB(g.jml) + '</b></td><td></td></tr>' + g.L.map((x) => baris(x, g)).join('') + '</tbody></table>' +
        (mo ? '<button class="kvl-lain" data-a="tBuka" data-v="' + esc(mo.id) + '"><span>' + o.nama + ' bulan ini · ' + o.L.length + ' biaya</span><b class="num">' + rpB(o.jml) + '</b><span>›</span></button>' : ''); })() +
    '<div class="kvl-rbt"><button class="btn" data-a="tlgCsv" data-v="' + esc(t.id) + '" title="Unduh biaya-biaya ini dalam format template Talangan">⇩ Data CSV</button>' + (pj ? '<button class="btn" data-a="tlgPinj" data-v="' + esc(pj.id) + '">Buka pinjaman ›</button>' : '') + '</div></section>';
}
function vBuktiT(t, kunci) {
  const L = daftarBukti(t.bukti);
  return '<section class="kv4-kartu"><h3>Bukti' + (L.length ? ' · ' + L.length : '') + '</h3>' + (L.length ? vBuktiThumbs(L, t.id, kunci ? '' : 'bkHapus') : '') + (kunci ? (L.length ? '' : '<span class="t-faint">tidak ada</span>') : '<button class="btn" style="margin-top:' + (L.length ? 10 : 0) + 'px" data-a="bkTambah" data-v="' + esc(t.id) + '">' + IKT.bukti + (G.driveOk() ? ' Tambah foto / PDF' : ' Izinkan Google Drive') + '</button>' + (G.driveOk() ? '' : '<div class="sm t-muted" style="margin-top:6px">Sekali saja. Aplikasi hanya bisa membuka file yang ia unggah sendiri.</div>')) + '</section>';
}
/* cari foto bukti di Drive yang tautannya hilang dari transaksi, lalu sambungkan lagi */
const idBukti = (v) => daftarBukti(v).map((b) => b.id).filter(Boolean), gabungBukti = (v, ids) => teksBukti(daftarBukti(v).concat(ids.map((id) => ({ id, url: 'https://drive.google.com/file/d/' + id + '/view' }))));
function vBuktiCari() {
  const H = S.bkC, br = (o, ket, x) => '<li class="kvz-h ' + (o.C ? 'ragu' : 'tak') + '"><i>' + (o.C ? '?' : '✕') + '</i><span><b class="ell">' + esc(S.mask ? String(o.f.name).replace(/ \d+\./, ' •••.') : o.f.name) + '</b><small class="t-muted">' + ket + '</small>' + (x || '') + '</span><a class="btn" href="https://drive.google.com/file/d/' + encodeURIComponent(o.f.id) + '/view" target="_blank" rel="noopener">Lihat</a></li>';
  return '<div class="kvi-stat"><span><b>Foto bukti</b><small>' + (H ? H.sudah + ' tersambung' + (H.ragu.length + H.tak.length ? ' · ' + (H.ragu.length + H.tak.length) + ' belum' : '') + (H.hilang ? ' · ' + H.hilang + ' tautan filenya tidak ditemukan' : '') : 'cari foto di Google Drive yang terlepas dari transaksinya') + '</small></span><button class="btn" data-a="bkCari">' + (G.driveOk() ? 'Cari & sambungkan' : 'Izinkan & cari') + '</button></div>' +
    (H && H.ragu.length + H.tak.length ? '<ul class="kvz-hl">' + H.ragu.map((o) => br(o, 'pilih transaksinya:', '<span class="kvz-bkc">' + o.C.map((t) => '<button class="kvz-c" data-a="bkPasang" data-k="' + esc(o.f.id) + '" data-v="' + esc(t.id) + '">' + tglPendek(t.tgl) + ' · ' + esc(t.merch || (S.D.angBy[t.angId] || {}).subj || t.akun) + ' · ' + esc(t.akun) + '</button>').join('') + '</span>')).join('') + H.tak.slice(0, 50).map((o) => br(o, esc(o.sebab) + (o.t ? ': ' + tglPendek(o.t.tgl) + ' · ' + esc(o.t.akun) : ''))).join('') + '</ul>' : '');
}
const bkDaftar = (B) => (B.r === 'catat' ? (S.catat && S.catat.bukti) || [] : daftarBukti((KVT.cari(S.D, B.r) || {}).bukti));
function vBuktiLihat() {
  const B = S.bkL, L = bkDaftar(B), b = L[B.i]; if (!b) { S.bkL = null; return ''; } if (b.id) muatBukti(b.id);
  const u = b.id && BK.url[b.id], pdf = /pdf/.test(BK.mime[b.id] || ''), err = b.id ? BK.err[b.id] : 'Bukti ini bukan file Google Drive' + (b.label ? ': ' + b.label : '') + '.';
  return '<div class="bkmod" role="dialog" aria-label="Bukti pembayaran"><div class="bkmh"><b class="ell">' + esc(BK.nama[b.id] || 'Bukti ' + (B.i + 1)) + '</b><span class="t-muted">' + (B.i + 1) + ' / ' + L.length + '</span><span style="margin-left:auto;display:flex;gap:6px">' + (L.length > 1 ? '<button class="btn" data-a="bkGeser" data-v="-1" aria-label="Sebelumnya">‹</button><button class="btn" data-a="bkGeser" data-v="1" aria-label="Berikutnya">›</button>' : '') +
    (b.url ? '<a class="btn" href="' + esc(b.url) + '" target="_blank" rel="noopener noreferrer">Buka di Drive ↗</a>' : '') + '<button class="btn" data-a="bkTutup" aria-label="Tutup">✕</button></span></div><div class="bkmb" data-a="bkTutup">' +
    (u ? (pdf ? '<iframe src="' + u + '" title="PDF bukti"></iframe>' : '<img src="' + u + '" alt="bukti pembayaran">') : '<div class="card pad">' + (err ? esc(err) : !G.driveOk() ? 'Izinkan Google Drive dulu untuk melihat bukti.<br><button class="btn pri" data-a="bkIzin" style="margin-top:10px">Izinkan Google Drive</button>' : 'Memuat…') + '</div>') + '</div></div>';
}
async function unggahBanyak(fs, o) { S.busy = 'Mengunggah bukti…'; render(); try { const L = []; for (const f of fs) L.push(await unggahFileBukti(f, o)); return L; } catch (e) { pesan(e.message === 'SESI_HABIS' ? 'Sesi Google habis — masuk lagi, lalu ulangi.' : e.message, true); return null; } finally { S.busy = ''; render(); } }

/* ---------- pemilih kategori dari layar ini ---------- */
function tPilihKat(key, n, v) {
  if (key === 'aAda') { if (S.agL && v.startsWith('A:')) { const j = S.agL.asal, a = S.D.angBy[v.slice(2)]; aBuka(a.id); const N = S.agL.N; if (N.jenis !== j) { const r = KVA.rata(S.D, X.real, a.id, yaAktif(), 6); N.jenis = j; N.v = j === 'tagihan' ? r.v : 0; N.bln = blnA(); } } return true; }
  if (key === 'aKomp') { if (S.agL && v.startsWith('A:')) { const c = S.agL.N.komp[+n], a = S.D.angBy[v.slice(2)]; c.angId = a.id; if (!c.jml) c.jml = blA(a)[blnA()] || 0; } return true; }
  if (key === 'cTl') { if (S.catat && S.catat.baris && v.startsWith('A:')) S.catat.baris[+n].angId = v.slice(2); return true; }
  if (key === 'cAng') { if (S.catat && v.startsWith('A:')) S.catat.angId = v.slice(2); return true; }
  if (key === 'tMass') { if (S.tM && v.startsWith('A:')) S.tM.v = v; return true; }
  if (key === 'tPecah') { if (S.tU && v.startsWith('A:')) { const b = S.tU.N.bagian[+n]; if (b.angId !== v.slice(2)) delete b.pinj; b.angId = v.slice(2); } return true; }
  if (key !== 'tUbah') return false;
  const U = S.tU, t = U && KVT.cari(S.D, U.id); if (!t) return true;
  if (v === 'S:') { U.N.bagian = [{ angId: U.N.v.startsWith('A:') ? U.N.v.slice(2) : '', jml: t.jml }, { angId: '', jml: 0 }]; return true; }
  if (v === 'L:') return true;
  U.N.v = v; U.N.pd = v.startsWith('P:') ? S.pkPd || KVB.angPindah(S.D, t.pos, t.akun, v.slice(2)) : '';
  // top up GoPay: biaya tetap 1.000 (aturan v4.5) diusulkan begitu tujuannya akun GoPay
  if (v.startsWith('P:')) { const g = KV.akunGopay(S.D); U.N.biaya = t.pindah && t.akunPindah === v.slice(2) ? t.biaya || 0 : t.pos === 'Keluar' && v.slice(2) === g && KV.topupGopay(t.cb, KV.nomorGopay(S.D.konv, g)) ? KV.BIAYA_GOPAY : 0; } else U.N.biaya = 0;
  return true;
}

/* ---------- aksi ---------- */
const tCoba = async (f) => { try { return await f(); } catch (e) { pesan(e.message, true); return null; } };
const keTrx = (f) => { S.tf = Object.assign(KVT.F0(), f); S.tHal = 0; S.tSel = new Set(); if (S.view !== 'transaksi') ke('transaksi'); S.tU = null; S.anim.data = true; };
Object.assign(A, {
  tJenis(el) { tF().jenis = el.dataset.v; S.tHal = 0; S.anim.data = true; },
  tReset() { const f0 = Object.assign(KVT.F0(), { urut: tF().urut }); if (rvHal()) S.rf = f0; else S.tf = f0; S.tHal = 0; S.tDim = null; S.anim.data = true; },
  tDim(el) { S.tGrupPop = false; const d = el.dataset.v; S.tDim = !d && S.tDim && !el.dataset.b ? null : { dim: d, q: '' }; },
  tDimTutup() { S.tDim = null; },
  tGrupPop() { S.tGrupPop = !S.tGrupPop; S.tDim = null; },
  tGrupPilih(el) { if (rvHal()) S.rGrup = el.dataset.v; else S.tGrup = el.dataset.v; S.tHal = 0; S.tGrupPop = false; S.anim.data = true; },
  tNilai(el) { const L = tF()[S.tDim.dim], i = L.indexOf(el.dataset.v); if (i >= 0) L.splice(i, 1); else L.push(el.dataset.v); S.tHal = 0; },
  tLepas(el) { const k = el.dataset.v, f = tF(); if (k === 'nominal') { f.min = ''; f.max = ''; } else f[k] = k === 'q' || k === 'alur' ? '' : []; S.tHal = 0; S.tDim = null; S.anim.data = true; },
  tUrut(el) { const k = el.dataset.v, f = tF(), awal = k === 'tgl' || k === 'jml' ? '-' : '+'; f.urut = f.urut.startsWith(k) ? k + (/-$/.test(f.urut) ? '+' : '-') : k + awal; S.tHal = 0; },
  tAlur(el) { const f = tF(), k = el.dataset.v; f.alur = f.alur === k ? '' : k; f.jenis = 'Semua'; S.tHal = 0; S.anim.data = true; },
  alurGeser(el) { const o = KVW.alur(S.D, X.saldo, S.view === 'beranda' ? [hYm()] : alurBulan(), MZ.hariIni()); if (o) bukaIntip(el, 'Dihitung di bulan lain', 'tanggal dan bulannya berbeda, atau tidak ada di koran', o.geserL); },
  tRinci() { S.tRinci = !S.tRinci; },
  tRinciKlik(el) { const f = tF(), k = el.dataset.k, v = el.dataset.v, on = f[k].length === 1 && f[k][0] === v; f[k] = on ? [] : [v]; f.jenis = on || k === 'tags' ? 'Semua' : el.dataset.j; S.tHal = 0; S.anim.data = true; },
  tGrupSaring(el) { const f = tF(), k = el.dataset.k, v = el.dataset.v, on = f[k].length === 1 && f[k][0] === v; f[k] = on ? [] : [v]; S.tHal = 0; S.anim.data = true; },
  tPilihGrup(el) { A.tPilih(el); },
  tSemua(el) { S.tHal = +el.dataset.v ? -1 : 0; S.tWin = null; S.anim.data = true; },
  tMerchSaring(el) { const f = tF(), on = f.merchs.length === 1 && f.merchs[0] === el.dataset.v; f.merchs = on ? [] : [el.dataset.v]; S.tHal = 0; S.anim.data = true; },
  tHal(el) { S.tHal = (S.tHal || 0) + +el.dataset.v; S.anim.data = true; window.scrollTo(0, 0); },
  tPx(el) { const o = S.tPx = S.tPx || {}; o[el.dataset.v] = !o[el.dataset.v]; },
  tPilih(el) { const s = tSel(), ids = el.dataset.v.split(','), on = ids.every((i) => s.has(i)); ids.forEach((i) => (on ? s.delete(i) : s.add(i))); if (!s.size) S.tM = null; },
  tPilihHal() { const s = tSel(), ids = (S.tHal === -1 ? tSaring({}) : tSaring({}).slice(S.tHal * HAL_T, (S.tHal + 1) * HAL_T)).flatMap((o) => o.rows.map((t) => t.id)), on = ids.every((i) => s.has(i)); ids.forEach((i) => (on ? s.delete(i) : s.add(i))); },
  tPilihSemua() { const s = tSel(); tSaring({}).forEach((o) => o.rows.forEach((t) => s.add(t.id))); },
  tBatalPilih() { tSel().clear(); S.tM = null; },
  tmAksi(el) { const M = S.tM = S.tM || {}; S.tM = { aksi: M.aksi === el.dataset.v ? '' : el.dataset.v, tambah: el.dataset.v === 'tag', klaim: el.dataset.v === 'klaim' ? (KVQ.semua(S.D, MZ.hariIni()).find((k) => k.st !== 'selesai') || { id: '+' }).id : '' }; },
  tagIsi(el) { const o = el.dataset.k === 'cN' ? S.catat : S.tU && S.tU.N; if (o) o.tag = KVT.gabungTag(o.tag, el.dataset.v); },
  tmTambah(el) { S.tM.tambah = !!el.dataset.v; },
  async tmJalan() { await tCoba(async () => {
    const M = S.tM, i = document.querySelector('[data-i="tmTeks"]'), teks = i ? i.value.trim() : '', L = tTerpilih();
    if (['ket', 'tag'].includes(M.aksi) && M.tambah && !teks) throw new Error('Isi teks yang mau ditambahkan.');
    if (M.aksi === 'pindah') { const H = KVS.massalPindah(S.D, L, M.akun), w = lewatT(H.lewat); if (!H.n) return pesan('Tidak ada yang bisa dijadikan pindah' + (w ? ' (dilewati: ' + w + ').' : '.'));
      const pv = KVS.pratinjau(S.raw, H.R, H.tandai, S.cfg), hit = (re) => pv.filter((x) => re.test(x)).length, ringkas = [[/^Dipasangkan/, 'tersambung ke baris koran ' + M.akun], [/^Sisi di/, 'sisi ' + M.akun + ' dicatat (akun tanpa koran)'], [/^Koran .* belum mencakup/, 'menunggu koran ' + M.akun], [/belum ketemu/, 'belum ketemu pasangannya → halaman Pindah']].map(([re, lab]) => hit(re) ? hit(re) + ' ' + lab : '').filter(Boolean);
      if (!await tanya('Jadikan ' + H.n + ' transaksi pindah ke ' + M.akun + '?', (ringkas.length ? ringkas.join('\n') : 'Disusun sesudah disimpan.') + (pv.some((x) => /belum pernah disusun/.test(x)) ? '\n' + pv.find((x) => /belum pernah disusun/.test(x)) : '') + (w ? '\nDilewati: ' + w + '.' : ''), 'Jadikan pindah')) return;
      if (await tulis(H.R, H.n + ' transaksi jadi pindah ke ' + M.akun)) S.tM = { aksi: '' }; return; }
    const kb = M.aksi === 'klaim' && M.klaim === '+' ? KVQ.baris(S.D, teks) : null, kid = kb ? kb.id : M.klaim || '';
    const H = KVT.rencanaMassal(S.D, L, M.aksi, M.aksi === 'klaim' ? { id: kid } : M.aksi === 'subjek' ? { angId: M.v.slice(2), pinj: M.pinj } : M.aksi === 'pinj' ? { pinj: M.pinj || '' } : M.aksi === 'objek' ? { obj: teks } : M.aksi === 'merch' ? { nama: teks } : { teks, tambah: M.tambah }), w = lewatT(H.lewat);
    if (!H.n) return pesan('Tidak ada yang berubah' + (w ? ' (dilewati: ' + w + ').' : '.')); if (kb) H.R.tambah.unshift(kb.t);
    if (!await tanya('Ubah ' + H.n + ' transaksi?', { klaim: kid ? 'Dimasukkan ke klaim ' + (kb ? kb.t.values.Nama : KVQ.nama(S.D, kid)) : 'Dilepas dari klaimnya', subjek: 'Kategori diganti', pinj: M.pinj ? 'Ditautkan ke pinjaman ' + ((S.D.pinj.find((p) => p.id === M.pinj) || {}).nama || '') : 'Tautan pinjaman dihapus', objek: 'Objek diganti menjadi "' + (teks || 'tanpa objek') + '"', merch: teks ? 'Merchant diganti menjadi "' + teks + '"' : 'Merchant dikosongkan', tag: teks ? 'Tag ' + (M.tambah ? 'ditambah' : 'diganti menjadi') + ' ' + KVT.tagL(teks).map((x) => '#' + x).join(' ') : 'Semua tag dikosongkan', ket: teks ? 'Keterangan ' + (M.tambah ? 'ditambahi' : 'diganti menjadi') + ' "' + teks + '"' : 'Keterangan dikosongkan' }[M.aksi] + '.' + (w ? '\nDilewati: ' + w + '.' : ''), 'Ubah')) return;
    if (await tulis(H.R, H.n + ' transaksi diubah')) S.tM = { aksi: '' }; }); },
  async tmHapus() { const H = KVT.rencanaHapus(S.D, tTerpilih()), w = lewatT(H.lewat); if (!H.kena.length) return pesan('Tidak ada yang bisa dihapus (' + w + ').', true);
    if (await tanya('Hapus ' + H.kena.length + ' catatan manual?', H.kena.slice(0, 6).map((t) => MZ.tglLabel(t.tgl) + ' · ' + t.akun + ' · ' + KVB.angka(t.jml)).join('\n') + (H.kena.length > 6 ? '\n+ ' + (H.kena.length - 6) + ' lagi' : '') + (w ? '\n\nDilewati: ' + w + '.' : ''), 'Hapus', true) && await tulis(H.R, H.kena.length + ' catatan dihapus')) A.tBatalPilih(); },
  // laci ubah
  async tlgKel(el) { const [id, k] = el.dataset.v.split('|'), x = KVT.cari(S.D, id), m = S.tU && S.tU.id; if (!x) return;
    await tCoba(async () => { if (await tulis(KVL.rencanaKelompok(S.D, [x], k), 'Dipindah ke ' + KVL.KEL[k]) && m && !KVT.cari(S.D, m)) { const n = m.slice(0, -1) + k; if (KVT.cari(S.D, n)) tMulai(n); else { S.tU = null; render(); } } }); },
  tlgCsv(el) { const D = S.D, X = KVL.rincianTerima(D, KVT.cari(D, el.dataset.v) || {}); if (!X) return; const pj = D.pinj.find((q) => q.id === X.pinj); unduhTeks(('Talangan ' + (pj ? pj.nama : X.pinj) + ' ' + MZ.ymLabel(X.bln)).replace(/[^\p{L}\p{N} ._-]/gu, '') + '.csv', KVX.tulisCsv(KVX.csvTalangan(D, X.L))); },
  async tlgPinj(el) { if (!await tTinggalkan()) return; S.tU = null; ke('pinjaman'); A.lPjUbah({ dataset: { v: el.dataset.v } }); },
  async tBuka(el) { if (S.tU && S.tU.id === el.dataset.v) return; if (!await tTinggalkan()) return; tMulai(el.dataset.v); },
  async tTutup() { if (!await tTinggalkan()) return; S.tU = null; S.pk = null; buangAngBaru(); },
  async tGeser(el) { const L = S.tNav || [], id = L[L.indexOf(S.tU.id) + +el.dataset.v]; if (id && await tTinggalkan()) tMulai(id); },
  async tSimpan() { await tCoba(async () => { const t = KVT.cari(S.D, S.tU.id), H = KVT.rencanaUbah(S.D, t, S.tU.N); KVQ.laci(S.D, t, S.tU.N, H.R); if (!H.R.ubah.length && !H.R.tambah.length && !H.R.hapusBaris.length) { S.tU = null; buangAngBaru(); return; /* tidak ada perubahan (mis. hanya menambah bukti, yang langsung tersimpan) → Selesai = tutup */ } if (await tJalankan(H, 'Transaksi', true)) { S.tU = null; rvSegar(); } }); },
  async tHapus() { const t = KVT.cari(S.D, S.tU.id), H = KVT.rencanaHapus(S.D, [t]);
    if (!H.kena.length && H.lewat.pasangan) { const k = KVT.lawan(S.D, t).find((s) => s.kvId); if (k && await tanya('Hapus catatan sementara ini?', 'Catatan ini sisi lawan dari pindah ' + k.akun + ' ' + MZ.tglLabel(k.tgl) + ' (' + KVB.angka(k.jml) + '). Selama baris koran itu tercatat pindah ke ' + t.akun + ', catatan ini dibuat lagi.\n\nBuka baris koran itu lalu pilih kategorinya (bukan pindah) — catatan sementara ini ikut terhapus.', 'Buka baris koran')) tMulai(k.id); return; }
    if (!H.kena.length) return pesan('Tidak bisa dihapus: ' + lewatT(H.lewat) + '.', true);
    if (await tanya('Hapus catatan ini?', H.kena.map((x) => MZ.tglLabel(x.tgl) + ' · ' + x.akun + ' · ' + KVB.angka(x.jml)).join('\n'), 'Hapus', true) && await tulis(H.R, 'Catatan dihapus')) S.tU = null; },
  async tDuplikat() { if (!await tTinggalkan()) return; const t = KVT.cari(S.D, S.tU.id), o = KVT.item(S.D, t), P = o.jenis === 'Pindah', [a, b] = P ? pindahDua(o) : [t.akun, ''];
    cMulai({ pos: P ? 'Pindah' : t.pos, tgl: MZ.hariIni(), akun: S.D.akunBy[a] ? a : t.akun, akunPindah: P && S.D.akunBy[b] ? b : '', jml: o.jml, biaya: t.biaya || 0, angId: P || o.parts ? '' : t.angId, merch: P ? '' : t.merch || '', ket: KVT.polos(t.ket), tag: t.tag || '', pinj: P ? '' : t.idPinjaman || '', dari: MZ.tglLabel(t.tgl) + ' · ' + t.akun }); },
  tBagTambah() { S.tU.N.bagian.push({ angId: '', jml: 0 }); },
  tBagHapus(el) { const B = S.tU.N.bagian; B.splice(+el.dataset.v, 1); if (B.length < 2) { const t = KVT.cari(S.D, S.tU.id); if (!KVT.pecahan(S.D, t)) { S.tU.N.v = B[0] && B[0].angId ? 'A:' + B[0].angId : S.tU.N.v; S.tU.N.bagian = null; } } },
  tBagSisa() { const B = S.tU.N.bagian, t = KVT.cari(S.D, S.tU.id), tot = KVT.item(S.D, t).jml; B[B.length - 1].jml += tot - B.reduce((s, b) => s + (b.jml || 0), 0); },
  tBatalPecah() { S.tU.N.bagian = null; },
  async tGabung() { await tCoba(async () => { const N = S.tU.N, t = KVT.cari(S.D, S.tU.id), o = KVT.item(S.D, t), a = S.D.angBy[N.bagian[0].angId]; if (!a) throw new Error('Pilih subjek pecahan pertama dulu.');
    if (!await tanya('Gabungkan pecahan?', o.parts.length + ' pecahan menjadi satu transaksi ' + KVB.angka(o.jml) + ' dengan kategori ' + rinNama(a) + '.', 'Gabungkan')) return; if (await tulis(KVT.rencanaPecah(S.D, t, [{ angId: a.id, jml: o.jml }], { merch: N.merch, ket: N.ket, tag: N.tag }).R, 'Pecahan digabung')) S.tU = null; }); },
  async tKonteks(el) { if (!await tTinggalkan()) return; const k = el.dataset.k, t = KVT.cari(S.D, S.tU.id); if (k === 'angIds') { S.thn = t.bln.slice(0, 4); S.bln = t.bln.slice(4); } else S.bln = ''; keTrx({ [k]: [el.dataset.v] }); },
  tIntip(el) { const t = KVT.cari(S.D, S.tU.id), k = el.dataset.k, v = el.dataset.v, sub = k === 'angIds', L = S.D.trx.filter((x) => (sub ? x.angId === v && x.bln === t.bln : x.merch === v)); bukaIntip(el, sub ? rinNama(S.D.angBy[v]) : v, sub ? MZ.ymLabel(t.bln) : 'semua waktu', L, { f: { [k]: [v] }, ym: sub ? t.bln : '' }, 1); },
  async tKeKoran(el) { if (!await tTinggalkan()) return; S.tU = null; await A.rvBuka(el); },
  keTrxAkun(el) { S.form = null; S.bln = ''; keTrx({ akun: [el.dataset.v] }); },
  tNotif(el) { keTrx({ ids: el.dataset.v.split('~') }); S.notif = false; },
  // catat
  cBuka(el) { const a = (el && el.dataset && el.dataset.v) || (S.form && S.form.nama) || S.lKoran || (S.view === 'transaksi' && S.tf && S.tf.akun && S.tf.akun.length === 1 ? S.tf.akun[0] : ''); cMulai(a && S.D.akunBy[a] ? { akun: a } : null); },
  async cTutup() { const C = S.catat; if (cKotor() && !await tanya('Batalkan catatan?', 'Isian yang belum disimpan akan hilang.', 'Batalkan', true)) return; C.bukti.forEach((b) => buangBuktiUji(b.id)); S.catat = null; S.pk = null; buangAngBaru(); },
  cPos(el) { const C = S.catat; if (C.pos === el.dataset.v) return; const dulu = C.pos; C.pos = el.dataset.v; if (!(dulu === 'Keluar' && C.pos === 'Ditalangi') && !(dulu === 'Ditalangi' && C.pos === 'Keluar')) C.angId = ''; if (C.pos === 'Ditalangi' && !C.pinj) { const h = S.D.pinj.filter((p) => p.jenis !== 'Piutang'); if (h.length === 1) C.pinj = h[0].id; } if (C.pos === 'Ditalangi' && !(C.baris && C.baris.length)) C.baris = [Object.assign(tlBaris(), { angId: C.angId, jml: C.jml, merch: C.merch, ket: C.ket })]; },
  cKel(el) { S.catat.kel = el.dataset.v; },
  cPdBatal() { S.catat.pdBaru = null; },
  async cPdBaru() { await tCoba(async () => { const C = S.catat, nm = String(C.pdBaru || '').replace(/\s+/g, ' ').trim(), R = KVM.rencanaSubjek(S.D, nm); if (!await tulis(R, 'Subjek pindah ' + nm)) return; C.pdBaru = null; const F = KVM.formPindah(S.D, C), a = F.subs.find((x) => MZ.norm(x.subj) === MZ.norm(nm)); if (a) C.pdId = a.id; KVM.sesuaikanPindah(S.D, C, 'pdId'); }); },
  cTlTambah() { S.catat.baris.push(tlBaris()); }, cTlHapus(el) { const B = S.catat.baris; B.splice(+el.dataset.v, 1); if (!B.length) B.push(tlBaris()); },
  cCepat() { const i = document.querySelector('[data-i="cCepat"]'), q = String(i ? i.value : '').trim(); if (!q) return pesan('Ketik dulu, mis. "kopi 28rb tunai kemarin".', true); const C = S.catat, o = KVT.cepat(S.D, q, C.akun); Object.assign(C, o, { q, jml: o.jml || C.jml, ket: o.ket || '', biaya: 0, pdId: '' }); if (o.pos === 'Pindah') KVM.sesuaikanPindah(S.D, C, 'akunPindah'); if (!o.jml) pesan('Jumlahnya belum terbaca.', true); else if (o.pos !== 'Pindah' && !o.angId) pesan('Kategorinya belum dikenali — pilih di bawah.'); },
  async cSimpan(el) { await tCoba(async () => {
    const C = S.catat, D = S.D, TL = C.pos === 'Ditalangi'; if (C.pos === 'Pindah') KVM.sesuaikanPindah(D, C, 'akunPindah'); if (C.pos === 'Pindah' && !C.pdId && C.akunPindah) throw new Error('Pilih subjek pindahnya.'); const H = TL ? KVL.rencanaTalangan(D, Object.assign({}, C, { bukti: teksBukti(C.bukti), baris: (C.baris || []).filter((b) => b.jml || b.angId || b.merch || b.ket) })) : KVT.rencanaCatat(D, Object.assign({}, C, { bukti: teksBukti(C.bukti) })), ada = TL ? null : KVT.sudahAda(D, C);
    if (ada && !await tanya(ada.L.length ? 'Mungkin sudah ada di koran' : 'Koran sudah mencakup tanggal ini', (ada.L.length ? ada.L.slice(0, 3).map((x) => MZ.tglLabel(x.tgl) + ' · ' + (x.cb || x.subj) + ' · ' + KVB.angka(x.jml)).join('\n') + '\n\n' : '') + 'Catatan baru di ' + C.akun + ' tidak akan punya baris koran: statusnya "Tidak di koran" dan tidak dihitung di saldo.', 'Tetap simpan', true)) return;
    if (!TL) { S.cfg = Object.assign({}, S.cfg, { akunCatat: C.akun }); SEC.simpanCfg(S.cfg).catch(() => {}); }
    if (!await tulis(H.R, TL ? 'Talangan dicatat · hutang ' + ((D.pinj.find((p) => p.id === C.pinj) || {}).nama || '') + ' bertambah' : 'Transaksi dicatat')) return; { const ym = (C.pos !== 'Pindah' && C.bln) || KV.ymAng(C.tgl), luar = !periodeY().includes(ym) ? 'Dicatat di ' + MZ.ymLabel(ym) + ' — di luar bulan yang sedang tampil.' : ''; const inf = H.tandai ? H.info.filter((x) => !/^Pasangannya di koran /.test(x)).concat(KVS.statusTandai(S.D, H.tandai)) : H.info; if (inf.length || luar) pesan(inf.concat(luar || []).join(' ')); }
    if (el && el.dataset.v === 'lagi') cMulai(TL ? { pos: 'Ditalangi', tgl: C.tgl, pinj: C.pinj, kel: C.kel, baris: [tlBaris()] } : { pos: C.pos, tgl: C.tgl, akun: C.akun, akunPindah: '', pdKat: C.pdKat, pdId: C.pdId }); else S.catat = null; }); },
  // bukti
  async bkIzin() { try { await G.izinDrive(S.cfg && S.cfg.email); try { await SEC.taruh('tok', G.sesi()); } catch (e) {} pesan('Google Drive diizinkan. Sekarang bukti bisa ditambah dan dilihat.'); } catch (e) { pesan(e.message, true); } },
  async bkCari() { if (!G.driveOk()) await A.bkIzin(); if (!G.driveOk()) return; await tCoba(async () => {
    let F; S.busy = 'Mencari foto bukti di Google Drive…'; render(); try { F = await G.cariBukti(); } catch (e) { throw new Error(e.message === 'SESI_HABIS' ? 'Sesi Google habis — masuk lagi, lalu ulangi.' : e.message); } finally { S.busy = ''; }
    const H = KVT.cariBukti(S.D, F, idBukti), n = H.pasang.length; S.bkC = H; if (!F.length) return pesan('Tidak ada foto bukti dari aplikasi ini di Google Drive.', true); if (!n) return pesan(H.ragu.length + H.tak.length ? 'Tidak ada yang bisa disambungkan otomatis. Lihat daftarnya.' : 'Semua foto sudah tersambung.');
    if (await tanya('Sambungkan ' + n + ' foto?', n + ' foto cocok dengan transaksinya' + (H.ragu.length ? ', ' + H.ragu.length + ' perlu dipilih sendiri' : '') + (H.tak.length ? ', ' + H.tak.length + ' belum ketemu' : '') + '.\nHanya kolom Bukti yang diisi. File di Drive tidak diubah.', 'Sambungkan') && await tulis(KVT.rencanaBukti(S.D, H.pasang, gabungBukti), n + ' foto bukti disambungkan')) S.bkC = KVT.cariBukti(S.D, F, idBukti); }); },
  async bkPasang(el) { const H = S.bkC, o = H && H.ragu.find((x) => x.f.id === el.dataset.k), t = KVT.cari(S.D, el.dataset.v); if (!o || !t) return; if (await tulis(KVT.rencanaBukti(S.D, [{ f: o.f, t }], gabungBukti), 'Foto bukti disambungkan')) { H.ragu = H.ragu.filter((x) => x !== o); H.sudah++; } },
  async bkTambah(el) { if (!G.driveOk()) return A.bkIzin(); const id = el.dataset.v; pilihFileBukti(async (fs) => { const L = await unggahBanyak(fs, KVT.cari(S.D, id) || {}), t = KVT.cari(S.D, id); if (L && t) await tulis({ ubah: [{ sheet: 'Transaksi', row: t._r, kolom: 'Bukti', lama: t.bukti, baru: teksBukti(daftarBukti(t.bukti).concat(L)) }], tambah: [], hapusBaris: [] }, L.length + ' bukti'); }); },
  async bkHapus(el) { const [id, i] = el.dataset.v.split('|'), t = KVT.cari(S.D, id), L = daftarBukti(t.bukti), b = L[+i]; if (!b || !await tanya('Hapus bukti ' + (+i + 1) + '?', 'Tautannya dihapus dari transaksi ini. File yang diunggah dari UJI dipindah ke Sampah Google Drive; file lain tidak disentuh.', 'Hapus', true)) return;
    L.splice(+i, 1); if (await tulis({ ubah: [{ sheet: 'Transaksi', row: t._r, kolom: 'Bukti', lama: t.bukti, baru: teksBukti(L) }], tambah: [], hapusBaris: [] }, 'Bukti dihapus')) buangBuktiUji(b.id); },
  async bkCatat() { if (!G.driveOk()) return A.bkIzin(); pilihFileBukti(async (fs) => { const C = S.catat, L = await unggahBanyak(fs, C); if (!L) return; if (S.catat === C) C.bukti = C.bukti.concat(L); else L.forEach((b) => buangBuktiUji(b.id)); render(); }); },
  bkCatatHapus(el) { const b = S.catat.bukti.splice(+el.dataset.v.split('|')[1], 1)[0]; if (b) buangBuktiUji(b.id); },
  bkLihat(el) { const [r, i] = el.dataset.v.split('|'); S.bkL = { r, i: +i || 0 }; },
  bkGeser(el) { const n = bkDaftar(S.bkL).length; S.bkL.i = (S.bkL.i + +el.dataset.v + n) % n; },
  bkTutup(el, ev) { if (ev && ev.target && ev.target.closest('img,iframe')) return; S.bkL = null; }
});

/* ---------- isian: disimpan ke keadaan saat mengetik; layar digambar ulang saat selesai (change) ---------- */
const NOMN = new Set(['jml', 'biaya']);
function inputT(el, ketik) {
  const k = el.dataset.i, n = el.dataset.n, v = el.value, isi = (o) => { o[n] = NOMN.has(n) ? NOM.sen(v) : v; };
  if (k === 'tN') { if (S.tU) isi(S.tU.N); } else if (k === 'cN') { const C = S.catat; if (C && n === 'pdId' && v === '+') C.pdBaru = ''; else if (C) { isi(C); if (n === 'pdId') C.pdBaru = null; } if (C && C.pos === 'Pindah' && !ketik && ['pdKat', 'pdId', 'akun', 'akunPindah'].includes(n)) { if (n === 'pdKat') { const a = S.D.angBy[C.pdId], b = a && KVM.barisPindah(S.D).find((x) => x.kat === v && MZ.norm(x.subj) === MZ.norm(a.subj)); C.pdId = b ? b.id : ''; } KVM.sesuaikanPindah(S.D, C, n); } } else if (k === 'cCepat') { if (S.catat) S.catat.q = v; return true; }
  else if (k === 'tBagian') { if (S.tU && S.tU.N.bagian) S.tU.N.bagian[+n].jml = NOM.sen(v); } else if (k === 'tmPinj') { if (S.tM) S.tM.pinj = v; } else if (k === 'tmKlaim') { if (S.tM && !ketik) { S.tM.klaim = v; render(); } } else if (k === 'tmAkun') { if (S.tM && !ketik) { S.tM.akun = v; render(); } } else if (k === 'tGrup') { if (!ketik) { S.tGrup = v; S.tHal = 0; S.anim.data = true; render(); } } else if (k === 'tPinjB') { if (S.tU && S.tU.N.bagian) S.tU.N.bagian[+n].pinj = v; } else if (k === 'cTl') { const [i, f] = n.split('.'); if (S.catat && S.catat.baris && S.catat.baris[+i]) S.catat.baris[+i][f] = f === 'jml' ? NOM.sen(v) : v; } else if (k === 'tmTeks') { if (S.tM) S.tM.teks = v; return true; }
  else if (k === 'tCari') { tF().q = v; S.tHal = 0; if (ketik) cariNanti(); return true; }
  else if (k === 'tDimCari') { if (S.tDim) S.tDim.q = v; if (ketik) cariNanti(); return true; }
  else if (k === 'tMin' || k === 'tMax') { tF()[k === 'tMin' ? 'min' : 'max'] = v.trim(); S.tHal = 0; } else return false;
  // saat mengetik cukup nyalakan tombol Simpan; gambar ulang menunggu "change" supaya kursor tidak terganggu
  if (ketik) { const b = document.querySelector('[data-a="tSimpan"]'); if (b && k !== 'cN') b.textContent = tKotor() ? 'Simpan' : 'Selesai'; } else if (el.type === 'date') { const b = document.querySelector('[data-a="tSimpan"]'); if (b && k === 'tN') b.textContent = tKotor() ? 'Simpan' : 'Selesai'; inputT.tgl = true; } else gambarNanti();
  return true;
}
/* gambarNanti, nominal (NOM), Enter, klik di luar: PENGATUR di ui.js */

/* ===== jendela "Tampilkan semua" (masukan 20 Des: lag) =====
   Hanya ±(layar + 120) baris di sekitar posisi gulir yang dibuat; tinggi rata-rata baris diukur dari yang tampil.
   Digulir → jendela bergeser bila posisi sudah lewat 30 baris dari jendela terakhir (PENGATUR.GULIR). */
const JENDELA = { lebih: 60, sisa: 120, geser: 30 };
function tJendela(n) {
  const H = S.tTinggi || (diHP2() ? 64 : 60), w = S.tWin || { a: 0 }, a = Math.max(0, Math.min(w.a, Math.max(0, n - 1))), b = Math.min(n, a + Math.ceil((window.innerHeight || 900) / H) + JENDELA.sisa);
  return { a, b, H };
}
function tGulir() {
  if (S.scr !== 'app' || S.view !== 'transaksi' || S.tHal !== -1) return;
  const L = [...document.querySelectorAll('.kvt-tb tbody tr.kvt-r, .kv2-list .kvt-hr')]; if (L.length < 6) return;
  const t0 = L[0].getBoundingClientRect().top, t1 = L[L.length - 1].getBoundingClientRect().bottom, H = (t1 - t0) / L.length; if (H > 20) S.tTinggi = H;
  const w = S.tWin || { a: 0 }, awal = t0 + window.scrollY - w.a * (S.tTinggi || H);   // posisi baris pertama seluruh daftar
  const a = Math.max(0, Math.floor((window.scrollY - awal) / (S.tTinggi || H)) - JENDELA.lebih);
  if (Math.abs(a - w.a) >= JENDELA.geser || (a === 0 && w.a)) { S.tWin = { a }; if (!tGulir.r) tGulir.r = requestAnimationFrame(() => { tGulir.r = 0; render(); }); }
}
PENGATUR.GULIR.push(tGulir);
