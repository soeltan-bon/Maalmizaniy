/* ===== Maalmizaniy · UJI penulis Excel (.xlsx) tanpa pustaka (Tahap B) =====
   Murni (tanpa DOM/jaringan, bisa diuji di Node): XLS.buku(spek) → Uint8Array berisi file .xlsx (zip tanpa kompresi, Office Open XML).
   Dipakai template "Dari Excel": daftar pilihan (juga bertingkat lewat OFFSET/MATCH ke lembar Daftar), validasi tanggal & jumlah,
   kolom tersembunyi (Id), baris judul dibekukan, lembar tersembunyi. Membaca .xlsx tetap memakai SheetJS (muatXlsx, sama dengan v8.6).
   spek = { lembar: [{ nama, sembunyi?, kolom: [{ judul, lebar?, jenis?: 'teks'|'tgl'|'uang'|'catatan', sembunyi?, pilihan?: rumus, catatan? }],
                       baris: [[nilai…]], kosong?: n (baris isian kosong yang ikut divalidasi), beku?: true, judul?: false }] }
   nilai: angka · teks · { tgl: 'yyyy-mm-dd' } · null. Kolom 'tgl' menerima 'yyyy-mm-dd' juga. */
const XLS = {};
XLS.huruf = (i) => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
XLS.esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
/* tanggal → nomor seri Excel (1900, tanpa jam) */
XLS.seri = (t) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || ''); return m ? Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 864e5) : null; };
/* gaya: 0 biasa · 1 judul · 2 tanggal · 3 uang · 4 teks panjang (petunjuk) · 5 judul petunjuk */
XLS.GAYA = { teks: 0, judul: 1, tgl: 2, uang: 3, catatan: 4, besar: 5 };
XLS.styles = () => '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
  '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts>' +
  '<fonts count="3"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="14"/><color rgb="FF2A3190"/><name val="Calibri"/><family val="2"/></font></fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2A3190"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
  '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf>' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
XLS.sel = (ref, v, gaya) => {
  if (v == null || v === '') return gaya ? '<c r="' + ref + '" s="' + gaya + '"/>' : '';
  if (typeof v === 'object' && v.tgl) { const n = XLS.seri(v.tgl); return n == null ? '' : '<c r="' + ref + '" s="' + XLS.GAYA.tgl + '"><v>' + n + '</v></c>'; }
  if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (gaya ? ' s="' + gaya + '"' : '') + '><v>' + v + '</v></c>';
  return '<c r="' + ref + '"' + (gaya ? ' s="' + gaya + '"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + XLS.esc(v) + '</t></is></c>';
};
XLS.lembar = function (L) {
  const K = L.kolom, B = L.baris || [], judul = L.judul !== false, n0 = judul ? 1 : 0, nIsi = Math.max(B.length, 0) + (L.kosong || 0), akhir = n0 + Math.max(nIsi, 1);
  const cols = '<cols>' + K.map((k, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (k.lebar || 14) + '" customWidth="1"' + (k.sembunyi ? ' hidden="1"' : '') + (k.jenis && k.jenis !== 'teks' && XLS.GAYA[k.jenis] ? ' style="' + XLS.GAYA[k.jenis] + '"' : '') + '/>').join('') + '</cols>';
  const rows = []; if (judul) rows.push('<row r="1">' + K.map((k, i) => XLS.sel(XLS.huruf(i) + '1', k.judul, XLS.GAYA.judul)).join('') + '</row>');
  B.forEach((r, j) => { const n = n0 + j + 1; rows.push('<row r="' + n + '">' + K.map((k, i) => { let v = r[i]; if (k.jenis === 'tgl' && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) v = { tgl: v }; return XLS.sel(XLS.huruf(i) + n, v, typeof v === 'object' && v ? 0 : XLS.GAYA[k.jenis] || 0); }).join('') + '</row>'); });
  const beku = L.beku !== false && judul ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="' + XLS.huruf(K.findIndex((k) => !k.sembunyi) < 0 ? 0 : K.findIndex((k) => !k.sembunyi)) + '2" sqref="' + XLS.huruf(Math.max(0, K.findIndex((k) => !k.sembunyi))) + '2"/></sheetView></sheetViews>' : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
  // validasi: daftar (rumus), tanggal, jumlah > 0 — berlaku sampai baris isian kosong terakhir
  const V = []; K.forEach((k, i) => { const ref = XLS.huruf(i) + (n0 + 1) + ':' + XLS.huruf(i) + akhir, pesan = (t, e) => ' showErrorMessage="1" errorTitle="' + XLS.esc(t) + '" error="' + XLS.esc(e) + '"' + (k.catatan ? ' showInputMessage="1" promptTitle="' + XLS.esc(k.judul) + '" prompt="' + XLS.esc(k.catatan.slice(0, 250)) + '"' : '');
    if (k.pilihan) V.push('<dataValidation type="list" errorStyle="warning" allowBlank="1"' + pesan(k.judul, 'Pilih dari daftar. Nilai lain tetap boleh, tetapi dicek saat diimpor.') + ' sqref="' + ref + '"><formula1>' + XLS.esc(k.pilihan) + '</formula1></dataValidation>');
    else if (k.jenis === 'tgl') V.push('<dataValidation type="date" operator="between" allowBlank="1"' + pesan('Tanggal', 'Isi tanggal, mis. 05/12/2026.') + ' sqref="' + ref + '"><formula1>36526</formula1><formula2>73051</formula2></dataValidation>');
    else if (k.jenis === 'uang') V.push('<dataValidation type="decimal" operator="greaterThan" allowBlank="1"' + pesan('Jumlah', 'Isi angka lebih dari 0, tanpa titik/Rp (format ribuan otomatis).') + ' sqref="' + ref + '"><formula1>0</formula1></dataValidation>');
    else if (k.catatan) V.push('<dataValidation allowBlank="1" showInputMessage="1" promptTitle="' + XLS.esc(k.judul) + '" prompt="' + XLS.esc(k.catatan.slice(0, 250)) + '" sqref="' + ref + '"/>'); });
  const dv = V.length ? '<dataValidations count="' + V.length + '">' + V.join('') + '</dataValidations>' : '';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<dimension ref="A1:' + XLS.huruf(K.length - 1) + Math.max(1, n0 + B.length) + '"/>' + beku + '<sheetFormatPr defaultRowHeight="15"/>' + cols + '<sheetData>' + rows.join('') + '</sheetData>' + dv + '<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/></worksheet>';
};
XLS.file = function (spek) {
  const L = spek.lembar, F = [];
  F.push(['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    L.map((x, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>']);
  F.push(['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>']);
  F.push(['docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + XLS.esc(spek.judul || 'Maalmizaniy') + '</dc:title><dc:creator>Maalmizaniy</dc:creator></cp:coreProperties>']);
  F.push(['docProps/app.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Maalmizaniy</Application></Properties>']);
  const aktif = Math.max(0, L.findIndex((x) => !x.sembunyi));
  F.push(['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="' + aktif + '" firstSheet="' + aktif + '"/></bookViews><sheets>' +
    L.map((x, i) => '<sheet name="' + XLS.esc(x.nama.slice(0, 31)) + '" sheetId="' + (i + 1) + '"' + (x.sembunyi ? ' state="hidden"' : '') + ' r:id="rId' + (i + 1) + '"/>').join('') + '</sheets></workbook>']);
  F.push(['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + L.map((x, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join('') + '<Relationship Id="rId' + (L.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>']);
  F.push(['xl/styles.xml', XLS.styles()]);
  L.forEach((x, i) => F.push(['xl/worksheets/sheet' + (i + 1) + '.xml', XLS.lembar(x)]));
  return F;
};
/* ---------- zip tanpa kompresi (metode 0) ---------- */
XLS.CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
XLS.crc = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = XLS.CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
XLS.zip = function (F) {
  const enc = new TextEncoder(), bag = [], pusat = []; let off = 0;
  const u16 = (v) => [v & 255, (v >>> 8) & 255], u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  F.forEach(([nama, isi]) => { const n = enc.encode(nama), d = typeof isi === 'string' ? enc.encode(isi) : isi, c = XLS.crc(d);
    const h = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(n.length), u16(0));
    bag.push(Uint8Array.from(h), n, d);
    pusat.push(Uint8Array.from([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(c), u32(d.length), u32(d.length), u16(n.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), n);
    off += h.length + n.length + d.length; });
  const ukP = pusat.reduce((s, x) => s + x.length, 0), akhir = Uint8Array.from([].concat(u32(0x06054b50), u16(0), u16(0), u16(F.length), u16(F.length), u32(ukP), u32(off), u16(0)));
  const semua = bag.concat(pusat, [akhir]), out = new Uint8Array(semua.reduce((s, x) => s + x.length, 0)); let p = 0; semua.forEach((x) => { out.set(x, p); p += x.length; }); return out;
};
XLS.buku = (spek) => XLS.zip(XLS.file(spek));
if (typeof module !== 'undefined') module.exports = XLS;
