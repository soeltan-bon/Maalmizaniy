# Sumber halaman uji

`uji/index.html` dirakit dari bagian-bagian ini, bukan ditulis tangan:

- **v8.6 (`app/index.src.html`)** → `<head>`, CSS, dan inti MZ / IMPB / IMPOR / SEC / G, dengan perubahan kecil yang dicatat di `build.py` (bagian PATCH).
- **`kv.js`** → logika Konversi-A (status koran, hapus/timpa, kunci per akun-bulan, pindah antar-koran).
- **`ui.js`** → tampilan dan aksi halaman uji.
- **`build.py`** → merakit semuanya dan menambahkan CSS khusus uji (`CSS_UJI`, kelas berawalan `kv-`).

Merakit ulang (dari folder repo):

    python3 uji/sumber/build.py . uji/sumber

Uji logika (Node):

    node uji/sumber/uji-logika.js uji/index.html
