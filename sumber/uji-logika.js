const fs=require('fs'),vm=require('vm');
const html=fs.readFileSync(process.argv[2],'utf8');
const sc=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx={console,crypto:require('crypto').webcrypto,TextEncoder,TextDecoder,module:undefined};vm.createContext(ctx);
vm.runInContext(sc[0]+'\n'+sc[1]+'\nthis.MZ=MZ;this.IMPOR=IMPOR;this.KV=KV;this.KVB=KVB;this.IMPB=IMPB;this.KVC=KVC;this.KVT=KVT;this.KVA=KVA;this.KVP=KVP;this.KVS=KVS;this.KVO=KVO;this.KVL=KVL;this.KVX=KVX;this.KVH=KVH;this.KVD=KVD;this.KVK=KVK;this.KVM=KVM;this.KVR=KVR;this.KVY=KVY;this.KVU=KVU;this.KVW=KVW;this.KVQ=KVQ;this.JALUR=JALUR;this.ATURAN=ATURAN;this.XLS=XLS;',ctx);
const {MZ,IMPOR,KV,KVB,KVC,KVT,KVA,KVP,KVS,KVO,IMPB,KVL,KVX,KVH,KVD,KVK,KVM,KVR,KVY,KVU,KVW,KVQ,JALUR,ATURAN,XLS}=ctx; let ok=0,fail=0; const cek=(n,c,x)=>{if(c)ok++;else{fail++;console.log('GAGAL:',n,x||'');}};
const H=(n)=>MZ.SCHEMA[n];
/* ===== uji-logika · pelari =====
   Berkas uji ada di sumber/uji/NN-nama.js, dijalankan berurutan dalam SATU cakupan (berkas belakang boleh memakai data berkas depan).
   Pakai: node sumber/uji-logika.js app/index.html [kata]
   kata (opsional) = berhenti sesudah berkas pertama yang namanya mengandung kata itu (berkas sebelumnya ikut dijalankan karena datanya dipakai). */
const path=require('path'), dirU=path.join(__dirname,'uji'), semua=fs.readdirSync(dirU).filter(f=>/^\d\d-.*\.js$/.test(f)).sort();
const pilih=process.argv[3], sampai=pilih?semua.findIndex(f=>f.includes(pilih)):semua.length-1;
if(sampai<0){ console.log('tidak ada berkas uji yang cocok:',pilih); process.exit(1); }
const per={}, peta=[]; let src='', baris=1, kini='';
semua.slice(0,sampai+1).forEach(f=>{ const t=fs.readFileSync(path.join(dirU,f),'utf8'); peta.push([baris,f]); src+='__berkas('+JSON.stringify(f)+');\n'+t+'\n'; baris+=t.split('\n').length+1; });
const cekF=(n,c,x)=>{ (per[kini]=per[kini]||[0,0])[c?0:1]++; if(!c) console.log('  ↳ di',kini); return cek(n,c,x); };
const NAMA=['require','process','__berkas','cek','H','MZ','IMPOR','KV','KVB','KVC','KVT','KVA','KVP','KVS','KVO','IMPB','KVL','KVX','KVH','KVD','KVK','KVM','KVR','KVY','KVU','KVW','KVQ','JALUR','ATURAN','XLS','ctx','vm','fs'];
try { new Function(...NAMA, src)(require,process,(f)=>{ kini=f; },cekF,H,MZ,IMPOR,KV,KVB,KVC,KVT,KVA,KVP,KVS,KVO,IMPB,KVL,KVX,KVH,KVD,KVK,KVM,KVR,KVY,KVU,KVW,KVQ,JALUR,ATURAN,XLS,ctx,vm,fs); }
catch(e){ const m=/<anonymous>:(\d+)/.exec(e.stack||''); if(m){ const l=+m[1]-2, q=peta.filter(x=>x[0]<=l).pop(); console.log('GALAT di',q?q[1]+' baris ~'+(l-q[0]+1):'?'); } throw e; }
Object.keys(per).forEach(f=>{ if(per[f][1]) console.log('  ',f,'· lulus',per[f][0],'gagal',per[f][1]); });
console.log('lulus',ok,'gagal',fail);
