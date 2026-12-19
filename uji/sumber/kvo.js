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
    const id = (r) => String(r && r[0] != null ? r[0] : '').trim(), kini = {};
    V.slice(1).forEach((r, i) => { const k = id(r); if (!k) { if (r && r.some((x) => String(isi(x)).trim() !== '')) o.tanpaId++; return; } if (!kini[k]) kini[k] = { r, row: i + 2 }; });
    const ada = new Set(), kol = H0.map((h) => H.indexOf(h)); o.kolom = kol.filter((c) => c < 0).length;
    L.slice(1).forEach((r) => {
      const k = id(r); if (!k) { if (r && r.some((x) => String(isi(x)).trim() !== '')) o.tanpaId++; return; }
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
