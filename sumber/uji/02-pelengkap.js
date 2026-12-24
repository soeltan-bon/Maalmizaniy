/* uji-logika · Konversi C: pelengkap Shopee / Gojek / GoPay, aturan top up GoPay, keputusan tersimpan menang, perbaikan v4.7
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// C1. Konversi-C: pelengkap Shopee CSV / Gojek PDF / koran GoPay → melengkapi transaksi koran yang sudah ada
{ const r=JSON.parse(JSON.stringify(raw)); r.values.Akun.push(row('Akun',{Akun:'DBS 7248',Tipe:'Bank','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:3}));
  r.values.Akun.push(row('Akun',{Akun:'GoPay',Tipe:'E-Wallet','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:4}));
  [['A10','Keluar','Belanja','Online','Belanja online'],['A11','Keluar','Makan','Luar','Makan di luar'],['A12','Keluar','Transport','Harian','Ojek & taksi'],['A13','Keluar','Lain','Lain','Lain-lain']].forEach(([id,pos,kat,sub,subj])=>r.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Rutin'})));
  r.values.Merchant.push(row('Merchant',{'Merchant Id':'MRK','Anggaran Id':'A10',Merchant:'Toko Kabel Jaya','Kata Kunci':''}));
  const bca=doc('202609',1000000,1000000-120000-45500-38000-27000-75000,[{tgl:'2026-09-03',cb:'KARTU DEBIT SHOPEE',jml:-120000},{tgl:'2026-09-06',cb:'QR SHOPEE',jml:-45500},{tgl:'2026-09-10',cb:'DB GOPAYID GOFOOD',jml:-38000},{tgl:'2026-09-11',cb:'DB GOPAYID',jml:-27000},{tgl:'2026-09-20',cb:'QR SHOPEE',jml:-75000}],'2026-09-01','2026-09-30','5142','bca.pdf');
  let d=MZ.bangun(r); const o=IMPOR.dokumen(d,bca,'BCA 5142',null,{}); let r1=MZ.terapkanLokal(r,IMPOR.rencana(d,[o],[],{},[],'t')); d=MZ.bangun(r1);
  // Konversi-B: 4 baris pertama bertransaksi (subjek umum, merchant "Shopee"/"GoPay"), baris 20 Sep belum
  const q=KVB.antrean(d,{}),K={}; q.L.forEach(x=>{ if(x.tgl!=='2026-09-20') K[x.n]={jenis:'Keluar',angId:'A13',merch:/SHOPEE/.test(x.cb)?'Shopee':'GoPay'}; });
  r1=MZ.terapkanLokal(r1,KVB.rencana(d,q.L,K,KVB.klasifikasi(d,q.L,[]),[],'t')); d=MZ.bangun(r1);
  // Shopee CSV (rekaan): pembayaran 2 baris (digabung), ShopeePay (abaikan), "Bank BCA" (perlu peta), DBS tanpa koran
  const csv='Tanggal,Ringkasan Barang,Harga Satuan,Jumlah,Metode Bayar,Merchant,\n03/09/2026 10:15,Kabel USB-C x2,"-85,000.00","-120,000.00",BCA [*5142],Toko Kabel Jaya,#VALUE!\n03/09/2026 10:15,Charger 20W x1,"-35,000.00",,,Toko Kabel Jaya,#VALUE!\n05/09/2026 08:00,Sabun x3,"-45,500.00","-45,500.00",Saldo ShopeePay,Toko Sabun,#VALUE!\n06/09/2026 09:00,Sabun x3,"-45,500.00","-45,500.00",Bank BCA,Toko Sabun,#VALUE!\n19/09/2026 09:00,Lampu x1,"-75,000.00","-75,000.00",BCA [*5142],Toko Lampu,#VALUE!\n21/09/2026 09:00,Buku x1,"-60,000.00","-60,000.00",DBS [*7248],Toko Buku,#VALUE!\n,,,,,,\n';
  const t=IMPB.dariCsv(csv,'Catatan_EWA.csv'), S0={}; KVC.tambah(S0,KVC.dariTabel(IMPB.dariTabel(t.tabel,t.map,t.nama,'csv'),t.nama),t.nama);
  cek('C1 CSV: 5 pembayaran (baris lanjutan digabung), barang diringkas',S0.rows.length===5&&S0.rows[0].ket==='Kabel USB-C ×2, Charger 20W'&&S0.rows[0].sen===12000000);
  // Gojek PDF (hasil IMPB, rekaan): 2 kartu + 1 GoPay saldo
  KVC.tambah(S0,KVC.dariGojek({rows:[{tgl:'2026-09-10',ref:'F-1',layanan:'GoFood',dari:'Ayam Geprek Bu Rini',tujuan:'Rumah',metode:'kartu',jml:-38000},{tgl:'2026-09-11',ref:'RB-2',layanan:'GoRide',dari:'Stasiun',tujuan:'Kantor',metode:'kartu',jml:-27000},{tgl:'2026-09-12',ref:'F-3',layanan:'GoFood',dari:'Bakso',tujuan:'Rumah',metode:'gopay',jml:-20000}]},'gojek.pdf'),'gojek.pdf');
  cek('C1 Gojek: pesanan saldo GoPay ikut dibaca (dicocokkan dengan koran GoPay bila ada)',S0.rows.length===8&&S0.rows.some(r=>r.k==='GJ|F-3'&&!r.kartuGo&&r.bayar==='GoPay'));
  let M=KVC.cocok(d,S0.rows,{}); const st=(k)=>M.find(o=>o.r.k.startsWith(k)), sP=(tgl)=>M.find(o=>o.r.sumber==='Shopee'&&o.r.tgl===tgl);
  cek('C1 Shopee [*5142] cocok ke transaksi koran',sP('2026-09-03').st==='cocok'&&sP('2026-09-03').t.akun==='BCA 5142');
  cek('C1 ShopeePay diabaikan, "Bank BCA" perlu peta, DBS tanpa koran tidak ketemu',sP('2026-09-05').st==='abaikan'&&sP('2026-09-06').st==='peta'&&sP('2026-09-21').st==='tak'&&/belum diimpor/.test(sP('2026-09-21').why));
  cek('C1 baris koran belum bertransaksi ditandai',sP('2026-09-19').st==='belum-trx');
  cek('C1 Gojek kartu cocok lewat catatan GOPAY/GOJEK',st('GJ|F-1').st==='cocok'&&st('GJ|RB-2').st==='cocok'&&st('GJ|F-1').k.tgl==='2026-09-10');
  M=KVC.cocok(d,S0.rows,{'Bank BCA':'BCA 5142'}); cek('C1 peta "Bank BCA" → cocok',sP('2026-09-06').st==='cocok');
  cek('C1 GoPay saldo tanpa koran GoPay: diabaikan',KVC.cocok(d,S0.rows,{}).find(o=>o.r.k==='GJ|F-3').st==='abaikan');
  cek('C1 peta "abaikan"',KVC.cocok(d,S0.rows,{'Bank BCA':'abaikan'}).find(o=>o.r.tgl==='2026-09-06'&&o.r.sumber==='Shopee').st==='abaikan');
  // tebak subjek: merchant sheet (Toko Kabel Jaya → A10), GoFood → makan, GoRide → transport
  cek('C1 tebak subjek',KVC.tebak(d,sP('2026-09-03').r)==='A10'&&KVC.tebak(d,st('GJ|F-1').r)==='A11'&&KVC.tebak(d,st('GJ|RB-2').r)==='A12');
  const pil={}; M.forEach(o=>{ if(o.st==='cocok') pil[o.r.id]=KVC.tebak(d,o.r)||''; });
  const U=KVC.ubah(d,sP('2026-09-03'),pil[sP('2026-09-03').r.id]); cek('C1 ubah Shopee: subjek, keterangan, merchant toko (ganti "Shopee")',U.subj&&U.subj.id==='A10'&&U.ket==='Kabel USB-C ×2, Charger 20W'&&U.merch==='Toko Kabel Jaya');
  const Ug=KVC.ubah(d,st('GJ|F-1'),pil[st('GJ|F-1').r.id]); cek('C1 ubah Gojek: merchant layanan, keterangan resto (tujuan rumah tidak ditulis)',Ug.merch==='GoFood'&&Ug.ket==='GoFood · Ayam Geprek Bu Rini');
  const aksi={[st('GJ|RB-2').r.id]:'lewati'}, {R:RC,n}=KVC.rencana(d,M,pil,aksi);
  cek('C1 rencana: 3 transaksi dilengkapi (1 dilewati), hanya ubah — tidak tambah/hapus',n===3&&!RC.tambah.length&&!RC.hapusBaris.length&&RC.ubah.every(u=>u.sheet==='Transaksi'));
  const d2=MZ.bangun(MZ.terapkanLokal(r1,RC)), t3=d2.trx.find(x=>x.tgl==='2026-09-03');
  cek('C1 setelah simpan: transaksi lengkap, jumlah & tautan tetap',t3.angId==='A10'&&t3.subj==='Belanja online'&&t3.ket==='Kabel USB-C ×2, Charger 20W'&&t3.merch==='Toko Kabel Jaya'&&t3.merchId==='MRK'&&t3.jml===12000000&&t3.kvId);
  const M2=KVC.cocok(d2,S0.rows,{'Bank BCA':'BCA 5142'}); cek('C1 diproses ulang: sudah lengkap (tidak ditulis dua kali)',KVC.rencana(d2,M2,pil,aksi).n===0);
  cek('C1 cek uji Konversi-B tetap lolos (nominal/mutasi)',['nominal','subjek'].every(id=>KVB.cek(d2).find(c=>c.id===id).ok));
  // koran GoPay: baris dibayar kartu → pelengkap
  const g=KVC.dariGopayKoran({rows:[{tgl:'2026-09-11',cb:'GoRide Stasiun',jml:-27000,lewati:'Dibayar pakai Kartu kredit/debit'},{tgl:'2026-09-11',cb:'Top up',jml:50000},{tgl:'2026-09-12',cb:'GoFood',jml:-20000,lewati:'GoPay Saldo'}]},'gopay.pdf');
  cek('C1 koran GoPay: hanya baris kartu',g.rows.length===1&&g.rows[0].kartuGo&&g.rows[0].merch==='GoRide');
  // bulan dikunci → tidak dilengkapi
  const tk=d.trx.find(x=>x.tgl==='2026-09-03'); const lk=KV.rencanaKunci(MZ.bangun(MZ.terapkanLokal(r1,KVB.rencana(d,q.L.filter(x=>x.tgl==='2026-09-20'),{[q.L.find(x=>x.tgl==='2026-09-20').n]:{jenis:'Keluar',angId:'A13',merch:''}},{},[],'t'))),'KV-BCA5142-202609',true,'t');
  const dk=MZ.bangun(MZ.terapkanLokal(MZ.terapkanLokal(r1,KVB.rencana(d,q.L.filter(x=>x.tgl==='2026-09-20'),{[q.L.find(x=>x.tgl==='2026-09-20').n]:{jenis:'Keluar',angId:'A13',merch:''}},{},[],'t')),lk.R));
  cek('C1 bulan dikunci → status kunci',!lk.alasan.length&&KVC.cocok(dk,S0.rows,{}).find(o=>o.r.tgl==='2026-09-03'&&o.r.sumber==='Shopee').st==='kunci');
}

// v4.5 aturan top up GoPay: biaya tetap 1.000 di sisi bank, sisi GoPay = nominal bersih (lengkap / menunggu → sementara bersih → ditautkan)
{
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  rw.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':1000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
  rw.values.Akun.push(row('Akun',{Akun:'GoPay',Tipe:'E-Wallet','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
  [['A02','Keluar','Belanja','Harian','Belanja'],['P01','Keluar','Pindah Akun','Pindah','Bank ke Bank'],['P02','Masuk','Pindah Akun','Pindah','Bank ke Bank'],['P05','Keluar','Pindah Akun','Pindah','E-Wallet'],['P06','Masuk','Pindah Akun','Pindah','E-Wallet']]
    .forEach(([id,pos,kat,sub,subj])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Rutin'})));
  let d=MZ.bangun(rw);
  const bca=doc('202609',1000000,447000,[{tgl:'2026-09-05',cb:'TRSF E-BANKING DB GOPAY TOP UP 081234567890',jml:-201000},{tgl:'2026-09-15',cb:'TRSF E-BANKING DB GOPAY TOP UP 081234567890',jml:-201000},{tgl:'2026-09-20',cb:'TRSF E-BANKING DB GOPAY TOP UP 089900001111',jml:-151000}],'2026-09-01','2026-09-30');
  const ob=IMPOR.dokumen(d,bca,'BCA 5142',null,{}); let r=MZ.terapkanLokal(rw,IMPOR.rencana(d,[ob],[],{},[],'t')); d=MZ.bangun(r);
  let P=KV.pindah(d); const pg=P.filter(p=>p.aturan==='gopay');
  cek('G1 top up GoPay sendiri tanpa koran GoPay: 2 menunggu, nominal bersih 200.000 + biaya 1.000',pg.length===2&&pg.every(p=>p.status==='menunggu'&&p.ke==='GoPay'&&p.jml===20000000&&p.biaya===100000));
  cek('G1 top up ke nomor lain bukan pindah',!P.some(p=>p.kKeluar&&/089900001111/.test(p.kKeluar.cb)));
  let q=KVB.antrean(d,{}),u=KVB.klasifikasi(d,q.L,[]),k={}; q.L.forEach(x=>k[x.n]=u[x.n].jenis==='Pindah'?Object.assign({},u[x.n]):{jenis:'Keluar',angId:'A02',merch:''});
  cek('G1 usulan pindah ke GoPay berbiaya',u[0].jenis==='Pindah'&&u[0].akunPindah==='GoPay'&&u[0].biaya===100000&&u[0].sementara);
  let R=KVB.rencana(d,q.L,k,u,[],'t'); const TT=R.tambah.filter(t=>t.sheet==='Transaksi'), sm=TT.filter(t=>!t.values['Konversi Item Id']), bk=TT.find(t=>t.values['Konversi Item Id']===q.L[0].kvId);
  cek('G1 sisi bank: Jumlah 201.000 · Biaya 1.000 · Bersih 200.000',bk.values.Jumlah===201000&&bk.values['Biaya Transfer']===1000&&bk.values['Jumlah Bersih']===200000);
  cek('G1 sementara GoPay = 200.000 (bukan 201.000)',sm.length===2&&sm.every(t=>t.values.Akun==='GoPay'&&t.values.Jumlah===200000&&t.values['Jumlah Bersih']===200000));
  r=MZ.terapkanLokal(r,R); d=MZ.bangun(r);
  cek('G1 cek pindah lolos (nominal sisi lawan = bersih)',KVB.cek(d).find(c=>c.id==='pindah').ok);
  // koran GoPay datang: masuk 200.000 (5 Sep) dan 200.000 (16 Sep)
  const gp={bulan:'202609',saldoAwal:0,saldoAkhir:400000,rows:[{tgl:'2026-09-05',cb:'Top up',jml:200000},{tgl:'2026-09-16',cb:'Top up',jml:200000}],dari:'2026-09-01',sampai:'2026-09-30',kunci:'081234567890',bank:'GoPay',nama:'gopay.pdf',format:'GoPay (PDF)'};
  const og=IMPOR.dokumen(d,gp,'GoPay',null,{}); cek('G2 koran GoPay lolos gerbang',og.status==='ok');
  r=MZ.terapkanLokal(r,IMPOR.rencana(d,[og],[],{},[],'t')); d=MZ.bangun(r);
  const pg2=KV.pindah(d).filter(p=>p.aturan==='gopay');
  cek('G2 dua top up lengkap, biaya 1.000, berpasangan ke tanggal terdekat',pg2.length===2&&pg2.every(p=>p.status==='lengkap'&&p.biaya===100000)&&pg2[1].kMasuk.tgl==='2026-09-16');
  const C0=KVB.cek(d).find(c=>c.id==='sementara'); cek('G2 cek sementara menunjuk baris koran GoPay (kvId)',!C0.ok&&C0.contoh.every(e=>e.kvId&&/^KV-GOPAY/i.test(e.doc||'')));
  q=KVB.antrean(d,{akun:['GoPay']}); u=KVB.klasifikasi(d,q.L,[]);
  cek('G2 baris GoPay → tautkan sementara, jumlah sudah sama (tanpa koreksi)',q.L.length===2&&q.L.every(x=>u[x.n].jenis==='tautkan'&&u[x.n].jmlLama==null));
  k={}; q.L.forEach(x=>k[x.n]=Object.assign({},u[x.n])); r=MZ.terapkanLokal(r,KVB.rencana(d,q.L,k,u,[],'t')); d=MZ.bangun(r);
  const C=KVB.cek(d); cek('G2 setelah simpan: semua cek lolos kecuali lengkap? (semua lengkap)',C.every(c=>c.ok));
}
// v4.6: keputusan tersimpan menang — baris tersimpan sebagai bukan-pindah / pindah ke akun lain tidak dipasangkan ulang
{
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  ['BCA 5142','BCA 6601'].forEach((n,i)=>rw.values.Akun.push(row('Akun',{Akun:n,Tipe:'Bank','Saldo Awal':1000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:i+1})));
  rw.values.Akun.push(row('Akun',{Akun:'SHP 1770',Tipe:'E-Wallet','Saldo Awal':0,Urutan:3}));
  [['A02','Keluar','Belanja','Harian','Belanja'],['P01','Keluar','Pindah Akun','Pindah','Bank ke Bank'],['P02','Masuk','Pindah Akun','Pindah','Bank ke Bank']].forEach(([id,pos,kat,sub,subj])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Rutin'})));
  let d=MZ.bangun(rw);
  const x1=doc('202609',1000000,500000,[{tgl:'2026-09-07',cb:'TRSF DB 6601',jml:-500000}],'2026-09-01','2026-09-30'), x2=doc('202609',1000000,1500000,[{tgl:'2026-09-07',cb:'TRSF CR',jml:500000}],'2026-09-01','2026-09-30','6601','b.pdf');
  const o1=IMPOR.dokumen(d,x1,'BCA 5142',null,{}),o2=IMPOR.dokumen(d,x2,'BCA 6601',null,{}); let r=MZ.terapkanLokal(rw,IMPOR.rencana(d,[o1,o2],[],{},[],'t')); d=MZ.bangun(r);
  cek('S1 sebelum disimpan: berpasangan',KV.pindah(d).length===1);
  const q=KVB.antrean(d,{akun:['BCA 5142']}); r=MZ.terapkanLokal(r,KVB.rencana(d,q.L,{0:{jenis:'Keluar',angId:'A02',merch:''}},{},[],'t')); d=MZ.bangun(r);
  cek('S1 disimpan sebagai belanja → tidak dipasangkan lagi',!KV.pindah(d).length);
}
// v4.7: timpa berbiaya · catatan ikut saat transaksi diganti · pelengkap: pesanan kembar, hitungan diabaikan, unggah ulang
{
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  [['BCA 5142','Bank',1000000],['GPY 1770','Tampungan',0],['DBS KK 7702','Kartu Kredit',0]].forEach(([a,t,s],i)=>rw.values.Akun.push(row('Akun',{Akun:a,Tipe:t,'Saldo Awal':s,'Tanggal Saldo Awal':'2026-09-01',Urutan:i+1})));
  [['A1','Keluar','Belanja','Harian','Belanja harian'],['A2','Keluar','Belanja','Anak','Mainan'],['P1','Keluar','Pindah Akun','Pindah','E-wallet'],['P2','Masuk','Pindah Akun','Pindah','E-wallet']].forEach(([id,pos,kat,sub,subj])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Biasa'})));
  rw.values.Merchant.push(row('Merchant',{'Merchant Id':'M1','Anggaran Id':'A1',Merchant:'Toko Rekaan','Kata Kunci':'toko rekaan'}));
  const impor=(r,akun,awal,rows,timpa)=>{const D0=MZ.bangun(r),f=doc('202609',awal,awal+rows.reduce((s,x)=>s+x.jml,0),rows,'2026-09-01','2026-09-30',akun.slice(-4),akun+(timpa?'b':'')+'.pdf'),o=IMPOR.dokumen(D0,f,akun,null,timpa?{timpa:1}:{});if(o.masalah.length)throw Error(o.masalah.join());return{o,D:D0,R:IMPOR.rencana(D0,[o],[],{},[],'t')};};
  const simpan=(r,K)=>{const d=MZ.bangun(r),L=KVB.antrean(d).L,U=KVB.klasifikasi(d,L,[]),k={};L.forEach(x=>k[x.n]=K?K(x):Object.assign({},U[x.n]));return MZ.terapkanLokal(r,KVB.rencana(d,L,k,U,[],'t'));};
  // timpa
  let r=simpan(MZ.terapkanLokal(rw,impor(rw,'BCA 5142',1000000,[{tgl:'2026-09-05',cb:'GOPAY TOP UP 08120000001',jml:-201000}]).R));
  const b=impor(r,'BCA 5142',1000000,[{tgl:'2026-09-05',cb:'GOPAY TOP UP 08120000001',jml:-301000}],1),T=KVB.rencanaTimpa(b.D,b.o.id,b.o.rows); b.R.ubah.push(...T.R.ubah); b.R.hapusBaris.push(...T.R.hapusBaris);
  let d=MZ.bangun(MZ.terapkanLokal(r,b.R)); cek('V1 timpa nominal top up GoPay: sisi sementara = koran − biaya',d.trx.find(t=>t.akun==='GPY 1770').jml===30000000&&KVB.cek(d).find(c=>c.id==='pindah').ok);
  // catatan ikut
  r=simpan(MZ.terapkanLokal(rw,impor(rw,'DBS KK 7702',0,[{tgl:'2026-09-05',cb:'SHOPEE ID',jml:-50000},{tgl:'2026-09-05',cb:'SHOPEE ID',jml:-50000}]).R),()=>({jenis:'Keluar',angId:'A1',merch:'Shopee'})); d=MZ.bangun(r);
  const t0=d.trx[0],Rk={ubah:[{sheet:'Transaksi',row:t0._r,kolom:'Keterangan',lama:'',baru:'Buku gambar'},{sheet:'Transaksi',row:t0._r,kolom:'Bukti',lama:'',baru:'https://contoh.invalid/b'}],tambah:[],hapusBaris:[]}; const dk=MZ.bangun(MZ.terapkanLokal(r,Rk)),k0=dk.konvBy[t0.kvId];
  const xl={n:0,kvId:k0.id,doc:k0.doc,akun:k0.akun,rekon:k0.rekon,tgl:k0.tgl,cb:k0.cb,sen:-k0.debet,jml:k0.debet,pos:'Keluar',ket:''};
  const RP=KVB.bawaCatatan(dk,KVB.rencana(dk,[xl],{0:{jenis:'pecah',pos:'Keluar',merch:'',bagian:[{angId:'A1',jml:2000000},{angId:'A2',jml:3000000}]}},{},[],'t'),[k0.id]).tambah.map(t=>t.values);
  cek('V2 pecah: Keterangan ikut ke tiap pecahan, Bukti ke yang pertama',RP.length===2&&RP[0].Keterangan==='Buku gambar (pecahan 1/2)'&&RP[1].Keterangan==='Buku gambar (pecahan 2/2)'&&/contoh/.test(RP[0].Bukti)&&!RP[1].Bukti);
  // pelengkap
  const csv={rows:[0,1].map(()=>({tgl:'2026-09-05',jml:-50000,cb:'Buku gambar x1',isi:{merch:'Toko Rekaan',bayar:'Kartu Kredit [*7702]'}}))}; let s={}; KVC.tambah(s,KVC.dariTabel(csv,'a'),'a');
  cek('V3 dua pesanan persis sama dalam satu file: keduanya masuk',s.rows.length===2&&new Set(s.rows.map(x=>x.id)).size===2); cek('V3 file yang sama diunggah lagi: tidak dobel',KVC.tambah(s,KVC.dariTabel(csv,'a'),'a')===0);
  const gj={rows:[{tgl:'2026-09-06',jml:-9000,metode:'gopay',layanan:'GoRide',dari:'A',tujuan:'B',ref:'1'}]},g={}; KVC.tambah(g,KVC.dariGojek(gj),'g'); KVC.tambah(g,KVC.dariGojek(gj),'g'); cek('V3 pesanan GoPay diunggah dua kali tidak berlipat',g.rows.length===1);
  let M=KVC.cocok(d,s.rows,{}); cek('V4 usulan awal dari merchant',M.every(o=>o.st==='cocok'&&KVC.usul(d,o)==='A1'));
  const pil={}; M.forEach(o=>pil[o.r.id]='A2'); d=MZ.bangun(MZ.terapkanLokal(r,KVC.rencana(d,M,pil,{}).R)); M=KVC.cocok(d,s.rows,{}); const p2={}; M.forEach(o=>p2[o.r.id]=KVC.usul(d,o));
  cek('V4 unggah ulang: subjek pilihan pengguna tidak ditimpa, semua sudah lengkap',d.trx.every(t=>t.angId==='A2')&&KVC.hitung(d,M,p2,{}).lengkap===2&&!KVC.rencana(d,M,p2,{}).n);
}
