/* ===== Maalmizaniy · Alur uang sebulan — logika (murni, bisa diuji di Node) =====
   DARI: saldo awal + masuk + kartu kredit + hutang pribadi  =  KE: belanja + bayar kartu + bayar hutang + saldo akhir.
   Dompet = bank, tunai, dompet digital (bukan kartu, aset, titipan, atau akun Ditalangi). Uang sudah tercampur, jadi yang dihitung totalnya, bukan per transaksi.
   Saldo dihitung PER TANGGAL (bukan per bulan rekon) supaya sama dengan batas bulan anggaran, termasuk bila ikut tanggal gaji.
   Masuk, keluar & hutang menurut bulan transaksi (sama dengan daftar di Transaksi); bedanya dengan gerak saldo = geser, beserta transaksinya. */
const KVW = {};
KVW.isDompet = (a) => !!a && a.aktif !== false && !['kartu', 'aset'].includes(a.jenis) && a.nama !== KVL.TLG && (MZ.diSaldo(a) || !/titip/i.test(a.nama + ' ' + (a.tipe || '')));
KVW.dompet = (D) => D.akun.filter(KVW.isDompet);
KVW.kelAkun = (D, n) => { const a = D.akunBy[n]; return a && a.jenis === 'kartu' ? 'kartu' : KVW.isDompet(a) ? 'dompet' : 'lain'; };

/* semua gerak saldo satu akun [{ tgl, v, k?, t? }] — aturan sama dengan MZ.saldo: koran dulu, catatan manual hanya yang belum tercakup koran */
KVW.mutasi = function (D, nama) {
  const C = D._kvwM = D._kvwM || {}; if (C[nama]) return C[nama];
  const a = D.akunBy[nama] || {}, koran = !!D.koranAkun[nama] && a.jenis !== 'tampungan', out = [], sm = {};
  if (koran) D.konv.forEach((k) => { if (k.akun !== nama || !k.rekon) return; const x = k.akhir || k.tgl || ''; if (!sm[k.rekon] || x > sm[k.rekon]) sm[k.rekon] = x; out.push({ tgl: k.tgl || k.akhir || '', v: k.kredit - k.debet, k }); });
  D.trx.forEach((t) => { if (t.akun !== nama || !t.rekon) return; if (koran && (t.kvId || (sm[t.rekon] && t.tgl <= sm[t.rekon]) || (a.tglAwal && t.tgl < a.tglAwal))) return; out.push({ tgl: t.tgl, v: (t.pos === 'Masuk' ? 1 : -1) * t.jml, t }); });
  return (C[nama] = out);
};
/* saldo akun di akhir hari T. saldo = hasil MZ.saldo (hanya untuk penyesuaian saldo m-banking) */
KVW.saldoTgl = function (D, saldo, nama, T) {
  const a = D.akunBy[nama] || {}, j = ((saldo || {})[nama] || {}).adj;
  return (a.saldoAwal || 0) + KVW.mutasi(D, nama).reduce((s, m) => s + (m.tgl <= T ? m.v : 0), 0) + (j && j.v && j.tgl <= T ? j.v : 0);
};
KVW.hutangTgl = (D, saldo, nama, T) => Math.max(0, -KVW.saldoTgl(D, saldo, nama, T) - KVU.jalanL(D, nama).reduce((s, t) => s + (t.tgl <= T ? t.bersih : 0), 0));
/* jenis pinjaman satu transaksi: 'hutang' | 'piutang' | ''. Biaya yang ditalangi & bunga = belanja biasa */
KVW.pinj = function (D, t) {
  if (t.pindah || KVL.biayaTlg(t)) return ''; const a = D.angBy[t.angId]; if (a ? !MZ.subjPinjaman(a) && !(t.pos === 'Masuk' && t.idPinjaman) : !MZ.isPinjamanTrx(t)) return '';
  const p = t.idPinjaman && (D.pinj || []).find((x) => x.id === t.idPinjaman); return (p ? p.jenis === 'Piutang' : /piutang/i.test(((a || t).subj || '') + ' ' + ((a || t).sub || ''))) ? 'piutang' : 'hutang';
};
/* kelompok alur satu transaksi, dipakai juga sebagai saringan (f.alur). Belanja kartu = keluar SEKALIGUS hutang baru */
KVW.LABEL = { masuk: 'Masuk', hutang: 'Hutang baru', keluar: 'Keluar', bayar: 'Bayar hutang' };
KVW.kel = function (D, t) {
  const k = KVW.kelAkun(D, t.akun);
  if (t.pindah) { const l = KVW.kelAkun(D, t.akunPindah); if ((k === 'kartu') === (l === 'kartu')) return []; return [(k === 'kartu') === (t.pos === 'Masuk') ? 'bayar' : 'hutang']; }
  const h = KVW.pinj(D, t); if (t.pos === 'Masuk') return [h === 'hutang' ? 'hutang' : 'masuk']; if (h === 'hutang') return ['bayar'];
  return k === 'kartu' ? ['keluar', 'hutang'] : ['keluar'];
};
/* yms = bulan anggaran berurutan. null bila belum ada gerak sama sekali */
KVW.alur = function (D, saldo, yms, kini) {
  const Y = yms.slice().sort(), a = KV.rentang(Y[0])[0], b0 = KV.rentang(Y[Y.length - 1])[1], jalan = kini >= a && kini <= b0, b = jalan ? kini : b0, sb = new Date(Date.parse(a + 'T00:00:00Z') - 864e5).toISOString().slice(0, 10); if (a > kini) return null;
  const W = KVW.dompet(D), isi = new Set(Y), by = KVU._by(D), jum = (T) => W.reduce((s, x) => s + KVW.saldoTgl(D, saldo, x.nama, T), 0), ikut = new Set();
  const T = D.trx.filter((t) => isi.has(t.bln) && t.tgl <= (jalan ? kini : '9999') && (D.akunBy[t.akun] || {}).jenis !== 'aset');
  const o = { a, b, sb, jalan, awal: jum(sb), akhir: jum(b), masuk: 0, hKartu: 0, hPribadi: 0, keluar: 0, kDompet: 0, kKartu: 0, kLain: 0, bKartu: 0, bPribadi: 0, pindah: 0, biaya: 0, belum: 0, nBelum: 0, adj: 0, n: T.length };
  T.forEach((t) => { if (t.pindah || t.biayaTf) return; const k = KVW.kelAkun(D, t.akun), h = KVW.pinj(D, t), v = t.bersih;
    if (t.pos === 'Masuk') { if (h === 'hutang') o.hPribadi += v; else { o.masuk += v; if (k === 'kartu') o.bKartu += v; } }   // pengembalian ke kartu: uang masuk yang langsung mengurangi hutang kartu
    else if (h === 'hutang') { o.bPribadi += v; if (k === 'kartu') o.hKartu += v; } else { o.keluar += v; if (k === 'kartu') { o.kKartu += v; o.hKartu += v; } else if (k === 'dompet') o.kDompet += v; else o.kLain += v; } });
  W.forEach((x) => { KVW.mutasi(D, x.nama).forEach((m) => { const dlm = m.tgl >= a && m.tgl <= b, L = m.t ? [m.t] : by[m.k.id] || []; L.forEach((t) => ikut.add(t)); if (!dlm) return; let s = 0;
      L.forEach((t) => { const td = t.pos === 'Masuk' ? 1 : -1, v = td * t.jml; s += v; if (t.pindah) { if (KVW.kelAkun(D, t.akunPindah) === 'kartu') { if (v < 0) o.bKartu -= v; else o.hKartu += v; } else o.pindah -= v; } else if (t.biayaTf) o.biaya -= v; else o.biaya -= v - td * t.bersih; });
      if (m.v !== s) { o.belum += m.v - s; if (!L.length) o.nBelum++; } });
    const j = ((saldo || {})[x.nama] || {}).adj; if (j && j.v && j.tgl >= a && j.tgl <= b) o.adj += j.v; });
  o.hutang = o.hKartu + o.hPribadi; o.bayar = o.bKartu + o.bPribadi; o.bersihHutang = o.hutang - o.bayar; o.dari = o.awal + o.masuk + o.hutang; o.ke = o.keluar + o.biaya + o.bayar + o.akhir;
  o.geser = o.ke + o.pindah - o.dari - o.belum - o.adj;   // bukan nol = ada yang dihitung di bulan lain daripada tanggalnya, atau catatan manual yang tidak ada di koran
  o.geserL = D.trx.filter((t) => { if (t.pindah || (D.akunBy[t.akun] || {}).jenis === 'aset') return false; const d = t.tgl >= a && t.tgl <= b, i = isi.has(t.bln), k = KVW.kelAkun(D, t.akun); return k === 'dompet' ? d !== i && (i || ikut.has(t)) && !(jalan && t.tgl > kini) || (d && i && !ikut.has(t)) : false; });
  const K = KVU.kartu(D), h = (t) => K.reduce((s, x) => s + KVW.hutangTgl(D, saldo, x.nama, t), 0); o.adaKartu = K.length > 0; o.hAwal = h(sb); o.hAkhir = h(b);
  o.kurang = W.filter((x) => D.koranAkun[x.nama] && x.jenis !== 'tampungan' && KVU.sampai(D, x.nama) < (jalan ? a : b)).map((x) => ({ akun: x.nama, sampai: KVU.sampai(D, x.nama) }));
  return o.n || o.awal || o.akhir ? o : null;
};
if (typeof module !== 'undefined') module.exports = KVW;
