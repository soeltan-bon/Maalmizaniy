/* ===== KVO · Pengaturan (uji) — logika murni =====
   Pulihkan cadangan: keadaan sheet di cadangan perangkat dibandingkan dengan keadaan sekarang, baris dicocokkan lewat
   kolom pertama (Id). Hasilnya satu rencana tulis biasa (ubah / tambah / hapus baris), jadi lewat antrean, cadangan,
   dan pratinjau yang sama dengan perubahan lain. Baris tanpa Id tidak bisa dicocokkan: dibiarkan dan dilaporkan. */
const KVO = {};
KVO.SHEET = ['Akun', 'Anggaran', 'Merchant', 'Transaksi', 'Konversi', 'Dokumen', 'Pinjaman', 'Tagihan'];
KVO.rencanaPulih = function (raw, cad, sheets) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, info = {}, isi = (v) => (v == null ? '' : v);
  (sheets || KVO.SHEET).forEach((n) => {
    const V = (raw.values || {})[n], L = ((cad || {}).values || {})[n];
    if (!V || !V.length || !L || !L.length) return;
    const H = V[0].map((h) => String(h).trim()), H0 = L[0].map((h) => String(h).trim()), o = info[n] = { ubah: 0, tambah: 0, hapus: 0, tanpaId: 0, kolom: 0, contoh: [] };
    // Tagihan: satu Id Paket bisa berisi beberapa baris (satu per subjek), jadi kuncinya Id Paket + Anggaran Id + urutan kemunculan
    const id0 = (r) => String(r && r[0] != null ? r[0] : '').trim(), pembuat = (HH) => { const c = HH.indexOf('Anggaran Id'), n = {}; return (r) => { const a = id0(r); if (n_ === 'Anggaran' && a) { const y = String(isi(r[HH.indexOf('Tahun')])).trim(); return y ? a + '|' + y : a; } if (n_ !== 'Tagihan' || !a) return a; const k = a + '|' + String(isi(r[c])).trim(); n[k] = (n[k] || 0) + 1; return k + '#' + n[k]; }; }, n_ = n, idK = pembuat(H), idC = pembuat(H0), kini = {};
    V.slice(1).forEach((r, i) => { const k = idK(r); if (!k) { if (r && r.some((x) => String(isi(x)).trim() !== '')) o.tanpaId++; return; } if (!kini[k]) kini[k] = { r, row: i + 2 }; });
    const ada = new Set(), kol = H0.map((h) => H.indexOf(h)); o.kolom = kol.filter((c) => c < 0).length;
    L.slice(1).forEach((r) => {
      const k = idC(r); if (!k) { if (r && r.some((x) => String(isi(x)).trim() !== '')) o.tanpaId++; return; }
      if (ada.has(k)) return; ada.add(k);
      const x = kini[k];
      if (!x) { const v = {}; H0.forEach((h, j) => { if (h) v[h] = isi(r[j]); }); R.tambah.push({ sheet: n, alasan: 'pulihkan', values: v }); o.tambah++; if (o.contoh.length < 3) o.contoh.push('kembali: ' + k); return; }
      let beda = 0; H0.forEach((h, j) => { const c = kol[j]; if (c < 0 || !h) return; const a = isi(x.r[c]), b = isi(r[j]); if (String(a) !== String(b)) { R.ubah.push({ sheet: n, row: x.row, kolom: h, lama: a, baru: b, alasan: 'pulihkan' }); beda++; } });
      if (beda) { o.ubah++; if (o.contoh.length < 3) o.contoh.push('diubah: ' + k); }
    });
    Object.keys(kini).forEach((k) => { if (!ada.has(k)) { R.hapusBaris.push({ sheet: n, row: kini[k].row, alasan: 'pulihkan' }); o.hapus++; if (o.contoh.length < 3) o.contoh.push('dihapus: ' + k); } });
    if (!o.ubah && !o.tambah && !o.hapus && !o.tanpaId) delete info[n];
  });
  return { R, info, kosong: !R.ubah.length && !R.tambah.length && !R.hapusBaris.length };
};
/* ringkasan satu cadangan untuk daftar: jumlah baris per sheet */
KVO.ringkas = (raw) => { const o = {}; KVO.SHEET.forEach((n) => { const V = ((raw || {}).values || {})[n]; if (V) o[n] = Math.max(0, V.length - 1); }); return o; };

if (typeof module !== 'undefined') module.exports = KVO;

/* ===== Tahap C: Periksa data · Merchant & aturan =====
   KVO.periksa(D) → daftar temuan { k, judul, n, ket, ids?, perbaiki? } (murni). Yang aman diperbaiki otomatis punya rencana KVO.rencanaPerbaiki. */
KVO.periksa = function (D) {
  const T = D.trx, out = [], add = (k, judul, L, ket, perbaiki) => { if (L.length) out.push({ k, judul, n: L.length, ket, ids: L.map((t) => t.id).filter(Boolean), perbaiki: !!perbaiki }); };
  const nyata = (t) => !t.pindah && (t.pos === 'Keluar' || t.pos === 'Masuk');
  add('ang', 'Kategori tidak dikenal', T.filter((t) => nyata(t) && t.angId && !D.angBy[t.angId]), 'Anggaran Id-nya tidak ada di sheet Anggaran (subjek terhapus di luar aplikasi). Pilih kategorinya lagi.');
  add('nama', 'Salinan nama kategori berbeda', T.filter((t) => { const a = nyata(t) && D.angBy[t.angId]; return a && ((t.kat || '') !== (a.kat || '') || (t.sub || '') !== (a.sub || '') || (t.subj || '') !== (a.subj || '') || (t.obj || '') !== (a.obj || '')); }), 'Kolom Kategori/Subkategori/Subjek/Objek di Transaksi tidak sama dengan sheet Anggaran (mis. nama diganti langsung di spreadsheet). Disamakan dari Anggaran; nominal tidak berubah.', true);
  add('bln', 'Bulan Transaksi kosong', T.filter((t) => t.tgl && !t.bln), 'Diisi dari tanggalnya (bulan anggaran 25–24).', true);
  const nId = {}; T.forEach((t) => { if (t.id) nId[t.id] = (nId[t.id] || 0) + 1; }); add('id', 'Id transaksi kembar', T.filter((t) => nId[t.id] > 1), 'Dua baris memakai Id yang sama (biasanya baris disalin di spreadsheet). Hapus salah satunya di menu Transaksi.');
  add('akun', 'Akun tidak dikenal', T.filter((t) => t.akun && !D.akunBy[t.akun]), 'Nama akunnya tidak ada di sheet Akun (akun diganti nama di luar aplikasi?).');
  add('jml', 'Jumlah kosong atau nol', T.filter((t) => !(t.jml > 0) && !t.pindah), 'Isi jumlahnya atau hapus barisnya.');
  const nP = {}; T.forEach((t) => { if (t.idPindah) nP[t.idPindah] = (nP[t.idPindah] || 0) + 1; }); add('pindah', 'Pindah tanpa pasangan', T.filter((t) => t.pindah && t.idPindah && nP[t.idPindah] === 1 && D.koranAkun[t.akunPindah]), 'Sisi lawannya belum ada padahal koran akun lawan sudah diimpor. Bereskan di halaman Pindah.');
  add('pindahKat', 'Pindah tanpa kategori', T.filter((t) => t.pindah && t.akunPindah && !D.angBy[t.angId]), 'Akun lawannya sudah terisi, tetapi Kategori & Subjek pindahnya kosong. Diisi menurut jenis akunnya (Bank ke Bank, Kartu Kredit, E-Wallet); nominal tidak berubah.', true);
  { const H = KVR.tertukar(D), L = H.biaya.concat(H.pindah).map((x) => x.t); add('tertukar', 'Pindah dan biaya bank tertukar', L, [H.pindah.length ? H.pindah.length + ' tercatat biaya bank padahal pasangannya ada di koran akun lain' : '', H.biaya.length ? H.biaya.length + ' catatan banknya menyebut biaya tetapi kategorinya lain' : ''].filter(Boolean).join('; ') + '. Saldo akun tidak berubah.', true); }
  { const H = KVU.salahBayar(D); add('bayarKartu', 'Bayar kartu kredit tercatat sebagai pengeluaran', H.pas.map((x) => x.t), 'Belanjanya sudah dihitung saat kartu dipakai, jadi pembayarannya menghitung dua kali. Diubah menjadi Pindah ke kartunya; saldo akun yang membayar tidak berubah.', true);
    add('bayarKartuRagu', 'Bayar kartu kredit, kartunya belum jelas', H.ragu.map((x) => x.t), 'Catatan banknya menyebut pembayaran kartu kredit, tetapi kartunya lebih dari satu. Buka transaksinya, lalu pilih Pindah ke kartu yang benar.'); }
  add('kosong', 'Transaksi koran tanpa kategori', T.filter((t) => nyata(t) && t.kvId && !t.angId), 'Buka Impor › Kategorikan, lalu pilih kategorinya.');
  if (D.T) add('turunan', 'Kolom bantu di Transaksi belum sesuai', KVM.beda(D).map((o) => o.t), KVM.kolom(D).join(', ') + ' diisi aplikasi. Baris yang diisi di luar aplikasi bisa kosong atau tertinggal; nominal dan kategori tidak berubah.', true);
  if (D.T) { add('merchKata', 'Merchant belum diisi dari kata kunci', KVM.merchKosong(D), 'Catatan banknya cocok dengan kata kunci di Merchant & aturan, tetapi kolom Merchant, Merchant Id, dan Kata Kunci belum lengkap. Merchant yang sudah terisi tidak diganti; kategori dan nominal tidak berubah; bulan terkunci dilewati.', true);
    if (KVM.x(D)) { const RP = KVM.rencanaPos(D), rt = new Set(RP.ubah.filter((u) => u.sheet === 'Transaksi').map((u) => u.row)); if (RP.ubah.length) out.push({ k: 'posPindah', judul: 'Pos pindah masih Keluar/Masuk', n: RP.ubah.length, ids: T.filter((t) => rt.has(t._r)).map((t) => t.id), perbaiki: true, opsi: true, ket: 'Opsional. Kolom Pos ditulis "Pindah" di sheet Anggaran dan Transaksi, dan seterusnya begitu. Arahnya tetap terbaca dari Kategori (Pindah Keluar / Pindah Masuk); saldo di aplikasi tidak berubah.' }); } }
  const mh = D.merch.filter((m) => m.angId && !D.angBy[m.angId]); if (mh.length) out.push({ k: 'merch', judul: 'Aturan merchant ke kategori yang hilang', n: mh.length, ket: mh.slice(0, 5).map((m) => m.nama).join(', ') + (mh.length > 5 ? ', …' : '') + ' — pilih kategorinya lagi di Merchant & aturan.', merch: mh.map((m) => m.id) });
  const tg = D.paket.flatMap((p) => p.komp.filter((c) => !D.angBy[c.angId]).map(() => p.nama)); if (tg.length) out.push({ k: 'tagih', judul: 'Tagihan ke kategori yang hilang', n: tg.length, ket: [...new Set(tg)].join(', ') + ' — selama belum dibereskan, tagihannya tampak belum dibayar.' });
  return out;
};
KVO.rencanaPerbaiki = function (D, k) {
  if (k === 'turunan') return KVM.rencana(D);
  if (k === 'tertukar') return KVR.rencanaTertukar(D).R;
  if (k === 'bayarKartu') return KVU.rencanaBayar(D).R;
  if (k === 'posPindah') return KVM.rencanaPos(D);
  if (k === 'merchKata') { const R = { ubah: [], tambah: [], hapusBaris: [] }; KVM.merchKosong(D).forEach((t) => KVT.set(R, t, KVM.isiMerchant(D, t), 'dari kata kunci')); return R; }
  if (k === 'pindahKat') { const R = { ubah: [], tambah: [], hapusBaris: [] }; D.trx.forEach((t) => { if (!t.pindah || !t.akunPindah || D.angBy[t.angId]) return; const a = D.angBy[KVB.angPindah(D, t.pos, t.akun, t.akunPindah)]; if (a) KVT.set(R, t, KVT.isiAng(a), 'kategori pindah'); }); return R; }
  const R = { ubah: [], tambah: [], hapusBaris: [] }, set = (t, kolom, lama, baru) => { if (String(lama == null ? '' : lama) !== String(baru == null ? '' : baru)) R.ubah.push({ sheet: 'Transaksi', row: t._r, kolom, lama, baru, alasan: 'periksa data' }); };
  if (k === 'nama') D.trx.forEach((t) => { const a = !t.pindah && D.angBy[t.angId]; if (!a) return; set(t, 'Kategori', t.kat, a.kat); set(t, 'Subkategori', t.sub, a.sub || ''); set(t, 'Subjek', t.subj, a.subj); set(t, 'Objek', t.obj, a.obj || ''); });
  if (k === 'bln') D.trx.forEach((t) => { if (t.tgl && !t.bln) set(t, 'Bulan Transaksi', '', +KV.ymAng(t.tgl)); });
  return R;
};
/* merchant: nama, kata kunci, kategori; ganti nama boleh ikut ke transaksinya (Merchant Id sama atau nama lama sama) */
/* nama sama boleh di beberapa baris (kata kunci berbeda): transaksi yang sudah menunjuk baris lain tidak ikut */
KVO.pakaiMerch = (D, m) => { const lain = new Set(D.merch.filter((x) => x !== m && x.id && x.id !== m.id).map((x) => x.id)), kembar = D.merch.some((x) => x !== m && MZ.norm(x.nama) === MZ.norm(m.nama)); return D.trx.filter((t) => (m.id && t.merchId === m.id) || (!kembar && t.merch && MZ.norm(t.merch) === MZ.norm(m.nama) && !lain.has(t.merchId))); };
KVO.kunciKata = (s) => String(s || '').split(';').map((x) => MZ.norm(x)).filter(Boolean).sort().join(';');
KVO.rencanaMerchant = function (D, m, N) {
  const R = { ubah: [], tambah: [], hapusBaris: [] }, t = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim(), nama = t(N.nama);
  if (!nama) throw new Error('Nama merchant wajib diisi.'); if (D.merch.some((x) => x !== m && MZ.norm(x.nama) === MZ.norm(nama) && KVO.kunciKata(x.kk) === KVO.kunciKata(N.kk)) && (MZ.norm(nama) !== MZ.norm(m.nama) || KVO.kunciKata(N.kk) !== KVO.kunciKata(m.kk))) throw new Error('Merchant ' + nama + (KVO.kunciKata(N.kk) ? ' dengan kata kunci yang sama' : ' tanpa kata kunci') + ' sudah ada. Nama boleh sama, asal kata kuncinya berbeda.');
  const a = N.angId ? D.angBy[N.angId] : null; if (N.angId && !a) throw new Error('Kategorinya tidak ditemukan.');
  const u = (kolom, lama, baru) => { if (String(lama == null ? '' : lama) !== String(baru == null ? '' : baru)) R.ubah.push({ sheet: 'Merchant', row: m._r, kolom, lama, baru, alasan: 'merchant' }); };
  u('Merchant', m.nama, nama); u('Kata Kunci', m.kk, KVM.cekKata(t(N.kk))); u('Anggaran Id', m.angId, N.angId || '');
  if (a) [['Kategori', m.kat, a.kat], ['Subkategori', m.sub, a.sub], ['Subjek', m.subj, a.subj], ['Objek', m.obj, a.obj]].forEach(([k, l, b]) => { if (l) u(k, l, b || ''); });
  let nT = 0; if (N.trx && nama !== m.nama) KVO.pakaiMerch(D, m).forEach((x) => { if (!KV.terkunci(D, x.akun, x.rekon)) { R.ubah.push({ sheet: 'Transaksi', row: x._r, kolom: 'Merchant', lama: x.merch, baru: nama, alasan: 'ganti nama merchant' }); nT++; } });
  return { R, nT };
};
/* aturan merchant yang kategorinya sudah dihapus. usul = kategori yang dipakai ≥ 80% transaksinya (searah); selain itu kosong, dipilih sendiri */
KVO.merchHilang = function (D) {
  const G = {}; D.trx.forEach((t) => { if (t.pindah || !t.merch || !D.angBy[t.angId]) return; const k = MZ.norm(t.merch) + '|' + t.pos, g = G[k] = G[k] || { n: 0, a: {} }; g.n++; g.a[t.angId] = (g.a[t.angId] || 0) + 1; });
  return D.merch.filter((m) => m.angId && !D.angBy[m.angId]).map((m) => { const pos = m.arah || m.pos || 'Keluar', g = G[MZ.norm(m.nama) + '|' + pos], a = g && Object.keys(g.a).sort((x, y) => g.a[y] - g.a[x])[0]; return { m, pos, n: g ? g.n : 0, usul: a && g.a[a] >= g.n * 0.8 && D.angBy[a].kat !== KVC.DR.kat ? a : '' }; })
    .sort((x, y) => x.m.nama.localeCompare(y.m.nama, 'id') || x.m._r - y.m._r);
};
KVO.rencanaMerchHilang = function (D, P) {   // P = { idMerchant: angId }
  const R = { ubah: [], tambah: [], hapusBaris: [] }; let n = 0;
  KVO.merchHilang(D).forEach((o) => { const v = P[o.m.id], a = v && D.angBy[v]; if (!a) return; if (a.pos !== o.pos) throw new Error(o.m.nama + ': arah kategorinya berbeda.'); R.ubah.push(...KVO.rencanaMerchant(D, o.m, { nama: o.m.nama, kk: o.m.kk, angId: v }).R.ubah); n++; });
  return { R, n };
};
KVO.rencanaHapusMerchant = function (D, m) {
  const R = { ubah: [], tambah: [], hapusBaris: [{ sheet: 'Merchant', row: m._r, alasan: 'aturan merchant dihapus' }] };
  D.trx.forEach((x) => { if (m.id && x.merchId === m.id) R.ubah.push({ sheet: 'Transaksi', row: x._r, kolom: 'Merchant Id', lama: x.merchId, baru: '', alasan: 'aturan merchant dihapus' }); });
  return R;
};
