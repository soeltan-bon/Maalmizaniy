# Sumber halaman uji

`uji/index.html` dirakit dari bagian-bagian ini, bukan ditulis tangan:

- **v8.6 (`app/index.src.html`)** → `<head>`, CSS, dan inti MZ / IMPB / IMPOR / SEC / G, dengan perubahan kecil yang dicatat di `build.py` (bagian PATCH).
- **`kv.js`** → logika Konversi-A (status koran, hapus/timpa, kunci per akun-bulan, pindah antar-koran).
- **`kvb.js`** → logika Konversi-B (antrean baris koran → Transaksi, klasifikasi dengan pindah dari `KV.pindah`, sisi lawan sementara, timpa/hapus yang ikut memperbarui transaksi, cek lolos uji).
- **`ui.js`** → tampilan dan aksi halaman uji (Konversi-A).
- **`ui-v3.js`** → tampilan v3: header Tahun/Bulan + ikon (sinkron, lonceng notifikasi, tema, samarkan, kunci); sub-menu Kembali · Akun | Impor; tabel Akun ala v8.6 per jenis akun + pill "Lihat koran"; laci koran Jan–Des (ringkasan + kunci); halaman review berbentuk koran (urut tanggal/kelompok, kategori s.d. objek, pindah, merchant, pecah terbuka, "Terapkan ke n lainnya" + aturan, Simpan/Update).
- **`ui-b.js`** → tampilan Buat transaksi (tinjau per kelompok, pemilih subjek, pecah, aturan) dan Cek uji; diambil dari v8.6 lalu dirapikan.
- **`build.py`** → merakit semuanya dan menambahkan CSS khusus uji (`CSS_UJI`, kelas berawalan `kv-`).

Merakit ulang (dari folder repo):

    python3 uji/sumber/build.py . uji/sumber

Uji logika (Node):

    node uji/sumber/uji-logika.js uji/index.html
