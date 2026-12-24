/* uji-logika · pulihkan cadangan
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// O1–O3 pulihkan cadangan: kembali persis ke keadaan cadangan; baris tanpa Id dibiarkan; sudah sama = kosong
{ const r0=JSON.parse(JSON.stringify(raw2)); let r=JSON.parse(JSON.stringify(raw2)); const T=r.values.Transaksi, h=T[0];
  T.push(row('Transaksi',{Id:'T-baru1',Tanggal:'2026-10-09',Akun:'BCA 5142',Pos:'Keluar',Jumlah:5000,'Jumlah Bersih':5000,'Bulan Rekon':'202610','Bulan Transaksi':'202610','Anggaran Id':'A02'}));
  const iK=h.indexOf('Keterangan'); if(T.length>2) T[1][iK]='diubah';
  r.values.Akun.find(x=>x[0]==='BCA 5142')[H('Akun').indexOf('Saldo Minimum')]=0;
  const dihapus=r.values.Konversi.splice(1,1)[0];
  const P=KVO.rencanaPulih(r,r0); const r1=MZ.terapkanLokal(r,P.R);
  const norm=(x)=>JSON.stringify(Object.fromEntries(KVO.SHEET.filter(n=>x.values[n]).map(n=>[n,x.values[n].slice(1).map(q=>q.map(v=>v==null?'':String(v)).join('|')).sort()])));
  cek('O1 pulihkan: semua sheet sama dengan cadangan',norm(r1)===norm(r0),JSON.stringify(P.info));
  cek('O2 info: Transaksi diubah/hapus, Konversi dikembalikan',P.info.Transaksi.hapus===1&&P.info.Konversi.tambah===1&&!!dihapus);
  cek('O3 cadangan = sekarang → kosong',KVO.rencanaPulih(r0,r0).kosong);
  const r2=JSON.parse(JSON.stringify(r)); r2.values.Transaksi.push(row('Transaksi',{Keterangan:'tanpa id'})); cek('O3 baris tanpa Id dibiarkan & dilaporkan',KVO.rencanaPulih(r2,r0).info.Transaksi.tanpaId===1); }
