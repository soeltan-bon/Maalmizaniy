/* uji-logika · Pinjaman: penerima, paket, talangan, CSV
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// L1–L13 modul Pinjaman: penerima dikenali dari catatan bank, paket dipecah, cicilan mengurangi hutang, terapkan ke transaksi lama
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).slice()]);
  r.values.Akun.push(row('Akun',{Akun:'BCA 5142',Tipe:'Bank','Saldo Awal':10000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:1}));
  r.values.Akun.push(row('Akun',{Akun:'TTP 4321',Tipe:'Tampungan','Saldo Awal':-5000000,'Tanggal Saldo Awal':'2026-09-01',Urutan:2}));
  [['A01','Masuk','Pekerjaan','Gaji','Gaji','Rutin'],['A03','Keluar','Rumah','Utilitas','Listrik','Tagihan'],['A04','Keluar','Rumah','Utilitas','Air','Tagihan'],['A05','Keluar','Makan','Online','Makan online','Biasa'],['P05','Keluar','Pindah Akun','Pindah','E-wallet',''],['P06','Masuk','Pindah Akun','Pindah','E-wallet','']]
    .forEach(([id,pos,kat,sub,subj,kel])=>r.values.Anggaran.push(row('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:kat,Subkategori:sub,Subjek:subj,Kelompok:kel})));
  let d=MZ.bangun(r), rr=r;
  const t1=KVL.token('9988776655, 0812-3456-7890, kerabat a');
  cek('L1 kenali: nomor rekening, nomor HP (0812 = 62812), kata utuh',KVL.cocok(t1[0],'TRSF E-BANKING DB 0509 9988776655 KERABAT')&&KVL.cocok(t1[1],'GOPAY TOP UP 6281234567890')&&KVL.cocok(t1[2],'TRF KE KERABAT A')&&!KVL.cocok(t1[2],'TRF KE KERABATAN')&&!KVL.cocok({n:'2026'},'TGL 20260905 X'));
  // L2 pinjaman baru: baris Pinjaman + subjek masuk/keluar (Di luar)
  let R=KVL.rencanaPinjaman(d,'',{nama:'Hutang kerabat',jenis:'Hutang',pokok:500000000,tgl:'2026-09-01',akun:'BCA 5142'});
  rr=MZ.terapkanLokal(rr,R); d=MZ.bangun(rr);
  const aK=KVL.angPinj(d,'Hutang','Keluar',false), aM=KVL.angPinj(d,'Hutang','Masuk',false);
  cek('L2 pinjaman PJ001 + 2 subjek pinjaman (Di luar, dikenali sebagai pinjaman)',d.pinj.length===1&&d.pinj[0].id==='PJ001'&&d.pinj[0].pokok===500000000&&aK&&aM&&aK.kel==='Di luar'&&MZ.subjPinjaman(aK)&&MZ.subjPinjaman(aM)&&aK.pos==='Keluar'&&aM.pos==='Masuk');
  // L3 penerima paket: 2 tagihan + cicilan
  R=KVL.rencanaPenerima(d,null,{nama:'Kerabat A',kenali:'9988776655',aturan:'paket',komp:[{angId:'A03',jml:30000000},{angId:'A04',jml:20000000},{angId:aK.id,jml:100000000}],pinj:'PJ001',mulai:'',aktif:true});
  rr=MZ.terapkanLokal(rr,R); d=MZ.bangun(rr); const pn=KVL.penerima(d)[0];
  cek('L3 penerima: 3 baris (Id unik, Id Penerima sama), aturan paket, cicilan memakai PJ001',R.tambah.length===3&&new Set(R.tambah.map(t=>t.values.Id)).size===3&&pn&&pn.aturan==='paket'&&pn.komp.length===3&&KVL.pinjBagian(d,pn,aK.id)==='PJ001'&&KVL.pinjBagian(d,pn,'A03')==='');
  // L4–L5 impor koran Sep: transfer 1.500.000 dipecah 3, masuk 2.000.000 = pinjaman diterima
  const s9=doc('202609',10000000,10500000,[{tgl:'2026-09-05',cb:'TRSF E-BANKING DB 0509/FTSCY/WS1 9988776655 KERABAT',jml:-1500000},{tgl:'2026-09-10',cb:'TRSF E-BANKING CR 1009/WS2 9988776655 KERABAT',jml:2000000}],'2026-09-01','2026-09-30');
  rr=MZ.terapkanLokal(rr,IMPOR.rencana(d,[IMPOR.dokumen(d,s9,'BCA 5142',null,{})],[],{},[],'t')); d=MZ.bangun(rr);
  let q=KVB.antrean(d,{}), U=KVB.klasifikasi(d,q.L,[]); const xK=q.L.find(x=>x.pos==='Keluar'), xM=q.L.find(x=>x.pos==='Masuk');
  cek('L4 klasifikasi: keluar = paket 3 bagian pas, masuk = terima pinjaman PJ001',U[xK.n].jenis==='pecah'&&U[xK.n].bagian.length===3&&U[xK.n].bagian.reduce((s,b)=>s+b.jml,0)===xK.jml&&U[xM.n].angId===aM.id&&U[xM.n].idPinjaman==='PJ001',JSON.stringify([U[xK.n],U[xM.n]]));
  let K={}; q.L.forEach(x=>K[x.n]=Object.assign({},U[x.n])); R=KVB.rencana(d,q.L,K,U,[],'t'); const TT=R.tambah.filter(t=>t.sheet==='Transaksi');
  cek('L5 tulis: 4 transaksi; hanya bagian cicilan & masuk yang bertanda PJ001',TT.length===4&&TT.filter(t=>t.values['Id Pinjaman']==='PJ001').length===2&&TT.find(t=>t.values['Anggaran Id']===aK.id).values['Id Pinjaman']==='PJ001'&&TT.find(t=>t.values['Anggaran Id']==='A03').values['Id Pinjaman']==='',JSON.stringify(TT.map(t=>[t.values['Anggaran Id'],t.values['Id Pinjaman'],t.values.Jumlah])));
  rr=MZ.terapkanLokal(rr,R); d=MZ.bangun(rr);
  let h=KVL.hitung(d,d.pinj[0],'2026-09-30');
  cek('L6 sisa = pokok 5jt + diterima 2jt − cicilan 1jt = 6jt; realisasi Listrik 300rb masuk anggaran',h.sisa===600000000&&h.cair===700000000&&h.bayar===100000000&&MZ.realisasi(d).A03['202609']===30000000&&KVB.cek(d).every(c=>c.ok||!['nominal','subjek'].includes(c.id)),JSON.stringify([h.sisa,h.cair,h.bayar]));
  cek('L6b daftar penerima: Sep sudah sesuai',KVL.daftar(d,KVL.penerima(d)[0]).every(o=>o.ok)&&!KVL.belum(d).length);
  // L7 Okt: transfer 1.550.000 → usulan dari bulan lalu, selisih +50.000 ditandai
  const s10=doc('202610',10500000,8950000,[{tgl:'2026-10-05',cb:'TRSF E-BANKING DB 0510/FTSCY/WS3 9988776655 KERABAT',jml:-1550000}],'2026-10-01','2026-10-31');
  rr=MZ.terapkanLokal(rr,IMPOR.rencana(d,[IMPOR.dokumen(d,s10,'BCA 5142',null,{})],[],{},[],'t')); d=MZ.bangun(rr);
  q=KVB.antrean(d,{}); U=KVB.klasifikasi(d,q.L,[]); const u7=U[q.L[0].n], o7=KVL.usulPaket(d,KVL.penerima(d)[0],q.L[0]);
  cek('L7 Okt: usulan = pecahan Sep, beda +50.000 ditandai (tidak pas → perlu dipilih)',u7.jenis==='pecah'&&o7.dari==='2026-09-05'&&o7.selisih===5000000&&/beda/.test(u7.why)&&u7.bagian.reduce((s,b)=>s+b.jml,0)===q.L[0].jml-5000000,JSON.stringify([u7.why,o7]));
  // L8 transaksi lama: Okt tersimpan sebagai pindah ke akun titipan + catatan pengeluaran manual di titipan → terapkan
  K={}; K[q.L[0].n]={jenis:'Pindah',angId:'P05',akunPindah:'TTP 4321'}; rr=MZ.terapkanLokal(rr,KVB.rencana(d,q.L,K,U,[],'t')); d=MZ.bangun(rr);
  rr=MZ.terapkanLokal(rr,{ubah:[],hapusBaris:[],tambah:[KVT.baris(d,{tgl:'2026-10-06',akun:'TTP 4321',pos:'Keluar',jml:30000000,angId:'A03'}),KVT.baris(d,{tgl:'2026-10-06',akun:'TTP 4321',pos:'Keluar',jml:25000000,angId:'A04'})]}); d=MZ.bangun(rr);
  let p=KVL.penerima(d)[0], L=KVL.daftar(d,p), o8=L.find(o=>!o.ok), DB=KVL.dobelTampungan(d,p,L);
  cek('L8 daftar: Okt pindah ke titipan belum sesuai; 2 catatan titipan terdeteksi dobel',L.length===3&&o8&&o8.g.t.pindah&&o8.usul.jenis==='pecah'&&DB.length===2&&KVL.belum(d)[0].n===1,JSON.stringify([L.map(o=>o.ok),DB.length]));
  const nSem=d.trx.filter(t=>t.akun==='TTP 4321'&&t.pindah).length;
  let H8=KVL.rencanaTerapkan(d,p,[{kvId:o8.g.kvId,bagian:[{angId:'A03',jml:30000000,pinj:''},{angId:'A04',jml:25000000,pinj:''},{angId:aK.id,jml:100000000,pinj:'PJ001'}]}],DB.map(t=>t.id));
  rr=MZ.terapkanLokal(rr,H8.R); d=MZ.bangun(rr); p=KVL.penerima(d)[0];
  const g8=d.trx.filter(t=>t.kvId===o8.g.kvId);
  cek('L8b terapkan: pindah jadi 3 pecahan (total = koran), sisi titipan & 2 catatan dobel dihapus, cicilan PJ001',nSem===1&&g8.length===3&&g8.every(t=>!t.pindah&&!t.idPindah)&&g8.reduce((s,t)=>s+t.jml,0)===155000000&&g8.find(t=>t.angId===aK.id).idPinjaman==='PJ001'&&!d.trx.some(t=>t.akun==='TTP 4321')&&KVL.daftar(d,p).every(o=>o.ok),JSON.stringify(g8.map(t=>[t.angId,t.jml,t.idPinjaman])));
  h=KVL.hitung(d,d.pinj[0],'2026-10-31'); cek('L8c sisa hutang turun lagi 1jt = 5jt; cek uji nominal tetap lolos',h.sisa===500000000&&KVB.cek(d).find(c=>c.id==='nominal').ok,JSON.stringify(h.sisa));
  // L9 aturan tampungan & kategori untuk penerima lain; L11 tanggal mulai
  R=KVL.rencanaPenerima(d,null,{nama:'Isi dompet B',kenali:'0812-3456-7890',aturan:'kategori',komp:[{angId:'A05',jml:0}],pinj:'',mulai:'2026-10-01',aktif:true}); rr=MZ.terapkanLokal(rr,R); d=MZ.bangun(rr);
  const s11=doc('202611',8950000,8850000,[{tgl:'2026-11-03',cb:'GOPAY TOP UP 6281234567890',jml:-100000}],'2026-11-01','2026-11-30');
  rr=MZ.terapkanLokal(rr,IMPOR.rencana(d,[IMPOR.dokumen(d,s11,'BCA 5142',null,{})],[],{},[],'t')); d=MZ.bangun(rr);
  q=KVB.antrean(d,{}); U=KVB.klasifikasi(d,q.L,[]);
  cek('L9 top up ke nomor lain = kategori tetap (bukan ragu, bukan pindah)',U[q.L[0].n].angId==='A05'&&U[q.L[0].n].jenis==='Keluar'&&U[q.L[0].n].tier==='aturan',JSON.stringify(U[q.L[0].n]));
  { const x=q.L[0], tulisK=(pj)=>{const K={};K[x.n]={jenis:'pecah',pos:'Keluar',merch:'',bagian:[{angId:'A05',jml:6000000},Object.assign({angId:aK.id,jml:4000000},pj===undefined?{}:{pinj:pj})]};return KVB.rencana(d,q.L,K,U,[],'t').tambah.filter(t=>t.sheet==='Transaksi');};
    const R1=tulisK(undefined), R2=tulisK('');
    cek('L16 Kategorikan: pecahan bersubjek pinjaman tertaut (satu-satunya hutang), bisa dilepas sendiri; pecahan biasa tanpa tanda',R1.find(t=>t.values['Anggaran Id']===aK.id).values['Id Pinjaman']==='PJ001'&&R1.find(t=>t.values['Anggaran Id']==='A05').values['Id Pinjaman']===''&&R2.find(t=>t.values['Anggaran Id']===aK.id).values['Id Pinjaman']==='',JSON.stringify([R1.map(t=>t.values['Id Pinjaman']),R2.map(t=>t.values['Id Pinjaman'])])); }
  const pB=KVL.penerima(d).find(x=>x.nama==='Isi dompet B');
  cek('L11 mulai berlaku: baris sebelum tanggal mulai tidak dikenali',!KVL.kenal(d,'GOPAY TOP UP 6281234567890','2026-09-15')&&KVL.kenal(d,'GOPAY TOP UP 6281234567890','2026-10-02').p===pB);
  // L12 ubah paket jadi 2 bagian → baris ketiga dihapus, bukan ditambah
  R=KVL.rencanaPenerima(d,p.id,{nama:'Kerabat A',kenali:'9988776655',aturan:'paket',komp:[{angId:'A03',jml:30000000},{angId:aK.id,jml:100000000}],pinj:'PJ001',mulai:'',aktif:true});
  cek('L12 ubah penerima: 1 baris dihapus, Jumlah bagian 2 diganti, tanpa baris baru',R.hapusBaris.length===1&&!R.tambah.length&&R.ubah.some(u=>u.kolom==='Anggaran Id'&&u.baru===aK.id),JSON.stringify(R));
  // L15 tabel setahun di laci + kolom Keterangan
  { const r15=KVL.hitung(d,d.pinj[0],'2026-12-01'), B=KVL.setahun(r15,'2026'), sep=B[8], okt=B[9], agu=B[7];
    cek('L15 setahun: Agu kosong (sebelum mulai), Sep diterima 2jt · dibayar 1jt · sisa 6jt · 2 transaksi, Okt sisa 5jt',agu.sisa==null&&sep.cair===200000000&&sep.bayar===100000000&&sep.sisa===600000000&&sep.n===2&&okt.sisa===500000000&&KVL.tahun(r15).join()==='2026',JSON.stringify(B.slice(7,11)));
    const R15=KVL.rencanaPinjaman(d,'PJ001',{nama:'Hutang kerabat',jenis:'Hutang',pokok:500000000,tgl:'2026-09-01',akun:'BCA 5142',ket:'tanpa bunga'}), d15=MZ.bangun(MZ.terapkanLokal(rr,R15));
    cek('L15b keterangan pinjaman tersimpan di kolom Keterangan',R15.ubah.length===1&&R15.ubah[0].kolom==='Keterangan'&&d15.pinj[0].ket==='tanpa bunga',JSON.stringify(R15.ubah)); }
  // L17 laci transaksi: pecah ulang transaksi paket — bagian pinjaman tetap/tertaut, pilihan kosong melepas
  { const g=d.trx.filter(t=>t.kvId&&t.tgl==='2026-09-05').sort((x,y)=>x._r-y._r), t=g[0];
    const Ra=KVT.rencanaPecah(d,t,[{angId:'A03',jml:30000000},{angId:aK.id,jml:120000000}]).R, da=MZ.bangun(MZ.terapkanLokal(rr,Ra)), ga=da.trx.filter(x=>x.kvId===t.kvId);
    const Rb=KVT.rencanaPecah(d,t,[{angId:'A03',jml:30000000},{angId:aK.id,jml:120000000,pinj:''}]).R, db=MZ.bangun(MZ.terapkanLokal(rr,Rb)), gb=db.trx.filter(x=>x.kvId===t.kvId);
    cek('L17 pecah di laci transaksi: bagian hutang tertaut PJ001 (tebakan), bisa dilepas, subjek biasa tanpa tanda',ga.length===2&&ga.find(x=>x.angId===aK.id).idPinjaman==='PJ001'&&ga.find(x=>x.angId==='A03').idPinjaman===''&&gb.find(x=>x.angId===aK.id).idPinjaman==='',JSON.stringify(ga.map(x=>[x.angId,x.idPinjaman]))); }
  // L18–L19 talangan: biaya di akun Ditalangi bertanda pinjaman, SATU baris Terima per pinjaman × kelompok × bulan, disusun otomatis
  { const h0=KVL.hitung(d,d.pinj[0],'2026-12-01').sisa, R18=KVL.rencanaTalangan(d,{tgl:'2026-11-20',pinj:'PJ001',baris:[{angId:'A05',jml:150000000,ket:'SPP Nov'},{angId:'A03',jml:50000000,merch:'PLN'},{angId:'A04',jml:20000000,kel:'B'}]}).R;
    let r18=MZ.terapkanLokal(rr,R18), d18=MZ.bangun(r18); const T=d18.trx.filter(t=>t.akun==='Ditalangi'), M=T.filter(t=>t.pos==='Masuk'), K=T.filter(t=>t.pos==='Keluar');
    const s18=MZ.saldo(d18,MZ.rekonList(d18).slice().sort())['Ditalangi'], h18=KVL.hitung(d18,d18.pinj[0],'2026-12-01');
    cek('L18 talangan 3 biaya: 3 baris biaya (bertanda pinjaman) + 2 baris Terima (hutang baru 2jt, bulanan 200rb), hutang +2,2jt, saldo Ditalangi 0',R18.tambah.filter(t=>t.sheet==='Akun').length===1&&K.length===3&&K.every(t=>t.idPinjaman==='PJ001')&&M.length===2&&M.find(t=>/-H$/.test(t.id)).jml===200000000&&M.find(t=>/-B$/.test(t.id)).jml===20000000&&h18.sisa===h0+220000000&&h18.bulanan===20000000&&Object.values((s18||{}).per||{0:0}).every(v=>v===0),JSON.stringify([T.map(t=>[t.id,t.pos,t.jml,t.idPinjaman]),h18.sisa-h0]));
    cek('L18b talangan kedua tidak membuat akun lagi; subjek pinjaman ditolak',KVL.rencanaTalangan(d18,{tgl:'2026-11-21',jml:1000,angId:'A05',pinj:'PJ001'}).R.tambah.filter(t=>t.sheet==='Akun').length===0&&(()=>{try{KVL.rencanaTalangan(d18,{tgl:'2026-11-21',jml:1000,angId:aK.id,pinj:'PJ001'});return false;}catch(e){return /pengeluaran/.test(e.message);}})());
    const k=K.find(t=>t.angId==='A05'), mH=M.find(t=>/-H$/.test(t.id));
    const Ru=KVL.susunTalangan(d18,KVT.rencanaUbah(d18,k,{v:'A:A05',merch:'',ket:'SPP Nov',tgl:'2026-11-22',akun:'Ditalangi',jml:160000000,biaya:0,pinj:'PJ001'}).R), d18b=MZ.bangun(MZ.terapkanLokal(r18,Ru)), mb=d18b.trx.find(t=>t.id===mH.id);
    cek('L18c ubah jumlah satu biaya → total Terima ikut (2,1jt), tanggal = biaya terakhir',mb&&mb.jml===210000000&&mb.tgl==='2026-11-22'&&d18b.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Masuk').length===2,JSON.stringify(mb&&[mb.jml,mb.tgl]));
    const Rh=KVL.susunTalangan(d18,KVT.rencanaHapus(d18,[k]).R||KVT.rencanaHapus(d18,[k])), d18c=MZ.bangun(MZ.terapkanLokal(r18,Rh));
    cek('L18d hapus satu biaya → Terima berkurang; hapus semua biaya kelompok → Terima-nya hilang',d18c.trx.find(t=>t.id===mH.id).jml===50000000&&(()=>{const L=d18.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Keluar'&&/^TLB-/.test(t.id));const R2=KVL.susunTalangan(d18,{ubah:[],tambah:[],hapusBaris:L.map(t=>({sheet:'Transaksi',row:t._r}))});return !MZ.bangun(MZ.terapkanLokal(r18,R2)).trx.some(t=>/-B$/.test(t.id));})());
    cek('L18e susun idempoten: tidak ada perubahan bila sudah rapi',(()=>{const R0=KVL.susunTalangan(d18,{ubah:[],tambah:[],hapusBaris:[]});return !R0.ubah.length&&!R0.tambah.length&&!R0.hapusBaris.length;})());
    cek('J6 jalur SEBELUM menyusun talangan: ubah jumlah biaya lewat jalur = sama dengan susunTalangan langsung',(()=>{ const k2=d18.trx.find(t=>t.akun==='Ditalangi'&&t.pos==='Keluar'&&t.idPinjaman), R=KVT.rencanaUbah(d18,k2,{v:'A:'+k2.angId,merch:'',ket:'',tgl:k2.tgl,akun:'Ditalangi',jml:k2.jml+1000000,biaya:0,pinj:k2.idPinjaman}).R, R2=JSON.parse(JSON.stringify(R)); JALUR.sebelum(d18,R); KVL.susunTalangan(d18,R2); return JSON.stringify(R)===JSON.stringify(R2)&&R.ubah.some(u=>/^TLM-/.test((d18.trx.find(t=>t._r===u.row)||{}).id||'')); })());
    // L19 model lama (Terima per biaya, biaya tanpa Id Pinjaman) dirapikan jadi satu Terima
    const aM=KVL.angPinj(d18,'Hutang','Masuk'), lama=[1,2].flatMap(i=>{const b='TLG-lama'+i, m=KVT.baris(d18,{tgl:'2026-12-01',akun:'Ditalangi',pos:'Masuk',jml:1000000*i,angId:aM.id,pinj:'PJ001'}), x=KVT.baris(d18,{tgl:'2026-12-01',akun:'Ditalangi',pos:'Keluar',jml:1000000*i,angId:'A05'}); m.values.Id=b+'-M'; m.values['Id Pinjaman']='PJ001'; x.values.Id=b+'-K'; x.values['Id Pinjaman']=''; return [m,x];});
    const r19=MZ.terapkanLokal(r18,{ubah:[],hapusBaris:[],tambah:lama}), d19=MZ.bangun(r19), R19=KVL.susunTalangan(d19,{ubah:[],tambah:[],hapusBaris:[]}), d19b=MZ.bangun(MZ.terapkanLokal(r19,R19));
    const M19=d19b.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Masuk'&&t.tgl==='2026-12-01');
    cek('L19 data lama: 2 Terima per biaya → 1 Terima 30rb, biayanya diberi Id Pinjaman, sisa hutang sama',M19.length===1&&M19[0].jml===3000000&&d19b.trx.filter(t=>/^TLG-lama/.test(t.id)&&t.pos==='Keluar').every(t=>t.idPinjaman==='PJ001')&&KVL.hitung(d19b,d19b.pinj[0],'2026-12-31').sisa===KVL.hitung(d19,d19.pinj[0],'2026-12-31').sisa,JSON.stringify(M19.map(t=>[t.id,t.jml])));
    // L19b rumus per bulan: sisa = sisa bulan lalu + bulanan + hutang baru − dibayar, mulai bulan tanggal pokok
    const B19=KVL.setahun(KVL.hitung(d19b,d19b.pinj[0],'2026-12-31'),'2026'); let ok=true, s0=null;
    B19.forEach(m=>{ if(m.sisa==null) return; if(s0!=null&&m.sisa!==s0+m.bulanan+m.baru-m.bayar) ok=false; s0=m.sisa; });
    cek('L19b tabel: tiap bulan sisa = sisa lalu + bulanan + hutang baru − dibayar; Agu (sebelum pokok) kosong; Sep = pokok + Sep',ok&&B19[7].sisa==null&&B19[8].sisa===500000000+B19[8].bulanan+B19[8].baru-B19[8].bayar,JSON.stringify(B19.slice(7).map(m=>[m.ym,m.bulanan,m.baru,m.bayar,m.sisa]))); }
  // E1–E7 catatan dari Excel (CSV)
  { const c=KVX.csv('\uFEFF# catatan\r\nTanggal;Jumlah;Keterangan\r\n05/12/2026;1.500.000;"a;b ""x"""\r\n\r\n2026-12-06;1500000,5;\r\n');
    cek('E1 CSV: BOM, #, pemisah ;, kutip; angka & tanggal Indonesia',c.length===3&&c[1].sel[2]==='a;b "x"'&&KVX.angka('1.500.000')===150000000&&KVX.angka('Rp 1,500,000')===150000000&&KVX.angka('1500000,5')===150000050&&KVX.angka('-25.000')===-2500000&&KVX.tgl('05/12/2026')==='2026-12-05'&&KVX.tgl('5-Des-26')==='2026-12-05'&&KVX.tgl('2026-12-5')==='2026-12-05'&&KVX.tgl('31/02/2026')===''&&KVX.tgl('46361')==='2026-12-05',JSON.stringify([c,KVX.tgl('46361')]));
    const k=(x,p)=>{const r=KVX.kategori(d,x,p);return r.a?r.a.id:'E:'+r.e;};
    cek('E2 kategori: jalur lengkap, cukup subjek, Anggaran Id, arah salah ditolak',k('Rumah › Utilitas › Listrik','Keluar')==='A03'&&k('rumah > utilitas > air','Keluar')==='A04'&&k('Listrik','Keluar')==='A03'&&k('A05','Keluar')==='A05'&&/tidak ditemukan/.test(k('Gaji','Keluar'))&&/tidak ditemukan/.test(k('Pulsa','Keluar')),JSON.stringify([k('Listrik','Keluar'),k('Gaji','Keluar')]));
    const csvT='Tanggal;Ditalangi oleh;Kategori;Jumlah;Merchant;Keterangan\n2026-11-25;Hutang kerabat;Rumah › Utilitas › Listrik;300.000;PLN;token\n26/11/2026;hutang kerabat;Air;200000;PDAM;\n27/11/2026;Orang lain;Air;1000;;\n';
    let H=KVX.periksa(d,'talangan',KVX.baca(d,'talangan',csvT)); const h0=KVL.hitung(d,d.pinj[0],'2026-12-01').sisa;
    cek('E3 talangan: 2 siap, 1 bermasalah (hutang tidak ada)',H.filter(o=>o.ok).length===2&&/tidak ditemukan/.test(H[2].e[0]),JSON.stringify(H.map(o=>o.e)));
    let rE=MZ.terapkanLokal(rr,KVX.rencana(d,'talangan',H.filter(o=>o.ok)).R), dE=MZ.bangun(rE);
    const kT=dE.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Keluar');
    cek('E3b talangan diimpor: 2 biaya + 1 Terima, merchant & ket per baris, hutang +500rb; impor ulang = sudah ada',dE.trx.filter(t=>t.akun==='Ditalangi').length===3&&kT.find(t=>t.angId==='A03').merch==='PLN'&&kT.find(t=>t.angId==='A03').ket==='token'&&KVL.hitung(dE,dE.pinj[0],'2026-12-01').sisa===h0+50000000&&KVX.periksa(dE,'talangan',KVX.baca(dE,'talangan',csvT)).filter(o=>o.sudah).length===2,JSON.stringify(kT.map(t=>[t.angId,t.merch,t.ket])));
    // E3c–E3e rincian Terima, pindah kelompok, CSV unduh → impor ulang dikenali; Grup kosong ikut baris di atasnya
    { const csvG='Tanggal;Ditalangi oleh;Kategori;Jumlah;Merchant;Keterangan;Grup\n2026-11-20;Hutang kerabat;Listrik;100.000;;Bulanan rumah;Bulanan\n2026-11-20;Hutang kerabat;Air;50.000;;Opah;\n2026-11-21;Hutang kerabat;Listrik;30.000;;Denda;Hutang Baru\n2026-11-21;Hutang kerabat;Air;20.000;;Lain;\n';
      const HG=KVX.periksa(dE,'talangan',KVX.baca(dE,'talangan',csvG)); const rG=MZ.terapkanLokal(rE,KVX.rencana(dE,'talangan',HG.filter(o=>o.ok)).R), dG=MZ.bangun(rG);
      const MG=dG.trx.filter(t=>/^TLM-/.test(t.id)&&t.bln==='202611'), mB=MG.find(t=>/-B$/.test(t.id)), X=mB&&KVL.rincianTerima(dG,mB);
      cek('E3c Grup kosong = sama dengan baris di atasnya; rincian Terima: Total, Bulanan 150rb (2), Hutang baru ikut',HG.map(o=>o.kel).join('')==='BBHH'&&X&&X.G[0].jml===15000000&&X.G[0].L.length===2&&X.jml===X.G[0].jml+X.G[1].jml&&X.G[1].L.some(t=>KVT.polos(t.ket)==='Denda'),JSON.stringify([HG.map(o=>o.kel),X&&X.G.map(g=>[g.k,g.jml,g.L.length])]));
      const opah=X.G[0].L.find(t=>KVT.polos(t.ket)==='Opah'), dP=MZ.bangun(MZ.terapkanLokal(rG,KVL.rencanaKelompok(dG,[opah],'H'))), XP=KVL.rincianTerima(dP,dP.trx.find(t=>t.id===mB.id));
      cek('E3d ⇅ pindah biaya Bulanan → Hutang baru: Terima Bulanan 100rb, total sama, sisa hutang sama',XP&&XP.G[0].jml===10000000&&XP.jml===X.jml&&KVL.hitung(dP,dP.pinj[0],'2026-12-31').sisa===KVL.hitung(dG,dG.pinj[0],'2026-12-31').sisa&&KVL.hitung(dP,dP.pinj[0],'2026-12-31').bulanan===KVL.hitung(dG,dG.pinj[0],'2026-12-31').bulanan-5000000,JSON.stringify(XP&&XP.G.map(g=>[g.k,g.jml])));
      const csvU=KVX.tulisCsv(KVX.csvTalangan(dG,X.L)), HU=KVX.periksa(dG,'talangan',KVX.baca(dG,'talangan',csvU));
      cek('E3e Data CSV: format template Talangan, kelompok ikut, diimpor ulang = semua sudah ada',/Kelompok/.test(csvU.split('\r\n')[0])&&HU.length===X.L.length&&HU.every(o=>o.sudah)&&HU.filter(o=>o.kel==='B').length===2,JSON.stringify(HU.map(o=>[o.kel,o.sudah,o.e])));
      // E3f data lama tanpa kelompok (semua Hutang baru) → impor ulang file yang sama dengan kolom Grup: kelompoknya dibetulkan, tidak ada baris baru
      { const tanpa=csvG.replace(/;Grup\n/,'\n').replace(/;(Bulanan|Hutang Baru)?\n/g,'\n'), rL=MZ.terapkanLokal(rE,KVX.rencana(dE,'talangan',KVX.periksa(dE,'talangan',KVX.baca(dE,'talangan',tanpa)).filter(o=>o.ok)).R), dL=MZ.bangun(rL);
        const HL=KVX.periksa(dL,'talangan',KVX.baca(dL,'talangan',csvG)), dL2=MZ.bangun(MZ.terapkanLokal(rL,KVX.rencana(dL,'talangan',HL.filter(o=>o.ok)).R)), hb=KVL.hitung(dL2,dL2.pinj[0],'2026-12-31'), hg=KVL.hitung(dG,dG.pinj[0],'2026-12-31');
        const HL2=KVX.periksa(dL2,'talangan',KVX.baca(dL2,'talangan',csvG));
        cek('E3f impor ulang dengan Grup: 2 biaya dipindah ke Bulanan, jumlah baris tetap, hasil = impor langsung; impor ketiga = semua sudah ada',KVL.hitung(dL,dL.pinj[0],'2026-12-31').bulanan===KVL.hitung(dE,dE.pinj[0],'2026-12-31').bulanan&&HL.filter(o=>o.ganti).length===2&&dL2.trx.length===dL.trx.length+1&&hb.bulanan===hg.bulanan&&hb.baru===hg.baru&&hb.sisa===hg.sisa&&HL2.every(o=>o.sudah),JSON.stringify([HL.map(o=>[o.kel,!!o.ganti,o.sudah]),hb.bulanan,hg.bulanan,dL2.trx.length-dL.trx.length]));
      }
      // E3g–E3i CSV unduhan: koma, dd/mm/yyyy, urutan Tanggal·Bulan·…·Kategori·Keterangan·Jumlah; kolom Bulan; pencarian
      { const L=dG.trx.filter(t=>t.akun==='Ditalangi'&&t.pos==='Keluar'&&t.bln==='202611'), c=KVX.tulisCsv(KVX.csvTalangan(dG,L)), b=c.replace(/^\uFEFF/,'').split('\r\n');
        cek('E3g Data CSV: pemisah koma, judul Tanggal,Bulan,Ditalangi oleh,Kategori,Keterangan,Jumlah,Merchant,Kelompok, tanggal 20/11/2026, bulan Nov 2026, impor ulang = sudah ada',b[0]==='Tanggal,Bulan,Ditalangi oleh,Kategori,Keterangan,Jumlah,Merchant,Kelompok'&&b.some(l=>/^20\/11\/2026,Nov 2026,Hutang kerabat,/.test(l))&&KVX.periksa(dG,'talangan',KVX.baca(dG,'talangan',c)).every(o=>o.sudah),JSON.stringify(b.slice(0,3)));
        const csvB='Tanggal,Bulan,Ditalangi oleh,Kategori,Keterangan,Jumlah\n03/12/2026,Nov 2026,Hutang kerabat,Listrik,telat,10000\n04/12/2026,Jan,Hutang kerabat,Air,,20000\n05/12/2026,,Hutang kerabat,Air,,30000\n06/12/2026,Bulan13,Hutang kerabat,Air,,1\n', HB=KVX.periksa(dG,'talangan',KVX.baca(dG,'talangan',csvB));
        cek('E3h kolom Bulan: "Nov 2026" → 202611, "Jan" → Jan tahun depan (dekat tanggal), kosong → dari tanggal, salah → ditolak',HB[0].bln==='202611'&&HB[1].bln==='202701'&&HB[2].bln===''&&HB[3].e.length===1&&MZ.bangun(MZ.terapkanLokal(rG,KVX.rencana(dG,'talangan',HB.filter(o=>o.ok)).R)).trx.find(t=>t.pos==='Keluar'&&t.akun==='Ditalangi'&&t.jml===1000000).bln==='202611',JSON.stringify(HB.map(o=>[o.bln,o.e])));
        const F0=(o)=>KVT.saring(dG,Object.assign(KVT.F0(),o)), x=KVT.baris(dG,{tgl:'2026-11-03',akun:'BCA 5142',pos:'Keluar',jml:5000000,angId:'A03',ket:'Gopay top up 082223344'}), dS=MZ.bangun(MZ.terapkanLokal(rG,{ubah:[],hapusBaris:[],tambah:[x]})), F1=(q)=>KVT.saring(dS,Object.assign(KVT.F0(),{q})).length;
        cek('E3i cari: tiap kata urutan bebas, nomor panjang = teks ATAU nominal, nama pinjaman, saringan Pinjaman',F1('gopay top up 0822233')===1&&F1('top up gopay')===1&&F1('gopay 50000')===1&&F1('gopay 0899')===0&&F0({q:'hutang kerabat'}).length>=4&&F0({pinjs:['PJ001']}).length>=4&&F0({pinjs:['PJ001']}).every(o=>o.cocok.every(t=>t.idPinjaman==='PJ001'))&&KVT.nilaiDim(dG,KVT.F0(),'pinjs').some(v=>v.v==='PJ001'&&v.l[0]==='Hutang kerabat'),JSON.stringify([F1('gopay top up 0822233'),F1('gopay 50000'),F0({q:'hutang kerabat'}).length]));
      }
      // E3j kunci manual bulan tanpa koran: Ditalangi Nov 2026 dikunci → ubah/hapus/tambah ditolak; buka → bisa lagi; bulan berkoran dilewati
      { const BM=KVL.bulanManual(dG,'Ditalangi','2026'), RK=KVL.rencanaKunciManual(dG,'Ditalangi',['202611'],true,'2026-12-20 00:20'), rK=MZ.terapkanLokal(rG,RK.R), dK=MZ.bangun(rK), kx=dK.trx.find(t=>t.akun==='Ditalangi'&&t.pos==='Keluar'&&t.rekon==='202611');
        const tolak=(f)=>{try{f();return false;}catch(e){return /dikunci/.test(e.message);}};
        const bank=dG.konv[0], RB=bank?KVL.rencanaKunciManual(dG,bank.akun,[bank.rekon],true,'x'):{kena:[],lewat:['-']};
        const RU=KVL.rencanaKunciManual(dK,'Ditalangi',['202611'],false,''), dU=MZ.bangun(MZ.terapkanLokal(rK,RU.R));
        cek('E3j kunci manual: bulan Ditalangi tanpa koran terdaftar, dikunci → ubah/hapus/talangan baru ditolak, Terima tidak disusun ulang; buka → bisa; bulan berkoran dilewati',BM.some(x=>x.ym==='202611'&&x.n>0&&!x.kunci)&&RK.kena.length===1&&KV.terkunci(dK,'Ditalangi','202611')&&KVL.bulanManual(dK,'Ditalangi','2026').find(x=>x.ym==='202611').kunci&&KVT.rencanaHapus(dK,[kx]).lewat.kunci===1&&tolak(()=>KVL.rencanaTalangan(dK,{tgl:'2026-11-22',pinj:'PJ001',baris:[{angId:'A05',jml:100}]}))&&tolak(()=>KVL.rencanaKelompok(dK,[kx],KVL.kelompokK(kx.id)==='B'?'H':'B'))&&KVL.susunTalangan(dK,{ubah:[],tambah:[],hapusBaris:[]}).ubah.length===0&&RU.R.hapusBaris.length===1&&!KV.terkunci(dU,'Ditalangi','202611')&&RB.kena.length===0&&RB.lewat.length===1,JSON.stringify([BM,RK.kena,RB]));
      }
      // E3k ubah massal Pinjaman & kategori pinjaman
      { const t0=dG.trx.find(t=>t.pos==='Keluar'&&!t.pindah&&!t.idPinjaman&&t.akun!=='Ditalangi'&&!KV.terkunci(dG,t.akun,t.rekon)&&!MZ.subjPinjaman(dG.angBy[t.angId]||{})), tl=dG.trx.find(t=>t.akun==='Ditalangi'&&t.pos==='Keluar');
        const H=KVT.rencanaMassal(dG,[t0,tl],'pinj',{pinj:'PJ001'}), dM=MZ.bangun(MZ.terapkanLokal(rG,H.R)), t1=dM.trx.find(t=>t._r===t0._r), a1=dM.angBy[t1.angId];
        const s0=KVL.hitung(dG,dG.pinj[0],'2026-12-31'), s1=KVL.hitung(dM,dM.pinj[0],'2026-12-31');
        const H2=KVT.rencanaMassal(dM,[t1],'pinj',{pinj:''}), t2=MZ.bangun(MZ.terapkanLokal(MZ.terapkanLokal(rG,H.R),H2.R)).trx.find(t=>t._r===t0._r);
        const aB=dM.ang.find(a=>MZ.subjPinjaman(a)&&MZ.jenisPinjaman(a)==='Hutang'&&a.pos==='Keluar'), H3=KVT.rencanaMassal(dG,[t0],'subjek',{angId:aB.id,pinj:'PJ001'}), H4=KVT.rencanaMassal(dM,[t1],'subjek',{angId:t0.angId});
        const v3=(H3.R.ubah.find(u=>u.kolom==='Id Pinjaman')||{}).baru, v4=(H4.R.ubah.find(u=>u.kolom==='Id Pinjaman')||{}).baru;
        cek('E3k massal Pinjaman: subjek ikut jadi Bayar hutang, sisa berkurang; Ditalangi dilewati; lepas = tanpa tautan; ganti kategori ke subjek pinjaman → tertaut, ke kategori biasa → lepas',H.n===1&&H.lewat.subjek===1&&t1.idPinjaman==='PJ001'&&MZ.subjPinjaman(a1)&&a1.pos==='Keluar'&&s1.sisa===s0.sisa-t0.bersih&&!t2.idPinjaman&&v3==='PJ001'&&v4==='',JSON.stringify([H.n,H.lewat,t1.idPinjaman,a1&&a1.subj,s1.sisa-s0.sisa,v3,v4]));
      }
    }
    const csvM='Tanggal;Akun;Arah;Kategori;Jumlah;Merchant;Keterangan\n2026-12-03;TTP 4321;Keluar;Makan online;45.000;Warung;makan siang\n2026-10-05;BCA 5142;Keluar;Listrik;1.550.000;;\n2026-12-04;BCA 5142;Bayar;Air;1;;\n';
    H=KVX.periksa(dE,'manual',KVX.baca(dE,'manual',csvM));
    cek('E4 catatan manual: baris tampungan siap, baris yang mirip koran diberi peringatan, arah salah ditolak',H[0].ok&&!H[0].awas&&H[1].ok&&/koran/.test(H[1].awas)&&/arah/.test(H[2].e.join()),JSON.stringify(H.map(o=>[o.ok,o.awas,o.e])));
    const rM=MZ.terapkanLokal(rE,KVX.rencana(dE,'manual',[H[0]]).R), dM=MZ.bangun(rM);
    cek('E4b catatan manual tersimpan dengan merchant & keterangan; impor ulang = sudah tercatat',dM.trx.some(t=>t.akun==='TTP 4321'&&t.jml===4500000&&t.merch==='Warung'&&t.ket==='makan siang')&&KVX.periksa(dM,'manual',KVX.baca(dM,'manual',csvM))[0].sudah==='sudah tercatat');
    const csvR='Grup;Tanggal;Akun;Kategori;Jumlah;Merchant;Keterangan\nA;2026-10-05;BCA 5142;Listrik;1.000.000;PLN;token Okt\nA;2026-10-05;BCA 5142;Air;550.000;PDAM;\n;2026-10-06;BCA 5142;Air;777.000;;\n';
    H=KVX.periksa(dM,'rincian',KVX.baca(dM,'rincian',csvR)); const kvOkt=H[0].koran&&H[0].koran.kv;
    cek('E5 rincian: grup A ketemu transaksi koran 5 Okt 1.550.000; baris tanpa pasangan ditolak',H[0].ok&&H[1].ok&&kvOkt&&H[0].koran.jml===155000000&&/tidak ada transaksi koran/.test(H[2].e.join()),JSON.stringify(H.map(o=>[o.ok,o.e])));
    const rR=MZ.terapkanLokal(rM,KVX.rencana(dM,'rincian',H.slice(0,2)).R), dR=MZ.bangun(rR), gR=dR.trx.filter(t=>t.kvId===kvOkt).sort((a,b)=>a._r-b._r);
    cek('E5b rincian diterapkan: 2 pecahan dengan merchant & keterangan sendiri, total tetap = koran; impor ulang = sudah sesuai',gR.length===2&&gR[0].angId==='A03'&&gR[0].merch==='PLN'&&/token Okt/.test(gR[0].ket)&&gR[1].merch==='PDAM'&&gR.reduce((x,t)=>x+t.jml,0)===155000000&&KVX.periksa(dR,'rincian',KVX.baca(dR,'rincian',csvR))[0].sudah==='sudah sesuai'&&KVB.cek(dR).find(c=>c.id==='nominal').ok,JSON.stringify(gR.map(t=>[t.angId,t.jml,t.merch,t.ket])));
    cek('E6 template & daftar: judul sesuai, contoh terbaca ulang',['talangan','manual','rincian'].every(j=>{const B=KVX.baca(d,j,KVX.tulisCsv(KVX.template(d,j)));return B.length>=2&&KVX.periksa(d,j,B).every(o=>!o.e.some(e=>/kategori|tanggal|jumlah/.test(e)));})&&KVX.daftar(d).some(r=>r[0]==='Kategori'&&r[1]==='Rumah › Utilitas › Listrik'));
    cek('E7 kolom wajib hilang → pesan jelas',(()=>{try{KVX.baca(d,'manual','Tanggal;Jumlah\n2026-01-01;5');return false;}catch(e){return /Kolom Akun, Kategori/.test(e.message);}})()); }
  // E8 tanggal panjang (Excel Inggris/Indonesia), bulan saja, nama kategori dengan "/", salah ketik, objek baru, kategori kosong ditebak, isian dari pratinjau
  { const r8=MZ.terapkanLokal(rr,{ubah:[],hapusBaris:[],tambah:[{sheet:'Anggaran',values:{'Anggaran Id':'A08',Pos:'Keluar',Kategori:'Transportasi',Subkategori:'Kendaraan Pribadi',Subjek:'BBM / Charging',Kelompok:'Biasa'}},{sheet:'Anggaran',values:{'Anggaran Id':'A09',Pos:'Keluar',Kategori:'Keuangan',Subkategori:'Biaya Non Rutin Bank',Subjek:'Denda Keterlambatan',Kelompok:'Biasa'}}]}); let d8=MZ.bangun(r8); const r8b=MZ.terapkanLokal(r8,{ubah:[],hapusBaris:[],tambah:[KVT.baris(d8,{tgl:'2026-10-02',akun:'TTP 4321',pos:'Keluar',jml:10000000,angId:'A03',merch:'PLN'})]}); d8=MZ.bangun(r8b);
    const ti=KVX.tglInfo('Jan 2026'), k=(x)=>{const r=KVX.kategori(d8,x,'Keluar');return (r.a?r.a.id:'E')+'|'+(r.catatan||r.e||'');};
    cek('E8 tanggal: "Saturday, 24 January 2026", "Sabtu, 24 Januari 2026", "January 24, 2026"; "Jan 2026" = tanggal 1 ditandai',KVX.tgl('Saturday, 24 January 2026')==='2026-01-24'&&KVX.tgl('Sabtu, 24 Januari 2026')==='2026-01-24'&&KVX.tgl('January 24, 2026')==='2026-01-24'&&ti.tgl==='2026-01-01'&&ti.kira&&KVX.tgl('Jan 2026')==='',JSON.stringify(ti));
    cek('E8b kategori: "BBM / Charging" satu nama, salah ketik "ransportasi"/"Keterlambata" dibaca dengan catatan, objek baru → subjek',k('Transportasi > Kendaraan Pribadi > BBM / Charging').startsWith('A08|')&&/^A08\|dibaca/.test(k('ransportasi > Kendaraan Pribadi > BBM / Charging'))&&/^A09\|dibaca/.test(k('Keuangan › Biaya Non Rutin Bank › Denda Keterlambata'))&&/^A03\|objek "Token" belum ada/.test(k('Rumah > Utilitas > Listrik > Token')),[k('ransportasi > Kendaraan Pribadi > BBM / Charging'),k('Rumah > Utilitas > Listrik > Token')].join(' ; '));
    const csv='Tanggal;Ditalangi oleh;Kategori;Jumlah;Merchant;Keterangan\nJan 2026;Hutang kerabat;;300.000;PLN;\nSaturday, 24 January 2026;Hutang kerabat;Tidak Ada;100.000;;\n';
    const B=KVX.baca(d8,'talangan',csv); let H=KVX.periksa(d8,'talangan',B);
    cek('E8c kategori kosong ditebak dari merchant (riwayat PLN → Listrik), kategori tak dikenal ditandai perlu dipilih',H[0].ok&&H[0].a.id==='A03'&&H[0].cat.some(c=>/ditebak/.test(c))&&H[0].cat.some(c=>/hanya bulan/.test(c))&&!H[1].ok&&H[1].perluKat,JSON.stringify(H.map(o=>[o.ok,o.a&&o.a.id,o.cat,o.e])));
    H=KVX.periksa(d8,'talangan',B,{[B[1].no]:{angId:'A04',tgl:'2026-01-20'}});
    cek('E8d isian dari pratinjau (kategori & tanggal) membuat baris siap',H[1].ok&&H[1].a.id==='A04'&&H[1].tgl==='2026-01-20'); }
  // L10 hapus pinjaman: tanda dilepas di transaksi & penerima
  const Hh=KVL.rencanaHapusPinjaman(d,'PJ001'); const rH=MZ.terapkanLokal(rr,Hh.R), dH=MZ.bangun(rH);
  cek('L10 hapus pinjaman: transaksi tetap, tanda & Id Pinjaman penerima dilepas',!dH.pinj.length&&!dH.trx.some(t=>t.idPinjaman)&&dH.trx.length===d.trx.length&&KVL.penerima(dH).every(x=>!x.pinj));
  // L13 ringkasan & privasi
  cek('L13 ringkasan memuat pinjaman & penerima, tanpa nama',/pinjaman: hutang 1/.test(KVL.ringkas(d))&&!/Kerabat|Isi dompet/.test(KVL.ringkas(d)));
  const sb=require('path').dirname(process.argv[1]); if (process.env.MZ_NAMA) cek('L13b tidak ada nama pribadi di sumber Pinjaman',['kvl.js','ui-l.js'].every(f=>!new RegExp(process.env.MZ_NAMA,'i').test(fs.readFileSync(sb+'/'+f,'utf8'))));   // MZ_NAMA='nama1|nama2' di perangkat sendiri; tidak ditulis di repo
  // L14 titipan → pokok awal: saldo akhir bulan sebelum tanggal mulai
  const s=MZ.saldo(d,MZ.rekonList(d).slice().sort()), dt=KVL.dariTitipan(d,s,'TTP 4321','2026-10-01');
  cek('L14 dari akun titipan: saldo awal −5jt + pindah Sep (tidak ada) → hutang 5jt',dt.jenis==='Hutang'&&dt.pokok===500000000,JSON.stringify(dt)); }
cek('W1 jarak hari kerja: Kamis 24 Des → Senin 28 Des = 1 (libur & akhir pekan dilewati)',KV.jarak('2026-12-24','2026-12-28')===1&&KV.jarak('2026-12-28','2026-12-24')===1&&KV.jarak('2026-09-10','2026-09-10')===0&&KV.jarak('2026-09-07','2026-09-10')===3&&KV.jarak('2026-09-11','2026-09-14')===1);

