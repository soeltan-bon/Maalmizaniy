/* ===== struktur X: tanpa Subkategori/Objek, kolom turunan diisi aplikasi, ganti spreadsheet ===== */
{
  vm.runInContext(fs.readFileSync(require('path').join(process.cwd(),'alat/rekaan.js'),'utf8')+'\nthis.rekaanMZ=rekaanMZ;this.keStrukturX=keStrukturX;',ctx);
  const kini='2026-12-26', lama=ctx.rekaanMZ(kini), x=ctx.keStrukturX(lama), A=MZ.bangun(lama), B=MZ.bangun(x), kos=()=>({ubah:[],tambah:[],hapusBaris:[]}), sal=(o)=>JSON.parse(JSON.stringify(o));
  const inti=(D)=>JSON.stringify([D.trx.map(t=>[t.id,t.tgl,t.bln,t.jml,t.bersih,t.akun,t.angId,t.idPindah]),D.ang.map(a=>[a.id,a.kat,a.subj,a.bulan])]);
  cek('X1 struktur X terbaca sama, tanpa kolom "hilang"',KVM.x(B)&&!KVM.x(A)&&inti(A)===inti(B)&&Object.keys(B.T).every(n=>!B.T[n].missing.length));
  cek('X2 daftar kategori dari sheet: tidak ditawari peta kategori bawaan',KVK.siap(B)&&KVK.sisa(B,{}).n===0&&(()=>{try{KVK.rencana(B,{});return false}catch(e){return true}})());
  // baris baru
  const c=B.ang.find(a=>a.pos==='Keluar'&&a.kel!=='Pos'), nt=(o)=>({sheet:'Transaksi',values:Object.assign({Id:'T-x1',Tanggal:'2026-12-28','Bulan Rekon':202612,'Bulan Transaksi':'202701',Akun:'Tunai','Anggaran Id':c.id,Pos:'Keluar',Kategori:c.kat,Subkategori:'Lama',Subjek:c.subj,Objek:'',Jumlah:1000,'Jumlah Bersih':1000},o)});
  const R=kos(); R.tambah.push(nt({})); KVM.lengkapi(x,R); const v=R.tambah[0].values; cek('X3 baris baru: Tahun ikut bulan anggaran, Sumber & Status terisi',v.Tahun===2027&&v.Sumber==='Manual'&&v.Status==='Tercatat',JSON.stringify([v.Tahun,v.Sumber,v.Status]));
  // ubah: Subkategori dilewati, turunan ikut
  const t=B.trx.find(t=>t.kvId&&!t.pindah), R2=kos(); R2.ubah.push({sheet:'Transaksi',row:t._r,kolom:'Subkategori',lama:'',baru:'Z'},{sheet:'Transaksi',row:t._r,kolom:'Bulan Transaksi',lama:t.bln,baru:'202701'}); KVM.lengkapi(x,R2); const u=Object.fromEntries(R2.ubah.map(q=>[q.kolom,q.baru]));
  cek('X4 ubahan: Subkategori dilewati, Tahun/Sumber/Status baris itu saja',!('Subkategori' in u)&&u.Tahun===2027&&u.Sumber==='Koran'&&u.Status==='Terverifikasi'&&R2.ubah.every(q=>q.row===t._r),JSON.stringify(u));
  cek('X5 kolom wajib yang hilang: ditolak, tidak diam-diam terbuang',(()=>{const y=sal(x);y.values.Transaksi[0][y.values.Transaksi[0].indexOf('Bulan Transaksi')]='Bulan Anggaran';const r=kos();r.tambah.push(nt({}));try{KVM.lengkapi(y,r);return false}catch(e){return /Bulan Transaksi/.test(e.message)}})());
  const R3=kos(); R3.tambah.push(nt({Subkategori:'Lama'})); KVM.lengkapi(lama,R3); cek('X6 struktur lama: tidak ada yang ditambah atau dibuang',R3.tambah[0].values.Subkategori==='Lama'&&!('Tahun' in R3.tambah[0].values)&&!R3.ubah.length);
  // rapikan semua, idempoten, nominal tetap
  const P=KVM.rencana(B), y=MZ.terapkanSheet(x,P,null), C=MZ.bangun(y); cek('X7 Periksa data: kolom bantu diisi sekaligus, sesudahnya bersih, isi lain tetap',P.ubah.length>0&&P.ubah.every(q=>KVM.TURUNAN.includes(q.kolom))&&!KVM.beda(C).length&&inti(C)===inti(B)&&!KVM.beda(A).length);
  // pinjaman ganti nama → Nama Pinjaman ikut
  if(C.pinj.length){const p=C.pinj[0], z=sal(y), H0=z.values.Transaksi[0]; z.values.Transaksi[1][H0.indexOf('Id Pinjaman')]=p.id; const r=kos(); r.ubah.push({sheet:'Pinjaman',row:p._r,kolom:'Nama',lama:p.nama,baru:'Nama Baru'}); KVM.lengkapi(z,r); cek('X8 nama pinjaman diganti: Nama Pinjaman di transaksinya ikut',r.ubah.some(q=>q.sheet==='Transaksi'&&q.kolom==='Nama Pinjaman'&&q.baru==='Nama Baru'&&q.row===2));}
  const Rb=(q=>q.R||q)(KVA.rencanaBaru(B,{pos:'Keluar',kat:c.kat,subj:'Uji X',jenis:'tagihan',v:5000000,bln:0,thn:'2026'})); KVM.lengkapi(x,Rb); cek('X9 subjek baru ikut Tahun 2026',Rb.tambah.find(q=>q.sheet==='Anggaran').values.Tahun===2026);
  const Rc=(q=>q.R||q)(KVA.rencanaBaru(B,{pos:'Keluar',kat:c.kat,subj:'Uji X',jenis:'tagihan',v:5000000,bln:0,thn:'2027'})); KVM.lengkapi(x,Rc); const Dc=MZ.bangun(MZ.terapkanSheet(x,Rc,null)), nb=Dc.ang.filter(a=>a.subj==='Uji X'); cek('X10 subjek baru mulai 2027: 2026 tetap kosong',nb.length===1&&!MZ.anggaranBulan(nb[0],'202612')&&MZ.anggaranBulan(nb[0],'202701')===5000000);
  // nama bawaan → subjek X yang mirip
  const k=sal(x), Ha=k.values.Anggaran[0], tb=(id,kt,s)=>k.values.Anggaran.push(Ha.map(h=>({'Anggaran Id':id,Pos:'Keluar',Kategori:kt,Subjek:s,Kelompok:'Biasa',Tahun:2026})[h]??'')); tb('K1','Makan & Minum','Kafe · Resto · Kantin'); tb('K2','Mobil','Pajak · Asuransi'); tb('K3','Rumah','Pajak · Asuransi'); const K=MZ.bangun(k);
  cek('X11 nama bawaan dicocokkan ke kategori X; yang seri tidak ditebak',(KVM.cari(K,'Keluar|Belanja|Kafe · Resto')||{}).id==='K1'&&KVM.cari(K,'Keluar|Transportasi|Pajak · Asuransi')===null&&KVM.cari(K,'Keluar|Rumah|Pajak · Asuransi').id==='K3'&&KVM.cari(K,'Keluar|Belanja|Film · Game')===null);
  // pemeriksaan ganti spreadsheet
  const b0=KVM.banding(A,B); cek('X12 X lengkap: tidak ada yang menghalangi, tidak ada peringatan',!b0.stop.length&&!b0.awas.length,JSON.stringify(b0));
  const q=sal(x), Hq=q.values.Transaksi[0]; q.values.Transaksi.splice(3,1); q.values.Transaksi[1][Hq.indexOf('Jumlah')]=1; q.values.Anggaran[1][0]='BARU-1'; const b1=KVM.banding(A,MZ.bangun(q)).awas.join('|');
  cek('X13 baris hilang, nominal beda, dan kode tidak nyambung disebut',/1 transaksi di spreadsheet sekarang tidak ada/.test(b1)&&/nominalnya beda/.test(b1)&&/kode kategori yang tidak ada di Anggaran/.test(b1),b1);
  const w=sal(x); w.values.Transaksi[0][3]='Bulan Anggaran'; cek('X14 kolom wajib hilang: tidak bisa dipakai',KVM.banding(A,MZ.bangun(w)).stop.length===1);
  // kecepatan dengan data besar
  const g=sal(y), T=g.values.Transaksi, n0=T.length; for(let i=0;T.length<3400;i++){const r=T[1+i%(n0-1)].slice();r[0]='B'+i;T.push(r);} const r9=kos(); r9.tambah.push(nt({})); const t0=Date.now(); KVM.lengkapi(g,r9); const ms=Date.now()-t0; cek('X15 3.400 transaksi: lengkapi < 1 detik',ms<1000,ms); console.log('   lengkapi',ms,'ms');
}
