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

        # 10. Tahap B · Pelengkap "Perlu perhatian": dibayar bersamaan, Cari di koran (multi), Catat manual, Abaikan
        ev("(() => { pelengkapRekaanBMZ(); ke('pelengkap'); render(); })()"); page.wait_for_timeout(300)
        cek('B1 dibayar bersamaan: 2 pesanan Gojek = 1 baris kartu (otomatis)', ev("kvcM().filter((o) => o.gabung && o.st === 'cocok').length") == 2 and page.locator('.kvc-gab').count() == 2)
        cek('B1 tiga pesanan perlu perhatian dengan tombol aksi', ev("kvcM().filter((o) => o.st === 'tak').length") == 3 and page.locator('[data-a="kvcCari"]').count() == 3)
        gid = ev("kvcM().find((o) => o.st === 'tak' && o.r.sen === rekB.gab).r.id")
        page.click('[data-a="kvcCari"][data-k="%s"]' % gid); page.wait_for_timeout(250)
        cek('B1 Cari: laci terbuka, Pakai mati sebelum memilih', ev("!!S.kvc.cari") and page.locator('[data-a="kvcCariPakai"][disabled]').count() == 1)
        nT = page.locator('input[data-i="kvcCariK"]').count()
        page.click('[data-a="kvcCariSemua"][data-v="1"]'); page.wait_for_timeout(200)
        cek('B1 Cari: bawaan hanya yang terkait, "Semua ±7 hari" menambah baris lain', page.locator('input[data-i="kvcCariK"]').count() > nT, [nT, page.locator('input[data-i="kvcCariK"]').count()])
        page.click('[data-a="kvcCariUrut"][data-v="tgl"]'); page.wait_for_timeout(200)
        tg = ev("[...document.querySelectorAll('.kvc-ctb input[data-i=kvcCariK]')].map((i) => S.D.konvBy[i.dataset.n].tgl)")
        cek('B1 Cari: klik judul Tgl mengurutkan tanggal', tg == sorted(tg), tg[:6])
        page.click('[data-a="kvcCariUrut"][data-v="jml"]'); page.wait_for_timeout(200)
        jm = ev("[...document.querySelectorAll('.kvc-ctb input[data-i=kvcCariK]')].map((i) => S.D.konvBy[i.dataset.n].debet)")
        cek('B1 Cari: klik judul Jumlah mengurutkan nominal', jm == sorted(jm), jm[:6])
        page.click('[data-a="kvcCariSemua"][data-v=""]'); page.wait_for_timeout(150)
        page.click('input[data-i="kvcCariK"][data-n="%s"]' % ev("rekB.k1")); page.wait_for_timeout(150)
        page.click('input[data-i="kvcCariK"][data-n="%s"]' % ev("rekB.k2")); page.wait_for_timeout(250)
        cek('B1 Cari: dua baris koran = pas, Pakai aktif', page.locator('[data-a="kvcCariPakai"]:not([disabled])').count() == 1 and 'pas' in page.locator('.kvc-csum').inner_text())
        page.locator('.kvc-cbar input[data-i="kvcCariTeks"]').click(); page.keyboard.type('warung'); page.wait_for_timeout(450)
        cek('B1 Cari: ketik menyaring baris koran, pilihan tetap', page.locator('input[data-i="kvcCariK"]').count() >= 1 and ev("Object.keys(S.kvc.cari.K).length") == 2 and ev("S.kvc.cari.teks") == 'warung')
        page.screenshot(path=str(out / 'klik-10-cari.png'))
        page.click('[data-a="kvcCariPakai"]'); page.wait_for_timeout(300)
        cek('B1 Pakai: pesanan cocok dengan 2 baris koran', ev("(id) => { const o = kvcM().find((x) => x.r.id === id); return o.st === 'cocok' && o.ks.length === 2; }", gid) and not ev("S.kvc.cari"))
        ev("(async () => { await unggah([]); })()"); page.wait_for_timeout(300)
        cek('B1 tambah file dari Pelengkap kembali ke tab Pelengkap', ev("S.view") == 'pelengkap', ev("S.view"))
        cek('B1 angka tab Pelengkap ikut menghitung yang perlu perhatian', ev("kvcPerlu() >= kvcPerhatian() && kvcPerhatian() > 0") and page.locator('.kvm-tab [data-v="pelengkap"] .kvm-d').count() == 1)
        cid = ev("kvcM().find((o) => o.st === 'tak' && o.r.sen === 5500000).r.id")
        page.click('[data-a="kvcCatat"][data-k="%s"]' % cid); page.wait_for_timeout(250)
        cek('B1 Catat manual: laci Catat terisi jumlah & keterangan pesanan', ev("!!S.catat && S.catat.jml === 5500000 && /Sate Rekaan/.test(S.catat.ket)"))
        ev("S.catat.akun = 'Tunai'; if (!S.catat.angId) S.catat.angId = 'A03'; render();"); page.wait_for_timeout(150)
        page.click('[data-a="cSimpan"]:not([data-v])')
        try: tunggu(page, "!S.catat && !sesudahSimpan.p")
        except Exception: print('   (menunggu habis)', ev("[!!S.catat, S.tanya && S.tanya.judul]"))
        if ev("!!S.tanya"): page.click('[data-a="tanyaJawab"][data-v="1"]'); tunggu(page, "!S.catat && !sesudahSimpan.p")
        cek('B1 sesudah disimpan: pesanan berstatus Dicatat manual', ev("(id) => kvcM().find((x) => x.r.id === id).st === 'catat'", cid))
        aid = ev("kvcM().find((o) => o.st === 'tak').r.id")
        page.click('[data-a="kvcAbai"][data-k="%s"][data-v="1"]' % aid); page.wait_for_timeout(250)
        cek('B1 Abaikan: diingat, tidak lagi perlu perhatian', ev("(id) => kvcStatus(kvcM().find((x) => x.r.id === id)) === 'abai'", aid) and ev("kvcPerlu()") == ev("kvcM().filter((o) => kvcStatus(o) === 'cocok').length"))
        page.click('[data-a="kvcSaring"][data-v="lain"]'); page.wait_for_timeout(200)
        page.click('[data-a="kvcAbai"][data-k="%s"][data-v=""]' % aid); page.wait_for_timeout(200)
        cek('B1 Batal abaikan', ev("(id) => kvcStatus(kvcM().find((x) => x.r.id === id)) === 'tak'", aid))
        ev("S.kvc.saring = ''; render();"); page.wait_for_timeout(150)
        page.screenshot(path=str(out / 'klik-10b-pelengkap.png'))
        n0 = ev("S.D.trx.length")
        page.click('[data-a="kvcSimpan"]'); page.wait_for_timeout(400)
        cek('B1 Lengkapi: konfirmasi muncul', ev("!!S.tanya"), ev("S.toast && S.toast.t"))
        if ev("!!S.tanya"): page.click('[data-a="tanyaJawab"][data-v="1"]')
        try: tunggu(page, "!S.tanya && !sesudahSimpan.p")
        except Exception: pass
        cek('B1 sesudah Lengkapi: pesanan bersamaan & dua baris koran sudah lengkap', ev("kvcM().filter((o) => kvcStatus(o) === 'cocok').length") == 0 and ev("kvcM().filter((o) => kvcStatus(o) === 'lengkap').length") >= 4, ev("kvcM().map((o) => kvcStatus(o))"))

        # 11. Tahap B · Dari Excel: satu menu → unduh .xlsx → isi (openpyxl) → impor (pratinjau bertab) → unggah ulang = dilewati
        sjs = os.environ.get('MZ_SHEETJS', '/tmp/sjs/package/dist/xlsx.full.min.js')
        ev("S.kvc = null; ke('pelengkap'); render();"); page.wait_for_timeout(200)
        cek('B3 Pelengkap kosong: kartu Dari Excel lama hilang, ada satu tombol menu', page.locator('.kvx-kartu').count() == 0 and page.locator('[data-a="xMenu"]').count() == 1)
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
            cek('B2 unduhan: 5 lembar, Daftar tersembunyi, Id tersembunyi, pilihan bertingkat', wb.sheetnames == ['Petunjuk', 'Catatan manual', 'Talangan', 'Rincian koran', 'Daftar'] and wb['Daftar'].sheet_state == 'hidden' and ws.column_dimensions['A'].hidden and any('OFFSET' in (d.formula1 or '') for d in ws.data_validations.dataValidation))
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
        page.locator('[data-a="aturTab"][data-v="sim"]').evaluate("e => e.click()"); page.wait_for_timeout(300); n0 = ev("JSON.stringify(S.raw)"); page.locator('[data-a="pkSaring"][data-v="semua"]').tap(); page.wait_for_timeout(200)
        sel = page.locator('.kvk-k select:has(option[value="*"])').first; aid = sel.get_attribute('data-n'); sel.select_option('*'); page.wait_for_timeout(300)
        cek('Kategori baru: bagi per merchant membuka daftar merchant', ev("(S.cfg.petaKat.ang || {})[%r]" % aid) == '*' and page.locator('.kvk-m select').count() > 0)
        page.locator('[data-a="pkSaring"][data-v="hasil"]').tap(); page.wait_for_timeout(200); page.locator('.kvk-h').first.tap(); page.wait_for_timeout(200)
        cek('Kategori baru: hasil 47 subjek, data tidak berubah', page.locator('.kvk-h').count() == 47 and ev("JSON.stringify(S.raw)") == n0, page.locator('.kvk-h').count())
        w = ev("[document.documentElement.scrollWidth, innerWidth]"); cek('Kategori baru: tidak melebar di HP', w[0] <= w[1], w)
        kv = ev("(() => { const k = dobelRekaan(); ke('transaksi'); render(); return k; })()"); page.wait_for_timeout(300); ev("A.notifBuka(); render()"); page.wait_for_timeout(200)
        cek('Lonceng: tidak ada lagi "terhitung dua kali"', 'dua kali' not in page.locator('.kv3-notif').inner_text() and 'mungkin sama' not in page.locator('.kv3-notif').inner_text()); ev("S.notif = false; render()")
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
        e4("pelengkapRekaanBMZ(); rvDariPelengkap(); render()"); q4.wait_for_timeout(400); q4.screenshot(path=str(out / 'klik-pl-1.png'))
        cek('Pelengkap: langsung terbuka di Kategorikan, rincian di barisnya', e4("S.view") == 'review' and e4("rvPelN(S.trx) + S.trx.L.filter((x) => rvPelL(S.trx, x).some((o) => rvPelSt(o) === 'pilih')).length") >= 2, e4("S.trx && S.trx.L.map((x) => rvStatus(S.trx, x))"))
        cek('Pelengkap: 2 pesanan dibayar sekali tampil di satu baris', q4.locator('.kvq-o').count() == 2, q4.locator('.kvq-o').count())
        cek('Pelengkap: pesanan tanpa koran ada di bawah daftar', q4.locator('.kvq-t [data-a="kvcCari"]').count() == 3, q4.locator('.kvq-t [data-a="kvcCari"]').count())
        for i, w in ((0, 'makan di luar'), (1, 'belanja harian')):
            q4.locator('.kvq-o .pkb').nth(i).click(); q4.wait_for_timeout(150); q4.click('[data-i="pkCari"]'); q4.keyboard.type(w); q4.wait_for_timeout(400); q4.keyboard.press('Enter'); q4.wait_for_timeout(250)
        q4.locator('[data-a="kvcAbai"][data-v="1"]').last.click(); q4.wait_for_timeout(300); cek('Pelengkap: Abaikan langsung dari daftar', q4.locator('.kvq-t [data-a="kvcCari"]').count() == 2)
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
