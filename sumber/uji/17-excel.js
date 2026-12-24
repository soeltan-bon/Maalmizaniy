/* uji-logika · Tahap B: Excel (.xlsx) — penulis tanpa pustaka, template bertingkat, impor dengan Id tersembunyi
   (sama = dilewati, berubah = diperbarui, baru = ditambah, hilang = tidak dihapus). Memakai data berkas 16 (blok sendiri). */
{ const r0={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r0.values[n]=[H(n).slice()]);
  r0.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':1000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
  r0.values.Akun.push(row('Akun',{Akun:'Tunai',Tipe:'Tunai','Saldo Awal':500000,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
  [['A10','Keluar','Belanja','Online','Belanja online',''],['A11','Keluar','Makan','Luar','Makan di luar',''],['A12','Keluar','Pendidikan','Sekolah','SPP','Anak 1'],['A13','Keluar','Pendidikan','Sekolah','SPP','Anak 2'],['A14','Keluar','Rumah','','Perbaikan',''],['A20','Masuk','Pekerjaan','Gaji','Gaji',''],['P01','Keluar','Pindah Akun','Pindah','Bank ke Bank','']]
    .forEach(([id,pos,kat,sub,subj,obj])=>r0.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Objek:obj,Kelompok:'Biasa'})));
  r0.values.Pinjaman.push(row('Pinjaman',{'Id Pinjaman':'PJ1',Nama:'Hutang Kerabat',Jenis:'Hutang','Pokok Awal':0,'Tgl Mulai':'2026-09-01'}));
  let d=MZ.bangun(r0);
  // penulis xlsx: zip berisi bagian wajib, xml terbaca, validasi bertingkat
  let n=0; const uid=()=>'T-uji'+String(++n).padStart(4,'0');
  const spek=KVX.bukuSpek(d,{uid,kosong:5}), F=XLS.file(spek), nm=F.map(f=>f[0]);
  cek('X1 file: bagian Office Open XML lengkap',['[Content_Types].xml','_rels/.rels','xl/workbook.xml','xl/_rels/workbook.xml.rels','xl/styles.xml','xl/worksheets/sheet1.xml','xl/worksheets/sheet5.xml'].every(x=>nm.includes(x)));
  const wb=F.find(f=>f[0]==='xl/workbook.xml')[1], s2=F.find(f=>f[0]==='xl/worksheets/sheet2.xml')[1], s5=F.find(f=>f[0]==='xl/worksheets/sheet5.xml')[1];
  cek('X1 lembar Daftar tersembunyi, Catatan manual punya kolom Id tersembunyi & baris judul beku',/name="Daftar"[^>]*state="hidden"/.test(wb)&&/<col min="1" max="1"[^>]*hidden="1"/.test(s2)&&/state="frozen"/.test(s2));
  cek('X1 pilihan bertingkat: Subkategori & Subjek memakai OFFSET/MATCH ke kolom kirinya',/OFFSET\(Daftar!\$B\$1,MATCH\(\$E2,Daftar!\$A:\$A,0\)-1/.test(s2)&&/MATCH\(\$E2&amp;&quot;\|&quot;&amp;\$F2,Daftar!\$D:\$D/.test(s2)&&/type="date"/.test(s2)&&/type="decimal" operator="greaterThan"/.test(s2));
  cek('X1 daftar: kategori tanpa Pindah, subkategori kosong = –, objek di subjek',/Pendidikan\|Sekolah/.test(s5)&&/SPP · Anak 2/.test(s5)&&/Rumah\|–/.test(s5)&&!/Pindah Akun/.test(s5));
  cek('X1 baris isian kosong sudah ber-Id',(s2.match(/T-uji\d{4}/g)||[]).length===5);
  const z=XLS.buku(spek); cek('X1 zip: tanda tangan & direktori pusat',z[0]===0x50&&z[1]===0x4b&&z[2]===3&&z[3]===4&&z.length>5000);
  cek('X1 crc32 standar',XLS.crc(new TextEncoder().encode('123456789'))===0xCBF43926);
  // membaca: hasil SheetJS (tanggal = nomor seri, jumlah = angka), kategori bertingkat
  const seri=(t)=>XLS.seri(t), hdr=KVX.BUKU.manual.kol;
  const lembar=(rows)=>({'Catatan manual':[hdr].concat(rows),'Daftar':[['x']],'Petunjuk':[['Maalmizaniy']]});
  let rows=[['T-uji0001',seri('2026-09-10'),'Tunai','Keluar','Makan','Luar','Makan di luar',45000,'Warung','makan siang'],['T-uji0002',seri('2026-09-11'),'Tunai','Keluar','Pendidikan','Sekolah','SPP · Anak 2',350000,'','spp'],['T-uji0003','','','','','','','','',''],['',seri('2026-09-12'),'Tunai','Keluar','Rumah','–','Perbaikan',120000,'Tukang','engsel']];
  let L=KVX.dariBuku(d,lembar(rows)); const b=L.find(x=>x.jenis==='manual');
  cek('X2 dariBuku: lembar dikenali, baris kosong (hanya Id) dilewati, Daftar & Petunjuk diabaikan',L.length===1&&b.B.length===3&&b.B[1].Kategori==='Pendidikan › Sekolah › SPP · Anak 2'&&b.B[2].Kategori==='Rumah › Perbaikan');
  let Hh=KVX.periksaBuku(d,'manual',b.B,{});
  cek('X2 periksa: objek dari kolom Subjek, tanggal seri Excel, semua baru',Hh.every(o=>o.ok&&o.baru)&&Hh[1].a.id==='A13'&&Hh[0].tgl==='2026-09-10'&&Hh[0].id==='T-uji0001'&&/^T-x/.test(Hh[2].id));
  let P=KVX.rencanaBuku(d,'manual',Hh); cek('X3 impor: 3 catatan baru dengan Id dari file',P.R.tambah.filter(t=>t.sheet==='Transaksi').map(t=>t.values.Id).join(',')==='T-uji0001,T-uji0002,'+Hh[2].id);
  let r1=MZ.terapkanLokal(r0,P.R); d=MZ.bangun(r1);
  Hh=KVX.periksaBuku(d,'manual',KVX.dariBuku(d,lembar(rows))[0].B,{});
  cek('X4 unggah ulang file yang sama: semua dilewati (sama / sudah tercatat)',Hh.every(o=>o.sudah&&!o.ok)&&Hh[0].sudah==='sama');
  rows[0][7]=47500; rows[0][9]='makan siang + es'; rows[1][6]='SPP · Anak 1'; rows.splice(3,1); rows.push(['T-uji0004',seri('2026-09-15'),'Tunai','Keluar','Belanja','Online','Belanja online',99000,'Toko','kabel']);
  Hh=KVX.periksaBuku(d,'manual',KVX.dariBuku(d,lembar(rows))[0].B,{}); const o0=Hh.find(o=>o.r.Id==='T-uji0001'), o1=Hh.find(o=>o.r.Id==='T-uji0002'), o4=Hh.find(o=>o.r.Id==='T-uji0004');
  cek('X5 berubah = diperbarui (jumlah, keterangan, objek), baru = ditambah',o0.ok&&o0.ubah.some(x=>/jumlah/.test(x))&&o0.ubah.includes('keterangan')&&o1.ok&&o1.ubah.some(x=>/kategori/.test(x))&&o4.ok&&o4.baru);
  P=KVX.rencanaBuku(d,'manual',Hh); r1=MZ.terapkanLokal(r1,P.R); d=MZ.bangun(r1);
  const t1=d.trx.find(t=>t.id==='T-uji0001'), t2=d.trx.find(t=>t.id==='T-uji0002');
  cek('X5 sesudah diterapkan: transaksi diperbarui di tempat (Id tetap), yang hilang dari file tetap ada',t1.jml===4750000&&KVT.polos(t1.ket)==='makan siang + es'&&t2.angId==='A12'&&d.trx.some(t=>t.ket==='engsel')&&d.trx.filter(t=>t.akun==='Tunai').length===4);
  // Id kembar (baris disalin) → baris baru; Id milik transaksi pindah/koran → galat
  rows=[['T-uji0004',seri('2026-09-15'),'Tunai','Keluar','Belanja','Online','Belanja online',99000,'Toko','kabel'],['T-uji0004',seri('2026-09-16'),'Tunai','Keluar','Belanja','Online','Belanja online',15000,'Toko','baterai']];
  Hh=KVX.periksaBuku(d,'manual',KVX.dariBuku(d,lembar(rows))[0].B,{});
  cek('X6 Id kembar di file: keduanya dibaca sebagai baris (catatan), satu sudah ada, satu baru',Hh.every(o=>o.cat.some(c=>/Id kembar/.test(c)))&&Hh.filter(o=>o.ok&&o.baru).length===1&&Hh.filter(o=>o.sudah).length===1);
  // talangan: baris baru → biaya + Terima; unduh lagi berisi Id → ubah jumlah = diperbarui
  const ht=KVX.BUKU.talangan.kol, lt=(rs)=>({'Talangan':[ht].concat(rs)});
  let tr=[['',seri('2026-09-20'),'Sep 2026','Hutang Kerabat','Pendidikan','Sekolah','SPP · Anak 1',750000,'Sekolah','spp ditalangi','Bulanan']];
  Hh=KVX.periksaBuku(d,'talangan',KVX.dariBuku(d,lt(tr))[0].B,{}); cek('X7 talangan baru dari Excel',Hh[0].ok&&Hh[0].baru&&Hh[0].kel==='B'&&Hh[0].pj.id==='PJ1');
  r1=MZ.terapkanLokal(r1,KVX.rencanaBuku(d,'talangan',Hh).R); d=MZ.bangun(r1);
  const tb=d.trx.find(t=>KVL.biayaTlg(t)); cek('X7 tersimpan sebagai biaya talangan Bulanan + Terima disusun',tb&&/^TLB-/.test(tb.id)&&tb.jml===75000000&&d.trx.some(t=>KVL.terima(t)&&t.jml===75000000));
  Hh=KVX.periksaBuku(d,'talangan',KVX.dariBuku(d,lt(tr))[0].B,{}); cek('X7 unggah ulang tanpa Id: dikenali sudah ada',Hh[0].sudah&&!Hh[0].ok);
  const sp2=KVX.bukuSpek(d,{uid,kosong:0,isi:true,thn:2026}), bt=sp2.lembar.find(x=>x.nama==='Talangan').baris;
  cek('X8 unduhan berisi data: talangan & catatan manual tahun itu ber-Id',bt.length===1&&bt[0][0]===tb.id&&bt[0][10]==='Bulanan'&&sp2.lembar.find(x=>x.nama==='Catatan manual').baris.length===4);
  const ub=bt.map(r=>r.slice()); ub[0][1]=seri(ub[0][1]); ub[0][7]=800000;
  Hh=KVX.periksaBuku(d,'talangan',KVX.dariBuku(d,lt(ub))[0].B,{}); cek('X8 jumlah talangan diubah lewat Id = diperbarui',Hh[0].ok&&Hh[0].t===tb&&Hh[0].ubah.some(x=>/jumlah/.test(x)));
  r1=MZ.terapkanLokal(r1,KVX.rencanaBuku(d,'talangan',Hh).R); d=MZ.bangun(r1);
  cek('X8 sesudah diterapkan: biaya & Terima ikut 800.000',d.trx.find(t=>t.id===tb.id).jml===80000000&&d.trx.some(t=>KVL.terima(t)&&t.jml===80000000));
  // rincian koran tetap lewat aturan lama (grup), dari lembar Excel
  cek('X9 lembar Daftar & Petunjuk tidak dibaca sebagai isian (walau ada kolom Ditalangi oleh)',KVX.jenisLembar('Daftar',['Kategori','Subkategori','','Kategori|Subkategori','Subjek','','Kategori','Akun','Arah','Ditalangi oleh','Kelompok'])===''&&KVX.dariBuku(d,{Daftar:[['Ditalangi oleh','Akun']],Petunjuk:[['x']]}).length===0);
  cek('X9 lembar Rincian koran dikenali dari judul kolom walau nama lembar lain',KVX.jenisLembar('Sheet1',KVX.BUKU.rincian.kol)==='rincian'&&KVX.jenisLembar('Lembar baru',KVX.BUKU.manual.kol)==='manual');
}
