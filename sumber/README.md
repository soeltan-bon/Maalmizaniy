> **Sejak 24 Des 2026 halaman `uji/` tidak dipakai lagi.** `build.py` hanya menulis `app/index.html`; diuji di sini dengan data rekaan, lalu dikirim setelah disetujui. Sisa penanda `mzu`/`UJI` di sumber diganti oleh daftar APP di `build.py`.

# Sumber halaman uji

`app/index.html` dirakit dari bagian-bagian ini, bukan ditulis tangan:

- **v8.6 (`app/index.src.html`)** → `<head>`, CSS, dan inti MZ / IMPB / IMPOR / SEC / G, dengan perubahan kecil yang dicatat di `build.py` (bagian PATCH).
- **`kv.js`** → logika Konversi-A (status koran, hapus/timpa, kunci per akun-bulan, pindah antar-koran — termasuk pasangan berbiaya, mis. top up GoPay 201.000 → 200.000).
- **`kvb.js`** → logika Konversi-B (antrean baris koran → Transaksi, klasifikasi dengan pindah dari `KV.pindah`, sisi lawan sementara, timpa/hapus yang ikut memperbarui transaksi, cek lolos uji).
- **`kvc.js`** → logika Konversi-C (pelengkap: CSV Shopee, PDF riwayat Gojek, baris koran GoPay yang dibayar kartu → dipasangkan ke baris koran, transaksinya dilengkapi subjek/Keterangan/Merchant; metode bayar tak dikenal dipetakan sekali di perangkat).
- **`kvt.js`** → logika menu Transaksi (status, saringan & cari nominal, ubah/pecah/jadi pindah, catat manual, hapus, massal, ketik cepat). Catatan manual ditautkan ke koran oleh `KVB.klasifikasi`.
- **`ui-t.js`** → layar Transaksi: daftar (laptop/iPad/HP), laci ubah, laci Catat, ubah massal, bukti Google Drive (folder sendiri, ditandai `mzUji`).
- **`kva.js`** → logika menu Anggaran (status tagihan tunggal: lunas ≥ 95% · lewat · menunggu koran; pos, tahunan, rencana simpan subjek/paket/kategori/pos/sel, usulan awal).
- **`kvp.js`** → bereskan pindah: semua baris koran yang tersimpan sebagai pindah dicocokkan sekaligus lintas akun & bulan (pasangan benar tidak dilepas, yang bernominal sama ditukar sampai semua kebagian); sisanya diberi alasan dan calon.
- **Belum dirinci** (`KVC.DR`, `KVB.dr`, `KVC.rencanaDr`): Gojek/GoPay & toko online yang dibayar kartu/bank dicatat sebagai pengeluaran kategori "Belum dirinci"; Pelengkap merincinya. Kartu xx-nnnn disimpan di kolom opsional `Kartu` sheet Akun.
- **`kvs.js`** → SATU mesin pindah: `KVS.susun(raw)` menghitung keadaan akhir semua pasangan dari koran (idempoten, tidak bergantung urutan impor) dan hanya menulis selisihnya. Akun berkoran tidak diberi catatan sementara. `KVS.balik` = kembalikan sheet Transaksi; `KVS.ringkas` = ringkasan tanpa nama/nominal.
- **`ui-a.js`** → layar Anggaran: tab Kategori, Tagihan, Setahun, laci isian, isi lonceng. CSS berawalan `kvg-`.
- **`ui-g.js`** → logo merchant/akun & foto objek. Gambar v8.6 di Google Drive hanya dibaca; gambar dari uji masuk folder sendiri (`mz=gambar-uji`). CSS berawalan `kvi-`.
- **`ui-p.js`** → halaman "Pindah antar akun" (dari lonceng, pill "Pindah isu", dan laci transaksi). CSS berawalan `kvp-`.
- **`kvr.js`** / **`ui-n.js`** → Transaksi › Rincian (1 Jan 2027, menggantikan halaman Pelengkap): laporan belanja lewat perantara (Shopee, Gojek, …) per bulan; yang belum dirinci ditentukan dari koran. Kategori & isi pesanan diisi di barisnya sebagai draf (`S.rin.draf`, terenkripsi di perangkat), disimpan sekali (`KVR.rencana`, hanya kategori & keterangan). Teks capture dibaca `KVR.bacaTeks` dan dicocokkan lewat nominal (`KVR.cocokTeks`). CSS `kvz-`.
- **Isi dari capture** (build `20270101d`): `KVR.bacaTeks` membaca teks hasil "Salin" dari gambar (daftar pesanan, rincian pesanan, teks per kolom, rekap satu baris); `KVR.cocokTeks` mencocokkan nominal ke yang belum dirinci, lalu yang sudah berkategori, lalu belanja lain di koran (hanya bila tanggalnya terbaca). Yang tidak cocok diberi sebab. Contoh teks OCR ada di `uji/30-capture.js`.
- **Perlu dicek** (`vPerluCek` di `ui-v3.js`): tab ketiga Transaksi; menggabungkan isi lonceng dan Periksa data. Lonceng dan Beranda membuka halaman ini.
- **Pindah ↔ biaya bank tertukar**: `KVR.tertukar` / `KVR.rencanaTertukar`, muncul di Periksa data; hanya yang berbukti di koran.
- **Beranda**: `KVH.banding` = aktual bulan ini vs bulan lalu (sampai hari yang sama) vs rata-rata 3 bulan sebelumnya. Anggaran hanya acuan.
- **Foto bukti terlepas**: `G.cariBukti` (daftar file Drive buatan aplikasi) + `KVT.cariBukti` (tanda `mzTrx`, lalu nama file "tanggal merchant nominal"); tombolnya di Perlu dicek. Hanya mengisi kolom Bukti.
- **Urutan bukti kategori** (`KVB.klasifikasi`): pasangan koran → pola bank → isi pesanan (`KVR.tebakIsi`) → usaha yang jelas (`KVR.jelas`: kata kunci bukan kata bank umum dan bukan perantara) → Belum dirinci. Merchant perantara dan riwayatnya tidak pernah menentukan kategori; catatan bank yang hanya mirip = tebakan.
- **`ui-c.js`** → penerimaan file rincian (PDF Gojek, koran GoPay); tanpa halaman sendiri.
- **`kvl.js`** → logika menu Pinjaman: hutang/piutang dari transaksi bertanda Id Pinjaman (bukan pemasukan/pengeluaran, sisa sampai 0), subjek pinjaman (Kelompok "Di luar"), usulan dari transaksi bersubjek pinjaman, dan **aturan per penerima** (sheet opsional `Penerima`, satu baris per bagian, kolom `Id` unik): kategori tetap · paket dipecah (bagian cicilan memakai Id Pinjaman) · pinjaman · tampungan. Dipakai saat impor (`KVB.klasifikasi` dibungkus, `MZ.tebakPinjaman` diperluas) dan bisa diterapkan ke transaksi lama (`KVL.rencanaTerapkan`, catatan tampungan yang akan dobel ikut dihapus bila dicentang).
- **`ui-l.js`** → layar Pinjaman: Hutang · Piutang · Penerima, laci pinjaman (termasuk pokok awal dari saldo akun titipan), laci penerima, laci Terapkan, isi lonceng. CSS berawalan `kvl-`.
- **`kvd.js`** / **`ui-d.js`** → sementara & talangan bertemu koran. Sementara: akun + nominal + ≤ 3 hari (dan kategori sama bila korannya sudah berkategori) → jadi satu, otomatis (JALUR). Ditalangi: baris koran bulat "Bayar hutang" ↔ total Terima / satu biaya, nominal persis; status Terverifikasi dihitung, tidak disimpan. Otomatis sekali per baris koran (`cfg.tlgSudah`), atau tombol Pasangkan di laci.
- **`kvk.js`** (tampilan di `ui-d.js`) → peta subjek lama → 47 subjek baru (Pengaturan › Kategori baru). Hanya pratinjau; pilihan di `cfg.petaKat` perangkat itu. Belum ada langkah penerapan.
- **Tag di Kategorikan**: `S.rvTag` per baris koran yang belum bertransaksi, ditulis saat Simpan.
- **Tag** (`kvt.js`) → kolom opsional `Tag` di sheet Transaksi, dibuat saat tag pertama disimpan. Hanya untuk mencari (`#kata`) dan menyaring; tidak dipakai anggaran atau laporan.
- **Posisi gulir** (`keAtas` di `ui.js`) → satu tempat: kunci layar (menu + submenu) berganti = mulai dari atas. Jangan menambah `scrollTo` di fitur.
- **`kvx.js`** / **`ui-x.js`** → catatan dari Excel (CSV) di halaman Pelengkap: template Talangan · Catatan manual · Rincian transaksi koran, daftar kategori & akun, pratinjau impor. CSS `kvx-`.
- **`kvh.js`** / **`ui-h.js`** → Beranda (menu pertama, halaman awal): catat cepat (ketik → pratinjau → Enter membuka Catat terisi), sisa anggaran + jatah/hari, tagihan jatuh tempo ≤ 7 hari & lewat tempo, saldo bank & kas + kartu kredit, pinjaman (sisa, dibayar & ditalangi bulan ini), perlu dicek (dari lonceng), koran per akun (sampai tanggal, bulan belum dikunci, koran > 45 hari = perlu koran baru). Ikut bulan master 25–24. CSS `kvh-`.
- **`xlsx.js`** → penulis Excel (.xlsx) tanpa pustaka (Tahap B): zip tanpa kompresi + Office Open XML, gaya (judul, tanggal dd/mm/yyyy, ribuan), kolom & lembar tersembunyi, baris judul beku, validasi daftar (juga bertingkat lewat OFFSET/MATCH ke lembar Daftar), tanggal, dan jumlah > 0. Murni, diuji di Node; membaca .xlsx tetap memakai SheetJS (`muatXlsx`).
- **Dari Excel (Tahap B)**: satu menu di Pelengkap (`xTombol` di `ui-x.js`) → unduh SATU file (Petunjuk · Catatan manual · Talangan · Rincian koran + Daftar tersembunyi, berisi catatan tahun itu) atau impor .xlsx/.csv. `KVX.bukuSpek` (template), `KVX.dariBuku` (lembar → baris, Kategori › Subkategori › Subjek digabung), `KVX.periksaBuku`/`KVX.rencanaBuku` (kolom Id tersembunyi: sama = dilewati, berubah = diperbarui, baru = ditambah dengan Id dari file, hilang = TIDAK dihapus; baris tanpa Id diberi Id dari isinya).
- **Pelengkap · Perlu perhatian (Tahap B)**: `KVC.cocok` juga mengenali **dibayar bersamaan** (2–`ATURAN.GABUNG_PESANAN` pesanan = satu baris koran, hanya bila susunannya satu-satunya) dan pilihan sendiri dari **Cari di koran** (`KVC.cari`, ±`ATURAN.HARI_CARI` hari; satu baris koran untuk beberapa pesanan atau beberapa baris koran untuk satu pesanan, `KVC.cekPilih`/`KVC.terapPilih`). `KVC.rencana`: kategori sama → satu transaksi, beda → dipecah per pesanan (`KVL.pecahDari`). Status `catat` = sudah dicatat manual (Catat manual dari Pelengkap); Abaikan diingat di perangkat (`cfg.kvcAbai`, bisa dilupakan di Pengaturan).
- **`aturan.js`** (dimuat paling awal) → SEMUA angka batas, nama bawaan, dan pola teks: hari pasangan pindah, libur tetap, biaya GoPay, batas biaya transfer, ±3 hari pencocokan, lunas 95%, 15/7/45 hari, akun "Ditalangi", "Belum dirinci", "Bunga & biaya kredit", regex toko/e-wallet/transfer. Modul lain hanya merujuk (`KV.HARI_PINDAH = ATURAN.HARI_PINDAH`).
- **`jalur.js`** → SATU jalur simpan. `tulis(R)` di `ui.js` selalu: `JALUR.SEBELUM` (susun talangan → penjaga transaksi ganda) → terapkan + antrean → `JALUR.SESUDAH` berulang sampai tidak ada yang berubah (hapus transaksi ganda sesudah sinkron → Susun pindah). Langkah baru = satu baris di daftar itu; `tulis` tidak boleh dibungkus (uji Z2).
- **Id Pindah** hanya ditulis di **`kvs.js`** (uji Z1): mesin (`KVS.susun` → `KVS.rencana`), aksi manual (`KVS.pasangkan`, `KVS.sisi`, `KVS.lepas`, `KVS.pindahKe`, `KVS.catatPindah`, `KVS.sisiImpor`). "Jadikan pindah ke X" pada baris koran tanpa pasangan yang persis cocok, bila X punya koran = keputusan saja (`KVS.tandai`), Susun menyambungkan; konfirmasi memakai `KVS.pratinjau` (mesin yang sama).
- **`ui.js`** → tampilan dan aksi halaman uji (Konversi-A), `tulis`/`sesudahSimpan`, dan **`PENGATUR`**: satu tempat untuk isian (`data-i`), Enter (`PENGATUR.ENTER`), Esc dan klik di luar (`PENGATUR.LAPIS`). Fitur tidak memasang `document.addEventListener` sendiri.
- **`ui-v3.js`** → tampilan v3/v4: tombol periode (tahun ‹ › + 12 bulan) + ikon (sinkron, lonceng notifikasi, tema, samarkan, kunci); sub-menu Kembali · Akun | Impor; tabel Akun ala v8.6 per jenis akun + pill "Lihat koran"; laci koran Jan–Des ringkas; halaman review berbentuk koran: baris dikelompokkan per merchant (dibekukan saat dibuka) lalu tanggal, baris kelompok mengisi semua barisnya (kategori + merchant + jadikan aturan · kata kunci), Jumlah ±, merchant dari daftar sheet Merchant atau baru (otomatis jadi aturan), pecah terbuka, Simpan/Update.
- **`ui-r.js`** → Kategorikan (review koran) = tampilan menu Transaksi, SATU daftar: baris koran dijadikan bentuk transaksi (`rvItem`/`rvD`) lalu memakai `KVT.saring`, `KVT.nilaiDim`, `judulT`, Saring & Kelompok yang sama (`tF`/`tSel`/`tG` punya keadaan sendiri bila `rvHal()`). Status & tindakan isu pindah ada di bawah barisnya (`rvTindak`); "Perlu dicek" = belum berkategori + isu pindah + cek gagal. Semua pilihan tetap draf (`I.K`) sampai Simpan. Pelengkap menempel di baris yang sama (`rvPel`/`rvKat`) dan ditulis oleh Simpan yang sama (`rvPelRencana` → `KVC.rencana`); kategori yang sudah dipilih sendiri tidak ditimpa tebakan. CSS `kvq-`.
- **`ui-b.js`** → komponen kategori: pemilih bertahap Kategori → Subkategori → Subjek → Objek (ubin tanpa gulir, ‹ kembali, objek baru membuat baris Anggaran), pecah, keputusan; diambil dari v8.6 lalu dirapikan.
- **`build.py`** → merakit semuanya dan menambahkan CSS khusus uji (`CSS_UJI` + **`v4.css`**, kelas berawalan `kv-`).

Merakit ulang (dari folder repo):

    python3 sumber/build.py . sumber

Uji logika (Node) — berkas per modul di `sumber/uji/NN-nama.js`, dijalankan berurutan dalam satu cakupan:

    node sumber/uji-logika.js app/index.html            # semua
    node sumber/uji-logika.js app/index.html pinjaman   # sampai berkas yang namanya memuat "pinjaman"

Potret & coba klik (Playwright + Chrome, data rekaan dari `alat/rekaan.js`, tanpa jaringan & tanpa data asli):

    python3 alat/potret.py OUT [beranda,transaksi,…] [--perangkat=laptop,ipad,hp] [--tema=gelap,terang]
    python3 alat/klik.py OUT                            # halaman selalu bertanggal 20 Des 2026
    MZ_KINI=2027-01-20 python3 alat/klik.py OUT         # bulan lain; pakai tgl 20–24 (lihat catatan di klik.py)
    MZ_HAL=/jalur/build-lama.html python3 alat/potret.py OUT_LAMA   # untuk dibandingkan piksel dengan build baru

Header & bilah saringan (17 Des) mengikuti RTM DEU Report: menu di header, periode + saringan + cari di bilah kedua, keadaan FILTER AKTIF oranye (kelas `kvn-`).

**Penerapan kategori baru (build `tahapD-20261223d`)** — `KVK.rencana` menyusun perubahan (Anggaran → Transaksi per 700 baris → Merchant/Tagihan/Penerima + hapus baris lama), `KVK.periksa` membandingkan sebelum/sesudah di memori, `kkTerapkan` (ui-d.js) membuat cadangan, membacanya ulang, baru mengantrekan. Cadangan itu (`cfg.cadTetap`) tidak ikut dibuang. Tetap apa adanya: Pindah, Belum dirinci, Biaya transfer. Pilihan lama di perangkat dialihkan lewat `KVK.GANTI`. Pemulihan sheet Tagihan memakai kunci Id Paket + Anggaran Id, karena satu paket bisa beberapa baris.

**Awal bulan ikut gaji, mode coba (build `tahapD-20261223e`)** — Pengaturan › Awal bulan, per perangkat (`cfg.awalGaji`). `KV.GAJI` = tanggal mulai per bulan dari pemasukan gaji terbesar ±7 hari dari tanggal 25. Hanya cara membaca: `KV.terapGaji` mengubah `t.bln` di memori (`t.blnS` = isi sheet), `KV.simpanTetap` mengembalikan ke 25–24 sebelum ditulis. Sejak build `20270101b` semua transaksi ikut, termasuk tagihan, cicilan, dan pindah; tagihan yang jadi dua kali di satu bulan diusulkan pindah oleh `KVA.salahBulan`. Bulan yang dipilih sendiri dan kebetulan sama dengan aturan 25–24 ditandai di kolom opsional `Bulan Dipilih` (sheet Transaksi, dibuat saat pertama dipakai).

**Anggaran per tahun (build `tahapD-20261224d`)** — kolom opsional `Tahun` di sheet Anggaran, dibuat saat anggaran sesudah `ATURAN.TAHUN_DASAR` pertama kali diubah. Baris tanpa Tahun = baris dasar (s.d. tahun dasar); baris bertahun digabung ke subjeknya oleh `KVA.satukanTahun` (`a.thn`). Selalu baca lewat `KVA.bl(a, tahun)` / `MZ.anggaranBulan(a, ym)`, tulis lewat `KVA.sel(…, tahun)`, hapus lewat `KVA.hapusAng`; jangan memakai `a.bulan` langsung. Semua perangkat harus memakai build ini sebelum baris bertahun pertama ditulis.

**Tagihan & merchant yatim** (`KVK.yatim`) — menunjuk subjek yang sudah dihapus. Hanya dibereskan bila tujuannya ada di peta perangkat; selain itu disebut di lonceng dan tidak pernah dihapus. `KVA.idBaru` tidak memakai ulang Id yang masih disebut transaksi, merchant, atau tagihan.

**Pulihkan kategori dari salinan** (`KVK.salinan` / `KVK.rencanaSalinan`, layar `vSalinan` di ui-d.js) — salinan spreadsheet dibaca, transaksi dicocokkan lewat Id, dan tulisan kategorinya dibandingkan. Dipilih otomatis hanya bila ≥ separuh isi satu subjek ikut berpindah. Ditulis lewat `tulis()` dengan cadangan wajib sesudah `KVK.periksa` lolos.

**Aturan merchant yang kategorinya hilang** (`KVO.merchHilang` / `KVO.rencanaMerchHilang`, layar `vMerchHilang` di ui-o.js) — dibetulkan sekaligus; usulan dari ≥ 80% transaksi searah, yang kosong tidak disentuh. Satu nama merchant boleh punya beberapa aturan (kata kunci berbeda).
