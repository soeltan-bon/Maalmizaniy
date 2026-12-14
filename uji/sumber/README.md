# Sumber halaman uji

`uji/index.html` dirakit dari bagian-bagian ini, bukan ditulis tangan:

- **v8.6 (`app/index.src.html`)** → `<head>`, CSS, dan inti MZ / IMPB / IMPOR / SEC / G, dengan perubahan kecil yang dicatat di `build.py` (bagian PATCH).
- **`kv.js`** → logika Konversi-A (status koran, hapus/timpa, kunci per akun-bulan, pindah antar-koran).
- **`kvb.js`** → logika Konversi-B (antrean baris koran → Transaksi, klasifikasi dengan pindah dari `KV.pindah`, sisi lawan sementara, timpa/hapus yang ikut memperbarui transaksi, cek lolos uji).
- **`ui.js`** → tampilan dan aksi halaman uji (Konversi-A).
- **`ui-v2.js`** → tampilan Konversi v2: satu halaman (kisi pill langkah berikutnya), laci akun & akun-bulan, wizard Impor → Kategorikan → Simpan, Cek uji di header, ukuran laptop/iPad/HP.
- **`ui-b.js`** → tampilan Buat transaksi (tinjau per kelompok, pemilih subjek, pecah, aturan) dan Cek uji; diambil dari v8.6 lalu dirapikan.
- **`build.py`** → merakit semuanya dan menambahkan CSS khusus uji (`CSS_UJI`, kelas berawalan `kv-`).

Merakit ulang (dari folder repo):

    python3 uji/sumber/build.py . uji/sumber

Uji logika (Node):

    node uji/sumber/uji-logika.js uji/index.html
