const lewatT0=(w)=>Object.keys(w).filter(k=>w[k]).map(k=>w[k]+' '+({manual:'catatan manual'}[k]||k)).join(', ');
/* uji-logika · menu Transaksi (kvt.js): status, ubah, pecah, jadi pindah, catat, cari, massal
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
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
  { const L=[T('TOKO REKAAN'),T('TRSF KE ORANG')].concat(d.trx.filter(t=>!t.kvId).slice(0,1)), H=KVS.massalPindah(d,L,'BCA 6601'), d6=MZ.bangun(jalan(r,H.R));
    cek('TM1 massal Pindah: baris koran ditandai pindah (tanpa baris baru), catatan manual dilewati dengan alasan',H.n===2&&!H.R.tambah.length&&H.tandai.every(id=>{ const t=d6.trx.find(x=>x.id===id); return t.pindah&&t.akunPindah==='BCA 6601'; })&&H.lewat.manual===(L.length-2)&&/catatan manual/.test(lewatT0(H.lewat)),JSON.stringify(H.lewat)); }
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
  const rm=JSON.parse(JSON.stringify(r)); rm.values.Merchant.push(row('Merchant',{'Merchant Id':'M1','Anggaran Id':'A2',Merchant:'Shopee','Kata Kunci':'keluar-shopee'})); const dm=MZ.bangun(rm); cek('U1 kata kunci perantara (Shopee) tidak menentukan kategori',KVC.isDr(dm,KVB.klasifikasi(dm,KVB.antrean(dm).L,[])[0].angId));
  const tb=(s)=>KVC.tebak(d,{merch:'Shopee',ket:s,barang:s}); cek('U2 kotak penyimpanan → perlengkapan rumah',tb('Kotak Box Storage / Wadah Simpan Barang Kecil')==='A2'); cek('U2 parfum → perawatan',tb('Paket Bundling 3 Pcs Fogg Perfume Body Spray')==='A3'); cek('U2 gamis → baju tanpa objek',tb('GAMIS / JUBAH PRIA THOBE')==='A5'); cek('U2 tidak dikenal → kosong',tb('Barang aneh')==='');
}
