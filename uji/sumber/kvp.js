/* ===== KVP · bereskan pindah (uji) — logika murni =====
   Semua baris koran yang tersimpan sebagai pindah dicocokkan sekaligus lintas akun & bulan, bukan satu per satu:
   - auto  : bisa disambungkan tanpa menebak (pasang dua baris koran · buat sisi lawan yang hilang · samakan nominal catatan sementara)
   - sisa  : korannya ada tetapi pasangannya memang tidak ada → perlu diputuskan pengguna, lengkap dengan alasan & calonnya
   Pasangan yang sudah benar tidak pernah dilepas; paling jauh ditukar dengan baris bernominal sama supaya semua kebagian. */
const KVP = {};
/* dari v8.6 MZ.rencanaPindah: baris yang memang terlihat sebagai transfer, bukan belanja QR/debit yang kebetulan nominalnya sama */
KVP.TF = /TRSF|TRANSFER|BI-?FAST|\bIF\b|CENAIDJA|SWITCHING|FTFVA|FTSCY|KARTU KREDIT|PEMBAYARAN|PAYMENT|TOP ?UP|GOPAY|E-BANKING|INCOMING/i;
KVP.BELI = /QR\s*\d|TRANSAKSI DEBIT|DEBIT TGL|KARTU DEBIT|\bEDC\b/i;
KVP.RE_MASUK = /\btop\s*-?\s*up\b|\bisi (?:ulang|saldo)\b/i;
KVP.periksa = function (D, P) {
  if (D._kvpB && D._kvpB.P === P) return D._kvpB;
  const T = {}; D.trx.forEach((t) => { if (t.kvId && KVB.sah(D, t)) (T[t.kvId] = T[t.kvId] || []).push(t); });
  const kunci = (t) => KV.terkunci(D, t.akun, t.rekon), S1 = Object.values(T).filter((L) => L.length === 1).map((L) => L[0]), hari = (a, b) => KV.jarak(a.tgl, b.tgl);
  const pas = {}, taut = (x, m) => { pas[x.id] = m; pas[m.id] = x; }, lw = (t) => KVT.lawan(D, t);
  const saling = (x, m) => x.pindah && m.pindah && x.akunPindah === m.akun && m.akunPindah === x.akun;
  // 1. yang sudah berpasangan tetap
  S1.filter((x) => x.pindah && x.pos === 'Keluar').forEach((x) => { const m = lw(x).find((s) => s.kvId && KVB.sah(D, s) && T[s.kvId].length === 1 && saling(x, s) && s.jml <= x.jml && !pas[s.id]); if (m) taut(x, m); });
  // 1b. transfer yang sudah dipecah: tiap bagian keluar berpasangan dengan satu baris masuk
  Object.values(T).filter((L) => L.length > 1 && L.every((t) => t.pindah && t.pos === 'Keluar')).forEach((L) => L.forEach((x) => { const m = lw(x).find((s) => s.kvId && T[s.kvId] && T[s.kvId].length === 1 && saling(x, s) && s.jml === x.bersih && !pas[s.id]); if (m) taut(x, m); }));
  (P || []).forEach((p) => { if (p.status !== 'lengkap' || p.pecah) return; const x = (T[p.kKeluar.id] || [])[0], m = (T[p.kMasuk.id] || [])[0]; if (x && m && T[x.kvId].length === 1 && T[m.kvId].length === 1 && !pas[x.id] && !pas[m.id] && saling(x, m) && !kunci(x) && !kunci(m)) taut(x, m); });
  // 1c. pasangan dari pembayaran gabungan / pecahan di kedua sisi: Id Pindah sama, saling menunjuk, nominal sama → tetap (baris boleh bagian dari pecahan)
  { const I = {}; D.trx.forEach((t) => { if (t.pindah && t.idPindah && t.kvId && KVB.sah(D, t)) (I[t.idPindah] = I[t.idPindah] || []).push(t); });
    Object.values(I).forEach((L) => { if (L.length !== 2) return; const x = L.find((t) => t.pos === 'Keluar'), m = L.find((t) => t.pos === 'Masuk'); if (x && m && !pas[x.id] && !pas[m.id] && saling(x, m) && x.bersih === m.jml && (T[x.kvId].length > 1 || T[m.kvId].length > 1)) taut(x, m); }); }
  // 2. calon pasangan: nominal sama (atau selisih biaya transfer wajar), tanggal berdekatan, tujuan sama
  const tetap = new Set(Object.keys(pas)), G = KV.akunGopay(D), M = {}; S1.forEach((m) => { if (m.pos === 'Masuk' && !kunci(m)) (M[m.akun] = M[m.akun] || []).push(m); });
  const langsung = (x) => x.akunPindah === G && KVC.GOJ_RE.test(x.cb || '') && !KV.TOPUP_GOPAY.test(x.cb || '');   // kartu membayar Gojek: hanya pindah bila nominalnya persis sama dengan top up
  const biayaG = (x, m) => m.akun === G && x.jml - m.jml === KV.BIAYA_GOPAY;
  const calonMasuk = (x) => (M[x.akunPindah] || []).filter((m) => m.akun !== x.akun && (m.jml === x.jml || (KV.bolehBiaya(x.jml, m.jml) && !langsung(x))) && hari(x, m) <= KVT.hariPindah(D, x.akun, m.akun)).map((m) => {
    const teks = KVP.RE_MASUK.test(m.cb || '') && (D.akunBy[m.akun] || {}).jenis === 'tampungan', tf = !m.pindah && !m.idPinjaman && KVP.TF.test(m.cb || '') && !KVP.BELI.test(m.cb || '') && hari(x, m) <= KV.HARI_PINDAH;
    // seperti v8.6: (a) sisi lawan berupa transfer yang tercatat pemasukan/pengeluaran biasa; (b) cukup satu sisi yang menunjuk akun yang benar
    const j = saling(x, m) ? 0 : !m.pindah && teks ? 2 : tf ? 3 : m.pindah && !tetap.has(m.id) ? 4 : -1;
    return j < 0 ? null : { x, m, c: hari(x, m) + j + (m.jml === x.jml || biayaG(x, m) ? 0 : 3) }; }).filter(Boolean).sort((a, b) => a.c - b.c);
  const X1 = S1.filter((x) => x.pindah && x.pos === 'Keluar' && x.akunPindah && !kunci(x)), E = {}; X1.forEach((x) => { E[x.id] = calonMasuk(x); });
  [].concat(...X1.map((x) => E[x.id])).sort((a, b) => a.c - b.c || a.x.tgl.localeCompare(b.x.tgl)).forEach((e) => { if (!pas[e.x.id] && !pas[e.m.id]) taut(e.x, e.m); });
  // 3. masih ada yang belum kebagian → tukar pasangan bernominal sama sampai semua kebagian (jalur penambah)
  X1.filter((x) => !pas[x.id]).forEach((x0) => {
    const dari = {}, antre = [x0], lihat = new Set(); let akhir = null;
    while (antre.length && !akhir) { const x = antre.shift(); for (const e of E[x.id]) { if (lihat.has(e.m.id)) continue; lihat.add(e.m.id); dari[e.m.id] = x; const y = pas[e.m.id]; if (!y) { akhir = e.m; break; } if (E[y.id]) antre.push(y); } }
    while (akhir) { const x = dari[akhir.id], lama = pas[x.id]; taut(x, akhir); akhir = x === x0 ? null : lama; }
  });
  // 4. susun hasil
  const auto = [], sisa = [], kena = new Set(), ambil = new Set(), rapi = (x, m) => { const a = lw(x), b = lw(m); return saling(x, m) && x.idPindah && x.idPindah === m.idPindah && a.length === 1 && b.length === 1 && (x.biaya || 0) === x.jml - m.jml; };
  // 3b. tidak ada pasangan tunggal: dibayarkan ke beberapa baris masuk di akun tujuan yang jumlahnya persis (≤ 3 hari)
  X1.filter((x) => !pas[x.id]).forEach((x) => {
    const C = (M[x.akunPindah] || []).filter((m) => !pas[m.id] && !ambil.has(m.id) && m.akun !== x.akun && hari(x, m) <= KV.HARI_PINDAH && (saling(x, m) || (!m.pindah && !m.idPinjaman && !KVP.BELI.test(m.cb || '') && (KVP.TF.test(m.cb || '') || (D.akunBy[m.akun] || {}).jenis === 'kartu'))))
      .sort((a, b) => hari(x, a) - hari(x, b));
    const g = KV.cariJumlah(C, x.jml, (m) => m.jml, 3, (m) => hari(x, m) + (saling(x, m) ? 0 : 1));
    if (!g || lw(x).concat(...g.map(lw)).some(kunci)) return;
    g.forEach((m) => ambil.add(m.id)); kena.add(x.id); g.forEach((m) => kena.add(m.id)); auto.push({ jenis: 'pecah', x, ms: g, ganti: g.some((m) => !m.pindah), tgl: x.tgl }); });
  /* 3c. pembayaran gabungan (kartu kredit ↔ GoPay/Shopee, dll.): di tanggal yang SAMA antara dua akun, beberapa baris di satu sisi
     = beberapa baris di sisi lain bila jumlahnya persis sama. Minimal satu sisi sudah tercatat pindah ke akun lawannya.
     Yang dicoba: semua vs semua, lalu sebagian baris (≤ 6) yang jumlahnya pas. Tiap bagian jadi pasangan sendiri (baris dipecah seperlunya). */
  { const bebas = (t) => !pas[t.id] && !ambil.has(t.id) && !kena.has(t.id) && !kunci(t) && t.kvId && T[t.kvId] && T[t.kvId].length === 1 && !t.idPinjaman;
    const layak = (t, lawan) => (t.pindah ? t.akunPindah === lawan : !KVP.BELI.test(t.cb || '') && (KVP.TF.test(t.cb || '') || KVP.RE_MASUK.test(t.cb || '') || KVC.GOJ_RE.test(t.cb || '') || /shopee|tokopedia|ovo|dana\b/i.test(t.cb || '')));
    const K = {}; S1.forEach((t) => { if (!t.pindah || !t.akunPindah || !bebas(t)) return; const [a, b] = t.pos === 'Keluar' ? [t.akun, t.akunPindah] : [t.akunPindah, t.akun]; K[t.tgl + '|' + a + '|' + b] = 1; });
    Object.keys(K).sort().forEach((k) => { const [tg, a, b] = k.split('|');
      const XS = S1.filter((t) => t.akun === a && t.pos === 'Keluar' && t.tgl === tg && bebas(t) && layak(t, b)), MS = S1.filter((t) => t.akun === b && t.pos === 'Masuk' && t.tgl === tg && bebas(t) && layak(t, a));
      if (!XS.length || !MS.length || (XS.length === 1 && MS.length === 1)) return;
      const jum = (L) => L.reduce((s, t) => s + t.jml, 0), sk = (t) => (t.pindah ? 0 : 1);
      let gx = null, gm = null;
      if (jum(XS) === jum(MS)) { gx = XS; gm = MS; }
      else { // sebagian: satu baris di satu sisi = beberapa di sisi lain, atau semua di satu sisi = sebagian sisi lain
        const coba = (A1, B1) => { for (const s1 of [A1].concat(A1.length > 1 ? A1.map((t) => [t]) : [])) { const g = KV.cariJumlah(B1, jum(s1), (t) => t.jml, 6, sk); if (g) return [s1, g]; } return null; };
        const r1 = coba(XS, MS), r2 = !r1 && coba(MS, XS); if (r1) [gx, gm] = r1; else if (r2) [gm, gx] = r2; }
      if (!gx || !gx.length || !gm.length || (gx.length === 1 && gm.length === 1)) return;
      if (gx.concat(gm).some((t) => lw(t).some((s) => !gx.includes(s) && !gm.includes(s) && kunci(s)))) return;
      gx.concat(gm).forEach((t) => { kena.add(t.id); ambil.add(t.id); }); auto.push({ jenis: 'gabung', xs: gx, ms: gm, x: gx[0], ganti: gx.concat(gm).some((t) => !t.pindah), tgl: tg }); }); }
  X1.forEach((x) => { const m = pas[x.id]; if (!m || rapi(x, m)) return; if (lw(x).concat(lw(m)).some(kunci)) return; kena.add(x.id); kena.add(m.id); auto.push({ jenis: 'pasang', x, m, ganti: !m.pindah, tgl: x.tgl }); });
  const nomG = G ? KV.nomorGopay(D.konv, G) : '';
  S1.filter((t) => t.pindah && !pas[t.id] && !kena.has(t.id)).forEach((t) => {
    const L = lw(t), A2 = t.akunPindah, ada = A2 && D.akunBy[A2], keluar = t.pos === 'Keluar', perlu = keluar ? t.bersih : t.jml, cakup = ada && D.koranAkun[A2] && KVT.tercakup(D, A2, t.tgl), kc = kunci(t) || L.some(kunci);
    if (ada && !cakup) {
      if (kc) return;
      const L2 = L.filter((s) => s.akun === A2);
      if (!L2.length) { if (!KV.terkunci(D, A2, MZ.ymOfTgl(t.tgl))) auto.push({ jenis: 'sisi', x: t, tgl: t.tgl }); }
      else if (keluar && L2.length === 1 && !L2[0].kvId && L2[0].jml !== perlu) auto.push({ jenis: 'samakan', x: t, m: L2[0], tgl: t.tgl });
      return;
    }
    const n = t.jml, dekat = !ada ? [] : D.konv.filter((k) => k.akun === A2 && (keluar ? k.kredit : k.debet) > 0 && KV.jarak(k.tgl, t.tgl) <= KV.HARI_PINDAH).map((k) => { const v = k.kredit || k.debet, b = keluar ? n - v : v - n, t2 = (T[k.id] || []).length === 1 ? T[k.id][0] : null; return { k, biaya: b, hari: Math.abs(MZ.hariSelisih(k.tgl, t.tgl)), t: t2, pas: t2 && pas[t2.id] || null }; })
      .filter((o) => o.biaya >= 0 && o.biaya <= Math.max(2500000, Math.round(n * 0.05))).sort((a, b) => !!a.pas - !!b.pas || a.biaya - b.biaya || a.hari - b.hari);
    const bebas = dekat.filter((o) => !o.pas && o.t && !kunci(o.t)).slice(0, 3), dip = dekat.filter((o) => o.pas);
    const tu = KV.TOPUP_GOPAY.exec(t.cb || ''), nomorLain = keluar && A2 === G && tu && tu[1] && nomG && tu[1].slice(-8) !== nomG ? tu[1] : '';
    const kartu = keluar && A2 === G && KVC.GOJ_RE.test(t.cb || '') && !KV.TOPUP_GOPAY.test(t.cb || '') && !bebas.some((o) => !o.biaya);
    // pasangannya sudah dipakai salinan baris ini dari file koran lain (dua file koran tumpang tindih)
    const kb = KV.kembar(D).by[t.kvId], kembar = kb && dip.some((o) => o.pas && o.pas.kvId === kb.id) ? kb : null;
    sisa.push({ t, sem: L.filter((s) => !s.kvId), lawan: A2 || '', bebas, dip, nomorLain, kunci: kc, kembar, sebab: !ada ? 'akun' : kembar ? 'kembar' : kartu ? 'kartu' : nomorLain ? 'nomor' : bebas.length ? 'calon' : dip.length ? 'habis' : 'kosong' });
  });
  // satu pindah cukup diputuskan sekali: sisi masuk yang sudah muncul sebagai calon sisi keluar ikut saja (tidak ditagih dua kali)
  { const ikut = new Set(); sisa.forEach((s) => { if (s.t.pos === 'Keluar') s.bebas.forEach((o) => o.t && ikut.add(o.t.id)); }); for (let i = sisa.length - 1; i >= 0; i--) if (sisa[i].t.pos === 'Masuk' && ikut.has(sisa[i].t.id)) sisa.splice(i, 1); }
  const urut = (a, b) => (a.tgl || a.t.tgl).localeCompare(b.tgl || b.t.tgl); auto.sort(urut); sisa.sort(urut);
  const kv = new Set(); auto.forEach((a) => [a.x, a.m].concat(a.ms || []).forEach((t) => t && t.kvId && kv.add(t.kvId))); sisa.forEach((s) => kv.add(s.t.kvId));
  return (D._kvpB = { P, auto, sisa, kv, pas });
};
/* satu rencana tulis untuk semuanya; nilai akhir menang atas pengosongan Id Pindah dari pasangan yang ditukar */
KVP.rencana = function (D, L) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, u = {}, dh = {};
  const gabung = (r) => { r.ubah.forEach((o) => { const k = o.row + '|' + o.kolom; if (!u[k] || o.baru !== '') u[k] = o; }); r.hapusBaris.forEach((h) => { dh[h.row] = h; }); R.tambah.push(...r.tambah); };
  L.forEach((a) => {
    if (a.jenis === 'pasang') return gabung(KVT.rencanaPasang(D, a.x.kvId, a.m.kvId).R);
    if (a.jenis === 'pecah') {   // sisi keluar dipecah sesuai baris masuk; tiap bagian berpasangan sendiri (Id Pindah sendiri)
      const r = { ubah: [], tambah: [], hapusBaris: [] }, x = a.x, info = []; KVT.cekKunci(D, [x].concat(a.ms));
      KVT.lepasLawan(D, r, KVT.lawan(D, x).filter((s) => !a.ms.includes(s)), info); a.ms.forEach((m) => KVT.lepasLawan(D, r, KVT.lawan(D, m).filter((s) => s !== x), info));
      const biaya = x.jml - a.ms.reduce((s, m) => s + m.jml, 0); if (biaya < 0) throw new Error('Yang masuk lebih besar dari yang keluar.');
      a.ms.forEach((m, i) => { const id = MZ.uid('P');
        if (!i) KVT.set(r, x, { Jumlah: (m.jml + biaya) / 100, 'Biaya Transfer': biaya / 100, 'Jumlah Bersih': m.jml / 100, 'Id Pindah': id, 'Akun Pindah': m.akun }, 'pindah dibayarkan terpisah');
        else r.tambah.push(KVT.baris(D, { tgl: x.tgl, rekon: x.rekon, bln: x.bln, akun: x.akun, pos: 'Keluar', jml: m.jml, angId: x.angId, akunPindah: m.akun, idPindah: id, cb: x.cb, ket: x.ket, kvId: x.kvId, alasan: 'pindah dibayarkan terpisah' }));
        KVT.jadikanSisi(D, r, m, x.akun, id); if (m.biaya) KVT.set(r, m, { 'Biaya Transfer': 0, 'Jumlah Bersih': m.jml / 100 }, 'biaya transfer'); });
      return gabung(r);
    }
    if (a.jenis === 'gabung') {   // beberapa ↔ beberapa di tanggal yang sama, jumlah sama: dibagi berurutan; tiap potongan = satu pasangan (Id Pindah sendiri)
      const r = { ubah: [], tambah: [], hapusBaris: [] }, info = [], X = a.xs.slice().sort((p, q) => q.jml - p.jml), M = a.ms.slice().sort((p, q) => q.jml - p.jml), semua = X.concat(M); KVT.cekKunci(D, semua);
      if (X.reduce((s, t) => s + t.jml, 0) !== M.reduce((s, t) => s + t.jml, 0)) throw new Error('Jumlah kedua sisi tidak sama.');
      semua.forEach((t) => KVT.lepasLawan(D, r, KVT.lawan(D, t).filter((s) => !semua.includes(s)), info));
      // potongan: cocokkan nominal yang persis sama dulu, sisanya dibagi berurutan
      const sisaX = new Map(X.map((t) => [t, t.jml])), sisaM = new Map(M.map((t) => [t, t.jml])), P = [];
      X.forEach((x) => { const m = M.find((y) => sisaM.get(y) === y.jml && y.jml === x.jml && sisaX.get(x) === x.jml); if (m) { P.push([x, m, x.jml]); sisaX.set(x, 0); sisaM.set(m, 0); } });
      let i = 0, j = 0; const XL = X.filter((t) => sisaX.get(t)), ML = M.filter((t) => sisaM.get(t));
      while (i < XL.length && j < ML.length) { const v = Math.min(sisaX.get(XL[i]), sisaM.get(ML[j])); P.push([XL[i], ML[j], v]); sisaX.set(XL[i], sisaX.get(XL[i]) - v); sisaM.set(ML[j], sisaM.get(ML[j]) - v); if (!sisaX.get(XL[i])) i++; if (!sisaM.get(ML[j])) j++; }
      const pertama = new Set();
      const tulis1 = (t, lawan, v, id) => { const V = { Jumlah: v / 100, 'Biaya Transfer': 0, 'Jumlah Bersih': v / 100, 'Akun Pindah': lawan, 'Id Pindah': id };
        const ang = t.pindah ? t.angId : KVB.angPindah(D, t.pos, t.akun, lawan);
        if (!pertama.has(t)) { pertama.add(t); KVT.set(r, t, Object.assign(V, t.pindah ? {} : Object.assign(KVT.isiAng(D.angBy[ang] || {}), { 'Id Pinjaman': '' })), 'pindah dibayar gabungan'); }
        else r.tambah.push(KVT.baris(D, { tgl: t.tgl, rekon: t.rekon, bln: t.bln, akun: t.akun, pos: t.pos, jml: v, angId: ang, akunPindah: lawan, idPindah: id, cb: t.cb, ket: t.ket, kvId: t.kvId, alasan: 'pindah dibayar gabungan' })); };
      P.forEach(([x, m, v]) => { const id = MZ.uid('P'); tulis1(x, m.akun, v, id); tulis1(m, x.akun, v, id); });
      return gabung(r);
    }
    const r = { ubah: [], tambah: [], hapusBaris: [] }, t = a.x, keluar = t.pos === 'Keluar', jml = keluar ? t.bersih : t.jml;
    if (a.jenis === 'samakan') { KVT.set(r, a.m, { Jumlah: jml / 100, 'Biaya Transfer': 0, 'Jumlah Bersih': jml / 100 }, 'samakan sisi lawan'); return gabung(r); }
    const id = t.idPindah || MZ.uid('P'), pos = keluar ? 'Masuk' : 'Keluar'; KVT.cekKunci(D, [t, { akun: t.akunPindah, rekon: MZ.ymOfTgl(t.tgl) }]); KVT.set(r, t, { 'Id Pindah': id }, 'pasangan pindah');
    r.tambah.push(KVT.baris(D, { tgl: t.tgl, akun: t.akunPindah, pos, jml, angId: KVB.angPindah(D, pos, t.akunPindah, t.akun), akunPindah: t.akun, idPindah: id, cb: t.cb, alasan: 'sisi lawan pindah' })); gabung(r);
  });
  R.hapusBaris = Object.values(dh); R.ubah = Object.values(u).filter((o) => !dh[o.row]); return { R: KVT.angBaru(D, R), dobel: R.hapusBaris.length };
};
/* ternyata bukan pindah: beri kategori; sisi lawan sementara ikut dihapus */
KVP.rencanaBukan = function (D, ts, angId) {
  const a = D.angBy[angId], R = { ubah: [], tambah: [], hapusBaris: [] }, baris = new Set(); if (!a) throw new Error('Pilih kategorinya dulu.');
  ts.forEach((t) => { if (a.pos !== t.pos) throw new Error('Kategori ' + a.subj + ' untuk uang ' + a.pos.toLowerCase() + ', barisnya uang ' + t.pos.toLowerCase() + '.');
    const r = KVT.rencanaUbah(D, t, { v: 'A:' + angId, merch: t.merch, ket: t.ket, tgl: t.tgl, akun: t.akun, jml: t.jml, biaya: 0, bagian: null }).R; R.ubah.push(...r.ubah); r.tambah.forEach((x) => { if (x.sheet !== 'Anggaran' || !baris.has(x.values['Anggaran Id'])) { baris.add(x.values['Anggaran Id']); R.tambah.push(x); } }); r.hapusBaris.forEach((h) => { if (!R.hapusBaris.some((z) => z.row === h.row)) R.hapusBaris.push(h); }); });
  const dh = new Set(R.hapusBaris.map((h) => h.row)); R.ubah = R.ubah.filter((x) => !dh.has(x.row)); return R;
};

if (typeof module !== 'undefined') module.exports = KVP;

