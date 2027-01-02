"""alat/klik.py — coba klik & ketik sungguhan di halaman uji dengan data rekaan (Playwright, tanpa jaringan).

Pakai (dari folder repo):  python3 alat/klik.py [OUT_DIR]
Yang dicoba: isian + Enter (catat cepat Beranda, kalkulator nominal), pemilih kategori (ketik + Enter), Esc & klik di luar,
simpan lewat jalur tulis() (catat tunai, jadikan pindah), dan galat konsol. Hasil: daftar LULUS/GAGAL + potret di OUT_DIR.
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from potret import buka, tema, tunggu, PERANGKAT, HAL, REKAAN  # noqa: E402
from playwright.sync_api import sync_playwright
import os

# tanggal yang dipakai halaman. Data rekaan dibangun sampai tanggal ini: pilih tgl 20–24, supaya koran bulan berjalan sudah berisi pindah tgl 19
# dan bulan anggarannya (25–24) belum berganti. Tahun & bulannya bebas: MZ_KINI=2027-01-20 python3 alat/klik.py OUT
KINI = os.environ.get('MZ_KINI') or '2026-12-20'

# Kategorikan dengan kasus sulit: 1 pindah salah pasangan + 2 baris yang kategorinya tidak dikenal
RV_SULIT = """function rvSulit() { S.tU = null; S.raw = rekaanMZ(); hitung(); const q = KVB.antrean(S.D, {}).L, ym = q[0].rekon, V = S.raw.values.Transaksi, h = V[0], i = (n) => h.indexOf(n), t = S.D.trx.find((z) => z.kvId && z.rekon === ym && /INTERNET/i.test(z.cb)), r = V.find((z) => z[0] === t.id), a = S.D.ang.find((z) => z.id === 'P01');
  Object.assign(r, { [i('Anggaran Id')]: a.id, [i('Kategori')]: a.kat, [i('Subkategori')]: a.sub, [i('Subjek')]: a.subj, [i('Akun Pindah')]: 'BCA 2002', [i('Merchant')]: '', [i('Id Pindah')]: '' });
  const kd = q.map((x) => x.kvId), C = S.raw.values.Konversi, ck = C[0].indexOf('Catatan Bank'), ci = C[0].indexOf('Konversi Item Id') >= 0 ? C[0].indexOf('Konversi Item Id') : 0; S.raw = Object.assign({}, S.raw); C.forEach((z, j) => { if (kd.includes(z[ci])) z[ck] = 'QRIS ' + ['ZETA MAKMUR', 'OMEGA JAYA'][kd.indexOf(z[ci]) % 2]; });
  hitung(); ke('review'); rvMulai([q[0].doc]); render(); }"""

hasil = []
def cek(nama, ok, info=''):
    hasil.append((nama, bool(ok))); print(('LULUS ' if ok else 'GAGAL ') + nama + ('' if ok else '  ' + str(info)))

def main():
    out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'potret-klik'); out.mkdir(parents=True, exist_ok=True)
    galat = []
    with sync_playwright() as p:
        exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
        browser = p.chromium.launch(executable_path=exe, args=['--allow-file-access-from-files'])
        ctx, page = buka(browser, 'laptop', galat, KINI)
        tema(page, 'gelap')
        ev = page.evaluate
        n0 = ev("S.D.trx.length")

        # 1. Beranda: catat cepat → pratinjau → Enter → laci Catat terisi → Simpan (jalur tulis)
        ev("ke('beranda'); render();")
        page.click('[data-i="hCepat"]'); page.keyboard.type('kopi 28rb tunai kemarin'); page.wait_for_timeout(400)
        cek('Beranda: ketik catat cepat tersimpan di keadaan (input → PENGATUR)', ev("hG().q") == 'kopi 28rb tunai kemarin', ev("hG().q"))
        page.keyboard.press('Enter'); page.wait_for_timeout(300)
        cek('Beranda: Enter membuka laci Catat terisi 28.000 tunai', ev("!!S.catat && S.catat.jml === 2800000 && S.catat.akun === 'Tunai'"), ev("S.catat && [S.catat.jml, S.catat.akun]"))
        page.screenshot(path=str(out / 'klik-1-catat-terisi.png'))
        page.click('[data-a="cSimpan"]:not([data-v])')
        try: tunggu(page, "!S.catat && !sesudahSimpan.p")
        except Exception: print('   (menunggu habis)', ev("[!!S.catat, !!sesudahSimpan.p, S.tanya && S.tanya.judul, S.toast && S.toast.t]"))
        cek('Catat › Simpan: transaksi bertambah 1, laci tertutup', ev("S.D.trx.length") == n0 + 1 and ev("!S.catat"), [ev("S.D.trx.length"), n0])
        cek('jalur sesudah simpan selesai (tidak menggantung)', ev("!sesudahSimpan.p"))

        # 2. kalkulator nominal + Enter (kelas kvt-nom)
        ev("cMulai(); render();"); page.wait_for_timeout(200)
        nom = page.locator('.kvt-nom').first
        nom.click(); page.keyboard.type('50.000+25.000'); page.keyboard.press('Enter'); page.wait_for_timeout(300)
        cek('Nominal: "50.000+25.000" + Enter = 75.000', ev("S.catat && S.catat.jml") == 7500000, ev("S.catat && S.catat.jml"))

        # 3. pemilih kategori: buka, ketik, Enter = pilih teratas
        page.locator('[data-a="pkBuka"]').first.click(); page.wait_for_timeout(200)
        cek('Pemilih kategori terbuka', ev("!!S.pk"))
        page.click('[data-i="pkCari"]'); page.keyboard.type('apotek'); page.wait_for_timeout(450); page.keyboard.press('Enter'); page.wait_for_timeout(300)
        cek('Pemilih: ketik "apotek" + Enter memilih Apotek, lalu tertutup', ev("!S.pk && S.catat.angId === 'A08'"), ev("[!!S.pk, S.catat.angId]"))
        page.locator('[data-a="pkBuka"]').first.click(); page.wait_for_timeout(150)
        page.keyboard.press('Escape'); page.wait_for_timeout(150)
        cek('Esc menutup pemilih dulu, laci Catat tetap', ev("!S.pk && !!S.catat"))
        page.locator('[data-a="pkBuka"]').first.click(); page.wait_for_timeout(150)
        page.mouse.click(5, 300); page.wait_for_timeout(200)
        cek('Klik di luar menutup pemilih', ev("!S.pk"))
        page.keyboard.press('Escape'); page.wait_for_timeout(300)
        cek('Esc berikutnya menutup laci Catat (belum diubah = tanpa tanya, atau dialog muncul)', ev("!S.catat || !!S.tanya"))
        if ev("!!S.tanya"):
            page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(200)

        # 4. periode: popover tertutup oleh klik di luar & Esc
        ev("ke('transaksi'); S.perPop = true; render();"); page.wait_for_timeout(150)
        page.mouse.click(700, 600); page.wait_for_timeout(200)
        cek('Periode: klik di luar menutup popover', ev("!S.perPop"))
        ev("S.perPop = true; render();"); page.keyboard.press('Escape'); page.wait_for_timeout(150)
        cek('Periode: Esc menutup popover', ev("!S.perPop"))

        # 5. jadikan pindah (baris koran → akun berkoran tanpa baris cocok) = keputusan saja; konfirmasi memakai pratinjau Susun
        t = ev("(() => { const t = S.D.trx.find((x) => x.kvId && x.cb && /INTERNET/i.test(x.cb) && x.rekon === S.D.trx.filter(y=>y.kvId).map(y=>y.rekon).sort().pop()); return t && t.id; })()")
        cek('ada baris koran Internet untuk dicoba', bool(t))
        if t:
            ev("(id) => { tMulai(id); S.tU.N.v = 'P:BCA 2002'; render(); }", t); page.wait_for_timeout(250)
            page.click('[data-a="tSimpan"]'); page.wait_for_timeout(500)
            isi = ev("S.tanya ? String(S.tanya.isi) : ''")
            cek('Jadikan pindah: dialog konfirmasi berisi hasil Susun (belum ketemu / menunggu)', 'BCA 2002' in isi and ('belum ketemu' in isi or 'menunggu' in isi), isi)
            page.screenshot(path=str(out / 'klik-5-konfirmasi-pindah.png'))
            n1 = ev("S.D.trx.length")
            page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(800)
            r = ev("(id) => { const t = S.D.trx.find((x) => x.id === id); return t && [t.pindah, t.akunPindah, t.idPindah || '']; }", t)
            cek('Jadikan pindah: baris jadi pindah ke BCA 2002 tanpa catatan sementara baru', r and r[0] and r[1] == 'BCA 2002' and ev("S.D.trx.length") == n1, [r, ev("S.D.trx.length"), n1])
            cek('Halaman Pindah mencatatnya sebagai perlu diputuskan', ev("brs().sisa.some((z) => z.t.id === '%s')" % t))

        # 7. Transaksi › Pelengkap & Daftar › Belum dirinci
        raw0 = ev("(() => { window.RAW0 = S.raw; return 1; })()"); ym = ev("pelengkapTabRekaan()"); page.wait_for_timeout(300)
        # tanpa jaringan: sheet sudah ada di data rekaan
        r = ev("(() => { const P = plD(), Y = new Set(periodeY()), b = P.L.filter((o) => (!o.bln || Y.has(o.bln)) && ['belum', 'pilih'].includes(o.g)).length; return [b, document.querySelectorAll('.kvy-r').length, P.n, document.querySelectorAll('.kvy-rk tbody tr').length, !!document.querySelector('.kvz-seg [data-v=\"1\"].on'), P.L.filter((o) => o.g === 'luar').length]; })()")
        cek('Pelengkap: daftar per pesanan, rekap per bulan, yang dibayar saldo tidak dihitung', r[0] == r[1] and r[0] >= 2 and r[3] >= 1 and r[4] and r[5] == 1, r); page.screenshot(path=str(out / 'klik-7-pelengkap.png'))
        cek('Pelengkap: yang belum selalu bersebab', page.locator('.kvy-r').count() == ev("[...document.querySelectorAll('.kvy-r .kvy-s small')].filter((x) => x.textContent.trim()).length"))
        n0 = ev("plD().L.filter((o) => o.g === 'ok').length"); ntr = ev("S.D.trx.length"); page.locator('[data-a="rinKat"]').first.click(); page.wait_for_timeout(200)
        cek('Pelengkap: satu klik memilih kategori', ev("Object.keys(S.rin.draf).length") == 1 and page.locator('.kvz-c.on').count() == 1)
        page.click('[data-a="rinSimpan"]')
        try: tunggu(page, "!Object.keys(S.rin.draf).length && !sesudahSimpan.p")
        except Exception: pass
        page.wait_for_timeout(400); r = ev("[plD().L.filter((o) => o.g === 'ok').length, S.D.trx.length, S.D.pel.filter((x) => x.stL === 'Sudah').length]")
        cek('Pelengkap › Simpan: pesanannya jadi Sudah, juga di sheet; jumlah transaksi tetap', r[0] >= n0 + 1 and r[1] == ntr and r[2] == r[0], [n0, ntr, r])
        # Excel: cukup tanggal & nominal; akunnya dicari sendiri (pembaca .xlsx ditiru, lembarnya sudah berupa larik)
        ev("S.rin.draf = {}; render()"); np = ev("S.D.pel.length")
        ev("(() => { window.mx0 = muatXlsx; window.ujiXL = (sh) => { muatXlsx = async () => ({ read: () => ({ SheetNames: Object.keys(sh), Sheets: sh }), utils: { sheet_to_json: (x) => x } }); return unggah([new File([JSON.stringify(sh)], 'isian.xlsx')]); }; const t = S.D.trx.find((x) => x.id === 'SHP-4'); window.SHX = { Petunjuk: [['x']], Pelengkap: [['Tanggal', 'Nominal', 'Isi', 'Kategori', 'Subjek'], [XLS.seri(t.tgl), 400000, 'Internet rumah rekaan', '', ''], [XLS.seri(t.tgl), 777000, '', '', '']] }; ujiXL(SHX); })()"); page.wait_for_timeout(700)
        if ev("!!S.tanya"): page.click('[data-a="tanyaJawab"][data-v="1"]')
        page.wait_for_timeout(1500)
        r = ev("[(S.rin.draf['SHP-4'] || {}).angId, S.D.pel.length, S.D.pel.filter((x) => x.trx === 'SHP-4').length, S.view, !!S.tRin]"); cek('Excel tanggal & nominal: transaksinya ketemu tanpa menulis akun, semuanya tersimpan', r == ['A05', np + 2, 1, 'transaksi', True], [r, np, ev("S.toast && S.toast.t")]); page.screenshot(path=str(out / 'klik-7b-excel.png'))
        ev("S.rin.draf = {}; ujiXL(SHX); 1"); page.wait_for_timeout(1200); cek('Excel yang sama diunggah lagi: tidak dobel', ev("S.D.pel.length") == np + 2, ev("S.D.pel.length"))
        ev("SHX.Pelengkap[2][2] = 'Barang Langka'; ujiXL(SHX); 1"); page.wait_for_timeout(1200); cek('Isi dilengkapi belakangan: barisnya diperbarui', ev("S.D.pel.length") == np + 2 and ev("S.D.pel.filter((x) => x.ket === 'Barang Langka').length") == 1); ev("muatXlsx = mx0; S.rin.ul = null; S.rin.draf = {}; render()")
        # pilih lengkap lewat Lainnya…
        if page.locator('.kvy-k [data-a="pkBuka"]').count():
            page.locator('.kvy-k [data-a="pkBuka"]').first.click(); page.wait_for_timeout(200); page.click('[data-i="pkCari"]'); page.keyboard.type('apotek'); page.wait_for_timeout(450); page.keyboard.press('Enter'); page.wait_for_timeout(300)
            cek('Pelengkap: Lainnya… membuka pemilih lengkap', 'A08' in ev("Object.values(S.rin.draf).map((d) => d.angId)"), ev("S.rin.draf")); ev("S.rin.draf = {}; render()")
        # Proses ulang: teks yang dulu tidak ketemu sekarang ada transaksinya
        ev("(() => { const V = S.raw.values, H = V.Transaksi[0], b = V.Transaksi.find((r) => r[0] === 'SHP-6'), x = b.slice(); x[0] = 'SHP-9'; x[H.indexOf('Jumlah')] = 777000; x[H.indexOf('Jumlah Bersih')] = 777000; x[H.indexOf('Konversi Item Id')] = 'KX-9'; S.raw = { values: Object.assign({}, V, { Transaksi: V.Transaksi.concat([x]) }), formulas: {} }; hitung(); render(); })()")
        page.click('[data-a="rinUlang"]'); page.wait_for_timeout(600)
        if page.locator('[data-a="tanyaJawab"][data-v="1"]').count(): page.click('[data-a="tanyaJawab"][data-v="1"]')
        page.wait_for_timeout(1200); r = ev("[S.D.pel.filter((x) => x.trx === 'SHP-9').length, document.querySelectorAll('.kvz-ul li').length, document.documentElement.scrollWidth <= innerWidth, S.D.pel.length]"); cek('Proses ulang: pesanan lama ditautkan ke transaksi baru, sebab sisanya tertulis', r[0] == 1 and r[1] >= 1 and r[2] and r[3] == np + 2, r); page.screenshot(path=str(out / 'klik-7-ulang.png'))
        # Daftar: tombol Belum dirinci
        ev("S.rin.draf = {}; S.rin.ul = null; render()"); page.locator('.kvy-rk [data-a="tDr"]').first.click(); page.wait_for_timeout(300)
        r = ev("[!S.tRin, S.tNav.length, S.tNav.every((i) => KVC.isDr(S.D, KVT.cari(S.D, i).angId))]"); cek('Rekap › belum dirinci membuka Daftar yang tersaring', r[0] and r[1] >= 1 and r[2], r)
        page.click('.kvy-dr'); page.wait_for_timeout(200); cek('Belum dirinci diklik lagi = saringan lepas', ev("!tF().angIds.length") and ev("S.tNav.length") > r[1])
        # hapus satu file
        page.click('[data-a="tRin"][data-v="1"]'); page.wait_for_timeout(200); page.evaluate("document.querySelector('.kvz-f').open = true"); nt = ev("S.D.trx.length"); page.locator('[data-a="plHapus"][data-v="gopay-lain-rekaan.pdf"]').click(); page.wait_for_timeout(250); page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(700)
        cek('Hapus satu file pelengkap: transaksi tetap', ev("S.D.pel.every((x) => x.f !== 'gopay-lain-rekaan.pdf') && S.D.pel.length > 0") and ev("S.D.trx.length") == nt)
        page.click('[data-a="tRin"][data-v=""]'); page.wait_for_timeout(200); cek('Kembali ke Daftar', page.locator('.kvt-tb').count() == 1 and ev("!S.tRin"))
        # file riwayat Gojek: sekali konfirmasi
        ev("S.raw = rekaanMZ(); S.raw.values.Pelengkap = [KVY.KOL.slice()]; S.kvc = null; S.rin = null; hitung(); render()"); ng = ev("pelengkapRekaanMZ()"); ev("(() => { keRincian(); window.PS = rinUlangi(); })()"); page.wait_for_timeout(400)
        cek('File Gojek: satu konfirmasi untuk semua yang dikenali', ng >= 3 and ev("!!S.tanya"))
        if ev("!!S.tanya"): page.click('[data-a="tanyaJawab"][data-v="1"]')
        try: tunggu(page, "!S.tanya && !sesudahSimpan.p")
        except Exception: pass
        page.wait_for_timeout(900); r = ev("[plD().L.filter((o) => o.g === 'ok').length, plD().L.filter((o) => o.g === 'pilih').length, S.D.pel.length]"); cek('File Gojek: semuanya masuk ke transaksinya; yang subjeknya tidak ada di Anggaran minta dipilih; tersimpan di sheet', r[0] + r[1] == ng and r[0] >= 3 and r[2] == ng, [ng, r, ev("plD().L.map((o) => [o.st, o.why, o.t && o.t.angId, o.t && o.t.ket])")])
        cek('Impor: tidak ada lagi tab Pelengkap, Dari Excel ada di Unggah', ev("(ke('impor'), render(), 1)") and page.locator('.kvm-tab [data-v="pelengkap"]').count() == 0 and page.locator('[data-a="xMenu"]').count() == 1)
        ev("S.kvc = null; S.raw = RAW0; S.perPilih = false; S.thn = KV.ymAng(MZ.hariIni()).slice(0, 4); S.bln = KV.ymAng(MZ.hariIni()).slice(4); hitung(); render()")

        page.locator('[data-a="notifBuka"]').click(); page.wait_for_timeout(250); nb = ev("nCek()")
        cek('Lonceng membuka satu halaman Perlu dicek; angkanya sama dengan tab', ev("S.view === 'transaksi' && S.tRin === 'cek'") and page.locator('.kvz-cek').count() == 1 and (not nb or str(nb) in page.locator('.kvz-seg [data-v="cek"]').inner_text()), nb)
        ev("""(() => { window.G0 = [G.driveOk, G.cariBukti]; G.driveOk = () => true; const L = S.D.trx.filter((t) => !t.bukti && !KV.terkunci(S.D, t.akun, t.rekon)).slice(0, 2); window.TB = L.map((t) => t.id); G.cariBukti = async () => L.map((t, i) => ({ id: 'FOTOREKAAN' + 'x'.repeat(20) + i, name: t.tgl + ' ' + (t.merch || '') + ' ' + Math.round(t.jml / 100) + '.jpg', appProperties: { mz: 'bukti', mzTrx: t.id } })).concat({ id: 'y'.repeat(28), name: 'IMG_1.jpg' }); render(); })()""")
        page.click('[data-a="bkCari"]'); page.wait_for_timeout(400); page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(900)
        cek('Foto bukti terlepas: dicari di Drive, disambungkan sekali konfirmasi, sisanya ditunjukkan', ev("TB.every((i) => /FOTOREKAAN/.test(KVT.cari(S.D, i).bukti)) && S.bkC.pasang.length === 0 && S.bkC.tak.length === 1") and page.locator('.kvz-cek .kvz-h').count() == 1, ev("[S.toast && S.toast.t, S.bkC && S.bkC.sudah]"))
        page.screenshot(path=str(out / 'klik-7c-cek.png')); ev("G.driveOk = G0[0]; G.cariBukti = G0[1]; S.bkC = null; 1")
        # 7e. Beranda & Transaksi: alur uang, ikut bulan terpilih
        r = ev("(() => { ke('beranda'); const ym = KV.ymAng(MZ.hariIni()), l = MZ.ymAdd(ym, -1), out = []; [ym, l].forEach((m) => { S.thn = m.slice(0, 4); S.bln = m.slice(4); S.perPilih = true; render(); const t = document.querySelector('.kvw-g').innerText, N = KVH.notifBulan(daftarNotif(), m), o = KVW.alur(S.D, X.saldo, [m], MZ.hariIni()); out.push([t.includes('Uang ' + MZ.ymLabel(m)), t.includes('Cukup sampai') || t.includes('Belum cukup'), N.lain.length + nPeriksa() === 0 || t.includes(N.lain.length + nPeriksa() + ' hal di luar'), t.includes(hR(o.akhir)), !/[0-9]{1,3}[.][0-9]{3}[.][0-9]{3}/.test(t)]); }); return out; })()")
        cek('Beranda: bulan berjalan & bulan lalu, butir bulan lain diringkas, nominal dibulatkan', r == [[True, True, True, True, True], [True, False, True, True, True]], r)
        page.wait_for_timeout(200); page.screenshot(path=str(out / 'klik-7e-lalu.png'), full_page=True)
        lipat = [page.click(f'[data-a=hLipat][data-v={x}]') or page.wait_for_timeout(120) or page.locator('.kvw-rin + .kvh-kartu').count() for x in ['kat', 'saldo', 'koran', 'koran']]
        cek('Beranda: rincian dilipat, satu terbuka, klik lagi menutup', lipat == [1, 1, 1, 0], lipat)
        page.click('[data-a=hKe][data-v=transaksi]'); page.wait_for_timeout(250)
        r = ev("(() => { const o = KVW.alur(S.D, X.saldo, [yaAktif()], MZ.hariIni()), out = [document.querySelectorAll('.kvw-s').length, document.documentElement.scrollWidth <= innerWidth]; ['masuk', 'hutang', 'keluar', 'bayar'].forEach((k) => { A.tAlur(document.querySelector('.kvw-s[data-v=' + k + ']')); render(); const L = tSaring({}); out.push(document.querySelector('.kvw-s.on').dataset.v === k && L.reduce((s, x) => s + x.jml, 0) === o[k]); A.tAlur(document.querySelector('.kvw-s.on')); render(); }); out.push(tF().alur); return out; })()")
        cek('Transaksi: satu baris, klik angka menyaring & jumlahnya sama', r == [6, True, True, True, True, True, ''], r); page.screenshot(path=str(out / 'klik-7e-trx.png'))
        # 7f. klaim kerja: dari centang → klaim baru → diajukan → uang masuk (nominal beda) → selesai
        r = ev("(() => { window.RQ = S.raw; const L = S.D.trx.filter((t) => !t.pindah && t.pos === 'Keluar' && !KV.terkunci(S.D, t.akun, t.rekon) && !KVT.pecahan(S.D, t)).sort((a, b) => a.tgl.localeCompare(b.tgl)).slice(0, 2); window.IQ = L.map((t) => t.id); S.tf = null; S.tSel = new Set(IQ); S.tM = null; render(); return L.length; })()")
        page.click('[data-a=tmAksi][data-v=klaim]'); page.wait_for_timeout(150); page.fill('[data-i=tmTeks]', 'Dinas Rekaan'); page.click('[data-a=tmJalan]'); page.wait_for_timeout(250); page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(700)
        ev("S.tSel = new Set(); render()"); ev("ke('pinjaman'); render()"); page.click('[data-a=lTab][data-v=klaim]'); page.wait_for_timeout(250)
        r = ev("(() => { const k = KVQ.semua(S.D, MZ.hariIni())[0]; return [k && k.nama, k && k.B.length, k && k.st, document.querySelectorAll('.kvq-k').length, document.documentElement.scrollWidth <= innerWidth]; })()")
        cek('Klaim: dua transaksi dicentang masuk klaim baru', r == ['Dinas Rekaan', 2, 'belum', 1, True], r)
        page.screenshot(path=str(out / 'klik-7f-klaim.png')); page.click('[data-a=klAjukan]'); page.wait_for_timeout(600); page.click('[data-a=klPilih]'); page.wait_for_timeout(250); n = page.locator('[data-a=klCair]').count()
        if n:
            page.screenshot(path=str(out / 'klik-7f-pilih.png')); page.locator('[data-a=klCair]').first.click(); page.wait_for_timeout(300); page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(700)
        r = ev("(() => { const k = KVQ.semua(S.D, MZ.hariIni())[0]; return [k.st, k.M.length, k.sisa]; })()"); cek('Klaim: diajukan lalu disambungkan ke uang masuk, selesai', n > 0 and r == ['selesai', 1, 0], [n, r])
        page.click('[data-a=klBukaSatu]'); page.wait_for_timeout(200); page.locator('.kvq-b [data-a=lTrx]').first.click(); page.wait_for_timeout(300); r = ev("[!!S.tU, !!document.querySelector('[data-i=tN][data-n=klaim]'), lG().tab]"); cek('Klaim: laci transaksi memuat pilihan klaim', r == [True, True, 'klaim'], r)
        ev("S.tU = null; S.raw = RQ; hitung(); lG().tab = 'hutang'; ke('transaksi'); S.kq = null; render(); 1")
        ev("S.perPilih = false; { const m = KV.ymAng(MZ.hariIni()); S.thn = m.slice(0, 4); S.bln = m.slice(4); } render(); 1")
        # 7g. Pinjaman › Penerima: aturan baru bertanggal mulai → terapkan mundur ke transaksi lama
        r = ev("""(() => { window.RP = S.raw; const D = S.D, by = {}; D.trx.forEach((t) => { if (t.kvId && t.pos === 'Keluar' && !t.pindah && !t.idPinjaman && !KV.terkunci(D, t.akun, t.rekon) && !KVT.pecahan(D, t)) { const w = (MZ.norm(D.konvBy[t.kvId].cb).match(/[a-z]{5,}/g) || []).pop(); if (w) (by[w] = by[w] || []).push(t); } }); const w = Object.keys(by).sort((a, b) => by[b].length - by[a].length)[0], L = by[w], g = D.ang.find((a) => a.pos === 'Keluar' && !MZ.isPindahKat(a.kat) && !MZ.subjPinjaman(a) && !KVC.isDr(D, a.id) && !L.some((t) => t.angId === a.id));
window.PG = g.id; S.raw = MZ.terapkanLokal(S.raw, KVL.rencanaPenerima(D, null, { nama: 'Penerima Uji', kenali: w, aturan: 'kategori', komp: [{ angId: g.id, jml: 0 }], pinj: '', mulai: MZ.hariIni(), aktif: true })); hitung(); ke('pinjaman'); lG().tab = 'penerima'; lG().buka = {}; lG().buka['n:' + KVL.penerima(D = S.D).find((p) => p.nama === 'Penerima Uji').id] = true; render(); return L.length; })()""".replace('KVL.penerima(D = S.D)', 'KVL.penerima(S.D)'))
        b = page.locator('[data-a=lTerap].btn'); cek('Penerima: tombol Terapkan ke transaksi lama selalu ada', b.count() == 1 and 'transaksi lama' in b.inner_text()); b.click(); page.wait_for_timeout(300)
        t0 = page.locator('.kvl-laci').inner_text(); n0 = page.locator('.kvl-ti').count(); page.click('[data-a=lSejak][data-v=""]'); page.wait_for_timeout(300); n1 = page.locator('.kvl-ti').count(); cek('Penerima: sebabnya tertulis; Semua tanggal memunculkan transaksi lama', 'sebelum tanggal di atas' in t0 and n0 == 0 and n1 >= 1, [n0, n1, r]); page.screenshot(path=str(out / 'klik-7g-terap.png'))
        page.click('.kvl-laci [data-a=lSimpan]'); page.wait_for_timeout(300); page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(900)
        r = ev("(() => { const p = KVL.penerima(S.D).find((x) => x.nama === 'Penerima Uji'), s = KVL.sebab(S.D, Object.assign({}, p, { mulai: '' })); return [s.siap, s.ok, S.lL]; })()"); cek('Penerima: diterapkan mundur, tidak ada yang tersisa', r[0] == 0 and r[1] >= n1 and r[2] is None, [r, n1]); ev("S.raw = RP; S.lL = null; hitung(); lG().tab = 'hutang'; ke('transaksi'); render(); 1")
        # 7d. hutang kartu kredit: uang bebas, tagihan kartu, ringkasan, bayar kartu yang tercatat pengeluaran
        ev("ke('beranda'); render()"); page.wait_for_timeout(200)
        r = ev("(() => { const SL = saldoH(hYm()), k = document.querySelector('.kvw-bb'); return [!!k && k.innerText.includes(hR(SL.tot - SL.hut)), SL.hut > 0, !!document.querySelector('[data-a=hTag][data-v^=kk]')]; })()")
        cek('Kartu kredit: Beranda menampilkan uang bebas dan tagihan kartu', r == [True, True, True], r)
        if r[2]: page.click('[data-a=hTag][data-v^="kk:"]'); page.wait_for_timeout(300)
        r = ev("(() => { const o = KVU.ringkas(S.D, X.saldo, X.bulan, MZ.ymOfTgl(MZ.hariIni()))[0]; return [S.view, document.querySelectorAll('.kvu-k').length, o.awal + o.pakai + o.biaya - o.bayar - o.kembali + o.lain === o.akhir, document.querySelector('.kvu').innerText.includes('jatuh tempo')]; })()")
        cek('Kartu kredit: klik tagihan membuka ringkasan hutang di Akun', r == ['akun', 1, True, True], r); page.screenshot(path=str(out / 'klik-7d-kartu.png'))
        r = ev("(() => { window.R0 = S.raw; const t = S.D.trx.find((x) => x.pindah && x.pos === 'Keluar' && x.akunPindah === 'KK 3003' && !KV.terkunci(S.D, x.akun, x.rekon)), m = KVT.lawan(S.D, t)[0]; S.raw = MZ.terapkanSheet(S.raw, KVT.rencanaUbah(S.D, t, { v: 'A:A02', merch: '', ket: '', tgl: t.tgl, akun: t.akun, jml: t.jml }).R, null); hitung(); window.IdK = t.id; ke('transaksi'); S.tRin = 'cek'; render(); return KVU.salahBayar(S.D).pas.length; })()")
        page.wait_for_timeout(300); cek('Kartu kredit: bayar kartu yang tercatat pengeluaran muncul di Perlu dicek', r == 1 and page.locator('[data-a=aturPerbaiki][data-v=bayarKartu]').count() == 1, r)
        page.screenshot(path=str(out / 'klik-7d-salah.png'), full_page=True)
        if page.locator('[data-a=aturPerbaiki][data-v=bayarKartu]').count():
            page.click('[data-a=aturPerbaiki][data-v=bayarKartu]'); page.wait_for_timeout(400); page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(900)
        r = ev("(() => { const t = KVT.cari(S.D, IdK); return [t.pindah, t.akunPindah, KVT.lawan(S.D, t).length, KVU.salahBayar(S.D).pas.length]; })()")
        cek('Kartu kredit: sekali klik jadi Pindah dan berpasangan lagi', r == [True, 'KK 3003', 1, 0], r); ev("S.raw = R0; hitung(); S.tRin = false; 1")
        ev("ke('atur'); render()"); page.wait_for_timeout(200)
        cek('Pengaturan: 4 bagian', page.locator('.kvo-tabs button').count() == 4 and ev("['umum','kategori','cad','versi','merch','sim','awal'].every((k) => { S.aturTab = k; render(); return !document.querySelector('.out') && document.querySelector('.kvo-isi2').innerText.length > 40; })")); ev("S.aturTab = ''; ke('transaksi'); render()")

        # 8. Transaksi: Kelompok (akun) + centang per kelompok + ubah massal "Pindah ke akun"
        ev("ke('transaksi'); tF().jenis = 'Semua'; render();"); page.wait_for_timeout(200)
        page.click('[data-a="tGrupPop"]'); page.wait_for_timeout(150)
        cek('Kelompok: popover berbentuk seperti Saring, ada pilihan Tanggal', page.locator('.kvt-grpop [data-a="tGrupPilih"]').count() == 7 and page.locator('.kvt-grpop [data-v="tgl"]').count() == 1)
        page.screenshot(path=str(out / 'klik-8a-kelompok-pop.png'))
        page.click('.kvt-grpop [data-a="tGrupPilih"][data-v="akun"]'); page.wait_for_timeout(300)
        nk = page.locator('tr.kvt-mg').count()
        cek('Kelompok per akun: kepala kelompok tampil', nk >= 3 and ev("S.tGrup") == 'akun', nk)
        page.screenshot(path=str(out / 'klik-8-kelompok-akun.png'))
        page.locator('tr.kvt-mg [data-a="tPilihGrup"]').first.click(); page.wait_for_timeout(250)
        cek('Centang kepala kelompok memilih semua transaksi kelompok itu', ev("tSel().size") > 1 and page.locator('.kvt-massal').count() == 1, ev("tSel().size"))
        ev("A.tBatalPilih(); render();")
        for g in ['merch', 'kat', 'subj', 'orang', '']:
            page.click('[data-a="tGrupPop"]'); page.wait_for_timeout(100); page.click('.kvt-grpop [data-a="tGrupPilih"][data-v="%s"]' % g); page.wait_for_timeout(150)
        page.click('[data-a="tGrupPop"]'); page.wait_for_timeout(100); page.mouse.click(5, 300); page.wait_for_timeout(150)
        cek('Kelompok: klik di luar menutup popover', ev("!S.tGrupPop"))
        cek('Semua pilihan kelompok bisa dipakai tanpa galat', not galat, galat[-1:] if galat else '')
        ev("(() => { const V = S.raw.values.Transaksi, h = V[0], iId = h.indexOf('Id'), base = V.slice(1).filter((r) => !r[h.indexOf('Konversi Item Id')] && !r[h.indexOf('Id Pindah')]); for (let i = 0; i < 900; i++) { const r = base[i % base.length].slice(); r[iId] = 'T-banyak' + i; V.push(r); } hitung(); tF().jenis = 'Semua'; S.tGrup = 'kat'; render(); })()")
        page.click('[data-a="tSemua"][data-v="1"]'); page.wait_for_timeout(300)
        nb = ev("document.querySelectorAll('tr.kvt-r').length")
        ok = nb < 400
        for y in [8000, 30000, 999999]:
            ev("window.scrollTo(0, %d)" % y); page.wait_for_timeout(250)
            ok = ok and ev("[...document.querySelectorAll('tr.kvt-r')].some((x) => { const b = x.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; })")
        cek('Tampilkan semua: hanya jendela baris yang dibuat, tetap ada baris di layar saat digulir', ok, nb)
        page.screenshot(path=str(out / 'klik-8c-semua-gulir.png'))
        ev("window.scrollTo(0, 0); S.tHal = 0; S.tGrup = ''; S.raw.values.Transaksi = S.raw.values.Transaksi.filter((r) => !String(r[0]).startsWith('T-banyak')); hitung(); render();")
        tid = ev("(() => { const t = S.D.trx.find((x) => x.kvId && x.akun === 'BCA 1001' && /ADM/.test(x.cb)); return t && t.id; })()")
        ev("(id) => { tSel().clear(); tSel().add(id); render(); }", tid); page.wait_for_timeout(200)
        page.click('.kvt-massal [data-a="tmAksi"][data-v="pindah"]'); page.wait_for_timeout(150)
        page.select_option('select[data-i="tmAkun"]', 'BCA 2002'); page.wait_for_timeout(200)
        page.click('.kvt-massal [data-a="tmJalan"]'); page.wait_for_timeout(500)
        isi = ev("S.tanya ? String(S.tanya.isi) : ''")
        cek('Massal Pindah: konfirmasi memakai pratinjau Susun', 'BCA 2002' in isi or 'pasangannya' in isi, isi)
        page.screenshot(path=str(out / 'klik-8b-massal-pindah.png'))
        page.click('[data-a="tanyaJawab"][data-v="1"]'); page.wait_for_timeout(800)
        cek('Massal Pindah: baris jadi pindah ke BCA 2002', ev("(id) => { const t = S.D.trx.find((x) => x.id === id); return !!(t && t.pindah && t.akunPindah === 'BCA 2002'); }", tid))

        # 9. Tagihan & grafik, halaman Pindah (potret)
        ev("ke('anggaran'); Object.assign(aG(), { tab: 'tagihan', q: '' }); aG().buka = { 't:PK1': 1 }; render();"); page.wait_for_timeout(300)
        page.screenshot(path=str(out / 'klik-9-tagihan.png'))
        cek('Tagihan paket: bar bersegmen & pill berjumlah', page.locator('.kvg-seg').count() >= 1, page.locator('.kvg-seg').count())
        ev("aBuka('A04'); render();"); page.wait_for_timeout(300)
        page.screenshot(path=str(out / 'klik-9b-laci-listrik.png'))
        cek('Laci subjek: grafik realisasi baru + legenda', page.locator('.kvg-graf2').count() == 1 and page.locator('.kvg-leg').count() == 1)
        page.keyboard.press('Escape'); page.wait_for_timeout(200)
        ev("ke('pindah'); render();"); page.wait_for_timeout(300)
        page.screenshot(path=str(out / 'klik-9c-pindah.png'))
        cek('Halaman Pindah: daftar menunggu koran tampil', page.locator('.kvp-tunggu').count() == 1)
        page.mouse.wheel(0, 400); page.wait_for_timeout(200)
        cek('Menunggu koran: judul tabel tetap di atas barisnya (tidak menempel di tengah)', ev("(() => { const th = document.querySelector('.kvp-tunggu thead'), tr = document.querySelector('.kvp-tunggu tbody tr'); return !!th && !!tr && th.getBoundingClientRect().bottom <= tr.getBoundingClientRect().top + 1; })()"))
        ev("ke('beranda'); render();"); page.wait_for_timeout(200)
        cek('Beranda: catat cepat di bilah atas', page.locator('.kv-filter [data-i="hCepat"]').count() == 1)
        page.click('[data-i="hCepat"]'); page.keyboard.type('kopi 28rb tunai'); page.wait_for_timeout(400)
        page.screenshot(path=str(out / 'klik-9d-beranda.png'))
        cek('Beranda: pratinjau muncul di bawah bilah', page.locator('.kvh-prbar').count() == 1)
        ev("hG().q = ''; render();")

        # 11. Tahap B · Dari Excel: satu menu → unduh .xlsx → isi (openpyxl) → impor (pratinjau bertab) → unggah ulang = dilewati
        sjs = os.environ.get('MZ_SHEETJS', '/tmp/sjs/package/dist/xlsx.full.min.js')
        ev("S.kvc = null; ke('impor'); render();"); page.wait_for_timeout(200)
        cek('B3 Impor: kartu Dari Excel lama hilang, ada satu tombol menu', page.locator('.kvx-kartu').count() == 0 and page.locator('[data-a="xMenu"]').count() == 1)
        page.click('[data-a="xMenu"]'); page.wait_for_timeout(150)
        cek('B3 menu terbuka berisi Unduh & Impor', page.locator('.kvx-menu [data-a="xUnduh"]').count() == 1 and page.locator('.kvx-menu [data-a="xBukaFile"]').count() == 1)
        page.screenshot(path=str(out / 'klik-11-menu-excel.png'))
        page.mouse.click(700, 700); page.wait_for_timeout(150)
        cek('B3 klik di luar menutup menu', ev("!S.xMenu"))
        page.click('[data-a="xMenu"]'); page.wait_for_timeout(100)
        with page.expect_download() as dl: page.click('[data-a="xUnduh"]')
        f1 = out / 'unduh.xlsx'; dl.value.save_as(str(f1))
        try:
            import openpyxl, datetime
            wb = openpyxl.load_workbook(str(f1)); ws = wb['Catatan manual']
            cek('B2 unduhan: 5 lembar, Daftar tersembunyi, Id tersembunyi, pilihan bertingkat', wb.sheetnames == ['Petunjuk', 'Pelengkap', 'Catatan manual', 'Talangan', 'Daftar'] and wb['Daftar'].sheet_state == 'hidden' and ws.column_dimensions['A'].hidden and any('OFFSET' in (d.formula1 or '') for d in ws.data_validations.dataValidation))
            ada = [r for r in ws.iter_rows(min_row=2) if r[1].value]
            kos = next(r for r in ws.iter_rows(min_row=2) if r[0].value and not r[1].value)
            for c, v in zip(kos[1:], [datetime.datetime(2026, 12, 3), 'Tunai', 'Keluar', 'Kesehatan', 'Obat', 'Apotek', 45000, 'Apotek X', 'vitamin dari excel']): c.value = v
            idBaru = kos[0].value
            if ada: ada[0][9].value = (ada[0][9].value or '') + ' (diubah di excel)'
            f2 = out / 'isi.xlsx'; wb.save(str(f2))
            if os.path.exists(sjs):
                for pola in ['**/xlsx.full.min.js']: page.route(pola, lambda r: r.fulfill(path=sjs, content_type='application/javascript'))
                page.click('[data-a="xMenu"]'); page.wait_for_timeout(100)
                with page.expect_file_chooser() as fc: page.click('[data-a="xBukaFile"]')
                fc.value.set_files(str(f2))
                try: tunggu(page, "!!S.xL", 15000)
                except Exception: print('   (xL belum ada)', ev("S.toast && S.toast.t"))
                X = ev("S.xL && { buku: S.xL.buku, lembar: S.xL.lembar, baru: S.xL.H.filter((o) => o.baru && o.ok).length, ubah: S.xL.H.filter((o) => o.ubah && o.ok).length, sama: S.xL.H.filter((o) => o.sudah).length }")
                cek('B2 impor .xlsx: pratinjau Catatan manual, 1 baru, %d diubah, sisanya sama' % (1 if ada else 0), X and X['buku'] and X['lembar'] == 'Catatan manual' and X['baru'] == 1 and X['ubah'] == (1 if ada else 0) and X['sama'] == len(ada) - (1 if ada else 0), X)
                page.screenshot(path=str(out / 'klik-11b-impor-excel.png'))
                cek('B2 impor .xlsx: tidak ada pesan galat lembar (Daftar/Petunjuk diabaikan)', not ev("S.toast && S.toast.err") and 'tidak ada' not in (ev("S.toast && S.toast.t") or ''), ev("S.toast"))
                page.click('[data-a="xSimpan"]'); page.wait_for_timeout(400)
                if ev("!!S.tanya"): page.click('[data-a="tanyaJawab"][data-v="1"]')
                try: tunggu(page, "!S.xL && !sesudahSimpan.p")
                except Exception: print('   (menunggu habis)', ev("[!!S.xL, S.toast && S.toast.t]"))
                cek('B2 Terapkan: catatan baru memakai Id dari file, yang diubah diperbarui', ev("(id) => { const t = S.D.trx.find((x) => x.id === id); return !!(t && t.jml === 4500000 && t.angId === 'A08'); }", idBaru) and (not ada or ev("(id) => /diubah di excel/.test((S.D.trx.find((x) => x.id === id) || {}).ket || '')", ada[0][0].value)))
                page.click('[data-a="xMenu"]'); page.wait_for_timeout(100)
                with page.expect_file_chooser() as fc: page.click('[data-a="xBukaFile"]')
                fc.value.set_files(str(f2))
                try: tunggu(page, "!!S.xL", 15000)
                except Exception: pass
                cek('B2 unggah ulang file yang sama: semua dilewati, Terapkan mati', ev("!!S.xL && S.xL.H.every((o) => o.sudah)") and page.locator('[data-a="xSimpan"][disabled]').count() == 1)
                ev("S.xL = null; render();")
            else:
                print('   (SheetJS tidak ada di', sjs, '— impor .xlsx dilewati)')
        except ImportError:
            print('   (openpyxl tidak ada — isi .xlsx dilewati)')

        # 6. Esc tidak bentrok: buka laci transaksi lalu Esc
        ev("(() => { const t = S.D.trx[0]; tMulai(t.id); render(); })()"); page.wait_for_timeout(200)
        page.keyboard.press('Escape'); page.wait_for_timeout(300)
        cek('Esc menutup laci transaksi', ev("!S.tU"))
        page.screenshot(path=str(out / 'klik-6-akhir.png'))
        ctx.close()

        # 7. HP: pindah menu & submenu mulai dari atas, submenu Pengaturan bisa digeser, Cocokkan, tag
        ctx, page = buka(browser, 'hp', galat, KINI); ev = page.evaluate; tema(page, 'gelap')
        def bawah():
            page.wait_for_timeout(450); ev("(document.querySelector('main').style.paddingBottom = '1500px', window.scrollTo(0, 900))"); page.wait_for_timeout(120); return ev("scrollY")
        for v in ['transaksi', 'anggaran', 'akun', 'pinjaman', 'beranda']:
            y = bawah(); page.locator(f'.kvn-menu [data-v="{v}"]').evaluate("e => e.click()"); page.wait_for_timeout(500)
            cek(f'HP: menu {v} mulai dari atas', y > 300 and ev("scrollY") == 0 and ev("S.view") == v, [y, ev("scrollY")])
        ev("ke('anggaran'); aG().tab = 'pos'; render()"); y = bawah(); page.locator('[data-a="aTab"][data-v="tagihan"]').first.evaluate("e => e.click()"); page.wait_for_timeout(500)
        cek('HP: submenu Anggaran mulai dari atas', y > 300 and ev("scrollY") == 0, [y, ev("scrollY")])
        y = bawah(); ev("S.toast = null; render()"); page.wait_for_timeout(450)
        cek('HP: gambar ulang di layar yang sama tidak menggeser halaman ke atas saat dibaca', ev("render.layar === kunciLayar()"))
        ev("ke('atur'); S.aturTab = 'cad'; render()"); page.wait_for_timeout(400)
        w = ev("(() => { const e = document.querySelector('.kvo-tabw'); return [e.scrollWidth, e.clientWidth, document.documentElement.clientWidth, e.getBoundingClientRect().right]; })()")
        cek('HP: baris submenu Pengaturan selebar layar dan bisa digeser', w[0] > w[1] and w[3] <= w[2], w)
        ev("document.querySelector('.kvo-tabw').scrollLeft = 9999"); g0 = ev("document.querySelector('.kvo-tabw').scrollLeft"); ev("render()")
        cek('HP: posisi geser submenu bertahan saat digambar ulang', g0 > 100 and abs(ev("document.querySelector('.kvo-tabw').scrollLeft") - g0) < 2, g0)
        page.locator('[data-a="aturTab"][data-v="versi"]').tap(); page.wait_for_timeout(400)
        cek('HP: submenu terakhir Pengaturan bisa dibuka dan terlihat', ev("S.aturTab === 'versi' && document.querySelector('.kvo-tabs .on').getBoundingClientRect().right <= innerWidth"))
        ev("S.aturTab = 'sim'; render()"); page.wait_for_timeout(300); n0 = ev("JSON.stringify(S.raw)"); page.locator('[data-a="pkSaring"][data-v="semua"]').tap(); page.wait_for_timeout(200)
        sel = page.locator('.kvk-k select:has(option[value="*"])').first; aid = sel.get_attribute('data-n'); sel.select_option('*'); page.wait_for_timeout(300)
        cek('Kategori baru: bagi per merchant membuka daftar merchant', ev("(S.cfg.petaKat.ang || {})[%r]" % aid) == '*' and page.locator('.kvk-m select').count() > 0)
        page.locator('[data-a="pkSaring"][data-v="hasil"]').tap(); page.wait_for_timeout(200); page.locator('.kvk-h').first.tap(); page.wait_for_timeout(200)
        cek('Kategori baru: hasil 47 subjek, data tidak berubah', page.locator('.kvk-h').count() == 47 and ev("JSON.stringify(S.raw)") == n0, page.locator('.kvk-h').count())
        w = ev("[document.documentElement.scrollWidth, innerWidth]"); cek('Kategori baru: tidak melebar di HP', w[0] <= w[1], w)
        kv = ev("(() => { const k = dobelRekaan(); ke('transaksi'); render(); return k; })()"); page.wait_for_timeout(300); ev("A.notifBuka(); render()"); page.wait_for_timeout(200)
        cek('Lonceng: tidak ada lagi "terhitung dua kali"', 'dua kali' not in page.locator('.kvz-cek').inner_text() and 'mungkin sama' not in page.locator('.kvz-cek').inner_text()); ev("S.notif = false; render()")
        ev("tMulai('TLG-r1-K'); render()"); page.wait_for_timeout(300); cek('Talangan: status Ditalangi, ada calon pembayaran', ev("KVT.status(S.D, KVT.cari(S.D, 'TLG-r1-K'))") == 'talangan' and page.locator('[data-a="tlgPasang"]').count() >= 1)
        page.locator('[data-a="tlgPasang"]').first.tap(); page.wait_for_timeout(300); page.screenshot(path=str(out / 'klik-7-pasangkan.png')); page.locator('[data-a="tanyaJawab"][data-v="1"]').tap(); page.wait_for_timeout(900)
        cek('Talangan › Pasangkan: koran jadi satu bayar hutang, kedua biaya Terverifikasi, yang lain tetap', ev(f"S.D.trx.filter((t) => t.kvId === '{kv}').length") == 1 and ev("['r1', 'r2', 'r3'].map((x) => KVT.status(S.D, KVT.cari(S.D, 'TLG-' + x + '-K'))).join()") == 'koran,koran,talangan', ev("['r1', 'r2', 'r3'].map((x) => KVT.status(S.D, KVT.cari(S.D, 'TLG-' + x + '-K'))).join()"))
        ev("S.tU = null; dobelRekaan(); render(); sesudahSimpan()"); page.wait_for_timeout(1500)
        cek('Talangan: otomatis dipasangkan sesudah simpan/sinkron, diingat sekali', ev("KVT.status(S.D, KVT.cari(S.D, 'TLG-r1-K'))") == 'koran' and ev(f"!!(S.cfg.tlgSudah || {{}})['{kv}']"))
        ev("ke('transaksi'); render()"); page.wait_for_timeout(400); tid = ev("S.D.trx.find((t) => t.kvId && !t.pindah).id"); ev(f"tMulai('{tid}'); render()"); page.wait_for_timeout(300)
        page.locator('[data-i="tN"][data-n="tag"]').fill('Uji2026 #kantor'); page.locator('[data-i="tN"][data-n="tag"]').evaluate("e => e.dispatchEvent(new Event('change', {bubbles: true}))"); page.wait_for_timeout(200); page.screenshot(path=str(out / 'klik-8-tag.png')); page.locator('[data-a="tSimpan"]').tap(); page.wait_for_timeout(700)
        cek('Tag: disimpan dari laci', ev(f"KVT.cari(S.D, '{tid}').tag") == 'uji2026, kantor', ev(f"KVT.cari(S.D, '{tid}').tag"))
        ev("S.bln = ''; S.thn = KVT.cari(S.D, '%s').bln.slice(0, 4); render()" % tid); page.locator('[data-i="tCari"]').fill('#uji'); page.wait_for_timeout(600)
        cek('Tag: cari #uji menemukan 1 transaksi', ev("tSaring({}).length") == 1, ev("tSaring({}).length"))
        # tag di Kategorikan
        ev("(() => { S.tU = null; S.tf.q = ''; S.raw = rekaanMZ(); hitung(); const q = KVB.antrean(S.D, {}).L; ke('review'); rvMulai([...new Set(q.map((x) => x.doc))]); render(); })()"); page.wait_for_timeout(400)
        # Kategorikan = satu daftar seperti Transaksi: laci, isu di barisnya, pilih banyak, kelompok, saring, draf
        page.locator('.kvq-hr, .kvq-tb tr.kvt-r').filter(has_text='Biaya admin').first.locator('.kvt-hj, .kvt-tgl').first.click(); page.wait_for_timeout(300); it = page.locator('[data-i="rvIsi"][data-k="tag"]')
        cek('Kategorikan: klik baris membuka laci dengan isian tag', it.count() == 1)
        if it.count():
            kv = it.first.get_attribute('data-n'); it.first.fill('Reviu2026'); it.first.evaluate("e => e.dispatchEvent(new Event('change', {bubbles: true}))"); ev("A.rvLaciTutup(); rvSimpan()"); page.wait_for_timeout(900)
            cek('Kategorikan: tag ikut tersimpan di transaksinya', ev("(S.D.trx.find((t) => t.kvId === %r) || {}).tag" % kv) == 'reviu2026', ev("(S.D.trx.find((t) => t.kvId === %r) || {}).tag" % kv))
        c3, q3 = buka(browser, 'laptop', galat, KINI); e3 = q3.evaluate; q3.add_script_tag(content=RV_SULIT); e3("rvSulit()"); q3.wait_for_timeout(400); q3.screenshot(path=str(out / 'klik-rv-1.png'))
        cek('Kategorikan: satu tombol Perlu dicek = belum berkategori + isu pindah', 'Perlu dicek 3' in q3.locator('.kvq-perlu').inner_text(), q3.locator('.kvq-perlu').inner_text())
        cek('Kategorikan: isu pindah & tindakannya tepat di bawah barisnya', q3.locator('tr.kvq-ada + tr.kvq-tr').count() == 1)
        q3.click('.kvq-perlu'); q3.wait_for_timeout(250); cek('Perlu dicek: hanya baris itu yang tampil', q3.locator('.kvq-tb tr.kvt-r').count() == 3, q3.locator('.kvq-tb tr.kvt-r').count())
        q3.locator('.kvq-tb tr.kvt-r', has_text='Pilih kategori').first.locator('.kvq-j').click(); q3.wait_for_timeout(200); q3.click('[data-i="pkCari"]'); q3.keyboard.type('apotek'); q3.wait_for_timeout(400); q3.keyboard.press('Enter'); q3.wait_for_timeout(300)
        cek('Pilih kategori langsung di baris; barisnya tidak menghilang, laci tidak terbuka', q3.locator('.kvq-tb tr.kvt-r').count() == 3 and 'Perlu dicek 2' in q3.locator('.kvq-perlu').inner_text() and e3("S.rU == null"), q3.locator('.kvq-perlu').inner_text())
        q3.click('.kvq-perlu'); q3.wait_for_timeout(250); q3.locator('.kvq-tb tr.kvt-r', has_text='Pilih kategori').locator('.cbx').click(); q3.wait_for_timeout(150); q3.click('[data-a="tmAksi"][data-v="merch"]'); q3.fill('[data-i="tmTeks"]', 'Toko Massal'); q3.click('[data-a="rmJalan"]'); q3.wait_for_timeout(250)
        cek('Pilih banyak: merchant diterapkan ke draf', e3("S.trx.L.some((x) => merchDi(S.trx, x.n) === 'Toko Massal')") and e3("!tSel().size"))
        e3("S.tf = Object.assign(KVT.F0(), { q: 'x' }); render()"); q3.fill('[data-i="tCari"]', 'listrik'); q3.wait_for_timeout(450); cek('Cari di Kategorikan terpisah dari Transaksi', q3.locator('.kvq-tb tr.kvt-r').count() == 1 and e3("S.tf.q") == 'x'); q3.fill('[data-i="tCari"]', ''); q3.wait_for_timeout(400)
        for g in ('', 'tgl', 'akun', 'kat', 'subj', 'orang', 'merch'):
            q3.click('[data-a="tGrupPop"]'); q3.locator(f'[data-a="tGrupPilih"][data-v="{g}"]').click(); q3.wait_for_timeout(120); n = q3.locator('.kvq-tb tr.kvt-r').count(); cek('Kelompok "' + g + '": semua baris tetap tampil', n == e3("S.trx.L.length"), n)
        q3.click('.kvt-sw > [data-a="tDim"]'); q3.locator('[data-a="tDim"][data-v="status"]').click(); q3.wait_for_timeout(150); cek('Saring › Status memakai status Kategorikan', q3.locator('.kvt-vals', has_text='Pindah isu').count() == 1); q3.keyboard.press('Escape'); q3.wait_for_timeout(150)
        e3("S.rGrup = 'kat'; render()"); q3.wait_for_timeout(150); kp = q3.locator('tr.kvt-mg', has_text='Rumah'); q3.screenshot(path=str(out / 'klik-rv-3.png')); kp.locator('.pkb').click(); q3.wait_for_timeout(150); q3.click('[data-i="pkCari"]'); q3.keyboard.type('bbm'); q3.wait_for_timeout(400); q3.keyboard.press('Enter'); q3.wait_for_timeout(250)
        cek('Kelompok kategori: ganti sekaligus dari judulnya, jadi draf', e3("S.trx.L.some((x) => /LISTRIK/i.test(x.cb) && S.trx.K[x.n].angId === 'A07') && !S.D.trx.some((t) => /LISTRIK/i.test(t.cb) && t.angId === 'A07')")); e3("S.rGrup = null; render()")
        dr = e3("(() => { const I = S.trx; return I.L.filter((x) => tandaK(I.K[x.n]) !== tandaK(I.K1[x.n])).map((x) => x.kvId); })()"); e3("ke('beranda'); render(); rvLanjut(); render()"); cek('Draf tetap ada sesudah pindah menu', dr and e3("(L) => L.every((k) => { const I = S.trx, x = I.L.find((z) => z.kvId === k); return x && tandaK(I.K[x.n]) !== tandaK(I.K1[x.n]); })", dr), dr)
        n1 = e3("S.D.trx.length"); q3.click('[data-a="rvSimpan"]'); q3.wait_for_timeout(1200); cek('Simpan menulis pilihan di baris', e3("S.D.trx.some((t) => t.angId === 'A08' && t.kvId && t.akun === 'BCA 1001')") and e3("S.D.trx.length") >= n1, e3("[S.toast && S.toast.t, S.tanya && S.tanya.judul]"))
        q3.locator('.kvq-tb tr.kvt-r', has_text='Listrik').first.locator('.kvt-tgl').click(); q3.wait_for_timeout(250); q3.screenshot(path=str(out / 'klik-rv-2.png')); q3.keyboard.press('Escape'); q3.wait_for_timeout(200); cek('Esc menutup laci baris', e3("S.rU == null")); c3.close()
        # Pelengkap menempel di Kategorikan
        c4, q4 = buka(browser, 'laptop', galat, KINI); e4 = q4.evaluate
        e4("pelengkapRekaanBMZ(); rvMulai([...new Set(kvcM().filter((o) => o.k).map((o) => o.k.doc))]); ke('review'); render()"); q4.wait_for_timeout(400); q4.screenshot(path=str(out / 'klik-pl-1.png'))
        cek('Pelengkap: langsung terbuka di Kategorikan, rincian di barisnya', e4("S.view") == 'review' and e4("rvPelN(S.trx) + S.trx.L.filter((x) => rvPelL(S.trx, x).some((o) => rvPelSt(o) === 'pilih')).length") >= 2, e4("S.trx && S.trx.L.map((x) => rvStatus(S.trx, x))"))
        cek('Pelengkap: 2 pesanan dibayar sekali tampil di satu baris', q4.locator('.kvq-o').count() == 2, q4.locator('.kvq-o').count())
        for i, w in ((0, 'makan di luar'), (1, 'belanja harian')):
            q4.locator('.kvq-o .pkb').nth(i).click(); q4.wait_for_timeout(150); q4.click('[data-i="pkCari"]'); q4.keyboard.type(w); q4.wait_for_timeout(400); q4.keyboard.press('Enter'); q4.wait_for_timeout(250)
        st0 = e4("S.D.trx.filter((t) => t.kvId).reduce((s, t) => s + (t.pos === 'Masuk' ? 1 : -1) * t.jml, 0)"); q4.click('[data-a="rvSimpan"]'); q4.wait_for_timeout(500)
        if e4("!!S.tanya"): q4.click('[data-a="tanyaJawab"][data-v="1"]')
        q4.wait_for_timeout(1500); q4.screenshot(path=str(out / 'klik-pl-2.png'))
        cek('Pelengkap: satu Simpan melengkapi transaksi & memecah per pesanan, total uang koran tetap', e4("S.D.trx.some((t) => /Nasi Rekaan/.test(t.ket) && t.angId === 'A03') && S.D.trx.some((t) => /Es Teh Rekaan/.test(t.ket) && t.angId === 'A02')") and e4("S.D.trx.filter((t) => t.kvId).reduce((s, t) => s + (t.pos === 'Masuk' ? 1 : -1) * t.jml, 0)") == st0, e4("[S.toast && S.toast.t, S.D.trx.filter((t) => /Rekaan/.test(t.ket)).map((t) => [t.ket, t.angId, t.jml])]"))
        cek('Pelengkap: baris yang sudah lengkap tidak minta disimpan lagi', e4("rvPelN(S.trx)") == 0, e4("S.trx.L.map((x) => rvStatus(S.trx, x))")); c4.close()
        # buka kunci sungguhan (penyimpanan asli, tanpa tiruan): sandi salah → pesan; sandi benar → terbuka, juga saat mode ikut gaji menyala
        for gaji in (False, True):
            c2 = browser.new_context(); q2 = c2.new_page(); q2.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort()); q2.goto(HAL); tunggu(q2, "typeof S !== 'undefined' && S.scr === 'buatpin'"); q2.add_script_tag(content=REKAAN)
            q2.evaluate("async (g) => { await SEC.buatPin('sandi1234', {}); await SEC.simpanCfg({ kunciMenit: 10, ssId: 'x'.repeat(30), email: 'a@b.c', awalGaji: g }); await SEC.taruh('snap', { raw: rekaanMZ(), waktu: new Date().toISOString(), title: 'Rekaan', sheets: {} }); }", gaji)
            q2.reload(); tunggu(q2, "typeof S !== 'undefined' && S.scr === 'pin'"); q2.fill('input[name=p1]', 'salah9999'); q2.keyboard.press('Enter'); q2.wait_for_timeout(700); salah = q2.evaluate("S.scr === 'pin' && !S.busy && /salah/.test(S.err)")
            q2.fill('input[name=p1]', 'sandi1234'); q2.keyboard.press('Enter'); q2.wait_for_timeout(1500)
            cek('Buka kunci' + (' (ikut gaji)' if gaji else '') + ': sandi salah diberi tahu, sandi benar membuka aplikasi', salah and q2.evaluate("S.scr === 'app' && !S.busy && !!S.D && !!S.cfg.awalGaji === !!KV.GAJI") and q2.evaluate("!!S.cfg.awalGaji") == gaji, q2.evaluate("[S.scr, S.busy, S.err, S.toast && S.toast.t]")); c2.close()
        # hubungkan spreadsheet berjudul "Maalmizaniy_Dbase" → langsung masuk; data versi uji lama bisa diambil; gambar lama diunggah lagi
        c2 = browser.new_context(); q2 = c2.new_page(); q2.route('**/*', lambda r: r.continue_() if r.request.url.startswith('file:') else r.abort()); q2.goto(HAL); tunggu(q2, "typeof S !== 'undefined' && S.scr === 'buatpin'"); q2.add_script_tag(content=REKAAN)
        q2.evaluate("""async () => { await SEC.buatPin('sandilama1', {}); await SEC.simpanCfg({ petaKat: { ang: { ZZ1: 'Keluar|Rumah|Belanja Bulanan' }, merch: {}, tag: {} }, cadTetap: 'cad:1' }); await SEC.taruh('cad:1', { label: 'lama', raw: {} }); await SEC.taruh('gbr', { app: {}, uji: { 'logo:rekaan': { id: 'x', d: 'data:image/png;base64,iVBORw0KGgo=' } } });
          localStorage.setItem('mz' + 'u.cfg', localStorage.getItem('mz6.cfg')); const buka = (n) => new Promise((r) => { const q = indexedDB.open(n, 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => r(q.result); }), a = await buka('mz6'), b = await buka('mz-' + 'uji');
          for (const k of ['cad:1', 'gbr']) { const v = await new Promise((r) => { const q = a.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); }); await new Promise((r) => { const t = b.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = r; }); } await SEC.lupa();
          S.cfg = { kunciMenit: 10 }; await SEC.buatPin('sandibaru1', S.cfg); S.scr = 'siap'; G.logout = () => {}; G.login = async () => {}; G.email = async () => 'a@b.c'; G.sesi = () => null; G.meta = async () => ({ title: 'Maalmizaniy_Dbase', sheets: Object.fromEntries(SHEETS.map((n, i) => [n, i])) }); sinkron = async () => { S.raw = rekaanMZ(); hitung(); }; render(); }""")
        q2.fill('input[name=ss]', 'https://docs.google.com/spreadsheets/d/' + 'a' * 30 + '/edit'); q2.keyboard.press('Enter'); q2.wait_for_timeout(700)
        cek('Hubungkan spreadsheet "Maalmizaniy_Dbase": langsung masuk, tidak macet', q2.evaluate("S.scr === 'app' && !S.busy && !S.tanya && !!S.D"), q2.evaluate("[S.scr, S.busy, S.err, S.tanya && S.tanya.judul]"))
        q2.evaluate("(() => { S.busy = 'Memeriksa…'; tanya('Judul', 'Isi', 'Ok'); })()"); cek('Pertanyaan tidak pernah tertutup layar tunggu', q2.locator('.busy').count() == 0 and q2.locator('.modal').count() == 1); q2.evaluate("(() => { S.busy = ''; A.tanyaJawab({ dataset: { v: '0' } }); ke('atur'); S.aturTab = 'sim'; render(); })()"); q2.wait_for_timeout(200)
        q2.screenshot(path=str(out / 'klik-14-lama.png')); q2.fill('[data-f="lamaAmbil"] input', 'salah12345'); q2.click('[data-f="lamaAmbil"] .btn'); q2.wait_for_timeout(700); s1 = q2.evaluate("(S.toast || {}).t || ''")
        q2.fill('[data-f="lamaAmbil"] input', 'sandilama1'); q2.click('[data-f="lamaAmbil"] .btn'); q2.wait_for_timeout(900)
        cek('Ambil dari versi uji: sandi salah ditolak; pilihan kategori, cadangan, gambar terambil; versi lama tidak dihapus', 'salah' in s1 and q2.evaluate("(async () => S.cfg.petaKat.ang.ZZ1 && S.cfg.cadTetap === 'cad:1' && !!(await SEC.ambil('cad:1')) && !!S.gbr.uji['logo:rekaan'].tunda && !adaLama() && !!localStorage.getItem('mz' + 'u.cfg'))()"), [s1, q2.evaluate("(S.toast || {}).t")])
        q2.evaluate("""async () => { window.naik = []; localStorage.removeItem('mz6.gbrPindah'); S.gbr = { app: {}, uji: { 'logo:rekaan': { id: 'terhapus', mt: '1', d: 'data:image/png;base64,iVBORw0KGgo=' } } }; let ada = []; G.driveOk = () => true; G.daftarGambar = async () => ada; G.unggahGambar = async (b, j, k, id) => { naik.push([j, k, id || '']); ada = [{ id: 'baru', modifiedTime: '2', appProperties: { mz: 'gambar-uji', jenis: j, kunci: k } }]; return { id: 'baru', modifiedTime: '2' }; }; await syncGB(true); }""")
        cek('Gambar yang foldernya dihapus dari Drive diunggah lagi sebagai berkas baru, tidak hilang dari perangkat', q2.evaluate("naik.length === 1 && naik[0][2] === '' && S.gbr.uji['logo:rekaan'].id === 'baru'"), q2.evaluate("JSON.stringify([naik, S.gbr])")); c2.close()
        # awal bulan ikut gaji (mode coba)
        ev("(() => { S.trx = null; S.rvD = null; S.raw = rekaanMZ(); hitung(); ANTRI.L = []; ke('atur'); S.aturTab = 'awal'; render(); })()"); page.wait_for_timeout(250); raw0 = ev("JSON.stringify(S.raw)"); bl0 = ev("S.D.trx.map((t) => t.bln).join()")
        page.locator('[data-a="aturAwal"][data-v="1"]').tap(); page.wait_for_timeout(300); page.screenshot(path=str(out / 'klik-13-awal.png'))
        cek('Awal bulan ikut gaji: menyala, spreadsheet tidak berubah', ev("!!S.cfg.awalGaji && !!KV.GAJI && Object.keys(KV.GAJI).length > 0") and ev("JSON.stringify(S.raw)") == raw0 and ev("ANTRI.L.length") == 0, ev("JSON.stringify(KV.GAJI)"))
        for v in ['beranda', 'transaksi', 'anggaran', 'pinjaman']: ev(f"ke('{v}'); render()"); page.wait_for_timeout(200)
        ev("(() => { ke('atur'); S.aturTab = 'awal'; render(); })()"); page.locator('[data-a="aturAwal"][data-v=""]').tap(); page.wait_for_timeout(300)
        cek('Awal bulan dikembalikan ke tanggal 25: semua bulan seperti semula', ev("S.D.trx.map((t) => t.bln).join()") == bl0 and ev("KV.GAJI === null"))
        # pakai kategori baru
        ev("(() => { S.trx = null; S.rvD = null; S.raw = rekaanMZ(); hitung(); ANTRI.L = []; S.cfg = Object.assign({}, S.cfg, { petaKat: { ang: Object.fromEntries(KVK.pratinjau(S.D, {}).L.filter((o) => o.perlu).map((o) => [o.a.id, o.a.pos === 'Masuk' ? 'Masuk|Pribadi|Titipan · Talangan' : 'Keluar|Rumah|Belanja Bulanan'])) } }); ke('atur'); S.aturTab = 'sim'; S.kkS = 'hasil'; render(); })()"); page.wait_for_timeout(300)
        n0 = ev("[S.D.trx.length, S.D.trx.reduce((s, t) => s + t.jml, 0)].join()"); page.screenshot(path=str(out / 'klik-9-pakai.png')); page.locator('[data-a="kkTerap"]').tap(); page.wait_for_timeout(400); page.screenshot(path=str(out / 'klik-10-tanya.png'))
        # tanpa penyimpanan, cadangan tidak terbukti ada → dibatalkan, data tetap
        page.evaluate("pastikanLogin = async () => {}; G.tambahKolom = async () => {}"); page.locator('[data-a="tanyaJawab"][data-v="1"]').tap(); page.wait_for_timeout(1200)
        cek('Cadangan tidak tersimpan → kategori baru dibatalkan, data tidak berubah', not ev("KVK.siap(S.D)") and ev("ANTRI.L.length") == 0 and ev("!!S.cfg.petaKat"), ev("JSON.stringify(S.toast)"))
        page.evaluate("(() => { const M = {}; window.cadangan = window.cadAsli; SEC.taruh = async (k, v) => { M[k] = JSON.parse(JSON.stringify(v)); }; SEC.ambil = async (k) => M[k] || null; SEC.daftar = async () => Object.keys(M); })()")
        page.locator('[data-a="kkTerap"]').tap(); page.wait_for_timeout(400)
        page.locator('[data-a="tanyaJawab"][data-v="1"]').tap(); page.wait_for_timeout(1500)
        cek('Pakai kategori baru: diterapkan, jumlah & nominal transaksi tetap, cadangan ditandai', ev("KVK.siap(S.D)") and ev("[S.D.trx.length, S.D.trx.reduce((s, t) => s + t.jml, 0)].join()") == n0 and ev("!!S.cfg.cadTetap && ANTRI.L.length >= 2"), [ev("KVK.siap(S.D)"), ev("(S.toast || {}).teks || JSON.stringify(S.toast)")])
        page.screenshot(path=str(out / 'klik-11-sesudah.png'))
        for v in ['beranda', 'akun', 'transaksi', 'anggaran', 'pinjaman']: ev(f"ke('{v}'); render()"); page.wait_for_timeout(250)
        ev("cMulai(); render()"); page.wait_for_timeout(250); page.locator('.kvt-laci .pkb').first.tap(); page.wait_for_timeout(250); page.locator('[data-a="pkKat"][data-v="Belanja"]').tap(); page.wait_for_timeout(250); page.screenshot(path=str(out / 'klik-12-pilih.png'))
        page.locator('[data-a="pkPilih"]', has_text='Kafe').tap(); page.wait_for_timeout(250)
        cek('Pemilih kategori: dua langkah (Kategori → Subjek)', ev("(S.D.angBy[S.catat.angId] || {}).subj") == 'Kafe · Resto', ev("S.catat.angId"))
        ctx.close(); browser.close()
    for g in galat: print('  ', g)
    cek('tanpa galat konsol', not galat, galat[:3])
    gagal = [n for n, ok in hasil if not ok]
    print('\nklik: lulus', len(hasil) - len(gagal), 'gagal', len(gagal))
    return 1 if gagal else 0

if __name__ == '__main__':
    sys.exit(main())
