/* uji-logika · Tahap B: aksi "Perlu perhatian" di Pelengkap
   dibayar bersamaan (2–3 pesanan ↔ 1 baris koran, otomatis & dipilih sendiri), satu pesanan ↔ beberapa baris koran,
   Cari di koran ±7 hari, sudah dicatat manual, isian Kategorikan untuk pesanan bersamaan. */
{ const r0={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r0.values[n]=[H(n).slice()]);
  r0.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':2000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
  [['A10','Belanja','Online','Belanja online'],['A11','Makan','Luar','Makan di luar'],['A12','Transport','Harian','Ojek & taksi'],['A13','Lain','Lain','Lain-lain'],['A14','Rumah','Perabot','Perabot']].forEach(([id,kat,sub,subj])=>r0.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:'Keluar',Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Biasa'})));
  const L9=[{tgl:'2026-09-03',cb:'QR SHOPEE 0903',jml:-165000},{tgl:'2026-09-05',cb:'KARTU DEBIT SHOPEE',jml:-50000},{tgl:'2026-09-08',cb:'DB GOPAYID A',jml:-30000},{tgl:'2026-09-08',cb:'DB GOPAYID B',jml:-20000},{tgl:'2026-09-12',cb:'QR SHOPEE 0912',jml:-90000}];
  const akhir=2000000+L9.reduce((s,x)=>s+x.jml,0), b9=doc('202609',2000000,akhir,L9,'2026-09-01','2026-09-30','5142','bca09.pdf');
  let d=MZ.bangun(r0); let r1=MZ.terapkanLokal(r0,IMPOR.rencana(d,[IMPOR.dokumen(d,b9,'BCA 5142',null,{})],[],{},[],'t')); d=MZ.bangun(r1);
  { const q=KVB.antrean(d,{}),K={}; q.L.forEach(x=>{ K[x.n]={jenis:'Keluar',angId:'A13',merch:/SHOPEE/.test(x.cb)?'Shopee':'GoPay'}; }); r1=MZ.terapkanLokal(r1,KVB.rencana(d,q.L,K,KVB.klasifikasi(d,q.L,[]),[],'t')); d=MZ.bangun(r1); }
  const sp=(tgl,sen,ket,merch)=>({k:'SP|'+tgl+'|'+sen+'|'+ket,sumber:'Shopee',tgl,sen:sen*100,ket,barang:ket,merch,bayar:'BCA [*5142]'});
  const S0={}; KVC.tambah(S0,{rows:[sp('2026-09-03',100000,'Rak sepatu','Toko Rak'),sp('2026-09-03',65000,'Kaos anak','Toko Kaos'),sp('2026-09-05',50000,'Sapu','Toko Sapu'),
    sp('2026-09-12',30000,'Pensil','Toko A'),sp('2026-09-12',60000,'Buku','Toko B'),sp('2026-09-12',45000,'Lampu','Toko C'),sp('2026-09-12',45000,'Kabel','Toko D'),sp('2026-09-20',77000,'Gorden','Toko E')],abaikan:{ewallet:0,masuk:0}},'shopee.csv');
  KVC.tambah(S0,{rows:[{k:'GJ|R1',sumber:'Gojek',tgl:'2026-09-08',sen:5000000,ket:'GoRide · Stasiun → Kantor',merch:'GoRide',layanan:'GoRide',dari:'Stasiun',tujuan:'Kantor',kartuGo:true,bayar:'Kartu (Gojek)'}],abaikan:{ewallet:0,masuk:0}},'gojek.pdf');
  const f=(M,ket)=>M.find(o=>o.r.ket===ket);
  let M=KVC.cocok(d,S0.rows,{}); const rak=f(M,'Rak sepatu'), kaos=f(M,'Kaos anak');
  cek('PB1 dibayar bersamaan: 2 pesanan Shopee hari sama = 1 baris koran 165.000 (otomatis)',rak.st==='cocok'&&kaos.st==='cocok'&&rak.k===kaos.k&&rak.gabung&&rak.gabung.n===2&&!rak.pilih&&rak.k.debet===16500000);
  cek('PB1 pesanan biasa tetap satu-satu',f(M,'Sapu').st==='cocok'&&!f(M,'Sapu').gabung);
  cek('PB2 dua susunan mungkin (30+60 dan 45+45 = 90) → tidak ada yang dipasangkan otomatis',['Pensil','Buku','Lampu','Kabel'].every(k=>f(M,k).st==='tak'));
  cek('PB2 Gojek 50.000 dibayar dua baris kartu hari sama (30.000 + 20.000): ketemu otomatis',f(M,'GoRide · Stasiun → Kantor').st==='cocok'&&f(M,'GoRide · Stasiun → Kantor').ks.length===2&&!f(M,'GoRide · Stasiun → Kantor').pilih);
  // usulan per pesanan bila tebakannya berbeda (aturan merchant)
  r1.values.Merchant.push(row('Merchant',{'Merchant Id':'M1','Anggaran Id':'A14',Merchant:'Toko Rak','Kata Kunci':''})); r1.values.Merchant.push(row('Merchant',{'Merchant Id':'M2','Anggaran Id':'A10',Merchant:'Toko Kaos','Kata Kunci':''})); d=MZ.bangun(r1); M=KVC.cocok(d,S0.rows,{});
  cek('PB3 tebakan kategori berbeda → tiap pesanan diusulkan sendiri',KVC.usul(d,f(M,'Rak sepatu'),M)==='A14'&&KVC.usul(d,f(M,'Kaos anak'),M)==='A10');
  // Lengkapi: beda kategori → transaksi koran dipecah per pesanan
  const pil={}; M.forEach(o=>{ if(o.st==='cocok') pil[o.r.id]=KVC.usul(d,o,M)||'A10'; });
  let P=KVC.rencana(d,M,pil,{}); cek('PB4 rencana: 1 transaksi dipecah, tanpa galat',P.nPecah===1&&!P.gagal.length&&P.R.tambah.filter(t=>t.sheet==='Transaksi').length===1);
  r1=MZ.terapkanLokal(r1,P.R); d=MZ.bangun(r1);
  const t03=d.trx.filter(t=>t.tgl==='2026-09-03').sort((a,b)=>a._r-b._r);
  cek('PB4 pecahan: jumlah, kategori, merchant & keterangan per pesanan',t03.length===2&&t03[0].jml===10000000&&t03[0].angId==='A14'&&t03[0].merch==='Toko Rak'&&/Rak sepatu/.test(t03[0].ket)&&t03[1].jml===6500000&&t03[1].angId==='A10'&&/Kaos anak/.test(t03[1].ket)&&t03.every(t=>t.kvId===t03[0].kvId));
  M=KVC.cocok(d,S0.rows,{}); const c4=KVC.hitung(d,M,{},{});
  cek('PB4 sesudah dipecah: kedua pesanan terbaca di pecahannya dan sudah lengkap',f(M,'Rak sepatu').gabung.terpecah&&f(M,'Rak sepatu').t===t03[0]&&f(M,'Kaos anak').t===t03[1]&&!Object.keys(KVC.ubahO(d,f(M,'Rak sepatu'),'A14')).length&&c4.lengkap>=3);
  // Cari di koran ±7 hari: calon untuk Gojek 50.000
  const gj=f(M,'GoRide · Stasiun → Kantor'), C=KVC.cari(d,M,gj.r.id);
  const k30=C.K.find(x=>x.k.debet===3000000).k, k20=C.K.find(x=>x.k.debet===2000000).k;
  cek('PB5 Cari: calon ±7 hari, baris yang dipakai pesanan lain diberi tanda',C.K.length>=4&&C.K.every(x=>Math.abs(MZ.hariSelisih(x.k.tgl,'2026-09-08'))<=7)&&C.K.find(x=>x.k.debet===5000000).oleh.length===1);
  cek('PB5 cekPilih: 1 pesanan ↔ 2 baris koran pas = boleh; banyak ↔ banyak = tidak; total beda = tidak',KVC.cekPilih([gj.r],[k30,k20]).ok&&!KVC.cekPilih([gj.r,f(M,'Pensil').r],[k30,k20]).ok&&!KVC.cekPilih([gj.r],[k30]).ok===false&&!KVC.cekPilih([gj.r],[k30,k20,C.K.find(x=>x.k.debet===9000000).k]).ok);
  let pilK=KVC.terapPilih({},[gj.r],[k30,k20]); M=KVC.cocok(d,S0.rows,{},pilK); const g2=f(M,'GoRide · Stasiun → Kantor');
  cek('PB6 satu pesanan dibayar 2 baris koran: cocok, dua transaksi',g2.st==='cocok'&&g2.ks.length===2&&g2.ts.length===2&&g2.pilih);
  P=KVC.rencana(d,M,{[g2.r.id]:'A12'},{}); r1=MZ.terapkanLokal(r1,P.R); d=MZ.bangun(r1);
  cek('PB6 Lengkapi: kedua transaksi koran mendapat kategori & keterangan pesanan',d.trx.filter(t=>t.tgl==='2026-09-08').every(t=>t.angId==='A12'&&/GoRide/.test(t.ket)));
  // pilih sendiri: 2 pesanan ↔ 1 baris koran 90.000 (yang ambigu)
  M=KVC.cocok(d,S0.rows,{},pilK); const k90=KVC.cari(d,M,f(M,'Pensil').r.id).K.find(x=>x.k.debet===9000000).k;
  cek('PB7 cekPilih 2 pesanan ↔ 1 koran pas',KVC.cekPilih([f(M,'Pensil').r,f(M,'Buku').r],[k90]).ok);
  pilK=KVC.terapPilih(pilK,[f(M,'Pensil').r,f(M,'Buku').r],[k90]); M=KVC.cocok(d,S0.rows,{},pilK);
  cek('PB7 dipilih sendiri: Pensil + Buku dibayar bersamaan, Lampu & Kabel tetap belum ketemu',f(M,'Pensil').gabung&&f(M,'Pensil').k===k90&&f(M,'Buku').k===k90&&f(M,'Pensil').pilih&&f(M,'Lampu').st==='tak'&&f(M,'Kabel').st==='tak');
  // satu kategori untuk kelompok: satu transaksi, keterangan memuat kedua pesanan
  P=KVC.rencana(d,M,{[f(M,'Pensil').r.id]:'A10',[f(M,'Buku').r.id]:'A10'},{}); r1=MZ.terapkanLokal(r1,P.R); d=MZ.bangun(r1);
  const t12=d.trx.filter(t=>t.tgl==='2026-09-12'); M=KVC.cocok(d,S0.rows,{},pilK);
  cek('PB8 kategori sama: tidak dipecah, keterangan kedua pesanan, lalu lengkap',t12.length===1&&t12[0].angId==='A10'&&/Pensil/.test(t12[0].ket)&&/Buku/.test(t12[0].ket)&&!Object.keys(KVC.ubah(d,f(M,'Pensil'),'A10')).length&&!Object.keys(KVC.ubah(d,f(M,'Buku'),'A10')).length);
  cek('PB8 kelompok dengan salah satu Lewati tidak ditulis',KVC.rencana(d,M,{[f(M,'Pensil').r.id]:'A14',[f(M,'Buku').r.id]:'A10'},{[f(M,'Buku').r.id]:'lewati'}).n===0);
  // lepas pilihan: seluruh kelompok
  const lp=KVC.lepasPilih(pilK,f(M,'Pensil').r.id); cek('PB9 lepas pilihan melepas seluruh kelompok, pilihan lain tetap',!lp[f(M,'Pensil').r.id]&&!lp[f(M,'Buku').r.id]&&Array.isArray(lp[g2.r.id]));
  cek('PB9 terapPilih mengambil baris koran dari pesanan lain (tidak berebut)',(()=>{ const x=KVC.terapPilih(pilK,[f(M,'Lampu').r],[k90]); return x[f(M,'Lampu').r.id]===k90.id&&!x[f(M,'Pensil').r.id]&&!x[f(M,'Buku').r.id]; })());
  // catat manual: pesanan tanpa baris koran → dicatat di akun lain → status "Dicatat manual"
  const gd=f(M,'Gorden'); cek('PB10 Gorden 77.000 belum ketemu',gd.st==='tak');
  r1.values.Akun.push(row('Akun',{Akun:'Tunai',Tipe:'Tunai','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:9})); d=MZ.bangun(r1);
  r1=MZ.terapkanLokal(r1,KVT.rencanaCatat(d,{pos:'Keluar',tgl:'2026-09-20',akun:'Tunai',jml:7700000,angId:'A14',merch:'Toko E',ket:KVC.ketBaru(gd.r)}).R); d=MZ.bangun(r1);
  M=KVC.cocok(d,S0.rows,{},pilK); cek('PB10 sesudah dicatat manual: status catat, tidak lagi perlu perhatian',f(M,'Gorden').st==='catat'&&f(M,'Gorden').akun==='Tunai'&&KVC.hitung(d,M,{},{}).tak===2);
  // Kategorikan: pesanan bersamaan yang korannya belum dikategorikan → satu isian dengan keterangan keduanya
  const L10=[{tgl:'2026-10-02',cb:'QR SHOPEE 1002',jml:-70000}], a10=akhir-70000, b10=doc('202610',akhir,a10,L10,'2026-10-01','2026-10-31','5142','bca10.pdf');
  r1=MZ.terapkanLokal(r1,IMPOR.rencana(d,[IMPOR.dokumen(d,b10,'BCA 5142',null,{})],[],{},[],'t')); d=MZ.bangun(r1);
  const S1={}; KVC.tambah(S1,{rows:[sp('2026-10-02',30000,'Gelas','Toko Rak'),sp('2026-10-02',40000,'Piring','Toko Rak')],abaikan:{ewallet:0,masuk:0}},'s2.csv');
  const M1=KVC.cocok(d,S1.rows,{}); cek('PB11 belum dikategorikan: kelompok dikenali',M1.every(o=>o.st==='belum-trx'&&o.gabung&&o.gabung.n===2));
  const q=KVB.antrean(d,{}), U=KVB.klasifikasi(d,q.L,[]), K={}; KVC.isiReview(d,q.L,M1,U,K); const x=q.L.find(z=>z.jml===7000000);
  cek('PB11 isian Kategorikan: satu kategori (tebakan sama), keterangan kedua pesanan',U[x.n].angId==='A14'&&/Gelas/.test(U[x.n].ket)&&/Piring/.test(U[x.n].ket)&&/2 pesanan/.test(U[x.n].why));
  cek('PB12 ketGabung memendekkan supaya muat',KVC.ketGabung([{ket:'x'.repeat(200)},{ket:'y'.repeat(200)},{ket:'z'.repeat(200)}]).length<=300);
}
// PB13 dibayar terpisah: satu pesanan saldo GoPay = 2 baris koran GoPay (belanja + tip driver), dicari otomatis; Cari menyertakan akun e-wallet ber-koran
{ const r0={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r0.values[n]=[H(n).slice()]);
  r0.values.Akun.push(row('Akun',{Akun:'GPY 1770',Tipe:'E-Wallet','Saldo Awal':500000,'Tanggal Saldo Awal':'2026-01-01',Urutan:1}));
  r0.values.Anggaran.push(row('Anggaran',{'Anggaran Id':'A1',Pos:'Keluar',Kategori:'Belanja',Subkategori:'Harian',Subjek:'Minimarket',Kelompok:'Biasa'}));
  const L=[{tgl:'2026-01-12',cb:'GoMart',jml:-86500},{tgl:'2026-01-12',cb:'Tip ke driver',jml:-100000},{tgl:'2026-01-13',cb:'GoFood',jml:-40000}], g=Object.assign(doc('202601',500000,500000-226500,L,'2026-01-01','2026-01-31','1770','gopay.pdf'),{format:'GoPay (PDF)',bank:'GoPay'});
  let d=MZ.bangun(r0); let r1=MZ.terapkanLokal(r0,IMPOR.rencana(d,[IMPOR.dokumen(d,g,'GPY 1770',null,{})],[],{},[],'t')); d=MZ.bangun(r1);
  { const q=KVB.antrean(d,{}),K={}; q.L.forEach(x=>{ K[x.n]={jenis:'Keluar',angId:'A1',merch:'Gojek'}; }); r1=MZ.terapkanLokal(r1,KVB.rencana(d,q.L,K,KVB.klasifikasi(d,q.L,[]),[],'t')); d=MZ.bangun(r1); }
  const S2={}; KVC.tambah(S2,KVC.dariGojek({rows:[{tgl:'2026-01-12',ref:'G1',layanan:'GoMart',dari:'Alfamart Siliwangi',tujuan:'Rumah',metode:'gopay',jml:-186500}]},'gojek.pdf'),'gojek.pdf');
  const M=KVC.cocok(d,S2.rows,{}), o=M[0];
  cek('PB13 pesanan saldo GoPay 186.500 = GoMart 86.500 + Tip 100.000 di koran GoPay (otomatis)',o.st==='cocok'&&o.ks&&o.ks.length===2&&o.ks.every(k=>k.akun==='GPY 1770'),[o.st,o.why]);
  const C=KVC.cari(d,M,o.r.id); cek('PB13 Cari menyertakan baris koran e-wallet, akun bayarnya di atas',C.akunL.includes('GPY 1770')&&C.K.length===3&&C.akun==='GPY 1770');
}
// PB14 Cari: hanya yang terkait (default), urutan tanggal/jumlah, keterangan selisih (tip/tol); calon "Pakai ini?" untuk selisih tip
{ const r0={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r0.values[n]=[H(n).slice()]);
  r0.values.Akun.push(row('Akun',{Akun:'BCA 8260',Tipe:'Bank','Saldo Awal':5000000,'Tanggal Saldo Awal':'2026-01-01',Urutan:1}));
  r0.values.Anggaran.push(row('Anggaran',{'Anggaran Id':'A1',Pos:'Keluar',Kategori:'Transport',Subkategori:'Harian',Subjek:'Ojek',Kelompok:'Biasa'}));
  const L=[{tgl:'2026-01-10',cb:'GOPAYID JAKARTA',jml:-42000},{tgl:'2026-01-11',cb:'INDOMARET',jml:-50000},{tgl:'2026-01-12',cb:'GOPAYID JAKARTA',jml:-15000},{tgl:'2026-01-08',cb:'TRSF E-BANKING',jml:-49000}];
  let d=MZ.bangun(r0); let r1=MZ.terapkanLokal(r0,IMPOR.rencana(d,[IMPOR.dokumen(d,doc('202601',5000000,5000000-156000,L,'2026-01-01','2026-01-31','8260','b.pdf'),'BCA 8260',null,{})],[],{},[],'t')); d=MZ.bangun(r1);
  { const q=KVB.antrean(d,{}),K={}; q.L.forEach(x=>{ K[x.n]={jenis:'Keluar',angId:'A1',merch:''}; }); r1=MZ.terapkanLokal(r1,KVB.rencana(d,q.L,K,KVB.klasifikasi(d,q.L,[]),[],'t')); d=MZ.bangun(r1); }
  const S3={}; KVC.tambah(S3,KVC.dariGojek({rows:[{tgl:'2026-01-10',ref:'R1',layanan:'GoCar',dari:'Rumah',tujuan:'Kantor',metode:'kartu',jml:-50000}]},'g.pdf'),'g.pdf');
  const M=KVC.cocok(d,S3.rows,{}), o=M[0];
  cek('PB14 GoCar 50.000 vs kartu 42.000: tidak otomatis, tapi diusulkan dengan alasan tip',o.st==='tak'&&o.calon.length&&o.calon[0].debet===4200000&&/tip/.test(o.calon[0].alasan)&&/tip/.test(o.why),[o.st,o.why]);
  let C=KVC.cari(d,M,o.r.id); cek('PB14 Cari bawaan: hanya baris terkait (GOPAYID), bukan Indomaret/transfer',C.K.length===2&&C.K.every(x=>/GOPAY/.test(x.k.cb))&&C.nSemua===4&&C.nTerkait===2);
  C=KVC.cari(d,M,o.r.id,{semua:true,urut:'tgl+'}); cek('PB14 Semua ±7 hari, urut tanggal naik',C.K.length===4&&C.K.map(x=>x.k.tgl).join()==='2026-01-08,2026-01-10,2026-01-11,2026-01-12');
  C=KVC.cari(d,M,o.r.id,{semua:true,urut:'jml-'}); cek('PB14 urut jumlah turun',C.K.map(x=>x.k.debet/100).join()==='50000,49000,42000,15000');
  cek('PB14 alasan selisih: tip, tol, pesanan lain',/tip/.test(KVC.alasanBeda({sumber:'Gojek',layanan:'GoFood',sen:5000000},-800000))&&/tol/.test(KVC.alasanBeda({sumber:'Gojek',layanan:'GoCar',sen:15000000},-3000000))&&/pesanan lain/.test(KVC.alasanBeda({sumber:'Shopee',sen:5000000},1000000)));
}
