/* uji-logika · pindah tidak ketemu → pasangkan manual
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// P. pindah "pasangan tidak ketemu" → pasangkan manual
{
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  ['BCA 5142','DBS 7702'].forEach((a,i)=>rw.values.Akun.push(row('Akun',{Akun:a,Tipe:'Bank','Saldo Awal':10000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:i+1})));
  [['ANG001','Keluar','Pindah','Pindah keluar'],['ANG002','Masuk','Pindah','Pindah masuk'],['ANG003','Masuk','Lain','Uang masuk'],['ANG004','Keluar','Lain','Belanja']].forEach(([i,p,k,s])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':i,Pos:p,Kategori:k,Subjek:s,Kelompok:'Biasa'})));
  [['BCA 5142','KV-BCA5142-202609','2026-09-10',1006500,0,'TRSF KE DBS 7702'],['DBS 7702','KV-DBS7702-202609','2026-09-12',0,1000000,'INCOMING FT']].forEach(([a,id,t,de,kr,cb])=>{ rw.values.Konversi.push(row('Konversi',{'Konversi Item Id':id+'-001','Id Konversi':id,Akun:a,'Bulan Rekon':'202609',Tanggal:t,Debet:de,Kredit:kr,'Catatan Bank':cb})); rw.values.Dokumen.push(row('Dokumen',{'Id Dokumen':id,Akun:a,'Bulan Rekon':'202609','Tgl Mulai':'2026-09-01','Tgl Akhir':'2026-09-30'})); });
  const tx=(o)=>rw.values.Transaksi.push(row('Transaksi',Object.assign({'Bulan Rekon':'202609','Bulan Transaksi':'202609'},o)));
  tx({Id:'T1',Tanggal:'2026-09-10',Akun:'BCA 5142','Anggaran Id':'ANG001',Pos:'Keluar',Kategori:'Pindah',Subjek:'Pindah keluar',Jumlah:1006500,'Jumlah Bersih':1006500,'Akun Pindah':'DBS 7702','Id Pindah':'PX','Konversi Item Id':'KV-BCA5142-202609-001'});
  tx({Id:'T2',Tanggal:'2026-09-12',Akun:'DBS 7702','Anggaran Id':'ANG003',Pos:'Masuk',Kategori:'Lain',Subjek:'Uang masuk',Jumlah:1000000,'Jumlah Bersih':1000000,'Konversi Item Id':'KV-DBS7702-202609-001'});
  const d0=MZ.bangun(rw),P0=KV.pindah(d0),p=P0.find(x=>x.status==='tidak-ketemu'); cek('P1 pindah tanpa pasangan terdeteksi',!!p&&p.lawan==='DBS 7702');
  { // P4 catatan sementara lama tertinggal → dirapikan sekali klik; P5 tidak terjadi lagi saat pindah dipilih manual
    const r2=JSON.parse(JSON.stringify(rw)); const tb=r2.values.Transaksi, kol=(n)=>H('Transaksi').indexOf(n);
    r2.values.Konversi[1][H('Konversi').indexOf('Debet')]=1000000; tb[1][kol('Jumlah')]=tb[1][kol('Jumlah Bersih')]=1000000; r2.values.Konversi[2][H('Konversi').indexOf('Tanggal')]='2026-09-11'; tb[2][kol('Tanggal')]='2026-09-11';
    Object.entries({'Anggaran Id':'ANG002',Kategori:'Pindah',Subjek:'Pindah masuk','Akun Pindah':'BCA 5142','Id Pindah':'PY'}).forEach(([k,v])=>{tb[2][kol(k)]=v;});
    const r3=JSON.parse(JSON.stringify(r2)); tb.push(row('Transaksi',{Id:'T3',Tanggal:'2026-09-10','Bulan Rekon':'202609','Bulan Transaksi':'202609',Akun:'DBS 7702','Anggaran Id':'ANG002',Pos:'Masuk',Kategori:'Pindah',Subjek:'Pindah masuk',Jumlah:1000000,'Jumlah Bersih':1000000,'Akun Pindah':'BCA 5142','Id Pindah':'PX','Catatan Bank':'TRSF KE DBS 7702'}));
    const e0=MZ.bangun(r2),gg=KVB.cek(e0).find(c=>c.id==='sementara'),L=KVT.belumRapi(e0,KV.pindah(e0)); cek('P4 sementara tertinggal terdeteksi & bisa dirapikan',gg.n===1&&L.length===1);
    const Hr=KVS.susun(r2,e0),e1=MZ.bangun(MZ.terapkanLokal(r2,Hr.R)); cek('P4 setelah disusun (dulu Rapikan): dobel hilang, semua cek pindah lolos',Hr.info.sem+Hr.info.dobel===1&&e1.trx.length===2&&KVB.cek(e1).filter(c=>['sementara','pindah','nominal','mutasi'].includes(c.id)).every(c=>c.ok)&&!KVT.belumRapi(e1,KV.pindah(e1)).length);
    r3.values.Transaksi.splice(1,1); const e2=MZ.bangun(r3),x={n:0,kvId:'KV-BCA5142-202609-001',akun:'BCA 5142',rekon:'202609',tgl:'2026-09-10',cb:'TRSF KE DBS 7702',pos:'Keluar',jml:100000000,sen:-100000000},R5=KVB.rencana(e2,[x],{0:{jenis:'Pindah',angId:'ANG001',akunPindah:'DBS 7702',merch:''}},{0:{tier:'ada'}},[],'x'),e3=MZ.bangun(MZ.terapkanLokal(r3,R5)); cek('P5 pilih pindah manual: menyatu dengan sisi lawan, tanpa catatan sementara',e3.trx.length===2&&e3.trx[0].idPindah===e3.trx[1].idPindah);
  }
  const C=p?KVT.calonPasangan(d0,P0,p):[]; cek('P2 calon pasangan + biaya',C.length===1&&C[0].biaya===650000);
  if(C.length){ const Hh=KVS.pasangkan(d0,p.kKeluar.id,C[0].k.id),d1=MZ.bangun(MZ.terapkanLokal(rw,Hh.R)),P1=KV.pindah(d1),a=d1.trx.find(t=>t.id==='T1'),b=d1.trx.find(t=>t.id==='T2'); cek('P3 setelah dipasangkan: lengkap, biaya tercatat',P1.length===1&&P1[0].status==='lengkap'&&P1[0].biaya===650000&&a.idPindah===b.idPindah&&a.biaya===650000&&a.bersih===100000000&&b.pindah&&b.akunPindah==='BCA 5142'); cek('P3 nominal koran tidak berubah',a.jml===100650000&&b.jml===100000000); }
}
