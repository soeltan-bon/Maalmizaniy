"""alat/potret.py — potret halaman uji dengan data rekaan (tanpa login, tanpa data asli).

Pakai (dari folder repo):
    python3 alat/potret.py OUT_DIR [view,view,...] [--perangkat laptop,ipad,hp] [--tema gelap,terang] [--klik]

- Membuka app/index.html di Chrome tanpa layar (Playwright), mengisi S.raw dengan rekaanMZ() (alat/rekaan.js),
  lalu hitung() + render(). Penyimpanan & Google dimatikan (SEC.taruh dsb. jadi no-op), jadi tidak ada yang terkirim.
- Menyimpan OUT_DIR/<perangkat>-<tema>-<view>.png dan melaporkan galat konsol halaman.
- --klik: menjalankan alat/klik.py (cek klik dasar) sesudah potret.
Chrome: /usr/bin/google-chrome bila ada; kalau tidak, chromium bawaan Playwright (playwright install chromium).
"""
import sys, os, pathlib, json
from playwright.sync_api import sync_playwright

REPO = pathlib.Path(__file__).resolve().parents[1]
HAL = pathlib.Path(os.environ.get('MZ_HAL') or (REPO / 'app/index.html')).resolve().as_uri()   # MZ_HAL = halaman lain (mis. build lama untuk dibandingkan)
REKAAN = (REPO / 'alat/rekaan.js').read_text(encoding='utf-8')
PERANGKAT = {
    'laptop': dict(viewport={'width': 1440, 'height': 900}, device_scale_factor=1),
    'ipad': dict(viewport={'width': 1024, 'height': 1366}, device_scale_factor=1, has_touch=True, is_mobile=False),
    'hp': dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True),
}
VIEWS = ['beranda', 'akun', 'transaksi', 'anggaran', 'pinjaman', 'impor']

SIAP = """(o) => {
  const diam = async () => {};
  if (typeof SEC !== 'undefined') { SEC.taruh = diam; SEC.simpanCfg = diam; SEC.hapus = diam; SEC.ambil = async () => null; }
  window.cadAsli = window.cadangan; window.cadangan = async () => true; if (typeof kirimAntri === 'function') window.kirimAsli = window.kirimAntri; window.kirimAntri = () => {};
  S.cfg = { ssId: 'rekaan', email: 'rekaan@contoh.id', susun: 1, nama: 'Keluarga Rekaan' };
  S.raw = rekaanMZ(o.kini); S.meta = { title: 'Maalmizaniy_Dbase_REKAAN', sheets: {} }; S.waktu = new Date().toISOString();
  S.mask = false; S.scr = 'app'; hitung(); ke(o.view); render(); return true;
}"""

# tampilan khusus (bukan menu): data tambahan dulu, lalu buka halamannya
SIAP_VIEW = {
    'tlg-belum': "(v) => { const kv = dobelRekaan(); ke('transaksi'); render(); tMulai('TLG-r1-K'); render(); }",
    'tlg-lunas': "(v) => { const kv = dobelRekaan(), c = KVD.calon(S.D).find((x) => x.o.kvId === kv); S.raw = MZ.terapkanLokal(S.raw, KVL.susunTalangan(S.D, KVD.rencanaBayar(S.D, c.o, c.u.pinj))); hitung(); ke('transaksi'); render(); tMulai(S.D.trx.find((t) => t.kvId === kv).id); render(); }",
    'tlg-daftar': "(v) => { const kv = dobelRekaan(), c = KVD.calon(S.D).find((x) => x.o.kvId === kv), b = c.o.t.bln; S.raw = MZ.terapkanLokal(S.raw, KVL.susunTalangan(S.D, KVD.rencanaBayar(S.D, c.o, c.u.pinj))); hitung(); S.tU = null; S.thn = b.slice(0, 4); S.bln = ''; keTrx({ akun: ['Ditalangi'] }); render(); }",
    'atur-awal': "(v) => { S.tU = null; ke('atur'); S.aturTab = 'awal'; S.cfg = Object.assign({}, S.cfg, { awalGaji: true }); hitung(); render(); }",
    'atur-sim': "(v) => { dobelRekaan(); S.tU = null; ke('atur'); S.aturTab = 'sim'; S.kkS = 'semua'; const o = KVK.pratinjau(S.D, {}).L.find((x) => x.n > 2); S.cfg = Object.assign({}, S.cfg, { petaKat: { ang: { [o.a.id]: '*' } } }); render(); }",
    'atur-hasil': "(v) => { dobelRekaan(); S.tU = null; ke('atur'); S.aturTab = 'sim'; S.kkS = 'hasil'; render(); }",
    'rv-tag': "(v) => { S.raw = rekaanMZ(); hitung(); const q = KVB.antrean(S.D, {}).L; ke('review'); rvMulai([...new Set(q.map((x) => x.doc))]); render(); }",
    'pelengkap': "(v) => { pelengkapTabRekaan(); window.scrollTo(0, 0); }",
    'pelengkap-sudah': "(v) => { pelengkapTabRekaan(); S.bln = ''; rinS().saring = 'ok'; render(); document.querySelector('.kvz-f').open = true; window.scrollTo(0, 0); }",
    'pelengkap-ulang': "(v) => { pelengkapTabRekaan(); rinSet('SHP-1', { angId: 'A04', ket: 'Token listrik' }); rinSet('SHP-5', { angId: 'A02' }); rinS().saring = 'draf'; rinS().ul = { awal: rinN() + 4, n: 2 }; render(); window.scrollTo(0, 0); }",
    'belum-dirinci': "(v) => { pelengkapTabRekaan(); A.tDr(); render(); window.scrollTo(0, 0); }",
    'pelengkap-tempel': "(v) => { rincianRekaan(); window.tulis = async () => true; rinS().tp = { v: 'Token Listrik PLN\\nTotal Pesanan: Rp101.500\\nVitamin C\\nTotal Pesanan: Rp350.000\\nSepatu\\nTotal Pesanan: Rp75.000\\nLampu tidur\\nTotal Pesanan: Rp999.000' }; A.rinBaca(); render(); window.scrollTo(0, 0); }",
    'atur-merch': "(v) => { ke('atur'); S.aturTab = 'merch'; render(); window.scrollTo(0, 0); }",
    'perlu-cek': "(v) => { rincianRekaan(); A.notifBuka(); render(); window.scrollTo(0, 0); }",
    'atur-umum': "(v) => { ke('atur'); S.aturTab = 'umum'; render(); window.scrollTo(0, 0); }",
    'beranda-lalu': "(v) => { const m = MZ.ymAdd(KV.ymAng(MZ.hariIni()), -1); S.thn = m.slice(0, 4); S.bln = m.slice(4); S.perPilih = true; ke('beranda'); S.hBuka = 'saldo'; render(); window.scrollTo(0, 0); }",
    'transaksi-alur': "(v) => { const m = MZ.ymAdd(KV.ymAng(MZ.hariIni()), -1); S.thn = m.slice(0, 4); S.bln = m.slice(4); S.perPilih = true; ke('transaksi'); S.tAlur = true; render(); window.scrollTo(0, 0); }",
    'merch-ubah': "(v) => { ke('atur'); S.aturTab = 'kategori'; const m = S.D.merch.find((x) => S.D.trx.some((t) => t.merchId === x.id)) || S.D.merch[0]; S.aturMq = m.nama; A.aturMUbah({ dataset: { v: m.id } }); S.aturME.nama = m.nama + ' Baru'; render(); document.querySelector('.kvo-med').scrollIntoView({ block: 'center' }); }",
    'penerima-terap': "(v) => { S.lL = null; S.raw = rekaanMZ(); hitung(); const D = S.D, T = D.trx.filter((t) => t.kvId && /GOJEK/.test(t.cb) && !t.pindah), g = D.ang.find((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && !MZ.subjPinjaman(a)); S.raw = MZ.terapkanLokal(S.raw, KVL.rencanaPenerima(D, null, { nama: 'Ojek Rekaan', kenali: 'gojek', aturan: 'kategori', komp: [{ angId: g.id, jml: 0 }], pinj: '', mulai: T.map((t) => t.tgl).sort()[2], aktif: true })); hitung(); ke('pinjaman'); lG().tab = 'penerima'; lTerapMulai(KVL.penerima(S.D).find((p) => p.nama === 'Ojek Rekaan').id); render(); }",
    'klaim': "(v) => { const L = S.D.trx.filter((t) => !t.pindah && t.pos === 'Keluar' && !KV.terkunci(S.D, t.akun, t.rekon)).sort((a, b) => a.tgl.localeCompare(b.tgl)), M = S.D.trx.filter((t) => !t.pindah && t.pos === 'Masuk' && !KVT.pecahan(S.D, t)).sort((a, b) => b.tgl.localeCompare(a.tgl)), V = Object.assign({}, S.raw.values), T = V.Transaksi.map((r) => r.slice()); let c = T[0].indexOf('Klaim'); if (c < 0) { c = T[0].length; T[0].push('Klaim'); } const p = (t, id) => { const r = T[t._r - 1]; while (r.length <= c) r.push(''); r[c] = id; }; L.slice(0, 3).forEach((t) => p(t, 'KLM-001')); L.slice(3, 5).forEach((t) => p(t, 'KLM-002')); L.slice(5, 8).forEach((t) => p(t, 'KLM-003')); p(M[0], 'KLM-003'); V.Transaksi = T; V.Klaim = [KVQ.KOL.slice(), ['KLM-001', 'Dinas Kota Rekaan', '', '', ''], ['KLM-002', 'Pelatihan Rekaan', MZ.hariIni(), '', ''], ['KLM-003', 'Dinas Lama Rekaan', MZ.hariIni(), 'Ya', '']]; S.raw = { values: V, formulas: {} }; hitung(); A.klBuka(); S.kq = { buka: { 'KLM-001': 1 }, pilih: '', nama: '' }; render(); window.scrollTo(0, 0); }",
    'cepat-bantu': "(v) => { ke('beranda'); S.hBantu = true; render(); window.scrollTo(0, 0); }",
    'laci-cicilan': "(v) => { const r = S.raw.values, P = r.Pinjaman, h = P[0], row = h.map(() => ''); const set = (k, v) => { const i = h.indexOf(k); if (i >= 0) row[i] = v; }; set('Id Pinjaman', 'PJ-cic'); set('Nama', 'Rumah Rekaan'); set('Jenis', 'Hutang'); set('Pokok Awal', 1000000000); set('Tgl Mulai', '2026-07-06'); ['Cicilan', 'Tenor', 'Jatuh Tempo', 'Penyedia'].forEach((k) => { if (h.indexOf(k) < 0) { h.push(k); P.slice(1).forEach((x) => x.push('')); row.push(''); } }); set('Cicilan', 19850000); set('Tenor', 60); set('Jatuh Tempo', 5); set('Penyedia', 'Bank Rekaan'); P.push(row); const T = r.Transaksi, hT = T[0], aL = (S.D.ang.find((a) => a.pos === 'Keluar' && MZ.subjPinjaman(a)) || {}).id || ''; [['2026-08-04', 2], ['2026-10-05', 1], ['2026-10-05', 1]].forEach(([t, k], i) => { const o = { Id: 'TPJ' + i, Tanggal: t, Akun: (S.D.akun[0] || {}).nama, Pos: 'Keluar', 'Anggaran Id': aL, Jumlah: 19850000 * k, 'Jumlah Bersih': 19850000 * k, 'Id Pinjaman': 'PJ-cic', 'Bulan Rekon': t.slice(0, 7).replace('-', ''), 'Bulan Transaksi': t.slice(0, 7).replace('-', '') }; T.push(hT.map((x) => (o[x] != null ? o[x] : ''))); }); hitung(); ke('pinjaman'); render(); A.lPjUbah({ dataset: { v: 'PJ-cic' } }); render(); }",
    'excel': "(v) => { ke('impor'); S.xMenu = true; render(); window.scrollTo(0, 0); }",
}

def tema(page, t):
    page.evaluate("""(t) => { const g = t === 'gelap'; document.documentElement.classList.toggle('dark', g); document.documentElement.dataset.theme = g ? 'dark' : 'light'; try { localStorage.setItem('mzu.mode', t); } catch (e) {} }""", t)

def tunggu(page, expr, timeout=8000):
    """tunggu sampai expr (JS) benar — lewat evaluate berulang; wait_for_function memakai eval yang ditolak CSP halaman"""
    import time
    akhir = time.time() + timeout / 1000
    while time.time() < akhir:
        try:
            if page.evaluate(expr): return True
        except Exception:
            pass
        page.wait_for_timeout(100)
    raise TimeoutError('menunggu: ' + expr)

# jam halaman digeser ke tanggal tertentu (jam tetap berjalan), supaya hasil tidak bergantung pada hari uji dijalankan
JAM = """(() => { const A = Date, g = A.parse('%sT10:00:00') - A.now();
  window.Date = class extends A { constructor(...a) { if (a.length) super(...a); else super(A.now() + g); } static now() { return A.now() + g; } }; })();"""

def buka(browser, perangkat, galat, kini):
    ctx = browser.new_context(**PERANGKAT[perangkat])
    if kini: ctx.add_init_script(JAM % kini)
    page = ctx.new_page()
    page.route('**/*', lambda r: r.abort() if not r.request.url.startswith('file:') and 'cdnjs' not in r.request.url else r.continue_())   # tanpa Google / jaringan
    page.on('console', lambda m: galat.append(f'[{perangkat}] console.{m.type}: {m.text}') if m.type == 'error' else None)
    page.on('pageerror', lambda e: galat.append(f'[{perangkat}] pageerror: {e}'))
    page.goto(HAL)
    tunggu(page, "typeof S !== 'undefined' && typeof hitung === 'function'")
    page.add_script_tag(content=REKAAN)
    page.evaluate(SIAP, {'kini': kini, 'view': 'beranda'})
    return ctx, page

def main():
    a = [x for x in sys.argv[1:] if not x.startswith('--')]
    opsi = {x.split('=')[0]: (x.split('=') + [''])[1] for x in sys.argv[1:] if x.startswith('--')}
    out = pathlib.Path(a[0] if a else 'potret'); out.mkdir(parents=True, exist_ok=True)
    views = a[1].split(',') if len(a) > 1 else VIEWS
    pr = (opsi.get('--perangkat') or 'laptop,ipad,hp').split(',')
    tm = (opsi.get('--tema') or 'gelap,terang').split(',')
    kini = opsi.get('--kini') or None
    galat = []
    with sync_playwright() as p:
        exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
        browser = p.chromium.launch(executable_path=exe, args=['--allow-file-access-from-files'])
        for d in pr:
            ctx, page = buka(browser, d, galat, kini)
            for t in tm:
                tema(page, t)
                for v in views:
                    page.evaluate(SIAP_VIEW.get(v, "(v) => { ke(v); render(); window.scrollTo(0, 0); }"), v)
                    page.wait_for_timeout(450)
                    f = out / f'{d}-{t}-{v}.png'
                    page.screenshot(path=str(f), full_page=False)
                    print(f)
            ctx.close()
        browser.close()
    if galat:
        print('\nGALAT HALAMAN:'); [print(' ', g) for g in galat]
    else:
        print('\ntanpa galat halaman')
    return 1 if galat else 0

if __name__ == '__main__':
    sys.exit(main())
