const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const sc=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx={console,crypto:require('crypto').webcrypto,TextEncoder,TextDecoder,module:undefined};vm.createContext(ctx);
vm.runInContext(sc[0]+'\n'+sc[1]+'\nthis.MZ=MZ;this.IMPOR=IMPOR;this.KV=KV;this.IMPB=IMPB;',ctx);
const {MZ,IMPOR,KV}=ctx; let ok=0,fail=0; const cek=(n,c)=>{if(c)ok++;else{fail++;console.log('GAGAL:',n);}};
const H=(n)=>MZ.SCHEMA[n];
const raw={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>raw.values[n]=[H(n).slice()]);
const row=(n,o)=>H(n).map(h=>o[h]!=null?o[h]:'');
raw.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':1000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
raw.values.Akun.push(row('Akun',{Akun:'DBS KK 8058',Tipe:'Kartu Kredit','Saldo Awal':-200000,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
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
// 5. kunci per akun-bulan
let K=KV.rencanaKunci(D4,'KV-BCA5142-202609',true,'2026-12-13 11:00'); let raw5=MZ.terapkanLokal(raw4,K.R),D5=MZ.bangun(raw5);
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
// 8. saldo dari koran
let sal=MZ.saldo(D6,['202609','202610']); console.log('saldo shape',JSON.stringify(sal).slice(0,300));
let B=KV.baris(D6,'KV-BCA5142-202609'); cek('saldo berjalan akhir = saldo akhir',B.rows[B.rows.length-1].saldo===120000000);
let ks=KV.kisi(D6); cek('kisi 2 akun',ks.akun.length===2&&ks.sel['DBS KK 8058']['202610'].status==='kosong');
console.log('lulus',ok,'gagal',fail);
