/* ===== Maalmizaniy · UJI Konversi-C — file rincian (riwayat Gojek PDF · koran GoPay yang dibayar kartu · tabel belanja) =====
   Layarnya: Transaksi › Rincian (ui-n.js) dan Kategorikan (ui-r.js). Halaman Pelengkap dihapus 1 Jan 2027.
   Diambil dari v8.6 vRincian lalu disesuaikan: tiap pembayaran dipasangkan ke baris koran → transaksinya dilengkapi
   (subjek bila berbeda, Keterangan, Merchant). Tidak menambah transaksi. Peta metode bayar disimpan terenkripsi di perangkat. */
const kvcSesi = () => (S.kvc = S.kvc || { rows: [], file: [], abaikan: { ewallet: 0, masuk: 0 }, pil: {}, aksi: {}, saring: '' });
const petaBayar = () => (S.cfg && S.cfg.petaBayar) || {};
const KVC_SUMBER = { Shopee: 'kuning', Gojek: 'hijau', GoPay: 'biru' };
/* pencocokan dihitung sekali per keadaan data; kvcVer = penanda isi file, peta, dan pilihan baris */
const kvcVer = () => (S.kvc ? S.kvc.rows.length + '|' + JSON.stringify(S.kvc.kor || {}) + JSON.stringify(petaBayar()) : '');
let KVCM = null;
function kvcM() { if (!S.kvc || !S.kvc.rows.length) return []; const v = kvcVer(); if (!KVCM || KVCM.D !== S.D || KVCM.v !== v || KVCM.R !== S.kvc.rows) KVCM = { D: S.D, v, R: S.kvc.rows, M: KVC.cocok(S.D, S.kvc.rows, petaBayar(), S.kvc.kor) };
  // pilihan kategori diingat bersama kategori transaksinya saat itu; kalau transaksinya sudah diubah di tempat lain (ubah massal, laci, perangkat lain), pilihan lama dibuang supaya Lengkapi tidak mengembalikannya
  const B = S.kvc.pilB = S.kvc.pilB || {};
  KVCM.M.forEach((o) => { if (o.st !== 'cocok' || !o.t) return; const id = o.r.id, a = o.t.angId || ''; if (id in B && B[id] !== a) delete S.kvc.pil[id]; if (S.kvc.pil[id] === undefined) S.kvc.pil[id] = KVC.usul(S.D, o, KVCM.M); B[id] = a; }); return KVCM.M; }
function kvcStatus(o) { if (o.st !== 'cocok') return o.st; if (S.kvc.aksi[o.r.id] === 'lewati') return 'lewati'; if ((o.dariPindah || o.dirinci) && !S.kvc.pil[o.r.id]) return 'pilih'; return Object.keys(KVC.ubahO(S.D, o, S.kvc.pil[o.r.id])).length ? 'cocok' : 'lengkap'; }

/* apa yang masih menunggu dilengkapi: baris kartu/bank yang tercatat pindah ke tampungan */
function vGantung() {
  const G = KVC.menggantung(S.D, new Set(kvcM().filter((o) => o.k).map((o) => o.k.id))); if (!G.length) return '';
  return '<section class="card pad kvm-gt"><b>Belum ada rinciannya: tercatat pindah ke tampungan, padahal dibayar langsung</b>' + G.map((o) => '<div>' + logoAkun(o.akun, 22) + '<span><b>' + esc(o.akun) + '</b> · ' + o.n + ' baris · ' + rp(o.jml) + '<span class="t-muted"> · ' + Object.keys(o.bln).sort().map((m) => esc(MZ.ymLabel(m, 1)) + ' (' + o.bln[m] + ')').join(', ') + '</span></span></div>').join('') + '<div class="t-muted sm">Jadikan pengeluaran dulu, lalu isi kategorinya di daftar ini.</div><div><button class="btn" data-a="drSemua">Jadikan Belum dirinci</button></div></section>';
}

async function kvcSimpan(diam) {
  const C = S.kvc, D = S.D, M = kvcM(), { R, n, nPindah, nDobel, nPecah, gagal } = KVC.rencana(D, M, C.pil, C.aksi);
  if (gagal.length) pesan('Dilewati: ' + gagal.slice(0, 3).join(' · '), true);
  if (!n) return gagal.length || diam ? null : pesan('Tidak ada transaksi yang perlu dilengkapi.');
  // subjek baru dari pemilih (objek baru) ikut ditulis ke Anggaran bila dipakai
  const dipakai = new Set(R.ubah.filter((u) => u.kolom === 'Anggaran Id').map((u) => u.baru));
  D.ang.filter((a) => a._baru && dipakai.has(a.id)).forEach((a) => R.tambah.push({ sheet: 'Anggaran', alasan: 'subjek baru', values: { 'Anggaran Id': a.id, Pos: a.pos, Kategori: a.kat, Subkategori: a.sub, Subjek: a.subj, Objek: a.obj, Kelompok: a.kel } }));
  const nS = R.ubah.filter((u) => u.kolom === 'Anggaran Id').length, nK = R.ubah.filter((u) => u.kolom === 'Keterangan').length, nM = R.ubah.filter((u) => u.kolom === 'Merchant').length;
  if (!await tanya('Lengkapi ' + n + ' transaksi?', 'Subjek diganti: ' + nS + ' · Keterangan diisi: ' + nK + ' · Merchant diisi: ' + nM + (nPindah ? '\n' + nPindah + ' baris yang tercatat pindah menjadi pengeluaran' + (R.hapusBaris.length - nDobel ? '; ' + (R.hapusBaris.length - nDobel) + ' sisi lawannya dihapus.' : '.') + (nDobel ? '\n' + nDobel + ' belanja yang sudah dicatat manual di tampungan diganti, supaya tidak terhitung dua kali.' : '') : '') + (nPecah ? '\n' + nPecah + ' transaksi dipecah per pesanan (dibayar bersamaan, kategorinya beda).' : '') + '\nBaris koran dan saldonya tidak berubah.', 'Lengkapi')) return;
  if (await tulis(R, 'Rincian ' + n + ' transaksi', nPindah > 3)) { C.pil = {}; render(); }   // usulan dihitung ulang dari isi tersimpan
}

Object.assign(A, {
  async kvcBuang() { if (await tanya('Lupakan file rincian?', 'Daftar pesanan dari file itu dihapus dari perangkat ini. Transaksi yang sudah dirinci tidak berubah.', 'Lupakan', true)) { S.kvc = null; buangAngBaru(); } }
});
/* pilihan subjek dari pemilih bertahap */
function kvcPilih(n, v) { if (S.kvc && v && v.startsWith('A:')) rvPilO(n, v); }
async function kvcPeta(el) {
  const l = el.dataset.k, v = el.value; if (!v) return;
  const d4 = (/^xx-(\d{4})$/.exec(l) || [])[1];
  if (d4 && v !== 'abaikan') {   // kartu → kolom Nomor Terkait di sheet Akun (sama di semua perangkat)
    const D = S.D, R = KVC.rencanaKartu(D, d4, v);
    const p = Object.assign({}, petaBayar()); delete p[l]; S.cfg = Object.assign({}, S.cfg, { petaBayar: p }); await SEC.simpanCfg(S.cfg);
    if (R.ubah.length && D.T.Akun.col['Nomor Terkait'] == null) { await pastikanLogin(); await G.tambahKolom(S.cfg.ssId, 'Akun', 'Nomor Terkait'); await sinkron({ diam: true }); }
    if (R.ubah.length && await tulis(R, 'Kartu xx-' + d4 + ' → ' + v)) pesan('Kartu xx-' + d4 + ' → ' + v + ' · disimpan di sheet Akun (kolom Nomor Terkait).'); return;
  }
  S.cfg = Object.assign({}, S.cfg, { petaBayar: Object.assign({}, petaBayar(), { [l]: v }) }); await SEC.simpanCfg(S.cfg);
  pesan('"' + l + '" → ' + v + ' · disimpan di perangkat ini (terenkripsi).');
}
/* dari unggah(): file pelengkap masuk ke sesi Konversi-C. Mengembalikan jumlah pembayaran baru, atau -1 bila bukan pelengkap. */
const kvcKenal = (d) => { const m = d.map; return !!(d.tabel && m && m.saldo == null && m.tgl != null && m.jumlah != null && (m.bayar != null || m.merch != null)); };
function kvcTerima(d, nama) {
  if (d.rincian === 'gojek') return KVC.tambah(kvcSesi(), KVC.dariGojek(d, nama), nama);
  const m = d.map; if (d.tabel && m && m.saldo == null && m.tgl != null && m.jumlah != null && (m.bayar != null || m.merch != null)) return KVC.tambah(kvcSesi(), KVC.dariTabel(IMPB.dariTabel(d.tabel, m, nama, d.jenis), nama), nama);
  return -1;
}

