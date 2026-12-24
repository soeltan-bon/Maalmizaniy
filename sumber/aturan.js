/* ===== ATURAN · semua angka batas, nama bawaan, dan pola teks di satu tempat (uji) =====
   Dimuat paling awal. Modul lain hanya MERUJUK ke sini (mis. KV.HARI_PINDAH = ATURAN.HARI_PINDAH), jadi mengubah perilaku
   cukup mengubah nilai di berkas ini, lalu jalankan uji (node uji/sumber/uji-logika.js uji/index.html).
   Uang dalam sen (Rp1 = 100). Hari = hari kalender, kecuali ditulis "hari kerja". */
const ATURAN = {
  /* ---------- bulan anggaran ---------- */
  AWAL_BULAN: 25,                 // bulan anggaran mulai tanggal 25: Desember = 25 Nov – 24 Des (Transaksi, Anggaran, Tagihan)
  TAHUN_DASAR: 2026,              // Anggaran: baris tanpa Tahun berlaku s.d. tahun ini; mengubah tahun sesudahnya membuat baris bertahun sendiri
  HARI_GAJI: 7,                   // mode coba "ikut gaji": gaji dicari ±7 hari dari tanggal 25; tidak ketemu = tetap tanggal 25

  /* ---------- pindah antar akun ---------- */
  HARI_PINDAH: 2,                 // pasangan otomatis: tanggal sama atau selisih paling banyak 2 HARI KERJA (bank)
  HARI_PINDAH_KARTU: 2,           //   … dan kartu kredit (sama, dipisah supaya bisa dibedakan)
  LIBUR: ['01-01', '05-01', '06-01', '08-17', '12-25', '12-26'],   // libur bertanggal tetap (BB-HH) yang dilewati saat menghitung hari kerja. Lebaran dll. belum
  HARI_CARI: 7,                   // "Cari pasangan" manual: calon sampai ±7 hari kalender
  BIAYA_GOPAY: 100000,            // biaya top up GoPay Rp1.000 (sisi GoPay = nominal bersih)
  BIAYA_OTOMATIS: { min: 250000, maks: 750000, persen: 0.02 },     // selisih yang boleh dianggap biaya transfer otomatis: maks(Rp2.500, min(Rp7.500, 2%)) — sama dengan v8.6
  BIAYA_CALON: { min: 2500000, persen: 0.05 },                     // calon pasangan untuk diputuskan sendiri: selisih ≤ maks(Rp25.000, 5%)

  /* ---------- mencocokkan catatan ---------- */
  HARI_COCOK: 3,                  // catatan manual / pelengkap / CSV ↔ baris koran: nominal sama dan selisih ≤ 3 hari
  HARI_COCOK_TLG: 7,              // talangan ↔ baris koran: subjek sama di bulan anggaran berbeda, atau merchant sama, bila selisih ≤ 7 hari
  HARI_TALANGAN: 31,              //   … batas terjauh (bulan anggaran sama, atau koran menyebut nama pemberi talangan)
  TREN_RUTIN: { dari: 6, min: 3 },  // Tren: ada pengeluaran < 3 dari 6 bulan terakhir = tidak rutin → ditandai, tidak ikut peringkat & ringkasan
  GABUNG_PESANAN: 3,              // pelengkap: 2 s.d. 3 pesanan yang dibayar bersamaan dengan SATU baris koran dicari otomatis
  SELISIH_GOJEK: { tipMaks: 1500000, maks: 5000000, persen: 0.4 },   // pesanan Gojek vs baris koran: kurang ≤ Rp15.000 = kemungkinan tip dibayar terpisah; ≤ Rp50.000 & ≤ 40% = tol/parkir/biaya lain (hanya calon, tidak otomatis)
  HARI_GABUNG: 1,                 //   … pesanan dalam satu pembayaran bersamaan berselisih paling banyak 1 hari (koran tetap ±HARI_COCOK)

  /* ---------- tagihan, anggaran, beranda ---------- */
  LUNAS: 0.95,                    // tagihan lunas bila terbayar ≥ 95% (semua layar)
  TOLERANSI_BAYAR: 0.05,          // pembayaran di subjek yang sama tanpa objek dianggap membayar tagihan ber-objek bila nominalnya ±5%
  HARI_CICILAN: 15,               // bayar hutang yang belum ditautkan ke pinjaman: dianggap cicilan bila nominal sama dan ±15 hari dari tempo
  TOLERANSI_TEMPO: 3,             // tagihan tanpa kolom Hari: jatuh tempo = tanggal biasa + 3 hari
  HARI_SALAH_BULAN: 15,           // pengingat "tagihan salah bulan": pembayaran ≤ 15 hari dari batas periode
  HARI_DEKAT: 7,                  // Beranda: tagihan jatuh tempo ≤ 7 hari lagi masuk pengingat
  KORAN_TELAT: 45,                // Beranda: koran terakhir lebih dari 45 hari lalu = "perlu koran baru"

  /* ---------- nama yang dibuat aplikasi bila belum ada ---------- */
  AKUN_TALANGAN: 'Ditalangi',                                       // akun tampungan untuk biaya yang ditalangi pemberi pinjaman
  POLA_KUNCI_MANUAL: 'Kunci manual',                                // baris Dokumen untuk kunci bulan akun tanpa koran
  BELUM_DIRINCI: { kat: 'Belum dirinci', sub: 'Menunggu pelengkap', subj: { gojek: 'Gojek / GoPay', toko: 'Belanja online' } },
  BIAYA_KREDIT: { kat: 'Keuangan', sub: 'Bunga & biaya', subj: 'Bunga & biaya kredit' },

  /* ---------- pola teks catatan bank ---------- */
  RE: {
    TOPUP_GOPAY: /(?:(?:GOPAY|GPY)\s*TOP\s*-?UP|TOP\s*-?UP\s*(?:GOPAY|GPY))\s*(\d{6,})?/i,   // top up GoPay (+ nomor HP tujuan)
    BAYAR_KARTU: /KARTU KREDIT|CREDIT CARD|\bKK\b|PEMBAYARAN KARTU|PEMB(?:AYARAN)?\.? ?CC|CC PAYMENT/i,
    BUKAN_PINDAH: /\bcashline\b/i,                                  // "Cashline" = pinjaman, bukan pindah
    GOJEK: /go-?jek|gopay|gofood|goride|gocar|gomart|gosend/i,
    TOKO: /shopee|\bspay\b|tokopedia|\btkp\b|lazada|blibli|bukalapak|tiktok ?shop/i,   // toko online di catatan bank kartu (termasuk singkatan)
    LOKAPASAR: /\b(shopee|tokopedia|lazada|blibli|bukalapak|tiktok ?shop|zalora)\b/i,  // nama merchant lokapasar (Kategorikan)
    EWALLET: /saldo|shopee ?pay|spaylater|go-?pay|coins|\bovo\b|\bdana\b|linkaja/i,     // metode bayar e-wallet di file pelengkap
    TRANSFER: /TRSF|TRANSFER|BI-?FAST|\bIF\b|CENAIDJA|SWITCHING|FTFVA|FTSCY|KARTU KREDIT|PEMBAYARAN|PAYMENT|TOP ?UP|GOPAY|E-BANKING|INCOMING/i,   // sisi lawan pindah boleh tercatat biasa bila teksnya transfer
    BELI: /QR\s*\d|TRANSAKSI DEBIT|DEBIT TGL|KARTU DEBIT|\bEDC\b/i, // belanja (QR/debit/EDC) — bukan pindah
    ISI_SALDO: /\btop\s*-?\s*up\b|\bisi (?:ulang|saldo)\b/i,
    GABUNG_DOMPET: /shopee|tokopedia|ovo|dana\b/i,                  // pembayaran gabungan (tanggal sama): baris dompet/toko boleh ikut dipasangkan
  },
};
ATURAN.biayaCalon = (n) => Math.max(ATURAN.BIAYA_CALON.min, Math.round(n * ATURAN.BIAYA_CALON.persen));
