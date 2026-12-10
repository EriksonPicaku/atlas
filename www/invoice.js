/* Atlas — leximi i faturave PDF të blerjeve (pa internet).
   1) pdf.js nxjerr tekstin me pozicionet (x, y) nga çdo faqe
   2) teksti grupohet në rreshta
   3) një rresht është artikull kur ka sasi × çmim = vlerë (me ose pa TVSH)
   4) nga koka e faturës merren shitësi, NIPT, numri, data dhe totali */

let _pdfjs = null;
async function loadPdfjs() {
  if (_pdfjs) return _pdfjs;
  const mod = await import('./pdfjs/pdf.min.js');
  mod.GlobalWorkerOptions.workerSrc = new URL('./pdfjs/pdf.worker.min.js', location.href).href;
  _pdfjs = mod;
  return mod;
}

/* Rreshtat e tekstit për çdo faqe: [{y, cells:[{x, x2, s}]}] */
async function pdfRows(buffer) {
  const pdfjs = await loadPdfjs();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, useSystemFonts: true }).promise;
  const pages = [];
  for (let n = 1; n <= Math.min(doc.numPages, 10); n++) {
    const page = await doc.getPage(n);
    const tc = await page.getTextContent();
    const items = tc.items
      .filter((it) => it.str && it.str.trim())
      .map((it) => ({ x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || 8, s: it.str }));
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const rows = [];
    for (const it of items) {
      const tol = Math.max(2, it.h * 0.45);
      let row = rows.find((r) => Math.abs(r.y - it.y) <= tol);
      if (!row) { row = { y: it.y, items: [] }; rows.push(row); }
      row.items.push(it);
    }
    rows.sort((a, b) => b.y - a.y);
    for (const r of rows) {
      r.items.sort((a, b) => a.x - b.x);
      // Bashko copat që prekin njëra-tjetrën në një qelizë
      const cells = [];
      for (const it of r.items) {
        const last = cells[cells.length - 1];
        const gap = last ? it.x - last.x2 : 99;
        // shkronja të ndara (gap ≈ 0) bashkohen; fjalë afër njëra-tjetrës marrin hapësirë
        if (last && gap < it.h * 0.06) { last.s += it.s; last.x2 = it.x + it.w; }
        else if (last && gap < it.h * 0.35 && !/\d$/.test(last.s) && !/^\d/.test(it.s)) { last.s += ' ' + it.s; last.x2 = it.x + it.w; }
        else cells.push({ x: it.x, x2: it.x + it.w, s: it.s });
      }
      r.cells = cells.map((c) => ({ ...c, s: c.s.replace(/\s+/g, ' ').trim() })).filter((c) => c.s);
      delete r.items;
    }
    pages.push(rows);
  }
  return pages;
}

/* Një numër mund të lexohet në disa mënyra ("1,500" = 1.5 ose 1500): kthen të gjitha leximet e mundshme */
function numReadings(tok) {
  let t = tok.replace(/[€$]|ALL|Lek[ëe]?|L$/gi, '').replace(/\s/g, '');
  if (!/^-?\d[\d.,]*$/.test(t)) return [];
  const out = new Set();
  const lastDot = t.lastIndexOf('.'), lastCom = t.lastIndexOf(',');
  if (lastDot >= 0 && lastCom >= 0) {
    out.add(lastCom > lastDot ? parseFloat(t.replace(/\./g, '').replace(',', '.')) : parseFloat(t.replace(/,/g, '')));
  } else if (lastCom >= 0) {
    if (/^-?\d{1,3}(,\d{3})+$/.test(t)) out.add(parseFloat(t.replace(/,/g, '')));
    if ((t.match(/,/g) || []).length === 1) out.add(parseFloat(t.replace(',', '.')));
  } else if (lastDot >= 0) {
    if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) out.add(parseFloat(t.replace(/\./g, '')));
    if ((t.match(/\./g) || []).length === 1) out.add(parseFloat(t));
  } else out.add(parseFloat(t));
  return [...out].filter((n) => isFinite(n));
}

const INV_UNITS = /^(cop[ëe]?|cp|pc|pcs|ps|cope|copa|m|ml|mt|m2|m3|kg|gr|g|l|lt|lit[ëe]r|set|kompl|komplet|pako|pak|rrotull|rot|or[ëe]|h|bx|box|kuti|palet[ëe]?|pal|cift|çift|nr)\.?$/i;
const INV_SKIP = /\b(totali|total|n[ëe]ntotal|tvsh\s*%?$|vlera\s+pa|vlera\s+me|zbritj|pages|iban|banka|llogari|nipt|tel\b|adres|faqe|page\b|shit[ëe]si|bler[ëe]si|furnitor|klient|data\b|fatur[ëe]|nr\.?\s*fat|monedh|kurs|nivf|nslf|iic\b|fic\b|operator|arka|qr\b)/i;

/* Gjen sasi × çmim = vlerë midis numrave të rreshtit */
function findTriple(nums, words) {
  const VATS = [0, 0.2, 0.06, 0.1];
  let best = null;
  for (let i = 0; i < nums.length; i++) {
    // sasia vjen pas përshkrimit: duhet të ketë të paktën një fjalë me shkronja para saj
    if (!words.slice(0, nums[i].wi).some((w) => /[A-Za-zÇçËë]{2}/.test(w))) continue;
    for (let j = i + 1; j < nums.length; j++) {
      for (let k = j + 1; k < nums.length; k++) {
        for (const q of nums[i].vals) for (const p of nums[j].vals) for (const t of nums[k].vals) {
          if (!(q > 0 && p > 0 && t > 0) || q > 100000) continue;
          for (const v of VATS) {
            const exp = q * p * (1 + v);
            if (Math.abs(exp - t) <= Math.max(0.011 * t, 0.02)) {
              // Preferohen: sasia sa më herët, çmimi menjëherë pas saj, vlera pa TVSH
              const score = i * 10 + (j - i) * 3 + (k - j) + (v ? 2 : 0);
              if (!best || score < best.score) best = { i, j, k, q, p, t, v, score };
            }
          }
        }
      }
    }
  }
  return best;
}

function parseInvoiceRows(pages) {
  const allRows = pages.flat();
  const text = allRows.map((r) => r.cells.map((c) => c.s).join('  ')).join('\n');
  const lines = [];
  let lastLine = null, lastRowIdx = -9;

  allRows.forEach((r, idx) => {
    const words = [];
    for (const c of r.cells) for (const w of c.s.split(' ')) if (w) words.push(w);
    const nums = [];
    words.forEach((w, wi) => {
      if (/%$/.test(w)) return;
      const vals = numReadings(w);
      if (vals.length) nums.push({ wi, w, vals });
    });
    const rowText = words.join(' ');
    const tri = nums.length >= 3 ? findTriple(nums, words) : null;
    if (tri) {
      const qWord = nums[tri.i].wi;
      let desc = words.slice(0, qWord);
      // hiq numrin rendor në fillim
      if (desc.length && /^\d{1,3}\.?$/.test(desc[0])) desc.shift();
      // njësia (para sasisë)
      let unit = '';
      while (desc.length && INV_UNITS.test(desc[desc.length - 1])) unit = desc.pop().replace(/\.$/, '');
      // njësia mund të jetë edhe pas sasisë
      if (!unit && words[qWord + 1] && INV_UNITS.test(words[qWord + 1])) unit = words[qWord + 1].replace(/\.$/, '');
      // kodi i artikullit: fjala e parë me shifra+shkronja, kur pas saj ka përshkrim
      let code = '';
      if (desc.length > 1 && /^[A-Za-z0-9][A-Za-z0-9\-./_]{2,}$/.test(desc[0]) && /\d/.test(desc[0]) && (/[A-Za-z]/.test(desc[0]) || desc[0].length >= 5)) code = desc.shift();
      const name = desc.join(' ').replace(/^[-–:;,.\s]+|[-–:;,\s]+$/g, '');
      if (!/[A-Za-zÇçËë]/.test(name) || INV_SKIP.test(name) && name.length < 25) return;
      const vatPct = (words.find((w) => /^\d{1,2}([.,]\d+)?%$/.test(w)) || '').replace('%', '');
      lastLine = { name, code, unit: normUnit(unit), qty: tri.q, price: tri.p, total: tri.t, vat: vatPct ? numReadings(vatPct)[0] / 100 : tri.v, priceHasVat: false };
      lines.push(lastLine);
      lastRowIdx = idx;
      return;
    }
    // Vazhdim i përshkrimit në rreshtin pasardhës (pa numra)
    if (lastLine && idx - lastRowIdx <= 2 && !nums.length && /[A-Za-z]/.test(rowText) && !INV_SKIP.test(rowText) && rowText.length < 80) {
      lastLine.name = (lastLine.name + ' ' + rowText).trim();
      lastRowIdx = idx;
    }
  });

  // ── Koka e faturës ──
  const firstPage = pages[0] || [];
  const rowStr = (r) => r.cells.map((c) => c.s).join(' ');
  const nipts = [...text.matchAll(/\b([A-Z]\d{8}[A-Z])\b/g)].map((m) => m[1]);
  let supplier = '';
  for (let i = 0; i < firstPage.length && !supplier; i++) {
    const s = rowStr(firstPage[i]);
    const m = s.match(/(shit[ëe]si|furnitori|seller|emri i shit[ëe]sit)\s*[:\-]?\s*(.+)/i);
    if (m && /[A-Za-z]/.test(m[2])) supplier = m[2];
    else if (m && firstPage[i + 1]) supplier = rowStr(firstPage[i + 1]);
  }
  if (!supplier) {
    const bad = /fatur|invoice|faqe|page|nipt|tel\b|data\b|nr\b|adres|rr\.|bler[ëe]s/i;
    for (const r of firstPage.slice(0, 8)) {
      const c = r.cells.find((x) => /[A-Za-z]{3}/.test(x.s) && !bad.test(x.s));
      if (c) { supplier = c.s; break; }
    }
  }
  supplier = supplier.replace(/\s{2,}.*$/, '').replace(/\b(NIPT|Fatura|Nr\.).*$/i, '').trim().slice(0, 60);

  const numM = text.match(/(?:nr\.?\s*(?:i\s*)?fatur[ëe]s|fatura\s*(?:nr|n[°ºr])\.?|nr\.?\s*fature|invoice\s*(?:no|nr|#)\.?|numri(?:\s*i\s*fatur[ëe]s)?)\s*[:.]?\s*([A-Z0-9][A-Z0-9\/\-.]*)/i);
  const dateM = text.match(/\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2})\b/);
  const date = dateM ? `${dateM[3]}-${String(dateM[2]).padStart(2, '0')}-${String(dateM[1]).padStart(2, '0')}` : '';

  // Totali: rreshti me "Totali / Për t'u paguar / Vlera totale" — numri i fundit, më i madhi
  let total = 0;
  for (const r of allRows) {
    const s = rowStr(r);
    if (/(tota|p[ëe]r\s*t['’]?u\s*paguar|vlera\s*(me\s*tvsh|totale)|shuma\s*total|amount\s*due|grand\s*total)/i.test(s) && !/pa\s*tvsh|nëntotal|nentotal|subtotal/i.test(s)) {
      const ws = s.split(/\s+/).filter((w) => !/%$/.test(w));
      for (let i = ws.length - 1; i >= 0; i--) { const v = numReadings(ws[i]); if (v.length) { total = Math.max(total, Math.max(...v)); break; } }
    }
  }
  const linesSum = lines.reduce((a, l) => a + l.total, 0);
  if (!total || total > linesSum * 3 + 1) total = total || linesSum;

  return { supplier, nipt: nipts[0] || '', number: numM ? numM[1].replace(/[.,]$/, '') : '', date, total: Math.round(total * 100) / 100, lines, text };
}

function normUnit(u) {
  u = (u || '').toLowerCase();
  if (!u || /^(cop|cp|pc|ps|nr)/.test(u)) return 'copë';
  if (/^(m|mt|ml)$/.test(u)) return 'm';
  if (/^(l|lt|lit)/.test(u)) return 'l';
  if (/^or|^h$/.test(u)) return 'orë';
  if (/^(set|kompl)/.test(u)) return 'set';
  if (/^(pako|pak|box|bx|kuti)/.test(u)) return 'pako';
  if (/^rr?ot/.test(u)) return 'rrotull';
  return u;
}

async function readInvoicePdf(buffer) {
  const pages = await pdfRows(buffer);
  const totalChars = pages.flat().reduce((a, r) => a + r.cells.reduce((b, c) => b + c.s.length, 0), 0);
  if (totalChars < 20) return { scanned: true, lines: [] };
  return parseInvoiceRows(pages);
}
