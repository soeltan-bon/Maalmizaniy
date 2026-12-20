"""uji/alat/klik.py — coba klik & ketik sungguhan di halaman uji dengan data rekaan (Playwright, tanpa jaringan).

Pakai (dari folder repo):  python3 uji/alat/klik.py [OUT_DIR]
Yang dicoba: isian + Enter (catat cepat Beranda, kalkulator nominal), pemilih kategori (ketik + Enter), Esc & klik di luar,
simpan lewat jalur tulis() (catat tunai, jadikan pindah), dan galat konsol. Hasil: daftar LULUS/GAGAL + potret di OUT_DIR.
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from potret import buka, tema, tunggu, PERANGKAT  # noqa: E402
from playwright.sync_api import sync_playwright
import os

hasil = []
def cek(nama, ok, info=''):
    hasil.append((nama, bool(ok))); print(('LULUS ' if ok else 'GAGAL ') + nama + ('' if ok else '  ' + str(info)))

def main():
    out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'potret-klik'); out.mkdir(parents=True, exist_ok=True)
    galat = []
    with sync_playwright() as p:
        exe = '/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
        browser = p.chromium.launch(executable_path=exe, args=['--allow-file-access-from-files'])
        ctx, page = buka(browser, 'laptop', galat, None)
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

        # 7. Pelengkap: pilih banyak baris (centang, Shift+klik, kepala) → satu kategori → Lengkapi
        ng = ev("(() => { const n = pelengkapRekaanMZ(); ke('pelengkap'); render(); return n; })()"); page.wait_for_timeout(300)
        nc = ev("kvcM().filter((o) => o.st === 'cocok').length")
        cek('Pelengkap rekaan: baris Gojek cocok ke baris kartu', ng >= 3 and nc == ng, [ng, nc])
        cb = page.locator('input[data-a="kvcCek"]')
        cb.nth(0).click(); cb.nth(2).click(modifiers=['Shift']); page.wait_for_timeout(200)
        cek('Centang + Shift+klik memilih satu rentang (3 baris)', ev("Object.keys(S.kvc.cek).length") == 3, ev("S.kvc.cek"))
        page.screenshot(path=str(out / 'klik-7-pelengkap-massal.png'))
        page.locator('.kvc-massal [data-a="pkBuka"]').click(); page.wait_for_timeout(150)
        page.click('[data-i="pkCari"]'); page.keyboard.type('belanja harian'); page.wait_for_timeout(450); page.keyboard.press('Enter'); page.wait_for_timeout(300)
        cek('Kategori massal diterapkan ke 3 baris terpilih, pilihan dikosongkan', ev("Object.values(S.kvc.pil).filter((a) => a === 'A02').length") == 3 and ev("!Object.keys(S.kvc.cek).length"), ev("S.kvc.pil"))
        page.locator('input[data-a="kvcCekSemua"]').click(); page.wait_for_timeout(150)
        cek('Centang kepala memilih semua yang tampil', ev("Object.keys(S.kvc.cek).length") == nc)
        page.click('.kvc-massal [data-a="kvcMAksi"][data-v="lewati"]'); page.wait_for_timeout(150)
        cek('Lewati massal', ev("Object.values(S.kvc.aksi).filter((a) => a === 'lewati').length") == nc)
        page.click('.kvc-massal [data-a="kvcMAksi"][data-v=""]'); page.click('.kvc-massal [data-a="kvcCekBatal"]'); page.wait_for_timeout(150)
        cek('Lengkapi massal mengembalikan, Batal pilih mengosongkan', not ev("Object.keys(S.kvc.aksi).length") and not ev("Object.keys(S.kvc.cek).length"))
        page.screenshot(path=str(out / 'klik-7b-pelengkap-sesudah.png'))

        # 8. Transaksi: Kelompok (akun) + centang per kelompok + ubah massal "Pindah ke akun"
        ev("ke('transaksi'); tF().jenis = 'Semua'; render();"); page.wait_for_timeout(200)
        page.select_option('select[data-i="tGrup"]', 'akun'); page.wait_for_timeout(300)
        nk = page.locator('tr.kvt-mg').count()
        cek('Kelompok per akun: kepala kelompok tampil', nk >= 3 and ev("S.tGrup") == 'akun', nk)
        page.screenshot(path=str(out / 'klik-8-kelompok-akun.png'))
        page.locator('tr.kvt-mg [data-a="tPilihGrup"]').first.click(); page.wait_for_timeout(250)
        cek('Centang kepala kelompok memilih semua transaksi kelompok itu', ev("tSel().size") > 1 and page.locator('.kvt-massal').count() == 1, ev("tSel().size"))
        ev("A.tBatalPilih(); render();")
        for g in ['merch', 'kat', 'subj', 'orang', '']:
            page.select_option('select[data-i="tGrup"]', g); page.wait_for_timeout(150)
        cek('Semua pilihan kelompok bisa dipakai tanpa galat', not galat, galat[-1:] if galat else '')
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
        ev("ke('beranda'); render();"); page.wait_for_timeout(200)
        cek('Beranda: catat cepat di bilah atas', page.locator('.kv-filter [data-i="hCepat"]').count() == 1)
        page.click('[data-i="hCepat"]'); page.keyboard.type('kopi 28rb tunai'); page.wait_for_timeout(400)
        page.screenshot(path=str(out / 'klik-9d-beranda.png'))
        cek('Beranda: pratinjau muncul di bawah bilah', page.locator('.kvh-prbar').count() == 1)
        ev("hG().q = ''; render();")

        # 6. Esc tidak bentrok: buka laci transaksi lalu Esc
        ev("(() => { const t = S.D.trx[0]; tMulai(t.id); render(); })()"); page.wait_for_timeout(200)
        page.keyboard.press('Escape'); page.wait_for_timeout(300)
        cek('Esc menutup laci transaksi', ev("!S.tU"))
        page.screenshot(path=str(out / 'klik-6-akhir.png'))
        ctx.close(); browser.close()
    for g in galat: print('  ', g)
    cek('tanpa galat konsol', not galat, galat[:3])
    gagal = [n for n, ok in hasil if not ok]
    print('\nklik: lulus', len(hasil) - len(gagal), 'gagal', len(gagal))
    return 1 if gagal else 0

if __name__ == '__main__':
    sys.exit(main())
