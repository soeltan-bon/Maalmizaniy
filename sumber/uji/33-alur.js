
/* ===== alur uang sebulan (kvw.js) & Beranda ikut bulan terpilih ===== */
{
  const v={}; Object.keys(MZ.SCHEMA).forEach(n=>v[n]=[H(n).slice()]); const P=(n,o)=>v[n].push(v[n][0].map(h=>o[h]!=null?o[h]:''));
  P('Akun',{Akun:'BCA 1001',Tipe:'Bank','Saldo Awal':1000000,Urutan:1,Aktif:'Ya'}); P('Akun',{Akun:'Tunai',Tipe:'Tunai',Urutan:2,Aktif:'Ya'}); P('Akun',{Akun:'KK 3003',Tipe:'Kartu Kredit',Urutan:3,Aktif:'Ya'}); P('Akun',{Akun:'Dompet X',Tipe:'E-Wallet',Urutan:4,Aktif:'Ya'});
  [['G','Masuk','Pribadi','Gaji'],['B','Keluar','Belanja','Harian'],['PK','Keluar','Pindah Akun','Antar'],['PM','Masuk','Pindah Akun','Antar']].forEach(([i,p,k,s])=>P('Anggaran',{'Anggaran Id':i,Pos:p,Kategori:k,Subjek:s,Kelompok:k==='Pindah Akun'?'Di luar':'Biasa'}));
  let n=0; const T=(tgl,akun,ang,jml,ke,bln)=>{const m=/^(G|PM)$/.test(ang),f=ang[0]==='P'; P('Transaksi',{Id:'t'+(++n),Tanggal:tgl,'Bulan Rekon':tgl.slice(0,7).replace('-',''),'Bulan Transaksi':bln||KV.ymTetap(tgl),Akun:akun,'Anggaran Id':ang,Pos:m?'Masuk':'Keluar',Kategori:f?'Pindah Akun':'',Subjek:f?'Antar':'x',Jumlah:jml,'Jumlah Bersih':jml,'Akun Pindah':ke||'','Id Pindah':ke?'ID'+tgl+jml:''})};
  T('2026-03-10','BCA 1001','B',300000); T('2026-03-26','BCA 1001','G',10000000); T('2026-04-01','BCA 1001','B',6000000); T('2026-04-02','KK 3003','B',5000000); T('2026-04-03','BCA 1001','PK',500000,'Tunai'); T('2026-04-03','Tunai','PM',500000,'BCA 1001'); T('2026-04-04','Tunai','B',200000);
  T('2026-04-05','BCA 1001','PK',400000,'Dompet X'); T('2026-04-05','Dompet X','PM',400000,'BCA 1001'); T('2026-04-06','Dompet X','B',150000); T('2026-04-20','BCA 1001','PK',1000000,'KK 3003'); T('2026-04-20','KK 3003','PM',1000000,'BCA 1001'); T('2026-04-23','BCA 1001','B',70000,'','202605'); T('2026-04-28','BCA 1001','B',900000);
  const D=MZ.bangun({values:v,formulas:{}}), b=MZ.rekonList(D).slice().sort(), sd=MZ.saldo(D,b), o=KVW.alur(D,sd,['202604'],'2026-12-20');
  cek('AL1 saldo awal April = sisa Maret (bank, tunai, dompet digital); kartu tidak ikut',o.awal===7e7&&o.sb==='2026-03-24'&&o.akhir===7e7+1e9-6e8-2e7-15e6-1e8-7e6,JSON.stringify(Object.assign({},o,{geserL:0})));
  cek('AL2 sumber: masuk, kartu, hutang pribadi. Pemakaian: belanja semua, bayar kartu',o.masuk===1e9&&o.hKartu===5e8&&o.hPribadi===0&&o.keluar===1135e6&&o.kKartu===5e8&&o.bKartu===1e8&&o.pindah===0&&o.bersihHutang===4e8);
  cek('AL3 dari = ke kecuali yang dihitung di bulan lain, dan transaksinya ditunjukkan',o.dari-o.ke===7e6&&o.geser===-7e6&&o.geserL.length===1&&o.geserL[0].bln==='202605',JSON.stringify([o.dari,o.ke,o.geser,o.geserL.map(t=>t.id)]));
  const q=KVW.alur(D,sd,['202605'],'2026-12-20'); cek('AL4 saldo awal Mei = saldo akhir April; hutang kartu menyambung; selisihnya kebalikan',q.awal===o.akhir&&o.hAkhir===4e8&&q.hAwal===4e8&&q.geser===7e6);
  cek('AL5 saldo per tanggal terakhir = saldo akun biasa',D.akun.every(a=>KVW.saldoTgl(D,sd,a.nama,'9999-12-31')===sd[a.nama].per[b[b.length-1]]));
  const sr=(k)=>KVT.saring(D,Object.assign(KVT.F0(),{yms:['202604'],alur:k})), jl=(k)=>sr(k).reduce((x,z)=>x+z.jml,0);
  cek('AL7 klik = saring: jumlah barisnya sama dengan angkanya',jl('masuk')===o.masuk&&jl('keluar')===o.keluar&&jl('hutang')===o.hutang&&jl('bayar')===o.bayar,[jl('masuk'),jl('keluar'),jl('hutang'),jl('bayar')]);
  { const d2=Object.assign({},D,{pinj:[{id:'H1',nama:'X',jenis:'Hutang'},{id:'U1',nama:'Y',jenis:'Piutang'}]}), tt=(pos,id,akun,subj)=>({pos,idPinjaman:id,akun:akun||'BCA 1001',subj:subj||'',sub:'',angId:''});
    cek('AL8 hutang diterima = hutang baru, dibayar = bayar hutang; piutang kembali = masuk; biaya ditalangi = keluar',KVW.kel(d2,tt('Masuk','H1')).join()==='hutang'&&KVW.kel(d2,tt('Keluar','H1')).join()==='bayar'&&KVW.kel(d2,tt('Masuk','U1')).join()==='masuk'&&KVW.kel(d2,tt('Keluar','H1',KVL.TLG)).join()==='keluar'); }
  const N=[{w:'merah',judul:'A',pil:true,c:[{w:'merah',teks:'1',a:'rvBuka',v:'d1',k:'cek',yms:['202612']},{w:'kuning',teks:'2',a:'rvStatus',v:'A',k:'kat',yms:['202604','202612']}]},{w:'merah',judul:'Tagihan',tagih:true,yms:['202612'],c:[{w:'merah',teks:'x'}]},{w:'kuning',judul:'umum',c:[{w:'kuning',teks:'y'}]}], z=KVH.notifBulan(N,'202604');
  cek('AL6 perlu dicek: hanya butir bulan terpilih, sisanya dihitung di luar bulan itu',z.ini.length===1&&z.ini[0].c.length===1&&z.ini[0].w==='kuning'&&z.ini[0].a==='rvStatus'&&z.ini[0].k==='kat'&&z.lain.length===2&&N[0].c.length===2);
}
