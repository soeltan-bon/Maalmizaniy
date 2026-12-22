/* ===== KVD · catatan yang juga ada di koran (uji) — logika murni, tanpa DOM/jaringan =====
   Catatan manual hanya ditautkan ke koran bila AKUN-nya sama (KVB.klasifikasi). Biaya talangan dicatat di akun "Ditalangi",
   jadi dulu tidak pernah bertemu baris korannya: pengeluaran terhitung dua kali dan hutangnya tidak turun.
   KVD.cari memasangkan catatan tanpa koran ↔ baris koran yang sudah jadi transaksi (satu-satu, nominal & arah sama):
     talangan  → subjek sama di bulan anggaran yang sama, atau selisih ≤ HARI_COCOK_TLG
     takada    → "tidak di koran": akun sama, atau akun lain bila subjeknya sama
     tercatat / sementara di akun lain → subjek sama, ≤ HARI_COCOK
   yakin = boleh dicentang otomatis; selain itu hanya ditawarkan. Tidak ada yang berubah tanpa keputusan pengguna:
     gabung = barang yang sama, dibayar sendiri → baris koran yang dipakai (tidak berubah nominalnya), catatannya dihapus;
              kategori/merchant/keterangan/bukti/tag yang kosong di baris koran diisi dari catatan. Talangan: hutang ikut turun.
     bayar  = baris koran itu pengembalian ke pemberi talangan → jadi "Bayar hutang" bertanda pinjamannya; talangannya tetap. */
const KVD = {};
KVD.kunci = (p) => p.n.id + '~' + p.k.id;
KVD.samaSubjek = function (D, x, y) {
  if (!x || !y) return false; if (x === y) return true; const a = D.angBy[x], b = D.angBy[y]; if (!a || !b) return false;
  return a.pos === b.pos && MZ.norm(a.kat) === MZ.norm(b.kat) && MZ.norm(a.subj) === MZ.norm(b.subj) && (!a.obj || !b.obj);
};
/* catatan bank / merchant menyebut pemberi talangan (aturan penerima yang bertanda pinjaman itu, atau namanya) */
KVD.kePemberi = function (D, k, pinj) {
  const p = D.pinj.find((q) => q.id === pinj); if (!p) return false; const kn = k.cb && KVL.kenal(D, k.cb, k.tgl); if (kn && kn.p.pinj === pinj) return true;
  const n = MZ.norm(p.nama); return n.length >= 4 && (' ' + MZ.norm((k.cb || '') + ' ' + (k.merch || '')).replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ').indexOf(' ' + n.replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ') >= 0;
};
KVD.semua = function (D) {
  if (D._kvd) return D._kvd;
  const N = [], K = {}, tot = [];
  D.trx.forEach((t) => {
    if (t.pindah || t.biayaTf || !(t.jml > 0) || !t.tgl) return;
    if (t.kvId) { if (KVB.sah(D, t) && !t.idPinjaman && !MZ.subjPinjaman(D.angBy[t.angId])) (K[t.pos + '|' + t.jml] = K[t.pos + '|' + t.jml] || []).push(t); return; }
    if (KVL.biayaTlg(t)) return void N.push({ t, j: 'talangan' });
    if (KVL.talangan(t) || t.akun === KVL.TLG || t.idPinjaman) return;
    const st = KVT.status(D, t); if (['takada', 'tercatat', 'sementara'].includes(st)) N.push({ t, j: st });
  });
  const C = [];
  N.forEach(({ t, j }) => (K[t.pos + '|' + t.jml] || []).forEach((k) => {
    const hari = Math.abs(MZ.hariSelisih(t.tgl, k.tgl)), tlg = j === 'talangan'; if (hari > (tlg ? ATURAN.HARI_TALANGAN : ATURAN.HARI_CARI)) return;
    const sama = KVD.samaSubjek(D, t.angId, k.angId), kosong = !D.angBy[k.angId] || KVC.isDr(D, k.angId), merch = !!t.merch && MZ.norm(t.merch) === MZ.norm(k.merch || ''), beri = tlg && KVD.kePemberi(D, k, t.idPinjaman), tagih = ['tagihan', 'tahunan'].includes(MZ.jenisAng(D.angBy[t.angId] || { kel: '' })), dekat = hari <= ATURAN.HARI_COCOK, bln = t.bln && t.bln === k.bln;
    let yakin = false, ok = false;
    if (tlg) { yakin = (sama && (dekat || (tagih && (bln || hari <= ATURAN.HARI_COCOK_TLG)))) || (beri && hari <= ATURAN.HARI_TALANGAN); ok = yakin || (sama && (bln || hari <= ATURAN.HARI_COCOK_TLG)) || ((merch || kosong) && hari <= ATURAN.HARI_COCOK_TLG) || dekat; }
    else if (j === 'takada') { const ak = t.akun === k.akun; yakin = sama && (ak || dekat); ok = yakin || ak; }
    else { yakin = sama && merch && dekat; ok = sama && dekat; }
    if (ok) C.push({ n: t, k, j, hari, yakin, sama, beri, nilai: (yakin ? 1000 : 0) + (sama ? 300 : 0) + (merch ? 200 : 0) + (beri ? 250 : 0) + (kosong ? 50 : 0) - hari });
  }));
  const pakai = new Set(), L = [];
  C.sort((a, b) => b.nilai - a.nilai || a.n._r - b.n._r).forEach((c) => { if (pakai.has(c.n.id) || pakai.has(c.k.id)) return; pakai.add(c.n.id); pakai.add(c.k.id); L.push(Object.assign(c, { saran: c.beri ? 'bayar' : 'gabung' })); });
  // satu transfer ke pemberi = jumlah beberapa talangan sebulan (Terima TLM): pengembalian yang masih tercatat sebagai pengeluaran
  const TM = {}; D.trx.filter((t) => KVL.terima(t) && t.idPinjaman).forEach((t) => { (TM[t.idPinjaman + '|' + t.bln] = TM[t.idPinjaman + '|' + t.bln] || []).push(t); });
  Object.values(TM).forEach((G) => { const S = G.map((t) => ({ t, jml: t.jml })).concat(G.length > 1 ? [{ t: G[0], jml: G.reduce((s, t) => s + t.jml, 0) }] : []);
    S.forEach(({ t, jml }) => { const k = (K['Keluar|' + jml] || []).find((x) => !pakai.has(x.id) && Math.abs(MZ.hariSelisih(x.tgl, t.tgl)) <= ATURAN.HARI_TALANGAN && KVD.kePemberi(D, x, t.idPinjaman)); if (!k) return; pakai.add(k.id); tot.push({ n: t, k, j: 'total', jmlN: jml, hari: Math.abs(MZ.hariSelisih(k.tgl, t.tgl)), yakin: true, beri: true, saran: 'bayar' }); }); });
  L.push(...tot); L.forEach((p) => { p.id = KVD.kunci(p); p.jml = p.k.jml; p.kunci = KV.terkunci(D, p.k.akun, p.k.rekon) || (p.saran !== 'bayar' && KV.terkunci(D, p.n.akun, p.n.rekon)); });
  return (D._kvd = L.sort((a, b) => (b.yakin ? 1 : 0) - (a.yakin ? 1 : 0) || b.k.tgl.localeCompare(a.k.tgl)));
};
/* abai = { kunci: 1 } — pengguna menjawab "memang dua transaksi" */
KVD.cari = (D, abai) => KVD.semua(D).filter((p) => !(abai && abai[p.id]));
KVD.idYakin = (D) => D._kvdY || (D._kvdY = new Set(KVD.semua(D).filter((p) => p.yakin && p.j !== 'total').map((p) => p.n.id)));
/* P = [{ p, aksi: 'gabung' | 'bayar' }] → { R, n, lewat } ; bulan terkunci dilewati */
KVD.rencana = function (D, P) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }; let n = 0, lewat = 0;
  P.forEach(({ p, aksi }) => {
    const t = p.n, k = p.k, V = {};
    if (KV.terkunci(D, k.akun, k.rekon) || (aksi === 'gabung' && KV.terkunci(D, t.akun, t.rekon))) { lewat++; return; }
    if (aksi === 'bayar') { if (!t.idPinjaman) return; Object.assign(V, KVT.isiAng(KVL.angPinj(D, 'Hutang', 'Keluar')), { 'Id Pinjaman': t.idPinjaman }); KVT.set(R, k, V, 'pengembalian talangan'); n++; return; }
    if (aksi !== 'gabung' || p.j === 'total') return;
    const a = D.angBy[t.angId], b = D.angBy[k.angId];
    if (a && (!b || KVC.isDr(D, k.angId) || (KVD.samaSubjek(D, t.angId, k.angId) && a.obj && !b.obj))) Object.assign(V, KVT.isiAng(a));
    if (t.merch && !k.merch) Object.assign(V, { Merchant: t.merch, 'Merchant Id': t.merchId || '' });
    const kt = KVT.polos(t.ket), ak = (KVT.RE_PECAH.exec(k.ket || '') || [''])[0].trim(); if (kt && !/^ditalangi /i.test(kt) && !KVT.polos(k.ket)) V.Keterangan = [kt, ak].filter(Boolean).join(' ');
    if (t.bukti) V.Bukti = [...new Set((k.bukti || '').split('\n').concat(t.bukti.split('\n')).filter(Boolean))].join('\n');
    if (t.tag) V.Tag = KVT.gabungTag(k.tag, t.tag);
    if (t.bln && t.bln !== KV.ymAng(t.tgl) && k.bln === KV.ymAng(k.tgl)) V['Bulan Transaksi'] = t.bln;   // "Untuk bulan" pilihan sendiri ikut
    KVT.set(R, k, V, 'digabung dengan catatan'); R.hapusBaris.push({ sheet: 'Transaksi', row: t._r, alasan: 'sudah ada di koran ' + k.akun }); n++;
  });
  return { R: KVT.angBaru(D, R), n, lewat };
};
