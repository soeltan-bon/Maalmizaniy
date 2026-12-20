/* uji-logika · penjaga struktur (Rapikan)
   Dijalankan berurutan oleh uji-logika.js dalam satu cakupan: variabel dari berkas sebelumnya boleh dipakai. */
// Z. penjaga struktur (Rapikan 21 Des): Id Pindah berisi nilai hanya ditulis di kvs.js; tulis() hanya dibungkus di jalur.js
{ const path=require('path'), dir=path.join(path.dirname(process.argv[2]),'sumber'), fs2=require('fs'), L=fs2.existsSync(dir)?fs2.readdirSync(dir).filter(f=>/^(kv|ui|jalur|aturan).*\.js$/.test(f)):[];
  const nakal=[]; L.filter(f=>f!=='kvs.js').forEach(f=>fs2.readFileSync(path.join(dir,f),'utf8').split('\n').forEach((l,i)=>{ if(/'Id Pindah': (id|MZ\.uid|s\.idPindah|t\.idPindah \|\|)/.test(l)) nakal.push(f+':'+(i+1)); }));
  cek('Z1 Id Pindah pasangan hanya ditulis di kvs.js (aksi lain menyimpan keputusan atau memanggil KVS)',L.length>0&&!nakal.length,nakal.join(' '));
  const bungkus=[]; L.forEach(f=>{ if(/\btulis\s*=\s*function|const tulis0\s*=\s*tulis/.test(fs2.readFileSync(path.join(dir,f),'utf8'))) bungkus.push(f); });
  cek('Z2 tulis() tidak dibungkus di berkas mana pun (langkah tambahan masuk JALUR)',!bungkus.length,bungkus.join(' ')); }
{ const path=require('path'), dir=path.join(path.dirname(process.argv[2]),'sumber'), fs2=require('fs'), salah=[];
  fs2.readdirSync(dir).filter(f=>/\.js$/.test(f)&&f!=='uji-logika.js').forEach(f=>{ try { new Function(fs2.readFileSync(path.join(dir,f),'utf8')); } catch(e) { salah.push(f+': '+e.message); } });
  cek('Z3 semua berkas sumber (termasuk tampilan ui-*.js) lolos cek sintaks',!salah.length,salah.join(' | ')); }
