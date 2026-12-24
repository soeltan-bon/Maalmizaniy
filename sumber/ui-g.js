/* ===== Maalmizaniy · UJI gambar — logo merchant/akun & foto objek =====
   Gambar v8.6 (folder Drive "Maalmizaniy · Gambar", mz='gambar') hanya DIBACA: langsung tampil di uji, tidak pernah diubah/dihapus dari sini.
   Gambar yang dipasang di sini masuk folder yang sama dengan tanda sendiri (mz='gambar-uji'), menang atas gambar v8.6, dan tidak terlihat oleh v8.6.
   S.gbr = { app: {kunci: {id, mt, d}}, uji: {kunci: {id, mt, d, tunda, hapus}} }, kunci = 'logo:<nama dinormalkan>' | 'foto:<objek>'; disimpan terenkripsi di perangkat. */
const GB = { jalan: false, t: 0 };
const kGbr = (j, nama) => j + ':' + (j === 'logo' ? kunciLogo(nama) : String(nama || '').trim()).slice(0, 100);
const petaGB = () => (S.gbr = S.gbr && S.gbr.app ? S.gbr : { app: {}, uji: {} });
function gbr(j, nama) { if (!nama || !S.gbr) return ''; const P = petaGB(), k = kGbr(j, nama), u = P.uji[k], a = P.app[k]; return (u && !u.hapus && u.d) || (a && a.d) || (j === 'logo' && (P.uji['logo:akun ' + kunciLogo(nama)] || {}).d) || ''; }   // baris terakhir: logo merchant yang dipasang di build gambar-20261217c
const ikLogo = (t, px) => { const f = t && !t.pindah && t.merch && gbr('logo', t.merch); return f ? '<img class="kvi-logo" src="' + f + '" alt="" title="' + esc(t.merch) + '" style="width:' + px + 'px;height:' + px + 'px">' : ''; };
const fotoO = (nama, px) => { const f = nama && gbr('foto', nama); return f ? '<img class="kvi-foto" src="' + f + '" alt="' + esc(nama) + '" title="' + esc(nama) + '" style="width:' + px + 'px;height:' + px + 'px">' : ''; };
/* foto untuk satu transaksi (pecahan: tiap objek sekali, paling banyak 3) */
const fotoT = (o, px) => (o.t.pindah ? '' : [...new Set((o.parts || [o.t]).map((x) => KVT.katDi(S.D, x).obj).filter(Boolean))].map((n) => fotoO(n, px)).filter(Boolean).slice(0, 3).join(''));
/* logo akun yang dulu hanya di perangkat ini → ikut peta gambar, terunggah ke Drive, tampil di HP */
async function pindahLogoLama() { const L = S.logo || {}, K = Object.keys(L); if (!K.length) return; const P = petaGB(); K.forEach((k) => { const key = kGbr('logo', k);   // kunci lama di perangkat sudah berawalan "akun "
    if (!P.uji[key]) P.uji[key] = { d: L[k], tunda: 1 }; }); try { await SEC.taruh('gbr', P); await SEC.taruh('logo', {}); S.logo = {}; } catch (e) {} }
const simpanGB = () => SEC.taruh('gbr', petaGB()).catch(() => {});
const blobDari = (d) => { const i = d.indexOf(','), s = atob(d.slice(i + 1)), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k); return new Blob([a], { type: /:(.*?);/.exec(d.slice(0, i))[1] }); };
const urlDari = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('gambar tidak terbaca')); r.readAsDataURL(b); });
async function kirimGB(k) {
  const P = petaGB(), m = P.uji[k]; if (!m || !m.tunda) return;
  if (m.hapus) { if (m.id) await G.buangBukti(m.id).catch((e) => { if (e.message !== 'TIDAK_ADA') throw e; }); if (P.uji[k] === m) delete P.uji[k]; return; }
  const i = k.indexOf(':'), r = await G.unggahGambar(blobDari(m.d), k.slice(0, i), k.slice(i + 1), m.id); if (P.uji[k] === m) P.uji[k] = { id: r.id, mt: r.modifiedTime, d: m.d }; else if (P.uji[k] && !P.uji[k].id) P.uji[k].id = r.id;   // diganti lagi saat mengunggah → tetap tertunda
}
async function syncGB(paksa) {
  if (!S.cfg || GB.jalan || !G.driveOk() || (!paksa && Date.now() - GB.t < 5 * 60000)) return;
  GB.jalan = true; GB.err = ''; const P = petaGB(); let n = 0, gagal = 0;
  try {
    // 24 Des: folder gambar lama "· UJI" dihapus dari Drive → gambar yang masih ada di perangkat ini diunggah lagi ke "Maalmizaniy · Gambar" (sekali saja)
    let L = await G.daftarGambar(); const lama = Object.keys(P.uji).filter((k) => P.uji[k].id && !P.uji[k].tunda && P.uji[k].d); let sudah = '1'; try { sudah = localStorage.getItem('mzu.gbrPindah') || ''; } catch (e) {}
    if (!sudah && lama.length && !L.some((f) => (f.appProperties || {}).mz === 'gambar-uji')) { lama.forEach((k) => { P.uji[k] = { d: P.uji[k].d, tunda: 1 }; }); await simpanGB(); }
    try { localStorage.setItem('mzu.gbrPindah', '1'); } catch (e) {}
    const kirim = Object.keys(P.uji).filter((k) => P.uji[k].tunda); for (const k of kirim) await kirimGB(k); if (kirim.length) L = await G.daftarGambar();
    const baru = { app: {}, uji: {} };
    L.forEach((f) => { const p = f.appProperties || {}; if (!p.kunci) return; const s = p.mz === 'gambar-uji' ? 'uji' : 'app', k = (p.jenis === 'logo' ? 'logo' : 'foto') + ':' + p.kunci; if (!baru[s][k] || f.modifiedTime > baru[s][k].modifiedTime) baru[s][k] = f; });
    ['app', 'uji'].forEach((s) => Object.keys(P[s]).forEach((k) => { if (!baru[s][k] && !P[s][k].tunda) { delete P[s][k]; n++; } }));   // dihapus dari perangkat lain
    const Q = []; ['app', 'uji'].forEach((s) => Object.keys(baru[s]).forEach((k) => { const f = baru[s][k], m = P[s][k]; if (!m || (!m.tunda && (m.id !== f.id || m.mt !== f.modifiedTime))) Q.push([s, k, f]); }));
    const ambil = async () => { while (Q.length && S.gbr === P) { const [s, k, f] = Q.shift(); try { const d = await urlDari(await G.unduhBukti(f.id)); if (!(P[s][k] && P[s][k].tunda)) { P[s][k] = { id: f.id, mt: f.modifiedTime, d }; n++; } } catch (e) { if (e.message === 'SESI_HABIS') throw e; gagal++; } } };
    await Promise.all([1, 2, 3, 4, 5].map(ambil));
    if (S.gbr !== P) return;   // terkunci di tengah jalan
    GB.t = gagal ? 0 : Date.now(); await simpanGB(); if (n) gambarNanti(); if (paksa) pesan(gagal ? gagal + ' gambar belum terambil, dicoba lagi saat sinkron.' : Object.keys(P.app).length + Object.keys(P.uji).length + ' logo & foto dimuat.', !!gagal);
  } catch (e) { GB.err = e.message; if (S.gbr === P) { await simpanGB(); if (n) gambarNanti(); } if (paksa) pesan(e.message === 'SESI_HABIS' ? 'Sesi Google habis, klik Sinkron dulu.' : 'Logo & foto belum dimuat: ' + e.message, true); }
  finally { GB.jalan = false; }
}
/* foto orang: potong persegi di tengah, 192 px */
const kecilkanFoto = (file) => new Promise((res, rej) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { URL.revokeObjectURL(u); const m = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 192, 192); res(c.toDataURL('image/jpeg', 0.85)); }; img.onerror = () => { URL.revokeObjectURL(u); rej(new Error('bukan gambar')); }; img.src = u; });
async function taruhGB(j, nama, d) {
  const P = petaGB(), k = kGbr(j, nama), m = P.uji[k], lab = j === 'logo' ? 'Logo ' : 'Foto ';
  if (d) P.uji[k] = { id: m && m.id, d, tunda: 1 }; else if (m && m.id) P.uji[k] = { id: m.id, tunda: 1, hapus: 1 }; else delete P.uji[k];
  await simpanGB(); render(); const drive = G.driveOk();
  try { if (drive) { await kirimGB(k); await simpanGB(); } pesan(lab + nama + (d ? ' dipasang' : ' dihapus') + (drive ? '.' : ' di perangkat ini. Masuk Google Drive setelah izinnya diberikan.')); }
  catch (e) { pesan(lab + nama + ' tersimpan di perangkat; Google Drive menyusul saat sinkron.', true); }
}
/* tombol gambar di kepala laci: klik = pasang/ganti/hapus */
const tblLogo = (nama, ikon, px) => { const f = gbr('logo', nama); return '<button type="button" class="kv4-logo kvi-b" data-a="gbPilih" data-j="logo" data-v="' + esc(nama) + '" title="' + (f ? 'Ganti logo ' : 'Pasang logo ') + esc(nama) + '" aria-label="Logo ' + esc(nama) + '">' + (f ? '<img class="kvi-logo" src="' + f + '" alt="" style="width:' + px + 'px;height:' + px + 'px">' : ikon) + '<span class="kv4-lg">' + (f ? 'Ganti' : '+ Logo') + '</span></button>'; };
const tblFoto = (nama, px) => '<button type="button" class="kv4-logo kvi-b kvi-bf" data-a="gbPilih" data-j="foto" data-v="' + esc(nama) + '" title="' + (gbr('foto', nama) ? 'Ganti foto ' : 'Pasang foto ') + esc(nama) + '" aria-label="Foto ' + esc(nama) + '">' + (fotoO(nama, px) || '<span class="kvi-foto kvi-kosong" style="width:' + px + 'px;height:' + px + 'px">+</span>') + '</button>';
/* baris status di kaki lonceng: berapa gambar yang dimuat + tombol muat ulang (supaya masalah di HP terlihat) */
const statusGB = () => { const P = petaGB(), n = new Set(Object.keys(P.app).concat(Object.keys(P.uji).filter((k) => !P.uji[k].hapus))).size, ok = G.driveOk(), tn = Object.values(P.uji).filter((m) => m.tunda).length;
  return '<div class="kvi-stat"><span><b>Logo & foto</b><small>' + (GB.jalan ? 'sedang dimuat…' : n + ' di perangkat ini' + (tn ? ' · ' + tn + ' belum terunggah' : '') + (GB.err ? ' · gagal: ' + esc(GB.err === 'SESI_HABIS' ? 'sesi Google habis' : GB.err) : ok ? '' : ' · perlu izin Google Drive')) + '</small></span><button class="btn" data-a="gbMuat"' + (GB.jalan ? ' disabled' : '') + '>' + (ok ? '↻ Muat ulang' : 'Izinkan & muat') + '</button></div><div class="sm t-faint" style="text-align:center;padding:10px">versi ' + esc(BUILD.replace('MZUJI:', '')) + '</div>'; };
/* tawaran sekali: gambar v8.6 butuh izin Drive di perangkat ini */
const izinGB = () => { let tutup = false; try { tutup = localStorage.getItem('mzu.gbrTutup') === '1'; } catch (e) {} return tutup || S.perluMasuk || G.driveOk() || !G.aktif() || Object.keys(petaGB().app).length ? '' : '<div class="kv2-info kvi-izin"><span>Logo merchant dan foto dari v8.6 bisa tampil di sini setelah Google Drive diizinkan.</span><button class="btn pri" data-a="gbIzin">Izinkan</button><button class="ib" data-a="gbTutup" aria-label="Tutup">✕</button></div>'; };
Object.assign(A, {
  async gbIzin() { await A.bkIzin(); if (G.driveOk()) await syncGB(true); },
  async gbMuat() { if (!G.driveOk()) return A.gbIzin(); return syncGB(true); },
  gbTutup() { try { localStorage.setItem('mzu.gbrTutup', '1'); } catch (e) {} },
  async gbPilih(el) {
    const j = el.dataset.j, nama = el.dataset.v, u = petaGB().uji[kGbr(j, nama)], lab = (j === 'logo' ? 'Logo ' : 'Foto ') + nama;
    if (u && !u.hapus) { const r = await tanya(lab, 'Gambar ini dipasang dari UJI.', 'Pilih gambar lain', false, 'Hapus'); if (!r) return; if (r === 2) return taruhGB(j, nama, ''); }
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.style.display = 'none';
    f.addEventListener('change', async () => { const file = f.files && f.files[0]; f.remove(); if (!file) return; try { await taruhGB(j, nama, await (j === 'logo' ? kecilkanLogo(file) : kecilkanFoto(file))); } catch (e) { pesan('Gambar tidak bisa dibaca: ' + e.message, true); } });
    document.body.appendChild(f); f.click();
  }
});
/* ---------- kotak ringkas (intip): daftar transaksi di balik sebuah angka, tanpa meninggalkan halaman ----------
   o.f = saringan bila dibuka di Transaksi · o.ym = bulannya ('' = semua) · o.ubah = { a, v, k, lab } tombol ubah */
function bukaIntip(el, judul, sub, L, o, atas) { const r = el.getBoundingClientRect(); S.intip = Object.assign({ judul, sub, ids: L.map((t) => t.id), x: el.tagName === 'TR' ? r.left + r.width * 0.4 : r.left, y: r.bottom, y0: r.top, atas: !!atas }, o || {}); }
function vIntip() {
  const I = S.intip, hp = diHP2(), s = new Set(I.ids), L = S.D.trx.filter((t) => s.has(t.id)).sort((a, b) => b.tgl.localeCompare(a.tgl) || b.jml - a.jml), M = L.filter((t) => t.pos === 'Masuk').reduce((x, t) => x + t.bersih, 0), K = L.filter((t) => t.pos === 'Keluar').reduce((x, t) => x + t.bersih, 0), w = Math.min(460, innerWidth - 24), hh = Math.min(460, innerHeight - 40), bawah = innerHeight - I.y - 12 >= Math.min(hh, 150 + L.length * 52);
  const pos = hp ? '' : ' style="width:' + w + 'px;max-height:' + hh + 'px;left:' + Math.max(12, Math.min(I.x, innerWidth - w - 12)) + 'px;' + (bawah ? 'top:' + (I.y + 8) + 'px' : I.y0 - 8 >= hh ? 'bottom:' + (innerHeight - I.y0 + 8) + 'px' : 'top:' + Math.max(20, innerHeight - hh - 20) + 'px') + '"';
  return '<div class="kvi-intbg" data-a="intipX"></div><div class="kvi-int" role="dialog" aria-label="' + esc(I.judul) + '"' + pos + '><div class="kvi-inth"><div><b class="ell">' + esc(I.judul) + '</b><small>' + esc([I.sub, L.length + ' transaksi'].filter(Boolean).join(' · ')) + '</small></div><b class="num ' + (M > K ? 'kv4-plus' : '') + '">' + rp(Math.abs(M - K)) + '</b><button class="ib" data-a="intipX" aria-label="Tutup">✕</button></div><div class="kvi-intl">' +
    (L.slice(0, 60).map((t) => { const k = KVT.katDi(S.D, t), j = t.merch || KV.rapi(t.cb) || KVT.polos(t.ket) || k.subj; return '<button data-a="intipBuka" data-v="' + esc(t.id) + '"><span class="kvi-intt">' + tglPendek(t.tgl) + '</span><span class="kvt-jt"><b class="ell">' + esc(j) + '</b><small class="ell">' + esc([k.subj !== j ? k.subj + (k.obj ? ' · ' + k.obj : '') : '', t.akun].filter(Boolean).join(' · ')) + '</small></span><b class="num ' + (t.pos === 'Masuk' ? 'kv4-plus' : '') + '">' + (t.pos === 'Masuk' ? '+' : '') + rp(t.bersih) + '</b></button>'; }).join('') || '<div class="empty">Belum ada transaksi.</div>') + (L.length > 60 ? '<div class="sm t-muted" style="padding:10px 16px">+ ' + (L.length - 60) + ' lagi — buka di Transaksi.</div>' : '') + '</div>' +
    '<div class="kvi-intf">' + (I.ubah ? '<button class="btn" data-a="intipUbah">✎ ' + esc(I.ubah.lab) + '</button>' : '') + (L.length ? '<button class="btn" data-a="intipKe" style="margin-left:auto">Buka di Transaksi ›</button>' : '') + '</div></div>';
}
Object.assign(A, {
  intipX() { S.intip = null; },
  async intipBuka(el) { if (S.tU && !await tTinggalkan()) return; S.intip.atas = false; S.tU = null; const ids = S.intip.ids, r = A.tBuka(el); if (r && r.then) await r; S.tNav = S.D.trx.filter((t) => ids.includes(t.id)).sort((a, b) => b.tgl.localeCompare(a.tgl) || b.jml - a.jml).map((t) => t.id); },
  async intipKe() { if (S.tU && !await tTinggalkan()) return; const I = S.intip, go = () => { S.intip = null; if (I.ym) { S.thn = I.ym.slice(0, 4); S.bln = I.ym.slice(4); S.perPilih = true; } else if (I.ym === '') S.bln = ''; keTrx(I.f || { ids: I.ids }); }; return S.agL ? aPindah(go) : go(); },
  async intipUbah() { const u = S.intip.ubah; S.intip = null; return A[u.a]({ dataset: { v: u.v, k: u.k || '' } }); }
});
