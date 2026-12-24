/* uji-logika · mesin pindah: bereskan sekaligus, pelengkap Gojek, kartu, Susun (S), jalur simpan (J), kelonggaran v8.6, Belum dirinci, acak
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// P. bereskan pindah sekaligus
{
  // x: [akun, tgl, rupiah (− keluar), catatan, trx?]; trx = {p: akun pindah, id: Id Pindah, b: biaya, a: Anggaran Id}; sem = catatan tanpa koran
  const mk=(X,sem,o)=>{ const rw={values:{},formulas:{}},nk={}; Object.keys(MZ.SCHEMA).forEach(n=>rw.values[n]=[H(n).slice()]);
    [['BCA 5142','Bank'],['DBS 7001','Bank'],['GPY 1770','E-Wallet'],['SHP 1770','E-Wallet'],['TTP 3003','Bank']].forEach(([a,t],i)=>rw.values.Akun.push(row('Akun',{Akun:a,Tipe:t,'Saldo Awal':0,'Tanggal Saldo Awal':'2026-01-01',Urutan:i+1})));
    const A=[['A1','Keluar','Belanja','Harian','Belanja'],['A2','Masuk','Lain','Lain','Lain-lain'],['P1','Keluar','Pindah Akun','Pindah','Bank ke Bank'],['P2','Masuk','Pindah Akun','Pindah','Bank ke Bank'],['P5','Keluar','Pindah Akun','Pindah','E-Wallet'],['P6','Masuk','Pindah Akun','Pindah','E-Wallet']], ab=Object.fromEntries(A.map(a=>[a[0],a]));
    A.forEach(a=>rw.values.Anggaran.push(row('Anggaran',{'Anggaran Id':a[0],Pos:a[1],Kategori:a[2],Subkategori:a[3],Subjek:a[4]})));
    let no=0; const tx=(akun,tgl,r,cb,t,kv)=>{ const a=ab[t.a||(r<0?'P5':'P6')],j=Math.abs(r); rw.values.Transaksi.push(row('Transaksi',{Id:'T'+(++no),Tanggal:tgl,'Bulan Rekon':MZ.ymOfTgl(tgl),'Bulan Transaksi':KV.ymAng(tgl),Akun:akun,'Anggaran Id':a[0],Pos:a[1],Kategori:a[2],Subkategori:a[3],Subjek:a[4],Jumlah:j,'Biaya Transfer':t.b||0,'Jumlah Bersih':j-(t.b||0),'Catatan Bank':cb,'Akun Pindah':t.p||'','Id Pindah':t.id||'','Konversi Item Id':kv||''})); };
    X.forEach(([akun,tgl,r,cb,t])=>{ const id='KV-'+akun.replace(/\W/g,'')+'-'+MZ.ymOfTgl(tgl); nk[id]=(nk[id]||0)+1; const kv=id+'-'+String(nk[id]).padStart(3,'0');
      if(nk[id]===1) rw.values.Dokumen.push(row('Dokumen',{'Id Dokumen':id,Akun:akun,'Nama File':'x.pdf','Bulan Rekon':MZ.ymOfTgl(tgl),'Tgl Mulai':tgl.slice(0,8)+'01','Tgl Akhir':tgl.slice(0,8)+'31','Dikunci Pada':o&&o.kunci===id?'2026-02-01':''}));
      rw.values.Konversi.push(row('Konversi',{'Konversi Item Id':kv,'Id Konversi':id,Akun:akun,'Bulan Rekon':MZ.ymOfTgl(tgl),Tanggal:tgl,Debet:r<0?-r:0,Kredit:r>0?r:0,'Catatan Bank':cb})); if(t) tx(akun,tgl,r,cb,t,kv); });
    (sem||[]).forEach(([akun,tgl,r,cb,t])=>tx(akun,tgl,r,cb,t)); return rw; };
  const per=(rw)=>{ const D=MZ.bangun(rw),P=KV.pindah(D); return {D,P,B:KVP.periksa(D,P)}; };
  const beres=(rw)=>{ const a=per(rw),r2=MZ.terapkanLokal(rw,KVS.rencana(a.D,a.B.auto).R); return Object.assign(per(r2),{rw:r2,awal:a}); };
  const C=(D,ids)=>ids.every(i=>KVB.cek(D).find(c=>c.id===i).ok), INTI=['nominal','mutasi','pindah','sementara','lengkap','subjek'], TU='TRSF E-BANKING DB 2601/FTFVA/WS95271 70001/GOPAY TOPUP 081200001770', NL='GOPAY TOPUP 089900002222';
  // P1. seperti laporan pengguna: koran GoPay dikategorikan dulu, baris BCA sesudahnya membuat catatan sementara
  const d2=(n)=>String(n).padStart(2,'0'), X1=[],S1=[];
  for(let i=1;i<=18;i++){ X1.push(['BCA 5142','2026-01-'+d2(i+5),-501000,TU,{p:'GPY 1770',id:'I'+i,b:1000}],['GPY 1770','2026-01-'+d2(i+5),500000,'GoPay top up',{a:'A2'}]); S1.push(['GPY 1770','2026-01-'+d2(i+5),500000,TU,{p:'BCA 5142',id:'I'+i}]); }
  for(let i=1;i<=24;i++) X1.push(['BCA 5142','2026-01-'+d2(i+2),-101000,NL,{a:'A1'}]);
  let z=beres(mk(X1,S1)); cek('P1 sebelum: 18 sementara gagal cek, 18 bisa disambung',!C(z.awal.D,['sementara'])&&z.awal.B.auto.length===18&&z.awal.B.auto.every(a=>a.ganti)&&!z.awal.B.sisa.length);
  cek('P1 sesudah: semua cek lolos, sementara habis, tidak ada sisa',C(z.D,INTI)&&!z.D.trx.some(t=>!t.kvId)&&!z.B.auto.length&&!z.B.sisa.length&&z.P.filter(p=>p.status==='lengkap').length===18);
  cek('P1 nomor GoPay sendiri = berakhiran nama akun, walau nomor lain lebih sering',KV.nomorGopay(z.D.konv,'GPY 1770')==='00001770'&&KV.nomorGopay(z.D.konv)==='00002222');
  // P2. pasangan tertukar: baris 24 memakai baris GoPay 26 → tukar, tidak ada yang tertinggal
  z=beres(mk([['BCA 5142','2026-01-24',-501000,TU,{p:'GPY 1770',id:'A',b:1000}],['BCA 5142','2026-01-28',-501000,TU,{p:'GPY 1770',id:'B',b:1000}],['GPY 1770','2026-01-24',500000,'GoPay top up',{a:'A2'}],['GPY 1770','2026-01-26',500000,'GoPay top up',{p:'BCA 5142',id:'B'}]],[['GPY 1770','2026-01-24',500000,TU,{p:'BCA 5142',id:'A'}]]));
  cek('P2 biasa: yang sudah benar tidak disentuh',z.awal.B.auto.length===1&&z.awal.B.auto[0].x.tgl==='2026-01-24'&&C(z.D,INTI));
  z=beres(mk([['BCA 5142','2026-01-26',-501000,TU,{p:'GPY 1770',id:'A',b:1000}],['BCA 5142','2026-01-29',-501000,TU,{p:'GPY 1770',id:'B',b:1000}],['GPY 1770','2026-01-26',500000,'GoPay top up',{a:'A2'}],['GPY 1770','2026-01-28',500000,'GoPay top up',{p:'BCA 5142',id:'A'}]],[['GPY 1770','2026-01-29',500000,TU,{p:'BCA 5142',id:'B'}]]));
  cek('P2 tertukar: rantai digeser, keduanya berpasangan',z.awal.B.auto.length===2&&C(z.D,INTI)&&!z.B.auto.length&&!z.B.sisa.length&&z.D.trx.find(t=>t.tgl==='2026-01-29'&&t.kvId).idPindah===z.D.trx.find(t=>t.tgl==='2026-01-28').idPindah);
  // P3. kedua sisi punya catatan sementara sendiri (tercatat dobel)
  z=beres(mk([['BCA 5142','2026-01-10',-200000,'TRF DBS',{a:'P1',p:'DBS 7001',id:'A'}],['DBS 7001','2026-01-11',200000,'INCOMING',{a:'P2',p:'BCA 5142',id:'B'}]],[['DBS 7001','2026-01-10',200000,'s',{a:'P2',p:'BCA 5142',id:'A'}],['BCA 5142','2026-01-11',-200000,'s',{a:'P1',p:'DBS 7001',id:'B'}]]));
  cek('P3 dobel dua arah disatukan',z.D.trx.length===2&&C(z.D,INTI));
  // P4. sisi lawan hilang / nominalnya beda, korannya belum ada
  z=beres(mk([['BCA 5142','2026-01-10',-201000,'TRF TTP',{a:'P1',p:'TTP 3003',id:'A',b:1000}],['BCA 5142','2026-01-12',-300000,'TRF TTP',{a:'P1',p:'TTP 3003'}],['BCA 5142','2026-01-13',400000,'DARI TTP',{a:'P2',p:'TTP 3003',id:'C'}],['BCA 5142','2026-01-14',-501000,'TRF TTP',{a:'P1',p:'TTP 3003',id:'D',b:1000}]],[['TTP 3003','2026-01-14',501000,'s',{a:'P2',p:'BCA 5142',id:'D'}]]));
  cek('P4 sisi hilang dibuat, nominal disamakan',z.awal.B.auto.map(a=>a.jenis).join()==='sisi,sisi,sisi,samakan'&&C(z.D,INTI)&&!z.B.auto.length&&!z.B.sisa.length&&z.D.trx.filter(t=>t.akun==='TTP 3003').map(t=>t.pos+t.jml/100).sort().join()==='Keluar400000,Masuk200000,Masuk300000,Masuk500000');
  // P5. benar-benar tidak ada: alasan yang tepat, lalu "bukan pindah" menutupnya
  const Q=mk([['BCA 5142','2026-01-10',-501000,TU,{p:'GPY 1770',id:'A',b:1000}],['BCA 5142','2026-01-10',-501000,TU,{p:'GPY 1770',id:'B',b:1000}],['GPY 1770','2026-01-10',500000,'GoPay top up',{p:'BCA 5142',id:'A'}],['BCA 5142','2026-01-20',-91000,NL,{p:'GPY 1770',id:'C',b:1000}],['BCA 5142','2026-01-21',-71000,TU,{p:'GPY 1770',id:'D',b:1000}],['BCA 5142','2026-01-25',-310000,'TRF',{a:'P1',p:'DBS 7001',id:'E'}],['DBS 7001','2026-01-27',309000,'MASUK',{a:'A2'}],['BCA 5142','2026-01-26',-50000,TU,null]],
    [['GPY 1770','2026-01-10',500000,TU,{p:'BCA 5142',id:'B'}],['GPY 1770','2026-01-20',90000,NL,{p:'BCA 5142',id:'C'}],['GPY 1770','2026-01-21',70000,TU,{p:'BCA 5142',id:'D'}],['DBS 7001','2026-01-25',310000,'s',{a:'P2',p:'BCA 5142',id:'E'}]]);
  z=per(Q); cek('P5 alasan: habis, nomor lain, kosong, calon',!z.B.auto.length&&z.B.sisa.map(s=>s.sebab).join()==='habis,nomor,kosong,calon'&&z.B.sisa[3].bebas[0].biaya===100000);
  let r5=MZ.terapkanLokal(Q,KVP.rencanaBukan(z.D,z.B.sisa.slice(0,3).map(s=>s.t),'A1')); z=per(r5); cek('P5 bukan pindah: kategori terpasang, sementara terhapus, tinggal 1',z.B.sisa.length===1&&z.D.trx.filter(t=>!t.kvId).length===1&&z.D.trx.filter(t=>t.angId==='A1').length===3&&z.D.trx.filter(t=>t.angId==='A1').every(t=>t.bersih===t.jml&&!t.idPindah));
  r5=MZ.terapkanLokal(r5,KVS.pasangkan(z.D,z.B.sisa[0].t.kvId,z.B.sisa[0].bebas[0].k.id).R); z=per(r5); cek('P5 dipasangkan manual: selesai',!z.B.sisa.length&&!z.B.auto.length&&C(z.D,['nominal','pindah','sementara']));
  // P6. belanja biasa & bulan terkunci tidak disentuh
  z=per(mk([['BCA 5142','2026-01-10',-500000,'TOKO',{a:'A1'}],['GPY 1770','2026-01-10',500000,'GoPay top up',{a:'A2'}],['BCA 5142','2026-01-12',-501000,TU,{p:'GPY 1770',id:'A',b:1000}],['GPY 1770','2026-01-12',500000,'Cashback',{a:'A2'}]],[['GPY 1770','2026-01-12',500000,'s',{p:'BCA 5142',id:'A'}]]));
  cek('P6 "Cashback" tidak otomatis dianggap top up; baris 10 Jan yang dipakai',z.B.auto.length===1&&z.B.auto[0].m.tgl==='2026-01-10'&&z.B.auto[0].x.tgl==='2026-01-12');
  z=per(mk(X1,S1,{kunci:'KV-GPY1770-202601'})); cek('P6 terkunci: tidak ada perubahan otomatis, tetap dilaporkan',!z.B.auto.length&&z.B.sisa.length===18&&z.B.sisa.every(s=>s.kunci));
  // X. Pelengkap Gojek dibayar saldo GoPay / GoPay Coins: dicocokkan dengan koran GoPay; Coins sebagian → baris kartu lebih kecil
  { const rw=mk([['GPY 1770','2026-01-01',-43000,'Mie Contoh, Kota',null],['GPY 1770','2026-01-01',43000,'GoPay Coins · Mie Contoh, Kota',null],['GPY 1770','2026-01-01',-134700,'RM Contoh, Kota',null],['DBS 7001','2026-01-02',-40000,'GOJEK RECURRING NON3DS JAKARTA SELAT ID',null]],[]);
    const S0={}, go=(tgl,j,tj,ref,m)=>({tgl,jml:-j,layanan:'GoFood',dari:'Rumah',tujuan:tj,ref,metode:/kartu/i.test(m)?'kartu':/coins/i.test(m)?'coins':'gopay',metodeTeks:m});
    KVC.tambah(S0,KVC.dariGojek({rows:[go('2026-01-01',43000,'Mie Contoh, Kota','R1','GoPay Coins'),go('2026-01-01',134700,'RM Contoh, Kota','R2','GoPay Coins'),go('2026-01-02',47300,'Nasi Contoh','R3','GoPay Coins Kartu kredit/debit')]},'go.pdf'),'go.pdf');
    const D=MZ.bangun(rw), M=KVC.cocok(D,S0.rows,{'xx-0000':'DBS 7001'}), f=(j)=>M.find(o=>o.r.sen===j*100)||{r:{}}; 
    cek('X1 dibayar GoPay Coins: cocok dengan baris keluar koran GoPay (bukan diabaikan)',f(43000).k&&f(43000).k.akun==='GPY 1770'&&f(43000).k.debet===4300000&&f(134700).k&&f(134700).k.debet===13470000);
    cek('X2 Coins + kartu: satu-satunya baris Gojek yang lebih kecil diterima',f(47300).k&&f(47300).k.debet===4000000&&f(47300).coins===730000,JSON.stringify([f(47300).st,f(47300).why])); }
  // Q. Pelengkap Gojek: baris kartu yang tersimpan sebagai pindah ke GoPay
  { const GO='GOJEK RECURRING NON3DS JAKARTA SELAT ID', kd=(id)=>({p:'GPY 1770',id});
    const rw=mk([['DBS 7001','2026-01-06',-14500,GO,kd('A')],['DBS 7001','2026-01-07',-15000,GO,kd('B')],['DBS 7001','2026-01-14',-101500,'PARKIR CGK',{a:'A1'}],['DBS 7001','2026-01-20',-40000,GO,kd('C')],['GPY 1770','2026-01-03',-10000,'Warung',{a:'A1'}],['GPY 1770','2026-01-20',38000,'GoPay top up',{a:'A2'}],['DBS 7001','2026-01-22',-30000,GO,kd('D')],['GPY 1770','2026-01-22',30000,'GoPay top up',{p:'DBS 7001',id:'D'}]],
      [['GPY 1770','2026-01-06',14500,GO,{p:'DBS 7001',id:'A'}],['GPY 1770','2026-01-07',15000,GO,{p:'DBS 7001',id:'B'}],['GPY 1770','2026-01-20',40000,GO,{p:'DBS 7001',id:'C'}]]);
    const S0={}, go=(tgl,j,dari,tj,ref)=>({tgl,jml:-j,layanan:'GoRide',dari,tujuan:tj,ref,metode:'kartu'}), gp=(tgl,j,cb,l)=>({tgl,cb,jml:-j,lewati:'Dibayar pakai '+(l||'xx-4444')});
    KVC.tambah(S0,KVC.dariGopayKoran({rows:[gp('2026-01-02',47300,'Nasi Contoh','GoPay Coins xx-4444'),gp('2026-01-06',14500,'Mall Contoh'),gp('2026-01-07',14500,'Mall Contoh'),gp('2026-01-07',15000,'Jl Contoh'),gp('2026-01-13',101500,'Bandara','xx-5555'),gp('2026-01-22',30000,'Jl Lain')]},'gp.pdf'),'gp.pdf');
    KVC.tambah(S0,KVC.dariGojek({rows:[go('2026-01-06',14500,'Jl Contoh','Mall Contoh','R1'),go('2026-01-07',14500,'Jl Contoh','Mall Contoh','R2'),go('2026-01-07',15000,'Mall Contoh','Jl Contoh','R3')]},'go.pdf'),'go.pdf');
    const {D,P,B}=per(rw), M=KVC.cocok(D,S0.rows,{}), f=(tgl,j)=>M.find(o=>o.r.tgl===tgl&&o.r.sen===j*100);
    cek('Q1 pembayaran kembar disatukan (9 → 6)',S0.rows.length===9&&M.length===6&&M.filter(o=>o.r.dua).length===3&&f('2026-01-06',14500).r.sumber==='Gojek'&&f('2026-01-06',14500).r.kartu==='4444');
    cek('Q2 6 & 7 Jan cocok dengan baris kartu yang tercatat pindah',['2026-01-06','2026-01-07'].every((t,i)=>{const o=f(t,[14500,15000][i]);return o.st==='cocok'&&o.dariPindah&&o.k.tgl===t;}));
    cek('Q3 yang tidak ketemu: alasan & calon',f('2026-01-07',14500).st==='tak'&&/xx-4444 \(DBS 7001\)/.test(f('2026-01-07',14500).why)&&f('2026-01-02',47300).why.includes('Coins')&&f('2026-01-13',101500).calon.length===1&&f('2026-01-13',101500).calon[0].tgl==='2026-01-14');
    cek('Q4 pindah yang benar-benar masuk GoPay tidak disentuh',f('2026-01-22',30000).st==='pindah');
    const p13=f('2026-01-13',101500), M2=KVC.cocok(D,S0.rows,{},{[p13.r.id]:p13.calon[0].id}); cek('Q5 calon dipilih sendiri',M2.find(o=>o.r.id===p13.r.id).st==='cocok'&&M2.find(o=>o.r.id===p13.r.id).pilih);
    const pil={[f('2026-01-06',14500).r.id]:'A1'}, H1=KVC.rencana(D,M,pil,{}), r2=MZ.terapkanLokal(rw,H1.R), z2=per(r2), t6=z2.D.trx.find(t=>t.kvId&&t.tgl==='2026-01-06');
    cek('Q6 dilengkapi: jadi pengeluaran, sementara GoPay hilang; yang belum dipilih kategorinya tidak berubah',H1.n===1&&H1.nPindah===1&&!t6.pindah&&t6.angId==='A1'&&t6.merch==='GoRide'&&/Mall Contoh/.test(t6.ket)&&t6.bersih===1450000&&!z2.D.trx.some(t=>!t.kvId&&t.tgl==='2026-01-06')&&z2.D.trx.some(t=>!t.kvId&&t.tgl==='2026-01-07')&&JSON.stringify(r2.values.Konversi)===JSON.stringify(rw.values.Konversi));
    cek('Q7 halaman Pindah: alasan "dibayar langsung", tidak dijodohkan dengan top up yang nominalnya beda',B.auto.length===0&&B.sisa.map(s=>s.sebab).join()==='kartu,kartu,kartu');
    // sumbernya: riwayat lama bilang pindah → sekarang tidak diusulkan pindah lagi
    const X=[['DBS 7001','2026-01-25',-22000,GO,null],['GPY 1770','2026-01-03',-10000,'Warung',{a:'A1'}]], R0=[]; for(let i=1;i<=5;i++) R0.push(['DBS 7001','2025-12-0'+i,-20000,GO,{p:'GPY 1770',id:'H'+i}]);
    const d=MZ.bangun(mk(X,R0)), q=KVB.antrean(d,{}), u=KVB.klasifikasi(d,q.L,[]); cek('Q8 koran baru: Gojek di kartu tidak lagi otomatis jadi pindah',q.L.length===1&&u[0].tier==='dirinci'&&u[0].jenis==='Keluar'&&KVC.isDr(d,u[0].angId)); }
  // R. kartu dikenali, Shopee yang kepalang masuk tampungan, dan pengisian saat koran dikategorikan
  { const GO='GOJEK RECURRING NON3DS', gp=(tgl,j,cb,x)=>({tgl,cb,jml:-j,lewati:'Dibayar pakai xx-'+x}), S0={}, S1={}, sp=(tgl,j,cb,m)=>({tgl,jml:-j,cb,isi:{merch:'Toko Rekaan',bayar:m}});
    KVC.tambah(S0,KVC.dariGopayKoran({rows:[gp('2026-01-06',14500,'Mall Contoh','4444'),gp('2026-01-08',23000,'Jl Contoh','4444'),gp('2026-01-09',61000,'Resto Contoh','5142'),gp('2026-01-12',18000,'Kafe Contoh','5142'),gp('2026-01-15',33000,'Parkir','5555'),gp('2026-01-28',12000,'Resto Contoh','4444')]},'g'),'g');
    KVC.tambah(S1,KVC.dariTabel({rows:[sp('2026-01-10',120000,'Kabel USB x1','DBS [*7001]'),sp('2026-01-11',45000,'Buku gambar x1','DBS [*7001]'),sp('2026-01-20',77000,'Sabun mandi x2','DBS [*7001]')]},'s'),'s');
    const rw=mk([['DBS 7001','2026-01-06',-14500,GO,{p:'GPY 1770',id:'A'}],['DBS 7001','2026-01-08',-23000,GO,null],['BCA 5142','2026-01-09',-61000,'DEBIT RESTO 123',{a:'A1'}],['BCA 5142','2026-01-12',-18000,'DEBIT X',{a:'A1'}],['BCA 5142','2026-01-13',-18000,'DEBIT Y',{a:'A1'}],
      ['DBS 7001','2026-01-10',-120000,'SHOPEE JAKARTA ID',{p:'SHP 1770',id:'S1'}],['DBS 7001','2026-01-11',-45000,'SHOPEE JAKARTA ID',{p:'SHP 1770',id:'S2'}],['DBS 7001','2026-01-20',-77000,'SHOPEE JAKSEL',null],['DBS 7001','2026-01-22',-99000,'SHOPEE TOPUP SPAY',{p:'SHP 1770',id:'S3'}],['GPY 1770','2026-01-03',-10000,'Warung',{a:'A1'}]],
      [['GPY 1770','2026-01-06',14500,GO,{p:'DBS 7001',id:'A'}],['SHP 1770','2026-01-10',120000,'s',{p:'DBS 7001',id:'S1'}],['SHP 1770','2026-01-11',45000,'s',{p:'DBS 7001',id:'S2'}],['SHP 1770','2026-01-22',99000,'s',{p:'DBS 7001',id:'S3'}],['SHP 1770','2026-01-11',-45000,'manual buku',{a:'A1'}]]);
    const {D}=per(rw), M=KVC.cocok(D,S0.rows,{}), f=(L,j)=>L.find(o=>o.r.sen===j*100), KT=M.kartu;
    cek('R1 kartu dikenali dari nama akun, dari nominal, dan sisanya ditanyakan',KT['5142'].akun==='BCA 5142'&&KT['5142'].dari==='nama'&&KT['4444'].akun==='DBS 7001'&&KT['4444'].dari==='cocok'&&!KT['5555'].akun);
    cek('R2 kartu pasti: cocok walau catatan banknya lain, bila satu-satunya; bila ada dua kemungkinan → tombol pilih',f(M,61000).st==='cocok'&&f(M,61000).lemah===true&&f(M,18000).st==='tak'&&f(M,18000).calon.length===2);
    cek('R3 peta perangkat menang; "abaikan" disisihkan',KVC.cocok(D,S0.rows,{'xx-5555':'DBS 7001'}).kartu['5555'].akun==='DBS 7001'&&f(KVC.cocok(D,S0.rows,{'xx-5555':'abaikan'}),33000).st==='abaikan');
    const MS=KVC.cocok(D,S1.rows,{}), a=f(MS,120000), b=f(MS,45000); cek('R4 Shopee yang tercatat pindah ke tampungan terbaca; belanja manual yang sama dikenali',a.st==='cocok'&&a.dariPindah&&!a.dobel&&b.dobel&&b.dobel.akun==='SHP 1770'&&KVC.usul(D,b)==='A1');
    const g=KVC.menggantung(D); cek('R5 yang masih menggantung: GoPay 1, Shopee 2 (top up ShopeePay tidak dihitung)',g.find(o=>o.akun==='GPY 1770').n===1&&g.find(o=>o.akun==='SHP 1770').n===2);
    const H1=KVC.rencana(D,MS,{[a.r.id]:'A1',[b.r.id]:'A1'},{}), z3=per(MZ.terapkanLokal(rw,H1.R)), tot=(d)=>d.trx.filter(t=>t.pos==='Keluar'&&!t.pindah&&t.jml===4500000).length;
    cek('R6 dilengkapi: jadi pengeluaran sekali saja, tampungan bersih',H1.nPindah===2&&H1.nDobel===1&&tot(z3.D)===1&&!z3.D.trx.some(t=>t.akun==='SHP 1770'&&t.jml!==9900000)&&C(z3.D,['nominal','pindah','mutasi']));
    // koran baru: Kategorikan terisi dari pelengkap
    const q=KVB.antrean(D,{}), U=KVB.klasifikasi(D,q.L,[]), K={}; q.L.forEach(x=>{ if(U[x.n].tier!=='ragu') K[x.n]=Object.assign({},U[x.n]); }); const n=KVC.isiReview(D,q.L,M.concat(MS),U,K), x8=q.L.find(x=>x.jml===2300000), xs=q.L.find(x=>x.jml===7700000);
    cek('R7 baris baru terisi rincian & tidak jadi pindah',n===2&&/Jl Contoh/.test(U[x8.n].ket)&&/Sabun/.test(U[xs.n].ket)&&U[x8.n].jenis!=='Pindah'&&U[xs.n].jenis!=='Pindah');
    const h=[]; for(let i=1;i<=5;i++) h.push(['DBS 7001','2025-12-0'+i,-20000,'SHOPEE JAKARTA ID',{p:'SHP 1770',id:'H'+i}]); const d9=MZ.bangun(mk([['DBS 7001','2026-01-25',-22000,'SHOPEE JAKARTA ID',null]],h)), u9=KVB.klasifikasi(d9,KVB.antrean(d9,{}).L,[])[0]; cek('R8 Shopee di kartu: Belum dirinci, bukan pindah ke tampungan',u9.jenis==='Keluar'&&u9.tier==='dirinci'&&d9.angBy[u9.angId].subj==='Belanja online'); }
  // S. satu mesin pindah: susun ulang, urutan impor, impor ulang, kembalikan
  { const susun=(rw)=>{ const s=KVS.susun(rw); return s.kosong?rw:MZ.terapkanLokal(rw,s.R); };
    const kanon=(rw)=>{ const D=MZ.bangun(rw), k=(t)=>t.akun+'|'+t.tgl+'|'+t.pos+'|'+t.jml; return D.trx.map(t=>{ const l=t.pindah?D.trx.filter(u=>u!==t&&u.idPindah&&u.idPindah===t.idPindah).map(k).sort().join('&'):''; return [k(t),t.bersih,t.kvId?'k':'s',t.pindah?'P>'+t.akunPindah:t.angId,l].join(' '); }).sort().join('\n'); };
    const semKoran=(rw)=>{ const D=MZ.bangun(rw); return D.trx.filter(t=>!t.kvId&&D.koranAkun[t.akun]&&t.tgl>=KVS.awalKoran(D,t.akun)).length; };
    // S1 data lama yang kacau (P1): sekali susun beres, kedua kali tidak ada perubahan
    let r1=mk(X1,S1); const s1=KVS.susun(r1); r1=MZ.terapkanLokal(r1,s1.R); const z1=per(r1);
    cek('S1 susun ulang: sementara dibuang, 18 tersambung, semua cek lolos',s1.info.sem===18&&s1.info.pasang===18&&s1.info.ganti===18&&C(z1.D,INTI)&&!semKoran(r1)&&z1.P.filter(p=>p.status==='lengkap').length===18);
    cek('S1 susun lagi: tidak ada perubahan (idempoten)',KVS.susun(r1).kosong);
    // S2 urutan impor & impor ulang. "Pengguna": top up → pindah ke GoPay; lainnya keluar A1 / masuk A2
    const TOP=/TOPUP|TOP UP/;
    const simpan=(rw)=>{ const D=MZ.bangun(rw), q=KVB.antrean(D,{}); if(!q.L.length) return susun(rw); const U=KVB.klasifikasi(D,q.L,[]), K={};
      q.L.forEach(x=>{ const u=U[x.n]; if(u.tier!=='ragu') K[x.n]=Object.assign({},u); else if(x.pos==='Keluar'&&TOP.test(x.cb)) K[x.n]={jenis:'Pindah',angId:KVB.angPindah(D,'Keluar',x.akun,'GPY 1770'),akunPindah:'GPY 1770'}; else K[x.n]={jenis:x.pos,angId:x.pos==='Keluar'?'A1':'A2'}; });
      return susun(MZ.terapkanLokal(rw,KVB.rencana(D,q.L,K,U,[],'2026-02-01 00:00'))); };
    const gab=(a,b)=>{ const o=JSON.parse(JSON.stringify(a)); ['Konversi','Dokumen'].forEach(n=>o.values[n].push(...b.values[n].slice(1))); o.formulas=o.values; return o; };
    const ulang=(rw)=>{ let o=rw; MZ.bangun(o).dok.forEach(d=>{ const D=MZ.bangun(o), rows=D.konv.filter(k=>k.doc===d.id).map((k,i)=>({no:i+1,tgl:k.tgl,cb:k.cb,sen:MZ.kvSen(k)})); const T=KVB.rencanaTimpa(D,d.id,rows); o=MZ.terapkanLokal(o,T.R); }); return simpan(o); };
    const BC=[],GP=[]; for(let i=1;i<=6;i++){ BC.push(['BCA 5142','2026-01-'+d2(i*3),-201000-i*1000*0,TU]); GP.push(['GPY 1770','2026-01-'+d2(i*3),200000,'GoPay top up']); }
    BC.push(['BCA 5142','2026-01-05',-75000,'TOKO A'],['BCA 5142','2026-01-09',-310000,'TRSF KE DBS 7001']); GP.push(['GPY 1770','2026-01-07',-30000,'Warung']); const DB=[['DBS 7001','2026-01-10',310000,'TRSF DARI BCA 5142']];
    const kb=mk(BC.map(r=>r.concat([null]))), kg=mk(GP.map(r=>r.concat([null]))), kd=mk(DB.map(r=>r.concat([null]))), kos=(rw)=>{ const o=JSON.parse(JSON.stringify(rw)); ['Konversi','Dokumen','Transaksi'].forEach(n=>o.values[n]=[o.values[n][0]]); o.formulas=o.values; return o; };
    const A=simpan(gab(simpan(gab(simpan(gab(kos(kb),kb)),kg)),kd)), B=simpan(gab(simpan(gab(simpan(gab(kos(kb),kg)),kd)),kb)), Cc=simpan(gab(simpan(gab(kos(kb),kd)),gab(kb,kg)));
    const zA=per(A); cek('S2 urutan BCA→GoPay→DBS: semua cek lolos, tanpa sementara',C(zA.D,INTI)&&!semKoran(A)&&zA.P.filter(p=>p.status==='lengkap').length===7);
    cek('S2 urutan GoPay→DBS→BCA dan DBS→(BCA+GoPay): hasil sama persis',kanon(A)===kanon(B)&&kanon(A)===kanon(Cc));
    const A2=ulang(ulang(A)); cek('S2 impor ulang 2×: tidak ada yang berubah, tidak ada baris yang perlu ditinjau lagi',kanon(A2)===kanon(A)&&!KVB.antrean(MZ.bangun(A2),{}).L.length);
    // S3 koran lawan belum ada: tidak ada catatan sementara, cek tidak gagal; begitu koran datang langsung tersambung
    const kb2=gab(mk([['GPY 1770','2025-12-20',-10000,'Warung',null]]),kb), M1=simpan(gab(kos(kb),kb2)), zM=per(M1);   // GoPay sudah punya koran (Des), Januarinya belum
    cek('S3 menunggu koran lawan: tanpa catatan sementara di GoPay, cek lolos',!MZ.bangun(M1).trx.some(t=>!t.kvId&&t.akun==='GPY 1770')&&C(zM.D,INTI)&&zM.P.filter(p=>p.status==='menunggu').length===7);
    const M2=simpan(gab(M1,kg)), zM2=per(M2); cek('S3 koran GoPay Januari datang: langsung tersambung',C(zM2.D,INTI)&&!MZ.bangun(M2).trx.some(t=>!t.kvId&&t.akun==='GPY 1770')&&zM2.P.filter(p=>p.status==='lengkap').length===6);
    const M0=simpan(gab(kos(kb),kb)); cek('S3 akun lawan belum punya koran sama sekali: sisinya dicatat seperti tampungan',MZ.bangun(M0).trx.filter(t=>!t.kvId).length===7&&C(per(M0).D,INTI));
    // S4 kembalikan
    const r4=mk(X1,S1), s4=KVS.susun(r4), r4b=MZ.terapkanLokal(r4,s4.R), r4c=MZ.terapkanLokal(r4b,KVS.balik(r4b,r4.values.Transaksi)); cek('S4 kembalikan: sheet Transaksi kembali seperti semula',kanon(r4c)===kanon(r4)&&MZ.bangun(r4c).trx.length===MZ.bangun(r4).trx.length);
    // S5 yang sah tidak dibuang: sisi tampungan tanpa koran, catatan sebelum koran pertama, catatan manual di bulan tanpa koran
    const r5=mk([['BCA 5142','2026-02-03',-100000,'TRF SHP',{a:'P1',p:'SHP 1770',id:'T1'}],['GPY 1770','2026-02-10',-5000,'x',{a:'A1'}]],[['SHP 1770','2026-02-03',100000,'TRF SHP',{a:'P2',p:'BCA 5142',id:'T1'}],['GPY 1770','2026-01-20',50000,'s',{p:'BCA 5142',id:'Z'}],['GPY 1770','2026-03-05',40000,'manual',{p:'DBS 7001',id:'M'}]]);
    cek('S5 catatan yang sah dibiarkan',KVS.sementara(MZ.bangun(r5)).L.length===0);
    // J. satu jalur simpan (jalur.js): tiruan sesudahSimpan() di ui.js — langkah dicoba berurutan sampai tidak ada yang berubah
    { const jalan=(rw,cfg,antri)=>{ let n=0,L; const log=[]; while(n<JALUR.MAKS&&(L=JALUR.berikut({D:MZ.bangun(rw),raw:rw,cfg,antri,susun:()=>KVS.susun(rw)}))){ n++; if(JALUR.sebelum(MZ.bangun(rw),L.R).kosong) break; rw=MZ.terapkanLokal(rw,L.R); log.push(L.id); antri=true; } return {rw,log}; };
      cek('J1 rencana kosong: berhenti dengan pesan, tidak ditulis',JALUR.sebelum(MZ.bangun(mk(X1,S1)),{ubah:[],tambah:[],hapusBaris:[]}).kosong==='Tidak ada yang perlu diubah.');
      const a=jalan(mk(X1,S1),{susun:1},true); cek('J2 sesudah simpan: pindah disusun sekali, putaran kedua kosong, hasil = Susun manual',a.log.join()==='pindah'&&jalan(a.rw,{susun:1},true).log.length===0&&kanon(a.rw)===kanon(r1));
      cek('J3 belum pernah Susun & ada catatan sementara lama: tidak disusun diam-diam',jalan(mk(X1,S1),{},true).log.length===0);
      const t0=MZ.bangun(r1).trx.find(t=>t.kvId&&!t.pindah), rd=JSON.parse(JSON.stringify(r1)); rd.values.Transaksi.push(rd.values.Transaksi[t0._r-1].map((v,i)=>i===0?'TRXGANDA':v));
      const b=jalan(rd,{susun:1},false), c=jalan(rd,{susun:1},true);
      cek('J4 sesudah sinkron (antrean kosong): transaksi ganda dihapus dulu, lalu pindah; bila antrean belum terkirim, ganda tidak disentuh',b.log[0]==='dobel'&&!MZ.bangun(b.rw).trx.some(t=>t.id==='TRXGANDA')&&kanon(b.rw)===kanon(r1)&&!c.log.includes('dobel'),JSON.stringify([b.log,c.log]));
      const vals={}; rd.values.Transaksi[0].forEach((h,i)=>vals[h]=rd.values.Transaksi[t0._r-1][i]); const Rj={ubah:[],tambah:[{sheet:'Transaksi',values:vals}],hapusBaris:[]}, pj=JALUR.sebelum(MZ.bangun(r1),Rj);
      cek('J5 penjaga di jalur: transaksi kedua untuk baris koran yang sama dibuang, tulis berhenti',pj.info.jagaDobel===1&&pj.kosong==='Sudah tersimpan sebelumnya.'); }
    cek('S6 ringkasan tanpa nama akun & nominal',(()=>{ const D=MZ.bangun(r1), t=KVS.ringkas(D,KVS.susun(r1)); return !/BCA|GPY|DBS|501|500\.000/.test(t)&&/perlu diputuskan: 0/.test(t); })()); }
  // T. kelonggaran dari v8.6
  { const r=mk([['BCA 5142','2026-01-10',-400000,'TRSF E-BANKING DB KE DBS',{a:'P1',p:'DBS 7001',id:'A'}],['DBS 7001','2026-01-11',400000,'INCOMING BI-FAST DARI BCA',{a:'A2'}],
      ['BCA 5142','2026-01-15',-250000,'TRSF E-BANKING DB KE DBS',{a:'P1',p:'DBS 7001',id:'B'}],['DBS 7001','2026-01-15',250000,'TRANSFER MASUK',{a:'P2',p:'TTP 3003',id:'C'}],
      ['BCA 5142','2026-01-20',-90000,'TRSF E-BANKING DB KE DBS',{a:'P1',p:'DBS 7001',id:'D'}],['DBS 7001','2026-01-20',90000,'QR 123 WARUNG',{a:'A2'}]]);
    const s=KVS.susun(r), r2=MZ.terapkanLokal(r,s.R), D=MZ.bangun(r2), f=(t)=>D.trx.find(x=>x.akun==='DBS 7001'&&x.tgl===t);
    cek('T1 transfer yang tercatat pemasukan biasa ikut dipasangkan (bukan belanja QR)',s.info.pasang===2&&s.info.ganti===1&&f('2026-01-11').pindah&&f('2026-01-11').akunPindah==='BCA 5142'&&!f('2026-01-20').pindah);
    cek('T2 satu sisi menunjuk akun yang salah: dibetulkan',f('2026-01-15').akunPindah==='BCA 5142'&&f('2026-01-15').idPindah===D.trx.find(x=>x.akun==='BCA 5142'&&x.tgl==='2026-01-15').idPindah&&KVS.susun(r2).kosong); }
  // U. "Belum dirinci" & kartu di sheet Akun
  { const GO='GOJEK RECURRING NON3DS', rw=mk([['DBS 7001','2026-01-06',-14500,GO,{p:'GPY 1770',id:'A'}],['DBS 7001','2026-01-10',-120000,'SHOPEE JAKARTA ID',{p:'SHP 1770',id:'S1'}],['GPY 1770','2026-01-03',-10000,'Warung',{a:'A1'}]],
      [['GPY 1770','2026-01-06',14500,GO,{p:'DBS 7001',id:'A'}],['SHP 1770','2026-01-10',120000,'s',{p:'DBS 7001',id:'S1'}],['SHP 1770','2026-01-12',-60000,'manual sabun',{a:'A1'}]]);
    let D=MZ.bangun(rw); const ts=D.trx.filter(t=>{const k=t.kvId&&t.pindah&&D.konvBy[t.kvId];return k&&KVC.bukanPindah(D,t,k);}), R=KVC.rencanaDr(D,ts), M=KVC.manualTampung(D,ts), r2=MZ.terapkanLokal(rw,R), z=per(r2);
    cek('U1 Belum dirinci: 2 jadi pengeluaran, sisi tampungan dihapus, 2 kategori baru, cek lolos, catatan manual tampungan diperingatkan',ts.length===2&&R.tambah.filter(x=>x.sheet==='Anggaran').length===2&&z.D.trx.filter(t=>KVC.isDr(z.D,t.angId)&&!t.pindah).length===2&&!z.D.trx.some(t=>!t.kvId&&t.pindah)&&C(z.D,INTI)&&KVS.susun(r2).kosong&&M.length===1);
    const S0={}; KVC.tambah(S0,KVC.dariTabel({rows:[{tgl:'2026-01-10',jml:-120000,cb:'Sabun mandi x2',isi:{merch:'Toko Rekaan',bayar:'DBS [*7001]'}}]},'s'),'s'); const M2=KVC.cocok(z.D,S0.rows,{}), o=M2[0];
    cek('U2 Pelengkap merinci baris Belum dirinci',o.st==='cocok'&&o.dirinci&&KVC.usul(z.D,o)!==o.t.angId);
    const rk=JSON.parse(JSON.stringify(rw)); const ik=rk.values.Akun[0].indexOf('Kartu'); rk.values.Akun.forEach((r,i)=>{ if(i) r[ik]=r[0]==='DBS 7001'?'4444, 9999':''; }); const Dk=MZ.bangun(rk);
    cek('U3 kartu dari kolom Kartu di sheet Akun',KVC.akunKartu(Dk,'4444')==='DBS 7001'&&KVC.kartu(Dk,[{kartu:'9999',sen:100,tgl:'2026-01-01'}],{})['9999'].akun==='DBS 7001'&&KVC.akunBayar(Dk,'DBS [*4444]',{}).akun==='DBS 7001'); }
  // P7. acak: 200 susunan berantakan → sekali jalan selesai; baris koran & nominalnya tidak pernah berubah
  let sd=7; const rnd=()=>(sd=(sd*1103515245+12345)%2147483648)/2147483648, ri=(n)=>Math.floor(rnd()*n); let gagal=0;
  for(let u=0;u<200;u++){ const X=[],Sm=[],n=3+ri(10); let g=0;
    for(let i=0;i<n;i++){ const h=2+ri(24),v=[100000,200000,500000][ri(3)],bn=['BCA 5142','DBS 7001'][ri(2)],kb=ri(4),id='R'+i; const tm='2026-01-'+d2(h+ri(3));
      X.push([bn,'2026-01-'+d2(h),-v-1000,TU,{p:'GPY 1770',id:kb===1?id:id+'x',b:1000}]);
      X.push(['GPY 1770',tm,v,'GoPay top up',kb===0?{a:'A2'}:{p:bn,id}]);
      if(kb!==1) Sm.push(['GPY 1770','2026-01-'+d2(h),v,TU,{p:bn,id:id+'x'}]); if(kb>1) Sm.push([bn,tm,-v,'s',{p:'GPY 1770',id}]); }
    const rw=mk(X,Sm),b=beres(rw); if(!C(b.D,INTI)||b.B.auto.length||b.B.sisa.length||b.D.trx.length!==2*n||JSON.stringify(b.rw.values.Konversi)!==JSON.stringify(rw.values.Konversi)){ gagal++; if(gagal===1) console.log('  contoh gagal',u,n,b.B.auto.length,b.B.sisa.map(s=>s.sebab),b.D.trx.length,KVB.cek(b.D).filter(c=>!c.ok).map(c=>c.id+':'+c.contoh[0].teks)); } }
  cek('P7 200 susunan acak selesai sekali jalan ('+gagal+' gagal)',!gagal);
}
