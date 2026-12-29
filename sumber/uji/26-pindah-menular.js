/* ===== 29 Des (b): riwayat "pindah" tidak menular ke belanja kartu yang tidak punya pasangan ===== */
{
  const x=ctx.keStrukturX(ctx.rekaanMZ('2026-12-26')), D0=MZ.bangun(x), Hk=x.values.Konversi[0], Ht=x.values.Transaksi[0], ik=(h)=>Hk.indexOf(h), it=(h)=>Ht.indexOf(h);
  const dk=D0.dok.filter(d=>D0.akunBy[d.akun].jenis==='kartu')[0], db=D0.dok.find(d=>d.akun==='BCA 1001'&&d.mulai<=dk.akhir&&d.akhir>=dk.mulai), tgl=(n)=>new Date(Date.parse((db.mulai>dk.mulai?db.mulai:dk.mulai)+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
  const y=JSON.parse(JSON.stringify(x)), kon=(id,doc,akun,t,cb,deb,kre)=>y.values.Konversi.push(Hk.map(h=>({'Konversi Item Id':id,'Id Konversi':doc,Akun:akun,Tanggal:t,Debet:deb,Kredit:kre,'Catatan Bank':cb,'Bulan Rekon':dk.rekon})[h]??''));
  const trx=(id,kv,akun,pos,t,cb,j,ke,idp)=>y.values.Transaksi.push(Ht.map(h=>({Id:id,Tanggal:t,'Bulan Rekon':dk.rekon,'Bulan Transaksi':dk.rekon,Akun:akun,Pos:pos,'Anggaran Id':KVB.angPindah(D0,pos,akun,ke),'Akun Pindah':ke,'Id Pindah':idp||'',Jumlah:j,'Jumlah Bersih':j,'Catatan Bank':cb,'Konversi Item Id':kv})[h]??''));
  // dua pindah kartu → bank yang memang berpasangan
  [0,1].forEach(i=>{const t=tgl(3+i),j=7110001+i;kon(dk.id+'-9'+i+'0',dk.id,dk.akun,t,'KEDAI ZIRKON BERILIUM',j,0);kon(db.id+'-9'+i+'0',db.id,'BCA 1001',t,'SETORAN ZIRKON',0,j);trx('NA'+i,dk.id+'-9'+i+'0',dk.akun,'Keluar',t,'KEDAI ZIRKON BERILIUM',j,'BCA 1001','PX'+i);trx('NB'+i,db.id+'-9'+i+'0','BCA 1001','Masuk',t,'SETORAN ZIRKON',j,dk.akun,'PX'+i);});
  kon(dk.id+'-950',dk.id,dk.akun,tgl(5),'KEDAI ZIRKON BERILIUM',45001,0);
  const D=MZ.bangun(y), u=KVB.klasifikasi(D,[{n:0,kvId:dk.id+'-950',doc:dk.id,rekon:dk.rekon,pos:'Keluar',akun:dk.akun,jml:4500100,tgl:tgl(5),cb:'KEDAI ZIRKON BERILIUM'}],[])[0];
  cek('N1 belanja kartu tidak ikut jadi pindah',u.jenis==='Keluar'&&!u.akunPindah&&u.tier!=='riwayat',JSON.stringify([u,dk.akhir,db.akhir]));
  trx('NC',dk.id+'-950',dk.akun,'Keluar',tgl(5),'KEDAI ZIRKON BERILIUM',45001,'BCA 1001',''); const E=MZ.bangun(y), N=KVB.nyasar(E); cek('N2 yang terlanjur tercatat pindah ketemu; yang berpasangan tidak',N.has(dk.id+'-950')&&!N.has(dk.id+'-900')&&!N.has(dk.id+'-910')&&N.size===1,JSON.stringify([...N]));
  cek('N3 data rekaan normal: tidak ada yang dituduh',KVB.nyasar(D0).size===0);
}
