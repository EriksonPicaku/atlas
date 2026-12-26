/* Atlas — oferta PDF (A4), e gjeneruar në telefon pa internet. */
'use strict';

function buildQuotePdf(q) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const s = S.settings;
  const c = getC(q.customerId);
  const T = quoteTotals(q);
  const cur = s.currency;
  const m = (n) => `${fmtNum(n)} ${cur}`;
  const qtyTxt = (n) => fmtNum(n).replace(/,00$/, '');

  const L = 18, R = 192, W = R - L;
  const PAGE_H = 297, BOTTOM = 275;
  const ACCENT = [0, 103, 192], TEXT = [27, 27, 27], GREY = [100, 100, 100], LINE = [220, 220, 220], FILL = [243, 246, 250];
  let y = 20;

  const color = (rgb) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  const font = (style, size) => { doc.setFont('helvetica', style); doc.setFontSize(size); };
  const hr = (yy, col = LINE) => { doc.setDrawColor(col[0], col[1], col[2]); doc.setLineWidth(0.3); doc.line(L, yy, R, yy); };

  // ── Koka: firma majtas, OFERTË djathtas ──
  font('bold', 15); color(TEXT);
  const company = s.companyName || 'Oferta';
  const compLines = doc.splitTextToSize(company, 105);
  doc.text(compLines, L, y);
  let yl = y + compLines.length * 6;
  font('normal', 9); color(GREY);
  for (const line of [s.companyAddress, s.companyPhone ? 'Tel: ' + s.companyPhone : '', s.companyEmail, s.companyNipt ? 'NIPT: ' + s.companyNipt : ''].filter(Boolean)) {
    const ls = doc.splitTextToSize(line, 105);
    doc.text(ls, L, yl);
    yl += ls.length * 4.4;
  }

  font('bold', 22); color(ACCENT);
  doc.text('OFERTË', R, y + 1, { align: 'right' });
  font('bold', 10); color(TEXT);
  doc.text(q.number || '', R, y + 9, { align: 'right' });
  font('normal', 9); color(GREY);
  let yr = y + 15;
  if (q.date) { doc.text('Data: ' + fmtDateNum(q.date), R, yr, { align: 'right' }); yr += 4.6; }
  if (q.date && num(q.validDays)) { doc.text('E vlefshme deri: ' + fmtDateNum(addDays(q.date, num(q.validDays))), R, yr, { align: 'right' }); yr += 4.6; }

  y = Math.max(yl, yr) + 6;
  hr(y);
  y += 8;

  // ── Klienti dhe objekti ──
  font('bold', 8); color(GREY);
  doc.text('PËR', L, y);
  if (q.title) doc.text('OBJEKTI', 112, y);
  y += 5;
  let yc = y, yo = y;
  if (c) {
    font('bold', 11); color(TEXT);
    const nl = doc.splitTextToSize(c.name, 88);
    doc.text(nl, L, yc); yc += nl.length * 5;
    font('normal', 9); color(GREY);
    for (const line of [c.contact, c.address, c.phone ? 'Tel: ' + c.phone : '', c.email, c.nipt ? 'NIPT: ' + c.nipt : ''].filter(Boolean)) {
      const ls = doc.splitTextToSize(line, 88);
      doc.text(ls, L, yc); yc += ls.length * 4.4;
    }
  } else {
    font('normal', 10); color(GREY);
    doc.text('—', L, yc); yc += 5;
  }
  if (q.title) {
    font('normal', 10); color(TEXT);
    const tl = doc.splitTextToSize(q.title, R - 112);
    doc.text(tl, 112, yo); yo += tl.length * 5;
  }
  y = Math.max(yc, yo) + 8;

  // ── Tabela e artikujve ──
  const COL = { nr: L + 2, desc: L + 10, qty: 125, unit: 128, price: 166, total: R - 2 };
  const DESC_W = 84;
  const tableHead = () => {
    doc.setFillColor(FILL[0], FILL[1], FILL[2]);
    doc.rect(L, y - 5, W, 8, 'F');
    font('bold', 8.5); color(GREY);
    doc.text('Nr', COL.nr, y);
    doc.text('Përshkrimi', COL.desc, y);
    doc.text('Sasia', COL.qty, y, { align: 'right' });
    doc.text('Njësia', COL.unit, y);
    doc.text('Çmimi', COL.price, y, { align: 'right' });
    doc.text('Totali', COL.total, y, { align: 'right' });
    y += 7;
  };
  const newPage = () => { doc.addPage(); y = 20; tableHead(); };
  tableHead();

  (q.items || []).forEach((it, i) => {
    font('normal', 9.5);
    const lines = doc.splitTextToSize(it.desc || '', DESC_W);
    const h = Math.max(1, lines.length) * 4.6 + 3;
    if (y + h > BOTTOM) newPage();
    color(GREY); doc.text(String(i + 1), COL.nr, y);
    color(TEXT); doc.text(lines, COL.desc, y);
    doc.text(qtyTxt(it.qty), COL.qty, y, { align: 'right' });
    color(GREY); doc.text(it.unit || '', COL.unit, y);
    color(TEXT); doc.text(m(it.price), COL.price, y, { align: 'right' });
    font('bold', 9.5); doc.text(m(num(it.qty) * num(it.price)), COL.total, y, { align: 'right' });
    y += h;
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.2); doc.line(L, y - 3.5, R, y - 3.5);
  });

  // ── Totalet ──
  const totalsRows = [['Nëntotali', m(T.sub)]];
  if (num(q.discount)) totalsRows.push([`Zbritje ${qtyTxt(q.discount)}%`, '-' + m(T.disc)]);
  totalsRows.push([`TVSH ${qtyTxt(q.vat)}%`, m(T.vat)]);
  if (y + totalsRows.length * 6 + 14 > BOTTOM) { doc.addPage(); y = 20; }
  y += 3;
  font('normal', 10);
  for (const [k, v] of totalsRows) {
    color(GREY); doc.text(k, 140, y);
    color(TEXT); doc.text(v, R - 2, y, { align: 'right' });
    y += 6;
  }
  doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]); doc.setLineWidth(0.5); doc.line(138, y - 2, R, y - 2);
  y += 4;
  font('bold', 13); color(ACCENT);
  doc.text('TOTALI', 140, y);
  doc.text(m(T.total), R - 2, y, { align: 'right' });
  y += 12;

  // ── Shënime dhe kushte ──
  const block = (title, text) => {
    if (!text) return;
    font('normal', 9);
    const lines = doc.splitTextToSize(text, W);
    if (y + 6 + lines.length * 4.4 > BOTTOM) { doc.addPage(); y = 20; }
    font('bold', 8); color(GREY); doc.text(title, L, y); y += 5;
    font('normal', 9); color(TEXT); doc.text(lines, L, y); y += lines.length * 4.4 + 6;
  };
  block('SHËNIME', q.notes);
  block('KUSHTET', q.terms);

  // ── Firmat ──
  if (y + 22 > BOTTOM) { doc.addPage(); y = 20; }
  y = Math.max(y + 10, 250);
  if (y > BOTTOM - 8) y = BOTTOM - 8;
  doc.setDrawColor(150, 150, 150); doc.setLineWidth(0.3);
  doc.line(L, y, L + 60, y);
  doc.line(R - 60, y, R, y);
  font('normal', 8.5); color(GREY);
  doc.text('Për ofruesin', L, y + 5);
  doc.text('Për klientin (pranuar)', R, y + 5, { align: 'right' });

  // ── Fundi i faqes ──
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    font('normal', 7.5); color([150, 150, 150]);
    doc.text(`${q.number || ''}  ·  Faqe ${p}/${pages}`, R, PAGE_H - 10, { align: 'right' });
  }
  return doc.output('blob');
}

/* Nxjerrje llogarie për klientin: vetëm detyrimet e papaguara.
   Nuk përfshin shpenzimet, shënimet e brendshme apo mënyrën e pagesës. */
function buildStatementPdf(customerId) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const s = S.settings;
  const c = getC(customerId);
  const cur = s.currency;
  const m = (n) => `${fmtNum(n)} ${cur}`;
  const today = todayISO();
  const rows = S.payments.filter((p) => p.customerId === customerId && dueOf(p) > 0)
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  const L = 18, R = 192, W = R - L;
  const PAGE_H = 297, BOTTOM = 275;
  const ACCENT = [0, 103, 192], TEXT = [27, 27, 27], GREY = [100, 100, 100], LINE = [220, 220, 220], FILL = [243, 246, 250], RED = [196, 43, 28];
  let y = 20;
  const color = (rgb) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  const font = (style, size) => { doc.setFont('helvetica', style); doc.setFontSize(size); };
  const hr = (yy) => { doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.3); doc.line(L, yy, R, yy); };

  // ── Koka ──
  font('bold', 15); color(TEXT);
  const compLines = doc.splitTextToSize(s.companyName || '', 100);
  if (s.companyName) doc.text(compLines, L, y);
  let yl = y + (s.companyName ? compLines.length * 6 : 0);
  font('normal', 9); color(GREY);
  for (const line of [s.companyAddress, s.companyPhone ? 'Tel: ' + s.companyPhone : '', s.companyEmail, s.companyNipt ? 'NIPT: ' + s.companyNipt : ''].filter(Boolean)) {
    const ls = doc.splitTextToSize(line, 100);
    doc.text(ls, L, yl); yl += ls.length * 4.4;
  }
  font('bold', 18); color(ACCENT);
  doc.text('NXJERRJE LLOGARIE', R, y + 1, { align: 'right' });
  font('normal', 9); color(GREY);
  doc.text('Gjendja më: ' + fmtDateNum(today), R, y + 9, { align: 'right' });
  y = Math.max(yl, y + 14) + 6;
  hr(y); y += 8;

  // ── Klienti ──
  font('bold', 8); color(GREY); doc.text('KLIENTI', L, y); y += 5;
  font('bold', 11); color(TEXT);
  const nl = doc.splitTextToSize(c ? c.name : '—', 120);
  doc.text(nl, L, y); y += nl.length * 5;
  font('normal', 9); color(GREY);
  for (const line of [c?.contact, c?.address, c?.nipt ? 'NIPT: ' + c.nipt : ''].filter(Boolean)) {
    const ls = doc.splitTextToSize(line, 120);
    doc.text(ls, L, y); y += ls.length * 4.4;
  }
  y += 8;

  // ── Tabela ──
  const COL = { nr: L + 2, date: L + 9, desc: L + 30, due: 99, amount: 143, paid: 167, rest: R - 2 };
  const DESC_W = 49;
  const head = () => {
    doc.setFillColor(FILL[0], FILL[1], FILL[2]); doc.rect(L, y - 5, W, 8, 'F');
    font('bold', 8.5); color(GREY);
    doc.text('Nr', COL.nr, y); doc.text('Data', COL.date, y); doc.text('Përshkrimi', COL.desc, y);
    doc.text('Afati', COL.due, y);
    doc.text('Shuma', COL.amount, y, { align: 'right' }); doc.text('Paguar', COL.paid, y, { align: 'right' });
    doc.text('Mbetur', COL.rest, y, { align: 'right' });
    y += 7;
  };
  head();
  if (!rows.length) { font('normal', 10); color(GREY); doc.text('Nuk ka detyrime të papaguara.', COL.desc, y); y += 8; }
  rows.forEach((p, i) => {
    const job = p.jobId ? getJ(p.jobId) : null;
    const desc = p.description || job?.title || 'Shërbim';
    font('normal', 9.5);
    const lines = doc.splitTextToSize(desc, DESC_W);
    // Detajet: sasitë, orët, km, materialet e punës së kryer
    font('normal', 7.8);
    const det = payDetails(p).flatMap((d) => doc.splitTextToSize(d, DESC_W));
    font('normal', 9.5);
    const late = p.dueDate && p.dueDate < today;
    const h = Math.max(lines.length * 4.6 + det.length * 3.6, (late ? 2 : 1) * 4.6) + 3;
    if (y + h > BOTTOM) { doc.addPage(); y = 20; head(); }
    if (det.length) { font('normal', 7.8); color(GREY); doc.text(det, COL.desc, y + lines.length * 4.6 - 0.8); font('normal', 9.5); }
    color(GREY); doc.text(String(i + 1), COL.nr, y);
    color(TEXT); doc.text(p.date ? fmtDateNum(p.date) : '', COL.date, y);
    doc.text(lines, COL.desc, y);
    if (p.dueDate) {
      color(late ? RED : TEXT); doc.text(fmtDateNum(p.dueDate), COL.due, y);
      if (late) { font('normal', 7.5); doc.text(`${daysBetween(p.dueDate, today)} ditë vonesë`, COL.due, y + 4); font('normal', 9.5); }
    }
    font('normal', 9); color(TEXT); doc.text(m(p.amount), COL.amount, y, { align: 'right' });
    color(GREY); doc.text(paidOf(p) ? m(paidOf(p)) : '-', COL.paid, y, { align: 'right' });
    font('bold', 9); color(TEXT); doc.text(m(dueOf(p)), COL.rest, y, { align: 'right' });
    y += h;
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.2); doc.line(L, y - 3.5, R, y - 3.5);
  });

  // ── Totalet ──
  const total = r2(sum(rows, 'amount')), paid = r2(sum(rows, paidOf)), rest = r2(sum(rows, dueOf));
  if (y + 34 > BOTTOM) { doc.addPage(); y = 20; }
  y += 3;
  font('normal', 10);
  for (const [k, v] of [['Totali i faturuar', m(total)], ['Paguar deri tani', m(paid)]]) {
    color(GREY); doc.text(k, 98, y); color(TEXT); doc.text(v, R - 2, y, { align: 'right' }); y += 6;
  }
  doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]); doc.setLineWidth(0.5); doc.line(96, y - 2, R, y - 2);
  y += 4;
  font('bold', 12); color(ACCENT);
  doc.text('MBETUR PËR T\'U PAGUAR', 98, y);
  doc.text(m(rest), R - 2, y, { align: 'right' });
  y += 14;

  if (rest > 0) {
    font('normal', 9.5); color(TEXT);
    const note = doc.splitTextToSize('Ju lutemi kryeni pagesën e shumës së mbetur. Nëse pagesa është kryer ndërkohë, ju lutemi injoroni këtë njoftim. Faleminderit për bashkëpunimin.', W);
    doc.text(note, L, y);
  }

  const pages = doc.getNumberOfPages();
  for (let pg = 1; pg <= pages; pg++) {
    doc.setPage(pg);
    font('normal', 7.5); color([150, 150, 150]);
    doc.text(`Nxjerrje llogarie · ${c ? c.name : ''} · ${fmtDateNum(today)}  ·  Faqe ${pg}/${pages}`, R, PAGE_H - 10, { align: 'right' });
  }
  return doc.output('blob');
}

/* Raport ndërhyrjeje (fletë pune) për klientin — pa çmime, pa shënimet private. */
function buildReportPdf(j) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const s = S.settings;
  const c = getC(j.customerId);
  const L = 18, R = 192, W = R - L;
  const PAGE_H = 297, BOTTOM = 268;
  const ACCENT = [0, 103, 192], TEXT = [27, 27, 27], GREY = [100, 100, 100], LINE = [220, 220, 220], FILL = [243, 246, 250];
  let y = 20;
  const color = (rgb) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  const font = (style, size) => { doc.setFont('helvetica', style); doc.setFontSize(size); };
  const hr = (yy) => { doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.3); doc.line(L, yy, R, yy); };
  const need = (h) => { if (y + h > BOTTOM) { doc.addPage(); y = 20; } };
  const qty = (n) => fmtNum(n).replace(/,00$/, '');

  // ── Koka ──
  font('bold', 15); color(TEXT);
  const compLines = doc.splitTextToSize(s.companyName || '', 100);
  if (s.companyName) doc.text(compLines, L, y);
  let yl = y + (s.companyName ? compLines.length * 6 : 0);
  font('normal', 9); color(GREY);
  for (const line of [s.companyAddress, s.companyPhone ? 'Tel: ' + s.companyPhone : '', s.companyEmail, s.companyNipt ? 'NIPT: ' + s.companyNipt : ''].filter(Boolean)) {
    const ls = doc.splitTextToSize(line, 100); doc.text(ls, L, yl); yl += ls.length * 4.4;
  }
  font('bold', 17); color(ACCENT);
  doc.text('RAPORT NDËRHYRJEJE', R, y + 1, { align: 'right' });
  font('bold', 10); color(TEXT);
  doc.text('Nr. R-' + j.id, R, y + 9, { align: 'right' });
  font('normal', 9); color(GREY);
  const d = j.doneDate || j.date;
  if (d) doc.text('Data: ' + fmtDateNum(d), R, y + 15, { align: 'right' });
  y = Math.max(yl, y + 20) + 6;
  hr(y); y += 8;

  // ── Klienti dhe vendi ──
  font('bold', 8); color(GREY);
  doc.text('KLIENTI', L, y); doc.text('VENDI I PUNËS', 112, y);
  y += 5;
  let yc = y, yo = y;
  font('bold', 11); color(TEXT);
  const nl = doc.splitTextToSize(c ? c.name : '—', 88); doc.text(nl, L, yc); yc += nl.length * 5;
  font('normal', 9); color(GREY);
  for (const line of [c?.contact, c?.phone ? 'Tel: ' + c.phone : ''].filter(Boolean)) { doc.text(line, L, yc); yc += 4.4; }
  font('normal', 10); color(TEXT);
  const al = doc.splitTextToSize(j.address || c?.address || '—', R - 112); doc.text(al, 112, yo); yo += al.length * 5;
  y = Math.max(yc, yo) + 6;

  // ── Tabela e detajeve ──
  const rows = [
    ['Puna', j.title],
    ['Makineria / pajisja', j.machine],
    ['Koha e punës', num(j.hours) ? `${qty(j.hours)} orë` : ''],
    ['Kilometra', num(j.km) ? `${qty(j.km)} km` : ''],
  ].filter(([, v]) => v);
  for (const [k, v] of rows) {
    const vl = doc.splitTextToSize(String(v), W - 52);
    need(vl.length * 5 + 3);
    doc.setFillColor(FILL[0], FILL[1], FILL[2]); doc.rect(L, y - 4.5, 48, vl.length * 5 + 2.5, 'F');
    font('bold', 9); color(GREY); doc.text(k, L + 2, y);
    font('normal', 10); color(TEXT); doc.text(vl, L + 52, y);
    y += vl.length * 5 + 3;
  }
  y += 4;

  const block = (title, text) => {
    if (!text) return;
    font('normal', 10);
    const lines = doc.splitTextToSize(text, W);
    need(10 + Math.min(lines.length, 4) * 5);
    font('bold', 8.5); color(ACCENT); doc.text(title, L, y); y += 2; hr(y); y += 5;
    font('normal', 10); color(TEXT);
    for (const ln of lines) { need(5); doc.text(ln, L, y); y += 5; }
    y += 5;
  };
  block('PROBLEMI I RAPORTUAR', j.description);
  block('PUNA E KRYER', j.workDone);

  // ── Pjesët ──
  const parts = [...(j.used || []).map((u) => `${fmtNum(u.qty).replace(/,00$/, '')} x ${u.name}`),
    ...String(j.parts || '').split('\n').map((x) => x.trim()).filter(Boolean)];
  if (parts.length) {
    need(20);
    font('bold', 8.5); color(ACCENT); doc.text('PJESËT E PËRDORURA', L, y); y += 2; hr(y); y += 5;
    parts.forEach((pt, i) => {
      const m = pt.match(/^(\d+(?:[.,]\d+)?)\s*[x×*]\s*(.+)$/i);
      const lines = doc.splitTextToSize(m ? m[2] : pt, W - 30);
      need(lines.length * 5 + 2);
      font('normal', 9); color(GREY); doc.text(String(i + 1) + '.', L + 2, y);
      font('normal', 10); color(TEXT); doc.text(lines, L + 10, y);
      if (m) { font('bold', 10); doc.text(m[1].replace('.', ',') + ' copë', R - 2, y, { align: 'right' }); }
      y += lines.length * 5 + 1.5;
    });
    y += 5;
  }

  // ── Firmat ──
  need(30);
  y = Math.max(y + 12, 238);
  if (y > BOTTOM) y = BOTTOM;
  if (j.sign && j.sign.img) {
    try {
      const props = doc.getImageProperties(j.sign.img);
      const h = 20, w = Math.min(62, h * props.width / props.height);
      doc.addImage(j.sign.img, 'PNG', R - 2 - w, y - h - 1, w, h);
    } catch (e) { console.warn('firma', e); }
  }
  doc.setDrawColor(150, 150, 150); doc.setLineWidth(0.3);
  doc.line(L, y, L + 65, y); doc.line(R - 65, y, R, y);
  font('normal', 8.5); color(GREY);
  doc.text('Tekniku', L, y + 5);
  doc.text(j.sign ? `Klienti: ${j.sign.name || ''}${j.sign.at ? ' · ' + fmtDateNum(j.sign.at) : ''}` : 'Klienti (emri, mbiemri, firma)', R, y + 5, { align: 'right' });
  font('normal', 8); doc.text('Konfirmoj që punimet u kryen sipas raportit.', R, y + 10, { align: 'right' });

  const pages = doc.getNumberOfPages();
  for (let pg = 1; pg <= pages; pg++) {
    doc.setPage(pg);
    font('normal', 7.5); color([150, 150, 150]);
    doc.text(`Raport ndërhyrjeje R-${j.id}  ·  Faqe ${pg}/${pages}`, R, PAGE_H - 10, { align: 'right' });
  }
  return doc.output('blob');
}

/* Faturë proforma — dokument informues (jo faturë tatimore).
   d = { no, date, customerId, title, lines:[{desc,qty,unit,price}], vat, discount, paid } */
function buildProformaPdf(d) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const s = S.settings;
  const c = getC(d.customerId);
  const cur = s.currency;
  const m = (n) => `${fmtNum(n)} ${cur}`;
  const L = 18, R = 192, W = R - L, PAGE_H = 297, BOTTOM = 272;
  const ACCENT = [0, 103, 192], TEXT = [27, 27, 27], GREY = [100, 100, 100], LINE = [220, 220, 220], FILL = [243, 246, 250];
  let y = 20;
  const color = (rgb) => doc.setTextColor(rgb[0], rgb[1], rgb[2]);
  const font = (st, sz) => { doc.setFont('helvetica', st); doc.setFontSize(sz); };
  const hr = (yy) => { doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.3); doc.line(L, yy, R, yy); };

  font('bold', 15); color(TEXT);
  const comp = doc.splitTextToSize(s.companyName || '', 100);
  if (s.companyName) doc.text(comp, L, y);
  let yl = y + (s.companyName ? comp.length * 6 : 0);
  font('normal', 9); color(GREY);
  for (const line of [s.companyAddress, s.companyPhone ? 'Tel: ' + s.companyPhone : '', s.companyEmail, s.companyNipt ? 'NIPT: ' + s.companyNipt : ''].filter(Boolean)) {
    const ls = doc.splitTextToSize(line, 100); doc.text(ls, L, yl); yl += ls.length * 4.4;
  }
  font('bold', 18); color(ACCENT); doc.text('FATURË PROFORMA', R, y + 1, { align: 'right' });
  font('bold', 10); color(TEXT); doc.text('Nr. ' + d.no, R, y + 9, { align: 'right' });
  font('normal', 9); color(GREY); doc.text('Data: ' + fmtDateNum(d.date || todayISO()), R, y + 15, { align: 'right' });
  y = Math.max(yl, y + 20) + 6; hr(y); y += 8;

  font('bold', 8); color(GREY); doc.text('KLIENTI', L, y); if (d.title) doc.text('OBJEKTI', 112, y); y += 5;
  let yc = y, yo = y;
  font('bold', 11); color(TEXT);
  const nl = doc.splitTextToSize(c ? c.name : '—', 88); doc.text(nl, L, yc); yc += nl.length * 5;
  font('normal', 9); color(GREY);
  for (const line of [c?.address, c?.nipt ? 'NIPT: ' + c.nipt : '', c?.phone ? 'Tel: ' + c.phone : ''].filter(Boolean)) {
    const ls = doc.splitTextToSize(line, 88); doc.text(ls, L, yc); yc += ls.length * 4.4;
  }
  if (d.title) { font('normal', 10); color(TEXT); const tl = doc.splitTextToSize(d.title, R - 112); doc.text(tl, 112, yo); yo += tl.length * 5; }
  y = Math.max(yc, yo) + 8;

  const COL = { nr: L + 2, desc: L + 10, qty: 128, unit: 131, price: 166, total: R - 2 }, DESC_W = 92;
  const head = () => {
    doc.setFillColor(FILL[0], FILL[1], FILL[2]); doc.rect(L, y - 5, W, 8, 'F');
    font('bold', 8.5); color(GREY);
    doc.text('Nr', COL.nr, y); doc.text('Përshkrimi', COL.desc, y); doc.text('Sasia', COL.qty, y, { align: 'right' });
    doc.text('Njësia', COL.unit, y); doc.text('Çmimi', COL.price, y, { align: 'right' }); doc.text('Vlera', COL.total, y, { align: 'right' });
    y += 7;
  };
  head();
  let subtotal = 0;
  d.lines.forEach((it, i) => {
    const q = num(it.qty), pr = num(it.price), tot = r2(q * pr);
    subtotal += tot;
    font('normal', 9.5);
    const lines = doc.splitTextToSize(it.desc || '', DESC_W);
    const h = lines.length * 4.6 + 3;
    if (y + h > BOTTOM) { doc.addPage(); y = 20; head(); }
    color(GREY); doc.text(String(i + 1), COL.nr, y);
    color(TEXT); doc.text(lines, COL.desc, y);
    doc.text(fmtNum(q).replace(/,00$/, ''), COL.qty, y, { align: 'right' });
    color(GREY); doc.text(it.unit || '', COL.unit, y);
    color(TEXT); doc.text(fmtNum(pr), COL.price, y, { align: 'right' });
    font('bold', 9.5); doc.text(fmtNum(tot), COL.total, y, { align: 'right' });
    y += h;
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.2); doc.line(L, y - 3.5, R, y - 3.5);
  });
  subtotal = r2(subtotal);
  const disc = r2(subtotal * num(d.discount) / 100);
  const base = r2(subtotal - disc);
  const vat = r2(base * num(d.vat) / 100);
  const total = r2(base + vat);
  const paid = r2(num(d.paid));

  const rows = [['Nëntotali', m(subtotal)]];
  if (disc) rows.push([`Zbritje ${fmtNum(d.discount).replace(/,00$/, '')}%`, '-' + m(disc)]);
  if (num(d.vat)) rows.push([`TVSH ${fmtNum(d.vat).replace(/,00$/, '')}%`, m(vat)]);
  if (y + 40 > BOTTOM) { doc.addPage(); y = 20; }
  y += 3;
  font('normal', 10);
  if (rows.length > 1) for (const [k, v] of rows) { color(GREY); doc.text(k, 112, y); color(TEXT); doc.text(v, R - 2, y, { align: 'right' }); y += 6; }
  doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]); doc.setLineWidth(0.5); doc.line(110, y - 2, R, y - 2); y += 4;
  font('bold', 12.5); color(ACCENT); doc.text('TOTALI', 112, y); doc.text(m(total), R - 2, y, { align: 'right' }); y += 7;
  if (paid > 0) {
    font('normal', 10); color(GREY); doc.text('Paguar', 112, y); color(TEXT); doc.text('-' + m(paid), R - 2, y, { align: 'right' }); y += 6;
    font('bold', 11); color(TEXT); doc.text('PËR T\'U PAGUAR', 112, y); doc.text(m(Math.max(0, r2(total - paid))), R - 2, y, { align: 'right' }); y += 6;
  }
  y += 8;
  if (s.bankInfo) {
    if (y + 20 > BOTTOM) { doc.addPage(); y = 20; }
    font('bold', 8.5); color(ACCENT); doc.text('PAGESA NË LLOGARINË', L, y); y += 2; hr(y); y += 5;
    font('normal', 9.5); color(TEXT);
    const bl = doc.splitTextToSize(s.bankInfo, W); doc.text(bl, L, y); y += bl.length * 4.6 + 4;
  }
  font('normal', 8); color(GREY);
  doc.text(doc.splitTextToSize('Faturë proforma — dokument informues për pagesën. Nuk është faturë tatimore.', W), L, Math.max(y + 4, 262));

  const pages = doc.getNumberOfPages();
  for (let pg = 1; pg <= pages; pg++) {
    doc.setPage(pg); font('normal', 7.5); color([150, 150, 150]);
    doc.text(`Proforma ${d.no}  ·  Faqe ${pg}/${pages}`, R, PAGE_H - 10, { align: 'right' });
  }
  return { blob: doc.output('blob'), total };
}
