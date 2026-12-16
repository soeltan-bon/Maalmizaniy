const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const sc=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx={console,crypto:require('crypto').webcrypto,TextEncoder,TextDecoder,module:undefined};vm.createContext(ctx);
vm.runInContext(sc[0]+'\n'+sc[1]+'\nthis.MZ=MZ;this.IMPOR=IMPOR;this.KV=KV;this.KVB=KVB;this.IMPB=IMPB;this.KVC=KVC;',ctx);
const {MZ,IMPOR,KV,KVB,KVC,IMPB}=ctx; let ok=0,fail=0; const cek=(n,c)=>{if(c)ok++;else{fail++;console.log('GAGAL:',n);}};
const H=(n)=>MZ.SCHEMA[n];
const raw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>raw.values[n]=[H(n).slice()]);
const row=(n,o)=>H(n).map(h=>o[h]!=null?o[h]:'');
raw.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':1000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
raw.values.Akun.push(row('Akun',{Akun:'DBS KK 8058',Tipe:'Kartu Kredit','Saldo Awal':-200000,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
[['A01','Masuk','Pekerjaan','Gaji','Gaji',''],['A02','Keluar','Belanja','Harian','Belanja',''],['A03','Keluar','Rumah','Listrik','Listrik',''],['P01','Keluar','Pindah Akun','Pindah','Bank ke Bank',''],['P02','Masuk','Pindah Akun','Pindah','Bank ke Bank',''],['P03','Keluar','Pindah Akun','Pindah','Kartu Kredit',''],['P04','Masuk','Pindah Akun','Pindah','Kartu Kredit','']]
  .forEach(([id,pos,kat,sub,subj])=>raw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Rutin'})));
let D=MZ.bangun(raw);
const doc=(bulan,awal,akhir,rows,dari,sampai,kunci='5142',nama)=>({bulan,saldoAwal:awal,saldoAkhir:akhir,rows,dari,sampai,kunci,bank:'BCA',nama:nama||'bca'+bulan+'.pdf',format:'BCA Tabungan (PDF)'});
// 1. impor Sep BCA: 1.000.000 +500.000 -300.000 = 1.200.000 ; bayar kartu 150.000 tgl 20
let d9=doc('202609',1000000,1200000,[{tgl:'2026-09-05',cb:'GAJI',jml:500000},{tgl:'2026-09-20',cb:'TRSF KARTU 8058',jml:-150000},{tgl:'2026-09-25',cb:'BELANJA',jml:-150000}],'2026-09-01','2026-09-30');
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
let d9b=doc('202609',1000000,1200000,[{tgl:'2026-09-05',cb:'GAJI',jml:500000},{tgl:'2026-09-20',cb:'TRSF KARTU 8058',jml:-150000},{tgl:'2026-09-25',cb:'BELANJA A',jml:-100000},{tgl:'2026-09-26',cb:'BELANJA B',jml:-50000}],'2026-09-01','2026-09-30'); d9b.akun='BCA 5142';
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
cek('B pindah menunggu dari KV.pindah',U[xP.n].jenis==='Pindah'&&U[xP.n].akunPindah==='DBS KK 8058'&&U[xP.n].sementara&&U[xP.n].angId==='P03');
cek('B riwayat kosong → GAJI ditinjau',U[Q.L.find(x=>x.cb==='GAJI').n].tier==='ragu');
let Kp={}; Q.L.forEach(x=>{Kp[x.n]=x.cb==='GAJI'?{jenis:'Masuk',angId:'A01',merch:'Kantor'}:/BELANJA/.test(x.cb)?{jenis:'Keluar',angId:'A02',merch:'Toko'}:Object.assign({},U[x.n]);});
// pecah BELANJA A ke 2 subjek
const xA=Q.L.find(x=>x.cb==='BELANJA A'); Kp[xA.n]={jenis:'pecah',bagian:[{angId:'A02',jml:6000000},{angId:'A03',jml:4000000}],merch:'Toko'};
let RB=KVB.rencana(D4,Q.L,Kp,U,[{kata:'belanja',angId:'A02',pos:'Keluar',merch:'Toko'}],'t');
const trxT=RB.tambah.filter(t=>t.sheet==='Transaksi');
cek('B rencana: 5 baris koran-transaksi (1 pecah jadi 2) + 1 sisi lawan sementara',trxT.length===6&&trxT.filter(t=>!t.values['Konversi Item Id']).length===1);
const sem0=trxT.find(t=>!t.values['Konversi Item Id']), pk=trxT.find(t=>t.values['Konversi Item Id']===xP.kvId);
cek('B sementara: akun kartu, Masuk, Id Pindah sama, subjek kartu masuk',sem0.values.Akun==='DBS KK 8058'&&sem0.values.Pos==='Masuk'&&sem0.values['Id Pindah']===pk.values['Id Pindah']&&sem0.values['Anggaran Id']==='P04'&&sem0.values['Bulan Rekon']==='202609');
cek('B aturan merchant baru',RB.tambah.some(t=>t.sheet==='Merchant'&&/belanja/.test(t.values['Kata Kunci'])));
raw4=MZ.terapkanLokal(raw4,RB); D4=MZ.bangun(raw4);
cek('B status Sep 4/4',KVB.status(D4)['KV-BCA5142-202609'].belum===0&&KVB.status(D4)['KV-BCA5142-202609'].sudah===4);
let C=KVB.cek(D4); const cB=(id)=>C.find(c=>c.id===id);
cek('B cek nominal/pindah/subjek/mutasi Sep ok',cB('nominal').ok&&cB('pindah').ok&&cB('subjek').ok&&cB('lama').ok&&cB('mutasi').ok);
cek('B cek lengkap belum (Okt belum)',!cB('lengkap').ok&&cB('lengkap').n===2);
// B2. timpa Sep dengan transaksi: BELANJA B nominal 50.000→ tetap; GAJI pindah tgl 05→06; BELANJA A hilang (diganti C)
let rowsT=[{tgl:'2026-09-06',cb:'GAJI',sen:50000000},{tgl:'2026-09-10',cb:'BIAYA ADM',sen:-100000},{tgl:'2026-09-20',cb:'TRSF KARTU 8058',sen:-15000000},{tgl:'2026-09-27',cb:'BELANJA C',sen:-9900000},{tgl:'2026-09-26',cb:'BELANJA B',sen:-5000000}];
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
let kk=doc('202609',-200000,-50000,[{tgl:'2026-09-24',cb:'PEMBAYARAN - TERIMA KASIH',jml:150000}],'2026-09-01','2026-09-30','8058','kk.pdf'); kk.bank='DBS';
let okk=IMPOR.dokumen(D5,kk,'DBS KK 8058',null,{}); cek('KK lolos',okk.status==='ok');
let P0=KV.pindah(D5); cek('sebelum koran KK: 1 menunggu DBS KK',P0.length===1&&P0[0].status==='menunggu'&&P0[0].ke==='DBS KK 8058');
let D6=MZ.bangun(MZ.terapkanLokal(raw5,IMPOR.rencana(D5,[okk],[],{},[],'t3'))); let P1=KV.pindah(D6);
cek('setelah koran KK: 1 baris lengkap BCA→KK',P1.length===1&&P1[0].status==='lengkap'&&P1[0].dari==='BCA 5142'&&P1[0].ke==='DBS KK 8058');
// B4. koran kartu datang: sisi sementara ditautkan (bukan transaksi baru), Bulan Rekon & tanggal ikut koran
let QK=KVB.antrean(D6,{akun:['DBS KK 8058']}),UK=KVB.klasifikasi(D6,QK.L,[]);
cek('B kartu: sementara ditautkan',QK.L.length===1&&UK[0].jenis==='tautkan');
let KK2={0:Object.assign({},UK[0])}; let RK=KVB.rencana(D6,QK.L,KK2,UK,[],'t');
cek('B kartu: hanya ubah (Konversi Item Id, Tanggal 24, Bulan Rekon), tanpa tambah',!RK.tambah.length&&RK.ubah.some(u=>u.kolom==='Konversi Item Id')&&RK.ubah.some(u=>u.kolom==='Tanggal'&&u.baru==='2026-09-24'));
let D7=MZ.bangun(MZ.terapkanLokal(MZ.terapkanLokal(raw5,IMPOR.rencana(D5,[okk],[],{},[],'t3')),RK)); let C7=KVB.cek(D7);
cek('B setelah kartu: cek pindah & sementara ok',C7.find(c=>c.id==='pindah').ok&&C7.find(c=>c.id==='sementara').ok&&C7.find(c=>c.id==='nominal').ok);
// B5. hapus impor kartu (dokumen terakhir) ikut menghapus transaksi yang tertaut ke korannya
let HK=KV.rencanaHapus(D7,'KV-DBSKK8058-202609'); cek('B hapus impor kartu: 1 transaksi ikut dihapus',!HK.alasan.length&&HK.nTrx===1);
// B6. cek menangkap jumlah salah
let rawX=MZ.terapkanLokal(raw5,{ubah:[{sheet:'Transaksi',row:2,kolom:'Jumlah',baru:1}],tambah:[],hapusBaris:[]});
cek('B cek menangkap jumlah salah',!KVB.cek(MZ.bangun(rawX)).find(c=>c.id==='nominal').ok);
// 8. saldo dari koran
let sal=MZ.saldo(D6,['202609','202610']); console.log('saldo shape',JSON.stringify(sal).slice(0,300));
let B=KV.baris(D6,'KV-BCA5142-202609'); cek('saldo berjalan akhir = saldo akhir',B.rows[B.rows.length-1].saldo===120000000);
let ks=KV.kisi(D6); cek('kisi 2 akun',ks.akun.length===2&&ks.sel['DBS KK 8058']['202610'].status==='kosong');
// B7. pasangan pindah dalam satu antrean (dua koran bank): satu Id Pindah, tanpa sisi sementara
{ const r=JSON.parse(JSON.stringify(raw)); r.values.Akun.push(row('Akun',{Akun:'BCA 8260',Tipe:'Bank','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:3}));
  let d=MZ.bangun(r); const a=doc('202609',1000000,900000,[{tgl:'2026-09-03',cb:'TRSF KE 8260',jml:-100000}],'2026-09-01','2026-09-30','5142','a.pdf'), b=doc('202609',0,100000,[{tgl:'2026-09-03',cb:'TRSF DARI',jml:100000}],'2026-09-01','2026-09-30','8260','b.pdf');
  const oa=IMPOR.dokumen(d,a,'BCA 5142',null,{}),ob=IMPOR.dokumen(d,b,'BCA 8260',null,{}); d=MZ.bangun(MZ.terapkanLokal(r,IMPOR.rencana(d,[oa,ob],[],{},[],'t')));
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
  cek('C1 Gojek: GoPay saldo diabaikan, 2 pesanan kartu',S0.rows.length===7&&S0.abaikan.ewallet===1);
  let M=KVC.cocok(d,S0.rows,{}); const st=(k)=>M.find(o=>o.r.k.startsWith(k)), sP=(tgl)=>M.find(o=>o.r.sumber==='Shopee'&&o.r.tgl===tgl);
  cek('C1 Shopee [*5142] cocok ke transaksi koran',sP('2026-09-03').st==='cocok'&&sP('2026-09-03').t.akun==='BCA 5142');
  cek('C1 ShopeePay diabaikan, "Bank BCA" perlu peta, DBS tanpa koran tidak ketemu',sP('2026-09-05').st==='abaikan'&&sP('2026-09-06').st==='peta'&&sP('2026-09-21').st==='tak'&&/belum diimpor/.test(sP('2026-09-21').why));
  cek('C1 baris koran belum bertransaksi ditandai',sP('2026-09-19').st==='belum-trx');
  cek('C1 Gojek kartu cocok lewat catatan GOPAY/GOJEK',st('GJ|F-1').st==='cocok'&&st('GJ|RB-2').st==='cocok'&&st('GJ|F-1').k.tgl==='2026-09-10');
  M=KVC.cocok(d,S0.rows,{'Bank BCA':'BCA 5142'}); cek('C1 peta "Bank BCA" → cocok',sP('2026-09-06').st==='cocok');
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
  ['BCA 5142','BCA 8260'].forEach((n,i)=>rw.values.Akun.push(row('Akun',{Akun:n,Tipe:'Bank','Saldo Awal':1000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:i+1})));
  rw.values.Akun.push(row('Akun',{Akun:'SHP 1770',Tipe:'E-Wallet','Saldo Awal':0,Urutan:3}));
  [['A02','Keluar','Belanja','Harian','Belanja'],['P01','Keluar','Pindah Akun','Pindah','Bank ke Bank'],['P02','Masuk','Pindah Akun','Pindah','Bank ke Bank']].forEach(([id,pos,kat,sub,subj])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Rutin'})));
  let d=MZ.bangun(rw);
  const x1=doc('202609',1000000,500000,[{tgl:'2026-09-07',cb:'TRSF DB 8260',jml:-500000}],'2026-09-01','2026-09-30'), x2=doc('202609',1000000,1500000,[{tgl:'2026-09-07',cb:'TRSF CR',jml:500000}],'2026-09-01','2026-09-30','8260','b.pdf');
  const o1=IMPOR.dokumen(d,x1,'BCA 5142',null,{}),o2=IMPOR.dokumen(d,x2,'BCA 8260',null,{}); let r=MZ.terapkanLokal(rw,IMPOR.rencana(d,[o1,o2],[],{},[],'t')); d=MZ.bangun(r);
  cek('S1 sebelum disimpan: berpasangan',KV.pindah(d).length===1);
  const q=KVB.antrean(d,{akun:['BCA 5142']}); r=MZ.terapkanLokal(r,KVB.rencana(d,q.L,{0:{jenis:'Keluar',angId:'A02',merch:''}},{},[],'t')); d=MZ.bangun(r);
  cek('S1 disimpan sebagai belanja → tidak dipasangkan lagi',!KV.pindah(d).length);
}
// v4.7: timpa berbiaya · catatan ikut saat transaksi diganti · pelengkap: pesanan kembar, hitungan diabaikan, unggah ulang
{
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  [['BCA 5142','Bank',1000000],['GPY 1770','Tampungan',0],['DBS KK 8058','Kartu Kredit',0]].forEach(([a,t,s],i)=>rw.values.Akun.push(row('Akun',{Akun:a,Tipe:t,'Saldo Awal':s,'Tanggal Saldo Awal':'2026-09-01',Urutan:i+1})));
  [['A1','Keluar','Belanja','Harian','Belanja harian'],['A2','Keluar','Belanja','Anak','Mainan'],['P1','Keluar','Pindah Akun','Pindah','E-wallet'],['P2','Masuk','Pindah Akun','Pindah','E-wallet']].forEach(([id,pos,kat,sub,subj])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:'Biasa'})));
  rw.values.Merchant.push(row('Merchant',{'Merchant Id':'M1','Anggaran Id':'A1',Merchant:'Toko Rekaan','Kata Kunci':'toko rekaan'}));
  const impor=(r,akun,awal,rows,timpa)=>{const D0=MZ.bangun(r),f=doc('202609',awal,awal+rows.reduce((s,x)=>s+x.jml,0),rows,'2026-09-01','2026-09-30',akun.slice(-4),akun+(timpa?'b':'')+'.pdf'),o=IMPOR.dokumen(D0,f,akun,null,timpa?{timpa:1}:{});if(o.masalah.length)throw Error(o.masalah.join());return{o,D:D0,R:IMPOR.rencana(D0,[o],[],{},[],'t')};};
  const simpan=(r,K)=>{const d=MZ.bangun(r),L=KVB.antrean(d).L,U=KVB.klasifikasi(d,L,[]),k={};L.forEach(x=>k[x.n]=K?K(x):Object.assign({},U[x.n]));return MZ.terapkanLokal(r,KVB.rencana(d,L,k,U,[],'t'));};
  // timpa
  let r=simpan(MZ.terapkanLokal(rw,impor(rw,'BCA 5142',1000000,[{tgl:'2026-09-05',cb:'GOPAY TOP UP 08120000001',jml:-201000}]).R));
  const b=impor(r,'BCA 5142',1000000,[{tgl:'2026-09-05',cb:'GOPAY TOP UP 08120000001',jml:-301000}],1),T=KVB.rencanaTimpa(b.D,b.o.id,b.o.rows); b.R.ubah.push(...T.R.ubah); b.R.hapusBaris.push(...T.R.hapusBaris);
  let d=MZ.bangun(MZ.terapkanLokal(r,b.R)); cek('V1 timpa nominal top up GoPay: sisi sementara = koran − biaya',d.trx.find(t=>t.akun==='GPY 1770').jml===30000000&&KVB.cek(d).find(c=>c.id==='pindah').ok);
  // catatan ikut
  r=simpan(MZ.terapkanLokal(rw,impor(rw,'DBS KK 8058',0,[{tgl:'2026-09-05',cb:'SHOPEE ID',jml:-50000},{tgl:'2026-09-05',cb:'SHOPEE ID',jml:-50000}]).R),()=>({jenis:'Keluar',angId:'A1',merch:'Shopee'})); d=MZ.bangun(r);
  const t0=d.trx[0],Rk={ubah:[{sheet:'Transaksi',row:t0._r,kolom:'Keterangan',lama:'',baru:'Buku gambar'},{sheet:'Transaksi',row:t0._r,kolom:'Bukti',lama:'',baru:'https://contoh.invalid/b'}],tambah:[],hapusBaris:[]}; const dk=MZ.bangun(MZ.terapkanLokal(r,Rk)),k0=dk.konvBy[t0.kvId];
  const xl={n:0,kvId:k0.id,doc:k0.doc,akun:k0.akun,rekon:k0.rekon,tgl:k0.tgl,cb:k0.cb,sen:-k0.debet,jml:k0.debet,pos:'Keluar',ket:''};
  const RP=KVB.bawaCatatan(dk,KVB.rencana(dk,[xl],{0:{jenis:'pecah',pos:'Keluar',merch:'',bagian:[{angId:'A1',jml:2000000},{angId:'A2',jml:3000000}]}},{},[],'t'),[k0.id]).tambah.map(t=>t.values);
  cek('V2 pecah: Keterangan ikut ke tiap pecahan, Bukti ke yang pertama',RP.length===2&&RP[0].Keterangan==='Buku gambar (pecahan 1/2)'&&RP[1].Keterangan==='Buku gambar (pecahan 2/2)'&&/contoh/.test(RP[0].Bukti)&&!RP[1].Bukti);
  // pelengkap
  const csv={rows:[0,1].map(()=>({tgl:'2026-09-05',jml:-50000,cb:'Buku gambar x1',isi:{merch:'Toko Rekaan',bayar:'Kartu Kredit [*8058]'}}))}; let s={}; KVC.tambah(s,KVC.dariTabel(csv,'a'),'a');
  cek('V3 dua pesanan persis sama dalam satu file: keduanya masuk',s.rows.length===2&&new Set(s.rows.map(x=>x.id)).size===2); cek('V3 file yang sama diunggah lagi: tidak dobel',KVC.tambah(s,KVC.dariTabel(csv,'a'),'a')===0);
  const gj={rows:[{tgl:'2026-09-06',jml:-9000,metode:'gopay',layanan:'GoRide',dari:'A',tujuan:'B',ref:'1'}]},g={}; KVC.tambah(g,KVC.dariGojek(gj),'g'); KVC.tambah(g,KVC.dariGojek(gj),'g'); cek('V3 hitungan e-wallet diabaikan tidak berlipat',g.abaikan.ewallet===1);
  let M=KVC.cocok(d,s.rows,{}); cek('V4 usulan awal dari merchant',M.every(o=>o.st==='cocok'&&KVC.usul(d,o)==='A1'));
  const pil={}; M.forEach(o=>pil[o.r.id]='A2'); d=MZ.bangun(MZ.terapkanLokal(r,KVC.rencana(d,M,pil,{}).R)); M=KVC.cocok(d,s.rows,{}); const p2={}; M.forEach(o=>p2[o.r.id]=KVC.usul(d,o));
  cek('V4 unggah ulang: subjek pilihan pengguna tidak ditimpa, semua sudah lengkap',d.trx.every(t=>t.angId==='A2')&&KVC.hitung(d,M,p2,{}).lengkap===2&&!KVC.rencana(d,M,p2,{}).n);
}
console.log('lulus',ok,'gagal',fail);
