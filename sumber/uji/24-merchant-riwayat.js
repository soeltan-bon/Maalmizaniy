/* ===== 27 Des malam: riwayat per merchant · tebakan jenis usaha · merchant & tag di Pindah ===== */
{
  const x=ctx.keStrukturX(ctx.rekaanMZ('2026-12-26')), D0=MZ.bangun(x), sub=(pos)=>D0.ang.filter(a=>a.pos===pos&&!MZ.isPindahKat(a.kat)&&!MZ.subjPinjaman(a)&&!/belum dirinci/i.test(a.kat)), [a1,a2]=sub('Keluar');
  const T=D0.trx.filter(t=>t.pos==='Keluar'&&!t.pindah&&t.kvId).slice(0,3), S=(n,L)=>{const y=JSON.parse(JSON.stringify(x)),H=y.values.Transaksi[0];L.forEach(([a,m],i)=>{const r=y.values.Transaksi[T[i]._r-1];[['Anggaran Id',a.id],['Kategori',a.kat],['Subjek',a.subj],['Merchant',m]].forEach(([h,v])=>{r[H.indexOf(h)]=v;});});return MZ.bangun(y);};
  const D=S(0,[[a1,'Kedai Zirkon'],[a1,'KEDAI ZIRKON'],[a2,'Toko Berilium']]), M=(n,pos,cb)=>KVM.dariMerchant(D,n,pos,cb);
  cek('M1 merchant sama, beda huruf besar: satu riwayat',M('kedai zirkon','Keluar').angId===a1.id&&M('kedai zirkon','Keluar').tot===2&&M('Kedai Zirkon','Keluar').kuat);
  cek('M2 arah uang dibedakan; nama yang belum pernah: kosong',!M('Kedai Zirkon','Masuk')&&!M('Kedai Lain','Keluar'));
  cek('M3 nama merchant lama ditemukan di dalam catatan bank',M('','Keluar','QR 88 TOKO BERILIUM TGR').angId===a2.id&&!M('','Keluar','QR 88 BERILIUM'));
  const E=S(0,[[a1,'Kedai Zirkon'],[a2,'Kedai Zirkon'],[a2,'Toko Berilium']]), usul=(D,o,pre)=>{const b=Object.assign({n:0,kvId:'Q',pos:'Keluar',akun:'BCA 1001',jml:123400,tgl:'2026-12-20',cb:'QQ ZZW 77'},o);return KVB.klasifikasi(D,[b],[])[0];};
  let u=usul(D,{nm:'Kedai Zirkon'}); cek('M4 baris tersimpan kosong dengan merchant yang sudah dikenal: terisi dari riwayat',u.tier==='riwayat'&&u.angId===a1.id&&/2×/.test(u.why),JSON.stringify(u));
  u=usul(E,{nm:'Kedai Zirkon'}); cek('M5 riwayat merchant terbagi dua: tidak diputuskan sendiri',u.tier==='ragu'&&/1 dari 2×/.test(u.why),JSON.stringify(u));
  // tebakan
  const tb=(ang,nm,cb,pos)=>KVM.tebakNama({ang,_kvmA:null},nm,cb||'',pos||'Keluar'), A=(id,kat,subj,pos)=>({id,kat,subj,pos:pos||'Keluar'}), L=[A('r','Makan','Kafe & Resto'),A('m','Belanja','Minimarket'),A('b','Mobil','Bensin'),A('t','Mobil','Tol & Parkir'),A('p','Hobi','Padel')];
  cek('M6 jenis usaha → subjek',tb(L,'Bakso Rekaan').angId==='r'&&tb(L,'ALFAMART X').angId==='m'&&tb(L,'','SPBU 34 REKAAN').angId==='b'&&tb(L,'Klub Padel Rekaan').angId==='p');
  cek('M7 tidak menebak bila tak ada petunjuk atau subjeknya ganda',!tb(L,'Zzw Qrt')&&!tb(L.concat(A('r2','Kantor','Resto Tamu')).filter(a=>a.id!=='r').concat(A('r3','Lain','Resto Lain')),'Resto Rekaan')&&!tb(L,'Bakso Rekaan','','Masuk'));
  // Pindah: merchant & tag
  const p=D.trx.find(z=>z.pindah&&z.pos==='Keluar'&&KVT.lawan(D,z).length), H=KVT.rencanaMassal(D,[p],'merch',{nama:'Agen Rekaan'}); cek('M8 ubah banyak: Pindah menerima merchant',H.R.ubah.some(q=>q.row===p._r&&q.kolom==='Merchant'&&q.baru==='Agen Rekaan'),JSON.stringify([H.R.ubah.slice(0,2)]));
  const c=KVT.rencanaCatat(D,{pos:'Pindah',tgl:'2026-12-28',akun:'BCA 1001',akunPindah:'Tunai',jml:500000,biaya:0,merch:'Agen Rekaan',tag:'mudik',ket:''}), s=c.R.tambah.filter(t=>t.sheet==='Transaksi'); cek('M9 Catat Pindah: merchant & tag di dua sisi',s.length===2&&s.every(t=>t.values.Merchant==='Agen Rekaan'&&t.values.Tag==='mudik'),JSON.stringify([c.salah,s.map(t=>[t.values.Merchant,t.values.Tag])]));
}
