
/* ===== tanggal tanpa tahun di sekitar pergantian tahun (CSV koran & catat cepat) ===== */
{
  const h0=MZ.hariIni, D0=vm.runInContext('Date',ctx); const pada=(t,f)=>{ MZ.hariIni=()=>t; ctx.Date=class extends D0{ constructor(...a){ a.length?super(...a):super(t+'T10:00:00'); } }; try{ return f(); } finally{ MZ.hariIni=h0; ctx.Date=D0; } };
  const bca=(L,p)=>'No. Rekening,=,0000001001\n'+(p?'Periode,=,'+p+'\n':'')+'Tanggal,Keterangan,Cabang,Jumlah,,Saldo\n'+L.map(d=>"'"+d+",REKAAN,'0000,1000.00,DB,5000.00").join('\n')+'\nSaldo Awal,=,6000.00\n';
  const umum=(L)=>'Tanggal,Keterangan,Jumlah,Saldo\n'+L.map(d=>d+',REKAAN,-1000,5000').join('\n');
  const baca=(t,n)=>{ const d=IMPB.dariCsv(t,n||'mutasi.csv'), x=d.tabel?IMPB.dariTabel(d.tabel,d.map,d.nama,'csv'):d; return x.bulan+' '+x.rows.map(r=>r.tgl).join(); };
  const sama=(n,t,f,h)=>{ const v=pada(t,f); cek(n,v===h,v); };
  sama('TT1 CSV BCA Desember diimpor Januari = tahun lalu','2027-01-03',()=>baca(bca(['02/12','28/12'])),'202612 2026-12-02,2026-12-28');
  sama('TT2 CSV BCA Des–Jan: tiap baris di tahunnya','2027-01-03',()=>baca(bca(['28/12','01/01'])),'202701 2026-12-28,2027-01-01');
  sama('TT3 CSV BCA berperiode: tahun dari periode, bukan hari ini','2028-03-01',()=>baca(bca(['02/12','28/12'],'01/12/2026 - 31/12/2026')),'202612 2026-12-02,2026-12-28');
  sama('TT4 CSV BCA bulan berjalan tetap tahun ini','2027-03-20',()=>baca(bca(['02/03','20/03'])),'202703 2027-03-02,2027-03-20');
  sama('TT5 CSV umum tanpa tahun Des–Jan','2027-01-03',()=>baca(umum(['28/12','1 Jan'])),'202701 2026-12-28,2027-01-01');
  sama('TT6 CSV umum bertahun atau tahun di nama file tidak diubah','2027-01-03',()=>baca(umum(['28/12/2027']))+' | '+baca(umum(['28/12']),'dompet 2027.csv'),'202712 2027-12-28 | 202712 2027-12-28');
  const D=MZ.bangun({values:Object.fromEntries(Object.keys(MZ.SCHEMA).map(n=>[n,[H(n)]])),formulas:{}}), c=(q)=>KVT.cepat(D,q,'').tgl;
  sama('TT7 catat cepat: 28/12 di Januari = Desember lalu; yang dekat & bertahun tetap','2027-01-03',()=>['kopi 28rb 28/12','kopi 28rb 2/1','kopi 28rb 10/1','kopi 28rb 28/12/27'].map(c).join(),'2026-12-28,2027-01-02,2027-01-10,2027-12-28');
}
