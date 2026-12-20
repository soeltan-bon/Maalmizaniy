/* uji-logika · pembayaran gabungan
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// P8 pembayaran gabungan kartu kredit ↔ GoPay di tanggal yang sama: 1↔3, 3↔1, dan 2↔2 (jumlah sama) berpasangan per potongan
{ const r={values:{},formulas:{}}; Object.keys(MZ.SCHEMA).forEach(n=>r.values[n]=[H(n).slice()]); const rw=(n,o)=>H(n).map(h=>o[h]!=null?o[h]:'');
  [['KK 8058','Kartu Kredit'],['GPY 1770','Tampungan E-wallet']].forEach(([a,t])=>r.values.Akun.push(rw('Akun',{Akun:a,Tipe:t,'Saldo Awal':0,'Tanggal Saldo Awal':'2026-11-01'})));
  [['AK','Keluar'],['AM','Masuk']].forEach(([id,pos])=>r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':id,Pos:pos,Kategori:'Pindah Akun',Subkategori:'Pindah',Subjek:'Antar akun'})));
  r.values.Anggaran.push(rw('Anggaran',{'Anggaran Id':'B1',Pos:'Masuk',Kategori:'Lain',Subjek:'Lain-lain'}));
  let n=0; const kv=(akun,tgl,deb,kre,cb,o)=>{const id='KV-'+akun.replace(' ','')+'-'+(++n);r.values.Konversi.push(rw('Konversi',{'Konversi Item Id':id,'Id Konversi':'D-'+akun,Akun:akun,'Bulan Rekon':'202611',Tanggal:tgl,Debet:deb||'',Kredit:kre||'','Catatan Bank':cb}));
    r.values.Transaksi.push(rw('Transaksi',Object.assign({Id:'T'+n,Tanggal:tgl,Akun:akun,Pos:deb?'Keluar':'Masuk',Jumlah:deb||kre,'Jumlah Bersih':deb||kre,'Bulan Rekon':'202611','Bulan Transaksi':'202611','Konversi Item Id':id,'Catatan Bank':cb,'Anggaran Id':deb?'AK':'AM',Kategori:'Pindah Akun','Akun Pindah':deb?'GPY 1770':'KK 8058'},o||{})));};
  // 5 Nov: kartu 1 baris 150rb ↔ GoPay 3 top up 50rb
  kv('KK 8058','2026-11-05',150000,0,'GOPAY TOPUP'); ['a','b','c'].forEach(x=>kv('GPY 1770','2026-11-05',0,50000,'Top Up '+x));
  // 9 Nov: kartu 3 baris (40, 25, 35) ↔ GoPay 1 baris 100rb tercatat pemasukan biasa
  [40000,25000,35000].forEach(v=>kv('KK 8058','2026-11-09',v,0,'GOPAY TOPUP')); kv('GPY 1770','2026-11-09',0,100000,'Top Up GoPay',{'Anggaran Id':'B1',Kategori:'Lain','Akun Pindah':''});
  // 12 Nov: 2 ↔ 2 dengan nominal beda (70+30 ↔ 60+40)
  [70000,30000].forEach(v=>kv('KK 8058','2026-11-12',v,0,'SHOPEEPAY TOPUP')); [60000,40000].forEach(v=>kv('GPY 1770','2026-11-12',0,v,'Top Up'));
  r.values.Dokumen.push(rw('Dokumen',{'Id Dokumen':'D-KK 8058',Akun:'KK 8058','Bulan Rekon':'202611','Tgl Mulai':'2026-11-01','Tgl Akhir':'2026-11-30'}));r.values.Dokumen.push(rw('Dokumen',{'Id Dokumen':'D-GPY 1770',Akun:'GPY 1770','Bulan Rekon':'202611','Tgl Mulai':'2026-11-01','Tgl Akhir':'2026-11-30','Pola Konversi':'GoPay (PDF)'}));
  const d=MZ.bangun(r), B=KVP.periksa(d,KV.pindah(d)), g=B.auto.filter(a=>a.jenis==='gabung'||a.jenis==='pecah');
  cek('P8 tiga tanggal gabungan dikenali (1↔3 boleh lewat pecah lama), tidak ada yang tersisa',g.length===3&&!B.sisa.length,JSON.stringify([B.auto.map(a=>[a.jenis,a.tgl]),B.sisa.map(s=>[s.t.tgl,s.sebab])]));
  const r2=MZ.terapkanLokal(r,KVS.rencana(d,B.auto).R), d2=MZ.bangun(r2), P=d2.trx.filter(t=>t.pindah), byId={}; P.forEach(t=>(byId[t.idPindah]=byId[t.idPindah]||[]).push(t));
  const ok=Object.values(byId).every(L=>L.length===2&&L[0].jml===L[1].jml&&L[0].akun!==L[1].akun), B2=KVP.periksa(d2,KV.pindah(d2));
  cek('P8b sesudah diterapkan: tiap Id Pindah tepat 2 baris bernominal sama, total per akun tetap, pemasukan 9 Nov jadi pindah, periksa ulang bersih',ok&&!B2.auto.length&&!B2.sisa.length&&d2.trx.filter(t=>t.akun==='GPY 1770').reduce((s,t)=>s+t.jml,0)===35000000&&d2.trx.filter(t=>t.akun==='KK 8058').reduce((s,t)=>s+t.jml,0)===35000000,JSON.stringify([Object.values(byId).map(L=>L.map(t=>t.akun.slice(0,3)+':'+t.jml/100)),B2.auto.length,B2.sisa.length]));
  const S1=KVS.susun(r), r3=MZ.terapkanLokal(r,S1.R), S2=KVS.susun(r3), ck=KVB.cek(MZ.bangun(r3)), pv=KV.pindah(MZ.bangun(r3));
  cek('P8c lewat mesin Susun: hasil sama, susun kedua 0 perubahan, cek otomatis pindah lolos, status pindah semua lengkap',S1.info.gabung>=2&&!S2.R.ubah.length&&!S2.R.tambah.length&&!S2.R.hapusBaris.length&&pv.every(x=>x.status==='lengkap')&&ck.every(c=>c.ok),JSON.stringify([S1.info,S2.R.ubah.length,S2.R.tambah.length,pv.filter(x=>x.status!=='lengkap').map(x=>[x.status,x.kKeluar&&x.kKeluar.akun]),JSON.stringify(ck).slice(0,300)])); }
