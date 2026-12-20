const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const sc=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx={console,crypto:require('crypto').webcrypto,TextEncoder,TextDecoder,module:undefined};vm.createContext(ctx);
vm.runInContext(sc[0]+'\n'+sc[1]+'\nthis.MZ=MZ;this.IMPOR=IMPOR;this.KV=KV;this.KVB=KVB;this.IMPB=IMPB;this.KVC=KVC;this.KVT=KVT;this.KVA=KVA;this.KVP=KVP;this.KVS=KVS;this.KVO=KVO;this.KVL=KVL;this.KVX=KVX;this.KVH=KVH;this.JALUR=JALUR;this.ATURAN=ATURAN;',ctx);
const {MZ,IMPOR,KV,KVB,KVC,KVT,KVA,KVP,KVS,KVO,IMPB,KVL,KVX,KVH,JALUR,ATURAN}=ctx; let ok=0,fail=0; const cek=(n,c,x)=>{if(c)ok++;else{fail++;console.log('GAGAL:',n,x||'');}};
const H=(n)=>MZ.SCHEMA[n];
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
let sal=MZ.saldo(D6,['202609','202610']); console.log('saldo shape',JSON.stringify(sal).slice(0,300));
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
// T. menu Transaksi (kvt.js)
{
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  [['BCA 5142','Bank',5000000],['BCA 6601','Bank',1000000],['DBS KK 7702','Kartu Kredit',0],['GPY 1770','Tampungan',0],['Tunai','Tunai',500000]].forEach(([a,t,s],i)=>rw.values.Akun.push(row('Akun',{Akun:a,Tipe:t,'Saldo Awal':s,'Tanggal Saldo Awal':'2026-09-01',Urutan:i+1})));
  [['A1','Keluar','Belanja','Harian','Belanja harian',''],['A2','Keluar','Belanja','Anak','Mainan','Anak 1'],['A3','Masuk','Pekerjaan','Gaji','Gaji',''],['A4','Keluar','Belanja','Resto','Kopi',''],
   ['P1','Keluar','Pindah Akun','Pindah','Bank ke Bank',''],['P2','Masuk','Pindah Akun','Pindah','Bank ke Bank',''],['P3','Keluar','Pindah Akun','Pindah','Kartu Kredit',''],['P4','Masuk','Pindah Akun','Pindah','Kartu Kredit',''],['P5','Keluar','Pindah Akun','Pindah','E-Wallet',''],['P6','Masuk','Pindah Akun','Pindah','E-Wallet','']]
    .forEach(([id,pos,kat,sub,subj,obj])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Objek:obj,Kelompok:'Biasa'})));
  rw.values.Merchant.push(row('Merchant',{'Merchant Id':'M1','Anggaran Id':'A1',Merchant:'Toko Rekaan','Kata Kunci':'toko rekaan'}));
  const impor=(r,akun,ym,awal,rows)=>{const D0=MZ.bangun(r),y=ym.slice(0,4)+'-'+ym.slice(4),o=IMPOR.dokumen(D0,doc(ym,awal,awal+rows.reduce((s,x)=>s+x[2],0),rows.map(x=>({tgl:y+'-'+x[0],cb:x[1],jml:x[2]})),y+'-01',y+'-30',akun.slice(-4),akun+ym+'.pdf'),akun,null,{});if(o.masalah.length)throw Error(o.masalah.join());return MZ.terapkanLokal(r,IMPOR.rencana(D0,[o],[],{},[],'t'));};
  const proses=(r,K)=>{const d=MZ.bangun(r),L=KVB.antrean(d).L,U=KVB.klasifikasi(d,L,[]),k={};L.forEach(x=>k[x.n]=(K&&K(x))||Object.assign({},U[x.n]));return MZ.terapkanLokal(r,KVB.rencana(d,L,k,U,[],'t'));};
  const jalan=(r,R)=>MZ.terapkanLokal(r,R), gagal=(f)=>{try{f();return '';}catch(e){return e.message;}}, C=(d,id)=>KVB.cek(d).find(c=>c.id===id), semuaOk=(d)=>KVB.cek(d).filter(c=>!c.ok).map(c=>c.id).join();
  let r=impor(rw,'BCA 5142','202609',5000000,[['02','GAJI REKAAN',8000000],['05','TOKO REKAAN',-100000],['07','SHOPEE ID',-310000],['15','TRSF KE ORANG',-500000]]);
  r=impor(r,'BCA 6601','202609',1000000,[['15','SETORAN',500000]]);
  r=proses(r,x=>/GAJI/.test(x.cb)?{jenis:'Masuk',angId:'A3',merch:''}:{jenis:x.pos,angId:x.pos==='Masuk'?'A3':'A1',merch:/SHOPEE/.test(x.cb)?'Shopee':''}); let d=MZ.bangun(r);
  const T=(cb,a)=>d.trx.find(t=>t.cb===cb&&(!a||t.akun===a)), F=(o)=>Object.assign(KVT.F0(),o), N=(t,o)=>Object.assign({v:t.pindah?'P:'+t.akunPindah:'A:'+t.angId,merch:t.merch,ket:t.ket,pinj:t.idPinjaman,tgl:t.tgl,akun:t.akun,jml:t.jml,biaya:t.biaya},o);
  cek('T1 status koran & tercatat',KVT.status(d,T('TOKO REKAAN'))==='koran');
  // catat manual: tunai (final), bank sebelum koran (sementara), bank di periode koran (tidak di koran)
  const cat=(o)=>KVT.rencanaCatat(d,Object.assign({pos:'Keluar',tgl:'2026-10-03',akun:'Tunai',jml:2800000,angId:'A4'},o));
  r=jalan(r,cat({merch:'toko rekaan'}).R); d=MZ.bangun(r); r=jalan(r,cat({akun:'BCA 5142',tgl:'2026-10-04',jml:7500000,ket:'catatan saya'}).R); d=MZ.bangun(r); r=jalan(r,cat({akun:'BCA 5142',tgl:'2026-09-20',jml:111100}).R); d=MZ.bangun(r);
  const man=d.trx.filter(t=>!t.kvId); cek('T2 catat manual: tercatat / sementara / tidak di koran',man.map(t=>KVT.status(d,t)).join()==='tercatat,sementara,takada');
  cek('T2 ejaan & Id merchant disamakan',man[0].merch==='Toko Rekaan'&&man[0].merchId==='M1'); cek('T2 catatan manual bukan "transaksi lama" (tidak ditawarkan dihapus)',C(d,'lama').ok&&!KVB.rencanaHapusLama(d).n);
  cek('T2 peringatan bila koran sudah mencakup',KVT.sudahAda(d,{pos:'Keluar',akun:'BCA 5142',tgl:'2026-09-06',jml:10000000}).L.length===1&&!KVT.sudahAda(d,{pos:'Keluar',akun:'BCA 5142',tgl:'2026-10-06',jml:1}));
  r=jalan(r,KVT.rencanaHapus(d,[man[2]]).R); d=MZ.bangun(r); cek('T2 hapus manual; baris koran menolak',d.trx.filter(t=>!t.kvId).length===2&&KVT.rencanaHapus(d,[T('TOKO REKAAN')]).lewat.koran===1);
  // pindah manual bank → GoPay berbiaya, lalu koran datang: ditautkan, tidak dobel
  r=jalan(r,cat({pos:'Pindah',akun:'BCA 5142',akunPindah:'GPY 1770',tgl:'2026-10-05',jml:20100000,biaya:100000}).R); d=MZ.bangun(r);
  const pm=d.trx.filter(t=>t.idPindah); cek('T3 pindah manual 2 baris: keluar 201.000 biaya 1.000, masuk 200.000',pm.length===2&&pm[0].jml===20100000&&pm[0].bersih===20000000&&pm[1].jml===20000000&&pm[1].akun==='GPY 1770');
  cek('T3 pindah tampil 1 baris',KVT.daftar(d).filter(o=>o.jenis==='Pindah').length===1);
  let r2=impor(r,'BCA 5142','202610',12090000,[['04','BAYAR SESUATU',-75000],['05','GOPAY TOP UP 08120000001',-201000]]); let d2=MZ.bangun(r2); const q=KVB.antrean(d2).L,u=KVB.klasifikasi(d2,q,[]);
  cek('T3 koran datang: catatan manual ditautkan (bukan transaksi baru)',q.length===2&&q.every(x=>u[x.n].jenis==='tautkan'));
  r2=proses(r2); d2=MZ.bangun(r2); cek('T3 setelah simpan: tidak dobel, keterangan tetap, cek lolos',d2.trx.length===d.trx.length&&d2.trx.find(t=>t.cb==='BAYAR SESUATU').ket==='catatan saya'&&!semuaOk(d2));
  cek('T3 saldo BCA 5142 = koran',MZ.saldo(d2,['202610'])['BCA 5142'].per['202610']===1181400000);
  // ubah kategori → pindah dengan sisi koran yang sudah ada
  let U=KVT.rencanaUbah(d,T('TRSF KE ORANG'),N(T('TRSF KE ORANG'),{v:'P:BCA 6601'})); let r3=jalan(r,U.R); const pv4=KVS.pratinjau(r,U.R,U.tandai,{susun:1});let d3=MZ.bangun(r3); const pk=d3.trx.find(t=>t.cb==='TRSF KE ORANG'),pm2=d3.trx.find(t=>t.cb==='SETORAN');
  cek('T4 jadi pindah: dipasangkan ke baris koran akun lawan, tanpa baris baru (pilihan pengguna = konfirmasi); pratinjau menyebut pasangannya',!U.R.tambah.length&&pk.pindah&&pm2.pindah&&pk.idPindah===pm2.idPindah&&pm2.angId==='P2'&&U.info.length===1&&C(d3,'pindah').ok&&!U.tandai,JSON.stringify(pv4));
  { const U2=KVT.rencanaUbah(d,T('TOKO REKAAN'),N(T('TOKO REKAAN'),{v:'P:BCA 6601'})), r5=jalan(r,U2.R), d5=MZ.bangun(r5), tk=d5.trx.find(t=>t.cb==='TOKO REKAAN'), pv=KVS.pratinjau(r,U2.R,U2.tandai,{susun:1});
    cek('T4b jadi pindah ke akun berkoran tanpa baris cocok: hanya keputusan (tanpa catatan sementara, tanpa Id Pindah), Susun yang menyambungkan; pratinjau memberi tahu',!U2.R.tambah.length&&U2.tandai.length===1&&tk.pindah&&tk.akunPindah==='BCA 6601'&&!tk.idPindah&&d5.trx.length===d.trx.length&&pv.length===1&&/belum ketemu|menunggu/.test(pv[0]),JSON.stringify(pv)); }
  // ke akun lain tanpa baris: sisi lawan dibuat; batal → dihapus lagi
  U=KVT.rencanaUbah(d,T('SHOPEE ID'),N(T('SHOPEE ID'),{v:'P:DBS KK 7702'})); r3=jalan(r,U.R); d3=MZ.bangun(r3); const sp=d3.trx.find(t=>t.cb==='SHOPEE ID'&&t.kvId);
  cek('T4 jadi pindah tanpa pasangan: sisi lawan dicatat',U.R.tambah.length===1&&C(d3,'pindah').ok&&sp.angId==='P3'); const bt=KVT.rencanaUbah(d3,sp,N(sp,{v:'A:A2'})); d3=MZ.bangun(jalan(r3,bt.R));
  cek('T4 batal pindah: sisi lawan manual dihapus, jumlah tetap',d3.trx.length===d.trx.length&&d3.trx.find(t=>t.cb==='SHOPEE ID').angId==='A2'&&!d3.trx.find(t=>t.cb==='SHOPEE ID').idPindah&&!semuaOk(d3).includes('nominal'));
  // baris koran: nominal/tanggal tidak ikut berubah walau dikirim
  d3=MZ.bangun(jalan(r,KVT.rencanaUbah(d,T('TOKO REKAAN'),N(T('TOKO REKAAN'),{tgl:'2026-09-09',jml:1,akun:'Tunai',ket:'x'})).R)); const tk=d3.trx.find(t=>t.cb==='TOKO REKAAN'); cek('T5 baris koran: tanggal, akun, nominal terkunci',tk.tgl==='2026-09-05'&&tk.jml===10000000&&tk.akun==='BCA 5142'&&tk.ket==='x');
  // pecah → ubah pecahan → gabung
  r3=jalan(r,KVT.rencanaUbah(d,T('SHOPEE ID'),N(T('SHOPEE ID'),{ket:'Belanja',bagian:[{angId:'A1',jml:20000000},{angId:'A2',jml:11000000}]})).R); d3=MZ.bangun(r3); const o3=KVT.daftar(d3).find(o=>o.parts);
  cek('T6 pecah: 2 baris, tampil 1, cek nominal lolos',o3.parts.length===2&&o3.jml===31000000&&C(d3,'nominal').ok&&o3.parts[1].ket==='Belanja (pecahan 2/2)'&&o3.parts[1].kvId===o3.t.kvId);
  let r4=jalan(r3,KVT.rencanaPecah(d3,o3.t,[{angId:'A1',jml:10000000},{angId:'A2',jml:11000000},{angId:'A4',jml:10000000}]).R),d4=MZ.bangun(r4); cek('T6 ubah pecahan 2 → 3',KVT.daftar(d4).find(o=>o.parts).parts.length===3&&C(d4,'nominal').ok);
  d4=MZ.bangun(jalan(r4,KVT.rencanaPecah(d4,KVT.daftar(d4).find(o=>o.parts).t,[{angId:'A1',jml:31000000}]).R)); cek('T6 gabung lagi jadi 1, Id tetap',!KVT.daftar(d4).some(o=>o.parts)&&d4.trx.find(t=>t.cb==='SHOPEE ID').id===T('SHOPEE ID').id&&d4.trx.find(t=>t.cb==='SHOPEE ID').ket==='Belanja'&&d4.trx.length===d.trx.length);
  cek('T6 total pecahan harus pas',/Total pecahan/.test(gagal(()=>KVT.rencanaPecah(d,T('SHOPEE ID'),[{angId:'A1',jml:1},{angId:'A2',jml:2}]))));
  // kunci
  const rk=proses(r),dk=MZ.bangun(rk),LK=KV.rencanaKunci(dk,'KV-BCA5142-202609',true,'t'); const dl=MZ.bangun(jalan(rk,LK.R)),tl=dl.trx.find(t=>t.cb==='TOKO REKAAN');
  cek('T7 bulan dikunci menolak ubah, massal, catat',!LK.alasan.length&&/dikunci/.test(gagal(()=>KVT.rencanaUbah(dl,tl,N(tl,{ket:'z'}))))&&KVT.rencanaMassal(dl,[tl],'ket',{teks:'z'}).lewat.kunci===1&&/dikunci/.test(gagal(()=>KVT.rencanaCatat(dl,{pos:'Keluar',tgl:'2026-09-21',akun:'BCA 5142',jml:100,angId:'A1'}))));
  // massal
  const L=[T('TOKO REKAAN'),T('SHOPEE ID'),T('GAJI REKAAN')]; let M=KVT.rencanaMassal(d,L,'subjek',{angId:'A2',obj:'Anak 9'}); d3=MZ.bangun(jalan(r,M.R));
  cek('T8 massal subjek + objek baru: baris Anggaran dibuat, arah lain dilewati',M.n===2&&M.lewat.arah===1&&M.R.tambah.length===1&&d3.trx.filter(t=>t.obj==='Anak 9').length===2&&d3.ang.some(a=>a.obj==='Anak 9'&&a.subj==='Mainan')); d=MZ.bangun(r);
  M=KVT.rencanaMassal(d,[T('TOKO REKAAN'),T('SHOPEE ID'),T('GAJI REKAAN')].concat(d.trx.filter(t=>t.idPindah)),'ket',{teks:'a',tambah:true}); cek('T8 massal keterangan ditambahkan; pindah 2 baris dihitung 1',M.n===4&&M.R.ubah.length===5);
  // saring
  const S1=(o)=>KVT.saring(d,F(Object.assign({yms:['202609','202610']},o)));
  cek('T9 cari nominal ">200rb", "28rb", rentang',S1({q:'>5jt'}).length===1&&S1({q:'28rb'}).length===1&&S1({q:'100rb-350rb'}).length===3); cek('T9 cari 4 digit akun',S1({q:'6601'}).length===1&&S1({q:'bca 6601'}).length===1);
  cek('T9 saring akun lawan pindah, status, kategori',S1({akun:['GPY 1770']}).length===1&&S1({status:['tercatat']}).length===1&&S1({kat:['Belanja'],jenis:'Keluar'}).length===5&&S1({status:['sementara']}).length===2);
  cek('T9 bulan & urut',KVT.saring(d,F({yms:['202610']})).length===3&&S1({urut:'jml+'})[0].jml===2800000&&S1({})[0].tgl==='2026-10-05'&&S1({urut:'tgl+'})[0].tgl==='2026-09-02');
  const A0=KVT.arus(d,S1({})); cek('T9 ringkasan: pindah tidak dihitung keluar',A0.pindah===20100000&&A0.masuk===850000000&&A0.keluar===10000000+31000000+50000000+2800000+7500000);
  // ketik cepat
  const K=(s)=>KVT.cepat(d,s,'Tunai'); let k=K('kopi 28rb gopay kemarin'); cek('T10 "kopi 28rb gopay kemarin"',k.jml===2800000&&k.akun==='GPY 1770'&&k.angId==='A4'&&k.tgl<MZ.hariIni()&&k.pos==='Keluar');
  k=K('tf 5142 ke 6601 1,5jt tgl 5/12/26'); cek('T10 pindah, nomor akun bukan jumlah',k.pos==='Pindah'&&k.akun==='BCA 5142'&&k.akunPindah==='BCA 6601'&&k.jml===150000000&&k.tgl==='2026-12-05'); k=K('gaji 8jt 5142'); cek('T10 gaji = masuk',k.pos==='Masuk'&&k.angId==='A3'&&k.akun==='BCA 5142'); k=K('parkir 5.000'); cek('T10 tanpa tebakan: keterangan terisi, akun bawaan',k.jml===500000&&!k.angId&&k.ket==='Parkir'&&k.akun==='Tunai');
}
// U. 17 Des: subjek belanja online tidak menular; usulan subjek dari nama barang
{
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  rw.values.Akun.push(row('Akun',{Akun:'DBS KK 7702',Tipe:'Kartu Kredit','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
  [['A1','Transportasi','Transport','Transport harian',''],['A2','Rumah','Perlengkapan','Perlengkapan rumah',''],['A3','Pribadi','Perawatan','Perawatan diri',''],['A4','Pribadi','Pakaian','Baju','Anak 1'],['A5','Pribadi','Pakaian','Baju','']].forEach(([i,k,s,j,o])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':i,Pos:'Keluar',Kategori:k,Subkategori:s,Subjek:j,Objek:o,Kelompok:'Biasa'})));
  const im=(r,ym,awal,rows)=>{const d=MZ.bangun(r),y=ym.slice(0,4)+'-'+ym.slice(4),o=IMPOR.dokumen(d,doc(ym,awal,awal+rows.reduce((s,x)=>s+x[2],0),rows.map(x=>({tgl:y+'-'+x[0],cb:x[1],jml:x[2]})),y+'-01',y+'-30','7702','k'+ym+'.pdf'),'DBS KK 7702',null,{});if(o.masalah.length)throw Error(o.masalah.join());return MZ.terapkanLokal(r,IMPOR.rencana(d,[o],[],{},[],'t'));};
  let r=im(rw,'202609',0,[['04','SHOPEE JAKSEL ID',-106872],['05','SHOPEE JAKSEL ID',-50000],['06','BLUEBIRD REKAAN',-40000]]); let d=MZ.bangun(r),L=KVB.antrean(d).L,k={}; L.forEach(x=>k[x.n]={jenis:'Keluar',angId:'A1',merch:''}); r=MZ.terapkanLokal(r,KVB.rencana(d,L,k,{},[],'t'));
  r=im(r,'202610',-196872,[['22','SHOPEE.CO.ID *AP1260422JAKARTA BARATID',-188613],['23','BLUEBIRD REKAAN',-45000]]); d=MZ.bangun(r); L=KVB.antrean(d).L; let u=KVB.klasifikasi(d,L,[]);
  cek('U1 Shopee lama = Transport tidak menular ke Shopee baru (Belum dirinci)',u[0].tier==='dirinci'&&KVC.isDr(d,u[0].angId)&&u[0].angId!=='A1'); cek('U1 bukan lokapasar: riwayat tetap dipakai',u[1].angId==='A1'&&u[1].tier==='riwayat');
  const rm=JSON.parse(JSON.stringify(r)); rm.values.Merchant.push(row('Merchant',{'Merchant Id':'M1','Anggaran Id':'A2',Merchant:'Shopee','Kata Kunci':'keluar-shopee'})); const dm=MZ.bangun(rm); cek('U1 aturan kata kunci pengguna tetap berlaku',KVB.klasifikasi(dm,KVB.antrean(dm).L,[])[0].angId==='A2');
  const tb=(s)=>KVC.tebak(d,{merch:'Shopee',ket:s,barang:s}); cek('U2 kotak penyimpanan → perlengkapan rumah',tb('Kotak Box Storage / Wadah Simpan Barang Kecil')==='A2'); cek('U2 parfum → perawatan',tb('Paket Bundling 3 Pcs Fogg Perfume Body Spray')==='A3'); cek('U2 gamis → baju tanpa objek',tb('GAMIS / JUBAH PRIA THOBE')==='A5'); cek('U2 tidak dikenal → kosong',tb('Barang aneh')==='');
}
// A. menu Anggaran & Tagihan (kva.js)
{
  const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
  [['BCA 5142','Bank',50000000],['Tunai','Tunai',0]].forEach(([a,t,s],i)=>rw.values.Akun.push(row('Akun',{Akun:a,Tipe:t,'Saldo Awal':s,'Tanggal Saldo Awal':'2026-09-01',Urutan:i+1})));
  const ag=(id,pos,kat,sub,subj,obj,kel,b)=>rw.values.Anggaran.push(row('Anggaran',Object.assign({'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Objek:obj,Kelompok:kel},b||{}))), sm=(v)=>Object.fromEntries(MZ.MON.map(m=>[m,v]));
  ag('ANG001','Keluar','Pendidikan','Sekolah','SPP','Anak 1','Tagihan',sm(1000000)); ag('ANG002','Keluar','Pendidikan','Sekolah','Antar jemput','Anak 1','Tagihan',sm(500000)); ag('ANG003','Keluar','Rumah','Listrik','Listrik','','Tagihan',sm(600000)); ag('ANG004','Keluar','Belanja','Harian','Belanja harian','','Rutin',sm(300000)); ag('ANG005','Keluar','Rumah','Pajak','PBB','','Tahunan',{Sep:1200000}); ag('ANG006','Masuk','Pekerjaan','Gaji','Gaji','','Rutin'); ag('ANG007','Keluar','Belanja','Anak','Mainan','Anak 1','Biasa');
  ag('ANG010','Keluar','Belanja','','','','Pos',sm(2000000)); ag('ANG011','Keluar','Rumah','','','','Pos',sm(400000));
  [['PKT001','Sekolah Anak 1','ANG001',1000000,10],['PKT001','Sekolah Anak 1','ANG002',500000,'']].forEach(([i,n,a,j,h])=>rw.values.Tagihan.push(row('Tagihan',{'Id Paket':i,'Nama Paket':n,'Anggaran Id':a,Jumlah:j,Hari:h,Aktif:'Ya'})));
  let no=0; const tx=(tgl,ang,jml,akun,pos)=>rw.values.Transaksi.push(row('Transaksi',{Id:'T-'+(++no),Tanggal:tgl,'Bulan Rekon':tgl.slice(0,4)+tgl.slice(5,7),'Bulan Transaksi':tgl.slice(0,4)+tgl.slice(5,7),Akun:akun||'BCA 5142','Anggaran Id':ang,Pos:pos||'Keluar',Kategori:'lama',Subjek:'lama',Kelompok:'Rutin',Jumlah:jml,'Jumlah Bersih':jml}));
  tx('2026-09-08','ANG001',1000000); tx('2026-09-09','ANG002',460000); tx('2026-09-20','ANG003',600000); tx('2026-09-11','ANG004',1500000); tx('2026-09-12','ANG007',900000); tx('2026-09-02','ANG006',20000000,'','Masuk'); tx('2026-10-08','ANG001',960000); tx('2026-10-03','ANG004',100000,'Tunai');
  rw.values.Konversi.push(row('Konversi',{'Konversi Item Id':'KV-BCA5142-202609-001','Id Konversi':'KV-BCA5142-202609',Akun:'BCA 5142','Bulan Rekon':'202609',Tanggal:'2026-09-08',Debet:1000000}));
  rw.values.Dokumen.push(row('Dokumen',{'Id Dokumen':'KV-BCA5142-202609',Akun:'BCA 5142','Bulan Rekon':'202609','Tgl Mulai':'2026-09-01','Tgl Akhir':'2026-09-30'}));
  const B=(r)=>{const d=MZ.bangun(r);return [d,MZ.realisasi(d)];}, jalan=(r,R)=>MZ.terapkanLokal(r,R), gagal=(f)=>{try{f();return '';}catch(e){return e.message;}}; let [d,re]=B(rw);
  const st=(ym,kini,n)=>KVA.tagihan(d,re,ym,kini).find(o=>o.nama===n);
  cek('A1 ambang 95%: 460rb dari 500rb = kurang (dulu 90% = lunas)',st('202609','2026-10-20','Sekolah Anak 1').st==='sebagian'&&st('202609','2026-10-20','Sekolah Anak 1').K[1].st==='kurang');
  cek('A1 960rb dari 1jt = lunas',st('202610','2026-10-12','Sekolah Anak 1').K[0].st==='lunas');
  cek('A2 belum jatuh tempo',st('202610','2026-10-21','Listrik').st==='belum'); cek('A2 lewat, tapi koran pembayarnya belum ada → menunggu koran',st('202610','2026-10-28','Listrik').st==='tunggu'&&st('202610','2026-10-28','Listrik').K[0].tunda==='BCA 5142');
  { const r2=JSON.parse(JSON.stringify(rw)); r2.values.Dokumen.push(row('Dokumen',{'Id Dokumen':'KV-BCA5142-202610',Akun:'BCA 5142','Bulan Rekon':'202610','Tgl Mulai':'2026-10-01','Tgl Akhir':'2026-10-31'})); const [d2,e2]=B(r2); cek('A2 koran sudah ada & tidak dibayar → lewat',KVA.tagihan(d2,e2,'202610','2026-11-05').find(o=>o.nama==='Listrik').st==='lewat'); }
  const P=KVA.pos(d,re,['202609']),bl=P.K.find(k=>k.kat==='Belanja'),rm=P.K.find(k=>k.kat==='Rumah');
  cek('A3 pos: anggaran = bebas + tagihan; kelompok lama "Rutin" = biasa',bl.ang===200000000&&bl.re===240000000&&rm.ang===100000000&&P.lewat.map(k=>k.kat).join()==='Belanja'&&P.masuk===2000000000);
  cek('A3 tahunan disisihkan & terkumpul',KVA.tahunan(d,re,'202609')[0].sisih===10000000&&KVA.tahunan(d,re,'202609')[0].kumpul===90000000);
  const nilai=(x)=>x.bulan.map(v=>v==null?'-':v/100000).join();
  // ubah tanggal jatuh tempo saja tidak menimpa bulan lain
  { const r2=jalan(rw,KVA.rencanaSel(d,'ANG001',6,120000000,true)); let [d2]=B(r2); cek('A4 ubah sel Jul–Des',nilai(d2.angBy.ANG001)==='1000,1000,1000,1000,1000,1000,1200,1200,1200,1200,1200,1200'); const R=KVA.rencanaSubjek(d2,d2.angBy.ANG001,{jenis:'tagihan',v:100000000,bln:4,hari:12,paket:'PKT001'}); cek('A4 ganti jatuh tempo: hanya sel Hari',R.ubah.length===1&&R.ubah[0].kolom==='Hari'&&!R.hapusBaris.length); }
  let R=KVA.rencanaSubjek(d,d.angBy.ANG003,{jenis:'tagihan',v:65000000,bln:9,hari:null,paket:'+',paketNama:'Utilitas'}); let [d3]=B(jalan(rw,R)); cek('A5 jumlah mulai Okt + paket baru',nilai(d3.angBy.ANG003)==='600,600,600,600,600,600,600,600,600,650,650,650'&&d3.paket.length===2&&d3.paket[1].nama==='Utilitas');
  R=KVA.rencanaSubjek(d,d.angBy.ANG002,{jenis:'biasa',v:null,bln:8,paket:''}); [d3]=B(jalan(rw,R)); cek('A5 bukan tagihan lagi: keluar paket, angka kosong, salinan kelompok di transaksi ikut',d3.paket[0].komp.length===1&&nilai(d3.angBy.ANG002)==='-,-,-,-,-,-,-,-,-,-,-,-'&&d3.trx.filter(t=>t.angId==='ANG002').every(t=>t.kel==='Biasa'));
  R=KVA.rencanaPos(d,'Pendidikan',{v:30000000,bln:8,luar:false}); [d3]=B(jalan(rw,R)); cek('A6 pos baru mulai Sep',d3.pos.length===3&&nilai(d3.pos.find(p=>p.kat==='Pendidikan'))==='-,-,-,-,-,-,-,-,300,300,300,300'&&d3.pos.find(p=>p.kat==='Pendidikan').id==='ANG012'); cek('A6 pos tanpa perubahan = kosong',!KVA.rencanaPos(d,'Belanja',{v:200000000,bln:3,luar:false}).ubah.length);
  // paket
  let Q=KVA.rencanaPaket(d,'',{nama:'Rumah',komp:[{angId:'ANG003',jml:60000000,hari:20},{angId:'ANG002',jml:50000000,hari:null}]},8); [d3]=B(jalan(rw,Q.R)); cek('A7 paket baru mengambil komponen dari paket lain',Q.pindah.length===1&&d3.paket.length===2&&d3.paket[0].komp.length===1&&d3.paket[1].komp.length===2&&!Q.R.ubah.some(u=>u.sheet==='Anggaran'));
  cek('A7 komponen dobel & tanpa jumlah ditolak',/dua kali/.test(gagal(()=>KVA.rencanaPaket(d,'',{nama:'x',komp:[{angId:'ANG003',jml:1},{angId:'ANG003',jml:1}]},8)))&&/Isi jumlah/.test(gagal(()=>KVA.rencanaPaket(d,'',{nama:'x',komp:[{angId:'ANG003',jml:0}]},8))));
  [d3]=B(jalan(rw,KVA.rencanaHapusPaket(d,'PKT001'))); cek('A7 hapus paket: subjek tetap tagihan',!d3.paket.length&&KVA.tagihan(d3,re,'202609','2026-10-20').length===3);
  // kategori
  let K=KVA.rencanaKategori(d,'Keluar','Belanja',{kat:'Belanja rumah',sub:{Harian:'Sehari-hari'},ang:{ANG007:{subj:'Mainan anak',obj:''}}}); [d3]=B(jalan(rw,K.R)); cek('A8 ganti nama kategori: pos & transaksi ikut, nominal tetap',K.nT===3&&d3.pos.some(p=>p.kat==='Belanja rumah')&&d3.trx.find(t=>t.angId==='ANG007').subj==='Mainan anak'&&d3.trx.find(t=>t.angId==='ANG004').sub==='Sehari-hari'&&d3.trx.reduce((s,t)=>s+t.jml,0)===d.trx.reduce((s,t)=>s+t.jml,0));
  cek('A8 hapus subjek terpakai & nama kembar ditolak',/sudah dipakai/.test(gagal(()=>KVA.rencanaKategori(d,'Keluar','Belanja',{kat:'Belanja',sub:{},ang:{ANG007:{hapus:true}}})))&&/kembar/.test(gagal(()=>KVA.rencanaKategori(d,'Keluar','Belanja',{kat:'Belanja',sub:{},ang:{ANG007:{subj:'Belanja harian',obj:''}}}))));
  R=KVA.rencanaBaru(d,{pos:'Keluar',kat:'rumah',sub:'Internet',subj:'Internet',obj:'',jenis:'tagihan',v:40000000,bln:8,hari:5}); [d3]=B(jalan(rw,R)); cek('A9 subjek tagihan baru + jatuh tempo',d3.angBy.ANG012.kat==='Rumah'&&d3.angBy.ANG012.bulan[8]===40000000&&d3.angBy.ANG012.bulan[7]==null&&d3.paket[1].komp[0].hari===5); cek('A9 subjek kembar ditolak',/sudah ada/.test(gagal(()=>KVA.rencanaBaru(d,{pos:'Keluar',kat:'Rumah',subj:'listrik',obj:'',jenis:'biasa'}))));
  // usulan awal
  { const r2=JSON.parse(JSON.stringify(rw)); r2.values.Anggaran=r2.values.Anggaran.filter(x=>!/^Pos/.test(x[6])); const [d2]=B(r2); R=KVA.rencanaAwal(d2,{pos:{Belanja:{v:100000000},Rumah:{v:50000000,luar:true}},tag:{ANG003:{on:true,v:60000000}},th:{ANG005:{on:true,v:120000000,bln:8}}}); const [d4]=B(jalan(r2,R)); { const U=KVA.usulan(d2,MZ.realisasi(d2),'202610'),tid=U.tagihan.map(o=>o.a.id); cek('A10 usulan memakai tagihan/tahunan yang sudah ada',tid.includes('ANG001')&&U.tahunan.some(o=>o.a.id==='ANG005'&&o.tot===120000000)&&!tid.includes('ANG004')); const R5=KVA.rencanaAwal(d2,{pos:{},tag:Object.fromEntries(U.tagihan.map(o=>[o.a.id,{on:true,v:o.jml,asal:o.jml}])),th:{ANG005:{on:true,v:120000000,bln:8,asal:120000000}}}); cek('A10 yang tidak diubah tidak ditulis ulang',!R5.ubah.some(u=>u.sheet==='Anggaran'&&[d2.angBy.ANG001,d2.angBy.ANG005].some(x=>x._r===u.row))); } cek('A10 usulan awal: pos, tagihan, tahunan; sisanya Biasa tanpa angka',d4.pos.length===2&&d4.pos.find(p=>p.kat==='Rumah').diLuar&&d4.angBy.ANG004.kel==='Biasa'&&d4.angBy.ANG004.bulan.every(v=>v==null)&&d4.angBy.ANG003.kel==='Tagihan'&&d4.angBy.ANG005.bulan[8]===120000000); }
}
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
// P. bereskan pindah sekaligus
{
  // x: [akun, tgl, rupiah (− keluar), catatan, trx?]; trx = {p: akun pindah, id: Id Pindah, b: biaya, a: Anggaran Id}; sem = catatan tanpa koran
  const mk=(X,sem,o)=>{ const rw={values:{},formulas:{}},nk={}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
    [['BCA 5142','Bank'],['DBS 7001','Bank'],['GPY 1770','E-Wallet'],['SHP 1770','E-Wallet'],['TTP 3003','Bank']].forEach(([a,t],i)=>rw.values.Akun.push(row('Akun',{Akun:a,Tipe:t,'Saldo Awal':0,'Tanggal Saldo Awal':'2026-01-01',Urutan:i+1})));
    const A=[['A1','Keluar','Belanja','Harian','Belanja'],['A2','Masuk','Lain','Lain','Lain-lain'],['P1','Keluar','Pindah Akun','Pindah','Bank ke Bank'],['P2','Masuk','Pindah Akun','Pindah','Bank ke Bank'],['P5','Keluar','Pindah Akun','Pindah','E-Wallet'],['P6','Masuk','Pindah Akun','Pindah','E-Wallet']], ab=Object.fromEntries(A.map(a=>[a[0],a]));
    A.forEach(a=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':a[0],Pos:a[1],Kategori:a[2],Subkategori:a[3],Subjek:a[4]})));
    let no=0; const tx=(akun,tgl,r,cb,t,kv)=>{ const a=ab[t.a||(r<0?'P5':'P6')],j=Math.abs(r); rw.values.Transaksi.push(row('Transaksi',{Id:'T'+(++no),Tanggal:tgl,'Bulan Rekon':MZ.ymOfTgl(tgl),'Bulan Transaksi':KV.ymAng(tgl),Akun:akun,'Anggaran Id':a[0],Pos:a[1],Kategori:a[2],Subkategori:a[3],Subjek:a[4],Jumlah:j,'Biaya Transfer':t.b||0,'Jumlah Bersih':j-(t.b||0),'Catatan Bank':cb,'Akun Pindah':t.p||'','Id Pindah':t.id||'','Konversi Item Id':kv||''})); };
    X.forEach(([akun,tgl,r,cb,t])=>{ const id='KV-'+akun.replace(/\W/g,'')+'-'+MZ.ymOfTgl(tgl); nk[id]=(nk[id]||0)+1; const kv=id+'-'+String(nk[id]).padStart(3,'0');
      if(nk[id]===1) rw.values.Dokumen.push(row('Dokumen',{'Id Dokumen':id,Akun:akun,'Nama File':'x.pdf','Bulan Rekon':MZ.ymOfTgl(tgl),'Tgl Mulai':tgl.slice(0,8)+'01','Tgl Akhir':tgl.slice(0,8)+'31','Dikunci Pada':o&&o.kunci===id?'2026-02-01':''}));
      rw.values.Konversi.push(row('Konversi',{'Konversi Item Id':kv,'Id Konversi':id,Akun:akun,'Bulan Rekon':MZ.ymOfTgl(tgl),Tanggal:tgl,Debet:r<0?-r:0,Kredit:r>0?r:0,'Catatan Bank':cb})); if(t) tx(akun,tgl,r,cb,t,kv); });
    (sem||[]).forEach(([akun,tgl,r,cb,t])=>tx(akun,tgl,r,cb,t)); return rw; };
  const per=(rw)=>{ const D=MZ.bangun(rw),P=KV.pindah(D); return {D,P,B:KVP.periksa(D,P)}; };
  const beres=(rw)=>{ const a=per(rw),r2=MZ.terapkanLokal(rw,KVS.rencana(a.D,a.B.auto).R); return Object.assign(per(r2),{rw:r2,awal:a}); };
  const C=(D,ids)=>ids.every(i=>KVB.cek(D).find(c=>c.id===i).ok), INTI=['nominal','mutasi','pindah','sementara','lengkap','subjek'], TU='TRSF E-BANKING DB 2601/FTFVA/WS95271 70001/GOPAY TOPUP 081200001770', NL='GOPAY TOPUP 089900002222';
  // P1. seperti laporan pengguna: koran GoPay dikategorikan dulu, baris BCA sesudahnya membuat catatan sementara
  const d2=(n)=>String(n).padStart(2,'0'), X1=[],S1=[];
  for(let i=1;i<=18;i++){ X1.push(['BCA 5142','2026-01-'+d2(i+5),-501000,TU,{p:'GPY 1770',id:'I'+i,b:1000}],['GPY 1770','2026-01-'+d2(i+5),500000,'GoPay top up',{a:'A2'}]); S1.push(['GPY 1770','2026-01-'+d2(i+5),500000,TU,{p:'BCA 5142',id:'I'+i}]); }
  for(let i=1;i<=24;i++) X1.push(['BCA 5142','2026-01-'+d2(i+2),-101000,NL,{a:'A1'}]);
  let z=beres(mk(X1,S1)); cek('P1 sebelum: 18 sementara gagal cek, 18 bisa disambung',!C(z.awal.D,['sementara'])&&z.awal.B.auto.length===18&&z.awal.B.auto.every(a=>a.ganti)&&!z.awal.B.sisa.length);
  cek('P1 sesudah: semua cek lolos, sementara habis, tidak ada sisa',C(z.D,INTI)&&!z.D.trx.some(t=>!t.kvId)&&!z.B.auto.length&&!z.B.sisa.length&&z.P.filter(p=>p.status==='lengkap').length===18);
  cek('P1 nomor GoPay sendiri = berakhiran nama akun, walau nomor lain lebih sering',KV.nomorGopay(z.D.konv,'GPY 1770')==='00001770'&&KV.nomorGopay(z.D.konv)==='00002222');
  // P2. pasangan tertukar: baris 24 memakai baris GoPay 26 → tukar, tidak ada yang tertinggal
  z=beres(mk([['BCA 5142','2026-01-24',-501000,TU,{p:'GPY 1770',id:'A',b:1000}],['BCA 5142','2026-01-28',-501000,TU,{p:'GPY 1770',id:'B',b:1000}],['GPY 1770','2026-01-24',500000,'GoPay top up',{a:'A2'}],['GPY 1770','2026-01-26',500000,'GoPay top up',{p:'BCA 5142',id:'B'}]],[['GPY 1770','2026-01-24',500000,TU,{p:'BCA 5142',id:'A'}]]));
  cek('P2 biasa: yang sudah benar tidak disentuh',z.awal.B.auto.length===1&&z.awal.B.auto[0].x.tgl==='2026-01-24'&&C(z.D,INTI));
  z=beres(mk([['BCA 5142','2026-01-26',-501000,TU,{p:'GPY 1770',id:'A',b:1000}],['BCA 5142','2026-01-29',-501000,TU,{p:'GPY 1770',id:'B',b:1000}],['GPY 1770','2026-01-26',500000,'GoPay top up',{a:'A2'}],['GPY 1770','2026-01-28',500000,'GoPay top up',{p:'BCA 5142',id:'A'}]],[['GPY 1770','2026-01-29',500000,TU,{p:'BCA 5142',id:'B'}]]));
  cek('P2 tertukar: rantai digeser, keduanya berpasangan',z.awal.B.auto.length===2&&C(z.D,INTI)&&!z.B.auto.length&&!z.B.sisa.length&&z.D.trx.find(t=>t.tgl==='2026-01-29'&&t.kvId).idPindah===z.D.trx.find(t=>t.tgl==='2026-01-28').idPindah);
  // P3. kedua sisi punya catatan sementara sendiri (tercatat dobel)
  z=beres(mk([['BCA 5142','2026-01-10',-200000,'TRF DBS',{a:'P1',p:'DBS 7001',id:'A'}],['DBS 7001','2026-01-11',200000,'INCOMING',{a:'P2',p:'BCA 5142',id:'B'}]],[['DBS 7001','2026-01-10',200000,'s',{a:'P2',p:'BCA 5142',id:'A'}],['BCA 5142','2026-01-11',-200000,'s',{a:'P1',p:'DBS 7001',id:'B'}]]));
  cek('P3 dobel dua arah disatukan',z.D.trx.length===2&&C(z.D,INTI));
  // P4. sisi lawan hilang / nominalnya beda, korannya belum ada
  z=beres(mk([['BCA 5142','2026-01-10',-201000,'TRF TTP',{a:'P1',p:'TTP 3003',id:'A',b:1000}],['BCA 5142','2026-01-12',-300000,'TRF TTP',{a:'P1',p:'TTP 3003'}],['BCA 5142','2026-01-13',400000,'DARI TTP',{a:'P2',p:'TTP 3003',id:'C'}],['BCA 5142','2026-01-14',-501000,'TRF TTP',{a:'P1',p:'TTP 3003',id:'D',b:1000}]],[['TTP 3003','2026-01-14',501000,'s',{a:'P2',p:'BCA 5142',id:'D'}]]));
  cek('P4 sisi hilang dibuat, nominal disamakan',z.awal.B.auto.map(a=>a.jenis).join()==='sisi,sisi,sisi,samakan'&&C(z.D,INTI)&&!z.B.auto.length&&!z.B.sisa.length&&z.D.trx.filter(t=>t.akun==='TTP 3003').map(t=>t.pos+t.jml/100).sort().join()==='Keluar400000,Masuk200000,Masuk300000,Masuk500000');
  // P5. benar-benar tidak ada: alasan yang tepat, lalu "bukan pindah" menutupnya
  const Q=mk([['BCA 5142','2026-01-10',-501000,TU,{p:'GPY 1770',id:'A',b:1000}],['BCA 5142','2026-01-10',-501000,TU,{p:'GPY 1770',id:'B',b:1000}],['GPY 1770','2026-01-10',500000,'GoPay top up',{p:'BCA 5142',id:'A'}],['BCA 5142','2026-01-20',-91000,NL,{p:'GPY 1770',id:'C',b:1000}],['BCA 5142','2026-01-21',-71000,TU,{p:'GPY 1770',id:'D',b:1000}],['BCA 5142','2026-01-25',-310000,'TRF',{a:'P1',p:'DBS 7001',id:'E'}],['DBS 7001','2026-01-27',309000,'MASUK',{a:'A2'}],['BCA 5142','2026-01-26',-50000,TU,null]],
    [['GPY 1770','2026-01-10',500000,TU,{p:'BCA 5142',id:'B'}],['GPY 1770','2026-01-20',90000,NL,{p:'BCA 5142',id:'C'}],['GPY 1770','2026-01-21',70000,TU,{p:'BCA 5142',id:'D'}],['DBS 7001','2026-01-25',310000,'s',{a:'P2',p:'BCA 5142',id:'E'}]]);
  z=per(Q); cek('P5 alasan: habis, nomor lain, kosong, calon',!z.B.auto.length&&z.B.sisa.map(s=>s.sebab).join()==='habis,nomor,kosong,calon'&&z.B.sisa[3].bebas[0].biaya===100000);
  let r5=MZ.terapkanLokal(Q,KVP.rencanaBukan(z.D,z.B.sisa.slice(0,3).map(s=>s.t),'A1')); z=per(r5); cek('P5 bukan pindah: kategori terpasang, sementara terhapus, tinggal 1',z.B.sisa.length===1&&z.D.trx.filter(t=>!t.kvId).length===1&&z.D.trx.filter(t=>t.angId==='A1').length===3&&z.D.trx.filter(t=>t.angId==='A1').every(t=>t.bersih===t.jml&&!t.idPindah));
  r5=MZ.terapkanLokal(r5,KVS.pasangkan(z.D,z.B.sisa[0].t.kvId,z.B.sisa[0].bebas[0].k.id).R); z=per(r5); cek('P5 dipasangkan manual: selesai',!z.B.sisa.length&&!z.B.auto.length&&C(z.D,['nominal','pindah','sementara']));
  // P6. belanja biasa & bulan terkunci tidak disentuh
  z=per(mk([['BCA 5142','2026-01-10',-500000,'TOKO',{a:'A1'}],['GPY 1770','2026-01-10',500000,'GoPay top up',{a:'A2'}],['BCA 5142','2026-01-12',-501000,TU,{p:'GPY 1770',id:'A',b:1000}],['GPY 1770','2026-01-12',500000,'Cashback',{a:'A2'}]],[['GPY 1770','2026-01-12',500000,'s',{p:'BCA 5142',id:'A'}]]));
  cek('P6 "Cashback" tidak otomatis dianggap top up; baris 10 Jan yang dipakai',z.B.auto.length===1&&z.B.auto[0].m.tgl==='2026-01-10'&&z.B.auto[0].x.tgl==='2026-01-12');
  z=per(mk(X1,S1,{kunci:'KV-GPY1770-202601'})); cek('P6 terkunci: tidak ada perubahan otomatis, tetap dilaporkan',!z.B.auto.length&&z.B.sisa.length===18&&z.B.sisa.every(s=>s.kunci));
  // X. Pelengkap Gojek dibayar saldo GoPay / GoPay Coins: dicocokkan dengan koran GoPay; Coins sebagian → baris kartu lebih kecil
  { const rw=mk([['GPY 1770','2026-01-01',-43000,'Mie Contoh, Kota',null],['GPY 1770','2026-01-01',43000,'GoPay Coins · Mie Contoh, Kota',null],['GPY 1770','2026-01-01',-134700,'RM Contoh, Kota',null],['DBS 7001','2026-01-02',-40000,'GOJEK RECURRING NON3DS JAKARTA SELAT ID',null]],[]);
    const S0={}, go=(tgl,j,tj,ref,m)=>({tgl,jml:-j,layanan:'GoFood',dari:'Rumah',tujuan:tj,ref,metode:/kartu/i.test(m)?'kartu':/coins/i.test(m)?'coins':'gopay',metodeTeks:m});
    KVC.tambah(S0,KVC.dariGojek({rows:[go('2026-01-01',43000,'Mie Contoh, Kota','R1','GoPay Coins'),go('2026-01-01',134700,'RM Contoh, Kota','R2','GoPay Coins'),go('2026-01-02',47300,'Nasi Contoh','R3','GoPay Coins Kartu kredit/debit')]},'go.pdf'),'go.pdf');
    const D=MZ.bangun(rw), M=KVC.cocok(D,S0.rows,{'xx-0000':'DBS 7001'}), f=(j)=>M.find(o=>o.r.sen===j*100)||{r:{}}; 
    cek('X1 dibayar GoPay Coins: cocok dengan baris keluar koran GoPay (bukan diabaikan)',f(43000).k&&f(43000).k.akun==='GPY 1770'&&f(43000).k.debet===4300000&&f(134700).k&&f(134700).k.debet===13470000);
    cek('X2 Coins + kartu: satu-satunya baris Gojek yang lebih kecil diterima',f(47300).k&&f(47300).k.debet===4000000&&f(47300).coins===730000,JSON.stringify([f(47300).st,f(47300).why])); }
  // Q. Pelengkap Gojek: baris kartu yang tersimpan sebagai pindah ke GoPay
  { const GO='GOJEK RECURRING NON3DS JAKARTA SELAT ID', kd=(id)=>({p:'GPY 1770',id});
    const rw=mk([['DBS 7001','2026-01-06',-14500,GO,kd('A')],['DBS 7001','2026-01-07',-15000,GO,kd('B')],['DBS 7001','2026-01-14',-101500,'PARKIR CGK',{a:'A1'}],['DBS 7001','2026-01-20',-40000,GO,kd('C')],['GPY 1770','2026-01-03',-10000,'Warung',{a:'A1'}],['GPY 1770','2026-01-20',38000,'GoPay top up',{a:'A2'}],['DBS 7001','2026-01-22',-30000,GO,kd('D')],['GPY 1770','2026-01-22',30000,'GoPay top up',{p:'DBS 7001',id:'D'}]],
      [['GPY 1770','2026-01-06',14500,GO,{p:'DBS 7001',id:'A'}],['GPY 1770','2026-01-07',15000,GO,{p:'DBS 7001',id:'B'}],['GPY 1770','2026-01-20',40000,GO,{p:'DBS 7001',id:'C'}]]);
    const S0={}, go=(tgl,j,dari,tj,ref)=>({tgl,jml:-j,layanan:'GoRide',dari,tujuan:tj,ref,metode:'kartu'}), gp=(tgl,j,cb,l)=>({tgl,cb,jml:-j,lewati:'Dibayar pakai '+(l||'xx-4444')});
    KVC.tambah(S0,KVC.dariGopayKoran({rows:[gp('2026-01-02',47300,'Nasi Contoh','GoPay Coins xx-4444'),gp('2026-01-06',14500,'Mall Contoh'),gp('2026-01-07',14500,'Mall Contoh'),gp('2026-01-07',15000,'Jl Contoh'),gp('2026-01-13',101500,'Bandara','xx-5555'),gp('2026-01-22',30000,'Jl Lain')]},'gp.pdf'),'gp.pdf');
    KVC.tambah(S0,KVC.dariGojek({rows:[go('2026-01-06',14500,'Jl Contoh','Mall Contoh','R1'),go('2026-01-07',14500,'Jl Contoh','Mall Contoh','R2'),go('2026-01-07',15000,'Mall Contoh','Jl Contoh','R3')]},'go.pdf'),'go.pdf');
    const {D,P,B}=per(rw), M=KVC.cocok(D,S0.rows,{}), f=(tgl,j)=>M.find(o=>o.r.tgl===tgl&&o.r.sen===j*100);
    cek('Q1 pembayaran kembar disatukan (9 → 6)',S0.rows.length===9&&M.length===6&&M.filter(o=>o.r.dua).length===3&&f('2026-01-06',14500).r.sumber==='Gojek'&&f('2026-01-06',14500).r.kartu==='4444');
    cek('Q2 6 & 7 Jan cocok dengan baris kartu yang tercatat pindah',['2026-01-06','2026-01-07'].every((t,i)=>{const o=f(t,[14500,15000][i]);return o.st==='cocok'&&o.dariPindah&&o.k.tgl===t;}));
    cek('Q3 yang tidak ketemu: alasan & calon',f('2026-01-07',14500).st==='tak'&&/xx-4444 \(DBS 7001\)/.test(f('2026-01-07',14500).why)&&f('2026-01-02',47300).why.includes('Coins')&&f('2026-01-13',101500).calon.length===1&&f('2026-01-13',101500).calon[0].tgl==='2026-01-14');
    cek('Q4 pindah yang benar-benar masuk GoPay tidak disentuh',f('2026-01-22',30000).st==='pindah');
    const p13=f('2026-01-13',101500), M2=KVC.cocok(D,S0.rows,{},{[p13.r.id]:p13.calon[0].id}); cek('Q5 calon dipilih sendiri',M2.find(o=>o.r.id===p13.r.id).st==='cocok'&&M2.find(o=>o.r.id===p13.r.id).pilih);
    const pil={[f('2026-01-06',14500).r.id]:'A1'}, H1=KVC.rencana(D,M,pil,{}), r2=MZ.terapkanLokal(rw,H1.R), z2=per(r2), t6=z2.D.trx.find(t=>t.kvId&&t.tgl==='2026-01-06');
    cek('Q6 dilengkapi: jadi pengeluaran, sementara GoPay hilang; yang belum dipilih kategorinya tidak berubah',H1.n===1&&H1.nPindah===1&&!t6.pindah&&t6.angId==='A1'&&t6.merch==='GoRide'&&/Mall Contoh/.test(t6.ket)&&t6.bersih===1450000&&!z2.D.trx.some(t=>!t.kvId&&t.tgl==='2026-01-06')&&z2.D.trx.some(t=>!t.kvId&&t.tgl==='2026-01-07')&&JSON.stringify(r2.values.Konversi)===JSON.stringify(rw.values.Konversi));
    cek('Q7 halaman Pindah: alasan "dibayar langsung", tidak dijodohkan dengan top up yang nominalnya beda',B.auto.length===0&&B.sisa.map(s=>s.sebab).join()==='kartu,kartu,kartu');
    // sumbernya: riwayat lama bilang pindah → sekarang tidak diusulkan pindah lagi
    const X=[['DBS 7001','2026-01-25',-22000,GO,null],['GPY 1770','2026-01-03',-10000,'Warung',{a:'A1'}]], R0=[]; for(let i=1;i<=5;i++) R0.push(['DBS 7001','2025-12-0'+i,-20000,GO,{p:'GPY 1770',id:'H'+i}]);
    const d=MZ.bangun(mk(X,R0)), q=KVB.antrean(d,{}), u=KVB.klasifikasi(d,q.L,[]); cek('Q8 koran baru: Gojek di kartu tidak lagi otomatis jadi pindah',q.L.length===1&&u[0].tier==='dirinci'&&u[0].jenis==='Keluar'&&KVC.isDr(d,u[0].angId)); }
  // R. kartu dikenali, Shopee yang kepalang masuk tampungan, dan pengisian saat koran dikategorikan
  { const GO='GOJEK RECURRING NON3DS', gp=(tgl,j,cb,x)=>({tgl,cb,jml:-j,lewati:'Dibayar pakai xx-'+x}), S0={}, S1={}, sp=(tgl,j,cb,m)=>({tgl,jml:-j,cb,isi:{merch:'Toko Rekaan',bayar:m}});
    KVC.tambah(S0,KVC.dariGopayKoran({rows:[gp('2026-01-06',14500,'Mall Contoh','4444'),gp('2026-01-08',23000,'Jl Contoh','4444'),gp('2026-01-09',61000,'Resto Contoh','5142'),gp('2026-01-12',18000,'Kafe Contoh','5142'),gp('2026-01-15',33000,'Parkir','5555'),gp('2026-01-28',12000,'Resto Contoh','4444')]},'g'),'g');
    KVC.tambah(S1,KVC.dariTabel({rows:[sp('2026-01-10',120000,'Kabel USB x1','DBS [*7001]'),sp('2026-01-11',45000,'Buku gambar x1','DBS [*7001]'),sp('2026-01-20',77000,'Sabun mandi x2','DBS [*7001]')]},'s'),'s');
    const rw=mk([['DBS 7001','2026-01-06',-14500,GO,{p:'GPY 1770',id:'A'}],['DBS 7001','2026-01-08',-23000,GO,null],['BCA 5142','2026-01-09',-61000,'DEBIT RESTO 123',{a:'A1'}],['BCA 5142','2026-01-12',-18000,'DEBIT X',{a:'A1'}],['BCA 5142','2026-01-13',-18000,'DEBIT Y',{a:'A1'}],
      ['DBS 7001','2026-01-10',-120000,'SHOPEE JAKARTA ID',{p:'SHP 1770',id:'S1'}],['DBS 7001','2026-01-11',-45000,'SHOPEE JAKARTA ID',{p:'SHP 1770',id:'S2'}],['DBS 7001','2026-01-20',-77000,'SHOPEE JAKSEL',null],['DBS 7001','2026-01-22',-99000,'SHOPEE TOPUP SPAY',{p:'SHP 1770',id:'S3'}],['GPY 1770','2026-01-03',-10000,'Warung',{a:'A1'}]],
      [['GPY 1770','2026-01-06',14500,GO,{p:'DBS 7001',id:'A'}],['SHP 1770','2026-01-10',120000,'s',{p:'DBS 7001',id:'S1'}],['SHP 1770','2026-01-11',45000,'s',{p:'DBS 7001',id:'S2'}],['SHP 1770','2026-01-22',99000,'s',{p:'DBS 7001',id:'S3'}],['SHP 1770','2026-01-11',-45000,'manual buku',{a:'A1'}]]);
    const {D}=per(rw), M=KVC.cocok(D,S0.rows,{}), f=(L,j)=>L.find(o=>o.r.sen===j*100), KT=M.kartu;
    cek('R1 kartu dikenali dari nama akun, dari nominal, dan sisanya ditanyakan',KT['5142'].akun==='BCA 5142'&&KT['5142'].dari==='nama'&&KT['4444'].akun==='DBS 7001'&&KT['4444'].dari==='cocok'&&!KT['5555'].akun);
    cek('R2 kartu pasti: cocok walau catatan banknya lain, bila satu-satunya; bila ada dua kemungkinan → tombol pilih',f(M,61000).st==='cocok'&&f(M,61000).lemah===true&&f(M,18000).st==='tak'&&f(M,18000).calon.length===2);
    cek('R3 peta perangkat menang; "abaikan" disisihkan',KVC.cocok(D,S0.rows,{'xx-5555':'DBS 7001'}).kartu['5555'].akun==='DBS 7001'&&f(KVC.cocok(D,S0.rows,{'xx-5555':'abaikan'}),33000).st==='abaikan');
    const MS=KVC.cocok(D,S1.rows,{}), a=f(MS,120000), b=f(MS,45000); cek('R4 Shopee yang tercatat pindah ke tampungan terbaca; belanja manual yang sama dikenali',a.st==='cocok'&&a.dariPindah&&!a.dobel&&b.dobel&&b.dobel.akun==='SHP 1770'&&KVC.usul(D,b)==='A1');
    const g=KVC.menggantung(D); cek('R5 yang masih menggantung: GoPay 1, Shopee 2 (top up ShopeePay tidak dihitung)',g.find(o=>o.akun==='GPY 1770').n===1&&g.find(o=>o.akun==='SHP 1770').n===2);
    const H1=KVC.rencana(D,MS,{[a.r.id]:'A1',[b.r.id]:'A1'},{}), z3=per(MZ.terapkanLokal(rw,H1.R)), tot=(d)=>d.trx.filter(t=>t.pos==='Keluar'&&!t.pindah&&t.jml===4500000).length;
    cek('R6 dilengkapi: jadi pengeluaran sekali saja, tampungan bersih',H1.nPindah===2&&H1.nDobel===1&&tot(z3.D)===1&&!z3.D.trx.some(t=>t.akun==='SHP 1770'&&t.jml!==9900000)&&C(z3.D,['nominal','pindah','mutasi']));
    // koran baru: Kategorikan terisi dari pelengkap
    const q=KVB.antrean(D,{}), U=KVB.klasifikasi(D,q.L,[]), K={}; q.L.forEach(x=>{ if(U[x.n].tier!=='ragu') K[x.n]=Object.assign({},U[x.n]); }); const n=KVC.isiReview(D,q.L,M.concat(MS),U,K), x8=q.L.find(x=>x.jml===2300000), xs=q.L.find(x=>x.jml===7700000);
    cek('R7 baris baru terisi rincian & tidak jadi pindah',n===2&&/Jl Contoh/.test(U[x8.n].ket)&&/Sabun/.test(U[xs.n].ket)&&U[x8.n].jenis!=='Pindah'&&U[xs.n].jenis!=='Pindah');
    const h=[]; for(let i=1;i<=5;i++) h.push(['DBS 7001','2025-12-0'+i,-20000,'SHOPEE JAKARTA ID',{p:'SHP 1770',id:'H'+i}]); const d9=MZ.bangun(mk([['DBS 7001','2026-01-25',-22000,'SHOPEE JAKARTA ID',null]],h)), u9=KVB.klasifikasi(d9,KVB.antrean(d9,{}).L,[])[0]; cek('R8 Shopee di kartu: Belum dirinci, bukan pindah ke tampungan',u9.jenis==='Keluar'&&u9.tier==='dirinci'&&d9.angBy[u9.angId].subj==='Belanja online'); }
  // S. satu mesin pindah: susun ulang, urutan impor, impor ulang, kembalikan
  { const susun=(rw)=>{ const s=KVS.susun(rw); return s.kosong?rw:MZ.terapkanLokal(rw,s.R); };
    const kanon=(rw)=>{ const D=MZ.bangun(rw), k=(t)=>t.akun+'|'+t.tgl+'|'+t.pos+'|'+t.jml; return D.trx.map(t=>{ const l=t.pindah?D.trx.filter(u=>u!==t&&u.idPindah&&u.idPindah===t.idPindah).map(k).sort().join('&'):''; return [k(t),t.bersih,t.kvId?'k':'s',t.pindah?'P>'+t.akunPindah:t.angId,l].join(' '); }).sort().join('\n'); };
    const semKoran=(rw)=>{ const D=MZ.bangun(rw); return D.trx.filter(t=>!t.kvId&&D.koranAkun[t.akun]&&t.tgl>=KVS.awalKoran(D,t.akun)).length; };
    // S1 data lama yang kacau (P1): sekali susun beres, kedua kali tidak ada perubahan
    let r1=mk(X1,S1); const s1=KVS.susun(r1); r1=MZ.terapkanLokal(r1,s1.R); const z1=per(r1);
    cek('S1 susun ulang: sementara dibuang, 18 tersambung, semua cek lolos',s1.info.sem===18&&s1.info.pasang===18&&s1.info.ganti===18&&C(z1.D,INTI)&&!semKoran(r1)&&z1.P.filter(p=>p.status==='lengkap').length===18);
    cek('S1 susun lagi: tidak ada perubahan (idempoten)',KVS.susun(r1).kosong);
    // S2 urutan impor & impor ulang. "Pengguna": top up → pindah ke GoPay; lainnya keluar A1 / masuk A2
    const TOP=/TOPUP|TOP UP/;
    const simpan=(rw)=>{ const D=MZ.bangun(rw), q=KVB.antrean(D,{}); if(!q.L.length) return susun(rw); const U=KVB.klasifikasi(D,q.L,[]), K={};
      q.L.forEach(x=>{ const u=U[x.n]; if(u.tier!=='ragu') K[x.n]=Object.assign({},u); else if(x.pos==='Keluar'&&TOP.test(x.cb)) K[x.n]={jenis:'Pindah',angId:KVB.angPindah(D,'Keluar',x.akun,'GPY 1770'),akunPindah:'GPY 1770'}; else K[x.n]={jenis:x.pos,angId:x.pos==='Keluar'?'A1':'A2'}; });
      return susun(MZ.terapkanLokal(rw,KVB.rencana(D,q.L,K,U,[],'2026-02-01 00:00'))); };
    const gab=(a,b)=>{ const o=JSON.parse(JSON.stringify(a)); ['Konversi','Dokumen'].forEach(n=>o.values[n].push(...b.values[n].slice(1))); o.formulas=o.values; return o; };
    const ulang=(rw)=>{ let o=rw; MZ.bangun(o).dok.forEach(d=>{ const D=MZ.bangun(o), rows=D.konv.filter(k=>k.doc===d.id).map((k,i)=>({no:i+1,tgl:k.tgl,cb:k.cb,sen:MZ.kvSen(k)})); const T=KVB.rencanaTimpa(D,d.id,rows); o=MZ.terapkanLokal(o,T.R); }); return simpan(o); };
    const BC=[],GP=[]; for(let i=1;i<=6;i++){ BC.push(['BCA 5142','2026-01-'+d2(i*3),-201000-i*1000*0,TU]); GP.push(['GPY 1770','2026-01-'+d2(i*3),200000,'GoPay top up']); }
    BC.push(['BCA 5142','2026-01-05',-75000,'TOKO A'],['BCA 5142','2026-01-09',-310000,'TRSF KE DBS 7001']); GP.push(['GPY 1770','2026-01-07',-30000,'Warung']); const DB=[['DBS 7001','2026-01-10',310000,'TRSF DARI BCA 5142']];
    const kb=mk(BC.map(r=>r.concat([null]))), kg=mk(GP.map(r=>r.concat([null]))), kd=mk(DB.map(r=>r.concat([null]))), kos=(rw)=>{ const o=JSON.parse(JSON.stringify(rw)); ['Konversi','Dokumen','Transaksi'].forEach(n=>o.values[n]=[o.values[n][0]]); o.formulas=o.values; return o; };
    const A=simpan(gab(simpan(gab(simpan(gab(kos(kb),kb)),kg)),kd)), B=simpan(gab(simpan(gab(simpan(gab(kos(kb),kg)),kd)),kb)), Cc=simpan(gab(simpan(gab(kos(kb),kd)),gab(kb,kg)));
    const zA=per(A); cek('S2 urutan BCA→GoPay→DBS: semua cek lolos, tanpa sementara',C(zA.D,INTI)&&!semKoran(A)&&zA.P.filter(p=>p.status==='lengkap').length===7);
    cek('S2 urutan GoPay→DBS→BCA dan DBS→(BCA+GoPay): hasil sama persis',kanon(A)===kanon(B)&&kanon(A)===kanon(Cc));
    const A2=ulang(ulang(A)); cek('S2 impor ulang 2×: tidak ada yang berubah, tidak ada baris yang perlu ditinjau lagi',kanon(A2)===kanon(A)&&!KVB.antrean(MZ.bangun(A2),{}).L.length);
    // S3 koran lawan belum ada: tidak ada catatan sementara, cek tidak gagal; begitu koran datang langsung tersambung
    const kb2=gab(mk([['GPY 1770','2025-12-20',-10000,'Warung',null]]),kb), M1=simpan(gab(kos(kb),kb2)), zM=per(M1);   // GoPay sudah punya koran (Des), Januarinya belum
    cek('S3 menunggu koran lawan: tanpa catatan sementara di GoPay, cek lolos',!MZ.bangun(M1).trx.some(t=>!t.kvId&&t.akun==='GPY 1770')&&C(zM.D,INTI)&&zM.P.filter(p=>p.status==='menunggu').length===7);
    const M2=simpan(gab(M1,kg)), zM2=per(M2); cek('S3 koran GoPay Januari datang: langsung tersambung',C(zM2.D,INTI)&&!MZ.bangun(M2).trx.some(t=>!t.kvId&&t.akun==='GPY 1770')&&zM2.P.filter(p=>p.status==='lengkap').length===6);
    const M0=simpan(gab(kos(kb),kb)); cek('S3 akun lawan belum punya koran sama sekali: sisinya dicatat seperti tampungan',MZ.bangun(M0).trx.filter(t=>!t.kvId).length===7&&C(per(M0).D,INTI));
    // S4 kembalikan
    const r4=mk(X1,S1), s4=KVS.susun(r4), r4b=MZ.terapkanLokal(r4,s4.R), r4c=MZ.terapkanLokal(r4b,KVS.balik(r4b,r4.values.Transaksi)); cek('S4 kembalikan: sheet Transaksi kembali seperti semula',kanon(r4c)===kanon(r4)&&MZ.bangun(r4c).trx.length===MZ.bangun(r4).trx.length);
    // S5 yang sah tidak dibuang: sisi tampungan tanpa koran, catatan sebelum koran pertama, catatan manual di bulan tanpa koran
    const r5=mk([['BCA 5142','2026-02-03',-100000,'TRF SHP',{a:'P1',p:'SHP 1770',id:'T1'}],['GPY 1770','2026-02-10',-5000,'x',{a:'A1'}]],[['SHP 1770','2026-02-03',100000,'TRF SHP',{a:'P2',p:'BCA 5142',id:'T1'}],['GPY 1770','2026-01-20',50000,'s',{p:'BCA 5142',id:'Z'}],['GPY 1770','2026-03-05',40000,'manual',{p:'DBS 7001',id:'M'}]]);
    cek('S5 catatan yang sah dibiarkan',KVS.sementara(MZ.bangun(r5)).L.length===0);
    // J. satu jalur simpan (jalur.js): tiruan sesudahSimpan() di ui.js — langkah dicoba berurutan sampai tidak ada yang berubah
    { const jalan=(rw,cfg,antri)=>{ let n=0,L; const log=[]; while(n<JALUR.MAKS&&(L=JALUR.berikut({D:MZ.bangun(rw),raw:rw,cfg,antri,susun:()=>KVS.susun(rw)}))){ n++; if(JALUR.sebelum(MZ.bangun(rw),L.R).kosong) break; rw=MZ.terapkanLokal(rw,L.R); log.push(L.id); antri=true; } return {rw,log}; };
      cek('J1 rencana kosong: berhenti dengan pesan, tidak ditulis',JALUR.sebelum(MZ.bangun(mk(X1,S1)),{ubah:[],tambah:[],hapusBaris:[]}).kosong==='Tidak ada yang perlu diubah.');
      const a=jalan(mk(X1,S1),{susun:1},true); cek('J2 sesudah simpan: pindah disusun sekali, putaran kedua kosong, hasil = Susun manual',a.log.join()==='pindah'&&jalan(a.rw,{susun:1},true).log.length===0&&kanon(a.rw)===kanon(r1));
      cek('J3 belum pernah Susun & ada catatan sementara lama: tidak disusun diam-diam',jalan(mk(X1,S1),{},true).log.length===0);
      const t0=MZ.bangun(r1).trx.find(t=>t.kvId&&!t.pindah), rd=JSON.parse(JSON.stringify(r1)); rd.values.Transaksi.push(rd.values.Transaksi[t0._r-1].map((v,i)=>i===0?'TRXGANDA':v));
      const b=jalan(rd,{susun:1},false), c=jalan(rd,{susun:1},true);
      cek('J4 sesudah sinkron (antrean kosong): transaksi ganda dihapus dulu, lalu pindah; bila antrean belum terkirim, ganda tidak disentuh',b.log[0]==='dobel'&&!MZ.bangun(b.rw).trx.some(t=>t.id==='TRXGANDA')&&kanon(b.rw)===kanon(r1)&&!c.log.includes('dobel'),JSON.stringify([b.log,c.log]));
      const vals={}; rd.values.Transaksi[0].forEach((h,i)=>vals[h]=rd.values.Transaksi[t0._r-1][i]); const Rj={ubah:[],tambah:[{sheet:'Transaksi',values:vals}],hapusBaris:[]}, pj=JALUR.sebelum(MZ.bangun(r1),Rj);
      cek('J5 penjaga di jalur: transaksi kedua untuk baris koran yang sama dibuang, tulis berhenti',pj.info.jagaDobel===1&&pj.kosong==='Sudah tersimpan sebelumnya.'); }
    cek('S6 ringkasan tanpa nama akun & nominal',(()=>{ const D=MZ.bangun(r1), t=KVS.ringkas(D,KVS.susun(r1)); return !/BCA|GPY|DBS|501|500\.000/.test(t)&&/perlu diputuskan: 0/.test(t); })()); }
  // T. kelonggaran dari v8.6
  { const r=mk([['BCA 5142','2026-01-10',-400000,'TRSF E-BANKING DB KE DBS',{a:'P1',p:'DBS 7001',id:'A'}],['DBS 7001','2026-01-11',400000,'INCOMING BI-FAST DARI BCA',{a:'A2'}],
      ['BCA 5142','2026-01-15',-250000,'TRSF E-BANKING DB KE DBS',{a:'P1',p:'DBS 7001',id:'B'}],['DBS 7001','2026-01-15',250000,'TRANSFER MASUK',{a:'P2',p:'TTP 3003',id:'C'}],
      ['BCA 5142','2026-01-20',-90000,'TRSF E-BANKING DB KE DBS',{a:'P1',p:'DBS 7001',id:'D'}],['DBS 7001','2026-01-20',90000,'QR 123 WARUNG',{a:'A2'}]]);
    const s=KVS.susun(r), r2=MZ.terapkanLokal(r,s.R), D=MZ.bangun(r2), f=(t)=>D.trx.find(x=>x.akun==='DBS 7001'&&x.tgl===t);
    cek('T1 transfer yang tercatat pemasukan biasa ikut dipasangkan (bukan belanja QR)',s.info.pasang===2&&s.info.ganti===1&&f('2026-01-11').pindah&&f('2026-01-11').akunPindah==='BCA 5142'&&!f('2026-01-20').pindah);
    cek('T2 satu sisi menunjuk akun yang salah: dibetulkan',f('2026-01-15').akunPindah==='BCA 5142'&&f('2026-01-15').idPindah===D.trx.find(x=>x.akun==='BCA 5142'&&x.tgl==='2026-01-15').idPindah&&KVS.susun(r2).kosong); }
  // U. "Belum dirinci" & kartu di sheet Akun
  { const GO='GOJEK RECURRING NON3DS', rw=mk([['DBS 7001','2026-01-06',-14500,GO,{p:'GPY 1770',id:'A'}],['DBS 7001','2026-01-10',-120000,'SHOPEE JAKARTA ID',{p:'SHP 1770',id:'S1'}],['GPY 1770','2026-01-03',-10000,'Warung',{a:'A1'}]],
      [['GPY 1770','2026-01-06',14500,GO,{p:'DBS 7001',id:'A'}],['SHP 1770','2026-01-10',120000,'s',{p:'DBS 7001',id:'S1'}],['SHP 1770','2026-01-12',-60000,'manual sabun',{a:'A1'}]]);
    let D=MZ.bangun(rw); const ts=D.trx.filter(t=>{const k=t.kvId&&t.pindah&&D.konvBy[t.kvId];return k&&KVC.bukanPindah(D,t,k);}), R=KVC.rencanaDr(D,ts), M=KVC.manualTampung(D,ts), r2=MZ.terapkanLokal(rw,R), z=per(r2);
    cek('U1 Belum dirinci: 2 jadi pengeluaran, sisi tampungan dihapus, 2 kategori baru, cek lolos, catatan manual tampungan diperingatkan',ts.length===2&&R.tambah.filter(x=>x.sheet==='Anggaran').length===2&&z.D.trx.filter(t=>KVC.isDr(z.D,t.angId)&&!t.pindah).length===2&&!z.D.trx.some(t=>!t.kvId&&t.pindah)&&C(z.D,INTI)&&KVS.susun(r2).kosong&&M.length===1);
    const S0={}; KVC.tambah(S0,KVC.dariTabel({rows:[{tgl:'2026-01-10',jml:-120000,cb:'Sabun mandi x2',isi:{merch:'Toko Rekaan',bayar:'DBS [*7001]'}}]},'s'),'s'); const M2=KVC.cocok(z.D,S0.rows,{}), o=M2[0];
    cek('U2 Pelengkap merinci baris Belum dirinci',o.st==='cocok'&&o.dirinci&&KVC.usul(z.D,o)!==o.t.angId);
    const rk=JSON.parse(JSON.stringify(rw)); const ik=rk.values.Akun[0].indexOf('Kartu'); rk.values.Akun.forEach((r,i)=>{ if(i) r[ik]=r[0]==='DBS 7001'?'4444, 9999':''; }); const Dk=MZ.bangun(rk);
    cek('U3 kartu dari kolom Kartu di sheet Akun',KVC.akunKartu(Dk,'4444')==='DBS 7001'&&KVC.kartu(Dk,[{kartu:'9999',sen:100,tgl:'2026-01-01'}],{})['9999'].akun==='DBS 7001'&&KVC.akunBayar(Dk,'DBS [*4444]',{}).akun==='DBS 7001'); }
  // P7. acak: 200 susunan berantakan → sekali jalan selesai; baris koran & nominalnya tidak pernah berubah
  let sd=7; const rnd=()=>(sd=(sd*1103515245+12345)%2147483648)/2147483648, ri=(n)=>Math.floor(rnd()*n); let gagal=0;
  for(let u=0;u<200;u++){ const X=[],Sm=[],n=3+ri(10); let g=0;
    for(let i=0;i<n;i++){ const h=2+ri(24),v=[100000,200000,500000][ri(3)],bn=['BCA 5142','DBS 7001'][ri(2)],kb=ri(4),id='R'+i; const tm='2026-01-'+d2(h+ri(3));
      X.push([bn,'2026-01-'+d2(h),-v-1000,TU,{p:'GPY 1770',id:kb===1?id:id+'x',b:1000}]);
      X.push(['GPY 1770',tm,v,'GoPay top up',kb===0?{a:'A2'}:{p:bn,id}]);
      if(kb!==1) Sm.push(['GPY 1770','2026-01-'+d2(h),v,TU,{p:bn,id:id+'x'}]); if(kb>1) Sm.push([bn,tm,-v,'s',{p:'GPY 1770',id}]); }
    const rw=mk(X,Sm),b=beres(rw); if(!C(b.D,INTI)||b.B.auto.length||b.B.sisa.length||b.D.trx.length!==2*n||JSON.stringify(b.rw.values.Konversi)!==JSON.stringify(rw.values.Konversi)){ gagal++; if(gagal===1) console.log('  contoh gagal',u,n,b.B.auto.length,b.B.sisa.map(s=>s.sebab),b.D.trx.length,KVB.cek(b.D).filter(c=>!c.ok).map(c=>c.id+':'+c.contoh[0].teks)); } }
  cek('P7 200 susunan acak selesai sekali jalan ('+gagal+' gagal)',!gagal);
}
// V. satu transfer dibayarkan ke beberapa baris (kartu utama + kartu tambahan satu koran)
{
  const INTI2=['lengkap','nominal','mutasi','pindah'], lolos=(d)=>KVB.cek(d).filter(c=>INTI2.includes(c.id)).every(c=>c.ok);
  const awal=()=>{ const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
    rw.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':10000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
    rw.values.Akun.push(row('Akun',{Akun:'BCA KK 4401',Tipe:'Kartu Kredit','Saldo Awal':-8000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
    [['A02','Keluar','Belanja','Harian','Belanja'],['A09','Masuk','Lain','Lain','Pemasukan lain'],['P01','Keluar','Pindah Akun','Pindah','Bank ke Kartu'],['P02','Masuk','Pindah Akun','Pindah','Bank ke Kartu']].forEach(([id,pos,kat,sub,subj])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj})));
    let d=MZ.bangun(rw);
    const x1=doc('202609',10000000,2000000,[{tgl:'2026-09-10',cb:'TRSF E-BANKING DB PEMBAYARAN KARTU KREDIT',jml:-8000000}],'2026-09-01','2026-09-30','5142','b.pdf');
    const x2=doc('202609',-8000000,0,[{tgl:'2026-09-10',cb:'PEMBAYARAN - TERIMA KASIH',jml:7400000},{tgl:'2026-09-10',cb:'PEMBAYARAN - TERIMA KASIH',jml:600000}],'2026-09-01','2026-09-30','4401','k.pdf');
    const o1=IMPOR.dokumen(d,x1,'BCA 5142',null,{}),o2=IMPOR.dokumen(d,x2,'BCA KK 4401',null,{}); const r=MZ.terapkanLokal(rw,IMPOR.rencana(d,[o1,o2],[],{},[],'t')); return r; };
  const simpan=(r,K0)=>{ const d=MZ.bangun(r),q=KVB.antrean(d,{}),u=KVB.klasifikasi(d,q.L,[]),k={}; q.L.forEach(x=>k[x.n]=Object.assign({},u[x.n],K0&&K0(x)||{})); return { r:MZ.terapkanLokal(r,KVB.rencana(d,q.L,k,u,[],'t')), u, q }; };
  // V1 impor biasa: dikenali sebagai pindah, disimpan, Susun memecah sisi keluar
  let r=awal(), d=MZ.bangun(r), P=KV.pindah(d);
  cek('V1 KV.pindah: 1 keluar ↔ 2 baris masuk, jumlah pas',P.filter(p=>p.pecah).length===2&&P.every(p=>p.status==='lengkap'));
  let z=simpan(r); cek('V1 klasifikasi: ketiganya pindah, tanpa ragu',z.q.L.every(x=>z.u[x.n].jenis==='Pindah'&&z.u[x.n].tier==='pindah'));
  r=z.r; let s=KVS.susun(r); cek('V1 susun: 1 pecah otomatis',s.info.pecah===1&&!s.sisa.length);
  { const Rc=JSON.parse(JSON.stringify(s.R)); cek('V1 penjaga dobel tidak membuang bagian pecahan',KVB.jagaDobel(MZ.bangun(r),Rc)===0&&Rc.tambah.length===s.R.tambah.length); }
  r=MZ.terapkanLokal(r,s.R); d=MZ.bangun(r);
  const tk=d.trx.filter(t=>t.akun==='BCA 5142'); cek('V1 sisi keluar jadi 2 bagian 7.5 jt + 0.5 jt',tk.length===2&&tk.map(t=>t.jml).sort((a,b)=>a-b).join()==='60000000,740000000');
  cek('V1 semua cek lolos (lengkap, nominal, mutasi, pindah)',lolos(d));
  cek('V1 tiap bagian berpasangan sendiri',tk.every(t=>d.trx.filter(m=>m.idPindah===t.idPindah).length===2));
  cek('V1 susun lagi: tidak ada perubahan',KVS.susun(r).kosong&&!KVS.susun(r).sisa.length);
  cek('V1 KV.pindah mengenali pecahan tersimpan',KV.pindah(d).filter(p=>p.status==='lengkap').length===2);
  // V2 sisi kartu sudah tersimpan sebagai pemasukan biasa, sisi bank pindah tanpa pasangan → Susun menyambungkan & memecah
  r=awal(); z=simpan(r,(x)=>x.akun==='BCA KK 4401'?{jenis:'Masuk',angId:'A09',tier:'ragu'}:null); r=z.r; d=MZ.bangun(r);
  s=KVS.susun(r); cek('V2 susun: pecah + kategori kartu diganti jadi pindah',s.info.pecah===1&&s.auto[0].ganti);
  r=MZ.terapkanLokal(r,s.R); d=MZ.bangun(r); cek('V2 semua cek lolos',lolos(d)&&KVS.susun(r).kosong);
  // V3 jumlahnya tidak pas → tidak dipecah
  r=awal(); r.values.Konversi.forEach((row0,i)=>{ if(i&&String(row0.join('|')).includes('600000')) {} });
  { const d0=MZ.bangun(r), k=d0.konv.find(k=>k.kredit===60000000); const H0=r.values.Konversi[0], iK=H0.indexOf('Kredit'); if(iK>=0){ r.values.Konversi[k._r-1][iK]=599000; } }
  d=MZ.bangun(r); cek('V3 jumlah tidak pas: tidak dipecah',!KV.pindah(d).some(p=>p.pecah));
  // V4 lebih dari 2 hari: tidak dipecah
  r=awal(); { const H0=r.values.Konversi[0], iT=H0.indexOf('Tgl Transaksi')>=0?H0.indexOf('Tgl Transaksi'):H0.indexOf('Tanggal'); r.values.Konversi.forEach((x,i)=>{ if(i&&x.join('|').includes('4401')&&iT>=0) x[iT]='2026-09-15'; }); }
  d=MZ.bangun(r); cek('V4 selisih 3 hari kerja: tidak dipecah (maks. 2 hari kerja)',KV.HARI_PINDAH===2&&d.konv.filter(k=>k.akun==='BCA KK 4401'&&k.tgl==='2026-09-15').length===2&&!KV.pindah(d).some(p=>p.pecah));
  // V6 dua file koran tumpang tindih: baris kembar terdeteksi, jadi sebab sisa pindah & sebab saldo selisih
  { const rw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
    rw.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':10000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
    rw.values.Akun.push(row('Akun',{Akun:'DBS 7001',Tipe:'Bank','Saldo Awal':0,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
    [['P01','Keluar','Pindah Akun','Pindah','Antar bank'],['P02','Masuk','Pindah Akun','Pindah','Antar bank']].forEach(([id,pos,kat,sub,subj])=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj})));
    let d=MZ.bangun(rw);
    const a1=doc('202609',10000000,9000000,[{tgl:'2026-09-28',cb:'TRSF E-BANKING DB KE DBS 7001',jml:-1000000}],'2026-09-01','2026-09-30','5142','a.pdf');
    const b1=doc('202609',0,1000000,[{tgl:'2026-09-28',cb:'INCOMING BI-FAST',jml:1000000}],'2026-09-01','2026-09-30','7001','b.pdf');
    const b2=doc('202610',1000000,2000000,[{tgl:'2026-09-28',cb:'INCOMING BI-FAST',jml:1000000}],'2026-09-25','2026-10-24','7001','b2.pdf');
    const o=[IMPOR.dokumen(d,a1,'BCA 5142',null,{}),IMPOR.dokumen(d,b1,'DBS 7001',null,{})]; let r=MZ.terapkanLokal(rw,IMPOR.rencana(d,o,[],{},[],'t')); d=MZ.bangun(r);
    r=MZ.terapkanLokal(r,IMPOR.rencana(d,[IMPOR.dokumen(d,b2,'DBS 7001',null,{})],[],{},[],'t')); d=MZ.bangun(r);
    const kb=KV.kembar(d); cek('V6 baris kembar antar file terdeteksi',kb.n===1&&kb.dok.length===1&&kb.dok[0].n===1&&kb.dok[0].nB===1,JSON.stringify(kb.dok));
    const q=KVB.antrean(d,{}),u=KVB.klasifikasi(d,q.L,[]),K={}; q.L.forEach(x=>K[x.n]=Object.assign({},u[x.n],{jenis:'Pindah',akunPindah:x.akun==='BCA 5142'?'DBS 7001':'BCA 5142'})); r=MZ.terapkanLokal(r,KVB.rencana(d,q.L,K,u,[],'t')); r=MZ.terapkanLokal(r,KVS.susun(r).R); d=MZ.bangun(r);
    { const T=r.values.Transaksi, h=T[0], iA=h.indexOf('Anggaran Id'), iK=h.indexOf('Konversi Item Id'); const rr=T.find(x=>x[iK]==='KV-DBS7001-202610-001'); if(rr&&iA>=0) rr[iA]='P02'; }
    d=MZ.bangun(r); const s=KVS.susun(r);
    cek('V6 sisa pindah bersebab "kembar"',s.sisa.length===1&&s.sisa[0].sebab==='kembar',JSON.stringify([s.sisa.map(x=>x.sebab),d.trx.map(t=>[t.akun,t.pos,t.jml,t.pindah,t.akunPindah,t.idPindah,t.kvId])]));
    const sb=KV.selisihSebab(d,KV.dokumen(d)); { const Dk=r.values.Dokumen, h=Dk[0], iS=h.indexOf('Saldo Akhir'), rr=Dk.find(x=>x[0]==='KV-DBS7001-202610'); rr[iS]=1; d=MZ.bangun(r); }
    cek('V6 sebab saldo selisih: kembar',Object.values(KV.selisihSebab(d,KV.dokumen(d))).some(x=>x.jenis==='kembar'),JSON.stringify(sb));
    cek('V6 ringkasan menyebut koran kembar',/koran kembar antar file: 1 baris/.test(KVS.ringkas(d,s))); }
  // V5 nomor terkait di sheet Akun mengenali akun lawan
  { const rr=awal(), A=rr.values.Akun, H0=A[0]; let j=H0.indexOf('Nomor Terkait'); if(j<0){H0.push('Nomor Terkait');j=H0.length-1;A.slice(1).forEach(x=>x.length=H0.length);} A.find(x=>x[H0.indexOf('Akun')]==='BCA KK 4401')[j]='4111 2222 3333 9876, 0812-0000-5555';
    const dd=MZ.bangun(rr), k0={akun:'BCA 5142',cb:'TRSF E-BANKING DB 4111222233339876 BAYAR'}, k1={akun:'BCA 5142',cb:'TOP UP 081200005555'}, k2={akun:'BCA 5142',cb:'TRSF 9999888877776666'};
    cek('V5 nomor terkait (kartu lengkap / nomor HP) → akun lawan dikenali',KV.petunjukAkun(dd,k0).join()==='BCA KK 4401'&&KV.petunjukAkun(dd,k1).join()==='BCA KK 4401'&&!KV.petunjukAkun(dd,k2).length); }
}
// X1–X4 CSV sebagian: baris yang sudah ada di koran bulan sebelumnya dilewati saat impor, saldo awal digeser, rantai tetap
{ let r=raw; let d=MZ.bangun(r);
  const s9=doc('202609',1000000,1200000,[{tgl:'2026-09-05',cb:'GAJI',jml:500000},{tgl:'2026-09-28',cb:'TRSF  kartu 7702',jml:-150000},{tgl:'2026-09-29',cb:'BELANJA',jml:-150000}],'2026-09-01','2026-09-30');
  let o=IMPOR.dokumen(d,s9,'BCA 5142',null,{}); r=MZ.terapkanLokal(r,IMPOR.rencana(d,[o],[],{},[],'t')); d=MZ.bangun(r);
  // CSV sebagian 28 Sep – 10 Okt (bulan Okt): 2 baris Sep sudah ada, 1 baris baru; saldo awal = sebelum 28 Sep
  const csv=doc('202610',1500000,1250000,[{tgl:'2026-09-28',cb:'TRSF KARTU 7702',jml:-150000},{tgl:'2026-09-29',cb:'BELANJA',jml:-150000},{tgl:'2026-10-03',cb:'GAJI',jml:50000}],'2026-09-28','2026-10-10','5142','csv.csv');
  const K=KV.saringKembar(d,csv,'BCA 5142'), o2=IMPOR.dokumen(d,K.doc,'BCA 5142',null,{});
  cek('X1 2 baris kembar dilewati, 1 baris baru',K.info.lewat===2&&o2.rows.length===1&&o2.status==='ok',JSON.stringify([K.info,o2.masalah]));
  cek('X2 saldo awal digeser ke saldo akhir Sep (rantai menyambung)',o2.saldoAwal===120000000&&o2.saldoAkhir===125000000&&K.doc.dari==='2026-09-29');
  r=MZ.terapkanLokal(r,IMPOR.rencana(d,[o2],[],{},[],'t')); d=MZ.bangun(r);
  cek('X3 tidak ada baris kembar antar file & koran lengkap',!KV.kembar(d).n&&KV.dokumen(d).every(x=>x.status==='lengkap'));
  // koran resmi Sep diimpor ulang setelah CSV: tidak terpengaruh (dokumen sendiri) → verifikasi
  cek('X3 impor ulang Sep = verifikasi',IMPOR.dokumen(d,KV.saringKembar(d,s9,'BCA 5142').doc,'BCA 5142',null,{}).status==='verifikasi');
  // file bulan sebelumnya yang barisnya sudah tersimpan di koran SESUDAHNYA → ditandai blok
  const r0=raw; let e=MZ.bangun(r0); const okt=doc('202610',1000000,950000,[{tgl:'2026-10-02',cb:'A',jml:-50000}],'2026-10-01','2026-10-31');
  e=MZ.bangun(MZ.terapkanLokal(r0,IMPOR.rencana(e,[IMPOR.dokumen(e,okt,'BCA 5142',null,{})],[],{},[],'t')));
  const sep2=doc('202609',1000000,1000000,[{tgl:'2026-10-02',cb:'A',jml:-50000},{tgl:'2026-09-03',cb:'B',jml:50000}],'2026-09-01','2026-10-02');
  // X5 CSV yang terlanjur tersimpan dengan baris kembar (tanpa saldo): unggah ulang = timpa, baris kembar hilang, kategori baris lain tetap
  { let r1=raw, f=MZ.bangun(r1); const s9=doc('202609',1000000,1150000,[{tgl:'2026-09-28',cb:'TRF X',jml:-150000},{tgl:'2026-09-05',cb:'GAJI',jml:300000}],'2026-09-01','2026-09-30');
    r1=MZ.terapkanLokal(r1,IMPOR.rencana(f,[IMPOR.dokumen(f,s9,'BCA 5142',null,{})],[],{},[],'t')); f=MZ.bangun(r1);
    const c=doc('202610',null,null,[{tgl:'2026-09-28',cb:'TRF X',jml:-150000},{tgl:'2026-10-04',cb:'BELI',jml:-20000}],'2026-09-28','2026-10-10','5142','c.csv');
    r1=MZ.terapkanLokal(r1,IMPOR.rencana(f,[IMPOR.dokumen(f,c,'BCA 5142',null,{})],[],{},[],'t')); f=MZ.bangun(r1);
    const q=KVB.antrean(f,{}),u=KVB.klasifikasi(f,q.L,[]),Kp={}; q.L.forEach(x=>Kp[x.n]=Object.assign({},u[x.n],{jenis:'subjek',angId:'A02'})); r1=MZ.terapkanLokal(r1,KVB.rencana(f,q.L,Kp,u,[],'t')); f=MZ.bangun(r1);
    const n0=f.trx.length, kb0=KV.kembar(f).n, sk=KV.saringKembar(f,c,'BCA 5142'), o=IMPOR.dokumen(f,sk.doc,'BCA 5142',null,{timpa:true});
    const T=KVB.rencanaTimpa(f,o.id,o.rows), Rr=IMPOR.rencana(f,[o],[],{},[],'t'); Rr.ubah.push(...T.R.ubah); Rr.hapusBaris.push(...T.R.hapusBaris); r1=MZ.terapkanLokal(r1,Rr); f=MZ.bangun(r1);
    cek('X5 timpa CSV: baris kembar & transaksinya hilang, baris lain tetap berkategori',kb0===1&&o.status==='ok'&&o.timpa===2&&!KV.kembar(f).n&&f.trx.length===n0-1&&f.trx.some(t=>t.cb==='BELI'&&t.angId==='A02'&&t.kvId)&&KV.dokumen(f).every(x=>x.status==='lengkap'),JSON.stringify([kb0,o.status,o.masalah,n0,f.trx.length,KV.dokumen(f).map(x=>x.status)])); }
  // X6 CSV unduhan vs PDF koran: catatan bank ditulis beda → cukup tanggal & nominal di dalam periode koran tersimpan
  { let r1=raw, f=MZ.bangun(r1); const p=Object.assign(doc('202610',1000000,800000,[{tgl:'2026-10-23',cb:'TRSF E-BANKING DB 2310/FTSCY/WS95051 KE BCA',jml:-150000},{tgl:'2026-10-23',cb:'BIAYA TXN',jml:-50000}],'2026-10-01','2026-10-31'),{format:'DBS digibank Tabungan (PDF)'});
    r1=MZ.terapkanLokal(r1,IMPOR.rencana(f,[IMPOR.dokumen(f,p,'BCA 5142',null,{})],[],{},[],'t')); f=MZ.bangun(r1);
    const c=Object.assign(doc('202611',1000000,780000,[{tgl:'2026-10-23',cb:'Transfer to BCA 5142',jml:-150000},{tgl:'2026-10-23',cb:'Transfer Fee',jml:-50000},{tgl:'2026-11-02',cb:'Toko',jml:-20000}],'2026-10-23','2026-12-19','5142','unduh.csv'),{format:'Tabel CSV'});
    const K=KV.saringKembar(f,c,'BCA 5142'), o=IMPOR.dokumen(f,K.doc,'BCA 5142',null,{});
    cek('X6 CSV beda tulisan: 2 baris 23 Okt dilewati, saldo menyambung',K.info.lewat===2&&o.status==='ok'&&o.rows.length===1,JSON.stringify([K.info,o.masalah]));
    const c2=Object.assign({},c,{format:'DBS digibank Tabungan (PDF)',nama:'lain.pdf'}); cek('X6 format sama + tulisan beda: tidak dianggap kembar',KV.saringKembar(f,c2,'BCA 5142').info.lewat===0);
    const o0=IMPOR.dokumen(f,c,'BCA 5142',null,{}); o0.saldoAwal=80000000; const f2=MZ.bangun(MZ.terapkanLokal(r1,IMPOR.rencana(f,[Object.assign(o0,{status:'ok',masalah:[]})],[],{},[],'t')));
    cek('X6 yang terlanjur tersimpan terdeteksi kembar',KV.kembar(f2).n===2,JSON.stringify(KV.kembar(f2).dok)); }
  cek('X4 baris yang ada di koran sesudahnya ditolak (blok)',KV.saringKembar(e,sep2,'BCA 5142').info.nBlok===1); }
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
// L1–L13 modul Pinjaman: penerima dikenali dari catatan bank, paket dipecah, cicilan mengurangi hutang, terapkan ke transaksi lama
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).slice()]);
  r.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':10000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
  r.values.Akun.push(row('Akun',{Akun:'TTP 4321',Tipe:'Tampungan','Saldo Awal':-5000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
  [['A01','Masuk','Pekerjaan','Gaji','Gaji','Rutin'],['A03','Keluar','Rumah','Utilitas','Listrik','Tagihan'],['A04','Keluar','Rumah','Utilitas','Air','Tagihan'],['A05','Keluar','Makan','Online','Makan online','Biasa'],['P05','Keluar','Pindah Akun','Pindah','E-wallet',''],['P06','Masuk','Pindah Akun','Pindah','E-wallet','']]
    .forEach(([id,pos,kat,sub,subj,kel])=>r.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:kel})));
  let d=MZ.bangun(r), rr=r;
  const t1=KVL.token('9988776655, 0812-3456-7890, kerabat a');
  cek('L1 kenali: nomor rekening, nomor HP (0812 = 62812), kata utuh',KVL.cocok(t1[0],'TRSF E-BANKING DB 0509 9988776655 KERABAT')&&KVL.cocok(t1[1],'GOPAY TOP UP 6281234567890')&&KVL.cocok(t1[2],'TRF KE KERABAT A')&&!KVL.cocok(t1[2],'TRF KE KERABATAN')&&!KVL.cocok({n:'2026'},'TGL 20260905 X'));
  // L2 pinjaman baru: baris Pinjaman + subjek masuk/keluar (Di luar)
  let R=KVL.rencanaPinjaman(d,'',{nama:'Hutang kerabat',jenis:'Hutang',pokok:500000000,tgl:'2026-09-01',akun:'BCA 5142'});
  rr=MZ.terapkanLokal(rr,R); d=MZ.bangun(rr);
  const aK=KVL.angPinj(d,'Hutang','Keluar',false), aM=KVL.angPinj(d,'Hutang','Masuk',false);
  cek('L2 pinjaman PJ001 + 2 subjek pinjaman (Di luar, dikenali sebagai pinjaman)',d.pinj.length===1&&d.pinj[0].id==='PJ001'&&d.pinj[0].pokok===500000000&&aK&&aM&&aK.kel==='Di luar'&&MZ.subjPinjaman(aK)&&MZ.subjPinjaman(aM)&&aK.pos==='Keluar'&&aM.pos==='Masuk');
  // L3 penerima paket: 2 tagihan + cicilan
  R=KVL.rencanaPenerima(d,null,{nama:'Kerabat A',kenali:'9988776655',aturan:'paket',komp:[{angId:'A03',jml:30000000},{angId:'A04',jml:20000000},{angId:aK.id,jml:100000000}],pinj:'PJ001',mulai:'',aktif:true});
  rr=MZ.terapkanLokal(rr,R); d=MZ.bangun(rr); const pn=KVL.penerima(d)[0];
  cek('L3 penerima: 3 baris (Id unik, Id Penerima sama), aturan paket, cicilan memakai PJ001',R.tambah.length===3&&new Set(R.tambah.map(t=>t.values.Id)).size===3&&pn&&pn.aturan==='paket'&&pn.komp.length===3&&KVL.pinjBagian(d,pn,aK.id)==='PJ001'&&KVL.pinjBagian(d,pn,'A03')==='');
  // L4–L5 impor koran Sep: transfer 1.500.000 dipecah 3, masuk 2.000.000 = pinjaman diterima
  const s9=doc('202609',10000000,10500000,[{tgl:'2026-09-05',cb:'TRSF E-BANKING DB 0509/FTSCY/WS1 9988776655 KERABAT',jml:-1500000},{tgl:'2026-09-10',cb:'TRSF E-BANKING CR 1009/WS2 9988776655 KERABAT',jml:2000000}],'2026-09-01','2026-09-30');
  rr=MZ.terapkanLokal(rr,IMPOR.rencana(d,[IMPOR.dokumen(d,s9,'BCA 5142',null,{})],[],{},[],'t')); d=MZ.bangun(rr);
  let q=KVB.antrean(d,{}), U=KVB.klasifikasi(d,q.L,[]); const xK=q.L.find(x=>x.pos==='Keluar'), xM=q.L.find(x=>x.pos==='Masuk');
  cek('L4 klasifikasi: keluar = paket 3 bagian pas, masuk = terima pinjaman PJ001',U[xK.n].jenis==='pecah'&&U[xK.n].bagian.length===3&&U[xK.n].bagian.reduce((s,b)=>s+b.jml,0)===xK.jml&&U[xM.n].angId===aM.id&&U[xM.n].idPinjaman==='PJ001',JSON.stringify([U[xK.n],U[xM.n]]));
  let K={}; q.L.forEach(x=>K[x.n]=Object.assign({},U[x.n])); R=KVB.rencana(d,q.L,K,U,[],'t'); const TT=R.tambah.filter(t=>t.sheet==='Transaksi');
  cek('L5 tulis: 4 transaksi; hanya bagian cicilan & masuk yang bertanda PJ001',TT.length===4&&TT.filter(t=>t.values['Id Pinjaman']==='PJ001').length===2&&TT.find(t=>t.values['Anggaran Id']===aK.id).values['Id Pinjaman']==='PJ001'&&TT.find(t=>t.values['Anggaran Id']==='A03').values['Id Pinjaman']==='',JSON.stringify(TT.map(t=>[t.values['Anggaran Id'],t.values['Id Pinjaman'],t.values.Jumlah])));
  rr=MZ.terapkanLokal(rr,R); d=MZ.bangun(rr);
  let h=KVL.hitung(d,d.pinj[0],'2026-09-30');
  cek('L6 sisa = pokok 5jt + diterima 2jt − cicilan 1jt = 6jt; realisasi Listrik 300rb masuk anggaran',h.sisa===600000000&&h.cair===700000000&&h.bayar===100000000&&MZ.realisasi(d).A03['202609']===30000000&&KVB.cek(d).every(c=>c.ok||!['nominal','subjek'].includes(c.id)),JSON.stringify([h.sisa,h.cair,h.bayar]));
  cek('L6b daftar penerima: Sep sudah sesuai',KVL.daftar(d,KVL.penerima(d)[0]).every(o=>o.ok)&&!KVL.belum(d).length);
  // L7 Okt: transfer 1.550.000 → usulan dari bulan lalu, selisih +50.000 ditandai
  const s10=doc('202610',10500000,8950000,[{tgl:'2026-10-05',cb:'TRSF E-BANKING DB 0510/FTSCY/WS3 9988776655 KERABAT',jml:-1550000}],'2026-10-01','2026-10-31');
  rr=MZ.terapkanLokal(rr,IMPOR.rencana(d,[IMPOR.dokumen(d,s10,'BCA 5142',null,{})],[],{},[],'t')); d=MZ.bangun(rr);
  q=KVB.antrean(d,{}); U=KVB.klasifikasi(d,q.L,[]); const u7=U[q.L[0].n], o7=KVL.usulPaket(d,KVL.penerima(d)[0],q.L[0]);
  cek('L7 Okt: usulan = pecahan Sep, beda +50.000 ditandai (tidak pas → perlu dipilih)',u7.jenis==='pecah'&&o7.dari==='2026-09-05'&&o7.selisih===5000000&&/beda/.test(u7.why)&&u7.bagian.reduce((s,b)=>s+b.jml,0)===q.L[0].jml-5000000,JSON.stringify([u7.why,o7]));
  // L8 transaksi lama: Okt tersimpan sebagai pindah ke akun titipan + catatan pengeluaran manual di titipan → terapkan
  K={}; K[q.L[0].n]={jenis:'Pindah',angId:'P05',akunPindah:'TTP 4321'}; rr=MZ.terapkanLokal(rr,KVB.rencana(d,q.L,K,U,[],'t')); d=MZ.bangun(rr);
  rr=MZ.terapkanLokal(rr,{ubah:[],hapusBaris:[],tambah:[KVT.baris(d,{tgl:'2026-10-06',akun:'TTP 4321',pos:'Keluar',jml:30000000,angId:'A03'}),KVT.baris(d,{tgl:'2026-10-06',akun:'TTP 4321',pos:'Keluar',jml:25000000,angId:'A04'})]}); d=MZ.bangun(rr);
  let p=KVL.penerima(d)[0], L=KVL.daftar(d,p), o8=L.find(o=>!o.ok), DB=KVL.dobelTampungan(d,p,L);
  cek('L8 daftar: Okt pindah ke titipan belum sesuai; 2 catatan titipan terdeteksi dobel',L.length===3&&o8&&o8.g.t.pindah&&o8.usul.jenis==='pecah'&&DB.length===2&&KVL.belum(d)[0].n===1,JSON.stringify([L.map(o=>o.ok),DB.length]));
  const nSem=d.trx.filter(t=>t.akun==='TTP 4321'&&t.pindah).length;
  let H8=KVL.rencanaTerapkan(d,p,[{kvId:o8.g.kvId,bagian:[{angId:'A03',jml:30000000,pinj:''},{angId:'A04',jml:25000000,pinj:''},{angId:aK.id,jml:100000000,pinj:'PJ001'}]}],DB.map(t=>t.id));
  rr=MZ.terapkanLokal(rr,H8.R); d=MZ.bangun(rr); p=KVL.penerima(d)[0];
  const g8=d.trx.filter(t=>t.kvId===o8.g.kvId);
  cek('L8b terapkan: pindah jadi 3 pecahan (total = koran), sisi titipan & 2 catatan dobel dihapus, cicilan PJ001',nSem===1&&g8.length===3&&g8.every(t=>!t.pindah&&!t.idPindah)&&g8.reduce((s,t)=>s+t.jml,0)===155000000&&g8.find(t=>t.angId===aK.id).idPinjaman==='PJ001'&&!d.trx.some(t=>t.akun==='TTP 4321')&&KVL.daftar(d,p).every(o=>o.ok),JSON.stringify(g8.map(t=>[t.angId,t.jml,t.idPinjaman])));
  h=KVL.hitung(d,d.pinj[0],'2026-10-31'); cek('L8c sisa hutang turun lagi 1jt = 5jt; cek uji nominal tetap lolos',h.sisa===500000000&&KVB.cek(d).find(c=>c.id==='nominal').ok,JSON.stringify(h.sisa));
  // L9 aturan tampungan & kategori untuk penerima lain; L11 tanggal mulai
  R=KVL.rencanaPenerima(d,null,{nama:'Isi dompet B',kenali:'0812-3456-7890',aturan:'kategori',komp:[{angId:'A05',jml:0}],pinj:'',mulai:'2026-10-01',aktif:true}); rr=MZ.terapkanLokal(rr,R); d=MZ.bangun(rr);
  const s11=doc('202611',8950000,8850000,[{tgl:'2026-11-03',cb:'GOPAY TOP UP 6281234567890',jml:-100000}],'2026-11-01','2026-11-30');
  rr=MZ.terapkanLokal(rr,IMPOR.rencana(d,[IMPOR.dokumen(d,s11,'BCA 5142',null,{})],[],{},[],'t')); d=MZ.bangun(rr);
  q=KVB.antrean(d,{}); U=KVB.klasifikasi(d,q.L,[]);
  cek('L9 top up ke nomor lain = kategori tetap (bukan ragu, bukan pindah)',U[q.L[0].n].angId==='A05'&&U[q.L[0].n].jenis==='Keluar'&&U[q.L[0].n].tier==='aturan',JSON.stringify(U[q.L[0].n]));
  { const x=q.L[0], tulisK=(pj)=>{const K={};K[x.n]={jenis:'pecah',pos:'Keluar',merch:'',bagian:[{angId:'A05',jml:6000000},Object.assign({angId:aK.id,jml:4000000},pj===undefined?{}:{pinj:pj})]};return KVB.rencana(d,q.L,K,U,[],'t').tambah.filter(t=>t.sheet==='Transaksi');};
    const R1=tulisK(undefined), R2=tulisK('');
    cek('L16 Kategorikan: pecahan bersubjek pinjaman tertaut (satu-satunya hutang), bisa dilepas sendiri; pecahan biasa tanpa tanda',R1.find(t=>t.values['Anggaran Id']===aK.id).values['Id Pinjaman']==='PJ001'&&R1.find(t=>t.values['Anggaran Id']==='A05').values['Id Pinjaman']===''&&R2.find(t=>t.values['Anggaran Id']===aK.id).values['Id Pinjaman']==='',JSON.stringify([R1.map(t=>t.values['Id Pinjaman']),R2.map(t=>t.values['Id Pinjaman'])])); }
  const pB=KVL.penerima(d).find(x=>x.nama==='Isi dompet B');
  cek('L11 mulai berlaku: baris sebelum tanggal mulai tidak dikenali',!KVL.kenal(d,'GOPAY TOP UP 6281234567890','2026-09-15')&&KVL.kenal(d,'GOPAY TOP UP 6281234567890','2026-10-02').p===pB);
  // L12 ubah paket jadi 2 bagian → baris ketiga dihapus, bukan ditambah
  R=KVL.rencanaPenerima(d,p.id,{nama:'Kerabat A',kenali:'9988776655',aturan:'paket',komp:[{angId:'A03',jml:30000000},{angId:aK.id,jml:100000000}],pinj:'PJ001',mulai:'',aktif:true});
  cek('L12 ubah penerima: 1 baris dihapus, Jumlah bagian 2 diganti, tanpa baris baru',R.hapusBaris.length===1&&!R.tambah.length&&R.ubah.some(u=>u.kolom==='Anggaran Id'&&u.baru===aK.id),JSON.stringify(R));
  // L15 tabel setahun di laci + kolom Keterangan
  { const r15=KVL.hitung(d,d.pinj[0],'2026-12-01'), B=KVL.setahun(r15,'2026'), sep=B[8], okt=B[9], agu=B[7];
    cek('L15 setahun: Agu kosong (sebelum mulai), Sep diterima 2jt · dibayar 1jt · sisa 6jt · 2 transaksi, Okt sisa 5jt',agu.sisa==null&&sep.cair===200000000&&sep.bayar===100000000&&sep.sisa===600000000&&sep.n===2&&okt.sisa===500000000&&KVL.tahun(r15).join()==='2026',JSON.stringify(B.slice(7,11)));
    const R15=KVL.rencanaPinjaman(d,'PJ001',{nama:'Hutang kerabat',jenis:'Hutang',pokok:500000000,tgl:'2026-09-01',akun:'BCA 5142',ket:'tanpa bunga'}), d15=MZ.bangun(MZ.terapkanLokal(rr,R15));
    cek('L15b keterangan pinjaman tersimpan di kolom Keterangan',R15.ubah.length===1&&R15.ubah[0].kolom==='Keterangan'&&d15.pinj[0].ket==='tanpa bunga',JSON.stringify(R15.ubah)); }
  // L17 laci transaksi: pecah ulang transaksi paket — bagian pinjaman tetap/tertaut, pilihan kosong melepas
  { const g=d.trx.filter(t=>t.kvId&&t.tgl==='2026-09-05').sort((x,y)=>x._r-y._r), t=g[0];
    const Ra=KVT.rencanaPecah(d,t,[{angId:'A03',jml:30000000},{angId:aK.id,jml:120000000}]).R, da=MZ.bangun(MZ.terapkanLokal(rr,Ra)), ga=da.trx.filter(x=>x.kvId===t.kvId);
    const Rb=KVT.rencanaPecah(d,t,[{angId:'A03',jml:30000000},{angId:aK.id,jml:120000000,pinj:''}]).R, db=MZ.bangun(MZ.terapkanLokal(rr,Rb)), gb=db.trx.filter(x=>x.kvId===t.kvId);
    cek('L17 pecah di laci transaksi: bagian hutang tertaut PJ001 (tebakan), bisa dilepas, subjek biasa tanpa tanda',ga.length===2&&ga.find(x=>x.angId===aK.id).idPinjaman==='PJ001'&&ga.find(x=>x.angId==='A03').idPinjaman===''&&gb.find(x=>x.angId===aK.id).idPinjaman==='',JSON.stringify(ga.map(x=>[x.angId,x.idPinjaman]))); }
  // L18–L19 talangan: biaya di akun Ditalangi bertanda pinjaman, SATU baris Terima per pinjaman × kelompok × bulan, disusun otomatis
  { const h0=KVL.hitung(d,d.pinj[0],'2026-12-01').sisa, R18=KVL.rencanaTalangan(d,{tgl:'2026-11-20',pinj:'PJ001',baris:[{angId:'A05',jml:150000000,ket:'SPP Nov'},{angId:'A03',jml:50000000,merch:'PLN'},{angId:'A04',jml:20000000,kel:'B'}]}).R;
    let r18=MZ.terapkanLokal(rr,R18), d18=MZ.bangun(r18); const T=d18.trx.filter(t=>t.akun==='Ditalangi'), M=T.filter(t=>t.pos==='Masuk'), K=T.filter(t=>t.pos==='Keluar');
    const s18=MZ.saldo(d18,MZ.rekonList(d18).slice().sort())['Ditalangi'], h18=KVL.hitung(d18,d18.pinj[0],'2026-12-01');
    cek('L18 talangan 3 biaya: 3 baris biaya (bertanda pinjaman) + 2 baris Terima (hutang baru 2jt, bulanan 200rb), hutang +2,2jt, saldo Ditalangi 0',R18.tambah.filter(t=>t.sheet==='Akun').length===1&&K.length===3&&K.every(t=>t.idPinjaman==='PJ001')&&M.length===2&&M.find(t=>/-H$/.test(t.id)).jml===200000000&&M.find(t=>/-B$/.test(t.id)).jml===20000000&&h18.sisa===h0+220000000&&h18.bulanan===20000000&&Object.values((s18||{}).per||{0:0}).every(v=>v===0),JSON.stringify([T.map(t=>[t.id,t.pos,t.jml,t.idPinjaman]),h18.sisa-h0]));
    cek('L18b talangan kedua tidak membuat akun lagi; subjek pinjaman ditolak',KVL.rencanaTalangan(d18,{tgl:'2026-11-21',jml:1000,angId:'A05',pinj:'PJ001'}).R.tambah.filter(t=>t.sheet==='Akun').length===0&&(()=>{try{KVL.rencanaTalangan(d18,{tgl:'2026-11-21',jml:1000,angId:aK.id,pinj:'PJ001'});return false;}catch(e){return /pengeluaran/.test(e.message);}})());
    const k=K.find(t=>t.angId==='A05'), mH=M.find(t=>/-H$/.test(t.id));
    const Ru=KVL.susunTalangan(d18,KVT.rencanaUbah(d18,k,{v:'A:A05',merch:'',ket:'SPP Nov',tgl:'2026-11-22',akun:'Ditalangi',jml:160000000,biaya:0,pinj:'PJ001'}).R), d18b=MZ.bangun(MZ.terapkanLokal(r18,Ru)), mb=d18b.trx.find(t=>t.id===mH.id);
    cek('L18c ubah jumlah satu biaya → total Terima ikut (2,1jt), tanggal = biaya terakhir',mb&&mb.jml===210000000&&mb.tgl==='2026-11-22'&&d18b.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Masuk').length===2,JSON.stringify(mb&&[mb.jml,mb.tgl]));
    const Rh=KVL.susunTalangan(d18,KVT.rencanaHapus(d18,[k]).R||KVT.rencanaHapus(d18,[k])), d18c=MZ.bangun(MZ.terapkanLokal(r18,Rh));
    cek('L18d hapus satu biaya → Terima berkurang; hapus semua biaya kelompok → Terima-nya hilang',d18c.trx.find(t=>t.id===mH.id).jml===50000000&&(()=>{const L=d18.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Keluar'&&/^TLB-/.test(t.id));const R2=KVL.susunTalangan(d18,{ubah:[],tambah:[],hapusBaris:L.map(t=>({sheet:'Transaksi',row:t._r}))});return !MZ.bangun(MZ.terapkanLokal(r18,R2)).trx.some(t=>/-B$/.test(t.id));})());
    cek('L18e susun idempoten: tidak ada perubahan bila sudah rapi',(()=>{const R0=KVL.susunTalangan(d18,{ubah:[],tambah:[],hapusBaris:[]});return !R0.ubah.length&&!R0.tambah.length&&!R0.hapusBaris.length;})());
    cek('J6 jalur SEBELUM menyusun talangan: ubah jumlah biaya lewat jalur = sama dengan susunTalangan langsung',(()=>{ const k2=d18.trx.find(t=>t.akun==='Ditalangi'&&t.pos==='Keluar'&&t.idPinjaman), R=KVT.rencanaUbah(d18,k2,{v:'A:'+k2.angId,merch:'',ket:'',tgl:k2.tgl,akun:'Ditalangi',jml:k2.jml+1000000,biaya:0,pinj:k2.idPinjaman}).R, R2=JSON.parse(JSON.stringify(R)); JALUR.sebelum(d18,R); KVL.susunTalangan(d18,R2); return JSON.stringify(R)===JSON.stringify(R2)&&R.ubah.some(u=>/^TLM-/.test((d18.trx.find(t=>t._r===u.row)||{}).id||'')); })());
    // L19 model lama (Terima per biaya, biaya tanpa Id Pinjaman) dirapikan jadi satu Terima
    const aM=KVL.angPinj(d18,'Hutang','Masuk'), lama=[1,2].flatMap(i=>{const b='TLG-lama'+i, m=KVT.baris(d18,{tgl:'2026-12-01',akun:'Ditalangi',pos:'Masuk',jml:1000000*i,angId:aM.id,pinj:'PJ001'}), x=KVT.baris(d18,{tgl:'2026-12-01',akun:'Ditalangi',pos:'Keluar',jml:1000000*i,angId:'A05'}); m.values.Id=b+'-M'; m.values['Id Pinjaman']='PJ001'; x.values.Id=b+'-K'; x.values['Id Pinjaman']=''; return [m,x];});
    const r19=MZ.terapkanLokal(r18,{ubah:[],hapusBaris:[],tambah:lama}), d19=MZ.bangun(r19), R19=KVL.susunTalangan(d19,{ubah:[],tambah:[],hapusBaris:[]}), d19b=MZ.bangun(MZ.terapkanLokal(r19,R19));
    const M19=d19b.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Masuk'&&t.tgl==='2026-12-01');
    cek('L19 data lama: 2 Terima per biaya → 1 Terima 30rb, biayanya diberi Id Pinjaman, sisa hutang sama',M19.length===1&&M19[0].jml===3000000&&d19b.trx.filter(t=>/^TLG-lama/.test(t.id)&&t.pos==='Keluar').every(t=>t.idPinjaman==='PJ001')&&KVL.hitung(d19b,d19b.pinj[0],'2026-12-31').sisa===KVL.hitung(d19,d19.pinj[0],'2026-12-31').sisa,JSON.stringify(M19.map(t=>[t.id,t.jml])));
    // L19b rumus per bulan: sisa = sisa bulan lalu + bulanan + hutang baru − dibayar, mulai bulan tanggal pokok
    const B19=KVL.setahun(KVL.hitung(d19b,d19b.pinj[0],'2026-12-31'),'2026'); let ok=true, s0=null;
    B19.forEach(m=>{ if(m.sisa==null) return; if(s0!=null&&m.sisa!==s0+m.bulanan+m.baru-m.bayar) ok=false; s0=m.sisa; });
    cek('L19b tabel: tiap bulan sisa = sisa lalu + bulanan + hutang baru − dibayar; Agu (sebelum pokok) kosong; Sep = pokok + Sep',ok&&B19[7].sisa==null&&B19[8].sisa===500000000+B19[8].bulanan+B19[8].baru-B19[8].bayar,JSON.stringify(B19.slice(7).map(m=>[m.ym,m.bulanan,m.baru,m.bayar,m.sisa]))); }
  // E1–E7 catatan dari Excel (CSV)
  { const c=KVX.csv('\uFEFF# catatan\r\nTanggal;Jumlah;Keterangan\r\n05/12/2026;1.500.000;"a;b ""x"""\r\n\r\n2026-12-06;1500000,5;\r\n');
    cek('E1 CSV: BOM, #, pemisah ;, kutip; angka & tanggal Indonesia',c.length===3&&c[1].sel[2]==='a;b "x"'&&KVX.angka('1.500.000')===150000000&&KVX.angka('Rp 1,500,000')===150000000&&KVX.angka('1500000,5')===150000050&&KVX.angka('-25.000')===-2500000&&KVX.tgl('05/12/2026')==='2026-12-05'&&KVX.tgl('5-Des-26')==='2026-12-05'&&KVX.tgl('2026-12-5')==='2026-12-05'&&KVX.tgl('31/02/2026')===''&&KVX.tgl('46361')==='2026-12-05',JSON.stringify([c,KVX.tgl('46361')]));
    const k=(x,p)=>{const r=KVX.kategori(d,x,p);return r.a?r.a.id:'E:'+r.e;};
    cek('E2 kategori: jalur lengkap, cukup subjek, Anggaran Id, arah salah ditolak',k('Rumah › Utilitas › Listrik','Keluar')==='A03'&&k('rumah > utilitas > air','Keluar')==='A04'&&k('Listrik','Keluar')==='A03'&&k('A05','Keluar')==='A05'&&/tidak ditemukan/.test(k('Gaji','Keluar'))&&/tidak ditemukan/.test(k('Pulsa','Keluar')),JSON.stringify([k('Listrik','Keluar'),k('Gaji','Keluar')]));
    const csvT='Tanggal;Ditalangi oleh;Kategori;Jumlah;Merchant;Keterangan\n2026-11-25;Hutang kerabat;Rumah › Utilitas › Listrik;300.000;PLN;token\n26/11/2026;hutang kerabat;Air;200000;PDAM;\n27/11/2026;Orang lain;Air;1000;;\n';
    let H=KVX.periksa(d,'talangan',KVX.baca(d,'talangan',csvT)); const h0=KVL.hitung(d,d.pinj[0],'2026-12-01').sisa;
    cek('E3 talangan: 2 siap, 1 bermasalah (hutang tidak ada)',H.filter(o=>o.ok).length===2&&/tidak ditemukan/.test(H[2].e[0]),JSON.stringify(H.map(o=>o.e)));
    let rE=MZ.terapkanLokal(rr,KVX.rencana(d,'talangan',H.filter(o=>o.ok)).R), dE=MZ.bangun(rE);
    const kT=dE.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Keluar');
    cek('E3b talangan diimpor: 2 biaya + 1 Terima, merchant & ket per baris, hutang +500rb; impor ulang = sudah ada',dE.trx.filter(t=>t.akun==='Ditalangi').length===3&&kT.find(t=>t.angId==='A03').merch==='PLN'&&kT.find(t=>t.angId==='A03').ket==='token'&&KVL.hitung(dE,dE.pinj[0],'2026-12-01').sisa===h0+50000000&&KVX.periksa(dE,'talangan',KVX.baca(dE,'talangan',csvT)).filter(o=>o.sudah).length===2,JSON.stringify(kT.map(t=>[t.angId,t.merch,t.ket])));
    // E3c–E3e rincian Terima, pindah kelompok, CSV unduh → impor ulang dikenali; Grup kosong ikut baris di atasnya
    { const csvG='Tanggal;Ditalangi oleh;Kategori;Jumlah;Merchant;Keterangan;Grup\n2026-11-20;Hutang kerabat;Listrik;100.000;;Bulanan rumah;Bulanan\n2026-11-20;Hutang kerabat;Air;50.000;;Opah;\n2026-11-21;Hutang kerabat;Listrik;30.000;;Denda;Hutang Baru\n2026-11-21;Hutang kerabat;Air;20.000;;Lain;\n';
      const HG=KVX.periksa(dE,'talangan',KVX.baca(dE,'talangan',csvG)); const rG=MZ.terapkanLokal(rE,KVX.rencana(dE,'talangan',HG.filter(o=>o.ok)).R), dG=MZ.bangun(rG);
      const MG=dG.trx.filter(t=>/^TLM-/.test(t.id)&&t.bln==='202611'), mB=MG.find(t=>/-B$/.test(t.id)), X=mB&&KVL.rincianTerima(dG,mB);
      cek('E3c Grup kosong = sama dengan baris di atasnya; rincian Terima: Total, Bulanan 150rb (2), Hutang baru ikut',HG.map(o=>o.kel).join('')==='BBHH'&&X&&X.G[0].jml===15000000&&X.G[0].L.length===2&&X.jml===X.G[0].jml+X.G[1].jml&&X.G[1].L.some(t=>KVT.polos(t.ket)==='Denda'),JSON.stringify([HG.map(o=>o.kel),X&&X.G.map(g=>[g.k,g.jml,g.L.length])]));
      const opah=X.G[0].L.find(t=>KVT.polos(t.ket)==='Opah'), dP=MZ.bangun(MZ.terapkanLokal(rG,KVL.rencanaKelompok(dG,[opah],'H'))), XP=KVL.rincianTerima(dP,dP.trx.find(t=>t.id===mB.id));
      cek('E3d ⇅ pindah biaya Bulanan → Hutang baru: Terima Bulanan 100rb, total sama, sisa hutang sama',XP&&XP.G[0].jml===10000000&&XP.jml===X.jml&&KVL.hitung(dP,dP.pinj[0],'2026-12-31').sisa===KVL.hitung(dG,dG.pinj[0],'2026-12-31').sisa&&KVL.hitung(dP,dP.pinj[0],'2026-12-31').bulanan===KVL.hitung(dG,dG.pinj[0],'2026-12-31').bulanan-5000000,JSON.stringify(XP&&XP.G.map(g=>[g.k,g.jml])));
      const csvU=KVX.tulisCsv(KVX.csvTalangan(dG,X.L)), HU=KVX.periksa(dG,'talangan',KVX.baca(dG,'talangan',csvU));
      cek('E3e Data CSV: format template Talangan, kelompok ikut, diimpor ulang = semua sudah ada',/Kelompok/.test(csvU.split('\r\n')[0])&&HU.length===X.L.length&&HU.every(o=>o.sudah)&&HU.filter(o=>o.kel==='B').length===2,JSON.stringify(HU.map(o=>[o.kel,o.sudah,o.e])));
      // E3f data lama tanpa kelompok (semua Hutang baru) → impor ulang file yang sama dengan kolom Grup: kelompoknya dibetulkan, tidak ada baris baru
      { const tanpa=csvG.replace(/;Grup\n/,'\n').replace(/;(Bulanan|Hutang Baru)?\n/g,'\n'), rL=MZ.terapkanLokal(rE,KVX.rencana(dE,'talangan',KVX.periksa(dE,'talangan',KVX.baca(dE,'talangan',tanpa)).filter(o=>o.ok)).R), dL=MZ.bangun(rL);
        const HL=KVX.periksa(dL,'talangan',KVX.baca(dL,'talangan',csvG)), dL2=MZ.bangun(MZ.terapkanLokal(rL,KVX.rencana(dL,'talangan',HL.filter(o=>o.ok)).R)), hb=KVL.hitung(dL2,dL2.pinj[0],'2026-12-31'), hg=KVL.hitung(dG,dG.pinj[0],'2026-12-31');
        const HL2=KVX.periksa(dL2,'talangan',KVX.baca(dL2,'talangan',csvG));
        cek('E3f impor ulang dengan Grup: 2 biaya dipindah ke Bulanan, jumlah baris tetap, hasil = impor langsung; impor ketiga = semua sudah ada',KVL.hitung(dL,dL.pinj[0],'2026-12-31').bulanan===KVL.hitung(dE,dE.pinj[0],'2026-12-31').bulanan&&HL.filter(o=>o.ganti).length===2&&dL2.trx.length===dL.trx.length+1&&hb.bulanan===hg.bulanan&&hb.baru===hg.baru&&hb.sisa===hg.sisa&&HL2.every(o=>o.sudah),JSON.stringify([HL.map(o=>[o.kel,!!o.ganti,o.sudah]),hb.bulanan,hg.bulanan,dL2.trx.length-dL.trx.length]));
      }
      // E3g–E3i CSV unduhan: koma, dd/mm/yyyy, urutan Tanggal·Bulan·…·Kategori·Keterangan·Jumlah; kolom Bulan; pencarian
      { const L=dG.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Keluar'&&t.bln==='202611'), c=KVX.tulisCsv(KVX.csvTalangan(dG,L)), b=c.replace(/^\uFEFF/,'').split('\r\n');
        cek('E3g Data CSV: pemisah koma, judul Tanggal,Bulan,Ditalangi oleh,Kategori,Keterangan,Jumlah,Merchant,Kelompok, tanggal 20/11/2026, bulan Nov 2026, impor ulang = sudah ada',b[0]==='Tanggal,Bulan,Ditalangi oleh,Kategori,Keterangan,Jumlah,Merchant,Kelompok'&&b.some(l=>/^20\/11\/2026,Nov 2026,Hutang kerabat,/.test(l))&&KVX.periksa(dG,'talangan',KVX.baca(dG,'talangan',c)).every(o=>o.sudah),JSON.stringify(b.slice(0,3)));
        const csvB='Tanggal,Bulan,Ditalangi oleh,Kategori,Keterangan,Jumlah\n03/12/2026,Nov 2026,Hutang kerabat,Listrik,telat,10000\n04/12/2026,Jan,Hutang kerabat,Air,,20000\n05/12/2026,,Hutang kerabat,Air,,30000\n06/12/2026,Bulan13,Hutang kerabat,Air,,1\n', HB=KVX.periksa(dG,'talangan',KVX.baca(dG,'talangan',csvB));
        cek('E3h kolom Bulan: "Nov 2026" → 202611, "Jan" → Jan tahun depan (dekat tanggal), kosong → dari tanggal, salah → ditolak',HB[0].bln==='202611'&&HB[1].bln==='202701'&&HB[2].bln===''&&HB[3].e.length===1&&MZ.bangun(MZ.terapkanLokal(rG,KVX.rencana(dG,'talangan',HB.filter(o=>o.ok)).R)).trx.find(t=>t.pos==='Keluar'&&t.akun==='Ditalangi'&&t.jml===1000000).bln==='202611',JSON.stringify(HB.map(o=>[o.bln,o.e])));
        const F0=(o)=>KVT.saring(dG,Object.assign(KVT.F0(),o)), x=KVT.baris(dG,{tgl:'2026-11-03',akun:'BCA 5142',pos:'Keluar',jml:5000000,angId:'A03',ket:'Gopay top up 082223344'}), dS=MZ.bangun(MZ.terapkanLokal(rG,{ubah:[],hapusBaris:[],tambah:[x]})), F1=(q)=>KVT.saring(dS,Object.assign(KVT.F0(),{q})).length;
        cek('E3i cari: tiap kata urutan bebas, nomor panjang = teks ATAU nominal, nama pinjaman, saringan Pinjaman',F1('gopay top up 0822233')===1&&F1('top up gopay')===1&&F1('gopay 50000')===1&&F1('gopay 0899')===0&&F0({q:'hutang kerabat'}).length>=4&&F0({pinjs:['PJ001']}).length>=4&&F0({pinjs:['PJ001']}).every(o=>o.cocok.every(t=>t.idPinjaman==='PJ001'))&&KVT.nilaiDim(dG,KVT.F0(),'pinjs').some(v=>v.v==='PJ001'&&v.l[0]==='Hutang kerabat'),JSON.stringify([F1('gopay top up 0822233'),F1('gopay 50000'),F0({q:'hutang kerabat'}).length]));
      }
      // E3j kunci manual bulan tanpa koran: Ditalangi Nov 2026 dikunci → ubah/hapus/tambah ditolak; buka → bisa lagi; bulan berkoran dilewati
      { const BM=KVL.bulanManual(dG,'Ditalangi','2026'), RK=KVL.rencanaKunciManual(dG,'Ditalangi',['202611'],true,'2026-12-20 00:20'), rK=MZ.terapkanLokal(rG,RK.R), dK=MZ.bangun(rK), kx=dK.trx.find(t=>t.akun==='Ditalangi'&&t.pos==='Keluar'&&t.rekon==='202611');
        const tolak=(f)=>{try{f();return false;}catch(e){return /dikunci/.test(e.message);}};
        const bank=dG.konv[0], RB=bank?KVL.rencanaKunciManual(dG,bank.akun,[bank.rekon],true,'x'):{kena:[],lewat:['-']};
        const RU=KVL.rencanaKunciManual(dK,'Ditalangi',['202611'],false,''), dU=MZ.bangun(MZ.terapkanLokal(rK,RU.R));
        cek('E3j kunci manual: bulan Ditalangi tanpa koran terdaftar, dikunci → ubah/hapus/talangan baru ditolak, Terima tidak disusun ulang; buka → bisa; bulan berkoran dilewati',BM.some(x=>x.ym==='202611'&&x.n>0&&!x.kunci)&&RK.kena.length===1&&KV.terkunci(dK,'Ditalangi','202611')&&KVL.bulanManual(dK,'Ditalangi','2026').find(x=>x.ym==='202611').kunci&&KVT.rencanaHapus(dK,[kx]).lewat.kunci===1&&tolak(()=>KVL.rencanaTalangan(dK,{tgl:'2026-11-22',pinj:'PJ001',baris:[{angId:'A05',jml:100}]}))&&tolak(()=>KVL.rencanaKelompok(dK,[kx],KVL.kelompokK(kx.id)==='B'?'H':'B'))&&KVL.susunTalangan(dK,{ubah:[],tambah:[],hapusBaris:[]}).ubah.length===0&&RU.R.hapusBaris.length===1&&!KV.terkunci(dU,'Ditalangi','202611')&&RB.kena.length===0&&RB.lewat.length===1,JSON.stringify([BM,RK.kena,RB]));
      }
      // E3k ubah massal Pinjaman & kategori pinjaman
      { const t0=dG.trx.find(t=>t.pos==='Keluar'&&!t.pindah&&!t.idPinjaman&&t.akun!=='Ditalangi'&&!KV.terkunci(dG,t.akun,t.rekon)&&!MZ.subjPinjaman(dG.angBy[t.angId]||{})), tl=dG.trx.find(t=>t.akun==='Ditalangi'&&t.pos==='Keluar');
        const H=KVT.rencanaMassal(dG,[t0,tl],'pinj',{pinj:'PJ001'}), dM=MZ.bangun(MZ.terapkanLokal(rG,H.R)), t1=dM.trx.find(t=>t._r===t0._r), a1=dM.angBy[t1.angId];
        const s0=KVL.hitung(dG,dG.pinj[0],'2026-12-31'), s1=KVL.hitung(dM,dM.pinj[0],'2026-12-31');
        const H2=KVT.rencanaMassal(dM,[t1],'pinj',{pinj:''}), t2=MZ.bangun(MZ.terapkanLokal(MZ.terapkanLokal(rG,H.R),H2.R)).trx.find(t=>t._r===t0._r);
        const aB=dM.ang.find(a=>MZ.subjPinjaman(a)&&MZ.jenisPinjaman(a)==='Hutang'&&a.pos==='Keluar'), H3=KVT.rencanaMassal(dG,[t0],'subjek',{angId:aB.id,pinj:'PJ001'}), H4=KVT.rencanaMassal(dM,[t1],'subjek',{angId:t0.angId});
        const v3=(H3.R.ubah.find(u=>u.kolom==='Id Pinjaman')||{}).baru, v4=(H4.R.ubah.find(u=>u.kolom==='Id Pinjaman')||{}).baru;
        cek('E3k massal Pinjaman: subjek ikut jadi Bayar hutang, sisa berkurang; Ditalangi dilewati; lepas = tanpa tautan; ganti kategori ke subjek pinjaman → tertaut, ke kategori biasa → lepas',H.n===1&&H.lewat.subjek===1&&t1.idPinjaman==='PJ001'&&MZ.subjPinjaman(a1)&&a1.pos==='Keluar'&&s1.sisa===s0.sisa-t0.bersih&&!t2.idPinjaman&&v3==='PJ001'&&v4==='',JSON.stringify([H.n,H.lewat,t1.idPinjaman,a1&&a1.subj,s1.sisa-s0.sisa,v3,v4]));
      }
    }
    const csvM='Tanggal;Akun;Arah;Kategori;Jumlah;Merchant;Keterangan\n2026-12-03;TTP 4321;Keluar;Makan online;45.000;Warung;makan siang\n2026-10-05;BCA 5142;Keluar;Listrik;1.550.000;;\n2026-12-04;BCA 5142;Bayar;Air;1;;\n';
    H=KVX.periksa(dE,'manual',KVX.baca(dE,'manual',csvM));
    cek('E4 catatan manual: baris tampungan siap, baris yang mirip koran diberi peringatan, arah salah ditolak',H[0].ok&&!H[0].awas&&H[1].ok&&/koran/.test(H[1].awas)&&/arah/.test(H[2].e.join()),JSON.stringify(H.map(o=>[o.ok,o.awas,o.e])));
    const rM=MZ.terapkanLokal(rE,KVX.rencana(dE,'manual',[H[0]]).R), dM=MZ.bangun(rM);
    cek('E4b catatan manual tersimpan dengan merchant & keterangan; impor ulang = sudah tercatat',dM.trx.some(t=>t.akun==='TTP 4321'&&t.jml===4500000&&t.merch==='Warung'&&t.ket==='makan siang')&&KVX.periksa(dM,'manual',KVX.baca(dM,'manual',csvM))[0].sudah==='sudah tercatat');
    const csvR='Grup;Tanggal;Akun;Kategori;Jumlah;Merchant;Keterangan\nA;2026-10-05;BCA 5142;Listrik;1.000.000;PLN;token Okt\nA;2026-10-05;BCA 5142;Air;550.000;PDAM;\n;2026-10-06;BCA 5142;Air;777.000;;\n';
    H=KVX.periksa(dM,'rincian',KVX.baca(dM,'rincian',csvR)); const kvOkt=H[0].koran&&H[0].koran.kv;
    cek('E5 rincian: grup A ketemu transaksi koran 5 Okt 1.550.000; baris tanpa pasangan ditolak',H[0].ok&&H[1].ok&&kvOkt&&H[0].koran.jml===155000000&&/tidak ada transaksi koran/.test(H[2].e.join()),JSON.stringify(H.map(o=>[o.ok,o.e])));
    const rR=MZ.terapkanLokal(rM,KVX.rencana(dM,'rincian',H.slice(0,2)).R), dR=MZ.bangun(rR), gR=dR.trx.filter(t=>t.kvId===kvOkt).sort((a,b)=>a._r-b._r);
    cek('E5b rincian diterapkan: 2 pecahan dengan merchant & keterangan sendiri, total tetap = koran; impor ulang = sudah sesuai',gR.length===2&&gR[0].angId==='A03'&&gR[0].merch==='PLN'&&/token Okt/.test(gR[0].ket)&&gR[1].merch==='PDAM'&&gR.reduce((x,t)=>x+t.jml,0)===155000000&&KVX.periksa(dR,'rincian',KVX.baca(dR,'rincian',csvR))[0].sudah==='sudah sesuai'&&KVB.cek(dR).find(c=>c.id==='nominal').ok,JSON.stringify(gR.map(t=>[t.angId,t.jml,t.merch,t.ket])));
    cek('E6 template & daftar: judul sesuai, contoh terbaca ulang',['talangan','manual','rincian'].every(j=>{const B=KVX.baca(d,j,KVX.tulisCsv(KVX.template(d,j)));return B.length>=2&&KVX.periksa(d,j,B).every(o=>!o.e.some(e=>/kategori|tanggal|jumlah/.test(e)));})&&KVX.daftar(d).some(r=>r[0]==='Kategori'&&r[1]==='Rumah › Utilitas › Listrik'));
    cek('E7 kolom wajib hilang → pesan jelas',(()=>{try{KVX.baca(d,'manual','Tanggal;Jumlah\n2026-01-01;5');return false;}catch(e){return /Kolom Akun, Kategori/.test(e.message);}})()); }
  // E8 tanggal panjang (Excel Inggris/Indonesia), bulan saja, nama kategori dengan "/", salah ketik, objek baru, kategori kosong ditebak, isian dari pratinjau
  { const r8=MZ.terapkanLokal(rr,{ubah:[],hapusBaris:[],tambah:[{sheet:'Anggaran',values:{'Anggaran Id':'A08',Pos:'Keluar',Kategori:'Transportasi',Subkategori:'Kendaraan Pribadi',Subjek:'BBM / Charging',Kelompok:'Biasa'}},{sheet:'Anggaran',values:{'Anggaran Id':'A09',Pos:'Keluar',Kategori:'Keuangan',Subkategori:'Biaya Non Rutin Bank',Subjek:'Denda Keterlambatan',Kelompok:'Biasa'}}]}); let d8=MZ.bangun(r8); const r8b=MZ.terapkanLokal(r8,{ubah:[],hapusBaris:[],tambah:[KVT.baris(d8,{tgl:'2026-10-02',akun:'TTP 4321',pos:'Keluar',jml:10000000,angId:'A03',merch:'PLN'})]}); d8=MZ.bangun(r8b);
    const ti=KVX.tglInfo('Jan 2026'), k=(x)=>{const r=KVX.kategori(d8,x,'Keluar');return (r.a?r.a.id:'E')+'|'+(r.catatan||r.e||'');};
    cek('E8 tanggal: "Saturday, 24 January 2026", "Sabtu, 24 Januari 2026", "January 24, 2026"; "Jan 2026" = tanggal 1 ditandai',KVX.tgl('Saturday, 24 January 2026')==='2026-01-24'&&KVX.tgl('Sabtu, 24 Januari 2026')==='2026-01-24'&&KVX.tgl('January 24, 2026')==='2026-01-24'&&ti.tgl==='2026-01-01'&&ti.kira&&KVX.tgl('Jan 2026')==='',JSON.stringify(ti));
    cek('E8b kategori: "BBM / Charging" satu nama, salah ketik "ransportasi"/"Keterlambata" dibaca dengan catatan, objek baru → subjek',k('Transportasi > Kendaraan Pribadi > BBM / Charging').startsWith('A08|')&&/^A08\|dibaca/.test(k('ransportasi > Kendaraan Pribadi > BBM / Charging'))&&/^A09\|dibaca/.test(k('Keuangan › Biaya Non Rutin Bank › Denda Keterlambata'))&&/^A03\|objek "Token" belum ada/.test(k('Rumah > Utilitas > Listrik > Token')),[k('ransportasi > Kendaraan Pribadi > BBM / Charging'),k('Rumah > Utilitas > Listrik > Token')].join(' ; '));
    const csv='Tanggal;Ditalangi oleh;Kategori;Jumlah;Merchant;Keterangan\nJan 2026;Hutang kerabat;;300.000;PLN;\nSaturday, 24 January 2026;Hutang kerabat;Tidak Ada;100.000;;\n';
    const B=KVX.baca(d8,'talangan',csv); let H=KVX.periksa(d8,'talangan',B);
    cek('E8c kategori kosong ditebak dari merchant (riwayat PLN → Listrik), kategori tak dikenal ditandai perlu dipilih',H[0].ok&&H[0].a.id==='A03'&&H[0].cat.some(c=>/ditebak/.test(c))&&H[0].cat.some(c=>/hanya bulan/.test(c))&&!H[1].ok&&H[1].perluKat,JSON.stringify(H.map(o=>[o.ok,o.a&&o.a.id,o.cat,o.e])));
    H=KVX.periksa(d8,'talangan',B,{[B[1].no]:{angId:'A04',tgl:'2026-01-20'}});
    cek('E8d isian dari pratinjau (kategori & tanggal) membuat baris siap',H[1].ok&&H[1].a.id==='A04'&&H[1].tgl==='2026-01-20'); }
  // L10 hapus pinjaman: tanda dilepas di transaksi & penerima
  const Hh=KVL.rencanaHapusPinjaman(d,'PJ001'); const rH=MZ.terapkanLokal(rr,Hh.R), dH=MZ.bangun(rH);
  cek('L10 hapus pinjaman: transaksi tetap, tanda & Id Pinjaman penerima dilepas',!dH.pinj.length&&!dH.trx.some(t=>t.idPinjaman)&&dH.trx.length===d.trx.length&&KVL.penerima(dH).every(x=>!x.pinj));
  // L13 ringkasan & privasi
  cek('L13 ringkasan memuat pinjaman & penerima, tanpa nama',/pinjaman: hutang 1/.test(KVL.ringkas(d))&&!/Kerabat|Isi dompet/.test(KVL.ringkas(d)));
  const sb=require('path').dirname(process.argv[1]); cek('L13b tidak ada nama pribadi di sumber Pinjaman',['kvl.js','ui-l.js'].every(f=>!/\b(erna|fadhil|hasan|amira)\b/i.test(fs.readFileSync(sb+'/'+f,'utf8'))));
  // L14 titipan → pokok awal: saldo akhir bulan sebelum tanggal mulai
  const s=MZ.saldo(d,MZ.rekonList(d).slice().sort()), dt=KVL.dariTitipan(d,s,'TTP 4321','2026-10-01');
  cek('L14 dari akun titipan: saldo awal −5jt + pindah Sep (tidak ada) → hutang 5jt',dt.jenis==='Hutang'&&dt.pokok===500000000,JSON.stringify(dt)); }
cek('W1 jarak hari kerja: Kamis 24 Des → Senin 28 Des = 1 (libur & akhir pekan dilewati)',KV.jarak('2026-12-24','2026-12-28')===1&&KV.jarak('2026-12-28','2026-12-24')===1&&KV.jarak('2026-09-10','2026-09-10')===0&&KV.jarak('2026-09-07','2026-09-10')===3&&KV.jarak('2026-09-11','2026-09-14')===1);

// H1–H5 Beranda: rangkuman dari mesin yang sudah ada (anggaran, tagihan, pinjaman, koran per akun)
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).slice()]); if(!r.values.Tagihan) r.values.Tagihan=[['Id Paket','Nama Paket','Cara','Akun Tujuan','Kata Kunci','Anggaran Id','Jumlah','Hari','Aktif']];
  const rw=(n,o)=>r.values[n][0].map(h=>o[h]!=null?o[h]:'');
  r.values.Akun.push(rw('Akun',{Akun:'BCA 8260',Tipe:'Bank','Saldo Awal':5000000,'Tanggal Saldo Awal':'2026-11-01',Urutan:1}));
  r.values.Akun.push(rw('Akun',{Akun:'Ditalangi',Tipe:'Tampungan','Saldo Awal':0,Urutan:9}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'POS1',Pos:'Keluar',Kategori:'Belanja',Kelompok:'Pos',Dec:1000000}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'A1',Pos:'Keluar',Kategori:'Belanja',Subkategori:'Harian',Subjek:'Harian',Kelompok:'Biasa'}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'A2',Pos:'Keluar',Kategori:'Rumah',Subkategori:'Utilitas',Subjek:'Listrik',Kelompok:'Tagihan',Dec:500000}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'A3',Pos:'Keluar',Kategori:'Rumah',Subkategori:'Utilitas',Subjek:'Air',Kelompok:'Tagihan',Dec:100000}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'L1',Pos:'Keluar',Kategori:'Keuangan',Subkategori:'Pinjaman',Subjek:'Bayar hutang',Kelompok:'Di luar'}));
  r.values.Tagihan.push(['PK1','Listrik','','','','A2',500000,10,'']); r.values.Tagihan.push(['PK2','Air','','','','A3',100000,22,'']);
  r.values.Pinjaman.push(rw('Pinjaman',{'Id Pinjaman':'PJ1',Nama:'Hutang keluarga','Jenis (Hutang/Piutang)':'Hutang','Pokok Awal':1000000,'Tgl Mulai':'2026-11-25',Akun:'BCA 8260'}));
  const tr=(o)=>r.values.Transaksi.push(rw('Transaksi',Object.assign({'Bulan Rekon':'202612','Bulan Transaksi':'202612',Akun:'BCA 8260',Pos:'Keluar'},o,{'Jumlah Bersih':o.Jumlah})));
  tr({Id:'T1',Tanggal:'2026-12-01','Anggaran Id':'A1',Kategori:'Belanja',Subjek:'Harian',Jumlah:1200000});
  tr({Id:'T2',Tanggal:'2026-12-02','Anggaran Id':'L1',Kategori:'Keuangan',Subjek:'Bayar hutang',Jumlah:200000,'Id Pinjaman':'PJ1'});
  tr({Id:'T3',Tanggal:'2026-12-03','Anggaran Id':'A1',Kategori:'Belanja',Subjek:'Harian',Jumlah:100000,Akun:'Ditalangi','Id Pinjaman':'PJ1'});
  const d=MZ.bangun(r), real=MZ.realisasi(d), kini='2026-12-20';
  const h=KVH.hari('202612',kini); cek('H1 hari bulan anggaran Des (25 Nov–24 Des): hari ke-26 dari 30, 5 hari lagi; Jan bukan bulan berjalan',h&&h.total===30&&h.ke===26&&h.lagi===5&&KVH.hari('202701',kini)===null,JSON.stringify(h));
  const ag=KVH.anggaran(d,real,'202612',kini); cek('H2 anggaran: Belanja lewat (1,2jt dari 1jt) di urutan pertama, tanpa jatah/hari karena sisa minus',ag.kat[0].kat==='Belanja'&&ag.kat[0].st==='lewat'&&ag.lewat.length===1&&ag.jatah===(ag.sisa>0?Math.floor(ag.sisa/5):0),JSON.stringify(ag.kat.map(k=>[k.kat,k.st,k.re,k.ang])));
  const tg=KVH.tagihan(d,real,'202612',kini), lw=tg.ingat.find(o=>o.nama==='Listrik'), ai=tg.ingat.find(o=>o.nama==='Air');
  cek('H3 tagihan: Listrik (tgl 10) lewat tempo di atas, Air (tgl 22) dua hari lagi masuk pengingat',tg.nBelum===2&&lw&&lw.st==='lewat'&&ai&&ai.hari===2&&tg.ingat[0].nama==='Listrik',JSON.stringify(tg.ingat.map(o=>[o.nama,o.st,o.tempo,o.hari])));
  const tg2=KVH.tagihan(d,real,'202612','2026-12-05'); cek('H3b 5 Des: Listrik 5 hari lagi masuk, Air (17 hari lagi) belum',tg2.ingat.length===1&&tg2.ingat[0].nama==='Listrik'&&tg2.nanti===1,JSON.stringify(tg2.ingat.map(o=>[o.nama,o.hari])));
  const pj=KVH.pinjaman(d,'202612',kini); cek('H4 pinjaman: sisa 800rb, dibayar Des 200rb, talangan Des 100rb (biaya Ditalangi bukan pembayaran)',pj.sisaHut===80000000&&pj.bayar===20000000&&pj.talangan===10000000&&pj.nTalangan===1&&pj.L.length===1,JSON.stringify(pj));
  const docs=[{akun:'BCA 8260',rekon:'202610',akhir:'2026-10-31',status:'dikunci'},{akun:'BCA 8260',rekon:'202611',akhir:'2026-11-30',status:'lengkap'},{akun:'Ditalangi',rekon:'202609',akhir:'2026-09-30',status:'lengkap'}];
  // E9 CSV talangan satu pinjaman: ekspor → impor ulang = semua sama, duplikat diusulkan dihapus; ubah/hapus/tambah di file → disamakan
  { const R1=KVL.rencanaTalangan(d,{baris:[{tgl:'2026-12-05',pinj:'PJ1',angId:'A1',jml:10000000,ket:'SPP'},{tgl:'2026-12-06',pinj:'PJ1',angId:'A1',jml:20000000},{tgl:'2026-12-07',pinj:'PJ1',angId:'A2',jml:30000000,merch:'PLN'}]}).R;
    let rr=MZ.terapkanLokal(r,R1); let dd=MZ.bangun(rr); rr=MZ.terapkanLokal(rr,KVL.rencanaTalangan(dd,{baris:[{tgl:'2026-12-06',pinj:'PJ1',angId:'A1',jml:20000000}]}).R); dd=MZ.bangun(rr);
    const pj=dd.pinj[0], biaya=(x)=>x.trx.filter(t=>KVL.biayaTlg(t)&&t.idPinjaman==='PJ1'), csv=KVX.tulisCsv(KVX.csvTalangan(dd,biaya(dd),pj));
    const H0=KVX.periksa(dd,'talangan',KVX.baca(dd,'talangan',csv,{pinj:'PJ1'}),{},{pinj:'PJ1'});
    cek('E9 ekspor satu pinjaman (baris # di atas, termasuk duplikat) → impor ulang: 5 baris sama, tidak ada yang dihapus',H0.length===5&&H0.every(o=>o.sudah==='sama')&&H0.hapus.length===0,JSON.stringify(H0.map(o=>[o.no,o.sudah,o.baru,o.e])));
    // file hanya memuat satu baris 6 Des (duplikat dibuang di Excel), 7 Des jumlahnya diubah, 5 Des dihapus, baris baru 8 Des
    const L=csv.split('\r\n'), kep=L.filter(x=>/^"?#|^Tanggal/.test(x)), dt=L.filter(x=>/^\d/.test(x)), c6=dt.find(x=>x.startsWith('06/12')), c7=dt.find(x=>x.startsWith('07/12')).replace(',300000,',',350000,');
    const csv2=kep.concat([c6,c7,'08/12/2026,,,Belanja › Harian › Harian,baru,400000,,Hutang baru']).join('\n');
    const H=KVX.periksa(dd,'talangan',KVX.baca(dd,'talangan',csv2,{pinj:'PJ1'}),{},{pinj:'PJ1'});
    cek('E9b file diubah: 1 sama, 1 diubah (jumlah), 1 baru; 3 tidak ada di file (3 Des, 5 Des, duplikat 6 Des ditandai duplikat)',H.filter(o=>o.sudah==='sama').length===1&&H.filter(o=>o.ubah).length===1&&/jumlah/.test(H.find(o=>o.ubah).ubah[0])&&H.filter(o=>o.baru).length===1&&H.hapus.length===3&&H.hapus.filter(x=>x.dobel).length===1,JSON.stringify([H.map(o=>[o.sudah,o.ubah,o.baru,o.e]),H.hapus.map(x=>[x.t.tgl,x.dobel])]));
    const d2=MZ.bangun(MZ.terapkanLokal(rr,KVX.rencana(dd,'talangan',H.filter(o=>o.ok),{pinj:'PJ1',hapus:H.hapus.map(x=>x.t)}).R)), B2=biaya(d2), M2=d2.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Masuk'&&t.idPinjaman==='PJ1');
    cek('E9c diterapkan: biaya = isi file (6 Des 200rb, 7 Des 350rb, 8 Des 400rb), Terima = 950rb, saldo Ditalangi 0',B2.length===3&&B2.map(t=>t.tgl+':'+t.jml).sort().join()==='2026-12-06:20000000,2026-12-07:35000000,2026-12-08:40000000'&&M2.reduce((x,t)=>x+t.jml,0)===95000000,JSON.stringify([B2.map(t=>[t.tgl,t.jml]),M2.map(t=>[t.id,t.jml])]));
    cek('E9d baris untuk pinjaman lain di file satu pinjaman → ditolak per baris',(()=>{const d3=MZ.bangun(MZ.terapkanLokal(rr,{ubah:[],hapusBaris:[],tambah:[{sheet:'Pinjaman',values:{'Id Pinjaman':'PJ2',Nama:'Hutang lain','Jenis (Hutang/Piutang)':'Hutang'}}]}));const h=KVX.periksa(d3,'talangan',KVX.baca(d3,'talangan','Tanggal,Ditalangi oleh,Kategori,Jumlah\n01/12/2026,Hutang lain,Harian,5000',{pinj:'PJ1'}),{},{pinj:'PJ1'});return h[0].e.some(e=>/satu file satu pinjaman/.test(e))&&h.hapus.length===0&&h.hapusTunda===5;})()); }
  const kr=KVH.koran(d,docs,kini); cek('H5 koran per akun: BCA sampai 30 Nov, Nov belum dikunci, tidak telat; Ditalangi telat (81 hari)',kr.length===2&&kr[0].akun==='BCA 8260'&&kr[0].sampai==='2026-11-30'&&kr[0].buka.join()==='202611'&&!kr[0].telat&&kr[1].telat&&kr[1].hariLalu===81,JSON.stringify(kr)); }
// G1 koran GoPay tanpa saldo: saldo di sheet Dokumen tidak dibandingkan (hanya jumlah baris); koran bank tetap
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).slice()]); const rw=(n,o)=>H(n).map(h=>o[h]!=null?o[h]:'');
  ['GPY 1770','BCA 9999'].forEach(a=>r.values.Akun.push(rw('Akun',{Akun:a,Tipe:a[0]==='G'?'Tampungan E-wallet':'Bank','Saldo Awal':0,'Tanggal Saldo Awal':'2026-10-01'})));
  [['GPY 1770','GoPay (PDF)'],['BCA 9999','BCA Tabungan (PDF)']].forEach(([a,pola])=>{const id='KV-'+a.replace(' ','')+'-202611';[1,2].forEach(i=>r.values.Konversi.push(rw('Konversi',{'Konversi Item Id':id+'-00'+i,'Id Konversi':id,Akun:a,'Pola Konversi':pola,'Bulan Rekon':'202611',Tanggal:'2026-11-0'+i,Debet:10000})));
    r.values.Dokumen.push(rw('Dokumen',{'Id Dokumen':id,Akun:a,'Pola Konversi':pola,'Bulan Rekon':'202611','Saldo Akhir':-5000,'Jumlah Baris':2,Status:'Terverifikasi'}));});
  const dk=KV.dokumen(MZ.bangun(r)), g=dk.find(x=>x.akun==='GPY 1770'), b=dk.find(x=>x.akun==='BCA 9999');
  cek('G1 GoPay: saldo sambungan beda tetap lengkap (tanpa saldo); bank dengan saldo beda tetap selisih',g.status==='lengkap'&&g.tanpaSaldo&&b.status==='selisih'&&!b.tanpaSaldo,JSON.stringify([g.status,b.status])); }
// C1–C3 pinjaman bercicilan (angka seperti GoPay Pinjam: pokok 12jt, 6 × 2.293.184, tgl 15) · K1 cukup · T1 tren
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).slice()]); r.values.Pinjaman[0]=r.values.Pinjaman[0].concat(['Cicilan','Tenor','Jatuh Tempo']); const rw=(n,o)=>r.values[n][0].map(h=>o[h]!=null?o[h]:'');
  r.values.Akun.push(rw('Akun',{Akun:'BCA 1111',Tipe:'Bank','Saldo Awal':20000000,'Tanggal Saldo Awal':'2026-09-01'}));
  r.values.Akun.push(rw('Akun',{Akun:'KK 2222',Tipe:'Kartu Kredit','Saldo Awal':-1500000,'Tanggal Saldo Awal':'2026-09-01'}));
  [['A1','Keluar','Makan','Luar','Makan',''],['A2','Keluar','Makan','Luar','Kopi',''],['A3','Keluar','Sekolah','SPP','SPP','Anak'],['L1','Keluar','Keuangan','Pinjaman','Bayar hutang',''],['L2','Masuk','Keuangan','Pinjaman','Terima pinjaman',''],['G1','Masuk','Pekerjaan','Gaji','Gaji','']].forEach(([id,pos,kat,sub,subj,obj])=>r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Objek:obj,Kelompok:/^L/.test(id)?'Di luar':'Biasa',Jan:id==='G1'?10000000:'',Dec:id==='G1'?10000000:''})));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'P1',Pos:'Keluar',Kategori:'Makan',Kelompok:'Pos',Dec:3000000}));
  r.values.Pinjaman.push(rw('Pinjaman',{'Id Pinjaman':'PJ1',Nama:'Pinjam GoPay','Jenis (Hutang/Piutang)':'Hutang','Pokok Awal':12000000,'Tgl Mulai':'2026-09-15',Cicilan:2293184,Tenor:6,'Jatuh Tempo':15}));
  let n=0; const tr=(o)=>r.values.Transaksi.push(rw('Transaksi',Object.assign({Id:'T'+(++n),Akun:'BCA 1111',Pos:'Keluar','Bulan Rekon':o.Tanggal.slice(0,7).replace('-',''),'Bulan Transaksi':KV.ymAng(o.Tanggal),'Jumlah Bersih':o.Jumlah},o)));
  tr({Tanggal:'2026-09-15','Anggaran Id':'L2',Pos:'Masuk',Jumlah:11880000,'Id Pinjaman':'PJ1',Subkategori:'Pinjaman',Subjek:'Terima pinjaman'});
  ['2026-10-15','2026-11-15','2026-12-15'].forEach(t=>tr({Tanggal:t,'Anggaran Id':'L1',Jumlah:2293184,'Id Pinjaman':'PJ1',Subkategori:'Pinjaman',Subjek:'Bayar hutang'}));
  // makan: 3 bulan sebelum (Jul–Sep) 1jt/bln, sejak Okt 600rb/bln
  ['2026-07-10','2026-08-10','2026-09-10'].forEach(t=>tr({Tanggal:t,'Anggaran Id':'A1',Jumlah:1000000,Subjek:'Makan'})); ['2026-10-10','2026-11-10','2026-12-10'].forEach(t=>tr({Tanggal:t,'Anggaran Id':'A1',Jumlah:600000,Subjek:'Makan'}));
  tr({Tanggal:'2026-12-02','Anggaran Id':'G1',Pos:'Masuk',Jumlah:4000000,Subjek:'Gaji'});
  let d=MZ.bangun(r); const p=d.pinj[0], jw=KVL.jadwal(d,p,'2026-12-20');
  cek('C1 jadwal: 6 cicilan tgl 15 (Okt 26 – Mar 27), pokok 2jt + bunga & biaya 293.184; 3 dibayar utuh; sisa cicilan 6.879.552 seperti di aplikasi',jw.L.length===6&&jw.L[0].tempo==='2026-10-15'&&jw.L[5].tempo==='2027-03-15'&&jw.L[0].pokok===200000000&&jw.L[0].biaya===29318400&&jw.nBayar===3&&jw.utuh.length===3&&jw.sisaCicilan===687955200,JSON.stringify([jw.L.map(o=>o.tempo),jw.nBayar,jw.utuh.length,jw.sisaCicilan]));
  const h0=KVL.hitung(d,p,'2026-12-20'); cek('C1b pencairan 11,88jt di tgl mulai tidak menambah hutang (sudah = pokok)',h0.cair===1200000000&&h0.sisa===1200000000-3*229318400,JSON.stringify([h0.cair,h0.sisa]));
  { const r4=JSON.parse(JSON.stringify(r)); const ip=r4.values.Pinjaman[0].indexOf('Tgl Mulai'); r4.values.Pinjaman[1][ip]='2025-09-15'; const d4=MZ.bangun(r4), h4=KVL.hitung(d4,d4.pinj[0],'2026-12-20');
    cek('C4 tanggal mulai salah tahun (2025): pencairan 2026 tetap tidak menambah hutang, tercatat sebagai pencairan',h4.cair===1200000000&&h4.cairL.length===1&&h4.sisa===1200000000-3*229318400,JSON.stringify([h4.cair,h4.sisa,h4.cairL.length])); }
  const HC=KVL.rencanaPecahCicilan(d,p,'2026-12-20'), rr=MZ.terapkanLokal(r,HC.R), d2=MZ.bangun(rr), h2=KVL.hitung(d2,d2.pinj[0],'2026-12-20'), jw2=KVL.jadwal(d2,d2.pinj[0],'2026-12-20'), B=d2.ang.find(a=>a.subj==='Bunga & biaya kredit');
  cek('C2 pecah 3 cicilan: subjek Bunga & biaya kredit dibuat (bukan subjek pinjaman), sisa pokok 6jt, tidak ada yang utuh, bunga masuk realisasi',HC.n===3&&B&&!MZ.subjPinjaman(B)&&h2.sisa===600000000&&h2.biaya===3*29318400&&jw2.utuh.length===0&&jw2.nBayar===3&&MZ.realisasi(d2)[B.id]['202612']===29318400,JSON.stringify([HC.n,h2.sisa,h2.biaya,jw2.nBayar]));
  cek('C3 rencana pinjaman bercicilan: tanpa pokok/tanggal ditolak; cicilan × kali < pokok ditolak',(()=>{try{KVL.rencanaPinjaman(d,null,{nama:'X',jenis:'Hutang',cicilan:100,tenor:3});return false;}catch(e){}try{KVL.rencanaPinjaman(d,null,{nama:'X',jenis:'Hutang',pokok:1000000,tgl:'2026-01-01',cicilan:100,tenor:3});return false;}catch(e){return /lebih kecil/.test(e.message);}})());
  { const r5=JSON.parse(JSON.stringify(r)); r5.values.Pinjaman[0].push('Penyedia'); r5.values.Pinjaman[1].push('GoPay Pinjam'); const ip=r5.values.Pinjaman[0];
    r5.values.Pinjaman.push(ip.map(h=>({'Id Pinjaman':'PJ2',Nama:'GoPay Pinjam 2','Jenis (Hutang/Piutang)':'Hutang','Pokok Awal':3000000,'Tgl Mulai':'2026-11-20',Cicilan:600000,Tenor:6,'Jatuh Tempo':20,Penyedia:'GoPay Pinjam'})[h]??''));
    r5.values.Pinjaman.push(ip.map(h=>({'Id Pinjaman':'PJ3',Nama:'Kerabat','Jenis (Hutang/Piutang)':'Hutang','Pokok Awal':5000000,'Tgl Mulai':'2026-10-01'})[h]??''));
    // uang masuk biasa (tercatat Gaji) yang ternyata pencairan
    r5.values.Transaksi.push(r5.values.Transaksi[0].map(h=>({Id:'TC',Tanggal:'2026-11-20',Akun:'BCA 1111',Pos:'Masuk','Anggaran Id':'G1',Kategori:'Pekerjaan',Subjek:'Gaji',Jumlah:2940000,'Jumlah Bersih':2940000,'Bulan Rekon':'202611','Bulan Transaksi':'202611'})[h]??''));
    const d5=MZ.bangun(r5), S5=KVL.semua(d5,'2026-12-20'), G5=KVL.penyediaL(d5,S5,'2026-12-20'), c=KVL.calonCair(d5,'');
    cek('N1 dua sistem: 2 cicilan satu penyedia (GoPay Pinjam), kerabat tanpa bunga; total cicilan/bln & sisa per penyedia; calon pencairan = uang masuk tanpa tanda',KVL.sistem(d5.pinj.find(x=>x.id==='PJ3'))==='biasa'&&G5.length===1&&G5[0].nama==='GoPay Pinjam'&&G5[0].L.length===2&&G5[0].cicilan===229318400+60000000&&c.some(t=>t.id==='TC')&&!c.some(t=>t.idPinjaman),JSON.stringify([G5.map(g=>[g.nama,g.L.length,g.cicilan,g.sisa])]));
    const R5=KVL.rencanaCair(d5,d5.trx.find(t=>t.id==='TC'),'PJ2'), d6=MZ.bangun(MZ.terapkanLokal(r5,R5)), tc=d6.trx.find(t=>t.id==='TC');
    cek('N2 pencairan dipilih: transaksi ditandai pinjaman, subjek jadi Terima pinjaman (tidak terhitung pemasukan), hutang tidak bertambah',tc.idPinjaman==='PJ2'&&MZ.subjPinjaman(d6.angBy[tc.angId])&&KVL.hitung(d6,d6.pinj.find(x=>x.id==='PJ2'),'2026-12-20').sisa===300000000,JSON.stringify([tc.idPinjaman,tc.subj,KVL.hitung(d6,d6.pinj.find(x=>x.id==='PJ2'),'2026-12-20').sisa]));
    const R7=KVL.rencanaPinjaman(d5,'PJ2',{nama:'GoPay Pinjam 2',jenis:'Hutang',sistem:'biasa',pokok:300000000,tgl:'2026-11-20',akun:'',ket:'',penyedia:'GoPay Pinjam',cicilan:60000000,tenor:6,hariT:20});
    cek('N3 diubah ke tanpa bunga: Cicilan, Tenor, Jatuh Tempo, Penyedia dikosongkan',['Cicilan','Tenor','Jatuh Tempo','Penyedia'].every(k=>R7.ubah.some(u=>u.kolom===k&&u.baru==='')),JSON.stringify(R7.ubah.map(u=>[u.kolom,u.baru]))); }
  const kini='2026-12-20', ag=KVH.anggaran(d2,MZ.realisasi(d2),'202612',kini), tg=KVH.tagihan(d2,MZ.realisasi(d2),'202612',kini), ck=KVH.cukup(d2,MZ.realisasi(d2),'202612',2000000000,150000000,ag,tg);
  cek('K1 cukup: kas 20jt − kartu 1,5jt − sisa anggaran Makan 2,4jt + gaji ditunggu 6jt = 22,1jt; cicilan Des sudah dibayar',ck.sisaKat===240000000&&ck.cic===0&&ck.tunggu===600000000&&ck.sisa===2000000000-150000000-240000000+600000000&&ck.cukup,JSON.stringify(ck));
  const yms=['202607','202608','202609','202610','202611','202612'], tn=KVA.tren(d2,MZ.realisasi(d2),yms,'subjek','202610'), mk=tn.L.find(o=>o.nama==='Makan');
  cek('T1 tren subjek Makan: 1jt/bln sebelum Okt, 600rb sejak → −400rb/bln, hemat 1,2jt dalam 3 bulan; objek hanya subjek berobjek',mk.r0===100000000&&mk.r1===60000000&&mk.d===-40000000&&mk.dampak===120000000&&KVA.tren(d2,MZ.realisasi(d2),yms,'objek','202610').L.every(o=>o.nama==='Anak'),JSON.stringify(mk&&[mk.r0,mk.r1,mk.d,mk.dampak])); }
// P8 pembayaran gabungan kartu kredit ↔ GoPay di tanggal yang sama: 1↔3, 3↔1, dan 2↔2 (jumlah sama) berpasangan per potongan
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).slice()]); const rw=(n,o)=>H(n).map(h=>o[h]!=null?o[h]:'');
  [['KK 8058','Kartu Kredit'],['GPY 1770','Tampungan E-wallet']].forEach(([a,t])=>r.values.Akun.push(rw('Akun',{Akun:a,Tipe:t,'Saldo Awal':0,'Tanggal Saldo Awal':'2026-11-01'})));
  [['AK','Keluar'],['AM','Masuk']].forEach(([id,pos])=>r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:'Pindah Akun',Subkategori:'Pindah',Subjek:'Antar akun'})));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'B1',Pos:'Masuk',Kategori:'Lain',Subjek:'Lain-lain'}));
  let n=0; const kv=(akun,tgl,deb,kre,cb,o)=>{const id='KV-'+akun.replace(' ','')+'-'+(++n);r.values.Konversi.push(rw('Konversi',{'Konversi Item Id':id,'Id Konversi':'D-'+akun,Akun:akun,'Bulan Rekon':'202611',Tanggal:tgl,Debet:deb||'',Kredit:kre||'','Catatan Bank':cb}));
    r.values.Transaksi.push(rw('Transaksi',Object.assign({Id:'T'+n,Tanggal:tgl,Akun:akun,Pos:deb?'Keluar':'Masuk',Jumlah:deb||kre,'Jumlah Bersih':deb||kre,'Bulan Rekon':'202611','Bulan Transaksi':'202611','Konversi Item Id':id,'Catatan Bank':cb,'Anggaran Id':deb?'AK':'AM',Kategori:'Pindah Akun','Akun Pindah':deb?'GPY 1770':'KK 8058'},o||{})));};
  // 5 Nov: kartu 1 baris 150rb ↔ GoPay 3 top up 50rb
  kv('KK 8058','2026-11-05',150000,0,'GOPAY TOPUP'); ['a','b','c'].forEach(x=>kv('GPY 1770','2026-11-05',0,50000,'Top Up '+x));
  // 9 Nov: kartu 3 baris (40, 25, 35) ↔ GoPay 1 baris 100rb tercatat pemasukan biasa
  [40000,25000,35000].forEach(v=>kv('KK 8058','2026-11-09',v,0,'GOPAY TOPUP')); kv('GPY 1770','2026-11-09',0,100000,'Top Up GoPay',{'Anggaran Id':'B1',Kategori:'Lain','Akun Pindah':''});
  // 12 Nov: 2 ↔ 2 dengan nominal beda (70+30 ↔ 60+40)
  [70000,30000].forEach(v=>kv('KK 8058','2026-11-12',v,0,'SHOPEEPAY TOPUP')); [60000,40000].forEach(v=>kv('GPY 1770','2026-11-12',0,v,'Top Up'));
  r.values.Dokumen.push(rw('Dokumen',{'Id Dokumen':'D-KK 8058',Akun:'KK 8058','Bulan Rekon':'202611','Tgl Mulai':'2026-11-01','Tgl Akhir':'2026-11-30'}));r.values.Dokumen.push(rw('Dokumen',{'Id Dokumen':'D-GPY 1770',Akun:'GPY 1770','Bulan Rekon':'202611','Tgl Mulai':'2026-11-01','Tgl Akhir':'2026-11-30','Pola Konversi':'GoPay (PDF)'}));
  const d=MZ.bangun(r), B=KVP.periksa(d,KV.pindah(d)), g=B.auto.filter(a=>a.jenis==='gabung'||a.jenis==='pecah');
  cek('P8 tiga tanggal gabungan dikenali (1↔3 boleh lewat pecah lama), tidak ada yang tersisa',g.length===3&&!B.sisa.length,JSON.stringify([B.auto.map(a=>[a.jenis,a.tgl]),B.sisa.map(s=>[s.t.tgl,s.sebab])]));
  const r2=MZ.terapkanLokal(r,KVS.rencana(d,B.auto).R), d2=MZ.bangun(r2), P=d2.trx.filter(t=>t.pindah), byId={}; P.forEach(t=>(byId[t.idPindah]=byId[t.idPindah]||[]).push(t));
  const ok=Object.values(byId).every(L=>L.length===2&&L[0].jml===L[1].jml&&L[0].akun!==L[1].akun), B2=KVP.periksa(d2,KV.pindah(d2));
  cek('P8b sesudah diterapkan: tiap Id Pindah tepat 2 baris bernominal sama, total per akun tetap, pemasukan 9 Nov jadi pindah, periksa ulang bersih',ok&&!B2.auto.length&&!B2.sisa.length&&d2.trx.filter(t=>t.akun==='GPY 1770').reduce((s,t)=>s+t.jml,0)===35000000&&d2.trx.filter(t=>t.akun==='KK 8058').reduce((s,t)=>s+t.jml,0)===35000000,JSON.stringify([Object.values(byId).map(L=>L.map(t=>t.akun.slice(0,3)+':'+t.jml/100)),B2.auto.length,B2.sisa.length]));
  const S1=KVS.susun(r), r3=MZ.terapkanLokal(r,S1.R), S2=KVS.susun(r3), ck=KVB.cek(MZ.bangun(r3)), pv=KV.pindah(MZ.bangun(r3));
  cek('P8c lewat mesin Susun: hasil sama, susun kedua 0 perubahan, cek otomatis pindah lolos, status pindah semua lengkap',S1.info.gabung>=2&&!S2.R.ubah.length&&!S2.R.tambah.length&&!S2.R.hapusBaris.length&&pv.every(x=>x.status==='lengkap')&&ck.every(c=>c.ok),JSON.stringify([S1.info,S2.R.ubah.length,S2.R.tambah.length,pv.filter(x=>x.status!=='lengkap').map(x=>[x.status,x.kKeluar&&x.kKeluar.akun]),JSON.stringify(ck).slice(0,300)])); }
// Z. penjaga struktur (Rapikan 21 Des): Id Pindah berisi nilai hanya ditulis di kvs.js; tulis() hanya dibungkus di jalur.js
{ const path=require('path'), dir=path.join(path.dirname(process.argv[2]),'sumber'), fs2=require('fs'), L=fs2.existsSync(dir)?fs2.readdirSync(dir).filter(f=>/^(kv|ui|jalur).*\.js$/.test(f)):[];
  const nakal=[]; L.filter(f=>f!=='kvs.js').forEach(f=>fs2.readFileSync(path.join(dir,f),'utf8').split('\n').forEach((l,i)=>{ if(/'Id Pindah': (id|MZ\.uid|s\.idPindah|t\.idPindah \|\|)/.test(l)) nakal.push(f+':'+(i+1)); }));
  cek('Z1 Id Pindah pasangan hanya ditulis di kvs.js (aksi lain menyimpan keputusan atau memanggil KVS)',L.length>0&&!nakal.length,nakal.join(' '));
  const bungkus=[]; L.forEach(f=>{ if(/\btulis\s*=\s*function|const tulis0\s*=\s*tulis/.test(fs2.readFileSync(path.join(dir,f),'utf8'))) bungkus.push(f); });
  cek('Z2 tulis() tidak dibungkus di berkas mana pun (langkah tambahan masuk JALUR)',!bungkus.length,bungkus.join(' ')); }
console.log('lulus',ok,'gagal',fail);
