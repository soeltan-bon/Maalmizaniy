/* uji-logika · satu transfer dibayarkan ke beberapa baris
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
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
