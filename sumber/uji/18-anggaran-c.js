/* uji-logika · Tahap C: laci kategori (gabung subjek yang dipakai ke pengganti, objek baru) · Tren (bertingkat, tidak rutin, vs anggaran, ringkasan) */
{ const r0={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r0.values[n]=[H(n).slice()]);
  r0.values.Akun.push(row('Akun',{Akun:'Tunai',Tipe:'Tunai','Saldo Awal':0,'Tanggal Saldo Awal':'2026-01-01',Urutan:1}));
  const bl=(v)=>{const o={}; MZ.MON.forEach(m=>{o[m]=v;}); return o;};
  [['A1','Makan','Luar','Warung','',100000],['A2','Makan','Luar','Kafe','',50000],['A3','Makan','Rumah','Belanja dapur','',0],['A4','Hobi','','Gitar','',0]].forEach(([id,kat,sub,subj,obj,v])=>r0.values.Anggaran.push(row('Anggaran',Object.assign({'Anggaran Id':id,Pos:'Keluar',Kategori:kat,Subkategori:sub,Subjek:subj,Objek:obj,Kelompok:'Biasa'},v?bl(v):{}))));
  r0.values.Merchant.push(row('Merchant',{'Merchant Id':'M1','Anggaran Id':'A2',Merchant:'Kopi X',Kategori:'Makan',Subkategori:'Luar',Subjek:'Kafe'}));
  let n=0; const tx=(tgl,ang,jml)=>{ const a=r0.values.Anggaran.slice(1).find(r=>r[0]===ang); r0.values.Transaksi.push(row('Transaksi',{Id:'T-c'+(++n),Tanggal:tgl,'Bulan Rekon':tgl.slice(0,7).replace('-',''),'Bulan Transaksi':MZ.ymAng?MZ.ymAng(tgl):tgl.slice(0,7).replace('-',''),Akun:'Tunai',Pos:'Keluar','Anggaran Id':ang,Kategori:a[2],Subkategori:a[3],Subjek:a[4],Jumlah:jml,'Biaya Transfer':0,'Jumlah Bersih':jml})); };
  ['01','02','03','04','05','06'].forEach((m,i)=>{ tx('2026-'+m+'-10','A1',120000-(i>=3?40000:0)); tx('2026-'+m+'-11','A2',60000); });
  tx('2026-02-05','A4',900000); tx('2026-05-05','A3',30000);
  let d=MZ.bangun(r0);
  // C1 gabung: Kafe (dipakai 6× + merchant) digabung ke Warung
  const lk=(N)=>KVA.rencanaKategori(d,'Keluar','Makan',Object.assign({kat:'Makan',sub:{Luar:'Luar',Rumah:'Rumah'},ang:{A1:{subj:'Warung',obj:''},A2:{subj:'Kafe',obj:''},A3:{subj:'Belanja dapur',obj:''}}},N));
  let e=''; try{ lk({ang:{A1:{subj:'Warung',obj:''},A2:{subj:'Kafe',obj:'',hapus:true},A3:{subj:'Belanja dapur',obj:''}}}); }catch(x){e=x.message;}
  cek('C1 subjek dipakai tanpa pengganti → ditolak dengan alasan',/pilih penggantinya/.test(e));
  const H1=lk({ang:{A1:{subj:'Warung',obj:''},A2:{subj:'Kafe',obj:'',hapus:true,ganti:'A1'},A3:{subj:'Belanja dapur',obj:''}}});
  const r1=MZ.terapkanLokal(r0,H1.R), d1=MZ.bangun(r1);
  cek('C1 gabung: baris Anggaran Kafe dihapus, 6 transaksi pindah ke Warung beserta namanya',H1.nG===6&&!d1.angBy.A2&&d1.trx.filter(t=>t.angId==='A1').length===12&&d1.trx.every(t=>t.angId!=='A2')&&d1.trx.filter(t=>t.angId==='A1').every(t=>t.subj==='Warung'));
  cek('C1 gabung: merchant ikut pindah, anggaran dijumlahkan (100.000 + 50.000)',d1.merch[0].angId==='A1'&&d1.angBy.A1.bulan[0]===15000000&&d1.angBy.A1.bulan[11]===15000000);
  e=''; try{ lk({ang:{A1:{subj:'Warung',obj:'',hapus:true,ganti:'A2'},A2:{subj:'Kafe',obj:'',hapus:true,ganti:'A1'},A3:{subj:'Belanja dapur',obj:''}}}); }catch(x){e=x.message;}
  cek('C1 pengganti yang ikut dihapus ditolak',/tidak bisa dipakai/.test(e));
  const H2=lk({objBaru:[{dari:'A1',obj:'Pagi'},{dari:'A1',obj:''}]}), d2=MZ.bangun(MZ.terapkanLokal(r0,H2.R));
  cek('C1 objek baru: satu baris Anggaran Warung · Pagi (yang kosong diabaikan)',d2.ang.filter(a=>a.subj==='Warung'&&a.obj==='Pagi').length===1&&H2.R.tambah.length===1);
  // C2 tren
  const R=(()=>{ const o={}; d.trx.forEach(t=>{ if(t.pindah||t.pos!=='Keluar') return; (o[t.angId]=o[t.angId]||{})[t.bln]=((o[t.angId]||{})[t.bln]||0)+t.jml; }); return o; })();
  const yms=['202601','202602','202603','202604','202605','202606'], T=KVA.trenTingkat(d,R,yms,'202604');
  const mk=T.L.find(o=>o.kat==='Makan'), hb=T.L.find(o=>o.kat==='Hobi'), wr=mk.anak.find(s=>s.nama==='Warung');
  cek('C2 bertingkat: kategori berisi subjeknya',mk.anak.length>=2&&wr&&wr.tingkat===1&&T.semua.includes(wr));
  cek('C2 tidak rutin: Hobi (1 dari 6 bulan) ditandai, Makan rutin',!hb.rutin&&hb.nAktif===1&&mk.rutin);
  cek('C2 vs anggaran: Warung sejak Apr 80.000/bln vs anggaran 100.000 → −20.000',wr.ang===10000000&&wr.vsAng===-2000000);
  cek('C2 ringkasan hemat hanya dari yang rutin',T.ringkas.nHemat>=1&&T.ringkas.hemat===mk.dampak&&T.ringkas.nTakRutin===1);
}
// C3 Periksa data & merchant
{ const r0={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r0.values[n]=[H(n).slice()]);
  r0.values.Akun.push(row('Akun',{Akun:'Tunai',Tipe:'Tunai','Saldo Awal':0,'Tanggal Saldo Awal':'2026-01-01',Urutan:1}));
  r0.values.Anggaran.push(row('Anggaran',{'Anggaran Id':'A1',Pos:'Keluar',Kategori:'Makan',Subkategori:'Luar',Subjek:'Warung',Kelompok:'Biasa'}));
  r0.values.Merchant.push(row('Merchant',{'Merchant Id':'M1','Anggaran Id':'A1',Merchant:'Warung A','Kata Kunci':'WRG A'}));
  r0.values.Merchant.push(row('Merchant',{'Merchant Id':'M2','Anggaran Id':'A9',Merchant:'Toko Hilang','Kata Kunci':''}));
  const t=(o)=>r0.values.Transaksi.push(row('Transaksi',Object.assign({Akun:'Tunai',Pos:'Keluar','Biaya Transfer':0},o)));
  t({Id:'T-1',Tanggal:'2026-03-10','Bulan Rekon':202603,'Bulan Transaksi':202603,'Anggaran Id':'A1',Kategori:'Makan',Subkategori:'Luar',Subjek:'Warung lama',Jumlah:10000,'Jumlah Bersih':10000,Merchant:'Warung A','Merchant Id':'M1'});
  t({Id:'T-2',Tanggal:'2026-03-26','Bulan Rekon':202603,'Bulan Transaksi':'','Anggaran Id':'A1',Kategori:'Makan',Subkategori:'Luar',Subjek:'Warung',Jumlah:5000,'Jumlah Bersih':5000});
  t({Id:'T-2',Tanggal:'2026-03-27','Bulan Rekon':202603,'Bulan Transaksi':202604,'Anggaran Id':'A7',Kategori:'X',Subjek:'Y',Jumlah:7000,'Jumlah Bersih':7000,Akun:'Akun Lama'});
  let d=MZ.bangun(r0); const P=KVO.periksa(d), k=(x)=>P.find(o=>o.k===x);
  cek('C3 periksa: kategori hilang, nama beda, bulan kosong, Id kembar, akun tak dikenal, merchant ke kategori hilang',k('ang')&&k('ang').n===1&&k('nama')&&k('nama').n===1&&k('bln')&&k('bln').n===1&&k('id')&&k('id').n===2&&k('akun')&&k('merch')&&k('merch').merch[0]==='M2');
  let r1=MZ.terapkanLokal(r0,KVO.rencanaPerbaiki(d,'nama')); r1=MZ.terapkanLokal(r1,KVO.rencanaPerbaiki(MZ.bangun(r1),'bln')); d=MZ.bangun(r1);
  cek('C3 Perbaiki nama & bulan: subjek disamakan dari Anggaran, Bulan Transaksi tgl 26 = bulan berikutnya',d.trx.find(x=>x._r&&x.tgl==='2026-03-10').subj==='Warung'&&d.trx.find(x=>x.tgl==='2026-03-26').bln==='202604'&&!KVO.periksa(d).some(o=>o.k==='nama'||o.k==='bln'));
  const m=d.merch.find(x=>x.id==='M1'), H1=KVO.rencanaMerchant(d,m,{nama:'Warung Bu A',kk:'WRG A',angId:'A1',trx:true});
  r1=MZ.terapkanLokal(r1,H1.R); d=MZ.bangun(r1);
  cek('C3 ganti nama merchant ikut ke transaksinya',H1.nT===1&&d.merch.find(x=>x.id==='M1').nama==='Warung Bu A'&&d.trx.find(x=>x.merchId==='M1').merch==='Warung Bu A');
  let e=''; try{ KVO.rencanaMerchant(d,d.merch.find(x=>x.id==='M2'),{nama:'warung bu a',kk:'WRG A'}); }catch(x){e=x.message;} cek('C3 nama merchant sama DAN kata kunci sama ditolak',/kata kunci yang sama sudah ada/.test(e));
  r1=MZ.terapkanLokal(r1,KVO.rencanaHapusMerchant(d,d.merch.find(x=>x.id==='M1'))); d=MZ.bangun(r1);
  cek('C3 hapus aturan merchant: baris Merchant hilang, transaksi tetap dengan nama, Merchant Id dikosongkan',!d.merch.some(x=>x.id==='M1')&&d.trx.find(x=>x.merch==='Warung Bu A').merchId==='');
}
