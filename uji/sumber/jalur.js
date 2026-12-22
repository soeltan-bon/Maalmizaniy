/* ===== JALUR · satu jalur simpan (uji) =====
   Setiap perubahan sheet lewat tulis(R) di ui.js, dan urutannya selalu sama:
   1. SEBELUM  — langkah yang melengkapi/menyaring R sebelum ditulis (murni, tanpa jaringan):
                 talangan disusun dari keadaan sesudah R, lalu transaksi baru untuk baris koran yang sudah bertransaksi dibuang.
   2. R diterapkan di perangkat + masuk antrean (ui.js · tulisSatu).
   3. SESUDAH  — langkah yang membaca keadaan baru dan, bila perlu, menulis lagi. Dicoba berurutan; yang pertama
                 punya rencana dijalankan, lalu daftar dibaca ulang dari awal sampai tidak ada yang berubah:
                 transaksi ganda dihapus → sementara ditautkan → bayar talangan dipasangkan (KVD) → pindah disusun (KVS).
   Menambah langkah = menambah satu baris di JALUR.SEBELUM / JALUR.SESUDAH. Tidak ada tempat lain yang memanggilnya. */
const JALUR = {};
JALUR.kosong = (R) => !R || (!R.ubah.length && !R.tambah.length && !R.hapusBaris.length);

/* jalan(D, R) boleh mengubah R; bila R jadi kosong sesudah langkah ini, tulis berhenti dengan pesan `kosong` */
JALUR.SEBELUM = [
  { id: 'talangan', jalan: (D, R) => { KVL.susunTalangan(D, R); }, aman: true, kosong: 'Tidak ada yang perlu diubah.' },
  { id: 'jagaDobel', jalan: (D, R) => KVB.jagaDobel(D, R), kosong: 'Sudah tersimpan sebelumnya.' },
];
/* hasil: { info: {id: hasil langkah}, kosong: pesan | '' } */
JALUR.sebelum = function (D, R) {
  const info = {};
  for (const l of JALUR.SEBELUM) {
    if (D) { try { info[l.id] = l.jalan(D, R); } catch (e) { if (!l.aman) throw e; console.error(e); } }
    if (JALUR.kosong(R)) return { info, kosong: l.kosong };
  }
  return { info, kosong: '' };
};

/* K = { D, raw, cfg, antri (ada perubahan belum terkirim), susun: () => hasil KVS.susun (boleh tersimpan sementara) }
   rencana(K) → null atau { R, label, cad (cadangan wajib), pesan (setelah ditulis), segar (koran yang terbuka dihitung ulang) } */
JALUR.SESUDAH = [
  // transaksi ganda (dua perangkat menyimpan baris koran yang sama) — hanya saat semua perubahan sudah terkirim, yaitu sesudah sinkron
  { id: 'dobel', rencana: (K) => { if (K.antri) return null; const db = KVB.dobel(K.D); if (!db.L.length) return null; const n = db.R.hapusBaris.length;
      return { R: db.R, label: n + ' transaksi ganda dihapus', cad: true, pesan: n + ' transaksi ganda dihapus otomatis (baris koran yang tercatat dua kali) · cadangan dibuat' }; } },
  // catatan sementara yang baris korannya sudah ada → jadi satu (akun, nominal, ≤ 3 hari, kategori)
  { id: 'sementara', rencana: (K) => { const s = KVD.rencanaSementara(K.D, K.waktu); return s && { R: s.R, label: s.n + ' catatan sementara terverifikasi dari koran', cad: true, segar: true }; } },
  // pembayaran talangan: baris koran jadi satu "Bayar hutang" bulat; sekali per baris koran (cfg.tlgSudah), supaya ubahan pengguna tidak dibalik
  { id: 'talangan', rencana: (K) => { const s = KVD.otomatis(K.D, (K.cfg || {}).tlgSudah); return s && { R: s.R, label: s.L.length + ' pembayaran talangan dipasangkan', cad: true, segar: true, ingat: s.L.map((c) => c.o.kvId) }; } },
  // pindah: otomatis bila pengguna pernah menjalankan Susun (cfg.susun) atau tidak ada catatan sementara lama
  { id: 'pindah', rencana: (K) => { const s = K.susun(); if (s.kosong || (!(K.cfg && K.cfg.susun) && s.info.sem)) return null; const i = s.info;
      const label = (i.pecah ? i.pecah + ' transfer dibayarkan terpisah disambungkan' + (i.pasang ? ' · ' : '') : '') + (i.pasang ? i.pasang + ' pindah tersambung otomatis' : i.pecah ? '' : 'Pindah disusun');
      return { R: s.R, label, cad: false, segar: true }; } },
];
JALUR.berikut = function (K) {
  for (const l of JALUR.SESUDAH) { const r = l.rencana(K); if (r && !JALUR.kosong(r.R)) return Object.assign({ id: l.id }, r); }
  return null;
};
JALUR.MAKS = 6;   // pengaman: langkah sesudah idempoten, jadi biasanya selesai dalam 1–2 putaran
