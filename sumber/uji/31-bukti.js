
/* ===== foto bukti yang terlepas ===== */
{
  const v={}; Object.keys(MZ.SCHEMA).forEach(n=>v[n]=[H(n).slice()]); const P=(n,o)=>v[n].push(v[n][0].map(h=>o[h]!=null?o[h]:'')); P('Akun',{Akun:'BCA 1001',Tipe:'Bank',Aktif:'Ya'}); P('Anggaran',{'Anggaran Id':'A1',Pos:'Keluar',Kategori:'Belanja',Subjek:'Kafe',Kelompok:'Biasa'});
  const T=(i,t,m,j,b)=>P('Transaksi',{Id:i,Tanggal:t,'Bulan Rekon':t.slice(0,7).replace('-',''),'Bulan Transaksi':KV.ymTetap(t),Akun:'BCA 1001','Anggaran Id':'A1',Pos:'Keluar',Merchant:m,Jumlah:j,'Jumlah Bersih':j,Bukti:b||''}), u=(x)=>'https://drive.google.com/file/d/'+x+'/view', F=(c)=>c.repeat(28);
  T('t1','2026-12-01','Kedai A',50000,u(F('a'))); T('t2','2026-12-03','Toko B',75000); T('t3','2026-12-05','Kedai C',20000); T('t4','2026-12-05','Kedai D',20000); T('t5','2026-12-09','Kedai E',33000,u(F('z'))); T('t6','2026-12-12','Kedai F',99000);
  const raw={values:v,formulas:{}}, D=MZ.bangun(raw), ids=(s)=>String(s||'').split('\n').map(x=>(/\/d\/([\w-]+)/.exec(x)||[])[1]).filter(Boolean), gab=(s,L)=>(s?[s]:[]).concat(L.map(u)).join('\n');
  const f=(c,name,trx)=>({id:F(c),name,appProperties:trx?{mz:'bukti',mzTrx:trx}:{mz:'bukti'}}), L=[f('a','2026-12-01 Kedai A 50000.jpg','t1'),f('b','2026-12-02 Toko B 75000.jpg','HILANG'),f('c','2026-12-05 Kedai C 20000.jpg'),f('d','2026-12-05 20000.jpg'),f('e','2026-12-09 Kedai E 33000.pdf','t5'),f('g','2026-12-20 Entah 12345.jpg'),f('h','IMG_001.jpg'),f('i','2026-12-12 Kedai F 99000.jpg','t3')];
  const h=KVT.cariBukti(D,L,ids); cek('BK1 foto terlepas: lewat Id, atau tanggal+nominal+merchant; Id yang nominalnya tak cocok tidak dipercaya',h.pasang.map(o=>o.f.id[0]+'>'+o.t.id).join()==='b>t2,c>t3,e>t5,i>t6'&&h.sudah===1&&h.hilang===1,JSON.stringify(h.pasang.map(o=>[o.f.name,o.t.id])));
  cek('BK2 nominal kembar dipilih sendiri; yang tak cocok diberi sebab',h.ragu.map(o=>o.f.id[0]+':'+o.C.map(t=>t.id)).join()==='d:t3,t4'&&h.tak.length===2&&h.tak[0].sebab!==h.tak[1].sebab);
  const e=MZ.bangun(MZ.terapkanSheet(raw,KVT.rencanaBukti(D,h.pasang,gab),null)), q=KVT.cariBukti(e,L,ids); cek('BK3 tersambung, tautan lama tetap, dijalankan lagi tidak menggandakan',q.pasang.length===0&&q.sudah===5&&ids(e.trx.find(t=>t.id==='t5').bukti).length===2&&e.trx.every((t,i)=>t.jml===D.trx[i].jml&&t.angId===D.trx[i].angId));
}
