/* uji-logika · koran tumpang tindih / CSV sebagian
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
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
