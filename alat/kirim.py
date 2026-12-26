"""alat/kirim.py — penerapan kategori baru dikirim ke Google Sheets TIRUAN (alat/sheets-tiruan.js, data rekaan): utuh, putus di tengah lalu dirapikan, dan kembali ke kategori lama.
Pakai: python3 alat/kirim.py [OUT_DIR]"""
import os, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from potret import buka, REPO
from playwright.sync_api import sync_playwright
SIAP=r"""async()=>{window.cadangan=window.cadAsli;window.kirimAntri=window.kirimAsli;const M={};SEC.taruh=async(k,v)=>{M[k]=JSON.parse(JSON.stringify(v))};SEC.ambil=async k=>M[k]||null;SEC.daftar=async()=>Object.keys(M);SEC.hapus=async k=>{delete M[k]};SEC.simpanCfg=async()=>{};
 const R=rekaanMZ(),T=R.values.Transaksi,H=T[0],iI=H.indexOf('Id'),n=T.length;for(let k=0;k<12;k++)for(let i=1;i<n;i++){const r=T[i].slice();const ip=H.indexOf('Id Pindah'),ik=H.indexOf('Konversi Item Id'),ipj=H.indexOf('Id Pinjaman');if(r[ip]||r[ipj])continue;r[iI]+='x'+k;r[ik]='';T.push(r)}
 GS.isi(R);S.cfg={ssId:'z'.repeat(30),email:'a@b.c'};G.pakai({t:'x',exp:Date.now()+36e5,sc:''});G.login=async()=>{};S.scr='app';await sinkron({diam:true});await new Promise(r=>setTimeout(r,200));for(let i=0;i<300&&(sesudahSimpan.p||ANTRI.jalan||ANTRI.L.length);i++)await new Promise(r=>setTimeout(r,20));
 S.cfg.petaKat={ang:Object.fromEntries(KVK.pratinjau(S.D,{}).L.filter(x=>x.perlu).map(x=>[x.a.id,x.a.pos==='Masuk'?'Masuk|Pribadi|Titipan · Talangan':'Keluar|Rumah|Belanja Bulanan']))};return [S.D.trx.length,S.D.ang.length,GS.beda(),ANTRI.err,ANTRI.jalan,G.aktif(),S.perluMasuk,ANTRI.L.map(j=>j.label),GS.log.join()]}"""
TG = """const tg=async()=>{await new Promise(r=>setTimeout(r,150));for(let i=0;i<500&&(ANTRI.jalan||sesudahSimpan.p||(ANTRI.L.length&&!ANTRI.err));i++)await new Promise(r=>setTimeout(r,20))};const ulang=async()=>{await sinkron({diam:true});await tg()};
const kunci=()=>S.D.trx.map(t=>{const a=S.D.angBy[t.angId]||{};return [t.id,a.kat,a.sub,a.subj,a.obj,t.kat,t.subj,t.tag].join('|')}).sort().join('\\n');const sisa=()=>KVK.sisa(S.D,kkP()).n;const klikYa=()=>{if(S.tanya)A.tanyaJawab({dataset:{v:'1'}})};"""
def main():
    out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'potret-kirim'); out.mkdir(parents=True, exist_ok=True); lulus = gagal = 0
    def cek(n, ok, info=''):
        nonlocal lulus, gagal
        if ok: lulus += 1; print('LULUS:', n)
        else: gagal += 1; print('GAGAL:', n, info)
    with sync_playwright() as p:
        exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None; b = p.chromium.launch(executable_path=exe, args=['--allow-file-access-from-files']); galat = []
        def mulai(d='laptop'):
            c, pg = buka(b, d, galat, None); pg.add_script_tag(path=str(REPO / 'alat/sheets-tiruan.js')); pg.evaluate(SIAP); return c, pg, (lambda js: pg.evaluate('async () => {' + TG + js + '}'))
        c, pg, ev = mulai()
        r = ev("for(let i=0,n=0;i<9&&n!==S.D.trx.length;i++){n=S.D.trx.length;await ulang()}window.K0=kunci();await kkTerapkan();await tg();const x=[ANTRI.L.length,GS.beda().length,sisa()];await ulang();window.K1=kunci();return x.concat([sisa(),GS.beda().length])"); cek('Kirim utuh: isi spreadsheet = isi aplikasi, tidak ada sisa kategori lama', r == [0, 0, 0, 0, 0], r)
        r = ev("const j=A.kkKembali();await new Promise(r=>setTimeout(r,300));klikYa();await j;await tg();await ulang();return [kunci()===K0,KVK.siap(S.D),GS.beda().length,ANTRI.L.length]"); cek('Kembali ke kategori lama: spreadsheet kembali seperti semula', r == [True, False, 0, 0], r)
        r = ev("await kkTerapkan();await tg();await ulang();return [kunci()===K1,sisa()]"); cek('…lalu dipakai lagi dengan pilihan yang sama: hasilnya sama', r == [True, 0], r)
        c.close()
        for ke in (0, 1, 2):
            c, pg, ev = mulai('hp' if ke == 1 else 'laptop'); ev("KVK.POTONG=100;window.K0=kunci()")
            r = ev(f"let k=0;GS.gagal=(u,b)=>/values:batchUpdate/.test(u)&&k++>={ke}?'Quota exceeded':'';await kkTerapkan();await tg();GS.gagal=null;ANTRI.L=[];ANTRI.err='';clearTimeout(ANTRI.tu);await ulang();ke('atur');S.aturTab='sim';render();return [KVK.siap(S.D),sisa()]")
            pg.wait_for_timeout(300); pg.screenshot(path=str(out / f'tercampur-{ke}.png')); a = r
            r = ev("const j=A.kkTerap();await new Promise(r=>setTimeout(r,300));klikYa();await j;await tg();await ulang();ke('atur');S.aturTab='sim';render();return [sisa(),GS.beda().length,ANTRI.L.length,S.D.ang.filter(x=>!KVK.tetap(x)).length,S.D.trx.filter(t=>!t.pindah&&!S.D.angBy[t.angId]).length]")
            cek(f'Putus sesudah {ke} kiriman, dibuang, lalu dirapikan: bersih', r == [0, 0, 0, 47, 0], [a, r]); pg.wait_for_timeout(200); pg.screenshot(path=str(out / f'rapi-{ke}.png')); c.close()
        # anggaran 2027: kolom Tahun dibuat sekali, baris dasar (2026) tidak berubah; lalu tagihan & merchant yatim dirapikan
        c, pg, ev = mulai()
        r = ev("""const HA=GS.V.Anggaran[0].filter(h=>h!=='Tahun');GS.V.Anggaran[0]=HA;await ulang();const a=S.D.ang.find(x=>MZ.jenisAng(x)==='tagihan'),d0=JSON.stringify(a.bulan),n0=GS.V.Anggaran.length,k0=GS.V.Anggaran[0].length;await tulis(KVA.rencanaSel(S.D,a.id,2,77700000,true,'2027'),'Anggaran 2027');await tg();await ulang();
const b=S.D.angBy[a.id],x=[JSON.stringify(b.bulan)===d0,MZ.anggaranBulan(b,'202702')===b.bulan[1],MZ.anggaranBulan(b,'202703'),MZ.anggaranBulan(b,'202812'),MZ.anggaranBulan(b,'202612')===b.bulan[11],GS.V.Anggaran.length-n0,GS.V.Anggaran[0].length-k0,GS.beda().length];
await tulis(KVA.rencanaSel(S.D,a.id,0,11100000,false,'2027'),'Anggaran 2027');await tg();await ulang();return x.concat([MZ.anggaranBulan(S.D.angBy[a.id],'202701'),GS.V.Anggaran.length-n0,GS.V.Anggaran[0].length-k0,GS.beda().length])""")
        cek('Anggaran 2027: satu kolom & satu baris baru, angka 2026 tetap, 2028 ikut 2027', r == [True, True, 77700000, 77700000, True, 1, 1, 0, 11100000, 1, 1, 0], r)
        r = ev("""await kkTerapkan();await tg();await ulang();const th=S.D.ang.filter(a=>a.thn&&a.thn['2027']).length,H=GS.V.Tagihan[0],b=GS.V.Tagihan[1].slice();b[H.indexOf('Anggaran Id')]='ANGHILANG';GS.V.Tagihan.push(b);const m=GS.V.Merchant[1].slice();m[1]='ANGHILANG';m[0]='MX';GS.V.Merchant.push(m);await ulang();const L=S.D.paket[0].komp[0].angId,kk=KVK.kunci(S.D.angBy[L]);S.cfg.petaKat={ang:{ANGHILANG:kk}};const s=KVK.sisa(S.D,kkP()),n=S.D.paket[0].komp.length;ke('atur');S.aturTab='sim';render();return [th,s.tagih,s.merch,s.n,n]""")
        pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'yatim.png')); a = r
        r = ev("const j=A.kkTerap();await new Promise(r=>setTimeout(r,300));const q=document.body.innerText.includes('baris Tagihan yang kategorinya sudah dihapus');klikYa();await j;await tg();await ulang();return [q,sisa(),GS.beda().length,S.D.paket.every(p=>p.komp.every(c=>S.D.angBy[c.angId])),S.D.merch.every(m=>S.D.angBy[m.angId])]")
        cek('Tagihan & merchant ke kategori terhapus: dikenali, dirapikan lewat tombol', a[0] == 1 and a[1:4] == [1, 1, 2] and r == [True, 0, 0, True, True], [a, r]); c.close()
        # pulihkan kategori dari salinan: isi salinan = sekarang, lalu satu subjek ditukar di spreadsheet
        c, pg, ev = mulai('hp')
        r = ev("""await kkTerapkan();await tg();await ulang();window.K2=kunci();GS.C=JSON.parse(JSON.stringify(GS.V));const c={};S.D.trx.forEach(t=>{const a=S.D.angBy[t.angId];if(!t.pindah&&!t.idPinjaman&&a&&a.pos==='Keluar'&&KVK.by[KVK.kunci(a)])c[a.id]=(c[a.id]||0)+1});const asal=Object.keys(c).sort((x,y)=>c[y]-c[x])[0],ke=S.D.ang.find(a=>a.pos==='Keluar'&&a.id!==asal&&KVK.by[KVK.kunci(a)]&&!c[a.id]&&a.kel==='Biasa');
const T=GS.V.Transaksi,H=T[0],i=(h)=>H.indexOf(h);let n=0;T.slice(1).forEach(r=>{if(r[i('Anggaran Id')]===asal){r[i('Anggaran Id')]=ke.id;r[i('Kategori')]=ke.kat;r[i('Subjek')]=ke.subj;r[i('Kelompok')]=ke.kel;n++}});await ulang();window.N2=n;S.scr='app';window.ke('atur');S.aturTab='sim';render();return [n>5,kunci()===K2]""")
        a = r; pg.fill('input[name=ss]', 'https://docs.google.com/spreadsheets/d/' + 'c' * 30 + '/edit'); pg.click('form[data-f=kkSalinan] button'); pg.wait_for_selector('.kvk-sls', timeout=8000); pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'salinan.png'))
        w = pg.evaluate("[document.documentElement.scrollWidth<=innerWidth,document.querySelectorAll('.kvk-sl.on').length,S.D.trx.length]")
        pg.click('[data-a=ksPulih]'); pg.wait_for_timeout(400); pg.screenshot(path=str(out / 'salinan-tanya.png'))
        r = ev("klikYa();await new Promise(r=>setTimeout(r,300));await tg();await ulang();return [kunci()===K2,GS.beda().length,ANTRI.L.length,!S.kkC]"); cek('Pulihkan kategori dari salinan (HP): lewat tombol, spreadsheet kembali benar', a == [True, False] and w[0] and w[1] == 1 and r == [True, 0, 0, True], [a, w, r]); c.close()
        # aturan merchant yang kategorinya hilang: dibetulkan sekaligus dari Pengaturan › Merchant & aturan
        c, pg, ev = mulai('hp')
        r = ev("""const M=GS.V.Merchant,i=M[0].indexOf('Anggaran Id'),k=M[0].indexOf('Merchant Id');for(let n=0;n<3;n++){const r=M[1+n%2].slice();r[k]='HL'+n;r[i]='ANGHILANG';M.push(r)}await ulang();ke('atur');S.aturTab='merch';render();return KVO.merchHilang(S.D).length""")
        pg.wait_for_timeout(300); pg.screenshot(path=str(out / 'merch-hilang.png')); w = pg.evaluate("document.documentElement.scrollWidth<=innerWidth"); v = pg.evaluate("S.D.ang.find(a=>a.pos==='Keluar'&&!MZ.isPindahKat(a.kat)).id")
        for n in range(3): pg.select_option(f'select[data-n=HL{n}]', v if n else '')
        pg.click('[data-a=aturMhSimpan]'); pg.wait_for_timeout(400)
        s = ev("klikYa();await new Promise(r=>setTimeout(r,300));await tg();await ulang();return [KVO.merchHilang(S.D).map(o=>o.m.id).join(),GS.beda().length,ANTRI.L.length]"); cek('Aturan merchant hilang (HP): dipilih, disimpan sekaligus, yang kosong tetap', r == 3 and w and s == ['HL0', 0, 0], [r, w, s]); c.close()
        # ganti spreadsheet ke struktur X lewat Pengaturan, lalu mencatat, mengubah kategori, dan mengisi kolom bantu
        for d in ('laptop', 'hp'):
            c, pg, ev = mulai(d)
            ev("for(let i=0,n=0;i<9&&n!==S.D.trx.length;i++){n=S.D.trx.length;await ulang()}await cadangan('uji lama',S.raw);GS.X=keStrukturX(JSON.parse(JSON.stringify({values:GS.V})) ).values;window.L0=JSON.stringify(GS.V);window.N0=S.D.trx.length;ke('atur');S.aturTab='versi';render()")
            pg.wait_for_timeout(200); pg.screenshot(path=str(out / f'x-versi-{d}.png')); w = pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
            pg.fill('form[data-f=ssGanti] input', 'https://docs.google.com/spreadsheets/d/' + 'x' * 30 + '/edit'); pg.click('form[data-f=ssGanti] button'); pg.wait_for_selector('[data-a="tanyaJawab"][data-v="1"]', timeout=8000); pg.wait_for_timeout(300); pg.screenshot(path=str(out / f'x-tanya-{d}.png')); isi = pg.evaluate("String(S.tanya.isi)")
            r = ev("klikYa();await new Promise(r=>setTimeout(r,400));await tg();return [S.cfg.ssId[0],S.meta.title,KVM.x(S.D),S.D.trx.length===N0,ANTRI.L.length]")
            cek(f'Ganti ke X ({d}): diperiksa, cocok, dipakai', w and 'Semua kode dan nominal cocok' in isi and r == ['x', 'Maalmizaniy_X', True, True, 0], [w, isi, r])
            r = ev("await ulang();const a=S.D.ang.find(x=>x.pos==='Keluar'&&!MZ.isPindahKat(x.kat)),t=S.D.trx.find(t=>t.kvId&&!t.pindah&&t.pos==='Keluar'&&t.angId!==a.id);await tulis({ubah:Object.entries(KVT.isiAng(Object.assign({},a,{sub:'Tersisa'}))).map(([k,v])=>({sheet:'Transaksi',row:t._r,kolom:k,lama:'',baru:v})),tambah:[{sheet:'Transaksi',values:{Id:'T-ujiX',Tanggal:'2026-12-28','Bulan Rekon':202612,'Bulan Transaksi':202701,Akun:'Tunai','Anggaran Id':a.id,Pos:'Keluar',Kategori:a.kat,Subjek:a.subj,Kelompok:a.kel,Jumlah:5000,'Jumlah Bersih':5000}}],hapusBaris:[]},'uji X');await tg();const H=GS.V.Transaksi[0],b=GS.V.Transaksi.find(r=>r[0]==='T-ujiX'),e=GS.V.Transaksi.find(r=>r[0]===t.id),v=(r,k)=>r[H.indexOf(k)];return [ANTRI.err,ANTRI.L.length,v(b,'Tahun'),v(b,'Sumber'),v(b,'Status'),v(e,'Anggaran Id')===a.id,v(e,'Sumber'),v(e,'Status'),GS.beda().length]")
            cek(f'Di X ({d}): catat & ubah terkirim, kolom bantu terisi', r == ['', 0, 2027, 'Manual', 'Tercatat', True, 'Koran', 'Terverifikasi', 0], r)
            ev("ke('atur');S.aturTab='periksa';render()"); pg.wait_for_timeout(200); pg.screenshot(path=str(out / f'x-periksa-{d}.png'))
            r = ev("const n=KVM.beda(S.D).length,j=A.aturPerbaiki({dataset:{v:'turunan'}});await new Promise(r=>setTimeout(r,300));klikYa();await j;await tg();await ulang();S.cadL=null;await muatCad();ke('atur');S.aturTab='sim';render();const s=document.body.innerText.includes('Kategori mengikuti spreadsheet'),k=S.cadL[S.cadL.length-1].k;await A.cadPulih({dataset:{v:k}});return [n>0,KVM.beda(S.D).length,GS.beda().length,s,!S.tanya&&cadLama(k),JSON.stringify(GS.W)===L0]")
            cek(f'Di X ({d}): kolom bantu dirapikan, cadangan lama ditolak, Dbase tidak tersentuh', r == [True, 0, 0, True, True, True], r); c.close()
        # struktur X tanpa kategori pindah: baris koran tersimpan kosong tampil lagi sebagai belum dikategorikan, dipilih lewat Pindah › Subjek › Akun, disimpan, dan tetap terisi
        c, pg, ev = mulai()
        r = ev("""for(let i=0,n=0;i<9&&n!==S.D.trx.length;i++){n=S.D.trx.length;await ulang()}const X=keStrukturX({values:JSON.parse(JSON.stringify(GS.V))}).values,A=X.Anggaran[0],T=X.Transaksi,H=T[0],i=(h)=>H.indexOf(h);X.Anggaran=X.Anggaran.filter((r,n)=>!n||!/^pindah/i.test(r[A.indexOf('Kategori')]));const Ak=X.Akun,q=Ak.find(r=>r[Ak[0].indexOf('Akun')]==='Dompet Rekaan');q[Ak[0].indexOf('Tipe')]='E-Wallet';
const t=S.D.trx.find(t=>t.kvId&&!t.pindah&&t.pos==='Keluar'&&t.akun==='BCA 1001'),b=T.find(r=>r[0]===t.id);['Anggaran Id','Kategori','Subjek','Kelompok','Merchant','Merchant Id'].forEach(h=>b[i(h)]='');b[i('Catatan Bank')]='ZZQ TIDAK DIKENAL';const K=X.Konversi;K.find(r=>r[0]===t.kvId)[K[0].indexOf('Catatan Bank')]='ZZQ TIDAK DIKENAL';window.KV1=t.kvId;GS.V=X;await ulang();await tg();const d=S.D.konvBy[KV1].doc;rvMulai([d]);ke('review');render();const x=S.trx.L.find(x=>x.kvId===KV1);window.NX=x.n;return [KVM.x(S.D),X.Anggaran.length>0,!S.trx.K[x.n],document.body.innerText.includes('Semua tersimpan')]""")
        a = r; pg.wait_for_timeout(200); n = pg.evaluate("NX"); pg.click(f'.pkb[data-k=rowPilih][data-n="{n}"]'); pg.wait_for_timeout(150); pg.screenshot(path=str(out / 'pd-1.png'))
        pg.click('.pkpop [data-a=pkKat][data-v="Pindah antar akun"]'); pg.wait_for_timeout(150); pg.screenshot(path=str(out / 'pd-1b.png')); pg.click('.pkpop [data-a=pkPdKat][data-v="Pindah Keluar"]'); pg.wait_for_timeout(150); pg.screenshot(path=str(out / 'pd-2.png')); sj = pg.eval_on_selector_all('.pkpop [data-a=pkPd]', 'L=>L.map(x=>x.dataset.v)')
        pg.click('.pkpop [data-a=pkPd][data-v="E-Wallet"]'); pg.wait_for_timeout(150); pg.screenshot(path=str(out / 'pd-3.png')); ak = pg.eval_on_selector_all('.pkpop [data-a=pkPilih][data-v^="P:"]', 'L=>L.map(x=>x.dataset.v)')
        pg.click('.pkpop [data-v="P:Dompet Rekaan"]'); pg.wait_for_timeout(200); lb = pg.inner_text(f'.pkb[data-k=rowPilih][data-n="{n}"]')
        r = ev("const j=rvSimpan();await new Promise(r=>setTimeout(r,300));if(S.tanya)klikYa();await j;await tg();await ulang();const d=S.D.konvBy[KV1].doc;rvMulai([d]);ke('review');render();const t=S.D.trx.find(t=>t.kvId===KV1);return [t.pindah,t.kat,t.subj,t.akunPindah,!!S.D.angBy[t.angId]&&!S.D.angBy[t.angId]._pd,nilaiK(S.trx.K[NX]),GS.beda().length,ANTRI.L.length,ANTRI.err]")
        pg.wait_for_timeout(200); pg.screenshot(path=str(out / 'pd-4.png'))
        cek('X tanpa kategori pindah: pilih Subjek lalu Akun, disimpan, dibaca ulang, tetap terisi', a == [True, True, True, False] and sj == ['Bank ke Bank', 'Kartu Kredit', 'E-Wallet'] and ak == ['P:Dompet Rekaan'] and 'E-Wallet' in lb and r == [True, 'Pindah Keluar', 'E-Wallet', 'Dompet Rekaan', True, 'P:Dompet Rekaan', 0, 0, ''], [a, sj, ak, lb, r]); c.close()
        # Catat › Pindah: tambah subjek dari form → langsung terpilih; akun mengikuti; tersimpan di dua sisi. Akun: tipe e-Wallet & Pakai koran. Unggah CSV e-wallet sebagai koran
        for d in ('laptop', 'hp'):
            c, pg, ev = mulai(d)
            ev("""for(let i=0,n=0;i<9&&n!==S.D.trx.length;i++){n=S.D.trx.length;await ulang()}const X=keStrukturX({values:JSON.parse(JSON.stringify(GS.V))}).values,Ak=X.Akun;Ak.find(r=>r[Ak[0].indexOf('Akun')]==='Dompet Rekaan')[Ak[0].indexOf('Tipe')]='e-Wallet';const i=Ak[0].indexOf('Pakai Koran');if(i>=0)X.Akun=Ak.map(r=>r.filter((_,k)=>k!==i));GS.V=X;await ulang();await tg();ke('transaksi');cMulai({pos:'Pindah',jml:15000000,akun:'BCA 1001'});render()""")
            pg.wait_for_timeout(200); pg.screenshot(path=str(out / f'ct-1-{d}.png')); pg.select_option('select[data-n=pdId]', '+'); pg.wait_for_timeout(150); pg.fill('input[data-n=pdBaru]', 'Tarik Tunai'); pg.screenshot(path=str(out / f'ct-2-{d}.png')); pg.click('[data-a=cPdBaru]'); pg.wait_for_timeout(500); ev("await tg()"); pg.wait_for_timeout(200); pg.screenshot(path=str(out / f'ct-3-{d}.png'))
            r = pg.evaluate("[document.querySelector('select[data-n=pdId]').selectedOptions[0].text,document.querySelector('select[data-n=akunPindah]').value,document.documentElement.scrollWidth<=innerWidth]")
            pg.click('[data-a=cSimpan]:not([data-v])'); pg.wait_for_timeout(500); s2 = ev("if(S.tanya){klikYa();await new Promise(r=>setTimeout(r,300))}await tg();await ulang();const T=S.D.trx.filter(t=>t.jml===15000000&&t.pindah);return [T.length,T.every(t=>t.subj==='Tarik Tunai'),!S.catat,GS.beda().length,ANTRI.err]")
            cek(f'Catat Pindah ({d}): subjek baru langsung muncul & terpilih, tersimpan di dua sisi', r == ['Tarik Tunai', 'Tunai', True] and s2 == [2, True, True, 0, ''], [r, s2])
            ev("S.form={nama:'Dompet Rekaan'};render()"); pg.wait_for_timeout(200); a = pg.evaluate("[document.querySelector('[name=tipe]').value,document.querySelector('[name=koran]').value]"); pg.screenshot(path=str(out / f'ak-{d}.png')); pg.select_option('[name=koran]', 'Tidak'); pg.click('form[data-f=akun] button.pri:not([type=button])'); pg.wait_for_timeout(500)
            r = ev("await tg();await ulang();const a=S.D.akunBy['Dompet Rekaan'],H=GS.V.Akun[0];return [a.tipe,a.koran,H.filter(h=>h==='Pakai Koran').length,GS.beda().length]"); cek(f'Akun ({d}): e-Wallet tetap e-Wallet, Pakai koran bisa dimatikan', a == ['e-Wallet', 'Ya'] and r == ['e-Wallet', False, 1, 0], [a, r])
            if d == 'laptop':
                r = ev("""await tulis({ubah:[{sheet:'Akun',row:S.D.akunBy['Dompet Rekaan']._r,kolom:'Pakai Koran',lama:'Tidak',baru:'Ya'}],tambah:[],hapusBaris:[]},'x');await tg();const f=()=>new File(['Tanggal,Merchant,Keterangan,Jumlah\\n2026-11-03,Toko A,belanja,-25000\\n2026-11-05,Toko B,jajan,-15000\\n2026-11-07,Isi saldo,top up,100000\\n'],'dompet.csv');const j=unggah([f()]);await new Promise(r=>setTimeout(r,400));const q=S.tanya&&S.tanya.judul;klikYa();await j;const t=S.imp.tabel[0];render();return [q,S.imp.tabel.length,t&&t.akun,S.kvc?S.kvc.rows.length:0,S.view]"""); a = r; pg.wait_for_timeout(200); pg.screenshot(path=str(out / 'ew-1.png'))
                r = ev("A.tabPakai({dataset:{v:'0'}});await new Promise(r=>setTimeout(r,300));render();return S.imp.dok.map(d=>[d.akun,d.rows.length,d.status,(d.masalah||[]).join('; ')])"); pg.wait_for_timeout(200); pg.screenshot(path=str(out / 'ew-2.png')); print('   dok', r)
                cek('CSV tanpa saldo: ditanya dulu, dipakai sebagai koran e-Wallet', a == ['File ini koran atau pelengkap?', 1, 'Dompet Rekaan', 0, 'impor'] and len(r) == 1 and r[0][:2] == ['Dompet Rekaan', 3], [a, r])
            c.close()
        b.close()
    g = [x for x in galat if 'ERR_' not in x]; cek('Tanpa galat halaman', not g, g[:3]); print('kirim: lulus', lulus, 'gagal', gagal)
if __name__ == '__main__': main()
