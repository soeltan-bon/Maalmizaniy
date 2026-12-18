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

