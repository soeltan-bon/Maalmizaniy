/* uji-logika · catatan vs koran (KVD), pembayaran tagihan dari sementara/talangan, tag */
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).filter(h=>h!=='Tag').slice()]); r.values.Transaksi[0].push('Tag'); r.values.Pinjaman[0]=H('Pinjaman').concat(['Cicilan','Tenor','Jatuh Tempo'].filter(k=>!H('Pinjaman').includes(k)));
  const rw=(n,o)=>r.values[n][0].map(h=>o[h]!=null?o[h]:'');
  [['BCA 1','Bank'],['Tunai','Tampungan Tunai'],['Ditalangi','Tampungan']].forEach(([a,t])=>r.values.Akun.push(rw('Akun',{Akun:a,Tipe:t,'Saldo Awal':0,'Tanggal Saldo Awal':'2020-01-01'})));
  const ANG=(id,pos,kat,sub,subj,obj,kel,v)=>r.values.Anggaran.push(rw('Anggaran',Object.assign({'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Objek:obj,Kelompok:kel},v?Object.fromEntries(MZ.MON.map(m=>[m,v])):{})));
  ANG('S1','Keluar','Sekolah','SPP','SPP','Anak 1','Tagihan',1500000); ANG('S2','Keluar','Sekolah','SPP','SPP','Anak 2','Tagihan',900000); ANG('S0','Keluar','Sekolah','SPP','SPP','','Biasa'); ANG('M1','Keluar','Makan','Luar','Kopi','','Biasa'); ANG('L1','Keluar','Keuangan','Pinjaman','Bayar hutang','','Di luar'); ANG('L2','Masuk','Keuangan','Pinjaman','Terima pinjaman','','Di luar'); ANG('LS','Keluar','Rumah','Utilitas','Listrik','','Tagihan',400000);
  r.values.Pinjaman.push(rw('Pinjaman',{'Id Pinjaman':'PJ1',Nama:'Kerabat Rekaan','Jenis (Hutang/Piutang)':'Hutang','Pokok Awal':1000000,'Tgl Mulai':'2026-10-01'}));
  r.values.Pinjaman.push(rw('Pinjaman',{'Id Pinjaman':'PJ2',Nama:'Pinjam Cepat','Jenis (Hutang/Piutang)':'Hutang','Pokok Awal':6000000,'Tgl Mulai':'2026-11-10',Cicilan:1100000,Tenor:6,'Jatuh Tempo':10}));
  r.values.Dokumen.push(rw('Dokumen',{'Id Dokumen':'KV1',Akun:'BCA 1','Pola Konversi':'BCA','Bulan Rekon':'202612','Tgl Mulai':'2026-11-01','Tgl Akhir':'2026-12-20',Status:'Terverifikasi'}));
  let n=0; const ang=id=>r.values.Anggaran.slice(1).find(x=>x[0]===id);
  const T=(o)=>{ const a=ang(o.a)||[]; r.values.Transaksi.push(rw('Transaksi',{Id:o.id||'T'+(++n),Tanggal:o.t,Akun:o.ak||'BCA 1',Pos:a[1]||'Keluar','Anggaran Id':o.a,Kategori:a[2],Subkategori:a[3],Subjek:a[4],Objek:a[5],Kelompok:a[6],Jumlah:o.j,'Jumlah Bersih':o.j,'Bulan Rekon':o.t.slice(0,7).replace('-',''),'Bulan Transaksi':o.b||KV.ymAng(o.t),Merchant:o.m||'',Keterangan:o.k||'',Bukti:o.bk||'',Tag:o.tg||'','Id Pinjaman':o.p||'','Catatan Bank':o.cb||'','Konversi Item Id':o.kv||''})); };
  const K=(o)=>{ const id='KV1-'+String(++n).padStart(3,'0'); r.values.Konversi.push(rw('Konversi',{'Konversi Item Id':id,'Id Konversi':'KV1',Akun:'BCA 1','Bulan Rekon':'202612',Tanggal:o.t,Debet:o.j,'Catatan Bank':o.cb||'TRF'})); if(o.a!=null) T(Object.assign({},o,{kv:id})); };
  const TL=(id,t,a,j,x)=>T(Object.assign({id,t,a,j,ak:'Ditalangi',p:'PJ1'},x||{}));
  K({t:'2026-11-01',j:1000,a:'M1'});                                              // awal koran
  TL('TLG-a-K','2026-12-02','S1',1500000,{bk:'https://x/1',tg:'sekolah',k:'SPP Des'}); K({t:'2026-12-12',j:1500000,a:'S0',cb:'TRSF SEKOLAH'});    // subjek sama, selisih 10 hari, bulan sama
  TL('TLG-b-K','2026-12-03','LS',400000); K({t:'2026-12-08',j:400000,a:'M1',cb:'TRSF KERABAT REKAAN'});                                       // pengembalian ke pemberi
  TL('TLG-c-K','2026-10-30','S2',900000); K({t:'2026-11-29',j:900000,a:'S2',cb:'SEKOLAH'});                                                  // bulan lain, 30 hari: bukan
  T({id:'mTunai',t:'2026-12-05',a:'M1',j:28000,ak:'Tunai',m:'Kedai'}); K({t:'2026-12-06',j:28000,a:'M1',m:'Kedai'});
  T({id:'mTunai2',t:'2026-12-15',a:'M1',j:31000,ak:'Tunai'}); K({t:'2026-12-15',j:31000,a:'S0'});                                              // subjek beda: bukan
  T({id:'mBca',t:'2026-12-01',a:'M1',j:77000}); K({t:'2026-12-07',j:77000,a:'M1'});                                                          // akun sama, 6 hari
  let d=MZ.bangun(MZ.terapkanLokal(r,KVL.susunTalangan(MZ.bangun(r),{ubah:[],tambah:[],hapusBaris:[]}))); const raw=MZ.terapkanLokal(r,KVL.susunTalangan(MZ.bangun(r),{ubah:[],tambah:[],hapusBaris:[]})); d=MZ.bangun(raw);
  const L=KVD.cari(d,{}), g=(id)=>L.find(p=>p.n.id===id);
  cek('D1 talangan ↔ koran akun lain: subjek sama (objek kosong) di bulan sama = yakin, saran gabung',g('TLG-a-K')&&g('TLG-a-K').yakin&&g('TLG-a-K').saran==='gabung',JSON.stringify(L.map(p=>[p.n.id,p.hari,p.yakin,p.saran])));
  cek('D2 catatan bank menyebut pemberi talangan → saran bayar hutang',g('TLG-b-K')&&g('TLG-b-K').saran==='bayar'&&g('TLG-b-K').yakin);
  cek('D3 tagihan bulan lain (30 hari) & subjek beda di tunai tidak dipasangkan',!g('TLG-c-K')&&!g('mTunai2'));
  cek('D4 tunai: subjek+merchant sama ≤ 3 hari = yakin; akun sama 6 hari (tidak di koran) = yakin',g('mTunai')&&g('mTunai').yakin&&g('mBca')&&g('mBca').j==='takada'&&g('mBca').yakin);
  cek('D5 satu baris koran hanya untuk satu catatan',new Set(L.map(p=>p.k.id)).size===L.length);
  const s0=KVL.hitung(d,d.pinj[0],'2026-12-22').sisa, re0=MZ.realisasi(d), tot=(x)=>x.trx.filter(t=>t.pos==='Keluar'&&!t.pindah&&!t.idPinjaman||KVL.biayaTlg(t)).reduce((s,t)=>s+t.jml,0);
  const H1=KVD.rencana(d,L.map(p=>({p,aksi:p.saran}))), R1=H1.R; KVL.susunTalangan(d,R1); const d1=MZ.bangun(MZ.terapkanLokal(raw,R1)), ka=d1.trx.find(t=>t.id===g('TLG-a-K').k.id), kb=d1.trx.find(t=>t.id===g('TLG-b-K').k.id);
  cek('D6 gabung: catatan hilang, baris koran dapat objek, keterangan, bukti, tag; nominal & tautan koran tetap',!d1.trx.some(t=>t.id==='TLG-a-K')&&ka.angId==='S1'&&ka.ket==='SPP Des'&&ka.bukti==='https://x/1'&&ka.tag==='sekolah'&&ka.jml===150000000&&KVB.sah(d1,ka),JSON.stringify(ka));
  cek('D7 bayar: baris koran jadi bayar hutang bertanda pinjaman, talangannya tetap',MZ.subjPinjaman(d1.angBy[kb.angId])&&kb.idPinjaman==='PJ1'&&d1.trx.some(t=>t.id==='TLG-b-K'));
  cek('D8 hutang turun persis talangan yang digabung + pengembalian (1,5jt + 400rb)',s0-KVL.hitung(d1,d1.pinj[0],'2026-12-22').sisa===190000000,[s0,KVL.hitung(d1,d1.pinj[0],'2026-12-22').sisa]);
  cek('D9 pengeluaran turun persis yang terhitung dua kali, lalu tidak ada pasangan yakin lagi',tot(d)-tot(d1)===150000000+40000000+2800000+7700000&&!KVD.cari(d1,{}).some(p=>p.yakin),[tot(d)-tot(d1)]);
  cek('D10 "memang beda" diingat; bulan terkunci dilewati',KVD.cari(d,{[g('mTunai').id]:1}).length===L.length-1&&(()=>{const rk=MZ.terapkanLokal(raw,{ubah:[{sheet:'Dokumen',row:2,kolom:'Dikunci Pada',baru:'2026-12-21'},{sheet:'Dokumen',row:2,kolom:'Status',baru:'Dikunci'}],tambah:[],hapusBaris:[]}),dk=MZ.bangun(rk),Lk=KVD.cari(dk,{});return Lk.every(p=>p.kunci)&&KVD.rencana(dk,Lk.map(p=>({p,aksi:p.saran}))).n===0;})());
  // tagihan
  const real=MZ.realisasi(d), G=KVA.tagihan(d,real,'202612','2026-12-22'), li=G.find(o=>o.K[0].angId==='LS');
  cek('D11 tagihan dibayar talangan = lunas, asalnya ditulis',li.st==='lunas'&&li.K[0].asal.join()==='talangan'&&li.belumKoran===40000000,JSON.stringify([li.st,li.K[0].asal]));
  { const r2=JSON.parse(JSON.stringify(raw)); r2.values.Transaksi=[raw.values.Transaksi[0]].concat(raw.values.Transaksi.slice(1).filter(x=>!/^TL/.test(x[0])&&x[5]!=='S0'&&x[5]!=='S2')); const add=(o)=>r2.values.Transaksi.push(rw('Transaksi',o)), b={Pos:'Keluar',Kategori:'Sekolah',Subjek:'SPP','Bulan Transaksi':'202612','Bulan Rekon':'202612'};
    add(Object.assign({},b,{Id:'x1',Tanggal:'2026-12-21',Akun:'BCA 1','Anggaran Id':'S0',Jumlah:900000,'Jumlah Bersih':900000,Bukti:'https://x/2'}));
    add({Id:'x2',Tanggal:'2026-12-21',Akun:'BCA 1',Pos:'Keluar','Anggaran Id':'L1',Subkategori:'Pinjaman',Subjek:'Bayar hutang','Bulan Transaksi':'202612','Bulan Rekon':'202612',Jumlah:1100000,'Jumlah Bersih':1100000});
    const d2=MZ.bangun(r2), G2=KVA.tagihan(d2,MZ.realisasi(d2),'202612','2026-12-22'), a1=G2.find(o=>o.K[0].angId==='S1'), a2=G2.find(o=>o.K[0].angId==='S2'), C=KVH.cicilan(d2,'202612','2026-12-22');
    cek('D12 sementara di "SPP" tanpa objek membayar tagihan yang nominalnya sama (Anak 2), bukan Anak 1; bukti ditandai',a2.st==='lunas'&&a2.K[0].asal.join()==='sementara'&&a2.K[0].bukti&&a1.st!=='lunas',JSON.stringify([a1.st,a2.st,a2.K[0].asal]));
    cek('D13 bayar hutang yang belum ditautkan dihitung sebagai cicilan bernominal sama',C.length===1&&C[0].st==='lunas'&&C[0].sisa===0&&C[0].taut==='x2',JSON.stringify(C));
    const r3=JSON.parse(JSON.stringify(r2)); r3.values.Transaksi.pop(); r3.values.Transaksi.push(rw('Transaksi',{Id:'x3',Tanggal:'2026-12-11',Akun:'BCA 1',Pos:'Keluar','Anggaran Id':'L1',Subkategori:'Pinjaman',Subjek:'Bayar hutang','Id Pinjaman':'PJ2','Bulan Transaksi':'202612','Bulan Rekon':'202612',Jumlah:500000,'Jumlah Bersih':500000})); const d3=MZ.bangun(r3), C3=KVH.cicilan(d3,'202612','2026-12-22');
    cek('D14 cicilan dibayar sebagian: sisanya saja yang dihitung kurang',C3[0].bayar===50000000&&C3[0].sisa===60000000,JSON.stringify(C3)); }
  // tag
  cek('G1 tag dirapikan: huruf kecil, tanpa #, tanpa dobel',KVT.rapiTag('#Mudik2026, kantor kantor')==='mudik2026, kantor');
  const q=(s)=>KVT.saring(d,Object.assign(KVT.F0(),{q:s})).map(o=>o.t.id).join();
  cek('G2 cari #sek menemukan tag saja; kata biasa juga menemukan tag',q('#sek')==='TLG-a-K'&&q('#spp')===''&&q('sekolah').includes('TLG-a-K'),[q('#sek'),q('#spp')]);
  cek('G3 saringan & nilai dimensi Tag',KVT.saring(d,Object.assign(KVT.F0(),{tags:['sekolah']})).length===1&&KVT.nilaiDim(d,KVT.F0(),'tags').some(x=>x.v==='sekolah'&&x.n===1));
  const tk=d.trx.find(t=>t.id==='mTunai'), Rt=KVT.rencanaMassal(d,[tk],'tag',{teks:'jajan #Kopi',tambah:true}), dt=MZ.bangun(MZ.terapkanLokal(raw,Rt.R)), t1=dt.trx.find(t=>t.id==='mTunai');
  cek('G4 massal menambah tag; hanya kolom Tag berubah (anggaran tetap)',t1.tag==='jajan, kopi'&&Rt.R.ubah.every(u=>u.kolom==='Tag')&&JSON.stringify(MZ.realisasi(dt))===JSON.stringify(re0));
  const P2=KVT.rencanaPecah(dt,t1,[{angId:'M1',jml:1000000},{angId:'S0',jml:1800000}],{}).R, dp=MZ.bangun(MZ.terapkanLokal(MZ.terapkanLokal(raw,Rt.R),P2));
  cek('G5 dipecah: tag ikut ke semua pecahan',dp.trx.filter(t=>/jajan/.test(t.tag||'')).length===2);
  cek('G6 catat cepat: "kopi 28rb tunai #jajan" → tag, bukan keterangan',(()=>{const o=KVT.cepat(d,'kopi 28rb tunai #Jajan','');return o.tag==='jajan'&&o.jml===2800000&&!/jajan/i.test(o.ket||'');})());
  cek('G7 sheet tanpa kolom Tag tetap terbaca & disimpan',(()=>{const r4=JSON.parse(JSON.stringify(raw)), i=r4.values.Transaksi[0].indexOf('Tag'); r4.values.Transaksi.forEach(x=>x.splice(i,1)); const d4=MZ.bangun(r4); return !d4.T.Transaksi.missing.length&&!KVT.rencanaUbah(d4,d4.trx.find(t=>t.id==='mTunai'),{v:'A:M1',merch:'Kedai',ket:'',tag:'',tgl:'2026-12-05',akun:'Tunai',jml:2800000,biaya:0,pinj:''}).R.ubah.length;})());
}
