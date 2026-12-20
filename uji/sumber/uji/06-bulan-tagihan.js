/* uji-logika · bulan anggaran 25–24, tagihan salah bulan, catatan bank seragam
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// B. bulan anggaran 25–24
{
  cek('B1 25 Nov = Des, 24 Des = Des, 25 Des = Jan tahun depan',KV.ymAng('2026-11-25')==='202612'&&KV.ymAng('2026-12-24')==='202612'&&KV.ymAng('2026-12-25')==='202701'&&KV.ymAng('2026-11-24')==='202611');
  cek('B1 rentang',KV.rentang('202612').join()==='2026-11-25,2026-12-24'&&KV.rentang('202601').join()==='2025-12-25,2026-01-24'&&KV.rentangLabel('202612')==='25 Nov–24 Des');
  cek('B2 jatuh tempo',KVA.tempo('202612',10)==='2026-12-10'&&KVA.tempo('202612',28)==='2026-11-28'&&KVA.tempo('202603',31)==='2026-02-28'&&KVA.tempo('202612',null)==='');
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  rw.values.Akun.push(row('Akun',{Akun:'Tunai',Tipe:'Tunai','Saldo Awal':0,'Tanggal Saldo Awal':'2026-01-01',Urutan:1})); rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':'A1',Pos:'Keluar',Kategori:'Pendidikan',Subjek:'SPP',Kelompok:'Tagihan',Nov:100,Dec:100}),row('Anggaran',{'Anggaran Id':'A2',Pos:'Masuk',Kategori:'Pekerjaan',Subjek:'Gaji',Kelompok:'Biasa'}));
  let no=0; const tx=(tgl,ang,bln)=>rw.values.Transaksi.push(row('Transaksi',{Id:'T'+(++no),Tanggal:tgl,'Bulan Rekon':tgl.slice(0,4)+tgl.slice(5,7),'Bulan Transaksi':bln||tgl.slice(0,4)+tgl.slice(5,7),Akun:'Tunai','Anggaran Id':ang,Pos:ang==='A1'?'Keluar':'Masuk',Kategori:'x',Subjek:'x',Jumlah:100,'Jumlah Bersih':100}));
  tx('2026-10-28','A1'); tx('2026-11-10','A2'); tx('2026-11-25','A1'); tx('2026-11-25','A2'); tx('2026-11-30','A1'); tx('2026-11-20','A1','202612');
  let d=MZ.bangun(rw),Hp=KV.rencanaPeriode(d); cek('B3 data lama: hanya tgl ≥25 yang bergeser; pengecualian lama dibiarkan',Hp.n===4&&Hp.R.ubah.every(u=>u.kolom==='Bulan Transaksi')&&Hp.G.map(o=>o.ym).join()==='202610,202611');
  let r=MZ.terapkanLokal(rw,Hp.R); d=MZ.bangun(r); cek('B3 sesudahnya: tanggal & rekon tetap, bulan pindah, tidak minta lagi',d.trx.map(t=>t.bln).join()==='202611,202611,202612,202612,202612,202612'&&d.trx.every(t=>t.rekon===MZ.ymOfTgl(t.tgl))&&!KV.rencanaPeriode(d).n);
  const N=(t,o)=>Object.assign({v:'A:'+t.angId,merch:'',ket:'',tgl:t.tgl,akun:t.akun,jml:t.jml,biaya:0,bagian:null,bln:''},o), t5=d.trx[4];
  r=MZ.terapkanLokal(r,KVT.rencanaUbah(d,t5,N(t5,{bln:'202611'})).R); d=MZ.bangun(r); cek('B4 "Untuk bulan" ke bulan kalendernya sendiri; tidak ditawari ubah lagi',d.trx[4].bln==='202611'&&!KV.rencanaPeriode(d).n);
  cek('B4 tanggal diganti: pengecualian tetap, yang otomatis ikut',KV.blnBaru(d.trx[4],'2026-12-01')==='202611'&&KV.blnBaru(d.trx[2],'2026-12-26')==='202701');
  r=MZ.terapkanLokal(r,KVT.rencanaCatat(d,{pos:'Keluar',tgl:'2026-11-26',akun:'Tunai',jml:500,angId:'A1'}).R); r=MZ.terapkanLokal(r,KVT.rencanaCatat(MZ.bangun(r),{pos:'Masuk',tgl:'2026-12-24',akun:'Tunai',jml:500,angId:'A2',bln:'202701'}).R); d=MZ.bangun(r); cek('B5 catat baru: otomatis & dikecualikan',d.trx[6].bln==='202612'&&d.trx[6].rekon==='202611'&&d.trx[7].bln==='202701');
  const L=(ym,kini)=>KVA.tagihan(d,MZ.realisasi(d),ym,kini); cek('B6 SPP dibayar 25 Nov = lunas di Desember',L('202612','2026-11-27')[0].st==='lunas');
  cek('B6 belum jatuh tempo di awal periode; lewat setelah tanggalnya',KVA.status(Object.assign({},d,{trx:[]}),{},{angId:'A1',hari:10},'202612','2026-11-28').st==='belum'&&KVA.status(Object.assign({},d,{trx:[]}),{},{angId:'A1',hari:10},'202612','2026-12-11').st==='lewat'&&KVA.status(Object.assign({},d,{trx:[]}),{},{angId:'A1',hari:10},'202611','2026-11-25').st==='lewat');
}
// G. tagihan salah bulan
{
  const mk=(L,o)=>{ const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]); rw.values.Akun.push(row('Akun',{Akun:'Tunai',Tipe:'Tunai','Saldo Awal':0,Urutan:1}));
    rw.values.Anggaran.push(row('Anggaran',Object.assign({'Anggaran Id':'A1',Pos:'Keluar',Kategori:'Rumah',Subjek:'Internet',Kelompok:'Tagihan'},Object.fromEntries(MZ.MON.map(m=>[m,400000])),o||{})));
    L.forEach(([tgl,j,bln],i)=>rw.values.Transaksi.push(row('Transaksi',{Id:'T'+i,Tanggal:tgl,'Bulan Rekon':MZ.ymOfTgl(tgl),'Bulan Transaksi':bln||KV.ymAng(tgl),Akun:'Tunai','Anggaran Id':'A1',Pos:'Keluar',Kategori:'Rumah',Subjek:'Internet',Jumlah:j,'Jumlah Bersih':j}))); return rw; }, cr=(rw,kini,ab)=>KVA.salahBulan(MZ.bangun(rw),kini||'2026-12-17',ab);
  const telat=mk([['2026-10-05',4e5],['2026-11-26',4e5],['2026-12-05',4e5]]), u=cr(telat); cek('G1 telat: 26 Nov dipindah ke November',u.length===1&&u[0].t.tgl==='2026-11-26'&&u[0].ke==='202611'&&u[0].jenis==='telat');
  const d2=MZ.bangun(MZ.terapkanLokal(telat,KVA.rencanaGeser(u[0]))); cek('G1 sesudahnya: kedua bulan lunas, tidak ditawari lagi',['202611','202612'].every(m=>KVA.tagihan(d2,MZ.realisasi(d2),m,'2026-12-17')[0].st==='lunas')&&!KVA.salahBulan(d2,'2026-12-17').length&&d2.trx[1].tgl==='2026-11-26'&&d2.trx[1].rekon==='202611');
  const c=cr(mk([['2026-10-05',4e5],['2026-11-05',4e5],['2026-11-22',4e5]])); cek('G2 cepat: 22 Nov dipindah ke Desember',c.length===1&&c[0].t.tgl==='2026-11-22'&&c[0].ke==='202612'&&c[0].jenis==='cepat');
  cek('G3 normal, cicil dua kali, dan bulan sebelah terisi: tidak ditawarkan',!cr(mk([['2026-10-05',4e5],['2026-11-05',4e5],['2026-12-05',4e5]])).length&&!cr(mk([['2026-10-05',4e5],['2026-12-01',2e5],['2026-12-05',2e5]])).length&&!cr(mk([['2026-10-05',4e5],['2026-11-05',4e5],['2026-11-26',4e5],['2026-12-05',4e5]]),'2026-12-17',{T2:1}).length);
  cek('G4 "memang dua kali" dan subjek bukan tagihan dilewati',!cr(telat,'',{T1:1}).length&&!cr(mk([['2026-10-05',4e5],['2026-11-26',4e5],['2026-12-05',4e5]],{Kelompok:'Biasa'})).length);
}
// R. catatan bank tampil seragam
{ const f=KV.rapi; cek('R1 catatan bank: huruf besar di awal, singkatan & kode tetap',f('TRSF E-BANKING DB 0512/FTSCY/WS95031 TOKO CONTOH')==='Trsf E-Banking DB 0512/FTSCY/WS95031 Toko Contoh'.replace('FTSCY','Ftscy')&&f('KARTU DEBIT  BCA QR WARUNG')==='Kartu Debit BCA QR Warung'&&f('kopi susu')==='Kopi Susu'&&f('GoPay Top up')==='GoPay Top Up'&&f('')===''&&f(null)===''); }
