/* uji-logika · Konversi A & B: impor, gerbang, timpa, hapus, kunci, antrean & klasifikasi, pindah antar koran, biaya transfer
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
const raw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>raw.values[n]=[H(n).slice()]);
const row=(n,o)=>H(n).map(h=>o[h]!=null?o[h]:'');
raw.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':1000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
raw.values.Akun.push(row('Akun',{Akun:'DBS KK 7702',Tipe:'Kartu Kredit','Saldo Awal':-200000,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
[['A01','Masuk','Pekerjaan','Gaji','Gaji',''],['A02','Keluar','Belanja','Harian','Belanja',''],['A03','Keluar','Rumah','Listrik','Listrik',''],['P01','Keluar','Pindah Akun','Pindah','Bank ke Bank',''],['P02','Masuk','Pindah Akun','Pindah','Bank ke Bank',''],['P03','Keluar','Pindah Akun','Pindah','Kartu Kredit',''],['P04','Masuk','Pindah Akun','Pindah','Kartu Kredit','']]
  .forEach(([id,pos,kat,sub,subj])=>raw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Rutin'})));
let D=MZ.bangun(raw);
const doc=(bulan,awal,akhir,rows,dari,sampai,kunci='5142',nama)=>({bulan,saldoAwal:awal,saldoAkhir:akhir,rows,dari,sampai,kunci,bank:'BCA',nama:nama||'bca'+bulan+'.pdf',format:'BCA Tabungan (PDF)'});
// 1. impor Sep BCA: 1.000.000 +500.000 -300.000 = 1.200.000 ; bayar kartu 150.000 tgl 20
let d9=doc('202609',1000000,1200000,[{tgl:'2026-09-05',cb:'GAJI',jml:500000},{tgl:'2026-09-20',cb:'TRSF KARTU 7702',jml:-150000},{tgl:'2026-09-25',cb:'BELANJA',jml:-150000}],'2026-09-01','2026-09-30');
d9.akun=IMPOR.akunDari(D,d9,{}); cek('akunDari 4 digit',d9.akun==='BCA 5142');
let o9=IMPOR.dokumen(D,d9,d9.akun,null,{}); cek('Sep lolos gerbang',o9.status==='ok'&&!o9.masalah.length);
let R=IMPOR.rencana(D,[o9],[],{},[],'2026-12-13 10:00');
cek('rencana Sep = 1 Dokumen + 3 Konversi, tanpa Transaksi',R.tambah.filter(t=>t.sheet==='Dokumen').length===1&&R.tambah.filter(t=>t.sheet==='Konversi').length===3&&!R.tambah.some(t=>t.sheet==='Transaksi'));
let raw2=MZ.terapkanLokal(raw,R); D=MZ.bangun(raw2);
const dokRow=D.dok[0]; cek('baris Dokumen = PDF',dokRow.saldoAwal===100000000&&dokRow.kredit===50000000&&dokRow.debet===30000000&&dokRow.saldoAkhir===120000000&&dokRow.baris===3);
let docs=KV.dokumen(D); cek('status lengkap',docs[0].status==='lengkap');
// 2. Okt: saldo awal salah → gagal rantai
let d10=doc('202610',1100000,1100000,[{tgl:'2026-10-03',cb:'X',jml:-0.01},{tgl:'2026-10-04',cb:'Y',jml:0.01}],'2026-10-01','2026-10-31'); d10.akun='BCA 5142';
cek('Okt rantai salah ditolak',IMPOR.dokumen(D,d10,'BCA 5142',null,{}).status==='gagal');
d10.saldoAwal=1200000; d10.saldoAkhir=1200000; let o10=IMPOR.dokumen(D,d10,'BCA 5142',null,{}); cek('Okt lolos',o10.status==='ok');
raw2=MZ.terapkanLokal(raw2,IMPOR.rencana(D,[o10],[],{},[],'t')); D=MZ.bangun(raw2);
// 3. hapus Sep (tengah) ditolak, hapus Okt boleh
cek('hapus Sep ditolak (ada Okt)',KV.rencanaHapus(D,'KV-BCA5142-202609').alasan.length>0);
let Hh=KV.rencanaHapus(D,'KV-BCA5142-202610'); cek('hapus Okt boleh: 2 Konversi + 1 Dokumen',!Hh.alasan.length&&Hh.nKonv===2&&Hh.nDok===1);
let raw3=MZ.terapkanLokal(raw2,Hh.R),D3=MZ.bangun(raw3); cek('setelah hapus: Okt hilang, Sep utuh',!D3.dokBy['KV-BCA5142-202610']&&D3.konv.length===3&&D3.dok.length===1);
// 4. timpa Sep dengan file benar lain (4 baris, saldo sama) → harus sambung ke Okt
let d9b=doc('202609',1000000,1200000,[{tgl:'2026-09-05',cb:'GAJI',jml:500000},{tgl:'2026-09-20',cb:'TRSF KARTU 7702',jml:-150000},{tgl:'2026-09-25',cb:'BELANJA A',jml:-100000},{tgl:'2026-09-26',cb:'BELANJA B',jml:-50000}],'2026-09-01','2026-09-30'); d9b.akun='BCA 5142';
let t0=IMPOR.dokumen(D,d9b,'BCA 5142',null,{}); cek('beda isi tanpa timpa → gagal + bisaTimpa',t0.status==='gagal'&&t0.bisaTimpa);
let t1=IMPOR.dokumen(D,d9b,'BCA 5142',null,{timpa:true}); cek('timpa lolos',t1.status==='ok'&&t1.timpa===3);
let d9c=Object.assign({},d9b,{saldoAkhir:1250000,rows:d9b.rows.concat([{tgl:'2026-09-27',cb:'Z',jml:50000}])}); cek('timpa yang memutus rantai ke Okt ditolak',IMPOR.dokumen(D,d9c,'BCA 5142',null,{timpa:true}).status==='gagal');
let Rt=IMPOR.rencana(D,[t1],[],{},[],'t2'); cek('rencana timpa: hapus 3 + tambah 4 Konversi, Dokumen diubah',Rt.hapusBaris.length===3&&Rt.tambah.filter(t=>t.sheet==='Konversi').length===4&&Rt.ubah.some(u=>u.kolom==='Jumlah Baris'&&u.baru===4));
let raw4=MZ.terapkanLokal(raw2,Rt),D4=MZ.bangun(raw4); let dk=KV.dokumen(D4);
cek('setelah timpa: Sep 4 baris lengkap, Okt tetap lengkap',dk.find(x=>x.rekon==='202609').baris===4&&dk.every(x=>x.status==='lengkap'));
// 5. kunci per akun-bulan — Konversi-B: hanya bila semua baris koran sudah bertransaksi
cek('kunci ditolak: baris koran belum bertransaksi',KV.rencanaKunci(D4,'KV-BCA5142-202609',true,'t').alasan.length===1);
// B1. antrean Sep + klasifikasi: pindah ke kartu (koran kartu belum ada) = menunggu → sementara
let Q=KVB.antrean(D4,{yms:['202609']}); cek('B antrean Sep 4 baris',Q.L.length===4);
let U=KVB.klasifikasi(D4,Q.L,[]); const xP=Q.L.find(x=>/KARTU/.test(x.cb));
cek('B pindah menunggu dari KV.pindah',U[xP.n].jenis==='Pindah'&&U[xP.n].akunPindah==='DBS KK 7702'&&U[xP.n].sementara&&U[xP.n].angId==='P03');
cek('B riwayat kosong → GAJI ditinjau',U[Q.L.find(x=>x.cb==='GAJI').n].tier==='ragu');
let Kp={}; Q.L.forEach(x=>{Kp[x.n]=x.cb==='GAJI'?{jenis:'Masuk',angId:'A01',merch:'Kantor'}:/BELANJA/.test(x.cb)?{jenis:'Keluar',angId:'A02',merch:'Toko'}:Object.assign({},U[x.n]);});
// pecah BELANJA A ke 2 subjek
const xA=Q.L.find(x=>x.cb==='BELANJA A'); Kp[xA.n]={jenis:'pecah',bagian:[{angId:'A02',jml:6000000},{angId:'A03',jml:4000000}],merch:'Toko'};
let RB=KVB.rencana(D4,Q.L,Kp,U,[{kata:'belanja',angId:'A02',pos:'Keluar',merch:'Toko'}],'t');
const trxT=RB.tambah.filter(t=>t.sheet==='Transaksi');
cek('B rencana: 5 baris koran-transaksi (1 pecah jadi 2) + 1 sisi lawan sementara',trxT.length===6&&trxT.filter(t=>!t.values['Konversi Item Id']).length===1);
const sem0=trxT.find(t=>!t.values['Konversi Item Id']), pk=trxT.find(t=>t.values['Konversi Item Id']===xP.kvId);
cek('B sementara: akun kartu, Masuk, Id Pindah sama, subjek kartu masuk',sem0.values.Akun==='DBS KK 7702'&&sem0.values.Pos==='Masuk'&&sem0.values['Id Pindah']===pk.values['Id Pindah']&&sem0.values['Anggaran Id']==='P04'&&sem0.values['Bulan Rekon']==='202609');
cek('B aturan merchant baru',RB.tambah.some(t=>t.sheet==='Merchant'&&/belanja/.test(t.values['Kata Kunci'])));
raw4=MZ.terapkanLokal(raw4,RB); D4=MZ.bangun(raw4);
cek('B status Sep 4/4',KVB.status(D4)['KV-BCA5142-202609'].belum===0&&KVB.status(D4)['KV-BCA5142-202609'].sudah===4);
let C=KVB.cek(D4); const cB=(id)=>C.find(c=>c.id===id);
cek('B cek nominal/pindah/subjek/mutasi Sep ok',cB('nominal').ok&&cB('pindah').ok&&cB('subjek').ok&&cB('lama').ok&&cB('mutasi').ok);
cek('B cek lengkap belum (Okt belum)',!cB('lengkap').ok&&cB('lengkap').n===2);
// B2. timpa Sep dengan transaksi: BELANJA B nominal 50.000→ tetap; GAJI pindah tgl 05→06; BELANJA A hilang (diganti C)
let rowsT=[{tgl:'2026-09-06',cb:'GAJI',sen:50000000},{tgl:'2026-09-10',cb:'BIAYA ADM',sen:-100000},{tgl:'2026-09-20',cb:'TRSF KARTU 7702',sen:-15000000},{tgl:'2026-09-27',cb:'BELANJA C',sen:-9900000},{tgl:'2026-09-26',cb:'BELANJA B',sen:-5000000}];
let TT=KVB.rencanaTimpa(D4,'KV-BCA5142-202609',rowsT);
cek('B timpa: 1 disesuaikan (GAJI tanggal), 2 tetap, pecahan BELANJA A dihapus (2 trx), 2 baris baru',TT.info.sesuai.length===1&&TT.info.sesuai[0].beda.join()==='tanggal'&&TT.info.tetap===2&&TT.R.hapusBaris.length===2&&TT.info.baru===2);
cek('B timpa: Konversi Item Id ditautkan ulang ke nomor baru',TT.R.ubah.some(u=>u.kolom==='Konversi Item Id'&&u.baru==='KV-BCA5142-202609-005'));
// B3. hapus impor Okt (tanpa trx) tetap boleh; kosongkan Sep menghapus 5 trx + 1 sementara
let KS=KVB.rencanaKosongkan(D4,['KV-BCA5142-202609']); cek('B kosongkan Sep: 5 trx + 1 sementara',KS.nTrx===5&&KS.nSem===1&&!KS.alasan.length);
let K=KV.rencanaKunci(D4,'KV-BCA5142-202609',true,'2026-12-13 11:00'); let raw5=MZ.terapkanLokal(raw4,K.R),D5=MZ.bangun(raw5);
cek('B kunci menolak antrean & kosongkan',KVB.antrean(D5,{yms:['202609']}).L.length===0&&KVB.rencanaKosongkan(D5,['KV-BCA5142-202609']).alasan.length===1);
cek('Sep dikunci, Okt tidak',KV.terkunci(D5,'BCA 5142','202609')&&!KV.terkunci(D5,'BCA 5142','202610'));
cek('timpa dokumen dikunci ditolak',IMPOR.dokumen(D5,d9,'BCA 5142',null,{timpa:true}).status==='gagal'&&!IMPOR.dokumen(D5,d9,'BCA 5142',null,{}).bisaTimpa);
cek('hapus Okt masih boleh (kunci per akun-bulan)',!KV.rencanaHapus(D5,'KV-BCA5142-202610').alasan.length);
// 6. impor ulang file sama = verifikasi
cek('impor ulang identik = verifikasi',IMPOR.dokumen(D5,d10,'BCA 5142',null,{}).status==='verifikasi');
// 7. pindah: kartu menerima 150.000 tgl 24 (4 hari, kartu ≤7)
let kk=doc('202609',-200000,-50000,[{tgl:'2026-09-22',cb:'PEMBAYARAN - TERIMA KASIH',jml:150000}],'2026-09-01','2026-09-30','7702','kk.pdf'); kk.bank='DBS';
let okk=IMPOR.dokumen(D5,kk,'DBS KK 7702',null,{}); cek('KK lolos',okk.status==='ok');
let P0=KV.pindah(D5); cek('sebelum koran KK: 1 menunggu DBS KK',P0.length===1&&P0[0].status==='menunggu'&&P0[0].ke==='DBS KK 7702');
let D6=MZ.bangun(MZ.terapkanLokal(raw5,IMPOR.rencana(D5,[okk],[],{},[],'t3'))); let P1=KV.pindah(D6);
cek('setelah koran KK: 1 baris lengkap BCA→KK',P1.length===1&&P1[0].status==='lengkap'&&P1[0].dari==='BCA 5142'&&P1[0].ke==='DBS KK 7702');
// B4. koran kartu datang: sisi sementara ditautkan (bukan transaksi baru), Bulan Rekon & tanggal ikut koran
let QK=KVB.antrean(D6,{akun:['DBS KK 7702']}),UK=KVB.klasifikasi(D6,QK.L,[]);
cek('B kartu: sementara ditautkan',QK.L.length===1&&UK[0].jenis==='tautkan');
let KK2={0:Object.assign({},UK[0])}; let RK=KVB.rencana(D6,QK.L,KK2,UK,[],'t');
cek('B kartu: hanya ubah (Konversi Item Id, Tanggal 22, Bulan Rekon), tanpa tambah',!RK.tambah.length&&RK.ubah.some(u=>u.kolom==='Konversi Item Id')&&RK.ubah.some(u=>u.kolom==='Tanggal'&&u.baru==='2026-09-22'));
let D7=MZ.bangun(MZ.terapkanLokal(MZ.terapkanLokal(raw5,IMPOR.rencana(D5,[okk],[],{},[],'t3')),RK)); let C7=KVB.cek(D7);
cek('B setelah kartu: cek pindah & sementara ok',C7.find(c=>c.id==='pindah').ok&&C7.find(c=>c.id==='sementara').ok&&C7.find(c=>c.id==='nominal').ok);
// B5. hapus impor kartu (dokumen terakhir) ikut menghapus transaksi yang tertaut ke korannya
let HK=KV.rencanaHapus(D7,'KV-DBSKK7702-202609'); cek('B hapus impor kartu: 1 transaksi ikut dihapus',!HK.alasan.length&&HK.nTrx===1);
// B6. cek menangkap jumlah salah
let rawX=MZ.terapkanLokal(raw5,{ubah:[{sheet:'Transaksi',row:2,kolom:'Jumlah',baru:1}],tambah:[],hapusBaris:[]});
cek('B cek menangkap jumlah salah',!KVB.cek(MZ.bangun(rawX)).find(c=>c.id==='nominal').ok);
{ const d5=MZ.bangun(raw5), t0=d5.trx.find(t=>t.kvId&&!t.pindah&&!KV.terkunci(d5,t.akun,t.rekon))||d5.trx.find(t=>t.kvId&&!t.pindah), hdr=raw5.values.Transaksi[0], row=raw5.values.Transaksi[t0._r-1].slice(); row[hdr.indexOf('Transaksi Id')>=0?hdr.indexOf('Transaksi Id'):0]='TRXDOBEL';
  const kunciAsli=KV.terkunci; KV.terkunci=()=>false; const rD=JSON.parse(JSON.stringify(raw5)); rD.values.Transaksi.push(row); const dD=MZ.bangun(rD), db=KVB.dobel(dD);
  cek('B7 dobel: baris koran bertransaksi ganda terdeteksi, satu dihapus',db.L.length===1&&db.R.hapusBaris.length===1&&!KVB.cek(dD).find(c=>c.id==='nominal').ok);
  cek('B7 setelah dirapikan cek nominal lolos',KVB.cek(MZ.bangun(MZ.terapkanLokal(rD,db.R))).find(c=>c.id==='nominal').ok);
  const vals={}; hdr.forEach((h,i)=>vals[h]=row[i]); const Rj={ubah:[],tambah:[{sheet:'Transaksi',values:vals}],hapusBaris:[]};
  cek('B7 penjaga: transaksi baru untuk baris koran yang sudah bertransaksi dibuang',KVB.jagaDobel(d5,Rj)===1&&!Rj.tambah.length);
  const Rk={ubah:[],tambah:[{sheet:'Transaksi',values:vals}],hapusBaris:[{sheet:'Transaksi',row:t0._r}]}; cek('B7 penjaga: pengganti (yang lama ikut dihapus) tetap boleh',KVB.jagaDobel(d5,Rk)===0&&Rk.tambah.length===1);
  const Rh={ubah:[],tambah:[{sheet:'Transaksi',values:vals}],hapusBaris:[{sheet:'Transaksi',row:999}]}; cek('B7 penjaga: hapus dikenali lewat Id',KVB.jagaDobel(d5,Rh,new Set([t0.id]))===0); cek('B7 bulan terkunci tidak disentuh',(KV.terkunci=kunciAsli, KV.terkunci(dD,t0.akun,t0.rekon)?KVB.dobel(dD).L.length===0:true)); }
{ const t=KVS.rincianCek(MZ.bangun(rawX)); cek('B6 ringkasan merinci cek nominal tanpa angka',/cek nominal: kurang/.test(t)&&/transaksi: /.test(t)&&!/\d{4,}/.test(t)); cek('B6 ringkasan bersih saat cek lolos',/cek nominal: - · cek mutasi: -/.test(KVS.rincianCek(MZ.bangun(raw5)))); }
// 8. saldo dari koran
let sal=MZ.saldo(D6,['202609','202610']);
let B=KV.baris(D6,'KV-BCA5142-202609'); cek('saldo berjalan akhir = saldo akhir',B.rows[B.rows.length-1].saldo===120000000);
let ks=KV.kisi(D6); cek('kisi 2 akun',ks.akun.length===2&&ks.sel['DBS KK 7702']['202610'].status==='kosong');
// B7. pasangan pindah dalam satu antrean (dua koran bank): satu Id Pindah, tanpa sisi sementara
{ const r=JSON.parse(JSON.stringify(raw)); r.values.Akun.push(row('Akun',{Akun:'BCA 6601',Tipe:'Bank','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:3}));
  let d=MZ.bangun(r); const a=doc('202609',1000000,900000,[{tgl:'2026-09-03',cb:'TRSF KE 6601',jml:-100000}],'2026-09-01','2026-09-30','5142','a.pdf'), b=doc('202609',0,100000,[{tgl:'2026-09-03',cb:'TRSF DARI',jml:100000}],'2026-09-01','2026-09-30','6601','b.pdf');
  const oa=IMPOR.dokumen(d,a,'BCA 5142',null,{}),ob=IMPOR.dokumen(d,b,'BCA 6601',null,{}); d=MZ.bangun(MZ.terapkanLokal(r,IMPOR.rencana(d,[oa,ob],[],{},[],'t')));
  const q=KVB.antrean(d,{}),u=KVB.klasifikasi(d,q.L,[]),k={}; q.L.forEach(x=>k[x.n]=Object.assign({},u[x.n]));
  const R=KVB.rencana(d,q.L,k,u,[],'t'),T=R.tambah.filter(t=>t.sheet==='Transaksi');
  cek('B pasangan 1 antrean: 2 baris, Id Pindah sama, tanpa sementara',T.length===2&&T[0].values['Id Pindah']===T[1].values['Id Pindah']&&T.every(t=>t.values['Konversi Item Id']));
  const d2=MZ.bangun(MZ.terapkanLokal(MZ.terapkanLokal(r,IMPOR.rencana(MZ.bangun(r),[oa,ob],[],{},[],'t')),R)); cek('B pasangan: cek pindah ok',KVB.cek(d2).find(c=>c.id==='pindah').ok);
  // proses satu sisi dulu: sisi lain belum diproses → tanpa sementara (korannya ada); lalu sisi kedua memakai Id Pindah yang sama
  const q1=KVB.antrean(d,{akun:['BCA 5142']}),u1=KVB.klasifikasi(d,q1.L,[]),k1={0:Object.assign({},u1[0])},R1=KVB.rencana(d,q1.L,k1,u1,[],'t');
  cek('B satu sisi dulu: tanpa sementara',R1.tambah.filter(t=>t.sheet==='Transaksi').length===1&&u1[0].tanpaSementara);
  const rr=MZ.terapkanLokal(MZ.terapkanLokal(r,IMPOR.rencana(MZ.bangun(r),[oa,ob],[],{},[],'t')),R1),dd=MZ.bangun(rr);
  const q2=KVB.antrean(dd,{}),u2=KVB.klasifikasi(dd,q2.L,[]),R2=KVB.rencana(dd,q2.L,{0:Object.assign({},u2[0])},u2,[],'t');
  cek('B sisi kedua: Id Pindah sama dengan sisi pertama',R2.tambah[0].values['Id Pindah']===R1.tambah[0].values['Id Pindah']);
}
// B8. transaksi lama disalin dari file lama: id impor lain → tidak dihitung tertaut; sebelum koran pertama = riwayat; di periode koran = lama (bentrok)
{ const r=JSON.parse(JSON.stringify(raw4)); const tr=(o)=>r.values.Transaksi.push(row('Transaksi',Object.assign({'Bulan Rekon':'202608','Pos':'Keluar','Anggaran Id':'A02',Kategori:'Belanja',Subjek:'Belanja'},o)));
  tr({Id:'OLD1',Tanggal:'2026-08-10',Akun:'BCA 5142',Jumlah:12,'Catatan Bank':'KOPI SENJA','Konversi Item Id':'KV-BCA5142-202608-004'});
  tr({Id:'OLD2',Tanggal:'2026-08-20',Akun:'BCA 5142',Jumlah:15,'Catatan Bank':'KOPI SENJA'});
  tr({Id:'OLD3',Tanggal:'2026-09-25',Akun:'BCA 5142',Jumlah:1000,'Catatan Bank':'BELANJA A','Konversi Item Id':'KV-BCA5142-202609-001','Bulan Rekon':'202609'});
  let d=MZ.bangun(r),P=KVB.pisah(d);
  cek('B8 riwayat 2 (sebelum koran pertama), lama 1 (id dari impor lain)',P.riwayat.length===2&&P.lama.length===1&&P.lama[0].id==='OLD3');
  cek('B8 transaksi lama tidak menautkan baris koran',!(KVB.tertaut(d)['KV-BCA5142-202609-001']||[]).some(t=>t.id==='OLD3'));
  cek('B8 cek menandai transaksi lama',!KVB.cek(d).find(c=>c.id==='lama').ok);
  const H=KVB.rencanaHapusLama(d); cek('B8 hapus lama: 1 baris',H.n===1&&H.R.hapusBaris.length===1);
  // riwayat mengajari: koran Okt baru "KOPI SENJA" → usulan dari riwayat (2×)
  let d10b=doc('202610',1200000,1199973,[{tgl:'2026-10-05',cb:'KOPI SENJA',jml:-27}],'2026-10-01','2026-10-31'); const r2=MZ.terapkanLokal(r,KV.rencanaHapus(MZ.bangun(r),'KV-BCA5142-202610').R); let d2=MZ.bangun(r2);
  const o=IMPOR.dokumen(d2,d10b,'BCA 5142',null,{}); d2=MZ.bangun(MZ.terapkanLokal(r2,IMPOR.rencana(d2,[o],[],{},[],'t')));
  const q=KVB.antrean(d2,{yms:['202610']}),u=KVB.klasifikasi(d2,q.L,[]); cek('B8 riwayat lama dipakai klasifikasi',u[0].angId==='A02'&&/riwayat|mirip/.test(u[0].why));
}
// B9. nama merchant sebagai kata kunci (tanpa riwayat & tanpa kata kunci)
{ const r=JSON.parse(JSON.stringify(raw4)); r.values.Merchant.push(row('Merchant',{'Merchant Id':'MR9','Anggaran Id':'A03',Merchant:'Toko Lampu','Kata Kunci':''}));
  r.values.Merchant.push(row('Merchant',{'Merchant Id':'MR8','Anggaran Id':'ZZZ',Merchant:'Hilang Jaya','Kata Kunci':''}));
  let d=MZ.bangun(r); const d10c=doc('202610',1200000,1189000,[{tgl:'2026-10-05',cb:'KARTU DEBIT TOKO LAMPU TERANG',jml:-10000},{tgl:'2026-10-06',cb:'KARTU DEBIT HILANG JAYA',jml:-1000}],'2026-10-01','2026-10-31');
  const r2=MZ.terapkanLokal(r,KV.rencanaHapus(d,'KV-BCA5142-202610').R); d=MZ.bangun(r2); const o=IMPOR.dokumen(d,d10c,'BCA 5142',null,{}); d=MZ.bangun(MZ.terapkanLokal(r2,IMPOR.rencana(d,[o],[],{},[],'t')));
  const q=KVB.antrean(d,{yms:['202610']}),u=KVB.klasifikasi(d,q.L,[]);
  cek('B9 nama merchant dipakai',u[0].tier==='aturan'&&u[0].angId==='A03'&&/nama merchant/.test(u[0].why));
  cek('B9 merchant dengan subjek hilang tidak dipakai',u[1].tier==='ragu');
  const g=KVB.diagMerchant(d); cek('B9 diagnosis: 1 subjek hilang, 2 tanpa kata kunci',g.hilang===1&&g.tanpaKata>=2);
}
// B10. pindah dengan biaya transfer (top up GoPay: BCA keluar 201.000, GoPay masuk 200.000 → Biaya Transfer 1.000 di sisi keluar)
{ const r=JSON.parse(JSON.stringify(raw)); r.values.Akun.push(row('Akun',{Akun:'GoPay',Tipe:'E-Wallet','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:3}));
  [['P05','Keluar','E-Wallet'],['P06','Masuk','E-Wallet']].forEach(([id,pos,subj])=>r.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:'Pindah Akun',Subkategori:'Pindah',Subjek:subj,Kelompok:'Rutin'})));
  const imp=(rr,docs)=>{ let d=MZ.bangun(rr); const o=docs.map(([x,ak])=>IMPOR.dokumen(d,x,ak,null,{})); return MZ.terapkanLokal(rr,IMPOR.rencana(d,o,[],{},[],'t')); };
  const bca=(rows,akhir)=>doc('202609',1000000,akhir,rows,'2026-09-01','2026-09-30','5142','bca.pdf'), gp=(rows,akhir)=>Object.assign(doc('202609',0,akhir,rows,'2026-09-01','2026-09-30','0000','gopay.pdf'),{bank:'GoPay'});
  const a=bca([{tgl:'2026-09-03',cb:'TRSF E-BANKING DB TOP UP GOPAY',jml:-201000}],799000), g=gp([{tgl:'2026-09-03',cb:'Top Up dari BCA',jml:200000}],200000);
  let r1=imp(r,[[a,'BCA 5142'],[g,'GoPay']]), d=MZ.bangun(r1), P=KV.pindah(d);
  cek('B10 pasangan berbiaya: lengkap, nominal bersih 200.000, biaya 1.000',P.length===1&&P[0].status==='lengkap'&&P[0].jml===20000000&&P[0].biaya===100000&&P[0].dari==='BCA 5142'&&P[0].ke==='GoPay');
  const q=KVB.antrean(d,{}),u=KVB.klasifikasi(d,q.L,[]),k={}; q.L.forEach(x=>k[x.n]=Object.assign({},u[x.n]));
  const xb=q.L.find(x=>x.akun==='BCA 5142'); cek('B10 alasan menyebut biaya',/biaya transfer/.test(u[xb.n].why));
  const R=KVB.rencana(d,q.L,k,u,[],'t'),T=R.tambah.filter(t=>t.sheet==='Transaksi'),tb=T.find(t=>t.values.Akun==='BCA 5142'),tg=T.find(t=>t.values.Akun==='GoPay');
  cek('B10 sisi BCA: Jumlah 201.000, Biaya 1.000, Bersih 200.000; GoPay 200.000; Id Pindah sama',T.length===2&&tb.values.Jumlah===201000&&tb.values['Biaya Transfer']===1000&&tb.values['Jumlah Bersih']===200000&&tg.values.Jumlah===200000&&tg.values['Biaya Transfer']===0&&tb.values['Id Pindah']===tg.values['Id Pindah']);
  const C=KVB.cek(MZ.bangun(MZ.terapkanLokal(r1,R))); cek('B10 cek pindah, nominal, mutasi ok',['pindah','nominal','mutasi','subjek'].every(id=>C.find(c=>c.id===id).ok));
  // v4.6: top up GoPay eksplisit (aturan biaya 1.000) → dua kandidat 200.000: dipasangkan ke yang terdekat/pertama, satu saja
  const g2=gp([{tgl:'2026-09-02',cb:'Top Up',jml:200000},{tgl:'2026-09-04',cb:'Top Up',jml:200000}],400000);
  const P2=KV.pindah(MZ.bangun(imp(r,[[a,'BCA 5142'],[g2,'GoPay']]))); cek('B10 dua kandidat top up → satu pasangan',P2.length===1&&P2[0].status==='lengkap');
  // v4.6: nominal beda TANPA kata kunci top up / tanpa menyebut akun lawan → tidak dipasangkan (dulu "kandidat tunggal")
  const a5=bca([{tgl:'2026-09-03',cb:'SHOPEE jakarta ID',jml:-201000}],799000);
  cek('B10 nominal beda tanpa petunjuk → bukan pindah',!KV.pindah(MZ.bangun(imp(r,[[a5,'BCA 5142'],[g,'GoPay']]))).length);
  // selisih di atas batas (200.000 vs 210.000 > maks(2.500, min(7.500, 2%)) = 4.000) → tidak dipasangkan
  const a3=bca([{tgl:'2026-09-03',cb:'TRSF',jml:-210000}],790000);
  cek('B10 selisih 10.000 → bukan biaya',!KV.pindah(MZ.bangun(imp(r,[[a3,'BCA 5142'],[g,'GoPay']]))).length);
  // pasangan persis tetap diutamakan: BCA 200.000 & 201.000, GoPay 200.000 → 200.000 berpasangan persis, 201.000 tidak
  const a4=bca([{tgl:'2026-09-03',cb:'TRSF A',jml:-200000},{tgl:'2026-09-03',cb:'TRSF B',jml:-201000}],599000);
  const P4=KV.pindah(MZ.bangun(imp(r,[[a4,'BCA 5142'],[g,'GoPay']]))); cek('B10 pasangan persis diutamakan',P4.length===1&&!P4[0].biaya&&P4[0].jml===20000000);
  // alur sementara: koran BCA dulu (dipilih Pindah → GoPay manual), GoPay dicatat sementara 201.000; koran GoPay datang → ditautkan, BCA memikul biaya
  let s1=imp(r,[[a,'BCA 5142']]), ds=MZ.bangun(s1); const qs=KVB.antrean(ds,{}),us=KVB.klasifikasi(ds,qs.L,[]);
  const ks={0:{jenis:'Pindah',angId:'P05',akunPindah:'GoPay',merch:''}}, Rs=KVB.rencana(ds,qs.L,ks,us,[],'t'), Ts=Rs.tambah.filter(t=>t.sheet==='Transaksi');
  cek('B10 sementara GoPay 200.000 (bersih, aturan top up) dibuat',Ts.length===2&&Ts.some(t=>t.values.Akun==='GoPay'&&!t.values['Konversi Item Id']&&t.values.Jumlah===200000));
  let s2=imp(MZ.terapkanLokal(s1,Rs),[[g,'GoPay']]), d2=MZ.bangun(s2); const q2=KVB.antrean(d2,{}),u2=KVB.klasifikasi(d2,q2.L,[]);
  cek('B10 koran GoPay: sementara ditautkan, membawa biaya',q2.L.length===1&&u2[0].jenis==='tautkan'&&u2[0].biaya===100000);
  const R2=KVB.rencana(d2,q2.L,{0:Object.assign({},u2[0])},u2,[],'t'), d3=MZ.bangun(MZ.terapkanLokal(s2,R2));
  const tB=d3.trx.find(t=>t.akun==='BCA 5142'), tG=d3.trx.find(t=>t.akun==='GoPay');
  cek('B10 setelah tautkan: BCA 201.000/biaya 1.000/bersih 200.000, GoPay 200.000 tertaut',tB.jml===20100000&&tB.biaya===100000&&tB.bersih===20000000&&tG.jml===20000000&&tG.bersih===20000000&&tG.kvId);
  const C3=KVB.cek(d3); cek('B10 setelah tautkan: cek pindah/nominal/sementara ok',['pindah','nominal','sementara','mutasi'].every(id=>C3.find(c=>c.id===id).ok));
}
