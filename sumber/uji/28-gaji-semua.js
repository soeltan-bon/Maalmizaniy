
/* ===== awal bulan ikut gaji: semua transaksi ikut, bulan pilihan bertahan · biaya transfer di kategori baru ===== */
{
  const v={}; Object.keys(MZ.SCHEMA).forEach(n=>v[n]=[H(n).filter(h=>h!=='Bulan Dipilih')]); const P=(n,o)=>v[n].push(v[n][0].map(h=>o[h]!=null?o[h]:'')), pos=(a)=>a==='A1'?'Masuk':'Keluar';
  P('Akun',{Akun:'BCA 1',Tipe:'Bank',Aktif:'Ya'}); const B={}; MZ.MON.forEach(m=>{B[m]=500;});
  [['A1','Masuk','Pekerjaan','Gaji Pokok','Biasa'],['A2','Keluar','Belanja','Kafe','Biasa'],['A3','Keluar','Utilitas','Listrik','Tagihan'],['A4','Keluar','Utilitas','Internet','Tagihan']].forEach(([i,p,k,s,l])=>P('Anggaran',Object.assign({'Anggaran Id':i,Pos:p,Kategori:k,Subjek:s,Kelompok:l},l==='Tagihan'?B:{})));
  const T=(id,t,a,j)=>P('Transaksi',{Id:id,Tanggal:t,'Bulan Rekon':t.slice(0,7).replace('-',''),'Bulan Transaksi':KV.ymTetap(t),Akun:'BCA 1','Anggaran Id':a,Pos:pos(a),Kategori:'x',Subjek:a==='A1'?'Gaji Pokok':'y',Jumlah:j,'Jumlah Bersih':j});
  ['2026-11-25','2026-12-23','2027-01-25'].forEach((t,i)=>{ T('g'+i,t,'A1',9000); T('l'+i,t,'A3',500); T('b'+i,t,'A2',70); });   // gaji, listrik, belanja di hari yang sama
  ['2026-11-24','2026-12-24','2027-01-24'].forEach((t,i)=>T('i'+i,t,'A4',500));                                                // internet: debit otomatis tanggal 24
  let raw={values:v,formulas:{}}; const d0=MZ.bangun(raw), G0=KV.GAJI, tx=(d,i)=>d.trx.find(t=>t.id===i), jml=(d,ym,p,a)=>d.trx.filter(t=>t.bln===ym&&t.pos===p&&(!a||t.angId===a)).reduce((s,t)=>s+t.bersih/100,0);
  const simpan=(d,V,id,ub)=>{ const R={ubah:Object.keys(ub).map(k=>({sheet:'Transaksi',row:tx(d,id)._r,kolom:k,lama:'',baru:ub[k]})),tambah:[],hapusBaris:[]}; KV.simpanTetap(d,R); KV.simpanTetap(d,R);
    let x=V; if(R.ubah.some(u=>u.kolom==='Bulan Dipilih')&&!V.values.Transaksi[0].includes('Bulan Dipilih')) x={values:Object.assign({},V.values,{Transaksi:[V.values.Transaksi[0].concat('Bulan Dipilih')].concat(V.values.Transaksi.slice(1))}),formulas:{}}; return [MZ.terapkanSheet(x,R,null),R]; };
  KV.GAJI=KV.petaGaji(d0); try {
    const d=MZ.bangun(raw);
    cek('GS1 gaji 23 Des: gaji, belanja, dan tagihan hari itu semua masuk Januari; tidak ada yang dobel',jml(d,'202612','Masuk')===9000&&jml(d,'202701','Masuk')===9000&&jml(d,'202612','Keluar','A3')===500&&jml(d,'202701','Keluar','A3')===500&&tx(d,'b1').bln==='202701');
    const sb=KVA.salahBulan(d,'2027-01-26',{}).map(u=>u.t.id+'>'+u.ke).join(); cek('GS2 debit otomatis 24 Des jadi dua kali di Januari → diusulkan kembali ke Desember',sb==='i1>202612',sb);
    let [r1,R1]=simpan(d,raw,'i1',{'Bulan Transaksi':'202612'}), e=MZ.bangun(r1); cek('GS3 bulan yang dipilih bertahan walau sama dengan aturan 25–24; yang lain tidak ikut',tx(e,'i1').bln==='202612'&&tx(e,'i1').blnPilih&&tx(e,'l1').bln==='202701'&&!KVA.salahBulan(e,'2027-01-26',{}).length,JSON.stringify(R1.ubah));
    let [r2]=simpan(e,r1,'i1',{Keterangan:'x'}); cek('GS4 mengubah isian lain tidak melepas bulan pilihan',tx(MZ.bangun(r2),'i1').bln==='202612');
    let [r3]=simpan(e,r1,'i1',{'Bulan Transaksi':'202701'}), f=MZ.bangun(r3); cek('GS5 kembali ke bulan gaji: tanda dilepas, sheet kembali 25–24',tx(f,'i1').bln==='202701'&&!tx(f,'i1').blnPilih&&tx(f,'i1').blnS==='202612');
    let [r4]=simpan(d,raw,'b1',{'Bulan Transaksi':'202611'}); cek('GS6 bulan lain sama sekali tetap disimpan apa adanya',tx(MZ.bangun(r4),'b1').bln==='202611');
    KV.GAJI=null; cek('GS7 mode dimatikan: semua kembali 25–24, pilihan tetap',tx(MZ.bangun(r1),'l1').bln==='202612'&&tx(MZ.bangun(r1),'i1').bln==='202612'&&tx(MZ.bangun(r4),'b1').bln==='202611');
  } finally { KV.GAJI=G0; }
  const w={}; Object.keys(MZ.SCHEMA).forEach(n=>w[n]=[H(n).slice()]); const Q=(n,o)=>w[n].push(w[n][0].map(h=>o[h]!=null?o[h]:'')); Q('Akun',{Akun:'BCA 1',Tipe:'Bank',Aktif:'Ya'}); KVK.BARU.forEach((b,i)=>Q('Anggaran',{'Anggaran Id':'N'+i,Pos:b.pos,Kategori:b.kat,Subjek:b.subj,Kelompok:'Biasa'}));
  const dw=MZ.bangun({values:w,formulas:{}}), U=KVB.klasifikasi(dw,[{n:1,kvId:'k1',akun:'BCA 1',tgl:'2027-01-02',rekon:'202701',pos:'Keluar',jml:250000,cb:'BI-FAST DB BIAYA TXN KE 014 BUDI REKAAN'}],[]); cek('GS8 biaya transfer di kategori baru langsung Biaya Bank',(dw.angBy[U[1].angId]||{}).subj==='Biaya Bank',JSON.stringify(U[1]));
}
