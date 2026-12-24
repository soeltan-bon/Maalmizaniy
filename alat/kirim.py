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
        b.close()
    g = [x for x in galat if 'ERR_' not in x]; cek('Tanpa galat halaman', not g, g[:3]); print('kirim: lulus', lulus, 'gagal', gagal)
if __name__ == '__main__': main()
