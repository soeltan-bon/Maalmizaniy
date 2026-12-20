/* uji-logika · Beranda
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// H1–H5 Beranda: rangkuman dari mesin yang sudah ada (anggaran, tagihan, pinjaman, koran per akun)
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).slice()]); if(!r.values.Tagihan) r.values.Tagihan=[['Id Paket','Nama Paket','Cara','Akun Tujuan','Kata Kunci','Anggaran Id','Jumlah','Hari','Aktif']];
  const rw=(n,o)=>r.values[n][0].map(h=>o[h]!=null?o[h]:'');
  r.values.Akun.push(rw('Akun',{Akun:'BCA 8260',Tipe:'Bank','Saldo Awal':5000000,'Tanggal Saldo Awal':'2026-11-01',Urutan:1}));
  r.values.Akun.push(rw('Akun',{Akun:'Ditalangi',Tipe:'Tampungan','Saldo Awal':0,Urutan:9}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'POS1',Pos:'Keluar',Kategori:'Belanja',Kelompok:'Pos',Dec:1000000}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'A1',Pos:'Keluar',Kategori:'Belanja',Subkategori:'Harian',Subjek:'Harian',Kelompok:'Biasa'}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'A2',Pos:'Keluar',Kategori:'Rumah',Subkategori:'Utilitas',Subjek:'Listrik',Kelompok:'Tagihan',Dec:500000}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'A3',Pos:'Keluar',Kategori:'Rumah',Subkategori:'Utilitas',Subjek:'Air',Kelompok:'Tagihan',Dec:100000}));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'L1',Pos:'Keluar',Kategori:'Keuangan',Subkategori:'Pinjaman',Subjek:'Bayar hutang',Kelompok:'Di luar'}));
  r.values.Tagihan.push(['PK1','Listrik','','','','A2',500000,10,'']); r.values.Tagihan.push(['PK2','Air','','','','A3',100000,22,'']);
  r.values.Pinjaman.push(rw('Pinjaman',{'Id Pinjaman':'PJ1',Nama:'Hutang keluarga','Jenis (Hutang/Piutang)':'Hutang','Pokok Awal':1000000,'Tgl Mulai':'2026-11-25',Akun:'BCA 8260'}));
  const tr=(o)=>r.values.Transaksi.push(rw('Transaksi',Object.assign({'Bulan Rekon':'202612','Bulan Transaksi':'202612',Akun:'BCA 8260',Pos:'Keluar'},o,{'Jumlah Bersih':o.Jumlah})));
  tr({Id:'T1',Tanggal:'2026-12-01','Anggaran Id':'A1',Kategori:'Belanja',Subjek:'Harian',Jumlah:1200000});
  tr({Id:'T2',Tanggal:'2026-12-02','Anggaran Id':'L1',Kategori:'Keuangan',Subjek:'Bayar hutang',Jumlah:200000,'Id Pinjaman':'PJ1'});
  tr({Id:'T3',Tanggal:'2026-12-03','Anggaran Id':'A1',Kategori:'Belanja',Subjek:'Harian',Jumlah:100000,Akun:'Ditalangi','Id Pinjaman':'PJ1'});
  const d=MZ.bangun(r), real=MZ.realisasi(d), kini='2026-12-20';
  const h=KVH.hari('202612',kini); cek('H1 hari bulan anggaran Des (25 Nov–24 Des): hari ke-26 dari 30, 5 hari lagi; Jan bukan bulan berjalan',h&&h.total===30&&h.ke===26&&h.lagi===5&&KVH.hari('202701',kini)===null,JSON.stringify(h));
  const ag=KVH.anggaran(d,real,'202612',kini); cek('H2 anggaran: Belanja lewat (1,2jt dari 1jt) di urutan pertama, tanpa jatah/hari karena sisa minus',ag.kat[0].kat==='Belanja'&&ag.kat[0].st==='lewat'&&ag.lewat.length===1&&ag.jatah===(ag.sisa>0?Math.floor(ag.sisa/5):0),JSON.stringify(ag.kat.map(k=>[k.kat,k.st,k.re,k.ang])));
  const tg=KVH.tagihan(d,real,'202612',kini), lw=tg.ingat.find(o=>o.nama==='Listrik'), ai=tg.ingat.find(o=>o.nama==='Air');
  cek('H3 tagihan: Listrik (tgl 10) lewat tempo di atas, Air (tgl 22) dua hari lagi masuk pengingat',tg.nBelum===2&&lw&&lw.st==='lewat'&&ai&&ai.hari===2&&tg.ingat[0].nama==='Listrik',JSON.stringify(tg.ingat.map(o=>[o.nama,o.st,o.tempo,o.hari])));
  const tg2=KVH.tagihan(d,real,'202612','2026-12-05'); cek('H3b 5 Des: Listrik 5 hari lagi masuk, Air (17 hari lagi) belum',tg2.ingat.length===1&&tg2.ingat[0].nama==='Listrik'&&tg2.nanti===1,JSON.stringify(tg2.ingat.map(o=>[o.nama,o.hari])));
  const pj=KVH.pinjaman(d,'202612',kini); cek('H4 pinjaman: sisa 800rb, dibayar Des 200rb, talangan Des 100rb (biaya Ditalangi bukan pembayaran)',pj.sisaHut===80000000&&pj.bayar===20000000&&pj.talangan===10000000&&pj.nTalangan===1&&pj.L.length===1,JSON.stringify(pj));
  const docs=[{akun:'BCA 8260',rekon:'202610',akhir:'2026-10-31',status:'dikunci'},{akun:'BCA 8260',rekon:'202611',akhir:'2026-11-30',status:'lengkap'},{akun:'Ditalangi',rekon:'202609',akhir:'2026-09-30',status:'lengkap'}];
  // E9 CSV talangan satu pinjaman: ekspor → impor ulang = semua sama, duplikat diusulkan dihapus; ubah/hapus/tambah di file → disamakan
  { const R1=KVL.rencanaTalangan(d,{baris:[{tgl:'2026-12-05',pinj:'PJ1',angId:'A1',jml:10000000,ket:'SPP'},{tgl:'2026-12-06',pinj:'PJ1',angId:'A1',jml:20000000},{tgl:'2026-12-07',pinj:'PJ1',angId:'A2',jml:30000000,merch:'PLN'}]}).R;
    let rr=MZ.terapkanLokal(r,R1); let dd=MZ.bangun(rr); rr=MZ.terapkanLokal(rr,KVL.rencanaTalangan(dd,{baris:[{tgl:'2026-12-06',pinj:'PJ1',angId:'A1',jml:20000000}]}).R); dd=MZ.bangun(rr);
    const pj=dd.pinj[0], biaya=(x)=>x.trx.filter(t=>KVL.biayaTlg(t)&&t.idPinjaman==='PJ1'), csv=KVX.tulisCsv(KVX.csvTalangan(dd,biaya(dd),pj));
    const H0=KVX.periksa(dd,'talangan',KVX.baca(dd,'talangan',csv,{pinj:'PJ1'}),{},{pinj:'PJ1'});
    cek('E9 ekspor satu pinjaman (baris # di atas, termasuk duplikat) → impor ulang: 5 baris sama, tidak ada yang dihapus',H0.length===5&&H0.every(o=>o.sudah==='sama')&&H0.hapus.length===0,JSON.stringify(H0.map(o=>[o.no,o.sudah,o.baru,o.e])));
    // file hanya memuat satu baris 6 Des (duplikat dibuang di Excel), 7 Des jumlahnya diubah, 5 Des dihapus, baris baru 8 Des
    const L=csv.split('\r\n'), kep=L.filter(x=>/^"?#|^Tanggal/.test(x)), dt=L.filter(x=>/^\d/.test(x)), c6=dt.find(x=>x.startsWith('06/12')), c7=dt.find(x=>x.startsWith('07/12')).replace(',300000,',',350000,');
    const csv2=kep.concat([c6,c7,'08/12/2026,,,Belanja › Harian › Harian,baru,400000,,Hutang baru']).join('\n');
    const H=KVX.periksa(dd,'talangan',KVX.baca(dd,'talangan',csv2,{pinj:'PJ1'}),{},{pinj:'PJ1'});
    cek('E9b file diubah: 1 sama, 1 diubah (jumlah), 1 baru; 3 tidak ada di file (3 Des, 5 Des, duplikat 6 Des ditandai duplikat)',H.filter(o=>o.sudah==='sama').length===1&&H.filter(o=>o.ubah).length===1&&/jumlah/.test(H.find(o=>o.ubah).ubah[0])&&H.filter(o=>o.baru).length===1&&H.hapus.length===3&&H.hapus.filter(x=>x.dobel).length===1,JSON.stringify([H.map(o=>[o.sudah,o.ubah,o.baru,o.e]),H.hapus.map(x=>[x.t.tgl,x.dobel])]));
    const d2=MZ.bangun(MZ.terapkanLokal(rr,KVX.rencana(dd,'talangan',H.filter(o=>o.ok),{pinj:'PJ1',hapus:H.hapus.map(x=>x.t)}).R)), B2=biaya(d2), M2=d2.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Masuk'&&t.idPinjaman==='PJ1');
    cek('E9c diterapkan: biaya = isi file (6 Des 200rb, 7 Des 350rb, 8 Des 400rb), Terima = 950rb, saldo Ditalangi 0',B2.length===3&&B2.map(t=>t.tgl+':'+t.jml).sort().join()==='2026-12-06:20000000,2026-12-07:35000000,2026-12-08:40000000'&&M2.reduce((x,t)=>x+t.jml,0)===95000000,JSON.stringify([B2.map(t=>[t.tgl,t.jml]),M2.map(t=>[t.id,t.jml])]));
    cek('E9d baris untuk pinjaman lain di file satu pinjaman → ditolak per baris',(()=>{const d3=MZ.bangun(MZ.terapkanLokal(rr,{ubah:[],hapusBaris:[],tambah:[{sheet:'Pinjaman',values:{'Id Pinjaman':'PJ2',Nama:'Hutang lain','Jenis (Hutang/Piutang)':'Hutang'}}]}));const h=KVX.periksa(d3,'talangan',KVX.baca(d3,'talangan','Tanggal,Ditalangi oleh,Kategori,Jumlah\n01/12/2026,Hutang lain,Harian,5000',{pinj:'PJ1'}),{},{pinj:'PJ1'});return h[0].e.some(e=>/satu file satu pinjaman/.test(e))&&h.hapus.length===0&&h.hapusTunda===5;})()); }
  const kr=KVH.koran(d,docs,kini); cek('H5 koran per akun: BCA sampai 30 Nov, Nov belum dikunci, tidak telat; Ditalangi telat (81 hari)',kr.length===2&&kr[0].akun==='BCA 8260'&&kr[0].sampai==='2026-11-30'&&kr[0].buka.join()==='202611'&&!kr[0].telat&&kr[1].telat&&kr[1].hariLalu===81,JSON.stringify(kr)); }
